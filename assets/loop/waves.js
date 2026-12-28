// The toys of one night: three places along the street, one after the other, never all at once. They stand there as harmless things until he comes near; who does not come is fetched.
//   const W = waves(S, H, GO);  W.night(list);  W.step(dt);  W.end();  W.left = how many of tonight's are still whole;  W.i = which place
import { WAKE, MOST } from './plan.js';
export function waves(S, H, GO) {
  const P = H.P; let all = [], i = 0, t = 0, turn = 0;
  const make = w => { if (w.asked) return; w.asked = true; const mine = turn; (async () => { for (const [id, x, z, a] of w.who) { while (!GO.on || S.shut) { await new Promise(k => setTimeout(k, 200)); if (mine !== turn) return; } const h = await GO.wake(id, [x, z, a], { kind: { wake: WAKE, past: undefined, shy: 0 } }); if (mine !== turn) { h?.end(); return; } /* until its first frame it would take itself to be in the middle of the world, right before his gate */ if (h) { h.foe.pos.set(x, S.ground(x, z), z); w.h.push(h); } await new Promise(k => setTimeout(k, 60)); } w.ready = true; })().catch(e => console.warn('loop', e)); };
  const drop = h => { if (h.buried) return; const k = GO.L.findIndex(m => m.h === h); if (k >= 0) GO.L.splice(k, 1); h.foe.rec?.away?.(); h.end(); GO.count(); };
  const standing = () => all.reduce((n, w) => n + (w.asked ? w.who.length - w.h.filter(h => h.buried).length : 0), 0);
  const W = {
    get i() { return i; }, get all() { return all; }, get done() { return i >= all.length; }, get left() { return all.reduce((n, w) => n + w.who.length - w.h.filter(h => !h.foe.alive).length, 0); },
    night(list) { W.end(); all = list.map(w => ({ ...w, h: [], asked: false, ready: false, up: 0 })); i = 0; t = 0; if (all[0]) make(all[0]); },
    end() { turn++; for (const w of all) for (const h of w.h) drop(h); all = []; for (const k in S.heavy || {}) if (k.startsWith('loop')) delete S.heavy[k]; },
    step(dt, out) {
      all.forEach((w, a) => w.h.forEach((h, b) => { const k = 'loop' + a + b; if (S.heavy) { if (h.foe.alive) S.heavy[k] = [h.foe.pos.x, h.foe.pos.z, 1.5, 11500, 3]; else delete S.heavy[k]; } }));
      // sunk into the snow: what still lies there is a thing of its own (monsters/leftovers.js), the toy itself goes, or GO shows it again
      for (const w of all) for (const h of w.h) if (!h.foe.alive && !h.buried && h.A.beast.sunk) { h.buried = true; const k = GO.L.findIndex(m => m.h === h); if (k >= 0) GO.L.splice(k, 1); h.end(); GO.count(); }
      const w = all[i]; if (!w) return; if (out) t += dt; if (!w.ready) { if (standing() + w.who.length <= MOST) make(w); return; }
      const up = w.h.some(h => !h.foe.alive || h.info().state !== 'asleep'); if (up) w.up += dt; /* the next ones only come to stand there when there is room: the fallen count until the snow has them */ if (all[i + 1] && standing() + all[i + 1].who.length <= MOST) make(all[i + 1]);
      if (w.up > 1.6 || t > w.call) for (const h of w.h) h.foe.call = true;
      if (w.h.every(h => !h.foe.alive)) { i++; t = 0; } } };
  return W;
}
