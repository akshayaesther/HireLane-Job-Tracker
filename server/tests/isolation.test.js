import { Application, api, createApplication, registerUser, useDatabase } from './helpers.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

useDatabase();

// User A owns an application. User B is logged in and tries everything against it.
async function setup() {
  const a = await registerUser('Alice');
  const b = await registerUser('Bob');
  const created = (await createApplication(a.token, { company: 'Alice Corp', stage: 'Applied' })).body.application;
  return { a, b, id: created.id, original: await Application.findById(created.id).lean() };
}

describe("one user cannot see or change another user's applications", () => {
  it("B's list does not include A's application", async () => {
    const { b } = await setup();
    const res = await api(b.token).get('/api/applications');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.applications, []);
  });

  it('B cannot read it (404, as if it does not exist)', async () => {
    const { b, id } = await setup();
    const res = await api(b.token).get(`/api/applications/${id}`);
    assert.equal(res.status, 404);
    assert.ok(!JSON.stringify(res.body).includes('Alice Corp'));
  });

  it('B cannot edit it', async () => {
    const { b, id } = await setup();
    const res = await api(b.token).put(`/api/applications/${id}`).send({ company: 'Hacked' });
    assert.equal(res.status, 404);
  });

  it('B cannot change its stage', async () => {
    const { b, id } = await setup();
    const res = await api(b.token).patch(`/api/applications/${id}/stage`).send({ stage: 'Rejected' });
    assert.equal(res.status, 404);
  });

  it('B cannot undo its stage change', async () => {
    const { a, b, id } = await setup();
    await api(a.token).patch(`/api/applications/${id}/stage`).send({ stage: 'Interview' });
    const res = await api(b.token).post(`/api/applications/${id}/stage/undo`).send({});
    assert.equal(res.status, 404);
  });

  it('B cannot delete it', async () => {
    const { b, id } = await setup();
    const res = await api(b.token).delete(`/api/applications/${id}`);
    assert.equal(res.status, 404);
  });

  it('after all of that, the stored application is exactly as A left it', async () => {
    const { a, b, id, original } = await setup();
    await api(b.token).get(`/api/applications/${id}`);
    await api(b.token).put(`/api/applications/${id}`).send({ company: 'Hacked', stage: 'Offer' });
    await api(b.token).patch(`/api/applications/${id}/stage`).send({ stage: 'Rejected' });
    await api(b.token).post(`/api/applications/${id}/stage/undo`).send({});
    await api(b.token).delete(`/api/applications/${id}`);

    const now = await Application.findById(id).lean();
    assert.deepEqual(now, original);
    const mine = await api(a.token).get(`/api/applications/${id}`);
    assert.equal(mine.status, 200);
    assert.equal(mine.body.application.company, 'Alice Corp');
  });

  it('B cannot hand an application to A, or take one, by sending a user id', async () => {
    const { a, b, id } = await setup();
    const res = await createApplication(b.token, { company: 'Bob Inc', user: a.user.id });
    assert.equal(res.body.application.user, b.user.id);

    await api(b.token).put(`/api/applications/${res.body.application.id}`).send({ user: a.user.id });
    assert.equal((await api(a.token).get('/api/applications')).body.applications.length, 1); // still only Alice Corp
    assert.equal((await api(b.token).get('/api/applications')).body.applications.length, 1); // still only Bob Inc
    assert.equal((await api(a.token).get(`/api/applications/${id}`)).status, 200);
  });

  it('works both ways: A cannot touch B either', async () => {
    const { a, b } = await setup();
    const bobs = (await createApplication(b.token, { company: 'Bob Inc' })).body.application;
    assert.equal((await api(a.token).get(`/api/applications/${bobs.id}`)).status, 404);
    assert.equal((await api(a.token).delete(`/api/applications/${bobs.id}`)).status, 404);
    assert.equal((await Application.countDocuments({ _id: bobs.id })), 1);
  });
});

describe('the other ways in', () => {
  it('every application route needs a login (401 with no token, 401 with a bad token)', async () => {
    const { id } = await setup();
    const routes = [
      ['get', '/api/applications'],
      ['post', '/api/applications'],
      ['get', `/api/applications/${id}`],
      ['put', `/api/applications/${id}`],
      ['delete', `/api/applications/${id}`],
      ['patch', `/api/applications/${id}/stage`],
      ['post', `/api/applications/${id}/stage/undo`],
    ];
    for (const token of [null, 'not-a-real-token']) {
      for (const [method, url] of routes) {
        const res = await api(token)[method](url).send({ company: 'x', stage: 'Offer' });
        assert.equal(res.status, 401, `${method.toUpperCase()} ${url} with token ${token}`);
      }
    }
    assert.equal(await Application.countDocuments(), 1); // nothing was created or deleted
  });

  it("B cannot undo A's move, even by naming the right stage, and A's history stays intact", async () => {
    const { a, b, id } = await setup();
    await api(a.token).patch(`/api/applications/${id}/stage`).send({ stage: 'Interview' });
    const before = await Application.findById(id).lean();

    const res = await api(b.token).post(`/api/applications/${id}/stage/undo`).send({ expectedStage: 'Interview' });
    assert.equal(res.status, 404);
    assert.deepEqual(await Application.findById(id).lean(), before);
    assert.equal(before.stageHistory.length, 2);
  });

  it("B cannot change A's applied date, so A's stage history cannot be touched through the edit route", async () => {
    const { b, id, original } = await setup();
    const res = await api(b.token).put(`/api/applications/${id}`).send({ appliedDate: '2020-01-01' });
    assert.equal(res.status, 404);
    assert.deepEqual(await Application.findById(id).lean(), original);
  });
});
