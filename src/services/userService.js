const User = require('../models/User');
const { NotFoundError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');
const cloudinary = require('../config/cloudinary');
const stream = require('stream');

class UserService {
  async getProfile(userId) {
    const user = await User.findById(userId).active();
    
    if (!user) {
      throw new NotFoundError('User');
    }

    return user;
  }

  async updateProfile(userId, updateData) {
    const user = await User.findById(userId).active();
    
    if (!user) {
      throw new NotFoundError('User');
    }

    // Update allowed fields
    const allowedFields = ['firstName', 'lastName', 'address', 'fcmToken'];
    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        if (field === 'address' && typeof updateData[field] === 'object') {
          user.address = { ...user.address, ...updateData[field] };
        } else {
          user[field] = updateData[field];
        }
      }
    });

    await user.save();
    logger.info(`Profile updated for user: ${userId}`);

    return user;
  }

  async uploadProfilePicture(userId, file) {
    const user = await User.findById(userId).active();
    
    if (!user) {
      throw new NotFoundError('User');
    }

    if (!file) {
      throw new ValidationError('No file provided');
    }

    try {
      // Upload to Cloudinary
      const uploadResult = await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: 'tap2help/profiles',
            transformation: [
              { width: 400, height: 400, crop: 'fill', gravity: 'face' },
              { quality: 'auto' },
            ],
          },
          (error, result) => {
            if (error) reject(error);
            else resolve(result);
          }
        );

        // Convert buffer to stream
        const bufferStream = new stream.Readable();
        bufferStream.push(file.buffer);
        bufferStream.push(null);
        bufferStream.pipe(uploadStream);
      });

      // Delete old profile picture if exists
      if (user.profilePicture) {
        const publicId = user.profilePicture.split('/').slice(-2).join('/').split('.')[0];
        try {
          await cloudinary.uploader.destroy(`tap2help/profiles/${publicId}`);
        } catch (error) {
          logger.warn(`Failed to delete old profile picture: ${error.message}`);
        }
      }

      user.profilePicture = uploadResult.secure_url;
      await user.save();

      logger.info(`Profile picture uploaded for user: ${userId}`);

      return user;
    } catch (error) {
      logger.error(`Profile picture upload error: ${error.message}`);
      throw new ValidationError('Failed to upload profile picture');
    }
  }

  async getUserById(userId, requesterId) {
    const user = await User.findById(userId).active();
    
    if (!user) {
      throw new NotFoundError('User');
    }

    // Basic user info is public, but sensitive data should be filtered
    return user;
  }

  async getCreditHistory(userId, page = 1, limit = 20) {
    const CreditTransaction = require('../models/CreditTransaction');
    
    const skip = (page - 1) * limit;
    
    const [transactions, total] = await Promise.all([
      CreditTransaction.find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('relatedRequestId', 'title status'),
      CreditTransaction.countDocuments({ userId }),
    ]);

    return {
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }
}

module.exports = new UserService();
