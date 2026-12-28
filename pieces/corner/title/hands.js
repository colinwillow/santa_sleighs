// THE START IN THE TOWN (?town=3&begin=1): what he holds under the sign. The town gives him his weapons before the picture is there; until the tap they stay away and he has his milk bottle in one fist and the neck of the full bag in the other, as in the opening.
// After the tap the bottle goes to his belt, and what he owns is there from then on. calm: S.calm, the weapons' own word for hands off
import * as T from 'three';
import { milk } from '../santa/milk/index.js';
const GO = { wait: .9, time: .4, out: -.24, up: .92, on: .1 };
export async function hands(S, H, A) {
  const { P, M, B } = H, his = new Set(), held = new Set(); B.root.traverse(o => his.add(o)); const D = await milk(B), b = D.bottle, hips = B.bones.mixamorig_Hips, still = { vel: new T.Vector3(9, 0, 0), flip: 1 }, a = new T.Vector3(), z = new T.Vector3(), q = new T.Quaternion(); let t = 0, done = false; const calm = S.calm; S.calm = true; document.body.classList.add('ttl');
  const css = document.createElement('style'); css.textContent = 'body.ttl .pl{visibility:hidden}'; document.head.append(css);
  // whatever else hangs on him meanwhile, the bottle's own parts not
  const own = new Set(); b.traverse(o => own.add(o)); const hush = () => B.root.traverse(o => { if (o.visible && !his.has(o) && !own.has(o) && his.has(o.parent) && o !== window.SACK?.root) { held.add(o); o.visible = false; } });
  const pose = M.pose; M.pose = dt => { pose(dt); if (done) return; if (A.on) { D.step(dt, still); return; } t += dt; if (t < GO.wait) { D.step(dt, still); return; } const k = Math.min(1, (t - GO.wait) / GO.time);
    if (b.parent !== hips) { hips.attach(b); a.copy(b.position); q.copy(b.quaternion); const c = Math.cos(P.yaw), s = Math.sin(P.yaw); z.set(P.pos.x + c * GO.out + s * GO.on, P.y + GO.up, P.pos.z - s * GO.out + c * GO.on); hips.worldToLocal(z); } b.position.lerpVectors(a, z, k * k * (3 - 2 * k)); if (k >= 1) end(); };
  function end() { done = true; b.removeFromParent(); for (const o of held) o.visible = true; held.clear(); S.calm = calm; }
  addEventListener('santa-go', () => document.body.classList.remove('ttl'), { once: true });
  let bag = false; /* the full bag beside him, its neck in his left fist */ return { step() { if (done) return; const K = window.SACK; if (A.on && K && !bag && window.TOWN2?.out) { bag = true; K.fill = 1; K.show(true); K.hold(); } hush(); }, end };
}
