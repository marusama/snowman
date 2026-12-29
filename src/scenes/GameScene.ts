import * as Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH, GRAVITY, LIVES, PLAYER, SNOWBALL, TILE } from '../config';
import { Campfire } from '../entities/Campfire';
import { Coal } from '../entities/Coal';
import { Snowball } from '../entities/Snowball';
import { Snowman, SnowmanEvent } from '../entities/Snowman';
import { buildMainLevel } from '../level/mainLevel';
import { buildTestLevel } from '../level/testLevel';
import type { LevelData, LevelEntity } from '../level/types';
import type { Point } from '../art/scenery';
import { audio } from '../audio/AudioEngine';
import { Backdrop } from '../scenery/Backdrop';
import { Decor } from '../scenery/Decor';
import { addGlow } from '../scenery/glow';

/** То, что переживает перезапуск сцены после гибели героя. */
interface RunState {
  /** Контрольная точка, с которой герой появится снова. */
  checkpoint: number;
  /** Было ли у героя ведро, когда он дошёл до этой точки. */
  hasBucket: boolean;
  elapsedMs: number;
  /** Сколько раз герой погиб за эту попытку. */
  deaths: number;
  livesLeft: number;
  /** Номер попытки: растёт, когда жизни кончились и уровень начат заново. */
  attempt: number;
}

const HUD_DEPTH = 100;

/** Нажатия, которые уже обработаны: см. `GameScene.onKeyDown`. */
const handledKeyEvents = new WeakSet<KeyboardEvent>();

/** Тестовая площадка открывается по адресу с параметром `?level=test`. */
const USE_TEST_LEVEL = new URLSearchParams(window.location.search).get('level') === 'test';

function formatTime(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return `${Math.floor(totalSeconds / 60)}:${seconds}`;
}

export class GameScene extends Phaser.Scene {
  private run!: RunState;
  private level!: LevelData;
  private ground!: Phaser.Tilemaps.TilemapLayer;
  private player!: Snowman;
  private coals!: Phaser.GameObjects.Group;
  private campfires!: Phaser.GameObjects.Group;
  /** Зоны, попадание снежка в которые считается попаданием в костёр. */
  private campfireTargets!: Phaser.GameObjects.Group;
  private buckets!: Phaser.GameObjects.Group;
  private snowballs!: Phaser.GameObjects.Group;
  /** Фонари контрольных точек; индекс совпадает с номером точки, у старта фонаря нет. */
  private lanterns: (Phaser.GameObjects.Sprite | undefined)[] = [];
  private santa?: Phaser.GameObjects.Image;
  /** Зона перед Сантой: войдя в неё, герой отдаёт письмо. */
  private finishZone?: Phaser.GameObjects.Zone;
  private snowPuff!: Phaser.GameObjects.Particles.ParticleEmitter;
  private smokePuff!: Phaser.GameObjects.Particles.ParticleEmitter;
  private statusText!: Phaser.GameObjects.Text;
  /** Подсказка про клавиши звука; на тестовой площадке её нет. */
  private audioText?: Phaser.GameObjects.Text;
  private backdrop!: Backdrop;
  private decor!: Decor;
  /** Игра остановлена: письмо доставлено или жизни кончились. */
  private finished = false;

  constructor() {
    super('Game');
  }

  init(data: Partial<RunState>): void {
    this.run = { checkpoint: 0, hasBucket: false, elapsedMs: 0, deaths: 0, livesLeft: LIVES, attempt: 1, ...data };
    this.finished = false;
    this.santa = undefined;
    this.finishZone = undefined;
    this.audioText = undefined;
    this.lanterns = [];
  }

  create(): void {
    this.level = USE_TEST_LEVEL ? buildTestLevel() : buildMainLevel();
    const widthPx = this.level.width * TILE;
    const heightPx = this.level.height * TILE;

    this.backdrop = new Backdrop(this);
    this.decor = new Decor(this, this.level, this.registry.get('bigTreeBulbs') as Point[]);

    const map = this.make.tilemap({ data: this.level.tiles, tileWidth: TILE, tileHeight: TILE });
    const tileset = map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0)!;
    this.ground = map.createLayer(0, tileset, 0, 0)!;
    this.ground.setCollisionByExclusion([-1]);

    for (const label of this.level.labels) {
      this.add.text(label.tileX * TILE, label.tileY * TILE, label.text, {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#f1f7ff',
        stroke: '#1c2f6b',
        strokeThickness: 4,
      });
    }

    // Границы мира держат героя по бокам; снизу мир открыт, чтобы можно было упасть в яму.
    this.physics.world.setBounds(0, 0, widthPx, heightPx);
    this.physics.world.checkCollision.down = false;

    this.coals = this.add.group();
    this.campfires = this.add.group();
    this.campfireTargets = this.add.group();
    this.buckets = this.add.group();
    this.snowballs = this.add.group();
    this.level.entities.forEach((entity) => this.spawnEntity(entity));
    this.createLanterns();

    const start = this.spawnPoint(this.run.checkpoint);
    this.player = new Snowman(this, start.x, start.y, this.run.hasBucket);
    this.player.setDepth(10);
    this.player.on(SnowmanEvent.Throw, this.throwSnowball, this);
    this.player.once(SnowmanEvent.Died, this.onPlayerDied, this);

    this.createEffects();
    this.createCollisions();

    const camera = this.cameras.main;
    camera.setBounds(0, 0, widthPx, heightPx);
    camera.startFollow(this.player, true, 0.15, 0.15);
    camera.setDeadzone(80, 60);

    this.createHud();
    this.bindKeys();
  }

  update(_time: number, delta: number): void {
    this.backdrop.update(this.cameras.main);
    this.decor.update(this.cameras.main);
    this.player.tick(delta);
    this.updateCoals();

    if (this.finished || this.player.isDead) return;

    this.run.elapsedMs += delta;
    this.updateStatus();

    const reached = this.currentCheckpoint();
    if (reached > this.run.checkpoint) this.reachCheckpoint(reached);

    if (this.player.y > this.level.height * TILE + 100) this.player.die('fall');
  }

  private updateCoals(): void {
    const view = this.cameras.main.worldView;
    const abyss = this.level.height * TILE + 200;
    // Копия списка: упавшие в яму угольки удаляются прямо во время обхода.
    for (const child of [...this.coals.getChildren()]) {
      const coal = child as Coal;
      if (coal.y > abyss) coal.destroy();
      else coal.tick(view);
    }
  }

  // --- Уровень ---

  /** Точка в мире, где стоит ступнями объект, занимающий клетку. */
  private standPoint(tileX: number, tileY: number): { x: number; y: number } {
    return { x: tileX * TILE + TILE / 2, y: (tileY + 1) * TILE };
  }

  private spawnPoint(checkpointIndex: number): { x: number; y: number } {
    const checkpoint = this.level.checkpoints[checkpointIndex];
    return this.standPoint(checkpoint.tileX, checkpoint.tileY);
  }

  /** Последняя контрольная точка, которую герой уже прошёл. */
  private currentCheckpoint(): number {
    let index = 0;
    this.level.checkpoints.forEach((checkpoint, i) => {
      if (this.player.x >= checkpoint.tileX * TILE) index = i;
    });
    return index;
  }

  private reachCheckpoint(index: number): void {
    this.run.checkpoint = index;
    this.run.hasBucket = this.player.hasBucket;

    const lantern = this.lanterns[index];
    if (lantern && lantern.frame.name !== '1') {
      audio.play('checkpoint');
      this.lightLantern(lantern);
      this.snowPuff.explode(10, lantern.x, lantern.y - 40);
    }
  }

  /** Зажигает фонарь: меняет кадр и добавляет тёплое свечение вокруг лампы. */
  private lightLantern(lantern: Phaser.GameObjects.Sprite): void {
    lantern.setFrame(1);
    const glow = addGlow(this, lantern.x, lantern.y - 38, { tint: 0xffd166, scale: 0.9, alpha: 0.6, large: true });
    this.tweens.add({ targets: glow, alpha: 0.9, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }

  private createLanterns(): void {
    // На тестовой площадке контрольные точки — просто начала участков, фонари там не нужны.
    if (this.level.isTest) return;

    this.level.checkpoints.forEach((checkpoint, i) => {
      if (i === 0) return;
      const { x, y } = this.standPoint(checkpoint.tileX, checkpoint.tileY);
      const lantern = this.add.sprite(x, y, 'lantern', 0).setOrigin(0.5, 1);
      this.lanterns[i] = lantern;
      if (i <= this.run.checkpoint) this.lightLantern(lantern);
    });
  }

  private spawnEntity(entity: LevelEntity): void {
    const { x, y } = this.standPoint(entity.tileX, entity.tileY);

    switch (entity.kind) {
      case 'coal':
        this.coals.add(new Coal(this, x, y, this.ground));
        break;
      case 'campfire': {
        const campfire = new Campfire(this, x, y);
        this.campfires.add(campfire);
        this.campfireTargets.add(campfire.snowballTarget);
        break;
      }
      case 'bucket': {
        const bucket = this.physics.add.staticImage(x, y - TILE / 2 - 4, 'bucket');
        this.buckets.add(bucket);
        // Покачивается, чтобы было видно, что это предмет, а не декорация.
        this.tweens.add({ targets: bucket, y: bucket.y - 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        break;
      }
      case 'santa': {
        this.santa = this.add.image(x, y, 'santa').setOrigin(0.5, 1);
        // Зона начинается за две клетки до Санты, чтобы герой остановился перед ним,
        // и тянется на всю высоту уровня, чтобы финиш нельзя было перепрыгнуть.
        const levelHeight = this.level.height * TILE;
        this.finishZone = this.add.zone(x - TILE, levelHeight / 2, TILE * 2, levelHeight);
        this.physics.add.existing(this.finishZone, true);
        break;
      }
    }
  }

  // --- Столкновения ---

  private createCollisions(): void {
    const physics = this.physics;

    physics.add.collider(this.player, this.ground);
    physics.add.collider(this.coals, this.ground);
    // Угольки не проходят друг сквозь друга: столкнувшись, расходятся в разные стороны.
    physics.add.collider(this.coals, this.coals, (first, second) => {
      const a = first as Coal;
      const b = second as Coal;
      a.turnAwayFrom(b.x);
      b.turnAwayFrom(a.x);
    });
    physics.add.collider(this.snowballs, this.ground, (ball) => this.burstSnowball(ball as Snowball));

    physics.add.overlap(this.player, this.coals, (_player, coal) => this.touchCoal(coal as Coal));
    physics.add.overlap(this.player, this.campfires, () => this.player.die('melt'));
    physics.add.overlap(this.player, this.buckets, (_player, bucket) => {
      (bucket as Phaser.GameObjects.Image).destroy();
      this.player.giveBucket();
      audio.play('pickup');
    });

    physics.add.overlap(this.snowballs, this.coals, (ball, coal) => {
      const snowball = ball as Snowball;
      const target = coal as Coal;
      if (!snowball.active || !target.isAlive) return;
      this.extinguishCoal(target);
      this.burstSnowball(snowball);
    });
    // Костёр снежком не погасить: снежок тает, а из костра выскакивают угольки.
    physics.add.overlap(this.snowballs, this.campfireTargets, (ball, target) => {
      const snowball = ball as Snowball;
      if (!snowball.active) return;
      this.burstSnowball(snowball);
      this.eruptCampfire((target as Phaser.GameObjects.Zone).getData('campfire') as Campfire);
    });

    if (this.finishZone) physics.add.overlap(this.player, this.finishZone, this.finish, undefined, this);
  }

  /** Герой коснулся уголька: сверху — гасит его, иначе тает сам. */
  private touchCoal(coal: Coal): void {
    if (this.player.isDead || !coal.isAlive) return;

    const body = this.player.body;
    // Где были ступни героя до этого шага физики: при быстром падении он успевает
    // «провалиться» в уголёк, и по текущему положению прыжок сверху не распознать.
    const previousBottom = body.prev.y + body.height;
    const fromAbove = body.velocity.y > 0 && previousBottom <= coal.body.top + 8;

    if (fromAbove) {
      this.extinguishCoal(coal);
      this.player.bounce();
    } else {
      this.player.die('melt');
    }
  }

  /** Из костра, в который попал снежок, выскакивают два уголька: влево и вправо. */
  private eruptCampfire(fire: Campfire): void {
    if (!fire.erupt()) return;
    audio.play('erupt');

    this.smokePuff.explode(10, fire.x, fire.y - 16);
    for (const direction of [-1, 1]) {
      // Чуть раздвинуты, чтобы не появиться друг в друге.
      const coal = new Coal(this, fire.x + direction * 12, fire.y, this.ground);
      this.coals.add(coal);
      coal.launch(direction);
    }
  }

  private extinguishCoal(coal: Coal): void {
    this.smokePuff.explode(8, coal.x, coal.y - 12);
    coal.extinguish();
    audio.play('stomp');
  }

  // --- Снежки ---

  private throwSnowball(x: number, y: number, direction: number): void {
    if (this.snowballs.countActive() >= SNOWBALL.maxAlive) return;
    this.snowballs.add(new Snowball(this, x, y, direction));
    audio.play('throw');
  }

  private burstSnowball(ball: Snowball): void {
    if (!ball.active) return;
    this.snowPuff.explode(6, ball.x, ball.y);
    ball.destroy();
    audio.play('snowburst');
  }

  private createEffects(): void {
    this.snowPuff = this.add.particles(0, 0, 'pixel', {
      speed: { min: 40, max: 140 },
      lifespan: 320,
      gravityY: 500,
      scale: 2,
      alpha: { start: 1, end: 0 },
      emitting: false,
    });
    this.smokePuff = this.add.particles(0, 0, 'pixel', {
      tint: 0x9aa0ad,
      speed: { min: 20, max: 70 },
      angle: { min: 200, max: 340 },
      lifespan: 500,
      gravityY: -120,
      scale: 3,
      alpha: { start: 0.9, end: 0 },
      emitting: false,
    });
  }

  // --- Гибель, проигрыш и финиш ---

  private onPlayerDied(): void {
    const next: RunState = { ...this.run, deaths: this.run.deaths + 1 };

    // На тестовой площадке жизни не тратятся.
    if (!this.level.isTest) next.livesLeft -= 1;

    if (next.livesLeft > 0) {
      this.scene.restart(next);
      return;
    }

    this.run = next;
    this.updateStatus();
    this.showGameOver();
  }

  /** Жизни кончились: попытка не удалась, уровень начинается заново. */
  private showGameOver(): void {
    this.finished = true;
    audio.play('gameOver');
    this.showOverlay([
      'Снеговик растаял…',
      '',
      `Попытка ${this.run.attempt} не удалась`,
      '',
      'Пробел — попробовать ещё раз',
    ]);

    // Небольшая пауза, чтобы клавиша, зажатая в момент гибели, не перезапустила игру сразу.
    this.time.delayedCall(500, () => {
      this.input.keyboard!.once('keydown-SPACE', () => this.startNewAttempt());
    });
  }

  private startNewAttempt(): void {
    this.scene.restart({ attempt: this.run.attempt + 1 } satisfies Partial<RunState>);
  }

  /** Герой дошёл до Санты: отдаёт письмо, игра показывает итог. */
  private finish(): void {
    if (this.finished || this.player.isDead || !this.santa) return;
    this.finished = true;
    this.player.freeze();

    const letter = this.add.image(this.player.x, this.player.y - 30, 'letter').setDepth(20);
    this.tweens.add({
      targets: letter,
      x: this.santa.x,
      // Письмо прилетает Санте в руки.
      y: this.santa.y - 30,
      duration: 700,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        letter.destroy();
        this.showWinScreen();
      },
    });
  }

  private showWinScreen(): void {
    audio.play('win');
    const result = this.level.isTest
      ? `Время: ${formatTime(this.run.elapsedMs)}   Растаял раз: ${this.run.deaths}`
      : `Попытка: ${this.run.attempt}   Время: ${formatTime(this.run.elapsedMs)}`;
    this.showOverlay(['Письмо доставлено!', 'С Новым годом!', '', result, '', 'R — сыграть ещё раз']);
  }

  /** Затемняет экран и показывает текст по центру. */
  private showOverlay(lines: string[]): void {
    this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x0b1220, 0.75)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 1);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, lines.join('\n'), {
        fontFamily: 'monospace',
        fontSize: '28px',
        color: '#ffffff',
        align: 'center',
        lineSpacing: 8,
      })
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH + 2);
  }

  // --- Интерфейс и клавиши ---

  /**
   * Высота и длина полного прыжка с разбега в клетках — ориентир для дизайна уровня.
   * Считается тем же шагом 1/60 с, что и физика, поэтому совпадает с игрой.
   */
  private jumpMetrics(): { height: number; length: number } {
    const dt = 1 / 60;
    let velocity = -PLAYER.jumpSpeed;
    let y = 0;
    let peak = 0;
    let airTime = 0;
    do {
      velocity += GRAVITY * dt;
      y += velocity * dt;
      airTime += dt;
      peak = Math.min(peak, y);
    } while (y < 0);
    return { height: -peak / TILE, length: (PLAYER.runSpeed * airTime) / TILE };
  }

  private createHud(): void {
    const style = {
      fontFamily: 'monospace',
      fontSize: '16px',
      color: '#ffffff',
      backgroundColor: '#0b122099',
      padding: { x: 8, y: 6 },
    };

    if (this.level.isTest) {
      const jump = this.jumpMetrics();
      const sections = this.level.checkpoints.map((c, i) => `${i + 1} ${c.name}`).join(' · ');
      const lines = [
        '←/→ или A/D — бег · пробел/↑/W — прыжок · X — снежок (нужно ведро) · R — заново',
        `Участки: ${sections}`,
        `H — хитбоксы · прыжок: высота ${jump.height.toFixed(1)} кл., длина ${jump.length.toFixed(1)} кл.`,
      ];
      this.add
        .text(12, 10, lines.join('\n'), { ...style, fontSize: '13px', wordWrap: { width: GAME_WIDTH - 24 } })
        .setScrollFactor(0)
        .setDepth(HUD_DEPTH);
      this.statusText = this.add.text(GAME_WIDTH - 12, GAME_HEIGHT - 12, '', style).setOrigin(1, 1);
    } else {
      this.statusText = this.add.text(12, 10, '', style);
      this.audioText = this.add
        .text(GAME_WIDTH - 12, 10, '', { ...style, fontSize: '13px' })
        .setOrigin(1, 0)
        .setScrollFactor(0)
        .setDepth(HUD_DEPTH);
      this.updateAudioHint();
    }

    this.statusText.setScrollFactor(0).setDepth(HUD_DEPTH);
    this.updateStatus();
  }

  private updateStatus(): void {
    const parts: string[] = [];
    if (this.level.isTest) {
      parts.push(`Время ${formatTime(this.run.elapsedMs)}`, `Растаял раз: ${this.run.deaths}`);
    } else {
      const hearts = '♥'.repeat(this.run.livesLeft) + '♡'.repeat(LIVES - this.run.livesLeft);
      parts.push(hearts, `Попытка ${this.run.attempt}`, formatTime(this.run.elapsedMs));
    }
    if (this.player.hasBucket) parts.push('Ведро: X — снежок');

    const status = parts.join(' · ');
    if (this.statusText.text !== status) this.statusText.setText(status);
  }

  private updateAudioHint(): void {
    const state = (on: boolean) => (on ? 'вкл' : 'выкл');
    this.audioText?.setText(`M — музыка: ${state(audio.musicOn)} · N — звуки: ${state(audio.soundOn)}`);
  }

  /**
   * Подписка на нажатие клавиши-команды. Движок может доставить одно и то же нажатие
   * повторно, если в том же кадре пришло ещё одно событие клавиатуры (например,
   * автоповтор зажатой стрелки), — такие повторы и удержание клавиши отсекаются.
   */
  private onKeyDown(key: string, handler: () => void): void {
    this.input.keyboard!.on(`keydown-${key}`, (event: KeyboardEvent) => {
      if (event.repeat || handledKeyEvents.has(event)) return;
      handledKeyEvents.add(event);
      handler();
    });
  }

  private bindKeys(): void {
    this.onKeyDown('M', () => {
      audio.toggleMusic();
      this.updateAudioHint();
    });
    this.onKeyDown('N', () => {
      audio.toggleSound();
      this.updateAudioHint();
    });

    // R — начать уровень с самого начала. Незаконченная попытка идёт в счёт.
    this.onKeyDown('R', () => {
      const won = this.finished && this.run.livesLeft > 0;
      this.scene.restart({ attempt: won ? 1 : this.run.attempt + 1 } satisfies Partial<RunState>);
    });

    // Остальное — отладка: в собранной игре доступно только на тестовой площадке.
    if (!import.meta.env.DEV && !this.level.isTest) return;

    // Цифры переносят к контрольной точке.
    const digits = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
    this.level.checkpoints.forEach((_, i) => {
      this.onKeyDown(digits[i], () => {
        if (this.finished || this.player.isDead) return;
        const spawn = this.spawnPoint(i);
        this.player.respawn(spawn.x, spawn.y);
        this.run.checkpoint = i;
        this.run.hasBucket = this.player.hasBucket;
      });
    });

    this.onKeyDown('H', () => {
      const world = this.physics.world;
      if (!world.debugGraphic) {
        world.createDebugGraphic();
        return;
      }
      world.drawDebug = !world.drawDebug;
      if (!world.drawDebug) world.debugGraphic.clear();
    });
  }
}
