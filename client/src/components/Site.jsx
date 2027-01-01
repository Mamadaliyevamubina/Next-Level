import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { sortCourses, useCatalog } from '../lib/catalog.js';
import { applyAppearance, effectiveTheme, savedAppearance } from '../lib/theme.js';
import { useAuth } from '../lib/auth.jsx';
import Icon from './Icon.jsx';
import Logo from './Logo.jsx';

// Light / dark switch for visitors who are not logged in (logged-in users keep it in their settings).
function ThemeButton() {
  const [theme, setTheme] = useState(() => effectiveTheme(savedAppearance().theme));
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    applyAppearance({ ...savedAppearance(), theme: next });
    setTheme(next);
  };
  return (
    <button type="button" className="icon-btn" onClick={toggle} aria-label="Switch theme" title={theme === 'dark' ? 'Light mode' : 'Dark mode'}>
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
    </button>
  );
}

function SiteHeader() {
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => setNavOpen(false), [location.pathname]);
  return (
    <header className={`site-header${navOpen ? ' nav-open' : ''}`}>
      <Link to="/" className="topbar-logo"><Logo sub="Dombit International School" /></Link>
      <nav className="site-nav" aria-label="Main">
        <NavLink to="/" end>Home</NavLink>
        <NavLink to="/revise">Revise</NavLink>
        <NavLink to="/practise">Practise</NavLink>
        <NavLink to="/tools">Practice tools</NavLink>
        <NavLink to="/past-papers">Past papers</NavLink>
        {/* Phones: the header has room for one button, so both account actions also live in the menu. */}
        <div className="site-nav-account">
          <Link to="/login" className="btn"><Icon name="user" size={16} /> Log in</Link>
          <Link to="/signup" className="btn primary">Request an account</Link>
        </div>
      </nav>
      <div className="topbar-actions">
        <ThemeButton />
        <Link to="/login" className="btn sm ghost site-login"><Icon name="user" size={16} /> Log in</Link>
        <Link to="/signup" className="btn sm primary site-request">Request an account</Link>
        <button type="button" className="icon-btn site-burger" aria-label="Menu" aria-expanded={navOpen} onClick={() => setNavOpen(!navOpen)}>
          <Icon name="menu" />
        </button>
      </div>
    </header>
  );
}

function SiteFooter() {
  const { courses } = useCatalog();
  return (
    <footer className="site-footer">
      <div className="site-footer-in">
        <div>
          <Link to="/" className="site-footer-brand"><Logo sub="Dombit International School" /></Link>
          <p>Cambridge IGCSE Computer Science (0478), Biology (0610), Chemistry (0620) and Physics (0625), and AS &amp; A Level Computer Science (9618), Chemistry (9701), Biology (9700), Physics (9702), Business (9609) and Economics (9708) past-paper practice, checked against the mark scheme point by point.</p>
        </div>
        <div className="site-footer-practice">
          <h4>Practice</h4>
          <ul>
            {sortCourses(courses || []).flatMap((c) => c.papers).map((p) => (
              <li key={p.number}><Link to={`/paper/${p.number}`}>{p.label.startsWith('Paper') ? `A Level ${p.label}` : p.label}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4>Dombit International School</h4>
          <ul>
            <li>81, To‘raqo‘rg‘on street, Namangan, Uzbekistan</li>
            <li><a href="tel:+998953305509">+998 95 330 55 09</a></li>
            <li>
              <a href="https://t.me/dombit_xalqaro_maktabi" target="_blank" rel="noopener noreferrer">Telegram</a> ·{' '}
              <a href="https://www.instagram.com/dombit_international_school/" target="_blank" rel="noopener noreferrer">Instagram</a> ·{' '}
              <a href="https://www.youtube.com/@dombit_nextlevel" target="_blank" rel="noopener noreferrer">YouTube</a>
            </li>
          </ul>
        </div>
      </div>
      <div className="site-copy">Past-paper questions and mark schemes © Cambridge University Press &amp; Assessment, used for practice.</div>
    </footer>
  );
}

// Pages for visitors who are not logged in: home page with the site header and footer.
export default function PublicLayout() {
  const { notice } = useAuth(); // why the login ended, e.g. nobody used it for a while
  return (
    <>
      <div className="shell site-shell">
        <SiteHeader />
        <main className="page">
          {notice && <p className="notice notice-box" role="status">{notice} <Link to="/login">Log in</Link></p>}
          <Outlet />
        </main>
      </div>
      <SiteFooter />
    </>
  );
}
