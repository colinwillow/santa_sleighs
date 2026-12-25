// The sleigh's two glass buttons (assets/glass.js), no words. n = 1 or 2, 0 = away.
// The sleigh: 1 = get in (arrow up), 2 = land (arrow down). Above it the present on its parachute: 1 = there, 2 = lit up: let go now and it goes down a chimney
import { glass } from '../../glass.js';
export const SLEIGH = { slot: 4, icon: { 1: 'up', 2: 'land' } }, GIFT = { slot: 3, icon: { 1: 'gift', 2: 'gift' }, lit: 2 };
export function button(press, { slot, icon, lit } = SLEIGH) {
  const b = glass({ slot }); let was = 0; b.show(false);
  b.el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!was) return; b.pop(.86); press(); });
  return n => { if (n === was) return; was = n; b.show(!!n); if (!n) return; b.icon(icon[n]); b.on(n === lit); b.arc(n === lit ? 1 : null, true); b.big(n === lit ? 1.12 : 1); };
}
