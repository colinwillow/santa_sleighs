// Where somebody small stands and small things lie: on the snow, not in it. Places with low snow that Santa wades through say how high it lies (S.stand, place/lot.js), everywhere else it is measured on the snow that is drawn (top.js).
import { top } from '../top.js';
export const floor = (S, x, z, g) => S.stand ? S.stand(x, z) : top(S, x, z, g);
