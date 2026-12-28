// WALTER, close: his house has just gone up behind him, he stands in the snow, still smoking, and shakes his fist at us. The same run as list_owner (CARS); only the lens comes near once he is on his feet. Use from 6.2
import shot from './list_owner.mjs';
export default { ...shot, tall: { k: 1.25, aim: [-.05, 0] }, /* the first Walter (Colin likes him better) */ q: shot.q + '&whead=old', cam(t, F) { const p = F.o.p.pos, h = F.hand(t, 3), u = t - 6; return { at: [p.x + 2.05 - u * .10 + h[0], p.y + 1.22 + h[1], p.z - .95 + u * .05], look: [p.x + .05, p.y + 1.36, p.z + .05], fov: 42 }; } };
