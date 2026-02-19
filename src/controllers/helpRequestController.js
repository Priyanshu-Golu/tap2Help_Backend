const helpRequestService = require('../services/helpRequestService');
const asyncHandler = require('../utils/asyncHandler');

class HelpRequestController {
  createRequest = asyncHandler(async (req, res) => {
    const request = await helpRequestService.createRequest(req.user.userId, req.body);
    
    res.status(201).json({
      success: true,
      message: 'Help request created successfully',
      data: { request },
    });
  });

  getNearbyRequests = asyncHandler(async (req, res) => {
    const { latitude, longitude, radius = 10, ...filters } = req.query;
    
    const requests = await helpRequestService.getNearbyRequests(
      req.user.userId,
      parseFloat(latitude),
      parseFloat(longitude),
      parseFloat(radius),
      filters
    );
    
    res.json({
      success: true,
      data: { requests },
    });
  });

  getRequestById = asyncHandler(async (req, res) => {
    const request = await helpRequestService.getRequestById(
      req.params.id,
      req.user?.userId
    );
    
    res.json({
      success: true,
      data: { request },
    });
  });

  updateRequest = asyncHandler(async (req, res) => {
    const request = await helpRequestService.updateRequest(
      req.params.id,
      req.user.userId,
      req.body
    );
    
    res.json({
      success: true,
      message: 'Request updated successfully',
      data: { request },
    });
  });

  deleteRequest = asyncHandler(async (req, res) => {
    const result = await helpRequestService.deleteRequest(
      req.params.id,
      req.user.userId
    );
    
    res.json({
      success: true,
      message: result.message,
    });
  });

  acceptRequest = asyncHandler(async (req, res) => {
    const request = await helpRequestService.acceptRequest(
      req.params.id,
      req.user.userId
    );
    
    res.json({
      success: true,
      message: 'Request accepted successfully',
      data: { request },
    });
  });

  updateStatus = asyncHandler(async (req, res) => {
    const { status, reason } = req.body;
    
    const request = await helpRequestService.updateRequestStatus(
      req.params.id,
      req.user.userId,
      status,
      reason
    );
    
    res.json({
      success: true,
      message: 'Request status updated successfully',
      data: { request },
    });
  });
}

module.exports = new HelpRequestController();
