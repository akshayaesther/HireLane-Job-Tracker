import { formatDate, toDayKey, todayKey } from '../utils/dates.js';

const FINISHED_STAGES = ['Offer', 'Rejected', 'No response'];

/** The follow-up date, in red with "overdue" if it has passed and the application is still open. */
export default function FollowUpDate({ application }) {
  if (!application.nextFollowUpDate) return <span className="text-stone-400">—</span>;
  const overdue = toDayKey(application.nextFollowUpDate) < todayKey() && !FINISHED_STAGES.includes(application.stage);
  return (
    <span className={overdue ? 'font-medium text-red-700' : undefined}>
      {formatDate(application.nextFollowUpDate)}
      {overdue && <span className="ml-1.5 text-xs font-medium uppercase tracking-wide">overdue</span>}
    </span>
  );
}
