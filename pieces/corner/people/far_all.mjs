// node far_all.mjs [folder with node_modules: meshoptimizer, @gltf-transform/core, @gltf-transform/extensions]: far.bin, two shorter lists of triangles (AFAR.half and AFAR.person metres away) for everybody of the street, over the same points, so skin, paint and moves stay the same (afar.js). Run it again after a new .glb
import { createRequire } from 'module'; import { writeFileSync } from 'fs'; import { fileURLToPath, pathToFileURL } from 'url'; import { join } from 'path';
<<<<<<< HEAD
const WHO = { mailman: '../mailman/mailman.glb', oldman: 'oldman.glb', neighbour: 'neighbour.glb', elf: 'elf.glb', karen: 'karen.glb' }, STEPS = [[3200, 1700], [1700, 900]];
=======
const WHO = { mailman: '../mailman/mailman.glb', oldman: 'oldman.glb', neighbour: 'neighbour.glb', elf: 'elf.glb', gloria: 'gloria.glb' }, STEPS = [[3200, 1700], [1700, 900]];
>>>>>>> 03e7ac9ba090b8761c567790c261b209da6ff50b
const rq = createRequire(join(process.argv[2] || process.cwd(), 'x.js')), im = n => import(pathToFileURL(rq.resolve(n)).href), here = f => fileURLToPath(new URL(f, import.meta.url));
const { NodeIO } = await im('@gltf-transform/core'), { ALL_EXTENSIONS } = await im('@gltf-transform/extensions'), { MeshoptSimplifier: MS } = await im('meshoptimizer'); await MS.ready; const head = [], parts = [];
for (const [who, f] of Object.entries(WHO)) { const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(here(f));
  for (const [BODY, INK] of STEPS) { const row = [who], pts = []; for (const [mesh, want] of [['body', BODY], ['ink', INK]]) { const p = doc.getRoot().listMeshes().find(m => m.getName() === mesh).listPrimitives()[0], a = p.getAttribute('POSITION'), P = new Float32Array(a.getCount() * 3), e = []; for (let i = 0; i < a.getCount(); i++) { a.getElement(i, e); P.set(e, i * 3); }
    const I = Uint32Array.from(p.getIndices().getArray()), [out, err] = MS.simplify(I, P, 3, want * 3, .08, []); row.push(out.length); pts.push(a.getCount()); parts.push(Buffer.from(Uint16Array.from(out).buffer)); console.log(who, mesh, I.length / 3, '->', out.length / 3, 'error', err.toFixed(4)); } head.push([...row, ...pts]); } }
let j = Buffer.from(JSON.stringify(head)); if (j.length % 2) j = Buffer.concat([j, Buffer.from(' ')]); const n = Buffer.alloc(4); n.writeUInt32LE(j.length); writeFileSync(here('far.bin'), Buffer.concat([n, j, ...parts]));
