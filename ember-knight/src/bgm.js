/**
 * Procedural Dark-Gothic Liturgical MIDI BGM Sequencer for Ember Knight.
 * Inspired by Dark Souls / Bloodborne cathedral boss scores:
 *  - Sacred dark modes (Phrygian minor-2nd tension, harmonic minor, diminished 7ths,
 *    open hollow fifths, tritones, and the 13th-century Latin "Dies Irae" motif).
 *  - Massive 3.6s cavernous Gothic Cathedral Convolver Reverb + Master Compressor.
 *  - Pipe organ (with 16ft/32ft sub-pedals), monastic male bass choir, tragic soprano choir,
 *    colossal low brass BRAAAM swells, brooding low strings, dark bronze cathedral bells,
 *    doom timpani, war drums, and anvil strikes.
 *
 * Five distinct compositions:
 *  - 'TITLE'   : Threshold of Ash — cavernous organ fifths, distant monastic chant, lone bronze bell
 *  - 'PHASE1'  : Litany of the Hollow Crown (86 BPM, D Phrygian / Harmonic Minor) — solemn,
 *                towering, dark religious ritual with Dies Irae chant & tolling church bells
 *  - 'PHASE2'  : Wrath of the First Cinder (118 BPM, C# Phrygian / Apocalypse) — drops a dark
 *                semitone into crushing low-brass blasts, screaming high choir, tritone ostinato,
 *                war bells & thunderous doom percussion
 *  - 'VICTORY' : Requiem for a Fallen Lord (64 BPM, D Dorian / Open Fifths) — solemn, reverent,
 *                bittersweet sacred elegy (never cheerful)
 *  - 'DEFEAT'  : Dies Irae — Funeral Mass (54 BPM, C Minor) — crushing funeral bell & monastic dirge
 *  - 'SILENT'  : Smooth fade-out
 */

const MIDI_TO_HZ = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function indexEvents(events) {
  const map = new Map();
  for (const ev of events) {
    const idx = ev[0] * 16 + ev[1];
    if (!map.has(idx)) map.set(idx, []);
    map.get(idx).push(ev);
  }
  return map;
}

// ============================================================================
// PHASE 1: "Litany of the Hollow Crown" — 86 BPM, D Phrygian / Harmonic Minor (16 bars)
// Dark liturgical progression with open fifths, Phrygian Eb, diminished C#dim7, and tritone Ab
// ============================================================================
const CHORDS_P1 = [
  { root: 38, notes: [50, 57, 62, 65] }, // 0: Dm(open 5th)
  { root: 39, notes: [51, 58, 63, 67] }, // 1: Eb (Phrygian dark bII!)
  { root: 38, notes: [50, 57, 62, 65] }, // 2: Dm
  { root: 37, notes: [49, 55, 58, 64] }, // 3: C#dim7 (liturgical dread!)
  { root: 38, notes: [50, 53, 57, 62] }, // 4: Dm
  { root: 34, notes: [46, 53, 58, 61] }, // 5: Bbm (dark minor bVI!)
  { root: 33, notes: [45, 52, 57, 58] }, // 6: A(b9) tension
  { root: 33, notes: [45, 49, 55, 58] }, // 7: A7b9
  { root: 31, notes: [43, 50, 55, 58] }, // 8: Gm
  { root: 32, notes: [44, 51, 56, 62] }, // 9: Ab(tritone #4!)
  { root: 38, notes: [50, 57, 62, 65] }, // 10: Dm/D
  { root: 39, notes: [51, 55, 58, 63] }, // 11: Eb
  { root: 37, notes: [49, 55, 58, 64] }, // 12: C#dim7
  { root: 34, notes: [46, 53, 58, 62] }, // 13: Bb5
  { root: 33, notes: [45, 52, 57, 62] }, // 14: Asus4(open)
  { root: 33, notes: [45, 49, 55, 58] }, // 15: A7b9
];

// Monastic Dies Irae liturgical chant & mournful dark cello/choir theme (bars 0..15)
const CHANT_P1 = [
  // Bars 0-3: Classic Dies Irae (F-E-F-D | Eb-D-Eb-C# | D)
  [0, 0, 53, 4, 0.92], [0, 4, 52, 4, 0.86], [0, 8, 53, 4, 0.92], [0, 12, 50, 4, 0.95],
  [1, 0, 51, 6, 0.95], [1, 6, 50, 2, 0.85], [1, 8, 51, 4, 0.90], [1, 12, 46, 4, 0.88],
  [2, 0, 50, 8, 0.94], [2, 8, 53, 4, 0.88], [2, 12, 52, 4, 0.86],
  [3, 0, 49, 12, 0.96], [3, 12, 52, 4, 0.86],

  // Bars 4-7: Rising gothic lament
  [4, 0, 50, 6, 0.90], [4, 6, 53, 2, 0.85], [4, 8, 57, 8, 0.96],
  [5, 0, 58, 6, 0.98], [5, 6, 56, 2, 0.88], [5, 8, 53, 8, 0.92],
  [6, 0, 52, 8, 0.94], [6, 8, 58, 8, 0.96],
  [7, 0, 57, 8, 0.95], [7, 8, 55, 4, 0.88], [7, 12, 52, 4, 0.86],

  // Bars 8-11: High cathedral soprano/strings tragic swell over tritone Ab
  [8, 0, 58, 6, 0.94], [8, 6, 55, 2, 0.88], [8, 8, 62, 8, 1.0],
  [9, 0, 63, 6, 1.0],  [9, 6, 62, 2, 0.90], [9, 8, 60, 4, 0.94], [9, 12, 56, 4, 0.92],
  [10, 0, 57, 8, 0.96], [10, 8, 62, 8, 0.98],
  [11, 0, 63, 8, 0.98], [11, 8, 58, 8, 0.92],

  // Bars 12-15: Dark apocalyptic descent back to D
  [12, 0, 61, 6, 0.98], [12, 6, 58, 2, 0.90], [12, 8, 55, 8, 0.95],
  [13, 0, 58, 8, 0.94], [13, 8, 53, 8, 0.90],
  [14, 0, 52, 8, 0.95], [14, 8, 57, 8, 0.98],
  [15, 0, 55, 6, 0.96], [15, 6, 53, 2, 0.90], [15, 8, 52, 4, 0.92], [15, 12, 49, 4, 0.95],
];

// Ominous low-brass BRAAAM responses in Phase 1
const BRASS_P1 = [
  [0, 0, 38, 8, 0.85],  [1, 0, 39, 8, 0.92],
  [3, 0, 37, 12, 0.95], [5, 0, 34, 8, 0.90],
  [7, 0, 33, 12, 0.96], [8, 0, 43, 8, 0.88],
  [9, 0, 44, 12, 0.98], [11, 0, 39, 8, 0.92],
  [12, 0, 37, 12, 0.98], [15, 0, 33, 16, 1.0],
];

// ============================================================================
// PHASE 2: "Wrath of the First Cinder" — 118 BPM, C# Phrygian / Harmonic Minor (16 bars)
// Drops a dark semitone! Massive Bloodborne/DS3 apocalyptic boss choir + brass + doom ostinato!
// C#m5 | D (bII!) | G#7b9 | C#m5 | A | Gdim7 | G#7 | C#m5 | F#m | G (tritone!) | C#m | D | B#dim7 | A | G#sus4 | G#7b9
// ============================================================================
const CHORDS_P2 = [
  { root: 37, notes: [49, 56, 61, 64] }, // 0: C#m (open hollow fifth)
  { root: 38, notes: [50, 57, 62, 65] }, // 1: D/Dm (Phrygian bII clash!)
  { root: 32, notes: [44, 48, 54, 57] }, // 2: G#7b9
  { root: 37, notes: [49, 56, 61, 64] }, // 3: C#m
  { root: 33, notes: [45, 52, 57, 60] }, // 4: Am/A dark bVI
  { root: 31, notes: [43, 49, 52, 58] }, // 5: Gdim7 (tritone horror!)
  { root: 32, notes: [44, 51, 56, 60] }, // 6: G#
  { root: 37, notes: [49, 56, 61, 64] }, // 7: C#m
  { root: 30, notes: [42, 49, 54, 57] }, // 8: F#m
  { root: 31, notes: [43, 50, 55, 61] }, // 9: G(#4 tritone!)
  { root: 37, notes: [49, 56, 61, 64] }, // 10: C#m
  { root: 38, notes: [50, 57, 62, 66] }, // 11: D
  { root: 36, notes: [48, 54, 57, 63] }, // 12: B#dim7
  { root: 33, notes: [45, 52, 57, 61] }, // 13: A
  { root: 32, notes: [44, 51, 56, 61] }, // 14: G#sus4
  { root: 32, notes: [44, 48, 54, 57] }, // 15: G#7b9
];

// Screaming tragic high cathedral choir & dark strings apocalypse melody (C# Phrygian / Harmonic Minor)
const CHOIR_MELODY_P2 = [
  // Bars 0-3: Cataclysmic opening scream (C#5 -> D5 -> G#5 -> F#5 -> E5 -> D5 -> C#5)
  [0, 0, 73, 6, 1.0],  [0, 6, 76, 2, 0.92], [0, 8, 80, 8, 1.0],
  [1, 0, 81, 6, 1.0],  [1, 6, 80, 2, 0.94], [1, 8, 74, 8, 0.98],
  [2, 0, 75, 6, 0.98], [2, 6, 74, 2, 0.92], [2, 8, 72, 8, 1.0],
  [3, 0, 73, 12, 1.0], [3, 12, 76, 4, 0.94],

  // Bars 4-7: Tritone anguish & wrath
  [4, 0, 76, 6, 0.98], [4, 6, 73, 2, 0.92], [4, 8, 81, 8, 1.0],
  [5, 0, 79, 6, 1.0],  [5, 6, 76, 2, 0.94], [5, 8, 73, 4, 0.96], [5, 12, 70, 4, 0.94],
  [6, 0, 72, 8, 1.0],  [6, 8, 75, 8, 1.0],
  [7, 0, 73, 8, 1.0],  [7, 8, 68, 8, 0.96],

  // Bars 8-11: Colossal cathedral climax
  [8, 0, 78, 6, 1.0],  [8, 6, 76, 2, 0.94], [8, 8, 81, 8, 1.0],
  [9, 0, 82, 6, 1.0],  [9, 6, 81, 2, 0.95], [9, 8, 79, 4, 0.98], [9, 12, 73, 4, 0.96],
  [10, 0, 80, 8, 1.0], [10, 8, 76, 8, 0.98],
  [11, 0, 74, 6, 1.0], [11, 6, 73, 2, 0.94], [11, 8, 74, 8, 1.0],

  // Bars 12-15: Judgment Day Dies Irae variation
  [12, 0, 78, 4, 1.0], [12, 4, 75, 4, 0.96], [12, 8, 72, 8, 1.0],
  [13, 0, 73, 6, 0.98], [13, 6, 76, 2, 0.94], [13, 8, 81, 8, 1.0],
  [14, 0, 80, 8, 1.0], [14, 8, 78, 8, 1.0],
  [15, 0, 75, 8, 1.0], [15, 8, 74, 4, 0.98], [15, 12, 72, 4, 1.0],
];

// Crushing low-brass BRAAAM hits in Phase 2 (heavy Vordt / Bloodborne rhythmic stabs!)
const BRASS_P2 = [
  [0, 0, 37, 6, 1.0],  [0, 8, 44, 4, 0.96], [0, 12, 37, 4, 0.96],
  [1, 0, 38, 10, 1.0], [1, 10, 37, 6, 0.95],
  [2, 0, 32, 6, 1.0],  [2, 8, 39, 8, 0.98],
  [3, 0, 37, 8, 1.0],  [3, 8, 40, 4, 0.94], [3, 12, 38, 4, 0.94],

  [4, 0, 33, 8, 1.0],  [4, 8, 40, 8, 0.96],
  [5, 0, 31, 6, 1.0],  [5, 6, 37, 6, 1.0],  [5, 12, 31, 4, 0.98],
  [6, 0, 32, 8, 1.0],  [6, 8, 44, 8, 1.0],
  [7, 0, 37, 12, 1.0], [7, 12, 32, 4, 0.95],

  [8, 0, 42, 8, 1.0],  [8, 8, 45, 8, 0.98],
  [9, 0, 43, 6, 1.0],  [9, 6, 49, 6, 1.0],  [9, 12, 43, 4, 0.98],
  [10, 0, 37, 8, 1.0], [10, 8, 44, 8, 0.98],
  [11, 0, 38, 12, 1.0], [11, 12, 37, 4, 0.96],

  [12, 0, 36, 8, 1.0], [12, 8, 42, 8, 1.0],
  [13, 0, 33, 8, 1.0], [13, 8, 37, 8, 0.98],
  [14, 0, 32, 8, 1.0], [14, 8, 37, 8, 1.0],
  [15, 0, 32, 4, 1.0], [15, 4, 38, 4, 1.0], [15, 8, 32, 8, 1.0],
];

// Menacing low-register chromatic/Phrygian cello doom ostinato (semitone offsets from chord root!)
const DOOM_OSTINATO_P1 = [0, 0, 7, 0, 1, 0, 7, 0]; // 8th-note brooding pulse (root, 5th, dark b2!)
const DOOM_OSTINATO_P2 = [0, 0, 1, 0, 7, 0, 6, 7, 0, 0, 1, 0, 8, 7, 1, 0]; // Relentless Phrygian b2 + tritone (6)!

// ============================================================================
// VICTORY: "Requiem for a Fallen Lord" — 64 BPM, D Dorian / Hollow Fifths (8 bars)
// Solemn, reverent, melancholic Dark Souls shrine resolution (NOT cheerful!)
// ============================================================================
const CHORDS_VICTORY = [
  { root: 38, notes: [50, 57, 62, 64] }, // 0: Dsus2 (sacred hollow fifth)
  { root: 36, notes: [48, 55, 60, 62] }, // 1: Csus2
  { root: 34, notes: [46, 53, 57, 62] }, // 2: Bbmaj7(hollow)
  { root: 33, notes: [45, 52, 57, 62] }, // 3: Asus4
  { root: 31, notes: [43, 50, 55, 58] }, // 4: Gm
  { root: 33, notes: [45, 52, 55, 60] }, // 5: Am7
  { root: 34, notes: [46, 53, 57, 62] }, // 6: Bbmaj7
  { root: 38, notes: [50, 57, 62, 69] }, // 7: D5 (reverent open cathedral chord)
];

const MELODY_VICTORY = [
  [0, 0, 62, 8, 0.80], [0, 8, 64, 8, 0.82],
  [1, 0, 67, 8, 0.86], [1, 8, 64, 8, 0.80],
  [2, 0, 65, 8, 0.84], [2, 8, 62, 8, 0.80],
  [3, 0, 64, 16, 0.82],
  [4, 0, 67, 6, 0.84], [4, 6, 65, 2, 0.78], [4, 8, 62, 8, 0.82],
  [5, 0, 60, 8, 0.80], [5, 8, 64, 8, 0.82],
  [6, 0, 65, 8, 0.85], [6, 8, 64, 8, 0.82],
  [7, 0, 62, 16, 0.88],
];

// ============================================================================
// DEFEAT: "Dies Irae — Funeral Mass" — 54 BPM, C Minor (8 bars)
// Crushing funeral bell, monastic bass chant, pitch-black grief
// ============================================================================
const CHORDS_DEFEAT = [
  { root: 36, notes: [48, 55, 60, 63] }, // 0: Cm(open)
  { root: 37, notes: [49, 55, 60, 64] }, // 1: Db/C# (Phrygian doom!)
  { root: 36, notes: [48, 55, 60, 63] }, // 2: Cm
  { root: 31, notes: [43, 47, 53, 56] }, // 3: G7b9
  { root: 32, notes: [44, 51, 56, 60] }, // 4: Ab
  { root: 29, notes: [41, 48, 53, 56] }, // 5: Fm
  { root: 30, notes: [42, 48, 51, 57] }, // 6: F#dim7 (tritone toll!)
  { root: 31, notes: [43, 50, 55, 56] }, // 7: G(b9)
];

const MELODY_DEFEAT = [
  // Slow Dies Irae funeral lament in C minor (Eb-D-Eb-C | Db-C-B-C)
  [0, 0, 51, 4, 0.84], [0, 4, 50, 4, 0.80], [0, 8, 51, 4, 0.84], [0, 12, 48, 4, 0.86],
  [1, 0, 49, 8, 0.88], [1, 8, 48, 8, 0.82],
  [2, 0, 51, 8, 0.84], [2, 8, 50, 8, 0.80],
  [3, 0, 47, 16, 0.86],
  [4, 0, 56, 8, 0.88], [4, 8, 55, 8, 0.84],
  [5, 0, 53, 8, 0.86], [5, 8, 51, 8, 0.82],
  [6, 0, 54, 8, 0.90], [6, 8, 51, 8, 0.84],
  [7, 0, 50, 8, 0.84], [7, 8, 47, 8, 0.82],
];

export class BgmEngine {
  constructor(soundEngine) {
    this.sound = soundEngine;
    this.mode = 'SILENT'; // SILENT | TITLE | PHASE1 | PHASE2 | VICTORY | DEFEAT
    this.enabled = true;
    this.ducked = false;

    this.masterGain = null;
    this.reverbSend = null;
    this.trackBus = null;
    this.trackWetBus = null;
    this.noiseBuffer = null;

    this.schedulerId = null;
    this.nextStepTime = 0;
    this.currentStep = 0;
    this.titleChordIdx = 0;
    this.titleNextTime = 0;

    this.chantP1Map = indexEvents(CHANT_P1);
    this.brassP1Map = indexEvents(BRASS_P1);
    this.choirP2Map = indexEvents(CHOIR_MELODY_P2);
    this.brassP2Map = indexEvents(BRASS_P2);
    this.melodyVictoryMap = indexEvents(MELODY_VICTORY);
    this.melodyDefeatMap = indexEvents(MELODY_DEFEAT);
  }

  _ensureGraph() {
    this.sound.unlock();
    const ctx = this.sound.ctx;
    if (!ctx) return false;

    if (!this.masterGain) {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -15;
      comp.knee.value = 16;
      comp.ratio.value = 5.0;
      comp.attack.value = 0.008;
      comp.release.value = 0.24;
      comp.connect(ctx.destination);

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.38 : 0.0001;
      this.masterGain.connect(comp);

      // Massive 3.6-second cavernous Gothic Cathedral Convolver Reverb
      const convolver = ctx.createConvolver();
      convolver.buffer = this._createCathedralIR(ctx, 3.6);
      const reverbFilter = ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 2100; // Dark stone reflections
      const reverbWet = ctx.createGain();
      reverbWet.gain.value = 0.58;

      this.reverbSend = ctx.createGain();
      this.reverbSend.gain.value = 1.0;
      this.reverbSend.connect(convolver);
      convolver.connect(reverbFilter);
      reverbFilter.connect(reverbWet);
      reverbWet.connect(this.masterGain);

      this.noiseBuffer = this.sound.noiseBuffer;
    }
    return true;
  }

  _createCathedralIR(ctx, durationSec) {
    const sr = ctx.sampleRate;
    const length = Math.floor(sr * durationSec);
    const ir = ctx.createBuffer(2, length, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const decay = Math.pow(1 - t, 2.35);
        const preDelay = i < sr * 0.035 ? 0.25 : 1.0;
        data[i] = (Math.random() * 2 - 1) * decay * preDelay * 0.52;
      }
    }
    return ir;
  }

  toggleEnabled() {
    this.enabled = !this.enabled;
    this._updateGain(0.18);
    return this.enabled;
  }

  setDucked(ducked) {
    this.ducked = ducked;
    this._updateGain(0.25);
  }

  _updateGain(fadeSec = 0.25) {
    if (!this.masterGain || !this.sound.ctx) return;
    const ctx = this.sound.ctx;
    const now = ctx.currentTime;
    let target = 0.0001;
    if (this.enabled && this.mode !== 'SILENT') {
      const levels = {
        TITLE: 0.28,
        PHASE1: 0.37,
        PHASE2: 0.42,
        VICTORY: 0.34,
        DEFEAT: 0.33,
      };
      const base = levels[this.mode] ?? 0.36;
      target = this.ducked ? base * 0.35 : base;
    }
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(target, now + fadeSec);
  }

  _retireTrackBus(fadeSec = 0.22) {
    const ctx = this.sound.ctx;
    const oldBus = this.trackBus;
    const oldWet = this.trackWetBus;
    this.trackBus = null;
    this.trackWetBus = null;
    if (!ctx || (!oldBus && !oldWet)) return;

    const now = ctx.currentTime;
    const fadeOut = (node) => {
      if (!node) return;
      try {
        node.gain.cancelScheduledValues(now);
        node.gain.setValueAtTime(Math.max(0.0001, node.gain.value), now);
        node.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
      } catch {
        // Ignore AudioParam errors if context closed
      }
    };
    fadeOut(oldBus);
    fadeOut(oldWet);
    setTimeout(() => {
      try { oldBus?.disconnect(); } catch {}
      try { oldWet?.disconnect(); } catch {}
    }, Math.ceil((fadeSec + 0.08) * 1000));
  }

  _createTrackBus() {
    const ctx = this.sound.ctx;
    if (!ctx || !this.masterGain || !this.reverbSend) return;
    const bus = ctx.createGain();
    bus.gain.value = 1.0;
    bus.connect(this.masterGain);
    bus.connect(this.reverbSend);
    this.trackBus = bus;

    const wetBus = ctx.createGain();
    wetBus.gain.value = 1.0;
    wetBus.connect(this.reverbSend);
    this.trackWetBus = wetBus;
  }

  setMode(newMode) {
    if (this.mode === newMode && this.schedulerId) return;
    this.mode = newMode;

    if (newMode === 'SILENT') {
      this._retireTrackBus(0.85);
      this._updateGain(0.85);
      if (this.schedulerId) {
        clearInterval(this.schedulerId);
        this.schedulerId = null;
      }
      return;
    }

    if (!this._ensureGraph()) return;
    const ctx = this.sound.ctx;

    // Rapidly fade & disconnect the previous mode's sustaining voices so keys/chords never clash!
    this._retireTrackBus(0.20);
    this._createTrackBus();

    this.currentStep = 0;
    this.nextStepTime = ctx.currentTime + 0.08;
    if (newMode === 'TITLE') {
      this.titleChordIdx = 0;
      this.titleNextTime = ctx.currentTime + 0.08;
    }

    const fadeMap = { TITLE: 0.9, PHASE1: 0.65, PHASE2: 0.35, VICTORY: 1.1, DEFEAT: 1.1 };
    this._updateGain(fadeMap[newMode] ?? 0.6);

    if (!this.schedulerId) {
      this.schedulerId = setInterval(() => this._tick(), 35);
    }
  }

  _tick() {
    if (!this.sound.ctx || this.sound.ctx.state !== 'running') return;
    if (!this.enabled) return;

    const now = this.sound.ctx.currentTime;
    const lookahead = 0.16;

    if (this.mode === 'TITLE') {
      if (this.titleNextTime < now - 0.5) this.titleNextTime = now + 0.05;
      while (this.titleNextTime < now + lookahead) {
        this._scheduleTitleChord(this.titleNextTime);
        this.titleNextTime += 5.2;
      }
      return;
    }

    const config = {
      PHASE1: { bpm: 86, totalSteps: 256 },
      PHASE2: { bpm: 118, totalSteps: 256 },
      VICTORY: { bpm: 64, totalSteps: 128 },
      DEFEAT: { bpm: 54, totalSteps: 128 },
    }[this.mode];

    if (!config) return;
    const stepDur = 60 / config.bpm / 4;

    if (this.nextStepTime < now - 0.4) {
      this.nextStepTime = now + 0.05;
    }
    while (this.nextStepTime < now + lookahead) {
      if (this.mode === 'PHASE1') {
        this._schedulePhase1Step(this.currentStep, this.nextStepTime, stepDur);
      } else if (this.mode === 'PHASE2') {
        this._schedulePhase2Step(this.currentStep, this.nextStepTime, stepDur);
      } else if (this.mode === 'VICTORY') {
        this._scheduleVictoryStep(this.currentStep, this.nextStepTime, stepDur);
      } else if (this.mode === 'DEFEAT') {
        this._scheduleDefeatStep(this.currentStep, this.nextStepTime, stepDur);
      }
      this.nextStepTime += stepDur;
      this.currentStep = (this.currentStep + 1) % config.totalSteps;
    }
  }

  // --- Track 0: Title / Sanctuary (Cavernous Gothic Organ + Distant Monastic Chant + Bronze Bell) ---
  _scheduleTitleChord(time) {
    const chords = [
      { root: 38, notes: [50, 57, 62] },     // Dm open 5th
      { root: 39, notes: [51, 58, 63] },     // Eb dark bII
      { root: 37, notes: [49, 55, 58] },     // C#dim
      { root: 38, notes: [50, 57, 62] },     // Dm open 5th
    ];
    const idx = this.titleChordIdx % chords.length;
    const ch = chords[idx];
    this.titleChordIdx += 1;

    this._playPipeOrgan(ch.root, time, 5.4, 0.28);
    for (const n of ch.notes) {
      this._playMonasticChoir(n, time, 5.5, 0.075, false);
    }
    if (idx === 0 || idx === 2) {
      this._playCathedralBell(ch.root + 12, time, 4.2, 0.14);
    }
  }

  // --- Track 1: Phase 1 (86 BPM, D Phrygian / Harmonic Minor — Towering Dark Liturgical Ritual) ---
  _schedulePhase1Step(stepIdx, time, stepDur) {
    const bar = Math.floor(stepIdx / 16);
    const step = stepIdx % 16;
    const chord = CHORDS_P1[bar];

    if (step === 0) {
      // Colossal Pipe Organ foundation + deep monastic male choir pad
      this._playPipeOrgan(chord.root, time, stepDur * 16.2, 0.30);
      for (let i = 0; i < chord.notes.length; i++) {
        this._playMonasticChoir(chord.notes[i], time, stepDur * 16.4, i < 2 ? 0.078 : 0.055, i >= 3);
      }
      // Deep bronze cathedral bell tolls on ominous liturgical downbeats
      if (bar === 0 || bar === 3 || bar === 8 || bar === 9 || bar === 12) {
        this._playCathedralBell(chord.root + 12, time, 3.6, 0.17);
      }
    }

    // Slow monumental doom timpani march
    if (step === 0) this._playTimpani(chord.root, time, 0.48);
    if (step === 6 && bar % 2 === 1) this._playTimpani(chord.root - 5, time, 0.28);
    if (step === 8) this._playTimpani(chord.root, time, 0.34);
    if (step === 14 && bar % 2 === 1) this._playTimpani(chord.root - 5, time, 0.30);

    // Brooding dark low-cello ostinato (8th-note Phrygian pulse — dark, never bouncy!)
    if (step % 2 === 0) {
      const offset = DOOM_OSTINATO_P1[(step / 2) % DOOM_OSTINATO_P1.length];
      const midi = chord.root + offset;
      this._playDarkCellos(midi, time, stepDur * 1.9, step % 4 === 0 ? 0.14 : 0.085);
    }

    // Liturgical Dies Irae chant (monastic bass choir + bowed dark strings; high choir joins bars 8-15!)
    const chant = this.chantP1Map.get(stepIdx);
    if (chant) {
      for (const [, , midi, durSteps, vel] of chant) {
        const dur = durSteps * stepDur * 1.02;
        this._playDarkStringsLead(midi, time, dur, vel * 0.15);
        this._playMonasticChoir(midi, time, dur * 1.08, vel * 0.095, bar >= 8);
      }
    }

    // Colossal low-brass BRAAAM swells
    const brass = this.brassP1Map.get(stepIdx);
    if (brass) {
      for (const [, , midi, durSteps, vel] of brass) {
        this._playDarkBrass(midi, time, durSteps * stepDur * 0.98, vel * 0.22);
      }
    }
  }

  // --- Track 2: Phase 2 (118 BPM, C# Phrygian — Apocalyptic Cathedral Wrath!) ---
  _schedulePhase2Step(stepIdx, time, stepDur) {
    const bar = Math.floor(stepIdx / 16);
    const step = stepIdx % 16;
    const chord = CHORDS_P2[bar];

    if (step === 0) {
      this._playPipeOrgan(chord.root, time, stepDur * 16.0, 0.36);
      // Full double choir: thunderous low monastic basses + high screaming cathedral choir!
      for (let i = 0; i < chord.notes.length; i++) {
        this._playMonasticChoir(chord.notes[i], time, stepDur * 16.2, 0.072, false);
        if (i >= 1) {
          this._playMonasticChoir(chord.notes[i] + 12, time, stepDur * 16.2, 0.062, true);
        }
      }
      // Heavy war church bell every 2 bars!
      if (bar % 2 === 0) {
        this._playCathedralBell(chord.root + 12, time, 3.0, 0.19);
        this._playAnvilCrash(time, 0.17);
      }
    }

    // Thunderous apocalyptic war drums & doom timpani
    if (step === 0 || step === 6 || step === 8) {
      this._playTimpani(chord.root, time, step === 0 ? 0.58 : 0.38);
    }
    if (step === 4 || step === 12) {
      this._playWarDrum(time, 0.32);
    }
    if (step === 10 || step === 14) {
      this._playTimpani(chord.root + 1, time, 0.30); // Phrygian b2 rumble!
    }

    // Relentless dark Phrygian/tritone low-cello + contrabass ostinato (heavy & menacing!)
    const offset = DOOM_OSTINATO_P2[step];
    const ostMidi = chord.root + offset;
    this._playDarkCellos(ostMidi, time, stepDur * 0.95, step % 4 === 0 ? 0.16 : 0.10);

    // Screaming tragic cathedral soprano choir + dark violin lead!
    const choirMel = this.choirP2Map.get(stepIdx);
    if (choirMel) {
      for (const [, , midi, durSteps, vel] of choirMel) {
        const dur = durSteps * stepDur * 1.02;
        this._playMonasticChoir(midi, time, dur * 1.08, vel * 0.105, true);
        this._playDarkStringsLead(midi - 12, time, dur, vel * 0.15);
      }
    }

    // Crushing contrabass brass BRAAAM blasts!
    const brass = this.brassP2Map.get(stepIdx);
    if (brass) {
      for (const [, , midi, durSteps, vel] of brass) {
        this._playDarkBrass(midi, time, durSteps * stepDur * 0.94, vel * 0.25);
      }
    }
  }

  // --- Track 3: Victory (64 BPM, D Dorian / Sacred Open Fifths — Solemn Reverent Requiem) ---
  _scheduleVictoryStep(stepIdx, time, stepDur) {
    const bar = Math.floor(stepIdx / 16);
    const step = stepIdx % 16;
    const chord = CHORDS_VICTORY[bar];

    if (step === 0) {
      this._playPipeOrgan(chord.root, time, stepDur * 16.4, 0.26);
      for (let i = 0; i < chord.notes.length; i++) {
        this._playMonasticChoir(chord.notes[i], time, stepDur * 16.8, 0.068, i >= 2);
      }
      // Solemn cathedral bell on phrase openings & final D5 resolution
      if (bar === 0 || bar === 4 || bar === 7) {
        this._playCathedralBell(chord.root + 24, time, 4.0, 0.13);
      }
    }

    const mel = this.melodyVictoryMap.get(stepIdx);
    if (mel) {
      for (const [, , midi, durSteps, vel] of mel) {
        const dur = durSteps * stepDur * 1.06;
        this._playDarkStringsLead(midi, time, dur, vel * 0.16);
        this._playMonasticChoir(midi, time, dur * 1.12, vel * 0.075, true);
      }
    }
  }

  // --- Track 4: Defeat (54 BPM, C Minor — Crushing Funeral Mass / Dies Irae) ---
  _scheduleDefeatStep(stepIdx, time, stepDur) {
    const bar = Math.floor(stepIdx / 16);
    const step = stepIdx % 16;
    const chord = CHORDS_DEFEAT[bar];

    if (step === 0) {
      this._playPipeOrgan(chord.root, time, stepDur * 16.6, 0.30);
      for (const n of chord.notes) {
        this._playMonasticChoir(n, time, stepDur * 16.8, 0.072, false);
      }
      // Heavy bronze funeral bell tolling every bar
      if (bar % 2 === 0 || bar === 6) {
        this._playCathedralBell(chord.root + 12, time, 4.4, 0.20);
      }
      this._playTimpani(chord.root, time, 0.36);
    }

    const mel = this.melodyDefeatMap.get(stepIdx);
    if (mel) {
      for (const [, , midi, durSteps, vel] of mel) {
        const dur = durSteps * stepDur * 1.08;
        this._playDarkStringsLead(midi, time, dur, vel * 0.16);
        this._playMonasticChoir(midi, time, dur * 1.12, vel * 0.09, false);
      }
    }
  }

  // ==========================================================================
  // Dark Liturgical Cathedral Synth Voices
  // ==========================================================================

  /**
   * Full Gothic Pipe Organ with 32ft sub-pedal, 16ft fundamental, and hollow 5th pipe.
   */
  _playPipeOrgan(midi, time, dur, vol) {
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);

    const sub = ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(freq * 0.5, time); // 32ft subterranean pedal

    const fund = ctx.createOscillator();
    fund.type = 'sawtooth';
    fund.frequency.setValueAtTime(freq, time);

    const fifth = ctx.createOscillator();
    fifth.type = 'triangle';
    fifth.frequency.setValueAtTime(freq * 1.498, time); // Pipe organ Nazard / fifth rank

    const subG = ctx.createGain();
    subG.gain.value = 0.72;
    const fundG = ctx.createGain();
    fundG.gain.value = 0.55;
    const fifthG = ctx.createGain();
    fifthG.gain.value = 0.22;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, time);
    filter.frequency.linearRampToValueAtTime(520, time + Math.min(0.6, dur * 0.35));
    filter.frequency.linearRampToValueAtTime(280, time + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.14);
    gain.gain.setValueAtTime(vol * 0.88, time + Math.max(0.18, dur - 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.18);

    sub.connect(subG);
    fund.connect(fundG);
    fifth.connect(fifthG);
    subG.connect(filter);
    fundG.connect(filter);
    fifthG.connect(filter);
    if (!this.trackBus) return;
    filter.connect(gain);
    gain.connect(this.trackBus);

    sub.start(time);
    fund.start(time);
    fifth.start(time);
    const stopAt = time + dur + 0.22;
    sub.stop(stopAt);
    fund.stop(stopAt);
    fifth.stop(stopAt);
  }

  /**
   * Cathedral Choir:
   *  - high=false: Dark monastic male bass/baritone vowel ("Oo / Oh")
   *  - high=true : Haunting tragic cathedral soprano/alto vowel ("Ah / Eh")
   */
  _playMonasticChoir(midi, time, dur, vol, high = false) {
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.996, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time);

    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = high ? 5.1 : 4.2;
    lfoG.gain.value = freq * 0.005;
    lfo.connect(lfoG);
    lfoG.connect(osc1.frequency);
    lfoG.connect(osc2.frequency);

    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.value = high ? 740 : 350;
    f1.Q.value = high ? 3.5 : 3.0;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.value = high ? 1320 : 780;
    f2.Q.value = 4.2;

    const gain = ctx.createGain();
    const atk = Math.min(0.42, dur * 0.3);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + atk);
    gain.gain.setValueAtTime(vol * 0.86, time + Math.max(atk + 0.05, dur - 0.35));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.32);

    osc1.connect(f1);
    osc2.connect(f1);
    osc1.connect(f2);
    osc2.connect(f2);
    if (!this.trackBus) return;
    f1.connect(gain);
    f2.connect(gain);
    gain.connect(this.trackBus);

    osc1.start(time);
    osc2.start(time);
    lfo.start(time);
    const stopAt = time + dur + 0.36;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    lfo.stop(stopAt);
  }

  /**
   * Colossal Dark Contrabass Trombone / Horn BRAAAM swell (Bloodborne / Souls boss menace).
   */
  _playDarkBrass(midi, time, dur, vol) {
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.995, time);
    osc2.frequency.setValueAtTime(freq * 1.005, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2.6;
    filter.frequency.setValueAtTime(190, time);
    filter.frequency.exponentialRampToValueAtTime(1180, time + Math.min(0.16, dur * 0.28));
    filter.frequency.exponentialRampToValueAtTime(420, time + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.075);
    gain.gain.setValueAtTime(vol * 0.85, time + Math.max(0.1, dur - 0.15));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.16);

    if (!this.trackBus) return;
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackBus);

    osc1.start(time);
    osc2.start(time);
    const stopAt = time + dur + 0.2;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  }

  /**
   * Dark bowed cello/viola melodic lead (warmer, darker cutoff than bright violins).
   */
  _playDarkStringsLead(midi, time, dur, vol) {
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.996, time);
    osc2.frequency.setValueAtTime(freq * 1.004, time);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 4.6;
    lfoGain.gain.value = freq * 0.0045;
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, time);
    filter.frequency.linearRampToValueAtTime(1550, time + Math.min(0.26, dur * 0.35));
    filter.frequency.linearRampToValueAtTime(820, time + dur);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    const attack = Math.min(0.16, dur * 0.28);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + attack);
    gain.gain.setValueAtTime(vol * 0.88, time + Math.max(attack + 0.02, dur - 0.16));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.2);

    if (!this.trackBus) return;
    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackBus);

    osc1.start(time);
    osc2.start(time);
    lfo.start(time);
    const stopAt = time + dur + 0.24;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    lfo.stop(stopAt);
  }

  /**
   * Grim low-register cello/contrabass doom ostinato (dark & grinding, never bright/bouncy).
   */
  _playDarkCellos(midi, time, dur, vol) {
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(760, time);
    filter.frequency.exponentialRampToValueAtTime(240, time + dur);
    filter.Q.value = 1.6;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.04);

    if (!this.trackBus) return;
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackBus);

    osc.start(time);
    osc.stop(time + dur + 0.06);
  }

  /**
   * Heavy bronze Gothic Cathedral Bell with authentic minor-third partial (1.189x) for dark religious awe.
   */
  _playCathedralBell(midi, time, dur, vol) {
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);
    const partials = [
      { mult: 0.5, amp: 0.55, decay: dur * 1.1 },   // Deep hum tone
      { mult: 1.0, amp: 1.0, decay: dur },          // Strike prime
      { mult: 1.189, amp: 0.45, decay: dur * 0.72 }, // Iconic minor-3rd dark church bell overtone!
      { mult: 2.0, amp: 0.34, decay: dur * 0.52 },
      { mult: 2.756, amp: 0.20, decay: dur * 0.34 },
    ];
    for (const p of partials) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * p.mult, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * p.amp, time + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + p.decay);

      if (!this.trackBus) return;
      osc.connect(gain);
      gain.connect(this.trackBus);
      osc.start(time);
      osc.stop(time + p.decay + 0.06);
    }
  }

  _playTimpani(midi, time, vol) {
    const ctx = this.sound.ctx;
    const baseFreq = Math.max(42, MIDI_TO_HZ(midi));

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 1.4, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, time + 0.11);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(baseFreq * 1.45, time);
    body.frequency.exponentialRampToValueAtTime(baseFreq * 0.96, time + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.72);

    if (!this.trackBus) return;
    osc.connect(gain);
    body.connect(gain);
    gain.connect(this.trackBus);

    osc.start(time);
    body.start(time);
    osc.stop(time + 0.76);
    body.stop(time + 0.76);
  }

  _playWarDrum(time, vol) {
    if (!this.noiseBuffer) return;
    const ctx = this.sound.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(620, time);
    filter.Q.value = 1.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.28);

    if (!this.trackBus) return;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackBus);
    src.start(time);
    src.stop(time + 0.32);
  }

  _playAnvilCrash(time, vol) {
    if (!this.noiseBuffer) return;
    const ctx = this.sound.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2400, time);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.85);

    if (!this.trackWetBus) return;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackWetBus);
    src.start(time);
    src.stop(time + 0.9);
  }
}
