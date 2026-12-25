// street.html?night=1: the first round. The street is quiet and everything in it is a harmless thing. One after the other they are not.
// Which comes when, and where it waits as a thing. Santa has the cane; the big present drops the gatling, the nutcracker the glass balls, the snowman the string of lights for the roofs. At the end the lights come on, one house after another.
// One alone never gets near him: from the second time on they come in twos and threes, one from the front, one from behind.
import { Vector3 } from 'three';
import { U } from '../../pieces/corner/look.js';
import { hunt } from './hunt.js';
import { clamp } from './rig.js';
import { make } from '../kit.js';
import { split } from '../split.js';
// at: x, z, turn (and height where it hangs). wait: quiet seconds before it may wake. call: after so many more it comes by itself, wherever he is. drop: what falls out of it
export const ROUND = [
  { wait: 1.5, call: 7, who: [{ id: 'gnome', at: [2.35, -13.2, -.9] }] },
  { wait: 2.5, call: 8, who: [{ id: 'stocking', at: [-2.2, -11.2, .9], drop: 'cookie' }, { id: 'gnome', at: [2.2, -7.6, -1.2] }] },
  { wait: 3, call: 9, who: [{ id: 'wreath', at: [-4.02, -21.2, Math.PI / 2, 1.35], leap: [-1.3, -21.4], drop: 'cookie' }, { id: 'present', at: [1.5, -25.5, -.5], opt: { size: 1.25 }, drop: 'gatling' }] },
  { wait: 5, call: 6, who: [{ id: 'snake', at: [1.6, -36.5, -.4], drop: 'cookie' }, { id: 'gnome', at: [-1.9, -30.6, .5] }] },
  { wait: 4, call: 8, who: [{ id: 'nutcracker', at: [-1.9, -34.5, .5], drop: 'bauble' }] },
  { wait: 6, call: 1, who: [{ id: 'snowman', opt: { lite: 1 }, drop: 'grapple' }, { id: 'gnome', at: [2.2, -20.4, -.7] }] },
];
// the lamps at the end: x, height, z, reach
const LAMPS = [[-1.2, 4.6, -12.5, 9], [1.4, 4.6, -20, 9], [-1.4, 4.6, -28, 9], [1.4, 4.6, -36, 10]];
export async function night(S, r, cam, H, q) {
  split(S.scene);
  // from far away a sleeping one is its light version, the snowman the one everybody knows
  const man = S.man, twin = async e => { if (e.id === 'snowman') return man; const F = await make('monsters/' + e.id + '_far', null, e.opt), A = e.h.A.root; F.beast.hung = !!e.leap; F.beast.setState('asleep'); F.step(0, 0); F.root.position.copy(A.position); F.root.rotation.copy(A.rotation); F.root.visible = false; F.root.traverse(m => { m.userData.noShadow = true; }); S.scene.add(F.root); return F.root; };
  const waves = []; for (const w of ROUND) { const L = []; for (const m of w.who) { const e = { ...m, dead: false }; e.h = await hunt(S, r, cam, H, q, { id: m.id, spots: m.at && [m.at], opt: m.opt, leap: m.leap, hold: true, once: true, fell: f => { e.dead = true; e.t = 0; if (e.id === 'snowman') S.fall = { p: f.pos, t: 0 }; } }); e.far = await twin(e); L.push(e); } waves.push({ ...w, who: L, t: 0, on: false }); L.forEach(e => { e.w = waves.at(-1); }); }
  const all = waves.flatMap(w => w.who), P = H.P; let i = 0, quiet = 0, end = -1, held = q.has('opening'); const boss = all.find(e => e.id === 'snowman'), c0 = U.uC.value.map(c => c.clone()), w0 = U.uP.value.map(p => p.w), rc = U.uRC.value.map(c => c.clone()), slot = [], v = new Vector3();
  // on like an old tube: twice for a moment, then for good
  const tube = t => t < 0 ? 0 : t < .07 ? .8 : t < .19 ? .08 : t < .25 ? .9 : t < .42 ? .15 : clamp(.6 + (t - .42) * 1.2);
  function lights(dt) { end += dt; if (!slot.length) for (const l of LAMPS) { const k = U.uP.value.findIndex(p => p.x < -90); if (k < 0) break; U.uP.value[k].set(l[0], l[1], l[2], .001); slot.push([k, l]); }
    for (const n of [0, 1]) { const k = tube(end - n * .5); U.uC.value[n].copy(c0[n]).multiplyScalar(1 + .3 * k); U.uP.value[n].w = w0[n] * (1 + .7 * k); }
    slot.forEach(([k, l], n) => { const u = tube(end - 1.3 - n * .85); U.uP.value[k].w = Math.max(.001, l[3] * (u > 0 ? .75 + .25 * u : 0)); U.uC.value[k].set(1.2 * u, 1.08 * u, .82 * u); });
    U.uSelf.value = 1 + 1.1 * clamp((end - 1) / 5);
    U.uRC.value.forEach((c, n) => { c.copy(rc[n]); c.w *= 1 + .8 * tube(end - 1 - n * .35); }); }
  // for the opening (&opening=1): everything sleeps until begin(); look(0..1) slowly turns the head of the big snowman towards Santa
  const look = k => { const p = boss.h.foe.pos, a = Math.atan2(P.pos.x - p.x, P.pos.z - p.z) - boss.h.A.root.rotation.y; boss.h.A.beast.side = k * clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.35, 1.35); };
  return window.NIGHT = { waves, all, look, begin() { held = false; }, info: () => ({ i, end, awake: all.filter(e => !e.dead && e.h.info().state !== 'asleep').map(e => e.id), list: all.map(e => [e.id, e.dead ? 'dead' : e.h.info().state, +e.h.info().hp.toFixed(1)]) }),
    step(dt) { for (const e of all) { dt = e.h.step(dt); if (e.dead && e.t >= 0) { e.t += dt; if (e.t > .5) { e.t = -1; const p = e.h.foe.pos; if (e.drop) S.drop?.(e.drop, { x: p.x, z: p.z }, { x: P.pos.x - p.x, z: P.pos.z - p.z }); } }
        // far off and asleep, or long dead: not drawn
        const D = Math.hypot(e.h.foe.pos.x - P.pos.x, e.h.foe.pos.z - P.pos.z); const sleeps = !e.dead && e.h.info().state === 'asleep', far = sleeps && (D > 7.5 || e.far === man) && !(held && e === boss); { const turn = e === boss || waves.indexOf(e.w) <= i + 1; if (turn && !e.up && (e === boss || D > 14 || e.w === waves[i])) e.up = 1; e.far.visible = far && !!e.up && !(D > 24 && e.h.foe.h < 1.6); }
        // the street swallows the pieces: out of the picture at once, before his eyes they sink into the snow; the snowman stays, he is the end
        if (e.dead && !e.gone && (e.old = (e.old || 0) + dt) > 2) { v.set(e.h.foe.pos.x, 1, e.h.foe.pos.z).project(cam); const k = e === boss ? 0 : clamp((e.old - (e.id === 'nutcracker' ? 3.6 : 2.2)) / 1.1); e.y0 ??= e.h.A.root.position.y; e.h.A.root.position.y = e.y0 - k * k * 1.3; e.gone = k >= 1 || D > 14 || (D > 3 && (v.z > 1 || Math.abs(v.x) > 1.4)); } const vis = !far && !e.gone; e.vis = vis; if (e.h.A.root.visible !== vis) e.h.A.root.visible = vis; }
      if (held) return dt; const w = waves[i]; if (!w) { quiet += dt; if (quiet > 2.6) lights(dt); return dt; }
      if (!w.on) { quiet += dt; if (quiet < w.wait) return dt; w.on = true; w.t = 0; for (const e of w.who) if (e.h.foe.thing) { e.h.foe.thing = false; S.foes.push(e.h.foe); } }
      w.t += dt; const woke = w.who.some(e => e.dead || e.h.info().state !== 'asleep'); if (w.t > w.call || (w.who.length > 1 && woke && w.t > 1)) for (const e of w.who) e.h.foe.call = true;
      if (w.who.every(e => e.dead)) { i++; quiet = 0; while (waves[i]?.who.every(e => e.dead)) i++; } else if (!woke && w.t > w.call + 4 && waves[i + 1]) { waves.splice(i + 2, 0, w); w.on = false; w.t = 0; i++; quiet = 0; waves[i - 1] = { who: [], call: 0 }; }
      return dt; } };
}
