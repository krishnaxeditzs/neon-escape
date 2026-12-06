import Phaser from 'phaser';

/**
 * Two-way teleport relay used by the Shadow Zone. Gameplay decides when a
 * teleport is allowed; this object only owns the visuals.
 */
export default class TeleportGate {
  constructor(scene, def, accent) {
    this.def = def;
    this.x = def.x;
    this.y = def.y;
    this.toX = def.toX;
    this.toY = def.toY;

    this.ring = scene.add
      .image(def.x, def.y, 'ui-glow')
      .setScale(0.3)
      .setTint(accent)
      .setAlpha(0.4)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(5);

    this.core = scene.add
      .image(def.x, def.y, 'orb-special')
      .setScale(0.62)
      .setTint(accent)
      .setAlpha(0.85)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(6);

    scene.tweens.add({
      targets: this.core,
      angle: 360,
      duration: 5200,
      repeat: -1,
    });
    scene.tweens.add({
      targets: this.ring,
      scale: { from: 0.28, to: 0.4 },
      alpha: { from: 0.22, to: 0.5 },
      duration: 1300,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  contains(x, y, radius = 26) {
    return Phaser.Math.Distance.Between(x, y, this.x, this.y) < radius;
  }

  arrive(x, y) {
    this.core.setPosition(x, y);
    this.ring.setPosition(x, y);
  }
}
