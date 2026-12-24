// THE STAR ROOM: the kids' bunk room. A pierced night-light turns and sends stars and moons over everything. They are the noise meter: they drift when all is
// quiet, tremble when it creaks, race when it is loud, and go out when somebody comes. One bunk is a sleigh-ship. Something under the other one takes socks.
// Inside 12 x 10 m, 4.4 m high. The beds are empty: the people are Colin's (see spots.sleep).
import { Parts, S, rng, THREE, clamp } from '../_lib/core.js';
import { room } from '../_lib/runtime.js';
import { floor, wall, ceiling, windowFrame, door, boarded } from '../_lib/shell.js';
import * as F from '../_lib/furniture.js';
import * as B from '../_lib/bunkware.js';
const PI = Math.PI, H = 4.4, BOX = { min: [-6, 0, -5], max: [6, H, 5] }, NL = [-1.0, 0, -4.2], SHIP = [3.15, 0, -3.35], BUNK = [5.36, 0, 2.6], SOCK = [3.75, 0, 2.55];
const LOOSE = [[-3.6, -.6], [-2.1, 1.7], [2.9, -.5], [3.2, .9], [1.2, 3.9], [-4.4, 3.6], [-.4, -2.2], [4.0, 4.0]];

export async function make(ctx = {}) {
  const low = ctx.quality === 'LOW', P = new Parts({ low }), r = rng(31), top = () => H;
  await ctx.rest?.();
  const boards = floor(P, BOX, LOOSE, { tint: [0xa88068, 0x98725e, 0xb48c70, 0xa07a64], seed: 21 }), wp = { paper: 'plain', tint: 0x7480cc, dado: 1.05, plankTint: [0x8ea2b4, 0x8294a8, 0x9aaebc] };
  await ctx.rest?.();
  wall(P, 4, BOX, top, { ...wp, posts: [-5.85, 5.85] }); wall(P, 3, BOX, top, { ...wp, posts: [-5.85, .4, 5.85], skip: [[-4, -2.4], [1.7, 3.5]] }); wall(P, 2, BOX, top, { ...wp, posts: [-1.6, 4] }); wall(P, 1, BOX, top, { ...wp, posts: [-1.6, .9, 4.4] }); ceiling(P, BOX, H, [-3.2, 0, 3.2], { tint: [0x6c6488, 0x625a7e, 0x766e92] });
  await ctx.rest?.();
  const win = [windowFrame(P, 2, [-5.97, 0, 1.2], { w: .85, y0: 1.2, y1: 3.8, tint: 0xf0e4d0 })]; door(P, 3, [-3.2, 0, 4.96], { tint: 0xa83c40 }); boarded(P, 3, [2.6, 0, 4.97]);
  /* ---- the big things */
  await ctx.rest?.();
  B.nightlight(P, NL, { h: .72, k: 1.6 }); const shipP = B.ship(P, SHIP, { ry: -PI / 2 }), bunkP = B.bunk(P, BUNK, { ry: -PI / 2 }), beds = [.5, 1.53].map((y, i) => B.bunkBed(P, BUNK, y, -PI / 2, { quilt: i ? 'knitRed' : 'quilt', turn: i ? -1 : 1 })), under = B.underbed(P, [5.25, 0, 2.55], { ry: -PI / 2 });
  await ctx.rest?.();
  B.fort(P, [-4.25, 0, -3.05], { ry: .75 }); B.windowseat(P, [-5.66, 0, 1.2], { ry: PI / 2, side: 2 }); B.telescope(P, [-4.55, 0, 3.0], { ry: -PI / 2 - .35 }); const mob = B.mobile(P, [-.1, 3.72, .9]); F.bookcase(P, [-2.55, 0, -4.78], { w: 1.1, h: 1.9, d: .34, tint: 0x86a8b8 }); F.toychest(P, [.35, 0, 4.55], { ry: PI });
  await ctx.rest?.();
  F.rug(P, [-.1, 0, .9], { r: 1.75, sz: .9 }); const drg = B.plush(P, [-2.35, 0, -2.35], { ry: .5, k: 1.35 }); B.plush(P, [-5.5, .66, .55], { ry: 1.7, k: .5, tint: 0x5a86a0 });
  await ctx.rest?.();
  B.mural(P, [0, 1.12, -4.955], 11.8, { seed: 3, side: 4, h: 3.2 }); B.mural(P, [5.955, 1.12, 0], 9.8, { ry: -PI / 2, seed: 8, side: 1, h: 3.2 }); B.mural(P, [-5.955, 1.12, 0], 9.8, { ry: PI / 2, seed: 5, side: 2, h: 3.2, gaps: [[-2.3, -.1]] }); B.mural(P, [0, 1.12, 4.955], 11.8, { ry: PI, seed: 12, side: 3, h: 3.2, gaps: [[-3.7, -1.5], [2.3, 4.1]] });
  /* ---- the minefield */
  await ctx.rest?.();
  const duckP = B.duck(P, [1.55, 0, 2.35], { ry: -.6, k: 1.25 }), marb = B.marbles(P, [-1.5, 0, 3.1], { R: .55 }), skateP = B.skate(P, [1.55, 0, .3], { ry: 1.1 }); B.boots(P, [-1.75, 0, 4.55], { ry: PI + .2 }); B.boots(P, [-1.15, 0, 4.6], { ry: PI - .3, tint: 0xb8404a, k: .8, flop: 1 });
  await ctx.rest?.();
  { const C = ['wrapRed', 'wrapStripe', 'wrapGreen', 'wrapDot', 'moon'], c = [0xb3303a, 0xe0aa4c, 0x35589c, 0x35684a]; P.prop('blocks', { at: [-3.6, 0, 2.0], ry: .4, hp: 1, solid: [.7, .6, .4] }); [[0, 0, 0, .1], [.36, 0, .05, -.2], [.17, .3, .02, .3], [-.42, 0, .3, .7], [.2, .6, 0, -.1]].forEach(([x, y, z, a], i) => { P.part(null, { name: 'block' }); P.box(.29, .29, .29, S.wood, c[i % 4], { at: [x, y + .147, z], rot: [0, a, 0], bevel: .025 }); for (let k = 0; k < 4; k++) { const b = a + k * PI / 2; P.add(new THREE.PlaneGeometry(.2, .2), S[C[(i + k) % 5]], 0xffffff, { at: [x + Math.sin(b) * .148, y + .147, z + Math.cos(b) * .148], rot: [0, b, 0], uv: 'own' }); } }); }
  await ctx.rest?.();
  F.sidetable(P, [4.9, 0, .65], { h: .55, r: .32, food: true }); F.stocking(P, [4.8, 1.42, 1.75], { ry: -PI / 2, k: .85, cell: 'knitGreen' }); F.stocking(P, [4.8, 1.42, 3.25], { ry: -PI / 2, k: .85, cell: 'knitRed' }); F.stocking(P, [2.3, 1.72, -2.36], { k: .85, cell: 'knitPlum', foot: -1 }); F.stocking(P, [4.35, 1.72, -2.36], { k: .85, cell: 'knitRed' });
  await ctx.rest?.();
  F.picture(P, [-1.0, 3.05, -4.95], { pic: 'picSea', w: .9, h: .9, rz: .05, side: 4 }); F.picture(P, [5.95, 2.75, .2], { ry: -PI / 2, pic: 'picDeer', w: .8, h: .8, side: 1 }); B.pennants(P, [[-5.7, 3.7, -4.7], [-3.4, 3.15, -4.6], [-1.2, 3.9, -4.6], [1.0, 3.35, -4.6], [2.6, 3.9, -4.7]], { side: 4 }); B.pennants(P, [[-5.7, 3.9, 4.8], [-3.2, 3.2, 4.7], [-.4, 3.9, 4.7], [2.6, 3.2, 4.7], [5.7, 3.9, 4.8]], { side: 3 });
  await ctx.rest?.();
  P.finish();

  await ctx.rest?.();
  const N = n => P.named(n), shade = N('shade')[0], sails = [0, 1, 2].map(k => N('sail' + k)[0]), wheel = N('wheel')[0], pen = N('pennant')[0], eyes = N('meye'), arm = N('marm')[0], sock = N('msock')[0], flap = [N('flapL')[0], N('flapR')[0]], dh = N('dhead'), dbs = N('dbody'), scope = N('scope')[0], mring = mob.parts[0], shipParts = shipP.parts.filter(q => !/sail|wheel|pennant/.test(q.name || ''));
  await ctx.rest?.();
  let turn = 0, spd = .1, trem = 0, on = 1, wantOn = 1, voy = 0, voyT = 0, wh = 0, grab = -1, taken = false, blink = 0, fo = .25, wf = .25, sq = 0, sv = 0, sk = 0, skv = 0, shipA = 0, moved = true;
  await ctx.rest?.();
  const squeak = R => { if (duckP.broken || Math.abs(sv) > 1.5) return; sv = -7; R.noise(.3, duckP.at); R.say('squeak', duckP.at); }, roll = (R, d) => { if (skateP.broken || skv > .1) return; skv = 2.6; skateP.dir = d; R.noise(.22, skateP.at); R.say('roll', skateP.at); };
  await ctx.rest?.();
  const api = room(P, ctx, { boards, dust: 0xc8bcd8, sway: .12, windows: win,
    L: { fire: [NL[0], 1.6, NL[2]], fireK: 3.4, fireR: 9, fireHi: 0xffc070, fireLo: 0xe08850, lift: 1.75, stars: 1, soft: .8, door: { x: -3.2 }, box: BOX, ambient: { up: 0xa8a4f0, down: 0x7c74bc }, moon: { dir: [-.76, .6, -.12], wall: -5.97, y0: 1.2, y1: 3.8, z: 1.2, w: .85, k: 5, color: 0x86a0ff },
      lamps: [{ at: [NL[0], 1.05, NL[2] + .12], color: 0xffb050, k: 2.4, r: 1.2 }, { at: [-4.2, .95, -3.0], color: 0xffa040, k: 2.2, r: 1.15 }, { at: [3.2, 1.25, -2.2], color: 0xffa858, k: 1.0, r: 1.6 }, { at: [4.4, 2.4, 2.4], color: 0xffa860, k: 1.0, r: 2.2 }, { at: [-.1, 2.6, .9], color: 0xffb070, k: .9, r: 2.8 }, { at: [-3.0, 1, 4.2], color: 0xffa24a, k: 0, r: 1.9 }] },
    moves: ['SET SAIL', 'UNDER THE BED', 'STARS', 'FORT', 'DUCK', 'WAKE THEM', 'SMASH'],
    play(m, R) { if (m === 'SET SAIL') voyT = 9; else if (m === 'UNDER THE BED') { if (grab < 0) { grab = 0; taken = false; } } else if (m === 'STARS') wantOn = wantOn ? 0 : 1; else if (m === 'FORT') wf = wf > .5 ? .25 : 1; else if (m === 'DUCK') squeak(R); else if (m === 'SMASH') { const p = ['blocks', 'fort', 'bunk', 'telescope', 'windowseat', 'ship', 'bookcase'].map(n => P.props.find(p => p.name === n && !p.broken)).find(Boolean); if (p) { R.brk(p, new THREE.Vector3(-.4, 0, .5), 1); } } },
    walk(x, z, sp, dt, R) { const near = (p, d) => !p.broken && Math.hypot(x - p.at[0], z - p.at[2]) < d; if (near(duckP, .34)) squeak(R); if (near(skateP, .32)) roll(R, [x - skateP.at[0] > 0 ? -1 : 1, 0]); if (near(marb, .55) && sp > .6) { R.noise(.4 * dt * 3, marb.at); if (!marb.said) { marb.said = true; R.say('marbles', marb.at); } } if (Math.hypot(x - SOCK[0], z - SOCK[2]) < 1.3 && grab < 0 && !taken) grab = 0; wf = Math.hypot(x + 3.4, z + 2.2) < 1.3 ? 1 : wf; },
    onHit(p, dir, k, R) { if (p === duckP) squeak(R); if (p === shipP) voyT = Math.max(voyT, 1.5); return false; },
    fix(R) { voyT = 0; grab = -1; taken = false; wantOn = 1; wf = .25; sk = skv = 0; marb.said = false; skateP.at = [1.55, 0, .3]; moved = true; },
    tick(dt, R) { if (bunkP.broken) for (const b of beds) if (!b.broken) P.smash(b, new THREE.Vector3(-.3, 0, .2), .5); const t = R.t, dead = R.awakeT > 0, w = R.wake; voyT = Math.max(0, voyT - dt); voy += ((voyT > 0 ? 1 : 0) - voy) * (1 - Math.exp(-1.6 * dt));
      /* the stars: quiet, trembling, racing, out */
      const ws = dead ? 0 : .1 + clamp((w - .12) / .7) * 1.5 + voy * .5; spd += (ws - spd) * (1 - Math.exp(-3 * dt)); turn += spd * dt; trem += (clamp((w - .1) / .5) - trem) * (1 - Math.exp(-6 * dt)); on += ((wantOn && !dead ? 1 : 0) - on) * (1 - Math.exp(-(dead ? 14 : 3) * dt)); const s = R.U.uStar.value; s.x = on * (2.3 + .7 * voy); s.y = turn; s.z = trem; R.U.uStarC.value.set(0xffc25c).lerp(R.red || (R.red = new THREE.Color(0xff6a38)), clamp((w - .35) / .5)); P.pose(shade, null, [0, -turn, 0]); R.fireK = .35 + .65 * on; R.lamp(0, 0xffb050, .5 + 1.9 * on);
      /* the voyage: she rocks on her runners, the quilt fills, the wheel turns */
      if (!shipP.broken) { shipA = voy * .085 * Math.sin(t * 1.7); if (voy > .002 || moved) { R.place(shipP, SHIP[0], voy * .03 * (1 + Math.sin(t * 3.4)), SHIP[2], -PI / 2, shipA, .4 * shipA); for (const q of shipParts) P.pose(q); moved = voy > .002; } const br = .03 + voy * .22; sails.forEach((q, k) => P.pose(q, null, [-br * (.6 + .4 * Math.sin(t * (1.3 + voy * 2.6) + k * .9)), 0, .02 * Math.sin(t * 1.1 + k) * (1 + voy)])); wh += voy * dt * 2.2 * Math.sin(t * .8); P.pose(wheel, null, [0, 0, wh]); P.pose(pen, null, [0, .25 * Math.sin(t * 2.2) * (.4 + voy), 0]); }
      /* under the bed: blinks; an arm comes for the sock, feels about, takes it home */
      blink -= dt; if (blink < -.14) blink = 1.2 + R.r() * 3; const eo = (blink < 0 ? .08 : 1) * (dead ? .08 : 1), look = grab >= 0 ? .03 : .025 * Math.sin(t * .7); for (const q of eyes) { P.pose(q, [look, 0, 0]); for (let k = 0; k < 3; k++) P.mats[q.i * 12 + k * 4 + 1] *= eo; }
      const X = u => Math.max(0, Math.min(1, u)), sm = u => u * u * (3 - 2 * u), Z = 1.36; let a = 0; if (grab >= 0) { grab += dt; if (grab < 1.5) a = sm(X(grab / 1.3)); else if (grab < 2.4) a = 1 + .05 * Math.sin((grab - 1.5) * 16); else a = 1 - sm(X((grab - 2.4) / .55)); if (grab > 2.4 && !taken) { taken = true; R.say('sock', SOCK); } if (grab > 3.4) grab = -1; }
      P.pose(arm, [0, -.02, -.35 + a * Z], [0, grab > 1.5 && grab < 2.4 ? .22 * Math.sin(grab * 13) : 0, 0]); P.pose(sock, taken ? [0, .02, -.2 + (grab >= 0 ? a : 0) * (Z + .28) - (grab < 0 ? 1.2 : 0)] : [.02, 0, Z + .1], [0, taken ? 0 : .5, 0]); for (const q of [arm]) if (a < .01) for (let k = 0; k < 12; k++) P.mats[q.i * 12 + k] *= 0;
      fo += (wf - fo) * (1 - Math.exp(-5 * dt)); if (!P.find('fort').broken) { P.pose(flap[0], null, [0, -fo * .9, 0]); P.pose(flap[1], null, [0, fo * .9, 0]); } R.lamp(1, 0xffa040, 2.2 + .15 * Math.sin(t * 2.1));
      if (!mob.broken) P.pose(mring, null, [.03 * Math.sin(t * .7), t * .16 + turn * .3, .03 * Math.sin(t * .9)]); if (scope && !scope.dyn) P.pose(scope, null, [-.42, .1 * Math.sin(t * .23), 0]);
      dbs.forEach((q, i) => { if (!q.dyn) P.pose(q, null, null, 1 + .022 * Math.sin(t * 1.25 + i * 2)); if (!dh[i].dyn) P.pose(dh[i], [0, .008 * Math.sin(t * 1.25 + i * 2), 0], [.02 * Math.sin(t * 1.25 + i * 2 - .5), 0, 0]); }); R.zz = (R.zz || 0) - dt; if (R.zz < 0 && !dead && !drg.broken) { R.zz = 2.5; R.bits.put([-2.1, .75, -1.6], [.12, .28, .1], { size: .035, life: 2, color: 0xd8e0ff, k: .9, drag: .3, grow: .8 }); }
      /* duck and skate */ sv += (-sq * 260 - sv * 9) * dt; sq += sv * dt; if (!duckP.broken) { R.place(duckP, ...duckP.at, duckP.ry, 0, .3 * sq, clamp(1 + sq, .45, 1.4)); P.pose(duckP.parts[0]); } if (!skateP.broken && skv > .001) { skv *= Math.exp(-1.1 * dt); const x = clamp(skateP.at[0] + (skateP.dir ? skateP.dir[0] : 1) * skv * dt, -3, 4.3); R.place(skateP, x, 0, skateP.at[2], 1.4); P.pose(skateP.parts[0]); } },
    mouths: [{ kind: 'window', at: [-5.97, 1.2, 1.2], dir: [1, 0, 0], w: 1.7, h: 2.6, note: 'over the window seat' }, { kind: 'door', at: [-3.2, 0, 5], dir: [0, 0, -1], w: 1.25, h: 2.35 }, { kind: 'wall', at: [2.6, 0, 5], dir: [0, 0, -1], w: 1.7, h: 2.3, prop: 'oldDoor', note: 'breaks after 4 hits' }],
    spots: { player: [[-4.5, 0, 1.2]], sleep: [{ at: [3.4, .72, -3.35, -PI / 2], len: 2.9, note: 'ship, in the hull; head to +x' }, { at: [3.6, 2.05, -3.35, -PI / 2], len: 2.8, note: 'ship, on deck' }, { at: [5.36, .75, 2.6, 0], len: 2.1, note: 'bunk, below; head to -z' }, { at: [5.36, 1.78, 2.6, 0], len: 2.1, note: 'bunk, above' }], sit: [[-5.6, .72, 1.6, PI / 2], [-4.2, .2, -3.0, .75]], deliver: [[4.35, 1.4, -2.2], [2.3, 1.4, -2.2], [4.6, 1.1, 1.75], [4.6, 1.1, 3.25]], cookies: [4.9, .55, .65], peek: [-3.2, 0, 4.6, PI], hide: [[-4.2, 0, -3.0], [-.5, 0, -4.6]] },
    noisy: [{ at: duckP.at.slice(), half: [.34, .34], k: .3, prop: 'duck' }, { at: marb.at.slice(), half: [.55, .55], k: .4, prop: 'marbles' }, { at: skateP.at.slice(), half: [.32, .32], k: .22, prop: 'skate' }],
    quiet: [[-4.5, 1.2], [-2.9, .1], [-1.1, .5], [.6, .6], [1.1, -1.7], [2.3, -1.9]],
    inside: { hero: [-.9, .9, PI * .82], eyes: [{ name: 'THE STAR ROOM', at: [-3.3, 2.3, 4.1], look: [1.0, 1.35, -2.8] }, { name: 'THE SLEIGH-SHIP', at: [.3, 2.0, 1.2], look: [3.3, 1.9, -3.4] }, { name: 'UNDER THE BED', at: [1.9, 1.25, 1.5], look: [5.4, .85, 2.7] }, { name: 'THE FORT', at: [-1.7, 1.7, .4], look: [-4.3, 1.0, -3.2] }, { name: 'THE WINDOW SEAT', at: [-1.6, 1.9, -.7], look: [-5.6, 1.4, 1.9] }, { name: 'THE WAY OUT', at: [2.6, 2.5, -1.7], look: [-2.0, 1.1, 4.6] }] } });
  await ctx.rest?.();
  return api; }
