const User = require('../models/User');
const HelpRequest = require('../models/HelpRequest');
const Professional = require('../models/Professional');
const { NotFoundError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

class LocationService {
  async setUserLocation(userId, locationData) {
    const user = await User.findById(userId).active();
    
    if (!user) {
      throw new NotFoundError('User');
    }

    const { latitude, longitude, address } = locationData;

    if (!latitude || !longitude) {
      throw new ValidationError('Latitude and longitude are required');
    }

    if (latitude < -90 || latitude > 90) {
      throw new ValidationError('Invalid latitude. Must be between -90 and 90');
    }

    if (longitude < -180 || longitude > 180) {
      throw new ValidationError('Invalid longitude. Must be between -180 and 180');
    }

    user.location = {
      type: 'Point',
      coordinates: [longitude, latitude], // MongoDB uses [longitude, latitude]
    };

    if (address) {
      user.address = {
        ...user.address,
        ...address,
      };
    }

    await user.save();
    logger.info(`Location updated for user: ${userId}`);

    return user;
  }

  async findNearbyRequests(userId, latitude, longitude, radiusKm = 10, filters = {}) {
    const user = await User.findById(userId).active();
    
    if (!user) {
      throw new NotFoundError('User');
    }

    if (!latitude || !longitude) {
      throw new ValidationError('Latitude and longitude are required');
    }

    const query = {
      status: { $in: ['OPEN', 'ACCEPTED'] },
      deletedAt: null,
      requesterId: { $ne: userId }, // Don't show user's own requests
      ...filters,
    };

    const requests = await HelpRequest.find({
      ...query,
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
          $maxDistance: radiusKm * 1000, // Convert km to meters
        },
      },
    })
      .populate('requesterId', 'firstName lastName profilePicture rating')
      .populate('helperId', 'firstName lastName profilePicture')
      .sort({ createdAt: -1 })
      .limit(50);

    return requests;
  }

  async findNearbyHelpers(userId, latitude, longitude, radiusKm = 10, category = null) {
    const user = await User.findById(userId).active();
    
    if (!user) {
      throw new NotFoundError('User');
    }

    if (!latitude || !longitude) {
      throw new ValidationError('Latitude and longitude are required');
    }

    const query = {
      isActive: true,
      deletedAt: null,
      'location.coordinates': { $ne: null },
    };

    if (category) {
      query.category = category;
    }

    const professionals = await Professional.find({
      ...query,
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [longitude, latitude],
          },
          $maxDistance: radiusKm * 1000, // Convert km to meters
        },
      },
    })
      .populate('userId', 'firstName lastName profilePicture rating stats')
      .sort({ 'stats.rating': -1, 'stats.totalReviews': -1 })
      .limit(50);

    return professionals;
  }
}

module.exports = new LocationService();
