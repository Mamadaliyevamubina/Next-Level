import { useEffect, useState } from 'react';

// Notes, flashcards, definitions and practical guides that everyone can open, as static files in data/.
export const STUDY = {
  '0620': { name: 'IGCSE Chemistry', cards: 'chemistry-igcse-cards', guides: 'chemistry-guides', example: 'isotope' },
  9701: { name: 'A Level Chemistry', cards: 'chemistry-alevel-cards', guides: 'chemistry-guides', example: 'electronegativity' },
  9609: { name: 'AS Level Business', notes: 'business-notes', cards: 'business-cards', paper: 61, example: 'break-even' },
  9708: { name: 'AS Level Economics', notes: 'economics-notes', cards: 'economics-cards', paper: 71, example: 'elasticity' },
};

const cache = new Map();
function load(file) {
  if (!cache.has(file)) {
    cache.set(file, fetch(`${import.meta.env.BASE_URL}data/${file}.json`)
      .then((r) => { if (!r.ok) throw new Error(`Could not load this page (${r.status}).`); return r.json(); })
      .catch((e) => { cache.delete(file); throw e; }));
  }
  return cache.get(file);
}

export function useStudyFile(file) {
  const [state, setState] = useState({});
  useEffect(() => {
    if (!file) return undefined;
    let live = true;
    load(file).then((data) => live && setState({ file, data })).catch((e) => live && setState({ file, error: e.message }));
    return () => { live = false; };
  }, [file]);
  return state.file === file ? state : {};
}
