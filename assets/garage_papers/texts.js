// What hangs and lies about in Santa's garage, in his own handwriting where it is his. plates.webp is printed from this by pages.mjs. The pages stand next to those of assets/read, which holds them up for him.
import { PAGES, SIZE } from '../read/texts.js';
export const TEXTS = {
  ga_list: { name: 'His list', paper: 'galist', wall: 1, body: ['Pants.', 'Other boot.', 'Hat. (look up)', 'Bag.', 'Work.'], sign: 'Do NOT sit down' },
  ga_list_2: { name: 'His list, the next sheet', paper: 'galist', wall: 1, body: ['Stop throwing the list away.', 'Pants.', 'See old list.'], sign: 'Same as yesterday' },
  ga_bill: { name: 'A bill he never opened', paper: 'gabill', head: 'FINAL NOTICE', sub: 'No. 14, we mean it this time', rows: [['Power, one milk pump', '61.20'], ['Power, all else', '.40'], ['Paper for notices 1 to 13', '2.60']], body: ['Whatever that machine is, please turn it off.'] },
  ga_award: { name: 'Employee of the month', paper: 'gaaward', wall: 1, head: 'EMPLOYEE OF THE MONTH', sub: 'Santa', rows: [['Chosen by', 'Santa'], ['Votes', '1'], ['For', 'being there']] },
};
Object.assign(PAGES, { ga_list: [0, 0, 512, 682], ga_list_2: [512, 0, 512, 682], ga_bill: [1024, 0, 512, 682], ga_award: [1536, 0, 512, 682], ga_cal_1: [0, 700, 512, 682], ga_cal_2: [512, 700, 512, 682], ga_photo: [1024, 700, 512, 682], ga_card: [1536, 700, 512, 682] });
Object.assign(SIZE, { galist: [.36, .48], gabill: [.33, .44], gaaward: [.36, .48] });
export { PAGES, SIZE };
