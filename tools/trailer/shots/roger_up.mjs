// INSANE. ROGER, FACE BIG, his overfull vacuum carries him off (the take is santa_murray, SANTA), the lens goes up with him. Use from .6
import shot from './santa_murray.mjs';
export default { ...shot, cam(t, F) { const h = F.p.B.bones.mixamorig_Head.getWorldPosition(F.V()), k = F.hand(t, 3); return { at: [h.x + .35 + k[0], h.y - .28 + k[1], h.z + 1.25], look: [h.x + .03, h.y + .12, h.z], fov: 46, roll: .06 * Math.sin(t * 5) }; } };
