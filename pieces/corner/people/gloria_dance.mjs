// node gloria_dance.mjs in.glb gloria_dance.glb node_modules : the clips of gloria_dance.py without the body, small
import { createRequire } from 'module'; import { pathToFileURL } from 'url'; import { join } from 'path';
const [, , a, b, nm] = process.argv, rq = createRequire(join(nm, 'x.js')), im = n => import(pathToFileURL(rq.resolve(n)).href), { NodeIO } = await im('@gltf-transform/core'), F = await im('@gltf-transform/functions'), io = new NodeIO(), d = await io.read(a), R = d.getRoot();
for (const n of R.listNodes()) if (n.getMesh()) n.dispose(); for (const x of [...R.listMeshes(), ...R.listSkins(), ...R.listMaterials()]) x.dispose();
await d.transform(F.resample({ tolerance: 4e-4 }), F.dedup(), F.prune({ keepLeaves: true }));
// turns in 16 bits
for (const A of R.listAnimations()) for (const s of A.listSamplers()) { const o = s.getOutput(); if (o.getType() === 'VEC4' && o.getArray() instanceof Float32Array) o.setArray(Int16Array.from(o.getArray(), v => Math.round(v * 32767))).setNormalized(true); }
await io.write(b, d); console.log(R.listAnimations().map(x => x.getName()).join(' '));
