/**
 * Responsive DOM touch controls.
 * Touch is only enabled on touch-capable hardware (or when forced in the
 * settings), and only shown during gameplay. Multitouch is supported by
 * tracking each pointer per button.
 */

export class TouchControls {
  constructor(input) {
    this.input = input;
    this.root = document.getElementById('touch-controls');
    this.buttons = [];
    this.enabled = this.isTouchDevice();
    this.visible = false;
    this.mode = 'auto';
    this.bind();
  }

  isTouchDevice() {
    return (
      (navigator.maxTouchPoints && navigator.maxTouchPoints > 0) ||
      'ontouchstart' in window ||
      window.matchMedia?.('(pointer: coarse)').matches
    );
  }

  bind() {
    if (!this.root) return;
    this.root.querySelectorAll('[data-action]').forEach((button) => {
      const action = button.dataset.action;
      const press = (event) => {
        event.preventDefault();
        if (!this.enabled) return;
        button.classList.add('is-pressed');
        this.input.virtualDown(action);
      };
      const release = (event) => {
        event.preventDefault();
        button.classList.remove('is-pressed');
        this.input.virtualUp(action);
      };
      button.addEventListener('pointerdown', press);
      button.addEventListener('pointerup', release);
      button.addEventListener('pointercancel', release);
      button.addEventListener('pointerleave', release);
      button.addEventListener('contextmenu', (event) => event.preventDefault());
      this.buttons.push({ button, action, press, release });
    });
  }

  setMode(mode) {
    this.mode = mode;
    this.enabled = mode === 'on' ? true : mode === 'off' ? false : this.isTouchDevice();
    if (!this.enabled) this.hide();
  }

  get shouldShow() {
    return this.enabled;
  }

  show() {
    if (!this.root || !this.enabled) return;
    this.root.classList.remove('is-hidden');
    this.root.setAttribute('aria-hidden', 'false');
    this.visible = true;
  }

  hide() {
    if (!this.root) return;
    this.root.classList.add('is-hidden');
    this.root.setAttribute('aria-hidden', 'true');
    this.visible = false;
    this.releaseAll();
  }

  releaseAll() {
    this.buttons.forEach(({ button, action }) => {
      button.classList.remove('is-pressed');
      this.input.virtualUp(action);
    });
  }

  destroy() {
    this.hide();
    this.buttons.forEach(({ button, press, release }) => {
      button.removeEventListener('pointerdown', press);
      button.removeEventListener('pointerup', release);
      button.removeEventListener('pointercancel', release);
      button.removeEventListener('pointerleave', release);
    });
    this.buttons = [];
  }
}

export const createTouchControls = (input) => new TouchControls(input);
