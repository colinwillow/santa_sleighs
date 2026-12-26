// THE BIG CAR: what unfolds out of the rusty wagon (docs/BIGCAR.md). A set of its own, because it has its own painted sheet (plates.webp, cut from images/feedback/push/big/plates_big.jpg, 4 x 4 squares). The model: ../cars/big.js, the run: ../cars/drive/bigrun.js
import { bigItem } from '../cars/big.js';
import { TINKER } from '../cars/models.js';
export default { title: 'The big car', plates: 'plates.webp', items: [bigItem(TINKER)] };
