// The title screen: street.html?title=1. The sign over the real street, its light, and the camera that looks at it.
import * as T from 'three';
import { U, bakeShadow } from '../look.js';
import { solids as hits } from '../solids.js';
import { sign, AT, YAW } from './sign.js';
import { uL } from './neon.js';
import { gag, VICTIM } from './gag.js';
import { company } from './company.js';
import { VIEW } from './data.js';
import { blocks, seen } from './blocks.js';
import { starter, sparks, clunk } from './start.js';
import { tap } from './tap.js';
// what the sign's light falls on: x, y, z, reach (the street shader's free lamps 2 to 5) and how it colours things
const POOL = [
  { w: 0, p: [-.8, 6.8, -7.75], r: 2.1, c: [.98, .70, .58] }, { w: 1, p: [-.6, 5.3, -7.55], r: 2.5, c: [1.05, .90, .58] }, { w: 2, p: [-1.1, 3.7, -7.75], r: 2.2, c: [.98, .68, .55] }, { w: -1, p: [-.9, 2.5, -7.7], r: 3.7, c: [1.02, .80, .60] },
];
// while the title stands, the last of them shines into Santa's face instead: from him, reach, colour
const FACE = { p: [-.55, 1.72, 1.25], r: 1.75, c: [1.22, 1.04, .86] };
// S.at: how far the whole street was moved (pieces/town/signstreet.js). quiet: he does not start here, the sign only stands there and burns
export async function title(S, r, cam, H, quiet = false) {
  const [OX, OZ] = S.at || [0, 0], TOWN = !!S.at; let mine = !TOWN;
  const had = hits.length, G = await sign(S.scene); if (TOWN) for (const s of hits.splice(had)) S.solids.push(Object.assign(s, { x: s.x + OX, z: s.z + OZ })); const joke = gag(), W = G.words.find(w => w.text === VICTIM[0]), bad = W ? W.ids[W.text.replace(/ /g, '').indexOf(VICTIM[1])] : -1, BL = TOWN ? { show() { } } : blocks(S), C = company(S, H), v = uL.value, hold = {}, R = Math.random, n = 32, dip = new Float32Array(n), wait = Float32Array.from({ length: n }, () => 1 + R() * 9); const face = new T.Vector3(), snd = sparks(new T.Vector3(AT[0] + OX, 4, AT[2] + OZ), cam); let t = 0, still = false, up = 0, busy = false;
  const all = G.words.flatMap(w => w.ids), base = i => hold[i] ?? 1;
  // small irregular flickers: now and then one tube dips for a moment
  function lights(dt) {
    t += dt; for (const i of [...all, G.moon]) { if (!still) { wait[i] -= dt; if (wait[i] < 0) { dip[i] = .35 + R() * .5; wait[i] = R() < .35 ? .05 + R() * .12 : 3 + R() * 14; } dip[i] *= Math.exp(-14 * dt); } v[i] = base(i) * (still ? 1 : 1 - dip[i] - .03 * Math.sin(t * 47 + i * 5.1)); }
    if (!still && bad >= 0) { const g = joke.step(dt); if (joke.busy) v[bad] = base(bad) * g; if (joke.busy && !busy) snd.play(.7); busy = joke.busy; }
    G.bulbs.forEach((i, k) => { const on = still ? 1 : (Math.floor(t * 2.6) + k) % 3 ? 1 : .28; v[i] = base(i) * (still ? on : v[i] + (on - v[i]) * (1 - Math.exp(-22 * dt))); });
    if (!mine) return; const lit = k => { const q = G.words[k].ids; return q.reduce((s, i) => s + v[i], 0) / q.length; }, L = [lit(0), lit(1), lit(2)], mean = (L[0] + L[1] * 1.4 + L[2]) / 3.4;
    POOL.forEach((p, k) => { const f = p.w < 0 ? mean : L[p.w]; U.uC.value[2 + k].set(...p.c).multiplyScalar(f); U.uP.value[2 + k].w = f < .05 ? .01 : p.r * (.82 + .18 * f); });
    // his own light goes out as the camera leaves, then the last lamp shines on the road again
    const q = U.uP.value[5], P = POOL[3], k = A.on ? 0 : Z.k, on = k < .42 ? Math.max(0, 1 - k / .2) : (k - .42) / .58; if (k < .42) { q.x = face.x; q.y = face.y; q.z = face.z; q.w *= FACE.r / P.r; } else q.set(P.p[0] + OX, P.p[1], P.p[2] + OZ, q.w); U.uC.value[5].set(...(k < .42 ? FACE.c : P.c).map(c => c * mean * on));
  }
  G.group.position.set(OX, 0, OZ); if (TOWN) G.group.name = 'sign', C.stuff.name = 'signthings', S.sign && (S.sign.board = G.group), G.group.traverse(m => { m.userData.noShadow = 1; }); const pools = () => POOL.forEach((p, k) => U.uP.value[2 + k].set(p.p[0] + OX, p.p[1] + (p.w < 0 ? 0 : up), p.p[2] + OZ, p.r)); if (mine) pools(); U.uTX = { value: G.road }; U.uTB = { value: new T.Vector4(AT[0] + OX, 0, AT[2] + OZ, YAW) }; U.uL = uL; S.road.material.defines = { ...S.road.material.defines, SIGN: 1 }; S.road.material.needsUpdate = true;
  // the frame (numbers: data.js)
  function look() { if (!A.on) return; const a = innerWidth / innerHeight, w = VIEW(a), near = .08, h = near / w.f, W = h * a, hy = w.hy - w.f * Math.tan(w.tilt); cam.projectionMatrix.makePerspective(-W * w.hx, W * (1 - w.hx), h * hy, -h * (1 - hy), near, 400); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.position.set(w.p[0] + OX, w.p[1], w.p[2] + OZ); cam.rotation.set(w.tilt, 0, 0);
    if (!C.place(w.him[0] + OX, w.him[1] + OZ, w.him[2])) return; C.man(w.man); G.group.position.y = up = w.up; U.uTB.value.y = w.up; if (mine) POOL.forEach((p, k) => { U.uP.value[2 + k].y = p.p[1] + (p.w < 0 ? 0 : w.up); });
    face.set(w.him[0] + FACE.p[0] + OX, FACE.p[1], w.him[1] + FACE.p[2] + OZ); shadows(); }
    // the shadows once more, for the milk and the snowman's new place
  // seen from down the street it is drawn in its simpler form (afar.js)
  (S.distant ||= new Set()).add(G.group);
  function shadows() { if (TOWN) { window.PLACE?.shade?.(); return; } const g = G.group.visible, h = H.B.root.visible; G.group.visible = H.B.root.visible = false; BL.show(null);  U.uSh.value.dispose(); S.scene.updateMatrixWorld(true); bakeShadow(r, S.scene); G.group.visible = g; H.B.root.visible = h; }
  // the tap: everything dips for a moment, the sign jolts, the houses behind come back
  const Z = quiet ? { on: false, k: 1, step() { }, go() { }, skip() { } } : starter(H, cam, r.domElement, () => { A.on = false; since = 0; snd.open(); dispatchEvent(new Event('santa-go')); });
  // the snowman goes back to his place by the porch, but only while nobody is looking at either place
  const fr = new T.Frustum(), ball = new T.Sphere(), sees = (x, y, z, q) => fr.intersectsSphere(ball.set(ball.center.set(x, y, z), q)); let home = false;
  // every frame: only the blocks in view, and the neon only from the side it shines to
  const M = new T.Matrix4(), box = new T.Box3(), neon = G.group.children.filter(o => o.userData.neon), sx = Math.sin(YAW), cz = Math.cos(YAW);
  // at the wheel the camera stands behind the car and higher than his head: when the sign comes between them it would be all there is to see
  const between = () => { const p = H.P.pos, z = AT[2] + OZ, a = cam.position.z - z, b = p.z - z; return Math.abs(cam.position.x - AT[0] - OX) < 6 && (a * b < 0 || Math.abs(a) < 3 || Math.abs(b) < 1.5 && Math.abs(a) < 12); };
  let small5 = false, gone = false; const own = () => { const l = new Set(); G.group.traverse(m => { for (const k of [].concat(m.material || [])) { for (const n in k) if (k[n]?.isTexture) l.add(k[n]); for (const n in k.uniforms || {}) { const t = k.uniforms[n]?.value; if (t?.isTexture) l.add(t); } } }); return [...l].filter(t => /\/sign\.webp/.test(t.image?.src || t.image?.currentSrc || t.name || '')); };
  function show() { cam.updateMatrixWorld(); M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); BL.show(M, cam.position); if (A.on) for (const o of S.rear.children) if (o.userData.box) o.visible = false; box.min.set(AT[0] + OX - 4.3, -.3, AT[2] + OZ - 1.9); box.max.set(AT[0] + OX + 4.3, 8.9 + up, AT[2] + OZ + 2.1); G.group.visible = seen(box, M) && (!S.sign || S.sign.shown && !S.sign.small /* then it is in the street's far shape (town/signfar.js), and the crate at its foot is a dot */) && !(TOWN && window.DRIVE?.riding?.() && between()); const front = (cam.position.x - AT[0] - OX) * sx + (cam.position.z - AT[2] - OZ) * cz > .1; for (const o of neon) o.visible = front; if (S.sign && small5 !== !!S.sign.small) { small5 = !!S.sign.small; C.stuff.visible = !small5; }
    /* far away and out of the picture its own pictures leave the phone's memory; they come back by themselves when it is seen again */ if (!TOWN) return; if (G.group.visible) gone = false; else if (!gone && !A.on && (cam.position.x - AT[0] - OX) ** 2 + (cam.position.z - AT[2] - OZ) ** 2 > 1600) { gone = true; for (const t of own()) t.dispose(); } }
  function tidy() { if (home || Z.on) return; fr.setFromProjectionMatrix(M);
 const m = S.man.position, d = Math.hypot(H.P.pos.x - OX + 5.02, H.P.pos.z - OZ + 11.1); if (d < 2.2 || sees(m.x, 1.3, m.z, 1.9) || sees(OX - 5.02, 2.2, OZ - 11.1, 3)) return; home = true; C.man(null); shadows(); }
  let since = 9, slump = 1;
  const A = { on: !quiet, quiet, /* the street has been laid, or somebody has moved him: once more under the sign */ again() { C.stuff.position.x = 1e9; look(); }, /* the lamps are the street's, or somebody else's */ lamps(on) { mine = on; if (on) pools(); }, G, C, Z, joke, v, hold, home: () => home, settle() { if (!home) { home = true; C.man(null); shadows(); } }, set still(x) { still = x; }, letter(word, k, x) { const i = G.ids[word][k]; if (x === undefined) delete hold[i]; else hold[i] = x; }, step(dt) {
    since += dt; lights(dt); const d = clunk(since); if (d !== 1) for (let i = 0; i < v.length; i++) v[i] *= d; G.group.position.y = up - (since < 1 ? .07 * Math.exp(-7 * since) * Math.sin(since * 34) : 0);
    A.hands?.step(); if (A.on) { C.step(dt); H.B.hide(false); H.B.ghost(0); if (!window.FREE) look(); show(); return; }
    if (slump > 0) { slump = Math.max(0, slump - dt / .85); C.ease(slump * slump * (3 - 2 * slump)); } C.step(dt); Z.step(dt); show(); tidy(); } };
  window.TITLE = A; if (quiet) { home = true; slump = 0; C.ease(0); C.stuff.position.set(.36 + OX, S.ground(.36 + OX, OZ - 3.2), -3.2 + OZ); up = 1.15; G.group.position.y = up; U.uTB.value.y = up; if (mine) pools(); } else { if (TOWN) A.hands = await (await import('./hands.js')).hands(S, H, A); look(); tap(A); } return A;
}
