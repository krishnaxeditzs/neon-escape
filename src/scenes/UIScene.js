import Phaser from 'phaser';
import { applyRenderCamera } from '../utils/CameraSpace.js';
import {
  WORLD_WIDTH,
  WORLD_HEIGHT,
  FONTS,
  formatTime,
  POWERUP_DEFS,
} from '../config/gameConfig.js';
import { input } from '../systems/InputManager.js';
import { getLayout } from '../ui/ResponsiveUI.js';

const DEVICE_PROMPTS = {
  keyboard: 'SPACE  JUMP     SHIFT  DASH     ESC  PAUSE',
  gamepad: 'CONFIRM  JUMP     DASH  ACTION     START  PAUSE',
  touch: 'TOUCH CONTROLS ACTIVE',
};

/**
 * In-game HUD. Gameplay stays in GameScene; this scene only renders state
 * received from the 'hud' event.
 *
 * All HUD geometry is multiplied by `s`, derived from the real canvas size, so
 * the readouts stay legible on a phone in the shared 1280x720 virtual world.
 */
export default class UIScene extends Phaser.Scene {
  constructor() {
    super('UIScene');
  }

  init(data) {
    this.levelIndex = data.levelIndex;
    this.stageNumber = data.stageNumber ?? data.levelIndex + 1;
    this.sector = data.sector || null;
    this.levelName = data.levelName;
    this.objective = data.objective;
    this.intro = data.intro;
    this.theme = data.theme || { accent: 0x39e8ff };
    this.chips = new Map();
    this.toastQueue = [];
  }

  create() {
    applyRenderCamera(this);
    const gameScene = this.scene.get('GameScene');
    this.gameScene = gameScene;

    const L = getLayout(this);
    this.s = L.compact ? Math.min(1.5, L.uiScale) : 1;
    this.barH = 64 * this.s;

    this.buildTopBar();
    this.buildPowerupRow();
    this.buildTitleCard();

    const s = this.s;
    this.toastText = this.add
      .text(WORLD_WIDTH / 2, 152 * s, '', {
        fontFamily: FONTS.mono,
        fontSize: `${Math.round(15 * s)}px`,
        color: '#43FFB0',
        align: 'center',
        wordWrap: { width: WORLD_WIDTH - 160 },
      })
      .setOrigin(0.5)
      .setAlpha(0)
      .setShadow(0, 0, '#43FFB0', 12, true, true)
      .setDepth(60);

    this.promptText = this.add
      .text(WORLD_WIDTH / 2, WORLD_HEIGHT - 20 * s, '', {
        fontFamily: FONTS.mono,
        fontSize: `${Math.round(10 * s)}px`,
        color: '#6f82a8',
      })
      .setOrigin(0.5)
      .setAlpha(0.7);

    this.deviceText = this.add
      .text(WORLD_WIDTH - 24 * s, WORLD_HEIGHT - 20 * s, 'KEYBOARD', {
        fontFamily: FONTS.mono,
        fontSize: `${Math.round(10 * s)}px`,
        color: '#526285',
      })
      .setOrigin(1, 0.5);

    this.updateDevicePrompt();
    this.deviceHandler = () => this.updateDevicePrompt();
    input.on('devicechange', this.deviceHandler);
    this.hudCache = {};
    this.chipSignature = '';

    this.hudHandler = (data) => this.renderHud(data);
    this.toastHandler = (text) => this.showToast(text);
    gameScene.events.on('hud', this.hudHandler);
    gameScene.events.on('toast', this.toastHandler);

    this.events.once('shutdown', () => {
      gameScene.events.off('hud', this.hudHandler);
      gameScene.events.off('toast', this.toastHandler);
      input.off('devicechange', this.deviceHandler);
      this.chips?.clear();
    });
  }

  /** Keep the control hints in sync with whichever device was used last. */
  updateDevicePrompt() {
    if (!this.promptText?.active) return;
    const device = input.lastDevice;
    const prompt = DEVICE_PROMPTS[device] || DEVICE_PROMPTS.keyboard;
    const label = input.prompt();
    if (this.promptText.text !== prompt) this.promptText.setText(prompt);
    if (this.deviceText && this.deviceText.text !== label) this.deviceText.setText(label);
  }

  buildTopBar() {
    const s = this.s;
    const barH = this.barH;
    const g = this.add.graphics().setDepth(40);
    g.fillStyle(0x05080f, 0.55);
    g.fillRect(0, 0, WORLD_WIDTH, barH);
    g.fillStyle(this.theme.accent, 0.5);
    g.fillRect(0, barH - 1, WORLD_WIDTH, 1);
    g.fillStyle(0x05080f, 0.5);
    g.fillRoundedRect(20 * s, 12 * s, 268 * s, 40 * s, 10 * s);
    g.lineStyle(1, this.theme.accent, 0.35);
    g.strokeRoundedRect(20 * s, 12 * s, 268 * s, 40 * s, 10 * s);

    this.orbIcons = [];
    for (let i = 0; i < 3; i += 1) {
      const icon = this.add
        .image((46 + i * 24) * s, 32 * s, 'orb-special')
        .setScale(0.34 * s)
        .setAlpha(0.22)
        .setDepth(41);
      this.orbIcons.push(icon);
    }

    this.orbText = this.add
      .text(112 * s, 25 * s, '0 / 3', {
        fontFamily: FONTS.display,
        fontSize: `${Math.round(17 * s)}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setDepth(41);
    this.add
      .text(112 * s, 45 * s, 'ENERGY ORBS', {
        fontFamily: FONTS.mono,
        fontSize: `${Math.round(8 * s)}px`,
        color: '#7d90b6',
      })
      .setDepth(41);

    this.add
      .image(188 * s, 32 * s, 'orb-energy')
      .setScale(0.7 * s)
      .setDepth(41);
    this.energyText = this.add
      .text(204 * s, 25 * s, '00', {
        fontFamily: FONTS.display,
        fontSize: `${Math.round(17 * s)}px`,
        color: '#43FFB0',
        fontStyle: 'bold',
      })
      .setDepth(41);
    this.add
      .text(204 * s, 45 * s, 'CELLS', {
        fontFamily: FONTS.mono,
        fontSize: `${Math.round(8 * s)}px`,
        color: '#7d90b6',
      })
      .setDepth(41);

    // Timer.
    this.add
      .text(WORLD_WIDTH / 2, 14 * s, 'MISSION TIME', {
        fontFamily: FONTS.mono,
        fontSize: `${Math.round(8 * s)}px`,
        color: '#7d90b6',
      })
      .setOrigin(0.5)
      .setDepth(41);
    this.timerText = this.add
      .text(WORLD_WIDTH / 2, 34 * s, '00:00.00', {
        fontFamily: FONTS.mono,
        fontSize: `${Math.round(22 * s)}px`,
        color: '#EAF7FF',
      })
      .setOrigin(0.5)
      .setShadow(0, 0, '#39E8FF', 10, true, true)
      .setDepth(41);

    // Dash meter.
    const barW = 150 * s;
    const barX = WORLD_WIDTH - 58 * s - barW;
    this.add
      .text(barX, 18 * s, 'DASH', {
        fontFamily: FONTS.mono,
        fontSize: `${Math.round(8 * s)}px`,
        color: '#7d90b6',
      })
      .setOrigin(0, 0.5)
      .setDepth(41);
    this.add
      .rectangle(barX, 34 * s, barW, Math.max(6, 8 * s), 0x1a2340, 1)
      .setOrigin(0, 0.5)
      .setDepth(41);
    this.dashFill = this.add
      .rectangle(barX, 34 * s, barW, Math.max(6, 8 * s), 0x39e8ff, 1)
      .setOrigin(0, 0.5)
      .setDepth(42);
    this.dashFill.scaleX = 1;
    this.chargeText = this.add
      .text(WORLD_WIDTH - 24 * s, 34 * s, '1', {
        fontFamily: FONTS.display,
        fontSize: `${Math.round(15 * s)}px`,
        color: '#39E8FF',
        fontStyle: 'bold',
      })
      .setOrigin(1, 0.5)
      .setDepth(41);

    this.checkpointText = this.add
      .text(WORLD_WIDTH - 24 * s, 52 * s, 'START', {
        fontFamily: FONTS.mono,
        fontSize: `${Math.round(8 * s)}px`,
        color: '#526285',
      })
      .setOrigin(1, 0.5)
      .setDepth(41);
  }

  buildPowerupRow() {
    this.chipRowY = WORLD_HEIGHT - 62 * this.s;
  }

  buildTitleCard() {
    const s = this.s;
    const container = this.add.container(WORLD_WIDTH / 2, this.s > 1 ? 250 : 300).setDepth(55);
    const g = this.add.graphics();
    g.fillStyle(0x05080f, 0.88);
    g.fillRoundedRect(-300, -82, 600, 164, 14);
    g.lineStyle(1.5, this.theme.accent, 0.6);
    g.strokeRoundedRect(-300, -82, 600, 164, 14);
    g.fillStyle(this.theme.accent, 0.8);
    g.fillRect(-300, -82, 600, 3);

    const sectorTag = this.sector
      ? `SECTOR ${String(this.sector.id).padStart(2, '0')}  //  ${this.sector.name}`
      : `SECTOR ${String(this.levelIndex + 1).padStart(2, '0')}`;
    const tag = this.add
      .text(0, -56, sectorTag, {
        fontFamily: FONTS.mono,
        fontSize: '11px',
        color: '#8EA3C9',
      })
      .setOrigin(0.5);
    const title = this.add
      .text(0, -22, this.levelName, {
        fontFamily: FONTS.display,
        fontSize: '34px',
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setShadow(0, 0, '#39E8FF', 16, true, true);
    const objective = this.add
      .text(0, 18, this.objective, {
        fontFamily: FONTS.mono,
        fontSize: '11px',
        color: '#39E8FF',
      })
      .setOrigin(0.5);
    const intro = this.add
      .text(0, 48, this.intro, {
        fontFamily: FONTS.mono,
        fontSize: '10px',
        color: '#8EA3C9',
        align: 'center',
        wordWrap: { width: 520 },
      })
      .setOrigin(0.5);

    container.add([g, tag, title, objective, intro]);
    container.setScale(s);
    container.setAlpha(0);
    this.tweens.add({ targets: container, alpha: 1, duration: 260 });
    this.time.delayedCall(3000, () => {
      this.tweens.add({
        targets: container,
        alpha: 0,
        y: container.y - 20,
        duration: 500,
        onComplete: () => container.destroy(),
      });
    });
  }

  renderHud(data) {
    const cache = this.hudCache;
    const setText = (object, value) => {
      if (object.text !== value) object.setText(value);
    };

    setText(this.orbText, `${data.orbs} / ${data.totalOrbs}`);
    setText(this.energyText, String(data.energy).padStart(2, '0'));
    setText(this.timerText, formatTime(data.timeMs));
    setText(this.checkpointText, data.checkpoint);

    if (cache.orbs !== data.orbs) {
      cache.orbs = data.orbs;
      this.orbIcons.forEach((icon, i) => icon.setAlpha(data.orbs > i ? 1 : 0.22));
    }
    if (cache.dashRatio !== data.dashRatio) {
      cache.dashRatio = data.dashRatio;
      this.dashFill.scaleX = data.dashRatio;
    }
    if (cache.dashCharges !== data.dashCharges) {
      cache.dashCharges = data.dashCharges;
      this.dashFill.setFillStyle(data.dashCharges > 0 ? 0x39e8ff : 0x2a3558);
      setText(this.chargeText, String(data.dashCharges));
      this.chargeText.setColor(data.dashCharges > 0 ? '#39E8FF' : '#5d6a8c');
    }
    this.updateChips(data.powerups);
  }

  updateChips(list) {
    // Cheap signature so the chip row is only touched when something changed.
    const signature = list
      .map((p) => `${p.type}:${p.label}:${p.total > 0 ? Math.ceil(p.remaining / 1000) : 0}:${p.ratio.toFixed(2)}`)
      .join('|');
    if (signature === this.chipSignature) return;
    this.chipSignature = signature;

    const active = new Set(list.map((p) => p.type));
    this.chips.forEach((chip, type) => {
      if (!active.has(type)) {
        chip.container.destroy();
        this.chips.delete(type);
      }
    });

    const pitch = 128 * this.s;
    list.forEach((info, index) => {
      let chip = this.chips.get(info.type);
      if (!chip) chip = this.createChip(info);
      chip.container.setPosition(24 + index * pitch, this.chipRowY);
      if (chip.label.text !== info.label) chip.label.setText(info.label);
      const remaining = info.total > 0 ? `${Math.ceil(info.remaining / 1000)}s` : '';
      if (chip.remaining.text !== remaining) chip.remaining.setText(remaining);
      chip.bar.scaleX = info.total > 0 ? info.ratio : 1;
    });
  }

  createChip(info) {
    const s = this.s;
    const def = POWERUP_DEFS[info.type];
    const color = def?.color ?? 0x39e8ff;
    const w = 118 * s;
    const h = 32 * s;
    const container = this.add.container(0, this.chipRowY).setDepth(45);
    const g = this.add.graphics();
    g.fillStyle(0x05080f, 0.8);
    g.fillRoundedRect(0, -h / 2, w, h, 7);
    g.lineStyle(1, color, 0.55);
    g.strokeRoundedRect(0, -h / 2, w, h, 7);
    const dot = this.add.circle(12 * s, -2 * s, 3 * s, color);
    const label = this.add
      .text(22 * s, -4 * s, info.label, {
        fontFamily: FONTS.mono,
        fontSize: `${Math.round(10 * s)}px`,
        color: '#EAF7FF',
      })
      .setOrigin(0, 0.5);
    const barBack = this.add.rectangle(8 * s, 9 * s, 100 * s, 3 * s, 0x1a2340).setOrigin(0, 0.5);
    const bar = this.add.rectangle(8 * s, 9 * s, 100 * s, 3 * s, color).setOrigin(0, 0.5);
    const remaining = this.add
      .text(110 * s, -4 * s, '', {
        fontFamily: FONTS.mono,
        fontSize: `${Math.round(9 * s)}px`,
        color: '#9FB3D9',
      })
      .setOrigin(1, 0.5);
    container.add([g, dot, label, barBack, bar, remaining]);
    const chip = { container, label, bar, remaining };
    this.chips.set(info.type, chip);
    this.tweens.add({
      targets: container,
      alpha: { from: 0, to: 1 },
      y: { from: this.chipRowY + 14, to: this.chipRowY },
      duration: 220,
    });
    return chip;
  }

  showToast(text) {
    if (!this.toastText || !this.toastText.active) return;
    this.toastText.setText(text).setAlpha(1).setScale(1);
    this.tweens.killTweensOf(this.toastText);
    this.tweens.add({
      targets: this.toastText,
      alpha: 0,
      delay: 1400,
      duration: 500,
    });
    this.tweens.add({
      targets: this.toastText,
      scale: { from: 0.94, to: 1 },
      duration: 160,
      ease: 'Quad.easeOut',
    });
  }
}
