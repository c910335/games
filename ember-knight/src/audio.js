/**
 * Procedural Web Audio synthesizer for Souls-like combat sound effects.
 * Zero external audio assets needed.
 * Features a subtle 0.62s stereo stone-arena chamber reverb send so every sword swing,
 * shield clang, parry bell, and boss slam sits naturally inside the 3D colosseum!
 */
export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.sfxBus = null;
    this.sfxReverbWet = null;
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

    // Subtle short-tail stone-arena early-reflection chamber reverb (dry/wet ~82/18)
    // Connected AFTER sfxBus so volume/mute cleanly governs both dry & wet SFX!
    try {
      const convolver = this.ctx.createConvolver();
      convolver.buffer = this._createArenaChamberIR(this.ctx, 0.62);
      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 220;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;
      this.sfxReverbWet = this.ctx.createGain();
      this.sfxReverbWet.gain.value = this.muted || this.volume <= 0 ? 0 : 0.22;

      this.sfxBus.connect(convolver);
      convolver.connect(hp);
      hp.connect(lp);
      lp.connect(this.sfxReverbWet);
      this.sfxReverbWet.connect(comp);
    } catch {
      // Fallback gracefully to dry-only if ConvolverNode unsupported
    }
    this._syncOutputGains();
  }

  _syncOutputGains() {
    const active = !this.muted && this.volume > 0;
    if (this.sfxBus) {
      this.sfxBus.gain.value = active ? this.volume : 0;
    }
    if (this.sfxReverbWet) {
      this.sfxReverbWet.gain.value = active ? 0.22 : 0;
    }
  }

  _createArenaChamberIR(ctx, durationSec) {
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * durationSec);
    const ir = ctx.createBuffer(2, len, sr);
    const tapsL = [
      [0.011, 0.42],
      [0.024, -0.30],
      [0.041, 0.20],
    ];
    const tapsR = [
      [0.015, -0.40],
      [0.029, 0.28],
      [0.047, -0.19],
    ];
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const decay = Math.pow(1 - t, 2.8);
        const w = Math.random() * 2 - 1;
        const alpha = 0.48 * (1 - t * 0.65) + 0.08;
        lp += alpha * (w - lp);
        data[i] = lp * decay * 0.45;
      }
      for (const [sec, amp] of ch === 0 ? tapsL : tapsR) {
        const idx = Math.floor(sec * sr);
        if (idx >= 0 && idx < len) data[idx] += amp;
      }
    }
    return ir;
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    this._syncOutputGains();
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
    this._syncOutputGains();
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
    filter.frequency.setValueAtTime(Math.max(40, freq), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t + duration);
    filter.Q.value = q;

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.014, duration * 0.25));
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
    osc.frequency.setValueAtTime(Math.max(24, freq), t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), t + duration);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(gain, t + Math.min(0.012, duration * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0008, t + duration);

    osc.connect(g);
    g.connect(this.sfxBus || this.ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.02);
  }

  playSwing(heavy = false, charged = false, comboStep = 1) {
    if (!this._ready()) return;
    const j = this._jitter(0.05);
    const stepMult = comboStep === 2 ? 1.09 : comboStep === 3 ? 0.89 : 1.0;
    const pitch = j * (heavy || charged ? 1.0 : stepMult);

    this._noiseBurst({
      duration: charged ? 0.38 : heavy ? 0.29 : 0.18,
      freq: (charged ? 560 : heavy ? 700 : 1220) * pitch,
      endFreq: (charged ? 115 : heavy ? 165 : 320) * pitch,
      q: 1.85,
      gain: charged ? 0.34 : heavy ? 0.25 : 0.17,
    });
    // Subtle steel blade air-whistle shimmer
    this._tone({
      type: 'sine',
      freq: (charged ? 1640 : heavy ? 1320 : 1860) * pitch,
      endFreq: (charged ? 580 : heavy ? 520 : 880) * pitch,
      duration: charged ? 0.22 : 0.12,
      gain: charged ? 0.065 : heavy ? 0.042 : 0.032,
    });
    if (heavy || charged) {
      this._tone({
        type: charged ? 'sawtooth' : 'triangle',
        freq: (charged ? 215 : 185) * j,
        endFreq: (charged ? 50 : 70) * j,
        duration: charged ? 0.34 : 0.23,
        gain: charged ? 0.19 : 0.13,
      });
    }
  }

  playChargeStart() {
    if (!this._ready()) return;
    this._tone({ type: 'triangle', freq: 180, endFreq: 325, duration: 0.44, gain: 0.10 });
    this._tone({ type: 'sine', freq: 540, endFreq: 780, duration: 0.40, gain: 0.045, delay: 0.03 });
  }

  playChargeFull() {
    if (!this._ready()) return;
    // Crisp golden steel "SHING!" full-charge flash chime
    this._tone({ type: 'sine', freq: 880, endFreq: 890, duration: 0.36, gain: 0.16 });
    this._tone({ type: 'triangle', freq: 1318.5, endFreq: 1322, duration: 0.30, gain: 0.13, delay: 0.015 });
    this._tone({ type: 'sine', freq: 1760, endFreq: 1740, duration: 0.24, gain: 0.085, delay: 0.025 });
    this._noiseBurst({ duration: 0.12, freq: 3800, endFreq: 1900, q: 2.6, gain: 0.09, delay: 0.01 });
  }

  playBossSwing(heavy = false, fire = false) {
    if (!this._ready()) return;
    const j = this._jitter(0.06);
    const profiles = {
      steel: { nFreq: 560, endFreq: 115, tone: 135, type: 'sawtooth', dur: 1.0 },
      blade_light: { nFreq: 1360, endFreq: 390, tone: 255, type: 'triangle', dur: 0.78 },
      colossus_iron: { nFreq: 270, endFreq: 64, tone: 72, type: 'sawtooth', dur: 1.28 },
      spectral: { nFreq: 980, endFreq: 240, tone: 310, type: 'sine', dur: 1.05 },
      thunder: { nFreq: 1720, endFreq: 330, tone: 185, type: 'square', dur: 0.92 },
      beast: { nFreq: 500, endFreq: 88, tone: 92, type: 'sawtooth', dur: 0.96 },
      frost: { nFreq: 1540, endFreq: 430, tone: 370, type: 'triangle', dur: 0.96 },
      holy: { nFreq: 1120, endFreq: 310, tone: 440, type: 'sine', dur: 1.0 },
      void: { nFreq: 760, endFreq: 145, tone: 190, type: 'triangle', dur: 0.94 },
      eclipse: { nFreq: 450, endFreq: 90, tone: 108, type: 'sawtooth', dur: 1.14 },
    };
    const p = profiles[this.bossProfile] || profiles.steel;
    const dur = (heavy ? 0.37 : 0.26) * p.dur;
    this._noiseBurst({
      duration: dur,
      freq: (heavy ? p.nFreq * 0.78 : p.nFreq) * j,
      endFreq: p.endFreq * j,
      q: this.bossProfile === 'frost' || this.bossProfile === 'blade_light' ? 2.2 : 1.5,
      gain: heavy ? 0.31 : 0.22,
    });
    this._tone({
      type: p.type,
      freq: (heavy ? p.tone * 0.85 : p.tone) * j,
      endFreq: Math.max(34, p.tone * 0.36) * j,
      duration: dur * 0.85,
      gain: this.bossProfile === 'colossus_iron' || this.bossProfile === 'eclipse' ? 0.17 : 0.105,
    });

    // Bespoke Ten-Lords signature overtones
    if (this.bossProfile === 'blade_light') {
      this._tone({ type: 'sine', freq: 2280 * j, endFreq: 1240 * j, duration: 0.14, gain: 0.055, delay: 0.01 });
    } else if (this.bossProfile === 'frost') {
      this._tone({ type: 'sine', freq: 1580 * j, endFreq: 980 * j, duration: 0.20, gain: 0.07, delay: 0.018 });
      this._noiseBurst({ duration: 0.14, freq: 4200 * j, endFreq: 1600, q: 2.5, gain: 0.10, delay: 0.015 });
    } else if (this.bossProfile === 'thunder') {
      this._noiseBurst({ duration: 0.14, freq: 3800 * j, endFreq: 880, q: 2.4, gain: 0.16, delay: 0.015 });
      this._tone({ type: 'sawtooth', freq: 720 * j, endFreq: 140 * j, duration: 0.11, gain: 0.07, delay: 0.02 });
    } else if (this.bossProfile === 'holy') {
      this._tone({ type: 'sine', freq: 880 * j, endFreq: 865 * j, duration: 0.28, gain: 0.065, delay: 0.015 });
      this._tone({ type: 'triangle', freq: 1318 * j, endFreq: 1300 * j, duration: 0.22, gain: 0.045, delay: 0.025 });
    } else if (this.bossProfile === 'spectral') {
      this._tone({ type: 'sine', freq: 620 * j, endFreq: 270 * j, duration: 0.34, gain: 0.08, delay: 0.02 });
    } else if (this.bossProfile === 'beast') {
      // Feral throat-rasp sub growl
      this._tone({ type: 'sawtooth', freq: 118 * j, endFreq: 54 * j, duration: 0.24, gain: 0.13, delay: 0.01 });
      this._noiseBurst({ duration: 0.18, freq: 1100 * j, endFreq: 280, q: 1.1, gain: 0.14, delay: 0.01 });
    } else if (this.bossProfile === 'void') {
      this._tone({ type: 'sine', freq: 480 * j, endFreq: 165 * j, duration: 0.26, gain: 0.08, delay: 0.015 });
      this._tone({ type: 'triangle', freq: 960 * j, endFreq: 420 * j, duration: 0.20, gain: 0.05, delay: 0.025 });
    } else if (this.bossProfile === 'colossus_iron') {
      this._tone({ type: 'triangle', freq: 380 * j, endFreq: 250 * j, duration: 0.26, gain: 0.09, delay: 0.015 });
    } else if (this.bossProfile === 'eclipse') {
      this._tone({ type: 'sine', freq: 112 * j, endFreq: 42 * j, duration: 0.32, gain: 0.16, delay: 0.01 });
    }

    if (fire) {
      this._noiseBurst({ duration: 0.36, freq: 1450 * j, endFreq: 460, q: 0.8, gain: 0.15, filterType: 'bandpass', delay: 0.028 });
    }
  }

  playHit(heavy = false, charged = false) {
    if (!this._ready()) return;
    const j = this._jitter(0.06);
    // 1. Sub-bass visceral punch
    this._tone({
      type: 'sine',
      freq: (charged ? 155 : heavy ? 142 : 178) * j,
      endFreq: charged ? 32 : 38,
      duration: charged ? 0.30 : heavy ? 0.24 : 0.15,
      gain: charged ? 0.42 : heavy ? 0.36 : 0.26,
    });
    // 2. Crisp steel-on-armor metallic clang transient
    this._tone({
      type: 'triangle',
      freq: (charged ? 1320 : heavy ? 1160 : 1480) * j,
      endFreq: (charged ? 640 : heavy ? 540 : 760) * j,
      duration: charged ? 0.11 : 0.065,
      gain: charged ? 0.14 : heavy ? 0.10 : 0.075,
    });
    // 3. Crunchy impact tear/plate noise
    this._noiseBurst({
      duration: charged ? 0.16 : 0.11,
      freq: (charged ? 2200 : 1850) * j,
      endFreq: 380,
      q: 1.0,
      gain: charged ? 0.28 : heavy ? 0.24 : 0.17,
    });
    if (charged) {
      this._tone({ type: 'sine', freq: 660 * j, endFreq: 240 * j, duration: 0.22, gain: 0.14, delay: 0.01 });
    }
  }

  playPlayerHurt() {
    if (!this._ready()) return;
    const j = this._jitter(0.05);
    this._tone({ type: 'sawtooth', freq: 145 * j, endFreq: 42, duration: 0.28, gain: 0.26 });
    this._tone({ type: 'triangle', freq: 680 * j, endFreq: 260, duration: 0.09, gain: 0.08 }); // Armor plate jolt
    this._noiseBurst({ duration: 0.19, freq: 920 * j, endFreq: 175, q: 0.9, gain: 0.25 });
  }

  playBlock() {
    if (!this._ready()) return;
    const j = this._jitter(0.05);
    // Heavy steel kite-shield face thud + resonant dual metallic partials + spark hiss
    this._tone({ type: 'sine', freq: 162 * j, endFreq: 48, duration: 0.20, gain: 0.31 });
    this._tone({ type: 'triangle', freq: 525 * j, endFreq: 305 * j, duration: 0.24, gain: 0.22 });
    this._tone({ type: 'square', freq: 830 * j, endFreq: 695 * j, duration: 0.17, gain: 0.11 });
    this._tone({ type: 'sine', freq: 1420 * j, endFreq: 1180 * j, duration: 0.14, gain: 0.065, delay: 0.008 });
    this._noiseBurst({ duration: 0.10, freq: 2600 * j, endFreq: 880, q: 2.0, gain: 0.17 });
  }

  playGuardBreak() {
    if (!this._ready()) return;
    this._tone({ type: 'sawtooth', freq: 295, endFreq: 64, duration: 0.48, gain: 0.30 });
    this._tone({ type: 'square', freq: 635, endFreq: 195, duration: 0.34, gain: 0.15 });
    this._tone({ type: 'sine', freq: 120, endFreq: 32, duration: 0.50, gain: 0.34 });
    this._noiseBurst({ duration: 0.30, freq: 1800, endFreq: 220, q: 1.1, gain: 0.26 });
  }

  playParryAttempt() {
    if (!this._ready()) return;
    const j = this._jitter(0.04);
    this._noiseBurst({ duration: 0.13, freq: 1480 * j, endFreq: 680, q: 2.2, gain: 0.12 });
    this._tone({ type: 'triangle', freq: 455 * j, endFreq: 325 * j, duration: 0.11, gain: 0.085 });
  }

  playParrySuccess() {
    if (!this._ready()) return;
    // Iconic Souls deep resonant soul-boom + golden cathedral metallic chime + steel deflection ring!
    this._tone({ type: 'sine', freq: 122, endFreq: 30, duration: 0.72, gain: 0.50 });
    this._tone({ type: 'triangle', freq: 261.6, endFreq: 258, duration: 0.78, gain: 0.25 });
    this._tone({ type: 'sine', freq: 523.25, endFreq: 518, duration: 0.92, gain: 0.23, delay: 0.01 });
    this._tone({ type: 'sine', freq: 784, endFreq: 778, duration: 0.96, gain: 0.17, delay: 0.02 });
    this._tone({ type: 'triangle', freq: 1318.5, endFreq: 1270, duration: 0.60, gain: 0.11, delay: 0.015 });
    this._tone({ type: 'sine', freq: 2093, endFreq: 1980, duration: 0.38, gain: 0.065, delay: 0.018 });
    this._noiseBurst({ duration: 0.17, freq: 3400, endFreq: 1050, q: 1.6, gain: 0.20 });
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
    this._tone({ type: 'sine', freq: 132, endFreq: 28, duration: 0.9, gain: 0.44, delay: 0.015 });
    this._tone({ type: 'sawtooth', freq: 196, endFreq: 58, duration: 0.55, gain: 0.15, delay: 0.015 });
    this._tone({ type: 'triangle', freq: 587.33, endFreq: 578, duration: 1.05, gain: 0.21, delay: 0.02 });
    this._tone({ type: 'sine', freq: 880, endFreq: 870, duration: 1.15, gain: 0.19, delay: 0.035 });
    this._tone({ type: 'sine', freq: 1174.66, endFreq: 1158, duration: 1.1, gain: 0.14, delay: 0.05 });
    this._tone({ type: 'triangle', freq: 1760, endFreq: 1710, duration: 0.72, gain: 0.1, delay: 0.04 });
    this._noiseBurst({ duration: 0.22, freq: 2900, endFreq: 680, q: 1.6, gain: 0.2, delay: 0.015 });
  }

  playCriticalThrust() {
    if (!this._ready()) return;
    this._tone({ type: 'sine', freq: 148, endFreq: 36, duration: 0.40, gain: 0.46 });
    this._noiseBurst({ duration: 0.17, freq: 2200, endFreq: 340, q: 1.0, gain: 0.31 });
    this._tone({ type: 'triangle', freq: 560, endFreq: 175, duration: 0.25, gain: 0.19 });
    this._tone({ type: 'sine', freq: 1480, endFreq: 840, duration: 0.14, gain: 0.08 });
  }

  playCriticalFinish() {
    if (!this._ready()) return;
    this._tone({ type: 'sine', freq: 118, endFreq: 26, duration: 0.82, gain: 0.54 });
    this._tone({ type: 'sawtooth', freq: 195, endFreq: 52, duration: 0.56, gain: 0.21 });
    this._tone({ type: 'sine', freq: 587.33, endFreq: 560, duration: 0.76, gain: 0.17, delay: 0.02 });
    this._tone({ type: 'triangle', freq: 1174.66, endFreq: 1120, duration: 0.54, gain: 0.10, delay: 0.03 });
    this._noiseBurst({ duration: 0.30, freq: 1650, endFreq: 210, q: 0.9, gain: 0.33 });
  }

  playRoll() {
    if (!this._ready()) return;
    const j = this._jitter(0.06);
    // 1. Cloth & ground tumble
    this._noiseBurst({ duration: 0.21, freq: 540 * j, endFreq: 185, q: 1.1, gain: 0.14, filterType: 'lowpass' });
    // 2. Subtle medieval knight plate/chainmail clink
    this._tone({ type: 'triangle', freq: 2850 * j, endFreq: 2150 * j, duration: 0.055, gain: 0.036, delay: 0.03 });
    this._tone({ type: 'sine', freq: 3920 * j, endFreq: 3100 * j, duration: 0.045, gain: 0.024, delay: 0.11 });
    // 3. Soft weighted boot landing thump
    this._tone({ type: 'sine', freq: 96 * j, endFreq: 42, duration: 0.11, gain: 0.11, delay: 0.24 });
  }

  playHeal() {
    if (!this._ready()) return;
    // Authentic Souls Estus Flask: brief liquid drink + warm golden ember-fire swell + sacred D-major/5th glow!
    this._noiseBurst({ duration: 0.13, freq: 720, endFreq: 1280, q: 2.2, gain: 0.10 });
    this._noiseBurst({ duration: 0.58, freq: 520, endFreq: 1680, q: 0.9, gain: 0.13, delay: 0.10 });
    const notes = [293.66, 440.0, 587.33, 739.99, 880.0]; // Warm D4-A4-D5-F#5-A5 Estus bonfire chord
    notes.forEach((f, idx) => {
      this._tone({
        type: idx < 2 ? 'triangle' : 'sine',
        freq: f,
        endFreq: f * 1.006,
        duration: 0.68,
        gain: idx < 2 ? 0.085 : 0.095,
        delay: 0.08 + idx * 0.055,
      });
    });
  }

  playGroundSlam(fire = false) {
    if (!this._ready()) return;
    const j = this._jitter(0.06);
    const baseFreq = this.bossProfile === 'colossus_iron' ? 72 : this.bossProfile === 'frost' ? 112 : 94;
    this._tone({ type: 'sine', freq: baseFreq * j, endFreq: 23, duration: 0.62, gain: 0.46 });
    this._noiseBurst({ duration: 0.36, freq: (fire ? 980 : 620) * j, endFreq: 88, q: 0.8, gain: 0.35, filterType: 'lowpass' });
    if (this.bossProfile === 'colossus_iron') {
      // Heavy iron forge-anvil resonance
      this._tone({ type: 'triangle', freq: 320 * j, endFreq: 210 * j, duration: 0.48, gain: 0.18 });
      this._tone({ type: 'sine', freq: 685 * j, endFreq: 540 * j, duration: 0.32, gain: 0.09, delay: 0.01 });
    } else if (this.bossProfile === 'frost') {
      this._noiseBurst({ duration: 0.26, freq: 3300 * j, endFreq: 900, q: 1.9, gain: 0.20 });
      this._tone({ type: 'triangle', freq: 1840 * j, endFreq: 920 * j, duration: 0.24, gain: 0.09, delay: 0.015 });
    } else if (this.bossProfile === 'thunder') {
      this._noiseBurst({ duration: 0.30, freq: 2900 * j, endFreq: 390, q: 1.3, gain: 0.24 });
      this._tone({ type: 'sawtooth', freq: 520 * j, endFreq: 95 * j, duration: 0.20, gain: 0.10, delay: 0.01 });
    } else if (this.bossProfile === 'holy') {
      this._tone({ type: 'sine', freq: 587.33 * j, endFreq: 575 * j, duration: 0.46, gain: 0.11, delay: 0.015 });
    } else if (this.bossProfile === 'eclipse') {
      this._tone({ type: 'sawtooth', freq: 120 * j, endFreq: 34 * j, duration: 0.45, gain: 0.16, delay: 0.01 });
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

  playSpellCharge() {
    if (!this._ready()) return;
    // Crystalline ascending astral chime warning when an off-screen caster (Luna) begins channeling
    const j = this._jitter(0.04);
    this._tone({ type: 'sine', freq: 587.3 * j, endFreq: 880 * j, duration: 0.42, gain: 0.11 });
    this._tone({ type: 'triangle', freq: 1174.6 * j, endFreq: 1568 * j, duration: 0.36, gain: 0.08, delay: 0.04 });
  }

  playUiSelect() {
    if (!this._ready()) return;
    // Subtle restrained carved-stone & bronze UI tick (never harsh or loud)
    const j = this._jitter(0.03);
    this._tone({ type: 'triangle', freq: 520 * j, endFreq: 340 * j, duration: 0.065, gain: 0.065 });
    this._tone({ type: 'sine', freq: 1040 * j, endFreq: 860 * j, duration: 0.08, gain: 0.032, delay: 0.005 });
  }

  playFogGate() {
    if (!this._ready()) return;
    // Iconic Souls Fog-Gate Traverse atmospheric harmonic veil swell + misty whoosh
    this._noiseBurst({ duration: 0.82, freq: 340, endFreq: 1180, q: 0.85, gain: 0.16 });
    this._tone({ type: 'sine', freq: 110, endFreq: 146.83, duration: 0.85, gain: 0.16 });
    this._tone({ type: 'triangle', freq: 220, endFreq: 293.66, duration: 0.78, gain: 0.09, delay: 0.06 });
    this._tone({ type: 'sine', freq: 440, endFreq: 438, duration: 0.72, gain: 0.055, delay: 0.14 });
  }

  playPhaseTransition() {
    if (!this._ready()) return;
    this._tone({ type: 'sawtooth', freq: 72, endFreq: 110, duration: 1.25, gain: 0.22 });
    this._tone({ type: 'sine', freq: 146.8, endFreq: 73.4, duration: 1.45, gain: 0.32, delay: 0.4 });
    this._noiseBurst({ duration: 1.15, freq: 700, endFreq: 1950, q: 0.7, gain: 0.22, delay: 0.25 });
  }

  playVictory() {
    if (!this._ready()) return;
    const chord = [220, 277.18, 329.63, 440, 554.37];
    chord.forEach((f, i) => {
      this._tone({ type: 'triangle', freq: f, endFreq: f, duration: 2.3, gain: 0.12, delay: i * 0.08 });
    });
  }

  playDeath() {
    if (!this._ready()) return;
    this._tone({ type: 'sine', freq: 98, endFreq: 52, duration: 1.85, gain: 0.35 });
    this._tone({ type: 'triangle', freq: 146.8, endFreq: 110, duration: 1.65, gain: 0.18, delay: 0.12 });
    this._tone({ type: 'sine', freq: 174.6, endFreq: 138.6, duration: 1.55, gain: 0.14, delay: 0.24 });
  }
}
