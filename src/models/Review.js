const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    reviewerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    revieweeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'HelpRequest',
      required: true,
      unique: true, // One review per request
      index: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      maxlength: 1000,
      trim: true,
    },
    type: {
      type: String,
      enum: ['HELPER_TO_REQUESTER', 'REQUESTER_TO_HELPER'],
      required: true,
    },
    isVerified: {
      type: Boolean,
      default: false, // For anti-spam checks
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
reviewSchema.index({ revieweeId: 1, deletedAt: 1 });
reviewSchema.index({ reviewerId: 1, requestId: 1 });
reviewSchema.index({ deletedAt: 1 });

// Soft delete query helper
reviewSchema.query.active = function() {
  return this.where({ deletedAt: null });
};

module.exports = mongoose.model('Review', reviewSchema);
