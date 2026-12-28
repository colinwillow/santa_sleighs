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
Megabytes by `VITALS`, measured with `node tools/mem/gpu.mjs --phone --all` (a phone's browser imitated on a computer, NOT on the iPhone; he walks a little, then waits until the number stands still). Limit 150. Numbers wobble by a few MB from run to run (`town=2&karen=1` gave 156 and 162).

**The pages of their own** loaded the big pictures on a phone, because `LOOK.lean` was only set for the street. It is now decided in one place, `pieces/corner/strips.js`. Highest moment before and after: titan **156** to 103, chase 138 to 90, deer 133 to 86, country 114 to 76, road 104 to 66, drift 104 to 66, slope 82 to 56. The list was 204 before its own fix, 140 now. Stills before (top) and after: `images/feedback/push/memory/pages.jpg`, no difference to be seen.

**Still over, and not because of that** (nothing changed there yet):
- `club=1` 164, and it stays there: 13 people's pictures; Gloria's (8 MB) is loaded three times.
- `town=2&karen=1` 156 to 162, `town=3` 152, `town=2&at=street&plow=1&tap=0` 151: for a moment, when people arrive (8 MB each) while one or two sharp sheets (10.7 each) are still there.
- At the limit, 150: `machines=1`, `arm=toaster`, `town=3&gag=hats`.

| address | when it stands | after a walk | highest | highest before |
|---|---|---|---|---|
| `club=1` | 68 | 164 | **164** |  |
| `town=2&karen=1` | 103 | 141 | **156** |  |
| `town=3` | 96 | 152 | **152** |  |
| `town=2&at=street&plow=1&tap=0` | 103 | 141 | **151** |  |
| `town=3&gag=hats` | 102 | 141 | 150 |  |
| `machines=1` | 82 | 139 | 150 |  |
| `arm=toaster` | 59 | 139 | 150 |  |
| `town=3&at=street&karen=0&go=-90.5,-4,-.6` | 87 | 141 | 149 |  |
| `town=3&at=street&karen=0&tap=0` | 87 | 136 | 146 |  |
| `town=3&at=street&karen=0&go=-68,-61,-1.57&car=truck` | 87 | 146 | 146 |  |
| `town=3&karen=1` | 111 | 133 | 144 |  |
| `opening=1` | 64 | 128 | 143 |  |
| `town=2&at=street&plow=1` | 93 | 131 | 142 |  |
| `start=1` | 55 | 140 | 140 |  |
| `list=1` | 140 | 140 | 140 |  |
| `town=2&at=street&tap=0` | 98 | 128 | 139 |  |
| `town=2&at=lamp` | 80 | 128 | 139 |  |
| `town=2&at=tunnel&karen=0` | 80 | 139 | 139 |  |
| `town=2&at=street&karen=0&tap=0` | 98 | 128 | 139 |  |
| `garage=1` | 76 | 137 | 137 |  |
| `garage=1&tap=0` | 85 | 137 | 137 |  |
| `lot=1` | 86 | 135 | 135 |  |
| `lot=1&god=1` | 86 | 135 | 135 |  |
| `arrive=1` | 70 | 135 | 135 |  |
| `kitchen=1` | 85 | 134 | 134 |  |
| `chimney=1` | 95 | 134 | 134 |  |
| `layout=diner_lot&fight=1` | 57 | 132 | 132 |  |
| `fly=1&sleigh=2` | 93 | 132 | 132 |  |
| `town=3&gag=hats&tap=0` | 102 | 131 | 131 |  |
| `deliver=1&night=1` | 94 | 131 | 131 |  |
| `army=1` | 101 | 131 | 131 |  |
| `clockin=1` | 56 | 131 | 131 |  |
| `town=1` | 80 | 130 | 130 |  |
| `drive=small` | 79 | 129 | 129 |  |
| `town=2&at=street&karen=0` | 69 | 129 | 129 |  |
| `drive=coupe&hunt=0` | 79 | 129 | 129 |  |
| `drive=truck` | 79 | 129 | 129 |  |
| `town=2` | 78 | 128 | 128 |  |
| `fly=1` | 78 | 128 | 128 |  |
| `lot=1&horde=0&roger=1&vac=cart` | 78 | 128 | 128 |  |
| `lot=1&god=1&arm=bat` | 84 | 124 | 124 |  |
| `town=3&loop=1` | 87 | 121 | 121 |  |
| `town=3&loop=1&tap=0` | 87 | 121 | 121 |  |
| `santa=elf` | 51 | 116 | 116 |  |
| `walter=1` | 65 | 114 | 114 |  |
| `try=diner/drivein&empty=1&at=0,-14,0&spot=order` | 60 | 110 | 110 |  |
| `boomhouse=row&sack=1` | 76 | 110 | 110 |  |
| `workshop=1` | 57 | 105 | 105 |  |
| `night=1` | 81 | 103 | 103 |  |
| `night=1&snowman=1` | 81 | 103 | 103 |  |
| `layout=tree_lot&fight=1` | 68 | 103 | 103 |  |
| `titan=1` | 93 | 103 | 103 | 156 |
| `drive=tinker` | 84 | 102 | 102 |  |
| `sack=1` | 62 | 102 | 102 |  |
| `guns=1` | 72 | 101 | 101 |  |
| `boomhouse=1&sack=1` | 83 | 100 | 100 |  |
| `arm=cannon&hunt=gnome` | 64 | 99 | 99 |  |
| `arm=hook&left=bell&hunt=gnome` | 77 | 99 | 99 |  |
| `arm=snowball&hunt=gnome` | 64 | 99 | 99 |  |
| `arm=stitch&left=stitch&ways=1&hunt=gnome` | 66 | 99 | 99 |  |
| `arm=gloves&hunt=gnome` | 77 | 99 | 99 |  |
| `arm=bat&hunt=gnome` | 77 | 99 | 99 |  |
| `horde=1&arm=snowblower` | 74 | 99 | 99 |  |
| `arm=snowblower&hunt=gnome&tap=0` | 66 | 99 | 99 |  |
| `horde=1` | 66 | 99 | 99 |  |
| `hunt=nutcracker&arm=cane` | 76 | 99 | 99 |  |
| `hunt=nutcracker&arm=hook` | 66 | 99 | 99 |  |
| `arm=shotgun&hunt=tree` | 64 | 99 | 99 |  |
| `arm=rifle&hunt=tree` | 64 | 99 | 99 |  |
| `arm=pistol&hunt=tree` | 64 | 99 | 99 |  |
| `throw=nog&hunt=gnome` | 64 | 99 | 99 |  |
| `arm=belt&hunt=tree` | 74 | 99 | 99 |  |
| `gingerbread=1` | 60 | 95 | 95 |  |
| `touch=1` | 59 | 94 | 94 |  |
| `touch=1&thing=corner` | 59 | 94 | 94 |  |
| `touch=1&thing=drawers` | 59 | 94 | 94 |  |
| `toyshop=1` | 65 | 92 | 92 |  |
| `chase=1` | 69 | 90 | 90 | 138 |
| `deer=1` | 63 | 86 | 86 | 133 |
| `touch=1&thing=post` | 59 | 85 | 85 |  |
| `country=1&deer=1&car=truck` | 63 | 84 | 84 |  |
| `touch=1&thing=crane` | 59 | 83 | 83 |  |
| `touch=1&thing=keys` | 59 | 83 | 83 |  |
| `country=1` | 55 | 76 | 76 | 114 |
| `title=1` | 59 | 76 | 76 |  |
| `float=1` | 57 | 75 | 75 |  |
| `deer=1&arm=0` | 63 | 74 | 74 |  |
| `road=1` | 55 | 66 | 66 | 104 |
| `drift=1` | 55 | 66 | 66 | 104 |
| `slope=1` | 56 | 56 | 56 | 82 |
