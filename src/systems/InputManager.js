/**
 * Centralised input manager for keyboard, gamepad and touch.
 * Every device funnels into the same action set so gameplay code never
 * cares where a press came from.
 *
 * Edge presses are collected in `pressed` and cleared once per frame by the
 * active scene (consume/endFrame). Because keyboard, gamepad and touch all
 * share one merged state, a held input can never trigger a duplicate jump.
 *
 * Controllers are tracked by index so hot-plugging a second pad, losing one,
 * or reconnecting never leaves stale state behind. UI code can subscribe with
 * `on('controller:connected' | 'controller:disconnected' | 'devicechange')`.
 */

export const ACTIONS = ['left', 'right', 'jump', 'dash', 'interact', 'pause', 'up', 'down', 'confirm', 'back'];

const KEY_BINDINGS = {
  ArrowLeft: ['left'],
  KeyA: ['left'],
  ArrowRight: ['right'],
  KeyD: ['right'],
  ArrowUp: ['jump', 'up'],
  KeyW: ['jump', 'up'],
  Space: ['jump', 'confirm'],
  ArrowDown: ['down'],
  KeyS: ['down'],
  ShiftLeft: ['dash'],
  ShiftRight: ['dash'],
  KeyX: ['dash'],
  KeyE: ['interact'],
  Enter: ['confirm', 'interact'],
  Escape: ['pause', 'back'],
  KeyP: ['pause'],
  Backspace: ['back'],
};

const GAME_KEYS = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

const DEADZONE = 0.24;
const AXIS_TRIGGER = 0.6;

/** Trim vendor/product noise from Gamepad.id so notices stay readable. */
export function formatControllerName(id) {
  if (!id) return 'CONTROLLER';
  const base = String(id).split('(')[0].trim();
  const name = (base || String(id)).replace(/\s+/g, ' ').trim();
  return name || 'CONTROLLER';
}

class InputManager {
  constructor() {
    this.state = {};
    this.pressed = new Set();
    this.keysDown = new Set();
    this.virtual = {};
    this.padState = {};
    this.pads = new Map();
    this.activePadIndex = null;
    this.gamepadActive = false;
    this.gamepadName = '';
    this.lastDevice = 'keyboard';
    this.lastNonPadDevice = 'keyboard';
    this.sensitivity = 1;
    this.moveAxis = 0;
    this.stickAxis = 0;
    this.attached = false;
    this.handlers = new Map();

    ACTIONS.forEach((action) => {
      this.state[action] = false;
      this.virtual[action] = false;
      this.padState[action] = false;
    });

    this.onKeyDown = (event) => this.handleKeyDown(event);
    this.onKeyUp = (event) => this.handleKeyUp(event);
    this.onBlur = () => this.releaseAll();
    this.onFocus = () => this.pollGamepad();
    this.onGamepadConnected = (event) => this.registerPad(event.gamepad, true);
    this.onGamepadDisconnected = (event) => this.removePad(event.gamepad?.index, true);
  }

  // ------------------------------------------------------------- events ---
  on(event, handler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event).add(handler);
    return () => this.off(event, handler);
  }

  off(event, handler) {
    this.handlers.get(event)?.delete(handler);
  }

  emit(event, payload) {
    const listeners = this.handlers.get(event);
    if (!listeners) return;
    for (const listener of [...listeners]) {
      try {
        listener(payload);
      } catch (error) {
        console.warn('[InputManager] listener failed', error);
      }
    }
  }

  setDevice(device) {
    if (device !== 'gamepad') this.lastNonPadDevice = device;
    if (this.lastDevice === device) return;
    this.lastDevice = device;
    this.emit('devicechange', {
      device,
      prompt: this.prompt(),
      controller: this.controllerName,
    });
  }

  attach() {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('focus', this.onFocus);
    window.addEventListener('gamepadconnected', this.onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.onGamepadDisconnected);
  }

  detach() {
    if (!this.attached) return;
    this.attached = false;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('focus', this.onFocus);
    window.removeEventListener('gamepadconnected', this.onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.onGamepadDisconnected);
  }

  handleKeyDown(event) {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const actions = KEY_BINDINGS[event.code];
    if (!actions) return;
    if (GAME_KEYS.has(event.code)) event.preventDefault();
    this.keysDown.add(event.code);
    this.setDevice('keyboard');
    this.recompute();
  }

  handleKeyUp(event) {
    if (!KEY_BINDINGS[event.code]) return;
    this.keysDown.delete(event.code);
    this.recompute();
  }

  releaseAll() {
    this.keysDown.clear();
    // Discard unconsumed edge presses when the app loses focus. Otherwise a
    // press queued just before an Android app switch can fire on return.
    this.pressed.clear();
    ACTIONS.forEach((action) => {
      this.virtual[action] = false;
      this.padState[action] = false;
    });
    this.stickAxis = 0;
    this.recompute();
  }

  // ------------------------------------------------------------ gamepad ---
  get controllerCount() {
    return this.pads.size;
  }

  get controllerName() {
    if (!this.pads.size) return '';
    const pad = this.pads.get(this.activePadIndex) || this.pads.values().next().value;
    return pad?.name || '';
  }

  registerPad(pad, announce = false) {
    if (!pad) return;
    const name = formatControllerName(pad.id);
    const isNew = !this.pads.has(pad.index);
    this.pads.set(pad.index, { name });
    if (this.activePadIndex === null) this.activePadIndex = pad.index;
    this.gamepadActive = true;
    this.gamepadName = name;
    if (!isNew) return;
    this.setDevice('gamepad');
    if (announce) {
      this.emit('controller:connected', {
        index: pad.index,
        name,
        count: this.pads.size,
      });
    }
  }

  removePad(index, announce = false) {
    if (index === undefined || index === null) return;
    const info = this.pads.get(index);
    if (!info) return;
    this.pads.delete(index);
    if (this.activePadIndex === index) {
      this.activePadIndex = this.pads.size ? this.pads.keys().next().value : null;
    }
    ACTIONS.forEach((action) => {
      this.padState[action] = false;
    });
    this.stickAxis = 0;
    this.gamepadActive = this.pads.size > 0;
    this.gamepadName = this.controllerName;
    this.recompute();
    if (this.pads.size === 0) this.setDevice(this.lastNonPadDevice);
    else this.setDevice('gamepad');
    if (announce) {
      this.emit('controller:disconnected', {
        index,
        name: info.name,
        count: this.pads.size,
      });
    }
  }

  clearPadState() {
    ACTIONS.forEach((action) => {
      this.padState[action] = false;
    });
    this.stickAxis = 0;
  }

  /** Hot-plug polling: browsers only expose pads while connected. */
  pollGamepad() {
    if (!navigator.getGamepads) return;
    let snapshot;
    try {
      snapshot = navigator.getGamepads();
    } catch (error) {
      return;
    }
    const seen = new Set();
    let active = null;
    for (const pad of snapshot) {
      if (!pad || !pad.connected) continue;
      seen.add(pad.index);
      if (!this.pads.has(pad.index)) this.registerPad(pad, true);
      if (pad.index === this.activePadIndex) active = pad;
    }

    // Pads can vanish without firing an event (browser focus changes).
    for (const index of [...this.pads.keys()]) {
      if (!seen.has(index)) this.removePad(index, true);
    }

    if (!active && this.pads.size) {
      this.activePadIndex = this.pads.keys().next().value;
      active = Array.from(snapshot).find((pad) => pad && pad.connected && pad.index === this.activePadIndex) || null;
    }

    if (!active) {
      if (this.gamepadActive) {
        this.gamepadActive = false;
        this.clearPadState();
        this.recompute();
      }
      return;
    }

    this.gamepadActive = true;
    this.readPad(active);
  }

  readPad(pad) {
    const axisX = pad.axes[0] || 0;
    const axisY = pad.axes[1] || 0;
    const button = (i) => Boolean(pad.buttons[i] && pad.buttons[i].pressed);

    const next = {
      left: axisX < -DEADZONE || button(14),
      right: axisX > DEADZONE || button(15),
      jump: button(0),
      dash: button(2) || button(5) || button(7),
      interact: button(1),
      pause: button(9),
      up: button(12) || axisY < -AXIS_TRIGGER,
      down: button(13) || axisY > AXIS_TRIGGER,
      confirm: button(0),
      back: button(1),
    };

    if (
      next.left ||
      next.right ||
      next.jump ||
      next.dash ||
      next.up ||
      next.down ||
      next.confirm ||
      next.pause
    ) {
      this.setDevice('gamepad');
    }

    this.stickAxis = Math.abs(axisX) > DEADZONE ? Math.max(-1, Math.min(1, axisX)) : 0;

    let changed = false;
    ACTIONS.forEach((action) => {
      const value = Boolean(next[action]);
      if (this.padState[action] !== value) changed = true;
      this.padState[action] = value;
    });
    if (changed) this.recompute();
  }

  /** Combine keyboard + virtual touch + gamepad into one state. */
  recompute() {
    const next = {};
    ACTIONS.forEach((action) => {
      let keyActive = false;
      for (const code of this.keysDown) {
        const binds = KEY_BINDINGS[code];
        if (binds && binds.includes(action)) {
          keyActive = true;
          break;
        }
      }
      next[action] = keyActive || this.virtual[action] || this.padState[action];
    });

    ACTIONS.forEach((action) => {
      if (next[action] && !this.state[action]) this.pressed.add(action);
    });
    this.state = next;

    // Analog axis for smooth gamepad / touch movement.
    let axis = 0;
    if (next.left) axis -= 1;
    if (next.right) axis += 1;
    if (this.stickAxis) axis = this.stickAxis;
    this.moveAxis = axis;
  }

  /**
   * Called once per active scene frame, before gameplay logic.
   *
   * The merged state is rebuilt from the held keys/axes every frame, so
   * movement is continuous and never dependent on the browser's key-repeat
   * interval. Key events still update it immediately for edge presses and
   * instant key-up handling.
   */
  update() {
    this.pollGamepad();
    this.recompute();
  }

  isDown(action) {
    return Boolean(this.state[action]);
  }

  /** Consume an edge press so it can only be handled once. */
  consume(action) {
    if (this.pressed.has(action)) {
      this.pressed.delete(action);
      return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
  }

  virtualDown(action) {
    if (!ACTIONS.includes(action)) return;
    this.virtual[action] = true;
    this.setDevice('touch');
    this.recompute();
  }

  virtualUp(action) {
    if (!ACTIONS.includes(action)) return;
    this.virtual[action] = false;
    this.recompute();
  }

  setSensitivity(value) {
    this.sensitivity = Math.max(0.5, Math.min(2, Number(value) || 1));
  }

  /** Short label used by HUD prompts. */
  prompt() {
    if (this.lastDevice === 'gamepad') return 'GAMEPAD';
    if (this.lastDevice === 'touch') return 'TOUCH';
    return 'KEYBOARD';
  }
}

export const input = new InputManager();
