import { useCallback, useEffect, useRef, useState } from 'react';
import { listApplications } from '../api/applications.js';
import { describeError } from '../api/client.js';

/**
 * Loads the logged-in user's applications and keeps them in state.
 * status: 'loading' | 'ready' | 'error'. The helpers update the list without another request.
 */
export function useApplications() {
  const [applications, setApplications] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState('');
  const latestRequest = useRef(0);

  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setStatus('loading');
    setError('');
    try {
      const { data } = await listApplications();
      if (requestId !== latestRequest.current) return; // a newer request replaced this one
      setApplications(data.applications);
      setStatus('ready');
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(describeError(err).message);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  /** Adds a new application at the top, or replaces an existing one with the same id. */
  const upsert = useCallback((application) => {
    setApplications((current) =>
      current.some((item) => item.id === application.id)
        ? current.map((item) => (item.id === application.id ? application : item))
        : [application, ...current],
    );
  }, []);

  const remove = useCallback((id) => {
    setApplications((current) => current.filter((item) => item.id !== id));
  }, []);

  return { applications, status, error, reload: load, upsert, remove, setApplications };
}
