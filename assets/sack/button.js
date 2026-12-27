// The sack's buttons (assets/glass.js). The bag itself, how full it is and what a tap does: meter.js
import { button } from '../cars/fly/button.js';
// the second one, above it: a hand that goes into the sack
export function digButton(press) { const show = button(press, { slot: 2, icon: { 1: 'dig' } }); return on => show(on ? 1 : 0); }
