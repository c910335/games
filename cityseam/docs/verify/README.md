# Cityseam Complexity Proof — Reproducible Auxiliary Verification Suite

Zero-dependency Node.js scripts providing reproducible **auxiliary verification and adversarial counterexample search** for the gadgets, constructive compilers, dynamic programming algorithms, and reductions in [PSPACE_PROOF.md](../PSPACE_PROOF.md) and [PSPACE_PROOF_EN.md](../PSPACE_PROOF_EN.md).

> **Scope Distinction (Analytical Proof vs. Auxiliary Verification)**: The general complexity theorems for arbitrary $`W \times H`$ boards are established by the analytical mathematical proofs in `PSPACE_PROOF.md` / `PSPACE_PROOF_EN.md`. This suite provides deterministic finite-instance corroboration—exhaustive finite-gadget checks, differential DP/reduction testing, constructive compiler verification, and bounded-state adversarial BFS—and is *not* a proof-assistant (e.g., Lean/Coq) mechanization over unbounded board sizes.

## Quick Start & Reproducibility Metadata

```bash
node cityseam/docs/verify/run_all.mjs
```

- **Runtime**: Any modern Node.js ESM runtime with zero external packages (verified on `Node.js v26.15.1`, full suite completes in ~2m 20s).
- **Deterministic PRNG Seeds**: Every randomized differential and fuzz test uses fixed hardcoded seeds and deterministic Fisher–Yates shuffling (`verify_thm3_dp.mjs`: `20261229`, `20261230`, `424242`; `verify_thm4_vc.mjs`: `12345`; `verify_thm5_3sat.mjs`: `0x5a7f1337`, `0x1337c0de`), guaranteeing identical runs across Node.js versions and machines.

## Scripts

| Script | Verified Claims | Engine Used |
| :--- | :--- | :--- |
| `verify_lemmas_and_fig4.mjs` | Lemma 1 ($`K = 1\dots 4`$ choice junctions), Lemma 2 (18/18 `EDGE(e)` transitions), Figure 4 ($`14\times 11`$ end-to-end board: 136 states, 13-step green path, 12-step global minimum, 0 wins once crate leaves `[U]`) | Real `cityseam/src/engine.js` |
| `verify_thm3_dp.mjs` | Theorem 3 Part 1 (150 random boards vs. brute-force fold enumeration, 0 mismatches), Part 2 (40 random multi-step boards with fixed $`S \in \{1, 2\}`$ and $`\lvert M \rvert \in \{4, 5\}`$ vs. full Stitch/Snip/Step BFS, 0 mismatches), and Part 3 (60 random multi-step boards with $`\lvert M \rvert \le 3`$ Metros vs. exhaustive BFS, 0 mismatches) | Real `cityseam/src/engine.js` |
| `verify_thm4_vc.mjs` | Theorem 4 Vertex Cover $`\to`$ unbounded-Metro Cityseam: 67 exhaustive BFS `(graph, k)` instances ($`n \le 4`$, including $`k = 0`$ and isolated-vertex graphs) + 25 larger random graphs ($`n = 5\dots 6, m = 4\dots 6`$, 2-step completeness & $`1\times 1`$ trap sealing) | Real `cityseam/src/engine.js` |
| `verify_thm2_ncl.mjs` | Constructive Lemma 3 NCL $`\to`$ Cityseam compiler (`compileNCLToCityseam`, supporting both scalar weights and endpoint-specific weights $`w(e, u), w(e, v)`$ / parallel edges), Global Routing Verifier (bounce-free wires & outermost goal `X` row/column exclusivity), choice-level differential BFS over compiled $`K_4`$, non-planar 6-vertex $`K_{3,3}`$ (4-AND + 2-OR), 6-vertex triangular prism (3-AND + 3-OR), 8-vertex cube (4-AND + 4-OR) global routing, plus **unrestricted full-action-level micro-state BFS** (arbitrary Stitch/Snip at every step) on compiled multigraph $`\Theta_3`$ boards (up to 3.24M micro-states, 0 $`W_{\text{phys}}`$ violations) | Arbitrary-$`W\times H`$ reference simulator (cross-checked step-for-step against `engine.js` on all 18 `EDGE(e)` cases + §3.2 standard 6-row-band folded $`K = 1\dots 4`$ choice junctions & folded crate push) |
| `verify_thm5_3sat.mjs` | Figure 5(b) exhaustive BFS (2,083 states, 0 dual-burn) + Constructive Monotone 3-SAT $`\to`$ $`S=1`$ Cityseam compiler (no planarity required) + static 4-connected timber-component audit + dynamic neighbor-pair safety audit + full exhaustive adversarial BFS on 1-literal, 2-literal, true 3-literal UNSAT (262,822 states, two foldable `c_pk` columns in one band), all-positive/duplicate-literal, all-negative, and nested outer-fuse UNSAT boards (up to 1.42M states) + completeness witnesses on nested/unsorted 3-literal formulas | Real `engine.js` (Figure 5(b) + 750-action Fig 5(b) fuzz + 1,000-action compiled $`30\times 21`$ 3-SAT board fuzz) + cross-checked arbitrary-$`W\times H`$ elemental simulator (larger compiled boards) |

> **Note on Board Width & `engine.js`**: The shipped game engine `cityseam/src/engine.js` optimizes compact shipped game boards ($`W, H \le 14`$) using bit-packed position keys `(y << 5) | x` (hard limit $`W \le 32`$) and `Int8Array` index buffers (hard limit $`W, H \le 127`$), so boards exceeding $`W > 32`$ or $`H > 127`$ cannot be passed directly into `engine.js`. All small- and medium-board checks ($`W \le 32`$) run directly on `engine.js`, while the full compiled NCL and 3-SAT boards ($`W`$ up to $`1689`$) use clean arbitrary-$`W \times H`$ reference simulators implementing the self-contained Section 1.2 formal rules, each cross-checked step-for-step against `engine.js` on every relevant mechanic.
