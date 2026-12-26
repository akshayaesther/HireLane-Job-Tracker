import axios from 'axios';

export const TOKEN_KEY = 'hirelane_token';

const baseURL = import.meta.env.VITE_API_URL;
if (!baseURL) {
  // Fail loudly in the console: a missing .env is the most common first-run mistake.
  console.error('VITE_API_URL is not set. Copy client/.env.example to client/.env and restart the dev server.');
}

const client = axios.create({ baseURL, timeout: 15000 });

// 1) Attach the login token to every request, as:  Authorization: Bearer <token>
client.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// 2) If the server says our token is no good (expired, account deleted), tell the app to log out.
//    Login and register also answer 401/409 for ordinary reasons (wrong password), so they are skipped.
let onUnauthorized = null;
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

client.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error.config?.url ?? '';
    const isAuthForm = url.includes('/auth/login') || url.includes('/auth/register');
    if (error.response?.status === 401 && !isAuthForm && onUnauthorized) onUnauthorized();
    return Promise.reject(error);
  },
);

/**
 * Turns any failed request into something a screen can show:
 *   { message: "plain sentence", fieldErrors: { email: "..." }, kind: "network" | "timeout" | "server" | "client" }
 */
export function describeError(error) {
  if (error.code === 'ECONNABORTED') {
    return { kind: 'timeout', message: 'The server took too long to respond. Please try again.', fieldErrors: {} };
  }
  if (!error.response) {
    return {
      kind: 'network',
      message: "Can't reach the HireLane server. Make sure it is running (npm run dev in the project folder), then try again.",
      fieldErrors: {},
    };
  }
  const { status, data } = error.response;
  if (status >= 500) {
    return { kind: 'server', message: data?.message || 'Something went wrong on the server. Please try again.', fieldErrors: {} };
  }
  return {
    kind: 'client',
    status,
    message: data?.message || 'Something went wrong. Please try again.',
    fieldErrors: data?.errors ?? {},
  };
}

export default client;
