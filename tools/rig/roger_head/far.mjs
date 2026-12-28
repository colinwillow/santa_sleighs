// the light version of his head for afar: fewer triangles on the same points, so every face still works. Called by out.py, adds fi (paint) and fk (ink line) to head.bin
import fs from 'node:fs';
import { MeshoptSimplifier as M } from '../../lod/meshopt_simplifier.js';
const WANT = { fi: 1150, fk: 620 }, D = process.argv[2] || 'pieces/corner/people/rogerhead/', J = JSON.parse(fs.readFileSync(D + 'head.json')), bin = fs.readFileSync(D + 'head.bin'), K = { s: Int16Array, S: Uint16Array, b: Int8Array, B: Uint8Array }, get = k => { const [o, n, t] = J.bin[k], A = K[t]; return new A(bin.buffer.slice(bin.byteOffset + o, bin.byteOffset + o + n * A.BYTES_PER_ELEMENT)); };
await M.ready; const p = Float32Array.from(get('p'), x => x * 1e-4), eye = i => Object.values(J.pupil).some(([a, n]) => i >= a && i < a + n), gleam = i => ['gleamL', 'gleamR'].some(k => i >= J.pupil[k][0] && i < J.pupil[k][0] + J.pupil[k][1]);
if (J.bin.s_shut_) { const i = get('s_shut_'), d = get('d_shut_'); i.forEach((v, j) => { for (let c = 0; c < 3; c++) p[v * 3 + c] += d[j * 3 + c] * .7e-4; }); }
let out = bin; const said = [];
for (const [k, from] of [['fi', 'i'], ['fk', 'k']]) { const a = [...get(from)], body = [], pup = []; for (let i = 0; i < a.length; i += 3) (eye(a[i]) ? gleam(a[i]) ? [] : pup : body).push(a[i], a[i + 1], a[i + 2]);
  const [r, e] = M.simplify(new Uint32Array(body), p, 3, WANT[k] * 3, .06, []), all = Uint16Array.from([...r, ...pup]); out = Buffer.concat([out, Buffer.alloc((4 - out.length % 4) % 4)]); J.bin[k] = [out.length, all.length, 'S']; out = Buffer.concat([out, Buffer.from(all.buffer)]); said.push(k, a.length / 3, '->', all.length / 3, 'off by', e.toFixed(3)); }
fs.writeFileSync(D + 'head.bin', out); fs.writeFileSync(D + 'head.json', JSON.stringify(J)); console.log(...said, out.length, 'bytes');
