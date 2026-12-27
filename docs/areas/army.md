# THE TOY ARMY (`assets/army`), `street.html?army=1` (`&n=20 / 50 / 80`)
Colin, Dec 27: "50 or 100 of them and you're just mowing through them, like a literal battlefield." Plan and his words: last section of `docs/LOOP.md`. Built piece by piece, the next one only after a yes.

| piece | state |
|---|---|
| 1. rifleman and crowd | built, shipped unverified |
| 2. he fights | not begun |
| 3. paratrooper | not begun |
| 4. tin tank | not begun |

## Piece 1
- **1 hit** (`docs/HITS.md`). Nine stiff parts from the beginning, so he can fall into them: stand, two legs, body, head with hat, two arms, rifle, key.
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
