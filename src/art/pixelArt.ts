import type * as Phaser from 'phaser';

/** Символ в строке спрайта → цвет 0xRRGGBB. Точка всегда означает прозрачный пиксель. */
export type Palette = Record<string, number>;

/** Спрайт, записанный текстом: одна строка — один ряд пикселей. */
export interface PixelSprite {
  rows: string[];
  palette: Palette;
}

/** Во сколько раз увеличивается каждый нарисованный пиксель на экране. */
export const ART_SCALE = 2;

function validate(key: string, sprite: PixelSprite): void {
  const width = sprite.rows[0].length;
  sprite.rows.forEach((row, y) => {
    if (row.length !== width) {
      throw new Error(`Спрайт «${key}»: ряд ${y} длиной ${row.length}, ожидалось ${width}`);
    }
    for (const char of row) {
      if (char !== '.' && !(char in sprite.palette)) {
        throw new Error(`Спрайт «${key}»: символ «${char}» в ряду ${y} отсутствует в палитре`);
      }
    }
  });
}

/**
 * Создаёт текстуру из одного или нескольких спрайтов одинакового размера,
 * выложенных в ряд слева направо: так получаются тайлсет и кадры анимации.
 */
export function createPixelTexture(
  scene: Phaser.Scene,
  key: string,
  sprites: PixelSprite[],
  scale = ART_SCALE,
): void {
  sprites.forEach((sprite) => validate(key, sprite));

  const cellWidth = sprites[0].rows[0].length * scale;
  const cellHeight = sprites[0].rows.length * scale;
  const texture = scene.textures.createCanvas(key, cellWidth * sprites.length, cellHeight)!;
  const ctx = texture.getContext();

  sprites.forEach((sprite, index) => {
    sprite.rows.forEach((row, y) => {
      [...row].forEach((char, x) => {
        if (char === '.') return;
        ctx.fillStyle = `#${sprite.palette[char].toString(16).padStart(6, '0')}`;
        ctx.fillRect(index * cellWidth + x * scale, y * scale, scale, scale);
      });
    });
  });

  // Несколько спрайтов в одной текстуре — это кадры анимации с номерами 0, 1, 2…
  if (sprites.length > 1) {
    sprites.forEach((_, index) => texture.add(index, 0, index * cellWidth, 0, cellWidth, cellHeight));
  }

  texture.refresh();
}
