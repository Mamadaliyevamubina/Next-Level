import { useEffect, useState } from 'react';

// A random name for this browser: a test is written on one device at a time.
export function deviceName() {
  let d = localStorage.getItem('nl-device');
  if (!d) { d = crypto.randomUUID?.() || `d-${Date.now()}-${Math.random().toString(36).slice(2)}`; localStorage.setItem('nl-device', d); }
  return d;
}

// Milliseconds left, counted from the moment the server said so: the device's own clock does not matter.
export function useLeft(at, ms) {
  const [, tick] = useState(0);
  const on = Number.isFinite(ms);
  useEffect(() => {
    if (!on) return undefined;
    const t = setInterval(() => tick((n) => n + 1), 500);
    return () => clearInterval(t);
  }, [on]);
  return on ? Math.max(0, ms - (performance.now() - at)) : 0;
}

export const clock = (ms) => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
export const percentOf = (x) => (x.total ? Math.round((100 * x.right) / x.total) : 0);
