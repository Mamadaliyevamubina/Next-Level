import { Link } from 'react-router-dom';
import Icon from './Icon.jsx';

// The parts of the start page (/): a greeting, panels with what matters today, and a tile for every page of the menu.
export const Tile = ({ name, c, size = 20 }) => <span className="side-tile" style={{ '--c': `var(--c-${c})` }}><Icon name={name} size={size} /></span>;

export default function Launch({ name, children }) {
  return (
    <div className="launch-page">
      <h1>Hello, {name} <small>{new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</small></h1>
      <div className="launch-grid">{children}</div>
    </div>
  );
}

// A panel: size is 'tall', 'wide' or 'full' (see styles/home.css).
export function Widget({ size = 'wide', icon, c, title, note, to, children }) {
  return (
    <section className={`widget ${size}`} aria-label={title}>
      <header><Tile name={icon} c={c} size={18} /><h2>{to ? <Link to={to}>{title}</Link> : title}</h2>{note && <span className="widget-note">{note}</span>}</header>
      {children}
    </section>
  );
}

// Lines of a "to do" panel: { key, when, to, text, more, late }.
export function Lines({ items, none }) {
  if (!items.length) return <p className="muted">{none}</p>;
  return (
    <ul className="plain launch-lines">
      {items.map((i) => (
        <li key={i.key}><Link to={i.to}><b className={i.late ? 'late' : undefined}>{i.when}</b><span>{i.text}{i.more && <small>{i.more}</small>}</span></Link></li>
      ))}
    </ul>
  );
}

// pages: the lines of the menu, as Layout.jsx gives them to the start page.
export function Tiles({ pages }) {
  return pages.map((p) => (
    <Link key={p.to} to={p.to} className="launch-tile">
      <Tile name={p.icon} c={p.c} size={26} />
      <span>{p.label}</span>
      {p.locked && <span className="side-lock"><Icon name="lock" size={15} /><span className="sr-only">Opens after your homework</span></span>}
      {p.count && <span className={`side-badge${p.quiet ? '' : ' alert'}`}>{p.count}</span>}
    </Link>
  ));
}
