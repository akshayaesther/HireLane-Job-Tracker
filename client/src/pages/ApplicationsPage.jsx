import AppHeader from '../components/AppHeader.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { usePageTitle } from '../hooks/usePageTitle.js';

// Placeholder for Part 2. The table, form and Kanban board arrive in the next parts.
export default function ApplicationsPage() {
  usePageTitle('Applications');
  const { user } = useAuth();

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-semibold tracking-tight">Applications</h1>
        <div className="mt-6 rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center sm:p-12">
          <p className="text-lg font-medium text-stone-800">Welcome, {user?.name}.</p>
          <p className="mt-2 text-stone-600">
            You are logged in. Your applications will appear here once the table and Kanban board are built.
          </p>
        </div>
      </main>
    </>
  );
}
