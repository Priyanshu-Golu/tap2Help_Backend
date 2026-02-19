const reviewService = require('../services/reviewService');
const asyncHandler = require('../utils/asyncHandler');

class ReviewController {
  createReview = asyncHandler(async (req, res) => {
    const review = await reviewService.createReview(req.user.userId, req.body);
    
    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: { review },
    });
  });

  getReviewsByUserId = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    
    const result = await reviewService.getReviewsByUserId(req.params.userId, page, limit);
    
    res.json({
      success: true,
      data: result,
    });
  });

  deleteReview = asyncHandler(async (req, res) => {
    const result = await reviewService.deleteReview(
      req.params.id,
      req.user.userId
    );
    
    res.json({
      success: true,
      message: result.message,
    });
  });
}

module.exports = new ReviewController();
