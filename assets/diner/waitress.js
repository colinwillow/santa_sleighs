// THE WAITRESS (Colin's model, 1.80 m with her hair): everything the diner keeps ready for her. She herself is not in here; her clips are made elsewhere.
// The gap between till (ends at x .50) and pie case (starts at x .84) is hers: jug on her right (-x), glass on her left. She pushes the glass straight over the counter first, then it runs along the front edge to him.
// All numbers in metres. Heights are over the FLOOR she walks on; x, z are the room's own (z grows towards the street, she looks along +z over the counter, Santa sits on the other side).
//   when she is there: A.serves = (glass, seat) => {...} is called when he has sat down at the counter, INSTEAD of the glass coming by itself (seat = x of his stool). She then uses
//   glass.fill(0..1)    the milk rises, the thin stream shows while it does
//   glass.jug(m | null) the jug follows her hand (world matrix of the jug's foot), null puts it back
//   glass.carry(m | null) the glass follows her hand (world matrix of its foot); null = it stands at HER.end.glass now, at the end of the counter
//   glass.slide()       off it goes, to him; when he gets up it comes back empty to its place before her
//   A.serves = null     and the glass comes by itself again
import { CH, turned } from './geo.js';
export const HER = {
  counter: { top: 1.021, front: -.65, back: -1.35, stand: -1.55 },        // she stands with her apron 5 cm off the counter's edge
  hand: { reach: .59, shoulder: 1.24 },                                  // shoulder to the middle of her palm, measured on waitress_rig.glb
  glass: { at: [.755, -1.12], tall: .21, r: .057, grip: .09 },             // where she fills it; her LEFT hand closes round it at `grip` over the counter
  // from here she pushes it down the whole counter: at its right end, looking along it. The glass before her left hand, on the lane along the front edge
  end: { glass: [1.99, -1 + .29], stand: [2.42, -.795], way: [[1.3, -1.85], [2.75, -1.72], [2.66, -.98]] },
  jug: { at: [.585, -1.16], tall: .24, handle: [0, .14, -.105], lip: [0, .235, .085] },     // from the jug's foot, handle towards her: her RIGHT hand
  pot: { handle: [-3.12, 1.045, -2.28], stand: [-3.3, -1.9] },         // the coffee pot in the machine (part coffee_pot), she has her back to the room; act coffee_pour lets the coffee run
  cloth: { at: [-.66, -1.20] },                                          // wipes a circle of 12 cm round here
  // what happens after he has sat down: [seconds, what, where]. Nothing is hurried
  serve: [[0, 'he sits, she goes on wiping', 'waitress_counter'], [1.1, 'she looks up, only the eyes and the head'], [2.3, 'looks at him; the cloth stays where it is'], [2.9, 'walks: 1.02 m in 1.5 s', 'waitress_serve'],
    [4.4, 'right hand to the jug'], [5.0, 'pours: fill 0 to 1 in 1.6 s'], [6.6, 'jug down'], [7.1, 'left hand behind the glass'], [7.4, 'pushes: slide()'], [9.3, 'it stands before him, he takes it 0.6 s later; she is looking at something else already'], [9.8, 'walks back', 'waitress_counter']],
};
export function props(P, y, on) {
  const { jug: J, cloth: C } = HER, x = J.at[0], M = P.part('jug', { at: [x, on, J.at[1]], mat: 'metal', hp: 4 }), E = { c: 0xb9c4b0, t: 'metal', ink: .005, e: .12 };
  turned(M, [[0, 0], [.062, 0], [.074, .03], [.070, .13], [.048, .185], [.058, .235]], E, 9); M.pipe([[0, .195, -.045], [0, .195, -.105], [0, .075, -.105], [0, .06, -.065]], .011, { c: CH.lo, t: 'metal', ink: .004 }, 4); M.poly([[-.022, .236, .05], [0, .243, .09], [.022, .236, .05]], { free: 1, c: 0xd6d8c2, ink: .004 }); M.poly([[-.04, .2, .02], [.04, .2, .02], [.04, .2, -.03], [-.04, .2, -.03]], { free: 1, c: 0xefe7cc, e: .2, ink: 0 });
  const S = P.part('jug_stream', { at: [HER.glass.at[0], on + .02, HER.glass.at[1]], mat: 'food' }); S.seg([0, 0, 0], [0, .3, 0], .011, 0xefe7cc, .2);
  // the cloth: grey, damp, thrown down in two folds, one corner over the edge
  const K = P.part('cloth', { at: [C.at[0], on, C.at[1]], rot: [0, .35, 0], mat: 'cloth', hp: 1 }), g = 0xa9b3a0, q = (a, c) => K.poly(a.reverse(), { free: 1, c, t: 'cloth', ink: .005 });
  q([[-.12, .004, -.08], [.10, .004, -.10], [.13, .006, .06], [-.09, .004, .09]], g); q([[-.08, .008, -.06], [.03, .030, -.07], [.05, .034, .05], [-.06, .010, .07]], 0xc4cab2); q([[.03, .030, -.07], [.10, .007, -.05], [.11, .008, .04], [.05, .034, .05]], 0x8e9a88); K.quad([-.095, .0095, .02], [.115, .0095, 0], [.115, .0095, .018], [-.095, .0095, .038], { c: 0x9a4030, ink: 0 });
  P.spot('waitress_serve', [.67, y, HER.counter.stand]); P.spot('waitress_glass', [HER.glass.at[0], on + HER.glass.grip, HER.glass.at[1]]); P.spot('waitress_jug', [x, on + J.handle[1], J.at[1] + J.handle[2]]); P.spot('waitress_cloth', [C.at[0], on + .02, C.at[1]]);
}
