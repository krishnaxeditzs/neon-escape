/**
 * Maps the stable 1280x720 game world onto the 1920x1080 render target.
 * Scene coordinates, physics values and level data stay in world units.
 *
 * Phaser zooms around the camera viewport center. The negative scroll offsets
 * cancel that center-origin shift, so virtual world point (0, 0) maps to the
 * top-left of the render target and (1280, 720) maps to its bottom-right.
 */
import {
  RENDER_SCALE,
  WORLD_WIDTH,
  WORLD_HEIGHT,
} from '../config/gameConfig.js';

export function applyRenderCamera(scene) {
  const camera = scene.cameras.main;
  camera.setZoom(RENDER_SCALE);

  const zoomOffset = RENDER_SCALE - 1;
  camera.setScroll(
    -(WORLD_WIDTH * zoomOffset) / 2,
    -(WORLD_HEIGHT * zoomOffset) / 2
  );

  return camera;
}
