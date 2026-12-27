/**
 * Cityseam (城市縫合) — 5-District Procedural Web Audio Atelier Soundscape & Key-Locked Foley (v3.1)
 * Features:
 * - Master DynamicsCompressorNode bus (zero clipping during simultaneous multi-event steps)
 * - Procedural stereo room-reverb ConvolverNode (1.25s warm lowpass IR)
 * - 4-bar A-B-A-C phrasing with breathing rest measures, soft triad chord pads & velocity humanization
 * - 5 distinct city-district timbres & harmonic keys (Kalimba, Glass Harp, Marimba, Twilight Rhodes, Celesta+Cello)
 * - Key-locked musical foley (pin, paper-fold stitch, tailor's shears snip, wood-tap step, crate slide,
 *   walkway hum, steel pile clink, hydrant quench, timber ignite, gate chime, metro bell, signal tick, hint, win, fail)
 * - Progressive multi-seam stasis lowpass filter (`setPleatStasis(count)`)
 */

const CHAPTER_THEMES = {
  1: {
    // C Major / Lydian — Morning Old Town (Warm Wooden Kalimba)
    tempoSec: 0.48,
    timbre: 'kalimba',
    rootMult: 1.0, // C5 = 523.25
    scale: [523.25, 587.33, 659.25, 739.99, 783.99, 880.0, 987.77, 1046.5],
    notesA: [523.25, 659.25, 739.99, 0, 783.99, 659.25, 587.33, 0, 440.0, 523.25, 659.25, 0, 587.33, 523.25, 392.0, 0],
    notesB: [659.25, 783.99, 880.0, 0, 739.99, 659.25, 523.25, 0, 587.33, 659.25, 783.99, 0, 659.25, 587.33, 523.25, 0],
    notesC: [783.99, 0, 659.25, 0, 587.33, 659.25, 523.25, 0, 0, 440.0, 523.25, 0, 659.25, 0, 523.25, 0],
    bass: [261.63, 293.66, 220.0, 196.0],
    chords: [
      [261.63, 329.63, 392.0],
      [293.66, 369.99, 440.0],
      [220.0, 261.63, 329.63],
      [196.0, 246.94, 293.66],
    ],
  },
  2: {
    // D Dorian — Blue Canal Quarter (Shimmering Glass Harp)
    tempoSec: 0.45,
    timbre: 'harp',
    rootMult: 1.1225, // D5 = 587.33
    scale: [587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66],
    notesA: [587.33, 659.25, 698.46, 880.0, 783.99, 0, 698.46, 659.25, 523.25, 659.25, 783.99, 0, 698.46, 587.33, 523.25, 0],
    notesB: [698.46, 783.99, 880.0, 1046.5, 880.0, 0, 783.99, 698.46, 659.25, 587.33, 698.46, 0, 659.25, 523.25, 587.33, 0],
    notesC: [880.0, 0, 698.46, 783.99, 659.25, 0, 0, 587.33, 523.25, 0, 659.25, 0, 698.46, 0, 587.33, 0],
    bass: [293.66, 261.63, 220.0, 293.66],
    chords: [
      [293.66, 349.23, 440.0],
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [293.66, 349.23, 440.0],
    ],
  },
  3: {
    // G Major — Metro Works (Tactile Wooden Marimba + Subtle Clockwork Pulse)
    tempoSec: 0.43,
    timbre: 'marimba',
    rootMult: 0.7492, // G4 = 392.0 -> octave G5 = 783.99
    scale: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99],
    notesA: [392.0, 493.88, 587.33, 659.25, 587.33, 0, 493.88, 440.0, 440.0, 523.25, 659.25, 0, 587.33, 493.88, 392.0, 0],
    notesB: [493.88, 587.33, 783.99, 659.25, 587.33, 0, 523.25, 493.88, 440.0, 587.33, 659.25, 0, 587.33, 440.0, 392.0, 0],
    notesC: [587.33, 0, 493.88, 0, 659.25, 587.33, 0, 440.0, 523.25, 0, 493.88, 0, 440.0, 0, 392.0, 0],
    bass: [196.0, 220.0, 164.81, 196.0],
    chords: [
      [196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94],
      [196.0, 246.94, 293.66],
    ],
  },
  4: {
    // Eb Major — Twilight Viaduct (Warm Tremolo Rhodes Electric Piano)
    tempoSec: 0.52,
    timbre: 'rhodes',
    rootMult: 1.1892, // Eb5 = 622.25
    scale: [622.25, 698.46, 783.99, 830.61, 932.33, 1046.5, 1174.66, 1244.51],
    notesA: [622.25, 783.99, 932.33, 0, 880.0, 783.99, 698.46, 0, 587.33, 698.46, 932.33, 0, 783.99, 698.46, 622.25, 0],
    notesB: [783.99, 932.33, 1046.5, 0, 932.33, 783.99, 698.46, 0, 622.25, 783.99, 932.33, 0, 830.61, 783.99, 622.25, 0],
    notesC: [932.33, 0, 783.99, 0, 698.46, 0, 622.25, 0, 0, 783.99, 698.46, 0, 622.25, 0, 466.16, 0],
    bass: [155.56, 196.0, 174.61, 233.08],
    chords: [
      [155.56, 196.0, 233.08, 293.66],
      [196.0, 233.08, 293.66],
      [174.61, 207.65, 261.63],
      [233.08, 293.66, 349.23],
    ],
  },
  5: {
    // A Minor / Aeolian — Heritage Restoration (Crystalline Celesta + Warm Cello Drone)
    tempoSec: 0.49,
    timbre: 'celesta',
    rootMult: 0.8409, // A4 = 440 -> octave A5 = 880
    scale: [440.0, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99, 880.0],
    notesA: [440.0, 523.25, 659.25, 783.99, 880.0, 0, 783.99, 659.25, 587.33, 523.25, 440.0, 0, 523.25, 659.25, 587.33, 0],
    notesB: [523.25, 659.25, 783.99, 1046.5, 880.0, 0, 783.99, 659.25, 659.25, 587.33, 523.25, 0, 587.33, 523.25, 440.0, 0],
    notesC: [880.0, 0, 659.25, 0, 587.33, 659.25, 523.25, 0, 0, 587.33, 523.25, 0, 493.88, 0, 440.0, 0],
    bass: [220.0, 174.61, 196.0, 220.0],
    chords: [
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63],
    ],
  },
};

export class SeamcraftAudio {
  constructor() {
    this.ctx = null;
    this.masterOut = null;
    this.bgmBus = null;
    this.bgmFilter = null;
    this.sfxBus = null;
    this.sfxEnabled = true;
    this.bgmEnabled = true;
    this.reducedMotion = false;
    this.sfxVol = 0.85;
    this.bgmVol = 0.55;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.nextNoteTime = 0;
    this.chapterId = 1;
    this.pleatStasisCount = 0;
    this.pageHidden = false;
  }

  _theme() {
    return CHAPTER_THEMES[this.chapterId] || CHAPTER_THEMES[1];
  }

  vibrate(pattern) {
    if (!this.sfxEnabled || this.reducedMotion) return;
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(pattern);
      }
    } catch {
      // ignore unsupported browsers
    }
  }

  handleVisibilityChange(hidden) {
    this.pageHidden = !!hidden;
    if (!this.ctx) return;
    if (this.pageHidden) {
      if (this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
    } else if (this.bgmEnabled || this.sfxEnabled) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().then(() => {
          if (this.ctx) this.nextNoteTime = this.ctx.currentTime + 0.08;
        }).catch(() => {});
      }
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this._initAudioGraph();
    }
    if (this.ctx.state === 'suspended' && !this.pageHidden) {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  _createRoomIR(duration = 1.25) {
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * duration));
    const ir = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / len;
        const env = Math.pow(1 - t, 2.7);
        const white = Math.random() * 2 - 1;
        // One-pole lowpass softens the room tail into warm wooden acoustics
        lp = lp * 0.72 + white * 0.28;
        data[i] = lp * env;
      }
    }
    return ir;
  }

  _initAudioGraph() {
    if (!this.ctx) return;

    // Master protective compressor prevents clipping during multi-event combos
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -10;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.005;
    comp.release.value = 0.14;
    comp.connect(this.ctx.destination);
    this.masterOut = comp;

    // SFX bus -> master compressor
    const sfxBus = this.ctx.createGain();
    sfxBus.gain.value = 1.0;
    sfxBus.connect(comp);
    this.sfxBus = sfxBus;

    // BGM bus -> progressive stasis lowpass -> dry + warm stereo ConvolverNode reverb
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this._stasisCutoff(this.pleatStasisCount);

    const bus = this.ctx.createGain();
    bus.gain.value = 1.0;
    bus.connect(filter);
    filter.connect(comp);

    try {
      const convolver = this.ctx.createConvolver();
      convolver.buffer = this._createRoomIR(1.25);
      const wet = this.ctx.createGain();
      wet.gain.value = 0.30;
      filter.connect(convolver);
      convolver.connect(wet);
      wet.connect(comp);
    } catch {
      // Fallback soft delay if ConvolverNode unavailable
      const delay = this.ctx.createDelay(0.5);
      delay.delayTime.value = 0.26;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.22;
      filter.connect(delay).connect(wet).connect(comp);
    }

    this.bgmBus = bus;
    this.bgmFilter = filter;
  }

  _stasisCutoff(count) {
    if (count >= 2) return 960;
    if (count === 1) return 1420;
    return 3400;
  }

  setChapter(chapterId) {
    const nextId = CHAPTER_THEMES[chapterId] ? chapterId : 1;
    if (nextId === this.chapterId) return;
    this.chapterId = nextId;
    this.bgmStep = 0;
  }

  setPleatStasis(activeOrCount) {
    const nextCount = typeof activeOrCount === 'number' ? Math.max(0, activeOrCount) : activeOrCount ? 1 : 0;
    this.pleatStasisCount = nextCount;
    if (this.bgmFilter && this.ctx) {
      this.bgmFilter.frequency.setTargetAtTime(this._stasisCutoff(nextCount), this.ctx.currentTime, 0.14);
    }
  }

  setSettings({ sfxEnabled, bgmEnabled, sfxVol, bgmVol, reducedMotion }) {
    if (typeof sfxEnabled === 'boolean') this.sfxEnabled = sfxEnabled;
    if (typeof bgmEnabled === 'boolean') this.bgmEnabled = bgmEnabled;
    if (typeof reducedMotion === 'boolean') this.reducedMotion = reducedMotion;
    if (typeof sfxVol === 'number') this.sfxVol = Math.max(0, Math.min(1, sfxVol));
    if (typeof bgmVol === 'number') this.bgmVol = Math.max(0, Math.min(1, bgmVol));
    if (!this.bgmEnabled) {
      this.stopBgm();
    } else if (this.ctx && !this.bgmTimer) {
      this.startBgm();
    }
  }

  _playVoice(freq, time, vol, timbre, dest) {
    const human = 0.88 + Math.random() * 0.22;
    const v = vol * human;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();

    if (timbre === 'marimba') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(v * 1.12, time + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.52);
      osc.connect(g).connect(dest);
      osc.start(time);
      osc.stop(time + 0.56);
    } else if (timbre === 'harp') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(v, time + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 1.05);
      osc.connect(g).connect(dest);
      osc.start(time);
      osc.stop(time + 1.1);

      const spark = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      spark.type = 'sine';
      spark.frequency.setValueAtTime(freq * 3, time);
      sg.gain.setValueAtTime(0.0001, time);
      sg.gain.exponentialRampToValueAtTime(v * 0.14, time + 0.01);
      sg.gain.exponentialRampToValueAtTime(0.0001, time + 0.30);
      spark.connect(sg).connect(dest);
      spark.start(time);
      spark.stop(time + 0.34);
    } else if (timbre === 'rhodes') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 4.4;
      lfoGain.gain.value = v * 0.16;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(v * 1.05, time + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 1.25);
      lfo.connect(lfoGain).connect(g.gain);
      osc.connect(g).connect(dest);
      osc.start(time);
      lfo.start(time);
      osc.stop(time + 1.3);
      lfo.stop(time + 1.3);

      const tine = this.ctx.createOscillator();
      const tg = this.ctx.createGain();
      tine.type = 'sine';
      tine.frequency.setValueAtTime(freq * 2, time);
      tg.gain.setValueAtTime(0.0001, time);
      tg.gain.exponentialRampToValueAtTime(v * 0.22, time + 0.01);
      tg.gain.exponentialRampToValueAtTime(0.0001, time + 0.25);
      tine.connect(tg).connect(dest);
      tine.start(time);
      tine.stop(time + 0.28);
    } else if (timbre === 'celesta') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(v * 0.95, time + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 1.15);
      osc.connect(g).connect(dest);
      osc.start(time);
      osc.stop(time + 1.2);

      const bell = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(freq * 2, time);
      bg.gain.setValueAtTime(0.0001, time);
      bg.gain.exponentialRampToValueAtTime(v * 0.30, time + 0.008);
      bg.gain.exponentialRampToValueAtTime(0.0001, time + 0.45);
      bell.connect(bg).connect(dest);
      bell.start(time);
      bell.stop(time + 0.48);
    } else {
      // Warm wooden kalimba (Ch.1)
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.exponentialRampToValueAtTime(v, time + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.85);
      osc.connect(g).connect(dest);
      osc.start(time);
      osc.stop(time + 0.9);

      const over = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      over.type = 'sine';
      over.frequency.setValueAtTime(freq * 2, time);
      og.gain.setValueAtTime(0.0001, time);
      og.gain.exponentialRampToValueAtTime(v * 0.24, time + 0.012);
      og.gain.exponentialRampToValueAtTime(0.0001, time + 0.32);
      over.connect(og).connect(dest);
      over.start(time);
      over.stop(time + 0.36);
    }
  }

  _scheduleBgmStep(time) {
    const curTheme = this._theme();
    // 4-bar A-B-A-C phrasing (bar 2 = quiet breathing A, bar 3 = gentle resolving C)
    const barIdx = Math.floor(this.bgmStep / 16) % 4;
    const phrase = barIdx === 1 ? curTheme.notesB : barIdx === 3 ? curTheme.notesC : curTheme.notesA;
    const idx = this.bgmStep % phrase.length;
    const freq = phrase[idx];
    const vol = 0.038 * this.bgmVol;
    const dest = this.bgmBus || this.masterOut || this.ctx.destination;

    if (vol <= 0.0002) return;

    // Gentle melody voice (slightly softer on bar 2 for breathing dynamics)
    if (freq > 0) {
      const barScale = barIdx === 2 ? 0.72 : 1.0;
      this._playVoice(freq, time, vol * barScale, curTheme.timbre, dest);
    }

    // Soft rhythmic brush / clockwork pulse on Ch.3 Metro Works
    if (curTheme.timbre === 'marimba' && idx % 2 === 0 && barIdx !== 3) {
      const tick = this.ctx.createOscillator();
      const tg = this.ctx.createGain();
      tick.type = 'triangle';
      tick.frequency.setValueAtTime(idx % 4 === 0 ? 1180 : 880, time);
      tg.gain.setValueAtTime(0.0001, time);
      tg.gain.exponentialRampToValueAtTime(vol * 0.14, time + 0.004);
      tg.gain.exponentialRampToValueAtTime(0.0001, time + 0.04);
      tick.connect(tg).connect(dest);
      tick.start(time);
      tick.stop(time + 0.05);
    }

    // Warm chord pad + bass every 4 beats
    if (idx % 4 === 0) {
      const chordIdx = Math.floor(idx / 4) % curTheme.chords.length;
      const chord = curTheme.chords[chordIdx];
      const padDur = curTheme.tempoSec * 4.1;
      for (const cf of chord) {
        const pOsc = this.ctx.createOscillator();
        const pGain = this.ctx.createGain();
        pOsc.type = 'sine';
        pOsc.frequency.setValueAtTime(cf, time);
        pGain.gain.setValueAtTime(0.0001, time);
        pGain.gain.exponentialRampToValueAtTime(vol * 0.24, time + 0.22);
        pGain.gain.exponentialRampToValueAtTime(0.0001, time + padDur);
        pOsc.connect(pGain).connect(dest);
        pOsc.start(time);
        pOsc.stop(time + padDur + 0.05);
      }

      const bFreq = curTheme.bass[chordIdx % curTheme.bass.length];
      const bOsc = this.ctx.createOscillator();
      const bGain = this.ctx.createGain();
      bOsc.type = curTheme.timbre === 'celesta' ? 'triangle' : 'sine';
      bOsc.frequency.setValueAtTime(bFreq * 0.5, time);
      bGain.gain.setValueAtTime(0.0001, time);
      bGain.gain.exponentialRampToValueAtTime(vol * 0.65, time + 0.08);
      bGain.gain.exponentialRampToValueAtTime(0.0001, time + padDur);
      bOsc.connect(bGain).connect(dest);
      bOsc.start(time);
      bOsc.stop(time + padDur + 0.05);
    }
  }

  startBgm() {
    if (!this.bgmEnabled || this.bgmTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.nextNoteTime = ctx.currentTime + 0.06;
    this.bgmTimer = window.setInterval(() => {
      if (this.pageHidden || !this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const curTheme = this._theme();
      if (this.nextNoteTime < this.ctx.currentTime - 0.5) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }
      while (this.nextNoteTime < this.ctx.currentTime + 0.24) {
        this._scheduleBgmStep(this.nextNoteTime);
        this.nextNoteTime += curTheme.tempoSec;
        this.bgmStep++;
      }
    }, 100);
  }

  stopBgm() {
    if (this.bgmTimer) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  _sfxDest() {
    return this.sfxBus || this.masterOut || this.ctx.destination;
  }

  _noiseBurst(duration, filterFreq, q, gainPeak, now) {
    if (gainPeak <= 0.0002) return;
    const ctx = this.ctx;
    const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainPeak, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter).connect(g).connect(this._sfxDest());
    src.start(now);
  }

  playPin() {
    this.vibrate(8);
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sc = this._theme().scale;
    const f0 = sc[2] || 659.25;
    const f1 = sc[4] || 783.99;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f0, now);
    osc.frequency.exponentialRampToValueAtTime(f1 * 1.2, now + 0.055);
    g.gain.setValueAtTime(0.10 * this.sfxVol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(g).connect(this._sfxDest());
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playUndo() {
    this.vibrate(10);
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sc = this._theme().scale;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(sc[2] || 580, now);
    osc.frequency.exponentialRampToValueAtTime((sc[0] || 440) * 0.75, now + 0.10);
    g.gain.setValueAtTime(0.095 * this.sfxVol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(g).connect(this._sfxDest());
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playHint() {
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sc = this._theme().scale;
    [sc[4], sc[7]].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.07);
      g.gain.setValueAtTime(0.085 * this.sfxVol, now + idx * 0.07);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.07 + 0.28);
      osc.connect(g).connect(this._sfxDest());
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.30);
    });
  }

  playStitch(pleatCount = 1) {
    this.vibrate([12, 18, 14]);
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sc = this._theme().scale;
    const shift = pleatCount >= 3 ? 2 : pleatCount === 2 ? 1 : 0;
    // Crisp architectural paper-fold rustle + taut thread zip
    this._noiseBurst(0.14, 1350 + shift * 220, 1.3, 0.13 * this.sfxVol, now);
    this._noiseBurst(0.08, 3200, 2.2, 0.06 * this.sfxVol, now + 0.09);
    // Key-locked triad arpeggio aligned to active district!
    [sc[shift], sc[2 + shift], sc[4 + shift]].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.042);
      g.gain.setValueAtTime(0.08 * this.sfxVol, now + idx * 0.042);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.042 + 0.26);
      osc.connect(g).connect(this._sfxDest());
      osc.start(now + idx * 0.042);
      osc.stop(now + idx * 0.042 + 0.28);
    });
  }

  playSnip() {
    this.vibrate(14);
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Crisp metallic tailor's brass shears dual-blade snick + elastic thread recoil!
    this._noiseBurst(0.045, 5000, 3.4, 0.18 * this.sfxVol, now + 0.08);
    this._noiseBurst(0.055, 3600, 2.4, 0.20 * this.sfxVol, now + 0.125);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1180, now + 0.11);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.24);
    g.gain.setValueAtTime(0.085 * this.sfxVol, now + 0.11);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
    osc.connect(g).connect(this._sfxDest());
    osc.start(now + 0.11);
    osc.stop(now + 0.26);
  }

  playStep() {
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitchJitter = 0.94 + Math.random() * 0.12;
    // Tactile miniature wooden figurine footstep tap + subtle paperboard thud
    this._noiseBurst(0.032, 950 * pitchJitter, 1.8, 0.06 * this.sfxVol, now);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280 * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(145 * pitchJitter, now + 0.065);
    g.gain.setValueAtTime(0.11 * this.sfxVol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(g).connect(this._sfxDest());
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playPush() {
    this.vibrate(12);
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this._noiseBurst(0.11, 520, 1.2, 0.14 * this.sfxVol, now);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(105, now + 0.11);
    g.gain.setValueAtTime(0.12 * this.sfxVol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    osc.connect(g).connect(this._sfxDest());
    osc.start(now);
    osc.stop(now + 0.13);
  }

  playGlide() {
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sc = this._theme().scale;
    this._noiseBurst(0.19, 2200, 1.8, 0.10 * this.sfxVol, now);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(sc[0], now);
    osc.frequency.exponentialRampToValueAtTime(sc[4], now + 0.18);
    g.gain.setValueAtTime(0.065 * this.sfxVol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.20);
    osc.connect(g).connect(this._sfxDest());
    osc.start(now);
    osc.stop(now + 0.21);
  }

  playBounce() {
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(195, now);
    osc.frequency.exponentialRampToValueAtTime(325, now + 0.07);
    g.gain.setValueAtTime(0.11 * this.sfxVol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.10);
    osc.connect(g).connect(this._sfxDest());
    osc.start(now);
    osc.stop(now + 0.11);
  }

  playRivetClink() {
    this.vibrate([22, 24, 18]);
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [320, 470].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, now + i * 0.05);
      g.gain.setValueAtTime(0.065 * this.sfxVol, now + i * 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.05 + 0.12);
      osc.connect(g).connect(this._sfxDest());
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.14);
    });
  }

  playExtinguish() {
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._noiseBurst(0.32, 2600, 0.9, 0.17 * this.sfxVol, ctx.currentTime);
  }

  playIgnite() {
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    this._noiseBurst(0.22, 650, 1.2, 0.17 * this.sfxVol, ctx.currentTime);
  }

  playSwitch(open) {
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sc = this._theme().scale;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(open ? sc[2] : sc[4], now);
    osc.frequency.exponentialRampToValueAtTime(open ? sc[5] : sc[0], now + 0.12);
    g.gain.setValueAtTime(0.10 * this.sfxVol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g).connect(this._sfxDest());
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playMetroWarp() {
    this.vibrate([10, 16, 12]);
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sc = this._theme().scale;
    // Key-locked urban metro arrival chime + subterranean whoosh
    this._noiseBurst(0.14, 1600, 1.5, 0.075 * this.sfxVol, now);
    [sc[2], sc[4], sc[7]].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.055);
      g.gain.setValueAtTime(0.085 * this.sfxVol, now + idx * 0.055);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.24);
      osc.connect(g).connect(this._sfxDest());
      osc.start(now + idx * 0.055);
      osc.stop(now + idx * 0.055 + 0.26);
    });
  }

  playSignalTick() {
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1420, now);
    osc.frequency.exponentialRampToValueAtTime(920, now + 0.032);
    g.gain.setValueAtTime(0.048 * this.sfxVol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
    osc.connect(g).connect(this._sfxDest());
    osc.start(now);
    osc.stop(now + 0.048);
  }

  playWin(metPar = false) {
    this.vibrate(metPar ? [14, 24, 14, 24, 18, 28, 42] : [18, 28, 28]);
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const sc = this._theme().scale;
    const dest = this._sfxDest();
    const vol = this.sfxVol;

    if (!metPar) {
      // Standard clear: cozy, warm 3-note wooden station arrival chime (Do -> Mi -> Sol)
      const notes = [sc[0], sc[2], sc[4]];
      notes.forEach((f, idx) => {
        const t = now + idx * 0.115;
        const osc = ctx.createOscillator();
        const body = ctx.createOscillator();
        const filt = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = 'triangle';
        body.type = 'sine';
        osc.frequency.setValueAtTime(f, t);
        body.frequency.setValueAtTime(f * 0.5, t);
        filt.type = 'lowpass';
        filt.frequency.setValueAtTime(1600, t);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.linearRampToValueAtTime(0.085 * vol, t + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
        osc.connect(filt);
        body.connect(filt);
        filt.connect(g).connect(dest);
        osc.start(t);
        body.start(t);
        osc.stop(t + 0.45);
        body.stop(t + 0.45);
      });
      return;
    }

    // Optimal clear (★): Grand Clock-Tower Bell Fanfare + Sparkling Celesta Cascade!
    // 1. Immediate warm golden bell strike at t=0 so optimal clear is unmistakably distinct from beat 1
    [sc[0] * 0.5, sc[0], sc[4], sc[7]].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx === 0 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(f, now);
      const amp = (idx === 0 ? 0.075 : idx === 3 ? 0.065 : 0.055) * vol;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
      osc.connect(g).connect(dest);
      osc.start(now);
      osc.stop(now + 0.58);
    });

    // 2. Crisp rising celesta sparkle arpeggio with harmonic shimmer
    const arp = [sc[2], sc[4], sc[7], sc[2] * 2, sc[4] * 2];
    arp.forEach((f, idx) => {
      const t = now + 0.085 + idx * 0.068;
      const main = ctx.createOscillator();
      const overtone = ctx.createOscillator();
      const g = ctx.createGain();
      const og = ctx.createGain();
      main.type = 'sine';
      overtone.type = 'triangle';
      main.frequency.setValueAtTime(f, t);
      overtone.frequency.setValueAtTime(Math.min(5800, f * 2), t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.088 * vol, t + 0.007);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
      og.gain.setValueAtTime(0.022 * vol, t);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      main.connect(g).connect(dest);
      overtone.connect(og).connect(dest);
      main.start(t);
      overtone.start(t);
      main.stop(t + 0.49);
      overtone.stop(t + 0.18);
    });

    // 3. Triumphant shimmering finale chord with gentle clock-tower chorus bell decay
    const finaleT = now + 0.44;
    const chord = [sc[0], sc[4], sc[7], sc[2] * 2, sc[7] * 2];
    chord.forEach((f, idx) => {
      const a = ctx.createOscillator();
      const b = ctx.createOscillator();
      const g = ctx.createGain();
      a.type = idx < 2 ? 'triangle' : 'sine';
      b.type = 'sine';
      a.frequency.setValueAtTime(f, finaleT);
      b.frequency.setValueAtTime(Math.min(6200, f * 1.004), finaleT);
      const amp = (idx >= 3 ? 0.052 : 0.062) * vol;
      g.gain.setValueAtTime(0.0001, finaleT);
      g.gain.linearRampToValueAtTime(amp, finaleT + 0.018);
      g.gain.exponentialRampToValueAtTime(0.0001, finaleT + 1.15);
      a.connect(g);
      b.connect(g);
      g.connect(dest);
      a.start(finaleT);
      b.start(finaleT);
      a.stop(finaleT + 1.2);
      b.stop(finaleT + 1.2);
    });
  }

  playFail(reason = 'chasm') {
    this.vibrate([32, 30, 40]);
    if (!this.sfxEnabled || this.sfxVol <= 0.01) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (reason === 'water') {
      this._noiseBurst(0.28, 1200, 0.8, 0.18 * this.sfxVol, now);
    } else if (reason === 'fire') {
      this._noiseBurst(0.24, 900, 1.4, 0.20 * this.sfxVol, now);
    }
    const freqs =
      reason === 'chasm'
        ? [420, 260, 150]
        : reason === 'wolf'
          ? [240, 180]
          : [311.13, 246.94];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = reason === 'wolf' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.11);
      g.gain.setValueAtTime(0.075 * this.sfxVol, now + idx * 0.11);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.22);
      osc.connect(g).connect(this._sfxDest());
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.25);
    });
  }
}
