// An error that carries an HTTP status and a clear message for the client.
// `errors` is an optional map of field name -> message, so forms can show the problem next to the field.

export class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

/** Shortcut for a 400 about one specific field. */
export function fieldError(field, message) {
  return new HttpError(400, message, { [field]: message });
}
