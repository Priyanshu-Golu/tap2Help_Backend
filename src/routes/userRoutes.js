const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { validateUpdateProfile } = require('../validations/userValidation');
const { authenticate, optionalAuth } = require('../middlewares/auth');
const { uploadProfilePicture } = require('../middlewares/upload');

router.get('/me', authenticate, userController.getMyProfile);
router.put('/me', authenticate, validateUpdateProfile, userController.updateMyProfile);
router.post('/me/profile-picture', authenticate, uploadProfilePicture, userController.uploadProfilePicture);
router.get('/:id', optionalAuth, userController.getUserById);
// Credit history moved to /api/v1/credits/history

module.exports = router;
