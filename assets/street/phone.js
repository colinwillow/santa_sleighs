// The phone booth: big enough for Santa, just.
import * as T from 'three';
import { PLATE, K, metal, skin, boxG, card, lathe, bolt, lumpy, letter, cup, drift, heavy, part, ease, INK, RIM } from './bits.js';

// opt: { dead: no light, open: door stands open to begin with, snow }
export const booth = { id: 'booth', name: 'Phone booth', tags: ['street', 'opens', 'light', 'hide', 'talk'], size: [1.2, 2.55, 1.2],
  build(P, o) {
    const B = P.part('frame', { mat: 'metal', hp: 80 }), W = .56, H = 2.2, sn = o.snow ?? 1, fr = { c: 0x99866a, t: 'metal', ink: .013 }, red = { ink: .012 };
    // floor and four posts
    B.box(-W - .03, W + .03, 0, .07, -W - .03, W + .03, metal(0x6d6858)); { const g = new T.PlaneGeometry(2 * W - .1, 2 * W - .1); g.rotateX(-Math.PI / 2); g.translate(0, .073, 0); B.add(g, { c: 0x9a927a, t: 'planks', ink: 0 }); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) { const a = x * W, b = z * W; B.box(a - .045, a + .045, .07, H, b - .045, b + .045, fr); for (const y of [.16, .86, 1.5, 2.1]) bolt(B, a, y, b + z * .048, .012, { hull: 0 }); }
    // left, right, back: red sheet below, bars, glass above (glass is drawn as two hard streaks: you see through it)
    const wall = (yaw, n) => { B.push(0, 0, 0, yaw); skin(B, boxG(-W + .045, W - .045, .1, .82, W - .015, W + .015), 'red', [1.05, .74], red); for (const y of [.8, 1.42, 2.1]) B.box(-W + .045, W - .045, y, y + .06, W - .03, W + .03, fr); B.box(-W + .045, W - .045, .07, .12, W - .03, W + .03, fr); B.pop();
      const G = P.part('glass_' + n, { mat: 'glass', hp: 3, rot: [0, yaw, 0] }); for (const [y0, y1] of [[.86, 1.42], [1.48, 2.1]]) { const s = (a, b, k) => G.quad([a, y0 + .01, W + k], [b, y0 + .01, W + k], [b + .16, y1 - .01, W + k], [a + .16, y1 - .01, W + k], { c: 0x7ea596, ink: 0, e: .2, free: 1 }); if (n !== 'back') { if (y0 > 1) s(-.36, -.29, .002); else s(.08, .13, .002); } }
      // frost creeping up from the corners
      for (const s of [-1, 1]) G.poly([[s * .51, .862, W + .006], [s * .32, .862, W + .006], [s * .39, .9, W + .006], [s * .42, .98, W + .006], [s * .47, 1.0, W + .006], [s * .51, 1.12, W + .006]], { c: 0xb9cdb8, ink: 0, free: 1 }); };
    wall(-Math.PI / 2, 'left'); wall(Math.PI / 2, 'right'); wall(Math.PI, 'back');
    // head: four lit signs in a frame, roof with a lip
    const lit = P.part('signs', { mat: 'plastic', hp: 10 }); B.box(-W - .05, W + .05, H, H + .06, -W - .05, W + .05, fr); B.box(-W - .07, W + .07, H + .29, H + .36, -W - .07, W + .07, { ...fr, c: 0x8a4334 }); for (let i = 0; i < 4; i++) { B.push(0, 0, 0, i * Math.PI / 2); for (const s of [-1, 1]) B.box(s * W - .06, s * W + .06, H + .05, H + .3, W - .02, W + .06, { ...fr, c: 0x8a4334 }); B.pop(); lit.push(0, 0, 0, i * Math.PI / 2); card(lit, -W + .06, W - .06, H + .06, H + .29, W + .035, 'PHONE', { e: o.dead ? 0 : .7, ink: 0 }); lit.pop(); }
    if (sn) { B.cap([-W + .02, H + .35, 0], [W - .02, H + .35, 0], 1.2, .13, { drip: .6 }); B.cap([-W - .02, H + .35, W - .02], [W + .02, H + .35, W - .02], .2, .1, { drip: .9 }); }
    // the lamp under the roof
    B.box(-.36, .36, 2.1, 2.16, -.12, .12, metal(K.tin)); const tube = P.part('tube', { mat: 'glass', hp: 2 }); tube.box(-.32, .32, 2.07, 2.1, -.08, .08, { c: o.dead ? 0x8a8f7c : K.tube, e: o.dead ? 0 : 1, ink: .008, free: 1 }); if (!o.dead) P.light([0, 1.95, .1], 2.3, [1.0, 1.0, .8]);
    // the telephone, a shelf with what is left of the book
    B.box(-.2, .2, 1.02, 1.62, -W + .03, -W + .15, metal(0x35372f)); card(B, -.19, .19, 1.03, 1.61, -W + .155, 'phone', { ink: 0 }); B.box(-.24, .24, .93, .96, -W + .03, -W + .3, metal(0x7a6a4e)); B.push(.13, .965, -W + .19, .3); B.box(-.09, .09, 0, .035, -.07, .07, { c: 0xc2a04a, ink: .008 }); B.box(-.085, .085, .006, .03, .07, .072, { c: K.cream, ink: 0 }); B.pop();
    // scribbles on the back wall: tally marks and a heart, somebody waited long
    for (let i = 0; i < 7; i++) B.seg([.3 + i * .022, 1.3, -W + .035], [.303 + i * .022, 1.37, -W + .035], .007, 0xd8cca8); B.seg([.29, 1.31, -W + .036], [.4, 1.36, -W + .036], .007, 0xd8cca8);
    lumpy(B, -.36, .11, .2, .06, 7, { c: 0xa57c50, sy: .6 }); cup(B, .33, .115, -.3, .4, Math.PI / 2); letter(B, -.1, .082, .28, .5, -Math.PI / 2, 0, 1.1);
    // receiver: hangs on its hook, or off it, on its steel cord
    const R = P.part('receiver', { at: [-.25, 1.38, -W + .2], mat: 'plastic', hp: 4 }); const hand = Q => { Q.pipe([[0, .085, 0], [.022, .03, .012], [.022, -.03, .012], [0, -.085, 0]], .014, { c: 0x20211c, ink: 0 }, 6); for (const s of [-1, 1]) { const g = new T.CylinderGeometry(.034, .026, .035, 9); g.rotateZ(Math.PI / 2); g.translate(-.012, s * .09, 0); Q.add(g, { c: 0x20211c, hull: 1, ink: .006, ang: 50 }); } }; hand(R);
    const C = P.part('cord', { at: [-.17, 1.06, -W + .17], mat: 'metal' }); { const p = []; for (let i = 0; i <= 26; i++) p.push([Math.cos(i * 1.9) * .011, -i / 26 * .5, Math.sin(i * 1.9) * .011]); C.path(p, .012, 0x9c977f, 0); } { const D = P.part('dangling', { at: [0, -.58, 0], parent: 'cord', mat: 'plastic' }); hand(D); D.push(0, 0, 0); D.pop(); }
    const short = P.part('short', { mat: 'metal' }); { const a = [-.17, 1.06, -W + .17], b = [-.25, 1.29, -W + .2]; short.cable(a, b, .2, .012, 0, 10, 0x9c977f); }
    // folding door: two leaves, the second hangs on the first
    const leaf = (n, at, parent, w) => { const D = P.part(n, { at, parent, mat: 'glass', hp: 12 }), f = { ...fr, ink: .01 }; for (const x of [.018, w - .018]) D.box(x - .018, x + .018, .1, 2.14, -.018, .018, f); for (const y of [.1, .8, 1.42, 2.09]) D.box(.036, w - .036, y, y + .05, -.015, .015, f); skin(D, boxG(.036, w - .036, .15, .8, -.008, .008), 'red', [1.05, .74], { ...red, at: [parent ? .5 : .05, .02] }); for (const [y0, y1] of [[1.48, 2.08]]) { D.quad([.12, y0, .004], [.19, y0, .004], [.36, y1, .004], [.29, y1, .004], { c: 0x7ea596, ink: 0, e: .2, free: 1 }); } return D; }, w = W - .05; leaf('door', [-W + .05, 0, W - .02], null, w); const D2 = leaf('door2', [w, 0, 0], 'door', w); D2.box(w - .1, w - .07, 1.02, 1.26, .018, .05, metal(K.tin, { ink: .008 }));
    if (sn) drift(B, 1.2, 1.2, 9, { n: 9, k: 1, skip: (x, z) => z > .3 && Math.abs(x) < .45 });
    for (const s of [-1, 1]) P.box(s * W - .05, s * W + .05, 0, H, -W, W); P.box(-W, W, 0, H, -W - .05, -W + .05); P.box(-W, W, 0, H, W - .06, W + .02, 'door'); P.box(-W, W, H, H + .4, -W, W, null, 'roof'); P.box(-.24, .24, .9, 1.6, -W, -W + .28); P.spot('stand', [0, .07, .08], [0, Math.PI, 0]); P.spot('door', [0, 0, W + .6]); P.spot('phone', [-.25, 1.38, -W + .2]);
    // sounds wanted: folding door on a rusty rail, tube buzz, dial tone, a ring nobody expects
    let sw = 0, v = 0, next = 2, off = 0; const fold = (k, p) => { p.door.rotation.y = k * 1.44; p.door2.rotation.y = -k * 2.86; };
    return { acts: { open: { time: .8, move(k, p) { fold(o.open ? 1 - heavy(k, .12, .6) : Math.min(1.02, heavy(k, .2, .7)), p); } },
      phone: { time: .7, start(to) { v += to ? 2.6 : 0; }, move(k, p) { const on = k < .15; p.receiver.visible = p.short.visible = on; p.cord.visible = !on; p.cord.scale.y = on ? 1 : Math.min(1, .35 + ease(part(k, .15, .75)) * .72 - Math.max(0, part(k, .75, 1)) * .07); p.dangling.scale.y = 1 / p.cord.scale.y; } } },
      // tube flicker: long good spells, then a fit; the cord swings itself out
      step(dt, t, p, st, L) { if (!o.dead) { next -= dt; if (next < 0) { off = off ? 0 : 1; next = off ? .03 + Math.random() * .12 : Math.random() < .55 ? .04 + Math.random() * .12 : 2 + Math.random() * 6; } const k = off ? .12 : 1; L[0].k = k; p.tube.visible = !off; } v += (-9 * sw - 1.1 * v) * dt; sw += v * dt; if (st.phone.k > .5 && Math.abs(v) + Math.abs(sw) < .05) v += .25; p.cord.rotation.z = sw * .5; p.cord.rotation.x = Math.abs(sw) * .12; p.dangling.rotation.y = t * .7; } };
  } };
