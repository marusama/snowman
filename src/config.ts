/** Размер клетки уровня в пикселях. */
export const TILE = 32;

export const GAME_WIDTH = 960;
export const GAME_HEIGHT = 540;

/** Ускорение свободного падения, px/с². */
export const GRAVITY = 1800;

/**
 * Настройки управления снеговиком. Скорости в px/с, ускорения в px/с².
 * От этих чисел зависят высота и длина прыжка — их показывает подсказка в игре.
 */
export const PLAYER = {
  runSpeed: 220,
  groundAccel: 2000,
  groundDecel: 2400,
  airAccel: 1400,
  airDecel: 600,
  jumpSpeed: 720,
  /** Во сколько раз гасится скорость взлёта, если отпустить прыжок раньше. */
  jumpCutMultiplier: 0.45,
  maxFallSpeed: 900,
  /** Сколько мс после схода с края ещё можно прыгнуть. */
  coyoteMs: 100,
  /** Сколько мс помнится нажатие прыжка, сделанное до приземления. */
  jumpBufferMs: 120,
} as const;

export const ENEMY = {
  /** Скорость уголька, px/с. */
  coalSpeed: 55,
  /** Отскок после прыжка на врага: обычный и с зажатой кнопкой прыжка, px/с. */
  stompBounce: 420,
  stompBounceHigh: 620,
} as const;

export const SNOWBALL = {
  speed: 440,
  /** Начальная скорость вверх, px/с (отрицательная — вверх). */
  lift: -140,
  /** Доля обычной гравитации: снежок летит более пологой дугой, чем падает герой. */
  gravityScale: 0.5,
  cooldownMs: 280,
  /** Сколько снежков может лететь одновременно. */
  maxAlive: 3,
  lifetimeMs: 1500,
} as const;
