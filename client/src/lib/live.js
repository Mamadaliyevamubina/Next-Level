import { useEffect, useState } from 'react';
import { api } from './api.js';

// Loads a path, and again every 30 seconds while the page is in front.
export function useLive(path) {
  const [s, setS] = useState({ path: '' });
  const [again, setAgain] = useState(0);
  useEffect(() => {
    let live = true;
    const load = () => api(path).then((data) => live && setS({ path, data })).catch((e) => live && setS((o) => (o.path === path && o.data ? o : { path, error: e.message })));
    load();
    const t = setInterval(() => !document.hidden && load(), 30000);
    return () => { live = false; clearInterval(t); };
  }, [path, again]);
  return { ...(s.path.split('?')[0] === path.split('?')[0] ? s : {}), reload: () => setAgain((n) => n + 1) };
}
