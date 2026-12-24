// ROADS: OLD TOWN STREET. Made by ../roads/oldtown.js, sky by ../roads/sky.js. Doc: docs/areas/layout.md
import { oldtown } from '../roads/oldtown.js'; import { piece } from '../roads/ends.js';
export async function make(ctx = {}) { return piece(await oldtown({ low: ctx.quality === 'LOW', rest: ctx.rest }), ctx, { street: { eye: [-76, 8, 0], look: [-40, 6.4, 0] }, bend: { eye: [-22, 7, 1], look: [6, 4, 14] }, tower: { eye: [34, 4, 29.8], look: [60, 6, 29.8] }, above: { eye: [-60, 50, 80], look: [0, 0, 15] } }); }
