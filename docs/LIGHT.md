# LIGHT AND MATERIAL INDOORS (Colin, Dec 28)
**Colin:** "These interiors seem too homogenous. Too uniform between the colors and the composition and the contrast." "More dark, more lights to get mood, to be able to highlight things, to draw attention." "Difference in material surfaces." "Some of my favorite scenes are where the reflections are really popping: outside, the ground has these beautiful reflections, it looks so good with the lighting and the reflections in the dark." He LOVES the drawn style: it stays. This is taste from PBR, not a PBR look.
Yardstick as always: images/feedback/push/look/yardstick.jpg; indoors also the light in images/feedback/push/hats/storyboard.jpg.

**Rules**
1. DARK FIRST. A room starts at a third of today's brightness. Then lamps are placed; each has a reason, a pool on floor and wall, an edge. Between the pools it is really dark.
2. ONE place in the picture is brightest: what matters now. Second light half as strong, everything else falls away. Squint test: at thumbnail size one sees one shape, not a carpet.
3. WARM AGAINST COLD: lamp orange against window teal. Every room has its own key color (garage: work lamp and furnace; club: red and violet; diner: yellow).
4. MATERIALS DIFFER: wet concrete and varnish mirror the lamps (streaks as on the street), metal has a hard bright edge, glass a glint, wood and cloth stay dull, rubber swallows light. At least three kinds in every picture.
5. COLOR IN GROUPS: big surfaces calm and close to each other, the strong colors only where one is to look. Shelves full of small things go dark and lose contrast.
6. Depth in three layers: dark foreground, lit middle, back in haze or shadow.
7. Phones: no real lights per lamp. Pools and shadows painted or baked, reflections with the street's trick, one moving light at most. Limits stay (170,000 triangles, 200 draws, 150 MB). Self-lit figures must get darker outside the pools, or they look pasted in.
8. Lamps may act: swing, flicker, go on when he pulls a cord. In a cut scene light leads the eye from beat to beat.
**Order:** garage, club, diner, workshop, gun shop, houses.

## Built: the garage, the sample (Dec 28, shipped unverified; waiting for Colin's word before the other rooms)
Pictures: `images/feedback/push/light/garage.jpg` (before / after beside yardstick and storyboard), `garage_thumbs.png` (squint test), `garage_wide.jpg`.
- **The machinery is `assets/roomlook.js`, a room is a list** (`assets/garage/lamps.js` is the example): lamps, what mirrors in the floor, what is made of what, which shelves step back, which bulbs are out. Next room: write its list, call `roomlook` where it called `indoors`, call `L.step(on)` every step.
- Lamps here: bench (brightest), chair (half as strong), heater, lamp over the toy swallower, the glow in its hose, the cold of the street at the gate. The long tube is dead.
- Pools with an edge are painted into the room once (`cone` in `houses/roomlight.js`; the walls get small pieces only where an edge runs). The hard patches that also fall on people stand in the place of the street's six (`uLP` in `look.js`), so a pixel does no more than outside. One draw more: the floor's mirror (`wet.js`, `room: 1`), the strokes of the wet road without its slush.
- People, bag and smoke in the room are darker outside the patches (`inroom` in `look.js`; `figures` in the list says how much: 0 = as bright as on the street; the garage has .65, he has to be found at once on a phone in daylight).
- A scene can turn it all down (`DIM.k` in `lamps.js`) and bring two lamps of its own (`GARAGE.LOOK.lend(name, [x, y, z, reach, strength, colour])`, `null` = gone).
- Weight, sideways 844 x 390, 6 spots x 8 directions, no phone: at most 156,500 triangles and 149 draws. The green truck outside is no longer sent when the open gate does not show it, and is simple when it does (`afar.js`). After building in there: `node tools/garage_behind.mjs 900`.
- Not done: the lift and the workshop below still have their old light; seen from the drive the far picture of the room has painted light only.
