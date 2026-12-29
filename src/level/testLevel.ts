import { Tile, type Checkpoint, type EntityKind, type LevelData, type LevelEntity, type LevelLabel } from './types';

const WIDTH = 204;
const HEIGHT = 17;
const GROUND_ROW = 15;

/**
 * Тестовая площадка: участки для настройки прыжка и для проверки каждой механики
 * по отдельности. Открывается по адресу с параметром `?level=test`.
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

  /** Объект на опоре, которая на `height` клеток выше земли. */
  const entity = (kind: EntityKind, tileX: number, height = 0) =>
    entities.push({ kind, tileX, tileY: GROUND_ROW - 1 - height });

  const checkpoint = (tileX: number, name: string) => checkpoints.push({ tileX, tileY: GROUND_ROW - 1, name });

  // 1. Старт: ровная площадка для разбега.
  ground(0, 47);
  checkpoint(3, 'Старт');

  // 2. Ступени высотой 1–5 клеток.
  checkpoint(17, 'Ступени');
  label(20, 6, 'Ступени: высота в клетках');
  [1, 2, 3, 4, 5].forEach((height, i) => {
    const x = 20 + i * 5;
    pillar(x, 2, height);
    label(x, GROUND_ROW - height - 2, String(height));
  });

  // 3. Ямы шириной 2–6 клеток.
  checkpoint(45, 'Ямы');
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
  checkpoint(95, 'Платформы');
  label(100, 3, 'Платформы: шаг 3 клетки');
  platform(100, 4, 3);
  platform(106, 4, 6);
  platform(112, 4, 9);
  label(118, 10, 'Низкий потолок');
  platform(118, 6, 3);

  // 5. Угольки: двое в загоне между кирпичами и один на платформе.
  checkpoint(128, 'Угольки');
  label(130, 9, 'Угольки: прыгай сверху');
  pillar(131, 1, 1);
  entity('coal', 135);
  entity('coal', 139);
  pillar(142, 1, 1);
  platform(145, 5, 3);
  entity('coal', 147, 3);

  // 6. Ведро и мишени для снежков.
  checkpoint(152, 'Ведро');
  label(153, 9, 'Ведро: X — бросить снежок');
  entity('bucket', 155);
  pillar(159, 1, 1);
  entity('coal', 162);
  entity('coal', 165);
  entity('coal', 168);
  pillar(171, 1, 1);

  // 7. Костры: один, два и три подряд.
  checkpoint(174, 'Костры');
  label(175, 9, 'Костры: только перепрыгивать');
  entity('campfire', 178);
  entity('campfire', 183);
  entity('campfire', 184);
  entity('campfire', 189);
  entity('campfire', 190);
  entity('campfire', 191);

  // 8. Финиш.
  checkpoint(195, 'Финиш');
  label(196, 9, 'Санта ждёт письмо');
  entity('santa', 200);

  return { tiles, width: WIDTH, height: HEIGHT, checkpoints, labels, entities, decor: [], isTest: true };
}
