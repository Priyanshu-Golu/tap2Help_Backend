const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: function() {
        return !this.phone; // Email or phone is required
      },
      lowercase: true,
      trim: true,
      unique: true,
      sparse: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    phone: {
      type: String,
      required: function() {
        return !this.email; // Email or phone is required
      },
      trim: true,
      unique: true,
      sparse: true,
      match: [/^\+?[1-9]\d{1,14}$/, 'Please provide a valid phone number'],
    },
    password: {
      type: String,
      required: function() {
        return this.email; // Password required only for email-based auth
      },
      minlength: 6,
      select: false, // Don't return password by default
    },
    firstName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    lastName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 50,
    },
    profilePicture: {
      type: String,
      default: null,
    },
    role: {
      type: String,
      enum: ['USER', 'HELPER', 'PROFESSIONAL', 'ADMIN'],
      default: 'USER',
    },
    credits: {
      type: Number,
      default: 100, // Starting credits
      min: 0,
    },
    badges: [{
      type: String,
      enum: ['TOP_HELPER', 'VERIFIED', 'EARLY_ADOPTER'],
    }],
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
    },
    address: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    refreshToken: {
      type: String,
      select: false,
    },
    lastLogin: {
      type: Date,
    },
    stats: {
      tasksCompleted: {
        type: Number,
        default: 0,
      },
      tasksCreated: {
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
    fcmToken: {
      type: String,
      default: null,
    },
    deletedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Indexes (email and phone indexes are created automatically via unique: true)
userSchema.index({ 'location.coordinates': '2dsphere' });
userSchema.index({ role: 1 });
userSchema.index({ isActive: 1, isBlocked: 1 });
userSchema.index({ deletedAt: 1 });

// Hash password before saving
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Instance method to compare password
userSchema.methods.comparePassword = async function(candidatePassword) {
  if (!this.password) {
    return false;
  }
  return await bcrypt.compare(candidatePassword, this.password);
};

// Instance method to get full name
userSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

// Soft delete query helper
userSchema.query.active = function() {
  return this.where({ deletedAt: null });
};

// Static method to find by email or phone
userSchema.statics.findByEmailOrPhone = function(identifier) {
  const isEmail = /^\S+@\S+\.\S+$/.test(identifier);
  return this.findOne({
    $or: [
      isEmail ? { email: identifier.toLowerCase() } : { phone: identifier },
    ],
    deletedAt: null,
  });
};

module.exports = mongoose.model('User', userSchema);
