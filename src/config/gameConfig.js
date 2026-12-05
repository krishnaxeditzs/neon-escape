/**
 * Global game configuration.
 * All tuning values live here so levels and gameplay stay data-driven.
 */

// Native render target: the browser canvas is genuinely 1920x1080.
export const GAME_WIDTH = 1920;
export const GAME_HEIGHT = 1080;

// Stable virtual world: existing levels and authored UI use 1280x720 units.
// A 1.5x scene camera maps that world onto the full render target.
export const WORLD_WIDTH = 1280;
export const WORLD_HEIGHT = 720;
export const RENDER_SCALE = GAME_WIDTH / WORLD_WIDTH;

export const PALETTE = {
  bgDeep: 0x080b18,
  bgPanel: 0x10152b,
  cyan: 0x39e8ff,
  blue: 0x367bff,
  purple: 0x9d4dff,
  magenta: 0xff3dae,
  green: 0x43ffb0,
  red: 0xff416d,
  white: 0xeaf7ff,
};

export const CSS_COLORS = {
  bgDeep: '#080B18',
  bgPanel: '#10152B',
  cyan: '#39E8FF',
  blue: '#367BFF',
  purple: '#9D4DFF',
  magenta: '#FF3DAE',
  green: '#43FFB0',
  red: '#FF416D',
  white: '#EAF7FF',
};

export const FONTS = {
  display: '"Trebuchet MS", "Segoe UI", Arial, sans-serif',
  mono: 'Consolas, "Courier New", monospace',
};

/**
 * Player controller tuning.
 * Jump height works out to roughly 150px for a single jump,
 * 270px for a double jump, at the default world gravity.
 */
export const PLAYER_PHYSICS = {
  maxSpeed: 300,
  speedAccelerationGround: 2600,
  speedAccelerationAir: 1900,
  groundFriction: 2900,
  airFriction: 850,
  jumpVelocity: -690,
  doubleJumpVelocity: -640,
  riseGravity: 1550,
  fallGravity: 2250,
  maxFallSpeed: 1050,
  jumpCutMultiplier: 0.45,
  coyoteTimeMs: 120,
  jumpBufferMs: 130,
  dashSpeed: 830,
  dashDurationMs: 170,
  dashCooldownMs: 780,
  airDashes: 1,
  hurtInvulnerabilityMs: 1150,
};

export const POWERUP_DEFS = {
  shield: {
    id: 'shield',
    label: 'ENERGY SHIELD',
    short: 'SHIELD',
    color: 0x39e8ff,
    icon: 'pu-shield',
    durationMs: 15000,
  },
  speed: {
    id: 'speed',
    label: 'SPEED BOOST',
    short: 'SPEED',
    color: 0x43ffb0,
    icon: 'pu-speed',
    durationMs: 8000,
    speedMultiplier: 1.45,
  },
  air: {
    id: 'air',
    label: 'AIR CHARGE',
    short: 'AIR +1',
    color: 0x9d4dff,
    icon: 'pu-air',
    durationMs: 0,
  },
  magnet: {
    id: 'magnet',
    label: 'ORB MAGNET',
    short: 'MAGNET',
    color: 0xff3dae,
    icon: 'pu-magnet',
    durationMs: 10000,
    radius: 240,
  },
};

/** Star rating rules shared by every level. */
export function rateLevel({ orbs, totalOrbs, timeMs, targetTimeMs }) {
  const stars = { count: 1, reasons: ['LEVEL COMPLETE'] };
  if (orbs >= 2) {
    stars.count = 2;
    stars.reasons.push('2+ ENERGY ORBS');
  }
  if (orbs >= totalOrbs && timeMs <= targetTimeMs) {
    stars.count = 3;
    stars.reasons.push('ALL ORBS + TARGET TIME');
  }
  return stars;
}

export function formatTime(ms) {
  const totalSeconds = Math.max(0, ms) / 1000;
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = Math.floor(totalSeconds % 60);
  const centis = Math.floor((totalSeconds * 100) % 100);
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}.${String(
    centis
  ).padStart(2, '0')}`;
}
