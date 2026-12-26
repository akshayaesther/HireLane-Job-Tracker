import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';

/**
 * Protects a route. Expects the header:  Authorization: Bearer <token>
 * On success, `req.user` is the logged-in user. Every query after this point filters by req.user._id.
 */
export async function requireAuth(req, res, next) {
  const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Please log in to continue.');
  }

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }

  // Look the user up every time, so a deleted account stops working immediately.
  const user = await User.findById(payload.sub);
  if (!user) throw new HttpError(401, 'Your session is no longer valid. Please log in again.');

  req.user = user;
  next();
}
