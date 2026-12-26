import { useEffect, useState } from 'react';

const COLOURS = {
  success: 'border-accent-300 bg-white text-stone-900',
  info: 'border-stone-300 bg-white text-stone-900',
  error: 'border-red-300 bg-red-50 text-red-900',
};

function Toast({ toast, onDismiss }) {
  // The timer pauses while the pointer or keyboard focus is on the toast, so there is time to reach Undo.
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (!toast.seconds || paused) return undefined;
    const timer = setTimeout(() => onDismiss(toast.id), toast.seconds * 1000);
    return () => clearTimeout(timer);
  }, [toast.id, toast.seconds, paused, onDismiss]);

  return (
    <div
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-lg ${COLOURS[toast.kind]}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="min-w-0 flex-1">
        <p className="font-medium">{toast.message}</p>
        {toast.detail && <p className={toast.kind === 'error' ? 'mt-0.5 text-red-800' : 'mt-0.5 truncate text-stone-600'}>{toast.detail}</p>}
      </div>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            onDismiss(toast.id);
            toast.action.run();
          }}
          className="min-h-9 shrink-0 rounded-lg px-3 font-semibold text-accent-700 hover:bg-accent-50"
        >
          {toast.action.label}
        </button>
      )}
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss message"
        className="-mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-lg text-stone-500 hover:bg-black/5"
      >
        <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M5 5l10 10M15 5L5 15" />
        </svg>
      </button>
    </div>
  );
}

/** Messages about moves ("Moved to Interview  [Undo]"), stacked at the bottom of the screen. */
export default function ToastStack({ toasts, onDismiss }) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-40 flex flex-col gap-2 sm:left-auto sm:right-4 sm:w-[26rem]">
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <Toast toast={toast} onDismiss={onDismiss} />
        </div>
      ))}
    </div>
  );
}
