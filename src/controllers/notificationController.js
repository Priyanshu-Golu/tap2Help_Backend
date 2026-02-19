const notificationService = require('../services/notificationService');
const asyncHandler = require('../utils/asyncHandler');

class NotificationController {
  getNotifications = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const unreadOnly = req.query.unreadOnly === 'true';
    
    const result = await notificationService.getNotifications(
      req.user.userId,
      page,
      limit,
      unreadOnly
    );
    
    res.json({
      success: true,
      data: result,
    });
  });

  markAsRead = asyncHandler(async (req, res) => {
    const { notificationIds } = req.body;
    
    if (!Array.isArray(notificationIds) || notificationIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'notificationIds must be a non-empty array',
      });
    }
    
    const result = await notificationService.markAsRead(
      req.user.userId,
      notificationIds
    );
    
    res.json({
      success: true,
      message: 'Notifications marked as read',
      data: result,
    });
  });

  markAllAsRead = asyncHandler(async (req, res) => {
    const result = await notificationService.markAllAsRead(req.user.userId);
    
    res.json({
      success: true,
      message: 'All notifications marked as read',
      data: result,
    });
  });
}

module.exports = new NotificationController();
