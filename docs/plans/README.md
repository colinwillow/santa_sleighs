# TOWN PLAN: how streets are drawn here

Colin, Dec 24 2026, about the first town (the braid): "very weird looking", "no organization", "the curves aren't round", "abstract".
His reference for the QUALITY of a layout (not to be copied): `images/feedback/push/layout/colin_reference_track.jpg`.

1. Draw on paper first, build second. The drawing is approved before any 3D.
2. One grid of blocks, 48 m apart. Streets run ON the grid lines.
3. A street is only straight lines and true quarter circles, tangent where they meet. No splines, no noise, no seed bending the line.
4. Few radii: 20 m, 24 m, 43 m on streets; 67 to 77 m on the sled run. One street width (10 m), one side street width (7 m).
5. One bold line above it all: the sled run, 12 m wide, 8 m up, straight diagonal and wide sweeps. It crosses OVER the streets.
6. Hairpins and U-turns make the districts. A district is a group of neighbouring blocks with its own colour.
7. A place is one block (36 m square) with its door on a street. Never on a block that a round corner cuts.
8. Height is steps and even ramps along straight streets, never lumps under them.

`python3 docs/plans/draw.py` writes plan.svg and checks crossings, walking time and the gap between every place and the road. `plan.py` holds the numbers.
Plan A is a first drawing and is waiting for Colin's word: `images/feedback/push/layout/plan_a.png`.
