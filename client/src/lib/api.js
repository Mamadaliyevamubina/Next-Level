import { getToken } from './session.js';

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

// ConfirmPassword.jsx sets this: it asks for the password and answers true once it was right.
let askPassword = null;
export function onConfirmNeeded(ask) {
  askPassword = ask;
  return () => { askPassword = null; };
}

class ApiError extends Error {
  constructor(message, status, field) {
    super(message);
    this.status = status;
    this.field = field; // the form field the API refused, when it says so
  }
}

// Small fetch wrapper: adds the login token, sends JSON, and turns errors into ApiError.
export async function api(path, { method = 'GET', body, keepalive = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, { method, headers, keepalive, cache: 'no-store', referrerPolicy: 'no-referrer', body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(SERVER_DOWN, 0);
  }
  const data = await res.json().catch(() => null);
  // No JSON from a failed request means the backend never answered (the dev proxy reports that as 500/502/504).
  if (data === null && !res.ok) throw new ApiError(res.status >= 500 ? SERVER_DOWN : `Something went wrong (error ${res.status}). Try again.`, res.status);
  if (!res.ok) {
    // The server wants the password again before this action. Asked once, then the same request is sent again.
    if (res.status === 403 && data.code === 'confirm' && askPassword) {
      if (await askPassword()) return api(path, { method, body });
      throw new ApiError('Nothing was changed: the password is needed for this.', 403);
    }
    // A 401 means the session is gone (unless a newer login has taken its place meanwhile); a "pending" 403 means a teacher has not approved (or re-approved) the account.
    if (res.status === 401 && token && token === getToken()) window.dispatchEvent(new CustomEvent('nl-logout', { detail: data.error }));
    if (res.status === 403 && data.code === 'pending') window.dispatchEvent(new Event('nl-refresh'));
    throw new ApiError(PLAIN[data.error] || data.error || `Something went wrong (error ${res.status}). Try again.`, res.status, data.field);
  }
  return data ?? {};
}

// Pictures travel as they are, not as JSON: the pages of a teacher's own exam file.
async function pictureRequest(path, options) {
  let res;
  try {
    res = await fetch(`${API_URL}/api${path}`, { cache: 'no-store', referrerPolicy: 'no-referrer', ...options, headers: { Authorization: `Bearer ${getToken()}`, ...options?.headers } });
  } catch {
    throw new ApiError(SERVER_DOWN, 0);
  }
  if (!res.ok) throw new ApiError((await res.json().catch(() => null))?.error || `Something went wrong (error ${res.status}). Try again.`, res.status);
  return res;
}
export const picture = async (path) => (await pictureRequest(path)).blob();
export const sendPicture = (path, blob) => pictureRequest(path, { method: 'PUT', body: blob, headers: { 'Content-Type': blob.type } });
