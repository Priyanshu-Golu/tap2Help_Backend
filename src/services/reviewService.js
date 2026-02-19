const Review = require('../models/Review');
const HelpRequest = require('../models/HelpRequest');
const User = require('../models/User');
const { NotFoundError, ValidationError, AuthorizationError } = require('../utils/errors');
const logger = require('../utils/logger');

class ReviewService {
  async createReview(userId, reviewData) {
    const { requestId, rating, comment, type } = reviewData;

    // Verify request exists and is completed
    const request = await HelpRequest.findById(requestId).active();
    if (!request) {
      throw new NotFoundError('Help request');
    }

    if (request.status !== 'COMPLETED') {
      throw new ValidationError('Can only review completed requests');
    }

    // Verify user is part of this request
    const isRequester = request.requesterId.toString() === userId;
    const isHelper = request.helperId && request.helperId.toString() === userId;

    if (!isRequester && !isHelper) {
      throw new AuthorizationError('Not authorized to review this request');
    }

    // Verify type matches user role
    if (type === 'REQUESTER_TO_HELPER' && !isRequester) {
      throw new ValidationError('Only requester can leave requester-to-helper review');
    }
    if (type === 'HELPER_TO_REQUESTER' && !isHelper) {
      throw new ValidationError('Only helper can leave helper-to-requester review');
    }

    // Check if review already exists
    const existingReview = await Review.findOne({
      requestId,
      type,
      deletedAt: null,
    });

    if (existingReview) {
      throw new ValidationError('Review already exists for this request');
    }

    // Determine reviewee
    const revieweeId = type === 'REQUESTER_TO_HELPER' 
      ? request.helperId 
      : request.requesterId;

    if (!revieweeId) {
      throw new ValidationError('Invalid review type for this request');
    }

    // Create review
    const review = await Review.create({
      reviewerId: userId,
      revieweeId,
      requestId,
      rating,
      comment,
      type,
      isVerified: true, // Auto-verify for completed requests
    });

    // Update reviewee's rating
    await this.updateUserRating(revieweeId);

    logger.info(`Review created: ${review._id} by user ${userId}`);

    return await Review.findById(review._id)
      .populate('reviewerId', 'firstName lastName profilePicture')
      .populate('revieweeId', 'firstName lastName profilePicture')
      .populate('requestId', 'title');
  }

  async updateUserRating(userId) {
    const reviews = await Review.find({
      revieweeId: userId,
      deletedAt: null,
    });

    if (reviews.length === 0) {
      return;
    }

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const averageRating = totalRating / reviews.length;

    const user = await User.findById(userId);
    if (user) {
      user.stats.rating = Math.round(averageRating * 10) / 10; // Round to 1 decimal
      user.stats.totalReviews = reviews.length;
      await user.save();
    }
  }

  async getReviewsByUserId(userId, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [reviews, total] = await Promise.all([
      Review.find({ revieweeId: userId, deletedAt: null })
        .populate('reviewerId', 'firstName lastName profilePicture')
        .populate('requestId', 'title')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Review.countDocuments({ revieweeId: userId, deletedAt: null }),
    ]);

    // Calculate average rating
    const ratings = reviews.map(r => r.rating);
    const averageRating = ratings.length > 0
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : 0;

    return {
      reviews,
      averageRating: Math.round(averageRating * 10) / 10,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async deleteReview(reviewId, userId) {
    const review = await Review.findById(reviewId).active();
    
    if (!review) {
      throw new NotFoundError('Review');
    }

    if (review.reviewerId.toString() !== userId) {
      throw new AuthorizationError('Not authorized to delete this review');
    }

    // Soft delete
    review.deletedAt = new Date();
    await review.save();

    // Recalculate reviewee's rating
    await this.updateUserRating(review.revieweeId);

    logger.info(`Review deleted: ${reviewId}`);

    return { message: 'Review deleted successfully' };
  }
}

module.exports = new ReviewService();
