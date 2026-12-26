import { HttpError } from '../utils/HttpError.js';

/**
 * Runs a zod schema on some input.
 * On success returns the cleaned data. On failure throws a 400 whose `errors` maps each field to
 * its first problem, and whose `message` is the first problem in plain words.
 */
export function validate(schema, input) {
  const result = schema.safeParse(input);
  if (result.success) return result.data;

  const errors = {};
  for (const issue of result.error.issues) {
    const field = issue.path[0] ?? 'body';
    if (!errors[field]) errors[field] = issue.message;
  }
  const firstMessage = Object.values(errors)[0];
  throw new HttpError(400, firstMessage, errors);
}
