/**
 * Cityseam (城市縫合) — 30 Handcrafted Urban Diorama Levels across 5 City Districts (v3.0)
 * Features Timed Traffic Signals ('T' Green / 't' Red — freeze in a fold to sync green waves!),
 * Paired Metro Stations ('M' — express warp across districts, or fold partner station to bypass!),
 * Moving Walkways ('='), Pushable Cargo Crates ('bobbin'), Elevated Rail Girders ('staples'),
 * Foundation Steel Piles ('rivets'), Twin Commuters, Street Sweeper Bots, Runaway Delivery Vans,
 * strict 2-Thread Ch.4/5 cross-folds, and Ch.5 pre-folded legacy seams.
 * Every level has calibrated Dual-Par (parStitches + parSteps) verified by scripts/verify-levels.mjs.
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
];

export const LEVELS = [
  // ================= CHAPTER 1: MORNING OLD TOWN (1 Thread, 5x3 -> 7x5) =================
  {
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
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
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
      { id: 't', type: 'traveler', x: 1, y: 0, dir: 'S' },
    ],
  },
  {
    // 1-3: Pure Time-Freeze Sweeper on Sensor Pad (disjoint parity forces freezing y:0-1!)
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
    rivets: [[0, 2], [1, 2], [2, 2]],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'S' },
      { id: 'g1', type: 'guard', x: 3, y: 0, dir: 'W' },
    ],
  },
  {
    // 1-4: Runaway Express Van + Broken Bridge (forces folding van into stasis to slip past!)
    id: '1-4',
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
    rivets: [[0, 3], [5, 3]],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
      { id: 'w1', type: 'wolf', x: 1, y: 3, dir: 'W' },
    ],
  },
  {
    // 1-5: Moving Walkway Glide + Corner Turn + Pit (7x5)
    id: '1-5',
    chapter: 1,
    spools: 1,
    parActions: 5,
    parStitches: 2,
    parSteps: 2,
    grid: [
      '#######',
      '.==O=v#',
      '#####O#',
      '#####O#',
      '#####X#',
    ],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 1-6: Morning Old Town Finale (7x5): Pit + Sensor Crossing Gate + Walkway + Van
    id: '1-6',
    chapter: 1,
    spools: 1,
    parActions: 9,
    parStitches: 2,
    parSteps: 6,
    goalLocked: false,
    grid: [
      '#S...##',
      '.=OO.v#',
      '#####G#',
      '#####.#',
      '.X=..<#',
    ],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
      { id: 'g1', type: 'guard', x: 2, y: 0, dir: 'W' },
      { id: 'w1', type: 'wolf', x: 0, y: 4, dir: 'E' },
    ],
  },

  // ================= CHAPTER 2: BLUE CANAL QUARTER (Traffic Signals + Fire/Water + Crates, 7x5 -> 8x6) =================
  {
    // 2-1: Pure Traffic Signal Time-Freeze — Fold row 2 (y:2-3) to freeze 't' for 1 beat, then snip and ride Green Wave!
    id: '2-1',
    chapter: 2,
    spools: 1,
    parActions: 10,
    parStitches: 1,
    parSteps: 8,
    grid: [
      '####.##',
      '.T..v##',
      '##XT<.#',
      '#######',
    ],
    rivets: [[0, 1], [1, 1], [2, 1], [3, 1], [4, 0], [4, 1]],
    staples: [
      { axis: 'x', x: 2, y: 2 },
      { axis: 'x', x: 3, y: 2 },
      { axis: 'x', x: 4, y: 2 },
      { axis: 'x', x: 5, y: 2 },
    ],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 2-2: Canal Hydrant Quenches 3-wide Street Fire + Horizontal Bridge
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
      { id: 't', type: 'traveler', x: 0, y: 2, dir: 'E' },
    ],
  },
  {
    // 2-3: Fire Burns Timber Scaffolding -> Canal Quenches -> Bridge Pit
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
      { id: 't', type: 'traveler', x: 0, y: 2, dir: 'E' },
    ],
  },
  {
    // 2-4: Twin Out-of-Sync Traffic Signals + Pit (7x5)
    id: '2-4',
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
    staples: [
      { axis: 'x', x: 1, y: 1 },
      { axis: 'x', x: 3, y: 1 },
      { axis: 'y', x: 5, y: 3 },
    ],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 2-5: Pushable Cargo Crate across Pit onto Sensor Pad (8x5)
    id: '2-5',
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
      { id: 't', type: 'traveler', x: 0, y: 2, dir: 'E' },
      { id: 'b1', type: 'bobbin', x: 1, y: 2, dir: 'E' },
    ],
  },
  {
    // 2-6: Canal Quarter Finale (8x6): Vertical Fire/Timber/Canal + Crossing Gate + Traffic Signal!
    id: '2-6',
    chapter: 2,
    spools: 1,
    parActions: 10,
    parStitches: 3,
    parSteps: 5,
    goalLocked: false,
    grid: [
      '#S..####',
      '...v...#',
      '.......#',
      'F..B...#',
      '...>.GOX',
      '...~...#',
    ],
    rivets: [[3, 3]],
    entities: [
      { id: 't', type: 'traveler', x: 3, y: 1, dir: 'S' },
      { id: 'g1', type: 'guard', x: 2, y: 0, dir: 'W' },
    ],
  },

  // ================= CHAPTER 3: METRO WORKS (Paired Metro Stations + Piles + Rail Girders, 7x5 -> 8x6) =================
  {
    // 3-1: Underground Metro Express — Fold the Pit to board Metro M and warp under the riveted steel wall!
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
    rivets: [[3, 1], [2, 1]],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 3-2: Metro Bypass — Fold the PARTNER station row into a seam to shut down the line and walk straight past!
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
    rivets: [[2, 1]],
    staples: [{ axis: 'x', x: 3, y: 3 }],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 3-3: Elevated Rail Girders ('x'/'y' axis-locked) + Sweeper Crossing Gate (7x5)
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
    staples: [
      { axis: 'x', x: 1, y: 0 },
      { axis: 'y', x: 2, y: 3 },
      { axis: 'y', x: 4, y: 4 },
    ],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
      { id: 'g1', type: 'guard', x: 2, y: 0, dir: 'W' },
    ],
  },
  {
    // 3-4: Cargo Crate Across Girded Pit + Moving Walkway (8x5)
    id: '3-4',
    chapter: 3,
    spools: 1,
    parActions: 7,
    parStitches: 2,
    parSteps: 4,
    goalLocked: true,
    grid: [
      '########',
      '####>=OX',
      '..OO^S##',
      '########',
      '########',
    ],
    rivets: [[5, 2]],
    staples: [{ axis: 'y', x: 4, y: 1 }],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 2, dir: 'E' },
      { id: 'b1', type: 'bobbin', x: 1, y: 2, dir: 'E' },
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
    rivets: [[4, 1], [4, 3]],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
      { id: 'w1', type: 'wolf', x: 5, y: 3, dir: 'E' },
    ],
  },
  {
    // 3-6: Metro Works Finale (8x6): Piles + Rail Girder + Sweeper Gate + Fire/Timber/Canal!
    id: '3-6',
    chapter: 3,
    spools: 1,
    parActions: 11,
    parStitches: 4,
    parSteps: 4,
    goalLocked: false,
    grid: [
      '#S..####',
      '..F....#',
      '.......#',
      '..B.GOOX',
      '.......#',
      '..~....#',
    ],
    rivets: [[1, 0], [2, 3], [4, 3]],
    staples: [{ axis: 'y', x: 5, y: 3 }],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 3, dir: 'E' },
      { id: 'g1', type: 'guard', x: 2, y: 0, dir: 'W' },
    ],
  },

  // ================= CHAPTER 4: TWILIGHT VIADUCT (2 Threads STRICTLY REQUIRED, 8x5 -> 9x6) =================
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
    rivets: [[5, 1]],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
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
    rivets: [[0, 2], [1, 2], [2, 2], [5, 2]],
    staples: [
      { axis: 'x', x: 5, y: 0 },
      { axis: 'x', x: 6, y: 0 },
      { axis: 'x', x: 7, y: 0 },
    ],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'S' },
      { id: 'g1', type: 'guard', x: 7, y: 0, dir: 'W' },
    ],
  },
  {
    // 4-3: Twin Commuters Sync! (8x5) — 2 Commuters must arrive at 2 Stations simultaneously (2-SPOOL REQ)
    id: '4-3',
    chapter: 4,
    spools: 2,
    parActions: 4,
    parStitches: 2,
    parSteps: 2,
    grid: [
      '########',
      '.OOO..X#',
      '########',
      '.=.O..X#',
      '########',
    ],
    rivets: [[5, 1], [6, 3]],
    entities: [
      { id: 't1', type: 'traveler', x: 0, y: 1, dir: 'E' },
      { id: 't2', type: 'traveler', x: 0, y: 3, dir: 'E' },
    ],
  },
  {
    // 4-4: NEW! Twilight Signal Express (8x5) — 2-SPOOL REQ: 3-Wide Pit + Riveted Red Traffic Signal + Metro!
    id: '4-4',
    chapter: 4,
    spools: 2,
    parActions: 8,
    parStitches: 3,
    parSteps: 4,
    grid: [
      '########',
      '.OOOtM##',
      '########',
      '####M.OX',
      '########',
    ],
    rivets: [[4, 1], [5, 1], [4, 3]],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
    ],
  },
  {
    // 4-5: Twin Sensors Cross-Viaduct (8x5) — 2-SPOOL REQ
    id: '4-5',
    chapter: 4,
    spools: 2,
    parActions: 10,
    parStitches: 4,
    parSteps: 4,
    goalLocked: true,
    grid: [
      '#S..####',
      '.OOO.v.#',
      'OOOOOO.#',
      'OOOOOO.#',
      '#..S.>OX',
    ],
    rivets: [[4, 1], [5, 1], [7, 4]],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
      { id: 'g1', type: 'guard', x: 2, y: 0, dir: 'W' },
      { id: 'g2', type: 'guard', x: 1, y: 4, dir: 'E' },
    ],
  },
  {
    // 4-6: Twilight Grand Interchange (9x6): 2-SPOOL REQ, Sweeper Gate + 3-Wide Pit + Piles + Fire/Timber/Canal!
    id: '4-6',
    chapter: 4,
    spools: 2,
    parActions: 11,
    parStitches: 4,
    parSteps: 5,
    goalLocked: false,
    grid: [
      'S.#......',
      '.FFF....#',
      '........#',
      '.BBBGOOOX',
      '........#',
      '.~~~....#',
    ],
    rivets: [[2, 3], [8, 3]],
    staples: [{ axis: 'y', x: 4, y: 3 }],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 3, dir: 'E' },
      { id: 'g1', type: 'guard', x: 1, y: 0, dir: 'W' },
    ],
  },

  // ================= CHAPTER 5: HERITAGE RESTORATION (Pre-Folded Legacy Seams, 8x4 -> 9x6) =================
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
      { id: 't', type: 'traveler', x: 0, y: 2, dir: 'E' },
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
    rivets: [[3, 1], [4, 1]],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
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
    rivets: [[1, 1], [2, 1], [3, 1]],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' },
      { id: 'g1', type: 'guard', x: 1, y: 0, dir: 'E' },
    ],
  },
  {
    // 5-4: Heritage Cargo Vault (8x5): Pre-sealed Cargo Crate & 3-Wide Pit! (2-SPOOL REQ)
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
    rivets: [[7, 1]],
    staples: [{ axis: 'y', x: 6, y: 2 }],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 2, dir: 'E' },
      { id: 'b1', type: 'bobbin', x: 1, y: 2, dir: 'E' },
    ],
  },
  {
    // 5-5: Heritage Twin Commuters (8x5): Commuter #2 starts SEALED inside a legacy fold! (2-SPOOL REQ)
    id: '5-5',
    chapter: 5,
    spools: 2,
    parActions: 5,
    parStitches: 2,
    parSteps: 2,
    goalLocked: false,
    initialPleats: [{ axis: 'y', start: 3, end: 4 }],
    grid: [
      '########',
      '.OOO..X#',
      '########',
      '.=OO..X#',
      '########',
    ],
    rivets: [[5, 1]],
    staples: [{ axis: 'x', x: 5, y: 3 }],
    entities: [
      { id: 't1', type: 'traveler', x: 0, y: 1, dir: 'E' },
      { id: 't2', type: 'traveler', x: 0, y: 3, dir: 'E' },
    ],
  },
  {
    // 5-6: Grand Architect Finale (9x6, 2-SPOOL REQ): MUST KEEP pre-folded y:0-1 sealed on S while Thread #2
    // handles Fire -> Timber -> Canal -> Traffic Signal -> Crossing Gate -> 2-Wide Pit -> Locked Station!
    id: '5-6',
    chapter: 5,
    spools: 2,
    parActions: 11,
    parStitches: 3,
    parSteps: 6,
    goalLocked: true,
    initialPleats: [{ axis: 'y', start: 0, end: 1 }],
    grid: [
      'S..######',
      '.FFF....#',
      '........#',
      '>BBTGOOX#',
      '........#',
      '.~~~....#',
    ],
    rivets: [[0, 3], [2, 3], [3, 3], [4, 3], [7, 3]],
    staples: [
      { axis: 'x', x: 0, y: 0 },
      { axis: 'x', x: 1, y: 0 },
      { axis: 'x', x: 2, y: 0 },
    ],
    entities: [
      { id: 't', type: 'traveler', x: 0, y: 3, dir: 'E' },
      { id: 'g1', type: 'guard', x: 0, y: 0, dir: 'E' },
    ],
  },
];
