// The star of the dark street: it hangs crooked over the road where he lands, between two bent candy canes. Five points, five houses: a point comes on when its house does, so the street itself shows how far he is.
// const X = await star(S, { x, z });  X.set(i, 0..1) how much point i is lit;  X.again() before it lights up all over once more;  X.step(dt, t)
import * as T from 'three';
import { U, COMMON } from '../../pieces/corner/look.js';
import { make, place } from '../kit.js';
import { addSounds, say } from '../sound.js';
const HANG = { y: 6.35, half: 3.7, drop: 1.75, tilt: .23, R: 1.55, r: .66, deep: .2 };
const COLS = [[.86, .24, .16], [.93, .62, .18], [.22, .60, .54], [.90, .42, .20], [.46, .64, .30]];
const ang = (i, h = 0) => Math.PI / 2 - (i + h) * Math.PI * 2 / 5, tip = (i, q = HANG.R) => [Math.cos(ang(i)) * q, Math.sin(ang(i)) * q], notch = (i, q = HANG.r) => [Math.cos(ang(i, .5)) * q, Math.sin(ang(i, .5)) * q];
// the kit's part: canes, cables, the frame with snow on it
export function frame(P) {
  const pole = P.part('poles', { mat: 'metal', hp: 60 }), red = { c: 0xa53c2c, t: 'paint', ink: .02 }, cream = { c: 0xd9cba4, t: 'paint', ink: .02 }, snow = { c: 0xd9d0b4, ink: .01, rim: 0 }, dark = { c: 0x2a2f28, ink: 0 };
  for (const s of [-1, 1]) { const lean = s < 0 ? .16 : -.05, H = HANG.y, at = v => { const u = v / H; return [s * HANG.half + lean * u * 2.2 + .05 * Math.sin(u * 5), v, 0]; }, n = 11; for (let i = 0; i < n; i++) pole.pipe([at(i / n * H), at((i + 1) / n * H)], .11, i % 2 ? cream : red, 6);
    const [x, y] = at(H), hook = []; for (let i = 0; i <= 5; i++) { const a = i / 5 * 2.7; hook.push([x + s * (.42 - .42 * Math.cos(a)), y + .42 * Math.sin(a), 0]); } for (let i = 0; i < 5; i++) pole.pipe([hook[i], hook[i + 1]], .11, i % 2 ? red : cream, 6); pole.box(s * HANG.half - .3, s * HANG.half + .3, 0, .3, -.28, .28, snow); P.box(s * HANG.half - .2, s * HANG.half + .2, 0, 4, -.2, .2, 'poles'); }
  const S = P.part('star', { at: [0, HANG.y - .1, 0], mat: 'metal', hp: 40 }), y0 = -HANG.drop, c = Math.cos(HANG.tilt), n = Math.sin(HANG.tilt), W = ([x, y], z = 0) => [x * c - y * n, y0 + x * n + y * c, z], steel = { c: 0x5c6a58, t: 'metal', ink: .016 };
  // hung on two cables; the third has come off and dangles
  for (const s of [-1, 1]) S.pipe([[s * (HANG.half - .35), .1, 0], [s * 1.6, -.22, 0], [s * .1, -.3, 0]], .018, dark, 3); S.pipe([[.05, -.3, 0], W(tip(0))], .018, dark, 3); S.pipe([[-1.5, -.2, 0], W(tip(4))], .018, dark, 3); S.pipe([W(tip(1)), [W(tip(1))[0] + .12, W(tip(1))[1] - .7, .02], [W(tip(1))[0] + .02, W(tip(1))[1] - 1.05, 0]], .018, dark, 3);
  for (let i = 0; i < 5; i++) { for (const p of [notch(i - 1, .72), notch(i, .72)]) for (const z of [-.07, .07]) S.pipe([W(tip(i, 1.62), z), W(p, z)], .045, steel, 4); }
  for (const [i, k] of [[0, -1], [0, 0], [1, -1], [4, 0], [4, -1]]) { const a = W(tip(i, 1.6)), b = W(notch(i + k, .74)); if (Math.abs(a[0] - b[0]) < .25) continue; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .055, 0]; if (i === 0 || (i === 1 && k === -1) || (i === 4 && k === 0)) S.pipe([[a[0] + (b[0] - a[0]) * .12, a[1] + (b[1] - a[1]) * .12 + .05, 0], m, [b[0], b[1] + .06, 0]], .075, { ...snow, ink: 0 }, 5); }
  return { step() { } };
}
export async function star(S, { x = 0, z = -13.5 } = {}) {
  addSounds('street_star', { one: { sr_on: 'hm_switch', sr_bell: 'fi_bells', sr_creak: ['hm_creak_1', 'hm_creak_2'] } }); const A = await make('houses/street_star'); place(S, A, x, z, 0, { y: S.ground(0, z) });
  const pos = [], nor = [], arm = [], edge = [], col = [], tri = (i, p, k, e) => { const a = new T.Vector3(...p[0]), n = new T.Vector3(...p[1]).sub(a).cross(new T.Vector3(...p[2]).sub(a)).normalize(); p.forEach((q, j) => { pos.push(...q); nor.push(n.x, n.y, n.z); arm.push(i); edge.push(...e[j], k); col.push(...COLS[i]); }); };
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) { const C = [0, 0, HANG.deep * s], Z = [...tip(i, 1.56), 0], l = [...notch(i - 1, .69), 0], r = [...notch(i, .69), 0], e = [[1, 0], [0, 0], [0, 1]]; tri(i, s > 0 ? [C, Z, l] : [C, l, Z], 0, s > 0 ? e : [e[0], e[2], e[1]]); tri(i, s > 0 ? [C, r, Z] : [C, Z, r], 0, s > 0 ? [e[0], e[2], e[1]] : e); }
  const bulb = new T.IcosahedronGeometry(.085, 0).toNonIndexed().attributes.position.array; for (let i = 0; i < 5; i++) for (const p of [notch(i - 1, .72), notch(i, .72)]) for (const u of [.02, .36, .7]) { const [a, b] = tip(i, 1.62), bx = a + (p[0] - a) * u, by = b + (p[1] - b) * u; for (let j = 0; j < bulb.length; j += 9) tri(i, [0, 3, 6].map(o => [bx + bulb[j + o], by + bulb[j + o + 1], .06 + bulb[j + o + 2]]), 1, [[.3, .3], [.3, .3], [.3, .3]]); }
  const g = new T.BufferGeometry(); for (const [n, a, k] of [['position', pos, 3], ['normal', nor, 3], ['aArm', arm, 1], ['aE', edge, 3], ['aC', col, 3]]) g.setAttribute(n, new T.Float32BufferAttribute(a, k)); const lit = new Float32Array(5);
  const m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: { ...U, uLit: { value: lit } }, vertexShader: 'in float aArm; in vec3 aE,aC; uniform float uLit[5]; out vec3 vN,vE,vC,vO; out float vL,vD; void main(){ vN=normalize(mat3(modelMatrix)*normal); vE=aE; vC=aC; vO=position; vL=uLit[int(aArm+.5)]; vec4 q=modelViewMatrix*vec4(position,1.); vD=-q.z; gl_Position=projectionMatrix*q; }',
    fragmentShader: COMMON + 'in vec3 vN,vE,vC,vO; in float vL,vD; out vec4 o; void main(){ vec3 n=normalize(vN); float f=.72+.34*step(0.,dot(n,normalize(vec3(-.6,.75,.2)))*sign(n.z+1e-4)); float dirt=st(.55,fract(sin(floor(vO.x*7.)*12.9+floor(vO.y*5.)*78.2)*43758.5)); vec3 off=mix(vC*.34+vec3(.03,.07,.06),vec3(.20,.23,.19),.25*dirt)*f, on=(vC*1.12+vec3(.10,.07,.02))*f; float r=length(vO.xy); on=mix(on,vec3(1.18,1.02,.66),vE.z>.5?.55:(1.-smoothstep(.15,1.0,r))*.55); vec3 c=mix(fog(off,vD,0.),fog(on,vD*.4,0.),vL); if(vE.z<.5){ float a=min(vE.y,1.-0.), w=fwidth(vE.y)*1.6+.012; c=mix(vec3(.07,.09,.07),c,smoothstep(0.,w,a)); } o=vec4(paper(c),1.); }' }));
  m.position.y = -HANG.drop; m.rotation.z = HANG.tilt; m.frustumCulled = false; m.userData.noShadow = 1; A.parts.star.add(m); A.root.traverse(q => { q.userData.noShadow = 1; });
  const was = [0, 0, 0, 0, 0], at = A.parts.star.getWorldPosition(new T.Vector3()); at.y -= HANG.drop; let v = 0, w = 0;
  return { A, at, lit, get sum() { return lit.reduce((a, b) => a + b, 0); }, set(i, k) { if (k > .5 && !was[i]) { was[i] = 1; v += (i % 2 ? 1 : -1) * .5; say(A.root, 'sr_on', .8, .8); say(A.root, 'sr_bell', .5, .9 + i * .06); say(A.root, 'sr_creak', .5, .8); } lit[i] = k; }, again() { was.fill(0); say(A.root, 'sr_creak', .8, .6); },
    step(dt, t) { v += (-9 * w - 1.1 * v + .035 * Math.sin(t * 1.3)) * dt; w += v * dt; A.parts.star.rotation.z = w; } };
}
