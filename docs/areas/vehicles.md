# VEHICLES: sleighs with personality (`pieces/vehicles/`)

Frame as in `models/sleigh/SLEIGH.md`: nose +z, his left +x, runners on y 0. One rigid skin per vehicle (1 draw + 1 ink), one flame mesh, one debris mesh.

| Piece | Size | Triangles with ink, HIGH | Draws | Moves |
|---|---|---|---|---|
| vehicle-warsleigh | 5.4 m, 1.9 wide (3.9 with wings out) | 12k | 4 to 5 | IDLE, FLY, BANK, BOOST, CLIMB AND DIVE, LAND, DROP, TAIL GUN, STAND UP, HURT, BREAK |

## Shared: `_lib/craft.js`
`Spring` (a joint with overshoot), `Tub` (hull from stations, with straps and rails that follow it), `bar`, `plate`, `gift`, `Fire` (painted rocket flames, no glow blend, one draw for all), `Loose` (a bone comes off, flies, bounces, lies there; `back()` puts it on again), `anchors`. Material and builder: `pieces/hill/_nature.js`.

## How the game drives one
```js
const s = await make({ quality }); s.drive({ thr, turn, climb, boost, air });   // each frame, only what changed. thr, turn, climb -1..1 (turn + = right), boost 0..1, air 0 | 1
s.root.position / rotation.y                                                    // the game's: where it is
s.craft                                                                         // the piece's own: hover height (1.5 m), bob, bank, pitch, landing squat. Set your ride height on root
s.anchors.seat_santa ...                                                        // Object3Ds that move with their part
s.drop(), s.shoot(seconds), s.aimTail(yaw, pitch), s.stand(1), s.board('L')     // bay, tail gun, bench up, step down on one side
s.hit(point, dir, power), s.wreck(), s.reset(air), s.state.hp                   // boosters 8 hp each, sack 10, body 26
s.onEvent = e => {}   // takeoff, descend, land, boost, bay, drop { at }, shot { from, dir }, hurt { part, power, hp }, lost { part }, break, crash
```
Anchor names are the old sleigh's: `seat_santa seat_elf sack_rider reins_L reins_R peg_L peg_R mount_L mount_R drop hitch_L hitch_R hitch_C deck centre booster_L booster_R flame_L flame_R sack`, plus `gunner tail_muzzle runner_L runner_R`. Positions differ a little from the old model (the seat is 18 cm higher, so his head clears the cargo from behind): read them, do not copy numbers. Its flames are its own: hide the game's.

## Santa's war sleigh
The prow is a ram: on BOOST it lowers its horns. **Take-off** (1.1 s): the engines swing out and point down, it squats and lifts, the painted side panels fold down into wings with a second leaf sliding out, the skids fold back under the belly on their struts, the engines turn level. Landing is the same backwards, and the skids and leaf springs take the weight. On the ground a side panel is the boarding step (`board`).
Bench up (STAND UP) = a clear floor to stand and fight on. Two doors in the belly drop a present, the next one slides in. The gunner's seat turns; the barrels need half a second to spin up.
Losing a booster makes it hang on that side with the arm smoking; it still flies.

## Choices
- Stubby wings are for looks and for banking (they flex), not physics.
- The seated Santa in the sheet is posed by a test script; the game's own IK does it for real.

## Sounds needed (recorded CC0, not added)
Engine idle and roar, hinge clunks (wings, skids), spring creak on landing, harness bells, bay doors, gun spin-up and shots, wood break.

## Not checked
A phone; in the game (05q_sleigh.js still loads its own model); LOW quality by eye; an elf in the gunner's seat; the game's reins IK on the moving `reins_L / R`.

## Next
The coal cutter, the mechanical reindeer, then elf snow scooter, two-person bobsled (runs on hill-sledrun), snowplough with teeth.
