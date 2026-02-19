const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { validateCreateReview } = require('../validations/reviewValidation');
const { authenticate, optionalAuth } = require('../middlewares/auth');

router.post('/', authenticate, validateCreateReview, reviewController.createReview);
router.get('/:userId', optionalAuth, reviewController.getReviewsByUserId);
router.delete('/:id', authenticate, reviewController.deleteReview);

module.exports = router;
