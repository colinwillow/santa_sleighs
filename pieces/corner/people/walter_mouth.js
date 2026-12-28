// WALTER'S MOUTH AND FIST (Colin, Dec 28: "Walter's teeth look messed up, like they're not actually in his mouth").
// His model has a fold between upper lip and chin and nothing behind it. Here the chin goes down, the opening is cut out of the skin dot by dot (one smooth, slightly crooked oval, dark line round it), and behind the skin lie a dark hollow, two teeth hanging from above and a low tongue.
// All of it is part of his body: the same draw, the same light, and the lip covers the teeth from every side because they really are behind it. Far off too (afar.js: userData.plain, tail).
//   body.js: cut(shaders) and build(skin, ink) for whoever has `jaw` in WHO;   B.jaw.value = 0 shut .. 1 wide open
//   person.js: const X = walter(B);  X.talk(seconds) his mouth moves so long;  X.step(dt, weight of the clip `fist`)
// The space: his mesh as he stands with his arms out, 1 = half his height (.85 m), x to his left, y from his middle, z forward
import * as T from 'three';
import { fist } from '../santa/fist.js';
// He scolds, he never laughs (Colin's producer, Dec 28): the corners go DOWN with the cheeks, the upper edge is an arch, the lower lip is pushed up in the middle, wide open it is square.
// drop: how far the chin goes down; pull: how far the corners do; push: how much less the lower lip goes down in the middle; wide: half the opening; top: its upper edge in the middle, side: at the corners when shut; low: how far the lower lip lies under it when shut; line: the dark edge; lip: the band under it; brow: how far the inner ends of his brows come down
export const MOUTH = { drop: .074, pull: .044, push: .16, wide: .052, top: .6365, side: .6225, low: .010, line: .0036, lip: .012, crook: .0025, brow: .016, cavity: [.13, .045, .035], teeth: [.90, .80, .54], tongue: [.62, .24, .21],
  // each tooth: middle, half width, lower end
  tooth: [[-.0150, .0125, .6005], [.0125, .0118, .6075]], speed: 16 };
// the fist: how much bigger the hand gets with it, so that one reads it from across the street; turn: the wrist turns the fingers to whoever he scolds (his clip shows them only the edge of the hand)
export const FIST = { big: 1.3, turn: -1.7 };
const f = x => x.toFixed(5), v3 = a => `vec3(${a.map(f).join(',')})`, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const M = MOUTH, VERT = `in float aMo; in float aJaw; in float aBrow; uniform float uJaw,uMad; out vec3 vR; out float vMo;
vec3 jawed(vec3 p){ p.y-=aJaw*uJaw*${f(M.drop)}; p.z-=aJaw*uJaw*${f(M.drop * .18)}; p.y+=aBrow*uMad*${f(M.brow)}; return p; }\n`;
// > 0 inside the opening, < 0 outside: how far to its edge
const HOLE = `in vec3 vR; in float vMo; uniform float uJaw;
float hole(){ if(uJaw<.01||vMo>.5||vR.z<.07) return -1.; float ax=abs(vR.x-.001), w=ax/${f(M.wide)}; if(w>1.06) return -1.; float w4=w*w*w*w, rest=${f(M.top)}-${f(M.top - M.side)}*w4, tilt=${f(M.crook)}*vR.x/${f(M.wide)}*uJaw, top=rest-uJaw*${f(M.pull)}*smoothstep(.006,.050,ax)+tilt, low=rest-${f(M.low)}-uJaw*${f(M.drop)}*(1.-.08*w4)*(1.-${f(M.push)}*exp(-ax*ax/.0005))+tilt; low=mix(top,low,smoothstep(0.,.14,uJaw));
/* what is left of the fold behind the lips */ if(w<.98&&vR.y<top&&vR.y>low&&vR.z<.146-.041*pow(ax/.056,3.)) return 1.;
vec3 e=vec3(top-vR.y,vR.y-low,${f(M.wide)}-ax); float m=min(e.x,min(e.y,e.z)), k=.005; vec2 c=max(k-vec2(min(e.x,e.y),e.z),0.); return min(m,k-length(c)); }\n`;
const once = (s, a, b) => { if (!s.includes(a)) console.warn('walter_mouth: no place for', a.slice(0, 40)); return s.replace(a, b); };
export function cut({ VS, FS, HV, HF }) {
  const v = s => once(once(s, 'void main(){', VERT + 'void main(){ vMo=aMo;'), 'vec3 transformed=position,', 'vec3 transformed=jawed(position); vR=transformed; vec3');
  let fs = once(FS, 'void main(){', HOLE + 'void main(){ float ho=hole(); if(ho>0.) discard;'); const EDGE = `float he=ho>-.9?smoothstep(${f(-M.line - .0009)},${f(-M.line)},ho):0., hl=ho>-.9&&vR.y<${f(M.side - .004)}-uJaw*${f(M.pull)}?smoothstep(${f(-M.lip)},${f(-M.line)},ho)*(1.-he)*smoothstep(.02,.25,uJaw):0.;`;
  const own = (x, k) => `if(vMo>.5) ${x}=(vMo<1.5?${v3(M.cavity)}:vMo<2.5?${v3(M.teeth)}:${v3(M.tongue)})*${k}; else { ${x}=mix(${x},${x}*vec3(.84,.66,.62),hl); ${x}=mix(${x},vec3(.16,.07,.05),he); }`;
  fs = once(fs, 'N=normalize(vN),', 'N0=normalize(vN),'); fs = once(fs, 'if(!gl_FrontFacing) N=-N;', `${EDGE} ${own('a', '1.')} vec3 N=N0; if(!gl_FrontFacing) N=-N;`); fs = fs.replace('L=normalize(uKey', 'L=normalize(uKey');
  fs = once(fs, 'vec3 dk=texture(uLit,vU).rgb;', `vec3 dk=texture(uLit,vU).rgb; ${own('dk', '.74')}`);
  // the light along his edge: not on the fingers (it lay in flecks all over them) and not in the mouth
  fs = once(fs, 'smoothstep(.6,1.,uLine)*', 'smoothstep(.6,1.,uLine)*step(abs(vMo),.25)*(1.-step(.02,uJaw)*step(abs(vR.y-.600),.045)*step(vR.z,.138)*step(.07,vR.z)*step(abs(vR.x),.07))*');
  const hf = once(HF, 'void main(){', HOLE + `void main(){ if(hole()>${f(-M.line * .5)}) discard;`);
  return { VS: v(VS), FS: fs, HV: v(HV), HF: hf };
}
// how much a point goes along with the chin; the corners and the cheek over them go down by `pull`
function weight(x, y, z) { const ax = Math.abs(x), w = x / .070, line = .6335 - .0285 * w * w, front = sm(.012, .13, z), pull = M.pull / M.drop * sm(.006, .050, ax) * sm(.115, .070, ax), up = pull * sm(.715, .640, y); if (!(Math.abs(w) < 1 && y < line - .0025 && z > .075)) return front * (Math.abs(w) < 1 && y > line - .0025 ? up : Math.max(up * sm(.50, .60, y), sm(.612, .535, y) * (1 - .2 * sm(.57, .50, y))));
  const q = (ax / M.wide) ** 4, full = (1 - .08 * q) * (1 - M.push * Math.exp(-ax * ax / .0005)), edge = sm(.046, .061, ax), lip = full * (1 - edge) + pull * edge, t = sm(.612, .535, y); return front * (lip + (Math.max(lip, .9) - lip) * t) * (1 - .2 * sm(.57, .50, y)); }
// his brows: the inner ends come down, the outer ends go up a little
const brow = (x, y, z) => sm(.05, .10, z) * sm(.800, .822, y) * sm(.935, .875, y) * (Math.abs(x) < .02 ? -.8 : -1 + 1.25 * sm(.03, .13, Math.abs(x)));
// bare: he has his new head (walterhead.js), only his hand is needed from here
export function build(skin, ink, bare = false) {
  const names = skin.skeleton.bones.map(b => b.name), head = names.indexOf('mixamorig_Head'), neck = names.indexOf('mixamorig_Neck');
  const more = (g, parts) => { const n = g.attributes.position.count, add = parts.reduce((s, p) => s + p.p.length / 3, 0), G = new T.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize, A = new (k === 'skinIndex' ? Uint16Array : Float32Array)((n + add) * s); for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) A[i * s + j] = a.getComponent(i, j); G.setAttribute(k, new T.BufferAttribute(A, s)); }
    const mo = new Float32Array(n + add), jw = new Float32Array(n + add), br = new Float32Array(n + add), p = G.attributes.position, si = G.attributes.skinIndex, sw = G.attributes.skinWeight, tail = []; for (let i = 0; i < n; i++) { let h = 0, fi = 0; for (let j = 0; j < 4; j++) { const b = si.getComponent(i, j), w = sw.getComponent(i, j); if (b === head || b === neck) h += w; if (/Hand(Index|Middle|Ring|Pinky|Thumb)/.test(names[b])) fi += w; } if (!bare && h > .5 && p.getY(i) > .47) { const q = [p.getX(i), p.getY(i), p.getZ(i)]; jw[i] = weight(...q); br[i] = brow(...q); } if (fi > .3) mo[i] = -1; }
    let o = n; for (const q of parts) { p.array.set(q.p, o * 3); G.attributes.normal.array.set(q.n, o * 3); for (let i = 0; i < q.p.length / 3; i++) { si.setXYZW(o + i, head, 0, 0, 0); sw.setXYZW(o + i, 1, 0, 0, 0); mo[o + i] = q.id; jw[o + i] = q.id === 3 ? .82 : 0; } for (const i of q.i) tail.push(o + i); o += q.p.length / 3; }
    G.setAttribute('aMo', new T.BufferAttribute(mo, 1)); G.setAttribute('aJaw', new T.BufferAttribute(jw, 1)); G.setAttribute('aBrow', new T.BufferAttribute(br, 1)); G.setIndex([...g.index.array, ...tail]);
    // far off he is made of fewer triangles, worked out for an open hand: closed, its outline stood out as black bars. So his right hand stays whole
    const whole = new Uint8Array(n), I = g.index.array; for (let i = 0; i < n; i++) { let h = 0; for (let j = 0; j < 4; j++) if (/RightHand/.test(names[si.getComponent(i, j)])) h += sw.getComponent(i, j); whole[i] = h > .5 ? 1 : 0; } let hand = 0; for (let i = 0; i < I.length; i += 3) if (whole[I[i]] && whole[I[i + 1]] && whole[I[i + 2]]) { tail.push(I[i], I[i + 1], I[i + 2]); hand++; }
    G.userData = { ...g.userData, plain: n, tail, whole, hand }; return G; };
  // the hollow: a pouch behind the lips, seen from inside
  const zl = x => .083 + .080 * (1 - Math.min(1, Math.abs(x) / .068) ** 2.4), N = 28, rings = [[1, 0, .013], [1.06, .18, 0], [1.02, .6, 0], [.75, .95, 0], [0, 1, 0]], C = { id: 1, p: [], n: [], i: [] };
  rings.forEach(([k, b, off], r) => { for (let i = 0; i < N; i++) { const t = i / N * 2 * Math.PI, sq = v => Math.sign(v) * Math.abs(v) ** .75, x = sq(Math.cos(t)) * .066 * k, y = .592 + sq(Math.sin(t)) * .050 * k, z = (zl(sq(Math.cos(t)) * .066) - .008) * (1 - b) + .070 * b; C.p.push(x, y, z); C.n.push(-Math.cos(t) * .5, -Math.sin(t) * .5, .7); if (r) { const j = (i + 1) % N, a = (r - 1) * N; C.i.push(a + i, a + j, r * N + i, a + j, r * N + j, r * N + i); } } });
  // a rounded block; dark = its outline, the same block a little bigger and inside out
  const block = (id, [x, y, z], [a, b, c], e, dark = 0) => { const U = 14, W = 10, o = { id, p: [], n: [], i: [] }, pw = v => Math.sign(v) * Math.abs(v) ** e; for (let j = 0; j <= W; j++) for (let i = 0; i <= U; i++) { const u = i / U * 2 * Math.PI, v = (j / W - .5) * Math.PI, X = pw(Math.cos(v)) * pw(Math.sin(u)), Y = pw(Math.sin(v)), Z = pw(Math.cos(v)) * pw(Math.cos(u)), n = new T.Vector3(X / a, Y / b, Z / c).normalize(); o.p.push(x + X * (a + dark), y + Y * (b + dark), z + Z * (c + dark)); o.n.push(n.x, n.y, n.z); if (i < U && j < W) { const q = j * (U + 1) + i, s = q + U + 1; dark ? o.i.push(q, s, q + 1, q + 1, s, s + 1) : o.i.push(q, q + 1, s, q + 1, s + 1, s); } } return o; };
  const parts = [C, block(3, [0, .604, .108], [.036, .013, .036], 1)]; for (const [x, w, y] of M.tooth) for (const d of [0, .0016]) parts.push(block(d ? 1 : 2, [x, (y + .642) / 2, .1345], [w, (.642 - y) / 2, .0045], .42, d));
  if (bare) parts.length = 0; skin.geometry = more(skin.geometry, parts); if (ink) ink.geometry = more(ink.geometry, []);
}
export function walter(B) {
  const F = fist(B, 'Right'), shut = F.round(), hand = B.bones.mixamorig_RightHand, bone = n => B.bones['mixamorig_RightHand' + n]; let left = 0, t = 0, open = 0, mad = 0;
  // his thumb lies across the first three fingers: each of its joints looks at a point on top of them, in the space of the hand
  { const all = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'].flatMap(n => [1, 2, 3].map(i => bone(n + i))), was = all.map(o => o.quaternion.clone()); F.lay(shut); const inv = new T.Matrix4(), V = () => new T.Vector3(), at = o => { o.updateWorldMatrix(true, false); return V().setFromMatrixPosition(o.matrixWorld).applyMatrix4(inv); }; hand.updateWorldMatrix(true, false); inv.copy(hand.matrixWorld).invert();
    const mid = (n, k) => at(bone(n + 2)).lerp(at(bone(n + 3)), k), out = z => V().set(0, 0, -z * F.L), goal = [mid('Index', .45).add(out(.62)), mid('Middle', .5).add(out(.60)), mid('Ring', .5).add(out(.55))], q = new T.Quaternion(), r = new T.Quaternion(), th = [1, 2, 3].map(i => bone('Thumb' + i));
    th.forEach((o, i) => { const p = at(o), next = th[i + 1], tip = next ? at(next) : p.clone().add(p.clone().sub(at(th[1]))); if (!next) { const L = o.position.length(); tip.copy(V().set(0, L, 0).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } r.setFromUnitVectors(tip.sub(p).normalize(), goal[i].sub(p).normalize()); /* from the hand's space into the parent's */ q.identity(); for (let k = o.parent; k !== hand; k = k.parent) q.premultiply(k.quaternion); o.quaternion.premultiply(q.clone().invert().multiply(r).multiply(q)); });
    shut.thumb = th.map(o => o.quaternion.clone()); all.forEach((o, i) => o.quaternion.copy(was[i])); }
  const tw = new T.Quaternion(), UP = new T.Vector3(0, 1, 0);
  return { talk(s) { left = Math.max(left, s); }, quiet() { left = 0; },
    step(dt, k) { t += dt; left -= dt; /* he scolds with his fist up, heard or not */ const on = left > 0 || k > .6, to = on ? .16 + .72 * Math.abs(Math.sin(t * 8.3) * Math.sin(t * 3.1 + .6)) : 0; open += (to - open) * (1 - Math.exp(-M.speed * dt)); if (B.jaw && dt > 0) { B.jaw.value = open < .008 ? 0 : open; mad += ((on ? 1 : 0) - mad) * (1 - Math.exp(-6 * dt)); B.mad.value = mad; }
      const u = k * k * (3 - 2 * k); F.lay(shut, u); hand.scale.setScalar(1 + (FIST.big - 1) * u); if (u > 0) hand.quaternion.multiply(tw.setFromAxisAngle(UP, FIST.turn * u)); } };
}
