# SANTA IN THE CORNER
Colin, Dec 24, after walking the street on his phone: "it runs smooth, put Santa in it".

**Goal:** `street.html`, Santa seen from behind, left thumb moves him, right thumb turns the camera, and he looks as if he had been drawn in the same picture. References: `images/feedback/push/vision2/6_old_man.jpg` and `7_first_monster.jpg` (how he stands in this street), `vision2/4_choose.jpg` (his tones).

## What comes over from the game, and what doesn't
- YES: his body and clips (`models/characters/`, the no-coat Santa; read `docs/areas/stocky.md`, HANDOVER, for which file and which stance are live), the movement FEEL with its tuned numbers (speeds, acceleration, turning, blends between clips, jump, slide, camera distance and lag: `src/07_player.js`, `src/10_update.js`, `src/06_audio_input.js`). Take the numbers that are live by default, not old ones behind a switch.
- NO: Cyanide's renderer, post effects, HUD, world, enemies, loader. Never load `src/` as a whole. Write small clean modules in `pieces/corner/santa/`.
- Colin's model files are never edited; ours are copies.

## Look
Hard two-tone cel shading with the street's own light and teal shadow, thin ink lines that move with him, the teal rim light, no glow, no smooth shading. His painted texture is busier than the street: calm it (fewer tones) until he fits. He must stay readable against snow, road and dark walls. He casts a shadow and gets lit by window and lamp as he passes.

## Steps, each pushed and shown
1. He stands in the street in the right look, breathing. Clip: the calm one the game uses now; NEVER Mixamo's Neutral_Idle. Empty, relaxed hands. Sheet: front, back, side, next to the snowman, next to `6_old_man.jpg`.
2. He walks and runs with the thumb, feet do not slide, stops and turns well; camera behind him, never inside a wall or in his back. His hat's bobble swings.
3. Jump, slide and dodge with the game's gestures. Footprints in the snow and small snow kicks.
4. Solid things: cars, snowman, poles, houses, steps up to the porch. The street's worker supplies the boxes.

Budget for him: 15,000 triangles near, 3 draws with outline and shadow, 10 MB of textures; the whole view stays under 170,000 triangles. His speed must not depend on the frame rate (test 15, 30, 60).

Out of scope: weapons, enemies, sleigh, sounds, text on screen. Colin will get a new Santa model later (`images/feedback/push/characters/1_santa.jpg`); make swapping the model easy.
