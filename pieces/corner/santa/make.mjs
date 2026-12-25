// Makes santa.glb for the street out of a character file of the game (which is never changed): only the clips the street plays, no Draco, texture taken out.
// node make.mjs <in.glb> <out.glb> <texture out.png> [node_modules with @gltf-transform/core, /extensions, /functions, draco3dgltf, sharp]
// A new Santa: same command with his file. Needs Mixamo bone names and clips called as in CLIPS (rename them in the row below if his are called differently).
import { createRequire } from 'module'; import { writeFileSync } from 'fs'; import { pathToFileURL } from 'url'; import { join } from 'path';
const [, , inF, outF, texF, nm] = process.argv, rq = createRequire(join(nm || process.cwd(), 'x.js')), im = n => import(pathToFileURL(rq.resolve(n)).href);
export const CLIPS = ['calm', 'walk', 'jog', 'legs_f', 'legs_l', 'legs_r', 'legs_b', 'jump', 'float', 'land', 'roll', 'slide', 'tuck', 'flip_open', 'fallroll', ...(process.env.CLIPS || 'di1,di2,di3,dwalk,drun,djog,rest,trudge').split(',')];
const { NodeIO } = await im('@gltf-transform/core'), { ALL_EXTENSIONS } = await im('@gltf-transform/extensions'), F = await im('@gltf-transform/functions'), draco = (await im('draco3dgltf')).default, sharp = (await im('sharp')).default, { MeshoptSimplifier: MS } = await im('meshoptimizer'); await MS.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco.createDecoderModule() }), doc = await io.read(inF), R = doc.getRoot();
for (const a of R.listAnimations()) if (!CLIPS.includes(a.getName())) { a.listChannels().forEach(c => c.dispose()); a.listSamplers().forEach(s => s.dispose()); a.dispose(); }
// no scale tracks, and only the hips travel: every other bone just turns
for (const a of R.listAnimations()) for (const c of a.listChannels()) { const n = c.getTargetNode()?.getName() || ''; if (c.getTargetPath() === 'scale' || (c.getTargetPath() === 'translation' && !/Hips$/.test(n)) || /hat_|weapon_|gun_tip/.test(n)) { c.getSampler()?.dispose(); c.dispose(); } }
// normals smoothed over the body, so shadow shapes, rim and ink run in big calm curves instead of following every dent
{ const p = R.listMeshes()[0].listPrimitives()[0], P = p.getAttribute('POSITION').getArray(), Na = p.getAttribute('NORMAL'), N0 = Float32Array.from(Na.getArray()), I = p.getIndices().getArray(), key = new Map(), id = new Int32Array(P.length / 3); let n = 0;
  for (let i = 0; i < id.length; i++) { const k = [0, 1, 2].map(j => Math.round(P[i * 3 + j] * 5e3)).join(); if (!key.has(k)) key.set(k, n++); id[i] = key.get(k); }
  let M = new Float32Array(n * 3); const norm = a => { for (let i = 0; i < n; i++) { const l = Math.hypot(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]) || 1; for (let j = 0; j < 3; j++) a[i * 3 + j] /= l; } return a; }; for (let i = 0; i < id.length; i++) for (let j = 0; j < 3; j++) M[id[i] * 3 + j] += N0[i * 3 + j]; norm(M);
  for (let it = 0; it < 5; it++) { const Q = M.slice(); for (let t = 0; t < I.length; t += 3) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const u = id[I[t + a]] * 3, v = id[I[t + b]] * 3, d = M[u] * M[v] + M[u + 1] * M[v + 1] + M[u + 2] * M[v + 2]; if (a !== b && d > .1) for (let j = 0; j < 3; j++) Q[u + j] += M[v + j] * .5; } M = norm(Q); }
  const O = new Float32Array(N0.length); for (let i = 0; i < id.length; i++) for (let j = 0; j < 3; j++) O[i * 3 + j] = M[id[i] * 3 + j]; Na.setArray(O); }
// him in fewer triangles, and a still lighter copy without paint (mesh "ink") for his outline and his shadow
{ const body = R.listMeshes()[0], node = R.listNodes().find(n => n.getMesh() === body), p = body.listPrimitives()[0], q = p.clone(); for (const k of q.listSemantics()) if (/TEXCOORD|TANGENT/.test(k)) q.setAttribute(k, null); else q.setAttribute(k, q.getAttribute(k).clone()); q.setIndices(q.getIndices().clone());
  F.weldPrimitive(q); const n = p.getIndices().getCount() / 3; F.simplifyPrimitive(q, { simplifier: MS, ratio: Math.min(1, 3200 / n), error: .006 }); if (n > 7900) F.simplifyPrimitive(p, { simplifier: MS, ratio: 7900 / n, error: .003 }); console.log('triangles', p.getIndices().getCount() / 3, q.getIndices().getCount() / 3);
  body.setName('body'); node.getParentNode()?.addChild(doc.createNode('ink').setMesh(doc.createMesh('ink').addPrimitive(q)).setSkin(node.getSkin())); }
for (const t of R.listTextures()) { writeFileSync(texF, await sharp(t.getImage()).png().toBuffer()); t.dispose(); }
for (const e of R.listExtensionsUsed()) if (/draco|webp/i.test(e.extensionName)) e.dispose();
await doc.transform(F.resample({ tolerance: 1e-5 }), F.dedup(), F.prune({ keepLeaves: true, keepAttributes: true }), F.quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeTexcoord: 14, quantizeWeight: 8 }));
await io.write(outF, doc); console.log(R.listAnimations().map(a => a.getName()).join(' '));
