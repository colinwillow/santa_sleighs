// The sack's two glass buttons (assets/glass.js). The shape on the first is what comes next: drag it, set it down, swing it onto his back, into the sleigh, hit. No words.
import { button } from '../cars/fly/button.js';
const NEXT = ['drag', 'down', 'back', 'load', 'hit'];
export function sackButton(press) { const show = button(press, { slot: 3, icon: Object.fromEntries(NEXT.map(n => [n, n])) }); return next => show(next || 0); }
// the second one, above it: a hand that goes into the sack
export function digButton(press) { const show = button(press, { slot: 2, icon: { 1: 'dig' } }); return on => show(on ? 1 : 0); }
