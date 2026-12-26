/**
 * A short message under the page header ("Application added"), with an optional action button
 * and a dismiss button. Screen readers hear it because it is a live region.
 */
export default function Notice({ kind = 'success', children, action, onDismiss }) {
  const colours =
    kind === 'error'
      ? 'border-red-200 bg-red-50 text-red-900'
      : 'border-accent-200 bg-accent-50 text-accent-900';

  return (
    <div role={kind === 'error' ? 'alert' : 'status'} className={`flex items-center gap-3 rounded-lg border px-4 py-3 text-sm ${colours}`}>
      <p className="min-w-0 flex-1">{children}</p>
      {action}
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="-mr-1 grid h-8 w-8 shrink-0 place-items-center rounded-md hover:bg-black/5"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" />
          </svg>
        </button>
      )}
    </div>
  );
}
