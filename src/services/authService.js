const User = require('../models/User');
const CreditTransaction = require('../models/CreditTransaction');
const { generateAccessToken, generateRefreshToken, verifyRefreshToken } = require('../utils/jwt');
const { generateOTP, storeOTP, verifyOTP } = require('../utils/otp');
const { AuthenticationError, ValidationError, NotFoundError } = require('../utils/errors');
const logger = require('../utils/logger');

class AuthService {
  async register(userData) {
    const { email, phone, password, firstName, lastName, role = 'USER' } = userData;

    // Check if user already exists
    const existingUser = await User.findByEmailOrPhone(email || phone);
    if (existingUser) {
      throw new ValidationError('User with this email or phone already exists');
    }

    // Create new user
    const user = await User.create({
      email,
      phone,
      password,
      firstName,
      lastName,
      role,
    });

    // Log initial credit transaction
    await CreditTransaction.create({
      userId: user._id,
      type: 'ADJUSTMENT',
      amount: 100,
      balanceAfter: 100,
      description: 'Initial signup bonus',
    });

    logger.info(`New user registered: ${user._id}`);

    // Generate tokens
    const accessToken = generateAccessToken({ userId: user._id, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user._id });

    // Save refresh token
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async login(identifier, password) {
    const user = await User.findByEmailOrPhone(identifier).select('+password +refreshToken');
    
    if (!user) {
      throw new AuthenticationError('Invalid credentials');
    }

    if (user.isBlocked) {
      throw new AuthenticationError('Account has been blocked. Please contact support.');
    }

    if (!user.isActive) {
      throw new AuthenticationError('Account is inactive');
    }

    // Verify password if email login
    if (user.email && user.email === identifier.toLowerCase()) {
      if (!password) {
        throw new AuthenticationError('Password is required');
      }
      const isPasswordValid = await user.comparePassword(password);
      if (!isPasswordValid) {
        throw new AuthenticationError('Invalid credentials');
      }
    }

    // Update last login
    user.lastLogin = new Date();
    
    // Generate tokens
    const accessToken = generateAccessToken({ userId: user._id, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user._id });

    // Save refresh token
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    logger.info(`User logged in: ${user._id}`);

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async sendOTP(phone) {
    const otp = generateOTP();
    storeOTP(phone, otp);

    // In production, send SMS via Twilio, AWS SNS, etc.
    logger.info(`OTP sent to ${phone}: ${otp} (mock)`);

    return {
      message: 'OTP sent successfully',
      expiresIn: 600, // 10 minutes in seconds
    };
  }

  async verifyOTP(phone, otp) {
    const isValid = verifyOTP(phone, otp);
    
    if (!isValid) {
      throw new AuthenticationError('Invalid or expired OTP');
    }

    // Find or create user
    let user = await User.findOne({ phone, deletedAt: null }).select('+refreshToken');
    
    if (!user) {
      // Create new user with phone
      user = await User.create({
        phone,
        firstName: 'User',
        lastName: phone.slice(-4), // Use last 4 digits as default last name
      });

      // Log initial credit transaction
      await CreditTransaction.create({
        userId: user._id,
        type: 'ADJUSTMENT',
        amount: 100,
        balanceAfter: 100,
        description: 'Initial signup bonus',
      });

      logger.info(`New user registered via OTP: ${user._id}`);
    }

    if (user.isBlocked) {
      throw new AuthenticationError('Account has been blocked. Please contact support.');
    }

    if (!user.isActive) {
      throw new AuthenticationError('Account is inactive');
    }

    // Update last login
    user.lastLogin = new Date();
    
    // Generate tokens
    const accessToken = generateAccessToken({ userId: user._id, role: user.role });
    const refreshToken = generateRefreshToken({ userId: user._id });

    // Save refresh token
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    logger.info(`User logged in via OTP: ${user._id}`);

    return {
      user: this.sanitizeUser(user),
      accessToken,
      refreshToken,
    };
  }

  async refreshAccessToken(refreshToken) {
    try {
      const decoded = verifyRefreshToken(refreshToken);
      
      const user = await User.findById(decoded.userId).select('+refreshToken');
      
      if (!user || user.refreshToken !== refreshToken) {
        throw new AuthenticationError('Invalid refresh token');
      }

      if (user.isBlocked || !user.isActive) {
        throw new AuthenticationError('Account is inactive or blocked');
      }

      // Generate new access token
      const accessToken = generateAccessToken({ userId: user._id, role: user.role });

      return {
        accessToken,
      };
    } catch (error) {
      throw new AuthenticationError('Invalid or expired refresh token');
    }
  }

  async logout(userId) {
    const user = await User.findById(userId);
    
    if (user) {
      user.refreshToken = null;
      await user.save({ validateBeforeSave: false });
      logger.info(`User logged out: ${userId}`);
    }

    return { message: 'Logged out successfully' };
  }

  sanitizeUser(user) {
    const userObj = user.toObject();
    delete userObj.password;
    delete userObj.refreshToken;
    return userObj;
  }
}

module.exports = new AuthService();
