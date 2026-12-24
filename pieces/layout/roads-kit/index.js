// ROADS: EVERY PIECE. The kit and the builder: ../roads/roads.js, the numbers: ../roads/pieces.js. Doc: docs/areas/layout.md
import { roads, load, selfCull } from '../roads/roads.js';
import { ALL } from '../roads/pieces.js';
export async function make(ctx = {}) { const low = ctx.quality === 'LOW'; await load(low); const W = selfCull(roads(ALL, { low, margin: 40 })); return { root: W.root, moves: [], play() {}, tick() {}, hit() {}, solids: W.solids, mouths: [], views: { streets: { eye: [-194, 6, 14], look: [-144, 0, 82] }, ramp: { eye: [58, 14, -78], look: [43, 2, 12] }, run: { eye: [91, 14, 30], look: [208, 1, 29] }, gate: { eye: [186, 7, 44], look: [221, 5, 29] } }, height: W.height, ownGround: true, dispose: W.dispose }; }
