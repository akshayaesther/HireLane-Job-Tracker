import { HttpError } from '../utils/HttpError.js';

export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Every error ends up here and leaves as JSON: { message, errors? }.
// Unexpected errors are logged on the server but never leak details to the client.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, ...(err.errors && { errors: err.errors }) });
  }

  // express.json() problems
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request body is not valid JSON.' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ message: 'The request body is too large.' });
  }

  // Two requests changed the same application at once.
  if (err.name === 'VersionError') {
    return res.status(409).json({ message: 'This application was changed elsewhere. Refresh and try again.' });
  }

  // Unique index violation (for example a duplicate email slipping past the pre-check).
  if (err.code === 11000) {
    return res.status(409).json({ message: 'That value is already in use.' });
  }

  if (err.name === 'ValidationError') {
    const errors = {};
    for (const [field, detail] of Object.entries(err.errors ?? {})) errors[field] = detail.message;
    return res.status(400).json({ message: Object.values(errors)[0] ?? 'Invalid data.', errors });
  }

  if (process.env.NODE_ENV !== 'test') console.error(err);
  res.status(500).json({ message: 'Something went wrong on the server. Please try again.' });
}
