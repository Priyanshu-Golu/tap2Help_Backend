const { z } = require('zod');

const createRequestSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(200),
    description: z.string().min(1).max(2000),
    category: z.enum([
      'HOME_REPAIR',
      'MOVING',
      'CLEANING',
      'TUTORING',
      'TECH_SUPPORT',
      'DELIVERY',
      'PERSONAL_CARE',
      'PET_CARE',
      'GARDENING',
      'OTHER',
    ]),
    urgency: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    creditsOffered: z.number().min(0),
    scheduledAt: z.string().optional(), // ISO datetime string
    address: z.object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      zipCode: z.string().optional(),
      country: z.string().optional(),
    }).optional(),
    images: z.array(z.string().url()).optional(),
  }),
});

const updateRequestSchema = z.object({
  body: z.object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().min(1).max(2000).optional(),
    category: z.enum([
      'HOME_REPAIR',
      'MOVING',
      'CLEANING',
      'TUTORING',
      'TECH_SUPPORT',
      'DELIVERY',
      'PERSONAL_CARE',
      'PET_CARE',
      'GARDENING',
      'OTHER',
    ]).optional(),
    urgency: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
    scheduledAt: z.string().optional(), // ISO datetime string
    address: z.object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      zipCode: z.string().optional(),
      country: z.string().optional(),
    }).optional(),
    images: z.array(z.string().url()).optional(),
  }),
});

const updateStatusSchema = z.object({
  body: z.object({
    status: z.enum(['IN_PROGRESS', 'COMPLETED', 'CANCELLED']),
    reason: z.string().max(500).optional(),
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
  validateCreateRequest: validate(createRequestSchema),
  validateUpdateRequest: validate(updateRequestSchema),
  validateUpdateStatus: validate(updateStatusSchema),
};
