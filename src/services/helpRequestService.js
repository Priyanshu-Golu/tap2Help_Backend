const mongoose = require('mongoose');
const HelpRequest = require('../models/HelpRequest');
const User = require('../models/User');
const creditService = require('./creditService');
const notificationService = require('./notificationService');
const { NotFoundError, ValidationError, AuthorizationError } = require('../utils/errors');
const logger = require('../utils/logger');

class HelpRequestService {
  async createRequest(userId, requestData) {
    const user = await User.findById(userId).active();
    
    if (!user) {
      throw new NotFoundError('User');
    }

    // Check if user has enough credits
    if (user.credits < requestData.creditsOffered) {
      throw new ValidationError('Insufficient credits to create this request');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // Create request
      const request = await HelpRequest.create([{
        requesterId: userId,
        ...requestData,
        location: {
          type: 'Point',
          coordinates: [requestData.longitude, requestData.latitude],
          address: requestData.address || {},
        },
      }], { session });

      // Deduct credits
      await creditService.spendCredits(
        userId,
        requestData.creditsOffered,
        `Created help request: ${requestData.title}`,
        request[0]._id,
        { requestTitle: requestData.title }
      );

      // Create notification for nearby helpers
      await notificationService.createNotification(
        userId,
        'REQUEST_CREATED',
        'Your help request has been created',
        `Your request "${requestData.title}" is now visible to nearby helpers.`,
        { requestId: request[0]._id }
      );

      await session.commitTransaction();
      logger.info(`Help request created: ${request[0]._id} by user ${userId}`);

      return await HelpRequest.findById(request[0]._id)
        .populate('requesterId', 'firstName lastName profilePicture')
        .populate('helperId', 'firstName lastName profilePicture');
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async getNearbyRequests(userId, latitude, longitude, radiusKm = 10, filters = {}) {
    const locationService = require('./locationService');
    return await locationService.findNearbyRequests(userId, latitude, longitude, radiusKm, filters);
  }

  async getRequestById(requestId, userId = null) {
    const request = await HelpRequest.findById(requestId)
      .populate('requesterId', 'firstName lastName profilePicture rating stats')
      .populate('helperId', 'firstName lastName profilePicture rating stats')
      .active();

    if (!request) {
      throw new NotFoundError('Help request');
    }

    // Check if user has permission to view
    if (userId) {
      const canView = 
        request.requesterId._id.toString() === userId ||
        (request.helperId && request.helperId._id.toString() === userId);
      
      if (!canView) {
        // Still return, but might want to restrict some fields
      }
    }

    return request;
  }

  async updateRequest(requestId, userId, updateData) {
    const request = await HelpRequest.findById(requestId).active();
    
    if (!request) {
      throw new NotFoundError('Help request');
    }

    // Only requester can update
    if (request.requesterId.toString() !== userId) {
      throw new AuthorizationError('Only the requester can update this request');
    }

    // Can't update if already accepted or completed
    if (['ACCEPTED', 'IN_PROGRESS', 'COMPLETED'].includes(request.status)) {
      throw new ValidationError('Cannot update request in current status');
    }

    const allowedFields = ['title', 'description', 'category', 'urgency', 'scheduledAt', 'images'];
    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        request[field] = updateData[field];
      }
    });

    // Update location if provided
    if (updateData.latitude && updateData.longitude) {
      request.location.coordinates = [updateData.longitude, updateData.latitude];
      if (updateData.address) {
        request.location.address = { ...request.location.address, ...updateData.address };
      }
    }

    await request.save();
    logger.info(`Help request updated: ${requestId}`);

    return await HelpRequest.findById(requestId)
      .populate('requesterId', 'firstName lastName profilePicture')
      .populate('helperId', 'firstName lastName profilePicture');
  }

  async deleteRequest(requestId, userId) {
    const request = await HelpRequest.findById(requestId).active();
    
    if (!request) {
      throw new NotFoundError('Help request');
    }

    // Only requester can delete
    if (request.requesterId.toString() !== userId) {
      throw new AuthorizationError('Only the requester can delete this request');
    }

    // Can't delete if already accepted or in progress
    if (['ACCEPTED', 'IN_PROGRESS'].includes(request.status)) {
      throw new ValidationError('Cannot delete request in current status');
    }

    // Soft delete
    request.deletedAt = new Date();
    await request.save();

    // Refund credits if not completed
    if (request.status === 'OPEN' && request.creditsOffered > 0) {
      await creditService.refundCredits(
        userId,
        request.creditsOffered,
        `Refund for cancelled request: ${request.title}`,
        requestId
      );
    }

    logger.info(`Help request deleted: ${requestId}`);

    return { message: 'Request deleted successfully' };
  }

  async acceptRequest(requestId, helperId) {
    const request = await HelpRequest.findById(requestId).active();
    
    if (!request) {
      throw new NotFoundError('Help request');
    }

    if (!request.canBeAccepted()) {
      throw new ValidationError('Request cannot be accepted');
    }

    // Check if helper is the requester
    if (request.requesterId.toString() === helperId) {
      throw new ValidationError('Cannot accept your own request');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      request.helperId = helperId;
      request.status = 'ACCEPTED';
      await request.save({ session });

      // Notify requester
      await notificationService.createNotification(
        request.requesterId,
        'REQUEST_ACCEPTED',
        'Your request has been accepted',
        `Your request "${request.title}" has been accepted by a helper.`,
        { requestId: request._id, helperId }
      );

      // Notify helper
      await notificationService.createNotification(
        helperId,
        'REQUEST_ACCEPTED',
        'Request accepted',
        `You have accepted the request "${request.title}".`,
        { requestId: request._id }
      );

      await session.commitTransaction();
      logger.info(`Request accepted: ${requestId} by helper ${helperId}`);

      return await HelpRequest.findById(requestId)
        .populate('requesterId', 'firstName lastName profilePicture')
        .populate('helperId', 'firstName lastName profilePicture');
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async updateRequestStatus(requestId, userId, newStatus, reason = null) {
    const request = await HelpRequest.findById(requestId).active();
    
    if (!request) {
      throw new NotFoundError('Help request');
    }

    // Verify user has permission
    const isRequester = request.requesterId.toString() === userId;
    const isHelper = request.helperId && request.helperId.toString() === userId;

    if (!isRequester && !isHelper) {
      throw new AuthorizationError('Not authorized to update this request');
    }

    const validTransitions = {
      'OPEN': ['CANCELLED'],
      'ACCEPTED': ['IN_PROGRESS', 'CANCELLED'],
      'IN_PROGRESS': ['COMPLETED', 'CANCELLED'],
      'COMPLETED': [],
      'CANCELLED': [],
    };

    if (!validTransitions[request.status].includes(newStatus)) {
      throw new ValidationError(`Invalid status transition from ${request.status} to ${newStatus}`);
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      request.status = newStatus;

      if (newStatus === 'COMPLETED') {
        request.completedAt = new Date();
        
        // Pay credits to helper
        if (request.helperId && request.creditsOffered > 0) {
          await creditService.earnCredits(
            request.helperId,
            request.creditsOffered,
            `Completed help request: ${request.title}`,
            requestId
          );
          request.creditsPaid = request.creditsOffered;

          // Update user stats
          const helper = await User.findById(request.helperId);
          if (helper) {
            helper.stats.tasksCompleted += 1;
            await helper.save({ session });
          }
        }

        // Update requester stats
        const requester = await User.findById(request.requesterId);
        if (requester) {
          requester.stats.tasksCreated += 1;
          await requester.save({ session });
        }
      } else if (newStatus === 'CANCELLED') {
        request.cancelledAt = new Date();
        request.cancellationReason = reason;

        // Refund credits to requester if not completed
        if (request.status !== 'COMPLETED' && request.creditsOffered > 0) {
          await creditService.refundCredits(
            request.requesterId,
            request.creditsOffered,
            `Refund for cancelled request: ${request.title}`,
            requestId
          );
        }
      } else if (newStatus === 'IN_PROGRESS') {
        // Helper started working
      }

      await request.save({ session });

      // Create notifications
      const notificationType = {
        'COMPLETED': 'REQUEST_COMPLETED',
        'CANCELLED': 'REQUEST_CANCELLED',
        'IN_PROGRESS': 'REQUEST_ACCEPTED',
      }[newStatus];

      if (notificationType) {
        const notifyUserId = isRequester ? request.helperId : request.requesterId;
        if (notifyUserId) {
          await notificationService.createNotification(
            notifyUserId,
            notificationType,
            `Request ${newStatus.toLowerCase()}`,
            `The request "${request.title}" has been ${newStatus.toLowerCase()}.`,
            { requestId: request._id }
          );
        }
      }

      await session.commitTransaction();
      logger.info(`Request status updated: ${requestId} to ${newStatus}`);

      return await HelpRequest.findById(requestId)
        .populate('requesterId', 'firstName lastName profilePicture')
        .populate('helperId', 'firstName lastName profilePicture');
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }
}

module.exports = new HelpRequestService();
