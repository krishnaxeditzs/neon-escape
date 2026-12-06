import Phaser from 'phaser';
import './styles/game.css';
import { GAME_WIDTH, GAME_HEIGHT } from './config/gameConfig.js';
import BootScene from './scenes/BootScene.js';
import PreloadScene from './scenes/PreloadScene.js';
import MenuScene from './scenes/MenuScene.js';
import LevelSelectScene from './scenes/LevelSelectScene.js';
import SectorIntroScene from './scenes/SectorIntroScene.js';
import GameScene from './scenes/GameScene.js';
import UIScene from './scenes/UIScene.js';
import PauseScene from './scenes/PauseScene.js';
import ResultScene from './scenes/ResultScene.js';
import SettingsScene from './scenes/SettingsScene.js';
import CreditsScene from './scenes/CreditsScene.js';
import { saveManager } from './systems/SaveManager.js';
import { audio } from './systems/AudioManager.js';
import { input } from './systems/InputManager.js';
import { createTouchControls } from './systems/TouchControls.js';
import { initControllerNotice } from './ui/ControllerNotice.js';
import { bootOverlay } from './systems/BootOverlay.js';
import { haptic } from './systems/HapticManager.js';
import { mountControllerDebug } from './ui/ControllerDebug.js';

// Load persisted settings and progress before any scene runs.
bootOverlay.advance(4, 'INITIALIZING GAME ENGINE...');
saveManager.load();
audio.configure(saveManager.getSettings());
haptic.configure(saveManager.getSettings());
input.setSensitivity(saveManager.getSettings().sensitivity);
input.attach();
initControllerNotice(input);

// Create the audio context immediately (it may start suspended); the first
// genuine gesture resumes it. Hover is never used to unlock audio.
audio.init();
audio.bindUnlock();
bootOverlay.advance(10, 'LOADING PLAYER DATA...');

const touchControls = createTouchControls(input);
touchControls.setMode(saveManager.getSettings().touchMode);
if (touchControls.isTouchDevice()) document.body.classList.add('touch-device');

// The DOM touch pads live beside the canvas, not inside it, so fullscreen has
// to target the whole app shell. Targeting the canvas parent would hide DASH
// and JUMP on a phone.
const fullscreenTargetElement = document.getElementById('app') || undefined;

const config = {
  type: Phaser.AUTO,
  parent: 'game-container',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#080B18',
  input: {
    // Multiple fingers may operate independent controls simultaneously.
    activePointers: 3,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    fullscreenTarget: fullscreenTargetElement,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { y: 0 }, // gravity is applied per-player for variable jump arcs
      fps: 60,
      debug: false,
      tileBias: 16,
    },
  },
  render: {
    antialias: true,
    roundPixels: true,
    powerPreference: 'high-performance',
  },
  scene: [
    BootScene,
    PreloadScene,
    MenuScene,
    LevelSelectScene,
    SectorIntroScene,
    GameScene,
    UIScene,
    PauseScene,
    ResultScene,
    SettingsScene,
    CreditsScene,
  ],
};

const game = new Phaser.Game(config);
game.registry.set('touch', touchControls);

// Mobile browsers can change the visual viewport when their browser bars
// expand/collapse or the device rotates. Re-measure the game parent and ask
// Phaser to refresh its FIT canvas size after those viewport changes.
const gameContainerElement = document.getElementById('game-container');
let scaleRefreshFrame = 0;

const refreshGameScale = () => {
  if (scaleRefreshFrame) cancelAnimationFrame(scaleRefreshFrame);

  scaleRefreshFrame = requestAnimationFrame(() => {
    scaleRefreshFrame = 0;
    const bounds = gameContainerElement?.getBoundingClientRect();

    if (bounds?.width > 0 && bounds?.height > 0 && game.scale?.canvas) {
      game.scale.refresh();
    }
  });
};

window.addEventListener('resize', refreshGameScale, { passive: true });
window.addEventListener('orientationchange', refreshGameScale, { passive: true });
window.visualViewport?.addEventListener('resize', refreshGameScale, { passive: true });

let gameContainerObserver = null;
if (gameContainerElement && typeof ResizeObserver !== 'undefined') {
  gameContainerObserver = new ResizeObserver(refreshGameScale);
  gameContainerObserver.observe(gameContainerElement);
}

window.addEventListener(
  'pagehide',
  () => {
    if (scaleRefreshFrame) cancelAnimationFrame(scaleRefreshFrame);
    gameContainerObserver?.disconnect();
  },
  { once: true }
);

// Run after Phaser and the browser have completed their initial layout pass.
requestAnimationFrame(() => requestAnimationFrame(refreshGameScale));

// Browsers require a gesture before audio can start. The menu requests music
// immediately; it begins on the first tap or key press.
const unlockAudio = () => audio.unlock();
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });
window.addEventListener('touchstart', unlockAudio, { once: true, passive: true });

// If initialisation fails, the loading overlay shows a retry state instead of
// leaving the player on a blank page.
window.addEventListener('error', (event) => {
  if (!bootOverlay.finished) bootOverlay.fail(event.error || event.message);
});
window.addEventListener('unhandledrejection', (event) => {
  if (!bootOverlay.finished) bootOverlay.fail(event.reason);
});

// Keep touch gestures from scrolling or zooming the page while playing.
document.addEventListener(
  'touchmove',
  (event) => {
    const target = event.target;
    if (
      target.closest?.('#touch-controls') ||
      target.closest?.('#game-container')
    ) {
      event.preventDefault();
    }
  },
  { passive: false }
);

document.addEventListener('contextmenu', (event) => {
  const target = event.target;
  if (target.closest?.('#game-container') || target.closest?.('#touch-controls')) {
    event.preventDefault();
  }
});

// Expose for debugging without polluting gameplay modules.
window.neonEscape = { game, saveManager, audio, input, haptic, bootOverlay };
if (new URLSearchParams(window.location.search).get('controllerDebug') === '1') {
  window.neonEscape.controllerDebug = mountControllerDebug(input);
}


// Register the Progressive Web App worker from the GitHub Pages project scope.
// The app remains playable online if service workers are unavailable.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, {
        scope: import.meta.env.BASE_URL,
        updateViaCache: 'none',
      })
      .catch((error) => {
        console.warn('[NEON ESCAPE] Offline support could not be enabled:', error);
      });
  }, { once: true });
}
