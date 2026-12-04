import Phaser from 'phaser';
import { POWERUP_DEFS } from '../config/gameConfig.js';

/**
 * Owns active power-up state, timers, shield visuals and orb magnet physics.
 */
export default class PowerupSystem {
  constructor(scene, player) {
    this.scene = scene;
    this.player = player;
    this.active = new Map();
    this.shieldSprite = null;
    this.magnetGlow = null;
    this.attracted = new Set();
    this.speedTrailTimer = 0;
  }

  activate(type) {
    const def = POWERUP_DEFS[type];
    if (!def) return;

    if (type === 'air') {
      this.player.grantAirCharge();
      this.scene.events.emit('toast', 'AIR CHARGE +1');
      this.scene.playerEffect?.('powerup', { type, x: this.player.x, y: this.player.y });
      return;
    }

    this.active.set(type, { def, remaining: def.durationMs, total: def.durationMs });
    this.scene.events.emit('toast', def.label);

    if (type === 'shield') this.ensureShield();
    if (type === 'speed') this.player.speedMultiplier = def.speedMultiplier;
    if (type === 'magnet') this.ensureMagnetGlow();
    this.scene.playerEffect?.('powerup', { type, x: this.player.x, y: this.player.y });
  }

  ensureShield() {
    if (this.shieldSprite) return;
    this.shieldSprite = this.scene.add
      .image(this.player.x, this.player.y, 'shield-bubble')
      .setScale(0.86)
      .setAlpha(0.8)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(21);
    this.scene.tweens.add({
      targets: this.shieldSprite,
      scale: { from: 0.8, to: 0.92 },
      alpha: { from: 0.62, to: 0.9 },
      duration: 700,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  removeShield(consumed = false) {
    if (this.shieldSprite) {
      const sprite = this.shieldSprite;
      this.shieldSprite = null;
      this.scene.tweens.killTweensOf(sprite);
      this.scene.tweens.add({
        targets: sprite,
        scale: consumed ? 1.25 : 0.2,
        alpha: 0,
        duration: 240,
        onComplete: () => sprite.destroy(),
      });
    }
    this.active.delete('shield');
  }

  ensureMagnetGlow() {
    if (this.magnetGlow) return;
    this.magnetGlow = this.scene.add
      .image(this.player.x, this.player.y, 'ui-glow')
      .setScale(0.65)
      .setAlpha(0.18)
      .setTint(0xff3dae)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(18);
    this.scene.tweens.add({
      targets: this.magnetGlow,
      scale: { from: 0.55, to: 0.72 },
      duration: 800,
      yoyo: true,
      repeat: -1,
    });
  }

  update(dtMs) {
    this.active.forEach((entry, type) => {
      entry.remaining -= dtMs;
      if (entry.remaining <= 0) this.expire(type);
    });

    if (this.shieldSprite) {
      this.shieldSprite.setPosition(this.player.x, this.player.y);
    }
    if (this.magnetGlow) {
      this.magnetGlow.setPosition(this.player.x, this.player.y);
    }

    const magnet = this.active.get('magnet');
    if (magnet) this.applyMagnet(magnet.def.radius);

    if (this.active.has('speed')) {
      this.speedTrailTimer -= dtMs;
      if (this.speedTrailTimer <= 0 && this.scene.settings.effects) {
        this.speedTrailTimer = 90;
        this.scene.playerEffect?.('speedTrail', { x: this.player.x, y: this.player.y });
      }
    }
  }

  applyMagnet(radius) {
    const orbs = this.scene.orbs?.getChildren?.() ?? [];
    orbs.forEach((orb) => {
      if (!orb.active || orb.collected) return;
      const distance = Phaser.Math.Distance.Between(orb.x, orb.y, this.player.x, this.player.y);
      if (distance < radius && orb.body && orb.body.enable) {
        const angle = Phaser.Math.Angle.Between(orb.x, orb.y, this.player.x, this.player.y);
        const speed = 180 + (radius - distance) * 1.6;
        orb.body.setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
        this.attracted.add(orb);
      }
    });
  }

  expire(type) {
    this.active.delete(type);
    if (type === 'speed') {
      this.player.speedMultiplier = 1;
    }
    if (type === 'shield') {
      this.removeShield(false);
      this.scene.playerEffect?.('shieldExpire', { x: this.player.x, y: this.player.y });
    }
    if (type === 'magnet') {
      this.attracted.forEach((orb) => {
        if (orb.body && orb.active) orb.body.setVelocity(0, 0);
      });
      this.attracted.clear();
      if (this.magnetGlow) {
        this.magnetGlow.destroy();
        this.magnetGlow = null;
      }
    }
    this.scene.events.emit('powerup:expired', type);
  }

  /** Returns true when a shield absorbed the hit. */
  absorbHit() {
    if (!this.active.has('shield')) return false;
    this.removeShield(true);
    this.scene.playerEffect?.('shieldBreak', { x: this.player.x, y: this.player.y });
    this.player.invulnerable = 1000;
    return true;
  }

  has(type) {
    return this.active.has(type);
  }

  getActiveList() {
    const list = [];
    this.active.forEach((entry, type) => {
      list.push({
        type,
        label: entry.def.short,
        color: entry.def.color,
        remaining: Math.max(0, entry.remaining),
        total: entry.total || 1,
        ratio: Math.max(0, Math.min(1, entry.remaining / (entry.total || 1))),
      });
    });
    return list;
  }

  reset() {
    this.active.clear();
    if (this.shieldSprite) {
      this.shieldSprite.destroy();
      this.shieldSprite = null;
    }
    if (this.magnetGlow) {
      this.magnetGlow.destroy();
      this.magnetGlow = null;
    }
    this.player.speedMultiplier = 1;
    this.attracted.clear();
  }
}
