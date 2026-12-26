import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { deleteApplication, getApplication } from '../api/applications.js';
import { describeError } from '../api/client.js';
import AppHeader from '../components/AppHeader.jsx';
import ApplicationFormModal from '../components/ApplicationFormModal.jsx';
import Button from '../components/Button.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import Notice from '../components/Notice.jsx';
import StageBadge from '../components/StageBadge.jsx';
import StageChanger from '../components/StageChanger.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/StateMessages.jsx';
import Timeline from '../components/Timeline.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { daysInCurrentStage, formatDate, formatDays } from '../utils/dates.js';

function Detail({ label, children }) {
  return (
    <div>
      <dt className="text-sm text-stone-500">{label}</dt>
      <dd className="mt-0.5 break-words text-stone-900">{children}</dd>
    </div>
  );
}

function Card({ title, children }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5">
      <h2 className="text-lg font-semibold tracking-tight text-stone-900">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [application, setApplication] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | ready | error | missing
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [notice, setNotice] = useState('');

  usePageTitle(application ? `${application.company}, ${application.role}` : 'Application');

  const load = useCallback(async () => {
    setStatus('loading');
    try {
      const { data } = await getApplication(id);
      setApplication(data.application);
      setStatus('ready');
    } catch (err) {
      const info = describeError(err);
      // 404 (not found) and 400 (a malformed id) both mean "there is no such application for you".
      if (info.status === 404 || info.status === 400) setStatus('missing');
      else {
        setError(info.message);
        setStatus('error');
      }
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function confirmDelete() {
    await deleteApplication(application.id);
    navigate('/applications', { replace: true });
  }

  let content;
  if (status === 'loading') {
    content = <LoadingState label="Loading application…" />;
  } else if (status === 'error') {
    content = <ErrorState title="Couldn't load this application" message={error} onRetry={load} />;
  } else if (status === 'missing') {
    content = (
      <EmptyState
        title="Application not found"
        message="It may have been deleted, or it isn't in your account."
        action={<Link to="/applications" className="font-medium text-accent-700 underline underline-offset-2">Back to applications</Link>}
      />
    );
  } else {
    content = (
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="break-words text-2xl font-semibold tracking-tight text-stone-900">{application.company}</h1>
            <p className="mt-1 text-lg text-stone-700">{application.role}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <StageBadge stage={application.stage} />
              <span className="text-sm text-stone-500">
                {formatDays(daysInCurrentStage(application)) === 'Today' ? 'Moved here today' : `In this stage for ${formatDays(daysInCurrentStage(application))}`}
              </span>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
            <Button variant="ghost" onClick={() => setDeleting(true)} className="text-red-700 hover:bg-red-50">Delete</Button>
          </div>
        </div>

        {notice && <Notice onDismiss={() => setNotice('')}>{notice}</Notice>}

        <div className="grid gap-5 lg:grid-cols-5">
          <div className="space-y-5 lg:col-span-3">
            <Card title="Details">
              <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
                <Detail label="Source">{application.source}</Detail>
                <Detail label="Location">{application.location || '—'}</Detail>
                <Detail label="Applied">{formatDate(application.appliedDate)}</Detail>
                <Detail label="Next follow-up">{formatDate(application.nextFollowUpDate)}</Detail>
                <Detail label="Job link">
                  {application.jobLink ? (
                    <a href={application.jobLink} target="_blank" rel="noopener noreferrer" className="text-accent-700 underline underline-offset-2 hover:text-accent-900">
                      Open the posting
                    </a>
                  ) : (
                    '—'
                  )}
                </Detail>
                <Detail label="Added">{formatDate(application.createdAt)}</Detail>
              </dl>
              {application.notes && (
                <div className="mt-5 border-t border-stone-100 pt-4">
                  <h3 className="text-sm text-stone-500">Notes</h3>
                  <p className="mt-1 whitespace-pre-wrap break-words text-stone-900">{application.notes}</p>
                </div>
              )}
            </Card>

            <Card title="Change stage">
              <StageChanger
                application={application}
                onChanged={(updated, from) => {
                  setApplication(updated);
                  setNotice(`Moved from ${from} to ${updated.stage}.`);
                }}
              />
            </Card>
          </div>

          <div className="lg:col-span-2">
            <Card title="Stage history">
              <Timeline stageHistory={application.stageHistory} />
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <Link to="/applications" className="mb-4 inline-flex min-h-10 items-center gap-1 text-sm font-medium text-accent-700 hover:text-accent-900">
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 5l-5 5 5 5" />
          </svg>
          All applications
        </Link>
        {content}
      </main>

      {editing && application && (
        <ApplicationFormModal
          application={application}
          onClose={() => setEditing(false)}
          onSaved={(updated) => {
            setApplication(updated);
            setEditing(false);
            setNotice('Changes saved.');
          }}
        />
      )}

      {deleting && application && (
        <ConfirmDialog
          title="Delete this application?"
          message={
            <p>
              <strong>{application.company}</strong> ({application.role}) and its stage history will be deleted. This can't be undone.
            </p>
          }
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(false)}
        />
      )}
    </>
  );
}
