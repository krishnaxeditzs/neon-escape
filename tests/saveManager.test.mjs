import test from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.window = {
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
  },
};

const { saveManager, defaultSave } = await import('../src/systems/SaveManager.js');
const STORAGE_KEY = 'neon-escape-save';

const resetStore = (value) => {
  store.clear();
  if (value !== undefined) store.set(STORAGE_KEY, value);
  saveManager.load();
};

test('missing save data yields safe defaults', () => {
  resetStore();
  const data = saveManager.load();
  assert.deepEqual(data, defaultSave());
  assert.equal(saveManager.isUnlocked(0), true);
  assert.equal(saveManager.isUnlocked(1), false);
});

test('corrupt JSON falls back to defaults without throwing', () => {
  resetStore('{not json');
  const data = saveManager.load();
  assert.equal(data.version, 1);
  assert.equal(data.unlocked, 1);
});

test('invalid values are sanitized and clamped', () => {
  resetStore(
    JSON.stringify({
      version: 99,
      unlocked: 999,
      levels: { 0: { completed: 'yes', stars: 9, bestTime: -5, orbs: 12 }, bad: null },
      settings: { master: 5, music: -2, touchMode: 'hacked', hapticIntensity: 8, effects: false },
      totals: { orbs: -4, deaths: 'x', completions: 1e9 },
    })
  );
  const data = saveManager.load();
  assert.equal(data.unlocked, 25);
  assert.equal(data.levels['0'].stars, 3);
  assert.equal(data.levels['0'].bestTime, null);
  assert.equal(data.levels['0'].orbs, 3);
  assert.equal(data.levels.bad, undefined);
  assert.equal(data.settings.master, 1);
  assert.equal(data.settings.music, 0);
  assert.equal(data.settings.touchMode, 'auto');
  assert.equal(data.settings.musicMuted, false);
  assert.equal(data.settings.hapticIntensity, 1);
  assert.equal(data.settings.effects, false);
  assert.equal(data.totals.orbs, 0);
  assert.equal(data.totals.completions, 9999);
});

test('completing a level unlocks the next and keeps the best record', () => {
  resetStore();
  saveManager.load();
  const first = saveManager.completeLevel(0, { stars: 2, timeMs: 90000, orbs: 2 });
  assert.equal(first.newBestTime, true);
  assert.equal(saveManager.isUnlocked(1), true);
  assert.equal(saveManager.getLevelRecord(0).stars, 2);
  assert.equal(saveManager.totalStars(), 2);

  const faster = saveManager.completeLevel(0, { stars: 3, timeMs: 70000, orbs: 3 });
  assert.equal(faster.newBestTime, true);
  assert.equal(faster.record.bestTime, 70000);

  const slower = saveManager.completeLevel(0, { stars: 1, timeMs: 120000, orbs: 1 });
  assert.equal(slower.newBestTime, false);
  assert.equal(slower.record.bestTime, 70000, 'slower run never overwrites best time');
  assert.equal(slower.record.stars, 3, 'stars never regress');
  assert.equal(saveManager.completedCount(), 1);
});

test('settings persist and resetProgress preserves them', () => {
  resetStore();
  saveManager.load();
  saveManager.updateSettings({ music: 0.1, haptics: false });
  saveManager.completeLevel(0, { stars: 3, timeMs: 60000, orbs: 3 });

  saveManager.resetProgress();
  assert.equal(saveManager.isUnlocked(1), false, 'progress cleared');
  assert.equal(saveManager.getSettings().music, 0.1, 'settings kept');
  assert.equal(saveManager.getSettings().haptics, false);

  saveManager.resetSettings();
  assert.equal(saveManager.getSettings().music, defaultSave().settings.music);
});

test('nextPlayableIndex returns the first unlocked incomplete level', () => {
  resetStore();
  saveManager.load();
  assert.equal(saveManager.nextPlayableIndex(3), 0);
  saveManager.completeLevel(0, { stars: 1, timeMs: 100000, orbs: 0 });
  assert.equal(saveManager.nextPlayableIndex(3), 1);
});
