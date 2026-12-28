// THE PRESENT WITH TEETH, on its six broken toy legs: three of them on the road, three in the air
import { GIANT as G, KIND } from './numbers.js';
import { lerp, sm, rnd } from './chaser.js';
const LIMBS = [0, 1, 2, 3, 4, 5].map(i => 'leg' + i), DUTY = .52, REACH = .46;
// when a leg is on the ground: front left with middle right with hind left, then the others; nothing quite at the same moment
const PH = [0, .5, .54, .04, .10, .60];
export const spider = () => ({ id: 'present', opt: { snow: 0 }, limbs: LIMBS, ways: ['roll', 'leap'], skip: /^(stalk|low\d|up\d|to\d)/, ...KIND.spider, aim: { ...Object.fromEntries(LIMBS.map(n => [n, n + 'l'])), head: 'eye0' }, right: n => +n.slice(-1) % 2 === 1,
  zones: { ...Object.fromEntries(LIMBS.map(n => [n, { shell: [n + 'f'], end: [n + 'l', n + 'u'] }])), head: { shell: ['loopL', 'tailR', 'loopR', 'tailL', 'bow', 'lid'], end: [] }, body: { shell: ['tag', 'fbow', 'dang', 'key', 'left', 'right', 'back'], end: [] } },
  whose: n => /^leg/.test(n) ? n.slice(0, 4) : n === 'wheel' ? 'leg0' : /^(lid|bow|loop|tail|up|eye)/.test(n) ? 'head' : 'body',
  setup(M) { M.b.up(); M.beat = 0; }, foot: (M, n, o) => o.copy(M.b.legs[+n.slice(-1)].p), mouth(M, open, kick) { const S = M.b.S; S.lid.k = open ? 170 : 420; S.lid.to = open ? 1.05 : .12; S.lid.v = open ? 6 : kick ? -26 : -14; S.bow.v += open ? -5 : 9; }, jolt(M, w) { const S = M.b.S; S.roll.v += rnd(-1, 1) * 1.5; S.h.v -= .3; S.bow.v += 3; S.tag.v += 3; if (w === 'head') S.lid.v += 2; },
  pose(M, dt, t) { const { b } = M, S = b.S, H = b.H, run = M.state === 'run', k = M.k; b.state = 'go'; b.keySpin = run ? 14 : 14 * Math.exp(-M.t * 2);
    let left = 0, right = 0, front = 0; for (const l of b.legs) { const n = 'leg' + l.i; if (M.lost(n)) { l.side > 0 ? right++ : left++; front += Math.cos(l.a); } }
    // it hangs down where a leg is missing, and rocks from three legs to the other three
    S.h.to = lerp(H + .36 + Math.abs(Math.sin(M.ph * 6.2832)) * .07 - M.limp * .10, H - .02, k); S.roll.to = (run ? 1 : .4) * (left - right) * .13 + Math.sin(M.ph * 6.2832) * .07 * (1 - k) - M.side * k * .35; S.pitch.to = lerp(.10 + front * .10 + Math.sin(M.ph * 12.566) * .04, .28, k); S.rise.to = .12; S.key.to = 1; S.sx.to = S.sz.to = 0; if (!run) S.lid.to = 1.2; if (M.shut) { S.h.set(H); S.lid.set(0); S.rise.set(-.12); S.key.set(0); S.pitch.set(0); S.roll.set(0); }
    for (const l of b.legs) { const u = M.stride('leg' + l.i, PH[l.i], DUTY), R = REACH * (.8 + .2 * Math.abs(Math.cos(l.a))); let z, y = 0; if (u < DUTY) z = lerp(R, -R, u / DUTY); else { const f = (u - DUTY) / (1 - DUTY); z = lerp(-R, R, sm(0, 1, f)); y = Math.sin(Math.PI * f) * .30; } if (M.air) { z *= .3; y = .25; } l.out = M.shut ? 0 : M.come?.way === 'roll' ? Math.min(1, (l.out || .05) + dt * 7) : 1; l.k = 1; l.sw = u < DUTY ? 1 : (u - DUTY) / (1 - DUTY); l.p.set(l.home.x * 1.05, y, l.home.z + z);
      if (!run) { const w = .10 + .30 * Math.abs(Math.sin(M.t * 7 + l.i * 2)) * Math.exp(-M.t * 1.2); l.p.x = lerp(l.p.x, l.home.x * 1.35, k); l.p.y = lerp(l.p.y, w, k); l.p.z = lerp(l.p.z, l.home.z * 1.1 - .3, k); } }
    const N = b.glow.length; b.glow.forEach((g, i) => { const on = run && !M.shut && (M.hurt > 0 ? Math.sin(t * 70 + i) > 0 : b.lamps('go', t, i, N)); b.glow[i] += (+on - g) * (1 - Math.exp(-(on ? 40 : 14) * dt)); }); b.pose(dt, t, M.d < 11 && run ? .008 : 0); } });
