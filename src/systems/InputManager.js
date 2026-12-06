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
    this.gamepadFrame = 0;
    this.gamepadPolling = false;
    this.gamepadRaf = 0;
    this.lastGamepadSnapshot = [];
    this.pollBoundGamepads = () => {
      this.gamepadRaf = 0;
      if (!this.gamepadPolling) return;
      if (typeof document === 'undefined' || !document.hidden) this.pollGamepad();
      this.gamepadRaf = requestAnimationFrame(this.pollBoundGamepads);
    };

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

    // Start a single global polling loop. Controller input must keep working
    // through Phaser scene changes, overlays and pause/resume transitions.
    this.startGamepadPolling();
    this.pollGamepad();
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
    this.stopGamepadPolling();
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

  startGamepadPolling() {
    if (this.gamepadPolling || typeof requestAnimationFrame !== 'function') return;
    this.gamepadPolling = true;
    this.gamepadRaf = requestAnimationFrame(this.pollBoundGamepads);
  }

  stopGamepadPolling() {
    this.gamepadPolling = false;
    if (this.gamepadRaf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.gamepadRaf);
    }
    this.gamepadRaf = 0;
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
    const previous = this.pads.get(pad.index);
    this.pads.set(pad.index, {
      name,
      mapping: pad.mapping || 'generic',
      missingPolls: 0,
      lastActivityAt: previous?.lastActivityAt || 0,
    });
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

    const wasActive = this.activePadIndex === index;
    this.pads.delete(index);

    if (wasActive) {
      this.activePadIndex = this.pads.size ? this.pads.keys().next().value : null;
      this.clearPadState();
      this.recompute();
    }

    this.gamepadActive = this.pads.size > 0;
    this.gamepadName = this.controllerName;
    if (this.pads.size === 0) this.setDevice(this.lastNonPadDevice);
    else if (wasActive) this.setDevice('gamepad');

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

  /** True when a pad is being actively used, rather than merely connected. */
  padHasActivity(pad) {
    const axisActive = (pad.axes || []).some((value) =>
      Number.isFinite(value) && Math.abs(value) > DEADZONE
    );
    const buttonActive = (pad.buttons || []).some((item) =>
      Boolean(item?.pressed) || Number(item?.value || 0) > 0.35
    );
    return axisActive || buttonActive;
  }

  /** Hot-plug polling. Runs independently of scene updates. */
  pollGamepad() {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return;

    let snapshot;
    try {
      snapshot = Array.from(navigator.getGamepads() || []);
    } catch (error) {
      return;
    }

    this.lastGamepadSnapshot = snapshot;
    const connected = snapshot.filter((pad) => pad && pad.connected);
    const seen = new Set();

    for (const pad of connected) {
      seen.add(pad.index);
      if (!this.pads.has(pad.index)) this.registerPad(pad, true);

      const record = this.pads.get(pad.index);
      if (record) {
        record.missingPolls = 0;
        record.mapping = pad.mapping || record.mapping || 'generic';
      }
    }

    // Do not switch active pads based on a random, unselected controller's
    // stick drift. Switch only when a button is pressed or a stick is moved
    // decisively beyond the navigation deadzone.
    const activeCandidate = connected
      .filter((pad) => this.padHasActivity(pad))
      .sort((a, b) => {
        const aTime = this.pads.get(a.index)?.lastActivityAt || 0;
        const bTime = this.pads.get(b.index)?.lastActivityAt || 0;
        return bTime - aTime;
      })[0];

    if (activeCandidate && activeCandidate.index !== this.activePadIndex) {
      this.activePadIndex = activeCandidate.index;
      this.clearPadState();
      this.recompute();
    }

    // Ignore one/two empty slots caused by short browser focus transitions.
    for (const [index, record] of [...this.pads.entries()]) {
      if (seen.has(index)) continue;
      record.missingPolls = (record.missingPolls || 0) + 1;
      if (record.missingPolls >= 3) this.removePad(index, true);
    }

    const active = connected.find((pad) => pad.index === this.activePadIndex) || null;
    this.gamepadActive = connected.length > 0;
    this.gamepadName = this.controllerName;

    if (!active) {
      if (Object.values(this.padState).some(Boolean) || this.stickAxis !== 0) {
        this.clearPadState();
        this.recompute();
      }
      return;
    }

    this.readPad(active);
  }

  /** Remap raw stick travel past the deadzone onto 0..1 so tilt stays smooth. */
  static normalizeAxis(value) {
    const magnitude = Math.abs(value);
    if (!Number.isFinite(magnitude) || magnitude <= DEADZONE) return 0;
    const scaled = (magnitude - DEADZONE) / (1 - DEADZONE);
    return Math.sign(value) * Math.min(1, scaled);
  }

  readPad(pad) {
    const axes = pad.axes || [];
    const axisX = Number(axes[0]) || 0;
    const axisY = Number(axes[1]) || 0;
    // DirectInput/generic pads (e.g. many USB controllers) report the D-pad as
    // a 4-way hat on axis 9/10 instead of buttons 12-15.
    const isStandard = pad.mapping === 'standard';
    const hatX = isStandard ? 0 : Number(axes[9]) || 0;
    const hatY = isStandard ? 0 : Number(axes[10]) || 0;
    const button = (index) => {
      const item = pad.buttons?.[index];
      return Boolean(item?.pressed) || Number(item?.value || 0) > 0.55;
    };

    // Standard mapping (the browser's normalized Xbox / PlayStation layout):
    // 0 south, 1 east, 2 west, 4/5 bumpers, 6/7 triggers,
    // 8 select, 9 start, 12-15 D-pad.
    const next = {
      left: axisX < -DEADZONE || hatX < -DEADZONE || button(14),
      right: axisX > DEADZONE || hatX > DEADZONE || button(15),
      jump: button(0),
      dash: button(2) || button(4) || button(5) || button(7),
      interact: button(1),
      pause: button(9),
      up: button(12) || hatY < -DEADZONE || axisY < -AXIS_TRIGGER,
      down: button(13) || hatY > DEADZONE || axisY > AXIS_TRIGGER,
      confirm: button(0),
      back: button(1) || button(8),
    };

    if (this.padHasActivity(pad)) {
      const record = this.pads.get(pad.index);
      if (record) record.lastActivityAt = performance.now();
      this.setDevice('gamepad');
    }

    this.stickAxis = InputManager.normalizeAxis(axisX);

    let changed = false;
    ACTIONS.forEach((action) => {
      const value = Boolean(next[action]);
      if (this.padState[action] !== value) changed = true;
      this.padState[action] = value;
    });
    if (changed) this.recompute();
  }

  /** Return raw browser Gamepad values for support/debugging. */
  getGamepadDiagnostics() {
    return this.lastGamepadSnapshot
      .filter((pad) => pad && pad.connected)
      .map((pad) => ({
        index: pad.index,
        id: pad.id,
        mapping: pad.mapping || 'generic',
        axes: Array.from(pad.axes || []).map((value) => Number(Number(value).toFixed(2))),
        buttons: Array.from(pad.buttons || []).map((item, index) => ({
          index,
          pressed: Boolean(item?.pressed),
          value: Number(Number(item?.value || 0).toFixed(2)),
        })).filter((item) => item.pressed || item.value > 0.05),
        active: pad.index === this.activePadIndex,
      }));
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
    // Gamepad polling is global (startGamepadPolling); scenes only rebuild the
    // merged state before consuming edge presses.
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
