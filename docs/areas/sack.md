# THE SACK: what Santa pulls out of his bag

Folder `pieces/sack/`. Pictures `images/feedback/push/sack/`. Not checked on a phone.

## Pieces
| id | what | size | triangles (HIGH with ink / LOW) | draws | moves |
|---|---|---|---|---|---|
| `sack-present-turret` | a 0.5 m present that stands up as a wind-up gun wearing its lid as a hat | 1.15 m | 14.9k / 7.7k | 3 | THROW UNFOLD AIM FIRE FOLD BREAK |

## In the game (proposed numbers, nothing is wired up)
| thing | does | lasts | counter | recorded sounds we already have |
|---|---|---|---|---|
| Present turret | turns by itself, bursts of 5 at the nearest enemy; the key on its back unwinds as its time runs out, then it folds itself up | 20 s | 7 hits; it cannot shoot while folding; come from behind the hat | land `br_wood_1..4`, tear `br_woodfall_1` quiet, slides `mech_lever` + `pad_latch_1..2`, feet `ld_metal_1..2`, key `gat_spinup`, shots `gat_shot_1..4`, casings `gat_casing_1..3`, bell `pu_bell_1..3`, break `sw_break_metal_1..2` |

## How the folding works (`pieces/sack/shared/rig.js`)
- Every hinge and slide is a bone; the whole machine is ONE skinned mesh + one for ink + one for what glows, so 100+ moving parts cost 3 draws.
- Parts are BUILT IN THE FOLDED POSE at true size. Opening only turns and slides bones. No part of the machine is scaled; only loose bits (snow, scraps, casings, sparks), the muzzle flash and the broken gun's coil spring change size.
- `rig.fit` holds each part's folded bounds. Turret: everything is inside the box; the lid's hinge bar sits 5 mm up in the lid itself. This checks part against box, not part against part.
- `Score` = named numbers on a timeline; every move starts from where the last one stopped. `Spring` = everything that wobbles after.
- `sheet.webp`: 16 painted swatches in one 1024 texture, shared by all sack pieces (source `images/reference/sack/sheet_raw.webp`; 1 of my 4 pictures used).

## Choices
- The lid stays on as a hat and the ribbon ends curl up: it still reads as a present from far away.
- The green ribbon holds the torn wall halves together; the rising lid pulls it off, then the paper falls.
- Over the 6k hand-held budget: it is a machine that stands in the world, not a thing in the hand.

## Next
The sack; peppermint mine; four ornament bombs; snow globe; then wall, bridge, trampoline, decoy Santa, snow machine, the present that bites.
