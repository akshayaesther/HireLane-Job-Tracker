import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import client, { TOKEN_KEY, setUnauthorizedHandler } from '../api/client.js';

// status is one of:
//   'loading'          we have a saved token and are asking the server who it belongs to
//   'authenticated'    logged in; `user` is set
//   'unauthenticated'  logged out
//   'unreachable'      we have a token but the server did not answer (so we can't tell yet)
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // True when the server rejected our token (it expired, or the account is gone), as opposed to
  // the user logging out. The login page uses it to explain why they were sent back there.
  const [sessionExpired, setSessionExpired] = useState(false);

  // Decided synchronously on the very first render. With a saved token we start in 'loading',
  // so a refresh shows a spinner and never flashes the login page.
  const [status, setStatus] = useState(() =>
    localStorage.getItem(TOKEN_KEY) ? 'loading' : 'unauthenticated',
  );

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    setStatus('unauthenticated');
  }, []);

  const expireSession = useCallback(() => {
    clearSession();
    setSessionExpired(true);
  }, [clearSession]);

  const logout = useCallback(() => {
    clearSession();
    setSessionExpired(false);
  }, [clearSession]);

  const startSession = useCallback((token, nextUser) => {
    localStorage.setItem(TOKEN_KEY, token);
    setUser(nextUser);
    setSessionExpired(false);
    setStatus('authenticated');
  }, []);

  // On first load (and on "Try again"): if there is a saved token, check it.
  const restoreSession = useCallback(async () => {
    if (!localStorage.getItem(TOKEN_KEY)) {
      setStatus('unauthenticated');
      return;
    }
    setStatus('loading');
    try {
      const { data } = await client.get('/auth/me');
      setUser(data.user);
      setStatus('authenticated');
    } catch (error) {
      // 401 -> the token is bad, the interceptor already logged us out.
      // No answer at all -> keep the token, we might just have the server turned off.
      if (error.response) clearSession();
      else setStatus('unreachable');
    }
  }, [clearSession]);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  // A 401 from any later request means the token expired: log out everywhere in the app.
  useEffect(() => {
    setUnauthorizedHandler(expireSession);
    return () => setUnauthorizedHandler(null);
  }, [expireSession]);

  // Logging out in one browser tab logs out the others too.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key === TOKEN_KEY && !event.newValue) {
        setUser(null);
        setStatus('unauthenticated');
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const login = useCallback(
    async (email, password) => {
      const { data } = await client.post('/auth/login', { email, password });
      startSession(data.token, data.user);
    },
    [startSession],
  );

  const register = useCallback(
    async (name, email, password) => {
      const { data } = await client.post('/auth/register', { name, email, password });
      startSession(data.token, data.user);
    },
    [startSession],
  );

  const value = useMemo(
    () => ({ user, status, sessionExpired, login, register, logout, retry: restoreSession }),
    [user, status, sessionExpired, login, register, logout, restoreSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
