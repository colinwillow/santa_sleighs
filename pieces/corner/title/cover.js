// BEHIND THE LOADING PICTURE (Colin, Dec 27: "we just need an artful LOADING screen that can make sure everything loads so that that start screen can be the real 3D scene"). begin.js lays the picture over the page and sets window.COVER; the end of street.html calls this.
// It waits until the scene AND its first minute are there: people, monsters, weapons, Roger, his way out, the sounds, the files of the first fight. Then everything is drawn once, very small and out of sight, so that every shader, picture and model is on the graphics card. Only then the picture goes: COVER = false, 'santa-rest'.
// While COVER is on, time stands still in the scene, nothing is built in slices (nobody sees a stop) and the pictures come sharp at once.
import * as T from 'three';
import { LOOK } from '../strips.js';
import { beforehand } from '../../../assets/sound.js';
import { waiting } from '../../../assets/kit.js';
// what is fetched only in the first minute after the tap (tools/start_weight.mjs ... or the network list of a visit): fetched here already
import { LATER } from './later.js';
// longest: if something never comes (no net), he gets to play all the same
const LONGEST = 60000, sleep = ms => new Promise(k => setTimeout(k, ms));
export async function cover(r, S) {
  const t0 = performance.now(), T0 = window.COVERED = { log: {} }, mark = k => { T0.log[k] = Math.round(performance.now()); }, until = async f => { while (!f() && performance.now() - t0 < LONGEST) await sleep(50); };
  document.body.classList.add('ld');
  // on the start scene there is nothing but the scene and the glass box: the round buttons come with the tap
  const css = document.createElement('style'); css.textContent = 'body.rest .gl,body.rest .pl,body.rest #fps,body.rest #pad,body.rest #mn-b{visibility:hidden!important}'; document.head.append(css); document.body.classList.add('rest'); addEventListener('santa-go', () => { document.body.classList.remove('rest'); css.remove(); }, { once: true });
  const files = Promise.all(LATER.map(f => f.endsWith('.js') ? import('../../../' + f).catch(() => {}) : fetch(new URL('../../../' + f, import.meta.url)).then(r => r.arrayBuffer()).catch(() => {})));
  await until(() => window.OPEN?.stocked); mark('stocked'); await until(() => window.ROGER); mark('roger');
  await Promise.race([Promise.all([window.BOTTLE, window.REACTS, window.STRIKES, files, beforehand()].map(p => Promise.resolve(p).catch(() => {}))), sleep(Math.max(0, LONGEST - (performance.now() - t0)))]); mark('files');
  await warm(r, S.scene); mark('warm');
  // two real frames before anybody looks
  window.COVER = false; LOOK.play = true; await sleep(120); await new Promise(k => requestAnimationFrame(() => requestAnimationFrame(k)));
  document.body.classList.remove('ld'); mark('open'); dispatchEvent(new Event('santa-rest'));
}
// every single thing once, hidden ones too, one after the other so that no phone chokes on it
async function warm(r, scene) {
  const put = new T.Group(), made = waiting().map(A => A.root).filter(o => o && !o.parent); for (const o of made) put.add(o); scene.add(put);
  const all = [], cam = new T.PerspectiveCamera(60, 1, .05, 900), to = new T.WebGLRenderTarget(8, 8), was = r.getRenderTarget(); cam.position.set(0, 6, 14); cam.updateMatrixWorld();
  scene.traverse(o => { all.push([o, o.visible, o.frustumCulled]); }); const tops = [...scene.children.filter(o => o !== put), ...made], show = o => { for (let p = o; p; p = p.parent) p.visible = true; };
  let last = performance.now();
  for (const o of tops) { for (const [q] of all) q.visible = false; o.traverse(q => { q.visible = true; q.frustumCulled = false; }); show(o); try { r.setRenderTarget(to); r.render(scene, cam); } catch (e) { console.warn('warm', o.name, e); } r.setRenderTarget(was); for (const [q, v, f] of all) { q.visible = v; q.frustumCulled = f; }
    if (performance.now() - last > 30) { await sleep(0); last = performance.now(); for (const a of all) { a[1] = a[0].visible; a[2] = a[0].frustumCulled; } } }
  for (const o of made) put.remove(o); scene.remove(put); to.dispose();
}
