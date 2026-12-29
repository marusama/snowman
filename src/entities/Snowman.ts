import * as Phaser from 'phaser';
import { PLAYER } from '../config';

type Key = Phaser.Input.Keyboard.Key;

/** Сдвигает `value` к `target` не больше чем на `maxDelta`. */
function approach(value: number, target: number, maxDelta: number): number {
  if (value < target) return Math.min(value + maxDelta, target);
  return Math.max(value - maxDelta, target);
}

export class Snowman extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly leftKeys: Key[];
  private readonly rightKeys: Key[];
  private readonly jumpKeys: Key[];

  /** Сколько мс ещё разрешён прыжок после схода с опоры. */
  private coyoteLeft = 0;
  /** Сколько мс ещё помнится нажатие прыжка. */
  private bufferLeft = 0;
  /** Идёт взлёт, который можно укоротить, отпустив кнопку. */
  private rising = false;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'snowman');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Точка привязки — ступни: так проще ставить героя на клетки.
    this.setOrigin(0.5, 1);
    // Хитбокс уже и ниже спрайта 32×48, чтобы не цепляться за углы.
    this.body.setSize(24, 42).setOffset(4, 6);
    this.body.setMaxVelocityY(PLAYER.maxFallSpeed);
    this.setCollideWorldBounds(true);

    const keyboard = scene.input.keyboard!;
    const codes = Phaser.Input.Keyboard.KeyCodes;
    this.leftKeys = [keyboard.addKey(codes.LEFT), keyboard.addKey(codes.A)];
    this.rightKeys = [keyboard.addKey(codes.RIGHT), keyboard.addKey(codes.D)];
    this.jumpKeys = [keyboard.addKey(codes.SPACE), keyboard.addKey(codes.UP), keyboard.addKey(codes.W)];
  }

  /** Вызывается сценой каждый кадр. */
  tick(deltaMs: number): void {
    const dt = deltaMs / 1000;
    const body = this.body;
    const onGround = body.blocked.down;

    this.updateRun(dt, onGround);
    this.updateJump(deltaMs, onGround);
  }

  /** Ставит героя ступнями в точку и гасит движение. */
  respawn(x: number, y: number): void {
    this.body.reset(x, y);
    this.coyoteLeft = 0;
    this.bufferLeft = 0;
    this.rising = false;
  }

  private updateRun(dt: number, onGround: boolean): void {
    const body = this.body;
    const direction = Number(this.rightKeys.some((k) => k.isDown)) - Number(this.leftKeys.some((k) => k.isDown));

    let rate: number;
    if (direction === 0) {
      rate = onGround ? PLAYER.groundDecel : PLAYER.airDecel;
    } else if (body.velocity.x !== 0 && Math.sign(body.velocity.x) !== direction) {
      // Разворот: тормозим так же резко, как при остановке, иначе герой «скользит».
      rate = onGround ? PLAYER.groundDecel : PLAYER.airAccel;
    } else {
      rate = onGround ? PLAYER.groundAccel : PLAYER.airAccel;
    }

    body.velocity.x = approach(body.velocity.x, direction * PLAYER.runSpeed, rate * dt);
    if (direction !== 0) this.setFlipX(direction < 0);
  }

  private updateJump(deltaMs: number, onGround: boolean): void {
    const body = this.body;

    this.coyoteLeft = onGround ? PLAYER.coyoteMs : Math.max(0, this.coyoteLeft - deltaMs);

    const pressed = this.jumpKeys.some((k) => Phaser.Input.Keyboard.JustDown(k));
    this.bufferLeft = pressed ? PLAYER.jumpBufferMs : Math.max(0, this.bufferLeft - deltaMs);

    if (this.bufferLeft > 0 && this.coyoteLeft > 0) {
      body.velocity.y = -PLAYER.jumpSpeed;
      this.bufferLeft = 0;
      this.coyoteLeft = 0;
      this.rising = true;
      return;
    }

    if (this.rising) {
      if (body.velocity.y >= 0) {
        this.rising = false;
      } else if (!this.jumpKeys.some((k) => k.isDown)) {
        // Кнопку отпустили на взлёте — короткий прыжок.
        body.velocity.y *= PLAYER.jumpCutMultiplier;
        this.rising = false;
      }
    }
  }
}
