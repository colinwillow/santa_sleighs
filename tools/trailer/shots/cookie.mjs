// CALM, CLOSE: the machine has dipped the cookie and puts it into the sleeping man's mouth
export default { q: 'garage=1', sec: 5, pre: 1, async warm(F) { F.run(14.6); F.note = [GARAGE.Q.him.mouth.toArray(), GARAGE.Q.him.front.toArray(), GARAGE.Q.t]; },
  cam(t, F) { const m = GARAGE.Q.him.mouth, x = m.x - .65 * (m.z < 7), z = m.z + 3.45 * (m.z < 7); F.m ??= [x, m.y, z]; const [a, b, c] = F.m, k = t * .03; return { at: [a + .75 - k, b + .12, c - 1.55 + k], look: [a + .02, b + .04, c], fov: 34 }; } };
