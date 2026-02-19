const creditService = require('../services/creditService');
const asyncHandler = require('../utils/asyncHandler');

class CreditController {
  earnCredits = asyncHandler(async (req, res) => {
    const { amount, description, relatedRequestId, metadata } = req.body;
    
    const result = await creditService.earnCredits(
      req.user.userId,
      amount,
      description,
      relatedRequestId,
      metadata
    );
    
    res.json({
      success: true,
      message: 'Credits earned successfully',
      data: result,
    });
  });

  spendCredits = asyncHandler(async (req, res) => {
    const { amount, description, relatedRequestId, metadata } = req.body;
    
    const result = await creditService.spendCredits(
      req.user.userId,
      amount,
      description,
      relatedRequestId,
      metadata
    );
    
    res.json({
      success: true,
      message: 'Credits spent successfully',
      data: result,
    });
  });

  getHistory = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    
    const result = await creditService.getCreditHistory(req.user.userId, page, limit);
    
    res.json({
      success: true,
      data: result,
    });
  });
}

module.exports = new CreditController();
