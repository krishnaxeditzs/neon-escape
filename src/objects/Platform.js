import Phaser from 'phaser';

/**
 * Solid platform: a neon tile strip with a static collision body.
 * Collision uses an invisible pixel image so arbitrary platform sizes are
 * cheap and reliable.
 */
export default class Platform {
  constructor(scene, def, options = {}) {
    this.scene = scene;
    this.def = { ...def };
    const { x, y, w, h } = def;
    const accent = options.accent ?? 0x39e8ff;
    const tileKey = options.tileKey || `plat-tile-${options.themeIndex || 1}`;
    this.slippery = Boolean(def.slippery);

    this.visual = scene.add.tileSprite(x, y, w, h, tileKey).setOrigin(0, 0).setDepth(4);
    this.glow = scene.add
      .rectangle(x, y + 2, w, 10, accent, 0.16)
      .setOrigin(0, 0.5)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(3);
    this.underGlow = scene.add
      .rectangle(x + w / 2, y + h, w * 0.9, 10, accent, 0.07)
      .setOrigin(0.5, 0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(3);

    scene.tweens.add({
      targets: this.glow,
      alpha: { from: 0.1, to: 0.26 },
      duration: 2200 + Math.random() * 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.bodySprite = scene.solidGroup
      .create(x + w / 2, y + h / 2, 'pixel')
      .setVisible(false);
    this.bodySprite.setDisplaySize(w, h);
    this.bodySprite.refreshBody();
    this.bodySprite.setDepth(0);
  }

  destroy() {
    this.visual.destroy();
    this.glow.destroy();
    this.underGlow.destroy();
    this.bodySprite.destroy();
  }
}

/**
 * Timed platform: blinks as a warning, then disables its collision body.
 * Used in the factory and shadow worlds.
 */
export class VanishingPlatform {
  constructor(scene, def, options = {}) {
    this.scene = scene;
    this.def = def;
    this.onTime = def.onTime ?? 1800;
    this.offTime = def.offTime ?? 1100;
    this.phase = def.phase ?? 0;
    this.period = this.onTime + this.offTime;
    this.active = true;

    this.tileKey = options.vanishTileKey || options.tileKey || 'plat-vanish-tile';
    this.visual = scene.add
      .tileSprite(def.x, def.y, def.w, def.h, this.tileKey)
      .setOrigin(0, 0)
      .setDepth(4);
    this.glow = scene.add
      .rectangle(def.x, def.y + 2, def.w, 10, 0xff3dae, 0.2)
      .setOrigin(0, 0.5)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(3);

    this.bodySprite = scene.solidGroup
      .create(def.x + def.w / 2, def.y + def.h / 2, 'pixel')
      .setVisible(false);
    this.bodySprite.setDisplaySize(def.w, def.h);
    this.bodySprite.refreshBody();

    this.ghost = scene.add
      .image(def.x + def.w / 2, def.y + def.h / 2, 'pixel')
      .setTint(0xff3dae)
      .setAlpha(0.12)
      .setDisplaySize(def.w, def.h)
      .setDepth(3);

    this.stateLabel = scene.add
      .text(def.x + def.w / 2, def.y - 16, '', {
        fontFamily: 'Consolas, monospace',
        fontSize: '11px',
        color: '#FF3DAE',
      })
      .setOrigin(0.5)
      .setAlpha(0.85)
      .setDepth(9);
    void options;
  }

  update(time) {
    const t = (time + this.phase) % this.period;
    const isActive = t < this.onTime;
    const warning = isActive && t > this.onTime - 600;
    if (isActive !== this.active) {
      this.active = isActive;
      this.bodySprite.body.enable = isActive;
      if (!isActive) this.scene.playerEffect?.('platformDown', { x: this.def.x + this.def.w / 2, y: this.def.y });
    }
    if (isActive) {
      const blink = warning ? 0.45 + Math.sin(time * 0.035) * 0.35 : 0.92;
      this.visual.setAlpha(blink);
      this.glow.setAlpha(warning ? 0.5 : 0.24);
      this.ghost.setAlpha(0.1);
      this.stateLabel.setText(warning ? 'COLLAPSE' : '');
    } else {
      this.visual.setAlpha(0.06);
      this.glow.setAlpha(0.03);
      this.ghost.setAlpha(0.05);
      this.stateLabel.setText('OFFLINE');
    }
  }
}
