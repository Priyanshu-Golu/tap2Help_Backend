const authService = require('../services/authService');
const asyncHandler = require('../utils/asyncHandler');

class AuthController {
  register = asyncHandler(async (req, res) => {
    const result = await authService.register(req.body);
    
    res.status(201).json({
      success: true,
      message: 'User registered successfully',
      data: result,
    });
  });

  login = asyncHandler(async (req, res) => {
    const { email, phone, password } = req.body;
    const identifier = email || phone;
    
    const result = await authService.login(identifier, password);
    
    res.json({
      success: true,
      message: 'Login successful',
      data: result,
    });
  });

  sendOTP = asyncHandler(async (req, res) => {
    const { phone } = req.body;
    
    const result = await authService.sendOTP(phone);
    
    res.json({
      success: true,
      message: result.message,
      data: {
        expiresIn: result.expiresIn,
      },
    });
  });

  verifyOTP = asyncHandler(async (req, res) => {
    const { phone, otp } = req.body;
    
    const result = await authService.verifyOTP(phone, otp);
    
    res.json({
      success: true,
      message: 'OTP verified successfully',
      data: result,
    });
  });

  refreshToken = asyncHandler(async (req, res) => {
    const { refreshToken } = req.body;
    
    const result = await authService.refreshAccessToken(refreshToken);
    
    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: result,
    });
  });

  logout = asyncHandler(async (req, res) => {
    const result = await authService.logout(req.user.userId);
    
    res.json({
      success: true,
      message: result.message,
    });
  });
}

module.exports = new AuthController();
