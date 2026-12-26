import { Application } from '../models/Application.js';
import {
  applyAppliedDateEdit,
  applyStageChange,
  assertAppliedDay,
  buildInitialHistory,
  undoLastStageChange,
} from '../services/stageHistory.js';
import { now } from '../utils/clock.js';
import { dayToNoon } from '../utils/dates.js';
import { HttpError } from '../utils/HttpError.js';
import {
  changeStageSchema,
  createApplicationSchema,
  dropEmpty,
  editApplicationSchema,
  undoSchema,
} from '../validation/schemas.js';
import { validate } from '../validation/validate.js';

const OBJECT_ID = /^[a-f\d]{24}$/i;

/**
 * Finds one application that belongs to the logged-in user.
 * The query always includes `user: req.user._id`. If the id belongs to someone else, we answer
 * "not found" (404), exactly as if it did not exist, so ids cannot be used to probe other accounts.
 */
async function findOwned(req) {
  const { id } = req.params;
  if (!OBJECT_ID.test(id)) throw new HttpError(400, 'That is not a valid application id.');
  const app = await Application.findOne({ _id: id, user: req.user._id });
  if (!app) throw new HttpError(404, 'Application not found.');
  return app;
}

export async function list(req, res) {
  const applications = await Application.find({ user: req.user._id }).sort({ updatedAt: -1 });
  res.json({ applications });
}

export async function getOne(req, res) {
  res.json({ application: await findOwned(req) });
}

export async function create(req, res) {
  const current = now();
  const body = dropEmpty(req.body, [
    'jobLink', 'location', 'notes', 'source', 'stage', 'appliedDate', 'nextFollowUpDate', 'stageDate',
  ]);
  const data = validate(createApplicationSchema, body);
  const stage = data.stage ?? 'Wishlist';

  // The first history entry is created together with the application.
  const { stageHistory, appliedDate } = buildInitialHistory(
    { stage, stageDay: data.stageDate, appliedDay: data.appliedDate },
    current,
  );

  const application = await Application.create({
    user: req.user._id, // always the logged-in user, never taken from the request body
    company: data.company,
    role: data.role,
    jobLink: data.jobLink,
    location: data.location,
    notes: data.notes,
    source: data.source,
    stage,
    stageHistory,
    appliedDate,
    nextFollowUpDate: data.nextFollowUpDate ? dayToNoon(data.nextFollowUpDate) : undefined,
  });

  res.status(201).json({ application });
}

// PUT: edits the ordinary fields. `stage` and `stageHistory` are not in the edit schema,
// so whatever the client sends for them is thrown away. Stage changes use the PATCH route only.
// The single exception: editing appliedDate also moves the Applied history entry (see above).
export async function update(req, res) {
  const current = now();
  const body = { ...(req.body ?? {}) };
  for (const key of ['appliedDate', 'nextFollowUpDate']) {
    if (body[key] === '') body[key] = null; // an emptied date field means "clear it"
  }
  const data = validate(editApplicationSchema, body);
  const app = await findOwned(req);

  for (const key of ['company', 'role', 'jobLink', 'location', 'notes', 'source']) {
    if (data[key] !== undefined) app[key] = data[key];
  }

  if (data.nextFollowUpDate !== undefined) {
    app.nextFollowUpDate = data.nextFollowUpDate ? dayToNoon(data.nextFollowUpDate) : undefined;
  }

  if (data.appliedDate !== undefined) {
    assertAppliedDay(data.appliedDate, current);
    // Moves the Applied history entry to the same date (or rejects the edit if that would put
    // the timeline out of order). The only place the edit route is allowed to touch stageHistory.
    applyAppliedDateEdit(app, data.appliedDate, current);
    // The user now owns this date, so "undo" must never clear it automatically.
    for (const entry of app.stageHistory) entry.filledAppliedDate = undefined;
  }

  await app.save();
  res.json({ application: app });
}

export async function remove(req, res) {
  const app = await findOwned(req);
  await app.deleteOne();
  res.json({ message: 'Application deleted.', id: String(app._id) });
}

// PATCH /:id/stage: the only way to move an application between stages.
export async function changeStage(req, res) {
  const body = dropEmpty(req.body, ['changedAt']);
  const { stage, changedAt } = validate(changeStageSchema, body);
  const app = await findOwned(req);

  const changed = applyStageChange(app, stage, changedAt, now());
  if (changed) await app.save(); // dropping a card in the same column changes nothing

  res.json({ application: app, changed });
}

// POST /:id/stage/undo: takes back the most recent stage change.
export async function undoStage(req, res) {
  const { expectedStage } = validate(undoSchema, dropEmpty(req.body, ['expectedStage']));
  const app = await findOwned(req);

  const result = undoLastStageChange(app, expectedStage);
  await app.save();

  res.json({ application: app, ...result });
}
