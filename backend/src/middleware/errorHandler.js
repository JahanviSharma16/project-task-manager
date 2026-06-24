const { AppError } = require('../utils/errors');

function errorHandler(err, req, res, _next) {
  const statusCode = err.statusCode || 500;
  const message = err.isOperational ? err.message : 'Internal server error';

  if (process.env.NODE_ENV !== 'test') {
    console.error(err);
  }

  res.status(statusCode).json({
    success: false,
    error: message,
    ...(process.env.NODE_ENV === 'development' && !err.isOperational && { stack: err.stack }),
  });
}

function notFound(req, res, next) {
  next(new AppError(`Route ${req.method} ${req.path} not found`, 404));
}

module.exports = { errorHandler, notFound };
