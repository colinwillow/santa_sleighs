// SHORT SHADOWS (Colin, Dec 26: "tall shadows, they're really weird ... they appear and then they disappear even though the gnomes haven't moved")
// The street's own shadow (look.js, bakeShadow) is drawn once, from the lamps, and is only for what never moves. Whatever moves, can be pushed or can be broken is left out of it from the beginning, and carries one flat shape on the snow instead:
// under its feet and a little way off from the lamp, never longer than it is tall. From its first moment to its last it is the same one, so nothing jumps, and nothing has to be drawn again in the middle of a fight.
//   const F = flats(S);  made with the place (street.js, place/empty.js), it runs by itself
//   const f = F.add({ root, r: [half width, half length], h, round, at, on });  f.end()
//     root: left out of the street's shadow for good. at(f): sets f.x, f.y, f.z, f.yaw, f.h itself (otherwise from root). on(): 0..1, how much of it is there. long: it may be so many times its height long; slope: [how the ground rises towards x, towards z], for something large on a hill
//   Things out of the kit are found by themselves: assets/sorts.js says which of them can move. pics(): the same for things that are only pictures at the moment (place/town.js)
import * as T from 'three';
import { SUN, DAY } from './day.js';
import { COMMON, U, L0, TILE, TOWN } from './look.js';
import { sorts } from '../../assets/sorts.js';
// most: so many at once. far: metres from the camera, soft: they come in over so many. len: the longest, in heights; box: things are seldom full up to their top, so much of the height counts; tall: how much longer that of a big one is as long as it sleeps; dim: the paint under it is multiplied by this; in: how much of it is left where the street's shadow lies already. swift: how quickly one comes and goes, long ones melt at slow
export const FLAT = { most: 150, far: 36, soft: 6, len: .9, dim: [.43, .68, .73], in: .35, swift: 7, slow: 1.1, head: .66, air: 4, tall: 1.9, box: .75 };
// what is pointed at the top
export const TIP = id => /^(gnome|soldier)/.test(id) ? .36 : /^(tree|sale|cut_tree|pine)/.test(id) ? .14 : 0;
const MONSTER = /^(gnome|present|stocking|wreath|snake|nutcracker|tree|puffer)(_(?!far)|$)/, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export function flats(S) {
  if (S.flat) return S.flat; const n = FLAT.most, own = [], things = new Map(), inv = new T.InstancedBufferGeometry();
  inv.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0]), 3)); inv.setIndex([0, 1, 2, 0, 2, 3]); const buf = k => { const a = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); a.setUsage(T.DynamicDrawUsage); inv.setAttribute(k, a); return a; }, iP = buf('iP'), iA = buf('iA'), iB = buf('iB'), iG = buf('iG'); inv.instanceCount = 0;
  // iP: middle and how dark; iA: its two half axes on the ground; iB: how far the top of it is thrown (in half axes), how much narrower it is there (0 = a box), how the ground rises that way
  const mesh = new T.Mesh(inv, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor,
    vertexShader: `in vec4 iP,iA,iB,iG; out vec2 q; out vec3 vP; flat out vec4 vB; flat out float vK;
void main(){ vec2 lo=min(vec2(-1.),iB.xy-1.)-.06, hi=max(vec2(1.),iB.xy+1.)+.06; q=mix(lo,hi,position.xy); vec2 w=iA.xy*q.x+iA.zw*q.y; float t=clamp(dot(q,iB.xy)/max(dot(iB.xy,iB.xy),1e-4),0.,1.); vP=iP.xyz+vec3(w.x,.025+iB.w*t+dot(w,iG.xy),w.y); vB=iB; vK=iP.w; vec4 v=viewMatrix*vec4(vP,1.); v.xyz*=.997; gl_Position=projectionMatrix*v; }`,
    fragmentShader: COMMON + `in vec2 q; in vec3 vP; flat in vec4 vB; flat in float vK; out vec4 o;
void main(){ vec2 B=vB.xy; float L=length(B), d;
  if(vB.z>0.){ float t=clamp(dot(q,B)/max(L*L,1e-4),0.,1.); d=length(q-B*t)-mix(1.,vB.z,t); }
  else { vec2 a=max(min(vec2(-1.),B-1.)-q, q-max(vec2(1.),B+1.)); d=max(a.x,a.y); if(L>1e-3) d=max(d,(abs(q.x*B.y-q.y*B.x)-abs(B.x)-abs(B.y))/L); }
  float k=1.-clamp(d/max(fwidth(d),1e-5)+.5,0.,1.); if(k<=0.) discard; k*=vK*mix(${FLAT.in.toFixed(2)},1.,shade(vP,vec3(0.,1.,0.),.5)); o=vec4(mix(vec3(1.),mix(vec3(${FLAT.dim}),vec3(.62,.75,.92),uDay),k),1.); }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.userData.noShadow = true; mesh.name = 'flat'; S.scene.add(mesh);
  // where the light throws it: away from every lamp near by, the nearest counts most, so it turns slowly from one lamp to the next and never jumps
  const out = { x: 0, z: 0 }; function away(x, z, h) { out.x = out.z = 0; const many = TOWN.cells.length > 1, i0 = many ? Math.round((x - L0.x) / TILE) : 0, j0 = many ? Math.round((z - L0.z) / TILE) : 0, e = many ? 1 : 0; let sum = 0; for (let i = i0 - e; i <= i0 + e; i++) for (let j = j0 - e; j <= j0 + e; j++) { const dx = x - L0.x - i * TILE, dz = z - L0.z - j * TILE, w = 1 / (1 + (dx * dx + dz * dz) ** 2 / 6561); sum += w; out.x += dx * w; out.z += dz * w; } const k = h / Math.max(4, L0.y - h) / sum; out.x *= k; out.z *= k; const D = SUN.now; if (D > 0) { const f = DAY.most * h / Math.hypot(SUN.dir.x, SUN.dir.z); out.x += (-SUN.dir.x * f - out.x) * D; out.z += (-SUN.dir.z * f - out.z) * D; } return out; }
  let made = 0; function put(f, k, dt) {
    const c = Math.cos(f.yaw), s = Math.sin(f.yaw), [a, b] = f.r, m = (f.long || 1) * FLAT.len; f.len = f.len === undefined ? m : m > f.len ? m : f.len + (m - f.len) * (1 - Math.exp(-FLAT.slow * dt));
    let { x, z } = away(f.x, f.z, f.h); const l = Math.hypot(x, z), most = f.h * Math.max(f.len, SUN.now * DAY.most); if (l > most) { x *= most / l; z *= most / l; } if (S.indoors) { x *= .3; z *= .3; } x += f.lx || 0; z += f.lz || 0;
    const g = S.ground(f.x, f.z), up = f.y - g > .3 ? 0 : clamp(S.ground(f.x + x, f.z + z) - f.y, -.4, .4), i = made++ * 4; iG.array[i] = f.slope ? f.slope[0] : 0; iG.array[i + 1] = f.slope ? f.slope[1] : 0;
    iP.array[i] = f.x; iP.array[i + 1] = f.y; iP.array[i + 2] = f.z; iP.array[i + 3] = k; iA.array[i] = a * c; iA.array[i + 1] = -a * s; iA.array[i + 2] = b * s; iA.array[i + 3] = b * c;
    iB.array[i] = (x * c - z * s) / a; iB.array[i + 1] = (x * s + z * c) / b; iB.array[i + 2] = f.round ? f.tip || FLAT.head : 0; iB.array[i + 3] = f.slope ? 0 : up; }
  // where a thing stands and how it lies, from its root: tipped over, its shadow lies along it
  const read = (f, root) => { const e = root.matrixWorld.elements, sy = Math.hypot(e[4], e[5], e[6]) || 1, uy = e[5] / sy, h = f.tall * sy, y = e[13], g = S.ground(e[12], e[14]); f.yaw = Math.atan2(e[8], e[10]); if (Math.abs(uy) < .5) f.yaw = Math.atan2(-e[2], e[0]); f.h = Math.max(.12, h * Math.abs(uy)); f.lx = e[4] / sy * h; f.lz = e[6] / sy * h; f.x = e[12]; f.z = e[14]; f.y = y - g > .3 ? (f.floor ? y : g) : Math.max(g, y - .1); f.lift = y - g; };
  // ---- things out of the kit
  const kind = (id, set, tags, size) => { const s = /^monsters$/.test(set) ? MONSTER.test(id) ? 'mon' : null : sorts(id, set, tags, size); return s === 'pole' || s === 'post' ? null : s; };
  function sift() { if (!S.here) return; for (const A of things.keys()) if (!S.here.has(A)) things.delete(A); for (const A of S.here) { if (things.has(A)) continue; const it = A.item, set = A.set?.id || A.set || ''; if (!it || typeof set !== 'string' || !set || A.fixed || A.sort0 === '' || !it.size || !kind(it.id.split('/').pop(), set, it.tags, it.size)) { things.set(A, null); continue; } const [w, h, d] = it.size, one = A.solids?.length === 1 && A.solids[0].r != null; things.set(A, { A, tall: h * (one || set === 'monsters' ? 1 : FLAT.box), round: one || set === 'monsters', tip: TIP(it.id.split('/').pop()), r: [Math.max(.06, w * .46), Math.max(.06, d * .46)], k: 1 }); } }
  // ---- what the street's shadow is drawn without: hide() before, show() after
  const hid = [], nil = []; let baking = false;
  const F = { S, mesh, own, things, kind, tick: 0, pics: null,
    add(o) { const f = { r: [.4, .4], h: 1, tall: o.h || 1, x: 0, y: 0, z: 0, yaw: 0, k: 1, ...o, end() { const i = own.indexOf(f); if (i >= 0) own.splice(i, 1); } }; own.push(f); return f; },
    hide() { baking = true; sift(); const off = o => { if (o?.visible) { o.visible = false; hid.push(o); } }; off(mesh); for (const f of own) if (!f.cast) { off(f.root); f.also?.forEach(off); } if (S.indoors) return;
      for (const f of things.values()) if (f) { const s = f.A.root.scale.x; f.r0 ||= f.r; f.r = [f.r0[0] * s, f.r0[1] * s]; off(f.A.root); }
      // the old street's own cars lie in its big meshes; a town's things in its pictures, those that can move at the end of the list
      for (const t of S.loose || []) if (t.name !== 'pole' && t.runs && t.solids?.length) for (const r of t.runs) { if (r.key !== 'solid' && r.key !== 'cut') continue; const a = r.D.made?.[r.key]?.geometry.attributes.position; if (!a?.array || !a.count) continue; const i = r.from * 9, l = a.array.slice(i, i + r.n * 9); if (!l.length) continue; a.array.fill(0, i, i + l.length); a.needsUpdate = true; nil.push([a, i, l]); }
      S.scene.traverse(m => { if (m.userData.cast === undefined || !m.visible) return; const g = m.geometry; nil.push([g, g.drawRange.count]); g.setDrawRange(0, m.userData.cast); }); },
    show() { for (const o of hid) o.visible = true; hid.length = 0; for (const [a, i, l] of nil) if (l) { a.array.set(l, i); a.needsUpdate = true; } else a.setDrawRange(0, i); nil.length = 0; baking = false; } };
  let last = 0; const eye = new T.Vector3(); function step(cam) { const now = performance.now() / 1000, dt = F.dt ?? clamp(now - last, 0, .1); last = now; if ((F.tick -= dt) <= 0) { F.tick = .3; sift(); } eye.setFromMatrixPosition(cam.matrixWorld); made = 0; const near = (x, z) => clamp((FLAT.far - Math.hypot(x - eye.x, z - eye.z)) / FLAT.soft);
    const go = (f, want) => { f.k += (want - f.k) * (1 - Math.exp(-FLAT.swift * dt)); const k = f.k * near(f.x, f.z) * clamp(1 - Math.max(0, f.lift || 0) / FLAT.air); if (k > .02 && f.y > -30 && made < n) put(f, k, dt); };
    for (const f of own) { if (f.at) f.at(f); else read(f, f.root); go(f, f.on ? +f.on() : +shown(f.root)); }
    if (!S.indoors && !S.shut) { const w = S.scene; for (const f of things.values()) { if (!f) continue; const R = f.A.root; if (R.parent !== w || !R.visible || f.A.sort0 === '' || f.A.driven) { f.k = 1; continue; } const e = R.matrixWorld.elements; if (Math.hypot(e[12] - eye.x, e[14] - eye.z) > FLAT.far) continue; read(f, R); go(f, f.A.root.userData.held ? 0 : 1); }
      const L = F.pics?.(); if (L) for (const f of L) if (made < n && near(f.x, f.z) > 0) put(f, near(f.x, f.z), dt); }
    inv.instanceCount = made; mesh.visible = made > 0; for (const a of [iP, iA, iB, iG]) { a.clearUpdateRanges(); a.addUpdateRange(0, made * 4); a.needsUpdate = true; } }
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const before = S.scene.onBeforeRender; S.scene.onBeforeRender = function (r, s, c, t) { before.call(this, r, s, c, t); if (!baking && !s.overrideMaterial) step(c); };
  // a car of the old street that has not been touched yet
  F.street = () => { for (const t of S.loose || []) if (t.name !== 'pole') { const s = t.solids?.[0]; if (!s) continue; const w = s.r ?? s.hx ?? Math.abs(s.x1 - s.x0) / 2, d = s.r ?? s.hz ?? Math.abs(s.z1 - s.z0) / 2; const f = { root: null, r: [w, d], h: s.y1 - Math.max(0, s.y0), at: f => { f.root = t.root || null; if (t.root) { read(f, t.root); f.yaw += s.yaw || 0; } else { f.x = s.x ?? (s.x0 + s.x1) / 2; f.z = s.z ?? (s.z0 + s.z1) / 2; f.y = S.ground(f.x, f.z); f.yaw = s.yaw || 0; } }, on: () => !S.indoors && !S.shut }; f.tall = f.h; F.add(f); }
  // the snowman everybody knows; asleep, a tall one throws a long one
  if (S.man) F.add({ root: S.man, r: [1.15, 1.05], h: 3.7, round: 1, long: FLAT.tall }); }; F.street();
  S.scene.userData.flat = F; return S.flat = F;
}
