// Test setup. This file MUST be the first import of every test file, because it sets the
// environment variables before the app reads them.
//
// Tests run against their own database (default: hirelane_test on local MongoDB) and wipe it
// between tests, so your real hirelane data is never touched.

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/hirelane_test';
process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-hs256';
process.env.CLIENT_URL = 'http://localhost:5173';

const dbName = new URL(process.env.MONGO_URI).pathname.replace('/', '');
if (!dbName.endsWith('_test')) {
  throw new Error(
    `Refusing to run tests: database "${dbName}" does not end with "_test". ` +
      'Tests delete all data in their database. Set TEST_MONGO_URI to a throwaway database.',
  );
}

const { default: mongoose } = await import('mongoose');
const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');
const { User } = await import('../src/models/User.js');
const { Application } = await import('../src/models/Application.js');
const { setClock } = await import('../src/utils/clock.js');
const { toDayKey } = await import('../src/utils/dates.js');
const { before, after, beforeEach, afterEach } = await import('node:test');

export { Application, User, mongoose, setClock, toDayKey };

/** Call once at the top of a test file: connects, wipes data before each test, disconnects at the end. */
export function useDatabase() {
  before(async () => {
    await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 5000 });
    await User.init(); // make sure the unique email index exists
  });
  beforeEach(async () => {
    await Promise.all([User.deleteMany({}), Application.deleteMany({})]);
  });
  afterEach(() => setClock(null)); // never leak a frozen clock into the next test
  after(async () => {
    await mongoose.disconnect();
  });
}

/** A small wrapper so tests read like:  api(token).post('/api/applications').send({...}) */
export function api(token) {
  const build = (method) => (url) => {
    const req = request(app)[method](url);
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };
  return {
    get: build('get'),
    post: build('post'),
    put: build('put'),
    patch: build('patch'),
    delete: build('delete'),
  };
}

let counter = 0;

/** Registers a new user through the real endpoint and returns { token, user }. */
export async function registerUser(name = 'Test User') {
  counter += 1;
  const res = await api().post('/api/auth/register').send({
    name,
    email: `user${counter}-${Date.now()}@example.com`,
    password: 'correct-horse-battery',
  });
  if (res.status !== 201) throw new Error(`Could not register test user: ${JSON.stringify(res.body)}`);
  return res.body;
}

/** Creates an application through the real endpoint. */
export async function createApplication(token, overrides = {}) {
  return api(token)
    .post('/api/applications')
    .send({ company: 'Acme', role: 'Frontend Developer', ...overrides });
}

export const noonIST = (dayKey) => new Date(`${dayKey}T12:00:00+05:30`).toISOString();

/** Tomorrow's day key in IST. (+24h always lands on the next IST calendar day.) */
export function tomorrowKey() {
  return toDayKey(new Date(Date.now() + 24 * 60 * 60 * 1000));
}
