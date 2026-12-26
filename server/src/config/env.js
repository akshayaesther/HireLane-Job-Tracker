import 'dotenv/config';

// Every setting comes from environment variables (see .env.example). Nothing is hardcoded.
// We fail loudly at startup if one is missing, instead of crashing later in a confusing way.

const required = ['MONGO_URI', 'JWT_SECRET', 'CLIENT_URL'];
const missing = required.filter((name) => !process.env[name]);
if (missing.length > 0) {
  throw new Error(
    `Missing environment variable(s): ${missing.join(', ')}. Copy server/.env.example to server/.env and fill it in.`,
  );
}

if (process.env.JWT_SECRET.length < 16) {
  throw new Error('JWT_SECRET is too short. Use a long random string (at least 16 characters).');
}

export const env = {
  mongoUri: process.env.MONGO_URI,
  jwtSecret: process.env.JWT_SECRET,
  clientUrl: process.env.CLIENT_URL,
  port: Number(process.env.PORT) || 5000,
};
