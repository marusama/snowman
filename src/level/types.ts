/** Индексы тайлов в тайлсете (порядок клеток задан в `art/placeholders.ts`). */
export const Tile = {
  Empty: -1,
  Snow: 0,
  Ground: 1,
  Brick: 2,
} as const;

export type EntityKind = 'coal' | 'campfire' | 'bucket' | 'santa';

/** Объект уровня. Координаты — клетка, в которой он стоит; опора находится клеткой ниже. */
export interface LevelEntity {
  kind: EntityKind;
  tileX: number;
  tileY: number;
}

/** Подпись прямо в мире: подсказка игроку или пометка на тестовой площадке. */
export interface LevelLabel {
  tileX: number;
  tileY: number;
  text: string;
}

/** Контрольная точка. Нулевая — место старта. Координаты — клетка, в которой появляется герой. */
export interface Checkpoint {
  tileX: number;
  tileY: number;
  name: string;
}

export interface LevelData {
  tiles: number[][];
  width: number;
  height: number;
  checkpoints: Checkpoint[];
  labels: LevelLabel[];
  entities: LevelEntity[];
  /** Тестовая площадка: жизни не тратятся, показаны отладочные подсказки. */
  isTest: boolean;
}
