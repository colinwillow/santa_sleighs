// The alley cat: black, only its eyes are seen, as on the wall in the opening. It walks by its parts: body, head, leg0..3 (front left, front right, back left, back right), tail0, tail1. assets/weapons/splash.js leads it to spilt milk.
import * as T from 'three';
const FUR = { c: 0x171a15, gloss: .12, rim: .8, hull: 1, ink: 0 };
// a skin over rings: [x, y, z, half width, half height], one after the other; closed at both ends
function skin(B, rings, seg, o = FUR) { const pos = [], idx = [], R = rings.map(r => new T.Vector3(r[0], r[1], r[2])), d = new T.Vector3(), up = new T.Vector3(), side = new T.Vector3(); rings.forEach((r, i) => { d.subVectors(R[Math.min(i + 1, R.length - 1)], R[Math.max(0, i - 1)]).normalize(); side.set(1, 0, 0); up.crossVectors(d, side).normalize(); for (let k = 0; k < seg; k++) { const a = k / seg * 6.28318; pos.push(r[0] + side.x * Math.cos(a) * r[3] + up.x * Math.sin(a) * r[4], r[1] + up.y * Math.sin(a) * r[4], r[2] + up.z * Math.sin(a) * r[4]); } });
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) { const a = i * seg + k, b = i * seg + (k + 1) % seg, c = a + seg, e = b + seg; idx.push(a, b, c, b, e, c); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); B.add(g, o); }
export function cat(P) {
  const B = P.part('body', { at: [0, .27, 0], mat: 'cloth', hp: 1 }), H = P.part('head', { at: [0, .085, .215], parent: 'body', mat: 'cloth', hp: 1 });
  // rump, a low back, the belly tucked up, chest, neck
  skin(B, [[0, .012, -.262, .012, .012], [0, .012, -.245, .05, .055], [0, .004, -.2, .068, .083], [0, .002, -.14, .071, .086], [0, .008, -.06, .062, .07], [0, .002, .03, .062, .073], [0, -.002, .1, .066, .083], [0, .012, .155, .056, .074], [0, .046, .19, .043, .052], [0, .075, .215, .038, .042], [0, .09, .235, .02, .02]], 11);
  skin(H, [[0, .035, -.052, .012, .012], [0, .035, -.04, .045, .042], [0, .034, -.004, .068, .057], [0, .031, .035, .066, .054], [0, .022, .068, .046, .04], [0, .013, .095, .029, .024], [0, .012, .108, .012, .01]], 11);
  for (const s of [-1, 1]) { const g = new T.ConeGeometry(.033, .066, 4); g.scale(1, 1, .45); g.rotateY(Math.PI / 4); H.push(s * .042, .101, .004, s * .25, .06, -s * .20); H.add(g, FUR); H.pop();
    H.push(s * .0435, .049, .069, s * .72, -.30, s * -.12); const e = new T.CircleGeometry(.0155, 9); e.scale(1.1, .85, 1); H.add(e, { c: 0xf0c23a, e: 1, ink: 0 }); H.box(-.0028, .0028, -.012, .012, .001, .002, { c: 0x11130d, ink: 0 }); H.pop(); }
  // front legs straight, back legs with a thigh and a hock
  [[-1, .115], [1, .115], [-1, -.185], [1, -.185]].forEach(([s, z], i) => { const L = P.part('leg' + i, { at: [s * .04, -.02, z], parent: 'body', mat: 'cloth', hp: 1 }); skin(L, i < 2 ? [[0, .035, 0, .01, .012], [0, .01, 0, .028, .036], [0, -.07, -.004, .02, .024], [0, -.15, 0, .0145, .016], [0, -.215, .002, .015, .016], [0, -.237, .014, .02, .027], [0, -.249, .016, .012, .016]] : [[0, .04, .005, .01, .012], [0, .01, .01, .03, .056], [0, -.06, .02, .027, .042], [0, -.115, -.012, .016, .022], [0, -.15, -.034, .013, .016], [0, -.21, -.012, .014, .015], [0, -.237, .006, .019, .027], [0, -.249, .008, .012, .016]], 7); });
  // the tail: root and a tip that curls
  { const W = P.part('tail0', { at: [0, .045, -.235], parent: 'body', mat: 'cloth', hp: 1 }); skin(W, [[0, 0, .02, .019, .019], [0, .004, -.05, .0175, .0175], [0, .02, -.11, .0165, .0165], [0, .045, -.165, .016, .016]], 7); const V = P.part('tail1', { at: [0, .045, -.165], parent: 'tail0', mat: 'cloth', hp: 1 }); skin(V, [[0, -.012, .008, .0158, .0158], [0, .035, -.035, .0158, .0158], [0, .085, -.052, .016, .016], [0, .13, -.04, .0155, .0155], [0, .158, -.012, .013, .013], [0, .163, .008, .004, .004]], 7); }
  return { acts: { drink: { time: .7, move: (k, p) => pose(p, 0, 0, k, k * 2.2) } } };
}
// walk: which step (radians), go: how far it steps out (0..1), low: 0..1 head down to the milk, t: seconds (licks and the tip of the tail)
export function pose(p, walk, go, low, t, scared = 0) {
  for (let i = 0; i < 4; i++) p['leg' + i].rotation.x = Math.sin(walk + [0, Math.PI, Math.PI * .75, Math.PI * 1.75][i]) * .62 * go + (i < 2 ? -.5 * low : .06 * low);
  p.body.rotation.x = .30 * low; p.body.position.y = .27 - .045 * low + Math.abs(Math.sin(walk)) * .012 * go; p.head.rotation.x = .8 * low + Math.sin(t * 17) * .07 * low - .1 * go; p.head.position.y = .075 - .03 * low;
  for (let i = 0; i < 2; i++) p['leg' + i].scale.y = 1 - .22 * low;
  p.tail0.rotation.x = (go ? .45 : .1) + scared * .5 - .25 * low; p.tail1.rotation.x = .1 * Math.sin(t * 1.1); p.tail0.rotation.y = Math.sin(t * 1.6) * .22; p.tail1.rotation.z = Math.sin(t * 1.6 - .9) * .35;
}
