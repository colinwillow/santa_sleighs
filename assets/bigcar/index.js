// THE BIG CAR: what unfolds out of the rusty wagon (docs/BIGCAR.md). A set of its own, because it has its own painted sheet (plates.webp, cut from images/feedback/push/big/plates_big.jpg, 4 x 4 squares). The model: ../cars/big.js, the run: ../cars/drive/bigrun.js
import { bigItem } from '../cars/big.js';
import { TINKER } from '../cars/models.js';
import { jet, shelf } from './parts.js';
export default { title: 'The big car', plates: 'plates.webp', items: [bigItem(TINKER),
  { id: 'jet', title: 'Round engine out of the rear fender', size: [.95, .95, 1.4], build: P => jet(P, { y: .46 }) },
  { id: 'shelf', title: 'The shelf behind the hatch', size: [1.4, 1.1, .5], build: P => shelf(P) }] };
