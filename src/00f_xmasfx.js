// ================================================================ CHRISTMAS COLOURS for the painted effect sheets (docs/areas/weapons_nice.md "Effects")
// The Cyanide sheets (images/fx/*.webp: melee swipes, dodges, skate jets, rocket jump, thrusters) are cyan, purple and pink. tools/fx_xmas.py paints a Christmas copy of each (x_<name>.webp: gold and red
// fire, snow, candy red); whoever loads one of them gets the copy. Switch: PLAYER & MOVES, CHRISTMAS EFFECTS (santa.xmasfx, after a reload), default ON; OFF = the old colours.
const XFX = { on: (() => { try { return localStorage.getItem('santa.xmasfx') !== '0'; } catch (e) { return true; } })(), n: 0,
  names: /(images|textures)\/fx\/(smash_swipe[23]?|smash_hit3?|smash_ring2|dodge_swirl|dodge2_dash|dodge2_kick|dodge2_flip|skate_jet|skate_sparks|skate_streaks|rocket_(?:flash|ring|rise)_g|thruster_(?:loop|boost|nozzle)|jet_(?:boot2?|burst|pack2?))\.webp/ };
if (XFX.on) THREE.TextureLoader.prototype.load = (f => function (url, ...a) { return f.call(this, typeof url === 'string' ? url.replace(XFX.names, (m, d, n) => { XFX.n++; return d + '/fx/x_' + n + '.webp'; }) : url, ...a); })(THREE.TextureLoader.prototype.load);
