const { z } = require('zod');

const setLocationSchema = z.object({
  body: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    address: z.object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      zipCode: z.string().optional(),
      country: z.string().optional(),
    }).optional(),
  }),
});

const nearbyRequestsSchema = z.object({
  query: z.object({
    latitude: z.string().regex(/^-?\d+\.?\d*$/, 'Invalid latitude'),
    longitude: z.string().regex(/^-?\d+\.?\d*$/, 'Invalid longitude'),
    radius: z.string().regex(/^\d+\.?\d*$/, 'Invalid radius').optional(),
    category: z.string().optional(),
    urgency: z.enum(['LOW', 'MEDIUM', 'HIGH', 'URGENT']).optional(),
  }),
});

const nearbyHelpersSchema = z.object({
  query: z.object({
    latitude: z.string().regex(/^-?\d+\.?\d*$/, 'Invalid latitude'),
    longitude: z.string().regex(/^-?\d+\.?\d*$/, 'Invalid longitude'),
    radius: z.string().regex(/^\d+\.?\d*$/, 'Invalid radius').optional(),
    category: z.string().optional(),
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
  validateSetLocation: validate(setLocationSchema),
  validateNearbyRequests: validate(nearbyRequestsSchema),
  validateNearbyHelpers: validate(nearbyHelpersSchema),
};
