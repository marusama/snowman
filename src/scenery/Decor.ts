import * as Phaser from 'phaser';
import { ART_SCALE } from '../art/pixelArt';
import { SCENERY, type Point } from '../art/scenery';
import { TILE } from '../config';
import { Tile, type LevelData } from '../level/types';
import { addGlow } from './glow';

/**
 * Декорации стоят за уровнем и персонажами. Лампочки и их свечения лежат на разных
 * глубинах: одинаковые объекты идут подряд, и видеокарта рисует каждую группу за раз.
 */
const DEPTH = { props: -10, wires: -9, bulbs: -8, glows: -7 };

const BULB_COLORS = [0xff4d5a, 0xffd166, 0x5df2a0, 0x5cc8ff, 0xff7ad9];

/** Гирлянда соединяет соседние столбики, если между ними не больше стольких клеток. */
const MAX_GARLAND_SPAN = 13;
/** Длинная гирлянда под платформой режется на провисающие отрезки такой длины, в клетках. */
const PLATFORM_GARLAND_SPAN = 6;
/** Запас за краем экрана, в пределах которого огоньки ещё рисуются, px. */
const CULL_MARGIN = 48;

interface Bulb {
  x: number;
  core: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
}

/**
 * Украшения уровня: ёлки, подарки, столбики и гирлянды с огоньками.
 * Только украшение — ни герой, ни враги с ним не взаимодействуют.
 */
export class Decor {
  private readonly bulbs: Bulb[] = [];
  private readonly wires: Phaser.GameObjects.Graphics;

  constructor(
    private readonly scene: Phaser.Scene,
    level: LevelData,
    bigTreeBulbs: Point[],
  ) {
    this.wires = scene.add.graphics().setDepth(DEPTH.wires);
    this.placeProps(level, bigTreeBulbs);
    this.hangPlatformGarlands(level);
  }

  /** Прячет огоньки за пределами экрана: их сотни, а видно одновременно несколько десятков. */
  update(camera: Phaser.Cameras.Scene2D.Camera): void {
    const left = camera.worldView.left - CULL_MARGIN;
    const right = camera.worldView.right + CULL_MARGIN;
    for (const bulb of this.bulbs) {
      const visible = bulb.x > left && bulb.x < right;
      if (bulb.core.visible !== visible) {
        bulb.core.setVisible(visible);
        bulb.glow.setVisible(visible);
      }
    }
  }

  /** Лампочка: цветная точка и мерцающее свечение вокруг неё. */
  private addBulb(x: number, y: number, color: number, delay: number, glowScale = 1): void {
    const core = this.scene.add.image(x, y, 'pixel').setScale(2).setTint(color).setDepth(DEPTH.bulbs);
    const glow = addGlow(this.scene, x, y, { tint: color, scale: glowScale, alpha: 0.3, depth: DEPTH.glows });
    this.scene.tweens.add({ targets: glow, alpha: 1, duration: 650, delay, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.bulbs.push({ x, core, glow });
  }

  /** Провисающая гирлянда между двумя точками. Огоньки загораются волной слева направо. */
  private addGarland(from: Point, to: Point): void {
    const length = Phaser.Math.Distance.Between(from.x, from.y, to.x, to.y);
    const sag = Math.min(26, length * 0.12);
    const at = (t: number): Point => ({
      x: Phaser.Math.Linear(from.x, to.x, t),
      y: Phaser.Math.Linear(from.y, to.y, t) + sag * 4 * t * (1 - t),
    });
    const snap = (value: number) => Math.round(value / ART_SCALE) * ART_SCALE;

    this.wires.fillStyle(0x1b2a4a);
    const steps = Math.ceil(length / ART_SCALE);
    for (let i = 0; i <= steps; i++) {
      const point = at(i / steps);
      this.wires.fillRect(snap(point.x), snap(point.y), ART_SCALE, ART_SCALE);
    }

    const count = Math.max(2, Math.round(length / 18));
    for (let i = 0; i < count; i++) {
      const point = at((i + 0.5) / count);
      const index = this.bulbs.length;
      this.addBulb(snap(point.x) + 1, snap(point.y) + 4, BULB_COLORS[index % BULB_COLORS.length], (index % 6) * 180);
    }
  }

  /** Ставит предметы с карты и натягивает гирлянды между столбиками. */
  private placeProps(level: LevelData, bigTreeBulbs: Point[]): void {
    const postTops: Point[] = [];

    for (const item of level.decor) {
      const x = item.tileX * TILE + TILE / 2;
      const y = (item.tileY + 1) * TILE;

      if (item.kind === 'fir') {
        const variant = item.tileX % SCENERY.firs.length;
        this.scene.add.image(x, y, `fir-${variant}`).setOrigin(0.5, 1).setDepth(DEPTH.props);
      } else if (item.kind === 'gift') {
        const variant = item.tileX % SCENERY.gift.variants;
        this.scene.add.image(x, y, `gift-${variant}`).setOrigin(0.5, 1).setDepth(DEPTH.props);
      } else if (item.kind === 'post') {
        this.scene.add.image(x, y, 'post').setOrigin(0.5, 1).setDepth(DEPTH.props);
        postTops.push({ x, y: y - SCENERY.post.height * ART_SCALE + 4 });
      } else {
        this.scene.add.image(x, y, 'tree').setOrigin(0.5, 1).setDepth(DEPTH.props);
        const left = x - (SCENERY.bigTree.width * ART_SCALE) / 2;
        const top = y - SCENERY.bigTree.height * ART_SCALE;
        bigTreeBulbs.forEach((bulb, i) => {
          // Первая точка — звезда на макушке: она золотая и светится сильнее.
          const isStar = i === 0;
          this.addBulb(
            left + (bulb.x + 0.5) * ART_SCALE,
            top + (bulb.y + 0.5) * ART_SCALE,
            isStar ? 0xffe08a : BULB_COLORS[(i + item.tileX) % BULB_COLORS.length],
            ((i * 5 + item.tileX) % 7) * 160,
            // На ёлке огоньки висят тесно, поэтому свечение у них меньше, чем у гирлянд.
            isStar ? 1.6 : 0.6,
          );
        });
      }
    }

    postTops.sort((a, b) => a.x - b.x);
    for (let i = 0; i + 1 < postTops.length; i++) {
      const from = postTops[i];
      const to = postTops[i + 1];
      if (to.x - from.x <= MAX_GARLAND_SPAN * TILE) this.addGarland(from, to);
    }
  }

  /** Вешает гирлянды под висящими ледяными платформами — их на карте отмечать не нужно. */
  private hangPlatformGarlands(level: LevelData): void {
    for (let row = 0; row < level.height - 1; row++) {
      let runStart = -1;
      for (let col = 0; col <= level.width; col++) {
        const hanging =
          col < level.width && level.tiles[row][col] === Tile.Brick && level.tiles[row + 1][col] === Tile.Empty;
        if (hanging && runStart < 0) runStart = col;
        if (hanging || runStart < 0) continue;

        const runLength = col - runStart;
        if (runLength >= 3) {
          const y = (row + 1) * TILE;
          const segments = Math.ceil(runLength / PLATFORM_GARLAND_SPAN);
          for (let s = 0; s < segments; s++) {
            const fromX = (runStart + (runLength * s) / segments) * TILE + 4;
            const toX = (runStart + (runLength * (s + 1)) / segments) * TILE - 4;
            this.addGarland({ x: fromX, y }, { x: toX, y });
          }
        }
        runStart = -1;
      }
    }
  }
}
