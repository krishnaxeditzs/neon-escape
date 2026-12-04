/**
 * Level definitions.
 * Layout data only — GameScene and the object classes read this format, so
 * all 25 planned levels can be added without touching engine code.
 *
 * Conventions:
 *  - platform {x, y, w, h} uses top-left world coordinates.
 *  - spawn and exit use {x, y} where y is the platform surface.
 *  - orbs/powerups use the centre position.
 *  - checkpoints stand on the given surface y.
 *  - ramps {x, y, w, h, dir} are one-way sloped floors: 'right' rises to the
 *    right, 'left' falls to the right. y + h is the low edge, so a ramp whose
 *    low edge matches a platform top joins it seamlessly.
 */

export const LEVELS = [
  {
    id: 1,
    world: 1,
    name: 'FIRST LIGHT',
    objective: 'CALIBRATE MOVEMENT AND REACH THE REACTOR LINE',
    intro: 'SYSTEM BOOT... You are UNIT-07, a small maintenance robot. The core has gone dark. Follow the energy trail.',
    targetTimeMs: 75000,
    width: 3300,
    spawn: { x: 80, y: 630 },
    exit: { x: 3120, y: 630 },
    themeIndex: 1,
    platforms: [
      { x: 0, y: 630, w: 520, h: 90 },
      { x: 640, y: 630, w: 280, h: 90 },
      { x: 1010, y: 560, w: 200, h: 160 },
      { x: 1300, y: 500, w: 200, h: 220 },
      { x: 1560, y: 440, w: 170, h: 28 },
      { x: 1810, y: 380, w: 190, h: 28 },
      { x: 2080, y: 470, w: 210, h: 28 },
      { x: 2360, y: 560, w: 240, h: 160 },
      { x: 2680, y: 630, w: 520, h: 90 },
    ],
    ramps: [
      { x: 2740, y: 586, w: 120, h: 44, dir: 'right' },
      { x: 2860, y: 586, w: 120, h: 44, dir: 'left' },
    ],
    spikes: [
      { x: 400, y: 606, w: 72 },
      { x: 820, y: 606, w: 64 },
      { x: 2490, y: 536, w: 64 },
    ],
    movingPlatforms: [],
    vanishingPlatforms: [],
    lasers: [],
    electrics: [],
    checkpoints: [{ x: 1380, y: 500 }],
    powerups: [
      { x: 1450, y: 448, type: 'shield' },
      { x: 2270, y: 430, type: 'air' },
    ],
    orbs: [
      { x: 1640, y: 372, special: true },
      { x: 1905, y: 310, special: true },
      { x: 2585, y: 468, special: true },
      { x: 250, y: 570 },
      { x: 360, y: 570 },
      { x: 700, y: 570 },
      { x: 900, y: 570 },
      { x: 1110, y: 500 },
      { x: 1240, y: 470 },
      { x: 1380, y: 430 },
      { x: 1750, y: 470 },
      { x: 2200, y: 410 },
      { x: 2420, y: 500 },
      { x: 2800, y: 570 },
      { x: 2960, y: 570 },
    ],
    hints: [
      { x: 190, y: 500, text: 'MOVE   A / D   OR   ARROWS' },
      { x: 560, y: 500, text: 'JUMP   SPACE' },
      { x: 1640, y: 280, text: 'COLLECT ENERGY' },
      { x: 2900, y: 490, text: 'REACH THE PORTAL' },
    ],
  },
  {
    id: 2,
    world: 1,
    name: 'LOST ENERGY',
    objective: 'CLIMB THE LOST GRID AND RECOVER THE ORB CACHE',
    intro: 'The upper grid still holds power. Climb the relay towers and use your second jump impulse.',
    targetTimeMs: 110000,
    width: 4000,
    spawn: { x: 70, y: 560 },
    exit: { x: 3870, y: 620 },
    themeIndex: 2,
    platforms: [
      { x: 0, y: 560, w: 360, h: 160 },
      { x: 490, y: 560, w: 200, h: 160 },
      { x: 780, y: 400, w: 200, h: 24 },
      { x: 1060, y: 330, w: 180, h: 24 },
      { x: 1310, y: 420, w: 180, h: 24 },
      { x: 1950, y: 470, w: 200, h: 24 },
      { x: 2230, y: 380, w: 160, h: 24 },
      { x: 2470, y: 300, w: 160, h: 24 },
      { x: 2900, y: 300, w: 180, h: 24 },
      { x: 3160, y: 410, w: 200, h: 24 },
      { x: 3420, y: 520, w: 120, h: 24 },
      { x: 3600, y: 620, w: 400, h: 100 },
    ],
    ramps: [
      { x: 90, y: 526, w: 50, h: 34, dir: 'right' },
      { x: 140, y: 526, w: 50, h: 34, dir: 'left' },
    ],
    spikes: [
      { x: 220, y: 536, w: 64 },
      { x: 3660, y: 596, w: 72 },
    ],
    movingPlatforms: [
      { x: 1520, y: 470, w: 140, h: 24, axis: 'x', distance: 220, duration: 2600 },
      { x: 2700, y: 440, w: 140, h: 24, axis: 'y', distance: -140, duration: 2200 },
    ],
    vanishingPlatforms: [],
    lasers: [],
    electrics: [],
    checkpoints: [{ x: 2300, y: 380 }],
    powerups: [
      { x: 2000, y: 418, type: 'air' },
      { x: 3230, y: 358, type: 'magnet' },
    ],
    orbs: [
      { x: 1150, y: 262, special: true },
      { x: 2550, y: 232, special: true },
      { x: 2985, y: 232, special: true },
      { x: 150, y: 500 },
      { x: 390, y: 500 },
      { x: 540, y: 500 },
      { x: 690, y: 500 },
      { x: 860, y: 340 },
      { x: 1200, y: 300 },
      { x: 1380, y: 360 },
      { x: 2000, y: 410 },
      { x: 2280, y: 320 },
      { x: 2610, y: 270 },
      { x: 3050, y: 255 },
      { x: 3220, y: 350 },
      { x: 3480, y: 460 },
    ],
    hints: [
      { x: 640, y: 500, text: 'DOUBLE JUMP   SPACE x2' },
      { x: 1550, y: 380, text: 'RIDE THE PLATFORM' },
      { x: 2560, y: 170, text: 'KEEP CLIMBING' },
    ],
  },
  {
    id: 3,
    world: 2,
    name: 'THE FACTORY',
    objective: 'DASH THE LASER GRID AND SHUT DOWN THE ASSEMBLY LINE',
    intro: 'The factory is still running. Security lasers cycle on a timer. Dash through the gaps and do not stop.',
    targetTimeMs: 130000,
    width: 4500,
    spawn: { x: 70, y: 600 },
    exit: { x: 4160, y: 600 },
    themeIndex: 2,
    platforms: [
      { x: 0, y: 600, w: 380, h: 120 },
      { x: 500, y: 600, w: 240, h: 120 },
      { x: 860, y: 520, w: 200, h: 200 },
      { x: 1180, y: 440, w: 150, h: 24 },
      { x: 1450, y: 440, w: 150, h: 24 },
      { x: 1990, y: 540, w: 200, h: 180 },
      { x: 2310, y: 480, w: 180, h: 24 },
      { x: 2800, y: 420, w: 200, h: 24 },
      { x: 3100, y: 480, w: 180, h: 24 },
      { x: 3550, y: 540, w: 140, h: 24 },
      { x: 3790, y: 600, w: 460, h: 120 },
    ],
    ramps: [
      { x: 3940, y: 556, w: 60, h: 44, dir: 'right' },
      { x: 4000, y: 556, w: 60, h: 44, dir: 'left' },
    ],
    spikes: [
      { x: 620, y: 576, w: 72 },
      { x: 2050, y: 516, w: 72 },
      { x: 3850, y: 576, w: 72 },
    ],
    movingPlatforms: [{ x: 2560, y: 560, w: 150, h: 24, axis: 'y', distance: -140, duration: 2200 }],
    vanishingPlatforms: [
      { x: 1720, y: 480, w: 150, h: 24, onTime: 1800, offTime: 1200, phase: 0 },
      { x: 3310, y: 520, w: 140, h: 24, onTime: 1600, offTime: 900, phase: 600 },
    ],
    lasers: [
      { x: 960, y: 300, w: 14, h: 220, period: 2600, onTime: 1300, phase: 0, orientation: 'vertical' },
      { x: 2880, y: 220, w: 14, h: 200, period: 2200, onTime: 1100, phase: 400, orientation: 'vertical' },
      { x: 2310, y: 380, w: 180, h: 12, period: 3000, onTime: 1200, phase: 900, orientation: 'horizontal' },
    ],
    electrics: [
      { x: 1250, y: 400, r: 24, toX: 1450, toY: 400, duration: 2800 },
      { x: 3150, y: 380, r: 24, toX: 3200, toY: 300, duration: 2000 },
    ],
    checkpoints: [{ x: 2380, y: 480 }],
    powerups: [
      { x: 2100, y: 470, type: 'speed' },
      { x: 3160, y: 420, type: 'magnet' },
      { x: 3560, y: 480, type: 'shield' },
    ],
    orbs: [
      { x: 1210, y: 340, special: true },
      { x: 2440, y: 412, special: true },
      { x: 3270, y: 360, special: true },
      { x: 180, y: 540 },
      { x: 320, y: 540 },
      { x: 560, y: 540 },
      { x: 930, y: 460 },
      { x: 1200, y: 390 },
      { x: 1500, y: 380 },
      { x: 2010, y: 480 },
      { x: 2350, y: 420 },
      { x: 2850, y: 360 },
      { x: 3150, y: 420 },
      { x: 3600, y: 480 },
      { x: 3950, y: 540 },
    ],
    hints: [
      { x: 440, y: 500, text: 'DASH   SHIFT / X' },
      { x: 1730, y: 400, text: 'WATCH THE LASERS' },
      { x: 3480, y: 450, text: 'SHUT DOWN THE LINE' },
    ],
  },
];

export const PLAYABLE_LEVEL_COUNT = LEVELS.length;

export function getLevel(index) {
  return LEVELS[index] || null;
}

/**
 * Fairness sanity check used by the level-select screen to only mark
 * genuinely authored levels as playable.
 */
export function isLevelPlayable(index) {
  return Boolean(LEVELS[index]);
}
