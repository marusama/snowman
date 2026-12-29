import * as Phaser from 'phaser';
import { ART_SCALE } from '../art/pixelArt';
import { SCENERY } from '../art/scenery';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

/** Слои фона рисуются под уровнем; чем меньше число, тем дальше слой. */
const DEPTH = { sky: -100, stars: -99, moon: -98, mountains: -90, forest: -80, abyss: -70, snowfall: 40 };

/** Какую долю движения камеры повторяет слой: дальние почти стоят на месте. */
const PARALLAX = { mountains: 0.08, forest: 0.25 };

/**
 * Фон: звёздное небо с луной, горы и лес с параллаксом, снегопад.
 * Только украшение — на игру не влияет.
 */
export class Backdrop {
  private readonly mountains: Phaser.GameObjects.TileSprite;
  private readonly forest: Phaser.GameObjects.TileSprite;

  constructor(scene: Phaser.Scene) {
    // Небо, звёзды и луна привязаны к экрану, а не к миру.
    scene.add.image(0, 0, 'sky').setOrigin(0).setScrollFactor(0).setDepth(DEPTH.sky);
    this.createTwinklingStars(scene);
    this.createMoon(scene);

    const mountainsHeight = SCENERY.mountains.height * ART_SCALE;
    this.mountains = scene.add
      .tileSprite(0, 448 - mountainsHeight, GAME_WIDTH, mountainsHeight, 'mountains')
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.mountains);

    const forestHeight = SCENERY.forest.height * ART_SCALE;
    this.forest = scene.add
      .tileSprite(0, GAME_HEIGHT - forestHeight, GAME_WIDTH, forestHeight, 'forest')
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.forest);

    // Низ экрана затемнён: в ямах видна тёмная пропасть, а не лес.
    // Полоса начинается на уровне земли, поэтому на ровных участках её не видно.
    const abyssHeight = SCENERY.abyss.height * ART_SCALE;
    scene.add
      .image(0, GAME_HEIGHT, 'abyss')
      .setOrigin(0, 1)
      .setDisplaySize(GAME_WIDTH, abyssHeight)
      .setScrollFactor(0)
      .setDepth(DEPTH.abyss);

    this.createSnowfall(scene);
  }

  /** Сдвигает слои вслед за камерой. Вызывается каждый кадр. */
  update(camera: Phaser.Cameras.Scene2D.Camera): void {
    // Сдвиг кратен крупному пикселю, иначе силуэты «дрожат» при движении.
    const snap = (value: number) => Math.round(value / ART_SCALE) * ART_SCALE;
    this.mountains.tilePositionX = snap(camera.scrollX * PARALLAX.mountains);
    this.forest.tilePositionX = snap(camera.scrollX * PARALLAX.forest);
  }

  private createTwinklingStars(scene: Phaser.Scene): void {
    const random = new Phaser.Math.RandomDataGenerator(['stars']);
    for (let i = 0; i < 34; i++) {
      const big = i % 4 === 0;
      const star = scene.add
        .image(random.between(8, GAME_WIDTH - 8), random.between(8, 250), big ? 'star' : 'pixel')
        .setScrollFactor(0)
        .setDepth(DEPTH.stars)
        .setAlpha(random.realInRange(0.5, 1));
      scene.tweens.add({
        targets: star,
        alpha: 0.15,
        duration: random.between(700, 2200),
        delay: random.between(0, 2500),
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  }

  private createMoon(scene: Phaser.Scene): void {
    const x = GAME_WIDTH - 150;
    const y = 96;
    const halo = scene.add
      .image(x, y, 'moon-halo')
      .setAlpha(0.7)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScrollFactor(0)
      .setDepth(DEPTH.moon);
    scene.tweens.add({ targets: halo, alpha: 1, duration: 2600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    scene.add.image(x, y, 'moon').setScrollFactor(0).setDepth(DEPTH.moon);
  }

  private createSnowfall(scene: Phaser.Scene): void {
    // Два слоя снежинок: мелкие медленные вдали и крупные быстрые вблизи.
    const layers = [
      { scale: 1, alpha: 0.55, speedY: { min: 25, max: 45 }, frequency: 120 },
      { scale: 2, alpha: 0.85, speedY: { min: 50, max: 85 }, frequency: 220 },
    ];
    for (const layer of layers) {
      scene.add
        .particles(0, 0, 'pixel', {
          x: { min: 0, max: GAME_WIDTH + 160 },
          y: -8,
          speedX: { min: -28, max: -8 },
          speedY: layer.speedY,
          scale: layer.scale,
          alpha: layer.alpha,
          lifespan: 14000,
          frequency: layer.frequency,
          // Сразу «проматываем» время, чтобы снег шёл уже в первом кадре.
          advance: 12000,
        })
        .setScrollFactor(0)
        .setDepth(DEPTH.snowfall);
    }
  }
}
