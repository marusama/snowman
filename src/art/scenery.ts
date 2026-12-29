import type * as Phaser from 'phaser';
import { ART_SCALE } from './pixelArt';

/**
 * Декорации, нарисованные кодом: небо, горы, лес, ёлки, подарки, огоньки.
 * Всё рисуется в «крупных пикселях» — в той же сетке, что и спрайты героев,
 * поэтому фон и персонажи выглядят единым пиксель-артом.
 */

export interface Point {
  x: number;
  y: number;
}

/** Размеры текстур в крупных пикселях: нужны и художнику, и тем, кто расставляет декорации. */
export const SCENERY = {
  sky: { width: 480, height: 270 },
  mountains: { width: 512, height: 100 },
  forest: { width: 512, height: 90 },
  abyss: { width: 8, height: 32 },
  moonHalo: { width: 96, height: 96 },
  largeGlow: { width: 48, height: 48 },
  bigTree: { width: 36, height: 54 },
  firs: [
    { width: 16, height: 26 },
    { width: 20, height: 32 },
  ],
  gift: { width: 12, height: 11, variants: 3 },
  post: { width: 6, height: 34 },
} as const;

class Painter {
  constructor(private readonly ctx: CanvasRenderingContext2D) {}

  rect(x: number, y: number, width: number, height: number, color: number, alpha = 1): void {
    this.ctx.globalAlpha = alpha;
    this.ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
    this.ctx.fillRect(x * ART_SCALE, y * ART_SCALE, width * ART_SCALE, height * ART_SCALE);
  }

  px(x: number, y: number, color: number, alpha = 1): void {
    this.rect(x, y, 1, 1, color, alpha);
  }
}

function paintTexture(
  scene: Phaser.Scene,
  key: string,
  size: { width: number; height: number },
  paint: (painter: Painter) => void,
): void {
  const texture = scene.textures.createCanvas(key, size.width * ART_SCALE, size.height * ART_SCALE)!;
  paint(new Painter(texture.getContext()));
  texture.refresh();
}

/** Повторяемый генератор случайных чисел: декорации каждый раз одинаковые. */
function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Пилообразная волна с периодом 1 и значениями 0…1 — из неё складываются горные хребты. */
function triangleWave(t: number): number {
  const phase = t - Math.floor(t);
  return 1 - Math.abs(phase * 2 - 1);
}

// --- Небо ---

/** Цвета неба сверху вниз: тёмная синева у зенита, светлая дымка у горизонта. */
const SKY_BANDS = [0x1c2f6b, 0x24408a, 0x2f55a4, 0x3f6dbb, 0x5486cf, 0x6f9fdd, 0x8db6e8];

/** Матрица упорядоченного дизеринга: переходы между полосами неба получаются «в шашечку». */
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function paintSky(painter: Painter): void {
  const { width, height } = SCENERY.sky;
  const bandHeight = Math.ceil(height / SKY_BANDS.length);
  const blendRows = 12;

  SKY_BANDS.forEach((color, i) => painter.rect(0, i * bandHeight, width, bandHeight, color));

  // Внизу каждой полосы подмешиваем следующую, всё гуще к границе.
  for (let i = 0; i < SKY_BANDS.length - 1; i++) {
    const boundary = (i + 1) * bandHeight;
    for (let row = 0; row < blendRows; row++) {
      const y = boundary - blendRows + row;
      const density = (row + 1) / (blendRows + 1);
      for (let x = 0; x < width; x++) {
        if ((BAYER[y % 4][x % 4] + 0.5) / 16 < density) painter.px(x, y, SKY_BANDS[i + 1]);
      }
    }
  }

  // Неподвижные звёзды — только в верхней, тёмной части неба.
  const random = seededRandom(2027);
  for (let i = 0; i < 150; i++) {
    const x = Math.floor(random() * width);
    const y = Math.floor(random() ** 1.6 * height * 0.58);
    painter.px(x, y, random() < 0.25 ? 0xfff3b0 : 0xffffff, 0.35 + random() * 0.6);
  }
}

function paintStar(painter: Painter): void {
  painter.rect(2, 0, 1, 5, 0xcfe3f5);
  painter.rect(0, 2, 5, 1, 0xcfe3f5);
  painter.rect(2, 1, 1, 3, 0xffffff);
  painter.rect(1, 2, 3, 1, 0xffffff);
}

function paintMoon(painter: Painter): void {
  const radius = 12;
  const center = 13.5;
  for (let y = 0; y < 28; y++) {
    for (let x = 0; x < 28; x++) {
      const distance = Math.hypot(x - center, y - center);
      if (distance > radius) continue;
      // Справа снизу лёгкая тень, чтобы диск не был плоским.
      const shaded = Math.hypot(x - center + 4, y - center + 4) > radius + 1.5;
      painter.px(x, y, shaded ? 0xe9dcae : 0xfff6d6);
    }
  }
  // Кратеры.
  painter.rect(8, 9, 3, 2, 0xe9dcae);
  painter.rect(15, 6, 2, 2, 0xe9dcae);
  painter.rect(12, 16, 4, 3, 0xe9dcae);
  painter.rect(18, 13, 2, 2, 0xe9dcae);
  painter.px(7, 15, 0xe9dcae);
}

/**
 * Широкий плавный ореол — для луны, костров и фонарей. Маленькое свечение огоньков,
 * растянутое до такого размера, выглядело бы квадратным.
 */
function paintHalo(painter: Painter, size: number, color: number, maxAlpha: number): void {
  const center = (size - 1) / 2;
  const levels = 10;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot(x - center, y - center) / (size / 2);
      if (distance >= 1) continue;
      // Яркость ступенями, а не плавно: ореол остаётся пиксельным.
      const level = Math.ceil((1 - distance) ** 2 * levels) / levels;
      painter.px(x, y, color, level * maxAlpha);
    }
  }
}

/** Мягкое круглое свечение: белое, красится нужным цветом и рисуется с наложением «сложение». */
function paintGlow(painter: Painter): void {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const distance = Math.hypot(x - 7.5, y - 7.5) / 8;
      const alpha = distance < 0.25 ? 0.6 : distance < 0.5 ? 0.32 : distance < 0.75 ? 0.14 : distance < 1 ? 0.05 : 0;
      if (alpha > 0) painter.px(x, y, 0xffffff, alpha);
    }
  }
}

// --- Дальние планы ---

function paintMountains(painter: Painter): void {
  const { width, height } = SCENERY.mountains;
  // Периоды всех волн делят ширину нацело, поэтому текстура стыкуется сама с собой.
  const ridge = (x: number) =>
    34 + 34 * triangleWave(x / 256 + 0.15) + 16 * triangleWave(x / 128 + 0.45) + 6 * triangleWave(x / 32 + 0.7);

  for (let x = 0; x < width; x++) {
    const top = height - Math.round(ridge(x));
    const rising = ridge(x + 1) > ridge(x);
    // Левый склон освещён луной, правый в тени.
    painter.rect(x, top, 1, height - top, rising ? 0x6189cd : 0x4f76bb);

    // Снежные шапки на высоких вершинах, с неровным нижним краем.
    const cap = Math.round((ridge(x) - 58) * 0.55 + 2 * triangleWave(x / 8));
    if (cap > 0) painter.rect(x, top, 1, cap, rising ? 0xf2f8ff : 0xcfe0f7);
  }
}

function paintForest(painter: Painter): void {
  const { width, height } = SCENERY.forest;
  const random = seededRandom(41);
  const groundLine = 46;

  // Два ряда ёлок: дальний светлее, ближний темнее. Ниже — сплошная стена леса.
  const rows = [
    { color: 0x4b74b4, snow: 0x86a9dc, count: 34, minHeight: 20, maxHeight: 38, base: groundLine - 4 },
    { color: 0x3a5f9e, snow: 0x7397cd, count: 30, minHeight: 16, maxHeight: 30, base: groundLine + 4 },
  ];

  for (const row of rows) {
    painter.rect(0, row.base, width, height - row.base, row.color);
    for (let i = 0; i < row.count; i++) {
      const center = Math.floor(((i + random() * 0.7) / row.count) * width);
      const treeHeight = Math.round(row.minHeight + random() * (row.maxHeight - row.minHeight));
      const halfBase = Math.round(treeHeight * 0.32);
      const snowy = random() < 0.6;

      for (let r = 0; r < treeHeight; r++) {
        // Ступенчатый силуэт: каждые несколько рядов крона чуть сужается, как ярусы ели.
        const step = 1 - ((r % 6) / 6) * 0.35;
        const half = Math.max(1, Math.round((halfBase * (r + 1) * step) / treeHeight));
        const y = row.base - treeHeight + r;
        // Рисуем дважды со сдвигом на ширину, чтобы дерево на стыке не обрезалось.
        for (const shift of [0, -width, width]) {
          painter.rect(center - half + shift, y, half * 2, 1, row.color);
          if (snowy && r % 6 === 0 && r > 0) painter.rect(center - half + shift, y, Math.max(1, half - 1), 1, row.snow);
        }
      }
      if (snowy) for (const shift of [0, -width, width]) painter.rect(center - 1 + shift, row.base - treeHeight, 2, 2, row.snow);
    }
  }
}

/** Затемнение внизу экрана: за ямой видно не фон, а тёмную пропасть. */
function paintAbyss(painter: Painter): void {
  const { width, height } = SCENERY.abyss;
  for (let y = 0; y < height; y++) {
    painter.rect(0, y, width, 1, 0x0d1836, Math.min(0.9, 0.3 + (y / height) * 0.8));
  }
}

// --- Ёлки ---

const FIR = { light: 0x2f9470, base: 0x1f7257, dark: 0x15513f, snow: 0xffffff, snowShade: 0xcfe3f5 };
const ORNAMENTS = [0xe63946, 0xfcbf49, 0x4cc9f0, 0xf72585];

interface FirOptions {
  tiers: number;
  trunkWidth: number;
  trunkHeight: number;
  /** Наряженная: звезда, шары и гирлянда вместо густого снега. */
  decorated: boolean;
  seed: number;
}

/** Рисует ель и возвращает точки, где на ней висят лампочки (в крупных пикселях текстуры). */
function paintFir(painter: Painter, size: { width: number; height: number }, options: FirOptions): Point[] {
  const { width, height } = size;
  const random = seededRandom(options.seed);
  const centerX = width / 2;
  const top = options.decorated ? 4 : 0;
  const crownBottom = height - options.trunkHeight - 1;
  const tierHeight = Math.floor((crownBottom - top) / options.tiers);
  const maxHalf = width / 2 - 1;
  const bulbs: Point[] = [];

  // Ствол и сугроб под ним.
  const trunkX = Math.round(centerX - options.trunkWidth / 2);
  painter.rect(trunkX, crownBottom, options.trunkWidth, options.trunkHeight + 1, 0x6b4226);
  painter.rect(trunkX + Math.ceil(options.trunkWidth / 2), crownBottom, Math.floor(options.trunkWidth / 2), options.trunkHeight + 1, 0x432818);
  painter.rect(trunkX - 3, height - 1, options.trunkWidth + 6, 1, FIR.snow);
  painter.rect(trunkX - 1, height - 2, options.trunkWidth + 2, 1, FIR.snow);

  /** Полуширина кроны в ряду `row` яруса `tier`. */
  const halfAt = (tier: number, row: number): number => {
    const endHalf = Math.round((maxHalf * (tier + 1)) / options.tiers);
    const startHalf = tier === 0 ? 1 : Math.round((maxHalf * tier) / options.tiers / 2);
    return Math.round(startHalf + ((endHalf - startHalf) * row) / (tierHeight - 1));
  };

  for (let tier = 0; tier < options.tiers; tier++) {
    const tierTop = top + tier * tierHeight;

    for (let row = 0; row < tierHeight; row++) {
      const half = halfAt(tier, row);
      const y = tierTop + row;
      for (let x = centerX - half; x < centerX + half; x++) {
        const side = (x - centerX + 0.5) / half;
        let color = side < -0.35 ? FIR.light : side > 0.45 ? FIR.dark : FIR.base;
        // Нижний край яруса в тени — так ярусы читаются по отдельности.
        if (row === tierHeight - 1) color = FIR.dark;
        painter.px(x, y, color);
      }
      // Снег на левом, «лунном» склоне.
      if (row % 2 === 0) painter.px(centerX - half, y, row === 0 ? FIR.snow : FIR.snowShade);
    }

    // Снег на лапах яруса: у простой ёлки густо, у наряженной чуть-чуть.
    const edgeHalf = halfAt(tier, tierHeight - 1);
    const snowLength = Math.round(edgeHalf * (options.decorated ? 0.5 : 1.1));
    for (let i = 0; i < snowLength; i++) {
      const x = centerX - edgeHalf + i;
      painter.px(x, tierTop + tierHeight - 2, FIR.snow);
      if (i % 2 === 0) painter.px(x, tierTop + tierHeight - 1, FIR.snowShade);
    }

    if (!options.decorated) continue;

    // Гирлянда наискосок через ярус и лампочки на ней.
    const fromRow = Math.floor(tierHeight * 0.35);
    const toRow = tierHeight - 3;
    const fromX = centerX - halfAt(tier, fromRow) + 1;
    const toX = centerX + halfAt(tier, toRow) - 2;
    const steps = toX - fromX;
    for (let i = 0; i <= steps; i++) {
      const y = tierTop + Math.round(fromRow + ((toRow - fromRow) * i) / steps);
      painter.px(fromX + i, y, 0xb9942f);
    }
    const bulbCount = 2 + tier;
    for (let i = 0; i < bulbCount; i++) {
      const t = (i + 0.5) / bulbCount;
      bulbs.push({ x: Math.round(fromX + steps * t), y: tierTop + Math.round(fromRow + (toRow - fromRow) * t) });
    }

    // Шары.
    for (let i = 0; i <= tier; i++) {
      const row = Math.floor(tierHeight * 0.45 + random() * (tierHeight * 0.5 - 3));
      const half = halfAt(tier, row);
      const x = Math.round(centerX - half + 2 + random() * (half * 2 - 6));
      const y = tierTop + row;
      painter.rect(x, y, 2, 2, ORNAMENTS[Math.floor(random() * ORNAMENTS.length)]);
      painter.px(x, y, 0xffffff, 0.8);
    }
  }

  if (options.decorated) {
    // Звезда на макушке — тоже светится.
    painter.rect(centerX - 1, 0, 2, 5, 0xfcbf49);
    painter.rect(centerX - 3, 1, 6, 2, 0xfcbf49);
    painter.rect(centerX - 1, 1, 2, 2, 0xfff3b0);
    bulbs.unshift({ x: centerX - 0.5, y: 1.5 });
  } else {
    painter.rect(centerX - 1, 0, 2, 2, FIR.snow);
  }

  return bulbs;
}

// --- Мелочи ---

const GIFT_COLORS = [
  { box: 0xd62839, shade: 0x9d1c2b, ribbon: 0xfcbf49 },
  { box: 0x3a86ff, shade: 0x2a62c4, ribbon: 0xffffff },
  { box: 0x2a9d6a, shade: 0x1c7550, ribbon: 0xe63946 },
];

function paintGift(painter: Painter, variant: number): void {
  const { box, shade, ribbon } = GIFT_COLORS[variant];
  painter.rect(0, 3, 12, 2, box);
  painter.rect(1, 5, 10, 6, box);
  painter.rect(9, 5, 2, 6, shade);
  painter.rect(1, 10, 10, 1, shade);
  painter.rect(5, 3, 2, 8, ribbon);
  // Бант.
  painter.rect(3, 1, 2, 2, ribbon);
  painter.rect(7, 1, 2, 2, ribbon);
  painter.rect(5, 2, 2, 1, ribbon);
}

/** Столбик для гирлянды: полосатый, как леденец, с золотым шаром. */
function paintPost(painter: Painter): void {
  const { height } = SCENERY.post;
  painter.rect(1, 1, 4, 2, 0xfcbf49);
  painter.rect(2, 0, 2, 4, 0xfcbf49);
  painter.px(2, 1, 0xfff3b0);
  for (let y = 4; y < height; y++) {
    for (let x = 2; x < 4; x++) painter.px(x, y, Math.floor((y + x) / 3) % 2 === 0 ? 0xe63946 : 0xffffff);
  }
  painter.rect(1, height - 1, 4, 1, 0xffffff);
}

/**
 * Создаёт все текстуры декораций. Возвращает точки лампочек на большой ёлке —
 * они нужны, чтобы зажечь на ней огоньки.
 */
export function createSceneryTextures(scene: Phaser.Scene): { bigTreeBulbs: Point[] } {
  paintTexture(scene, 'sky', SCENERY.sky, paintSky);
  paintTexture(scene, 'star', { width: 5, height: 5 }, paintStar);
  paintTexture(scene, 'moon', { width: 28, height: 28 }, paintMoon);
  paintTexture(scene, 'moon-halo', SCENERY.moonHalo, (painter) => paintHalo(painter, SCENERY.moonHalo.width, 0xcfe0ff, 0.5));
  paintTexture(scene, 'glow-large', SCENERY.largeGlow, (painter) => paintHalo(painter, SCENERY.largeGlow.width, 0xffffff, 0.7));
  paintTexture(scene, 'glow', { width: 16, height: 16 }, paintGlow);
  paintTexture(scene, 'mountains', SCENERY.mountains, paintMountains);
  paintTexture(scene, 'forest', SCENERY.forest, paintForest);
  paintTexture(scene, 'abyss', SCENERY.abyss, paintAbyss);

  SCENERY.firs.forEach((size, i) => {
    paintTexture(scene, `fir-${i}`, size, (painter) =>
      paintFir(painter, size, { tiers: 3, trunkWidth: 2, trunkHeight: 3, decorated: false, seed: 7 + i }),
    );
  });

  let bigTreeBulbs: Point[] = [];
  paintTexture(scene, 'tree', SCENERY.bigTree, (painter) => {
    bigTreeBulbs = paintFir(painter, SCENERY.bigTree, { tiers: 4, trunkWidth: 4, trunkHeight: 4, decorated: true, seed: 12 });
  });

  for (let variant = 0; variant < SCENERY.gift.variants; variant++) {
    paintTexture(scene, `gift-${variant}`, SCENERY.gift, (painter) => paintGift(painter, variant));
  }
  paintTexture(scene, 'post', SCENERY.post, paintPost);

  return { bigTreeBulbs };
}
