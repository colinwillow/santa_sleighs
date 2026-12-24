// ROADS: A PART OF PLAN B. The kit and the builder: ../roads/roads.js, the numbers: ../roads/pieces.js. Doc: docs/areas/layout.md
import { roads, load, selfCull } from '../roads/roads.js';
import { TEST } from '../roads/pieces.js';
export async function make(ctx = {}) { const low = ctx.quality === 'LOW'; await load(low); const W = selfCull(roads(TEST, { low, margin: 40, gates: false })); return { root: W.root, moves: [], play() {}, tick() {}, hit() {}, solids: W.solids, mouths: [], views: { switchback: { eye: [-60, 5, 1], look: [-140, 0, 14] }, crossing: { eye: [97, 5, -2], look: [94, 4, 48] }, side: { eye: [0, 5, -34], look: [0, 1, 40] }, run: { eye: [150, 14, -4], look: [40, 7, 43] } }, height: W.height, ownGround: true, dispose: W.dispose }; }
