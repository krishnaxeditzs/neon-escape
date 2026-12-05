/**
 * Maps the stable 1280x720 game world onto the 1920x1080 render target.
 * Scene coordinates, physics values and level data stay in world units.
 */
import { RENDER_SCALE } from '../config/gameConfig.js';

export function applyRenderCamera(scene) {
  const camera = scene.cameras.main;
  camera.setZoom(RENDER_SCALE);
  camera.setScroll(0, 0);
  return camera;
}
