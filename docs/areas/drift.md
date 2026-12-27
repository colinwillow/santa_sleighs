# The snow drift test (`street.html?drift=1`, start box "Snow drift test")

One question: does the drift feel right? Colin's words and his controls: top of `docs/RACE.md`. No opponent, no time, no points.

- **Where what is** (`assets/drift/`): `numbers.js` every number; `ride.js` the car; `stick.js` the right thumb; `course.js` the road (a list of pieces: metres, degrees, half width, fall); `eye.js` camera; `land.js`, `snow.js`, `things.js` the look; `page.js` puts it together; `check.mjs` drives without a screen.
- **The drift is Cyanide's**, function for function (`src/12z_drive.js` drvArc, drvWhip, drvTk, drvAccK, drvSteer; `05mt_truck.js` TRK, TKB; the flick = cmFlick). In `numbers.js` CAR, ARC, WHIP, BOOST are his tuned numbers. New are only KICK (the push when it catches), EDGE (soft walls), THUMB's fine points, the size of the coupe.
- **Controls:** left stick up gas, down brake, sideways steer. Right stick: flick up boost (.9 s, a second flick adds one), hold down drift, sideways camera. Keys: WASD / arrows, Space held = drift, Shift = flick, J L = camera, Y or E = again. Controller: the same two sticks; also RT / LT, A held = drift, RB = flick, Y = again. At the bottom a round button = again.
- **A flick is never a drift:** after a flick the thumb's resting place becomes its new middle. **A slanted thumb holds it:** down past .45 starts it, after that only how far down counts, until it is back above .25.
- **The kick:** from .25 s on, strongest after 1.8 s: 1.5 to 8 m/s forward over .35 s; the round jets glow with it.
- The coupe, Santa in it, its jets: `assets/cars/drive/cabs.js`, `couperun.js`, untouched. Its button and its keys are off on this page only.
- **What clashes elsewhere:** in the town a tap on the rocket button hovers, holding it (or Q, Shift) boosts, the right thumb is only the camera and climbs or sinks while hovering; there is no drift. If Colin's scheme goes into the town, hovering needs another place.
- Check: `node assets/drift/check.mjs` (-v: every half second). Five drivers with late thumbs down the whole road without braking, straight into every wall, plow and tree, a donut, nine thumb tests (NO = broken).
