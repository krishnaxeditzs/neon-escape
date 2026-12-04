/**
 * World configuration for the full 25-level roadmap.
 * Only the first three levels have playable data in this first draft;
 * everything else stays locked and is labelled COMING SOON.
 */

export const WORLDS = [
  {
    id: 1,
    name: 'GREEN VALLEY',
    subtitle: 'REBOOT SECTOR',
    color: 0x43ffb0,
    colorCss: '#43FFB0',
    blurb: 'Movement, jumping, double jump and lost energy.',
  },
  {
    id: 2,
    name: 'NEON FACTORY',
    subtitle: 'ASSEMBLY LINE 07',
    color: 0x39e8ff,
    colorCss: '#39E8FF',
    blurb: 'Moving platforms, dash and laser timing.',
  },
  {
    id: 3,
    name: 'FROZEN PEAKS',
    subtitle: 'COLD STORAGE',
    color: 0x367bff,
    colorCss: '#367BFF',
    blurb: 'Slippery surfaces, wind zones, precision jumps.',
  },
  {
    id: 4,
    name: 'SHADOW ZONE',
    subtitle: 'NULL DISTRICT',
    color: 0x9d4dff,
    colorCss: '#9D4DFF',
    blurb: 'Disappearing platforms and electric fields.',
  },
  {
    id: 5,
    name: 'CYBER CORE',
    subtitle: 'CENTRAL REACTOR',
    color: 0xff3dae,
    colorCss: '#FF3DAE',
    blurb: 'Every mechanic combined. The final escape.',
  },
];

/** Planned level names for the full game (used for locked slots). */
export const LEVEL_NAMES = [
  'FIRST LIGHT',
  'LOST ENERGY',
  'THE FACTORY',
  'SIGNAL LOST',
  'GATEWAY',
  'INDUCTION',
  'GEAR SHIFT',
  'OVERLOAD',
  'CONVEYOR',
  'CORE ACCESS',
  'WHITEOUT',
  'GLACIER RUN',
  'WIND SHEAR',
  'THIN ICE',
  'SUMMIT',
  'BLACKOUT',
  'PHASE SHIFT',
  'VOLTAGE',
  'ECHO CHAMBER',
  'VOID GATE',
  'FIREWALL',
  'COLLAPSE',
  'HUNTER',
  'LAST HOPE',
  'REACTOR',
];

export function getWorldForLevel(index) {
  return WORLDS[Math.floor(index / 5)];
}

export function getWorldTheme(index) {
  const world = getWorldForLevel(index);
  return {
    number: world.id,
    name: world.name,
    accent: world.color,
    accentCss: world.colorCss,
  };
}
