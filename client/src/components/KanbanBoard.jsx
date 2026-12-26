import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { useMemo, useRef, useState } from 'react';
import { STAGES } from '../constants/stages.js';
import { groupByStage } from '../utils/applications.js';
import { CardFace } from './KanbanCard.jsx';
import KanbanColumn from './KanbanColumn.jsx';

// With the pointer, the column under the pointer wins. With the keyboard there is no pointer,
// so we fall back to whichever column the dragged card overlaps most.
function collisionDetection(args) {
  const underPointer = pointerWithin(args);
  return underPointer.length > 0 ? underPointer : rectIntersection(args);
}

// Keyboard dragging: Left/Right jump the card to the neighbouring column (instead of nudging it
// 25px at a time). Other keys do nothing; Space/Enter drop and Escape cancels (built in).
function columnKeyboardCoordinates(event, { context, currentCoordinates }) {
  if (event.code !== 'ArrowRight' && event.code !== 'ArrowLeft') return undefined;
  const { collisionRect, droppableContainers, droppableRects } = context;
  if (!collisionRect) return undefined;

  const columns = droppableContainers
    .getEnabled()
    .map((container) => ({ rect: droppableRects.get(container.id) }))
    .filter((column) => column.rect)
    .sort((a, b) => a.rect.left - b.rect.left);
  if (columns.length === 0) return undefined;

  event.preventDefault();
  const centre = collisionRect.left + collisionRect.width / 2;
  let current = columns.findIndex((c) => centre >= c.rect.left && centre <= c.rect.left + c.rect.width);
  if (current === -1) current = 0;
  const next = Math.min(columns.length - 1, Math.max(0, current + (event.code === 'ArrowRight' ? 1 : -1)));
  const target = columns[next].rect;

  return {
    x: target.left + (target.width - collisionRect.width) / 2,
    y: target.top + 8 > currentCoordinates.y ? target.top + 8 : currentCoordinates.y,
  };
}

/**
 * The Kanban board: one column per stage. Dropping a card on another column calls `onMove`
 * (the shared move logic). Dropping on its own column, or outside every column, does nothing.
 */
export default function KanbanBoard({ applications, pendingIds, onMove }) {
  const columns = useMemo(() => groupByStage(applications, STAGES), [applications]);
  const [activeId, setActiveId] = useState(null);
  const lastDragEnd = useRef(0);

  const sensors = useSensors(
    // Mouse: a drag starts after moving 6px, so a plain click still opens the card.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // Touch: press and hold for a moment before dragging, so swiping still scrolls the page and the board.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: columnKeyboardCoordinates }),
  );

  const byId = useMemo(() => new Map(applications.map((app) => [app.id, app])), [applications]);
  const label = (id) => {
    const app = byId.get(id);
    return app ? `${app.company}, ${app.role}` : 'application';
  };
  const activeApplication = activeId ? byId.get(activeId) : null;

  function finishDrag() {
    lastDragEnd.current = Date.now();
    setActiveId(null);
  }

  function handleDragEnd({ active, over }) {
    finishDrag();
    if (!over) return; // dropped outside every column: no request
    const application = byId.get(active.id);
    const toStage = over.data.current?.stage;
    if (!application || !toStage || toStage === application.stage) return; // same column: no request
    onMove(application.id, toStage);
  }

  const announcements = {
    onDragStart: ({ active }) => `Picked up ${label(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${label(active.id)} is over the ${over.data.current?.stage} column.` : `${label(active.id)} is not over a column.`,
    onDragEnd: ({ active, over }) =>
      over ? `Dropped ${label(active.id)} on ${over.data.current?.stage}.` : `Dropped ${label(active.id)} outside the columns. It was not moved.`,
    onDragCancel: ({ active }) => `Move cancelled. ${label(active.id)} was not moved.`,
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collisionDetection}
      onDragStart={({ active }) => setActiveId(active.id)}
      onDragEnd={handleDragEnd}
      onDragCancel={finishDrag}
      accessibility={{
        announcements,
        screenReaderInstructions: {
          draggable:
            'To move this application, press Space or Enter to pick it up, use the Left and Right arrow keys to choose a stage column, then press Space or Enter to drop it. Press Escape to cancel.',
        },
      }}
    >
      {/* The board scrolls sideways inside itself, so the page never does. `relative` keeps absolutely positioned bits (screen-reader labels, the "Saving" text) inside the scroll area instead of stretching the page. */}
      <div className="relative -mx-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6" tabIndex={-1}>
        <div className="flex w-max items-start gap-4">
          {STAGES.map((stage) => (
            <KanbanColumn
              key={stage}
              stage={stage}
              applications={columns[stage]}
              pendingIds={pendingIds}
              onMove={onMove}
              dragging={Boolean(activeId)}
              shouldBlockClick={() => Date.now() - lastDragEnd.current < 250}
            />
          ))}
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {activeApplication ? <CardFace application={activeApplication} overlay /> : null}
      </DragOverlay>
    </DndContext>
  );
}
