# The camera, and everything that makes way for it

**Done (Dec 25, on main, not verified on a phone):**
- On foot, outdoors: `pieces/corner/santa/camera.js` (numbers from Cyanide's current main). The boom only gets shorter; with his back to a wall the picture begins at the wall's face, so nothing on his side is cut away. He is drawn as dots only when 70 % of him is covered for longer than .28 s. Monsters never vanish. The height finds itself. Among monsters: higher, horizon at a third, he left of the middle (`FIGHT`). A pole goes over his other shoulder, or the lens goes in front of it.
- Counted on the whole street up and down with full turns (153 s, upright, weapon in hand): dots came on 48 times before, 5 now; the world was cut away in front of his back 21 times, now 0. 15 times the lens passes the face of a wall he leans on. Frames with dots: 38 % before, 5 % now.
- The camera block in `assets/weapons/arm.js` is gone. Weapons set `C.aim`, read `C.beside`; `C.look = { pitch, k }` tilts the view.
- Diner: on the stool his own milk bottle goes to his belt and the weapon is put away before he drinks from the glass; both come back when he gets up (`assets/diner/sit.js`, `H.hand`). Sheet: `images/feedback/push/assets/built/diner_23_camera.jpg`.
- Rooms on an upright phone (Dec 25): lens `CAM.room` .62 instead of .74 (78 degrees high and 41 across, was 68 and 35) in every interior, decided only in `F.roomy` / `F.lens`; .5 s glide at doors, and out of the garage's wake-up scene. A room says it is one by `CAM.small`, `S.indoors`, `window.IN` or a box in `CAM.halls` (the garage, `street.html`). Where walls make way it steps back up to .5 m more, never past 4.4 and only where that leads to more room. Outdoors and sideways as before. `?lens=0.58` tries another one, `?lens=0.74` is the old one (the step back stays). In room files `wide: .74` means WIDER, not narrower: the junk garage (`loot.js`) already had .55 upright and keeps it. Sheet: `images/feedback/push/assets/built/camera_24_rooms.jpg`.

**Open, not begun:**
- The junk garage (`loot.js`) stays tight: its walls do not make way, so the lens hangs 1.6 to 2 m behind him between the things. A wider lens does not help there; opening its walls would.
- Driving (`assets/cars/drive/air.js`, used by `drive/index.js` and `fly/index.js`): everything over the road nearer than the car (`fade(k, full * room + 3)`) and every wall within .42 of that dissolves. In a 25 s drive with the plough something was dissolved in 198 of 250 looks, up to 91 % of the picture, because the lens stands in the houses. To do: keep the lens over the road instead of in the houses, then dissolve only what is within about 1.5 m of it. The big snowman is hidden within 9 m of the lens: about 2.4 m is enough.
- Rooms (`indoor()` in camera.js, `assets/see.js`): walls and ceiling still go away as before. To do: the same cut at the wall's face. Beside the tree in the old man's house the tree can stand between him and the lens (`assets/houses/towerroom.js`).
- Two things of the weapons sit on top of `C.place`: `look2` in `arm.js` (the sight in the middle while aiming) and the rise of 1.35 m in `milk.js` while he pulls a bottle back. Close to a house that rise can put a bulb of the light string right before the lens. To do: the rise inside camera.js, which knows what is in the way (weapons offers a flag for it).
- Close to a thick pole (under 2 m) with his back to it he fills the picture. Not looked at: landscape while fighting, roofs and long falls, the opening.

**Every place that hides something for the camera:**

| where | what | now |
|---|---|---|
| santa/camera.js `veil` -> body.js ghosts | he as dots | new rule |
| santa/camera.js `inside` | he is not drawn, lens under .8 m from him | kept |
| weapons/arm.js `pressed` | the world up to his back | removed |
| weapons/line.js | own veil while on a roof | as it was |
| see.js | walls and ceiling of a room he is in, street things while indoors | open |
| diner/lens.js, room.js, drivein.js | waitress, closet, lamps, two posts right before the lens | as it was |
| cars/drive/air.js, cars/fly/index.js | wires, poles, roofs, walls, big snowman | open |
| monsters/shop.js, toyshop.js, lotfight.js | shop parts; trees within 1.1 to 1.7 m | as it was |
| houses/flat, repairs, towerroom, kitchenroom, loot | furniture and walls the lens would stand in | as it was |
| houses/deliver.js, parked.js, place/index.js `swap`, zones.js | near and far copies (not the camera, but it pops) | placing |
| home/inside.js, opening.js, clockin/run.js, read/reader.js | their own scenes | as it was |
