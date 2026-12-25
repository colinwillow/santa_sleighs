# STREET: things that react, the sounds of the fight, the round (stopped Dec 25, 06:00 UTC)

Nothing here was tried on a phone, and nobody has listened to the new sounds yet: checked by pictures, numbers and a program only.

**Done, on main**
- `assets/react.js`: `S.shove(pos, radius, dir, force, kind)`, one call for everything that pushes (how: top of the file; weights: table SORT). Light things fly, dumpsters slide, bang their lids and open on a blow, parked cars shift and blink, poles bend, wires snap and spark. Seen in the main street with the big snowman, called by a program in `street.html?lot=1` (cars, carts and street lamps gave way).
- Who calls it: the big snowman (`assets/monsters/hunt.js`), blows and the slide tackle (`pieces/corner/santa/fight.js`).
- Sounds: real shots for the Gatling, launchers, blasts, hits by material, punches (`assets/weapons/ears.js`, `shots.js`, `assets/monsters/sound.js`), all CC0 out of Cyanide, credited; loudness in `assets/levels.js`, measured in `docs/areas/sound.md`.
- `node tools/round.mjs`: walks through every entry (`docs/areas/round.md`).

**Open**
- Shots, baubles and driven cars do not call `S.shove` yet (`assets/weapons/shots.js`, `assets/cars/`).
- The car alarm only blinks: no recorded CC0 horn found. A file goes into SOUNDS in `react.js` as `rx_alarm`.
- Not looked at: things giving way in `?town=1`, and wires between poles that were placed by hand.
- `?lot=1`: 13 files in `pieces/corner/place/light/one/` were missing in the last round (list in `round.md`); it runs without them, the phone works those shapes out itself.
- `?town=1&night=1` together does not start (error in `assets/monsters/night.js`, step). No link leads there.
- The crossing and the snow shoveler stand in the main street only, not in the town (`assets/street/machines.js`, LIST).
- Silent for want of a recording: music box of the ice cream van, the camper's record, the notes of the globe.
