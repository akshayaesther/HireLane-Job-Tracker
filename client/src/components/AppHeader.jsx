import { useAuth } from '../context/AuthContext.jsx';
import Button from './Button.jsx';
import Logo from './Logo.jsx';

/** Top bar for every logged-in page. */
export default function AppHeader() {
  const { user, logout } = useAuth();

  return (
    <header className="border-b border-stone-200 bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <Logo />
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <span className="hidden truncate text-sm text-stone-600 sm:block" title={user?.email}>
            {user?.name}
          </span>
          <Button variant="secondary" onClick={logout} className="min-h-10 px-3 text-sm">
            Log out
          </Button>
        </div>
      </div>
    </header>
  );
}
