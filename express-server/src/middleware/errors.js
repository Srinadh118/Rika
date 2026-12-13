function notFound(req, res) {
  res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Route not found' } });
}

function isDatabaseUnavailable(error) {
  return ['MongoServerSelectionError', 'MongoNetworkError', 'MongooseServerSelectionError'].includes(error.name)
    || ['ENOTFOUND', 'ETIMEDOUT', 'ECONNREFUSED', 'ECONNRESET'].includes(error.code)
    || ['ENOTFOUND', 'ETIMEDOUT', 'ECONNREFUSED', 'ECONNRESET'].includes(error.cause?.code);
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);
  const databaseUnavailable = isDatabaseUnavailable(error);
  const status = databaseUnavailable ? 503 : (error.status || (error.name === 'ValidationError' ? 400 : (error.code === 11000 ? 409 : 500)));
  const code = databaseUnavailable ? 'DATABASE_UNAVAILABLE' : (status >= 500 ? 'INTERNAL_ERROR' : (status === 400 ? 'VALIDATION_ERROR' : (status === 409 ? 'CONFLICT' : 'REQUEST_ERROR')));
  if (error.code === 11000) error.message = 'An account with this email already exists';
  if (databaseUnavailable) console.error(`MongoDB unavailable: ${error.message}`);
  else if (status >= 500) console.error(error);
  const message = databaseUnavailable
    ? 'Database temporarily unavailable. Check the database connection and retry shortly.'
    : status >= 500 ? 'An unexpected error occurred' : error.message;
  return res.status(status).json({ error: { code, message } });
}

module.exports = { notFound, errorHandler };
