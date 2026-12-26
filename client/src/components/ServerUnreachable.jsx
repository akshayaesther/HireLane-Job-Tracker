import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import Alert from './Alert.jsx';
import Button from './Button.jsx';
import Logo from './Logo.jsx';

/**
 * Shown when we have a saved login but the server does not answer on refresh.
 * We do NOT log the user out here: the server might just be switched off.
 */
export default function ServerUnreachable() {
  const { retry, logout } = useAuth();
  const [retrying, setRetrying] = useState(false);

  async function handleRetry() {
    setRetrying(true);
    await retry();
    setRetrying(false);
  }

  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-16 sm:justify-center">
      <div className="w-full max-w-md text-center">
        <Logo />
        <Alert className="mt-8 text-left">
          <p className="font-medium">Can't reach the HireLane server.</p>
          <p className="mt-1">
            Your login is still saved. Start the server (npm run dev in the project folder), then try again.
          </p>
        </Alert>
        <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-center">
          <Button onClick={handleRetry} loading={retrying}>
            Try again
          </Button>
          <Button variant="ghost" onClick={logout}>
            Log out
          </Button>
        </div>
      </div>
    </main>
  );
}
