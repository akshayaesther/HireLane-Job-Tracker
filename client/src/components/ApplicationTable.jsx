import { Link } from 'react-router-dom';
import { daysInCurrentStage, formatDate, formatDays, toDayKey, todayKey } from '../utils/dates.js';
import Button from './Button.jsx';
import StageBadge from './StageBadge.jsx';

const FINISHED_STAGES = ['Offer', 'Rejected', 'No response'];

function FollowUp({ application }) {
  if (!application.nextFollowUpDate) return <span className="text-stone-400">—</span>;
  const overdue = toDayKey(application.nextFollowUpDate) < todayKey() && !FINISHED_STAGES.includes(application.stage);
  return (
    <span className={overdue ? 'font-medium text-red-700' : undefined}>
      {formatDate(application.nextFollowUpDate)}
      {overdue && <span className="ml-1.5 text-xs font-medium uppercase tracking-wide">overdue</span>}
    </span>
  );
}

function RowActions({ application, onEdit, onDelete }) {
  return (
    <div className="flex gap-2">
      <Button variant="secondary" onClick={() => onEdit(application)} className="min-h-9 px-3 text-sm" aria-label={`Edit ${application.company}, ${application.role}`}>
        Edit
      </Button>
      <Button variant="ghost" onClick={() => onDelete(application)} className="min-h-9 px-3 text-sm text-red-700 hover:bg-red-50" aria-label={`Delete ${application.company}, ${application.role}`}>
        Delete
      </Button>
    </div>
  );
}

/**
 * A real table on wide screens. On phones the same rows become stacked cards, because a
 * 7-column table does not fit at 375px.
 */
export default function ApplicationTable({ applications, onEdit, onDelete }) {
  return (
    <>
      <div className="hidden overflow-x-auto rounded-2xl border border-stone-200 bg-white md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Your job applications</caption>
          <thead className="border-b border-stone-200 bg-stone-50 text-xs uppercase tracking-wide text-stone-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Company</th>
              <th scope="col" className="px-4 py-3 font-medium">Role</th>
              <th scope="col" className="px-4 py-3 font-medium">Stage</th>
              <th scope="col" className="px-4 py-3 font-medium">Source</th>
              <th scope="col" className="px-4 py-3 font-medium">Applied</th>
              <th scope="col" className="px-4 py-3 font-medium">Follow-up</th>
              <th scope="col" className="px-4 py-3 font-medium">In stage</th>
              <th scope="col" className="px-4 py-3 font-medium"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {applications.map((application) => (
              <tr key={application.id} className="hover:bg-stone-50">
                <td className="px-4 py-3">
                  <Link to={`/applications/${application.id}`} className="font-medium text-stone-900 hover:text-accent-700 hover:underline">
                    {application.company}
                  </Link>
                  {application.location && <div className="text-xs text-stone-500">{application.location}</div>}
                </td>
                <td className="px-4 py-3 text-stone-700">{application.role}</td>
                <td className="px-4 py-3"><StageBadge stage={application.stage} /></td>
                <td className="px-4 py-3 text-stone-700">{application.source}</td>
                <td className="whitespace-nowrap px-4 py-3 text-stone-700">{formatDate(application.appliedDate)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-stone-700"><FollowUp application={application} /></td>
                <td className="whitespace-nowrap px-4 py-3 text-stone-700">{formatDays(daysInCurrentStage(application))}</td>
                <td className="px-4 py-3"><RowActions application={application} onEdit={onEdit} onDelete={onDelete} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {applications.map((application) => (
          <li key={application.id} className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Link to={`/applications/${application.id}`} className="block truncate py-1 font-semibold text-stone-900 hover:text-accent-700">
                  {application.company}
                </Link>
                <p className="text-stone-700">{application.role}</p>
              </div>
              <StageBadge stage={application.stage} />
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <div>
                <dt className="text-stone-500">Source</dt>
                <dd className="text-stone-800">{application.source}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Applied</dt>
                <dd className="text-stone-800">{formatDate(application.appliedDate)}</dd>
              </div>
              <div>
                <dt className="text-stone-500">Follow-up</dt>
                <dd className="text-stone-800"><FollowUp application={application} /></dd>
              </div>
              <div>
                <dt className="text-stone-500">In stage</dt>
                <dd className="text-stone-800">{formatDays(daysInCurrentStage(application))}</dd>
              </div>
            </dl>
            <div className="mt-3 border-t border-stone-100 pt-3">
              <RowActions application={application} onEdit={onEdit} onDelete={onDelete} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
