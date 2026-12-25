# WEAPONS AND FINDS (`assets/weapons`, `assets/finds`, `pieces/corner/santa/thumbs.js`)

## Where it stands (Dec 25, 06:15 UTC; stopped until further notice)
Everything is on main. Checked in a headless browser only, never on a phone, and nobody has judged how it feels in the hand.
- **Done, right stick** (`thumbs.js`): `I.up / upEnd / down / downEnd`; the thumb never tilts the camera. Both thumbs at once, the sleigh and the sack's pull were checked with touch events.
- **Done, guns** (`arm.js`: tables GUNS and AIM): numbers out of Cyanide; heading his own, height by itself, sight in the middle of the picture, fire as long as it is held (Cyanide's rifle and rocket fire on letting go; the producer agreed to ours). Sheet: `images/feedback/push/assets/built/guns_1.jpg`.
- **Done, no swap by itself** (`carry.js`, `loot.js`): hand button, or sliding through it, one weapon per slide. Cookies are still picked up by walking.
- **Done, the throw** (`milk.js`: tables PULL, EDGE, VIEW): slingshot out of the button, the view turns at the edge of the screen. Sheet: `throw_1.jpg` in the same folder.
- **Done, the ornament bomb** (`ornament.js`: BOMB; `bang.js`: BANG; `fx.js`: the drawn bits; `milk.js`: KINDS, PIN, BITE): on the throw button, milk is the second kind, the small button beside it swaps them (`MILK.swap()`, key H). `BOMB.cook` 0 = the fuse starts when he lets go, 1 = it burns while he aims. The ball comes down `BOMB.short` before the ring and rolls into it.
- **Done, the milk made new** (`cream.js`: CREAM): crown, blobs, strings, glass, puddle, steam. Whoever runs through the puddle slips (`foe.fall`) and is slowed to .45 while `foe.milky` > 0 (one factor in `assets/monsters/hunt.js`; monsters with a brain of their own there, `extra`, do not slow down). Golden milk is warm cream and a third bigger.
- **Measured** (`?lot=1`, 17 monsters, three at once): 117,390 triangles before, 128,330 with three milks, 135,899 with three bombs on top; working out three bombs costs one frame about 8 ms on this computer. First night: 169,463. Sheet: `bombs_1.jpg`.
- **For later, not begun (Colin: "maybe later like present mines"):** a present he puts down that goes off when somebody comes near. `bomb.js` and `jack.js` are models that could serve; the bang is `MILK.BA.go(at)`.
- **Weak:** the camera rises 1.35 m while he pulls (`VIEW.up`); close to a house a bulb of the light string can hang right in front of the lens. With a two-handed gun the bottle leaves .72 s after letting go. Peak in the first night 169,463 triangles, limit 170,000.
- **Open, not checked:** throwing while he runs or in a crowd. `?lot=1&arm=<weapon>` leaves out the row of weapons (`found` in `arm.js`); plain `?lot=1` has it.
- **Open, not begun:** `TOAST.power` against the night and the tree lot (`toaster.js`); the cane's longer reach in SANTA's string (`arm.js`, `FIGHT.info()`); the moves fling, hang_pull and climb_over in `line.js` (numbers: `corner_santa.md`); Gatling and snow blower icons as one big shape each (`assets/glass.js`); the old hook and bell combo in `arm.js` no longer runs and can go.
- **Parked by the producer:** presents that unfold.
