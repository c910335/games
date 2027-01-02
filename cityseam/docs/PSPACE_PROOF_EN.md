# PSPACE-Completeness of Generalized Cityseam Solvability

**Author**: Tatsujin Chin (<c910335@gmail.com>)

> [!IMPORTANT]
> **Main Theorem**: When generalized to arbitrary $`W \times H`$ grids, the solvability decision problem for the puzzle game **Cityseam** (**`CITYSEAM-SOLVABILITY`**) is **PSPACE-complete**.
>
> **Minimal-Element Corollary**: The problem remains **PSPACE-complete** even when restricted to the following minimal subset of game elements:
> - **Seams**: $`S = 1`$ (at most one active fold at any time)
> - **Entities**: $`1`$ Commuter + pushable Cargo Crates
> - **Tiles**: Floor (`.`), Wall (`#`), four-way Directional Arrows (`^`, `v`, `<`, `>`), Goal (`X`)
> - **Cell Locks**: Foundation Piles
>
> In particular, the reduction requires **no** sweeper bots, express vans, sensor pads, gates, pits, water/fire/timber, timed traffic signals, metro stations, glide lanes, axis-locked rail girders, or pre-folded seams—and **no lethal hazards of any kind**.

---

## Abstract

*Cityseam* [Cityseam] is a single-player puzzle game centered on **seam folding**: the player may tuck one or two consecutive rows or columns of a grid beneath the surface, bridging non-adjacent city blocks while freezing any entities inside the folded band. We establish a three-tier **complexity landscape** across five core mechanic fragments for deciding solvability on arbitrary $`W \times H`$ Cityseam boards (strictly separated assuming $`\mathbf{P} \neq \mathbf{NP}`$ and $`\mathbf{NP} \neq \mathbf{PSPACE}`$):
1. **PSPACE-complete (Theorems 1–2)**: General Cityseam solvability lies in $`\mathbf{PSPACE}`$, and via a reduction from Nondeterministic Constraint Logic (NCL) remains **PSPACE-complete** using only $`S = 1`$ seam, $`1`$ commuter, pushable crates, walls, directional arrows, and foundation piles—with zero sensor pads, gates, or lethal hazards.
2. **Polynomial Time $`\mathbf{P}`$ (Theorem 3)**: With $`1`$ commuter and static tiles (even with unbounded seams $`S`$; or with metro stations `M` under either fixed seams $`S = O(1)`$ or a constant number of metro stations $`|M| = O(1)`$, including the original game's $`\le 2`$-station cap), solvability collapses into $`\mathbf{P}`$.
3. **NP-complete (Theorems 4–5)**: With $`1`$ commuter and **zero crates**, two distinct mechanisms independently yield exact **NP-completeness**: (i) static tiles + **generalized unbounded-count metro stations `M` (row-major pairing, unbounded $`S`$)** (reduced from Vertex Cover), and (ii) static tiles + **water/fire/timber (`~`, `F`, `B`) with $`S = 1`$** (reduced from Monotone 3-SAT). We also list the remaining unclassified mechanic fragments and identify concrete cheating vectors that leave pile-free $`S = 1`$ Cityseam as an open problem.

---

## 1. Formal Model and Problem Definition

Below we formalize the generalized rules of Cityseam on arbitrary $`W \times H`$ grids, providing exact cell-by-cell step semantics for all fragments analyzed in Theorems 2–5 together with a concise polynomial-time/space summary of the remaining full-game elements sufficient for Theorem 1.

### 1.1 Board Configuration

A Cityseam instance is encoded **explicitly (densely)** as a $`W \times H`$ tile-and-lock matrix (columns $`x \in \{0, \dots, W-1\}`$, rows $`y \in \{0, \dots, H-1\}`$), together with a seam upper bound $`S \ge 1`$ (given in binary or unary, bounding the maximum number of simultaneous folds), a valid initial set of folds $`P_0`$ (satisfying $`|P_0| \le S`$, width $`1\text{–}2`$, non-overlap, at least one active row and column remaining, and all lock constraints of Section 1.2; loading $`P_0`$ does not trigger a pre-action water quench at action count $`0`$, with quenching first evaluated on the first `Stitch`, `Snip`, or `Step` phase 4), and an initial list of entities $`E_0`$ placed on **pairwise distinct** passable non-hazard cells. Under this explicit matrix encoding, if $`N`$ denotes the input encoding length, then $`W, H, WH, |E_0| \le N`$.

- **Tiles**: Each cell carries a tile type (in the minimal subset: floor `.`, wall `#`, directional arrows `^ v < >`, and goal station `X`; the full game also includes pit `O`, water `~`, fire `F`, timber `B`, sensor pad `S`, crossing gate `G`, glide lane `=`, timed traffic signals `T`/`t`, and paired metro stations `M`), plus optional static locking annotations: a **foundation pile** (which locks both its column and its row from folding) or an axis-locked **rail girder** (locking either the $`x`$-axis or the $`y`$-axis).
- **Entities**: Each entity has a type (`Commuter` or `Crate`; the full game also includes sweepers and vans), integer coordinates $`(x, y)`$, and facing direction $`d \in \{\text{N}, \text{S}, \text{E}, \text{W}\}`$.
- **Seam Folds**: A fold is a tuple $`(\text{axis}, a, b)`$ with $`\text{axis} \in \{x, y\}`$, $`0 \le a < b`$ (where $`b \le W`$ for $`\text{axis}=x`$ and $`b \le H`$ for $`\text{axis}=y`$), and width $`b - a \in \{1, 2\}`$ (maximum fold width is $`2`$). It tucks every index $`i \in [a, b)`$. An index not covered by any fold on its axis is **active**, and a cell $`(x, y)`$ is active iff both $`x`$ and $`y`$ are active.

### 1.2 Legal Actions and Step Semantics

While the game status is `playing`, the player may execute any sequence of three actions:

1. **Stitch**: Add a fold $`(\text{axis}, a, b)`$ provided:
   - the current number of active folds is strictly less than $`S`$;
   - $`b - a \in \{1, 2\}`$ (with $`b \le W`$ or $`b \le H`$), and $`[a, b)`$ does not overlap any existing fold on the same axis;
   - at least one active row/column remains on that axis after adding the fold;
   - no cell in the tucked band carries a foundation pile or a rail girder locking that axis.
   
   Stitching does not move entities (in the full game, every active fire cell orthogonally adjacent to an active water cell is immediately extinguished).
2. **Snip**: Remove an existing fold (does not move entities; in the full game, immediately extinguishes every active fire cell orthogonally adjacent to an active water cell and checks whether the win condition now holds).
3. **Step**: Entities on inactive (tucked) cells remain **frozen in place**; all active entities advance synchronously by one step. Let $`A_x = (a_0 < \dots < a_{w'-1})`$ and $`A_y = (b_0 < \dots < b_{h'-1})`$ denote the sorted sequences of currently active column and row indices. For any active cell $`(x, y) = (a_i, b_j)`$ and direction $`d \in \{\text{N}, \text{S}, \text{E}, \text{W}\}`$ with unit vector $`(\Delta x, \Delta y) \in \{(0,-1), (0,1), (1,0), (-1,0)\}`$, define the next active cell $`\text{nextActive}(x, y, d) = (a_{i+\Delta x}, b_{j+\Delta y})`$ if $`0 \le i + \Delta x < w'`$ and $`0 \le j + \Delta y < h'`$, and $`\bot`$ otherwise; two active cells are *orthogonally adjacent* iff one equals $`\text{nextActive}`$ of the other. Each Step executes six deterministic phases in strict order: (1) synchronous entity movement (bounce/push $`\to`$ glide lane $`\to`$ metro warp $`\to`$ arrow redirection, with fixed-point conflict resolution and two-pass gate evaluation in the full game); (2) commuter loss check (van clash or landing on `O`/`~`/`F`; terminates immediately if `lost`); (3) active timber ignition (`B -> F`); (4) active water quench (`F -> .`); (5) active traffic-signal toggle (`T <-> t`); (6) update $`\text{doorsOpen}`$ and check the win condition. Under the minimal subset used in Theorem 2, the movement rules are:
   - Let an active commuter stand at $`(x, y)`$ facing $`d`$, and let $`p = \text{nextActive}(x, y, d)`$.
   - **Blocking and Bounce**: If $`p = \bot`$ or $`p`$ is a wall `#`, the commuter **bounces**: its facing flips to the opposite direction $`\bar{d}`$ and in the same step it attempts to move to $`q = \text{nextActive}(x, y, \bar{d})`$ (if $`q`$ holds a crate whose next active cell in direction $`\bar{d}`$ is passable, that crate is pushed backward in the same step; if $`q`$ is also blocked, the commuter stays at $`(x, y)`$ facing $`\bar{d}`$; in Theorem 2 no crate ever sits behind a bouncing commuter).
   - **Crate Pushing**: If $`p`$ holds an active crate, let $`r = \text{nextActive}(p, d)`$. If $`r \neq \bot`$, is not a wall, and is unoccupied by any active entity, the **crate moves to $`r`$ and the commuter moves to $`p`$** (keeping direction $`d`$); otherwise the push fails, the crate stays put, and the commuter **bounces** toward $`q`$.
   - **Arrow Redirection**: At the end of the step, if the commuter's landing cell is a directional arrow (`^`, `v`, `<`, `>`)—including after a stationary bounce on an arrow cell—its facing is overwritten by that arrow's direction. Crates ignore arrows and keep their facing direction unchanged when pushed.
   - **Additional Mechanics (used in Section 4, Theorems 3–5)**:
     - **Pit (`O`)**: Non-blocking and lethal to commuters—stepping or gliding onto an active `O` tile sets status to `lost` in phase 2.
     - **Glide Lane (`=`)**: Upon stepping onto an active `=` tile, the commuter glides in the same step across all consecutive active `=` tiles in its direction of travel, stopping on the first active non-`=` tile (or on the last `=` tile if the next active tile is blocked—by a wall `#` or board boundary in Theorem 3, and in the full game also by timber `B`, closed gates `G`, blocking signals `T`, a locked goal `X`, a crate, or any non-lethal solid entity).
     - **Metro Station (`M`)**: When a commuter **moves onto** (strictly changes position to) an active metro tile $`(x, y)`$, the system scans the board in **row-major order** (top-to-bottom, left-to-right) for the first active metro tile $`(x', y') \neq (x, y)`$. If one exists and is unobstructed, the commuter warps immediately to $`(x', y')`$ in the same step (keeping its direction; at most one warp per Step, so landing on $`(x', y')`$ does not re-trigger another warp); otherwise it remains at $`(x, y)`$. *(Note: The original campaign levels and level editor cap Metro stations at $`2`$ paired tiles; the generalized model naturally extends to arbitrarily many `M` tiles under this exact row-major rule, and Theorems 3–4 cleanly separate the constant-station regime $`|M| = O(1)`$ from the unbounded-station regime.)*
     - **Water (`~`), Fire (`F`), and Timber (`B`)**: Timber acts as an impassable wall; fire and water are non-blocking and lethal to commuters (checked in phase 2 immediately after movement, *before* ignition and quenching). After phase 2 on each **Step**, fire spreads by **one orthogonal layer**: every active timber cell orthogonally adjacent to an active fire cell already present before phase 3 ignites simultaneously (`B -> F`, phase 3); immediately afterward on that **same Step**, every active fire cell orthogonally adjacent to an active water cell is extinguished into passable floor (`F -> .`, phase 4). Furthermore, every **Stitch** and **Snip** immediately extinguishes every active fire cell orthogonally adjacent to an active water cell (`F -> .`) without igniting timber.
   - **Full-Game Mechanics Summary (making Section 2 Theorem 1 self-contained)**:
     - **Sweeper Bots, Express Vans & Full-Game Crate Blocking**: Sweepers and express vans advance synchronously by $`1`$ cell alongside active commuters, bouncing off blocking cells (walls, timber, closed gates, blocking signals, lethal hazards [pits, water, fire], other solid entities, or active board edges) and attempting a 1-cell backward step on the same turn, redirecting on arrows, and ignoring glide lanes and metro stations; under the full rules, pushed **crates** obey the exact same blocking list (walls `#`, timber `B`, closed gates `G`, blocking signals `T`, lethal hazards [`O`/`~`/`F`], other entities, and active board edges). Multi-entity conflicts resolve via a deterministic fixed-point loop capped by definition at $`\max(8, E(W + H + 2) + 4)`$ passes (halting early once no new block is added; moreover, because every non-halting pass strictly grows some entity's blocked set by a cell it actually reached—at most $`\max(W, H)`$ initial-axis cells plus at most the first two row-major active metro stations for any mover, or the start cell plus at most $`4`$ orthogonal neighbors for any crate, always $`\le W + H + 2`$ per entity—the loop is also provably guaranteed to converge to a true fixed point strictly before hitting the cap, running in $`O(E^2 WH(W + H) + E^3(W + H)^3) = \text{poly}(N)`$ time and polynomial space; Theorem 1 requires only that the fixed transition function be computable in polynomial space):
       1. *Preview order*: Each pass previews every active entity from its start-of-Step cell—commuters first, then sweepers and vans, each group in $`E_0`$ list order; crates move only when pushed.
       2. *Obstruction during a preview*: A cell counts as occupied for a normal step, bounce, each further glide cell, and a metro exit iff it is (a) the start-of-Step cell of an active crate (even if pushed away in the same Step; only the pushing commuter may enter), or (b) a cell to which a crate has already been pushed earlier in the same pass (including the crate just pushed by this commuter); all stationary non-crate collisions are resolved symmetrically in (3). A crate can be pushed at most once per pass and never into a cell holding any active entity at Step start or satisfying (b). Gliding and metro exits never push crates; an obstructed metro exit leaves the commuter at the entry station.
       3. *Solid-pair conflicts*: For every active pair other than commuter/van, call an entity *moved* iff it warped or changed coordinates, let $`\text{surf}(a)`$ denote $`a`$'s surface endpoint (its metro entry station if warped, else its final cell), and apply the first matching case: (a) **Same final cell** (after any warp): if exactly one moved, block that one on the cell; if both moved and exactly one is a crate, block the other; otherwise block both. (b) **Adjacent surface swap**: if not both glided, both moved, and $`\text{surf}(a) = b_{\text{from}} \land \text{surf}(b) = a_{\text{from}}`$, block $`a`$ on $`\text{surf}(a)`$ and $`b`$ on $`\text{surf}(b)`$. (c) **Glide & metro entry** (both checked): for *dual gliders* with surface trails $`p_A, p_B`$, scan synchronous indices $`t = 1, \dots, \min(|p_A|, |p_B|) - 1`$ first—blocking both on $`p_A[t]`$ if $`p_A[t] = p_B[t]`$, or blocking $`a`$ on $`p_A[t]`$ and $`b`$ on $`p_B[t]`$ if $`p_A[t-1] = p_B[t] \land p_A[t] = p_B[t-1]`$—and if none matched, collect all pairs $`(k, m)`$ ($`k \ge 1, m \ge 1`$) forming either an opposite-direction edge overlap $`p_A[k-1] = p_B[m] \land p_A[k] = p_B[m-1]`$ or an interior trail crossing $`p_A[k] = p_B[m]`$ ($`k < |p_A|-1, m < |p_B|-1`$), and block $`a`$ on $`p_A[k]`$ and $`b`$ on $`p_B[m]`$ for **every** pair achieving the lexicographically minimum symmetric key $`(\max(k, m), k + m)`$. Otherwise, for each glider, scan its trail cell-by-cell ($`k \ge 1`$) and stop at the first $`p = \text{path}[k]`$ where either $`k < |\text{path}|-1`$ and $`\text{surf}(\text{other}) = p`$ (blocking the glider on $`p`$), or the other moved with $`\text{other}_{\text{from}} = p`$ and $`\text{surf}(\text{other}) = \text{path}[k-1]`$ (blocking the glider on $`p`$ and the other on $`\text{path}[k-1]`$). For *metro entry*, if one warped and the other's final cell equals the warping commuter's entry station, block the warping commuter on its entry station.
       4. *Per-entity blocked cells*: Blocked cells accumulate monotonically across passes within one movement evaluation (each gate pass starts afresh) and act as walls for that entity (causing bounce, stopping a glide, or canceling a warp).
       5. *Round-trip warps*: A commuter whose warp returns it to its own start-of-Step cell still counts as moved in (3) and retains its walked surface path.
       6. *Commuter/van clash*: Let the commuter's walked path be its start cell followed by every stepped/glided cell, ending at the metro entry station if warped. Status immediately becomes `lost` in phase 2 iff (a) commuter and van share the same final cell, (b) the van's final cell lies on the walked path after its first cell, (c) the van moves from some path cell to the immediately preceding path cell, or (d) the van's start cell lies strictly inside the walked path (neither first nor last).
       7. *Loss early-exit*: Whenever phase 2 sets `lost`, the Step terminates immediately and all tiles and $`\text{doorsOpen}`$ retain their pre-Step values.
     - **Sensor Pads (`S`), Crossing Gates (`G`) & Goal Locking**: Define Boolean $`\text{doorsOpen}`$ to hold iff **the board contains at least one sensor pad and** every sensor pad on the board is occupied by at least one entity (including entities frozen inside folds). Each Step uses two-pass post-step gate resolution: pass 1 evaluates movement under current $`\text{doorsOpen}`$ (`G` is passable when open, blocking when closed); if the post-move sensor state flips $`\text{doorsOpen}`$, pass 2 re-evaluates under the new state (reverting to pass 1 strictly on a `false -> true -> false` cycle where opening gates caused a switch-pressing entity to step off its pad, whereas a `true -> false` transition directly adopts pass 2 under closed gates), and $`\text{doorsOpen}`$ is updated from final coordinates at step end. Additionally, a goal tile `X` defaults to locked whenever the level contains sensor pads and no crossing gates (overridable per level definition); when `X` is locked and $`\text{doorsOpen}`$ is false, `X` acts as an impassable blocking tile for commuters.
     - **Timed Traffic Signals (`T` / `t`)**: Active signals follow post-step timing—during movement, `T` blocks (about to flip red) while `t` is passable (about to flip green); after movement and fire/water updates, every **active** signal cell toggles `T <-> t` directly on its cell state (requiring no hidden global timer), whereas tucked signals remain frozen.

### 1.3 Win Condition and Decision Problem

- **Win Condition**: **At least one commuter exists on the board, and** every commuter simultaneously occupies an active goal tile `X` (in the full game, if the goal is locked, $`\text{doorsOpen}`$ must also hold—i.e., at least one sensor pad exists and all sensor pads are pressed simultaneously).
- **Decision Problem (`CITYSEAM-SOLVABILITY`)**: Given an initial Cityseam configuration $`C_0`$, decide whether there exists a finite sequence of legal actions (Stitch / Snip / Step, with no step limit; length $`0`$ if $`C_0`$ already satisfies the win condition) reaching a winning configuration.[^1]

---

## 2. Membership in PSPACE

**Theorem 1**: $`\text{CITYSEAM-SOLVABILITY} \in \mathbf{PSPACE}`$.

**Proof**: Let $`N`$ be the encoding length of the input instance; by the explicit $`W \times H`$ matrix encoding of Section 1.1, $`W, H, WH, E \le N`$ (where $`E = |E_0|`$ is the number of entities). Under the full Cityseam rules, any reachable configuration $`C`$ is uniquely encoded by:
1. **Grid tiles**: $`W \times H`$ cells over a constant-size tile alphabet (already capturing dynamic tile mutations such as per-step `T`/`t` traffic-signal toggling and `B -> F -> .` fire/timber updates, with no hidden global timers), using $`O(WH)`$ bits.
2. **Entities**: $`E`$ entities (commuters, crates, sweepers, and express vans) recording type, coordinates $`(x, y)`$, and direction $`d`$, using $`O(E \log(WH))`$ bits.
3. **Active folds**: Regardless of how large $`S`$ is (even given in binary), non-overlapping same-axis folds of width $`\ge 1`$ number at most $`W + H`$ simultaneously, encoded as $`(\text{axis}, a, b)`$ in $`O((W+H)\log(W+H))`$ bits.
4. **Game status**: Explicit $`\text{status} \in \{\text{playing}, \text{won}, \text{lost}\}`$ using $`O(1)`$ bits (since lethal mid-step collisions such as head-on van clashes are detected during a transition); gate openness is determined directly from sensor pads and entity positions.

Hence every configuration fits in $`M(N) = \text{poly}(N)`$ bits, bounding the total number of reachable configurations by $`2^{M(N)}`$. Moreover, every candidate action—Stitch $`(\text{axis}, a, b)`$, Snip an active fold index, or Step—is encoded in $`O(\log(W + H))`$ bits, and verifying configuration validity, checking action legality, and computing the deterministic next configuration (Section 1.2) all run in $`\text{poly}(N)`$ time and space.

Consider the nondeterministic polynomial-space ($`\mathbf{NPSPACE}`$) algorithm that stores only the current configuration $`C`$ (initially $`C_0`$) and a binary action counter $`c \in [0, 2^{M(N)}]`$ (initially $`c = 0`$, counting every Stitch, Snip, and Step action in $`O(M(N))`$ bits). At the **start** of each iteration (including $`c = 0`$ on $`C_0`$), it **first** rejects if $`C`$ has status `lost`, **then** accepts if $`C`$ has status `won` (or at $`c = 0`$ satisfies the win condition, handling already-winning initial configurations without ever accepting a `lost` configuration where a commuter collided with an express van on `X`), and **then** rejects if $`c = 2^{M(N)}`$ (by the pigeonhole principle, any solvable instance admits a simple winning path of at most $`2^{M(N)} - 1`$ actions); otherwise it nondeterministically guesses a legal action (rejecting if none exists), updates $`C`$, and increments $`c`$. Thus $`\text{CITYSEAM-SOLVABILITY} \in \mathbf{NPSPACE}`$. By **Savitch's Theorem** ($`\mathbf{NPSPACE} = \mathbf{PSPACE}`$) [Savitch 1970], we conclude $`\text{CITYSEAM-SOLVABILITY} \in \mathbf{PSPACE}`$. $`\blacksquare`$

---

## 3. PSPACE-Hardness of the Minimal Fragment

In the spirit of Sokoban [Culberson 1998] and single-agent motion planning through stateful local gadgets [Demaine et al. 2018], we build writable 1-bit edge gadgets from pushable crates and drive player branching solely via single-column seam folds, reducing from Nondeterministic Constraint Logic (NCL).

**Theorem 2**: `CITYSEAM-SOLVABILITY` is **PSPACE-hard**, even when restricted to $`S = 1`$ seam, $`1`$ commuter, pushable crates, floor `.`, walls `#`, directional arrows `^ v < >`, goal station `X`, and foundation piles.

### 3.1 Source Problem: Nondeterministic Constraint Logic (NCL)

We reduce from **NCL Configuration-to-Edge Reachability**, shown PSPACE-complete even when restricted to planar, simple, 3-regular graphs containing only AND and OR vertices (*Planar Restricted NCL*) by Hearn and Demaine [Hearn & Demaine 2005, §3, Theorems 5, 9, and 12; 2009, Ch. 5] *(note: because `EDGE(e)` wires each endpoint's `TEST`/`PUSH` checks independently, our construction also directly supports endpoint-specific weights $`w(e, u), w(e, v)`$ [mixed-color endpoints] or loopless multigraphs [parallel edges] without modification)*:

- **Input**: A **simple** 3-regular undirected graph $`G = (V, E)`$ (no self-loops or parallel edges), a **valid** initial edge orientation $`\sigma_0`$, and a designated target edge $`e^* = (u^*, v^*) \in E`$ (initially oriented toward $`u^*`$).
  - Each edge $`e \in E`$ has weight $`w(e) \in \{1 \text{ (red)}, 2 \text{ (blue)}\}`$.
  - Each vertex $`w \in V`$ is either an **AND vertex** (incident to $`2`$ red edges and $`1`$ blue edge) or an **OR vertex** (incident to $`3`$ blue edges).
- **Validity Constraint**: At every vertex $`w \in V`$, the sum of weights of edges directed *into* $`w`$ is at least $`2`$.
- **Legal Move**: Reverse an edge $`e = (u, v)`$ from pointing into $`u`$ to pointing into $`v`$, provided vertex $`u`$ (the sole vertex losing incoming weight) retains incoming weight $`\ge 2`$. Concretely:
  - An **AND vertex** may release its blue edge $`b`$ iff both red edges $`r_1, r_2`$ point into it; it may release a red edge $`r_1`$ (or $`r_2`$) iff $`b`$ points into it.
  - An **OR vertex** may release a blue edge $`b_i`$ iff at least one of its other two blue edges points into it.
- **Goal**: Decide whether a finite sequence of legal reversals can orient $`e^*`$ toward $`v^*`$.

---

### 3.2 Gadget 1: Left/Right Strip Architecture and 6-Row-Band Fold Choice Junctions

We fix $`S = 1`$ seam and $`1`$ commuter, partitioning the board into a **Left Strip** (holding all player choice junctions) and a **Right Strip** (holding all edge gadgets and wire routing):

- **Foundation Pile Locking**: Suppose the construction requires $`K`$ binary choice junctions $`J_1, \dots, J_K`$. Assign each $`J_i`$ a dedicated column $`c_i = 3i - 1`$ ($`i = 1, \dots, K`$), separated by two locked columns between consecutive junctions.
  1. Place a foundation pile on $`(0, y)`$ for **every row** $`0 \le y < H`$.
  2. Place a foundation pile on $`(x, 0)`$ for **every non-junction column** $`x \notin \{c_1, \dots, c_K\}`$.
- **Left Strip ($`x \le 3K + 1`$)**: Allocate each junction $`J_i`$ a disjoint **6-row band** $`\{y_i - 2, y_i - 1, y_i, y_i + 1, y_i + 2, y_i + 3\}`$ (with $`y_i = 6i - 3`$ below top wall row $`0`$, pile-locked on all non-junction columns), defined row by row as follows:
  - **$`y_i - 2`$ (Branch A East exit to Right Strip)**: `#` for $`x < c_i - 1`$; $`(c_i - 1, y_i - 2)`$ is `>`; `.` for $`x \ge c_i`$.
  - **$`y_i - 1`$ (Branch A turn)**: $`(c_i - 1, y_i - 1)`$ is `^`, $`(c_i, y_i - 1)`$ is `<`, and `#` everywhere else (forming a locked double wall at $`c_i + 1, c_i + 2`$).
  - **$`y_i`$ (Choice tile & Branch B East exit)**: `#` for $`x < c_i - 1`$; $`(c_i - 1, y_i)`$ is `>`, $`(c_i, y_i)`$ is `^`, $`(c_i + 1, y_i)`$ is `>`; `.` for $`x \ge c_i + 2`$.
  - **$`y_i + 1`$ (Entry shaft in locked column $`c_i - 1`$)**: $`(c_i - 1, y_i + 1)`$ is `.`, and `#` everywhere else.
  - **$`y_i + 2`$ (Westbound input from Right Strip)**: `#` for $`x < c_i - 1`$; $`(c_i - 1, y_i + 2)`$ is `^`; `.` for $`x \ge c_i`$.
  - **$`y_i + 3`$ (Wall separator)**: `#` across all columns.
  - **Below the Left Strip ($`x \le 3K + 1,\; y > 6K`$)**: Filled completely with `#` walls, ensuring that folding any legal column $`c_i`$ has zero effect on all rows $`y > 6K`$.
- **Right Strip ($`x \ge 3K + 2`$)**: Holds all edge gadgets `EDGE(e)`, goal station `X`, and orthogonal routing wires.

![Figure 1: Single-Column Fold-Based Choice Junction (6-Row Band Layout)](../proof/assets/fig1_choice_junction_en.png)

**Lemma 1 (Unique Legal Folds & Zero Cross-Talk)**: Under the foundation pile layout and 6-row-band Left Strip above:
1. The set of all legal folds on the board is precisely $`\mathcal{P}_{\text{legal}} = \{ (x, c_i, c_i + 1) \mid 1 \le i \le K \}`$ ($`K`$ width-$`1`$ vertical folds); no row and no Right-Strip column can ever be folded.
2. Folding $`(x, c_i, c_i + 1)`$ never tunnels through any wall, permits backward entry, or interferes with any other junction $`J_j`$ ($`j \neq i`$). Its sole non-trivial effect is selecting Branch A (unfolded, exiting East on $`y_i - 2`$) vs. Branch B (folded, exiting East on $`y_i`$) when the commuter stands at $`(c_i - 1, y_i)`$ facing East.

**Proof**:
1. Any horizontal fold covers some row $`y \ge 0`$ and is blocked by foundation pile $`(0, y)`$; any vertical fold covering any column $`x \notin \{c_1, \dots, c_K\}`$ is blocked by foundation pile $`(x, 0)`$. Since $`c_{i+1} - c_i = 3`$, every width-$`2`$ vertical fold covers at least one pile-locked column, leaving only width-$`1`$ folds $`(x, c_i, c_i + 1)`$.
2. Inspect every row $`y`$ of column $`c_i`$:
   - **Inside $`J_i`$'s own 6-row band**:
     - $`y = y_i`$: surrounded on the east by `>`, north by `<`, and south by `#`, so entry is possible only from the west tile $`(c_i - 1, y_i)`$ (`>`). Folding $`c_i`$ after the commuter has already stepped onto $`(c_i, y_i)`$ or $`(c_i, y_i - 1)`$ merely freezes it in place until snipped.
     - $`y = y_i - 1`$: locked walls at $`(c_i + 1, y_i - 1)`$ and $`(c_i + 2, y_i - 1)`$ prevent east–west tunneling when $`c_i`$ is folded.
     - $`y = y_i - 2`$: row $`y_i - 3`$ is `#` and $`(c_i, y_i - 1)`$ (`<`) diverts west, so the floor tile $`(c_i, y_i - 2)`$ (`.`) is traversed exclusively eastbound; folding $`c_i`$ merely skips one straight floor tile.
     - $`y = y_i + 2`$: bounded immediately above and below by `#`, traversed exclusively westbound; folding $`c_i`$ merely skips one straight floor tile.
     - $`y = y_i + 1`$ and $`y_i + 3`$: both $`(c_i, y)`$ and $`(c_i + 1, y)`$ are `#`, sealing the east side with a locked wall.
   - **Inside another junction $`J_j`$'s 6-row band ($`j \neq i`$)**:
     - If $`j > i`$: since $`c_i + 1 = 3i < 3j - 2 = c_j - 1`$, columns $`c_i - 1, c_i, c_i + 1`$ are `#` across all $`6`$ rows of $`J_j`$'s band.
     - If $`j < i`$: since $`c_i - 1 = 3i - 2 \ge 3j + 1 = c_j + 2`$, rows $`y_j - 2, y_j, y_j + 2`$ are pure horizontal floor corridors `. . .` bounded above and below by `#`, while rows $`y_j - 1, y_j + 1, y_j + 3`$ are `# # #`. Thus folding $`c_i`$ has zero effect on $`J_j`$'s direction, exit, or branch selection (at most skipping one straight floor tile or freezing the commuter in place until snipped). $`\square`$

---

### 3.3 Gadget 2: $`7 \times 6`$ Pit-Free Single-Crate Edge Gadget `EDGE(e)`

For each NCL edge $`e = (u, v) \in E`$, we place a $`7 \times 6`$ block in the fully pile-locked Right Strip containing a single crate $`B_e`$ (with open floor `.` on the five horizontal perimeter ports `(0,1)`, `(0,2)`, `(6,2)`, `(6,3)`, `(0,4)` and lead-out cell `(1,4)` connecting cleanly to external wires). Its normative cell-by-cell static grid (rows $`y = 0 \dots 5`$, columns $`x = 0 \dots 6`$) is:

```text
y=0:  # # ^ ^ v # #
y=1:  . > v . v # #
y=2:  . > . ^ . < .    ([U]=(2,2), [M]=(4,2))
y=3:  # # # # > > .
y=4:  . . < > . # #    ([V]=(4,4))
y=5:  # # # ^ ^ # #
```

The crate's legal resting states form an L-shaped triple:
- **`[U] = (2, 2)`**: edge $`e`$ points into $`u`$;
- **`[M] = (4, 2)`**: in-transit state (contributes weight $`0`$ to both $`u`$ and $`v`$);
- **`[V] = (4, 4)`**: edge $`e`$ points into $`v`$.

![Figure 2: 7 × 6 Pit-Free Single-Crate Edge Gadget EDGE(e)](../proof/assets/fig2_edge_gadget_en.png)

Crucially, **no pits or lethal tiles are needed**: cells `(2,3)` and `(5,4)` are ordinary walls `#`. When $`B_e`$ is present at `[U]` (resp. `[V]`), attempting to push it into the backing wall fails and bounces the commuter straight to the pass exit `(2,0)` (resp. `(2,4)`). When $`B_e`$ is absent, the commuter steps into the empty slot, hits the backing wall, and bounces back onto the entry arrow `(2,1)='v'` (resp. `(3,4)='>'`), trapping it forever in a 2-tile oscillation—which is equivalent to losing with respect to reaching `X`. Figure 3 illustrates all four core behaviors:

![Figure 3: Four Core Step-by-Step Behaviors of EDGE(e)](../proof/assets/fig3_edge_traces_en.png)

**Lemma 2 (Edge-Gadget Containment & 18-Transition Lemma)**: Suppose the commuter enters `EDGE(e)` at any of the six one-way entry cells with the indicated initial facing direction and crate position $`B_e \in \{[U], [M], [V]\}`$, under any legal fold set $`P \subseteq \mathcal{P}_{\text{legal}}`$ (which by Lemma 1 can only fold Left-Strip columns and leaves the Right Strip completely untouched):
1. Traversal is completely deterministic, and upon exit $`B_e`$ still lies in $`\{[U], [M], [V]\}`$ (it can never escape the gadget; after $`B_e`$ briefly occupies `(3,2)` or `(4,3)` on step 1 of a two-step push, the commuter deterministically pushes $`B_e`$ into `[U]`, `[M]`, or `[V]` on the very next step and exits).
2. All $`6 \times 3 = 18`$ `(entry × crate_position)` transitions obey the table below:

| Entry Port | Entry Path / Dir | $`B_e`$ at `[U]` | $`B_e`$ at `[M]` | $`B_e`$ at `[V]` |
| :--- | :---: | :--- | :--- | :--- |
| `TEST_U` | `(0,1)→(1,1)` E | Exit `(2,0)` N, $`B_e \to`$ `[U]` | **Trapped `(2,1)↔(2,2)`** | **Trapped `(2,1)↔(2,2)`** |
| `TEST_V` | `(3,5)` N | **Trapped `(3,4)↔(4,4)`** | **Trapped `(3,4)↔(4,4)`** | Exit `(2,4)→(0,4)` W, $`B_e \to`$ `[V]` |
| `PUSH_U_TO_M` | `(0,2)→(1,2)` E | Exit `(3,0)` N, $`B_e \to`$ **`[M]`** | Exit `(3,0)` N, $`B_e \to`$ `[M]` | Exit `(3,0)` N, $`B_e \to`$ `[V]` |
| `PUSH_M_TO_U` | `(6,2)→(5,2)` W | Exit `(3,0)` N, $`B_e \to`$ `[U]` | Exit `(3,0)` N, $`B_e \to`$ **`[U]`** | Exit `(3,0)` N, $`B_e \to`$ `[V]` |
| `PUSH_M_TO_V` | `(4,0)` S | Exit `(5,3)→(6,3)` E, $`B_e \to`$ `[U]` | Exit `(5,3)→(6,3)` E, $`B_e \to`$ **`[V]`** | Exit `(5,3)→(6,3)` E, $`B_e \to`$ `[V]` |
| `PUSH_V_TO_M` | `(4,5)` N | Exit `(5,3)→(6,3)` E, $`B_e \to`$ `[U]` | Exit `(5,3)→(6,3)` E, $`B_e \to`$ `[M]` | Exit `(5,3)→(6,3)` E, $`B_e \to`$ **`[M]`** |

**Proof**: By Lemma 1, no fold affects the Right Strip, so each of the 18 cases follows directly by cell-by-cell tracing under the movement and crate-pushing rules of Section 1.2.[^2] For example, in `PUSH_U_TO_M`: after passing `(1,2)='>'`, if $`B_e`$ is at `[U]=(2,2)`, Step 1 pushes $`B_e`$ to `(3,2)` (commuter lands on `(2,2)` facing E) and Step 2 pushes $`B_e`$ to `[M]=(4,2)` while the commuter lands on `(3,2)='^'`, forcing it North through `(3,1)` out `(3,0)`; if $`B_e`$ is at `[M]` or `[V]`, the commuter walks through empty `(2,2)` onto `(3,2)='^'` and exits North without touching `[M]` or `[V]`. The other five ports follow symmetrically. $`\square`$

---

### 3.4 Vertex Wiring, Hallway Loop, Initial Configuration, and Grid Layout

We chain Left-Strip choice junctions into a single directed **Hallway Loop** branching into four families of action corridors (every non-winning corridor merges back into the Hallway Loop):

1. **Free Completion Corridors** (for every edge $`e = (u, v) \in E`$):
   - `Hallway -> EDGE(e).PUSH_M_TO_U -> Hallway`
   - `Hallway -> EDGE(e).PUSH_M_TO_V -> Hallway`
2. **AND Vertex $`w`$** (red edges $`r_1, r_2`$, blue edge $`b`$):
   - Release blue edge $`b`$: `Hallway -> TEST_W(r_1) -> TEST_W(r_2) -> PUSH_W_TO_M(b) -> Hallway`
   - Release red edge $`r_1`$ or $`r_2`$: `Hallway -> TEST_W(b) -> FoldChoice(c_w)`, branching to `PUSH_W_TO_M(r_1)` and `PUSH_W_TO_M(r_2)`.
3. **OR Vertex $`w`$** (blue edges $`b_1, b_2, b_3`$):
   - For each **witness edge** $`b_i`$ ($`i \in \{1, 2, 3\}`$), with the remaining two **distinct target edges** $`\{b_j, b_k\} = \{b_1, b_2, b_3\} \setminus \{b_i\}`$:
     `Hallway -> TEST_W(b_i) -> FoldChoice(c_{w,i})`, merging into `PUSH_W_TO_M(b_j)` and `PUSH_W_TO_M(b_k)`. (Testing that witness $`b_i`$ points into $`w`$ certifies incoming weight $`\ge 2`$ even after releasing either distinct target edge $`b_j`$ or $`b_k`$.)
4. **Target-Edge Win Check** (target edge $`e^* = (u^*, v^*)`$, goal orientation into $`v^*`$):
   - Omit the entire obsolete release corridor of $`v^*`$ that traverses `TEST_V*(e^*)` (since once $`B_{e^*}`$ reaches `[V*]` the player can win directly via the win check below without moving any further crates, and omitting the full corridor avoids leaving `TEST_V*(r_1)` upstream if $`v^*`$ is an AND vertex with $`e^* = r_2`$), and wire `Hallway -> TEST_V*(e^*) -> X` directly to the goal station `X`.

**Initial Configuration**: Set $`P_0 = \emptyset`$; place the single commuter on the Hallway Loop facing its travel direction; for each edge $`e = (u, v) \in E`$, place crate $`B_e`$ at `[U]` if $`\sigma_0(e)`$ points into $`u`$, or at `[V]` if $`\sigma_0(e)`$ points into $`v`$.

```mermaid
flowchart LR
    H["Hallway Loop (Left-Strip Fold Choice Junctions)"]

    subgraph AND_V["AND Vertex w (red r1, r2 / blue b)"]
        A1["TEST_W(r1)"] --> A2["TEST_W(r2)"] --> A3["PUSH_W_TO_M(b)"]
        A4["TEST_W(b)"] --> AG{"FoldChoice c_w"}
        AG -->|"Unfolded"| A5["PUSH_W_TO_M(r1)"]
        AG -->|"Fold c_w"| A6["PUSH_W_TO_M(r2)"]
    end

    subgraph OR_V["OR Vertex w (blue b1, b2, b3)"]
        O1["TEST_W(b1)"] --> OG1{"FoldChoice"}
        O2["TEST_W(b2)"] --> OG2{"FoldChoice"}
        O3["TEST_W(b3)"] --> OG3{"FoldChoice"}
        OG1 --> P2["PUSH_W_TO_M(b2)"]
        OG1 --> P3["PUSH_W_TO_M(b3)"]
        OG2 --> P1["PUSH_W_TO_M(b1)"]
        OG2 --> P3
        OG3 --> P1
        OG3 --> P2
    end

    subgraph WIN["Win Check (target e* into v*)"]
        WT["TEST_V*(e*)"] --> X["Goal X (Win)"]
    end

    H --> A1
    H --> A4
    H --> O1
    H --> O2
    H --> O3
    H --> WT
    A3 --> H
    A5 --> H
    A6 --> H
    P1 --> H
    P2 --> H
    P3 --> H
```

**Lemma 3 (Constructive Polynomial-Area Orthogonal Routing Lemma)**: The entire wiring network embeds deterministically in an $`O(|E|) \times O(|E|)`$ grid in polynomial time with zero planarity conversion or crossover gadgets, and satisfies global bounce-free path uniqueness.

**Proof (Constructive Coordinate Layout)**:
- **Free Crossovers & One-Way Merges**: Every floor tile `.` in the Right Strip acts as a free, interference-free orthogonal crossover (eastbound in exits eastbound; southbound in exits southbound; with only $`1`$ commuter, collisions are impossible), and two orthogonal one-way lanes entering from adjacent sides merge cleanly onto an arrow exiting through a third side along one of the two incoming travel directions (e.g., northbound and eastbound onto `>`, preventing backward entry into either incoming lane).
- **Explicit Zone Partition & Diagonal Gadget Strip**: Let $`|V|`$ vertices and $`|E| = \frac{3}{2}|V|`$ edges be given, requiring $`K = O(|V| + |E|) = O(|E|)`$ choice junctions and $`L = O(|E|)`$ directed wires. By Lemma 1, the Left Strip occupies $`x \in [0, 3K + 1]`$, $`y \in [0, 6K]`$ (height $`6K + 1`$, interfacing only on rows $`y_i \pm 2, y_i`$). Partition the 100% pile-locked Right Strip ($`x \ge 3K + 2`$) into five disjoint regions:
  1. **Diagonal Gadget Strip**: Place the $`|E|`$ blocks of size $`7 \times 6`$ diagonally inside pairwise disjoint $`9 \times 8`$ bands (each padded by `#` perimeter walls, strictly below the Left Strip and strictly right of the west vertical channel), so every N/S/W/E port stub extends unobstructed straight into its surrounding channel without touching any other `EDGE(e')` block.
  2. **Four Disjoint Channel Bands**: On a `#` background, reserve vertical routing channels west ($`X_A`$) and east ($`X_B`$) of the Diagonal Strip, and horizontal routing channels above ($`Y_T`$, between the Left Strip and Diagonal Strip) and below ($`Y_B`$), each with $`O(L)`$ tracks at stride $`2`$ (separated by unrouted `#` cells, leaving `.` at orthogonal crossings); place goal `X` at the intersection of the **outermost (easternmost)** exclusive column of $`X_B`$ and the **outermost (southernmost)** exclusive row of $`Y_B`$ (allocated after all non-goal wires so no other wire ever enters or crosses `X`'s column or row).
  3. **Private Bends & Merge Spines**: By Section 3.4, every source port (including shared `PUSH` exits, which emit a single return wire to the Hallway) has out-degree $`\le 1`$; every `TEST_U`/`TEST_V` port and free-completion port has in-degree $`\le 1`$ (ports made unused by Section 3.4's pruning of $`v^*`$'s obsolete corridor have degree $`0`$ and remain sealed by `#` perimeter walls), and only the Hallway return entry and OR-vertex `PUSH_U_TO_M`/`PUSH_V_TO_M` ports have in-degree $`> 1`$. For each wired destination port, carve a straight approach spine along its port line into its adjacent channel; assign each wire $`w_r`$ ($`1 \le r \le L`$) **private** channel column(s) and row(s) shared with no other wire, so its initial exit bend (`source stub ∩ first private track`) and every interior bend (`private col ∩ private row`) occupy coordinates traversed by no other wire, and place its merge arrow at the intersection of its private perpendicular track and the destination spine, pointing along the spine's entry direction.
- **Zero Interference & Global Path Uniqueness (Three Routing Invariants)**: This layout maintains three explicit invariants: (i) distinct wires $`w_r \neq w_{r'}`$ receive pairwise disjoint channel-column and channel-row track sets, and **parallel** source stub lines are pairwise disjoint (never overlapping), while perpendicular source stubs from distinct diagonal blocks cross only on plain floor `.` strictly inside the diagonal strip without any bend; (ii) every exit bend and interior bend of $`w_r`$ lies strictly at a private coordinate traversed by no other wire, so every orthogonal **crossing** between distinct wires occurs strictly on plain floor `.` where neither wire turns; and (iii) along any shared destination merge spine, every merge arrow lies on `private perpendicular track ∩ destination spine` pointing along the spine's entry direction (no unrelated wire crosses it, and upstream wires on that spine pass through downstream merge arrows unchanged). Every wire carves continuous `.` segments between its private bends and places a turn or merge arrow at every bend pointing along the next carved segment into its destination port, so every wire cell's forward active neighbor is passable (zero wall bounces), never touches any `EDGE(e)` wall outside its designated ports, and never enters `X`'s outermost exclusive row/column except `TEST_V*(e^*) -> X`. Combined with Lemma 1 (zero legal folds in the Right Strip; Left-Strip folds only select Branch A vs. B at junctions) and Lemma 2 (one-way containment of `EDGE(e)`), every transit from a junction or gadget exit to the next gadget port, junction, or goal `X` is deterministic and unique; in particular, every global path reaching `EDGE(e).PUSH_U_TO_M` (symmetrically `EDGE(e).PUSH_V_TO_M`) must traverse an upstream `TEST_U` (resp. `TEST_V`) release corridor of vertex $`u`$ (resp. $`v`$), and goal `X` is globally reachable only via `TEST_V*(e^*)`.
- **Area & Construction-Time Bound**: Total grid dimensions are $`W = (3K + 2) + 9|E| + O(L) = O(|E|)`$ and $`H = (6K + 1) + 8|E| + O(L) = O(|E|)`$ (area $`O(|E|^2)`$), constructible deterministically in $`O(|E|^2)`$ polynomial time (initializing the $`O(|E|^2)`$ grid and stamping $`O(|E|)`$ junctions, $`O(|E|)`$ constant-size blocks, and $`O(|E|)`$ wires of length $`O(|E|)`$ each; moreover, because every junction, diagonal gadget block, and stride-$`2`$ private channel coordinate is an elementary arithmetic function of the vertex and edge indices, the reduction is also computable in deterministic logarithmic space, $`\le_m^L`$).[^3] $`\square`$

---

### 3.5 End-to-End Example Board

Figure 4 displays a complete, runnable $`14 \times 11`$ showcase assembly combining a Left-Strip choice junction (only column $`x = 2`$ pile-free; for visual clarity its southern entry shaft `(1,9)→(1,5)` is elongated relative to Section 3.2's standard 6-row band, with the commuter starting at `(1,5)` facing North so `(1,4)='>'` is unobstructed), a 100% pile-locked Right Strip with a truncated $`7 \times 6`$ `EDGE(e)` block (exposing `TEST_U` and `PUSH_U_TO_M`, with its other four unused ports sealed by outer walls), the return Hallway Loop, and goal station `X`.

![Figure 4: Complete End-to-End Example Board (14 × 11, S = 1, Zero Pits/Gates)](../proof/assets/fig4_e2e_example_en.png)

- **Solid Green Trajectory (Unfolded $`x = 2`$, 13 Steps along This Path)**: Steps North from `(1,5)` onto `(1,4)='>'`, takes Branch A into `TEST_U`, bounces off crate $`B_e`$ at `[U]=(7,4)` (backed by wall `(7,5)`), and lands directly on `(7,2)=X` (folding column $`x = 2`$ while traversing row 2 skips `(2,2)` and yields the 12-step global minimum across all 136 reachable states).
- **Dashed Orange Trajectory (Fold $`x = 2`$, Loop, Unfold)**: After landing on `(1,4)='>'`, folds column $`x = 2`$ to enter Branch B and `PUSH_U_TO_M`, uninterruptibly pushing $`B_e`$ (in two deterministic steps) from `[U]=(7,4)` to `[M]=(9,4)`, loops cleanly via `(8,1)→(12,1)→(12,9)→(1,9)` back to `(1,5)→(1,4)='>'` facing East, and upon unfolding enters `TEST_U` only to trap permanently in `(7,3) ↔ (7,4)`.

---

### 3.6 Correctness Proof (Completeness and Soundness)

For any edge $`e = (u, v) \in E`$ and incident vertex $`w \in \{u, v\}`$, denote by $`\text{slot}(e, w)`$ (abbreviated `[W]` in `TEST_W` / `PUSH_W_TO_M`) the crate slot `[U]` if $`w = u`$ and `[V]` if $`w = v`$.

#### Completeness (NCL Solvable $`\implies`$ Cityseam Solvable)

Given a legal NCL reversal sequence orienting $`e^*`$ into $`v^*`$, take its **shortest prefix** $`e_1, e_2, \dots, e_k`$ on which $`e^*`$ first becomes oriented into $`v^*`$ (so prior to step $`k`$, $`e^*`$ never points into $`v^*`$, and the omitted release corridor of $`v^*`$ traversing `TEST_V*(e^*)` in Section 3.4 is never needed). We simulate each reversal $`e_t: w_{\text{out}} \to w_{\text{in}}`$ (where $`\{w_{\text{out}}, w_{\text{in}}\} = \{u, v\}`$ are the two endpoints of $`e_t`$) in order:
1. Since reversing $`e_t`$ out of $`w_{\text{out}}`$ is legal, $`w_{\text{out}}`$'s other incident edges $`e'`$ oriented into $`w_{\text{out}}`$ have total weight $`\ge 2`$, and each such crate $`B_{e'}`$ resides at $`\text{slot}(e', w_{\text{out}})`$.
2. Using the Left-Strip choice junctions along the Hallway Loop, the player enters $`w_{\text{out}}`$'s release corridor for $`e_t`$, passes all required $`\text{TEST}_{W_{\text{out}}}`$ checks, executes $`\text{PUSH}_{W_{\text{out}}\text{\_TO\_M}}(e_t)`$ moving $`B_{e_t}`$ from $`\text{slot}(e_t, w_{\text{out}})`$ to `[M]`, and returns to the Hallway Loop.
3. The player next enters the free corridor $`\text{PUSH}_{\text{M\_TO\_}W_{\text{in}}}(e_t)`$, moving $`B_{e_t}`$ from `[M]` to $`\text{slot}(e_t, w_{\text{in}})`$, and returns to the Hallway Loop.
4. After step $`k`$, $`B_{e^*}`$ sits at `[V*]`; entering `TEST_V*(e^*)` passes the check and follows the deterministic win wire `TEST_V*(e^*) -> X` (Lemmas 2 and 3) onto `X`, winning the game.

#### Soundness (Cityseam Solvable $`\implies`$ NCL Solvable)

Suppose there exists a legal action sequence reaching a winning configuration. By Lemmas 1 and 2, whenever the commuter is outside `EDGE(e)` every crate $`B_e`$ rests in $`\{[U], [M], [V]\}`$ (and during step 1 of a two-step push inside `EDGE(e)`, $`B_e`$ briefly occupies intermediate cell `(3,2)` or `(4,3)` before completing the push into $`\{[U], [M], [V]\}`$ on step 2); moreover, entering any failing `TEST` traps the commuter permanently in a 2-tile loop from which `X` is unreachable, so the winning execution contains zero failing `TEST` traversals.

For every vertex $`w \in V`$, define its **physical incoming weight** at any moment as:

```math
W_{\text{phys}}(w) = \sum_{\substack{e \ni w \\ B_e \text{ physically at } \text{slot}(e, w)}} w(e)
```

(Note that any crate resting in `[M]` or in a mid-push intermediate cell `(3,2)`/`(4,3)` contributes weight $`0`$ to both endpoints; this three-state intermediate representation parallels **Asynchronous NCL** [Viglietta 2013], where edge reversals pass through unoriented intermediate states, while Lemma 4 and the shadow orientation $`\sigma`$ below provide a self-contained soundness reduction back to standard synchronous NCL.)

**Lemma 4 (Physical-Weight Invariant)**: At every step along any winning execution, $`W_{\text{phys}}(w) \ge 2`$ holds for all $`w \in V`$.

**Proof (by induction on completed crate traversals, and step-by-step during pushes)**:
- **Base case**: Initially every crate $`B_e`$ is placed at $`\text{slot}(e, \sigma_0(e))`$ according to the valid initial NCL orientation $`\sigma_0`$, so $`W_{\text{phys}}(w) \ge 2`$ for all $`w \in V`$.
- **Inductive step**: By Lemma 2, each `EDGE(e)` traversal causes $`B_e`$ to perform one of four two-step macro-transitions (passing through intermediate cell `(3,2)` or `(4,3)` on step 1):
  1. `[M] -> [U]` or `[M] -> [V]`: leaves $`W_{\text{phys}}`$ unchanged on step 1 and strictly increases the physical weight of the destination endpoint on step 2, preserving the invariant at every step.
  2. `[U] -> [M]`: triggered exclusively via `PUSH_U_TO_M(e)`, whose sole upstream paths traverse $`u`$'s release $`\text{TEST}_{U}`$ checks (testing $`\text{slot}(e', u)`$ on both red edges or the blue edge for an AND vertex, or on one of the other two blue edges for an OR vertex). Because the commuter passes those checks without failing or moving other crates, $`u`$'s **other** incident edges $`e'`$ physically at $`\text{slot}(e', u)`$ already sum to weight $`\ge 2`$; removing $`B_e`$ from `[U]` onto `(3,2)` on step 1 (and onto `[M]` on step 2) therefore leaves $`W_{\text{phys}}(u) \ge 2`$ at every step.
  3. `[V] -> [M]`: symmetric, leaving $`W_{\text{phys}}(v) \ge 2`$ at every step. $`\square`$

Now maintain a **shadow NCL orientation** $`\sigma`$ along the winning execution (initially $`\sigma = \sigma_0`$), preserving the correspondence "$`B_e`$ at `[U]` $`\Rightarrow \sigma(e) = u`$; $`B_e`$ at `[V]` $`\Rightarrow \sigma(e) = v`$":
- **Leaving an endpoint (`[U] -> [M]`, symmetrically `[V] -> [M]`)**: When $`B_e`$ moves `[U] -> [M]`, if $`\sigma(e) = u`$, reverse $`\sigma(e) := v`$ (valid because $`u`$'s physical incoming edges excluding $`e`$ already have weight $`\ge 2`$ and are a subset of $`u`$'s incoming edges in $`\sigma`$); symmetrically, when $`B_e`$ moves `[V] -> [M]`, if $`\sigma(e) = v`$, reverse $`\sigma(e) := u`$.
- **Arriving at an endpoint (`[M] -> [U]`, symmetrically `[M] -> [V]`)**: When $`B_e`$ moves `[M] -> [U]`, if $`\sigma(e) = v`$, reverse $`\sigma(e) := u`$ (valid by **Lemma 4**, since $`W_{\text{phys}}(v) \ge 2`$ without counting $`e`$ at `[M]`, so $`v`$ retains incoming weight $`\ge 2`$ in $`\sigma`$ after removing $`e`$), and otherwise do nothing; symmetrically, when $`B_e`$ moves `[M] -> [V]`, if $`\sigma(e) = u`$, reverse $`\sigma(e) := v`$ (valid by **Lemma 4**, since $`W_{\text{phys}}(u) \ge 2`$ without counting $`e`$), and otherwise do nothing.

Finally, the sole path into `X` passes through `TEST_V*(e^*)`, so at the moment of victory $`B_{e^*}`$ physically rests at `[V*]`, implying $`\sigma(e^*) = v^*`$. Thus the source NCL instance is solvable. Combining Theorems 1 and 2 with Lemmas 1–4 establishes that **`CITYSEAM-SOLVABILITY` is PSPACE-complete**. $`\blacksquare`$

---

## 4. Complexity Landscape of Core Mechanic Fragments ($`\mathbf{P}`$ vs. $`\mathbf{NP\text{-}complete}`$ vs. $`\mathbf{PSPACE\text{-}complete}`$)

Theorem 2 compresses PSPACE-completeness down to $`S = 1`$, $`1`$ commuter, crates, `{ ., #, arrows, X, foundation piles }`. We now chart five canonical mechanic fragments across three complexity tiers (strictly separated assuming $`\mathbf{P} \neq \mathbf{NP}`$ and $`\mathbf{NP} \neq \mathbf{PSPACE}`$, echoing the stateless-vs.-stateful phase transition of [Demaine et al. 2018]):

| Fragment (All with $`1`$ Commuter, Static Base Tiles & Foundation Piles) | Seams $`S`$ | Exact Complexity | Key Mechanism & Reduction |
| :--- | :---: | :---: | :--- |
| Static tiles (`.`, `#`, `O`, arrows, `=`, `X`, foundation piles, rail girders) | Unbounded | **$`\mathbf{P}`$** (Theorem 3) | Zero inter-step memory; 1D DP + BFS |
| Static tiles + Metro `M` | Fixed $`S = O(1)`$, or fixed $`\lvert M \rvert = O(1)`$ (incl. original $`\le 2`$) | **$`\mathbf{P}`$** (Theorem 3) | Poly fold sets, or constant-station 1D DP |
| Static tiles + **Metro `M`** (row-major multi-station) | **Unbounded $`S`$ & unbounded $`\lvert M \rvert`$** | **$`\mathbf{NP\text{-}complete}`$** (Theorem 4) | Width-$`\le 2`$ strip cover (Vertex Cover) |
| Static tiles + **Water / Fire / Timber (`~`, `F`, `B`)** | **Fixed $`S = 1`$** | **$`\mathbf{NP\text{-}complete}`$** (Theorem 5) | Monotone memory (Monotone 3-SAT) |
| Static tiles + **Crates** (zero pits/sensors/gates) | **Fixed $`S = 1`$** | **$`\mathbf{PSPACE\text{-}complete}`$** (Theorem 2) | Reusable writable memory (NCL) |

> **Scope Note**: This table classifies five canonical fragments rather than establishing an exhaustive dichotomy/trichotomy over all possible Cityseam feature subsets. The exact complexity of other crate-free fragments—including unbounded-$`S`$ Water/Fire/Timber (where avoiding unintended quenching during two-axis fold reconfiguration between tile changes can preclude polynomial-diameter fold transitions, leaving whether it stays in $`\mathbf{NP}`$ or rises in complexity open), sweeper bots, express vans, sensor pads with crossing gates, timed traffic signals `T`/`t` (whose frozen phases can act as persistent memory bits), multiple commuters, and the pile-free $`S = 1`$ variant of Remark 4.1—remains open for future work.

---

### Theorem 3 (Static Single-Commuter, Fixed-Seam Metro & Constant-Station Metro $`\in \mathbf{P}`$)

> 1. Consider any board with **$`1`$ commuter** and static tiles `{ ., #, O, arrows, glide lane '=', X, foundation piles, rail girders }` (no crates, other movers, traffic signals, fire/timber/water, or metro stations). Even with **unbounded seams $`S`$**, solvability is decidable in **$`\mathbf{P}`$**.
> 2. If **metro stations `M`** are also included under a **fixed constant seam bound $`S = O(1)`$** (even with arbitrarily many stations), solvability remains in **$`\mathbf{P}`$**.
> 3. If **at most a constant number of metro stations `M`** are included ($`|M| = c = O(1)`$, in particular the original game's $`\le 2`$ paired stations), solvability remains in **$`\mathbf{P}`$** even with **unbounded seams $`S`$**.

**Proof**: Because Stitch and Snip do not move the commuter and have no usage cap, the player can completely clear and rebuild any valid set of $`\le S`$ folds before every Step. Consequently, **folds carry zero persistent memory across steps** (tucking the commuter during a Step is merely a no-op).

The cross-step state space therefore has at most $`4WH`$ non-lethal states $`V = \{(x, y, d)\}`$. Construct the directed transition graph $`G_{\text{trans}} = (V, E_{\text{trans}})`$ with edge $`(x, y, d) \to (x', y', d')`$ iff there exists a valid set of $`\le S`$ folds leaving $`(x, y)`$ active under which one Step moves the commuter from $`(x, y, d)`$ to $`(x', y', d')`$ (with $`d'`$ incorporating any landing arrow override).

- **Part 2 (with Metro `M` and fixed constant $`S = O(1)`$)**: There are at most $`2(W + H)`$ legal width-$`\le 2`$ folds on the board, hence at most $`O((W + H)^S)`$ valid fold sets of size $`\le S`$, which is $`\text{poly}(W, H)`$ for any **fixed constant** $`S = O(1)`$ (in parameterized-complexity terms, this places the fragment in **$`\mathbf{XP}`$** parameterized by $`S`$, while whether it is fixed-parameter tractable $`\mathbf{FPT}`$ in $`S`$ remains open; by contrast, variable input $`S`$ with unbounded $`|M|`$ becomes NP-complete by Theorem 4). Enumerating all valid fold sets for each $`(x, y, d) \in V`$ builds $`G_{\text{trans}}`$ in polynomial time, followed by a single BFS.
- **Part 1 (without Metro, unbounded $`S`$)**: Without loss of generality, consider $`(x, y, \text{E})`$ (the other three directions are symmetric, using row folds and $`y`$-girders for vertical movement). Because one-step movement occurs strictly along row $`y`$, row $`y`$ must remain active and any horizontal folds on other rows leave row-$`y`$ column adjacency unchanged (hence discarding all horizontal folds never increases cost). Along the column axis, every column required to stay active during a valid 1-step transition (the start column $`x`$, each traversed active `=` column, the landing column $`x'`$, and any exposed blocking wall column $`w`$) cannot be folded; therefore every vertical fold in any valid fold set lies strictly inside one of the disjoint open intervals between consecutive required active columns, and any fold outside the transition span can be dropped without changing the outcome. On any open interval $`(a, b)`$ ($`a < b`$) of length $`L = b - a - 1`$ free of $`x`$-axis locks, width-$`\le 2`$ folds require at least $`\lceil L / 2 \rceil`$ folds, and greedily packing width-$`2`$ folds (with at most one width-$`1`$ fold if $`L`$ is odd) attains this exact bound while keeping column $`x`$ and row $`y`$ active (automatically preserving the legality requirement that at least one active column and row remain). Accordingly, define the minimum number of disjoint legal width-$`\le 2`$ vertical folds covering $`(a, b)`$:

```math
\text{fold}(a, b) = \begin{cases} \lceil (b - a - 1) / 2 \rceil & \text{if no column in } (a, b) \text{ has a foundation pile} \\ & \text{or } x\text{-girder on any row} \\ +\infty & \text{otherwise} \end{cases}
```

Define the minimum folds needed to make the next active cell immediately east (resp. west) of column $`i`$ a wall `#` or board edge:

```math
\begin{aligned} \text{block}_E(i) &= \min\!\Big(\text{fold}(i, W),\; \min_{\substack{w > i \\ \text{tile}(w, y) = \#}} \text{fold}(i, w)\Big), \\ \text{block}_W(i) &= \min\!\Big(\text{fold}(-1, i),\; \min_{\substack{w < i \\ \text{tile}(w, y) = \#}} \text{fold}(w, i)\Big) \end{aligned}
```

Every non-lethal 1-step transition from $`(x, y, \text{E})`$ falls into one of three exhaustive cases:

1. **Direct East step onto a non-glide-lane tile ($`x' > x`$, $`\text{tile}(x', y) \notin \{\#, =, O\}`$)**: minimum fold cost is $`\text{fold}(x, x')`$.
2. **East glide across glide lanes `=`**: For every $`i > x`$ with $`\text{tile}(i, y) = \texttt{=}`$, compute by 1D dynamic programming the minimum folds in $`(x, i)`$ leaving $`i`$ active and making every active cell in $`(x, i)`$ a `=` tile:

   $`\displaystyle \text{dp}_E[i] = \min\!\Big(\text{fold}(x, i),\; \min_{\substack{x < j < i \\ \text{tile}(j, y) = \texttt{=}}} \big(\text{dp}_E[j] + \text{fold}(j, i)\big)\Big)`$

   - Stopping **on a glide-lane tile $`x'`$** ($`\text{tile}(x', y) = \texttt{=}`$) requires the next active cell east of $`x'`$ to be `#` or the board edge; since $`x'`$ remains active, the intervals $`(x, x')`$ and $`(x', W)`$ are disjoint, giving minimum total cost $`\text{dp}_E[x'] + \text{block}_E(x')`$.
   - Stopping **on a non-glide-lane tile $`x'`$** ($`\text{tile}(x', y) \notin \{\#, =, O\}`$) has minimum total cost $`\min_{x < j < x',\, \text{tile}(j, y) = \texttt{=}} \big(\text{dp}_E[j] + \text{fold}(j, x')\big)`$.
3. **Bounce off an East obstacle (reversing to $`\bar{d} = \text{W}`$)**: First pay $`\text{block}_E(x)`$ to expose an east obstacle. Because $`(x, W)`$ and $`(-1, x)`$ lie on strictly opposite sides of active column $`x`$, their fold counts add directly:
   - **Stationary bounce ($`x' = x`$)**: when west is also blocked, the commuter stays at $`(x, y)`$ facing $`\text{W}`$ (overridden if $`(x, y)`$ is an arrow), at total cost $`\text{block}_E(x) + \text{block}_W(x)`$.
   - **Backward West step or West glide-lane slide ($`x' < x`$)**: compute the symmetric west subproblem via $`\text{dp}_W[i]`$ and $`\text{block}_W(i)`$ and add $`\text{block}_E(x)`$.

Checking cost $`\le S`$ builds all outgoing edges from $`(x, y, d)`$ in $`O(\max(W, H)^2)`$ time, constructing $`G_{\text{trans}}`$ in $`O(WH \cdot \max(W, H)^2)`$ total time, followed by a single BFS to test reachability of any goal state $`(x_X, y_X, d)`$.

- **Part 3 (with constant-count Metro $`|M| = c = O(1)`$ and unbounded $`S`$)**: If $`c = 0`$, Part 1 applies directly; assume $`c \ge 1`$ below and list all metro stations in row-major order as $`M_1, \dots, M_c`$. From any $`(x, y, \text{E})`$ (the other three directions are symmetric):
  1. **Non-Metro Landings & Stationary Bounces**: Landings on non-`M` cells and stationary bounces (zero displacement, so no warp triggers) are handled verbatim by Part 1.
  2. **Metro Outcome Enumeration**: For any displaced landing onto a metro station $`M_a = (x_a, y)`$ ($`x_a \neq x`$) on row $`y`$, there are exactly $`c`$ possible outcomes: staying at $`M_a`$ (all other $`c - 1`$ stations folded), or warping to some partner $`M_b`$ ($`b \neq a`$, requiring $`M_b`$ to remain active and every station $`M_j \neq M_a`$ preceding $`M_b`$ in row-major order to be folded).
  3. **Constant-Station Covering Branching**: For each outcome, temporarily mark column $`x_b`$ (if warping) as locked and forbid folding row $`y_b`$ as well as row $`y`$. For each station $`M_j = (x_j, y_j)`$ that must be folded, branch over the at most $`6`$ legal width-$`\le 2`$ folds covering it (at most $`3`$ half-open row intervals containing $`y_j`$: $`[y_j, y_j+1)`$, $`[y_j-1, y_j+1)`$, $`[y_j, y_j+2)`$, or at most $`3`$ half-open column intervals containing $`x_j`$ while keeping $`x`$ and $`x_a`$ active). Conversely, in any optimal fold set realizing the outcome, at least one fold must cover $`x_j`$ or $`y_j`$ and therefore belongs to these $`\le 6`$ candidates; deduplicating identical folds and discarding overlaps thus preserves exact optimality across at most $`6^{c-1} = O(1)`$ valid disjoint pairs $`(P^*_x, P^*_y)`$.
  4. **Modified 1D DP under Pre-Selected Folds**: Horizontal folds $`P^*_y`$ are independent of row-$`y`$ column folds (adding $`|P^*_y|`$ directly), while vertical folds $`P^*_x`$ pre-pay $`|P^*_x|`$ seams and are incorporated into Part 1's 1D DP by replacing $`\text{fold}(a, b)`$ with $`\text{fold}_{P^*_x}(a, b)`$: $`+\infty`$ if any $`[a_t, b_t) \in P^*_x`$ covers endpoint $`a`$ or $`b`$, and otherwise the sum of $`\text{fold}(\cdot, \cdot)`$ over the disjoint uncovered column sub-intervals left in $`\{a+1, \dots, b-1\}`$ after removing every $`\{a_t, \dots, b_t-1\} \subseteq \{a+1, \dots, b-1\}`$ for $`[a_t, b_t) \in P^*_x`$ (skipping columns covered by $`P^*_x`$ as inactive).

  Outgoing edges from $`(x, y, d)`$ take $`O(c^2 \cdot 6^c \cdot \max(W, H)^2)`$ time, so constructing $`G_{\text{trans}}`$ and running a single BFS takes $`O(WH \cdot c^2 \cdot 6^c \cdot \max(W, H)^2)`$ total time—polynomial for any fixed $`c = O(1)`$, and fixed-parameter tractable (**$`\mathbf{FPT}`$**) parameterized by $`c = |M|`$ since the exponent of $`W, H`$ is independent of $`c`$. $`\blacksquare`$

---

### Theorem 4 (Single Commuter + Unbounded Metro `M` + Unbounded Seams $`S`$ is $`\mathbf{NP\text{-}complete}`$)

> Even restricted to **$`1`$ commuter**, floor `.`, walls `#`, metro stations `M`, goal station `X`, and foundation piles (**no** crates, arrows, glide lanes, pits, water/fire/timber, sensor pads, or crossing gates), when **both the seam bound $`S`$ and the number of metro stations $`|M|`$ are unbounded** (under the generalized row-major pairing rule of Section 1.2), `CITYSEAM-SOLVABILITY` is **$`\mathbf{NP\text{-}complete}`$**.

**Proof**:
1. **Membership in $`\mathbf{NP}`$**: Folds carry zero inter-step memory, so any solvable instance admits a simple winning path of at most $`4WH`$ Steps (with at most $`W + H`$ Snips and $`W + H`$ Stitches before each Step), giving a polynomial-length witness of size $`O(WH(W + H))`$ verifiable in polynomial time.
2. **$`\mathbf{NP\text{-}hardness}`$ (Reduction from Vertex Cover [Karp 1972])**:
   Given a simple undirected graph $`H = (V, E)`$ with $`n = |V|`$, $`m = |E| \ge 1`$, and integer budget $`k \in \{1, \dots, n\}`$ (if $`m = 0`$ the instance is trivially YES; Vertex Cover remains NP-complete on non-empty graphs with $`1 \le k \le n - 1`$), decide whether $`H`$ has a vertex cover $`C \subseteq V`$ of size $`|C| \le k`$. Construct a $`(2n + 9) \times (4m + 3)`$ board (with core schematic shown in Figure 5(a), which omits redundant locked padding columns for readability) with seam limit **$`S = k + m`$**:
   - **Columns**: Assign each vertex $`v_i`$ ($`0 \le i < n`$) a pile-free column $`c(v_i) = 2i + 1`$ (flanked by locked columns $`2i`$ and $`2i + 2`$, permitting only width-$`1`$ column folds); let $`c_{\text{lk}} = 2n + 2`$ be a locked middle column; reserve locked columns $`2n + 3 \dots 2n + 7`$ for the bottom start/goal lane.
   - **Edge Bands (Rows $`1 \dots 4m`$, strictly above the bottom row in row-major order)**: Each edge $`e_j = (u_j, v_j)`$ ($`0 \le j < m`$) occupies three consecutive pile-free rows $`r_{j,1} = 4j + 1`$, $`r_{j,2} = 4j + 2`$, $`r_{j,3} = 4j + 3`$, followed by a wall separator row $`4j + 4`$. Place exactly three metro stations `M` at $`(c(u_j), r_{j,1})`$, $`(c_{\text{lk}}, r_{j,2})`$, and $`(c(v_j), r_{j,3})`$, with `#` everywhere else on these rows.
   - **Bottom Commuter Row ($`y_{\text{bot}} = 4m + 1`$)**: Place `.`, `M` ($`M_{\text{in}}`$), `#`, `M` ($`M_{\text{out}}`$), `X` across locked columns $`2n + 3 \dots 2n + 7`$, and `#` elsewhere. Place foundation piles on row $`0`$, every separator row $`4j + 4`$, row $`y_{\text{bot}}`$, and row $`4m + 2`$ across all **non-vertex columns**—locking every non-vertex column and every separator/bottom row while leaving each vertex column $`c(v_i)`$ (width $`1`$) and each edge band $`\{r_{j,1}, r_{j,2}, r_{j,3}\}`$ (width $`1`$ or $`2`$) foldable.
   - **Initial Configuration**: $`P_0 = \emptyset`$; $`1`$ commuter at $`(2n + 3, y_{\text{bot}})`$ facing East.

   **Equivalence**:
   - **1×1 Trap Isolation**: Row $`y_{\text{bot}}`$ and all five cells on it are locked, so Step 1 necessarily moves the commuter onto $`M_{\text{in}}`$. Because $`H`$ is simple ($`u_j \neq v_j`$), every edge metro station above $`y_{\text{bot}}`$ is surrounded by `#` on all four sides, flanked by locked `#` columns and bounded above/below by locked `#` separator rows. If *any* of the $`3m`$ edge stations above $`y_{\text{bot}}`$ remains active on Step 1, row-major selection warps the commuter into that $`1 \times 1`$ sealed cell where it stays stationary forever (never moving onto a metro tile again and never reaching `X`). Thus **the board is solvable $`\iff`$ there exists a valid fold set $`P`$ of size $`\le k + m`$ covering all $`3m`$ edge stations** (making $`M_{\text{out}}`$ the unique active partner of $`M_{\text{in}}`$, so Step 1 warps to $`M_{\text{out}}`$ and Step 2 lands on `X`).
   - **Completeness**: Given a vertex cover $`C \subseteq V`$ of size $`|C| \le k`$, fold all $`|C|`$ width-$`1`$ column folds $`\{(x, c(v), c(v) + 1) \mid v \in C\}`$. For each edge $`e_j = (u_j, v_j)`$, at least one of $`u_j, v_j`$ lies in $`C`$, leaving at most two adjacent rows of $`\{r_{j,1}, r_{j,2}, r_{j,3}\}`$ uncovered—covered by $`1`$ width-$`2`$ row fold: $`(y, r_{j,2}, r_{j,3} + 1)`$ (covering the half-open interval $`[r_{j,2}, r_{j,3} + 1) = \{r_{j,2}, r_{j,3}\}`$) if $`u_j \in C`$, or $`(y, r_{j,1}, r_{j,2} + 1)`$ (covering $`[r_{j,1}, r_{j,2} + 1) = \{r_{j,1}, r_{j,2}\}`$) if $`v_j \in C`$. Total folds: $`|C| + m \le k + m = S`$.
   - **Soundness**: Given a valid fold set $`P`$ ($`|P| \le k + m`$) covering all $`3m`$ edge stations, partition $`P = P_x \sqcup P_y`$ into column folds and row folds, let $`C = \{v \in V \mid c(v) \text{ is folded in } P_x\}`$ (so $`|P_x| = |C|`$), and let $`U \subseteq E`$ be the set of edges uncovered by $`C`$. Because row $`0`$ and every separator row $`4j + 4`$ ($`0 \le j < m`$) are pile-locked on all non-vertex columns, every legal row fold in $`P_y`$ is contained entirely inside a single edge band $`\{r_{j,1}, r_{j,2}, r_{j,3}\}`$, so the row-fold subsets $`P_{y,j}`$ belonging to distinct bands $`j = 0, \dots, m - 1`$ are pairwise disjoint ($`|P_y| = \sum_{j=0}^{m-1} |P_{y,j}|`$). For every edge $`e_j`$, station $`(c_{\text{lk}}, r_{j,2})`$ lies in a locked column, so $`|P_{y,j}| \ge 1`$; for every edge $`e_j \in U`$, all three stations on rows $`r_{j,1}, r_{j,2}, r_{j,3}`$ are uncovered by $`P_x`$, and since each fold has width $`\le 2`$, covering three rows requires $`|P_{y,j}| \ge 2`$. Summing across all bands gives $`|P| = |P_x| + \sum_{j=0}^{m-1} |P_{y,j}| \ge |C| + m + |U|`$, which with $`|P| \le k + m`$ yields $`|C| + |U| \le k`$. Adding one arbitrary endpoint $`u_e`$ for each $`e \in U`$ produces a valid vertex cover $`C' = C \cup \{u_e \mid e \in U\}`$ of size $`|C'| \le |C| + |U| \le k`$. $`\blacksquare`$

---

### Theorem 5 (Single Commuter + Water/Fire/Timber + Single Seam $`S = 1`$ is $`\mathbf{NP\text{-}complete}`$)

> Even restricted to **$`S = 1`$ seam**, **$`1`$ commuter**, floor `.`, walls `#`, arrows, water `~`, fire `F`, timber `B`, goal station `X`, and foundation piles (**no** crates, metro stations, sensor pads, crossing gates, or pits), `CITYSEAM-SOLVABILITY` is **$`\mathbf{NP\text{-}complete}`$** (membership in $`\mathbf{NP}`$ also holds for any fixed constant $`S = O(1)`$).

**Proof**:
1. **Membership in $`\mathbf{NP}`$**: Tile mutations are strictly monotone (`Timber B -> Fire F -> Floor .`, at most $`2`$ changes per cell), allowing at most $`2WH`$ tile-change events in any execution. Between consecutive tile changes, the number of `(commuter_state, fold_set)` configurations is $`O(WH \cdot (W + H)^S)`$ (even though water-quenches-fire can trigger immediately on Stitch or Snip, a shortest unchanged segment never repeats a configuration; note that unlike static Theorem 4, folds shielding adjacent `F`/`~` pairs cannot be freely reset to $`\emptyset`$ without quenching, which is why the witness bound tracks the fold set and fixes $`S = O(1)`$). Hence any solvable instance has a winning witness of polynomial length $`O((WH)^2 (W + H)^S)`$ for any fixed constant $`S = O(1)`$.
2. **$`\mathbf{NP\text{-}hardness}`$ (Reduction from Monotone 3-SAT [Gold 1978; Garey & Johnson 1979, Problem LO2], $`S = 1`$)**:
   A Monotone 3-SAT instance consists of variables $`x_1, \dots, x_n`$ and $`m \ge 1`$ non-empty clauses $`C_1, \dots, C_m`$ (if $`m = 0`$ the empty conjunction is trivially satisfiable; NP-hardness holds for $`m \ge 1`$) where every clause is either purely positive ($`C^+`$) or purely negative ($`C^-`$) with $`1 \le |C_j| \le 3`$ literals (our layout below handles any clause size $`1 \le |C_j| \le 3`$ natively without duplicating literals or requiring planarity; stacking positive clauses above and negative clauses below a central variable band mirrors the rectilinear half-plane organization of Planar Monotone 3-SAT [de Berg & Khosravi 2010, 2012], while the private $`6`$-column slice layout compiles arbitrary Monotone 3-SAT instances directly). We give an explicit $`S = 1`$ grid coordinate construction (core gadgets shown in Figure 5(b)), placing foundation piles along column $`0`$ on all rows and row $`0`$ on all non-foldable columns (**locking every row**, with every foldable column flanked on both sides by locked columns so only width-$`1`$ vertical folds are legal):
   - **Global Coordinate Partition & Normative Row-by-Row Specification (stamping precedence: (1) fill grid with `#` $`\to`$ (2) stamp clause corridors, gates, arrows, and vertical `x_L` shaft $`\to`$ (3) stamp central variable mutex cores and trunks $`\to`$ (4) stamp vertical `B` fuses along each `c_fs` last, overwriting any crossed corridor `.` or separator `#` cell)**[^4]:
     - **Columns (left to right)**:
       1. **Left Margin (cols $`0 \dots 7`$)**: cols $`0, 2, 7`$ locked separator columns (defaulting to `#`); `x_L = 1` locked vertical return shaft; cols $`3, 4`$ locked Waiting Loop floor cells; `c_launch = 5` foldable launch column (defaulting to `#`, including on Clause 1's entry row; set to `.` on subsequent clauses' entry rows `r0+1` and non-final return rows `r0+5`); col $`6`$ locked launch-out column. On the first clause's entry row, cols $`0 \dots 7`$ read `###..#>.` (unfolded, the commuter oscillates $`(3, r_{1,\text{in}}) \leftrightarrow (4, r_{1,\text{in}})`$; folding `c_launch` for 1 step releases it onto $`(6, r_{1,\text{in}})`$ (`>`) and through `.` at col $`7`$ into Clause 1); on every subsequent clause's entry row, `(x_L, r0+1) = '>'` and cols $`2 \dots 7`$ are `.`.
       2. **Variable Intervals $`I_1, \dots, I_n`$ (separated by $`1`$ locked `#` column)**: Each $`I_i`$ is strictly partitioned left-to-right into `[positive literal 6-col slices (strictly left of c_T(i))] | [1 locked '#' separator] | [5-col Variable Mutex: x_BT, c_T(i), x_F, c_F(i), x_BF] | [negative literal 6-col slices (strictly right of c_F(i))]`. Each literal occurrence occupies a disjoint **6-column slice** (offset `base`): `[base: # (locked)] [c_pk = base+1 (locked for the clause's rightmost literal; foldable for all earlier literals)] [x_water = base+2 (locked)] [x_gate = base+3 (locked)] [x_buf = base+4 (locked)] [c_fs = base+5 (foldable)]`. Because every slice starts with locked `#` and is followed by locked `#`, every fuse column $`c_{\text{fs}}`$ is separated from any neighboring literal's `x_buf` by $`4`$ columns (`#`, `c_pk`, `~`, `B_gate`—three locked), making static cross-ignition impossible.
       3. **Right Margin (3 cols)**: Immediately right of $`I_n`$'s trailing locked `#` separator (at `W - 4`) sit `[W - 3: locked '#' buffer, W - 2: locked vertical shaft x_R, W - 1: '#' border]`.
     - **Rows (top to bottom) & Exact Cell Template**: Rows $`0`$ and $`H - 1`$ are `#` borders. The upper half stacks $`m_+`$ disjoint **6-row full-width bands** for positive clauses (starting at `r0`); the center holds a **7-row variable trunk & mutex band** (starting at `y_CB`); the lower half stacks $`m_-`$ disjoint 6-row bands for negative clauses in the **exact same top-to-bottom row order** (`r0+1` entry through `r0+5` return, *not* vertically mirrored). For clause $`j`$, sort its literals by `c_pk` ascending and let `minGate` and `maxPk` be the leftmost `x_gate` and rightmost `c_pk`:
       - **6-Row Clause Band (`r0 .. r0+5`)**:
         - `r0` (locked separator): `#` across the row (except `(x_L, r0) = '.'` connecting the previous non-final clause downward);
         - `r0+1` (entry row): `.` from col $`7`$ to `maxPk` on the first clause (from `x_L+1` to `maxPk` on subsequent clauses); for each literal of clause $`j`$, set `(c_pk) = 'v'` and `(x_water) = (x_gate) = '.'` (forming the unburned gate bounce ceiling);
         - `r0+2` (turn row): for each literal, set `(c_pk) = '>'`, `(x_water) = '.'`, `(x_gate) = 'v'`;
         - `r0+3` (gate row): for each literal, set `(x_water) = '~'`, `(x_gate) = 'B'`, `(x_buf) = 'B'`, `(c_fs) = 'B'`;
         - `r0+4` (Eastbound exit row): `.` on `minGate .. x_R - 1`, `>` at each literal's `x_gate`; on the final clause set `(x_R, r0+4) = 'X'`, otherwise `'v'`;
         - `r0+5` (Westbound return row, non-final clauses only): `(x_R) = '<'`, `.` on `x_L+1 .. x_R-1`, `(x_L) = 'v'`, with `.` extending straight down column `x_L` through `r0+6` (and across `y_CB .. y_CB+6` when crossing the central band) into the next clause's entry row `r0'+1`.
       - **7-Row Central Band (`y_CB .. y_CB+6`) & Vertical Fuses**: `y_CB`, `y_CB+3`, `y_CB+6` are `#` separators (except the vertical `x_L = '.'` shaft when both positive and negative clauses exist, and crossing vertical fuses `B` on `y_CB`/`y_CB+6`); `y_top = y_CB+2` and `y_bot = y_CB+4` hold each variable's $`3 \times 5`$ mutex core (below); `y_trunk+ = y_CB+1` fills `B` across `minPosFs(i) .. x_BT(i)` for each $`x_i`$ with positive occurrences and extends `B` vertically up each positive literal's `c_fs` from `y_trunk+` to its gate row `r0+3` (overwriting crossed corridor `.` and separator `#` cells); `y_trunk- = y_CB+5` fills `B` across `x_BF(i) .. maxNegFs(i)` for each $`x_i`$ with negative occurrences and extends `B` vertically down each negative literal's `c_fs` from `y_trunk-` to its gate row `r0+3` (likewise overwriting crossed cells).
   - **Variable Mutex & Trunk Isolation**: The $`3 \times 5`$ mutex core in the central band leaves only columns $`c_T(i)`$ and $`c_F(i)`$ pile-free (separated by locked fire column `x_F(i)`):
     ```text
     Top row (TRUE):   B_T(i)  .[c_T]  F_T(i)  .[c_F]   ~
     Mid row (wall):     #       #       #       #      #
     Bot row (FALSE):    ~     .[c_T]  F_F(i)  .[c_F]  B_F(i)
     ```
     Both `y_trunk+` and `y_trunk-` hold `#` at `c_T(i)`, `x_F(i)`, and `c_F(i)`, so neither trunk statically contacts `F_T(i)` or `F_F(i)`:
     - Folding $`c_T(i)`$ first: on the **Stitch** itself, bottom-row water `~` becomes adjacent to $`F_F(i)`$ and **immediately quenches $`F_F(i)`$ into floor forever**; if $`c_T(i)`$ remains folded on a subsequent **Step**, top-row $`F_T(i)`$ ignites $`B_T(i)`$, spreading fire along $`x_i`$'s upper trunk into all its positive fuses (if snipped before stepping, neither polarity is ignited yet, and $`F_F(i)`$ remains permanently quenched). Later folding $`c_F(i)`$ can never ignite $`B_F(i)`$.
     - Folding $`c_F(i)`$ first is completely symmetric: it permanently quenches $`F_T(i)`$ on the Stitch itself, and only $`B_F(i)`$ can subsequently ignite along the lower trunk into all negative fuses.
   - **Auto-Quenching Clause Gates, Gate Oscillation & Positive/Negative Fuse Crossing Asymmetry**:
     - On the exact step fire reaches a literal's locked $`B_{\text{gate}}`$, it ignites (`B -> F`) and is **immediately extinguished at the end of that same step by adjacent locked water `(x_water, r0+3)='~'` into passable floor `.`**. While $`B_{\text{gate}}`$ remains unburned, the commuter drops via `(c_pk, r0+1)='v'` → `(c_pk, r0+2)='>'` → `(x_gate, r0+2)='v'`, bounces North off `B` onto `(x_gate, r0+1)='.'`, hits locked `#` at `(x_gate, r0)`, and oscillates inside locked column `x_gate` (`(x_gate, r0+1) <-> (x_gate, r0+2)`), trapped permanently if never ignited.
     - **Positive vs. Negative Fuse Crossings & Unfolded Bounce Analysis**: Because both halves use the same top-to-bottom clause row order, a **positive** clause's own vertical fuses descend from `r0+3` through its own **exit (`r0+4`) and return (`r0+5`) rows** (and through inner positive bands below), whereas a **negative** clause's own vertical fuses ascend from `r0+3` through its own **turn (`r0+2`) and entry (`r0+1`) rows** (and through inner negative bands above). Note that each literal's `c_fs = base+5` lies strictly east of its turn cells `c_pk(base+1) -> x_water(base+2) -> x_gate(base+3)`, so a negative fuse never blocks its own literal's turn row. Whenever any horizontal corridor (entry, exit, or return) crosses a vertical fuse column $`c_{\text{fs}}`$, folding $`c_{\text{fs}}`$ for $`1`$ step bridges safely across it (whether `B` or `F`). If left **unfolded**, bouncing off unburned `B` on an exit row travels West back to `(x_gate, r0+4)='>'` (turning East); on a return row bounces East and travels back toward `(x_R, r0+5)='<'` (turning West, or bouncing between unburned fuses inside that same return row); and on an entry row travels West at most back to the left-margin `>` (turning East) or drops into an earlier literal `c_pk` of the *same* clause (still requiring a burned locked $`B_{\text{gate}}`$ of that clause)—never skipping a clause or escaping to another band.
   - **Global Static Connectivity & Arbitrary-Timing Fold Safety Invariants**:
     - **Invariant A (Fire & Timber Isolation)**: On the initial grid, every 4-connected `B` component contains exactly $`1`$ mutex anchor (`B_T(i)` or `B_F(i)`) and touches `~` solely at its own literal gates, with zero static cross-variable or cross-polarity timber adjacency. Moreover, because $`S = 1`$ and every foldable column $`c`$ is flanked by locked columns (only width-$`1`$ vertical folds are legal), folding column $`c`$ brings only horizontal neighbor pairs $`(c - 1, c + 1)`$ into adjacency. Exhaustively classifying all five foldable column classes across every row $`y`$ (conservatively treating every `B` as potentially burning `F`):

       | Foldable Column Class | Row(s) | Adjacent Pair $`(c-1, c+1)`$ | Fire / Timber / Water Isolation |
       | :--- | :--- | :--- | :--- |
       | $`c_T(i)`$ | `y_top` / `y_bot` | `(B_T(i), F_T(i))` / `(~, F_F(i))` | Intended mutex action (quenches $`F_F`$, ignites $`B_T`$) |
       | $`c_T(i)`$ | All other rows | `x_F(i)` at $`c+1`$ is `#` or `.` | Zero unintended fire/timber or fire/water pair |
       | $`c_F(i)`$ | `y_top` / `y_bot` | `(F_T(i), ~)` / `(F_F(i), B_F(i))` | Symmetric mutex action (quenches $`F_T`$, ignites $`B_F`$) |
       | $`c_F(i)`$ | All other rows | `x_F(i)` at $`c-1`$ is `#` or `.` | Zero unintended fire/timber or fire/water pair |
       | $`c_{\text{fs}}`$ | Own gate row `r0+3` | `(B_buf, #)` | Right neighbor is locked `#` separator |
       | $`c_{\text{fs}}`$ | Own trunk row | Same-variable, same-polarity `(B, B)`, `(#, B)`, or `(B, #)` | Strictly internal to the same `B` component (or `#` separator) |
       | $`c_{\text{fs}}`$ | All other rows | `#` or `.` | Zero `(B/F, B/F)` or `(B/F, ~)` pair |
       | $`c_{\text{pk}}`$ | Own gate row `r0+3` | `(#, ~)` | Left neighbor is locked `#` separator |
       | $`c_{\text{pk}}`$ | Own trunk row | Same-variable, same-polarity `(B, B)` or `(#, #)` | Same-component only (no cross-component fire/timber or water contact) |
       | $`c_{\text{pk}}`$ | All other rows | `#` or `.` | Zero fire/timber or fire/water pair |
       | $`c_{\text{launch}}`$ | Every row | `#`, `.`, or `>` (strictly left of $`I_1`$) | Zero fire/timber or fire/water pair |
     - **Invariant B (Locked-Row Vertical Partition & Monotone Band Progression under Arbitrary-Timing Folds)**: Because **every row is pile-locked**, no vertical fold at any time can ever bridge across a horizontal `#` separator row or skip a locked gate column `x_gate`. Partitioning the board along separator rows `r0` and the central 7-row band:
       - The **only passable (survivable)** vertical connection from clause band $`j`$'s upper corridor (`r0+1`, `r0+2`) to its lower corridor (`r0+4`, `r0+5`) passes through clause $`j`$'s locked gate cells `(x_gate, r0+3)` (all other non-`#` cells on `r0+3` are lethal `~`, `x_buf`, or vertical fuse cells `c_fs`; by Invariant A, neither `x_buf` nor any `c_fs` cell ever touches `~`, so they remain permanently impassable `B` or lethal `F` and never become `.`);
       - The **only passable (survivable)** vertical connection from clause band $`j`$ to band $`j+1`$ is the single `.` shaft in locked column `x_L` (entered solely via `(x_L, r0+5)='v'`; all other non-`#` cells on separator row `r0` are crossing vertical fuse cells `c_fs`, which by Invariant A likewise remain permanently impassable `B` or lethal `F`).
       No legal vertical fold at any timing breaks this vertical partition: `c_launch` only releases from the Waiting Loop onto $`(6, r_{1,\text{in}})`$ (`>`) and shortens open `.`↔`.` corridors on subsequent entry/return rows; `c_T`/`c_F` only shorten open `.`↔`.` corridors without touching `x_L` or any `x_gate`; `c_fs` only bridges horizontally across one vertical fuse; `c_pk` on `r0+1` only skips a non-rightmost literal's `v` within the *same* clause (the rightmost literal's `c_pk` is locked, so no fold can bypass the entire entry row), and on `r0+4`/`r0+5` only shortens the same horizontal corridor; tucking the commuter itself merely freezes it in place.
   - **Initial Configuration**: Set $`P_0 = \emptyset`$, and place the single commuter at $`(3, r_{1,\text{in}})`$ facing East.
   - **Completeness and Soundness**:
     - **Completeness**: Given a satisfying assignment, the player assigns every variable via $`c_T(i)`$ or $`c_F(i)`$ (keeping the column folded for 1 Step to ignite its anchor) while the commuter oscillates in the Waiting Loop, waits until all chosen fuses burn and auto-quench their gates to `.` (decoupling completeness from fuse burn lengths), releases the commuter via $`c_{\text{launch}}`$, routes each clause through an open literal gate (folding each skipped $`c_{\text{pk}}`$ or crossed $`c_{\text{fs}}`$ for 1 step; because every two foldable columns are separated by at least one locked `.` column along every corridor, the commuter always lands on a locked `.` tile between them to Snip and Stitch sequentially, so $`S = 1`$ suffices throughout), and reaches $`(x_R, r_{m,\text{out}})`$ (`X`).
     - **Soundness**: Given any legal winning run (allowing arbitrary-timing Stitch/Snip/Step), set $`x_i = \text{TRUE}`$ iff $`B_T(i)`$ ever ignited. By **Invariant A**, at most one of $`B_T(i), B_F(i)`$ ever burns, and any gate `(x_gate, r0+3)` becomes `.` **only if** its literal's variable polarity ignited. By **Invariant B**, reaching $`(x_R, r_{m,\text{out}})`$ (`X`) from $`(3, r_{1,\text{in}})`$ must descend sequentially through every clause band $`j = 1, \dots, m`$, traversing at least one open (`.`) locked gate `(x_gate, r0+3)` per band, certifying that every clause has a true literal. $`\blacksquare`$

![Figure 5: Core Gadgets for Both NP-Complete Fragments (Theorem 4 Metro & Theorem 5 Fire/Water/Timber)](../proof/assets/fig5_np_gadgets_en.png)

---

### Remark 4.1 (Open Problem: Pile-Free $`S = 1`$ Cityseam)

Can Theorem 2 be strengthened to eliminate **all foundation piles and rail girders** while keeping $`S = 1`$ (width $`\le 2`$)? Although thickening separator walls to `###` and guarding corners with `OOO` blocks naive tunneling, removing all foundation piles introduces two subtle cheating vectors:
1. **Forging `TEST` passes**: If a test slot `[U]` is backed by a wall `###`, when the crate is *absent*, the player can fold the row containing `[U]` so the commuter bounces directly off the backing wall into the pass exit.
2. **Skipping mid-push arrows & backward escape**: Inside a push corridor, the player can fold a width-$`1`$ intermediate turn arrow (such as `^`), let the crate hit a backstop so the commuter bounces backward, and then snip and fold the width-$`1`$ entry arrow (`>`) to escape backward into the wire network.

Whether pile-free $`S = 1`$ Cityseam remains PSPACE-complete—or drops in complexity—is left as an open problem.

---

## AI Assistance Disclosure

In the interest of transparency, this section discloses the use of AI assistance in preparing this manuscript. In accordance with standard scholarly authorship practices, AI systems are not listed as co-authors:

- **AI System Used**: **Antigravity**, an agentic AI assistant developed by Google DeepMind.
- **Human Author Contributions**: Design of the original puzzle game *Cityseam* and its mechanics, formulation of the complexity questions, identification and scrutiny of key model boundaries (including separating the original game's $`\le 2`$-station Metro cap from the unbounded row-major generalization), and final review of the manuscript.
- **Scope of AI Assistance**: Assisting with exploring reduction gadgets (NCL, Vertex Cover, Monotone 3-SAT) and polynomial-time dynamic programming algorithms (Theorem 3), writing a public, reproducible **auxiliary verification and adversarial counterexample search suite** (published in `cityseam/docs/verify/`, runnable via `node cityseam/docs/verify/run_all.mjs`; covering gadget enumeration, DP and Vertex Cover differential checks, routing, choice-level differential BFS, and unrestricted full-action-level BFS on compiled NCL boards, and Theorem 5 static timber-component audits plus bounded adversarial BFS on multi-literal clauses—explicitly serving as finite-instance corroboration complementing, rather than replacing, the general-scale analytical proofs or constituting a proof-assistant mechanization), generating deterministic programmatic vector schematics (all figures are scripted SVG diagrams rather than generative/diffusion imagery), conducting multi-round adversarial proof audits, and drafting/polishing both the Traditional Chinese and English versions of the text.
- **Author Accountability**: All proofs, boundary conditions, programmatic verifications, and bibliographic references have been verified and reviewed; the human author bears full responsibility for the accuracy and scholarly integrity of this work.

---

## References

1. **W. J. Savitch** (1970). *Relationships between nondeterministic and deterministic tape complexities*. Journal of Computer and System Sciences (JCSS), 4(2): 177–192.
2. **R. M. Karp** (1972). *Reducibility among combinatorial problems*. In R. E. Miller and J. W. Thatcher (eds.), *Complexity of Computer Computations*, pages 85–103, Plenum Press, New York.
3. **E. M. Gold** (1978). *Complexity of automaton identification from given data*. Information and Control, 37(3): 302–320.
4. **M. R. Garey and D. S. Johnson** (1979). *Computers and Intractability: A Guide to the Theory of NP-Completeness*. W. H. Freeman and Company, San Francisco, Problem LO2, page 259.
5. **J. C. Culberson** (1998). *Sokoban is PSPACE-complete*. In Proceedings of the International Conference on Fun with Algorithms (FUN 1998), pages 65–76, Elba, Italy. (Technical Report TR 97-02, University of Alberta, 1997.)
6. **R. A. Hearn and E. D. Demaine** (2005). *PSPACE-completeness of sliding-block puzzles and other problems through the nondeterministic constraint logic model of computation*. Theoretical Computer Science (TCS), 343(1–2): 72–96.
7. **R. A. Hearn and E. D. Demaine** (2009). *Games, Puzzles, and Computation*. A K Peters / CRC Press, ISBN 978-1-56881-322-6.
8. **M. de Berg and A. Khosravi** (2012). *Optimal binary space partitions for segments in the plane*. International Journal of Computational Geometry & Applications (IJCGA), 22(3): 187–205. DOI: `10.1142/S0218195912500045`. (Preliminary version: *Optimal binary space partitions in the plane*, in *COCOON 2010*, LNCS 6196, pages 216–225, Springer, 2010.)
9. **G. Viglietta** (2013). *Partial searchlight scheduling is strongly PSPACE-complete*. In Proceedings of the 25th Canadian Conference on Computational Geometry (CCCG 2013), Waterloo, Canada. (`arXiv:1201.2097`.)
10. **E. D. Demaine, I. Grosof, J. Lynch, and M. Rudoy** (2018). *Computational complexity of motion planning of a robot through simple gadgets*. In Proceedings of the 9th International Conference on Fun with Algorithms (FUN 2018), LIPIcs, Vol. 100, pages 18:1–18:21, Schloss Dagstuhl. DOI: `10.4230/LIPIcs.FUN.2018.18`.
11. **Cityseam** — Original 3D Miniature City Folding Puzzle Game. Play online: https://tatsujin.moe/games/cityseam/ ; Open-source repository: https://github.com/c910335/games/tree/main/cityseam .

[^1]: In the interactive game's reference engine (`cityseam/src/engine.js`), the campaign level loader assumes every playable puzzle starts not yet won and evaluates the win check on `Step` and `Snip`; the formal decision problem here follows standard complexity-theoretic convention and tests initial configuration `C_0` at action count 0 before any move is taken.
[^2]: All 18 complete step-by-step trajectories are independently cross-checked in the companion verification suite (`cityseam/docs/verify/verify_lemmas_and_fig4.mjs`) against the game's reference engine (`cityseam/src/engine.js`); this programmatic check serves solely as supplementary corroboration, while Lemma 2's proof itself is fully self-contained from Section 1.2.
[^3]: An executable reference compiler for this constructive layout is provided by `compileNCLToCityseam` in `cityseam/docs/verify/verify_thm2_ncl.mjs`; with uncompacted stride-2 channels, concrete K₄ (|E| = 6) instances compile to 816–987 × 889–1087 grids, 6-vertex 3-regular instances (|E| = 9) to 1224–1281 × 1339–1405, and the 8-vertex cube (|E| = 12) to 1689 × 1855, concretely illustrating the polynomial constants and bounce-free routing.
[^4]: An executable reference compiler implementing this row-by-row coordinate template is provided by `compileMonotone3SAT` in `cityseam/docs/verify/verify_thm5_3sat.mjs`.
