import { useEffect, useState } from 'react';
import { api } from './api.js';

// The papers this account can use (A Level 9618, IGCSE 0478 or IGCSE Chemistry 0620), fetched once and shared.
let cache = null;
let pending = null;

function loadPapers(force = false) {
  if (cache && !force) return Promise.resolve(cache);
  if (!pending || force) {
    // A failed load (network blip, a pending account) is forgotten, so the next call tries again.
    pending = api('/papers').then(
      (d) => { cache = d.papers; pending = null; return cache; },
      (e) => { pending = null; throw e; },
    );
  }
  return pending;
}

export function clearPapers() {
  cache = null;
  pending = null;
}

// refreshKey changes when the account does (approved, new subjects): the list is then loaded again.
// enabled=false skips the request, for accounts that cannot use the papers yet (waiting for approval).
export function usePapers(refreshKey = '', enabled = true) {
  const [papers, setPapers] = useState(enabled ? cache : null);
  useEffect(() => {
    if (!enabled) { setPapers(null); return undefined; }
    let live = true;
    loadPapers().then((p) => live && setPapers(p)).catch(() => {});
    return () => { live = false; };
  }, [refreshKey, enabled]);
  return papers;
}

// The filter above a list of questions.
export const STATUSES = [
  ['', 'All'],
  ['new', 'Not tried'],
  ['mistakes', 'To do again'],
  ['review', 'Lost marks'],
  ['done', 'Full marks'],
];
