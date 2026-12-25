// street.html?night=1: the first round. The street is quiet and everything in it is a harmless thing. One after the other they are not.
// Which comes when, and where it waits as a thing. Santa has the cane; the big present drops the gatling, the nutcracker the glass balls, the snowman the string of lights for the roofs. At the end the lights come on, one house after another.
// One alone never gets near him: from the second time on they come in twos and threes, one from the front, one from behind.
import { Vector3 } from 'three';
import { U } from '../../pieces/corner/look.js';
import { hunt } from './hunt.js';
import { HORDE } from './horde.js';
import { clamp } from './rig.js';
import { make } from '../kit.js';
import { dark } from './windows.js';
// at: x, z, turn (and height where it hangs). wait: quiet seconds before it may wake. call: after so many more it comes by itself, wherever he is. drop: what falls out of it
export const ROUND = [
  { wait: 1.5, call: 7, who: [{ id: 'gnome', at: [2.35, -13.2, -.9] }] },
  { wait: 2.5, call: 8, who: [{ id: 'stocking', at: [-2.2, -11.2, .9], drop: 'cookie' }, { id: 'gnome', at: [2.2, -7.6, -1.2] }] },
  { wait: 3, call: 9, who: [{ id: 'wreath', at: [-4.02, -21.2, Math.PI / 2, 1.35], leap: [-1.3, -21.4], drop: 'cookie' }, { id: 'present', at: [1.5, -25.5, -.5], opt: { size: 1.25 }, drop: 'gatling' }] },
  { wait: 5, call: 6, who: [{ id: 'snake', at: [1.6, -36.5, -.4], drop: 'cookie' }, { id: 'gnome', at: [-1.9, -30.6, .5] }] },
  { wait: 4, call: 8, who: [{ id: 'nutcracker', at: [-1.9, -34.5, .5], drop: 'bauble' }, { id: 'gnome', at: [2.1, -27.4, -.6] }] },
  { wait: 6, call: 1, who: [{ id: 'snowman', opt: { lite: 1 }, drop: 'grapple' }, { id: 'gnome', at: [2.2, -20.4, -.7] }] },
];
const CAROL = { wait: .5, call: 60, who: [{ id: 'caroltall', drop: 'grapple' }, { id: 'carolwireless' }, { id: 'carollittle' }] };
// the lamps at the end: x, height, z, reach
const LAMPS = [[-1.2, 4.6, -12.5, 9], [1.4, 4.6, -20, 9], [-1.4, 4.6, -28, 9], [1.4, 4.6, -36, 10]];
export async function night(S, r, cam, H, q, gate) {
  // from far away every one is its light version, in the same pose, awake, asleep or in pieces; the sleeping snowman is the one everybody knows
  // &snowman=1: the snowman that isn't one (hollow.js) takes the place of the other, and without the opening it starts right there
  const isn = q.has('snowman') && q.get('snowman') !== '0', big = e => e.id === 'snowman' || e.id === 'hollow', LIST = !isn ? ROUND.slice() : [...(q.has('opening') ? ROUND.slice(0, -1) : []), { wait: 2.5, call: 4, who: [{ id: 'hollow', drop: 'grapple' }, { id: 'gnome', at: [2.2, -20.4, -.7] }] }];
  // &carolers=1: three singers at a door (carolers.js, carolfight.js). Without the opening he starts far down the street and hears them
  const sing = q.has('carolers') && q.get('carolers') !== '0'; if (sing) LIST.splice(0, LIST.length, ...(q.has('opening') ? [...ROUND.slice(0, -1), CAROL, ROUND.at(-1)] : [CAROL])); if (sing && !q.has('opening') && !q.has('shot')) { H.P.pos.set(.6, 0, -24); H.P.yaw = 0; H.C.yaw = Math.PI; }
  const man = S.man, houses = dark(S, q.has('opening')), twin = async e => { const F = await make('monsters/' + e.id + '_far', null, big(e) ? undefined : e.opt), A = e.h.A.root; F.beast.hung = !!e.leap; F.beast.setState('asleep'); F.step(0, 0); F.root.position.copy(A.position); F.root.rotation.copy(A.rotation); F.root.visible = false; F.root.traverse(m => { m.userData.noShadow = true; /* its parts go along with the other one, the ball that says whether it is in the picture did not: it vanished as soon as the place where it had slept was out of sight */ m.frustumCulled = false; }); S.scene.add(F.root); const pairs = Object.keys(F.parts).filter(n => e.h.A.parts[n]).map(n => [F.parts[n], e.h.A.parts[n]]); e.h.foe.feel.paint(F.meshes); F.pose = () => { A.updateMatrixWorld(true); for (const [f, a] of pairs) { f.matrixAutoUpdate = f.matrixWorldAutoUpdate = false; f.matrixWorld.copy(a.matrixWorld); } }; return F; };
  const waves = []; for (const w of LIST) { const L = []; for (const m of w.who) { const e = { ...m, dead: false }; if (gate) await gate(m.id); e.h = await hunt(S, r, cam, H, q, { id: m.id, spots: m.at && [m.at], opt: m.opt, leap: m.leap, hold: true, once: true, unlit: w !== LIST.at(-1) || m !== w.who.at(-1), fell: f => { e.dead = true; e.t = 0; if (e.id === 'snowman') S.fall = { p: f.pos, t: 0 }; } }); e.light = await twin(e); e.far = big(e) ? man : e.light.root; L.push(e); } waves.push({ ...w, who: L, t: 0, on: false }); }
  const all = waves.flatMap(w => w.who), P = H.P; let i = 0, quiet = 0, end = -1, held = q.has('opening'); const boss = all.find(big), c0 = U.uC.value.map(c => c.clone()), w0 = U.uP.value.map(p => p.w), rc = U.uRC.value.map(c => c.clone()), slot = [], v = new Vector3();
  // on like an old tube: twice for a moment, then for good
  const tube = t => t < 0 ? 0 : t < .07 ? .8 : t < .19 ? .08 : t < .25 ? .9 : t < .42 ? .15 : clamp(.6 + (t - .42) * 1.2);
  function lights(dt) { end += dt; if (!slot.length) for (const l of LAMPS) { const k = U.uP.value.findIndex(p => p.x < -90); if (k < 0) break; U.uP.value[k].set(l[0], l[1], l[2], .001); slot.push([k, l]); }
    for (const n of [0, 1]) { const k = tube(end - n * .5); U.uC.value[n].copy(c0[n]).multiplyScalar(1 + .3 * k); U.uP.value[n].w = w0[n] * (1 + .7 * k); }
    slot.forEach(([k, l], n) => { const u = tube(end - 1.3 - n * .85); U.uP.value[k].w = Math.max(.001, l[3] * (u > 0 ? .75 + .25 * u : 0)); U.uC.value[k].set(1.2 * u, 1.08 * u, .82 * u); });
    U.uSelf.value = 1 + 1.1 * clamp((end - 1) / 5); houses.wake(end - .6);
    U.uRC.value.forEach((c, n) => { c.copy(rc[n]); c.w *= .3 + 1.5 * tube(end - 1 - n * .35); }); }
  let off = q.has('opening') ? 0 : 9; const shine = k => U.uRC.value.forEach((c, n) => { c.w = rc[n].w * k; }); if (off) shine(.3);
  // for the opening (&opening=1): everything sleeps until begin(), then the lit houses go out one after another, from far away towards him; look(0..1) slowly turns the head of the big snowman towards Santa
  const look = k => { const p = boss.h.foe.pos, a = Math.atan2(P.pos.x - p.x, P.pos.z - p.z) - boss.h.A.root.rotation.y; boss.h.A.beast.side = k * clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.35, 1.35); };
  return window.NIGHT = { waves, all, look, begin() { held = false; off = .001; }, info: () => ({ i, end, awake: all.filter(e => !e.dead && e.h.info().state !== 'asleep').map(e => e.id), list: all.map(e => [e.id, e.dead ? 'dead' : e.h.info().state, +e.h.info().hp.toFixed(1)]) }),
    step(dt) { const busy = all.some(e => !e.dead && e.h.info().state !== 'asleep'); for (const e of all) { dt = e.h.step(dt); if (e.dead && e.t >= 0) { e.t += dt; if (e.t > .5) { e.t = -1; const p = e.h.foe.pos; if (e.drop) S.drop?.(e.drop, { x: p.x, z: p.z }, { x: P.pos.x - p.x, z: P.pos.z - p.z }); } }
        if (e.h.foe.pos.y < -50) { e.light.root.visible = false; e.vis = undefined; continue; }
        // the light version from 8.5 m on, asleep from 4.6 m, in pieces while they still fly (HORDE.light in horde.js), so that nobody sees it change; long dead: not drawn
        const three = e.id.startsWith('carol'), D = Math.hypot(e.h.foe.pos.x - P.pos.x, e.h.foe.pos.z - P.pos.z); const st = e.h.info().state, sleeps = !e.dead && st === 'asleep', keep = e.id === 'hollow', calm = keep && e.h.A.beast.done && !e.h.A.beast.bits, plain = e === boss && (sleeps || calm) && !held && (keep ? D > 13 : D < 13), reach = held ? (e === boss ? 99 : 0) : keep || three ? 15 : (sleeps ? (busy ? 2.8 : 4.6) : e.dead && e.old > (e === boss || e.id === 'stocking' ? 2 : HORDE.light) ? (e === boss || e.id === 'stocking' ? 1.2 : -1) : 8.5) + (e.low ? -.4 : .4), far = plain || D > reach; e.low = far; const show = far && !plain && !e.gone && !(sleeps && D > 24 && e.h.foe.h < 1.6); if (show && (!sleeps || !e.light.root.visible)) e.light.pose(); e.light.root.visible = show; if (e === boss) { man.visible = plain; if (calm && !e.back) { e.back = true; man.position.set(e.h.foe.pos.x, e.h.foe.pos.y, e.h.foe.pos.z); man.rotation.y = e.h.A.root.rotation.y + e.h.A.beast.yaw; } }
        // the street swallows the pieces: out of the picture at once, before his eyes they sink into the snow; the snowman stays, he is the end
        if (e.dead && !keep && !three && !e.gone && (e.old = (e.old || 0) + dt) > 2) { v.set(e.h.foe.pos.x, 1, e.h.foe.pos.z).project(cam); const k = e === boss ? 0 : clamp((e.old - (e.id === 'nutcracker' ? 3.6 : 2.2)) / 1.1); e.y0 ??= e.h.A.root.position.y; e.h.A.root.position.y = e.y0 - k * k * 1.3; e.gone = k >= 1 || D > 14 || (D > 3 && (v.z > 1 || Math.abs(v.x) > 1.4)); } const vis = !far && !e.gone; if (vis !== e.vis) e.h.A.root.visible = e.vis = vis; }
      if (held) return dt; if (off < 9) { off += dt; houses.sleep(off); shine(1 - .7 * clamp(off / 4)); } const w = waves[i]; if (!w) { quiet += dt; if (quiet > 2.6) lights(dt); return dt; }
      if (!w.on) { quiet += dt; if (quiet < w.wait) return dt; w.on = true; w.t = 0; for (const e of w.who) if (e.h.foe.thing) { e.h.foe.thing = false; S.foes.push(e.h.foe); } }
      w.t += dt; const woke = w.who.some(e => e.dead || e.h.info().state !== 'asleep'); /* the second one follows, never both in the same breath */ w.first = woke ? (w.first || 0) + dt : 0; if (w.t > w.call || (w.who.length > 1 && woke && w.first > 2.4 && !w.who[0].id.startsWith('carol'))) for (const e of w.who) e.h.foe.call = true;
      if (w.who.every(e => e.dead)) { i++; quiet = 0; while (waves[i]?.who.every(e => e.dead)) i++; } else if (!woke && w.t > w.call + 4 && waves[i + 1]) { waves.splice(i + 2, 0, w); w.on = false; w.t = 0; i++; quiet = 0; waves[i - 1] = { who: [], call: 0 }; }
      return dt; } };
}
