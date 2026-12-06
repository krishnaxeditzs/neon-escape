/**
 * SECTOR THEMES — the single source of truth for world identity.
 *
 * Every sector owns its palette, its generated background layers, its
 * platform/hazard art keys, its ambient particle recipe and its story beat.
 * GameScene, LevelSelectScene, SectorIntroScene and the texture factory all
 * read from here, so a sector can never be half-themed.
 *
 * Adding a sector means adding one entry here plus its level data; no engine
 * code and no duplicated scenes.
 */

export const SECTORS = [
  {
    id: 1,
    key: 'valley',
    name: 'GREEN VALLEY',
    subtitle: 'REBOOT SECTOR',
    environment: 'ALIEN OVERGROWTH // ANCIENT RELAY RUINS',
    blurb: 'Movement, jumping, double jump and lost energy.',
    description:
      'The overgrown relay valley where UNIT-07 rebooted. Bioluminescent plants have swallowed the old power grid, and the ruins still hum beneath the vines.',
    briefing:
      'CORE OFFLINE. UNIT-07 booted in the relay valley. Follow the surviving energy trail through the overgrowth and reach the reactor line.',
    story: 'The valley kept the last working relay alive. Something still wants it powered.',
    mechanics: ['NATURAL MOVEMENT', 'CRUMBLING VINES', 'RUIN SPIKES'],
    palette: {
      skyTop: 0x04140f,
      skyBottom: 0x0b2f28,
      far: 0x08251f,
      mid: 0x0c3229,
      near: 0x0f3f33,
      accent: 0x43ffb0,
      accent2: 0x39e8ff,
      haze: 0x39e8ff,
      panel: 0x0a1a17,
    },
    colorCss: '#43FFB0',
    particles: {
      frequency: 220,
      lifespan: 7200,
      speedY: { min: -26, max: -6 },
      speedX: { min: -14, max: 6 },
      scale: { start: 0.42, end: 0 },
      alpha: { start: 0.62, end: 0 },
      tint: [0x43ffb0, 0x8dffd6, 0x39e8ff],
      blend: 'ADD',
    },
    music: 'valley',
  },
  {
    id: 2,
    key: 'factory',
    name: 'NEON FACTORY',
    subtitle: 'ASSEMBLY LINE 07',
    environment: 'AUTOMATED ASSEMBLY // LASER SECURITY GRID',
    blurb: 'Moving platforms, dash and laser timing.',
    description:
      'Assembly Line 07 never shut down. Conveyors, presses and security lasers still run at full power under cyan work lights and furnace orange.',
    briefing:
      'The valley relay points here. Assembly Line 07 restarted itself after the evacuation. Cross the production floor and shut the line down.',
    story: 'The factory was built to feed the reactor. Nobody ordered the restart.',
    mechanics: ['CONVEYOR PLATFORMS', 'TIMED LASERS', 'DASH GATES'],
    palette: {
      skyTop: 0x060d18,
      skyBottom: 0x142033,
      far: 0x0b1526,
      mid: 0x122036,
      near: 0x182944,
      accent: 0x39e8ff,
      accent2: 0xff9f43,
      haze: 0xff9f43,
      panel: 0x0b1526,
    },
    colorCss: '#39E8FF',
    particles: {
      frequency: 150,
      lifespan: 3800,
      speedY: { min: -46, max: -10 },
      speedX: { min: -20, max: 20 },
      scale: { start: 0.34, end: 0 },
      alpha: { start: 0.7, end: 0 },
      tint: [0xff9f43, 0xffd08a, 0x39e8ff],
      blend: 'ADD',
    },
    music: 'factory',
  },
  {
    id: 3,
    key: 'frozen',
    name: 'FROZEN PEAKS',
    subtitle: 'COLD STORAGE',
    environment: 'FROZEN RIDGE // ABANDONED RESEARCH LAB',
    blurb: 'Slippery surfaces, wind zones, precision jumps.',
    description:
      'A frozen mountain ridge above the abandoned cold-storage lab. Ice shelves fracture underfoot, aurora light washes the peaks and the wind never stops.',
    briefing:
      'Cold storage held the backup core data. The lab was abandoned mid-research. Reach the summit relay before the ice shelf gives way.',
    story: 'The backup core was studied here, then hidden when the corruption began.',
    mechanics: ['SLIPPERY ICE', 'CRUMBLING SHELVES', 'CROSSWINDS'],
    palette: {
      skyTop: 0x050b1c,
      skyBottom: 0x1b2b57,
      far: 0x0b1738,
      mid: 0x132550,
      near: 0x1b2f63,
      accent: 0x9fd8ff,
      accent2: 0x9d4dff,
      haze: 0x9fd8ff,
      panel: 0x0b1738,
    },
    colorCss: '#9FD8FF',
    particles: {
      frequency: 90,
      lifespan: 6200,
      speedY: { min: 26, max: 68 },
      speedX: { min: -30, max: -6 },
      scale: { start: 0.26, end: 0.1, random: true },
      alpha: { start: 0.75, end: 0.1 },
      tint: [0xffffff, 0xbfe6ff, 0x9fd8ff],
      blend: 'NORMAL',
    },
    music: 'frozen',
  },
  {
    id: 4,
    key: 'shadow',
    name: 'SHADOW ZONE',
    subtitle: 'NULL DISTRICT',
    environment: 'CORRUPTED DISTRICT // FLOATING RUINS',
    blurb: 'Disappearing platforms and electric fields.',
    description:
      'A null district folded between the sector relays. Structures float without support, platforms phase out of existence and the core memory leaks as violet energy.',
    briefing:
      "The corrupted district isn't on any map. The core's memory is bleeding into reality here. Follow the unstable relays and keep moving.",
    story: 'This district is where the corrupted core data went. It is rebuilding the world wrong.',
    mechanics: ['PHASING PLATFORMS', 'TELEPORT RELAYS', 'UNSTABLE ENERGY'],
    palette: {
      skyTop: 0x0a0518,
      skyBottom: 0x1a0b33,
      far: 0x140b2a,
      mid: 0x1d0f3a,
      near: 0x28154d,
      accent: 0x9d4dff,
      accent2: 0xff3dae,
      haze: 0x9d4dff,
      panel: 0x140b2a,
    },
    colorCss: '#9D4DFF',
    particles: {
      frequency: 170,
      lifespan: 5400,
      speedY: { min: -34, max: -4 },
      speedX: { min: -16, max: 16 },
      scale: { start: 0.36, end: 0 },
      alpha: { start: 0.55, end: 0 },
      tint: [0x9d4dff, 0xff3dae, 0xc9a3ff],
      blend: 'ADD',
    },
    music: 'shadow',
  },
  {
    id: 5,
    key: 'core',
    name: 'CYBER CORE',
    subtitle: 'CENTRAL REACTOR',
    environment: 'REACTOR CHAMBER // ENERGY CONDUIT SPINE',
    blurb: 'Every mechanic combined. The final escape.',
    description:
      'The central reactor. Every sector was a ring of this chamber: valley relay, factory line, cold storage and null district all fed it. The overload has begun.',
    briefing:
      'All five sector relays converge here. The corruption started in this chamber. Restore the core or the overload takes the whole grid.',
    story: 'The journey was never an escape. UNIT-07 has been carrying the core home.',
    mechanics: ['ORBITING LASERS', 'ENERGY FIELDS', 'FINAL OVERLOAD'],
    palette: {
      skyTop: 0x120309,
      skyBottom: 0x2a0a1c,
      far: 0x230a18,
      mid: 0x331026,
      near: 0x431533,
      accent: 0xff3dae,
      accent2: 0x39e8ff,
      haze: 0xff3dae,
      panel: 0x230a18,
    },
    colorCss: '#FF3DAE',
    particles: {
      frequency: 120,
      lifespan: 4200,
      speedY: { min: -70, max: -18 },
      speedX: { min: -24, max: 24 },
      scale: { start: 0.4, end: 0 },
      alpha: { start: 0.8, end: 0 },
      tint: [0xff3dae, 0xff9f43, 0x39e8ff],
      blend: 'ADD',
    },
    music: 'core',
  },
];

export const SECTOR_COUNT = SECTORS.length;

/** 1-based world number -> sector definition. */
export function getSectorByWorld(worldNumber) {
  return SECTORS.find((sector) => sector.id === worldNumber) || SECTORS[0];
}

/** Stable texture keys so art and scene code can never disagree. */
export function sectorArt(sectorId) {
  return {
    sky: `bg-sky-s${sectorId}`,
    far: `bg-far-s${sectorId}`,
    mid: `bg-mid-s${sectorId}`,
    near: `bg-near-s${sectorId}`,
    preview: `sector-preview-s${sectorId}`,
    platform: `plat-s${sectorId}`,
    moving: `plat-mov-s${sectorId}`,
    vanishing: `plat-vanish-s${sectorId}`,
    spike: `spike-s${sectorId}`,
    decor: `decor-s${sectorId}`,
  };
}
