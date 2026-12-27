// THE BIG ONES COME APART WHILE THEY ARE BEATEN (Colin, Dec 25: "it was just taking hits but nothing was really happening to it, and then at the very end it just randomly crumbled ... as you're beating it up its pieces are deteriorating down to a skeletal robotic structure, and I think that's how these characters should work as well").
// After Cyanide's big robot: every blow does something to the piece nearest to it. First it is knocked loose and rattles, then it hangs by one corner, then it flies off, lies there and sinks into the snow. What is under it was built from the beginning.
// hitfeel.js calls blow() for every hit; the pieces are parts of the model and are listed here.
import * as T from 'three';
// Stages, in their order. to: share of his life at which the stage is over. pick: its pieces, the one nearest to the blow goes first, those with ! only when the others of the stage are gone. end: goes all at once when the stage is over (whoever has chapters of his own calls strip()).
// A piece: parts joined with +, then : and what it sounds like and breaks into
export const SHED = {
  // first what hangs on it (baubles, the bulbs two and three at a time), then the boughs, each round of them in two halves, and those over the mouth. What is left is a trunk with teeth. calm: it does not get faster for it. A part the model does not have is left out (not every tree has lights)
  tree: [
    { to: 0, calm: 1, pick: ['bb0', 'bb1', 'bb2', 'bb3', 'bb4', 'bb5', 'bb6', 'bb7', 'bb8', 'bb9'].map(n => n + ':glass').concat([0, 1, 2, 3].flatMap(i => [[0, 1, 2, 3], [4, 5, 6, 7, 8]].map(L => L.map(j => `lit${i}_${j}`).join('+') + ':glass')), ['price:cloth'], [0, 1, 2, 3, 4].flatMap(i => [`!b${i}l:bough`, `!b${i}r:bough`]), ['!lip1:bough', '!lip2:bough']) },
  ],
  nutcracker: [
    { to: .686, pick: ['ep0:tin', 'ep1:tin', 'mo1:wood', 'mo0:wood'], end: ['hat:wood', 'plate:tin'] },
    { to: .343, pick: ['cA:wood', 'cB:wood', 'cC:wood', 'hb:wood'], end: ['coatF:wood', 'coatB:wood', 'arm0:wood', 'lever:wood'] },
    { to: 0, pick: ['hs0:wood', 'hs1:wood', 'sl1+cu1:wood', 'tr0:wood', 'tr1:wood', '!fc+brow0+brow1+lid0+lid1:wood'] },
  ],
  // the snow comes off in lumps, his scarf goes too; at last the back of his head and his face. Hat and key stay to the end
  snowman: [
    { to: .3, pick: ['C0+bt0:snow', 'C1+bt1:snow', 'C2+hC:snow', 'U0+hU:snow', 'U1+bt2:snow', 'L0:snow', 'L1:snow', 'A0:snow', 'A1+bt3:snow', 'A2+hA:snow', 'scarf:cloth'] },
    { to: 0, pick: ['skb:snow', '!mask:snow'] },
  ],
  // twelve boards of snow, then the head of snow as well: coal, wire, a mangle on a clothes-horse
  hollow: [
    { to: .3, pick: [0, 1, 2, 3, 4, 5].flatMap(i => [`us${i}:snow`, `d${i}:snow`]).concat('scarf:cloth') },
    { to: 0, pick: ['tongue:cloth', 'sockA+sockB:cloth', '!mask:snow'] },
  ],
  // coat, scarf, hat, sleeves; then the horn loses its petals. A coat stand with a record in it goes on singing
  caroltall: [
    { to: .3, pick: ['fr:cloth', 'fl:cloth', 'back+belt:cloth', 'scarf:cloth', 'hat:cloth', 'sar+sbr:cloth', 'sal+sbl:cloth', 'skull:cloth', 'lamp:tin', 'book:wood'] },
    { to: 0, pick: ['q1+q2:tin', 'q5:tin', 'q7:tin'] },
  ],
  carolwireless: [
    { to: .25, pick: ['fr:cloth', 'fl:cloth', 'back+belt:cloth', 'scarf:cloth', 'hat:cloth', 'sar+sbr:cloth', 'sal+sbl:cloth'] },
    { to: 0, pick: ['w0:wood', 'aerial+skull:tin'] },
  ],
  carollittle: [
    { to: .3, pick: ['fr:cloth', 'fl:cloth', 'back+belt:cloth', 'scarf:cloth', 'hat:cloth', 'sar+sbr+sal+sbl:cloth'] },
    { to: 0, pick: ['skull+book:cloth'] },
  ],
};
// loose: blows until it flies even though his life says not yet, early: at most so many pieces too soon. shot: a shot loosens so much, steady: under steady fire the next one goes after so many seconds whatever his life says, but not in the last stage. tilt, lean: how it hangs after each blow. k, c: the spring it rattles on. walk: how much walking shakes it. hurry: so much faster is the bare skeleton. bomb: pieces at once. stop: pause when one flies. bones: in the last stage everything is gone after this share of it, then only the skeleton fights. lie, sink: seconds
export const WEAR = { loose: 3, early: 1, shot: .22, steady: .7, tilt: [0, .14, .42, .62], lean: [0, .08, .2, .3], k: 130, c: 3.2, walk: 1.1, hurry: .25, bomb: 3, stop: .05, bones: .85, lie: 9, sink: 2.2, fly: 1.15 };
const SOUND = { tin: ['ms_tin', .9, 1], wood: ['ms_woodbreak', .7, 1.35], snow: ['ms_plop', 1, .8], cloth: ['ms_box', .8, 1.1], glass: ['ms_bauble', .9, 1.1], bough: ['ms_twigs', 1, .8] }, CHIPS = { glass: ['glass'], bough: ['needle', 'needle', 'splinter', 'snow'], tin: ['chip'], wood: ['splinter', 'chip'], snow: ['snow', 'stone'], cloth: ['cloth', 'stuffing'] };
const GLASS = [0xc9402e, 0xe0a63c, 0xf6e6b4];
const R = Math.random, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), V = () => new T.Vector3(), v1 = V(), v2 = V(), q1 = new T.Quaternion(), q2 = new T.Quaternion(), Y = new T.Vector3(0, 1, 0);
const read = s => { const last = s[0] === '!', [n, m] = s.replace('!', '').split(':'); return { all: n.split('+'), n: n.split('+')[0], m: m || 'wood', last }; };
export function wear({ kind, A, foe, S, lose, keep }) {
  if (!SHED[kind]) return null; const there = p => { p.all = p.all.filter(n => A.parts[n]); p.n = p.all[0]; return !!p.n; }, plan = SHED[kind].map((s, i, L) => ({ from: i ? L[i - 1].to : 1, to: s.to, calm: s.calm, pick: s.pick.map(read).filter(there), end: (s.end || []).map(read).filter(there) }));
  let on = [], stage = 0, gone = 0, pause = 0, clock = 0, fell = 0; const at = V(), was = V(), centre = (p, o) => { const g = A.parts[p.n]; g.updateWorldMatrix(true, false); return o.copy(A.info[p.n].c).applyMatrix4(g.matrixWorld); };
  const fresh = () => { on = plan.map(s => s.pick.map(p => ({ ...p, l: 0, a: 0, v: 0, x: null, piv: null, off: false }))); stage = gone = pause = 0; }; fresh();
  const drop = (p, dir, f = WEAR.fly) => { if (p.off) return; p.off = true; fell = clock; centre(p, at); lose(p.all, dir, f, p.m); const [n, k, t] = SOUND[p.m]; A.say?.(n, k, t * (.92 + R() * .16)); S.shards?.(at, dir, p.m === 'bough' ? 16 : p.m === 'snow' ? 7 : 5, CHIPS[p.m], p.m === 'glass' ? GLASS : foe.bits, .8); S.drama?.off(kind, A, at, dir); pause = WEAR.stop; };
  // it gives way at the corner farther from the blow and turns about that one
  const loosen = (p, much, from) => { A.beast.torn = true; if (!p.x) { const g = A.parts[p.n], I = A.info[p.n]; centre(p, at); g.getWorldQuaternion(q1).invert(); p.x = V().set(at.x - foe.pos.x, 0, at.z - foe.pos.z).normalize().applyQuaternion(q1); p.y = V().copy(Y).applyQuaternion(q1); v1.crossVectors(p.y, p.x).normalize(); p.z = v1.clone(); const s = v2.subVectors(from, at).applyQuaternion(q1).dot(v1) > 0 ? -1 : 1; p.s = s; p.piv = V().copy(I.c).addScaledVector(p.y, I.h.y * .8).addScaledVector(v1, s * Math.max(I.h.x, I.h.z) * .6); } p.l = Math.min(WEAR.loose, p.l + much); p.v += (4 + R() * 5) * much * (R() < .5 ? -1 : 1); };
  const left = () => on[stage].filter(p => !p.off), next = (place, most = 9) => { let L = left(); if (L.some(p => !p.last)) L = L.filter(p => !p.last); L = L.filter(p => p.l < most); let b = null, d = 1e9; for (const p of L) { const q = centre(p, v2).distanceTo(place) - p.l * .12; if (q < d) { d = q; b = p; } } return b; };
  const strip = (i, dir) => { for (const p of on[i]) drop(p, dir, 1.3); for (const p of plan[i].end) drop({ ...p }, dir, 1.3); if (stage <= i && i < plan.length - 1) { stage = i + 1; gone = 0; } };
  return {
    fresh, strip,
    // glass that is still on it, one after the other as it dies
    pop(dir) { const p = left().find(p => p.m === 'glass'); if (p) drop(p, dir, 1.6); return !!p; },
    // a full barrel of lead: the piece nearest to it is gone at once, whatever his life says
    shed(place, dir) { const p = next(place); if (p) { gone++; drop(p, dir, 1.3); } return pause; },
    // share: how much of his life is left. own: he has chapters and ends them himself
    blow(place, dir, { shot, heavy, blast, share, own }) {
      pause = 0; if (!own) while (stage < plan.length - 1 && share <= plan[stage].to) strip(stage, dir);
      if (shot && stage < plan.length - 1) { if (clock - fell > WEAR.steady * 3) fell = clock; else if (clock - fell > WEAR.steady) { const p = next(place); if (p && !p.last) { gone++; drop(p, dir); } else fell = clock; } }
      const s = plan[stage], n = s.pick.length, due = Math.min(n, Math.floor(clamp((s.from - share) / (s.from - s.to), 0, 1) * (n + (s.end.length ? 1 : .6)) / (stage === plan.length - 1 ? WEAR.bones : 1)));
      let many = Math.max(due - gone, blast ? Math.min(WEAR.bomb, due + 2 - gone) : 0); if (shot) many = Math.min(many, 1); for (; many > 0; many--) { const p = next(place); if (!p) break; gone++; drop(p, dir); }
      /* what hangs already goes on hanging: then the next one gives way; when all hang, one flies */ const p = next(place, WEAR.loose - .01) || (shot ? null : next(place)); if (p) { const all = p.l >= WEAR.loose - .01; loosen(p, shot ? WEAR.shot : heavy ? 2 : 1, place); if (all || (p.l >= WEAR.loose - .01 && gone < due + WEAR.early)) { gone++; drop(p, dir); } } return pause; },
    // on top of whatever his body does by itself, before he is bent
    pose(dt) { clock += dt; const v = dt > 0 ? Math.min(6, was.distanceTo(foe.pos) / dt) : 0; was.copy(foe.pos); for (const p of on[stage]) { if (p.off || !p.x) continue; const i = Math.min(3, Math.floor(p.l + .01)), f = p.l - i, W = WEAR, to = W.tilt[i] + ((W.tilt[i + 1] ?? W.tilt[i]) - W.tilt[i]) * f, lean = W.lean[i] + ((W.lean[i + 1] ?? W.lean[i]) - W.lean[i]) * f; if (dt > 0) { p.v += (to - p.a) * W.k * dt + (R() - .5) * v * W.walk * p.l * dt * 60 * .25; p.v *= Math.exp(-W.c * dt); p.a += p.v * dt; }
        const g = A.parts[p.n]; keep(p.n); q1.setFromAxisAngle(p.x, -p.s * p.a).multiply(q2.setFromAxisAngle(p.z, lean + Math.abs(p.a - to) * .3)); v1.copy(p.piv).sub(v2.copy(p.piv).applyQuaternion(q1)).applyQuaternion(g.quaternion).multiply(g.scale); g.position.add(v1); g.quaternion.multiply(q1); } },
    // how bare he is in the last stage, 0 to 1
    get bare() { return stage < plan.length - 1 || plan[stage].calm ? 0 : on[stage].filter(p => p.off).length / on[stage].length; },
    info: () => ({ stage, gone: on.map(L => L.filter(p => p.off).length), loose: on[stage].filter(p => !p.off && p.l).map(p => p.n + p.l.toFixed(1)) }),
  };
}
