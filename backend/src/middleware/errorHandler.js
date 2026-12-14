'use strict';

/**
 * Global error handler middleware.
 * Must be registered as the last middleware in Express (4 arguments).
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error('❌  Unhandled error:', err.stack || err.message);

  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    success: false,
    message: err.message || 'Internal server error',
    data: null
  });
}

module.exports = errorHandler;
