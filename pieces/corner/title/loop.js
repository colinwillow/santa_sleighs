// The film while it loads. Everything about it is in film.js, a plain script in the head of the page, so that it comes before the game does.
//   loop(box)   puts it into box (or leaves it where it already plays). Returns what has to be called when the screen changes
export const loop = box => window.FILM ? window.FILM.put(box) : () => {};
