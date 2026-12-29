// SHADERS BEFORE THEY ARE SEEN. A material that is drawn for the first time has its shader built in the middle of that picture; going into the club that was eighteen at once, 90 ms (docs/areas/frame.md).
// Here everything that hangs in the scene, shown or not, is looked through a little every picture, what is new first, and one shader at a time is handed to the chip, which builds it beside the game.
//   const W = warm(S.scene, r, cam);  W.step() once a picture;  W.made = how many it asked for, W.left = how many wait, W.add(thing) = look at it now.  ?warm=0 = off
import * as T from 'three';
import { thinning } from './thin.js';
import { holed, soon } from './santa/clear.js';
export function warm(scene, r, cam) {
  const off = new URLSearchParams(location.search).get('warm') === '0', known = new WeakMap(), later = [], texts = new Set(), roots = new WeakSet(), queue = [], none = new T.Scene(); let turn = 0;
  // how many things of the scene are looked through in a picture: all of them within a second. A shader that was rewritten since (material.version: the women's faces, gloria_girls.js) counts as new
  const LOOKS = 6;
  // the same material needs another shader on a thing with bones, on one with copies, and with painted points
  const kind = o => (o.isSkinnedMesh ? 1 : 0) + (o.isInstancedMesh ? 2 : 0) + (o.instanceColor ? 4 : 0) + (o.geometry.attributes.color ? 8 * o.geometry.attributes.color.itemSize : 0) + (o.isPoints ? 64 : 0) + (o.isLine ? 128 : 0);
  const look = o => { if (!(o.isMesh || o.isPoints || o.isLine) || !o.geometry) return; const k = kind(o); for (const m of Array.isArray(o.material) ? o.material : [o.material]) { if (!m) continue; let s = known.get(m); if (!s || s.v !== m.version) { known.set(m, s = new Set()); s.v = m.version; } if (s.has(k)) continue; s.add(k); queue.push(o); if (!Array.isArray(o.material) && !o.userData.alive && !o.userData.ground && (!o.isSkinnedMesh || o.userData.packed)) later.push([new WeakRef(o), new WeakRef(m), k]); } };
  // and the same paint with the holes it gets when it comes before the lens (santa/clear.js), once for each text, when nothing else waits and he is near it
  // (the list holds nobody: who is gone from the game may go from the memory. Of the texts only a number is kept)
  const sum = x => { let h = 0; for (let i = 0; i < x.length; i++) h = Math.imul(h, 31) + x.charCodeAt(i) | 0; return h + '.' + x.length; };
  const through = () => { for (let i = Math.min(8, later.length); i-- > 0;) { const e = later.shift(), o = e[0].deref(), m = e[1].deref(), k = e[2]; if (!o || !m) continue; if (!soon(o)) { later.push(e); continue; } const h = holed(m); if (!h) continue; const t = k + '|' + m.side + '|' + sum(m.vertexShader) + '|' + sum(m.fragmentShader); if (texts.has(t)) continue; texts.add(t); return [o, h]; } return null; };
  // only this one thing, without its children, and without going through the whole scene for lights: there are none
  const one = o => ({ traverse: f => f(o), traverseVisible: f => f(o) });
  const W = { made: 0, get left() { return queue.length; },
    step() { thinning(); /* pictures whose first use would come in the middle of a blow (fx/strike.js) go over behind the loading picture */ const e = window.BEFORE?.shift(); if (e) r.initTexture(e); if (off) return; const l = scene.children; let next = null; for (const c of l) if (!roots.has(c)) { next = c; roots.add(c); break; } if (next) next.traverse(look); else for (let i = 0; i < LOOKS && i < l.length; i++) l[turn = (turn + 1) % l.length]?.traverse(look);
      let o = queue.shift(), h = null; if (!o) { const l = through(); if (!l) return; [o, h] = l; } none.fog = scene.fog; none.environment = scene.environment; const m0 = o.material; if (h) o.material = h; try { r.compile(one(o), cam, none); W.made++; } catch (e) { console.warn('warm', e); } o.material = m0; },
    // whoever writes a shader anew on something that does not hang in the scene just now says so here
    add(o) { o.traverse(look); } };
  return W;
}
