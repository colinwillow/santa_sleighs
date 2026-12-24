// ROADS: ONE FINISHED HAIRPIN. Made by ../roads/hairpin.js. Doc: docs/areas/layout.md
import { hairpin } from '../roads/hairpin.js'; import { piece } from '../roads/ends.js';
export async function make(ctx = {}) { return piece(await hairpin({ low: ctx.quality === 'LOW', rest: ctx.rest }), ctx, { street: { eye: [-96, 9, -24], look: [-20, 5, -23] }, bend: { eye: [6, 9, -27], look: [24, 2, 8] }, down: { eye: [27, 5, 12], look: [-30, 1, 26] }, above: { eye: [-60, 60, 90], look: [0, 0, 0] } }); }
