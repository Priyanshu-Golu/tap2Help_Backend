const { z } = require('zod');

const earnCreditsSchema = z.object({
  body: z.object({
    amount: z.number().positive(),
    description: z.string().min(1).max(500),
    relatedRequestId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
    metadata: z.record(z.any()).optional(),
  }),
});

const spendCreditsSchema = z.object({
  body: z.object({
    amount: z.number().positive(),
    description: z.string().min(1).max(500),
    relatedRequestId: z.string().regex(/^[0-9a-fA-F]{24}$/).optional(),
    metadata: z.record(z.any()).optional(),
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
  validateEarnCredits: validate(earnCreditsSchema),
  validateSpendCredits: validate(spendCreditsSchema),
};
