// THE HONEST ONES on the wall: a lever-action rifle and a revolver, old, used and looked after. Walnut and worn steel, nobody's make. Later they are what he builds the crazy ones out of.
// x runs from the muzzle (left, as the other guns hang) to the butt, y up, z towards us; metres, about a fifth larger than life like everything he holds
import { cyl, torus, ball } from './bits.js';
const HP = Math.PI / 2;
const STEEL = { c: 0x7d8583, t: 'metal', gloss: .45, e: .10, ink: .006 }, DARK = { c: 0x4c5250, t: 'metal', gloss: .35, e: .08, ink: .005 }, BRASS = { c: 0xc09648, t: 'metal', gloss: .6, e: .14, ink: .005 }, WOOD = { c: 0x96592c, t: 'wood', gloss: .25, e: .14, ink: .007 }, RUB = 0xd0a066, SHINE = 0xc9cfc6;
const tube = (B, x0, x1, y, r, o, seg = 10) => cyl(B, x0, y, 0, r, x1 - x0, { ...o, rz: -HP, seg, hull: 1 });
export function rifle(B) {
  tube(B, -.66, .03, .036, .0165, STEEL); tube(B, -.60, .03, -.004, .0140, DARK); for (const x of [-.575, -.31]) { B.rbox(x - .012, x + .012, -.022, .056, -.020, .020, .005, BRASS); }
  B.prism([[-.655, .050], [-.625, .050], [-.632, .078], [-.645, .078]], -.004, .004, DARK); B.prism([[-.17, .050], [-.10, .050], [-.10, .072], [-.115, .064], [-.13, .074]], -.009, .009, DARK);
  // the fore-end, the action, its worn edges
  B.prism([[-.30, -.024], [-.30, .034], [.03, .044], [.03, -.034], [-.10, -.040]], -.027, .027, { ...WOOD, bev: .009 });
  B.prism([[.02, -.046], [.02, .056], [.17, .062], [.225, .030], [.215, -.046]], -.023, .023, { ...STEEL, bev: .004 }); B.rbox(.055, .130, .010, .040, .0225, .0262, .001, DARK); B.seg([.03, .050, .0242], [.165, .055, .0242], .005, SHINE, .002); B.seg([.03, -.038, .0242], [.20, -.038, .0242], .004, SHINE, .002); for (const [x, y] of [[.045, -.025], [.19, -.022], [.185, .024]]) cyl(B, x, y, .022, .007, .005, { ...BRASS, rx: HP, seg: 8, ink: 0, hull: 0 }); torus(B, .195, -.004, .030, .014, .003, { ...DARK, ink: 0, hull: 0, ts: 4 }, 10);
  B.prism([[.185, .050], [.225, .040], [.250, .080], [.236, .088], [.212, .066]], -.007, .007, { ...DARK, bev: .002 });
  // the lever he throws it with: a big loop for a big glove; the trigger in it
  B.pipe([[.045, -.048, 0], [.075, -.088, 0], [.125, -.094, 0], [.165, -.066, 0], [.200, -.088, 0], [.285, -.150, 0], [.335, -.150, 0], [.345, -.112, 0], [.285, -.070, 0], [.205, -.052, 0]], .0075, { ...STEEL, ink: 0 }, 7); B.pipe([[.115, -.045, 0], [.110, -.066, 0], [.120, -.078, 0]], .004, { ...DARK, ink: 0 }, 5);
  // the stock, rubbed pale where cheek and hand lie, a strap of leather sewn round it, three notches nobody asks about
  B.prism([[.205, .034], [.205, -.044], [.29, -.052], [.42, -.088], [.60, -.142], [.622, .012], [.42, .010], [.30, .020]], -.022, .022, { ...WOOD, bev: .009 }); B.prism([[.600, -.146], [.614, -.150], [.638, .014], [.622, .016]], -.021, .021, { ...BRASS, bev: .003 });
  for (const [a, b, w] of [[[.25, .012], [.31, .002], .010], [[.40, -.012], [.53, -.010], .009], [[.44, -.026], [.50, -.026], .006], [[-.26, .020], [-.12, .024], .007]]) B.seg([...a, .0232 + (a[0] < 0 ? .0045 : 0)], [...b, .0232 + (b[0] < 0 ? .0045 : 0)], w, RUB, .004);
  B.prism([[.455, .016], [.525, .018], [.510, -.124], [.440, -.103]], -.025, .025, { c: 0x55331d, t: 'cloth', e: .10, ink: .006 }); for (let i = 0; i < 5; i++) B.seg([.448 + i * .001, -.090 + i * .022, .0262], [.460, -.086 + i * .022, .0262], .005, 0xd6b98a, 0); for (let i = 0; i < 3; i++) B.seg([.555 + i * .013, -.060, .0232], [.553 + i * .013, -.080, .0232], .004, 0x2c1a0d, 0);
  // hung up by a loop of string, as everything in here
  ball(B, -.68, .036, 0, .004, DARK, 5);
}
export function revolver(B) {
  tube(B, -.250, -.02, .046, .0175, STEEL); tube(B, -.215, -.02, .012, .0085, DARK, 8); cyl(B, -.252, .046, 0, .0105, .004, { c: 0x15140f, t: 'none', rz: -HP, seg: 9, ink: 0, hull: 0 }); B.prism([[-.238, .060], [-.205, .060], [-.212, .082], [-.226, .082]], -.004, .004, DARK);
  B.prism([[-.026, -.024], [-.026, .068], [.082, .070], [.115, .046], [.108, -.012], [.082, -.030]], -.016, .016, { ...STEEL, bev: .004 });
  // six chambers, the grooves in the drum; one of them is empty, it always was
  tube(B, .000, .070, .026, .0385, { ...STEEL, c: 0x8b9390 }, 14); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.2832 + .26, q = [Math.sin(a) * .0375 + .026, Math.cos(a) * .0375]; if (q[1] > -.005) B.seg([.000, ...q], [.044, ...q], .009, 0x3b403e, 0); }
  B.pipe([[.018, -.028, 0], [.022, -.066, 0], [.058, -.080, 0], [.086, -.062, 0], [.090, -.026, 0]], .0055, { ...BRASS, ink: 0 }, 6); B.pipe([[.056, -.026, 0], [.050, -.046, 0], [.058, -.060, 0]], .004, { ...DARK, ink: 0 }, 5); B.prism([[.092, .056], [.118, .040], [.146, .076], [.136, .086], [.112, .072]], -.006, .006, { ...DARK, bev: .002 });
  B.prism([[.082, .030], [.112, .036], [.136, .004], [.182, -.090], [.186, -.128], [.140, -.136], [.112, -.074], [.082, -.026]], -.019, .019, { ...WOOD, bev: .008 }); cyl(B, .132, -.040, .018, .008, .005, { ...BRASS, rx: HP, seg: 8, ink: 0, hull: 0 }); B.seg([.112, .010, .0202], [.150, -.076, .0202], .009, RUB, .004); B.seg([-.20, .058, .0145], [-.05, .058, .0145], .005, SHINE, .002); B.seg([-.02, .062, .0172], [.08, .064, .0172], .004, SHINE, .002); torus(B, .172, -.142, 0, .013, .0035, { ...BRASS, ink: 0, ts: 4 }, 10);
}
