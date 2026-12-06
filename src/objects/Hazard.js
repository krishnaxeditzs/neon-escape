import Phaser from 'phaser';

/**
 * Static spike strip. Collision body is shorter than the art so the player
 * is only hurt by the blade zone, not the base plate.
 */
export class SpikeStrip {
  constructor(scene, def, options = {}) {
    this.scene = scene;
    this.def = def;
    this.visual = scene.add
      .tileSprite(def.x, def.y, def.w, 28, options.tileKey || 'spike')
      .setOrigin(0, 0)
      .setDepth(7);
    this.bodySprite = scene.hazardGroup
      .create(def.x + def.w / 2, def.y + 14, 'pixel')
      .setVisible(false);
    this.bodySprite.setDisplaySize(def.w, 20);
    this.bodySprite.refreshBody();
    this.bodySprite.hazardType = 'spikes';
    this.bodySprite.hazardX = def.x + def.w / 2;
  }
}

/**
 * Timed laser barrier. Cycles ON -> OFF -> warning blink -> ON.
 * The collision body only exists while the beam is live.
 */
export class LaserBarrier {
  constructor(scene, def, options = {}) {
    this.scene = scene;
    this.def = def;
    this.accent = options.accent ?? 0xff416d;
    this.period = def.period ?? 2600;
    this.onTime = def.onTime ?? 1200;
    this.phase = def.phase ?? 0;
    const cx = def.x + def.w / 2;
    const cy = def.y + def.h / 2;
    this.cx = cx;
    this.cy = cy;

    this.beam = scene.add
      .rectangle(cx, cy, def.w, def.h, 0xff416d, 0.85)
      .setDepth(8);
    this.core = scene.add
      .rectangle(cx, cy, Math.max(2, def.w - 6), Math.max(2, def.h - 2), 0xffd0dc, 0.95)
      .setDepth(9);
    this.glow = scene.add
      .rectangle(cx, cy, def.w + 20, def.h + 20, 0xff416d, 0.16)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(7);

    const horizontal = def.orientation === 'horizontal';
    this.nodeA = scene.add
      .image(horizontal ? def.x - 2 : cx, horizontal ? cy : def.y - 2, 'laser-node')
      .setTint(this.accent)
      .setDepth(9);
    this.nodeB = scene.add
      .image(horizontal ? def.x + def.w + 2 : cx, horizontal ? cy : def.y + def.h + 2, 'laser-node')
      .setTint(this.accent)
      .setDepth(9);

    this.bodySprite = scene.hazardGroup
      .create(cx, cy, 'pixel')
      .setVisible(false);
    this.bodySprite.setDisplaySize(def.w, def.h);
    this.bodySprite.refreshBody();
    this.bodySprite.hazardType = 'laser';
    this.bodySprite.hazardX = cx;

    this.lastOn = null;
    this.baseAlpha = 0.85;
  }

  update(time) {
    const t = (time + this.phase) % this.period;
    const on = t < this.onTime;
    const warning = !on && t > this.period - 520;
    const body = this.bodySprite.body;

    if (on) {
      this.beam.setAlpha(0.8 + Math.sin(time * 0.02) * 0.12);
      this.core.setAlpha(1);
      this.glow.setAlpha(0.2 + Math.sin(time * 0.03) * 0.05);
      body.enable = true;
    } else {
      const blink = warning ? (Math.floor(time / 90) % 2 === 0 ? 0.45 : 0.08) : 0.06;
      this.beam.setAlpha(blink * 0.5);
      this.core.setAlpha(warning ? blink : 0.05);
      this.glow.setAlpha(warning ? 0.12 : 0.02);
      body.enable = false;
    }
    if (this.lastOn !== on) {
      this.lastOn = on;
      this.nodeA.setTint(on ? 0xff416d : this.accent);
      this.nodeB.setTint(on ? 0xff416d : this.accent);
    }
  }
}

/**
 * Floating electric hazard that patrols between two points.
 */
export class ElectricHazard {
  constructor(scene, def, options = {}) {
    this.scene = scene;
    this.def = def;
    this.accent = options.accent ?? 0x9d4dff;
    this.toX = def.toX ?? def.x;
    this.toY = def.toY ?? def.y;

    this.sprite = scene.electricGroup.create(def.x, def.y, 'electric');
    this.sprite.setDepth(9);
    this.sprite.body.setAllowGravity(false);
    this.sprite.body.setImmovable(true);
    const radius = def.r + 6;
    this.sprite.body.setCircle(radius, 42 - radius, 42 - radius);
    this.sprite.hazardType = 'electric';
    this.sprite.hazardX = def.x;

    this.glow = scene.add
      .image(def.x, def.y, 'ui-glow')
      .setScale(0.36)
      .setAlpha(0.4)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(8)
      .setTint(this.accent);

    scene.tweens.add({
      targets: this.sprite,
      x: this.toX,
      y: this.toY,
      duration: def.duration ?? 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    scene.tweens.add({
      targets: this.sprite,
      angle: 360,
      duration: 7000,
      repeat: -1,
    });
    scene.tweens.add({
      targets: this.glow,
      alpha: { from: 0.25, to: 0.55 },
      scale: { from: 0.32, to: 0.42 },
      duration: 900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  update() {
    this.glow.setPosition(this.sprite.x, this.sprite.y);
    this.sprite.hazardX = this.sprite.x;
  }
}

/**
 * Cyber Core orbiting energy node. A ring of charged nodes circles a pivot,
 * creating a timing pattern the player can learn and dash through.
 * Uses the scene's existing electric collision group.
 */
export class OrbitingHazard {
  constructor(scene, def, options = {}) {
    this.scene = scene;
    this.def = def;
    this.centerX = def.x;
    this.centerY = def.y;
    this.radius = def.radius ?? 110;
    this.count = def.count ?? 3;
    this.speed = def.speed ?? 0.0009;
    this.elapsed = def.phase ?? 0;
    this.accent = options.accent ?? 0xff3dae;
    this.nodes = [];

    const hitRadius = (def.r ?? 18) + 4;
    for (let i = 0; i < this.count; i += 1) {
      const sprite = scene.electricGroup.create(def.x, def.y, 'electric').setDepth(9);
      sprite.setTint(this.accent);
      sprite.body.setAllowGravity(false);
      sprite.body.setImmovable(true);
      sprite.body.setCircle(hitRadius, 42 - hitRadius, 42 - hitRadius);
      sprite.hazardType = 'electric';
      sprite.hazardX = def.x;
      this.nodes.push(sprite);
    }

    this.pivot = scene.add
      .image(def.x, def.y, 'ui-glow')
      .setScale(0.22)
      .setTint(this.accent)
      .setAlpha(0.35)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(6);
  }

  update(time) {
    this.elapsed = (this.def.phase ?? 0) + time * this.speed;
    this.nodes.forEach((sprite, index) => {
      const angle = this.elapsed + (index * Math.PI * 2) / this.count;
      const x = this.centerX + Math.cos(angle) * this.radius;
      const y = this.centerY + Math.sin(angle) * this.radius;
      sprite.body.reset(x, y);
      sprite.hazardX = x;
    });
  }
}
