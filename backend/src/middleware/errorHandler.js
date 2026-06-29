class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

function notFound(req, res, _next) {
  res.status(404).json({ error: 'Not found', path: req.originalUrl });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, _next) {
  const status = err.status || 500;
  if (status >= 500) console.error('[err]', err);
  res.status(status).json({
    error: err.message || 'Internal server error',
    details: err.details,
  });
}

module.exports = { HttpError, notFound, errorHandler };
