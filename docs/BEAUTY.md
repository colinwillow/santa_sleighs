# THE BEAUTY LIST: where the pictures fall short of the yardstick (Dec 28)
Measured against `docs/YARDSTICK.md`. **The ten worst beside it: `images/feedback/push/beauty/ten_worst.jpg`.** **Repaired so far: 2 (`far_row.jpg`) and 7 (`dark_panes.jpg`, same folder), shipped unverified. 1 and 4: STREET.**

**How:** about 37 stops from the start page, mostly three stills each, upright (390 x 844), from the game's own camera, on a computer (not a phone). Sorted by eye: how much it hurts x how often one meets it.
**Plain %** = a help only: the share of hand-sized patches below the sky with practically one tone. Yardstick **0**, Main Street 0 to 3. A blotchy picture can score 0 and still be wrong (10), a dark corner scores high because it is dark (8).

**The short version: the houses, the people and the cars are mostly fine. What falls short is what lies BETWEEN them: snow, yards, edges, the far row.** Points 1 to 4 are shared parts, so a repair shows in nearly every place at once.

## The list
| # | what | seen in | plain % | where it is made | large | medium | small |
|---|---|---|---|---|---|---|---|
| 1 | **Snow fields with nothing on them** (DONE Dec 28, unverified, `field.js`) | nearly everywhere outside the road: toy shop, beside Main Street, back street, yards, behind Home Street, the lot, tree lot, church front | 15 to 36 | `pieces/corner/place/empty.js` (net 'snow'), paint in `pieces/corner/look.js`, high banks `place/rim.js` | second tone in big calm shapes: drifts, hollows, a shadow side | tracks (boots, sled, tyres), ridges the plough left, wind lines to the vanishing point | twigs, grass tips, dirt near the road, in groups. Ready to use: `decals.js` sheet 'prints' |
| 2 (done) | **The far row: black boxes with one orange square** | the end of almost every view, also grey by day | - | `pieces/corner/place/horizon.js` | good outline; needs a lit and a shaded wall, a snow roof with an edge, haze towards the foot so it does not stand cut off on the bank | crossbar and glow in the window, two or three different house shapes | none, it is far |
| 3 (done) | **Drive-in yard** | drive-in, all three stills | 19 to 39 | `assets/diner/drivein.js`, part 'ground' | grey sheet with one flat dark polygon: needs worn lanes, wet and dry, a snow edge | tyre tracks into the bays, painted lines, slabs | specks are scattered evenly: gather them as oil under the cars |
| 4 | **Ground pictures that do not meet** (DONE Dec 28, unverified; the yard behind Home Street not looked at) | parking lot, crossings of Main Street and back street, before the church; a straight line across the road close to the camera (Main Street, by day); a yard behind Home Street | - | road squares in `place/empty.js` ('lot', 'lotx', 'cross', 'tee'), paint `look.js` | strokes run sideways and then, after a hard line, lengthwise | a mixed piece where two directions meet: swept snow, tyre arcs | - |
| 5 (done) | **Far trees shown close up** | tree lot, behind the trailer (one stands right in front of them) | 17 | `assets/yard/edge.js` 'treeline', 'treeline_b' | flat dark cut-outs: need 2 tones and snow on the boughs, or one row of real trees (`yard/pine_far`) before them | boughs, trunk | snow lumps at the foot |
| 6 (done) | **Diner seen from the pavement** | Main Street, diner, every time one goes in or passes | 4 | `assets/diner/shell.js` `guests()` and the pane behind the door (`G.quad`, one brown) | guests are flat brown cut-outs from one metre away: light side, coat, hat | something behind the door pane: lamp, counter, crossbar; seams in the red skirt | rust sits like pepper on steel: gather at seams and drips |
| 7 (done) | **Delivery street: windows are black holes** | delivery, all unlit houses | 0 to 2 | `assets/houses/deliver.js` (panes asleep), houses in `pieces/corner/street.js` | dark pane needs a second tone (curtain, reflected snow) | **crossbar and frame are missing** | frost in the corners |
| 8 | **Workshop, away from the middle** | under the walks, at the pit, at the tower | 24 to 38 | `assets/workshop/shell.js`, `tower.js` (still only an outline) | wall, floor and block in the same dark tone: one pool of light, one lighter floor | pipes, a sign, a hung tool, patches of other brick | the brick is evenly fine: calm areas, soot at the top; rust on the tower is pepper |
| 9 | **Back country on foot** | wherever one gets out | 12 to 33 | `assets/road/view.js`, `kinds.js` | field and rock band in equal blotches: large drift shapes | sled and hoof tracks, fence line, grass through the snow; edge of the road is one black line | - |
| 10 | **Test road** | test road only | 0 to 3 | `assets/road/land.js` | hill like camouflage, factory = plain boxes | strokes that follow the slope; the factory picture the town has | - |
| 11 | **Toy shop front in town** | Main Street | 1 | `houses/toyshop_whole` (`assets/houses/toyshop.js`) | upstairs window is one blue rectangle, the moon sign two flat discs | crossbar, curtain, grain on the sign | chipped paint |
| 12 | **View out of the diner** | inside, turned to the street | 27 to 30 | `assets/diner/night.js` | houses as black boxes, ground one tone up to the wall | road, tracks, snow edge, windows with crossbars | - |
| 13 | **Yard pine** | yards, next to the player | 15 | `assets/yard/pine.js` | good shape, but large flat polygons | needle strokes along each bough | snow crumbs |
| 14 | **Church** | back street | 8 to 9 | `houses/hall` (`assets/houses/hall.js`) | clock is a cream disc with two lines | numbers, rim, plain panes above the door | soot, icicles; steps have no snow on them |
| 15 | **Road in deep shadow** | Home Street behind a car | 23 | `look.js`, road | strokes vanish in the dark: let the light snow streaks shine through | - | - |
| 16 | **Machines corner** | machines | 5 | `assets/street/machines.js`, the step and the snow wedge | concrete step and wedge with hard polygon edges | joints in the block | pepper again |
| 17 | **Side of the ice cream truck** | from near, the side without the hatch | 3 to 8 | `cars/icecream` | large grey panel | seam, handle, faded picture of a cone | rust at the lower edge |
| 18 | **Ceilings at home** | Walter's, the kitchen | 0 to 2 | `assets/houses/walter/`, `kitchenroom.js` | third of the picture, one color with even specks | boards, a stain round the lamp | gather the specks |

## A yard, ready to use
`assets/diner/yard.js` lays a coarse net of points that each say how wet, how full of slush and how oily it is there; `yard()` in `pieces/corner/look.js` paints it with the road's torn strokes (no picture, no extra draw). Good for any forecourt that is still one grey sheet.

Correction to 6: my first still of the diner was taken before the near building had loaded, so it showed the far version. The flat guests and the rust were real, the orange door pane was not.

## Already good, leave alone
The road of Main Street, back street and the hill; North Pole Club inside and out; gun shop inside and out; Santa's garage inside; the clock-in machine; diner inside at the counter; Walter's room and porch; Home Street; the first street; the slope; drift road (only its big hills are a little plain); all seven cars from near, except point 17.

**A dark window, ready to use:** `pl: 'win', asleep: 1` on the street's sheet (`Build.add`), or `win(B, a, b, y0, y1, 0)`: frame, cross and curtain stay, the glass goes dark with the snow lying in it. For a dark room behind real glass: aK.x = 120 (`look.js`, glint). 100 = lit again.

## Best order to repair
1. **Snow (1) together with the joints (4)**: one lane, because both are `empty.js` and `look.js`. Biggest gain by far.
2. **Far row (2)**: one file, seen everywhere, can come from one painted strip.
3. **Everywhere a window: no bare panes (6, 7, 11, 12)**: small changes in four files.
4. **Pepper (3, 6, 8, 16, 18)**: gather specks at seams, corners and under things.
5. The single places: drive-in, tree lot, workshop, back country.

## Not covered
- On purpose, others are at it: the titan's town (CARS), the exploding house (WEAPONS), the duck yard (HOME).
- Three stills are a sample. Rooftops, moving cars in town, the way down from the garage, the neighbor scene and the toy army were not filmed here.
- The machines corner, the workshop tower and the delivery houses: file named from reading, not proven by changing it. Phone speed was not looked at.

**Dec 29, the black rectangle in Home Street** (`images/feedback/push/beauty/home_street_lane.jpg`, before and after). Two things: (1) a fault: the net of the snow had no lines along the road's edge in a row without a parking lot, so one flat slope lay over half the asphalt with a ruler-straight edge (`place/empty.js`, `both`); every road that runs the same way in a town with a lot is right now. (2) The lane the plough has cleared was plain black: `BARE` in `look.js` now draws scraped asphalt, thin packed remains the way the blade went, torn snow from both kerbs. The same shows under the loose snow once he has ploughed it.
