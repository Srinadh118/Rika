function notFound(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const status = error.status || (error.name === 'ValidationError' ? 400 : (error.code === 11000 ? 409 : 500));
  const code = status >= 500 ? 'INTERNAL_ERROR' : (status === 400 ? 'VALIDATION_ERROR' : (status === 409 ? 'CONFLICT' : 'REQUEST_ERROR'));
  if (error.code === 11000) error.message = 'An account with this email already exists';
  if (status >= 500) console.error(error);
  return res.status(status).json({ error: { code, message: status >= 500 ? 'An unexpected error occurred' : error.message } });
}

module.exports = { notFound, errorHandler };
