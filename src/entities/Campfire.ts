import * as Phaser from 'phaser';

/**
 * Костёр — неподвижная опасность. Его нельзя погасить, только перепрыгнуть;
 * касание растапливает героя.
 */
export class Campfire extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'campfire');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 1);
    this.body.setAllowGravity(false);
    // Хитбокс меньше картинки: задевать самый край пламени не смертельно.
    this.body.setSize(16, 20).setOffset(8, 12);

    // Кадры у соседних костров не совпадают, иначе они горят «строем».
    this.play({ key: 'campfire-burn', startFrame: Phaser.Math.Between(0, 3) });

    // Искры над огнём.
    scene.add.particles(x, y - 18, 'pixel', {
      tint: [0xf77f00, 0xfcbf49, 0xd62828],
      x: { min: -6, max: 6 },
      speedX: { min: -14, max: 14 },
      speedY: { min: -70, max: -30 },
      lifespan: { min: 350, max: 800 },
      alpha: { start: 1, end: 0 },
      frequency: 160,
    });
  }
}
