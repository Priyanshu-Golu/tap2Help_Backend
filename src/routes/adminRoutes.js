const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { authenticate, authorize } = require('../middlewares/auth');

// All admin routes require ADMIN role
router.use(authenticate, authorize('ADMIN'));

router.get('/users', adminController.getUsers);
router.get('/users/:id', adminController.getUserById);
router.put('/users/:id/block', adminController.blockUser);
router.put('/users/:id/unblock', adminController.unblockUser);
router.get('/requests', adminController.getRequests);
router.get('/requests/:id', adminController.getRequestById);
router.delete('/requests/:id', adminController.deleteRequest);
router.get('/dashboard/stats', adminController.getDashboardStats);
router.put('/professionals/:id/verify', adminController.verifyProfessional);

module.exports = router;
