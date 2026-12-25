// THE TEMPLATE FOR A HOUSE ONE CAN WALK INTO. A house is four things that can be exchanged one by one:
//   plan      rooms, openings, doors, where the camera may stand: this file, plain numbers
//   furniture a list of things along the walls and in the room: tidy.js
//   person    who lives there, his clips, where he sleeps: sleeper.js, moves.py
//   reaction  what he does when he hears or sees somebody: temper.js
// Outside (outside.js) and inside (inside.js) share the axes: 0, 0 = the threshold of the front door, +z = towards the street, the house lies at -z. Inside y 0 is the floor, FL above the ground outside.
// Bigger inside than outside: only the hall is where it is seen to be. Rooms: [x0, x1, z0, z1]
export const FL = .4;
export const WALTER = {
  h: 3.4, door: { w: 1.6, h: 2.4 },
  rooms: { hall: [-1.6, 1.6, -3.4, 0], living: [-6.6, 5.6, -12.4, -3.4], back: [-6.6, -1.2, -17, -12.4] },
  // openings between two rooms: a = the one nearer to the street
  ways: [{ a: 'hall', b: 'living', x: 0, z: -3.4, w: 2.6, h: 2.75 }, { a: 'living', b: 'back', x: -3.6, z: -12.4, w: 1.7, h: 2.5 }],
  // doors to the outside: x, z inside; out = the same threshold seen from outside, face = which way one leaves
  outs: { front: { room: 'hall', x: 0, z: 0, out: [0, 0], face: 1 }, back: { room: 'back', x: -4.4, z: -17, out: [-2.4, -6.3], face: -1 } },
  // the outside: body, porch
  body: [-4.5, 4.5, -6.3, 0], porch: 2.2,
  couch: [3.2, -8.6], tv: [3.2, -3.82], table: [3.2, -7.02], tree: [4.55, -11.35], gift: [3.62, -10.95], stand: [3.02, -10.35], picture: [.5, 1.55, -12.4]
};
// which room a place lies in
export const roomAt = (p, x, z, m = 0) => { for (const n in p.rooms) { const [a, b, c, d] = p.rooms[n]; if (x > a - m && x < b + m && z > c - m && z < d + m) return n; } return null; };
