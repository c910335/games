/**
 * Procedural Web Audio synthesizer for Souls-like combat sound effects.
 * Zero external audio assets needed.
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxBus = null;
    this.muted = false;
    this.volume = 0.85;
    this.bossProfile = 'steel';
    this.noiseBuffer = null;
  }

  _initOutputBus() {
    if (!this.ctx || this.sfxBus) return;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -8;
    comp.knee.value = 10;
    comp.ratio.value = 10;
    comp.attack.value = 0.002;
    comp.release.value = 0.14;
    comp.connect(this.ctx.destination);

    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.value = this.volume;
    this.sfxBus.connect(comp);
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    if (this.sfxBus) {
      this.sfxBus.gain.value = this.volume;
    }
  }

  setBossProfile(profile) {
    this.bossProfile = profile || 'steel';
  }

  _jitter(span = 0.06) {
    return 1 + (Math.random() * 2 - 1) * span;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this._createNoiseBuffer(1.2);
      this._initOutputBus();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
    return this.muted;
  }

  toggleMute() {
    return this.setMuted(!this.muted);
  }

  _ready() {
    if (this.muted) return false;
    if (!this.ctx) this.unlock();
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  _createNoiseBuffer(duration) {
    const sr = this.ctx.sampleRate;
    const buf = this.ctx.createBuffer(1, Math.floor(sr * duration), sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  _noiseBurst({ duration = 0.16, freq = 900, endFreq = 300, q = 1.4, gain = 0.2, filterType = 'bandpass', delay = 0 }) {
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + duration);
    filter.Q.value = q;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0008, t + duration);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxBus || this.ctx.destination);
    src.start(t);
    src.stop(t + duration + 0.02);
  }

  _tone({ type = 'sine', freq = 220, endFreq = 110, duration = 0.25, gain = 0.2, delay = 0 }) {
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t + duration);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + duration);

    osc.connect(g);
    g.connect(this.sfxBus || this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  playSwing(heavy = false, charged = false) {
    if (!this._ready()) return;
    const j = this._jitter(0.06);
    this._noiseBurst({
      duration: charged ? 0.36 : heavy ? 0.28 : 0.17,
      freq: (charged ? 540 : heavy ? 680 : 1150) * j,
      endFreq: (charged ? 120 : heavy ? 170 : 340) * j,
      q: 1.8,
      gain: charged ? 0.34 : heavy ? 0.24 : 0.16,
    });
    if (heavy || charged) {
      this._tone({
        type: charged ? 'sawtooth' : 'triangle',
        freq: (charged ? 210 : 180) * j,
        endFreq: (charged ? 52 : 72) * j,
        duration: charged ? 0.32 : 0.22,
        gain: charged ? 0.18 : 0.12,
      });
    }
  }

  playChargeStart() {
    if (!this._ready()) return;
    this._tone({ type: 'triangle', freq: 185, endFreq: 310, duration: 0.42, gain: 0.1 });
  }

  playChargeFull() {
    if (!this._ready()) return;
    // Crisp golden steel "SHING!" full-charge flash chime
    this._tone({ type: 'sine', freq: 880, endFreq: 890, duration: 0.34, gain: 0.16 });
    this._tone({ type: 'triangle', freq: 1318.5, endFreq: 1320, duration: 0.28, gain: 0.12, delay: 0.015 });
    this._tone({ type: 'sine', freq: 1760, endFreq: 1740, duration: 0.22, gain: 0.08, delay: 0.025 });
  }

  playBossSwing(heavy = false, fire = false) {
    if (!this._ready()) return;
    const j = this._jitter(0.06);
    const profiles = {
      steel: { nFreq: 560, endFreq: 115, tone: 135, type: 'sawtooth', dur: 1.0 },
      blade_light: { nFreq: 1320, endFreq: 380, tone: 245, type: 'triangle', dur: 0.78 },
      colossus_iron: { nFreq: 280, endFreq: 68, tone: 74, type: 'sawtooth', dur: 1.25 },
      spectral: { nFreq: 980, endFreq: 240, tone: 310, type: 'sine', dur: 1.05 },
      thunder: { nFreq: 1650, endFreq: 320, tone: 180, type: 'square', dur: 0.92 },
      beast: { nFreq: 520, endFreq: 92, tone: 98, type: 'sawtooth', dur: 0.95 },
      frost: { nFreq: 1480, endFreq: 420, tone: 360, type: 'triangle', dur: 0.96 },
      holy: { nFreq: 1080, endFreq: 310, tone: 440, type: 'sine', dur: 1.0 },
      void: { nFreq: 760, endFreq: 150, tone: 195, type: 'triangle', dur: 0.92 },
      eclipse: { nFreq: 460, endFreq: 95, tone: 112, type: 'sawtooth', dur: 1.12 },
    };
    const p = profiles[this.bossProfile] || profiles.steel;
    const dur = (heavy ? 0.36 : 0.25) * p.dur;
    this._noiseBurst({
      duration: dur,
      freq: (heavy ? p.nFreq * 0.78 : p.nFreq) * j,
      endFreq: p.endFreq * j,
      q: this.bossProfile === 'frost' || this.bossProfile === 'blade_light' ? 2.1 : 1.5,
      gain: heavy ? 0.3 : 0.22,
    });
    this._tone({
      type: p.type,
      freq: (heavy ? p.tone * 0.85 : p.tone) * j,
      endFreq: Math.max(36, p.tone * 0.38) * j,
      duration: dur * 0.85,
      gain: this.bossProfile === 'colossus_iron' ? 0.16 : 0.1,
    });
    if (this.bossProfile === 'frost') {
      this._tone({ type: 'sine', freq: 1480 * j, endFreq: 960 * j, duration: 0.18, gain: 0.06, delay: 0.02 });
    } else if (this.bossProfile === 'thunder') {
      this._noiseBurst({ duration: 0.12, freq: 3400 * j, endFreq: 950, q: 2.2, gain: 0.14, delay: 0.02 });
    } else if (this.bossProfile === 'holy') {
      this._tone({ type: 'sine', freq: 880 * j, endFreq: 860 * j, duration: 0.24, gain: 0.055, delay: 0.02 });
    } else if (this.bossProfile === 'spectral') {
      this._tone({ type: 'sine', freq: 620 * j, endFreq: 290 * j, duration: 0.32, gain: 0.075, delay: 0.02 });
    }
    if (fire) {
      this._noiseBurst({ duration: 0.34, freq: 1400 * j, endFreq: 480, q: 0.8, gain: 0.14, filterType: 'bandpass', delay: 0.03 });
    }
  }

  playHit(heavy = false) {
    if (!this._ready()) return;
    const j = this._jitter(0.06);
    this._tone({ type: 'sine', freq: (heavy ? 135 : 175) * j, endFreq: 38, duration: heavy ? 0.24 : 0.15, gain: heavy ? 0.36 : 0.26 });
    this._noiseBurst({ duration: 0.11, freq: 1800 * j, endFreq: 420, q: 1.0, gain: heavy ? 0.24 : 0.17 });
  }

  playPlayerHurt() {
    if (!this._ready()) return;
    this._tone({ type: 'sawtooth', freq: 140, endFreq: 44, duration: 0.28, gain: 0.26 });
    this._noiseBurst({ duration: 0.18, freq: 900, endFreq: 180, q: 0.9, gain: 0.25 });
  }

  playBlock() {
    if (!this._ready()) return;
    // Heavy metallic shield clang
    this._tone({ type: 'triangle', freq: 520, endFreq: 310, duration: 0.22, gain: 0.22 });
    this._tone({ type: 'square', freq: 815, endFreq: 690, duration: 0.16, gain: 0.11 });
    this._tone({ type: 'sine', freq: 150, endFreq: 55, duration: 0.18, gain: 0.28 });
    this._noiseBurst({ duration: 0.09, freq: 2400, endFreq: 900, q: 2.0, gain: 0.16 });
  }

  playGuardBreak() {
    if (!this._ready()) return;
    this._tone({ type: 'sawtooth', freq: 290, endFreq: 68, duration: 0.45, gain: 0.28 });
    this._tone({ type: 'square', freq: 620, endFreq: 210, duration: 0.32, gain: 0.14 });
    this._noiseBurst({ duration: 0.28, freq: 1700, endFreq: 240, q: 1.1, gain: 0.25 });
  }

  playParryAttempt() {
    if (!this._ready()) return;
    this._noiseBurst({ duration: 0.13, freq: 1450, endFreq: 680, q: 2.2, gain: 0.12 });
    this._tone({ type: 'triangle', freq: 440, endFreq: 320, duration: 0.1, gain: 0.08 });
  }

  playParrySuccess() {
    if (!this._ready()) return;
    // Iconic Souls deep resonant boom + golden metallic chime!
    this._tone({ type: 'sine', freq: 120, endFreq: 34, duration: 0.65, gain: 0.48 });
    this._tone({ type: 'triangle', freq: 261.6, endFreq: 258, duration: 0.72, gain: 0.24 });
    this._tone({ type: 'sine', freq: 523.25, endFreq: 518, duration: 0.85, gain: 0.22, delay: 0.01 });
    this._tone({ type: 'sine', freq: 784, endFreq: 778, duration: 0.9, gain: 0.16, delay: 0.02 });
    this._tone({ type: 'triangle', freq: 1318, endFreq: 1260, duration: 0.55, gain: 0.1, delay: 0.015 });
    this._noiseBurst({ duration: 0.16, freq: 3200, endFreq: 1100, q: 1.5, gain: 0.18 });
  }

  playStagger(fromParry = false) {
    if (!this._ready()) return;
    if (fromParry) {
      // Resonant stance-broken hollow bell & knee-drop boom right after the parry clang
      this._tone({ type: 'sine', freq: 118, endFreq: 32, duration: 0.78, gain: 0.42, delay: 0.22 });
      this._tone({ type: 'triangle', freq: 587.33, endFreq: 576, duration: 0.95, gain: 0.16, delay: 0.22 });
      this._tone({ type: 'sine', freq: 880, endFreq: 866, duration: 1.05, gain: 0.13, delay: 0.25 });
      return;
    }
    // Iconic Souls / Elden Ring stance-break cue (routed through sfxBus limiter for zero clipping):
    // 1. Deep concussive sub-bass drop
    this._tone({ type: 'sine', freq: 132, endFreq: 28, duration: 0.9, gain: 0.44, delay: 0.015 });
    this._tone({ type: 'sawtooth', freq: 196, endFreq: 58, duration: 0.55, gain: 0.15, delay: 0.015 });
    // 2. Piercing golden hollow-bell / poise-shatter chime that cuts cleanly through BGM!
    this._tone({ type: 'triangle', freq: 587.33, endFreq: 578, duration: 1.05, gain: 0.21, delay: 0.02 });
    this._tone({ type: 'sine', freq: 880, endFreq: 870, duration: 1.15, gain: 0.19, delay: 0.035 });
    this._tone({ type: 'sine', freq: 1174.66, endFreq: 1158, duration: 1.1, gain: 0.14, delay: 0.05 });
    this._tone({ type: 'triangle', freq: 1760, endFreq: 1710, duration: 0.72, gain: 0.1, delay: 0.04 });
    // 3. Crisp armor/poise crack transient
    this._noiseBurst({ duration: 0.22, freq: 2900, endFreq: 680, q: 1.6, gain: 0.2, delay: 0.015 });
  }

  playCriticalThrust() {
    if (!this._ready()) return;
    this._tone({ type: 'sine', freq: 145, endFreq: 38, duration: 0.38, gain: 0.45 });
    this._noiseBurst({ duration: 0.16, freq: 2100, endFreq: 350, q: 1.0, gain: 0.3 });
    this._tone({ type: 'triangle', freq: 540, endFreq: 180, duration: 0.24, gain: 0.18 });
  }

  playCriticalFinish() {
    if (!this._ready()) return;
    this._tone({ type: 'sine', freq: 115, endFreq: 28, duration: 0.75, gain: 0.52 });
    this._tone({ type: 'sawtooth', freq: 190, endFreq: 55, duration: 0.52, gain: 0.2 });
    this._tone({ type: 'sine', freq: 587, endFreq: 560, duration: 0.7, gain: 0.16, delay: 0.02 });
    this._noiseBurst({ duration: 0.28, freq: 1600, endFreq: 220, q: 0.9, gain: 0.32 });
  }

  playRoll() {
    if (!this._ready()) return;
    this._noiseBurst({ duration: 0.2, freq: 520, endFreq: 190, q: 1.1, gain: 0.14, filterType: 'lowpass' });
  }

  playHeal() {
    if (!this._ready()) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this._tone({ type: 'sine', freq: f, endFreq: f * 1.01, duration: 0.42, gain: 0.11, delay: idx * 0.07 });
    });
  }

  playGroundSlam(fire = false) {
    if (!this._ready()) return;
    const j = this._jitter(0.06);
    const baseFreq = this.bossProfile === 'colossus_iron' ? 76 : this.bossProfile === 'frost' ? 115 : 96;
    this._tone({ type: 'sine', freq: baseFreq * j, endFreq: 24, duration: 0.58, gain: 0.45 });
    this._noiseBurst({ duration: 0.35, freq: (fire ? 950 : 620) * j, endFreq: 90, q: 0.8, gain: 0.34, filterType: 'lowpass' });
    if (this.bossProfile === 'colossus_iron') {
      // Heavy iron forge-anvil resonance
      this._tone({ type: 'triangle', freq: 320 * j, endFreq: 210 * j, duration: 0.42, gain: 0.16 });
    } else if (this.bossProfile === 'frost') {
      this._noiseBurst({ duration: 0.24, freq: 3100 * j, endFreq: 900, q: 1.8, gain: 0.18 });
    } else if (this.bossProfile === 'thunder') {
      this._noiseBurst({ duration: 0.28, freq: 2600 * j, endFreq: 420, q: 1.2, gain: 0.22 });
    }
  }

  playStatusProc(type = 'bleed') {
    if (!this._ready()) return;
    if (type === 'frost') {
      // Crystalline ice shatter + biting frost chime
      this._tone({ type: 'triangle', freq: 1560, endFreq: 680, duration: 0.38, gain: 0.22 });
      this._tone({ type: 'sine', freq: 2349, endFreq: 1180, duration: 0.46, gain: 0.16, delay: 0.02 });
      this._tone({ type: 'sine', freq: 130, endFreq: 42, duration: 0.42, gain: 0.36 });
      this._noiseBurst({ duration: 0.32, freq: 3800, endFreq: 950, q: 1.6, gain: 0.28 });
    } else {
      // Hemorrhage / Bleed visceral crimson burst!
      this._tone({ type: 'sawtooth', freq: 168, endFreq: 34, duration: 0.52, gain: 0.44 });
      this._tone({ type: 'square', freq: 310, endFreq: 92, duration: 0.26, gain: 0.16, delay: 0.02 });
      this._noiseBurst({ duration: 0.26, freq: 1400, endFreq: 220, q: 0.9, gain: 0.34 });
    }
  }

  playGrabTelegraph() {
    if (!this._ready()) return;
    // Ominous dark-ember suction hum warning that an unblockable grab is coming!
    this._tone({ type: 'sawtooth', freq: 105, endFreq: 255, duration: 0.78, gain: 0.14 });
    this._tone({ type: 'sine', freq: 210, endFreq: 510, duration: 0.72, gain: 0.12, delay: 0.05 });
    this._noiseBurst({ duration: 0.65, freq: 480, endFreq: 1680, q: 2.2, gain: 0.14 });
  }

  playGrabCatch() {
    if (!this._ready()) return;
    // Heavy armor crunch + metallic lock clamp!
    this._tone({ type: 'sine', freq: 140, endFreq: 42, duration: 0.32, gain: 0.42 });
    this._tone({ type: 'triangle', freq: 340, endFreq: 145, duration: 0.22, gain: 0.2 });
    this._noiseBurst({ duration: 0.14, freq: 1500, endFreq: 260, q: 1.2, gain: 0.26 });
  }

  playPhaseTransition() {
    if (!this._ready()) return;
    this._tone({ type: 'sawtooth', freq: 72, endFreq: 110, duration: 1.2, gain: 0.22 });
    this._tone({ type: 'sine', freq: 146.8, endFreq: 73.4, duration: 1.4, gain: 0.32, delay: 0.4 });
    this._noiseBurst({ duration: 1.1, freq: 700, endFreq: 1900, q: 0.7, gain: 0.22, delay: 0.25 });
  }

  playVictory() {
    if (!this._ready()) return;
    const chord = [220, 277.18, 329.63, 440, 554.37];
    chord.forEach((f, i) => {
      this._tone({ type: 'triangle', freq: f, endFreq: f, duration: 2.2, gain: 0.12, delay: i * 0.08 });
    });
  }

  playDeath() {
    if (!this._ready()) return;
    this._tone({ type: 'sine', freq: 98, endFreq: 52, duration: 1.8, gain: 0.35 });
    this._tone({ type: 'triangle', freq: 146.8, endFreq: 110, duration: 1.6, gain: 0.18, delay: 0.12 });
    this._tone({ type: 'sine', freq: 174.6, endFreq: 138.6, duration: 1.5, gain: 0.14, delay: 0.24 });
  }
}
