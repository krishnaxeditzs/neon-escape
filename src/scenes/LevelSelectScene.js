import Phaser from 'phaser';
import { applyRenderCamera } from '../utils/CameraSpace.js';
import { WORLD_WIDTH, WORLD_HEIGHT, FONTS } from '../config/gameConfig.js';
import NeonButton from '../ui/NeonButton.js';
import { createMenuBackground } from '../ui/menuBackground.js';
import { saveManager } from '../systems/SaveManager.js';
import { audio } from '../systems/AudioManager.js';
import { input } from '../systems/InputManager.js';
import UINavigator from '../systems/UINavigator.js';
import { getLayout, bindResponsiveResize } from '../ui/ResponsiveUI.js';
import { LEVELS, PLAYABLE_LEVEL_COUNT } from '../levels/levelData.js';
import { SECTORS, getLevelsInSector, getLevelNumber } from '../levels/worldData.js';
import { sectorArt } from '../levels/sectorThemes.js';

const CARD_W = 556;
const CARD_H = 88;
const CARD_X = 44;
const CARD_Y = 148;
const CARD_PITCH = 98;
const SLOTS_PER_SECTOR = 5;

/**
 * Sector Select.
 * Each sector is a full identity card: its own palette, its own generated
 * environment artwork, its own description and mechanics, and its own stage
 * progression. Selecting a sector drives the panel, the accent and the stage
 * you launch, so the identity carries into gameplay.
 */
export default class LevelSelectScene extends Phaser.Scene {
  constructor() {
    super('LevelSelectScene');
  }

  create() {
    applyRenderCamera(this);
    this.transitioning = false;
    this.cameras.main.fadeIn(320, 8, 11, 24);
    audio.playMusic('menu');
    this.bg = createMenuBackground(this);

    const L = getLayout(this);
    const compact = L.compact;
    this.L = L;

    this.add
      .text(compact ? 44 : 52, compact ? 52 : 48, 'SECTOR SELECT', {
        fontFamily: FONTS.display,
        fontSize: `${compact ? 42 : 34}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setShadow(0, 0, '#39E8FF', 14, true, true);

    this.add
      .text(
        compact ? 44 : 52,
        compact ? 90 : 80,
        `${SECTORS.length} SECTORS  //  ${PLAYABLE_LEVEL_COUNT} STAGES ONLINE`,
        {
          fontFamily: FONTS.mono,
          fontSize: `${compact ? Math.round(12 * L.fontScale) : 11}px`,
          color: '#8ea3c9',
        }
      )
      .setOrigin(0, 0.5);

    this.backButton = new NeonButton(this, WORLD_WIDTH - (compact ? 128 : 140), compact ? 52 : 56, 'BACK', {
      width: compact ? 190 : 170,
      height: compact ? L.button(56) : 44,
      fontSize: compact ? 20 : 15,
      onClick: () => this.goBack(),
    });

    // Sector accent wash over the shared menu backdrop.
    this.accentWash = this.add
      .rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT, SECTORS[0].palette.accent, 0.04)
      .setOrigin(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(0);
    this.accentWash.setScrollFactor(0);

    this.buildPreviewPanel(compact);
    this.buildSectorCards(compact);

    this.sectorIndex = Math.max(
      0,
      SECTORS.findIndex((sector) => getLevelsInSector(sector.id)[0] !== undefined)
    );
    this.selectSector(this.sectorIndex, false);

    this.statusText = this.add
      .text(WORLD_WIDTH / 2, WORLD_HEIGHT - 16, '', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? 11 : 10}px`,
        color: '#FF416D',
      })
      .setOrigin(0.5)
      .setDepth(30);

    this.nav = new UINavigator(this, {
      ignoreMs: 150,
      onDirection: (direction, axis) => this.move(direction, axis),
      onConfirm: () => this.playSelected(),
      onBack: () => this.goBack(),
    });

    bindResponsiveResize(this);

    this.events.once('shutdown', () => {
      this.nav?.dispose();
    });
  }

  // --------------------------------------------------------------- layout ---
  buildPreviewPanel(compact) {
    const px = 624;
    const py = 118;
    const pw = 612;
    const ph = 560;

    const panel = this.add.graphics();
    panel.fillStyle(0x080c1a, 0.82);
    panel.fillRoundedRect(px, py, pw, ph, 16);
    panel.lineStyle(1.5, 0x2a3a63, 0.9);
    panel.strokeRoundedRect(px, py, pw, ph, 16);
    this.previewPanel = panel;

    this.previewImage = this.add
      .image(px + pw / 2, py + 132, sectorArt(1).preview)
      .setDisplaySize(pw - 32, 246);

    this.previewOverlay = this.add.graphics();
    this.previewOverlay.lineStyle(1, 0x39e8ff, 0.35);
    this.previewOverlay.strokeRect(px + 16, py + 9, pw - 32, 246);

    this.previewTag = this.add
      .text(px + 22, py + 20, '', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? 13 : 11}px`,
        color: '#EAF7FF',
      })
      .setOrigin(0, 0.5)
      .setDepth(5);

    this.previewName = this.add
      .text(px + pw / 2, py + 286, '', {
        fontFamily: FONTS.display,
        fontSize: `${compact ? 34 : 28}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5);

    this.previewSubtitle = this.add
      .text(px + pw / 2, py + 312, '', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? 12 : 10}px`,
        color: '#8EA3C9',
      })
      .setOrigin(0.5, 0.5);

    this.previewDescription = this.add
      .text(px + 24, py + 340, '', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(12 * this.L.fontScale) : 11}px`,
        color: '#C8D7EF',
        wordWrap: { width: pw - 48 },
        lineSpacing: 5,
      })
      .setOrigin(0, 0);

    this.previewMechanics = this.add
      .text(px + 24, py + 406, '', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? 12 : 10}px`,
        color: '#43FFB0',
      })
      .setOrigin(0, 0);

    this.progressBarBg = this.add
      .rectangle(px + 24, py + 430, pw - 48, 5, 0x1a2340)
      .setOrigin(0, 0.5);
    this.progressBar = this.add
      .rectangle(px + 24, py + 430, pw - 48, 5, 0x43FFB0)
      .setOrigin(0, 0.5);

    this.levelContainer = this.add.container(0, 0);

    this.playButton = new NeonButton(this, px + pw / 2, py + ph - 52, 'PLAY STAGE', {
      width: compact ? 380 : 300,
      height: compact ? this.L.button(56) : 46,
      fontSize: compact ? 20 : 15,
      primary: true,
      onClick: () => this.playSelected(),
    });
  }

  buildSectorCards(compact) {
    this.cards = SECTORS.map((sector, index) => {
      const y = CARD_Y + index * CARD_PITCH;
      const container = this.add.container(CARD_X, y);
      const bg = this.add.graphics();
      const accent = this.add.graphics();
      const number = this.add
        .text(18, CARD_H / 2, String(sector.id).padStart(2, '0'), {
          fontFamily: FONTS.display,
          fontSize: `${compact ? 30 : 25}px`,
          color: sector.colorCss,
          fontStyle: 'bold',
        })
        .setOrigin(0, 0.5);
      const name = this.add
        .text(74, 26, sector.name, {
          fontFamily: FONTS.display,
          fontSize: `${compact ? 22 : 18}px`,
          color: '#EAF7FF',
          fontStyle: 'bold',
        })
        .setOrigin(0, 0.5);
      const subtitle = this.add
        .text(74, 52, sector.subtitle, {
          fontFamily: FONTS.mono,
          fontSize: `${compact ? 11 : 9}px`,
          color: '#7d90b6',
        })
        .setOrigin(0, 0.5);
      const state = this.add
        .text(CARD_W - 18, 26, '', {
          fontFamily: FONTS.mono,
          fontSize: `${compact ? 12 : 10}px`,
          color: sector.colorCss,
        })
        .setOrigin(1, 0.5);
      const progress = this.add
        .text(CARD_W - 18, 52, '', {
          fontFamily: FONTS.mono,
          fontSize: `${compact ? 11 : 9}px`,
          color: '#6f82a8',
        })
        .setOrigin(1, 0.5);

      container.add([bg, accent, number, name, subtitle, state, progress]);
      container.setSize(CARD_W, CARD_H);
      container.setInteractive(
        new Phaser.Geom.Rectangle(0, 0, CARD_W, CARD_H),
        Phaser.Geom.Rectangle.Contains
      );
      container.input.cursor = 'pointer';
      container.on('pointerover', () => this.selectSector(index));
      container.on('pointerdown', () => {
        this.selectSector(index);
        this.playSelected();
      });

      return { index, sector, container, bg, accent, number, name, subtitle, state, progress };
    });
  }

  // ------------------------------------------------------------ selection ---
  selectSector(index, withSound = true) {
    if (index < 0 || index >= SECTORS.length) return;
    const changed = this.sectorIndex !== index;
    this.sectorIndex = index;
    this.sector = SECTORS[index];
    this.levels = getLevelsInSector(this.sector.id);

    // Default stage: the next unfinished unlocked one, else the first.
    const nextStage = this.levels.find(
      (levelIndex) => saveManager.isUnlocked(levelIndex) && !saveManager.getLevelRecord(levelIndex).completed
    );
    this.levelSlot = Math.max(0, this.levels.indexOf(nextStage ?? this.levels[0] ?? 0));

    if (withSound && changed) audio.sfx('uiHover');
    this.refreshCards();
    this.refreshPreview();
    this.buildLevelNodes();
  }

  sectorState(sector) {
    const levels = getLevelsInSector(sector.id);
    if (!levels.length) return { key: 'SOON', label: 'ROADMAP' };
    if (!saveManager.isUnlocked(levels[0])) return { key: 'LOCKED', label: 'LOCKED' };
    const cleared = levels.filter((index) => saveManager.getLevelRecord(index).completed).length;
    if (cleared === levels.length) return { key: 'CLEARED', label: 'CLEARED' };
    return { key: 'ACTIVE', label: `${cleared}/${levels.length} CLEARED` };
  }

  refreshCards() {
    this.cards.forEach((card) => {
      const selected = card.index === this.sectorIndex;
      const state = this.sectorState(card.sector);
      const levels = getLevelsInSector(card.sector.id);
      const stars = levels.reduce(
        (sum, index) => sum + (saveManager.getLevelRecord(index).stars || 0),
        0
      );
      const color = state.key === 'LOCKED' ? 0x44506e : card.sector.palette.accent;

      card.bg.clear();
      card.bg.fillStyle(0x0a1024, selected ? 0.94 : 0.8);
      card.bg.fillRoundedRect(0, 0, CARD_W, CARD_H, 12);
      if (selected) {
        card.bg.fillStyle(color, 0.12);
        card.bg.fillRoundedRect(0, 0, CARD_W, CARD_H, 12);
      }
      card.bg.lineStyle(selected ? 2.2 : 1.1, color, selected ? 1 : 0.45);
      card.bg.strokeRoundedRect(0, 0, CARD_W, CARD_H, 12);

      card.accent.clear();
      card.accent.fillStyle(color, selected ? 1 : 0.55);
      card.accent.fillRect(0, 12, 4, CARD_H - 24);

      card.number.setAlpha(state.key === 'LOCKED' ? 0.5 : 1);
      card.name.setAlpha(state.key === 'LOCKED' ? 0.6 : 1);
      card.subtitle.setAlpha(state.key === 'LOCKED' ? 0.5 : 0.9);
      card.state.setText(state.label).setColor(
        state.key === 'LOCKED' ? '#6f82a8' : card.sector.colorCss
      );
      card.progress.setText(
        levels.length ? `${levels.length} STAGES  //  ${stars}/${levels.length * 3}★` : 'COMING SOON'
      );
      card.container.setScale(selected ? 1.015 : 1);
    });
  }

  refreshPreview() {
    const sector = this.sector;
    const art = sectorArt(sector.id);
    const levels = this.levels;

    this.previewImage.setTexture(art.preview).setDisplaySize(580, 246);
    this.previewTag.setText(`SECTOR ${String(sector.id).padStart(2, '0')}  //  ${sector.environment}`);
    this.previewName.setText(sector.name).setShadow(0, 0, sector.colorCss, 18, true, true);
    this.previewSubtitle.setText(sector.subtitle);
    this.previewDescription.setText(sector.description);
    this.previewMechanics.setText(sector.mechanics.join('   +   ')).setColor(sector.colorCss);

    const cleared = levels.filter((index) => saveManager.getLevelRecord(index).completed).length;
    const ratio = levels.length ? cleared / levels.length : 0;
    this.progressBar.setFillStyle(sector.palette.accent, 1);
    this.progressBar.scaleX = ratio;
    this.progressBarBg.setFillStyle(0x1a2340, 1);

    this.accentWash.setFillStyle(sector.palette.haze, 0.045);
    this.playButton?.setAccent(sector.palette.accent);
  }

  buildLevelNodes() {
    this.levelContainer.removeAll(true);
    this.levelNodes = [];
    if (!this.sector) return;

    const compact = this.L.compact;
    const size = compact ? 82 : 88;
    const gap = compact ? 104 : 110;
    const startX = 624 + 306 - ((SLOTS_PER_SECTOR - 1) * gap) / 2;
    const y = 528;
    const palette = this.sector.palette;

    for (let slot = 0; slot < SLOTS_PER_SECTOR; slot += 1) {
      const levelIndex = this.levels[slot] ?? null;
      const x = startX + slot * gap;
      const container = this.add.container(x, y);
      const bg = this.add.graphics();
      const number = this.add
        .text(0, -6, levelIndex === null ? '' : String(getLevelNumber(levelIndex)).padStart(2, '0'), {
          fontFamily: FONTS.display,
          fontSize: `${compact ? 24 : 22}px`,
          color: '#EAF7FF',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      const sub = this.add
        .text(0, 26, '', {
          fontFamily: FONTS.mono,
          fontSize: `${compact ? 10 : 9}px`,
          color: '#6f82a8',
        })
        .setOrigin(0.5);

      container.add([bg, number, sub]);
      container.setSize(size, size);
      container.setInteractive(
        new Phaser.Geom.Rectangle(-size / 2, -size / 2, size, size),
        Phaser.Geom.Rectangle.Contains
      );
      container.input.cursor = 'pointer';
      container.on('pointerover', () => {
        if (levelIndex === null) return;
        this.levelSlot = slot;
        this.refreshLevelNodes();
        audio.sfx('uiHover');
      });
      container.on('pointerdown', () => {
        this.levelSlot = slot;
        this.refreshLevelNodes();
        this.playSelected();
      });

      this.levelContainer.add(container);
      this.levelNodes.push({
        slot,
        levelIndex,
        container,
        bg,
        number,
        sub,
        size,
        palette,
        css: this.sector.colorCss,
      });
    }

    this.refreshLevelNodes();
  }

  refreshLevelNodes() {
    this.levelNodes?.forEach((node) => {
      const { bg, number, sub, size, palette, css, levelIndex, slot } = node;
      const authored = levelIndex !== null;
      const unlocked = authored && saveManager.isUnlocked(levelIndex);
      const record = authored
        ? saveManager.getLevelRecord(levelIndex)
        : { completed: false, stars: 0, bestTime: null };
      const selected = slot === this.levelSlot;
      const color = unlocked ? palette.accent : 0x44506e;

      bg.clear();
      bg.fillStyle(0x0a1024, unlocked ? 0.94 : 0.7);
      bg.fillRoundedRect(-size / 2, -size / 2, size, size, size * 0.2);
      if (selected) {
        bg.fillStyle(palette.accent, 0.14);
        bg.fillRoundedRect(-size / 2, -size / 2, size, size, size * 0.2);
      }
      bg.lineStyle(selected ? 2.2 : 1.2, color, selected ? 1 : 0.5);
      bg.strokeRoundedRect(-size / 2, -size / 2, size, size, size * 0.2);
      bg.fillStyle(color, unlocked ? 0.85 : 0.35);
      bg.fillRect(-size * 0.32, -size / 2 + 2, size * 0.64, 2);

      number.setVisible(authored && unlocked);
      number.setColor(record.completed ? css : '#EAF7FF');

      if (!authored) {
        sub.setText('SOON').setColor('#526285');
      } else if (!unlocked) {
        sub.setText('LOCKED').setColor('#6f82a8');
      } else if (record.completed) {
        sub.setText(`${record.stars}★`).setColor(css);
      } else {
        sub.setText('PLAY').setColor('#9fb3d9');
      }

      number.setAlpha(unlocked ? 1 : 0.4);
      node.container.setScale(selected ? 1.06 : 1);
    });
  }

  move(direction, axis = 'horizontal') {
    if (this.transitioning) return;
    if (axis === 'vertical') {
      this.selectSector(Phaser.Math.Wrap(this.sectorIndex + direction, 0, SECTORS.length));
      return;
    }
    if (!this.levelNodes?.length) return;
    this.levelSlot = Phaser.Math.Wrap(this.levelSlot + direction, 0, this.levelNodes.length);
    this.refreshLevelNodes();
    audio.sfx('uiHover');
  }

  playSelected() {
    if (this.transitioning) return;
    const node = this.levelNodes?.[this.levelSlot];
    const levelIndex = node?.levelIndex ?? null;
    if (levelIndex === null) {
      this.flash('SECTOR OFFLINE — MORE STAGES COMING');
      audio.sfx('uiClick');
      return;
    }
    if (!saveManager.isUnlocked(levelIndex)) {
      this.flash('LOCKED — CLEAR THE PREVIOUS STAGE');
      audio.sfx('uiClick');
      this.cameras.main.shake(120, 0.004);
      return;
    }
    this.transitioning = true;
    this.nav?.dispose();
    this.cameras.main.fadeOut(260, 8, 11, 24);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('GameScene', { level: levelIndex });
    });
  }

  flash(message) {
    if (!this.statusText) return;
    this.statusText.setText(message).setAlpha(1);
    this.tweens.killTweensOf(this.statusText);
    this.tweens.add({ targets: this.statusText, alpha: 0, delay: 1300, duration: 400 });
  }

  goBack() {
    if (this.transitioning) return;
    this.transitioning = true;
    this.nav?.dispose();
    this.cameras.main.fadeOut(240, 8, 11, 24);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('MenuScene');
    });
  }

  update(time, delta) {
    input.update();
    this.bg.update(time, delta);
    if (!this.transitioning) this.nav.update(delta);
    input.endFrame();
  }
}
