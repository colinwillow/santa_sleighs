// ALL HIS MOVES FROM THE START (Colin, Dec 25: "maybe you shouldn't have attacks yet but maybe we'll turn those off later ... I'd love to see how that all works"): blows, weapon button, throws and the bag in the opening walk and in the plain street.
// THE SWITCH: FREE.on below. false = as it was: the opening gives him his weapons with its first fight, the plain street none. ?free=0 / ?free=1 for one visit.
const q = new URLSearchParams(location.search), has = (...k) => k.some(x => q.has(x));
export const FREE = { on: true };
if (q.has('free')) FREE.on = q.get('free') !== '0';
// a street to walk about in, with nothing of its own that hands him weapons or takes them away (a place, a drive, a flight, a fight of its own)
const walks = !has('shot', 'title', 'opening', 'who', 'place', 'town', 'lot', 'layout', 'garage', 'inside', 'fly', 'drive', 'toyshop', 'deliver', 'touch', 'army') && q.get('spot') !== 'sleigh';
// plain: nobody there to fight and no story either: he gets his bag on his back and some gnomes further along
const plain = walks && !has('arm', 'hunt', 'horde', 'night', 'try', 'chimney', 'kitchen', 'clockin', 'machines', 'float', 'gingerbread');
export const wants = { get arm() { return FREE.on && walks && !has('arm', 'horde', 'night'); }, get bag() { return FREE.on && plain && !has('sack'); }, get foes() { return FREE.on && plain && !has('workshop', 'guns'); } };
// THE BAG THAT LIES THERE. far: metres away from it, then coming back counts; back: seconds beside it then, wait: seconds he stands beside one he has just lost or let go to shoot; calm: seconds without a shot or a blow before he takes it; foe: metres; touch: this near he has it when he comes back
export const BAG = { fill: .5, wait: 1.2, back: .05, far: 1.7, foe: 5, calm: .7, touch: 1.4, /* seconds */ ahead: .22 };
// further away than `real` metres and asleep, the simple gnome stands there (monsters/gnome_far, some 10,000 triangles less each)
const real = 13, GNOMES = { street: [[-1.5, -23, .5], [1.6, -27, -.5], [-1.3, -32, .3]], /* the walk of the start comes up the street: they stand along the kerb he does not look at */ start: [[2.1, -5.2, -.9], [2.2, -1, -1], [-2.7, 1.5, .8]], opening: [[1.5, -25.5, -.5], [-1.5, -28.5, .5], [1.3, -32, -.4]] };
// his weapons, every one of them his, his hands empty until he takes one
export async function weapons(S, r, cam, H, x = 'arm=hook') { const { arm } = await import('../../../assets/weapons/arm.js'), { GUNS } = await import('../../../assets/weapons/list.js'), A = await arm(S, r, cam, H, new URLSearchParams(x)); for (const k in GUNS) if (!GUNS[k].extra) A.own.add(k); await A.pick('fist'); return A; }
// gnomes to hit. from: they stay garden gnomes until he has come this far down the street
// from may be a question too: () => now?
export async function gnomes(S, r, cam, H, where = q.has('start') ? 'start' : 'street', from = q.has('start') ? () => !!window.FIRST?.done : null) { const { hunt } = await import('../../../assets/monsters/hunt.js'), L = []; for (const s of GNOMES[where]) L.push(await hunt(S, r, cam, H, q, { id: 'gnome', spots: [s], hold: from !== null, once: from !== null, unlit: s !== GNOMES[where].at(-1) })); let on = from === null; const { make } = await import('../../../assets/kit.js'), FAR = await Promise.all(L.map(async h => { const F = await make('monsters/gnome_far'); F.root.traverse(m => { m.userData.noShadow = true; }); S.scene.add(F.root); return F.root; })), swap = () => L.forEach((h, i) => { const R = h.A.root, f = h.foe.alive && h.A.beast.state === 'asleep' && Math.hypot(H.P.pos.x - R.position.x, H.P.pos.z - R.position.z) > real, T = FAR[i]; if (T.visible !== f || f === R.visible) { T.visible = f; R.visible = !f; } if (f) { T.position.copy(R.position); T.quaternion.copy(R.quaternion); T.scale.copy(R.scale); } }); swap();
  return { all: L, step(dt) { if (!on && (typeof from === 'function' ? from() : H.P.pos.z < from)) { on = true; for (const h of L) { h.foe.thing = false; S.foes.push(h.foe); } } for (const h of L) dt = h.step(dt); swap(); return dt; },
    gone() { for (const h of L) h.gone(); for (const F of FAR) S.scene.remove(F); L.length = 0; } }; }
// HE PICKS IT UP AGAIN, ALWAYS, WITHOUT A BUTTON (Colin, Dec 27: "when you leave the building and then you drop your bag, he doesn't ever pick it back up"; "does he auto put one away if you walk up to the bag"): any bag of his that lies there, however it got there, put down with its button too. He walks past it and has it by the neck (dragged; running, it goes onto his shoulder), the right hand keeps its gun, the left one's hangs at his belt meanwhile (assets/weapons).
// Put down on purpose it stays down until he has been away from it (BAG.far). Lost, or let go to shoot, standing beside it for a moment is enough. Never while he shoots or strikes; with somebody awake near only when his left hand has nothing to fight with, else it would go to and fro
// all: () => every bag counts as lost, also the one he let go of himself (the end of the opening) or that toppled in the lift; stay: () => only coming back to it counts, not standing there; may: () => false = not now
export function pickup(S, H, o = {}) {
  const { P, I } = H; let was = null, t = 0, rest = 0, lost = false, away = false, quiet = 9;
  const near = () => (S.foes || []).some(f => f.alive && !f.thing && f.pos.y > -50 && Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < BAG.foe), left = () => { const X = window.ARM; return !!X && !X.put && !!(X.hands.l || X.off || X.G?.K?.both || X.id === 'snowball'); };
  return { get lost() { return lost; }, step(dt) {
    const K = S.sack, F = H.F; if (!K || !F) return; const busy = F.busy || F.sore || P.slideT > 0 || P.rollT > 0 || !!P.evade; quiet = busy || I.up || window.ARM?.firing ? 0 : quiet + dt;
    if (K.state !== was) { if (K.state === 'down' && was !== null) { t = 0; lost = false; away = false; } was = K.state; }
    if (K.state !== 'down' || K.shown === false) return; t += dt; if (t < .5 && (quiet < .5 || o.all?.())) lost = true;
    const at = K.at, d = Math.hypot(at.x - P.pos.x, at.z - P.pos.z); if (d > BAG.far) away = true; if (!lost && !away) return;
    /* the left pistol goes onto his hip first: he starts with that on the way there, so that the hand is empty when he comes by */ const to = d > .1 ? ((at.x - P.pos.x) * P.vel.x + (at.z - P.pos.z) * P.vel.z) / d : 0, soon = window.ARM?.hands?.l === 'pistol' && to > .5 ? Math.min(1.7, to * BAG.ahead) : 0;
    const free = quiet > (away && !window.ARM?.gun ? 0 : BAG.calm) && P.grounded && !I.down && !S.calm && !S.down && !window.MILK?.throwing && !(o.may && !o.may()) && (!near() || away && !left()); rest = free ? rest + dt : 0;
    if (rest > (away ? BAG.back : o.stay?.() ? 1e9 : BAG.wait) && (away ? d < BAG.touch + soon && Math.abs(at.y - P.pos.y) < 1.6 : K.near) && K.take()) { rest = 0; lost = false; } } };
}
