import { FONTS } from '../config/gameConfig.js';
import NeonButton from './NeonButton.js';
import { audio } from '../systems/AudioManager.js';

/**
 * One settings row: label, value, optional +/- buttons and a visible
 * keyboard/gamepad focus state. Mouse clicks, gamepad A and D-pad left/right
 * all funnel into the same `onAdjust` callback.
 *
 * Geometry is supplied by the scene so the row scales with the viewport and
 * can live inside a scrollable container.
 */

export default class SettingsRow {
  constructor(scene, {
    y,
    label,
    kind = 'action',
    accent = 0x39e8ff,
    onAdjust,
    onHover,
    parent = null,
    layout = {},
    fontSize = 13,
    controlHeight = 34,
    buttonWidth = 190,
  }) {
    this.scene = scene;
    this.y = y;
    this.kind = kind;
    this.onAdjust = onAdjust;
    this.onHover = onHover;
    this.focused = false;
    this.enabled = true;
    this._value = '';
    this.objects = [];

    const left = layout.left ?? 300;
    const width = layout.width ?? 680;
    const right = left + width;
    const labelX = layout.labelX ?? left + 20;
    const plusX = layout.plusX ?? right - 40;
    const minusX = layout.minusX ?? plusX - 180;
    const valueX = layout.valueX ?? (plusX + minusX) / 2;
    const actionX = layout.actionX ?? right - 130;
    const hintX = layout.hintX ?? minusX - 62;
    const hintY = y;

    const attach = (object) => {
      if (parent) parent.add(object);
      this.objects.push(object);
      return object;
    };

    this.highlight = attach(scene.add.graphics());
    this.labelText = attach(
      scene.add
        .text(labelX, y, label, {
          fontFamily: FONTS.mono,
          fontSize: `${fontSize}px`,
          color: '#C6D6F2',
        })
        .setOrigin(0, 0.5)
    );
    this.separator = attach(
      scene.add.rectangle(left + 4, y + Math.round(controlHeight * 0.62), width - 8, 1, 0x2a3558, 0.5).setOrigin(0, 0.5)
    );

    const controlFont = Math.max(14, Math.round(controlHeight * 0.46));

    if (kind === 'slider') {
      this.minus = attach(
        new NeonButton(scene, minusX, y, '−', {
          width: controlHeight,
          height: controlHeight,
          fontSize: controlFont,
          onClick: () => this.adjust(-1),
        })
      );
      this.plus = attach(
        new NeonButton(scene, plusX, y, '+', {
          width: controlHeight,
          height: controlHeight,
          fontSize: controlFont,
          onClick: () => this.adjust(1),
        })
      );
      this.valueText = attach(
        scene.add
          .text(valueX, y, '', {
            fontFamily: FONTS.mono,
            fontSize: `${Math.round(fontSize * 1.08)}px`,
            color: '#39E8FF',
          })
          .setOrigin(0.5)
      );
      this.hintText = attach(
        scene.add
          .text(hintX, hintY, '◀ ▶', {
            fontFamily: FONTS.mono,
            fontSize: `${Math.max(10, Math.round(fontSize * 0.8))}px`,
            color: '#39E8FF',
          })
          .setOrigin(0.5)
          .setAlpha(0)
      );
      [this.minus, this.plus].forEach((button) => {
        button.on('pointerover', () => this.onHover?.());
      });
    } else {
      this.button = attach(
        new NeonButton(scene, actionX, y, '', {
          width: buttonWidth,
          height: controlHeight,
          fontSize: Math.max(12, Math.round(fontSize * 0.92)),
          accent,
          onClick: () => this.adjust(0),
        })
      );
      this.button.on('pointerover', () => this.onHover?.());
      this.valueText = null;
      this.hintText = attach(
        scene.add
          .text(labelX, y + Math.round(controlHeight * 0.62), '', {
            fontFamily: FONTS.mono,
            fontSize: `${Math.max(9, Math.round(fontSize * 0.72))}px`,
            color: '#6f82a8',
          })
          .setOrigin(0, 0.5)
          .setAlpha(0)
      );
    }

    this.drawHighlight(left, width, controlHeight);
  }

  drawHighlight(left = 300, width = 680, height = 34) {
    const g = this.highlight;
    g.clear();
    if (!this.focused) return;
    const h = height + 18;
    g.fillStyle(0x39e8ff, 0.07);
    g.fillRoundedRect(left, this.y - h / 2, width, h, 7);
    g.lineStyle(1.4, 0x39e8ff, 0.55);
    g.strokeRoundedRect(left, this.y - h / 2, width, h, 7);
    g.fillStyle(0x39e8ff, 0.9);
    g.fillRect(left + 2, this.y - h / 2 + 10, 3, h - 20);
  }

  setHighlightGeometry(left, width, height) {
    this.highlightGeometry = { left, width, height };
    this.drawHighlight(left, width, height);
  }

  setFocused(value) {
    if (this.focused === value) return;
    this.focused = value;
    const g = this.highlightGeometry;
    this.drawHighlight(g?.left, g?.width, g?.height);
    this.labelText.setColor(value ? '#EAF7FF' : '#C6D6F2');
    this.hintText?.setAlpha(value ? 1 : 0);
    this.button?.setFocused(false);
  }

  setValue(text, color) {
    if (this.button) {
      if (this._value !== text) {
        this._value = text;
        this.button.setLabel(text);
      }
      if (color !== undefined) this.button.setAccent(color);
      return;
    }
    if (this.valueText && this.valueText.text !== text) this.valueText.setText(text);
    if (this.valueText && color !== undefined) {
      const hex = `#${color.toString(16).padStart(6, '0')}`;
      if (this.valueText.style.color !== hex) this.valueText.setColor(hex);
    }
  }

  adjust(direction) {
    if (!this.enabled) return;
    if (direction !== 0 && this.kind !== 'slider') audio.sfx('uiHover');
    this.onAdjust?.(direction);
  }

  activate() {
    if (!this.enabled) return;
    audio.sfx('uiClick');
    this.onAdjust?.(this.kind === 'slider' ? 1 : 0);
  }

  destroy() {
    this.objects.forEach((object) => object?.destroy?.());
    this.objects = [];
  }
}
