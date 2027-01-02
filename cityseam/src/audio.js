/**
 * Cityseam (城市縫合) — 6-District Procedural Web Audio Soundtrack & Key-Locked Foley (v4.1)
 *
 * Architectural Highlights:
 * - 6 distinct, 16-bar long-form compositions (A -> A2 -> B Chorus -> C Breathing Interlude)
 *   with real rhythmic phrasing (dotted notes, syncopation, 3/4 waltz, jazz swing, midnight nocturne pulse):
 *   1. Ch.1 Morning Old Town   (C Major, 4/4, 86 BPM)  — Felt Piano + Karplus-Strong Acoustic Guitar
 *   2. Ch.2 Blue Canal Quarter (D Dorian, 3/4, 92 BPM) — 3/4 Canal Waltz (Concert Harp + Singing Piano)
 *   3. Ch.3 Metro Works        (G Major, 4/4 swing, 106 BPM) — Urban Jazz Marimba + Walking Bass + Brushes
 *   4. Ch.4 Twilight Viaduct   (Eb Major, 4/4 Lo-Fi, 78 BPM) — Warm Stereo Rhodes + Mellow Lo-Fi Pocket
 *   5. Ch.5 Heritage District  (A Minor/C Maj, 4/4, 82 BPM)  — Chamber Strings + Celesta + Bowed Cello
 *   6. Ch.6 Midnight Nexus     (F# Minor/A Maj, 4/4, 96 BPM) — Nocturne Felt Piano + Clockwork Harp + Chamber Strings
 * - Physical-modeling Karplus-Strong plucked strings (cached AudioBuffers, zero per-note GC)
 * - Stereo soundstage (`StereoPannerNode`), warm stereo room reverb (`ConvolverNode`),
 *   live smooth volume bus, progressive seam-stasis lowpass filter, and seamless chapter crossfades
 * - 100% key-locked musical foley SFX preserved with zero external audio assets
 */

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Melody / counter note format: [barInSection (0..3), stepInBar (0..subdivs-1), midi, durSteps, vel]
 * Chord format (16 bars total, 4 per section): { root: bassMidi, notes: [midi...], walk?: [bassMidi...] }
 */
const CHAPTER_SCORES = {
  // ============================================================================
  // Ch.1 Morning Old Town — C Major / Lydian Warmth (4/4, 86 BPM)
  // Warm Felt Piano lead + Karplus-Strong Fingerpicked Acoustic Guitar + Upright Bass
  // ============================================================================
  1: {
    bpm: 86,
    subdivs: 8,
    swing: 0.03,
    style: 'morning_folk',
    scale: [523.25, 587.33, 659.25, 739.99, 783.99, 880.0, 987.77, 1046.5], // C5 Lydian for key-locked SFX
    chords: [
      // Section A (0..3): Cmaj9 -> G6/B -> Am9 -> Fmaj9
      { root: 48, notes: [60, 64, 67, 71, 74] },
      { root: 47, notes: [59, 62, 64, 67, 71] },
      { root: 45, notes: [57, 60, 64, 67, 71] },
      { root: 41, notes: [57, 60, 64, 67, 72] },
      // Section A2 (4..7): Cmaj9 -> Em7 -> Dm9 -> G13sus4
      { root: 48, notes: [60, 64, 67, 71, 74] },
      { root: 40, notes: [59, 62, 64, 67, 71] },
      { root: 50, notes: [57, 60, 64, 65, 69] },
      { root: 43, notes: [57, 60, 62, 65, 69] },
      // Section B Chorus (8..11): Fmaj9 -> G6 -> Em7 -> Am9
      { root: 41, notes: [57, 60, 64, 67, 72] },
      { root: 43, notes: [59, 62, 64, 67, 71] },
      { root: 40, notes: [59, 62, 64, 67, 71] },
      { root: 45, notes: [57, 60, 64, 67, 71] },
      // Section C Breathing Interlude (12..15): Dm9 -> G13 -> Cmaj9 -> G9sus4
      { root: 50, notes: [57, 60, 64, 65, 69] },
      { root: 43, notes: [59, 62, 64, 65, 69] },
      { root: 48, notes: [60, 64, 67, 71, 74] },
      { root: 43, notes: [57, 60, 62, 65, 67] },
    ],
    melody: {
      A: [
        // Bar 0 (Cmaj9): singing dotted-quarter motif
        [0, 0, 76, 3, 0.92], [0, 3, 79, 1, 0.78], [0, 4, 81, 2, 0.88], [0, 6, 79, 2, 0.76],
        // Bar 1 (G6/B): warm open fifth hold
        [1, 0, 74, 3, 0.86], [1, 3, 76, 1, 0.74], [1, 4, 79, 4, 0.84],
        // Bar 2 (Am9): gentle strolling answer
        [2, 0, 72, 2, 0.82], [2, 2, 74, 1, 0.74], [2, 3, 76, 2, 0.88], [2, 5, 79, 1, 0.76], [2, 6, 76, 2, 0.72],
        // Bar 3 (Fmaj9): soft settling breath
        [3, 0, 74, 2, 0.80], [3, 2, 72, 2, 0.74], [3, 4, 69, 4, 0.68],
      ],
      A2: [
        // Bar 4 (Cmaj9): lifted variation
        [0, 0, 76, 2, 0.90], [0, 2, 79, 2, 0.86], [0, 4, 83, 3, 0.94], [0, 7, 81, 1, 0.74],
        // Bar 5 (Em7): lyrical descent
        [1, 0, 79, 3, 0.88], [1, 3, 76, 1, 0.74], [1, 4, 74, 4, 0.80],
        // Bar 6 (Dm9): tender step-wise climb
        [2, 0, 72, 2, 0.82], [2, 2, 74, 2, 0.84], [2, 4, 76, 2, 0.88], [2, 6, 77, 2, 0.80],
        // Bar 7 (G13sus4): expectant cadence hold
        [3, 0, 76, 2, 0.84], [3, 2, 74, 6, 0.78],
      ],
      B: [
        // Bar 8 (Fmaj9): sunlit chorus soar
        [0, 0, 81, 3, 0.95], [0, 3, 79, 1, 0.80], [0, 4, 76, 2, 0.88], [0, 6, 79, 2, 0.84],
        // Bar 9 (G6): floating high phrase
        [1, 0, 83, 3, 0.94], [1, 3, 81, 1, 0.80], [1, 4, 79, 4, 0.86],
        // Bar 10 (Em7): graceful wave
        [2, 0, 79, 2, 0.86], [2, 2, 76, 2, 0.80], [2, 4, 74, 2, 0.82], [2, 6, 76, 2, 0.78],
        // Bar 11 (Am9): nostalgic warmth
        [3, 0, 79, 2, 0.86], [3, 2, 76, 2, 0.78], [3, 4, 72, 4, 0.74],
      ],
      C: [
        // Breathing interlude: sparse, spacious acoustic piano reflections
        [0, 2, 74, 3, 0.68], [0, 5, 76, 3, 0.64],
        [1, 0, 79, 4, 0.70], [1, 4, 74, 4, 0.60],
        [2, 0, 76, 4, 0.68], [2, 4, 72, 4, 0.62],
        [3, 2, 74, 2, 0.58], [3, 4, 79, 4, 0.62],
      ],
    },
  },

  // ============================================================================
  // Ch.2 Blue Canal Quarter — D Dorian / F Major 3/4 Canal Waltz (92 BPM)
  // Concert Harp 3/4 waltz arpeggios + Singing Felt Piano lead + Glass Shimmer
  // ============================================================================
  2: {
    bpm: 92,
    subdivs: 6, // 3/4 waltz (6 eighth-notes per bar)
    swing: 0,
    style: 'canal_waltz',
    scale: [587.33, 659.25, 698.46, 783.99, 880.0, 987.77, 1046.5, 1174.66], // D5 Dorian
    chords: [
      // Section A (0..3): Dm9 -> Cadd9 -> Bbmaj7 -> Am7
      { root: 50, notes: [57, 60, 64, 65, 69] },
      { root: 48, notes: [55, 60, 62, 64, 67] },
      { root: 46, notes: [53, 58, 62, 65, 69] },
      { root: 45, notes: [55, 60, 64, 67, 69] },
      // Section A2 (4..7): Dm9 -> G13 -> Fmaj7 -> A7sus4
      { root: 50, notes: [57, 60, 64, 65, 69] },
      { root: 43, notes: [55, 59, 62, 64, 69] },
      { root: 41, notes: [53, 57, 60, 64, 69] },
      { root: 45, notes: [55, 57, 62, 64, 69] },
      // Section B Chorus (8..11): Fmaj9 -> G6 -> Em7 -> Am9
      { root: 41, notes: [53, 57, 60, 64, 67] },
      { root: 43, notes: [55, 59, 62, 64, 67] },
      { root: 40, notes: [55, 59, 62, 64, 67] },
      { root: 45, notes: [57, 60, 64, 67, 71] },
      // Section C Watery Harp Interlude (12..15): Dm9 -> G9 -> Cmaj7 -> A7sus4
      { root: 50, notes: [57, 60, 64, 65, 69] },
      { root: 43, notes: [55, 59, 62, 65, 69] },
      { root: 48, notes: [55, 60, 64, 67, 71] },
      { root: 45, notes: [55, 57, 62, 64, 69] },
    ],
    melody: {
      A: [
        // Bar 0 (Dm9): classic graceful waltz rise
        [0, 0, 69, 2, 0.84], [0, 2, 74, 2, 0.90], [0, 4, 76, 2, 0.86],
        // Bar 1 (Cadd9): singing 2-beat float
        [1, 0, 79, 4, 0.92], [1, 4, 76, 2, 0.78],
        // Bar 2 (Bbmaj7): gentle water ripple descent
        [2, 0, 77, 2, 0.88], [2, 2, 74, 2, 0.82], [2, 4, 72, 2, 0.78],
        // Bar 3 (Am7): lyrical 5-step hold
        [3, 0, 76, 5, 0.84],
      ],
      A2: [
        // Bar 4 (Dm9): higher yearning climb
        [0, 0, 74, 2, 0.86], [0, 2, 77, 2, 0.90], [0, 4, 81, 2, 0.94],
        // Bar 5 (G13): Dorian major-6th sparkle (B5!)
        [1, 0, 83, 3, 0.92], [1, 3, 81, 1, 0.76], [1, 4, 79, 2, 0.84],
        // Bar 6 (Fmaj7): warm falling arc
        [2, 0, 77, 2, 0.86], [2, 2, 76, 2, 0.82], [2, 4, 74, 2, 0.78],
        // Bar 7 (A7sus4): suspended breath
        [3, 0, 76, 4, 0.80], [3, 4, 74, 2, 0.72],
      ],
      B: [
        // Bar 8 (Fmaj9): sunlit canal bridge chorus
        [0, 0, 81, 4, 0.94], [0, 4, 79, 2, 0.82],
        // Bar 9 (G6): dancing waltz turn
        [1, 0, 76, 2, 0.86], [1, 2, 79, 2, 0.90], [1, 4, 83, 2, 0.92],
        // Bar 10 (Em7): soft sighing descent
        [2, 0, 81, 2, 0.88], [2, 2, 79, 2, 0.82], [2, 4, 76, 2, 0.78],
        // Bar 11 (Am9): tender landing
        [3, 0, 79, 3, 0.84], [3, 3, 76, 3, 0.76],
      ],
      C: [
        // Spacious canal reflection — lets the harp shimmer shine
        [0, 0, 77, 4, 0.72], [0, 4, 76, 2, 0.64],
        [1, 0, 74, 4, 0.68],
        [2, 0, 76, 4, 0.70], [2, 4, 72, 2, 0.62],
        [3, 0, 74, 5, 0.68],
      ],
    },
  },

  // ============================================================================
  // Ch.3 Metro Works — G Major Urban Jazz-Bossa Swing (4/4, 106 BPM, swing 0.14)
  // Woody Tuned Marimba + Swung Walking Upright Bass + Rhodes Comping + Brushes
  // ============================================================================
  3: {
    bpm: 106,
    subdivs: 8,
    swing: 0.14,
    style: 'metro_jazz',
    scale: [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99], // G4 Major
    chords: [
      // Section A (0..3): Gmaj9 -> Em9 -> Am9 -> D13
      { root: 43, walk: [43, 47, 50, 42], notes: [59, 62, 66, 69] },
      { root: 40, walk: [40, 43, 47, 43], notes: [59, 62, 66, 67] },
      { root: 45, walk: [45, 48, 52, 47], notes: [57, 60, 64, 67] },
      { root: 50, walk: [50, 45, 48, 45], notes: [57, 60, 64, 66] },
      // Section A2 (4..7): Gmaj9 -> Bm7 -> Am9 -> D9sus4
      { root: 43, walk: [43, 47, 50, 48], notes: [59, 62, 66, 69] },
      { root: 47, walk: [47, 50, 45, 47], notes: [57, 59, 62, 66] },
      { root: 45, walk: [45, 48, 52, 48], notes: [57, 60, 64, 67] },
      { root: 50, walk: [50, 48, 47, 45], notes: [57, 60, 62, 67] },
      // Section B Jazz Bridge (8..11): Cmaj9 -> D9 -> Bm7 -> Em9
      { root: 48, walk: [48, 52, 55, 52], notes: [59, 62, 64, 67] },
      { root: 50, walk: [50, 54, 57, 50], notes: [57, 60, 64, 66] },
      { root: 47, walk: [47, 50, 54, 47], notes: [57, 59, 62, 66] },
      { root: 40, walk: [40, 43, 47, 43], notes: [59, 62, 64, 67] },
      // Section C Cool Groove Interlude (12..15): Am9 -> D13 -> Gmaj9 -> D9sus4
      { root: 45, walk: [45, 48, 52, 47], notes: [57, 60, 64, 67] },
      { root: 50, walk: [50, 45, 48, 45], notes: [57, 60, 64, 66] },
      { root: 43, walk: [43, 47, 50, 47], notes: [59, 62, 66, 69] },
      { root: 50, walk: [50, 45, 48, 45], notes: [57, 60, 62, 67] },
    ],
    melody: {
      A: [
        // Bar 0 (Gmaj9): upbeat syncopated marimba hook
        [0, 0, 71, 2, 0.90], [0, 2, 74, 1, 0.80], [0, 3, 76, 2, 0.92], [0, 5, 79, 1, 0.82], [0, 6, 78, 2, 0.86],
        // Bar 1 (Em9): snappy jazz response
        [1, 0, 76, 3, 0.88], [1, 3, 74, 1, 0.74], [1, 4, 71, 3, 0.82],
        // Bar 2 (Am9): playful bounce
        [2, 0, 72, 2, 0.86], [2, 2, 74, 1, 0.78], [2, 3, 76, 2, 0.90], [2, 5, 74, 1, 0.74], [2, 6, 72, 2, 0.80],
        // Bar 3 (D13): crisp resolving drop
        [3, 0, 71, 2, 0.84], [3, 2, 69, 2, 0.82], [3, 4, 74, 3, 0.78],
      ],
      A2: [
        // Bar 4 (Gmaj9): lifted syncopation
        [0, 0, 74, 2, 0.90], [0, 2, 76, 1, 0.80], [0, 3, 79, 2, 0.94], [0, 5, 81, 1, 0.84], [0, 6, 79, 2, 0.86],
        // Bar 5 (Bm7): bright upper-register melody
        [1, 0, 78, 3, 0.90], [1, 3, 74, 1, 0.76], [1, 4, 71, 3, 0.82],
        // Bar 6 (Am9): rhythmic triplet-like swing push
        [2, 0, 76, 2, 0.88], [2, 2, 74, 1, 0.78], [2, 3, 72, 2, 0.84], [2, 5, 71, 3, 0.78],
        // Bar 7 (D9sus4): airy hold into bridge
        [3, 0, 69, 2, 0.82], [3, 2, 74, 5, 0.80],
      ],
      B: [
        // Bar 8 (Cmaj9): cool urban bridge
        [0, 0, 79, 3, 0.94], [0, 3, 76, 1, 0.80], [0, 4, 74, 2, 0.86], [0, 6, 76, 2, 0.84],
        // Bar 9 (D9): jazz turn
        [1, 0, 78, 3, 0.92], [1, 3, 76, 1, 0.78], [1, 4, 74, 3, 0.84],
        // Bar 10 (Bm7): syncopated climb
        [2, 0, 74, 2, 0.86], [2, 2, 78, 2, 0.88], [2, 4, 81, 2, 0.92], [2, 6, 78, 2, 0.84],
        // Bar 11 (Em9): smooth slide down
        [3, 0, 76, 3, 0.88], [3, 3, 74, 2, 0.80], [3, 5, 71, 3, 0.76],
      ],
      C: [
        // Cool bass + brush interlude with sparse vibraphone-style sparks
        [0, 3, 76, 3, 0.72],
        [1, 2, 78, 2, 0.70], [1, 5, 74, 3, 0.66],
        [2, 0, 79, 3, 0.74], [2, 4, 74, 3, 0.66],
        [3, 3, 71, 2, 0.64], [3, 5, 74, 3, 0.68],
      ],
    },
  },

  // ============================================================================
  // Ch.4 Twilight Viaduct — Eb Major Warm Lo-Fi Rhodes (4/4, 78 BPM, swing 0.08)
  // Lush Stereo Rhodes 9th/13th Chords + Dreamy Tine Lead + Soft Lo-Fi Pocket
  // ============================================================================
  4: {
    bpm: 78,
    subdivs: 8,
    swing: 0.08,
    style: 'twilight_lofi',
    scale: [622.25, 698.46, 783.99, 830.61, 932.33, 1046.5, 1174.66, 1244.51], // Eb5 Major
    chords: [
      // Section A (0..3): Ebmaj9 -> Cm9 -> Fm9 -> Bb13
      { root: 39, notes: [55, 58, 62, 65] },
      { root: 48, notes: [55, 58, 62, 63] },
      { root: 41, notes: [56, 60, 63, 67] },
      { root: 46, notes: [56, 58, 62, 67] },
      // Section A2 (4..7): Ebmaj9 -> Gm7 -> Fm9 -> Bb9sus4
      { root: 39, notes: [55, 58, 62, 65] },
      { root: 43, notes: [55, 58, 62, 65] },
      { root: 41, notes: [56, 60, 63, 67] },
      { root: 46, notes: [56, 58, 60, 65] },
      // Section B Sunset Chorus (8..11): Abmaj9 -> Gm7 -> Cm9 -> Fm9
      { root: 44, notes: [56, 60, 63, 67] },
      { root: 43, notes: [55, 58, 62, 65] },
      { root: 48, notes: [55, 58, 62, 63] },
      { root: 41, notes: [56, 60, 63, 67] },
      // Section C Dreamy Lo-Fi Interlude (12..15): Abmaj9 -> Bb13 -> Ebmaj9 -> Bb9sus4
      { root: 44, notes: [56, 60, 63, 67] },
      { root: 46, notes: [56, 58, 62, 67] },
      { root: 39, notes: [55, 58, 62, 65] },
      { root: 46, notes: [56, 58, 60, 65] },
    ],
    melody: {
      A: [
        // Bar 0 (Ebmaj9): unhurried twilight Rhodes phrase (100% Eb Major diatonic!)
        [0, 0, 79, 3, 0.88], [0, 3, 82, 1, 0.74], [0, 4, 77, 4, 0.84],
        // Bar 1 (Cm9): warm Neo-Soul sigh
        [1, 0, 75, 2, 0.82], [1, 2, 79, 2, 0.86], [1, 4, 74, 4, 0.78],
        // Bar 2 (Fm9): dusky rise
        [2, 0, 72, 2, 0.80], [2, 2, 75, 2, 0.84], [2, 4, 79, 3, 0.88], [2, 7, 77, 1, 0.72],
        // Bar 3 (Bb13): velvet resolution
        [3, 0, 77, 2, 0.84], [3, 2, 75, 1, 0.72], [3, 3, 74, 5, 0.78],
      ],
      A2: [
        // Bar 4 (Ebmaj9): dreamy high answer
        [0, 0, 79, 2, 0.86], [0, 2, 82, 2, 0.90], [0, 4, 84, 3, 0.92], [0, 7, 82, 1, 0.76],
        // Bar 5 (Gm7): golden-hour float
        [1, 0, 79, 3, 0.86], [1, 3, 77, 1, 0.74], [1, 4, 74, 4, 0.78],
        // Bar 6 (Fm9): tender syncopated step
        [2, 0, 75, 2, 0.82], [2, 2, 77, 1, 0.74], [2, 3, 79, 3, 0.86], [2, 6, 77, 2, 0.76],
        // Bar 7 (Bb9sus4): warm lingering rest
        [3, 0, 75, 2, 0.80], [3, 2, 77, 6, 0.76],
      ],
      B: [
        // Bar 8 (Abmaj9): glowing twilight chorus
        [0, 0, 84, 3, 0.92], [0, 3, 82, 1, 0.80], [0, 4, 79, 2, 0.86], [0, 6, 82, 2, 0.84],
        // Bar 9 (Gm7): drifting descent
        [1, 0, 82, 2, 0.88], [1, 2, 79, 2, 0.82], [1, 4, 77, 4, 0.80],
        // Bar 10 (Cm9): mellow sunset turn
        [2, 0, 75, 2, 0.82], [2, 2, 79, 2, 0.86], [2, 4, 82, 2, 0.88], [2, 6, 79, 2, 0.80],
        // Bar 11 (Fm9): soft sigh
        [3, 0, 77, 3, 0.82], [3, 3, 75, 2, 0.76], [3, 5, 72, 3, 0.72],
      ],
      C: [
        // Warm Lo-Fi breathing interlude: mellow sparse Rhodes bells
        [0, 2, 79, 4, 0.68], [0, 6, 77, 2, 0.62],
        [1, 0, 79, 4, 0.70], [1, 4, 74, 4, 0.60],
        [2, 0, 75, 5, 0.68],
        [3, 2, 77, 2, 0.60], [3, 4, 75, 4, 0.62],
      ],
    },
  },

  // ============================================================================
  // Ch.5 Heritage Restoration — A Minor / C Major Chamber Strings + Celesta + Cello
  // Lush Detuned Bowed Strings + Expressive Cello + Sparkling Celesta Finale (82 BPM)
  // ============================================================================
  5: {
    bpm: 82,
    subdivs: 8,
    swing: 0,
    style: 'heritage_chamber',
    scale: [440.0, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99, 880.0], // A4 Natural Minor
    chords: [
      // Section A (0..3): Am9 -> Fmaj9 -> Cmaj9 -> G6
      { root: 45, notes: [57, 60, 64, 67, 71] },
      { root: 41, notes: [57, 60, 64, 67, 69] },
      { root: 48, notes: [60, 64, 67, 71, 74] },
      { root: 43, notes: [59, 62, 64, 67, 71] },
      // Section A2 (4..7): Dm9 -> Am9 -> Fmaj7 -> E7sus4
      { root: 50, notes: [57, 60, 64, 65, 69] },
      { root: 45, notes: [57, 60, 64, 67, 71] },
      { root: 41, notes: [57, 60, 64, 69, 72] },
      { root: 40, notes: [57, 59, 62, 64, 69] },
      // Section B Dawn in C Major (8..11): Cmaj9 -> G6/B -> Am9 -> Fmaj9
      { root: 48, notes: [60, 64, 67, 71, 74] },
      { root: 47, notes: [59, 62, 64, 67, 71] },
      { root: 45, notes: [57, 60, 64, 67, 71] },
      { root: 41, notes: [57, 60, 64, 67, 72] },
      // Section C Quiet Cello & Celesta Reflection (12..15): Dm9 -> Am9 -> E7sus4 -> E7
      { root: 50, notes: [57, 60, 64, 65, 69] },
      { root: 45, notes: [57, 60, 64, 67, 71] },
      { root: 40, notes: [57, 59, 62, 64, 69] },
      { root: 40, notes: [56, 59, 62, 64, 68] },
    ],
    melody: {
      A: [
        // Bar 0 (Am9): nostalgic crystalline celesta opening
        [0, 0, 76, 3, 0.88], [0, 3, 79, 1, 0.78], [0, 4, 81, 4, 0.92],
        // Bar 1 (Fmaj9): warm answering fall
        [1, 0, 79, 2, 0.84], [1, 2, 76, 2, 0.80], [1, 4, 72, 4, 0.78],
        // Bar 2 (Cmaj9): hopeful upward bloom
        [2, 0, 74, 2, 0.82], [2, 2, 76, 2, 0.86], [2, 4, 79, 3, 0.90], [2, 7, 76, 1, 0.74],
        // Bar 3 (G6): noble open fifth breath
        [3, 0, 74, 6, 0.82],
      ],
      A2: [
        // Bar 4 (Dm9): tender minor reflection
        [0, 0, 77, 3, 0.88], [0, 3, 76, 1, 0.76], [0, 4, 74, 2, 0.82], [0, 6, 72, 2, 0.78],
        // Bar 5 (Am9): soaring octave echo
        [1, 0, 76, 2, 0.84], [1, 2, 79, 2, 0.88], [1, 4, 81, 4, 0.90],
        // Bar 6 (Fmaj7): crystalline bell cascade
        [2, 0, 84, 2, 0.90], [2, 2, 81, 2, 0.84], [2, 4, 79, 2, 0.82], [2, 6, 76, 2, 0.78],
        // Bar 7 (E7sus4): poised antique suspension
        [3, 0, 76, 6, 0.84],
      ],
      B: [
        // Bar 8 (Cmaj9): radiant heritage restoration chorus
        [0, 0, 84, 3, 0.94], [0, 3, 83, 1, 0.80], [0, 4, 79, 2, 0.88], [0, 6, 81, 2, 0.86],
        // Bar 9 (G6/B): regal arc
        [1, 0, 83, 3, 0.92], [1, 3, 81, 1, 0.78], [1, 4, 79, 4, 0.86],
        // Bar 10 (Am9): warm bittersweet shimmer
        [2, 0, 81, 2, 0.88], [2, 2, 79, 2, 0.82], [2, 4, 76, 2, 0.84], [2, 6, 74, 2, 0.78],
        // Bar 11 (Fmaj9): floating cadence
        [3, 0, 76, 3, 0.84], [3, 3, 72, 5, 0.78],
      ],
      C: [
        // Quiet chamber reflection — strings + cello carry the warmth while celesta sparkles softly
        [0, 0, 74, 4, 0.70], [0, 4, 77, 4, 0.68],
        [1, 0, 76, 4, 0.72], [1, 4, 72, 4, 0.64],
        [2, 0, 74, 4, 0.68], [2, 4, 76, 4, 0.70],
        [3, 0, 76, 6, 0.72], // holds E5 cleanly over E7 (G# B D E) resolving to Am9!
      ],
    },
  },

  // ============================================================================
  // Ch.6 Midnight Nexus — F# Minor / A Major Architectural Nocturne Pulse (96 BPM)
  // Singing Nocturne Felt Piano + Precision Stereo Harp Ostinato + Velvet Strings + Clockwork Rim
  // ============================================================================
  6: {
    bpm: 96,
    subdivs: 8,
    swing: 0,
    style: 'midnight_nocturne',
    scale: [369.99, 415.30, 440.0, 493.88, 554.37, 587.33, 659.25, 739.99], // F#4 Natural Minor
    chords: [
      // Section A (0..3): F#m9 -> Dmaj9 -> Amaj9 -> E6/G#
      { root: 42, notes: [54, 57, 61, 64, 68] },
      { root: 38, notes: [54, 57, 61, 64, 66] },
      { root: 45, notes: [57, 61, 64, 68, 71] },
      { root: 44, notes: [56, 59, 61, 64, 68] },
      // Section A2 (4..7): F#m9 -> Bm9 -> Dmaj9 -> C#7sus4
      { root: 42, notes: [54, 57, 61, 64, 68] },
      { root: 47, notes: [54, 57, 59, 61, 66] },
      { root: 38, notes: [54, 57, 61, 64, 66] },
      { root: 37, notes: [54, 56, 59, 61, 66] },
      // Section B Luminous Midnight Chorus (8..11): Dmaj9 -> E6 -> C#m7 -> F#m9
      { root: 38, notes: [54, 57, 61, 64, 66] },
      { root: 40, notes: [56, 59, 61, 64, 68] },
      { root: 49, notes: [56, 59, 61, 64, 68] },
      { root: 42, notes: [54, 57, 61, 64, 68] },
      // Section C Blueprint Starlight Interlude (12..15): Bm9 -> E13 -> Amaj9 -> C#7sus4
      { root: 47, notes: [54, 57, 59, 61, 66] },
      { root: 40, notes: [56, 59, 61, 62, 66] },
      { root: 45, notes: [57, 61, 64, 68, 71] },
      { root: 37, notes: [54, 56, 59, 61, 66] },
    ],
    melody: {
      A: [
        // Bar 0 (F#m9): poised nocturnal theme (C#5 -> E5 -> F#5 -> G#5)
        [0, 0, 73, 3, 0.88], [0, 3, 76, 1, 0.78], [0, 4, 78, 2, 0.90], [0, 6, 80, 2, 0.82],
        // Bar 1 (Dmaj9): luminous descending answer
        [1, 0, 78, 3, 0.86], [1, 3, 76, 1, 0.74], [1, 4, 73, 4, 0.82],
        // Bar 2 (Amaj9): architectural step climb
        [2, 0, 71, 2, 0.82], [2, 2, 73, 2, 0.86], [2, 4, 76, 2, 0.88], [2, 6, 80, 2, 0.84],
        // Bar 3 (E6/G#): suspended breath over midnight skyline
        [3, 0, 76, 2, 0.82], [3, 2, 73, 2, 0.76], [3, 4, 71, 4, 0.74],
      ],
      A2: [
        // Bar 4 (F#m9): soaring answer to A5
        [0, 0, 73, 2, 0.88], [0, 2, 78, 2, 0.90], [0, 4, 81, 3, 0.94], [0, 7, 80, 1, 0.76],
        // Bar 5 (Bm9): crystalline descent
        [1, 0, 78, 3, 0.88], [1, 3, 74, 1, 0.76], [1, 4, 73, 4, 0.82],
        // Bar 6 (Dmaj9): determined dotted pulse
        [2, 0, 73, 3, 0.86], [2, 3, 76, 1, 0.76], [2, 4, 78, 2, 0.88], [2, 6, 81, 2, 0.86],
        // Bar 7 (C#7sus4): poised dominant hold into Chorus
        [3, 0, 80, 2, 0.84], [3, 2, 78, 6, 0.80],
      ],
      B: [
        // Bar 8 (Dmaj9): grand midnight nexus chorus!
        [0, 0, 81, 3, 0.94], [0, 3, 80, 1, 0.82], [0, 4, 78, 2, 0.90], [0, 6, 81, 2, 0.88],
        // Bar 9 (E6): radiant skyline arch to B5
        [1, 0, 83, 3, 0.95], [1, 3, 81, 1, 0.82], [1, 4, 80, 4, 0.88],
        // Bar 10 (C#m7): sleek nocturnal descent
        [2, 0, 80, 2, 0.88], [2, 2, 78, 2, 0.84], [2, 4, 76, 2, 0.86], [2, 6, 73, 2, 0.80],
        // Bar 11 (F#m9): resonant landing on F#5
        [3, 0, 78, 3, 0.88], [3, 3, 76, 2, 0.80], [3, 5, 73, 3, 0.76],
      ],
      C: [
        // Spacious starlight blueprint interlude — lets the stereo clockwork harp breathe
        [0, 0, 74, 4, 0.70], [0, 4, 78, 4, 0.68],
        [1, 0, 76, 4, 0.72], [1, 4, 71, 4, 0.64],
        [2, 0, 73, 4, 0.70], [2, 4, 76, 4, 0.68],
        [3, 0, 78, 6, 0.70],
      ],
    },
  },
};

const SECTION_ORDER = ['A', 'A2', 'B', 'C'];

export class CityseamAudio {
  constructor() {
    this.ctx = null;
    this.masterOut = null;
    this.bgmVolGain = null;
    this.bgmChannelGain = null;
    this.bgmFilter = null;
    this.sfxBus = null;
    this._noiseBuffer = null;
    this._pluckCache = new Map();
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

  _score() {
    return CHAPTER_SCORES[this.chapterId] || CHAPTER_SCORES[1];
  }

  // Compatibility alias for key-locked SFX & tests
  _theme() {
    return this._score();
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
        this.ctx
          .resume()
          .then(() => {
            if (this.ctx) this.nextNoteTime = this.ctx.currentTime + 0.08;
          })
          .catch(() => {});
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

  _createRoomIR(duration = 1.6) {
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * duration));
    const ir = this.ctx.createBuffer(2, len, sr);
    for (let ch = 0; ch < 2; ch++) {
      const data = ir.getChannelData(ch);
      let lp = 0;
      const preDelay = Math.floor(sr * (ch === 0 ? 0.012 : 0.017));
      for (let i = preDelay; i < len; i++) {
        const t = (i - preDelay) / (len - preDelay);
        const env = Math.pow(1 - t, 2.55);
        const white = Math.random() * 2 - 1;
        // Warm wooden chamber acoustic lowpass tail
        lp = lp * 0.76 + white * 0.24;
        data[i] = lp * env;
      }
    }
    return ir;
  }

  _createNoiseBuffer(duration = 2.0) {
    const sr = this.ctx.sampleRate;
    const len = Math.max(1, Math.floor(sr * duration));
    const buf = this.ctx.createBuffer(1, len, sr);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  _initAudioGraph() {
    if (!this.ctx) return;

    this._noiseBuffer = this._createNoiseBuffer(2.0);
    this._pluckCache.clear();

    // Master protective compressor prevents clipping during lush chords + multi-event SFX
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -11;
    comp.knee.value = 18;
    comp.ratio.value = 3.5;
    comp.attack.value = 0.006;
    comp.release.value = 0.16;
    comp.connect(this.ctx.destination);
    this.masterOut = comp;

    // SFX bus -> master compressor
    const sfxBus = this.ctx.createGain();
    sfxBus.gain.value = 1.0;
    sfxBus.connect(comp);
    this.sfxBus = sfxBus;

    // BGM chain: chapter sub-bus -> live bgmVolGain -> warm lowshelf -> stasis lowpass -> dry + stereo room reverb
    const warmth = this.ctx.createBiquadFilter();
    warmth.type = 'lowshelf';
    warmth.frequency.value = 190;
    warmth.gain.value = 2.4;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = this._stasisCutoff(this.pleatStasisCount);
    filter.Q.value = 0.65;

    const volGain = this.ctx.createGain();
    volGain.gain.value = this.bgmEnabled ? Math.max(0.0001, this.bgmVol * 2.2) : 0.0001;

    volGain.connect(warmth);
    warmth.connect(filter);

    const dry = this.ctx.createGain();
    dry.gain.value = 0.78;
    filter.connect(dry).connect(comp);

    try {
      const convolver = this.ctx.createConvolver();
      convolver.buffer = this._createRoomIR(1.65);
      const wet = this.ctx.createGain();
      wet.gain.value = 0.34;
      filter.connect(convolver).connect(wet).connect(comp);
    } catch {
      const delay = this.ctx.createDelay(0.5);
      delay.delayTime.value = 0.26;
      const wet = this.ctx.createGain();
      wet.gain.value = 0.22;
      filter.connect(delay).connect(wet).connect(comp);
    }

    this.bgmVolGain = volGain;
    this.bgmFilter = filter;
    this.bgmChannelGain = this._spawnChapterBus(1.0);
  }

  _spawnChapterBus(initialGain = 0.0001) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, initialGain), this.ctx.currentTime);
    g.connect(this.bgmVolGain || this.masterOut || this.ctx.destination);
    return g;
  }

  _stasisCutoff(count) {
    if (count >= 2) return 920;
    if (count === 1) return 1480;
    return 4800;
  }

  _anchorGain(gainParam, now) {
    if (typeof gainParam.cancelAndHoldAtTime === 'function') {
      gainParam.cancelAndHoldAtTime(now);
      gainParam.setValueAtTime(Math.max(0.0001, gainParam.value), now);
    } else {
      const cur = Math.max(0.0001, gainParam.value);
      gainParam.cancelScheduledValues(now);
      gainParam.setValueAtTime(cur, now);
    }
  }

  setChapter(chapterId) {
    const nextId = CHAPTER_SCORES[chapterId] ? chapterId : 1;
    if (nextId === this.chapterId) return;
    this.chapterId = nextId;
    this.bgmStep = 0;

    if (this.ctx && this.bgmVolGain) {
      const now = this.ctx.currentTime;
      const oldBus = this.bgmChannelGain;
      if (oldBus) {
        try {
          this._anchorGain(oldBus.gain, now);
          oldBus.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
          window.setTimeout(() => {
            try {
              oldBus.disconnect();
            } catch {
              // ignore already disconnected
            }
          }, 560);
        } catch {
          // ignore
        }
      }
      const nextBus = this._spawnChapterBus(0.0001);
      nextBus.gain.exponentialRampToValueAtTime(1.0, now + 0.50);
      this.bgmChannelGain = nextBus;
      if (this.bgmTimer) {
        this.nextNoteTime = now + 0.10;
      }
    }
  }

  setPleatStasis(activeOrCount) {
    const nextCount =
      typeof activeOrCount === 'number' ? Math.max(0, activeOrCount) : activeOrCount ? 1 : 0;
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
    if (this.bgmVolGain && this.ctx) {
      const target = this.bgmEnabled ? Math.max(0.0001, this.bgmVol * 2.2) : 0.0001;
      this.bgmVolGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
    }
    if (!this.bgmEnabled) {
      this.stopBgm();
    } else if (this.ctx && !this.bgmTimer) {
      this.startBgm();
    }
  }

  // ==================== STEREO ROUTING & SYNTHESIS VOICES ====================

  _panConnect(node, pan, dest) {
    if (pan && Math.abs(pan) > 0.01 && typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner();
      panner.pan.value = Math.max(-0.85, Math.min(0.85, pan));
      node.connect(panner).connect(dest);
      return panner;
    }
    node.connect(dest);
    return node;
  }

  /**
   * Physical-modeling Karplus-Strong plucked string AudioBuffer (cached per variant + MIDI pitch).
   * Produces realistic nylon/acoustic guitar and concert harp string resonance with zero per-note GC!
   */
  _getPluckBuffer(midi, variant = 'guitar') {
    const key = `${variant}:${midi}`;
    const cached = this._pluckCache.get(key);
    if (cached) return cached;

    const sr = this.ctx.sampleRate;
    const freq = midiToFreq(midi);
    const dur = variant === 'harp' ? 2.1 : 1.55;
    const len = Math.max(1, Math.floor(sr * dur));
    const buf = this.ctx.createBuffer(1, len, sr);
    const out = buf.getChannelData(0);

    const period = Math.max(4, Math.round(sr / freq));
    const ring = new Float32Array(period);
    // Warm filtered burst excites the string (softer pluck position for harp, crisp wooden pick for guitar)
    let seed = (midi * 2654435761 + (variant === 'harp' ? 97 : 13)) >>> 0;
    const nextRand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return (seed / 0xffffffff) * 2 - 1;
    };
    let excLp = 0;
    const bright = variant === 'harp' ? 0.34 : 0.50;
    let dcSum = 0;
    for (let i = 0; i < period; i++) {
      excLp = excLp * (1 - bright) + nextRand() * bright;
      // Softly shape the pluck excitation to reduce harsh high buzz
      const win = Math.sin((Math.PI * i) / period);
      const s = excLp * (0.55 + 0.45 * win);
      ring[i] = s;
      dcSum += s;
    }
    // Remove DC offset so Karplus-Strong unity-gain 0 Hz pole never leaves a DC bias
    const dc = dcSum / period;
    for (let i = 0; i < period; i++) {
      ring[i] -= dc;
    }

    const damping = variant === 'harp' ? 0.9968 : 0.9942;
    const blend = variant === 'harp' ? 0.48 : 0.50;
    let idx = 0;
    for (let i = 0; i < len; i++) {
      const cur = ring[idx];
      const next = ring[(idx + 1) % period];
      out[i] = cur;
      ring[idx] = (cur * blend + next * (1 - blend)) * damping;
      idx = (idx + 1) % period;
    }

    // Gentle fade-out on final 40ms to guarantee click-free stop
    const fade = Math.min(len, Math.floor(sr * 0.04));
    for (let i = 0; i < fade; i++) {
      out[len - 1 - i] *= i / fade;
    }

    // Exact fractional-delay pitch compensation: ring[(idx + 1) % period] advances phase by (1 - blend) samples
    const effPeriod = period - (1 - blend);
    const rate = (effPeriod * freq) / sr;
    const entry = { buf, rate };

    if (this._pluckCache.size >= 72) {
      const oldest = this._pluckCache.keys().next().value;
      if (oldest !== undefined) this._pluckCache.delete(oldest);
    }
    this._pluckCache.set(key, entry);
    return entry;
  }

  _playPluck(midi, time, durSec, vel, variant, pan, dest) {
    const { buf, rate } = this._getPluckBuffer(midi, variant);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.setValueAtTime(rate, time);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(variant === 'harp' ? 3400 : 2500, time);
    filt.frequency.exponentialRampToValueAtTime(variant === 'harp' ? 1100 : 760, time + Math.min(durSec, 1.4));

    const g = this.ctx.createGain();
    const peak = vel * (variant === 'harp' ? 0.145 : 0.13);
    const stopAt = time + Math.min(buf.duration / rate, Math.max(0.45, durSec + 0.55));
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.006);
    g.gain.setTargetAtTime(0.0001, time + Math.max(0.08, durSec * 0.65), variant === 'harp' ? 0.34 : 0.24);

    src.connect(filt).connect(g);
    this._panConnect(g, pan, dest);
    src.start(time);
    src.stop(stopAt + 0.05);
  }

  /**
   * Warm Felt Piano: fundamental + soft detuned pair + gentle 2nd harmonic + felt hammer transient.
   */
  _playFeltPiano(midi, time, durSec, vel, pan, dest) {
    const freq = midiToFreq(midi);
    const peak = vel * 0.085;
    const hold = Math.max(0.32, durSec);
    const stopAt = time + hold + 0.65;

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(Math.min(3600, freq * (2.6 + vel * 1.4)), time);
    filt.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.35), time + hold + 0.35);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.014);
    g.gain.exponentialRampToValueAtTime(peak * 0.42, time + Math.min(0.45, hold * 0.65));
    g.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    const o1 = this.ctx.createOscillator();
    const o2 = this.ctx.createOscillator();
    const o3 = this.ctx.createOscillator();
    o1.type = 'triangle';
    o2.type = 'sine';
    o3.type = 'sine';
    o1.frequency.setValueAtTime(freq, time);
    o2.frequency.setValueAtTime(freq * 1.0022, time);
    o3.frequency.setValueAtTime(freq * 2, time);

    const g1 = this.ctx.createGain();
    const g2 = this.ctx.createGain();
    const g3 = this.ctx.createGain();
    g1.gain.value = 0.62;
    g2.gain.value = 0.32;
    g3.gain.setValueAtTime(0.16, time);
    g3.gain.exponentialRampToValueAtTime(0.001, time + 0.30);

    o1.connect(g1).connect(filt);
    o2.connect(g2).connect(filt);
    o3.connect(g3).connect(filt);
    filt.connect(g);
    this._panConnect(g, pan, dest);

    o1.start(time);
    o2.start(time);
    o3.start(time);
    o1.stop(stopAt + 0.04);
    o2.stop(stopAt + 0.04);
    o3.stop(time + 0.35);

    // Subtle soft felt-hammer thump
    if (this._noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this._noiseBuffer;
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.value = 440;
      nf.Q.value = 1.2;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(peak * 0.22, time);
      ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.024);
      n.connect(nf).connect(ng);
      this._panConnect(ng, pan, dest);
      n.start(time, Math.random() * 1.2, 0.03);
    }
  }

  /**
   * Tuned Woody Jazz Marimba / Vibraphone bar: 1 : 3.98 bar harmonic + woody mallet knock.
   */
  _playMarimba(midi, time, durSec, vel, pan, dest) {
    const freq = midiToFreq(midi);
    const peak = vel * 0.095;
    const decay = Math.min(1.05, Math.max(0.35, durSec * 1.15));

    const o1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(freq, time);
    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(peak, time + 0.007);
    g1.gain.exponentialRampToValueAtTime(0.0001, time + decay);

    const o4 = this.ctx.createOscillator();
    const g4 = this.ctx.createGain();
    o4.type = 'sine';
    o4.frequency.setValueAtTime(Math.min(6200, freq * 3.98), time);
    g4.gain.setValueAtTime(0.0001, time);
    g4.gain.linearRampToValueAtTime(peak * 0.22, time + 0.005);
    g4.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    const bus = this.ctx.createGain();
    o1.connect(g1).connect(bus);
    o4.connect(g4).connect(bus);
    this._panConnect(bus, pan, dest);

    o1.start(time);
    o4.start(time);
    o1.stop(time + decay + 0.04);
    o4.stop(time + 0.18);

    // Tactile rosewood mallet knock
    if (this._noiseBuffer) {
      const n = this.ctx.createBufferSource();
      n.buffer = this._noiseBuffer;
      const nf = this.ctx.createBiquadFilter();
      nf.type = 'bandpass';
      nf.frequency.value = Math.min(2600, freq * 2.4);
      nf.Q.value = 3.0;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(peak * 0.34, time);
      ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.016);
      n.connect(nf).connect(ng);
      this._panConnect(ng, pan, dest);
      n.start(time, Math.random() * 1.2, 0.022);
    }
  }

  /**
   * Warm Twilight Rhodes Electric Piano: mellow fundamental + FM tine bell + subtle tremolo.
   */
  _playRhodes(midi, time, durSec, vel, pan, dest, isChord = false) {
    const freq = midiToFreq(midi);
    const peak = vel * (isChord ? 0.036 : 0.088);
    const hold = Math.max(0.45, durSec);
    const stopAt = time + hold + 0.75;

    const car = this.ctx.createOscillator();
    car.type = 'sine';
    car.frequency.setValueAtTime(freq, time);

    // Short FM bell tine on attack (classic electric piano bark/sparkle)
    const mod = this.ctx.createOscillator();
    const modG = this.ctx.createGain();
    mod.type = 'sine';
    mod.frequency.setValueAtTime(freq * 2, time);
    modG.gain.setValueAtTime(freq * (isChord ? 0.25 : 0.55) * vel, time);
    modG.gain.exponentialRampToValueAtTime(0.01, time + 0.22);
    mod.connect(modG).connect(car.frequency);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.016);
    g.gain.exponentialRampToValueAtTime(peak * 0.45, time + Math.min(0.65, hold * 0.7));
    g.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    // Post-envelope vintage tremolo multiplier in [0.76, 1.0]: never drives gain negative during release!
    const tremBus = this.ctx.createGain();
    tremBus.gain.value = 0.88;
    const trem = this.ctx.createOscillator();
    const tremG = this.ctx.createGain();
    trem.frequency.value = isChord ? 3.2 : 4.2;
    tremG.gain.value = 0.12;
    trem.connect(tremG).connect(tremBus.gain);

    car.connect(g).connect(tremBus);
    this._panConnect(tremBus, pan, dest);

    car.start(time);
    mod.start(time);
    trem.start(time);
    car.stop(stopAt + 0.04);
    mod.stop(time + 0.26);
    trem.stop(stopAt + 0.04);
  }

  /**
   * Crystalline Celesta (Ch.5 Heritage): sparkling bell bar + delicate harmonic halo.
   */
  _playCelesta(midi, time, durSec, vel, pan, dest) {
    const freq = midiToFreq(midi);
    const peak = vel * 0.075;
    const stopAt = time + Math.max(0.85, durSec + 0.55);

    const o1 = this.ctx.createOscillator();
    const g1 = this.ctx.createGain();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(freq, time);
    g1.gain.setValueAtTime(0.0001, time);
    g1.gain.linearRampToValueAtTime(peak, time + 0.009);
    g1.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    const o2 = this.ctx.createOscillator();
    const g2 = this.ctx.createGain();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(Math.min(6400, freq * 2.0), time);
    g2.gain.setValueAtTime(0.0001, time);
    g2.gain.linearRampToValueAtTime(peak * 0.28, time + 0.006);
    g2.gain.exponentialRampToValueAtTime(0.0001, time + 0.48);

    const o3 = this.ctx.createOscillator();
    const g3 = this.ctx.createGain();
    o3.type = 'sine';
    o3.frequency.setValueAtTime(Math.min(7200, freq * 3.99), time);
    g3.gain.setValueAtTime(0.0001, time);
    g3.gain.linearRampToValueAtTime(peak * 0.09, time + 0.005);
    g3.gain.exponentialRampToValueAtTime(0.0001, time + 0.20);

    const bus = this.ctx.createGain();
    o1.connect(g1).connect(bus);
    o2.connect(g2).connect(bus);
    o3.connect(g3).connect(bus);
    this._panConnect(bus, pan, dest);

    o1.start(time);
    o2.start(time);
    o3.start(time);
    o1.stop(stopAt + 0.04);
    o2.stop(time + 0.52);
    o3.stop(time + 0.24);
  }

  /**
   * Warm Chamber String Ensemble Pad (Ch.5): detuned lowpass-filtered sawtooth chorus with slow bow swell.
   */
  _playStringPad(notes, time, durSec, vel, dest) {
    const attack = Math.min(0.45, durSec * 0.28);
    const stopAt = time + durSec + 0.55;
    const perNote = (vel * 0.032) / Math.max(1, Math.sqrt(notes.length));

    notes.forEach((midi, idx) => {
      const freq = midiToFreq(midi);
      const pan = notes.length > 1 ? -0.32 + (idx / (notes.length - 1)) * 0.64 : 0;

      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(920, time);
      filt.frequency.linearRampToValueAtTime(1420, time + attack + 0.35);
      filt.frequency.linearRampToValueAtTime(840, stopAt);

      const g = this.ctx.createGain();
      const sustainEnd = Math.max(time + attack + 0.02, time + durSec * 0.78);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(perNote, time + attack);
      g.gain.linearRampToValueAtTime(perNote * 0.92, sustainEnd);
      g.gain.exponentialRampToValueAtTime(0.0001, stopAt);

      for (const detune of [-7, 7]) {
        const osc = this.ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, time);
        osc.detune.value = detune;
        osc.connect(filt);
        osc.start(time);
        osc.stop(stopAt + 0.04);
      }

      filt.connect(g);
      this._panConnect(g, pan, dest);
    });
  }

  /**
   * Warm Upright Pizzicato Bass or Bowed Cello Bass.
   */
  _playBass(midi, time, durSec, vel, bowed, dest) {
    const freq = midiToFreq(midi);
    const peak = vel * (bowed ? 0.082 : 0.115);
    const stopAt = time + Math.max(0.35, durSec) + (bowed ? 0.35 : 0.18);

    const filt = this.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(bowed ? 620 : 480, time);
    if (!bowed) filt.frequency.exponentialRampToValueAtTime(190, time + Math.min(0.45, durSec));

    const g = this.ctx.createGain();
    const atk = bowed ? 0.14 : 0.014;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(peak, time + atk);
    if (bowed) {
      g.gain.linearRampToValueAtTime(peak * 0.88, Math.max(time + atk + 0.02, time + durSec * 0.78));
    }
    g.gain.exponentialRampToValueAtTime(0.0001, stopAt);

    const osc = this.ctx.createOscillator();
    osc.type = bowed ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const sub = this.ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, time);
    const subG = this.ctx.createGain();
    subG.gain.value = 0.55;

    osc.connect(filt);
    sub.connect(subG).connect(filt);
    filt.connect(g);
    this._panConnect(g, bowed ? -0.10 : 0, dest);

    osc.start(time);
    sub.start(time);
    osc.stop(stopAt + 0.04);
    sub.stop(stopAt + 0.04);
  }

  /**
   * Gentle Acoustic Percussion (soft kick, brushed snare, woody rim-click, whisper shaker).
   */
  _playPerc(kind, time, vel, pan, dest) {
    if (kind === 'kick') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(108, time);
      osc.frequency.exponentialRampToValueAtTime(44, time + 0.095);
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vel * 0.095, time + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.16);
      osc.connect(g);
      this._panConnect(g, 0, dest);
      osc.start(time);
      osc.stop(time + 0.18);
      return;
    }

    if (!this._noiseBuffer) return;
    const n = this.ctx.createBufferSource();
    n.buffer = this._noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    if (kind === 'brush') {
      f.type = 'bandpass';
      f.frequency.value = 2600;
      f.Q.value = 0.9;
      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vel * 0.045, time + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
      n.connect(f).connect(g);
      this._panConnect(g, pan, dest);
      n.start(time, Math.random() * 1.2, 0.13);
    } else if (kind === 'rim') {
      f.type = 'bandpass';
      f.frequency.value = 1380;
      f.Q.value = 4.2;
      g.gain.setValueAtTime(vel * 0.055, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.026);
      n.connect(f).connect(g);
      this._panConnect(g, pan, dest);
      n.start(time, Math.random() * 1.2, 0.032);
    } else {
      // whisper-soft shaker / hat
      f.type = 'highpass';
      f.frequency.value = 5400;
      g.gain.setValueAtTime(vel * 0.022, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.042);
      n.connect(f).connect(g);
      this._panConnect(g, pan, dest);
      n.start(time, Math.random() * 1.2, 0.05);
    }
  }

  // ==================== 16-BAR SCORE SCHEDULER ====================

  _stepDuration(score, stepInBar) {
    const base = 60 / score.bpm / 2; // eighth-note duration
    if (!score.swing) return base;
    return stepInBar % 2 === 0 ? base * (1 + score.swing) : base * (1 - score.swing);
  }

  _scheduleBgmStep(time) {
    if (!this.bgmEnabled || this.bgmVol <= 0.001) return;
    const score = this._score();
    const dest = this.bgmChannelGain || this.bgmVolGain || this.masterOut || this.ctx.destination;
    const subdivs = score.subdivs;
    const totalBars = score.chords.length; // 16 bars
    const bar = Math.floor(this.bgmStep / subdivs) % totalBars;
    const step = this.bgmStep % subdivs;
    const secIdx = Math.floor(bar / 4) % SECTION_ORDER.length;
    const secName = SECTION_ORDER[secIdx];
    const barInSec = bar % 4;
    const chord = score.chords[bar];
    const baseStepSec = 60 / score.bpm / 2;
    const barDur = baseStepSec * subdivs;
    const isInterlude = secName === 'C';
    const isChorus = secName === 'B';
    const hum = () => 0.91 + Math.random() * 0.16;

    // 1. Melody voice (section-aware dynamics & expressive note durations)
    const secMel = score.melody[secName] || [];
    for (let i = 0; i < secMel.length; i++) {
      const ev = secMel[i];
      if (ev[0] === barInSec && ev[1] === step) {
        const midi = ev[2];
        const durSec = ev[3] * baseStepSec;
        const vel = ev[4] * (isChorus ? 1.06 : isInterlude ? 0.85 : 1.0) * hum();
        if (score.style === 'morning_folk') {
          this._playFeltPiano(midi, time, durSec, vel * 1.15, 0.08, dest);
        } else if (score.style === 'canal_waltz') {
          this._playFeltPiano(midi, time, durSec, vel * 1.12, 0.10, dest);
          if (isChorus && ev[3] >= 2) {
            this._playCelesta(midi + 12, time + 0.015, durSec * 0.75, vel * 0.28, 0.30, dest);
          }
        } else if (score.style === 'metro_jazz') {
          this._playMarimba(midi, time, durSec, vel, 0.10, dest);
        } else if (score.style === 'twilight_lofi') {
          this._playRhodes(midi, time, durSec, vel, 0.12, dest, false);
        } else if (score.style === 'midnight_nocturne') {
          this._playFeltPiano(midi, time, durSec, vel * 1.12, 0.08, dest);
          if (isChorus && ev[3] >= 2) {
            this._playCelesta(midi + 12, time + 0.012, durSec * 0.78, vel * 0.34, 0.28, dest);
          } else if (isInterlude) {
            this._playCelesta(midi, time, durSec * 0.9, vel * 0.42, -0.18, dest);
          }
        } else {
          // heritage_chamber
          this._playCelesta(midi, time, durSec, vel * 1.04, 0.14, dest);
          if (!isInterlude) {
            this._playFeltPiano(midi - 12, time, durSec * 0.85, vel * 0.32, -0.14, dest);
          }
        }
      }
    }

    // 2. District-specific accompaniment, bass & subtle percussion groove
    if (score.style === 'morning_folk') {
      // Warm upright bass on beat 1 (and gentle 5th on beat 3 during A2/B)
      if (step === 0) {
        this._playBass(chord.root, time, baseStepSec * 4.5, 0.88 * hum(), false, dest);
      } else if (step === 4 && !isInterlude) {
        this._playBass(chord.root + 7, time, baseStepSec * 3.5, 0.56 * hum(), false, dest);
      }
      // Karplus-Strong fingerpicked acoustic guitar arpeggio (panned left)
      const gPat = isInterlude ? [0, -1, 1, -1, 2, -1, 3, -1] : [0, 2, 1, 3, 2, 4, 1, 2];
      const noteIdx = gPat[step];
      if (noteIdx >= 0) {
        const gMidi = chord.notes[noteIdx % chord.notes.length];
        const gVel = (step % 2 === 0 ? 0.64 : 0.46) * (isInterlude ? 0.82 : 1.0) * hum();
        this._playPluck(gMidi, time, baseStepSec * 2.6, gVel, 'guitar', -0.28, dest);
      }
      // Whisper-soft morning brushed shaker & rim pulse (skip interlude for breathing room)
      if (!isInterlude) {
        if (step === 2 || step === 6) this._playPerc('shaker', time, 0.42 * hum(), 0.24, dest);
        if (isChorus && step === 4) this._playPerc('rim', time, 0.28 * hum(), 0.18, dest);
      }
    } else if (score.style === 'canal_waltz') {
      // Classic 3/4 Waltz: Beat 1 (step 0) bass + low harp, Beat 2 (step 2) & Beat 3 (step 4) harp bloom
      if (step === 0) {
        this._playBass(chord.root, time, baseStepSec * 5.2, 0.86 * hum(), false, dest);
        this._playPluck(chord.notes[0], time, baseStepSec * 3.2, 0.68 * hum(), 'harp', -0.28, dest);
      } else if (step === 1) {
        this._playPluck(chord.notes[1], time, baseStepSec * 2.4, 0.50 * hum(), 'harp', -0.22, dest);
      } else if (step === 2) {
        this._playPluck(chord.notes[2], time, baseStepSec * 2.6, 0.62 * hum(), 'harp', -0.16, dest);
        if (!isInterlude) {
          this._playPluck(chord.notes[4 % chord.notes.length], time + 0.02, baseStepSec * 2.5, 0.44 * hum(), 'harp', 0.24, dest);
        }
      } else if (step === 4) {
        this._playPluck(chord.notes[3 % chord.notes.length], time, baseStepSec * 2.4, 0.54 * hum(), 'harp', -0.20, dest);
      } else if (step === 5 && (isChorus || isInterlude)) {
        this._playPluck(chord.notes[4 % chord.notes.length] + 12, time, baseStepSec * 2.0, 0.30 * hum(), 'harp', 0.32, dest);
      }
    } else if (score.style === 'metro_jazz') {
      // Swung walking upright bass (quarter notes on steps 0, 2, 4, 6)
      if (step % 2 === 0) {
        const wIdx = (step >> 1) % (chord.walk?.length || 1);
        const bMidi = chord.walk ? chord.walk[wIdx] : chord.root;
        this._playBass(bMidi, time, baseStepSec * 1.9, (step === 0 ? 0.86 : 0.68) * hum(), false, dest);
      }
      // Syncopated jazz Rhodes comping stabs on steps 0 and 3 (bossa-swing push!)
      if (step === 0 || (step === 3 && !isInterlude)) {
        const compVel = (step === 0 ? 0.68 : 0.50) * hum();
        const compDur = step === 0 ? baseStepSec * 2.4 : baseStepSec * 3.0;
        chord.notes.forEach((cm, ci) => {
          this._playRhodes(cm, time + ci * 0.012, compDur, compVel, -0.30 + ci * 0.08, dest, true);
        });
      }
      // Urban jazz brush groove
      if (step === 0 || (step === 5 && !isInterlude)) this._playPerc('kick', time, 0.65 * hum(), 0, dest);
      if (step === 2 || step === 6) this._playPerc('rim', time, (step === 6 ? 0.44 : 0.32) * hum(), 0.22, dest);
      if (step === 4 && !isInterlude) this._playPerc('brush', time, 0.48 * hum(), -0.18, dest);
      if (step % 2 === 0 || isChorus) this._playPerc('shaker', time, (step % 2 === 0 ? 0.42 : 0.26) * hum(), 0.26, dest);
    } else if (score.style === 'twilight_lofi') {
      // Deep warm bass on beat 1 (and syncopated lift on step 5)
      if (step === 0) {
        this._playBass(chord.root, time, baseStepSec * 5.0, 0.80 * hum(), false, dest);
      } else if (step === 5 && !isInterlude) {
        this._playBass(chord.root, time, baseStepSec * 2.8, 0.52 * hum(), false, dest);
      }
      // Lush rolled stereo Rhodes chord pad on beat 1 (soft re-voicing on step 5 in chorus)
      if (step === 0) {
        chord.notes.forEach((cm, ci) => {
          const pan = -0.32 + (ci / Math.max(1, chord.notes.length - 1)) * 0.64;
          this._playRhodes(cm, time + ci * 0.028, barDur * 0.96, 0.85 * hum(), pan, dest, true);
        });
      } else if (step === 5 && isChorus) {
        this._playRhodes(chord.notes[chord.notes.length - 1], time, baseStepSec * 2.8, 0.52 * hum(), -0.26, dest, true);
      }
      // Mellow Lo-Fi pocket (soft kick, dusty brush snare on beat 3, whisper hat)
      if (step === 0 || (step === 5 && !isInterlude)) this._playPerc('kick', time, 0.72 * hum(), 0, dest);
      if (step === 4 && !isInterlude) this._playPerc('brush', time, 0.62 * hum(), -0.14, dest);
      if (step % 2 === 0) this._playPerc('shaker', time, (step === 2 || step === 6 ? 0.45 : 0.28) * hum(), 0.22, dest);
    } else if (score.style === 'midnight_nocturne') {
      // Deep nocturnal pulse bass + velvet strings on A2/B + stereo clockwork harp ostinato
      if (step === 0) {
        this._playBass(chord.root, time, baseStepSec * 5.2, 0.84 * hum(), isChorus, dest);
        if (secName === 'A2' || isChorus) {
          this._playStringPad(chord.notes.slice(0, 4), time, barDur * 0.96, (isChorus ? 0.86 : 0.62) * hum(), dest);
        }
      } else if (step === 4 && !isInterlude) {
        this._playBass(chord.root + 12, time, baseStepSec * 3.2, 0.46 * hum(), false, dest);
      }
      // Precision stereo clockwork harp ostinato (alternates L/R for blueprint spaciousness)
      const hPat = isInterlude ? [0, -1, 2, -1, 4, -1, 2, -1] : [0, 2, 3, 1, 4, 2, 3, 1];
      const hIdx = hPat[step];
      if (hIdx >= 0) {
        const hMidi = chord.notes[hIdx % chord.notes.length];
        const hPan = step % 2 === 0 ? -0.30 : 0.26;
        const hVel = (step % 2 === 0 ? 0.56 : 0.42) * (isInterlude ? 0.80 : 1.0) * hum();
        this._playPluck(hMidi, time, baseStepSec * 2.5, hVel, 'harp', hPan, dest);
      }
      // Subtle midnight timepiece percussion (muted in Section C for calm breathing room)
      if (!isInterlude) {
        if (step === 0 || (isChorus && step === 5)) this._playPerc('kick', time, 0.58 * hum(), 0, dest);
        if (step === 2 || step === 6) this._playPerc('rim', time, (step === 6 ? 0.42 : 0.30) * hum(), 0.20, dest);
        if (step === 4) this._playPerc('shaker', time, 0.36 * hum(), -0.20, dest);
      }
    } else {
      // heritage_chamber: Lush Chamber Strings + Bowed Cello + Delicate Harp Halo
      if (step === 0) {
        this._playBass(chord.root, time, barDur * 0.96, 0.82 * hum(), true, dest);
        this._playStringPad(chord.notes.slice(0, 4), time, barDur * 0.98, (isChorus ? 0.95 : 0.78) * hum(), dest);
      }
      // Delicate harp halo arpeggio on beats 1, 2, 3, 4
      if (step % 2 === 0) {
        const hIdx = (step >> 1) % chord.notes.length;
        this._playPluck(chord.notes[hIdx], time, baseStepSec * 3.0, (isInterlude ? 0.34 : 0.46) * hum(), 'harp', -0.26, dest);
      }
      if (isChorus && step === 4) {
        this._playBass(chord.root + 7, time, baseStepSec * 3.8, 0.48 * hum(), true, dest);
      }
    }
  }

  startBgm() {
    if (!this.bgmEnabled || this.bgmTimer) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (this.bgmVolGain) {
      this.bgmVolGain.gain.setTargetAtTime(Math.max(0.0001, this.bgmVol * 2.2), now, 0.06);
    }
    if (!this.bgmChannelGain) {
      this.bgmChannelGain = this._spawnChapterBus(0.0001);
    }
    try {
      this._anchorGain(this.bgmChannelGain.gain, now);
      this.bgmChannelGain.gain.exponentialRampToValueAtTime(1.0, now + 0.25);
    } catch {
      // ignore
    }

    this.nextNoteTime = now + 0.07;
    this.bgmTimer = window.setInterval(() => {
      if (this.pageHidden || !this.bgmEnabled || !this.ctx || this.ctx.state !== 'running') return;
      const score = this._score();
      if (this.nextNoteTime < this.ctx.currentTime - 0.5) {
        this.nextNoteTime = this.ctx.currentTime + 0.05;
      }
      while (this.nextNoteTime < this.ctx.currentTime + 0.22) {
        const stepInBar = this.bgmStep % score.subdivs;
        this._scheduleBgmStep(this.nextNoteTime);
        this.nextNoteTime += this._stepDuration(score, stepInBar);
        this.bgmStep++;
      }
    }, 85);
  }

  stopBgm() {
    if (this.bgmTimer) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    if (this.bgmChannelGain && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        this._anchorGain(this.bgmChannelGain.gain, now);
        this.bgmChannelGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
      } catch {
        // ignore
      }
    }
  }

  // ==================== KEY-LOCKED MUSICAL FOLEY SFX ====================

  _sfxDest() {
    return this.sfxBus || this.masterOut || this.ctx.destination;
  }

  _noiseBurst(duration, filterFreq, q, gainPeak, now) {
    if (gainPeak <= 0.0002) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    if (this._noiseBuffer) {
      src.buffer = this._noiseBuffer;
    } else {
      const len = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      src.buffer = buf;
    }

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    filter.Q.setValueAtTime(q, now);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gainPeak, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    src.connect(filter).connect(g).connect(this._sfxDest());
    const offset = this._noiseBuffer ? Math.random() * Math.max(0, this._noiseBuffer.duration - duration - 0.05) : 0;
    src.start(now, offset, duration + 0.02);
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

  playPileClink() {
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

  playFail(reason = 'pit') {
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
      reason === 'pit'
        ? [420, 260, 150]
        : reason === 'van'
          ? [240, 180]
          : [311.13, 246.94];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = reason === 'van' ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.11);
      g.gain.setValueAtTime(0.075 * this.sfxVol, now + idx * 0.11);
      g.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.11 + 0.22);
      osc.connect(g).connect(this._sfxDest());
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.25);
    });
  }
}
