import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute, PublicOnlyRoute } from './components/RouteGuards.jsx';
import ServerUnreachable from './components/ServerUnreachable.jsx';
import { FullScreenSpinner } from './components/Spinner.jsx';
import { useAuth } from './context/AuthContext.jsx';
import ApplicationDetailPage from './pages/ApplicationDetailPage.jsx';
import ApplicationsPage from './pages/ApplicationsPage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';

export default function App() {
  const { status } = useAuth();

  // While we check a saved login, show a spinner. Rendering the routes now would flash /login.
  if (status === 'loading') return <FullScreenSpinner label="Checking your login…" />;
  if (status === 'unreachable') return <ServerUnreachable />;

  return (
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/applications" element={<ApplicationsPage />} />
        <Route path="/applications/:id" element={<ApplicationDetailPage />} />
      </Route>

      {/* "/" and any unknown address: the guards decide between /applications and /login. */}
      <Route path="*" element={<Navigate to="/applications" replace />} />
    </Routes>
  );
}
