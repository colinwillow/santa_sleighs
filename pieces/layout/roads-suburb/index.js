// ROADS: SUBURB STREET. Made by ../roads/suburb.js, sky by ../roads/sky.js. Doc: docs/areas/layout.md
import { suburb } from '../roads/suburb.js'; import { piece } from '../roads/ends.js';
export async function make(ctx = {}) { return piece(await suburb({ low: ctx.quality === 'LOW', rest: ctx.rest, all: ctx.showroom !== false }), ctx, { street: { eye: [-85, 4.5, 0], look: [-45, 2, 0] }, garden: { eye: [-30, 5, -4], look: [-42, 3, -20] }, bend: { eye: [55, 4.5, 45], look: [10, 2, 16] }, above: { eye: [-70, 40, 70], look: [0, 0, 15] } }); }
