/**
 * Versioned LocalStorage save system.
 * Corrupt or missing data always falls back to safe defaults.
 */

import { CAMPAIGN_ORDER } from '../levels/worldData.js';

const STORAGE_KEY = 'neon-escape-save';
const SAVE_VERSION = 1;

export function defaultSave() {
  return {
    version: SAVE_VERSION,
    unlocked: 1,
    levels: {},
    totals: { orbs: 0, deaths: 0, completions: 0 },
    settings: {
      master: 0.8,
      music: 0.55,
      musicMuted: false,
      sfx: 0.8,
      effects: true,
      shake: true,
      sensitivity: 1,
      touchMode: 'auto',
      haptics: true,
      hapticIntensity: 0.25,
    },
  };
}

const clamp = (value, min, max, fallback) => {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
};

class SaveManager {
  constructor() {
    this.data = defaultSave();
    this.available = true;
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        this.data = defaultSave();
        return this.data;
      }
      this.data = this.sanitize(JSON.parse(raw));
    } catch (error) {
      console.warn('[SaveManager] Save data unreadable, starting fresh.', error);
      this.data = defaultSave();
    }
    return this.data;
  }

  sanitize(parsed) {
    const base = defaultSave();
    if (!parsed || typeof parsed !== 'object') return base;

    const levels = {};
    if (parsed.levels && typeof parsed.levels === 'object') {
      for (const [key, rec] of Object.entries(parsed.levels)) {
        if (!rec || typeof rec !== 'object') continue;
        levels[key] = {
          completed: Boolean(rec.completed),
          stars: clamp(rec.stars, 0, 3, 0),
          bestTime: Number.isFinite(rec.bestTime) && rec.bestTime >= 0 ? rec.bestTime : null,
          orbs: clamp(rec.orbs, 0, 3, 0),
        };
      }
    }

    const settings = {
      master: clamp(parsed.settings?.master, 0, 1, base.settings.master),
      music: clamp(parsed.settings?.music, 0, 1, base.settings.music),
      musicMuted: Boolean(parsed.settings?.musicMuted),
      sfx: clamp(parsed.settings?.sfx, 0, 1, base.settings.sfx),
      effects: parsed.settings?.effects !== false,
      shake: parsed.settings?.shake !== false,
      sensitivity: clamp(parsed.settings?.sensitivity, 0.5, 2, 1),
      touchMode: ['auto', 'on', 'off'].includes(parsed.settings?.touchMode)
        ? parsed.settings.touchMode
        : 'auto',
      haptics: parsed.settings?.haptics !== false,
      hapticIntensity: clamp(parsed.settings?.hapticIntensity, 0, 1, 0.25),
    };

    return {
      version: SAVE_VERSION,
      unlocked: clamp(parsed.unlocked, 1, 25, 1),
      levels,
      totals: {
        orbs: clamp(parsed.totals?.orbs, 0, 999, 0),
        deaths: clamp(parsed.totals?.deaths, 0, 99999, 0),
        completions: clamp(parsed.totals?.completions, 0, 9999, 0),
      },
      settings,
    };
  }

  save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (error) {
      console.warn('[SaveManager] Could not persist progress.', error);
      this.available = false;
    }
  }

  getSettings() {
    return this.data.settings;
  }

  updateSettings(patch) {
    this.data.settings = { ...this.data.settings, ...patch };
    this.save();
    return this.data.settings;
  }

  getLevelRecord(index) {
    const rec = this.data.levels[String(index)];
    return rec
      ? { ...rec }
      : { completed: false, stars: 0, bestTime: null, orbs: 0 };
  }

  /**
   * A stage unlocks by campaign order (sector by sector). The stored counter is
   * still honoured so older saves keep whatever they had already opened.
   */
  isUnlocked(index) {
    if (index < this.data.unlocked) return true;
    const position = CAMPAIGN_ORDER.indexOf(index);
    if (position === -1) return false;
    if (position === 0) return true;
    for (let i = 0; i < position; i += 1) {
      if (!this.getLevelRecord(CAMPAIGN_ORDER[i]).completed) return false;
    }
    return true;
  }

  /** 0-based index. Returns the updated record plus whether a new best was set. */
  completeLevel(index, { stars, timeMs, orbs }) {
    const key = String(index);
    const prev = this.getLevelRecord(index);
    const newBestTime = prev.bestTime === null || timeMs < prev.bestTime;
    const record = {
      completed: true,
      stars: Math.max(prev.stars, stars),
      bestTime: newBestTime ? timeMs : prev.bestTime,
      orbs: Math.max(prev.orbs, orbs),
    };
    this.data.levels[key] = record;
    if (this.data.totals.completions < Object.keys(this.data.levels).length) {
      this.data.totals.completions = Object.keys(this.data.levels).length;
    }
    this.data.totals.orbs = Object.values(this.data.levels).reduce(
      (sum, lvl) => sum + (lvl.orbs || 0),
      0
    );
    this.data.unlocked = Math.max(this.data.unlocked, index + 2);
    this.save();
    return { record, newBestTime };
  }

  addDeath() {
    this.data.totals.deaths += 1;
    this.save();
  }

  totalStars() {
    return Object.values(this.data.levels).reduce((sum, lvl) => sum + (lvl.stars || 0), 0);
  }

  completedCount() {
    return Object.values(this.data.levels).filter((lvl) => lvl.completed).length;
  }

  resetProgress() {
    const settings = this.data.settings;
    this.data = defaultSave();
    this.data.settings = settings;
    this.save();
  }

  /** Restore audio/visual/control defaults without touching level progress. */
  resetSettings() {
    this.data.settings = defaultSave().settings;
    this.save();
    return this.data.settings;
  }

  /** Next level the player should continue with: first unlocked, incomplete level. */
  nextPlayableIndex(maxPlayable) {
    for (const index of CAMPAIGN_ORDER) {
      if (index >= maxPlayable) continue;
      if (this.isUnlocked(index) && !this.getLevelRecord(index).completed) return index;
    }
    return CAMPAIGN_ORDER.find((index) => index < maxPlayable) ?? 0;
  }
}

export const saveManager = new SaveManager();
