// EVERYTHING THAT CAN BE READ. Change a text here, then run  node assets/finds/pages.mjs  and the pages are printed again.
// Nothing here decides the story: some are only silly, a few hint that somebody else is doing Christmas now. All names are invented.
export const TEXTS = {
  newspaper: {
    title: 'The Lower Holly Lamp', line: 'Evening edition. Two cents, or something of equal weight.',
    head: 'SNOWMAN ON FERN STREET HAS TURNED AROUND AGAIN',
    body: ['The inflatable snowman outside number 14 was facing the road on Monday and the house on Tuesday, neighbours report.',
      '"He is not plugged in," said the owner, Dot Perriwick. "He has not been plugged in since the wedding."',
      'The council asks residents not to wave.'],
    side: 'NIGHT WORK', sideBody: ['The old works on the hill is taking on staff again. Nobody we asked knows who owns it.', 'Bring gloves. You will be given a number. You will not need your name.'],
    ads: ['FOR SALE: sleigh bell. Rings by itself. Free. Please.', 'LOST: husband, answers to Gary. Finder may keep Gary. I want the sled back.', 'WEATHER: Snow. Then the other snow.'],
  },
  letter: {
    to: 'Santa', from: 'N. Bram, Fern Street 9, upstairs',
    body: ['Dear Santa,', 'I was good this year. The thing with the fish was Martin.', 'I would like a bike, and I would like it if you came yourself this time. Last year somebody else was in your coat. He did not eat the cookies. He counted them.', 'Mom says I dreamed it. But there is one stair less now.'],
    sign: 'Nellie Bram, 7 and a half', ps: 'PS: The milk is for you. Drink it, so I know.',
  },
  matchbook: { front: 'THE STUCK CHIMNEY', sub: 'Bar and grill. Open until it isn\'t.', inside: 'If the carol singers know your name, do NOT open. G.' },
  cassette: { a: 'CAROLS (slow)', b: 'Do not play side B backwards. It already is.' },
  globe: { plate: 'A HAPPY PLACE', under: 'Contents: water, snow, one family. Do not shake after 8 pm.' },
  keys: { tag: ['9', 'back door', 'cellar', 'other cellar'] },
  photo: { back: ['Christmas, the year of the big snow.', 'Me, Ruth, the twins.', 'We only laid the table for four.'] },
  sweater: { label: 'Hand wash only. Made by Gran, with love and some of the cat.' },
  tin: { lid: 'Seven left. I counted. So did something else.' },
  milk: { note: ['Two quarts, please. And stop whistling at 4 in the morning.', 'That isn\'t me.  Your milkman'] },
  list: { title: 'NAUGHTY', page: 'Sheet 4,117. Letter C.', rows: [['Cabb, Otto', 'Wrapped nothing. Told nobody.'], ['Clamm, Gerda', 'Gave a gift back to the giver.'], ['Claus, S.', ''], ['Cobb, Martin', 'The thing with the fish.'], ['Crimp, Ida', 'Sang before December.'], ['Cudd, the twins', 'Both of them know.']], crossed: 2, by: 'dealt with' },
  calendar: { title: 'So many sleeps left', open: 24 },
  drawing: { title: 'MY STREET', by: 'by Nellie', me: 'me', extra: 'this one is new' },
  channel: { a: 'CHANNEL 9', b: 'is them. Do not hum along.' },
  mouse: { belly: 'WIND 3 TIMES. NOT 4.' },
};
