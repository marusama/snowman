import * as Phaser from 'phaser';

/**
 * Свечения огня рисуются на одной глубине — поверх уровня и врагов, но под героем.
 * Когда все они идут подряд, видеокарта выводит их за один проход.
 */
export const GLOW_DEPTH = 5;

export interface GlowOptions {
  tint: number;
  scale?: number;
  alpha?: number;
  depth?: number;
  /** Широкий плавный ореол (костёр, фонарь) вместо маленького свечения огонька. */
  large?: boolean;
}

/** Мягкое цветное свечение: добавляет свет к тому, что под ним. */
export function addGlow(scene: Phaser.Scene, x: number, y: number, options: GlowOptions): Phaser.GameObjects.Image {
  return scene.add
    .image(x, y, options.large ? 'glow-large' : 'glow')
    .setScale(options.scale ?? 1)
    .setTint(options.tint)
    .setAlpha(options.alpha ?? 0.5)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(options.depth ?? GLOW_DEPTH);
}
