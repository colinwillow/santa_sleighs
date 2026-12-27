// THE EVENING at the North Pole (Colin, Dec 27: "there's someone performing and you can sit down and watch, but you can also just get up and it still goes on whether you're watching or not. And sometimes the girls switch"). One clock for the whole room: who is on, which song, which second of it. It runs from the moment the room exists; music, light, curtain and the three follow it, nobody starts it and nobody stops it.
//   const E = evening();   E.step(dt, rate, playing) once a frame; playing(name) = where the sound is (assets/sound.js), then the clock goes by the sound
//   E.on = a number is running (else the short break before the next one);  E.show = the one that runs, or in the break the one that comes;  E.next = the one after it
//   E.song, E.t = the tune and its second just now (in the break the house's own);  E.left = seconds until it changes;  E.vol = how loud, 0..1
//   E.jump(i, seconds) = number i from that second on;  E.jump(i) = the break before it
// who: 0 Gloria, 1 Noel, 2 Holly. from, to: seconds of the file; curtain: she comes through the tinsel, the others up the steps. What they dance: pieces/corner/people/gloria_dance.js, one table per song
export const SHOWS = [
  { who: 0, song: 'mu_gloria', from: 0, to: 98.6, curtain: true },
  { who: 1, song: 'mu_club', from: 52.2, to: 118.6 },
  { who: 0, song: 'mu_gloria_2', from: 0, to: 127.6, curtain: true },
  { who: 2, song: 'mu_lounge', from: 44, to: 109.4 }];
// gap: seconds between two numbers; house: the tune in between, and how loud; soon: so many seconds ahead the next song is fetched
export const BREAK = { gap: 10, house: 'mu_club', vol: .45, soon: 25 };
export function evening() {
  let i = 0, on = false, t = 0; const E = { hold: false, get i() { return i; }, get on() { return on; }, get show() { return SHOWS[i]; }, get next() { return SHOWS[(i + 1) % SHOWS.length]; }, get song() { return on ? SHOWS[i].song : BREAK.house; }, get t() { return t; }, get left() { return on ? SHOWS[i].to - t : start() + BREAK.gap - t; }, get vol() { return on ? 1 : BREAK.vol; },
    get soon() { return E.left < BREAK.soon ? on ? BREAK.house : SHOWS[i].song : on ? null : SHOWS[i].song; },
    jump(n, s = null) { i = n; on = s !== null; t = on ? Math.max(SHOWS[i].from, s) : start(); },
    step(dt, rate, playing) { /* somebody has fired in here: it stands still, and goes on from the same second (bang.js) */ if (E.hold) return; t += dt * rate; const q = playing(E.song); if (q !== null && Math.abs(q - t) < 1.2) t = q; if (E.left > 0) return; if (on) { i = (i + 1) % SHOWS.length; on = false; t = start(); } else { on = true; t = SHOWS[i].from; } } };
  // the break before a number to the house's own tune runs straight into it
  const start = () => SHOWS[i].song === BREAK.house ? SHOWS[i].from - BREAK.gap : .15;
  t = start(); return E;
}
