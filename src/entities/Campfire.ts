import * as Phaser from 'phaser';
import { addGlow } from '../scenery/glow';

/**
 * Костёр — неподвижная опасность. Его нельзя погасить, только перепрыгнуть;
 * касание растапливает героя. От попадания снежка из костра выскакивают угольки —
 * но только один раз.
 */
export class Campfire extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;

  /** Угольки из этого костра уже выскакивали. */
  private erupted = false;

  /**
   * Зона попадания для снежков — размером с видимое пламя. Она больше хитбокса,
   * опасного для героя: тот нарочно мал, и снежок по дуге его перелетал бы.
   */
  readonly snowballTarget: Phaser.GameObjects.Zone;
  private readonly sparks: Phaser.GameObjects.Particles.ParticleEmitter;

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

    this.snowballTarget = scene.add.zone(x, y - 15, 24, 30);
    scene.physics.add.existing(this.snowballTarget, true);
    this.snowballTarget.setData('campfire', this);

    // Тёплое мерцающее свечение вокруг огня.
    const glow = addGlow(scene, x, y - 12, { tint: 0xff9a3c, alpha: 0.5, large: true });
    scene.tweens.add({ targets: glow, alpha: 0.8, scale: 1.12, duration: 220, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // Искры над огнём.
    this.sparks = scene.add.particles(x, y - 18, 'pixel', {
      tint: [0xf77f00, 0xfcbf49, 0xd62828],
      x: { min: -6, max: 6 },
      speedX: { min: -14, max: 14 },
      speedY: { min: -70, max: -30 },
      lifespan: { min: 350, max: 800 },
      alpha: { start: 1, end: 0 },
      frequency: 160,
    });
  }

  /**
   * Попадание снежка. Возвращает `true`, если костёр «выстрелил» угольками:
   * это случается только при первом попадании, дальше снежки просто тают.
   */
  erupt(): boolean {
    if (this.erupted) return false;
    this.erupted = true;
    // Сноп искр. Сам спрайт не увеличиваем: вместе с ним вырос бы и хитбокс.
    this.sparks.emitParticle(18);
    return true;
  }
}
