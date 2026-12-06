import Phaser from 'phaser';
import { applyRenderCamera } from '../utils/CameraSpace.js';
import { WORLD_WIDTH, WORLD_HEIGHT, FONTS, PALETTE } from '../config/gameConfig.js';
import NeonButton from '../ui/NeonButton.js';
import { createMenuBackground } from '../ui/menuBackground.js';
import { saveManager } from '../systems/SaveManager.js';
import { audio } from '../systems/AudioManager.js';
import { input } from '../systems/InputManager.js';
import { bootOverlay } from '../systems/BootOverlay.js';
import UINavigator from '../systems/UINavigator.js';
import { PLAYABLE_LEVEL_COUNT } from '../levels/levelData.js';
import { getLevelNumber, getWorldForLevel } from '../levels/worldData.js';
import { getLayout, bindResponsiveResize } from '../ui/ResponsiveUI.js';
import { bindFullscreenButton, toggleFullscreenFromGesture } from '../utils/Fullscreen.js';

const CONTROL_HINTS = {
  keyboard: 'A / D  MOVE     SPACE  JUMP     SHIFT  DASH     ESC  PAUSE',
  gamepad: 'STICK / D-PAD  MOVE     CONFIRM  JUMP     DASH  ACTION     START  PAUSE',
  touch: 'TOUCH CONTROLS ACTIVE     SWIPE-FREE BUTTONS BELOW',
};

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    applyRenderCamera(this);
    this.transitioning = false;
    this.cameras.main.fadeIn(380, 8, 11, 24);
    audio.playMusic('menu');
    this.bg = createMenuBackground(this);

    const L = getLayout(this);
    const compact = L.compact;

    this.add
      .text(WORLD_WIDTH / 2, compact ? 40 : 74, '// SYSTEM ONLINE // CORE FAILURE DETECTED', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(14 * L.fontScale) : 12}px`,
        color: '#43FFB0',
      })
      .setOrigin(0.5)
      .setAlpha(0.85);

    const titleSize = compact ? 68 : 88;
    const titleY = compact ? 112 : 148;

    // Layered logo text for a clean chromatic neon feel.
    this.add
      .text(WORLD_WIDTH / 2 + 4, titleY + 6, 'NEON ESCAPE', {
        fontFamily: FONTS.display,
        fontSize: `${titleSize}px`,
        color: '#9D4DFF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setAlpha(0.35);
    const title = this.add
      .text(WORLD_WIDTH / 2, titleY, 'NEON ESCAPE', {
        fontFamily: FONTS.display,
        fontSize: `${titleSize}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setShadow(0, 0, '#39E8FF', 26, true, true);
    this.tweens.add({
      targets: title,
      scaleX: 1.015,
      scaleY: 1.015,
      duration: 2400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.add
      .rectangle(WORLD_WIDTH / 2, compact ? 156 : 208, compact ? 640 : 520, 2, PALETTE.cyan, 0.5)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.add
      .text(WORLD_WIDTH / 2, compact ? 180 : 232, 'RUN.  JUMP.  SURVIVE.  ESCAPE.', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? 20 : 18}px`,
        color: '#39E8FF',
      })
      .setOrigin(0.5);
    if (!compact) {
      this.add
        .text(WORLD_WIDTH / 2, 262, 'THE CORE HAS FALLEN. ONE SMALL UNIT REMAINS.', {
          fontFamily: FONTS.mono,
          fontSize: '11px',
          color: '#8EA3C9',
        })
        .setOrigin(0.5);
    }

    const startIndex = saveManager.nextPlayableIndex(PLAYABLE_LEVEL_COUNT);
    // Compact layouts need wider buttons and a predictable vertical rhythm.
    // Size the hit target against the actual FIT scale, while keeping the four
    // menu actions clear of the footer even on short landscape phone screens.
    const buttonW = compact ? 760 : 320;
    const buttonH = compact
      ? Math.round(Math.max(76, Math.min(100, 64 / Math.max(L.fit, 0.01))))
      : 56;
    const buttonFont = compact ? Math.round(24 * L.fontScale) : 20;
    const firstY = compact ? 230 : 330;
    const pitch = compact ? buttonH + 12 : 70;

    const makeButton = (index, label, options) =>
      new NeonButton(this, WORLD_WIDTH / 2, firstY + index * pitch, label, {
        width: buttonW,
        height: buttonH,
        fontSize: buttonFont,
        ...options,
      });

    this.buttons = [
      makeButton(0, 'PLAY', {
        primary: true,
        subLabel: `CONTINUE  //  STAGE ${String(getLevelNumber(startIndex)).padStart(2, '0')}  ·  ${getWorldForLevel(startIndex).name}`,
        onClick: () => this.goTo('GameScene', { level: startIndex }),
      }),
      makeButton(1, 'LEVEL SELECT', {
        onClick: () => this.goTo('LevelSelectScene'),
      }),
      makeButton(2, 'SETTINGS', {
        onClick: () => this.goTo('SettingsScene', { returnTo: 'MenuScene' }),
      }),
      makeButton(3, 'CREDITS', {
        onClick: () => this.goTo('CreditsScene'),
      }),
    ];
    this.buttons.forEach((button) => {
      if (button.subText && compact) button.subText.setFontSize(Math.round(11 * L.fontScale));
    });

    this.nav = new UINavigator(this, {
      items: this.buttons,
      ignoreMs: 180,
    });
    this.buttons.forEach((button, index) => {
      button.on('pointerover', () => this.nav.focusIndex(index));
    });

    const stars = saveManager.totalStars();
    // Keep the progress counter in the top-right on compact screens. Placing it
    // beside Credits caused a visible overlap on short landscape viewports.
    const starsY = compact ? 42 : 52;
    this.add
      .text(WORLD_WIDTH - 48, starsY, `TOTAL STARS  ${stars} / ${PLAYABLE_LEVEL_COUNT * 3}`, {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(12 * L.fontScale) : 12}px`,
        color: '#9fb3d9',
      })
      .setOrigin(1, 0.5);
    if (!compact) {
      this.add
        .text(WORLD_WIDTH - 54, 78, `★ ${saveManager.completedCount()} / ${PLAYABLE_LEVEL_COUNT} SECTORS CLEARED`, {
          fontFamily: FONTS.mono,
          fontSize: '10px',
          color: '#6f82a8',
        })
        .setOrigin(1, 0.5);
    }

    // Independent audio toggle: it stays out of the keyboard/gamepad menu
    // focus order but remains a full-size touch target on mobile.
    this.musicMuteButton = new NeonButton(
      this,
      compact ? 115 : 126,
      compact ? 42 : 52,
      '',
      {
        width: compact ? 150 : 164,
        height: compact ? 58 : 46,
        fontSize: compact ? 14 : 13,
        accent: PALETTE.green,
        onClick: () => {
          const muted = audio.toggleMusicMuted();
          saveManager.updateSettings({ musicMuted: muted });
          this.refreshMusicMuteButton();
        },
      }
    );
    this.refreshMusicMuteButton();

    // Fullscreen must be requested from a real gesture, so it lives on its own
    // button instead of being forced on load. Phaser's Scale Manager handles
    // the browser differences; the label follows the scale events.
    this.fullscreenButton = new NeonButton(this, compact ? 272 : 296, compact ? 42 : 52, '', {
      width: compact ? 150 : 164,
      height: compact ? 58 : 46,
      fontSize: compact ? 13 : 12,
      accent: PALETTE.purple,
      onClick: () => {
        if (!toggleFullscreenFromGesture(this)) {
          this.fullscreenButton?.setLabel('NOT AVAILABLE');
        }
      },
    });
    bindFullscreenButton(this, this.fullscreenButton);

    this.controlHint = this.add
      .text(WORLD_WIDTH / 2, compact ? 654 : 628, '', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(13 * L.fontScale) : 12}px`,
        color: '#9aadd0',
        align: 'center',
        wordWrap: { width: WORLD_WIDTH - 80 },
      })
      .setOrigin(0.5);
    this.add
      .text(WORLD_WIDTH / 2, compact ? 684 : 660, 'KEYBOARD  ·  GAMEPAD  ·  TOUCH', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(12 * L.fontScale) : 11}px`,
        color: '#7386ad',
      })
      .setOrigin(0.5);

    // Frame details.
    this.add.rectangle(WORLD_WIDTH / 2, 18, WORLD_WIDTH - 48, 1, PALETTE.cyan, 0.2);
    this.add.rectangle(WORLD_WIDTH / 2, WORLD_HEIGHT - 18, WORLD_WIDTH - 48, 1, PALETTE.magenta, 0.2);
    if (!compact) {
      this.add
        .text(40, WORLD_HEIGHT - 42, 'NEON ESCAPE  //  FIRST DRAFT v1.0', {
          fontFamily: FONTS.mono,
          fontSize: '10px',
          color: '#44526f',
        })
        .setOrigin(0, 0.5);
    }

    this.updateControlHint();
    this.deviceHandler = () => this.updateControlHint();
    input.on('devicechange', this.deviceHandler);

    bindResponsiveResize(this);

    this.events.once('shutdown', () => {
      input.off('devicechange', this.deviceHandler);
      this.nav?.dispose();
    });

    // The menu is the first playable scene: release the HTML loader now.
    bootOverlay.ready();
  }

  refreshMusicMuteButton() {
    if (!this.musicMuteButton) return;
    const muted = audio.isMusicMuted;
    this.musicMuteButton.setLabel(muted ? '♫ MUSIC OFF' : '♫ MUSIC ON');
    this.musicMuteButton.setAccent(muted ? PALETTE.magenta : PALETTE.green);
  }

  updateControlHint() {
    if (!this.controlHint) return;
    const hint = CONTROL_HINTS[input.lastDevice] || CONTROL_HINTS.keyboard;
    if (this.controlHint.text !== hint) this.controlHint.setText(hint);
  }

  goTo(sceneKey, data) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.nav?.dispose();
    this.buttons.forEach((button) => button.setFocused(false));
    this.cameras.main.fadeOut(240, 8, 11, 24);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(sceneKey, data);
    });
  }

  update(time, delta) {
    input.update();
    this.bg.update(time, delta);
    this.nav.update(delta);
    input.endFrame();
  }
}
