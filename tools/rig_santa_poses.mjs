// SANTA'S GUN POSES (lane B): Cyanide's hand-posed gun stances (jax models/characters/cybergirl_poses.glb: pose_rifle / pose_pistol / pose_rpg) baked onto
// Santa's rig by bake.py (tools/rig_santa.sh), here cut down to the skeleton + the three clips, as Cyanide ships its *_poses.glb -> santa_poses.glb.
// The game (07_player, def.poses) plays them as the stance that OWNS the gun hold while a gun is up, the gun clips laid on as additive motion.
//   node rig_santa_poses.mjs poses_baked.glb santa_poses.glb      (run beside /home/user/arp/gt/node_modules)
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
const [inP, outP] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const D = await io.read(inP), R = D.getRoot();
for (const n of R.listNodes()) { n.setMesh(null); n.setSkin(null); }
for (const m of R.listMeshes()) m.dispose();
for (const s of R.listSkins()) s.dispose();
for (const a of R.listAnimations()) if (!/^pose_(rifle|pistol|rpg)$/.test(a.getName())) a.dispose();
await D.transform(prune({ keepLeaves: true }));
await io.write(outP, D);
console.log('POSES', R.listAnimations().map(a => a.getName()).join(' '), R.listNodes().length, 'nodes ->', outP);
