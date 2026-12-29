import * as Phaser from 'phaser';
import { GAME_WIDTH, GRAVITY, PLAYER, TILE } from '../config';
import { Snowman } from '../entities/Snowman';
import { buildTestLevel, type LevelData } from '../level/testLevel';

export class GameScene extends Phaser.Scene {
  private level!: LevelData;
  private player!: Snowman;

  constructor() {
    super('Game');
  }

  create(): void {
    this.level = buildTestLevel();
    const widthPx = this.level.width * TILE;
    const heightPx = this.level.height * TILE;

    const map = this.make.tilemap({ data: this.level.tiles, tileWidth: TILE, tileHeight: TILE });
    const tileset = map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0)!;
    const layer = map.createLayer(0, tileset, 0, 0)!;
    layer.setCollisionByExclusion([-1]);

    for (const label of this.level.labels) {
      this.add.text(label.tileX * TILE, label.tileY * TILE, label.text, {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#9fb7d9',
      });
    }

    // Границы мира держат героя по бокам; снизу мир открыт, чтобы можно было упасть в яму.
    this.physics.world.setBounds(0, 0, widthPx, heightPx);
    this.physics.world.checkCollision.down = false;

    const start = this.spawnPoint(0);
    this.player = new Snowman(this, start.x, start.y);
    this.physics.add.collider(this.player, layer);

    const camera = this.cameras.main;
    camera.setBounds(0, 0, widthPx, heightPx);
    camera.startFollow(this.player, true, 0.15, 0.15);
    camera.setDeadzone(80, 60);

    this.createHud();
    this.bindDebugKeys();
  }

  update(_time: number, delta: number): void {
    this.player.tick(delta);

    // Упал в яму — возвращаем к началу текущего участка.
    if (this.player.y > this.level.height * TILE + 100) {
      const spawn = this.spawnPoint(this.currentCheckpoint());
      this.player.respawn(spawn.x, spawn.y);
    }
  }

  /** Точка появления: ступни на поверхности земли по центру клетки. */
  private spawnPoint(checkpointIndex: number): { x: number; y: number } {
    const checkpoint = this.level.checkpoints[checkpointIndex];
    return { x: checkpoint.tileX * TILE + TILE / 2, y: this.level.groundRow * TILE };
  }

  /** Последний участок, начало которого герой уже прошёл. */
  private currentCheckpoint(): number {
    let index = 0;
    this.level.checkpoints.forEach((checkpoint, i) => {
      if (this.player.x >= checkpoint.tileX * TILE) index = i;
    });
    return index;
  }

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
    const jump = this.jumpMetrics();
    const sections = this.level.checkpoints.map((c, i) => `${i + 1} — ${c.name}`).join(', ');
    const lines = [
      '←/→ или A/D — бег, пробел/↑/W — прыжок (дольше держишь — выше)',
      `Участки: ${sections}.  H — хитбоксы`,
      `Прыжок: высота ${jump.height.toFixed(1)} кл., длина ${jump.length.toFixed(1)} кл.`,
    ];

    this.add
      .text(12, 10, lines.join('\n'), {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ffffff',
        backgroundColor: '#0b122099',
        padding: { x: 8, y: 6 },
        wordWrap: { width: GAME_WIDTH - 24 },
      })
      .setScrollFactor(0)
      .setDepth(100);
  }

  private bindDebugKeys(): void {
    const keyboard = this.input.keyboard!;

    // Цифры переносят к началу участка.
    const digits = ['ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE'];
    this.level.checkpoints.forEach((_, i) => {
      keyboard.on(`keydown-${digits[i]}`, () => {
        const spawn = this.spawnPoint(i);
        this.player.respawn(spawn.x, spawn.y);
      });
    });

    keyboard.on('keydown-H', () => {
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
