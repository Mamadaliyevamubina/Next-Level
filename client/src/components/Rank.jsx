import { LEAGUES, TITLE_NAMES, useRatings } from '../lib/arena.js';
import '../styles/arena.css';

// The shield of a league: its colour and as many bars as the league is high.
export function Shield({ league, size = 20 }) {
  return (
    <svg className={`shield l${league}`} width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={`${LEAGUES[league]} league`}>
      <title>{LEAGUES[league]} league</title>
      <path d="M12 1.500 21 4.500v7c0 5.500-3.700 9.300-9 11-5.300-1.700-9-5.500-9-11v-7z" fill="currentColor" />
      {Array.from({ length: Math.min(league + 1, 3) }, (_, i) => <path key={i} d={`M7.500 ${(league < 3 ? 9 : 12.500) + i * 3.200}l4.500-2.600 4.500 2.600`} fill="none" stroke="#fff" strokeWidth="1.700" />)}
      {league > 2 && Array.from({ length: league - 2 }, (_, i) => <circle key={`c${i}`} cx={12 + (i - (league - 3) / 2) * 4} cy="6" r="1.300" fill="#fff" />)}
    </svg>
  );
}

// The title in front of a name, as in chess.
export const Title = ({ title }) => (title ? <abbr className={`rank-title t-${title}`} title={TITLE_NAMES[title]}>{title}</abbr> : null);

// A name with its title and rating, for lists that only know the id.
export function Rated({ id, children }) {
  const r = useRatings()[id];
  return <>{r && <><Title title={r[1]} /> </>}{children}{r && <span className="rated" title="Rating"> {r[0]}</span>}</>;
}
