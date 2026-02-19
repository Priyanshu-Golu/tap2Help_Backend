const express = require('express');
const router = express.Router();
const helpRequestController = require('../controllers/helpRequestController');
const {
  validateCreateRequest,
  validateUpdateRequest,
  validateUpdateStatus,
} = require('../validations/helpRequestValidation');
const { authenticate, optionalAuth } = require('../middlewares/auth');

router.post('/', authenticate, validateCreateRequest, helpRequestController.createRequest);
router.get('/nearby', authenticate, helpRequestController.getNearbyRequests);
router.get('/:id', optionalAuth, helpRequestController.getRequestById);
router.put('/:id', authenticate, validateUpdateRequest, helpRequestController.updateRequest);
router.delete('/:id', authenticate, helpRequestController.deleteRequest);
router.post('/:id/accept', authenticate, helpRequestController.acceptRequest);
router.put('/:id/status', authenticate, validateUpdateStatus, helpRequestController.updateStatus);

module.exports = router;
