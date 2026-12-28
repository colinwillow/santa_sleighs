// BEHIND THE LOADING PICTURE (Colin, Dec 27: "we just need an artful LOADING screen that can make sure everything loads so that that start screen can be the real 3D scene"). begin.js lays the picture over the page and sets window.COVER; the end of street.html calls this.
// It waits until the scene AND its first minute are there: people, monsters, weapons, Roger, his way out, the sounds, the files of the first fight. Then everything is drawn once, very small and out of sight, so that every shader, picture and model is on the graphics card. Only then the picture goes: COVER = false, 'santa-rest'.
// While COVER is on, time stands still in the scene, nothing is built in slices (nobody sees a stop) and the pictures come sharp at once.
import * as T from 'three';
import { LOOK, settle } from '../strips.js';
import { beforehand } from '../../../assets/sound.js';
import { holed, rim } from '../santa/clear.js';
import { waiting } from '../../../assets/kit.js';
// what is fetched only in the first minute after the tap (tools/start_weight.mjs ... or the network list of a visit): fetched here already
import { LATER } from './later.js';
// counted from the opening of the page. Once the scene stands, nothing keeps it closed for good: LONGEST: what is only wanted, not needed, is waited for no longer, nor when nothing has moved for 8 s; GRAPHICS: the most that drawing everything once may take, always at least LEAST of it. If the scene itself never comes, guard.js opens the page once more
const LONGEST = 45000, GRAPHICS = 20000, LEAST = 4000, SHAPES = 5000, sleep = ms => new Promise(k => setTimeout(k, ms));
export async function cover(r, S) {
  const T0 = window.COVERED = { log: {} }, mark = k => { T0.log[k] = Math.round(performance.now()); }, until = async (f, end = LONGEST) => { while (!f() && performance.now() < end) await sleep(50); }, say = p => window.GUARD?.stage(p), stuck = () => (window.GUARD?.idle?.() || 0) > 8;
  document.body.classList.add('ld');
  // on the start scene there is nothing but the scene and the glass box: the round buttons come with the tap
  const css = document.createElement('style'); css.textContent = 'body.rest .gl,body.rest .pl,body.rest #fps,body.rest #pad,body.rest #mn-b{visibility:hidden!important}'; document.head.append(css); document.body.classList.add('rest'); addEventListener('santa-go', () => { document.body.classList.remove('rest'); css.remove(); }, { once: true });
  const files = Promise.all(LATER.map(f => f.endsWith('.js') ? import('../../../' + f).catch(() => {}) : fetch(new URL('../../../' + f, import.meta.url)).then(r => r.arrayBuffer()).catch(() => {})));
  await until(() => window.OPEN ? window.OPEN.stocked : /* the start in the town: what is near him stands */ window.PLACE?.TN?.near && !window.PLACE.TN.busy, Infinity); mark('stocked'); window.GUARD?.sure?.(); say(.35); await until(() => window.ROGER || stuck()); mark('roger');
  await Promise.race([Promise.all([window.OPEN?.ARM?.later, window.BOTTLE, window.REACTS, window.STRIKES, files, /* in the town they come while the title stands, 6 MB */ S.sign ? null : beforehand()].map(p => Promise.resolve(p).catch(() => {}))), until(stuck)]); mark('files'); say(.5);
  const end = Math.max(performance.now() + LEAST, Math.min(performance.now() + GRAPHICS, LONGEST + GRAPHICS)); await warm(r, S.scene, end, p => say(.5 + p / 2)).catch(e => console.warn('warm', e)); mark('warm');
  // the simple shapes of what is far away (afar.js), so that the first picture is as light as it will be
  // The real picture, in a corner of a few points: only a picture says which shapes are wanted
  if (S.simple && LOOK.cam) { const vp = r.getViewport(new T.Vector4()), stop = performance.now() + SHAPES; let last = 0; for (let i = 0; i < 40 && performance.now() < stop; i++) { S.blend?.step(); r.setRenderTarget(null); r.setViewport(0, 0, 8, 8); r.render(S.scene, LOOK.cam); r.setViewport(vp); const n = S.simple.left, t = r.info.render.triangles; S.simple.all(); if (!n && t === last && i > 8) break; last = t; await sleep(0); } } mark('shapes');
  await settle(6000); mark('sharp');
  // two real frames before anybody looks
  window.COVER = false; LOOK.play = true; await sleep(120); await new Promise(k => requestAnimationFrame(() => requestAnimationFrame(k)));
  document.body.classList.remove('ld'); mark('open'); dispatchEvent(new Event('santa-rest')); if (S.sign) setTimeout(beforehand, 1500);
}
// every single thing once, hidden ones too, one after the other so that no phone chokes on it
async function warm(r, scene, end, say) {
  let done = 0; const over = () => performance.now() > end;
  const put = new T.Group(), made = waiting().map(A => A.root).filter(o => o && !o.parent); for (const o of made) put.add(o); scene.add(put);
  const all = [], cam = new T.PerspectiveCamera(60, 1, .05, 900), was = r.getRenderTarget(), vp = r.getViewport(new T.Vector4()); cam.position.set(0, 6, 14); cam.updateMatrixWorld();
  scene.traverse(o => { all.push([o, o.visible, o.frustumCulled]); }); const tops = [...scene.children.filter(o => o !== put), ...made], show = o => { for (let p = o; p; p = p.parent) p.visible = true; };
  // on the screen itself, behind the picture, in a corner of a few points: a graphics chip finishes a shader for the kind of picture it draws into, another target would leave that stop for the first real use
  const draw = n => { r.setRenderTarget(null); r.setViewport(0, 0, 8, 8); try { r.render(scene, cam); } catch (e) { console.warn('warm', n, e); } r.setViewport(vp); r.setRenderTarget(was); };
  let last = performance.now();
  // first all shaders together: a phone builds several at a time, beside the page. The paints with holes too (santa/clear.js: something stands before the lens), one thing for each paint
  const twins = new Map(); for (const [o] of all) if (o.isMesh && !Array.isArray(o.material) && !(o.isSkinnedMesh && !o.userData.packed)) { const k = o.material?.uuid + !!o.isSkinnedMesh + !!o.isInstancedMesh; if (!twins.has(k)) twins.set(k, o); }
  const holes = [...twins.values()].map(o => [o, o.material, o.userData.edge ? rim(o.material) : holed(o.material)]).filter(l => l[2]), wait = p => Promise.race([p.catch(() => {}), sleep(Math.min(12000, end - performance.now()))]);
  { r.setRenderTarget(null); const a = r.compileAsync(scene, cam); for (const [o, , h] of holes) o.material = h; const b = r.compileAsync(scene, cam); for (const [o, m] of holes) o.material = m; r.setRenderTarget(was); await wait(Promise.all([a, b])); for (const a of all) { a[1] = a[0].visible; a[2] = a[0].frustumCulled; } }
  say(.4);
  for (const o of tops) { if (over()) break; say(.4 + .5 * ++done / tops.length); for (const [q] of all) q.visible = false; o.traverse(q => { q.visible = true; q.frustumCulled = false; }); show(o); draw(o.name); for (const [q, v, f] of all) { q.visible = v; q.frustumCulled = f; }
    if (performance.now() - last > 30) { await sleep(0); last = performance.now(); for (const a of all) { a[1] = a[0].visible; a[2] = a[0].frustumCulled; } } }
  for (const [o, m, h] of holes) { if (over()) break; for (const [q] of all) q.visible = false; show(o); o.frustumCulled = false; o.material = h; draw(o.name); o.material = m; for (const [q, v, f] of all) { q.visible = v; q.frustumCulled = f; } if (performance.now() - last > 30) { await sleep(0); last = performance.now(); for (const a of all) { a[1] = a[0].visible; a[2] = a[0].frustumCulled; } } }
  say(1); for (const o of made) put.remove(o); scene.remove(put);
}
