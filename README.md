# NEON ESCAPE

<p align="center">
  <img src="public/assets/social-preview-new.webp" alt="NEON ESCAPE — Run. Jump. Survive. Escape." width="100%" />
</p>

<p align="center">
  <strong>RUN. JUMP. SURVIVE. ESCAPE.</strong><br />
  A futuristic neon 2D arcade platformer.
</p>

<p align="center">
  <a href="https://krishnaxeditzs.github.io/neon-escape/"><strong>▶ PLAY NEON ESCAPE</strong></a>
  ·
  <a href="https://github.com/krishnaxeditzs/neon-escape/actions">Deployment status</a>
</p>

---

## About the game

The core has collapsed. You are **UNIT-07**, a small experimental robot navigating the remains of a rogue network. Collect lost energy orbs, dodge security systems, overcome dangerous platforms and reach the reactor portal.

Built with **Phaser 3.90**, **vanilla JavaScript ES modules** and **Vite**.

## Features

### Gameplay
- Acceleration-based movement with air control and friction
- Variable-height jump, double jump, coyote time and jump buffering
- Air dash with a motion trail, cooldown meter and limited air charges
- Solid, moving and vanishing platforms
- Spikes, timed laser barriers and patrolling electric hazards
- Checkpoints with visual activation and respawn at the latest beacon
- Special energy orbs (3 per level) and regular energy cells
- Four power-ups: Energy Shield, Speed Boost, Air Charge and Orb Magnet
- Exit portals, level completion, star ratings and next-level unlocking
- Persistent, versioned LocalStorage saves for progress, bests and settings

### Levels
| Level | Name | Focus |
|---|---|---|
| 01 | FIRST LIGHT | Movement, jumping, spikes, shield and portal |
| 02 | LOST ENERGY | Double jump, high platforms, moving platforms and checkpoint |
| 03 | THE FACTORY | Dash, timed lasers, electric hazards, vanishing platforms and power-ups |

The campaign spans **5 playable sectors** and has a **25-level roadmap**. All five sectors already contain playable stages: 17 levels are currently authored across the campaign. Each sector also has a planned high-difficulty challenge stage that remains locked and is marked **COMING SOON**; additional roadmap slots are still in development.

#### Five-sector campaign\n\n| Sector | Environment | Authored playable levels |\n|---|---|---:|\n| 01 — GREEN VALLEY | Reboot Sector | 4 |\n| 02 — NEON FACTORY | Assembly Line 07 | 4 |\n| 03 — FROZEN PEAKS | Cold Storage | 3 |\n| 04 — SHADOW ZONE | Null District | 3 |\n| 05 — CYBER CORE | Central Reactor | 3 |\n\n**17 playable levels are currently authored.** The campaign level-select groups stages by sector. The planned very-hard challenge stage in each sector is still locked and displayed as **COMING SOON**. Other unfinished roadmap slots remain in development.\n\n## Controls

| Action | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Move | A / D or ← / → | Left stick / D-pad | On-screen ◀ ▶ |
| Jump / Double jump | Space / W / ↑ | A / Cross | JUMP |
| Dash | Shift / X | X / Square | DASH |
| Pause | Esc / P | Start / Menu | II |
| Menus | Arrows + Enter / Esc | D-pad + A / B | Tap |

Touch controls appear automatically on touch-capable devices and can be forced on or off in Settings. A rotate-device screen handles portrait phones.

### Presentation
- Three-layer parallax skylines, animated starfields, fog and neon grid
- Procedural robot sprite frames for idle, run, jump, double jump, fall, dash and hurt
- Particle effects for jumps, landings, dashes, orb collection, power-ups, checkpoints, death and victory
- Camera follow with dead zone, screen-shake toggle and reduced-effects toggle
- Original synthesized menu and gameplay music, plus 15+ sound effects via Web Audio
- HUD with orb counter, cells, timer, dash meter, checkpoint and power-up timers

### Game systems
- `InputManager` merges keyboard, Gamepad API and touch input into one action set
- `SaveManager` provides versioned saves, corrupted-save recovery and reset confirmation
- `AudioManager` manages master, music and SFX buses, including browser autoplay unlocking
- `PowerupSystem` handles timers, shield absorption and magnet attraction
- `CheckpointSystem` manages checkpoint activation and respawn points

---

## Run locally

### Requirements
- Node.js 22 (used by the GitHub Pages deployment workflow)
- npm

### Setup

Clone the repository and install dependencies:

```bash
git clone https://github.com/krishnaxeditzs/neon-escape.git
cd neon-escape
npm install
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173/`).

### Available scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the local Vite development server |
| `npm run build` | Create the production build in `dist/` |
| `npm run preview` | Preview the production build locally |

The Vite configuration uses a relative base path, so the generated `dist/` folder can be hosted from a project subpath.

---

## Deployment

The game is published with **GitHub Pages**. A GitHub Actions workflow in `.github/workflows/deploy.yml` automatically:

1. Runs when changes are pushed to `main` (or manually dispatched).
2. Sets up Node.js 22 and installs dependencies with `npm ci`.
3. Builds the project with `npm run build`.
4. Publishes the `dist/` directory to GitHub Pages.

**Live game:** https://krishnaxeditzs.github.io/neon-escape/

---

## Project structure

```text
neon-escape/
├── public/
│   ├── assets/                  Social preview and public assets
│   ├── favicon.svg
│   └── manifest.webmanifest
├── src/
│   ├── main.js                  Phaser bootstrap + audio unlock
│   ├── config/
│   │   └── gameConfig.js        Palette, fonts, physics, power-ups, scoring
│   ├── levels/
│   │   ├── levelData.js         Playable level layouts
│   │   └── worldData.js         5 worlds / 25-level roadmap
│   ├── entities/
│   │   ├── Player.js             Player state machine + controller
│   │   ├── Powerup.js
│   │   └── ExitPortal.js
│   ├── objects/
│   │   ├── Platform.js           Platform + VanishingPlatform
│   │   ├── Hazard.js              SpikeStrip, LaserBarrier, ElectricHazard
│   │   ├── MovingPlatform.js
│   │   └── Collectible.js
│   ├── systems/
│   │   ├── InputManager.js
│   │   ├── PowerupSystem.js
│   │   ├── SaveManager.js
│   │   ├── AudioManager.js
│   │   ├── CheckpointSystem.js
│   │   └── TouchControls.js
│   ├── ui/
│   │   ├── NeonButton.js
│   │   └── menuBackground.js
│   ├── utils/
│   │   └── textures.js            Procedural artwork + animations
│   ├── scenes/
│   │   ├── BootScene.js
│   │   ├── PreloadScene.js
│   │   ├── MenuScene.js
│   │   ├── LevelSelectScene.js
│   │   ├── GameScene.js
│   │   ├── UIScene.js
│   │   ├── PauseScene.js
│   │   ├── ResultScene.js
│   │   ├── SettingsScene.js
│   │   └── CreditsScene.js
│   └── styles/
│       └── game.css
├── tests/
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Add a level

1. Add a level object to `LEVELS` in `src/levels/levelData.js`, following the existing schema: platforms, spikes, movingPlatforms, vanishingPlatforms, lasers, electrics, checkpoints, powerups, orbs, hints, spawn, exit and targetTimeMs.
2. `PLAYABLE_LEVEL_COUNT` follows `LEVELS.length`.
3. The level select screen unlocks a level after the previous sector is completed, and displays it in the 25-slot grid.

Locked or unauthored sectors cannot start; `LevelSelectScene` checks whether `LEVELS[index]` exists.

## Tuning

Player physics are configured in `PLAYER_PHYSICS` in `src/config/gameConfig.js`. This includes max speed, acceleration, friction, jump and double-jump velocity, rise/fall gravity, coyote time, jump buffer, dash speed/duration/cooldown and invulnerability.

Star rules are handled by `rateLevel()`: 1 star for finishing, 2 stars with two orbs, and 3 stars with all three orbs plus a time under the level's `targetTimeMs`.

---

## Current limitations

- All five sectors contain playable content, with 17 authored levels in total. The dedicated very-hard challenge stage in each sector is still locked and marked **COMING SOON**; other planned roadmap stages are also still in development.
- Music and sound effects are synthesized, so they are stylized rather than orchestral.
- Gamepad and touch support are implemented, but should be tested on physical hardware; automated tests cannot fully emulate a physical controller.
- A boss encounter is planned for WORLD 5 and is not implemented yet.

---

<p align="center">
  <strong>NEON ESCAPE</strong><br />
  Built with Phaser 3 · JavaScript · Vite
</p>
