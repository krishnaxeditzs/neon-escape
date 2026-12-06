/**
 * Procedural texture factory.
 * Every visual in NEON ESCAPE is drawn with Phaser Graphics and baked to a
 * texture at boot, so the project ships without external image dependencies
 * and never shows a broken asset.
 */

import Phaser from 'phaser';
import { PALETTE, WORLD_WIDTH, WORLD_HEIGHT } from '../config/gameConfig.js';
import { SECTORS } from '../levels/sectorThemes.js';

const WORLD_ACCENTS = [0x43ffb0, 0x39e8ff, 0x367bff, 0x9d4dff, 0xff3dae];

function tex(scene, key, width, height, draw) {
  const g = scene.make.graphics({ x: 0, y: 0, add: false });
  draw(g);
  g.generateTexture(key, width, height);
  g.destroy();
}

function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function starPoints(cx, cy, outer, inner, points = 5) {
  const result = [];
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (Math.PI / points) * i - Math.PI / 2;
    result.push({ x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius });
  }
  return result;
}

// -------------------------------------------------------------- robot art ---
function drawRobot(g, options = {}) {
  const bob = options.bob ?? 0;
  const legL = options.legL ?? 0;
  const legR = options.legR ?? 0;
  const armY = options.armY ?? 0;
  const visor = options.visor ?? PALETTE.cyan;
  const cy = 22 + bob;

  // Soft energy halo.
  g.fillStyle(0x39e8ff, 0.05);
  g.fillCircle(32, 38, 31);
  g.fillStyle(0x39e8ff, 0.05);
  g.fillCircle(32, 38, 24);
  g.fillStyle(0x367bff, 0.06);
  g.fillCircle(32, 40, 16);

  // Back arm (behind torso).
  g.fillStyle(0x131a33, 1);
  g.fillRoundedRect(45, cy + 16 + armY, 6, 15, 3);
  g.fillStyle(0x367bff, 0.5);
  g.fillRect(46, cy + 17 + armY, 2, 7);

  // Legs.
  g.fillStyle(0x1b2444, 1);
  g.fillRoundedRect(23 + legL, cy + 33, 8, 11, 3);
  g.fillRoundedRect(33 + legR, cy + 33, 8, 11, 3);
  g.fillStyle(0x2c3a63, 1);
  g.fillRoundedRect(21 + legL, cy + 42, 11, 5, 2);
  g.fillRoundedRect(32 + legR, cy + 42, 11, 5, 2);
  // Leg energy strips.
  g.fillStyle(visor, 0.8);
  g.fillRect(24 + legL, cy + 36, 2, 5);
  g.fillRect(34 + legR, cy + 36, 2, 5);

  // Torso shell.
  g.fillStyle(0x0e1430, 1);
  g.fillRoundedRect(19, cy + 13, 26, 21, 6);
  g.lineStyle(1.5, 0x367bff, 0.8);
  g.strokeRoundedRect(19, cy + 13, 26, 21, 6);
  // Shoulder plates.
  g.fillStyle(0x232d4d, 1);
  g.fillRoundedRect(15, cy + 14, 6, 8, 2);
  g.fillRoundedRect(43, cy + 14, 6, 8, 2);
  g.fillStyle(0x39e8ff, 0.5);
  g.fillRect(16, cy + 16, 2, 4);
  g.fillRect(45, cy + 16, 2, 4);

  // Chest core.
  g.fillStyle(0x39e8ff, 0.16);
  g.fillCircle(32, cy + 23, 8);
  g.fillStyle(0x39e8ff, 0.55);
  g.fillCircle(32, cy + 23, 4.5);
  g.fillStyle(0xeaf7ff, 0.95);
  g.fillCircle(32, cy + 23, 2.2);

  // Torso detail lines.
  g.lineStyle(1, 0x9d4dff, 0.55);
  g.lineBetween(23, cy + 30, 28, cy + 30);
  g.lineStyle(1, 0x39e8ff, 0.4);
  g.lineBetween(37, cy + 30, 41, cy + 30);

  // Neck.
  g.fillStyle(0x232d4d, 1);
  g.fillRect(28, cy + 10, 8, 5);

  // Head shell.
  g.fillStyle(0x111731, 1);
  g.fillCircle(32, cy, 13);
  g.lineStyle(2, 0x2e3a63, 1);
  g.strokeCircle(32, cy, 13);
  g.fillStyle(0x18213c, 1);
  g.fillCircle(32, cy - 1, 10.5);

  // Ear pods.
  g.fillStyle(0x232d4d, 1);
  g.fillCircle(19, cy, 3.4);
  g.fillCircle(45, cy, 3.4);
  g.fillStyle(visor, 0.85);
  g.fillCircle(19, cy, 1.4);
  g.fillCircle(45, cy, 1.4);

  // Visor with inner highlight.
  g.fillStyle(0x071022, 1);
  g.fillRoundedRect(21, cy - 5, 22, 10, 4);
  g.fillStyle(visor, 0.95);
  g.fillRoundedRect(22.5, cy - 3.5, 19, 7, 3);
  g.fillStyle(0xeaf7ff, 0.9);
  g.fillRoundedRect(25, cy - 2, 8, 2, 1);
  g.fillStyle(visor, 0.35);
  g.fillRoundedRect(24, cy + 1, 15, 1.5, 0.75);

  // Antenna.
  g.lineStyle(2, 0x367bff, 0.9);
  g.lineBetween(32, cy - 12, 32, cy - 19);
  g.fillStyle(PALETTE.magenta, 0.95);
  g.fillCircle(32, cy - 20, 2.4);

  // Front arm.
  g.fillStyle(0x1b2444, 1);
  g.fillRoundedRect(14, cy + 16 - armY, 6, 15, 3);
  g.fillStyle(visor, 0.65);
  g.fillRect(15, cy + 18 - armY, 2, 7);

  // Ground contact glow.
  g.fillStyle(0x39e8ff, 0.07);
  g.fillEllipse(32, 69, 34, 6);
}

function createRobotTextures(scene) {
  const poses = {
    'idle-0': { bob: 0 },
    'idle-1': { bob: 1.2, armY: 0.6 },
    'run-0': { bob: 0, legL: -3, legR: 3, armY: 1 },
    'run-1': { bob: -2, legL: 0, legR: 0, armY: 0 },
    'run-2': { bob: 0, legL: 3, legR: -3, armY: -1 },
    'run-3': { bob: -2, legL: 0, legR: 0, armY: 0 },
    'jump-0': { bob: -1, legL: -2, legR: 2, armY: 5 },
    'double-0': { bob: -2, legL: 3, legR: -3, armY: 7, visor: PALETTE.purple },
    'fall-0': { bob: 0, legL: -1, legR: 1, armY: -3 },
    'dash-0': { bob: 1, legL: -3, legR: -1, armY: 4, visor: PALETTE.white },
    'hurt-0': { bob: 2, legL: 2, legR: -2, armY: 1, visor: PALETTE.red },
  };
  Object.entries(poses).forEach(([name, opts]) => {
    tex(scene, `robot-${name}`, 64, 72, (g) => drawRobot(g, opts));
  });
}

function createAnimations(scene) {
  const add = (key, frames, frameRate, repeat = -1) => {
    if (scene.anims.exists(key)) return;
    scene.anims.create({
      key,
      frames: frames.map((frame) => ({ key: frame })),
      frameRate,
      repeat,
    });
  };
  add('hero-idle', ['robot-idle-0', 'robot-idle-1'], 2.5);
  add('hero-run', ['robot-run-0', 'robot-run-1', 'robot-run-2', 'robot-run-3'], 14);
  add('hero-jump', ['robot-jump-0'], 1, 0);
  add('hero-double', ['robot-double-0'], 1, 0);
  add('hero-fall', ['robot-fall-0'], 1, 0);
  add('hero-dash', ['robot-dash-0'], 1, 0);
  add('hero-hurt', ['robot-hurt-0'], 1, 0);
}

// ------------------------------------------------------------ environment ---
function createBackdrops(scene) {
  // Sky gradient with a neon horizon glow.
  tex(scene, 'bg-sky', WORLD_WIDTH, WORLD_HEIGHT, (g) => {
    const top = { r: 8, g: 11, b: 24 };
    const bottom = { r: 18, g: 24, b: 52 };
    for (let y = 0; y < WORLD_HEIGHT; y += 4) {
      const t = y / WORLD_HEIGHT;
      const r = Math.round(top.r + (bottom.r - top.r) * t);
      const gr = Math.round(top.g + (bottom.g - top.g) * t);
      const b = Math.round(top.b + (bottom.b - top.b) * t);
      g.fillStyle((r << 16) | (gr << 8) | b, 1);
      g.fillRect(0, y, WORLD_WIDTH, 4);
    }
    g.fillStyle(0x39e8ff, 0.1);
    g.fillEllipse(WORLD_WIDTH * 0.5, 560, 900, 240);
    g.fillStyle(0x9d4dff, 0.08);
    g.fillEllipse(WORLD_WIDTH * 0.2, 500, 700, 200);
    g.fillStyle(0xff3dae, 0.05);
    g.fillEllipse(WORLD_WIDTH * 0.82, 520, 600, 180);
  });

  // Far skyline.
  tex(scene, 'bg-far', WORLD_WIDTH, 420, (g) => {
    const rand = seeded(1337);
    g.fillStyle(0x0b1024, 1);
    g.fillRect(0, 0, WORLD_WIDTH, 420);
    let x = 0;
    while (x < WORLD_WIDTH) {
      const w = 42 + rand() * 70;
      const h = 90 + rand() * 220;
      const y = 420 - h;
      g.fillStyle(0x0d1530, 1);
      g.fillRect(x, y, w, h);
      g.fillStyle(0x16224a, 0.7);
      g.fillRect(x + 2, y, w - 4, 3);
      const cols = Math.floor(w / 14);
      const rows = Math.floor(h / 22);
      for (let c = 0; c < cols; c += 1) {
        for (let r = 0; r < rows; r += 1) {
          if (rand() > 0.82) {
            g.fillStyle(rand() > 0.6 ? 0x39e8ff : 0x367bff, 0.35 + rand() * 0.35);
            g.fillRect(x + 6 + c * 14, y + 12 + r * 22, 3, 6);
          }
        }
      }
      x += w + 6 + rand() * 18;
    }
  });

  // Midground towers with neon signage.
  tex(scene, 'bg-mid', WORLD_WIDTH, 460, (g) => {
    const rand = seeded(90210);
    g.fillStyle(0x101834, 1);
    let x = -20;
    while (x < WORLD_WIDTH) {
      const w = 70 + rand() * 90;
      const h = 140 + rand() * 280;
      const y = 460 - h;
      g.fillStyle(0x111a38, 1);
      g.fillRect(x, y, w, h);
      g.fillStyle(0x0d1430, 1);
      g.fillRect(x, y, w, 6);
      g.lineStyle(1, 0x2a3a63, 0.7);
      g.strokeRect(x, y, w, h);
      // Antenna.
      if (rand() > 0.55) {
        g.lineStyle(2, 0x2a3a63, 1);
        g.lineBetween(x + w * 0.5, y, x + w * 0.5, y - 30);
        g.fillStyle(0xff3dae, 0.8);
        g.fillCircle(x + w * 0.5, y - 30, 2);
      }
      // Neon bands.
      const bands = Math.floor(rand() * 3);
      for (let b = 0; b < bands; b += 1) {
        const color = [0x39e8ff, 0x9d4dff, 0xff3dae][Math.floor(rand() * 3)];
        g.fillStyle(color, 0.5);
        g.fillRect(x + 8, y + 24 + b * 40, w - 16, 3);
      }
      const cols = Math.floor((w - 16) / 16);
      const rows = Math.floor(h / 30);
      for (let c = 0; c < cols; c += 1) {
        for (let r = 1; r < rows; r += 1) {
          if (rand() > 0.7) {
            g.fillStyle(0x39e8ff, 0.18 + rand() * 0.22);
            g.fillRect(x + 8 + c * 16, y + 18 + r * 30, 5, 8);
          }
        }
      }
      x += w + 10 + rand() * 22;
    }
  });

  // Foreground fog band.
  tex(scene, 'bg-near', WORLD_WIDTH, 160, (g) => {
    for (let i = 0; i < 16; i += 1) {
      const rand = seeded(400 + i);
      const x = rand() * WORLD_WIDTH;
      const y = 40 + rand() * 100;
      g.fillStyle(i % 2 ? 0x39e8ff : 0x9d4dff, 0.03 + rand() * 0.03);
      g.fillEllipse(x, y, 240 + rand() * 320, 34 + rand() * 40);
    }
  });

  // Faint grid used on menus.
  tex(scene, 'grid-tile', 128, 128, (g) => {
    g.fillStyle(0x39e8ff, 0.03);
    g.fillRect(0, 0, 128, 1);
    g.fillRect(0, 0, 1, 128);
    g.fillStyle(0x9d4dff, 0.02);
    g.fillRect(0, 64, 128, 1);
    g.fillRect(64, 0, 1, 128);
  });
}

function createPlatformTextures(scene) {
  WORLD_ACCENTS.forEach((accent, index) => {
    tex(scene, `plat-tile-${index + 1}`, 32, 32, (g) => {
      g.fillStyle(0x0d1330, 1);
      g.fillRect(0, 0, 32, 32);
      g.fillStyle(0x121a3d, 1);
      g.fillRect(2, 4, 28, 26);
      g.fillStyle(accent, 0.9);
      g.fillRect(0, 0, 32, 3);
      g.fillStyle(0xffffff, 0.5);
      g.fillRect(0, 0, 32, 1);
      g.fillStyle(accent, 0.16);
      g.fillRect(0, 4, 32, 5);
      g.fillStyle(0x1c2648, 1);
      g.fillRect(0, 29, 32, 3);
      g.fillStyle(accent, 0.22);
      g.fillRect(6, 14, 6, 2);
      g.fillRect(20, 22, 7, 2);
      g.lineStyle(1, accent, 0.14);
      g.lineBetween(29, 4, 29, 28);
    });
  });

  tex(scene, 'plat-mov-tile', 32, 32, (g) => {
    g.fillStyle(0x101a36, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0x18244d, 1);
    g.fillRect(2, 4, 28, 26);
    g.fillStyle(0x9d4dff, 0.95);
    g.fillRect(0, 0, 32, 3);
    g.fillStyle(0xffffff, 0.6);
    g.fillRect(0, 0, 32, 1);
    g.fillStyle(0x39e8ff, 0.5);
    g.fillRect(6, 14, 20, 2);
    g.fillStyle(0xff3dae, 0.4);
    g.fillRect(6, 20, 12, 2);
    g.lineStyle(1, 0x9d4dff, 0.5);
    g.strokeRect(2.5, 4.5, 27, 25);
  });

  tex(scene, 'plat-vanish-tile', 32, 32, (g) => {
    g.fillStyle(0x130f2c, 1);
    g.fillRect(0, 0, 32, 32);
    g.fillStyle(0x1a1440, 1);
    g.fillRect(2, 4, 28, 26);
    g.fillStyle(0xff3dae, 0.9);
    g.fillRect(0, 0, 32, 3);
    g.fillStyle(0xffffff, 0.4);
    g.fillRect(0, 0, 32, 1);
    g.lineStyle(1, 0xff3dae, 0.4);
    g.lineBetween(6, 10, 16, 20);
    g.lineBetween(16, 20, 26, 10);
  });
}

function createGameplayTextures(scene) {
  // Generic pixel + particle dot.
  tex(scene, 'pixel', 4, 4, (g) => {
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 4, 4);
  });
  tex(scene, 'dot', 16, 16, (g) => {
    g.fillStyle(0xffffff, 0.12);
    g.fillCircle(8, 8, 8);
    g.fillStyle(0xffffff, 0.35);
    g.fillCircle(8, 8, 5);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(8, 8, 2.4);
  });

  // Special energy orb.
  tex(scene, 'orb-special', 52, 52, (g) => {
    g.fillStyle(0x39e8ff, 0.08);
    g.fillCircle(26, 26, 26);
    g.fillStyle(0x9d4dff, 0.14);
    g.fillCircle(26, 26, 20);
    g.lineStyle(2, 0x39e8ff, 0.9);
    g.strokeCircle(26, 26, 13);
    g.lineStyle(1, 0xffffff, 0.7);
    g.strokeCircle(26, 26, 16);
    g.fillStyle(0x0a1330, 1);
    g.fillCircle(26, 26, 11);
    g.fillStyle(0x9d4dff, 0.55);
    g.fillCircle(26, 26, 8);
    g.fillStyle(0x39e8ff, 0.95);
    g.fillCircle(26, 26, 5);
    g.fillStyle(0xeaf7ff, 1);
    g.fillCircle(24, 24, 2.4);
    g.lineStyle(1.5, 0xff3dae, 0.9);
    g.beginPath();
    g.arc(26, 26, 18, 0.4, 1.9);
    g.strokePath();
  });

  // Regular energy fragment.
  tex(scene, 'orb-energy', 26, 26, (g) => {
    g.fillStyle(0x43ffb0, 0.13);
    g.fillCircle(13, 13, 13);
    g.lineStyle(1.5, 0x43ffb0, 0.85);
    g.strokeCircle(13, 13, 7.5);
    g.fillStyle(0x43ffb0, 0.9);
    g.fillCircle(13, 13, 3.6);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(12, 12, 1.5);
  });

  // Spikes.
  tex(scene, 'spike', 48, 28, (g) => {
    g.fillStyle(0xff3dae, 0.12);
    g.fillRect(0, 4, 48, 24);
    g.fillStyle(0x1a1030, 1);
    g.fillRect(0, 18, 48, 10);
    g.fillStyle(0xff416d, 0.5);
    g.fillRect(0, 20, 48, 2);
    for (let i = 0; i < 3; i += 1) {
      const x = i * 16;
      g.fillStyle(0x2a1030, 1);
      g.fillTriangle(x + 2, 22, x + 8, 4, x + 14, 22);
      g.fillStyle(0xff416d, 1);
      g.fillTriangle(x + 6, 22, x + 8, 5, x + 11, 22);
      g.fillStyle(0xffb0c4, 0.95);
      g.fillTriangle(x + 7.5, 10, x + 8, 5, x + 9, 10);
    }
    g.fillStyle(0x9d4dff, 0.3);
    g.fillRect(0, 22, 48, 2);
  });

  // Checkpoint beacon (off / on).
  const drawBeacon = (active) => (g) => {
    const color = active ? 0x43ffb0 : 0x2b3560;
    g.fillStyle(color, active ? 0.16 : 0.06);
    g.fillCircle(22, 26, 22);
    g.fillStyle(0x121a38, 1);
    g.fillRoundedRect(6, 88, 32, 12, 4);
    g.fillStyle(color, active ? 0.9 : 0.3);
    g.fillRect(20, 30, 4, 60);
    g.lineStyle(2, color, active ? 1 : 0.5);
    g.strokeCircle(22, 24, 13);
    g.fillStyle(active ? 0x43ffb0 : 0x101733, 0.9);
    g.fillCircle(22, 24, 7);
    if (active) {
      g.fillStyle(0xffffff, 0.95);
      g.fillCircle(22, 24, 3);
      g.lineStyle(1.5, 0x43ffb0, 0.7);
      g.strokeCircle(22, 24, 18);
      g.fillStyle(0x43ffb0, 0.5);
      g.fillRect(8, 86, 28, 2);
    }
  };
  tex(scene, 'checkpoint-off', 44, 104, drawBeacon(false));
  tex(scene, 'checkpoint-on', 44, 104, drawBeacon(true));

  // Portal body.
  tex(scene, 'portal', 160, 200, (g) => {
    g.fillStyle(0x39e8ff, 0.06);
    g.fillEllipse(80, 100, 160, 200);
    g.fillStyle(0x9d4dff, 0.1);
    g.fillEllipse(80, 100, 130, 170);
    g.lineStyle(3, 0x39e8ff, 0.85);
    g.strokeEllipse(80, 100, 118, 168);
    g.lineStyle(1, 0x9d4dff, 0.8);
    g.strokeEllipse(80, 100, 104, 152);
    g.fillStyle(0x050a18, 0.92);
    g.fillEllipse(80, 100, 96, 144);
    g.fillStyle(0x0a1b3f, 0.9);
    g.fillEllipse(80, 100, 78, 122);
    g.fillStyle(0x123a72, 0.85);
    g.fillEllipse(80, 100, 54, 88);
    g.fillStyle(0x39e8ff, 0.55);
    g.fillEllipse(80, 100, 28, 48);
    g.fillStyle(0xeaf7ff, 0.8);
    g.fillEllipse(80, 100, 10, 20);
    // Base pad.
    g.fillStyle(0x121a38, 1);
    g.fillRoundedRect(38, 182, 84, 14, 5);
    g.fillStyle(0x39e8ff, 0.7);
    g.fillRect(44, 184, 72, 2);
    g.fillStyle(0xff3dae, 0.5);
    g.fillRect(52, 190, 56, 2);
  });

  tex(scene, 'portal-ring', 160, 200, (g) => {
    g.lineStyle(2, 0x39e8ff, 0.9);
    g.beginPath();
    g.arc(80, 100, 66, 0.2, 1.4);
    g.strokePath();
    g.lineStyle(2, 0xff3dae, 0.8);
    g.beginPath();
    g.arc(80, 100, 74, 2.1, 3.2);
    g.strokePath();
    g.lineStyle(1.5, 0x43ffb0, 0.7);
    g.beginPath();
    g.arc(80, 100, 56, 4.0, 5.2);
    g.strokePath();
    for (let i = 0; i < 8; i += 1) {
      const angle = (i / 8) * Math.PI * 2;
      g.fillStyle(i % 2 ? 0x39e8ff : 0x9d4dff, 0.85);
      g.fillCircle(80 + Math.cos(angle) * 52, 100 + Math.sin(angle) * 76, 2);
    }
  });

  // Shield bubble.
  tex(scene, 'shield-bubble', 104, 104, (g) => {
    g.fillStyle(0x39e8ff, 0.08);
    g.fillCircle(52, 52, 50);
    g.lineStyle(2, 0x39e8ff, 0.75);
    g.strokeCircle(52, 52, 42);
    g.lineStyle(1, 0xeaf7ff, 0.5);
    g.strokeCircle(52, 52, 36);
    g.fillStyle(0x39e8ff, 0.18);
    g.fillCircle(38, 34, 8);
    g.fillStyle(0xffffff, 0.25);
    g.fillCircle(36, 32, 3);
    g.lineStyle(1.5, 0x43ffb0, 0.6);
    g.beginPath();
    g.arc(52, 52, 42, -0.4, 0.7);
    g.strokePath();
  });

  // Electric hazard.
  tex(scene, 'electric', 84, 84, (g) => {
    g.fillStyle(0x9d4dff, 0.12);
    g.fillCircle(42, 42, 40);
    g.fillStyle(0x39e8ff, 0.18);
    g.fillCircle(42, 42, 26);
    g.fillStyle(0x0a1330, 1);
    g.fillCircle(42, 42, 17);
    g.lineStyle(2, 0x39e8ff, 1);
    g.strokeCircle(42, 42, 17);
    g.fillStyle(0xeaf7ff, 0.95);
    g.fillCircle(42, 42, 6);
    for (let i = 0; i < 6; i += 1) {
      const angle = (i / 6) * Math.PI * 2;
      const x1 = 42 + Math.cos(angle) * 19;
      const y1 = 42 + Math.sin(angle) * 19;
      const x2 = 42 + Math.cos(angle + 0.35) * 30;
      const y2 = 42 + Math.sin(angle + 0.35) * 30;
      g.lineStyle(2, i % 2 ? 0x9d4dff : 0x39e8ff, 0.9);
      g.beginPath();
      g.moveTo(x1, y1);
      g.lineTo((x1 + x2) / 2 + 3, (y1 + y2) / 2);
      g.lineTo(x2, y2);
      g.strokePath();
    }
  });

  tex(scene, 'laser-node', 30, 30, (g) => {
    g.fillStyle(0x1a1030, 1);
    g.fillCircle(15, 15, 12);
    g.lineStyle(2, 0xff416d, 0.95);
    g.strokeCircle(15, 15, 11);
    g.fillStyle(0xff416d, 0.85);
    g.fillCircle(15, 15, 4);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(15, 15, 1.8);
  });

  // Star icon.
  tex(scene, 'star', 44, 44, (g) => {
    g.fillStyle(0x39e8ff, 0.15);
    g.fillCircle(22, 22, 21);
    g.fillStyle(0x9d4dff, 0.3);
    g.fillPoints(starPoints(22, 23, 20, 8), true);
    g.fillStyle(0xffd76a, 1);
    g.fillPoints(starPoints(22, 21, 16, 6.6), true);
    g.fillStyle(0xeaf7ff, 0.95);
    g.fillPoints(starPoints(22, 20, 9, 3.8), true);
  });

  tex(scene, 'lock', 34, 34, (g) => {
    g.fillStyle(0x39e8ff, 0.1);
    g.fillCircle(17, 17, 16);
    g.lineStyle(2, 0x4a5680, 1);
    g.strokeRoundedRect(9, 15, 16, 12, 3);
    g.beginPath();
    g.arc(17, 15, 5, Math.PI, 0);
    g.strokePath();
    g.fillStyle(0x4a5680, 1);
    g.fillRect(16, 20, 2, 3);
  });
}

function createPowerupTextures(scene) {
  const base = (g, color) => {
    g.fillStyle(color, 0.14);
    g.fillCircle(20, 20, 20);
    g.fillStyle(0x0a1128, 0.95);
    g.fillRoundedRect(4, 4, 32, 32, 9);
    g.lineStyle(1.5, color, 0.9);
    g.strokeRoundedRect(4, 4, 32, 32, 9);
  };

  tex(scene, 'pu-shield', 40, 40, (g) => {
    base(g, 0x39e8ff);
    g.lineStyle(2, 0x39e8ff, 1);
    g.beginPath();
    g.moveTo(20, 10);
    g.lineTo(28, 14);
    g.lineTo(27, 24);
    g.lineTo(20, 30);
    g.lineTo(13, 24);
    g.lineTo(12, 14);
    g.closePath();
    g.strokePath();
    g.fillStyle(0x39e8ff, 0.55);
    g.fillCircle(20, 20, 3);
  });

  tex(scene, 'pu-speed', 40, 40, (g) => {
    base(g, 0x43ffb0);
    g.fillStyle(0x43ffb0, 1);
    g.fillPoints(
      [
        { x: 22, y: 9 },
        { x: 13, y: 22 },
        { x: 19, y: 22 },
        { x: 17, y: 31 },
        { x: 27, y: 18 },
        { x: 21, y: 18 },
      ],
      true
    );
  });

  tex(scene, 'pu-air', 40, 40, (g) => {
    base(g, 0x9d4dff);
    g.lineStyle(2.4, 0x9d4dff, 1);
    g.beginPath();
    g.moveTo(13, 22);
    g.lineTo(20, 14);
    g.lineTo(27, 22);
    g.strokePath();
    g.lineStyle(2, 0x39e8ff, 0.9);
    g.beginPath();
    g.moveTo(13, 29);
    g.lineTo(20, 21);
    g.lineTo(27, 29);
    g.strokePath();
  });

  tex(scene, 'pu-magnet', 40, 40, (g) => {
    base(g, 0xff3dae);
    g.lineStyle(3.5, 0xff3dae, 1);
    g.beginPath();
    g.arc(20, 20, 8, Math.PI * 0.95, Math.PI * 2.05);
    g.strokePath();
    g.fillStyle(0x39e8ff, 1);
    g.fillRect(9, 20, 6, 6);
    g.fillStyle(0x43ffb0, 1);
    g.fillRect(25, 20, 6, 6);
  });
}

// ------------------------------------------------------- sector themes ---
const mixColor = (a, b, t) => {
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | bl;
};

/** Sector sky: gradient plus a distinct celestial motif per environment. */
function drawSectorSky(g, sector) {
  const p = sector.palette;
  const W = WORLD_WIDTH;
  const H = WORLD_HEIGHT;

  for (let y = 0; y < H; y += 4) {
    g.fillStyle(mixColor(p.skyTop, p.skyBottom, y / H), 1);
    g.fillRect(0, y, W, 4);
  }

  if (sector.key === 'valley') {
    g.fillStyle(0xd8fff2, 0.05);
    g.fillCircle(W * 0.7, 180, 190);
    g.fillStyle(0xb8ffe6, 0.13);
    g.fillCircle(W * 0.7, 180, 92);
    for (let i = 0; i < 6; i += 1) {
      g.fillStyle(i % 2 ? p.accent : p.accent2, 0.03);
      g.fillEllipse(160 + i * 214, 240 + i * 26, 520, 108);
    }
    g.fillStyle(p.accent, 0.06);
    g.fillEllipse(W * 0.45, H - 30, 1500, 260);
  } else if (sector.key === 'factory') {
    g.fillStyle(p.accent2, 0.12);
    g.fillEllipse(W * 0.62, H - 60, 1300, 320);
    g.fillStyle(p.accent2, 0.06);
    g.fillRect(0, H - 250, W, 250);
    for (let i = 0; i < 7; i += 1) {
      g.fillStyle(p.accent, 0.05);
      g.fillEllipse(80 + i * 190, 120 + (i % 3) * 46, 320, 90);
    }
  } else if (sector.key === 'frozen') {
    for (let i = 0; i < 90; i += 1) {
      const rand = seeded(700 + i);
      g.fillStyle(0xffffff, 0.16 + rand() * 0.5);
      g.fillCircle(rand() * W, rand() * H * 0.55, 0.8 + rand() * 1.5);
    }
    for (let i = 0; i < 5; i += 1) {
      g.fillStyle(i % 2 ? p.accent2 : p.accent, 0.05);
      g.fillEllipse(220 + i * 230, 200 + (i % 3) * 40, 600, 130);
    }
  } else if (sector.key === 'shadow') {
    g.fillStyle(0x2a0f4d, 0.5);
    g.fillCircle(W * 0.26, 190, 150);
    g.fillStyle(p.accent2, 0.16);
    g.fillCircle(W * 0.26, 190, 108);
    g.fillStyle(0x0a0518, 0.9);
    g.fillCircle(W * 0.29, 176, 96);
    for (let i = 0; i < 8; i += 1) {
      g.fillStyle(i % 2 ? p.accent : p.accent2, 0.035);
      g.fillEllipse(120 + i * 165, 300 + (i % 4) * 46, 420, 120);
    }
  } else {
    g.fillStyle(p.accent, 0.14);
    g.fillCircle(W * 0.5, 260, 260);
    g.fillStyle(p.accent2, 0.1);
    g.fillCircle(W * 0.5, 260, 150);
    g.fillStyle(0xfff2f8, 0.08);
    g.fillCircle(W * 0.5, 260, 70);
    for (let i = 0; i < 6; i += 1) {
      g.fillStyle(p.accent, 0.05);
      g.fillEllipse(180 + i * 200, 420 + (i % 3) * 60, 480, 140);
    }
  }
}

/** Distant silhouette layer, 420px tall. */
function drawSectorFar(g, sector) {
  const p = sector.palette;
  const rand = seeded(sector.id * 811 + 7);
  const W = WORLD_WIDTH;
  const H = 420;
  g.fillStyle(p.far, 1);
  g.fillRect(0, 0, W, H);

  if (sector.key === 'valley') {
    for (let i = 0; i < 9; i += 1) {
      g.fillStyle(mixColor(p.far, p.accent, 0.06), 1);
      g.fillEllipse(rand() * W, H - 30 - rand() * 40, 320 + rand() * 320, 150 + rand() * 120);
    }
    for (let i = 0; i < 26; i += 1) {
      const x = rand() * W;
      const h = 90 + rand() * 180;
      g.fillStyle(0x061c17, 1);
      g.fillRect(x, H - h, 8, h);
      g.fillStyle(p.accent, 0.07);
      g.fillEllipse(x + 4, H - h, 90 + rand() * 70, 60 + rand() * 40);
    }
  } else if (sector.key === 'factory') {
    let x = 0;
    while (x < W) {
      const w = 70 + rand() * 90;
      const h = 100 + rand() * 240;
      g.fillStyle(0x0d1729, 1);
      g.fillRect(x, H - h, w, h);
      g.fillStyle(p.accent2, 0.1);
      g.fillRect(x + 4, H - h, w - 8, 3);
      if (rand() > 0.4) g.fillRect(x + w * 0.55, H - h - 34, 10, 34);
      for (let wy = H - h + 16; wy < H - 20; wy += 26) {
        if (rand() > 0.55) {
          g.fillStyle(rand() > 0.5 ? p.accent : p.accent2, 0.18);
          g.fillRect(x + 10, wy, 8, 6);
        }
      }
      x += w + 8 + rand() * 16;
    }
  } else if (sector.key === 'frozen') {
    for (let i = 0; i < 11; i += 1) {
      const x = i * 128 - 40;
      const peak = 150 + rand() * 240;
      g.fillStyle(mixColor(p.far, 0xffffff, 0.05 + rand() * 0.05), 1);
      g.fillTriangle(x, H, x + 90 + rand() * 60, H - peak, x + 210, H);
      g.fillStyle(0xffffff, 0.1);
      g.fillTriangle(x + 80, H - peak + 30, x + 120, H - peak, x + 150, H - peak + 40);
    }
  } else if (sector.key === 'shadow') {
    for (let i = 0; i < 18; i += 1) {
      const x = rand() * W;
      const y = 60 + rand() * 240;
      const w = 40 + rand() * 110;
      const h = 16 + rand() * 34;
      g.fillStyle(mixColor(p.far, p.accent, 0.06 + rand() * 0.08), 1);
      g.fillRect(x, y, w, h);
      g.lineStyle(1, p.accent, 0.14);
      g.strokeRect(x, y, w, h);
    }
  } else {
    g.fillStyle(p.accent, 0.06);
    g.fillCircle(W * 0.5, H, 300);
    for (let i = 0; i < 12; i += 1) {
      const x = 40 + i * 104;
      const h = 120 + rand() * 220;
      g.fillStyle(0x1c0714, 1);
      g.fillRect(x, H - h, 46, h);
      g.fillStyle(p.accent, 0.1);
      g.fillRect(x + 6, H - h + 8, 4, h - 20);
      g.fillStyle(p.accent2, 0.08);
      g.fillRect(x + 34, H - h + 8, 4, h - 20);
    }
  }
}

/** Midground structure layer, 460px tall. */
function drawSectorMid(g, sector) {
  const p = sector.palette;
  const rand = seeded(sector.id * 4421 + 3);
  const W = WORLD_WIDTH;
  const H = 460;

  if (sector.key === 'valley') {
    for (let i = 0; i < 7; i += 1) {
      const x = 60 + i * 190 + rand() * 60;
      const h = 200 + rand() * 200;
      g.fillStyle(0x08231d, 1);
      g.fillRect(x, H - h, 26 + rand() * 18, h);
      g.fillStyle(mixColor(p.mid, p.accent, 0.16), 1);
      g.fillEllipse(x + 20, H - h, 190 + rand() * 110, 120 + rand() * 60);
      g.fillStyle(p.accent, 0.1);
      g.fillEllipse(x + 20, H - h - 10, 120, 70);
    }
    for (let i = 0; i < 5; i += 1) {
      const x = 140 + i * 250 + rand() * 50;
      g.fillStyle(0x0a2a24, 1);
      g.fillRect(x, H - 170, 54, 170);
      g.fillStyle(p.accent2, 0.12);
      g.fillRect(x + 8, H - 160, 6, 120);
      g.fillRect(x + 38, H - 160, 6, 120);
    }
  } else if (sector.key === 'factory') {
    let x = -20;
    while (x < W) {
      const w = 96 + rand() * 80;
      const h = 170 + rand() * 250;
      g.fillStyle(0x111f36, 1);
      g.fillRect(x, H - h, w, h);
      g.fillStyle(0x0b1727, 1);
      g.fillRect(x, H - h, w, 8);
      g.lineStyle(1, 0x2b4763, 0.8);
      g.strokeRect(x, H - h, w, h);
      for (let b = 0; b < 3; b += 1) {
        g.fillStyle(b % 2 ? p.accent2 : p.accent, 0.35);
        g.fillRect(x + 10, H - h + 34 + b * 46, w - 20, 4);
      }
      g.fillStyle(0x1b2f4a, 1);
      g.fillRect(x + w - 26, H - h - 40, 14, 40);
      x += w + 12 + rand() * 18;
    }
  } else if (sector.key === 'frozen') {
    for (let i = 0; i < 9; i += 1) {
      const x = i * 150 - 30;
      const h = 180 + rand() * 230;
      g.fillStyle(mixColor(p.mid, 0xffffff, 0.05), 1);
      g.fillTriangle(x, H, x + 70, H - h, x + 150, H);
      g.fillStyle(0xdff3ff, 0.14);
      g.fillTriangle(x + 58, H - h + 40, x + 70, H - h, x + 92, H - h + 56);
      g.lineStyle(1, 0xbfe6ff, 0.16);
      g.lineBetween(x + 30, H, x + 70, H - h);
    }
    for (let i = 0; i < 4; i += 1) {
      const x = 180 + i * 320;
      g.fillStyle(0x0c1b3a, 1);
      g.fillRect(x, H - 120, 180, 120);
      g.fillStyle(p.accent2, 0.18);
      g.fillRect(x + 14, H - 104, 152, 8);
      g.fillStyle(p.accent, 0.12);
      g.fillRect(x + 24, H - 80, 36, 46);
    }
  } else if (sector.key === 'shadow') {
    for (let i = 0; i < 8; i += 1) {
      const x = 40 + i * 170 + rand() * 40;
      const h = 200 + rand() * 200;
      const y = H - h - rand() * 60;
      g.fillStyle(0x180b32, 1);
      g.fillRect(x, y, 60 + rand() * 40, h);
      g.lineStyle(1.5, p.accent, 0.24);
      g.strokeRect(x, y, 60, h);
      g.fillStyle(p.accent2, 0.16);
      g.fillRect(x + 12, y + 20, 6, 40);
      if (i % 2 === 0) {
        g.lineStyle(3, p.accent, 0.14);
        g.strokeCircle(x + 30, y - 34, 30);
      }
    }
  } else {
    for (let i = 0; i < 7; i += 1) {
      const x = 30 + i * 190;
      g.fillStyle(0x1e0714, 1);
      g.fillRect(x, 20, 84, H - 20);
      g.lineStyle(2, p.accent, 0.22);
      g.strokeRect(x, 20, 84, H - 20);
      g.fillStyle(p.accent2, 0.14);
      g.fillRect(x + 12, 40, 8, H - 80);
      g.fillStyle(p.accent, 0.18);
      g.fillRect(x + 62, 40, 6, H - 90);
      g.lineStyle(1, p.accent, 0.16);
      g.strokeCircle(x + 42, 150 + (i % 3) * 70, 52);
    }
  }
}

/** Foreground atmosphere band, 160px tall. */
function drawSectorNear(g, sector) {
  const p = sector.palette;
  const rand = seeded(sector.id * 91 + 17);
  const W = WORLD_WIDTH;
  for (let i = 0; i < 14; i += 1) {
    g.fillStyle(i % 2 ? p.accent : p.accent2, 0.035 + rand() * 0.03);
    g.fillEllipse(rand() * W, 40 + rand() * 100, 240 + rand() * 320, 34 + rand() * 40);
  }
  if (sector.key === 'valley') {
    for (let i = 0; i < 22; i += 1) {
      g.fillStyle(p.accent, 0.06 + rand() * 0.05);
      g.fillRect(rand() * W, 0, 2, 160);
    }
  } else if (sector.key === 'factory') {
    g.fillStyle(0x0c1526, 0.65);
    g.fillRect(0, 118, W, 42);
    g.fillStyle(p.accent2, 0.2);
    for (let i = 0; i < 12; i += 1) g.fillRect(i * 110 + 20, 130, 56, 4);
  } else if (sector.key === 'frozen') {
    for (let i = 0; i < 9; i += 1) {
      g.fillStyle(0xffffff, 0.08 + rand() * 0.06);
      g.fillEllipse(rand() * W, 120 + rand() * 30, 300 + rand() * 260, 60);
    }
  } else if (sector.key === 'shadow') {
    for (let i = 0; i < 10; i += 1) {
      g.fillStyle(p.accent2, 0.05 + rand() * 0.05);
      g.fillEllipse(rand() * W, 90 + rand() * 60, 220 + rand() * 240, 50);
    }
  } else {
    for (let i = 0; i < 11; i += 1) {
      g.fillStyle(i % 2 ? p.accent : p.accent2, 0.06 + rand() * 0.04);
      g.fillEllipse(rand() * W, 60 + rand() * 90, 260 + rand() * 300, 46);
    }
  }
}

/** Sector floor tile: shape language differs, not just the hue. */
function drawSectorPlatform(g, sector, variant) {
  const p = sector.palette;
  const base = variant === 'vanish' ? 0x150d22 : 0x0d1326;
  g.fillStyle(base, 1);
  g.fillRect(0, 0, 32, 32);

  if (sector.key === 'valley') {
    g.fillStyle(0x0a1d17, 1);
    g.fillRect(2, 7, 28, 23);
    g.fillStyle(p.accent, 0.85);
    g.fillRect(0, 0, 32, 3);
    g.fillStyle(0x9dffd0, 0.45);
    g.fillRect(0, 0, 32, 1);
    for (let i = 0; i < 4; i += 1) {
      g.fillStyle(p.accent, 0.18);
      g.fillEllipse(5 + i * 8, 9, 9, 6);
    }
    g.lineStyle(1, p.accent, 0.2);
    g.lineBetween(6, 14, 9, 24);
    g.lineBetween(24, 16, 21, 27);
  } else if (sector.key === 'factory') {
    g.fillStyle(0x16233a, 1);
    g.fillRect(1, 4, 30, 26);
    g.fillStyle(p.accent, 0.9);
    g.fillRect(0, 0, 32, 3);
    g.fillStyle(p.accent2, 0.55);
    g.fillRect(0, 28, 32, 3);
    for (let i = 0; i < 3; i += 1) {
      g.fillStyle(0x8fb6d8, 0.35);
      g.fillCircle(6 + i * 10, 10, 1.4);
    }
    g.lineStyle(1, 0x2f4a68, 0.9);
    g.strokeRect(4, 14, 24, 10);
  } else if (sector.key === 'frozen') {
    g.fillStyle(0x1a2c52, 1);
    g.fillRect(2, 6, 28, 24);
    g.fillStyle(0xdff3ff, 0.9);
    g.fillRect(0, 0, 32, 3);
    g.fillStyle(p.accent, 0.5);
    g.fillRect(0, 3, 32, 2);
    g.lineStyle(1, 0xbfe6ff, 0.3);
    g.lineBetween(7, 8, 13, 26);
    g.lineBetween(19, 8, 25, 27);
    g.fillStyle(0xffffff, 0.16);
    g.fillTriangle(4, 6, 12, 6, 8, 18);
  } else if (sector.key === 'shadow') {
    g.fillStyle(0x1c0f36, 1);
    g.fillRect(2, 6, 28, 24);
    g.fillStyle(p.accent, 0.8);
    g.fillRect(0, 0, 32, 2);
    g.lineStyle(1, p.accent2, 0.5);
    g.lineBetween(8, 6, 8, 30);
    g.lineBetween(24, 6, 24, 30);
    g.fillStyle(p.accent2, 0.3);
    g.fillRect(14, 12, 4, 4);
    g.fillStyle(p.accent, 0.22);
    g.fillRect(5, 18, 22, 2);
  } else {
    g.fillStyle(0x1d0a16, 1);
    g.fillRect(2, 4, 28, 26);
    g.fillStyle(p.accent, 0.95);
    g.fillRect(0, 0, 32, 3);
    g.fillStyle(p.accent2, 0.7);
    g.fillRect(0, 3, 32, 1);
    g.lineStyle(2, p.accent2, 0.28);
    g.strokeCircle(16, 18, 7);
    g.fillStyle(p.accent, 0.4);
    g.fillRect(14, 4, 3, 9);
    g.fillRect(14, 25, 3, 4);
  }

  if (variant === 'vanish') {
    g.fillStyle(0xff3dae, 0.22);
    g.fillRect(0, 0, 32, 32);
    g.lineStyle(1, 0xff3dae, 0.5);
    g.strokeRect(1, 1, 30, 30);
  }
}

/** Sector spike: thorns, saw teeth, ice shards, void shards, energy prongs. */
function drawSectorSpike(g, sector) {
  const p = sector.palette;
  if (sector.key === 'valley') {
    for (let i = 0; i < 4; i += 1) {
      g.fillStyle(0x1d5c46, 1);
      g.fillTriangle(i * 8, 28, i * 8 + 5, 2, i * 8 + 10, 28);
      g.fillStyle(p.accent, 0.6);
      g.fillTriangle(i * 8 + 4, 28, i * 8 + 5, 6, i * 8 + 7, 28);
    }
  } else if (sector.key === 'factory') {
    g.fillStyle(0x33404f, 1);
    g.fillRect(0, 22, 32, 6);
    for (let i = 0; i < 5; i += 1) {
      g.fillStyle(0x9fb3c8, 1);
      g.fillTriangle(i * 7, 24, i * 7 + 4, 4, i * 7 + 8, 24);
    }
    g.fillStyle(p.accent2, 0.5);
    g.fillRect(0, 20, 32, 2);
  } else if (sector.key === 'frozen') {
    for (let i = 0; i < 4; i += 1) {
      g.fillStyle(0xcfeaff, 0.95);
      g.fillTriangle(i * 8, 28, i * 8 + 5, 1, i * 8 + 11, 28);
      g.fillStyle(0x6ab4e0, 0.5);
      g.fillTriangle(i * 8 + 4, 28, i * 8 + 5, 8, i * 8 + 8, 28);
    }
  } else if (sector.key === 'shadow') {
    for (let i = 0; i < 4; i += 1) {
      g.fillStyle(0x2a1350, 1);
      g.fillTriangle(i * 8, 28, i * 8 + 5, 3, i * 8 + 10, 28);
      g.fillStyle(p.accent2, 0.55);
      g.fillTriangle(i * 8 + 4, 28, i * 8 + 5, 7, i * 8 + 7, 28);
    }
  } else {
    for (let i = 0; i < 4; i += 1) {
      g.fillStyle(0x3a1024, 1);
      g.fillTriangle(i * 8, 28, i * 8 + 5, 2, i * 8 + 10, 28);
      g.fillStyle(p.accent, 0.7);
      g.fillRect(i * 8 + 4, 8, 2, 16);
    }
  }
}

/** One silhouette decoration per sector, reused at several scales. */
function drawSectorDecor(g, sector) {
  const p = sector.palette;
  if (sector.key === 'valley') {
    g.fillStyle(0x08241d, 1);
    g.fillRect(28, 40, 8, 140);
    g.fillStyle(p.accent, 0.18);
    g.fillEllipse(32, 46, 56, 44);
    g.fillEllipse(18, 74, 40, 32);
    g.fillEllipse(48, 86, 38, 30);
    g.fillStyle(p.accent2, 0.28);
    g.fillCircle(32, 40, 3);
    g.fillCircle(20, 68, 2);
  } else if (sector.key === 'factory') {
    g.fillStyle(0x0e1a2b, 1);
    g.fillRect(14, 30, 36, 150);
    g.fillStyle(0x17273c, 1);
    g.fillRect(20, 14, 10, 20);
    g.fillStyle(p.accent2, 0.25);
    g.fillRect(14, 60, 36, 4);
    g.fillRect(14, 120, 36, 4);
    g.fillStyle(p.accent, 0.3);
    g.fillCircle(32, 92, 8);
    g.lineStyle(2, 0x2b4763, 0.9);
    g.strokeRect(14, 30, 36, 150);
  } else if (sector.key === 'frozen') {
    g.fillStyle(0x1a2c52, 1);
    g.fillTriangle(32, 6, 12, 180, 52, 180);
    g.fillStyle(0xdff3ff, 0.22);
    g.fillTriangle(32, 12, 26, 170, 34, 170);
    g.lineStyle(1, 0xbfe6ff, 0.3);
    g.lineBetween(24, 90, 44, 120);
  } else if (sector.key === 'shadow') {
    g.fillStyle(0x180b32, 1);
    g.fillRect(20, 20, 24, 160);
    g.lineStyle(2, p.accent, 0.4);
    g.strokeRect(20, 20, 24, 160);
    g.fillStyle(p.accent2, 0.3);
    g.fillRect(26, 44, 12, 6);
    g.fillRect(26, 86, 12, 6);
    g.fillRect(26, 128, 12, 6);
  } else {
    g.fillStyle(0x1e0714, 1);
    g.fillRect(18, 24, 28, 156);
    g.lineStyle(2, p.accent, 0.45);
    g.strokeRect(18, 24, 28, 156);
    g.fillStyle(p.accent2, 0.35);
    g.fillCircle(32, 78, 9);
    g.fillRect(30, 30, 4, 140);
  }
}

/** Sector preview card for the select screen. */
function drawSectorPreview(g, sector, width, height) {
  const p = sector.palette;
  for (let y = 0; y < height; y += 3) {
    g.fillStyle(mixColor(p.skyTop, p.skyBottom, y / height), 1);
    g.fillRect(0, y, width, 3);
  }
  const rand = seeded(sector.id * 613 + 29);
  const baseY = height - 26;
  g.fillStyle(p.accent, 0.08);
  g.fillEllipse(width * 0.6, baseY, width * 0.9, 90);

  if (sector.key === 'valley') {
    for (let i = 0; i < 5; i += 1) {
      const x = 30 + i * (width / 5);
      g.fillStyle(0x08241d, 1);
      g.fillRect(x, baseY - 60 - rand() * 40, 8, 80);
      g.fillStyle(p.accent, 0.22);
      g.fillEllipse(x + 4, baseY - 70, 66, 46);
    }
  } else if (sector.key === 'factory') {
    for (let i = 0; i < 6; i += 1) {
      const w = 42 + rand() * 30;
      const h = 50 + rand() * 70;
      g.fillStyle(0x0e1a2b, 1);
      g.fillRect(20 + i * (width / 6), baseY - h, w, h);
      g.fillStyle(p.accent2, 0.25);
      g.fillRect(24 + i * (width / 6), baseY - h + 10, w - 8, 3);
    }
  } else if (sector.key === 'frozen') {
    for (let i = 0; i < 5; i += 1) {
      const x = 10 + i * (width / 5);
      g.fillStyle(mixColor(p.mid, 0xffffff, 0.08), 1);
      g.fillTriangle(x, baseY, x + 50, baseY - 90 - rand() * 40, x + 104, baseY);
    }
  } else if (sector.key === 'shadow') {
    for (let i = 0; i < 6; i += 1) {
      const w = 34 + rand() * 40;
      g.fillStyle(0x180b32, 1);
      g.fillRect(18 + i * (width / 6.4), baseY - 40 - rand() * 70, w, 70);
      g.lineStyle(1, p.accent, 0.3);
      g.strokeRect(18 + i * (width / 6.4), baseY - 40 - rand() * 20, w, 60);
    }
  } else {
    g.fillStyle(p.accent, 0.16);
    g.fillCircle(width / 2, baseY - 40, 56);
    g.fillStyle(p.accent2, 0.14);
    g.fillCircle(width / 2, baseY - 40, 30);
    for (let i = 0; i < 5; i += 1) {
      g.fillStyle(0x1e0714, 1);
      g.fillRect(12 + i * (width / 5), baseY - 90, 22, 96);
      g.fillStyle(p.accent2, 0.2);
      g.fillRect(16 + i * (width / 5), baseY - 80, 4, 70);
    }
  }

  g.fillStyle(p.accent, 0.9);
  g.fillRect(0, height - 6, width, 3);
  g.fillStyle(p.accent2, 0.5);
  g.fillRect(0, height - 3, width, 1);
}

function createSectorTextures(scene) {
  SECTORS.forEach((sector) => {
    const n = sector.id;
    tex(scene, `bg-sky-s${n}`, WORLD_WIDTH, WORLD_HEIGHT, (g) => drawSectorSky(g, sector));
    tex(scene, `bg-far-s${n}`, WORLD_WIDTH, 420, (g) => drawSectorFar(g, sector));
    tex(scene, `bg-mid-s${n}`, WORLD_WIDTH, 460, (g) => drawSectorMid(g, sector));
    tex(scene, `bg-near-s${n}`, WORLD_WIDTH, 160, (g) => drawSectorNear(g, sector));
    tex(scene, `sector-preview-s${n}`, 480, 240, (g) => drawSectorPreview(g, sector, 480, 240));
    tex(scene, `plat-s${n}`, 32, 32, (g) => drawSectorPlatform(g, sector, 'solid'));
    tex(scene, `plat-mov-s${n}`, 32, 32, (g) => drawSectorPlatform(g, sector, 'moving'));
    tex(scene, `plat-vanish-s${n}`, 32, 32, (g) => drawSectorPlatform(g, sector, 'vanish'));
    tex(scene, `spike-s${n}`, 32, 28, (g) => drawSectorSpike(g, sector));
    tex(scene, `decor-s${n}`, 64, 180, (g) => drawSectorDecor(g, sector));
  });
}

function createUiTextures(scene) {
  tex(scene, 'ui-glow', 256, 256, (g) => {
    g.fillStyle(0x39e8ff, 0.04);
    g.fillCircle(128, 128, 128);
    g.fillStyle(0x39e8ff, 0.05);
    g.fillCircle(128, 128, 90);
    g.fillStyle(0x39e8ff, 0.06);
    g.fillCircle(128, 128, 52);
  });
}

/**
 * Individually runnable texture groups, so the preload screen can report real
 * progress instead of a fake timer.
 */
export const TEXTURE_STEPS = [
  { key: 'robot', label: 'LOADING PLAYER DATA...', run: createRobotTextures },
  { key: 'skyline', label: 'BUILDING NEON SKYLINE...', run: createBackdrops },
  { key: 'sectors', label: 'GENERATING SECTOR ENVIRONMENTS...', run: createSectorTextures },
  { key: 'platforms', label: 'LOADING GAME ASSETS...', run: createPlatformTextures },
  { key: 'gameplay', label: 'LOADING GAME ASSETS...', run: createGameplayTextures },
  { key: 'powerups', label: 'LOADING GAME ASSETS...', run: createPowerupTextures },
  { key: 'ui', label: 'PREPARING WORLD...', run: createUiTextures },
  { key: 'animations', label: 'PREPARING WORLD...', run: createAnimations },
];

export function createTextures(scene) {
  TEXTURE_STEPS.forEach((step) => step.run(scene));
}
