# THE CORNER: one stretch of street, built to match a picture
Colin, Dec 24: "I'd love to see the environment developed. Let's start to build it as photo close as we can to those ref images."

**The target:** `images/feedback/push/vision2/5_street.jpg`. Held next to it, a screenshot from the same camera should make you look twice. Mood and rules: `docs/VISION.md` (THE LOOK). Neighbours in style: `vision2/6_old_man.jpg`, `vision2/7_first_monster.jpg`, later `vision3/5_street_wakes.jpg`.

## Scope: the size of Cyanide's alley, nothing more
One porch house on the left with window, television, door, wreath, bulbs, pipes and boiler box; the grumpy inflatable snowman on its rope and cinder block; the garage house behind it; road with slush and reflections; the crooked power pole with transformers, cables and tube lamp; vending machine; red car and mustard car; one house on the right. About 40 m of street you can walk. Everything further away (more houses, poles, factory, clouds) is cheap scenery.

## How
- An own page, `street.html`, with the vendored three.js. **None of Cyanide's look, post effects, city or grid.** Later it moves into the game; keep pieces as modules in `pieces/corner/` so that is easy.
- Real geometry you can walk round. The picture is never pasted in as a backdrop. Sky and far factory may be painted.
- Look first, on ONE house corner and a patch of snow: flat cel tones with hard edges, ink lines that stay thin on a phone, teal shadow colour, the hard teal rim light, warm windows, paper grain. When that matches, build the rest with it.
- Surfaces may be painted with the picture tool (see `docs/vision/gen2.py`), without light or shadow baked in where our light should do it.
- Phone budget from the start: under 100 draws, under 150,000 triangles, under 60 MB of textures, one light with shadow at most. Reflections in the road are faked.
- Houses are built from walls, roof and parts, so they can break later. Not now.

## Steps, each pushed and shown
1. The style test: porch corner and snow bank, next to the same cut-out of the picture.
2. The full frame from the picture's camera, side by side, then the list of differences, then again. At least three rounds.
3. Walk around with one thumb on the phone, look with the other. No other controls, no text on screen.
4. Small life: snowfall, bulbs flickering, cables swinging, television flicker, factory smoke, snowman swaying.

Out of scope until Colin asks: Santa, enemies, guns, sounds, the rest of the neighbourhood.

## Where it stands (Dec 24)
- Page `street.html`, code `pieces/corner/`: `look.js` (cel tones, teal shadow, rim, ink, paper grain, wet road, sky; no post effects), `build.js` (everything still goes into a few meshes; ink lines are one instanced mesh), `porch.js`, `things.js` (snowman, cars, poles, houses, factory, the street behind you), `snow.js`, `life.js`.
- Painted surfaces: `plates.py` (picture tool) and `tiles.py` (repeating surfaces, drawn by code) make `art/`.
- `node pieces/corner/shot.mjs out.png [w h dpr] [x y z yaw pitch]` takes a picture, `side.py` puts it next to the target. Sheets: `images/feedback/push/corner/`.
- Measurements come from the picture: eye 0.75 m over the road, 1000 px of lens on 1536 x 1024, vanishing point at (945, 790). `x = 945 + 1000 X / d`, `y = 790 - 1000 (Y - 0.75) / d`.
- Budget seen in the headless browser: 21 draws and about 128,000 triangles from the start, street alone; the highest of 504 sampled views was about 146,500. What stops you: `pieces/corner/solids.js`; side walls: `pieces/corner/walls.js`; `?fps=1` shows frames a second. Never measured on a phone.
