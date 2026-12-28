# The next step for memory: a PROPOSAL (only the triangle list, point 1 of part 3, is built)
Measured in the test browser set up as a phone, in the Karen scene (`town=3&karen=1`), and with trial files made from our own sheets. Not measured on an iPhone.

## 1. Compressed pictures
Today a 2048 sheet takes 10.7 MB on the phone (16-bit colours; the full picture would be 21.3). Because we are already at half, the usual "a quarter" only comes with the stronger setting (ASTC 6x6).

One 2048 sheet with its smaller sizes (`home`; the quality number is PSNR over the whole sheet, higher is better):
| | in memory | file | quality |
|---|---|---|---|
| now: webp, 16 bit on the phone | 10.7 MB | 0.84 MB | 40.8 |
| KTX2 / Basis small (ETC1S), unpacked to ASTC 4x4 | 5.3 MB | 0.81 MB | 31.6, colours smear in fine patterns |
| KTX2 / Basis good (UASTC), unpacked to ASTC 4x4 | 5.3 MB | 3.6 MB | 39.2 |
| ASTC 5x5, ready-made | 3.4 MB | 2.9 MB | 38.9 |
| **ASTC 6x6, ready-made** | **2.4 MB** | 2.0 MB | 36.0 |

All 12 sheets of the town sharp at once, and the 4 people (Santa, Karen, Pat, the old man). The other pictures (60 MB: shadows, tiles, faces, effects) stay as they are:
| | sheets | people | all pictures together | download for these 16 |
|---|---|---|---|---|
| now (1 or 2 sheets sharp, the others small) | 38 MB | 37 MB | 134 MB | 8.4 MB |
| ASTC 4x4 | 64 | 18 | about 142 | 47 MB |
| ASTC 5x5 | 41 | 12 | about 113 | 35 MB |
| **ASTC 6x6** | **29** | **8** | **about 97** | **24 MB** |

- **Decoding.** Ready-made ASTC needs none: the file goes to the card as it is, and the 16 MB that unpacking one webp takes for a moment are gone too. Basis needs its unpacker (0.25 MB zipped, already in `vendor/ktx2`) and 50 to 65 ms per sheet on this machine, in a worker; the phone's time is not known.
- **Seen enlarged** (`images/feedback/push/memory/compressed_trial.png`): people look the same in 6x6, and their plain areas are smoother than now. In the finest patterns of the sheets 6x6 is a little softer than now.
- **Proposal: ready-made ASTC 6x6, for phones only.** Computers keep the webp. The small copies stay, so the game starts as fast as now; the 16 MB of extra download come afterwards, sheet by sheet, nearest first. The swapping of sharp and small sheets while walking then ends: everything stays sharp.
- **Costs:** a second file for 16 pictures (24 MB in the repo), one packing tool, a check that fails if a webp is newer than its ASTC file. First try it with one sheet and Santa on his phone, then the rest.
- **Not known:** how it looks on his screen, and whether Safari counts it exactly like this.

## 2. Where the JS heap comes from
The browser showed 300 to 440 MB. **About 285 MB of it is really in use** (95 MB objects + 190 MB raw data); the rest is rubbish that has not been collected yet. What is in use:
| | MB | can go? |
|---|---|---|
| copies of all models (position, colour, uv, normals, bones). three.js keeps them after they are on the card | about 70 | mostly: let go of colour, uv, normals after upload, about 35 MB. Models that are read later (taking clothes off, breaking, light) must keep theirs |
| **the list of triangles that shots and snowballs hit** (`assets/weapons/shots.js`) | **about 38** | **30 of it: it is held twice (the world before the last one is kept too), and each time also as a plain number list of 10.7 MB that is only needed while building** |
| the program itself: text and compiled code | about 35 | no |
| pixels of the snow and ground tiles, already on the card | about 6 | yes |
| the heights of the town (`TOWN2`) | about 5 | no |
| pieces of the garage for breaking and for its light | about 15 | partly, not looked into |
| everything else: many small things, browser's own | about 115 | not looked into |

Also outside this count: the service worker (`sw.js`) holds the packs it has fetched for up to 45 s, up to 43 MB, exactly while the game loads. Letting each pack go as soon as its files are handed out would end that. Whether the iPhone counts it against the page is not known.

## 3. In which order
1. ~~The triangle list: about 30 MB for a small change~~ **Done (Dec 28): in use 287 -> 254 MB** in the Karen scene. The list is held once; the old one goes when the new one is ready (`world(..., was)` in `assets/weapons/shots.js`). Careful there: whatever a function next to `ray` uses stays in memory with it, so building material is set to null at the end. The list also keeps hidden things now (switched off: 25,000 triangles in town=3, about 1 MB), so that showing them again costs nothing.
2. The packs of the service worker: up to 43 MB during loading, one file.
3. ASTC 6x6: about 37 MB less and all sheets sharp.
4. Colour, uv and normals after upload: about 35 MB, but it touches everything that changes models; needs the most care.

Better first: a crash log from his phone (`docs/MEMORY.md`). It tells whether memory was the reason at all.
