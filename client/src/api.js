const TOKEN_KEY = 'nl-token';

// Where the backend lives. Empty means the same origin (the Vite dev proxy, or /api forwarded by the host).
// Set VITE_API_URL at build time, e.g. https://api.example.org, when the API is on another domain.
const API_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

// Developers get the fix; students get plain English and one thing to try.
const SERVER_DOWN = import.meta.env.DEV
  ? 'Cannot reach the server. Start the backend: run "npm run dev" in the next-level-backend folder.'
  : 'Next Level cannot be reached right now. Check the internet connection, then try again.';

// The API's bare messages for these cases read like faults of the student; say what happened instead.
const PLAIN = {
  'Not found.': 'This part of Next Level is not available yet. Try again later, or ask your teacher.',
  'Something went wrong on the server.': 'Something went wrong on our side. Wait a moment, then try again.',
};

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => (token ? localStorage.setItem(TOKEN_KEY, token) : localStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(message, status, field) {
    super(message);
    this.status = status;
    this.field = field; // the form field the API refused, when it says so
  }
}

// Small fetch wrapper: adds the login token, sends JSON, and turns errors into ApiError.
export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(SERVER_DOWN, 0);
  }
  const data = await res.json().catch(() => null);
  // No JSON from a failed request means the backend never answered (the dev proxy reports that as 500/502/504).
  if (data === null && !res.ok) throw new ApiError(res.status >= 500 ? SERVER_DOWN : `Something went wrong (error ${res.status}). Try again.`, res.status);
  if (!res.ok) {
    // A 401 means the session is gone; a "pending" 403 means a teacher has not approved (or re-approved) the account.
    if (res.status === 401 && token) window.dispatchEvent(new Event('nl-logout'));
    if (res.status === 403 && data.code === 'pending') window.dispatchEvent(new Event('nl-refresh'));
    throw new ApiError(PLAIN[data.error] || data.error || `Something went wrong (error ${res.status}). Try again.`, res.status, data.field);
  }
  return data ?? {};
}
