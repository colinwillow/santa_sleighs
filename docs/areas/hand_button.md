# The hand button: what still starts by itself, and who moves it over (owner of the button: YARD, `assets/use.js`)

Rule (docs/PLAY.md): press and hold, the ring fills, then it happens. Automatic stays only: the sack. Dumpsters and doors also open by a hit.
What only *notices* him stays as it is: heads that turn, lamps that wake, dogs, bells, chairs that spring when he bumps into them, plates he steps on.

| what | file | starts today by | who | done |
|---|---|---|---|---|
| crank of the parade float | assets/yard/float.js | standing still | YARD | yes |
| crank of the snowman machine | assets/yard/snowmaker.js | standing still | YARD | yes |
| newspapers, letters, notices | assets/read/reader.js | a tap near them | YARD | yes |
| hats, glasses, scarf, vest, lights | assets/wear/on.js | a tap near them | YARD | yes |
| chimney without a visit (he landed on one and was gone) | assets/weapons/cork.js, last line of `M.move`: pulls and dives | landing near it | HOUSES with WEAPONS | |
| chimney into a house | assets/home/inside.js | landing on it | HOUSES, HOME | yes |
| presents at doors, chimney presents | assets/houses/deliver.js | standing still, tap, E | HOUSES | |
| things in rooms | assets/houses/touch.js | tap | HOUSES | |
| living room, tree, cookies, milk, fridge, front door, fireplace, opening | assets/home | tap, standing there | HOME | yes |
| garage | assets/clockin | standing there | HOME | |
| cars, sleigh in and out | assets/cars/drive, assets/cars/fly | tap, E | CARS | |
| ice cream van, mail car | assets/cars/icecream.js, mail.js (`near:`) | walking up | CARS | |
| bins, mailbox, phone booth, vending machine, clothes box | assets/weapons/search.js | walking against it, tap, E | WEAPONS or YARD | |
| seats, jukebox, everything on the counter | assets/diner/sit.js (`seats`) | tap | DINER | |
| the mailman's letter | pieces/corner/mailman/index.js | tap, E | HOME | yes |
| gift slot, door with the saucer | assets/street/play.js (`near:`) | walking up | STREET | |
| milk out of the belly | assets/monsters/hunt.js | tap, E | MONSTERS | |
| anything in ?try= | assets/try.js | tap, E | producer | |
