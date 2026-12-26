const OPTIONS = [
  { value: 'kanban', label: 'Kanban' },
  { value: 'table', label: 'Table' },
];

/** Switches between the Kanban board and the table. */
export default function ViewToggle({ value, onChange }) {
  return (
    <div role="group" aria-label="Choose view" className="inline-flex rounded-lg border border-stone-300 bg-white p-0.5">
      {OPTIONS.map((option) => {
        const active = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(option.value)}
            className={`min-h-10 rounded-md px-4 text-sm font-medium transition-colors ${
              active ? 'bg-accent-700 text-white' : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
