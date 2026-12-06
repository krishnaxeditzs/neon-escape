import Phaser from 'phaser';
import { applyRenderCamera } from '../utils/CameraSpace.js';
import { WORLD_WIDTH, WORLD_HEIGHT, FONTS } from '../config/gameConfig.js';
import { audio } from '../systems/AudioManager.js';
import { input } from '../systems/InputManager.js';
import { getLayout } from '../ui/ResponsiveUI.js';
import { sectorArt } from '../levels/sectorThemes.js';

/**
 * Sector transition. Shown once when the player enters a sector, never between
 * stages of the same sector. It sets the palette, the environment silhouette
 * and the story beat before gameplay starts, then hands control straight back
 * so it can never feel like a cutscene.
 */
export default class SectorIntroScene extends Phaser.Scene {
  constructor() {
    super('SectorIntroScene');
  }

  init(data) {
    this.sector = data.sector;
    this.stageNumber = data.stageNumber ?? 1;
    this.stageName = data.stageName ?? '';
    this.closing = false;
    this.startedAt = 0;
  }

  create() {
    applyRenderCamera(this);
    const sector = this.sector;
    const palette = sector.palette;
    const L = getLayout(this);
    const compact = L.compact;
    const art = sectorArt(sector.id);

    this.cameras.main.fadeIn(220, 0, 0, 0);

    // Environment preview fills the frame, tinted by the sector itself.
    this.add
      .image(WORLD_WIDTH / 2, WORLD_HEIGHT / 2, art.preview)
      .setDisplaySize(WORLD_WIDTH, WORLD_HEIGHT)
      .setAlpha(0.5);
    this.add
      .rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT, palette.skyTop, 0.74)
      .setOrigin(0);
    this.add
      .rectangle(0, 0, WORLD_WIDTH, WORLD_HEIGHT, palette.haze, 0.06)
      .setOrigin(0)
      .setBlendMode(Phaser.BlendModes.ADD);

    const panelW = compact ? 880 : 760;
    const panelH = compact ? 300 : 268;
    const panelY = WORLD_HEIGHT / 2;

    const panel = this.add.container(WORLD_WIDTH / 2, panelY);
    const g = this.add.graphics();
    g.fillStyle(0x05080f, 0.86);
    g.fillRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 16);
    g.lineStyle(2, palette.accent, 0.7);
    g.strokeRoundedRect(-panelW / 2, -panelH / 2, panelW, panelH, 16);
    g.fillStyle(palette.accent, 0.9);
    g.fillRect(-panelW / 2, -panelH / 2, panelW, 4);
    panel.add(g);

    const tag = this.add
      .text(
        0,
        -panelH / 2 + (compact ? 34 : 30),
        `SECTOR ${String(sector.id).padStart(2, '0')}  //  ${sector.subtitle}`,
        {
          fontFamily: FONTS.mono,
          fontSize: `${compact ? 15 : 12}px`,
          color: sector.colorCss,
        }
      )
      .setOrigin(0.5);
    const name = this.add
      .text(0, -panelH / 2 + (compact ? 82 : 74), sector.name, {
        fontFamily: FONTS.display,
        fontSize: `${compact ? 52 : 44}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setShadow(0, 0, sector.colorCss, 22, true, true);
    const environment = this.add
      .text(0, -panelH / 2 + (compact ? 118 : 108), sector.environment, {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? 12 : 10}px`,
        color: '#8EA3C9',
      })
      .setOrigin(0.5);
    const briefing = this.add
      .text(0, compact ? 6 : 2, sector.briefing, {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(13 * L.fontScale) : 11}px`,
        color: '#C8D7EF',
        align: 'center',
        wordWrap: { width: panelW - 90 },
        lineSpacing: 5,
      })
      .setOrigin(0.5);
    const mechanics = this.add
      .text(0, panelH / 2 - (compact ? 58 : 52), sector.mechanics.join('   +   '), {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? 12 : 10}px`,
        color: sector.colorCss,
      })
      .setOrigin(0.5);
    const stage = this.add
      .text(0, panelH / 2 - (compact ? 28 : 24), `ENTERING STAGE ${String(this.stageNumber).padStart(2, '0')}  //  ${this.stageName}`, {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? 12 : 10}px`,
        color: '#6f82a8',
      })
      .setOrigin(0.5);

    panel.add([tag, name, environment, briefing, mechanics, stage]);
    panel.setAlpha(0);
    panel.setScale(0.96);
    this.tweens.add({ targets: panel, alpha: 1, scale: 1, duration: 280, ease: 'Quad.easeOut' });

    this.add
      .text(WORLD_WIDTH / 2, WORLD_HEIGHT - (compact ? 26 : 34), 'ANY INPUT TO CONTINUE', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? 11 : 9}px`,
        color: '#6f82a8',
      })
      .setOrigin(0.5)
      .setAlpha(0.9);

    audio.sfx('sectorEnter');
    audio.playMusic(sector.music);

    this.startedAt = this.time.now;
    this.autoClose = this.time.delayedCall(3400, () => this.close());

    this.input.once('pointerdown', () => this.close());
    this.keyHandler = () => this.close();
    window.addEventListener('keydown', this.keyHandler);
    this.events.once('shutdown', () => {
      window.removeEventListener('keydown', this.keyHandler);
    });
  }

  close() {
    if (this.closing) return;
    this.closing = true;
    this.autoClose?.remove(false);
    this.cameras.main.fadeOut(200, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      const game = this.scene.get('GameScene');
      if (game?.scene.isPaused()) this.scene.resume('GameScene');
      else if (game && !game.scene.isActive()) this.scene.start('GameScene', {
        level: this.registry.get('introLevel') ?? 0,
      });
      this.scene.stop();
    });
  }

  update(time, delta) {
    input.update();
    if (time - this.startedAt > 400 && this.hasContinueInput()) this.close();
    input.endFrame();
    void delta;
  }

  hasContinueInput() {
    return (
      input.consume('confirm') ||
      input.consume('jump') ||
      input.consume('back') ||
      input.consume('pause')
    );
  }
}
