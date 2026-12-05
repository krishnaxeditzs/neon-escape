import Phaser from 'phaser';
import { applyRenderCamera } from '../utils/CameraSpace.js';
import { WORLD_WIDTH, FONTS } from '../config/gameConfig.js';
import NeonButton from '../ui/NeonButton.js';
import { createMenuBackground } from '../ui/menuBackground.js';
import { audio } from '../systems/AudioManager.js';
import { input } from '../systems/InputManager.js';
import UINavigator from '../systems/UINavigator.js';
import { getLayout, bindResponsiveResize } from '../ui/ResponsiveUI.js';

const CREDITS = [
  ['NEON ESCAPE', 'A futuristic 2D arcade platformer'],
  ['', ''],
  ['DESIGN & CODE', 'Built with Phaser 3 + vanilla ES modules'],
  ['ART', 'Procedural vector artwork generated at runtime'],
  ['AUDIO', 'Original synthesised SFX and music (Web Audio API)'],
  ['WORLDS', 'Green Valley · Neon Factory · Frozen Peaks · Shadow Zone · Cyber Core'],
  ['', ''],
  ['THANKS', 'For playing this first playable draft.'],
];

export default class CreditsScene extends Phaser.Scene {
  constructor() {
    super('CreditsScene');
  }

  create() {
    applyRenderCamera(this);
    this.cameras.main.fadeIn(300, 8, 11, 24);
    audio.playMusic('menu');
    this.bg = createMenuBackground(this);

    const L = getLayout(this);
    const compact = L.compact;
    const titleFont = compact ? 38 : 34;
    const labelFont = compact ? Math.round(14 * L.fontScale) : 12;
    const valueFont = compact ? Math.round(17 * L.fontScale) : 17;
    const wrapWidth = compact ? 1040 : 900;

    this.add
      .text(WORLD_WIDTH / 2, compact ? 48 : 84, 'CREDITS', {
        fontFamily: FONTS.display,
        fontSize: `${titleFont}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setShadow(0, 0, '#FF3DAE', 16, true, true);

    let y = compact ? 106 : 160;
    CREDITS.forEach(([title, value]) => {
      if (title) {
        this.add
          .text(WORLD_WIDTH / 2, y, title, {
            fontFamily: FONTS.mono,
            fontSize: `${labelFont}px`,
            color: '#39E8FF',
          })
          .setOrigin(0.5);
        y += compact ? 30 : 24;
      }
      if (value) {
        this.add
          .text(WORLD_WIDTH / 2, y, value, {
            fontFamily: FONTS.display,
            fontSize: `${valueFont}px`,
            color: '#C6D6F2',
            align: 'center',
            wordWrap: { width: wrapWidth },
          })
          .setOrigin(0.5, compact ? 0.5 : 0.5);
        y += compact ? 46 : 34;
      } else {
        y += compact ? 12 : 10;
      }
    });

    this.add
      .text(WORLD_WIDTH / 2, compact ? 596 : 612, 'RUN. JUMP. SURVIVE. ESCAPE.', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(13 * L.fontScale) : 12}px`,
        color: '#9d4dff',
      })
      .setOrigin(0.5);

    const back = new NeonButton(this, WORLD_WIDTH / 2, compact ? 664 : 666, 'BACK', {
      width: compact ? 360 : 220,
      height: compact ? L.button(56) : 44,
      fontSize: compact ? 22 : 18,
      onClick: () => this.scene.start('MenuScene'),
    });

    this.nav = new UINavigator(this, {
      items: [back],
      ignoreMs: 160,
      onBack: () => this.scene.start('MenuScene'),
    });

    bindResponsiveResize(this);

    this.events.once('shutdown', () => this.nav?.dispose());
  }

  update(time, delta) {
    input.update();
    this.bg.update(time, delta);
    this.nav.update(delta);
    input.endFrame();
  }
}
