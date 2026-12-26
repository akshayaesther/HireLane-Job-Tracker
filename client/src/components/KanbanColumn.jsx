import { useDroppable } from '@dnd-kit/core';
import { STAGE_STYLES } from '../constants/stages.js';
import KanbanCard from './KanbanCard.jsx';

/** One stage. Always shown, even with no cards, so there is always somewhere to drop. */
export default function KanbanColumn({ stage, applications, pendingIds, onMove, shouldBlockClick, dragging }) {
  const { setNodeRef, isOver } = useDroppable({ id: `stage:${stage}`, data: { stage } });
  const headingId = `column-${stage.replace(/\s+/g, '-')}`;

  return (
    <section
      ref={setNodeRef}
      aria-labelledby={headingId}
      className={`flex w-72 shrink-0 flex-col rounded-2xl border p-3 transition-colors ${
        isOver ? 'border-accent-500 bg-accent-50' : 'border-stone-200 bg-stone-100/70'
      }`}
    >
      <header className="mb-3 flex items-center justify-between gap-2 px-1">
        <h2 id={headingId} className="flex items-center gap-2 text-sm font-semibold text-stone-800">
          <span className={`h-2.5 w-2.5 rounded-full ${STAGE_STYLES[stage].dot}`} aria-hidden="true" />
          {stage}
        </h2>
        <span
          className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-stone-700 ring-1 ring-inset ring-stone-300"
          aria-label={`${applications.length} ${applications.length === 1 ? 'application' : 'applications'}`}
        >
          {applications.length}
        </span>
      </header>

      <ul className="flex min-h-24 flex-1 flex-col gap-2.5">
        {applications.map((application) => (
          <KanbanCard
            key={application.id}
            application={application}
            pending={pendingIds.has(application.id)}
            onMove={onMove}
            shouldBlockClick={shouldBlockClick}
          />
        ))}
        {applications.length === 0 && (
          <li className="grid flex-1 place-items-center rounded-xl border border-dashed border-stone-300 px-3 py-6 text-center text-sm text-stone-500 list-none">
            {dragging ? 'Drop here' : 'No applications'}
          </li>
        )}
      </ul>
    </section>
  );
}
