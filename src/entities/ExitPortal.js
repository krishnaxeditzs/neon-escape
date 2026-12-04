import Phaser from 'phaser';

/**
 * Level exit portal. Visual layers animate independently; the trigger is a
 * static physics zone at the portal mouth.
 */
export default class ExitPortal {
  constructor(scene, x, y, accent = 0x39e8ff) {
    this.scene = scene;
    this.x = x;
    this.y = y;

    this.base = scene.add.image(x, y + 4, 'portal').setOrigin(0.5, 1).setDepth(6);
    this.ring = scene.add.image(x, y - 96, 'portal-ring').setDepth(7).setAlpha(0.9);
    this.ring.setBlendMode(Phaser.BlendModes.ADD);

    this.beam = scene.add
      .rectangle(x, y - 96, 18, 190, accent, 0.12)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(5);

    this.zone = scene.add.zone(x, y - 86, 86, 150);
    scene.physics.add.existing(this.zone, true);
    this.zone.isExitPortal = true;

    scene.tweens.add({
      targets: this.ring,
      angle: 360,
      duration: 9000,
      repeat: -1,
    });
    scene.tweens.add({
      targets: this.base,
      scaleX: { from: 0.97, to: 1.03 },
      scaleY: { from: 0.97, to: 1.03 },
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene.tweens.add({
      targets: this.beam,
      alpha: { from: 0.06, to: 0.2 },
      duration: 1200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.particles = null;
    if (scene.settings.effects) {
      this.particles = scene.add.particles(x, y - 90, 'dot', {
        speedY: { min: -60, max: -150 },
        speedX: { min: -18, max: 18 },
        scale: { start: 0.5, end: 0 },
        alpha: { start: 0.7, end: 0 },
        lifespan: 1400,
        frequency: 160,
        blendMode: 'ADD',
        tint: [0x39e8ff, 0x9d4dff, 0xff3dae],
        emitZone: {
          type: 'random',
          source: new Phaser.Geom.Ellipse(0, 0, 60, 90),
          quantity: 1,
        },
      });
      this.particles.setDepth(7);
    }
  }

  update(time) {
    this.ring.rotation = time * 0.0004;
    this.ring.setScale(1 + Math.sin(time * 0.002) * 0.03);
  }

  complete() {
    if (this.particles) {
      this.particles.explode(26, this.x, this.y - 90);
      this.particles.stop();
    }
  }
}
