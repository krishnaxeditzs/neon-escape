import Phaser from 'phaser';

/**
 * Kinematic moving platform.
 * The desired position follows a smooth ping-pong curve; velocity is derived
 * from that curve so Arcade Physics can push the player horizontally while
 * the scene also carries the player vertically.
 */
export default class MovingPlatform {
  constructor(scene, def, options = {}) {
    this.scene = scene;
    this.def = def;
    this.tileKey = options.tileKey || 'plat-mov-tile';
    this.accent = options.accent ?? 0x9d4dff;
    this.duration = def.duration ?? 2400;
    this.startX = def.x;
    this.startY = def.y;
    this.dx = (def.axis === 'x' ? def.distance : 0) ?? 0;
    this.dy = (def.axis === 'y' ? def.distance : 0) ?? 0;
    this.elapsed = Math.random() * this.duration;
    this.deltaX = 0;
    this.deltaY = 0;
    this.lastX = def.x;
    this.lastY = def.y;
    this.width = def.w;
    this.height = def.h;

    this.visual = scene.add
      .tileSprite(def.x, def.y, def.w, def.h, this.tileKey)
      .setOrigin(0, 0)
      .setDepth(6);
    this.glow = scene.add
      .rectangle(def.x, def.y + 2, def.w, 10, this.accent, 0.35)
      .setOrigin(0, 0.5)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(5);

    this.sprite = scene.physics.add.image(def.x + def.w / 2, def.y + def.h / 2, 'pixel');
    this.sprite.setVisible(false);
    this.sprite.body.setAllowGravity(false);
    this.sprite.body.setImmovable(true);
    this.sprite.body.setSize(def.w, def.h);
    this.sprite.body.setFriction(1, 1);
    this.sprite.isMovingPlatform = true;
    scene.movingPlatformBodies.add(this.sprite);
  }

  update(dtMs) {
    this.elapsed = (this.elapsed + dtMs) % (this.duration * 2);
    const t = this.elapsed < this.duration ? this.elapsed / this.duration : 2 - this.elapsed / this.duration;
    const eased = (1 - Math.cos(Math.PI * t)) / 2;
    const targetX = this.startX + this.dx * eased;
    const targetY = this.startY + this.dy * eased;

    const dt = Math.max(16, dtMs) / 1000;
    const vx = Phaser.Math.Clamp((targetX - this.lastX) / dt, -420, 420);
    const vy = Phaser.Math.Clamp((targetY - this.lastY) / dt, -420, 420);
    this.sprite.body.setVelocity(vx, vy);

    this.deltaX = targetX - this.lastX;
    this.deltaY = targetY - this.lastY;
    this.lastX = targetX;
    this.lastY = targetY;

    this.visual.setPosition(this.sprite.x - this.width / 2, this.sprite.y - this.height / 2);
    this.glow.setPosition(this.sprite.x, this.sprite.y - this.height / 2 + 2);
  }

  get x() {
    return this.sprite.x - this.width / 2;
  }

  get y() {
    return this.sprite.y - this.height / 2;
  }

  get top() {
    return this.sprite.y - this.height / 2;
  }

  get left() {
    return this.sprite.x - this.width / 2;
  }

  get right() {
    return this.sprite.x + this.width / 2;
  }
}
