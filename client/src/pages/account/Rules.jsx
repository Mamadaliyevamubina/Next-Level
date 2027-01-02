import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import { isStudent, useAuth } from '../../lib/auth.jsx';
import { AWARDS, TITLE_NAMES } from '../../lib/arena.js';

// The rules of the competition, for everybody. The numbers come from the server, which also uses them to count.
export default function Rules() {
  const { user } = useAuth();
  const [r, setR] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => { api('/arena/rules').then(setR).catch((e) => setError(e.message)); }, []);
  if (!r) return error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>;
  const points = [
    ['A mark on your first try, in practice or homework', '+1'],
    ['A mistake put right on a later day', '+1 for each mark you missed'],
    ['A duel you win', `+${r.duel}`],
    [`${r.guesses} wrong answers in multiple choice`, '−1'],
    ['A wrong written answer', '0'],
    ['The same question again on the same day', '0'],
    ['A mark you gave yourself', '0'],
    ['A right answer less than 5 seconds after the last one', '0'],
  ];
  return (
    <div className="stack-lg rules">
      <p>There are two numbers. <b>Points</b> show how much you did this week and decide your place in the league. <b>Rating</b> shows how strong you are.{isStudent(user) && <> <Link to="/competition?tab=why">See where your own points came from</Link>.</>}</p>
      <section>
        <h2>Points and your place in the league</h2>
        <div className="table-wrap"><table className="sk-results">
          <thead><tr><th scope="col">What happens</th><th scope="col" className="num">Points</th></tr></thead>
          <tbody>{points.map(([what, n]) => <tr key={what}><th scope="row">{what}</th><td className="num"><b>{n}</b></td></tr>)}</tbody>
        </table></div>
        <ul>
          <li><b>More points, higher place.</b> Students with equal points share a place, and go up or down together.</li>
          <li><b>Why wrong choices take a point:</b> a question has four answers, so somebody who only guesses gets one of four right. Three wrong answers take that lucky point back. They never take points from written answers, and a day never goes below 0.</li>
          <li><b>At most {r.day} points a day.</b> Working every day is better than one long night.</li>
          <li><b>Every Monday</b> the points start again at 0.</li>
          <li><b>A live quiz</b> in class has its own points. It does not change the league or the rating.</li>
        </ul>
      </section>
      <section>
        <h2>Going up and down</h2>
        <ul>
          <li><b>Up:</b> the top quarter of those who took part, with at least {r.up} points. In a small league it is the top three.</li>
          <li><b>Down:</b> the last quarter of those who took part, and everybody under {r.stay} points. Nobody goes down from Bronze, and nobody goes down in a holiday week when almost nobody plays.</li>
          <li><b>Class against class:</b> all points of the class divided by its number of students, so a big class has no advantage.</li>
        </ul>
      </section>
      <section>
        <h2>Rating</h2>
        <ul>
          <li><b>Everybody starts at 1000.</b> After {r.settled} answers the “?” goes away and you get a rank.</li>
          <li><b>Hard questions give more.</b> If most students get a question wrong and you get it right, you win a lot. A wrong answer to an easy question costs a lot.</li>
          <li><b>Only the first try counts.</b> Put a mistake right on a later day, and half of the lost rating comes back.</li>
          <li><b>Duels:</b> both get the same five questions. The winner takes rating from the loser, and more from a stronger one. Only the first {r.count} duels a day with the same student count, so friends cannot give each other wins.</li>
          <li><b>Titles:</b> {r.titles.map(([from, t]) => `${TITLE_NAMES[t]} (${t}) from ${from}`).join(', ')}. You need 30 answers, and a title stays yours.</li>
        </ul>
      </section>
      <section>
        <h2>Awards of the week</h2>
        <ul>{Object.entries(AWARDS).map(([k, a]) => <li key={k}><b>{a.name}:</b> {a.how.charAt(0).toLowerCase() + a.how.slice(1)}.</li>)}</ul>
      </section>
    </div>
  );
}
