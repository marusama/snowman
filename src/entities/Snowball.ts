import * as Phaser from 'phaser';
import { GRAVITY, SNOWBALL } from '../config';

/** Снежок: летит пологой дугой и рассыпается от первого же столкновения. */
export class Snowball extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  constructor(scene: Phaser.Scene, x: number, y: number, direction: number) {
    super(scene, x, y, 'snowball');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Гравитация тела складывается с мировой, поэтому вычитаем лишнее.
    this.body.setGravityY(GRAVITY * (SNOWBALL.gravityScale - 1));
    this.body.setVelocity(direction * SNOWBALL.speed, SNOWBALL.lift);

    scene.time.delayedCall(SNOWBALL.lifetimeMs, () => {
      if (this.active) this.destroy();
    });
  }
}
