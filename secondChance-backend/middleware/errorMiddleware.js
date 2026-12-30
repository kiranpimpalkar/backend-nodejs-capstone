const multer = require('multer');

/**
 * Custom HTTP error carrying an explicit status code and machine-readable code.
 */
class AppError extends Error {
  /**
   * @param {string} message - Human-readable error description.
   * @param {number} [statusCode=500] - HTTP response status code.
   * @param {string} [code='INTERNAL_ERROR'] - Application error identifier.
   */
  constructor(message, statusCode = 500, code = 'INTERNAL_ERROR') {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

/**
 * Express middleware that handles unknown routes with a JSON 404 response.
 */
function notFoundMiddleware(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    code: 'NOT_FOUND',
  });
}

/**
 * Centralized Express error-handling middleware.
 */
function errorMiddleware(err, req, res, _next) {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({
      error: err.message,
      code: 'UPLOAD_ERROR',
    });
  }

  const statusCode = Number.isInteger(err.statusCode) ? err.statusCode : 500;
  const code = err.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR');
  const message =
    statusCode >= 500 && process.env.NODE_ENV === 'production'
      ? 'An unexpected server error occurred.'
      : err.message || 'An unexpected server error occurred.';

  if (req.log) {
    req.log.error({ err, statusCode, code }, 'Request error');
  }

  return res.status(statusCode).json({ error: message, code });
}

module.exports = { AppError, notFoundMiddleware, errorMiddleware };
