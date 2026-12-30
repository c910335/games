/**
 * Mechanized verification of Theorem 2 & Lemma 3:
 * Full Constructive NCL -> Cityseam Compiler, Global Routing Verifier,
 * and Exact Differential Reachability Tester.
 *
 * Cross-checks the arbitrary-W x H reference simulator step-for-step against
 * cityseam/src/engine.js on all 18 EDGE(e) cases (216 steps), folded K=1..4
 * choice-junction boards (fold validation, local/non-local folds, frozen tucked
 * commuters, and folded crate pushes), then compiles 3-regular NCL graphs
 * (K4, non-planar K3,3, 6-vertex prism, and 8-vertex cube) via Lemma 3's
 * 5-zone constructive coordinate layout.
 */
import assert from 'node:assert/strict';
import { createLevelState, validatePleat, applyStitch, applySnip, applyStep } from '../../src/engine.js';

const EDGE_TEMPLATE = [
  '##^^v##',
  '.>v.v##',
  '.>.^.<.',
  '####>>.',
  '..<>.##',
  '###^^##',
];

const EDGE_PORTS = {
  TEST_U_IN:      { x: 0, y: 1, dir: 'E' },
  TEST_U_OUT:     { x: 2, y: 0, dir: 'N' },
  TEST_V_IN:      { x: 3, y: 5, dir: 'N' },
  TEST_V_OUT:     { x: 0, y: 4, dir: 'W' },
  PUSH_U_TO_M_IN: { x: 0, y: 2, dir: 'E' },
  PUSH_M_TO_U_IN: { x: 6, y: 2, dir: 'W' },
  PUSH_U_M_OUT:   { x: 3, y: 0, dir: 'N' },
  PUSH_M_TO_V_IN: { x: 4, y: 0, dir: 'S' },
  PUSH_V_TO_M_IN: { x: 4, y: 5, dir: 'N' },
  PUSH_V_M_OUT:   { x: 6, y: 3, dir: 'E' },
};

const DIR_ARROW = { E: '>', W: '<', N: '^', S: 'v' };
const ARROW_TO_DIR = { '>': 'E', '<': 'W', '^': 'N', 'v': 'S' };
const OPP_DIR = { E: 'W', W: 'E', N: 'S', S: 'N' };
const DIR_VEC = { E: [1, 0], W: [-1, 0], N: [0, -1], S: [0, 1] };

/**
 * Exact arbitrary-W x H reference simulator for the minimal fragment of Section 1.2
 * (unbounded width/height, cross-verified step-for-step against engine.js on W,H <= 32).
 */
class MinimalFragmentSim {
  constructor(grid, piles, seams) {
    this.H = grid.length;
    this.W = grid[0].length;
    this.grid = grid;
    this.seams = seams;
    this.rowLocked = new Uint8Array(this.H);
    this.colLocked = new Uint8Array(this.W);
    for (const [px, py] of piles) {
      this.colLocked[px] = 1;
      this.rowLocked[py] = 1;
    }
    this._idX = Int32Array.from({ length: this.W }, (_, i) => i);
    this._idY = Int32Array.from({ length: this.H }, (_, i) => i);
  }

  validateFold(folds, axis, start, end) {
    if (folds.length >= this.seams) return false;
    const w = end - start;
    if (w !== 1 && w !== 2) return false;
    const lim = axis === 'x' ? this.W : this.H;
    if (start < 0 || end > lim) return false;
    for (const f of folds) {
      if (f.axis === axis && !(end <= f.start || start >= f.end)) return false;
    }
    const locked = axis === 'x' ? this.colLocked : this.rowLocked;
    for (let i = start; i < end; i++) if (locked[i]) return false;
    let covered = w;
    for (const f of folds) if (f.axis === axis) covered += f.end - f.start;
    return covered < lim;
  }

  allLegalSingleFolds() {
    const out = [];
    for (const axis of ['x', 'y']) {
      const lim = axis === 'x' ? this.W : this.H;
      for (let a = 0; a < lim; a++) {
        for (const w of [1, 2]) {
          if (this.validateFold([], axis, a, a + w)) out.push(`${axis}:${a}-${a + w}`);
        }
      }
    }
    return out;
  }

  step(comm, crates, folds) {
    let activeX, activeY, xPos, yPos;
    if (folds.length === 0) {
      activeX = this._idX;
      activeY = this._idY;
      xPos = this._idX;
      yPos = this._idY;
    } else {
      activeX = [];
      activeY = [];
      xPos = new Int32Array(this.W).fill(-1);
      yPos = new Int32Array(this.H).fill(-1);
      const isTucked = (axis, idx) => folds.some((f) => f.axis === axis && idx >= f.start && idx < f.end);
      for (let x = 0; x < this.W; x++) if (!isTucked('x', x)) { xPos[x] = activeX.length; activeX.push(x); }
      for (let y = 0; y < this.H; y++) if (!isTucked('y', y)) { yPos[y] = activeY.length; activeY.push(y); }
    }

    const nextActive = (x, y, dir) => {
      const ix = xPos[x], iy = yPos[y];
      if (ix === -1 || iy === -1) return null;
      const [dx, dy] = DIR_VEC[dir];
      const nx = ix + dx, ny = iy + dy;
      if (nx < 0 || nx >= activeX.length || ny < 0 || ny >= activeY.length) return null;
      return { x: activeX[nx], y: activeY[ny] };
    };

    const nextCrates = crates.map((c) => ({ x: c.x, y: c.y }));
    if (xPos[comm.x] === -1 || yPos[comm.y] === -1) {
      return { comm: { ...comm }, crates: nextCrates, bounced: false, won: false };
    }

    const activeCrateAt = new Map();
    for (let i = 0; i < nextCrates.length; i++) {
      const c = nextCrates[i];
      if (xPos[c.x] !== -1 && yPos[c.y] !== -1) activeCrateAt.set(c.y * this.W + c.x, i);
    }

    const tryStepOnto = (coord, dir) => {
      if (!coord) return false;
      if (this.grid[coord.y][coord.x] === '#') return false;
      const k = coord.y * this.W + coord.x;
      if (activeCrateAt.has(k)) {
        const cIdx = activeCrateAt.get(k);
        const dest = nextActive(coord.x, coord.y, dir);
        if (!dest || this.grid[dest.y][dest.x] === '#') return false;
        if (activeCrateAt.has(dest.y * this.W + dest.x)) return false;
        nextCrates[cIdx] = { x: dest.x, y: dest.y };
        return true;
      }
      return true;
    };

    let nDir = comm.dir;
    let bounced = false;
    let nCoord = nextActive(comm.x, comm.y, comm.dir);
    if (!tryStepOnto(nCoord, comm.dir)) {
      bounced = true;
      nDir = OPP_DIR[comm.dir];
      const back = nextActive(comm.x, comm.y, nDir);
      nCoord = tryStepOnto(back, nDir) ? back : { x: comm.x, y: comm.y };
    }

    const landed = this.grid[nCoord.y][nCoord.x];
    if (ARROW_TO_DIR[landed]) nDir = ARROW_TO_DIR[landed];
    return { comm: { x: nCoord.x, y: nCoord.y, dir: nDir }, crates: nextCrates, bounced, won: landed === 'X' };
  }
}

function crossCheckSimAgainstEngineJs() {
  const padded = [
    '#########',
    ...EDGE_TEMPLATE.map((r) => `#${r}#`),
    '#########',
  ];
  const entries = [
    ['TEST_U', 1, 2, 'E'],
    ['TEST_V', 4, 6, 'N'],
    ['PUSH_U_TO_M', 1, 3, 'E'],
    ['PUSH_M_TO_U', 7, 3, 'W'],
    ['PUSH_M_TO_V', 5, 1, 'S'],
    ['PUSH_V_TO_M', 5, 6, 'N'],
  ];
  const crateSlots = [[3, 3], [5, 3], [5, 5]];
  const sim = new MinimalFragmentSim(padded, [], 1);
  for (const [, sx, sy, sdir] of entries) {
    for (const [cx, cy] of crateSlots) {
      let eng = createLevelState({
        grid: padded,
        spools: 1,
        entities: [
          { type: 'commuter', x: sx, y: sy, dir: sdir },
          { type: 'crate', x: cx, y: cy, dir: 'E' },
        ],
      });
      let sComm = { x: sx, y: sy, dir: sdir };
      let sCrates = [{ x: cx, y: cy }];
      for (let t = 0; t < 12; t++) {
        eng = applyStep(eng);
        const r = sim.step(sComm, sCrates, []);
        sComm = r.comm;
        sCrates = r.crates;
        const ec = eng.entities[0], eb = eng.entities[1];
        assert.deepEqual([sComm.x, sComm.y, sComm.dir], [ec.x, ec.y, ec.dir]);
        assert.deepEqual([sCrates[0].x, sCrates[0].y], [eb.x, eb.y]);
      }
    }
  }

  // Folded K=1..4 Section 3.2 standard 6-row-band choice-junction cross-check against real engine.js:
  // stamps the exact Section 3.2 layout (matching verify_lemmas_and_fig4.mjs & compileNCLToCityseam),
  // verifying fold validation (all axes/widths), westbound entry -> Branch A/B folds,
  // non-local fold immunity, and tucked-commuter freezing (board width <= 18 <= 32).
  let foldedSteps = 0;
  for (let K = 1; K <= 4; K++) {
    const W = 3 * K + 6;
    const H = 6 * K + 3;
    const grid = Array.from({ length: H }, () => Array(W).fill('#'));
    const cCols = new Set();
    for (let i = 1; i <= K; i++) {
      const ci = 3 * i - 1;
      const yi = 6 * i - 3;
      cCols.add(ci);
      grid[yi - 2][ci - 1] = '>';
      for (let x = ci; x < W; x++) grid[yi - 2][x] = '.';
      grid[yi - 1][ci - 1] = '^';
      grid[yi - 1][ci] = '<';
      grid[yi][ci - 1] = '>';
      grid[yi][ci] = '^';
      grid[yi][ci + 1] = '>';
      for (let x = ci + 2; x < W; x++) grid[yi][x] = '.';
      grid[yi + 1][ci - 1] = '.';
      grid[yi + 2][ci - 1] = '^';
      for (let x = ci; x < W; x++) grid[yi + 2][x] = '.';
    }
    const piles = [];
    for (let y = 0; y < H; y++) piles.push([0, y]);
    for (let x = 0; x < W; x++) if (!cCols.has(x)) piles.push([x, 0]);
    const rows = grid.map((r) => r.join(''));
    const simJ = new MinimalFragmentSim(rows, piles, 1);

    // 1. Validate fold legality equivalence across EVERY (axis, start, width in {1, 2})
    const baseEng = createLevelState({ grid: rows, piles, spools: 1, entities: [{ type: 'commuter', x: 1, y: 3, dir: 'E' }] });
    for (const axis of ['x', 'y']) {
      const lim = axis === 'x' ? W : H;
      for (let a = 0; a < lim; a++) {
        for (const w of [1, 2]) {
          assert.equal(
            simJ.validateFold([], axis, a, a + w),
            validatePleat(baseEng, axis, a, a + w).ok,
            `validateFold mismatch at K=${K} ${axis}:[${a},${a + w})`
          );
        }
      }
    }

    // 2. Step-for-step execution with active folds (standard westbound entry, decision cell, & tucked commuter)
    const foldOpts = [null, ...cCols];
    for (let i = 1; i <= K; i++) {
      const ci = 3 * i - 1;
      const yi = 6 * i - 3;
      const starts = [
        { x: ci, y: yi + 2, dir: 'W' },
        { x: ci - 1, y: yi, dir: 'E' },
        { x: ci, y: yi, dir: 'E' },
      ];
      for (const st0 of starts) {
        for (const fCol of foldOpts) {
          let eng = createLevelState({
            grid: rows,
            piles,
            spools: 1,
            entities: [{ type: 'commuter', x: st0.x, y: st0.y, dir: st0.dir }],
          });
          let sComm = { ...st0 };
          let folds = [];
          if (fCol !== null) {
            const st = applyStitch(eng, 'x', fCol, fCol + 1);
            assert.equal(st.ok, true);
            eng = st.state;
            folds = [{ axis: 'x', start: fCol, end: fCol + 1 }];
          }
          for (let t = 0; t < 5; t++) {
            eng = applyStep(eng);
            const r = simJ.step(sComm, [], folds);
            sComm = r.comm;
            const ec = eng.entities[0];
            assert.deepEqual([sComm.x, sComm.y, sComm.dir, r.won], [ec.x, ec.y, ec.dir, eng.status === 'won']);
            foldedSteps++;
            if (t === 0 && fCol !== null) {
              eng = applySnip(eng, eng.pleats[0].id).state;
              folds = [];
            }
          }
        }
      }
    }
  }

  // 3. Folded crate push & folded bounce cross-check against real engine.js
  const pushGrid = ['#######', '#.....#', '#######'];
  const pushPiles = [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0], [4, 0], [5, 0], [6, 0]];
  let engP = createLevelState({
    grid: pushGrid,
    piles: pushPiles,
    spools: 1,
    entities: [
      { type: 'commuter', x: 2, y: 1, dir: 'E' },
      { type: 'crate', x: 4, y: 1, dir: 'E' },
    ],
  });
  engP = applyStitch(engP, 'x', 3, 4).state;
  const simP = new MinimalFragmentSim(pushGrid, pushPiles, 1);
  let pComm = { x: 2, y: 1, dir: 'E' };
  let pCrates = [{ x: 4, y: 1 }];
  const pFolds = [{ axis: 'x', start: 3, end: 4 }];
  for (let t = 0; t < 4; t++) {
    engP = applyStep(engP);
    const r = simP.step(pComm, pCrates, pFolds);
    pComm = r.comm;
    pCrates = r.crates;
    assert.deepEqual([pComm.x, pComm.y, pComm.dir], [engP.entities[0].x, engP.entities[0].y, engP.entities[0].dir]);
    assert.deepEqual([pCrates[0].x, pCrates[0].y], [engP.entities[1].x, engP.entities[1].y]);
    foldedSteps++;
  }
  return foldedSteps;
}

function compileNCLToCityseam(ncl) {
  const { vertices, edges, initMask, targetEdgeIdx, targetTowardV } = ncl;
  const numV = vertices.length;
  const numE = edges.length;
  const targetEdge = edges[targetEdgeIdx];
  const targetDstV = targetTowardV ? targetEdge.v : targetEdge.u;

  const portOf = (eIdx, vId, kind) => {
    const e = edges[eIdx];
    const isU = e.u === vId;
    if (kind === 'TEST') return { eIdx, inPort: isU ? 'TEST_U_IN' : 'TEST_V_IN', outPort: isU ? 'TEST_U_OUT' : 'TEST_V_OUT' };
    if (kind === 'PUSH_OUT') return { eIdx, inPort: isU ? 'PUSH_U_TO_M_IN' : 'PUSH_V_TO_M_IN', outPort: isU ? 'PUSH_U_M_OUT' : 'PUSH_V_M_OUT' };
    return { eIdx, inPort: isU ? 'PUSH_M_TO_U_IN' : 'PUSH_M_TO_V_IN', outPort: isU ? 'PUSH_U_M_OUT' : 'PUSH_V_M_OUT' };
  };

  const actionEntries = [];
  const internalJunctions = [];
  const logicalWires = [];
  const seenWires = new Set();
  const addWire = (from, to, label) => {
    const k = JSON.stringify([from, to]);
    if (!seenWires.has(k)) {
      seenWires.add(k);
      logicalWires.push({ from, to, label });
    }
  };
  const makeInternalJ = (label) => {
    const id = `IJ_${internalJunctions.length}_${label}`;
    internalJunctions.push({ id });
    return id;
  };
  const HALLWAY_RETURN = { kind: 'HALLWAY_RETURN' };
  const GOAL_X = { kind: 'GOAL_X' };

  for (let eIdx = 0; eIdx < numE; eIdx++) {
    for (const vId of [edges[eIdx].u, edges[eIdx].v]) {
      const p = portOf(eIdx, vId, 'PUSH_IN');
      actionEntries.push({ kind: 'EDGE_IN', eIdx, port: p.inPort, label: `FREE_IN_e${eIdx}_v${vId}` });
      addWire({ kind: 'EDGE_OUT', eIdx, port: p.outPort }, HALLWAY_RETURN, `ret_e${eIdx}_${p.outPort}`);
    }
  }

  const edgeWeightAt = (eIdx, vId) => {
    const e = edges[eIdx];
    return (e.u === vId ? e.wu : e.wv) ?? e.w;
  };
  for (let w = 0; w < numV; w++) {
    const vtype = vertices[w];
    const inc = [];
    for (let eIdx = 0; eIdx < numE; eIdx++) if (edges[eIdx].u === w || edges[eIdx].v === w) inc.push(eIdx);
    if (vtype === 'AND') {
      const [r1, r2] = inc.filter((i) => edgeWeightAt(i, w) === 1);
      const b = inc.find((i) => edgeWeightAt(i, w) === 2);
      if (!(w === targetDstV && (r1 === targetEdgeIdx || r2 === targetEdgeIdx))) {
        const t1 = portOf(r1, w, 'TEST'), t2 = portOf(r2, w, 'TEST'), pb = portOf(b, w, 'PUSH_OUT');
        actionEntries.push({ kind: 'EDGE_IN', eIdx: r1, port: t1.inPort, label: `AND_w${w}_rel_b` });
        addWire({ kind: 'EDGE_OUT', eIdx: r1, port: t1.outPort }, { kind: 'EDGE_IN', eIdx: r2, port: t2.inPort }, `w${w}_r1_r2`);
        addWire({ kind: 'EDGE_OUT', eIdx: r2, port: t2.outPort }, { kind: 'EDGE_IN', eIdx: b, port: pb.inPort }, `w${w}_r2_pb`);
        addWire({ kind: 'EDGE_OUT', eIdx: b, port: pb.outPort }, HALLWAY_RETURN, `ret_e${b}_${pb.outPort}`);
      }
      if (!(w === targetDstV && b === targetEdgeIdx)) {
        const tb = portOf(b, w, 'TEST'), pr1 = portOf(r1, w, 'PUSH_OUT'), pr2 = portOf(r2, w, 'PUSH_OUT');
        const jId = makeInternalJ(`AND_w${w}`);
        actionEntries.push({ kind: 'EDGE_IN', eIdx: b, port: tb.inPort, label: `AND_w${w}_rel_r` });
        addWire({ kind: 'EDGE_OUT', eIdx: b, port: tb.outPort }, { kind: 'J_IN', id: jId }, `w${w}_tb_j`);
        addWire({ kind: 'J_OUT_A', id: jId }, { kind: 'EDGE_IN', eIdx: r1, port: pr1.inPort }, `w${w}_jA_r1`);
        addWire({ kind: 'J_OUT_B', id: jId }, { kind: 'EDGE_IN', eIdx: r2, port: pr2.inPort }, `w${w}_jB_r2`);
        addWire({ kind: 'EDGE_OUT', eIdx: r1, port: pr1.outPort }, HALLWAY_RETURN, `ret_e${r1}_${pr1.outPort}`);
        addWire({ kind: 'EDGE_OUT', eIdx: r2, port: pr2.outPort }, HALLWAY_RETURN, `ret_e${r2}_${pr2.outPort}`);
      }
    } else {
      for (let idx = 0; idx < 3; idx++) {
        const bi = inc[idx], bj = inc[(idx + 1) % 3], bk = inc[(idx + 2) % 3];
        if (w === targetDstV && bi === targetEdgeIdx) continue;
        const ti = portOf(bi, w, 'TEST'), pj = portOf(bj, w, 'PUSH_OUT'), pk = portOf(bk, w, 'PUSH_OUT');
        const jId = makeInternalJ(`OR_w${w}_i${idx}`);
        actionEntries.push({ kind: 'EDGE_IN', eIdx: bi, port: ti.inPort, label: `OR_w${w}_b${bi}` });
        addWire({ kind: 'EDGE_OUT', eIdx: bi, port: ti.outPort }, { kind: 'J_IN', id: jId }, `w${w}_t${bi}_j`);
        addWire({ kind: 'J_OUT_A', id: jId }, { kind: 'EDGE_IN', eIdx: bj, port: pj.inPort }, `w${w}_jA_p${bj}`);
        addWire({ kind: 'J_OUT_B', id: jId }, { kind: 'EDGE_IN', eIdx: bk, port: pk.inPort }, `w${w}_jB_p${bk}`);
        addWire({ kind: 'EDGE_OUT', eIdx: bj, port: pj.outPort }, HALLWAY_RETURN, `ret_e${bj}_${pj.outPort}`);
        addWire({ kind: 'EDGE_OUT', eIdx: bk, port: pk.outPort }, HALLWAY_RETURN, `ret_e${bk}_${pk.outPort}`);
      }
    }
  }

  const tWin = portOf(targetEdgeIdx, targetDstV, 'TEST');
  actionEntries.push({ kind: 'EDGE_IN', eIdx: targetEdgeIdx, port: tWin.inPort, label: 'WIN_CHECK' });
  addWire({ kind: 'EDGE_OUT', eIdx: targetEdgeIdx, port: tWin.outPort }, GOAL_X, 'win_to_X');

  const M = actionEntries.length;
  const allJunctions = [
    ...Array.from({ length: M }, (_, m) => ({ id: `H_${m}` })),
    ...internalJunctions,
  ];
  const K = allJunctions.length;
  for (let m = 0; m < M; m++) {
    addWire({ kind: 'J_OUT_A', id: `H_${m}` }, { kind: 'J_IN', id: `H_${(m + 1) % M}` }, `hall_${m}_next`);
    addWire({ kind: 'J_OUT_B', id: `H_${m}` }, actionEntries[m], `hall_${m}_act_${actionEntries[m].label}`);
  }

  // Lemma 3 Constructive 5-Zone Embedding
  const L = logicalWires.length;
  const leftW = 3 * K + 2;
  const leftH = 6 * K + 1;
  const chanCols = 2 * L + 16;
  const chanRows = 2 * L + 16;

  const xChanAStart = leftW + 2;
  const diagX0 = xChanAStart + 2 * chanCols + 2;
  const xChanBStart = diagX0 + 9 * numE + 2;
  const W = xChanBStart + 2 * chanCols + 4;

  const yChanTopStart = leftH + 2;
  const diagY0 = yChanTopStart + 2 * chanRows + 2;
  const yChanBotStart = diagY0 + 8 * numE + 2;
  const H = yChanBotStart + 2 * chanRows + 6;

  // All background cells (including x <= 3K+1, y > 6K below Left Strip) initialized to '#'
  const grid = Array.from({ length: H }, () => Array(W).fill('#'));
  let nextXA = 0, nextXB = 0, nextYT = 0, nextYB = 0;
  const allocXA = () => xChanAStart + 2 * (nextXA++);
  const allocXB = () => xChanBStart + 2 * (nextXB++);
  const allocYT = () => yChanTopStart + 2 * (nextYT++);
  const allocYB = () => yChanBotStart + 2 * (nextYB++);

  const jMeta = new Map();
  for (let idx = 0; idx < K; idx++) {
    const i = idx + 1, ci = 3 * i - 1, yi = 6 * i - 3;
    grid[yi - 2][ci - 1] = '>';
    for (let x = ci; x < leftW; x++) grid[yi - 2][x] = '.';
    grid[yi - 1][ci - 1] = '^';
    grid[yi - 1][ci] = '<';
    grid[yi][ci - 1] = '>';
    grid[yi][ci] = '^';
    grid[yi][ci + 1] = '>';
    for (let x = ci + 2; x < leftW; x++) grid[yi][x] = '.';
    grid[yi + 1][ci - 1] = '.';
    grid[yi + 2][ci - 1] = '^';
    for (let x = ci; x < leftW; x++) grid[yi + 2][x] = '.';
    jMeta.set(allJunctions[idx].id, {
      ci, yi,
      inCoord: { x: leftW - 1, y: yi + 2, dir: 'W' },
      outACoord: { x: leftW - 1, y: yi - 2, dir: 'E' },
      outBCoord: { x: leftW - 1, y: yi, dir: 'E' },
    });
  }

  const edgePos = [];
  for (let eIdx = 0; eIdx < numE; eIdx++) {
    const gx = diagX0 + 9 * eIdx + 1;
    const gy = diagY0 + 8 * eIdx + 1;
    edgePos.push({ gx, gy });
    for (let dy = 0; dy < 6; dy++) {
      for (let dx = 0; dx < 7; dx++) grid[gy + dy][gx + dx] = EDGE_TEMPLATE[dy][dx];
    }
  }

  const arrowSet = new Set(['^', 'v', '<', '>']);
  const setCell = (x, y, ch, allowMergeArrow = false) => {
    const cur = grid[y][x];
    if (ch === '.') {
      if (cur === '#') grid[y][x] = '.';
      else if (cur === '.') return;
      else throw new Error(`Crossing collision on '${cur}' at (${x},${y})`);
    } else if (arrowSet.has(ch)) {
      if (cur === '#' || cur === '.') grid[y][x] = ch;
      else if (allowMergeArrow && cur === ch) return;
      else throw new Error(`Arrow collision '${ch}' onto '${cur}' at (${x},${y})`);
    }
  };
  const carveLine = (x1, y1, x2, y2) => {
    const dx = Math.sign(x2 - x1), dy = Math.sign(y2 - y1);
    let x = x1 + dx, y = y1 + dy;
    while (!(x === x2 && y === y2)) {
      setCell(x, y, '.');
      x += dx; y += dy;
    }
  };

  const getOutPort = (node) => {
    if (node.kind === 'J_OUT_A') return jMeta.get(node.id).outACoord;
    if (node.kind === 'J_OUT_B') return jMeta.get(node.id).outBCoord;
    const { gx, gy } = edgePos[node.eIdx];
    const p = EDGE_PORTS[node.port];
    return { x: gx + p.x, y: gy + p.y, dir: p.dir };
  };
  const canonicalDestKey = (node) =>
    node.kind === 'HALLWAY_RETURN' ? JSON.stringify({ kind: 'J_IN', id: 'H_0' }) : JSON.stringify(node);
  let goalCol = -1;
  let goalRow = -1;
  const getInPort = (dk) => {
    const node = JSON.parse(dk);
    if (node.kind === 'J_IN') return jMeta.get(node.id).inCoord;
    if (node.kind === 'GOAL_X') return { x: goalCol, y: goalRow, dir: 'S' };
    const { gx, gy } = edgePos[node.eIdx];
    const p = EDGE_PORTS[node.port];
    return { x: gx + p.x, y: gy + p.y, dir: p.dir };
  };

  const byDest = new Map();
  for (const w of logicalWires) {
    const dk = canonicalDestKey(w.to);
    if (!byDest.has(dk)) byDest.set(dk, []);
    byDest.get(dk).push(w);
  }

  // Route all non-GOAL_X wires first so goal X takes the outermost column of X_B and outermost row of Y_B
  const orderedDests = [...byDest.entries()].sort(([dkA], [dkB]) => {
    const aGoal = JSON.parse(dkA).kind === 'GOAL_X' ? 1 : 0;
    const bGoal = JSON.parse(dkB).kind === 'GOAL_X' ? 1 : 0;
    return aGoal - bGoal;
  });

  const routedWires = [];
  for (const [dk, wires] of orderedDests) {
    if (JSON.parse(dk).kind === 'GOAL_X') {
      goalCol = allocXB();
      goalRow = allocYB();
      grid[goalRow][goalCol] = 'X';
    }
    const dst = getInPort(dk);
    const mPts = wires.map(() => {
      if (dst.dir === 'W') return { x: dst.x < diagX0 ? allocXA() : allocXB(), y: dst.y };
      if (dst.dir === 'E') return { x: allocXA(), y: dst.y };
      if (dst.dir === 'S') return { x: dst.x, y: allocYT() };
      return { x: dst.x, y: allocYB() };
    });
    if (dst.dir === 'W') carveLine(Math.max(...mPts.map((p) => p.x)), dst.y, dst.x, dst.y);
    else if (dst.dir === 'E') carveLine(Math.min(...mPts.map((p) => p.x)), dst.y, dst.x, dst.y);
    else if (dst.dir === 'S') carveLine(dst.x, Math.min(...mPts.map((p) => p.y)), dst.x, dst.y);
    else carveLine(dst.x, Math.max(...mPts.map((p) => p.y)), dst.x, dst.y);

    for (let k = 0; k < wires.length; k++) {
      const w = wires[k], src = getOutPort(w.from), mp = mPts[k];
      const pts = [{ x: src.x, y: src.y }];
      const needVertArrive = dst.dir === 'E' || dst.dir === 'W';
      if (src.dir === 'E') {
        const xs = src.x < diagX0 ? allocXA() : allocXB();
        pts.push({ x: xs, y: src.y });
        if (needVertArrive) {
          const yMid = allocYT();
          pts.push({ x: xs, y: yMid }, { x: mp.x, y: yMid }, { x: mp.x, y: mp.y });
        } else {
          pts.push({ x: xs, y: mp.y }, { x: mp.x, y: mp.y });
        }
      } else if (src.dir === 'W') {
        const xs = allocXA();
        pts.push({ x: xs, y: src.y });
        if (needVertArrive) {
          const yMid = allocYT();
          pts.push({ x: xs, y: yMid }, { x: mp.x, y: yMid }, { x: mp.x, y: mp.y });
        } else {
          pts.push({ x: xs, y: mp.y }, { x: mp.x, y: mp.y });
        }
      } else {
        const ys = allocYT();
        pts.push({ x: src.x, y: ys });
        if (needVertArrive) {
          pts.push({ x: mp.x, y: ys }, { x: mp.x, y: mp.y });
        } else {
          const xMid = allocXB();
          pts.push({ x: xMid, y: ys }, { x: xMid, y: mp.y }, { x: mp.x, y: mp.y });
        }
      }
      for (let s = 0; s < pts.length - 1; s++) {
        const a = pts[s], b = pts[s + 1];
        carveLine(a.x, a.y, b.x, b.y);
        if (s > 0) {
          const outDir = b.x > a.x ? 'E' : b.x < a.x ? 'W' : b.y > a.y ? 'S' : 'N';
          setCell(a.x, a.y, DIR_ARROW[outDir], false);
        }
      }
      setCell(mp.x, mp.y, DIR_ARROW[dst.dir], true);
      routedWires.push({ w, src, dst });
    }
  }

  const foldableCols = new Set(Array.from({ length: K }, (_, idx) => 3 * (idx + 1) - 1));
  const piles = [];
  for (let y = 0; y < H; y++) piles.push([0, y]);
  for (let x = 1; x < W; x++) if (!foldableCols.has(x)) piles.push([x, 0]);

  const h0 = jMeta.get('H_0');
  const initComm = { x: h0.ci - 1, y: h0.yi + 1, dir: 'N' };
  const initCrates = Array.from({ length: numE }, (_, eIdx) => {
    const { gx, gy } = edgePos[eIdx];
    const atV = Boolean((initMask >> eIdx) & 1);
    return { x: gx + (atV ? 4 : 2), y: gy + (atV ? 4 : 2) };
  });

  return { grid: grid.map((r) => r.join('')), piles, W, H, K, L, jMeta, edgePos, initComm, initCrates, routedWires, foldableCols, goalCol, goalRow };
}

function verifyInstance(name, ncl) {
  const c = compileNCLToCityseam(ncl);
  const sim = new MinimalFragmentSim(c.grid, c.piles, 1);

  // 1. Lemma 1 exact legal folds
  const expected = [...c.foldableCols].sort((a, b) => a - b).map((col) => `x:${col}-${col + 1}`);
  assert.deepEqual(sim.allLegalSingleFolds(), expected);

  // 1b. Outermost goal X column/row exclusivity: no other wire touches goalRow or goalCol
  for (let x = 0; x < c.W; x++) {
    if (x !== c.goalCol) assert.equal(c.grid[c.goalRow][x], '#', `Non-X tile on goalRow at (${x},${c.goalRow})`);
  }

  // 2. Global Routing Verifier: every wire strictly bounce-free from src to dst
  for (const rw of c.routedWires) {
    const isGoalWire = rw.w.to.kind === 'GOAL_X';
    let cur = { x: rw.src.x, y: rw.src.y, dir: rw.src.dir };
    let arrived = false;
    for (let t = 0; t < c.W + c.H + 20; t++) {
      const r = sim.step(cur, [], []);
      assert.equal(r.bounced, false, `Unexpected bounce on wire ${rw.w.label}`);
      cur = r.comm;
      if (!isGoalWire) {
        assert.notEqual(cur.x, c.goalCol, `Non-goal wire ${rw.w.label} entered goalCol`);
        assert.notEqual(cur.y, c.goalRow, `Non-goal wire ${rw.w.label} entered goalRow`);
      }
      if (cur.x === rw.dst.x && cur.y === rw.dst.y) { arrived = true; break; }
    }
    assert.equal(arrived, true, `Wire ${rw.w.label} failed to reach destination`);
  }

  // 3. Exact NCL oracle (supports both scalar w and endpoint-specific wu/wv weights)
  const { vertices, edges, initMask, targetEdgeIdx, targetTowardV } = ncl;
  const edgeWeightAt = (i, vId) => (edges[i].u === vId ? edges[i].wu : edges[i].wv) ?? edges[i].w;
  const isNclValid = (mask) => {
    const inw = Array(vertices.length).fill(0);
    for (let i = 0; i < edges.length; i++) {
      const dst = ((mask >> i) & 1) ? edges[i].v : edges[i].u;
      inw[dst] += edgeWeightAt(i, dst);
    }
    return inw.every((x) => x >= 2);
  };
  const nclSeen = new Set([initMask]);
  const nclQ = [initMask];
  let nclSolvable = false;
  while (nclQ.length) {
    const cur = nclQ.shift();
    if (Boolean((cur >> targetEdgeIdx) & 1) === targetTowardV) { nclSolvable = true; break; }
    for (let i = 0; i < edges.length; i++) {
      const nxt = cur ^ (1 << i);
      if (isNclValid(nxt) && !nclSeen.has(nxt)) { nclSeen.add(nxt); nclQ.push(nxt); }
    }
  }

  // 4. Exhaustive Cityseam Differential BFS across all choice & crate states
  const choiceCoords = new Map();
  for (const [id, jm] of c.jMeta.entries()) choiceCoords.set(`${jm.ci - 1},${jm.yi}`, { id, ci: jm.ci });
  const getCrateKey = (crates) => edges.map((_, i) => {
    const dx = crates[i].x - c.edgePos[i].gx, dy = crates[i].y - c.edgePos[i].gy;
    if (dx === 2 && dy === 2) return 'U';
    if (dx === 4 && dy === 2) return 'M';
    if (dx === 4 && dy === 4) return 'V';
    throw new Error(`Crate ${i} escaped`);
  }).join('');
  const checkWPhys = (ck) => {
    const inw = Array(vertices.length).fill(0);
    for (let i = 0; i < edges.length; i++) {
      if (ck[i] === 'U') inw[edges[i].u] += edgeWeightAt(i, edges[i].u);
      else if (ck[i] === 'V') inw[edges[i].v] += edgeWeightAt(i, edges[i].v);
    }
    return inw.every((x) => x >= 2);
  };

  const s0 = sim.step(c.initComm, c.initCrates, []);
  const visited = new Set([`H_0|${getCrateKey(s0.crates)}`]);
  const queue = [{ choiceId: 'H_0', comm: s0.comm, crates: s0.crates }];
  let cityseamWon = false;

  while (queue.length) {
    const cur = queue.shift();
    const jm = c.jMeta.get(cur.choiceId);
    for (const foldCol of [null, jm.ci]) {
      const folds = foldCol !== null ? [{ axis: 'x', start: foldCol, end: foldCol + 1 }] : [];
      let r = sim.step(cur.comm, cur.crates, folds);
      let comm = r.comm, crates = r.crates, won = r.won;
      const localSeen = new Set();
      let outcome = 'RUN', nextChoice = null;
      for (let t = 0; t < c.W * 6 + c.H * 6; t++) {
        if (won) { outcome = 'WON'; break; }
        const ckCoord = `${comm.x},${comm.y}`;
        if (choiceCoords.has(ckCoord) && comm.dir === 'E') {
          outcome = 'CHOICE';
          nextChoice = choiceCoords.get(ckCoord).id;
          break;
        }
        const sig = `${comm.x},${comm.y},${comm.dir}|${crates.map((b) => `${b.x},${b.y}`).join(';')}`;
        if (localSeen.has(sig)) { outcome = 'TRAPPED'; break; }
        localSeen.add(sig);
        r = sim.step(comm, crates, []);
        comm = r.comm; crates = r.crates; won = r.won;
      }
      assert.notEqual(
        outcome,
        'RUN',
        `Transit from ${cur.choiceId} (fold=${foldCol}) timed out without reaching CHOICE/WON/TRAPPED`
      );
      if (outcome === 'WON') {
        cityseamWon = true;
      } else if (outcome === 'CHOICE') {
        const ck = getCrateKey(crates);
        assert.equal(checkWPhys(ck), true, 'Lemma 4 physical-weight invariant violated!');
        const key = `${nextChoice}|${ck}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ choiceId: nextChoice, comm, crates });
        }
      }
    }
  }
  assert.equal(cityseamWon, nclSolvable, `NCL differential mismatch on ${name}`);
  console.log(`[PASS] ${name}: ${c.W}x${c.H}, ${c.routedWires.length} wires verified, NCL=${nclSolvable} == ChoiceBFS=${cityseamWon} (${visited.size} decision states, 0 W_phys violations)`);
}

const foldedCrossSteps = crossCheckSimAgainstEngineJs();
console.log(`[PASS] MinimalFragmentSim step-for-step identical to real engine.js across 18 EDGE(e) cases (216 steps) + Sec 3.2 folded K=1..4 junctions & crate push (${foldedCrossSteps} steps)`);

const K4_V = ['AND', 'AND', 'AND', 'OR'];
const K4_E = [
  { u: 0, v: 1, w: 1 }, { u: 1, v: 2, w: 1 }, { u: 2, v: 0, w: 1 },
  { u: 0, v: 3, w: 2 }, { u: 1, v: 3, w: 2 }, { u: 2, v: 3, w: 2 },
];
const m0 = 0b001100;
for (let e = 0; e < 6; e++) {
  verifyInstance(`K4_3AND_1OR_e${e}`, {
    vertices: K4_V,
    edges: K4_E,
    initMask: m0,
    targetEdgeIdx: e,
    targetTowardV: !Boolean((m0 >> e) & 1),
  });
}

verifyInstance('K4_4OR_multi_step_e5', {
  vertices: ['OR', 'OR', 'OR', 'OR'],
  edges: [
    { u: 0, v: 1, w: 2 }, { u: 1, v: 2, w: 2 }, { u: 2, v: 0, w: 2 },
    { u: 0, v: 3, w: 2 }, { u: 1, v: 3, w: 2 }, { u: 2, v: 3, w: 2 },
  ],
  initMask: 0b100001,
  targetEdgeIdx: 5,
  targetTowardV: false,
});

// 6-vertex non-planar K_{3,3} mixed 4-AND + 2-OR graph (9 edges) — directly validates
// non-planar orthogonal routing + choice-level differential BFS on both solvable & unsolvable targets!
const K33_V = ['AND', 'AND', 'OR', 'AND', 'AND', 'OR'];
const K33_E = [
  { u: 0, v: 3, w: 1 }, { u: 3, v: 1, w: 1 }, { u: 1, v: 4, w: 1 }, { u: 4, v: 0, w: 1 }, // red 4-cycle on {0,1,3,4}
  { u: 0, v: 5, w: 2 }, { u: 1, v: 5, w: 2 }, // blue to OR vertex 5
  { u: 2, v: 3, w: 2 }, { u: 2, v: 4, w: 2 }, // blue from OR vertex 2
  { u: 2, v: 5, w: 2 }, // blue chord between the two OR vertices
];
// Initial valid mask: red into 0 & 1 (3->0, 3->1, 4->1, 4->0: e0=0(to 0), e1=1(to 1), e2=0(to 1), e3=1(to 0)),
// blue: 0->5(e4=1), 1->5(e5=1), 2->3(e6=1), 2->4(e7=1), 5->2(e8=0)
const k33Mask = 0b011111010;
verifyInstance('K33_4AND_2OR_solvable_e4', {
  vertices: K33_V,
  edges: K33_E,
  initMask: k33Mask,
  targetEdgeIdx: 4,
  targetTowardV: false,
});
verifyInstance('K33_4AND_2OR_multi_step_e0', {
  vertices: K33_V,
  edges: K33_E,
  initMask: k33Mask,
  targetEdgeIdx: 0,
  targetTowardV: true,
});
// Unsolvable 6-vertex K_{3,3} orientation (0b011011000):
// red: e0=0(3->0), e1=0(1->3), e2=0(4->1), e3=1(4->0);
// blue: e4=1(0->5), e5=0(5->1), e6=1(2->3), e7=1(2->4), e8=0(5->2)
// => in-weights: v0=2(e0,e3), v1=3(e2,e5), v2=2(e8), v3=3(e1,e6), v4=2(e7), v5=2(e4).
// Target e8=0(5->2) can never flip to 2->5 because e8 is the only edge entering v2.
const k33UnsatMask = 0b011011000;
verifyInstance('K33_4AND_2OR_unsolvable_e8', {
  vertices: K33_V,
  edges: K33_E,
  initMask: k33UnsatMask,
  targetEdgeIdx: 8,
  targetTowardV: true,
});

// 6-vertex 3-regular mixed AND/OR triangular prism (3-AND + 3-OR, 9 edges):
const PRISM6_V = ['AND', 'AND', 'AND', 'OR', 'OR', 'OR'];
const PRISM6_E = [
  { u: 0, v: 1, w: 1 }, { u: 1, v: 2, w: 1 }, { u: 2, v: 0, w: 1 }, // red triangle on ANDs
  { u: 0, v: 3, w: 2 }, { u: 1, v: 4, w: 2 }, { u: 2, v: 5, w: 2 }, // blue struts
  { u: 3, v: 4, w: 2 }, { u: 4, v: 5, w: 2 }, { u: 5, v: 3, w: 2 }, // blue triangle on ORs
];
const prismMask = 0b111001100;
verifyInstance('Prism6_3AND_3OR_solvable_e3', {
  vertices: PRISM6_V,
  edges: PRISM6_E,
  initMask: prismMask,
  targetEdgeIdx: 3,
  targetTowardV: false,
});

// 8-vertex 3-regular Cube graph (4-AND + 4-OR, 12 edges): verify full Lemma 3 compilation,
// Lemma 1 exact legal-fold set, and Global Routing across all wires (zero bounces, 100% arrival).
const CUBE8_V = ['AND', 'AND', 'AND', 'AND', 'OR', 'OR', 'OR', 'OR'];
const CUBE8_E = [
  { u: 0, v: 1, w: 1 }, { u: 1, v: 2, w: 1 }, { u: 2, v: 3, w: 1 }, { u: 3, v: 0, w: 1 }, // red 4-cycle
  { u: 0, v: 4, w: 2 }, { u: 1, v: 5, w: 2 }, { u: 2, v: 6, w: 2 }, { u: 3, v: 7, w: 2 }, // blue struts
  { u: 4, v: 5, w: 2 }, { u: 5, v: 6, w: 2 }, { u: 6, v: 7, w: 2 }, { u: 7, v: 4, w: 2 }, // blue 4-cycle
];
const cubeMask = 0b111101011010;
const cubeComp = compileNCLToCityseam({
  vertices: CUBE8_V,
  edges: CUBE8_E,
  initMask: cubeMask,
  targetEdgeIdx: 4,
  targetTowardV: false,
});
const cubeSim = new MinimalFragmentSim(cubeComp.grid, cubeComp.piles, 1);
const cubeExpFolds = [...cubeComp.jMeta.values()].map((j) => `x:${j.ci}-${j.ci + 1}`);
assert.deepEqual(cubeSim.allLegalSingleFolds(), cubeExpFolds, 'Cube8 Lemma 1 legal-fold mismatch');
for (const rw of cubeComp.routedWires) {
  let cur = { x: rw.src.x, y: rw.src.y, dir: rw.src.dir };
  let arrived = false;
  for (let t = 0; t < cubeComp.W * 4 + cubeComp.H * 4; t++) {
    const res = cubeSim.step(cur, [], []);
    assert.equal(res.bounced, false, `Cube8 wire ${rw.w.label} bounced at (${cur.x},${cur.y})`);
    cur = res.comm;
    if (cur.x === rw.dst.x && cur.y === rw.dst.y) { arrived = true; break; }
  }
  assert.equal(arrived, true, `Cube8 wire ${rw.w.label} failed to reach destination`);
}
console.log(`[PASS] Cube8_4AND_4OR_routing: ${cubeComp.W}x${cubeComp.H}, ${cubeComp.routedWires.length} wires verified (0 bounces, 100% arrival)`);

// Unrestricted Full-Action-Level Micro-State BFS on compiled 2-vertex 3-regular multigraph Theta_3 boards
// (allows arbitrary Stitch / Snip on ANY legal foldable column at EVERY micro-step, including mid-wire & mid-push,
//  and directly exercises both parallel edges and mixed-color endpoint weights w(e, u) != w(e, v)!)
function verifyFullActionBFS(name, ncl) {
  const c = compileNCLToCityseam(ncl);
  const sim = new MinimalFragmentSim(c.grid, c.piles, 1);
  const { vertices, edges, initMask, targetEdgeIdx, targetTowardV } = ncl;
  const edgeWeightAt = (i, vId) => (edges[i].u === vId ? edges[i].wu : edges[i].wv) ?? edges[i].w;

  // Exact NCL oracle
  const isNclValid = (mask) => {
    const inw = Array(vertices.length).fill(0);
    for (let i = 0; i < edges.length; i++) {
      const dst = ((mask >> i) & 1) ? edges[i].v : edges[i].u;
      inw[dst] += edgeWeightAt(i, dst);
    }
    return inw.every((x) => x >= 2);
  };
  const nclSeen = new Set([initMask]);
  const nclQ = [initMask];
  let nclSolvable = false;
  for (let h = 0; h < nclQ.length; h++) {
    const cur = nclQ[h];
    if (Boolean((cur >> targetEdgeIdx) & 1) === targetTowardV) { nclSolvable = true; break; }
    for (let i = 0; i < edges.length; i++) {
      const nxt = cur ^ (1 << i);
      if (isNclValid(nxt) && !nclSeen.has(nxt)) { nclSeen.add(nxt); nclQ.push(nxt); }
    }
  }

  // Unrestricted micro-step BFS over (comm, crates, foldCol) allowing Stitch/Snip/Step at EVERY state
  const legalCols = [...c.foldableCols].sort((a, b) => a - b);
  const checkStepWPhys = (crates) => {
    const inw = Array(vertices.length).fill(0);
    for (let i = 0; i < edges.length; i++) {
      const dx = crates[i].x - c.edgePos[i].gx, dy = crates[i].y - c.edgePos[i].gy;
      assert.ok(
        (dx === 2 && dy === 2) || (dx === 3 && dy === 2) || (dx === 4 && dy === 2) ||
        (dx === 4 && dy === 3) || (dx === 4 && dy === 4),
        `Crate ${i} left legal/mid-push slots: (${dx},${dy})`
      );
      if (dx === 2 && dy === 2) inw[edges[i].u] += edgeWeightAt(i, edges[i].u);
      else if (dx === 4 && dy === 4) inw[edges[i].v] += edgeWeightAt(i, edges[i].v);
    }
    return inw.every((x) => x >= 2);
  };

  const keyOf = (comm, crates, foldCol) =>
    `${comm.x},${comm.y},${comm.dir},${foldCol}|${crates.map((b) => `${b.x},${b.y}`).join(';')}`;
  const seen = new Set([keyOf(c.initComm, c.initCrates, -1)]);
  const q = [{ comm: c.initComm, crates: c.initCrates, foldCol: -1 }];
  let won = false;
  let wPhysViolations = 0;

  for (let head = 0; head < q.length; head++) {
    const cur = q[head];
    if (!checkStepWPhys(cur.crates)) wPhysViolations++;
    // 1. Step under current foldCol
    const folds = cur.foldCol !== -1 ? [{ axis: 'x', start: cur.foldCol, end: cur.foldCol + 1 }] : [];
    const r = sim.step(cur.comm, cur.crates, folds);
    if (r.won) {
      won = true;
      if (!nclSolvable) break;
    } else {
      const kStep = keyOf(r.comm, r.crates, cur.foldCol);
      if (!seen.has(kStep)) {
        seen.add(kStep);
        q.push({ comm: r.comm, crates: r.crates, foldCol: cur.foldCol });
      }
    }
    // 2. Snip or Stitch ANY legal foldable column at ANY timing
    if (cur.foldCol !== -1) {
      const kSnip = keyOf(cur.comm, cur.crates, -1);
      if (!seen.has(kSnip)) {
        seen.add(kSnip);
        q.push({ comm: cur.comm, crates: cur.crates, foldCol: -1 });
      }
    } else {
      for (const col of legalCols) {
        const kSt = keyOf(cur.comm, cur.crates, col);
        if (!seen.has(kSt)) {
          seen.add(kSt);
          q.push({ comm: cur.comm, crates: cur.crates, foldCol: col });
        }
      }
    }
  }
  assert.equal(won, nclSolvable, `Full-action BFS mismatch on ${name}`);
  assert.equal(wPhysViolations, 0, `Lemma 4 W_phys violation during unrestricted BFS on ${name}`);
  console.log(`[PASS] ${name} (UNRESTRICTED full-action BFS): ${c.W}x${c.H}, ${seen.size} micro-states, NCL=${nclSolvable} == FullBFS=${won}, 0 W_phys violations`);
}

// Theta_3 (2 AND vertices, parallel edges + mixed-color endpoint weights: e0 red@0/blue@1, e1 red@0/red@1, e2 blue@0/red@1)
// initMask = 0b010: e0->0 (w=1), e1->1 (w=1), e2->0 (w=2) => inw(0)=3, inw(1)=1? Wait: make both >= 2!
// e0(wu=1,wv=2)->1 (inw1+=2), e1(wu=1,wv=1)->0 (inw0+=1), e2(wu=2,wv=1)->0 (inw0+=2) => inw(0)=3, inw(1)=2 (valid, UNSAT for flipping e0->0!)
verifyFullActionBFS('Theta3_2AND_mixed_endpoints_UNSAT', {
  vertices: ['AND', 'AND'],
  edges: [
    { u: 0, v: 1, wu: 1, wv: 2 },
    { u: 0, v: 1, wu: 1, wv: 1 },
    { u: 0, v: 1, wu: 2, wv: 1 },
  ],
  initMask: 0b001,
  targetEdgeIdx: 0,
  targetTowardV: false,
});

// Theta_3 (2 OR vertices, 3 blue parallel edges): e0->0, e1->0, e2->1 => inw(0)=4, inw(1)=2; target e2->0 is SAT (flip e0->1 first, then e2->0)
verifyFullActionBFS('Theta3_2OR_parallel_SAT', {
  vertices: ['OR', 'OR'],
  edges: [
    { u: 0, v: 1, w: 2 },
    { u: 0, v: 1, w: 2 },
    { u: 0, v: 1, w: 2 },
  ],
  initMask: 0b100,
  targetEdgeIdx: 2,
  targetTowardV: false,
});
