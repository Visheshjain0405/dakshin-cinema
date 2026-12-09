const { ZodError } = require('zod');
const { sendError } = require('../utils/apiResponse');

function notFoundHandler(req, res) {
  return sendError(res, `Route not found: ${req.method} ${req.originalUrl}`, 404);
}

function errorHandler(err, req, res, _next) {
  if (err instanceof ZodError) {
    const formatted = err.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message
    }));
    return sendError(res, 'Validation failed', 400, formatted);
  }

  if (err.code === 11000) {
    const fields = Object.keys(err.keyPattern || {});
    return sendError(
      res,
      `Duplicate value for ${fields.join(', ') || 'unique field'}`,
      409
    );
  }

  if (err.name === 'CastError') {
    return sendError(res, `Invalid ${err.path}: ${err.value}`, 400);
  }

  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return sendError(res, 'Invalid or expired authentication token', 401);
  }

  const statusCode = err.statusCode || 500;
  if (statusCode >= 500) {
    console.error('[Error]', err);
  }

  return sendError(res, err.message || 'Internal Server Error', statusCode);
}

module.exports = {
  notFoundHandler,
  errorHandler
};
