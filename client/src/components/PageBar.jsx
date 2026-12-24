import { Link } from 'react-router-dom';

// The bar at the top of a page: its title, buttons that switch between subjects or classes, and the main action.
// tabs: [{ to, label, on, badge? }]
export default function PageBar({ title, tabs = [], label, children }) {
  return (
    <header className="pagebar">
      <h1>{title}</h1>
      {tabs.length > 0 && (
        <nav className="pills" aria-label={label}>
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
