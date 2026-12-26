export default function Logo({ className = '' }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-accent-700" aria-hidden="true">
        <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" stroke="white" strokeWidth="3.2" strokeLinecap="round">
          <path d="M9 8v16M23 8v16M9 16h14" />
        </svg>
      </span>
      <span className="text-xl font-semibold tracking-tight text-stone-900">HireLane</span>
    </span>
  );
}
