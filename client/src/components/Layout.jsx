import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { homeworkToDo, waitsForHomework } from '../lib/homework.js';
import HomeworkFirst from './HomeworkFirst.jsx';
import { api } from '../lib/api.js';
import { isAdmin, isStudent, isTeacher, isYoung, useAuth } from '../lib/auth.jsx';
import { effectiveTheme } from '../lib/theme.js';
import { usePapers } from '../lib/papers.js';
import { rememberSubject } from '../lib/subjects.js';
import Logo from './Logo.jsx';
import Icon from './Icon.jsx';
import WeekResult from './WeekResult.jsx';
import { RatingButton } from './Standing.jsx';
import TeacherNews from './TeacherNews.jsx';
import ChatAlerts from './ChatAlerts.jsx';
import Bell from './Bell.jsx';
import Tour, { TourOffer } from './Tour.jsx';
import { CHANGES } from '../lib/whatsNew.js';
import Avatar, { useNoPicture } from './Avatar.jsx';
import QuizNow from './QuizNow.jsx';
import { NoPicture } from './PictureChange.jsx';
import { FocusBar, FocusButton, useFocus } from './Focus.jsx';
import { ordinal } from '../lib/format.js';

// Course names for the header and footer, from the student's subject.
// Students with several subjects see their level instead of one subject.
function courseInfo(course, user) {
  if (isYoung(user)) return { short: `Computer Science · Grade ${user.grade}`, full: `Computer Science, grade ${user.grade}` };
  if (user?.subjects?.length > 1) {
    return user.level === 'igcse'
      ? { short: `IGCSE · ${user.subjects.length} subjects`, full: 'Cambridge IGCSE' }
      : { short: `A Level · ${user.subjects.length} subjects`, full: 'Cambridge International AS & A Level' };
  }
  if (/9708|Economics/.test(course)) return { short: 'A Level · Economics', full: 'Cambridge International AS & A Level Economics 9708' };
  if (/9609|Business/.test(course)) return { short: 'A Level · Business', full: 'Cambridge International AS & A Level Business 9609' };
  if (/0610|^IGCSE Biology/.test(course)) return { short: 'IGCSE · Biology', full: 'Cambridge IGCSE Biology 0610' };
  if (/9700|Biology/.test(course)) return { short: 'A Level · Biology', full: 'Cambridge International AS & A Level Biology 9700' };
  if (/9701/.test(course)) return { short: 'A Level · Chemistry', full: 'Cambridge International AS & A Level Chemistry 9701' };
  if (/9702/.test(course)) return { short: 'A Level · Physics', full: 'Cambridge International AS & A Level Physics 9702' };
  if (/9709/.test(course)) return { short: 'A Level · Mathematics', full: 'Cambridge International AS & A Level Mathematics 9709' };
  if (/0625|Physics/.test(course)) return { short: 'IGCSE · Physics', full: 'Cambridge IGCSE Physics 0625' };
  if (/0620|Chemistry/.test(course)) return { short: 'IGCSE · Chemistry', full: 'Cambridge IGCSE Chemistry 0620' };
  if (/0478|IGCSE/.test(course)) return { short: 'IGCSE · Computer Science', full: 'Cambridge IGCSE Computer Science 0478' };
  if (/9618|Computer Science/.test(course)) return { short: 'A Level · Computer Science', full: 'Cambridge International AS & A Level Computer Science 9618' };
  // Teachers and admins without one subject.
  return { short: 'Dombit International School', full: 'Cambridge IGCSE and AS & A Level practice' };
}


// Phones: the bar at the bottom has the start page, these pages, and the whole menu under "More".
const BOTTOM = { student: ['/practise', '/revise', '/assignments'], teacher: ['/classes', '/teacher/assignments', '/teacher/statistics'], young: ['/assignments', '/class-tests'] };

// The menu on the left, in groups. `c` is the colour of the icon (see theme.css).
function menuGroups(user, hasChat, hasGroup) {
  const chat = hasChat ? [{ to: '/chat', icon: 'chat', c: 'teal', label: 'Class chat', badge: 'chat' }] : [];
  if (isYoung(user)) {
    return [['My class', [
      { to: '/assignments', icon: 'list', c: 'sky', label: 'Assignments', badge: 'assignments' },
      { to: '/class-tests', icon: 'check', c: 'green', label: 'Tests', also: /^\/class-test\// },
    ]]];
  }
  if (isStudent(user)) {
    return [
      ['Study', [
        { to: '/practise', icon: 'target', c: 'violet', label: 'Practise', also: /^\/(paper|question)/ },
        { to: '/tools', icon: 'clock', c: 'teal', label: 'Practice tools', also: /^\/test\// },
        { to: '/revise', icon: 'book', c: 'blue', label: 'Revise', also: /^\/(notes|my-notes|flashcards)/ },
        { to: '/past-papers', icon: 'file', c: 'rose', label: 'Past papers' },
      ]],
      ['My class', [
        ...chat,
        { to: '/assignments', icon: 'list', c: 'sky', label: 'Assignments', badge: 'assignments' },
        { to: '/class-tests', icon: 'check', c: 'green', label: 'Tests', also: /^\/class-test\// },
        { to: '/competition', icon: 'school', c: 'amber', label: 'Competition', badge: 'place' },
        { to: '/competition?tab=duels', icon: 'flame', c: 'orange', label: 'Duels', badge: 'duels' },
        { to: '/online', icon: 'users', c: 'teal', label: 'Who is online', badge: 'online' },
      ]],
      ['My work', [
        { to: '/profile', icon: 'user', c: 'violet', label: 'My profile', end: true, badge: 'picture' },
        { to: '/progress', icon: 'chart', c: 'orange', label: 'My progress' },
        { to: '/bookmarks', icon: 'star', c: 'pink', label: 'Saved questions' },
      ]],
    ];
  }
  return [
    ['Teaching', [
      { to: '/classes', icon: 'users', c: 'violet', label: 'My classes', short: 'Classes' },
      { to: '/teacher/assignments', icon: 'list', c: 'sky', label: 'Assignments' },
      { to: '/quiz', icon: 'play', c: 'pink', label: 'Live quiz' },
      { to: '/tests', icon: 'check', c: 'green', label: 'Tests' },
      ...chat,
    ]],
    ['Students', [
      { to: '/teacher', icon: 'user', c: 'blue', label: 'Students', end: true, also: /^\/teacher\/student\// },
      { to: '/online', icon: 'users', c: 'teal', label: 'Who is online', badge: 'online' },
      { to: '/competition?tab=duels', icon: 'flame', c: 'rose', label: 'Duels' },
      { to: '/teacher/statistics', icon: 'chart', c: 'orange', label: 'Statistics', badge: 'feedback', also: /^\/teacher\/feedback/ },
    ]],
    ['Library', [
      { to: '/practice', icon: 'layers', c: 'violet', label: 'Question bank', also: /^\/(paper|question)\// },
      { to: '/tools', icon: 'clock', c: 'teal', label: 'Practice tools', also: /^\/test\// },
      { to: '/past-papers', icon: 'file', c: 'rose', label: 'Past papers' },
      { to: '/revise', icon: 'book', c: 'blue', label: 'Revise', also: /^\/(notes|my-notes|flashcards)/ },
      { to: '/competition', icon: 'school', c: 'amber', label: 'Competition' },
    ]],
    ...(hasGroup ? [['My own study', [{ to: '/physics-group', icon: 'flask', c: 'teal', label: 'AS Physics group', badge: 'group' }]]] : []),
    ...(isAdmin(user) ? [['School', [
      { to: '/admin', icon: 'shield', c: 'slate', label: 'Admin', end: true },
      ...(user.role === 'super_admin' ? [{ to: '/admin/requests', icon: 'chat', c: 'blue', label: 'Website requests' }, { to: '/admin/ai', icon: 'target', c: 'violet', label: 'AI settings' }] : []),
    ]]] : []),
  ];
}

// Numbers on the menu: open assignments and the student's place in this week's competition,
// or for teachers the AI feedback they have not read yet.
function useBadges(user, pathname) {
  const [badges, setBadges] = useState({});
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const again = () => setTick((t) => t + 1);
    window.addEventListener('nl-feedback', again);
    window.addEventListener('nl-homework', again); // homework was handed in
    return () => { window.removeEventListener('nl-feedback', again); window.removeEventListener('nl-homework', again); };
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
      .then((d) => live && setBadges((b) => ({ ...b, assignments: d.assignments.filter((a) => !a.submitted_at).length || null, homework: homeworkToDo(d.assignments) })))
      .catch(() => live && setBadges((b) => ({ ...b, homework: b.homework || [] }))); // the server decides then
    return () => { live = false; };
  }, [user, pathname, tick]);
  // The competition: rating, league and place of a student. Again after each checked answer ('nl-arena'), and once a minute.
  useEffect(() => {
    if (!isStudent(user) || isYoung(user) || user.status !== 'approved') return undefined;
    let live = true;
    const load = () => api('/arena/me').then((d) => live && setBadges((b) => ({ ...b, arena: d, place: d.points > 0 ? d.place : null, duels: d.duels_waiting || null }))).catch(() => {});
    load();
    const timer = setInterval(() => !document.hidden && load(), 60000);
    window.addEventListener('nl-arena', load);
    return () => { live = false; clearInterval(timer); window.removeEventListener('nl-arena', load); };
  }, [user.id, user.role, user.status]);
  // Class chat: the link shows when the account has a class chat. An older server without chat answers 404, so no link.
  useEffect(() => {
    if (user.status !== 'approved' || isYoung(user)) return undefined;
    let live = true;
    const load = () => {
      if (document.hidden && !isTeacher(user)) return; // teachers get an alert while they work in another tab
      api('/chat/rooms').then((d) => {
        if (!live) return;
        const sum = (k) => d.rooms.reduce((t, r) => t + r[k], 0);
        // A teacher's number counts messages about their own subject; admins and students count all.
        const unread = d.rooms.reduce((t, r) => t + (isTeacher(user) && r.mine?.length ? r.unread_mine : r.unread), 0);
        setBadges((b) => ({ ...b, hasChat: d.rooms.length > 0, rooms: d.rooms, chat: sum('reports') || unread || null }));
      }).catch(() => {});
    };
    load();
    const timer = setInterval(load, 20000);
    window.addEventListener('nl-chat', load);
    return () => { live = false; clearInterval(timer); window.removeEventListener('nl-chat', load); };
  }, [user, pathname]);
  // The private study group: its link shows for members only, and for the super admin who may start it. Everybody else is told nothing.
  useEffect(() => {
    if (!isTeacher(user) || user.status !== 'approved') return undefined;
    let live = true;
    const load = () => api('/physics-group/me')
      .then((d) => live && setBadges((b) => ({ ...b, hasGroup: d.member || Boolean(d.can_start), group: d.unread || null }))).catch(() => {});
    load(); // also in a tab that was opened in the background
    const timer = setInterval(() => !document.hidden && load(), 60000);
    window.addEventListener('nl-group', load);
    return () => { live = false; clearInterval(timer); window.removeEventListener('nl-group', load); };
  }, [user.id, user.role, user.status]);
  // "I am here", about once a minute while the page is in front, so that others see who is online and solving. The answer is
  // how many other students are here. An older server answers 404, and nothing shows.
  useEffect(() => {
    if (user.status !== 'approved' || isYoung(user)) return undefined;
    let live = true;
    const question = (pathname.match(/^\/question\/(.+)/) || [])[1];
    const work = /^\/assignments\/./.test(pathname) ? 'assignment' : /^\/test\/./.test(pathname) ? 'test' : null;
    const say = () => {
      if (document.hidden) return;
      api('/profiles/here', { method: 'POST', body: { question: question && decodeURIComponent(question), work } })
        .then((d) => live && setBadges((b) => ({ ...b, online: d.online || null }))).catch(() => {});
    };
    say();
    const timer = setInterval(say, 45000);
    document.addEventListener('visibilitychange', say);
    return () => { live = false; clearInterval(timer); document.removeEventListener('visibilitychange', say); };
  }, [user.id, user.status, pathname]);
  return badges;
}

export default function Layout({ limited = false }) {
  const { user, setUser, logout } = useAuth();
  const { pathname, search } = useLocation();
  const approved = user.status === 'approved';
  const papers = usePapers(`${user.id}:${user.status}:${user.subject_name}`, approved);
  const badges = useBadges(user, pathname);
  const profile = useRef(null);
  const focus = useFocus();
  const [navOpen, setNavOpen] = useState(false); // phones: the menu slides over the page
  useEffect(() => {
    const close = () => { if (profile.current) profile.current.open = false; setNavOpen(false); };
    close();
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    const onClick = (e) => { if (profile.current && !profile.current.contains(e.target)) profile.current.open = false; };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('click', onClick); };
  }, [pathname, search]);
  // The Practise page opens on the subject of the last paper.
  useEffect(() => {
    const number = Number((pathname.match(/^\/paper\/(\d+)/) || [])[1]);
    const subject = papers?.find((p) => p.number === number)?.subject_name;
    if (subject) rememberSubject(subject);
  }, [pathname, papers]);

  const toggleTheme = async () => {
    const next = effectiveTheme(user.settings.theme) === 'dark' ? 'light' : 'dark';
    setUser({ ...user, settings: { ...user.settings, theme: next } });
    const d = await api('/account/settings', { method: 'PATCH', body: { settings: { theme: next } } });
    setUser(d.user);
  };

  const dark = effectiveTheme(user.settings.theme) === 'dark';
  const arena = user.settings.showRating === false ? null : badges.arena;
  const duelsOpen = new URLSearchParams(search).get('tab') === 'duels'; // the one menu line that opens a part of a page
  const noPicture = useNoPicture(approved && isStudent(user) && !isYoung(user) ? user.id : 0);
  const askPicture = noPicture && !focus.on && !/^\/(question|test|chat|profile|account|quiz|class-test|assignments\/.)/.test(pathname); // not while they work, or where it is asked anyway
  // The tour: everybody gets it once, never over work, and it is always in the menu under the name.
  const [tour, setTour] = useState(''); // '', 'on' or 'done'
  const young = isYoung(user);
  const day = new Date().toDateString();
  const offerTour = approved && !limited && !tour && user.tour && localStorage.getItem(`nl-tour-${user.id}`) !== day && !/^\/(question|test|assignments|flashcards|quiz|class-test)(\/|$)/.test(pathname);
  const calm = !limited && !focus.on && !/^\/(quiz\/(play|\d)|class-test\/|tests\/)/.test(pathname) && !offerTour && !tour; // other pop-ups wait for the next visit then
  const endTour = () => {
    // Somebody new does not need the news of earlier weeks.
    if (user.tour === 'new') localStorage.setItem(`nl-changes-${user.id}`, String(CHANGES[0].id));
    setTour('done');
    setUser({ ...user, tour: null, settings: { ...user.settings, toured: true } });
    api('/account/settings', { method: 'PATCH', body: { settings: { toured: true } } }).catch(() => {}); // asked again next time then
  };
  const laterTour = () => { localStorage.setItem(`nl-tour-${user.id}`, day); setTour('done'); };
  const menu = menuGroups(user, badges.hasChat, badges.hasGroup);
  const waiting = approved && isStudent(user) && !young && waitsForHomework(pathname, search);
  const shut = (p) => badges.homework?.length > 0 && ['/practise', '/tools', '/past-papers', '/bookmarks'].includes(p.to);
  const badgeFor = (p) => {
    if (p.badge === 'picture') return noPicture ? '!' : null;
    if (p.badge === 'place') return arena && badges.place ? ordinal(badges.place) : null;
    return p.badge ? badges[p.badge] || null : null;
  };

  const launch = !limited && pathname === '/'; // the start page has tiles in place of the menu
  const pages = menu.flatMap(([, items]) => items).map((p) => ({ ...p, locked: shut(p), count: badgeFor(p), quiet: ['place', 'online'].includes(p.badge) }));

  return (
    <div className={`sk${launch ? ' launch' : ''}${limited ? ' limited' : ''}${navOpen ? ' nav-open' : ''}${focus.on ? ' focus' : ''}`}>
      {focus.on && <FocusBar focus={focus} />}
      <header className="sk-top">
        {!limited && <Link to="/" className="icon-btn sk-home" aria-label="Home" title="Home"><Icon name="home" size={21} /></Link>}
        <Link to="/" className="sk-logo" title="Next Level"><Logo sub="Dombit International School" /></Link>
        {!limited && <FocusButton focus={focus} />}
        {arena && <RatingButton me={arena} />}
        <button type="button" className="icon-btn" onClick={toggleTheme} aria-label={dark ? 'Light mode' : 'Dark mode'} title={dark ? 'Light mode' : 'Dark mode'}>
          <Icon name={dark ? 'sun' : 'moon'} />
        </button>
        {!limited && <Bell />}
        <details className="sk-profile" ref={profile}>
          <summary aria-label={noPicture ? 'Your profile. It has no picture' : 'Your profile'} className={noPicture ? 'no-face' : undefined}><span className="who">{user.name}</span><Avatar id={approved && !young ? user.id : 0} name={user.name} size="sm" /><Icon name="chevron" size={15} /></summary>
          <div className="sk-menu">
            <p><b>{user.name}</b><small className="muted">@{user.username} · {roleLabel(user)}</small></p>
            {approved && isStudent(user) && !young && <Link to="/profile"><Icon name="user" size={16} /> My profile</Link>}
            <Link to="/account"><Icon name="settings" size={16} /> Settings</Link>
            {!limited && <button type="button" onClick={() => { profile.current.open = false; setTour('on'); }}><Icon name="target" size={16} /> Tour of the website</button>}
            <button type="button" onClick={logout}><Icon name="logout" size={16} /> Log out</button>
          </div>
        </details>
      </header>
      <div className="sk-main">
        {!limited && (
          <nav className="sk-rail" aria-label="Main">
            {menu.map(([title, items]) => (
              <div className="side-group" key={title}>
                <h2>{title}</h2>
                {items.map((p) => (
                  <NavLink key={p.to} to={p.to} end={p.end} className={({ isActive }) => ((isActive && (p.to.includes('?') === duelsOpen || !p.to.startsWith('/competition'))) || p.also?.test(pathname) ? 'on' : '')}>
                    <span className="side-tile" style={{ '--c': `var(--c-${p.c})` }}><Icon name={p.icon} size={18} /></span>
                    {p.label}
                    {shut(p) && <span className="side-lock" title="Opens after your homework"><Icon name="lock" size={15} /><span className="sr-only">Opens after your homework</span></span>}
                    {badgeFor(p) && <span className={`side-badge${['place', 'online'].includes(p.badge) ? '' : ' alert'}`}>{badgeFor(p)}</span>}
                  </NavLink>
                ))}
              </div>
            ))}
          </nav>
        )}
        {!limited && !focus.on && !offerTour && tour !== 'on' && <ChatAlerts rooms={badges.rooms} teacher={isTeacher(user)} />}
        {calm && arena && <WeekResult me={arena} />}
        {calm && isTeacher(user) && <TeacherNews />}
        {offerTour && <TourOffer user={user} onStart={() => setTour('on')} onSkip={laterTour} />}
        {tour === 'on' && <Tour menu={menu.flatMap(([, items]) => items)} student={isStudent(user)} young={young} setNavOpen={setNavOpen} onEnd={endTour} />}
        <div className="sk-shade" aria-hidden="true" onClick={() => setNavOpen(false)} />
        <div className="sk-body">
          <main className="page">
            {approved && isStudent(user) && <QuizNow often={young} />}
            {askPicture && <NoPicture />}
            {waiting && !badges.homework ? <p className="muted">Loading…</p>
              : waiting && badges.homework.length ? <HomeworkFirst list={badges.homework} /> : <Outlet context={{ ...badges, pages }} />}
          </main>
          <footer className="foot muted small">
            Next Level · Dombit International School · {courseInfo(user.subject_name || '', user).full}
          </footer>
        </div>
      </div>
      {!limited && !focus.on && (
        <nav className="sk-bottom" aria-label="Main pages">
          {[{ to: '/', icon: 'home', label: 'Home', end: true }, ...BOTTOM[young ? 'young' : isStudent(user) ? 'student' : 'teacher'].map((to) => pages.find((p) => p.to === to))].map((p) => (
            <NavLink key={p.to} to={p.to} end={p.end} className={({ isActive }) => (isActive || p.also?.test(pathname) ? 'on' : '')}>
              <Icon name={p.icon} size={21} /><span>{p.short || p.label}</span>{p.count && <span className="side-badge alert">{p.count}</span>}
            </NavLink>
          ))}
          <button type="button" className="bare" aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}><Icon name={navOpen ? 'x' : 'menu'} size={21} /><span>More</span></button>
        </nav>
      )}
    </div>
  );
}

export function roleLabel(user) {
  if (user.role === 'super_admin') return 'Super admin';
  if (user.role === 'admin') return 'Administrator';
  if (user.role === 'teacher') return 'Teacher';
  return user.class_name ? `Student · ${user.class_name}` : 'Student';
}
