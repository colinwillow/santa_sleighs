# MONSTERS (`assets/monsters`, `assets/hit.js`): where it stands, Dec 25
- **Hits**: every blow and shot is `foe.hit(power, at, dir, { kind, force, up, stun, big })` or `strike()` (`assets/hit.js`). How enemies answer: `hitfeel.js` (tables FEEL, SIZE, LOOSE).
- **Santa bitten**: `bite.js`, paper teeth at the picture's edge. Small ones: short, own side only, at most one a second. Big ones: long, longer still when he is nearly done. `S.bite` = place, direction, force for his body.
- **Waves**: `horde.js` (tables HORDE, WAVES, SMALL, BIG, POOL). `street.html?horde=1` in the street, `?lot=1` in the parking lot (`&horde=0` without). In the lot they begin when he takes a weapon or has gone 12 m, and come from behind cars or out of view, 7 to 15 m away.
- **Drops**: `drops.js`, every sixth beaten one two bottles of the good milk, every eighth a cookie.
- **Open**: the snowman in the lot, and pushing things there with `S.shove` (`weigh()` in `hunt.js` calls it; the street session tried it in the street only). Wave 6 in the lot not reached in a test. Number, pace and distances not tried by hand; nothing of this on a phone or by ear.
- **Open**: slowest single step in the lot about 40 to 55 ms on the server; cause not looked for.
- **Parked**: the carolers (`?night=1&carolers=1`, `carolers.js`, `carolfight.js`). By script both ends are reached (all three beaten; nobody hits them and they give up). Wanted: a longer empty second under the hats, Santa not in front of them, the tall one's horn and record in view, simpler models while awake. No entry on the start page.
- Sheets: `images/feedback/push/assets/built/hits_1.jpg`, `hits_2.jpg`, `lot_waves_1.jpg` (hits_2 shows the small bite before it was made shorter).
