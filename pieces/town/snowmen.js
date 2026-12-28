// THE CHILDREN'S SNOWMEN BURST: whoever hits one, slides into one or drives over one has only its snow, its scarf and its coal flying about. One of a family at a time, unless something big comes.
//   const N = snowmen(S, cam);  N.step(Santa's place) once a frame (it hangs itself onto S.shove, assets/react.js, as soon as that is there).   N.off() takes it off again
import * as T from 'three';
import { debris } from '../../assets/monsters/debris.js';
import { addSounds, say } from '../../assets/sound.js';
// holds: how much force one takes before it goes (a shot .3, a fist 1, a kick 2, a car 4); bits: how many pieces [of snow, of cloth and coal]; reach: how thick one is, seen: see there
const SNOWMEN = { which: /^snow_(merry|fedup|sly|kid)$/, holds: .85, bits: [34, 9], reach: .3, /* metres: further off nobody sees that one of a family is missing */ seen: 38 }, SNOW = [0xd8cfb4, 0xe6dcc0, 0xb9c2ae], REST = { dad: [0xa93b2b, 0x7f8f8c, 0x24261f, 0xc4622f], mum: [0x6d7f5c, 0x24261f, 0xc4622f], kid: [0xc79238, 0xb0452f, 0x24261f, 0xc4622f] };
export function snowmen(S, cam) {
  addSounds('snowmen', { one: { sm_burst: ['br_snow_1.jxa', 'br_snow_2.jxa', 'br_snow_3.jxa', 'br_snow_4.jxa'] } });
  const p = new T.Vector3(), d = new T.Vector3(), q = new T.Vector3(), worn = new WeakMap(), /* the ones that have lost somebody */ far = new Map(); let was = null, mine = null;
  function burst(A, b, who, dir, f) {
    debris(S, cam); b.getWorldPosition(p); const big = Math.min(1.7, .8 + f * .16); d.set(dir?.x || 0, .55, dir?.z || 0).normalize();
    for (const [y, n] of [[.28, .5], [.72, .3], [1.1, .2]]) S.shards(q.copy(p).setY(p.y + y * (who === 'kid' ? .62 : 1)), d, Math.round(SNOWMEN.bits[0] * n), ['snow', 'snow', 'stone'], SNOW, big, 2.1);
    S.shards(q.copy(p).setY(p.y + .8), d, SNOWMEN.bits[1], ['cloth', 'chip'], REST[who], big, 1.3); S.pow?.(q.copy(p).setY(p.y + .6), d, 1, 'snow'); say(A.root, 'sm_burst', 1, who === 'kid' ? 1.2 : .95);
    b.visible = false; b.position.y -= 60; A.stops?.(); }
  function shove(pos, radius, dir, force, kind) { let n = 0;
    for (const A of S.here || []) { if (!SNOWMEN.which.test(A.item?.id?.split('/').pop() || '') || !A.parts || !A.root.visible && far.has(A)) continue; /* nobody pushes them about whole any more */ A.sort0 = null; const r = A.root.position; if (Math.abs(r.x - pos.x) > radius + 2.5 || Math.abs(r.z - pos.z) > radius + 2.5) continue; const l = [];
      for (const who of ['dad', 'mum', 'kid']) { const b = A.parts[who + '_body']; if (!b?.visible) continue; b.getWorldPosition(p); const e = Math.hypot(p.x - pos.x, p.z - pos.z) - SNOWMEN.reach; if (e < radius && pos.y - radius < p.y + 1.5 && pos.y + radius > p.y - .3) l.push([e, who, b]); }
      l.sort((a, b) => a[0] - b[0]); for (const [, who, b] of force > 3 || kind === 'blast' ? l : l.slice(0, 1)) { const w = (worn.get(b) || 0) + force; worn.set(b, w); n++; if (w > SNOWMEN.holds) { if (!far.has(A)) { globalThis.PLACE?.TN?.takes(A); far.set(A, true); } b.getWorldPosition(p); burst(A, b, who, dir || { x: p.x - pos.x, z: p.z - pos.z }, force); } } }
    return n + (was(pos, radius, dir, force, kind) || 0); }
  return { step(at) { for (const A of far.keys()) { const r = A.root.position; A.root.visible = (r.x - at.x) ** 2 + (r.z - at.z) ** 2 < SNOWMEN.seen ** 2 && !S.indoors; } if (!S.shove || S.shove === mine || mine) return; was = S.shove; S.shove = mine = shove; }, off() { if (S.shove === mine) S.shove = was; } };
}
