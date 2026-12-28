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

## After building, loading and zones (STREET, Dec 28)
The counts are the point here; this run's ms were up to 40 % slower than another one of nearly the same files (load on the machine).
| place | step ms | of it render | matrices | p95 | longest | nodes | auto | meshes | visible | skinned | draws | k tris | geometries | textures | shaders | MB pic | MB buf | heap |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| start, just tapped | 29.5 | 7.2 | 1.0 | 58.1 | 107 | 1089 | 1069 | 730 | 414 | 45 | 167 | 176 | 420 | 62 | 117 | 98 | 57 | 364 |
| start, 20 s later | 18.5 | 4.6 | 0.8 | 27.8 | 36 | 1089 | 1069 | 730 | 414 | 45 | 165 | 158 | 429 | 62 | 117 | 98 | 57 | 367 |
| the sign street | 22.3 | 5.0 | 1.0 | 34.3 | 47 | 1351 | 1327 | 830 | 413 | 60 | 126 | 108 | 465 | 65 | 125 | 98 | 69 | 476 |
| corner of Home Street | 29.0 | 7.9 | 1.3 | 50.8 | 93 | 1611 | 1587 | 961 | 520 | 72 | 121 | 141 | 491 | 69 | 131 | 93 | 79 | 500 |
| Main Street | 41.5 | 12.9 | 1.7 | 70.9 | 177 | 1881 | 1731 | 1148 | 556 | 90 | 101 | 133 | 568 | 75 | 143 | 109 | 89 | 608 |
| before the club | 47.1 | 13.5 | 1.7 | 80.8 | 337 | 1759 | 1609 | 1151 | 556 | 74 | 95 | 138 | 745 | 79 | 157 | 99 | 108 | 538 |
| in the club | 27.1 | 5.6 | 1.5 | 41.6 | 166 | 2029 | 1881 | 1257 | 676 | 121 | 122 | 115 | 1551 | 84 | 175 | 137 | 162 | 588 |
| out again | 24.7 | 6.4 | 1.5 | 35.3 | 63 | 2139 | 1987 | 1361 | 756 | 125 | 172 | 174 | 1622 | 86 | 175 | 137 | 164 | 626 |
| Main Street, back | 30.8 | 6.6 | 1.9 | 51.7 | 131 | 1587 | 1556 | 971 | 606 | 78 | 175 | 156 | 1709 | 88 | 185 | 99 | 177 | 741 |
| Home Street | 22.7 | 5.7 | 1.4 | 34.7 | 62 | 1862 | 1831 | 1198 | 623 | 87 | 160 | 164 | 1776 | 88 | 195 | 94 | 185 | 627 |
| his end of it | 28.4 | 5.8 | 1.7 | 48.8 | 84 | 1967 | 1936 | 1231 | 637 | 89 | 105 | 112 | 1851 | 91 | 211 | 104 | 201 | 802 |
| back at the corner | 27.7 | 8.0 | 1.7 | 42.5 | 103 | 2139 | 2107 | 1465 | 636 | 84 | 98 | 85 | 2185 | 96 | 222 | 94 | 222 | 773 |
| where he began | 22.3 | 6.2 | 1.4 | 40.2 | 94 | 1756 | 1723 | 1271 | 468 | 69 | 71 | 63 | 1375 | 93 | 224 | 99 | 199 | 767 |
