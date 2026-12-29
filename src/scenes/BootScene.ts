import * as Phaser from 'phaser';
import { createPixelTexture } from '../art/pixelArt';
import { SNOWMAN, TILESET } from '../art/placeholders';

/**
 * Готовит текстуры до старта игры. Сейчас это временная графика из кода;
 * когда появятся настоящие спрайты, здесь будет их загрузка под теми же ключами.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create(): void {
    createPixelTexture(this, 'tiles', TILESET);
    createPixelTexture(this, 'snowman', [SNOWMAN]);
    this.scene.start('Game');
  }
}
