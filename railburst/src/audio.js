/**
 * Railburst (無盡破關列車) — Full Procedural Web Audio Engine
 * Crisp per-car firing SFX with multi-shot stagger, joyous merge fanfare,
 * gentle train chug rhythm, Boss Gate shatter chords, visibilitychange suspend/resume,
 * independent BGM & SFX buses with volume controls, and biome-reactive scenic BGM!
 */

export class RailAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.bgmEnabled = true;
    this.bgmVolume = 0.75;
    this.sfxEnabled = true;
    this.sfxVolume = 0.85;
    this.chugEnabled = true;
    this.scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25];
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.chugAccum = 0;
    this.noiseBuf = null;
    this._lastSfxAt = { zap: 0, shot: 0, mint: 0 };

    this._onVisibility = () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this.chugAccum = 0;
        if (this.ctx.state === 'running') this.ctx.suspend().catch(() => {});
      } else if (!this.muted && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', this._onVisibility);
  }

  _syncBusGains(immediate = false) {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    const masterVal = this.muted ? 0 : 0.68;
    const bgmVal = this.muted || !this.bgmEnabled ? 0 : Math.max(0, Math.min(1, this.bgmVolume));
    const sfxVal = this.muted || !this.sfxEnabled ? 0 : Math.max(0, Math.min(1, this.sfxVolume));
    if (immediate) {
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.setValueAtTime(masterVal, t);
      this.master.gain.value = masterVal;
      if (this.bgmGain) {
        this.bgmGain.gain.cancelScheduledValues(t);
        this.bgmGain.gain.setValueAtTime(bgmVal, t);
        this.bgmGain.gain.value = bgmVal;
      }
      if (this.sfxGain) {
        this.sfxGain.gain.cancelScheduledValues(t);
        this.sfxGain.gain.setValueAtTime(sfxVal, t);
        this.sfxGain.gain.value = sfxVal;
      }
      return;
    }
    this.master.gain.setTargetAtTime(masterVal, t, 0.025);
    if (this.bgmGain) this.bgmGain.gain.setTargetAtTime(bgmVal, t, 0.025);
    if (this.sfxGain) this.sfxGain.gain.setTargetAtTime(sfxVal, t, 0.025);
  }

  unlock() {
    if (this.ctx) {
      if (!document.hidden && !this.muted && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.bgmGain = this.ctx.createGain();
    this.sfxGain = this.ctx.createGain();
    this._syncBusGains(true);

    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.ratio.value = 5;

    this.bgmGain.connect(this.master);
    this.sfxGain.connect(this.master);
    this.master.connect(comp);
    comp.connect(this.ctx.destination);

    // Short soft filtered noise buffer for gentle steam chug
    const sr = this.ctx.sampleRate;
    const len = Math.floor(sr * 0.14);
    this.noiseBuf = this.ctx.createBuffer(1, len, sr);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
    }

    this._startBgmLoop();
  }

  setMuted(m) {
    this.muted = !!m;
    this._syncBusGains();
    if (this.ctx && !document.hidden && !this.muted && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setBgm(enabled) {
    this.bgmEnabled = !!enabled;
    this._syncBusGains();
  }

  setBgmVolume(vol) {
    const n = Number(vol);
    this.bgmVolume = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.75;
    this._syncBusGains();
  }

  setSfx(enabled) {
    this.sfxEnabled = !!enabled;
    this._syncBusGains();
  }

  setSfxVolume(vol) {
    const n = Number(vol);
    this.sfxVolume = Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0.85;
    this._syncBusGains();
  }

  setChug(enabled) {
    this.chugEnabled = !!enabled;
  }

  setScale(scale) {
    if (Array.isArray(scale) && scale.length) this.scale = scale;
  }

  _canPlaySfx() {
    return !!this.ctx && !!this.sfxGain && !document.hidden && !this.muted && this.sfxEnabled && this.sfxVolume > 0.001;
  }

  /** Soft non-intrusive rhythmic steam chug tick while rolling */
  updateChug(dt, speed) {
    if (!this._canPlaySfx() || !this.chugEnabled || speed < 2.0) return;
    this.chugAccum += dt * (speed * 0.48);
    if (this.chugAccum >= 1) {
      this.chugAccum -= 1;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.value = 620;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.032, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfxGain);
      src.start(t);
    }
  }

  playWhistle() {
    if (!this._canPlaySfx()) return;
    const t = this.ctx.currentTime;
    [523.25, 659.25].forEach((f) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.075, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.4);
    });
  }

  playZap(tier = 1, delay = 0) {
    if (!this._canPlaySfx()) return;
    const t = this.ctx.currentTime + delay;
    if (t - this._lastSfxAt.zap < 0.045) return;
    this._lastSfxAt.zap = t;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1120 + tier * 160, t);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.11);
    g.gain.setValueAtTime(0.072, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  playShot(kind = 'boulder', delay = 0) {
    if (!this._canPlaySfx()) return;
    const t = this.ctx.currentTime + delay;
    if (t - this._lastSfxAt.shot < 0.04) return;
    this._lastSfxAt.shot = t;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = kind === 'frost' ? 'sine' : 'triangle';
    const f0 = kind === 'frost' ? 920 : kind === 'mortar' ? 380 : kind === 'shell' ? 310 : 220;
    const f1 = kind === 'frost' ? 1320 : 75;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + 0.12);
    g.gain.setValueAtTime(kind === 'frost' ? 0.062 : 0.11, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.14);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  playMintCoin(delay = 0) {
    if (!this._canPlaySfx()) return;
    const t = this.ctx.currentTime + delay;
    if (t - this._lastSfxAt.mint < 0.065) return;
    this._lastSfxAt.mint = t;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1318.5, t);
    osc.frequency.setValueAtTime(1760, t + 0.04);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  playGateSmash(broken = true, isBoss = false) {
    if (!this._canPlaySfx()) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(isBoss ? 120 : 155, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + (isBoss ? 0.34 : 0.22));
    g.gain.setValueAtTime(broken ? (isBoss ? 0.28 : 0.22) : 0.16, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (isBoss ? 0.38 : 0.25));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.4);

    if (broken) {
      const notes = isBoss
        ? [this.scale[0], this.scale[2], this.scale[4], this.scale[5], this.scale[2] * 2]
        : [this.scale[0], this.scale[2], this.scale[4]];
      notes.forEach((f, i) => {
        const st = t + 0.04 + i * 0.05;
        const o = this.ctx.createOscillator();
        const og = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f * 1.5, st);
        og.gain.setValueAtTime(0.08, st);
        og.gain.exponentialRampToValueAtTime(0.0001, st + 0.34);
        o.connect(og);
        og.connect(this.sfxGain);
        o.start(st);
        o.stop(st + 0.36);
      });
    }
  }

  playMerge(newTier = 2) {
    if (!this._canPlaySfx()) return;
    const t = this.ctx.currentTime;
    const notes = newTier >= 3
      ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
      : [440, 554.37, 659.25, 880];
    notes.forEach((f, i) => {
      const st = t + i * 0.05;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.11, st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.45);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(st);
      o.stop(st + 0.48);
    });
  }

  playChest() {
    if (!this._canPlaySfx()) return;
    const t = this.ctx.currentTime;
    [659.25, 880, 1046.5].forEach((f, i) => {
      const st = t + i * 0.04;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(f, st);
      g.gain.setValueAtTime(0.07, st);
      g.gain.exponentialRampToValueAtTime(0.0001, st + 0.22);
      o.connect(g);
      g.connect(this.sfxGain);
      o.start(st);
      o.stop(st + 0.24);
    });
  }

  playUiClick() {
    if (!this._canPlaySfx()) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(520, t);
    o.frequency.exponentialRampToValueAtTime(760, t + 0.05);
    g.gain.setValueAtTime(0.065, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g);
    g.connect(this.sfxGain);
    o.start(t);
    o.stop(t + 0.08);
  }

  _startBgmLoop() {
    if (this.bgmTimer) return;
    const step = () => {
      if (
        !document.hidden &&
        this.ctx &&
        this.bgmGain &&
        this.ctx.state === 'running' &&
        !this.muted &&
        this.bgmEnabled &&
        this.bgmVolume > 0.001
      ) {
        const t = this.ctx.currentTime;
        const sc = this.scale;
        const rootIdx = [0, 3, 2, 4][Math.floor(this.bgmStep / 4) % 4] % sc.length;

        if (this.bgmStep % 4 === 0) {
          [sc[rootIdx] * 0.5, sc[(rootIdx + 2) % sc.length] * 0.5].forEach((freq) => {
            const osc = this.ctx.createOscillator();
            const g = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(0.024, t + 0.45);
            g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
            osc.connect(g);
            g.connect(this.bgmGain);
            osc.start(t);
            osc.stop(t + 2.5);
          });
        }

        if (Math.random() < 0.7) {
          const note = sc[(rootIdx + [0, 1, 2, 4][this.bgmStep % 4]) % sc.length];
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(note, t + 0.03);
          g.gain.setValueAtTime(0.0001, t + 0.03);
          g.gain.linearRampToValueAtTime(0.022, t + 0.06);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
          osc.connect(g);
          g.connect(this.bgmGain);
          osc.start(t + 0.03);
          osc.stop(t + 0.9);
        }
        this.bgmStep++;
      }
      this.bgmTimer = window.setTimeout(step, 760);
    };
    this.bgmTimer = window.setTimeout(step, 600);
  }
}
