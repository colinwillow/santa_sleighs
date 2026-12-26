// The light one can see: a cold column under the skylight, falling past the tower, and thin warm ones from the windows. Every beam is a strip that turns towards the lens and is soft at its edges; all of them are one draw.
import * as T from 'three';
import { TOWER, TOP, WINDOWS, HX, HZ } from './plan.js';
export function beams() {
  const L = [], add = (a, b, w0, w1, c, k) => L.push([a, b, w0, w1, c, k]), { x, z, sky: r } = TOWER, y = TOP - .15;
  for (const [ax, az, bx, bz, w, k] of [[-1.7, .6, -5.4, 4.2, 1.0, .30], [.4, 1.6, -1.6, 6.8, 1.1, .20], [1.9, .3, 4.6, 4.8, .9, .24], [-2.0, -1.2, -7.2, -3.4, 1.0, .20], [2.0, -1.0, 7.4, -1.6, 1.0, .24], [0, .2, 0, 1.2, 2.6, .13]]) add([x + ax, y, z + az], [x + bx, .1, z + bz], w, w * 1.75, [.52, .92, .88], k); void r;
  for (const [w, a, foot] of WINDOWS) { if (w === 'n') continue; const s = w === 'e' ? 1 : -1; add([s * (HX - .15), foot + 1.7, a], [s * 4.6, .3, a + 1.2], .75, 1.5, [1.0, .62, .22], .10); } void HZ;
  const p = [], q = [], u = [], c = [], I = []; for (const [a, b, w0, w1, col, k] of L) { const n = p.length / 3; for (const [e, s] of [[0, -1], [0, 1], [1, 1], [1, -1]]) { p.push(...(e ? b : a)); q.push(...(e ? a : b)); u.push(s * (e ? w1 : w0), s, e); c.push(...col, k); } I.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  const g = new T.BufferGeometry(), A = (n, d, k) => g.setAttribute(n, new T.Float32BufferAttribute(d, k)); A('position', p, 3); A('other', q, 3); A('uvw', u, 3); A('col', c, 4); g.setIndex(I); g.boundingSphere = new T.Sphere(new T.Vector3(0, 7, 0), 20);
  const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, vertexShader: 'attribute vec3 other,uvw; attribute vec4 col; varying vec2 q; varying vec4 c; void main(){ vec4 a=modelViewMatrix*vec4(position,1.), b=modelViewMatrix*vec4(other,1.); vec3 d=normalize(uvw.z>.5?b.xyz-a.xyz:a.xyz-b.xyz); vec3 s=cross(d,normalize(a.xyz)); s/=max(length(s),.35); a.xyz+=s*uvw.x; q=uvw.yz; c=col; gl_Position=projectionMatrix*a; }',
    fragmentShader: 'varying vec2 q; varying vec4 c; void main(){ float e=1.-q.x*q.x; float k=c.a*e*e*(1.-.85*q.y)*smoothstep(0.,.04,q.y+.03); gl_FragColor=vec4(c.rgb*k,1.); }' })); m.renderOrder = 6; m.userData.noShadow = true; return m;
}
