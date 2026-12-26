import Button from './Button.jsx';
import Spinner from './Spinner.jsx';

/** Shown while a list or page is loading. */
export function LoadingState({ label = 'Loading your applications…' }) {
  return (
    <div role="status" aria-live="polite" className="flex items-center justify-center gap-3 rounded-2xl border border-stone-200 bg-white px-6 py-16 text-stone-600">
      <Spinner className="h-6 w-6 text-accent-700" />
      <span>{label}</span>
    </div>
  );
}

/** Shown when a request failed. Always offers a way to try again. */
export function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-6 py-10 text-center">
      <p className="text-lg font-medium text-red-900">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-red-800">{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry} className="mt-5">
          Try again
        </Button>
      )}
    </div>
  );
}

/** Shown when there is nothing to list yet, or nothing matches the current filters. */
export function EmptyState({ title, message, action }) {
  return (
    <div className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center">
      <p className="text-lg font-medium text-stone-800">{title}</p>
      {message && <p className="mx-auto mt-2 max-w-md text-stone-600">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
