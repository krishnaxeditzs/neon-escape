import Phaser from 'phaser';
import { WORLD_WIDTH, WORLD_HEIGHT } from '../config/gameConfig.js';

/**
 * Animated parallax background shared by all menu screens.
 * Three distinct depth layers plus a starfield and drifting light orbs.
 */
export function createMenuBackground(scene) {
  const sky = scene.add
    .tileSprite(0, 0, WORLD_WIDTH, WORLD_HEIGHT, 'bg-sky')
    .setOrigin(0)
    .setDepth(-30);

  const far = scene.add
    .tileSprite(0, 220, WORLD_WIDTH, 500, 'bg-far')
    .setOrigin(0)
    .setDepth(-28)
    .setAlpha(0.75);

  const mid = scene.add
    .tileSprite(0, 300, WORLD_WIDTH, 420, 'bg-mid')
    .setOrigin(0)
    .setDepth(-26)
    .setAlpha(0.9);

  const grid = scene.add
    .tileSprite(0, 340, WORLD_WIDTH, WORLD_HEIGHT - 340, 'grid-tile')
    .setOrigin(0)
    .setDepth(-24)
    .setAlpha(0.5);

  const near = scene.add
    .tileSprite(0, WORLD_HEIGHT - 140, WORLD_WIDTH, 140, 'bg-near')
    .setOrigin(0)
    .setDepth(-12)
    .setAlpha(0.4);

  const stars = scene.add.particles(0, 0, 'dot', {
    x: { min: 0, max: WORLD_WIDTH },
    y: { min: 0, max: WORLD_HEIGHT },
    lifespan: { min: 5000, max: 11000 },
    speedY: { min: -22, max: -6 },
    speedX: { min: -6, max: 6 },
    scale: { start: 0.35, end: 0 },
    alpha: { start: 0.7, end: 0 },
    quantity: 1,
    frequency: 160,
    blendMode: 'ADD',
    tint: [0x39e8ff, 0xff3dae, 0xeaf7ff, 0x9d4dff],
  });
  stars.setDepth(-20);

  const orbs = [];
  for (let i = 0; i < 3; i += 1) {
    const orb = scene.add
      .image(200 + i * 420, 180 + (i % 2) * 260, 'ui-glow')
      .setScale(0.7 + i * 0.25)
      .setAlpha(0.15)
      .setTint([0x39e8ff, 0xff3dae, 0x9d4dff][i])
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(-22);
    scene.tweens.add({
      targets: orb,
      y: orb.y + 40,
      alpha: { from: 0.08, to: 0.22 },
      duration: 4200 + i * 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    orbs.push(orb);
  }

  const lightBand = scene.add
    .rectangle(0, 470, WORLD_WIDTH, 2, 0x39e8ff, 0.13)
    .setOrigin(0)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(-18);
  const lightBand2 = scene.add
    .rectangle(0, 620, WORLD_WIDTH, 1, 0xff3dae, 0.16)
    .setOrigin(0)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setDepth(-18);

  return {
    sky,
    far,
    mid,
    near,
    update(time, delta) {
      far.tilePositionX += delta * 0.004;
      mid.tilePositionX += delta * 0.011;
      grid.tilePositionY -= delta * 0.006;
      near.tilePositionX += delta * 0.03;
      lightBand.x = ((time * 0.05) % WORLD_WIDTH) - WORLD_WIDTH * 0.5;
      lightBand2.x = WORLD_WIDTH * 0.5 - ((time * 0.035) % WORLD_WIDTH);
    },
  };
}

/** Soft vertical fade used behind menu panels. */
export function createPanel(scene, x, y, width, height, accent = 0x39e8ff) {
  const graphics = scene.add.graphics();
  graphics.fillStyle(0x0a1024, 0.9);
  graphics.fillRoundedRect(x, y, width, height, 16);
  graphics.lineStyle(1.5, accent, 0.6);
  graphics.strokeRoundedRect(x, y, width, height, 16);
  graphics.fillStyle(accent, 0.14);
  graphics.fillRect(x + 18, y, width - 36, 2);
  return graphics;
}
