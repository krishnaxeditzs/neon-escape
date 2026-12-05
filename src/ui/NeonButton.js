import Phaser from 'phaser';
import { PALETTE, FONTS } from '../config/gameConfig.js';
import { audio } from '../systems/AudioManager.js';

/**
 * Neon menu button with hover, press, focus (keyboard/gamepad) and disabled
 * states. All screens use this so behaviour stays consistent.
 *
 * Performance notes: hover/focus only repaint the vector background once per
 * state change (never per frame), the label glow is baked once at creation and
 * state tinting uses `setTint` instead of re-rasterising the text canvas.
 */

let lastHoverSoundAt = 0;

const playHoverSound = () => {
  const now = performance.now();
  if (now - lastHoverSoundAt < 50) return;
  lastHoverSoundAt = now;
  audio.sfx('uiHover');
};

export default class NeonButton extends Phaser.GameObjects.Container {
  constructor(scene, x, y, label, options = {}) {
    super(scene, x, y);
    this.buttonW = options.width ?? 300;
    this.buttonH = options.height ?? 56;
    this.accent = options.accent ?? PALETTE.cyan;
    this.enabled = options.enabled !== false;
    this.primary = options.primary === true;
    this.clickHandler = options.onClick ?? null;
    this.focused = false;
    this.hovered = false;
    this.pressed = false;
    this.fontSize = options.fontSize ?? 20;
    this._active = null;
    this._tint = null;

    this.bg = scene.add.graphics();
    this.labelText = scene.add
      .text(0, options.subLabel ? -9 : 0, label, {
        fontFamily: FONTS.display,
        fontSize: `${this.fontSize}px`,
        color: '#EAF7FF',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    // Baked once: canvas shadow blur is expensive, so it never runs on hover.
    this.labelText.setShadow(0, 0, '#39E8FF', 10, true, true);
    this.childrenList = [this.bg, this.labelText];

    if (options.subLabel) {
      this.subText = scene.add
        .text(0, 14, options.subLabel, {
          fontFamily: FONTS.mono,
          fontSize: '11px',
          color: '#9fb3d9',
        })
        .setOrigin(0.5);
      this.childrenList.push(this.subText);
    }
    this.add(this.childrenList);

    scene.add.existing(this);
    this.setSize(this.buttonW, this.buttonH);
    this.setInteractive(
      new Phaser.Geom.Rectangle(-this.buttonW / 2, -this.buttonH / 2, this.buttonW, this.buttonH),
      Phaser.Geom.Rectangle.Contains
    );
    this.input.cursor = 'pointer';

    // Keep the exact pointer that started this press. On touch screens Phaser
    // may emit pointerout while a finger is still down (a tiny finger drift is
    // enough). pointerout must NOT cancel the press; the Scene-level pointerup
    // event tells us where that same pointer was finally released.
    this.activePointer = null;

    this.on('pointerover', () => {
      if (!this.enabled) return;
      const wasHovered = this.hovered;
      this.hovered = true;
      if (!wasHovered) playHoverSound();
      this.refreshVisual();
    });

    this.on('pointerout', () => {
      if (!this.hovered && !this.pressed) return;
      this.hovered = false;
      // Do not clear pressed here. Touch pointers can briefly leave the hit
      // area while the finger is moving toward the release point.
      if (!this.pressed) this.resetScale();
      this.refreshVisual();
    });

    this.on('pointerdown', (pointer) => {
      if (!this.enabled || this.activePointer) return;
      this.activePointer = pointer;
      this.pressed = true;
      this.refreshVisual();
      this.scene.tweens.killTweensOf(this);
      this.scene.tweens.add({
        targets: this,
        scale: 0.975,
        duration: 60,
        ease: 'Quad.easeOut',
      });
    });

    this._handleScenePointerUp = (pointer, currentlyOver = []) => {
      if (pointer !== this.activePointer) return;

      const releasedInside = currentlyOver.includes(this);
      this.activePointer = null;
      this.pressed = false;
      this.resetScale();
      this.refreshVisual();

      if (releasedInside && this.enabled) this.activate();
    };

    this._handleScenePointerUpOutside = (pointer) => {
      if (pointer !== this.activePointer) return;
      this.activePointer = null;
      this.pressed = false;
      this.resetScale();
      this.refreshVisual();
    };

    // POINTER_UP is emitted by Phaser for releases anywhere in the Scene and
    // includes the objects under the release point. This is more reliable for
    // touch than depending on a Game Object pointerup after pointerout.
    this.scene.input.on('pointerup', this._handleScenePointerUp);
    this.scene.input.on('pointerupoutside', this._handleScenePointerUpOutside);

    this.redraw();
    this.applyTint();
  }

  resetScale() {
    this.scene.tweens.killTweensOf(this);
    this.setScale(1);
  }

  refreshVisual() {
    const active = (this.hovered || this.focused) && this.enabled;
    if (this._active !== active || this._redrawPending) {
      this._redrawPending = false;
      this._active = active;
      this.redraw();
    }
    this.applyTint();
  }

  applyTint() {
    const active = (this.hovered || this.focused) && this.enabled;
    const tint = !this.enabled ? 0x6b7899 : active ? 0xffffff : 0xdce9ff;
    if (this._tint === tint) return;
    this._tint = tint;
    this.labelText.setTint(tint);
    this.subText?.setTint(tint);
  }

  redraw() {
    const g = this.bg;
    const active = (this.hovered || this.focused) && this.enabled;
    const accent = this.enabled ? this.accent : 0x44506e;
    g.clear();

    if (active) {
      g.fillStyle(this.accent, 0.12);
      g.fillRoundedRect(-this.buttonW / 2 - 6, -this.buttonH / 2 - 6, this.buttonW + 12, this.buttonH + 12, 14);
    }

    g.fillStyle(0x0b1124, this.enabled ? 0.92 : 0.65);
    g.fillRoundedRect(-this.buttonW / 2, -this.buttonH / 2, this.buttonW, this.buttonH, 9);

    if (this.primary && this.enabled) {
      g.fillStyle(this.accent, 0.16);
      g.fillRoundedRect(-this.buttonW / 2, -this.buttonH / 2, this.buttonW, this.buttonH, 9);
    }

    g.lineStyle(active ? 2 : 1.4, accent, active ? 1 : this.enabled ? 0.55 : 0.35);
    g.strokeRoundedRect(-this.buttonW / 2, -this.buttonH / 2, this.buttonW, this.buttonH, 9);

    g.fillStyle(accent, active ? 1 : 0.6);
    g.fillRect(-this.buttonW / 2 + 10, -this.buttonH / 2 + 12, 3, this.buttonH - 24);

    g.fillStyle(0xffffff, active ? 0.16 : 0.05);
    g.fillRect(-this.buttonW / 2 + 10, -this.buttonH / 2 + 2, this.buttonW - 20, 2);
  }

  setFocused(value) {
    if (this.focused === value) return;
    this.focused = value;
    this.refreshVisual();
  }

  setEnabled(value) {
    if (this.enabled === value) return;
    this.enabled = value;
    this._redrawPending = true;
    this.refreshVisual();
  }

  setAccent(color) {
    if (this.accent === color) return;
    this.accent = color;
    this._redrawPending = true;
    this.refreshVisual();
  }

  setLabel(text, subLabel) {
    if (this.labelText.text !== text) this.labelText.setText(text);
    if (this.subText && subLabel !== undefined && this.subText.text !== subLabel) {
      this.subText.setText(subLabel);
    }
  }

  activate() {
    if (!this.enabled) return;
    // A real click/tap/key press is a genuine gesture: unlock audio here.
    audio.unlock();
    audio.sfx('uiClick');
    if (this.clickHandler) this.clickHandler();
    this.emit('activated');
  }

  destroy(fromScene) {
    // Scene-level pointer listeners must be removed with the button, otherwise
    // destroyed menus would retain stale handlers after scene transitions.
    if (this.scene?.input) {
      this.scene.input.off('pointerup', this._handleScenePointerUp);
      this.scene.input.off('pointerupoutside', this._handleScenePointerUpOutside);
    }
    this.activePointer = null;
    super.destroy(fromScene);
  }
}
