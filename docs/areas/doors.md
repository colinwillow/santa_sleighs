# Doors he runs through
Colin, Dec 27: doors swing both ways, no button. He runs, it resists a little, he puts his hip into it, it bursts open, nothing breaks, it swings back and forth and falls shut by itself.

- `assets/swingdoor.js`: the hinge. `swings(A, { part, act, bell, shakes, bang, locked, gag })` once in `ready(A)`. All numbers in `DOOR` (metres, seconds). The leaf measures itself (hinge side, width, height).
- `pieces/corner/santa/shoulder.js`: the lean. Hip first, right side ahead (the sack hangs on the left), additive on the walk, never the Mixamo "Shoulder" joints. Numbers in `HIP`.
- `assets/doortune.js`: three sliders (resistance, swing, damping): the door on the pause menu, or `?doors=1`. Kept on the phone as `santa.door.*`. What he likes becomes `FEEL`.
- The leaf waits for the sack and for the camera (`DOOR.lens`, `CAM.thru`), so it never shuts in the picture.
- `moves.js` asks every leaf (`S.leaves`) in each small step; a stop with `leaf` does not stop Santa or his sack.
- `A.act('open', true)` still works for monsters and scenes: it is thrown open and falls shut again. `A.state.open.k` is 0 only when it is shut.
- Locked (`locked: () => true`): the lean, a dull thud, he bounces back half a step and grunts (voice B, `hit`), then `gag()`. Not again for 1.8 s: who keeps pushing just leans.
- `opens: f => {}`: f 0 = pushed gently, 1 = a full run. Walter wakes from .4 on.
- **A house and its rooms are two models:** `swings()` on both leaves, `inner.take(outer)` at the swap. `L.slam()`, `L.hold`, `L.off`. `stay: true` for a house that is taken off the stage.
- `assets/houses/melt.js`: at Walter's the old picture goes away in dots from the doorway outwards, .26 s, so the swap is no cut. Costs one extra drawn frame.
- Each swing through the frame is softer than the last (volume from the leaf's own speed).

| door | state |
|---|---|
| diner, front | done, shipped unverified |
| gun shop, front | done, shipped unverified. It stays open while the camera looks through it from the street |
| gun shop, yard | done, shipped unverified. No bolt, no button |
| toy shop (`houses/toyshop_whole`), front | done, shipped unverified. The button is gone, a bang still knocks it off its hinge |
| the North Pole (club), front | done, shipped unverified. A real blow still knocks it off its hinge (`assets/burst.js`) |
| Santa's own house, front | done, shipped unverified. Locked until the rooms are loaded |
| Walter's front and back | done, shipped unverified. A bang wakes him, a slow push doesn't. Locked for 150 s after he has thrown Santa out; the button is there only then (it knocks) |
| garage of the houses (`houses/garage_whole`), side door | done, shipped unverified; that garage stands in no zone yet |

## Dec 27, later: camera, sack, Walter at his door
- **Santa's own house** (`assets/home/inside.js`): the camera stays on the porch (`PORCH`) and looks after him through the doorway until he is 2.5 m in (2.2 s at most), then follows. Meanwhile the house's own back wall is sunk below the world (`REAR`, the room is deeper than the house) and the whole room is furnished (`furnish`).
- `assets/pack.js` draws a house as ONE mesh: `setDrawRange` / `instanceCount` on a part's mesh does nothing there. Write into the numbers and set `needsUpdate`, or hide the part.
- **Sack**: dragged through the diner, yard, Walter's and Santa's own door it comes along. Out of Walter's back door he used to stop and swing it onto his back; now it slides out behind him.
- **Bang and stay outside**: Walter gets up, pulls the door open INWARDS, shakes his fist, slams, lock 150 s.
- A door resists once per passage (`eased`), not again while he is still in the frame.

## Dec 27, evening: hat, camera
- **Hat** (`pieces/corner/santa/hatbelt.js`): off in the North Pole, the gun shop and the toy shop, ON in the diner. In the town he always has the cane in his right hand, so before today it never came off there at all: now the left hand does it, mirrored, and the hat hangs at his left hip. Both hands full (cane and bag): it stays on.
- **Camera out of a door**: measured at 60 pictures a second at club, gun shop (front, yard), toy shop, Walter, diner, also with a quick turn on the spot: at most 0.26 m per picture, always behind him.
- **Bag** dragged slowly in and out of toy shop, diner, gun shop and North Pole: comes along, never more than 1.2 m behind him.

**Out of a door (Dec 27, camera.js `left5`):** the house he has just come out of does not push the lens in while he walks straight away from its door (first 7.5 m). The lens follows at full length and settles once (4.9 m running, 4.5 m standing). Before, it went in to 1.9 m at the diner and stayed at 2.8 m for good at the toy shop.
