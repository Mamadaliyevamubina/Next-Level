// The login kept in this browser. On a shared computer it lives in sessionStorage, so closing the browser forgets it;
// otherwise in localStorage. The server decides how long it is good for and ends it at logout.
const TOKEN = 'nl-token';
const OWNER = 'nl-last-user'; // whose unfinished answers are in this browser
const SHARED = 'nl-shared'; // set while (or after) somebody used it as a shared computer
const ACTIVE = 'nl-active'; // when somebody last touched any tab
export const LEADER_SEEN = 'nl-leader-seen'; // the pop-up with news was shown since this login
const BYE = 'nl-bye'; // written at logout, so that the other tabs log out too

export const getToken = () => sessionStorage.getItem(TOKEN) || localStorage.getItem(TOKEN);

// A new token for the login that is already here (after a password change).
export const replaceToken = (token) => (sessionStorage.getItem(TOKEN) ? sessionStorage : localStorage).setItem(TOKEN, token);

function removeDrafts() {
  for (const key of Object.keys(localStorage)) if (key.startsWith('nl-draft-')) localStorage.removeItem(key);
}
function removeTraces(userId) {
  removeDrafts();
  localStorage.removeItem(`nl-tests-v1-${userId}`);
  localStorage.removeItem(SHARED);
}

export function keepLogin(token, userId, shared) {
  // Nobody sees the unfinished answers of the person who used this browser before.
  const id = String(userId);
  const before = localStorage.getItem(OWNER);
  const sharedBy = localStorage.getItem(SHARED);
  if (sharedBy && sharedBy !== id) removeTraces(sharedBy);
  if (before && before !== id) removeDrafts();
  localStorage.setItem(OWNER, id);
  forgetToken();
  if (shared) localStorage.setItem(SHARED, id);
  (shared ? sessionStorage : localStorage).setItem(TOKEN, token);
}

function forgetToken() {
  sessionStorage.removeItem(LEADER_SEEN);
  sessionStorage.removeItem(TOKEN);
  localStorage.removeItem(TOKEN);
}

// Removes the login from this browser. After a shared-computer login the answers go too.
export function forgetLogin({ tellTabs = false } = {}) {
  const shared = sessionStorage.getItem(TOKEN) && localStorage.getItem(SHARED);
  if (shared) removeTraces(shared);
  forgetToken();
  if (tellTabs) localStorage.setItem(BYE, String(Date.now()));
}

// Calls onLogout when another tab logged out, and onLogin when another tab logged in.
export function watchTabs({ onLogout, onLogin }) {
  const listen = (e) => {
    if (e.key === BYE && e.newValue) onLogout();
    else if (e.key === TOKEN && !sessionStorage.getItem(TOKEN)) (e.newValue ? onLogin : onLogout)();
  };
  window.addEventListener('storage', listen);
  return () => window.removeEventListener('storage', listen);
}

// Logs out by itself when nobody has touched the site for `minutes`, and tells the server that somebody is still here
// while they read or write for a long time without sending anything.
export function watchActivity(minutes, { onIdle, stillHere }) {
  let active = Date.now();
  let shown = 0; // when the other tabs were last told
  let told = Date.now();
  const touch = () => {
    active = Date.now();
    if (active - shown < 20000) return;
    shown = active;
    localStorage.setItem(ACTIVE, String(active));
  };
  const look = () => {
    const now = Date.now();
    const last = Math.max(active, Number(localStorage.getItem(ACTIVE)) || 0);
    if (now - last > minutes * 60000) onIdle();
    else if (now - told > 5 * 60000 && now - last < 5 * 60000) { told = now; stillHere(); }
  };
  const back = () => { if (!document.hidden) look(); };
  const events = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
  events.forEach((name) => window.addEventListener(name, touch, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', back);
  const timer = setInterval(look, 30000);
  return () => {
    events.forEach((name) => window.removeEventListener(name, touch, { capture: true }));
    document.removeEventListener('visibilitychange', back);
    clearInterval(timer);
  };
}
