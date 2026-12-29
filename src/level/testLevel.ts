/** Индексы тайлов в сгенерированном тайлсете (см. BootScene). */
export const Tile = {
  Empty: -1,
  Snow: 0,
  Ground: 1,
  Brick: 2,
} as const;

export interface LevelLabel {
  tileX: number;
  tileY: number;
  text: string;
}

export interface Checkpoint {
  tileX: number;
  name: string;
}

export type EntityKind = 'coal' | 'campfire' | 'bucket' | 'santa';

export interface LevelEntity {
  kind: EntityKind;
  tileX: number;
  /** На сколько клеток выше земли находится опора, на которой стоит объект. */
  height: number;
}

export interface LevelData {
  tiles: number[][];
  width: number;
  height: number;
  /** Ряд, по верхней грани которого ходит игрок. */
  groundRow: number;
  checkpoints: Checkpoint[];
  labels: LevelLabel[];
  entities: LevelEntity[];
}

const WIDTH = 204;
const HEIGHT = 17;
const GROUND_ROW = 15;

/**
 * Тестовая площадка: участки для настройки прыжка и для проверки каждой механики
 * по отдельности. Позже её заменит карта из Tiled.
 */
export function buildTestLevel(): LevelData {
  const tiles = Array.from({ length: HEIGHT }, () => new Array<number>(WIDTH).fill(Tile.Empty));
  const labels: LevelLabel[] = [];
  const checkpoints: Checkpoint[] = [];
  const entities: LevelEntity[] = [];

  const ground = (fromX: number, toX: number) => {
    for (let x = fromX; x <= toX; x++) {
      tiles[GROUND_ROW][x] = Tile.Snow;
      for (let y = GROUND_ROW + 1; y < HEIGHT; y++) tiles[y][x] = Tile.Ground;
    }
  };

  /** Колонна, стоящая на земле. */
  const pillar = (x: number, width: number, height: number) => {
    for (let dx = 0; dx < width; dx++) {
      for (let h = 1; h <= height; h++) tiles[GROUND_ROW - h][x + dx] = Tile.Brick;
    }
  };

  /** Платформа толщиной в клетку; её верх на `heightAboveGround` клеток выше земли. */
  const platform = (x: number, width: number, heightAboveGround: number) => {
    for (let dx = 0; dx < width; dx++) tiles[GROUND_ROW - heightAboveGround][x + dx] = Tile.Brick;
  };

  const label = (tileX: number, tileY: number, text: string) => labels.push({ tileX, tileY, text });

  const entity = (kind: EntityKind, tileX: number, height = 0) => entities.push({ kind, tileX, height });

  // 1. Старт: ровная площадка для разбега.
  ground(0, 47);
  checkpoints.push({ tileX: 3, name: 'Старт' });

  // 2. Ступени высотой 1–5 клеток.
  checkpoints.push({ tileX: 17, name: 'Ступени' });
  label(20, 6, 'Ступени: высота в клетках');
  [1, 2, 3, 4, 5].forEach((height, i) => {
    const x = 20 + i * 5;
    pillar(x, 2, height);
    label(x, GROUND_ROW - height - 2, String(height));
  });

  // 3. Ямы шириной 2–6 клеток.
  checkpoints.push({ tileX: 45, name: 'Ямы' });
  label(48, 9, 'Ямы: ширина в клетках');
  let x = 48;
  for (const gap of [2, 3, 4, 5, 6]) {
    label(x, GROUND_ROW - 3, String(gap));
    x += gap;
    ground(x, x + 5);
    x += 6;
  }
  ground(x, WIDTH - 1);

  // 4. Висящие платформы и низкий потолок.
  checkpoints.push({ tileX: 95, name: 'Платформы' });
  label(100, 3, 'Платформы: шаг 3 клетки');
  platform(100, 4, 3);
  platform(106, 4, 6);
  platform(112, 4, 9);
  label(118, 10, 'Низкий потолок');
  platform(118, 6, 3);

  // 5. Угольки: двое в загоне между кирпичами и один на платформе.
  checkpoints.push({ tileX: 128, name: 'Угольки' });
  label(130, 9, 'Угольки: прыгай сверху');
  pillar(131, 1, 1);
  entity('coal', 135);
  entity('coal', 139);
  pillar(142, 1, 1);
  platform(145, 5, 3);
  entity('coal', 147, 3);

  // 6. Ведро и мишени для снежков.
  checkpoints.push({ tileX: 152, name: 'Ведро' });
  label(153, 9, 'Ведро: X — бросить снежок');
  entity('bucket', 155);
  pillar(159, 1, 1);
  entity('coal', 162);
  entity('coal', 165);
  entity('coal', 168);
  pillar(171, 1, 1);

  // 7. Костры: один, два и три подряд.
  checkpoints.push({ tileX: 174, name: 'Костры' });
  label(175, 9, 'Костры: только перепрыгивать');
  entity('campfire', 178);
  entity('campfire', 183);
  entity('campfire', 184);
  entity('campfire', 189);
  entity('campfire', 190);
  entity('campfire', 191);

  // 8. Финиш.
  checkpoints.push({ tileX: 195, name: 'Финиш' });
  label(196, 9, 'Санта ждёт письмо');
  entity('santa', 200);

  return { tiles, width: WIDTH, height: HEIGHT, groundRow: GROUND_ROW, checkpoints, labels, entities };
}
