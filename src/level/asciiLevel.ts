import type { LevelChunk } from './mainLevelMap';
import {
  Tile,
  type Checkpoint,
  type DecorKind,
  type EntityKind,
  type LevelData,
  type LevelDecor,
  type LevelEntity,
  type LevelLabel,
} from './types';

const ENTITY_BY_CHAR: Record<string, EntityKind> = {
  c: 'coal',
  f: 'campfire',
  u: 'bucket',
  S: 'santa',
};

const DECOR_BY_CHAR: Record<string, DecorKind> = {
  t: 'fir',
  T: 'tree',
  g: 'gift',
  '!': 'post',
};

/** Сколько нижних рядов занимает земля: от неё отсчитывается высота подписей. */
const GROUND_ROWS = 2;

/** Собирает уровень из кусков, нарисованных символами (формат описан в `mainLevelMap.ts`). */
export function buildAsciiLevel(chunks: LevelChunk[], height: number): LevelData {
  const rows: string[] = Array.from({ length: height }, () => '');
  const labels: LevelLabel[] = [];
  /** Название куска для каждой колонки — по нему называются контрольные точки. */
  const chunkNameByColumn: string[] = [];

  for (const chunk of chunks) {
    const chunkWidth = chunk.rows[0].length;
    if (chunk.rows.length > height) {
      throw new Error(`Кусок «${chunk.name}»: ${chunk.rows.length} рядов, а высота уровня ${height}`);
    }
    chunk.rows.forEach((row, i) => {
      if (row.length !== chunkWidth) {
        throw new Error(`Кусок «${chunk.name}»: ряд ${i} длиной ${row.length}, ожидалось ${chunkWidth}`);
      }
    });

    const offsetX = rows[0].length;
    // Куски выровнены по низу: недостающие верхние ряды — пустые.
    const padding = height - chunk.rows.length;
    for (let y = 0; y < height; y++) {
      rows[y] += y < padding ? '.'.repeat(chunkWidth) : chunk.rows[y - padding];
    }
    for (let x = 0; x < chunkWidth; x++) chunkNameByColumn.push(chunk.name);
    for (const label of chunk.labels ?? []) {
      labels.push({ tileX: offsetX + label.col, tileY: height - GROUND_ROWS - label.up, text: label.text });
    }
  }

  const width = rows[0].length;
  const tiles = Array.from({ length: height }, () => new Array<number>(width).fill(Tile.Empty));
  const entities: LevelEntity[] = [];
  const decor: LevelDecor[] = [];
  const checkpoints: Checkpoint[] = [];
  let start: Checkpoint | undefined;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const char = rows[y][x];
      if (char === '.') continue;

      if (char === '#') {
        tiles[y][x] = y > 0 && rows[y - 1][x] === '#' ? Tile.Ground : Tile.Snow;
      } else if (char === 'B') {
        tiles[y][x] = Tile.Brick;
      } else if (char === 'P') {
        start = { tileX: x, tileY: y, name: 'Старт' };
      } else if (char === 'K') {
        checkpoints.push({ tileX: x, tileY: y, name: chunkNameByColumn[x] });
      } else if (char in ENTITY_BY_CHAR) {
        entities.push({ kind: ENTITY_BY_CHAR[char], tileX: x, tileY: y });
      } else if (char in DECOR_BY_CHAR) {
        decor.push({ kind: DECOR_BY_CHAR[char], tileX: x, tileY: y });
      } else {
        throw new Error(`Кусок «${chunkNameByColumn[x]}»: неизвестный символ «${char}»`);
      }
    }
  }

  if (!start) throw new Error('На уровне нет старта (символ P)');
  checkpoints.sort((a, b) => a.tileX - b.tileX);

  return { tiles, width, height, checkpoints: [start, ...checkpoints], labels, entities, decor, isTest: false };
}
