const express = require('express');
const router = express.Router();
const professionalController = require('../controllers/professionalController');
const {
  validateRegister,
  validateUpdateProfessional,
  validateBookProfessional,
} = require('../validations/professionalValidation');
const { authenticate, authorize } = require('../middlewares/auth');

router.post('/register', authenticate, authorize('PROFESSIONAL'), validateRegister, professionalController.register);
router.get('/', professionalController.getProfessionals);
router.get('/:id', professionalController.getProfessionalById);
router.put('/:id', authenticate, validateUpdateProfessional, professionalController.updateProfessional);
router.post('/:id/book', authenticate, validateBookProfessional, professionalController.bookProfessional);

module.exports = router;
