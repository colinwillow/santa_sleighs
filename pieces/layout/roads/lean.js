// THE LEAN BUILDER: Painted, but a box without bevel has 12 triangles (the kit's has 28, 16 of them of no size), and `faces` keeps only the sides somebody can see. Owner: LAYOUT
//   b.box(w, h, d, 'timber', { bevel: 0, faces: 'YzZ' })   x X y Y z Z = the sides towards -x +x -y +y -z +z, before turning
import { THREE } from '../../_kit/kit.js';
import { Painted as Base } from '../../surfaces/surfaces.js';
const ORDER = 'XxYyZz';
export class Painted extends Base {
  box(w, h, d, s, o = {}) { if ((o.bevel ?? 1) > 1e-6) return super.box(w, h, d, s, o); const g = new THREE.BoxGeometry(w, h, d); if (o.faces) { const I = g.index.array, K = []; for (let f = 0; f < 6; f++) if (o.faces.includes(ORDER[f])) for (let i = f * 6; i < f * 6 + 6; i++) K.push(I[i]); g.setIndex(K); g.clearGroups(); } return this.add(g, s, o); } }
