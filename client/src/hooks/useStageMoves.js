import { useCallback, useEffect, useRef, useState } from 'react';
import { changeStage, getApplication, undoStage } from '../api/applications.js';
import { describeError } from '../api/client.js';

export const UNDO_SECONDS = 8;
const ERROR_SECONDS = 12;

/**
 * Everything about moving an application to another stage on the board.
 * Dragging a card and using the card's dropdown both call `moveCard`, so they behave identically.
 *
 * The idea in one paragraph (details in the comments below):
 *   1. Change the card on screen straight away (optimistic update).
 *   2. Send the request. While it is running, that ONE card is locked.
 *   3. Success -> replace the card with the server's version and offer "Undo" for 8 seconds.
 *      Failure -> put back only that card's old stage and history, and show an error.
 */
export function useStageMoves({ applications, setApplications, upsert }) {
  // Always the newest list, readable from inside async functions (which would otherwise see old data).
  const latest = useRef(applications);
  useEffect(() => {
    latest.current = applications;
  }, [applications]);

  // Which cards have a request running. The ref blocks a second move immediately, the state
  // re-renders the card as "saving". Only the cards in this set are locked: every other card works.
  const busy = useRef(new Set());
  const [pendingIds, setPendingIds] = useState(() => new Set());

  const [toasts, setToasts] = useState([]);
  const toastCounter = useRef(0);

  const lock = useCallback((id) => {
    busy.current.add(id);
    setPendingIds(new Set(busy.current));
  }, []);
  const unlock = useCallback((id) => {
    busy.current.delete(id);
    setPendingIds(new Set(busy.current));
  }, []);

  const addToast = useCallback((toast) => {
    toastCounter.current += 1;
    const entry = { id: toastCounter.current, ...toast };
    setToasts((list) => [...list, entry].slice(-4));
  }, []);
  const dismissToast = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);
  const dropToastsFor = useCallback((appId) => setToasts((list) => list.filter((t) => t.appId !== appId)), []);

  const findApplication = (id) => latest.current.find((app) => app.id === id);

  // ---- move ----
  const moveCard = useCallback(
    async (applicationId, toStage) => {
      const before = findApplication(applicationId);
      if (!before) return;
      if (toStage === before.stage) return; // same column: nothing to do, no request
      if (busy.current.has(applicationId)) return; // this card is still saving its last move

      lock(applicationId);
      dropToastsFor(applicationId); // an older "Undo" for this card no longer makes sense

      // 1. Optimistic update: show the new stage now. We add a provisional history entry so the
      //    card shows "Today" for days-in-stage and sorts to the top of its new column.
      const optimistic = {
        ...before,
        stage: toStage,
        stageHistory: [...before.stageHistory, { stage: toStage, changedAt: new Date().toISOString() }],
      };
      setApplications((list) => list.map((app) => (app.id === applicationId ? optimistic : app)));

      try {
        // 2. Ask the server.
        const { data } = await changeStage(applicationId, toStage);
        // 3a. Success: the server's version (real history entry, real dates) replaces the guess.
        upsert(data.application);
        addToast({
          kind: 'success',
          appId: applicationId,
          message: `Moved to ${toStage}`,
          detail: `${before.company} (${before.role})`,
          action: { label: 'Undo', run: () => undoMove(applicationId, toStage) },
          seconds: UNDO_SECONDS,
        });
      } catch (error) {
        // 3b. Failure: put back ONLY this card, and only the two fields the move touched.
        //     Other cards, and anything else edited on this card, are left alone.
        setApplications((list) =>
          list.map((app) =>
            app.id === applicationId
              ? { ...app, stage: before.stage, stageHistory: before.stageHistory, updatedAt: before.updatedAt }
              : app,
          ),
        );
        addToast({
          kind: 'error',
          appId: applicationId,
          message: `Couldn't move ${before.company} to ${toStage}. It is back in ${before.stage}.`,
          detail: describeError(error).message,
          seconds: ERROR_SECONDS,
        });
      } finally {
        unlock(applicationId);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // ---- undo ----
  const undoMove = useCallback(
    async (applicationId, expectedStage) => {
      const current = findApplication(applicationId);
      if (!current || busy.current.has(applicationId)) return;

      lock(applicationId);
      dropToastsFor(applicationId);
      try {
        // expectedStage tells the server which stage we think the card is in. If something else
        // moved it since, the server answers 409 instead of undoing the wrong change.
        const { data } = await undoStage(applicationId, expectedStage);
        upsert(data.application);
        addToast({
          kind: 'info',
          appId: applicationId,
          message: `Moved back to ${data.restoredStage}`,
          detail: `${current.company} (${current.role})`,
          seconds: 5,
        });
      } catch (error) {
        const info = describeError(error);
        let detail = info.message;
        if (info.status === 409) {
          // Out of date. Fetch the real card so the board shows the truth, then explain.
          try {
            const { data } = await getApplication(applicationId);
            upsert(data.application);
            detail = `${current.company} is now in ${data.application.stage}, not ${expectedStage}, so nothing was undone. The board shows where it really is.`;
          } catch {
            detail = 'It was changed somewhere else, so nothing was undone. Reload the page to see the latest.';
          }
        }
        addToast({ kind: 'error', appId: applicationId, message: "Couldn't undo that move.", detail, seconds: ERROR_SECONDS });
      } finally {
        unlock(applicationId);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  return { moveCard, pendingIds, toasts, dismissToast };
}
