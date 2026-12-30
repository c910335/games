/**
 * Cityseam (城市縫合) — Pure Deterministic Simulation Engine (v3.0 Urban Diorama Edition)
 * Zero DOM dependencies: shared by browser runtime, Web Worker solver, Smart Hint,
 * Architect Studio, Daily District generator, and Node.js level verifier.
 *
 * Core Laws of the Foldable City:
 * - A level is a W × H miniature city block grid with vertical seams 0..W and horizontal seams 0..H.
 * - A Seam Fold { axis: 'x' | 'y', start, end } tucks all indices i in [start, end) beneath the surface.
 * - Anything inside a folded seam is frozen in time (commuters/vehicles pause, fires don't spread,
 *   traffic lights pause their cycle, pressed sensor pads stay active, and streets bridge across).
 * - Foundation Steel Piles (piles) lock BOTH axes; Elevated Rail Girders (girders) lock one axis.
 * - Pushable Cargo Crates (crate) can be pushed 1 active tile by a Commuter, hold pads, and block vans.
 * - Moving Walkways ('=') glide an active Commuter smoothly across consecutive active walkway tiles.
 * - Timed Traffic Signals ('T' Green / 't' Red) flip Green <-> Red after every step unless frozen in a fold!
 * - Paired Metro Stations ('M') express-warp a Commuter to the active partner station (fold the partner to bypass!).
 * - Twin Commuters must ALL stand on active Clock Tower Station ('X') tiles simultaneously to win.
 */

export const DIRS = {
  E: { dx: 1, dy: 0 },
  W: { dx: -1, dy: 0 },
  N: { dx: 0, dy: -1 },
  S: { dx: 0, dy: 1 },
};

export const OPPOSITE_DIR = {
  E: 'W',
  W: 'E',
  N: 'S',
  S: 'N',
};

export const TILE_CHARS = {
  '.': 'road',
  '#': 'wall',
  'O': 'pit',
  '~': 'water',
  'F': 'fire',
  'B': 'timber',
  'S': 'switch',
  'G': 'gate',
  'X': 'goal',
  '=': 'glide',
  'T': 'signal_green',
  't': 'signal_red',
  'M': 'metro',
  '^': 'arrow_N',
  'v': 'arrow_S',
  '<': 'arrow_W',
  '>': 'arrow_E',
};

export const CHAR_BY_TILE = Object.fromEntries(
  Object.entries(TILE_CHARS).map(([ch, type]) => [type, ch])
);

// Wire-format single-character codes preserved for 100% #custom= URL backwards compatibility
const ENTITY_WIRE_CODES = { commuter: 't', sweeper: 'g', van: 'w', crate: 'b' };
const WIRE_CODE_TO_ENTITY = { t: 'commuter', g: 'sweeper', w: 'van', b: 'crate' };
const LEGACY_ENTITY_ALIASES = { traveler: 'commuter', guard: 'sweeper', wolf: 'van', bobbin: 'crate' };

export function normalizeEntityType(type) {
  return LEGACY_ENTITY_ALIASES[type] || type;
}

export const ARROW_DIRS = {
  arrow_N: 'N',
  arrow_S: 'S',
  arrow_W: 'W',
  arrow_E: 'E',
};

export const MAX_PLEAT_WIDTH = 2;

/**
 * Parse a compact level definition into an initial mutable state.
 */
export function createLevelState(levelDef) {
  const height = levelDef.grid.length;
  const width = levelDef.grid[0].length;
  const tiles = [];
  let hasSwitch = false;
  let hasGate = false;
  let hasFireOrTimber = false;
  let hasWater = false;
  let hasSignal = false;
  let hasMetro = false;
  const switches = [];

  for (let y = 0; y < height; y++) {
    const row = [];
    const line = levelDef.grid[y];
    for (let x = 0; x < width; x++) {
      const ch = line[x] || '.';
      const type = TILE_CHARS[ch] || 'road';
      if (type === 'switch') {
        hasSwitch = true;
        switches.push([x, y]);
      } else if (type === 'gate') hasGate = true;
      else if (type === 'fire' || type === 'timber') hasFireOrTimber = true;
      else if (type === 'water') hasWater = true;
      else if (type === 'signal_green' || type === 'signal_red') hasSignal = true;
      else if (type === 'metro') hasMetro = true;
      row.push({ type, pile: false, girder: null });
    }
    tiles.push(row);
  }

  for (const [rx, ry] of levelDef.piles || levelDef.rivets || []) {
    if (ry >= 0 && ry < height && rx >= 0 && rx < width) {
      tiles[ry][rx].pile = true;
    }
  }

  for (const st of levelDef.girders || levelDef.staples || []) {
    const axis = Array.isArray(st) ? st[0] : st.axis;
    const sx = Array.isArray(st) ? st[1] : st.x;
    const sy = Array.isArray(st) ? st[2] : st.y;
    if ((axis === 'x' || axis === 'y') && sy >= 0 && sy < height && sx >= 0 && sx < width) {
      if (!tiles[sy][sx].pile) tiles[sy][sx].girder = axis;
    }
  }

  const goalLocked =
    typeof levelDef.goalLocked === 'boolean'
      ? levelDef.goalLocked
      : hasSwitch && !hasGate;

  const entities = (levelDef.entities || []).map((e, idx) => {
    const type = normalizeEntityType(e.type);
    return {
      id: e.id || `${type}_${idx}`,
      type,
      x: e.x,
      y: e.y,
      dir: e.dir || 'E',
    };
  });

  const state = {
    levelId: levelDef.id,
    width,
    height,
    spools: levelDef.spools || 1,
    goalLocked,
    tiles,
    _tilesShared: false,
    _caps: { hasSwitch, hasFireOrTimber, hasWater, hasSignal, hasMetro, switches },
    entities,
    pleats: [],
    nextPleatId: 1,
    steps: 0,
    stitches: 0,
    snips: 0,
    status: 'playing', // 'playing' | 'won' | 'lost'
    failReason: null, // 'pit' | 'water' | 'fire' | 'van' | null
    doorsOpen: false,
    lastEvents: [],
  };

  for (const ip of levelDef.initialPleats || []) {
    const check = validatePleat(state, ip.axis, ip.start, ip.end);
    if (check.ok) {
      state.pleats.push({
        id: state.nextPleatId++,
        axis: ip.axis,
        start: check.start,
        end: check.end,
      });
    }
  }

  state.doorsOpen = computeDoorsOpen(state);
  return state;
}

export function getTotalActions(state) {
  if (!state) return 0;
  return (state.stitches || 0) + (state.snips || 0) + (state.steps || 0);
}

export function cloneState(state) {
  return {
    levelId: state.levelId,
    width: state.width,
    height: state.height,
    spools: state.spools,
    goalLocked: state.goalLocked,
    tiles: state.tiles.map((row) =>
      row.map((cell) => ({ type: cell.type, pile: cell.pile, girder: cell.girder }))
    ),
    _tilesShared: false,
    _caps: state._caps,
    entities: state.entities.map((e) => ({ ...e })),
    pleats: state.pleats.map((p) => ({ ...p })),
    nextPleatId: state.nextPleatId,
    steps: state.steps,
    stitches: state.stitches,
    snips: state.snips || 0,
    status: state.status,
    failReason: state.failReason,
    doorsOpen: state.doorsOpen,
    lastEvents: [],
  };
}

function cloneStateFast(state, copyEntities = true) {
  return {
    levelId: state.levelId,
    width: state.width,
    height: state.height,
    spools: state.spools,
    goalLocked: state.goalLocked,
    tiles: state.tiles,
    _tilesShared: true,
    _caps: state._caps,
    entities: copyEntities ? state.entities.map((e) => ({ ...e })) : state.entities,
    pleats: state.pleats.map((p) => ({ ...p })),
    nextPleatId: state.nextPleatId,
    steps: state.steps,
    stitches: state.stitches,
    snips: state.snips || 0,
    status: state.status,
    failReason: state.failReason,
    doorsOpen: state.doorsOpen,
    lastEvents: [],
  };
}

function ensureOwnedTiles(state) {
  if (!state._tilesShared) return;
  state.tiles = state.tiles.map((row) =>
    row.map((cell) => ({ type: cell.type, pile: cell.pile, girder: cell.girder }))
  );
  state._tilesShared = false;
}

export function isIndexTucked(pleats, axis, idx) {
  for (const p of pleats) {
    if (p.axis === axis && idx >= p.start && idx < p.end) return true;
  }
  return false;
}

export function getActiveIndices(size, pleats, axis) {
  const out = [];
  for (let i = 0; i < size; i++) {
    if (!isIndexTucked(pleats, axis, i)) out.push(i);
  }
  return out;
}

export function isCellActive(state, x, y) {
  return !isIndexTucked(state.pleats, 'x', x) && !isIndexTucked(state.pleats, 'y', y);
}

/**
 * Returns { ok: boolean, reason?: string, blockingPiles?: [x,y][] }
 */
export function validatePleat(state, axis, rawStart, rawEnd) {
  const start = Math.min(rawStart, rawEnd);
  const end = Math.max(rawStart, rawEnd);
  const maxSize = axis === 'x' ? state.width : state.height;

  if (state.status !== 'playing') {
    return { ok: false, reason: 'not_playing' };
  }
  if (state.pleats.length >= state.spools) {
    return { ok: false, reason: 'no_spools' };
  }
  if (start < 0 || end > maxSize || start >= end) {
    return { ok: false, reason: 'invalid_range' };
  }
  if (end - start > MAX_PLEAT_WIDTH) {
    return { ok: false, reason: 'too_wide' };
  }
  for (const p of state.pleats) {
    if (p.axis === axis && start < p.end && end > p.start) {
      return { ok: false, reason: 'overlap' };
    }
  }

  const candidatePleats = [...state.pleats, { axis, start, end }];
  const remaining = getActiveIndices(maxSize, candidatePleats, axis);
  if (remaining.length < 1) {
    return { ok: false, reason: 'empty_board' };
  }

  const blockingPiles = [];
  if (axis === 'x') {
    for (let x = start; x < end; x++) {
      for (let y = 0; y < state.height; y++) {
        const c = state.tiles[y][x];
        if (c.pile || c.girder === 'x') blockingPiles.push([x, y]);
      }
    }
  } else {
    for (let y = start; y < end; y++) {
      for (let x = 0; x < state.width; x++) {
        const c = state.tiles[y][x];
        if (c.pile || c.girder === 'y') blockingPiles.push([x, y]);
      }
    }
  }
  if (blockingPiles.length > 0) {
    return { ok: false, reason: 'pile', blockingPiles };
  }

  return { ok: true, start, end };
}

export function computeDoorsOpen(state) {
  if (state._caps) {
    if (!state._caps.hasSwitch) return false;
    const sws = state._caps.switches;
    if (sws) {
      if (sws.length === 0) return false;
      const ents = state.entities;
      for (let i = 0; i < sws.length; i++) {
        const sx = sws[i][0];
        const sy = sws[i][1];
        let pressed = false;
        for (let ei = 0; ei < ents.length; ei++) {
          if (ents[ei].x === sx && ents[ei].y === sy) {
            pressed = true;
            break;
          }
        }
        if (!pressed) return false;
      }
      return true;
    }
  }
  let switchCount = 0;
  let pressedCount = 0;
  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      if (state.tiles[y][x].type === 'switch') {
        switchCount++;
        const pressed = state.entities.some((e) => e.x === x && e.y === y);
        if (pressed) pressedCount++;
      }
    }
  }
  if (switchCount === 0) return false;
  return pressedCount === switchCount;
}

function findIgnitableTimbers(state) {
  const activeCols = getActiveIndices(state.width, state.pleats, 'x');
  const activeRows = getActiveIndices(state.height, state.pleats, 'y');
  const coords = [];
  for (let iy = 0; iy < activeRows.length; iy++) {
    const y = activeRows[iy];
    for (let ix = 0; ix < activeCols.length; ix++) {
      const x = activeCols[ix];
      if (state.tiles[y][x].type !== 'timber') continue;
      const neighbors = [
        ix > 0 ? [activeCols[ix - 1], y] : null,
        ix + 1 < activeCols.length ? [activeCols[ix + 1], y] : null,
        iy > 0 ? [x, activeRows[iy - 1]] : null,
        iy + 1 < activeRows.length ? [x, activeRows[iy + 1]] : null,
      ];
      for (const n of neighbors) {
        if (n && state.tiles[n[1]][n[0]].type === 'fire') {
          coords.push([x, y]);
          break;
        }
      }
    }
  }
  return coords;
}

function resolveWaterExtinguish(state, events) {
  if (state._caps && (!state._caps.hasWater || !state._caps.hasFireOrTimber)) return;
  const activeCols = getActiveIndices(state.width, state.pleats, 'x');
  const activeRows = getActiveIndices(state.height, state.pleats, 'y');
  const toExtinguish = [];

  for (let iy = 0; iy < activeRows.length; iy++) {
    const y = activeRows[iy];
    for (let ix = 0; ix < activeCols.length; ix++) {
      const x = activeCols[ix];
      if (state.tiles[y][x].type !== 'fire') continue;
      const neighbors = [
        ix > 0 ? [activeCols[ix - 1], y] : null,
        ix + 1 < activeCols.length ? [activeCols[ix + 1], y] : null,
        iy > 0 ? [x, activeRows[iy - 1]] : null,
        iy + 1 < activeRows.length ? [x, activeRows[iy + 1]] : null,
      ];
      for (const n of neighbors) {
        if (n && state.tiles[n[1]][n[0]].type === 'water') {
          toExtinguish.push([x, y]);
          break;
        }
      }
    }
  }

  if (toExtinguish.length > 0) {
    ensureOwnedTiles(state);
    for (const [x, y] of toExtinguish) {
      state.tiles[y][x].type = 'road';
      events.push({ type: 'extinguish', x, y });
    }
  }
}

function checkAllCommutersWon(state) {
  const commuters = state.entities.filter((e) => e.type === 'commuter');
  if (commuters.length === 0) return false;
  return commuters.every(
    (tr) =>
      isCellActive(state, tr.x, tr.y) &&
      state.tiles[tr.y][tr.x].type === 'goal' &&
      (!state.goalLocked || state.doorsOpen)
  );
}

function applyStitchUnchecked(state, axis, start, end) {
  const next = cloneStateFast(state, false);
  const pleat = {
    id: next.nextPleatId++,
    axis,
    start,
    end,
  };
  next.pleats.push(pleat);
  next.stitches += 1;

  const events = [{ type: 'stitch', pleat }];
  resolveWaterExtinguish(next, events);
  const wasOpen = next.doorsOpen;
  next.doorsOpen = computeDoorsOpen(next);
  if (next.doorsOpen !== wasOpen) {
    events.push({ type: next.doorsOpen ? 'doors_open' : 'doors_close' });
  }
  next.lastEvents = events;
  return { ok: true, state: next, pleat };
}

export function applyStitch(state, axis, rawStart, rawEnd) {
  const check = validatePleat(state, axis, rawStart, rawEnd);
  if (!check.ok) return check;
  return applyStitchUnchecked(state, axis, check.start, check.end);
}

export function previewStitchReactions(state, axis, rawStart, rawEnd) {
  const res = applyStitch(state, axis, rawStart, rawEnd);
  if (!res.ok) return { ok: false, reason: res.reason, blockingPiles: res.blockingPiles };
  const extinguishedCoords = (res.state.lastEvents || [])
    .filter((ev) => ev.type === 'extinguish')
    .map((ev) => [ev.x, ev.y]);
  const ignitedTimberCoords = findIgnitableTimbers(res.state);
  return {
    ok: true,
    extinguishedCoords,
    ignitedTimberCoords,
    doorsOpen: res.state.doorsOpen,
    doorsChanged: res.state.doorsOpen !== state.doorsOpen,
    previews: computeStepPreview(res.state),
    candidateState: res.state,
  };
}

export function applySnip(state, pleatId) {
  if (state.status !== 'playing') return { ok: false, reason: 'not_playing' };
  const idx = state.pleats.findIndex((p) => p.id === pleatId);
  if (idx === -1) return { ok: false, reason: 'not_found' };

  const next = cloneStateFast(state, false);
  const [removed] = next.pleats.splice(idx, 1);
  next.snips = (next.snips || 0) + 1;

  const events = [{ type: 'snip', pleat: removed }];
  resolveWaterExtinguish(next, events);
  const wasOpen = next.doorsOpen;
  next.doorsOpen = computeDoorsOpen(next);
  if (next.doorsOpen !== wasOpen) {
    events.push({ type: next.doorsOpen ? 'doors_open' : 'doors_close' });
  }

  if (checkAllCommutersWon(next)) {
    next.status = 'won';
    const tr = next.entities.find((e) => e.type === 'commuter');
    events.push({ type: 'win', x: tr?.x ?? 0, y: tr?.y ?? 0 });
  }

  next.lastEvents = events;
  return { ok: true, state: next, pleat: removed };
}

function getNextActiveCoord(activeCols, activeRows, x, y, dir) {
  const { dx, dy } = DIRS[dir];
  const ix = activeCols.indexOf(x);
  const iy = activeRows.indexOf(y);
  if (ix === -1 || iy === -1) return null;
  const nx = ix + dx;
  const ny = iy + dy;
  if (nx < 0 || nx >= activeCols.length || ny < 0 || ny >= activeRows.length) return null;
  return { x: activeCols[nx], y: activeRows[ny] };
}

function isTileBlockingFor(state, entityType, tileType, doorsOpenOverride = state.doorsOpen) {
  // Active traffic signals flip Green <-> Red for THIS step's movement (matching post-step gate timing):
  // currently Green -> flips Red (blocked this step); currently Red -> flips Green (passable this step).
  if (tileType === 'wall' || tileType === 'timber' || tileType === 'signal_green') return true;
  if (tileType === 'gate' && !doorsOpenOverride) return true;
  if (entityType === 'commuter') {
    if (tileType === 'goal' && state.goalLocked && !doorsOpenOverride) return true;
    return false;
  }
  if (tileType === 'pit' || tileType === 'water' || tileType === 'fire') return true;
  return false;
}

export function findActivePartnerMetro(state, x, y) {
  for (let my = 0; my < state.height; my++) {
    for (let mx = 0; mx < state.width; mx++) {
      if (mx === x && my === y) continue;
      if (state.tiles[my][mx].type === 'metro' && isCellActive(state, mx, my)) {
        return { x: mx, y: my };
      }
    }
  }
  return null;
}

function computeDoorsOpenFromCoords(state, previews) {
  if (state._caps && !state._caps.hasSwitch) return false;
  let switchCount = 0;
  let pressedCount = 0;
  for (let y = 0; y < state.height; y++) {
    for (let x = 0; x < state.width; x++) {
      if (state.tiles[y][x].type === 'switch') {
        switchCount++;
        if (previews.some((p) => p.toX === x && p.toY === y)) pressedCount++;
      }
    }
  }
  if (switchCount === 0) return false;
  return pressedCount === switchCount;
}

function isSolidCollisionPair(typeA, typeB) {
  // Commuter vs Express Van is an intentional lethal collision (vanClash), not a polite bounce.
  if (
    (typeA === 'commuter' && typeB === 'van') ||
    (typeA === 'van' && typeB === 'commuter')
  ) {
    return false;
  }
  return true;
}

function computeStepPreviewPass(state, doorsOpen) {
  const activeCols = getActiveIndices(state.width, state.pleats, 'x');
  const activeRows = getActiveIndices(state.height, state.pleats, 'y');
  const colPos = new Int8Array(state.width).fill(-1);
  const rowPos = new Int8Array(state.height).fill(-1);
  for (let i = 0; i < activeCols.length; i++) colPos[activeCols[i]] = i;
  for (let i = 0; i < activeRows.length; i++) rowPos[activeRows[i]] = i;

  const nextActive = (x, y, dir) => {
    const ix = colPos[x];
    const iy = rowPos[y];
    if (ix === -1 || iy === -1) return null;
    const d = DIRS[dir];
    const nx = ix + d.dx;
    const ny = iy + d.dy;
    if (nx < 0 || nx >= activeCols.length || ny < 0 || ny >= activeRows.length) return null;
    return { x: activeCols[nx], y: activeRows[ny] };
  };

  const ents = state.entities;
  const activeCrates = new Map();
  const activePosMap = new Map(); // intKey -> entity index (for O(1) activeEntityAt)
  const ordered = [];
  const movers = [];
  const crates = [];
  for (let i = 0; i < ents.length; i++) {
    const e = ents[i];
    const act = colPos[e.x] !== -1 && rowPos[e.y] !== -1;
    const entry = { e, idx: i, act };
    if (act) {
      const k = (e.y << 5) | e.x;
      activePosMap.set(k, i);
      if (e.type === 'crate') activeCrates.set(k, e);
    }
    if (e.type === 'commuter') ordered.push(entry);
    else if (e.type === 'crate') crates.push(entry);
    else movers.push(entry);
  }
  for (let i = 0; i < movers.length; i++) ordered.push(movers[i]);
  for (let i = 0; i < crates.length; i++) ordered.push(crates[i]);

  // Iterative fixed-point conflict resolution so NO two solid movers (commuter/sweeper/van/crate,
  // except lethal commuter+van clash) can ever end up on the same tile or pass through each other!
  const blockedCoordsById = new Map();
  const isBlockedFor = (id, key) => {
    const s = blockedCoordsById.get(id);
    return s ? s.has(key) : false;
  };
  const addBlockFor = (id, key) => {
    let s = blockedCoordsById.get(id);
    if (!s) {
      s = new Set();
      blockedCoordsById.set(id, s);
    }
    if (s.has(key)) return false;
    s.add(key);
    return true;
  };

  let previews = [];
  const maxIters = Math.max(8, ents.length * (state.width + state.height + 2) + 4);

  for (let iter = 0; iter < maxIters; iter++) {
    previews = [];
    const pushedCrates = new Map(); // crateId -> { toX, toY }
    const claimedCrateDest = new Set();

    const tryPushCrate = (crate, dir) => {
      if (pushedCrates.has(crate.id)) return false;
      const dest = nextActive(crate.x, crate.y, dir);
      if (!dest) return false;
      const destKey = (dest.y << 5) | dest.x;
      if (isBlockedFor(crate.id, destKey)) return false;
      const destTile = state.tiles[dest.y][dest.x].type;
      if (isTileBlockingFor(state, 'crate', destTile, doorsOpen)) return false;
      const occIdx = activePosMap.get(destKey);
      if (occIdx !== undefined && ents[occIdx].id !== crate.id) return false;
      if (claimedCrateDest.has(destKey)) return false;
      claimedCrateDest.add(destKey);
      pushedCrates.set(crate.id, { toX: dest.x, toY: dest.y });
      return true;
    };

    for (let oi = 0; oi < ordered.length; oi++) {
      const { e, idx: entIdx, act: active } = ordered[oi];
      if (!active) {
        previews.push({
          id: e.id,
          entIdx,
          type: e.type,
          active: false,
          fromX: e.x,
          fromY: e.y,
          toX: e.x,
          toY: e.y,
          dir: e.dir,
          initialDir: e.dir,
          bounced: false,
          glided: false,
          glidePath: [],
          traversedPath: [[e.x, e.y]],
          metroFrom: null,
          pushed: false,
          danger: false,
          vanClash: false,
        });
        continue;
      }

      if (e.type === 'crate') {
        const pDest = pushedCrates.get(e.id);
        previews.push({
          id: e.id,
          entIdx,
          type: 'crate',
          active: true,
          fromX: e.x,
          fromY: e.y,
          toX: pDest ? pDest.toX : e.x,
          toY: pDest ? pDest.toY : e.y,
          dir: e.dir,
          initialDir: e.dir,
          bounced: false,
          glided: false,
          glidePath: [],
          traversedPath: [[e.x, e.y]],
          metroFrom: null,
          pushed: Boolean(pDest),
          danger: false,
          vanClash: false,
        });
        continue;
      }

      const canStepOnto = (coord, dir, allowPush) => {
        if (!coord) return false;
        const coordKey = (coord.y << 5) | coord.x;
        if (isBlockedFor(e.id, coordKey)) return false;
        const tileType = state.tiles[coord.y][coord.x].type;
        if (isTileBlockingFor(state, e.type, tileType, doorsOpen)) return false;
        if (claimedCrateDest.has(coordKey)) return false;
        const crate = activeCrates.get(coordKey);
        if (crate) {
          if (e.type === 'commuter' && allowPush) {
            return tryPushCrate(crate, dir);
          }
          return false;
        }
        return true;
      };

      let nextDir = e.dir;
      let bounced = false;
      let nextCoord = nextActive(e.x, e.y, e.dir);

      if (!canStepOnto(nextCoord, e.dir, true)) {
        bounced = true;
        nextDir = OPPOSITE_DIR[e.dir];
        const backCoord = nextActive(e.x, e.y, nextDir);
        nextCoord = canStepOnto(backCoord, nextDir, true) ? backCoord : { x: e.x, y: e.y };
      }

      // Moving Walkway glide for active Commuter
      let glided = false;
      const glidePath = [];
      if (
        e.type === 'commuter' &&
        (nextCoord.x !== e.x || nextCoord.y !== e.y) &&
        state.tiles[nextCoord.y][nextCoord.x].type === 'glide'
      ) {
        let cur = nextCoord;
        const maxGlide = Math.max(state.width, state.height) + 2;
        for (let g = 0; g < maxGlide; g++) {
          glidePath.push([cur.x, cur.y]);
          const ahead = nextActive(cur.x, cur.y, nextDir);
          if (!ahead) break;
          const aheadKey = (ahead.y << 5) | ahead.x;
          if (isBlockedFor(e.id, aheadKey)) break;
          const aheadTile = state.tiles[ahead.y][ahead.x].type;
          if (isTileBlockingFor(state, 'commuter', aheadTile, doorsOpen)) break;
          if (activeCrates.has(aheadKey) || claimedCrateDest.has(aheadKey)) break;
          cur = ahead;
          glided = true;
          if (aheadTile !== 'glide') break;
        }
        nextCoord = cur;
      }

      // Paired Metro Station express warp for active Commuter (only if moved onto M and partner M is active & free!)
      let metroFrom = null;
      if (
        e.type === 'commuter' &&
        (nextCoord.x !== e.x || nextCoord.y !== e.y) &&
        state.tiles[nextCoord.y][nextCoord.x].type === 'metro'
      ) {
        const partner = findActivePartnerMetro(state, nextCoord.x, nextCoord.y);
        if (partner) {
          const pKey = (partner.y << 5) | partner.x;
          if (!isBlockedFor(e.id, pKey) && !activeCrates.has(pKey) && !claimedCrateDest.has(pKey)) {
            metroFrom = { x: nextCoord.x, y: nextCoord.y };
            nextCoord = { x: partner.x, y: partner.y };
          }
        }
      }

      // Full deduplicated surface path (from -> walkway intermediates -> entry/dest) for accurate Van collision
      const traversedPath = [[e.x, e.y]];
      for (const pt of glidePath) {
        const last = traversedPath[traversedPath.length - 1];
        if (last[0] !== pt[0] || last[1] !== pt[1]) traversedPath.push(pt);
      }
      const surfaceEnd = metroFrom || nextCoord;
      const lastPt = traversedPath[traversedPath.length - 1];
      if (lastPt[0] !== surfaceEnd.x || lastPt[1] !== surfaceEnd.y) {
        traversedPath.push([surfaceEnd.x, surfaceEnd.y]);
      }

      const destTile = state.tiles[nextCoord.y][nextCoord.x].type;
      const danger =
        e.type === 'commuter' &&
        (destTile === 'pit' || destTile === 'water' || destTile === 'fire');

      previews.push({
        id: e.id,
        entIdx,
        type: e.type,
        active: true,
        fromX: e.x,
        fromY: e.y,
        toX: nextCoord.x,
        toY: nextCoord.y,
        dir: nextDir,
        initialDir: e.dir,
        bounced,
        glided,
        glidePath,
        traversedPath,
        metroFrom,
        pushed: false,
        danger,
        vanClash: false,
      });
    }

    // Detect any remaining solid-pair same-tile collision or head-on swap
    let changed = false;
    const activePrev = [];
    for (let i = 0; i < previews.length; i++) {
      if (previews[i].active) activePrev.push(previews[i]);
    }
    for (let i = 0; i < activePrev.length; i++) {
      for (let j = i + 1; j < activePrev.length; j++) {
        const a = activePrev[i];
        const b = activePrev[j];
        if (!isSolidCollisionPair(a.type, b.type)) continue;

        const aMoved = Boolean(a.metroFrom) || a.toX !== a.fromX || a.toY !== a.fromY;
        const bMoved = Boolean(b.metroFrom) || b.toX !== b.fromX || b.toY !== b.fromY;

        // 1. Same destination tile
        if (a.toX === b.toX && a.toY === b.toY) {
          const k = (a.toY << 5) | a.toX;
          if (!aMoved && bMoved) {
            if (addBlockFor(b.id, k)) changed = true;
          } else if (aMoved && !bMoved) {
            if (addBlockFor(a.id, k)) changed = true;
          } else if (aMoved && bMoved) {
            if (a.type === 'crate' && b.type !== 'crate') {
              if (addBlockFor(b.id, k)) changed = true;
            } else if (b.type === 'crate' && a.type !== 'crate') {
              if (addBlockFor(a.id, k)) changed = true;
            } else {
              // Symmetric bounce when two movers compete for the exact same tile!
              if (addBlockFor(a.id, k)) changed = true;
              if (addBlockFor(b.id, k)) changed = true;
            }
          }
          continue;
        }

        // 2. Head-on swap (passing through each other on adjacent surface tiles; dual-glider swaps are resolved at midpoint below)
        const aSurfX = a.metroFrom ? a.metroFrom.x : a.toX;
        const aSurfY = a.metroFrom ? a.metroFrom.y : a.toY;
        const bSurfX = b.metroFrom ? b.metroFrom.x : b.toX;
        const bSurfY = b.metroFrom ? b.metroFrom.y : b.toY;
        if (
          !(a.glided && b.glided) &&
          aMoved &&
          bMoved &&
          aSurfX === b.fromX &&
          aSurfY === b.fromY &&
          bSurfX === a.fromX &&
          bSurfY === a.fromY
        ) {
          if (addBlockFor(a.id, (aSurfY << 5) | aSurfX)) changed = true;
          if (addBlockFor(b.id, (bSurfY << 5) | bSurfX)) changed = true;
          continue;
        }

        // 3. Prevent gliding straight through a solid entity on a Moving Walkway (stationary, head-on, or dual-glider)
        let dualGlideHit = false;
        if (a.glided && b.glided) {
          const pA = a.traversedPath || [];
          const pB = b.traversedPath || [];
          const minLen = Math.min(pA.length, pB.length);
          for (let t = 1; t < minLen; t++) {
            const [ax, ay] = pA[t];
            const [bx, by] = pB[t];
            if (ax === bx && ay === by) {
              // Simultaneous arrival on the same tile mid-glide -> block both symmetrically
              if (addBlockFor(a.id, (ay << 5) | ax)) changed = true;
              if (addBlockFor(b.id, (by << 5) | bx)) changed = true;
              dualGlideHit = true;
              break;
            }
            const [pax, pay] = pA[t - 1];
            const [pbx, pby] = pB[t - 1];
            if (pax === bx && pay === by && ax === pbx && ay === pby) {
              // Simultaneous head-on edge swap mid-glide -> block each from entering the other's tile
              if (addBlockFor(a.id, (ay << 5) | ax)) changed = true;
              if (addBlockFor(b.id, (by << 5) | bx)) changed = true;
              dualGlideHit = true;
              break;
            }
          }
          if (!dualGlideHit) {
            // Asynchronous opposite-direction segment overlap or mid-glide trail intersection
            // Pick matches symmetrically by minimal (max(k, m), k + m) so entity order never affects outcome.
            let bestMax = Infinity;
            let bestSum = Infinity;
            let bestMatches = [];
            for (let k = 1; k < pA.length; k++) {
              const [pax, pay] = pA[k - 1];
              const [ax, ay] = pA[k];
              const aMid = k < pA.length - 1;
              for (let m = 1; m < pB.length; m++) {
                const [pbx, pby] = pB[m - 1];
                const [bx, by] = pB[m];
                const bMid = m < pB.length - 1;
                const revSeg = pax === bx && pay === by && ax === pbx && ay === pby;
                const midCross = aMid && bMid && ax === bx && ay === by;
                if (!revSeg && !midCross) continue;
                const maxKM = k > m ? k : m;
                const sumKM = k + m;
                if (maxKM < bestMax || (maxKM === bestMax && sumKM < bestSum)) {
                  bestMax = maxKM;
                  bestSum = sumKM;
                  bestMatches = [[ax, ay, bx, by]];
                } else if (maxKM === bestMax && sumKM === bestSum) {
                  bestMatches.push([ax, ay, bx, by]);
                }
              }
            }
            for (let bi = 0; bi < bestMatches.length; bi++) {
              const [ax, ay, bx, by] = bestMatches[bi];
              if (addBlockFor(a.id, (ay << 5) | ax)) changed = true;
              if (addBlockFor(b.id, (by << 5) | bx)) changed = true;
              dualGlideHit = true;
            }
          }
        }
        const checkGlideConflict = (glider, other, otherMoved) => {
          const path = glider.traversedPath || [];
          const oSurfX = other.metroFrom ? other.metroFrom.x : other.toX;
          const oSurfY = other.metroFrom ? other.metroFrom.y : other.toY;
          for (let k = 1; k < path.length; k++) {
            const [px, py] = path[k - 1];
            const [cx, cy] = path[k];
            const isMid = k < path.length - 1;
            const hitMidStationary = isMid && !otherMoved && oSurfX === cx && oSurfY === cy;
            const hitMidMoving = isMid && otherMoved && oSurfX === cx && oSurfY === cy;
            const headOnSeg =
              otherMoved &&
              oSurfX === px &&
              oSurfY === py &&
              other.fromX === cx &&
              other.fromY === cy;
            if (hitMidStationary || hitMidMoving || headOnSeg) {
              if (addBlockFor(glider.id, (cy << 5) | cx)) changed = true;
              if (headOnSeg && addBlockFor(other.id, (py << 5) | px)) changed = true;
              break;
            }
          }
        };
        if (!dualGlideHit) {
          if (a.glided) checkGlideConflict(a, b, bMoved);
          if (b.glided) checkGlideConflict(b, a, aMoved);
        }

        // 4. Prevent entering a Metro station tile occupied/claimed by another non-warping solid entity
        if (a.metroFrom && b.toX === a.metroFrom.x && b.toY === a.metroFrom.y) {
          if (addBlockFor(a.id, (a.metroFrom.y << 5) | a.metroFrom.x)) changed = true;
        }
        if (b.metroFrom && a.toX === b.metroFrom.x && a.toY === b.metroFrom.y) {
          if (addBlockFor(b.id, (b.metroFrom.y << 5) | b.metroFrom.x)) changed = true;
        }
      }
    }
    if (!changed) break;
  }

  // Flag imminent Van collision or head-on swap across entire traversed path (including Glide glides!)
  const activeCommuters = previews.filter((p) => p.type === 'commuter' && p.active);
  for (const tPrev of activeCommuters) {
    const path = tPrev.traversedPath || [[tPrev.fromX, tPrev.fromY], [tPrev.toX, tPrev.toY]];
    for (const wPrev of previews) {
      if (wPrev.type !== 'van' || !wPrev.active) continue;
      let hit = wPrev.toX === tPrev.toX && wPrev.toY === tPrev.toY;
      if (!hit) {
        for (let k = 1; k < path.length; k++) {
          const [px, py] = path[k - 1];
          const [cx, cy] = path[k];
          const hitTile = wPrev.toX === cx && wPrev.toY === cy;
          const headOn = wPrev.toX === px && wPrev.toY === py && cx === wPrev.fromX && cy === wPrev.fromY;
          const vanOnMid = wPrev.fromX === cx && wPrev.fromY === cy && k < path.length - 1;
          if (hitTile || headOn || vanOnMid) {
            hit = true;
            break;
          }
        }
      }
      if (hit) {
        tPrev.vanClash = true;
        tPrev.danger = true;
        wPrev.vanClash = true;
      }
    }
  }

  return previews;
}

/**
 * Predict the exact destination, facing, bounce, crate push, glide glide, terrain danger & van clash.
 * Uses 2-pass post-step gate resolution so an entity can NEVER walk onto a Gate that is rising/closing
 * on the same step (and can cleanly step through a Gate that opens on this step!).
 */
export function computeStepPreview(state) {
  const pass1 = computeStepPreviewPass(state, state.doorsOpen);
  const postDoorsOpen = computeDoorsOpenFromCoords(state, pass1);
  if (postDoorsOpen === state.doorsOpen) {
    return pass1;
  }
  const pass2 = computeStepPreviewPass(state, postDoorsOpen);
  if (postDoorsOpen && !computeDoorsOpenFromCoords(state, pass2)) {
    // Opening gates caused the switch-presser to move off the switch; keep gates closed!
    return pass1;
  }
  return pass2;
}

export function applyStep(state) {
  if (state.status !== 'playing') return state;

  const next = cloneStateFast(state, true);
  next.steps += 1;
  const events = [{ type: 'step', step: next.steps }];

  const previews = computeStepPreview(next);

  for (let i = 0; i < previews.length; i++) {
    const p = previews[i];
    if (!p.active) continue;
    const ent = next.entities[p.entIdx];
    ent.x = p.toX;
    ent.y = p.toY;
    ent.dir = p.dir;
    if (ent.type !== 'crate') {
      const landedType = next.tiles[ent.y][ent.x].type;
      if (ARROW_DIRS[landedType]) {
        ent.dir = ARROW_DIRS[landedType];
      }
    }
    if (p.bounced) events.push({ type: 'bounce', id: ent.id, x: ent.x, y: ent.y });
    if (p.pushed) events.push({ type: 'push', id: ent.id, x: ent.x, y: ent.y });
    if (p.glided) {
      events.push({
        type: 'glide',
        id: ent.id,
        x: ent.x,
        y: ent.y,
        path: [[p.fromX, p.fromY], ...(p.glidePath || []), [p.toX, p.toY]],
      });
    }
    if (p.metroFrom) {
      events.push({
        type: 'metro',
        id: ent.id,
        fromX: p.metroFrom.x,
        fromY: p.metroFrom.y,
        toX: p.toX,
        toY: p.toY,
      });
    }
  }

  for (let i = 0; i < previews.length; i++) {
    const p = previews[i];
    if (p.type !== 'commuter' || !p.active) continue;
    const commuter = next.entities[p.entIdx];
    if (p.vanClash) {
      next.status = 'lost';
      next.failReason = 'van';
      events.push({ type: 'fail', reason: 'van', id: commuter.id, x: commuter.x, y: commuter.y });
      next.lastEvents = events;
      return next;
    }

    const tile = next.tiles[commuter.y][commuter.x].type;
    if (tile === 'pit' || tile === 'water' || tile === 'fire') {
      next.status = 'lost';
      next.failReason = tile;
      events.push({ type: 'fail', reason: tile, id: commuter.id, x: commuter.x, y: commuter.y });
      next.lastEvents = events;
      return next;
    }
  }

  // Elemental spread: active fire ignites orthogonally adjacent active timber
  if (!next._caps || next._caps.hasFireOrTimber) {
    const timbersToIgnite = findIgnitableTimbers(next);
    if (timbersToIgnite.length > 0) {
      ensureOwnedTiles(next);
      for (const [x, y] of timbersToIgnite) {
        next.tiles[y][x].type = 'fire';
        events.push({ type: 'ignite', x, y });
      }
    }
    resolveWaterExtinguish(next, events);
  }

  // Timed Traffic Signals: all ACTIVE (non-folded) signals toggle Green <-> Red!
  // Signals tucked inside a seam fold stay frozen in time!
  if (!next._caps || next._caps.hasSignal) {
    let flippedAnySignal = false;
    for (let y = 0; y < next.height; y++) {
      for (let x = 0; x < next.width; x++) {
        if (!isCellActive(next, x, y)) continue;
        const t = next.tiles[y][x].type;
        if (t === 'signal_green' || t === 'signal_red') {
          if (!flippedAnySignal) {
            ensureOwnedTiles(next);
            flippedAnySignal = true;
          }
          next.tiles[y][x].type = t === 'signal_green' ? 'signal_red' : 'signal_green';
        }
      }
    }
    if (flippedAnySignal) {
      events.push({ type: 'signal_flip' });
    }
  }

  const wasOpen = next.doorsOpen;
  next.doorsOpen = computeDoorsOpen(next);
  if (next.doorsOpen !== wasOpen) {
    events.push({ type: next.doorsOpen ? 'doors_open' : 'doors_close' });
  }

  if (checkAllCommutersWon(next)) {
    next.status = 'won';
    const tr = next.entities.find((e) => e.type === 'commuter');
    events.push({ type: 'win', x: tr?.x ?? 0, y: tr?.y ?? 0 });
  }

  next.lastEvents = events;
  return next;
}

const DIR_CODE = { N: 0, E: 1, S: 2, W: 3 };

export function hashState(state, dynTiles = null) {
  let pleatsKey = '';
  const pl = state.pleats;
  if (pl.length === 1) {
    pleatsKey = `${pl[0].axis}:${pl[0].start}-${pl[0].end}`;
  } else if (pl.length > 1) {
    pleatsKey = pl
      .map((p) => `${p.axis}:${p.start}-${p.end}`)
      .sort()
      .join(',');
  }
  // Canonicalize interchangeable crates (coords only), sweepers (coords+dir), and vans (coords+dir)
  // while preserving array order for commuters (100% physics-lossless!).
  let entsKey = '';
  let crates = null;
  let sweepers = null;
  let vans = null;
  const ents = state.entities;
  for (let i = 0; i < ents.length; i++) {
    const e = ents[i];
    if (e.type === 'commuter') {
      entsKey += `${e.x},${e.y},${e.dir};`;
    } else if (e.type === 'crate') {
      if (!crates) crates = [];
      crates.push((e.y << 5) | e.x);
    } else if (e.type === 'sweeper') {
      if (!sweepers) sweepers = [];
      sweepers.push((((e.y << 5) | e.x) << 2) | (DIR_CODE[e.dir] || 0));
    } else if (e.type === 'van') {
      if (!vans) vans = [];
      vans.push((((e.y << 5) | e.x) << 2) | (DIR_CODE[e.dir] || 0));
    } else {
      entsKey += `${e.type}:${e.x},${e.y},${e.dir};`;
    }
  }
  if (sweepers) {
    if (sweepers.length > 1) sweepers.sort((a, b) => a - b);
    entsKey += 'G:';
    for (let i = 0; i < sweepers.length; i++) entsKey += `${sweepers[i]},`;
  }
  if (vans) {
    if (vans.length > 1) vans.sort((a, b) => a - b);
    entsKey += 'W:';
    for (let i = 0; i < vans.length; i++) entsKey += `${vans[i]},`;
  }
  if (crates) {
    if (crates.length > 1) crates.sort((a, b) => a - b);
    entsKey += 'B:';
    for (let i = 0; i < crates.length; i++) entsKey += `${crates[i]},`;
  }
  let tilesKey = '';
  if (dynTiles) {
    for (let i = 0; i < dynTiles.length; i++) {
      const [x, y] = dynTiles[i];
      const t = state.tiles[y][x].type;
      tilesKey += t === 'signal_green' ? 'T' : t === 'signal_red' ? 't' : t === 'timber' ? 'b' : t[0];
    }
  } else {
    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        const t = state.tiles[y][x].type;
        if (t === 'fire' || t === 'timber' || t === 'road' || t === 'signal_green' || t === 'signal_red') {
          tilesKey += t === 'signal_green' ? 'T' : t === 'signal_red' ? 't' : t === 'timber' ? 'b' : t[0];
        }
      }
    }
  }
  return `${pleatsKey}|${entsKey}|${tilesKey}`;
}

/**
 * Checks whether a level can be won with ZERO stitches/snips (anti-cheese guard).
 */
export function testNoStitch(levelDef) {
  let state = createLevelState(levelDef);
  const seen = new Set([hashState(state)]);
  const maxSteps = Math.max(120, state.width * state.height * 2);
  for (let i = 0; i < maxSteps; i++) {
    state = applyStep(state);
    if (state.status === 'won') return { wonWithoutStitch: true, steps: state.steps };
    if (state.status === 'lost') return { wonWithoutStitch: false, fail: state.failReason };
    const h = hashState(state);
    if (seen.has(h)) return { wonWithoutStitch: false, fail: 'loop' };
    seen.add(h);
  }
  return { wonWithoutStitch: false, fail: 'timeout' };
}

function analyzeSearchSpace(startState) {
  const { width, height, tiles, entities } = startState;
  const hasVertTurnOrMetro = new Array(height).fill(false);
  const hasHorizTurnOrMetro = new Array(width).fill(false);
  const rowHasSwitch = new Array(height).fill(false);
  const colHasSwitch = new Array(width).fill(false);
  const rowHasGlide = new Array(height).fill(false);
  const colHasGlide = new Array(width).fill(false);
  const colLocked = new Uint8Array(width);
  const rowLocked = new Uint8Array(height);
  const metros = [];
  const switches = [];
  const dynTiles = [];
  let anyMetro = false;
  let anyVertArrow = false;
  let anyHorizArrow = false;
  let anyFire = false;
  let anyWater = false;
  let anySignal = false;
  let anyGlide = false;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const cell = tiles[y][x];
      if (cell.pile || cell.girder === 'x') colLocked[x] = 1;
      if (cell.pile || cell.girder === 'y') rowLocked[y] = 1;
      const t = cell.type;
      if (t === 'switch') {
        rowHasSwitch[y] = true;
        colHasSwitch[x] = true;
        switches.push([x, y]);
      }
      if (t === 'metro') {
        anyMetro = true;
        hasVertTurnOrMetro[y] = true;
        hasHorizTurnOrMetro[x] = true;
        metros.push([x, y]);
      }
      if (t === 'arrow_N' || t === 'arrow_S') {
        anyVertArrow = true;
        hasVertTurnOrMetro[y] = true;
      }
      if (t === 'arrow_E' || t === 'arrow_W') {
        anyHorizArrow = true;
        hasHorizTurnOrMetro[x] = true;
      }
      if (t === 'fire') {
        anyFire = true;
        dynTiles.push([x, y]);
      }
      if (t === 'timber') {
        dynTiles.push([x, y]);
      }
      if (t === 'water') anyWater = true;
      if (t === 'signal_green' || t === 'signal_red') {
        anySignal = true;
        dynTiles.push([x, y]);
      }
      if (t === 'glide') {
        anyGlide = true;
        rowHasGlide[y] = true;
        colHasGlide[x] = true;
      }
    }
  }

  const commutersAndCrates = entities.filter((e) => e.type === 'commuter' || e.type === 'crate');
  const allCCHorizConfined =
    !anyVertArrow &&
    !anyMetro &&
    commutersAndCrates.every((e) => e.type === 'crate' || e.dir === 'E' || e.dir === 'W');
  const allCCVertConfined =
    !anyHorizArrow &&
    !anyMetro &&
    commutersAndCrates.every((e) => e.type === 'crate' || e.dir === 'N' || e.dir === 'S');
  const ccRows = new Set(commutersAndCrates.map((e) => e.y));
  const ccCols = new Set(commutersAndCrates.map((e) => e.x));

  // 100% mathematically exact causal decoupling:
  // A sweeper/van confined to a row/col with no switches and unreachable by any commuter/crate
  // can NEVER affect win/loss under any sequence of stitches, snips, or steps.
  const kept = entities.filter((e) => {
    if (e.type !== 'sweeper' && e.type !== 'van') return true;
    const isH = e.dir === 'E' || e.dir === 'W';
    if (isH && !hasVertTurnOrMetro[e.y] && !rowHasSwitch[e.y] && allCCHorizConfined && !ccRows.has(e.y)) {
      return false;
    }
    if (!isH && !hasHorizTurnOrMetro[e.x] && !colHasSwitch[e.x] && allCCVertConfined && !ccCols.has(e.x)) {
      return false;
    }
    return true;
  });

  const keptRows = new Set(kept.map((e) => e.y));
  const keptCols = new Set(kept.map((e) => e.x));
  const skipY =
    allCCHorizConfined &&
    !anyFire &&
    !anyWater &&
    !anyMetro &&
    !anySignal &&
    keptRows.size <= 1 &&
    kept.every((e) => e.type === 'crate' || e.dir === 'E' || e.dir === 'W');
  const skipX =
    allCCVertConfined &&
    !anyFire &&
    !anyWater &&
    !anyMetro &&
    !anySignal &&
    keptCols.size <= 1 &&
    kept.every((e) => e.type === 'crate' || e.dir === 'N' || e.dir === 'S');

  const relevantRow = new Array(height).fill(false);
  const relevantCol = new Array(width).fill(false);
  for (const e of kept) {
    relevantRow[e.y] = true;
    relevantCol[e.x] = true;
  }
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const t = tiles[y][x].type;
      if (t !== 'wall') {
        relevantRow[y] = true;
        relevantCol[x] = true;
      }
    }
  }
  let minRelY = height;
  let maxRelY = -1;
  let minRelX = width;
  let maxRelX = -1;
  for (let y = 0; y < height; y++) {
    if (relevantRow[y]) {
      if (y < minRelY) minRelY = y;
      if (y > maxRelY) maxRelY = y;
    }
  }
  for (let x = 0; x < width; x++) {
    if (relevantCol[x]) {
      if (x < minRelX) minRelX = x;
      if (x > maxRelX) maxRelX = x;
    }
  }
  if (maxRelX < minRelX) {
    minRelX = 0;
    maxRelX = width - 1;
  }
  if (maxRelY < minRelY) {
    minRelY = 0;
    maxRelY = height - 1;
  }

  return {
    reduced: kept.length === entities.length ? startState : { ...startState, entities: kept },
    minRelX,
    maxRelX,
    minRelY,
    maxRelY,
    skipX,
    skipY,
    anyMetro,
    anyGlide,
    allCCHorizConfined,
    allCCVertConfined,
    rowHasGlide,
    colHasGlide,
    colLocked,
    rowLocked,
    metros,
    switches,
    dynTiles,
  };
}

function buildGuidedDistMap(st) {
  const { width, height, tiles } = st;
  const dist3 = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => ({ N: 999, S: 999, E: 999, W: 999 }))
  );
  const ARR = { arrow_N: 'N', arrow_S: 'S', arrow_E: 'E', arrow_W: 'W' };
  const dirNames = ['N', 'S', 'E', 'W'];
  const dIdx = { N: 0, S: 1, E: 2, W: 3 };
  const keyOf = (x, y, d) => (y * width + x) * 4 + dIdx[d];
  const rev = new Map();
  const addRev = (nx, ny, nd, px, py, pd, cost) => {
    const nk = keyOf(nx, ny, nd);
    let arr = rev.get(nk);
    if (!arr) {
      arr = [];
      rev.set(nk, arr);
    }
    arr.push([px, py, pd, cost]);
  };

  const colFoldable = Array.from(
    { length: width },
    (_, x) => !tiles.some((row) => row[x].pile || row[x].girder === 'x')
  );
  const rowFoldable = Array.from(
    { length: height },
    (_, y) => !tiles[y].some((cell) => cell.pile || cell.girder === 'y')
  );
  const metros = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (tiles[y][x].type === 'metro') metros.push([x, y]);
    }
  }

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (tiles[y][x].type === 'wall') continue;
      for (const d of dirNames) {
        const { dx, dy } = DIRS[d];
        const isHoriz = dx !== 0;
        for (const jump of [1, 2, 3]) {
          const nx = x + dx * jump;
          const ny = y + dy * jump;
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;
          if (tiles[ny][nx].type === 'wall') continue;
          let canSkip = true;
          for (let k = 1; k < jump; k++) {
            const sx = x + dx * k;
            const sy = y + dy * k;
            if (isHoriz ? !colFoldable[sx] : !rowFoldable[sy]) {
              canSkip = false;
              break;
            }
          }
          if (!canSkip) continue;
          let tx = nx;
          let ty = ny;
          // Follow glide glide line so walkways shorten guided distance accurately
          if (tiles[ty][tx].type === 'glide') {
            for (let g = 0; g < Math.max(width, height); g++) {
              const gx = tx + dx;
              const gy = ty + dy;
              if (gx < 0 || gx >= width || gy < 0 || gy >= height || tiles[gy][gx].type === 'wall') break;
              tx = gx;
              ty = gy;
              if (tiles[ty][tx].type !== 'glide') break;
            }
          }
          const nd = ARR[tiles[ty][tx].type] || d;
          addRev(tx, ty, nd, x, y, d, jump === 1 ? 1 : 2);
          if (tiles[ty][tx].type === 'metro' && metros.length >= 2) {
            for (const [mx, my] of metros) {
              if (mx !== tx || my !== ty) addRev(mx, my, nd, x, y, d, jump === 1 ? 1 : 2);
            }
          }
        }
        // Bounce off wall or board edge
        const ax = x + dx;
        const ay = y + dy;
        if (ax < 0 || ax >= width || ay < 0 || ay >= height || tiles[ay][ax].type === 'wall') {
          const od = OPPOSITE_DIR[d];
          const bx = x + DIRS[od].dx;
          const by = y + DIRS[od].dy;
          if (bx >= 0 && bx < width && by >= 0 && by < height && tiles[by][bx].type !== 'wall') {
            const nd = ARR[tiles[by][bx].type] || od;
            addRev(bx, by, nd, x, y, d, 1);
          }
        }
      }
    }
  }

  const maxCost = 320;
  const bkts = Array.from({ length: maxCost }, () => []);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (tiles[y][x].type === 'goal') {
        for (const d of dirNames) {
          dist3[y][x][d] = 0;
          bkts[0].push([x, y, d]);
        }
      }
    }
  }
  for (let cost = 0; cost < maxCost; cost++) {
    for (const [x, y, d] of bkts[cost]) {
      if (cost > dist3[y][x][d]) continue;
      for (const [px, py, pd, stepC] of rev.get(keyOf(x, y, d)) || []) {
        const nc = cost + stepC;
        if (nc < dist3[py][px][pd] && nc < maxCost) {
          dist3[py][px][pd] = nc;
          bkts[nc].push([px, py, pd]);
        }
      }
    }
  }
  return dist3;
}

function makeCachedPleatDist(baseState) {
  const { width, height, tiles } = baseState;
  const ARR = { arrow_N: 'N', arrow_S: 'S', arrow_E: 'E', arrow_W: 'W' };
  const dirNames = ['N', 'S', 'E', 'W'];
  const dIdx = { N: 0, S: 1, E: 2, W: 3 };
  const metros = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (tiles[y][x].type === 'metro') metros.push([x, y]);
    }
  }
  const cache = new Map();

  const getDist = (pleats) => {
    const pKey =
      pleats.length === 0
        ? ''
        : pleats
            .map((p) => `${p.axis}${p.start}-${p.end}`)
            .sort()
            .join(',');
    let cached = cache.get(pKey);
    if (cached) return cached;

    const actX = [];
    const actY = [];
    const inX = new Uint8Array(width);
    const inY = new Uint8Array(height);
    for (let x = 0; x < width; x++) {
      let folded = false;
      for (const p of pleats) {
        if (p.axis === 'x' && x >= p.start && x < p.end) {
          folded = true;
          break;
        }
      }
      if (!folded) {
        actX.push(x);
        inX[x] = 1;
      }
    }
    for (let y = 0; y < height; y++) {
      let folded = false;
      for (const p of pleats) {
        if (p.axis === 'y' && y >= p.start && y < p.end) {
          folded = true;
          break;
        }
      }
      if (!folded) {
        actY.push(y);
        inY[y] = 1;
      }
    }

    const n = width * height * 4;
    const dist = new Int16Array(n).fill(999);
    const rev = new Array(n);
    const addRev = (nk, pk, cost) => {
      if (!rev[nk]) rev[nk] = [];
      rev[nk].push(pk, cost);
    };
    const keyOf = (x, y, d) => (y * width + x) * 4 + dIdx[d];
    const activeMetros = metros.filter(([mx, my]) => inX[mx] && inY[my]);

    const nextX = new Int8Array(width * 2).fill(-1);
    for (let i = 0; i < actX.length; i++) {
      if (i + 1 < actX.length) nextX[actX[i] * 2] = actX[i + 1];
      if (i > 0) nextX[actX[i] * 2 + 1] = actX[i - 1];
    }
    const nextY = new Int8Array(height * 2).fill(-1);
    for (let i = 0; i < actY.length; i++) {
      if (i + 1 < actY.length) nextY[actY[i] * 2] = actY[i + 1];
      if (i > 0) nextY[actY[i] * 2 + 1] = actY[i - 1];
    }

    for (const y of actY) {
      for (const x of actX) {
        if (tiles[y][x].type === 'wall') continue;
        for (const d of dirNames) {
          const pk = keyOf(x, y, d);
          const { dx, dy } = DIRS[d];
          const nx = dx === 1 ? nextX[x * 2] : dx === -1 ? nextX[x * 2 + 1] : x;
          const ny = dy === 1 ? nextY[y * 2] : dy === -1 ? nextY[y * 2 + 1] : y;
          if (nx !== -1 && ny !== -1 && tiles[ny][nx].type !== 'wall') {
            let tx = nx;
            let ty = ny;
            if (tiles[ty][tx].type === 'glide') {
              for (let g = 0; g < Math.max(width, height); g++) {
                const gx = dx === 1 ? nextX[tx * 2] : dx === -1 ? nextX[tx * 2 + 1] : tx;
                const gy = dy === 1 ? nextY[ty * 2] : dy === -1 ? nextY[ty * 2 + 1] : ty;
                if (gx === -1 || gy === -1 || tiles[gy][gx].type === 'wall') break;
                tx = gx;
                ty = gy;
                if (tiles[ty][tx].type !== 'glide') break;
              }
            }
            const ttype = tiles[ty][tx].type;
            const nd = ARR[ttype] || d;
            const stepCost =
              ttype === 'pit' || ttype === 'water' || ttype === 'fire'
                ? 3
                : ttype === 'timber' || ttype === 'gate'
                  ? 2
                  : 1;
            addRev(keyOf(tx, ty, nd), pk, stepCost);
            if (ttype === 'metro' && activeMetros.length >= 2) {
              for (const [mx, my] of activeMetros) {
                if (mx !== tx || my !== ty) addRev(keyOf(mx, my, nd), pk, 1);
              }
            }
          } else {
            const od = OPPOSITE_DIR[d];
            const bx = DIRS[od].dx === 1 ? nextX[x * 2] : DIRS[od].dx === -1 ? nextX[x * 2 + 1] : x;
            const by = DIRS[od].dy === 1 ? nextY[y * 2] : DIRS[od].dy === -1 ? nextY[y * 2 + 1] : y;
            if (bx !== -1 && by !== -1 && tiles[by][bx].type !== 'wall') {
              const nd = ARR[tiles[by][bx].type] || od;
              addRev(keyOf(bx, by, nd), pk, 1);
            }
          }
        }
      }
    }

    const maxCost = 260;
    const bkts = Array.from({ length: maxCost }, () => []);
    for (const y of actY) {
      for (const x of actX) {
        if (tiles[y][x].type === 'goal') {
          for (const d of dirNames) {
            const k = keyOf(x, y, d);
            dist[k] = 0;
            bkts[0].push(k);
          }
        }
      }
    }
    for (let c = 0; c < maxCost; c++) {
      const q = bkts[c];
      for (let i = 0; i < q.length; i++) {
        const k = q[i];
        if (c > dist[k]) continue;
        const r = rev[k];
        if (!r) continue;
        for (let j = 0; j < r.length; j += 2) {
          const pk = r[j];
          const nc = c + r[j + 1];
          if (nc < dist[pk] && nc < maxCost) {
            dist[pk] = nc;
            bkts[nc].push(pk);
          }
        }
      }
    }

    if (cache.size > 480) cache.clear();
    cache.set(pKey, dist);
    return dist;
  };

  return getDist;
}

function reconstructLinkedTrace(node, lastOp) {
  const out = [lastOp];
  let cur = node;
  while (cur && cur.op) {
    out.push(cur.op);
    cur = cur.parent;
  }
  out.reverse();
  return out;
}

function runStratifiedBeam(
  searchStart,
  info,
  axes,
  goals,
  { effMaxActions, effMaxSteps, effMaxStitches, recordTrace, beamWidth = 200, deadlineCap = Infinity }
) {
  const baseSteps = searchStart.steps || 0;
  const baseStitches = searchStart.stitches || 0;
  const baseSnips = searchStart.snips || 0;
  const hasPerf = typeof performance !== 'undefined';
  const getDist = makeCachedPleatDist(searchStart);
  const baseDist = getDist([]);
  const dIdx = { N: 0, S: 1, E: 2, W: 3 };

  const scoreState = (st, stc) => {
    const dist = getDist(st.pleats);
    let sum = 0;
    for (const e of st.entities) {
      if (e.type !== 'commuter') continue;
      const idx = (e.y * st.width + e.x) * 4 + dIdx[e.dir];
      let d = dist[idx];
      if (d >= 999) {
        const bd = baseDist[idx];
        if (bd < 999) {
          d = bd + 1;
        } else {
          let best = 300;
          for (const [gx, gy] of goals) {
            const md = Math.abs(e.x - gx) + Math.abs(e.y - gy) + 2;
            if (md < best) best = md;
          }
          d = best;
        }
      }
      sum += d;
    }
    let frozen = 0;
    if (st.pleats.length > 0) {
      for (const e of st.entities) {
        if ((e.type === 'van' || e.type === 'sweeper') && !isCellActive(st, e.x, e.y)) frozen++;
      }
    }
    // Strictly bounded (< 0.85) tie-breaker so freezing hazards NEVER overrides real progress!
    const freezeTie = Math.min(0.8, frozen * 0.08);
    const doorBonus = st.goalLocked && st.doorsOpen ? -4 : 0;
    return sum + doorBonus - freezeTie + stc * 0.04;
  };

  const visited = new Set([hashState(searchStart, info.dynTiles)]);
  let layer = [
    {
      state: searchStart,
      firstAction: null,
      extraSteps: 0,
      stc: 0,
      lastKind: 'none',
      lastKey: -1,
      parent: null,
      op: null,
      score: scoreState(searchStart, 0),
    },
  ];
  let totalExp = 0;
  const exploitCap = Math.floor(beamWidth * 0.55);
  const perPosCap = 4;

  for (let g = 0; g < effMaxActions && layer.length > 0; g++) {
    if (deadlineCap !== Infinity && hasPerf && performance.now() >= deadlineCap) break;
    const nextCandidates = [];

    for (let i = 0; i < layer.length; i++) {
      if (deadlineCap !== Infinity && hasPerf && (i & 15) === 0 && performance.now() >= deadlineCap) {
        return { solvable: false, explored: totalExp };
      }
      const cur = layer[i];
      totalExp++;
      const st = cur.state;

      // 1. STEP
      if (cur.extraSteps < effMaxSteps) {
        const stepped = applyStep(st);
        if (stepped.status === 'won') {
          return {
            solvable: true,
            exhausted: false,
            approximate: true,
            nextAction: cur.firstAction || { type: 'step' },
            minActionsRemaining: g + 1,
            minStepsRemaining: (stepped.steps || 0) - baseSteps,
            stitchesUsed: (stepped.stitches || 0) - baseStitches,
            snipsUsed: (stepped.snips || 0) - baseSnips,
            trace: recordTrace ? reconstructLinkedTrace(cur, 'STEP') : null,
            explored: totalExp,
          };
        }
        if (stepped.status !== 'lost') {
          const h = hashState(stepped, info.dynTiles);
          if (!visited.has(h)) {
            visited.add(h);
            nextCandidates.push({
              state: stepped,
              firstAction: cur.firstAction || { type: 'step' },
              extraSteps: cur.extraSteps + 1,
              stc: cur.stc,
              lastKind: 'step',
              lastKey: -1,
              parent: recordTrace ? cur : null,
              op: recordTrace ? 'STEP' : null,
              score: scoreState(stepped, cur.stc),
            });
          }
        }
      }

      // 2. SNIP
      for (const p of st.pleats) {
        const sKey = (p.axis === 'x' ? 0 : 1000) + p.start * 32 + p.end;
        if (cur.lastKind === 'stitch' && sKey === cur.lastKey) continue;
        if (cur.lastKind === 'snip' && sKey <= cur.lastKey) continue;
        const res = applySnip(st, p.id);
        if (!res.ok) continue;
        const firstAct = cur.firstAction || {
          type: 'snip',
          pleatId: p.id,
          axis: p.axis,
          start: p.start,
          end: p.end,
        };
        const opStr = recordTrace ? `SNIP(${p.axis}:${p.start}-${p.end})` : null;
        if (res.state.status === 'won') {
          return {
            solvable: true,
            exhausted: false,
            approximate: true,
            nextAction: firstAct,
            minActionsRemaining: g + 1,
            minStepsRemaining: (res.state.steps || 0) - baseSteps,
            stitchesUsed: (res.state.stitches || 0) - baseStitches,
            snipsUsed: (res.state.snips || 0) - baseSnips,
            trace: recordTrace ? reconstructLinkedTrace(cur, opStr) : null,
            explored: totalExp,
          };
        }
        const h = hashState(res.state, info.dynTiles);
        if (!visited.has(h)) {
          visited.add(h);
          const extinguished = Boolean(res.state.lastEvents?.some((ev) => ev.type === 'extinguish'));
          nextCandidates.push({
            state: res.state,
            firstAction: firstAct,
            extraSteps: cur.extraSteps,
            stc: cur.stc,
            lastKind: extinguished ? 'none' : 'snip',
            lastKey: extinguished ? -1 : sKey,
            parent: recordTrace ? cur : null,
            op: opStr,
            score: scoreState(res.state, cur.stc),
          });
        }
      }

      // 3. STITCH
      if (st.pleats.length < st.spools && cur.stc < effMaxStitches) {
        for (const axis of axes) {
          const size = axis === 'x' ? st.width : st.height;
          const lo = axis === 'x' ? Math.max(0, info.minRelX) : Math.max(0, info.minRelY);
          const hi = axis === 'x' ? Math.min(size, info.maxRelX + 1) : Math.min(size, info.maxRelY + 1);
          for (let a = lo; a < hi; a++) {
            for (let b = a + 1; b <= Math.min(hi, a + MAX_PLEAT_WIDTH); b++) {
              const sKey = (axis === 'x' ? 0 : 1000) + a * 32 + b;
              if (cur.lastKind === 'stitch' && sKey <= cur.lastKey) continue;
              if (cur.lastKind === 'snip' && sKey === cur.lastKey) continue;
              if (!validatePleat(st, axis, a, b).ok) continue;
              const res = applyStitch(st, axis, a, b);
              if (!res.ok) continue;
              const firstAct = cur.firstAction || { type: 'stitch', axis, start: a, end: b };
              const opStr = recordTrace ? `STITCH(${axis}:${a}-${b})` : null;
              if (res.state.status === 'won') {
                return {
                  solvable: true,
                  exhausted: false,
                  approximate: true,
                  nextAction: firstAct,
                  minActionsRemaining: g + 1,
                  minStepsRemaining: (res.state.steps || 0) - baseSteps,
                  stitchesUsed: (res.state.stitches || 0) - baseStitches,
                  snipsUsed: (res.state.snips || 0) - baseSnips,
                  trace: recordTrace ? reconstructLinkedTrace(cur, opStr) : null,
                  explored: totalExp,
                };
              }
              const h = hashState(res.state, info.dynTiles);
              if (!visited.has(h)) {
                visited.add(h);
                const extinguished = Boolean(res.state.lastEvents?.some((ev) => ev.type === 'extinguish'));
                nextCandidates.push({
                  state: res.state,
                  firstAction: firstAct,
                  extraSteps: cur.extraSteps,
                  stc: cur.stc + 1,
                  lastKind: extinguished ? 'none' : 'stitch',
                  lastKey: extinguished ? -1 : sKey,
                  parent: recordTrace ? cur : null,
                  op: opStr,
                  score: scoreState(res.state, cur.stc + 1),
                });
              }
            }
          }
        }
      }
    }

    if (nextCandidates.length <= beamWidth) {
      layer = nextCandidates;
      continue;
    }

    // Stratified selection: 55% global exploitation + 45% round-robin across pleat configurations
    const groups = new Map();
    for (const c of nextCandidates) {
      const pk =
        c.state.pleats.length === 0
          ? ''
          : c.state.pleats
              .map((p) => `${p.axis}${p.start}-${p.end}`)
              .sort()
              .join(',');
      c._pk = pk;
      let grp = groups.get(pk);
      if (!grp) {
        grp = [];
        groups.set(pk, grp);
      }
      grp.push(c);
    }
    const groupList = [];
    for (const grp of groups.values()) {
      grp.sort((a, b) => a.score - b.score);
      groupList.push(grp);
    }
    groupList.sort((a, b) => a[0].score - b[0].score);

    const nextLayer = [];
    const picked = new Set();
    const posCounts = new Map();
    const tryAdd = (c) => {
      if (picked.has(c)) return false;
      let trKey = '';
      for (const e of c.state.entities) {
        if (e.type === 'commuter') trKey += `${e.x},${e.y},${e.dir};`;
      }
      const k = `${c._pk}|${trKey}`;
      const cnt = posCounts.get(k) || 0;
      if (cnt >= perPosCap) return false;
      posCounts.set(k, cnt + 1);
      picked.add(c);
      nextLayer.push(c);
      return true;
    };

    nextCandidates.sort((a, b) => a.score - b.score);
    for (const c of nextCandidates) {
      if (nextLayer.length >= exploitCap) break;
      tryAdd(c);
    }
    let round = 0;
    let added = true;
    while (nextLayer.length < beamWidth && added) {
      added = false;
      for (const grp of groupList) {
        if (nextLayer.length >= beamWidth) break;
        if (round < grp.length && tryAdd(grp[round])) added = true;
      }
      round++;
    }
    if (nextLayer.length < beamWidth) {
      for (const c of nextCandidates) {
        if (nextLayer.length >= beamWidth) break;
        if (!picked.has(c)) {
          picked.add(c);
          nextLayer.push(c);
        }
      }
    }
    layer = nextLayer;
  }

  return { solvable: false, explored: totalExp };
}

function replayTracePrefix(startState, trace, count) {
  let st = startState;
  for (let i = 0; i < count; i++) {
    const tok = trace[i];
    if (tok === 'STEP') {
      st = applyStep(st);
    } else {
      const m = /^(STITCH|SNIP)\((x|y):(\d+)-(\d+)\)$/.exec(tok);
      if (!m) return null;
      if (m[1] === 'STITCH') {
        const res = applyStitch(st, m[2], Number(m[3]), Number(m[4]));
        if (!res.ok) return null;
        st = res.state;
      } else {
        const p = st.pleats.find((pl) => pl.axis === m[2] && pl.start === Number(m[3]) && pl.end === Number(m[4]));
        if (!p) return null;
        const res = applySnip(st, p.id);
        if (!res.ok) return null;
        st = res.state;
      }
    }
    if (st.status !== 'playing') return null;
  }
  return st;
}

function actionObjFromToken(startState, tok) {
  if (tok === 'STEP') return { type: 'step' };
  const m = /^(STITCH|SNIP)\((x|y):(\d+)-(\d+)\)$/.exec(tok || '');
  if (!m) return { type: 'step' };
  if (m[1] === 'STITCH') return { type: 'stitch', axis: m[2], start: Number(m[3]), end: Number(m[4]) };
  const p = startState.pleats.find((pl) => pl.axis === m[2] && pl.start === Number(m[3]) && pl.end === Number(m[4]));
  return { type: 'snip', pleatId: p?.id ?? null, axis: m[2], start: Number(m[3]), end: Number(m[4]) };
}

function findShortestSubpath(startSt, targetHash, info, axes, maxActions, maxVisited, deadlineCap) {
  if (maxActions < 1) return null;
  const hasPerf = typeof performance !== 'undefined';
  const dynTiles = info.dynTiles;
  const h0 = hashState(startSt, dynTiles);
  if (h0 === targetHash) return [];

  const visited = new Set([h0]);
  const queue = [{ state: startSt, g: 0, lastKind: 'none', lastKey: -1, parent: null, op: null }];
  let qHead = 0;
  let explored = 0;

  while (qHead < queue.length && explored < maxVisited) {
    if (deadlineCap !== Infinity && hasPerf && (explored & 63) === 0 && performance.now() >= deadlineCap) {
      break;
    }
    const cur = queue[qHead++];
    explored++;
    if (cur.g >= maxActions) continue;
    const ng = cur.g + 1;
    const st = cur.state;

    // 1. STEP
    const stepped = applyStep(st);
    if (stepped.status !== 'lost') {
      const h = hashState(stepped, dynTiles);
      if (h === targetHash) return reconstructLinkedTrace(cur, 'STEP');
      if (ng < maxActions && stepped.status === 'playing' && !visited.has(h)) {
        visited.add(h);
        queue.push({ state: stepped, g: ng, lastKind: 'step', lastKey: -1, parent: cur, op: 'STEP' });
      }
    }

    // 2. SNIP
    for (const p of st.pleats) {
      const sKey = (p.axis === 'x' ? 0 : 1000) + p.start * 32 + p.end;
      if (cur.lastKind === 'stitch' && sKey === cur.lastKey) continue;
      if (cur.lastKind === 'snip' && sKey <= cur.lastKey) continue;
      const res = applySnip(st, p.id);
      if (!res.ok) continue;
      const op = `SNIP(${p.axis}:${p.start}-${p.end})`;
      const h = hashState(res.state, dynTiles);
      if (h === targetHash) return reconstructLinkedTrace(cur, op);
      if (ng < maxActions && res.state.status === 'playing' && !visited.has(h)) {
        visited.add(h);
        const ext = Boolean(res.state.lastEvents?.some((ev) => ev.type === 'extinguish'));
        queue.push({ state: res.state, g: ng, lastKind: ext ? 'none' : 'snip', lastKey: ext ? -1 : sKey, parent: cur, op });
      }
    }

    // 3. STITCH
    if (st.pleats.length < st.spools) {
      for (const axis of axes) {
        const size = axis === 'x' ? st.width : st.height;
        const lo = axis === 'x' ? Math.max(0, info.minRelX) : Math.max(0, info.minRelY);
        const hi = axis === 'x' ? Math.min(size, info.maxRelX + 1) : Math.min(size, info.maxRelY + 1);
        for (let a = lo; a < hi; a++) {
          for (let b = a + 1; b <= Math.min(hi, a + MAX_PLEAT_WIDTH); b++) {
            const sKey = (axis === 'x' ? 0 : 1000) + a * 32 + b;
            if (cur.lastKind === 'stitch' && sKey <= cur.lastKey) continue;
            if (cur.lastKind === 'snip' && sKey === cur.lastKey) continue;
            if (!validatePleat(st, axis, a, b).ok) continue;
            const res = applyStitch(st, axis, a, b);
            if (!res.ok) continue;
            const op = `STITCH(${axis}:${a}-${b})`;
            const h = hashState(res.state, dynTiles);
            if (h === targetHash) return reconstructLinkedTrace(cur, op);
            if (ng < maxActions && res.state.status === 'playing' && !visited.has(h)) {
              visited.add(h);
              const ext = Boolean(res.state.lastEvents?.some((ev) => ev.type === 'extinguish'));
              queue.push({ state: res.state, g: ng, lastKind: ext ? 'none' : 'stitch', lastKey: ext ? -1 : sKey, parent: cur, op });
            }
          }
        }
      }
    }
  }
  return null;
}

function replayTraceStates(startState, trace) {
  const states = [startState];
  let st = startState;
  for (let i = 0; i < trace.length; i++) {
    const tok = trace[i];
    if (tok === 'STEP') {
      st = applyStep(st);
    } else {
      const m = /^(STITCH|SNIP)\((x|y):(\d+)-(\d+)\)$/.exec(tok);
      if (!m) return null;
      if (m[1] === 'STITCH') {
        const res = applyStitch(st, m[2], Number(m[3]), Number(m[4]));
        if (!res.ok) return null;
        st = res.state;
      } else {
        const p = st.pleats.find((pl) => pl.axis === m[2] && pl.start === Number(m[3]) && pl.end === Number(m[4]));
        if (!p) return null;
        const res = applySnip(st, p.id);
        if (!res.ok) return null;
        st = res.state;
      }
    }
    states.push(st);
    if (st.status !== 'playing' && i < trace.length - 1) return null;
  }
  return states;
}

function polishTraceSuffix(startState, sol, info, axes, deadlineCap) {
  if (!sol || !sol.solvable || !Array.isArray(sol.trace) || sol.trace.length < 4) return sol;
  const hasPerf = typeof performance !== 'undefined';
  let bestTrace = sol.trace;
  let improved = false;

  // Step A: O(N) lossless cycle elimination (cuts any repeated state loops immediately!)
  const removeCycles = (tr) => {
    const states = replayTraceStates(startState, tr);
    if (!states) return tr;
    const firstSeen = new Map();
    for (let i = 0; i < states.length; i++) {
      const h = hashState(states[i], info.dynTiles);
      if (firstSeen.has(h)) {
        const prev = firstSeen.get(h);
        return [...tr.slice(0, prev), ...tr.slice(i)];
      }
      firstSeen.set(h, i);
    }
    return tr;
  };
  for (let pass = 0; pass < 6; pass++) {
    const pruned = removeCycles(bestTrace);
    if (pruned.length < bestTrace.length) {
      bestTrace = pruned;
      improved = true;
    } else {
      break;
    }
  }

  // Step B: Sliding-window exact BFS subpath shortening across the full trace!
  for (let round = 0; round < 6; round++) {
    if (deadlineCap !== Infinity && hasPerf && performance.now() >= deadlineCap - 60) break;
    const states = replayTraceStates(startState, bestTrace);
    if (!states || states.length < 7) break;
    let roundImproved = false;
    const winLen = round % 2 === 0 ? 10 : 14;
    const stride = round % 2 === 0 ? 4 : 6;
    for (let i = 0; i + 5 < bestTrace.length; i += stride) {
      if (deadlineCap !== Infinity && hasPerf && performance.now() >= deadlineCap - 60) break;
      const j = Math.min(bestTrace.length - 1, i + winLen);
      if (j - i < 5) break;
      if (states[i].status !== 'playing' || states[j].status !== 'playing') continue;
      const targetH = hashState(states[j], info.dynTiles);
      const wDeadline =
        deadlineCap !== Infinity && hasPerf ? Math.min(deadlineCap - 40, performance.now() + 35) : Infinity;
      const shorter = findShortestSubpath(states[i], targetH, info, axes, j - i - 1, 2400, wDeadline);
      if (shorter && shorter.length < j - i) {
        bestTrace = [...bestTrace.slice(0, i), ...shorter, ...bestTrace.slice(j)];
        improved = true;
        roundImproved = true;
        break;
      }
    }
    if (!roundImproved) break;
  }

  // Step C: Exact A* Suffix Polishing (optimizes the final 12–22 actions to win!)
  for (const back of [12, 18, 22]) {
    if (deadlineCap !== Infinity && hasPerf && performance.now() >= deadlineCap - 20) break;
    const cut = Math.max(0, bestTrace.length - back);
    const oldSuffix = bestTrace.length - cut;
    if (oldSuffix <= 2) continue;
    const subSt = replayTracePrefix(startState, bestTrace, cut);
    if (!subSt) continue;
    const remMs = deadlineCap !== Infinity && hasPerf ? Math.min(130, Math.floor(deadlineCap - performance.now())) : 130;
    if (remMs < 25) break;
    const subRes = findProgressiveHint(subSt, {
      maxVisited: 5500,
      maxExtraActions: oldSuffix - 1,
      maxTimeMs: remMs,
      recordTrace: true,
      allowApproxFallback: false,
    });
    if (subRes.solvable && Array.isArray(subRes.trace) && subRes.trace.length < oldSuffix) {
      bestTrace = [...bestTrace.slice(0, cut), ...subRes.trace];
      improved = true;
    }
  }

  if (!improved) return sol;
  let steps = 0;
  let stitches = 0;
  let snips = 0;
  for (const tok of bestTrace) {
    if (tok === 'STEP') steps++;
    else if (tok.startsWith('STITCH')) stitches++;
    else if (tok.startsWith('SNIP')) snips++;
  }
  return {
    ...sol,
    nextAction: actionObjFromToken(startState, bestTrace[0]),
    minActionsRemaining: bestTrace.length,
    minStepsRemaining: steps,
    stitchesUsed: stitches,
    snipsUsed: snips,
    trace: bestTrace,
  };
}

function trySingleStitchWalk(searchStart, info, axes, effMaxSteps, recordTrace, deadlineCap) {
  const baseSteps = searchStart.steps || 0;
  const baseStitches = searchStart.stitches || 0;
  const baseSnips = searchStart.snips || 0;
  let best = null;

  const runWalk = (st, firstAction, prefixTrace, baseG) => {
    let cur = st;
    const seen = new Set([hashState(cur)]);
    const limit = best ? Math.min(effMaxSteps, best.minActionsRemaining - baseG - 1) : effMaxSteps;
    for (let s = 1; s <= limit; s++) {
      cur = applyStep(cur);
      if (cur.status === 'won') {
        const g = baseG + s;
        if (!best || g < best.minActionsRemaining) {
          best = {
            solvable: true,
            exhausted: false,
            approximate: true,
            nextAction: firstAction || { type: 'step' },
            minActionsRemaining: g,
            minStepsRemaining: (cur.steps || 0) - baseSteps,
            stitchesUsed: (cur.stitches || 0) - baseStitches,
            snipsUsed: (cur.snips || 0) - baseSnips,
            trace: recordTrace ? [...prefixTrace, ...Array(s).fill('STEP')] : null,
            explored: s,
          };
        }
        return;
      }
      if (cur.status === 'lost') return;
      const h = hashState(cur);
      if (seen.has(h)) return;
      seen.add(h);
    }
  };

  runWalk(searchStart, null, [], 0);
  let walk = searchStart;
  const walkSeen = new Set([hashState(walk)]);
  const maxPre = Math.min(effMaxSteps, 28);
  for (let pre = 0; pre <= maxPre; pre++) {
    if (deadlineCap !== Infinity && typeof performance !== 'undefined' && performance.now() >= deadlineCap) {
      break;
    }
    if (walk.pleats.length < walk.spools) {
      for (const axis of axes) {
        const size = axis === 'x' ? walk.width : walk.height;
        const lo = axis === 'x' ? Math.max(0, info.minRelX) : Math.max(0, info.minRelY);
        const hi = axis === 'x' ? Math.min(size, info.maxRelX + 1) : Math.min(size, info.maxRelY + 1);
        for (let a = lo; a < hi; a++) {
          for (let b = a + 1; b <= Math.min(hi, a + MAX_PLEAT_WIDTH); b++) {
            if (!validatePleat(walk, axis, a, b).ok) continue;
            const res = applyStitch(walk, axis, a, b);
            if (!res.ok) continue;
            const firstAct = pre === 0 ? { type: 'stitch', axis, start: a, end: b } : { type: 'step' };
            const tr = recordTrace
              ? [...Array(pre).fill('STEP'), `STITCH(${axis}:${a}-${b})`]
              : null;
            runWalk(res.state, firstAct, tr, pre + 1);
          }
        }
      }
    }
    walk = applyStep(walk);
    if (walk.status !== 'playing') break;
    const h = hashState(walk);
    if (walkSeen.has(h)) break;
    walkSeen.add(h);
  }
  return best;
}

/**
 * Exact Admissible A* Solver — mathematically guaranteed to find the global optimal solution!
 * Default mode = 'min_actions': minimizes total player actions (Stitch = 1, Snip = 1, Step = 1).
 * Includes 100% lossless causal entity pruning, canonical multi-stitch ordering, and optional
 * Phase-2 Weighted A* fallback (`allowApproxFallback`) for extreme combinatorial Studio boards.
 */
export function findProgressiveHint(
  startState,
  {
    maxVisited = 85000,
    maxExtraSteps = 0,
    maxExtraStitches = 0,
    maxExtraActions = 0,
    maxTimeMs = 0,
    allowApproxFallback = false,
    mode = 'min_actions',
    recordTrace = false,
  } = {}
) {
  if (!startState || startState.status !== 'playing') {
    return {
      solvable: false,
      exhausted: false,
      approximate: false,
      nextAction: null,
      minActionsRemaining: null,
      minStepsRemaining: null,
      stitchesUsed: null,
      snipsUsed: null,
    };
  }

  // Dynamically scale search depth limits to board area so large 10x8 serpentine paths (60–90+ steps) work seamlessly!
  const boardArea = startState.width * startState.height;
  const effMaxSteps = maxExtraSteps > 0 ? maxExtraSteps : Math.max(24, boardArea + 16);
  const effMaxStitches = maxExtraStitches > 0 ? maxExtraStitches : Math.max(9, Math.min(14, (startState.spools || 1) * 4 + 5));
  const effMaxActions = maxExtraActions > 0 ? maxExtraActions : Math.max(32, boardArea + 24);

  const baseSteps = startState.steps || 0;
  const baseStitches = startState.stitches || 0;
  const baseSnips = startState.snips || 0;
  const hasPerf = typeof performance !== 'undefined';
  const startNow = hasPerf ? performance.now() : 0;
  const totalDeadline = maxTimeMs > 0 && hasPerf ? startNow + maxTimeMs : Infinity;
  let timedOut = false;
  const checkBudget = (exp, limitVisited = maxVisited, limitDeadline = totalDeadline) => {
    if (exp >= limitVisited) return false;
    if (limitDeadline !== Infinity && (exp & 63) === 0 && performance.now() >= limitDeadline) {
      timedOut = true;
      return false;
    }
    return true;
  };

  // Default: Exact Admissible A* minimizing Total Actions (Stitch=1, Snip=1, Step=1)!
  if (mode === 'min_actions') {
    const info = analyzeSearchSpace(startState);
    const searchStart = info.reduced;
    const goals = [];
    for (let y = 0; y < searchStart.height; y++) {
      for (let x = 0; x < searchStart.width; x++) {
        if (searchStart.tiles[y][x].type === 'goal') goals.push([x, y]);
      }
    }

    // Strictly admissible lower bound (w = 1) supporting Metro (M), Walkway (=), Piles/Struts,
    // Spool-capacity reuse cost, 2-commuter distinct-goal matching, hidden commuters/goals, and
    // locked-goal unpressed switches in O(W + H) per state with zero overestimation:
    // - Assigning 0 cost to any column/row containing a Walkway (=) for commuters guarantees multi-cell
    //   walkway glides/U-turns reduce projected weight by <= 1 per STEP.
    // - Locked cols/rows (pile or axis girder) can NEVER be stitched, so S >= L strictly holds.
    // - Spool capacity theorem: reusing a spool requires SNIP (+1) + STITCH (+1) = 2 actions for <= 2
    //   skipped cells, so direct paths strictly satisfy A >= s0 + max(ceil(rem/2), rem - freeSpools).
    let guidedDistMap = null;
    const colIdxBuf = new Int8Array(searchStart.width);
    const rowIdxBuf = new Int8Array(searchStart.height);
    const colLockPref = new Int16Array(searchStart.width + 1);
    const colFoldPref = new Int16Array(searchStart.width + 1);
    const rowLockPref = new Int16Array(searchStart.height + 1);
    const rowFoldPref = new Int16Array(searchStart.height + 1);
    const colRawLockPref = new Int16Array(searchStart.width + 1);
    const colRawFoldPref = new Int16Array(searchStart.width + 1);
    const rowRawLockPref = new Int16Array(searchStart.height + 1);
    const rowRawFoldPref = new Int16Array(searchStart.height + 1);

    const directActions = (L, F, freeSpools, minSteps) => {
      const s0 = L > minSteps ? L : minSteps;
      const rem = L + F - s0;
      if (rem <= 0) return s0;
      const bySpools = rem - freeSpools;
      const bySteps = (rem + 1) >> 1;
      return s0 + (bySpools > bySteps ? bySpools : bySteps);
    };

    const metroActions = (L1, F1, L2, F2, freeSpools, minSteps) => {
      const L = L1 + L2;
      const F = F1 + F2;
      const s0 = L > minSteps ? L : minSteps;
      const rem = L + F - s0;
      if (rem <= 0) return s0;
      const cap = freeSpools << 2;
      if (rem <= cap) return s0 + ((rem + 3) >> 2);
      return s0 + freeSpools + ((rem - cap + 1) >> 1);
    };

    const baseHeuristic = (st, useGuidedDist = false) => {
      if (goals.length === 0 || st.status === 'won') return 0;
      if (useGuidedDist) {
        if (!guidedDistMap) guidedDistMap = buildGuidedDistMap(searchStart);
        let sumDist = 0;
        for (const e of st.entities) {
          if (e.type !== 'commuter') continue;
          const d = guidedDistMap[e.y]?.[e.x]?.[e.dir];
          if (d != null && d < 999) {
            sumDist += d;
          } else {
            let best = Infinity;
            for (const [gx, gy] of goals) {
              const md = Math.abs(e.x - gx) + Math.abs(e.y - gy);
              if (md < best) best = md;
            }
            if (best < Infinity) sumDist += best;
          }
        }
        return sumDist;
      }

      const activeCols = getActiveIndices(st.width, st.pleats, 'x');
      const activeRows = getActiveIndices(st.height, st.pleats, 'y');
      colIdxBuf.fill(-1);
      rowIdxBuf.fill(-1);
      colLockPref[0] = 0;
      colFoldPref[0] = 0;
      colRawLockPref[0] = 0;
      colRawFoldPref[0] = 0;
      for (let i = 0; i < activeCols.length; i++) {
        const cx = activeCols[i];
        colIdxBuf[cx] = i;
        const locked = info.colLocked[cx];
        const glide = info.colHasGlide[cx];
        colLockPref[i + 1] = colLockPref[i] + (!glide && locked ? 1 : 0);
        colFoldPref[i + 1] = colFoldPref[i] + (!glide && !locked ? 1 : 0);
        colRawLockPref[i + 1] = colRawLockPref[i] + (locked ? 1 : 0);
        colRawFoldPref[i + 1] = colRawFoldPref[i] + (locked ? 0 : 1);
      }
      rowLockPref[0] = 0;
      rowFoldPref[0] = 0;
      rowRawLockPref[0] = 0;
      rowRawFoldPref[0] = 0;
      for (let i = 0; i < activeRows.length; i++) {
        const ry = activeRows[i];
        rowIdxBuf[ry] = i;
        const locked = info.rowLocked[ry];
        const glide = info.rowHasGlide[ry];
        rowLockPref[i + 1] = rowLockPref[i] + (!glide && locked ? 1 : 0);
        rowFoldPref[i + 1] = rowFoldPref[i] + (!glide && !locked ? 1 : 0);
        rowRawLockPref[i + 1] = rowRawLockPref[i] + (locked ? 1 : 0);
        rowRawFoldPref[i + 1] = rowRawFoldPref[i] + (locked ? 0 : 1);
      }

      const freeSpools = st.spools > st.pleats.length ? st.spools - st.pleats.length : 0;

      const projL = (x1, y1, x2, y2) => {
        const ix1 = colIdxBuf[x1];
        const ix2 = colIdxBuf[x2];
        const iy1 = rowIdxBuf[y1];
        const iy2 = rowIdxBuf[y2];
        const lx = ix1 < ix2 ? colLockPref[ix2 + 1] - colLockPref[ix1 + 1] : ix1 > ix2 ? colLockPref[ix1] - colLockPref[ix2] : 0;
        const ly = iy1 < iy2 ? rowLockPref[iy2 + 1] - rowLockPref[iy1 + 1] : iy1 > iy2 ? rowLockPref[iy1] - rowLockPref[iy2] : 0;
        return lx + ly;
      };
      const projF = (x1, y1, x2, y2) => {
        const ix1 = colIdxBuf[x1];
        const ix2 = colIdxBuf[x2];
        const iy1 = rowIdxBuf[y1];
        const iy2 = rowIdxBuf[y2];
        const fx = ix1 < ix2 ? colFoldPref[ix2 + 1] - colFoldPref[ix1 + 1] : ix1 > ix2 ? colFoldPref[ix1] - colFoldPref[ix2] : 0;
        const fy = iy1 < iy2 ? rowFoldPref[iy2 + 1] - rowFoldPref[iy1 + 1] : iy1 > iy2 ? rowFoldPref[iy1] - rowFoldPref[iy2] : 0;
        return fx + fy;
      };
      const rawL = (x1, y1, x2, y2) => {
        const ix1 = colIdxBuf[x1];
        const ix2 = colIdxBuf[x2];
        const iy1 = rowIdxBuf[y1];
        const iy2 = rowIdxBuf[y2];
        const lx = ix1 < ix2 ? colRawLockPref[ix2 + 1] - colRawLockPref[ix1 + 1] : ix1 > ix2 ? colRawLockPref[ix1] - colRawLockPref[ix2] : 0;
        const ly = iy1 < iy2 ? rowRawLockPref[iy2 + 1] - rowRawLockPref[iy1 + 1] : iy1 > iy2 ? rowRawLockPref[iy1] - rowRawLockPref[iy2] : 0;
        return lx + ly;
      };
      const rawF = (x1, y1, x2, y2) => {
        const ix1 = colIdxBuf[x1];
        const ix2 = colIdxBuf[x2];
        const iy1 = rowIdxBuf[y1];
        const iy2 = rowIdxBuf[y2];
        const fx = ix1 < ix2 ? colRawFoldPref[ix2 + 1] - colRawFoldPref[ix1 + 1] : ix1 > ix2 ? colRawFoldPref[ix1] - colRawFoldPref[ix2] : 0;
        const fy = iy1 < iy2 ? rowRawFoldPref[iy2 + 1] - rowRawFoldPref[iy1 + 1] : iy1 > iy2 ? rowRawFoldPref[iy1] - rowRawFoldPref[iy2] : 0;
        return fx + fy;
      };

      const mCount = info.metros.length;
      let m0x = -1, m0y = -1, m1x = -1, m1y = -1;
      let bothMetrosActive = false;
      if (mCount === 2) {
        m0x = info.metros[0][0];
        m0y = info.metros[0][1];
        m1x = info.metros[1][0];
        m1y = info.metros[1][1];
        bothMetrosActive =
          colIdxBuf[m0x] !== -1 &&
          rowIdxBuf[m0y] !== -1 &&
          colIdxBuf[m1x] !== -1 &&
          rowIdxBuf[m1y] !== -1;
      }

      const commuterActionsTo = (ex, ey, tx, ty) => {
        if (ex === tx && ey === ty) return 0;
        let best = directActions(projL(ex, ey, tx, ty), projF(ex, ey, tx, ty), freeSpools, 1);
        if (mCount === 2) {
          if (bothMetrosActive) {
            // Route A: e -> m0 (warp m1) -> target
            let ha;
            if (ex === m0x && ey === m0y) {
              // Must leave m0 and re-enter m0 (>= 2 mandatory steps) + traverse m1 -> target
              ha = m1x === tx && m1y === ty ? 2 : directActions(projL(m1x, m1y, tx, ty) + 2, projF(m1x, m1y, tx, ty), freeSpools, 3);
            } else if (m1x === tx && m1y === ty) {
              ha = directActions(projL(ex, ey, m0x, m0y), projF(ex, ey, m0x, m0y), freeSpools, 1);
            } else {
              ha = metroActions(
                projL(ex, ey, m0x, m0y),
                projF(ex, ey, m0x, m0y),
                projL(m1x, m1y, tx, ty),
                projF(m1x, m1y, tx, ty),
                freeSpools,
                2
              );
            }
            if (ha < best) best = ha;

            // Route B: e -> m1 (warp m0) -> target
            let hb;
            if (ex === m1x && ey === m1y) {
              hb = m0x === tx && m0y === ty ? 2 : directActions(projL(m0x, m0y, tx, ty) + 2, projF(m0x, m0y, tx, ty), freeSpools, 3);
            } else if (m0x === tx && m0y === ty) {
              hb = directActions(projL(ex, ey, m1x, m1y), projF(ex, ey, m1x, m1y), freeSpools, 1);
            } else {
              hb = metroActions(
                projL(ex, ey, m1x, m1y),
                projF(ex, ey, m1x, m1y),
                projL(m0x, m0y, tx, ty),
                projF(m0x, m0y, tx, ty),
                freeSpools,
                2
              );
            }
            if (hb < best) best = hb;
          } else {
            // Using a hidden metro requires >= 1 SNIP + >= 1 STEP into entry (+ >= 1 STEP from exit if exit != target)
            const hHid = (m0x === tx && m0y === ty) || (m1x === tx && m1y === ty) ? 2 : 3;
            if (hHid < best) best = hHid;
          }
        } else if (mCount > 2) {
          return 1;
        }
        return best;
      };

      const commuterGoalH = (e, gx, gy) => {
        if (info.allCCHorizConfined && gy !== e.y) return Infinity;
        if (info.allCCVertConfined && gx !== e.x) return Infinity;
        if (colIdxBuf[gx] === -1 || rowIdxBuf[gy] === -1) {
          return e.x === gx && e.y === gy ? 1 : 2;
        }
        return commuterActionsTo(e.x, e.y, gx, gy);
      };

      let maxCommuterH = 0;
      let anyOffGoal = false;
      let hiddenPleatMask = 0;
      let hiddenPleatCount = 0;
      const pleats = st.pleats;
      let actTr0 = null;
      let actTr1 = null;
      let actTrCount = 0;

      for (let ei = 0; ei < st.entities.length; ei++) {
        const e = st.entities[ei];
        if (e.type !== 'commuter') continue;
        if (st.tiles[e.y][e.x].type !== 'goal') anyOffGoal = true;
        const ex = colIdxBuf[e.x];
        const ey = rowIdxBuf[e.y];
        if (ex === -1 || ey === -1) {
          for (let pi = 0; pi < pleats.length; pi++) {
            const p = pleats[pi];
            if (
              (p.axis === 'x' && e.x >= p.start && e.x < p.end) ||
              (p.axis === 'y' && e.y >= p.start && e.y < p.end)
            ) {
              const bit = 1 << pi;
              if ((hiddenPleatMask & bit) === 0) {
                hiddenPleatMask |= bit;
                hiddenPleatCount++;
              }
            }
          }
          continue;
        }
        if (actTrCount === 0) actTr0 = e;
        else if (actTrCount === 1) actTr1 = e;
        actTrCount++;

        let bestGoalH = Infinity;
        for (let gi = 0; gi < goals.length; gi++) {
          const hg = commuterGoalH(e, goals[gi][0], goals[gi][1]);
          if (hg < bestGoalH) bestGoalH = hg;
        }
        if (bestGoalH < Infinity && bestGoalH > maxCommuterH) maxCommuterH = bestGoalH;
      }

      // Exact 2-commuter distinct-goal matching: two commuters cannot end on the same goal tile
      if (actTrCount === 2 && goals.length === 2) {
        const h00 = commuterGoalH(actTr0, goals[0][0], goals[0][1]);
        const h11 = commuterGoalH(actTr1, goals[1][0], goals[1][1]);
        const h01 = commuterGoalH(actTr0, goals[1][0], goals[1][1]);
        const h10 = commuterGoalH(actTr1, goals[0][0], goals[0][1]);
        const assignA = h00 > h11 ? h00 : h11;
        const assignB = h01 > h10 ? h01 : h10;
        const bestPair = assignA < assignB ? assignA : assignB;
        if (bestPair < Infinity && bestPair > maxCommuterH) maxCommuterH = bestPair;
      }

      const hHidden = hiddenPleatCount + (anyOffGoal ? 1 : 0);

      let maxSwitchH = 0;
      if (st.goalLocked && !st.doorsOpen && info.switches.length > 0) {
        for (let si = 0; si < info.switches.length; si++) {
          const [sx, sy] = info.switches[si];
          let pressed = false;
          for (let ei = 0; ei < st.entities.length; ei++) {
            const e = st.entities[ei];
            if (e.x === sx && e.y === sy) {
              pressed = true;
              break;
            }
          }
          if (pressed) continue;
          const six = colIdxBuf[sx];
          const siy = rowIdxBuf[sy];
          if (six === -1 || siy === -1) {
            if (2 > maxSwitchH) maxSwitchH = 2;
            continue;
          }
          let bestEntH = Infinity;
          for (let ei = 0; ei < st.entities.length; ei++) {
            const e = st.entities[ei];
            const eix = colIdxBuf[e.x];
            const eiy = rowIdxBuf[e.y];
            if (eix === -1 || eiy === -1) {
              if (2 < bestEntH) bestEntH = 2;
              continue;
            }
            const he =
              e.type === 'commuter'
                ? commuterActionsTo(e.x, e.y, sx, sy)
                : directActions(rawL(e.x, e.y, sx, sy), rawF(e.x, e.y, sx, sy), freeSpools, 1);
            if (he < bestEntH) bestEntH = he;
          }
          if (bestEntH < Infinity && bestEntH > maxSwitchH) maxSwitchH = bestEntH;
        }
      }

      return Math.max(1, hHidden, maxCommuterH, maxSwitchH);
    };

    const axes = [];
    if (!info.skipX) axes.push('x');
    if (!info.skipY) axes.push('y');
    if (axes.length === 0) axes.push('x');

    // Precompute statically valid pleat candidates once (pile/strut/border checks never change during search!)
    const staticPleats = [];
    for (const axis of axes) {
      const size = axis === 'x' ? searchStart.width : searchStart.height;
      const locked = axis === 'x' ? info.colLocked : info.rowLocked;
      const lo = axis === 'x' ? Math.max(0, info.minRelX) : Math.max(0, info.minRelY);
      const hi = axis === 'x' ? Math.min(size, info.maxRelX + 1) : Math.min(size, info.maxRelY + 1);
      for (let a = lo; a < hi; a++) {
        if (locked[a]) continue;
        for (let b = a + 1; b <= Math.min(hi, a + MAX_PLEAT_WIDTH); b++) {
          if (locked[b - 1]) break;
          if (b - a >= size) continue;
          staticPleats.push({
            axis,
            start: a,
            end: b,
            width: b - a,
            axisSize: size,
            sKey: (axis === 'x' ? 0 : 1000) + a * 32 + b,
            op: `STITCH(${axis}:${a}-${b})`,
          });
        }
      }
    }

    const runAStarPass = ({ weight, relaxGlide, visitCap, deadlineCap, approx, maxActionsCap = effMaxActions }) => {
      timedOut = false;
      const buckets = new Map();
      let minF = 0;
      const pushBucket = (f, item) => {
        let arr = buckets.get(f);
        if (!arr) {
          arr = [];
          buckets.set(f, arr);
        }
        arr.push(item);
        if (f < minF) minF = f;
      };

      const visited = new Map();
      const scoreOf = (g, extraStitches) => g * 64 + extraStitches;
      const startHash = hashState(searchStart, info.dynTiles);
      const f0 = baseHeuristic(searchStart, relaxGlide) * weight;
      minF = f0;
      pushBucket(f0, {
        state: searchStart,
        hash: startHash,
        firstAction: null,
        g: 0,
        extraSteps: 0,
        extraStitches: 0,
        lastKind: 'none',
        lastKey: -1,
        parent: null,
        op: null,
      });
      visited.set(startHash, 0);

      let explored = 0;
      let hitDepthCap = false;
      const maxFSearch = maxActionsCap + 1600;
      while (buckets.size > 0 && checkBudget(explored, visitCap, deadlineCap)) {
        while (!buckets.has(minF) && minF <= maxFSearch) minF++;
        const arr = buckets.get(minF);
        if (!arr || arr.length === 0) {
          buckets.delete(minF);
          if (buckets.size === 0) break;
          continue;
        }
        const cur = arr.pop();
        if (arr.length === 0) buckets.delete(minF);

        const curScore = scoreOf(cur.g, cur.extraStitches);
        if (curScore > (visited.get(cur.hash) ?? Infinity)) continue;
        explored++;

        if (cur.state.status === 'won') {
          let outTrace = null;
          if (recordTrace) {
            outTrace = [];
            let ptr = cur;
            while (ptr && ptr.op) {
              outTrace.push(ptr.op);
              ptr = ptr.parent;
            }
            outTrace.reverse();
          }
          return {
            solvable: true,
            exhausted: false,
            approximate: approx,
            nextAction: cur.firstAction,
            minActionsRemaining: cur.g,
            minStepsRemaining: (cur.state.steps || 0) - baseSteps,
            stitchesUsed: (cur.state.stitches || 0) - baseStitches,
            snipsUsed: (cur.state.snips || 0) - baseSnips,
            trace: outTrace,
            explored,
          };
        }
        if (cur.state.status === 'lost') continue;
        if (cur.g >= maxActionsCap) {
          hitDepthCap = true;
          continue;
        }

        const nextG = cur.g + 1;
        const curPleats = cur.state.pleats;

        // 1. Stitch (+1 action) — precomputed static table, canonical ascending order (100% lossless!)
        if (curPleats.length < cur.state.spools) {
          if (cur.extraStitches >= effMaxStitches) {
            hitDepthCap = true;
          } else {
            let foldedX = 0;
            let foldedY = 0;
            for (let pi = 0; pi < curPleats.length; pi++) {
              const p = curPleats[pi];
              if (p.axis === 'x') foldedX += p.end - p.start;
              else foldedY += p.end - p.start;
            }
            for (let si = 0; si < staticPleats.length; si++) {
              const sp = staticPleats[si];
              if (cur.lastKind === 'stitch' && sp.sKey <= cur.lastKey) continue;
              if (cur.lastKind === 'snip' && sp.sKey === cur.lastKey) continue;
              if ((sp.axis === 'x' ? foldedX : foldedY) + sp.width >= sp.axisSize) continue;
              let overlaps = false;
              for (let pi = 0; pi < curPleats.length; pi++) {
                const p = curPleats[pi];
                if (p.axis === sp.axis && sp.start < p.end && sp.end > p.start) {
                  overlaps = true;
                  break;
                }
              }
              if (overlaps) continue;
              const res = applyStitchUnchecked(cur.state, sp.axis, sp.start, sp.end);
              const h = hashState(res.state, info.dynTiles);
              const ns = scoreOf(nextG, cur.extraStitches + 1);
              if (ns < (visited.get(h) ?? Infinity)) {
                const f = nextG + baseHeuristic(res.state, relaxGlide) * weight;
                if (!approx && f > maxActionsCap) {
                  hitDepthCap = true;
                  continue;
                }
                visited.set(h, ns);
                const extinguished = Boolean(res.state.lastEvents?.some((ev) => ev.type === 'extinguish'));
                pushBucket(f, {
                  state: res.state,
                  hash: h,
                  firstAction: cur.firstAction || { type: 'stitch', axis: sp.axis, start: sp.start, end: sp.end },
                  g: nextG,
                  extraSteps: cur.extraSteps,
                  extraStitches: cur.extraStitches + 1,
                  lastKind: extinguished ? 'none' : 'stitch',
                  lastKey: extinguished ? -1 : sp.sKey,
                  parent: recordTrace ? cur : null,
                  op: recordTrace ? sp.op : null,
                });
              }
            }
          }
        }

        // 2. Snip (+1 action) — canonical ascending order & skip immediate undo without stepping
        for (let pi = 0; pi < curPleats.length; pi++) {
          const p = curPleats[pi];
          const sKey = (p.axis === 'x' ? 0 : 1000) + p.start * 32 + p.end;
          if (cur.lastKind === 'stitch' && sKey === cur.lastKey) continue;
          if (cur.lastKind === 'snip' && sKey <= cur.lastKey) continue;
          const res = applySnip(cur.state, p.id);
          if (!res.ok) continue;
          const h = hashState(res.state, info.dynTiles);
          const ns = scoreOf(nextG, cur.extraStitches);
          if (ns < (visited.get(h) ?? Infinity)) {
            const f = nextG + baseHeuristic(res.state, relaxGlide) * weight;
            if (!approx && f > maxActionsCap) {
              hitDepthCap = true;
              continue;
            }
            visited.set(h, ns);
            const extinguished = Boolean(res.state.lastEvents?.some((ev) => ev.type === 'extinguish'));
            pushBucket(f, {
              state: res.state,
              hash: h,
              firstAction:
                cur.firstAction || {
                  type: 'snip',
                  pleatId: p.id,
                  axis: p.axis,
                  start: p.start,
                  end: p.end,
                },
              g: nextG,
              extraSteps: cur.extraSteps,
              extraStitches: cur.extraStitches,
              lastKind: extinguished ? 'none' : 'snip',
              lastKey: extinguished ? -1 : sKey,
              parent: recordTrace ? cur : null,
              op: recordTrace ? `SNIP(${p.axis}:${p.start}-${p.end})` : null,
            });
          }
        }

        // 3. Step (+1 action) — pushed last so equal-f tie-breaks prefer stepping over folding!
        if (cur.extraSteps < effMaxSteps) {
          const stepped = applyStep(cur.state);
          if (stepped.status !== 'lost') {
            const h = hashState(stepped, info.dynTiles);
            const ns = scoreOf(nextG, cur.extraStitches);
            if (ns < (visited.get(h) ?? Infinity)) {
              const f = nextG + baseHeuristic(stepped, relaxGlide) * weight;
              if (!approx && f > maxActionsCap) {
                hitDepthCap = true;
                continue;
              }
              visited.set(h, ns);
              pushBucket(f, {
                state: stepped,
                hash: h,
                firstAction: cur.firstAction || { type: 'step' },
                g: nextG,
                extraSteps: cur.extraSteps + 1,
                extraStitches: cur.extraStitches,
                lastKind: 'step',
                lastKey: -1,
                parent: recordTrace ? cur : null,
                op: recordTrace ? 'STEP' : null,
              });
            }
          }
        } else {
          hitDepthCap = true;
        }
      }

      return {
        solvable: false,
        exhausted: explored >= visitCap || timedOut || hitDepthCap,
        approximate: false,
        nextAction: null,
        minActionsRemaining: null,
        minStepsRemaining: null,
        stitchesUsed: null,
        snipsUsed: null,
        explored,
      };
    };

    // Phase 1: 100% Exact Admissible A* (w = 1)
    const phase1Deadline =
      allowApproxFallback && maxTimeMs > 0 && hasPerf
        ? startNow + Math.floor(maxTimeMs * 0.5)
        : totalDeadline;
    const exactRes = runAStarPass({
      weight: 1,
      relaxGlide: false,
      visitCap: maxVisited,
      deadlineCap: phase1Deadline,
      approx: false,
    });

    // If solved optimally OR proven truly unsolvable (!exhausted), return immediately!
    if (exactRes.solvable || !exactRes.exhausted || !allowApproxFallback) {
      return exactRes;
    }

    // Phase 2 (Hybrid):
    // 2a. Single-Stitch Walk fast pass (0–1 stitch long corridors)
    // 2b. Stratified Beam Search with exact-pleat cached distMap (parallel depth-first exploration by g)
    // 2c. Complete-backtracking Guided Weighted A* (catches tight bounce/backtrack puzzles or beats Beam)
    // 2d. Exact A* Suffix Polishing (locally optimizes the tail of any approximate trace)
    let bestSol = null;
    let extraExplored = 0;

    const walkDeadline =
      totalDeadline !== Infinity && hasPerf
        ? Math.min(totalDeadline, performance.now() + 150)
        : Infinity;
    const walkSol = trySingleStitchWalk(searchStart, info, axes, effMaxSteps, recordTrace, walkDeadline);
    if (walkSol && walkSol.solvable) {
      bestSol = walkSol;
      extraExplored += walkSol.explored || 0;
    }

    const nowBeforeBeam = hasPerf ? performance.now() : 0;
    const remForPhase2 = totalDeadline !== Infinity && hasPerf ? Math.max(0, totalDeadline - nowBeforeBeam) : 2000;
    const beamDeadline =
      totalDeadline !== Infinity && hasPerf
        ? nowBeforeBeam + Math.floor(remForPhase2 * 0.55)
        : Infinity;
    const beamMaxActions = bestSol ? bestSol.minActionsRemaining - 1 : effMaxActions;
    if (beamMaxActions >= 1 && remForPhase2 >= 80) {
      const beamSol = runStratifiedBeam(searchStart, info, axes, goals, {
        effMaxActions: beamMaxActions,
        effMaxSteps,
        effMaxStitches,
        recordTrace,
        beamWidth: maxTimeMs >= 4000 || maxTimeMs === 0 ? 260 : 180,
        deadlineCap: beamDeadline,
      });
      extraExplored += beamSol.explored || 0;
      if (beamSol.solvable && (!bestSol || beamSol.minActionsRemaining < bestSol.minActionsRemaining)) {
        bestSol = beamSol;
      }
    }

    const polishReserve = recordTrace && bestSol ? 420 : 0;
    const rawAstarDeadline =
      totalDeadline !== Infinity && hasPerf
        ? Math.max(performance.now(), totalDeadline - polishReserve)
        : Infinity;
    // When Beam/Walk already found a strong solution, cap Weighted A* to a quick 350ms check
    // so we don't burn the whole budget re-exploring; if !bestSol, give it the full remaining time!
    const astarDeadline =
      bestSol && hasPerf
        ? Math.min(rawAstarDeadline, performance.now() + 350)
        : rawAstarDeadline;
    const astarMaxActions = bestSol ? bestSol.minActionsRemaining - 1 : effMaxActions;
    if (astarMaxActions >= 1 && (astarDeadline === Infinity || !hasPerf || performance.now() < astarDeadline - 40)) {
      const approxRes = runAStarPass({
        weight: 4,
        relaxGlide: true,
        visitCap: Math.min(90000, maxVisited),
        deadlineCap: astarDeadline,
        approx: true,
        maxActionsCap: astarMaxActions,
      });
      extraExplored += approxRes.explored || 0;
      if (approxRes.solvable && (!bestSol || approxRes.minActionsRemaining < bestSol.minActionsRemaining)) {
        bestSol = approxRes;
      }
    }

    if (bestSol) {
      if (recordTrace) {
        bestSol = polishTraceSuffix(searchStart, bestSol, info, axes, totalDeadline);
      }
      return {
        ...bestSol,
        explored: (exactRes.explored || 0) + extraExplored,
      };
    }

    return {
      ...exactRes,
      explored: (exactRes.explored || 0) + extraExplored,
    };
  }

  if (mode === 'min_steps') {
    const visited = new Map();
    const buckets = Array.from({ length: effMaxSteps + 1 }, () => []);
    buckets[0].push({ state: startState, firstAction: null, extraStitches: 0, trace: recordTrace ? [] : null });
    visited.set(hashState(startState), 0);
    let explored = 0;

    for (let stepBucket = 0; stepBucket <= effMaxSteps && !timedOut && explored < maxVisited; stepBucket++) {
      const q = buckets[stepBucket];
      let head = 0;
      while (head < q.length && checkBudget(explored)) {
        const { state, firstAction, extraStitches, trace } = q[head++];
        explored++;
        if (state.status === 'won') {
          return {
            solvable: true,
            exhausted: false,
            nextAction: firstAction,
            minStepsRemaining: state.steps - baseSteps,
            stitchesUsed: state.stitches - baseStitches,
            trace,
            explored,
          };
        }
        if (state.status === 'lost') continue;

        if (stepBucket < effMaxSteps) {
          const stepped = applyStep(state);
          if (stepped.status !== 'lost') {
            const h = hashState(stepped);
            if (!visited.has(h) || visited.get(h) > extraStitches) {
              visited.set(h, extraStitches);
              buckets[stepBucket + 1].push({
                state: stepped,
                firstAction: firstAction || { type: 'step' },
                extraStitches,
                trace: recordTrace ? [...trace, 'STEP'] : null,
              });
            }
          }
        }
        for (const p of state.pleats) {
          const res = applySnip(state, p.id);
          if (!res.ok) continue;
          const h = hashState(res.state);
          if (!visited.has(h) || visited.get(h) > extraStitches) {
            visited.set(h, extraStitches);
            q.push({
              state: res.state,
              firstAction: firstAction || { type: 'snip', pleatId: p.id, axis: p.axis, start: p.start, end: p.end },
              extraStitches,
              trace: recordTrace ? [...trace, `SNIP(${p.axis}:${p.start}-${p.end})`] : null,
            });
          }
        }
        if (state.pleats.length < state.spools && extraStitches < effMaxStitches) {
          for (const axis of ['x', 'y']) {
            const size = axis === 'x' ? state.width : state.height;
            for (let a = 0; a < size; a++) {
              for (let b = a + 1; b <= Math.min(size, a + MAX_PLEAT_WIDTH); b++) {
                if (!validatePleat(state, axis, a, b).ok) continue;
                const res = applyStitch(state, axis, a, b);
                if (!res.ok) continue;
                const h = hashState(res.state);
                const nextExtra = extraStitches + 1;
                if (!visited.has(h) || visited.get(h) > nextExtra) {
                  visited.set(h, nextExtra);
                  q.push({
                    state: res.state,
                    firstAction: firstAction || { type: 'stitch', axis, start: a, end: b },
                    extraStitches: nextExtra,
                    trace: recordTrace ? [...trace, `STITCH(${axis}:${a}-${b})`] : null,
                  });
                }
              }
            }
          }
        }
      }
    }
    return {
      solvable: false,
      exhausted: explored >= maxVisited || timedOut,
      nextAction: null,
      minStepsRemaining: null,
      explored,
    };
  }

  // Default: Stitch-First 2D Bucketed BFS (outer: extraStitches 0..K, inner: extraSteps 0..S)
  const visited = new Map();
  const stitchBuckets = Array.from({ length: effMaxStitches + 1 }, () =>
    Array.from({ length: effMaxSteps + 1 }, () => [])
  );
  stitchBuckets[0][0].push({
    state: startState,
    firstAction: null,
    trace: recordTrace ? [] : null,
  });
  visited.set(hashState(startState), 0);

  let explored = 0;
  const costOf = (k, s) => k * 1000 + s;

  for (let k = 0; k <= effMaxStitches && !timedOut && explored < maxVisited; k++) {
    const stepBuckets = stitchBuckets[k];
    for (let s = 0; s <= effMaxSteps && !timedOut && explored < maxVisited; s++) {
      const q = stepBuckets[s];
      let head = 0;
      while (head < q.length && checkBudget(explored)) {
        const { state, firstAction, trace } = q[head++];
        explored++;

        if (state.status === 'won') {
          return {
            solvable: true,
            exhausted: false,
            nextAction: firstAction,
            minStepsRemaining: state.steps - baseSteps,
            stitchesUsed: state.stitches - baseStitches,
            trace,
            explored,
          };
        }
        if (state.status === 'lost') continue;

        // 1. Step (+1 step, same stitch bucket)
        if (s < effMaxSteps) {
          const stepped = applyStep(state);
          if (stepped.status !== 'lost') {
            const h = hashState(stepped);
            const nc = costOf(k, s + 1);
            if (!visited.has(h) || visited.get(h) > nc) {
              visited.set(h, nc);
              stepBuckets[s + 1].push({
                state: stepped,
                firstAction: firstAction || { type: 'step' },
                trace: recordTrace ? [...trace, 'STEP'] : null,
              });
            }
          }
        }

        // 2. Snip (same stitch bucket, same step bucket)
        for (const p of state.pleats) {
          const res = applySnip(state, p.id);
          if (!res.ok) continue;
          const h = hashState(res.state);
          const nc = costOf(k, s);
          if (!visited.has(h) || visited.get(h) > nc) {
            visited.set(h, nc);
            q.push({
              state: res.state,
              firstAction: firstAction || {
                type: 'snip',
                pleatId: p.id,
                axis: p.axis,
                start: p.start,
                end: p.end,
              },
              trace: recordTrace ? [...trace, `SNIP(${p.axis}:${p.start}-${p.end})`] : null,
            });
          }
        }

        // 3. Stitch (+1 stitch -> next stitch bucket, same step count)
        if (state.pleats.length < state.spools && k < effMaxStitches) {
          const nextBucket = stitchBuckets[k + 1][s];
          for (const axis of ['x', 'y']) {
            const size = axis === 'x' ? state.width : state.height;
            for (let a = 0; a < size; a++) {
              for (let b = a + 1; b <= Math.min(size, a + MAX_PLEAT_WIDTH); b++) {
                if (!validatePleat(state, axis, a, b).ok) continue;
                const res = applyStitch(state, axis, a, b);
                if (!res.ok) continue;
                const h = hashState(res.state);
                const nc = costOf(k + 1, s);
                if (!visited.has(h) || visited.get(h) > nc) {
                  visited.set(h, nc);
                  nextBucket.push({
                    state: res.state,
                    firstAction: firstAction || { type: 'stitch', axis, start: a, end: b },
                    trace: recordTrace ? [...trace, `STITCH(${axis}:${a}-${b})`] : null,
                  });
                }
              }
            }
          }
        }
      }
    }
  }

  return {
    solvable: false,
    exhausted: explored >= maxVisited || timedOut,
    nextAction: null,
    minStepsRemaining: null,
    explored,
  };
}

/**
 * Compact URL-safe Base64 codec for shareable City Studio Studio custom levels.
 * Backwards-compatible with v1 links while supporting Crates, Glide, Seam Girders, Twin Commuters & Custom Names.
 */
export function encodeActionTrace(trace) {
  if (!Array.isArray(trace) || trace.length === 0) return '';
  const out = [];
  let stepRun = 0;
  const flushSteps = () => {
    if (stepRun > 0) {
      out.push(stepRun === 1 ? 'S' : `S${stepRun}`);
      stepRun = 0;
    }
  };
  for (const tok of trace) {
    if (tok === 'STEP') {
      stepRun++;
      continue;
    }
    flushSteps();
    const m = /^(STITCH|SNIP)\((x|y):(\d+)-(\d+)\)$/.exec(tok);
    if (!m) return '';
    const prefix = m[1] === 'STITCH' ? m[2] : m[2].toUpperCase();
    const a = Number(m[3]).toString(36);
    const b = Number(m[4]).toString(36);
    out.push(`${prefix}${a}${b}`);
  }
  flushSteps();
  return out.join(',');
}

export function decodeActionTrace(encoded) {
  if (!encoded || typeof encoded !== 'string' || encoded.length > 1200) return null;
  const tokens = [];
  for (const part of encoded.split(',')) {
    if (!part) continue;
    if (part[0] === 'S') {
      const count = part.length === 1 ? 1 : Number(part.slice(1));
      if (!Number.isInteger(count) || count < 1 || count > 200 || tokens.length + count > 260) {
        return null;
      }
      for (let i = 0; i < count; i++) tokens.push('STEP');
    } else if (/^[xyXY][0-9a-z][0-9a-z]$/.test(part)) {
      const isSnip = part[0] === 'X' || part[0] === 'Y';
      const axis = part[0].toLowerCase();
      const a = parseInt(part[1], 36);
      const b = parseInt(part[2], 36);
      if (Number.isNaN(a) || Number.isNaN(b) || b <= a || tokens.length >= 260) return null;
      tokens.push(`${isSnip ? 'SNIP' : 'STITCH'}(${axis}:${a}-${b})`);
    } else {
      return null;
    }
  }
  return tokens.length > 0 ? tokens : null;
}

/**
 * Deterministically replays an action trace on a level definition in < 1ms to prove solvability!
 */
export function verifyActionTrace(levelDef, trace) {
  if (!levelDef || !Array.isArray(trace) || trace.length === 0 || trace.length > 260) {
    return { valid: false };
  }
  let state = createLevelState(levelDef);
  for (const tok of trace) {
    if (state.status !== 'playing') return { valid: false };
    if (tok === 'STEP') {
      state = applyStep(state);
    } else {
      const m = /^(STITCH|SNIP)\((x|y):(\d+)-(\d+)\)$/.exec(tok);
      if (!m) return { valid: false };
      const axis = m[2];
      const a = Number(m[3]);
      const b = Number(m[4]);
      if (m[1] === 'STITCH') {
        const res = applyStitch(state, axis, a, b);
        if (!res.ok) return { valid: false };
        state = res.state;
      } else {
        const pleat = state.pleats.find((p) => p.axis === axis && p.start === a && p.end === b);
        if (!pleat) return { valid: false };
        const res = applySnip(state, pleat.id);
        if (!res.ok) return { valid: false };
        state = res.state;
      }
    }
  }
  if (state.status !== 'won') return { valid: false };
  return {
    valid: true,
    actions: getTotalActions(state),
    steps: state.steps,
    stitches: state.stitches,
    snips: state.snips || 0,
  };
}

export function encodeCustomLevel(def) {
  const payload = {
    v: 1,
    s: def.spools || 1,
    p: def.parSteps || 5,
    ps: def.parStitches || 1,
    pa: def.parActions || (def.parSteps || 5) + (def.parStitches || 1),
    po: def.parOptimal ? 1 : 0,
    l: Boolean(def.goalLocked),
    c: def.chapter || 1,
    g: def.grid,
    r: def.piles || def.rivets || [],
    st: (def.girders || def.staples || []).map((st) => (Array.isArray(st) ? st : [st.axis, st.x, st.y])),
    e: (def.entities || []).map((ent) => [
      ENTITY_WIRE_CODES[normalizeEntityType(ent.type)] || 't',
      ent.x,
      ent.y,
      ent.dir || 'E',
    ]),
    ip: (def.initialPleats || []).map((ip) => [ip.axis, ip.start, ip.end]),
  };
  if (def.customName && typeof def.customName === 'string') {
    const clean = def.customName.trim().slice(0, 32);
    if (clean) payload.n = clean;
  }
  if (Array.isArray(def.proofTrace) && def.proofTrace.length > 0) {
    const encodedProof = encodeActionTrace(def.proofTrace);
    if (encodedProof) payload.pr = encodedProof;
  }
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeCustomLevel(code) {
  try {
    if (!code || typeof code !== 'string' || code.length > 4096) return null;
    const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const obj = JSON.parse(new TextDecoder().decode(bytes));
    if (!obj || obj.v !== 1 || !Array.isArray(obj.g)) return null;
    const h = obj.g.length;
    if (h < 3 || h > 8) return null;
    const w = typeof obj.g[0] === 'string' ? obj.g[0].length : 0;
    if (w < 3 || w > 10) return null;
    for (const row of obj.g) {
      if (typeof row !== 'string' || row.length !== w) return null;
      for (const ch of row) {
        if (!TILE_CHARS[ch]) return null;
      }
    }
    const entities = [];
    let commuterCount = 0;
    for (let i = 0; i < (obj.e || []).length; i++) {
      const [tc, x, y, dir] = obj.e[i];
      const type = WIRE_CODE_TO_ENTITY[tc];
      if (!type || !DIRS[dir]) return null;
      if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= w || y < 0 || y >= h) return null;
      if (type === 'commuter') commuterCount++;
      entities.push({ id: `${type}_${i}`, type, x, y, dir });
    }
    if (commuterCount < 1 || commuterCount > 2) return null;

    const piles = (obj.r || []).filter(
      (pt) =>
        Array.isArray(pt) &&
        pt.length === 2 &&
        Number.isInteger(pt[0]) &&
        Number.isInteger(pt[1]) &&
        pt[0] >= 0 &&
        pt[0] < w &&
        pt[1] >= 0 &&
        pt[1] < h
    );
    const girders = (obj.st || [])
      .filter(
        (st) =>
          Array.isArray(st) &&
          st.length === 3 &&
          (st[0] === 'x' || st[0] === 'y') &&
          Number.isInteger(st[1]) &&
          Number.isInteger(st[2]) &&
          st[1] >= 0 &&
          st[1] < w &&
          st[2] >= 0 &&
          st[2] < h
      )
      .map(([axis, x, y]) => ({ axis, x, y }));
    const initialPleats = (obj.ip || [])
      .filter((ip) => {
        if (!Array.isArray(ip) || ip.length < 3 || (ip[0] !== 'x' && ip[0] !== 'y')) return false;
        const maxAxis = ip[0] === 'x' ? w : h;
        return (
          Number.isInteger(ip[1]) &&
          Number.isInteger(ip[2]) &&
          ip[1] >= 0 &&
          ip[2] > ip[1] &&
          ip[2] - ip[1] <= MAX_PLEAT_WIDTH &&
          ip[2] <= maxAxis
        );
      })
      .map(([axis, start, end]) => ({ axis, start, end }));

    const customName =
      typeof obj.n === 'string' && obj.n.trim() ? obj.n.trim().slice(0, 32) : undefined;

    const parSteps = Math.max(1, Math.min(160, Number(obj.p) || 5));
    const parStitches = Math.max(1, Math.min(40, Number(obj.ps) || 1));
    const parActions = Math.max(
      1,
      Math.min(200, Number(obj.pa) || parSteps + parStitches)
    );

    const hasProof = typeof obj.pr === 'string' && obj.pr.length > 0;
    const def = {
      id: 'CUSTOM',
      customName,
      chapter: Math.min(5, Math.max(1, Number(obj.c) || 1)),
      spools: Math.min(3, Math.max(1, Number(obj.s) || 1)),
      parActions,
      parSteps,
      parStitches,
      parOptimal: typeof obj.po === 'number' ? obj.po === 1 : !hasProof,
      goalLocked: Boolean(obj.l),
      grid: obj.g,
      piles,
      girders,
      entities,
      initialPleats,
    };

    // Automatic < 1ms proof-of-clear verification whenever an action trace (`pr`) is embedded in the link!
    if (hasProof) {
      const decodedTrace = decodeActionTrace(obj.pr);
      const check = decodedTrace ? verifyActionTrace(def, decodedTrace) : { valid: false };
      if (check.valid) {
        def.proofTrace = decodedTrace;
        def.proofVerified = true;
        def.unverified = false;
        if (def.parOptimal && check.actions > def.parActions) {
          def.parOptimal = false;
        }
        def.parActions = check.actions;
        def.parSteps = check.steps;
        def.parStitches = check.stitches;
      } else {
        def.proofVerified = false;
        def.parOptimal = false;
        def.unverified = true;
      }
    }

    return def;
  } catch {
    return null;
  }
}
