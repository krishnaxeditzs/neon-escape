/**
 * Controller for the HTML boot overlay.
 *
 * The overlay is plain HTML/CSS in index.html so it paints before the module
 * bundle (and therefore before Phaser) has loaded. This module only reports
 * real progress and handles the final fade and the failure state.
 */

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

class BootOverlay {
  constructor() {
    this.progress = 0;
    this.finished = false;
    this.failed = false;
    this.hideTimer = 0;
  }

  get root() {
    return typeof document !== 'undefined' ? document.getElementById('boot-overlay') : null;
  }

  get active() {
    return Boolean(this.root) && !this.finished;
  }

  setProgress(value, status) {
    const root = this.root;
    if (!root) return;
    this.progress = clamp(Number(value) || 0, 0, 100);
    const percent = Math.round(this.progress);
    const fill = root.querySelector('.boot-progress__fill');
    const label = root.querySelector('.boot-percent');
    const bar = root.querySelector('.boot-progress');
    const statusEl = root.querySelector('.boot-status');
    if (fill) fill.style.width = `${percent}%`;
    if (label) label.textContent = `${percent}%`;
    if (bar) bar.setAttribute('aria-valuenow', String(percent));
    if (status && statusEl && statusEl.textContent !== status) statusEl.textContent = status;
  }

  setStatus(status) {
    const statusEl = this.root?.querySelector('.boot-status');
    if (statusEl && statusEl.textContent !== status) statusEl.textContent = status;
  }

  /** Progress never goes backwards (parallel init steps report out of order). */
  advance(value, status) {
    this.setProgress(Math.max(this.progress, value), status);
  }

  ready() {
    const root = this.root;
    if (!root || this.finished) return;
    this.setProgress(100, 'SYSTEM ONLINE');
    this.finished = true;
    const reveal = () => {
      root.classList.add('is-complete');
      this.hideTimer = window.setTimeout(() => {
        root.classList.add('is-hidden');
        root.setAttribute('aria-hidden', 'true');
      }, 560);
    };
    // Wait until the canvas has actually painted the menu behind the overlay.
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(reveal));
    } else {
      reveal();
    }
  }

  fail(error) {
    const root = this.root;
    if (!root) return;
    this.failed = true;
    root.classList.add('is-error');
    root.classList.remove('is-complete');
    const message = root.querySelector('.boot-error__message');
    if (message) {
      const detail = error && (error.message || error.reason) ? String(error.message || error.reason) : '';
      message.textContent = detail
        ? `INITIALISATION ERROR: ${detail.slice(0, 160)}`
        : 'THE CORE FAILED TO INITIALISE. CHECK THE CONSOLE FOR DETAILS.';
    }
    const retry = root.querySelector('#boot-retry');
    if (retry) {
      try {
        retry.focus({ preventScroll: true });
      } catch (focusError) {
        /* focus is best effort */
      }
    }
  }

  reset() {
    this.progress = 0;
    this.finished = false;
    this.failed = false;
    window.clearTimeout(this.hideTimer);
    const root = this.root;
    if (!root) return;
    root.classList.remove('is-complete', 'is-hidden', 'is-error');
    root.removeAttribute('aria-hidden');
  }
}

export const bootOverlay = new BootOverlay();
