// THE NICE BASE: one 6 m cell of wall. A deck at 3 m, a snowy fence for cover with a gap to shoot from, two quilted banners outside.
import { THREE } from '../../_kit/kit.js';
import { Town, townLook } from '../../oldtown/_town/town.js';
import { wallCell, lantern } from '../_nice/nice.js';
export async function make(ctx = {}) { const root = new THREE.Group(), look = townLook(), F = new Town(ctx.seed ?? 31), lights = [], solids = []; wallCell(F, lights, solids, 0, { seed: ctx.seed ?? 0 }); lantern(F, lights, [0, 1.35, 1.1], { k: 1.15, r: 4.6 }); lights.push({ p: [0, 3.9, -.6], ch: 'wake', k: .5, r: 3.4 }); F.box(.07, .07, .5, 'iron', { at: [0, 2.14, .95], tint: 0xd0c8e0 }); root.add(F.mesh(look, lights, { ink: ctx.quality !== 'LOW' })); look.u.uWake.value = 1; return { root, moves: [], play() {}, tick() {}, hit() {}, solids, cell: [1, 1], look, dispose() { root.traverse(o => o.geometry && o.geometry.dispose()); look.dispose(); } }; }
