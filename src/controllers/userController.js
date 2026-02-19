const userService = require('../services/userService');
const asyncHandler = require('../utils/asyncHandler');

class UserController {
  getMyProfile = asyncHandler(async (req, res) => {
    const user = await userService.getProfile(req.user.userId);
    
    res.json({
      success: true,
      data: { user },
    });
  });

  updateMyProfile = asyncHandler(async (req, res) => {
    const user = await userService.updateProfile(req.user.userId, req.body);
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user },
    });
  });

  uploadProfilePicture = asyncHandler(async (req, res) => {
    const user = await userService.uploadProfilePicture(req.user.userId, req.file);
    
    res.json({
      success: true,
      message: 'Profile picture uploaded successfully',
      data: { user },
    });
  });

  getUserById = asyncHandler(async (req, res) => {
    const user = await userService.getUserById(req.params.id, req.user?.userId);
    
    res.json({
      success: true,
      data: { user },
    });
  });

  getCreditHistory = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    
    const result = await userService.getCreditHistory(req.user.userId, page, limit);
    
    res.json({
      success: true,
      data: result,
    });
  });
}

module.exports = new UserController();
