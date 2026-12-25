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

import { EXTRA_BGM_THEMES } from './bgm_themes.js';

const MIDI_TO_HZ = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

function indexEvents(events, stepsPerBar = 16) {
  const map = new Map();
  for (const ev of events) {
    const idx = ev[0] * stepsPerBar + ev[1];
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

// ============================================================================
// VEYRA PHASE 1: "Waltz of the Pale Courtyard" — 108 BPM, 3/4 Waltz (12 steps/bar, 16 bars)
// E Harmonic Minor: Haunting Gothic Harpsichord + Mournful Solo Strings + Silver Bells
// ============================================================================
const VEYRA_CHORDS_P1 = [
  { root: 40, arp: [52, 55, 59, 64, 59, 55] }, // 0: Em
  { root: 39, arp: [51, 54, 59, 63, 59, 54] }, // 1: B7/D#
  { root: 36, arp: [48, 52, 55, 60, 55, 52] }, // 2: C
  { root: 35, arp: [47, 51, 54, 59, 54, 51] }, // 3: B7
  { root: 33, arp: [45, 48, 52, 57, 52, 48] }, // 4: Am
  { root: 36, arp: [48, 52, 57, 60, 57, 52] }, // 5: Am/C
  { root: 42, arp: [54, 57, 60, 63, 60, 57] }, // 6: F#dim7
  { root: 35, arp: [47, 51, 54, 57, 54, 51] }, // 7: B7b9
  { root: 40, arp: [52, 55, 59, 64, 59, 55] }, // 8: Em
  { root: 43, arp: [55, 59, 62, 67, 62, 59] }, // 9: G
  { root: 36, arp: [48, 52, 55, 60, 55, 52] }, // 10: Cmaj7
  { root: 33, arp: [45, 48, 52, 57, 52, 48] }, // 11: Am
  { root: 41, arp: [53, 57, 60, 64, 60, 57] }, // 12: F (dark Phrygian bII!)
  { root: 40, arp: [52, 55, 59, 64, 59, 55] }, // 13: Em/E
  { root: 42, arp: [54, 57, 60, 63, 60, 57] }, // 14: F#dim7
  { root: 35, arp: [47, 51, 54, 59, 54, 51] }, // 15: B7
];

// 3/4 Waltz melody (stepsPerBar = 12: beat 1 = 0, beat 2 = 4, beat 3 = 8)
const VEYRA_MELODY_P1 = [
  [0, 0, 71, 6, 0.90], [0, 6, 72, 2, 0.84], [0, 8, 71, 4, 0.86],
  [1, 0, 66, 8, 0.88], [1, 8, 63, 4, 0.84],
  [2, 0, 64, 8, 0.90], [2, 8, 67, 4, 0.88],
  [3, 0, 66, 12, 0.92],
  [4, 0, 72, 6, 0.92], [4, 6, 71, 2, 0.86], [4, 8, 69, 4, 0.88],
  [5, 0, 64, 8, 0.88], [5, 8, 69, 4, 0.90],
  [6, 0, 72, 6, 0.94], [6, 6, 69, 2, 0.86], [6, 8, 66, 4, 0.90],
  [7, 0, 63, 8, 0.92], [7, 8, 66, 4, 0.88],
  [8, 0, 76, 8, 0.96], [8, 8, 74, 4, 0.90],
  [9, 0, 71, 8, 0.94], [9, 8, 67, 4, 0.88],
  [10, 0, 72, 8, 0.94], [10, 8, 71, 4, 0.90],
  [11, 0, 69, 8, 0.92], [11, 8, 64, 4, 0.86],
  [12, 0, 65, 8, 0.96], [12, 8, 64, 4, 0.92],
  [13, 0, 67, 8, 0.92], [13, 8, 64, 4, 0.88],
  [14, 0, 66, 6, 0.94], [14, 6, 69, 2, 0.88], [14, 8, 66, 4, 0.92],
  [15, 0, 63, 12, 0.95],
];

// ============================================================================
// VEYRA PHASE 2: "Bloodless Moon — Accelerando" — 138 BPM, 3/4 Frantic Waltz (F Harmonic Minor!)
// Lifts a tense semitone! Virtuosic harpsichord + soaring soprano choir + racing dark strings!
// ============================================================================
const VEYRA_CHORDS_P2 = VEYRA_CHORDS_P1.map((c) => ({
  root: c.root + 1,
  arp: c.arp.map((n) => n + 1),
}));
const VEYRA_MELODY_P2 = VEYRA_MELODY_P1.map(([bar, step, midi, dur, vel]) => [
  bar,
  step,
  midi + 1,
  dur,
  Math.min(1.0, vel + 0.06),
]);

// ============================================================================
// TITLE: "Threshold of Ash — Sanctuary Elegy" — 58 BPM, D Minor / Phrygian (8 bars)
// Haunted Firelink Shrine-inspired lone piano/harp + distant cello + monastic hum + bronze bell
// ============================================================================
const CHORDS_TITLE = [
  { root: 38, notes: [50, 57, 62] }, // 0: Dm5 (hollow sanctuary fifth)
  { root: 39, notes: [51, 58, 63] }, // 1: Eb (Phrygian shadow)
  { root: 36, notes: [48, 55, 60] }, // 2: Csus2
  { root: 33, notes: [45, 52, 57] }, // 3: A5
  { root: 34, notes: [46, 53, 58] }, // 4: Bb5
  { root: 31, notes: [43, 50, 55] }, // 5: Gm5
  { root: 37, notes: [49, 55, 58] }, // 6: C#dim
  { root: 38, notes: [50, 57, 62] }, // 7: Dm5
];

const TITLE_PIANO_MELODY = [
  [0, 0, 69, 6, 0.72], [0, 6, 65, 4, 0.64], [0, 10, 64, 6, 0.68],
  [1, 0, 63, 8, 0.74], [1, 8, 62, 8, 0.66],
  [2, 0, 67, 6, 0.70], [2, 6, 64, 4, 0.62], [2, 10, 60, 6, 0.66],
  [3, 0, 64, 12, 0.72], [3, 12, 61, 4, 0.60],
  [4, 0, 65, 6, 0.72], [4, 6, 69, 4, 0.70], [4, 10, 67, 6, 0.68],
  [5, 0, 62, 8, 0.68], [5, 8, 65, 8, 0.70],
  [6, 0, 64, 6, 0.74], [6, 6, 61, 6, 0.68], [6, 12, 58, 4, 0.62],
  [7, 0, 62, 16, 0.76],
];

// Solaris Phase 3 "First Flame Elegy" — tragic high felt-piano 3-note motif in E minor
// (matches Solaris P3 net transposition: P2 -1 + P3 +1 = 0 -> E minor!)
const SOLARIS_P3_PIANO = [
  [0, 0, 83, 6, 0.78], [0, 6, 81, 4, 0.74], [0, 10, 76, 6, 0.80],
  [1, 0, 84, 6, 0.82], [1, 6, 83, 4, 0.76], [1, 10, 79, 6, 0.78],
  [2, 0, 83, 6, 0.78], [2, 6, 79, 4, 0.72], [2, 10, 76, 6, 0.76],
  [3, 0, 78, 8, 0.80], [3, 8, 75, 8, 0.82],
  [4, 0, 83, 6, 0.80], [4, 6, 81, 4, 0.76], [4, 10, 76, 6, 0.82],
  [5, 0, 81, 6, 0.80], [5, 6, 79, 4, 0.74], [5, 10, 76, 6, 0.78],
  [6, 0, 78, 6, 0.82], [6, 6, 75, 4, 0.76], [6, 10, 72, 6, 0.78],
  [7, 0, 75, 10, 0.84], [7, 10, 71, 6, 0.76],
];

export class BgmEngine {
  constructor(soundEngine) {
    this.sound = soundEngine;
    this.mode = 'SILENT'; // SILENT | TITLE | PHASE1 | PHASE2 | PHASE3 | VICTORY | DEFEAT
    this.bossTheme = 'ashval'; // 'ashval' | 'veyra' | EXTRA_BGM_THEMES
    this.enabled = true;
    this.volume = 1.0;
    this.ducked = false;

    this.masterGain = null;
    this.impactDuckGain = null;
    this.reverbSend = null;
    this.trackBus = null;
    this.trackWetBus = null;
    this.sectionBuses = null;
    this.trackNodes = [];
    this.brassShaperCurve = null;
    this.noiseBuffer = null;

    this.schedulerId = null;
    this.nextStepTime = 0;
    this.currentStep = 0;
    this.loopCycle = 0;

    this.titlePianoMap = indexEvents(TITLE_PIANO_MELODY);
    this.solarisP3PianoMap = indexEvents(SOLARIS_P3_PIANO);
    this.chantP1Map = indexEvents(CHANT_P1);
    this.brassP1Map = indexEvents(BRASS_P1);
    this.choirP2Map = indexEvents(CHOIR_MELODY_P2);
    this.brassP2Map = indexEvents(BRASS_P2);
    this.melodyVictoryMap = indexEvents(MELODY_VICTORY);
    this.melodyDefeatMap = indexEvents(MELODY_DEFEAT);
    this.veyraP1Map = indexEvents(VEYRA_MELODY_P1, 12);
    this.veyraP2Map = indexEvents(VEYRA_MELODY_P2, 12);

    this.extraMaps = {};
    for (const [id, theme] of Object.entries(EXTRA_BGM_THEMES)) {
      this.extraMaps[id] = {
        p1Mel: indexEvents(theme.p1.melody, theme.stepsPerBar),
        p1Brass: indexEvents(theme.p1.brass, theme.stepsPerBar),
        p2Mel: indexEvents(theme.p2.melody, theme.stepsPerBar),
        p2Brass: indexEvents(theme.p2.brass, theme.stepsPerBar),
      };
    }
  }

  setBossTheme(themeId) {
    if (themeId === 'veyra' || EXTRA_BGM_THEMES[themeId]) {
      this.bossTheme = themeId;
    } else {
      this.bossTheme = 'ashval';
    }
  }

  _ensureGraph() {
    this.sound.unlock();
    const ctx = this.sound.ctx;
    if (!ctx) return false;

    if (!this.masterGain) {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 15;
      comp.ratio.value = 4.8;
      comp.attack.value = 0.008;
      comp.release.value = 0.22;
      comp.connect(ctx.destination);

      this.masterGain = ctx.createGain();
      this.masterGain.gain.value =
        this.enabled && this.volume > 0.001 ? Math.max(0.0001, 0.38 * this.volume) : 0.0001;
      this.masterGain.connect(comp);

      // Dedicated impact-ducking stage so Parry/Riposte punches never fight pause/volume fades!
      this.impactDuckGain = ctx.createGain();
      this.impactDuckGain.gain.value = 1.0;
      this.impactDuckGain.connect(this.masterGain);

      // 3.8-second Stereo Cathedral Convolver Reverb with early reflections + progressive dark-stone HF damping
      const convolver = ctx.createConvolver();
      convolver.buffer = this._createCathedralIR(ctx, 3.8);
      const reverbHp = ctx.createBiquadFilter();
      reverbHp.type = 'highpass';
      reverbHp.frequency.value = 110; // Keep sub-bass tight and un-muddied
      const reverbFilter = ctx.createBiquadFilter();
      reverbFilter.type = 'lowpass';
      reverbFilter.frequency.value = 2350;
      const reverbWet = ctx.createGain();
      reverbWet.gain.value = 0.56;

      this.reverbSend = ctx.createGain();
      this.reverbSend.gain.value = 1.0;
      this.reverbSend.connect(convolver);
      convolver.connect(reverbHp);
      reverbHp.connect(reverbFilter);
      reverbFilter.connect(reverbWet);
      reverbWet.connect(this.impactDuckGain);

      // Precompute warm asymmetric brass saturation curve once
      this.brassShaperCurve = this._makeBrassCurve(256);
      this.noiseBuffer = this.sound.noiseBuffer;
    }
    return true;
  }

  _makeBrassCurve(samples = 256) {
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh(x * 1.95) * 0.88;
    }
    return curve;
  }

  _createCathedralIR(ctx, durationSec) {
    const sr = ctx.sampleRate;
    const length = Math.floor(sr * durationSec);
    const ir = ctx.createBuffer(2, length, sr);

    // Distinct L/R early stone-pillar reflection taps (ms, amp) for wide Gothic nave impression
    const earlyTapsL = [
      [0.019, 0.36],
      [0.034, -0.28],
      [0.052, 0.24],
      [0.071, -0.19],
      [0.094, 0.15],
    ];
    const earlyTapsR = [
      [0.023, -0.34],
      [0.041, 0.27],
      [0.059, -0.22],
      [0.078, 0.18],
      [0.102, -0.14],
    ];

    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      const taps = ch === 0 ? earlyTapsL : earlyTapsR;
      let lpState = 0;
      for (let i = 0; i < length; i++) {
        const t = i / length;
        const decay = Math.pow(1 - t, 2.45);
        const fadeIn = i < sr * 0.045 ? i / (sr * 0.045) : 1.0;
        const white = Math.random() * 2 - 1;
        // Progressive high-frequency air absorption: brighter early, warmer dark stone late
        const alpha = 0.42 * (1 - t * 0.72) + 0.06;
        lpState += alpha * (white - lpState);
        data[i] = lpState * decay * fadeIn * 0.56;
      }
      for (const [sec, amp] of taps) {
        const idx = Math.floor(sec * sr);
        if (idx >= 0 && idx < length) {
          data[idx] += amp;
          if (idx + 1 < length) data[idx + 1] += amp * 0.45;
        }
      }
    }
    return ir;
  }

  /**
   * Brief cinematic impact ducking punch (e.g., Perfect Parry / Critical Riposte finisher)
   * so signature SFX boom through the orchestra, then swell BGM smoothly back in!
   */
  pulseDuck(targetMult = 0.36, holdSec = 0.15, recoverSec = 0.42) {
    if (!this.impactDuckGain || !this.sound.ctx || !this.enabled || this.mode === 'SILENT') return;
    const ctx = this.sound.ctx;
    const now = ctx.currentTime;
    const g = this.impactDuckGain.gain;
    const clamped = Math.max(0.12, Math.min(1.0, targetMult));
    try {
      g.cancelScheduledValues(now);
      g.setValueAtTime(Math.max(0.12, g.value), now);
      g.linearRampToValueAtTime(clamped, now + 0.025);
      g.setValueAtTime(clamped, now + 0.025 + holdSec);
      g.exponentialRampToValueAtTime(1.0, now + 0.025 + holdSec + recoverSec);
    } catch {
      // Ignore AudioParam edge errors
    }
  }

  setEnabled(on) {
    this.enabled = Boolean(on);
    this._updateGain(0.18);
    return this.enabled;
  }

  toggleEnabled() {
    return this.setEnabled(!this.enabled);
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, Number(v) || 0));
    this._updateGain(0.12);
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
    if (this.enabled && this.volume > 0.001 && this.mode !== 'SILENT') {
      const levels = {
        TITLE: 0.28,
        PHASE1: 0.37,
        PHASE2: 0.42,
        PHASE3: 0.45,
        VICTORY: 0.34,
        DEFEAT: 0.33,
      };
      const base = (levels[this.mode] ?? 0.36) * this.volume;
      target = Math.max(0.0001, this.ducked ? base * 0.35 : base);
    }
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
    this.masterGain.gain.exponentialRampToValueAtTime(target, now + fadeSec);
  }

  _retireTrackBus(fadeSec = 0.22) {
    const ctx = this.sound.ctx;
    const oldBus = this.trackBus;
    const oldWet = this.trackWetBus;
    const oldNodes = this.trackNodes || [];
    this.trackBus = null;
    this.trackWetBus = null;
    this.sectionBuses = null;
    this.trackNodes = [];
    if (!ctx || (!oldBus && !oldWet && oldNodes.length === 0)) return;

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
      for (const node of oldNodes) {
        try { node?.disconnect(); } catch {}
      }
    }, Math.ceil((fadeSec + 0.08) * 1000));
  }

  _createTrackBus() {
    const ctx = this.sound.ctx;
    if (!ctx || !this.impactDuckGain || !this.reverbSend) return;
    const nodes = [];
    const track = (node) => {
      nodes.push(node);
      return node;
    };

    const bus = track(ctx.createGain());
    bus.gain.value = 1.0;
    bus.connect(this.impactDuckGain);
    bus.connect(this.reverbSend);
    this.trackBus = bus;

    const wetBus = track(ctx.createGain());
    wetBus.gain.value = 1.0;
    wetBus.connect(this.reverbSend);
    this.trackWetBus = wetBus;

    // Orchestral Stereo Stage Sub-Buses with EQ Separation (zero per-note panner/filter allocation!)
    const makeSection = (pan, hpFreq = 0, wetExtra = 0, useBrassShaper = false) => {
      const input = track(ctx.createGain());
      input.gain.value = 1.0;
      let tail = input;
      if (hpFreq > 0) {
        const hp = track(ctx.createBiquadFilter());
        hp.type = 'highpass';
        hp.frequency.value = hpFreq;
        tail.connect(hp);
        tail = hp;
      }
      if (useBrassShaper && this.brassShaperCurve) {
        const shaper = track(ctx.createWaveShaper());
        shaper.curve = this.brassShaperCurve;
        shaper.oversample = '2x';
        tail.connect(shaper);
        tail = shaper;
      }
      if (pan !== 0 && typeof ctx.createStereoPanner === 'function') {
        const panner = track(ctx.createStereoPanner());
        panner.pan.value = pan;
        tail.connect(panner);
        tail = panner;
      }
      tail.connect(bus);
      if (wetExtra > 0) {
        const extra = track(ctx.createGain());
        extra.gain.value = wetExtra;
        tail.connect(extra);
        extra.connect(wetBus);
      }
      return input;
    };

    this.sectionBuses = {
      center: bus,
      strings: makeSection(-0.34, 145, 0.20),
      cellos: makeSection(-0.18, 0, 0.08),
      brass: makeSection(0.32, 62, 0.14, true),
      choirLow: makeSection(-0.24, 115, 0.34),
      choirHigh: makeSection(0.26, 220, 0.42),
      keys: makeSection(0.20, 165, 0.22),
      bells: makeSection(-0.14, 140, 0.48),
    };
    this.trackNodes = nodes;
  }

  setMode(newMode, forceRestart = false) {
    if (!forceRestart && this.mode === newMode && this.schedulerId) return;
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
    this.loopCycle = 0;
    this.nextStepTime = ctx.currentTime + 0.08;

    const fadeMap = { TITLE: 0.9, PHASE1: 0.65, PHASE2: 0.35, PHASE3: 0.30, VICTORY: 1.1, DEFEAT: 1.1 };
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

    const isVeyra = this.bossTheme === 'veyra';
    const extraTheme = EXTRA_BGM_THEMES[this.bossTheme] || null;
    const config = {
      TITLE: { bpm: 58, totalSteps: 128 },
      PHASE1: extraTheme
        ? { bpm: extraTheme.p1.bpm, totalSteps: extraTheme.p1.totalSteps }
        : isVeyra
        ? { bpm: 108, totalSteps: 192 }
        : { bpm: 86, totalSteps: 256 },
      PHASE2: extraTheme
        ? { bpm: extraTheme.p2.bpm, totalSteps: extraTheme.p2.totalSteps }
        : isVeyra
        ? { bpm: 138, totalSteps: 192 }
        : { bpm: 118, totalSteps: 256 },
      PHASE3: extraTheme
        ? { bpm: Math.round(extraTheme.p2.bpm * 1.11), totalSteps: extraTheme.p2.totalSteps }
        : isVeyra
        ? { bpm: 150, totalSteps: 192 }
        : { bpm: 130, totalSteps: 256 },
      VICTORY: { bpm: 64, totalSteps: 128 },
      DEFEAT: { bpm: 54, totalSteps: 128 },
    }[this.mode];

    if (!config) return;
    const stepDur = 60 / config.bpm / 4;

    if (this.nextStepTime < now - 0.4) {
      this.nextStepTime = now + 0.05;
    }
    while (this.nextStepTime < now + lookahead) {
      if (this.mode === 'TITLE') {
        this._scheduleTitleStep(this.currentStep, this.nextStepTime, stepDur);
      } else if (this.mode === 'PHASE1') {
        if (extraTheme) this._scheduleExtraThemeStep(this.bossTheme, 1, this.currentStep, this.nextStepTime, stepDur);
        else if (isVeyra) this._scheduleVeyraPhase1Step(this.currentStep, this.nextStepTime, stepDur);
        else this._schedulePhase1Step(this.currentStep, this.nextStepTime, stepDur);
      } else if (this.mode === 'PHASE2' || this.mode === 'PHASE3') {
        const phaseNum = this.mode === 'PHASE3' ? 3 : 2;
        if (extraTheme) this._scheduleExtraThemeStep(this.bossTheme, phaseNum, this.currentStep, this.nextStepTime, stepDur);
        else if (isVeyra) this._scheduleVeyraPhase2Step(this.currentStep, this.nextStepTime, stepDur);
        else this._schedulePhase2Step(this.currentStep, this.nextStepTime, stepDur);
      } else if (this.mode === 'VICTORY') {
        this._scheduleVictoryStep(this.currentStep, this.nextStepTime, stepDur);
      } else if (this.mode === 'DEFEAT') {
        this._scheduleDefeatStep(this.currentStep, this.nextStepTime, stepDur);
      }
      this.nextStepTime += stepDur;
      const nextStep = this.currentStep + 1;
      if (nextStep >= config.totalSteps) {
        this.currentStep = 0;
        this.loopCycle += 1;
      } else {
        this.currentStep = nextStep;
      }
    }
  }

  // --- Track 0: Title / Sanctuary Elegy (58 BPM, 8 bars — Haunted Lone Felt-Piano, Distant Cello & Cathedral Organ) ---
  _scheduleTitleStep(stepIdx, time, stepDur) {
    const bar = Math.floor(stepIdx / 16);
    const step = stepIdx % 16;
    const ch = CHORDS_TITLE[bar];

    if (step === 0) {
      this._playPipeOrgan(ch.root, time, stepDur * 16.4, 0.25);
      for (let i = 0; i < ch.notes.length; i++) {
        this._playMonasticChoir(ch.notes[i], time, stepDur * 16.8, i === 0 ? 0.068 : 0.052, i >= 2 && this.loopCycle % 2 === 1);
      }
      if (bar === 0 || bar === 4 || bar === 6) {
        this._playCathedralBell(ch.root + 12, time, 4.4, 0.13);
      }
    }

    // Gentle echoing felt-piano arpeggio / lone sanctuary melody
    const pNotes = this.titlePianoMap.get(stepIdx);
    if (pNotes) {
      for (const [, , midi, durSteps, vel] of pNotes) {
        const dur = durSteps * stepDur * 1.18;
        this._playMelancholicPiano(midi, time, dur, vel * 0.17);
        // On alternating cycles, a mournful distant cello shadows the theme an octave lower!
        if (this.loopCycle % 2 === 1 && step === 0) {
          this._playDarkStringsLead(midi - 12, time, dur * 1.05, vel * 0.105);
        }
      }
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

    // Slow monumental doom timpani march + phrase-end crescendo roll into bar 8 / bar 0
    if (step === 0) this._playTimpani(chord.root, time, 0.48);
    if (step === 6 && bar % 2 === 1) this._playTimpani(chord.root - 5, time, 0.28);
    if (step === 8) this._playTimpani(chord.root, time, 0.34);
    if (step === 14 && bar % 2 === 1) this._playTimpani(chord.root - 5, time, 0.30);
    if ((bar === 7 || bar === 15) && step === 12) {
      this._playTimpaniRoll(chord.root, time, stepDur * 4, 0.40);
    }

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
    if ((bar === 7 || bar === 15) && step === 12) {
      this._playTimpaniRoll(chord.root, time, stepDur * 4, 0.50);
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
        this._playMelancholicPiano(midi + 12, time + 0.02, dur * 1.15, vel * 0.12);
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

  // --- Veyra Track 1: 3/4 Moonlight Gothic Waltz (108 BPM, E Harmonic Minor) ---
  _scheduleVeyraPhase1Step(stepIdx, time, stepDur) {
    const bar = Math.floor(stepIdx / 12);
    const step = stepIdx % 12;
    const chord = VEYRA_CHORDS_P1[bar];

    // Waltz bass pulse (beat 1 low cello + pipe pedal; beats 2 & 3 soft chord accompaniment)
    if (step === 0) {
      this._playDarkCellos(chord.root, time, stepDur * 4.5, 0.22);
      this._playMonasticChoir(chord.arp[0], time, stepDur * 12.2, 0.06, false);
      this._playMonasticChoir(chord.arp[2], time, stepDur * 12.2, 0.05, true);
      if (bar % 4 === 0) {
        this._playCathedralBell(chord.root + 24, time, 3.4, 0.11);
      }
      this._playTimpani(chord.root, time, 0.30);
    }

    // Cascading Gothic Harpsichord 8th-note waltz arpeggios!
    if (step % 2 === 0) {
      const note = chord.arp[(step / 2) % chord.arp.length];
      this._playHarpsichord(note, time, stepDur * 2.4, step === 0 ? 0.14 : 0.105);
    }

    // Mournful solo bowed string + ethereal soprano waltz theme
    const mel = this.veyraP1Map.get(stepIdx);
    if (mel) {
      for (const [, , midi, durSteps, vel] of mel) {
        const dur = durSteps * stepDur * 1.04;
        this._playDarkStringsLead(midi, time, dur, vel * 0.17);
        if (bar >= 8) {
          this._playMonasticChoir(midi, time, dur * 1.1, vel * 0.075, true);
        }
      }
    }
  }

  // --- Veyra Track 2: 3/4 Bloodless Moon Accelerando (138 BPM, F Harmonic Minor) ---
  _scheduleVeyraPhase2Step(stepIdx, time, stepDur) {
    const bar = Math.floor(stepIdx / 12);
    const step = stepIdx % 12;
    const chord = VEYRA_CHORDS_P2[bar];

    if (step === 0) {
      this._playPipeOrgan(chord.root, time, stepDur * 12.2, 0.24);
      this._playMonasticChoir(chord.arp[0], time, stepDur * 12.2, 0.07, false);
      this._playMonasticChoir(chord.arp[3], time, stepDur * 12.2, 0.068, true);
      this._playTimpani(chord.root, time, 0.48);
      if (bar % 2 === 0) {
        this._playCathedralBell(chord.root + 24, time, 2.8, 0.15);
      }
    }
    if (step === 4 || step === 8) {
      this._playWarDrum(time, 0.22);
      this._playDarkCellos(chord.root + 7, time, stepDur * 2.2, 0.15);
    }

    // Frantic virtuosic harpsichord waltz runs + octave sparkle on offbeats!
    if (step % 2 === 0) {
      const note = chord.arp[(step / 2) % chord.arp.length];
      this._playHarpsichord(note, time, stepDur * 1.8, step === 0 ? 0.16 : 0.12);
    } else if (step === 3 || step === 7 || step === 11) {
      const hi = chord.arp[3] + 12;
      this._playHarpsichord(hi, time, stepDur * 1.2, 0.075);
    }

    // Soaring tragic double-octave soprano choir + strings climax
    const mel = this.veyraP2Map.get(stepIdx);
    if (mel) {
      for (const [, , midi, durSteps, vel] of mel) {
        const dur = durSteps * stepDur * 1.04;
        this._playDarkStringsLead(midi, time, dur, vel * 0.18);
        this._playMonasticChoir(midi + 12, time, dur * 1.08, vel * 0.088, true);
      }
    }
  }

  // --- Generic Bespoke Scheduler for Boss Themes #3–#10 (Supports Phase 1, Phase 2, and Phase 3 Overdrive!) ---
  _scheduleExtraThemeStep(themeId, phaseNum, stepIdx, time, stepDur) {
    const isPhase2 = phaseNum >= 2;
    const isPhase3 = phaseNum >= 3;
    const shift = isPhase3 ? 1 : 0; // Classic dramatic +1 semitone key lift in Phase 3!
    const theme = EXTRA_BGM_THEMES[themeId];
    const part = isPhase2 ? theme.p2 : theme.p1;
    const maps = this.extraMaps[themeId];
    const spb = theme.stepsPerBar;
    const bar = Math.floor(stepIdx / spb);
    const step = stepIdx % spb;
    const chord = part.chords[bar];
    const style = theme.style;

    // Bar downbeat foundation: Organ + Choir + Style-specific Bells / Anvil
    if (step === 0) {
      const organVol = style === 'sanctum' || style === 'eclipse' ? 0.34 : style === 'frost' ? 0.25 : 0.29;
      this._playPipeOrgan(chord.root + shift, time, stepDur * (spb + 0.4), isPhase3 ? organVol + 0.07 : isPhase2 ? organVol + 0.04 : organVol);
      for (let i = 0; i < chord.notes.length; i++) {
        const isHigh = i >= 2 && (isPhase2 || style === 'sanctum' || style === 'crypt' || style === 'eclipse');
        this._playMonasticChoir(chord.notes[i] + shift, time, stepDur * (spb + 0.5), isPhase3 ? 0.08 : isPhase2 ? 0.072 : 0.06, isHigh);
        if (isPhase3 && i === chord.notes.length - 1) {
          // Apocalyptic Phase 3 upper soprano choir octave doubling!
          this._playMonasticChoir(chord.notes[i] + shift + 12, time, stepDur * (spb + 0.5), 0.055, true);
        }
      }
      if (style === 'forge') {
        this._playAnvilCrash(time, isPhase2 ? 0.24 : 0.18);
        this._playTimpani(chord.root + shift, time, 0.54);
      } else if (style === 'crypt' || style === 'eclipse' || style === 'sanctum' || isPhase3) {
        if (bar % 2 === 0 || isPhase2) {
          this._playCathedralBell(chord.root + shift + (style === 'sanctum' ? 24 : 12), time, 3.2, isPhase3 ? 0.21 : isPhase2 ? 0.17 : 0.14);
        }
        if (isPhase3 && bar % 2 === 0) {
          this._playAnvilCrash(time, 0.17);
        }
        this._playTimpani(chord.root + shift, time, isPhase3 ? 0.58 : isPhase2 ? 0.50 : 0.36);
      } else {
        this._playTimpani(chord.root + shift, time, isPhase2 ? 0.52 : 0.38);
      }
    }

    // Percussion groove tailored to boss archetype
    if (style === 'forge') {
      if (step === 8) {
        this._playAnvilCrash(time, isPhase2 ? 0.22 : 0.16);
        this._playTimpani(chord.root + shift, time, 0.44);
      }
      if (isPhase2 && (step === 4 || step === 12)) this._playWarDrum(time, 0.30);
    } else if (style === 'beast' || style === 'storm') {
      if (step === 4 || step === 12) this._playWarDrum(time, isPhase3 ? 0.38 : isPhase2 ? 0.34 : 0.24);
      if (step === 6 || step === 10 || (isPhase2 && step === 14)) this._playTimpani(chord.root + shift, time, isPhase3 ? 0.38 : 0.32);
    } else if (style === 'twins' || style === 'crypt') {
      if (step === 6) this._playTimpani(chord.root + shift + 7, time, isPhase2 ? 0.32 : 0.22);
      if (isPhase2 && (step === 4 || step === 8)) this._playWarDrum(time, 0.22);
    } else if (style === 'eclipse' || style === 'sanctum') {
      if (step === 8) this._playTimpani(chord.root + shift, time, isPhase3 ? 0.48 : isPhase2 ? 0.42 : 0.30);
      if (isPhase2 && (step === 4 || step === 12)) this._playWarDrum(time, isPhase3 ? 0.34 : 0.28);
    }

    // Ostinato / Arpeggio layer
    if (step % 2 === 0) {
      const idx = (step / 2) % part.ostinato.length;
      const ostMidi = chord.root + shift + part.ostinato[idx];
      if (style === 'frost') {
        this._playCelesta(ostMidi + 24, time, stepDur * 2.8, step === 0 ? 0.14 : 0.10);
        if (isPhase2) this._playDarkCellos(ostMidi, time, stepDur * 1.6, 0.13);
      } else if (style === 'twins') {
        // Interweaving Twin Duet: Luna's crystalline celesta/harpsichord + Nox's dark cello!
        this._playHarpsichord(ostMidi + 12, time, stepDur * 2.1, 0.11);
        if (step % 4 === 0) this._playCelesta(ostMidi + 24, time, stepDur * 2.4, 0.10);
        if (step === 0 || step === 6) this._playDarkCellos(chord.root + shift, time, stepDur * 3.0, 0.16);
      } else if (style === 'crypt') {
        this._playCelesta(ostMidi + 12, time, stepDur * 2.2, 0.095);
        this._playDarkCellos(ostMidi, time, stepDur * 1.8, 0.12);
      } else {
        this._playDarkCellos(ostMidi, time, stepDur * (isPhase2 ? 1.2 : 1.8), step % 4 === 0 ? 0.15 : 0.10);
      }
    }

    // Lead Melody
    const melMap = isPhase2 ? maps.p2Mel : maps.p1Mel;
    const mel = melMap.get(stepIdx);
    if (mel) {
      for (const [, , rawMidi, durSteps, vel] of mel) {
        const midi = rawMidi + shift;
        const dur = durSteps * stepDur * 1.04;
        if (style === 'frost') {
          this._playDarkStringsLead(midi, time, dur, vel * 0.17);
          this._playCelesta(midi + 12, time, dur * 1.1, vel * 0.12);
        } else if (style === 'twins') {
          this._playDarkStringsLead(midi, time, dur, vel * 0.16);
          this._playMonasticChoir(midi, time, dur * 1.08, vel * 0.085, true);
        } else if (style === 'sanctum' || style === 'eclipse') {
          this._playMonasticChoir(midi, time, dur * 1.08, vel * (isPhase3 ? 0.115 : 0.105), true);
          this._playDarkStringsLead(midi - 12, time, dur, vel * 0.16);
        } else {
          this._playDarkStringsLead(midi, time, dur, vel * 0.17);
          if (isPhase2) this._playMonasticChoir(midi, time, dur * 1.05, vel * (isPhase3 ? 0.105 : 0.085), true);
        }
      }
    }

    // Phrase-climax Timpani Roll leading back into bar 0 / mid-phrase lift
    if ((bar === part.chords.length - 1 || bar === Math.floor(part.chords.length / 2) - 1) && step === spb - 4) {
      this._playTimpaniRoll(chord.root + shift, time, stepDur * 4, isPhase3 ? 0.52 : isPhase2 ? 0.44 : 0.32);
    }

    // Solaris Phase 3 "First Flame Elegy" — haunting high felt-piano 3-note motif in E minor (matches net Solaris P3 key!)
    if (themeId === 'solaris' && isPhase3) {
      const p3Piano = this.solarisP3PianoMap.get(stepIdx);
      if (p3Piano) {
        for (const [, , rawMidi, durSteps, vel] of p3Piano) {
          this._playMelancholicPiano(rawMidi, time, durSteps * stepDur * 1.25, vel * 0.21);
        }
      }
    }

    // Heavy Brass cues
    const brassMap = isPhase2 ? maps.p2Brass : maps.p1Brass;
    const brass = brassMap.get(stepIdx);
    if (brass) {
      for (const [, , rawMidi, durSteps, vel] of brass) {
        this._playDarkBrass(rawMidi + shift, time, durSteps * stepDur * 0.96, vel * (isPhase3 ? 0.28 : isPhase2 ? 0.25 : 0.21));
      }
    }
  }

  // ==========================================================================
  // Dark Liturgical Cathedral Orchestral Voices (Stereo Section Routed!)
  // ==========================================================================

  /**
   * Full Gothic Pipe Organ with 32ft sub-pedal, 16ft fundamental, 8ft principal & hollow 5th pipe.
   */
  _playPipeOrgan(midi, time, dur, vol) {
    const bus = this.sectionBuses?.center || this.trackBus;
    if (!bus) return;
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

    const principal = ctx.createOscillator();
    principal.type = 'triangle';
    principal.frequency.setValueAtTime(freq * 2.0, time); // 8ft upper principal clarity

    const subG = ctx.createGain();
    subG.gain.value = 0.72;
    const fundG = ctx.createGain();
    fundG.gain.value = 0.54;
    const fifthG = ctx.createGain();
    fifthG.gain.value = 0.22;
    const prinG = ctx.createGain();
    prinG.gain.value = 0.14;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, time);
    filter.frequency.linearRampToValueAtTime(580, time + Math.min(0.6, dur * 0.35));
    filter.frequency.linearRampToValueAtTime(300, time + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.15);
    gain.gain.setValueAtTime(vol * 0.88, time + Math.max(0.18, dur - 0.25));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.18);

    sub.connect(subG);
    fund.connect(fundG);
    fifth.connect(fifthG);
    principal.connect(prinG);
    subG.connect(filter);
    fundG.connect(filter);
    fifthG.connect(filter);
    prinG.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    sub.start(time);
    fund.start(time);
    fifth.start(time);
    principal.start(time);
    const stopAt = time + dur + 0.22;
    sub.stop(stopAt);
    fund.stop(stopAt);
    fifth.stop(stopAt);
    principal.stop(stopAt);
  }

  /**
   * 3-Formant Cathedral Choir with vowel drift ("Oo->Oh" / "Ah->Eh"), delayed vibrato & subtle breath air:
   *  - high=false: Dark monastic male bass/baritone choir (panned left-center)
   *  - high=true : Haunting tragic cathedral soprano/alto choir (panned right-center)
   */
  _playMonasticChoir(midi, time, dur, vol, high = false) {
    const bus = high ? (this.sectionBuses?.choirHigh || this.trackBus) : (this.sectionBuses?.choirLow || this.trackBus);
    if (!bus) return;
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.9955, time);
    osc2.frequency.setValueAtTime(freq * 1.0045, time);

    // Expressive delayed vibrato (enters gently after 0.18s like live vocalists)
    const lfo = ctx.createOscillator();
    const lfoG = ctx.createGain();
    lfo.frequency.value = high ? 5.2 : 4.3;
    lfoG.gain.setValueAtTime(0.0001, time);
    lfoG.gain.linearRampToValueAtTime(freq * 0.0052, time + Math.min(0.45, dur * 0.5));
    lfo.connect(lfoG);
    lfoG.connect(osc1.frequency);
    lfoG.connect(osc2.frequency);

    // 3 Parallel Vowel Formants + Singer's Formant Halo (F3)
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(high ? 720 : 340, time);
    f1.frequency.linearRampToValueAtTime(high ? 790 : 395, time + dur * 0.65);
    f1.Q.value = high ? 3.6 : 3.1;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(high ? 1280 : 750, time);
    f2.frequency.linearRampToValueAtTime(high ? 1420 : 840, time + dur * 0.65);
    f2.Q.value = 4.2;

    const f3 = ctx.createBiquadFilter();
    f3.type = 'bandpass';
    f3.frequency.value = high ? 2820 : 2420; // Singer's formant cut-through shimmer
    f3.Q.value = 5.4;
    const f3Gain = ctx.createGain();
    f3Gain.gain.value = high ? 0.36 : 0.22;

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
    osc1.connect(f3);
    osc2.connect(f3);
    f1.connect(gain);
    f2.connect(gain);
    f3.connect(f3Gain);
    f3Gain.connect(gain);
    gain.connect(bus);

    // Subtle vocal air/breath layer for organic choir realism
    if (this.noiseBuffer && dur >= 0.45) {
      const air = ctx.createBufferSource();
      air.buffer = this.noiseBuffer;
      air.loop = true;
      const airFilter = ctx.createBiquadFilter();
      airFilter.type = 'bandpass';
      airFilter.frequency.value = high ? 2600 : 1850;
      airFilter.Q.value = 2.0;
      const airG = ctx.createGain();
      airG.gain.setValueAtTime(0.0001, time);
      airG.gain.linearRampToValueAtTime(vol * 0.075, time + Math.min(0.28, dur * 0.25));
      airG.gain.exponentialRampToValueAtTime(0.0001, time + Math.min(dur, 1.4));
      air.connect(airFilter);
      airFilter.connect(airG);
      airG.connect(bus);
      air.start(time);
      air.stop(time + Math.min(dur, 1.4) + 0.04);
    }

    osc1.start(time);
    osc2.start(time);
    lfo.start(time);
    const stopAt = time + dur + 0.36;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    lfo.stop(stopAt);
  }

  /**
   * Colossal Dark Contrabass Trombone / French Horn BRAAAM swell with sub-tuba weight & soft brass saturation.
   */
  _playDarkBrass(midi, time, dur, vol) {
    const bus = this.sectionBuses?.brass || this.trackBus;
    if (!bus) return;
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const sub = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    sub.type = 'triangle';
    osc1.frequency.setValueAtTime(freq * 0.994, time);
    osc2.frequency.setValueAtTime(freq * 1.006, time);
    sub.frequency.setValueAtTime(freq * 0.5, time); // Tuba/contrabass octave weight

    const subG = ctx.createGain();
    subG.gain.value = 0.42;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.Q.value = 2.8;
    filter.frequency.setValueAtTime(175, time);
    filter.frequency.exponentialRampToValueAtTime(1320, time + Math.min(0.15, dur * 0.28));
    filter.frequency.exponentialRampToValueAtTime(430, time + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.068);
    gain.gain.setValueAtTime(vol * 0.86, time + Math.max(0.1, dur - 0.15));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.16);

    osc1.connect(filter);
    osc2.connect(filter);
    sub.connect(subG);
    subG.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    osc1.start(time);
    osc2.start(time);
    sub.start(time);
    const stopAt = time + dur + 0.2;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    sub.stop(stopAt);
  }

  /**
   * 3-Voice Ensemble Dark Bowed Strings Lead with delayed vibrato & subtle rosin bow-attack transient.
   */
  _playDarkStringsLead(midi, time, dur, vol) {
    const bus = this.sectionBuses?.strings || this.trackBus;
    if (!bus) return;
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const osc3 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc3.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.9945, time);
    osc2.frequency.setValueAtTime(freq, time);
    osc3.frequency.setValueAtTime(freq * 1.0055, time);

    // Delayed natural violin/cello vibrato (enters smoothly after initial bow stroke)
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 4.9;
    lfoGain.gain.setValueAtTime(0.0001, time);
    lfoGain.gain.linearRampToValueAtTime(freq * 0.0048, time + Math.min(0.38, dur * 0.48));
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);
    lfoGain.connect(osc3.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(580, time);
    filter.frequency.linearRampToValueAtTime(1680, time + Math.min(0.24, dur * 0.34));
    filter.frequency.linearRampToValueAtTime(860, time + dur);
    filter.Q.value = 1.3;

    const gain = ctx.createGain();
    const attack = Math.min(0.15, dur * 0.26);
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol * 0.78, time + attack);
    gain.gain.setValueAtTime(vol * 0.68, time + Math.max(attack + 0.02, dur - 0.16));
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.2);

    osc1.connect(filter);
    osc2.connect(filter);
    osc3.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    // Subtle rosin bow-hair scrape transient at note onset
    if (this.noiseBuffer) {
      const bow = ctx.createBufferSource();
      bow.buffer = this.noiseBuffer;
      const bowF = ctx.createBiquadFilter();
      bowF.type = 'bandpass';
      bowF.frequency.value = 2350;
      bowF.Q.value = 2.4;
      const bowG = ctx.createGain();
      bowG.gain.setValueAtTime(0.0001, time);
      bowG.gain.linearRampToValueAtTime(vol * 0.12, time + 0.015);
      bowG.gain.exponentialRampToValueAtTime(0.0001, time + 0.065);
      bow.connect(bowF);
      bowF.connect(bowG);
      bowG.connect(bus);
      bow.start(time);
      bow.stop(time + 0.08);
    }

    osc1.start(time);
    osc2.start(time);
    osc3.start(time);
    lfo.start(time);
    const stopAt = time + dur + 0.24;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
    lfo.stop(stopAt);
  }

  /**
   * Grim low-register dual-detuned cello/contrabass doom ostinato (heavy orchestral bite).
   */
  _playDarkCellos(midi, time, dur, vol) {
    const bus = this.sectionBuses?.cellos || this.trackBus;
    if (!bus) return;
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq * 0.997, time);
    osc2.frequency.setValueAtTime(freq * 1.003, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(840, time);
    filter.frequency.exponentialRampToValueAtTime(240, time + dur);
    filter.Q.value = 1.7;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol * 0.78, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.04);

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    osc1.start(time);
    osc2.start(time);
    const stopAt = time + dur + 0.06;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  }

  /**
   * Heavy bronze Gothic Cathedral Bell with authentic minor-third partial (1.189x) for dark religious awe.
   */
  _playCathedralBell(midi, time, dur, vol) {
    const bus = this.sectionBuses?.bells || this.trackBus;
    if (!bus) return;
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

      osc.connect(gain);
      gain.connect(bus);
      osc.start(time);
      osc.stop(time + p.decay + 0.06);
    }
  }

  _playTimpani(midi, time, vol) {
    const bus = this.sectionBuses?.center || this.trackBus;
    if (!bus) return;
    const ctx = this.sound.ctx;
    const baseFreq = Math.max(42, MIDI_TO_HZ(midi));

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * 1.42, time);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, time + 0.11);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(baseFreq * 1.48, time);
    body.frequency.exponentialRampToValueAtTime(baseFreq * 0.96, time + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.011);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.72);

    osc.connect(gain);
    body.connect(gain);
    gain.connect(bus);

    osc.start(time);
    body.start(time);
    osc.stop(time + 0.76);
    body.stop(time + 0.76);
  }

  /**
   * Orchestral crescendoing Timpani Roll leading into dramatic phrase downbeats!
   */
  _playTimpaniRoll(midi, time, dur, peakVol) {
    const hits = 6;
    const gap = dur / hits;
    for (let i = 0; i < hits; i++) {
      const ramp = 0.32 + 0.68 * ((i + 1) / hits);
      this._playTimpani(midi, time + i * gap, peakVol * ramp * 0.78);
    }
  }

  /**
   * Authentic Orchestral War Drum / Taiko: deep pitched drumhead drop + wooden shell + beater slap!
   */
  _playWarDrum(time, vol) {
    const bus = this.sectionBuses?.center || this.trackBus;
    if (!bus) return;
    const ctx = this.sound.ctx;

    // 1. Pitched leather drumhead drop (118Hz -> 44Hz)
    const head = ctx.createOscillator();
    head.type = 'sine';
    head.frequency.setValueAtTime(118, time);
    head.frequency.exponentialRampToValueAtTime(44, time + 0.16);
    const headG = ctx.createGain();
    headG.gain.setValueAtTime(0.0001, time);
    headG.gain.linearRampToValueAtTime(vol * 1.05, time + 0.008);
    headG.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);
    head.connect(headG);
    headG.connect(bus);
    head.start(time);
    head.stop(time + 0.38);

    // 2. Shell resonance overtone
    const shell = ctx.createOscillator();
    shell.type = 'triangle';
    shell.frequency.setValueAtTime(185, time);
    shell.frequency.exponentialRampToValueAtTime(76, time + 0.12);
    const shellG = ctx.createGain();
    shellG.gain.setValueAtTime(0.0001, time);
    shellG.gain.linearRampToValueAtTime(vol * 0.42, time + 0.006);
    shellG.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    shell.connect(shellG);
    shellG.connect(bus);
    shell.start(time);
    shell.stop(time + 0.22);

    // 3. Crisp beater leather slap noise
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(720, time);
      filter.Q.value = 1.1;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 0.58, time + 0.007);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(bus);
      src.start(time);
      src.stop(time + 0.20);
    }
  }

  /**
   * Forged Iron Anvil / War Cymbal Strike: 4 inharmonic metallic partials + metallic transient!
   */
  _playAnvilCrash(time, vol) {
    const wetBus = this.trackWetBus || this.trackBus;
    const dryBus = this.sectionBuses?.bells || this.trackBus;
    if (!wetBus || !dryBus) return;
    const ctx = this.sound.ctx;

    // Inharmonic forged steel ring partials
    const ringFreqs = [
      { f: 960, amp: 0.42, decay: 0.62 },
      { f: 1358, amp: 0.34, decay: 0.50 },
      { f: 1710, amp: 0.26, decay: 0.38 },
      { f: 2490, amp: 0.18, decay: 0.26 },
    ];
    for (const p of ringFreqs) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(p.f, time);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vol * p.amp, time + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, time + p.decay);
      osc.connect(g);
      g.connect(dryBus);
      osc.start(time);
      osc.stop(time + p.decay + 0.04);
    }

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(2700, time);
      filter.Q.value = 1.6;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol * 0.72, time + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.78);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(wetBus);
      src.start(time);
      src.stop(time + 0.84);
    }
  }

  /**
   * Plucked Baroque / Gothic Harpsichord with crisp quill-pluck transient & resonant 8ft+4ft ranks.
   */
  _playHarpsichord(midi, time, dur, vol) {
    const bus = this.sectionBuses?.keys || this.trackBus;
    if (!bus) return;
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.0, time); // 4ft upper string rank

    const g2 = ctx.createGain();
    g2.gain.value = 0.36;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3600, time);
    filter.frequency.exponentialRampToValueAtTime(680, time + Math.max(0.18, dur));
    filter.Q.value = 2.0;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.08);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    // Crisp quill-pluck transient
    if (this.noiseBuffer) {
      const pl = ctx.createBufferSource();
      pl.buffer = this.noiseBuffer;
      const plF = ctx.createBiquadFilter();
      plF.type = 'bandpass';
      plF.frequency.value = 3900;
      plF.Q.value = 2.8;
      const plG = ctx.createGain();
      plG.gain.setValueAtTime(0.0001, time);
      plG.gain.linearRampToValueAtTime(vol * 0.24, time + 0.003);
      plG.gain.exponentialRampToValueAtTime(0.0001, time + 0.022);
      pl.connect(plF);
      plF.connect(plG);
      plG.connect(bus);
      pl.start(time);
      pl.stop(time + 0.03);
    }

    osc1.start(time);
    osc2.start(time);
    const stopAt = time + dur + 0.12;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
  }

  /**
   * Crystalline Glacial Celesta / Astral Chime (pure bell-like sine + shimmering harmonics + soft mallet).
   */
  _playCelesta(midi, time, dur, vol) {
    const bus = this.sectionBuses?.keys || this.trackBus;
    if (!bus) return;
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);

    const osc1 = ctx.createOscillator();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(freq, time);

    const osc2 = ctx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(freq * 2.0, time);

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3.0, time);

    const g2 = ctx.createGain();
    g2.gain.value = 0.22;
    const g3 = ctx.createGain();
    g3.gain.value = 0.09;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.38, dur));

    osc1.connect(gain);
    osc2.connect(g2);
    g2.connect(gain);
    osc3.connect(g3);
    g3.connect(gain);
    gain.connect(bus);

    osc1.start(time);
    osc2.start(time);
    osc3.start(time);
    const stopAt = time + Math.max(0.42, dur) + 0.06;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  /**
   * Reverberant Dark Felt-Piano (Soul of Cinder / Firelink Shrine melancholic warmth).
   */
  _playMelancholicPiano(midi, time, dur, vol) {
    const bus = this.sectionBuses?.keys || this.trackBus;
    if (!bus) return;
    const ctx = this.sound.ctx;
    const freq = MIDI_TO_HZ(midi);
    const hold = Math.max(0.65, dur);

    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, time);

    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.001, time); // Slight piano string inharmonicity

    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3.004, time);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.30, time);
    g2.gain.exponentialRampToValueAtTime(0.02, time + hold * 0.75);

    const g3 = ctx.createGain();
    g3.gain.setValueAtTime(0.11, time);
    g3.gain.exponentialRampToValueAtTime(0.005, time + hold * 0.45);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, time);
    filter.frequency.exponentialRampToValueAtTime(620, time + hold);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + hold + 0.25);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    osc3.connect(g3);
    g3.connect(filter);
    filter.connect(gain);
    gain.connect(bus);

    osc1.start(time);
    osc2.start(time);
    osc3.start(time);
    const stopAt = time + hold + 0.30;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }
}
