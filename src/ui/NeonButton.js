import Phaser from 'phaser';
import { PALETTE, FONTS, WORLD_WIDTH, WORLD_HEIGHT } from '../config/gameConfig.js';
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

    // Track the pointer that began this button press. Touch browsers can send
    // pointerout when a finger shifts by only a few pixels, so hover changes
    // must never discard an active press.
    this.activePointer = null;
    this.activePointerId = null;
    this.activeNativePointerId = null;
    this.canvas = this.scene.sys.game.canvas;

    // Native Pointer Events are a fallback for mobile browsers that cancel or
    // retarget a gesture before Phaser's normal Game Object pointerup arrives.
    this._handleNativePointerUp = (event) => {
      if (
        this.activeNativePointerId === null ||
        event.pointerId !== this.activeNativePointerId
      ) {
        return;
      }

      const rect = this.canvas?.getBoundingClientRect();
      if (!rect?.width || !rect?.height) {
        this.clearPress();
        return;
      }

      const pointer = {
        id: this.activePointerId,
        worldX: ((event.clientX - rect.left) / rect.width) * WORLD_WIDTH,
        worldY: ((event.clientY - rect.top) / rect.height) * WORLD_HEIGHT,
      };
      this.finishPointer(pointer);
    };

    this._handleNativePointerCancel = (event) => {
      if (event.pointerId === this.activeNativePointerId) this.clearPress();
    };

    this._handleWindowBlur = () => {
      if (this.activePointer) this.clearPress();
    };

    this.canvas?.addEventListener('pointerup', this._handleNativePointerUp, true);
    this.canvas?.addEventListener('pointercancel', this._handleNativePointerCancel, true);
    window.addEventListener('blur', this._handleWindowBlur);

    this.on('pointerover', () => {
      if (!this.enabled) return;
      const wasHovered = this.hovered;
      this.hovered = true;
      if (!wasHovered) playHoverSound();
      this.refreshVisual();
    });

    this.on('pointerout', () => {
      this.hovered = false;
      // Keep the press alive until the matching pointer is released/cancelled.
      if (!this.pressed) this.resetScale();
      this.refreshVisual();
    });

    this.on('pointerdown', (pointer) => {
      if (!this.enabled || this.activePointerId !== null) return;
      this.activePointer = pointer;
      this.activePointerId = pointer.id ?? 0;
      this.activeNativePointerId = pointer.event?.pointerId ?? null;
      this.pressed = true;

      // Pointer capture keeps the browser delivering this finger's release to
      // the game canvas even when it drifts a little outside the button.
      const pointerId = this.activeNativePointerId;
      const canvas = this.canvas;
      if (pointerId !== null && canvas?.setPointerCapture) {
        try {
          canvas.setPointerCapture(pointerId);
        } catch (error) {
          // Capture is best-effort; Phaser's scene-level release listener below
          // still handles normal taps on browsers without pointer capture.
        }
      }

      this.refreshVisual();
      this.scene.tweens.killTweensOf(this);
      this.scene.tweens.add({
        targets: this,
        scale: 0.975,
        duration: 60,
        ease: 'Quad.easeOut',
      });
    });

    // A normal release over the Game Object is handled immediately. The
    // scene-level release listener also catches slight finger drift outside
    // the hit rectangle, using a small screen-space tolerance.
    this.on('pointerup', (pointer) => this.finishPointer(pointer, true));

    this._handleScenePointerUp = (pointer, currentlyOver = []) => {
      this.finishPointer(pointer, false, currentlyOver);
    };

    this._handleScenePointerUpOutside = (pointer) => {
      if (!this.matchesActivePointer(pointer)) return;
      this.clearPress();
    };

    this.scene.input.on('pointerup', this._handleScenePointerUp);
    this.scene.input.on('pointerupoutside', this._handleScenePointerUpOutside);

    this.redraw();
    this.applyTint();
  }

  matchesActivePointer(pointer) {
    if (!this.activePointer) return false;
    if (pointer?.id !== undefined && this.activePointerId !== null) {
      return pointer.id === this.activePointerId;
    }
    return pointer === this.activePointer;
  }

  clearPress() {
    this.activePointer = null;
    this.activePointerId = null;
    this.activeNativePointerId = null;
    this.pressed = false;
    this.resetScale();
    this.refreshVisual();
  }

  finishPointer(pointer, releasedOnButton = false, currentlyOver = []) {
    if (!this.matchesActivePointer(pointer)) return;

    let releasedInside = releasedOnButton || currentlyOver.includes(this);
    const x = pointer?.worldX;
    const y = pointer?.worldY;

    if (Number.isFinite(x) && Number.isFinite(y)) {
      const bounds = this.getBounds();
      const displayScaleX = Math.max(0.1, this.scene.scale?.displayScale?.x || 1);
      const displayScaleY = Math.max(0.1, this.scene.scale?.displayScale?.y || displayScaleX);
      // 22 CSS pixels of tolerance keeps a normal finger micro-drift from
      // cancelling the tap without making distant releases activate buttons.
      const toleranceX = Math.min(56, 22 / displayScaleX);
      const toleranceY = Math.min(56, 22 / displayScaleY);
      releasedInside ||= (
        x >= bounds.left - toleranceX &&
        x <= bounds.right + toleranceX &&
        y >= bounds.top - toleranceY &&
        y <= bounds.bottom + toleranceY
      );
    }

    this.clearPress();
    if (releasedInside && this.enabled) this.activate();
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
    this.canvas?.removeEventListener('pointerup', this._handleNativePointerUp, true);
    this.canvas?.removeEventListener('pointercancel', this._handleNativePointerCancel, true);
    window.removeEventListener('blur', this._handleWindowBlur);
    this.activePointer = null;
    this.activePointerId = null;
    this.activeNativePointerId = null;
    super.destroy(fromScene);
  }
}
