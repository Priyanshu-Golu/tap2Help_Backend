const adminService = require('../services/adminService');
const asyncHandler = require('../utils/asyncHandler');

class AdminController {
  getUsers = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const { role, isBlocked, isActive, ...filters } = req.query;
    
    const queryFilters = {
      ...(role && { role }),
      ...(isBlocked !== undefined && { isBlocked: isBlocked === 'true' }),
      ...(isActive !== undefined && { isActive: isActive === 'true' }),
      ...filters,
    };
    
    const result = await adminService.getUsers(queryFilters, page, limit);
    
    res.json({
      success: true,
      data: result,
    });
  });

  getUserById = asyncHandler(async (req, res) => {
    const user = await adminService.getUserById(req.params.id);
    
    res.json({
      success: true,
      data: { user },
    });
  });

  blockUser = asyncHandler(async (req, res) => {
    const { reason } = req.body;
    
    const user = await adminService.blockUser(req.params.id, reason);
    
    res.json({
      success: true,
      message: 'User blocked successfully',
      data: { user },
    });
  });

  unblockUser = asyncHandler(async (req, res) => {
    const user = await adminService.unblockUser(req.params.id);
    
    res.json({
      success: true,
      message: 'User unblocked successfully',
      data: { user },
    });
  });

  getRequests = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const { status, category, ...filters } = req.query;
    
    const queryFilters = {
      ...(status && { status }),
      ...(category && { category }),
      ...filters,
    };
    
    const result = await adminService.getRequests(queryFilters, page, limit);
    
    res.json({
      success: true,
      data: result,
    });
  });

  getRequestById = asyncHandler(async (req, res) => {
    const request = await adminService.getRequestById(req.params.id);
    
    res.json({
      success: true,
      data: { request },
    });
  });

  getDashboardStats = asyncHandler(async (req, res) => {
    const stats = await adminService.getDashboardStats();
    
    res.json({
      success: true,
      data: { stats },
    });
  });

  deleteRequest = asyncHandler(async (req, res) => {
    const { reason } = req.body;
    
    const result = await adminService.deleteRequest(req.params.id, reason);
    
    res.json({
      success: true,
      message: result.message,
    });
  });

  verifyProfessional = asyncHandler(async (req, res) => {
    const professional = await adminService.verifyProfessional(req.params.id);
    
    res.json({
      success: true,
      message: 'Professional verified successfully',
      data: { professional },
    });
  });
}

module.exports = new AdminController();
