const Notification = require('../models/Notification');
const User = require('../models/User');
const { getFirebaseApp } = require('../config/firebase');
const logger = require('../utils/logger');

class NotificationService {
  async createNotification(userId, type, title, message, data = {}, relatedRequestId = null, relatedUserId = null) {
    const notification = await Notification.create({
      userId,
      type,
      title,
      message,
      data,
      relatedRequestId,
      relatedUserId,
    });

    // Send push notification if FCM is configured
    try {
      await this.sendPushNotification(userId, notification);
    } catch (error) {
      logger.warn(`Failed to send push notification: ${error.message}`);
    }

    return notification;
  }

  async sendPushNotification(userId, notification) {
    const user = await User.findById(userId);
    
    if (!user || !user.fcmToken) {
      return; // No FCM token, skip push notification
    }

    const firebaseApp = getFirebaseApp();
    if (!firebaseApp) {
      return; // Firebase not configured
    }

    const messaging = firebaseApp.messaging();
    
    const message = {
      notification: {
        title: notification.title,
        body: notification.message,
      },
      data: {
        type: notification.type,
        notificationId: notification._id.toString(),
        ...(notification.relatedRequestId && { requestId: notification.relatedRequestId.toString() }),
        ...(notification.relatedUserId && { userId: notification.relatedUserId.toString() }),
      },
      token: user.fcmToken,
    };

    try {
      const response = await messaging.send(message);
      notification.pushSent = true;
      notification.pushSentAt = new Date();
      await notification.save();
      logger.info(`Push notification sent: ${response}`);
    } catch (error) {
      logger.error(`Push notification error: ${error.message}`);
      // If token is invalid, remove it
      if (error.code === 'messaging/invalid-registration-token' || 
          error.code === 'messaging/registration-token-not-registered') {
        user.fcmToken = null;
        await user.save();
      }
      throw error;
    }
  }

  async getNotifications(userId, page = 1, limit = 20, unreadOnly = false) {
    const skip = (page - 1) * limit;
    
    const query = { userId };
    if (unreadOnly) {
      query.isRead = false;
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('relatedRequestId', 'title status')
        .populate('relatedUserId', 'firstName lastName'),
      Notification.countDocuments({ userId }),
      Notification.countDocuments({ userId, isRead: false }),
    ]);

    return {
      notifications,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
      unreadCount,
    };
  }

  async markAsRead(userId, notificationIds) {
    const result = await Notification.updateMany(
      {
        _id: { $in: notificationIds },
        userId,
      },
      {
        isRead: true,
        readAt: new Date(),
      }
    );

    return { updated: result.modifiedCount };
  }

  async markAllAsRead(userId) {
    const result = await Notification.updateMany(
      {
        userId,
        isRead: false,
      },
      {
        isRead: true,
        readAt: new Date(),
      }
    );

    return { updated: result.modifiedCount };
  }
}

module.exports = new NotificationService();
