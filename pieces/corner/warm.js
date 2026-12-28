// SHADERS BEFORE THEY ARE SEEN. A material that is drawn for the first time has its shader built in the middle of that picture; going into the club that was eighteen at once, 90 ms (docs/areas/frame.md).
// Here everything that hangs in the scene, shown or not, is looked through a little every picture, what is new first, and one shader at a time is handed to the chip, which builds it beside the game.
//   const W = warm(S.scene, r, cam);  W.step() once a picture;  W.made = how many it asked for, W.left = how many wait.  ?warm=0 = off
import * as T from 'three';
import { thinning } from './thin.js';
export function warm(scene, r, cam) {
  const off = new URLSearchParams(location.search).get('warm') === '0', known = new WeakMap(), roots = new WeakSet(), queue = [], none = new T.Scene(); let turn = 0;
  // the same material needs another shader on a thing with bones, on one with copies, and with painted points
  const kind = o => (o.isSkinnedMesh ? 1 : 0) + (o.isInstancedMesh ? 2 : 0) + (o.instanceColor ? 4 : 0) + (o.geometry.attributes.color ? 8 * o.geometry.attributes.color.itemSize : 0) + (o.isPoints ? 64 : 0) + (o.isLine ? 128 : 0);
  const look = o => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.geometry) return; const k = kind(o); for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m) continue; let s = known.get(m); if (!s) known.set(m, s = new Set()); if (s.has(k)) continue; s.add(k); queue.push(o); } };
  // only this one thing, without its children, and without going through the whole scene for lights: there are none
  const one = o => ({ traverse: f => f(o), traverseVisible: f => f(o) });
  const W = { made: 0, get left() { return queue.length; },
    step() { thinning(); /* pictures whose first use would come in the middle of a blow (fx/strike.js) go over behind the loading picture */ const e = window.BEFORE?.shift(); if (e) r.initTexture(e); if (off) return; const l = scene.children; let next = null; for (const c of l) if (!roots.has(c)) { next = c; roots.add(c); break; } next ||= l[turn = (turn + 1) % l.length]; next?.traverse(look);
      const o = queue.shift(); if (!o) return; none.fog = scene.fog; none.environment = scene.environment; try { r.compile(one(o), cam, none); W.made++; } catch (e) { console.warn('warm', e); } } };
  return W;
}
