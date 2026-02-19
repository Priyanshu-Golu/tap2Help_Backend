const mongoose = require('mongoose');

const helpRequestSchema = new mongoose.Schema(
  {
    requesterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    helperId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      required: true,
      enum: [
        'HOME_REPAIR',
        'MOVING',
        'CLEANING',
        'TUTORING',
        'TECH_SUPPORT',
        'DELIVERY',
        'PERSONAL_CARE',
        'PET_CARE',
        'GARDENING',
        'OTHER',
      ],
    },
    urgency: {
      type: String,
      enum: ['LOW', 'MEDIUM', 'HIGH', 'URGENT'],
      default: 'MEDIUM',
    },
    status: {
      type: String,
      enum: ['OPEN', 'ACCEPTED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      default: 'OPEN',
      index: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
      address: {
        street: String,
        city: String,
        state: String,
        zipCode: String,
        country: String,
      },
    },
    creditsOffered: {
      type: Number,
      required: true,
      min: 0,
    },
    creditsPaid: {
      type: Number,
      default: 0,
      min: 0,
    },
    scheduledAt: {
      type: Date,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancellationReason: {
      type: String,
      maxlength: 500,
    },
    images: [{
      type: String, // Cloudinary URLs
    }],
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
helpRequestSchema.index({ 'location.coordinates': '2dsphere' });
helpRequestSchema.index({ requesterId: 1, status: 1 });
helpRequestSchema.index({ helperId: 1, status: 1 });
helpRequestSchema.index({ status: 1, createdAt: -1 });
helpRequestSchema.index({ category: 1, status: 1 });
helpRequestSchema.index({ deletedAt: 1 });

// Soft delete query helper
helpRequestSchema.query.active = function() {
  return this.where({ deletedAt: null });
};

// Instance method to check if request can be accepted
helpRequestSchema.methods.canBeAccepted = function() {
  return this.status === 'OPEN' && !this.helperId;
};

// Instance method to check if request can be cancelled
helpRequestSchema.methods.canBeCancelled = function(userId, userRole) {
  if (this.status === 'CANCELLED' || this.status === 'COMPLETED') {
    return false;
  }
  // Requester can cancel anytime, helper can cancel if not completed
  return this.requesterId.toString() === userId.toString() ||
         (this.helperId && this.helperId.toString() === userId.toString() && this.status !== 'COMPLETED') ||
         userRole === 'ADMIN';
};

module.exports = mongoose.model('HelpRequest', helpRequestSchema);
