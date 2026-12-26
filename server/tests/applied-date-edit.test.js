import {
  Application,
  api,
  createApplication,
  noonIST,
  registerUser,
  toDayKey,
  tomorrowKey,
  useDatabase,
} from './helpers.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

useDatabase();

const editApplied = (token, id, appliedDate) =>
  api(token).put(`/api/applications/${id}`).send({ appliedDate });
const move = (token, id, stage, changedAt) =>
  api(token).patch(`/api/applications/${id}/stage`).send({ stage, changedAt });
const stored = (id) => Application.findById(id).then((doc) => doc.toJSON());

// Applied on 20 Nov, then Interview on 5 Dec.
async function appliedThenInterview(token) {
  const res = await createApplication(token, { stage: 'Interview', appliedDate: '2026-11-20', stageDate: '2026-12-05' });
  return res.body.application;
}

describe('editing appliedDate moves the Applied history entry', () => {
  it('updates both appliedDate and the Applied entry, and leaves the other entries alone', async () => {
    const { token } = await registerUser();
    const created = await appliedThenInterview(token);

    const res = await editApplied(token, created.id, '2026-11-25');
    assert.equal(res.status, 200);
    const app = res.body.application;
    assert.equal(app.appliedDate, noonIST('2026-11-25'));
    assert.equal(app.stageHistory[0].stage, 'Applied');
    assert.equal(app.stageHistory[0].changedAt, noonIST('2026-11-25'));
    assert.deepEqual(app.stageHistory[1], created.stageHistory[1]); // Interview entry untouched
    assert.equal(app.stageHistory.length, 2);
    assert.equal(app.stage, 'Interview');
  });

  it('matches in the database too', async () => {
    const { token } = await registerUser();
    const created = await appliedThenInterview(token);
    await editApplied(token, created.id, '2026-11-25');
    const inDb = await stored(created.id);
    assert.equal(inDb.appliedDate.toISOString(), noonIST('2026-11-25'));
    assert.equal(inDb.stageHistory[0].changedAt.toISOString(), noonIST('2026-11-25'));
  });

  it('editing to the same day changes nothing', async () => {
    const { token } = await registerUser();
    const created = await appliedThenInterview(token);
    const res = await editApplied(token, created.id, '2026-11-20');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.application.stageHistory, created.stageHistory);
  });

  it('works when the application is at Applied (single entry)', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stage: 'Applied', appliedDate: '2026-12-01' })).body.application;
    const res = await editApplied(token, created.id, '2026-11-28');
    assert.equal(res.status, 200);
    assert.equal(res.body.application.stageHistory.length, 1);
    assert.equal(res.body.application.stageHistory[0].changedAt, noonIST('2026-11-28'));
  });

  it('works for an entry reached by a normal stage change', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-01' })).body.application;
    await move(token, created.id, 'Applied', '2026-12-10');
    await move(token, created.id, 'OA', '2026-12-15');

    const res = await editApplied(token, created.id, '2026-12-03');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.application.stageHistory.map((e) => e.stage), ['Wishlist', 'Applied', 'OA']);
    assert.equal(res.body.application.stageHistory[1].changedAt, noonIST('2026-12-03'));
  });

  it('only moves the FIRST Applied entry if there are several', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-01' })).body.application;
    await move(token, created.id, 'Applied', '2026-12-05');
    await move(token, created.id, 'Wishlist', '2026-12-06');
    await move(token, created.id, 'Applied', '2026-12-08');

    const res = await editApplied(token, created.id, '2026-12-04');
    assert.equal(res.status, 200);
    const history = res.body.application.stageHistory;
    assert.equal(history[1].changedAt, noonIST('2026-12-04')); // first Applied moved
    assert.equal(history[3].changedAt, noonIST('2026-12-08')); // second Applied untouched
  });

  it('allows the same day as the entry before and the entry after (same-day changes are fine)', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-01' })).body.application;
    await move(token, created.id, 'Applied', '2026-12-05');
    await move(token, created.id, 'OA', '2026-12-07');

    const sameAsPrevious = await editApplied(token, created.id, '2026-12-01');
    assert.equal(sameAsPrevious.status, 200);
    const sameAsNext = await editApplied(token, created.id, '2026-12-07');
    assert.equal(sameAsNext.status, 200);

    const times = sameAsNext.body.application.stageHistory.map((e) => new Date(e.changedAt).getTime());
    assert.deepEqual(times, [...times].sort((a, b) => a - b), 'entries must stay in time order');
  });

  it("accepts today's date even when the next entry is also today and earlier in the day", async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-01' })).body.application;
    await move(token, created.id, 'Applied', '2026-12-10');
    await move(token, created.id, 'Interview', toDayKey(new Date())); // today, at the current time

    const res = await editApplied(token, created.id, toDayKey(new Date()));
    assert.equal(res.status, 200);
    const times = res.body.application.stageHistory.map((e) => new Date(e.changedAt).getTime());
    assert.deepEqual(times, [...times].sort((a, b) => a - b));
  });
});

describe('editing appliedDate is rejected when it would put the timeline out of order', () => {
  it('rejects a date earlier than the entry before Applied', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-01' })).body.application;
    await move(token, created.id, 'Applied', '2026-12-10');
    const before = await stored(created.id);

    const res = await editApplied(token, created.id, '2026-11-30');
    assert.equal(res.status, 400);
    assert.match(res.body.errors.appliedDate, /earlier than the previous stage change/i);
    assert.match(res.body.errors.appliedDate, /out of order/i);
    assert.match(res.body.errors.appliedDate, /\(Wishlist, 1 Dec 2026\)/); // readable date, not 2026-12-01
    assert.deepEqual(await stored(created.id), before); // nothing changed
  });

  it('rejects a date later than the entry after Applied', async () => {
    const { token } = await registerUser();
    const created = await appliedThenInterview(token);
    const before = await stored(created.id);

    const res = await editApplied(token, created.id, '2026-12-06');
    assert.equal(res.status, 400);
    assert.match(res.body.errors.appliedDate, /later than the next stage change/i);
    assert.match(res.body.errors.appliedDate, /\(Interview, 5 Dec 2026\)/); // readable date, not 2026-12-05
    assert.deepEqual(await stored(created.id), before);
  });

  it('rejects a future date', async () => {
    const { token } = await registerUser();
    const created = await appliedThenInterview(token);
    const res = await editApplied(token, created.id, tomorrowKey());
    assert.equal(res.status, 400);
    assert.match(res.body.errors.appliedDate, /future/i);
  });

  it("rejects clearing the date while the history shows an Applied entry", async () => {
    const { token } = await registerUser();
    const created = await appliedThenInterview(token);
    const before = await stored(created.id);

    for (const empty of [null, '']) {
      const res = await editApplied(token, created.id, empty);
      assert.equal(res.status, 400);
      assert.match(res.body.errors.appliedDate, /can't be cleared/i);
    }
    assert.deepEqual(await stored(created.id), before);
  });

  it('does not save other fields from the same request when the date is rejected', async () => {
    const { token } = await registerUser();
    const created = await appliedThenInterview(token);
    const res = await api(token)
      .put(`/api/applications/${created.id}`)
      .send({ company: 'Changed Name', appliedDate: '2026-12-06' });
    assert.equal(res.status, 400);
    assert.equal((await stored(created.id)).company, 'Acme');
  });
});

describe('editing appliedDate when there is no Applied entry', () => {
  // Created straight at Rejected with no appliedDate: history is just [Rejected on 10 Nov].
  async function rejectedWithoutApplied(token) {
    return (await createApplication(token, { stage: 'Rejected', stageDate: '2026-11-10' })).body.application;
  }

  it('sets appliedDate only, and does not touch the history', async () => {
    const { token } = await registerUser();
    const created = await rejectedWithoutApplied(token);

    const res = await editApplied(token, created.id, '2026-11-05');
    assert.equal(res.status, 200);
    assert.equal(res.body.application.appliedDate, noonIST('2026-11-05'));
    assert.deepEqual(res.body.application.stageHistory, created.stageHistory);
    assert.equal(res.body.application.stageHistory.length, 1);
  });

  it('rejects an applied date later than the first stage after Wishlist', async () => {
    const { token } = await registerUser();
    const created = await rejectedWithoutApplied(token);
    const res = await editApplied(token, created.id, '2026-11-12');
    assert.equal(res.status, 400);
    assert.match(res.body.errors.appliedDate, /later than when it moved to Rejected/i);
    assert.equal((await stored(created.id)).appliedDate, undefined);
  });

  it('allows the same day as that stage, and allows clearing the date again', async () => {
    const { token } = await registerUser();
    const created = await rejectedWithoutApplied(token);
    assert.equal((await editApplied(token, created.id, '2026-11-10')).status, 200);
    const cleared = await editApplied(token, created.id, null);
    assert.equal(cleared.status, 200);
    assert.equal(cleared.body.application.appliedDate, undefined);
  });

  it('rejects an applied date on a Wishlist application', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;
    const res = await editApplied(token, created.id, '2026-11-05');
    assert.equal(res.status, 400);
    assert.match(res.body.errors.appliedDate, /Wishlist/);
  });

  it('allows editing it on a Wishlist application that had been Applied earlier', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-01' })).body.application;
    await move(token, created.id, 'Applied', '2026-12-05');
    await move(token, created.id, 'Wishlist', '2026-12-08');

    const res = await editApplied(token, created.id, '2026-12-03');
    assert.equal(res.status, 200);
    assert.equal(res.body.application.stage, 'Wishlist');
    assert.equal(res.body.application.stageHistory[1].changedAt, noonIST('2026-12-03'));
  });
});

describe('the edit route still cannot change stage or history in any other way', () => {
  it('leaves stageHistory untouched when appliedDate is not part of the request', async () => {
    const { token } = await registerUser();
    const created = await appliedThenInterview(token);
    const res = await api(token)
      .put(`/api/applications/${created.id}`)
      .send({
        company: 'Renamed',
        notes: 'hello',
        stage: 'Offer',
        stageHistory: [{ stage: 'Offer', changedAt: '2020-01-01T00:00:00Z' }],
      });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.application.stageHistory, created.stageHistory);
    assert.equal(res.body.application.stage, 'Interview');
  });

  it('ignores a stageHistory sent together with an appliedDate edit', async () => {
    const { token } = await registerUser();
    const created = await appliedThenInterview(token);
    const res = await api(token)
      .put(`/api/applications/${created.id}`)
      .send({
        appliedDate: '2026-11-25',
        stageHistory: [{ stage: 'Offer', changedAt: '2020-01-01T00:00:00Z' }],
      });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.application.stageHistory.map((e) => e.stage), ['Applied', 'Interview']);
    assert.equal(res.body.application.stageHistory[0].changedAt, noonIST('2026-11-25'));
  });

  it("another user cannot use this to edit someone else's history", async () => {
    const a = await registerUser('A');
    const b = await registerUser('B');
    const created = await appliedThenInterview(a.token);
    const res = await editApplied(b.token, created.id, '2026-11-25');
    assert.equal(res.status, 404);
    assert.deepEqual((await stored(created.id)).stageHistory[0].changedAt.toISOString(), noonIST('2026-11-20'));
  });
});
