const { z } = require('zod');

const registerSchema = z.object({
  body: z.object({
    category: z.enum([
      'PLUMBER',
      'ELECTRICIAN',
      'CARPENTER',
      'PAINTER',
      'MECHANIC',
      'TUTOR',
      'CLEANER',
      'LANDSCAPER',
      'TECH_SUPPORT',
      'PERSONAL_TRAINER',
      'OTHER',
    ]),
    specialties: z.array(z.string()).optional(),
    hourlyRate: z.number().positive(),
    experience: z.number().min(0).optional(),
    bio: z.string().max(1000).optional(),
    certifications: z.array(z.object({
      name: z.string(),
      issuer: z.string(),
      year: z.number().int().min(1900).max(2100),
    })).optional(),
    availability: z.object({
      monday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      tuesday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      wednesday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      thursday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      friday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      saturday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      sunday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
    }).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    serviceRadius: z.number().min(1).max(500).optional(),
  }),
});

const updateProfessionalSchema = z.object({
  body: z.object({
    category: z.enum([
      'PLUMBER',
      'ELECTRICIAN',
      'CARPENTER',
      'PAINTER',
      'MECHANIC',
      'TUTOR',
      'CLEANER',
      'LANDSCAPER',
      'TECH_SUPPORT',
      'PERSONAL_TRAINER',
      'OTHER',
    ]).optional(),
    specialties: z.array(z.string()).optional(),
    hourlyRate: z.number().positive().optional(),
    experience: z.number().min(0).optional(),
    bio: z.string().max(1000).optional(),
    certifications: z.array(z.object({
      name: z.string(),
      issuer: z.string(),
      year: z.number().int().min(1900).max(2100),
    })).optional(),
    availability: z.object({
      monday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      tuesday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      wednesday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      thursday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      friday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      saturday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
      sunday: z.object({ available: z.boolean(), hours: z.string() }).optional(),
    }).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    serviceRadius: z.number().min(1).max(500).optional(),
  }),
});

const bookProfessionalSchema = z.object({
  body: z.object({
    description: z.string().max(1000).optional(),
    scheduledAt: z.string(), // ISO datetime string
    duration: z.number().min(0.5).max(24),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    address: z.object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      zipCode: z.string().optional(),
      country: z.string().optional(),
    }).optional(),
  }),
});

const validate = (schema) => {
  return (req, res, next) => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors,
        });
      }
      next(error);
    }
  };
};

module.exports = {
  validateRegister: validate(registerSchema),
  validateUpdateProfessional: validate(updateProfessionalSchema),
  validateBookProfessional: validate(bookProfessionalSchema),
};
