// THE END: the neon sign over the street, the harmless ending: the G in NIGHT fails (the title's own joke, called on cue). The camera creeps back
export default { q: 'title=1&clean=1', sec: 7, pre: 1.5, async warm(F) { F.run(3); },
  each(t) { if (Math.round(t * 30) === 66) TITLE.joke.now(); },
  cam(t, F) { const k = t * .06; return { at: [-.5, 2.6, 3.4 + k], look: [-.75, 4.55, -7.7], fov: 44 }; } };
