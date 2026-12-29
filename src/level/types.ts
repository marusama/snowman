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

export type DecorKind = 'fir' | 'tree' | 'gift' | 'post';

/** Украшение: стоит в клетке, как объект, но ни с чем не взаимодействует. */
export interface LevelDecor {
  kind: DecorKind;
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
  decor: LevelDecor[];
  /** Тестовая площадка: жизни не тратятся, показаны отладочные подсказки. */
  isTest: boolean;
}
