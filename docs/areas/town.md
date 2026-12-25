# THE JOINED TOWN
`street.html?town=2` (start page: Home street). He wakes in his chair, the gate goes up, he walks out into the street; Walter lives next door. No loading, no wall one cannot see. `&at=street` = he already stands in his drive, dressed, the gate open.
Colin, Dec 25: "ideally I'd love to make this game open world and have each of the zones kind of just be dead, but you can go to them, it's just nothing is happening" and "a lot of these little sandboxes just have an invisible wall at the end, I feel like we should just develop the surrounding scene a little bit more".

## Zones
Every place is ONE zone, about as big as an alley, in a file of its own in `pieces/town/` (`z_<name>.js`): what stands there, who lives there, what can happen, which zones it is joined to.

| state | when | what |
|---|---|---|
| awake | he is in it | everything runs |
| dozing | joined to the one he is in | seen, in its simple form, nothing thinks |
| asleep | anything else | nothing of it is there, at most its outline on the horizon |

`zones.js` holds the switch and nothing else. A zone is `{ id, box: { x0, x1, z0, z1, next: [ids] }, awake(), doze(), sleep(), step(dt), always(dt, P) }`, everything but id and box may be left out.
- awake / doze / sleep may take as long as they like (give back a promise). One zone changes at a time, at most one a frame.
- Boxes may overlap: then both are awake, which is how one goes over into the other without a step. He has to be 1.4 m outside before a zone lets go of him.
- `step` runs only while it is awake. `always` runs in every state and must cost next to nothing (show this, hide that).
- `most: 1` = this zone is never more than dozing (what lies behind an end).

What stands on the street by itself (houses, cars, poles from `place/town.js`) asks `S.dull(x, z)`: only in an awake zone does anything there become real.

| zone | file | awake | dozing |
|---|---|---|---|
| garage | `z_garage.js`, outside `front.js` | HOME's room (`assets/garage`) as it is | its machines stand still; through the gate one sees a still picture of the room made of real triangles (`peek.js`: only what can be seen from out there, one for near, one for far), made anew each time he walks out |
| street | `index.js`, `plough.js` | the street, the plough at the kerb (hand button: get in), the wires at the west end | what can be seen through his gate, nothing else |
| walter | `z_walter.js`, house `assets/houses/walter/` (the houses worker's) | the whole house, its rooms, Walter; while he is inside nothing of the street runs (`TOWN2.in`) | `walter_far`, also from inside the garage |
| west, east | `plan.js` | never | the street goes on behind the ends |

All measurements are in `plan.js`.

## Ends
Where the built part stops there is a reason one can see (`ends.js`): west a fallen telephone pole on the bank, its wires still spit; east what the plough pushed together, with a barrier and a lamp. The bank goes right across, from the last bank behind the houses on one side to the one on the other; along the top of those runs a snow fence. On foot, jumping and with the plough he stops where he sees why. Behind it stands the street, dozing. To open an end: `TOWN2.E.remove('east')`, or leave its name out of `ends(S, [...])`, and give the zone behind it a file.

## Adding a place
1. Its square(s) in `layouts/home.json`, its box and `next` in `plan.js`; `KEEP` for ground the street must not fill by itself, `CUTS` for cleared snow or a floor of its own, `GAPS` for the way through the kerb bank.
2. A file `z_<name>.js` that gives back a zone, and its name in the list in `index.js`.
3. A light form of it for dozing. It has to look the same from where it is first seen.
4. Numbers again: every view under 170,000 triangles and about 200 draws, ten times there and back without anything growing.

## In which order I would join the rest
1. **The parking lot** (east end): it is a whole square already, flat and light, and the weapons are there.
2. **The diner** next to it: one building with an inside, the same way as Walter's house.
3. **More houses to go into** along the street, once Walter's rooms have shown what they cost.
4. **The toy shop** (west end): the heaviest inside, so after the others. The fallen pole is cleared for it.
5. **The sleigh over the town** last: from up there many zones are in sight at once, and all need a good dozing form first.

## Numbers (Dec 25, a computer without a graphics card, no phone)
- 27 spots, 8 directions each = 216 views, landscape 844 x 390: at most 161,947 triangles, 195 draws (195 only from deep in the garage with the gate open; outside at most 124). None over the limit. Portrait 390 x 844, before Walter's rooms were joined: at most 154,194 and 162.
- Ten times garage, street, Walter's, the east end and back: draws, triangles, geometries (372, 373), textures (83) stay the same. Five times in and out of Walter's front door: the same.
- On foot with jumping: 12 places at the ends and behind the houses, he stops at the bank or the snow fence. The plough: stops at the west bank; the east one not driven at.
- Not tested: a phone, the sounds by ear, the dressing in the garage played through by hand up to the gate (it was skipped to the open gate), Walter waking up and chasing him out onto this street.
- Sheet: `images/feedback/push/town/home_1.jpg`. Tuning: `S.trail`, `S.spare` in `index.js` (how far behind him the budget is reckoned from, what is kept free of it).
