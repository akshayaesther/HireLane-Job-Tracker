import { useMemo, useState } from 'react';
import { deleteApplication } from '../api/applications.js';
import AppHeader from '../components/AppHeader.jsx';
import ApplicationFilters from '../components/ApplicationFilters.jsx';
import ApplicationFormModal from '../components/ApplicationFormModal.jsx';
import ApplicationTable from '../components/ApplicationTable.jsx';
import Button from '../components/Button.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import KanbanBoard from '../components/KanbanBoard.jsx';
import Notice from '../components/Notice.jsx';
import { EmptyState, ErrorState, LoadingState } from '../components/StateMessages.jsx';
import ToastStack from '../components/ToastStack.jsx';
import ViewToggle from '../components/ViewToggle.jsx';
import { useApplications } from '../hooks/useApplications.js';
import { usePageTitle } from '../hooks/usePageTitle.js';
import { useStageMoves } from '../hooks/useStageMoves.js';
import { filterApplications, sortApplications } from '../utils/applications.js';

const VIEW_KEY = 'hirelane_view';
const NO_FILTERS = { search: '', stage: '', source: '', sort: 'updated' };

export default function ApplicationsPage() {
  usePageTitle('Applications');
  const { applications, status, error, reload, upsert, remove, setApplications } = useApplications();
  const { moveCard, pendingIds, toasts, dismissToast } = useStageMoves({ applications, setApplications, upsert });

  const [view, setView] = useState(() => (localStorage.getItem(VIEW_KEY) === 'table' ? 'table' : 'kanban'));
  const [filters, setFilters] = useState(NO_FILTERS);
  const [formFor, setFormFor] = useState(null); // null = closed, 'new' = add, or an application = edit
  const [deleting, setDeleting] = useState(null);
  const [notice, setNotice] = useState('');

  const visible = useMemo(
    () => sortApplications(filterApplications(applications, filters), filters.sort),
    [applications, filters],
  );

  function chooseView(next) {
    setView(next);
    localStorage.setItem(VIEW_KEY, next);
  }

  function handleSaved(application) {
    const wasNew = formFor === 'new';
    upsert(application);
    setFormFor(null);
    setNotice(wasNew ? `Added ${application.company} (${application.role}).` : `Saved changes to ${application.company} (${application.role}).`);
  }

  async function confirmDelete() {
    await deleteApplication(deleting.id);
    remove(deleting.id);
    setNotice(`Deleted ${deleting.company} (${deleting.role}).`);
    setDeleting(null);
  }

  const addButton = (
    <Button onClick={() => setFormFor('new')}>
      <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
        <path d="M10 4v12M4 10h12" />
      </svg>
      Add application
    </Button>
  );

  let content;
  if (status === 'loading') {
    content = <LoadingState />;
  } else if (status === 'error') {
    content = <ErrorState title="Couldn't load your applications" message={error} onRetry={reload} />;
  } else if (applications.length === 0) {
    content = (
      <EmptyState
        title="No applications yet"
        message="Add the first job you're interested in or have applied to. You can also add older applications with their real dates."
        action={addButton}
      />
    );
  } else {
    content = (
      <div className="space-y-4">
        <ApplicationFilters
          filters={filters}
          onChange={(change) => setFilters((current) => ({ ...current, ...change }))}
          onClear={() => setFilters((current) => ({ ...NO_FILTERS, sort: current.sort }))}
          shown={visible.length}
          total={applications.length}
          showSort={view === 'table'}
        />
        {view === 'kanban' ? (
          <KanbanBoard applications={visible} pendingIds={pendingIds} onMove={moveCard} />
        ) : visible.length === 0 ? (
          <EmptyState
            title="No applications match"
            message="Try a different search, or clear the filters."
            action={<Button variant="secondary" onClick={() => setFilters((current) => ({ ...NO_FILTERS, sort: current.sort }))}>Clear filters</Button>}
          />
        ) : (
          <ApplicationTable applications={visible} onEdit={setFormFor} onDelete={setDeleting} />
        )}
      </div>
    );
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Applications</h1>
          <div className="flex flex-wrap items-center gap-3">
            <ViewToggle value={view} onChange={chooseView} />
            {status === 'ready' && applications.length > 0 && addButton}
          </div>
        </div>

        {notice && (
          <div className="mt-4">
            <Notice onDismiss={() => setNotice('')}>{notice}</Notice>
          </div>
        )}

        <div className="mt-5">{content}</div>
      </main>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />

      {formFor && (
        <ApplicationFormModal
          application={formFor === 'new' ? null : formFor}
          onClose={() => setFormFor(null)}
          onSaved={handleSaved}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title="Delete this application?"
          message={
            <p>
              <strong>{deleting.company}</strong> ({deleting.role}) and its stage history will be deleted. This can't be undone.
            </p>
          }
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
}
