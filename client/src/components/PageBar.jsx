import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

// The bar at the top of a page: its title, buttons that switch between subjects or classes, and the main action.
// tabs: [{ to, label, on, badge? }]
export default function PageBar({ title, tabs = [], label, children }) {
  // On a phone the buttons scroll sideways: bring the chosen one into view.
  const nav = useRef(null);
  const on = tabs.find((t) => t.on)?.to;
  useEffect(() => {
    const bar = nav.current; const chosen = bar?.querySelector('.on');
    if (chosen && bar.scrollWidth > bar.clientWidth) bar.scrollLeft = chosen.offsetLeft - bar.offsetLeft - 16;
  }, [on]);
  return (
    <header className="pagebar">
      <h1>{title}</h1>
      {tabs.length > 0 && (
        <nav ref={nav} className="pills" aria-label={label}>
          {tabs.map((t) => (
            <Link key={t.to} to={t.to} className={t.on ? 'on' : ''} aria-current={t.on ? 'page' : undefined}>
              {t.label}{t.badge > 0 && <span className="side-badge alert">{t.badge}</span>}
            </Link>
          ))}
        </nav>
      )}
      {children}
    </header>
  );
}
