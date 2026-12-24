/**
 * Procedural Dark-Liturgical / Orchestral MIDI Themes for Bosses #3–#10.
 * Each boss theme defines bespoke Phase 1 & Phase 2 BPM, meter (stepsPerBar),
 * harmonic chord progressions, melodies, brass/counterpoint cues, and instrumentation style.
 */

function makeTheme({
  style,
  stepsPerBar = 16,
  p1Bpm,
  p2Bpm,
  p1Chords,
  p2Chords,
  p1Melody,
  p2Melody,
  p1Brass = [],
  p2Brass = [],
  ostinato = [0, 0, 7, 0, 1, 0, 7, 0],
}) {
  return {
    style,
    stepsPerBar,
    p1: {
      bpm: p1Bpm,
      totalSteps: p1Chords.length * stepsPerBar,
      chords: p1Chords,
      melody: p1Melody,
      brass: p1Brass,
      ostinato,
    },
    p2: {
      bpm: p2Bpm,
      totalSteps: p2Chords.length * stepsPerBar,
      chords: p2Chords,
      melody: p2Melody,
      brass: p2Brass,
      ostinato,
    },
  };
}

function shiftChords(chords, semi) {
  return chords.map((c) => ({
    root: c.root + semi,
    notes: c.notes.map((n) => n + semi),
  }));
}

function shiftNotes(notes, semi, velBoost = 0.06) {
  return notes.map(([bar, step, midi, dur, vel]) => [bar, step, midi + semi, dur, Math.min(1.0, vel + velBoost)]);
}

// ============================================================================
// #3 BRUM — "Hammer of the Molten Vault" (Heavy Industrial Forge March, C Phrygian)
// ============================================================================
const BRUM_CHORDS = [
  { root: 36, notes: [48, 55, 60, 63] }, // Cm5
  { root: 37, notes: [49, 55, 61, 64] }, // Db (Phrygian bII)
  { root: 36, notes: [48, 55, 60, 63] }, // Cm
  { root: 31, notes: [43, 49, 55, 58] }, // Gdim/G
  { root: 34, notes: [46, 53, 58, 61] }, // Bbm
  { root: 32, notes: [44, 51, 56, 60] }, // Ab
  { root: 31, notes: [43, 50, 55, 56] }, // G(b9)
  { root: 36, notes: [48, 55, 60, 63] }, // Cm
];
const BRUM_MELODY = [
  [0, 0, 48, 8, 0.96], [0, 8, 51, 4, 0.92], [0, 12, 55, 4, 0.96],
  [1, 0, 56, 8, 1.0],  [1, 8, 55, 4, 0.94], [1, 12, 49, 4, 0.94],
  [2, 0, 48, 12, 0.96], [2, 12, 51, 4, 0.90],
  [3, 0, 54, 8, 0.98], [3, 8, 55, 8, 0.96],
  [4, 0, 58, 8, 0.96], [4, 8, 56, 4, 0.92], [4, 12, 53, 4, 0.90],
  [5, 0, 56, 8, 0.98], [5, 8, 55, 8, 0.94],
  [6, 0, 55, 6, 0.96], [6, 6, 53, 2, 0.90], [6, 8, 51, 4, 0.92], [6, 12, 49, 4, 0.95],
  [7, 0, 48, 16, 1.0],
];
const BRUM_BRASS = [
  [0, 0, 36, 8, 1.0], [1, 0, 37, 8, 1.0], [2, 8, 36, 8, 0.96], [3, 0, 31, 12, 1.0],
  [4, 0, 34, 8, 0.98], [5, 0, 32, 8, 0.98], [6, 0, 31, 12, 1.0], [7, 0, 36, 12, 1.0],
];

// ============================================================================
// #4 MALKAI — "Lanterns of the Mist Crypt" (6/8 Spectral Dirge, F# Phrygian, 12 steps/bar)
// ============================================================================
const MALKAI_CHORDS = [
  { root: 42, notes: [54, 57, 61, 66] }, // F#m
  { root: 43, notes: [55, 59, 62, 66] }, // G (Phrygian bII)
  { root: 42, notes: [54, 57, 61, 66] }, // F#m
  { root: 41, notes: [53, 56, 60, 64] }, // E#dim7
  { root: 40, notes: [52, 55, 59, 64] }, // Em
  { root: 38, notes: [50, 54, 57, 62] }, // D
  { root: 37, notes: [49, 53, 56, 61] }, // C#7
  { root: 42, notes: [54, 57, 61, 66] }, // F#m
];
const MALKAI_MELODY = [
  [0, 0, 69, 6, 0.90], [0, 6, 66, 4, 0.86], [0, 10, 69, 2, 0.84],
  [1, 0, 71, 6, 0.94], [1, 6, 67, 6, 0.88],
  [2, 0, 66, 8, 0.92], [2, 8, 69, 4, 0.88],
  [3, 0, 65, 10, 0.96], [3, 10, 66, 2, 0.86],
  [4, 0, 71, 6, 0.94], [4, 6, 67, 4, 0.88], [4, 10, 64, 2, 0.86],
  [5, 0, 69, 6, 0.92], [5, 6, 66, 6, 0.88],
  [6, 0, 68, 6, 0.96], [6, 6, 65, 6, 0.92],
  [7, 0, 66, 12, 0.96],
];

// ============================================================================
// #5 KAELVOS — "Tempest of the Cloud Spire" (Driving Storm Brass Fanfare, G Minor)
// ============================================================================
const KAELVOS_CHORDS = [
  { root: 43, notes: [55, 58, 62, 67] }, // Gm
  { root: 39, notes: [51, 55, 58, 63] }, // Eb
  { root: 41, notes: [53, 57, 60, 65] }, // F
  { root: 38, notes: [50, 54, 57, 62] }, // D
  { root: 43, notes: [55, 58, 62, 67] }, // Gm
  { root: 36, notes: [48, 51, 55, 60] }, // Cm
  { root: 39, notes: [51, 55, 58, 62] }, // Ebmaj7
  { root: 38, notes: [50, 54, 57, 60] }, // D7
];
const KAELVOS_MELODY = [
  [0, 0, 67, 6, 0.96], [0, 6, 70, 2, 0.90], [0, 8, 74, 8, 1.0],
  [1, 0, 75, 6, 1.0],  [1, 6, 74, 2, 0.92], [1, 8, 70, 8, 0.96],
  [2, 0, 72, 6, 0.96], [2, 6, 70, 2, 0.92], [2, 8, 69, 8, 0.94],
  [3, 0, 66, 8, 0.96], [3, 8, 69, 8, 0.94],
  [4, 0, 74, 6, 1.0],  [4, 6, 75, 2, 0.94], [4, 8, 79, 8, 1.0],
  [5, 0, 77, 6, 0.98], [5, 6, 75, 2, 0.94], [5, 8, 72, 8, 0.96],
  [6, 0, 74, 8, 0.98], [6, 8, 70, 8, 0.94],
  [7, 0, 69, 8, 0.98], [7, 8, 66, 8, 0.96],
];
const KAELVOS_BRASS = [
  [0, 0, 43, 6, 0.98], [0, 8, 50, 8, 0.98], [1, 0, 39, 8, 0.96], [2, 0, 41, 8, 0.98],
  [3, 0, 38, 12, 1.0], [4, 0, 43, 8, 1.0], [5, 0, 36, 8, 0.98], [7, 0, 38, 16, 1.0],
];

// ============================================================================
// #6 MALGRATH — "Howl Beneath the Scarlet Moon" (Feral Frenzy, B Phrygian / Diminished)
// ============================================================================
const MALGRATH_CHORDS = [
  { root: 35, notes: [47, 50, 54, 59] }, // Bm
  { root: 36, notes: [48, 52, 55, 60] }, // C (Phrygian bII)
  { root: 41, notes: [53, 56, 59, 62] }, // Fdim7 (tritone terror!)
  { root: 35, notes: [47, 50, 54, 59] }, // Bm
  { root: 38, notes: [50, 53, 57, 62] }, // Dm
  { root: 36, notes: [48, 51, 55, 60] }, // Cm
  { root: 34, notes: [46, 50, 53, 58] }, // A#dim
  { root: 42, notes: [54, 58, 61, 64] }, // F#7b9
];
const MALGRATH_MELODY = [
  [0, 0, 71, 4, 0.98], [0, 4, 72, 4, 0.96], [0, 8, 71, 4, 0.96], [0, 12, 66, 4, 0.94],
  [1, 0, 72, 6, 1.0],  [1, 6, 71, 2, 0.94], [1, 8, 67, 8, 0.96],
  [2, 0, 77, 6, 1.0],  [2, 6, 74, 2, 0.96], [2, 8, 71, 8, 0.98],
  [3, 0, 66, 8, 0.96], [3, 8, 71, 8, 0.96],
  [4, 0, 74, 6, 0.98], [4, 6, 77, 2, 0.96], [4, 8, 74, 8, 0.98],
  [5, 0, 72, 6, 1.0],  [5, 6, 75, 2, 0.96], [5, 8, 72, 8, 0.98],
  [6, 0, 70, 8, 0.98], [6, 8, 67, 8, 0.96],
  [7, 0, 73, 8, 1.0],  [7, 8, 70, 8, 0.98],
];
const MALGRATH_BRASS = [
  [0, 0, 35, 6, 1.0], [1, 0, 36, 6, 1.0], [2, 0, 41, 8, 1.0], [3, 0, 35, 8, 0.98],
  [4, 0, 38, 6, 1.0], [5, 0, 36, 6, 1.0], [6, 0, 34, 8, 1.0], [7, 0, 42, 12, 1.0],
];

// ============================================================================
// #7 ELDR — "Vigil of the Frozen Crown" (Glacial Lament w/ Crystalline Celesta, A Minor)
// ============================================================================
const ELDR_CHORDS = [
  { root: 33, notes: [45, 52, 57, 60] }, // Am
  { root: 41, notes: [53, 57, 60, 64] }, // Fmaj7
  { root: 38, notes: [50, 57, 62, 65] }, // Dm
  { root: 40, notes: [52, 56, 59, 64] }, // E
  { root: 33, notes: [45, 52, 57, 60] }, // Am
  { root: 43, notes: [55, 59, 62, 67] }, // G
  { root: 41, notes: [53, 57, 60, 64] }, // F
  { root: 40, notes: [52, 56, 59, 62] }, // E7
];
const ELDR_MELODY = [
  [0, 0, 69, 8, 0.92], [0, 8, 72, 8, 0.94],
  [1, 0, 71, 6, 0.94], [1, 6, 69, 2, 0.88], [1, 8, 64, 8, 0.90],
  [2, 0, 65, 8, 0.92], [2, 8, 69, 8, 0.94],
  [3, 0, 68, 12, 0.96], [3, 12, 64, 4, 0.88],
  [4, 0, 72, 8, 0.96], [4, 8, 76, 8, 0.98],
  [5, 0, 74, 8, 0.96], [5, 8, 71, 8, 0.92],
  [6, 0, 72, 6, 0.96], [6, 6, 71, 2, 0.90], [6, 8, 69, 8, 0.94],
  [7, 0, 68, 16, 0.98],
];

// ============================================================================
// #8 AURELIA — "Oratorio of the Blinding Dawn" (Radiant Cathedral Oratorio, D Minor/Dorian)
// ============================================================================
const AURELIA_CHORDS = [
  { root: 38, notes: [50, 57, 62, 65] }, // Dm
  { root: 34, notes: [46, 53, 58, 62] }, // Bb
  { root: 36, notes: [48, 55, 60, 64] }, // C
  { root: 33, notes: [45, 52, 57, 61] }, // A
  { root: 38, notes: [50, 57, 62, 65] }, // Dm
  { root: 31, notes: [43, 50, 55, 58] }, // Gm
  { root: 34, notes: [46, 53, 58, 62] }, // Bb
  { root: 33, notes: [45, 49, 55, 61] }, // A7
];
const AURELIA_MELODY = [
  [0, 0, 74, 8, 0.98], [0, 8, 77, 4, 0.96], [0, 12, 76, 4, 0.94],
  [1, 0, 74, 8, 0.98], [1, 8, 70, 8, 0.94],
  [2, 0, 72, 8, 0.98], [2, 8, 76, 8, 1.0],
  [3, 0, 73, 12, 1.0], [3, 12, 69, 4, 0.92],
  [4, 0, 77, 8, 1.0],  [4, 8, 81, 8, 1.0],
  [5, 0, 79, 6, 1.0],  [5, 6, 77, 2, 0.94], [5, 8, 74, 8, 0.98],
  [6, 0, 77, 8, 1.0],  [6, 8, 74, 8, 0.96],
  [7, 0, 76, 8, 1.0],  [7, 8, 73, 8, 1.0],
];
const AURELIA_BRASS = [
  [0, 0, 38, 8, 0.96], [1, 0, 34, 8, 0.96], [2, 0, 36, 8, 0.96], [3, 0, 33, 12, 1.0],
  [4, 0, 38, 8, 1.0], [5, 0, 31, 8, 0.96], [6, 0, 34, 8, 0.98], [7, 0, 33, 16, 1.0],
];

// ============================================================================
// #9 NOX & LUNA — "Nocturne of the Twin Mirror" (3/4 Interweaving Duet, C# Harmonic Minor)
// ============================================================================
const NOX_LUNA_CHORDS = [
  { root: 37, notes: [49, 52, 56, 61] }, // C#m
  { root: 33, notes: [45, 49, 52, 57] }, // A
  { root: 42, notes: [54, 57, 61, 66] }, // F#m
  { root: 32, notes: [44, 48, 51, 56] }, // G#
  { root: 37, notes: [49, 52, 56, 61] }, // C#m
  { root: 38, notes: [50, 54, 57, 62] }, // D (Phrygian bII!)
  { root: 36, notes: [48, 51, 54, 57] }, // B#dim7
  { root: 32, notes: [44, 48, 51, 54] }, // G#7
];
const NOX_LUNA_MELODY = [
  [0, 0, 73, 6, 0.92], [0, 6, 76, 2, 0.88], [0, 8, 80, 4, 0.94],
  [1, 0, 81, 8, 0.96], [1, 8, 76, 4, 0.90],
  [2, 0, 78, 6, 0.94], [2, 6, 76, 2, 0.88], [2, 8, 73, 4, 0.92],
  [3, 0, 75, 8, 0.96], [3, 8, 72, 4, 0.92],
  [4, 0, 73, 8, 0.94], [4, 8, 76, 4, 0.90],
  [5, 0, 74, 8, 0.98], [5, 8, 73, 4, 0.92],
  [6, 0, 78, 6, 0.98], [6, 6, 75, 2, 0.90], [6, 8, 72, 4, 0.94],
  [7, 0, 75, 12, 0.98],
];

// ============================================================================
// #10 SOLARIS — "Requiem of the Black Sun" (Grand Finale Eclipse Anthem, E Phrygian / Minor)
// ============================================================================
const SOLARIS_CHORDS = [
  { root: 40, notes: [52, 59, 64, 67] }, // Em5
  { root: 41, notes: [53, 60, 65, 69] }, // F (Phrygian bII)
  { root: 36, notes: [48, 55, 60, 64] }, // C
  { root: 35, notes: [47, 51, 57, 63] }, // B7
  { root: 40, notes: [52, 55, 59, 64] }, // Em
  { root: 33, notes: [45, 52, 57, 60] }, // Am
  { root: 39, notes: [51, 54, 57, 60] }, // D#dim7
  { root: 35, notes: [47, 51, 54, 59] }, // B7b9
];
const SOLARIS_MELODY = [
  [0, 0, 76, 6, 1.0],  [0, 6, 79, 2, 0.95], [0, 8, 83, 8, 1.0],
  [1, 0, 84, 6, 1.0],  [1, 6, 83, 2, 0.96], [1, 8, 77, 8, 0.98],
  [2, 0, 79, 8, 1.0],  [2, 8, 76, 8, 0.96],
  [3, 0, 75, 12, 1.0], [3, 12, 71, 4, 0.94],
  [4, 0, 76, 6, 1.0],  [4, 6, 79, 2, 0.96], [4, 8, 83, 8, 1.0],
  [5, 0, 81, 6, 1.0],  [5, 6, 79, 2, 0.96], [5, 8, 76, 8, 0.98],
  [6, 0, 78, 8, 1.0],  [6, 8, 75, 8, 1.0],
  [7, 0, 75, 8, 1.0],  [7, 8, 78, 4, 0.98], [7, 12, 75, 4, 1.0],
];
const SOLARIS_BRASS = [
  [0, 0, 40, 8, 1.0], [1, 0, 41, 8, 1.0], [2, 0, 36, 8, 0.98], [3, 0, 35, 12, 1.0],
  [4, 0, 40, 8, 1.0], [5, 0, 33, 8, 0.98], [6, 0, 39, 8, 1.0], [7, 0, 35, 16, 1.0],
];

export const EXTRA_BGM_THEMES = {
  brum: makeTheme({
    style: 'forge',
    stepsPerBar: 16,
    p1Bpm: 76,
    p2Bpm: 102,
    p1Chords: BRUM_CHORDS,
    p2Chords: shiftChords(BRUM_CHORDS, -1),
    p1Melody: BRUM_MELODY,
    p2Melody: shiftNotes(BRUM_MELODY, 11),
    p1Brass: BRUM_BRASS,
    p2Brass: shiftNotes(BRUM_BRASS, -1),
    ostinato: [0, 0, 0, 1, 0, 0, 7, 1],
  }),
  malkai: makeTheme({
    style: 'crypt',
    stepsPerBar: 12,
    p1Bpm: 88,
    p2Bpm: 118,
    p1Chords: MALKAI_CHORDS,
    p2Chords: shiftChords(MALKAI_CHORDS, 1),
    p1Melody: MALKAI_MELODY,
    p2Melody: shiftNotes(MALKAI_MELODY, 1),
    ostinato: [0, 7, 12, 7, 1, 7],
  }),
  kaelvos: makeTheme({
    style: 'storm',
    stepsPerBar: 16,
    p1Bpm: 106,
    p2Bpm: 132,
    p1Chords: KAELVOS_CHORDS,
    p2Chords: shiftChords(KAELVOS_CHORDS, 2),
    p1Melody: KAELVOS_MELODY,
    p2Melody: shiftNotes(KAELVOS_MELODY, 2),
    p1Brass: KAELVOS_BRASS,
    p2Brass: shiftNotes(KAELVOS_BRASS, 2),
    ostinato: [0, 7, 0, 7, 12, 7, 10, 7],
  }),
  malgrath: makeTheme({
    style: 'beast',
    stepsPerBar: 16,
    p1Bpm: 122,
    p2Bpm: 148,
    p1Chords: MALGRATH_CHORDS,
    p2Chords: shiftChords(MALGRATH_CHORDS, -1),
    p1Melody: MALGRATH_MELODY,
    p2Melody: shiftNotes(MALGRATH_MELODY, -1),
    p1Brass: MALGRATH_BRASS,
    p2Brass: shiftNotes(MALGRATH_BRASS, -1),
    ostinato: [0, 1, 0, 6, 0, 1, 7, 6],
  }),
  eldr: makeTheme({
    style: 'frost',
    stepsPerBar: 16,
    p1Bpm: 78,
    p2Bpm: 106,
    p1Chords: ELDR_CHORDS,
    p2Chords: shiftChords(ELDR_CHORDS, -2),
    p1Melody: ELDR_MELODY,
    p2Melody: shiftNotes(ELDR_MELODY, -2),
    ostinato: [0, 7, 12, 7, 3, 7, 12, 7],
  }),
  aurelia: makeTheme({
    style: 'sanctum',
    stepsPerBar: 16,
    p1Bpm: 96,
    p2Bpm: 124,
    p1Chords: AURELIA_CHORDS,
    p2Chords: shiftChords(AURELIA_CHORDS, 2),
    p1Melody: AURELIA_MELODY,
    p2Melody: shiftNotes(AURELIA_MELODY, 2),
    p1Brass: AURELIA_BRASS,
    p2Brass: shiftNotes(AURELIA_BRASS, 2),
    ostinato: [0, 7, 12, 7, 0, 7, 12, 10],
  }),
  nox_luna: makeTheme({
    style: 'twins',
    stepsPerBar: 12,
    p1Bpm: 104,
    p2Bpm: 132,
    p1Chords: NOX_LUNA_CHORDS,
    p2Chords: shiftChords(NOX_LUNA_CHORDS, 1),
    p1Melody: NOX_LUNA_MELODY,
    p2Melody: shiftNotes(NOX_LUNA_MELODY, 1),
    ostinato: [0, 7, 12, 15, 12, 7],
  }),
  solaris: makeTheme({
    style: 'eclipse',
    stepsPerBar: 16,
    p1Bpm: 94,
    p2Bpm: 128,
    p1Chords: SOLARIS_CHORDS,
    p2Chords: shiftChords(SOLARIS_CHORDS, -1),
    p1Melody: SOLARIS_MELODY,
    p2Melody: shiftNotes(SOLARIS_MELODY, -1),
    p1Brass: SOLARIS_BRASS,
    p2Brass: shiftNotes(SOLARIS_BRASS, -1),
    ostinato: [0, 0, 1, 0, 7, 0, 6, 7],
  }),
};
