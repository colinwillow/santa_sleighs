# Doors he runs through
Colin, Dec 27: doors swing both ways, no button. He runs, it resists a little, he puts his hip into it, it bursts open, nothing breaks, it swings back and forth and falls shut by itself.

- `assets/swingdoor.js`: the hinge. `swings(A, { part, act, bell, shakes, bang, locked, gag })` once in `ready(A)`. All numbers in `DOOR` (metres, seconds). The leaf measures itself (hinge side, width, height).
- `pieces/corner/santa/shoulder.js`: the lean. Hip first, right side ahead (the sack hangs on the left), additive on the walk, never the Mixamo "Shoulder" joints. Numbers in `HIP`.
- `assets/doortune.js`: three sliders (resistance, swing, damping): the door on the pause menu, or `?doors=1`. Kept on the phone as `santa.door.*`. What he likes becomes `FEEL`.
- The leaf waits for the sack and for the camera (`DOOR.lens`, `CAM.thru`), so it never shuts in the picture.
- `moves.js` asks every leaf (`S.leaves`) in each small step; a stop with `leaf` does not stop Santa or his sack.
- `A.act('open', true)` still works for monsters and scenes: it is thrown open and falls shut again. `A.state.open.k` is 0 only when it is shut.

| door | state |
|---|---|
| diner, front | done, shipped unverified |
| gun shop, front | done, shipped unverified. It stays open while the camera looks through it from the street |
| the North Pole (club), front | done, shipped unverified. A real blow still knocks it off its hinge (`assets/burst.js`) |
| garage of the houses (`houses/garage_whole`), side door | done, shipped unverified; that garage stands in no zone yet |
| Walter's front and back, Santa's own front door | to do: two leaves each, and the world is swapped at the threshold |
| gun shop, yard door | still on the hand button (its bolt) |
| locked doors | written (`locked`, `gag`), not used anywhere yet |
