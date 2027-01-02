// Reactions in the class chat. The server takes the same ones (src/routes/chat.js there).
export const EMOJIS = ['👍', '❤️', '😂', '🔥', '👏', '🎉', '🤔', '🙏'];

// What the reactions of a message become when I choose one (null: take mine back), before the server has answered.
export function withMine(reactions, emoji, me) {
  const rest = reactions.map((r) => (r.mine ? { ...r, mine: false, count: r.count - 1, who: r.who.filter((n) => n !== me) } : r));
  const there = emoji && rest.find((r) => r.emoji === emoji);
  const next = !emoji ? rest : there ? rest.map((r) => (r === there ? { ...r, mine: true, count: r.count + 1, who: [...r.who, me] } : r)) : [...rest, { emoji, mine: true, count: 1, who: [me] }];
  return next.filter((r) => r.count > 0);
}

// Touch on one message, as in Telegram: a tap opens the menu, two taps react, holding opens the menu too, and a swipe to
// the left replies. row moves with the finger.
const TAP = 230, HOLD = 420, FAR = 56, MOST = 84;
export function touchOn({ open, heart, reply }) {
  let start = null, swiping = false, hold = 0, tap = 0, done = false;
  const move = (row, x) => { row.style.setProperty('--swipe', `${x}px`); row.classList.toggle('swiping', x < 0); row.classList.toggle('far', x <= -FAR); };
  const end = (row) => { clearTimeout(hold); if (swiping) move(row, 0); swiping = false; start = null; };
  return {
    down(e, wasOpen) {
      if (e.pointerType === 'mouse' || e.target.closest('button, a')) return;
      start = { x: e.clientX, y: e.clientY }; done = wasOpen; // a tap on an open message only closes it
      clearTimeout(hold);
      if (!wasOpen) hold = setTimeout(() => { done = true; start = null; navigator.vibrate?.(12); open(); }, HOLD);
    },
    move(e) {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (!swiping && Math.hypot(dx, dy) > 9) {
        clearTimeout(hold); done = true;
        if (!reply || dx > 0 || Math.abs(dx) < Math.abs(dy) * 1.4) { start = null; return; }
        swiping = true; e.currentTarget.setPointerCapture?.(e.pointerId);
      }
      if (swiping) move(e.currentTarget, Math.max(-MOST, Math.min(0, dx)));
    },
    up(e) {
      const far = swiping && e.clientX - start.x <= -FAR;
      const tapped = start && !done;
      end(e.currentTarget);
      if (far) { navigator.vibrate?.(12); reply(); }
      if (!tapped) return;
      if (tap) { clearTimeout(tap); tap = 0; heart?.(); return; }
      if (!heart) { open(); return; }
      tap = setTimeout(() => { tap = 0; open(); }, TAP);
    },
    cancel: (e) => end(e.currentTarget),
  };
}
