const mongoose = require('mongoose');
const User = require('../models/User');
const CreditTransaction = require('../models/CreditTransaction');
const { NotFoundError, ValidationError } = require('../utils/errors');
const logger = require('../utils/logger');

class CreditService {
  async earnCredits(userId, amount, description, relatedRequestId = null, metadata = {}) {
    if (amount <= 0) {
      throw new ValidationError('Credit amount must be greater than 0');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const user = await User.findById(userId).session(session);
      
      if (!user) {
        throw new NotFoundError('User');
      }

      const newBalance = user.credits + amount;

      // Update user credits
      user.credits = newBalance;
      await user.save({ session });

      // Create transaction record
      const transaction = await CreditTransaction.create([{
        userId,
        type: 'EARN',
        amount,
        balanceAfter: newBalance,
        description,
        relatedRequestId,
        status: 'COMPLETED',
        metadata,
      }], { session });

      await session.commitTransaction();
      logger.info(`Credits earned: ${amount} for user ${userId}`);

      return {
        transaction: transaction[0],
        newBalance,
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async spendCredits(userId, amount, description, relatedRequestId = null, metadata = {}) {
    if (amount <= 0) {
      throw new ValidationError('Credit amount must be greater than 0');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const user = await User.findById(userId).session(session);
      
      if (!user) {
        throw new NotFoundError('User');
      }

      if (user.credits < amount) {
        throw new ValidationError('Insufficient credits');
      }

      const newBalance = user.credits - amount;

      // Update user credits
      user.credits = newBalance;
      await user.save({ session });

      // Create transaction record
      const transaction = await CreditTransaction.create([{
        userId,
        type: 'SPEND',
        amount,
        balanceAfter: newBalance,
        description,
        relatedRequestId,
        status: 'COMPLETED',
        metadata,
      }], { session });

      await session.commitTransaction();
      logger.info(`Credits spent: ${amount} by user ${userId}`);

      return {
        transaction: transaction[0],
        newBalance,
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async refundCredits(userId, amount, description, relatedRequestId = null, metadata = {}) {
    if (amount <= 0) {
      throw new ValidationError('Credit amount must be greater than 0');
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      const user = await User.findById(userId).session(session);
      
      if (!user) {
        throw new NotFoundError('User');
      }

      const newBalance = user.credits + amount;

      // Update user credits
      user.credits = newBalance;
      await user.save({ session });

      // Create transaction record
      const transaction = await CreditTransaction.create([{
        userId,
        type: 'REFUND',
        amount,
        balanceAfter: newBalance,
        description,
        relatedRequestId,
        status: 'COMPLETED',
        metadata,
      }], { session });

      await session.commitTransaction();
      logger.info(`Credits refunded: ${amount} to user ${userId}`);

      return {
        transaction: transaction[0],
        newBalance,
      };
    } catch (error) {
      await session.abortTransaction();
      throw error;
    } finally {
      session.endSession();
    }
  }

  async getCreditHistory(userId, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    
    const [transactions, total] = await Promise.all([
      CreditTransaction.find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('relatedRequestId', 'title status'),
      CreditTransaction.countDocuments({ userId }),
    ]);

    return {
      transactions,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };
  }
}

module.exports = new CreditService();
