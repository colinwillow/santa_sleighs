// A SWEATER VEST WITH A REINDEER. Knitted from memory. The one on the back looks at its own nose; the one in front goes round his beard and has become very long.
// Lying about it is a folded bundle; on him it is a second skin over his shirt: his own faces, a little further out, cut to hem, armholes and neck in the shader, so it follows every move he has.
import * as T from 'three';
import { knit } from './hats.js';
import { oval } from '../finds/wear.js';
import { egg, lerp } from '../yard/util.js';
const INKS = { g: '#2f6a55', C: '#e9dcb6', R: '#a83a28', B: '#a9683a', A: '#e3ae55', W: '#f1ead2', E: '#231c16', N: '#e0402c', D: '#7e4a28' }, num = k => parseInt(INKS[k].slice(1), 16);
export const DEER = [
  '..........A..A..A..A..', '..........AA.A..A.AA..', '...........AAA..AAA...', '.............A..A.....', '............BBBBBB....', '...........BBWWBWWB...', '..C........BBWEBEWBB..', '.CC........BBBBBBBBNN.', '.CBBBBBBBBBBBBBBBBBNN.',
  '..BBBBBBBBBBBBB.BBB...', '..BBBBCBBBCBBBB.......', '..BBBBBBBBBBBBB.......', '..DB.BD...DB.BD.......', '..DB.BD...DB.BD.......', '..DB......DB.BD.......', '..DB......DB..........', '..EE......EE..........'];
// ---- folded: three layers, the reindeer's face on top, one armhole hanging over the edge
export function vest(P) {
  const B = P.part('it', { mat: 'cloth', hp: 3 }), W = .17, D = .13, n = 24, ring = (y, k, dy = 0) => oval(0, y, 0, 1, 1, n).map(([x, , z], i) => { const a = Math.atan2(z, x), c = Math.cos(a), s = Math.sin(a), p = 5, r = (Math.abs(c) ** p + Math.abs(s) ** p) ** (-1 / p); return [c * r * W * k, y + dy * Math.sin(a * 2 + 1), s * r * D * k]; });
  for (const [y0, h, k, c] of [[0, .045, 1.04, 'g'], [.04, .042, 1, 'R'], [.078, .046, .98, 'g']]) knit(B, [ring(y0 + .004, k * .92), ring(y0, k * .99, .003), ring(y0 + h * .5, k * 1.03, .004), ring(y0 + h, k * .97, .004), ring(y0 + h + .004, k * .86)], (i, j) => i === 1 && c === 'g' && j % 3 === 0 ? num('C') : num(c), { e: .12 });
  // top: stitches as small tiles, a piece of the reindeer
  const nx = 16, nz = 11; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = lerp(-W * .84, W * .84, i / nx), z = lerp(-D * .82, D * .82, j / nz), w = W * 1.68 / nx, d = D * 1.64 / nz, k = DEER[j]?.[i + 6] || '.', y = .1285; B.quad([x, y, z + d], [x + w, y, z + d], [x + w, y, z], [x, y, z], { c: num(k === '.' ? 'g' : k), t: 'cloth', ink: 0, e: .12 }); }
  for (let j = 1; j < nz; j += 1) for (let i = 0; i < nx; i += 2) { const x = lerp(-W * .84, W * .84, (i + (j % 2)) / nx), z = lerp(-D * .82, D * .82, j / nz); B.seg([x, .1295, z], [x + .006, .1295, z + .012], .003, 0x1f4a3b, 0); }
  egg(B, .108, .134, -.012, .02, .017, .02, { c: num('N'), t: 'cloth', e: .3 }, 7, 5);
  return { dress: { on: wearIt } };
}
// ---- the knitting as a picture: 120 stitches round him, 22 rows
let pics = null; function print() {
  if (pics) return pics; const N = 120, M = 22, w = 12, h = 17, grid = Array.from({ length: M }, () => Array(N).fill('g')), put = (L, x0, y0) => L.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.' && grid[y0 + j]) grid[y0 + j][((x0 + i) % N + N) % N] = c; }));
  for (let i = 0; i < N; i++) { grid[1][i] = i % 4 < 2 ? 'C' : 'g'; grid[19][i] = i % 2 ? 'C' : 'g'; grid[20][i] = grid[21][i] = 'R'; } for (let x = 24; x < N; x += 1) if (x % 24 === 4 || x % 24 === 20) for (const [a, b] of [[0, 0], [1, 1], [-1, -1], [1, -1], [-1, 1], [0, 2], [0, -2], [2, 0], [-2, 0]]) if (Math.abs(x - 60) > 13 && Math.min(x, N - x) > 27) grid[9 + b][x + a] = 'C';
  // the back: in the middle (60). The front: middle is 0, the beard hides about 9 stitches either way; its rump comes out on his right, its face on his left
  put(DEER, 49, 2); put(DEER.map(r => r.slice(11, 22)), 10, 3); put(DEER.map(r => r.slice(0, 9)), -21, 3); put(Array(4).fill('B'.repeat(24)), -13, 11);
  const draw = dim => { const c = document.createElement('canvas'); c.width = N * w; c.height = M * h; const q = c.getContext('2d'), sh = (k, f) => { const v = parseInt(INKS[k].slice(1), 16), r = [v >> 16, v >> 8 & 255, v & 255].map((x, i) => Math.min(255, Math.round(x * f * (dim ? [.66, .76, .72][i] : 1) + (dim ? 12 : 0)))); return `rgb(${r})`; };
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const k = grid[j][i], x = i * w, y = j * h; q.fillStyle = sh(k, .74); q.fillRect(x, y, w, h); for (const s of [-1, 1]) { q.fillStyle = sh(k, s > 0 ? 1.05 : .95); q.beginPath(); q.ellipse(x + w / 2 + s * w * .24, y + h * .5, w * .21, h * .60, -s * .42, 0, 7); q.fill(); } }
    const t = new T.CanvasTexture(c); t.wrapS = T.RepeatWrapping; t.flipY = true; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = 4; return t; };
  return pics = [draw(false), draw(true)];
}
export const CUT = { hem: .048, top: .44, out: .021, rib: .017 };
let shape = null;
function wearIt({ B, H }) {
  const skin = B.skin; let ink = null; B.model.traverse(o => { if (o.isSkinnedMesh && o.name === 'ink') ink = o; }); const g = skin.geometry;
  if (!shape || shape.of !== g) { const names = skin.skeleton.bones.map(b => b.name), X = g.attributes.position, Nn = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = X.count, trunk = new Float32Array(n), head = new Float32Array(n), hang = new Float32Array(n);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const k = names[si.getComponent(i, j)], w = sw.getComponent(i, j); if (/Spine[0-9]?$|Hips$|Shoulder$/.test(k)) trunk[i] += w; else if (/Head|Neck/.test(k)) head[i] += w; else if (/bottle|hat_/.test(k)) hang[i] += w; }
    // corners at the same place move out together, or it tears at every hard edge
    const key = i => `${Math.round(X.getX(i) * 900)},${Math.round(X.getY(i) * 900)},${Math.round(X.getZ(i) * 900)}`, sum = new Map(); for (let i = 0; i < n; i++) { const k = key(i), v = sum.get(k) || sum.set(k, [0, 0, 0]).get(k); v[0] += Nn.getX(i); v[1] += Nn.getY(i); v[2] += Nn.getZ(i); }
    const p = new Float32Array(n * 3), nor = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = X.getX(i), y = X.getY(i), z = X.getZ(i), v = sum.get(key(i)); let l = Math.hypot(...v) || 1; const r = Math.hypot(x, z + .03) || 1, m = [v[0] / l * .5 + x / r * .5, v[1] / l * .5 + .1, v[2] / l * .5 + (z + .03) / r * .5]; l = Math.hypot(...m) || 1; for (let k = 0; k < 3; k++) { nor[i * 3 + k] = m[k] / l; p[i * 3 + k] = [x, y, z][k] + m[k] / l * CUT.out; } }
    const ix = [], I = g.index; for (let t = 0; t < I.count; t += 3) { const q = [0, 1, 2].map(k => I.getX(t + k)), av = a => (a[q[0]] + a[q[1]] + a[q[2]]) / 3, y = q.map(i => X.getY(i)); if (av(trunk) < .22 || av(head) > .5 || av(hang) > .2 || Math.max(...y) < CUT.hem - .01 || Math.min(...y) > CUT.top) continue; ix.push(...q); }
    const s = new T.BufferGeometry(); s.setAttribute('position', new T.BufferAttribute(p, 3)); s.setAttribute('normal', new T.BufferAttribute(nor, 3)); for (const k of ['uv', 'skinIndex', 'skinWeight', 'aTrunk']) if (g.attributes[k]) s.setAttribute(k, g.attributes[k]); s.setIndex(ix); shape = { of: g, g: s }; }
  // what is cut away, in his resting shape: d = how far a point is inside the nearest edge
  const cut = `float edge(vec3 p){ float x=abs(p.x), arm=(p.x<0.?.250:.236)+max(0.,.150-p.y)*2.6-x, neck=p.z>-.02?(.225+x*1.25-p.y):.372-p.y+x*.25, hem=p.y-${CUT.hem.toFixed(3)}; return min(min(arm,neck),hem); }\n`;
  const [paint, dim] = print(), own = skin.material, put = (m, v, f, uni, x = {}) => { const k = new T.ShaderMaterial({ glslVersion: m.glslVersion, uniforms: { ...m.uniforms, ...uni }, vertexShader: v, fragmentShader: f, ...x }); return k; };
  let v = own.vertexShader, f = own.fragmentShader; v = v.replace('void main(){', 'out vec3 vK; void main(){ vK=position;'); f = f.replace('void main(){', `in vec3 vK; ${cut} vec2 kn(){ return vec2(atan(vK.x,vK.z+.03)/6.28318,(vK.y-${CUT.hem.toFixed(3)})/.30); }\nvoid main(){ float ed=edge(vK); if(ed<0.) discard; vec2 ku=kn();`);
  // the seam of the angle lies behind him: there the step from 1 to 0 must not choose the smallest picture
  f = f.split('texture(uMap,vU)').join('textureGrad(uMap,ku,gx,gy)').split('texture(uLit,vU)').join('textureGrad(uLit,ku,gx,gy)').replace('vec2 ku=kn();', 'vec2 ku=kn(), gx=dFdx(ku), gy=dFdy(ku); gx.x-=floor(gx.x+.5); gy.x-=floor(gy.x+.5);').replace('uTorn>.01', 'uTorn>9.').replace('o=vec4(paper(', `if(ed<${CUT.rib}){ float r=step(.35,fract((vK.y*1.3+vK.x*.4+vK.z)*46.)); c=mix(vec3(.30,.09,.06),vec3(.62,.20,.13),r*(.45+.55*lit)); } if(ed<.0032||abs(ed-${CUT.rib})<.0016) c=vec3(.11,.10,.075); o=vec4(paper(`);
  const M = new T.SkinnedMesh(shape.g, put(own, v, f, { uMap: { value: paint }, uLit: { value: dim } })); M.bind(skin.skeleton, skin.bindMatrix); M.renderOrder = 8.2; M.frustumCulled = false; M.userData.noShadow = 1; M.onBeforeRender = (r, s, c) => { M.material.uniforms.projMatY.value = c.projectionMatrix.elements[5]; M.material.uniformsNeedUpdate = true; };
  const iv = ink.material.vertexShader.replace('void main(){', 'out vec3 vK; void main(){ vK=position;'), jf = ink.material.fragmentShader.replace('void main(){', `in vec3 vK; ${cut} void main(){ if(edge(vK)<0.) discard;`), L = new T.SkinnedMesh(shape.g, put(ink.material, iv, jf, {}, { side: T.BackSide })); L.bind(skin.skeleton, skin.bindMatrix); L.renderOrder = 9.2; L.frustumCulled = false; L.userData.noShadow = 1;
  for (const m of [M, L]) { m.position.copy(skin.position); m.quaternion.copy(skin.quaternion); m.scale.copy(skin.scale); skin.parent.add(m); }
  return { step() { M.visible = L.visible = skin.visible; }, off() { M.removeFromParent(); L.removeFromParent(); M.material.dispose(); L.material.dispose(); }, tris: shape.g.index.count / 3 };
}
