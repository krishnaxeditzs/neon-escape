import Phaser from 'phaser';
import { applyRenderCamera } from '../utils/CameraSpace.js';
import { WORLD_WIDTH, WORLD_HEIGHT, FONTS } from '../config/gameConfig.js';
import NeonButton from '../ui/NeonButton.js';
import { createPanel } from '../ui/menuBackground.js';
import { input } from '../systems/InputManager.js';
import { audio } from '../systems/AudioManager.js';
import UINavigator from '../systems/UINavigator.js';
import { getLayout, bindResponsiveResize } from '../ui/ResponsiveUI.js';

export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('PauseScene');
  }

  init(data) {
    this.levelIndex = data?.level ?? 0;
  }

  create() {
    applyRenderCamera(this);
    // Pause the soundtrack together with gameplay. SFX remain available for
    // pause-menu interaction, and the same track resumes from its next beat.
    audio.pauseMusic();

    const L = getLayout(this);
    const compact = L.compact;

    this.add.rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT, 0x03060f, 0.75).setOrigin(0);
    const panel = compact
      ? { x: 330, y: 104, w: 620, h: 552 }
      : { x: 390, y: 138, w: 500, h: 450 };
    createPanel(this, panel.x, panel.y, panel.w, panel.h, 0x39e8ff);

    this.add
      .text(WORLD_WIDTH / 2, compact ? 164 : 190, 'PAUSED', {
        fontFamily: FONTS.display,
        fontSize: `${compact ? 48 : 40}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setShadow(0, 0, '#39E8FF', 20, true, true);
    this.add
      .text(WORLD_WIDTH / 2, compact ? 210 : 228, `SECTOR ${String(this.levelIndex + 1).padStart(2, '0')}`, {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(13 * L.fontScale) : 11}px`,
        color: '#8EA3C9',
      })
      .setOrigin(0.5);

    const width = compact ? 400 : 300;
    const height = compact ? L.button(56) : 56;
    const pitch = compact ? height + 8 : 64;
    const firstY = compact ? 262 : 292;

    this.buttons = [
      new NeonButton(this, WORLD_WIDTH / 2, firstY, 'RESUME', {
        width,
        height,
        fontSize: compact ? 22 : 20,
        primary: true,
        onClick: () => this.resumeGame(),
      }),
      new NeonButton(this, WORLD_WIDTH / 2, firstY + pitch, 'RESTART LEVEL', {
        width,
        height,
        fontSize: compact ? 22 : 20,
        onClick: () => this.restartLevel(),
      }),
      new NeonButton(this, WORLD_WIDTH / 2, firstY + pitch * 2, 'SETTINGS', {
        width,
        height,
        fontSize: compact ? 22 : 20,
        onClick: () => this.openSettings(),
      }),
      new NeonButton(this, WORLD_WIDTH / 2, firstY + pitch * 3, 'MAIN MENU', {
        width,
        height,
        fontSize: compact ? 22 : 20,
        accent: 0xff3dae,
        onClick: () => this.goToMenu(),
      }),
    ];

    this.nav = new UINavigator(this, {
      items: this.buttons,
      ignoreMs: 300,
      onBack: () => this.resumeGame(),
    });
    this.buttons.forEach((button, index) => {
      button.on('pointerover', () => this.nav.focusIndex(index));
    });

    this.add
      .text(WORLD_WIDTH / 2, compact ? 640 : 548, 'ESC / B RESUMES', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(11 * L.fontScale) : 10}px`,
        color: '#526285',
      })
      .setOrigin(0.5);

    bindResponsiveResize(this, () => this.scene.restart({ level: this.levelIndex }));

    this.events.once('shutdown', () => this.nav?.dispose());
  }

  resumeGame() {
    const gameScene = this.scene.get('GameScene');
    audio.resumeMusic();
    gameScene.resumeFromPause();
    this.nav?.dispose();
    this.scene.resume('GameScene');
    this.scene.resume('UIScene');
    this.scene.stop();
  }

  restartLevel() {
    const gameScene = this.scene.get('GameScene');
    gameScene.requestRestart();
    this.nav?.dispose();
    this.scene.resume('GameScene');
    this.scene.stop('UIScene');
    this.scene.stop();
  }

  openSettings() {
    audio.sfx('uiClick');
    // Keep the navigator alive: this scene is paused, not destroyed, and must
    // still respond when Settings returns control to it.
    this.scene.launch('SettingsScene', { returnTo: 'PauseScene' });
    this.scene.pause();
  }

  goToMenu() {
    const gameScene = this.scene.get('GameScene');
    gameScene.requestMenu();
    this.nav?.dispose();
    this.scene.resume('GameScene');
    this.scene.stop('UIScene');
    this.scene.stop();
  }

  update(time, delta) {
    void time;
    input.update();
    this.nav.update(delta);
    if (input.consume('pause')) this.resumeGame();
    input.endFrame();
  }
}
