// THE HAND BUTTON (Colin's play test, docs/PLAY.md): one glass button at the right thumb, there only while something can be used. A TAP does it (Colin, Dec 25: "you just tap the button that pops up, you don't press and hold it"); holding works too, and for cranks holding goes on turning. Nothing starts by itself. Keyboard: E.
//   import { use } from '../use.js';
//   const u = use({ at, r: 1.3, icon: 'door', hold: .35, edge: A.parts.door, when: () => shut, go: H => A.act('open') });     u.off() = gone for good
//     at     where it is in the world: a Vector3, [x, y, z], an Object3D, or a function that gives one of these (null = not now)
//     r      how near he has to be, on the ground (1.3 m); up: how far above or below him it may be (1.6 m)
//     icon   a shape from ICON (assets/glass.js and below): hand door chimney enter leave sleigh turn cookie talk read wear sit gift milk kick; a function may choose
//     hold   seconds until it happens (.35) when it is held instead of tapped
//     when   may it be used now? Say no while it is busy; the button goes away
//     whole  true for a big thing (a machine, a table): its light edge does not shine through Santa
//     edge   what gets the fine light edge: an Object3D, a part, or a list of them (a function may choose). Only small things and the piece one really takes hold of, not a whole house
//     go     what happens, once per press
//     run    instead of go, for cranks: run(dt, H) every frame for as long as the thumb stays down (after the ring is full), end(H) when it lets go
//     stand  [x, z, yaw] in the world, or a function: while the ring fills he steps to that spot and turns that way, so that his hands reach it
//     seated true = he may be sitting or riding (getting out). Everything else is only offered while he stands on his feet
//     of     the asset (kit.js) it belongs to: while that is hidden or gone from the scene, so is the button; when the town throws the asset away (its geometry is disposed), it goes too. r may be a function too
//     lead   metres it is treated as nearer than it is: what he came for goes first
//     back   true = also when it is behind him
// The nearest one in front of him counts, and it stays the one until another is clearly nearer (numbers: Cyanide's 15z_onebutton.js). A thumb that slides off the button becomes the right stick, so it never takes the stick away.
import * as T from 'three';
import { glass, column, GLASS, ICON } from './glass.js'; import { got } from './got.js';
export const USE = { hold: .35, r: 1.3, up: 1.6, keep: .4, lose: .16, step: .12, crank: .6, arm: .12, slide: 16, size: 54, edge: 2.2 };
const f = d => `<path fill="#fff" fill-rule="evenodd" d="${d}"/>`, s = (d, w = 2.6) => `<path fill="none" stroke="#fff" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" d="${d}"/>`;
const NEW = {
  // a mitten
  hand: f('M10 3.500 Q10 1.500 13 1.500 Q20.500 1.500 21.500 9 L22.300 14 Q24.500 10.500 27 11.300 Q29.800 12.400 28.300 15.800 L24.300 22.300 H9.500 L7.500 9 Q7 4.500 10 3.500 Z M9.300 24.300 H24.500 V30.300 H9.300 Z'),
  // a door standing open
  door: f('M4 28.500 H8 V3 H24 V28.500 H28 V31 H4 Z M10.300 5.300 V31 L20 27.500 V8.500 Z M16 17.800 a1.500 1.500 0 1 0 3 0 a1.500 1.500 0 1 0 -3 0 Z'),
  // the arrow goes down into it
  chimney: f('M6.500 14.500 H11.500 V18 H20.500 V14.500 H25.500 V18.500 H24 V31 H8 V18.500 H6.500 Z M10 21.500 V24 H15 V21.500 Z M17 25.500 V28 H22 V25.500 Z') + f('M14.200 1 H17.800 V8 H21.500 L16 15.500 L10.500 8 H14.200 Z'),
  // a car from the side, arrow in, arrow out
  enter: f('M2 26 V21.500 Q2 19.500 5 19 L8 14.500 Q9 13 11 13 H20 Q22 13 23.300 14.500 L26 18.500 Q30 19 30 22 V26 H27 a3.600 3.600 0 0 0 -7.200 0 H12.200 a3.600 3.600 0 0 0 -7.200 0 Z M10.500 18.500 H15 V15.300 H12 Z M17 18.500 H23 L21 15.300 H17 Z M6.200 26.500 a2.400 2.400 0 1 0 4.800 0 a2.400 2.400 0 1 0 -4.800 0 Z M21 26.500 a2.400 2.400 0 1 0 4.800 0 a2.400 2.400 0 1 0 -4.800 0 Z M14.300 1 H17.700 V5 H21 L16 11 L11 5 H14.300 Z'),
  leave: f('M2 26 V21.500 Q2 19.500 5 19 L8 14.500 Q9 13 11 13 H20 Q22 13 23.300 14.500 L26 18.500 Q30 19 30 22 V26 H27 a3.600 3.600 0 0 0 -7.200 0 H12.200 a3.600 3.600 0 0 0 -7.200 0 Z M10.500 18.500 H15 V15.300 H12 Z M17 18.500 H23 L21 15.300 H17 Z M6.200 26.500 a2.400 2.400 0 1 0 4.800 0 a2.400 2.400 0 1 0 -4.800 0 Z M21 26.500 a2.400 2.400 0 1 0 4.800 0 a2.400 2.400 0 1 0 -4.800 0 Z M14.300 11 H17.700 V7 H21 L16 1 L11 7 H14.300 Z'),
  // a sleigh from the side, arrow in
  sleigh: f('M3 12.500 Q3 10.500 5 10.500 H8 V16.500 H21 Q25 16.500 26 12.500 L27 10 H29.500 L28.300 17 Q27 23 21 23 H9 Q3 23 3 17 Z M12.300 1 H15.700 V6.500 H19 L14 13.500 L9 6.500 H12.300 Z')+s('M3 28 H25 Q29.500 28 29.500 24 M10 23.500 V28 M21 23.500 V28', 2.2),
  // a stool
  sit: f('M6 7 Q6 4 9 4 H23 Q26 4 26 7 V10.500 Q26 12.500 24 12.500 H8 Q6 12.500 6 10.500 Z M14 13.500 H18 V25 H14 Z M7 26 H25 V29.500 H7 Z M9 18 H23 V20.500 H9 Z'),
  // a crank: hub, arm, handle, and the way round
  turn: s('M12 19 L21.500 9.500', 4) + f('M7 19 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 Z M10.200 19 a1.800 1.800 0 1 0 3.600 0 a1.800 1.800 0 1 0 -3.600 0 Z M18 6.500 L21 3.500 L28 10.500 L25 13.500 Z') + s('M25.500 18.500 Q24.500 29.500 13.500 29.800') + f('M15 25.800 V32 L9 29.500 Z'),
  // one bite is missing
  cookie: f('M16 3 Q18 3 19 3.300 Q17.500 7 21 8.500 Q21 12.500 25 12.300 Q26.500 14.500 29 13.800 Q29.800 29 16 29 Q3 28.500 3 16 Q3 3.500 16 3 Z M9.500 11.500 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 Z M7.500 19 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 Z M15.500 17 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 Z M14.500 24 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 Z M21.500 21 a1.700 1.700 0 1 0 3.400 0 a1.700 1.700 0 1 0 -3.400 0 Z'),
  talk: f('M5.500 4 H26.500 Q30 4 30 7.500 V18.500 Q30 22 26.500 22 H16.500 L8.500 29.500 V22 H5.500 Q2 22 2 18.500 V7.500 Q2 4 5.500 4 Z M7.500 13 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 Z M14 13 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 Z M20.500 13 a2 2 0 1 0 4 0 a2 2 0 1 0 -4 0 Z'),
  // a letter, its flap open
  read: f('M2.500 13 L16 3 L29.500 13 V29 H2.500 Z M6 13.800 L16 20.800 L26 13.800 L16 6.500 Z') + s('M11 12 H21 M12.500 15 H19.500', 1.500),
  // a hat with a bobble: something to put on
  wear: f('M4.500 22.500 Q5 8 16 4.500 Q25 2.500 28 11.500 Q31.500 12 31.500 15.200 Q31 18.800 27.500 18.500 Q24.200 17.800 24.600 14 Q23.500 10.500 21.500 11.500 Q25 16 25.500 22.500 Z M3 24.500 H27.500 V30.500 H3 Z'),
  kick: f('M9.500 2 H18.500 V15 Q20.500 18.500 26.500 19.500 Q30 20.500 30 24 V25 H9.500 Z M9.500 26.500 H30 V29.500 H22 V28.500 H16 V29.500 H9.500 Z') + s('M2 9 H6 M1.500 15 H6 M2 21 H6'),
};
for (const k in NEW) ICON[k] ||= NEW[k];

// who takes his controls away for a while adds here how he gets them back AT ONCE. When a frame breaks, street.html calls them all: a scene may end badly, the game goes on
export const ends = new Set();
const all = new Set(), w = new T.Vector3(); let B = null, cur = null, lost = 0, since = 0, finger = null, key = false, held = 0, spent = false, running = false, tapped = null, H = null, last = '';
export const uses = { all, get now() { return cur; }, get held() { return held; } };
export function use(o) { const E = { hold: USE.hold, r: USE.r, up: USE.up, icon: 'hand', ...o, off() { all.delete(E); if (cur === E) drop(); } }; all.add(E); start(); return E; }

// it runs with Santa, right after his own step: so it stands still with the pause menu, and works on every page that has him
let waits = false; function start() { if (H || waits) return; const C = window.CORNER; if (!C?.H?.step) { waits = true; setTimeout(() => { waits = false; start(); }, 120); return; }
  H = C.H; const step = H.step; H.step = function (dt, ...a) { const r = step.call(this, dt, ...a); tick(dt, a[0]); return r; }; }

const where = E => { let q = E.at; if (typeof q === 'function') q = q(H); if (!q) return null; if (q.isObject3D) return w.setFromMatrixPosition(q.matrixWorld); return Array.isArray(q) ? w.set(...q) : w.copy(q); };
const there = A => { let o = A.root; for (; o; o = o.parent) { if (!o.visible) return false; if (o.isScene) return true; } return false; };
function far(E) { const P = H.P; if (globalThis.READER?.on || /^(swing|lower|blow)$/.test(H.S?.sack?.state)) return null; /* he reads, or both arms are at his bag */ if (E.of) { if (!there(E.of)) return null; if (!E.tied) { E.tied = true; let g = null; E.of.root.traverse(m => { if (!g && m.isMesh && !m.userData.edge) g = m.geometry; }); g?.addEventListener('dispose', E.off); } } const reach = typeof E.r === 'function' ? E.r(H) : E.r; if (!E.seated && (P.still || P.grounded === false)) return null; if (E.when && !E.when(H)) return null; const q = where(E); if (!q || Math.abs(q.y - P.pos.y) > E.up && Math.abs(q.y - P.pos.y - 1) > E.up) return null;
  const dx = q.x - P.pos.x, dz = q.z - P.pos.z, d = Math.hypot(dx, dz), front = d > .3 && !E.back && !E.seated ? (dx * Math.sin(P.yaw) + dz * Math.cos(P.yaw)) / d : 1; if (d > reach + (E === cur ? .15 : 0)) return null; if (front < (E === cur ? -.5 : -.2) && d > .45) return null; return d + .5 * (1 - front) - (E.lead || 0); }
function pick() { let b = null, bd = 1e9, cd = null; for (const E of all) { let d; try { d = far(E); } catch (e) { console.error(e); all.delete(E); d = null; } if (d === null) continue; if (E === cur) cd = d; if (d < bd) { bd = d; b = E; } } return cd !== null && (held > 0 || cd - USE.keep <= bd || tapped?.E === cur) ? cur : b; }

function tick(dt, locked) { if (!B) button(); if (locked) { if (cur) drop(); return; }
  const n = pick(); if (n !== cur) { if (!n && lost < USE.lose && !spent) lost += dt; else { let_go(); cur = n; since = 0; lost = 0; spent = !!(finger || key); show(); } } else { lost = 0; since += dt; }
  if (tapped && tapped.E !== cur) tapped = null; /* tapped: he takes the step to it, then it happens */ const down = !!cur && n === cur && (finger !== null || key || tapped) && !spent && since > USE.arm; need = !cur ? 1 : tapped ? Math.min(cur.hold, cur.stand ? USE.step : 0) : cur.hold; if (down) held += dt; else if (held) let_go();
  const k = down || held ? Math.min(1, held / Math.max(.01, need)) : 0; B.arc(down && k && !tapped ? k : null, true); B.big(down ? 1.34 : 1); edgeStep(dt, k);
  if (down && cur.stand) step(dt);
  if (down && k >= 1) { const E = cur; if (E.run) { if (!running) { running = true; B.pop(1.12); got('tap'); } E.run(dt, H); if (tapped && (tapped.t -= dt) <= 0) { tapped = null; let_go(); } } else { spent = !!(finger || key); tapped = null; held = 0; B.pop(1.3); got('tap'); try { E.go?.(H, E); } catch (e) { console.error(e); rescue(); } } }
  if (cur) { const i = typeof cur.icon === 'function' ? cur.icon(H) : cur.icon; if (i !== last) B.icon(last = i); } }
function step(dt) { let q = cur.stand; if (typeof q === 'function') q = q(H); if (!q) return; const P = H.P, u = Math.min(1, dt / Math.max(dt, need - held + dt)), turn = Math.atan2(Math.sin(q[2] - P.yaw), Math.cos(q[2] - P.yaw)); P.pos.x += (q[0] - P.pos.x) * u; P.pos.z += (q[1] - P.pos.z) * u; if (q[2] !== undefined) P.yaw += turn * u; }
export function rescue() { for (const f of ends) try { f(); } catch (e) { console.error(e); } }
let need = 1; const tap = () => { tapped = { E: cur, t: USE.crank }; since = Math.max(since, USE.arm + .01); held = 0; };
function let_go() { if (running && cur) cur.end?.(H); running = false; held = 0; }
function drop() { let_go(); tapped = null; cur = null; since = lost = 0; show(); }
function show() { B?.show(!!cur); edge(cur); }

function button() { B = glass({ size: USE.size, icon: 'hand', label: 'use' }); last = 'hand'; const el = B.el, touch = USE.size + 10; el.id = 'use'; Object.assign(el.style, { width: touch + 'px', height: touch + 'px', zIndex: 6 }); B.show(false);
  // the place above the weapon, upright and sideways: below the throw button the aiming thumb lands (Colin, Dec 28)
  el.classList.add('c'); column(el, 1); el.style.margin = `${(GLASS.touch - touch) / 2}px`;
  el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (finger || !cur) return; finger = { id: e.pointerId, x: e.clientX, y: e.clientY, first: e.isPrimary, t: performance.now(), type: e.pointerType }; spent = false; try { el.setPointerCapture(e.pointerId); } catch (x) {} });
  // slides off before anything has happened: it was meant for the stick, so the stick gets this finger, from where it began
  el.addEventListener('pointermove', e => { const g = finger; if (!g || g.id !== e.pointerId || running || spent || g.type === 'mouse' || Math.hypot(e.clientX - g.x, e.clientY - g.y) < USE.slide) return; finger = null; held = 0; const c = window.CORNER.r.domElement; try { el.releasePointerCapture(g.id); } catch (x) {}
    c.dispatchEvent(new PointerEvent('pointerdown', { pointerId: g.id, clientX: g.x, clientY: g.y, isPrimary: g.first, pointerType: g.type, bubbles: true, cancelable: true })); });
  const up = e => { if (finger?.id === e.pointerId) { const did = e.type === 'pointerup' && !spent && !running && cur; finger = null; if (did) tap(); spent = false; } }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, up); addEventListener('pointerup', up);
  addEventListener('keydown', e => { if (e.code !== 'KeyE' || !cur) return; e.stopImmediatePropagation(); if (!e.repeat) { key = performance.now(); spent = false; } }, true); addEventListener('keyup', e => { if (e.code === 'KeyE') { const did = key && !spent && !running && cur; key = false; spent = false; if (did) tap(); } }); addEventListener('blur', () => { finger = null; key = spent = false; }); }

// THE LIGHT EDGE: a shell round the thing, pushed out by the same few pixels at every distance, only its far side is drawn. It hangs on the parts themselves, so it moves with them. Made once per thing, no cost while nothing is near
const EM = new T.ShaderMaterial({ side: T.BackSide, uniforms: { w: { value: new T.Vector2() } }, vertexShader: 'uniform vec2 w; void main(){ vec4 q=modelViewMatrix*vec4(position,1.); vec3 n=normalMatrix*normal; gl_Position=projectionMatrix*q; gl_Position.xy+=normalize(n.xy+1e-5)*w*gl_Position.w; }', fragmentShader: 'void main(){ gl_FragColor=vec4(1.,.965,.86,1.); }' });
// paper and other flat things have no far side: they get a rim that lies a hair behind them
const FM = EM.clone(); FM.uniforms = EM.uniforms; FM.side = T.DoubleSide; FM.vertexShader = EM.vertexShader.replace('*gl_Position.w; }', '*gl_Position.w; gl_Position.z+=.0006*gl_Position.w; }');
// Santa's own back hides most of what he can use: a softer edge shines through him. First the thing itself as a mask (stencil bit 64), then the shell round it, every pixel once
const MASK = EM.clone(), GHOST = EM.clone(); MASK.uniforms = { w: { value: new T.Vector2() } }; GHOST.uniforms = EM.uniforms; Object.assign(MASK, { side: T.DoubleSide, colorWrite: false, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 64, stencilFuncMask: 64, stencilWriteMask: 64, stencilFunc: T.AlwaysStencilFunc, stencilZPass: T.ReplaceStencilOp });
Object.assign(GHOST, { side: T.DoubleSide, transparent: true, depthWrite: false, depthTest: false, stencilWrite: true, stencilRef: 64, stencilFuncMask: 64, stencilWriteMask: 64, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp, fragmentShader: EM.fragmentShader.replace(',1.);', ',.5);') }); MASK.transparent = true;
const shells = new WeakMap(), age = root => { let n = 0; root.traverse(m => { if (m.isMesh && !m.userData.edge) n += m.geometry?.attributes?.position?.version || 0; }); return n; }; let lit = [], want = 0, wide = 0, look = 0;
function shell(root) { const old = shells.get(root), now = age(root); if (old && old.age === now) return old; if (old) for (const m of old) { m.parent?.removeFromParent(); m.geometry.dispose(); } const out = []; out.age = now; root.updateMatrixWorld(true); const bag = new Map();
  root.traverse(m => { const a = m.isMesh && m.geometry?.attributes; if (!a || !a.position || a.aA || m.userData.edge || m.isInstancedMesh || m.isSkinnedMesh || m.geometry.isInstancedBufferGeometry || m.userData.packed || a.position.count > 30000 || !a.aK && m.material?.side === T.BackSide) return; const p = m.parent; (bag.get(p) || bag.set(p, []).get(p)).push(m); });
  for (const [p, ms] of bag) { const pos = [], key = new Map(), nor = [], idx = [], a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3(), e = new T.Vector3();
    const at = v => { const k = Math.round(v.x * 500) + ',' + Math.round(v.y * 500) + ',' + Math.round(v.z * 500); let i = key.get(k); if (i === undefined) { i = pos.length / 3; key.set(k, i); pos.push(v.x, v.y, v.z); nor.push([]); } return i; };
    for (const m of ms) { m.updateMatrix(); const P = m.geometry.attributes.position, I = m.geometry.index, N = I ? I.count : P.count, g = i => I ? I.getX(i) : i; for (let i = 0; i + 2 < N; i += 3) { a.fromBufferAttribute(P, g(i)).applyMatrix4(m.matrix); b.fromBufferAttribute(P, g(i + 1)).applyMatrix4(m.matrix); c.fromBufferAttribute(P, g(i + 2)).applyMatrix4(m.matrix); n.copy(b).sub(a).cross(e.copy(c).sub(a)); if (!(n.lengthSq() > 1e-14)) continue; n.normalize(); for (const v of [a, b, c]) { const j = at(v), L = nor[j]; idx.push(j); if (!L.some(q => q.dot(n) > .98)) L.push(n.clone()); } } }
    if (!idx.length) continue; const box = new T.Box3().setFromArray(pos), size = box.getSize(new T.Vector3()).toArray(), mid = box.getCenter(new T.Vector3()), thin = size.indexOf(Math.min(...size)), flat = size[thin] < .09 * Math.max(...size); if (flat) for (let i = 0; i < nor.length; i++) { const d = new T.Vector3(...pos.slice(i * 3, i * 3 + 3)).sub(mid); d.setComponent(thin, 0); d.x /= size[0] || 1; d.y /= size[1] || 1; d.z /= size[2] || 1; nor[i] = [d]; }
    const G = new T.BufferGeometry(), nn = []; for (const L of nor) { n.set(0, 0, 0); for (const q of L) n.add(q); if (n.lengthSq() < 1e-6) n.copy(L[0]); n.normalize(); nn.push(n.x, n.y, n.z); } G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nn, 3)); G.setIndex(idx);
    /* in a group of their own: some parts write into every mesh they hold (folding paper) */ const G0 = new T.Group(); G0.userData.edge = 1; p.add(G0); for (const [mat, order] of [[flat ? FM : EM, 0], [MASK, 50], [GHOST, 51]]) { const M = new T.Mesh(G, mat); M.renderOrder = order; M.userData.edge = M.userData.noShadow = 1; M.visible = false; M.frustumCulled = false; G0.add(M); out.push(M); } }
  shells.set(root, out); return out; }
function edge(E) { let q = E?.edge; if (typeof q === 'function') q = q(H); want = q ? 1 : 0; if (!q) return; for (const m of lit) m.visible = false; lit = (Array.isArray(q) ? q : [q]).filter(Boolean).flatMap(shell); if (E.whole) lit = lit.filter(m => m.material !== MASK && m.material !== GHOST); wide = look = 0; for (const m of lit) m.visible = true; }
// the ghost is only for what Santa himself hides: never when he does not stand in the line of sight, and never when somebody else stands there (it was drawn right across her)
const g0 = new T.Vector3(), g1 = new T.Vector3(); const hidden = root => { const c = H?.cam, p = H?.P; if (!c || !p) return true; root.getWorldPosition(g0); const x = g0.x - c.position.x, z = g0.z - c.position.z, l = x * x + z * z || 1, off = q => { const t = ((q.x - c.position.x) * x + (q.z - c.position.z) * z) / l; return t > .02 && t < 1.05 ? Math.hypot(c.position.x + x * t - q.x, c.position.z + z * t - q.z) : 9; }; if (off(p.pos) > .85) return false; for (const f of globalThis.FOLK || []) if (f.pos && f.B?.root?.visible !== false && Math.hypot(f.pos.x - g0.x, f.pos.z - g0.z) > .2 && off(f.pos) < 1.5) return false; return true; }; void g1;
function edgeStep(dt, k) { if (want && cur && (look += dt) > .3) { look = 0; const w = wide; edge(cur); wide = w; } if (!lit.length) return; wide += ((want ? 1 + k * .7 : 0) - wide) * (1 - Math.exp(-14 * dt)); if (!want && wide < .06) { for (const m of lit) m.visible = false; lit = []; return; } const x = USE.edge * wide * 2; EM.uniforms.w.value.set(x / innerWidth, x / innerHeight); if (want) { const m0 = lit.find(m => m.material === GHOST); if (m0) { const v = hidden(m0.parent); for (const m of lit) if (m.material === MASK || m.material === GHOST) m.visible = v; } } }

// the small piece of an asset that lies at this place in the world (for the light edge, where nobody has said which piece is meant); null = nothing small enough
const bx = new T.Box3(), b1 = new T.Box3(), mid = new T.Vector3(), dim = new T.Vector3();
export function pieceAt(A, at, near = .5) { let best = null, bd = near; for (const n in A.parts) { const g = A.parts[n]; if (!g?.visible) continue; bx.makeEmpty(); for (const m of g.children) if (m.isMesh && m.visible && !m.userData.edge && !m.userData.packed && m.geometry.attributes.position?.count) { if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bx.union(b1.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)); } if (bx.isEmpty()) continue; const l = bx.getSize(dim).length(); /* a stray point can stretch the box: then the pivot counts */ const d = l > 1.7 ? mid.setFromMatrixPosition(g.matrixWorld).distanceTo(at) + (l > 3 ? 9 : .2) : bx.getCenter(mid).distanceTo(at) + l * .1; if (d < bd) { bd = d; best = g; } } return best; }

// Placed things with nobody to look after them (a gate, a lamp, a telescope): one button for all of them together, for the nearest one that has an action a hand can do. What has uses of its own is left alone.
//   pokes(() => list of assets)      once per page. An action marked self: true (its own step decides it) is never offered
export const HANDS = { open: 'hand', door: 'door', turn: 'turn', crank: 'turn', knock: 'hand', lamp: 'hand', ring: 'hand', pull: 'hand', play: 'hand', pay: 'hand', gift: 'gift', page: 'read', phone: 'hand', look: 'hand', press: 'hand', push: 'hand', lock: 'hand', serve: 'hand', drink: 'hand', cuckoo: 'hand', post: 'hand', tug: 'hand', hat: 'wear' };
export function pokes(list) {
  const boxes = new WeakMap(), inv = new T.Matrix4(), to = new T.Vector3(), at = new T.Vector3(); let A = null, act = '', seen = 0, own = new Set();
  const box = X => { let b = boxes.get(X); if (b) return b; b = new T.Box3(); const q = new T.Matrix4(), k = new T.Box3(); X.root.updateMatrixWorld(true); q.copy(X.root.matrixWorld).invert(); X.root.traverse(m => { if (!m.isMesh || m.userData.packed || m.userData.edge || m.geometry.isInstancedBufferGeometry || !m.geometry.attributes.position?.count) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); b.union(k.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld).applyMatrix4(q)); }); boxes.set(X, b); return b; };
  const does = X => { for (const n in HANDS) { const c = X.acts?.[n]; if (c && !c.near && !c.quiet && !c.self) return n; } return ''; };
  const look = P => { A = null; let d = USE.r; own = new Set([...all].map(E => E.of).filter(Boolean)); const bins = window.ARM?.SE?.all; for (const X of list()) { if (!X?.root || !X.root.visible) continue; const o = X.root.position; if (Math.hypot(o.x - P.pos.x, o.z - P.pos.z) > 9 || own.has(X) || bins?.some(e => e.A === X)) continue; const n = does(X); if (!n || X.acts[n].once && X.state[n].k || !there(X)) continue; const b = box(X); if (b.isEmpty()) continue; to.copy(P.pos).applyMatrix4(inv.copy(X.root.matrixWorld).invert()); to.set(Math.max(b.min.x, Math.min(b.max.x, to.x)), 0, Math.max(b.min.z, Math.min(b.max.z, to.z))).applyMatrix4(X.root.matrixWorld); const l = Math.hypot(to.x - P.pos.x, to.z - P.pos.z); if (l < d) { d = l; A = X; act = n; at.copy(to).setY(P.pos.y); } } };
  return use({ back: false, up: 9, icon: () => HANDS[act], at: H => { if (++seen % 6 === 0) look(H.P); return A && at; }, edge: () => A && (A.parts[act] || A.parts.door || A.parts.lid || A.parts.gate || pieceAt(A, at, 1.2)), go: () => { if (A) A.act(act); } });
}
