import Phaser from 'phaser';
import { applyRenderCamera } from '../utils/CameraSpace.js';
import { WORLD_WIDTH, WORLD_HEIGHT, FONTS, formatTime } from '../config/gameConfig.js';
import NeonButton from '../ui/NeonButton.js';
import { createMenuBackground, createPanel } from '../ui/menuBackground.js';
import { audio } from '../systems/AudioManager.js';
import { input } from '../systems/InputManager.js';
import UINavigator from '../systems/UINavigator.js';
import { getLayout } from '../ui/ResponsiveUI.js';
import { getLevelNumber, getNextLevelIndex, getWorldForLevel } from '../levels/worldData.js';

export default class ResultScene extends Phaser.Scene {
  constructor() {
    super('ResultScene');
  }

  init(data) {
    this.result = data;
    this.nextLevel = getNextLevelIndex(data.levelIndex);
    this.hasNext = this.nextLevel !== null;
    this.sector = getWorldForLevel(data.levelIndex);
    this.nextSector = this.hasNext ? getWorldForLevel(this.nextLevel) : null;
    this.sectorCleared = Boolean(this.nextSector && this.nextSector.id !== this.sector.id);
    this.transitioning = false;
  }

  create() {
    applyRenderCamera(this);
    this.cameras.main.fadeIn(300, 8, 11, 24);
    audio.playMusic('menu');
    this.bg = createMenuBackground(this);

    const L = getLayout(this);
    const compact = L.compact;
    const panel = compact
      ? { x: 40, y: 22, w: 1200, h: 676 }
      : { x: 250, y: 70, w: 780, h: 520 };

    this.add.rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT, 0x03060f, 0.55).setOrigin(0);
    createPanel(this, panel.x, panel.y, panel.w, panel.h, 0x39e8ff);

    this.add
      .text(WORLD_WIDTH / 2, compact ? 68 : 112, this.sectorCleared ? 'SECTOR CLEARED' : 'SECTOR COMPLETE', {
        fontFamily: FONTS.display,
        fontSize: `${compact ? 44 : 36}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setShadow(0, 0, '#39E8FF', 20, true, true);
    this.add
      .text(
        WORLD_WIDTH / 2,
        compact ? 112 : 150,
        `${String(getLevelNumber(this.result.levelIndex)).padStart(2, '0')}  //  ${this.result.levelName}  //  ${this.sector.name}`,
        {
          fontFamily: FONTS.mono,
          fontSize: `${compact ? Math.round(14 * L.fontScale) : 12}px`,
          color: '#8EA3C9',
        }
      )
      .setOrigin(0.5);

    const starY = compact ? 166 : 216;
    const starScale = compact ? 1.35 : 1;
    this.starImages = [];
    for (let i = 0; i < 3; i += 1) {
      const star = this.add
        .image(WORLD_WIDTH / 2 - (compact ? 88 : 70) + i * (compact ? 88 : 70), starY, 'star')
        .setScale(0)
        .setDepth(5);
      star.setData('targetScale', starScale);
      this.starImages.push(star);
    }

    this.add
      .text(WORLD_WIDTH / 2, compact ? 218 : 272, this.result.reasons.join('   +   '), {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(11 * L.fontScale) : 10}px`,
        color: '#43FFB0',
        align: 'center',
        wordWrap: { width: panel.w - 80 },
      })
      .setOrigin(0.5);

    this.drawStats(compact, L);
    this.createButtons(compact, L);

    this.animateStars();

    this.add
      .text(
        WORLD_WIDTH / 2,
        compact ? 652 : 664,
        '1 STAR  COMPLETE     2 STARS  TWO ORBS     3 STARS  ALL ORBS + TARGET TIME',
        {
          fontFamily: FONTS.mono,
          fontSize: `${compact ? Math.round(10 * L.fontScale) : 9}px`,
          color: '#6f82a8',
          align: 'center',
          wordWrap: { width: panel.w - 80 },
        }
      )
      .setOrigin(0.5);

    this.events.once('shutdown', () => this.nav?.dispose());
  }

  drawStats(compact, L) {
    const rows = [
      ['COMPLETION TIME', formatTime(this.result.timeMs)],
      ['TARGET TIME', formatTime(this.result.targetTimeMs)],
      ['ENERGY ORBS', `${this.result.orbs} / 3`],
      ['DEATHS', String(this.result.deaths)],
      ['BEST TIME', formatTime(this.result.bestTime)],
      ['SCORE', String(this.result.score)],
    ];

    if (compact) {
      // Two columns keep every stat readable without shrinking the type.
      const columns = [110, 664];
      const columnWidth = 480;
      rows.forEach(([label, value], index) => {
        const col = index < 3 ? 0 : 1;
        const rowIndex = index % 3;
        const x = columns[col];
        const y = 256 + rowIndex * 46;
        this.add
          .text(x, y, label, {
            fontFamily: FONTS.mono,
            fontSize: `${Math.round(12 * L.fontScale)}px`,
            color: '#7d90b6',
          })
          .setOrigin(0, 0.5);
        this.add
          .text(x + columnWidth, y, value, {
            fontFamily: FONTS.mono,
            fontSize: `${Math.round(14 * L.fontScale)}px`,
            color: '#EAF7FF',
          })
          .setOrigin(1, 0.5);
        this.add.rectangle(x, y + 21, columnWidth, 1, 0x233054, 0.7).setOrigin(0, 0.5);
      });
      if (this.result.newBestTime) {
        this.add
          .text(WORLD_WIDTH / 2, 408, 'NEW BEST TIME', {
            fontFamily: FONTS.mono,
            fontSize: `${Math.round(13 * L.fontScale)}px`,
            color: '#FFD76A',
          })
          .setOrigin(0.5)
          .setShadow(0, 0, '#FFD76A', 10, true, true);
      }
      return;
    }

    rows.forEach(([label, value], index) => {
      const y = 318 + index * 26;
      this.add
        .text(360, y, label, {
          fontFamily: FONTS.mono,
          fontSize: '11px',
          color: '#7d90b6',
        })
        .setOrigin(0, 0.5);
      this.add
        .text(920, y, value, {
          fontFamily: FONTS.mono,
          fontSize: '13px',
          color: '#EAF7FF',
        })
        .setOrigin(1, 0.5);
      this.add.rectangle(360, y + 13, 560, 1, 0x233054, 0.7).setOrigin(0, 0.5);
    });

    if (this.result.newBestTime) {
      this.add
        .text(WORLD_WIDTH / 2, 484, 'NEW BEST TIME', {
          fontFamily: FONTS.mono,
          fontSize: '11px',
          color: '#FFD76A',
        })
        .setOrigin(0.5)
        .setShadow(0, 0, '#FFD76A', 10, true, true);
    }
  }

  createButtons(compact, L) {
    if (compact) {
      // Narrow screens wrap into two rows so no button becomes a sliver.
      const height = L.button(56);
      const width = 300;
      const rowOne = 476;
      const rowTwo = 578;
      this.buttons = [
        new NeonButton(this, WORLD_WIDTH / 2 - 162, rowOne, 'RETRY', {
          width,
          height,
          fontSize: 22,
          onClick: () => this.goToLevel(this.result.levelIndex),
        }),
        new NeonButton(this, WORLD_WIDTH / 2 + 162, rowOne, this.hasNext ? 'NEXT LEVEL' : 'NO NEXT SECTOR', {
          width,
          height,
          fontSize: 22,
          primary: true,
          enabled: this.hasNext,
          onClick: () => {
            if (this.hasNext) this.goToLevel(this.nextLevel);
          },
        }),
        new NeonButton(this, WORLD_WIDTH / 2, rowTwo, 'LEVEL SELECT', {
          width: 450,
          height,
          fontSize: 22,
          onClick: () => this.goTo('LevelSelectScene'),
        }),
      ];

      this.nav = new UINavigator(this, {
        items: this.buttons,
        ignoreMs: 420,
        onBack: () => this.goTo('MenuScene'),
      });
      this.buttons.forEach((button, index) => {
        button.on('pointerover', () => this.nav.focusIndex(index));
      });
      return;
    }

    const y = 545;
    this.buttons = [
      new NeonButton(this, 440, y, 'RETRY', {
        width: 180,
        height: 48,
        onClick: () => this.goToLevel(this.result.levelIndex),
      }),
      new NeonButton(this, 640, y, this.hasNext ? 'NEXT LEVEL' : 'NO NEXT SECTOR', {
        width: 200,
        height: 48,
        primary: true,
        enabled: this.hasNext,
        onClick: () => {
          if (this.hasNext) this.goToLevel(this.nextLevel);
        },
      }),
      new NeonButton(this, 840, y, 'LEVEL SELECT', {
        width: 180,
        height: 48,
        onClick: () => this.goTo('LevelSelectScene'),
      }),
    ];

    this.nav = new UINavigator(this, {
      items: this.buttons,
      axis: 'horizontal',
      ignoreMs: 420,
      onBack: () => this.goTo('MenuScene'),
    });
    this.buttons.forEach((button, index) => {
      button.on('pointerover', () => this.nav.focusIndex(index));
    });
  }

  animateStars() {
    this.starImages.forEach((star, i) => {
      if (i >= this.result.stars) {
        star.setAlpha(0.16).setScale(star.getData('targetScale') * 0.55);
        return;
      }
      this.tweens.add({
        targets: star,
        scale: star.getData('targetScale'),
        duration: 380,
        delay: 320 + i * 200,
        ease: 'Back.easeOut',
        onStart: () => audio.sfx('star'),
      });
    });
  }

  goToLevel(index) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.nav?.dispose();
    this.buttons.forEach((button) => button.setFocused(false));
    this.cameras.main.fadeOut(220, 8, 11, 24);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('GameScene', { level: index });
    });
  }

  goTo(sceneKey) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.nav?.dispose();
    this.buttons.forEach((button) => button.setFocused(false));
    this.cameras.main.fadeOut(220, 8, 11, 24);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start(sceneKey);
    });
  }

  update(time, delta) {
    input.update();
    this.bg.update(time, delta);
    if (!this.transitioning) this.nav.update(delta);
    input.endFrame();
  }
}
