// WHAT A BLOW ON SANTA SOUNDS LIKE (Colin, Dec 26: a toy hit him at the counter "and there was no noise"). One place for all of them, called at the moment it lands, whatever he is doing: standing, in the air, on a stool.
//   ouch(H, id, big, at)   id: the monster, or 'snow', 'glass'.  A fist under it, over it what the thing is made of; and now and then he says so himself (santa/voice.js)
// Through the game's own ears (assets/sound.js), never quieter for being far from the camera. Recorded sounds only, sources in audio/CREDITS.txt.
import { addSounds, say } from '../sound.js';
const n = (k, c) => Array.from({ length: c }, (_, i) => `${k}_${i + 1}`);
const SOUNDS = { one: { ow_fist: n('sa_fist', 4), ow_big: 'sa_fistbig', ow_thump: 'sa_thump', ow_wood: n('ms_woodstep', 2), ow_block: 'ms_block', ow_box: n('ms_box', 2), ow_tin: n('st_tin', 3), ow_spade: 'ms_spadehit', ow_snow: n('br_snow', 4), ow_wet: n('br_snowwet', 4), ow_sock: n('ms_sock', 2), ow_twigs: n('ms_twigs', 2), ow_glass: n('ms_clink', 3), ow_nylon: 'ms_belly' } };
// what it is made of: [sound, loudness, speed]
export const MADE = {
  present: [['ow_box', 1], ['ow_tin', .5, 1.2]], gnome: [['ow_spade', 1]], stocking: [['ow_sock', 1], ['ow_box', .6, 1.3]], wreath: [['ow_twigs', 1], ['ow_tin', .6, 1.1]], snake: [['ow_glass', 1], ['ow_twigs', .5, 1.4]],
  tree: [['ow_twigs', 1, .85], ['ow_glass', .6]], puffer: [['ow_nylon', 1]], nutcracker: [['ow_wood', 1, .8], ['ow_block', .8, 1.1]], snowman: [['ow_snow', 1, .8], ['ow_block', .7]], hollow: [['ow_snow', 1, .85], ['ow_nylon', .8, .8]],
  caroltall: [['ow_wood', 1, .8], ['ow_tin', .8, .7]], carolwireless: [['ow_wood', 1], ['ow_box', .8]], carollittle: [['ow_tin', 1, 1.3]], snow: [['ow_wet', 1]], glass: [['ow_glass', 1]],
};
export const OUCH = { fist: .75, big: 1, thump: .8, says: .7 };
addSounds('ouch', SOUNDS);
export function ouch(H, id, big) {
  big ? say(null, 'ow_big', OUCH.big, .9) : say(null, 'ow_fist', OUCH.fist); if (big) say(null, 'ow_thump', OUCH.thump);
  for (const [k, vol, rate] of MADE[String(id).replace(/_far$|\.weak$/, '')] || MADE.present) say(null, k, vol, rate);
  // on his feet the voice hears it by itself (F.sore), on a seat nobody else tells it
  if (H?.seat?.on && Math.random() < OUCH.says) window.VOICE?.say('hurt', true);
}
