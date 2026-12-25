// The carol the three singers (carolers.js) live on, in one table. Everything they do goes by it: steps, hats, blows, the light of the lantern. Another song = other numbers here, nothing else.
// beat: seconds. verse: beats of it, one step on every second one. refrain: blows as [beat it begins (breath), beat of the blow, how many sing]. end: beats of the whole round
export const SONG = { name: '', beat: .62, bar: 4, verse: 16, refrain: [[16, 19, 1], [20, 23, 2], [24, 27, 3]], end: 32 };
// the turning round, in seconds. lift: the needle goes up, silence. turn: all three at once. hole: nothing under the hat. rise: hat, stand and coat go up. out: the horns, the little one first. drop: the needle again
export const TURN = { lift: .35, look: 1.5, turn: [2.35, 2.62], rise: [3.55, 4.15], out: [3.6, .3, .55], drop: 5.1, time: 5.6 };
// where in the round second t is: { beat, k (0..1 inside the beat), bar, part: verse | breath | blow | rest, many }
export function where(t, S = SONG) { const b = (t / S.beat) % S.end, r = S.refrain.find(q => b >= q[0] && b < q[1] + 1); return { beat: Math.floor(b), k: b % 1, bar: b % S.bar, part: b < S.verse ? 'verse' : !r ? 'rest' : b < r[1] ? 'breath' : 'blow', u: !r ? 0 : b < r[1] ? (b - r[0]) / (r[1] - r[0]) : b - r[1], many: r ? r[2] : 0, turn: r ? S.refrain.indexOf(r) : -1 }; }
