import { useEffect, useState } from 'react';
import { api } from './api.js';

// The competition: names and words that several pages share. The rules themselves are on the server (src/arena.js).
export const LEAGUES = ['Bronze', 'Silver', 'Gold', 'Crystal', 'Champion', 'Legend'];
export const TITLE_NAMES = { S: 'Scholar', E: 'Expert', M: 'Master', GM: 'Grandmaster' };
export const AWARDS = {
  points: { name: 'Player of the week', icon: 'star', how: 'Most points in the week', say: (v) => `${v} points` },
  sharp: { name: 'Sharpest mind', icon: 'target', how: 'Largest share of the marks, from 20 answers', say: (v) => `${v}% of the marks` },
  climber: { name: 'Climber of the week', icon: 'chart', how: 'Most rating won in the week', say: (v) => `+${v} rating` },
  fixer: { name: 'Mistake hunter', icon: 'check', how: 'Most mistakes put right on a later day', say: (v) => `${v} mistakes put right` },
  duels: { name: 'Duel champion', icon: 'flame', how: 'Most duels won', say: (v) => `${v} duels won` },
  class: { name: 'Class of the week', icon: 'school', how: 'Most points for each student', say: (v) => `${v} points each` },
};
export const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');
export const count = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

// How long until a time: "2 days 4 h", "3 h 20 min", "12 min".
export function timeLeft(until, now = Date.now()) {
  const min = Math.max(0, Math.ceil((new Date(until) - now) / 60000));
  const [d, h, m] = [Math.floor(min / 1440), Math.floor((min % 1440) / 60), min % 60];
  return d ? `${count(d, 'day')} ${h} h` : h ? `${h} h ${m} min` : `${m} min`;
}

// The ratings behind the names, asked for once a minute at most and shared by every list on the page.
let names = {};
let asked = 0;
const waiting = new Set();
export function useRatings() {
  const [list, setList] = useState(names);
  useEffect(() => {
    waiting.add(setList);
    if (Date.now() - asked > 60000) {
      asked = Date.now();
      api('/arena/names').then((d) => { names = d.names; waiting.forEach((f) => f(names)); }).catch(() => {}); // an older server: names only
    }
    return () => waiting.delete(setList);
  }, []);
  return list;
}
