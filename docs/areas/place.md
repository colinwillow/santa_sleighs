# PLACING: arranging the town with a thumb
`street.html?place=1` = in the real street; `street.html?place=1&empty=1` = free ground, about an alley, for new areas. All in `pieces/corner/place/`, loaded only then.

**With the fingers:** the shelf below: small pictures = sets, big ones = things; a tap stands one on the ground. One finger on a thing drags it (big ones are tapped first), one finger on the ground moves the view. Two fingers on the picked thing turn it (it catches at every 45 degrees), two fingers elsewhere turn and zoom the view. Buttons for the picked thing: turn, smaller, bigger, other variant, copy, delete. Above: layouts, share, weight, undo, Santa (walk through it) and back.
**Weight** = the heaviest view from any spot in the place, triangles against 170,000 with Santa and draws against 200 (that second number is a guess until a phone says otherwise; `LIMIT` in `index.js`).

**Layouts** save themselves on the phone (`santa.place`). Share copies a link that holds everything: `...#layout=1~name~e~street.bench,120,-340,90,100~...` (x and z in centimetres, turn in degrees, size in percent).
**For workers:** `layouts/<name>.json`, opened with `?place=1&empty=1&layout=<name>`: `["street/bench", x, z, degrees, percent]`. From a link to a file: `node pieces/corner/place/text.mjs '<link>' name`; back: `node pieces/corner/place/text.mjs name`. `layout.js` reads and writes all three forms without three.js.
**New asset made?** `node pieces/corner/place/thumbs.mjs <set>` draws its shelf picture. Without it the phone draws one itself. Ids that share their first word are variants of each other (`ALONE` in `index.js` lists the exceptions); `<id>_far` never shows on the shelf.
