/**
 * Mechanized verification of Lemma 1 (K=1..4 choice junctions),
 * Lemma 2 (EDGE(e) 18 transitions), and Figure 4 (14x11 end-to-end showcase board)
 * directly against cityseam/src/engine.js.
 */
import assert from 'node:assert/strict';
import {
  createLevelState,
  applyStep,
  applyStitch,
  applySnip,
  validatePleat,
} from '../../src/engine.js';

const EDGE_GRID = [
  '##^^v##',
  '.>v.v##',
  '.>.^.<.',
  '####>>.',
  '..<>.##',
  '###^^##',
];

function verifyLemma1() {
  for (const K of [1, 2, 3, 4]) {
    const W = 3 * K + 6;
    const H = 6 * K + 3; // includes 2 extra '#'-filled rows y > 6K below Left Strip
    const g = Array.from({ length: H }, () => Array(W).fill('#'));
    const c = (i) => 3 * i - 1;
    const yy = (i) => 6 * i - 3;
    for (let i = 1; i <= K; i++) {
      const ci = c(i), yi = yy(i);
      g[yi - 2][ci - 1] = '>';
      for (let x = ci; x < W; x++) g[yi - 2][x] = '.';
      g[yi - 1][ci - 1] = '^';
      g[yi - 1][ci] = '<';
      g[yi][ci - 1] = '>';
      g[yi][ci] = '^';
      g[yi][ci + 1] = '>';
      for (let x = ci + 2; x < W; x++) g[yi][x] = '.';
      g[yi + 1][ci - 1] = '.';
      g[yi + 2][ci - 1] = '^';
      for (let x = ci; x < W; x++) g[yi + 2][x] = '.';
    }
    const jCols = new Set(Array.from({ length: K }, (_, i) => c(i + 1)));
    const piles = [];
    for (let y = 0; y < H; y++) piles.push([0, y]);
    for (let x = 0; x < W; x++) if (!jCols.has(x)) piles.push([x, 0]);
    const grid = g.map((r) => r.join(''));

    const base = createLevelState({
      grid,
      piles,
      spools: 1,
      entities: [{ type: 'commuter', x: W - 1, y: 1, dir: 'W' }],
    });
    const legal = [];
    for (const ax of ['x', 'y']) {
      const lim = ax === 'x' ? W : H;
      for (let a = 0; a < lim; a++) {
        for (const w of [1, 2]) {
          if (validatePleat(base, ax, a, a + w).ok) legal.push(`${ax}[${a},${a + w})`);
        }
      }
    }
    const expected = Array.from({ length: K }, (_, i) => `x[${c(i + 1)},${c(i + 1) + 1})`);
    assert.deepEqual(legal, expected, `Lemma 1 legal folds mismatch for K=${K}`);

    for (let i = 1; i <= K; i++) {
      const start = createLevelState({
        grid,
        piles,
        spools: 1,
        entities: [{ type: 'commuter', x: W - 1, y: yy(i) + 2, dir: 'W' }],
      });
      const key = (s) => {
        const cm = s.entities[0];
        return `${cm.x},${cm.y},${cm.dir}|${s.pleats.map((p) => `${p.axis}${p.start}`).join(';')}`;
      };
      const seen = new Set([key(start)]);
      let q = [start];
      const outcomes = new Set();
      while (q.length) {
        const nq = [];
        for (const s of q) {
          const cm = s.entities[0];
          if (cm.x >= 3 * K + 2 && cm.dir === 'E') {
            const yi = yy(i);
            outcomes.add(cm.y === yi - 2 ? `A${i}` : cm.y === yi ? `B${i}` : `OTHER(y=${cm.y})`);
            continue;
          }
          const succ = [applyStep(s)];
          for (const p of s.pleats) succ.push(applySnip(s, p.id).state);
          for (let a = 0; a < W; a++) {
            for (const w of [1, 2]) {
              const r = applyStitch(s, 'x', a, a + w);
              if (r.ok) succ.push(r.state);
            }
          }
          for (const t of succ) {
            const k = key(t);
            if (!seen.has(k)) {
              seen.add(k);
              nq.push(t);
            }
          }
        }
        q = nq;
      }
      assert.deepEqual([...outcomes].sort(), [`A${i}`, `B${i}`], `Lemma 1 J_${i} outcomes`);
    }
  }
  console.log('[PASS] Lemma 1: K=1..4 exact legal folds & zero cross-talk ({A_i, B_i} only)');
}

function verifyLemma2() {
  const U = [2, 2], M = [4, 2], V = [4, 4];
  const OX = 2, OY = 2;
  const build = (crate) => {
    const W = 7 + 2 * OX, H = 6 + 2 * OY;
    const grid = [];
    for (let y = 0; y < H; y++) {
      let row = '';
      for (let x = 0; x < W; x++) {
        const gx = x - OX, gy = y - OY;
        row += gx >= 0 && gx < 7 && gy >= 0 && gy < 6 ? EDGE_GRID[gy][gx] : '.';
      }
      grid.push(row);
    }
    const piles = [];
    for (let y = 0; y < H; y++) piles.push([0, y]);
    for (let x = 0; x < W; x++) piles.push([x, 0]);
    return { grid, piles, spools: 1, entities: [{ type: 'crate', x: crate[0] + OX, y: crate[1] + OY }] };
  };

  const ports = {
    TEST_U: { x: -1, y: 1, dir: 'E' },
    TEST_V: { x: 3, y: 6, dir: 'N' },
    PUSH_U_TO_M: { x: -1, y: 2, dir: 'E' },
    PUSH_M_TO_U: { x: 7, y: 2, dir: 'W' },
    PUSH_M_TO_V: { x: 4, y: -1, dir: 'S' },
    PUSH_V_TO_M: { x: 4, y: 6, dir: 'N' },
  };
  const expected = {
    TEST_U: { U: 'exit(2,-1)N->U', M: 'TRAP->M', V: 'TRAP->V' },
    TEST_V: { U: 'TRAP->U', M: 'TRAP->M', V: 'exit(-1,4)W->V' },
    PUSH_U_TO_M: { U: 'exit(3,-1)N->M', M: 'exit(3,-1)N->M', V: 'exit(3,-1)N->V' },
    PUSH_M_TO_U: { U: 'exit(3,-1)N->U', M: 'exit(3,-1)N->U', V: 'exit(3,-1)N->V' },
    PUSH_M_TO_V: { U: 'exit(7,3)E->U', M: 'exit(7,3)E->V', V: 'exit(7,3)E->V' },
    PUSH_V_TO_M: { U: 'exit(7,3)E->U', M: 'exit(7,3)E->M', V: 'exit(7,3)E->M' },
  };
  const label = (c) =>
    c[0] === 2 && c[1] === 2 ? 'U' : c[0] === 4 && c[1] === 2 ? 'M' : c[0] === 4 && c[1] === 4 ? 'V' : `?(${c})`;

  for (const [pn, p] of Object.entries(ports)) {
    for (const [cn, c] of [['U', U], ['M', M], ['V', V]]) {
      const def = build(c);
      def.entities.unshift({ type: 'commuter', x: p.x + OX, y: p.y + OY, dir: p.dir });
      let s = createLevelState(def);
      const seen = new Set();
      let got = null;
      for (let t = 0; t < 60; t++) {
        s = applyStep(s);
        const cm = s.entities[0], cr = s.entities[1];
        const gx = cm.x - OX, gy = cm.y - OY;
        if (gx < 0 || gx > 6 || gy < 0 || gy > 5) {
          got = `exit(${gx},${gy})${cm.dir}->${label([cr.x - OX, cr.y - OY])}`;
          break;
        }
        const k = `${cm.x},${cm.y},${cm.dir},${cr.x},${cr.y}`;
        if (seen.has(k)) {
          got = `TRAP->${label([cr.x - OX, cr.y - OY])}`;
          break;
        }
        seen.add(k);
      }
      assert.equal(got, expected[pn][cn], `Lemma 2 mismatch on ${pn} x ${cn}`);
    }
  }
  console.log('[PASS] Lemma 2: all 18/18 EDGE(e) transitions match specification table exactly');
}

function verifyFigure4() {
  const F4 = [
    '##############',
    '########>>>>v#',
    '#>...v#X^v##.#',
    '#^<##>>v.v##.#',
    '#>^>..>.^.<#.#',
    '#.#######>>#.#',
    '#.#####<>.##.#',
    '#.######^^##.#',
    '#.##########.#',
    '#^..........<#',
    '##############',
  ];
  const piles = [];
  for (let y = 0; y < 11; y++) piles.push([0, y]);
  for (let x = 0; x < 14; x++) if (x !== 2) piles.push([x, 0]);
  const s0 = createLevelState({
    grid: F4,
    piles,
    spools: 1,
    entities: [{ type: 'commuter', x: 1, y: 5, dir: 'N' }, { type: 'crate', x: 7, y: 4 }],
  });

  // 1. Unfolded green trajectory: wins in exactly 13 steps
  let sg = s0;
  let greenSteps = 0;
  while (sg.status === 'playing' && greenSteps < 30) {
    sg = applyStep(sg);
    greenSteps++;
  }
  assert.equal(sg.status, 'won');
  assert.equal(greenSteps, 13, 'Unfolded green trajectory should win in 13 steps');

  // 2. Full state graph BFS + 0-1 BFS min steps
  const key = (s) => {
    const cm = s.entities[0], cr = s.entities[1];
    return `${cm.x},${cm.y},${cm.dir}|${cr.x},${cr.y}|${s.pleats.map((p) => `${p.axis}${p.start}-${p.end}`).join(';')}|${s.status}`;
  };
  const all = new Map([[key(s0), s0]]);
  const adj = new Map();
  let frontier = [s0];
  while (frontier.length) {
    const nf = [];
    for (const s of frontier) {
      const k = key(s);
      const succ = [];
      if (s.status === 'playing') {
        succ.push([applyStep(s), 1]);
        for (const p of s.pleats) succ.push([applySnip(s, p.id).state, 0]);
        for (const ax of ['x', 'y']) {
          const lim = ax === 'x' ? 14 : 11;
          for (let a = 0; a < lim; a++) {
            for (const w of [1, 2]) {
              const r = applyStitch(s, ax, a, a + w);
              if (r.ok) succ.push([r.state, 0]);
            }
          }
        }
      }
      adj.set(k, succ.map(([t, c]) => [key(t), c]));
      for (const [t] of succ) {
        const kt = key(t);
        if (!all.has(kt)) {
          all.set(kt, t);
          nf.push(t);
        }
      }
    }
    frontier = nf;
  }

  // 0-1 BFS min step count
  const dist = new Map([[key(s0), 0]]);
  const dq = [[key(s0), 0]];
  let minWin = Infinity;
  while (dq.length) {
    const [k, d] = dq.shift();
    if (d > dist.get(k)) continue;
    if (all.get(k).status === 'won') {
      minWin = Math.min(minWin, d);
      continue;
    }
    for (const [kt, c] of adj.get(k)) {
      if (d + c < (dist.get(kt) ?? Infinity)) {
        dist.set(kt, d + c);
        if (c === 0) dq.unshift([kt, d + c]);
        else dq.push([kt, d + c]);
      }
    }
  }
  assert.equal(all.size, 136);
  assert.equal(minWin, 12, 'Global min steps on Figure 4 is 12 (folding x=2 on row 2)');

  // Backward win reachability: 0 winning states once crate leaves (7,4)
  const canWin = new Set([...all.keys()].filter((k) => all.get(k).status === 'won'));
  let changed = true;
  while (changed) {
    changed = false;
    for (const [k, succ] of adj) {
      if (!canWin.has(k) && succ.some(([t]) => canWin.has(t))) {
        canWin.add(k);
        changed = true;
      }
    }
  }
  for (const k of canWin) {
    const cr = all.get(k).entities[1];
    assert.ok(cr.x === 7 && cr.y === 4, `Unexpected win with crate at (${cr.x},${cr.y})`);
  }
  console.log(`[PASS] Figure 4: 136 reachable states, unfolded=13 steps, global min=12 steps, 0 wins after crate leaves [U]`);
}

verifyLemma1();
verifyLemma2();
verifyFigure4();
