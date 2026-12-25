# The hand button: what still starts by itself, and who moves it over (owner of the button: YARD, `assets/use.js`)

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
| placed things: gate, telescope, organ, gift from the drain | `pokes()` in assets/use.js is ready; the taps are in pieces/corner/place/index.js and town.js | PLACING | |
| the house one can go into: chimney, front door, fireplace | assets/home/inside.js | HOME | yes |
| living room, tree, cookies, milk, fridge, opening | assets/home | HOME | yes |
| garage (the punch card; the levers stay a tap) | assets/clockin | HOME | yes |

Not moved on purpose: the belly throw in assets/monsters/hunt.js (a blow; it goes out with the melee stick), the big key in shop.js (he holds it with the stick).
