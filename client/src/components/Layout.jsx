import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { isAdmin, isStudent, isTeacher, useAuth } from '../auth.jsx';
import { effectiveTheme } from '../theme.js';
import { usePapers } from '../papers.js';
import { classPath, useMyClasses } from './myClasses.js';
import { groupPapers, lineOf, rememberSubject, lastSubject, shortSubject } from './subjects.js';
import Logo from './Logo.jsx';
import Icon from './Icon.jsx';

export const initials = (name) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');

// Course names for the header and footer, from the student's subject.
// Students with several subjects see their level instead of one subject.
function courseInfo(course, user) {
  if (user?.subjects?.length > 1) {
    return user.level === 'igcse'
      ? { short: `IGCSE · ${user.subjects.length} subjects`, full: 'Cambridge IGCSE' }
      : { short: `A Level · ${user.subjects.length} subjects`, full: 'Cambridge International AS & A Level' };
  }
  if (/9609|Business/.test(course)) return { short: 'A Level · Business', full: 'Cambridge International AS & A Level Business 9609' };
  if (/9700|Biology/.test(course)) return { short: 'A Level · Biology', full: 'Cambridge International AS & A Level Biology 9700' };
  if (/9701/.test(course)) return { short: 'A Level · Chemistry', full: 'Cambridge International AS & A Level Chemistry 9701' };
  if (/0620|Chemistry/.test(course)) return { short: 'IGCSE · Chemistry', full: 'Cambridge IGCSE Chemistry 0620' };
  if (/0478|IGCSE/.test(course)) return { short: 'IGCSE · Computer Science', full: 'Cambridge IGCSE Computer Science 0478' };
  if (/9618|Computer Science/.test(course)) return { short: 'A Level · Computer Science', full: 'Cambridge International AS & A Level Computer Science 9618' };
  // Teachers and admins without one subject.
  return { short: 'Dombit International School', full: 'Cambridge IGCSE and AS & A Level practice' };
}

const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

// The pages in the top bar, also searched by "Find".
function menuPages(user) {
  if (isStudent(user)) {
    return [
      { to: '/', icon: 'target', label: 'Practise', end: true, also: /^\/(paper|question|practise)/ },
      { to: '/revise', icon: 'book', label: 'Revise', also: /^\/(notes|flashcards)/ },
      { to: '/past-papers', icon: 'layers', label: 'Past papers' },
      { to: '/assignments', icon: 'list', label: 'Assignments', badge: 'assignments' },
      { to: '/progress', icon: 'home', label: 'My progress' },
      { to: '/competition', icon: 'school', label: 'Competition', badge: 'place' },
      { to: '/bookmarks', icon: 'star', label: 'Saved' },
    ];
  }
  return [
    { to: '/classes', icon: 'school', label: 'My classes', end: true },
    { to: '/teacher', icon: 'users', label: 'Students', end: true, also: /^\/teacher\/student\// },
    { to: '/teacher/assignments', icon: 'list', label: 'Assignments' },
    { to: '/teacher/feedback', icon: 'eye', label: 'AI feedback', badge: 'feedback' },
    { to: '/practice', icon: 'layers', label: 'Question bank', also: /^\/(paper|question)/ },
    { to: '/past-papers', icon: 'layers', label: 'Past papers' },
    { to: '/revise', icon: 'book', label: 'Revise', also: /^\/(notes|flashcards)/ },
    { to: '/competition', icon: 'target', label: 'Competition' },
    ...(isAdmin(user) ? [{ to: '/admin', icon: 'shield', label: 'Admin' }] : []),
  ];
}

// "Find": pages, papers and chapters whose name contains every word typed.
function searchMenu(q, pages, papers) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hit = (text) => words.every((w) => text.toLowerCase().includes(w));
  const out = [];
  for (const p of pages) if (hit(p.label)) out.push({ key: `page${p.to}`, to: p.to, icon: p.icon, title: p.label, sub: 'Page' });
  for (const p of papers || []) {
    const name = `${p.subject_name || ''} ${p.label} ${p.title}`;
    if (hit(name)) out.push({ key: `paper${p.number}`, to: `/paper/${p.number}`, icon: 'book', title: `${p.label} · ${p.title}`, sub: p.subject_name || 'Paper' });
    for (const c of p.chapters || []) {
      if (hit(`${c.name} ${p.label} ${p.subject_name || ''}`)) {
        out.push({ key: `ch${p.number}-${c.number}`, to: `/paper/${p.number}?chapter=${c.number}`, icon: 'layers', title: c.name, sub: `${p.label} · chapter ${c.number}` });
      }
    }
  }
  return out.slice(0, 12);
}

function QuickFind({ pages, papers, inputRef }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const results = searchMenu(q, pages, papers);
  useEffect(() => setSel(0), [q]);
  const go = (r) => { if (!r) return; navigate(r.to); setQ(''); inputRef.current?.blur(); };
  const onKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSel((i) => Math.min(i + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); go(results[sel]); }
    else if (e.key === 'Escape') { if (q) { e.stopPropagation(); setQ(''); } else inputRef.current?.blur(); }
  };
  return (
    <div className="quick-find">
      <label className="quick-find-box">
        <Icon name="search" size={16} />
        <span className="visually-hidden">Find a page, paper or chapter</span>
        <input ref={inputRef} type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey}
          placeholder="Find a paper or chapter" autoComplete="off" role="combobox" aria-expanded={results.length > 0}
          aria-controls="quick-find-list" aria-activedescendant={results[sel] ? `qf-${results[sel].key}` : undefined} />
        <kbd aria-hidden="true">/</kbd>
      </label>
      {q.trim() && (
        <ul className="quick-find-list plain" id="quick-find-list" role="listbox" aria-label="Results">
          {results.length === 0 && <li className="muted small qf-none">Nothing matches “{q.trim()}”.</li>}
          {results.map((r, i) => (
            <li key={r.key} id={`qf-${r.key}`} role="option" aria-selected={i === sel}
              className={i === sel ? 'on' : ''} onMouseEnter={() => setSel(i)} onMouseDown={(e) => { e.preventDefault(); go(r); }}>
              <Icon name={r.icon} size={16} />
              <span><b>{r.title}</b><small>{r.sub}</small></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// Left side for teachers: the classes they teach.
function TeacherRail() {
  const { pathname, search } = useLocation();
  const { classes, reload } = useMyClasses();
  useEffect(() => {
    window.addEventListener('nl-classes', reload);
    return () => window.removeEventListener('nl-classes', reload);
  }, [reload]);
  const open = pathname === '/classes/view' ? new URLSearchParams(search).get('name') : pathname === '/' ? classes?.[0]?.name : null;
  return (
    <nav className="sk-list" aria-label="My classes">
      {classes?.map((c) => {
        const on = open !== null && open !== undefined && c.name.toLowerCase() === open.toLowerCase();
        return <Link key={c.name} to={classPath(c.name)} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>{c.name || 'No class'}</Link>;
      })}
      <Link to="/classes" className="sk-add">Add class</Link>
    </nav>
  );
}

// Left side for students: their subjects.
function StudentRail({ papers }) {
  const { pathname, search } = useLocation();
  const paper = Number((pathname.match(/^\/paper\/(\d+)/) || [])[1]);
  const open = (pathname === '/' && new URLSearchParams(search).get('subject'))
    || papers?.find((p) => p.number === paper)?.subject_name
    || (pathname === '/' || /^\/(paper|question)\//.test(pathname) ? lastSubject() || papers?.[0]?.subject_name : null);
  useEffect(() => { if (open) rememberSubject(open); }, [open]);
  return (
    <nav className="sk-list" aria-label="My subjects">
      {groupPapers(papers).map((g) => (
        <Link key={g.name} to={`/?subject=${encodeURIComponent(g.name)}`} className={`line-${lineOf(g.name)}${g.name === open ? ' on' : ''}`}
          aria-current={g.name === open ? 'page' : undefined}>
          <span className="sk-dot" aria-hidden="true" />{shortSubject(g.name)}
        </Link>
      ))}
    </nav>
  );
}

const typing = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

// Numbers on the menu: open assignments and the student's place in this week's competition,
// or for teachers the AI feedback they have not read yet.
function useBadges(user, pathname) {
  const [badges, setBadges] = useState({});
  const lastBoard = useRef(0);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const again = () => setTick((t) => t + 1);
    window.addEventListener('nl-feedback', again);
    return () => window.removeEventListener('nl-feedback', again);
  }, []);
  useEffect(() => {
    if (!isTeacher(user) || user.status !== 'approved') return undefined;
    let live = true;
    api('/teacher/feedback?unseen=1&limit=1')
      .then((d) => live && setBadges((b) => ({ ...b, feedback: d.unseen || null })))
      .catch(() => {});
    return () => { live = false; };
  }, [user, pathname, tick]);
  useEffect(() => {
    if (!isStudent(user) || user.status !== 'approved') return;
    let live = true;
    api('/assignments')
      .then((d) => live && setBadges((b) => ({ ...b, assignments: d.assignments.filter((a) => !a.submitted_at).length || null })))
      .catch(() => {});
    if (Date.now() - lastBoard.current > 60000) {
      lastBoard.current = Date.now();
      api('/leaderboard?period=week')
        .then((d) => live && setBadges((b) => ({ ...b, place: d.me && d.me.solved > 0 ? d.me.place : null })))
        .catch(() => {});
    }
    return () => { live = false; };
  }, [user, pathname]);
  return badges;
}

export default function Layout({ limited = false }) {
  const { user, setUser, logout } = useAuth();
  const { pathname, search } = useLocation();
  const approved = user.status === 'approved';
  const papers = usePapers(`${user.id}:${user.status}:${user.subject_name}`, approved);
  const badges = useBadges(user, pathname);
  const findRef = useRef(null);
  const profile = useRef(null);
  useEffect(() => { if (profile.current) profile.current.open = false; }, [pathname, search]);
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && profile.current?.open) profile.current.open = false;
      if (typing(e.target)) return;
      const find = ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') || (!e.ctrlKey && !e.metaKey && !e.altKey && e.key === '/');
      if (find) { e.preventDefault(); findRef.current?.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const toggleTheme = async () => {
    const next = effectiveTheme(user.settings.theme) === 'dark' ? 'light' : 'dark';
    setUser({ ...user, settings: { ...user.settings, theme: next } });
    const d = await api('/account/settings', { method: 'PATCH', body: { settings: { theme: next } } });
    setUser(d.user);
  };

  const dark = effectiveTheme(user.settings.theme) === 'dark';
  const pages = limited ? [] : menuPages(user);
  const badgeFor = (p) => {
    if (p.badge === 'place') return badges.place ? ordinal(badges.place) : null;
    return p.badge ? badges[p.badge] || null : null;
  };

  return (
    <div className={`sk${limited ? ' limited' : ''}`}>
      <aside className="sk-rail">
        <Link to="/" className="sk-logo" title="Next Level"><Logo sub={courseInfo(user.subject_name || '', user).short} /></Link>
        {!limited && (isTeacher(user) ? <TeacherRail /> : <StudentRail papers={papers} />)}
      </aside>
      <div className="sk-body">
        <header className="sk-top">
          <nav className="sk-nav" aria-label="Main">
            {pages.map((p) => {
              const b = badgeFor(p);
              return (
                <NavLink key={p.to} to={p.to} end={p.end} className={({ isActive }) => (isActive || p.also?.test(pathname) ? 'on' : '')}>
                  {p.label}{b && <span className="side-badge warn">{b}</span>}
                </NavLink>
              );
            })}
          </nav>
          {!limited && <QuickFind pages={pages} papers={papers} inputRef={findRef} />}
          <Link to="/account" className="icon-btn" aria-label="Settings" title="Settings"><Icon name="settings" /></Link>
          <details className="sk-profile" ref={profile}>
            <summary aria-label="Your profile" title={user.name}><span className="avatar sm">{initials(user.name)}</span></summary>
            <div className="sk-menu">
              <p><b>{user.name}</b><small className="muted">@{user.username} · {roleLabel(user)}</small></p>
              <Link to="/account"><Icon name="settings" size={16} /> Account and settings</Link>
              <button type="button" onClick={toggleTheme}><Icon name={dark ? 'sun' : 'moon'} size={16} /> {dark ? 'Light mode' : 'Dark mode'}</button>
              <button type="button" onClick={() => logout(true)}><Icon name="logout" size={16} /> Log out</button>
            </div>
          </details>
        </header>
        <main className="page">
          <Outlet />
        </main>
        <footer className="foot muted small">
          Next Level · Dombit International School · {courseInfo(user.subject_name || '', user).full}
        </footer>
      </div>
    </div>
  );
}

export function roleLabel(user) {
  if (user.role === 'super_admin') return 'Super admin';
  if (user.role === 'admin') return 'Administrator';
  if (user.role === 'teacher') return 'Teacher';
  return user.class_name ? `Student · ${user.class_name}` : 'Student';
}
