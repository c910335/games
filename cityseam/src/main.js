/**
 * Cityseam — Main Application Controller (v2.0 Master Craft Edition)
 * Orchestrates deterministic engine, Undo/Redo, 2× Victory Replay, Three.js 3D Cloth Stage,
 * Lookahead 5-Chapter Web Audio + Mobile Haptics, 3-Tier De-Spoilered Smart Hints,
 * Daily City Studio Mode, Dual-Par Mastery, Live 3D Creator Studio (with Pre-Sewn Pleats),
 * Sequential Level Unlock, ZH-Hant/EN/JA localization, KB+M / Touch / Gamepad.
 */
import {
  createLevelState,
  cloneState,
  applyStitch,
  applySnip,
  applyStep,
  getTotalActions,
  computeStepPreview,
  findProgressiveHint,
  encodeCustomLevel,
  decodeCustomLevel,
  verifyActionTrace,
} from './engine.js';
import { LEVELS, CHAPTERS } from './levels.js';
import { generateDailyLevel, getDailyDateInfo, computeDailyStreak } from './daily.js';
import { CityseamStage3D, SPOOL_PALETTE } from './stage3d.js';
import { CityseamAudio } from './audio.js';
import { CityStudio3D } from './studio.js';
import { STRINGS, LANG_ORDER } from './i18n.js';

const SETTINGS_KEY = 'cityseam_settings_v1';
const HUB_LANG_KEY = 'games_hub_lang_v1';
const SITE_LANG_KEY = 'site-lang';
const PROGRESS_KEY = 'cityseam_progress_v1';

// ==================== PERSISTENCE ====================

let hasExplicitLang = false;

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function isValidLang(v) {
  return typeof v === 'string' && LANG_ORDER.includes(v);
}

function detectBrowserLang() {
  try {
    const nav = (navigator.language || navigator.languages?.[0] || '').toLowerCase();
    if (nav.startsWith('ja')) return 'ja';
    if (nav.startsWith('en')) return 'en';
  } catch {
    // ignore
  }
  return 'zh-Hant';
}

function resolvePreferredLang() {
  hasExplicitLang = false;
  const fallbackLang = detectBrowserLang();
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      try {
        const saved = JSON.parse(raw);
        if (isPlainObject(saved) && isValidLang(saved.lang)) {
          hasExplicitLang = true;
          return saved.lang;
        }
      } catch {
        // ignore malformed settings JSON and fall through to hub/site fallback
      }
    }
    const hubLang = localStorage.getItem(HUB_LANG_KEY);
    if (isValidLang(hubLang)) return hubLang;
    const siteLang = localStorage.getItem(SITE_LANG_KEY);
    if (isValidLang(siteLang)) return siteLang;
  } catch {
    // ignore
  }
  return fallbackLang;
}

function clampPercent(v, fallback) {
  if (typeof v !== 'number' && (typeof v !== 'string' || v.trim() === '')) return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : fallback;
}

function sanitizeNonNegInt(v) {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.round(v) : null;
}

function loadSettings() {
  const lang = resolvePreferredLang();
  const defaults = {
    lang,
    bgm: true,
    bgmVol: 55,
    sfx: true,
    sfxVol: 85,
    reducedMotion: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || false,
  };
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (isPlainObject(raw)) {
      return {
        lang,
        bgm: typeof raw.bgm === 'boolean' ? raw.bgm : defaults.bgm,
        bgmVol: clampPercent(raw.bgmVol, defaults.bgmVol),
        sfx: typeof raw.sfx === 'boolean' ? raw.sfx : defaults.sfx,
        sfxVol: clampPercent(raw.sfxVol, defaults.sfxVol),
        reducedMotion:
          typeof raw.reducedMotion === 'boolean' ? raw.reducedMotion : defaults.reducedMotion,
      };
    }
  } catch {
    // ignore
  }
  return defaults;
}

function saveSettings(s, { persistLang = false } = {}) {
  try {
    if (persistLang && isValidLang(s?.lang)) {
      hasExplicitLang = true;
    }
    const toStore = { ...s };
    if (!hasExplicitLang) {
      delete toStore.lang;
    }
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(toStore));
  } catch {
    // ignore
  }
}

function loadProgress() {
  try {
    const raw = JSON.parse(localStorage.getItem(PROGRESS_KEY) || 'null');
    if (!isPlainObject(raw)) return {};
    const out = {};
    for (const [key, val] of Object.entries(raw)) {
      if (key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
      if (!isPlainObject(val)) continue;
      const bestActions = sanitizeNonNegInt(val.bestActions);
      const bestSteps = sanitizeNonNegInt(val.bestSteps);
      const bestStitches = sanitizeNonNegInt(val.bestStitches);
      if (bestActions === null && bestSteps === null) continue;
      const rec = { par: val.par === true };
      if (bestActions !== null) rec.bestActions = bestActions;
      if (bestSteps !== null) rec.bestSteps = bestSteps;
      if (bestStitches !== null) rec.bestStitches = bestStitches;
      out[key] = rec;
    }
    return out;
  } catch {
    // ignore
  }
  return {};
}

function saveProgress(p) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

// ==================== DOM REFS ====================

const canvas = document.getElementById('game-canvas');
const hud = document.getElementById('hud');
const titleScreen = document.getElementById('title-screen');
const resultScreen = document.getElementById('result-screen');
const resultCard = document.getElementById('result-card');
const menuDialog = document.getElementById('menu-dialog');
const studioHud = document.getElementById('studio-hud');

const hudLevelCard = document.getElementById('hud-level-card');
const btnPrevLevel = document.getElementById('btn-prev-level');
const btnNextLevel = document.getElementById('btn-next-level');
const hudChapter = document.getElementById('hud-chapter');
const hudLevelId = document.getElementById('hud-level-id');
const hudLevelName = document.getElementById('hud-level-name');
const hudSpools = document.getElementById('hud-spools');
const hudSteps = document.getElementById('hud-steps');
const hudTip = document.getElementById('hud-tip');
const hudInspector = document.getElementById('hud-inspector');
const hudToast = document.getElementById('hud-toast');
const activePleatsBar = document.getElementById('active-pleats-bar');
const inputHintBar = document.getElementById('input-hint-bar');
const studioInputHint = document.getElementById('studio-input-hint');

const btnUndo = document.getElementById('btn-undo');
const btnRedo = document.getElementById('btn-redo');
const btnSnip = document.getElementById('btn-snip');
const btnStep = document.getElementById('btn-step');
const stepIconEl = btnStep?.querySelector('.dock-icon');
const btnPeek = document.getElementById('btn-peek');
const btnReset = document.getElementById('btn-reset');
const btnBackStudio = document.getElementById('btn-back-studio');
const btnHint = document.getElementById('btn-hint');
const btnLevels = document.getElementById('btn-levels');
const btnMenu = document.getElementById('btn-menu');
const btnZoomReset = document.getElementById('btn-zoom-reset');

const hubBackLink = document.getElementById('hub-back-link');
const dailyPlayBtn = document.getElementById('daily-play-btn');
const studioOpenBtn = document.getElementById('studio-open-btn');
const langBtn = document.getElementById('lang-btn');
const titleMenuBtn = document.getElementById('title-menu-btn');
const primaryPlayBtn = document.getElementById('primary-play-btn');
const chapterTabsEl = document.getElementById('chapter-tabs');
const levelGridEl = document.getElementById('level-grid');

const resBadge = document.getElementById('result-badge');
const resLevelId = document.getElementById('result-level-id');
const resLevelName = document.getElementById('result-level-name');
const resTitle = document.getElementById('result-title');
const resSub = document.getElementById('result-sub');
const resUnlock = document.getElementById('result-unlock');
const resStats = document.getElementById('result-stats');
const resShareMsg = document.getElementById('result-share-msg');
const resShareCard = document.getElementById('result-share-card');
const resShareImg = document.getElementById('result-share-img');
const resCopyImgBtn = document.getElementById('res-copy-img-btn');
const resCopyTextBtn = document.getElementById('res-copy-text-btn');
const resDownloadImgBtn = document.getElementById('res-download-img-btn');
const resUndoBtn = document.getElementById('res-undo-btn');
const resNextBtn = document.getElementById('res-next-btn');
const resShareDailyBtn = document.getElementById('res-share-daily-btn');
const resShareCustomBtn = document.getElementById('res-share-custom-btn');
const resWatchBtn = document.getElementById('res-watch-btn');
const resEditBtn = document.getElementById('res-edit-btn');
const resReplayBtn = document.getElementById('res-replay-btn');
const resLevelsBtn = document.getElementById('res-levels-btn');

const tabRules = document.getElementById('tab-rules');
const tabSettings = document.getElementById('tab-settings');
const tabChangelog = document.getElementById('tab-changelog');
const panelRules = document.getElementById('panel-rules');
const panelSettings = document.getElementById('panel-settings');
const panelChangelog = document.getElementById('panel-changelog');
const changelogIntro = document.getElementById('changelog-intro');
const setLang = document.getElementById('set-lang');
const setBgm = document.getElementById('set-bgm');
const setBgmVol = document.getElementById('set-bgm-vol');
const valBgmVol = document.getElementById('val-bgm-vol');
const setSfx = document.getElementById('set-sfx');
const setSfxVol = document.getElementById('set-sfx-vol');
const valSfxVol = document.getElementById('val-sfx-vol');
const setReduced = document.getElementById('set-reduced');
const btnResetProgress = document.getElementById('btn-reset-progress');
const btnDialogLevels = document.getElementById('btn-dialog-levels');
const btnDialogRestart = document.getElementById('btn-dialog-restart');
const btnDialogClose = document.getElementById('btn-dialog-close');
const dialogHubLink = document.getElementById('dialog-hub-link');

// ==================== APP STATE ====================

const settings = loadSettings();
let progress = loadProgress();
const audio = new CityseamAudio();
audio.setSettings({
  bgmEnabled: settings.bgm,
  bgmVol: settings.bgmVol / 100,
  sfxEnabled: settings.sfx,
  sfxVol: settings.sfxVol / 100,
  reducedMotion: settings.reducedMotion,
});

let screenMode = 'title'; // 'title' | 'playing' | 'result' | 'studio'
let activeChapterTab = 1;
let currentLevelIdx = 0;
let selectedTitleLevelIdx = 0;
let customLevelDef = null; // non-null when playing Studio / #custom= puzzle
let dailyLevelDef = null; // non-null when playing Daily City Studio
let gameState = null;
let undoStack = [];
let redoStack = [];
let actionHistory = [];
let redoActions = [];
let replayFrames = [];
let replayTimer = null;
let replayFinishTimer = null;
let isReplaying = false;
let peekToggle = false;
let tipCollapsedOnMobile = false;
let toastTimer = null;
let inspectorTimer = null;
let endDelayTimer = null;
let prevSpoolText = '';
let prevStepText = '';

// 3-Tier Progressive Hint state (0 = none, 1 = concept, 2 = action/axis, 3 = exact cyan highlight)
let hintTier = 0;
let lastHintStateHash = '';
let cachedHintHash = '';
let cachedHintRes = null;
let hintInFlightHash = '';
let hintPendingActionTier = true;
let hintReqId = 0;
let hintBusyTimer = null;
let hintWorker = null;
let parWorker = null;
let parReqId = 0;
let parInFlightDef = null;
try {
  hintWorker = new Worker(new URL('./solver-worker.js', import.meta.url), { type: 'module' });
  parWorker = new Worker(new URL('./solver-worker.js', import.meta.url), { type: 'module' });
} catch {
  hintWorker = null;
  parWorker = null;
}

// Multi-pleat snip target (for KB/Gamepad)
let targetedPleatIndex = 0;

// Hold-to-Step state
let stepHoldTimer = null;
let stepHoldInterval = null;

// Input modality ('kbm' | 'gamepad' | 'touch')
let inputModality = window.matchMedia?.('(pointer: coarse)').matches ? 'touch' : 'kbm';

// Keyboard / Gamepad cursor state
let cursorAxis = 'x';
let cursorIndex = 0;
let keyboardCursorActive = false;
let lastGpFocusedEl = null;

function t() {
  return isValidLang(settings.lang) ? STRINGS[settings.lang] : STRINGS['zh-Hant'];
}

function getCurrentDef() {
  return customLevelDef || dailyLevelDef || LEVELS[currentLevelIdx];
}

function hasOptimalPar(def) {
  if (!def || def.unverified) return false;
  if (customLevelDef && def === customLevelDef) return Boolean(def.parOptimal);
  return true;
}

function isLevelUnlocked(idx) {
  if (idx <= 0) return true;
  if (idx >= LEVELS.length) return false;
  return Boolean(progress[LEVELS[idx - 1].id]);
}

function isChapterUnlocked(chapterId) {
  const firstIdx = LEVELS.findIndex((l) => l.chapter === chapterId);
  return firstIdx >= 0 && isLevelUnlocked(firstIdx);
}

function setInputModality(mode) {
  if (inputModality === mode) return;
  inputModality = mode;
  updateInputHintBar();
}

function updateInputHintBar() {
  const dict = t();
  const isPad = inputModality === 'gamepad';
  const isTouch = inputModality === 'touch';

  if (isTouch || screenMode !== 'playing') {
    inputHintBar.classList.add('hidden');
    inputHintBar.classList.remove('gamepad-mode');
  } else {
    inputHintBar.textContent = isPad ? dict.hintBarPad : dict.hintBarKbm;
    inputHintBar.classList.remove('hidden');
    inputHintBar.classList.toggle('gamepad-mode', isPad);
  }
  if (studioInputHint) {
    if (isTouch || screenMode !== 'studio') {
      studioInputHint.classList.add('hidden');
      studioInputHint.classList.remove('gamepad-mode');
    } else {
      studioInputHint.textContent = isPad ? dict.hintBarStudioPad : dict.hintBarStudioKbm;
      studioInputHint.classList.remove('hidden');
      studioInputHint.classList.toggle('gamepad-mode', isPad);
    }
  }

  // Auto-switch bottom dock keycap badges, Prev/Next badges, Result Undo & Title Hint!
  const kbdMap = isPad
    ? { undo: 'Y', snip: 'B', step: 'X', peek: 'L3', reset: 'Select' }
    : { undo: 'Z', snip: 'X', step: 'Space', peek: 'P', reset: 'R' };
  for (const [key, label] of Object.entries(kbdMap)) {
    const el = document.getElementById(`kbd-${key}`);
    if (el) {
      el.textContent = label;
      el.classList.toggle('hidden', isTouch);
      el.classList.toggle('gp-badge', isPad);
    }
  }
  const kbdPrev = document.getElementById('kbd-prev');
  const kbdNext = document.getElementById('kbd-next');
  if (kbdPrev) kbdPrev.classList.toggle('hidden', !isPad);
  if (kbdNext) kbdNext.classList.toggle('hidden', !isPad);

  if (btnHint) {
    btnHint.textContent = isPad ? `? ${dict.btnHint} (R3)` : `? ${dict.btnHint}`;
    btnHint.title = isPad ? `${dict.btnHint} (R3)` : `${dict.btnHint} (H)`;
  }
  if (btnUndo) btnUndo.title = `${dict.btnUndo} (${kbdMap.undo})`;
  if (btnSnip) btnSnip.title = `${dict.btnSnip} (${kbdMap.snip})`;
  if (btnStep) btnStep.title = `${dict.btnStep} (${isPad ? 'X / RT' : 'Space'})`;
  if (btnPeek) btnPeek.title = `${dict.btnPeek} (${kbdMap.peek})`;
  if (btnReset) btnReset.title = `${dict.btnReset} (${kbdMap.reset})`;
  if (resUndoBtn) {
    resUndoBtn.textContent = isPad
      ? dict.btnUndoLastPad
      : isTouch
        ? dict.btnUndoLastTouch
        : dict.btnUndoLast;
  }
  const titleHintEl = document.getElementById('title-hint');
  if (titleHintEl) {
    titleHintEl.textContent = isPad ? dict.titleHintPad : dict.titleHint;
  }
}

function clearGpFocus() {
  if (lastGpFocusedEl) {
    lastGpFocusedEl.classList.remove('gp-focus');
    lastGpFocusedEl = null;
  }
}

function gpFocusEl(el) {
  clearGpFocus();
  if (!el || el.disabled) return;
  lastGpFocusedEl = el;
  el.classList.add('gp-focus');
  el.focus();
  try {
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  } catch {
    // ignore
  }
}

let bgmPrimed = false;
function unlockAmbientBgm() {
  if (bgmPrimed) return;
  bgmPrimed = true;
  audio.ensureContext();
  audio.setChapter(screenMode === 'title' ? activeChapterTab : getCurrentDef()?.chapter || 1);
  audio.startBgm();
}

window.addEventListener(
  'pointerdown',
  (e) => {
    clearGpFocus();
    setInputModality(e.pointerType === 'touch' ? 'touch' : 'kbm');
    unlockAmbientBgm();
  },
  { passive: true }
);
window.addEventListener('gamepadconnected', () => {
  setInputModality('gamepad');
});

// ==================== 3D STAGE & CITY STUDIO STUDIO ====================

const stage = new CityseamStage3D(canvas, {
  onSeamSelect(seam) {
    if (isReplaying || (screenMode === 'studio' && studio.isDemoing)) {
      if (seam) stage.selectedSeam = null;
      return;
    }
    audio.ensureContext();
    audio.startBgm();
    if (seam) {
      audio.playPin();
      if (screenMode === 'playing') showToast(t().hintPinStart, 'info', 4000);
    } else if (screenMode === 'playing') {
      hideToast();
    }
    if (screenMode === 'playing') updateHud();
  },
  onRequestStitch(axis, a, b) {
    if (isReplaying || (screenMode === 'studio' && studio.isDemoing)) return;
    if (screenMode === 'studio' && studio.foldMode) {
      const res = studio.addInitialPleat(axis, a, b);
      if (!res.ok) handleRejection(res);
      return;
    }
    if (screenMode !== 'playing') return;
    handleStitch(axis, a, b);
  },
  onRequestSnip(pleatId) {
    if (isReplaying || (screenMode === 'studio' && studio.isDemoing)) return;
    if (screenMode === 'studio' && studio.foldMode) {
      const idx = (stage.state?.pleats || []).findIndex((p) => p.id === pleatId);
      if (idx >= 0) {
        audio.playSnip();
        studio.removeInitialPleatByIndex(idx);
      }
      return;
    }
    if (screenMode !== 'playing') return;
    handleSnip(pleatId);
  },
  onRejected(info) {
    if (isReplaying || (screenMode === 'studio' && studio.isDemoing)) return;
    handleRejection(info);
  },
  onEditTile(x, y, isDrag) {
    if (screenMode === 'studio' && !studio.foldMode) {
      audio.ensureContext();
      studio.paintAt(x, y, isDrag);
    }
  },
  onEditErase(x, y) {
    if (screenMode === 'studio' && !studio.foldMode) {
      audio.ensureContext();
      studio.eraseAt(x, y);
    }
  },
  onHoverTile(cell) {
    if (inspectorTimer) {
      window.clearTimeout(inspectorTimer);
      inspectorTimer = null;
    }
    if (!cell || screenMode !== 'playing' || !gameState || isReplaying) {
      hudInspector?.classList.add('hidden');
      return;
    }
    inspectorTimer = window.setTimeout(() => {
      inspectorTimer = null;
      if (screenMode !== 'playing' || !gameState || stage.selectedSeam) {
        hudInspector?.classList.add('hidden');
        return;
      }
      const desc = describeTileForInspector(gameState, cell.x, cell.y);
      if (desc && hudInspector) {
        hudInspector.textContent = desc;
        hudInspector.classList.remove('hidden');
      } else {
        hudInspector?.classList.add('hidden');
      }
    }, 340);
  },
  onZoomChange(zoom) {
    if (!btnZoomReset) return;
    const zoomed = zoom > 1.04 && (screenMode === 'playing' || screenMode === 'studio');
    btnZoomReset.classList.toggle('hidden', !zoomed);
    if (zoomed) btnZoomReset.textContent = `${zoom.toFixed(1)}× ↺`;
  },
});
stage.setReducedMotion(settings.reducedMotion);

const studio = new CityStudio3D(studioHud, {
  getDict: () => t(),
  onBoardChanged(def, fullReload) {
    audio.ensureContext();
    audio.playPin();
    audio.setChapter(def.chapter);
    const prevCursor = { ...stage.editCursor };
    const previewState = createLevelState(def);
    stage.setEditMode(!studio.foldMode);
    stage.loadLevel(previewState, def.chapter, { preserveCamera: !fullReload });
    stage.setEditMode(!studio.foldMode);
    stage.setEditCursor(prevCursor.x, prevCursor.y);
    studio.setThumbnails(stage.renderToolThumbnails(def.chapter));
  },
  onFoldModeChanged(foldMode) {
    stage.setEditMode(!foldMode);
    const leadEl = document.getElementById('studio-lead');
    if (leadEl) leadEl.textContent = foldMode ? t().studioFoldLead : t().studioLead;
  },
  onPlayCustom(def) {
    startCustomLevel(def);
  },
  onDemoStart(simState, chapterId) {
    audio.ensureContext();
    stage.setEditMode(false);
    stage.loadLevel(simState, chapterId, { preserveCamera: true });
  },
  onDemoStep(simState) {
    stage.syncState(simState);
    audio.setPleatStasis(simState.pleats.length);
    if (simState.lastEvents?.some((ev) => ev.type === 'step')) {
      audio.playStep();
    }
    playEventsAudio(simState.lastEvents, false, simState.pleats.length);
  },
  onDemoStopAudio() {
    audio.setPleatStasis(0);
  },
  onDemoEnd(def) {
    if (screenMode !== 'studio') return;
    audio.setPleatStasis(0);
    const previewState = createLevelState(def);
    stage.setEditMode(!studio.foldMode);
    stage.loadLevel(previewState, def.chapter, { preserveCamera: true });
    stage.setEditMode(!studio.foldMode);
  },
  onExit() {
    openTitleScreen();
  },
});

const initialBgState = createLevelState(LEVELS[0]);
stage.loadLevel(initialBgState, LEVELS[0].chapter);

// ==================== CORE ACTIONS ====================

function stopReplay() {
  isReplaying = false;
  if (replayTimer) {
    window.clearInterval(replayTimer);
    replayTimer = null;
  }
  if (replayFinishTimer) {
    window.clearTimeout(replayFinishTimer);
    replayFinishTimer = null;
  }
}

function showToast(msg, kind = 'error', duration = 4000) {
  hudToast.textContent = msg;
  hudToast.classList.remove('hidden', 'info', 'hint');
  if (kind === 'info') hudToast.classList.add('info');
  if (kind === 'hint') hudToast.classList.add('hint');
  if (toastTimer) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
  if (duration > 0) {
    toastTimer = window.setTimeout(() => {
      hudToast.classList.add('hidden');
      toastTimer = null;
    }, duration);
  }
}

function hideToast() {
  hudToast.classList.add('hidden');
  if (toastTimer) {
    window.clearTimeout(toastTimer);
    toastTimer = null;
  }
}

function describeTileForInspector(state, x, y) {
  const dict = t().inspectTile;
  if (!dict || !state) return '';
  const cell = state.tiles?.[y]?.[x];
  if (!cell) return '';
  const ent = state.entities.find((e) => e.x === x && e.y === y);
  if (ent && dict[ent.type]) return dict[ent.type];
  let tileDesc = '';
  if (cell.type.startsWith('arrow_') && dict.arrow) tileDesc = dict.arrow;
  else if (cell.type !== 'road' && dict[cell.type]) tileDesc = dict[cell.type];
  let lockDesc = '';
  if (cell.pile && dict.pile) lockDesc = dict.pile;
  else if (cell.girder === 'x' && dict.girder_x) lockDesc = dict.girder_x;
  else if (cell.girder === 'y' && dict.girder_y) lockDesc = dict.girder_y;
  if (tileDesc && lockDesc) return `${tileDesc} · ${lockDesc}`;
  return tileDesc || lockDesc || '';
}

function triggerPillPop(el) {
  if (!el || settings.reducedMotion) return;
  el.classList.remove('pill-pop');
  void el.offsetWidth;
  el.classList.add('pill-pop');
  window.setTimeout(() => el.classList.remove('pill-pop'), 200);
}

function resetHintState() {
  hintTier = 0;
  lastHintStateHash = '';
  cachedHintHash = '';
  cachedHintRes = null;
  hintInFlightHash = '';
  hintReqId++;
  if (hintBusyTimer) {
    window.clearTimeout(hintBusyTimer);
    hintBusyTimer = null;
  }
  stage.setHintHighlight(null);
  btnStep.classList.remove('hint-pulse');
}

function handleRejection(info) {
  audio.ensureContext();
  audio.playPileClink();
  const dict = t();
  let msg = '';
  if (info.reason === 'pile') {
    stage.flashBlockingPiles(info.blockingPiles);
    msg = dict.errPile;
  } else if (info.reason === 'too_wide') {
    msg = dict.errTooWide;
  } else if (info.reason === 'no_spools') {
    msg = dict.errNoSpools;
  } else if (info.reason === 'overlap') {
    msg = dict.errOverlap;
  } else if (info.reason === 'empty_board') {
    msg = dict.errEmpty;
  }
  if (!msg) return;
  if (screenMode === 'studio') {
    studio._setStatus(msg, true, 2800);
  } else {
    showToast(msg);
  }
}

function playEventsAudio(events, metPar = false, pleatCount = 1) {
  for (const ev of events || []) {
    if (ev.type === 'stitch') audio.playStitch(pleatCount);
    else if (ev.type === 'snip') audio.playSnip();
    else if (ev.type === 'bounce') audio.playBounce();
    else if (ev.type === 'push') audio.playPush();
    else if (ev.type === 'glide') audio.playGlide();
    else if (ev.type === 'metro') audio.playMetroWarp();
    else if (ev.type === 'signal_flip') audio.playSignalTick();
    else if (ev.type === 'extinguish') audio.playExtinguish();
    else if (ev.type === 'ignite') audio.playIgnite();
    else if (ev.type === 'doors_open') audio.playSwitch(true);
    else if (ev.type === 'doors_close') audio.playSwitch(false);
    else if (ev.type === 'win') audio.playWin(metPar);
    else if (ev.type === 'fail') audio.playFail(ev.reason);
  }
}

function syncDialogFooterVisibility() {
  const inGame = screenMode === 'playing' || screenMode === 'result';
  btnDialogLevels.classList.toggle('hidden', !inGame);
  btnDialogRestart.classList.toggle('hidden', !inGame);
}

function launchDefinition(def) {
  stopStepHold();
  stopReplay();
  if (endDelayTimer) {
    window.clearTimeout(endDelayTimer);
    endDelayTimer = null;
  }
  audio.ensureContext();
  audio.setChapter(def.chapter);
  audio.startBgm();
  clearGpFocus();
  resetHintState();

  gameState = createLevelState(def);
  undoStack = [];
  redoStack = [];
  actionHistory = [];
  redoActions = [];
  replayFrames = [cloneState(gameState)];
  peekToggle = false;
  tipCollapsedOnMobile = false;
  targetedPleatIndex = 0;
  cursorAxis = 'x';
  cursorIndex = Math.floor(gameState.width / 2);
  keyboardCursorActive = false;

  audio.setPleatStasis(gameState.pleats.length);
  stage.setEditMode(false);
  stage.loadLevel(gameState, def.chapter);
  screenMode = 'playing';
  hud.dataset.chapter = String(def.chapter || 1);
  prevSpoolText = '';
  prevStepText = '';
  hudInspector?.classList.add('hidden');
  syncDialogFooterVisibility();
  studioHud.classList.add('hidden');
  titleScreen.classList.add('hidden');
  resultScreen.classList.add('hidden');
  clearDailyShareCard();
  hud.classList.remove('hidden');
  hideToast();
  if (def.unverified) {
    showToast(
      def.proofInvalid ? t().customProofInvalidToast : t().studioFreePlayToast || '自由試玩模式',
      def.proofInvalid ? 'error' : 'info',
      3600
    );
  }
  if (customLevelDef && def === customLevelDef && !def.parOptimal && !def.unverified && !parWorker) {
    def.parCheckDone = true;
  }
  updateHud();
  updateInputHintBar();

  // If playing a player-proven/approx shared custom level (po=0), silently try Exact A* off-thread:
  // if solvable optimally within 4.5s, upgrade to true optimal Par; otherwise keep parOptimal=false honestly
  // and only show the embedded clear-proof banner after confirming exact optimal wasn't found!
  const needsExactPar = Boolean(
    customLevelDef && def === customLevelDef && !def.parOptimal && !def.unverified && !def.parCheckDone && parWorker
  );
  if (!(needsExactPar && parInFlightDef === def)) {
    parReqId++;
    parInFlightDef = null;
    if (needsExactPar) {
      const reqId = parReqId;
      const targetDef = def;
      parInFlightDef = targetDef;
      parWorker.onmessage = (ev) => {
        const msg = ev.data;
        if (!msg || msg.kind !== 'exact_par' || msg.reqId !== parReqId) return;
        if (parInFlightDef === targetDef) parInFlightDef = null;
        if (customLevelDef !== targetDef) return;
        targetDef.parCheckDone = true;
        if (msg.ok && msg.solvable && msg.minActions > 0) {
          targetDef.parActions = msg.minActions;
          targetDef.parSteps = msg.minSteps || targetDef.parSteps;
          targetDef.parStitches = msg.minStitches || targetDef.parStitches;
          targetDef.parOptimal = true;
          if (Array.isArray(msg.trace) && msg.trace.length > 0) {
            targetDef.proofTrace = [...msg.trace];
            targetDef.proofVerified = true;
          } else {
            delete targetDef.proofTrace;
          }
        }
        if (screenMode === 'playing') updateHud();
      };
      parWorker.onerror = () => {
        if (reqId !== parReqId) return;
        if (parInFlightDef === targetDef) parInFlightDef = null;
        if (customLevelDef !== targetDef) return;
        targetDef.parCheckDone = true;
        if (screenMode === 'playing') updateHud();
      };
      parWorker.postMessage({
        reqId,
        kind: 'exact_par',
        def: targetDef,
        options:
          targetDef.parActions > 0 && targetDef.proofVerified
            ? { maxExtraActions: targetDef.parActions }
            : undefined,
      });
    }
  }
}

function syncUrlHash(nextHash) {
  const desired = nextHash ? `#${nextHash}` : '';
  const params = new URLSearchParams(window.location.search);
  const hadRouteParam = params.has('level') || params.has('daily');
  if (hadRouteParam) {
    params.delete('level');
    params.delete('daily');
  }
  if (!hadRouteParam && window.location.hash === desired) return;
  const searchStr = params.toString();
  const base = window.location.pathname + (searchStr ? `?${searchStr}` : '');
  window.history.replaceState(null, '', base + desired);
}

function openStudioMode(fromDef = null) {
  stopStepHold();
  stopReplay();
  if (endDelayTimer) {
    window.clearTimeout(endDelayTimer);
    endDelayTimer = null;
  }
  clearGpFocus();
  resetHintState();
  parReqId++;
  parInFlightDef = null;
  if (fromDef) studio.loadFromDef(fromDef);
  studio.foldMode = false;
  studio.renderPalette();

  const def = studio.buildLevelDef();
  audio.ensureContext();
  audio.setChapter(def.chapter);
  audio.setPleatStasis(0);
  const previewState = createLevelState(def);
  stage.setEditMode(true);
  stage.loadLevel(previewState, def.chapter);
  stage.setEditMode(true);
  stage.setEditCursor(Math.floor(previewState.width / 2), Math.floor(previewState.height / 2));
  studio.setThumbnails(stage.renderToolThumbnails(def.chapter));

  screenMode = 'studio';
  if (window.location.hash.startsWith('#level=') || window.location.hash === '#daily') {
    syncUrlHash('');
  }
  syncDialogFooterVisibility();
  titleScreen.classList.add('hidden');
  hud.classList.add('hidden');
  resultScreen.classList.add('hidden');
  clearDailyShareCard();
  studioHud.classList.remove('hidden');
  const leadEl = document.getElementById('studio-lead');
  if (leadEl) leadEl.textContent = t().studioLead;
  hideToast();
  updateInputHintBar();
  studio.scheduleLiveVerify();
}

function startLevel(idx) {
  const clamped = Math.max(0, Math.min(LEVELS.length - 1, idx));
  if (!isLevelUnlocked(clamped)) {
    audio.ensureContext();
    audio.playPileClink();
    return;
  }
  customLevelDef = null;
  dailyLevelDef = null;
  currentLevelIdx = clamped;
  selectedTitleLevelIdx = clamped;
  activeChapterTab = LEVELS[clamped].chapter;
  syncUrlHash(`level=${LEVELS[clamped].id}`);
  launchDefinition(LEVELS[clamped]);
}

function startCustomLevel(def) {
  customLevelDef = def;
  dailyLevelDef = null;
  launchDefinition(def);
}

function startDailyLevel() {
  customLevelDef = null;
  dailyLevelDef = generateDailyLevel();
  syncUrlHash('daily');
  launchDefinition(dailyLevelDef);
}

function maybeCollapseMobileTip() {
  if ((window.innerWidth <= 640 || window.innerHeight <= 520) && !tipCollapsedOnMobile) {
    const def = getCurrentDef();
    const lvlCopy = t().levels?.[def.id];
    if (!lvlCopy?.intro) {
      tipCollapsedOnMobile = true;
    }
  }
}

function handleStitch(axis, a, b) {
  if (!gameState || gameState.status !== 'playing') return;
  stopReplay();
  audio.ensureContext();
  audio.startBgm();
  const res = applyStitch(gameState, axis, a, b);
  if (!res.ok) {
    handleRejection(res);
    return;
  }
  undoStack.push(cloneState(gameState));
  redoStack = [];
  actionHistory.push(`STITCH(${res.pleat.axis}:${res.pleat.start}-${res.pleat.end})`);
  redoActions = [];
  gameState = res.state;
  replayFrames.push(cloneState(gameState));
  maybeCollapseMobileTip();
  peekToggle = false;
  targetedPleatIndex = Math.max(0, gameState.pleats.length - 1);
  stage.setManualPeek(false);
  stage.setTargetedPleatId(null);
  resetHintState();
  audio.setPleatStasis(gameState.pleats.length);
  stage.syncState(gameState);
  playEventsAudio(gameState.lastEvents, false, gameState.pleats.length);
  hideToast();
  updateHud();
  checkEndState();
}

function getTargetedPleatId() {
  if (!gameState || gameState.pleats.length === 0) return null;
  if (keyboardCursorActive && !stage.selectedSeam) {
    const boundaryMatch = gameState.pleats.find(
      (p) => p.axis === cursorAxis && (p.start === cursorIndex || p.end === cursorIndex)
    );
    if (boundaryMatch) return boundaryMatch.id;
  }
  const idx = Math.max(0, Math.min(gameState.pleats.length - 1, targetedPleatIndex));
  return gameState.pleats[idx].id;
}

function cycleTargetedPleat() {
  if (!gameState || gameState.pleats.length === 0) return;
  targetedPleatIndex = (targetedPleatIndex + 1) % gameState.pleats.length;
  const pid = gameState.pleats[targetedPleatIndex].id;
  stage.setTargetedPleatId(pid);
  audio.playPin();
  updateHud();
}

function handleSnip(pleatId) {
  if (!gameState || gameState.status !== 'playing') return;
  stopReplay();
  const targetId = pleatId ?? getTargetedPleatId();
  if (targetId == null) return;
  audio.ensureContext();
  const res = applySnip(gameState, targetId);
  if (!res.ok) return;
  undoStack.push(cloneState(gameState));
  redoStack = [];
  actionHistory.push(`SNIP(${res.pleat.axis}:${res.pleat.start}-${res.pleat.end})`);
  redoActions = [];
  gameState = res.state;
  replayFrames.push(cloneState(gameState));
  maybeCollapseMobileTip();
  peekToggle = false;
  targetedPleatIndex = Math.max(0, gameState.pleats.length - 1);
  stage.setManualPeek(false);
  stage.setTargetedPleatId(null);
  resetHintState();
  audio.setPleatStasis(gameState.pleats.length);
  stage.syncState(gameState);
  const def = getCurrentDef();
  const parActions = def.parActions || (def.parSteps + (def.parStitches || 1));
  const metPar = hasOptimalPar(def) && getTotalActions(gameState) <= parActions;
  playEventsAudio(gameState.lastEvents, metPar, gameState.pleats.length);
  hideToast();
  updateHud();
  checkEndState();
}

function handleStep({ isAutoHold = false } = {}) {
  if (!gameState || gameState.status !== 'playing') {
    stopStepHold();
    return;
  }
  stopReplay();
  if (isAutoHold) {
    const previews = computeStepPreview(gameState);
    if (previews.some((p) => p.type === 'commuter' && p.active && (p.danger || p.vanClash))) {
      stopStepHold();
      return;
    }
  }
  audio.ensureContext();
  audio.startBgm();
  stage.clearSelection();
  stage.setTargetedPleatId(null);
  resetHintState();
  undoStack.push(cloneState(gameState));
  redoStack = [];
  actionHistory.push('STEP');
  redoActions = [];
  gameState = applyStep(gameState);
  replayFrames.push(cloneState(gameState));
  maybeCollapseMobileTip();
  stage.syncState(gameState);
  audio.playStep();
  const def = getCurrentDef();
  const parActions = def.parActions || (def.parSteps + (def.parStitches || 1));
  const metPar = hasOptimalPar(def) && getTotalActions(gameState) <= parActions;
  playEventsAudio(gameState.lastEvents, metPar, gameState.pleats.length);
  hideToast();
  updateHud();
  checkEndState();
  if (gameState.status !== 'playing') stopStepHold();
}

function startStepHold() {
  stopStepHold();
  handleStep({ isAutoHold: false });
  stepHoldTimer = window.setTimeout(() => {
    stepHoldInterval = window.setInterval(() => handleStep({ isAutoHold: true }), 300);
  }, 380);
}

function stopStepHold() {
  gpStepHoldAcc = 0;
  if (stepHoldTimer) {
    window.clearTimeout(stepHoldTimer);
    stepHoldTimer = null;
  }
  if (stepHoldInterval) {
    window.clearInterval(stepHoldInterval);
    stepHoldInterval = null;
  }
}

function applyHintResult(res, isActionTier) {
  const dict = t();
  if (!res?.solvable || !res.nextAction) {
    stage.setHintHighlight(null);
    btnStep.classList.remove('hint-pulse');
    showToast(res?.exhausted ? dict.hintTooComplex : dict.hintDeadEnd, res?.exhausted ? 'info' : 'error', 10000);
    return;
  }
  const act = res.nextAction;
  if (isActionTier) {
    stage.setHintHighlight(null);
    btnStep.classList.remove('hint-pulse');
    if (act.type === 'step') showToast(dict.hintTier1Step, 'hint', 10000);
    else if (act.type === 'snip') showToast(dict.hintTier1Snip, 'hint', 10000);
    else if (act.axis === 'x') showToast(dict.hintTier1StitchX, 'hint', 10000);
    else showToast(dict.hintTier1StitchY, 'hint', 10000);
  } else {
    stage.setHintHighlight(act);
    btnStep.classList.toggle('hint-pulse', act.type === 'step');
    if (act.type === 'stitch') showToast(dict.hintTier2Stitch, 'hint', 10000);
    else if (act.type === 'snip') showToast(dict.hintTier2Snip, 'hint', 10000);
    else showToast(dict.hintTier2Step, 'hint', 10000);
  }
}

function handleHint() {
  if (!gameState || gameState.status !== 'playing') return;
  audio.ensureContext();
  audio.playHint();
  const dict = t();
  const def = getCurrentDef();
  const conceptText = !customLevelDef && !dailyLevelDef ? dict.levels?.[def.id]?.concept : null;
  const maxTiers = conceptText ? 3 : 2;
  const curKey = `${def.id}:${gameState.steps}:${gameState.stitches}:${gameState.snips || 0}:${gameState.pleats.map((p) => p.id).join(',')}`;
  if (curKey !== lastHintStateHash) {
    hintTier = 1;
    lastHintStateHash = curKey;
  } else {
    hintTier = Math.min(maxTiers, hintTier + 1);
  }

  // Tier 1 (when level has conceptual nudge): non-spoiler puzzle concept!
  if (conceptText && hintTier === 1) {
    stage.setHintHighlight(null);
    btnStep.classList.remove('hint-pulse');
    showToast(conceptText, 'hint', 12000);
    return;
  }

  const isActionTier = (conceptText && hintTier === 2) || (!conceptText && hintTier === 1);

  // Instant 0ms cache hit if we already solved this exact board state!
  if (cachedHintHash === curKey && cachedHintRes) {
    applyHintResult(cachedHintRes, isActionTier);
    return;
  }

  // If the worker is already solving this exact state, just update the target tier (no duplicate work!)
  if (hintWorker && hintInFlightHash === curKey) {
    hintPendingActionTier = isActionTier;
    return;
  }

  const reqId = ++hintReqId;
  hintPendingActionTier = isActionTier;
  if (hintBusyTimer) {
    window.clearTimeout(hintBusyTimer);
    hintBusyTimer = null;
  }

  if (hintWorker) {
    hintInFlightHash = curKey;
    hintBusyTimer = window.setTimeout(() => {
      if (reqId === hintReqId && screenMode === 'playing') {
        showToast(t().hintThinking || '⋯ 推算提示中…', 'info', 4000);
      }
    }, 90);
    hintWorker.onmessage = (ev) => {
      const msg = ev.data;
      if (!msg || msg.reqId !== hintReqId || screenMode !== 'playing') return;
      hintInFlightHash = '';
      if (hintBusyTimer) {
        window.clearTimeout(hintBusyTimer);
        hintBusyTimer = null;
      }
      if (msg.ok && msg.res) {
        cachedHintHash = curKey;
        cachedHintRes = msg.res;
        applyHintResult(msg.res, hintPendingActionTier);
      }
    };
    hintWorker.onerror = () => {
      hintInFlightHash = '';
      if (hintBusyTimer) {
        window.clearTimeout(hintBusyTimer);
        hintBusyTimer = null;
      }
      hintWorker = null;
      const res = findProgressiveHint(gameState, {
        maxVisited: 160000,
        allowApproxFallback: true,
        mode: 'min_actions',
      });
      cachedHintHash = curKey;
      cachedHintRes = res;
      applyHintResult(res, hintPendingActionTier);
    };
    hintWorker.postMessage({
      reqId,
      kind: 'hint',
      state: cloneState(gameState),
      options: {
        maxVisited: 160000,
        allowApproxFallback: true,
        mode: 'min_actions',
      },
    });
    return;
  }

  const res = findProgressiveHint(gameState, {
    maxVisited: 160000,
    allowApproxFallback: true,
    mode: 'min_actions',
  });
  cachedHintHash = curKey;
  cachedHintRes = res;
  applyHintResult(res, isActionTier);
}

function handleUndo() {
  stopStepHold();
  stopReplay();
  if (endDelayTimer) {
    window.clearTimeout(endDelayTimer);
    endDelayTimer = null;
  }
  if (!undoStack.length) return;
  audio.ensureContext();
  audio.playUndo();
  redoStack.push(cloneState(gameState));
  gameState = undoStack.pop();
  if (actionHistory.length > 0) redoActions.push(actionHistory.pop());
  if (replayFrames.length > 1) replayFrames.pop();
  stage.clearSelection();
  peekToggle = false;
  targetedPleatIndex = Math.max(0, gameState.pleats.length - 1);
  stage.setManualPeek(false);
  stage.setTargetedPleatId(null);
  resetHintState();
  audio.setPleatStasis(gameState.pleats.length);
  stage.syncState(gameState);
  if (screenMode === 'result') {
    screenMode = 'playing';
    resultScreen.classList.add('hidden');
  }
  hideToast();
  updateHud();
  updateInputHintBar();
}

function handleRedo() {
  if (!redoStack.length || screenMode !== 'playing') return;
  audio.ensureContext();
  audio.playPin();
  undoStack.push(cloneState(gameState));
  gameState = redoStack.pop();
  if (redoActions.length > 0) actionHistory.push(redoActions.pop());
  replayFrames.push(cloneState(gameState));
  stage.clearSelection();
  resetHintState();
  audio.setPleatStasis(gameState.pleats.length);
  stage.syncState(gameState);
  updateHud();
  checkEndState();
}

function handleReset() {
  if (!gameState) return;
  audio.ensureContext();
  audio.playSnip();
  if (customLevelDef) launchDefinition(customLevelDef);
  else if (dailyLevelDef) launchDefinition(dailyLevelDef);
  else startLevel(currentLevelIdx);
}

function togglePeek(forceState = null) {
  if (!gameState || gameState.pleats.length === 0) {
    peekToggle = false;
    stage.setManualPeek(false);
    btnPeek.classList.remove('active');
    return;
  }
  peekToggle = forceState === null ? !peekToggle : forceState;
  stage.setManualPeek(peekToggle);
  btnPeek.classList.toggle('active', peekToggle);
}

function startWatchReplay() {
  if (replayFrames.length < 2) return;
  stopReplay();
  isReplaying = true;
  stage.clearSelection();
  resultScreen.classList.add('hidden');
  screenMode = 'playing';
  showToast(t().replayPlayingToast, 'info', replayFrames.length * 360 + 600);
  let i = 0;
  stage.syncState(cloneState(replayFrames[0]));
  replayTimer = window.setInterval(() => {
    i++;
    if (i >= replayFrames.length) {
      if (replayTimer) {
        window.clearInterval(replayTimer);
        replayTimer = null;
      }
      replayFinishTimer = window.setTimeout(() => {
        replayFinishTimer = null;
        isReplaying = false;
        if (screenMode === 'playing') showResultCardNow();
      }, 520);
      return;
    }
    const snap = cloneState(replayFrames[i]);
    stage.syncState(snap);
    if (snap.steps > replayFrames[i - 1].steps) audio.playStep();
    else if (snap.pleats.length > replayFrames[i - 1].pleats.length) audio.playStitch(snap.pleats.length);
    else if (snap.pleats.length < replayFrames[i - 1].pleats.length) audio.playSnip();
  }, 340);
}

let dailyShareCardBlob = null;
let dailyShareCardUrl = null;
let dailyShareCardText = '';

function clearDailyShareCard() {
  dailyShareCardBlob = null;
  dailyShareCardText = '';
  if (dailyShareCardUrl) {
    URL.revokeObjectURL(dailyShareCardUrl);
    dailyShareCardUrl = null;
  }
  if (resShareImg) resShareImg.removeAttribute('src');
  if (resDownloadImgBtn) resDownloadImgBtn.removeAttribute('href');
  resShareCard?.classList.add('hidden');
}

function drawRoundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function buildDailyShareCardCanvas({
  snapshot,
  dict,
  day,
  date,
  streak,
  medal,
  metPar,
  actions,
  par,
  stitches,
  snips,
  steps,
  emojis,
  url,
}) {
  const W = 960;
  const H = 600;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // 1. Warm architect parchment card background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#f7efe0');
  bg.addColorStop(1, '#e7d6b8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle blueprint grid lines
  ctx.strokeStyle = 'rgba(92, 74, 52, 0.06)';
  ctx.lineWidth = 1;
  for (let x = 24; x < W; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 24; y < H; y += 24) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // Outer brass border & inner dashed stitch frame
  drawRoundedRect(ctx, 10, 10, W - 20, H - 20, 22);
  ctx.strokeStyle = '#a87d32';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.save();
  ctx.setLineDash([8, 6]);
  drawRoundedRect(ctx, 22, 22, W - 44, H - 44, 15);
  ctx.strokeStyle = 'rgba(138, 102, 42, 0.55)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();

  const fontSans = '"Noto Sans TC", "PingFang TC", "Hiragino Sans", system-ui, sans-serif';

  // 2. Top header: title + date + optional streak pill
  ctx.fillStyle = '#2c1e12';
  ctx.font = `800 30px ${fontSans}`;
  ctx.textBaseline = 'middle';
  ctx.fillText(dict.dailyCardHeaderFmt(day), 44, 64);

  // Date & Streak pills on the top right
  let rightX = W - 44;
  if (streak >= 2) {
    const sText = dict.dailyCardStreakFmt(streak).replace(/^🔥\s*/, '');
    ctx.font = `800 18px ${fontSans}`;
    const sw = ctx.measureText(sText).width + 40;
    drawRoundedRect(ctx, rightX - sw, 45, sw, 38, 19);
    ctx.fillStyle = '#f6dfaa';
    ctx.fill();
    ctx.strokeStyle = '#b97b1c';
    ctx.lineWidth = 2;
    ctx.stroke();
    // Crisp vector flame icon (zero OS emoji font dependency!)
    const fx0 = rightX - sw + 18;
    const fy0 = 64;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(fx0, fy0 - 9);
    ctx.quadraticCurveTo(fx0 + 7, fy0 - 1, fx0 + 5, fy0 + 5);
    ctx.quadraticCurveTo(fx0, fy0 + 10, fx0 - 5, fy0 + 5);
    ctx.quadraticCurveTo(fx0 - 7, fy0 - 1, fx0, fy0 - 9);
    ctx.fillStyle = '#e0531f';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(fx0, fy0 + 3, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffd666';
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#7c4405';
    ctx.fillText(sText, rightX - sw + 30, 64);
    rightX -= sw + 10;
  }
  ctx.font = `700 17px ${fontSans}`;
  const dw = ctx.measureText(date).width + 24;
  drawRoundedRect(ctx, rightX - dw, 46, dw, 36, 18);
  ctx.fillStyle = 'rgba(255, 252, 244, 0.88)';
  ctx.fill();
  ctx.strokeStyle = '#bfa273';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = '#5a432b';
  ctx.fillText(date, rightX - dw + 12, 64);

  // 3. Framed 3D miniature city snapshot (cover-crop centered)
  const fx = 44;
  const fy = 102;
  const fw = W - 88;
  const fh = 368;
  ctx.save();
  drawRoundedRect(ctx, fx, fy, fw, fh, 16);
  ctx.clip();
  ctx.fillStyle = '#2d2016';
  ctx.fillRect(fx, fy, fw, fh);
  if (snapshot && snapshot.width > 0 && snapshot.height > 0) {
    const srcRatio = snapshot.width / snapshot.height;
    const dstRatio = fw / fh;
    let sx = 0;
    let sy = 0;
    let sw = snapshot.width;
    let sh = snapshot.height;
    if (srcRatio > dstRatio) {
      sw = snapshot.height * dstRatio;
      sx = (snapshot.width - sw) / 2;
    } else {
      sh = snapshot.width / dstRatio;
      sy = (snapshot.height - sh) / 2;
    }
    ctx.drawImage(snapshot, sx, sy, sw, sh, fx, fy, fw, fh);
  }
  ctx.restore();

  drawRoundedRect(ctx, fx, fy, fw, fh, 16);
  ctx.strokeStyle = '#9c7432';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Floating Gold/Green medal seal in top-right corner of the 3D frame
  const mx = fx + fw - 44;
  const my = fy + 44;
  ctx.save();
  ctx.beginPath();
  ctx.arc(mx, my, 30, 0, Math.PI * 2);
  const mGrad = ctx.createRadialGradient(mx - 8, my - 8, 4, mx, my, 30);
  if (metPar) {
    mGrad.addColorStop(0, '#fff5cf');
    mGrad.addColorStop(0.7, '#e8b544');
    mGrad.addColorStop(1, '#bd7e15');
  } else {
    mGrad.addColorStop(0, '#d9f5e5');
    mGrad.addColorStop(0.7, '#4fa974');
    mGrad.addColorStop(1, '#2b764a');
  }
  ctx.fillStyle = mGrad;
  ctx.fill();
  ctx.strokeStyle = metPar ? '#8a570c' : '#1e5435';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = metPar ? '#5c3602' : '#ffffff';
  ctx.font = `800 30px ${fontSans}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(medal, mx, my + 1);
  ctx.restore();

  // 4. Bottom stats + crisp vector action timeline + clean share URL
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2c1e12';
  ctx.font = `800 23px ${fontSans}`;
  ctx.fillText(dict.dailyCardStatsFmt(medal, actions, par, stitches, snips, steps), 44, 506);

  // Measure and render displayUrl first so timeline icons dynamically fit and never collide with long URLs
  const rawDisplayUrl = url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  ctx.font = `700 18px ui-monospace, SFMono-Regular, Menlo, monospace`;
  let displayUrl = rawDisplayUrl;
  const maxUrlW = 420;
  if (ctx.measureText(displayUrl).width > maxUrlW) {
    while (displayUrl.length > 8 && ctx.measureText(`${displayUrl}…`).width > maxUrlW) {
      displayUrl = displayUrl.slice(0, -1);
    }
    displayUrl = `${displayUrl}…`;
  }
  const urlW = ctx.measureText(displayUrl).width;
  ctx.textAlign = 'right';
  ctx.fillStyle = '#755427';
  ctx.fillText(displayUrl, W - 44, 544);

  if (emojis.length > 0) {
    const sz = 22;
    const gap = 6;
    const stepW = sz + gap;
    const yTop = 533;
    const startX = 44;
    const availW = Math.max(stepW, W - 44 - urlW - 18 - startX);
    const fitAllCount = Math.floor((availW + gap) / stepW);
    let maxIcons = Math.min(emojis.length, fitAllCount);
    let overflowCount = 0;
    if (emojis.length > maxIcons) {
      ctx.font = `800 13px ${fontSans}`;
      let candidate = Math.max(0, maxIcons);
      while (candidate > 0) {
        const rem = emojis.length - candidate;
        const badgeW = Math.ceil(ctx.measureText(`+${rem}`).width) + 14;
        if (candidate * stepW + badgeW <= availW) break;
        candidate -= 1;
      }
      maxIcons = candidate;
      overflowCount = emojis.length - maxIcons;
    }

    for (let i = 0; i < maxIcons; i++) {
      const em = emojis[i];
      const ix = startX + i * stepW;
      ctx.save();
      if (em === '🟨' || em === '🟪') {
        const isSecond = em === '🟪';
        drawRoundedRect(ctx, ix, yTop, sz, sz, 5);
        ctx.fillStyle = isSecond ? '#c99bff' : '#ebb949';
        ctx.fill();
        ctx.strokeStyle = isSecond ? '#6b3fa0' : '#8f5c10';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.strokeStyle = '#fffaf0';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isSecond) {
          ctx.moveTo(ix + 5, yTop + 8);
          ctx.lineTo(ix + sz - 5, yTop + 8);
          ctx.moveTo(ix + 5, yTop + sz - 8);
          ctx.lineTo(ix + sz - 5, yTop + sz - 8);
        } else {
          ctx.moveTo(ix + 6, yTop + 6);
          ctx.lineTo(ix + sz - 6, yTop + sz - 6);
          ctx.moveTo(ix + sz - 6, yTop + 6);
          ctx.lineTo(ix + 6, yTop + sz - 6);
        }
        ctx.stroke();
      } else if (em === '✂️') {
        drawRoundedRect(ctx, ix, yTop, sz, sz, 5);
        ctx.fillStyle = '#f9e3df';
        ctx.fill();
        ctx.strokeStyle = '#b94a3e';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.strokeStyle = '#9c2b23';
        ctx.lineWidth = 1.9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ix + 6, yTop + 6);
        ctx.lineTo(ix + sz - 6, yTop + sz - 6);
        ctx.moveTo(ix + sz - 6, yTop + 6);
        ctx.lineTo(ix + 6, yTop + sz - 6);
        ctx.stroke();
      } else {
        drawRoundedRect(ctx, ix, yTop, sz, sz, 5);
        ctx.fillStyle = '#fffaf0';
        ctx.fill();
        ctx.strokeStyle = '#b89a6a';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#6b4e29';
        ctx.beginPath();
        ctx.moveTo(ix + 8, yTop + 6);
        ctx.lineTo(ix + 16, yTop + sz / 2);
        ctx.lineTo(ix + 8, yTop + sz - 6);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    if (overflowCount > 0) {
      const bx = startX + maxIcons * stepW;
      const label = `+${overflowCount}`;
      ctx.save();
      ctx.font = `800 13px ${fontSans}`;
      const bw = Math.ceil(ctx.measureText(label).width) + 14;
      drawRoundedRect(ctx, bx, yTop, bw, sz, 6);
      ctx.fillStyle = '#efe2c6';
      ctx.fill();
      ctx.strokeStyle = '#a38047';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = '#5c4119';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + bw / 2, yTop + sz / 2 + 0.5);
      ctx.restore();
    }
  }

  return canvas;
}

async function shareDailyResult() {
  if (!dailyLevelDef || !gameState) return;
  const dict = t();
  const totalActions = getTotalActions(gameState);
  const parActions = dailyLevelDef.parActions || (dailyLevelDef.parSteps + (dailyLevelDef.parStitches || 1));
  const metPar = totalActions <= parActions;
  const medal = metPar ? '★' : '✓';
  const streak = computeDailyStreak(progress);
  // Spoiler-free visual action timeline from replayFrames!
  const emojis = [];
  for (let i = 1; i < replayFrames.length; i++) {
    const prev = replayFrames[i - 1];
    const cur = replayFrames[i];
    if (cur.pleats.length > prev.pleats.length) {
      emojis.push(cur.pleats.length >= 2 ? '🟪' : '🟨');
    } else if (cur.pleats.length < prev.pleats.length) {
      emojis.push('✂️');
    } else if (cur.steps > prev.steps) {
      emojis.push('👣');
    }
  }
  const textEmojis = emojis.length > 24 ? `${emojis.slice(0, 24).join('')} +${emojis.length - 24}` : emojis.join('');
  const timeline = textEmojis ? `\n${textEmojis}` : '';
  const shareUrl =
    window.location.protocol === 'http:' || window.location.protocol === 'https:'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://tatsujin.moe/games/cityseam/';
  const text = dict.dailyShareFmt({
    day: dailyLevelDef.dailyDayNumber,
    date: dailyLevelDef.dailyDateKey,
    streak,
    medal,
    actions: totalActions,
    par: parActions,
    stitches: gameState.stitches,
    snips: gameState.snips || 0,
    steps: gameState.steps,
    timeline,
    url: shareUrl,
  });

  // Render crisp 3D miniature city share card PNG!
  clearDailyShareCard();
  let blob = null;
  try {
    const snapshot = stage.captureSnapshot();
    const cardCanvas = buildDailyShareCardCanvas({
      snapshot,
      dict,
      day: dailyLevelDef.dailyDayNumber,
      date: dailyLevelDef.dailyDateKey,
      streak,
      medal,
      metPar,
      actions: totalActions,
      par: parActions,
      stitches: gameState.stitches,
      snips: gameState.snips || 0,
      steps: gameState.steps,
      emojis,
      url: shareUrl,
    });
    if (cardCanvas) {
      blob = await new Promise((resolve) => cardCanvas.toBlob((b) => resolve(b), 'image/png'));
    }
  } catch {
    blob = null;
  }

  // Always display the inline 3D Share Card preview (works reliably on Windows, Android, iOS, macOS!)
  dailyShareCardText = text;
  if (blob && resShareCard && resShareImg && resDownloadImgBtn) {
    dailyShareCardBlob = blob;
    dailyShareCardUrl = URL.createObjectURL(blob);
    resShareImg.src = dailyShareCardUrl;
    resDownloadImgBtn.href = dailyShareCardUrl;
    resDownloadImgBtn.download = `cityseam-daily-${dailyLevelDef.dailyDateKey}.png`;
    const canCopyImage = Boolean(
      window.isSecureContext && navigator.clipboard?.write && typeof ClipboardItem !== 'undefined'
    );
    resCopyImgBtn?.classList.toggle('hidden', !canCopyImage);
    resShareCard.classList.remove('hidden');
  }

  // Only invoke native OS Share Sheet on touch-first mobile devices (Windows desktop share sheet drops PNG on Copy!)
  const isTouchDevice = Boolean(
    window.matchMedia?.('(pointer: coarse)')?.matches && !window.matchMedia?.('(pointer: fine)')?.matches
  );
  if (isTouchDevice && blob && typeof File !== 'undefined' && navigator.share && navigator.canShare) {
    const filename = `cityseam-daily-${dailyLevelDef.dailyDateKey}.png`;
    const file = new File([blob], filename, { type: 'image/png' });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({
          files: [file],
          title: dict.dailyCardHeaderFmt(dailyLevelDef.dailyDayNumber),
          text,
        });
        resShareMsg.textContent = dict.dailySharedNative;
        resShareMsg.classList.remove('hidden');
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
  }

  copyDailyShareText();
}

function copyDailyShareText() {
  const dict = t();
  const text = dailyShareCardText;
  if (!text) return;
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).then(
      () => {
        resShareMsg.textContent = dict.dailyCopied;
        resShareMsg.classList.remove('hidden');
      },
      () => {
        resShareMsg.textContent = text;
        resShareMsg.classList.remove('hidden');
      }
    );
  } else {
    resShareMsg.textContent = text;
    resShareMsg.classList.remove('hidden');
  }
}

function copyDailyShareImage() {
  const dict = t();
  if (!dailyShareCardBlob) return;
  if (!window.isSecureContext || !navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    resShareMsg.textContent = dict.dailyImgCopyFail;
    resShareMsg.classList.remove('hidden');
    return;
  }
  // Call navigator.clipboard.write synchronously inside the click gesture with a Promise<Blob>
  // so both Chrome (Windows/Android) and Safari preserve transient user activation!
  const pngBlob =
    dailyShareCardBlob.type === 'image/png'
      ? dailyShareCardBlob
      : new Blob([dailyShareCardBlob], { type: 'image/png' });
  const item = new ClipboardItem({ 'image/png': Promise.resolve(pngBlob) });
  navigator.clipboard.write([item]).then(
    () => {
      resShareMsg.textContent = dict.dailyImgCopied;
      resShareMsg.classList.remove('hidden');
    },
    async () => {
      // Fallback on Android Chrome where OS clipboard blocks binary image writes:
      // offer native file-only share sheet if supported, otherwise show clear guidance!
      if (typeof File !== 'undefined' && navigator.share && navigator.canShare && dailyLevelDef) {
        const file = new File([pngBlob], `cityseam-daily-${dailyLevelDef.dailyDateKey}.png`, {
          type: 'image/png',
        });
        if (navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({ files: [file] });
            resShareMsg.textContent = dict.dailySharedNative;
            resShareMsg.classList.remove('hidden');
            return;
          } catch {
            // fall through to clear message
          }
        }
      }
      resShareMsg.textContent = dict.dailyImgCopyFail;
      resShareMsg.classList.remove('hidden');
    }
  );
}

function shareCustomResult() {
  if (!customLevelDef) return;
  const dict = t();
  const code = encodeCustomLevel(customLevelDef);
  const shareUrl = `${window.location.origin}${window.location.pathname}#custom=${code}`;
  syncUrlHash(`custom=${code}`);
  const ops = customLevelDef.parActions || getTotalActions(gameState);
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(shareUrl).then(
      () => {
        resShareMsg.textContent = dict.customShareProofCopiedFmt(ops);
        resShareMsg.classList.remove('hidden');
      },
      () => {
        resShareMsg.textContent = dict.customShareProofUrlFmt(ops);
        resShareMsg.classList.remove('hidden');
      }
    );
  } else {
    resShareMsg.textContent = dict.customShareProofUrlFmt(ops);
    resShareMsg.classList.remove('hidden');
  }
}

let lastResultMeta = null;

function updateResultLevelMeta() {
  if (!resLevelId || !resLevelName) return;
  const dict = t();
  const def = getCurrentDef();
  if (dailyLevelDef) {
    resLevelId.textContent = `#${dailyLevelDef.dailyDayNumber}`;
    resLevelName.textContent = '';
    const chLabel = dict.chapters?.[dailyLevelDef.chapter] || '';
    if (chLabel) {
      resLevelName.append(document.createTextNode(`${chLabel} · `));
    }
    const dateSpan = document.createElement('span');
    dateSpan.className = 'result-level-date';
    dateSpan.textContent = dailyLevelDef.dailyDateKey;
    resLevelName.append(dateSpan);
  } else if (customLevelDef) {
    resLevelId.textContent = def.id || 'CUSTOM';
    resLevelName.textContent = customLevelDef.customName || dict.customLevelName;
  } else {
    resLevelId.textContent = def.id;
    resLevelName.textContent = dict.levels?.[def.id]?.name || def.id;
  }
}

function updateResultCardCopy() {
  if (!gameState || !lastResultMeta) return;
  const dict = t();
  updateResultLevelMeta();
  if (lastResultMeta.status === 'won') {
    resTitle.textContent = dailyLevelDef
      ? dict.winDailyTitle(dailyLevelDef.dailyDayNumber)
      : lastResultMeta.isGrandFinale
        ? dict.winMasterTitle
        : dict.winTitle;
    resSub.textContent = lastResultMeta.metPar ? dict.winSubGold : dict.winSubNormal;
    if (lastResultMeta.unlockedChapterId && dict.chapters?.[lastResultMeta.unlockedChapterId]) {
      resUnlock.textContent = dict.winChapterUnlockFmt(dict.chapters[lastResultMeta.unlockedChapterId]);
      resUnlock.classList.remove('hidden');
    } else if (dailyLevelDef && lastResultMeta.dailyStreak >= 2 && dict.dailyStreakFmt) {
      resUnlock.textContent = dict.dailyStreakFmt(lastResultMeta.dailyStreak);
      resUnlock.classList.remove('hidden');
    } else {
      resUnlock.classList.add('hidden');
    }
    resStats.textContent = dict.winStatsFmt(
      lastResultMeta.totalActions,
      lastResultMeta.showOptimalPar ? lastResultMeta.parActions : null,
      gameState.stitches,
      gameState.snips || 0,
      gameState.steps
    );
  } else {
    resTitle.textContent = dict.failTitle;
    resSub.textContent = dict.failReasons[lastResultMeta.failReason] || dict.failReasons.pit;
    resUnlock.classList.add('hidden');
    resStats.textContent = '';
  }
}

function showResultCardNow() {
  if (!gameState || gameState.status === 'playing' || (screenMode !== 'playing' && screenMode !== 'result')) return;
  const def = getCurrentDef();

  screenMode = 'result';
  updateInputHintBar();
  resultScreen.classList.remove('hidden');
  resUnlock.classList.add('hidden');
  resShareMsg.classList.add('hidden');
  clearDailyShareCard();

  if (gameState.status === 'won') {
    const totalActions = getTotalActions(gameState);
    // For custom levels, embed the player's own verified winning action path as proof-of-clear!
    // Never inflate parActions when parOptimal is already proven (e.g. legacy #custom= links without pr).
    if (customLevelDef && actionHistory.length > 0) {
      const check = verifyActionTrace(customLevelDef, actionHistory);
      if (check.valid) {
        const isAlreadyOptimal = Boolean(customLevelDef.parOptimal);
        const prevPar = customLevelDef.parActions || Infinity;
        if (isAlreadyOptimal) {
          if (check.actions <= prevPar && (!customLevelDef.proofTrace?.length || check.actions < prevPar)) {
            customLevelDef.proofTrace = [...actionHistory];
            if (check.actions < prevPar) {
              customLevelDef.parActions = check.actions;
              customLevelDef.parSteps = check.steps;
              customLevelDef.parStitches = check.stitches;
            }
          }
        } else {
          const shouldAdoptProof =
            !customLevelDef.proofVerified ||
            !customLevelDef.proofTrace?.length ||
            check.actions < prevPar;
          if (shouldAdoptProof) {
            customLevelDef.proofTrace = [...actionHistory];
            customLevelDef.parActions = check.actions;
            customLevelDef.parSteps = check.steps;
            customLevelDef.parStitches = check.stitches;
          }
        }
        customLevelDef.proofVerified = true;
        customLevelDef.unverified = false;
      }
    }
    const parActions = def.parActions || (def.parSteps + (def.parStitches || 1));
    const showOptimalPar = hasOptimalPar(def);
    const metPar = showOptimalPar && totalActions <= parActions;
    let unlockedNextChapterId = null;

    if (dailyLevelDef) {
      const dKey = `DAILY:${dailyLevelDef.dailyDateKey}`;
      const prev = progress[dKey];
      progress[dKey] = {
        bestActions: prev?.bestActions != null ? Math.min(prev.bestActions, totalActions) : totalActions,
        bestSteps: prev?.bestSteps != null ? Math.min(prev.bestSteps, gameState.steps) : gameState.steps,
        bestStitches: prev?.bestStitches != null ? Math.min(prev.bestStitches, gameState.stitches) : gameState.stitches,
        par: prev?.par === true || metPar,
      };
      saveProgress(progress);
    } else if (!customLevelDef) {
      const wasCleared = Boolean(progress[def.id]);
      const prev = progress[def.id];
      progress[def.id] = {
        bestActions: prev?.bestActions != null ? Math.min(prev.bestActions, totalActions) : totalActions,
        bestSteps: prev?.bestSteps != null ? Math.min(prev.bestSteps, gameState.steps) : gameState.steps,
        bestStitches: prev?.bestStitches != null ? Math.min(prev.bestStitches, gameState.stitches) : gameState.stitches,
        par: prev?.par === true || metPar,
      };
      saveProgress(progress);

      if (!wasCleared && currentLevelIdx + 1 < LEVELS.length) {
        const nextDef = LEVELS[currentLevelIdx + 1];
        if (nextDef.chapter !== def.chapter) {
          unlockedNextChapterId = nextDef.chapter;
        }
      }
    }

    const isGrandFinale = !customLevelDef && !dailyLevelDef && currentLevelIdx === LEVELS.length - 1;
    const dailyStreak = dailyLevelDef ? computeDailyStreak(progress) : 0;
    lastResultMeta = {
      status: 'won',
      totalActions,
      parActions,
      showOptimalPar,
      metPar,
      isGrandFinale,
      unlockedChapterId: unlockedNextChapterId,
      dailyStreak,
      failReason: null,
    };
    resultCard.classList.remove('fail');
    resBadge.textContent = isGrandFinale ? '✦★✦' : metPar ? '★' : '✓';
    updateResultCardCopy();
    resUndoBtn.classList.add('hidden');
    resWatchBtn.classList.toggle('hidden', replayFrames.length < 2);
    const canShareCustom = Boolean(customLevelDef && customLevelDef.proofTrace?.length);
    resShareCustomBtn?.classList.toggle('hidden', !canShareCustom);
    resEditBtn?.classList.toggle('hidden', !customLevelDef);
    resShareDailyBtn.classList.toggle('hidden', !dailyLevelDef);
    const hasNext = !customLevelDef && !dailyLevelDef && currentLevelIdx < LEVELS.length - 1;
    resNextBtn.classList.toggle('hidden', !hasNext);
    if (hasNext) resNextBtn.focus();
    else if (canShareCustom && resShareCustomBtn) resShareCustomBtn.focus();
    else if (customLevelDef && resEditBtn) resEditBtn.focus();
    else if (dailyLevelDef) resShareDailyBtn.focus();
    else resLevelsBtn.focus();
  } else {
    lastResultMeta = {
      status: 'failed',
      totalActions: 0,
      parActions: 0,
      showOptimalPar: false,
      metPar: false,
      isGrandFinale: false,
      unlockedChapterId: null,
      dailyStreak: 0,
      failReason: gameState.failReason || 'pit',
    };
    resultCard.classList.add('fail');
    resBadge.textContent = '✕';
    updateResultCardCopy();
    resNextBtn.classList.add('hidden');
    resShareDailyBtn.classList.add('hidden');
    resShareCustomBtn?.classList.add('hidden');
    resWatchBtn.classList.add('hidden');
    resEditBtn?.classList.toggle('hidden', !customLevelDef);
    resUndoBtn.classList.remove('hidden');
    resUndoBtn.focus();
  }
}

function checkEndState() {
  if (!gameState || gameState.status === 'playing') return;
  stopStepHold();
  if (endDelayTimer) window.clearTimeout(endDelayTimer);
  // Let win spin-jump (714ms) & fail animations (555ms) play out fully before modal overlay!
  const delay = settings.reducedMotion ? 40 : gameState.status === 'won' ? 780 : 600;
  endDelayTimer = window.setTimeout(() => {
    endDelayTimer = null;
    showResultCardNow();
  }, delay);
}

function openTitleScreen() {
  studio.cleanupOnExit();
  stopStepHold();
  stopReplay();
  if (endDelayTimer) {
    window.clearTimeout(endDelayTimer);
    endDelayTimer = null;
  }
  customLevelDef = null;
  dailyLevelDef = null;
  parReqId++;
  parInFlightDef = null;
  syncUrlHash('');
  screenMode = 'title';
  syncDialogFooterVisibility();
  clearGpFocus();
  stage.setEditMode(false);
  btnZoomReset?.classList.add('hidden');
  hudInspector?.classList.add('hidden');
  audio.setPleatStasis(0);
  hud.classList.add('hidden');
  studioHud.classList.add('hidden');
  resultScreen.classList.add('hidden');
  clearDailyShareCard();
  titleScreen.classList.remove('hidden');
  const recIdx = getNextRecommendedLevelIndex();
  if (!isLevelUnlocked(selectedTitleLevelIdx)) {
    selectedTitleLevelIdx = recIdx;
  }
  activeChapterTab = LEVELS[selectedTitleLevelIdx]?.chapter || 1;
  renderTitleCatalog();
  previewTitleChapterStage(activeChapterTab);
  updateInputHintBar();
}

// ==================== UI RENDERING & I18N ====================

function updateHud() {
  if (!gameState) return;
  const def = getCurrentDef();
  const dict = t();
  const lvlCopy = customLevelDef
    ? {
        name: customLevelDef.customName || dict.customLevelName,
        tip: customLevelDef.unverified
          ? dict.customUnverifiedTip || ''
          : customLevelDef.fromShareLink &&
              customLevelDef.proofVerified &&
              !customLevelDef.parOptimal &&
              customLevelDef.parCheckDone
            ? dict.customProofVerifiedTip || ''
            : '',
      }
    : dailyLevelDef
      ? { name: dict.dailyLevelName(dailyLevelDef.dailyDayNumber), tip: dict.dailyLevelTip }
      : dict.levels[def.id] || { name: def.id, tip: '' };

  hudChapter.textContent = dict.chapters[def.chapter] || '';
  hudLevelId.textContent = dailyLevelDef ? `#${dailyLevelDef.dailyDayNumber}` : def.id;
  hudLevelName.textContent = lvlCopy.name;
  const freeSpools = Math.max(0, gameState.spools - gameState.pleats.length);
  const totalActions = getTotalActions(gameState);
  const parActions = hasOptimalPar(def) ? def.parActions || (def.parSteps + (def.parStitches || 1)) : null;
  const nextSpoolText = `✦ ${dict.spoolsFmt(freeSpools, gameState.spools)}`;
  const nextStepText = dict.actionsFmt(totalActions, parActions);
  hudSpools.textContent = nextSpoolText;
  hudSteps.textContent = nextStepText;
  if (prevSpoolText && prevSpoolText !== nextSpoolText) triggerPillPop(hudSpools);
  if (prevStepText && prevStepText !== nextStepText) triggerPillPop(hudSteps);
  prevSpoolText = nextSpoolText;
  prevStepText = nextStepText;
  hudTip.textContent = lvlCopy.tip;
  hudTip.classList.toggle('collapsed', tipCollapsedOnMobile || !lvlCopy.tip);

  btnBackStudio.classList.toggle('hidden', !customLevelDef);
  const isCampaign = !customLevelDef && !dailyLevelDef;
  if (btnPrevLevel && btnNextLevel) {
    btnPrevLevel.classList.toggle('hidden', !isCampaign);
    btnNextLevel.classList.toggle('hidden', !isCampaign);
    if (isCampaign) {
      const canPrev = currentLevelIdx > 0;
      const hasNext = currentLevelIdx < LEVELS.length - 1;
      const nextUnlocked = hasNext && isLevelUnlocked(currentLevelIdx + 1);
      btnPrevLevel.disabled = !canPrev;
      btnNextLevel.disabled = !nextUnlocked;
      const prevDef = canPrev ? LEVELS[currentLevelIdx - 1] : null;
      const nextDef = hasNext ? LEVELS[currentLevelIdx + 1] : null;
      const prevTitle = prevDef
        ? `${dict.btnPrevLevel} (${prevDef.id} ${dict.levels?.[prevDef.id]?.name || ''})`.trim()
        : dict.btnPrevLevel;
      const nextTitle = !hasNext
        ? dict.btnNextLevelShort
        : nextUnlocked
          ? `${dict.btnNextLevelShort} (${nextDef.id} ${dict.levels?.[nextDef.id]?.name || ''})`.trim()
          : `${dict.btnNextLevelShort} (${dict.lockedLabel})`;
      btnPrevLevel.title = prevTitle;
      btnPrevLevel.setAttribute('aria-label', prevTitle);
      btnNextLevel.title = nextTitle;
      btnNextLevel.setAttribute('aria-label', nextTitle);
    }
  }
  btnUndo.disabled = undoStack.length === 0;
  if (btnRedo) {
    btnRedo.classList.toggle('hidden', redoStack.length === 0);
    btnRedo.disabled = redoStack.length === 0;
  }
  btnSnip.disabled = gameState.pleats.length === 0;
  btnPeek.disabled = gameState.pleats.length === 0;
  btnPeek.classList.toggle('active', peekToggle && gameState.pleats.length > 0);

  // Lethal next-step safety warning on Step button + 1-1 post-stitch onboarding pulse!
  const stepPreviews = gameState.status === 'playing' ? computeStepPreview(gameState) : [];
  const nextStepLethal = stepPreviews.some(
    (p) => p.type === 'commuter' && p.active && (p.danger || p.vanClash)
  );
  btnStep.classList.toggle('step-danger', nextStepLethal);
  if (stepIconEl) stepIconEl.textContent = nextStepLethal ? '⚠' : '▶';
  if (!stage.hintHighlight) {
    const tutPulse =
      !customLevelDef &&
      !dailyLevelDef &&
      def.id === '1-1' &&
      gameState.pleats.length > 0 &&
      gameState.steps === 0 &&
      !nextStepLethal;
    btnStep.classList.toggle('hint-pulse', tutPulse);
  }

  activePleatsBar.innerHTML = '';
  if (gameState.pleats.length > 0) {
    activePleatsBar.classList.remove('hidden');
    const activeTargetId = stage.targetedPleatId;
    const showKeyBadge = inputModality !== 'touch';
    gameState.pleats.forEach((p, idx) => {
      const chip = document.createElement('button');
      chip.type = 'button';
      const spoolClass = `spool-${idx % SPOOL_PALETTE.length}`;
      chip.className = `pleat-chip ${spoolClass}${activeTargetId === p.id ? ' targeted' : ''}`;
      const axisLabel = p.axis === 'x' ? '┃' : '━';
      const dotColor = SPOOL_PALETTE[idx % SPOOL_PALETTE.length].color;
      const keyBadge = showKeyBadge
        ? `<kbd class="pleat-kbd" aria-hidden="true">${inputModality === 'gamepad' ? 'LT' : idx + 1}</kbd>`
        : '';
      chip.innerHTML = `<span class="pleat-dot" style="background:${dotColor}" aria-hidden="true"></span><span>✂ #${idx + 1} (${axisLabel} ${p.start}–${p.end})</span>${keyBadge}`;
      chip.addEventListener('pointerenter', () => {
        stage.hoveredPleatId = p.id;
      });
      chip.addEventListener('pointerleave', () => {
        stage.hoveredPleatId = null;
      });
      chip.addEventListener('click', () => handleSnip(p.id));
      activePleatsBar.appendChild(chip);
    });
  } else {
    activePleatsBar.classList.add('hidden');
  }
}

const LOCK_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`;
const CROWN_SVG = `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" class="chapter-crown-svg"><path d="M3 18h18v2H3v-2Zm0-2L5 7l4.5 4L12 5l2.5 6L19 7l2 9H3Z"/></svg>`;

function getNextRecommendedLevelIndex() {
  const firstUncleared = LEVELS.findIndex((lvl, idx) => !progress[lvl.id] && isLevelUnlocked(idx));
  return firstUncleared === -1 ? LEVELS.length - 1 : firstUncleared;
}

function previewTitleChapterStage(chapterId) {
  if (screenMode !== 'title') return;
  const sampleDef = LEVELS.find((l) => l.chapter === chapterId) || LEVELS[0];
  if (sampleDef) {
    stage.loadLevel(createLevelState(sampleDef), sampleDef.chapter);
    if (bgmPrimed) {
      audio.setChapter(sampleDef.chapter);
    }
  }
}

function renderTitleCatalog() {
  const dict = t();
  const clearedCount = LEVELS.filter((l) => !!progress[l.id]).length;
  const parStars = LEVELS.filter((l) => !!progress[l.id]?.par).length;
  document.getElementById('title-progress').textContent = dict.progressFmt(
    clearedCount,
    LEVELS.length,
    parStars
  );
  primaryPlayBtn.textContent = clearedCount > 0 ? dict.continueBtn : dict.startBtn;

  const dailyInfo = getDailyDateInfo();
  const dailyRec = progress[`DAILY:${dailyInfo.dateKey}`];
  const dailyStreak = computeDailyStreak(progress);
  const streakTag = dailyStreak >= 2 ? ` 🔥${dailyStreak}` : '';
  dailyPlayBtn.textContent = `${dict.dailyBtn}${dailyRec ? ' ✓' : ''}${streakTag}`;

  if (!isLevelUnlocked(selectedTitleLevelIdx)) {
    selectedTitleLevelIdx = getNextRecommendedLevelIndex();
  }

  const titleCardEl = titleScreen.querySelector('.title-card');
  if (titleCardEl) titleCardEl.dataset.chapter = String(activeChapterTab);

  chapterTabsEl.innerHTML = '';
  for (const ch of CHAPTERS) {
    const chUnlocked = isChapterUnlocked(ch.id);
    const chLevels = LEVELS.filter((l) => l.chapter === ch.id);
    const chDone = chLevels.filter((l) => !!progress[l.id]).length;
    const chStars = chLevels.filter((l) => !!progress[l.id]?.par).length;
    const mastered = chStars === chLevels.length && chLevels.length > 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.dataset.chapter = String(ch.id);
    btn.className = `chapter-tab${ch.id === activeChapterTab ? ' active' : ''}${chUnlocked ? '' : ' locked'}`;
    btn.setAttribute('role', 'tab');
    btn.setAttribute('aria-selected', String(ch.id === activeChapterTab));
    btn.innerHTML = `<span class="chapter-tab-title">${mastered ? CROWN_SVG : ''}${dict.chapters[ch.id]}</span><span class="chapter-tab-meta">${chDone}/${chLevels.length} · ★${chStars}</span>`;
    btn.addEventListener('click', () => {
      activeChapterTab = ch.id;
      const firstInCh = LEVELS.findIndex((l, i) => l.chapter === ch.id && isLevelUnlocked(i));
      if (firstInCh !== -1) selectedTitleLevelIdx = firstInCh;
      renderTitleCatalog();
      previewTitleChapterStage(ch.id);
    });
    chapterTabsEl.appendChild(btn);
  }

  levelGridEl.innerHTML = '';
  LEVELS.forEach((lvl, idx) => {
    if (lvl.chapter !== activeChapterTab) return;
    const unlocked = isLevelUnlocked(idx);
    const rec = progress[lvl.id];
    const copy = dict.levels[lvl.id] || { name: lvl.id };
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.dataset.levelIdx = String(idx);
    tile.dataset.chapter = String(lvl.chapter);
    tile.disabled = !unlocked;
    tile.className = `level-tile${rec ? ' cleared' : ''}${rec?.par ? ' par' : ''}${unlocked ? '' : ' locked'}${unlocked && idx === selectedTitleLevelIdx ? ' selected' : ''}`;
    if (!unlocked) tile.title = dict.lockedLabel;
    const starMark = rec?.par ? '★' : rec ? '✓' : '○';
    const parAct = lvl.parActions || (lvl.parSteps + (lvl.parStitches || 1));
    const bestLine = rec
      ? rec.bestActions != null
        ? `<span class="level-tile-best">⚡ ${rec.bestActions}/${parAct}</span>`
        : `<span class="level-tile-best">✓ ${rec.bestSteps}</span>`
      : '';
    tile.innerHTML = `
      <span class="level-tile-head">
        <span>${lvl.id} · ✦${lvl.spools}</span>
        <span class="${unlocked ? 'level-tile-star' : 'level-tile-lock'}">${unlocked ? starMark : LOCK_SVG}</span>
      </span>
      <span class="level-tile-title">${copy.name}</span>
      ${bestLine}
    `;
    if (unlocked) {
      tile.addEventListener('click', () => startLevel(idx));
    }
    levelGridEl.appendChild(tile);
  });
}

function applyLocalization() {
  const dict = t();
  document.documentElement.lang = settings.lang;
  document.title = dict.pageTitle;

  const setTxt = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setTxt('lang-btn', dict.langBtn);
  setTxt('studio-open-btn', `✂ ${dict.studioBtn}`);
  setTxt('title-menu-btn', dict.menuBtn);
  setTxt('hub-back-link', `← ${dict.backHub}`);
  setTxt('dialog-hub-link', dict.backHub);
  setTxt('title-eyebrow', dict.eyebrow);
  setTxt('game-title-heading', dict.gameTitle);
  setTxt('game-subtitle-text', dict.gameSubtitle);
  setTxt('title-hint', dict.titleHint);

  setTxt('lbl-undo', dict.btnUndo);
  setTxt('lbl-redo', dict.btnRedo);
  setTxt('lbl-snip', dict.btnSnip);
  setTxt('lbl-peek', dict.btnPeek);
  setTxt('lbl-step', dict.btnStep);
  setTxt('lbl-reset', dict.btnReset);
  setTxt('lbl-back-studio', dict.btnBackStudio);
  setTxt('btn-hint', `? ${dict.btnHint}`);
  setTxt('btn-levels', dict.btnLevels);
  setTxt('btn-menu', dict.btnMenu);

  setTxt('res-undo-btn', dict.btnUndoLast);
  setTxt('res-next-btn', dict.btnNextLevel);
  setTxt('res-share-daily-btn', dict.btnShareDaily);
  setTxt('res-copy-img-btn', dict.btnCopyShareImg);
  setTxt('res-copy-text-btn', dict.btnCopyShareText);
  setTxt('res-download-img-btn', dict.btnDownloadShareImg);
  setTxt('res-share-custom-btn', dict.btnShareCustom);
  setTxt('res-watch-btn', dict.btnWatchReplay);
  setTxt('res-edit-btn', dict.btnReturnStudio);
  setTxt('res-replay-btn', dict.btnReplay);
  setTxt('res-levels-btn', dict.btnLevelSelect);

  setTxt('dialog-title', dict.dialogTitle);
  setTxt('tab-rules', dict.tabRules);
  setTxt('tab-settings', dict.tabSettings);
  setTxt('tab-changelog', dict.tabChangelog);
  panelRules.innerHTML = dict.rulesHtml;
  if (changelogIntro) changelogIntro.innerHTML = dict.changelogIntroHtml || '';
  setTxt('changelog-links-title', dict.changelogLinksTitle);
  setTxt('changelog-feedback-lead', dict.changelogFeedbackLead);
  setTxt('link-github-repo', dict.linkGithubRepo);
  setTxt('link-github-issues', dict.linkGithubIssues);
  setTxt('link-complexity-proof', dict.linkComplexityProof);

  setTxt('lbl-set-lang', dict.settingLang);
  setTxt('lbl-set-bgm', dict.settingBgm);
  setTxt('lbl-set-bgm-vol', dict.settingBgmVol);
  setTxt('lbl-set-sfx', dict.settingSfx);
  setTxt('lbl-set-sfx-vol', dict.settingSfxVol);
  setTxt('lbl-set-reduced', dict.settingReduced);
  setTxt('btn-reset-progress', dict.btnResetProgress);
  setTxt('btn-dialog-levels', dict.btnDialogLevels);
  setTxt('btn-dialog-restart', dict.btnDialogRestart);
  setTxt('btn-dialog-close', dict.btnClose);

  // Studio copy
  setTxt('studio-title', dict.studioTitle);
  setTxt('studio-lead', studio.foldMode ? dict.studioFoldLead : dict.studioLead);
  setTxt('lbl-studio-size', dict.studioSize);
  setTxt('lbl-studio-spools', dict.studioSpools);
  setTxt('lbl-studio-theme', dict.studioTheme);
  setTxt('studio-fold-btn', dict.studioFold);
  setTxt('studio-save-btn', dict.studioSave);
  setTxt('drafts-dialog-title', dict.studioDraftsTitle);
  setTxt('btn-drafts-clear-all', dict.studioDraftsClearAll);
  setTxt('btn-drafts-close', dict.studioDraftsClose);
  setTxt('studio-sol-btn', studio.isDemoing ? dict.studioSolStop : dict.studioSol);
  setTxt('studio-clear-btn', dict.studioClear);
  setTxt('studio-play-btn', dict.studioPlay);
  setTxt('studio-share-btn', dict.studioShare);
  setTxt('studio-exit-btn', dict.studioClose);

  canvas.setAttribute('aria-label', dict.ariaCanvas);
  activePleatsBar.setAttribute('aria-label', dict.ariaPleats);
  document.querySelector('.hud-dock')?.setAttribute('aria-label', dict.ariaDock);
  chapterTabsEl.setAttribute('aria-label', dict.ariaChapters);
  levelGridEl.setAttribute('aria-label', dict.ariaLevels);
  document.getElementById('dialog-tabs')?.setAttribute('aria-label', dict.ariaDialogTabs);

  setLang.value = settings.lang;
  setBgm.checked = settings.bgm;
  setBgmVol.value = String(settings.bgmVol);
  valBgmVol.textContent = `${settings.bgmVol}%`;
  setSfx.checked = settings.sfx;
  setSfxVol.value = String(settings.sfxVol);
  valSfxVol.textContent = `${settings.sfxVol}%`;
  setReduced.checked = settings.reducedMotion;

  renderTitleCatalog();
  studio.renderPalette();
  if (studio.isDraftsDialogOpen()) studio.renderDraftsDialog();
  if (gameState) updateHud();
  if (screenMode === 'result' && gameState) {
    updateResultCardCopy();
    resShareMsg.classList.add('hidden');
    clearDailyShareCard();
  }
  updateInputHintBar();
}

// ==================== DIALOG & BUTTON LISTENERS ====================

function openMenuDialog() {
  syncDialogFooterVisibility();
  if (!menuDialog.open) menuDialog.showModal();
}

if (!('commandForElement' in HTMLButtonElement.prototype)) {
  btnMenu.addEventListener('click', openMenuDialog);
  titleMenuBtn.addEventListener('click', openMenuDialog);
}
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  menuDialog.addEventListener('pointerdown', (e) => {
    pressedOutside = outside(e, menuDialog);
  });
  menuDialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && outside(e, menuDialog)) menuDialog.close();
  });
}

menuDialog.addEventListener('close', () => {
  const rv = menuDialog.returnValue;
  menuDialog.returnValue = '';
  clearGpFocus();
  if (rv === 'levels') openTitleScreen();
  else if (rv === 'restart') handleReset();
});

function switchDialogTab(tab) {
  const isRules = tab === 'rules';
  const isSettings = tab === 'settings';
  const isChangelog = tab === 'changelog';
  tabRules.classList.toggle('active', isRules);
  tabRules.setAttribute('aria-selected', String(isRules));
  tabSettings.classList.toggle('active', isSettings);
  tabSettings.setAttribute('aria-selected', String(isSettings));
  if (tabChangelog) {
    tabChangelog.classList.toggle('active', isChangelog);
    tabChangelog.setAttribute('aria-selected', String(isChangelog));
  }
  panelRules.classList.toggle('hidden', !isRules);
  panelSettings.classList.toggle('hidden', !isSettings);
  if (panelChangelog) panelChangelog.classList.toggle('hidden', !isChangelog);
}
tabRules.addEventListener('click', () => switchDialogTab('rules'));
tabSettings.addEventListener('click', () => switchDialogTab('settings'));
tabChangelog?.addEventListener('click', () => switchDialogTab('changelog'));

langBtn.addEventListener('click', () => {
  const nextIdx = (LANG_ORDER.indexOf(settings.lang) + 1) % LANG_ORDER.length;
  settings.lang = LANG_ORDER[nextIdx];
  saveSettings(settings, { persistLang: true });
  applyLocalization();
});

setLang.addEventListener('change', () => {
  if (!isValidLang(setLang.value)) return;
  settings.lang = setLang.value;
  saveSettings(settings, { persistLang: true });
  applyLocalization();
});

setBgm.addEventListener('change', () => {
  settings.bgm = setBgm.checked;
  saveSettings(settings);
  audio.setSettings({ bgmEnabled: settings.bgm });
});

setBgmVol.addEventListener('input', () => {
  settings.bgmVol = Number(setBgmVol.value);
  valBgmVol.textContent = `${settings.bgmVol}%`;
  saveSettings(settings);
  audio.setSettings({ bgmVol: settings.bgmVol / 100 });
});

setSfx.addEventListener('change', () => {
  settings.sfx = setSfx.checked;
  saveSettings(settings);
  audio.setSettings({ sfxEnabled: settings.sfx });
});

setSfxVol.addEventListener('input', () => {
  settings.sfxVol = Number(setSfxVol.value);
  valSfxVol.textContent = `${settings.sfxVol}%`;
  saveSettings(settings);
  audio.setSettings({ sfxVol: settings.sfxVol / 100 });
});

setReduced.addEventListener('change', () => {
  settings.reducedMotion = setReduced.checked;
  saveSettings(settings);
  stage.setReducedMotion(settings.reducedMotion);
  audio.setSettings({ reducedMotion: settings.reducedMotion });
});

btnResetProgress.addEventListener('click', () => {
  if (window.confirm(t().resetConfirm)) {
    progress = {};
    saveProgress(progress);
    selectedTitleLevelIdx = 0;
    activeChapterTab = 1;
    renderTitleCatalog();
  }
});

hudLevelCard?.addEventListener('click', () => {
  tipCollapsedOnMobile = !tipCollapsedOnMobile;
  updateHud();
});
btnPrevLevel?.addEventListener('click', () => {
  if (!customLevelDef && !dailyLevelDef && currentLevelIdx > 0) {
    startLevel(currentLevelIdx - 1);
  }
});
btnNextLevel?.addEventListener('click', () => {
  if (
    !customLevelDef &&
    !dailyLevelDef &&
    currentLevelIdx < LEVELS.length - 1 &&
    isLevelUnlocked(currentLevelIdx + 1)
  ) {
    startLevel(currentLevelIdx + 1);
  }
});

primaryPlayBtn.addEventListener('click', () => startLevel(getNextRecommendedLevelIndex()));
dailyPlayBtn.addEventListener('click', () => startDailyLevel());
studioOpenBtn.addEventListener('click', () => openStudioMode());
btnBackStudio.addEventListener('click', () => openStudioMode(customLevelDef));
btnZoomReset?.addEventListener('click', () => stage.resetView());
btnUndo.addEventListener('click', handleUndo);
btnRedo?.addEventListener('click', handleRedo);
btnSnip.addEventListener('click', () => handleSnip());
btnPeek.addEventListener('click', () => togglePeek());
btnReset.addEventListener('click', handleReset);
btnHint.addEventListener('click', handleHint);
hudToast?.addEventListener('click', hideToast);
btnLevels.addEventListener('click', openTitleScreen);

btnStep.addEventListener('pointerdown', (e) => {
  if (e.button === 2) return;
  startStepHold();
});
btnStep.addEventListener('pointerup', stopStepHold);
btnStep.addEventListener('pointerleave', stopStepHold);
btnStep.addEventListener('pointercancel', stopStepHold);

resUndoBtn.addEventListener('click', handleUndo);
resNextBtn.addEventListener('click', () => startLevel(currentLevelIdx + 1));
resShareDailyBtn.addEventListener('click', shareDailyResult);
resCopyImgBtn?.addEventListener('click', copyDailyShareImage);
resCopyTextBtn?.addEventListener('click', copyDailyShareText);
resShareCustomBtn?.addEventListener('click', shareCustomResult);
resWatchBtn.addEventListener('click', startWatchReplay);
resEditBtn?.addEventListener('click', () => openStudioMode(customLevelDef));
resReplayBtn.addEventListener('click', handleReset);
resLevelsBtn.addEventListener('click', openTitleScreen);

// ==================== KEYBOARD & GAMEPAD CONTROLS ====================

function moveSeamCursor(axis, delta) {
  const activeState = screenMode === 'playing' ? gameState : screenMode === 'studio' && studio.foldMode ? stage.state : null;
  if (!activeState || isReplaying) return;
  // Axis-Lock Guard: once the 1st pin is placed, ignore perpendicular axis input so diagonal stick tilts never jump unexpectedly!
  if (stage.selectedSeam && axis !== stage.selectedSeam.axis) {
    return;
  }
  const maxIdx = axis === 'x' ? activeState.width : activeState.height;
  const total = maxIdx + 1;
  const isHidden = (idx) =>
    activeState.pleats.some((p) => p.axis === axis && idx > p.start && idx < p.end);

  if (cursorAxis !== axis) {
    cursorAxis = axis;
    cursorIndex = Math.max(0, Math.min(maxIdx, Math.floor(maxIdx / 2)));
  } else if (delta !== 0) {
    cursorIndex = (cursorIndex + delta + total) % total;
  }
  const stepDir = delta < 0 ? -1 : 1;
  for (let tries = 0; tries < total && isHidden(cursorIndex); tries++) {
    cursorIndex = (cursorIndex + stepDir + total) % total;
  }
  keyboardCursorActive = true;
  const boundaryPleat = !stage.selectedSeam
    ? activeState.pleats.find((p) => p.axis === cursorAxis && (p.start === cursorIndex || p.end === cursorIndex))
    : null;
  stage.setTargetedPleatId(boundaryPleat ? boundaryPleat.id : null);
  stage.setGamepadFocus({ axis: cursorAxis, index: cursorIndex }, null);
  if (screenMode === 'playing') updateHud();
}

window.addEventListener('keydown', (e) => {
  setInputModality('kbm');
  unlockAmbientBgm();
  if (menuDialog.open || studio.isDraftsDialogOpen()) return;

  if (screenMode === 'studio') {
    const tag = document.activeElement?.tagName;
    if (e.key === 'Escape') {
      e.preventDefault();
      openTitleScreen();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
      e.preventDefault();
      if (e.shiftKey) studio.redo();
      else studio.undo();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
      e.preventDefault();
      studio.redo();
      return;
    }
    if (tag === 'SELECT' || tag === 'INPUT') return;
    if (e.altKey && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault();
      if (e.key === 'ArrowLeft') studio.shiftBoard(-1, 0);
      else if (e.key === 'ArrowRight') studio.shiftBoard(1, 0);
      else if (e.key === 'ArrowUp') studio.shiftBoard(0, -1);
      else if (e.key === 'ArrowDown') studio.shiftBoard(0, 1);
      return;
    }
    if (e.key === 'f' || e.key === 'F') {
      e.preventDefault();
      studio.toggleFoldMode();
      return;
    }
    if (studio.foldMode) {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        moveSeamCursor('x', -1);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        moveSeamCursor('x', 1);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        moveSeamCursor('y', -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        moveSeamCursor('y', 1);
      } else if (e.key === 'Tab') {
        e.preventDefault();
        if (!stage.selectedSeam) moveSeamCursor(cursorAxis === 'x' ? 'y' : 'x', 0);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!keyboardCursorActive) moveSeamCursor(cursorAxis, 0);
        stage.selectOrCommitSeam(cursorAxis, cursorIndex);
      } else if (e.key === 'x' || e.key === 'X' || e.key === 'Backspace') {
        e.preventDefault();
        if (stage.selectedSeam) stage.clearSelection();
        else if (studio.initialPleats.length > 0) {
          audio.playSnip();
          studio.removeInitialPleatByIndex(studio.initialPleats.length - 1);
        }
      }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      e.preventDefault();
      stage.setEditCursor(stage.editCursor.x - 1, stage.editCursor.y);
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      e.preventDefault();
      stage.setEditCursor(stage.editCursor.x + 1, stage.editCursor.y);
    } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      e.preventDefault();
      stage.setEditCursor(stage.editCursor.x, stage.editCursor.y - 1);
    } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
      e.preventDefault();
      stage.setEditCursor(stage.editCursor.x, stage.editCursor.y + 1);
    } else if (e.key === 'q' || e.key === 'Q' || e.key === '[') {
      e.preventDefault();
      studio.cycleTool(-1);
    } else if (e.key === 'e' || e.key === 'E' || e.key === ']') {
      e.preventDefault();
      studio.cycleTool(1);
    } else if (
      (e.key === 'Enter' || e.key === ' ') &&
      (document.activeElement === document.body || document.activeElement === canvas)
    ) {
      e.preventDefault();
      studio.paintAt(stage.editCursor.x, stage.editCursor.y, false);
    }
    return;
  }

  if (screenMode === 'title') {
    const unlockedTiles = Array.from(levelGridEl.querySelectorAll('.level-tile:not(:disabled)'));
    const cols = window.innerWidth <= 640 ? 2 : 3;
    if (
      unlockedTiles.length > 0 &&
      ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
    ) {
      e.preventDefault();
      let idx = unlockedTiles.findIndex((el) => el === document.activeElement);
      if (idx === -1) {
        idx = unlockedTiles.findIndex((el) => Number(el.dataset.levelIdx) === selectedTitleLevelIdx);
        if (idx === -1) idx = 0;
      } else if (e.key === 'ArrowRight') {
        idx = (idx + 1) % unlockedTiles.length;
      } else if (e.key === 'ArrowLeft') {
        idx = (idx - 1 + unlockedTiles.length) % unlockedTiles.length;
      } else if (e.key === 'ArrowDown') {
        idx = Math.min(unlockedTiles.length - 1, idx + cols);
      } else if (e.key === 'ArrowUp') {
        idx = Math.max(0, idx - cols);
      }
      const target = unlockedTiles[idx];
      selectedTitleLevelIdx = Number(target.dataset.levelIdx);
      unlockedTiles.forEach((el) => el.classList.toggle('selected', el === target));
      target.focus();
      return;
    }
    if (e.key === 'Enter' || e.key === ' ') {
      if (document.activeElement === document.body) {
        e.preventDefault();
        startLevel(getNextRecommendedLevelIndex());
      }
    }
    return;
  }

  if (screenMode === 'result') {
    if (e.key === 'z' || e.key === 'Z') {
      if (gameState?.status === 'lost') {
        e.preventDefault();
        handleUndo();
      }
    } else if (e.key === 'r' || e.key === 'R') {
      e.preventDefault();
      handleReset();
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (
        gameState?.status === 'won' &&
        !customLevelDef &&
        !dailyLevelDef &&
        currentLevelIdx < LEVELS.length - 1 &&
        (document.activeElement === document.body || document.activeElement === resNextBtn)
      ) {
        e.preventDefault();
        startLevel(currentLevelIdx + 1);
      }
    }
    return;
  }

  switch (e.key) {
    case 'ArrowLeft':
    case 'a':
    case 'A':
      e.preventDefault();
      moveSeamCursor('x', -1);
      break;
    case 'ArrowRight':
    case 'd':
    case 'D':
      e.preventDefault();
      moveSeamCursor('x', 1);
      break;
    case 'ArrowUp':
    case 'w':
    case 'W':
      e.preventDefault();
      moveSeamCursor('y', -1);
      break;
    case 'ArrowDown':
    case 's':
    case 'S':
      e.preventDefault();
      moveSeamCursor('y', 1);
      break;
    case 'Tab':
    case 'q':
    case 'Q':
    case 'e':
    case 'E':
      e.preventDefault();
      if (!stage.selectedSeam) {
        const nextAxis = cursorAxis === 'x' ? 'y' : 'x';
        moveSeamCursor(nextAxis, 0);
      }
      break;
    case 'Enter':
    case 'f':
    case 'F':
      e.preventDefault();
      if (isReplaying) break;
      if (!keyboardCursorActive) moveSeamCursor(cursorAxis, 0);
      stage.selectOrCommitSeam(cursorAxis, cursorIndex);
      break;
    case ' ':
      e.preventDefault();
      if (!e.repeat) handleStep({ isAutoHold: false });
      else handleStep({ isAutoHold: true });
      break;
    case '1':
      if (gameState?.pleats[0]) {
        e.preventDefault();
        handleSnip(gameState.pleats[0].id);
      }
      break;
    case '2':
      if (gameState?.pleats[1]) {
        e.preventDefault();
        handleSnip(gameState.pleats[1].id);
      }
      break;
    case '3':
      if (gameState?.pleats[2]) {
        e.preventDefault();
        handleSnip(gameState.pleats[2].id);
      }
      break;
    case 'x':
    case 'X':
    case 'Backspace':
      e.preventDefault();
      if (stage.selectedSeam) stage.clearSelection();
      else handleSnip();
      break;
    case 'h':
    case 'H':
      e.preventDefault();
      handleHint();
      break;
    case '[':
    case 'PageUp':
      if (!customLevelDef && !dailyLevelDef && currentLevelIdx > 0) {
        e.preventDefault();
        startLevel(currentLevelIdx - 1);
      }
      break;
    case ']':
    case 'PageDown':
      if (
        !customLevelDef &&
        !dailyLevelDef &&
        currentLevelIdx < LEVELS.length - 1 &&
        isLevelUnlocked(currentLevelIdx + 1)
      ) {
        e.preventDefault();
        startLevel(currentLevelIdx + 1);
      }
      break;
    case 'z':
    case 'Z':
      e.preventDefault();
      if (e.shiftKey) handleRedo();
      else handleUndo();
      break;
    case 'y':
    case 'Y':
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        handleRedo();
      }
      break;
    case 'p':
    case 'P':
      e.preventDefault();
      togglePeek();
      break;
    case 'r':
    case 'R':
      e.preventDefault();
      handleReset();
      break;
    case 'Escape':
      if (stage.selectedSeam) {
        e.preventDefault();
        stage.clearSelection();
      } else {
        openMenuDialog();
      }
      break;
  }
});

// ==================== GAMEPAD POLLING ====================

const gpPrevButtons = new Map();
let gpLastIndex = -1;
let gpStickCooldown = 0;
let gpStepHoldAcc = 0;
let gpSuppressSnipUntilRelease = false;
let gpSuppressConfirmUntilRelease = false;

function resetGamepadEdgeState() {
  gpPrevButtons.clear();
  gpStickCooldown = 0;
  gpStepHoldAcc = 0;
  gpSuppressSnipUntilRelease = false;
  gpSuppressConfirmUntilRelease = false;
}

function getActiveGamepad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  let sticky = null;
  let firstActive = null;
  let fallback = null;
  for (const p of pads) {
    if (!p || !p.connected) continue;
    if (!fallback) fallback = p;
    if (p.index === gpLastIndex) sticky = p;
    const pBtns = p.buttons || [];
    const pAxes = p.axes || [];
    let hasBtn = false;
    for (let i = 0; i < pBtns.length; i++) {
      if (pBtns[i]?.pressed) {
        hasBtn = true;
        break;
      }
    }
    let hasAxis = false;
    if (!hasBtn) {
      for (let i = 0; i < pAxes.length; i++) {
        if (Math.abs(pAxes[i] || 0) > 0.35) {
          hasAxis = true;
          break;
        }
      }
    }
    if (hasBtn || hasAxis) {
      if (p.index === gpLastIndex) return p;
      if (!firstActive) firstActive = p;
    }
  }
  return firstActive || sticky || fallback;
}

function pollGamepad(dt) {
  if (document.hidden) {
    if (gpLastIndex !== -1 || gpPrevButtons.size > 0 || gpStepHoldAcc > 0) {
      gpLastIndex = -1;
      resetGamepadEdgeState();
    }
    return;
  }
  const pad = getActiveGamepad();
  if (!pad) {
    if (gpLastIndex !== -1 || gpPrevButtons.size > 0) {
      gpLastIndex = -1;
      resetGamepadEdgeState();
    }
    return;
  }
  const buttons = pad.buttons || [];
  const axes = pad.axes || [];
  if (pad.index !== gpLastIndex) {
    gpLastIndex = pad.index;
    resetGamepadEdgeState();
    for (let i = 0; i < buttons.length; i++) gpPrevButtons.set(i, Boolean(buttons[i]?.pressed));
    return;
  }

  gpStickCooldown = Math.max(0, gpStickCooldown - dt);

  const isHeld = (idx) => Boolean(buttons[idx]?.pressed);
  const justPressed = (idx) => isHeld(idx) && !Boolean(gpPrevButtons.get(idx));

  const lx = axes[0] || 0;
  const ly = axes[1] || 0;
  const rx = axes[2] || 0;
  const ry = axes[3] || 0;
  const hx = axes[6] || 0;
  const hy = axes[7] || 0;

  let anyBtnPressed = false;
  for (let i = 0; i < buttons.length; i++) {
    if (buttons[i]?.pressed) {
      anyBtnPressed = true;
      break;
    }
  }

  if (
    anyBtnPressed ||
    Math.abs(lx) > 0.45 ||
    Math.abs(ly) > 0.45 ||
    Math.abs(rx) > 0.45 ||
    Math.abs(ry) > 0.45 ||
    Math.abs(hx) > 0.45 ||
    Math.abs(hy) > 0.45
  ) {
    setInputModality('gamepad');
    unlockAmbientBgm();
  }

  const stickLeft = gpStickCooldown <= 0 && (lx < -0.45 || hx < -0.5);
  const stickRight = gpStickCooldown <= 0 && (lx > 0.45 || hx > 0.5);
  const stickUp = gpStickCooldown <= 0 && (ly < -0.45 || hy < -0.5);
  const stickDown = gpStickCooldown <= 0 && (ly > 0.45 || hy > 0.5);

  const navLeft = justPressed(14) || stickLeft;
  const navRight = justPressed(15) || stickRight;
  const navUp = justPressed(12) || stickUp;
  const navDown = justPressed(13) || stickDown;
  if (navLeft || navRight || navUp || navDown) gpStickCooldown = 0.20;

  const commitPrev = () => {
    for (let i = 0; i < buttons.length; i++) gpPrevButtons.set(i, Boolean(buttons[i]?.pressed));
  };

  if (gpSuppressSnipUntilRelease && !isHeld(1)) gpSuppressSnipUntilRelease = false;
  if (gpSuppressConfirmUntilRelease && !isHeld(0)) gpSuppressConfirmUntilRelease = false;

  // 0. STUDIO DRAFTS DIALOG OPEN
  if (studio.isDraftsDialogOpen()) {
    const dlg = studio.draftsDialog;
    const btns = Array.from(dlg.querySelectorAll('button:not(.hidden):not(:disabled)'));
    let cur = document.activeElement;
    if (!cur || !dlg.contains(cur)) {
      cur = btns[0];
      if (cur) gpFocusEl(cur);
    } else if (btns.length > 0 && (navUp || navDown || navLeft || navRight)) {
      const idx = btns.indexOf(cur);
      const delta = navDown || navRight ? 1 : -1;
      gpFocusEl(btns[(idx + delta + btns.length) % btns.length]);
    }
    if (justPressed(0) && !gpSuppressConfirmUntilRelease && cur && btns.includes(cur)) {
      gpSuppressConfirmUntilRelease = true;
      cur.click();
    } else if (justPressed(1) || justPressed(9)) {
      if (isHeld(1)) gpSuppressSnipUntilRelease = true;
      studio.closeDraftsDialog();
    }
    commitPrev();
    return;
  }

  if (screenMode === 'studio') {
    if (justPressed(10)) studio.toggleFoldMode(); // L3 = Toggle Pre-Fold mode
    if (studio.foldMode) {
      if (navLeft) moveSeamCursor('x', -1);
      else if (navRight) moveSeamCursor('x', 1);
      else if (navUp) moveSeamCursor('y', -1);
      else if (navDown) moveSeamCursor('y', 1);
      if (justPressed(0) && !gpSuppressConfirmUntilRelease) {
        if (!keyboardCursorActive) moveSeamCursor(cursorAxis, 0);
        stage.selectOrCommitSeam(cursorAxis, cursorIndex);
      }
      if (justPressed(1) && !gpSuppressSnipUntilRelease) {
        if (stage.selectedSeam) stage.clearSelection();
        else if (studio.initialPleats.length > 0) {
          audio.playSnip();
          studio.removeInitialPleatByIndex(studio.initialPleats.length - 1);
        } else {
          gpSuppressSnipUntilRelease = true;
          studio.toggleFoldMode();
        }
      }
      if (justPressed(9)) openTitleScreen();
      commitPrev();
      return;
    }

    if (navLeft) stage.setEditCursor(stage.editCursor.x - 1, stage.editCursor.y);
    else if (navRight) stage.setEditCursor(stage.editCursor.x + 1, stage.editCursor.y);
    else if (navUp) stage.setEditCursor(stage.editCursor.x, stage.editCursor.y - 1);
    else if (navDown) stage.setEditCursor(stage.editCursor.x, stage.editCursor.y + 1);

    if (justPressed(4)) studio.cycleTool(-1);
    if (justPressed(5)) studio.cycleTool(1);
    if (justPressed(6)) studio.undo();
    if (justPressed(7)) studio.redo();
    if (justPressed(0) && !gpSuppressConfirmUntilRelease) {
      studio.paintAt(stage.editCursor.x, stage.editCursor.y, false);
    }
    if (justPressed(2)) studio.verifyAndRun('play');
    if (justPressed(3)) studio.verifyAndRun('share');
    if (justPressed(1) || justPressed(9)) {
      if (isHeld(1)) gpSuppressSnipUntilRelease = true;
      openTitleScreen();
    }
    commitPrev();
    return;
  }

  // 1. MENU DIALOG
  if (menuDialog.open) {
    const dialogBody = menuDialog.querySelector('.dialog-body');
    const dialogRy = axes[3] || 0;
    if (Math.abs(dialogRy) > 0.25 && dialogBody) dialogBody.scrollTop += dialogRy * 420 * dt;

    const tabNames = ['rules', 'settings', 'changelog'];
    const tabBtns = [tabRules, tabSettings, tabChangelog].filter(Boolean);
    const activeTabIdx = tabBtns.findIndex((b) => b.classList.contains('active'));
    const curTabIdx = activeTabIdx >= 0 ? activeTabIdx : 0;

    if (justPressed(4) || justPressed(5) || justPressed(8)) {
      const step = justPressed(4) ? -1 : 1;
      const nextIdx = (curTabIdx + step + tabBtns.length) % tabBtns.length;
      switchDialogTab(tabNames[nextIdx]);
      gpFocusEl(nextIdx === 1 ? setLang : tabBtns[nextIdx]);
      commitPrev();
      return;
    }

    const settingsOpen = !panelSettings.classList.contains('hidden');
    const changelogOpen = panelChangelog && !panelChangelog.classList.contains('hidden');
    const changelogLinks = changelogOpen ? Array.from(panelChangelog.querySelectorAll('a')) : [];
    const panelControls = settingsOpen
      ? [setLang, setBgm, setBgmVol, setSfx, setSfxVol, setReduced, btnResetProgress]
      : changelogLinks;
    const footerControls = [dialogHubLink, btnDialogLevels, btnDialogRestart, btnDialogClose].filter(
      (el) => el && !el.classList.contains('hidden')
    );
    const activeTabBtn = tabBtns[curTabIdx];
    const verticalTrack = [activeTabBtn, ...panelControls, ...footerControls];

    let cur = document.activeElement;
    if (!cur || !menuDialog.contains(cur)) {
      cur = settingsOpen ? setLang : btnDialogClose;
      gpFocusEl(cur);
    }

    const inTabs = tabBtns.includes(cur);
    const inFooter = footerControls.includes(cur);
    const inChangelogLinks = changelogLinks.includes(cur);

    if (cur && cur.tagName === 'INPUT' && cur.type === 'range' && (navLeft || navRight)) {
      const step = Number(cur.step) || 5;
      const nextVal = Math.max(0, Math.min(100, Number(cur.value) + (navRight ? step : -step)));
      cur.value = String(nextVal);
      cur.dispatchEvent(new Event('input', { bubbles: true }));
      gpFocusEl(cur);
    } else if (cur === setLang && (navLeft || navRight)) {
      const nextOpt = (setLang.selectedIndex + (navRight ? 1 : -1) + setLang.options.length) % setLang.options.length;
      setLang.selectedIndex = nextOpt;
      setLang.dispatchEvent(new Event('change', { bubbles: true }));
      gpFocusEl(setLang);
    } else if (cur && cur.tagName === 'INPUT' && cur.type === 'checkbox' && (navLeft || navRight)) {
      cur.checked = !cur.checked;
      cur.dispatchEvent(new Event('change', { bubbles: true }));
      gpFocusEl(cur);
    } else if (inTabs && (navLeft || navRight)) {
      const nextIdx = (tabBtns.indexOf(cur) + (navRight ? 1 : -1) + tabBtns.length) % tabBtns.length;
      switchDialogTab(tabNames[nextIdx]);
      gpFocusEl(tabBtns[nextIdx]);
    } else if (inChangelogLinks && (navLeft || navRight)) {
      const lIdx = changelogLinks.indexOf(cur);
      gpFocusEl(changelogLinks[(lIdx + (navRight ? 1 : -1) + changelogLinks.length) % changelogLinks.length]);
    } else if (inFooter && (navLeft || navRight)) {
      const fIdx = footerControls.indexOf(cur);
      gpFocusEl(footerControls[(fIdx + (navRight ? 1 : -1) + footerControls.length) % footerControls.length]);
    } else if (navUp || navDown) {
      if (!settingsOpen && !changelogOpen && cur === tabRules && navDown) {
        gpFocusEl(footerControls[footerControls.length - 1]);
      } else if (inFooter && navUp) {
        gpFocusEl(panelControls.length > 0 ? panelControls[panelControls.length - 1] : activeTabBtn);
      } else if (inFooter && navDown) {
        gpFocusEl(activeTabBtn);
      } else {
        const vIdx = verticalTrack.indexOf(cur);
        const nextV = vIdx === -1 ? 0 : (vIdx + (navDown ? 1 : -1) + verticalTrack.length) % verticalTrack.length;
        gpFocusEl(verticalTrack[nextV]);
      }
    }

    if (justPressed(0) && !gpSuppressConfirmUntilRelease) {
      const active = document.activeElement;
      if (active === setLang) {
        setLang.selectedIndex = (setLang.selectedIndex + 1) % setLang.options.length;
        setLang.dispatchEvent(new Event('change', { bubbles: true }));
        gpFocusEl(setLang);
      } else if (active && active.tagName === 'INPUT' && active.type === 'checkbox') {
        active.checked = !active.checked;
        active.dispatchEvent(new Event('change', { bubbles: true }));
        gpFocusEl(active);
      } else if (active === btnDialogLevels) {
        gpSuppressConfirmUntilRelease = true;
        menuDialog.close('levels');
      } else if (active === btnDialogRestart) {
        gpSuppressConfirmUntilRelease = true;
        menuDialog.close('restart');
      } else if (active === btnDialogClose) {
        gpSuppressConfirmUntilRelease = true;
        menuDialog.close('close');
      } else if (active && (active.tagName === 'BUTTON' || active.tagName === 'A')) {
        active.click();
      }
    } else if (justPressed(1) || justPressed(9)) {
      if (isHeld(1)) gpSuppressSnipUntilRelease = true;
      menuDialog.close('close');
    }
    commitPrev();
    return;
  }

  // 2. TITLE SCREEN
  if (screenMode === 'title') {
    const topControls = [hubBackLink, dailyPlayBtn, studioOpenBtn, langBtn, titleMenuBtn, primaryPlayBtn].filter(Boolean);
    const chTabs = Array.from(chapterTabsEl.querySelectorAll('.chapter-tab'));
    const unlockedTiles = Array.from(levelGridEl.querySelectorAll('.level-tile:not(:disabled)'));
    const cols = window.innerWidth <= 640 ? 2 : 3;

    const focusSelectedOrFirstTile = () => {
      const match = unlockedTiles.find((el) => Number(el.dataset.levelIdx) === selectedTitleLevelIdx);
      const target = match || unlockedTiles[0] || chTabs[activeChapterTab - 1] || primaryPlayBtn;
      if (target) {
        if (target.dataset?.levelIdx !== undefined) {
          selectedTitleLevelIdx = Number(target.dataset.levelIdx);
          unlockedTiles.forEach((el) => el.classList.toggle('selected', el === target));
        }
        gpFocusEl(target);
      }
    };

    if (justPressed(4) || justPressed(5)) {
      const delta = justPressed(4) ? -1 : 1;
      activeChapterTab = ((activeChapterTab - 1 + delta + CHAPTERS.length) % CHAPTERS.length) + 1;
      const firstInCh = LEVELS.findIndex((l, i) => l.chapter === activeChapterTab && isLevelUnlocked(i));
      if (firstInCh !== -1) selectedTitleLevelIdx = firstInCh;
      renderTitleCatalog();
      previewTitleChapterStage(activeChapterTab);
      const freshUnlocked = Array.from(levelGridEl.querySelectorAll('.level-tile:not(:disabled)'));
      const freshTabs = Array.from(chapterTabsEl.querySelectorAll('.chapter-tab'));
      gpFocusEl(freshUnlocked[0] || freshTabs[activeChapterTab - 1]);
      commitPrev();
      return;
    }

    const cur = document.activeElement;
    const inTop = topControls.includes(cur);
    const inTabs = chTabs.includes(cur);
    const inTiles = unlockedTiles.includes(cur);

    if (navLeft || navRight || navUp || navDown) {
      if (!inTop && !inTabs && !inTiles) {
        focusSelectedOrFirstTile();
      } else if (inTop) {
        const i = topControls.indexOf(cur);
        if (navLeft || navRight) {
          gpFocusEl(topControls[(i + (navRight ? 1 : -1) + topControls.length) % topControls.length]);
        } else if (navDown) {
          gpFocusEl(chTabs[activeChapterTab - 1] || unlockedTiles[0]);
        } else if (navUp) {
          gpFocusEl(unlockedTiles[unlockedTiles.length - 1] || chTabs[activeChapterTab - 1]);
        }
      } else if (inTabs) {
        const i = chTabs.indexOf(cur);
        if (navLeft || navRight) {
          const nextCh = (i + (navRight ? 1 : -1) + chTabs.length) % chTabs.length;
          activeChapterTab = nextCh + 1;
          const firstInCh = LEVELS.findIndex((l, idx) => l.chapter === activeChapterTab && isLevelUnlocked(idx));
          if (firstInCh !== -1) selectedTitleLevelIdx = firstInCh;
          renderTitleCatalog();
          previewTitleChapterStage(activeChapterTab);
          gpFocusEl(chapterTabsEl.querySelectorAll('.chapter-tab')[nextCh]);
        } else if (navDown) {
          if (unlockedTiles.length > 0) focusSelectedOrFirstTile();
          else gpFocusEl(primaryPlayBtn);
        } else if (navUp) {
          gpFocusEl(primaryPlayBtn);
        }
      } else if (inTiles) {
        const i = unlockedTiles.indexOf(cur);
        if (navLeft || navRight) {
          const next = (i + (navRight ? 1 : -1) + unlockedTiles.length) % unlockedTiles.length;
          const target = unlockedTiles[next];
          selectedTitleLevelIdx = Number(target.dataset.levelIdx);
          unlockedTiles.forEach((el) => el.classList.toggle('selected', el === target));
          gpFocusEl(target);
        } else if (navUp) {
          if (i - cols >= 0) {
            const target = unlockedTiles[i - cols];
            selectedTitleLevelIdx = Number(target.dataset.levelIdx);
            unlockedTiles.forEach((el) => el.classList.toggle('selected', el === target));
            gpFocusEl(target);
          } else {
            gpFocusEl(chTabs[activeChapterTab - 1]);
          }
        } else if (navDown) {
          if (i + cols < unlockedTiles.length) {
            const target = unlockedTiles[i + cols];
            selectedTitleLevelIdx = Number(target.dataset.levelIdx);
            unlockedTiles.forEach((el) => el.classList.toggle('selected', el === target));
            gpFocusEl(target);
          } else {
            gpFocusEl(primaryPlayBtn);
          }
        }
      }
    }

    if (justPressed(0) && !gpSuppressConfirmUntilRelease) {
      const active = document.activeElement;
      if (inTiles || unlockedTiles.includes(active)) {
        gpSuppressConfirmUntilRelease = true;
        active.click();
      } else if (active === titleMenuBtn) {
        gpSuppressConfirmUntilRelease = true;
        openMenuDialog();
        gpFocusEl(tabRules);
      } else if (active === studioOpenBtn) {
        gpSuppressConfirmUntilRelease = true;
        openStudioMode();
      } else if (inTop || inTabs) {
        active.click();
      } else {
        gpSuppressConfirmUntilRelease = true;
        startLevel(getNextRecommendedLevelIndex());
      }
    } else if (justPressed(3)) {
      langBtn.click();
    } else if (justPressed(9)) {
      openMenuDialog();
      gpFocusEl(tabRules);
    }
    commitPrev();
    return;
  }

  // 3. RESULT OVERLAY
  if (screenMode === 'result') {
    const shareCardVisible = resShareCard && !resShareCard.classList.contains('hidden');
    const resBtns = [
      ...(shareCardVisible ? [resCopyImgBtn, resCopyTextBtn, resDownloadImgBtn] : []),
      resUndoBtn,
      resNextBtn,
      resShareDailyBtn,
      resShareCustomBtn,
      resEditBtn,
      resWatchBtn,
      resReplayBtn,
      resLevelsBtn,
    ].filter((b) => b && !b.classList.contains('hidden'));
    const cur = document.activeElement;
    if (!resBtns.includes(cur) && resBtns.length > 0 && (navLeft || navRight || navUp || navDown)) {
      gpFocusEl(resBtns[0]);
    } else if (resBtns.length > 0 && (navLeft || navRight || navUp || navDown)) {
      const idx = resBtns.indexOf(cur);
      const delta = navRight || navDown ? 1 : -1;
      gpFocusEl(resBtns[(idx + delta + resBtns.length) % resBtns.length]);
    }

    if (justPressed(0) && !gpSuppressConfirmUntilRelease) {
      const active = document.activeElement;
      gpSuppressConfirmUntilRelease = true;
      if (resBtns.includes(active)) active.click();
      else if (gameState?.status === 'won' && !customLevelDef && !dailyLevelDef && currentLevelIdx < LEVELS.length - 1)
        startLevel(currentLevelIdx + 1);
      else if (gameState?.status === 'lost') handleUndo();
      else openTitleScreen();
    } else if (justPressed(3) && gameState?.status === 'lost') {
      handleUndo();
    } else if (justPressed(1)) {
      openTitleScreen();
    } else if (justPressed(9)) {
      openMenuDialog();
      gpFocusEl(btnDialogLevels);
    }
    commitPrev();
    return;
  }

  // 4. PLAYING MODE
  if (navLeft) moveSeamCursor('x', -1);
  else if (navRight) moveSeamCursor('x', 1);
  else if (navUp) moveSeamCursor('y', -1);
  else if (navDown) moveSeamCursor('y', 1);

  if (justPressed(0) && !gpSuppressConfirmUntilRelease && !isReplaying) {
    if (!keyboardCursorActive) moveSeamCursor(cursorAxis, 0);
    stage.selectOrCommitSeam(cursorAxis, cursorIndex);
  }
  if (justPressed(1) && !gpSuppressSnipUntilRelease) {
    if (stage.selectedSeam) stage.clearSelection();
    else handleSnip();
  }
  if (justPressed(6)) cycleTargetedPleat();

  // X (2) or RT (7): tap to step, hold to auto-step safely!
  if (justPressed(2) || justPressed(7)) {
    gpStepHoldAcc = 0;
    handleStep({ isAutoHold: false });
  } else if (isHeld(2) || isHeld(7)) {
    gpStepHoldAcc += dt;
    if (gpStepHoldAcc >= 0.36) {
      gpStepHoldAcc -= 0.28;
      handleStep({ isAutoHold: true });
    }
  } else {
    gpStepHoldAcc = 0;
  }

  if (justPressed(3)) handleUndo(); // Y = Undo
  if (justPressed(4) && !customLevelDef && !dailyLevelDef && currentLevelIdx > 0) {
    startLevel(currentLevelIdx - 1); // LB = Previous Level
  }
  if (
    justPressed(5) &&
    !customLevelDef &&
    !dailyLevelDef &&
    currentLevelIdx < LEVELS.length - 1 &&
    isLevelUnlocked(currentLevelIdx + 1)
  ) {
    startLevel(currentLevelIdx + 1); // RB = Next Level
  }
  if (justPressed(10)) togglePeek(); // L3 = Toggle Peek
  if (justPressed(11)) handleHint(); // R3 = Smart Hint
  if (justPressed(8)) handleReset();
  if (justPressed(9)) {
    openMenuDialog();
    gpFocusEl(btnDialogClose);
  }

  commitPrev();
}

// ==================== URL HASH / QUERY ROUTING BOOTSTRAP ====================

function checkUrlHash() {
  const hash = window.location.hash || '';
  if (hash.startsWith('#custom=')) {
    const code = hash.slice('#custom='.length).trim();
    const decoded = decodeCustomLevel(code);
    if (decoded) {
      decoded.fromShareLink = true;
      if (decoded.unverified && decoded.proofVerified === false) {
        decoded.proofInvalid = true;
      }
      startCustomLevel(decoded);
      return true;
    }
  }
  if (hash.startsWith('#level=')) {
    const rawId = hash.slice('#level='.length).trim();
    let id = rawId;
    try {
      id = decodeURIComponent(rawId);
    } catch {
      id = rawId;
    }
    const idx = LEVELS.findIndex((l) => l.id === id);
    if (idx !== -1 && isLevelUnlocked(idx)) {
      startLevel(idx);
      return true;
    }
    syncUrlHash('');
    return false;
  }
  if (hash === '#daily') {
    startDailyLevel();
    return true;
  }
  // Also support ?level=1-1 or ?daily query parameters cleanly
  const params = new URLSearchParams(window.location.search);
  const qLevel = params.get('level');
  if (qLevel) {
    const idx = LEVELS.findIndex((l) => l.id === qLevel.trim());
    if (idx !== -1 && isLevelUnlocked(idx)) {
      startLevel(idx);
      return true;
    }
    syncUrlHash('');
    return false;
  }
  if (params.has('daily')) {
    startDailyLevel();
    return true;
  }
  return false;
}

window.addEventListener('hashchange', () => {
  if (!checkUrlHash() && !window.location.hash && (screenMode === 'playing' || screenMode === 'result')) {
    openTitleScreen();
  }
});

// ==================== MAIN LOOP ====================

window.addEventListener('resize', () => stage.resize());
window.addEventListener('blur', () => stopStepHold());
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stopStepHold();
  audio.handleVisibilityChange(document.hidden);
});

const syncPreferredLang = () => {
  const next = resolvePreferredLang();
  if (next && next !== settings.lang) {
    settings.lang = next;
    applyLocalization();
  }
};
window.addEventListener('storage', (e) => {
  if (
    e.key === null ||
    e.key === SETTINGS_KEY ||
    e.key === HUB_LANG_KEY ||
    e.key === SITE_LANG_KEY
  ) {
    syncPreferredLang();
  }
});
window.addEventListener('pageshow', (e) => {
  if (e.persisted) syncPreferredLang();
});

applyLocalization();
checkUrlHash();

let lastFrameTs = performance.now();
function frame(ts) {
  const dt = Math.min((ts - lastFrameTs) / 1000, 0.05);
  lastFrameTs = ts;
  pollGamepad(dt);
  stage.render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
