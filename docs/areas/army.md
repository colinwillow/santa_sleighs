# THE TOY ARMY (`assets/army`), `street.html?army=1` (`&n=20 / 50 / 80`)
Colin, Dec 27: "50 or 100 of them and you're just mowing through them, like a literal battlefield." Plan and his words: last section of `docs/LOOP.md`. Built piece by piece, the next one only after a yes.

| piece | state |
|---|---|
| 1. rifleman and crowd | built, shipped unverified |
| 2. he fights | built, shipped unverified |
| 3. paratrooper | not begun |
| 4. tin tank | not begun |

## Piece 1
- **1 hit** (`docs/HITS.md`). Ten stiff parts (the spring sits hidden in the body) from the beginning, so he can fall into them: stand, two legs, body, head with hat, two arms, rifle, key.
- `man.js` his shape in three steps (538, 310, 94 triangles, 57 cm high) and his poses; `paint.js` his painted sheet, red with shako / teal with helmet; `crowd.js` drawing; `index.js` marching (`ARMY`).
- **All of them are at most six draws**: one per step, one outline for the near and one for the middle step, one for the spots on the ground. Poses lie in a small texture, eight a second, each stands still until the next. A man is eight numbers.
- The two hats are the same corners pulled into another form; the chips in the paint are made in the shader, different for each man.
- They come in step, halt 2.3 m before him with the first two rows aiming, close up from 3.4 m, turn round when he has got behind them, step aside for his boots. No sound, no harm, no hits yet.
- **Measured** upright 390 x 690, computer, no phone, 80 men, the same view with and without them:

| view | with | without | the army | script for the army |
|---|---|---|---|---|
| they come | 93,906 triangles, 95 draws | 82,018, 91 | 11,888, 4 | 0.1 ms |
| in front of him | 119,515, 97 | 90,795, 93 | 28,720, 4 | 0.1 ms |
| he walks through them | 93,201, 93 | 64,841, 88 | 28,360, 5 | 0.1 ms |

  With 150 men: at most 53,920 triangles and 6 draws for them, 126,741 in the whole picture. Four views on one stretch of the street, not a search for the worst one. No phone measured.
- Pictures: `images/feedback/push/army/`.

## Piece 2: he fights
- **Tables:** `ARMY` (troops, posts, corks, hanging) and `BLOW` (what one blow does) at the top of `index.js`; `LOOSE` in `loose.js` (pieces); `CROWD` in `pieces/corner/santa/camera.js` (camera higher and further back while many are near).
- **They come** in troops of 16 from the front, both sides and behind, and take a curved line round him, each troop its own part of the ring. Every third man looks for cover: cans, parked cars, little walls of snow (`things.js`). When a third are left, a new troop comes; the test page never ends.
- **Corks:** at most five men aiming or corks in the air together, 7 m/s, stopped by cars and cans, knocked away by a swing, harmless in a roll. Fourteen hits close together = one ordinary hit on Santa.
- **On him:** up to nine run for his feet, one may hold on to his boot and one to his braces. A swing, a jump, a roll or a slide throws them off.
- **One hit = apart.** A blow takes everybody it reaches and whoever stands right beside them; some fly in one piece and burst where they land; those behind fall like dominoes and get up again; further off they stop and step back. From five at once a short stop. All that breaks within .035 s is one crash. The shotgun cuts a lane where he looks (`S.crowd.shot`, called by `assets/weapons/buck.js`).
- **Pieces:** body and head of each man go into the bag and count at the machine; the small ones sink into the snow after 4.5 s. A man of whom nothing was taken puts himself together after about 13 s if Santa is not beside him.
- **Readable** (producer, Dec 28): the green ones are warm and light with a pale coat strap and trousers, lighter still further off, a light edge, an outline of at least one pixel to 18 m; the ring stands about a fifth closer.
- **One hit, one shape:** from three men at once one torn fan flies open in the way the whole row goes (`fan` in `things.js`, one draw), with snow; bodies fly higher and further, up to three of a row past the camera; the short stop grows with the number, .10 to .16 s. One or two men: the street's own star.
- **Counted on the computer** (upright 390 x 690, 80 men, no phone; every frame of two filmed fights after the first second): at most 164,453 triangles and 155 draws. In the garage beside the bag with 14 broken men up to 184,290 and 209, over the limit; the room without the army is 161,320 to 177,818 there, the army adds 5,800 to 9,300. No other views searched.
- Other files touched: `street.html` (place, cans, walls), `camera.js` (`CROWD`), `toyparts.js` (`f.bare`: no second set of toy pieces), `buck.js` (one call).
- Sounds: all from recordings already here and credited.
