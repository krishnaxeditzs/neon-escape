/**
 * Procedural audio engine.
 * Every sound effect and music loop is synthesised with the Web Audio API,
 * so the game never depends on external audio files.
 * Audio is only initialised after a user gesture (browser autoplay rules).
 */

const midiToFreq = (note) => 440 * Math.pow(2, (note - 69) / 12);

const TRACKS = {
  menu: {
    bpm: 78,
    padGain: 0.085,
    bassGain: 0.09,
    arpGain: 0.055,
    chords: [
      [57, 60, 64],
      [53, 57, 60],
      [55, 59, 62],
      [52, 55, 59],
    ],
    bass: [45, 41, 43, 40],
    arp: [72, 76, 79, 76, 74, 77, 81, 77],
    hats: false,
    arpType: 'sine',
    arpLength: 0.55,
  },
  game: {
    bpm: 132,
    padGain: 0.05,
    bassGain: 0.11,
    arpGain: 0.05,
    chords: [
      [45, 48, 52],
      [53, 57, 60],
      [43, 46, 50],
      [50, 53, 57],
    ],
    bass: [33, 33, 40, 33, 36, 33, 38, 40],
    arp: [69, 72, 76, 72, 69, 74, 77, 74],
    hats: true,
    arpType: 'triangle',
    arpLength: 0.12,
  },
  // One loop per sector, so entering a world also changes the ambience.
  valley: {
    bpm: 112,
    padGain: 0.06,
    bassGain: 0.08,
    arpGain: 0.05,
    chords: [
      [57, 60, 64],
      [55, 59, 62],
      [53, 57, 60],
      [52, 55, 59],
    ],
    bass: [45, 45, 41, 43],
    arp: [72, 76, 79, 76, 74, 77, 81, 77],
    hats: false,
    arpType: 'sine',
    arpLength: 0.5,
  },
  factory: {
    bpm: 142,
    padGain: 0.045,
    bassGain: 0.12,
    arpGain: 0.05,
    chords: [
      [45, 48, 52],
      [43, 46, 50],
      [41, 44, 48],
      [48, 51, 55],
    ],
    bass: [33, 33, 40, 33, 36, 33, 38, 40],
    arp: [69, 72, 76, 72, 69, 74, 77, 74],
    hats: true,
    arpType: 'triangle',
    arpLength: 0.14,
  },
  frozen: {
    bpm: 96,
    padGain: 0.075,
    bassGain: 0.07,
    arpGain: 0.045,
    chords: [
      [50, 53, 57],
      [48, 52, 55],
      [46, 50, 53],
      [45, 48, 52],
    ],
    bass: [38, 38, 36, 33],
    arp: [74, 77, 81, 77, 75, 79, 82, 79],
    hats: false,
    arpType: 'sine',
    arpLength: 0.55,
  },
  shadow: {
    bpm: 104,
    padGain: 0.07,
    bassGain: 0.085,
    arpGain: 0.04,
    chords: [
      [44, 47, 51],
      [43, 46, 50],
      [41, 44, 49],
      [46, 49, 53],
    ],
    bass: [32, 32, 39, 34],
    arp: [68, 71, 75, 74, 68, 73, 76, 75],
    hats: false,
    arpType: 'triangle',
    arpLength: 0.42,
  },
  core: {
    bpm: 154,
    padGain: 0.05,
    bassGain: 0.13,
    arpGain: 0.055,
    chords: [
      [45, 48, 52],
      [44, 47, 51],
      [43, 46, 50],
      [42, 45, 49],
    ],
    bass: [33, 33, 33, 40, 36, 33, 38, 40],
    arp: [81, 84, 88, 84, 81, 86, 89, 86],
    hats: true,
    arpType: 'triangle',
    arpLength: 0.12,
  },
};

class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.noiseBuffer = null;
    this.settings = { master: 0.8, music: 0.55, sfx: 0.8, musicMuted: false };
    this.track = null;
    this.timer = null;
    this.nextTime = 0;
    this.step = 0;
    this.pendingTrack = null;
    this.musicMuted = false;
    this.musicPaused = false;
    this.failed = false;
  }

  get ready() {
    return Boolean(this.ctx);
  }

  init() {
    if (this.ctx || this.failed) {
      this.resume();
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) {
      this.failed = true;
      return;
    }
    try {
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.connect(this.ctx.destination);

      this.musicBus = this.ctx.createGain();
      this.sfxBus = this.ctx.createGain();
      this.musicBus.connect(this.master);
      this.sfxBus.connect(this.master);

      this.noiseBuffer = this.createNoiseBuffer();
      this.applyVolumes();
      this.bindUnlock();

      if (this.pendingTrack && this.ctx.state === 'running') {
        const track = this.pendingTrack;
        this.pendingTrack = null;
        this.playMusic(track);
      }
    } catch (error) {
      console.warn('[AudioManager] Web Audio unavailable.', error);
      this.failed = true;
    }
  }

  resume() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => this.flushPending())
        .catch(() => {});
    } else if (this.ctx.state === 'running') {
      this.flushPending();
    }
  }

  /**
   * Autoplay policies block audio until a genuine gesture. Listen once for the
   * first pointer/key/touch interaction (never hover) and resume then.
   */
  bindUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const unlock = () => {
      this.unlock();
    };
    this.unlockHandler = unlock;
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    window.addEventListener('touchstart', unlock, { once: true, passive: true });
  }

  unlock() {
    this.init();
    this.resume();
  }

  flushPending() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.pendingTrack) return;
    const track = this.pendingTrack;
    this.pendingTrack = null;
    this.playMusic(track);
  }

  applyVolumes() {
    if (!this.ctx) return;
    const { master, music, sfx } = this.settings;
    const now = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(master * 0.9, now, 0.02);
    const musicLevel = this.musicMuted || this.musicPaused ? 0 : music * 0.34;
    this.musicBus.gain.setTargetAtTime(musicLevel, now, 0.025);
    this.sfxBus.gain.setTargetAtTime(sfx * 0.6, now, 0.02);
  }

  configure(settings) {
    if (!settings) return;
    this.settings = { ...this.settings, ...settings };
    this.musicMuted = Boolean(this.settings.musicMuted);
    this.applyVolumes();
  }

  get isMusicMuted() {
    return this.musicMuted;
  }

  setMusicMuted(muted) {
    this.musicMuted = Boolean(muted);
    this.settings.musicMuted = this.musicMuted;
    this.applyVolumes();
    return this.musicMuted;
  }

  toggleMusicMuted() {
    return this.setMusicMuted(!this.musicMuted);
  }

  pauseMusic() {
    this.musicPaused = true;
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    // Keep the current track and step so Resume can continue from this point.
    this.applyVolumes();
  }

  resumeMusic() {
    this.musicPaused = false;
    if (this.ctx?.state === 'running' && this.track) {
      this.nextTime = this.ctx.currentTime + 0.06;
      if (!this.timer) {
        this.timer = window.setInterval(() => this.schedule(), 90);
        this.schedule();
      }
    } else if (this.pendingTrack) {
      this.resume();
    }
    this.applyVolumes();
  }

  createNoiseBuffer() {
    const length = this.ctx.sampleRate * 1.2;
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  // ---------------------------------------------------------------- music ---
  playMusic(name) {
    if (!TRACKS[name]) return;
    // A scene requesting a track is an intentional transition back into
    // playback (for example Restart or returning to the main menu).
    this.musicPaused = false;

    if (!this.ctx) {
      this.pendingTrack = name;
      this.bindUnlock();
      return;
    }
    if (this.ctx.state !== 'running') {
      this.pendingTrack = name;
      this.bindUnlock();
      this.resume();
      return;
    }

    if (this.track !== name) {
      this.stopMusic();
      this.track = name;
      this.step = 0;
    }
    if (this.timer) {
      this.applyVolumes();
      return;
    }

    this.nextTime = this.ctx.currentTime + 0.06;
    this.timer = window.setInterval(() => this.schedule(), 90);
    this.schedule();
    this.applyVolumes();
  }

  stopMusic() {
    if (this.timer) window.clearInterval(this.timer);
    this.timer = null;
    this.track = null;
  }

  schedule() {
    if (!this.ctx || !this.track) return;
    const track = TRACKS[this.track];
    const stepDuration = 60 / track.bpm / 2; // eighth notes
    while (this.nextTime < this.ctx.currentTime + 0.45) {
      this.playStep(track, this.step, this.nextTime, stepDuration);
      this.step += 1;
      this.nextTime += stepDuration;
    }
  }

  playStep(track, step, time, stepDuration) {
    const chordIndex = Math.floor(step / 8) % track.chords.length;
    const chord = track.chords[chordIndex];

    if (step % 8 === 0) {
      chord.forEach((note, i) => {
        this.tone(
          midiToFreq(note),
          time + i * 0.02,
          stepDuration * 8.4,
          'sine',
          track.padGain,
          this.musicBus,
          { attack: 0.35, release: 1.4, filter: 1400 }
        );
      });
    }

    const bassNote = track.bass[step % track.bass.length];
    this.tone(midiToFreq(bassNote), time, stepDuration * 0.9, 'triangle', track.bassGain, this.musicBus, {
      attack: 0.01,
      release: 0.12,
      filter: 420,
    });

    const arpNote = track.arp[step % track.arp.length];
    this.tone(
      midiToFreq(arpNote + (step % 16 >= 8 ? 12 : 0)),
      time,
      stepDuration * (track.arpLength > 0.3 ? 6 : 1.2),
      track.arpType,
      track.arpGain,
      this.musicBus,
      { attack: 0.02, release: 0.3, filter: 2600 }
    );

    if (track.hats && step % 2 === 1) {
      this.noise(time, 0.045, 0.022, 7000, this.musicBus);
    }
  }

  // ------------------------------------------------------------------ sfx ---
  tone(freq, time, duration, type, gain, bus, opts = {}) {
    if (!this.ctx || !bus) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);

    const peak = Math.max(0.0001, gain);
    const attack = opts.attack ?? 0.008;
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(peak, time + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.05, duration));

    let node = osc;
    if (opts.filter) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = opts.filter;
      node.connect(filter);
      node = filter;
    }
    node.connect(env);
    env.connect(bus);
    osc.start(time);
    osc.stop(time + Math.max(0.06, duration + 0.05));
  }

  glide(freqFrom, freqTo, time, duration, type, gain, bus) {
    if (!this.ctx || !bus) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqFrom, time);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), time + duration);
    env.gain.setValueAtTime(0.0001, time);
    env.gain.exponentialRampToValueAtTime(gain, time + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    osc.connect(env);
    env.connect(bus);
    osc.start(time);
    osc.stop(time + duration + 0.04);
  }

  noise(time, duration, gain, freq = 3000, bus = this.sfxBus) {
    if (!this.ctx || !bus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq;
    filter.Q.value = 0.9;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gain, time);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    src.connect(filter);
    filter.connect(env);
    env.connect(bus);
    src.start(time);
    src.stop(time + duration + 0.02);
  }

  sfx(name) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + 0.005;
    const bus = this.sfxBus;
    switch (name) {
      case 'jump':
        this.glide(300, 620, t, 0.14, 'square', 0.12, bus);
        break;
      case 'doubleJump':
        this.glide(520, 1000, t, 0.16, 'triangle', 0.14, bus);
        break;
      case 'dash':
        this.noise(t, 0.22, 0.16, 2200, bus);
        this.glide(900, 180, t, 0.2, 'sawtooth', 0.05, bus);
        break;
      case 'land':
        this.noise(t, 0.08, 0.07, 500, bus);
        break;
      case 'orb':
        this.tone(880, t, 0.1, 'sine', 0.14, bus);
        this.tone(1320, t + 0.07, 0.14, 'sine', 0.1, bus);
        break;
      case 'specialOrb':
        [660, 990, 1320].forEach((f, i) => this.tone(f, t + i * 0.06, 0.22, 'sine', 0.13, bus));
        break;
      case 'powerup':
        [440, 660, 880, 1100].forEach((f, i) =>
          this.tone(f, t + i * 0.055, 0.2, 'triangle', 0.12, bus)
        );
        break;
      case 'checkpoint':
        [523, 659, 784].forEach((f, i) => this.tone(f, t + i * 0.05, 0.5, 'sine', 0.11, bus));
        break;
      case 'hurt':
        this.glide(240, 80, t, 0.32, 'sawtooth', 0.14, bus);
        this.noise(t, 0.2, 0.1, 900, bus);
        break;
      case 'death':
        this.glide(380, 55, t, 0.7, 'sawtooth', 0.16, bus);
        this.noise(t, 0.5, 0.12, 700, bus);
        break;
      case 'sectorEnter':
        [392, 523, 659, 784, 1047].forEach((f, i) =>
          this.tone(f, t + i * 0.07, 0.42, 'sine', 0.1, bus, { attack: 0.02 })
        );
        break;
      case 'portal':
        [523, 659, 784, 1047, 1319].forEach((f, i) =>
          this.tone(f, t + i * 0.09, 0.6, 'sine', 0.11, bus)
        );
        break;
      case 'star':
        this.tone(1046, t, 0.22, 'sine', 0.12, bus);
        break;
      case 'uiClick':
        this.tone(880, t, 0.05, 'square', 0.055, bus);
        this.tone(1320, t + 0.02, 0.06, 'square', 0.035, bus);
        break;
      case 'uiHover':
        this.tone(1200, t, 0.035, 'sine', 0.03, bus);
        break;
      default:
        break;
    }
  }
}

export const audio = new AudioManager();
