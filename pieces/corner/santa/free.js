// ALL HIS MOVES FROM THE START (Colin, Dec 25: "maybe you shouldn't have attacks yet but maybe we'll turn those off later ... I'd love to see how that all works"): blows, weapon button, throws and the bag in the opening walk and in the plain street.
// THE SWITCH: FREE.on below. false = as it was: the opening gives him his weapons with its first fight, the plain street none. ?free=0 / ?free=1 for one visit.
const q = new URLSearchParams(location.search), has = (...k) => k.some(x => q.has(x));
export const FREE = { on: true };
if (q.has('free')) FREE.on = q.get('free') !== '0';
// a street to walk about in, with nothing of its own that hands him weapons or takes them away (a place, a drive, a flight, a fight of its own)
const walks = !has('shot', 'title', 'opening', 'who', 'place', 'town', 'lot', 'layout', 'garage', 'inside', 'fly', 'drive', 'toyshop', 'deliver', 'touch') && q.get('spot') !== 'sleigh';
// plain: nobody there to fight and no story either: he gets his bag on his back and some gnomes further along
const plain = walks && !has('arm', 'hunt', 'horde', 'night', 'try', 'chimney', 'kitchen', 'clockin', 'machines', 'float', 'gingerbread');
export const wants = { get arm() { return FREE.on && walks && !has('arm', 'horde', 'night'); }, get bag() { return FREE.on && plain && !has('sack'); }, get foes() { return FREE.on && plain; } };
export const BAG = { fill: .5, wait: 1.2, back: .1, far: 2.6, foe: 5 };
// further away than `real` metres and asleep, the simple gnome stands there (monsters/gnome_far, some 10,000 triangles less each)
const real = 13, GNOMES = { street: [[-1.5, -23, .5], [1.6, -27, -.5], [-1.3, -32, .3]], opening: [[1.5, -25.5, -.5], [-1.5, -28.5, .5], [1.3, -32, -.4]] };
// his weapons, every one of them his, his hands empty until he takes one
export async function weapons(S, r, cam, H, x = 'arm=hook') { const { arm } = await import('../../../assets/weapons/arm.js'), { GUNS } = await import('../../../assets/weapons/list.js'), A = await arm(S, r, cam, H, new URLSearchParams(x)); for (const k in GUNS) if (!GUNS[k].extra) A.own.add(k); await A.pick('fist'); return A; }
// gnomes to hit. from: they stay garden gnomes until he has come this far down the street
export async function gnomes(S, r, cam, H, where = 'street', from = null) { const { hunt } = await import('../../../assets/monsters/hunt.js'), L = []; for (const s of GNOMES[where]) L.push(await hunt(S, r, cam, H, q, { id: 'gnome', spots: [s], hold: from !== null, once: from !== null, unlit: s !== GNOMES[where].at(-1) })); let on = from === null; const { make } = await import('../../../assets/kit.js'), FAR = await Promise.all(L.map(async h => { const F = await make('monsters/gnome_far'); S.scene.add(F.root); return F.root; })), swap = () => L.forEach((h, i) => { const R = h.A.root, f = h.foe.alive && h.A.beast.state === 'asleep' && Math.hypot(H.P.pos.x - R.position.x, H.P.pos.z - R.position.z) > real, T = FAR[i]; if (T.visible !== f || f === R.visible) { T.visible = f; R.visible = !f; } if (f) { T.position.copy(R.position); T.quaternion.copy(R.quaternion); T.scale.copy(R.scale); } }); swap();
  return { all: L, step(dt) { if (!on && H.P.pos.z < from) { on = true; for (const h of L) { h.foe.thing = false; S.foes.push(h.foe); } } for (const h of L) dt = h.step(dt); swap(); return dt; },
    gone() { for (const h of L) h.gone(); for (const F of FAR) S.scene.remove(F); L.length = 0; } }; }
// foe: with somebody awake so near he does not pick it up while he only stands there; walking over it always does
// the bag he lost with a blow, a slam or a launch lies where it fell; he comes back to it, or stands still beside it for a moment, and swings it up again. Put down on purpose (its button) it stays down
export function pickup(S, H, o = {}) { const { P, I } = H; let was = null, t = 0, rest = 0, lost = false, away = false; const near = () => (S.foes || []).some(f => f.alive && !f.thing && f.pos.y > -50 && Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z) < BAG.foe);
  return { get lost() { return lost; }, step(dt) { const K = S.sack, F = H.F; if (!K || !F) return; const busy = F.busy || F.sore || P.slideT > 0 || P.rollT > 0 || !!P.evade; if (K.state !== was) { if (K.state === 'down' && was !== null) { t = 0; lost = false; away = false; } was = K.state; } if (K.state !== 'down') return; t += dt; if (t < .5 && busy) lost = true; if (!lost) return;
    const at = K.at; if (Math.hypot(at.x - P.pos.x, at.z - P.pos.z) > BAG.far) away = true; const free = !busy && P.grounded && !I.up && !I.down && !S.calm && !S.down && !window.ARM?.firing && !window.MILK?.throwing && !(o.may && !o.may()) && (away || !near()); rest = free ? rest + dt : 0; if (rest > (away ? BAG.back : o.stay?.() ? 1e9 : BAG.wait) && K.near && K.swing()) { rest = 0; lost = false; } } }; }
