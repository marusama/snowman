import * as Phaser from 'phaser';
import { ENEMY } from '../config';

/**
 * Уголёк — подвижный враг. Ходит туда-сюда, разворачивается у стен, на краю опоры
 * и при встрече с другим угольком.
 * Гаснет, если прыгнуть на него сверху или попасть снежком; касание сбоку растапливает героя.
 */
export class Coal extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private direction = -1;
  private alive = true;
  /** Уголёк летит после выброса из костра и ещё не приземлился. */
  private airborne = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    private readonly ground: Phaser.Tilemaps.TilemapLayer,
  ) {
    super(scene, x, y, 'coal');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.setOrigin(0.5, 1);
    this.body.setSize(22, 22).setOffset(5, 10);
    this.play('coal-walk');
  }

  get isAlive(): boolean {
    return this.alive;
  }

  /** Вызывается сценой каждый кадр. */
  tick(): void {
    if (!this.alive) return;
    const body = this.body;

    if (this.airborne && body.blocked.down && body.velocity.y >= 0) this.airborne = false;

    if (body.blocked.left) this.direction = 1;
    else if (body.blocked.right) this.direction = -1;
    else if (!this.airborne && body.blocked.down && !this.hasGroundAhead()) this.direction *= -1;

    body.setVelocityX(this.direction * (this.airborne ? ENEMY.popSpeedX : ENEMY.coalSpeed));
    // Спрайт нарисован смотрящим вправо.
    this.setFlipX(this.direction < 0);
  }

  /** Подбрасывает уголёк в сторону `direction` (1 — вправо, -1 — влево); приземлившись, он пойдёт туда же. */
  launch(direction: number): void {
    this.direction = direction;
    this.airborne = true;
    this.body.setVelocity(direction * ENEMY.popSpeedX, -ENEMY.popSpeedY);
  }

  /** Разворачивает уголёк прочь от точки `x` — так угольки отталкиваются друг от друга. */
  turnAwayFrom(x: number): void {
    this.direction = this.x < x ? -1 : 1;
  }

  /** Гасит уголёк: он сплющивается и исчезает. */
  extinguish(): void {
    if (!this.alive) return;
    this.alive = false;
    this.body.enable = false;
    this.stop();
    this.setTint(0x7a7f8c);
    this.scene.tweens.add({
      targets: this,
      scaleY: 0.25,
      alpha: 0,
      duration: 260,
      onComplete: () => this.destroy(),
    });
  }

  /** Есть ли опора под клеткой, в которую уголёк сейчас шагнёт. */
  private hasGroundAhead(): boolean {
    const body = this.body;
    const probeX = this.direction > 0 ? body.right + 2 : body.left - 2;
    return this.ground.getTileAtWorldXY(probeX, body.bottom + 4) !== null;
  }
}
