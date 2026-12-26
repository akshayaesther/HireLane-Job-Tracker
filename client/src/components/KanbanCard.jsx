import { useDraggable } from '@dnd-kit/core';
import { Link } from 'react-router-dom';
import { STAGES } from '../constants/stages.js';
import { daysInCurrentStage, formatDays } from '../utils/dates.js';
import FollowUpDate from './FollowUpDate.jsx';
import Spinner from './Spinner.jsx';

function GripIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5" fill="currentColor" aria-hidden="true">
      <circle cx="7" cy="5" r="1.4" /><circle cx="13" cy="5" r="1.4" />
      <circle cx="7" cy="10" r="1.4" /><circle cx="13" cy="10" r="1.4" />
      <circle cx="7" cy="15" r="1.4" /><circle cx="13" cy="15" r="1.4" />
    </svg>
  );
}

/** What a card looks like. Shared by the real card and the copy that follows the pointer while dragging. */
export function CardFace({ application, pending = false, overlay = false, handle, onMove, shouldBlockClick }) {
  return (
    <div
      className={`rounded-xl border bg-white p-3 text-sm ${
        overlay ? 'border-accent-400 shadow-xl ring-2 ring-accent-200' : 'border-stone-200 shadow-sm'
      } ${pending ? 'opacity-70' : ''}`}
      aria-busy={pending || undefined}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          {overlay ? (
            <span className="block truncate font-semibold text-stone-900">{application.company}</span>
          ) : (
            <Link
              to={`/applications/${application.id}`}
              // A drag that just ended must not also count as a click on the link.
              onClick={(event) => {
                if (shouldBlockClick?.()) event.preventDefault();
              }}
              className="block truncate py-0.5 font-semibold text-stone-900 hover:text-accent-700 hover:underline"
            >
              {application.company}
            </Link>
          )}
          <p className="truncate text-stone-700">{application.role}</p>
        </div>
        {handle}
      </div>

      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        <div>
          <dt className="text-stone-500">Source</dt>
          <dd className="truncate text-stone-800">{application.source}</dd>
        </div>
        <div>
          <dt className="text-stone-500">In stage</dt>
          <dd className="text-stone-800">{formatDays(daysInCurrentStage(application))}</dd>
        </div>
        <div className="col-span-2">
          <dt className="text-stone-500">Follow-up</dt>
          <dd className="text-stone-800"><FollowUpDate application={application} /></dd>
        </div>
      </dl>

      {!overlay && (
        // Mouse/touch presses here must not start a drag, so the dropdown opens normally.
        <div
          className="mt-3"
          onMouseDown={(event) => event.stopPropagation()}
          onTouchStart={(event) => event.stopPropagation()}
        >
          <label className="sr-only" htmlFor={`stage-${application.id}`}>
            Move {application.company}, {application.role} to stage
          </label>
          <div className="relative">
            <select
              id={`stage-${application.id}`}
              value={application.stage}
              disabled={pending}
              onChange={(event) => onMove(application.id, event.target.value)}
              className="min-h-10 w-full rounded-lg border border-stone-300 bg-white px-2 text-sm text-stone-900 focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-200 disabled:cursor-wait disabled:bg-stone-50"
            >
              {STAGES.map((stage) => (
                <option key={stage} value={stage}>{stage}</option>
              ))}
            </select>
            {pending && (
              <span className="pointer-events-none absolute inset-y-0 right-8 flex items-center gap-1 text-xs text-stone-500" role="status">
                <Spinner className="h-3.5 w-3.5" /> Saving
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * A card you can drag.
 *  - Mouse and touch can start a drag from anywhere on the card (a small movement for the mouse,
 *    a short press for touch, so scrolling still works).
 *  - The grip button is the keyboard handle: focus it, press Space, use the arrow keys, press Space again.
 *  - While its request is running (`pending`), the card cannot be dragged or changed again.
 */
export default function KanbanCard({ application, pending, onMove, shouldBlockClick }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } = useDraggable({
    id: application.id,
    data: { application },
    disabled: pending,
  });

  const handle = (
    <button
      type="button"
      ref={setActivatorNodeRef}
      {...attributes}
      disabled={pending}
      aria-label={`Move ${application.company}, ${application.role}`}
      className="-mr-1 -mt-1 grid h-9 w-9 shrink-0 cursor-grab place-items-center rounded-md text-stone-400 hover:bg-stone-100 hover:text-stone-700 disabled:cursor-wait"
    >
      <GripIcon />
    </button>
  );

  return (
    <li
      ref={setNodeRef}
      {...listeners}
      className={`list-none [-webkit-touch-callout:none] ${isDragging ? 'opacity-30' : ''} ${pending ? '' : 'cursor-grab'}`}
    >
      <CardFace application={application} pending={pending} handle={handle} onMove={onMove} shouldBlockClick={shouldBlockClick} />
    </li>
  );
}
