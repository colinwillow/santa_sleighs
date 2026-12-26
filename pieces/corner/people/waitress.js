// The waitress of the diner. About sixty, tired, has seen everything: she wipes the counter, stands with a hand on her hip, smokes, looks at him over her glasses. Never sweet, but his glass is always full.
// Her places, the jug, the glass and the timing are the diner's (assets/diner/waitress.js); how her hands get there is in gestures.py. She needs the room: waitress(S, H, A), then step(dt) every frame.
import * as T from 'three';
import { person, wrap } from './person.js';
import { smoke } from '../santa/life.js';
import { U, COMMON } from '../look.js';
import { rig } from '../santa/rig.js';
import { HER } from '../../../assets/diner/waitress.js';
export const MOVES = ['stand', 'glance', 'wipe', 'walk', 'pour', 'push', 'smoke', 'duck'], LOOPS = ['stand', 'wipe', 'walk', 'duck'], RATE = { walk: .85 }, FAST = { pour: .3, push: .25 };
// seconds of her clips (gestures.py): when the jug is in her fist, when the milk runs, when the glass leaves her hand, when the cigarette is between her fingers
const JUG = [.70, 3.76], MILK = [1.75, 3.15], PUSH = .80, CIG = [.88, 8.28];
// while she serves, the camera behind him goes a little to the side: past his back and through the gap between till and pie case one sees her pour. [from which seat (x) on, how far]; the seats further left have no such line. A swipe of the player's ends it
const SIDE = [[1, -.1], [0, .42], [-1, .28]], SWING = 1.7;
const Z = HER.counter.stand, HOME = [-.35, Z], SERVE = [.67, Z], WAY = [.16, Z - .16], LOW = Z - .36, NOTICE = .5, SLOW = 1.2;
export async function waitress(S, H, A) {
  const FADES = { ...FAST }, PACE = { ...RATE };
  const root = A.root, R = A.parts; root.updateMatrixWorld(true); const floor = A.spots.waitress_serve.at[1], v = new T.Vector3(), w3 = (x, z) => { v.set(x, floor, z).applyMatrix4(root.matrixWorld); return [v.x, v.z]; }, ry = root.rotation.y, top = v.set(0, floor, 0).applyMatrix4(root.matrixWorld).y, [x0, z0] = w3(...HOME);
  const p = await person(S, 'waitress', { at: [x0, top, z0], yaw: ry, loops: LOOPS, pace: .81, rate: PACE, fast: FADES, alone: 1 }), B = p.B.bones, hand = B.mixamorig_RightHand, rel = new T.Matrix4(), m = new T.Matrix4(), inv = new T.Matrix4(), q = new T.Quaternion(), q2 = new T.Quaternion(), a = new T.Vector3(), b = new T.Vector3(), UP = new T.Vector3(0, 1, 0);
  // the cigarette: paper, a brown end, a glowing tip
  const cig = new T.Group(), bit = (r, l, z, c) => { const g = new T.Mesh(new T.CylinderGeometry(r, r, l, 6).rotateX(Math.PI / 2), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, uCol: { value: new T.Vector3(...c) } }, vertexShader: 'out float vD; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); vD=-q.z; gl_Position=projectionMatrix*q; }', fragmentShader: COMMON + 'uniform vec3 uCol; in float vD; out vec4 o; void main(){ o=vec4(paper(fog(uCol,vD,0.)),1.); }' })); g.position.z = z; g.userData.noShadow = 1; cig.add(g); return g; }; bit(.0052, .024, -.012, [.62, .36, .16]); bit(.005, .05, .025, [.90, .87, .76]); const glow = bit(.0055, .008, .054, [1.0, .42, .12]); cig.visible = false; S.scene.add(cig); const fume = smoke(S.scene, .4), tip = new T.Vector3();
  let job = null, stage = 'home', wait = 3, last = '', t = 0, held = false, look = 0, nod = 0, rubbing = 0; const rest = R.cloth?.position.clone();
  A.serves = (glass, seat) => { job = { glass, seat }; if (stage === 'home') t = 0; };
  const pick = L => { const l = L.filter(n => n !== last); return last = l[Math.floor(Math.random() * l.length)]; }, inside = o => { m.copy(root.matrixWorld).invert(); return o.applyMatrix4(m); };
  const to = (at, dt) => p.walk(...w3(...at), dt);
  // danger: down behind the counter in half a second (from wherever she is standing), up again slowly, her hair first. While she is down nobody is served; what she had begun she takes up again at her place
  const duck = on => { if (on === (stage === 'down')) return; if (on) { if (stage === 'carry') job?.glass.home(); delete FADES.stand; FADES.duck = .5; stage = 'down'; p.go('duck'); } else { FADES.stand = 1.7; stage = 'up'; p.go('stand'); t = 0; } };
  let took = 0, down5 = 0; const G = new T.Matrix4(), g5 = new T.Vector3(), q0 = new T.Quaternion(), one5 = new T.Vector3(1, 1, 1), palm5 = new T.Vector3(), R5 = rig(p.B), ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, H1 = HER.counter.top + floor, on5 = (o, [x, z]) => o.set(x, H1, z).applyMatrix4(root.matrixWorld);
  // where the glass is while she carries it: from the counter to before her chest, and down again at the end. Her left hand closes round it from the side
  const tray = () => { if (stage !== 'carry') return; const c = Math.cos(p.yaw), n = Math.sin(p.yaw), r = HER.glass.r + .004;
    g5.set(p.pos.x + .10 * c + .34 * n, p.pos.y + 1.13, p.pos.z - .10 * n + .34 * c).lerp(on5(a, HER.glass.at), 1 - ease((took - .22) / .5)).lerp(on5(a, HER.end.glass), ease(down5 / .42));
    job?.glass.carry(G.compose(g5, q0, one5)); R5.hand('Left', b.set(g5.x + r * c, g5.y + HER.glass.grip, g5.z - r * n), { k: ease(took / .22), at: 'palm', palm: palm5.set(-c, 0, n), fingers: v.set(n, 0, c) }); };
  // nobody hits her: down she goes, and up again when it is over (struck.js)
  let own = false; p.dodge = on => { if (on) { own = !/down|up|pour|push|carry/.test(stage); if (own) duck(true); } else if (own) { own = false; duck(false); } };
  const W = { p, duck, get now() { return p.now; }, get pos() { return p.pos; }, B: p.B, get stage() { return stage; }, get job() { return job; }, step(dt) {
    t += dt; wait -= dt; const seen = R.jug.visible, me = inside(v.copy(H.P.pos)), near = Math.hypot(me.x - inside(a.copy(p.pos)).x, me.z - a.z);
    /* he waits for his milk: she does not hurry, but she does not dawdle either */ PACE.walk = job || stage === 'carry' ? 1.3 : RATE.walk;
    if (stage === 'down' || stage === 'up') { p.face(ry, dt, 6); const z = w3(inside(a.copy(p.pos)).x, stage === 'down' ? LOW : Z), k = 1 - Math.exp(-(stage === 'down' ? 7 : 2.2) * dt); p.pos.x += (z[0] - p.pos.x) * k; p.pos.z += (z[1] - p.pos.z) * k; if (stage === 'up' && t > 2.4) { delete FADES.stand; stage = 'back'; W.path = [HOME]; p.go('walk'); } }
    else if (stage === 'home') { p.face(ry, dt);
      // he sits down while she smokes: no second pull, her hand is in the same place then
      if (job && p.now === 'smoke' && p.t > 3.65 && p.t < 5.25) p.A.smoke.time = 7.35;
      if (job && (LOOPS.includes(p.now) || p.done || (p.now === 'smoke' && p.t > 8.3) || (p.now === 'glance' && p.t > 2.4))) { if (t > NOTICE && p.now !== 'glance' && !job.saw) { job.saw = 1; p.go('glance'); } else if (job.saw && (p.done || p.t > 1.5)) { stage = 'go'; W.path = [WAY, SERVE]; p.go('walk'); } }
      else if (!job) { if (!LOOPS.includes(p.now)) { if (p.done) { p.go(Math.random() < .6 ? 'wipe' : 'stand'); wait = 5 + Math.random() * 5; } } else if (wait <= 0) { p.go(pick(near < 3.2 ? ['glance', 'stand', 'wipe', 'smoke'] : ['wipe', 'stand', 'smoke'])); wait = 6 + Math.random() * 6; } } }
    else if (stage === 'go') { if (to(W.path[0], dt)) { W.path.shift(); if (!W.path.length) { stage = 'turn'; p.go('stand'); } } }
    else if (stage === 'turn') { if (p.face(ry, dt, 4) < .02) { stage = 'pour'; p.go('pour'); } }
    // the glass is hers only while it stands before her: whatever he does meanwhile, the jug goes back to its place
    else if (stage === 'pour') { p.face(ry, dt, 6); job.glass.fill(Math.max(0, Math.min(1, (p.t - MILK[0]) / (MILK[1] - MILK[0])))); if (p.done) { stage = 'carry'; W.sent = false; W.path = HER.end.way.map(x => [...x]); W.path.push(HER.end.stand); took = 0; p.go('stand'); if (W.side) W.side.a = 0; } }
    // the full glass goes with her round the end of the counter, held before her in her left hand
    else if (stage === 'carry') { took += dt; if (took > .45 && p.now !== 'walk' && W.path.length) p.go('walk'); if (took <= .45) p.face(ry, dt, 6); else if (W.path.length && to(W.path[0], dt)) { W.path.shift(); if (!W.path.length) p.go('stand'); } if (!W.path.length && p.face(ry - Math.PI / 2, dt, 5) < .03) { down5 += dt; if (down5 > .5) { job.glass.carry(null); stage = 'push'; p.go('push'); } } else down5 = 0; }
    else if (stage === 'push') { p.face(ry - Math.PI / 2, dt, 6); if (!W.sent && p.t >= PUSH) { W.sent = true; job.glass.slide(); job = null; } if (p.done) { stage = 'watch'; t = 0; p.go('stand'); } }
    else if (stage === 'watch') { if (job) { stage = 'back0'; W.path = [...HER.end.way.map(x => [...x]).reverse(), SERVE]; p.go('walk'); } else if (t > SLOW) { stage = 'back'; W.path = [...HER.end.way.map(x => [...x]).reverse(), HOME]; p.go('walk'); } }
    else if (stage === 'back0') { if (to(W.path[0], dt)) { W.path.shift(); if (!W.path.length) { stage = 'turn'; p.go('stand'); } } }
    else if (stage === 'back') { if (to(W.path[0], dt)) { W.path.shift(); if (!W.path.length) { stage = 'home'; t = 0; p.go('wipe'); wait = 5; } } }
    if (job && stage === 'go' && !W.side) { const k = SIDE.find(x => job.seat > x[0]); W.side = { a: k ? k[1] : 0, on: !!k && Math.abs(wrap(H.C.yaw - ry)) < .6 }; } if (stage === 'back' || stage === 'home') W.side = null;
    if (W.side?.on && dt > 0) { if (Math.abs(H.I.yaw || 0) > 1e-4) W.side.on = false; else H.I.yaw = (H.I.yaw || 0) + wrap(ry + W.side.a - H.C.yaw) * (1 - Math.exp(-SWING * dt)); }
    p.step(dt); tray(); p.B.root.visible = seen;
    // her head: she looks at him while she stands, not while she works
    const eye = near < 6 && ['stand', 'glance', 'push'].includes(p.now), side = wrap(Math.atan2(H.P.pos.x - p.pos.x, H.P.pos.z - p.pos.z) - p.yaw); look += ((eye && Math.abs(side) < 1.9 ? Math.max(-.85, Math.min(.85, side)) : 0) - look) * (1 - Math.exp(-4 * dt));
    for (const [n, k] of [['Neck', .35], ['Head', .65]]) { const o = B['mixamorig_' + n]; o.parent.getWorldQuaternion(q); q2.setFromAxisAngle(UP, look * k).multiply(q); o.quaternion.premultiply(q2).premultiply(q.invert()); o.updateWorldMatrix(false, true); }
    // the jug in her fist: it stays as she took it
    const grab = p.now === 'pour' && p.t >= JUG[0] && p.t < JUG[1]; if (grab) { if (!held) rel.copy(hand.matrixWorld).invert().multiply(R.jug.matrixWorld); job?.glass.jug(m.multiplyMatrices(hand.matrixWorld, rel)); } else if (held) job?.glass.jug(null); held = grab;
    // the cloth goes with her hand
    if (rest) { rubbing += ((p.now === 'wipe' && p.A.wipe.getEffectiveWeight() > .9 ? 1 : 0) - rubbing) * (1 - Math.exp(-8 * dt)); a.set(0, .10, 0).applyMatrix4(hand.matrixWorld); inside(a); R.cloth.position.x = rest.x + (a.x - rest.x) * rubbing; R.cloth.position.z = rest.z + (a.z - rest.z) * rubbing; }
    const lit = seen && p.now === 'smoke' && p.t > CIG[0] && p.t < CIG[1]; cig.visible = lit; if (lit) { a.setFromMatrixPosition(B.mixamorig_RightHandIndex2.matrixWorld); b.setFromMatrixPosition(B.mixamorig_RightHandMiddle2.matrixWorld); cig.position.copy(a).lerp(b, .5); hand.getWorldQuaternion(cig.quaternion); const pull = (p.t > 1.95 && p.t < 2.75) || (p.t > 6.05 && p.t < 6.65); glow.scale.setScalar(pull ? 1.35 : 1); cig.updateMatrixWorld(true); tip.set(0, 0, .058).applyMatrix4(cig.matrixWorld); } fume.step(dt, tip, lit);
  } };
  A.she = W; p.go('wipe'); return W;
}
