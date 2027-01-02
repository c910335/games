/**
 * Mechanized verification of Theorem 3 Part 1 (unbounded seams, no Metro)
 * and Theorem 3 Part 3 (unbounded seams, constant-count Metro |M| <= 3)
 * against brute-force enumeration and multi-step BFS on cityseam/src/engine.js.
 */
import assert from 'node:assert/strict';
import { createLevelState, applyStep, applyStitch, applySnip } from '../../src/engine.js';

const INF = Infinity;
const ARROW = { '^': 'N', 'v': 'S', '<': 'W', '>': 'E' };
const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };

function makeLineFolder(locked, preFolds) {
  const n = locked.length;
  const lockPref = new Int32Array(n + 1);
  for (let t = 0; t < n; t++) lockPref[t + 1] = lockPref[t] + (locked[t] ? 1 : 0);
  const covArr = new Uint8Array(n);
  const sortedPre = [...preFolds].sort((p, q) => p[0] - q[0]);
  for (const [s, e] of sortedPre) {
    for (let t = Math.max(0, s); t < Math.min(n, e); t++) covArr[t] = 1;
  }
  const isCov = (i) => i >= 0 && i < n && covArr[i] === 1;
  const fold = (a, b) => {
    if (isCov(a) || isCov(b)) return INF;
    let cost = 0;
    let cur = a + 1;
    for (let idx = 0; idx < sortedPre.length; idx++) {
      const [s, e] = sortedPre[idx];
      if (e <= a + 1) continue;
      if (s >= b) break;
      if (s < a + 1 || e > b) return INF;
      if (lockPref[s] - lockPref[cur] > 0) return INF;
      cost += Math.ceil((s - cur) / 2);
      cur = e;
    }
    if (lockPref[b] - lockPref[cur] > 0) return INF;
    cost += Math.ceil((b - cur) / 2);
    return cost;
  };
  return { isCov, fold };
}

function lineMovesWithPre(L, locked, p, preFolds) {
  const n = L.length;
  const { isCov, fold } = makeLineFolder(locked, preFolds);
  if (isCov(p)) return { forward: new Map(), bounceStay: INF, bounceBack: new Map() };

  const blockF = (i) => {
    let v = fold(i, n);
    for (let w = i + 1; w < n; w++) if (!isCov(w) && L[w] === '#') v = Math.min(v, fold(i, w));
    return v;
  };
  const blockB = (i) => {
    let v = fold(-1, i);
    for (let w = i - 1; w >= 0; w--) if (!isCov(w) && L[w] === '#') v = Math.min(v, fold(w, i));
    return v;
  };
  const bad = (c) => c === '#' || c === '=' || c === 'O';

  const fwd = (Ln, cov, f, i, blockFn) => {
    const res = new Map();
    const upd = (q, c) => { if (c < (res.get(q) ?? INF)) res.set(q, c); };
    const N = Ln.length;
    const dp = new Array(N).fill(INF);
    for (let j = i + 1; j < N; j++) {
      if (cov(j) || Ln[j] !== '=') continue;
      let v = f(i, j);
      for (let k = i + 1; k < j; k++) if (!cov(k) && Ln[k] === '=') v = Math.min(v, dp[k] + f(k, j));
      dp[j] = v;
    }
    for (let q = i + 1; q < N; q++) {
      if (cov(q)) continue;
      if (!bad(Ln[q])) {
        let v = f(i, q);
        for (let j = i + 1; j < q; j++) if (!cov(j) && Ln[j] === '=') v = Math.min(v, dp[j] + f(j, q));
        upd(q, v);
      } else if (Ln[q] === '=') {
        upd(q, dp[q] + blockFn(q));
      }
    }
    return res;
  };

  const forward = fwd(L, isCov, fold, p, blockF);

  const R = [...L].reverse();
  const lockedR = [...locked].reverse();
  const preR = preFolds.map(([s, e]) => [n - e, n - s]);
  const { isCov: isCovR, fold: foldR } = makeLineFolder(lockedR, preR);
  const blockFR = (i) => {
    let v = foldR(i, n);
    for (let w = i + 1; w < n; w++) if (!isCovR(w) && R[w] === '#') v = Math.min(v, foldR(i, w));
    return v;
  };
  const backRaw = fwd(R, isCovR, foldR, n - 1 - p, blockFR);
  const backward = new Map([...backRaw].map(([q, c]) => [n - 1 - q, c]));
  const bF = blockF(p);
  return {
    forward,
    bounceStay: bF + blockB(p),
    bounceBack: new Map([...backward].map(([q, c]) => [q, bF + c])),
  };
}

function dpPart1Successors(grid, colLocked, rowLocked, x, y, d) {
  const out = new Map();
  const add = (nx, ny, nd, c) => {
    if (c === INF) return;
    const t = grid[ny][nx];
    if (ARROW[t]) nd = ARROW[t];
    const k = `${nx},${ny},${nd}`;
    if (c < (out.get(k) ?? INF)) out.set(k, c);
  };
  let L, locked, p, toXY;
  if (d === 'E' || d === 'W') {
    L = [...grid[y]]; locked = colLocked; p = x; toXY = (i) => [i, y];
  } else {
    L = grid.map((r) => r[x]); locked = rowLocked; p = y; toXY = (i) => [x, i];
  }
  const rev = d === 'W' || d === 'N';
  if (rev) {
    L = L.reverse();
    locked = [...locked].reverse();
    p = L.length - 1 - p;
    const n = L.length;
    const f0 = toXY;
    toXY = (i) => f0(n - 1 - i);
  }
  const r = lineMovesWithPre(L, locked, p, []);
  for (const [q, c] of r.forward) add(...toXY(q), d, c);
  add(...toXY(p), OPP[d], r.bounceStay);
  for (const [q, c] of r.bounceBack) add(...toXY(q), OPP[d], c);
  return out;
}

function axisSets(size, lockedIdx) {
  const out = [];
  const rec = (i, acc) => {
    if (i >= size) { out.push(acc.slice()); return; }
    rec(i + 1, acc);
    for (const w of [1, 2]) {
      if (i + w > size) continue;
      let ok = true;
      for (let t = i; t < i + w; t++) if (lockedIdx[t]) ok = false;
      if (!ok) continue;
      acc.push([i, i + w]);
      rec(i + w, acc);
      acc.pop();
    }
  };
  rec(0, []);
  return out.filter((s) => s.reduce((a, [p, q]) => a + q - p, 0) < size);
}

// ---------- Verify Theorem 3 Part 1 ----------
function verifyPart1() {
  let seed = 20261229;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const TILES = ['.', '.', '.', '.', '.', '.', '#', '#', '#', 'O', 'O', '^', 'v', '<', '>', '=', '=', '=', '=', 'X'];

  let pairs = 0;
  for (let b = 0; b < 150; b++) {
    const W = 4 + Math.floor(rand() * 3), H = 4 + Math.floor(rand() * 2);
    const grid = Array.from({ length: H }, () => Array.from({ length: W }, () => pick(TILES)).join(''));
    const piles = [], girders = [];
    for (let t = 0; t < Math.floor(rand() * 3); t++) piles.push([Math.floor(rand() * W), Math.floor(rand() * H)]);
    for (let t = 0; t < Math.floor(rand() * 3); t++) girders.push([rand() < 0.5 ? 'x' : 'y', Math.floor(rand() * W), Math.floor(rand() * H)]);
    const base = createLevelState({ grid, piles, girders, spools: 99, entities: [] });
    const colLocked = Array(W).fill(false), rowLocked = Array(H).fill(false);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = base.tiles[y][x];
        if (c.pile || c.girder === 'x') colLocked[x] = true;
        if (c.pile || c.girder === 'y') rowLocked[y] = true;
      }
    }
    const cs = axisSets(W, colLocked), rs = axisSets(H, rowLocked);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if ('#O'.includes(grid[y][x])) continue;
        for (const d of ['N', 'S', 'E', 'W']) {
          const brute = new Map();
          for (const c of cs) {
            if (c.some(([a, bb]) => x >= a && x < bb)) continue;
            for (const r of rs) {
              if (r.some(([a, bb]) => y >= a && y < bb)) continue;
              const s = createLevelState({ grid, piles, girders, spools: 99, entities: [{ type: 'commuter', x, y, dir: d }] });
              s.pleats = [
                ...c.map(([a, bb], i) => ({ id: i + 1, axis: 'x', start: a, end: bb })),
                ...r.map(([a, bb], i) => ({ id: 100 + i, axis: 'y', start: a, end: bb })),
              ];
              const t = applyStep(s);
              if (t.status === 'lost') continue;
              const e = t.entities[0];
              const k = `${e.x},${e.y},${e.dir}`;
              const cost = c.length + r.length;
              if (cost < (brute.get(k) ?? INF)) brute.set(k, cost);
            }
          }
          const dp = dpPart1Successors(grid, colLocked, rowLocked, x, y, d);
          const self = `${x},${y},${d}`;
          brute.delete(self);
          dp.delete(self);
          const keys = new Set([...brute.keys(), ...dp.keys()]);
          for (const k of keys) {
            pairs++;
            assert.equal(dp.get(k), brute.get(k), `Part 1 mismatch on board ${b} ${self}->${k}`);
          }
        }
      }
    }
  }
  console.log(`[PASS] Theorem 3 Part 1: 150 random boards, ${pairs} (state,successor) pairs vs real engine.js, 0 mismatches`);
}

// ---------- Verify Theorem 3 Part 3 (Constant-count Metro |M| <= 3, unbounded S) ----------
function solvePart3(grid, colLocked, rowLocked, S, startEnt) {
  const H = grid.length, W = grid[0].length;
  const metros = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[y][x] === 'M') metros.push({ x, y });

  const coveringChoices = (idx, size, lockedArr, forbiddenIndices) => {
    const out = [];
    for (const [s, e] of [[idx, idx + 1], [idx - 1, idx + 1], [idx, idx + 2]]) {
      if (s < 0 || e > size) continue;
      let ok = true;
      for (let t = s; t < e; t++) if (lockedArr[t] || forbiddenIndices.has(t)) ok = false;
      if (ok) out.push([s, e]);
    }
    return out;
  };

  const addIfDisjoint = (list, cand) => {
    for (const [s, e] of list) {
      if (s === cand[0] && e === cand[1]) return list; // deduplicate identical fold
      if (!(cand[1] <= s || cand[0] >= e)) return null; // overlapping
    }
    return [...list, cand];
  };

  const succOf = (x, y, d) => {
    const edges = new Set();
    const tryAdd = (nx, ny, nd, cost) => {
      if (cost <= S) {
        const t = grid[ny][nx];
        const fd = ARROW[t] || nd;
        edges.add(`${nx},${ny},${fd}`);
      }
    };

    const horiz = d === 'E' || d === 'W';
    const rev = d === 'W' || d === 'N';
    const lineSize = horiz ? W : H;
    const orthoSize = horiz ? H : W;
    const lineLocked = horiz ? colLocked : rowLocked;
    const orthoLocked = horiz ? rowLocked : colLocked;
    const lineL = horiz ? [...grid[y]] : grid.map((r) => r[x]);
    const pRaw = horiz ? x : y;
    const orthoPos = horiz ? y : x;
    const toXY = horiz ? (i) => [i, y] : (i) => [x, i];

    const runLineDP = (lockedMod, preLine) => {
      let L = [...lineL], lk = [...lockedMod], p = pRaw, pre = preLine.map((z) => [...z]);
      if (rev) {
        L.reverse();
        lk.reverse();
        p = lineSize - 1 - p;
        pre = pre.map(([s, e]) => [lineSize - e, lineSize - s]);
      }
      const r = lineMovesWithPre(L, lk, p, pre);
      const unrev = (q) => (rev ? lineSize - 1 - q : q);
      const fwd = new Map([...r.forward].map(([q, c]) => [unrev(q), c]));
      const bck = new Map([...r.bounceBack].map(([q, c]) => [unrev(q), c]));
      return { fwd, bck, stay: r.bounceStay };
    };

    // 1. Non-metro landings & stationary bounces verbatim from Part 1
    const baseR = runLineDP(lineLocked, []);
    tryAdd(x, y, OPP[d], baseR.stay);
    for (const [q, c] of baseR.fwd) {
      const [nx, ny] = toXY(q);
      if (grid[ny][nx] !== 'M') tryAdd(nx, ny, d, c);
    }
    for (const [q, c] of baseR.bck) {
      const [nx, ny] = toXY(q);
      if (grid[ny][nx] !== 'M') tryAdd(nx, ny, OPP[d], c);
    }

    // 2. Displaced landings onto any metro M_a on the commuter's movement line
    for (let aIdx = 0; aIdx < metros.length; aIdx++) {
      const ma = metros[aIdx];
      const onLine = horiz ? ma.y === y && ma.x !== x : ma.x === x && ma.y !== y;
      if (!onLine) continue;
      const maLinePos = horiz ? ma.x : ma.y;

      // Branch over the c outcomes: stay at M_a (bIdx = -1) or warp to M_b (bIdx != aIdx)
      for (let bIdx = -1; bIdx < metros.length; bIdx++) {
        if (bIdx === aIdx) continue;
        const mb = bIdx >= 0 ? metros[bIdx] : null;
        const mustFold = [];
        for (let j = 0; j < metros.length; j++) {
          if (j === aIdx) continue;
          if (bIdx === -1 || j < bIdx) mustFold.push(metros[j]);
        }

        const forbidLine = new Set([pRaw, maLinePos]);
        const forbidOrtho = new Set([orthoPos]);
        const lockedMod = [...lineLocked];
        if (mb) {
          const mbLine = horiz ? mb.x : mb.y;
          const mbOrtho = horiz ? mb.y : mb.x;
          forbidLine.add(mbLine);
          forbidOrtho.add(mbOrtho);
          lockedMod[mbLine] = true;
        }

        const dfs = (idx, preLine, preOrtho) => {
          if (idx === mustFold.length) {
            const baseCost = preLine.length + preOrtho.length;
            if (baseCost > S) return;
            const res = runLineDP(lockedMod, preLine);
            const destX = mb ? mb.x : ma.x;
            const destY = mb ? mb.y : ma.y;
            const cFwd = res.fwd.get(maLinePos);
            if (cFwd !== undefined && baseCost + cFwd <= S) tryAdd(destX, destY, d, baseCost + cFwd);
            const cBck = res.bck.get(maLinePos);
            if (cBck !== undefined && baseCost + cBck <= S) tryAdd(destX, destY, OPP[d], baseCost + cBck);
            return;
          }
          const mj = mustFold[idx];
          const mjLine = horiz ? mj.x : mj.y;
          const mjOrtho = horiz ? mj.y : mj.x;
          // At most 3 folds on line axis + 3 folds on orthogonal axis = 6 choices!
          for (const fl of coveringChoices(mjLine, lineSize, lockedMod, forbidLine)) {
            const nl = addIfDisjoint(preLine, fl);
            if (nl) dfs(idx + 1, nl, preOrtho);
          }
          for (const fo of coveringChoices(mjOrtho, orthoSize, orthoLocked, forbidOrtho)) {
            const no = addIfDisjoint(preOrtho, fo);
            if (no) dfs(idx + 1, preLine, no);
          }
        };
        dfs(0, [], []);
      }
    }
    return edges;
  };

  if (grid[startEnt.y][startEnt.x] === 'X') return true;
  const k0 = `${startEnt.x},${startEnt.y},${startEnt.dir}`;
  const seen = new Set([k0]);
  const q = [k0];
  while (q.length) {
    const cur = q.shift();
    const [sx, sy, sd] = cur.split(',');
    for (const nxt of succOf(Number(sx), Number(sy), sd)) {
      const [nx, ny] = nxt.split(',');
      if (grid[Number(ny)][Number(nx)] === 'X') return true;
      if (!seen.has(nxt)) {
        seen.add(nxt);
        q.push(nxt);
      }
    }
  }
  return false;
}

function verifyPart3() {
  let seed = 424242;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const TILES = ['.', '.', '.', '.', '#', '#', 'O', '^', 'v', '<', '>', '=', '='];

  let yesCnt = 0, noCnt = 0;
  for (let b = 0; b < 60; b++) {
    const W = 5, H = 4;
    const gridArr = Array.from({ length: H }, () => Array.from({ length: W }, () => pick(TILES)));
    const sx = Math.floor(rand() * W), sy = Math.floor(rand() * H);
    let gx = Math.floor(rand() * W), gy = Math.floor(rand() * H);
    while (gx === sx && gy === sy) { gx = Math.floor(rand() * W); gy = Math.floor(rand() * H); }
    gridArr[sy][sx] = '.';
    gridArr[gy][gx] = 'X';
    // Place 0..3 Metro stations
    const mCnt = b % 4;
    for (let m = 0; m < mCnt; m++) {
      const mx = Math.floor(rand() * W), my = Math.floor(rand() * H);
      if ((mx !== sx || my !== sy) && (mx !== gx || my !== gy)) gridArr[my][mx] = 'M';
    }
    const grid = gridArr.map((r) => r.join(''));
    const piles = [], girders = [];
    if (rand() < 0.6) piles.push([Math.floor(rand() * W), Math.floor(rand() * H)]);
    if (rand() < 0.6) girders.push([rand() < 0.5 ? 'x' : 'y', Math.floor(rand() * W), Math.floor(rand() * H)]);
    const S = 1 + Math.floor(rand() * 3);
    const sDir = pick(['N', 'S', 'E', 'W']);

    const base = createLevelState({ grid, piles, girders, spools: S, entities: [] });
    const colLocked = Array(W).fill(false), rowLocked = Array(H).fill(false);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = base.tiles[y][x];
        if (c.pile || c.girder === 'x') colLocked[x] = true;
        if (c.pile || c.girder === 'y') rowLocked[y] = true;
      }
    }

    // Brute-force multi-step engine BFS
    const cs = axisSets(W, colLocked), rs = axisSets(H, rowLocked);
    const foldSets = [];
    for (const c of cs) {
      for (const r of rs) {
        if (c.length + r.length <= S) {
          foldSets.push([
            ...c.map(([a, bb], i) => ({ id: i + 1, axis: 'x', start: a, end: bb })),
            ...r.map(([a, bb], i) => ({ id: 100 + i, axis: 'y', start: a, end: bb })),
          ]);
        }
      }
    }
    const k0 = `${sx},${sy},${sDir}`;
    const seen = new Set([k0]);
    const q = [{ x: sx, y: sy, dir: sDir }];
    let bruteWon = false;
    while (q.length && !bruteWon) {
      const e = q.shift();
      for (const P of foldSets) {
        const st = createLevelState({ grid, piles, girders, spools: S, entities: [{ type: 'commuter', ...e }] });
        st.pleats = P;
        const nxt = applyStep(st);
        if (nxt.status === 'won') { bruteWon = true; break; }
        if (nxt.status !== 'playing') continue;
        const ne = nxt.entities[0];
        const nk = `${ne.x},${ne.y},${ne.dir}`;
        if (!seen.has(nk)) { seen.add(nk); q.push({ x: ne.x, y: ne.y, dir: ne.dir }); }
      }
    }

    const dpWon = solvePart3(grid, colLocked, rowLocked, S, { x: sx, y: sy, dir: sDir });
    assert.equal(dpWon, bruteWon, `Part 3 mismatch on board ${b} (mCnt=${mCnt}, S=${S})`);
    if (dpWon) yesCnt++; else noCnt++;
  }
  console.log(`[PASS] Theorem 3 Part 3 (constant-Metro |M|<=3): 60 random multi-step boards (${yesCnt} YES / ${noCnt} NO) vs real engine.js BFS, 0 mismatches`);
}

function verifyPart2() {
  // Theorem 3 Part 2: fixed constant S = O(1) with many Metro stations (|M| up to 5)
  // Enumerate all valid fold sets of size <= S on each state (x, y, d) and BFS the transition graph.
  let seed = 20261230;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];
  const TILES = ['.', '.', '.', '#', '#', 'O', '^', 'v', '<', '>', '='];

  let yesCnt = 0, noCnt = 0;
  for (let b = 0; b < 40; b++) {
    const W = 5, H = 4;
    const gridArr = Array.from({ length: H }, () => Array.from({ length: W }, () => pick(TILES)));
    const sx = Math.floor(rand() * W), sy = Math.floor(rand() * H);
    let gx = Math.floor(rand() * W), gy = Math.floor(rand() * H);
    while (gx === sx && gy === sy) { gx = Math.floor(rand() * W); gy = Math.floor(rand() * H); }
    gridArr[sy][sx] = '.';
    gridArr[gy][gx] = 'X';
    // Place 4..5 Metro stations (testing multi-station regime beyond Part 3's |M|<=3)
    const mTarget = 4 + (b % 2);
    let placed = 0;
    for (let tries = 0; tries < 40 && placed < mTarget; tries++) {
      const mx = Math.floor(rand() * W), my = Math.floor(rand() * H);
      if ((mx !== sx || my !== sy) && (mx !== gx || my !== gy) && gridArr[my][mx] !== 'M') {
        gridArr[my][mx] = 'M';
        placed++;
      }
    }
    const grid = gridArr.map((r) => r.join(''));
    const piles = [], girders = [];
    if (rand() < 0.6) piles.push([Math.floor(rand() * W), Math.floor(rand() * H)]);
    if (rand() < 0.6) girders.push([rand() < 0.5 ? 'x' : 'y', Math.floor(rand() * W), Math.floor(rand() * H)]);
    const S = 1 + (b % 2); // Fixed constant S in {1, 2}
    const sDir = pick(['N', 'S', 'E', 'W']);

    // Build all legal single width-<=2 folds on the board
    const base = createLevelState({ grid, piles, girders, spools: S, entities: [] });
    const colLocked = Array(W).fill(false), rowLocked = Array(H).fill(false);
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const c = base.tiles[y][x];
        if (c.pile || c.girder === 'x') colLocked[x] = true;
        if (c.pile || c.girder === 'y') rowLocked[y] = true;
      }
    }
    const singleFolds = [];
    for (let a = 0; a < W; a++) {
      for (let len = 1; len <= 2 && a + len <= W; len++) {
        if (W - len < 1) continue;
        let ok = true;
        for (let k = a; k < a + len; k++) if (colLocked[k]) ok = false;
        if (ok) singleFolds.push({ axis: 'x', start: a, end: a + len });
      }
    }
    for (let a = 0; a < H; a++) {
      for (let len = 1; len <= 2 && a + len <= H; len++) {
        if (H - len < 1) continue;
        let ok = true;
        for (let k = a; k < a + len; k++) if (rowLocked[k]) ok = false;
        if (ok) singleFolds.push({ axis: 'y', start: a, end: a + len });
      }
    }
    // Theorem 3 Part 2 polynomial-size fold-set enumeration (size <= S)
    const foldSets = [[]];
    for (let i = 0; i < singleFolds.length; i++) {
      foldSets.push([{ id: 1, ...singleFolds[i] }]);
      if (S >= 2) {
        for (let j = i + 1; j < singleFolds.length; j++) {
          const f1 = singleFolds[i], f2 = singleFolds[j];
          if (f1.axis === f2.axis) {
            if (Math.max(f1.start, f2.start) < Math.min(f1.end, f2.end)) continue;
            const totalLen = (f1.end - f1.start) + (f2.end - f2.start);
            if ((f1.axis === 'x' ? W : H) - totalLen < 1) continue;
          }
          foldSets.push([{ id: 1, ...f1 }, { id: 2, ...f2 }]);
        }
      }
    }

    // Part 2 algorithm: build 4WH transition graph via foldSets and BFS
    const seen = new Set([`${sx},${sy},${sDir}`]);
    const q = [{ x: sx, y: sy, dir: sDir }];
    let part2Won = false;
    for (let h = 0; h < q.length && !part2Won; h++) {
      const e = q[h];
      for (const P of foldSets) {
        const st = createLevelState({ grid, piles, girders, spools: S, entities: [{ type: 'commuter', ...e }] });
        st.pleats = P;
        const nxt = applyStep(st);
        if (nxt.status === 'won') { part2Won = true; break; }
        if (nxt.status !== 'playing') continue;
        const ne = nxt.entities[0];
        const nk = `${ne.x},${ne.y},${ne.dir}`;
        if (!seen.has(nk)) { seen.add(nk); q.push({ x: ne.x, y: ne.y, dir: ne.dir }); }
      }
    }

    // Independent oracle: full action-level BFS over Stitch/Snip/Step on real engine.js!
    const sInit = createLevelState({ grid, piles, girders, spools: S, entities: [{ type: 'commuter', x: sx, y: sy, dir: sDir }] });
    const canonP = (pl) => pl.map((p) => `${p.axis}:${p.start}-${p.end}`).sort().join(';');
    const engKey = (st) => `${st.entities[0].x},${st.entities[0].y},${st.entities[0].dir}|${canonP(st.pleats)}`;
    const eSeen = new Set([engKey(sInit)]);
    const eQ = [sInit];
    let engWon = false;
    for (let h = 0; h < eQ.length && !engWon; h++) {
      const cur = eQ[h];
      const nexts = [applyStep(cur)];
      for (const p of cur.pleats) {
        const r = applySnip(cur, p.id);
        if (r.ok) nexts.push(r.state);
      }
      if (cur.pleats.length < S) {
        for (const f of singleFolds) {
          const r = applyStitch(cur, f.axis, f.start, f.end);
          if (r.ok) nexts.push(r.state);
        }
      }
      for (const ns of nexts) {
        if (ns.status === 'won') { engWon = true; break; }
        if (ns.status !== 'playing') continue;
        const k = engKey(ns);
        if (!eSeen.has(k)) { eSeen.add(k); eQ.push(ns); }
      }
    }
    assert.equal(part2Won, engWon, `Part 2 mismatch on board ${b} (S=${S}, |M|=${placed})`);
    if (part2Won) yesCnt++; else noCnt++;
  }
  console.log(`[PASS] Theorem 3 Part 2 (fixed S in {1,2}, |M| in {4,5}): 40 random multi-step boards (${yesCnt} YES / ${noCnt} NO) vs full Stitch/Snip/Step engine.js BFS, 0 mismatches`);
}

verifyPart1();
verifyPart2();
verifyPart3();
