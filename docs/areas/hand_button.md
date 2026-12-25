# The hand button: what still starts by itself, and who moves it over (owner of the button: YARD, `assets/use.js`)

**Where it stands (Dec 25, the big push is over, YARD has stopped; nothing here has been on a phone):**
- Done: the hand button (`assets/use.js`), the sticks button (`assets/sticks.js`), everything in the table below except the garage; placed things in the street and the toy shop's music box (hold it, he winds on).
- Done: house doors with a room behind them fly open by a real blow and hang crooked on one hinge (`assets/burst.js`: toy shop, hallway house). A fist only does it on pages where the weapons are loaded (`?arm=`, the lot, the fights).
- Done: at the diner counter each thing has its own light edge, the milk comes first. Behind his back the edge is hard to see: the weakest part.
- Test: `node tools/hands.mjs` tries every registered thing once with a real touch, the list is `docs/areas/hands.md`, with what its entries mean.
- Not tried: the whole chain of delivering a present, taking hats off again, the inventor's trailer and the old man's house (doors belong to `deliver.js`), how much time the button costs on a phone, side by side with Cyanide.
- Open: garage (HOME); an error seen in two test runs, `nozzle` in `assets/clockin/move.js:18`, when he is moved about quickly; the address `?layout=tree_lot` without `&fight=1` does not load (the start page uses the one with it).
- Parked: the laundromat (nothing built, no plan drawn), the last finish of the parade float.

Rule (docs/PLAY.md): press and hold, the ring fills, then it happens. Automatic stays only: the sack. Dumpsters and doors also open by a hit.
What only *notices* him stays as it is: heads that turn, lamps that wake, dogs, bells, eyes that duck, flaps that open when he comes near, chairs that spring when he bumps into them, plates he steps on.
A short tap on the button goes to the next thing in reach.

| what | file | who | done |
|---|---|---|---|
| crank of the parade float, of the snowman machine | assets/yard/float.js, snowmaker.js | YARD | yes |
| newspapers, letters, notices; everything to wear | assets/read/reader.js, assets/wear/on.js | YARD | yes |
| the chimneys of the street: he stands on them, in only by the button | assets/weapons/cork.js | YARD for WEAPONS | yes |
| bins, mailbox, phone booth, vending machine, clothes box; a real blow opens them too | assets/weapons/search.js | YARD for WEAPONS | yes |
| cars in and out (out only when it hardly rolls), sleigh in; landing keeps its own glass button | assets/cars/drive, assets/cars/fly | YARD for CARS | yes |
| seats, counter, jukebox, order box, the machine | assets/diner/sit.js (`seats`) | YARD for DINER | yes |
| the mailman's letter | pieces/corner/mailman/index.js | HOME | yes |
| things in rooms of houses | assets/houses/touch.js | YARD for HOUSES | yes |
| anything in ?try= | assets/try.js | YARD | yes |
| chimneys and dark doors with a present, the old man's room, the inventor's kitchen | assets/houses | HOUSES | yes |
| placed things: gate, telescope, organ, gift from the drain | `pokes()` in assets/use.js, called in pieces/corner/place/index.js | YARD for PLACING | yes |
| the house one can go into: chimney, front door, fireplace | assets/home/inside.js | HOME | yes |
| living room, tree, cookies, milk, fridge, opening | assets/home | HOME | yes |
| garage (the punch card; the levers stay a tap) | assets/clockin | HOME | yes |

Not moved on purpose: the belly throw in assets/monsters/hunt.js (a blow; it goes out with the melee stick), the big key in shop.js (he holds it with the stick).
