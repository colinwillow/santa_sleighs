// Santa out of bed: long johns instead of trousers, belt and braces, a sock instead of his left boot, his eyes shut. A second paint over his own skin, only on those triangles (undress.py); his model stays as it is.
//   const U = await undress(H);   U.pants(false) = in his long johns, U.boot(false), U.lids(true) = asleep.   null for another Santa: he stays dressed
import * as T from 'three';
import { picture } from '../../pieces/corner/strips.js';
const at = f => new URL('./' + f, import.meta.url).href;
export async function undress(H) {
  const { B } = H, K = B.kit, J = await (await fetch(at('bare.json'))).json(), all = (B.skin.geometry.userData.was || B.skin.geometry).index; if (all.count !== J.n) return null;
  // his bare skin's paint (9 MB) comes when it is wanted and goes when he has been dressed for a while
  let paint = null, off = 0; const base = B.skin.material, M = base.clone(); M.uniforms = { ...base.uniforms, uMap: { value: null }, uLit: { value: null } }; M.depthFunc = T.LessEqualDepth;
  const G = new T.BufferGeometry(); for (const n in B.skin.geometry.attributes) G.setAttribute(n, B.skin.geometry.attributes[n]);
  const m = new T.SkinnedMesh(G, M); m.bind(B.skin.skeleton, B.skin.bindMatrix); m.frustumCulled = false; m.renderOrder = 8.5; m.userData.noShadow = 1; m.onBeforeRender = () => { M.uniformsNeedUpdate = true; }; B.skin.parent.add(m); m.position.copy(B.skin.position); m.quaternion.copy(B.skin.quaternion); m.scale.copy(B.skin.scale);
  const on = { pants: false, boot: false, lids: false }, a = all.array; let last = '';
  const draw = () => { const k = Object.keys(on).filter(n => on[n]).join(); if (k === last) return; last = k; const o = []; for (const n in on) if (on[n]) for (let i = 0; i < J[n].length; i += 2) for (let t = J[n][i] * 3, e = t + J[n][i + 1] * 3; t < e; t++) o.push(a[t]); G.setIndex(new T.BufferAttribute(new Uint16Array(o), 1)); show(); want(); };
  let hid = false; const show = () => { m.visible = !hid && last !== '' && !!M.uniforms.uMap.value; };
  const want = () => { clearTimeout(off); if (last === '') { if (paint) off = setTimeout(() => { const p = paint; paint = null; M.uniforms.uMap.value = M.uniforms.uLit.value = null; p.then(l => l.forEach(t => t.dispose())); }, 8000); return; } if (paint) return; /* a moment later: at the start he may be dressed again in the same breath */ off = setTimeout(() => { const p = paint = Promise.all(['bare.webp', 'bare_lit.webp'].map(f => picture(at(f), { type: T.UnsignedShort5551Type }))); p.then(([a, b]) => { if (paint !== p) return; M.uniforms.uMap.value = a; M.uniforms.uLit.value = b; show(); }, () => { paint = null; }); }, /[?&](karen|at)=/.test(location.search) ? 20000 : 0); };
  m.visible = false; const hide = B.hide; B.hide = h => { hide.call(B, h); hid = !!h; show(); };
  return { mesh: m, pants(w) { on.pants = !w; draw(); }, boot(w) { on.boot = !w; draw(); }, lids(s) { if (B.mug) { /* the new head has lids of its own */ B.mug.sleep = !!s; return; } on.lids = !!s; draw(); }, get bare() { return { ...on }; } };
}
