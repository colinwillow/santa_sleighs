// Light versions of the small finds: what lies on the ground until he picks it up. Same size, same place, no acts. Then make() the full one (`of` in index.js).
import * as T from 'three';
import { pl } from './paper.js'; import { ball, lathe, rod, disc } from '../weapons/bits.js';
const X = Math.PI / 2, still = { acts: {}, step() {} };
export function keysLight(P) {
  const B = P.part('ring', { mat: 'metal', hp: 5 }); { const g = new T.TorusGeometry(.032, .0045, 3, 8); g.rotateX(X); g.translate(0, .008, -.045); B.add(g, { c: 0x9a9070, t: 'metal', hull: 0, ink: 0 }); }
  for (const [a, x, c, y, l] of [[-.42, -.008, 0xb5843c, .009, .115], [.05, .001, 0x8a7a58, .014, .09], [.5, .01, 0xc09a4c, .019, .11]]) { B.push(x, y, -.016, a); const o = { c, t: 'metal', ink: .0016 }; B.prism([[-.015, 0], [0, .008], [.015, 0], [.013, -.022], [.004, -.03], [.004, -l], [-.004, -l], [-.004, -.03], [-.013, -.022]].reverse(), -.0025, .0025, { ...o, shape: g => g.rotateX(-X) }); B.box(.003, .02, -.0025, .0025, l - .025, l - .008, o); B.pop(); }
  B.push(.026, .012, -.024, 1.15); B.box(-.026, .026, -.002, .002, .004, .09, { c: 0xa8402f, ink: .0018 }); B.quad([-.024, .0026, .086], [.024, .0026, .086], [.024, .0026, .014], [-.024, .0026, .014], pl('tag', { uv: [.02, .02, .98, .98] })); B.pop();
  P.spot('take', [0, .02, .02]); return still;
}
export function mouseLight(P) {
  const B = P.part('body', { mat: 'metal', hp: 3 }), skin = { c: 0xb8a684, t: 'metal' }; { const g = new T.LatheGeometry([[0, -.085], [.046, -.055], [.05, -.005], [.03, .06], [0, .1]].map(p => new T.Vector2(...p)), 8); g.rotateX(X); g.translate(0, .036, 0); B.add(g, { ...skin, hull: 1, ink: 0 }); }
  for (const s of [-1, 1]) { B.push(s * .033, .064, .03, s * .75, -.15, s > 0 ? -.3 : .5); disc(B, 0, .02, .002, .033, { ...skin, ink: .0025 }, 8); disc(B, 0, .02, .0035, .023, { c: 0xc06850, ink: 0 }, 7); B.push(0, 0, 0, Math.PI); disc(B, 0, .02, 0, .033, skin, 8); B.pop(); B.pop(); B.box(s * .036 - .006, s * .036 + .006, 0, .03, -.055, -.025, { c: 0x5a4630, ink: 0 }); B.box(s * .019 - .006, s * .019 + .006, .05, .062, .062, .072, { c: 0x15170f, ink: 0 }); }
  B.box(-.004, .004, .08, .115, -.016, -.008, { c: 0xa8813a, ink: .002 }); for (const s of [-1, 1]) B.prism(Array.from({ length: 6 }, (_, i) => [s * .021 + Math.cos(i * 1.047) * .02, .128 + Math.sin(i * 1.047) * .017]), -.014, -.01, { c: 0xa8813a, ink: .002 }); B.path([[0, .034, -.08], [.004, .02, -.11], [-.006, .024, -.14], [.004, .045, -.165]], .009, 0x8a5440, .001);
  P.spot('take', [0, .05, 0]); return still;
}
export function globeLight(P, o = {}) {
  const B = P.part('base', { mat: 'glass', hp: 3 }); lathe(B, [[.104, 0], [.1, .018], [.086, .066], [.072, .085]], { c: o.green ? 0x4d7352 : 0x98402f, t: 'metal' }, 8);
  { const g = new T.SphereGeometry(.1, 11, 5); g.translate(0, .165, 0); B.add(g, { c: 0x6f9f94, hull: 1, ink: 0, gloss: .5, e: .25 }); }
  for (const [x, y, r] of [[-.045, .215, .02], [.04, .13, .013]]) { B.push(x, y, Math.sqrt(.0104 - x * x - (y - .165) ** 2), 0, 0, .7); B.quad([-r, -r * .35, 0], [r, -r * .35, 0], [r * .8, r * .35, 0], [-r * .8, r * .35, 0], { c: 0xe8f0dc, e: .8, ink: 0 }); B.pop(); }
  P.round(0, 0, .1, 0, .27); P.spot('take', [0, .17, 0]); return still;
}
