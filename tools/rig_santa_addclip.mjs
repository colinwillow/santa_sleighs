// Copy ONE animation from a GLB into a character's shipped GLB, by node name (nothing else in the target changes). Lane B's tool for clips
// baked separately on another lane's character (the elves' rescue_toss):
//   node rig_santa_addclip.mjs target.glb clip_source.glb clipName out.glb      (run beside /home/user/arp/gt/node_modules; Draco in + out)
// The source must be baked on the SAME skeleton (same bone names). An old animation of that name in the target is replaced.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import draco3d from 'draco3dgltf';
const [tgtP, srcP, name, outP] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'draco3d.decoder': await draco3d.createDecoderModule(), 'draco3d.encoder': await draco3d.createEncoderModule() });
const T = await io.read(tgtP), S = await io.read(srcP);
const tr = T.getRoot(), sa = S.getRoot().listAnimations().find(a => a.getName() === name);
if (!sa) throw new Error('no animation ' + name + ' in ' + srcP);
for (const a of tr.listAnimations()) if (a.getName() === name) a.dispose();
const byName = new Map(tr.listNodes().map(n => [n.getName(), n])); const buf = tr.listBuffers()[0];
const na = T.createAnimation(name); let n = 0, miss = new Set();
for (const ch of sa.listChannels()) {
  const node = byName.get(ch.getTargetNode() && ch.getTargetNode().getName()); if (!node) { miss.add(ch.getTargetNode() && ch.getTargetNode().getName()); continue; }
  const s = ch.getSampler(), inp = s.getInput(), out = s.getOutput();
  const ai = T.createAccessor().setType(inp.getType()).setArray(inp.getArray().slice()).setBuffer(buf);
  const ao = T.createAccessor().setType(out.getType()).setArray(out.getArray().slice()).setBuffer(buf);
  const ns = T.createAnimationSampler().setInput(ai).setOutput(ao).setInterpolation(s.getInterpolation());
  na.addSampler(ns).addChannel(T.createAnimationChannel().setTargetNode(node).setTargetPath(ch.getTargetPath()).setSampler(ns)); n++;
}
await io.write(outP, T);
console.log('ADDCLIP', name, n, 'channels ->', outP, miss.size ? 'missing nodes: ' + [...miss].join(',') : '', '| target now has', tr.listAnimations().length, 'clips');
