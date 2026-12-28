// THE GROUND RISES AND FALLS (Colin: the grid with height). What is walked, driven, shot and shadowed stays level, as every place was built; only the picture is lifted, every corner of it by the height of the ground under it, and the eye by the height of its own ground.
// So nothing built anywhere has to know about it. Walls stay upright, floors are level where hill() is level: rooms one can enter stand on level ground (TABLE).
//   lift(r) before anything is drawn (it goes into every vertex shader there is)      hills(S) before the town is laid      hill(x, z) = metres
import * as T from 'three';
// ALONG: how high the back street lies along x; UP: how much of it is left across z (0 = home street and Main Street, 1 = the back street); far away it all sinks to nothing again
export const TABLE = { ALONG: [[-240, 0], [-125, 5.6], [-66, 5.6], [-40, 3.4], [12, 3.4], [38, 0]], UP: [[-250, 0], [-120, 1], [-47, 1], [-23, 0]] };
const run = (L, v) => { if (v <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (v < L[i][0]) { const t = (v - L[i - 1][0]) / (L[i][0] - L[i - 1][0]); return L[i - 1][1] + (L[i][1] - L[i - 1][1]) * t * t * (3 - 2 * t); } return L[L.length - 1][1]; };
export const hill = (x, z) => run(TABLE.ALONG, x) * run(TABLE.UP, z);
const f = n => Number(n).toFixed(4), glsl = (L, v) => f(L[0][1]) + L.slice(1).map((b, i) => `+${f(b[1] - L[i][1])}*smoothstep(${f(L[i][0])},${f(b[0])},${v})`).join('');
export const MOST = Math.max(...TABLE.ALONG.map(q => q[1]));
export const hills = S => { S.hills = hill; if (S.under) S.under.position.y = -1.3; };
// left as they are: pictures without perspective (his shadow), the street lamp's wide eye that draws the standing shadows (128 degrees, look.js), and the sky
const code = `
uniform float uHillFlat;
float hillY(vec2 p){ return (${glsl(TABLE.ALONG, 'p.x')})*(${glsl(TABLE.UP, 'p.y')}); }
void main(){ hillMain(); vec4 c=gl_Position; if(projectionMatrix[2][3]>-.5||projectionMatrix[1][1]<.5||c.z>c.w*.99998) return; mat3 R=mat3(viewMatrix),B=transpose(R); vec3 e=-(B*viewMatrix[3].xyz), p=e+B*vec3(c.x/projectionMatrix[0][0],c.y/projectionMatrix[1][1],-c.w); float d=(hillY(p.xz)-hillY(e.xz))*(1.-uHillFlat); gl_Position=c+projectionMatrix*vec4(R[1]*d,0.); }`;
// the eyes of the picture: what is a few metres higher than it says is not left out
// level(true): nothing is lifted any more, for a country that brings its own heights (outside.js)
let on = false, flat = 0; export const level = v => { flat = v ? 1 : 0; };
export function lift(r) {
  if (on) return; on = true; const gl = r.getContext(), use = gl.useProgram.bind(gl), has = new WeakMap(); gl.useProgram = p => { use(p); if (!p) return; let u = has.get(p); if (!u) { if (!flat) return; has.set(p, u = { at: gl.getUniformLocation(p, 'uHillFlat'), v: 0 }); } if (u.v !== flat && u.at) { gl.uniform1f(u.at, flat); u.v = flat; } }; const src = gl.shaderSource.bind(gl); gl.shaderSource = (s, t) => src(s, gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.VERTEX_SHADER && /void\s+main\s*\(\s*(void)?\s*\)/.test(t) && /projectionMatrix/.test(t) && /viewMatrix/i.test(t) ? t.replace(/void\s+main\s*\(\s*(void)?\s*\)/, 'void hillMain()') + code : t);
  const P = T.Frustum.prototype, was = P.setFromProjectionMatrix; P.setFromProjectionMatrix = function (...a) { was.apply(this, a); for (const p of this.planes) p.constant += Math.abs(p.normal.y) * MOST; return this; };
}
