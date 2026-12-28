/**
 * Cityseam — Live 3D WYSIWYG City Studio Controller (v2.0 Creator Suite)
 * Features:
 * - Direct 3D city-block painting (5x3 up to 10x8, 1–3 spools, 5 chapters)
 * - Non-destructive board resizing + 30-step Studio Undo/Redo
 * - Rotatable Arrow brush, Glide Lane, Pushable Crate, Axis-Locked Rail Girders, Twin Commuters
 * - Live Pre-Fold Mode (`initialPleats`) & explicit Locked Station brush
 * - Async Web Worker live solvability + 0-stitch anti-cheese badge & "View Solution" trace
 * - Local saved draft shelf + "Remix Official Campaign Level" selector + URL sharing
 */
import {
  createLevelState,
  normalizeEntityType,
  applyStitch,
  applySnip,
  applyStep,
  findProgressiveHint,
  testNoStitch,
  encodeCustomLevel,
  verifyActionTrace,
  validatePleat,
} from './engine.js';
import { LEVELS } from './levels.js';

const DIR_CYCLE = ['E', 'S', 'W', 'N'];
const ARROW_CYCLE = ['>', 'v', '<', '^'];
const DRAFTS_KEY = 'cityseam_studio_drafts_v1';
const INVALID_ENTITY_TILES = new Set(['#', 'B', 'O', '~', 'F', 'G']);

export const STUDIO_CATEGORIES = ['all', 'terrain', 'mech', 'entities'];

export const STUDIO_TOOLS = [
  { id: 'tile:.', kind: 'tile', val: '.', cat: 'terrain' },
  { id: 'tile:#', kind: 'tile', val: '#', cat: 'terrain' },
  { id: 'tile:O', kind: 'tile', val: 'O', cat: 'terrain' },
  { id: 'tile:~', kind: 'tile', val: '~', cat: 'terrain' },
  { id: 'tile:F', kind: 'tile', val: 'F', cat: 'terrain' },
  { id: 'tile:B', kind: 'tile', val: 'B', cat: 'terrain' },
  { id: 'tile:=', kind: 'tile', val: '=', cat: 'terrain' },
  { id: 'tile:signal', kind: 'signal', cat: 'mech' },
  { id: 'tile:M', kind: 'tile', val: 'M', cat: 'mech' },
  { id: 'tile:S', kind: 'tile', val: 'S', cat: 'mech' },
  { id: 'tile:G', kind: 'tile', val: 'G', cat: 'mech' },
  { id: 'tile:X', kind: 'goal', locked: false, cat: 'mech' },
  { id: 'tile:X_locked', kind: 'goal', locked: true, cat: 'mech' },
  { id: 'tile:arrow', kind: 'arrow', cat: 'mech' },
  { id: 'pile', kind: 'pile', cat: 'mech' },
  { id: 'girder', kind: 'girder', cat: 'mech' },
  { id: 'ent:commuter', kind: 'ent', val: 'commuter', cat: 'entities' },
  { id: 'ent:crate', kind: 'ent', val: 'crate', cat: 'entities' },
  { id: 'ent:sweeper', kind: 'ent', val: 'sweeper', cat: 'entities' },
  { id: 'ent:van', kind: 'ent', val: 'van', cat: 'entities' },
  { id: 'ent:clear', kind: 'ent_clear', cat: 'entities' },
];

export class CityStudio3D {
  constructor(hudEl, callbacks) {
    this.hud = hudEl;
    this.callbacks = callbacks;
    this.width = 7;
    this.height = 5;
    this.spools = 1;
    this.chapter = 1;
    this.customName = '';
    this.goalLocked = false;
    this.grid = [];
    this.piles = new Set();
    this.girders = new Map(); // 'x,y' -> 'x' | 'y'
    this.entities = [];
    this.initialPleats = []; // { axis, start, end }
    this.activeToolIdx = 2; // default 'O' pit
    this.activeCategory = 'all';
    this.thumbnails = {};
    this.foldMode = false;

    this.undoStack = [];
    this.redoStack = [];
    this._strokePushed = false;
    this.boardRev = 0;
    this.lastVerifyRev = -1;
    this.pendingShareRev = -1;
    this.lastVerify = null;
    this.playerProof = null; // { rev, actions, steps, stitches, snips, trace }
    this.verifyDebounce = null;
    this.statusTimer = null;
    this.worker = null;
    this.workerBusy = false;
    this.workerReqId = 0;
    this.isDemoing = false;
    this.demoTimer = null;

    this.catTabsEl = hudEl.querySelector('#studio-cat-tabs');
    this.paletteEl = hudEl.querySelector('#studio-palette');
    this.statusEl = hudEl.querySelector('#studio-status');
    this.verifyBadgeEl = hudEl.querySelector('#studio-verify-badge');
    this.nameInput = hudEl.querySelector('#studio-name-input');
    this.sizeSelect = hudEl.querySelector('#studio-size');
    this.spoolsSelect = hudEl.querySelector('#studio-spools');
    this.themeSelect = hudEl.querySelector('#studio-theme');
    this.templateSelect = hudEl.querySelector('#studio-template');
    this.btnUndo = hudEl.querySelector('#studio-undo-btn');
    this.btnRedo = hudEl.querySelector('#studio-redo-btn');
    this.btnFold = hudEl.querySelector('#studio-fold-btn');
    this.btnSave = document.getElementById('studio-save-btn');
    this.btnDrafts = hudEl.querySelector('#studio-drafts-btn');
    this.btnSol = hudEl.querySelector('#studio-sol-btn');
    this.btnClear = hudEl.querySelector('#studio-clear-btn');
    this.btnPlay = hudEl.querySelector('#studio-play-btn');
    this.btnShare = hudEl.querySelector('#studio-share-btn');
    this.btnExit = hudEl.querySelector('#studio-exit-btn');
    this.draftsDialog = document.getElementById('studio-drafts-dialog');
    this.draftsListEl = document.getElementById('studio-drafts-list');
    this.btnDraftsClearAll = document.getElementById('btn-drafts-clear-all');

    this._initWorker();
    this.resetTemplate(7, 5);
    this._bindEvents();
  }

  _initWorker() {
    try {
      this.worker = new Worker(new URL('./solver-worker.js', import.meta.url), { type: 'module' });
      this.workerBusy = false;
      this.worker.onmessage = (e) => {
        const msg = e.data;
        this.workerBusy = false;
        if (!msg || msg.reqId !== this.workerReqId) return;
        const msgRev = msg.rev ?? this.boardRev;
        if (msgRev !== this.boardRev) return;
        if (msg.ok) {
          this._applyMergedVerify(msgRev, msg);
          if (this.pendingShareRev === this.boardRev && this.lastVerifyRev === this.boardRev) {
            this.pendingShareRev = -1;
            this._finalizeShare();
          }
        }
      };
      this.worker.onerror = () => {
        this.workerBusy = false;
        this.worker = null;
      };
    } catch {
      this.workerBusy = false;
      this.worker = null;
    }
  }

  _cancelPendingWorker() {
    this.workerReqId++;
    this.pendingShareRev = -1;
    if (this.verifyDebounce) {
      window.clearTimeout(this.verifyDebounce);
      this.verifyDebounce = null;
    }
    if (this.worker && this.workerBusy) {
      this.worker.terminate();
      this._initWorker();
    }
  }

  _postToWorker(payload) {
    if (this.worker && this.workerBusy) {
      // Cancel stale in-flight verification immediately so the latest edit never waits in a backlog!
      this.worker.terminate();
      this._initWorker();
    }
    if (!this.worker) return false;
    this.workerBusy = true;
    this.worker.postMessage(payload);
    return true;
  }

  get activeTool() {
    return STUDIO_TOOLS[this.activeToolIdx] || STUDIO_TOOLS[0];
  }

  _snapshot() {
    return {
      width: this.width,
      height: this.height,
      spools: this.spools,
      chapter: this.chapter,
      customName: this.customName,
      goalLocked: this.goalLocked,
      grid: this.grid.map((r) => [...r]),
      piles: Array.from(this.piles),
      girders: Array.from(this.girders.entries()),
      entities: this.entities.map((e) => ({ ...e })),
      initialPleats: this.initialPleats.map((p) => ({ ...p })),
    };
  }

  _restore(snap) {
    this.width = snap.width;
    this.height = snap.height;
    this.spools = snap.spools;
    this.chapter = snap.chapter;
    this.customName = snap.customName || '';
    this.goalLocked = snap.goalLocked;
    this.grid = snap.grid.map((r) => [...r]);
    this.piles = new Set(snap.piles);
    this.girders = new Map(snap.girders);
    this.entities = snap.entities.map((e) => ({ ...e }));
    this.initialPleats = snap.initialPleats.map((p) => ({ ...p }));
    this._syncControlsFromState();
  }

  _pushUndo() {
    this.undoStack.push(this._snapshot());
    if (this.undoStack.length > 30) this.undoStack.shift();
    this.redoStack = [];
    this._syncUndoButtons();
  }

  _syncUndoButtons() {
    if (this.btnUndo) this.btnUndo.disabled = this.undoStack.length === 0;
    if (this.btnRedo) this.btnRedo.disabled = this.redoStack.length === 0;
  }

  _syncControlsFromState() {
    if (this.sizeSelect) {
      const val = `${this.width}x${this.height}`;
      const existingCustom = this.sizeSelect.querySelector('option[data-custom-size="1"]');
      const hasPreset = [...this.sizeSelect.options].some(
        (o) => !o.dataset.customSize && o.value === val
      );
      if (hasPreset) {
        if (existingCustom) existingCustom.remove();
        this.sizeSelect.value = val;
      } else {
        const opt = existingCustom || document.createElement('option');
        opt.dataset.customSize = '1';
        opt.value = val;
        opt.textContent = `${this.width} × ${this.height}`;
        if (!existingCustom) this.sizeSelect.appendChild(opt);
        this.sizeSelect.value = val;
      }
    }
    if (this.spoolsSelect) this.spoolsSelect.value = String(this.spools);
    if (this.themeSelect) this.themeSelect.value = String(this.chapter);
    if (this.nameInput && this.nameInput.value !== this.customName) {
      this.nameInput.value = this.customName;
    }
    if (this.btnFold) this.btnFold.classList.toggle('active', this.foldMode);
    this._syncUndoButtons();
  }

  undo() {
    this.stopDemo(true);
    if (!this.undoStack.length) return;
    this.redoStack.push(this._snapshot());
    this._restore(this.undoStack.pop());
    this._setStatus('');
    this._notifyChanged(true);
  }

  redo() {
    this.stopDemo(true);
    if (!this.redoStack.length) return;
    this.undoStack.push(this._snapshot());
    this._restore(this.redoStack.pop());
    this._setStatus('');
    this._notifyChanged(true);
  }

  resetTemplate(w, h) {
    this.width = w;
    this.height = h;
    this.goalLocked = false;
    this.grid = Array.from({ length: h }, () => Array.from({ length: w }, () => '.'));
    this.piles = new Set();
    this.girders = new Map();
    this.initialPleats = [];
    const midY = Math.floor(h / 2);
    const midX = Math.floor(w / 2);
    for (let y = 0; y < h; y++) this.grid[y][midX] = 'O';
    this.grid[midY][w - 1] = 'X';
    this.entities = [{ type: 'commuter', x: 0, y: midY, dir: 'E' }];
    this._syncControlsFromState();
  }

  /**
   * Non-destructive resize: crops/pads existing tiles, piles, girders, entities & valid initialPleats!
   */
  resizePreserve(newW, newH) {
    if (newW === this.width && newH === this.height) return;
    this._pushUndo();
    const nextGrid = Array.from({ length: newH }, (_, y) =>
      Array.from({ length: newW }, (_, x) => (y < this.height && x < this.width ? this.grid[y][x] : '.'))
    );
    const nextPiles = new Set();
    for (const k of this.piles) {
      const [rx, ry] = k.split(',').map(Number);
      if (rx < newW && ry < newH) nextPiles.add(k);
    }
    const nextGirders = new Map();
    for (const [k, ax] of this.girders.entries()) {
      const [sx, sy] = k.split(',').map(Number);
      if (sx < newW && sy < newH) nextGirders.set(k, ax);
    }
    const nextEntities = this.entities
      .filter((e) => e.x < newW && e.y < newH)
      .map((e) => ({ ...e }));
    const nextPleats = this.initialPleats.filter(
      (p) => p.end <= (p.axis === 'x' ? newW : newH)
    );

    this.width = newW;
    this.height = newH;
    this.grid = nextGrid;
    this.piles = nextPiles;
    this.girders = nextGirders;
    this.entities = nextEntities;
    this.initialPleats = nextPleats;
    this._syncControlsFromState();
    this._setStatus('');
    this._notifyChanged(true);
  }

  loadFromDef(def, { preserveHistory = false } = {}) {
    if (!def || !def.grid?.length) return;
    const wasFoldMode = this.foldMode;
    this.height = def.grid.length;
    this.width = def.grid[0].length;
    this.spools = def.spools || 1;
    this.chapter = def.chapter || 1;
    this.customName = def.customName || '';
    this.goalLocked = Boolean(def.goalLocked);
    this.grid = def.grid.map((row) => row.split(''));
    this.piles = new Set((def.piles || def.rivets || []).map(([x, y]) => `${x},${y}`));
    this.girders = new Map();
    for (const st of def.girders || def.staples || []) {
      const axis = Array.isArray(st) ? st[0] : st.axis;
      const sx = Array.isArray(st) ? st[1] : st.x;
      const sy = Array.isArray(st) ? st[2] : st.y;
      if (axis === 'x' || axis === 'y') this.girders.set(`${sx},${sy}`, axis);
    }
    this.entities = (def.entities || [])
      .filter((e) => e && typeof e === 'object')
      .map((e) => ({
        type: normalizeEntityType(e.type),
        x: e.x,
        y: e.y,
        dir: e.dir || 'E',
      }));
    this.initialPleats = (def.initialPleats || []).map((p) => ({
      axis: p.axis,
      start: p.start,
      end: p.end,
    }));
    this.foldMode = false;
    this.boardRev++;
    this._cancelPendingWorker();
    this.pendingShareRev = -1;
    this.playerProof = null;
    this.lastVerify = null;
    this.lastVerifyRev = -1;
    this._pruneInvalidInitialPleats();
    if (Array.isArray(def.proofTrace) && def.proofTrace.length > 0) {
      const check = verifyActionTrace(def, def.proofTrace);
      if (check.valid) {
        const isExactOptimal = Boolean(
          def.parOptimal && (!def.parActions || check.actions <= def.parActions)
        );
        if (!isExactOptimal) {
          this.playerProof = {
            rev: this.boardRev,
            actions: check.actions,
            steps: check.steps,
            stitches: check.stitches,
            snips: check.snips,
            trace: [...def.proofTrace],
          };
        }
        this.lastVerify = {
          solvable: true,
          exhausted: false,
          approximate: false,
          playerProven: !isExactOptimal,
          noStitch: testNoStitch(def),
          minActions: isExactOptimal ? (def.parActions || check.actions) : check.actions,
          minSteps: isExactOptimal ? (def.parSteps ?? check.steps) : check.steps,
          minStitches: isExactOptimal ? (def.parStitches ?? check.stitches) : check.stitches,
          minSnips: check.snips,
          trace: [...def.proofTrace],
        };
        this.lastVerifyRev = this.boardRev;
      }
    }
    if (!preserveHistory) {
      this.undoStack = [];
      this.redoStack = [];
    }
    this._syncControlsFromState();
    if (wasFoldMode) this.callbacks.onFoldModeChanged?.(false);
    this.scheduleLiveVerify();
  }

  toggleFoldMode() {
    this.stopDemo(true);
    this.foldMode = !this.foldMode;
    this._syncControlsFromState();
    this.callbacks.onFoldModeChanged?.(this.foldMode);
  }

  eraseAt(x, y) {
    if (this.isDemoing) this.stopDemo(true);
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    const key = `${x},${y}`;
    const hadTile = this.grid[y][x] !== '.';
    const hadPile = this.piles.has(key);
    const hadGirder = this.girders.has(key);
    const hadEnt = this.entities.some((e) => e.x === x && e.y === y);
    if (!hadTile && !hadPile && !hadGirder && !hadEnt) return;
    this._pushUndo();
    this.grid[y][x] = '.';
    this.piles.delete(key);
    this.girders.delete(key);
    this.entities = this.entities.filter((e) => !(e.x === x && e.y === y));
    this._setStatus('');
    this._notifyChanged(false, x, y);
  }

  shiftBoard(dx, dy) {
    if (this.isDemoing) this.stopDemo(true);
    if (!dx && !dy) return;
    this._pushUndo();
    const nextGrid = Array.from({ length: this.height }, () =>
      Array.from({ length: this.width }, () => '.')
    );
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) {
          nextGrid[ny][nx] = this.grid[y][x];
        }
      }
    }
    const nextPiles = new Set();
    for (const k of this.piles) {
      const [rx, ry] = k.split(',').map(Number);
      const nx = rx + dx;
      const ny = ry + dy;
      if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) nextPiles.add(`${nx},${ny}`);
    }
    const nextGirders = new Map();
    for (const [k, ax] of this.girders.entries()) {
      const [sx, sy] = k.split(',').map(Number);
      const nx = sx + dx;
      const ny = sy + dy;
      if (nx >= 0 && nx < this.width && ny >= 0 && ny < this.height) nextGirders.set(`${nx},${ny}`, ax);
    }
    this.grid = nextGrid;
    this.piles = nextPiles;
    this.girders = nextGirders;
    this.entities = this.entities
      .map((e) => ({ ...e, x: e.x + dx, y: e.y + dy }))
      .filter((e) => e.x >= 0 && e.x < this.width && e.y >= 0 && e.y < this.height);
    this.initialPleats = this.initialPleats
      .map((p) => {
        const d = p.axis === 'x' ? dx : dy;
        return { ...p, start: p.start + d, end: p.end + d };
      })
      .filter((p) => p.start >= 0 && p.end <= (p.axis === 'x' ? this.width : this.height));
    this._setStatus('');
    this._notifyChanged(false);
  }

  _bindEvents() {
    this.nameInput?.addEventListener('input', () => {
      this.customName = this.nameInput.value.slice(0, 20);
    });
    this.sizeSelect?.addEventListener('change', () => {
      this.stopDemo(false);
      const [w, h] = this.sizeSelect.value.split('x').map(Number);
      this.resizePreserve(w, h);
    });
    this.spoolsSelect?.addEventListener('change', () => {
      this.stopDemo(false);
      this._pushUndo();
      this.spools = Math.min(3, Math.max(1, Number(this.spoolsSelect.value) || 1));
      if (this.initialPleats.length > this.spools) {
        this.initialPleats = this.initialPleats.slice(0, this.spools);
      }
      this._setStatus('');
      this._notifyChanged(true);
    });
    this.themeSelect?.addEventListener('change', () => {
      this.stopDemo(false);
      this.chapter = Number(this.themeSelect.value) || 1;
      this._notifyChanged(true);
    });
    this.btnUndo?.addEventListener('click', () => this.undo());
    this.btnRedo?.addEventListener('click', () => this.redo());
    this.btnFold?.addEventListener('click', () => this.toggleFoldMode());
    this.btnSave?.addEventListener('click', () => this.saveDraft());
    this.btnDrafts?.addEventListener('click', () => {
      this.stopDemo(true);
      this.openDraftsDialog();
    });
    this.btnDraftsClearAll?.addEventListener('click', () => this.clearAllDrafts());
    if (this.draftsDialog && !('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = this.draftsDialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      this.draftsDialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e);
      });
      this.draftsDialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) this.draftsDialog.close();
      });
    }
    this.btnSol?.addEventListener('click', () => this.showSolutionTrace());
    this.btnClear?.addEventListener('click', () => {
      this.stopDemo(false);
      this._pushUndo();
      this.resetTemplate(this.width, this.height);
      this._setStatus('');
      this._notifyChanged(true);
    });
    this.templateSelect?.addEventListener('change', () => {
      const val = this.templateSelect.value;
      if (!val) return;
      if (val.startsWith('lvl:')) {
        this.stopDemo(false);
        const id = val.slice('lvl:'.length);
        const found = LEVELS.find((l) => l.id === id);
        if (found) {
          this._pushUndo();
          this.loadFromDef(found, { preserveHistory: true });
          this.callbacks.onBoardChanged?.(this.buildLevelDef(), true, 0, 0);
        }
      }
      this.templateSelect.value = '';
    });
    this.btnPlay?.addEventListener('click', () => {
      this.verifyAndRun('play');
    });
    this.btnShare?.addEventListener('click', () => {
      this.verifyAndRun('share');
    });
    this.btnExit?.addEventListener('click', () => {
      this.cleanupOnExit();
      this.callbacks.onExit?.();
    });
    // Smooth horizontal wheel scroll on desktop palette strip
    this.paletteEl?.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          this.paletteEl.scrollLeft += e.deltaY;
        }
      },
      { passive: false }
    );
  }

  setThumbnails(thumbs) {
    if (this.thumbnails === thumbs) return;
    this.thumbnails = thumbs || {};
    this.renderPalette();
  }

  _migrateDraftDef(def) {
    if (!def || typeof def !== 'object') return { def, changed: false };
    let changed = false;
    const next = { ...def };

    if ('rivets' in next) {
      if (!Array.isArray(next.piles)) {
        next.piles = Array.isArray(next.rivets) ? next.rivets : [];
      }
      delete next.rivets;
      changed = true;
    }

    if ('staples' in next) {
      if (!Array.isArray(next.girders)) {
        next.girders = Array.isArray(next.staples) ? next.staples : [];
      }
      delete next.staples;
      changed = true;
    }

    if (Array.isArray(next.entities)) {
      let entsChanged = false;
      const migratedEnts = [];
      for (const e of next.entities) {
        if (!e || typeof e !== 'object') {
          entsChanged = true;
          continue;
        }
        const normType = normalizeEntityType(e.type);
        let nextId = e.id;
        if (typeof e.id === 'string') {
          const m = /^(traveler|bobbin|guard|wolf)(_.*)$/.exec(e.id);
          if (m) nextId = `${normalizeEntityType(m[1])}${m[2]}`;
        }
        if (normType !== e.type || nextId !== e.id) {
          entsChanged = true;
          const out = { ...e, type: normType };
          if (nextId !== undefined) out.id = nextId;
          migratedEnts.push(out);
        } else {
          migratedEnts.push(e);
        }
      }
      if (entsChanged) {
        next.entities = migratedEnts;
        changed = true;
      }
    }

    return { def: changed ? next : def, changed };
  }

  _loadDrafts() {
    try {
      const raw = JSON.parse(localStorage.getItem(DRAFTS_KEY) || '[]');
      if (!Array.isArray(raw)) return [];
      let anyMigrated = false;
      const migrated = [];
      for (const dr of raw) {
        if (!dr || typeof dr !== 'object') {
          anyMigrated = true;
          continue;
        }
        if (!dr.def) {
          migrated.push(dr);
          continue;
        }
        const { def, changed } = this._migrateDraftDef(dr.def);
        if (changed) {
          anyMigrated = true;
          migrated.push({ ...dr, def });
        } else {
          migrated.push(dr);
        }
      }
      if (anyMigrated) {
        try {
          localStorage.setItem(DRAFTS_KEY, JSON.stringify(migrated));
        } catch {
          // ignore storage write failures (e.g. private browsing quota)
        }
      }
      return migrated;
    } catch {
      return [];
    }
  }

  _saveDrafts(drafts) {
    try {
      localStorage.setItem(DRAFTS_KEY, JSON.stringify(drafts.slice(0, 12)));
    } catch {
      // ignore
    }
  }

  isDraftsDialogOpen() {
    return Boolean(this.draftsDialog?.open);
  }

  closeDraftsDialog() {
    if (this.draftsDialog?.open) this.draftsDialog.close();
  }

  openDraftsDialog() {
    if (!this.draftsDialog) return;
    this.renderDraftsDialog();
    if (!this.draftsDialog.open) this.draftsDialog.showModal();
  }

  deleteDraft(idx) {
    const dict = this.callbacks.getDict();
    const drafts = this._loadDrafts();
    if (idx < 0 || idx >= drafts.length) return;
    drafts.splice(idx, 1);
    this._saveDrafts(drafts);
    this.renderTemplateOptions();
    this.renderDraftsDialog();
    this._setStatus(dict.studioDraftDeleted || '✓ 已刪除草稿', false, 2400);
  }

  clearAllDrafts() {
    const dict = this.callbacks.getDict();
    const drafts = this._loadDrafts();
    if (!drafts.length) return;
    if (!window.confirm(dict.studioDraftsClearConfirm || '確定要刪除所有已儲存的草稿嗎？')) return;
    this._saveDrafts([]);
    this.renderTemplateOptions();
    this.renderDraftsDialog();
    this._setStatus(dict.studioDraftsCleared || '✓ 已清空所有草稿', false, 2400);
  }

  renderDraftsDialog() {
    if (!this.draftsListEl) return;
    const dict = this.callbacks.getDict();
    const drafts = this._loadDrafts();
    this.draftsListEl.innerHTML = '';

    if (this.btnDraftsClearAll) {
      this.btnDraftsClearAll.classList.toggle('hidden', drafts.length < 2);
    }

    if (drafts.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'drafts-empty';
      empty.textContent = dict.studioDraftsEmpty || '目前沒有已儲存的草稿。';
      this.draftsListEl.appendChild(empty);
      return;
    }

    drafts.forEach((dr, idx) => {
      const row = document.createElement('div');
      row.className = 'draft-row';

      const info = document.createElement('div');
      info.className = 'draft-info';
      const title = document.createElement('div');
      title.className = 'draft-title';
      title.textContent = dr?.label || `#${idx + 1}`;
      info.appendChild(title);

      const actions = document.createElement('div');
      actions.className = 'draft-actions';

      const loadBtn = document.createElement('button');
      loadBtn.type = 'button';
      loadBtn.className = 'craft-btn small-btn';
      loadBtn.textContent = dict.studioDraftLoad || '載入';
      loadBtn.disabled = !dr?.def?.grid?.length;
      loadBtn.addEventListener('click', () => {
        if (dr?.def?.grid?.length) {
          this._pushUndo();
          this.loadFromDef(dr.def, { preserveHistory: true });
          this.callbacks.onBoardChanged?.(this.buildLevelDef(), true, 0, 0);
        }
        this.closeDraftsDialog();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'craft-btn small-btn danger-btn';
      delBtn.textContent = dict.studioDraftDelete || '刪除';
      delBtn.addEventListener('click', () => this.deleteDraft(idx));

      actions.append(loadBtn, delBtn);
      row.append(info, actions);
      this.draftsListEl.appendChild(row);
    });
  }

  saveDraft() {
    const dict = this.callbacks.getDict();
    const def = this.buildLevelDef();
    const drafts = this._loadDrafts();
    const stamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const titlePart = this.customName.trim() ? `${this.customName.trim()} · ` : '';
    const label = `${titlePart}${this.width}×${this.height} · Ch.${this.chapter} (${stamp})`;
    drafts.unshift({ label, def });
    this._saveDrafts(drafts);
    this.renderTemplateOptions();
    this.renderDraftsDialog();
    this._setStatus(dict.studioSavedDraft || '✓ Saved draft!', false, 2400);
  }

  renderTemplateOptions() {
    const dict = this.callbacks.getDict();
    const drafts = this._loadDrafts();

    if (this.btnDrafts) {
      const baseLabel = dict.studioDraftsBtn || '草稿匣';
      this.btnDrafts.textContent = drafts.length > 0 ? `${baseLabel} (${drafts.length})` : baseLabel;
      this.btnDrafts.disabled = false;
    }

    if (!this.templateSelect) return;
    this.templateSelect.innerHTML = '';
    const ph = document.createElement('option');
    ph.value = '';
    ph.textContent = dict.studioTemplatePh || '範本…';
    this.templateSelect.appendChild(ph);

    const rGrp = document.createElement('optgroup');
    rGrp.label = dict.studioRemixGroup || '改編官方關卡';
    for (const lvl of LEVELS) {
      const o = document.createElement('option');
      o.value = `lvl:${lvl.id}`;
      const name = dict.levels?.[lvl.id]?.name || lvl.id;
      o.textContent = `${lvl.id} ${name}`;
      rGrp.appendChild(o);
    }
    this.templateSelect.appendChild(rGrp);
  }

  _setStatus(msg, isError = false, duration = 3200) {
    if (!this.statusEl) return;
    if (this.statusTimer) {
      window.clearTimeout(this.statusTimer);
      this.statusTimer = null;
    }
    this.statusEl.textContent = msg;
    this.statusEl.classList.toggle('hidden', !msg);
    this.statusEl.classList.toggle('error', isError);
    if (msg && duration > 0) {
      this.statusTimer = window.setTimeout(() => {
        this.statusEl?.classList.add('hidden');
        this.statusTimer = null;
      }, duration);
    }
  }

  _notifyChanged(fullReload, x = 0, y = 0) {
    this.boardRev++;
    this._cancelPendingWorker();
    this.playerProof = null;
    this.lastVerify = null;
    this.lastVerifyRev = -1;
    this._pruneInvalidInitialPleats();
    this.callbacks.onBoardChanged?.(this.buildLevelDef(), fullReload, x, y);
    this.scheduleLiveVerify();
  }

  _pruneInvalidInitialPleats() {
    if (!this.initialPleats.length) return;
    const baseDef = this.buildLevelDef();
    baseDef.initialPleats = [];
    const st = createLevelState(baseDef);
    const valid = [];
    for (const p of this.initialPleats) {
      const chk = validatePleat(st, p.axis, p.start, p.end);
      if (chk.ok) {
        st.pleats.push({ id: st.nextPleatId++, axis: p.axis, start: chk.start, end: chk.end });
        valid.push({ axis: p.axis, start: chk.start, end: chk.end });
      }
    }
    this.initialPleats = valid;
  }

  addInitialPleat(axis, rawA, rawB) {
    const def = this.buildLevelDef();
    const st = createLevelState(def);
    const chk = validatePleat(st, axis, rawA, rawB);
    if (!chk.ok) return chk;
    this._pushUndo();
    this.initialPleats.push({ axis, start: chk.start, end: chk.end });
    this._notifyChanged(false);
    return { ok: true };
  }

  removeInitialPleatByIndex(idx) {
    if (idx < 0 || idx >= this.initialPleats.length) return;
    this._pushUndo();
    this.initialPleats.splice(idx, 1);
    this._notifyChanged(false);
  }

  cycleTool(delta) {
    this.stopDemo(true);
    this.activeToolIdx = (this.activeToolIdx + delta + STUDIO_TOOLS.length) % STUDIO_TOOLS.length;
    const tool = this.activeTool;
    if (this.activeCategory !== 'all' && tool.cat !== this.activeCategory) {
      this.activeCategory = tool.cat;
    }
    this.renderPalette();
    try {
      this.paletteEl.querySelector('.studio-tool.active')?.scrollIntoView({
        inline: 'nearest',
        block: 'nearest',
      });
    } catch {
      // ignore
    }
  }

  paintAt(x, y, isDrag = false) {
    if (this.isDemoing) this.stopDemo(true);
    if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
    if (!isDrag) this._strokePushed = false;
    const ensureStrokeUndo = () => {
      if (!this._strokePushed) {
        this._pushUndo();
        this._strokePushed = true;
      }
    };
    const tool = this.activeTool;
    const key = `${x},${y}`;

    if (tool.kind === 'tile') {
      const hasBlockedEnt =
        INVALID_ENTITY_TILES.has(tool.val) &&
        this.entities.some((e) => e.x === x && e.y === y);
      if (this.grid[y][x] === tool.val && !hasBlockedEnt) return;
      ensureStrokeUndo();
      if (tool.val === 'M') {
        // Paired Metro stations: cap at 2 stations (replace earliest M if placing a 3rd)
        const existingMetros = [];
        for (let my = 0; my < this.height; my++) {
          for (let mx = 0; mx < this.width; mx++) {
            if (this.grid[my][mx] === 'M') existingMetros.push([mx, my]);
          }
        }
        if (existingMetros.length >= 2) {
          const [ox, oy] = existingMetros[0];
          this.grid[oy][ox] = '.';
        }
      }
      this.grid[y][x] = tool.val;
      if (INVALID_ENTITY_TILES.has(tool.val)) {
        // Automatically clear any entity standing on newly painted obstacle/hazard/pit tiles
        this.entities = this.entities.filter((e) => !(e.x === x && e.y === y));
      }
    } else if (tool.kind === 'goal') {
      if (this.grid[y][x] === 'X' && this.goalLocked === tool.locked) return;
      ensureStrokeUndo();
      this.grid[y][x] = 'X';
      this.goalLocked = tool.locked;
    } else if (tool.kind === 'signal') {
      if (isDrag) return;
      ensureStrokeUndo();
      const cur = this.grid[y][x];
      this.grid[y][x] = cur === 'T' ? 't' : 'T';
    } else if (tool.kind === 'arrow') {
      if (isDrag) return;
      ensureStrokeUndo();
      const cur = this.grid[y][x];
      const idx = ARROW_CYCLE.indexOf(cur);
      this.grid[y][x] = idx >= 0 ? ARROW_CYCLE[(idx + 1) % ARROW_CYCLE.length] : ARROW_CYCLE[0];
    } else if (tool.kind === 'pile') {
      if (isDrag) return;
      ensureStrokeUndo();
      this.girders.delete(key);
      if (this.piles.has(key)) this.piles.delete(key);
      else this.piles.add(key);
    } else if (tool.kind === 'girder') {
      if (isDrag) return;
      ensureStrokeUndo();
      this.piles.delete(key);
      const cur = this.girders.get(key);
      if (!cur) this.girders.set(key, 'x');
      else if (cur === 'x') this.girders.set(key, 'y');
      else this.girders.delete(key);
    } else if (tool.kind === 'ent_clear') {
      const before = this.entities.length;
      if (before === this.entities.filter((e) => !(e.x === x && e.y === y)).length) return;
      ensureStrokeUndo();
      this.entities = this.entities.filter((e) => !(e.x === x && e.y === y));
    } else if (tool.kind === 'ent') {
      if (isDrag) return;
      if (INVALID_ENTITY_TILES.has(this.grid[y][x])) {
        const dict = this.callbacks.getDict();
        this._setStatus(
          dict.studioErrInvalidEntTile || '無法將物件放在建築、路障、平交道或危險地形上！',
          true,
          2600
        );
        return;
      }
      ensureStrokeUndo();
      const existing = this.entities.find((e) => e.x === x && e.y === y && e.type === tool.val);
      if (existing) {
        if (tool.val !== 'crate') {
          existing.dir = DIR_CYCLE[(DIR_CYCLE.indexOf(existing.dir) + 1) % DIR_CYCLE.length];
        }
      } else {
        if (tool.val === 'commuter') {
          // Support up to 2 Twin Commuters!
          const curCommuters = this.entities.filter((e) => e.type === 'commuter');
          if (curCommuters.length >= 2) {
            const oldest = curCommuters[0];
            this.entities = this.entities.filter((e) => e !== oldest);
          }
        }
        this.entities = this.entities.filter((e) => !(e.x === x && e.y === y));
        this.entities.push({ type: tool.val, x, y, dir: 'E' });
      }
    }

    this._setStatus('');
    this._notifyChanged(false, x, y);
  }

  buildLevelDef() {
    const gridRows = this.grid.map((row) => row.join(''));
    const piles = Array.from(this.piles).map((k) => k.split(',').map(Number));
    const girders = Array.from(this.girders.entries()).map(([k, axis]) => {
      const [x, y] = k.split(',').map(Number);
      return { axis, x, y };
    });
    const trimmedName = this.customName.trim();
    const freshVerify = this.lastVerifyRev === this.boardRev && this.lastVerify?.solvable ? this.lastVerify : null;
    const isExactOptimal = Boolean(freshVerify && !freshVerify.approximate && !freshVerify.playerProven);
    return {
      id: 'CUSTOM',
      customName: trimmedName || undefined,
      chapter: this.chapter,
      spools: this.spools,
      parActions: freshVerify ? Math.max(1, freshVerify.minActions || 1) : 8,
      parSteps: freshVerify ? Math.max(1, freshVerify.minSteps || 1) : 6,
      parStitches: freshVerify ? Math.max(1, freshVerify.minStitches || 1) : Math.max(1, this.spools),
      parOptimal: isExactOptimal,
      proofTrace: freshVerify?.trace?.length ? [...freshVerify.trace] : undefined,
      proofVerified: Boolean(freshVerify?.trace?.length),
      goalLocked: this.goalLocked,
      grid: gridRows,
      piles,
      girders,
      entities: this.entities.map((e, i) => ({ id: `${e.type}_${i}`, ...e })),
      initialPleats: this.initialPleats.map((p) => ({ ...p })),
    };
  }

  _applyMergedVerify(rev, msg) {
    const proof = this.playerProof && this.playerProof.rev === rev ? this.playerProof : null;
    if (
      proof &&
      (!msg.solvable ||
        (msg.minActions ?? Infinity) > proof.actions ||
        (msg.approximate && msg.minActions === proof.actions))
    ) {
      this.lastVerify = {
        solvable: true,
        exhausted: false,
        approximate: false,
        playerProven: true,
        noStitch: msg.noStitch,
        minActions: proof.actions,
        minSteps: proof.steps,
        minStitches: proof.stitches,
        minSnips: proof.snips,
        trace: [...proof.trace],
      };
    } else {
      this.lastVerify = msg;
    }
    this.lastVerifyRev = rev;
    this._renderVerifyBadge();
  }

  scheduleLiveVerify() {
    if (this.verifyDebounce) window.clearTimeout(this.verifyDebounce);
    const dict = this.callbacks.getDict();
    const def = this.buildLevelDef();
    const rev = this.boardRev;
    if (!def.entities.some((e) => e.type === 'commuter')) {
      this.lastVerify = { solvable: false, missing: 'commuter' };
      this.lastVerifyRev = rev;
      this._renderVerifyBadge();
      return;
    }
    if (!def.grid.some((r) => r.includes('X'))) {
      this.lastVerify = { solvable: false, missing: 'goal' };
      this.lastVerifyRev = rev;
      this._renderVerifyBadge();
      return;
    }
    // Exact-optimal already verified for this exact revision (e.g. returning from Playtest): preserve immediately!
    if (
      this.lastVerifyRev === rev &&
      this.lastVerify?.solvable &&
      !this.lastVerify.approximate &&
      !this.lastVerify.playerProven
    ) {
      this._renderVerifyBadge();
      return;
    }
    // If we have a player proof for this exact revision, show its ✓ 自證 badge immediately
    // while still letting the background Worker try to prove exact optimal or find a shorter solution!
    const hasActiveProof = Boolean(
      this.playerProof && this.playerProof.rev === rev && this.lastVerifyRev === rev && this.lastVerify?.solvable
    );
    if (hasActiveProof) {
      this._renderVerifyBadge();
    } else {
      if (this.verifyBadgeEl) {
        this.verifyBadgeEl.textContent = dict.studioVerifying || '⏳ 驗解中…';
        this.verifyBadgeEl.className = 'studio-verify-badge pending';
      }
      if (this.btnSol) this.btnSol.disabled = true;
    }
    this.verifyDebounce = window.setTimeout(() => {
      const reqId = ++this.workerReqId;
      if (this._postToWorker({ reqId, rev, def })) {
        return;
      } else {
        const noStitch = testNoStitch(def);
        const res = findProgressiveHint(createLevelState(def), {
          maxVisited: 80000,
          maxTimeMs: 450,
          allowApproxFallback: true,
          mode: 'min_actions',
          recordTrace: true,
        });
        this._applyMergedVerify(rev, {
          solvable: res.solvable,
          exhausted: Boolean(res.exhausted),
          approximate: Boolean(res.approximate),
          noStitch,
          minActions: res.minActionsRemaining,
          minSteps: res.minStepsRemaining,
          minStitches: res.stitchesUsed,
          minSnips: res.snipsUsed,
          trace: res.trace || [],
        });
      }
    }, 220);
  }

  _renderVerifyBadge() {
    if (!this.verifyBadgeEl) return;
    const dict = this.callbacks.getDict();
    const v = this.lastVerify;
    if (!v || this.lastVerifyRev !== this.boardRev) {
      this.verifyBadgeEl.textContent = dict.studioVerifying || '⏳ 驗解中…';
      this.verifyBadgeEl.className = 'studio-verify-badge pending';
      this.verifyBadgeEl.title = '';
      if (this.btnSol) this.btnSol.disabled = true;
      return;
    }
    if (v.missing === 'commuter') {
      this.verifyBadgeEl.textContent = dict.studioBadgeNoHero || '✕ 缺行人';
      this.verifyBadgeEl.className = 'studio-verify-badge bad';
      this.verifyBadgeEl.title = '';
    } else if (v.missing === 'goal') {
      this.verifyBadgeEl.textContent = dict.studioBadgeNoGoal || '✕ 缺車站';
      this.verifyBadgeEl.className = 'studio-verify-badge bad';
      this.verifyBadgeEl.title = '';
    } else if (!v.solvable) {
      this.verifyBadgeEl.textContent = v.exhausted
        ? dict.studioBadgeComplex || '⋯ 佈局複雜'
        : dict.studioBadgeUnsolvable || '✕ 無解';
      this.verifyBadgeEl.className = 'studio-verify-badge bad';
      this.verifyBadgeEl.title = '';
    } else if (v.noStitch?.wonWithoutStitch) {
      this.verifyBadgeEl.textContent = dict.studioBadgeCheese || '⚠ 可 0 摺過關';
      this.verifyBadgeEl.className = 'studio-verify-badge warn';
      this.verifyBadgeEl.title = '';
    } else {
      const totalAct = v.minActions ?? (v.minStitches || 0) + (v.minSnips || 0) + (v.minSteps || 0);
      if (v.playerProven) {
        this.verifyBadgeEl.textContent = dict.studioBadgeProvenFmt
          ? dict.studioBadgeProvenFmt(totalAct)
          : `✓ 自證 ${totalAct} 操作`;
        this.verifyBadgeEl.title = dict.studioBadgeProvenTitle || '已由玩家親自過關驗證（分享連結會自動附帶過關路徑）';
      } else if (v.approximate) {
        this.verifyBadgeEl.textContent = dict.studioBadgeApproxFmt
          ? dict.studioBadgeApproxFmt(totalAct)
          : `✓ ~${totalAct} 操作`;
        this.verifyBadgeEl.title = dict.studioBadgeApproxTitle || '已找到合法解（盤面極複雜，可能仍有更少操作解法）';
      } else {
        this.verifyBadgeEl.textContent = dict.studioBadgeOkFmt
          ? dict.studioBadgeOkFmt(totalAct, v.minStitches, v.minSnips || 0, v.minSteps)
          : `✓ ${totalAct} 操作`;
        this.verifyBadgeEl.title = '';
      }
      this.verifyBadgeEl.className = 'studio-verify-badge ok';
    }
    if (this.btnSol) this.btnSol.disabled = !(this.lastVerifyRev === this.boardRev && v.solvable && v.trace?.length);
  }

  _parseTraceToken(tok) {
    if (tok === 'STEP') return { type: 'step' };
    const m = /^(STITCH|SNIP)\((x|y):(\d+)-(\d+)\)$/.exec(tok);
    if (!m) return null;
    return {
      type: m[1] === 'STITCH' ? 'stitch' : 'snip',
      axis: m[2],
      start: Number(m[3]),
      end: Number(m[4]),
    };
  }

  _formatSingleAction(act, dict) {
    if (act.type === 'stitch') return dict.studioFmtStitch(act.axis, act.start, act.end);
    if (act.type === 'snip') return dict.studioFmtSnip(act.axis, act.start, act.end);
    return dict.studioFmtSteps(1);
  }

  _formatGroupedTrace(actions, dict) {
    const parts = [];
    let stepRun = 0;
    const flushSteps = () => {
      if (stepRun > 0) {
        parts.push(dict.studioFmtSteps(stepRun));
        stepRun = 0;
      }
    };
    for (const act of actions) {
      if (act.type === 'step') {
        stepRun++;
      } else {
        flushSteps();
        parts.push(this._formatSingleAction(act, dict));
      }
    }
    flushSteps();
    return parts.join(' → ');
  }

  cleanupOnExit() {
    this.stopDemo(false, { clearStatus: true });
    this._cancelPendingWorker();
    this._setStatus('');
  }

  stopDemo(restoreBoard = true, { clearStatus = true } = {}) {
    if (this.demoTimer) {
      window.clearTimeout(this.demoTimer);
      this.demoTimer = null;
    }
    if (!this.isDemoing) return;
    this.isDemoing = false;
    const dict = this.callbacks.getDict();
    if (this.btnSol) {
      this.btnSol.textContent = dict.studioSol || '示範解法';
      this.btnSol.classList.remove('active');
    }
    if (clearStatus) {
      this._setStatus('');
    }
    this.callbacks.onDemoStopAudio?.();
    if (restoreBoard) {
      this.callbacks.onDemoEnd?.(this.buildLevelDef());
    }
  }

  showSolutionTrace() {
    const dict = this.callbacks.getDict();
    if (this.isDemoing) {
      this.stopDemo(true);
      return;
    }
    if (this.lastVerifyRev !== this.boardRev || !this.lastVerify?.solvable || !this.lastVerify.trace?.length) {
      this._setStatus(dict.studioErrUnsolvable, true);
      return;
    }
    const actions = this.lastVerify.trace.map((t) => this._parseTraceToken(t)).filter(Boolean);
    if (!actions.length) return;
    const summaryText = `${dict.studioSolutionPrefix || '參考解法：'}${this._formatGroupedTrace(actions, dict)}`;

    // Live 3D animated solution walkthrough right on the miniature city!
    this.isDemoing = true;
    if (this.btnSol) {
      this.btnSol.textContent = dict.studioSolStop || '■ 停止';
      this.btnSol.classList.add('active');
    }

    const def = this.buildLevelDef();
    let sim = createLevelState(def);
    this.callbacks.onDemoStart?.(sim, def.chapter);
    this._setStatus(summaryText, false, 0);

    let stepIdx = 0;
    const runNext = () => {
      if (!this.isDemoing) return;
      if (stepIdx >= actions.length) {
        this._setStatus(summaryText, false, 5200);
        this.demoTimer = window.setTimeout(() => {
          this.stopDemo(true, { clearStatus: false });
        }, 1200);
        return;
      }
      const act = actions[stepIdx];
      let nextSim = sim;
      if (act.type === 'stitch') {
        const res = applyStitch(sim, act.axis, act.start, act.end);
        if (res.ok) nextSim = res.state;
      } else if (act.type === 'snip') {
        const pleat = sim.pleats.find(
          (p) => p.axis === act.axis && p.start === act.start && p.end === act.end
        );
        if (pleat) {
          const res = applySnip(sim, pleat.id);
          if (res.ok) nextSim = res.state;
        }
      } else if (act.type === 'step') {
        nextSim = applyStep(sim);
      }
      sim = nextSim;
      stepIdx++;
      const stepLabel = this._formatSingleAction(act, dict);
      this._setStatus(dict.studioDemoStepFmt(stepIdx, actions.length, stepLabel), false, 0);
      this.callbacks.onDemoStep?.(sim);
      const delay = act.type === 'step' ? 560 : 720;
      this.demoTimer = window.setTimeout(runNext, delay);
    };
    this.demoTimer = window.setTimeout(runNext, 420);
  }

  _finalizeShare() {
    const dict = this.callbacks.getDict();
    const v = this.lastVerify;
    const def = this.buildLevelDef();
    if (!v?.solvable) {
      this._setStatus(v?.exhausted ? dict.studioErrTooComplex : dict.studioErrUnsolvable, true);
      return;
    }
    def.parActions = Math.max(
      1,
      v.minActions || (v.minStitches || 0) + (v.minSnips || 0) + (v.minSteps || 0) || 1
    );
    def.parSteps = Math.max(1, v.minSteps || 1);
    def.parStitches = Math.max(1, v.minStitches || 1);
    def.parOptimal = Boolean(!v.approximate && !v.playerProven);
    if (Array.isArray(v.trace) && v.trace.length > 0) {
      def.proofTrace = [...v.trace];
    }
    const code = encodeCustomLevel(def);
    const shareUrl = `${window.location.origin}${window.location.pathname}#custom=${code}`;
    window.history.replaceState(null, '', `#custom=${code}`);
    const warnSuffix = v.noStitch?.wonWithoutStitch ? ` (${dict.studioBadgeCheese || '⚠ 0 摺可過'})` : '';
    const parLabel = !def.parOptimal ? `~${def.parActions}` : `${def.parActions}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).then(
        () => this._setStatus(`${dict.studioCopiedFmt(parLabel)}${warnSuffix}`, false),
        () => this._setStatus(`${dict.studioUrlReadyFmt(parLabel)}${warnSuffix}`, false)
      );
    } else {
      this._setStatus(`${dict.studioUrlReadyFmt(parLabel)}${warnSuffix}`, false);
    }
  }

  verifyAndRun(mode) {
    this.stopDemo(mode !== 'play', { clearStatus: true });
    const dict = this.callbacks.getDict();
    const def = this.buildLevelDef();
    if (!def.entities.some((e) => e.type === 'commuter')) {
      this._setStatus(dict.studioErrNoCommuter, true);
      return;
    }
    if (!def.grid.some((r) => r.includes('X'))) {
      this._setStatus(dict.studioErrNoGoal, true);
      return;
    }

    const hasFreshVerify = this.lastVerifyRev === this.boardRev && this.lastVerify;

    // PLAYTEST: NEVER freeze the UI thread, and ALWAYS allow immediate free-playtest
    // even on super-dense/complex layouts that exceed auto-solver budgets!
    if (mode === 'play') {
      this._cancelPendingWorker();
      if (hasFreshVerify && this.lastVerify.solvable) {
        def.parActions = Math.max(
          1,
          this.lastVerify.minActions ||
            (this.lastVerify.minStitches || 0) + (this.lastVerify.minSnips || 0) + (this.lastVerify.minSteps || 0) ||
            1
        );
        def.parSteps = Math.max(1, this.lastVerify.minSteps || 1);
        def.parStitches = Math.max(1, this.lastVerify.minStitches || 1);
        def.parOptimal = Boolean(!this.lastVerify.approximate && !this.lastVerify.playerProven);
        def.unverified = false;
      } else {
        def.parActions = Math.max(8, this.width + this.height + 2);
        def.parSteps = Math.max(6, this.width + this.height);
        def.parStitches = Math.max(1, this.spools);
        def.parOptimal = false;
        def.unverified = true;
      }
      const code = encodeCustomLevel(def);
      const shareUrl = `${window.location.origin}${window.location.pathname}#custom=${code}`;
      this._setStatus('');
      this.callbacks.onPlayCustom?.(def, shareUrl);
      return;
    }

    // SHARE: reuse fresh off-thread worker verification (0ms), or run asynchronously in worker!
    if (hasFreshVerify) {
      this._finalizeShare();
      return;
    }

    if (this.worker) {
      if (this.verifyDebounce) {
        window.clearTimeout(this.verifyDebounce);
        this.verifyDebounce = null;
      }
      this.pendingShareRev = this.boardRev;
      this._setStatus(dict.studioVerifying || '⋯ 驗解中…', false, 6500);
      const reqId = ++this.workerReqId;
      this._postToWorker({ reqId, rev: this.boardRev, def });
      return;
    }

    // Fallback when Worker is unavailable (strict 400ms wall-clock cap so UI never freezes)
    const noStitch = testNoStitch(def);
    const res = findProgressiveHint(createLevelState(def), {
      maxVisited: 85000,
      maxTimeMs: 450,
      allowApproxFallback: true,
      mode: 'min_actions',
      recordTrace: true,
    });
    this._applyMergedVerify(this.boardRev, {
      solvable: res.solvable,
      exhausted: Boolean(res.exhausted),
      approximate: Boolean(res.approximate),
      noStitch,
      minActions: res.minActionsRemaining,
      minSteps: res.minStepsRemaining,
      minStitches: res.stitchesUsed,
      minSnips: res.snipsUsed,
      trace: res.trace || [],
    });
    this._finalizeShare();
  }

  renderPalette() {
    const dict = this.callbacks.getDict();
    if (this.nameInput) {
      this.nameInput.placeholder = dict.studioNamePh || '關卡名稱…';
    }

    if (this.catTabsEl) {
      this.catTabsEl.innerHTML = '';
      for (const cat of STUDIO_CATEGORIES) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `studio-cat-tab${cat === this.activeCategory ? ' active' : ''}`;
        btn.setAttribute('role', 'tab');
        btn.setAttribute('aria-selected', String(cat === this.activeCategory));
        btn.textContent = dict.studioCats?.[cat] || cat;
        btn.addEventListener('click', () => {
          this.activeCategory = cat;
          this.renderPalette();
          if (this.paletteEl) this.paletteEl.scrollLeft = 0;
        });
        this.catTabsEl.appendChild(btn);
      }
    }

    this.paletteEl.innerHTML = '';
    STUDIO_TOOLS.forEach((tool, idx) => {
      if (this.activeCategory !== 'all' && tool.cat !== this.activeCategory) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `studio-tool${idx === this.activeToolIdx ? ' active' : ''}`;
      const label = dict.studioTools?.[tool.id] || tool.id;
      const thumbSrc = this.thumbnails[tool.id];
      if (thumbSrc) {
        const img = document.createElement('img');
        img.className = 'studio-tool-thumb';
        img.src = thumbSrc;
        img.alt = '';
        img.draggable = false;
        btn.appendChild(img);
      }
      const span = document.createElement('span');
      span.className = 'studio-tool-label';
      span.textContent = label;
      btn.appendChild(span);
      btn.addEventListener('click', () => {
        this.stopDemo(true);
        this.activeToolIdx = idx;
        if (this.foldMode) {
          this.foldMode = false;
          this._syncControlsFromState();
          this.callbacks.onFoldModeChanged?.(false);
        }
        this.renderPalette();
      });
      this.paletteEl.appendChild(btn);
    });
    this.renderTemplateOptions();
    this._renderVerifyBadge();
  }
}
