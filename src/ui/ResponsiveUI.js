/**
 * Responsive layout metrics shared by every UI scene.
 *
 * UI metrics use the 1280x720 virtual world and render through the shared 1.5x camera.
 * What changes on small screens is the *UI*, which is sized from the real CSS
 * size of the canvas so that touch targets stay at least ~48 CSS pixels and
 * text stays readable.
 */

import { WORLD_WIDTH, WORLD_HEIGHT } from '../config/gameConfig.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

export function getLayout(scene) {
  let cssWidth = 0;
  let cssHeight = 0;
  const display = scene?.scale?.displaySize;
  if (display) {
    cssWidth = display.width;
    cssHeight = display.height;
  }
  if (!cssWidth || !cssHeight) {
    cssWidth = typeof window !== 'undefined' ? window.innerWidth : WORLD_WIDTH;
    cssHeight = typeof window !== 'undefined' ? window.innerHeight : WORLD_HEIGHT;
  }

  const fit = Math.min(cssWidth / WORLD_WIDTH, cssHeight / WORLD_HEIGHT) || 1;
  const compact = cssHeight < 520 || cssWidth < 880;

  // 0.86 / fit keeps a 56px logical control at roughly 48 CSS px.
  const uiScale = clamp(0.86 / fit, 1, 1.85);
  const fontScale = clamp(uiScale * 1.1, 1, 1.75);

  const touch = Math.round(clamp(56 * uiScale, 56, 108));
  const button = (base = 56) => Math.round(clamp(base * uiScale, base, base * 1.85));
  const font = (base) => Math.round(base * fontScale);

  return {
    width: WORLD_WIDTH,
    height: WORLD_HEIGHT,
    cssWidth,
    cssHeight,
    fit,
    compact,
    uiScale,
    fontScale,
    /** Logical height that renders as ~48 CSS px or more. */
    touch,
    button,
    font,
    gap: (base = 14) => Math.round(base * clamp(uiScale, 1, 1.5)),
    scale: (base = 1) => Math.round(base * uiScale * 10) / 10,
    panel: compact
      ? { x: 26, y: 18, w: WORLD_WIDTH - 52, h: WORLD_HEIGHT - 36 }
      : { x: 250, y: 70, w: 780, h: 520 },
  };
}

/** True when the current browser viewport is phone/compact sized. */
export function isCompactViewport() {
  if (typeof window === 'undefined') return false;
  return window.innerHeight < 520 || window.innerWidth < 880;
}

/**
 * Rebuild a menu-style scene when the viewport changes enough for the layout
 * to be wrong (phone rotation, browser resize, devtools device mode).
 */
export function bindResponsiveResize(scene, rebuild) {
  const initial = getLayout(scene);
  let disposed = false;
  let scheduled = false;
  let lastRestart = 0;

  const apply = () => {
    scheduled = false;
    if (disposed || !scene.scene?.isActive?.()) return;
    const next = getLayout(scene);
    const compactChanged = next.compact !== initial.compact;
    const scaleChanged = Math.abs(next.fit - initial.fit) > initial.fit * 0.07;
    if (!compactChanged && !scaleChanged) {
      initial.fit = next.fit;
      return;
    }
    // Coalesce bursts (dragging a window edge) without timers, which are
    // throttled in background tabs.
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastRestart < 500) return;
    lastRestart = now;
    if (rebuild) rebuild();
    else scene.scene.restart();
  };

  const handler = () => {
    if (scheduled) return;
    scheduled = true;
    if (typeof requestAnimationFrame === 'function' && !document.hidden) {
      requestAnimationFrame(apply);
    } else {
      apply();
    }
  };

  scene.scale?.on('resize', handler);
  window.addEventListener('resize', handler);
  scene.events.once('shutdown', () => {
    disposed = true;
    scene.scale?.off('resize', handler);
    window.removeEventListener('resize', handler);
  });
}
