/**
 * Mechanized verification of Theorem 5 (Monotone 3-SAT / Planar Monotone 3-SAT -> S=1 Water/Fire/Timber Cityseam):
 * 1. Exhaustive BFS of Figure 5(b) local gadget directly against cityseam/src/engine.js.
 * 2. Step-for-step cross-check of the arbitrary-W x H Water/Fire/Timber reference simulator
 *    against real engine.js on BOTH Figure 5(b) (scripted + 750-action fuzz) AND a full
 *    compiled 30x21 3-SAT board (1,000-action fuzz directly on real engine.js, W = 30 <= 32).
 * 3. Full Constructive Monotone 3-SAT -> Cityseam Compiler (implementing Section 4 Theorem 5's
 *    normative coordinate layout; does not depend on planarity), with:
 *    - Static 4-connected timber component audit & dynamic (B/F, B/F)/(B/F, ~) neighbor-pair safety audit,
 *    - End-to-end exhaustive full-state adversarial BFS on 1-literal and multi-literal SAT/UNSAT boards
 *      (up to 1.42M states) plus completeness witnesses on larger nested/unsorted 3-literal formulas.
 */
import assert from 'node:assert/strict';
import {
  createLevelState,
  applyStep,
  applyStitch,
  applySnip,
  validatePleat,
} from '../../src/engine.js';

const ARROW_TO_DIR = { '>': 'E', '<': 'W', '^': 'N', 'v': 'S' };
const OPP_DIR = { E: 'W', W: 'E', N: 'S', S: 'N' };
const DIR_VEC = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] };

// ---------- 1. Real engine.js exhaustive BFS on Figure 5(b) ----------
function verifyFig5bEngineJs() {
  const grid = [
    '############',
    '#.v.........',
    '##>.v#######',
    '###~BBB#####',
    '####>.B....X',
    '######BB####',
    '#######B.F.~',
    '############',
    '#######~.F.B',
  ];
  const foldable = new Set([2, 6, 8, 10]);
  const piles = [];
  for (let y = 0; y < grid.length; y++) piles.push([0, y]);
  for (let x = 0; x < 12; x++) if (!foldable.has(x)) piles.push([x, 0]);
  const s0 = createLevelState({ grid, piles, spools: 1, entities: [{ type: 'commuter', x: 1, y: 1, dir: 'E' }] });

  const legal = [];
  for (const ax of ['x', 'y']) {
    const lim = ax === 'x' ? 12 : 9;
    for (let a = 0; a < lim; a++) {
      for (const w of [1, 2]) if (validatePleat(s0, ax, a, a + w).ok) legal.push(`${ax}[${a},${a + w})`);
    }
  }
  assert.deepEqual(legal, ['x[2,3)', 'x[6,7)', 'x[8,9)', 'x[10,11)']);

  const tilesKey = (s) => s.tiles.map((r) => r.map((c) => c.type[0] + c.type[1]).join('')).join('/');
  const key = (s) => {
    const c = s.entities[0];
    return `${c.x},${c.y},${c.dir}|${s.pleats.map((p) => p.start).join(';')}|${tilesKey(s)}|${s.status}`;
  };
  const seen = new Set([key(s0)]);
  let q = [s0];
  let wins = 0, winWithoutBT = 0, bothBurned = 0;
  while (q.length) {
    const nq = [];
    for (const s of q) {
      const BT = s.tiles[6][7].type !== 'timber';
      const BF = s.tiles[8][11].type !== 'timber';
      if (BT && BF) bothBurned++;
      if (s.status === 'won') {
        wins++;
        if (!BT) winWithoutBT++;
        assert.equal(s.tiles[3][4].type, 'road');
        continue;
      }
      if (s.status === 'lost') continue;
      const succ = [applyStep(s)];
      for (const p of s.pleats) succ.push(applySnip(s, p.id).state);
      for (const a of foldable) {
        const r = applyStitch(s, 'x', a, a + 1);
        if (r.ok) succ.push(r.state);
      }
      for (const t of succ) {
        const k = key(t);
        if (!seen.has(k)) { seen.add(k); nq.push(t); }
      }
    }
    q = nq;
  }
  assert.equal(seen.size, 2083);
  assert.equal(wins, 9);
  assert.equal(winWithoutBT, 0);
  assert.equal(bothBurned, 0);
  console.log('[PASS] Theorem 5 Figure 5(b) (real engine.js): 2083 states, 9 wins (100% BT burned & gate quenched), 0 dual-burn');
}

// ---------- 2. Arbitrary-W x H Water/Fire/Timber Reference Simulator (S = 1, all rows locked) ----------
class ElementalSim {
  constructor(grid, foldableCols) {
    this.H = grid.length;
    this.W = grid[0].length;
    this.initGrid = grid.map((r) => [...r]);
    this.foldable = [...foldableCols].sort((a, b) => a - b);
  }

  activeCols(foldCol) {
    const cols = [];
    for (let x = 0; x < this.W; x++) if (x !== foldCol) cols.push(x);
    return cols;
  }

  quench(grid, foldCol) {
    const activeX = this.activeCols(foldCol);
    const toQuench = [];
    for (let y = 0; y < this.H; y++) {
      for (let ix = 0; ix < activeX.length; ix++) {
        const x = activeX[ix];
        if (grid[y][x] !== 'F') continue;
        const nbs = [];
        if (y > 0) nbs.push(grid[y - 1][x]);
        if (y + 1 < this.H) nbs.push(grid[y + 1][x]);
        if (ix > 0) nbs.push(grid[y][activeX[ix - 1]]);
        if (ix + 1 < activeX.length) nbs.push(grid[y][activeX[ix + 1]]);
        if (nbs.includes('~')) toQuench.push([x, y]);
      }
    }
    if (!toQuench.length) return grid;
    const ng = grid.map((r) => [...r]);
    for (const [x, y] of toQuench) ng[y][x] = '.';
    return ng;
  }

  stitch(state, col) {
    if (state.fold !== -1 || state.status !== 'playing') return null;
    const ng = this.quench(state.grid, col);
    return { ...state, fold: col, grid: ng };
  }

  snip(state) {
    if (state.fold === -1 || state.status !== 'playing') return null;
    const ng = this.quench(state.grid, -1);
    const won = ng[state.y][state.x] === 'X';
    return { ...state, fold: -1, grid: ng, status: won ? 'won' : 'playing' };
  }

  step(state) {
    if (state.status !== 'playing') return state;
    const activeX = this.activeCols(state.fold);
    const xPos = new Int32Array(this.W).fill(-1);
    for (let i = 0; i < activeX.length; i++) xPos[activeX[i]] = i;

    const nextActive = (x, y, dir) => {
      const ix = xPos[x];
      if (ix === -1) return null;
      const [dx, dy] = DIR_VEC[dir];
      const nx = ix + dx, ny = y + dy;
      if (nx < 0 || nx >= activeX.length || ny < 0 || ny >= this.H) return null;
      return { x: activeX[nx], y: ny };
    };

    let nx = state.x, ny = state.y, nd = state.dir;
    if (xPos[state.x] !== -1) {
      const blocking = (ch) => ch === '#' || ch === 'B';
      let cand = nextActive(state.x, state.y, state.dir);
      if (!cand || blocking(state.grid[cand.y][cand.x])) {
        nd = OPP_DIR[state.dir];
        const back = nextActive(state.x, state.y, nd);
        cand = back && !blocking(state.grid[back.y][back.x]) ? back : { x: state.x, y: state.y };
      }
      nx = cand.x; ny = cand.y;
      const landed = state.grid[ny][nx];
      if (ARROW_TO_DIR[landed]) nd = ARROW_TO_DIR[landed];
      if (landed === '~' || landed === 'F') {
        return { x: nx, y: ny, dir: nd, fold: state.fold, grid: state.grid, status: 'lost' };
      }
    }

    // Ignite active B adjacent to active F, then immediately quench active F adjacent to active ~
    let ng = state.grid;
    const toIgnite = [];
    for (let y = 0; y < this.H; y++) {
      for (let ix = 0; ix < activeX.length; ix++) {
        const x = activeX[ix];
        if (ng[y][x] !== 'B') continue;
        const nbs = [];
        if (y > 0) nbs.push(ng[y - 1][x]);
        if (y + 1 < this.H) nbs.push(ng[y + 1][x]);
        if (ix > 0) nbs.push(ng[y][activeX[ix - 1]]);
        if (ix + 1 < activeX.length) nbs.push(ng[y][activeX[ix + 1]]);
        if (nbs.includes('F')) toIgnite.push([x, y]);
      }
    }
    if (toIgnite.length) {
      ng = ng.map((r) => [...r]);
      for (const [x, y] of toIgnite) ng[y][x] = 'F';
    }
    ng = this.quench(ng, state.fold);
    const won = xPos[nx] !== -1 && ng[ny][nx] === 'X';
    return { x: nx, y: ny, dir: nd, fold: state.fold, grid: ng, status: won ? 'won' : 'playing' };
  }
}

function crossCheckElementalSim() {
  const grid = [
    '############',
    '#.v.........',
    '##>.v#######',
    '###~BBB#####',
    '####>.B....X',
    '######BB####',
    '#######B.F.~',
    '############',
    '#######~.F.B',
  ];
  const foldable = [2, 6, 8, 10];
  const piles = [];
  for (let y = 0; y < 9; y++) piles.push([0, y]);
  for (let x = 0; x < 12; x++) if (!foldable.includes(x)) piles.push([x, 0]);
  let eng = createLevelState({ grid, piles, spools: 1, entities: [{ type: 'commuter', x: 1, y: 1, dir: 'E' }] });
  const sim = new ElementalSim(grid, foldable);
  let ref = { x: 1, y: 1, dir: 'E', fold: -1, grid: sim.initGrid, status: 'playing' };
  const tileChar = (t) => ({ wall: '#', road: '.', water: '~', fire: 'F', timber: 'B', goal: 'X', arrow_E: '>', arrow_W: '<', arrow_N: '^', arrow_S: 'v' }[t]);

  // Sequence exercising stitch-time quench, step-time ignite, auto-quench gate, fuse crossing, and win!
  const ops = [
    ['stitch', 8], ['step'], ['snip'], ['step'], ['step'], ['step'], ['step'], ['step'],
    ['step'], ['step'], ['step'], ['step'], ['stitch', 6], ['step'], ['snip'],
    ['step'], ['step'], ['step'], ['step'], ['step'],
  ];
  for (const op of ops) {
    if (op[0] === 'stitch') {
      eng = applyStitch(eng, 'x', op[1], op[1] + 1).state;
      ref = sim.stitch(ref, op[1]);
    } else if (op[0] === 'snip') {
      eng = applySnip(eng, eng.pleats[0].id).state;
      ref = sim.snip(ref);
    } else {
      eng = applyStep(eng);
      ref = sim.step(ref);
    }
    const ec = eng.entities[0];
    assert.deepEqual([ref.x, ref.y, ref.dir, ref.status], [ec.x, ec.y, ec.dir, eng.status]);
    for (let y = 0; y < 9; y++) {
      for (let x = 0; x < 12; x++) {
        assert.equal(ref.grid[y][x], tileChar(eng.tiles[y][x].type));
      }
    }
  }
  console.log('[PASS] ElementalSim 100% step-for-step identical to real engine.js across stitch-quench/ignite/gate/win trace');

  // Randomized multi-trace fuzz cross-check: 50 deterministic seeded trajectories x 15 actions = 750 steps
  let seed = 0x5a7f1337;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0x100000000; };
  let totalFuzzSteps = 0;
  for (let trial = 0; trial < 50; trial++) {
    let eState = createLevelState({ grid, piles, spools: 1, entities: [{ type: 'commuter', x: 1, y: 1, dir: 'E' }] });
    let rState = { x: 1, y: 1, dir: 'E', fold: -1, grid: sim.initGrid, status: 'playing' };
    for (let step = 0; step < 15 && eState.status === 'playing'; step++) {
      const r = rnd();
      if (rState.fold !== -1 && r < 0.35) {
        eState = applySnip(eState, eState.pleats[0].id).state;
        rState = sim.snip(rState);
      } else if (rState.fold === -1 && r < 0.35) {
        const col = foldable[Math.floor(rnd() * foldable.length)];
        eState = applyStitch(eState, 'x', col, col + 1).state;
        rState = sim.stitch(rState, col);
      } else {
        eState = applyStep(eState);
        rState = sim.step(rState);
      }
      const ec = eState.entities[0];
      assert.deepEqual([rState.x, rState.y, rState.dir, rState.status], [ec.x, ec.y, ec.dir, eState.status]);
      for (let y = 0; y < 9; y++) {
        for (let x = 0; x < 12; x++) {
          assert.equal(rState.grid[y][x], tileChar(eState.tiles[y][x].type));
        }
      }
      totalFuzzSteps++;
    }
  }
  console.log(`[PASS] ElementalSim vs real engine.js randomized fuzz cross-check: 50 trajectories (${totalFuzzSteps} actions), 0 mismatches`);
}

// ---------- 3. Constructive Planar Monotone 3-SAT -> Cityseam Compiler ----------
/**
 * Compiles a Planar Monotone 3-SAT instance (vars: n, posClauses: array of literal arrays,
 * negClauses: array of literal arrays; clauses ordered top-to-bottom in upper half and
 * top-to-bottom in lower half) into the exact S=1 Theorem 5 board and verifies:
 *  - Every foldable column is flanked by locked columns (only width-1 folds legal),
 *  - Automated M-1.2 left/right neighbor-pair safety table across ALL rows of ALL foldable columns,
 *  - Exhaustive reachability / solvability matches exact 3-SAT satisfiability!
 */
function compileMonotone3SAT(inst) {
  const { n, posClauses, negClauses } = inst;
  assert.ok(posClauses.length + negClauses.length >= 1, 'Monotone 3-SAT instance requires m >= 1 clauses');
  for (const cl of [...posClauses, ...negClauses]) {
    assert.ok(cl.length >= 1 && cl.length <= 3, `Clause length must be in [1, 3], got ${cl.length}`);
  }
  // Pad clauses with fewer than 3 literals by duplicating a literal if desired, or keep exact k <= 3 literals.
  // Each literal occurrence gets its own disjoint 6-col slice inside its variable's positive or negative sub-region:
  //   [+0: '#' (locked)] [+1: c_pk] [+2: '~'] [+3: B_gate] [+4: B_buf] [+5: c_fs (foldable)]
  // Collect literal occurrences per variable in exact planar comb order (outermost clauses first on left/right).
  const posOccs = Array.from({ length: n }, () => []);
  const negOccs = Array.from({ length: n }, () => []);
  posClauses.forEach((cl, cIdx) => cl.forEach((v, lIdx) => posOccs[v].push({ cIdx, lIdx })));
  negClauses.forEach((cl, cIdx) => cl.forEach((v, lIdx) => negOccs[v].push({ cIdx, lIdx })));

  // Column allocation (Left Margin | I_0 | # | I_1 | ... | I_{n-1} | Right Margin)
  // Left Margin: 0='#', 1=x_L, 2='#', 3='.'(wait), 4='.'(wait), 5=c_launch(foldable), 6='>'(launch out), 7='#'
  const xL = 1;
  const cLaunch = 5;
  let curX = 8;

  const foldableCols = new Set([cLaunch]);
  const colRole = new Map([[cLaunch, 'c_launch']]);
  const varMeta = [];
  const posLitCol = new Map(); // `${cIdx},${lIdx}` -> { cPk, xWater, xGate, xBuf, cFs, pkFoldable }
  const negLitCol = new Map();

  for (let v = 0; v < n; v++) {
    const pCols = [];
    for (const occ of posOccs[v]) {
      const base = curX; // base='#', base+1=c_pk, base+2=~, base+3=gate, base+4=buf, base+5=c_fs
      const meta = {
        cPk: base + 1,
        xWater: base + 2,
        xGate: base + 3,
        xBuf: base + 4,
        cFs: base + 5,
        pkFoldable: false,
      };
      foldableCols.add(meta.cFs);
      colRole.set(meta.cFs, 'c_fs');
      posLitCol.set(`${occ.cIdx},${occ.lIdx}`, meta);
      pCols.push(meta);
      curX += 6;
    }
    // 1 locked '#' separator before mutex B_T
    curX += 1;
    const xBT = curX;
    const cT = curX + 1;
    const xF = curX + 2;
    const cF = curX + 3;
    const xBF = curX + 4;
    foldableCols.add(cT); colRole.set(cT, `c_T(${v})`);
    foldableCols.add(cF); colRole.set(cF, `c_F(${v})`);
    curX += 5;

    const nCols = [];
    for (const occ of negOccs[v]) {
      const base = curX;
      const meta = {
        cPk: base + 1,
        xWater: base + 2,
        xGate: base + 3,
        xBuf: base + 4,
        cFs: base + 5,
        pkFoldable: false,
      };
      foldableCols.add(meta.cFs);
      colRole.set(meta.cFs, 'c_fs');
      negLitCol.set(`${occ.cIdx},${occ.lIdx}`, meta);
      nCols.push(meta);
      curX += 6;
    }
    // Locked '#' separator after I_v
    curX += 1;
    varMeta.push({ v, xBT, cT, xF, cF, xBF, pCols, nCols });
  }

  // Mark c_pk foldable strictly for non-rightmost literals of each clause (sorted by actual column x)
  const markClausePk = (clauses, litMap) => {
    clauses.forEach((cl, cIdx) => {
      const lits = cl.map((_, lIdx) => litMap.get(`${cIdx},${lIdx}`)).sort((a, b) => a.cPk - b.cPk);
      for (let i = 0; i < lits.length - 1; i++) {
        lits[i].pkFoldable = true;
        foldableCols.add(lits[i].cPk);
        colRole.set(lits[i].cPk, 'c_pk');
      }
    });
  };
  markClausePk(posClauses, posLitCol);
  markClausePk(negClauses, negLitCol);

  const xR = curX + 1;
  const W = xR + 2;

  // Row allocation:
  // Row 0: '#' top border
  // Upper positive clauses: each 6 rows (r0: '#', r0+1: entry, r0+2: turn, r0+3: gate, r0+4: exit, r0+5: return)
  // Central variable band: 7 rows (yCB+0:'#', +1:upperTrunk, +2:mutexTop, +3:'#', +4:mutexBot, +5:lowerTrunk, +6:'#')
  // Lower negative clauses: each 6 rows
  // Last row: '#' bottom border
  const mPos = posClauses.length;
  const mNeg = negClauses.length;
  const posBandY = Array.from({ length: mPos }, (_, j) => 1 + 6 * j);
  const yCB = 1 + 6 * mPos;
  const negBandY = Array.from({ length: mNeg }, (_, j) => yCB + 7 + 6 * j);
  const H = yCB + 7 + 6 * mNeg + 1;

  const grid = Array.from({ length: H }, () => Array(W).fill('#'));

  // Helper to stamp a clause band (isPos=true -> positive clause, false -> negative clause)
  const totalClauses = mPos + mNeg;
  const stampClause = (cl, cIdx, isPos, r0, globalIdx) => {
    const isFirst = globalIdx === 0;
    const isLast = globalIdx === totalClauses - 1;
    const lits = cl.map((_, lIdx) => (isPos ? posLitCol : negLitCol).get(`${cIdx},${lIdx}`));
    const sorted = [...lits].sort((a, b) => a.cPk - b.cPk);
    const maxPk = sorted[sorted.length - 1].cPk;
    const minGate = sorted[0].xGate;

    // Entry row r0 + 1:
    if (isFirst) {
      // Waiting loop on r0+1: cols 3..4 '.', col 5=c_launch '#', col 6='>'
      grid[r0 + 1][3] = '.';
      grid[r0 + 1][4] = '.';
      grid[r0 + 1][cLaunch] = '#';
      grid[r0 + 1][6] = '>';
      for (let x = 7; x <= maxPk; x++) grid[r0 + 1][x] = '.';
    } else {
      grid[r0 + 1][xL] = '>';
      for (let x = xL + 1; x <= maxPk; x++) grid[r0 + 1][x] = '.';
    }
    // Place 'v' at each literal's c_pk, and ensure (x_g, r0+1) = '.' for trap ceiling under (x_g, r0)='#'!
    for (const lt of sorted) {
      grid[r0 + 1][lt.cPk] = 'v';
      grid[r0 + 1][lt.xWater] = '.';
      grid[r0 + 1][lt.xGate] = '.';
    }

    // Turn row r0 + 2 and Gate row r0 + 3
    for (const lt of sorted) {
      grid[r0 + 2][lt.cPk] = '>';
      grid[r0 + 2][lt.xWater] = '.';
      grid[r0 + 2][lt.xGate] = 'v';

      grid[r0 + 3][lt.xWater] = '~';
      grid[r0 + 3][lt.xGate] = 'B';
      grid[r0 + 3][lt.xBuf] = 'B';
      grid[r0 + 3][lt.cFs] = 'B';
    }

    // Exit row r0 + 4: Eastbound from minGate to xR
    for (let x = minGate; x < xR; x++) grid[r0 + 4][x] = '.';
    for (const lt of sorted) grid[r0 + 4][lt.xGate] = '>';
    if (isLast) {
      grid[r0 + 4][xR] = 'X';
    } else {
      grid[r0 + 4][xR] = 'v';
      // Westbound return row r0 + 5: from xR ('<') to xL ('v')
      grid[r0 + 5][xR] = '<';
      for (let x = xL + 1; x < xR; x++) grid[r0 + 5][x] = '.';
      grid[r0 + 5][xL] = 'v';
      // Connect (xL, r0+5)='v' down through separator row(s) to next clause's entry row!
      const nextEntryY = globalIdx + 1 < mPos ? posBandY[globalIdx + 1] + 1 : negBandY[globalIdx + 1 - mPos] + 1;
      for (let y = r0 + 6; y < nextEntryY; y++) grid[y][xL] = '.';
    }
  };

  for (let j = 0; j < mPos; j++) stampClause(posClauses[j], j, true, posBandY[j], j);
  for (let j = 0; j < mNeg; j++) stampClause(negClauses[j], j, false, negBandY[j], mPos + j);

  // Stamp Central Variable Band & Vertical Timber Fuses
  const yTrunkPos = yCB + 1;
  const yTop = yCB + 2;
  const yBot = yCB + 4;
  const yTrunkNeg = yCB + 5;

  for (const vm of varMeta) {
    // Mutex core
    grid[yTop][vm.xBT] = 'B';
    grid[yTop][vm.cT] = '.';
    grid[yTop][vm.xF] = 'F';
    grid[yTop][vm.cF] = '.';
    grid[yTop][vm.xBF] = '~';

    grid[yBot][vm.xBT] = '~';
    grid[yBot][vm.cT] = '.';
    grid[yBot][vm.xF] = 'F';
    grid[yBot][vm.cF] = '.';
    grid[yBot][vm.xBF] = 'B';

    // Upper trunk (strictly left of c_T, connecting leftmost positive c_fs to x_BT)
    if (vm.pCols.length > 0) {
      const minFs = Math.min(...vm.pCols.map((p) => p.cFs));
      for (let x = minFs; x <= vm.xBT; x++) grid[yTrunkPos][x] = 'B';
      // Climb each positive fuse from yTrunkPos UP to its clause's gate row r0 + 3
      for (const occ of posOccs[vm.v]) {
        const lt = posLitCol.get(`${occ.cIdx},${occ.lIdx}`);
        const gateY = posBandY[occ.cIdx] + 3;
        for (let y = gateY; y <= yTrunkPos; y++) grid[y][lt.cFs] = 'B';
      }
    }

    // Lower trunk (strictly right of c_F, connecting x_BF to rightmost negative c_fs)
    if (vm.nCols.length > 0) {
      const maxFs = Math.max(...vm.nCols.map((p) => p.cFs));
      for (let x = vm.xBF; x <= maxFs; x++) grid[yTrunkNeg][x] = 'B';
      // Descend each negative fuse from yTrunkNeg DOWN to its clause's gate row r0 + 3
      for (const occ of negOccs[vm.v]) {
        const lt = negLitCol.get(`${occ.cIdx},${occ.lIdx}`);
        const gateY = negBandY[occ.cIdx] + 3;
        for (let y = yTrunkNeg; y <= gateY; y++) grid[y][lt.cFs] = 'B';
      }
    }
  }

  // ---------- Automated Global Invariant Verification (M-1.1 & M-1.2!) ----------
  // 1. Every foldable column is strictly isolated (flanked by locked columns on left & right)
  for (const c of foldableCols) {
    assert.ok(c > 0 && c < W - 1, `Foldable col ${c} on border`);
    assert.equal(foldableCols.has(c - 1), false, `Adjacent foldable cols ${c - 1}, ${c}`);
    assert.equal(foldableCols.has(c + 1), false, `Adjacent foldable cols ${c}, ${c + 1}`);
  }
  // 2. Across EVERY row y of EVERY foldable column c, check (grid[y][c-1], grid[y][c+1]) treating
  //    every timber 'B' as dynamically ignitable ('B'/'F')!
  //    - (B/F, ~) is ONLY permitted on mutex rows yTop/yBot of c_T(v) / c_F(v).
  //    - (B/F, B/F) is ONLY permitted on mutex rows yTop/yBot of c_T(v) / c_F(v) OR strictly inside
  //      a single variable's own contiguous timber trunk on yTrunkPos / yTrunkNeg.
  const isIgnitable = (ch) => ch === 'F' || ch === 'B';
  const isInsideSameVarTrunk = (c, y) => {
    for (const vm of varMeta) {
      if (y === yTrunkPos && vm.pCols.length > 0) {
        const minFs = Math.min(...vm.pCols.map((p) => p.cFs));
        if (c > minFs && c < vm.xBT) return true;
      }
      if (y === yTrunkNeg && vm.nCols.length > 0) {
        const maxFs = Math.max(...vm.nCols.map((p) => p.cFs));
        if (c > vm.xBF && c < maxFs) return true;
      }
    }
    return false;
  };
  for (const c of foldableCols) {
    const role = colRole.get(c);
    const isMutexCol = role.startsWith('c_T(') || role.startsWith('c_F(');
    for (let y = 0; y < H; y++) {
      const L = grid[y][c - 1], R = grid[y][c + 1];
      const hasIgn = isIgnitable(L) || isIgnitable(R);
      const bothIgn = isIgnitable(L) && isIgnitable(R);
      const hasW = L === '~' || R === '~';
      const isMutexRow = (y === yTop || y === yBot) && isMutexCol;
      if (hasIgn && hasW) {
        assert.ok(isMutexRow, `UNINTENDED (B/F, ~) contact at col ${c} (${role}) row ${y}: (${L}, ${R})`);
      }
      if (bothIgn) {
        assert.ok(
          isMutexRow || isInsideSameVarTrunk(c, y),
          `UNINTENDED (B/F, B/F) contact at col ${c} (${role}) row ${y}: (${L}, ${R})`
        );
      }
    }
  }
  // 3. Check static adjacency (no fold): NO 'F' initially touches any 'B' or '~'!
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (grid[y][x] !== 'F') continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && nx < W && ny >= 0 && ny < H) {
          assert.ok(grid[ny][nx] !== 'B' && grid[ny][nx] !== '~', `Premature static fire contact at (${x},${y})->(${nx},${ny})`);
        }
      }
    }
  }

  // 4. Static 4-connected timber component audit:
  //    Every 4-connected component of 'B' tiles on the initial grid must contain AT MOST ONE mutex
  //    anchor ((xBT, yTop) or (xBF, yBot)), proving zero static cross-variable or cross-polarity
  //    timber adjacency, and may contact '~' ONLY at its own (variable, polarity) clause gate water tiles.
  const compId = Array.from({ length: H }, () => Array(W).fill(-1));
  let numComps = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (grid[y][x] !== 'B' || compId[y][x] !== -1) continue;
      const cid = numComps++;
      compId[y][x] = cid;
      const stack = [[x, y]];
      const cells = [];
      const adjWater = [];
      while (stack.length) {
        const [cx, cy] = stack.pop();
        cells.push([cx, cy]);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx + dx, ny = cy + dy;
          if (nx < 0 || nx >= W || ny < 0 || ny >= H) continue;
          if (grid[ny][nx] === '~') adjWater.push([nx, ny]);
          if (grid[ny][nx] === 'B' && compId[ny][nx] === -1) {
            compId[ny][nx] = cid;
            stack.push([nx, ny]);
          }
        }
      }
      const anchors = [];
      for (const vm of varMeta) {
        if (cells.some(([cx, cy]) => cx === vm.xBT && cy === yTop)) anchors.push({ v: vm.v, pol: 'pos', vm });
        if (cells.some(([cx, cy]) => cx === vm.xBF && cy === yBot)) anchors.push({ v: vm.v, pol: 'neg', vm });
      }
      assert.equal(anchors.length, 1, `Timber component #${cid} has ${anchors.length} mutex anchors (expected 1)`);
      const { pol, vm } = anchors[0];
      const allowedWaters = new Set(
        (pol === 'pos' ? posOccs[vm.v] : negOccs[vm.v]).map((occ) => {
          const lt = (pol === 'pos' ? posLitCol : negLitCol).get(`${occ.cIdx},${occ.lIdx}`);
          const gy = (pol === 'pos' ? posBandY[occ.cIdx] : negBandY[occ.cIdx]) + 3;
          return `${lt.xWater},${gy}`;
        })
      );
      for (const [wx, wy] of adjWater) {
        assert.ok(
          allowedWaters.has(`${wx},${wy}`),
          `Timber component (${vm.v},${pol}) touches unexpected water tile (${wx},${wy})`
        );
      }
    }
  }

  const startY = mPos > 0 ? posBandY[0] + 1 : negBandY[0] + 1;
  return { grid: grid.map((r) => r.join('')), W, H, foldableCols: [...foldableCols].sort((a, b) => a - b), colRole, startX: 3, startY, yTop, yBot, varMeta };
}

function satOracle(inst) {
  const { n, posClauses, negClauses } = inst;
  for (let mask = 0; mask < (1 << n); mask++) {
    const okPos = posClauses.every((cl) => cl.some((v) => Boolean((mask >> v) & 1)));
    const okNeg = negClauses.every((cl) => cl.some((v) => !Boolean((mask >> v) & 1)));
    if (okPos && okNeg) return true;
  }
  return false;
}

function verify3SATInstance(name, inst, fullBFS = true) {
  const compiled = compileMonotone3SAT(inst);
  const sim = new ElementalSim(compiled.grid, compiled.foldableCols);
  const expectedSat = satOracle(inst);

  const s0 = { x: compiled.startX, y: compiled.startY, dir: 'E', fold: -1, grid: sim.initGrid, status: 'playing' };

  if (fullBFS) {
    // Exhaustive full-state BFS over ALL legal Stitch/Snip/Step actions (with compact dynamic-cell key!)
    const dynCells = [];
    for (let y = 0; y < compiled.H; y++) {
      for (let x = 0; x < compiled.W; x++) {
        if (compiled.grid[y][x] === 'B' || compiled.grid[y][x] === 'F') dynCells.push([x, y]);
      }
    }
    const keyOf = (s) => `${s.x},${s.y},${s.dir},${s.fold}|${dynCells.map(([x, y]) => s.grid[y][x]).join('')}`;
    const seen = new Set([keyOf(s0)]);
    const q = [s0];
    let won = false;
    let bothBurned = 0;

    for (let head = 0; head < q.length && !won; head++) {
      const s = q[head];
      for (const vm of compiled.varMeta) {
        if (s.grid[compiled.yTop][vm.xBT] !== 'B' && s.grid[compiled.yBot][vm.xBF] !== 'B') {
          bothBurned++;
        }
      }
      const nexts = [sim.step(s)];
      if (s.fold !== -1) {
        nexts.push(sim.snip(s));
      } else {
        for (const c of compiled.foldableCols) {
          const ns = sim.stitch(s, c);
          if (ns) nexts.push(ns);
        }
      }
      for (const ns of nexts) {
        if (!ns || ns.status === 'lost') continue;
        if (ns.status === 'won') { won = true; break; }
        const k = keyOf(ns);
        if (!seen.has(k)) { seen.add(k); q.push(ns); }
      }
    }
    assert.equal(won, expectedSat, `Theorem 5 BFS mismatch on ${name}: got=${won}, expected=${expectedSat}`);
    assert.equal(bothBurned, 0);
    console.log(`[PASS] ${name}: board=${compiled.W}x${compiled.H}, all foldable neighbor-pairs safe, exhaustive BFS (${seen.size} states) => solvable=${won} == SAT=${expectedSat}`);
  } else {
    // Constructive witness check for larger SAT formulas with nested outer-fuse crossings
    assert.equal(expectedSat, true);
    // Find a satisfying assignment and execute the paper's exact completeness strategy!
    let assign = 0;
    for (let mask = 0; mask < (1 << inst.n); mask++) {
      const okPos = inst.posClauses.every((cl) => cl.some((v) => Boolean((mask >> v) & 1)));
      const okNeg = inst.negClauses.every((cl) => cl.some((v) => !Boolean((mask >> v) & 1)));
      if (okPos && okNeg) { assign = mask; break; }
    }
    let st = s0;
    for (const vm of compiled.varMeta) {
      const col = ((assign >> vm.v) & 1) ? vm.cT : vm.cF;
      st = sim.stitch(st, col);
      st = sim.step(st);
      st = sim.snip(st);
    }
    // Wait until all burning fuses finish propagating & auto-quenching
    for (let t = 0; t < compiled.W + compiled.H; t++) st = sim.step(st);
    // Release commuter from Waiting Loop via c_launch when at (4, startY) facing E
    if (st.x !== 4 || st.dir !== 'E') st = sim.step(st);
    st = sim.stitch(st, 5);
    st = sim.step(st);
    st = sim.snip(st);
    // Guide commuter to X using ONLY c_pk and c_fs folds!
    const guideCols = compiled.foldableCols.filter((c) => {
      const r = compiled.colRole.get(c);
      return r === 'c_pk' || r === 'c_fs';
    });
    const keyOf = (s) => `${s.x},${s.y},${s.dir},${s.fold}`;
    const seen = new Set([keyOf(st)]);
    const q = [st];
    let won = false;
    let bothBurned = 0;
    for (let head = 0; head < q.length && !won; head++) {
      const s = q[head];
      for (const vm of compiled.varMeta) {
        if (s.grid[compiled.yTop][vm.xBT] !== 'B' && s.grid[compiled.yBot][vm.xBF] !== 'B') {
          bothBurned++;
        }
      }
      const nexts = [sim.step(s)];
      if (s.fold !== -1) nexts.push(sim.snip(s));
      else for (const c of guideCols) nexts.push(sim.stitch(s, c));
      for (const ns of nexts) {
        if (!ns || ns.status === 'lost') continue;
        if (ns.status === 'won') { won = true; break; }
        const k = keyOf(ns);
        if (!seen.has(k)) { seen.add(k); q.push(ns); }
      }
    }
    assert.equal(bothBurned, 0, `Dual-burn mutex violation on ${name}`);
    assert.equal(won, true, `Completeness witness failed on ${name}`);
    console.log(`[PASS] ${name}: board=${compiled.W}x${compiled.H}, all foldable neighbor-pairs safe, completeness witness verified (${seen.size} guided states, 0 dual-burn) => WON`);
  }
}

verifyFig5bEngineJs();
crossCheckElementalSim();

// Cross-check ElementalSim directly against real engine.js on a FULL COMPILED 3-SAT board (30x21, W <= 32)!
(function crossCheckCompiledBoardEngineJs() {
  const c = compileMonotone3SAT({ n: 1, posClauses: [[0]], negClauses: [[0]] });
  assert.ok(c.W <= 32, 'Compiled cross-check board must fit engine.js W <= 32');
  const foldSet = new Set(c.foldableCols);
  const piles = [];
  for (let y = 0; y < c.H; y++) piles.push([0, y]);
  for (let x = 0; x < c.W; x++) if (!foldSet.has(x)) piles.push([x, 0]);
  const sim = new ElementalSim(c.grid, c.foldableCols);
  const tileChar = (t) => ({ wall: '#', road: '.', water: '~', fire: 'F', timber: 'B', goal: 'X', arrow_E: '>', arrow_W: '<', arrow_N: '^', arrow_S: 'v' }[t]);

  // Verify exact fold legality against engine.js validatePleat across every (axis, start, width in {1, 2})
  const baseEng = createLevelState({ grid: c.grid, piles, spools: 1, entities: [{ type: 'commuter', x: c.startX, y: c.startY, dir: 'E' }] });
  const engLegal = [];
  for (const axis of ['x', 'y']) {
    const lim = axis === 'x' ? c.W : c.H;
    for (let a = 0; a < lim; a++) {
      for (const w of [1, 2]) {
        if (validatePleat(baseEng, axis, a, a + w).ok) engLegal.push(`${axis}:${a}-${a + w}`);
      }
    }
  }
  assert.deepEqual(engLegal, c.foldableCols.map((col) => `x:${col}-${col + 1}`));

  // 50 randomized 20-action trajectories = 1,000 steps directly comparing ElementalSim vs real engine.js!
  let seed = 0x1337c0de;
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 0x100000000; };
  let totalSteps = 0;
  for (let trial = 0; trial < 50; trial++) {
    let eng = createLevelState({ grid: c.grid, piles, spools: 1, entities: [{ type: 'commuter', x: c.startX, y: c.startY, dir: 'E' }] });
    let ref = { x: c.startX, y: c.startY, dir: 'E', fold: -1, grid: sim.initGrid, status: 'playing' };
    for (let step = 0; step < 20 && eng.status === 'playing'; step++) {
      const r = rnd();
      if (ref.fold !== -1 && r < 0.35) {
        eng = applySnip(eng, eng.pleats[0].id).state;
        ref = sim.snip(ref);
      } else if (ref.fold === -1 && r < 0.35) {
        const col = c.foldableCols[Math.floor(rnd() * c.foldableCols.length)];
        eng = applyStitch(eng, 'x', col, col + 1).state;
        ref = sim.stitch(ref, col);
      } else {
        eng = applyStep(eng);
        ref = sim.step(ref);
      }
      const ec = eng.entities[0];
      assert.deepEqual([ref.x, ref.y, ref.dir, ref.status], [ec.x, ec.y, ec.dir, eng.status]);
      for (let y = 0; y < c.H; y++) {
        for (let x = 0; x < c.W; x++) {
          assert.equal(ref.grid[y][x], tileChar(eng.tiles[y][x].type));
        }
      }
      totalSteps++;
    }
  }
  console.log(`[PASS] ElementalSim vs real engine.js on compiled 30x21 3-SAT board: validatePleat exact + 50 trajectories (${totalSteps} actions), 0 mismatches`);
})();

// End-to-end Constructive Theorem 5 Differential Tests:
// 1. UNSAT: (x0) AND (~x0) — exhaustive full-state BFS over ALL legal Stitch/Snip/Step!
verify3SATInstance('3SAT_UNSAT_(x0)_and_(~x0)', {
  n: 1,
  posClauses: [[0]],
  negClauses: [[0]],
}, true);

// 2. SAT: (x0) AND (~x1) — exhaustive full-state BFS!
verify3SATInstance('3SAT_SAT_(x0)_and_(~x1)', {
  n: 2,
  posClauses: [[0]],
  negClauses: [[1]],
}, true);

// 3. Multi-literal UNSAT with fuse crossings & choice junctions: (x0 OR x1) AND (~x0) AND (~x1) — exhaustive full-state adversarial BFS!
verify3SATInstance('3SAT_UNSAT_2lit_(x0|x1)&(~x0)&(~x1)', {
  n: 2,
  posClauses: [[0, 1]],
  negClauses: [[0], [1]],
}, true);

// 4. Multi-literal SAT with fuse crossings & choice junctions: (x0 OR x1) AND (~x0) — exhaustive full-state adversarial BFS!
verify3SATInstance('3SAT_SAT_2lit_(x0|x1)&(~x0)', {
  n: 2,
  posClauses: [[0, 1]],
  negClauses: [[0]],
}, true);

// 5. SAT with nested outer-fuse crossings: (x0 OR x1) AND (x1) AND (~x0)
verify3SATInstance('3SAT_SAT_nested_outer_fuse', {
  n: 2,
  posClauses: [[0, 1], [1]],
  negClauses: [[0]],
}, false);

// 6. Regression test: unsorted 3-literal clauses ((x2 OR x0 OR x1) AND (~x1 OR ~x0))
verify3SATInstance('3SAT_SAT_unsorted_3lit_clauses', {
  n: 3,
  posClauses: [[2, 0, 1]],
  negClauses: [[1, 0]],
}, false);

// 7. Boundary tests: all-positive (mNeg=0), all-negative (mPos=0), duplicate literal, and nested outer-fuse UNSAT full BFS
verify3SATInstance('3SAT_SAT_all_positive_dup_lit', {
  n: 1,
  posClauses: [[0, 0]],
  negClauses: [],
}, true);

verify3SATInstance('3SAT_SAT_all_negative', {
  n: 1,
  posClauses: [],
  negClauses: [[0]],
}, true);

verify3SATInstance('3SAT_UNSAT_nested_outer_fuse', {
  n: 1,
  posClauses: [[0], [0]],
  negClauses: [[0]],
}, true);

// 8. True 3-literal UNSAT exhaustive full-state adversarial BFS (two foldable c_pk columns in one band):
verify3SATInstance('3SAT_UNSAT_3lit_(x0|x0|x0)&(~x0)', {
  n: 1,
  posClauses: [[0, 0, 0]],
  negClauses: [[0]],
}, true);
