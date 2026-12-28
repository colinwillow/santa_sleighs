# A house blows up

Colin, Dec 28: "a beautiful giant ... the house blows, the pieces of it, the fire and explosion, multi step demolition, and he's just walking away unfazed." The picture: `images/feedback/push/trailer2/5_walk_away.jpg`.

- Try it: `street.html?boomhouse=1` (tap = it goes, another tap afterwards = it stands again). `&t=windows:.2,boom:2` = another table of seconds, `&at=x,z,degrees` = another plot.
- **`assets/houses/blast.js`**: `const B = await blast(S, cam, A, { snd, him })` for a house `A` that already stands there. `B.go('windows' | 'porch' | 'chimney' | 'roof' | 'boom')` = one stage by itself, `B.window(i)` = one window, `B.play({ windows: .3, porch: 1.75, ... })` = by a table of seconds, `B.step(dt)`, `B.back()`, `B.shake` = metres for whoever holds the camera.
- **`assets/houses/shards.js`** cuts a finished house from the kit into pieces, once, beforehand. Another house needs only a plan (`PLANS` in blast.js): boxes for windows, porch, chimney, roof, and the walls with a number of pieces each. So far: `houses/lights`.
- His shadow falls away from the fire: `BLAZE` in `pieces/corner/day.js`.
- Film: `node tools/trailer/film.mjs house_boom`.
- Still to come: bulbs that pop, flickering strings, bathtub, sofa and strings of lights past the lens, stump and crater, something small that comes down late.
