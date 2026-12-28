# The speed test that runs on the phone
Open `index.html?speedtest=1`. Files: `src/12zzt_speedtest.js` (the test, table `T` at the top), `src/01e_speedshader.js` (two switches in the lit materials), a few lines at the top of `index.html`. Without the query none of it does anything.

- It goes into play by itself, waits until nothing has been built or loaded for a moment, then fixes the camera, Santa and the resolution (1.0), takes the frame cap off, and measures.
- One thing off at a time, about 2.3 s each. After every four things everything is on again: each thing is compared with the "everything on" before and after it, so a phone getting warm does not count against the later ones.
- Frames in which a shader was built or a picture uploaded are thrown away. The number is the mean of the frames without the slowest and fastest tenth (Safari's clock and the screen's rhythm make a median jump between whole steps).
- `ms` = what a frame gains without that thing. Things overlap, so they do not add up. Pale rows are smaller than the wobble between the "everything on" rounds.
- Nothing is saved: the page writes into a pretend storage that is gone when it closes. His real settings are read, never written.
- MSAA is only listed when it is in use; with the drawn outlines (TOON) the game uses FXAA instead. Shadows are turned off completely (drawing and reading); every shader is rebuilt for that, and those frames are not counted.
- Rows with a + are savings we already have: what a frame would cost more without them (near things drawn first, lean picture passes). List shared with HANDS ON.
- The screen stops at 60 frames a second at best: a phone that already reaches it shows small costs as 0.

# Pictures in the phone's memory, every address (Dec 28)
Megabytes by `VITALS`, measured with `node tools/mem/gpu.mjs --phone --all` (a phone's browser imitated on a computer, NOT on the iPhone; he walks a little, then waits until the number stands still). Limit 150, goal 145: **every one of the 90 is at 140 or less** (this morning the club stood at 164, the town went up to 162). Numbers wobble by a few MB from run to run.

What was done (stills of the pages of their own before and after: `images/feedback/push/memory/pages.jpg`):
- **Small pictures on every page.** `LOOK.lean` was only set for the street; now it is decided once, in `pieces/corner/strips.js`.
- **One picture for all who wear it** (`shared()` in `strips.js`, used by `santa/body.js`). The elf's was there twice. Whoever puts on another paint gives the first back with `release()`: Gloria's plain one was loaded three times and worn by nobody.
- **Sharp sheets make room first** (`room(mb)`, `SHEETS.top` 140): before a person's picture goes up, the furthest sharp sheet goes; its small copy is there at once. A sheet on its way over is stopped.
- **The street's shadow keeps only its depth** (`bare()` in `look.js`): the colour picture beside it, 4 MB, in the town 8, was never looked at. Pages of their own bake an empty scene: 4 points instead of 12 MB.
- Nobody's face was touched. People's pictures have been 16 bits a point for a while.

| address | when it stands | after a walk | highest | highest this morning |
|---|---|---|---|---|
| `town=2&karen=1` | 95 | 132 | 140 | 156 |
| `town=3` | 88 | 134 | 140 | 152 |
| `machines=1` | 65 | 130 | 140 | 150 |
| `arm=toaster` | 79 | 130 | 140 | 150 |
| `town=3&gag=hats` | 99 | 139 | 139 | 150 |
| `town=3&gag=hats&tap=0` | 99 | 139 | 139 | 131 |
| `town=2&at=street&plow=1` | 85 | 128 | 139 | 142 |
| `town=2&at=street&plow=1&tap=0` | 95 | 138 | 138 | 151 |
| `town=3&at=street&karen=0&go=-68,-61,-1.57&car=truck` | 79 | 138 | 138 | 146 |
| `town=3&at=street&karen=0&tap=0` | 79 | 128 | 137 | 146 |
| `town=2&at=street&tap=0` | 90 | 125 | 136 | 139 |
| `club=1` | 61 | 130 | 136 | 164 |
| `town=2&at=lamp` | 90 | 125 | 136 | 139 |
| `town=2&at=tunnel&karen=0` | 72 | 136 | 136 | 139 |
| `town=2&at=street&karen=0&tap=0` | 90 | 125 | 136 | 139 |
| `town=3&karen=1` | 103 | 135 | 136 | 144 |
| `opening=1` | 60 | 130 | 134 | 143 |
| `town=3&at=street&karen=0&go=-90.5,-4,-.6` | 90 | 133 | 134 | 149 |
| `garage=1` | 72 | 133 | 133 | 137 |
| `garage=1&tap=0` | 81 | 133 | 133 | 137 |
| `lot=1` | 78 | 133 | 133 | 135 |
| `layout=diner_lot&fight=1` | 53 | 133 | 133 | 132 |
| `list=1` | 133 | 133 | 133 | 140 |
| `deliver=1&night=1` | 84 | 132 | 132 | 131 |
| `town=1` | 72 | 132 | 132 | 130 |
| `drive=small` | 71 | 132 | 132 | 129 |
| `drive=coupe&hunt=0` | 71 | 132 | 132 | 129 |
| `drive=truck` | 71 | 132 | 132 | 129 |
| `start=1` | 51 | 131 | 131 | 140 |
| `fly=1` | 70 | 131 | 131 | 128 |
| `fly=1&sleigh=2` | 91 | 130 | 130 | 132 |
| `army=1` | 95 | 128 | 128 | 131 |
| `clockin=1` | 60 | 127 | 127 | 131 |
| `town=2&at=street&karen=0` | 64 | 126 | 126 | 129 |
| `arrive=1` | 58 | 126 | 126 | 135 |
| `town=2` | 70 | 125 | 125 | 128 |
| `kitchen=1` | 86 | 125 | 125 | 134 |
| `chimney=1` | 86 | 125 | 125 | 134 |
| `lot=1&horde=0&roger=1&vac=cart` | 70 | 125 | 125 | 128 |
| `lot=1&god=1&arm=bat` | 97 | 122 | 122 | 124 |
| `lot=1&god=1` | 78 | 122 | 122 | 135 |
| `walter=1` | 61 | 115 | 115 | 114 |
| `town=3&loop=1` | 79 | 113 | 113 | 121 |
| `town=3&loop=1&tap=0` | 79 | 113 | 113 | 121 |
| `try=diner/drivein&empty=1&at=0,-14,0&spot=order` | 56 | 106 | 106 | 110 |
| `workshop=1` | 53 | 106 | 106 | 105 |
| `night=1` | 64 | 105 | 105 | 103 |
| `night=1&snowman=1` | 72 | 105 | 105 | 103 |
| `layout=tree_lot&fight=1` | 64 | 105 | 105 | 103 |
| `sack=1` | 66 | 103 | 103 | 102 |
| `boomhouse=row&sack=1` | 69 | 102 | 102 | 110 |
| `santa=elf` | 57 | 101 | 101 | 116 |
| `arm=cannon&hunt=gnome` | 73 | 100 | 100 | 99 |
| `arm=hook&left=bell&hunt=gnome` | 70 | 100 | 100 | 99 |
| `arm=snowball&hunt=gnome` | 70 | 100 | 100 | 99 |
| `arm=stitch&left=stitch&ways=1&hunt=gnome` | 70 | 100 | 100 | 99 |
| `arm=gloves&hunt=gnome` | 62 | 100 | 100 | 99 |
| `arm=bat&hunt=gnome` | 73 | 100 | 100 | 99 |
| `horde=1&arm=snowblower` | 60 | 100 | 100 | 99 |
| `arm=snowblower&hunt=gnome&tap=0` | 72 | 100 | 100 | 99 |
| `horde=1` | 60 | 100 | 100 | 99 |
| `hunt=nutcracker&arm=cane` | 60 | 100 | 100 | 99 |
| `hunt=nutcracker&arm=hook` | 60 | 100 | 100 | 99 |
| `arm=shotgun&hunt=tree` | 60 | 100 | 100 | 99 |
| `arm=rifle&hunt=tree` | 60 | 100 | 100 | 99 |
| `arm=pistol&hunt=tree` | 60 | 100 | 100 | 99 |
| `throw=nog&hunt=gnome` | 68 | 100 | 100 | 99 |
| `arm=belt&hunt=tree` | 73 | 100 | 100 | 99 |
| `gingerbread=1` | 56 | 97 | 97 | 95 |
| `guns=1` | 68 | 97 | 97 | 101 |
| `titan=1` | 86 | 97 | 97 | 156 |
| `touch=1` | 55 | 95 | 95 | 94 |
| `touch=1&thing=corner` | 55 | 95 | 95 | 94 |
| `touch=1&thing=drawers` | 55 | 95 | 95 | 94 |
| `drive=tinker` | 76 | 94 | 94 | 102 |
| `boomhouse=1&sack=1` | 75 | 92 | 92 | 100 |
| `toyshop=1` | 61 | 88 | 88 | 92 |
| `touch=1&thing=post` | 55 | 86 | 86 | 85 |
| `touch=1&thing=crane` | 55 | 85 | 85 | 83 |
| `touch=1&thing=keys` | 55 | 85 | 85 | 83 |
| `chase=1` | 62 | 84 | 84 | 138 |
| `title=1` | 55 | 72 | 76 | 76 |
| `deer=1` | 51 | 74 | 74 | 133 |
| `country=1&deer=1&car=truck` | 51 | 72 | 72 | 84 |
| `float=1` | 53 | 71 | 71 | 75 |
| `country=1` | 43 | 64 | 64 | 114 |
| `deer=1&arm=0` | 51 | 62 | 62 | 74 |
| `road=1` | 43 | 54 | 54 | 104 |
| `drift=1` | 43 | 54 | 54 | 104 |
| `slope=1` | 44 | 44 | 44 | 82 |
