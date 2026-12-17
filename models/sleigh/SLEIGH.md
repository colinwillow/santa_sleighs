# The sleigh -- lane D (`models/sleigh/sleigh.glb`)

His Tripo sleigh (`v1/models/sleighs/sleigh_01.glb`, 133 parts, one texture; never edited), made game-ready for the new flight (lane E
builds it on Cyanide's jet bike, jax `src/05q_jet.js`). Rebuild: `bash tools/rig_sleigh.sh [length_m]` (`tools/rig_sleigh.py` +
`tools/rig_sleigh_check.py`). Pictures: `images/feedback/sleigh_views.jpg` (his texture, Santa and the red elf beside it for scale),
`images/feedback/sleigh_nodes.jpg` (each node a flat colour, every empty a dot, the deck box in green).

## Frame + size
- **The jet's local frame**: +Z = nose, +X = its LEFT, +Y = up. The model already faced that way (no turn applied).
- **Origin** = the middle of its footprint, the runners' undersides on y = 0, so it parks on the ground as it is. (The jet's origin is its
  hull centre; that point is the empty `centre`, 1.41 m up.)
- **5.25 m nose to tail, 3.68 m wide across the boosters, 2.83 m tall to the top of the sack.** v1 showed it at 6 m beside a 2.0 m Santa;
  our Santa is 1.75 m in his file, so 6 x 1.75 / 2. Cabin floor 0.81 m up, the bench 1.26 m (0.45 above the floor: a chair for him).
  One number changes it all: `bash tools/rig_sleigh.sh 4.6` etc.
- 7,641 tris, one material (WebP q88), Draco, **631 KB**, **6 draws** (body, 2 boosters, sack, 2 runners).

## Nodes
```
sleigh                      root (extras.sleigh: sizes + the frame)
  body                      ONE merged mesh: hull, seat, dash, lanterns, rails, trim (79 of his parts)
  booster_L / booster_R     PIVOTS (empties) at each rocket's centre: swivel / spring them like the jet's pods (rotate about X to aim
                            the nozzle; the jet's armL/gimL/podL roles)
    booster_L_mesh          the rocket + its fins (5 parts each)
    flame_L / flame_R       at the nozzle mouth; the flame points out along -Z (as v1 and the jet's pods)
  sack                      the present sack + parcels on the back (30 parts): sway it, or shoot it open
  runner_L / runner_R       each runner + its struts (7 parts each)
```
Empties (all children of `sleigh`; positions in metres, three.js axes x, y, z):

| empty | where | for |
|---|---|---|
| `seat_santa` | -0.40, 1.26, 0.26 | Santa's hips on the bench (right half) |
| `seat_elf` | 0.40, 1.26, 0.26 | the elf co-pilot beside him (left half) |
| `sack_rider` | 0.0, 2.72, -1.18 | v1's sidekick riding on top of the sack |
| `reins_L` / `reins_R` | +-0.16, 1.61, 0.81 | hands on the reins (the jet's gripL / gripR) |
| `peg_L` / `peg_R` | +-0.37, 0.85, 0.71 | feet on the footwell floor (the jet's pegL / pegR) |
| `mount_L` / `mount_R` | +-1.44, 0, 0.26 | get-on points on the ground beside the bench |
| `drop` | 0, 0.30, -0.26 | bombs / presents leave here, under the body |
| `hitch_L` / `hitch_R` / `hitch_C` | +-0.70, 0.35, 2.63 / 0, 0.45, 2.73 | the reindeer team's traces, at the runner curls / the nose |
| `deck` | centre 0, 0.81, 0.42; scale = half sizes 0.79 x 0.05 x 0.74 | the standing area: the cabin floor from the dash to the sack, rails inside |
| `centre` | 0, 1.41, 0 | the hull's middle (the jet's origin) |

## What breaks (v1 `src/sleighmodel.js`, kept)
Every mesh keeps his 133 parts apart: **part id = floor(TEXCOORD_1.x)** on each vertex, and each node's `extras.parts` (a JSON string) lists its
ids as `{ id, name, kind, hp, c: centre, r: radius }` (sleigh frame, metres). So the game can do v1's trick: at load, sort each mesh's triangles
by part id into ranges; a part that dies has its range collapsed out of the index and flies off as its own debris mesh.
- `kind`: `hull` (hp null = never breaks: his part 0), `body`, `sack`, `runner_L/R`, `booster_L/R`, `booster_L_body` / `booster_R_body`.
- hp as v1: booster body 10, a big part (> 200 tris or > 1/4 of the length) 5, the rest 2. v1: losing a booster body = the whole rocket goes,
  its flame dies, the sleigh barrel-rolls and flies lopsided after.

## Reindeer
**There is no reindeer model** in v1 (`v1/models` has the Santas, elves, snowman, sleigh, guns; v1 drew its buff reindeer from primitives on
ropes, `v1/src/rope.js`). Colin may make one. The sleigh carries `hitch_L` / `hitch_R` / `hitch_C` for a team to attach to later.
