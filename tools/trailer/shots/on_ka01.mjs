// santa_ka01, already moving in picture 1 and still moving in the last (Colin, Dec 28): she bobs from the start, the lens drifts round her
import shot from './santa_ka01.mjs';
export default { ...shot, early: .4, move: [.07, 0, .03],
  each(t, F) { F.say(t); F.K.bob = 1.2; F.K.gaze = t > 1.1 && t < 2.9 ? F.V(F.P.pos.x + .5, 2.6, F.P.pos.z) : null; } };
