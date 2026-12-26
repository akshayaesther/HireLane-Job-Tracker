import { useState } from 'react';
import { formatDayKey } from '../utils/dates.js';

const base =
  'block min-h-11 w-full rounded-lg border bg-white px-3 py-2 text-base text-stone-900 shadow-sm placeholder:text-stone-400 focus:outline-none focus:ring-2';

/**
 * A labelled input, select or textarea with its error shown directly underneath.
 *   as="select"    pass <option>s as children
 *   as="textarea"  pass rows=...
 *   revealable     adds a Show/Hide button (for password fields)
 * Text is 16px so phones do not zoom in when a field is focused.
 */
export default function FormField({
  id,
  label,
  error,
  hint,
  as = 'input',
  revealable = false,
  type = 'text',
  className = '',
  children,
  ...fieldProps
}) {
  const [revealed, setRevealed] = useState(false);
  // The browser draws date pickers in its own language/order (for example 26-12-2026).
  // We also write the chosen date the HireLane way, "26 Dec 2026", under the field.
  const chosenDate = type === 'date' && as === 'input' ? formatDayKey(fieldProps.value) : '';
  const describedBy = error ? `${id}-error` : hint || chosenDate ? `${id}-hint` : undefined;
  const Element = as;

  const stateClasses = error
    ? 'border-red-500 focus:border-red-500 focus:ring-red-200'
    : 'border-stone-300 focus:border-accent-600 focus:ring-accent-200';

  const shared = {
    id,
    name: id,
    'aria-invalid': error ? 'true' : undefined,
    'aria-describedby': describedBy,
    className: `${base} ${stateClasses} ${revealable ? 'pr-16' : ''}`,
    ...fieldProps,
  };

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-stone-800">
        {label}
      </label>
      <div className="relative">
        {as === 'input' ? (
          <Element {...shared} type={revealable && revealed ? 'text' : type} />
        ) : (
          <Element {...shared}>{children}</Element>
        )}
        {revealable && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-pressed={revealed}
            className="absolute inset-y-0 right-0 rounded-r-lg px-3 text-sm font-medium text-accent-700 hover:text-accent-900"
          >
            {revealed ? 'Hide' : 'Show'}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-700">
          {error}
        </p>
      ) : hint || chosenDate ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-stone-500">
          {chosenDate && <span className="font-medium text-stone-700">{chosenDate}</span>}
          {chosenDate && hint && ' · '}
          {hint}
        </p>
      ) : null}
    </div>
  );
}
