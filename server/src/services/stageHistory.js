// The stage history rules, in one place. Nothing in this file touches the database or Express:
// it only works on an application object, which keeps the rules easy to read and to test.
//
// The history is an append-only log. A stage change adds one entry at the end.
// The only way an entry ever disappears is `undoLastStageChange`, which removes the newest one.

import { POST_APPLIED_STAGES } from '../models/constants.js';
import { HttpError, fieldError } from '../utils/HttpError.js';
import { dayToMoment, formatReadable, isFutureDay, toDayKey } from '../utils/dates.js';

const MSG_FUTURE_STAGE = "Stage date can't be in the future.";
const MSG_FUTURE_APPLIED = "Applied date can't be in the future.";

/** Checks an appliedDate day key on its own (used by create and by the edit route). */
export function assertAppliedDay(appliedDay, now) {
  if (appliedDay && isFutureDay(appliedDay, now)) {
    throw fieldError('appliedDate', MSG_FUTURE_APPLIED);
  }
}

/**
 * Works out the first history entry (or entries) for a brand-new application.
 *
 * Inputs are day keys ("2026-12-26") or undefined. Returns { stageHistory, appliedDate }.
 *
 *  - Wishlist: one entry. An appliedDate makes no sense yet, so it is rejected.
 *  - Applied:  one entry. Its date is stageDay, else appliedDay, else now.
 *  - OA / Interview / Offer / Rejected / No response:
 *      with an appliedDay -> two entries: Applied (on appliedDay), then the current stage.
 *      without            -> just the one entry for the current stage.
 */
export function buildInitialHistory({ stage, stageDay, appliedDay }, now) {
  if (stageDay && isFutureDay(stageDay, now)) throw fieldError('stageDate', MSG_FUTURE_STAGE);
  assertAppliedDay(appliedDay, now);

  if (stage === 'Wishlist') {
    if (appliedDay) {
      throw fieldError(
        'appliedDate',
        'A Wishlist application has not been applied to yet. Choose a later stage, or leave the applied date empty.',
      );
    }
    return { stageHistory: [{ stage, changedAt: dayToMoment(stageDay ?? toDayKey(now), now) }] };
  }

  if (stage === 'Applied') {
    if (stageDay && appliedDay && stageDay !== appliedDay) {
      throw fieldError(
        'stageDate',
        'For an application at Applied, the stage date and applied date must be the same day. Send just one of them.',
      );
    }
    const day = stageDay ?? appliedDay ?? toDayKey(now);
    const changedAt = dayToMoment(day, now);
    return { stageHistory: [{ stage, changedAt }], appliedDate: changedAt };
  }

  if (!POST_APPLIED_STAGES.includes(stage)) {
    throw fieldError('stage', `Unknown stage "${stage}".`);
  }

  const currentDay = stageDay ?? toDayKey(now);

  if (!appliedDay) {
    return { stageHistory: [{ stage, changedAt: dayToMoment(currentDay, now) }] };
  }

  // Calendar-day comparison: applying and moving on the same day is fine.
  if (appliedDay > currentDay) {
    throw fieldError('appliedDate', "Applied date can't be later than the stage date.");
  }

  const appliedAt = dayToMoment(appliedDay, now);
  let currentAt = dayToMoment(currentDay, now);
  if (currentAt < appliedAt) currentAt = appliedAt; // same day: keep the entries in order
  return {
    stageHistory: [
      { stage: 'Applied', changedAt: appliedAt },
      { stage, changedAt: currentAt },
    ],
    appliedDate: appliedAt,
  };
}

/**
 * Moves an application to a new stage and records it in the history.
 *
 *  - Same stage as now        -> nothing changes, returns false (no history entry).
 *  - changedDay in the future -> rejected. Today is never "the future".
 *  - changedDay before the previous change's day -> rejected (the timeline must stay in order).
 *  - Same day as the previous change -> allowed.
 *  - First time it reaches Applied with no appliedDate -> appliedDate is filled in, and the entry
 *    is flagged so that "undo" knows it may clear appliedDate again.
 *
 * Returns true if something changed. The caller saves the document.
 */
export function applyStageChange(app, newStage, changedDay, now) {
  if (newStage === app.stage) return false;

  const history = app.stageHistory;
  const previous = history[history.length - 1];
  const day = changedDay ?? toDayKey(now);

  if (isFutureDay(day, now)) throw fieldError('changedAt', MSG_FUTURE_STAGE);

  const previousDay = toDayKey(previous.changedAt);
  if (day < previousDay) {
    throw fieldError(
      'changedAt',
      `Stage date can't be earlier than the previous stage change (${formatReadable(previous.changedAt)}).`,
    );
  }

  let changedAt = dayToMoment(day, now);
  if (changedAt < previous.changedAt) changedAt = previous.changedAt;

  const entry = { stage: newStage, changedAt };
  if (newStage === 'Applied' && !app.appliedDate) {
    app.appliedDate = changedAt;
    entry.filledAppliedDate = true;
  }

  history.push(entry);
  app.stage = newStage;
  return true;
}

/**
 * Edits appliedDate from the normal edit route. This is the ONE case where that route may touch
 * stageHistory: the first "Applied" entry is moved to the same date, so the two never disagree.
 *
 * `newDay` is a day key, or null to clear the date. Rules (all by calendar day in IST):
 *  - A date in the future is rejected (checked by the caller).
 *  - If there is an Applied entry, the new day must not be earlier than the entry before it, nor
 *    later than the entry after it. Same-day is fine. Otherwise the timeline would be out of order.
 *  - If there is an Applied entry, the date cannot be cleared (the history says it was applied).
 *  - If there is no Applied entry (an application created at, say, Rejected), only appliedDate
 *    changes, and it must not be later than the first stage after Wishlist.
 *  - Nothing is saved here; everything is checked before anything is changed.
 */
export function applyAppliedDateEdit(app, newDay, now) {
  const history = app.stageHistory;
  const index = history.findIndex((entry) => entry.stage === 'Applied');
  const hasAppliedEntry = index !== -1;

  if (newDay === null) {
    if (hasAppliedEntry) {
      throw fieldError(
        'appliedDate',
        `The history shows this application reached Applied on ${formatReadable(history[index].changedAt)}, so the applied date can't be cleared. Change it to another date instead.`,
      );
    }
    app.appliedDate = undefined;
    return;
  }

  if (!hasAppliedEntry) {
    if (app.stage === 'Wishlist') {
      throw fieldError('appliedDate', 'A Wishlist application has not been applied to yet.');
    }
    const firstAfterWishlist = history.find((entry) => entry.stage !== 'Wishlist');
    if (firstAfterWishlist && newDay > toDayKey(firstAfterWishlist.changedAt)) {
      throw fieldError(
        'appliedDate',
        `Applied date can't be later than when it moved to ${firstAfterWishlist.stage} (${formatReadable(firstAfterWishlist.changedAt)}).`,
      );
    }
    if (!app.appliedDate || toDayKey(app.appliedDate) !== newDay) {
      app.appliedDate = dayToMoment(newDay, now);
    }
    return;
  }

  const entry = history[index];
  if (toDayKey(entry.changedAt) === newDay && app.appliedDate && toDayKey(app.appliedDate) === newDay) {
    return; // same day as before: leave the exact times alone
  }

  const previous = history[index - 1];
  const next = history[index + 1];
  if (previous && newDay < toDayKey(previous.changedAt)) {
    throw fieldError(
      'appliedDate',
      `Applied date can't be earlier than the previous stage change (${previous.stage}, ${formatReadable(previous.changedAt)}). That would put the history out of order.`,
    );
  }
  if (next && newDay > toDayKey(next.changedAt)) {
    throw fieldError(
      'appliedDate',
      `Applied date can't be later than the next stage change (${next.stage}, ${formatReadable(next.changedAt)}). That would put the history out of order.`,
    );
  }

  let moment = dayToMoment(newDay, now);
  if (previous && moment < previous.changedAt) moment = previous.changedAt; // same day as previous
  if (next && moment > next.changedAt) moment = next.changedAt; // same day as next
  entry.changedAt = moment;
  app.appliedDate = moment;
}

/**
 * Undoes the most recent stage change only: removes the last history entry and goes back to the
 * stage of the entry before it. The first entry is never removed.
 * If that change had filled in appliedDate automatically, appliedDate is cleared again.
 *
 * `expectedStage` (optional) is the stage the caller thinks is current. If it does not match,
 * something else changed in between (for example a double click), so we refuse instead of
 * undoing the wrong thing.
 */
export function undoLastStageChange(app, expectedStage) {
  const history = app.stageHistory;

  if (history.length <= 1) {
    throw new HttpError(400, 'Nothing to undo. The first history entry is never removed.');
  }
  if (expectedStage && expectedStage !== app.stage) {
    throw new HttpError(
      409,
      `This application is now at "${app.stage}", not "${expectedStage}". Refresh and try again.`,
    );
  }

  const removed = history[history.length - 1];
  history.pop();
  app.stage = history[history.length - 1].stage;
  if (removed.filledAppliedDate) app.appliedDate = undefined;
  return { undoneStage: removed.stage, restoredStage: app.stage };
}
