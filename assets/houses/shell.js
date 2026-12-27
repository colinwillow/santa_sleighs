// While he is in a room: a plain dark shell round the house, and the street itself (its ground and its houses, two meshes of their own at the top of the scene) is not drawn at all. The moment he leaves, both are back.
// const dark = shell(A, [w, h, d], [x, y, z]) in ready(A); then dark(true / false)
import * as T from 'three';
const DARK = 0x1f3833, STREET = 100;
export function shell(A, size, at) {
  let box = null, isOn = false; const off = new Set();
  // the door stands open and he is near it (see.js, A.peep): the street is there again, although he is still inside
  const other = A.shell5; A.shell5 = open => { other?.(open); if (!isOn) return; if (box) box.visible = !open; for (const m of off) m.visible = open; };
  return on => { isOn = on;
    if (on && !box) { const g = new T.BoxGeometry(...size); g.translate(...at); box = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color().setHex(DARK, T.LinearSRGBColorSpace), side: T.BackSide })); box.name = 'shell'; box.userData.noShadow = box.userData.packed = 1; A.root.add(box); } if (box) box.visible = on;
    if (!on) { for (const m of off) m.visible = true; off.clear(); return; }
    let top = A.root; while (top.parent) top = top.parent; for (const m of top.children) { const g = m.isMesh && !m.isSkinnedMesh && m.visible && m.geometry; if (g && !g.isInstancedBufferGeometry && (g.index ? g.index.count : g.attributes.position?.count) / 3 > STREET) { m.visible = false; off.add(m); } }
  };
}
