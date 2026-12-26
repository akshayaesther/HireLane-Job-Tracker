import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';
import { loginSchema, registerSchema } from '../validation/schemas.js';
import { validate } from '../validation/validate.js';

const BCRYPT_ROUNDS = 10;
// Compared against when the email is unknown, so "no such user" takes as long as "wrong password".
const DUMMY_HASH = bcrypt.hashSync('not-a-real-password', BCRYPT_ROUNDS);

function signToken(user) {
  return jwt.sign({}, env.jwtSecret, {
    subject: String(user._id),
    expiresIn: '7d',
    algorithm: 'HS256',
  });
}

// Only these fields ever go to the client.
function publicUser(user) {
  return { id: String(user._id), name: user.name, email: user.email };
}

export async function register(req, res) {
  const { name, email, password } = validate(registerSchema, req.body ?? {});

  if (await User.exists({ email })) {
    throw new HttpError(409, 'An account with this email already exists.', {
      email: 'An account with this email already exists.',
    });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await User.create({ name, email, passwordHash });

  res.status(201).json({ token: signToken(user), user: publicUser(user) });
}

export async function login(req, res) {
  const { email, password } = validate(loginSchema, req.body ?? {});

  // passwordHash is hidden by default, so we ask for it explicitly here and nowhere else.
  const user = await User.findOne({ email }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);

  // Same message for "unknown email" and "wrong password", so nobody can probe which emails exist.
  if (!user || !matches) throw new HttpError(401, 'Incorrect email or password.');

  res.json({ token: signToken(user), user: publicUser(user) });
}

export function me(req, res) {
  res.json({ user: publicUser(req.user) });
}
