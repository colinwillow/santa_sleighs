// EVERY WEAPON HE CAN HOLD, one list: arm.js plays with it, the wheel (wheel.js) shows it. How each is held: hold.js.
// mag = how much is in it, every = seconds between two shots, load = how fast he reloads, rest = pause before that
// Rhythm, magazines and cones are Cyanide's (09_combat.js GUNS and GACC, 09h_reload.js AR): the Gatling is its heavy machine gun, bauble and wreath its rocket launcher, the crossbow its rifle, the tape its pistol.
// Our single-shot ones have no magazine to empty, so their reload is Cyanide's time per shot, taken over a whole magazine
// (power 1 = a stream: the monsters count it in seconds of steady fire, assets/monsters/hunt.js, so its rate changes nothing about how much they take)
// cone = [half angle at rest, more with every shot, at most, back per second] in radians; slow = how fast he still walks while he fires; back = the shot pushes him, metres a second
// fire = [metres of its muzzle fire, how thick] (fx/muzzle.js): pistol small, shotgun short and thick, Gatling long; flash = the old, small one, for what has no fire of its own. knock = what a shot does to him (buck.js)
// two = needs both hands: with the bag in his left hand that one falls (Colin, Dec 29: "he should be able to hold the bag and shoot, maybe just a one-handed shot ... Maybe there's just certain things that make him drop the bag"). Everything else he shoots with one arm meanwhile: more kick, a little slower and wider (arm.js, ONE; hold.js, one)
export const GUNS = {
  // THE SHOTGUN (shotgun.js, buck.js), the gun all others are measured by. Cyanide's: 8 pellets of .7 at 1.1 shots a second, all of it to 4 m, a fifth from 15 m on, cone .085, kick 1.3. Here two quick ones and then the break: over a whole magazine the same rhythm. power = one pellet, near = [so far all of it, from here on only `least` of it], buck = that file shoots it
  shotgun: { mag: 2, every: .42, shot: 'candy', power: 1, buck: 1, pellets: 8, near: [4, 15], least: .2, cone: [.085, 0, .085, 1], slow: .8, load: 1.15, rest: .16, back: 2.6, loft: 0, barrel: ['barrels'], fire: [1.75, 1.5, 1.15] },
  // fills = what is heard while it is filled: [where in it, what, how loud, how much it shakes him]; full = from there on the magazine is the new one
  // THE AUTOMATIC RIFLE (rifle.js, buck.js round). Cyanide's rifle_auto: a shot every .085 s, first one where he aims, then it opens (GACC base .012, bloom .003, at most .04, back .15 a second), magazine 30. lead = buck.js fires it bullet by bullet, heard = its sound
  rifle: { extra: 1, mag: 30, every: .09, auto: 1, power: 1, lead: 1, heard: 'ar_shot', cone: [.009, .0028, .036, .15], slow: .85, load: 1.7, rest: .14, loft: 0, fire: [1.25, .9, 1.44], full: .5, fills: [[.08, 'ar_out', .7], [.53, 'ar_in', .8, 1], [.7, 'ar_back', .7], [.8, 'ar_go', .8, 1.3]] },
  // THE BELT GUN (belt.js): Cyanide's mg, slower and heavier: he hardly walks while it runs, it opens wide, and the barrel gets hot: heat = [with every round, away per second], from hot on it opens `loose` times as wide. shake = how much more of everything than the rifle, down = its cases fall out below
  belt: { two: 1, extra: 1, mag: 100, every: .08, auto: 1, power: 1.25, lead: 1, heard: 'mb_shot', tail: 'mb_tail', cone: [.016, .0022, .046, .11], slow: .5, load: 2.4, rest: .2, loft: 0, fire: [1.75, 1, 1.64], full: .42, shake: 1.8, shove: .045, down: 1, heat: [.028, .16], loose: 1.4, fills: [[.05, 'mb_lid', .7], [.2, 'mb_chain', .6], [.42, 'mb_chain', .8], [.54, 'mb_chain', .5], [.72, 'mb_shut', .9, 1.4], [.8, 'mb_back', .8], [.9, 'mb_go', .95, 1.6]] },
  // THE CANDY GATLING (Colin, Dec 28): one roar (fx/roar.js, GUNS.candy) with its motor up and down, a flame as long as he is wide, and it shoves him
  gatling: { two: 1, mag: 50, every: .055, spin: .2, shot: 'candy', power: 1, spread: 0, cone: [.0077, .0014, .021, .07], slow: .7, load: 2.2, loft: 0, barrel: ['spin', 1], fire: [2, 1.25, 1.55], knock: .5, shove: .045, fills: [[.12, 'mb_lid', .7], [.36, 'mb_chain', .6], [.6, 'mb_shut', .9, 1.3], [.72, 'mb_back', .7]] },
  // THE SNOW CANNON (snowblower.js, blizzard.js: all its numbers are there). tool 4 = that file shoots it, up and down
  snowblower: { two: 1, mag: 110, every: .1, tool: 4, storm: 1, slow: .5 },
  bauble: { mag: 1, every: .3, shot: 'ball', power: 2, spread: 0, loft: 1, barrel: ['tube', 1], fire: [1.35, 1.35, 1.25], knock: .9, shove: .55, load: 1.05, rest: .12, back: 1.5, bang: [['launch', 1.1, 1.1], ['mb_shot', .8, .8], ['sg_low', 1, 1.05]], after: [[.1, 'mb_back', .5, 1.15]], fills: [[.1, 'mb_lid', .7], [.45, 'mb_chain', .55], [.72, 'mb_shut', .8, 1.1]] },
  wreath: { mag: 1, every: .3, shot: 'wreath', power: 2, spread: 0, loft: 1, fire: [1.55, 1.35, 1.14], knock: 1, shove: .65, load: .85, rest: .12, back: 1.5, bang: [['launch', 1.1, .9], ['mb_shot', .85, .7], ['sg_low', 1.15, .92]], after: [[.12, 'mb_back', .55, .9]], fills: [[.1, 'mb_back', .6], [.45, 'sg_in', .7], [.75, 'mb_shut', .85, 1.2]] },
  crossbow: { mag: 1, every: .3, shot: 'ice', power: 4, spread: 0, loft: 1, load: .5, rest: .1, bang: [['limbs', .75, .62], ['string', .8, .7], ['snap', .45, .75], ['thump', .8, 1.05]], knock: .45, fills: [[.07, 'ratchet', .7], [.3, 'sg_cock', .6, .5], [.38, 'broke', .5], [.72, 'clack', .5, .4]] },
  toaster: { mag: 1e9, every: .1, tool: 3 },
  grapple: { mag: 1e9, every: .45, tool: 1 },
  sack: { two: 1, mag: 1e9, every: .1, tool: 2 },
  tape: { mag: 12, every: .15, shot: 'tape', power: .5, spread: .006, loft: 1, load: 1.1, rest: .1 },
  // HAND GUNS (fist): one in his fist, a second one goes into the left hand (arm.js, pair). They never run empty. bang = what is heard, after = [seconds later, what], puff = how much smoke, stream = counted like the Gatling, in seconds of steady fire. How the arm kicks: hold.js, throw
  // the alarm clock cannon: one walnut a second, and whoever gets it flies (hit: metres a second away and up)
  cannon: { extra: 1, fist: 1, mag: 1e9, every: 1, shot: 'nut', power: 1.8, spread: 0, loft: 0, fire: [1.35, 1.45, 0.7], knock: .8, back: 1.2, puff: 9, bang: [['mb_shot', 1, .78], ['boom', .85, 1.05], ['sg_low', .8, 1.1]], after: [[.22, 'ding', .16, 1.5], [.14, 'clack', .4, .8], [.5, 'clack', .5, 1.1]] },
  // THE FAT PISTOLS (pistol.js, the left one is its twin): Cyanide's pistol, .15 s, made slow and heavy. pairs = whoever has one has both; the left one hangs at his belt while that hand has the bag. Each has its own ten rounds and is filled by itself: down to his belt with it, the new one is stuck there
  pistol: { extra: 1, fist: 1, pairs: 1, lead: 1, mag: 10, every: .24, power: .8, stream: 1, spread: 0, cone: [.006, .009, .034, .16], loft: 0, fire: [1, 1.05, 0.6], load: 1.2, rest: .12, heard: 'fp_shot', tail: 'fp_tail', hush: .3, shake: 4, full: .55, fills: [[.07, 'fp_out', .7], [.57, 'fp_in', .8, .8], [.72, 'fp_go', .8, .8]] },
  // the sewing machine: nine coat buttons a second, each a small thing; together a little more than half of the Gatling
  stitch: { extra: 1, fist: 1, mag: 1e9, every: .11, shot: 'button', power: .6, stream: 1, spread: 0, cone: [.008, .003, .026, .09], loft: 0, flash: .42, puff: 0, bang: [['pist', .42, 1.12], ['stitch', .3, 1.5]] },
  // act = his whole-body move for it (run = the one while he walks), from = where in it he starts, pace = how much quicker than it was recorded
  milk: { mag: 1e9, every: .1, shot: 'jug', power: 1, spread: 0, loft: 1, hand: 1, act: 'throw', run: 'throw_run', from: .12, pace: 1.3 },
  star: { hand: 1, mag: 1e9, every: .1, power: 2, spread: 0, loft: 0, act: 'throw', run: 'throw_run', from: .16, pace: 1.45 },
  // reach = metres from his middle, wide = to each side, deep = where it comes down before him
  // combo = one blow after the other as long as he goes on: from the right, from the left, the big one. next = seconds after a hit until the next may begin
  // one = fits in either hand, like the hand guns; whoever has one has a second one in his bag
  hook: { one: 1, mag: 1e9, every: .05, act: 'sweep', next: .16, combo: [{ act: 'sweep', from: .12, pace: 1.35, power: 2, reach: 2, wide: 1.1 }, { act: 'sweepL', from: .2, pace: 1.35, power: 2, reach: 2, wide: 1.1 }, { act: 'smash', from: .3, pace: 1.35, late: .06, power: 4, reach: 2.1, wide: .8, deep: 1.35 }] },
  bell: { one: 1, mag: 1e9, every: .1, act: 'sweep', next: .24, combo: [{ act: 'sweep', from: .1, pace: 1.1, power: 3, reach: 2, wide: 1.1 }, { act: 'sweepL', from: .18, pace: 1.1, power: 3, reach: 2, wide: 1.1 }, { act: 'smash', from: .22, pace: 1.2, late: .06, power: 5, reach: 2.1, wide: .85, deep: 1.35 }] },
  // THE BOXING GLOVES (gloves.js): both = a pair, one on each hand, always together. He does not shoot or swing them himself: his blows are his bare fists' (santa/fight.js), arm.js only runs the engines
  gloves: { extra: 1, both: 1, mag: 1e9, every: 1, act: 'fists' },
  // SNOWBALLS (snowballs.js): one in each hand, or one beside the cane or the bell, always his (they weigh nothing and are no weapon he carries), thrown and packed by that file
  snowball: { one: 1, snow: 1, mag: 1e9, every: 1, act: 'snow' },
  // extra: only in god mode so far, nobody finds it or starts with it
  // TIMBER (timber.js; the blows: santa/fight.js, 'timber'): the baseball bat and the four-by-four. In the wheel of god mode so far, like the spear
  bat: { one: 1, extra: 1, mag: 1e9, every: .1, act: 'sweep', next: .2, combo: [{ act: 'sweep', from: .12, pace: 1.25, power: 2, reach: 2, wide: 1.1 }, { act: 'sweepL', from: .2, pace: 1.25, power: 2, reach: 2, wide: 1.1 }, { act: 'smash', from: .26, pace: 1.25, late: .06, power: 4, reach: 2.1, wide: .85, deep: 1.35 }] },
  lumber: { one: 1, extra: 1, mag: 1e9, every: .1, act: 'sweep', next: .24, combo: [{ act: 'sweep', from: .1, pace: 1.1, power: 2.5, reach: 2.1, wide: 1.1 }, { act: 'sweepL', from: .18, pace: 1.1, power: 2.5, reach: 2.1, wide: 1.1 }, { act: 'smash', from: .22, pace: 1.2, late: .06, power: 5, reach: 2.2, wide: .85, deep: 1.35 }] },
  icicle: { extra: 1, mag: 1e9, every: .05, act: 'sweep', next: .18, combo: [{ act: 'sweep', from: .12, pace: 1.35, power: 2, reach: 2.2, wide: .9 }, { act: 'sweepL', from: .2, pace: 1.35, power: 2, reach: 2.2, wide: .9 }, { act: 'smash', from: .3, pace: 1.35, late: .06, power: 4, reach: 2.3, wide: .7, deep: 1.35 }] },
};
// what he throws with the round button (milk.js), and its picture
export const THROWN = { ball: 'ornament', milk: 'bottle', gold: 'bottle_gold' };
// what the wheel shows, in this order. A new weapon with a row in GUNS and a picture in ICON (assets/glass.js) is in it by itself
export const PACK = Object.keys(GUNS).filter(k => k !== 'milk');
