// Fresh snow lying on the road: a height for every 6 cm of it. What drives, falls or walks there changes the heights, and so it stays.
// const C = cover(S); C.at(x, z); C.mark(x, z, yaw, w, l, deep); C.pile(x, z, r, h); C.blade(...); C.step() once a frame
import * as T from 'three';
import { U, COMMON } from '../../../pieces/corner/look.js';
const X0 = -3.8, Z0 = -46, C = .0625, NX = 106, NZ = 800, LX = NX * C, LZ = NZ * C, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const VS = `uniform sampler2D uH; out vec3 vP; out float vD; void main(){ vec2 u=(position.xz-vec2(${X0.toFixed(2)},${Z0.toFixed(2)}))/vec2(${LX.toFixed(4)},${LZ.toFixed(4)}); vP=vec3(position.x,textureLod(uH,u,0.).r-.012,position.z); vec4 q=viewMatrix*vec4(vP,1.); vD=-q.z; gl_Position=projectionMatrix*q; }`;
const FS = COMMON + `uniform sampler2D uH; in vec3 vP; in float vD; out vec4 o; float H(vec2 p){ return texture(uH,(p-vec2(${X0.toFixed(2)},${Z0.toFixed(2)}))/vec2(${LX.toFixed(4)},${LZ.toFixed(4)})).r; }
void main(){ vec2 p=vP.xz; vec4 n1=texture(uNo,p*.31), n2=texture(uNo,p*vec2(.9,.8)+.3); float j=n1.g*.75+n2.g*.25, h=H(p); if(h<.045+(n2.g-.5)*.05+(n1.r-.5)*.04) discard;
  float e=.07; vec3 N=normalize(vec3(H(p-vec2(e,0.))-H(p+vec2(e,0.)),2.*e,H(p-vec2(0.,e))-H(p+vec2(0.,e)))), V=normalize(cameraPosition-vP); vec3 a=vec3(.804,.765,.651);
  vec3 L=normalize(vec3(LAMP.x-vP.x,LAMP.y-vP.y,-3.2)); float nl=dot(N,L), sh=vP.z>-14.45?shade(vP,N,j):1., hm=him(vP+N*.03);
  // wind has combed it: long soft ridges along the road, and hollows
  float w=texture(uNo,vec2(p.x*.16+p.y*.03,p.y*.05)).g, t=nl+(j-.5)*.13+(w-.5)*.55; float lit=st(.72,t)*sh*hm; vec3 sd=a*vec3(.43,.665,.70); sd=mix(sd,sd*vec3(.84,.9,.9),st(t,.30));
  vec3 c=mix(sd,a,lit); c=mix(c,vec3(.89,.88,.72),lit*st(1.02,nl+(w-.5)*.3+(j-.5)*.12));
  for(int i=0;i<6;i++){ vec3 r=uP[i].xyz-vP; float d=length(r)+(j-.5)*.3; float f=st(.05,dot(N,r/d))*(st(d,uP[i].w)*.5+st(d,uP[i].w*.8)*.5); c=max(c,mix(c,a*uC[i],f)); }
  o=vec4(paper(fog(c,vD,0.)),1.); }`;
export function cover(S, depth = .2) {
  const H = new Float32Array(NX * NZ), half = new Uint16Array(NX * NZ), wave = (x, z) => Math.sin(x * 1.7 + z * .31) * .5 + Math.sin(z * .53 + x * .4 + 1) * .5 + Math.sin(x * 3.1 - z * .9) * .25, ground = S.ground; let dirty = true;
  // deeper towards the kerbs, a drift across it here and there
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = X0 + (i + .5) * C, z = Z0 + (j + .5) * C, side = Math.max(sm(-1.9, -3.1, x), sm(.8, 2.1, x)); let h = depth + wave(x, z) * .028 + side * .10; for (const [dz, a, k] of [[-17.5, .22, .10], [-28.5, .30, -.14], [-38, .26, .08]]) h += a * Math.exp(-(((z - dz - x * k * 4) / 1.1) ** 2)); H[j * NX + i] = h; }
  const tex = new T.DataTexture(half, NX, NZ, T.RedFormat, T.HalfFloatType); tex.magFilter = tex.minFilter = T.LinearFilter; tex.internalFormat = 'R16F'; const up = () => { for (let k = 0; k < H.length; k++) half[k] = T.DataUtils.toHalfFloat(H[k]); tex.needsUpdate = true; dirty = false; }; up();
  // fine rows round the one who drives, coarse ones before and behind; the rows move along with him
  const NF = 66, FINE = .35, NE = 12, g = new T.PlaneGeometry(LX - .1, 1, 20, NF + NE * 2); g.rotateX(-Math.PI / 2); g.translate(X0 + LX / 2, 0, 0); const Zp = g.attributes.position, A0 = Z0 + .05, A1 = Z0 + LZ - .05; let mid = 1e9;
  const rows = z => { const c = Math.round(z / FINE) * FINE; if (c === mid) return; mid = c; const lo = clamp(c - NF * FINE * .6, A0, A1), hi = clamp(c + NF * FINE * .4, A0, A1), n = NF + NE * 2; for (let j = 0; j <= n; j++) { const y = j < NE ? A0 + (lo - A0) * j / NE : j <= NE + NF ? lo + (hi - lo) * (j - NE) / NF : hi + (A1 - hi) * (j - NE - NF) / NE; for (let i = 0; i < 21; i++) Zp.setZ(j * 21 + i, y); } Zp.needsUpdate = true; }; rows(-6);
  const m = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U, uH: { value: tex } }, vertexShader: VS, fragmentShader: FS })); m.frustumCulled = false; m.userData.noShadow = 1; m.renderOrder = 1; S.scene.add(m);
  // further on, where nobody drives, it just lies there
  for (const [a, e] of [[Z0 - 85, Z0 + .06], [Z0 + LZ - .06, 52]]) { const f = new T.PlaneGeometry(LX - .1, e - a, 28, 1); f.rotateX(-Math.PI / 2); f.translate(X0 + LX / 2, 0, (a + e) / 2); const o = new T.Mesh(f, m.material); o.userData.noShadow = 1; o.renderOrder = 1; S.scene.add(o); }
  const at = (x, z) => { const i = Math.floor((x - X0) / C), j = Math.floor((z - Z0) / C); return i < 0 || j < 0 || i >= NX || j >= NZ ? 0 : H[j * NX + i]; };
  // every point in a square round x, z
  const each = (x, z, r, f) => { const i0 = Math.max(0, Math.floor((x - r - X0) / C)), i1 = Math.min(NX - 1, Math.ceil((x + r - X0) / C)), j0 = Math.max(0, Math.floor((z - r - Z0) / C)), j1 = Math.min(NZ - 1, Math.ceil((z + r - Z0) / C)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * NX + i; H[k] = f(H[k], X0 + (i + .5) * C - x, Z0 + (j + .5) * C - z); } dirty = true; };
  // he sinks in to the ankles
  S.ground = (x, z) => { const h = at(x, z); return Math.max(ground(x, z), h > .05 ? h * .55 : 0); };
  return { at, each, ground, mesh: m, step(z) { if (z !== undefined) rows(z); if (dirty) up(); },
    // a print: w, l half sizes, how much stays
    mark(x, z, yaw, w, l, left) { const c = Math.cos(yaw), s = Math.sin(yaw); each(x, z, l + .1, (h, dx, dz) => { const u = (c * dx - s * dz) / w, v = (s * dx + c * dz) / l, q = u * u + v * v; return q < 1 ? Math.min(h, left) : q < 1.9 && h > .05 ? h + .012 : h; }); },
    pile(x, z, r, a) { each(x, z, r * 1.2, (h, dx, dz) => { const n = Math.atan2(dz, dx), q = Math.hypot(dx, dz) / (r * (1 + .12 * Math.sin(n * 5) + .08 * Math.sin(n * 11 + 1))); return q < 1 ? Math.max(h, a * (1 - q * q) ** .8 * (1 + .1 * Math.sin(dx * 9) * Math.sin(dz * 8))) : h; }); },
    // the blade: c, s = its heading, half = half its width, from `back` behind its edge to `front` before it. Gives back how much snow it took (square metres x depth); `spill` 0..1 = how high the walls beside it get
    blade(x, z, c, s, half, back, front, spill) { let took = 0; each(x, z, half + 1.1, (h, dx, dz) => { const u = c * dx - s * dz, v = s * dx + c * dz; if (v < -back || v > front) return h; const a = Math.abs(u); if (a < half) { const rest = Math.max(0, Math.sin(u * 23) * Math.sin(u * 9 + 1) - .55) * .12; if (h > rest) { took += (h - rest) * C * C; return rest; } return h; } const q = (a - half - .30) / .34; return q < 1 && v < .1 ? Math.max(h, (.22 + .34 * spill) * (1 - q * q) * (1 + .18 * Math.sin((x + dx) * 5 + (z + dz) * 6.5) + .1 * Math.sin((z + dz) * 17))) : h; }); return took; } };
}
