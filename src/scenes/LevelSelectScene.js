import Phaser from 'phaser';
import { applyRenderCamera } from '../utils/CameraSpace.js';
import { WORLD_WIDTH, WORLD_HEIGHT, FONTS, formatTime } from '../config/gameConfig.js';
import NeonButton from '../ui/NeonButton.js';
import { createMenuBackground } from '../ui/menuBackground.js';
import { saveManager } from '../systems/SaveManager.js';
import { audio } from '../systems/AudioManager.js';
import { input } from '../systems/InputManager.js';
import UINavigator from '../systems/UINavigator.js';
import { getLayout, bindResponsiveResize } from '../ui/ResponsiveUI.js';
import { LEVELS, PLAYABLE_LEVEL_COUNT } from '../levels/levelData.js';
import { WORLDS, LEVEL_NAMES } from '../levels/worldData.js';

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

    // Geometry: the grid grows on phones so each node stays a real touch target.
    // Sized from the CSS scale so a node is never smaller than ~48 CSS px.
    const NODE_SIZE = compact ? Phaser.Math.Clamp(Math.round(48 / L.fit), 90, 108) : 62;
    const GRID_X = compact ? 600 : 470;
    const GRID_Y = compact ? 146 : 172;
    const COL_SPACING = compact ? 128 : 158;
    const ROW_SPACING = compact ? 98 : 96;
    this.nodeSize = NODE_SIZE;

    this.add
      .text(compact ? 40 : 60, compact ? 44 : 52, 'SECTOR SELECT', {
        fontFamily: FONTS.display,
        fontSize: `${compact ? 40 : 34}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setShadow(0, 0, '#39E8FF', 14, true, true);
    this.add
      .text(compact ? 40 : 60, compact ? 82 : 82, '25 SECTORS // 5 WORLDS // 3 ONLINE IN THIS DRAFT', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(11 * L.fontScale) : 11}px`,
        color: '#8ea3c9',
      })
      .setOrigin(0, 0.5);

    this.backButton = new NeonButton(this, WORLD_WIDTH - (compact ? 128 : 140), compact ? 52 : 60, 'BACK', {
      width: compact ? 190 : 170,
      height: compact ? L.button(56) : 44,
      fontSize: compact ? 20 : 15,
      onClick: () => this.goBack(),
    });

    this.nodes = [];
    for (let i = 0; i < 25; i += 1) {
      const worldIndex = Math.floor(i / 5);
      const col = i % 5;
      const x = GRID_X + col * COL_SPACING;
      const y = GRID_Y + worldIndex * ROW_SPACING;
      const world = WORLDS[worldIndex];

      const container = this.add.container(x, y);
      const bg = this.add.graphics();
      const number = this.add
        .text(0, compact ? -6 : -2, String(i + 1).padStart(2, '0'), {
          fontFamily: FONTS.display,
          fontSize: `${compact ? 30 : 22}px`,
          color: '#EAF7FF',
          fontStyle: 'bold',
        })
        .setOrigin(0.5);
      const lock = this.add.image(0, -2, 'lock').setVisible(false);
      lock.setScale(compact ? 1.2 : 1);
      const soon = this.add
        .text(0, compact ? 30 : 22, 'SOON', {
          fontFamily: FONTS.mono,
          fontSize: `${compact ? 11 : 9}px`,
          color: '#6f82a8',
        })
        .setOrigin(0.5)
        .setVisible(false);

      const starImages = [];
      for (let s = 0; s < 3; s += 1) {
        const star = this.add
          .image(compact ? -26 + s * 26 : -17 + s * 17, compact ? 36 : 26, 'star')
          .setScale(compact ? 0.3 : 0.21)
          .setAlpha(0.16);
        starImages.push(star);
      }
      container.add([bg, number, lock, soon, ...starImages]);
      container.setSize(NODE_SIZE, NODE_SIZE);
      container.setInteractive(
        new Phaser.Geom.Rectangle(-NODE_SIZE / 2, -NODE_SIZE / 2, NODE_SIZE, NODE_SIZE),
        Phaser.Geom.Rectangle.Contains
      );
      container.input.cursor = 'pointer';

      container.on('pointerover', () => {
        if (this.transitioning || this.selected === i) return;
        const previous = this.selected;
        this.selected = i;
        this.refreshNode(previous);
        this.refreshNode(i);
        this.refreshInfo();
        audio.sfx('uiHover');
      });
      // A sector activates only from the same pointer that started on it.
      // This prevents a drag/release over another tile from being mistaken for
      // a tap, while allowing a few pixels of finger drift on touch screens.
      container.on('pointerdown', (pointer) => {
        if (this.transitioning || this.activeNodePress) return;
        this.activeNodePress = {
          pointerId: pointer.id,
          nativePointerId: pointer.event?.pointerId ?? null,
          index: i,
        };
      });

      this.nodes.push({ index: i, container, bg, number, lock, soon, stars: starImages, world });
    }

    this.nodePointerUpHandler = (pointer, currentlyOver = []) => {
      const active = this.activeNodePress;
      if (!active || pointer?.id !== active.pointerId) return;
      this.activeNodePress = null;

      const node = this.nodes[active.index];
      if (!node) return;
      let releasedOnNode = currentlyOver.includes(node.container);

      const x = pointer?.worldX;
      const y = pointer?.worldY;
      if (Number.isFinite(x) && Number.isFinite(y)) {
        const bounds = node.container.getBounds();
        const rect = this.sys.game.canvas?.getBoundingClientRect();
        const toleranceX = rect?.width ? (18 * WORLD_WIDTH) / rect.width : 18;
        const toleranceY = rect?.height ? (18 * WORLD_HEIGHT) / rect.height : 18;
        releasedOnNode ||= (
          x >= bounds.left - toleranceX &&
          x <= bounds.right + toleranceX &&
          y >= bounds.top - toleranceY &&
          y <= bounds.bottom + toleranceY
        );
      }

      if (releasedOnNode) this.attemptStart(active.index);
    };

    this.nodePointerCancelHandler = (pointer) => {
      if (pointer?.id === this.activeNodePress?.pointerId) {
        this.activeNodePress = null;
      }
    };
    this.nodeNativeCancelHandler = (event) => {
      if (event.pointerId === this.activeNodePress?.nativePointerId) {
        this.activeNodePress = null;
      }
    };
    this.nodeBlurHandler = () => {
      this.activeNodePress = null;
    };

    this.input.on('pointerup', this.nodePointerUpHandler);
    this.input.on('pointerupoutside', this.nodePointerCancelHandler);
    this.sys.game.canvas?.addEventListener('pointercancel', this.nodeNativeCancelHandler, true);
    window.addEventListener('blur', this.nodeBlurHandler);

    this.worldLabels = WORLDS.map((world, row) => {
      const y = GRID_Y + row * ROW_SPACING;
      const name = this.add
        .text(compact ? 40 : 60, y - (compact ? 16 : 12), `${world.id}  ${world.name}`, {
          fontFamily: FONTS.display,
          fontSize: `${compact ? 22 : 16}px`,
          color: world.colorCss,
          fontStyle: 'bold',
        })
        .setOrigin(0, 0.5);
      const sub = this.add
        .text(compact ? 40 : 60, y + (compact ? 12 : 8), world.subtitle, {
          fontFamily: FONTS.mono,
          fontSize: `${compact ? Math.round(10 * L.fontScale) : 9}px`,
          color: '#6f82a8',
          wordWrap: { width: compact ? 480 : 300 },
        })
        .setOrigin(0, 0.5);
      this.add
        .rectangle(compact ? 40 : 60, y + (compact ? 36 : 26), compact ? 480 : 300, 1, world.color, 0.18)
        .setOrigin(0, 0.5);
      return { name, sub, world, startY: y };
    });

    this.infoText = this.add
      .text(WORLD_WIDTH / 2, compact ? 602 : 632, '', {
        fontFamily: FONTS.mono,
        fontSize: `${compact ? Math.round(12 * L.fontScale) : 12}px`,
        color: '#8EA3C9',
        align: 'center',
        wordWrap: { width: WORLD_WIDTH - 80 },
      })
      .setOrigin(0.5);

    this.playButton = new NeonButton(this, WORLD_WIDTH / 2, compact ? 668 : 676, 'PLAY SELECTED SECTOR', {
      width: compact ? 430 : 320,
      height: compact ? L.button(56) : 44,
      fontSize: compact ? 20 : 14,
      primary: true,
      onClick: () => this.attemptStart(this.selected),
    });

    this.selected = saveManager.nextPlayableIndex(PLAYABLE_LEVEL_COUNT);
    this.nodes.forEach((node) => this.refreshNode(node.index));
    this.refreshInfo();

    this.nav = new UINavigator(this, {
      ignoreMs: 160,
      onDirection: (direction, axis) => this.move(direction, axis),
      onConfirm: () => this.attemptStart(this.selected),
      onBack: () => this.goBack(),
    });

    bindResponsiveResize(this);

    this.events.once('shutdown', () => {
      this.nav?.dispose();
      this.input.off('pointerup', this.nodePointerUpHandler);
      this.input.off('pointerupoutside', this.nodePointerCancelHandler);
      this.sys.game.canvas?.removeEventListener('pointercancel', this.nodeNativeCancelHandler, true);
      window.removeEventListener('blur', this.nodeBlurHandler);
      this.activeNodePress = null;
    });
  }

  isAuthored(index) {
    return Boolean(LEVELS[index]);
  }

  attemptStart(index) {
    if (this.transitioning) return;
    if (!this.isAuthored(index)) {
      this.flashInfo('SECTOR OFFLINE — COMING SOON');
      audio.sfx('uiClick');
      return;
    }
    if (!saveManager.isUnlocked(index)) {
      this.flashInfo('LOCKED — COMPLETE THE PREVIOUS SECTOR');
      audio.sfx('uiClick');
      this.cameras.main.shake(120, 0.004);
      return;
    }
    this.transitioning = true;
    this.nav?.dispose();
    this.cameras.main.fadeOut(260, 8, 11, 24);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('GameScene', { level: index });
    });
  }

  /** Only repaint the node whose selected/unlocked state changed. */
  refreshNode(index) {
    const node = this.nodes[index];
    if (!node) return;
    const { container, bg, number, lock, soon, stars, world } = node;
    const authored = this.isAuthored(index);
    const unlocked = saveManager.isUnlocked(index);
    const available = authored && unlocked;
    const record = saveManager.getLevelRecord(index);
    const isSelected = index === this.selected;
    const n = this.nodeSize;

    bg.clear();
    bg.fillStyle(0x0a1024, 0.92);
    bg.fillRoundedRect(-n / 2, -n / 2, n, n, n * 0.19);
    if (available) {
      bg.lineStyle(isSelected ? 2 : 1.4, world.color, isSelected ? 1 : 0.55);
      bg.fillStyle(world.color, isSelected ? 0.14 : record.completed ? 0.06 : 0.03);
      bg.fillRoundedRect(-n / 2, -n / 2, n, n, n * 0.19);
    } else {
      bg.lineStyle(1.2, 0x44506e, 0.55);
    }
    bg.strokeRoundedRect(-n / 2, -n / 2, n, n, n * 0.19);
    bg.fillStyle(available ? world.color : 0x44506e, available ? 0.85 : 0.35);
    bg.fillRect(-n * 0.355, -n / 2 + 1, n * 0.71, 2);

    number.setVisible(available);
    number.setColor(record.completed ? world.colorCss : '#EAF7FF');
    lock.setVisible(!available);
    soon.setVisible(authored === false);

    stars.forEach((star, i) => {
      const filled = authored && unlocked && record.stars > i;
      const alpha = filled ? 1 : 0.18;
      if (star.alpha !== alpha) star.setAlpha(alpha);
    });

    container.setScale(isSelected ? 1.1 : 1);
  }

  refreshInfo() {
    const record = saveManager.getLevelRecord(this.selected);
    const name = LEVEL_NAMES[this.selected] || 'UNKNOWN SECTOR';
    let text;
    let color;
    if (!this.isAuthored(this.selected)) {
      text = `${String(this.selected + 1).padStart(2, '0')}  ${name}  —  COMING SOON`;
      color = '#6f82a8';
    } else if (!saveManager.isUnlocked(this.selected)) {
      text = `${String(this.selected + 1).padStart(2, '0')}  ${name}  —  LOCKED`;
      color = '#6f82a8';
    } else {
      const starsText = record.completed ? `${record.stars} / 3 STARS` : 'NOT CLEARED';
      const best = record.bestTime !== null ? formatTime(record.bestTime) : '--:--';
      text = `${String(this.selected + 1).padStart(2, '0')}  ${name}  —  ${starsText}   BEST ${best}`;
      color = '#9fb3d9';
    }
    if (this.infoText.text !== text) this.infoText.setText(text);
    if (this.infoText.style.color !== color) this.infoText.setColor(color);
  }

  flashInfo(message) {
    this.infoText.setText(message);
    this.infoText.setColor('#FF416D');
    this.tweens.add({
      targets: this.infoText,
      alpha: { from: 0.35, to: 1 },
      duration: 140,
      yoyo: true,
      repeat: 2,
      onComplete: () => this.refreshInfo(),
    });
  }

  move(direction, axis = 'horizontal') {
    const step = axis === 'vertical' ? direction * 5 : direction;
    const previous = this.selected;
    this.selected = Phaser.Math.Wrap(this.selected + step, 0, 25);
    this.refreshNode(previous);
    this.refreshNode(this.selected);
    this.refreshInfo();
    audio.sfx('uiHover');
  }

  goBack() {
    if (this.transitioning) return;
    this.transitioning = true;
    this.nav?.dispose();
    this.cameras.main.fadeOut(240, 8, 11, 24);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start('MenuScene'));
  }

  update(time, delta) {
    input.update();
    this.bg.update(time, delta);
    if (!this.transitioning) this.nav.update(delta);
    input.endFrame();
  }
}
