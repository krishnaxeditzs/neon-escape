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
    this.wasVisibleBeforeDisable = false;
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

    this.buttons = [...this.root.querySelectorAll('[data-action]')].map((button) => {
      const binding = {
        button,
        action: button.dataset.action,
        activePointerId: null,
        press: null,
      };

      binding.press = (event) => {
        if (!this.enabled || !this.visible || binding.activePointerId !== null) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;

        event.preventDefault();
        binding.activePointerId = event.pointerId ?? 0;
        button.classList.add('is-pressed');
        this.input.virtualDown(binding.action);
      };

      button.addEventListener('pointerdown', binding.press, { passive: false });
      button.addEventListener('contextmenu', this.preventContextMenu);
      return binding;
    });

    // Pointer-up is observed once at window level. This keeps held movement
    // alive during finger drift and still releases it if the pointer ends over
    // a different control or outside the original button.
    this.windowReleaseHandler = (event) => {
      this.buttons.forEach((binding) => this.releaseBinding(binding, event));
    };
    this.windowBlurHandler = () => this.releaseAll();
    this.visibilityHandler = () => {
      if (document.hidden) this.releaseAll();
    };

    window.addEventListener('pointerup', this.windowReleaseHandler);
    window.addEventListener('pointercancel', this.windowReleaseHandler);
    window.addEventListener('blur', this.windowBlurHandler);
    document.addEventListener('visibilitychange', this.visibilityHandler);
  }

  preventContextMenu(event) {
    event.preventDefault();
  }

  releaseBinding(binding, event) {
    if (binding.activePointerId === null) return;
    if (
      event?.pointerId !== undefined &&
      event.pointerId !== binding.activePointerId
    ) {
      return;
    }

    binding.activePointerId = null;
    binding.button.classList.remove('is-pressed');
    this.input.virtualUp(binding.action);
  }

  setMode(mode) {
    const wasVisible = this.visible;
    this.mode = mode;
    this.enabled = mode === 'on' ? true : mode === 'off' ? false : this.isTouchDevice();

    if (!this.enabled) {
      this.wasVisibleBeforeDisable = this.wasVisibleBeforeDisable || wasVisible;
      this.hide();
    } else if (wasVisible || this.wasVisibleBeforeDisable) {
      this.wasVisibleBeforeDisable = false;
      this.show();
    }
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
    this.buttons.forEach((binding) => {
      binding.activePointerId = null;
      binding.button.classList.remove('is-pressed');
      this.input.virtualUp(binding.action);
    });
  }

  destroy() {
    this.hide();
    this.buttons.forEach(({ button, press }) => {
      button.removeEventListener('pointerdown', press);
      button.removeEventListener('contextmenu', this.preventContextMenu);
    });
    window.removeEventListener('pointerup', this.windowReleaseHandler);
    window.removeEventListener('pointercancel', this.windowReleaseHandler);
    window.removeEventListener('blur', this.windowBlurHandler);
    document.removeEventListener('visibilitychange', this.visibilityHandler);
    this.buttons = [];
  }
}

export const createTouchControls = (input) => new TouchControls(input);
