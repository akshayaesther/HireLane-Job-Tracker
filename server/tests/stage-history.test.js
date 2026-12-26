import {
  Application,
  api,
  createApplication,
  noonIST,
  registerUser,
  setClock,
  toDayKey,
  tomorrowKey,
  useDatabase,
} from './helpers.js';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

useDatabase();

const move = (token, id, stage, changedAt) =>
  api(token).patch(`/api/applications/${id}/stage`).send(changedAt ? { stage, changedAt } : { stage });
const undo = (token, id, expectedStage) =>
  api(token).post(`/api/applications/${id}/stage/undo`).send(expectedStage ? { expectedStage } : {});
const stagesOf = (app) => app.stageHistory.map((entry) => entry.stage);

describe('stage changes', () => {
  it('adds exactly one history entry per real change and keeps the old entries unchanged', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;

    const applied = (await move(token, created.id, 'Applied')).body.application;
    const interview = (await move(token, created.id, 'Interview')).body.application;

    assert.deepEqual(stagesOf(interview), ['Wishlist', 'Applied', 'Interview']);
    assert.equal(interview.stage, 'Interview');
    assert.deepEqual(interview.stageHistory[0], created.stageHistory[0]); // old entries never rewritten
    assert.deepEqual(interview.stageHistory[1], applied.stageHistory[1]);
  });

  it('dropping into the same column adds nothing', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;
    const res = await move(token, created.id, 'Wishlist');
    assert.equal(res.status, 200);
    assert.equal(res.body.changed, false);
    assert.equal(res.body.application.stageHistory.length, 1);
    assert.equal((await Application.findById(created.id)).stageHistory.length, 1);
  });

  it('rejects an unknown stage with a clear message', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;
    const res = await move(token, created.id, 'Hired');
    assert.equal(res.status, 400);
    assert.match(res.body.errors.stage, /Wishlist, Applied/);
    const missing = await api(token).patch(`/api/applications/${created.id}/stage`).send({});
    assert.equal(missing.status, 400);
  });

  it('fills appliedDate the first time it reaches Applied, and never overwrites it afterwards', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-01' })).body.application;
    assert.equal(created.appliedDate, undefined);

    const first =(await move(token, created.id, 'Applied', '2026-12-10')).body.application;
    assert.equal(first.appliedDate, noonIST('2026-12-10'));

    await move(token, created.id, 'Wishlist', '2026-12-11');
    const again = (await move(token, created.id, 'Applied', '2026-12-12')).body.application;
    assert.equal(again.appliedDate, noonIST('2026-12-10')); // still the original
  });

  it('does not overwrite an appliedDate that already exists', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stage: 'OA', appliedDate: '2026-11-01', stageDate: '2026-11-15' })).body.application;
    const res = (await move(token, created.id, 'Applied', '2026-12-01')).body.application;
    assert.equal(res.appliedDate, noonIST('2026-11-01'));
  });
});

describe('stage dates (compared by calendar day in Asia/Kolkata)', () => {
  it('stores noon IST for a past date', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-01' })).body.application;
    assert.equal(created.stageHistory[0].changedAt, noonIST('2026-12-01'));
    const res = (await move(token, created.id, 'Applied', '2026-12-03')).body.application;
    assert.equal(res.stageHistory[1].changedAt, noonIST('2026-12-03'));
  });

  it("accepts today's date and saves the current time", async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;

    const before = Date.now();
    const res = await move(token, created.id, 'Applied', toDayKey(new Date()));
    const after = Date.now();

    assert.equal(res.status, 200);
    const savedAt = new Date(res.body.application.stageHistory[1].changedAt).getTime();
    assert.ok(savedAt >= before && savedAt <= after, 'expected the current time, not midnight or noon');
  });

  it("accepts today's date on create too", async () => {
    const { token } = await registerUser();
    const before = Date.now();
    const res = await createApplication(token, { stageDate: toDayKey(new Date()) });
    const after = Date.now();
    assert.equal(res.status, 201);
    const savedAt = new Date(res.body.application.stageHistory[0].changedAt).getTime();
    assert.ok(savedAt >= before && savedAt <= after);
  });

  it('rejects tomorrow as a future date', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;
    const res = await move(token, created.id, 'Applied', tomorrowKey());
    assert.equal(res.status, 400);
    assert.match(res.body.errors.changedAt, /future/i);

    const onCreate = await createApplication(token, { stageDate: tomorrowKey() });
    assert.equal(onCreate.status, 400);
    assert.match(onCreate.body.errors.stageDate, /future/i);
  });

  it('allows two stage changes on the same past day', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-10' })).body.application;

    const a = await move(token, created.id, 'Applied', '2026-12-10');
    const b = await move(token, created.id, 'OA', '2026-12-10');
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);
    assert.deepEqual(stagesOf(b.body.application), ['Wishlist', 'Applied', 'OA']);
  });

  it('allows two stage changes on today, in order', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;
    const today = toDayKey(new Date());

    const a = await move(token, created.id, 'Applied', today);
    const b = await move(token, created.id, 'Interview', today);
    assert.equal(a.status, 200);
    assert.equal(b.status, 200);

    const times = b.body.application.stageHistory.map((e) => new Date(e.changedAt).getTime());
    assert.deepEqual(times, [...times].sort((x, y) => x - y));
  });

  it('rejects a date earlier than the previous stage change', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-10' })).body.application;
    const res = await move(token, created.id, 'Applied', '2026-12-09');
    assert.equal(res.status, 400);
    assert.match(res.body.errors.changedAt, /earlier than the previous/i);
    assert.equal((await Application.findById(created.id)).stageHistory.length, 1);
  });

  it('rejects impossible dates', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;
    assert.equal((await move(token, created.id, 'Applied', '2026-02-30')).status, 400);
    assert.equal((await move(token, created.id, 'Applied', 'yesterday')).status, 400);
  });

  it('handles IST midnight: after 00:00 IST, "today" is still accepted even though UTC says yesterday', async () => {
    // 18:45 UTC on 26 Dec = 00:15 IST on 27 Dec
    const frozen = new Date('2026-12-26T18:45:00Z');
    setClock(() => frozen);
    const { token } = await registerUser();

    const today = await createApplication(token, { stageDate: '2026-12-27' });
    assert.equal(today.status, 201);
    assert.equal(today.body.application.stageHistory[0].changedAt, frozen.toISOString());

    const tomorrow = await createApplication(token, { stageDate: '2026-12-28' });
    assert.equal(tomorrow.status, 400);

    const utcToday = await createApplication(token, { stageDate: '2026-12-26' }); // yesterday in India
    assert.equal(utcToday.status, 201);
    assert.equal(utcToday.body.application.stageHistory[0].changedAt, noonIST('2026-12-26'));

    const moved = await move(token, today.body.application.id, 'Applied', '2026-12-27');
    assert.equal(moved.status, 200);
  });
});

describe('older applications created at a later stage', () => {
  it('adds an Applied entry first, then the current stage', async () => {
    const { token } = await registerUser();
    const res = await createApplication(token, { stage: 'Interview', appliedDate: '2026-11-20', stageDate: '2026-12-05' });
    assert.equal(res.status, 201);

    const app = res.body.application;
    assert.deepEqual(stagesOf(app), ['Applied', 'Interview']);
    assert.equal(app.stageHistory[0].changedAt, noonIST('2026-11-20'));
    assert.equal(app.stageHistory[1].changedAt, noonIST('2026-12-05'));
    assert.equal(app.stage, 'Interview');
    assert.equal(app.appliedDate, noonIST('2026-11-20'));
  });

  it('works for every later stage', async () => {
    const { token } = await registerUser();
    for (const stage of ['OA', 'Interview', 'Offer', 'Rejected', 'No response']) {
      const res = await createApplication(token, { stage, appliedDate: '2026-11-20' });
      assert.equal(res.status, 201, stage);
      assert.deepEqual(stagesOf(res.body.application), ['Applied', stage]);
    }
  });

  it('uses today as the stage date when none is given', async () => {
    const { token } = await registerUser();
    const res = await createApplication(token, { stage: 'Rejected', appliedDate: '2026-11-20' });
    const [applied, rejected] = res.body.application.stageHistory;
    assert.equal(applied.changedAt, noonIST('2026-11-20'));
    assert.equal(toDayKey(new Date(rejected.changedAt)), toDayKey(new Date()));
  });

  it('rejects an appliedDate later than the stage date', async () => {
    const { token } = await registerUser();
    const res = await createApplication(token, { stage: 'Offer', appliedDate: '2026-11-05', stageDate: '2026-11-01' });
    assert.equal(res.status, 400);
    assert.match(res.body.errors.appliedDate, /later than the stage date/i);
    assert.equal(await Application.countDocuments(), 0);
  });

  it('allows appliedDate and stage date on the same day', async () => {
    const { token } = await registerUser();
    const res = await createApplication(token, { stage: 'OA', appliedDate: '2026-11-05', stageDate: '2026-11-05' });
    assert.equal(res.status, 201);
    assert.deepEqual(stagesOf(res.body.application), ['Applied', 'OA']);
  });

  it('allows applied today and moved on today', async () => {
    const { token } = await registerUser();
    const today = toDayKey(new Date());
    const res = await createApplication(token, { stage: 'OA', appliedDate: today });
    assert.equal(res.status, 201);
    assert.equal(res.body.application.stageHistory.length, 2);
  });

  it('rejects an appliedDate in the future', async () => {
    const { token } = await registerUser();
    const res = await createApplication(token, { stage: 'OA', appliedDate: tomorrowKey() });
    assert.equal(res.status, 400);
    assert.match(res.body.errors.appliedDate, /future/i);
  });

  it('keeps a single entry when no appliedDate is given', async () => {
    const { token } = await registerUser();
    const res = await createApplication(token, { stage: 'Rejected' });
    assert.deepEqual(stagesOf(res.body.application), ['Rejected']);
    assert.equal(res.body.application.appliedDate, undefined);
  });

  it('at Applied, the appliedDate becomes the entry date', async () => {
    const { token } = await registerUser();
    const res = await createApplication(token, { stage: 'Applied', appliedDate: '2026-11-20' });
    assert.deepEqual(stagesOf(res.body.application), ['Applied']);
    assert.equal(res.body.application.stageHistory[0].changedAt, noonIST('2026-11-20'));
    assert.equal(res.body.application.appliedDate, noonIST('2026-11-20'));
  });

  it('rejects an appliedDate on a Wishlist application, and conflicting dates at Applied', async () => {
    const { token } = await registerUser();
    const wishlist = await createApplication(token, { stage: 'Wishlist', appliedDate: '2026-11-20' });
    assert.equal(wishlist.status, 400);
    assert.ok(wishlist.body.errors.appliedDate);

    const clash = await createApplication(token, { stage: 'Applied', appliedDate: '2026-11-20', stageDate: '2026-11-22' });
    assert.equal(clash.status, 400);
  });
});

describe('undo the most recent stage change', () => {
  it('removes the last entry and restores the previous stage', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;
    await move(token, created.id, 'Applied');
    const moved = (await move(token, created.id, 'Offer')).body.application;

    const res = await undo(token, created.id);
    assert.equal(res.status, 200);
    assert.equal(res.body.application.stage, 'Applied');
    assert.deepEqual(stagesOf(res.body.application), ['Wishlist', 'Applied']);
    assert.deepEqual(res.body.application.stageHistory, moved.stageHistory.slice(0, 2)); // older entries untouched
    assert.equal(res.body.undoneStage, 'Offer');
    assert.equal(res.body.restoredStage, 'Applied');
    assert.equal((await Application.findById(created.id)).stage, 'Applied');
  });

  it('clears appliedDate again if that very change filled it in', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;
    const moved = (await move(token, created.id, 'Applied')).body.application;
    assert.ok(moved.appliedDate);

    const res = await undo(token, created.id);
    assert.equal(res.body.application.stage, 'Wishlist');
    assert.equal(res.body.application.appliedDate, undefined);
    assert.equal((await Application.findById(created.id)).appliedDate, undefined);
  });

  it('keeps appliedDate if an earlier change filled it in', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-01' })).body.application;
    await move(token, created.id, 'Applied', '2026-12-10');
    await move(token, created.id, 'OA', '2026-12-11');

    const res = await undo(token, created.id); // undoes OA, not Applied
    assert.equal(res.body.application.stage, 'Applied');
    assert.equal(res.body.application.appliedDate, noonIST('2026-12-10'));
  });

  it('keeps appliedDate if the undone move to Applied did not fill it in', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-01' })).body.application;
    await move(token, created.id, 'Applied', '2026-12-10'); // fills appliedDate
    await move(token, created.id, 'Wishlist', '2026-12-11');
    await move(token, created.id, 'Applied', '2026-12-12'); // appliedDate already set: not auto-filled

    const res = await undo(token, created.id);
    assert.equal(res.body.application.stage, 'Wishlist');
    assert.equal(res.body.application.appliedDate, noonIST('2026-12-10'));
  });

  it("does not clear an appliedDate the user edited by hand after the automatic fill", async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stageDate: '2026-12-01' })).body.application;
    await move(token, created.id, 'Applied', '2026-12-10');
    await api(token).put(`/api/applications/${created.id}`).send({ appliedDate: '2026-12-08' });

    const res = await undo(token, created.id);
    assert.equal(res.body.application.appliedDate, noonIST('2026-12-08'));
  });

  it('never removes the first entry', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;
    const res = await undo(token, created.id);
    assert.equal(res.status, 400);
    assert.match(res.body.message, /nothing to undo/i);
    assert.equal((await Application.findById(created.id)).stageHistory.length, 1);
  });

  it('stops at the first entry when undone repeatedly', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token, { stage: 'Interview', appliedDate: '2026-11-20' })).body.application;
    assert.deepEqual(stagesOf(created), ['Applied', 'Interview']);

    const first = await undo(token, created.id);
    assert.equal(first.status, 200);
    assert.equal(first.body.application.stage, 'Applied');
    assert.equal(first.body.application.appliedDate, noonIST('2026-11-20')); // not auto-filled, so kept

    const second = await undo(token, created.id);
    assert.equal(second.status, 400);
    assert.deepEqual(stagesOf((await Application.findById(created.id)).toJSON()), ['Applied']);
  });

  it('refuses when expectedStage is stale, so a double click cannot undo twice', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;
    await move(token, created.id, 'Applied');
    await move(token, created.id, 'Interview');

    const ok = await undo(token, created.id, 'Interview');
    assert.equal(ok.status, 200);
    assert.equal(ok.body.application.stage, 'Applied');

    const stale = await undo(token, created.id, 'Interview'); // the same click arriving again
    assert.equal(stale.status, 409);
    assert.match(stale.body.message, /now at "Applied"/);
    assert.equal((await Application.findById(created.id)).stageHistory.length, 2);
  });

  it('the stage can be changed normally again after an undo', async () => {
    const { token } = await registerUser();
    const created = (await createApplication(token)).body.application;
    await move(token, created.id, 'Applied');
    await undo(token, created.id);
    const res = await move(token, created.id, 'Applied');
    assert.deepEqual(stagesOf(res.body.application), ['Wishlist', 'Applied']);
    assert.ok(res.body.application.appliedDate); // filled in again
  });
});
