// DAY AND NIGHT (docs/LOOP.md, "Day shift and night shift"). The same town, the same models and paint: only light, sky, air and tint change, from 0 = night to 1 = morning, and everything between.
//   day(k)            how much day it is; nothing in a room, the lamps burn there
//   sunlit(v), sunhigh(v)   v = the direction the lamp gives somebody; turned to the sun as far as it is day (his shading, his shadow): the lamp of the square by night, the sun by day
//   ?day=1 (or .5) in the address. The shaders have it in look.js: uDay, uSun and the paints below
import * as T from 'three';
// sun: which way it stands (x = Main Street's end of Home Street) and how high. long: a shadow on the ground is so many times the height of the thing; what moves throws at most `most` times its height
export const DAY = { sun: [.955, .262, .115], most: 2.3,
  // the paints: sky above, sky low down, round the sun, clouds, the sun itself; the air far away; what snow and all other things are multiplied with in light and in shadow
  high: [.800, .800, .765], low: [.905, .860, .765], glow: [.985, .885, .690], cloud: [.725, .735, .735], disc: [1, .965, .83], air: [.790, .790, .765],
  snow: [1.13, 1.13, 1.14], snowS: [.70, .84, 1.02], lit: [1.13, 1.09, 1.03], shade: [.60, .69, .79],
  // how much colour is left; how many windows still burn; how strong lamps and their mirrors are
  calm: .84, lit3: .28, lamp: .12,
  // the road: dry asphalt, wet, slush in three steps
  tar: [.275, .315, .345], wet: [.365, .410, .440], slush: [.555, .635, .695], slush2: [.720, .770, .785], ice: [.930, .895, .800], sheen: [.900, .815, .660] };
export const SUN = { k: 0, dir: new T.Vector3(...DAY.sun).normalize(), inside: () => false, get on() { return SUN.k > .5; }, get now() { return SUN.inside() ? 0 : SUN.k; } };
export const day = k => { SUN.k = Math.min(1, Math.max(0, k)); };
const s = new T.Vector3();
// v = the direction the lamp gives, already of length 1
export function sunlit(v) { const k = SUN.now; if (k > 0) { s.copy(SUN.dir); v.lerp(s, k).normalize(); } return v; }
// for a shadow that is drawn from a camera close by: never flatter than DAY.most
// a great fire near him (assets/houses/blast.js): his shadow falls away from it, long. dir = towards the fire, k = how strongly, 0..1
export const BLAZE = { dir: new T.Vector3(0, .4, -1).normalize(), k: 0 };
export function sunhigh(v) { if (BLAZE.k > 0) return v.lerp(BLAZE.dir, BLAZE.k).normalize(); const k = SUN.now; if (k > 0) { s.copy(SUN.dir); s.y = Math.max(s.y, Math.hypot(s.x, s.z) / DAY.most); v.lerp(s.normalize(), k).normalize(); } return v; }
const f = n => n.toFixed(3); export const v3 = n => `vec3(${DAY[n].map(f).join(',')})`;
// for the shaders, after uDay and uSun are there
export const GLSL = `
vec3 daySky(vec3 d){ float s=max(dot(d,uSun),0.), h=clamp(d.y,0.,1.); vec3 c=mix(${v3('low')},${v3('high')},smoothstep(.02,.55,h)); return mix(c,${v3('glow')},.55*pow(s,7.)*(1.-smoothstep(.1,.75,h))); }
vec3 calm(vec3 a){ return mix(vec3(dot(a,vec3(.3,.6,.1))),a,${f(DAY.calm)}); }
// a pane nobody burns a lamp behind: grey glass, the curtain in it only just to be seen
vec3 pane(vec3 a){ float l=dot(a,vec3(.3,.6,.1)); return mix(vec3(.150,.190,.205),vec3(.435,.500,.515),smoothstep(.12,.80,l)); }
`;
