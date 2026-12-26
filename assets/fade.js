// THE WALL WITH THE DOOR DOES NOT POP (Colin, Dec 26: "I was just talking about a small little fade instead of a pop").
// Only what stands between the lens and him at a door (its wall, the frame, the leaf, what hangs on them) goes and comes in our dots, FADE.time seconds. Everything else switches as it always did.
// const f = fade(root, [groups]); every frame: f.before() before anybody touches their `visible`, f.after(near) after it. near = he is close enough for it to be worth having ready.
// How: a thin copy of each mesh over the same numbers, drawn with holes; the real thing stays off as long as the copy is on. So the rest of the asset keeps its paint, nothing is searched for and nothing is drawn twice.
import * as T from 'three';
import { U } from '../pieces/corner/look.js';
export const FADE = { time: .25, off: false };
const RE = /void main\(\s*\)\s*\{/, PX = { value: 1 }, LAMP = ['uP', 'uC'], ONE = ['uSh', 'uSky', 'uDusk', 'uAir', 'uSelf'];
const DOTS = 'uniform float uK5,uPx5; void main(){ { vec2 p=mat2(.707,-.707,.707,.707)*gl_FragCoord.xy/(6.5*uPx5); if(length(fract(p)-.5)<uK5*.74) discard; } ';
export function fade(root, groups) {
  // its light is the light it was last seen in: the lamps change in the picture in which he comes in
  const lit = Object.fromEntries([...LAMP.map(n => [n, { value: U[n].value.map(v => v.clone()) }]), ...ONE.filter(n => U[n]).map(n => [n, { value: U[n].value }])]), box = new T.Group(), L = groups.map(g => ({ g, k: 0, on: true, veil: false, k5: { value: 0 }, m: null })), was = new T.Vector3(1e6, 0, 0), at = new T.Vector3(); let t0 = -1, made = 0, live = false; box.name = 'fade'; box.userData.alive = box.userData.noShadow = true; box.matrixAutoUpdate = false; box.visible = false;
  // while its copy is on the real thing answers "not visible"; what the rooms write into it is kept. Nobody asked for a while: it is there again
  for (const l of L) { let own = l.g.visible; Object.defineProperty(l.g, 'visible', { configurable: true, enumerable: true, get: () => own && !(l.veil && U.uT.value - t0 < .3), set: v => { own = v; } }); }
  const scene = () => { let o = root; while (o.parent) o = o.parent; return o.isScene ? o : null; }, seen = o => { for (; o && !o.isScene; o = o.parent) if (!o.visible) return false; return !!o; };
  const paint = (m, k5) => { if (!m.isShaderMaterial || !RE.test(m.fragmentShader) || m.transparent) return null; const u = m.uniforms; m.uniforms = {}; const r = m.clone(); m.uniforms = u; r.uniforms = { ...u, ...Object.fromEntries(Object.entries(lit).filter(([n]) => u[n])), uK5: k5, uPx5: PX }; r.fragmentShader = m.fragmentShader.replace(RE, () => DOTS); return r; };
  const make = () => { for (const l of L) { l.m = []; l.g.traverse(o => { if (!o.isMesh || o.isSkinnedMesh || o.userData.packed || !o.geometry.attributes.position || Array.isArray(o.material)) return; const p = paint(o.material, l.k5); if (!p) return; const c = new T.Mesh(o.geometry, p); c.matrixAutoUpdate = false; c.renderOrder = o.renderOrder; c.frustumCulled = o.frustumCulled; c.userData.alive = c.userData.noShadow = true; c.visible = false; box.add(c); l.m.push([o, c]); }); } };
  // the paint is mixed beside the page while he is still metres away; then each copy is drawn once with nothing left of it, so that its numbers are up there, too
  const ready = () => { const s = scene(), C = globalThis.CORNER; if (!s || !C?.r) return; if (!made) { made = 1; make(); s.add(box); for (const l of L) for (const [, c] of l.m) c.visible = true; const v = box.visible; box.visible = true; let p; try { p = C.r.compileAsync(box, C.cam, s); } catch { p = Promise.resolve(); } box.visible = v; for (const l of L) for (const [, c] of l.m) c.visible = false; Promise.race([p.catch(() => {}), new Promise(k => setTimeout(k, 4000))]).then(() => { made = 2; }); } else if (made === 2) { const l = L.find(l => !l.up); if (l) { l.up = true; if (!l.k) { l.k5.value = 2; l.once = 1; } } else made = 3; } };
  return { L, get on() { return live; }, get made() { return made; },
    before() { for (const l of L) l.veil = false; },
    after(near) {
      const t = U.uT.value, dt = t0 < 0 ? 0 : Math.min(.1, Math.max(0, t - t0)), me = globalThis.CORNER?.H?.P?.pos; t0 = t; if (near && made < 3) ready(); const far = !me || at.copy(me).distanceTo(was) > 2 || FADE.off || made < 2; if (me) was.copy(me); live = false; let all = true;
      for (const l of L) { const on = seen(l.g); all &&= on; l.on = on; const to = on ? 0 : 1; if (far) l.k = to; else if (l.k !== to) l.k = to ? Math.min(1, l.k + dt / FADE.time) : Math.max(0, l.k - dt / FADE.time); const show = made > 1 && l.k > 0 && l.k < 1; if (show) { live = true; l.k5.value = l.k; l.veil = on; } const once = l.once; l.once = 0; if (l.m && (show || once || l.shown)) { l.shown = show || once; for (const [o, c] of l.m) { c.visible = !!l.shown && o.visible; if (c.visible) { o.updateWorldMatrix(true, false); c.matrix.copy(o.matrixWorld); c.matrixWorldNeedsUpdate = true; } } if (once) live = true; } }
      if (made) box.visible = live; if (live) { const r = globalThis.CORNER?.r; if (r) PX.value = r.getPixelRatio(); const s = scene(); if (s && box.parent !== s) s.add(box); }
      // the light of the outside, kept while he is outside and all of it stands there
      if (near && all && !live) { for (const n of LAMP) lit[n].value.forEach((v, i) => U[n].value[i] && v.copy(U[n].value[i])); for (const n of ONE) if (lit[n]) lit[n].value = U[n].value; } } };
}
