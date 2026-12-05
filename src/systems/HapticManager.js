/**
 * Centralised haptic feedback.
 *
 * Mobile browsers expose intensity only through vibration *patterns*, so the
 * requested strength is expressed as pulse duration (and a double pulse for
 * bigger events). Compatible controllers use the Gamepad dual-rumble
 * actuators, where weak/strong magnitudes are real amplitude control.
 *
 * Every call is event based and rate limited, so movement never vibrates.
 */

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const EVENT_TUNING = {
  ui: { level: 0.08, strong: 0.12, weak: 0.35, cooldown: 65 },
  jump: { level: 0.15, strong: 0.35, weak: 0.5, cooldown: 85 },
  doubleJump: { level: 0.22, strong: 0.45, weak: 0.65, cooldown: 110, pulse: 'double' },
  land: { level: 0.18, strong: 0.7, weak: 0.25, cooldown: 110 },
  dash: { level: 0.25, strong: 0.55, weak: 0.8, cooldown: 130 },
  orb: { level: 0.15, strong: 0.2, weak: 0.5, cooldown: 50 },
  powerup: { level: 0.28, strong: 0.45, weak: 0.75, cooldown: 220, pulse: 'double' },
  checkpoint: { level: 0.35, strong: 0.6, weak: 0.85, cooldown: 350, pulse: 'double' },
  damage: { level: 0.5, strong: 1, weak: 0.5, cooldown: 240, pulse: 'double' },
  death: { level: 0.55, strong: 1, weak: 0.6, cooldown: 550, pulse: 'long' },
  complete: { level: 0.3, strong: 0.5, weak: 1, cooldown: 900, pulse: 'double' },
};

export const HAPTIC_DEFAULT_INTENSITY = 0.25;

export class HapticManager {
  constructor() {
    this.enabled = true;
    this.intensity = HAPTIC_DEFAULT_INTENSITY;
    this.lastGlobal = 0;
    this.lastEvent = new Map();
    this.forceUnlockHint = false;
  }

  configure(settings) {
    if (!settings) return;
    if (typeof settings.haptics === 'boolean') this.enabled = settings.haptics;
    const intensity = Number(settings.hapticIntensity);
    if (Number.isFinite(intensity)) this.intensity = clamp(intensity, 0, 1);
  }

  /** Human readable band used by the settings screen. */
  get band() {
    const p = Math.round(this.intensity * 100);
    if (p <= 0) return 'OFF';
    if (p <= 20) return 'LOW';
    if (p <= 35) return 'MILD';
    if (p <= 60) return 'MEDIUM';
    if (p <= 80) return 'HIGH';
    return 'MAXIMUM';
  }

  get supportsMobile() {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  findActuator() {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return null;
    try {
      for (const pad of navigator.getGamepads()) {
        if (!pad || !pad.connected) continue;
        const actuator = pad.vibrationActuator;
        if (actuator && typeof actuator.playEffect === 'function') return actuator;
      }
    } catch (error) {
      return null;
    }
    return null;
  }

  get supportsGamepad() {
    return Boolean(this.findActuator());
  }

  get supported() {
    return this.supportsMobile || this.supportsGamepad;
  }

  /** 0..1 effective strength, including the user's intensity preference. */
  strength(level) {
    if (!this.enabled || this.intensity <= 0) return 0;
    // The 25% default reproduces the tuned table exactly; higher settings
    // scale the same events up, lower settings scale them down.
    return clamp(level * (this.intensity / HAPTIC_DEFAULT_INTENSITY), 0, 1);
  }

  trigger(event) {
    const tuning = EVENT_TUNING[event];
    if (!tuning) return false;
    if (typeof document !== 'undefined' && document.hidden) return false;

    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - this.lastGlobal < 35) return false;
    const previous = this.lastEvent.get(event) || 0;
    if (now - previous < tuning.cooldown) return false;

    const strength = this.strength(tuning.level);
    if (strength <= 0.01) return false;

    this.lastGlobal = now;
    this.lastEvent.set(event, now);

    let fired = false;
    if (this.supportsMobile) fired = this.vibrateMobile(strength, tuning.pulse) || fired;
    const actuator = this.findActuator();
    if (actuator) fired = this.rumbleGamepad(actuator, strength, tuning) || fired;
    return fired;
  }

  vibrateMobile(strength, pulse) {
    const duration = Math.round(10 + 55 * strength);
    let pattern = [duration];
    if (pulse === 'double') pattern = [duration, 45, Math.round(duration * 0.7)];
    if (pulse === 'long') pattern = [duration, 70, Math.round(duration * 1.2), 60, duration];
    try {
      navigator.vibrate(pattern);
      return true;
    } catch (error) {
      return false;
    }
  }

  rumbleGamepad(actuator, strength, tuning) {
    const duration = Math.round(30 + 90 * strength);
    const weak = clamp(strength * (tuning.weak ?? 0.5), 0, 1);
    const strong = clamp(strength * (tuning.strong ?? 0.5), 0, 1);
    try {
      const result = actuator.playEffect('dual-rumble', {
        startDelay: 0,
        duration,
        weakMagnitude: weak,
        strongMagnitude: strong,
      });
      if (result && typeof result.catch === 'function') result.catch(() => {});
      return true;
    } catch (error) {
      return false;
    }
  }

  /** Settings "TEST" button: a short, clearly felt double pulse. */
  test() {
    const strength = Math.max(0.3, this.strength(0.6));
    let fired = false;
    if (this.supportsMobile) {
      try {
        navigator.vibrate([35, 60, 55]);
        fired = true;
      } catch (error) {
        /* vibration is best effort */
      }
    }
    const actuator = this.findActuator();
    if (actuator) {
      try {
        const result = actuator.playEffect('dual-rumble', {
          startDelay: 0,
          duration: 140,
          weakMagnitude: clamp(strength, 0, 1),
          strongMagnitude: clamp(strength * 0.9, 0, 1),
        });
        if (result && typeof result.catch === 'function') result.catch(() => {});
        fired = true;
      } catch (error) {
        /* rumble is best effort */
      }
    }
    return fired;
  }
}

export const haptic = new HapticManager();
