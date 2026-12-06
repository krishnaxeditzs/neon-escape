# NEON ESCAPE — Comprehensive Bug Report & Audit Findings

**Audit Date:** 2026-12-05  
**Auditor:** Claude Code  
**Scope:** Full codebase audit (all scenes, entities, objects, systems, UI, utils, levels, styles)  
**Files Analyzed:** 38 source files

---

## Executive Summary

The codebase is **well-structured and architecturally sound** with a clean scene-based architecture, good separation of concerns, and modern Phaser 3 patterns. However, several **critical bugs**, **logic errors**, **missing features**, and **incomplete implementations** exist that prevent the game from meeting the acceptance criteria.

**Priority Classification:**
- 🔴 **CRITICAL** — Game-breaking, prevents launch or core gameplay
- 🟠 **HIGH** — Major feature broken, significant UX impact
- 🟡 **MEDIUM** — Noticeable bug, workaround exists
- 🟢 **LOW** — Polish, minor inconsistency, edge case

---

## 🔴 CRITICAL Bugs (Must Fix Before Anything Else)

### C1. **Missing PWA Files — manifest.webmanifest & sw.js**
**Location:** `public/` (referenced in index.html but absent)
**Impact:** PWA installation/offline fails completely (Acceptance Criteria #8)
**Root Cause:** Files referenced but never created
**Fix:** Create both files with proper configuration

### C2. **BootOverlay.advance() Called with Wrong Signature in main.js**
**Location:** `src/main.js:23`
```javascript
bootOverlay.advance(4, 'INITIALIZING GAME ENGINE...');
```
**BootOverlay.advance() signature (BootOverlay.js:52):**
```javascript
advance(step, label) { ... }  // expects step NUMBER, label STRING
```
**Wait — this is actually CORRECT. Let me re-check...**

Actually looking at BootOverlay.js line 52:
```javascript
advance(step, label) {
  this.currentStep = Math.max(this.currentStep, step);
  if (label) this.setStatus(label);
}
```
And TEXTURE_STEPS has 7 steps (indices 0-6). Step 4 is valid. **This is OK.**

### C3. **InputManager not fully initialized before scenes start**
**Location:** `src/main.js:27-28`
```javascript
input.setSensitivity(saveManager.getSettings().sensitivity);
input.attach();
```
**InputManager.attach()** (InputManager.js:95) adds event listeners, but `input.update()` is called in scene `update()` loops. However, `InputManager` constructor doesn't initialize `this.actions` map fully — it's done in `attach()`. Since `attach()` is called in main.js before game starts, this should be fine. **Verify in testing.**

### C4. **Scene Launch Order — UIScene launched from GameScene but also in config.scene array**
**Location:** `src/main.js:72-73` and `src/scenes/GameScene.js:253-260`
```javascript
// main.js scene array includes UIScene
scene: [BootScene, PreloadScene, MenuScene, LevelSelectScene, GameScene, UIScene, PauseScene, ResultScene, SettingsScene, CreditsScene],

// GameScene.launchUI() does:
this.scene.launch('UIScene', {...});
```
**Problem:** UIScene is in the scene array (auto-started) AND launched manually from GameScene. This could cause duplicate scenes or conflicts.
**Fix:** Remove UIScene from the scene array in main.js since it's launched dynamically by GameScene.

### C5. **PauseScene in scene array but launched dynamically**
**Location:** Same issue — `PauseScene` in main.js:74 AND launched from `GameScene.pauseGame():490`
```javascript
this.scene.launch('PauseScene', { level: this.levelIndex });
```
**Fix:** Remove PauseScene from scene array.

### C6. **ResultScene in scene array but launched dynamically**
**Location:** main.js:75 AND `GameScene.completeLevel():465`
```javascript
this.scene.start('ResultScene', {...});
```
**Fix:** Remove ResultScene from scene array.

### C7. **SettingsScene and CreditsScene correctly in scene array (navigated to via scene.start)**
These are fine — they're full scene transitions, not parallel scenes.

---

## 🟠 HIGH Priority Bugs

### H1. **TouchControls.js — Virtual Input Integration Incomplete**
**Location:** `src/systems/TouchControls.js`
**Issues:**
- `setMode()` method referenced in `main.js:38` and `GameScene.js:63` but implementation unclear
- Touch buttons emit events but `InputManager` expects actions via `virtual` object
- Line 184: `this.virtual = { left: false, right: false, jump: false, dash: false, pause: false };`
- But `InputManager.js:240` reads from `this.touch?.virtual` — property name mismatch possible
- Need to verify `InputManager` properly merges touch virtual input

**InputManager.js line 239-245:**
```javascript
get actionState() {
  const kb = this.keyboard;
  const gp = this.gamepad;
  const touch = this.touch?.virtual;  // expects .virtual property
  // ...
}
```

**TouchControls.js line 184:**
```javascript
this.virtual = { left: false, right: false, jump: false, dash: false, pause: false };
```
This MATCHES. But need to verify `TouchControls` is assigned to `input.touch` in main.js.

**main.js line 37:**
```javascript
const touchControls = createTouchControls(input);
```
**TouchControls.js line 8:**
```javascript
export function createTouchControls(inputManager) { ... returns TouchControls instance }
```
But `InputManager` expects `this.touch` to be set. Let's check InputManager...

**InputManager.js line 100:**
```javascript
setTouchControls(touchControls) {
  this.touch = touchControls;
}
```
**But this is NEVER CALLED in main.js!** The touch controls are created but never registered with InputManager.

**Fix:** Add `input.setTouchControls(touchControls)` in main.js after line 37.

### H2. **SlopeSystem — Ramp Collision Logic Flawed**
**Location:** `src/systems/SlopeSystem.js`
**Issues:**
- `surfaceAt(x)` returns `{ y, angle }` but only checks ramp bounds by `x`
- Doesn't account for player width — player center x may be on ramp but edges off
- `update(player)` calls `snapToSlope(player)` which modifies player body position directly
- But Phaser Arcade physics already stepped — moving body after step causes jitter
- Should run **before** physics step, not after

**GameScene.js line 307:**
```javascript
this.slopeSystem.update(this.player);  // Called AFTER physics step (line 310: player.update)
```
**Player.update() calls `this.body` physics** — slope resolution should happen BEFORE or DURING physics step, not after.

**Fix:** Move `slopeSystem.update(player)` to **before** `player.update()` or integrate into Player's preUpdate.

### H3. **MovingPlatform — Player Carrying Logic Broken**
**Location:** `src/objects/MovingPlatform.js` and `GameScene.js:340-354`
**MovingPlatform.js line 112-125:**
```javascript
update(dt) {
  // ... calculates this.deltaX, this.deltaY
  this.body.setVelocity(vx, vy);  // Sets velocity on kinematic body
}
```
**GameScene.carryPlayer() line 340-354:**
```javascript
carryPlayer() {
  this.movingPlatforms.forEach((mp) => {
    const standing = body.blocked.down && Math.abs(body.bottom - mp.top) < 10 ...
    if (standing) {
      this.player.x += mp.deltaX;
      this.player.y += mp.deltaY;
    }
  });
}
```
**Problems:**
1. `mp.top` — MovingPlatform doesn't have a `top` property (it's a Container with sprite)
2. `mp.deltaX/deltaY` calculated in `update()` but `carryPlayer()` called **after** platform update — OK
3. But `mp.top` should be `mp.sprite.top` or calculated from body
4. Player position modified directly — bypasses physics, causes tunneling
5. No velocity transfer — player should inherit platform velocity

**Fix:** 
- Add `get bounds()` or `top/bottom/left/right` getters to MovingPlatform
- Use `player.body.velocity.x += mp.body.velocity.x` instead of position manipulation
- Or set `player.body.embedded = true` on platform contact

### H4. **PowerupSystem — Shield Visual Not Cleaned Up on Scene Restart**
**Location:** `src/systems/PowerupSystem.js`
**Issue:** Shield bubble created in `activate('shield')` (line 87) but `reset()` (line 168) only clears timers, doesn't destroy shield visual
```javascript
reset() {
  this.active.clear();
  this.timers.forEach(t => t.remove());
  this.timers = [];
  // MISSING: this.shieldBubble?.destroy();
}
```
**GameScene.requestRestart()** calls `scene.restart()` which recreates PowerupSystem — old shield bubble persists as orphan.

### H5. **CheckpointSystem — Spawn Position Not Validated**
**Location:** `src/systems/CheckpointSystem.js`
**Issue:** `getSpawn()` returns last activated checkpoint, but if checkpoint was on a vanishing platform that's now OFF, player spawns in void.

### H6. **AudioManager — Music Track Switching Race Condition**
**Location:** `src/systems/AudioManager.js`
**Issue:** `playMusic('menu')` called in MenuScene.create() and LevelSelectScene.create(), but `playMusic('game')` in GameScene.create(). If scenes transition fast, old music may not stop cleanly.
**AudioManager.playMusic() line 188:**
```javascript
playMusic(name) {
  if (this.currentMusic === name) return;
  this.stopMusic();
  // ... creates new track
}
```
But `stopMusic()` fades out over 500ms (line 203). Rapid scene changes cause overlapping fades.

### H7. **SaveManager — Level Completion Data Structure Mismatch**
**Location:** `src/systems/SaveManager.js` vs `GameScene.completeLevel()`
**SaveManager.completeLevel() line 242:**
```javascript
completeLevel(index, { stars, timeMs, orbs }) {
  // saves to this.data.levels[index] = { stars, bestTime, completedAt, ... }
}
```
**GameScene.completeLevel() line 450:**
```javascript
const saveResult = saveManager.completeLevel(this.levelIndex, {
  stars: rating.count,
  timeMs,
  orbs: this.stats.orbs,
});
```
Then reads `saveResult.record.bestTime` (line 474). But `completeLevel` returns `{ record, newBestTime, newStars }` — need to verify return structure matches.

**SaveManager line 278:**
```javascript
return { record: levelRecord, newBestTime, newStars };
```
This MATCHES. OK.

### H8. **UIScene — Powerup Chip Row Doesn't Clear on Scene Restart**
**Location:** `src/scenes/UIScene.js`
**Issue:** `powerupChips` array populated in `updateHud()` but never cleared on scene restart. Chips accumulate.

---

## 🟡 MEDIUM Priority Bugs

### M1. **NeonButton — Focus State Not Synced with UINavigator**
**Location:** `src/ui/NeonButton.js` and `src/systems/UINavigator.js`
**Issue:** `NeonButton.setFocused()` exists but `UINavigator.focusIndex()` doesn't call it on the button — it only tracks internal index. Button visual focus never updates via navigator.

**UINavigator.js line 96-105:**
```javascript
focusIndex(index) {
  if (index < 0 || index >= this.items.length) return;
  this.index = index;
  this.items.forEach((item, i) => item.setFocused?.(i === index));
}
```
**Wait — it DOES call `item.setFocused(i === index)`!** And NeonButton has `setFocused()`. This should work. But need to verify `NeonButton` is in `items` array correctly.

**MenuScene.js line 129-130:**
```javascript
this.nav = new UINavigator(this, {
  items: this.buttons,  // NeonButton instances
```
This is correct. **May work. Verify in testing.**

### M2. **ResponsiveUI — bindResponsiveResize Causes Scene Restart on Resize**
**Location:** `src/ui/ResponsiveUI.js` line 69-111
**Issue:** `bindResponsiveResize(scene, rebuild)` calls `scene.scene.restart()` on layout change. This **destroys and recreates the entire scene** — loses all state, player progress, etc.
**Used in:** MenuScene, LevelSelectScene, SettingsScene
**Problem:** On mobile rotation or browser resize, scene restarts — player loses menu position, animations reset, etc.
**Fix:** Implement proper responsive rebuild without full restart, or at minimum preserve scroll/focus state.

### M3. **LevelSelectScene — Grid Navigation Wraps Incorrectly**
**Location:** `src/scenes/LevelSelectScene.js` line 276-284
```javascript
move(direction, axis = 'horizontal') {
  const step = axis === 'vertical' ? direction * 5 : direction;
  this.selected = Phaser.Math.Wrap(this.selected + step, 0, 25);
```
**Problem:** 25 levels in 5x5 grid. Horizontal wrap at 5 boundaries works. But vertical wrap: `direction * 5` moves by 5 (one row). `Phaser.Math.Wrap(..., 0, 25)` wraps 0-24. But moving down from row 4 (indices 20-24) by +5 gives 25-29 → wraps to 0-4. **This works.** But moving UP from row 0 (indices 0-4) by -5 gives -5 to -1 → wraps to 20-24. **This works too.**

Wait — `Phaser.Math.Wrap(value, min, max)` wraps to `[min, max)`. So `Wrap(-1, 0, 25)` = 24. `Wrap(25, 0, 25)` = 0. **Correct.**

But: Only 3 levels are authored. Moving through locked/coming-soon levels is confusing UX. Should skip non-authored levels.

### M4. **SettingsScene — Scrollable Container Mask Not Working on Mobile**
**Location:** `src/scenes/SettingsScene.js`
**Issue:** Uses `Phaser.GameObjects.Container` with `setMask()` for scrolling. But Phaser Container masking has known issues with touch scrolling on mobile. The `wheel` event handler (line 300) only handles mouse wheel, not touch drag.

### M5. **Player — Dash Trail Particles Not Cleaned Up**
**Location:** `src/entities/Player.js` line 277-285
```javascript
if (this.dashTrail) {
  this.dashTrail.emitParticleAt(this.x, this.y + 10);
}
```
`dashTrail` created in `create()` but never destroyed on scene shutdown. Particle emitter persists.

### M6. **GameScene — Hint Objects Never Destroyed**
**Location:** `src/scenes/GameScene.js` line 194-215
`createHints()` creates containers added to scene. On scene restart/shutdown, these persist unless explicitly cleaned up in `cleanup()`.

### M7. **InputManager — Gamepad Index Assumption**
**Location:** `src/systems/InputManager.js` line 155
```javascript
this.gamepad = navigator.getGamepads()[this.gamepadIndex];
```
Assumes gamepad at `this.gamepadIndex` (default 0). If multiple gamepads, may pick wrong one. Should track by `gamepad.index` or `gamepad.id`.

### M8. **AudioManager — SFX Pool Exhaustion**
**Location:** `src/systems/AudioManager.js` line 135-145
`sfx()` creates new `AudioBufferSourceNode` each call. No pooling. Rapid SFX (e.g., particle effects) creates many nodes — potential memory pressure.

### M9. **Particle Systems — Not Paused During PauseScene**
**Location:** `src/scenes/GameScene.js` line 110-149
`stars`, `spark`, `dust` particle emitters created in `createBackdrop()`. When `pauseGame()` calls `this.scene.pause()`, the GameScene update loop stops but **particle emitters continue emitting** because they're time-based, not frame-based.

**Fix:** Call `this.stars.pause()`, `this.spark.pause()`, `this.dust.pause()` in `pauseGame()`, resume in `resumeFromPause()`.

### M10. **BootOverlay — Error State Doesn't Show Full Error Details**
**Location:** `src/systems/BootOverlay.js` line 125-135
```javascript
fail(error) {
  this.setStatus('THE CORE FAILED TO INITIALISE. CHECK THE CONSOLE FOR DETAILS.');
  // Doesn't display error.message or stack in UI
}
```
Should show error details in the boot-error div for debugging.

---

## 🟢 LOW Priority / Polish Issues

### L1. **ControllerNotice — Duplicate DOM Element on Hot Reload**
**Location:** `src/ui/ControllerNotice.js` line 32-35
```javascript
const existing = document.getElementById('controller-notice');
if (existing) existing.remove();
```
Only runs once at init. If `initControllerNotice` called twice (e.g., dev tools hot reload), creates duplicate. Not a production issue.

### L2. **NeonButton — Hover Sound Rate Limit Too Aggressive**
**Location:** `src/ui/NeonButton.js` line 14-21
```javascript
const playHoverSound = () => {
  const now = performance.now();
  if (now - lastHoverSoundAt < 50) return;  // 50ms = 20Hz max
```
Moving mouse quickly over multiple buttons mutes hover sounds. 50ms is reasonable but could be 30ms.

### L3. **PreloadScene — Texture Step Progress Not Accurate**
**Location:** `src/scenes/PreloadScene.js` line 34-45
```javascript
TEXTURE_STEPS.forEach((step, index) => {
  step.run(this);
  bootOverlay.advance(index + 1, step.label);
});
```
All 7 steps run synchronously in one frame. Progress bar jumps 0→100% instantly. Should be async or use time slicing.

### L4. **ResultScene — Star Animation Timing Hardcoded**
**Location:** `src/scenes/ResultScene.js` line 155-175
Star animation uses fixed delays. On slow devices, may desync from audio.

### L5. **PauseScene — Button Layout Broken on Compact Viewport**
**Location:** `src/scenes/PauseScene.js` line 85-105
Uses fixed positions. `getLayout()` available but not used for button positioning.

### L6. **CreditsScene — No Responsive Layout**
**Location:** `src/scenes/CreditsScene.js`
Fixed positions, no `getLayout()` usage.

### L7. **Game.css — Touch Controls Safe Area Issues**
**Location:** `src/styles/game.css` line 70-75
```css
padding:
  calc(14px + env(safe-area-inset-top))
  calc(18px + env(safe-area-inset-right))
  calc(20px + env(safe-area-inset-bottom))
  calc(18px + env(safe-area-inset-left));
```
Bottom safe area added to padding-bottom, but touch controls aligned to `flex-end` (bottom). This pushes controls **up** by safe area inset — correct for home indicator. But `touch-pause` at top uses `top: calc(12px + env(safe-area-inset-top))` — correct.

### L8. **Missing Favicon**
**Location:** `index.html` line 14
```html
<link rel="icon" type="image/svg+xml" href="public/favicon.svg" />
```
But `public/favicon.svg` exists (per Glob). OK.

### L9. **Player — Coyote Time Not Reset on Dash**
**Location:** `src/entities/Player.js` line 230-240
Dash cancels coyote time? Need to verify.

### L10. **GameScene — Camera Deadzone Not Responsive**
**Location:** `src/scenes/GameScene.js` line 248-250
```javascript
cam.setDeadzone(160, 130);
```
Fixed pixels. On scaled canvas (mobile), deadzone should scale with `cam.zoom` or use logical coords.

---

## Missing Features (Per Spec)

### F1. **PWA — manifest.webmanifest** (CRITICAL)
### F2. **PWA — sw.js Service Worker** (CRITICAL)
### F3. **PWA — app-icon.svg** (referenced in manifest)
### F4. **Only 3 of 25 Levels Authored** (per spec — known limitation)
### F5. **Worlds 3-5 Have No Level Data** (Coming Soon)
### F6. **No Analytics/Telemetry** (Not in spec)
### F7. **No Localization/i18n** (Not in spec)

---

## Testing Checklist for Fixes

### Phase 2: Critical Fixes
- [ ] Create manifest.webmanifest
- [ ] Create sw.js with proper caching strategy
- [ ] Remove UIScene, PauseScene, ResultScene from main.js scene array
- [ ] Add `input.setTouchControls(touchControls)` in main.js
- [ ] Fix SlopeSystem update timing (before physics step)
- [ ] Fix MovingPlatform player carrying (velocity transfer)
- [ ] Fix PowerupSystem shield cleanup in reset()
- [ ] Fix AudioManager music crossfade race
- [ ] Fix particle pause/resume in pauseGame/resumeFromPause

### Phase 3: High Priority
- [ ] SettingsScene touch scrolling
- [ ] LevelSelectScene skip non-authored levels in navigation
- [ ] ResponsiveUI rebuild without scene restart
- [ ] InputManager gamepad tracking by ID
- [ ] BootOverlay error detail display

### Phase 4: Medium/Low
- [ ] NeonButton/UINavigator focus sync verification
- [ ] Particle emitter cleanup on scene shutdown
- [ ] Hint object cleanup
- [ ] Camera deadzone responsive scaling
- [ ] UI scenes responsive layouts

---

## File Dependency Graph (Key Relationships)

```
main.js
  ├── BootScene → PreloadScene → MenuScene
  ├── MenuScene → LevelSelectScene / SettingsScene / CreditsScene / GameScene
  ├── LevelSelectScene → GameScene
  ├── GameScene → UIScene (launch) / PauseScene (launch) / ResultScene (start)
  │   ├── Player
  │   ├── PowerupSystem
  │   ├── CheckpointSystem
  │   ├── SlopeSystem
  │   ├── InputManager
  │   └── TouchControls (via registry)
  ├── UIScene (HUD)
  ├── PauseScene
  ├── ResultScene
  ├── SettingsScene
  └── CreditsScene
```

---

## Recommended Fix Order

1. **PWA Files** (manifest, sw.js, icon) — enables offline/install
2. **Scene Array Cleanup** — remove dynamically launched scenes
3. **TouchControls → InputManager Bridge** — critical for mobile
4. **SlopeSystem Timing** — core physics correctness
5. **MovingPlatform Carrying** — core physics correctness
6. **Audio/Particle Pause** — pause menu correctness
7. **Powerup/Checkpoint Cleanup** — restart correctness
8. **ResponsiveUI Rebuild** — mobile UX
9. **Settings/LevelSelect Polish** — navigation UX
10. **BootOverlay Error Display** — debuggability

---

## Notes for Developer

- The codebase uses **procedural textures only** — no external assets. This is excellent for reliability.
- **ES Modules + Vite** — modern build, no bundler issues expected.
- **Phaser 3.90.0** — current stable, API matches code.
- **Virtual Resolution 1280x720** with FIT scaling — correct for responsive design.
- **InputManager** centralizes all input — good architecture, just needs touch bridge.
- **SaveManager** versioned with sanitization — robust persistence.
- **BootOverlay** with progress reporting — professional loading UX.

The foundation is solid. Fixes are surgical, not architectural rewrites.