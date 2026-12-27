// EVERY WEAPON HE CAN HOLD, one list: arm.js plays with it, the backpack of god mode (assets/god.js) shows it. How each is held: hold.js.
// mag = how much is in it, every = seconds between two shots, load = how fast he reloads, rest = pause before that
// Rhythm, magazines and cones are Cyanide's (09_combat.js GUNS and GACC, 09h_reload.js AR): the Gatling is its heavy machine gun, bauble and wreath its rocket launcher, the crossbow its rifle, the tape its pistol.
// Our single-shot ones have no magazine to empty, so their reload is Cyanide's time per shot, taken over a whole magazine
// (power 1 = a stream: the monsters count it in seconds of steady fire, assets/monsters/hunt.js, so its rate changes nothing about how much they take)
// cone = [half angle at rest, more with every shot, at most, back per second] in radians; slow = how fast he still walks while he fires; back = the shot pushes him, metres a second
// bag = he can use it with the bag in his left hand; everything else makes him drop the bag when he shoots
export const GUNS = {
  // THE SHOTGUN (shotgun.js, buck.js), the gun all others are measured by. Cyanide's: 8 pellets of .7 at 1.1 shots a second, all of it to 4 m, a fifth from 15 m on, cone .085, kick 1.3. Here two quick ones and then the break: over a whole magazine the same rhythm. power = one pellet, near = [so far all of it, from here on only `least` of it], buck = that file shoots it
  shotgun: { bag: 1, mag: 2, every: .42, shot: 'candy', power: 1, buck: 1, pellets: 8, near: [4, 15], least: .2, cone: [.085, 0, .085, 1], slow: .8, load: 1.15, rest: .16, back: 2.6, loft: 0, flash: 2.1 },
  // THE AUTOMATIC RIFLE (rifle.js, buck.js round). Cyanide's rifle_auto: a shot every .085 s, first one where he aims, then it opens (GACC base .012, bloom .003, at most .04, back .15 a second), magazine 30. lead = buck.js fires it bullet by bullet, heard = its sound
  rifle: { mag: 30, every: .09, auto: 1, power: 1, lead: 1, heard: 'ar_shot', cone: [.009, .0028, .036, .15], slow: .85, load: 1.7, rest: .14, loft: 0, flash: .8 },
  gatling: { mag: 50, every: .055, spin: .2, shot: 'candy', power: 1, spread: 0, cone: [.0077, .0014, .021, .07], slow: .8, load: 2.2, loft: 0, flash: .62 },
  snowblower: { mag: 110, every: .06, spin: .2, shot: 'lump', power: 1, spread: .085, slow: .8, load: 2.2, loft: 1 },
  bauble: { mag: 1, every: .3, shot: 'ball', power: 2, spread: 0, loft: 1, flash: .8, load: 1.05, rest: .12, back: 1.5 },
  wreath: { mag: 1, every: .3, shot: 'wreath', power: 2, spread: 0, loft: 1, flash: .95, load: .85, rest: .12, back: 1.5 },
  crossbow: { bag: 1, mag: 1, every: .3, shot: 'ice', power: 4, spread: 0, loft: 1, load: .5, rest: .1 },
  toaster: { mag: 1e9, every: .1, tool: 3 },
  grapple: { mag: 1e9, every: .45, tool: 1 },
  sack: { mag: 1e9, every: .1, tool: 2 },
  tape: { bag: 1, mag: 12, every: .15, shot: 'tape', power: .5, spread: .006, loft: 1, load: 1.1, rest: .1 },
  // HAND GUNS (fist): one in his fist, a second one goes into the left hand (arm.js, pair). They never run empty. bang = what is heard, after = [seconds later, what], puff = how much smoke, stream = counted like the Gatling, in seconds of steady fire. How the arm kicks: hold.js, throw
  // the alarm clock cannon: one walnut a second, and whoever gets it flies (hit: metres a second away and up)
  cannon: { bag: 1, extra: 1, fist: 1, mag: 1e9, every: 1, shot: 'nut', power: 1.8, spread: 0, loft: 0, flash: .85, back: 1.2, puff: 9, bang: [['boom', .85, 1.05], ['thump', .7, 1.1], ['ding', .35, 1.5]], after: [[.14, 'clack', .4, .8], [.5, 'clack', .5, 1.1]] },
  // the sewing machine: nine coat buttons a second, each a small thing; together a little more than half of the Gatling
  stitch: { bag: 1, extra: 1, fist: 1, mag: 1e9, every: .11, shot: 'button', power: .6, stream: 1, spread: 0, cone: [.008, .003, .026, .09], loft: 0, flash: .42, puff: 0, bang: [['pist', .42, 1.12], ['stitch', .3, 1.5]] },
  // act = his whole-body move for it (run = the one while he walks), from = where in it he starts, pace = how much quicker than it was recorded
  milk: { bag: 1, mag: 1e9, every: .1, shot: 'jug', power: 1, spread: 0, loft: 1, hand: 1, act: 'throw', run: 'throw_run', from: .12, pace: 1.3 },
  star: { bag: 1, hand: 1, mag: 1e9, every: .1, power: 2, spread: 0, loft: 0, act: 'throw', run: 'throw_run', from: .16, pace: 1.45 },
  // reach = metres from his middle, wide = to each side, deep = where it comes down before him
  // combo = one blow after the other as long as he goes on: from the right, from the left, the big one. next = seconds after a hit until the next may begin
  // one = fits in either hand, like the hand guns; whoever has one has a second one in his bag
  hook: { bag: 1, one: 1, mag: 1e9, every: .05, act: 'sweep', next: .16, combo: [{ act: 'sweep', from: .12, pace: 1.35, power: 2, reach: 2, wide: 1.1 }, { act: 'sweepL', from: .2, pace: 1.35, power: 2, reach: 2, wide: 1.1 }, { act: 'smash', from: .3, pace: 1.35, late: .06, power: 4, reach: 2.1, wide: .8, deep: 1.35 }] },
  bell: { bag: 1, one: 1, mag: 1e9, every: .1, act: 'sweep', next: .24, combo: [{ act: 'sweep', from: .1, pace: 1.1, power: 3, reach: 2, wide: 1.1 }, { act: 'sweepL', from: .18, pace: 1.1, power: 3, reach: 2, wide: 1.1 }, { act: 'smash', from: .22, pace: 1.2, late: .06, power: 5, reach: 2.1, wide: .85, deep: 1.35 }] },
  // THE BOXING GLOVES (gloves.js): both = a pair, one on each hand, always together. He does not shoot or swing them himself: his blows are his bare fists' (santa/fight.js), arm.js only runs the engines
  gloves: { extra: 1, both: 1, mag: 1e9, every: 1, act: 'fists' },
  // SNOWBALLS (snowballs.js): one in each hand, or one beside the cane or the bell, always his (they weigh nothing and are no weapon he carries), thrown and packed by that file
  snowball: { one: 1, snow: 1, mag: 1e9, every: 1, act: 'snow' },
  // extra: only from the backpack of god mode so far, nobody finds it or starts with it
  icicle: { bag: 1, extra: 1, mag: 1e9, every: .05, act: 'sweep', next: .18, combo: [{ act: 'sweep', from: .12, pace: 1.35, power: 2, reach: 2.2, wide: .9 }, { act: 'sweepL', from: .2, pace: 1.35, power: 2, reach: 2.2, wide: .9 }, { act: 'smash', from: .3, pace: 1.35, late: .06, power: 4, reach: 2.3, wide: .7, deep: 1.35 }] },
};
// what he throws with the round button (milk.js), and its picture
export const THROWN = { ball: 'ornament', milk: 'bottle', gold: 'bottle_gold' };
// what the backpack shows, in this order. A new weapon with a row in GUNS and a picture in ICON (assets/glass.js) is in it by itself
export const PACK = Object.keys(GUNS).filter(k => k !== 'milk');
