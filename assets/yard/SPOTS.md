# THE FEUD: where the two men can be
Layout `layouts/feud.json` (street.html?place=1&empty=1&layout=feud). World metres, y = height of the feet or of the seat, degrees = where he looks (90 = to the road, 0 = +z, 180 = -z).
Every spot is free: nothing stands there, nothing passes through it.

| who | what | x | y | z | looks | what fits |
|---|---|---|---|---|---|---|
| old man | sits in his chair | -8.76 | seat .98, feet .52 | -6.15 | 90 | the chair carries his outline; `boing` is its spring |
| old man | stands at his door | -8.4 | .52 | -4.3 | 90 | first look at somebody |
| old man | rings the bell | -8.65 | .52 | -4.15 | 60 | `ring` on yard/grump_bell |
| old man | stands over the square, shouting | -6.6 | .16 | -4.95 | 130 | between the path and the square |
| old man | at the fence | -8.2 | .16 | -8.2 | 180 | hammer in hand; `outdo` on yard/feud_fence |
| neighbour | stands at his door | -8.4 | .52 | -14.2 | 90 | the door behind him can lock itself: `lock` |
| neighbour | sits on the crate behind his railing | -8.9 | seat .98, feet .52 | -11.96 | 90 | only his eyes show above the rail |
| neighbour | at the fence, under the periscope | -7.95 | .16 | -10.1 | 0 | `outdo` |
| neighbour | beside his snowman | -6.2 | .16 | -15.3 | 135 | `worry` on yard/meek_snowman |

What sets things off: `RAGE.n++` and `FEAR.n++` in `assets/yard/feud.js` (with the place in `.p`) make a whole yard react within 16 m, so the men can start it too.
RAGE: lamp, loudhailer, hose, bell, signs. FEAR: locks, lights out, snowman.
