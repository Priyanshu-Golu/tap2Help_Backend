const express = require('express');
const router = express.Router();
const creditController = require('../controllers/creditController');
const {
  validateEarnCredits,
  validateSpendCredits,
} = require('../validations/creditValidation');
const { authenticate, authorize } = require('../middlewares/auth');

// Note: Credits are typically earned automatically via completed tasks
// This endpoint is for admin manual adjustments
router.post('/earn', authenticate, authorize('ADMIN'), validateEarnCredits, creditController.earnCredits);
router.post('/spend', authenticate, validateSpendCredits, creditController.spendCredits);
router.get('/history', authenticate, creditController.getHistory);

module.exports = router;
