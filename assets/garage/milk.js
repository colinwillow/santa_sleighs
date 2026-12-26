// Milk as a thing to draw with: one mesh, written anew every frame, and its ink outline. The pour (pour.js) and everything that is wet from it (drool.js) are the same milk.
//   const m = milk(parent, { NV, NI });   m.start(); m.blob(..); m.jet(..); m.grid(..); m.done()
// Every point has a streak s (-1 shade .. 1 light, runs along with the milk) and a kind: 0 milk, 1 foam, 2 cookie, 3 ink (for what lies flat on something: no outline stands out from under it, so it gets one drawn)
import * as T from 'three';
import { U, COMMON } from '../../pieces/corner/look.js';
export const TAU = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), hash = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5; return x - Math.floor(x); };
const VERT = ink => `in vec2 aF; out vec3 vP,vN; out vec2 vF; out float vD; void main(){ vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vF=aF; ${ink ? 'w.xyz+=vN*.0036;' : ''} vP=w.xyz; vec4 q=viewMatrix*w; vD=-q.z; gl_Position=projectionMatrix*q; }`;
// white, and nothing in it is grey: a cream shade, white, a wet highlight with a hard edge
const FRAG = COMMON + `in vec3 vP,vN; in vec2 vF; in float vD; out vec4 o; void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vP); float j=texture(uNo,vP.xy*.9+vP.z*.7).g-.5, l=dot(N,normalize(vec3(-.62,.70,-.38)))+j*.16+vF.x*.36; vec3 c=mix(vec3(.735,.775,.735),vec3(.915,.905,.825),st(-.16,l)); c=mix(c,vec3(1.,.985,.90),st(.36,l)); c=mix(c,vec3(1.,1.,.97),st(.90,dot(N,normalize(V+normalize(vec3(-.62,.9,-.38)))))); if(vF.y>1.5) c=mix(vec3(.50,.29,.13),vec3(.80,.55,.28),st(.1,l)); if(vF.y>2.5) c=vec3(.082,.094,.06); o=vec4(paper(fog(c,vD,.6)),1.); }`;
export const INKF = `precision highp float; in float vD; out vec4 o; void main(){ o=vec4(.082,.094,.06,1.); }`;
export function milk(parent, { NV = 5200, NI = 27000 } = {}) {
  const pos = new Float32Array(NV * 3), nor = new Float32Array(NV * 3), str = new Float32Array(NV * 2), ix = new Uint16Array(NI), g = new T.BufferGeometry(), meshes = []; let n = 0, m = 0;
  for (const [k, a, s] of [['position', pos, 3], ['normal', nor, 3], ['aF', str, 2]]) g.setAttribute(k, new T.BufferAttribute(a, s).setUsage(T.DynamicDrawUsage)); g.setIndex(new T.BufferAttribute(ix, 1).setUsage(T.DynamicDrawUsage)); g.setDrawRange(0, 0);
  const mk = (v, f, side) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: 'precision highp float;\n' + v, fragmentShader: f, side });
  for (const [i, q] of [mk(VERT(0), FRAG, T.DoubleSide), mk(VERT(1), INKF, T.BackSide)].entries()) { const o = new T.Mesh(g, q); o.userData.noShadow = 1; o.renderOrder = i; o.frustumCulled = false; o.visible = false; parent.add(o); meshes.push(o); }
  const vert = (x, y, z, s = 0, kind = 0) => { if (n >= NV) return 0; pos[n * 3] = x; pos[n * 3 + 1] = y; pos[n * 3 + 2] = z; str[n * 2] = s; str[n * 2 + 1] = kind; return n++; }, tri = (a, b, c) => { if (m > NI - 3) return; ix[m++] = a; ix[m++] = b; ix[m++] = c; };
  // a grid of points, rows x columns; around = the last column meets the first
  const grid = (rows, cols, f, around, flip) => { const at = n, w = around ? cols : cols + 1; if (n + (rows + 1) * w > NV) return; for (let j = 0; j <= rows; j++) for (let i = 0; i < w; i++) f(j, i); for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = at + j * w + i, b = at + j * w + (i + 1) % w, c = a + w, d = b + w; if (flip) { tri(a, c, b); tri(b, c, d); } else { tri(a, b, c); tri(b, d, c); } } };
  const blob = (x, y, z, r, tall = 1, kind = 0, seg = 7, k = 4) => { grid(k, seg, (j, i) => { const a = i / seg * TAU, e = j / k * Math.PI, s = Math.sin(e) * r; vert(x + Math.cos(a) * s, y + Math.cos(e) * r * tall * (tall > 1 && e < 1.6 ? 1.35 : 1), z + Math.sin(a) * s, 0, kind); }, true, false); };
  // a jet: [x, y, z, radius, emitted at]; where it is too thin it tears and goes on in lumps
  const jet = (P, seg) => { let a = 0; while (a < P.length) { while (a < P.length && P[a][3] < .0024) a++; let b = a; while (b < P.length && P[b][3] >= .0024) b++; const L = P.slice(a, b); a = b; if (L.length < 2) { if (L.length) blob(L[0][0], L[0][1], L[0][2], L[0][3] * 1.15, 1.4); continue; } const q = L[0], w = L.at(-1); L.unshift([q[0] - (L[1][0] - q[0]) * .15, q[1] - (L[1][1] - q[1]) * .15, q[2], .0005, q[4]]); L.push([w[0], w[1] - w[3] * .9, w[2], .0005, w[4]]); const N = L.length - 1;
    grid(N, seg, (j, i) => { const p = L[j], u = L[Math.max(0, j - 1)], v = L[Math.min(N, j + 1)], dx = v[0] - u[0], dy = v[1] - u[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, a = i / seg * TAU, r = p[3] * (1 + .20 * Math.cos(2 * a + p[4] * 23) + .09 * Math.sin(3 * a - p[4] * 41)); vert(p[0] + nx * Math.cos(a) * r, p[1] + ny * Math.cos(a) * r, p[2] + Math.sin(a) * r, .8 * Math.sin(p[4] * 47 + a) * Math.sin(p[4] * 19 + a * 2)); }, true, false); } };
  return { vert, tri, grid, blob, jet, start() { n = m = 0; }, get tris() { return m / 3; }, get verts() { return n; },
    done() {
      for (const o of meshes) o.visible = m > 0; if (!m) return;
      // directions, as smooth as the points are shared
      nor.fill(0, 0, n * 3); for (let i = 0; i < m; i += 3) { const a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, x1 = pos[b] - pos[a], y1 = pos[b + 1] - pos[a + 1], z1 = pos[b + 2] - pos[a + 2], x2 = pos[c] - pos[a], y2 = pos[c + 1] - pos[a + 1], z2 = pos[c + 2] - pos[a + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const k of [a, b, c]) { nor[k] += nx; nor[k + 1] += ny; nor[k + 2] += nz; } }
      g.setDrawRange(0, m); for (const [k, s] of [['position', 3], ['normal', 3], ['aF', 2]]) { const a = g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * s); a.needsUpdate = true; } g.index.clearUpdateRanges(); g.index.addUpdateRange(0, m); g.index.needsUpdate = true;
    } };
}
