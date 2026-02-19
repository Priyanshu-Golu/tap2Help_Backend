const { z } = require('zod');

const createReviewSchema = z.object({
  body: z.object({
    requestId: z.string().regex(/^[0-9a-fA-F]{24}$/),
    rating: z.number().int().min(1).max(5),
    comment: z.string().max(1000).optional(),
    type: z.enum(['HELPER_TO_REQUESTER', 'REQUESTER_TO_HELPER']),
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
  validateCreateReview: validate(createReviewSchema),
};
