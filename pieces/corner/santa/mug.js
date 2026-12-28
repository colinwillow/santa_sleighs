// HIS FACE MOVES BY ITSELF (Colin, Dec 28, on the new head: "great!"). He is a tired grump: his mouth is shut and his brows lie still, unless something happens. Everything small.
//   B.mug.step(dt)   every frame (hat.js, beard, which every page that shows him runs)      B.mug.sleep = true: eyes shut, he breathes through his mouth
//   const J = B.mug.jaw();  J.set(open 0..1, chew 0..1)  somebody feeds him   J.lips(p, n) = where his lips are in the world and which way they look   J.ear(side, p, n) = his ear (1 left, -1 right)
import * as T from 'three';
import { SAYS } from '../../../assets/says.js';
import { studio, EAR } from '../../../assets/sound.js';
// all openings as in head.js: -1 shut, 0 a finger, 1 wide. talk: at his loudest word, grunt: at his loudest noise; hurt: when he is hit and how long, big: the same on a heavy blow; drink: round the neck of the bottle; snore: shut to open with his breath, breaths a second; chew: how far down
const FACE = { talk: .30, grunt: -.18, hurt: [.62, .42], heavy: [1, .6], big: [.12, .30], drink: -.30, yawn: 1, snore: [-.80, -.38, .27], chew: -.10, open: 26, shut: 15,
  // brows: he strikes, he is struck, he speaks, he sleeps; ask: one goes up when others talk and talk: [that one, the other one], after so many seconds, for so long, and rest until the next
  strike: -.55, struck: .55, say: -.22, asleep: -.12, ask: [.95, -.30], after: 1.1, hold: [1.4, 2.6], rest: [3.5, 7], brow: 11 };
// in the axes of his head: the middle of the open mouth, a little below the teeth; his ear: out to the side, height, forwards
const AT = { lips: [0, -.086, .172], /* his two lips in the middle: the upper one stays, the lower one shut, a finger open, wide; and how far ahead */ gap: [-.045, -.051, -.080, -.120, .156], ear: [.168, .012, .010] };
const c01 = x => Math.min(1, Math.max(0, x)), sm = (x, a, b) => { x = c01((x - a) / (b - a)); return x * x * (3 - 2 * x); }, near = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), among = ([a, b]) => a + Math.random() * (b - a);
export function mug(B) {
  const head = B.bones.mixamorig_Head, N = B.newhead, fed = [], q = new T.Quaternion(); let open = -1, left = 0, right = 0, lids = 0, t = 0, hurt = 9, heavy = false, sore = false, blow = '', big = 9, heard = 0, up = 0, rest = 0, side = 1;
  // somebody else has the word near him: the mailman, a scene with others (their files say so)
  const others = () => !SAYS.on && !!(window.EDDIE?.on || document.body.dataset.karen || (EAR.talk || 0) > (studio()?.ac.currentTime ?? 1e9));
  const M = { sleep: false, yawn: 0, want: null, get open() { return open; },
    jaw() { const me = { open: 0, chew: 0 }; fed.push(me); return { set(o, c = 0) { me.open = o; me.chew = c; }, lips(p, n) { head.updateWorldMatrix(true, false); head.getWorldQuaternion(q); p.set(...AT.lips).applyMatrix4(head.matrixWorld); n?.set(0, .16, 1).normalize().applyQuaternion(q); return p; }, 
      // round something he drinks from: the middle between his two lips as they are now; gives back how far they are apart, in metres of his head
      glass(tip, d, k) { head.updateWorldMatrix(true, false); const m = im.copy(head.matrixWorld).invert(); gl.k = k; gl.tip.copy(tip).applyMatrix4(m); gl.d.copy(d).transformDirection(m); },
      gap(p) { const [u, a, b, c, z] = AT.gap, l = open < 0 ? b + (a - b) * -open : b + (c - b) * open; head.updateWorldMatrix(true, false); p.set(0, (u + l) / 2, z).applyMatrix4(head.matrixWorld); return u - l; }, ear(s, p, n) { head.updateWorldMatrix(true, false); head.getWorldQuaternion(q); p.set(s * AT.ear[0], AT.ear[1], AT.ear[2]).applyMatrix4(head.matrixWorld); n?.set(s, 0, .12).normalize().applyQuaternion(q); return p; } }; },
    step(dt) { if (!(dt > 0)) return; dt = Math.min(dt, .1); t += dt; const F = window.FIGHT, H = B.mug.H, i = F?.info?.() || {}, now = i.now || '';
      // what happens to him
      const s = !!F?.sore; if (s && !sore) { hurt = 0; heavy = !!i.big; } sore = s; hurt += dt; if (now && now !== blow && /smash|haymaker|belly|spin|gunS|hammer|giant|slam/i.test(now)) big = 0; blow = now; big += dt;
      let o = -1, l = 0, r = 0, shut = 0; const loud = SAYS.loud;
      if (loud > .03) { const k = loud ** .8, top = SAYS.grunt ? FACE.grunt : FACE.talk; o = -1 + (1 + top) * k; l = r = FACE.say * k; }
      { const [a, b] = FACE.big, k = 1 - sm(big, b * .5, b); if (k > 0) o = Math.max(o, -1 + (1 + a) * k); } { const [a, b] = heavy ? FACE.heavy : FACE.hurt, k = 1 - sm(hurt, b * .5, b); if (k > 0) { o = Math.max(o, -1 + (1 + a) * k); l = r = FACE.struck * k; } }
      if ((now || F?.aim > .3) && hurt > .5) l = r = FACE.strike;
      if (H?.life?.drinks) o = Math.max(o, FACE.drink); if (H?.drink?.at > .7 && H.drink.at < 4.1) o = Math.max(o, FACE.drink);
      const Y = H?.M?.yawns; let y = M.yawn; if (Y?.on) { const x = Y.t / Y.len; y = Math.max(y, sm(x, .16, .42) * (1 - sm(x, .60, .80))); } if (y > .01) { o = Math.max(o, -1 + (1 + FACE.yawn) * y); l = Math.max(l, .8 * y); r = Math.max(r, .8 * y); shut = Math.max(shut, .9 * sm(y, .3, .9)); }
      if (M.sleep) { const [a, b, hz] = FACE.snore; o = Math.max(o, a + (b - a) * (.5 - .5 * Math.cos(t * hz * 6.2832))); l = r = FACE.asleep; shut = 1; }
      for (const f of fed) { if (f.open > .02) o = Math.max(o, -1 + 2 * f.open); else if (f.chew > .02) o = Math.max(o, -1 + (1 + FACE.chew) * f.chew); }
      // one of them talks and talks
      const calm = !now && hurt > 1 && !M.sleep && y < .01; heard = calm && others() ? heard + dt : 0; rest -= dt; if (up > 0) { up -= dt; if (up <= 0) { rest = among(FACE.rest); side = -side; } } else if (heard > FACE.after && rest <= 0) up = among(FACE.hold); if (!calm) up = 0; if (up > 0) { const [a, b] = FACE.ask; if (side > 0) { l += a; r += b; } else { r += a; l += b; } }
      const W = M.want; /* for a picture or a scene that wants its own face */ if (W) { o = W.open ?? o; l = W.left ?? l; r = W.right ?? r; shut = W.lids ?? shut; }
      open = near(open, o, o > open ? FACE.open : FACE.shut, dt); left = near(left, l, FACE.brow, dt); right = near(right, r, FACE.brow, dt); lids = near(lids, shut, 9, dt); N.set({ open, left, right }); N.glass?.(gl.tip, gl.d, /* a scene that shuts his mouth has taken the bottle away */ M.want?.open < 0 ? 0 : gl.k); gl.k = 0; N.lids(lids < .03 ? 0 : lids > .97 ? 1 : lids); } };
  const gl = { k: 0, tip: new T.Vector3(), d: new T.Vector3() }, im = new T.Matrix4(); return M;
}
