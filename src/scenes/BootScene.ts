import * as Phaser from 'phaser';
import { createPixelTexture } from '../art/pixelArt';
import {
  BUCKET,
  CAMPFIRE,
  COAL,
  LANTERN,
  LETTER,
  PIXEL,
  SANTA,
  SNOWBALL,
  SNOWMAN,
  SNOWMAN_WITH_BUCKET,
  TILESET,
} from '../art/placeholders';
import { createSceneryTextures } from '../art/scenery';
import { audio } from '../audio/AudioEngine';

/**
 * Готовит текстуры и анимации до старта игры. Сейчас это временная графика из кода;
 * когда появятся настоящие спрайты, здесь будет их загрузка под теми же ключами.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    createPixelTexture(this, 'tiles', TILESET);
    createPixelTexture(this, 'snowman', [SNOWMAN]);
    createPixelTexture(this, 'snowman-bucket', [SNOWMAN_WITH_BUCKET]);
    createPixelTexture(this, 'bucket', [BUCKET]);
    createPixelTexture(this, 'snowball', [SNOWBALL]);
    createPixelTexture(this, 'pixel', [PIXEL]);
    createPixelTexture(this, 'letter', [LETTER]);
    createPixelTexture(this, 'santa', [SANTA]);
    createPixelTexture(this, 'coal', COAL);
    createPixelTexture(this, 'campfire', CAMPFIRE);
    createPixelTexture(this, 'lantern', LANTERN);

    // Декорации рисуются кодом; точки лампочек на ёлке понадобятся при расстановке.
    const scenery = createSceneryTextures(this);
    this.registry.set('bigTreeBulbs', scenery.bigTreeBulbs);

    this.anims.create({
      key: 'coal-walk',
      frames: this.anims.generateFrameNumbers('coal', { start: 0, end: COAL.length - 1 }),
      frameRate: 6,
      repeat: -1,
    });
    this.anims.create({
      key: 'campfire-burn',
      frames: this.anims.generateFrameNumbers('campfire', { start: 0, end: CAMPFIRE.length - 1 }),
      frameRate: 9,
      repeat: -1,
    });

    audio.init(this.sound);

    this.scene.start('Game');
  }
}
