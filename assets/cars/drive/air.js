// The street for somebody who drives: what hangs over the road (wires, lamp arms, transformers, the poles) becomes its own layer that dissolves in dots when it is nearer than the car,
// and the one big mesh of the street is cut into pieces along the road, so that what is out of the picture costs nothing.
// const O = air(S); O.fade(k, depth): k 0..1, everything nearer than `depth` metres
import * as T from 'three';
import { U } from '../../../pieces/corner/look.js';
// the poles, whole: foot x, z and how much each leans (things.js)
const POLES = [[2.86, -10.6, .2], [2.95, -20.5, -.17], [3.1, -42, -.12], [3.2, -66, .05], [3, 5.5, .06], [-3.6, -78, .04], [-3.7, 22, .1]];
const OVER = (x, y, z) => (y > 3.9 && x > -4.3 && x < 4.7) || (y > -.8 && POLES.some(p => Math.abs(z - p[1]) < (y > 2.9 ? .9 : .5) && Math.abs(x - p[0] - y * Math.tan(p[2])) < (y > 5.6 ? 3.8 : y > 2.9 ? 1 : .5))), CUTS = [-5, -9, -14, -20, -27, -34], BACK = [8, 16, 28];
// some corners of a mesh (or some lines of an instanced one) as a new one
function take(m, keep, n) {
  const g = m.geometry, lines = g.isInstancedBufferGeometry, G = lines ? new T.InstancedBufferGeometry() : new T.BufferGeometry(); if (lines) { G.setIndex(g.index); G.setAttribute('position', g.attributes.position); }
  for (const k in g.attributes) { const a = g.attributes[k], s = a.itemSize; if (lines && !a.isInstancedBufferAttribute) continue; const step = lines ? s : s * 3, o = new a.array.constructor(n * step); let w = 0; for (let i = 0; i < keep.length; i++) if (keep[i]) { o.set(a.array.subarray(i * step, i * step + step), w); w += step; } G.setAttribute(k, lines ? new T.InstancedBufferAttribute(o, s, a.normalized) : new T.BufferAttribute(o, s, a.normalized)); }
  if (lines) { G.instanceCount = n; const A = G.attributes.aA.array, B = G.attributes.aB.array, b = new T.Box3(), v = new T.Vector3(); for (let i = 0; i < n * 4; i += 4) { b.expandByPoint(v.set(A[i], A[i + 1], A[i + 2])); b.expandByPoint(v.set(B[i], B[i + 1], B[i + 2])); } G.boundingSphere = b.getBoundingSphere(new T.Sphere()); G.boundingSphere.radius += .5; } else G.computeBoundingSphere();
  const M = new T.Mesh(G, m.material); M.userData = { ...m.userData }; M.renderOrder = m.renderOrder; return M;
}
export function air(S) {
  const gone = { value: new T.Vector2(0, 0) }, mats = new Map(), HEAD = 'uniform vec2 uGone; float away(float d){ return uGone.x*(1.-smoothstep(uGone.y,uGone.y+5.,d)); }\n';
  const thin = m => { if (!mats.has(m)) { const c = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, ...m.uniforms, uGone: gone }, vertexShader: m.vertexShader, fragmentShader: m.fragmentShader, side: m.side }); if (m.vertexShader.includes('in vec4 aA')) c.vertexShader = m.vertexShader.replace('void main(){', HEAD + 'void main(){').replace('g.xy+=(r*position.y', 'float gn=away(g.w); if(gn>.96){ gl_Position=vec4(2.,2.,2.,1.); return; } px*=1.-gn; g.xy+=(r*position.y'); else c.fragmentShader = m.fragmentShader.replace('void main(){', HEAD + 'void main(){ { float g=away(vD); if(g>0.){ vec2 h=mat2(.707,-.707,.707,.707)*(gl_FragCoord.xy/(6.5*uPx.z)); if(length(fract(h)-.5)<mix(-.02,.74,g)) discard; } }'); mats.set(m, c); } return mats.get(m); };
  const roots = []; for (const o of S.scene.children.slice(0, S.scene.children.indexOf(S.man))) if (o !== S.road && !o.isPoints) o.traverse(m => { if (m.isMesh && m.geometry.attributes.position.count && (m.geometry.attributes.aA || m.geometry.attributes.normal?.itemSize === 4)) roots.push(m); });
  for (const m of roots) { const g = m.geometry, line = !!g.attributes.aA, n = line ? g.attributes.aA.count : g.attributes.position.count / 3, up = new Uint8Array(n), cell = new Uint8Array(n), big = n > 2500, cuts = m.parent === S.rear ? BACK : CUTS, two = !line && n > 30000, count = {}; let over = 0;
    for (let i = 0; i < n; i++) { let z = 0, x = 0, top = -9; if (line) { const a = g.attributes.aA.array, b = g.attributes.aB.array; up[i] = [a, b].every(o => OVER(o[i * 4], o[i * 4 + 1], o[i * 4 + 2]) || (o[i * 4 + 1] > 3.3 && Math.abs(o[i * 4]) < 5.6)) ? 1 : 0; z = (a[i * 4 + 2] + b[i * 4 + 2]) * 1.5; } else { const p = g.attributes.position.array; up[i] = 1; for (let k = 0; k < 3; k++) { const q = i * 9 + k * 3; x += p[q]; z += p[q + 2]; if (!OVER(p[q], p[q + 1], p[q + 2])) up[i] = 0; top = Math.max(top, p[q + 1]); } if (top < 1.1) up[i] = 0; } if (big) cell[i] = 1 + cuts.filter(c => z / 3 < c).length * 2 + (two && x > 0 ? 1 : 0); if (up[i]) over++; else count[cell[i]] = (count[cell[i]] || 0) + 1; }
    if (!over && !big) continue; const G = new T.Group(); for (const c in count) G.add(take(m, up.map((u, i) => !u && cell[i] == c ? 1 : 0), count[c])); if (over) { const M = take(m, up, over); M.material = thin(m.material); G.add(M); }
    const P = m.parent, i = P.children.indexOf(m); P.remove(m); P.add(G); P.children.splice(P.children.indexOf(G), 1); P.children.splice(i, 0, G); g.dispose(); }
  // outlines further off than 28 m are thinner than a dot
  const rims = []; for (const o of S.scene.children.slice(0, S.scene.children.indexOf(S.man))) o.traverse(m => { if (m.isMesh && m.material.side === T.BackSide && m.geometry.attributes.normal && !m.geometry.attributes.uv) { m.geometry.computeBoundingBox(); rims.push([m, m.geometry.boundingBox.min.z, m.geometry.boundingBox.max.z]); } });
  // the snowman beside the road is off the stage while he stands right before the lens
  let hid = false;
  return { gone, fade(k, d) { gone.value.set(k, d); }, step(z, c) { { const m = S.man, near = c && m && !S.stage?.snowman && Math.hypot(c.x - m.position.x, c.z - m.position.z) < 7; if (near && m.visible) { m.visible = false; hid = true; } else if (!near && hid) { m.visible = true; hid = false; } } for (const [m, a, b] of rims) m.visible = Math.max(a - z, z - b) < 28; } };
}
