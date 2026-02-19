const professionalService = require('../services/professionalService');
const asyncHandler = require('../utils/asyncHandler');

class ProfessionalController {
  register = asyncHandler(async (req, res) => {
    const professional = await professionalService.register(req.user.userId, req.body);
    
    res.status(201).json({
      success: true,
      message: 'Professional registration successful',
      data: { professional },
    });
  });

  getProfessionals = asyncHandler(async (req, res) => {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const { category, ...filters } = req.query;
    
    const result = await professionalService.getProfessionals(
      { category, ...filters },
      page,
      limit
    );
    
    res.json({
      success: true,
      data: result,
    });
  });

  getProfessionalById = asyncHandler(async (req, res) => {
    const professional = await professionalService.getProfessionalById(req.params.id);
    
    res.json({
      success: true,
      data: { professional },
    });
  });

  updateProfessional = asyncHandler(async (req, res) => {
    const professional = await professionalService.updateProfessional(
      req.params.id,
      req.user.userId,
      req.body
    );
    
    res.json({
      success: true,
      message: 'Professional profile updated successfully',
      data: { professional },
    });
  });

  bookProfessional = asyncHandler(async (req, res) => {
    const booking = await professionalService.bookProfessional(
      req.params.id,
      req.user.userId,
      req.body
    );
    
    res.status(201).json({
      success: true,
      message: 'Professional booked successfully',
      data: { booking },
    });
  });
}

module.exports = new ProfessionalController();
