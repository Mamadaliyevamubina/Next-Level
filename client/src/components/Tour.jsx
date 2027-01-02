import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import Popup from './Popup.jsx';
import { tourSteps } from '../lib/tour.js';

// Before the tour, which everybody gets once: user.tour is 'new' at the first login and 'all' for people who were here before.
// "Later" asks again on another day.
export function TourOffer({ user, onStart, onSkip }) {
  const first = user.tour === 'new';
  return (
    <Popup onClose={onSkip} ok="Later" art={<span className="popup-logo"><img src="/favicon.svg" alt="" /></span>}
      title={first ? `Welcome, ${user.name}!` : 'See everything on the website'}
      actions={<button type="button" className="btn primary" autoFocus onClick={onStart}>Show me around</button>}>
      <p>{first ? 'A short tour shows you every part of the website.' : 'Many things are new. A short tour shows you every part of the website once, also if you have been here for a long time.'} You can stop at any time.</p>
      <p className="muted">You can take it again at any time: press your name at the top right.</p>
    </Popup>
  );
}

const isPhone = () => window.matchMedia('(max-width: 900px)').matches; // where the menu slides over the page
const GAP = 14;

// The tour: the page goes dark except for one part, with a card that explains it. On a computer the page of each part
// opens behind it. On a phone the menu stays open.
export default function Tour({ menu, student, young, setNavOpen, onEnd }) {
  const navigate = useNavigate();
  const [steps] = useState(() => tourSteps(menu, student, young).filter((s) => !s.at || s.menu || document.querySelector(s.at)?.offsetParent));
  const [i, setI] = useState(0);
  const [hole, setHole] = useState(null); // where the explained part is
  const [place, setPlace] = useState(null); // where the card is
  const card = useRef(null);
  const step = steps[i];
  const last = i === steps.length - 1;
  const end = () => { setNavOpen(false); onEnd(); };
  const go = (n) => setI((x) => Math.max(0, Math.min(steps.length - 1, x + n)));

  useEffect(() => {
    const phone = isPhone();
    setNavOpen(phone && Boolean(step.menu));
    // The chat does not open: opening it would mark its messages as read.
    if (!phone && step.to && step.to !== '/chat') navigate(step.to, { replace: true });
    if (!step.at) { setHole(null); if (!phone) navigate('/', { replace: true }); return undefined; }
    // The part can still move: the menu slides, the page loads.
    const look = () => {
      const r = document.querySelector(step.at)?.getBoundingClientRect();
      const next = r?.width ? { left: r.left - 4, top: r.top - 4, width: r.width + 8, height: r.height + 8 } : null;
      setHole((was) => (JSON.stringify(was) === JSON.stringify(next) ? was : next));
    };
    const start = setTimeout(() => { document.querySelector(step.at)?.scrollIntoView({ block: phone ? 'center' : 'nearest' }); look(); }, 30);
    const again = setInterval(look, 150);
    return () => { clearTimeout(start); clearInterval(again); };
  }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  // The card: beside the menu, under the buttons at the top, and on a phone in the free half of the screen.
  useLayoutEffect(() => {
    const put = () => {
      const { offsetWidth: w, offsetHeight: h } = card.current;
      const { innerWidth: W, innerHeight: H } = window;
      const fit = (v, size, all) => Math.max(12, Math.min(v, all - size - 12));
      if (!hole) setPlace({ left: (W - w) / 2, top: (H - h) / 2 });
      else if (isPhone()) setPlace({ left: (W - w) / 2, top: hole.top + hole.height / 2 > H / 2 ? fit(hole.top - h - GAP, h, H) : fit(hole.top + hole.height + GAP, h, H) });
      else if (step.menu) setPlace({ left: hole.left + hole.width + GAP, top: fit(hole.top, h, H) });
      else setPlace({ left: fit(hole.left + hole.width - w, w, W), top: hole.top + hole.height + GAP });
    };
    put();
    window.addEventListener('resize', put);
    return () => window.removeEventListener('resize', put);
  }, [hole, i]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { card.current.querySelector('.primary').focus({ preventScroll: true }); }, [i]);
  // On the whole page, so that the keys still work after a click beside the card.
  const keys = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); end(); }
    if (e.key === 'ArrowRight' && !last) go(1);
    if (e.key === 'ArrowLeft') go(-1);
    if (e.key !== 'Tab') return;
    // Tab stays in the card: the page behind it cannot be used now.
    const all = [...card.current.querySelectorAll('button')];
    const at = all.indexOf(document.activeElement);
    e.preventDefault();
    all[(at + (e.shiftKey ? -1 : 1) + all.length) % all.length].focus();
  };
  useEffect(() => {
    document.addEventListener('keydown', keys, true);
    return () => document.removeEventListener('keydown', keys, true);
  });

  return createPortal(
    <div className={`tour${hole ? '' : ' all'}`}>
      {hole && <div className="tour-hole" style={hole} />}
      <div className="tour-card" ref={card} role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text" style={place || { visibility: 'hidden' }}>
        <small className="muted">{i + 1} of {steps.length}</small>
        <h2 id="tour-title">{step.title}</h2>
        <p id="tour-text">{step.text}</p>
        <div className="tour-buttons">
          {!last && <button type="button" className="link small" onClick={end}>Stop the tour</button>}
          {i > 0 && <button type="button" className="btn sm" onClick={() => go(-1)}>Back</button>}
          <button type="button" className="btn sm primary" onClick={() => (last ? end() : go(1))}>{last ? 'Start' : 'Next'}</button>
        </div>
      </div>
    </div>, document.body);
}
