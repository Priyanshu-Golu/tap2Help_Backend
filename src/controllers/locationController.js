const locationService = require('../services/locationService');
const asyncHandler = require('../utils/asyncHandler');

class LocationController {
  setLocation = asyncHandler(async (req, res) => {
    const user = await locationService.setUserLocation(req.user.userId, req.body);
    
    res.json({
      success: true,
      message: 'Location updated successfully',
      data: { user },
    });
  });

  getNearbyRequests = asyncHandler(async (req, res) => {
    const { latitude, longitude, radius = 10, ...filters } = req.query;
    
    const requests = await locationService.findNearbyRequests(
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

  getNearbyHelpers = asyncHandler(async (req, res) => {
    const { latitude, longitude, radius = 10, category } = req.query;
    
    const helpers = await locationService.findNearbyHelpers(
      req.user.userId,
      parseFloat(latitude),
      parseFloat(longitude),
      parseFloat(radius),
      category
    );
    
    res.json({
      success: true,
      data: { helpers },
    });
  });
}

module.exports = new LocationController();
