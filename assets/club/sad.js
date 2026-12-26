// What makes it sad in here (docs/CLUB.md): one tube over the three at the bar that cannot decide, and the tune limps whenever it does: slower, lower, and up again.
//   const D = sad(A);  D.step(dt, seen);   D.rate = how fast the tune runs (1 = as it was played), D.lum = how bright the tube is (0..1)
import * as T from 'three';
import { FY, CEIL } from './plan.js';
// at: under the ceiling; every: seconds between two fits; fit: how long one lasts; low: how slow the tune gets; sink, rise: how quickly it gets there and back
export const TUBE = { at: [1.45, CEIL - .42, 1.35], turn: .45, long: 1.5, every: [5, 11], fit: [.7, 1.9], low: .80, sink: 5, rise: 1.1, light: 3 };
export function tube(P) {
  const L = TUBE.long / 2, B = P.part('sadlamp', { at: TUBE.at, rot: [0, TUBE.turn, .05], mat: 'metal', hp: 8 }); B.prism([[-.13, 0], [.13, 0], [.08, .08], [-.08, .08]], -L, L, { c: 0x6f7a72, t: 'metal', ink: .010 }); for (const s of [-1, 1]) { B.box(-.07, .07, -.06, .01, s * L - .03, s * L + .03, { c: 0x4a5048, t: 'metal', ink: .006 }); B.seg([0, .07, s * L * .7], [0, .42, s * L * .7 + s * .04], .010, 0x1d1a14, 0); }
  // the second tube has been dead for years
  B.pipe([[.055, -.03, -L + .04], [.055, -.03, L - .04]], .022, { c: 0x4f5a50, ink: .005 }, 7);
}
export function sad(A) {
  const L = TUBE.long / 2, u = { k: { value: 1 } }, g = new T.CylinderGeometry(.024, .024, TUBE.long - .08, 8); g.rotateX(Math.PI / 2); const quiet = m => { m.userData.noShadow = m.userData.packed = 1; m.frustumCulled = false; return m; }; const t = quiet(new T.Mesh(g, new T.MeshBasicMaterial({ color: 0xffffff }))); t.position.set(-.05, -.032, 0); A.parts.sadlamp.add(t);
  // what falls out of it: a pale sheet in the smoke, and a patch on the boards
  const M = (frag) => new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: u, vertexShader: 'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `precision highp float; varying vec2 q; uniform float k; void main(){ ${frag} }` }), h = TUBE.at[1] - FY, S = new T.BufferGeometry(); { const p = [], w = [], ix = []; for (const [i, s] of [[0, -1], [1, 1]]) { const b = p.length / 3; for (const [z, d, a, c] of [[-L, 0, 0, 1], [L, 0, 1, 1], [L * 1.7, 1, 1, 0], [-L * 1.7, 1, 0, 0]]) { p.push(s * (.05 + d * .75), -.05 - d * h * .62, z); w.push(a, c); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); void i; } S.setAttribute('position', new T.Float32BufferAttribute(p, 3)); S.setAttribute('uv', new T.Float32BufferAttribute(w, 2)); S.setIndex(ix); }
  const sheet = quiet(new T.Mesh(S, M('float e=smoothstep(0.,.25,q.x)*smoothstep(0.,.25,1.-q.x); gl_FragColor=vec4(vec3(.50,.78,.66)*k*.13*q.y*e,1.);'))); sheet.renderOrder = 5; A.parts.sadlamp.add(sheet);
  const F = new T.PlaneGeometry(3.6, 4.6); F.rotateX(-Math.PI / 2); const pool = quiet(new T.Mesh(F, M('vec2 d=(q-.5)*2.; float r=length(d); gl_FragColor=vec4(vec3(.34,.58,.48)*k*.30*(step(r,.62)*.45+step(r,.95)*.55),1.);'))); pool.material.polygonOffset = true; pool.material.polygonOffsetFactor = pool.material.polygonOffsetUnits = -2; pool.position.set(TUBE.at[0], FY + .012, TUBE.at[2]); pool.rotation.y = TUBE.turn; pool.renderOrder = 4; A.root.add(pool);
  const on = new T.Color().setRGB(.86, 1, .90, T.LinearSRGBColorSpace), off = new T.Color().setRGB(.20, .26, .22, T.LinearSRGBColorSpace); let wait = 3, fit = 0, clock = 0; const D = { rate: 1, lum: 1, fit(s = 1.4) { fit = s; }, step(dt, seen) { sheet.visible = pool.visible = t.visible = seen; if (!seen || dt <= 0) return; clock += dt; if (fit > 0) { fit -= dt; if (fit <= 0) wait = TUBE.every[0] + Math.random() * (TUBE.every[1] - TUBE.every[0]); } else if ((wait -= dt) <= 0) { fit = TUBE.fit[0] + Math.random() * (TUBE.fit[1] - TUBE.fit[0]); A.say('pl_relay', .22, 1.6); }
    // not faster than three times a second, and never quite black: nobody's eyes should hurt
    const s = Math.floor(clock * 6), r = Math.abs(Math.sin(s * 12.9898) * 43758.5) % 1, want = fit > 0 ? (s % 2 && r > .25 ? .28 : .80) : 1; D.lum += (want - D.lum) * (1 - Math.exp(-26 * dt)); u.k.value = D.lum; t.material.color.copy(off).lerp(on, D.lum); D.rate += ((fit > 0 ? TUBE.low : 1) - D.rate) * (1 - Math.exp(-(fit > 0 ? TUBE.sink : TUBE.rise) * dt)); } };
  return D;
}
