const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const {
  validateRegister,
  validateLogin,
  validateOTPSend,
  validateOTPVerify,
  validateRefreshToken,
} = require('../validations/authValidation');
const { authenticate } = require('../middlewares/auth');
const { authLimiter, otpLimiter } = require('../middlewares/rateLimiter');

router.post('/register', authLimiter, validateRegister, authController.register);
router.post('/login', authLimiter, validateLogin, authController.login);
router.post('/otp/send', otpLimiter, validateOTPSend, authController.sendOTP);
router.post('/otp/verify', otpLimiter, validateOTPVerify, authController.verifyOTP);
router.post('/refresh', validateRefreshToken, authController.refreshToken);
router.post('/logout', authenticate, authController.logout);

module.exports = router;
