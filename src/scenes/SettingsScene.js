import Phaser from 'phaser';
import { applyRenderCamera } from '../utils/CameraSpace.js';
import { WORLD_WIDTH, WORLD_HEIGHT, FONTS } from '../config/gameConfig.js';
import NeonButton from '../ui/NeonButton.js';
import SettingsRow from '../ui/SettingsRow.js';
import { createMenuBackground, createPanel } from '../ui/menuBackground.js';
import { saveManager } from '../systems/SaveManager.js';
import { audio } from '../systems/AudioManager.js';
import { input } from '../systems/InputManager.js';
import { haptic } from '../systems/HapticManager.js';
import UINavigator from '../systems/UINavigator.js';
import { getLayout, bindResponsiveResize } from '../ui/ResponsiveUI.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * Settings, grouped and scrollable. Rows can outgrow the panel on phones, so
 * the row list lives in a masked container that follows keyboard/gamepad
 * focus and mouse wheel input.
 */
export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super('SettingsScene');
  }

  init(data) {
    this.returnTo = data?.returnTo || 'MenuScene';
  }

  create() {
    applyRenderCamera(this);
    this.modal = null;
    this.scrollY = 0;
    this.cameras.main.fadeIn(260, 8, 11, 24);
    // Settings opened from the pause menu must not restart the soundtrack.
    if (this.returnTo !== 'PauseScene') audio.playMusic('menu');
    this.bg = createMenuBackground(this);

    const L = getLayout(this);
    this.layout = L;
    const compact = L.compact;

    const panel = compact
      ? { x: 40, y: 96, w: 1200, h: 500 }
      : { x: 270, y: 118, w: 740, h: 452 };
    this.panel = panel;

    const titleY = compact ? 46 : 84;
    this.add
      .text(WORLD_WIDTH / 2, titleY, 'SETTINGS', {
        fontFamily: FONTS.display,
        fontSize: `${compact ? 34 : 36}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setShadow(0, 0, '#39E8FF', 16, true, true);

    createPanel(this, panel.x, panel.y, panel.w, panel.h, 0x39e8ff);

    const rowH = compact ? Math.round(64 * L.uiScale) : 44;
    const rowFont = compact ? Math.round(13 * L.fontScale) : 13;
    const controlH = compact ? Math.round(56 * L.uiScale) : 34;
    const buttonW = compact ? Math.round(250 * L.uiScale) : 190;
    this.rowH = rowH;

    const left = panel.x + (compact ? 30 : 30);
    const width = panel.w - (compact ? 60 : 60);
    const right = left + width;
    const rowLayout = {
      left,
      width,
      labelX: left + (compact ? 26 : 20),
      plusX: right - (compact ? 46 : 40),
      minusX: right - (compact ? 46 + controlH + (compact ? 190 : 180) : 220),
      valueX: right - (compact ? 46 + controlH + 96 : 130),
      actionX: right - (compact ? 30 + buttonW / 2 : 130),
      hintX: left + (compact ? 26 : 20) + (compact ? 430 : 380),
    };
    this.rowLayout = rowLayout;
    this.controlH = controlH;
    this.buttonW = buttonW;

    const listTop = panel.y + (compact ? 12 : 18);
    const listHeight = panel.h - (compact ? 34 : 44);
    this.listTop = listTop;
    this.listHeight = listHeight;
    this.rowsTop = listTop + rowH / 2 + 6;

    this.listContainer = this.add.container(0, 0);

    this.rows = [
      this.addRow(0, {
        label: 'MASTER VOLUME',
        kind: 'slider',
        onAdjust: (dir) => this.adjust('master', dir),
      }),
      this.addRow(1, {
        label: 'MUSIC VOLUME',
        kind: 'slider',
        onAdjust: (dir) => this.adjust('music', dir),
      }),
      this.addRow(2, {
        label: 'SOUND EFFECTS',
        kind: 'slider',
        onAdjust: (dir) => this.adjust('sfx', dir),
      }),
      this.addRow(3, {
        label: 'VISUAL EFFECTS',
        kind: 'action',
        onAdjust: () => this.toggle('effects'),
      }),
      this.addRow(4, {
        label: 'SCREEN SHAKE',
        kind: 'action',
        onAdjust: () => this.toggle('shake'),
      }),
      this.addRow(5, {
        label: 'CONTROL SENSITIVITY',
        kind: 'slider',
        onAdjust: (dir) => this.adjust('sensitivity', dir),
      }),
      this.addRow(6, {
        label: 'TOUCH CONTROLS',
        kind: 'action',
        onAdjust: () => this.cycleTouchMode(),
      }),
      this.addRow(7, {
        label: 'HAPTIC FEEDBACK',
        kind: 'action',
        onAdjust: () => this.toggleHaptics(),
      }),
      this.addRow(8, {
        label: 'VIBRATION INTENSITY',
        kind: 'slider',
        onAdjust: (dir) => this.adjustHapticIntensity(dir),
      }),
      this.addRow(9, {
        label: 'TEST VIBRATION',
        kind: 'action',
        accent: 0x9d4dff,
        onAdjust: () => this.testHaptics(),
      }),
      this.addRow(10, {
        label: 'RESET SETTINGS',
        kind: 'action',
        accent: 0xffd76a,
        onAdjust: () => this.confirmResetSettings(),
      }),
      this.addRow(11, {
        label: 'RESET ALL PROGRESS',
        kind: 'action',
        accent: 0xff416d,
        onAdjust: () => this.confirmResetProgress(),
      }),
    ];

    this.rows.forEach((row) =>
      row.setHighlightGeometry(left, width, controlH)
    );

    // Clip the scrolling list to the panel interior.
    this.maskShape = this.make.graphics({ x: 0, y: 0, add: false });
    this.maskShape.fillStyle(0xffffff);
    this.maskShape.fillRect(panel.x + 10, listTop, panel.w - 20, listHeight);
    this.listContainer.setMask(this.maskShape.createGeometryMask());

    const maxScroll =
      this.rowsTop + (this.rows.length - 1) * rowH + rowH / 2 + 8 - (listTop + listHeight);
    this.maxScroll = Math.max(0, maxScroll);
    this.scrollStep = rowH;

    this.backButton = new NeonButton(this, WORLD_WIDTH / 2, compact ? 668 : 640, 'BACK', {
      width: compact ? 280 : 220,
      height: compact ? L.button(56) : 46,
      fontSize: compact ? 20 : 18,
      onClick: () => this.goBack(),
    });
    this.backButton.on('pointerover', () => this.nav.focusIndex(this.rows.length));

    this.toast = this.add
      .text(WORLD_WIDTH / 2, compact ? 604 : 596, '', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? 12 : 11}px`,
        color: '#43FFB0',
        align: 'center',
        wordWrap: { width: panel.w - 60 },
      })
      .setOrigin(0.5)
      .setAlpha(0);

    if (!compact) {
      this.add
        .text(WORLD_WIDTH / 2, 694, 'SETTINGS SAVE AUTOMATICALLY', {
          fontFamily: FONTS.mono,
          fontSize: '10px',
          color: '#526285',
        })
        .setOrigin(0.5);
    }

    this.nav = new UINavigator(this, {
      items: [...this.rows, this.backButton],
      horizontalAdjust: true,
      ignoreMs: 160,
      onBack: () => this.goBack(),
      onChange: (index) => this.ensureVisible(index),
    });

    this.wheelHandler = (pointer, over, dx, dy) => this.scrollBy(dy * 0.55);
    this.input.on('wheel', this.wheelHandler);

    // Touch/mouse drag scrolling for the row list. A drag must never also
    // trigger the row control that happened to be under the finger.
    this.dragging = false;
    this.dragState = null;
    this.suppressUntil = 0;
    this.downHandler = (pointer) => {
      const y = pointer.worldY;
      if (y < listTop || y > listTop + listHeight) return;
      this.dragState = {
        pointerId: pointer.id,
        startY: y,
        startScroll: this.scrollY,
      };
      this.dragging = false;
    };
    this.moveHandler = (pointer) => {
      if (
        !this.dragState ||
        pointer.id !== this.dragState.pointerId ||
        !pointer.isDown ||
        !this.maxScroll
      ) return;

      const dy = pointer.worldY - this.dragState.startY;
      if (Math.abs(dy) < 8 && !this.dragging) return;
      this.dragging = true;
      this.scrollY = clamp(this.dragState.startScroll + dy, -this.maxScroll, 0);
      this.listContainer.y = this.scrollY;
    };
    this.upHandler = (pointer) => {
      if (this.dragState && pointer?.id !== this.dragState.pointerId) return;
      if (this.dragging) this.suppressUntil = performance.now() + 260;
      this.dragging = false;
      this.dragState = null;
    };
    this.blurHandler = () => {
      this.dragging = false;
      this.dragState = null;
    };
    window.addEventListener('blur', this.blurHandler);
    this.input.on('pointerdown', this.downHandler);
    this.input.on('pointermove', this.moveHandler);
    this.input.on('pointerup', this.upHandler);
    this.input.on('pointerupoutside', this.upHandler);

    this.refresh();
    this.ensureVisible(0);

    // A restart must keep where BACK should return to.
    bindResponsiveResize(this, () => this.scene.restart({ returnTo: this.returnTo }));

    this.events.once('shutdown', () => {
      this.nav?.dispose();
      this.teardownModal();
      this.input.off('wheel', this.wheelHandler);
      this.input.off('pointerdown', this.downHandler);
      this.input.off('pointermove', this.moveHandler);
      this.input.off('pointerup', this.upHandler);
      this.input.off('pointerupoutside', this.upHandler);
      window.removeEventListener('blur', this.blurHandler);
      this.maskShape?.destroy();
    });
  }

  addRow(index, config) {
    return new SettingsRow(this, {
      y: this.rowsTop + index * this.rowH,
      parent: this.listContainer,
      layout: this.rowLayout,
      fontSize: this.layout.compact ? Math.round(13 * this.layout.fontScale) : 13,
      controlHeight: this.controlH,
      buttonWidth: this.buttonW,
      ...config,
      onHover: () => this.nav?.focusIndex(index),
    });
  }

  /** Swallow the click that follows a scroll drag. */
  blockedByDrag() {
    return this.suppressUntil > performance.now();
  }

  scrollBy(amount) {
    if (!this.maxScroll) return;
    this.scrollY = clamp(this.scrollY - amount, -this.maxScroll, 0);
    this.listContainer.y = this.scrollY;
  }

  /** Keep the focused row (or the BACK button) inside the visible list. */
  ensureVisible(index) {
    if (!this.listContainer) return;
    if (index >= this.rows.length) {
      this.scrollY = -this.maxScroll;
      this.listContainer.y = this.scrollY;
      return;
    }
    const rowScreen = this.rowsTop + index * this.rowH + this.scrollY;
    const topLimit = this.listTop + this.rowH * 0.55;
    const bottomLimit = this.listTop + this.listHeight - this.rowH * 0.55;
    if (rowScreen < topLimit) this.scrollY += topLimit - rowScreen;
    else if (rowScreen > bottomLimit) this.scrollY -= rowScreen - bottomLimit;
    this.scrollY = clamp(this.scrollY, -this.maxScroll, 0);
    this.listContainer.y = this.scrollY;
  }

  adjust(key, direction) {
    if (this.blockedByDrag()) return;
    const settings = saveManager.getSettings();
    const step = direction === 0 ? 1 : direction;
    if (key === 'sensitivity') {
      const value = Phaser.Math.Clamp(
        Math.round((settings.sensitivity + step * 0.1) * 10) / 10,
        0.6,
        1.6
      );
      saveManager.updateSettings({ sensitivity: value });
      input.setSensitivity(value);
    } else {
      const value = Phaser.Math.Clamp(
        Math.round((settings[key] + step * 0.1) * 10) / 10,
        0,
        1
      );
      saveManager.updateSettings({ [key]: value });
      audio.configure(saveManager.getSettings());
    }
    this.refresh();
  }

  toggle(key) {
    if (this.blockedByDrag()) return;
    const settings = saveManager.getSettings();
    saveManager.updateSettings({ [key]: !settings[key] });
    audio.sfx('uiClick');
    this.refresh();
  }

  toggleHaptics() {
    if (this.blockedByDrag()) return;
    const settings = saveManager.getSettings();
    saveManager.updateSettings({ haptics: !settings.haptics });
    haptic.configure(saveManager.getSettings());
    audio.sfx('uiClick');
    this.refresh();
    this.showToast(settings.haptics ? 'HAPTIC FEEDBACK DISABLED' : 'HAPTIC FEEDBACK ENABLED');
  }

  adjustHapticIntensity(direction) {
    if (this.blockedByDrag()) return;
    const settings = saveManager.getSettings();
    const step = direction === 0 ? 1 : direction;
    const next = clamp(Math.round((settings.hapticIntensity + step * 0.05) * 100) / 100, 0, 1);
    saveManager.updateSettings({ hapticIntensity: next });
    haptic.configure(saveManager.getSettings());
    if (next > 0 && !settings.haptics) {
      saveManager.updateSettings({ haptics: true });
      haptic.configure(saveManager.getSettings());
    }
    audio.sfx('uiHover');
    this.refresh();
  }

  testHaptics() {
    if (this.blockedByDrag()) return;
    const settings = saveManager.getSettings();
    if (!haptic.supported) {
      this.showToast('NO VIBRATION HARDWARE DETECTED ON THIS DEVICE');
      audio.sfx('uiClick');
      return;
    }
    if (!settings.haptics) {
      this.showToast('ENABLE HAPTIC FEEDBACK FIRST');
      audio.sfx('uiClick');
      return;
    }
    haptic.test();
    this.showToast('TEST PULSE SENT');
  }

  cycleTouchMode() {
    if (this.blockedByDrag()) return;
    const modes = ['auto', 'on', 'off'];
    const settings = saveManager.getSettings();
    const next = modes[(modes.indexOf(settings.touchMode) + 1) % modes.length];
    saveManager.updateSettings({ touchMode: next });
    const touch = this.registry.get('touch');
    if (touch) touch.setMode(next);
    audio.sfx('uiClick');
    this.refresh();
  }

  refresh() {
    const settings = saveManager.getSettings();
    const percent = (value) => `${Math.round(value * 100)}%`;
    this.rows[0].setValue(percent(settings.master));
    this.rows[1].setValue(percent(settings.music));
    this.rows[2].setValue(percent(settings.sfx));
    this.rows[3].setValue(settings.effects ? 'ENABLED' : 'DISABLED', settings.effects ? 0x43ffb0 : 0x64709c);
    this.rows[4].setValue(settings.shake ? 'ENABLED' : 'DISABLED', settings.shake ? 0x43ffb0 : 0x64709c);
    this.rows[5].setValue(`${settings.sensitivity.toFixed(1)}x`);
    this.rows[6].setValue(
      settings.touchMode.toUpperCase(),
      settings.touchMode === 'off' ? 0x64709c : 0x39e8ff
    );
    this.rows[7].setValue(
      settings.haptics ? 'ENABLED' : 'DISABLED',
      settings.haptics ? 0x43ffb0 : 0x64709c
    );
    const intensityPercent = Math.round(settings.hapticIntensity * 100);
    this.rows[8].setValue(
      `${intensityPercent}%  ${haptic.band}`,
      settings.haptics && intensityPercent > 0 ? 0x39e8ff : 0x64709c
    );
    this.rows[9].setValue(haptic.supported ? 'TEST PULSE' : 'UNSUPPORTED', 0x9d4dff);
    this.rows[10].setValue('RESTORE DEFAULTS', 0xffd76a);
    this.rows[11].setValue('RESET PROGRESS', 0xff416d);
  }

  confirmResetSettings() {
    if (this.blockedByDrag()) return;
    this.openConfirm({
      title: 'RESET SETTINGS?',
      message: 'VOLUME, VISUAL EFFECTS, SHAKE, SENSITIVITY, TOUCH AND HAPTIC OPTIONS RETURN TO THEIR DEFAULTS. LEVEL PROGRESS IS KEPT.',
      confirmLabel: 'RESET',
      accent: 0xffd76a,
      onConfirm: () => {
        saveManager.resetSettings();
        const settings = saveManager.getSettings();
        audio.configure(settings);
        haptic.configure(settings);
        input.setSensitivity(settings.sensitivity);
        this.registry.get('touch')?.setMode(settings.touchMode);
        this.refresh();
        this.showToast('SETTINGS RESTORED TO DEFAULTS');
      },
    });
  }

  confirmResetProgress() {
    if (this.blockedByDrag()) return;
    this.openConfirm({
      title: 'RESET ALL PROGRESS?',
      message: 'EVERY STAR, BEST TIME AND UNLOCK WILL BE ERASED. SETTINGS ARE KEPT. THIS CANNOT BE UNDONE.',
      confirmLabel: 'ERASE',
      accent: 0xff416d,
      onConfirm: () => {
        saveManager.resetProgress();
        this.refresh();
        this.showToast('PROGRESS RESET — ALL SECTORS LOCKED AGAIN');
      },
    });
  }

  openConfirm({ title, message, confirmLabel, accent = 0xff416d, onConfirm }) {
    if (this.modal) return;
    const compact = this.layout.compact;
    const L = this.layout;
    const depth = 100;
    const panelW = compact ? 840 : 600;
    const panelH = compact ? 360 : 250;
    const panelX = (WORLD_WIDTH - panelW) / 2;
    const panelY = compact ? 180 : 236;
    const buttonW = compact ? 280 : 180;
    const buttonH = compact ? L.button(44) : 46;

    const dim = this.add
      .rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT, 0x03060f, 0.78)
      .setOrigin(0)
      .setDepth(depth)
      .setInteractive();
    const panel = createPanel(this, panelX, panelY, panelW, panelH, accent).setDepth(depth + 1);
    const heading = this.add
      .text(WORLD_WIDTH / 2, panelY + 52, title, {
        fontFamily: FONTS.display,
        fontSize: `${compact ? 30 : 26}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(depth + 2);
    const body = this.add
      .text(WORLD_WIDTH / 2, panelY + (compact ? 116 : 108), message, {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(12 * L.fontScale) : 11}px`,
        color: '#9FB3D9',
        align: 'center',
        wordWrap: { width: panelW - 100 },
      })
      .setOrigin(0.5)
      .setDepth(depth + 2);

    const finish = () => {
      this.nav.popScope();
      this.teardownModal();
    };

    const buttonY = panelY + panelH - (compact ? 56 : 64);
    const offset = compact ? buttonW / 2 + 20 : 105;
    const confirmButton = new NeonButton(this, WORLD_WIDTH / 2 - offset, buttonY, confirmLabel, {
      width: buttonW,
      height: buttonH,
      fontSize: compact ? 19 : 18,
      accent,
      onClick: () => {
        finish();
        onConfirm();
      },
    }).setDepth(depth + 3);
    const cancelButton = new NeonButton(this, WORLD_WIDTH / 2 + offset, buttonY, 'CANCEL', {
      width: buttonW,
      height: buttonH,
      fontSize: compact ? 19 : 18,
      onClick: () => finish(),
    }).setDepth(depth + 3);

    confirmButton.on('pointerover', () => this.nav.focusIndex(0));
    cancelButton.on('pointerover', () => this.nav.focusIndex(1));

    this.modal = {
      objects: [dim, panel, heading, body, confirmButton, cancelButton],
    };
    this.nav.pushScope({
      items: [confirmButton, cancelButton],
      selected: 1,
      axis: 'horizontal',
      onCancel: () => this.teardownModal(),
    });
  }

  teardownModal() {
    if (!this.modal) return;
    const { objects } = this.modal;
    this.modal = null;
    objects.forEach((object) => object?.destroy?.());
  }

  showToast(text) {
    if (!this.toast?.active) return;
    this.toast.setText(text).setAlpha(1);
    this.tweens.killTweensOf(this.toast);
    this.tweens.add({
      targets: this.toast,
      alpha: 0,
      delay: 2200,
      duration: 600,
    });
  }

  goBack() {
    saveManager.save();
    this.nav?.dispose();
    if (this.returnTo === 'PauseScene' && this.scene.isPaused('PauseScene')) {
      this.scene.resume('PauseScene');
      this.scene.stop();
      return;
    }
    this.scene.start(this.returnTo || 'MenuScene');
  }

  update(time, delta) {
    input.update();
    this.bg.update(time, delta);
    this.nav.update(delta);
    input.endFrame();
  }
}
