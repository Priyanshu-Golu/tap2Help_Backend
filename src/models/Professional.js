const mongoose = require('mongoose');

const professionalSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
      enum: [
        'PLUMBER',
        'ELECTRICIAN',
        'CARPENTER',
        'PAINTER',
        'MECHANIC',
        'TUTOR',
        'CLEANER',
        'LANDSCAPER',
        'TECH_SUPPORT',
        'PERSONAL_TRAINER',
        'OTHER',
      ],
    },
    specialties: [{
      type: String,
      trim: true,
    }],
    hourlyRate: {
      type: Number,
      required: true,
      min: 0,
    },
    experience: {
      type: Number, // Years of experience
      min: 0,
      default: 0,
    },
    bio: {
      type: String,
      maxlength: 1000,
      trim: true,
    },
    certifications: [{
      name: String,
      issuer: String,
      year: Number,
    }],
    availability: {
      monday: { available: Boolean, hours: String },
      tuesday: { available: Boolean, hours: String },
      wednesday: { available: Boolean, hours: String },
      thursday: { available: Boolean, hours: String },
      friday: { available: Boolean, hours: String },
      saturday: { available: Boolean, hours: String },
      sunday: { available: Boolean, hours: String },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        default: null,
      },
      serviceRadius: {
        type: Number, // in kilometers
        default: 50,
        min: 1,
        max: 500,
      },
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    stats: {
      totalBookings: {
        type: Number,
        default: 0,
      },
      completedBookings: {
        type: Number,
        default: 0,
      },
      rating: {
        type: Number,
        default: 0,
        min: 0,
        max: 5,
      },
      totalReviews: {
        type: Number,
        default: 0,
      },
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
professionalSchema.index({ 'location.coordinates': '2dsphere' });
professionalSchema.index({ category: 1, isActive: 1, isVerified: 1 });
professionalSchema.index({ userId: 1 });
professionalSchema.index({ deletedAt: 1 });

// Soft delete query helper
professionalSchema.query.active = function() {
  return this.where({ deletedAt: null });
};

module.exports = mongoose.model('Professional', professionalSchema);
