// Santa's body for everything that lies on him: sack, scarf, coat, rope, somebody's arm. Round-ended capsules on his bones, laid into his skin by measuring, not by eye:
//   node assets/sack/measure.mjs skin.json && python3 assets/sack/fit.py skin.json   (again whenever his shape or his rest pose changes)
// const K = bulk(B); K.step(dt) after his pose; K.caps = [{ name, a, b: the two ends in the world, ra, rb: radii, va, vb: how far they moved in this step }]; K.show(scene) draws them.
import * as T from 'three';
// off by (cm): middle 1.2, 95 % within 5.0; skin sticks out of them at most 8.3 (torso 6.1, 99 % 3.2)
// his back and shoulders: 99 % of the skin sticks out less than 3.1 cm, all of it less than 5.5
// name, bone, the two ends in the axes of the bone, the two radii (metres)
export const THREE = [
  ['bottom', 'Hips', [0.01319, 0.0559, 0.1179], [0.1117, 0.01914, 0.09834], 0.075, 0.114],
  ['hips', 'Hips', [-0.2619, -0.1059, 0.1769], [0.1768, 0.1368, 0.4086], 0.103, 0.043],
  ['belly', 'Spine', [0.02474, 0.1066, 0.1009], [0.02182, 0.1148, 0.1509], 0.313, 0.260],
  ['waist', 'Spine', [-0.101, -0.02138, -0.03867], [0.1133, -0.04804, -0.02168], 0.251, 0.245],
  ['chest', 'Spine1', [-0.1499, -0.1949, 0.05907], [0.02113, 0.1317, 0.04382], 0.219, 0.294],
  ['back', 'Spine1', [-0.05518, -0.001821, -0.04778], [0.03041, -0.07341, -0.0006649], 0.272, 0.318],
  ['blades', 'Spine2', [-0.1665, 0.0613, -0.106], [0.1079, 0.03352, -0.07741], 0.197, 0.227],
  ['collar', 'Spine2', [-0.205, 0.1707, 0.1831], [0.01779, -0.1609, 0.4021], 0.035, 0.053],
  ['neck', 'Spine2', [-0.04606, 0.2112, 0.02599], [0.06712, 0.1677, -0.004372], 0.170, 0.174],
  ['head', 'Head', [0.01374, -0.2918, 0.1381], [-0.003635, 0.05938, -0.03766], 0.152, 0.162],
  ['hat', 'hat_01', [0.05063, 0.09878, -0.01644], [0.03122, 0.2284, -0.2269], 0.081, 0.070],
  ['Left shoulder', 'LeftArm', [-0.06564, 0.1019, -0.0112], [0.08765, 0.2433, 0.0394], 0.115, 0.115],
  ['Left arm', 'LeftArm', [-0.05949, 0.2634, -0.04231], [0.04274, 0.4897, -0.003447], 0.116, 0.123],
  ['Left forearm', 'LeftForeArm', [-0.05744, 0.1653, -0.04427], [0.01554, 0.5754, -0.03011], 0.109, 0.110],
  ['Left thigh', 'LeftUpLeg', [0.1101, -0.05222, -0.06762], [-0.01232, 0.1755, -0.003963], 0.199, 0.214],
  ['Left shin', 'LeftLeg', [-0.02814, 0.1555, -0.006124], [0.01287, 0.1431, -0.01071], 0.182, 0.183],
  ['Left foot', 'LeftFoot', [0.02868, 0.00048, -0.1362], [-0.01327, 0.2647, -0.00416], 0.128, 0.133],
  ['Right shoulder', 'RightArm', [0.08037, 0.1003, -0.04047], [0.0427, 0.281, -0.03546], 0.108, 0.130],
  ['Right arm', 'RightArm', [-0.04243, 0.1152, 0.04013], [-0.02559, 0.4731, -0.01547], 0.103, 0.131],
  ['Right forearm', 'RightForeArm', [0.05751, 0.195, -0.04869], [-0.03879, 0.5389, -0.01634], 0.113, 0.110],
  ['Right thigh', 'RightUpLeg', [-0.003077, 0.02852, -0.00928], [0.007891, 0.1872, -0.01362], 0.190, 0.210],
  ['Right shin', 'RightLeg', [-0.0109, 0.145, -0.01484], [0.02121, 0.158, -0.004922], 0.182, 0.185],
  ['Right foot', 'RightFoot', [-0.03019, 0.003818, -0.1391], [0.01045, 0.266, -0.008086], 0.125, 0.132],
  ['bottle_1', 'bottle_1', [0.0359, 0.2433, 0.002881], [-0.003518, -0.2418, -0.001911], 0.044, 0.045],
  ['bottle_2', 'bottle_2', [0.1869, 0.5233, 0.1557], [-0.009902, -0.2168, -0.0139], 0.078, 0.048],
];
// what stands out from his head, for things that hang beside it (the sack): the round top of the shoulder it lies on, the wild white hair he has under his hat, his beard, and the bobble of the hat
export const HAIR = [
  ['Right shoulder top', 'RightArm', [0.005, -0.130, 0.005], [0.015, 0.140, 0.000], 0.127, 0.137],
  ['hair', 'Head', [-0.090, 0.085, -0.115], [0.030, 0.070, -0.075], 0.200, 0.195],
  ['nape', 'Head', [-0.070, 0.005, -0.150], [0.050, 0.000, -0.130], 0.180, 0.170],
  ['face', 'Head', [-0.050, -0.070, 0.110], [0.055, -0.070, 0.110], 0.160, 0.160],
  ['bobble', 'hat_tip', [0, 0, 0], [0, 0.02, 0], 0.070, 0.070],
];
export function bulk(B, table = THREE) {
  const caps = table.map(([name, bone, a, b, ra, rb]) => ({ name, bone: B.bones['mixamorig_' + bone] || B.bones[bone], la: new T.Vector3(...a), lb: new T.Vector3(...b), a: new T.Vector3(), b: new T.Vector3(), a1: new T.Vector3(), b1: new T.Vector3(), a0: new T.Vector3(), b0: new T.Vector3(), va: new T.Vector3(), vb: new T.Vector3(), ra, rb })).filter(c => c.bone); let first = true;
  const read = () => { for (const c of caps) { c.a0.copy(c.a1); c.b0.copy(c.b1); c.a1.copy(c.la).applyMatrix4(c.bone.matrixWorld); c.b1.copy(c.lb).applyMatrix4(c.bone.matrixWorld); if (first) { c.a0.copy(c.a1); c.b0.copy(c.b1); c.a.copy(c.a1); c.b.copy(c.b1); } } first = false; };
  // k = 0..1 between his last pose and this one, for steps shorter than a frame
  const at = k => { for (const c of caps) { c.va.copy(c.a); c.vb.copy(c.b); c.a.lerpVectors(c.a0, c.a1, k); c.b.lerpVectors(c.b0, c.b1, k); c.va.subVectors(c.a, c.va); c.vb.subVectors(c.b, c.vb); } };
  let view = null; const show = scene => { if (view) { view.visible = !view.visible; return; } view = new T.Group(); view.frustumCulled = false; scene.add(view); for (const c of caps) { const m = new T.Mesh(new T.CapsuleGeometry(1, 1, 5, 14), new T.MeshBasicMaterial({ color: new T.Color().setHSL((caps.indexOf(c) * .381) % 1, .6, .55), transparent: true, opacity: .62, depthWrite: true })); const p0 = m.geometry.attributes.position.clone(); m.renderOrder = 20; m.frustumCulled = false; m.onBeforeRender = () => {}; m.userData = { c, p0 }; view.add(m); } };
  const d = new T.Vector3(), y = new T.Vector3(0, 1, 0), qu = new T.Quaternion(), v = new T.Vector3(); const draw = () => { if (!view || !view.visible) return; for (const m of view.children) { const { c, p0 } = m.userData, P = m.geometry.attributes.position; d.subVectors(c.b, c.a); qu.setFromUnitVectors(y, d.lengthSq() > 1e-8 ? d.clone().normalize() : y); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(p0, i); const up = v.y > 0; v.y -= up ? .5 : -.5; v.multiplyScalar(up ? c.rb : c.ra).applyQuaternion(qu).add(up ? c.b : c.a); P.setXYZ(i, v.x, v.y, v.z); } P.needsUpdate = true; } };
  read(); return { caps, read, at, show, draw, jump() { first = true; read(); at(1); }, step() { read(); at(1); draw(); } };
}
