import Phaser from 'phaser';
import { applyRenderCamera } from '../utils/CameraSpace.js';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  FONTS,
  PALETTE,
  rateLevel,
} from '../config/gameConfig.js';
import Player from '../entities/Player.js';
import ExitPortal from '../entities/ExitPortal.js';
import Powerup from '../entities/Powerup.js';
import Platform, { VanishingPlatform } from '../objects/Platform.js';
import Ramp from '../objects/Ramp.js';
import { SpikeStrip, LaserBarrier, ElectricHazard, OrbitingHazard } from '../objects/Hazard.js';
import MovingPlatform from '../objects/MovingPlatform.js';
import SectorEnvironment from '../objects/SectorEnvironment.js';
import TeleportGate from '../objects/TeleportGate.js';
import Orb from '../objects/Collectible.js';
import PowerupSystem from '../systems/PowerupSystem.js';
import CheckpointSystem from '../systems/CheckpointSystem.js';
import SlopeSystem from '../systems/SlopeSystem.js';
import { saveManager } from '../systems/SaveManager.js';
import { audio } from '../systems/AudioManager.js';
import { input } from '../systems/InputManager.js';
import { haptic } from '../systems/HapticManager.js';
import { LEVELS } from '../levels/levelData.js';
import { getWorldTheme, getLevelNumber } from '../levels/worldData.js';
import { sectorArt } from '../levels/sectorThemes.js';

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('GameScene');
  }

  init(data) {
    this.levelIndex = Phaser.Math.Clamp(data?.level ?? 0, 0, LEVELS.length - 1);
  }

  create() {
    applyRenderCamera(this);
    this.level = LEVELS[this.levelIndex];
    this.theme = getWorldTheme(this.levelIndex);
    this.sector = this.theme.sector;
    this.settings = saveManager.getSettings();
    this.stats = { timeMs: 0, deaths: 0, orbs: 0, energy: 0, score: 0 };
    this.isDead = false;
    this.isComplete = false;
    this.isPaused = false;
    this.pendingRestart = false;
    this.pendingMenu = false;

    this.cameras.main.fadeIn(320, 8, 11, 24);
    this.physics.world.setBounds(0, 0, this.level.width, 1800);
    this.cameras.main.setBounds(0, 0, this.level.width, WORLD_HEIGHT);

    this.createGroups();
    this.createBackdrop();
    this.buildLevel();
    this.createPlayer();
    this.createColliders();
    this.setupCamera();
    this.launchUI();
    this.attachLifecycle();
    this.maybeShowSectorIntro();

    audio.playMusic(this.sector.music);
    const touch = this.registry.get('touch');
    if (touch) {
      touch.setMode(this.settings.touchMode);
      touch.show();
    }

    this.events.once('shutdown', () => this.cleanup());
  }

  createGroups() {
    this.solidGroup = this.physics.add.staticGroup();
    this.hazardGroup = this.physics.add.staticGroup();
    this.electricGroup = this.physics.add.group({ allowGravity: false, immovable: true });
    this.movingPlatformBodies = this.physics.add.group({ allowGravity: false, immovable: true });
    this.orbs = this.physics.add.group({ allowGravity: false });
    this.powerupGroup = this.physics.add.group({ allowGravity: false });
  }

  createBackdrop() {
    // Each sector owns its sky, parallax silhouettes, atmosphere wash, ambient
    // particles and decorations; see SectorEnvironment and sectorThemes.js.
    this.environment = new SectorEnvironment(this, this.sector, this.level, this.settings);

    // Effect emitters keep the render-camera centre-zoom correction.
    const fixedX = WORLD_WIDTH / 4;
    const fixedY = WORLD_HEIGHT / 4;

    if (this.settings.effects) {
      this.stars = this.add.particles(0, 0, 'dot', {
        x: { min: fixedX, max: fixedX + WORLD_WIDTH },
        y: { min: fixedY, max: fixedY + WORLD_HEIGHT * 0.75 },
        lifespan: { min: 4000, max: 9000 },
        speedY: { min: -12, max: -3 },
        scale: { start: 0.28, end: 0 },
        alpha: { start: 0.55, end: 0 },
        frequency: 260,
        blendMode: 'ADD',
        tint: [0x39e8ff, 0xeaf7ff, 0x9d4dff],
      });
      this.stars.setScrollFactor(0).setDepth(-20);
    }

    if (this.settings.effects) {
      this.spark = this.add.particles(0, 0, 'dot', {
        speed: { min: 60, max: 240 },
        lifespan: { min: 280, max: 620 },
        scale: { start: 0.55, end: 0 },
        alpha: { start: 0.95, end: 0 },
        gravityY: 260,
        blendMode: 'ADD',
        emitting: false,
        tint: [0x39e8ff, 0xeaf7ff, 0xff3dae, 0x43ffb0],
      });
      this.spark.setDepth(26);

      this.dust = this.add.particles(0, 0, 'dot', {
        speed: { min: 20, max: 100 },
        angle: { min: 195, max: 345 },
        lifespan: { min: 260, max: 480 },
        scale: { start: 0.45, end: 0 },
        alpha: { start: 0.4, end: 0 },
        gravityY: 120,
        emitting: false,
        tint: [0x39e8ff, 0x9fb3d9],
      });
      this.dust.setDepth(24);
    }
  }

  buildLevel() {
    const art = sectorArt(this.sector.id);
    const platformOptions = {
      // Sector-specific tile art, shape language included.
      tileKey: art.platform,
      vanishTileKey: art.vanishing,
      accent: this.theme.accent,
    };
    this.solidPlatforms = this.level.platforms.map(
      (def) => new Platform(this, def, platformOptions)
    );

    const spikeOptions = { tileKey: art.spike };
    this.level.spikes?.forEach((def) => new SpikeStrip(this, def, spikeOptions));
    this.ramps = (this.level.ramps || []).map(
      (def) => new Ramp(this, def, { accent: this.theme.accent })
    );
    this.slopeSystem = new SlopeSystem(this, this.ramps);
    const hazardOptions = { accent: this.sector.palette.accent2 };
    this.lasers = (this.level.lasers || []).map(
      (def) => new LaserBarrier(this, def, hazardOptions)
    );
    this.electrics = (this.level.electrics || []).map(
      (def) => new ElectricHazard(this, def, hazardOptions)
    );
    this.vanishPlatforms = (this.level.vanishingPlatforms || []).map(
      (def) => new VanishingPlatform(this, def, platformOptions)
    );
    const movingOptions = { tileKey: art.moving, accent: this.theme.accent };
    this.movingPlatforms = (this.level.movingPlatforms || []).map(
      (def) => new MovingPlatform(this, def, movingOptions)
    );

    this.checkpointSystem = new CheckpointSystem(
      this,
      this.level.checkpoints || [],
      this.level.spawn
    );

    this.level.orbs.forEach((def) => {
      const orb = new Orb(this, def);
      this.orbs.add(orb);
    });

    this.pickups = (this.level.powerups || []).map((def) => {
      const pickup = new Powerup(this, def);
      this.powerupGroup.add(pickup);
      return pickup;
    });

    this.portal = new ExitPortal(this, this.level.exit.x, this.level.exit.y, this.theme.accent);
    this.createSectorMechanics();
    this.createHints();
  }

  createHints() {
    this.hintObjects = (this.level.hints || []).map((hint) => {
      const label = this.add
        .text(0, 0, hint.text, {
          fontFamily: FONTS.mono,
          fontSize: '13px',
          color: '#CFFBFF',
        })
        .setOrigin(0.5);
      const width = label.width + 34;
      const bg = this.add.graphics();
      bg.fillStyle(0x070c1c, 0.82);
      bg.fillRoundedRect(-width / 2, -16, width, 32, 8);
      bg.lineStyle(1, this.theme.accent, 0.55);
      bg.strokeRoundedRect(-width / 2, -16, width, 32, 8);
      bg.fillStyle(this.theme.accent, 0.8);
      bg.fillRect(-width / 2 + 6, -14, 2, 28);

      const container = this.add.container(hint.x, hint.y, [bg, label]).setDepth(15).setAlpha(0);
      return { container, x: hint.x, visible: false };
    });
  }

  createPlayer() {
    const spawn = this.level.spawn;
    this.player = new Player(this, spawn.x, spawn.y - 36);
    this.player.speedMultiplier = 1;
    this.powerupSystem = new PowerupSystem(this, this.player);
    this.lastHudPowerups = '';
  }

  createColliders() {
    this.physics.add.collider(this.player, this.solidGroup);
    this.physics.add.collider(this.player, this.movingPlatformBodies);
    this.physics.add.overlap(this.player, this.hazardGroup, (player, hazard) =>
      this.handleHazard(hazard)
    );
    this.physics.add.overlap(this.player, this.electricGroup, (player, hazard) =>
      this.handleHazard(hazard)
    );
    this.physics.add.overlap(this.player, this.checkpointSystem.group, (player, body) => {
      if (body.checkpointIndex !== undefined) {
        this.checkpointSystem.activate(body.checkpointIndex);
      }
    });
    this.physics.add.overlap(this.player, this.orbs, (player, orb) => this.collectOrb(orb));
    this.physics.add.overlap(this.player, this.powerupGroup, (player, pickup) =>
      this.collectPowerup(pickup)
    );
    this.physics.add.overlap(this.player, this.portal.zone, () => this.completeLevel());
  }

  setupCamera() {
    const cam = this.cameras.main;
    cam.startFollow(this.player, true, 0.1, 0.1, 0, 70);
    cam.setDeadzone(160, 130);
    cam.setBounds(0, 0, this.level.width, WORLD_HEIGHT);
  }

  launchUI() {
    this.scene.launch('UIScene', {
      levelIndex: this.levelIndex,
      stageNumber: getLevelNumber(this.levelIndex),
      levelName: this.level.name,
      objective: this.level.objective,
      intro: this.level.intro,
      theme: this.theme,
      sector: this.sector,
    });
  }

  attachLifecycle() {
    this.visibilityHandler = () => {
      if (document.hidden && !this.isPaused && !this.isComplete) this.pauseGame();
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);
  }

  cleanup() {
    document.removeEventListener('visibilitychange', this.visibilityHandler);
    this.environment?.destroy();
    this.environment = null;
    const touch = this.registry.get('touch');
    if (touch) touch.hide();
    if (this.scene.isActive('UIScene') || this.scene.isPaused('UIScene')) {
      this.scene.stop('UIScene');
    }
  }

  // ------------------------------------------------------------- gameplay ---
  update(time, delta) {
    input.update();

    if (this.pendingRestart) {
      this.pendingRestart = false;
      this.scene.restart({ level: this.levelIndex });
      input.endFrame();
      return;
    }
    if (this.pendingMenu) {
      this.pendingMenu = false;
      this.scene.stop('UIScene');
      this.scene.start('MenuScene');
      input.endFrame();
      return;
    }

    if (!this.isComplete && input.consume('pause')) {
      this.pauseGame();
      return;
    }

    const dt = Math.min(delta, 50);
    if (!this.isDead && !this.isComplete) {
      this.stats.timeMs += dt;
      // Arcade has already stepped this frame, so resolve slopes before the
      // player reads its grounded state.
      this.slopeSystem.update(this.player);
    }

    this.player.update(dt, input);
    this.environment.update(time);
    this.updateSectorMechanics(time, dt);
    this.movingPlatforms.forEach((mp) => mp.update(dt));
    this.carryPlayer();
    this.vanishPlatforms.forEach((vp) => vp.update(time));
    this.lasers.forEach((laser) => laser.update(time));
    this.electrics.forEach((e) => e.update());
    this.orbs.children.iterate((orb) => {
      if (orb.active) orb.update();
      return true;
    });
    this.pickups.forEach((pickup) => {
      if (pickup.active) pickup.update();
    });
    this.powerupSystem.update(dt);
    this.portal.update(time);
    this.updateHints();
    this.checkVoid();
    this.emitHud();

    input.endFrame();
  }

  /** Sector mechanics: teleport relays, orbiting hazards, crosswind, ice. */
  createSectorMechanics() {
    const accent = this.sector.palette.accent2;
    this.portals = (this.level.portals || []).map(
      (def) => new TeleportGate(this, def, this.sector.palette.accent)
    );
    this.portalCooldown = 0;
    this.orbitingHazards = (this.level.orbits || []).map(
      (def) => new OrbitingHazard(this, def, { accent: this.sector.palette.accent })
    );
    this.slipperyPlatforms = (this.level.platforms || []).filter((def) => def.slippery);

    this.windZones = (this.level.wind || []).map((def, index) => {
      const visual = this.add
        .rectangle(def.x, def.y, def.w, def.h, accent, 0.045)
        .setOrigin(0)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(-8);
      const streaks = [];
      for (let i = 0; i < 4; i += 1) {
        streaks.push(
          this.add
            .rectangle(def.x + 12, def.y + 16 + i * (def.h / 5), def.w * 0.34, 2, accent, 0.16)
            .setOrigin(0)
            .setBlendMode(Phaser.BlendModes.ADD)
            .setDepth(-7)
        );
      }
      return { def, visual, streaks, offset: index * 0.23 };
    });
  }

  updateSectorMechanics(time, dt) {
    this.orbitingHazards?.forEach((hazard) => hazard.update(time));
    this.windZones?.forEach((zone) => {
      const drift = (time * 0.00016 + zone.offset) % 1;
      zone.streaks.forEach((streak, i) => {
        streak.x = zone.def.x + ((drift + i * 0.24) % 1) * zone.def.w * 0.55;
      });
    });
    this.applyWind(dt);
    this.applyGroundGrip();
    this.checkPortals();
  }

  applyWind(dt) {
    if (!this.windZones?.length || this.isDead || this.isComplete) return;
    const seconds = dt / 1000;
    const { x, y } = this.player;
    this.windZones.forEach(({ def }) => {
      const inside = x > def.x && x < def.x + def.w && y > def.y && y < def.y + def.h;
      if (inside) this.player.body.velocity.x += (def.forceX ?? 260) * seconds;
    });
  }

  applyGroundGrip() {
    let grip = 1;
    const body = this.player.body;
    if (body?.blocked?.down && this.slipperyPlatforms?.length) {
      const bottom = body.bottom;
      const { x } = this.player;
      const sliding = this.slipperyPlatforms.some(
        (def) => x > def.x - 4 && x < def.x + def.w + 4 && Math.abs(bottom - def.y) < 12
      );
      if (sliding) grip = 0.24;
    }
    this.player.groundGrip = grip;
  }

  checkPortals() {
    if (!this.portals?.length || this.isDead || this.isComplete) return;
    this.portalCooldown = Math.max(0, this.portalCooldown - 18);
    if (this.portalCooldown > 0) return;
    const gate = this.portals.find((entry) => entry.contains(this.player.x, this.player.y));
    if (!gate) return;
    this.player.body.reset(gate.toX, gate.toY - 34);
    this.portalCooldown = 900;
    this.cameras.main.flash(160, 157, 77, 255);
    this.playerEffect('specialOrb', { x: gate.toX, y: gate.toY });
    audio.sfx('portal');
  }

  /**
   * One sector transition per sector entry. Shown as a brief overlay, never
   * between stages of the same sector, and it pauses gameplay so no time,
   * hazards or platform timers run behind it.
   */
  maybeShowSectorIntro() {
    if (this.registry.get('lastSector') === this.sector.id) return;
    this.registry.set('lastSector', this.sector.id);
    this.registry.set('introLevel', this.levelIndex);
    this.scene.launch('SectorIntroScene', {
      sector: this.sector,
      stageNumber: getLevelNumber(this.levelIndex),
      stageName: this.level.name,
    });
    const touch = this.registry.get('touch');
    if (touch) touch.hide();
    this.scene.pause();
  }

  carryPlayer() {
    const body = this.player.body;
    if (!body || this.isDead) return;
    this.movingPlatforms.forEach((mp) => {
      const standing =
        body.blocked.down &&
        Math.abs(body.bottom - mp.top) < 10 &&
        this.player.x > mp.left - 8 &&
        this.player.x < mp.right + 8;
      if (standing) {
        this.player.x += mp.deltaX;
        this.player.y += mp.deltaY;
      }
    });
  }

  updateHints() {
    const camX = this.cameras.main.midPoint.x;
    this.hintObjects.forEach((hint) => {
      const near = Math.abs(camX - hint.x) < 470;
      if (near !== hint.visible) {
        hint.visible = near;
        this.tweens.add({
          targets: hint.container,
          alpha: near ? 1 : 0,
          duration: 420,
        });
      }
    });
  }

  checkVoid() {
    if (this.isDead || this.isComplete) return;
    if (this.player.y > WORLD_HEIGHT + 140) this.killPlayer();
  }

  handleHazard(hazard) {
    if (this.isDead || this.isComplete || !this.player.canBeHurt()) return;
    const sourceX = hazard.hazardX ?? hazard.x ?? this.player.x;
    if (this.powerupSystem.has('shield')) {
      this.powerupSystem.absorbHit();
      this.player.invulnerable = 0;
      this.player.applyHurt(sourceX, 200);
      this.shake(180, 0.008);
      this.cameras.main.flash(120, 57, 232, 255);
      return;
    }
    this.killPlayer();
  }

  collectOrb(orb) {
    if (!orb.active || orb.collected || this.isDead) return;
    const special = orb.special;
    const x = orb.x;
    const y = orb.y;
    orb.collect();
    if (special) {
      this.stats.orbs += 1;
      this.stats.score += 100;
      this.playerEffect('specialOrb', { x, y });
    } else {
      this.stats.energy += 1;
      this.stats.score += 25;
      this.playerEffect('orb', { x, y });
    }
    this.events.emit('orb:collected', { special, orbs: this.stats.orbs });
  }

  collectPowerup(pickup) {
    if (!pickup.active || pickup.collected || this.isDead) return;
    const type = pickup.powerupType;
    pickup.collect();
    this.powerupSystem.activate(type);
  }

  killPlayer() {
    if (this.isDead || this.isComplete) return;
    this.isDead = true;
    this.stats.deaths += 1;
    saveManager.addDeath();
    this.player.kill();
    this.playerEffect('death', { x: this.player.x, y: this.player.y });
    this.shake(260, 0.014);
    this.cameras.main.flash(200, 255, 65, 109);
    this.player.setVisible(false);
    this.time.delayedCall(880, () => this.respawnPlayer());
  }

  respawnPlayer() {
    if (this.isComplete) return;
    const spawn = this.checkpointSystem.getSpawn();
    this.powerupSystem.reset();
    this.player.respawnAt(spawn.x, spawn.y);
    this.player.setVisible(true);
    this.isDead = false;
    this.cameras.main.flash(240, 57, 232, 255);
    this.events.emit('toast', this.checkpointSystem.activeLabel);
  }

  completeLevel() {
    if (this.isComplete || this.isDead) return;
    this.isComplete = true;
    const timeMs = this.stats.timeMs;
    const rating = rateLevel({
      orbs: this.stats.orbs,
      totalOrbs: 3,
      timeMs,
      targetTimeMs: this.level.targetTimeMs,
    });

    const saveResult = saveManager.completeLevel(this.levelIndex, {
      stars: rating.count,
      timeMs,
      orbs: this.stats.orbs,
    });

    this.player.setVictory();
    this.portal.complete();
    this.playerEffect('victory', { x: this.portal.x, y: this.portal.y - 90 });
    this.cameras.main.flash(320, 57, 232, 255);
    this.shake(200, 0.006);
    this.cameras.main.zoomTo(1.1, 800, 'Sine.easeInOut');

    this.time.delayedCall(1150, () => {
      this.scene.stop('UIScene');
      this.scene.start('ResultScene', {
        levelIndex: this.levelIndex,
        levelName: this.level.name,
        timeMs,
        deaths: this.stats.deaths,
        orbs: this.stats.orbs,
        energy: this.stats.energy,
        stars: rating.count,
        targetTimeMs: this.level.targetTimeMs,
        bestTime: saveResult.record.bestTime,
        newBestTime: saveResult.newBestTime,
        reasons: rating.reasons,
        score: this.stats.score,
      });
    });
  }

  pauseGame() {
    if (this.isPaused || this.isComplete) return;
    this.isPaused = true;
    input.endFrame();
    const touch = this.registry.get('touch');
    if (touch) touch.hide();
    this.scene.pause();
    this.scene.pause('UIScene');
    this.scene.launch('PauseScene', { level: this.levelIndex });
  }

  requestRestart() {
    this.pendingRestart = true;
    this.isPaused = false;
    this.pendingMenu = false;
  }

  requestMenu() {
    this.pendingMenu = true;
    this.isPaused = false;
    this.pendingRestart = false;
  }

  resumeFromPause() {
    this.isPaused = false;
    const touch = this.registry.get('touch');
    if (touch) touch.show();
  }

  emitHud() {
    const powerups = this.powerupSystem.getActiveList();
    this.events.emit('hud', {
      orbs: this.stats.orbs,
      totalOrbs: 3,
      energy: this.stats.energy,
      score: this.stats.score,
      timeMs: this.stats.timeMs,
      deaths: this.stats.deaths,
      dashRatio: this.player.dashCooldownRatio,
      dashCharges: this.player.dashCharges,
      powerups,
      checkpoint: this.checkpointSystem.activeLabel,
    });
  }

  // --------------------------------------------------------------- effects ---
  shake(duration, intensity) {
    if (this.settings.shake) this.cameras.main.shake(duration, intensity);
  }

  playerEffect(name, data = {}) {
    switch (name) {
      case 'jump':
        audio.sfx('jump');
        haptic.trigger('jump');
        this.spark?.explode(5, data.x, data.y);
        break;
      case 'doubleJump':
        audio.sfx('doubleJump');
        haptic.trigger('doubleJump');
        this.spark?.explode(12, data.x, data.y);
        this.ringPulse(data.x, data.y, PALETTE.purple);
        break;
      case 'dash':
        audio.sfx('dash');
        haptic.trigger('dash');
        this.spark?.explode(9, data.x, data.y);
        break;
      case 'land':
        audio.sfx('land');
        haptic.trigger('land');
        this.dust?.explode(5 + Math.round((data.impact || 0) * 6), data.x, data.y);
        this.squashPlayer();
        break;
      case 'hurt':
        audio.sfx('hurt');
        haptic.trigger('damage');
        this.spark?.explode(10, data.x, data.y);
        break;
      case 'death':
        audio.sfx('death');
        haptic.trigger('death');
        this.spark?.explode(30, data.x, data.y);
        this.ringPulse(data.x, data.y, PALETTE.red);
        break;
      case 'orb':
        audio.sfx('orb');
        haptic.trigger('orb');
        this.spark?.explode(8, data.x, data.y);
        break;
      case 'specialOrb':
        audio.sfx('specialOrb');
        haptic.trigger('orb');
        this.spark?.explode(18, data.x, data.y);
        this.ringPulse(data.x, data.y, PALETTE.cyan);
        break;
      case 'powerup':
        audio.sfx('powerup');
        haptic.trigger('powerup');
        this.spark?.explode(16, data.x, data.y);
        this.ringPulse(data.x, data.y, PALETTE.green);
        break;
      case 'checkpoint':
        audio.sfx('checkpoint');
        haptic.trigger('checkpoint');
        this.spark?.explode(14, data.x, data.y);
        this.ringPulse(data.x, data.y, PALETTE.green);
        break;
      case 'shieldBreak':
        audio.sfx('hurt');
        this.spark?.explode(16, data.x, data.y);
        this.ringPulse(data.x, data.y, PALETTE.cyan);
        break;
      case 'shieldExpire':
        this.spark?.explode(8, data.x, data.y);
        break;
      case 'speedTrail':
        this.spark?.explode(1, data.x, data.y + 20);
        break;
      case 'platformDown':
        this.dust?.explode(6, data.x, data.y);
        break;
      case 'victory':
        audio.sfx('portal');
        haptic.trigger('complete');
        this.spark?.explode(40, data.x, data.y);
        this.ringPulse(data.x, data.y, PALETTE.cyan);
        break;
      default:
        break;
    }
  }

  ringPulse(x, y, color) {
    if (!this.settings.effects) return;
    const ring = this.add
      .image(x, y, 'shield-bubble')
      .setScale(0.25)
      .setAlpha(0.75)
      .setTint(color)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(23);
    this.tweens.add({
      targets: ring,
      scale: 1.25,
      alpha: 0,
      duration: 420,
      ease: 'Quad.easeOut',
      onComplete: () => ring.destroy(),
    });
  }

  squashPlayer() {
    this.tweens.add({
      targets: this.player,
      scaleX: 1.12,
      scaleY: 0.88,
      duration: 70,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }
}
