/**
 * World roadmap helpers.
 *
 * The five sector identities live in sectorThemes.js; this module keeps the
 * historical WORLDS/LEVEL_NAMES API used by the scenes and adds the campaign
 * ordering helpers (levels are ordered by sector, not by array position).
 */

import { LEVELS } from './levelData.js';
import { SECTORS, getSectorByWorld } from './sectorThemes.js';

export { SECTORS, getSectorByWorld };

export const WORLDS = SECTORS.map((sector) => ({
  id: sector.id,
  name: sector.name,
  subtitle: sector.subtitle,
  color: sector.palette.accent,
  colorCss: sector.colorCss,
  blurb: sector.blurb,
  environment: sector.environment,
  description: sector.description,
  mechanics: sector.mechanics,
}));

/**
 * Planned level names for the full game (used for locked roadmap slots).
 * Playable levels use their authored `name` instead.
 */
export const LEVEL_NAMES = [
  'FIRST LIGHT',
  'LOST ENERGY',
  'SIGNAL LOST',
  'GATEWAY',
  'THE FACTORY',
  'INDUCTION',
  'GEAR SHIFT',
  'OVERLOAD',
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
  'CORE BREACH',
  'ESCAPE',
];

/**
 * Campaign order: sorted by sector, then by original index. The LEVELS array
 * keeps its historical indices (so existing saves stay valid) while the
 * campaign, unlocks and story progression follow this order.
 */
export const CAMPAIGN_ORDER = LEVELS.map((_, index) => index).sort((a, b) => {
  const worldDelta = (LEVELS[a].world || 1) - (LEVELS[b].world || 1);
  return worldDelta !== 0 ? worldDelta : a - b;
});

/** 1-based stage number shown to the player. */
export function getLevelNumber(index) {
  const position = CAMPAIGN_ORDER.indexOf(index);
  return (position === -1 ? index : position) + 1;
}

/** Next playable stage in campaign order, or null at the end. */
export function getNextLevelIndex(index) {
  const position = CAMPAIGN_ORDER.indexOf(index);
  if (position === -1 || position >= CAMPAIGN_ORDER.length - 1) return null;
  return CAMPAIGN_ORDER[position + 1];
}

/** Level indices belonging to a sector, in campaign order. */
export function getLevelsInSector(worldNumber) {
  return CAMPAIGN_ORDER.filter((index) => (LEVELS[index].world || 1) === worldNumber);
}

/**
 * The level's own `world` field decides its theme and its level-select row.
 * Index arithmetic alone broke the agreement: level 3 is a factory sector, so
 * it must not be themed or listed as Green Valley just because it is third.
 */
export function getWorldIndexOfLevel(index) {
  const level = LEVELS[index];
  const fallback = Math.floor(index / 5);
  const row = level ? level.world - 1 : fallback;
  return Math.min(Math.max(row, 0), WORLDS.length - 1);
}

export function getWorldForLevel(index) {
  return WORLDS[getWorldIndexOfLevel(index)];
}

export function getWorldTheme(index) {
  const sector = getSectorByWorld(getWorldForLevel(index).id);
  return {
    number: sector.id,
    name: sector.name,
    subtitle: sector.subtitle,
    accent: sector.palette.accent,
    accentCss: sector.colorCss,
    accent2: sector.palette.accent2,
    haze: sector.palette.haze,
    sector,
  };
}
