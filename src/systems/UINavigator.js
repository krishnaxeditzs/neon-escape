/**
 * Centralised UI navigation for keyboard and gamepad.
 *
 * Every menu registers its focusable elements (buttons or settings rows).
 * The navigator owns selection, visible focus, confirm/back handling and
 * held-direction repeat timing, so no screen has to re-implement it.
 *
 * Focusable contract:
 *   setFocused(boolean)
 *   activate()            optional: A / Enter
 *   adjust(direction)     optional: left / right (sliders, toggles)
 *   enabled               optional: false skips the element
 *
 * Modal dialogs push a focus *scope*: only the top scope receives input, and
 * closing it restores focus to the screen underneath.
 */

import { input } from './InputManager.js';
import { audio } from './AudioManager.js';

const INITIAL_DELAY = 320;
const REPEAT_DELAY = 105;
const MOVE_SOUND_GAP = 55;

/** Held-direction repeat with an initial delay, independent per axis. */
export class AxisRepeat {
  constructor(initial = INITIAL_DELAY, repeat = REPEAT_DELAY) {
    this.initial = initial;
    this.repeat = repeat;
    this.dir = 0;
    this.elapsed = 0;
  }

  update({ negative, positive, negativeEdge, positiveEdge, dt }) {
    let dir = 0;
    if (positiveEdge && !negativeEdge) dir = 1;
    else if (negativeEdge && !positiveEdge) dir = -1;

    if (dir !== 0) {
      this.dir = dir;
      this.elapsed = -this.initial;
      return dir;
    }

    const active = positive && !negative ? 1 : negative && !positive ? -1 : 0;
    if (active === 0) {
      this.dir = 0;
      this.elapsed = 0;
      return 0;
    }
    if (active !== this.dir) {
      this.dir = active;
      this.elapsed = -this.initial;
      return 0;
    }
    this.elapsed += dt;
    if (this.elapsed >= 0) {
      this.elapsed -= this.repeat;
      return active;
    }
    return 0;
  }

  reset() {
    this.dir = 0;
    this.elapsed = 0;
  }
}

const wrap = (value, length) => ((value % length) + length) % length;

export default class UINavigator {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.mode = options.onDirection ? 'custom' : 'list';
    this.axis = options.axis ?? 'vertical';
    this.onDirection = options.onDirection ?? null;
    this.onConfirm = options.onConfirm ?? null;
    this.onBack = options.onBack ?? null;
    this.onChange = options.onChange ?? null;
    this.ignoreMs = options.ignoreMs ?? 0;
    this.disposed = false;
    this.verticalRepeat = new AxisRepeat();
    this.horizontalRepeat = new AxisRepeat();
    this.lastMoveSound = 0;
    this.stack = [
      {
        items: options.items ?? [],
        selected: options.selected ?? 0,
        axis: this.axis,
        horizontalAdjust: options.horizontalAdjust === true,
        onCancel: null,
      },
    ];
    this.applyFocus();
  }

  get scope() {
    return this.stack[this.stack.length - 1];
  }

  get items() {
    return this.scope.items;
  }

  get selected() {
    return this.scope.selected;
  }

  /** Pointer hover keeps keyboard/gamepad focus in sync. */
  focusIndex(index) {
    const scope = this.scope;
    if (!scope || index < 0 || index >= scope.items.length) return;
    if (scope.items[index]?.enabled === false) return;
    if (scope.selected === index) return;
    scope.selected = index;
    this.applyFocus();
  }

  setItems(items, selected = 0) {
    this.stack[0].items = items;
    this.stack[0].selected = selected;
    this.applyFocus();
  }

  pushScope({ items, selected = 0, axis = 'vertical', horizontalAdjust = false, onCancel = null }) {
    this.stack.push({ items, selected, axis, horizontalAdjust, onCancel });
    this.applyFocus();
  }

  popScope({ cancel = false } = {}) {
    if (this.stack.length <= 1) return;
    const closed = this.stack.pop();
    this.applyFocus();
    if (cancel && closed.onCancel) closed.onCancel();
  }

  update(dtMs) {
    if (this.disposed) return;
    const dt = Math.min(dtMs, 60);
    if (this.ignoreMs > 0) {
      this.ignoreMs = Math.max(0, this.ignoreMs - dt);
      input.consume('up');
      input.consume('down');
      input.consume('left');
      input.consume('right');
      input.consume('confirm');
      input.consume('back');
      return;
    }

    if (input.consume('back')) {
      this.back();
      return;
    }

    const vertical = this.verticalRepeat.update({
      negative: input.isDown('up'),
      positive: input.isDown('down'),
      negativeEdge: input.consume('up'),
      positiveEdge: input.consume('down'),
      dt,
    });
    const horizontal = this.horizontalRepeat.update({
      negative: input.isDown('left'),
      positive: input.isDown('right'),
      negativeEdge: input.consume('left'),
      positiveEdge: input.consume('right'),
      dt,
    });

    if (this.mode === 'custom') {
      if (vertical) this.onDirection(vertical, 'vertical');
      if (horizontal) this.onDirection(horizontal, 'horizontal');
      if (input.consume('confirm')) this.confirm();
      return;
    }

    const scope = this.scope;
    const adjustable =
      scope.horizontalAdjust && typeof scope.items[scope.selected]?.adjust === 'function';

    if (adjustable) {
      if (vertical) this.move(vertical);
      if (horizontal) this.adjust(horizontal);
    } else {
      const movement =
        scope.axis === 'horizontal' ? horizontal || vertical : vertical || horizontal;
      if (movement) this.move(movement);
    }

    if (input.consume('confirm')) this.confirm();
  }

  move(direction) {
    const scope = this.scope;
    const items = scope.items;
    if (!items.length) return;
    for (let step = 0; step < items.length; step += 1) {
      // Advance from the original selection by each step. Previously this
      // recalculated the same disabled item on every loop and could leave
      // keyboard/gamepad navigation stuck.
      const next = wrap(scope.selected + direction * (step + 1), items.length);
      const item = items[next];
      if (!item || item.enabled === false) continue;
      scope.selected = next;
      this.applyFocus();
      this.playMoveSound();
      return;
    }
  }

  adjust(direction) {
    const item = this.scope.items[this.scope.selected];
    if (!item || item.enabled === false) return;
    item.adjust(direction);
    this.playMoveSound();
  }

  confirm() {
    const item = this.scope.items[this.scope.selected];
    if (item && item.enabled !== false) {
      item.activate?.();
      return;
    }
    this.onConfirm?.();
  }

  back() {
    if (this.stack.length > 1) {
      this.popScope({ cancel: true });
      return;
    }
    this.onBack?.();
  }

  applyFocus() {
    const activeScope = this.scope;
    this.stack.forEach((scope) => {
      const isActive = scope === activeScope;
      scope.items.forEach((item, index) => {
        item?.setFocused?.(isActive && index === scope.selected);
      });
    });
    this.onChange?.(activeScope.selected);
  }

  playMoveSound() {
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    if (now - this.lastMoveSound < MOVE_SOUND_GAP) return;
    this.lastMoveSound = now;
    audio.sfx('uiHover');
  }

  dispose() {
    this.disposed = true;
    this.stack = [];
  }
}
