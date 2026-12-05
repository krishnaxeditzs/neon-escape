import Phaser from 'phaser';
import { applyRenderCamera } from '../utils/CameraSpace.js';
import { WORLD_WIDTH, WORLD_HEIGHT, FONTS, CSS_COLORS } from '../config/gameConfig.js';
import { saveManager } from '../systems/SaveManager.js';
import { bootOverlay } from '../systems/BootOverlay.js';
import { haptic } from '../systems/HapticManager.js';
import { audio } from '../systems/AudioManager.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  create() {
    applyRenderCamera(this);
    this.cameras.main.setBackgroundColor(CSS_COLORS.bgDeep);
    bootOverlay.advance(8, 'INITIALIZING SYSTEM...');

    this.add
      .text(WORLD_WIDTH / 2, WORLD_HEIGHT / 2 - 30, 'NEON ESCAPE', {
        fontFamily: FONTS.display,
        fontSize: '54px',
        color: '#39E8FF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setShadow(0, 0, '#39E8FF', 22, true, true);
    this.add
      .text(WORLD_WIDTH / 2, WORLD_HEIGHT / 2 + 32, 'INITIALISING CORE...', {
        fontFamily: FONTS.mono,
        fontSize: '14px',
        color: '#9fb3d9',
      })
      .setOrigin(0.5);

    // Persisted data and audio/haptics preferences are needed before the menu.
    bootOverlay.advance(12, 'LOADING PLAYER DATA...');
    saveManager.load();
    const settings = saveManager.getSettings();
    haptic.configure(settings);
    audio.configure(settings);
    audio.init();
    audio.bindUnlock();

    this.scene.start('PreloadScene');
  }
}
