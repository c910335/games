/**
 * Cityseam (城市縫合) — 36 Handcrafted Urban Diorama Levels across 6 City Districts (v4.0)
 * - Progressive one-mechanic-at-a-time onboarding across Ch.1–Ch.3
 * - Accurate Glide Lane ('=') introduction (1-4) and multi-route optimal shortcut puzzles (2-1, 3-3, 3-4, 4-4, 6-6)
 * - Upgraded boss finales across all districts (1-6..5-6) and redesigned cooperative Twin-Commuter puzzles (4-3, 5-5)
 * - Paradox-free 4-5 Twin Sensors Cross-Viaduct
 * - Brand-new Chapter 6: Midnight Nexus (6-1..6-6) featuring all-hard master puzzles & strict 3-Spool chasms (6-3, 6-6)
 * Every level has mathematically guaranteed Exact Minimum-Actions Par verified by scripts/verify-levels.mjs.
 */

export const CHAPTERS = [
  {
    id: 1,
    key: 'morning',
    accent: '#d99a32',
    fabricBase: '#efe5d1',
    fabricAlt: '#e4d6bb',
    tableColor: '#453629',
    threadColor: '#f5c247',
  },
  {
    id: 2,
    key: 'canal',
    accent: '#3b8ec4',
    fabricBase: '#d3e1ec',
    fabricAlt: '#c1d4e3',
    tableColor: '#23303e',
    threadColor: '#f7c95c',
  },
  {
    id: 3,
    key: 'metro',
    accent: '#c96c3b',
    fabricBase: '#e3d3c3',
    fabricAlt: '#d4bfa9',
    tableColor: '#312620',
    threadColor: '#ffd26a',
  },
  {
    id: 4,
    key: 'twilight',
    accent: '#a25ec7',
    fabricBase: '#dcd3e6',
    fabricAlt: '#cbbcd9',
    tableColor: '#261e33',
    threadColor: '#ffe078',
  },
  {
    id: 5,
    key: 'heritage',
    accent: '#3aa884',
    fabricBase: '#d2e3d8',
    fabricAlt: '#bed6c7',
    tableColor: '#1e2e28',
    threadColor: '#ffe27a',
  },
  {
    id: 6,
    key: 'midnight',
    accent: '#4a7de0',
    fabricBase: '#cbd8ec',
    fabricAlt: '#b7c7e2',
    tableColor: '#141d2e',
    threadColor: '#ffd86b',
  },
];

export const LEVELS = [
  // ================= CHAPTER 1: MORNING OLD TOWN (1 Thread, One Mechanic at a Time) =================
  {
    // 1-1: Vertical Fold + Construction Pit ('O')
    id: '1-1',
    chapter: 1,
    spools: 1,
    parActions: 3,
    parStitches: 1,
    parSteps: 2,
    grid: [
      '.OO..',
      '.OO.X',
      '.OO..',
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 1-2: Horizontal Fold + Turn Arrows ('v', '>')
    id: '1-2',
    chapter: 1,
    spools: 1,
    parActions: 6,
    parStitches: 1,
    parSteps: 5,
    grid: [
      '.v...#',
      'OOOOO#',
      'OOOOO#',
      '.>...X',
    ],
    entities: [
      { id: 't', type: 'commuter', x: 1, y: 0, dir: 'S' },
    ],
  },
  {
    // 1-3: Pure Sweeper + Sensor Pad + Locked Station + Time-Freeze (ZERO piles!)
    id: '1-3',
    chapter: 1,
    spools: 1,
    parActions: 4,
    parStitches: 1,
    parSteps: 3,
    goalLocked: true,
    grid: [
      '#S..##',
      '.#####',
      '>.X###',
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'S' },
      { id: 'g1', type: 'sweeper', x: 3, y: 0, dir: 'W' },
    ],
  },
  {
    // 1-4: Moving Walkway ('=') — Step 1 glides across '==' and clearly stops on '.' right after exiting '='!
    id: '1-4',
    chapter: 1,
    spools: 1,
    parActions: 6,
    parStitches: 2,
    parSteps: 3,
    grid: [
      '#########',
      '.==.OO=v#',
      '#######=#',
      '#######O#',
      '#######X#',
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 1-5: Runaway Express Van (ZERO piles!) — fold the van into stasis to slip safely past
    id: '1-5',
    chapter: 1,
    spools: 1,
    parActions: 11,
    parStitches: 2,
    parSteps: 8,
    grid: [
      '##OO.v#',
      '..OO.v#',
      '####..#',
      'X....<#',
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 'w1', type: 'van', x: 1, y: 3, dir: 'W' },
    ],
  },
  {
    // 1-6: Morning Old Town Boss Finale (8x5, ONLY Ch.1 elements: Pit, Glide, Sweeper+Sensor+Locked X, Van, Arrows)
    id: '1-6',
    chapter: 1,
    spools: 1,
    parActions: 12,
    parStitches: 3,
    parSteps: 7,
    goalLocked: true,
    grid: [
      '#S...###',
      '.=OO..v#',
      '######O#',
      '######.#',
      'X.=...<#',
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 'g1', type: 'sweeper', x: 3, y: 0, dir: 'W' },
      { id: 'w1', type: 'van', x: 1, y: 4, dir: 'E' },
    ],
  },

  // ================= CHAPTER 2: BLUE CANAL QUARTER (Signals, Fire/Water/Timber, Crate+Gate, Piles) =================
  {
    // 2-1: Pure Timed Traffic Signals ('T'/'t') — ZERO piles/girders! Intuitive phase freeze OR clever 7-action shortcut!
    id: '2-1',
    chapter: 2,
    spools: 1,
    parActions: 7,
    parStitches: 1,
    parSteps: 6,
    grid: [
      '#######',
      '.tTt.v#',
      '#XtTT<#',
      '#######',
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 2-2: Canal Hydrant ('~') Quenches 3-wide Street Fire ('F') + Horizontal Bridge
    id: '2-2',
    chapter: 2,
    spools: 1,
    parActions: 9,
    parStitches: 2,
    parSteps: 6,
    grid: [
      '.~~~..#',
      '......#',
      '.FFF.v#',
      'OOOOOO#',
      '####.X#',
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 2, dir: 'E' },
    ],
  },
  {
    // 2-3: Fire Burns Timber Scaffolding ('B') -> Canal Quenches -> Bridge Pit
    id: '2-3',
    chapter: 2,
    spools: 1,
    parActions: 11,
    parStitches: 3,
    parSteps: 6,
    grid: [
      '.FFF...#',
      '.......#',
      '.BBB.OOX',
      '.......#',
      '.~~~...#',
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 2, dir: 'E' },
    ],
  },
  {
    // 2-4: Pushable Cargo Crate ('crate') + Crossing Gate ('G') Intro (8x5)
    id: '2-4',
    chapter: 2,
    spools: 1,
    parActions: 7,
    parStitches: 1,
    parSteps: 6,
    goalLocked: false,
    grid: [
      '########',
      '####>G.X',
      '..OO^S##',
      '########',
      '########',
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 2, dir: 'E' },
      { id: 'b1', type: 'crate', x: 1, y: 2, dir: 'E' },
    ],
  },
  {
    // 2-5: Foundation Steel Piles ('piles') Intro + Twin Traffic Signals (7x5)
    id: '2-5',
    chapter: 2,
    spools: 1,
    parActions: 10,
    parStitches: 2,
    parSteps: 7,
    grid: [
      '#######',
      '.T.t.v#',
      '#####O#',
      '#####T#',
      '#####X#',
    ],
    piles: [[1, 1], [3, 1], [5, 3]],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 2-6: Canal Quarter Boss Finale (8x6): Fire/Timber/Canal + Traffic Signal + Sweeper Gate + Pit + Piles!
    id: '2-6',
    chapter: 2,
    spools: 1,
    parActions: 13,
    parStitches: 4,
    parSteps: 6,
    goalLocked: false,
    grid: [
      '###S....',
      '..F....#',
      '.......#',
      '..B.TGOX',
      '.......#',
      '..~....#',
    ],
    piles: [[2, 3], [4, 3], [5, 3]],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 3, dir: 'E' },
      { id: 'g1', type: 'sweeper', x: 6, y: 0, dir: 'W' },
    ],
  },

  // ================= CHAPTER 3: METRO WORKS (Paired Metro, Rail Girders, Shortcut Mastery) =================
  {
    // 3-1: Underground Metro Express ('M') — Fold Pit to board Metro M and warp under steel wall
    id: '3-1',
    chapter: 3,
    spools: 1,
    parActions: 5,
    parStitches: 2,
    parSteps: 2,
    grid: [
      '#######',
      '.OM#..#',
      '####..#',
      '####MOX',
      '#######',
    ],
    piles: [[3, 1], [2, 1]],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 3-2: Metro Bypass (uses ONLY piles, NO premature girder!) — Fold partner station M to walk straight past!
    id: '3-2',
    chapter: 3,
    spools: 1,
    parActions: 7,
    parStitches: 2,
    parSteps: 4,
    grid: [
      '#######',
      '..M.OOX',
      '#######',
      '###M###',
      '#######',
    ],
    piles: [[2, 1]],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 3-3: Elevated Rail Girders ('x'/'y' axis-locked) Intro + Classic Optimal Shortcut!
    id: '3-3',
    chapter: 3,
    spools: 1,
    parActions: 8,
    parStitches: 2,
    parSteps: 5,
    goalLocked: false,
    grid: [
      '#S.####',
      '..v...#',
      '##..#.#',
      '##G.#.#',
      '##>OOX#',
    ],
    girders: [
      { axis: 'x', x: 1, y: 0 },
      { axis: 'y', x: 2, y: 3 },
      { axis: 'y', x: 4, y: 4 },
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 'g1', type: 'sweeper', x: 2, y: 0, dir: 'W' },
    ],
  },
  {
    // 3-4: Dual-Route Shortcut! Intuitive lower route (14 actions) vs. clever upper wall-fold shortcut (6 actions)!
    id: '3-4',
    chapter: 3,
    spools: 1,
    parActions: 6,
    parStitches: 2,
    parSteps: 3,
    goalLocked: false,
    grid: [
      '#S..####',
      '..v#=.OX',
      '##t####.',
      '##G####.',
      '##>.OO.^',
    ],
    piles: [[7, 1]],
    girders: [
      { axis: 'x', x: 1, y: 0 },
      { axis: 'y', x: 2, y: 2 },
      { axis: 'y', x: 2, y: 3 },
      { axis: 'y', x: 2, y: 4 },
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 'g1', type: 'sweeper', x: 3, y: 0, dir: 'W' },
    ],
  },
  {
    // 3-5: Metro Express + Runaway Van + Steel Piles (8x5)
    id: '3-5',
    chapter: 3,
    spools: 1,
    parActions: 6,
    parStitches: 2,
    parSteps: 3,
    grid: [
      '########',
      '.O.M#..#',
      '####.###',
      '####M.OX',
      '########',
    ],
    piles: [[4, 1], [4, 3]],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 'w1', type: 'van', x: 5, y: 3, dir: 'E' },
    ],
  },
  {
    // 3-6: Metro Works Boss Finale (9x6): Fire/Timber/Water + Sweeper Gate + Metro + Traffic Signal + Pit + Girders!
    id: '3-6',
    chapter: 3,
    spools: 1,
    parActions: 16,
    parStitches: 3,
    parSteps: 11,
    goalLocked: false,
    grid: [
      '#S...####',
      '..F.....#',
      '........#',
      '..B.GM..#',
      '....###.#',
      '..~.#MTOX',
    ],
    piles: [[1, 0], [2, 3], [5, 3], [5, 5], [6, 5]],
    girders: [{ axis: 'x', x: 4, y: 3 }, { axis: 'y', x: 7, y: 5 }],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 3, dir: 'E' },
      { id: 'g1', type: 'sweeper', x: 3, y: 0, dir: 'W' },
    ],
  },

  // ================= CHAPTER 4: TWILIGHT VIADUCT (2 Threads STRICTLY REQUIRED) =================
  {
    // 4-1: 3-Wide Highway Pit + Vertical Pit Winding Turn (8x5) — 2-SPOOL REQ
    id: '4-1',
    chapter: 4,
    spools: 2,
    parActions: 6,
    parStitches: 3,
    parSteps: 2,
    grid: [
      '.OOO.v.#',
      '.OOO.v.#',
      'OOOOOO.#',
      'OOOOOO.#',
      '####.X.#',
    ],
    piles: [[5, 1]],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 4-2: True Orthogonal X+Y 2-Spool Cross-Fold (NO OOO!) — Hold Sweeper frozen on y:0-1 while bridging x:3-5!
    id: '4-2',
    chapter: 4,
    spools: 2,
    parActions: 6,
    parStitches: 2,
    parSteps: 4,
    goalLocked: true,
    grid: [
      '#####S..',
      '.#######',
      '>.GOOX##',
      '########',
    ],
    piles: [[0, 2], [1, 2], [2, 2], [5, 2]],
    girders: [
      { axis: 'x', x: 5, y: 0 },
      { axis: 'x', x: 6, y: 0 },
      { axis: 'x', x: 7, y: 0 },
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'S' },
      { id: 'g1', type: 'sweeper', x: 7, y: 0, dir: 'W' },
    ],
  },
  {
    // 4-3: Redesigned Cooperative Twin Commuters (9x5, STRICT 2-SPOOL): Commuter #1 pushes Crate onto S to open #2's Gate + synchronized arrival!
    id: '4-3',
    chapter: 4,
    spools: 2,
    parActions: 10,
    parStitches: 2,
    parSteps: 7,
    goalLocked: false,
    grid: [
      '#########',
      '..OOO^S##',
      '#####>..X',
      '.=O..G..X',
      '#########',
    ],
    piles: [[6, 1], [5, 3], [8, 2]],
    entities: [
      { id: 't1', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 'b1', type: 'crate', x: 1, y: 1, dir: 'E' },
      { id: 't2', type: 'commuter', x: 0, y: 3, dir: 'E' },
    ],
  },
  {
    // 4-4: Twilight Signal Bypass (9x5, STRICT 2-SPOOL Shortcut Puzzle!):
    // Intuitive: ride Metro M -> M across O & climb ^ (~10 actions) vs. Optimal: fold partner M & glide straight to X (7 actions)!
    id: '4-4',
    chapter: 4,
    spools: 2,
    parActions: 7,
    parStitches: 3,
    parSteps: 3,
    grid: [
      '#########',
      '.OOOtM=X#',
      '#########',
      '####M.O>#',
      '#######^#',
    ],
    piles: [[4, 1], [5, 1], [7, 1]],
    girders: [{ axis: 'x', x: 4, y: 3 }],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 4-5: Redesigned Twin Sensors Cross-Viaduct (8x5, STRICT 2-SPOOL — wall '#' cleanly separates lower sweeper from locked X!)
    id: '4-5',
    chapter: 4,
    spools: 2,
    parActions: 12,
    parStitches: 5,
    parSteps: 4,
    goalLocked: true,
    grid: [
      '#S..####',
      '.OOO.v.#',
      'OOOOOO.#',
      'OOOOOO.#',
      '#S..#>OX',
    ],
    piles: [[4, 1], [5, 1], [7, 4]],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 'g1', type: 'sweeper', x: 2, y: 0, dir: 'W' },
      { id: 'g2', type: 'sweeper', x: 3, y: 4, dir: 'W' },
    ],
  },
  {
    // 4-6: Twilight Grand Interchange Boss Finale (9x6, STRICT 2-SPOOL): Fire/Timber/Canal + Traffic Signal + Sweeper Gate + 3-Wide Pit!
    id: '4-6',
    chapter: 4,
    spools: 2,
    parActions: 14,
    parStitches: 5,
    parSteps: 6,
    goalLocked: false,
    grid: [
      'S..#.....',
      '.FFF....#',
      '........#',
      '.BBTGOOOX',
      '........#',
      '.~~~....#',
    ],
    piles: [[2, 3], [3, 3], [8, 3]],
    girders: [{ axis: 'x', x: 4, y: 3 }],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 3, dir: 'E' },
      { id: 'g1', type: 'sweeper', x: 2, y: 0, dir: 'W' },
    ],
  },

  // ================= CHAPTER 5: HERITAGE RESTORATION (Pre-Folded Legacy Seams) =================
  {
    // 5-1: Unpick Legacy Canal Seam & Bridge Pit (8x4)
    id: '5-1',
    chapter: 5,
    spools: 1,
    parActions: 9,
    parStitches: 2,
    parSteps: 5,
    initialPleats: [{ axis: 'y', start: 0, end: 2 }],
    grid: [
      '.~~~...#',
      '.......#',
      '.FFF.OOX',
      '.......#',
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 2, dir: 'E' },
    ],
  },
  {
    // 5-2: Unseal the Old Metro Line (8x5) — Partner Metro M starts sealed in a legacy seam!
    id: '5-2',
    chapter: 5,
    spools: 1,
    parActions: 6,
    parStitches: 2,
    parSteps: 2,
    initialPleats: [{ axis: 'y', start: 3, end: 4 }],
    grid: [
      '########',
      '.O.M#..#',
      '#####..#',
      '####M.OX',
      '########',
    ],
    piles: [[3, 1], [4, 1]],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 5-3: Borrowed Thread (8x3): MUST cross open Gate while y:0-1 stays folded, THEN snip y:0-1 to bridge OO!
    id: '5-3',
    chapter: 5,
    spools: 1,
    parActions: 7,
    parStitches: 1,
    parSteps: 5,
    goalLocked: false,
    initialPleats: [{ axis: 'y', start: 0, end: 1 }],
    grid: [
      '#S...###',
      '.G..OO.X',
      '########',
    ],
    piles: [[1, 1], [2, 1], [3, 1]],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 'g1', type: 'sweeper', x: 1, y: 0, dir: 'E' },
    ],
  },
  {
    // 5-4: Heritage Cargo Vault (8x5): Pre-sealed Cargo Crate & 3-Wide Pit! (2-SPOOL)
    id: '5-4',
    chapter: 5,
    spools: 2,
    parActions: 9,
    parStitches: 3,
    parSteps: 4,
    goalLocked: true,
    initialPleats: [{ axis: 'x', start: 1, end: 2 }],
    grid: [
      '########',
      '#####>OX',
      '..OOO^S#',
      '########',
      '########',
    ],
    piles: [[7, 1]],
    girders: [{ axis: 'y', x: 6, y: 2 }],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 2, dir: 'E' },
      { id: 'b1', type: 'crate', x: 1, y: 2, dir: 'E' },
    ],
  },
  {
    // 5-5: Redesigned Pre-Folded Twin Commuters (9x5, STRICT 2-SPOOL): Commuter #2 starts SEALED inside y:3-4!
    id: '5-5',
    chapter: 5,
    spools: 2,
    parActions: 11,
    parStitches: 3,
    parSteps: 6,
    goalLocked: false,
    initialPleats: [{ axis: 'y', start: 3, end: 4 }],
    grid: [
      '#########',
      '..OOO^S##',
      '#####>.OX',
      '.=OO.G.OX',
      '#########',
    ],
    piles: [[6, 1], [8, 2]],
    girders: [{ axis: 'x', x: 5, y: 3 }],
    entities: [
      { id: 't1', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 'b1', type: 'crate', x: 1, y: 1, dir: 'E' },
      { id: 't2', type: 'commuter', x: 0, y: 3, dir: 'E' },
    ],
  },
  {
    // 5-6: Heritage Grand Architect Finale (10x6, STRICT 2-SPOOL): Keep legacy y:0-1 sealed on S to pass G -> warp Metro -> SNIP y:0-1 to bridge OOO!
    id: '5-6',
    chapter: 5,
    spools: 2,
    parActions: 14,
    parStitches: 4,
    parSteps: 7,
    goalLocked: false,
    initialPleats: [{ axis: 'y', start: 0, end: 1 }],
    grid: [
      'S..#######',
      '.FFF.....#',
      '.........#',
      '>BBTGM...#',
      '......####',
      '.~~~.MOOOX',
    ],
    piles: [[0, 3], [2, 3], [3, 3], [4, 3], [5, 3], [5, 5], [9, 5]],
    girders: [
      { axis: 'x', x: 0, y: 0 },
      { axis: 'x', x: 1, y: 0 },
      { axis: 'x', x: 2, y: 0 },
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 3, dir: 'E' },
      { id: 'g1', type: 'sweeper', x: 0, y: 0, dir: 'E' },
    ],
  },

  // ================= CHAPTER 6: MIDNIGHT NEXUS (All-Hard Master District, 2–3 Threads STRICT) =================
  {
    // 6-1: Twin Commuters + Crate->Sensor->Gate + Metro + Traffic Signal + Glide + 2-Spool Cross-Coordination (10x6, STRICT 2-SPOOL)
    id: '6-1',
    chapter: 6,
    spools: 2,
    parActions: 13,
    parStitches: 4,
    parSteps: 7,
    goalLocked: false,
    grid: [
      '####>M#OOX',
      '..OO^S####',
      '##########',
      '####>M###.',
      '.=OOtG.OOX',
      '##########',
    ],
    piles: [[5, 0], [5, 1], [5, 3], [9, 0], [9, 4]],
    girders: [{ axis: 'y', x: 4, y: 4 }, { axis: 'y', x: 5, y: 4 }],
    entities: [
      { id: 't1', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 'b1', type: 'crate', x: 1, y: 1, dir: 'E' },
      { id: 't2', type: 'commuter', x: 0, y: 4, dir: 'E' },
    ],
  },
  {
    // 6-2: Metro Bypass + Signal Freeze + Fire/Timber/Water + 3-Wide Pit (10x6, STRICT 2-SPOOL)
    id: '6-2',
    chapter: 6,
    spools: 2,
    parActions: 15,
    parStitches: 6,
    parSteps: 5,
    grid: [
      '##.FFF....',
      '##........',
      '.M.BBTOOOX',
      '##........',
      '##.~~~....',
      '####M#####',
    ],
    piles: [[1, 2], [4, 2], [5, 2], [9, 2]],
    girders: [{ axis: 'x', x: 4, y: 5 }],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 2, dir: 'E' },
    ],
  },
  {
    // 6-3: First 3-Spool Campaign Master Level! 5-Wide Chasm (OOOOO) + Sweeper Freeze + Red Signal + Locked X (10x5, STRICT 3-SPOOL)
    id: '6-3',
    chapter: 6,
    spools: 3,
    parActions: 12,
    parStitches: 5,
    parSteps: 5,
    goalLocked: true,
    grid: [
      '######S..#',
      '.OOOOO.v.#',
      '#######..#',
      '#######t.#',
      '######X<.#',
    ],
    piles: [[6, 1], [7, 1], [7, 3], [6, 4]],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 'g1', type: 'sweeper', x: 7, y: 0, dir: 'E' },
    ],
  },
  {
    // 6-4: Midnight Twin Express (10x5, STRICT 2-SPOOL): Twin Commuters + Van + Sweeper Dual-Gate + Signal + 3-Wide Pit!
    id: '6-4',
    chapter: 6,
    spools: 2,
    parActions: 12,
    parStitches: 4,
    parSteps: 6,
    goalLocked: false,
    grid: [
      '#S..######',
      '.OOOt.G..X',
      '##########',
      '.=OO..G..X',
      '##########',
    ],
    piles: [[4, 1], [9, 1], [9, 3]],
    girders: [{ axis: 'x', x: 6, y: 1 }, { axis: 'x', x: 6, y: 3 }],
    entities: [
      { id: 't1', type: 'commuter', x: 0, y: 1, dir: 'E' },
      { id: 't2', type: 'commuter', x: 0, y: 3, dir: 'E' },
      { id: 'g1', type: 'sweeper', x: 2, y: 0, dir: 'W' },
      { id: 'w1', type: 'van', x: 5, y: 3, dir: 'E' },
    ],
  },
  {
    // 6-5: Dual Pre-Folded Legacy Seams (y:0-1 & y:5-6) + Crate->Sensor->Gate + Fire/Timber/Water + 3-Wide Pit (10x6, STRICT 2-SPOOL)
    id: '6-5',
    chapter: 6,
    spools: 2,
    parActions: 16,
    parStitches: 5,
    parSteps: 6,
    goalLocked: false,
    initialPleats: [
      { axis: 'y', start: 0, end: 1 },
      { axis: 'y', start: 5, end: 6 },
    ],
    grid: [
      '....FF....',
      '..........',
      '###>BGOOOX',
      '..O^S#####',
      '..........',
      '....~~....',
    ],
    piles: [[4, 2], [9, 2]],
    girders: [
      { axis: 'x', x: 5, y: 2 },
      { axis: 'x', x: 4, y: 3 },
    ],
    entities: [
      { id: 't', type: 'commuter', x: 0, y: 3, dir: 'E' },
      { id: 'b1', type: 'crate', x: 1, y: 3, dir: 'E' },
    ],
  },
  {
    // 6-6: Midnight Nexus Grand Finale (10x7, STRICT 3-SPOOL): Twin Commuters + Legacy Seam Release & Sweeper Re-Sync + Fire/Timber/Water + Signal + Gate + 5-Wide Chasm!
    id: '6-6',
    chapter: 6,
    spools: 3,
    parActions: 13,
    parStitches: 5,
    parSteps: 5,
    goalLocked: true,
    initialPleats: [{ axis: 'y', start: 0, end: 1 }],
    grid: [
      'S..#######',
      '..FF.....#',
      '.........#',
      '..BtGOOOX#',
      '.........#',
      '..~~.....#',
      '...OOOOOX#',
    ],
    piles: [[2, 3], [8, 3], [8, 6]],
    girders: [
      { axis: 'x', x: 0, y: 0 },
      { axis: 'x', x: 1, y: 0 },
      { axis: 'x', x: 2, y: 0 },
      { axis: 'y', x: 3, y: 3 },
      { axis: 'y', x: 4, y: 3 },
    ],
    entities: [
      { id: 't1', type: 'commuter', x: 0, y: 3, dir: 'E' },
      { id: 't2', type: 'commuter', x: 2, y: 6, dir: 'W' },
      { id: 'g1', type: 'sweeper', x: 0, y: 0, dir: 'E' },
    ],
  },
];
