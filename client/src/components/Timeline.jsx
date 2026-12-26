import { STAGE_STYLES } from '../constants/stages.js';
import { daysBetween, formatDate, formatDays, toDayKey, todayKey } from '../utils/dates.js';
import StageBadge from './StageBadge.jsx';

/**
 * The stage history, oldest first. Each row shows when the application moved into that stage and
 * how long it stayed there (until the next change, or until today for the current stage).
 */
export default function Timeline({ stageHistory }) {
  if (!stageHistory?.length) {
    return <p className="text-stone-600">No stage history yet.</p>;
  }

  return (
    <ol className="relative">
      {stageHistory.map((entry, index) => {
        const isLast = index === stageHistory.length - 1;
        const endKey = isLast ? todayKey() : toDayKey(stageHistory[index + 1].changedAt);
        const stayed = Math.max(0, daysBetween(toDayKey(entry.changedAt), endKey));

        return (
          <li key={`${entry.stage}-${entry.changedAt}-${index}`} className="relative flex gap-4 pb-6 last:pb-0">
            {/* the vertical line between dots */}
            {!isLast && <span className="absolute left-[7px] top-5 h-full w-px bg-stone-300" aria-hidden="true" />}
            <span
              className={`relative mt-1.5 h-4 w-4 shrink-0 rounded-full border-2 border-white ${STAGE_STYLES[entry.stage]?.dot ?? 'bg-stone-400'}`}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <StageBadge stage={entry.stage} />
                {isLast && <span className="text-xs font-medium uppercase tracking-wide text-accent-700">Current</span>}
              </div>
              <p className="mt-1 text-stone-800">{formatDate(entry.changedAt)}</p>
              <p className="text-sm text-stone-500">
                {isLast ? `In this stage for ${formatDays(stayed).toLowerCase()}` : `Stayed ${formatDays(stayed).toLowerCase()}`}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
