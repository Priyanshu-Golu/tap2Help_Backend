const Professional = require('../models/Professional');
const User = require('../models/User');
const Booking = require('../models/Booking');
const creditService = require('./creditService');
const notificationService = require('./notificationService');
const { NotFoundError, ValidationError, AuthorizationError } = require('../utils/errors');
const logger = require('../utils/logger');

class ProfessionalService {
  async register(userId, professionalData) {
    const user = await User.findById(userId).active();
    
    if (!user) {
      throw new NotFoundError('User');
    }

    if (user.role !== 'PROFESSIONAL') {
      throw new ValidationError('User role must be PROFESSIONAL to register as professional');
    }

    // Check if already registered
    const existing = await Professional.findOne({ userId, deletedAt: null });
    if (existing) {
      throw new ValidationError('User is already registered as a professional');
    }

    const professional = await Professional.create({
      userId,
      ...professionalData,
      location: professionalData.latitude && professionalData.longitude ? {
        type: 'Point',
        coordinates: [professionalData.longitude, professionalData.latitude],
      } : null,
    });

    logger.info(`Professional registered: ${professional._id} for user ${userId}`);

    return await Professional.findById(professional._id)
      .populate('userId', 'firstName lastName profilePicture email phone');
  }

  async getProfessionals(filters = {}, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    
    const query = {
      isActive: true,
      deletedAt: null,
      ...filters,
    };

    const [professionals, total] = await Promise.all([
      Professional.find(query)
        .populate('userId', 'firstName lastName profilePicture rating stats')
        .sort({ 'stats.rating': -1, 'stats.totalReviews': -1 })
        .skip(skip)
        .limit(limit),
      Professional.countDocuments(query),
    ]);

    return {
      professionals,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }

  async getProfessionalById(professionalId) {
    const professional = await Professional.findById(professionalId)
      .populate('userId', 'firstName lastName profilePicture email phone rating stats')
      .active();

    if (!professional) {
      throw new NotFoundError('Professional');
    }

    return professional;
  }

  async updateProfessional(professionalId, userId, updateData) {
    const professional = await Professional.findById(professionalId).active();
    
    if (!professional) {
      throw new NotFoundError('Professional');
    }

    if (professional.userId.toString() !== userId) {
      throw new AuthorizationError('Not authorized to update this professional profile');
    }

    const allowedFields = [
      'category',
      'specialties',
      'hourlyRate',
      'experience',
      'bio',
      'certifications',
      'availability',
      'serviceRadius',
    ];

    allowedFields.forEach((field) => {
      if (updateData[field] !== undefined) {
        professional[field] = updateData[field];
      }
    });

    // Update location if provided
    if (updateData.latitude && updateData.longitude) {
      professional.location = {
        type: 'Point',
        coordinates: [updateData.longitude, updateData.latitude],
      };
    }

    await professional.save();
    logger.info(`Professional updated: ${professionalId}`);

    return await Professional.findById(professionalId)
      .populate('userId', 'firstName lastName profilePicture');
  }

  async bookProfessional(professionalId, clientId, bookingData) {
    const professional = await Professional.findById(professionalId).active();
    
    if (!professional) {
      throw new NotFoundError('Professional');
    }

    if (!professional.isActive) {
      throw new ValidationError('Professional is not currently active');
    }

    if (professional.userId.toString() === clientId) {
      throw new ValidationError('Cannot book yourself');
    }

    // Calculate total cost
    const totalCost = professional.hourlyRate * bookingData.duration;

    // Check if client has enough credits
    const client = await User.findById(clientId);
    if (client.credits < totalCost) {
      throw new ValidationError('Insufficient credits for this booking');
    }

    const session = await require('mongoose').startSession();
    session.startTransaction();

    try {
      // Create booking
      const booking = await Booking.create([{
        clientId,
        professionalId: professional._id,
        serviceType: professional.category,
        ...bookingData,
        totalCost,
        location: bookingData.latitude && bookingData.longitude ? {
          type: 'Point',
          coordinates: [bookingData.longitude, bookingData.latitude],
          address: bookingData.address || {},
        } : null,
      }], { session });

      // Deduct credits
      await creditService.spendCredits(
        clientId,
        totalCost,
        `Booked professional service: ${professional.category}`,
        booking[0]._id,
        { professionalId: professional._id, bookingId: booking[0]._id }
      );

      // Update professional stats
      professional.stats.totalBookings += 1;
      await professional.save({ session });

      // Notify professional
      await notificationService.createNotification(
        professional.userId,
        'PROFESSIONAL_BOOKED',
        'New booking received',
        `You have a new booking for ${bookingData.duration} hours.`,
        { bookingId: booking[0]._id, clientId },
        null,
        clientId
      );

      // Notify client
      await notificationService.createNotification(
        clientId,
        'PROFESSIONAL_BOOKED',
        'Booking confirmed',
        `Your booking with ${professional.category} professional has been confirmed.`,
        { bookingId: booking[0]._id, professionalId: professional._id },
        null,
        professional.userId
      );

      await session.commitTransaction();
      logger.info(`Professional booked: ${professionalId} by client ${clientId}`);

      return await Booking.findById(booking[0]._id)
        .populate('clientId', 'firstName lastName profilePicture')
        .populate('professionalId');
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }
}

module.exports = new ProfessionalService();
