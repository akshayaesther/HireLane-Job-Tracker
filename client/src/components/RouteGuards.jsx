import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

/** Pages that need a login. Logged-out visitors are sent to /login. */
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();
  if (status !== 'authenticated') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}

/** Login and register. Already logged in? Go straight to the app instead. */
export function PublicOnlyRoute() {
  const { status } = useAuth();
  const location = useLocation();
  if (status === 'authenticated') {
    // If we were sent here from a page (for example after the session expired), go back to it.
    const from = location.state?.from;
    const backTo = typeof from === 'string' && from.startsWith('/applications') ? from : '/applications';
    return <Navigate to={backTo} replace />;
  }
  return <Outlet />;
}
