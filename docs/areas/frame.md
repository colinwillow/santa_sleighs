# WHAT A FRAME COSTS (Dec 28, the frame-rate job)

Tool: `node tools/frame/lap.mjs` (the lap, about 4 minutes), `--club=3` (in and out three times), `--tree` (who calls whom, in ms a frame), `--alloc`, `--at=<commit>`. He walks at 5.5 m a second, the page runs by its own loop at phone size.
**Read with care:** counts are the phone's. The ms are script on this machine, only good for comparing two runs here (up to 15 % apart from run to run). Drawing itself and heat are NOT in it; only his overlay on the iPhone can tell those.

## Before anything was changed (build 404 and what followed, 5e373c09)
| place | step ms | of it render | matrices | p95 | longest | nodes | auto | meshes | visible | skinned | draws | k tris | geometries | textures | shaders | MB pic | MB buf | heap |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| start, just tapped | 20.9 | 4.8 | 1.2 | 27.9 | 93 | 2119 | 2098 | 1365 | 369 | 100 | 156 | 166 | 365 | 60 | 118 | 96 | 40 | 357 |
| start, 20 s later | 24.9 | 5.7 | 2.0 | 46.9 | 137 | 4339 | 4318 | 3008 | 469 | 187 | 168 | 182 | 672 | 71 | 139 | 106 | 79 | 479 |
| the sign street | 35.3 | 6.1 | 4.5 | 51.4 | 77 | 6193 | 6167 | 4158 | 437 | 303 | 127 | 115 | 790 | 89 | 142 | 99 | 96 | 660 |
| corner of Home Street | 28.5 | 5.6 | 4.3 | 39.2 | 87 | 6333 | 6307 | 4243 | 555 | 304 | 138 | 167 | 814 | 92 | 148 | 94 | 107 | 729 |
| Main Street | 42.5 | 8.7 | 5.0 | 65.6 | 119 | 6989 | 6797 | 4702 | 595 | 323 | 123 | 113 | 959 | 93 | 165 | 104 | 116 | 847 |
| before the club | 70.3 | 9.8 | 4.9 | 94.6 | 115 | 7503 | 7291 | 5035 | 601 | 334 | 109 | 139 | 1061 | 99 | 165 | 109 | 129 | 1074 |
| in the club | 31.1 | 5.4 | 5.1 | 40.5 | 161 | 7747 | 7535 | 5192 | 683 | 362 | 120 | 117 | 1130 | 101 | 185 | 131 | 139 | 866 |
| out again | 41.1 | 7.7 | 5.7 | 74.4 | 102 | 7852 | 7640 | 5202 | 696 | 371 | 202 | 199 | 1256 | 102 | 195 | 137 | 151 | 696 |
| Main Street, back | 36.7 | 6.7 | 5.4 | 57.7 | 94 | 7351 | 7139 | 4857 | 654 | 347 | 164 | 152 | 1279 | 103 | 207 | 103 | 164 | 796 |
| Home Street | 41.7 | 10.3 | 5.4 | 61.0 | 86 | 7539 | 7327 | 5048 | 664 | 352 | 134 | 133 | 1345 | 107 | 221 | 88 | 183 | 802 |
| his end of it | 35.5 | 5.6 | 5.6 | 49.9 | 80 | 7550 | 7338 | 5035 | 568 | 359 | 113 | 120 | 1400 | 110 | 226 | 88 | 199 | 875 |
| back at the corner | 36.2 | 6.0 | 6.1 | 52.8 | 102 | 7686 | 7474 | 5141 | 604 | 360 | 93 | 74 | 1426 | 111 | 226 | 120 | 207 | 776 |
| where he began | 31.5 | 5.2 | 5.8 | 42.8 | 69 | 7371 | 7159 | 4975 | 468 | 342 | 71 | 63 | 1469 | 110 | 226 | 126 | 208 | 812 |

In and out of the club twice:
| place | step ms | of it render | matrices | p95 | longest | nodes | auto | meshes | visible | skinned | draws | k tris | geometries | textures | shaders | MB pic | MB buf | heap |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| start, 20 s later | 24.3 | 5.2 | 1.6 | 40.3 | 92 | 4027 | 4006 | 2806 | 487 | 161 | 179 | 186 | 639 | 65 | 133 | 98 | 68 | 611 |
| before the club | 58.4 | 9.7 | 4.9 | 97.0 | 309 | 7622 | 7412 | 5041 | 608 | 339 | 108 | 131 | 942 | 87 | 173 | 123 | 112 | 723 |
| 1. in | 42.1 | 7.0 | 5.9 | 59.7 | 283 | 7729 | 7519 | 5183 | 666 | 354 | 116 | 116 | 1078 | 92 | 193 | 131 | 126 | 673 |
| 1. out | 35.3 | 6.9 | 5.4 | 53.4 | 113 | 7741 | 7527 | 5195 | 692 | 366 | 193 | 176 | 1226 | 94 | 205 | 137 | 140 | 822 |
| 2. in | 29.3 | 5.7 | 5.2 | 36.5 | 152 | 7746 | 7532 | 5200 | 667 | 371 | 145 | 142 | 1275 | 93 | 208 | 131 | 149 | 668 |
| 2. out | 29.6 | 6.1 | 5.1 | 40.3 | 91 | 7750 | 7536 | 5203 | 666 | 371 | 192 | 178 | 1278 | 94 | 209 | 137 | 149 | 664 |

## Step 1: the ground is not reckoned anew for every question
The club's snow comes out of a table (`assets/club/ground.js`), snow of houses hangs in one place in the row of S.ground (`S.snows`, `S.laid`), whatever asks all of S.solids looks first whether a thing is near at all (moves.js, camera.js, path.js), and what is hidden behind the garage gate is reckoned in a worker (`hidden.js`).
Standing before the club 84 -> 36 ms; Santa himself there 30 -> 8 ms. Compared at 16,720 places: the ground is the same but for 30 torn snow edges, 3 cm at most; the dozing garage has the same triangles.

| place | step ms | of it render | matrices | p95 | longest | nodes | auto | meshes | visible | skinned | draws | k tris | geometries | textures | shaders | MB pic | MB buf | heap | solids | ground us |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| start, 20 s later | 22.3 | 6.0 | 2.0 | 43.3 | 136 | 4913 | 4888 | 3377 | 527 | 251 | 179 | 194 | 604 | 77 | 148 | 99 | 68 | 485 | 603 | 0.4 |
| before the club | 35.9 | 9.5 | 5.0 | 55.5 | 339 | 7807 | 7595 | 5187 | 613 | 357 | 116 | 149 | 956 | 90 | 187 | 129 | 111 | 705 | 962 | 0.8 |
| 1. in | 29.7 | 6.5 | 5.9 | 43.1 | 203 | 7747 | 7535 | 5192 | 682 | 362 | 121 | 116 | 1099 | 95 | 204 | 131 | 126 | 788 | 961 | 0.5 |
| 1. out | 29.6 | 6.3 | 5.6 | 44.5 | 93 | 8256 | 8044 | 5448 | 762 | 361 | 177 | 164 | 1236 | 97 | 205 | 120 | 143 | 952 | 943 | 0.9 |
| 2. in | 28.3 | 7.3 | 5.5 | 47.6 | 104 | 7771 | 7557 | 5212 | 667 | 370 | 120 | 119 | 1267 | 96 | 212 | 131 | 154 | 751 | 960 | 1.2 |
| 2. out | 27.7 | 5.8 | 5.4 | 39.8 | 71 | 8258 | 8044 | 5450 | 735 | 363 | 179 | 159 | 1276 | 97 | 221 | 111 | 154 | 713 | 943 | 0.4 |

The whole lap after step 1 (same tool, same machine):
| place | step ms | of it render | matrices | p95 | longest | nodes | auto | meshes | visible | skinned | draws | k tris | geometries | textures | shaders | MB pic | MB buf | heap | solids | ground us |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| start, just tapped | 18.7 | 5.0 | 1.3 | 32.9 | 92 | 2138 | 2117 | 1384 | 383 | 100 | 166 | 187 | 374 | 60 | 118 | 98 | 43 | 320 | 232 | 0.7 |
| start, 20 s later | 23.7 | 5.7 | 2.6 | 48.7 | 177 | 5047 | 5022 | 3477 | 487 | 274 | 179 | 194 | 617 | 81 | 148 | 99 | 76 | 510 | 619 | 0.4 |
| the sign street | 29.9 | 6.1 | 5.1 | 51.1 | 101 | 6374 | 6348 | 4274 | 557 | 311 | 144 | 184 | 787 | 93 | 151 | 99 | 99 | 656 | 892 | 0.7 |
| corner of Home Street | 26.6 | 5.7 | 5.4 | 41.8 | 97 | 6339 | 6312 | 4249 | 559 | 306 | 143 | 168 | 800 | 91 | 156 | 94 | 103 | 695 | 890 | 0.6 |
| Main Street | 34.9 | 7.7 | 5.2 | 54.5 | 154 | 6988 | 6797 | 4701 | 598 | 322 | 122 | 140 | 934 | 92 | 179 | 113 | 114 | 662 | 892 | 0.6 |
| before the club | 34.5 | 7.1 | 5.5 | 51.9 | 87 | 7634 | 7423 | 5044 | 589 | 341 | 99 | 140 | 1038 | 97 | 179 | 113 | 124 | 886 | 961 | 1.2 |
| in the club | 26.0 | 5.4 | 5.6 | 38.2 | 137 | 7746 | 7535 | 5191 | 685 | 361 | 121 | 115 | 1106 | 100 | 199 | 131 | 135 | 701 | 961 | 0.8 |
| out again | 29.9 | 6.3 | 6.2 | 42.6 | 172 | 7851 | 7640 | 5201 | 679 | 370 | 143 | 148 | 1232 | 101 | 199 | 137 | 146 | 806 | 962 | 0.5 |
| Main Street, back | 27.7 | 5.5 | 5.3 | 39.2 | 66 | 7350 | 7139 | 4856 | 659 | 346 | 167 | 154 | 1266 | 103 | 201 | 109 | 156 | 702 | 898 | 0.5 |
| Home Street | 31.7 | 7.9 | 5.8 | 48.3 | 128 | 7544 | 7333 | 5053 | 670 | 351 | 140 | 148 | 1337 | 108 | 213 | 94 | 175 | 776 | 908 | 0.4 |
| his end of it | 26.1 | 4.9 | 5.7 | 36.7 | 45 | 7561 | 7350 | 5043 | 564 | 362 | 110 | 129 | 1387 | 111 | 220 | 94 | 191 | 809 | 902 | 0.6 |
| back at the corner | 25.8 | 5.2 | 5.7 | 38.0 | 74 | 7685 | 7474 | 5140 | 600 | 359 | 92 | 84 | 1411 | 111 | 220 | 94 | 197 | 892 | 918 | 0.5 |
| where he began | 23.1 | 4.5 | 5.4 | 33.6 | 56 | 7370 | 7159 | 4974 | 468 | 341 | 71 | 65 | 1462 | 110 | 220 | 99 | 198 | 923 | 892 | 0.5 |

**Tried and thrown away:** remembering every object's place and only working out what has moved (7,700 of 7,750 a frame saved, not one place different in 5.9 million). It wins 0.3 ms of 5: what costs is WALKING through thousands of objects, not the sums. Only fewer objects in the scene help.
The overlay behind the pulse now also says how many objects hang in the scene, how long the game has been up, and "rest": what of a picture's time is neither script nor drawing calls (the graphics chip, the screen's beat, loading and building beside the loop).

## Step 2: what is switched off is not walked through
At the end of the lap 6,036 of 7,350 objects belonged to something hidden (gingerbread house 875, toy shop 675, a group of 484, half the diner ...) and were gone through before every picture. Now only every eighth time (`pieces/corner/unseen.js`, `?unseen=0` = as before). Whatever has bones, moves as a whole, or was hidden only just now is always gone through, and what is shown is right before it is drawn: compared in 671 pictures, nothing visible was off, hidden parts by 3 cm at most.
The sack asks for the ground under a point again only once that point has gone a centimetre (`assets/sack/cloth.js`).

| place | step ms | of it render | matrices | p95 | longest | nodes | auto | meshes | visible | skinned | draws | k tris | geometries | textures | shaders | MB pic | MB buf | heap | solids | ground us |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| start, just tapped | 16.4 | 4.5 | 0.9 | 25.2 | 72 | 2149 | 2128 | 1395 | 388 | 100 | 160 | 183 | 372 | 60 | 118 | 98 | 42 | 409 | 232 | 0.5 |
| start, 20 s later | 19.6 | 5.1 | 1.5 | 38.3 | 95 | 6039 | 6017 | 4118 | 455 | 287 | 176 | 186 | 696 | 81 | 144 | 99 | 77 | 564 | 869 | 0.5 |
| the sign street | 17.6 | 4.2 | 1.5 | 24.4 | 43 | 6194 | 6168 | 4159 | 440 | 304 | 130 | 115 | 772 | 85 | 150 | 99 | 86 | 659 | 876 | 0.6 |
| corner of Home Street | 18.9 | 5.3 | 1.7 | 31.3 | 106 | 6754 | 6727 | 4535 | 569 | 314 | 139 | 173 | 970 | 90 | 164 | 94 | 106 | 723 | 890 | 0.8 |
| Main Street | 24.4 | 6.6 | 2.2 | 41.1 | 149 | 6990 | 6797 | 4703 | 579 | 324 | 118 | 170 | 1026 | 90 | 175 | 113 | 112 | 689 | 892 | 0.4 |
| before the club | 29.2 | 7.5 | 2.4 | 40.6 | 251 | 7804 | 7591 | 5163 | 591 | 354 | 109 | 182 | 1064 | 93 | 180 | 116 | 123 | 948 | 962 | 0.6 |
| in the club | 18.4 | 4.8 | 2.1 | 25.7 | 196 | 7855 | 7642 | 5205 | 679 | 374 | 128 | 113 | 1140 | 97 | 203 | 147 | 139 | 718 | 962 | 0.7 |
| out again | 21.4 | 6.0 | 2.6 | 28.9 | 53 | 7857 | 7644 | 5207 | 663 | 376 | 190 | 176 | 1258 | 99 | 203 | 152 | 145 | 873 | 962 | 0.7 |
| Main Street, back | 23.7 | 5.2 | 2.6 | 39.0 | 125 | 7352 | 7139 | 4858 | 627 | 348 | 170 | 155 | 1279 | 100 | 203 | 109 | 152 | 728 | 898 | 0.6 |
| Home Street | 24.1 | 5.6 | 2.5 | 39.2 | 85 | 7540 | 7327 | 5049 | 634 | 353 | 140 | 143 | 1347 | 105 | 215 | 94 | 173 | 925 | 908 | 0.5 |
| his end of it | 19.9 | 4.7 | 2.2 | 30.4 | 43 | 7563 | 7350 | 5045 | 566 | 364 | 108 | 118 | 1407 | 109 | 222 | 94 | 190 | 943 | 903 | 0.8 |
| back at the corner | 22.1 | 6.2 | 2.4 | 32.6 | 45 | 7687 | 7474 | 5142 | 598 | 361 | 92 | 84 | 1429 | 108 | 222 | 94 | 195 | 1013 | 918 | 0.4 |
| where he began | 16.0 | 3.8 | 1.8 | 22.7 | 43 | 7442 | 7229 | 4981 | 472 | 347 | 75 | 75 | 1484 | 107 | 222 | 99 | 197 | 1036 | 893 | 0.4 |

## Step 3: near first
Santa's bumping looks only through what stands within a metre (`moves.js`), monsters measure the distance before they turn anything (`hunt.js clear`), and which faces are near is asked once for each material instead of each of 5,000 meshes (`strips.js dress`).
From here on with the old street in the same run. This run had the sampler on and the machine was slower, so only the ratio counts:

| place | step ms | of it render | matrices | p95 | longest | nodes | auto | meshes | visible | skinned | draws | k tris | geometries | textures | shaders | MB pic | MB buf | heap | solids | ground us |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| THE OLD STREET ALONE | 8.6 | 2.8 | 0.7 | 11.4 | 19 | 1891 | 1873 | 910 | 583 | 113 | 162 | 154 | 276 | 61 | 117 | 126 | 26 | 279 | 104 | 0.1 |
| allowed (x 1.3) | 11.2 |
| start, 20 s later | 22.9 | 6.2 | 1.6 | 46.4 | 118 | 4466 | 4442 | 3101 | 482 | 200 | 183 | 191 | 642 | 71 | 132 | 98 | 75 | 506 | 560 | 0.5 |
| before the club | 33.5 | 8.5 | 2.9 | 53.5 | 157 | 7806 | 7595 | 5186 | 600 | 356 | 102 | 138 | 1051 | 92 | 164 | 119 | 124 | 746 | 962 | 1.2 |
| 1. in | 23.7 | 6.4 | 3.0 | 33.9 | 212 | 7752 | 7541 | 5197 | 621 | 367 | 135 | 142 | 1131 | 95 | 190 | 131 | 143 | 694 | 961 | 0.8 |
| 1. out | 25.8 | 6.3 | 3.4 | 39.7 | 168 | 7350 | 7139 | 4856 | 716 | 346 | 176 | 165 | 1276 | 98 | 195 | 103 | 163 | 702 | 898 | 0.4 |

**The longest pictures** (`--long`): in the club 160 ms, 90 of it shaders seen for the first time; before the club 89 ms (36 of it the garbage collector), 73 ms where `afar.js` measures the house for the first time; coming out 130 ms, 97 of it the garbage collector; at the start 101 ms (`thin.js`, `swap`), 73 ms (`closed.js` builds).

## Step 4: building, loading and zones (STREET, Dec 28)
With steps 1 and 2 in it. Walked round the club's stage rail: straight from (51.5, -72.5) to the door the walker hangs on its corner until the 90 s are over, now and then for the rest of the lap (rows with the same count of nodes: throw that run away). A person walks round it, the way to the door is free.
| place | step ms | of it render | matrices | p95 | longest | nodes | auto | meshes | visible | skinned | draws | k tris | geometries | textures | shaders | MB pic | MB buf | heap | solids | ground us |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| start, just tapped | 15.5 | 4.6 | 0.6 | 26.5 | 79 | 1086 | 1069 | 727 | 414 | 45 | 165 | 158 | 431 | 63 | 118 | 98 | 55 | 352 | 177 | 0.4 |
| start, 20 s later | 9.9 | 3.2 | 0.5 | 13.2 | 20 | 1086 | 1069 | 727 | 414 | 45 | 165 | 158 | 431 | 63 | 118 | 98 | 55 | 343 | 177 | 0.7 |
| the sign street | 14.9 | 4.1 | 0.8 | 23.4 | 36 | 1350 | 1329 | 829 | 414 | 60 | 126 | 109 | 468 | 65 | 126 | 98 | 66 | 426 | 182 | 0.9 |
| corner of Home Street | 18.1 | 5.0 | 1.1 | 36.9 | 73 | 1608 | 1587 | 958 | 523 | 72 | 126 | 158 | 493 | 69 | 132 | 93 | 76 | 557 | 205 | 0.7 |
| Main Street | 24.5 | 6.3 | 1.4 | 44.5 | 126 | 1652 | 1628 | 990 | 549 | 79 | 115 | 135 | 572 | 77 | 146 | 104 | 86 | 641 | 412 | 0.4 |
| before the club | 24.1 | 5.9 | 1.2 | 41.4 | 62 | 1920 | 1895 | 1115 | 556 | 96 | 106 | 138 | 867 | 77 | 147 | 118 | 97 | 806 | 408 | 0.7 |
| in the club | 20.5 | 6.2 | 1.3 | 29.9 | 199 | 1898 | 1875 | 1127 | 646 | 116 | 128 | 150 | 1540 | 86 | 173 | 137 | 140 | 721 | 470 | 0.8 |
| out again | 25.1 | 7.4 | 1.7 | 36.2 | 85 | 2124 | 2099 | 1388 | 669 | 107 | 197 | 196 | 1651 | 88 | 173 | 109 | 155 | 645 | 700 | 0.7 |
| Main Street, back | 21.7 | 6.0 | 1.6 | 35.8 | 77 | 1715 | 1690 | 1040 | 599 | 79 | 168 | 154 | 1676 | 89 | 187 | 99 | 167 | 727 | 266 | 0.4 |
| Home Street | 21.5 | 6.2 | 1.5 | 38.1 | 74 | 2210 | 2185 | 1447 | 758 | 94 | 137 | 139 | 1777 | 92 | 201 | 94 | 196 | 749 | 293 | 0.6 |
| his end of it | 17.8 | 4.5 | 1.4 | 27.5 | 53 | 1891 | 1866 | 1219 | 629 | 81 | 106 | 123 | 1859 | 93 | 219 | 94 | 202 | 856 | 226 | 0.7 |
| back at the corner | 18.1 | 4.8 | 1.5 | 26.5 | 50 | 1999 | 1973 | 1384 | 603 | 77 | 97 | 85 | 1789 | 98 | 228 | 94 | 204 | 732 | 229 | 0.6 |
| where he began | 16.2 | 4.3 | 1.2 | 24.8 | 47 | 1822 | 1793 | 1272 | 472 | 70 | 75 | 75 | 1369 | 96 | 230 | 99 | 199 | 759 | 202 | 0.6 |

## Step 5: the long single pictures
Goal: nothing over 50 ms on the lap. NOT reached: the longest at a place is now 35 to 140 ms here, with the sampler on.

| cause | before | now |
|---|---|---|
| shaders built in the middle of the picture on going into the club | 18 | 3 (the women, who are made in the moment they are shown) |
| the renderer reading the log of every new shader | always | only for pictures and with `?shaders=1` |
| `afar.js` measures a house | 73 ms in one | in slices of a few ms; until then it counts as visible |
| `thin.js` makes the simple forms of a street | 23 to 31 ms in one | 2 ms a picture (same triangles, compared on 12 random shapes) |
| the street's shadow is drawn anew | everything put in its place by force, then again for each sheet: 30 ms and more, several times a lap | once, 11 to 20 ms |
| `sign.webp` | twice in the memory, over in one go, 26 and 33 ms | once; on a phone in strips |
| `strike.webp` | 25 ms at the first blow | behind the loading picture |
| `clear.js` measures a box | 25 to 33 ms | grows while it reads |

New: `pieces/corner/warm.js` looks for materials nobody has drawn yet and has one shader built per picture (`?warm=0` = off). The mailman rests when he is over 25 m away and out of sight.

**The garbage collector is mostly Chrome's habit.** After clearing up the script holds 111 MB at the start, 147 before the club, 154 in it, 159 after it. The 500 to 770 MB in the column "heap" are garbage Chrome had not fetched yet, and fetching them is the 30 to 100 ms. How Safari does that is not known from here. (`--live` prints what is left.)

**Still over 50 ms, with the owner:** `closed.js` build 60 (STREET, in slices with `share()`); the women's shaders 40 (STREET, made before the door); `fade.js` compiles all at once 24; the fist finding its grip on a new weapon 34; the garbage collector.

The rows of the old street in two runs on Dec 28 (6.3 and 6.5 ms) were too low: a mistake of mine had thrown the mailman out of it for an hour, never pushed.

### The whole lap with STREET's step 4 and this one together
The machine's speed changes from run to run (the old street: 6 to 11 ms), so only "x the old street" can be compared with other runs. He stands still in the old street and walks on most of the lap.

| place | script ms | x the old street | objects | draws | k tris | longest ms |
|---|---|---|---|---|---|---|
| THE OLD STREET ALONE | 9.2 | 1.0 | 1891 | 161 | 154 | 27 |
| start, just tapped | 20.7 | 2.2 | 1089 | 167 | 168 | 88 |
| start, 20 s later | 10.9 | 1.2 | 1089 | 165 | 158 | 37 |
| the sign street | 14.9 | 1.6 | 1349 | 126 | 109 | 42 |
| corner of Home Street | 15.6 | 1.7 | 1529 | 123 | 157 | 36 |
| Main Street | 25.2 | 2.7 | 1715 | 106 | 152 | 104 |
| before the club | 22.9 | 2.5 | 1634 | 103 | 131 | 119 |
| in the club | 18.0 | 2.0 | 1897 | 124 | 150 | 136 |
| out again | 19.0 | 2.1 | 2089 | 194 | 188 | 73 |
| Main Street, back | 17.0 | 1.8 | 1581 | 167 | 154 | 71 |
| Home Street | 15.4 | 1.7 | 1945 | 140 | 138 | 47 |
| his end of it | 14.7 | 1.6 | 1997 | 112 | 131 | 49 |
| back at the corner | 16.1 | 1.8 | 2000 | 94 | 84 | 37 |
| where he began | 11.2 | 1.2 | 1820 | 76 | 76 | 76 |

The limit of 1.3 x is reached in two rows, standing at the start and at the end. The rest is at 1.6 to 2.7, worst on Main Street, before the club and just after the tap. Over the limits for draws and triangles: only coming out of the club (194 / 188,000), looking down Main Street; STREET is on it.

The tool: two monsters often wait right on the route before the club's door, and he does not fight here. After three seconds he is put past them (the tool says how often). Rows "out again" from before that can have been measured inside the door.

## Dec 28, after Colin's own numbers (iPhone, 462 x 817 @3)
Normal: 60 before the tap, 22 to 34 after it, closed by the phone after 78 s. The leaner visit after it: 58 to 60. Almost the same draws and triangles in both, so what differs is mostly the density, 2 against 1.5: the graphics chip, not the script. Not proven: the first was also the first load of a new version, and in the second he had not walked as far. The tool here cannot measure the chip.

- A tap on the frame rate opens the numbers live (`assets/fps.js`, `assets/debug/perf.js`): Auto, 1, 1.5, Full, Leaner, Copy.
- Phones start at density 1.5 (`fit()` in `street.html`; `window.DENSITY` = held by hand).
- `sharp.js` goes to the size that should fit in one step, up again one step after 10 s of running fine. The old rule "smaller brought less than 10 %, so back to the top for a minute" is gone: it could hold a slow phone at full density.
- The log has density and the world's step in every line.
- Sound 142 -> 70 MB at the end of the lap, 94 -> 42 at the start (`docs/MEMORY.md`). Part of the 70 are slices already heard that the browser has not cleared away yet.

## Dec 29: the phone finds out by itself (`assets/debug/find.js`)
Colin does not press test buttons. While god mode is on, a phone looks once a visit, below 45 pictures a second for 5 s, in the open, no fight, nobody talking: density 1, without outlines, without shadows, without far houses, without snow detail, all of it together, 0.85 s each, about 7 s. Then all is as before. A button in the overlay or a fight ends it. The log (Copy) has what each saved in ms, also on the chip alone (a WebGL fence, because pictures only come at 60 or 30 a second), the five worst seconds of the visit with script / drawing calls / waiting, one sentence whether the phone itself holds it at 30, and the findings of the visit before. `?find=0` never, `?find=1` on a computer too.

## Dec 29: standstills, not slow frames
The lap only timed the work inside the loop. Whole buildings are made beside it, and each `build()` ran in one go: the club 943 ms, the gun shop 620, the diner 472, the toy shop 204, all while he runs down Main Street. New column in the lap: standstills over 50 ms (how many, the longest, together).

| Main Street, this machine | before | now |
|---|---|---|
| longest standstill | 847 ms | 116 and 146 ms (two laps) |
| all standstills together | 5.4 s | 2.4 and 3.4 s |

- A build may be a generator now: `export function* room(P, o) { shell(P); yield; bar(P); yield; ... return {...}; }`, `yield* other(P)` for one that is one too. `assets/kit.js` goes on in the next frame when this one's share is used up (`pieces/corner/share.js`). **Anything whose build takes over 20 ms belongs in this form.** Nothing may be kept in a variable of the file from one bite to the next: others build in between.
- Done: club, gun shop with its yard, diner, corner shop, hall, narrow house, cinema, toy shop, gingerbread house. Points, paint, triangles, solids of 22 items are the same as before, number by number.
- All cars too (`cars/car.js`; a car's own pieces `front`, `house2`, `inside`, `extra` may be `function*` as well): the longest bite of the truck 118 -> 13 ms, coupe 78 -> 10, plough 29 -> under 8. All cars number by number as before.
- Still over 40 ms in one bite here: gingerbread (83), club (75), toy shop (71).
- The sack's cloth: the same result to the last digit, a fifth less time.
- The sack hanging still (Dec 29): it reckons and draws only every third step (`REST` in `assets/sack/cloth.js`), 28 % less solving on his back and 45 % less in his hand while he stands. Walking, running and blows cost what they did. A push, his fist or a change of weight wakes it in the same step; it hangs in the same place as before.


### The simple shapes for far things are made beside the picture
`pieces/corner/fold.js` holds the sums of `afar.js` (folding edges, measuring where a house has something) without three.js, and is its own worker: the page only hands over the numbers and gets the corners back. Without a worker, or when nobody can wait (`all()`), the same functions run in the page as before. 32 shapes from a car and three buildings compared: all the same; time in the page 581 -> 47 ms, longest piece 8 ms.

One lap (this machine; it was also a bit quicker in this lap, about a fifth in the drawing, which nobody touched):

| | step ms before | now | standstills over 50 ms together before | now |
|---|---|---|---|---|
| Main Street | 22.5 | 13.9 | 5.4 s | 0.4 s |
| before the club | 28.1 | 14.9 | 1.5 s | 0.1 s |

## Dec 29, later: boards on the shut houses, and shaders before they are seen
- `pieces/town/closed.js`: the boards of all 43 houses were nailed up in one go right after the tap, 72 ms here. Now house by house with `share()`, 18 squares, and only a square whose houses changed is done anew.
- Shaders that were built in the middle of a picture, counted along the way from the sign street to the club and Home Street: 18 to 24 before (two runs), 8 now; at the door of the club 1 to 4 before, none now. Why they were late: `gloria_girls.js` rewrote the women's shader after `warm.js` had built it (`WARM.add(thing)` says so now, and a rewritten material counts as new); the fade (`blend.js`) and the holes before the lens (`santa/clear.js`) together make a shader of their own; and a mesh that was in two exchanges at once got the dots twice (now the second one waits).
- The price: about 280 shaders at the end of the lap instead of 245, because those within 9 m of him are made with holes beforehand (`SOON` in `clear.js`). What that costs in a phone's memory cannot be measured here.
- The lap's milliseconds are the same as before within what the machine varies (two runs each). Late still: about ten right after the tap, steam, a present, the truck's lamp.
