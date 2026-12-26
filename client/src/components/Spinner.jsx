export default function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" className="opacity-25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Full-screen loading state, used while we check a saved login. */
export function FullScreenSpinner({ label = 'Loading…' }) {
  return (
    <div className="grid min-h-screen place-items-center" role="status" aria-live="polite">
      <div className="flex items-center gap-3 text-stone-600">
        <Spinner className="h-6 w-6 text-accent-700" />
        <span>{label}</span>
      </div>
    </div>
  );
}
