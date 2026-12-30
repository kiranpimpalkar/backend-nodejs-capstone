const jwt = require('jsonwebtoken');
const { AppError } = require('./errorMiddleware');

/**
 * Returns the JWT signing secret from the environment.
 * Fails explicitly if missing outside isolated tests.
 * @returns {string}
 */
function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError('Server authentication secret is not configured.', 500, 'AUTH_CONFIG_ERROR');
  }
  return secret;
}

/**
 * Express middleware that enforces a valid Bearer JWT on protected endpoints.
 */
function requireAuth(req, _res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError('Authorization Bearer token is required.', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new AppError('Authorization token is empty.', 401, 'UNAUTHORIZED');
    }

    const decoded = jwt.verify(token, getJwtSecret());
    req.user = {
      id: decoded.user?.id,
      email: decoded.user?.email,
      firstName: decoded.user?.firstName,
      lastName: decoded.user?.lastName,
    };
    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    return next(new AppError('Invalid or expired authentication token.', 401, 'INVALID_TOKEN'));
  }
}

/**
 * Optionally decodes a Bearer JWT if present without rejecting anonymous callers.
 */
function optionalAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return next();
  }

  try {
    const token = authHeader.slice('Bearer '.length).trim();
    const decoded = jwt.verify(token, getJwtSecret());
    req.user = decoded.user || null;
  } catch {
    req.user = null;
  }
  return next();
}

module.exports = { requireAuth, optionalAuth, getJwtSecret };
