# LANES -- who is building what (the producer keeps this board)

Each lane is its own cloud session, owns the files listed, pushes to main. Update your row when a slice ships.

| lane | owns | slice | status |
|---|---|---|---|
| A. core port | root `index.html`, `src/`, `vendor/`, `tools/` (Cyanide's), `ui/`, `audio/`, `models/` except `models/characters/santa*` + `models/characters/elf*` | Cyanide's lean core copied in, cyber-only systems stripped, boots on a phone | started Dec 17 |
| B. santa bake | `models/characters/santa*`, `tools/rig_santa*`, `images/feedback/santa_*` | Tough Santa with Cyanide's clip set baked on, Gatling on his hand mount, posecheck strip | started Dec 17 |
| C. gingerbread blocks | `textures/gingerbread/`, `tools/ginger_*`, `docs/GINGERBREAD_BLOCKS.md` | gingerbread block textures / atlas in Cyanide's block format + how to plug them in | started Dec 17 |

## Next up (not started)
- Santa as the playable hero (needs A + B) -- one line in Cyanide's `CHARS`.
- One gingerbread house from Cyanide's breakable blocks, shot to pieces with the Gatling (needs A + C).
- The sleigh (port v1's flight feel onto Cyanide's physics).
- Enemies re-skinned: snowman monster first. Modes: Cyanide's FFA / 1v1 / 2v2 / zombies, Christmas-themed.
