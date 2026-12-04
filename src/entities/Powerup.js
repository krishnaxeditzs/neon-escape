import Phaser from 'phaser';
import { POWERUP_DEFS } from '../config/gameConfig.js';

/**
 * Floating power-up pickup.
 */
export default class Powerup extends Phaser.Physics.Arcade.Image {
  constructor(scene, def) {
    const config = POWERUP_DEFS[def.type] || POWERUP_DEFS.shield;
    super(scene, def.x, def.y, config.icon);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.powerupType = def.type;
    this.config = config;
    this.collected = false;
    this.setDepth(10);
    this.body.setAllowGravity(false);
    this.body.setCircle(18, 2, 2);

    this.halo = scene.add
      .image(def.x, def.y, 'ui-glow')
      .setScale(0.13)
      .setAlpha(0.5)
      .setTint(config.color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(9);

    scene.tweens.add({
      targets: this,
      y: def.y - 9,
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene.tweens.add({
      targets: this,
      angle: { from: -6, to: 6 },
      duration: 1700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene.tweens.add({
      targets: this.halo,
      alpha: { from: 0.32, to: 0.65 },
      scale: { from: 0.12, to: 0.17 },
      duration: 1000,
      yoyo: true,
      repeat: -1,
    });
  }

  update() {
    if (this.halo) this.halo.setPosition(this.x, this.y);
  }

  collect() {
    if (this.collected) return;
    this.collected = true;
    this.body.enable = false;
    this.halo.destroy();
    this.halo = null;
    this.scene.tweens.add({
      targets: this,
      scale: 1.6,
      alpha: 0,
      duration: 260,
      ease: 'Quad.easeOut',
      onComplete: () => this.destroy(),
    });
  }
}
