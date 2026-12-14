const { HttpError } = require('../errors');

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, errors: err.errors });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON.', errors: {} });
  }
  console.error(err);
  return res.status(500).json({ error: 'Something went wrong on our side. Please try again.', errors: {} });
}

function notFound(req, res) {
  res.status(404).json({ error: 'Route not found.', errors: {} });
}

module.exports = { errorHandler, notFound };
