// What the pictures of tools/load_pics.mjs show.
export const SCENES = {
  // waiting at the bus stop, dragging the sack home: load_stage.js, each in its three stages. f = the dead tube lit for a moment, sack = something pushes from inside
  ...Object.fromEntries([1, 2, 3].flatMap(n => Object.entries({ stop: { p: [[-.20, .82, -1.35], [-1.60, 1.47, -4], 84], roll: -.30, q: 60, near: { f: [.055, .10], sack: [0, .74, .34, 1] } }, drag: { p: [[.6, .4, -.6], [-.8, 1.75, -4.5], 84], roll: -.17, q: 58, near: { f: [.055, .10], sack: [.50, .48, .66, .80] } } }).map(([k, v]) => [k + n, { url: 'street.html?title=1', wait: .1, js: `window.ST = await (await import('./tools/load_stage.js')).stage('${k}', ${n})`, last: "ST.bulge(0)", on: `ST.tube(0); ST.before(); return { f: () => { ST.tube(1); return () => ST.tube(0); }${n > 1 ? ", sack: () => { ST.bulge(1); return () => ST.bulge(0); }" : ''} }`, marks: 'return ST.spots()', q: 52, near: { f: [.055, .10] }, ...v }]))),
  // the diner = the first shot of that place, as the game itself sets it up (pieces/corner/title/first.js): the page is held in the moment before the picture melts into it; the dying E once dark, once bright
  diner: { url: 'street.html?layout=diner_lot&fight=1', first: 1, on: "const u=[];FIRST.house.parts.sign.traverse(o=>{const v=o.material?.uniforms?.uL?.value;if(v&&!u.includes(v))u.push(v)});const set=k=>{for(const v of u)v[3]=k};set(0);return ()=>set(1)", q: 64 },
};
// the street: the sack in his fist
SCENES.street = { url: 'street.html?town=2&at=street', first: 1, q: 60 };
SCENES.street_plow = { ...SCENES.street, url: 'street.html?town=2&at=street&plow=1' };
// the start: he comes down the street towards us (pieces/corner/title/walk.js)
SCENES.start = { url: 'street.html?start=1', first: 1, q: 66 };
// asleep in the chair
SCENES.garage = { url: 'street.html?garage=1', first: 1, q: 62 };
SCENES.diner_town = { ...SCENES.diner, url: 'street.html?town=1&at=diner' };
