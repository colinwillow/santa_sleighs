# LANES -- who is building what (the producer keeps this board)

Each lane is its own cloud session, owns the files listed, pushes to main. Update your row when a slice ships.

| lane | owns | slice | status |
|---|---|---|---|
| A. core port | root `index.html`, `src/`, `vendor/`, `tools/` (Cyanide's), `ui/`, `audio/`, `models/` except `models/characters/santa*` + `models/characters/elf*` | Cyanide's lean core copied in, cyber-only systems stripped, boots on a phone | **b114**: RESCUE -- the general fixes Cyanide parked in cut parts are back (fold button off, START+RING throw guide, warp cap, HUD placement / safe areas, jump kit, skate tilt, callouts ...; README "Rescued from the cut"). b110: Cyan + branding out. Next: elves (playable + helper bots), snowman for MECH-02, milk-jug grenades, cookies |
| B. santa bake | `models/characters/santa*`, `tools/rig_santa*`, `images/feedback/santa_*`, `docs/NEW_CHARACTER.md`, `models/props/milk_jug.glb`, `models/guns/gatling*`, `tools/rig_gatling*`, `images/feedback/gatling_*` | No-coat Santa, Colin's b108 playtest: 1. idle (no Neutral_Idle) 2. hands 3. waist weights | **b111 / b112 / b114 shipped unverified -- all three:** 1. IDLE (calm = action idle stance + breath, idle2 = Warrior_Idle, no Neutral_Idle; choices `images/feedback/santa_nocoat_idles.jpg`) 2. HANDS (weights smoothed per finger; `santa_nocoat_grip.jpg`) 3. WAIST (Hips..Spine2 re-blended by height; `santa_nocoat_waist.jpg`). **For lane A:** share the upper-body aim turn a third each over Spine / Spine1 / Spine2 (kills the rest of the pinch) **b118 HAT**: hat_01..tip on Cyanide's hair chain (`hairChains` on the row + own-clip heroes now build chains), 0 cm in his head / shoulders; `santa_nocoat_hat.jpg` **b119 MILK JUG** prop `models/props/milk_jug.glb` (his belt bottle, 1 draw, grip at the neck; belt bottle boxes in SANTA.md for lane A) **b130 GATLING MODEL** `models/guns/gatling.glb` (1.35 m, barrel -X, 2 draws, `barrels` spin node, grip / grip_tip + grip_l / grip_l_tip, muzzle, eject; notes + suggested hip-fire hold in `models/guns/GATLING.md` for lane A) |
| D. elves + snowman | `models/characters/elf*`, `models/enemies/`, `tools/rig_elf*`, `tools/rig_snowman*`, `images/feedback/elf_*`, `images/feedback/snowman_*`, `models/sleigh/`, `tools/rig_sleigh*`, `images/feedback/sleigh_*` | red + brown elf and the snowman monster through docs/NEW_CHARACTER.md | **THE SLEIGH shipped b131 unverified**: `models/sleigh/sleigh.glb` (his sleigh_01, 5.25 m, jet frame +Z nose; body + booster pivots + flames + sack + runners, part ids for v1-style breaking, seat / reins / pegs / mount / drop / hitch / deck empties; no reindeer model exists), notes `models/sleigh/SLEIGH.md`. Before: elves b116 / b121, snowman b125 + MECH-02 roles b127 |
| C. gingerbread blocks + menu art | `textures/gingerbread/`, `tools/ginger_*`, `docs/GINGERBREAD_BLOCKS.md`, `tools/menu_*`, `docs/MENU_ART.md`, `images/feedback/menu_*`, the menu art files | b101 gingerbread atlas; menu + HUD art | **MENU ART shipped unverified**: HUD VOLTS -> COOKIES + cookie icon (`hud_stack_v3.webp`, same size), new wide key art for both wide loaders (+ blurs), 1200x400 name cards for SANTA / RED ELF / BROWN ELF (`images/ui/heroes/`; lane A: one line `NCARD.ids` in `docs/MENU_ART.md`). Painted from renders of the real models. Sheet `images/feedback/menu_sheet.jpg` |
| E. sleigh flight | `src/05q_sleigh*.js` (+ its PARTS / index.html lines, its 00e_cut stand-ins), `images/feedback/sleigh_fly_*` | the sleigh on Cyanide's jet-bike controls, get on / off, then lane D's model, autopilot, bomb drop | **b133 shipped unverified -- (a)**: Cyanide's jet back as the SLEIGH (`05q_sleigh` + its ride kit `05q_sleighride` + sound `05q_sleighsnd`): red + gold primitive sleigh, two swivelling boosters, gift sack on the tail joint, brass nose Gatlings; scheme D controls as the code default; hold FLY to get on (flip mount + camera ease), EXIT / double-tap jump = he pops out with a full jetpack, the sleigh sinks and parks. Next: (b) lane D's model |

## Direction (his, Dec 17, after the first playtest)
Keep Cyanide's dystopian neon world for now -- "dystopian Santa", a hybrid; he'll make enemies in this style. But it must not read as Cyanide:
no Cyan, no Cyanide name / logo / loader / select art. Characters: Santa (no-coat), the elf girls (helpers or playable, undecided).
Enemies: the snowman monster first, more coming from him.

## Now (Dec 17, evening) -- see DESIGN.md for the loop
- B: the Gatling model (v1 guns_rigged.glb -> models/guns/gatling.glb, Cyanide grip joints) + Santa's hold check.
- A: the Gatling as Santa's weapon (code), on B's model.
- D: the sleigh model, game-ready (models/sleigh/).
- E (new): the sleigh flight, Cyanide's jet-bike controls, get on / off, autopilot, bomb drop (src/05q_sleigh.js).
- C: menu art: cookie label, loader, name cards for Santa + elves.

## Next up (not started)
- Balloon rescue (kids, carabiner, float, collect by sleigh). Safe houses + present delivery. The new world around the loop.
