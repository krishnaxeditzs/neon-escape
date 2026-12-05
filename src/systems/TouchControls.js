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
      const binding = {
        button,
        action: button.dataset.action,
        activePointerId: null,
        press: null,
        release: null,
      };

      binding.press = (event) => {
        event.preventDefault();
        if (!this.enabled || binding.activePointerId !== null) return;

        binding.activePointerId = event.pointerId ?? 0;
        try {
          button.setPointerCapture?.(binding.activePointerId);
        } catch (error) {
          // Pointer capture is optional; the window-level release listener
          // below is the fallback for browsers that do not support it.
        }

        button.classList.add('is-pressed');
        this.input.virtualDown(binding.action);
      };

      binding.release = (event) => {
        if (binding.activePointerId === null) return;
        if (
          event?.pointerId !== undefined &&
          event.pointerId !== binding.activePointerId
        ) {
          return;
        }

        binding.activePointerId = null;
        button.classList.remove('is-pressed');
        this.input.virtualUp(binding.action);
      };

      button.addEventListener('pointerdown', binding.press);
      button.addEventListener('pointerup', binding.release);
      button.addEventListener('pointercancel', binding.release);
      button.addEventListener('lostpointercapture', binding.release);
      button.addEventListener('contextmenu', (event) => event.preventDefault());
      this.buttons.push(binding);
    });

    // Releasing outside the button still clears the held action. Unlike the
    // old pointerleave handler, a slight finger drift no longer releases a
    // movement/jump/dash input mid-gesture.
    this.windowReleaseHandler = (event) => {
      this.buttons.forEach(({ release }) => release(event));
    };
    window.addEventListener('pointerup', this.windowReleaseHandler);
    window.addEventListener('pointercancel', this.windowReleaseHandler);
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
    this.buttons.forEach(({ button, action, activePointerId }) => {
      const pointerId = activePointerId;
      if (pointerId !== null) {
        try {
          if (button.hasPointerCapture?.(pointerId)) button.releasePointerCapture(pointerId);
        } catch (error) {
          // The control may already have lost capture during a browser gesture.
        }
      }
      const binding = this.buttons.find((item) => item.button === button);
      if (binding) binding.activePointerId = null;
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
      button.removeEventListener('lostpointercapture', release);
    });
    if (this.windowReleaseHandler) {
      window.removeEventListener('pointerup', this.windowReleaseHandler);
      window.removeEventListener('pointercancel', this.windowReleaseHandler);
    }
    this.buttons = [];
  }
}

export const createTouchControls = (input) => new TouchControls(input);
