import Phaser from 'phaser';

/**
 * A ramp/sloped floor segment.
 *
 * Arcade Physics only supports axis-aligned bodies, so ramps are not physics
 * bodies: they expose an exact surface function that SlopeSystem uses to keep
 * the player glued to the incline. The solid volume is purely visual.
 *
 * Definition:
 *   { x, y, w, h, dir: 'right' | 'left' }
 *   'right' rises to the right  (low at x, high at x + w)
 *   'left'  falls to the right  (high at x, low at x + w)
 * `y + h` is the low edge, so a ramp whose low edge equals a platform's top
 * joins that platform seamlessly in both directions.
 */
export default class Ramp {
  constructor(scene, def, options = {}) {
    this.scene = scene;
    this.x = def.x;
    this.y = def.y;
    this.w = def.w;
    this.h = def.h;
    this.right = def.x + def.w;
    this.dir = def.dir === 'left' ? 'left' : 'right';
    this.accent = options.accent ?? 0x39e8ff;

    this.draw(scene);
  }

  /** World-space Y of the walkable surface at a given X. */
  surfaceAt(worldX) {
    const t = Phaser.Math.Clamp((worldX - this.x) / this.w, 0, 1);
    return this.dir === 'right' ? this.y + this.h - t * this.h : this.y + t * this.h;
  }

  /**
   * Ramps are sampled by the player's centre X. Using the body overlap would
   * let a ramp claim ground past its own end, which made a two-ramp hill hold
   * the player at the crest and then drop them all at once.
   */
  overlapsX(playerX) {
    return playerX > this.x - 1 && playerX < this.right + 1;
  }

  draw(scene) {
    const { x, y, w, h, accent } = this;

    const points =
      this.dir === 'right'
        ? [
            { x, y: y + h },
            { x: x + w, y },
            { x: x + w, y: y + h },
          ]
        : [
            { x, y },
            { x: x + w, y: y + h },
            { x, y: y + h },
          ];

    // Soft ground glow under the slope.
    this.glow = scene.add
      .graphics()
      .setDepth(3)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.glow.lineStyle(7, accent, 0.1);
    this.glow.lineBetween(x, this.surfaceAt(x), x + w, this.surfaceAt(x + w));
    scene.tweens.add({
      targets: this.glow,
      alpha: { from: 0.55, to: 1 },
      duration: 1800 + (x % 900),
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const g = scene.add.graphics().setDepth(5);
    g.fillStyle(0x0d1330, 1);
    g.fillPoints(points, true);
    g.fillStyle(0x121a3d, 1);
    const inset = 3;
    const insetPoints =
      this.dir === 'right'
        ? [
            { x: x + inset, y: y + h - inset },
            { x: x + w - inset, y: y + inset },
            { x: x + w - inset, y: y + h - inset },
          ]
        : [
            { x: x + inset, y: y + inset },
            { x: x + w - inset, y: y + h - inset },
            { x: x + inset, y: y + h - inset },
          ];
    g.fillPoints(insetPoints, true);

    // Plate seams follow the incline so the slope reads as part of the grid.
    g.lineStyle(1, accent, 0.16);
    for (let i = 1; i < 4; i += 1) {
      const sx = x + (w * i) / 4;
      const surface = this.surfaceAt(sx);
      g.lineBetween(sx, surface, sx, y + h);
    }

    // Neon top edge.
    const startY = this.surfaceAt(x);
    const endY = this.surfaceAt(x + w);
    g.lineStyle(6, accent, 0.12);
    g.lineBetween(x, startY, x + w, endY);
    g.lineStyle(2, accent, 0.85);
    g.lineBetween(x, startY, x + w, endY);
    g.lineStyle(1, 0xffffff, 0.4);
    g.lineBetween(x, startY - 1, x + w, endY - 1);
    g.lineStyle(1, 0x1c2648, 1);
    g.lineBetween(x, y + h, x + w, y + h);

    // Direction chevrons up the incline.
    const midX = x + w / 2;
    g.lineStyle(2, accent, 0.5);
    const up = this.dir === 'right' ? -1 : 1;
    for (let i = -1; i <= 1; i += 1) {
      const cx = midX + i * 14;
      const cy = this.surfaceAt(cx) - 10;
      g.beginPath();
      g.moveTo(cx - 5, cy + 4 * up);
      g.lineTo(cx, cy);
      g.lineTo(cx + 5, cy + 4 * up);
      g.strokePath();
    }

    this.visual = g;
  }
}
