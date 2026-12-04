import Phaser from 'phaser';
import { TEXTURE_STEPS } from '../utils/textures.js';
import { bootOverlay } from '../systems/BootOverlay.js';

/**
 * All art is generated procedurally here, then the game moves to the menu.
 * No external image downloads means no broken asset links.
 *
 * Generation runs one group per frame so the boot overlay can paint, animate
 * and show genuine progress rather than a fake timer.
 */
export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super('PreloadScene');
  }

  create() {
    this.stepIndex = 0;
    this.started = false;
    this.totalSteps = TEXTURE_STEPS.length;
    bootOverlay.advance(16, 'LOADING GAME ASSETS...');
  }

  update() {
    if (this.started) return;

    if (this.stepIndex < this.totalSteps) {
      const step = TEXTURE_STEPS[this.stepIndex];
      step.run(this);
      this.stepIndex += 1;
      const progress = 16 + (this.stepIndex / this.totalSteps) * 74;
      bootOverlay.advance(progress, step.label);
      return;
    }

    this.started = true;
    bootOverlay.advance(96, 'PREPARING WORLD...');
    this.scene.start('MenuScene');
  }
}
