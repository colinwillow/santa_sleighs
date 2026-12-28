// THE KINDS OF ROAD and the numbers of the ground, for every area. Metres. No pictures in here.
// w: how wide (else the road's own); ice: slippery; high: a bridge, the ground stays down there; rise: how steeply the ground may go up beside it; bump: [how high, how long] waves in it; grip, drag: how it holds and what it costs; push: at least so fast at the end of a ramp; paint: 1 asphalt under snow, 2 ice, 4 forest track, 5 planks
export const KINDS = {
  street: { name: 'street', w: 7.4, paint: 1 }, forest: { name: 'forest', w: 6.8, paint: 1 }, mountain: { name: 'mountain', w: 7, paint: 1, rise: 1.15 }, track: { name: 'track', w: 5.2, paint: 4, bump: [.32, 14], drag: .12 },
  ice: { name: 'ice', w: 12, paint: 2, ice: 1 }, river: { name: 'river', w: 14, paint: 2, ice: 1, rise: 1.9 }, bridge: { name: 'bridge', w: 6.4, paint: 5, high: 1 }, ramp: { name: 'ramp', w: 6, paint: 5, push: 16.5 }, landing: { name: 'landing', w: 9, paint: 5 } };
// cell: metres between two heights; rise, fall: how steeply it goes up and down beside a road, flat: how far it stays level; bank, high: the snow bank; rim, wall: the edge of the world goes up, over so many metres, so high
export const LAND = { cell: 4, rise: .95, fall: .85, flat: 4.6, bank: 1.5, high: .6, rim: 44, wall: 46 };
