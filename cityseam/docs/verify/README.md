# Cityseam Complexity Proof — Reproducible Verification Suite

Zero-dependency Node.js scripts that mechanically verify the gadgets, constructive compilers, dynamic programming algorithms, and reductions in [PSPACE_PROOF.md](../PSPACE_PROOF.md) and [PSPACE_PROOF_EN.md](../PSPACE_PROOF_EN.md).

## Quick Start

```bash
node cityseam/docs/verify/run_all.mjs
```

## Scripts

| Script | Verified Claims | Engine Used |
| :--- | :--- | :--- |
| `verify_lemmas_and_fig4.mjs` | Lemma 1 ($`K = 1\dots 4`$ choice junctions), Lemma 2 (18/18 `EDGE(e)` transitions), Figure 4 ($`14\times 11`$ end-to-end board: 136 states, 13-step green path, 12-step global minimum, 0 wins once crate leaves `[U]`) | Real `cityseam/src/engine.js` |
| `verify_thm3_dp.mjs` | Theorem 3 Part 1 (150 random boards vs. brute-force fold enumeration, 0 mismatches) and Theorem 3 Part 3 (60 random multi-step boards with $`\lvert M \rvert \le 3`$ Metros vs. exhaustive BFS, 0 mismatches) | Real `cityseam/src/engine.js` |
| `verify_thm4_vc.mjs` | Theorem 4 Vertex Cover $`\to`$ unbounded-Metro Cityseam: 50 exhaustive BFS `(graph, k)` instances ($`n \le 4`$) + 25 larger random graphs ($`n = 5\dots 6, m = 4\dots 6`$, 2-step completeness & $`1\times 1`$ trap sealing) | Real `cityseam/src/engine.js` |
| `verify_thm2_ncl.mjs` | Constructive Lemma 3 NCL $`\to`$ Cityseam compiler (`compileNCLToCityseam`), Global Routing Verifier (bounce-free wires), and choice-level differential BFS over compiled $`K_4`$, non-planar 6-vertex $`K_{3,3}`$ (4-AND + 2-OR), 6-vertex triangular prism (3-AND + 3-OR), plus 8-vertex cube (4-AND + 4-OR) global routing *(arbitrary mid-wire fold safety is established analytically by Lemma 1, verified locally for $`K = 1\dots 4`$ in `verify_lemmas_and_fig4.mjs`)* | Arbitrary-$`W\times H`$ reference simulator (cross-checked step-for-step against `engine.js` on all 18 `EDGE(e)` cases + §3.2 standard 6-row-band folded $`K = 1\dots 4`$ choice junctions & folded crate push) |
| `verify_thm5_3sat.mjs` | Figure 5(b) exhaustive BFS (2,083 states, 0 dual-burn) + Constructive Monotone 3-SAT $`\to`$ $`S=1`$ Cityseam compiler (no planarity required) + static 4-connected timber-component audit + dynamic neighbor-pair safety audit + full exhaustive adversarial BFS on both 1-literal and multi-literal SAT/UNSAT boards (up to 1.42M states) + completeness witnesses on nested/unsorted 3-literal formulas | Real `engine.js` (Figure 5(b) + 750-action Fig 5(b) fuzz + 1,000-action compiled $`30\times 21`$ 3-SAT board fuzz) + cross-checked arbitrary-$`W\times H`$ elemental simulator (larger compiled boards) |

> **Note on Board Width & `engine.js`**: The shipped game engine `cityseam/src/engine.js` optimizes compact shipped game boards ($`W, H \le 14`$) using bit-packed position keys `(y << 5) | x` (hard limit $`W \le 32`$) and `Int8Array` index buffers (hard limit $`W, H \le 127`$), so boards exceeding $`W > 32`$ or $`H > 127`$ cannot be passed directly into `engine.js`. All small- and medium-board checks ($`W \le 32`$) run directly on `engine.js`, while the full compiled NCL and 3-SAT boards ($`W`$ up to $`1689`$) use clean arbitrary-$`W \times H`$ reference simulators implementing the self-contained Section 1.2 formal rules, each cross-checked step-for-step against `engine.js` on every relevant mechanic.
