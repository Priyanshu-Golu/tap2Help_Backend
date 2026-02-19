const express = require('express');
const router = express.Router();
const locationController = require('../controllers/locationController');
const {
  validateSetLocation,
  validateNearbyRequests,
  validateNearbyHelpers,
} = require('../validations/locationValidation');
const { authenticate } = require('../middlewares/auth');

router.post('/set', authenticate, validateSetLocation, locationController.setLocation);
router.get('/nearby-requests', authenticate, validateNearbyRequests, locationController.getNearbyRequests);
router.get('/nearby-helpers', authenticate, validateNearbyHelpers, locationController.getNearbyHelpers);

module.exports = router;
