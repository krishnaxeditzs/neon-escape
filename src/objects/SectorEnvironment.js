import Phaser from 'phaser';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../config/gameConfig.js';
import { sectorArt } from '../levels/sectorThemes.js';

const seeded = (seed) => {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

/**
 * Builds one sector's environment: sky, three parallax layers, atmosphere
 * wash, ambient particle field and ground decorations.
 *
 * Everything is data-driven from sectorThemes.js, so environments differ in
 * silhouette and motion, not just hue. All layers are static textures and a
 * single low-count particle emitter, which keeps integrated GPUs and phones
 * comfortable.
 */
export default class SectorEnvironment {
  constructor(scene, sector, level, settings = {}) {
    this.scene = scene;
    this.sector = sector;
    this.art = sectorArt(sector.id);
    this.settings = settings;

    // Scroll-factor-zero objects are offset by the render camera's centre-zoom
    // correction so they cover the full 1920x1080 target at 1.5x zoom.
    const fixedX = WORLD_WIDTH / 4;
    const fixedY = WORLD_HEIGHT / 4;

    this.sky = scene.add
      .tileSprite(fixedX, fixedY, WORLD_WIDTH, WORLD_HEIGHT, this.art.sky)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(-30);

    this.far = scene.add
      .tileSprite(fixedX, 200 + fixedY, WORLD_WIDTH, 440, this.art.far)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(-28)
      .setAlpha(0.9);

    this.mid = scene.add
      .tileSprite(fixedX, 280 + fixedY, WORLD_WIDTH, 460, this.art.mid)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(-26);

    this.near = scene.add
      .tileSprite(fixedX, WORLD_HEIGHT - 150 + fixedY, WORLD_WIDTH, 160, this.art.near)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(-9)
      .setAlpha(0.55);

    // Atmosphere wash: the sector's own haze colour sits over the parallax so
    // the whole scene reads as one environment.
    this.wash = scene.add
      .rectangle(fixedX, fixedY, WORLD_WIDTH, WORLD_HEIGHT, sector.palette.haze, 0.045)
      .setOrigin(0)
      .setScrollFactor(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(-19);

    this.particles = settings.effects === false ? null : this.createAmbient(fixedX, fixedY);
    this.decor = this.createDecor(level);
  }

  createAmbient(fixedX, fixedY) {
    const p = this.sector.particles;
    const emitter = this.scene.add.particles(0, 0, 'dot', {
      x: { min: fixedX, max: fixedX + WORLD_WIDTH },
      y: { min: fixedY, max: fixedY + WORLD_HEIGHT },
      lifespan: p.lifespan,
      frequency: p.frequency,
      speedY: p.speedY,
      speedX: p.speedX,
      scale: p.scale,
      alpha: p.alpha,
      tint: p.tint,
      blendMode: p.blend,
    });
    emitter.setScrollFactor(0).setDepth(-18);
    return emitter;
  }

  /**
   * Environmental storytelling: sector silhouettes are planted on real
   * platforms so the architecture of each world reads during traversal.
   */
  createDecor(level) {
    const objects = [];
    const platforms = level.platforms || [];
    if (!platforms.length) return objects;

    const rand = seeded(level.width + this.sector.id * 733);
    const count = Math.min(9, Math.max(3, Math.round(level.width / 560)));

    for (let i = 0; i < count; i += 1) {
      const platform = platforms[Math.floor(rand() * platforms.length)];
      if (!platform) break;
      const scale = 0.6 + rand() * 0.8;
      objects.push(
        this.scene.add
          .image(
            platform.x + platform.w * (0.15 + rand() * 0.7),
            platform.y + 4,
            this.art.decor
          )
          .setOrigin(0.5, 1)
          .setScale(scale, scale * (0.85 + rand() * 0.3))
          .setAlpha(0.34 + rand() * 0.3)
          .setFlipX(rand() > 0.5)
          .setDepth(-12)
      );
    }

    // Authored props override the generated scatter for story beats.
    (level.props || []).forEach((prop) => {
      objects.push(
        this.scene.add
          .image(prop.x, prop.y, this.art.decor)
          .setOrigin(0.5, 1)
          .setScale(prop.scale ?? 1)
          .setAlpha(prop.alpha ?? 0.6)
          .setDepth(-12)
      );
    });

    return objects;
  }

  update(time) {
    const scroll = this.scene.cameras.main.scrollX;
    this.far.tilePositionX = scroll * 0.06;
    this.mid.tilePositionX = scroll * 0.17;
    this.near.tilePositionX = scroll * 0.48 + time * 0.008;
    this.wash.setAlpha(0.035 + Math.sin(time * 0.0006) * 0.012);
  }

  destroy() {
    [this.sky, this.far, this.mid, this.near, this.wash, this.particles]
      .filter(Boolean)
      .forEach((object) => object.destroy());
    this.decor.forEach((object) => object.destroy());
    this.decor = [];
  }
}
