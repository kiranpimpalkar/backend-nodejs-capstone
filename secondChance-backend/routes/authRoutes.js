const express = require('express');
const { body, validationResult } = require('express-validator');
const connectToDatabase = require('../models/db');
const { AuthService } = require('../services/authService');
const { requireAuth } = require('../middleware/authMiddleware');
const { AppError } = require('../middleware/errorMiddleware');

const router = express.Router();

/**
 * Checks express-validator results and forwards a structured 400 error if invalid.
 */
function handleValidationErrors(req, _res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const firstMessage = errors.array()[0]?.msg || 'Invalid request payload.';
    return next(new AppError(firstMessage, 400, 'VALIDATION_ERROR'));
  }
  return next();
}

/**
 * POST /api/secondchance/auth/register
 * Registers a new user account and returns a signed JWT token.
 */
router.post(
  '/register',
  [
    body('email').isEmail().withMessage('A valid email address is required.'),
    body('password')
      .isString()
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long.'),
    body('firstName').trim().notEmpty().withMessage('First name is required.'),
    body('lastName').trim().notEmpty().withMessage('Last name is required.'),
    handleValidationErrors,
  ],
  async (req, res, next) => {
    try {
      const db = await connectToDatabase();
      const authService = new AuthService(db);
      const result = await authService.register(req.body);
      return res.status(201).json(result);
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * POST /api/secondchance/auth/login
 * Authenticates an existing user and returns a signed JWT token.
 */
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('A valid email address is required.'),
    body('password').isString().notEmpty().withMessage('Password is required.'),
    handleValidationErrors,
  ],
  async (req, res, next) => {
    try {
      const db = await connectToDatabase();
      const authService = new AuthService(db);
      const result = await authService.login(req.body);
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * PUT /api/secondchance/auth/update
 * Updates profile information for the currently authenticated user.
 */
router.put(
  '/update',
  requireAuth,
  [
    body('email').optional().isEmail().withMessage('Email must be valid.'),
    body('firstName').optional().trim().notEmpty().withMessage('First name cannot be empty.'),
    body('lastName').optional().trim().notEmpty().withMessage('Last name cannot be empty.'),
    body('password')
      .optional()
      .isString()
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters long.'),
    handleValidationErrors,
  ],
  async (req, res, next) => {
    try {
      const db = await connectToDatabase();
      const authService = new AuthService(db);
      const headerEmail = req.headers.email;
      const requestedEmail = req.body.email || headerEmail;
      const result = await authService.updateProfile(req.user.email, {
        ...req.body,
        email: requestedEmail,
      });
      return res.status(200).json(result);
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * GET /api/secondchance/auth/me
 * Verifies the Bearer token and returns the active user's safe profile.
 */
router.get('/me', requireAuth, async (req, res, next) => {
  try {
    const db = await connectToDatabase();
    const authService = new AuthService(db);
    const user = await authService.getCurrentUser(req.user.email);
    return res.status(200).json(user);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
