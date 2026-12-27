/**
 * Cityseam (城市縫合) — Seeded Daily District Generator (v3.1)
 * Deterministically builds a daily urban puzzle from the local calendar date across
 * 7 mechanics families × 8 dihedral symmetry transforms (rotations × flips), verified by
 * the Stitch-First solver to require >= 2 folds and defeat 0-fold cheese!
 */
import { createLevelState, findProgressiveHint, testNoStitch } from './engine.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyDateInfo(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  const dateKey = `${y}-${m}-${d}`;
  // Compute integer day difference via UTC midnights so DST transitions never skip/duplicate a day number.
  const epochUtc = Date.UTC(2026, 11, 28); // 2026-12-28 = Day #1 (v1.0.0 launch)
  const localAsUtc = Date.UTC(y, date.getMonth(), date.getDate());
  const dayNumber = Math.max(1, Math.floor((localAsUtc - epochUtc) / 86400000) + 1);
  const seed = y * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return { dateKey, dayNumber, seed };
}

export function computeDailyStreak(progress, date = new Date()) {
  if (!progress || typeof progress !== 'object') return 0;
  let streak = 0;
  const cursor = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  // If today is not yet cleared, allow counting consecutive days ending yesterday
  const todayKey = getDailyDateInfo(cursor).dateKey;
  if (!progress[`DAILY:${todayKey}`]) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (streak < 3650) {
    const key = `DAILY:${getDailyDateInfo(cursor).dateKey}`;
    if (!progress[key]) break;
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

const ROT_CW_DIR = { N: 'E', E: 'S', S: 'W', W: 'N' };
const FLIP_X_DIR = { N: 'N', S: 'S', E: 'W', W: 'E' };
const ROT_CW_ARR = { '^': '>', '>': 'v', v: '<', '<': '^' };
const FLIP_X_ARR = { '^': '^', v: 'v', '>': '<', '<': '>' };

function transformDef(def, symIdx) {
  const flip = (symIdx & 1) === 1;
  const rots = (symIdx >> 1) & 3;
  let grid = def.grid.map((r) => r.split(''));
  let rivets = (def.rivets || []).map(([x, y]) => [x, y]);
  let staples = (def.staples || []).map((s) => ({ ...s }));
  let entities = (def.entities || []).map((e) => ({ ...e }));

  if (flip) {
    const w = grid[0].length;
    grid = grid.map((row) =>
      row
        .slice()
        .reverse()
        .map((ch) => FLIP_X_ARR[ch] || ch)
    );
    rivets = rivets.map(([x, y]) => [w - 1 - x, y]);
    staples = staples.map((s) => ({ ...s, x: w - 1 - s.x }));
    entities = entities.map((e) => ({ ...e, x: w - 1 - e.x, dir: FLIP_X_DIR[e.dir] || e.dir }));
  }

  // Only apply 90°/270° rotations if board stays compact (<= 7 tall)
  const effectiveRots = rots % 2 === 1 && grid[0].length > 7 ? rots - 1 : rots;
  for (let r = 0; r < effectiveRots; r++) {
    const h = grid.length;
    const w = grid[0].length;
    const next = Array.from({ length: w }, () => Array(h).fill('.'));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const ch = grid[y][x];
        next[x][h - 1 - y] = ROT_CW_ARR[ch] || ch;
      }
    }
    grid = next;
    rivets = rivets.map(([x, y]) => [h - 1 - y, x]);
    staples = staples.map((s) => ({
      axis: s.axis === 'x' ? 'y' : 'x',
      x: h - 1 - s.y,
      y: s.x,
    }));
    entities = entities.map((e) => ({
      ...e,
      x: h - 1 - e.y,
      y: e.x,
      dir: ROT_CW_DIR[e.dir] || e.dir,
    }));
  }

  return {
    ...def,
    grid: grid.map((r) => r.join('')),
    rivets,
    staples,
    entities,
  };
}

function buildCandidate(rng, variant, chapter) {
  const w = 7;
  const h = 5;
  const g = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
  const rivets = [];
  const staples = [];
  const entities = [];
  let spools = 1;
  let goalLocked = false;

  const pickInt = (min, max) => min + Math.floor(rng() * (max - min + 1));

  if (variant === 0) {
    // Winding Chasm + Moving Walkway + Express Van or Steel Pile
    const turnCol = pickInt(4, 5);
    const gap1 = pickInt(1, 2);
    const gapRow = pickInt(2, 3);
    for (let x = 0; x < w; x++) g[0][x] = '#';
    g[1][gap1] = 'O';
    if (rng() > 0.35 && gap1 + 1 < turnCol) g[1][gap1 + 1] = 'O';
    if (rng() > 0.45 && gap1 + 2 < turnCol) g[1][gap1 + 2] = '=';
    g[1][turnCol] = 'v';
    for (let x = 0; x < turnCol; x++) g[2][x] = '#';
    g[gapRow][turnCol] = 'O';
    g[4][turnCol] = '<';
    const goalX = pickInt(0, 1);
    g[4][goalX] = 'X';
    if (rng() > 0.4) g[4][goalX + 1] = '=';
    entities.push({ id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' });
    if (rng() > 0.45) {
      entities.push({ id: 'w1', type: 'wolf', x: goalX + 1, y: 4, dir: 'E' });
      staples.push({ axis: 'x', x: turnCol, y: 1 });
    } else {
      g[4][pickInt(2, 3)] = 'O';
      rivets.push([turnCol, 1]);
    }
  } else if (variant === 1) {
    // Fire + Timber + Canal L-Relay + Pit
    const bCol = pickInt(2, 3);
    const fireSide = rng() > 0.5 ? 0 : 4;
    const waterSide = fireSide === 0 ? 4 : 0;
    g[fireSide][bCol] = 'F';
    g[fireSide][bCol + 1] = 'F';
    g[waterSide][bCol] = '~';
    g[waterSide][bCol + 1] = '~';
    g[2][bCol] = 'B';
    g[2][bCol + 1] = 'B';
    g[2][5] = 'O';
    g[2][6] = 'X';
    rivets.push([bCol, 2]);
    if (rng() > 0.5) staples.push({ axis: 'y', x: 5, y: 2 });
    entities.push({ id: 't', type: 'traveler', x: 0, y: 2, dir: 'E' });
  } else if (variant === 2) {
    // Pushable Cargo Crate onto Sensor Pad + Pit
    const chasmCol = pickInt(2, 3);
    g[0] = ['#', '#', '#', '#', '#', '#', '#'];
    g[4] = ['#', '#', '#', '#', '#', '#', '#'];
    for (let y = 1; y <= 3; y++) g[y][chasmCol] = 'O';
    const swCol = chasmCol + 2;
    g[2][swCol] = 'S';
    g[2][w - 1] = '#';
    g[1][w - 1] = 'X';
    g[2][swCol - 1] = '^';
    goalLocked = true;
    rivets.push([swCol, 2]);
    entities.push({ id: 't', type: 'traveler', x: 0, y: 2, dir: 'E' });
    entities.push({ id: 'b1', type: 'bobbin', x: 1, y: 2, dir: 'E' });
  } else if (variant === 3) {
    // Metro Express + Riveted Divide + Traffic Signal + Pit
    g[0] = ['#', '#', '#', '#', '#', '#', '#'];
    g[4] = ['#', '#', '#', '#', '#', '#', '#'];
    const wallX = pickInt(3, 4);
    for (let y = 1; y <= 3; y++) g[y][wallX] = '#';
    g[1][1] = 'O';
    g[1][wallX - 1] = 'M';
    const exitRow = rng() > 0.5 ? 3 : 2;
    g[exitRow][wallX + 1] = 'M';
    if (wallX + 2 < w - 1) g[exitRow][wallX + 2] = rng() > 0.5 ? 'O' : 't';
    g[exitRow][w - 1] = 'X';
    rivets.push([wallX, 1], [wallX - 1, 1]);
    entities.push({ id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' });
  } else if (variant === 4) {
    // Randomized Twin-Thread Cross-Viaduct + Sensor Sweeper
    spools = 2;
    goalLocked = true;
    const swX = pickInt(0, 1);
    const turnX = pickInt(5, 6);
    g[0] = ['.', '.', '#', '.', '.', '.', '#'];
    g[0][swX] = 'S';
    g[1] = ['.', 'O', 'O', 'O', '.', '.', '#'];
    g[1][turnX] = 'v';
    g[2] = ['#', '#', '#', '#', '#', '#', '#'];
    g[3] = ['#', '#', '#', '#', '#', '#', '#'];
    g[2][turnX] = 'O';
    g[3][turnX] = rng() > 0.4 ? 'O' : 't';
    g[4] = ['#', '#', '#', '#', '#', '#', '#'];
    g[4][turnX] = 'X';
    rivets.push([turnX, 1]);
    entities.push({ id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' });
    entities.push({ id: 'g1', type: 'guard', x: swX === 0 ? 1 : 0, y: 0, dir: swX === 0 ? 'W' : 'E' });
  } else if (variant === 5) {
    // Timed Traffic Signal + Metro Bypass / Express
    g[0] = ['#', '#', '#', '#', '#', '#', '#'];
    g[4] = ['#', '#', '#', '#', '#', '#', '#'];
    const sigCol = pickInt(2, 3);
    g[1] = ['.', '.', '.', '.', 'O', 'O', 'X'];
    g[1][sigCol] = rng() > 0.5 ? 't' : 'T';
    g[2] = ['#', '#', '#', '#', '#', '#', '#'];
    g[3] = ['#', '#', '#', 'M', '#', '#', '#'];
    g[1][1] = 'M';
    rivets.push([1, 1]);
    staples.push({ axis: 'x', x: 3, y: 3 });
    entities.push({ id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' });
  } else {
    // Twin Commuters Sync + Walkway (2 Spools)
    spools = 2;
    g[0] = ['#', '#', '#', '#', '#', '#', '#'];
    g[2] = ['#', '#', '#', '#', '#', '#', '#'];
    g[4] = ['#', '#', '#', '#', '#', '#', '#'];
    g[1] = ['.', 'O', 'O', 'O', '.', 'X', '#'];
    g[3] = ['.', '=', 'O', '.', '.', 'X', '#'];
    if (rng() > 0.5) g[3][3] = 'O';
    rivets.push([4, 1], [5, 3]);
    entities.push({ id: 't1', type: 'traveler', x: 0, y: 1, dir: 'E' });
    entities.push({ id: 't2', type: 'traveler', x: 0, y: 3, dir: 'E' });
  }

  return {
    id: 'DAILY',
    chapter,
    spools,
    goalLocked,
    parSteps: 6,
    parStitches: 2,
    grid: g.map((r) => r.join('')),
    rivets,
    staples,
    entities,
    initialPleats: [],
  };
}

export function generateDailyLevel(date = new Date()) {
  const info = getDailyDateInfo(date);
  const rng = mulberry32(info.seed ^ 0x51a7c9e3);
  const chapter = ((info.dayNumber - 1) % 5) + 1;

  for (let attempt = 0; attempt < 42; attempt++) {
    const variant = (info.dayNumber + attempt) % 7;
    const rawCand = buildCandidate(rng, variant, chapter);
    const symIdx = Math.floor(rng() * 8);
    const cand = transformDef(rawCand, symIdx);
    const cheese = testNoStitch(cand);
    if (cheese.wonWithoutStitch) continue;

    const sol = findProgressiveHint(createLevelState(cand), {
      maxVisited: 28000,
      maxExtraSteps: 16,
      maxExtraStitches: 6,
      maxExtraActions: 24,
      mode: 'min_actions',
    });
    if (sol.solvable && (sol.stitchesUsed ?? 0) >= 2) {
      cand.id = `DAILY-${info.dayNumber}`;
      cand.parActions = Math.max(2, sol.minActionsRemaining || 6);
      cand.parSteps = Math.max(1, sol.minStepsRemaining || 4);
      cand.parStitches = Math.max(2, sol.stitchesUsed || 2);
      cand.dailyDateKey = info.dateKey;
      cand.dailyDayNumber = info.dayNumber;
      return cand;
    }
  }

  // Deterministic verified fallback
  return {
    id: `DAILY-${info.dayNumber}`,
    chapter,
    spools: 1,
    parActions: 7,
    parStitches: 2,
    parSteps: 4,
    goalLocked: false,
    dailyDateKey: info.dateKey,
    dailyDayNumber: info.dayNumber,
    grid: [
      '#######',
      '.=OO.v#',
      '####.O#',
      '####.O#',
      '####.X#',
    ],
    rivets: [[5, 1]],
    staples: [],
    entities: [{ id: 't', type: 'traveler', x: 0, y: 1, dir: 'E' }],
    initialPleats: [],
  };
}
