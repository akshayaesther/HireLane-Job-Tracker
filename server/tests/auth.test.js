import { User, api, registerUser, useDatabase } from './helpers.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import jwt from 'jsonwebtoken';

useDatabase();

const valid = { name: 'Asha', email: 'Asha@Example.com', password: 'a-good-password' };

describe('POST /api/auth/register', () => {
  it('creates a user, returns a token, and never returns the password hash', async () => {
    const res = await api().post('/api/auth/register').send(valid);
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.deepEqual(Object.keys(res.body.user).sort(), ['email', 'id', 'name']);
    assert.equal(res.body.user.email, 'asha@example.com'); // lowercased
    assert.ok(!JSON.stringify(res.body).includes('passwordHash'));

    const stored = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash');
    assert.notEqual(stored.passwordHash, valid.password); // stored hashed, not plain
    assert.match(stored.passwordHash, /^\$2[aby]\$/);
  });

  it('rejects a duplicate email (case-insensitive) with 409', async () => {
    await api().post('/api/auth/register').send(valid);
    const res = await api().post('/api/auth/register').send({ ...valid, email: 'ASHA@example.com' });
    assert.equal(res.status, 409);
    assert.match(res.body.message, /already exists/i);
    assert.ok(res.body.errors.email);
  });

  it('gives clear messages for bad input', async () => {
    const res = await api().post('/api/auth/register').send({ name: '', email: 'nope', password: 'short' });
    assert.equal(res.status, 400);
    assert.ok(res.body.errors.name);
    assert.match(res.body.errors.email, /valid email/i);
    assert.match(res.body.errors.password, /at least 8/i);
  });

  it('reports missing fields and an empty body', async () => {
    const res = await api().post('/api/auth/register').send({});
    assert.equal(res.status, 400);
    assert.match(res.body.errors.email, /required/i);
    assert.match(res.body.errors.password, /required/i);
  });

  it('rejects malformed JSON with 400, not 500', async () => {
    const res = await api()
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{"name": ');
    assert.equal(res.status, 400);
    assert.match(res.body.message, /not valid JSON/i);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with the right password (email is case-insensitive)', async () => {
    await api().post('/api/auth/register').send(valid);
    const res = await api().post('/api/auth/login').send({ email: 'ASHA@example.com', password: valid.password });
    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    assert.ok(!JSON.stringify(res.body).includes('passwordHash'));
  });

  it('uses the same 401 message for a wrong password and an unknown email', async () => {
    await api().post('/api/auth/register').send(valid);
    const wrongPassword = await api().post('/api/auth/login').send({ email: valid.email, password: 'wrong-password' });
    const unknownEmail = await api().post('/api/auth/login').send({ email: 'who@example.com', password: 'whatever1' });
    assert.equal(wrongPassword.status, 401);
    assert.equal(unknownEmail.status, 401);
    assert.equal(wrongPassword.body.message, unknownEmail.body.message);
  });
});

describe('GET /api/auth/me and token checks', () => {
  it('returns the current user for a valid token', async () => {
    const { token, user } = await registerUser('Ravi');
    const res = await api(token).get('/api/auth/me');
    assert.equal(res.status, 200);
    assert.equal(res.body.user.id, user.id);
    assert.ok(!JSON.stringify(res.body).includes('passwordHash'));
  });

  it('returns 401 with no token, a garbage token, a forged token, or an expired token', async () => {
    const { user } = await registerUser();
    assert.equal((await api().get('/api/auth/me')).status, 401);
    assert.equal((await api('garbage').get('/api/auth/me')).status, 401);

    const forged = jwt.sign({}, 'some-other-secret-some-other-secret', { subject: user.id });
    assert.equal((await api(forged).get('/api/auth/me')).status, 401);

    const expired = jwt.sign({}, process.env.JWT_SECRET, { subject: user.id, expiresIn: -10 });
    assert.equal((await api(expired).get('/api/auth/me')).status, 401);
  });

  it('returns 401 if the account no longer exists', async () => {
    const { token, user } = await registerUser();
    await User.deleteOne({ _id: user.id });
    assert.equal((await api(token).get('/api/auth/me')).status, 401);
  });
});
