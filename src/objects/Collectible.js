import Phaser from 'phaser';

/**
 * Energy orb. Special orbs count toward the 3-orb star requirement.
 */
export default class Orb extends Phaser.Physics.Arcade.Image {
  constructor(scene, def) {
    const texture = def.special ? 'orb-special' : 'orb-energy';
    super(scene, def.x, def.y, texture);
    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.special = Boolean(def.special);
    this.collected = false;
    this.baseY = def.y;
    this.setDepth(9);
    this.body.setAllowGravity(false);
    this.body.setCircle(this.special ? 18 : 10, this.special ? 8 : 3, this.special ? 8 : 3);

    this.glow = scene.add
      .image(def.x, def.y, 'ui-glow')
      .setScale(this.special ? 0.16 : 0.08)
      .setAlpha(this.special ? 0.55 : 0.3)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(8)
      .setTint(this.special ? 0x39e8ff : 0x43ffb0);

    scene.tweens.add({
      targets: this,
      y: def.y - (this.special ? 10 : 6),
      duration: this.special ? 1500 : 1900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
      delay: Math.random() * 500,
    });
    scene.tweens.add({
      targets: this.glow,
      alpha: { from: this.special ? 0.4 : 0.2, to: this.special ? 0.8 : 0.42 },
      scale: { from: this.special ? 0.14 : 0.06, to: this.special ? 0.2 : 0.1 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    if (this.special) {
      scene.tweens.add({
        targets: this,
        angle: 360,
        duration: 9000,
        repeat: -1,
      });
    }
  }

  update() {
    this.glow.setPosition(this.x, this.y);
  }

  collect() {
    if (this.collected) return;
    this.collected = true;
    this.body.enable = false;
    this.glow.destroy();
    this.scene.tweens.add({
      targets: this,
      scale: 0.1,
      alpha: 0,
      y: this.y - 26,
      duration: 220,
      ease: 'Quad.easeOut',
      onComplete: () => this.destroy(),
    });
  }
}
