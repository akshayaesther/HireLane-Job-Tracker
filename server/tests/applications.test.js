import { Application, api, createApplication, noonIST, registerUser, useDatabase } from './helpers.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

useDatabase();

describe('applications need a logged-in user', () => {
  it('returns 401 on every route without a token', async () => {
    const id = '507f1f77bcf86cd799439011';
    const calls = [
      api().get('/api/applications'),
      api().post('/api/applications').send({ company: 'A', role: 'B' }),
      api().get(`/api/applications/${id}`),
      api().put(`/api/applications/${id}`).send({ company: 'X' }),
      api().delete(`/api/applications/${id}`),
      api().patch(`/api/applications/${id}/stage`).send({ stage: 'Applied' }),
      api().post(`/api/applications/${id}/stage/undo`).send({}),
    ];
    for (const res of await Promise.all(calls)) assert.equal(res.status, 401);
  });
});

describe('create', () => {
  it('creates with sensible defaults and the first stage history entry', async () => {
    const { token, user } = await registerUser();
    const res = await createApplication(token);
    assert.equal(res.status, 201);

    const app = res.body.application;
    assert.equal(app.company, 'Acme');
    assert.equal(app.stage, 'Wishlist');
    assert.equal(app.source, 'Other');
    assert.equal(app.stageHistory.length, 1);
    assert.equal(app.stageHistory[0].stage, 'Wishlist');
    assert.ok(app.stageHistory[0].changedAt);
    assert.equal(app.appliedDate, undefined);
    assert.ok(app.createdAt && app.updatedAt);
    assert.equal(app.user, user.id);
  });

  it('does not leak internal fields', async () => {
    const { token } = await registerUser();
    const res = await createApplication(token, { stage: 'Applied' });
    const text = JSON.stringify(res.body);
    assert.ok(!text.includes('filledAppliedDate'));
    assert.ok(!text.includes('__v'));
    assert.ok(!text.includes('"_id"'));
  });

  it('saves all the optional fields', async () => {
    const { token } = await registerUser();
    const res = await createApplication(token, {
      jobLink: 'https://example.com/jobs/1',
      location: 'Bengaluru',
      notes: 'Referred by a friend',
      source: 'Referral',
      nextFollowUpDate: '2027-01-05',
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.application.source, 'Referral');
    assert.equal(res.body.application.nextFollowUpDate, noonIST('2027-01-05'));
  });

  it('treats empty strings from a form as "not provided"', async () => {
    const { token } = await registerUser();
    const res = await createApplication(token, { jobLink: '', location: '', appliedDate: '', nextFollowUpDate: '', stageDate: '' });
    assert.equal(res.status, 201);
  });

  it('returns clear, per-field validation messages', async () => {
    const { token } = await registerUser();
    const res = await createApplication(token, {
      company: '  ',
      role: 'x'.repeat(121),
      source: 'Facebook',
      stage: 'Hired',
      jobLink: 'ftp://nope',
      nextFollowUpDate: '2027-02-30',
    });
    assert.equal(res.status, 400);
    assert.match(res.body.errors.company, /required/i);
    assert.match(res.body.errors.role, /at most 120/i);
    assert.match(res.body.errors.source, /LinkedIn, Naukri/);
    assert.match(res.body.errors.stage, /Wishlist, Applied/);
    assert.match(res.body.errors.jobLink, /http/i);
    assert.match(res.body.errors.nextFollowUpDate, /real date/i);
    assert.equal(res.body.message, Object.values(res.body.errors)[0]);
  });

  it('ignores a "user" sent in the body: the owner is always the logged-in user', async () => {
    const a = await registerUser('A');
    const b = await registerUser('B');
    const res = await createApplication(b.token, { user: a.user.id });
    assert.equal(res.status, 201);
    assert.equal(res.body.application.user, b.user.id);
    assert.equal((await api(a.token).get('/api/applications')).body.applications.length, 0);
  });
});

describe('read, edit and delete', () => {
  it('lists only my applications, most recently updated first', async () => {
    const { token } = await registerUser();
    const first = await createApplication(token, { company: 'First' });
    await createApplication(token, { company: 'Second' });
    await api(token).put(`/api/applications/${first.body.application.id}`).send({ notes: 'touched' });

    const res = await api(token).get('/api/applications');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.applications.map((a) => a.company), ['First', 'Second']);
  });

  it('gets one application, and gives 400 for a malformed id and 404 for an unknown one', async () => {
    const { token } = await registerUser();
    const { body } = await createApplication(token);
    assert.equal((await api(token).get(`/api/applications/${body.application.id}`)).status, 200);
    assert.equal((await api(token).get('/api/applications/not-an-id')).status, 400);
    assert.equal((await api(token).get('/api/applications/507f1f77bcf86cd799439011')).status, 404);
  });

  it('PUT edits normal fields and can clear a date with an empty value', async () => {
    const { token } = await registerUser();
    const { body } = await createApplication(token, { nextFollowUpDate: '2027-01-05' });
    const id = body.application.id;

    const res = await api(token)
      .put(`/api/applications/${id}`)
      .send({ company: 'Globex', location: 'Pune', source: 'LinkedIn', nextFollowUpDate: '' });
    assert.equal(res.status, 200);
    assert.equal(res.body.application.company, 'Globex');
    assert.equal(res.body.application.location, 'Pune');
    assert.equal(res.body.application.source, 'LinkedIn');
    assert.equal(res.body.application.nextFollowUpDate, undefined);
    assert.equal(res.body.application.role, 'Frontend Developer'); // untouched
  });

  it('PUT ignores stage, stageHistory and user completely', async () => {
    const a = await registerUser('A');
    const b = await registerUser('B');
    const { body } = await createApplication(a.token);
    const before = body.application;

    const res = await api(a.token)
      .put(`/api/applications/${before.id}`)
      .send({
        company: 'Renamed',
        stage: 'Offer',
        stageHistory: [{ stage: 'Offer', changedAt: '2020-01-01T00:00:00Z' }],
        user: b.user.id,
      });
    assert.equal(res.status, 200);
    assert.equal(res.body.application.company, 'Renamed');
    assert.equal(res.body.application.stage, 'Wishlist');
    assert.deepEqual(res.body.application.stageHistory, before.stageHistory);
    assert.equal(res.body.application.user, a.user.id);

    const inDb = await Application.findById(before.id);
    assert.equal(inDb.stage, 'Wishlist');
    assert.equal(inDb.stageHistory.length, 1);
  });

  it('PUT validates fields and refuses to blank the company', async () => {
    const { token } = await registerUser();
    const { body } = await createApplication(token);
    const res = await api(token).put(`/api/applications/${body.application.id}`).send({ company: '', source: 'Nope' });
    assert.equal(res.status, 400);
    assert.match(res.body.errors.company, /required/i);
    assert.ok(res.body.errors.source);
  });

  it('DELETE removes the application', async () => {
    const { token } = await registerUser();
    const { body } = await createApplication(token);
    const id = body.application.id;
    assert.equal((await api(token).delete(`/api/applications/${id}`)).status, 200);
    assert.equal((await api(token).get(`/api/applications/${id}`)).status, 404);
    assert.equal((await api(token).delete(`/api/applications/${id}`)).status, 404);
  });
});
