# NEON ESCAPE

**RUN. JUMP. SURVIVE. ESCAPE.**

A futuristic neon 2D arcade platformer built with **Phaser 3**, **vanilla JavaScript ES modules** and **Vite**.

The core has collapsed. You are UNIT-07, a small experimental robot navigating the remains of a
rogue network: collect lost energy orbs, dodge security systems and reach the reactor portal.

---

## Play it locally

```bash
npm install
npm run dev
```

Then open the URL Vite prints (defaults to `http://127.0.0.1:5173`).

Production build:

```bash
npm run build
npm run preview
```

The build uses a relative base path, so `dist/` can be deployed to GitHub Pages
(or any static host) as-is.

---

## Features in this first playable draft

### Gameplay
- Acceleration-based movement with air control and friction
- Variable-height jump, double jump, coyote time and jump buffering
- Air dash with a motion trail, cooldown meter and limited air charges
- Solid platforms, moving platforms, vanishing platforms
- Spikes, timed laser barriers and patrolling electric hazards
- Checkpoints with visual activation and respawn at the latest beacon
- Special energy orbs (3 per level) and regular energy cells
- Four power-ups: Energy Shield, Speed Boost, Air Charge, Orb Magnet
- Exit portals, level completion, star ratings and next-level unlocking
- Persistent, versioned LocalStorage save (progress, bests, settings)

### Levels
- **01 — FIRST LIGHT** (beginner): movement, jump, spikes, shield, portal
- **02 — LOST ENERGY**: double jump, high platforms, moving platforms, checkpoint
- **03 — THE FACTORY** (world 2): dash, timed lasers, electric hazards,
  vanishing platforms, speed and magnet power-ups, checkpoint
- Data-driven layouts in `src/levels/levelData.js`
- Full 5-world / 25-level roadmap defined in `src/levels/worldData.js`.
  Undeveloped sectors are visibly locked and labelled **COMING SOON**.

### Controls
| Action | Keyboard | Gamepad | Touch |
| --- | --- | --- | --- |
| Move | A / D or ← / → | Left stick / D-pad | On-screen ◀ ▶ |
| Jump / Double jump | Space / W / ↑ | A / Cross | JUMP |
| Dash | Shift / X | X / Square | DASH |
| Pause | Esc / P | Start / Menu | II |
| Menus | Arrows + Enter/Esc | D-pad + A/B | Tap |

Touch controls appear automatically on touch-capable devices and can be forced
on/off in Settings. A rotate-device screen handles portrait phones.

### Presentation
- Three-layer parallax skylines, animated starfields, fog and neon grid
- Procedural robot sprite frames for idle, run, jump, double jump, fall, dash and hurt
- Particles for jumps, landings, dashes, orb collection, power-ups, checkpoints, death and victory
- Camera follow with dead zone, screen shake toggle and reduced-effects toggle
- Original synthesized music (menu + gameplay) and 15+ sound effects via Web Audio
- HUD with orb counter, cells, timer, dash meter, checkpoint and power-up timers

### Systems
- Central `InputManager` merging keyboard, Gamepad API and touch into one action set
- Versioned `SaveManager` with corrupted-save recovery and reset confirmation
- `AudioManager` with master/music/SFX buses and browser autoplay unlocking
- `PowerupSystem` with timers, shield absorption and magnet attraction
- `CheckpointSystem` with activation state and respawn points

---

## Project structure

```
neon-escape/
├── public/
│   ├── favicon.svg
│   └── assets/                  (procedural assets live in code; see README here)
├── src/
│   ├── main.js                  Phaser bootstrap + audio unlock
│   ├── config/gameConfig.js     palette, fonts, physics tuning, power-ups, scoring
│   ├── levels/
│   │   ├── levelData.js         playable level layouts
│   │   └── worldData.js         5 worlds / 25 level roadmap
│   ├── entities/
│   │   ├── Player.js            state machine + controller
│   │   ├── Powerup.js
│   │   └── ExitPortal.js
│   ├── objects/
│   │   ├── Platform.js          Platform + VanishingPlatform
│   │   ├── Hazard.js            SpikeStrip, LaserBarrier, ElectricHazard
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
│   │   └── textures.js          all procedural artwork + animations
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
│   └── styles/game.css
├── index.html
├── package.json
├── vite.config.js
└── README.md
```

---

## Adding levels

1. Append a level object to `LEVELS` in `src/levels/levelData.js` using the existing
   schema (platforms, spikes, movingPlatforms, vanishingPlatforms, lasers,
   electrics, checkpoints, powerups, orbs, hints, spawn, exit, targetTimeMs).
2. Update `PLAYABLE_LEVEL_COUNT` automatically follows `LEVELS.length`.
3. The level select screen unlocks it once the previous sector is completed and
   it appears in the 25-slot grid.

Locked/unauthored sectors never start — `LevelSelectScene` checks `LEVELS[index]`.

---

## Tuning

All player physics live in `PLAYER_PHYSICS` (`src/config/gameConfig.js`):
max speed, acceleration, friction, jump/double-jump velocity, rise/fall gravity,
coyote time, jump buffer, dash speed/duration/cooldown and invulnerability.

Star rules live in `rateLevel()` — 1 star to finish, 2 with two orbs,
3 with all three orbs and a time under the level's `targetTimeMs`.

---

## Known limitations of this draft

- Only levels 01–03 are authored; sectors 04–25 are locked/coming soon.
- Sounds and music are synthesized, so they are stylised rather than orchestral.
- Gamepad and touch support are implemented but should be verified on your own
  hardware; automated testing cannot emulate a physical controller.
- No boss encounter yet (planned for WORLD 5).
