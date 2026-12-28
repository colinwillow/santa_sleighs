// KAREN 07, "Oh! And the recycling.": THE DOG fills the picture and stares at him, of her there is only the arm that holds it and the hand with the mug; she talks somewhere above (the producer, Dec 28: the look at the dog has to be meant)
import shot from './karen_07_dog.mjs';
export default { ...shot, tall: { aim: [-.12, .02] }, early: .3, move: [.08, 0, 0], cam: (t, F) => F.eyes({ back: .45, up: -.36, side: .0, look: [-.10, -.44], fov: 25 }) };
