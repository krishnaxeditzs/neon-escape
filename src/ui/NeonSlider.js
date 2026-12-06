import Phaser from 'phaser';
import { FONTS, PALETTE } from '../config/gameConfig.js';
import { audio } from '../systems/AudioManager.js';

/**
 * Draggable neon slider.
 *
 * Used by the main menu audio panel and by the settings rows, so it has to
 * behave the same under a mouse, a finger, the keyboard and a gamepad:
 * - dragging owns exactly one pointer id, so a second finger can never fight
 *   the knob for control;
 * - the drag ends on pointerup, pointercancel, window blur or tab hide, so the
 *   knob can never stay "stuck" to a pointer that went away;
 * - keyboard/gamepad `adjust(direction)` steps by `step` and `activate()`
 *   advances (wrapping from max back to min);
 * - values are quantised, so `onChange` only fires when the value really moved.
 *
 * The component can draw an inline label/value (stacked above the track for a
 * narrow column, or beside it), or run "bare" when the host already draws the
 * label, the value and fine-adjust buttons (the settings rows).
 */
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export default class NeonSlider extends Phaser.GameObjects.Container {
  constructor(scene, x, y, options = {}) {
    super(scene, x, y);

    this.sliderW = options.width ?? 300;
    this.hitHeight = options.hitHeight ?? 44;
    this.min = options.min ?? 0;
    this.max = options.max ?? 1;
    this.step = options.step ?? 0.1;
    this.quantize = options.quantize ?? 0.01;
    this.accent = options.accent ?? PALETTE.cyan;
    this.label = options.label ?? '';
    this.stacked = options.stacked === true;
    this.showValue = options.showValue ?? Boolean(this.label);
    this.labelWidth = options.labelWidth ?? 112;
    this.valueWidth = options.valueWidth ?? 58;
    this.fontSize = options.fontSize ?? 12;
    this.format = options.format ?? ((value) => `${Math.round(value * 100)}%`);
    this.onChange = options.onChange ?? null;
    this.enabled = options.enabled !== false;

    this.focused = false;
    this.hovered = false;
    this.dragging = false;
    this.dragPointerId = null;

    this.value = clamp(options.value ?? this.min, this.min, this.max);
    this.normal = this.toNormal(this.value);

    this.graphics = scene.add.graphics();
    this.add(this.graphics);

    if (this.label) {
      this.labelText = scene.add
        .text(0, 0, this.label, {
          fontFamily: FONTS.mono,
          fontSize: `${this.fontSize}px`,
          color: '#8EA3C9',
        })
        .setOrigin(0, 0.5);
      this.add(this.labelText);
    }
    if (this.showValue) {
      this.valueText = scene.add
        .text(0, 0, this.format(this.value), {
          fontFamily: FONTS.mono,
          fontSize: `${this.fontSize}px`,
          color: '#39E8FF',
        })
        .setOrigin(1, 0.5);
      this.add(this.valueText);
    }

    scene.add.existing(this);
    this.setSize(this.sliderW, this.hitHeight);
    this.inputHitArea = new Phaser.Geom.Rectangle(0, 0, 1, 1);
    this.setInteractive(this.inputHitArea, Phaser.Geom.Rectangle.Contains);
    this.input.cursor = 'ew-resize';
    this.layoutParts();

    this.on('pointerover', () => {
      if (!this.enabled || this.hovered) return;
      this.hovered = true;
      this.redraw();
    });
    this.on('pointerout', () => {
      if (!this.hovered) return;
      // A drag keeps its highlight even when the finger leaves the track.
      this.hovered = false;
      this.redraw();
    });
    this.on('pointerdown', (pointer) => this.beginDrag(pointer));

    this.moveHandler = (pointer) => this.handleMove(pointer);
    this.upHandler = (pointer) => this.endDrag(pointer);
    this.cancelHandler = () => this.endDrag(null);
    scene.input.on('pointermove', this.moveHandler);
    scene.input.on('pointerup', this.upHandler);
    scene.input.on('pointerupoutside', this.upHandler);
    window.addEventListener('blur', this.cancelHandler);
    this.once(Phaser.GameObjects.Events.DESTROY, () => this.cleanupListeners());

    this.redraw();
  }

  // ------------------------------------------------------------- geometry ---
  get knobRadius() {
    return Math.round(clamp(this.hitHeight * 0.3, 9, 26));
  }

  get trackInset() {
    return this.knobRadius + 2;
  }

  get trackLeft() {
    const inlineLabel = this.label && !this.stacked ? this.labelWidth + 10 : 0;
    return -this.sliderW / 2 + this.trackInset + inlineLabel;
  }

  get trackRight() {
    const inlineValue = this.showValue && !this.stacked ? this.valueWidth + 10 : 0;
    return this.sliderW / 2 - this.trackInset - inlineValue;
  }

  toNormal(value) {
    const span = this.max - this.min;
    if (!span) return 0;
    return clamp((value - this.min) / span, 0, 1);
  }

  layoutParts() {
    const top = Math.round(-this.hitHeight * 0.42);
    if (this.labelText) {
      if (this.stacked) this.labelText.setPosition(-this.sliderW / 2 + this.trackInset, top).setOrigin(0, 0.5);
      else this.labelText.setPosition(-this.sliderW / 2, 0).setOrigin(0, 0.5);
    }
    if (this.valueText) {
      if (this.stacked) this.valueText.setPosition(this.sliderW / 2 - this.trackInset, top).setOrigin(1, 0.5);
      else this.valueText.setPosition(this.sliderW / 2, 0).setOrigin(1, 0.5);
    }
    const left = this.trackLeft - this.knobRadius;
    const width = Math.max(1, this.trackRight - this.trackLeft + this.knobRadius * 2);
    this.inputHitArea.setTo(left, -this.hitHeight / 2, width, this.hitHeight);
    if (this.input) this.input.hitArea = this.inputHitArea;
    this.setSize(this.sliderW, this.hitHeight);
  }

  // -------------------------------------------------------------- drawing ---
  updateTexts() {
    if (this.valueText) {
      const text = this.format(this.value);
      if (this.valueText.text !== text) this.valueText.setText(text);
    }
  }

  redraw() {
    const g = this.graphics;
    if (!g) return;
    g.clear();

    const left = this.trackLeft;
    const right = this.trackRight;
    if (right <= left) return;

    const active = (this.hovered || this.focused || this.dragging) && this.enabled;
    const accent = this.enabled ? this.accent : 0x44506e;
    const trackH = Math.max(4, Math.round(this.knobRadius * 0.55));
    const knobX = left + (right - left) * this.normal;

    if (active) {
      g.fillStyle(accent, 0.09);
      g.fillRoundedRect(
        left - this.knobRadius,
        -this.hitHeight / 2 + 4,
        right - left + this.knobRadius * 2,
        this.hitHeight - 8,
        Math.min(14, this.hitHeight / 4)
      );
    }

    g.fillStyle(0x18223c, 0.95);
    g.fillRoundedRect(left, -trackH / 2, right - left, trackH, trackH / 2);
    g.lineStyle(1, 0x33456b, 0.9);
    g.strokeRoundedRect(left, -trackH / 2, right - left, trackH, trackH / 2);

    if (knobX > left) {
      g.fillStyle(accent, active ? 1 : 0.82);
      g.fillRoundedRect(left, -trackH / 2, Math.max(trackH, knobX - left), trackH, trackH / 2);
    }

    g.fillStyle(accent, active ? 0.22 : 0.12);
    g.fillCircle(knobX, 0, this.knobRadius + 6);
    g.fillStyle(0x0a1327, 1);
    g.fillCircle(knobX, 0, this.knobRadius);
    g.lineStyle(2, accent, 1);
    g.strokeCircle(knobX, 0, this.knobRadius);
    g.fillStyle(accent, 1);
    g.fillCircle(knobX, 0, Math.max(2, Math.round(this.knobRadius * 0.32)));
  }

  // ---------------------------------------------------------- interaction ---
  pointerToNormal(pointer) {
    const matrix = this.getWorldTransformMatrix();
    const local = matrix.applyInverse(pointer.worldX, pointer.worldY);
    const span = this.trackRight - this.trackLeft;
    if (!span) return null;
    return (local.x - this.trackLeft) / span;
  }

  beginDrag(pointer) {
    if (!this.enabled) return;
    if (pointer?.rightButtonDown?.()) return;
    this.dragging = true;
    this.dragPointerId = pointer?.id ?? 0;
    // Settings uses a scene-level drag-to-scroll; it must stand down while a
    // slider owns the pointer.
    this.scene.uiSliderDragging = this.dragPointerId;
    const normal = this.pointerToNormal(pointer);
    if (normal !== null) this.applyNormal(normal);
    this.redraw();
  }

  handleMove(pointer) {
    if (!this.dragging || !pointer) return;
    if (pointer.id !== this.dragPointerId) return;
    if (!pointer.isDown) {
      this.endDrag(pointer);
      return;
    }
    const normal = this.pointerToNormal(pointer);
    if (normal !== null) this.applyNormal(normal);
  }

  endDrag(pointer) {
    if (!this.dragging) return;
    if (pointer && this.dragPointerId !== null && pointer.id !== this.dragPointerId) return;
    this.dragging = false;
    this.dragPointerId = null;
    if (this.scene) this.scene.uiSliderDragging = null;
    this.redraw();
  }

  applyNormal(normal, { emit = true } = {}) {
    const span = this.max - this.min;
    const raw = this.min + clamp(normal, 0, 1) * span;
    const quantised = this.quantize ? Math.round(raw / this.quantize) * this.quantize : raw;
    const value = Number(clamp(quantised, this.min, this.max).toFixed(4));
    if (value === this.value) return;
    this.value = value;
    this.normal = this.toNormal(value);
    this.updateTexts();
    this.redraw();
    if (emit) this.onChange?.(value);
  }

  /** Step for keyboard / gamepad left-right. */
  adjust(direction) {
    if (!this.enabled || !direction) return;
    const value = Number(
      clamp(this.value + direction * this.step, this.min, this.max).toFixed(4)
    );
    if (value === this.value) return;
    audio.sfx('uiHover');
    this.value = value;
    this.normal = this.toNormal(value);
    this.updateTexts();
    this.redraw();
    this.onChange?.(value);
  }

  /** Confirm on a slider nudges it forward, wrapping at the top. */
  activate() {
    if (!this.enabled) return;
    audio.sfx('uiClick');
    const next = this.value + this.step;
    const value = next > this.max + 1e-6 ? this.min : Number(next.toFixed(4));
    this.value = value;
    this.normal = this.toNormal(value);
    this.updateTexts();
    this.redraw();
    this.onChange?.(value);
  }

  // --------------------------------------------------------------- setters ---
  /** External sync (settings refresh). Never re-fires onChange. */
  setValue(value, { silent = true } = {}) {
    const next = Number(clamp(value, this.min, this.max).toFixed(4));
    if (next === this.value) {
      this.normal = this.toNormal(next);
      return this;
    }
    this.value = next;
    this.normal = this.toNormal(next);
    this.updateTexts();
    this.redraw();
    if (!silent) this.onChange?.(next);
    return this;
  }

  setFocused(value) {
    if (this.focused === value) return this;
    this.focused = value;
    this.redraw();
    return this;
  }

  setEnabled(value) {
    if (this.enabled === value) return this;
    this.enabled = value;
    if (!value) this.endDrag(null);
    this.redraw();
    return this;
  }

  setAccent(color) {
    if (this.accent === color) return this;
    this.accent = color;
    this.redraw();
    return this;
  }

  setLabel(text) {
    this.label = text;
    if (this.labelText) this.labelText.setText(text);
    return this;
  }

  setWidth(width) {
    this.sliderW = width;
    this.layoutParts();
    this.redraw();
    return this;
  }

  setHeight(height) {
    this.hitHeight = height;
    this.layoutParts();
    this.redraw();
    return this;
  }

  setFontSize(size) {
    this.fontSize = size;
    this.labelText?.setFontSize(`${size}px`);
    this.valueText?.setFontSize(`${size}px`);
    return this;
  }

  setFormat(format) {
    this.format = format;
    this.updateTexts();
    return this;
  }

  // ------------------------------------------------------------- lifecycle ---
  cleanupListeners() {
    // Never leave the settings list believing a destroyed slider still owns
    // the pointer: that would disable drag-to-scroll forever.
    if (this.scene && this.scene.uiSliderDragging === this.dragPointerId) {
      this.scene.uiSliderDragging = null;
    }
    this.dragging = false;
    this.scene?.input?.off('pointermove', this.moveHandler);
    this.scene?.input?.off('pointerup', this.upHandler);
    this.scene?.input?.off('pointerupoutside', this.upHandler);
    window.removeEventListener('blur', this.cancelHandler);
  }

  destroy(fromScene) {
    this.cleanupListeners();
    super.destroy(fromScene);
  }
}
