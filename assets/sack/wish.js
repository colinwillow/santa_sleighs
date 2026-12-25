// WHAT COMES OUT of the sack when he reaches in. Not pure chance: hurt = milk; monsters about = a weapon, one he does not have yet if there is one; otherwise something silly, far too large for the sack. Used by index.js.
//   W.choose(fill) -> { junk: [..], out }, W.give(thing) when it is out, W.force('silly' | 'weapon', id, ...junk ids) for testing: exactly these next time. W.keep() when he was interrupted: the same thing comes next time.
import * as T from 'three';
import { got } from '../got.js';
// [what, how much larger, height at which he holds it, turned so that it stands up]. All turned things have their long side along z
const UPR = [-Math.PI / 2, 0, 0];
export const WEAPONS = { gatling: [1, .4, UPR], bauble: [1, .35, UPR], snowblower: [1, .35, UPR], crossbow: [1, .35, UPR], wreath: [1, .3, UPR], tape: [1, .25, UPR], bell: [1, .75], hook: [1, .7], star: [1.2, .3], milk: [1.5, .25] };
export const SILLY = [['home/grandfather_clock', 1, 1.1], ['home/lamp', 1, .95], ['street/meter_windup', 1, .9], ['street/hydrant', 1, .8], ['home/tree_small', 1, .9], ['finds/antlers', 3, .4], ['home/sun_clock', 1.5, .5], ['home/chair_broken', 1, .6]];
export const JUNK = [['junk/boot', 1.25, .2], ['junk/duck', 1.5, .15], ['home/lava_lamp', 1.2, .2], ['home/phone_red', 1.3, .1], ['finds/mouse', 2, .12], ['finds/mitten', 1.7, .1]];
const NEAR = 13, STAY = 4, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), at = ([id, z, hold, turn]) => ({ id, z, hold, turn });
export function wish(S, H, C, say) {
  const { P } = H, bagOf = L => { let b = []; return () => { if (!b.length) b = L.map(x => [Math.random(), x]).sort((a, c) => a[0] - c[0]).map(x => x[1]); return b.pop(); }; }, junk = bagOf(JUNK), silly = bagOf(SILLY), lying = []; let thrown = [], forced = null, kept = null, wait = null;
  const hurt = () => (window.ARM?.HU?.harm || 0) > 0, danger = () => (S.foes || []).some(f => f.alive !== false && !f.thing && f.pos.y > -50 && Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < NEAR);
  function pick() { const A = window.ARM; if (hurt()) return { ...at(['weapons/milk', 1.5, .25]), drink: true, kind: 'milk' }; if (A && danger()) { const all = Object.keys(WEAPONS).filter(k => k !== 'milk' && k !== A.id), fresh = all.filter(k => !A.own.has(k)), L = fresh.length ? fresh : all, k = L[Math.floor(Math.random() * L.length)]; return { ...at(['weapons/' + k, ...WEAPONS[k]]), kind: 'weapon', gun: k }; } return { ...at(silly()), kind: 'silly' }; }
  // what he was about to pull out is still in there, unless he needs something else by now
  const right = x => x && (hurt() ? x.kind === 'milk' : danger() ? x.kind === 'weapon' : x.kind === 'silly');
  return { choose(fill) { const out = forced || (right(kept) ? kept : pick()); forced = null; kept = out; const quick = danger(), n = quick ? 1 : Math.random() < .35 ? 2 : 1; const J = thrown.length ? thrown : Array.from({ length: n }, () => at(junk())); thrown = []; return { junk: J, out }; }, keep() { }, get next() { return kept; }, force(kind, id, ...j) { thrown = j.map(n => at(JUNK.find(x => x[0] === n))); const L = kind === 'weapon' ? WEAPONS[id] : SILLY.find(x => x[0] === id)?.slice(1); forced = { ...at([kind === 'weapon' ? 'weapons/' + id : id, ...L]), kind, gun: id }; }, lying,
    give(x) { kept = null; if (!x?.g) return; const g = x.g;
      if (x.kind === 'milk') { g.removeFromParent(); S.onEat?.(1); got('milk'); return; }
      if (x.kind === 'weapon') { g.removeFromParent(); const A = window.ARM; if (!A) return; wait = x.gun; A.ready(x.gun).then(() => { let n = 0; const go = () => { if (wait !== x.gun) return; if (A.wear(x.gun)) { if (x.gun !== 'milk') got('gun'); return; } if (++n > 40) return; setTimeout(go, 50); }; go(); }); return; }
      // the silly thing stays standing in the street, right where he lets go of it
      const s = Math.sin(P.yaw), c = Math.cos(P.yaw), p = V(P.pos.x - c * .75 + s * .35, 0, P.pos.z + s * .75 + c * .35); g.position.set(p.x, C.floor(p.x, p.z), p.z); g.rotation.set(0, P.yaw, 0); g.scale.setScalar(1); g.children[0].position.y = 0; say('sk_down', .6, 1.1); say('sk_tok', .6, .8); lying.push(g); while (lying.length > STAY) lying.shift().removeFromParent(); } };
}
