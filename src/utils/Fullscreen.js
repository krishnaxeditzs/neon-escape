import Phaser from 'phaser';

const isTouchEnvironment = () =>
  typeof navigator !== 'undefined' &&
  typeof window !== 'undefined' &&
  (navigator.maxTouchPoints > 0 || 'ontouchstart' in window);

export function isFullscreenActive(scale) {
  const app = document.getElementById('app');
  const element = document.fullscreenElement || document.webkitFullscreenElement;
  return Boolean(
    scale?.isFullscreen ||
    (app && element && (element === app || element.contains?.(app)))
  );
}

/**
 * Must be called from a real pointerup / click gesture. Phaser's Scale Manager
 * handles browser-specific fullscreen details and emits the result events.
 */
export function toggleFullscreenFromGesture(scene) {
  if (!scene?.scale) return false;

  try {
    if (isFullscreenActive(scene.scale)) {
      scene.scale.stopFullscreen();
    } else {
      scene.scale.startFullscreen({ navigationUI: 'hide' });
    }
    return true;
  } catch (error) {
    console.warn('[NEON ESCAPE] Fullscreen request failed:', error);
    return false;
  }
}

export function bindFullscreenButton(scene, button) {
  const scale = scene.scale;
  if (!scale || !button) return () => {};

  let disposed = false;

  const refreshLabel = () => {
    if (disposed || !button?.labelText) return;
    button.setLabel(isFullscreenActive(scale) ? 'EXIT FULLSCREEN' : 'FULLSCREEN');
  };

  const onEnter = () => {
    refreshLabel();
    // Supported Android browsers can lock orientation after entering
    // fullscreen. Unsupported browsers simply keep the rotate-screen overlay.
    if (isTouchEnvironment() && typeof window.screen?.orientation?.lock === 'function') {
      try {
        Promise.resolve(window.screen.orientation.lock('landscape')).catch(() => {});
      } catch {
        // Some browsers expose the API but reject the call synchronously.
      }
    }
  };

  const onLeave = () => {
    refreshLabel();
    try {
      window.screen?.orientation?.unlock?.();
    } catch {
      // Orientation locking is optional and browser-controlled.
    }
  };

  const onUnavailable = () => {
    button.setLabel('NOT AVAILABLE');
    if (scene.time?.delayedCall) {
      scene.time.delayedCall(1700, refreshLabel);
    }
  };

  scale.on(Phaser.Scale.Events.ENTER_FULLSCREEN, onEnter);
  scale.on(Phaser.Scale.Events.LEAVE_FULLSCREEN, onLeave);
  scale.on(Phaser.Scale.Events.FULLSCREEN_UNSUPPORTED, onUnavailable);
  scale.on(Phaser.Scale.Events.FULLSCREEN_FAILED, onUnavailable);
  document.addEventListener('fullscreenchange', refreshLabel);
  document.addEventListener('webkitfullscreenchange', refreshLabel);

  refreshLabel();

  const dispose = () => {
    if (disposed) return;
    disposed = true;
    scale.off(Phaser.Scale.Events.ENTER_FULLSCREEN, onEnter);
    scale.off(Phaser.Scale.Events.LEAVE_FULLSCREEN, onLeave);
    scale.off(Phaser.Scale.Events.FULLSCREEN_UNSUPPORTED, onUnavailable);
    scale.off(Phaser.Scale.Events.FULLSCREEN_FAILED, onUnavailable);
    document.removeEventListener('fullscreenchange', refreshLabel);
    document.removeEventListener('webkitfullscreenchange', refreshLabel);
  };

  button.once('destroy', dispose);
  scene.events.once('shutdown', dispose);
  return dispose;
}
