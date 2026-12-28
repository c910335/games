# PSPACE-Completeness of Generalized Cityseam Solvability

**Author**: Tatsujin Chin (<c910335@gmail.com>)

> [!IMPORTANT]
> **Main Theorem**: When generalized to arbitrary $`W \times H`$ grids, the solvability decision problem for the puzzle game **Cityseam** (**`CITYSEAM-SOLVABILITY`**) is **PSPACE-complete**.
>
> **Minimal-Element Corollary**: The problem remains **PSPACE-complete** even when restricted to the following minimal subset of game elements:
> - **Spools**: $`S = 1`$ (at most one active fold at any time)
> - **Entities**: $`1`$ Commuter + pushable Cargo Crates
> - **Tiles**: Floor (`.`), Wall (`#`), four-way Directional Arrows (`^`, `v`, `<`, `>`), Goal (`X`), and Foundation Piles
>
> In particular, the reduction requires **no** sweeper bots, delivery vans, sensor pads, gates, pits, water/fire/timber, timed traffic signals, metro stations, glide lanes, axis-locked rail girders, or pre-folded seams—and **no lethal hazards of any kind**.

---

## Abstract

*Cityseam* [Cityseam] is a single-player puzzle game centered on **seam folding**: the player may tuck one or two consecutive rows or columns of a grid beneath the surface, bridging non-adjacent city blocks while freezing any entities inside the folded band. We establish a complete **complexity trichotomy** for deciding solvability on arbitrary $`W \times H`$ Cityseam boards:
1. **PSPACE-complete (Theorems 1–2)**: General Cityseam solvability lies in $`\mathbf{PSPACE}`$, and via a reduction from Nondeterministic Constraint Logic (NCL) remains **PSPACE-complete** using only $`S = 1`$ spool, $`1`$ commuter, pushable crates, walls, directional arrows, and foundation piles—with zero sensor pads, gates, or lethal hazards.
2. **Polynomial Time $`\mathbf{P}`$ (Theorem 3)**: With $`1`$ commuter and static tiles (even with unbounded spools $`S`$; or with metro stations `M` under either fixed spools $`S = O(1)`$ or a constant number of metro stations $`|M| = O(1)`$, including the original game's $`\le 2`$-station cap), solvability collapses into $`\mathbf{P}`$.
3. **NP-complete (Theorems 4–5)**: With $`1`$ commuter and **zero crates**, two distinct mechanisms independently yield exact **NP-completeness**: (i) static tiles + **generalized unbounded-count metro stations `M` (row-major pairing, unbounded $`S`$)** (reduced from Vertex Cover), and (ii) static tiles + **water/fire/timber (`~`, `F`, `B`) with $`S = 1`$** (reduced from Planar Monotone 3-SAT). We also identify concrete cheating vectors that leave pile-free $`S = 1`$ Cityseam as an open problem.

---

## 1. Formal Model and Problem Definition

To keep this paper completely self-contained, we specify the exact rules of Cityseam generalized to arbitrary $`W \times H`$ grids.

### 1.1 Board Configuration

A Cityseam instance consists of a $`W \times H`$ grid (columns $`x \in \{0, \dots, W-1\}`$, rows $`y \in \{0, \dots, H-1\}`$), a spool limit $`S \ge 1`$, a valid initial set of folds $`P_0`$ (satisfying the Stitch validity conditions of Section 1.2), and an initial list of entities $`E_0`$ placed on passable non-hazard cells.

- **Tiles**: Each cell carries a tile type (in the minimal subset: floor `.`, wall `#`, directional arrows `^ v < >`, and goal station `X`; the full game also includes pit `O`, water `~`, fire `F`, timber `B`, sensor pad `S`, crossing gate `G`, glide lane `=`, timed traffic signals `T`/`t`, and paired metro stations `M`), plus optional static locking annotations: a **foundation pile** (which locks both its column and its row from folding) or an axis-locked **rail girder** (locking either the $`x`$-axis or the $`y`$-axis).
- **Entities**: Each entity has a type (`Commuter` or `Crate`; the full game also includes sweepers and vans), integer coordinates $`(x, y)`$, and facing direction $`d \in \{\text{N}, \text{S}, \text{E}, \text{W}\}`$.
- **Pleats (Seam Folds)**: A pleat is a tuple $`(\text{axis}, a, b)`$ with $`\text{axis} \in \{x, y\}`$, $`0 \le a < b`$ (where $`b \le W`$ for $`\text{axis}=x`$ and $`b \le H`$ for $`\text{axis}=y`$), and width $`b - a \in \{1, 2\}`$ (maximum pleat width is $`2`$). It tucks every index $`i \in [a, b)`$. An index not covered by any pleat on its axis is **active**, and a cell $`(x, y)`$ is active iff both $`x`$ and $`y`$ are active.

### 1.2 Legal Actions and Step Semantics

While the game status is `playing`, the player may execute any sequence of three actions:

1. **Stitch**: Add a pleat $`(\text{axis}, a, b)`$ provided:
   - the current number of active pleats is strictly less than $`S`$;
   - $`b - a \in \{1, 2\}`$ (with $`b \le W`$ or $`b \le H`$), and $`[a, b)`$ does not overlap any existing pleat on the same axis;
   - at least one active row/column remains on that axis after adding the pleat;
   - no cell in the tucked band carries a foundation pile or a rail girder locking that axis.
   
   Stitching does not move entities (in the full game, any active fire newly adjacent to active water is immediately extinguished).
2. **Snip**: Remove an existing pleat (does not move entities; in the full game, immediately resolves newly adjacent water-extinguishes-fire reactions and checks whether the win condition now holds).
3. **Step**: Entities on inactive (tucked) cells remain **frozen in place**; all active entities advance synchronously by one step. Under the minimal subset used in Theorem 2, the step semantics are:
   - Let an active commuter stand at $`(x, y)`$ facing $`d`$, and let $`p = \text{nextActive}(x, y, d)`$ be the next active cell in direction $`d`$ (or $`\bot`$ at the active board boundary).
   - **Blocking and Bounce**: If $`p = \bot`$ or $`p`$ is a wall `#`, the commuter **bounces**: its facing flips to the opposite direction $`\bar{d}`$ and in the same step it attempts to move to $`q = \text{nextActive}(x, y, \bar{d})`$ (if $`q`$ holds a crate whose next active cell in direction $`\bar{d}`$ is passable, that crate is pushed backward in the same step; if $`q`$ is also blocked, the commuter stays at $`(x, y)`$ facing $`\bar{d}`$; in Theorem 2 no crate ever sits behind a bouncing commuter).
   - **Crate Pushing**: If $`p`$ holds an active crate, let $`r = \text{nextActive}(p, d)`$. If $`r \neq \bot`$, is not a wall, and is unoccupied by any active entity, the **crate moves to $`r`$ and the commuter moves to $`p`$** (keeping direction $`d`$); otherwise the push fails, the crate stays put, and the commuter **bounces** toward $`q`$.
   - **Arrow Redirection**: At the end of the step, if the commuter's landing cell is a directional arrow (`^`, `v`, `<`, `>`)—including after a stationary bounce on an arrow cell—its facing is overwritten by that arrow's direction. Crates ignore arrows.
   - **Additional Mechanics (used in Section 4, Theorems 3–5)**:
     - **Glide Lane (`=`)**: Upon stepping onto an active `=` tile, the commuter glides in the same step across all consecutive active `=` tiles in its direction of travel, stopping on the first active non-`=` tile (or on the last `=` tile if the next active tile is a wall or board boundary).
     - **Metro Station (`M`)**: When a commuter **moves onto** (strictly changes position to) an active metro tile $`(x, y)`$, the system scans the board in **row-major order** (top-to-bottom, left-to-right) for the first active metro tile $`(x', y') \neq (x, y)`$. If one exists and is unobstructed, the commuter warps immediately to $`(x', y')`$ in the same step (keeping its direction); otherwise it remains at $`(x, y)`$. *(Note: The original campaign levels and level editor cap Metro stations at $`2`$ paired tiles; the generalized model naturally extends to arbitrarily many `M` tiles under this exact row-major rule, and Theorems 3–4 cleanly separate the constant-station regime $`|M| = O(1)`$ from the unbounded-station regime.)*
     - **Water (`~`), Fire (`F`), and Timber (`B`)**: Timber acts as an impassable wall; fire and water are lethal to commuters. After entity movement on each **Step**, every active timber cell orthogonally adjacent to an active fire cell ignites (`B -> F`); immediately at the end of that **same Step**, every active fire cell orthogonally adjacent to an active water cell is extinguished into passable floor (`F -> .`). Furthermore, every **Stitch** and **Snip** immediately resolves adjacent water-extinguishes-fire (`F -> .`) without igniting timber.

### 1.3 Win Condition and Decision Problem

- **Win Condition**: Every commuter simultaneously occupies an active goal tile `X` (in the full game, if the goal is locked, all sensor pads must also be pressed simultaneously).
- **Decision Problem (`CITYSEAM-SOLVABILITY`)**: Given an initial Cityseam configuration $`C_0`$, decide whether there exists a finite sequence of legal actions (Stitch / Snip / Step, with no step limit) reaching a winning configuration.

---

## 2. Membership in PSPACE

**Theorem 1**: $`\text{CITYSEAM-SOLVABILITY} \in \mathbf{PSPACE}`$.

**Proof**: Let $`N`$ be the encoding length of the input instance (so $`W, H, E \le N`$, where $`E`$ is the number of entities). Under the full Cityseam rules, any reachable configuration $`C`$ is uniquely encoded by:
1. **Grid tiles**: $`W \times H`$ cells over a constant-size tile alphabet, using $`O(WH)`$ bits.
2. **Entities**: $`E`$ entities recording type, coordinates $`(x, y)`$, and direction $`d`$, using $`O(E \log(WH))`$ bits.
3. **Active pleats**: Regardless of how large $`S`$ is (even given in binary), non-overlapping same-axis pleats of width $`\ge 1`$ number at most $`W + H`$ simultaneously, encoded as $`(\text{axis}, a, b)`$ in $`O((W+H)\log(W+H))`$ bits.
4. **Game status**: Explicit $`\text{status} \in \{\text{playing}, \text{won}, \text{lost}\}`$ using $`O(1)`$ bits (since lethal mid-step collisions such as head-on van clashes are detected during a transition); gate openness is determined directly from sensor pads and entity positions.

Hence every configuration fits in $`M(N) = \text{poly}(N)`$ bits, bounding the total number of reachable configurations by $`2^{M(N)}`$, and each legal transition is computable in polynomial time and space.

Consider the nondeterministic polynomial-space ($`\mathbf{NPSPACE}`$) algorithm that stores only the current configuration $`C`$ (initially $`C_0`$) and a binary step counter $`c \in [0, 2^{M(N)}]`$ ($`O(M(N))`$ bits). At each iteration, it nondeterministically guesses a legal action, updates $`C`$, and increments $`c`$. It accepts if $`C`$ has status `won`, and rejects if `lost` or $`c > 2^{M(N)}`$ (by the pigeonhole principle, any solvable instance admits a simple winning path of length at most $`2^{M(N)}`$). Thus $`\text{CITYSEAM-SOLVABILITY} \in \mathbf{NPSPACE}`$. By **Savitch's Theorem** ($`\mathbf{NPSPACE} = \mathbf{PSPACE}`$) [Savitch 1970], we conclude $`\text{CITYSEAM-SOLVABILITY} \in \mathbf{PSPACE}`$. $`\blacksquare`$

---

## 3. PSPACE-Hardness of the Minimal Fragment

In the spirit of Sokoban [Culberson 1998] and single-agent motion planning through stateful local gadgets [Demaine et al. 2018], we build writable 1-bit edge gadgets from pushable crates and drive player branching solely via single-column seam folds, reducing from Nondeterministic Constraint Logic (NCL).

**Theorem 2**: `CITYSEAM-SOLVABILITY` is **PSPACE-hard**, even when restricted to $`S = 1`$ spool, $`1`$ commuter, pushable crates, floor `.`, walls `#`, directional arrows `^ v < >`, goal station `X`, and foundation piles.

### 3.1 Source Problem: Nondeterministic Constraint Logic (NCL)

We reduce from **NCL Configuration-to-Edge Reachability**, shown PSPACE-complete by Hearn and Demaine [Hearn & Demaine 2005, 2009]:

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

We fix $`S = 1`$ spool and $`1`$ commuter, partitioning the board into a **Left Strip** (holding all player choice junctions) and a **Right Strip** (holding all edge gadgets and wire routing):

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
- **Right Strip ($`x \ge 3K + 2`$)**: Holds all edge gadgets `EDGE(e)`, goal station `X`, and orthogonal routing wires.

![Figure 1: Single-Column Fold-Based Choice Junction (6-Row Band Layout)](../proof/assets/fig1_choice_junction_en.png)

**Lemma 1 (Unique Legal Pleats & Zero Cross-Talk)**: Under the foundation pile layout and 6-row-band Left Strip above:
1. The set of all legal pleats on the board is precisely $`\mathcal{P}_{\text{legal}} = \{ (x, c_i, c_i + 1) \mid 1 \le i \le K \}`$ ($`K`$ width-$`1`$ vertical pleats); no row and no Right-Strip column can ever be folded.
2. Folding $`(x, c_i, c_i + 1)`$ never tunnels through any wall, permits backward entry, or interferes with any other junction $`J_j`$ ($`j \neq i`$). Its sole non-trivial effect is selecting Branch A (unfolded, exiting East on $`y_i - 2`$) vs. Branch B (folded, exiting East on $`y_i`$) when the commuter stands at $`(c_i - 1, y_i)`$ facing East.

**Proof**:
1. Any horizontal pleat covers some row $`y \ge 0`$ and is blocked by foundation pile $`(0, y)`$; any vertical pleat covering any column $`x \notin \{c_1, \dots, c_K\}`$ is blocked by foundation pile $`(x, 0)`$. Since $`c_{i+1} - c_i = 3`$, every width-$`2`$ vertical pleat covers at least one pile-locked column, leaving only width-$`1`$ pleats $`(x, c_i, c_i + 1)`$.
2. Inspect every row $`y`$ of column $`c_i`$:
   - **Inside $`J_i`$'s own 6-row band**:
     - $`y = y_i`$: surrounded on the east by `>`, north by `<`, and south by `#`, so entry is possible only from the west tile $`(c_i - 1, y_i)`$ (`>`). Folding $`c_i`$ after the commuter has already stepped onto $`(c_i, y_i)`$ or $`(c_i, y_i - 1)`$ merely freezes it in place until snipped.
     - $`y = y_i - 1`$: locked walls at $`(c_i + 1, y_i - 1)`$ and $`(c_i + 2, y_i - 1)`$ prevent east–west tunneling when $`c_i`$ is folded.
     - $`y = y_i - 2`$: row $`y_i - 3`$ is `#` and $`(c_i, y_i - 1)`$ (`<`) diverts west, so the floor tile $`(c_i, y_i - 2)`$ (`.`) is traversed exclusively eastbound; folding $`c_i`$ merely skips one straight floor tile.
     - $`y = y_i + 2`$: bounded immediately above and below by `#`, traversed exclusively westbound; folding $`c_i`$ merely skips one straight floor tile.
     - $`y = y_i + 1`$ and $`y_i + 3`$: both $`(c_i, y)`$ and $`(c_i + 1, y)`$ are `#`, sealing the east side with a locked wall.
   - **Inside another junction $`J_j`$'s 6-row band ($`j \neq i`$)**:
     - If $`j > i`$: since $`c_i + 1 = 3i < 3j - 2 = c_j - 1`$, columns $`c_i - 1, c_i, c_i + 1`$ are `#` across all $`6`$ rows of $`J_j`$'s band.
     - If $`j < i`$: since $`c_i - 1 = 3i - 2 \ge 3j + 1 = c_j + 2`$, rows $`y_j - 2, y_j, y_j + 2`$ are pure horizontal floor corridors `. . .` bounded above and below by `#`, while rows $`y_j - 1, y_j + 1, y_j + 3`$ are `# # #`. Thus folding $`c_i`$ has zero effect on $`J_j`$. $`\square`$

---

### 3.3 Gadget 2: $`7 \times 6`$ Pit-Free Single-Crate Edge Gadget `EDGE(e)`

For each NCL edge $`e = (u, v) \in E`$, we place a $`7 \times 6`$ block in the fully pile-locked Right Strip containing a single crate $`B_e`$ (with open floor `.` on the five horizontal perimeter ports `(0,1)`, `(0,2)`, `(6,2)`, `(6,3)`, `(0,4)` and lead-out cell `(1,4)` connecting cleanly to external wires). The crate's legal resting states form an L-shaped triple:
- **`[U] = (2, 2)`**: edge $`e`$ points into $`u`$;
- **`[M] = (4, 2)`**: in-transit state (contributes weight $`0`$ to both $`u`$ and $`v`$);
- **`[V] = (4, 4)`**: edge $`e`$ points into $`v`$.

![Figure 2: 7 × 6 Pit-Free Single-Crate Edge Gadget EDGE(e)](../proof/assets/fig2_edge_gadget_en.png)

Crucially, **no pits or lethal tiles are needed**: cells `(2,3)` and `(5,4)` are ordinary walls `#`. When $`B_e`$ is present at `[U]` (resp. `[V]`), attempting to push it into the backing wall fails and bounces the commuter straight to the pass exit `(2,0)` (resp. `(2,4)`). When $`B_e`$ is absent, the commuter steps into the empty slot, hits the backing wall, and bounces back onto the entry arrow `(2,1)='v'` (resp. `(3,4)='>'`), trapping it forever in a 2-tile oscillation—which is equivalent to losing with respect to reaching `X`. Figure 3 illustrates all four core behaviors:

![Figure 3: Four Core Step-by-Step Behaviors of EDGE(e)](../proof/assets/fig3_edge_traces_en.png)

**Lemma 2 (Edge-Gadget Containment & 18-Transition Lemma)**: Suppose the commuter enters any of the six one-way ports of `EDGE(e)` with $`B_e \in \{[U], [M], [V]\}`$. Because the Right Strip is 100% pile-locked:
1. Traversal is completely deterministic, and upon exit $`B_e`$ still lies in $`\{[U], [M], [V]\}`$ (it can never escape the gadget or stop at `(3,2)` or `(4,3)`).
2. All $`6 \times 3 = 18`$ `(entry × crate_position)` transitions obey the table below:

| Entry Port | Entry Path / Dir | $`B_e`$ at `[U]` | $`B_e`$ at `[M]` | $`B_e`$ at `[V]` |
| :--- | :---: | :--- | :--- | :--- |
| `TEST_U` | `(0,1)→(1,1)` E | Exit `(2,0)` N, $`B_e \to`$ `[U]` | **Trapped `(2,1)↔(2,2)`** | **Trapped `(2,1)↔(2,2)`** |
| `TEST_V` | `(3,5)` N | **Trapped `(3,4)↔(4,4)`** | **Trapped `(3,4)↔(4,4)`** | Exit `(2,4)→(0,4)` W, $`B_e \to`$ `[V]` |
| `PUSH_U_TO_M` | `(0,2)→(1,2)` E | Exit `(3,0)` N, $`B_e \to`$ **`[M]`** | Exit `(3,0)` N, $`B_e \to`$ `[M]` | Exit `(3,0)` N, $`B_e \to`$ `[V]` |
| `PUSH_M_TO_U` | `(6,2)→(5,2)` W | Exit `(3,0)` N, $`B_e \to`$ `[U]` | Exit `(3,0)` N, $`B_e \to`$ **`[U]`** | Exit `(3,0)` N, $`B_e \to`$ `[V]` |
| `PUSH_M_TO_V` | `(4,0)` S | Exit `(5,3)→(6,3)` E, $`B_e \to`$ `[U]` | Exit `(5,3)→(6,3)` E, $`B_e \to`$ **`[V]`** | Exit `(5,3)→(6,3)` E, $`B_e \to`$ `[V]` |
| `PUSH_V_TO_M` | `(4,5)` N | Exit `(5,3)→(6,3)` E, $`B_e \to`$ `[U]` | Exit `(5,3)→(6,3)` E, $`B_e \to`$ `[M]` | Exit `(5,3)→(6,3)` E, $`B_e \to`$ **`[M]`** |

**Proof**: By Lemma 1, no fold affects the Right Strip, so each of the 18 cases is verified by direct step-by-step tracing. For example, in `PUSH_U_TO_M`: after passing `(1,2)='>'`, if $`B_e`$ is at `[U]=(2,2)`, Step 1 pushes $`B_e`$ to `(3,2)` (commuter lands on `(2,2)` facing E) and Step 2 pushes $`B_e`$ to `[M]=(4,2)` while the commuter lands on `(3,2)='^'`, forcing it North through `(3,1)` out `(3,0)`; if $`B_e`$ is at `[M]` or `[V]`, the commuter walks through empty `(2,2)` onto `(3,2)='^'` and exits North without touching `[M]` or `[V]`. The other five ports follow symmetrically. $`\square`$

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
   - For each $`i \in \{1, 2, 3\}`$ (with $`\{j, k\} = \{1, 2, 3\} \setminus \{i\}`$):
     `Hallway -> TEST_W(b_i) -> FoldChoice(c_{w,i})`, merging into `PUSH_W_TO_M(b_j)` and `PUSH_W_TO_M(b_k)`.
4. **Target-Edge Win Check** (target edge $`e^* = (u^*, v^*)`$, goal orientation into $`v^*`$):
   - Omit the entire obsolete release corridor of $`v^*`$ that traverses `TEST_V*(e^*)` (since once $`e^*`$ reaches `[V*]` the game is already won, and omitting the full corridor avoids leaving `TEST_V*(r_1)` upstream if $`v^*`$ is an AND vertex with $`e^* = r_2`$), and wire `Hallway -> TEST_V*(e^*) -> X` directly to the goal station `X`.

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

**Lemma 3 (Polynomial-Area Orthogonal Routing Lemma)**: The entire wiring network embeds in an $`O(|E|) \times O(|E|)`$ grid in polynomial time with zero planarity conversion or crossover gadgets.

**Proof**: Every floor tile `.` in the Right Strip acts as a free, interference-free orthogonal crossover (eastbound in exits eastbound; southbound in exits southbound; with only $`1`$ commuter, collisions are impossible), and any two orthogonal one-way corridors merge cleanly on a shared arrow tile. Let $`|V|`$ vertices and $`|E| = \frac{3}{2}|V|`$ edges be given. We need $`K = O(|V| + |E|) = O(|E|)`$ choice junctions and $`L = O(|E|)`$ wires:
- **Left Strip**: Width $`3K + 2 = O(|E|)`$ and height $`6K + 1 = O(|E|)`$ using the disjoint 6-row bands of Section 3.2; every Left↔Right interface uses only rows $`y_i + 2, y_i, y_i - 2`$, satisfying Lemma 1.
- **Right Strip**: Place the $`|E|`$ blocks of size $`7 \times 6`$ sequentially (spaced by at least $`2`$ wall tiles), and assign each wire a dedicated horizontal track row and vertical track column separated by `#` walls, sharing `.` cells only at orthogonal crossings and arrow cells only at intended merges.

Total grid dimensions are $`W = O(|E|)`$ and $`H = O(|E|)`$ (area $`O(|E|^2)`$), constructible deterministically in polynomial time. $`\square`$

---

### 3.5 End-to-End Example Board

Figure 4 displays a complete, runnable $`14 \times 11`$ assembly combining a Left-Strip 6-row-band choice junction (only column $`x = 2`$ pile-free; commuter starts at `(1,5)` facing North so `(1,4)='>'` is unobstructed), a 100% pile-locked Right Strip with `EDGE(e)`, the return Hallway Loop, and goal station `X`.

![Figure 4: Complete End-to-End Example Board (14 × 11, S = 1, Zero Pits/Gates)](../proof/assets/fig4_e2e_example_en.png)

- **Solid Green Trajectory (Unfolded $`x = 2`$)**: Steps North from `(1,5)` onto `(1,4)='>'`, takes Branch A into `TEST_U`, bounces off crate $`B_e`$ at `[U]=(7,4)` (backed by wall `(7,5)`), and lands directly on `(7,2)=X`, winning in **13 steps**.
- **Dashed Orange Trajectory (Fold $`x = 2`$, Loop, Unfold)**: After landing on `(1,4)='>'`, folds column $`x = 2`$ to enter Branch B and `PUSH_U_TO_M`, atomically pushing $`B_e`$ from `[U]=(7,4)` to `[M]=(9,4)`, loops cleanly via `(8,1)→(12,1)→(12,9)→(1,9)` back to `(1,5)→(1,4)='>'` facing East, and upon unfolding enters `TEST_U` only to trap permanently in `(7,3) ↔ (7,4)`.

---

### 3.6 Correctness Proof (Completeness and Soundness)

#### Completeness (NCL Solvable $`\implies`$ Cityseam Solvable)

Let $`e_1, e_2, \dots, e_k`$ be a legal NCL reversal sequence orienting $`e^*`$ into $`v^*`$. We simulate each reversal $`e_t: u \to v`$ in order:
1. Since reversing $`e_t`$ out of $`u`$ is legal, $`u`$'s other edges oriented into $`u`$ have total weight $`\ge 2`$, and their corresponding crates all reside at `[U]`.
2. Using the Left-Strip choice junctions along the Hallway Loop, the player enters $`u`$'s release corridor for $`e_t`$, passes all required `TEST_U` checks, executes `PUSH_U_TO_M(e_t)` moving $`B_{e_t}`$ from `[U]` to `[M]`, and returns to the Hallway Loop.
3. The player next enters the free corridor `PUSH_M_TO_V(e_t)`, moving $`B_{e_t}`$ from `[M]` to `[V]`, and returns to the Hallway Loop.
4. After step $`k`$, $`B_{e^*}`$ sits at `[V*]`; entering `TEST_V*(e^*)` bounces the commuter directly onto `X` (Lemma 2), winning the game.

#### Soundness (Cityseam Solvable $`\implies`$ NCL Solvable)

Suppose there exists a legal action sequence reaching a winning configuration. By Lemmas 1 and 2, every crate always remains in $`\{[U], [M], [V]\}`$, and entering any failing `TEST` traps the commuter permanently in a 2-tile loop from which `X` is unreachable; hence the winning execution contains zero failing `TEST` traversals.

For every vertex $`w \in V`$, define its **physical incoming weight** at any moment as:

```math
W_{\text{phys}}(w) = \sum_{\substack{e \ni w \\ B_e \text{ physically at } [W]}} w(e)
```

(Note that any crate resting in `[M]` contributes weight $`0`$ to both endpoints.)

**Lemma 4 (Physical-Weight Invariant)**: At every step along any winning execution, $`W_{\text{phys}}(w) \ge 2`$ holds for all $`w \in V`$.

**Proof (by induction on crate moves)**:
- **Base case**: Initially every crate is placed at `[U]` or `[V]` according to the valid initial NCL orientation $`\sigma_0`$, so $`W_{\text{phys}}(w) \ge 2`$ for all $`w \in V`$.
- **Inductive step**: By Lemma 2, $`B_e`$ has only four possible moves:
  1. `[M] -> [U]` or `[M] -> [V]`: strictly increases the physical weight of the destination endpoint, preserving the invariant.
  2. `[U] -> [M]`: triggered exclusively via `PUSH_U_TO_M(e)`, whose sole upstream paths traverse $`u`$'s release `TEST_U` checks (both red edges or the blue edge for an AND vertex; one of the other two blue edges for an OR vertex). Because the commuter passes those checks without failing or moving other crates, $`u`$'s **other** incident edges physically at `[U]` already sum to weight $`\ge 2`$; removing $`B_e`$ from `[U]` therefore leaves $`W_{\text{phys}}(u) \ge 2`$.
  3. `[V] -> [M]`: symmetric, leaving $`W_{\text{phys}}(v) \ge 2`$. $`\square`$

Now maintain a **shadow NCL orientation** $`\sigma`$ along the winning execution (initially $`\sigma = \sigma_0`$), preserving the correspondence "$`B_e`$ at `[U]` $`\Rightarrow \sigma(e) = u`$; $`B_e`$ at `[V]` $`\Rightarrow \sigma(e) = v`$":
- **Leaving an endpoint (`[U] -> [M]`, symmetrically `[V] -> [M]`)**: When $`B_e`$ moves `[U] -> [M]`, if $`\sigma(e) = u`$, reverse $`\sigma(e) := v`$ (valid because $`u`$'s physical incoming edges excluding $`e`$ already have weight $`\ge 2`$ and are a subset of $`u`$'s incoming edges in $`\sigma`$); symmetrically, when $`B_e`$ moves `[V] -> [M]`, if $`\sigma(e) = v`$, reverse $`\sigma(e) := u`$.
- **Arriving at an endpoint (`[M] -> [U]`, symmetrically `[M] -> [V]`)**: When $`B_e`$ moves `[M] -> [U]`, if $`\sigma(e) = v`$, reverse $`\sigma(e) := u`$ (valid by **Lemma 4**, since $`W_{\text{phys}}(v) \ge 2`$ without counting $`e`$ at `[M]`, so $`v`$ retains incoming weight $`\ge 2`$ in $`\sigma`$ after removing $`e`$), and otherwise do nothing; symmetrically, when $`B_e`$ moves `[M] -> [V]`, if $`\sigma(e) = u`$, reverse $`\sigma(e) := v`$ (valid by **Lemma 4**, since $`W_{\text{phys}}(u) \ge 2`$ without counting $`e`$), and otherwise do nothing.

Finally, the sole path into `X` passes through `TEST_V*(e^*)`, so at the moment of victory $`B_{e^*}`$ physically rests at `[V*]`, implying $`\sigma(e^*) = v^*`$. Thus the source NCL instance is solvable. Combining Theorems 1 and 2 with Lemmas 1–4 establishes that **`CITYSEAM-SOLVABILITY` is PSPACE-complete**. $`\blacksquare`$

---

## 4. Complete Complexity Trichotomy ($`\mathbf{P}`$ vs. $`\mathbf{NP\text{-}complete}`$ vs. $`\mathbf{PSPACE\text{-}complete}`$)

Theorem 2 compresses PSPACE-completeness down to $`S = 1`$, $`1`$ commuter, crates, `{ ., #, arrows, X, foundation piles }`. We now complete the complexity landscape for all crate-free fragments, obtaining a sharp three-tier trichotomy ($`\mathbf{P} \to \mathbf{NP\text{-}complete} \to \mathbf{PSPACE\text{-}complete}`$, echoing the stateless-vs.-stateful dichotomy of [Demaine et al. 2018]):

| Fragment (All with $`1`$ Commuter, Static Base Tiles & Foundation Piles) | Spools $`S`$ | Exact Complexity | Key Mechanism & Reduction |
| :--- | :---: | :---: | :--- |
| Static tiles (`.`, `#`, `O`, arrows, `=`, `X`, foundation piles, rail girders) | Unbounded | **$`\mathbf{P}`$** (Theorem 3) | Zero inter-step memory; 1D DP + BFS |
| Static tiles + Metro `M` | Fixed $`S = O(1)`$, or fixed $`\lvert M \rvert = O(1)`$ (incl. original $`\le 2`$) | **$`\mathbf{P}`$** (Theorem 3) | Poly pleat sets, or constant-station 1D DP |
| Static tiles + **Metro `M`** (row-major multi-station) | **Unbounded $`S`$ & unbounded $`\lvert M \rvert`$** | **$`\mathbf{NP\text{-}complete}`$** (Theorem 4) | Width-$`\le 2`$ strip cover (Vertex Cover) |
| Static tiles + **Water / Fire / Timber (`~`, `F`, `B`)** | **Fixed $`S = 1`$ (or $`O(1)`$)** | **$`\mathbf{NP\text{-}complete}`$** (Theorem 5) | Monotone memory (Planar Monotone 3-SAT) |
| Static tiles + **Crates** (zero pits/sensors/gates) | **Fixed $`S = 1`$** | **$`\mathbf{PSPACE\text{-}complete}`$** (Theorem 2) | Reusable writable memory (NCL) |

---

### Theorem 3 (Static Single-Commuter, Fixed-Spool Metro & Constant-Station Metro $`\in \mathbf{P}`$)

> 1. Consider any board with **$`1`$ commuter** and static tiles `{ ., #, O, arrows, glide lane '=', X, foundation piles, rail girders }` (no crates, other movers, traffic signals, fire/timber/water, or metro stations). Even with **unbounded spools $`S`$**, solvability is decidable in **$`\mathbf{P}`$**.
> 2. If **metro stations `M`** are also included under a **fixed constant spool bound $`S = O(1)`$** (even with arbitrarily many stations), solvability remains in **$`\mathbf{P}`$**.
> 3. If **at most a constant number of metro stations `M`** are included ($`|M| = c = O(1)`$, in particular the original game's $`\le 2`$ paired stations), solvability remains in **$`\mathbf{P}`$** even with **unbounded spools $`S`$**.

**Proof**: Because Stitch and Snip do not move the commuter and have no usage cap, the player can completely clear and rebuild any valid set of $`\le S`$ pleats before every Step. Consequently, **pleats carry zero persistent memory across steps** (tucking the commuter during a Step is merely a no-op).

The cross-step state space therefore has at most $`4WH`$ non-lethal states $`V = \{(x, y, d)\}`$. Construct the directed transition graph $`G_{\text{trans}} = (V, E_{\text{trans}})`$ with edge $`(x, y, d) \to (x', y', d')`$ iff there exists a valid set of $`\le S`$ pleats leaving $`(x, y)`$ active under which one Step moves the commuter from $`(x, y, d)`$ to $`(x', y', d')`$ (with $`d'`$ incorporating any landing arrow override).

- **Part 2 (with Metro `M` and fixed $`S = O(1)`$)**: There are at most $`2(W + H)`$ legal width-$`\le 2`$ pleats on the board, hence at most $`O((W + H)^S) = \text{poly}(W, H)`$ valid pleat sets of size $`\le S`$. Enumerating all valid pleat sets for each $`(x, y, d) \in V`$ builds $`G_{\text{trans}}`$ in polynomial time, followed by a single BFS.
- **Part 1 (without Metro, unbounded $`S`$)**: Without loss of generality, consider $`(x, y, \text{E})`$ (the other three directions are symmetric). One-step movement occurs strictly along row $`y`$, so horizontal pleats never help. For any open column interval $`(a, b)`$ ($`a < b`$), define the minimum number of disjoint legal width-$`\le 2`$ vertical pleats covering $`(a, b)`$:

```math
\text{fold}(a, b) = \begin{cases} \lceil (b - a - 1) / 2 \rceil & \text{if } (a, b) \text{ contains no foundation pile or } x\text{-girder} \\ +\infty & \text{otherwise} \end{cases}
```

Define the minimum pleats needed to make the next active cell immediately east (resp. west) of column $`i`$ a wall `#` or board edge:

```math
\begin{aligned} \text{block}_E(i) &= \min\!\Big(\text{fold}(i, W),\; \min_{\substack{w > i \\ \text{tile}(w, y) = \#}} \text{fold}(i, w)\Big), \\ \text{block}_W(i) &= \min\!\Big(\text{fold}(-1, i),\; \min_{\substack{w < i \\ \text{tile}(w, y) = \#}} \text{fold}(w, i)\Big) \end{aligned}
```

Every non-lethal 1-step transition from $`(x, y, \text{E})`$ falls into one of three exhaustive cases:

1. **Direct East step onto a non-glide-lane tile ($`x' > x`$, $`\text{tile}(x', y) \notin \{\#, =, O\}`$)**: minimum pleat cost is $`\text{fold}(x, x')`$.
2. **East glide across glide lanes `=`**: For every $`i > x`$ with $`\text{tile}(i, y) = \texttt{=}`$, compute by 1D dynamic programming the minimum pleats in $`(x, i)`$ leaving $`i`$ active and making every active cell in $`(x, i)`$ a `=` tile:

   $`\displaystyle \text{dp}_E[i] = \min\!\Big(\text{fold}(x, i),\; \min_{\substack{x < j < i \\ \text{tile}(j, y) = \texttt{=}}} \big(\text{dp}_E[j] + \text{fold}(j, i)\big)\Big)`$

   - Stopping **on a glide-lane tile $`x'`$** ($`\text{tile}(x', y) = \texttt{=}`$) requires the next active cell east of $`x'`$ to be `#` or the board edge; since $`x'`$ remains active, the intervals $`(x, x')`$ and $`(x', W)`$ are disjoint, giving minimum total cost $`\text{dp}_E[x'] + \text{block}_E(x')`$.
   - Stopping **on a non-glide-lane tile $`x'`$** ($`\text{tile}(x', y) \notin \{\#, =, O\}`$) has minimum total cost $`\min_{x < j < x',\, \text{tile}(j, y) = \texttt{=}} \big(\text{dp}_E[j] + \text{fold}(j, x')\big)`$.
3. **Bounce off an East obstacle (reversing to $`\bar{d} = \text{W}`$)**: First pay $`\text{block}_E(x)`$ to expose an east obstacle. Because $`(x, W)`$ and $`(-1, x)`$ lie on strictly opposite sides of active column $`x`$, their pleat counts add directly:
   - **Stationary bounce ($`x' = x`$)**: when west is also blocked, the commuter stays at $`(x, y)`$ facing $`\text{W}`$ (overridden if $`(x, y)`$ is an arrow), at total cost $`\text{block}_E(x) + \text{block}_W(x)`$.
   - **Backward West step or West glide-lane slide ($`x' < x`$)**: compute the symmetric west subproblem via $`\text{dp}_W[i]`$ and $`\text{block}_W(i)`$ and add $`\text{block}_E(x)`$.

Checking cost $`\le S`$ builds all outgoing edges from $`(x, y, d)`$ in $`O(\max(W, H)^2)`$ time, constructing $`G_{\text{trans}}`$ in $`O(WH \cdot \max(W, H)^2)`$ total time, followed by a single BFS to test reachability of any goal state $`(x_X, y_X, d)`$.

- **Part 3 (with constant-count Metro $`|M| = c = O(1)`$ and unbounded $`S`$)**: List all metro stations in row-major order as $`M_1, \dots, M_c`$. From any $`(x, y, \text{E})`$, non-metro landings and stationary bounces (zero displacement, so no warp triggers) are handled verbatim by Part 1. For any displaced landing onto a metro station $`M_a = (x_a, y)`$ ($`x_a \neq x`$) on row $`y`$, there are exactly $`c`$ possible outcomes: staying at $`M_a`$ (all other $`c - 1`$ stations folded), or warping to some partner $`M_b`$ ($`b \neq a`$, requiring $`M_b`$ to remain active and every station $`M_j \neq M_a`$ preceding $`M_b`$ in row-major order to be folded). For each outcome, temporarily mark column $`x_b`$ (if warping) as locked and forbid folding row $`y_b`$ as well as row $`y`$. For each station $`M_j = (x_j, y_j)`$ that must be folded, branch over the at most $`6`$ legal width-$`\le 2`$ pleats covering it (at most $`3`$ row pleats covering $`y_j`$, or at most $`3`$ column pleats covering $`x_j`$ while keeping $`x`$ and $`x_a`$ active), yielding at most $`6^{c-1} = O(1)`$ branches. For each valid disjoint pair $`(P^*_x, P^*_y)`$ of pre-selected pleats (deduplicated if two stations share a pleat), horizontal pleats $`P^*_y`$ are independent of row-$`y`$ column folds (adding $`|P^*_y|`$ directly), while vertical pleats $`P^*_x`$ pre-pay $`|P^*_x|`$ spools and are incorporated into Part 1's 1D DP by replacing $`\text{fold}(a, b)`$ with $`\text{fold}_{P^*_x}(a, b)`$: $`+\infty`$ if any $`[a_t, b_t) \in P^*_x`$ covers endpoint $`a`$ or $`b`$, and otherwise the sum of $`\text{fold}(\cdot, \cdot)`$ over the disjoint uncovered column sub-intervals left in $`\{a+1, \dots, b-1\}`$ after removing every $`\{a_t, \dots, b_t-1\} \subseteq \{a+1, \dots, b-1\}`$ for $`[a_t, b_t) \in P^*_x`$ (skipping columns covered by $`P^*_x`$ as inactive). Outgoing edges from $`(x, y, d)`$ take $`O(c^2 \cdot 6^c \cdot \max(W, H)^2) = \text{poly}(W, H)`$ time, followed by a single BFS. $`\blacksquare`$

---

### Theorem 4 (Single Commuter + Unbounded Metro `M` + Unbounded Spools $`S`$ is $`\mathbf{NP\text{-}complete}`$)

> Even restricted to **$`1`$ commuter**, floor `.`, walls `#`, metro stations `M`, goal station `X`, and foundation piles (**no** crates, arrows, glide lanes, pits, water/fire/timber, sensor pads, or crossing gates), when **both the spool bound $`S`$ and the number of metro stations $`|M|`$ are unbounded** (under the generalized row-major pairing rule of Section 1.2), `CITYSEAM-SOLVABILITY` is **$`\mathbf{NP\text{-}complete}`$**.

**Proof**:
1. **Membership in $`\mathbf{NP}`$**: Pleats carry zero inter-step memory, so any solvable instance admits a simple winning path of at most $`4WH`$ Steps (with at most $`W + H`$ Snips and $`W + H`$ Stitches before each Step), giving a polynomial-length witness of size $`O(WH(W + H))`$ verifiable in polynomial time.
2. **$`\mathbf{NP\text{-}hardness}`$ (Reduction from Vertex Cover [Karp 1972])**:
   Given a simple undirected graph $`H = (V, E)`$ with $`n = |V|`$, $`m = |E|`$, and integer budget $`k \in \{1, \dots, n\}`$, decide whether $`H`$ has a vertex cover $`C \subseteq V`$ of size $`|C| \le k`$. Construct a $`(2n + 9) \times (4m + 3)`$ board (Figure 5(a)) with spool limit **$`S = k + m`$**:
   - **Columns**: Assign each vertex $`v_i`$ ($`0 \le i < n`$) a pile-free column $`c(v_i) = 2i + 1`$ (flanked by locked columns $`2i`$ and $`2i + 2`$, permitting only width-$`1`$ column pleats); let $`c_{\text{lk}} = 2n + 2`$ be a locked middle column; reserve locked columns $`2n + 3 \dots 2n + 7`$ for the bottom start/goal lane.
   - **Edge Bands (Rows $`1 \dots 4m`$, strictly above the bottom row in row-major order)**: Each edge $`e_j = (u_j, v_j)`$ ($`0 \le j < m`$) occupies three consecutive pile-free rows $`r_{j,1} = 4j + 1`$, $`r_{j,2} = 4j + 2`$, $`r_{j,3} = 4j + 3`$, followed by a wall separator row $`4j + 4`$. Place exactly three metro stations `M` at $`(c(u_j), r_{j,1})`$, $`(c_{\text{lk}}, r_{j,2})`$, and $`(c(v_j), r_{j,3})`$, with `#` everywhere else on these rows.
   - **Bottom Commuter Row ($`y_{\text{bot}} = 4m + 1`$)**: Place `.`, `M` ($`M_{\text{in}}`$), `#`, `M` ($`M_{\text{out}}`$), `X` across locked columns $`2n + 3 \dots 2n + 7`$, and `#` elsewhere. Place foundation piles on row $`0`$, every separator row $`4j + 4`$, row $`y_{\text{bot}}`$, and row $`4m + 2`$ across all **non-vertex columns**—locking every non-vertex column and every separator/bottom row while leaving each vertex column $`c(v_i)`$ (width $`1`$) and each edge band $`\{r_{j,1}, r_{j,2}, r_{j,3}\}`$ (width $`1`$ or $`2`$) foldable.
   - **Initial Configuration**: $`P_0 = \emptyset`$; $`1`$ commuter at $`(2n + 3, y_{\text{bot}})`$ facing East.

   **Equivalence**:
   - **1×1 Trap Isolation**: Row $`y_{\text{bot}}`$ and all five cells on it are locked, so Step 1 necessarily moves the commuter onto $`M_{\text{in}}`$. Because $`H`$ is simple ($`u_j \neq v_j`$), every edge metro station above $`y_{\text{bot}}`$ is surrounded by `#` on all four sides, flanked by locked `#` columns and bounded above/below by locked `#` separator rows. If *any* of the $`3m`$ edge stations above $`y_{\text{bot}}`$ remains active on Step 1, row-major selection warps the commuter into that $`1 \times 1`$ sealed cell where it stays stationary forever (never moving onto a metro tile again and never reaching `X`). Thus **the board is solvable $`\iff`$ there exists a valid pleat set $`P`$ of size $`\le k + m`$ covering all $`3m`$ edge stations** (making $`M_{\text{out}}`$ the unique active partner of $`M_{\text{in}}`$, so Step 1 warps to $`M_{\text{out}}`$ and Step 2 lands on `X`).
   - **Completeness**: Given a vertex cover $`C \subseteq V`$ of size $`|C| \le k`$, fold all $`|C|`$ columns $`\{c(v) \mid v \in C\}`$. For each edge $`e_j = (u_j, v_j)`$, at least one of $`u_j, v_j`$ lies in $`C`$, leaving at most two adjacent rows of $`\{r_{j,1}, r_{j,2}, r_{j,3}\}`$ uncovered—covered by $`1`$ width-$`\le 2`$ row pleat (`[r_{j,2}, r_{j,3}]` if $`u_j \in C`$, or `[r_{j,1}, r_{j,2}]` if $`v_j \in C`$). Total pleats: $`|C| + m \le k + m = S`$.
   - **Soundness**: Given a valid pleat set $`P`$ ($`|P| \le k + m`$) covering all $`3m`$ edge stations, let $`C = \{v \in V \mid c(v) \text{ is folded in } P\}`$ and let $`U \subseteq E`$ be the set of edges uncovered by $`C`$. Every edge $`e_j`$ requires at least $`1`$ row pleat in its band (since $`(c_{\text{lk}}, r_{j,2})`$ lies in a locked column), and every edge $`e_j \in U`$ has all three rows $`r_{j,1}, r_{j,2}, r_{j,3}`$ uncovered by column pleats, hence requires at least $`2`$ width-$`\le 2`$ row pleats. Therefore $`|P| \ge |C| + m + |U|`$, which with $`|P| \le k + m`$ yields $`|C| + |U| \le k`$. Adding one arbitrary endpoint $`u_e`$ for each $`e \in U`$ produces a valid vertex cover $`C' = C \cup \{u_e \mid e \in U\}`$ of size $`|C'| \le |C| + |U| \le k`$. $`\blacksquare`$

---

### Theorem 5 (Single Commuter + Water/Fire/Timber + Fixed Spools $`S = 1`$ is $`\mathbf{NP\text{-}complete}`$)

> Even restricted to **$`S = 1`$ spool**, **$`1`$ commuter**, floor `.`, walls `#`, arrows, water `~`, fire `F`, timber `B`, goal station `X`, and foundation piles (**no** crates, metro stations, sensor pads, crossing gates, or pits), `CITYSEAM-SOLVABILITY` is **$`\mathbf{NP\text{-}complete}`$** (likewise for any fixed constant $`S = O(1)`$).

**Proof**:
1. **Membership in $`\mathbf{NP}`$**: Tile mutations are strictly monotone (`Timber B -> Fire F -> Floor .`, at most $`2`$ changes per cell), allowing at most $`2WH`$ tile-change events in any execution. Between consecutive tile changes, the number of `(commuter_state, pleat_set)` configurations is $`O(WH \cdot (W + H)^S)`$ (even though water-quenches-fire can trigger immediately on Stitch or Snip, a shortest unchanged segment never repeats a configuration). Hence any solvable instance has a winning witness of polynomial length $`O((WH)^2 (W + H)^S)`$.
2. **$`\mathbf{NP\text{-}hardness}`$ (Reduction from Planar Monotone 3-SAT [de Berg & Khosravi 2010, 2012])**:
   A Planar Monotone 3-SAT instance consists of variables $`x_1, \dots, x_n`$ and clauses $`C_1, \dots, C_m`$ where every clause is purely positive ($`C^+`$) or purely negative ($`C^-`$), equipped with a crossing-free rectilinear comb embedding: variables lie horizontally along a central band, positive clauses form nested non-crossing combs in the upper half (vertical legs descending to variables), and negative clauses form nested non-crossing combs in the lower half (vertical legs ascending to variables). We build a polynomial-size board with $`S = 1`$ (core gadgets shown in Figure 5(b)), placing foundation piles along column $`0`$ on all rows (**locking every row**) and opening only **pairwise non-adjacent (spaced by at least $`1`$ locked column)** width-$`1`$ vertical fold columns:
   - **Global Margin Shafts & Waiting Loop**: Outside all variable column intervals $`I_1, \dots, I_n`$, reserve a locked vertical left margin shaft (strictly left of $`I_1`$) and right margin shaft (strictly right of $`I_n`$). The commuter begins inside a 2-tile sealed horizontal **Waiting Loop** `#..#.` in the left margin, bouncing harmlessly for arbitrarily many steps while the player assigns variables and lets fuses burn, until the player folds a single launch-wall column $`c_{\text{launch}}`$ for $`1`$ step to release the commuter into the serial clause sequence $`C_1 \to C_2 \to \dots \to C_m \to X`$. The right margin routes each clause's East exit downward (including past the central variable band from the upper positive half to the lower negative half) into dedicated Westbound return rows (bounded above and below by locked `#` separator rows) leading back to the left margin for the next clause.
   - **Variable Mutex & Trunk Isolation (one disjoint column interval $`I_i`$ per variable $`x_i`$)**: Partition each interval $`I_i`$ strictly left-to-right into three sub-regions separated from adjacent intervals $`I_{i \pm 1}`$ by locked `#` columns: `[positive literal columns + upper B trunk strictly left of c_T(i)] | [5-col Variable Mutex] | [negative literal columns + lower B trunk strictly right of c_F(i)]`. The $`3 \times 5`$ mutex core in the central variable band leaves only columns $`c_T(i)`$ and $`c_F(i)`$ pile-free (separated by the locked fire column):
     ```text
     Top row (TRUE):   B_T(i)  .[c_T]  F_T(i)  .[c_F]   ~
     Mid row (wall):     #       #       #       #      #
     Bot row (FALSE):    ~     .[c_T]  F_F(i)  .[c_F]  B_F(i)
     ```
     Because the upper timber trunk lies strictly left of $`c_T(i)`$ and the lower timber trunk lies strictly right of $`c_F(i)`$, neither trunk ever vertically contacts $`F_T(i)`$ or $`F_F(i)`$ (preventing premature self-ignition), and positive/negative literal columns never collide:
     - Folding $`c_T(i)`$ first: on the **Stitch** itself, bottom-row water `~` becomes adjacent to $`F_F(i)`$ and **immediately quenches $`F_F(i)`$ into floor forever**; on the next **Step**, top-row $`F_T(i)`$ ignites $`B_T(i)`$, spreading fire along $`x_i`$'s upper timber trunk and up all its disjoint positive vertical fuses into the upper half (zero fuse crossings). Later folding $`c_F(i)`$ cannot ignite $`B_F(i)`$ because $`F_F(i)`$ is already dead.
     - Folding $`c_F(i)`$ first is completely symmetric: it permanently quenches $`F_T(i)`$ and ignites only $`B_F(i)`$ along the lower trunk downward into the lower half.
   - **Auto-Quenching Clause Gates, Trap Sealing & Fuse Crossings**: Each monotone clause $`C_j = (\ell_{j,1} \lor \ell_{j,2} \lor \ell_{j,3})`$ occupies a disjoint 5-row horizontal band whose top row is a locked `#` separator wall above the entry row. On the entry row, two single-column fold choice junctions ($`c_{\text{pk}}`$ containing `v`, followed by plain floor `.` across the gate column so folding $`c_{\text{pk}}`$ skips cleanly East to the next literal) let the commuter drop South into Literal 1, Literal 2, or (forced) Literal 3. Each literal gate spans $`4`$ columns `[~ (locked)] [B_gate (locked)] [B (locked)] [c_fs (foldable)]`:
     - The literal's dedicated vertical timber fuse runs along foldable column $`c_{\text{fs}}`$ (**climbing upward** from the upper trunk for positive clauses, and **descending downward** from the lower trunk for negative clauses) and jogs horizontally through the locked `B` buffer tile into locked $`B_{\text{gate}}`$. On the exact step fire reaches $`B_{\text{gate}}`$, it ignites (`B -> F`) and is **immediately extinguished at the end of that same step by adjacent locked water `~` into passable floor `.`**.
     - If $`B_{\text{gate}}`$ is unburned, the commuter arriving South from `(x_g, r+1)='v'` bounces North off `B` onto the entry-row `.` cell `(x_g, r)`, hits the locked `#` separator wall directly above at `(x_g, r-1)`, and is permanently sealed in an inescapable 2-tile vertical oscillation `(x_g, r) <-> (x_g, r+1)` inside locked column $`x_g`$. Because $`B_{\text{gate}}`$ and every row are pile-locked, the commuter traversing $`B_{\text{gate}}`$ vertically **can never fold past an unburned gate**.
     - Whenever any horizontal corridor row (a clause's entry row, exit row, or Westbound return row) crosses a vertical fuse column $`c_{\text{fs}}`$, the player folds $`c_{\text{fs}}`$ for $`1`$ step to bridge safely across the fuse (fire never spreads onto floor `.`, and folding $`c_{\text{fs}}`$ cannot skip any locked gate or jump walls).
     - All vertical fuse columns $`c_{\text{fs}}`$, choice columns $`c_{\text{pk}}`$, launch column $`c_{\text{launch}}`$, and variable columns $`c_T(i), c_F(i)`$ are assigned **pairwise disjoint, non-adjacent columns** (separated by at least $`1`$ locked column), guaranteeing zero cross-talk.
   - **Equivalence**: If the formula is satisfiable, the player folds $`c_T(i)`$ or $`c_F(i)`$ per the satisfying assignment while the commuter waits, lets all chosen fuses burn and auto-quench their gates to `.`, releases the commuter via $`c_{\text{launch}}`$, routes each clause through a satisfied literal gate (folding crossed outer fuse columns along the way), and reaches `X`. Conversely, given any winning run, set $`x_i = \text{TRUE}`$ iff $`B_T(i)`$ ever ignited; by the variable mutex at most one of $`B_T(i), B_F(i)`$ ever burns, and disjoint non-crossing fuses prevent cross-literal ignition, so passing at least one locked $`B_{\text{gate}}`$ per clause certifies that every clause has a true literal. $`\blacksquare`$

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
- **Scope of AI Assistance**: Assisting with exploring reduction gadgets (NCL, Vertex Cover, Planar Monotone 3-SAT) and polynomial-time dynamic programming algorithms (Theorem 3), writing automated exhaustive state-space verification scripts against the game rules, generating deterministic programmatic vector schematics (all figures are scripted SVG diagrams rather than generative/diffusion imagery), conducting multi-round adversarial proof audits, and drafting/polishing both the Traditional Chinese and English versions of the text.
- **Author Accountability**: All proofs, boundary conditions, programmatic verifications, and bibliographic references have been verified and reviewed; the human author bears full responsibility for the accuracy and scholarly integrity of this work.

---

## References

1. **W. J. Savitch** (1970). *Relationships between nondeterministic and deterministic tape complexities*. Journal of Computer and System Sciences (JCSS), 4(2): 177–192.
2. **R. M. Karp** (1972). *Reducibility among combinatorial problems*. In R. E. Miller and J. W. Thatcher (eds.), *Complexity of Computer Computations*, pages 85–103, Plenum Press, New York.
3. **J. C. Culberson** (1998). *Sokoban is PSPACE-complete*. In Proceedings of the International Conference on Fun with Algorithms (FUN 1998), pages 65–76, Elba, Italy. (Technical Report TR 97-02, University of Alberta, 1997.)
4. **R. A. Hearn and E. D. Demaine** (2005). *PSPACE-completeness of sliding-block puzzles and other problems through the nondeterministic constraint logic model of computation*. Theoretical Computer Science (TCS), 343(1–2): 72–96.
5. **R. A. Hearn and E. D. Demaine** (2009). *Games, Puzzles, and Computation*. A K Peters / CRC Press, ISBN 978-1-56881-322-6.
6. **M. de Berg and A. Khosravi** (2012). *Optimal binary space partitions for segments in the plane*. International Journal of Computational Geometry & Applications (IJCGA), 22(3): 187–206. (Preliminary version in *COCOON 2010*, LNCS 6196, pages 216–225, Springer, 2010.)
7. **E. D. Demaine, I. Grosof, J. Lynch, and M. Rudoy** (2018). *Computational complexity of motion planning of a robot through simple gadgets*. In Proceedings of the 9th International Conference on Fun with Algorithms (FUN 2018), LIPIcs, Vol. 100, pages 18:1–18:21, Schloss Dagstuhl. DOI: `10.4230/LIPIcs.FUN.2018.18`.
8. **Cityseam** — Original 3D Miniature City Folding Puzzle Game. Play online: https://tatsujin.moe/games/cityseam/ ; Open-source repository: https://github.com/c910335/games/tree/main/cityseam .
