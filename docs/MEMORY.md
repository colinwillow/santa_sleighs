# MEMORY: how much the phone may hold (Dec 28, after the game crashed twice on Colin's iPhone)

**Budget on a phone: under 150 MB of pictures (textures) at every moment, loading included.** Too much, and Safari closes the page without a word.

**Before anything with a new texture is pushed:** `node tools/mem/gpu.mjs 'town=3&karen=1' --phone` (about a minute). It plays as his phone does (small sheets first, a tap, then the sharp ones) and prints pictures, buffers and sound every 5 s, the biggest by name, and the highest moment. Without `--phone` it measures a computer, where everything is sharp at once.

- 2048 x 2048 = 21 MB, with `{ type: T.UnsignedShort5551Type }` 10.7 MB; 1024 = 5.3 / 2.7 MB. Use the second for every picture without half-transparent parts.
- A set's `plates.webp` goes through `sheet()` (`pieces/corner/strips.js`). On a phone the small copy always stays, and the sharp one is only there for the sets that stand nearest, as many as fit under `SHEETS.most`. Nothing to do for new sets, but they need their `plates_s.webp` (`tools/small.py`, `ship.sh` does it).
- Load a picture when it is wanted, `dispose()` it when it is not (`assets/garage/undress.js` shows how).
- Sound: a minute in mono is 10 MB once unpacked. Every recording is unpacked only once, whoever asks (`assets/vitals.js`).
- Live numbers: `VITALS.tex`, `.buf`, `.rb`, `.audio` (MB), `VITALS.textures()`. `?lean=0` = as on a computer, `?lean=1` = as on a phone.
