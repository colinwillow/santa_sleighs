// THE RIGHT THUMB, exactly Colin's (docs/RACE.md): flick up = boost, hold down = drift, sideways = the camera. No picture, no phone in here: feed(t, id, x, y) with y down = +1, answers { flick, drift, cam }.
//   a flick is never a drift: neither on its way nor when the thumb swings back afterwards. After a flick, wherever the thumb comes to lie is its new middle (`home`: the caller moves the stick there)
//   once the drift is on, only how far down counts, not how slanted the thumb lies
import { THUMB as K } from './numbers.js';
export function stick() {
  const S = { flick: false, drift: false, cam: 0, home: false }; let id = null, hist = [], since = 0, after = false, still = 0, px = 0, py = 0, tilt = false;
  S.feed = (t, who, x, y) => { S.flick = S.home = false; S.cam = 0;
    if (who === null || who === undefined) { id = null; S.drift = false; after = false; since = 0; hist = []; return S; }
    if (who !== id) { id = who; hist = []; since = 0; after = false; S.drift = tilt = false; }
    hist.push({ t, y, x }); while (hist.length > 1 && t - hist[0].t > K.within) hist.shift();
    // up quickly, more up than sideways: at once, not only when the thumb lifts
    if (!after) { const low = hist.reduce((a, h) => h.y > a.y ? h : a), dy = low.y - y; if (y < -.3 && dy > K.up && dy > Math.abs(x - low.x)) { S.flick = true; S.drift = false; after = true; still = t; px = x; py = y; since = 0; return S; } }
    if (after) { if (Math.hypot(x - px, y - py) > .12) { still = t; px = x; py = y; } if (t - still > K.rest) { after = false; S.home = Math.hypot(x, y) > .05; hist = []; since = 0; } return S; }
    if (S.drift) { if (y < K.off) S.drift = false; } else if (y > K.down && y > Math.abs(x) * K.side) { if (!since) since = t; if (t - since >= K.wait) S.drift = true; } else since = 0;
    // sideways: the camera. While he drifts a slanted thumb is only a slanted thumb, it takes a real push
    const need = S.drift || y > .25 ? .55 : K.cam, a = Math.abs(x); if (a > need && (S.drift || a > Math.abs(y) * .8)) S.cam = Math.sign(x) * (a - need) / (1 - need); return S; };
  return S;
}
