import Phaser from 'phaser';

/**
 * Static spike strip. Collision body is shorter than the art so the player
 * is only hurt by the blade zone, not the base plate.
 */
export class SpikeStrip {
  constructor(scene, def) {
    this.scene = scene;
    this.def = def;
    this.visual = scene.add
      .tileSprite(def.x, def.y, def.w, 28, 'spike')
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
  constructor(scene, def) {
    this.scene = scene;
    this.def = def;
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
      .setDepth(9);
    this.nodeB = scene.add
      .image(horizontal ? def.x + def.w + 2 : cx, horizontal ? cy : def.y + def.h + 2, 'laser-node')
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
      this.nodeA.setTint(on ? 0xff416d : 0x64709c);
      this.nodeB.setTint(on ? 0xff416d : 0x64709c);
    }
  }
}

/**
 * Floating electric hazard that patrols between two points.
 */
export class ElectricHazard {
  constructor(scene, def) {
    this.scene = scene;
    this.def = def;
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
      .setTint(0x9d4dff);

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
