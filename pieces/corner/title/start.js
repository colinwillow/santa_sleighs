// From the title into the game: tap, the sign's switch clunks, the camera leaves, Santa pulls himself together and turns to the street. No cut, no reload.
import * as T from 'three';
export const GO = { hold: .10, glide: 2.35, turn: 1.15, walk: .13, lift: .30, near: -.55 };
// the clunk: how bright everything is after the tap, [until second, brightness]
const DIP = [[.05, .12], [.10, .95], [.19, .06], [.25, .62], [.34, .22], [.44, 1.12]];
export const clunk = t => { for (const [u, k] of DIP) if (t < u) return k; return 1; };
const ease = u => u < .5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2, clamp = T.MathUtils.clamp;
export function starter(H, cam, el, begin) {
  const I = H.I, read = I.read, G = { on: false, t: 0, k: 0 }, a = { p: new T.Vector3(), q: new T.Quaternion(), m: new Float32Array(16) }, b = { p: new T.Vector3(), q: new T.Quaternion() }; let title = true, gulp = false, up = false, y0 = 0, own = false, skip = false; const dn = new Map();
  function go() { if (!title) { return; } title = false; gulp = true; up = false; G.on = true; G.t = G.k = 0; a.p.copy(cam.position); a.q.copy(cam.quaternion); a.m.set(cam.projectionMatrix.elements); y0 = H.P.yaw; own = false; skip = false; H.C.face(0); H.C.snap(H.P); begin(); }
  el.addEventListener('pointerdown', e => { if (title) go(); else if (G.on) dn.set(e.pointerId, [e.clientX, e.clientY, performance.now()]); });
  addEventListener('pointerup', e => { const d = dn.get(e.pointerId); dn.delete(e.pointerId); if (d && G.on && performance.now() - d[2] < 350 && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 14) skip = gulp = up = true; }); addEventListener('keydown', e => { if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey) { if (title) go(); else if (G.on && /^(Space|Enter)$/.test(e.code)) skip = true; } });
  for (const n of ['pointerup', 'pointercancel', 'keyup']) addEventListener(n, () => { up = true; });
  // his thumbs: nothing in the title; the tap that starts is not a jump; a second tap on the way is "get on with it", not a jump either; a pushed stick counts at once
  I.read = dt => { read(dt); if (title) { I.x = I.y = I.yaw = I.pitch = 0; I.jump = I.slide = false; I.roll = null; return; }
    if (gulp) { I.jump = I.slide = false; I.roll = null; if (up) gulp = false; } if (!G.on) return; if (I.jump) I.jump = false; if (Math.hypot(I.x, I.y) > .1 || I.roll || I.slide) own = true; if (own) return;
    // until then he turns round by himself, on his own feet: a few slow steps in a small bow
    const u = clamp((G.t - GO.hold) / GO.turn, 0, 1); if (u <= 0 || u >= 1) return; const y = y0 + (Math.PI - y0) * (u * u * (3 - 2 * u)), x = Math.sin(y) * GO.walk, z = Math.cos(y) * GO.walk, c = Math.cos(H.C.yaw), s = Math.sin(H.C.yaw); I.x = x * c - z * s; I.y = x * s + z * c; };
  // after the game's own camera has been placed: from the title's frame to it
  G.step = dt => { if (!G.on) return; G.t += dt; if (skip) { if (!own) H.P.yaw = Math.PI; G.t = 99; } const u = clamp((G.t - GO.hold) / GO.glide, 0, 1), k = G.k = ease(u), w = Math.sin(Math.PI * k); H.C.lens(innerWidth, innerHeight); if (u >= 1) { G.on = false; G.k = 1; return; }
    b.p.copy(cam.position); b.q.copy(cam.quaternion); cam.position.lerpVectors(a.p, b.p, k); cam.position.x = a.p.x + (b.p.x - a.p.x) * (1 - (1 - u) ** 4); cam.position.y += w * GO.lift; cam.position.z += w * GO.near; cam.quaternion.slerpQuaternions(a.q, b.q, k); const m = cam.projectionMatrix.elements; for (let i = 0; i < 16; i++) m[i] = a.m[i] + (m[i] - a.m[i]) * k; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); };
  G.go = go; G.skip = () => { skip = true; }; return G;
}
// a recorded spark when the bad tube gives up (audio/CREDITS.txt, el_spark); only after the first tap, quieter with distance
export function sparks(at, cam) { const files = ['el_spark_1', 'el_spark_2'].map(n => fetch(new URL(`../../../audio/${n}.mp3`, import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null)); let ac = null, bufs = [];
  return { open() { try { ac = new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); Promise.all(files).then(l => l.forEach(b => b && ac.decodeAudioData(b, x => bufs.push(x), () => {}))); } catch (e) { ac = null; } }, play(k = 1) { if (!ac || !bufs.length || ac.state !== 'running') return; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs[Math.random() * bufs.length | 0]; s.playbackRate.value = .85 + Math.random() * .3; g.gain.value = .5 * k / (1 + (cam.position.distanceTo(at) / 5) ** 2); s.connect(g).connect(ac.destination); s.start(); } }; }
