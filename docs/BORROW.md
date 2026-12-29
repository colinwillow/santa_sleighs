# THINGS WE COULD BORROW (free code Colin finds; a record, nothing here is ordered)

## wobble FX by dxu (@wobsobby), found by Colin on Reddit, Dec 29 2026
https://github.com/dxu/wobble-fx (seen at commit d5b1d662). Code MIT: free to use, also in a game that is sold, as long as the copyright line and licence text go along ("Copyright (c) 2026 dxu"). Some labs hold models, textures or formulas by others: read that lab's README first. Three.js, plain JavaScript and GLSL, no build step, like ours.
- **Snow** (demo https://dxu.github.io/wobble-fx/snow/): deep powder that keeps tracks. Its README says: made all in code, no texture files; has a phone setting (`?quality=phone`); needs WebGL 2 with float render targets; **no phone has been timed yet**.
- **Stylized water** (demo https://dxu.github.io/wobble-fx/stylized-water/): one shader, nine looks, among them cel-shaded, woodblock print, ice, lava, synthwave.
- **Realistic water** (demo https://dxu.github.io/wobble-fx/realistic-water/): a forest pond.

**For Santa (producer's view, from reading, not tried):** not as a whole. The look is realistic, ours is drawn; and it is a whole scene for one ball, while our street is at its limit on phones. Worth taking one at a time:
1. `snow/docs/snow/tracks.mjs`: whatever presses the snow leaves a trench with a raised rim, steep edges slump, wind and new snow fill it again. For the bag being dragged, boots, tyres, sled, snowboard and reindeer, with our flat drawn shading on top. First place to try: the snowboard run or the back country, not the town.
2. Snow falling off a tree when something hits it.
3. The ice and cel-shaded looks of the water, for a frozen pond (docs/DUCKS.md).
Rule: only after the town runs well on Colin's phone, and measured before it stays.
