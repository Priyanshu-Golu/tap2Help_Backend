const User = require('../models/User');
const HelpRequest = require('../models/HelpRequest');
const Professional = require('../models/Professional');
const Review = require('../models/Review');
const { NotFoundError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

class AdminService {
  async getUsers(filters = {}, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const query = {
      deletedAt: null,
      ...filters,
    };

    const [users, total] = await Promise.all([
      User.find(query)
        .select('-password -refreshToken')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(query),
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async getUserById(userId) {
    const user = await User.findById(userId)
      .select('-password -refreshToken')
      .active();

    if (!user) {
      throw new NotFoundError('User');
    }

    return user;
  }

  async blockUser(userId, reason = null) {
    const user = await User.findById(userId).active();
    
    if (!user) {
      throw new NotFoundError('User');
    }

    if (user.role === 'ADMIN') {
      throw new ValidationError('Cannot block admin users');
    }

    user.isBlocked = true;
    await user.save();

    logger.warn(`User blocked: ${userId} - Reason: ${reason || 'No reason provided'}`);

    return user;
  }

  async unblockUser(userId) {
    const user = await User.findById(userId);
    
    if (!user) {
      throw new NotFoundError('User');
    }

    user.isBlocked = false;
    await user.save();

    logger.info(`User unblocked: ${userId}`);

    return user;
  }

  async getRequests(filters = {}, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const query = {
      deletedAt: null,
      ...filters,
    };

    const [requests, total] = await Promise.all([
      HelpRequest.find(query)
        .populate('requesterId', 'firstName lastName email phone')
        .populate('helperId', 'firstName lastName email phone')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      HelpRequest.countDocuments(query),
    ]);

    return {
      requests,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async getRequestById(requestId) {
    const request = await HelpRequest.findById(requestId)
      .populate('requesterId', 'firstName lastName email phone')
      .populate('helperId', 'firstName lastName email phone')
      .active();

    if (!request) {
      throw new NotFoundError('Help request');
    }

    return request;
  }

  async getDashboardStats() {
    const [
      totalUsers,
      activeUsers,
      blockedUsers,
      totalRequests,
      openRequests,
      completedRequests,
      totalProfessionals,
      activeProfessionals,
      totalReviews,
    ] = await Promise.all([
      User.countDocuments({ deletedAt: null }),
      User.countDocuments({ deletedAt: null, isActive: true, isBlocked: false }),
      User.countDocuments({ deletedAt: null, isBlocked: true }),
      HelpRequest.countDocuments({ deletedAt: null }),
      HelpRequest.countDocuments({ deletedAt: null, status: 'OPEN' }),
      HelpRequest.countDocuments({ deletedAt: null, status: 'COMPLETED' }),
      Professional.countDocuments({ deletedAt: null }),
      Professional.countDocuments({ deletedAt: null, isActive: true }),
      Review.countDocuments({ deletedAt: null }),
    ]);

    return {
      users: {
        total: totalUsers,
        active: activeUsers,
        blocked: blockedUsers,
      },
      requests: {
        total: totalRequests,
        open: openRequests,
        completed: completedRequests,
      },
      professionals: {
        total: totalProfessionals,
        active: activeProfessionals,
      },
      reviews: {
        total: totalReviews,
      },
    };
  }

  async deleteRequest(requestId, reason = null) {
    const request = await HelpRequest.findById(requestId).active();
    
    if (!request) {
      throw new NotFoundError('Help request');
    }

    // Soft delete
    request.deletedAt = new Date();
    await request.save();

    logger.warn(`Request deleted by admin: ${requestId} - Reason: ${reason || 'No reason provided'}`);

    return { message: 'Request deleted successfully' };
  }

  async verifyProfessional(professionalId) {
    const professional = await Professional.findById(professionalId).active();
    
    if (!professional) {
      throw new NotFoundError('Professional');
    }

    professional.isVerified = true;
    await professional.save();

    logger.info(`Professional verified: ${professionalId}`);

    return professional;
  }
}

module.exports = new AdminService();
