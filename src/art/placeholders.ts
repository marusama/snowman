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
