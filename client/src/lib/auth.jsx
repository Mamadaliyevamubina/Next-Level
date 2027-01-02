import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { api } from './api.js';
import { forgetLogin, getToken, keepLogin, watchActivity, watchTabs } from './session.js';
import { applyAppearance } from './theme.js';
import { clearPapers } from './papers.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUserState] = useState(null);
  const [loading, setLoading] = useState(Boolean(getToken()));
  // True after the user pressed "Log out" (not when a session expires), so they land on the home page.
  const [signedOut, setSignedOut] = useState(false);
  const [notice, setNotice] = useState(''); // why the login ended, for the login page
  const [idleMinutes, setIdleMinutes] = useState(null);
  const userRef = useRef(null);
  userRef.current = user;

  // An older API may send a user without "settings" or "subjects"; fill them in so no page crashes on them.
  const setUser = useCallback((raw) => {
    const next = raw && { ...raw, settings: raw.settings || {}, subjects: raw.subjects || [] };
    setUserState(next);
    if (next) applyAppearance(next.settings);
  }, []);

  // This browser forgets the login. `why` is shown on the login page.
  const leave = useCallback((why = '', manual = false) => {
    setSignedOut(manual);
    setNotice(why);
    clearPapers();
    forgetLogin({ tellTabs: manual });
    setUserState(null);
  }, []);

  // "Log out": the server ends the login too, so a copy of the token is worth nothing afterwards.
  const logout = useCallback(() => {
    if (getToken()) api('/auth/logout', { method: 'POST', keepalive: true }).catch(() => {});
    leave('', true);
  }, [leave]);

  const refresh = useCallback(async () => {
    if (!getToken()) return;
    try {
      const d = await api('/auth/me');
      // Different subjects or a new approval status mean a different list of papers.
      const subjectsKey = (u) => (u?.subjects || []).map((s) => s.subject_id).join(',');
      if (subjectsKey(d.user) !== subjectsKey(userRef.current) || d.user.status !== userRef.current?.status) clearPapers();
      setUser(d.user);
      setIdleMinutes(d.session?.idle_minutes ?? null);
    } catch {
      // A failed refresh either logged the user out (401) or is a network blip; keep current state.
    }
  }, [setUser]);

  useEffect(() => {
    if (getToken()) refresh().finally(() => setLoading(false));
    const ended = (e) => leave(e.detail);
    window.addEventListener('nl-logout', ended);
    window.addEventListener('nl-refresh', refresh);
    // Every tab logs in and out together. Somebody else logging in reloads the page, so nothing of the first person stays.
    const stop = watchTabs({
      onLogout: () => { if (userRef.current) leave('You logged out in another tab.'); },
      onLogin: async () => {
        const before = userRef.current?.id;
        if (!before) return refresh();
        const d = await api('/auth/me').catch(() => null);
        if (d && d.user.id !== before) window.location.reload();
        return undefined;
      },
    });
    return () => {
      window.removeEventListener('nl-logout', ended);
      window.removeEventListener('nl-refresh', refresh);
      stop();
    };
  }, [leave, refresh]);

  const userId = user?.id;
  useEffect(() => {
    if (!userId || !idleMinutes) return undefined;
    return watchActivity(idleMinutes, {
      onIdle: () => { logout(); setSignedOut(false); setNotice('You were logged out because nobody used Next Level for a while.'); },
      stillHere: () => { api('/auth/me').catch(() => {}); },
    });
  }, [userId, idleMinutes, logout]);

  // Returns the next step ('pin', 'new_pin' or 'code') when the server needs one more thing before it logs somebody in.
  const signIn = async (mode, fields) => {
    const d = await api(`/auth/${mode}`, { method: 'POST', body: fields });
    if (d.next) return d.next;
    clearPapers();
    setSignedOut(false);
    setNotice('');
    keepLogin(d.token, d.user.id, d.session?.shared);
    setUser(d.user);
    setIdleMinutes(d.session?.idle_minutes ?? null);
    return null;
  };

  return (
    <AuthContext.Provider value={{ user, loading, signedOut, notice, signIn, logout, refresh, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);

// Roles: student, teacher, admin, super_admin. Admins and super admins can also do everything a teacher can.
export const isAdmin = (user) => user?.role === 'admin' || user?.role === 'super_admin';
export const isTeacher = (user) => user?.role === 'teacher' || isAdmin(user);
export const isStudent = (user) => user?.role === 'student';
// Grades 4 to 8: Computer Science only, and no pages where they meet other students. The server refuses those too.
export const isYoung = (user) => isStudent(user) && Boolean(user.grade) && user.grade < 9;
