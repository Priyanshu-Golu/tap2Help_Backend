const { z } = require('zod');

const registerSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email format').optional(),
    phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone format').optional(),
    password: z.string().min(6, 'Password must be at least 6 characters').optional(),
    firstName: z.string().min(1, 'First name is required').max(50),
    lastName: z.string().min(1, 'Last name is required').max(50),
    role: z.enum(['USER', 'HELPER', 'PROFESSIONAL']).optional(),
  }).refine(
    (data) => data.email || data.phone,
    {
      message: 'Either email or phone is required',
      path: ['email', 'phone'],
    }
  ).refine(
    (data) => !data.email || data.password,
    {
      message: 'Password is required when using email',
      path: ['password'],
    }
  ),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email format').optional(),
    phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone format').optional(),
    password: z.string().min(1, 'Password is required').optional(),
  }).refine(
    (data) => data.email || data.phone,
    {
      message: 'Either email or phone is required',
      path: ['email', 'phone'],
    }
  ).refine(
    (data) => !data.email || data.password,
    {
      message: 'Password is required when using email',
      path: ['password'],
    }
  ),
});

const otpSendSchema = z.object({
  body: z.object({
    phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone format'),
  }),
});

const otpVerifySchema = z.object({
  body: z.object({
    phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone format'),
    otp: z.string().length(6, 'OTP must be 6 digits'),
  }),
});

const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required'),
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
  validateLogin: validate(loginSchema),
  validateOTPSend: validate(otpSendSchema),
  validateOTPVerify: validate(otpVerifySchema),
  validateRefreshToken: validate(refreshTokenSchema),
};
