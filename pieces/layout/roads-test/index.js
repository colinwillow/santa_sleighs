// ROADS: HAIRPIN AND CROSSING. The kit and the builder: ../roads/roads.js, the numbers: ../roads/pieces.js. Doc: docs/areas/layout.md
import { roads, load } from '../roads/roads.js';
import { TEST } from '../roads/pieces.js';
export async function make(ctx = {}) { const low = ctx.quality === 'LOW'; await load(low); const W = roads(TEST, { low, margin: 40 }); return { root: W.root, moves: [], play() {}, tick() {}, hit() {}, solids: W.solids, mouths: [], views: { hairpin: { eye: [-48, 5, -51], look: [6, 1, -38] }, crossing: { eye: [-84, 5, 4], look: [-49, 4, -48] }, corner: { eye: [-96, 5, -39], look: [-95, 0, 0] }, run: { eye: [-104, 14, -14], look: [-4, 6, -68] } }, height: W.height, ownGround: true, dispose: W.dispose }; }
