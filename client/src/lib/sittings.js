import { useEffect, useState } from 'react';
import { loadBank } from './banks.js';

const SERIES = { m: 'Feb/March', s: 'May/June', w: 'Oct/Nov' };
export const sittingName = (key) => `${SERIES[key[0]] || ''} 20${key.slice(1, 3)}, paper ${key.split('-')[1]}`;

// One paper's questions, and its sittings that have questions here, newest first.
export function useSittings(number) {
  const [state, setState] = useState({});
  useEffect(() => {
    let live = true;
    loadBank(number).then((bank) => {
      if (!live) return;
      const order = (k) => `${k.slice(1, 3)}${'msw'.indexOf(k[0])}`;
      const exams = [...new Set(bank.items.map((q) => q.exam))].filter((k) => bank.papers[k])
        .sort((a, b) => order(b).localeCompare(order(a)) || a.localeCompare(b));
      setState({ number, bank, exams });
    }).catch((e) => live && setState({ number, error: e.message }));
    return () => { live = false; };
  }, [number]);
  return state.number === number ? state : {};
}
