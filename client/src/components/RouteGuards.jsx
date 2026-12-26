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
  if (status === 'authenticated') return <Navigate to="/applications" replace />;
  return <Outlet />;
}
