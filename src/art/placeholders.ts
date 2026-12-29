import type { Palette, PixelSprite } from './pixelArt';

/**
 * Временная пиксельная графика. Спрайты нарисованы в сетке 16×16 (снеговик 16×24)
 * и выводятся с увеличением ×2, поэтому клетка уровня занимает 32×32 px.
 */

const SNOWMAN_PALETTE: Palette = {
  O: 0x5c7399, // контур
  W: 0xffffff, // снег
  S: 0xcfe3f5, // тень на снегу
  R: 0xd62839, // шарф
  K: 0x1b1b1b, // глаза и пуговицы
  C: 0xf77f00, // морковка
};

/** Снеговик смотрит вправо; влево — зеркальным отражением. */
export const SNOWMAN: PixelSprite = {
  palette: SNOWMAN_PALETTE,
  rows: [
    '......OOOO......',
    '....OOWWWWOO....',
    '...OWWWWWWWWO...',
    '...OWWWKWWKWO...',
    '...OWWWWWWWWCCC.',
    '...OWWWWWWWWO...',
    '....OSWWWWSO....',
    '...ORRRRRRRRO...',
    '..OWWRRWWWWWWO..',
    '..OWWRRWWKWWWO..',
    '..OWWWWWWWWWWO..',
    '..OWWWWWWKWWWO..',
    '..OSWWWWWWWWSO..',
    '...OSWWWWWWSO...',
    '..OOWWWWWWWWOO..',
    '.OWWWWWWWWWWWWO.',
    'OWWWWWWWWWWWWWWO',
    'OWWWWWWWWKWWWWWO',
    'OWWWWWWWWWWWWWWO',
    'OWWWWWWWWWWWWWWO',
    'OSWWWWWWWWWWWWSO',
    'OSSWWWWWWWWWWSSO',
    '.OSSSWWWWWWSSSO.',
    '..OOOOOOOOOOOO..',
  ],
};

/** Заменяет отдельные ряды спрайта — так удобно делать вариации и кадры анимации. */
function withRows(rows: string[], changes: Record<number, string>): string[] {
  return rows.map((row, y) => changes[y] ?? row);
}

const BUCKET_PALETTE: Palette = {
  N: 0x5a6478, // тёмный металл
  M: 0x8d99ae, // металл
  L: 0xbfc8d6, // блик
};

/** Снеговик с ведром на голове. */
export const SNOWMAN_WITH_BUCKET: PixelSprite = {
  palette: { ...SNOWMAN_PALETTE, ...BUCKET_PALETTE },
  rows: withRows(SNOWMAN.rows, {
    0: '.....NLLMMN.....',
    1: '....NLLMMMMN....',
    2: '...NNNNNNNNNN...',
  }),
};

/** Ведро, лежащее на уровне. */
export const BUCKET: PixelSprite = {
  palette: BUCKET_PALETTE,
  rows: [
    '................',
    '................',
    '.....NNNNNN.....',
    '...NN......NN...',
    '..N..........N..',
    '..NNNNNNNNNNNN..',
    '..NLLMMMMMMMMN..',
    '..NLLMMMMMMMMN..',
    '...NLLMMMMMMN...',
    '...NLLMMMMMMN...',
    '...NLLMMMMMMN...',
    '....NLLMMMMN....',
    '....NLLMMMMN....',
    '....NLLMMMMN....',
    '....NNNNNNNN....',
    '................',
  ],
};

export const SNOWBALL: PixelSprite = {
  palette: { W: 0xffffff, S: 0xcfe3f5 },
  rows: ['.WW.', 'WWWW', 'WWSW', '.SS.'],
};

/** Один белый пиксель для частиц. */
export const PIXEL: PixelSprite = {
  palette: { W: 0xffffff },
  rows: ['W'],
};

/** Письмо Санте. */
export const LETTER: PixelSprite = {
  palette: { O: 0x9aa5b8, W: 0xffffff, R: 0xd62839 },
  rows: ['OOOOOOOO', 'OWOWWOWO', 'OWWOOWWO', 'OWWRRWWO', 'OWWWWWWO', 'OOOOOOOO'],
};

const COAL_ROWS = [
  '................',
  '.......Y........',
  '......YOY.......',
  '....KKOOOKKK....',
  '...KDDKOKDDDK...',
  '..KDDDDKDDDDDK..',
  '..KDWWDDDWWDDK..',
  '.KDDWPDDDWPDDDK.',
  '.KDDDDDDDDDDDDK.',
  '.KDODDDDDDDDODK.',
  '.KDOODDKKDDOODK.',
  '.KDDODDDDDDODDK.',
  '..KDDDDDDDDDDK..',
  '...KKDDDDDDKK...',
  '....KKKKKKKK....',
  '...KK......KK...',
];

const COAL_PALETTE: Palette = {
  K: 0x2b2330, // контур
  D: 0x4a3b47, // уголь
  O: 0xf77f00, // жар
  Y: 0xffd166, // язычок пламени
  W: 0xffffff, // белки глаз
  P: 0x1b1b1b, // зрачки
};

/** Уголёк, два кадра ходьбы. Смотрит вправо. */
export const COAL: PixelSprite[] = [
  { palette: COAL_PALETTE, rows: COAL_ROWS },
  {
    palette: COAL_PALETTE,
    rows: withRows(COAL_ROWS, {
      1: '........Y.......',
      2: '......OYO.......',
      15: '....KK....KK....',
    }),
  },
];

const CAMPFIRE_PALETTE: Palette = {
  R: 0xd62828, // край пламени
  O: 0xf77f00,
  Y: 0xfcbf49,
  W: 0xfff3b0, // сердцевина
  L: 0x6b4226, // полено
  D: 0x432818, // тень полена
};

const CAMPFIRE_ROWS = [
  '................',
  '................',
  '.......R........',
  '......RR........',
  '......ROR.......',
  '.....ROOR..R....',
  '....RROYOR.R....',
  '....ROYYOORR....',
  '...RROYYYOOR....',
  '...ROYYWYYOR....',
  '...ROYWWWYOR....',
  '...ROYWWWYOR....',
  '....ROYWYOR.....',
  '..DLLLOYOLLLD...',
  '.DLLDLLLLLDLLD..',
  '..DDDDDDDDDDD...',
];

/** Костёр, четыре кадра: меняются только языки пламени, поленья на месте. */
export const CAMPFIRE: PixelSprite[] = [
  { palette: CAMPFIRE_PALETTE, rows: CAMPFIRE_ROWS },
  {
    palette: CAMPFIRE_PALETTE,
    rows: withRows(CAMPFIRE_ROWS, {
      2: '................',
      3: '........R.......',
      4: '.......RR.......',
      5: '...R...ROR......',
      6: '...R..ROYOR.....',
      7: '...RRROYYOR.....',
      8: '...ROOYYYORR....',
    }),
  },
  {
    palette: CAMPFIRE_PALETTE,
    rows: withRows(CAMPFIRE_ROWS, {
      0: '........Y.......',
      2: '......R.........',
      3: '......RR........',
      4: '.....ROR........',
      5: '.....ROOR.......',
      6: '....ROOYOR......',
      7: '...RROYYORR.....',
      8: '...ROYYYYOR.....',
    }),
  },
  {
    palette: CAMPFIRE_PALETTE,
    rows: withRows(CAMPFIRE_ROWS, {
      1: '....Y...........',
      2: '................',
      3: '.........R......',
      4: '.....R..RR......',
      5: '.....RR.ROR.....',
      6: '....ROR.ROOR....',
      7: '....ROORROYOR...',
      8: '...RROYYOYYOR...',
    }),
  },
];

const LANTERN_ROWS = [
  '................',
  '......DDDD......',
  '.....DDDDDD.....',
  '.....DGGGGD.....',
  '.....DGGGGD.....',
  '.....DGGGGD.....',
  '.....DGGGGD.....',
  '.....DDDDDD.....',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.......PP.......',
  '.....PPPPPP.....',
];

const LANTERN_PALETTE: Palette = {
  D: 0x2b2330, // корпус
  G: 0x3d4d66, // тёмное стекло
  P: 0x5a6478, // столб
  Y: 0xfcbf49, // свет
  W: 0xfff3b0, // пламя
};

/** Фонарь — контрольная точка. Два кадра: погашен и горит. */
export const LANTERN: PixelSprite[] = [
  { palette: LANTERN_PALETTE, rows: LANTERN_ROWS },
  {
    palette: LANTERN_PALETTE,
    rows: withRows(LANTERN_ROWS, {
      3: '.....DYYYYD.....',
      4: '.....DYWWYD.....',
      5: '.....DYWWYD.....',
      6: '.....DYYYYD.....',
    }),
  },
];

/**
 * Санта стоит на финише и смотрит влево, навстречу герою. Он в полтора раза
 * крупнее снеговика: 24×36 против 16×24.
 */
export const SANTA: PixelSprite = {
  palette: {
    R: 0xd62839, // шуба
    D: 0x9d1c2b, // тень на шубе
    W: 0xffffff, // мех и борода
    C: 0xcfe3f5, // тень на меху
    S: 0xf2c6a0, // лицо
    N: 0xe89a8a, // нос и щека
    K: 0x1b1b1b, // глаза и сапоги
    B: 0x2b2330, // ремень
    Y: 0xfcbf49, // пряжка
    M: 0x1f7257, // рукавицы
  },
  rows: [
    '................WWW.....',
    '...............WWWWW....',
    '.........RRRRRRRWWWW....',
    '.......RRRRRRRRRRWW.....',
    '......RRRRRRRRRRRD......',
    '.....RRRRRRRRRRRRD......',
    '.....RRRRRRRRRRRDD......',
    '....WWWWWWWWWWWWWWW.....',
    '....WWWWWWWWWWWWWCC.....',
    '.....SSSSSSSSSSSSW......',
    '.....SSKSSSSKSSSSW......',
    '.....SSKSSSSKSSSSW......',
    '...NNSSSSSSSSSSSSW......',
    '...NNNSSSSSSNNSSWW......',
    '....WWWWWWWWWWWWWW......',
    '...WWWWWWSSWWWWWWWW.....',
    '...WWWWWWWWWWWWWWWW.....',
    '..RRWWWWWWWWWWWWWWRR....',
    '.RRRRWWWWWWWWWWWWRRRR...',
    '.RRRRRWWWWWWWWWWRRRRD...',
    'RRRRRRRWWWWWWWWRRRRRD...',
    'RRRRRRRRWWWWWWRRRRRRDD..',
    'RRRRRRRRRRWWRRRRRRRRDD..',
    'RRRRRRRRRRRRRRRRRRRRDD..',
    'WWWRRRRRRRRRRRRRRRRWWW..',
    'MMMBBBBBBBYYYBBBBBBMMM..',
    'MMMBBBBBBBYBYBBBBBBMMM..',
    '.MMBBBBBBBYYYBBBBBBMM...',
    '...RRRRRRRRRRRRRRRD.....',
    '...RRRRRRRRRRRRRRRD.....',
    '..WWWWWWWWWWWWWWWWCC....',
    '..WWWWWWWWWWWWWWWCCC....',
    '....RRRRRR..RRRRRD......',
    '....RRRRRR..RRRRRD......',
    '..KKKKKKKK.KKKKKKKK.....',
    '..KKKKKKKK.KKKKKKKK.....',
  ],
};

const GROUND_PALETTE: Palette = {
  W: 0xffffff, // снег
  S: 0xcfe3f5, // тень под снегом
  G: 0x4a5d7a, // мёрзлая земля
  D: 0x3d4d66, // камешки
};

const SNOW_TILE: PixelSprite = {
  palette: GROUND_PALETTE,
  rows: [
    'WWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWW',
    'WWWWWWWWWWWWWWWW',
    'WWWWSWWWWWWWSWWW',
    'SWWSSSWWWSWSSSWW',
    'SSSSGSSWSSSSGSSS',
    'GSSGGGSSSGGGGGSG',
    'GGGGGGGSGGGGGGGG',
    'GGGDGGGGGGGGDGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGDGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GDGGGGGGGGGGGDGG',
    'GGGGGGDDGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGGGGDGGGGG',
  ],
};

const GROUND_TILE: PixelSprite = {
  palette: GROUND_PALETTE,
  rows: [
    'GGGGGGGGGGGGGGGG',
    'GGDGGGGGGGGGGGGG',
    'GGGGGGGGGGDDGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGDGGGGGGGGG',
    'GGGGGGGGGGGGGGDG',
    'GGGGGGGGGGGGGGGG',
    'GDDGGGGGGGGGGGGG',
    'GGGGGGGGGDGGGGGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGDGGGGGGGGGGG',
    'GGGGGGGGGGGGDDGG',
    'GGGGGGGGGGGGGGGG',
    'GGGGGGGDGGGGGGGG',
    'GDGGGGGGGGGGGGGG',
    'GGGGGGGGGGGGGGGG',
  ],
};

const BRICK_TILE: PixelSprite = {
  palette: {
    H: 0xdff3fb, // блик
    I: 0x8ecae6, // лёд
    B: 0x5fa8d3, // тёмный лёд
    E: 0x3f7fa8, // тень по краю
  },
  rows: [
    'HHHHHHHHHHHHHHHB',
    'HIIIIIIIIIIIIIBE',
    'HIHHHIIIIIIIIIBE',
    'HIHIIIIIIIIIIIBE',
    'HIIIIIIIIIIIIIBE',
    'HIIIIIIIIIIIIIBE',
    'HIIIIIIIIIIIIIBE',
    'HIIIIIIIIIIIIIBE',
    'HIIIIIIIIIIIIIBE',
    'HIIIIIIIIIIIIIBE',
    'HIIIIIIIIIIIIIBE',
    'HIIIIIIIIIIIIIBE',
    'HIIIIIIIIIIIBIBE',
    'HIIIIIIIIIBBBIBE',
    'HBBBBBBBBBBBBBBE',
    'BEEEEEEEEEEEEEEE',
  ],
};

/** Порядок клеток совпадает с индексами `Tile` в описании уровня. */
export const TILESET: PixelSprite[] = [SNOW_TILE, GROUND_TILE, BRICK_TILE];
