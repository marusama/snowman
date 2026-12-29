import * as Phaser from 'phaser';
import { audio } from '../audio/AudioEngine';
import { ENEMY, PLAYER, SNOWBALL } from '../config';

type Key = Phaser.Input.Keyboard.Key;

/** Отчего погиб герой: растаял от жара или упал в яму. */
export type DeathCause = 'melt' | 'fall';

/** События, которые герой сообщает сцене. */
export const SnowmanEvent = {
  /** Брошен снежок: (x, y, direction). */
  Throw: 'throw',
  /** Анимация гибели закончилась, пора перезапускать участок. */
  Died: 'died',
} as const;

/** Сдвигает `value` к `target` не больше чем на `maxDelta`. */
function approach(value: number, target: number, maxDelta: number): number {
  if (value < target) return Math.min(value + maxDelta, target);
  return Math.max(value - maxDelta, target);
}

/** Нажата ли в этом кадре хотя бы одна из клавиш. Опрашивает все, чтобы сбросить их флаги. */
function anyJustDown(keys: Key[]): boolean {
  return keys.map((key) => Phaser.Input.Keyboard.JustDown(key)).includes(true);
}

export class Snowman extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  private readonly leftKeys: Key[];
  private readonly rightKeys: Key[];
  private readonly jumpKeys: Key[];
  private readonly throwKeys: Key[];

  /** Сколько мс ещё разрешён прыжок после схода с опоры. */
  private coyoteLeft = 0;
  /** Сколько мс ещё помнится нажатие прыжка. */
  private bufferLeft = 0;
  /** Идёт взлёт, который можно укоротить, отпустив кнопку. */
  private rising = false;
  /** Куда смотрит герой: 1 — вправо, -1 — влево. */
  private facing = 1;
  private throwCooldownLeft = 0;
  private bucket = false;
  private dead = false;
  /** Управление отключено (финиш), но герой ещё подчиняется физике. */
  private frozen = false;

  constructor(scene: Phaser.Scene, x: number, y: number, hasBucket = false) {
    super(scene, x, y, 'snowman');
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Точка привязки — ступни: так проще ставить героя на клетки.
    this.setOrigin(0.5, 1);
    // Хитбокс уже и ниже спрайта 32×48, чтобы не цепляться за углы.
    this.body.setSize(24, 42).setOffset(4, 6);
    this.body.setMaxVelocityY(PLAYER.maxFallSpeed);
    this.setCollideWorldBounds(true);
    if (hasBucket) this.giveBucket();

    const keyboard = scene.input.keyboard!;
    const codes = Phaser.Input.Keyboard.KeyCodes;
    this.leftKeys = [keyboard.addKey(codes.LEFT), keyboard.addKey(codes.A)];
    this.rightKeys = [keyboard.addKey(codes.RIGHT), keyboard.addKey(codes.D)];
    this.jumpKeys = [keyboard.addKey(codes.SPACE), keyboard.addKey(codes.UP), keyboard.addKey(codes.W)];
    this.throwKeys = [keyboard.addKey(codes.X), keyboard.addKey(codes.J)];
  }

  get hasBucket(): boolean {
    return this.bucket;
  }

  get isDead(): boolean {
    return this.dead;
  }

  /** Вызывается сценой каждый кадр. */
  tick(deltaMs: number): void {
    if (this.dead) return;
    const dt = deltaMs / 1000;
    const body = this.body;

    if (this.frozen) {
      body.velocity.x = approach(body.velocity.x, 0, PLAYER.groundDecel * dt);
      return;
    }

    const onGround = body.blocked.down;
    this.updateRun(dt, onGround);
    this.updateJump(deltaMs, onGround);
    this.updateThrow(deltaMs);
  }

  /** Надевает ведро: с ним герой умеет кидать снежки. */
  giveBucket(): void {
    this.bucket = true;
    this.setTexture('snowman-bucket');
  }

  /** Отскок после прыжка на врага. С зажатым прыжком — выше. */
  bounce(): void {
    const jumpHeld = this.jumpKeys.some((key) => key.isDown);
    this.body.velocity.y = -(jumpHeld ? ENEMY.stompBounceHigh : ENEMY.stompBounce);
    this.rising = jumpHeld;
  }

  /** Гибель героя. По окончании анимации приходит событие `SnowmanEvent.Died`. */
  die(cause: DeathCause): void {
    if (this.dead) return;
    this.dead = true;
    this.body.enable = false;
    audio.play(cause === 'fall' ? 'fall' : 'melt');

    if (cause === 'fall') {
      this.scene.time.delayedCall(350, () => this.emit(SnowmanEvent.Died));
      return;
    }

    // Тает: оседает в лужу.
    this.setTint(0xbfe6ff);
    this.scene.tweens.add({
      targets: this,
      scaleX: 1.5,
      scaleY: 0.12,
      alpha: 0.75,
      duration: 650,
      ease: 'Quad.easeIn',
      onComplete: () => this.emit(SnowmanEvent.Died),
    });
  }

  /** Отключает управление: герой останавливается и больше не слушает клавиши. */
  freeze(): void {
    this.frozen = true;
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
    if (direction !== 0) {
      this.facing = direction;
      this.setFlipX(direction < 0);
    }
  }

  private updateJump(deltaMs: number, onGround: boolean): void {
    const body = this.body;

    this.coyoteLeft = onGround ? PLAYER.coyoteMs : Math.max(0, this.coyoteLeft - deltaMs);
    this.bufferLeft = anyJustDown(this.jumpKeys) ? PLAYER.jumpBufferMs : Math.max(0, this.bufferLeft - deltaMs);

    if (this.bufferLeft > 0 && this.coyoteLeft > 0) {
      body.velocity.y = -PLAYER.jumpSpeed;
      audio.play('jump');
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

  private updateThrow(deltaMs: number): void {
    this.throwCooldownLeft = Math.max(0, this.throwCooldownLeft - deltaMs);
    const pressed = anyJustDown(this.throwKeys);
    if (!pressed || !this.bucket || this.throwCooldownLeft > 0) return;

    this.throwCooldownLeft = SNOWBALL.cooldownMs;
    // Снежок вылетает на уровне груди, чуть впереди героя.
    this.emit(SnowmanEvent.Throw, this.x + this.facing * 14, this.y - 28, this.facing);
  }
}
