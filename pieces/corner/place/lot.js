// The parking lot (street.html?lot=1): the open place to fight in. The ground, the cars and the lamps are layouts/lot.json; here is what a layout cannot say:
// the bank of ploughed snow round it (that is where it ends: one sees what stops him), the wires from pole to pole, and all the weapons, lying in a row in the first lane.
import * as T from 'three';
import { Build } from '../build.js';
import { U } from '../look.js';
export const ROW = { z: 9.6, x: -.5, gap: 2.3, seen: 26, all: ['gatling', 'snowblower', 'crossbow', 'bauble', 'wreath', 'star', 'bell', 'grapple', 'tape', 'toaster'] };
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// from the inside to the outside: how far, how high
const BANK = [[-1.5, -.05], [-.7, .42], [.1, 1.15], [1, 1.75], [2.2, 1.95], [3.8, 1.35], [6.5, .3]];
function bank(S) {
  const b = S.box, B = new Build(), W = b.x1 - b.x0, D = b.z1 - b.z0, R = 7, loop = [];
  const line = (x0, z0, x1, z1, nx, nz) => { const l = Math.hypot(x1 - x0, z1 - z0), n = Math.round(l / 1.5); for (let i = 0; i < n; i++) loop.push([x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n, nx, nz]); }, arc = (cx, cz, a) => { for (let i = 0; i < 8; i++) { const w = a + i / 8 * Math.PI / 2; loop.push([cx + Math.cos(w) * R, cz + Math.sin(w) * R, Math.cos(w), Math.sin(w)]); } };
  line(b.x0 + R, b.z0, b.x1 - R, b.z0, 0, -1); arc(b.x1 - R, b.z0 + R, -Math.PI / 2); line(b.x1, b.z0 + R, b.x1, b.z1 - R, 1, 0); arc(b.x1 - R, b.z1 - R, 0); line(b.x1 - R, b.z1, b.x0 + R, b.z1, 0, 1); arc(b.x0 + R, b.z1 - R, Math.PI / 2); line(b.x0, b.z1 - R, b.x0, b.z0 + R, -1, 0); arc(b.x0 + R, b.z0 + R, Math.PI);
  const N = loop.length, shop = q => q[1] < b.z0 + .1 && q[0] > -14.6 && q[0] < 12.6, at = (i, j) => { const q = loop[(i + N) % N], e = (hash(i % N, j) - .5), [o, h] = BANK[j], k = .72 + .5 * hash((i % N) >> 1, 3) + (hash(i % N, 9) - .5) * .25, out = o + (j && j < 6 ? e * .55 : 0); return [q[0] + q[2] * out, S.ground(q[0] + q[2] * out, q[1] + q[3] * out) * (o > 0 ? 1 : 1) + (j && j < 6 ? h * k + e * .22 : h), q[1] + q[3] * out]; };
  const pos = [], tri = (...p) => { for (const q of p) pos.push(...q); };
  for (let i = 0; i < N; i++) { if (shop(loop[i]) || shop(loop[(i + 1) % N])) continue; for (let j = 0; j < BANK.length - 1; j++) { const a = at(i, j), c = at(i + 1, j), d = at(i, j + 1), e = at(i + 1, j + 1); (i + j) % 2 ? (tri(a, d, c), tri(c, d, e)) : (tri(a, d, e), tri(a, e, c)); } const p = at(i, 4), q = at(i + 1, 4); if (hash(i, 5) > .35) B.seg(p, q, .02, undefined, .02); }
  for (let i = 0; i < pos.length; i += 9) { const y = (pos[i + 5] - pos[i + 2]) * (pos[i + 6] - pos[i]) - (pos[i + 3] - pos[i]) * (pos[i + 8] - pos[i + 2]); if (y < 0) for (let k = 0; k < 3; k++) [pos[i + 3 + k], pos[i + 6 + k]] = [pos[i + 6 + k], pos[i + 3 + k]]; }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals(); B.add(g, { c: 0xcdc3a6, snow: 1, ink: 0 });
  // what stops him: the straight sides are there already (empty.js), the round corners are eight blocks each
  for (const q of loop) if (Math.abs(q[2]) > .05 && Math.abs(q[3]) > .05) S.solids.push({ x: q[0] + q[2] * .9, z: q[1] + q[3] * .9, hx: .95, hz: .9, yaw: Math.atan2(q[2], q[3]), y0: -1, y1: 20, n: 'edge' });
  return B;
}
// low heaps between the cars, up to the knee, he runs over them: x, z, half length, half width, height, turned
const HEAPS = [[2.6, 5.2, 2.6, 1.5, .42, .3], [-9.5, 5.4, 3.2, 1.7, .5, -.2], [12.5, 3.2, 2.8, 1.6, .45, .5], [1.8, -21.6, 2.2, 1.4, .4, -.4], [-1.9, -9.4, 0, 0, 0, 0], [16, -8.4, 3, 1.7, .5, .15], [-15, -9.6, 3, 1.6, .5, .1], [-15.6, -23, 2.6, 1.7, .48, .6], [17, -22.4, 3.2, 1.7, .5, -.3], [-6, 17.6, 3, 1.6, .5, .2], [5.6, 18, 2.4, 1.5, .42, -.3], [-28, 5, 2.6, 1.6, .45, .3], [28, 4, 2.8, 1.6, .5, .4], [-14, -35, 3, 1.7, .5, 0], [20, -34.6, 2.6, 1.6, .45, .2]].filter(h => h[4]);
const heapAt = (x, z) => { let y = 0; for (const [cx, cz, a, b, h, w] of HEAPS) { const c = Math.cos(w), s = Math.sin(w), u = ((x - cx) * c - (z - cz) * s) / a, v = ((x - cx) * s + (z - cz) * c) / b, r = u * u + v * v; if (r < 1) y = Math.max(y, h * (1 - r) * (1 - r) * (1 + .25 * Math.sin(u * 5 + cx)) + .02); } return y; };
const LANE = 6.5, HALF = 2.55, MZ = -9;
// torn edges: a low lip of snow along every lane, its rim wanders into the lane and back. Then the heaps, and the ruts of cars that turned in and stood here
function snow(S, B) {
  const pos = [], b = S.box, y = (x, z) => S.ground(x, z), geo = c => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals(); B.add(g, c); pos.length = 0; }, tri = (p, q, r) => { const up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]); pos.push(...p, ...(up > 0 ? [...q, ...r] : [...r, ...q])); };
  const strip = (to, from, till, seed) => { let old = null; for (let t = from, i = 0; t < till + .01; t += .55, i++) { const n = hash(i, seed), m = Math.sin(t * .9 + seed) * .22 + Math.sin(t * .31 + seed * 2) * .3, inn = -.35 - Math.max(-.3, m) - n * .42, row = [[inn, .012], [inn + .16, .07 + n * .05], [.35 + n * .3, .13 + hash(i, seed + 9) * .1], [1.1 + n * .5, .055]].map(([o, h]) => { const [x, z] = to(t, o); return [x, y(x, z) * (o > .4 ? 1 : 0) + h, z]; }); if (old) for (let k = 0; k < 3; k++) { tri(old[k], old[k + 1], row[k]); tri(row[k], old[k + 1], row[k + 1]); } old = row; } };
  for (const [k, sz] of [-1, 0, 1].flatMap(k => [-1, 1].map(s => [k, s]))) { const c = MZ + k * 26 + sz * LANE; for (const o of [-1, 1]) for (const [x0, x1] of [[b.x0 - .5, -.5 - HALF - .2], [-.5 + HALF + .2, b.x1 + .5]]) strip((t, u) => [t, c + o * (HALF + u)], x0, x1, c * 1.7 + o + x0); }
  for (let j = -3; j < 3; j++) { const z0 = MZ + j * 13 + LANE + HALF, z1 = z0 + 13 - 2 * HALF; if (z1 < b.z0 || z0 > b.z1) continue; for (const o of [-1, 1]) strip((t, u) => [-.5 + o * (HALF + u), t], Math.max(b.z0, z0 - .3), Math.min(b.z1, z1 + .3), j * 3.1 + o); }
  geo({ c: 0xcdc3a6, snow: 1, ink: 0 });
  for (const [cx, cz, a, w0, , w] of HEAPS) { const N = 18, M = 5, at = (i, j) => { const q = i / N * 6.2832, r = j / M, u = Math.cos(q) * a * r, v = Math.sin(q) * w0 * r, x = cx + u * Math.cos(w) + v * Math.sin(w), z = cz - u * Math.sin(w) + v * Math.cos(w); return [x, y(x, z) + heapAt(x, z) + .01, z]; }; for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { tri(at(i, j), at(i + 1, j), at(i, j + 1)); tri(at(i, j + 1), at(i + 1, j), at(i + 1, j + 1)); } }
  geo({ c: 0xcdc3a6, snow: 1, ink: 0 });
  // ruts: from the lane in a bow to the place where a car stood
  for (const [x0, z0, x1, z1, bow] of [[13, -12, 13.4, -5.8, .6], [-13, 1, -11.8, 7.2, -.8], [-6, 1, -7.5, 7, .6], [8.4, 1, 7.6, 7.2, -.6], [22, 7, 14.6, .8, 1], [-24, -12.2, -23, -5.8, .8], [3, 14, 9.4, 20.2, -1]]) for (const s of [-.72, .72]) { const l = Math.hypot(x1 - x0, z1 - z0), nx = (z1 - z0) / l, nz = -(x1 - x0) / l; let old = null; for (let i = 0; i <= 14; i++) { const t = i / 14, o = s + bow * Math.sin(t * Math.PI), x = x0 + (x1 - x0) * t + nx * o, z = z0 + (z1 - z0) * t + nz * o, w = .1 + hash(i, x0) * .05, h = Math.max(.02, y(x, z)) + heapAt(x, z) + .022, row = [[x - nx * w, h, z - nz * w], [x + nx * w, h, z + nz * w]]; if (old) { tri(old[0], old[1], row[0]); tri(row[0], old[1], row[1]); } old = row; } }
  geo({ c: 0x5f8a80, ink: 0 });
}
// the sick light under every lamp: two cones in hard steps and the pool they make on the snow
function light(S, scene, lamps) {
  const vs = 'varying vec3 v; varying float d; void main(){ v=position; vec4 q=modelViewMatrix*vec4(position,1.); d=-q.z; gl_Position=projectionMatrix*q; }', mk = (f, side) => new T.ShaderMaterial({ transparent: true, depthWrite: false, side, blending: T.AdditiveBlending, uniforms: { uNo: U.uNo, uT: U.uT }, vertexShader: vs, fragmentShader: 'varying vec3 v; varying float d; uniform float uT; uniform sampler2D uNo; void main(){ float g=texture2D(uNo,v.xz*.13+vec2(uT*.004,v.y*.1)).g-.5; ' + f + ' gl_FragColor=vec4(vec3(.74,.80,.36)*a*smoothstep(75.,30.,d),1.); }' });
  const beam = mk('float a=(smoothstep(.02,.10,v.y+g*.12)*.05+smoothstep(.36,.42,v.y+g*.1)*.06+smoothstep(.70,.75,v.y+g*.08)*.10);', T.FrontSide), pool = mk('float r=length(v.xz)+g*.22; if(r>1.) discard; float a=smoothstep(.98,.92,r)*.10+smoothstep(.62,.56,r)*.10;', T.DoubleSide);
  const cone = new T.CylinderGeometry(.07, 1, 1, 18, 1, true).translate(0, .5, 0), disc = new T.RingGeometry(0, 1, 28, 6).rotateX(-Math.PI / 2), g = new T.Group();
  for (const o of lamps) for (const s of [-1, 1]) { const h = 4.35, x = o.x - .3 + s * 1.4, c = new T.Mesh(cone, beam), p = new T.Mesh(disc, pool), y = S.ground(o.x, o.z); c.position.set(x, y + .05, o.z); c.scale.set(1.9, h, 1.9); p.position.set(x, y + .17, o.z); p.scale.set(2.5, 1, 2.2); for (const m of [c, p]) { m.renderOrder = 3; m.userData.noShadow = 1; m.userData.town = true; g.add(m); } }
  scene.add(g);
}
export async function lot(S, H, things) {
  const B = bank(S), root = new T.Group(), poles = things.filter(o => o.k === 'street/pole_town').sort((a, b) => a.x - b.x || a.z - b.z); snow(S, B); { const g = S.ground; S.ground = (x, z) => g(x, z) + heapAt(x, z); }
  // the arms of the lamps, too thin for the light version
  for (const o of things) if (o.k === 'street/lamp_two') { const y = S.ground(o.x, o.z), at = [[-1.15, 4.5], [-.75, 4.52], [-.36, 4.15], [.2, 4.55], [.6, 4.55]]; for (let i = 1; i < 5; i++) B.seg([o.x + at[i - 1][0], y + at[i - 1][1], o.z], [o.x + at[i][0], y + at[i][1], o.z], .05); }
  light(S, S.scene, things.filter(o => o.k === 'street/lamp_two')); const over = [[-37.2, -22], [-9.8, -35.6], [11.2, -20.4], [36.2, -22]];
  for (let i = 1; i < 4; i++) { const [p, q] = [over[i - 1], over[i]]; for (const [x, y] of [[-.58, 5.9], [-.24, 5.93], [.82, 5.9], [1.16, 5.88]]) B.cable([p[0], S.ground(...p) + y, p[1] + x], [q[0], S.ground(...q) + y, q[1] + x], .7 + hash(i, x) * .5, .026, .03, 12); }
  for (let i = 1; i < poles.length; i++) { const p = poles[i - 1], q = poles[i]; if (Math.abs(p.x - q.x) > 1 || Math.abs(p.x) < 30) continue; for (const [x, y] of [[-.58, 5.9], [-.24, 5.93], [.82, 5.9], [1.16, 5.88], [.2, 4.5]]) B.cable([p.x + x, S.ground(p.x, p.z) + y, p.z + .13], [q.x + x, S.ground(q.x, q.z) + y, q.z + .13], .8 + hash(i, x) * .5, .024, .03, 10); }
  root.add(...B.meshes(S.mats).filter(m => m.geometry.attributes.position?.count || m.geometry.instanceCount)); S.scene.add(root); PLACE.shade?.();
  // the weapons: their own bodies, one after the other, so that he can walk meanwhile
  while (!window.ARM?.CA) await new Promise(k => setTimeout(k, 200)); S.laid = new Set(ROW.all); ARM.again(S.box);
  for (const [i, k] of ROW.all.entries()) { if (ARM.own.has(k)) continue; try { await ARM.ready(k); const L = ARM.CA.lay(k), o = L.G.A.root, x = ROW.x + (i - (ROW.all.length - 1) / 2) * ROW.gap, z = ROW.z + (i % 2) * .5; o.position.set(x - L.mid.x, S.ground(x, z) - L.low - .05, z - L.mid.z); L.down = L.left = true; L.v.set(0, 0, 0); } catch (e) { console.warn(k, e); } }
}
