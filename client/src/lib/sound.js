// Short sounds for the big screen, made by the browser itself: no files to load. Off stays off.
let ctx = null;
export const soundOn = () => localStorage.getItem('nl-sound') !== 'off';
export const setSound = (on) => localStorage.setItem('nl-sound', on ? 'on' : 'off');

function note(freq, at, length, volume = 0.12, type = 'triangle') {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  const t = ctx.currentTime + at;
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + length);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + length + 0.05);
}
const SOUNDS = {
  join: () => note(620, 0, 0.12, 0.07),
  tick: () => note(880, 0, 0.07, 0.07, 'square'),
  open: () => [392, 523, 659].forEach((f, i) => note(f, i * 0.07, 0.18)),
  close: () => [523, 659, 784].forEach((f, i) => note(f, i * 0.1, 0.35)),
  win: () => [[523, 0], [523, 0.16], [523, 0.32], [659, 0.48], [784, 0.72], [1047, 0.96]].forEach(([f, t]) => { note(f, t, 0.5); note(f / 2, t, 0.5, 0.07); }),
};
export function play(name) {
  if (!soundOn()) return;
  try { ctx ||= new AudioContext(); ctx.resume?.(); if (ctx.state !== 'closed') SOUNDS[name](); } catch { /* a browser without sound */ }
}
