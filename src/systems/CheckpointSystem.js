import Phaser from 'phaser';

/**
 * Checkpoint beacons. Touching one sets it as the respawn point and lights it
 * up. Checkpoints are never placed inside hazards (validated by level data).
 */
export default class CheckpointSystem {
  constructor(scene, defs, spawn) {
    this.scene = scene;
    this.spawn = spawn;
    this.beacons = [];

    // Static trigger group, one body per beacon.
    this.group = scene.physics.add.staticGroup();

    defs.forEach((def, index) => {
      const image = scene.add.image(def.x, def.y + 4, 'checkpoint-off').setOrigin(0.5, 1).setDepth(7);
      const glow = scene.add
        .image(def.x, def.y - 74, 'ui-glow')
        .setScale(0.22)
        .setAlpha(0.12)
        .setTint(0x43ffb0)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(6);

      const body = this.group.create(def.x, def.y - 52, 'pixel').setVisible(false);
      body.setDisplaySize(76, 108);
      body.refreshBody();
      body.checkpointIndex = index;
      body.beaconImage = image;
      body.beaconGlow = glow;

      scene.tweens.add({
        targets: glow,
        alpha: { from: 0.08, to: 0.16 },
        duration: 1800 + index * 200,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      this.beacons.push({ def, image, glow, body, active: false });
    });

    this.activeIndex = -1;
    this.time = 0;
  }

  activate(index) {
    const beacon = this.beacons[index];
    if (!beacon || beacon.active) return;
    beacon.active = true;
    this.activeIndex = index;
    beacon.image.setTexture('checkpoint-on');
    beacon.image.setScale(1.15);
    this.scene.tweens.add({
      targets: beacon.image,
      scale: 1,
      duration: 320,
      ease: 'Back.easeOut',
    });
    this.scene.tweens.killTweensOf(beacon.glow);
    beacon.glow.setAlpha(0.55);
    this.scene.tweens.add({
      targets: beacon.glow,
      alpha: { from: 0.35, to: 0.7 },
      scale: { from: 0.24, to: 0.34 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.scene.playerEffect?.('checkpoint', { x: beacon.def.x, y: beacon.def.y - 70 });
  }

  /** Respawn position (player centre) for the latest checkpoint or level spawn. */
  getSpawn() {
    if (this.activeIndex >= 0) {
      const def = this.beacons[this.activeIndex].def;
      return { x: def.x, y: def.y - 36 };
    }
    return { x: this.spawn.x, y: this.spawn.y - 36 };
  }

  get activeLabel() {
    return this.activeIndex >= 0 ? `CHECKPOINT ${this.activeIndex + 1}` : 'START';
  }

  reset() {
    this.activeIndex = -1;
    this.beacons.forEach((beacon) => {
      beacon.active = false;
      beacon.image.setTexture('checkpoint-off');
    });
  }
}
