# STYLE TEST: the porch picture, built again in the game (Dec 28)
**Beside each other: `images/feedback/push/style/porch.jpg`** (left the original, right the game). The game alone, large: `porch_game.jpg`.
Made with: `node tools/trailer/film.mjs style_porch still=.03 size=1536x1024` (`tools/trailer/shots/style_porch.mjs`, things in `tools/trailer/stylekit.js`). **Nothing of it is in the game.**

**What is real and what is a film trick.** Real: Walter's house, Nick and Walter as modelled (only their bones are moved), the shaders with their outlines, a car from the kit. Built for the picture: tube, fuse box, milk machine, rail, shovel, flat snowman with blower, pot, pickets, snow on the edges, neighbour's house, works, big glasses. Tricks: whatever stood in the way is cut out, the light is painted over in the shaders for this one picture, Walter's neck is 3.4 times as long and his head 1.22 times as large, Nick's head is 11 cm higher.
Nick holds the milk in the hand that is away from us, as in the original: that is his LEFT one.

## What still separates the two
1. **Pose.** Nick leans back, but his legs are too short and too close together for the weight to lie on one hip; in the original they are half of him. His face looks at Walter, not sideways at us. His arm hangs beside him, not behind. Walter is close; his back could be flatter.
2. **Shape.** The original draws Nick out of FEW large shapes: one sleeve, one wedge of a beard, one belt. Our beard and sleeve are many small tufts and folds. No belt with a snowflake; two bottles hang in front, not at the hip. Walter's chin and mouth are half as long as they should be: that is the new head.
3. **Line.** Original: thick and thin, folds are drawn lines. Ours: one even outline, folds are only painted soft in the texture.
4. **Shadow.** Original: skin and cloth have two tones with a hard edge, and the shadow stays readable. Ours are blotchy (painted folds under computed light), and Nick's brown apron nearly drowns. **There it fails the freeze frame test:** apron and trousers are too large in one colour.
5. **Detail and colour.** Original: snow is almost white, broken, with dark ground between, so everybody stands out from it. Ours is a wide green surface. Its house is calm and dark; ours is lit yellow and full of flaking paint, which competes with Walter.

## What could go into the whole game cheaply (guessed, not measured)
| | what | cost | who |
|---|---|---|---|
| 1 | **Poses with a lean** for standing still, talking, being shouted at. Did the most here | none per frame, some work per pose | SANTA, people |
| 2 | **One lamp per place**: near a tube or a door bright and cold, two metres on dark; bodies take their light from THAT lamp. Here one distance in the shader | next to nothing | whoever owns `look.js` |
| 3 | **Calmer house walls** behind people: less contrast in the paint flakes, darker | none | houses |
| 4 | **Whiter snow with dark ground showing through**, near lamps | none (texture) | street |
| 5 | **Nick's sheet painted in two tones** with drawn fold lines, lighter apron, instead of soft folds | none | Colin / SANTA |
| 6 | Things that tell something: fuse box, milk machine, flat snowman on its blower | a few thousand triangles per house | houses |
| not cheap | lines that swell and thin, longer legs, the wedge of a beard, Walter's chin | new models | Colin |

Not measured: triangles, speed, phone. One camera, one still: from another side the cut-away parts and the stretched neck would show.
