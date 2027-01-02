/**
 * Railburst (無盡破關列車 / 無尽突破トレイン) — Complete Flagship Controller
 * - 12 Synergy Cars, Lv.1->Lv.2->Lv.3 Click/Drag Merge & Quick Merge, Smart Auto-Align
 * - Anti-Softlock 24-car cap with Station Supply fallback, inline Draft Merge & Detach-for-Gold
 * - 3D Studio Portraits across Car Codex, Locomotive Codex, Draft Tickets, Depot & Dispatch Yard
 * - Synced Auto-Depart toggle across Draft Overlay, Pit-Stop Bar & Settings Menu
 */

import {
  ACHIEVEMENTS,
  ACHIEVEMENT_CATEGORIES,
  BIOMES,
  CAR_TYPES,
  DEPOT_UPGRADES,
  ENEMY_TYPES,
  GATE_ARCHETYPES,
  LOCOMOTIVES,
  MAX_CARS,
  SYN_TIER,
  TIER_MULT,
  TRACK_FORKS,
  formatNum,
  getBiomeForStation,
  getCarDef,
  getCarMasteryCost,
  getDepotUpgradeCost,
  getEffectiveLocoStats,
  getEnemyTypeForStation,
  getGateArchetype,
  getGateGold,
  getGateHp,
  getLocoDef,
  getLocoOverclockCost,
  getRerollConfig,
} from './data.js';
import {
  HUB_LANG_KEY,
  LANG_ORDER,
  SETTINGS_KEY,
  SITE_LANG_KEY,
  STRINGS,
  isValidLang,
  resolvePreferredLang,
} from './i18n.js';
import {
  clearSave,
  evaluateAchievements,
  loadSave,
  loadSettings,
  persistSave,
  persistSettings,
} from './state.js';
import { RailAudio } from './audio.js';
import { RailStage } from './stage3d.js';

const AUDIO_ON = '<svg class="ui-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>';
const AUDIO_OFF = '<svg class="ui-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>';
const SPEEDS = [1, 2, 3];

const initLangState = resolvePreferredLang();
let lang = initLangState.lang;
let hasExplicitLang = initLangState.hasExplicitLang;
let save = loadSave();
let depotTab = 'upgrades';
let cabinetTab = 'dex';
let menuTab = 'guide';
let draftPeeking = false;
let draftEditingYard = false;
let selectedCarIdx = -1;

const dict = () => STRINGS[lang] || STRINGS['zh-Hant'];

// DOM
const canvas = document.getElementById('rail-canvas');
const fxLayer = document.getElementById('fx-layer');
const carTooltip = document.getElementById('car-tooltip');
const gaugeConsole = document.getElementById('gauge-console');
const summaryOverlay = document.getElementById('summary-overlay');
const summaryTitle = document.getElementById('summary-title');
const summaryCause = document.getElementById('summary-cause');
const summaryStats = document.getElementById('summary-stats');
const btnSummaryDepot = document.getElementById('btn-summary-depot');
const btnSummaryRetry = document.getElementById('btn-summary-retry');
const badgeDtabUpgrades = document.getElementById('badge-dtab-upgrades');
const badgeDtabCars = document.getElementById('badge-dtab-cars');
const badgeDtabLocos = document.getElementById('badge-dtab-locos');
const yardTrackScroll = document.getElementById('yard-track-scroll');
const goldVal = document.getElementById('gold-val');
const bestStationPill = document.getElementById('best-station-pill');
const biomeName = document.getElementById('biome-name');
const biomeDots = document.getElementById('biome-dots');
const stationBadge = document.getElementById('station-badge');
const gateArchBadge = document.getElementById('gate-arch-badge');
const steamTxt = document.getElementById('steam-txt');
const steamFill = document.getElementById('steam-fill');
const gateLabel = document.getElementById('gate-label');
const gateTxt = document.getElementById('gate-txt');
const gateFill = document.getElementById('gate-fill');
const feverPips = document.getElementById('fever-pips');
const feverStatus = document.getElementById('fever-status');
const toastBox = document.getElementById('toast-box');
const forkOverlay = document.getElementById('fork-overlay');
const forkCards = document.getElementById('fork-cards');
const setBonusStrip = document.getElementById('set-bonus-strip');
const draftOverlay = document.getElementById('draft-overlay');
const draftSub = document.getElementById('draft-sub');
const draftCards = document.getElementById('draft-cards');
const draftFooter = document.getElementById('draft-footer');
const btnDraftPeek = document.getElementById('btn-draft-peek');
const btnReroll = document.getElementById('btn-reroll');
const btnDraftMerge = document.getElementById('btn-draft-merge');
const btnDraftSupply = document.getElementById('btn-draft-supply');
const SUPPLY_DRAFT_ID = '__supply__';
const depotOverlay = document.getElementById('depot-overlay');
const depotTitle = document.getElementById('depot-title');
const depotSub = document.getElementById('depot-sub');
const depotBody = document.getElementById('depot-body');
const consistStrip = document.getElementById('consist-strip');
const yardDock = document.getElementById('yard-dock');
const trackBar = document.getElementById('track-bar');
const pipStrip = document.getElementById('pip-strip');
const yardBoard = document.getElementById('yard-board');
const yardLocoBadge = document.getElementById('yard-loco-badge');
const yardCountLabel = document.getElementById('yard-count-label');
const pitstopLocoSub = document.getElementById('pitstop-loco-sub');
const wrapAutoSortMenu = document.getElementById('wrap-autosort-menu');
const chkAutoSortMenu = document.getElementById('chk-autosort-menu');
const chkAutoMergeMenu = document.getElementById('chk-automerge-menu');
const btnTrackMerge = document.getElementById('btn-track-merge');
const btnOpenYard = document.getElementById('btn-open-yard');
const btnSmartSort = document.getElementById('btn-smart-sort');
const btnQuickMerge = document.getElementById('btn-quick-merge');
const btnMenuEndRun = document.getElementById('btn-menu-end-run');
const yardSelBar = document.getElementById('yard-sel-bar');
const yardSelText = document.getElementById('yard-sel-text');
const btnSelLeft = document.getElementById('btn-sel-left');
const btnSelRight = document.getElementById('btn-sel-right');
const btnSelMerge = document.getElementById('btn-sel-merge');
const btnSelDetach = document.getElementById('btn-sel-detach');
const btnSelCancel = document.getElementById('btn-sel-cancel');
const muteIcon = document.getElementById('mute-icon');
const linkBackHub = document.getElementById('link-back-hub');
const btnBackHome = document.getElementById('btn-back-home');
const btnPause = document.getElementById('btn-pause');
const lblPause = document.getElementById('lbl-pause');
const btnSpeed = document.getElementById('btn-speed');
const pitstopTitle = document.getElementById('pitstop-title');
const btnResumeGo = document.getElementById('btn-resume-go');
const chkAutoGoMenu = document.getElementById('chk-autogo-menu');
const cabinetDialog = document.getElementById('cabinet-dialog');
const cabinetBody = document.getElementById('cabinet-body');
const menuDialog = document.getElementById('menu-dialog');
const menuDialogBody = document.getElementById('menu-dialog-body');
const setLangSelect = document.getElementById('set-lang');
const chkBgm = document.getElementById('chk-bgm');
const rngBgmVol = document.getElementById('rng-bgm-vol');
const valBgmVol = document.getElementById('val-bgm-vol');
const chkSfx = document.getElementById('chk-sfx');
const rngSfxVol = document.getElementById('rng-sfx-vol');
const valSfxVol = document.getElementById('val-sfx-vol');
const chkChug = document.getElementById('chk-chug');
const chkReducedMotion = document.getElementById('chk-reduced-motion');
const changelogEntry = document.getElementById('changelog-entry');
const resetConfirmBox = document.getElementById('reset-confirm-box');

const audio = new RailAudio();
const stage = new RailStage(canvas);

function applyReducedMotion(flag) {
  const on = !!flag;
  document.documentElement.classList.toggle('reduced-motion', on);
  stage.setReducedMotion(on);
}

function applyAudioSettings() {
  audio.setMuted(save.settings.muted);
  audio.setBgm(save.settings.bgm);
  audio.setBgmVolume(save.settings.bgmVolume);
  audio.setSfx(save.settings.sfx);
  audio.setSfxVolume(save.settings.sfxVolume);
  audio.setChug(save.settings.chug);
}

function saveCurrentSettings({ persistLang = hasExplicitLang } = {}) {
  persistSettings(save.settings, { persistLang, lang });
}

applyAudioSettings();
applyReducedMotion(save.settings.reducedMotion);
stage.setLocomotive(save.activeLoco);

// Render crisp 3D studio portraits for all 12 Cars & 3 Locomotives (zero extra WebGL contexts!)
const thumbs = stage.generateThumbnails(
  CAR_TYPES.map((c) => c.id),
  LOCOMOTIVES.map((l) => l.id)
);

// Active Run State
const run = {
  phase: 'depot', // 'depot' | 'rolling' | 'paused' | 'fork' | 'draft' | 'pitstop' | 'coasting'
  station: 1,
  steam: 70,
  maxSteam: 70,
  bonusMaxSteam: 0,
  gateHp: 35,
  gateMaxHp: 35,
  gateArch: GATE_ARCHETYPES.standard,
  gateFrosted: false,
  feverCharge: 0,   // 0..3 pips
  feverActive: false,
  runDmgMult: 1.0,
  runRateMult: 1.0,
  vaultBuffLeft: 0, // stations left with +40% gold from Express Vault fork
  cars: [],         // [{ id, tier }]
  carTimers: [],
  runGold: 0,
  runMerges: 0,
  runFevers: 0,
  runMaxTier: 1,
  rerollsLeft: 0,
  coastTimer: 0,
  recoilActive: false,
  recoilSpeed: 0,
  stationTookDamage: false,
  lastAddedCarId: '',
  lastWasSupply: false,
  hasEndedRun: false,
  draftChoices: [],
  forkChoices: [],
};

/** Spawn a lightweight floating 3D-projected damage / CRIT / Gold / Steam popup */
let hudDirty = false;
let pendingDmgPop = 0;
let pendingDmgCrit = false;
let lastDmgPopAt = 0;

function flushPendingDmgPopup(force = false) {
  if (pendingDmgPop <= 0) return;
  const now = performance.now();
  if (!force && now - lastDmgPopAt < 75) return;
  const amt = pendingDmgPop;
  const crit = pendingDmgCrit;
  pendingDmgPop = 0;
  pendingDmgCrit = false;
  lastDmgPopAt = now;
  spawnFloatPopup(crit ? `★ ${formatNum(amt)}!` : `-${formatNum(amt)}`, crit ? 'crit' : 'dmg');
}

function spawnFloatPopup(text, kind = 'dmg', anchor = 'gate') {
  if (!fxLayer || document.hidden || fxLayer.childElementCount > 14) return;
  const pos = anchor === 'loco' ? stage.getLocoScreenPos() : stage.getGateScreenPos();
  if (pos.x < 16 || pos.x > window.innerWidth - 16 || pos.y < 16 || pos.y > window.innerHeight - 16) return;
  const el = document.createElement('span');
  el.className = `fx-pop fx-pop--${kind}`;
  el.textContent = text;
  const jx = (Math.random() - 0.5) * 44;
  const jy = (Math.random() - 0.5) * 18;
  el.style.left = `${Math.round(pos.x + jx)}px`;
  el.style.top = `${Math.round(pos.y + jy)}px`;
  fxLayer.appendChild(el);
  window.setTimeout(() => el.remove(), 820);
}

let hoveredCarIdx = -1;
function hideCarTooltip() {
  hoveredCarIdx = -1;
  carTooltip.classList.add('hidden');
}

function updateCarTooltip(idx) {
  if (
    idx < 0 ||
    idx >= run.cars.length ||
    run.phase === 'depot' ||
    run.phase === 'summary' ||
    run.phase === 'fork' ||
    cabinetDialog.open ||
    menuDialog.open
  ) {
    hideCarTooltip();
    return;
  }
  const d = dict();
  const car = run.cars[idx];
  const metas = computeSynergyMeta();
  const meta = metas[idx];
  const def = getCarDef(car.id);
  const parts = [];
  if (meta.mirrorSourceId) parts.push(`◈ ${d.synMirrorOf(d.cars[meta.mirrorSourceId]?.name || meta.mirrorSourceId)}`);
  if (meta.railgunBonusPct > 0) parts.push(`⚡ ${d.synRailBonus(meta.railgunBonusPct)}`);
  if (meta.boosted) parts.push(`▲ ${d.synDouble(meta.totalShots)}`);
  if (meta.prismBonusPct > 0 && meta.isCombat) parts.push(`✦ ${d.synPrism(meta.prismBonusPct)}`);
  if (meta.hastePct > 0 && meta.isCombat) parts.push(`» ${d.synHaste(meta.hastePct)}`);
  if (parts.length === 0) parts.push(d.cars[car.id].stat || d.cars[car.id].short);

  const pos = stage.getCarScreenPos(idx);
  const clampedX = Math.max(96, Math.min(window.innerWidth - 96, Math.round(pos.x)));
  const clampedY = Math.max(66, Math.min(window.innerHeight - 86, Math.round(pos.y)));
  carTooltip.innerHTML = `<strong>#${idx + 1} ${d.cars[car.id].name} Lv.${car.tier}</strong><span>${parts.join(' · ')}</span>`;
  carTooltip.style.left = `${clampedX}px`;
  carTooltip.style.top = `${clampedY}px`;
  carTooltip.classList.remove('hidden');
  hoveredCarIdx = idx;
}

let toastQueueTimer = null;
function clearToast() {
  window.clearTimeout(toastQueueTimer);
  toastQueueTimer = null;
  toastBox.textContent = '';
  toastBox.classList.add('hidden');
}
function showToast(msg) {
  syncStageSafeBand();
  toastBox.textContent = msg;
  toastBox.classList.remove('hidden');
  window.clearTimeout(toastQueueTimer);
  toastQueueTimer = window.setTimeout(() => toastBox.classList.add('hidden'), 2600);
}

function syncAutoGoCheckboxes() {
  chkAutoGoMenu.checked = !!save.settings.autoGo;
  chkAutoMergeMenu.checked = !!save.settings.autoMerge;

  const hasSort = (save.upgrades.smartSort || 0) >= 1;
  chkAutoSortMenu.checked = hasSort && !!save.settings.autoSort;
  wrapAutoSortMenu.classList.toggle('hidden', !hasSort);
}

function syncSettingsControls() {
  syncAutoGoCheckboxes();
  if (setLangSelect) setLangSelect.value = lang;
  chkBgm.checked = !!save.settings.bgm;
  const bgmPct = Math.round((save.settings.bgmVolume ?? 0.75) * 100);
  if (rngBgmVol) rngBgmVol.value = String(bgmPct);
  if (valBgmVol) valBgmVol.textContent = `${bgmPct}%`;
  if (chkSfx) chkSfx.checked = save.settings.sfx !== false;
  const sfxPct = Math.round((save.settings.sfxVolume ?? 0.85) * 100);
  if (rngSfxVol) rngSfxVol.value = String(sfxPct);
  if (valSfxVol) valSfxVol.textContent = `${sfxPct}%`;
  chkChug.checked = !!save.settings.chug;
  if (chkReducedMotion) chkReducedMotion.checked = !!save.settings.reducedMotion;
}

function setAutoGo(val) {
  save.settings.autoGo = !!val;
  saveCurrentSettings();
  syncAutoGoCheckboxes();
}

function setAutoMerge(val) {
  save.settings.autoMerge = !!val;
  saveCurrentSettings();
  syncAutoGoCheckboxes();
  if (save.settings.autoMerge && run.phase !== 'depot' && run.phase !== 'summary' && countAllMergePairs() > 0) {
    performQuickMergeAll();
  }
}

function setAutoSort(val) {
  save.settings.autoSort = !!val;
  saveCurrentSettings();
  syncAutoGoCheckboxes();
  if (save.settings.autoSort && (save.upgrades.smartSort || 0) >= 1 && run.phase !== 'depot' && run.phase !== 'summary' && run.cars.length >= 2) {
    smartSortTrain();
  }
}

function runAutoAutomation() {
  if (save.settings.autoMerge && countAllMergePairs() > 0) {
    performQuickMergeAll();
  }
  if ((save.upgrades.smartSort || 0) >= 1 && save.settings.autoSort && run.cars.length >= 2) {
    smartSortTrain(true);
  }
}

function getActiveLocoStats() {
  const base = getLocoDef(save.activeLoco);
  return getEffectiveLocoStats(base, save.locoOverclock?.[base.id] || 0);
}

function getTotalFleetOverclock() {
  let total = 0;
  for (const l of LOCOMOTIVES) {
    total += save.locoOverclock?.[l.id] || 0;
  }
  return total;
}

function getPermanentDmgMult() {
  const achMult = 1 + (save.achievements?.length || 0) * 0.02;
  return (1 + (save.upgrades.engine || 0) * 0.16) * (1 + getTotalFleetOverclock() * 0.06) * achMult;
}

function getCritDamageMult(sets = null) {
  const s = sets || computeSetBonuses();
  return 2.2 + (s.salvoLv === 2 ? 0.35 : s.salvoLv === 1 ? 0.15 : 0) + (save.upgrades.critCore || 0) * 0.15;
}

function getCarMasteryInfo(carId) {
  const lv = save.carMastery?.[carId] || 0;
  const def = getCarDef(carId);
  if (def.role === 'shooter' || def.role === 'melee') {
    return { lv, kind: 'dmg', pct: lv * 18, mult: 1 + lv * 0.18 };
  }
  if (carId === 'roulette') {
    return { lv, kind: 'luck', pct: lv * 18, mult: 1 + lv * 0.18 };
  }
  if (carId === 'booster') {
    return { lv, kind: 'syn', pct: lv * 18, mult: 1 + lv * 0.18 };
  }
  if (def.role === 'synergy') {
    return { lv, kind: 'syn', pct: lv * 15, mult: 1 + lv * 0.15 };
  }
  if (def.role === 'sustain') {
    return { lv, kind: 'sustain', pct: lv * 15, mult: 1 + lv * 0.15 };
  }
  return { lv, kind: 'econ', pct: lv * 18, mult: 1 + lv * 0.18 };
}

function getActiveCarPool() {
  const disabled = new Set(save.disabledCars || []);
  const enabled = save.unlockedCars.filter((id) => !disabled.has(id));
  return enabled.length >= 3 ? enabled : [...save.unlockedCars];
}

function getSupplyBonus() {
  const loco = getActiveLocoStats();
  const gold = Math.round(getGateGold(run.station, save.upgrades.goldMult, loco.goldMult) * 0.72);
  const steam = 35;
  return { gold, steam };
}

function getDetachRefund(car) {
  const mult = 1 + (save.upgrades.goldMult || 0) * 0.25;
  const base = car.tier >= 3 ? 180 : car.tier === 2 ? 75 : 30;
  return Math.round(base * mult);
}

function checkAchievements(silent = false) {
  const newly = evaluateAchievements(save);
  if (newly.length > 0) {
    persistSave(save);
    if (!silent) {
      const d = dict();
      const first = newly[0];
      const totalReward = newly.reduce((acc, a) => acc + a.reward, 0);
      const label = newly.length > 1 ? `${d.achievements[first.id]} (+${newly.length - 1})` : d.achievements[first.id];
      showToast(d.toastAchFmt(label, formatNum(totalReward)));
      audio.playMerge(3);
    }
    updateHud();
  }
}

function recordCarDex(carId, tier) {
  const prev = save.carDex[carId] || 0;
  if (tier > prev) save.carDex[carId] = tier;
  if (tier > save.stats.maxTier) save.stats.maxTier = tier;
  if (tier > run.runMaxTier) run.runMaxTier = tier;
  if (run.cars.length > save.stats.longestTrain) save.stats.longestTrain = run.cars.length;
}

function getEngineSmash() {
  const loco = getActiveLocoStats();
  const base = (26 + (save.upgrades.engine || 0) * 14) * loco.ramMult;
  const metas = computeSynergyMeta();
  const ramMastery = getCarMasteryInfo('ram').mult;
  let ramBonus = 0;
  for (let i = 0; i < run.cars.length; i++) {
    const c = run.cars[i];
    if (c.id === 'ram') {
      const prismMult = 1 + (metas[i]?.prismBonusPct || 0) / 100;
      ramBonus += Math.round(44 * TIER_MULT[c.tier] * prismMult * ramMastery);
    }
  }
  const feverMult = run.feverActive ? 1.35 : 1.0;
  return Math.round((base + ramBonus) * run.runDmgMult * feverMult * getPermanentDmgMult());
}

function getRamArmorMult() {
  let mult = 1 - (save.upgrades.armorPlating || 0) * 0.08;
  const tierFactor = [1.0, 0.86, 0.76, 0.64];
  for (const c of run.cars) {
    if (c.id === 'ram') mult *= tierFactor[c.tier] || 0.86;
  }
  return Math.max(0.25, mult);
}

function getEspressoHasteMult() {
  const bonus = [0, 0.12, 0.24, 0.42];
  const m = getCarMasteryInfo('espresso').mult;
  let total = 0;
  for (const c of run.cars) {
    if (c.id === 'espresso') total += (bonus[c.tier] || 0.12) * m;
  }
  return 1 + Math.min(2.6, total);
}

function getEconGateGoldMult() {
  const magBonus = [0, 0.18, 0.38, 0.72];
  const mintBonus = [0, 0.24, 0.50, 0.92];
  const magM = getCarMasteryInfo('magnet').mult;
  const mintM = getCarMasteryInfo('mint').mult;
  let bonus = 0;
  for (const c of run.cars) {
    if (c.id === 'magnet') bonus += (magBonus[c.tier] || 0.18) * magM;
    else if (c.id === 'mint') bonus += (mintBonus[c.tier] || 0.24) * mintM;
  }
  return 1 + bonus;
}

function getMaxSteam() {
  const loco = getActiveLocoStats();
  return Math.round((70 + (save.upgrades.boiler || 0) * 24) * loco.steamMult) + (run.bonusMaxSteam || 0);
}

function getCritChance() {
  const loco = getActiveLocoStats();
  return Math.min(0.75, (loco.critBonus || 0) + (save.upgrades.critCore || 0) * 0.06);
}

function computeSetBonuses(carsList = run.cars) {
  let shooters = 0;
  let synergies = 0;
  let econSustain = 0;
  for (const c of carsList) {
    const role = getCarDef(c.id).role;
    if (role === 'shooter') shooters++;
    else if (role === 'synergy') synergies++;
    else if (role === 'econ' || role === 'sustain') econSustain++;
  }
  return {
    salvoLv: shooters >= 4 ? 2 : shooters >= 2 ? 1 : 0, // +15% / +35% crit multiplier
    conduitActive: synergies >= 2,                      // +20% synergy power
    caravanActive: econSustain >= 2,                    // +25% gold & +10% steam heal/st
  };
}

function computeSynergyMeta(carsList = run.cars, setsOverride = null) {
  const sets = setsOverride || computeSetBonuses(carsList);
  const synAmp = 1 + (save.upgrades.synergyAmp || 0) * 0.15 + (sets.conduitActive ? 0.2 : 0);
  const prismM = getCarMasteryInfo('prism').mult;
  const odM = getCarMasteryInfo('overdrive').mult;
  const odCritBase = [0, 8, 15, 24];

  // Pass 1: resolve Echo Mirror targets (recursively skips chained mirrors to find nearest attacker ahead)
  const mirrorTargets = new Array(carsList.length).fill(null);
  const isShooterArr = new Array(carsList.length).fill(false);
  const isCombatArr = new Array(carsList.length).fill(false);
  for (let idx = 0; idx < carsList.length; idx++) {
    const car = carsList[idx];
    const def = getCarDef(car.id);
    if (car.id === 'mirror') {
      let srcId = null;
      for (let j = idx - 1; j >= 0; j--) {
        if (carsList[j].id === 'mirror') continue;
        const jDef = getCarDef(carsList[j].id);
        if (jDef.role === 'shooter' || jDef.role === 'melee') srcId = carsList[j].id;
        break;
      }
      mirrorTargets[idx] = srcId;
      isShooterArr[idx] = !!srcId && getCarDef(srcId).role === 'shooter';
      isCombatArr[idx] = !!srcId;
    } else {
      isShooterArr[idx] = def.role === 'shooter';
      isCombatArr[idx] = def.role === 'shooter' || def.role === 'melee' || car.id === 'roulette';
    }
  }

  return carsList.map((car, idx) => {
    const mirrorSourceId = mirrorTargets[idx];
    const isShooter = isShooterArr[idx];
    const isCombat = isCombatArr[idx];
    const railgunBonusPct = car.id === 'railgun' || mirrorSourceId === 'railgun' ? idx * 16 : 0;

    let prismBonusPct = 0;
    let prismCount = 0;
    if (isCombat) {
      for (let i = 0; i < idx; i++) {
        if (carsList[i].id === 'prism') {
          prismCount++;
          prismBonusPct += Math.round(22 * SYN_TIER[carsList[i].tier] * synAmp * prismM);
        }
      }
    }

    let extraShots = 0;
    let boosterDmgPct = 0;
    if (isShooter && carsList[idx + 1]?.id === 'booster') {
      extraShots = carsList[idx + 1].tier;
      boosterDmgPct = Math.round(
        (save.upgrades.synergyAmp || 0) * 12 + (sets.conduitActive ? 15 : 0) + getCarMasteryInfo('booster').pct
      );
    }

    let hastePct = 0;
    let critBonusPct = 0;
    let overdriveCount = 0;
    for (const adj of [idx - 1, idx + 1]) {
      if (carsList[adj]?.id === 'overdrive') {
        overdriveCount++;
        const t = carsList[adj].tier;
        hastePct += Math.round(45 * SYN_TIER[t] * synAmp * odM);
        critBonusPct += Math.round(odCritBase[t] * synAmp * odM);
      }
    }

    const boosterActive = car.id === 'booster' && idx > 0 && isShooterArr[idx - 1];
    const mirrorActive = car.id === 'mirror' && !!mirrorSourceId;
    const adjHasShooter =
      (idx > 0 && isCombatArr[idx - 1]) ||
      (idx < carsList.length - 1 && isCombatArr[idx + 1]);

    return {
      isShooter,
      isCombat,
      mirrorSourceId,
      mirrorActive,
      railgunBonusPct,
      prismCount,
      prismBonusPct,
      boosted: extraShots > 0,
      boosterDmgPct,
      totalShots: 1 + extraShots,
      hastePct,
      critBonusPct,
      overdriveCount,
      boosterActive,
      adjHasShooter,
    };
  });
}

function syncTrainVisuals() {
  stage.syncCars(run.cars, computeSynergyMeta());
}

function findMergePair() {
  for (let i = 0; i < run.cars.length; i++) {
    const a = run.cars[i];
    if (a.tier >= 3) continue;
    for (let j = i + 1; j < run.cars.length; j++) {
      const b = run.cars[j];
      if (b.id === a.id && b.tier === a.tier) return [i, j];
    }
  }
  return null;
}

function findMergePartnerFor(idx) {
  const a = run.cars[idx];
  if (!a || a.tier >= 3) return -1;
  for (let j = 0; j < run.cars.length; j++) {
    if (j === idx) continue;
    const b = run.cars[j];
    if (b.id === a.id && b.tier === a.tier) return j;
  }
  return -1;
}

function countAllMergePairs() {
  const counts = {};
  for (const c of run.cars) {
    if (c.tier >= 3) continue;
    const k = `${c.id}_${c.tier}`;
    counts[k] = (counts[k] || 0) + 1;
  }
  let pairs = 0;
  for (const v of Object.values(counts)) pairs += Math.floor(v / 2);
  return pairs;
}

function mergeCars(keepIdx, consumeIdx, autoSortAfter = true) {
  const a = run.cars[keepIdx];
  const b = run.cars[consumeIdx];
  if (!a || !b || a.id !== b.id || a.tier !== b.tier || a.tier >= 3) return false;

  const newTier = a.tier + 1;
  a.tier = newTier;
  run.cars.splice(consumeIdx, 1);
  run.carTimers.splice(consumeIdx, 1);
  selectedCarIdx = -1;
  stage.setDraggedCar(-1);

  const finalIdx = consumeIdx < keepIdx ? keepIdx - 1 : keepIdx;
  run.runMerges += 1;
  save.stats.merges += 1;
  recordCarDex(a.id, newTier);
  persistSave(save);

  if (autoSortAfter && (save.upgrades.smartSort || 0) >= 1 && save.settings.autoSort && run.cars.length >= 2) {
    smartSortTrain(true);
  } else {
    syncTrainVisuals();
    renderConsistStrip();
  }

  const burstIdx = run.cars.indexOf(a);
  stage.spawnMergeBurst(burstIdx >= 0 ? burstIdx : finalIdx, newTier);
  audio.playMerge(newTier);
  if (run.phase === 'draft') renderDraftCards();
  updateHud();

  const carName = dict().cars[a.id]?.name || a.id;
  showToast(dict().toastMergeFmt(carName, newTier));
  checkAchievements();
  return true;
}

function performQuickMergeAll() {
  audio.unlock();
  let pair = findMergePair();
  let did = false;
  while (pair) {
    mergeCars(pair[0], pair[1], false);
    did = true;
    pair = findMergePair();
  }
  if (did && (save.upgrades.smartSort || 0) >= 1 && save.settings.autoSort && run.cars.length >= 2) {
    smartSortTrain(true);
  }
  return did;
}

/**
 * True DPS & Synergy Maximizing Auto-Align Solver:
 * - Mathematically dominant invariants: Prisms always lead (buff all combat cars behind),
 *   pure global passives (Espresso, Magnet) always trail cleanly without breaking adjacency links.
 * - For the active positional core (Shooters, Ram, Boosters, Overdrives, Mints):
 *   - Uses exact multiset exhaustive search when core <= 6 cars (guaranteed global optimum!).
 *   - Uses multi-seed steepest-ascent local search (swaps + single relocations + 2-car block moves)
 *     when core >= 7 cars (up to 24 cars in < 5ms), directly optimizing exact combat DPS + Mint trigger value!
 */
function smartSortTrain(silent = false) {
  if (run.cars.length < 2) return;
  audio.unlock();
  selectedCarIdx = -1;
  cancelActiveDrag();

  const paired = run.cars.map((car, i) => ({
    car,
    timer: run.carTimers[i] ?? 0.5,
    def: getCarDef(car.id),
  }));

  const prisms = [];
  const core = [];
  const passives = [];

  for (const item of paired) {
    if (item.car.id === 'prism') prisms.push(item);
    else if (item.car.id === 'espresso' || item.car.id === 'magnet') passives.push(item);
    else core.push(item);
  }

  prisms.sort((a, b) => b.car.tier - a.car.tier);
  passives.sort((a, b) => b.car.tier - a.car.tier || a.car.id.localeCompare(b.car.id));
  const hasRailgun = core.some((it) => it.car.id === 'railgun');
  const coreOffset = (hasRailgun ? passives.length : 0) + prisms.length;

  let bestCore = core;
  if (core.length >= 2) {
    const sets = computeSetBonuses(run.cars);
    const synAmp = 1 + (save.upgrades.synergyAmp || 0) * 0.15 + (sets.conduitActive ? 0.2 : 0);
    const prismM = getCarMasteryInfo('prism').mult;
    const odM = getCarMasteryInfo('overdrive').mult;
    const mintM = getCarMasteryInfo('mint').mult;
    const mirrorM = getCarMasteryInfo('mirror').mult;
    const mirrorTierMult = [0, 0.75, 1.15, 1.70];
    const boosterDmgPct = Math.round(
      (save.upgrades.synergyAmp || 0) * 12 + (sets.conduitActive ? 15 : 0) + getCarMasteryInfo('booster').pct
    );
    const prismBonusPct = prisms.reduce((acc, p) => acc + Math.round(22 * SYN_TIER[p.car.tier] * synAmp * prismM), 0);
    const odHaste = [0, 1, 2, 3].map((t) => (t === 0 ? 0 : Math.round(45 * SYN_TIER[t] * synAmp * odM)));
    const odCritBase = [0, 8, 15, 24];
    const odCrit = [0, 1, 2, 3].map((t) => (t === 0 ? 0 : Math.round(odCritBase[t] * synAmp * odM)));

    const loco = getActiveLocoStats();
    const gearRateMult = 1 + (save.upgrades.overdriveGear || 0) * 0.08;
    const feverRateMult = run.feverActive ? 1.5 : 1.0;
    const globalRateMult = loco.fireRateMult * gearRateMult * feverRateMult * getEspressoHasteMult() * (run.runRateMult || 1.0);
    const critBase = getCritChance();
    const critMult = getCritDamageMult(sets);
    const vortexMasteryPctMult = 1 + (save.carMastery?.vortex || 0) * 0.08;
    const vortexBasePcts = [0, 0.026, 0.048, 0.08];
    const furnaceMeltGain = [0, 10, 18, 30].map((v) => Math.round(v * getCarMasteryInfo('furnace').mult));
    const hasFrostCar = core.some((it) => it.car.id === 'frost');

    // Target station context: use current station during rolling/paused, or upcoming station during draft/pitstop/coasting!
    const inActiveFight = (run.phase === 'rolling' || run.phase === 'paused') && run.gateHp > 0;
    const targetStation = inActiveFight ? run.station : run.station + 1;
    const targetEnemyType = inActiveFight ? run.enemyType : getEnemyTypeForStation(targetStation);
    const targetArch = inActiveFight ? run.gateArch : getGateArchetype(targetStation, targetEnemyType);
    const targetGateHp = inActiveFight ? run.gateHp : getGateHp(targetStation, targetArch, targetEnemyType);
    const targetIsSiege = targetStation % 3 === 0 || targetEnemyType === 'colossus' || (targetArch?.armorPct || 0) > 0;
    const lightArmorFactor =
      !hasFrostCar && (targetArch?.armorPct || 0) > 0
        ? 1 - targetArch.armorPct
        : !hasFrostCar && targetEnemyType === 'colossus'
        ? 0.85
        : 1.0;
    const isHeavyWeapon = (wid) =>
      wid === 'ram' || wid === 'catapult' || wid === 'mortar' || wid === 'furnace' || wid === 'organ' || wid === 'railgun' || wid === 'vortex' || wid === 'roulette';

    // Exact expected Vortex gravity bonus averaged across fight HP curve (90% -> 10% HP) with exact 10× rawDmg cap!
    const expectedVortexTotalPerShot = (rawDmg, tier) => {
      const pct = (vortexBasePcts[tier] || 0.026) * vortexMasteryPctMult;
      const cap = rawDmg * 10;
      let sum = 0;
      for (const frac of [0.9, 0.7, 0.5, 0.3, 0.1]) {
        sum += Math.min(cap, targetGateHp * frac * pct);
      }
      return rawDmg + sum * 0.2;
    };

    const ratesBuf = new Float64Array(core.length);
    const mirrorSrcBuf = new Array(core.length);
    const isShooterBuf = new Uint8Array(core.length);
    const isCombatBuf = new Uint8Array(core.length);
    // Typical active combat firing duration (s) used to weight team-wide Furnace/Organ Melt ramp & Roulette CD resets
    const estFightDur = hasFrostCar ? 4.2 : 3.2;

    const scoreCore = (arr) => {
      const m = arr.length;
      let dps = 0;
      let meltPerSec = 0;
      let rouletteCdResetPerSec = 0;
      let activeLinks = 0;
      let frontBias = 0;

      for (let i = 0; i < m; i++) {
        const cid = arr[i].car.id;
        const def = arr[i].def;
        if (cid === 'mirror') {
          let src = null;
          for (let j = i - 1; j >= 0; j--) {
            if (arr[j].car.id === 'mirror') continue;
            if (arr[j].def.role === 'shooter' || arr[j].def.role === 'melee') src = arr[j];
            break;
          }
          mirrorSrcBuf[i] = src;
          isShooterBuf[i] = src && src.def.role === 'shooter' ? 1 : 0;
          isCombatBuf[i] = src ? 1 : 0;
        } else {
          mirrorSrcBuf[i] = null;
          isShooterBuf[i] = def.role === 'shooter' ? 1 : 0;
          isCombatBuf[i] = def.role === 'shooter' || def.role === 'melee' || cid === 'roulette' ? 1 : 0;
        }
      }

      for (let i = 0; i < m; i++) {
        const it = arr[i];
        const isMirror = it.car.id === 'mirror';
        const src = isMirror ? mirrorSrcBuf[i] : it;
        if (!src || !isCombatBuf[i]) {
          ratesBuf[i] = 0;
          continue;
        }
        const def = src.def;
        const weaponId = src.car.id;
        const isShooter = isShooterBuf[i] === 1;
        const extraShots = isShooter && i + 1 < m && arr[i + 1].car.id === 'booster' ? arr[i + 1].car.tier : 0;
        const bDmg = extraShots > 0 ? boosterDmgPct : 0;
        let hastePct = 0;
        let critPct = 0;
        if (i > 0 && arr[i - 1].car.id === 'overdrive') {
          const t = arr[i - 1].car.tier;
          hastePct += odHaste[t];
          critPct += odCrit[t];
        }
        if (i + 1 < m && arr[i + 1].car.id === 'overdrive') {
          const t = arr[i + 1].car.tier;
          hastePct += odHaste[t];
          critPct += odCrit[t];
        }
        const slotIdx = coreOffset + i;
        const railMult = weaponId === 'railgun' ? 1 + slotIdx * 0.16 : 1.0;
        const powerMult = isMirror
          ? mirrorTierMult[it.car.tier] * synAmp * mirrorM * getCarMasteryInfo(weaponId).mult
          : TIER_MULT[it.car.tier] * getCarMasteryInfo(weaponId).mult;
        const rawSingleShot = def.basePower * powerMult * railMult * (1 + (prismBonusPct + bDmg) / 100);
        const effCrit = Math.min(0.95, critBase + (def.critBonus || 0) + critPct / 100);
        const critFactor = 1 + effCrit * (critMult - 1);
        const uptime = def.role === 'melee' ? 0.72 : 1.0;
        const rate = ((1 + hastePct / 100) * globalRateMult) / Math.max(0.4, def.cooldown || 1.5);
        const totalShots = 1 + extraShots;

        let carDps = 0;
        if (weaponId === 'roulette') {
          // Exact Roulette EV: 34% 3.2× guaranteed-crit jackpot + ~7.5% fallback 2.4× shot + 23% whole-train CD reset!
          const fallbackCrit = 1 + Math.min(0.95, effCrit + 0.6) * (critMult - 1);
          const evShot = rawSingleShot * (0.34 * 3.2 * critMult + 0.075 * 2.4 * fallbackCrit);
          carDps = evShot * rate;
          rouletteCdResetPerSec += 0.23 * rate;
        } else {
          let shotPower = rawSingleShot * (def.burstCount || 1);
          if (weaponId === 'vortex') {
            shotPower = expectedVortexTotalPerShot(rawSingleShot, it.car.tier);
          } else if (weaponId === 'catapult' && targetIsSiege) {
            shotPower *= 1 + (def.siegeBonus || 0);
          }
          if (!isHeavyWeapon(weaponId)) {
            shotPower *= lightArmorFactor;
          }
          if (weaponId === 'organ') {
            // Slight bonus for knockback buying extra team firing time
            shotPower *= 1.08;
            meltPerSec += 8 * totalShots * rate;
          } else if (weaponId === 'furnace') {
            meltPerSec += (furnaceMeltGain[it.car.tier] || 10) * totalShots * rate;
          }
          carDps = shotPower * totalShots * critFactor * rate * uptime;
        }

        dps += carDps;
        ratesBuf[i] = rate * uptime;
        // Slight tie-breaker preferring strongest combat carries closer to the engine (except Tail Railgun!)
        frontBias += carDps * (weaponId === 'railgun' ? i : m - i) * 1e-6;
      }

      // Apply exact team-wide Furnace/Organ Melt ramp (avg half-fight melt capped at +600%) + Roulette CD acceleration!
      const avgMeltMult = 1 + Math.min(600, meltPerSec * estFightDur * 0.5) / 100;
      const cdAccelMult = 1 + Math.min(0.45, rouletteCdResetPerSec * 0.55);
      const teamDps = dps * avgMeltMult * cdAccelMult;

      let mintScore = 0;
      for (let i = 0; i < m; i++) {
        const cid = arr[i].car.id;
        if (cid === 'booster') {
          if (i > 0 && isShooterBuf[i - 1]) activeLinks += 1;
        } else if (cid === 'mirror') {
          if (mirrorSrcBuf[i]) activeLinks += 1;
        } else if (cid === 'overdrive') {
          const adjL = i > 0 && isCombatBuf[i - 1];
          const adjR = i + 1 < m && isCombatBuf[i + 1];
          if (adjL || adjR) activeLinks += (adjL ? 1 : 0) + (adjR ? 1 : 0);
        } else if (cid === 'mint') {
          const adjRate = (i > 0 ? ratesBuf[i - 1] : 0) + (i + 1 < m ? ratesBuf[i + 1] : 0);
          if (adjRate > 0) {
            mintScore += adjRate * TIER_MULT[arr[i].car.tier] * mintM;
            activeLinks += 1;
          }
        }
      }

      // Mint acts as a clean secondary tie-breaker so it ALWAYS hugs the fastest shooters without sabotaging combat DPS!
      const mintWeight = Math.max(0.05, teamDps * 0.0004);
      return teamDps + mintScore * mintWeight + activeLinks * Math.max(0.05, teamDps * 1e-4) + frontBias;
    };

    if (core.length <= 6) {
      // Exact unique-multiset exhaustive search (guaranteed global optimum in < 0.4ms!)
      const m = core.length;
      const cur = new Array(m);
      const used = new Uint8Array(m);
      let bestScore = -1;
      bestCore = core.slice();

      const dfs = (depth) => {
        if (depth === m) {
          const sc = scoreCore(cur);
          if (sc > bestScore) {
            bestScore = sc;
            bestCore = cur.slice();
          }
          return;
        }
        const triedKeys = new Set();
        for (let i = 0; i < m; i++) {
          if (used[i]) continue;
          const k = `${core[i].car.id}_${core[i].car.tier}`;
          if (triedKeys.has(k)) continue;
          triedKeys.add(k);
          used[i] = 1;
          cur[depth] = core[i];
          dfs(depth + 1);
          used[i] = 0;
        }
      };
      dfs(0);
    } else {
      // Multi-seed steepest-ascent local search (swaps + relocations + 2-car block moves) for 7..24 cars
      const baseDps = (it) => {
        const pMult = TIER_MULT[it.car.tier] * getCarMasteryInfo(it.car.id).mult;
        const rawShot = it.def.basePower * pMult * (1 + prismBonusPct / 100);
        const effShot =
          it.car.id === 'vortex'
            ? expectedVortexTotalPerShot(rawShot, it.car.tier)
            : it.car.id === 'catapult' && targetIsSiege
            ? rawShot * (1 + (it.def.siegeBonus || 0))
            : rawShot * (it.def.burstCount || 1);
        return (effShot / Math.max(0.5, it.def.cooldown || 1)) * (it.def.role === 'shooter' ? 1.0 : 0.55);
      };

      const shooters = core.filter((it) => it.def.role === 'shooter' && it.car.id !== 'railgun').sort((a, b) => baseDps(b) - baseDps(a));
      const railguns = core.filter((it) => it.car.id === 'railgun').sort((a, b) => a.car.tier - b.car.tier);
      const roulettes = core.filter((it) => it.car.id === 'roulette').sort((a, b) => b.car.tier - a.car.tier);
      const rams = core.filter((it) => it.def.role === 'melee').sort((a, b) => b.car.tier - a.car.tier);
      const boosters = core.filter((it) => it.car.id === 'booster').sort((a, b) => b.car.tier - a.car.tier);
      const mirrors = core.filter((it) => it.car.id === 'mirror').sort((a, b) => b.car.tier - a.car.tier);
      const overdrives = core.filter((it) => it.car.id === 'overdrive').sort((a, b) => b.car.tier - a.car.tier);
      const mints = core.filter((it) => it.car.id === 'mint').sort((a, b) => b.car.tier - a.car.tier);
      const orderedShooters = [...shooters, ...railguns];

      const greedyInsertRest = (baseArr, rest) => {
        const arr = baseArr.slice();
        for (const item of rest) {
          let bestPos = arr.length;
          let bestVal = -1;
          for (let pos = 0; pos <= arr.length; pos++) {
            arr.splice(pos, 0, item);
            const val = scoreCore(arr);
            if (val > bestVal) {
              bestVal = val;
              bestPos = pos;
            }
            arr.splice(pos, 1);
          }
          arr.splice(bestPos, 0, item);
        }
        return arr;
      };

      // Seed 1: Current order (never degrades an already-optimal manual build!)
      const seedCurrent = core.slice();

      // Seed 2: Overdrive-in-front + Booster-behind top carries + Mirrors & Tail Railguns
      const s2Base = [];
      for (let i = 0; i < orderedShooters.length; i++) {
        if (i < overdrives.length) s2Base.push(overdrives[i]);
        s2Base.push(orderedShooters[i]);
        if (i < boosters.length) s2Base.push(boosters[i]);
      }
      const seedOdFront = greedyInsertRest(s2Base, [
        ...mirrors,
        ...overdrives.slice(orderedShooters.length),
        ...boosters.slice(orderedShooters.length),
        ...roulettes,
        ...rams,
        ...mints,
      ]);

      // Seed 3: Double-dip Overdrive sandwich (S1 - O1 - S2 - B1 ...)
      const s3Base = [];
      let b3 = 0;
      let o3 = 0;
      for (let i = 0; i < orderedShooters.length; i++) {
        s3Base.push(orderedShooters[i]);
        if (i % 2 === 0 && o3 < overdrives.length) s3Base.push(overdrives[o3++]);
        else if (b3 < boosters.length) s3Base.push(boosters[b3++]);
      }
      const seedSandwich = greedyInsertRest(s3Base, [
        ...mirrors,
        ...overdrives.slice(o3),
        ...boosters.slice(b3),
        ...roulettes,
        ...rams,
        ...mints,
      ]);

      // Seed 4: Pure greedy incremental insertion of all synergy pieces around sorted combat cars
      const seedGreedy = greedyInsertRest([...orderedShooters, ...roulettes, ...rams], [...mirrors, ...boosters, ...overdrives, ...mints]);

      const hillClimb = (startArr) => {
        let arr = startArr.slice();
        let curScore = scoreCore(arr);
        const m = arr.length;
        for (let iter = 0; iter < 20; iter++) {
          let bestMoveScore = curScore + 1e-6;
          let bestNext = null;

          // 1. All pairwise swaps
          for (let i = 0; i < m; i++) {
            for (let j = i + 1; j < m; j++) {
              if (arr[i].car.id === arr[j].car.id && arr[i].car.tier === arr[j].car.tier) continue;
              const tmp = arr[i];
              arr[i] = arr[j];
              arr[j] = tmp;
              const sc = scoreCore(arr);
              if (sc > bestMoveScore) {
                bestMoveScore = sc;
                bestNext = arr.slice();
              }
              arr[j] = arr[i];
              arr[i] = tmp;
            }
          }

          // 2. All single-car relocations
          for (let i = 0; i < m; i++) {
            const [item] = arr.splice(i, 1);
            for (let j = 0; j < m; j++) {
              if (j === i) continue;
              arr.splice(j, 0, item);
              const sc = scoreCore(arr);
              if (sc > bestMoveScore) {
                bestMoveScore = sc;
                bestNext = arr.slice();
              }
              arr.splice(j, 1);
            }
            arr.splice(i, 0, item);
          }

          // 3. Adjacent 2-car block relocations ([Shooter, Booster], [Carry, Mirror], [Overdrive, Combat])
          for (let i = 0; i < m - 1; i++) {
            const isBoosterPair = (arr[i].def.role === 'shooter' || arr[i].car.id === 'mirror') && arr[i + 1].car.id === 'booster';
            const isMirrorPair = (arr[i].def.role === 'shooter' || arr[i].def.role === 'melee') && arr[i + 1].car.id === 'mirror';
            const isOdPair =
              arr[i].car.id === 'overdrive' &&
              (arr[i + 1].def.role === 'shooter' || arr[i + 1].def.role === 'melee' || arr[i + 1].car.id === 'mirror' || arr[i + 1].car.id === 'roulette');
            if (!(isBoosterPair || isMirrorPair || isOdPair)) continue;
            const blk = arr.splice(i, 2);
            for (let j = 0; j <= arr.length; j++) {
              if (j === i) continue;
              arr.splice(j, 0, blk[0], blk[1]);
              const sc = scoreCore(arr);
              if (sc > bestMoveScore) {
                bestMoveScore = sc;
                bestNext = arr.slice();
              }
              arr.splice(j, 2);
            }
            arr.splice(i, 0, blk[0], blk[1]);
          }

          if (!bestNext) break;
          arr = bestNext;
          curScore = bestMoveScore;
        }
        return { arr, score: curScore };
      };

      let bestResult = { arr: seedCurrent, score: scoreCore(seedCurrent) };
      for (const seed of [seedCurrent, seedOdFront, seedSandwich, seedGreedy]) {
        const res = hillClimb(seed);
        if (res.score > bestResult.score) bestResult = res;
      }
      bestCore = bestResult.arr;
    }
  }

  const ordered = hasRailgun ? [...passives, ...prisms, ...bestCore] : [...prisms, ...bestCore, ...passives];
  run.cars = ordered.map((o) => o.car);
  run.carTimers = ordered.map((o) => o.timer);
  syncTrainVisuals();
  renderConsistStrip();
  if (!silent) {
    audio.playUiClick();
    showToast(dict().toastSmartSort);
  }
}

function syncStageSafeBand() {
  const h = Math.max(1, window.innerHeight);
  let topPx = 76;
  let botPx = h - 18;

  if (run.phase === 'draft' && !draftOverlay.classList.contains('hidden')) {
    const dr = draftOverlay.getBoundingClientRect();
    topPx = Math.max(topPx, dr.bottom + 6);
  } else if (run.phase === 'fork' && !forkOverlay.classList.contains('hidden')) {
    const fr = forkOverlay.getBoundingClientRect();
    topPx = Math.max(topPx, fr.bottom + 6);
  } else {
    if (gaugeConsole && !document.body.classList.contains('phase-depot') && !document.body.classList.contains('phase-summary') && !document.body.classList.contains('phase-draft') && !document.body.classList.contains('phase-fork')) {
      topPx = Math.max(topPx, gaugeConsole.getBoundingClientRect().bottom + 6);
    }
  }

  if (!yardDock.classList.contains('hidden')) {
    const yr = yardDock.getBoundingClientRect();
    if (yr.height > 0) botPx = Math.min(botPx, yr.top - 6);
  }

  document.documentElement.style.setProperty('--hud-clear-top', `${Math.ceil(topPx)}px`);
  document.documentElement.style.setProperty('--yard-clear-bottom', `${Math.max(16, Math.ceil(h - botPx))}px`);

  const topFrac = topPx / h;
  const botFrac = Math.max(topFrac + 0.08, botPx / h);
  stage.setViewportBand(topFrac, botFrac);
}

const feverPipEls = Array.from(feverPips.querySelectorAll('.fever-pip'));
let lastBiomeDotsKey = '';
let lastSetBonusKey = '';

function updateHud() {
  const d = dict();
  document.body.classList.toggle('phase-depot', run.phase === 'depot');
  document.body.classList.toggle('phase-summary', run.phase === 'summary');
  document.body.classList.toggle('phase-draft', run.phase === 'draft');
  document.body.classList.toggle('phase-fork', run.phase === 'fork' || run.phase === 'fork_turning');
  document.body.classList.toggle('phase-rolling', run.phase === 'rolling' || run.phase === 'coasting');
  yardDock.classList.toggle('hidden', run.phase === 'depot' || run.phase === 'fork' || run.phase === 'fork_turning' || run.phase === 'summary');
  linkBackHub.classList.toggle('hidden', run.phase !== 'depot');
  btnBackHome.classList.toggle('hidden', run.phase === 'depot');

  goldVal.textContent = formatNum(save.gold);
  bestStationPill.textContent = d.bestStationFmt(save.bestStation);

  const biome = getBiomeForStation(run.station);
  const rawBiomeName = d.biomes[biome.id] || biome.id;
  biomeName.textContent = biome.cycle > 0 && d.miragePrefixFmt ? d.miragePrefixFmt(rawBiomeName, biome.cycle) : rawBiomeName;
  stationBadge.textContent = d.stationFmt(run.station, run.station % 3 === 0);

  // 10-Biome Grand Route Progress Constellation Dots (cached to avoid per-frame DOM churn!)
  const bIdx = biome.biomeIdx ?? BIOMES.findIndex((b) => b.id === biome.id);
  const dotsKey = `${bIdx}`;
  if (dotsKey !== lastBiomeDotsKey) {
    lastBiomeDotsKey = dotsKey;
    biomeDots.innerHTML = BIOMES.map(
      (b, i) => `<span class="route-dot${i < bIdx ? ' is-done' : i === bIdx ? ' is-now' : ''}" style="--dot-col:${b.accent}"></span>`
    ).join('');
  }

  // Enemy / Gate Archetype Badge
  const isBossGate = run.station % 3 === 0;
  const eType = run.enemyType || 'gate';
  let archTxt = '';
  let archCol = '#d4a356';
  if (eType === 'colossus') {
    archTxt = run.colossusShieldActive ? d.enemyBadges.colossusShield : d.enemyBadges.colossus;
    archCol = run.colossusShieldActive ? '#6ef6ff' : '#c490ff';
  } else if (eType !== 'gate') {
    archTxt = d.enemyBadges[eType] || '';
    archCol = eType === 'rival' ? '#ff756b' : eType === 'airship' ? '#ffd466' : '#ffe85c';
  } else {
    archTxt = d.gateArch?.[run.gateArch?.id] || '';
    archCol = run.gateArch?.accent || '#d4a356';
  }
  gateArchBadge.classList.toggle('hidden', !archTxt);
  if (archTxt) {
    gateArchBadge.textContent = archTxt;
    gateArchBadge.style.borderColor = archCol;
    gateArchBadge.style.color = archCol;
  }

  // Inline 3-Pip Steam Overdrive Fever Gauge & Low-Steam Crimson Warning!
  const sPct = Math.max(0, Math.min(100, (run.steam / Math.max(1, run.maxSteam)) * 100));
  gaugeConsole.classList.toggle('is-fever', run.feverActive);
  gaugeConsole.classList.toggle('is-low-steam', sPct <= 30 && run.phase === 'rolling');
  feverPipEls.forEach((p, idx) => {
    p.classList.toggle('is-lit', run.feverActive || idx < run.feverCharge);
  });
  feverStatus.classList.toggle('hidden', !run.feverActive);
  feverStatus.textContent = '★ FEVER';

  steamTxt.textContent = `${Math.max(0, Math.ceil(run.steam))}/${run.maxSteam}`;
  steamFill.style.width = `${sPct}%`;

  const gPct = Math.max(0, Math.min(100, (run.gateHp / Math.max(1, run.gateMaxHp)) * 100));
  gateLabel.textContent = eType === 'gate' ? (isBossGate ? d.gateBoss : d.gateNormal) : (d.enemyLabels?.[eType] || d.gateNormal);
  gateTxt.textContent = run.gateHp > 0 ? formatNum(Math.ceil(run.gateHp)) : d.gateBroken;
  gateFill.style.width = `${gPct}%`;

  // Render active Train Set Synergy crests in Yard Board (cached by state + lang!)
  const sets = computeSetBonuses();
  const setKey = `${lang}|${sets.salvoLv}|${sets.conduitActive ? 1 : 0}|${sets.caravanActive ? 1 : 0}`;
  if (setKey !== lastSetBonusKey) {
    lastSetBonusKey = setKey;
    const badges = [];
    if (sets.salvoLv > 0) badges.push(`<span class="set-crest set-crest--salvo">${d.setBonuses.salvo(sets.salvoLv)}</span>`);
    if (sets.conduitActive) badges.push(`<span class="set-crest set-crest--conduit">${d.setBonuses.conduit}</span>`);
    if (sets.caravanActive) badges.push(`<span class="set-crest set-crest--caravan">${d.setBonuses.caravan}</span>`);
    setBonusStrip.innerHTML = badges.join('');
  }

  btnSpeed.textContent = d.speedFmt(save.settings.speedMult || 1);

  const locoDef = getLocoDef(save.activeLoco);
  const locoLabel = d.locoChipFmt(d.locos[locoDef.id].name, formatNum(getEngineSmash()));
  const countLabel = d.yardTitleFmt(run.cars.length, MAX_CARS);
  yardLocoBadge.textContent = locoLabel;
  yardCountLabel.textContent = countLabel;
  pitstopLocoSub.textContent = countLabel;

  // Two-tier bottom UI: Slim Track Bar in rolling/coasting/draft, Spacious Yard Board in pitstop/paused OR draft-yard-edit!
  const inYardEditor = run.phase === 'pitstop' || run.phase === 'paused' || (run.phase === 'draft' && draftEditingYard);
  trackBar.classList.toggle('hidden', inYardEditor || run.phase === 'depot' || run.phase === 'summary');
  yardBoard.classList.toggle('hidden', !inYardEditor);

  btnOpenYard.textContent = `⚙ ${d.yardOpenEditor}`;
  btnOpenYard.classList.toggle('hidden', !(run.phase === 'rolling' || run.phase === 'coasting' || run.phase === 'draft'));
  btnOpenYard.disabled = run.phase === 'coasting';
  btnMenuEndRun.classList.toggle('hidden', run.phase === 'depot' || run.phase === 'summary');
  btnMenuEndRun.textContent = `↩ ${d.btnEndRun}`;

  // Stable pinned Quick-Merge buttons (disabled when 0 pairs instead of popping in/out and shifting neighbors!)
  const pairs = countAllMergePairs();
  const canMergeNow =
    pairs > 0 &&
    run.phase !== 'depot' &&
    run.phase !== 'summary' &&
    run.phase !== 'fork' &&
    run.phase !== 'fork_turning';
  const mergeTxt = `★ ${d.mergeReadyBtnFmt(pairs)}`;
  btnQuickMerge.disabled = !canMergeNow;
  btnQuickMerge.classList.toggle('is-ready', canMergeNow);
  btnQuickMerge.textContent = mergeTxt;
  btnTrackMerge.disabled = !canMergeNow;
  btnTrackMerge.classList.toggle('is-ready', canMergeNow);
  btnTrackMerge.textContent = mergeTxt;
  btnDraftMerge.classList.toggle('hidden', !(canMergeNow && run.phase === 'draft'));
  btnDraftMerge.textContent = mergeTxt;
  if (run.phase === 'draft') syncDraftFooterVisibility();

  // Smart Auto-Align requires Depot unlock (`smartSort >= 1`)!
  const canSmartSort = (save.upgrades.smartSort || 0) >= 1 && run.cars.length >= 2;
  btnSmartSort.classList.toggle('hidden', !canSmartSort);
  btnSmartSort.textContent = `✦ ${d.yardSmartSort}`;
  syncAutoGoCheckboxes();

  // Keep dynamic gamepad button glyphs 100% accurate to the active phase!
  const speedBound =
    run.phase === 'rolling' || run.phase === 'coasting' || run.phase === 'fork' || run.phase === 'fork_turning';
  if (speedBound) btnSpeed.dataset.padKey = 'Y';
  else delete btnSpeed.dataset.padKey;
  if (run.phase === 'rolling') btnPause.dataset.padKey = 'LB';
  else if (run.phase === 'paused') btnPause.dataset.padKey = 'B';
  else delete btnPause.dataset.padKey;
  btnOpenYard.dataset.padKey = 'LB';
  btnTrackMerge.dataset.padKey = run.phase === 'draft' ? 'Y' : 'X';
  const btnMenuEl = document.getElementById('btn-menu');
  if (btnMenuEl) btnMenuEl.dataset.padKey = 'START';

  syncStageSafeBand();
  window.requestAnimationFrame(syncStageSafeBand);
}

// Unified Click-to-Swap/Merge + Pointer Drag-and-Drop State (8px drag threshold!)
let ptrDownIdx = -1;
let ptrStartX = 0;
let ptrStartY = 0;
let stripDragIdx = -1;
let mergeTargetIdx = -1;
let stripGhostEl = null;
let canvasPtrIdx = -1;
let canvasPtrStartX = 0;
let canvasPtrStartY = 0;
let canvasDragIdx = -1;

function isYardEditorOpen() {
  return run.phase === 'pitstop' || run.phase === 'paused' || (run.phase === 'draft' && draftEditingYard);
}

function scrollSelectedYardTileIntoView(idx) {
  if (idx < 0 || !yardTrackScroll || yardBoard.classList.contains('hidden')) return;
  const tile = consistStrip.querySelector(`.yard-tile[data-car-idx="${idx}"]`);
  if (!tile) return;
  const scrollRect = yardTrackScroll.getBoundingClientRect();
  const tileRect = tile.getBoundingClientRect();
  const maxScroll = Math.max(0, yardTrackScroll.scrollWidth - yardTrackScroll.clientWidth);
  const targetLeft =
    yardTrackScroll.scrollLeft + (tileRect.left - scrollRect.left) - (scrollRect.width - tileRect.width) * 0.5;
  yardTrackScroll.scrollTo({
    left: Math.max(0, Math.min(maxScroll, targetLeft)),
    behavior: save.settings.reducedMotion ? 'auto' : 'smooth',
  });
}

function renderSelectionBar() {
  const d = dict();
  if (selectedCarIdx < 0 || selectedCarIdx >= run.cars.length) {
    yardSelBar.classList.add('hidden');
    yardSelBar.classList.remove('is-active');
    btnSelMerge.classList.add('hidden');
    return;
  }
  const car = run.cars[selectedCarIdx];
  const partner = findMergePartnerFor(selectedCarIdx);
  yardSelBar.classList.remove('hidden');
  yardSelBar.classList.add('is-active');
  yardSelText.textContent = d.yardSelectedFmt(d.cars[car.id].name, car.tier, selectedCarIdx + 1);
  btnSelLeft.textContent = `← ${d.yardMoveLeft}`;
  btnSelRight.textContent = `${d.yardMoveRight} →`;
  // Visual track matches 3D train: Tail (higher idx) is LEFT, Engine (#1 / idx 0) is RIGHT!
  btnSelLeft.disabled = selectedCarIdx >= run.cars.length - 1;
  btnSelRight.disabled = selectedCarIdx <= 0;
  btnSelMerge.classList.toggle('hidden', partner < 0);
  btnSelMerge.textContent = `★ ${d.yardMergeSelected}`;
  btnSelDetach.textContent = d.yardDetachFmt(getDetachRefund(car));
  btnSelCancel.textContent = '✕';
  btnSelCancel.setAttribute('aria-label', d.yardCancelSel);
}

function renderPipStrip(metas) {
  const d = dict();
  pipStrip.innerHTML = '';
  // Render tail-left -> front-right to match the 3D train on screen!
  for (let idx = run.cars.length - 1; idx >= 0; idx--) {
    const car = run.cars[idx];
    const def = getCarDef(car.id);
    const meta = metas[idx];
    const pip = document.createElement('span');
    pip.className = `car-pip${car.tier === 2 ? ' is-t2' : car.tier >= 3 ? ' is-t3' : ''}${
      meta.boosted || meta.boosterActive ? ' is-syn' : ''
    }`;
    pip.style.background = def.color;
    pip.title = `#${idx + 1} ${d.cars[car.id].name} Lv.${car.tier}`;
    pipStrip.appendChild(pip);
  }
}

function renderConsistStrip() {
  const d = dict();
  const metas = computeSynergyMeta();
  renderPipStrip(metas);
  consistStrip.innerHTML = '';

  if (selectedCarIdx >= run.cars.length) selectedCarIdx = -1;

  const locoDef = getLocoDef(save.activeLoco);
  const appendLocoCap = () => {
    const cap = document.createElement('div');
    cap.className = 'yard-loco-cap';
    cap.innerHTML = `
      <span class="loco-cap-tag">${d.yardLocoHead} ▶</span>
      <img class="loco-cap-img" src="${thumbs.locos[locoDef.id] || ''}" alt="${d.locos[locoDef.id].name}" draggable="false" />
      <span class="loco-cap-name">${d.locos[locoDef.id].name}</span>
    `;
    consistStrip.appendChild(cap);
  };

  consistStrip.classList.toggle('is-empty', run.cars.length === 0);
  if (run.cars.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'yard-empty';
    empty.textContent = d.yardEmptyHint;
    consistStrip.appendChild(empty);
    appendLocoCap();
    renderSelectionBar();
    updateHud();
    return;
  }

  const selCar = selectedCarIdx >= 0 ? run.cars[selectedCarIdx] : null;

  // Render tail-left -> front-right (idx = N-1 down to 0) so visual layout mirrors the 3D train!
  for (let idx = run.cars.length - 1; idx >= 0; idx--) {
    const car = run.cars[idx];
    const def = getCarDef(car.id);
    const meta = metas[idx];
    const isSelected = idx === selectedCarIdx;
    const canTapMerge =
      selCar && idx !== selectedCarIdx && car.id === selCar.id && car.tier === selCar.tier && car.tier < 3;

    const tile = document.createElement('button');
    tile.type = 'button';
    tile.dataset.carIdx = String(idx);
    tile.className = `yard-tile${
      car.tier === 2 ? ' is-tier2' : car.tier >= 3 ? ' is-tier3' : ''
    }${meta.boosted || meta.boosterActive ? ' is-synergy' : meta.prismCount > 0 || meta.overdriveCount > 0 ? ' is-prism' : ''}${
      isSelected ? ' is-selected' : ''
    }${canTapMerge ? ' is-tap-merge' : ''}${
      idx === stripDragIdx || idx === canvasDragIdx ? ' is-dragging' : ''
    }${idx === mergeTargetIdx ? ' is-merge-target' : ''}`;

    const slotBadge = document.createElement('span');
    slotBadge.className = 'tile-slot';
    slotBadge.textContent = `#${idx + 1}`;

    const thumbWrap = document.createElement('div');
    thumbWrap.className = 'tile-thumb-wrap';
    const img = document.createElement('img');
    img.className = 'tile-thumb';
    img.src = thumbs.cars[car.id] || '';
    img.alt = d.cars[car.id].name;
    img.draggable = false;
    thumbWrap.appendChild(img);

    const info = document.createElement('div');
    info.className = 'tile-info';

    const titleRow = document.createElement('div');
    titleRow.className = 'tile-title-row';
    const nameEl = document.createElement('span');
    nameEl.className = 'tile-name';
    nameEl.textContent = d.cars[car.id].name;
    titleRow.appendChild(nameEl);
    if (car.tier >= 2) {
      const tp = document.createElement('span');
      tp.className = `tier-pill tier-pill--${car.tier}`;
      tp.textContent = `Lv.${car.tier}`;
      titleRow.appendChild(tp);
    }

    const badges = document.createElement('div');
    badges.className = 'tile-badges';

    if (idx === mergeTargetIdx) {
      const mt = document.createElement('span');
      mt.className = 'syn-tag syn-tag--merge';
      mt.textContent = `★ ${d.mergeDropBadge}`;
      badges.appendChild(mt);
    } else if (canTapMerge) {
      const mt = document.createElement('span');
      mt.className = 'syn-tag syn-tag--merge';
      mt.textContent = `★ ${d.yardTapMerge}`;
      badges.appendChild(mt);
    } else {
      if (meta.mirrorSourceId) {
        const tag = document.createElement('span');
        tag.className = 'syn-tag';
        tag.textContent = `◈ ${d.synMirrorOf(d.cars[meta.mirrorSourceId]?.name || meta.mirrorSourceId)}`;
        badges.appendChild(tag);
      }
      if (meta.railgunBonusPct > 0) {
        const tag = document.createElement('span');
        tag.className = 'syn-tag';
        tag.textContent = `⚡ ${d.synRailBonus(meta.railgunBonusPct)}`;
        badges.appendChild(tag);
      }
      if (meta.boosted) {
        const tag = document.createElement('span');
        tag.className = 'syn-tag';
        tag.textContent = `▲ ${d.synDouble(meta.totalShots)}`;
        badges.appendChild(tag);
      }
      if (meta.prismBonusPct > 0 && meta.isCombat) {
        const tag = document.createElement('span');
        tag.className = 'syn-tag';
        tag.textContent = `✦ ${d.synPrism(meta.prismBonusPct)}`;
        badges.appendChild(tag);
      }
      if (meta.hastePct > 0 && meta.isCombat) {
        const tag = document.createElement('span');
        tag.className = 'syn-tag';
        tag.textContent = `» ${d.synHaste(meta.hastePct)}`;
        badges.appendChild(tag);
      }
      if ((car.id === 'booster' && !meta.boosterActive) || (car.id === 'mirror' && !meta.mirrorActive)) {
        const tag = document.createElement('span');
        tag.className = 'syn-tag syn-tag--warn';
        tag.textContent = d.synPutBehind;
        badges.appendChild(tag);
      }
      if ((car.id === 'mint' || car.id === 'overdrive') && !meta.adjHasShooter) {
        const tag = document.createElement('span');
        tag.className = 'syn-tag syn-tag--warn';
        tag.textContent = d.synPutAdj;
        badges.appendChild(tag);
      }
      if (badges.childElementCount === 0) {
        const roleTag = document.createElement('span');
        roleTag.className = 'syn-tag syn-tag--role';
        roleTag.style.borderColor = def.color;
        roleTag.textContent = d.cars[car.id].tag;
        badges.appendChild(roleTag);
      }
    }

    info.append(titleRow, badges);
    tile.append(slotBadge, thumbWrap, info);

    tile.addEventListener('pointerdown', (e) => {
      if (e.button === 2) return;
      audio.unlock();
      ptrDownIdx = idx;
      ptrStartX = e.clientX;
      ptrStartY = e.clientY;
    });
    tile.addEventListener('click', (e) => {
      // Handle keyboard Enter / Space activation cleanly without double-firing pointer clicks
      if (e.detail === 0) handleYardTileClick(idx);
    });

    consistStrip.appendChild(tile);

    // Inline visual coupler & synergy connector between tile [idx] (left) and tile [idx - 1] (right)
    if (idx > 0) {
      const rightCar = run.cars[idx - 1];
      const rightDef = getCarDef(rightCar.id);
      const rightMeta = metas[idx - 1];
      const link = document.createElement('span');
      link.className = 'track-coupler';
      if (car.id === 'booster' && rightMeta.isShooter) {
        link.classList.add('is-boost');
        link.textContent = d.linkBoostFmt(rightMeta.totalShots);
      } else if (car.id === 'mirror' && meta.mirrorActive) {
        link.classList.add('is-prism');
        link.textContent = d.linkMirror;
      } else if (
        (car.id === 'overdrive' && rightMeta.isCombat) ||
        (rightCar.id === 'overdrive' && meta.isCombat)
      ) {
        link.classList.add('is-haste');
        const hp = car.id === 'overdrive' ? rightMeta.hastePct : meta.hastePct;
        link.textContent = d.linkHasteFmt(hp);
      } else if (rightCar.id === 'prism') {
        link.classList.add('is-prism');
        link.textContent = d.linkPrism;
      } else {
        link.textContent = '─';
      }
      consistStrip.appendChild(link);
    }
  }

  appendLocoCap();
  renderSelectionBar();
  updateHud();
  if (inputMode === 'gamepad' && isYardEditorOpen()) ensurePadFocus();
}

function handleYardTileClick(idx) {
  if (idx < 0 || idx >= run.cars.length) return;
  audio.unlock();
  if (selectedCarIdx < 0) {
    selectedCarIdx = idx;
    stage.setDraggedCar(idx);
    audio.playUiClick();
    renderConsistStrip();
    return;
  }
  if (selectedCarIdx === idx) {
    selectedCarIdx = -1;
    stage.setDraggedCar(-1);
    renderConsistStrip();
    return;
  }
  const a = run.cars[selectedCarIdx];
  const b = run.cars[idx];
  if (a && b && a.id === b.id && a.tier === b.tier && a.tier < 3) {
    stage.setDraggedCar(-1);
    mergeCars(idx, selectedCarIdx);
  } else {
    const from = selectedCarIdx;
    selectedCarIdx = -1;
    stage.setDraggedCar(-1);
    moveCar(from, idx);
  }
}

function moveCar(fromIdx, toIdx) {
  if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= run.cars.length || toIdx >= run.cars.length) {
    return;
  }
  const [car] = run.cars.splice(fromIdx, 1);
  run.cars.splice(toIdx, 0, car);
  const [tmr] = run.carTimers.splice(fromIdx, 1);
  run.carTimers.splice(toIdx, 0, tmr);

  if (stripDragIdx === fromIdx) stripDragIdx = toIdx;
  if (canvasDragIdx === fromIdx) canvasDragIdx = toIdx;
  if (selectedCarIdx === fromIdx) selectedCarIdx = toIdx;
  stage.setDraggedCar(canvasDragIdx >= 0 ? canvasDragIdx : stripDragIdx >= 0 ? stripDragIdx : selectedCarIdx);
  syncTrainVisuals();
  renderConsistStrip();
  audio.playUiClick();
}

function startStripDrag(idx, clientX, clientY) {
  selectedCarIdx = -1;
  stripDragIdx = idx;
  mergeTargetIdx = -1;
  stage.setDraggedCar(idx);
  renderConsistStrip();

  const car = run.cars[idx];
  if (stripGhostEl) stripGhostEl.remove();
  stripGhostEl = document.createElement('div');
  stripGhostEl.className = 'yard-tile drag-ghost';
  stripGhostEl.innerHTML = `<img class="tile-thumb" src="${thumbs.cars[car.id] || ''}" alt="" /><span>${dict().cars[car.id].name} Lv.${car.tier}</span>`;
  stripGhostEl.style.left = `${clientX}px`;
  stripGhostEl.style.top = `${clientY}px`;
  document.body.appendChild(stripGhostEl);
}

function updateStripDrag(clientX, clientY) {
  if (stripDragIdx < 0) return;
  if (stripGhostEl) {
    stripGhostEl.style.left = `${clientX}px`;
    stripGhostEl.style.top = `${clientY}px`;
  }

  const dragged = run.cars[stripDragIdx];
  const tiles = [...consistStrip.querySelectorAll('.yard-tile[data-car-idx]')];

  let hoveredIdx = -1;
  for (let i = 0; i < tiles.length; i++) {
    const r = tiles[i].getBoundingClientRect();
    if (clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
      hoveredIdx = Number(tiles[i].dataset.carIdx);
      break;
    }
  }

  if (hoveredIdx >= 0 && hoveredIdx !== stripDragIdx) {
    const other = run.cars[hoveredIdx];
    if (other && dragged && other.id === dragged.id && other.tier === dragged.tier && other.tier < 3) {
      if (mergeTargetIdx !== hoveredIdx) {
        mergeTargetIdx = hoveredIdx;
        renderConsistStrip();
      }
      return;
    }
    if (mergeTargetIdx !== -1) mergeTargetIdx = -1;
    moveCar(stripDragIdx, hoveredIdx);
  } else if (mergeTargetIdx !== -1) {
    mergeTargetIdx = -1;
    renderConsistStrip();
  }
}

function finishPointerInteraction() {
  if (stripDragIdx >= 0) {
    const from = stripDragIdx;
    const target = mergeTargetIdx;
    stripDragIdx = -1;
    mergeTargetIdx = -1;
    ptrDownIdx = -1;
    stage.setDraggedCar(-1);
    if (stripGhostEl) {
      stripGhostEl.remove();
      stripGhostEl = null;
    }
    if (target >= 0 && target !== from) {
      mergeCars(target, from);
    } else {
      renderConsistStrip();
    }
    return;
  }
  if (ptrDownIdx >= 0) {
    const clicked = ptrDownIdx;
    ptrDownIdx = -1;
    handleYardTileClick(clicked);
  }
}

window.addEventListener('pointermove', (e) => {
  if ((ptrDownIdx >= 0 || stripDragIdx >= 0) && e.pointerType === 'mouse' && e.buttons === 0) {
    cancelActiveDrag();
    renderConsistStrip();
    return;
  }
  if (ptrDownIdx >= 0 && stripDragIdx < 0 && run.cars.length >= 2) {
    const dist = Math.hypot(e.clientX - ptrStartX, e.clientY - ptrStartY);
    if (dist > 8) {
      startStripDrag(ptrDownIdx, e.clientX, e.clientY);
    }
  }
  if (stripDragIdx >= 0) updateStripDrag(e.clientX, e.clientY);
});
window.addEventListener('pointerup', (e) => {
  finishPointerInteraction();
  endCanvasDrag(e);
});
window.addEventListener('pointercancel', (e) => {
  if (ptrDownIdx >= 0 || stripDragIdx >= 0 || stripGhostEl) {
    cancelActiveDrag();
    renderConsistStrip();
  }
  endCanvasDrag(e);
});

// Direct 3D Train Car Drag-and-Merge on Canvas
function getCanvasNdc(e) {
  const r = canvas.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1,
    y: -((e.clientY - r.top) / Math.max(1, r.height)) * 2 + 1,
  };
}

function cancelActiveDrag() {
  ptrDownIdx = -1;
  stripDragIdx = -1;
  canvasPtrIdx = -1;
  canvasDragIdx = -1;
  mergeTargetIdx = -1;
  if (stripGhostEl) {
    stripGhostEl.remove();
    stripGhostEl = null;
  }
  stage.setDraggedCar(selectedCarIdx >= 0 && isYardEditorOpen() ? selectedCarIdx : -1);
  canvas.classList.remove('is-grabbing', 'can-grab');
  hideCarTooltip();
}

canvas.addEventListener('pointerdown', (e) => {
  if (
    e.button === 2 ||
    run.cars.length < 1 ||
    run.phase === 'depot' ||
    run.phase === 'summary' ||
    run.phase === 'fork' ||
    run.phase === 'fork_turning'
  ) {
    return;
  }
  const { x, y } = getCanvasNdc(e);
  const hitIdx = stage.raycastCar(x, y);
  if (hitIdx >= 0) {
    audio.unlock();
    canvasPtrIdx = hitIdx;
    canvasPtrStartX = e.clientX;
    canvasPtrStartY = e.clientY;
    try {
      canvas.setPointerCapture?.(e.pointerId);
    } catch {
      // Ignore NotFoundError on synthetic or already-released pointers
    }
  }
});

canvas.addEventListener('pointermove', (e) => {
  if ((canvasPtrIdx >= 0 || canvasDragIdx >= 0) && e.pointerType === 'mouse' && e.buttons === 0) {
    cancelActiveDrag();
    renderConsistStrip();
    return;
  }
  const { x, y } = getCanvasNdc(e);
  if (canvasPtrIdx >= 0 && canvasDragIdx < 0 && run.cars.length >= 2) {
    const dist = Math.hypot(e.clientX - canvasPtrStartX, e.clientY - canvasPtrStartY);
    if (dist > 8) {
      selectedCarIdx = -1;
      canvasDragIdx = canvasPtrIdx;
      mergeTargetIdx = -1;
      stage.setDraggedCar(canvasDragIdx);
      canvas.classList.add('is-grabbing');
      renderConsistStrip();
    }
  }
  if (canvasDragIdx >= 0) {
    hideCarTooltip();
    const target = stage.projectPointerToCarSlot(x, y);
    if (target >= 0 && target !== canvasDragIdx) {
      const a = run.cars[canvasDragIdx];
      const b = run.cars[target];
      if (a && b && a.id === b.id && a.tier === b.tier && a.tier < 3) {
        if (mergeTargetIdx !== target) {
          mergeTargetIdx = target;
          renderConsistStrip();
        }
      } else {
        mergeTargetIdx = -1;
        moveCar(canvasDragIdx, target);
      }
    } else if (mergeTargetIdx !== -1) {
      mergeTargetIdx = -1;
      renderConsistStrip();
    }
    return;
  }
  if (
    run.cars.length >= 1 &&
    run.phase !== 'depot' &&
    run.phase !== 'summary' &&
    run.phase !== 'fork' &&
    run.phase !== 'fork_turning'
  ) {
    const hit = stage.raycastCar(x, y);
    canvas.classList.toggle('can-grab', hit >= 0 && (run.cars.length >= 2 || isYardEditorOpen()));
    if (hit >= 0) updateCarTooltip(hit);
    else hideCarTooltip();
  } else {
    canvas.classList.remove('can-grab');
    hideCarTooltip();
  }
});

canvas.addEventListener('pointerleave', hideCarTooltip);

function endCanvasDrag(e) {
  const isCancel = e?.type === 'pointercancel';
  const hasCoords = typeof e?.clientX === 'number' && typeof e?.clientY === 'number';
  const rect = canvas.getBoundingClientRect();
  const insideCanvas =
    !hasCoords || (e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom);
  if (canvasDragIdx >= 0) {
    const from = canvasDragIdx;
    const target = mergeTargetIdx;
    canvasPtrIdx = -1;
    canvasDragIdx = -1;
    mergeTargetIdx = -1;
    stage.setDraggedCar(-1);
    canvas.classList.remove('is-grabbing');
    const releaseHitsTarget =
      !hasCoords ||
      (() => {
        const ndc = getCanvasNdc(e);
        return stage.projectPointerToCarSlot(ndc.x, ndc.y) === target;
      })();
    if (!isCancel && insideCanvas && releaseHitsTarget && target >= 0 && target !== from) {
      mergeCars(target, from);
    } else {
      renderConsistStrip();
    }
    return;
  }
  if (canvasPtrIdx >= 0) {
    const clicked = canvasPtrIdx;
    canvasPtrIdx = -1;
    const withinClick = !hasCoords || Math.hypot(e.clientX - canvasPtrStartX, e.clientY - canvasPtrStartY) <= 8;
    if (!isCancel && insideCanvas && withinClick && e?.target === canvas && isYardEditorOpen() && clicked >= 0 && clicked < run.cars.length) {
      // Clicking a 3D car in Yard / Formation mode selects (or toggles off) that car in the bottom Yard strip & scrolls it into view!
      selectedCarIdx = selectedCarIdx === clicked ? -1 : clicked;
      stage.setDraggedCar(selectedCarIdx);
      audio.playUiClick();
      renderConsistStrip();
      if (selectedCarIdx >= 0) {
        scrollSelectedYardTileIntoView(selectedCarIdx);
      }
    }
  }
}
canvas.addEventListener('lostpointercapture', () => {
  if (canvasPtrIdx >= 0 || canvasDragIdx >= 0) {
    cancelActiveDrag();
    renderConsistStrip();
  }
});

// Compute Live Depot Affordability Counts & Next Cheapest Goal across ALL 3 tabs
function computeDepotAffordability() {
  const d = dict();
  let upgCount = 0;
  let carCount = 0;
  let locoCount = 0;
  let nextGoal = null;

  const trackGoal = (name, cost) => {
    if (Number.isFinite(cost) && save.gold < cost && (!nextGoal || cost < nextGoal.cost)) {
      nextGoal = { name, cost, gap: cost - save.gold };
    }
  };

  for (const upg of DEPOT_UPGRADES) {
    const lv = save.upgrades[upg.id] || 0;
    if (Number.isFinite(upg.maxLv) && lv >= upg.maxLv) continue;
    const cost = getDepotUpgradeCost(upg, lv);
    if (!Number.isFinite(cost)) continue;
    if (save.gold >= cost) upgCount++;
    else trackGoal(d.upgrades[upg.id].name, cost);
  }
  const disabledSet = new Set(save.disabledCars || []);
  for (const car of CAR_TYPES) {
    const owned = save.unlockedCars.includes(car.id);
    if (!owned) {
      if (save.gold >= car.unlockCost) carCount++;
      else trackGoal(d.cars[car.id].name, car.unlockCost);
    } else if (!disabledSet.has(car.id)) {
      const mCost = getCarMasteryCost(car, save.carMastery?.[car.id] || 0);
      if (!Number.isFinite(mCost)) continue;
      if (save.gold >= mCost) carCount++;
      else trackGoal(d.cars[car.id].name, mCost);
    }
  }
  for (const loco of LOCOMOTIVES) {
    const owned = save.unlockedLocos.includes(loco.id);
    if (!owned) {
      if (save.gold >= loco.cost) locoCount++;
      else trackGoal(d.locos[loco.id].name, loco.cost);
    } else {
      const ocCost = getLocoOverclockCost(loco, save.locoOverclock?.[loco.id] || 0);
      if (!Number.isFinite(ocCost)) continue;
      if (save.gold >= ocCost) locoCount++;
      else trackGoal(d.locos[loco.id].name, ocCost);
    }
  }

  return { upgCount, carCount, locoCount, total: upgCount + carCount + locoCount, nextGoal };
}

// Depot Tab Rendering (with Live Affordable Badges, Endless Upgrades & 3D Studio Portraits!)
function renderDepot() {
  const d = dict();
  const aff = computeDepotAffordability();

  const setBadge = (el, n) => {
    el.classList.toggle('hidden', n <= 0);
    el.textContent = String(n);
  };
  setBadge(badgeDtabUpgrades, aff.upgCount);
  setBadge(badgeDtabCars, aff.carCount);
  setBadge(badgeDtabLocos, aff.locoCount);

  for (const btn of depotOverlay.querySelectorAll('.tab-btn')) {
    const active = btn.dataset.dtab === depotTab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  }
  depotBody.innerHTML = '';

  if (depotTab === 'upgrades') {
    for (const upg of DEPOT_UPGRADES) {
      const lv = save.upgrades[upg.id] || 0;
      const endless = !Number.isFinite(upg.maxLv);
      const cost = getDepotUpgradeCost(upg, lv);
      const isMax = (!endless && lv >= upg.maxLv) || !Number.isFinite(cost);
      const canBuy = !isMax && Number.isFinite(cost) && save.gold >= cost;

      const card = document.createElement('div');
      card.className = `depot-card${canBuy ? ' is-affordable' : ''}${isMax ? ' is-maxed' : ''}`;
      card.innerHTML = `
        <div>
          <div class="depot-name">
            <span>${d.upgrades[upg.id].name}</span>
            <small class="brass-lv${endless ? ' brass-lv--endless' : ''}">${endless ? d.endlessLvFmt(lv) : `Lv.${lv}/${upg.maxLv}`}</small>
          </div>
          <p class="depot-desc">${d.upgrades[upg.id].desc}</p>
        </div>
      `;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'buy-btn';
      btn.disabled = !canBuy;
      btn.textContent = isMax ? `★ ${d.maxed}` : `✦ ${formatNum(cost)}`;
      btn.addEventListener('click', () => {
        audio.unlock();
        if (isMax || !Number.isFinite(cost) || save.gold < cost) return;
        save.gold -= cost;
        save.upgrades[upg.id] = lv + 1;
        if (upg.id === 'smartSort') {
          save.settings.autoSort = true;
          saveCurrentSettings();
          syncAutoGoCheckboxes();
        }
        persistSave(save);
        audio.playUiClick();
        checkAchievements();
        updateHud();
        renderDepot();
      });
      card.appendChild(btn);
      depotBody.appendChild(card);
    }
  } else if (depotTab === 'cars') {
    const activePool = getActiveCarPool();
    const disabledSet = new Set(save.disabledCars || []);
    const banner = document.createElement('div');
    banner.className = 'depot-fleet-banner';
    banner.textContent = d.carPoolBannerFmt(activePool.length, save.unlockedCars.length);
    depotBody.appendChild(banner);

    for (const car of CAR_TYPES) {
      const owned = save.unlockedCars.includes(car.id);
      const isDisabled = owned && disabledSet.has(car.id);
      const mInfo = getCarMasteryInfo(car.id);
      const mCost = getCarMasteryCost(car, mInfo.lv);
      const mMaxed = !Number.isFinite(mCost);
      const canBuy = owned ? !mMaxed && save.gold >= mCost : save.gold >= car.unlockCost;

      const card = document.createElement('div');
      card.className = `depot-card depot-card--illustrated${owned && !isDisabled ? ' is-active' : ''}${isDisabled ? ' is-banned' : ''}${canBuy && !isDisabled ? ' is-affordable' : ''}`;
      card.innerHTML = `
        <div class="portrait-frame">
          <img class="portrait-img" src="${thumbs.cars[car.id] || ''}" alt="${d.cars[car.id].name}" />
          ${isDisabled ? `<span class="pool-banned-badge">${d.carPoolBannedBadge}</span>` : ''}
          <span class="draft-tag">${d.cars[car.id].tag}</span>
        </div>
        <div>
          <div class="depot-name">
            <span class="depot-name-left">${d.cars[car.id].name}</span>
            ${owned ? `<small class="brass-lv brass-lv--endless">${d.masteryLvFmt(mInfo.lv)}</small>` : ''}
          </div>
          <p class="depot-desc">${d.cars[car.id].stat || d.cars[car.id].short}</p>
          ${owned && mInfo.lv > 0 ? `<p class="depot-mastery-stat">★ ${d.masteryEffectFmt(mInfo.kind, mInfo.pct)}</p>` : ''}
        </div>
      `;
      if (owned) {
        const row = document.createElement('div');
        row.className = 'depot-btn-row';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = isDisabled ? 'buy-btn buy-btn--pool-off' : 'buy-btn buy-btn--pool-on';
        toggleBtn.textContent = isDisabled ? d.carPoolOff : d.carPoolOn;
        toggleBtn.addEventListener('click', () => {
          audio.unlock();
          if (!Array.isArray(save.disabledCars)) save.disabledCars = [];
          const curDisabled = save.disabledCars.includes(car.id);
          if (curDisabled) {
            save.disabledCars = save.disabledCars.filter((id) => id !== car.id);
            audio.playUiClick();
          } else {
            if (getActiveCarPool().length <= 3) {
              showToast(dict().toastMinPool);
              audio.playUiClick();
              return;
            }
            save.disabledCars.push(car.id);
            audio.playUiClick();
          }
          persistSave(save);
          renderDepot();
        });

        const masteryBtn = document.createElement('button');
        masteryBtn.type = 'button';
        masteryBtn.className = 'buy-btn buy-btn--oc';
        masteryBtn.disabled = !canBuy;
        masteryBtn.textContent = mMaxed ? `★ ${d.maxed}` : d.masteryBtnFmt(formatNum(mCost));
        masteryBtn.addEventListener('click', () => {
          audio.unlock();
          if (mMaxed || save.gold < mCost) return;
          save.gold -= mCost;
          save.carMastery[car.id] = mInfo.lv + 1;
          persistSave(save);
          audio.playUiClick();
          checkAchievements();
          updateHud();
          renderDepot();
        });

        row.append(toggleBtn, masteryBtn);
        card.appendChild(row);
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'buy-btn';
        btn.disabled = !canBuy;
        btn.textContent = `✦ ${formatNum(car.unlockCost)}`;
        btn.addEventListener('click', () => {
          audio.unlock();
          if (save.gold < car.unlockCost) return;
          save.gold -= car.unlockCost;
          save.unlockedCars.push(car.id);
          persistSave(save);
          audio.playMerge(2);
          checkAchievements();
          updateHud();
          renderDepot();
        });
        card.appendChild(btn);
      }
      depotBody.appendChild(card);
    }
  } else {
    const totalOc = getTotalFleetOverclock();
    const banner = document.createElement('div');
    banner.className = 'depot-fleet-banner';
    banner.textContent = d.fleetBonusFmt(totalOc, totalOc * 6);
    depotBody.appendChild(banner);

    for (const loco of LOCOMOTIVES) {
      const owned = save.unlockedLocos.includes(loco.id);
      const active = save.activeLoco === loco.id;
      const ocLv = save.locoOverclock?.[loco.id] || 0;
      const ocCost = getLocoOverclockCost(loco, ocLv);
      const ocMaxed = !Number.isFinite(ocCost);
      const eff = getEffectiveLocoStats(loco, ocLv);
      const canBuy = owned ? !ocMaxed && save.gold >= ocCost : save.gold >= loco.cost;

      const card = document.createElement('div');
      card.className = `depot-card depot-card--illustrated${active ? ' is-active' : ''}${canBuy ? ' is-affordable' : ''}`;
      card.innerHTML = `
        <div class="portrait-frame portrait-frame--loco">
          <img class="portrait-img" src="${thumbs.locos[loco.id] || ''}" alt="${d.locos[loco.id].name}" />
        </div>
        <div>
          <div class="depot-name">
            <span class="depot-name-left">${d.locos[loco.id].name}</span>
            ${owned ? `<small class="brass-lv brass-lv--endless">${d.locoOcLvFmt(ocLv)}</small>` : ''}
          </div>
          <p class="depot-desc">${d.locos[loco.id].desc}</p>
          ${owned ? `<p class="depot-mastery-stat">${d.locoStatsFmt(eff.ramMult, eff.steamMult, eff.fireRateMult, eff.goldMult, eff.critBonus)}</p>` : ''}
        </div>
      `;
      if (owned) {
        const row = document.createElement('div');
        row.className = 'depot-btn-row';
        const eqBtn = document.createElement('button');
        eqBtn.type = 'button';
        eqBtn.className = 'buy-btn';
        if (active) {
          eqBtn.textContent = `✓ ${d.equipped}`;
          eqBtn.disabled = true;
        } else {
          eqBtn.textContent = d.select;
          eqBtn.addEventListener('click', () => {
            save.activeLoco = loco.id;
            stage.setLocomotive(loco.id);
            persistSave(save);
            audio.playUiClick();
            renderDepot();
            renderConsistStrip();
          });
        }
        const ocBtn = document.createElement('button');
        ocBtn.type = 'button';
        ocBtn.className = 'buy-btn buy-btn--oc';
        ocBtn.disabled = ocMaxed || save.gold < ocCost;
        ocBtn.textContent = ocMaxed ? `★ ${d.maxed}` : d.locoOcBtnFmt(formatNum(ocCost));
        ocBtn.addEventListener('click', () => {
          audio.unlock();
          if (ocMaxed || save.gold < ocCost) return;
          save.gold -= ocCost;
          save.locoOverclock[loco.id] = ocLv + 1;
          persistSave(save);
          audio.playMerge(2);
          checkAchievements();
          updateHud();
          renderDepot();
          renderConsistStrip();
        });
        row.append(eqBtn, ocBtn);
        card.appendChild(row);
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'buy-btn';
        btn.textContent = `✦ ${formatNum(loco.cost)}`;
        btn.disabled = !canBuy;
        btn.addEventListener('click', () => {
          audio.unlock();
          if (save.gold < loco.cost) return;
          save.gold -= loco.cost;
          save.unlockedLocos.push(loco.id);
          save.activeLoco = loco.id;
          stage.setLocomotive(loco.id);
          persistSave(save);
          audio.playMerge(3);
          checkAchievements();
          updateHud();
          renderDepot();
          renderConsistStrip();
        });
        card.appendChild(btn);
      }
      depotBody.appendChild(card);
    }
  }
  if (inputMode === 'gamepad' && run.phase === 'depot') ensurePadFocus();
}

// Royal Railway Codex (Detailed Car Dossiers + Locomotive Dossiers + Milestones!)
const HEAVY_PIERCE_CARS = new Set(['ram', 'catapult', 'mortar', 'furnace', 'organ', 'railgun', 'vortex', 'roulette']);

function renderCabinet() {
  const d = dict();
  for (const btn of cabinetDialog.querySelectorAll('.tab-btn')) {
    const active = btn.dataset.ctab === cabinetTab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  }
  cabinetBody.innerHTML = '';

  if (cabinetTab === 'dex') {
    const seenCount = CAR_TYPES.filter((c) => (save.carDex[c.id] || 0) > 0).length;
    const goldCount = CAR_TYPES.filter((c) => (save.carDex[c.id] || 0) >= 3).length;
    const banner = document.createElement('div');
    banner.className = 'dex-summary-banner';
    banner.innerHTML = `
      <strong>${d.dexSummaryFmt(seenCount, CAR_TYPES.length, goldCount)}</strong>
      <span>${d.dexSetsHint}</span>
    `;
    cabinetBody.appendChild(banner);

    const disabledSet = new Set(save.disabledCars || []);
    const colon = lang === 'en' ? ': ' : '：';
    const grid = document.createElement('div');
    grid.className = 'dex-grid';
    for (const car of CAR_TYPES) {
      const maxLv = save.carDex[car.id] || 0;
      const owned = save.unlockedCars.includes(car.id);
      const isDisabled = owned && disabledSet.has(car.id);
      const mInfo = getCarMasteryInfo(car.id);
      const info = d.cars[car.id];
      const roleLabel = d.dexRoles?.[car.role] || car.role;
      const isHeavy = HEAVY_PIERCE_CARS.has(car.id);

      const card = document.createElement('div');
      card.className = `dex-card${maxLv === 0 ? ' is-locked' : maxLv >= 3 ? ' is-gold' : maxLv === 2 ? ' is-silver' : ''}`;
      card.innerHTML = `
        <div class="portrait-frame portrait-frame--dex">
          <img class="portrait-img${maxLv === 0 ? ' is-silhouette' : ''}" src="${thumbs.cars[car.id] || ''}" alt="${info.name}" />
          <span class="draft-tag">${info.tag}</span>
          ${maxLv >= 2 ? `<span class="tier-pill tier-pill--${maxLv} dex-tier-badge">Lv.${maxLv}</span>` : ''}
        </div>
        <div class="depot-name">
          <span class="depot-name-left">${info.name}</span>
          <span class="dex-role-pill">${roleLabel}</span>
        </div>
        <div class="dex-chips">
          <span class="dex-chip">${d.dexCdFmt(car.cooldown)}</span>
          ${isHeavy ? `<span class="dex-chip dex-chip--heavy">${d.dexHeavyTag}</span>` : ''}
          ${isDisabled ? `<span class="dex-chip dex-chip--warn">${d.dexPoolDisabled}</span>` : ''}
        </div>
        <p class="dex-detail">${info.detail || info.short}</p>
        ${info.tiers ? `<div class="dex-meta-line"><strong>${d.dexTierLabel}${colon}</strong>${info.tiers}</div>` : ''}
        ${info.synergy ? `<div class="dex-meta-line dex-meta-line--tip"><strong>✦ ${d.dexTipLabel}${colon}</strong>${info.synergy}</div>` : ''}
        <div class="dex-card-foot">
          <span class="dex-status">${maxLv > 0 ? d.dexMaxTierFmt(maxLv) : d.dexUndiscovered}</span>
          <span class="dex-unlock-meta">${owned ? d.dexMasteryFmt(mInfo.lv, mInfo.pct) : d.dexUnlockCostFmt(formatNum(car.unlockCost))}</span>
        </div>
      `;
      grid.appendChild(card);
    }
    cabinetBody.appendChild(grid);
  } else if (cabinetTab === 'locos') {
    const totalOc = getTotalFleetOverclock();
    const colon = lang === 'en' ? ': ' : '：';
    const banner = document.createElement('div');
    banner.className = 'dex-summary-banner';
    banner.innerHTML = `<strong>${d.dexLocoBannerFmt(totalOc, totalOc * 6)}</strong>`;
    cabinetBody.appendChild(banner);

    const grid = document.createElement('div');
    grid.className = 'dex-grid dex-grid--locos';
    for (const loco of LOCOMOTIVES) {
      const owned = save.unlockedLocos.includes(loco.id);
      const ocLv = save.locoOverclock?.[loco.id] || 0;
      const eff = getEffectiveLocoStats(loco, owned ? ocLv : 0);
      const info = d.locos[loco.id];
      const sl = d.dexLocoStatLabels;
      const card = document.createElement('div');
      card.className = `dex-card${owned ? ' is-gold' : ' is-locked'}`;
      card.innerHTML = `
        <div class="portrait-frame portrait-frame--loco">
          <img class="portrait-img${owned ? '' : ' is-silhouette'}" src="${thumbs.locos[loco.id] || ''}" alt="${info.name}" />
          <span class="draft-tag">${owned ? (ocLv > 0 ? d.locoOcLvFmt(ocLv) : d.locoOwnedBadge) : d.locoLockedBadge}</span>
        </div>
        <div class="depot-name">
          <span class="depot-name-left">${info.name}</span>
          <span class="dex-unlock-meta">${owned ? (ocLv > 0 ? d.locoOcLvFmt(ocLv) : d.locoOwnedBadge) : d.dexLocoUnlockFmt(formatNum(loco.cost))}</span>
        </div>
        <p class="dex-detail">${info.detail || info.desc}</p>
        <div class="dex-stat-grid">
          <div class="dex-stat-cell"><span>${sl.ram}</span><strong>×${eff.ramMult}</strong></div>
          <div class="dex-stat-cell"><span>${sl.steam}</span><strong>×${eff.steamMult}</strong></div>
          <div class="dex-stat-cell"><span>${sl.rate}</span><strong>×${eff.fireRateMult}</strong></div>
          <div class="dex-stat-cell"><span>${sl.gold}</span><strong>×${eff.goldMult}</strong></div>
          <div class="dex-stat-cell"><span>${sl.crit}</span><strong>+${Math.round(eff.critBonus * 100)}%</strong></div>
        </div>
        ${info.tip ? `<div class="dex-meta-line dex-meta-line--tip"><strong>✦ ${d.dexTipLabel}${colon}</strong>${info.tip}</div>` : ''}
      `;
      grid.appendChild(card);
    }
    cabinetBody.appendChild(grid);
  } else {
    const doneCount = save.achievements.length;
    const summary = document.createElement('div');
    summary.className = 'ach-summary-banner';
    summary.textContent = d.achSummaryFmt(doneCount, ACHIEVEMENTS.length, doneCount * 2);
    cabinetBody.appendChild(summary);

    for (const cat of ACHIEVEMENT_CATEGORIES) {
      const items = ACHIEVEMENTS.filter((a) => a.cat === cat);
      const catDone = items.filter((a) => save.achievements.includes(a.id)).length;
      const head = document.createElement('div');
      head.className = 'ach-cat-head';
      head.innerHTML = `<span>${d.achCats[cat] || cat}</span><span>${catDone}/${items.length}</span>`;
      cabinetBody.appendChild(head);

      for (const ach of items) {
        const done = save.achievements.includes(ach.id);
        const curVal = Math.min(ach.target || 1, Math.max(0, ach.cur ? ach.cur(save) : 0));
        const pct = done ? 100 : Math.min(100, Math.round((curVal / Math.max(1, ach.target || 1)) * 100));
        const row = document.createElement('div');
        row.className = `ach-row${done ? ' is-done' : ''}`;
        row.innerHTML = `
          <div class="ach-main">
            <span>${done ? '★ ' : '◇ '}${d.achievements[ach.id]}</span>
            ${
              !done && ach.target
                ? `<div class="ach-prog-wrap"><div class="ach-bar"><div class="ach-bar-fill" style="width:${pct}%"></div></div><span class="ach-prog-txt">${formatNum(curVal)} / ${formatNum(ach.target)}</span></div>`
                : ''
            }
          </div>
          <span class="ach-reward${done ? ' is-done' : ''}">${
            done ? `✓ ${d.achDone}` : `+✦ ${formatNum(ach.reward)}`
          }</span>
        `;
        cabinetBody.appendChild(row);
      }
    }
  }
  if (inputMode === 'gamepad' && cabinetDialog.open) ensurePadFocus();
}

// Run Lifecycle
function startNewRun() {
  audio.unlock();
  audio.playWhistle();
  hideCarTooltip();
  depotOverlay.classList.add('hidden');
  summaryOverlay.classList.add('hidden');
  draftOverlay.classList.add('hidden');
  forkOverlay.classList.add('hidden');

  save.stats.runs += 1;
  selectedCarIdx = -1;
  draftPeeking = false;
  draftEditingYard = false;
  run.hasEndedRun = false;
  run.draftChoices = [];
  run.forkChoices = [];
  run.station = 1;
  run.bonusMaxSteam = 0;
  run.runDmgMult = 1.0;
  run.runRateMult = 1.0;
  run.vaultBuffLeft = 0;
  run.feverCharge = 0;
  run.feverActive = false;
  run.recoilActive = false;
  run.recoilSpeed = 0;
  stage.resetTrainRecoil();
  stage.setFever(false);
  run.maxSteam = getMaxSteam();
  run.steam = run.maxSteam;
  run.runGold = 0;
  run.runMerges = 0;
  run.runFevers = 0;
  run.runMaxTier = 1;
  run.rerollsLeft = getRerollConfig(save.upgrades.reroll || 0).start;
  run.cars = [];
  run.carTimers = [];

  const startCount = save.upgrades.startCar || 0;
  const startPool = getActiveCarPool();
  for (let i = 0; i < startCount; i++) {
    const pick = startPool[Math.floor(Math.random() * startPool.length)];
    run.cars.push({ id: pick, tier: 1 });
    run.carTimers.push(0.5);
    recordCarDex(pick, 1);
  }

  stage.setLocomotive(save.activeLoco);
  syncTrainVisuals();
  setupStation(1, true);
  runAutoAutomation();
  renderConsistStrip();
  updateHud();
  if (inputMode === 'gamepad') clearPadFocus();
}

function setupStation(stationNum, instantBiome = false) {
  run.station = stationNum;
  run.enemyType = getEnemyTypeForStation(stationNum);
  run.gateArch = getGateArchetype(stationNum, run.enemyType);
  run.gateMaxHp = getGateHp(stationNum, run.gateArch, run.enemyType);
  run.gateHp = run.gateMaxHp;
  run.gateFrosted = false;
  run.gateMeltPct = 0;
  run.gateKnockbackCount = 0;
  run.gateRamCount = 0;
  run.stationTookDamage = false;
  pendingDmgPop = 0;
  pendingDmgCrit = false;
  run.organFeverGiven = false;
  run.colossusShieldTimer = 2.6;
  run.colossusShieldActive = false;
  run.airshipBombTimer = 1.1;
  run.lootNextDropFrac = 0.8;
  run.lootEntering = run.enemyType === 'loot_car';
  run.recoilActive = false;
  run.recoilSpeed = 0;
  stage.resetTrainRecoil();
  stage.clearTrackFork();
  run.phase = 'rolling';
  draftPeeking = false;
  draftEditingYard = false;
  selectedCarIdx = -1;
  hideCarTooltip();
  draftOverlay.classList.add('hidden');
  forkOverlay.classList.add('hidden');
  depotOverlay.classList.add('hidden');
  summaryOverlay.classList.add('hidden');
  stage.setDraggedCar(-1);
  stage.setFever(run.feverActive);
  btnPause.classList.remove('hidden');
  btnSpeed.classList.remove('hidden');
  lblPause.textContent = dict().btnPause;
  btnPause.setAttribute('aria-label', dict().btnPause);

  const biome = getBiomeForStation(stationNum);
  audio.setScale(biome.scale);
  stage.setCameraMode('rolling');
  stage.applyBiome(stationNum, instantBiome);
  // Always spawn new enemies strictly OFF-SCREEN ahead with a scenic cruise stretch so players enjoy each biome & passage!
  const scenicPad = run.enemyType === 'loot_car' ? 16 : 34;
  let spawnZ = stage.getOffscreenAheadZ(run.enemyType === 'loot_car' ? 5 : 12) - scenicPad;
  if (stage.activePassage?.userData?.kind === 'sky_ascent' && run.enemyType === 'gate') {
    // Place the Cloud Kingdom Gate dramatically atop the soaring +9.5u Sky-Ascent Viaduct Summit Plaza!
    spawnZ = Math.min(spawnZ, stage.activePassage.position.z - 2);
  }
  stage.spawnGate(stationNum, spawnZ, run.gateArch, run.enemyType);
  // Re-optimize train formation automatically for the new station's exact HP, Boss/Armored/Colossus archetype!
  if ((save.upgrades.smartSort || 0) >= 1 && save.settings.autoSort && run.cars.length >= 2) {
    smartSortTrain(true);
  }
  renderConsistStrip();
  updateHud();
  if (inputMode === 'gamepad') clearPadFocus();
}

function damageGate(amount, opts = {}, cachedSets = null) {
  if (run.gateHp <= 0 || run.phase !== 'rolling') return;
  const isHeavy = typeof opts === 'boolean' ? opts : !!opts.isHeavy;
  const bonusCrit = typeof opts === 'object' ? opts.bonusCrit || 0 : 0;
  const siegeBonus = typeof opts === 'object' ? opts.siegeBonus || 0 : 0;
  const sets = cachedSets || computeSetBonuses();
  let mult = run.runDmgMult * (run.feverActive ? 1.35 : 1.0) * getPermanentDmgMult();
  if (run.gateFrosted) mult *= 1.25;
  if (run.gateMeltPct > 0) mult *= 1 + run.gateMeltPct / 100;
  // Siege bonus (Catapult) shreds Boss, Colossus & Armored Gates (+25%)
  if (siegeBonus > 0 && (run.station % 3 === 0 || run.enemyType === 'colossus' || run.gateArch?.armorPct > 0)) {
    mult *= 1 + siegeBonus;
  }
  // Armored Gate reduces rapid light shots by 25%; Colossus crystal shield reduces light shots by 35% unless heavy/frosted/melted!
  if (run.gateArch?.armorPct > 0 && !isHeavy && !run.gateFrosted) {
    mult *= 1 - run.gateArch.armorPct;
  } else if (run.enemyType === 'colossus' && run.colossusShieldActive && !isHeavy && !run.gateFrosted && !(run.gateMeltPct > 0)) {
    mult *= 0.65;
  }

  const guaranteedCrit = typeof opts === 'object' && !!opts.guaranteedCrit;
  const critProb = guaranteedCrit ? 1.0 : Math.min(0.95, getCritChance() + bonusCrit);
  const isCrit = Math.random() < critProb;
  if (isCrit) {
    mult *= getCritDamageMult(sets);
    save.stats.crits = (save.stats.crits || 0) + 1;
  }

  const finalDmg = Math.max(1, Math.round(amount * mult));
  run.gateHp = Math.max(0, run.gateHp - finalDmg);
  pendingDmgPop += finalDmg;
  if (isCrit) pendingDmgCrit = true;
  flushPendingDmgPopup(run.gateHp <= 0);

  // Runaway Golden Loot Convoy drops bonus coin bursts every 20% HP shaved!
  if (run.enemyType === 'loot_car' && run.gateHp > 0) {
    const frac = run.gateHp / Math.max(1, run.gateMaxHp);
    while (run.lootNextDropFrac > 0.1 && frac <= run.lootNextDropFrac) {
      run.lootNextDropFrac = Number((run.lootNextDropFrac - 0.2).toFixed(2));
      const loco = getActiveLocoStats();
      const dropGold = Math.round(getGateGold(run.station, save.upgrades.goldMult, loco.goldMult, run.gateArch, 'gate') * 0.22);
      save.gold += dropGold;
      run.runGold += dropGold;
      audio.playMintCoin();
      spawnFloatPopup(`+✦${formatNum(dropGold)}`, 'gold');
    }
  }

  hudDirty = true;
  if (run.gateHp <= 0) {
    onGateBroken(!run.stationTookDamage && (run.gateRamCount || 0) === 0);
  }
}

function onGateBroken(rangedCleanBreak, brutalRamBreak = false) {
  const isBoss = run.station % 3 === 0;
  const isLoot = run.enemyType === 'loot_car';
  const biome = getBiomeForStation(run.station);
  const sets = computeSetBonuses();
  stage.shatterGate(isLoot ? '#ffe45c' : biome.gateColor, isBoss || isLoot);
  audio.playGateSmash(true, isBoss || isLoot);

  const loco = getActiveLocoStats();
  const feverGoldMult = run.feverActive ? 1.5 : 1.0;
  const caravanGoldMult = sets.caravanActive ? 1.35 : 1.0;
  const vaultForkMult = run.vaultBuffLeft > 0 ? 1.55 : 1.0;
  const econCarMult = getEconGateGoldMult();
  if (run.vaultBuffLeft > 0) run.vaultBuffLeft -= 1;

  const baseReward = getGateGold(run.station, save.upgrades.goldMult, loco.goldMult, run.gateArch, run.enemyType);
  const cleanBonus = rangedCleanBreak ? Math.round(baseReward * 0.2) : 0;
  const reward = Math.round((baseReward + cleanBonus) * feverGoldMult * caravanGoldMult * vaultForkMult * econCarMult);

  save.gold += reward;
  run.runGold += reward;
  spawnFloatPopup(`+✦${formatNum(reward)}`, 'gold');
  if (run.station > save.bestStation) save.bestStation = run.station;
  if (isBoss && rangedCleanBreak) save.stats.cleanBosses += 1;

  // Steam Overdrive Fever cycle: consume active fever, or charge +1 pip on clean break / boss / Brutal Ram!
  let ignitedFever = false;
  if (run.feverActive) {
    run.feverActive = false;
    run.feverCharge = 0;
    stage.setFever(false);
  } else if (rangedCleanBreak || isBoss || brutalRamBreak) {
    run.feverCharge += 1;
    if (run.feverCharge >= 3) {
      run.feverActive = true;
      run.feverCharge = 3;
      run.runFevers += 1;
      save.stats.fevers = (save.stats.fevers || 0) + 1;
      stage.setFever(true);
      ignitedFever = true;
      audio.playMerge(3);
    }
  }

  // Espresso dining cars (% maxSteam scaling heal!) + Royal Caravan + Steam Lock Gate healing
  const espressoPct = [0, 0.22, 0.4, 0.68];
  const espressoMin = [0, 16, 30, 52];
  const espressoM = getCarMasteryInfo('espresso').mult;
  let heal = (run.gateArch?.steamHeal || 0) + (isLoot ? 20 : 0) + (sets.caravanActive ? Math.max(10, Math.round(run.maxSteam * 0.1)) : 0);
  for (const c of run.cars) {
    if (c.id === 'espresso') {
      const pct = espressoPct[c.tier] || 0.22;
      const minH = espressoMin[c.tier] || 16;
      heal += Math.round(Math.max(minH, Math.round(run.maxSteam * pct)) * espressoM);
    }
  }
  if (heal > 0) {
    const before = run.steam;
    run.steam = Math.min(run.maxSteam, run.steam + heal);
    const actual = Math.round(run.steam - before);
    if (actual > 0) spawnFloatPopup(dict().steamHealFmt(actual), 'steam-heal', 'loco');
  }

  // Endless Frontier Milestone Bonus every 5 new personal-best stations from St. 20+!
  let frontierReward = 0;
  let frontierStation = 0;
  if (run.station >= 20) {
    const bucket = Math.floor(run.station / 5) * 5;
    const prevBest = Math.max(15, save.stats.frontierBest || 0);
    if (bucket > prevBest) {
      for (let ms = prevBest + 5; ms <= bucket; ms += 5) {
        frontierReward += Math.round(getGateGold(ms, save.upgrades.goldMult, loco.goldMult) * 4.5);
      }
      save.stats.frontierBest = bucket;
      frontierStation = bucket;
      save.gold += frontierReward;
      run.runGold += frontierReward;
      audio.playMerge(3);
    }
  }

  // Recurring Reroll Recharge every N stations!
  const rcfg = getRerollConfig(save.upgrades.reroll || 0);
  let rechargedReroll = false;
  if (rcfg.every > 0 && run.station % rcfg.every === 0 && run.rerollsLeft < rcfg.cap) {
    run.rerollsLeft += 1;
    rechargedReroll = true;
  }

  persistSave(save);
  updateHud();
  const baseMsg = frontierReward > 0
    ? dict().toastFrontierFmt(frontierStation, formatNum(frontierReward))
    : isLoot
    ? dict().toastLootJackpotFmt(formatNum(reward))
    : ignitedFever
    ? dict().feverReady
    : rangedCleanBreak
    ? dict().toastCleanBreakFmt(run.station, formatNum(reward))
    : dict().toastBreakFmt(run.station, formatNum(reward));
  const extras = [];
  if (run.gateArch?.steamHeal > 0) extras.push(dict().toastSteamLockFmt(run.gateArch.steamHeal));
  if (rechargedReroll) extras.push(dict().toastRerollRechargeFmt(run.rerollsLeft));
  showToast(extras.length ? `${baseMsg} · ${extras.join(' · ')}` : baseMsg);
  checkAchievements();

  run.recoilActive = false;
  run.recoilSpeed = 0;
  stage.resetTrainRecoil();
  run.phase = 'coasting';
  run.coastTimer = 0.56;
}

// Boss Cleared: 2-Choice Express Track-Switch Fork with Live 3D Y-Junction!
function openTrackFork() {
  const pool = [...TRACK_FORKS].sort(() => Math.random() - 0.5);
  run.forkChoices = [pool[0].id, pool[1].id];
  run.phase = 'fork';
  draftPeeking = false;
  draftEditingYard = false;
  selectedCarIdx = -1;
  cancelActiveDrag();
  stage.clearTrackEntities();
  draftOverlay.classList.add('hidden');
  depotOverlay.classList.add('hidden');
  summaryOverlay.classList.add('hidden');
  btnPause.classList.add('hidden');
  const def0 = TRACK_FORKS.find((f) => f.id === run.forkChoices[0]) || TRACK_FORKS[0];
  const def1 = TRACK_FORKS.find((f) => f.id === run.forkChoices[1]) || TRACK_FORKS[1];
  stage.spawnTrackFork(def0.accent, def1.accent);
  stage.setCameraMode('fork');
  padForkIdx = 0;
  renderTrackFork();
  forkOverlay.classList.remove('hidden');
  renderConsistStrip();
  updateHud();
  syncStageSafeBand();
  if (inputMode === 'gamepad') ensurePadFocus();
}

function renderTrackFork() {
  const d = dict();
  forkCards.innerHTML = '';
  run.forkChoices.forEach((fid, idx) => {
    const side = idx === 0 ? -1 : 1;
    const def = TRACK_FORKS.find((f) => f.id === fid) || TRACK_FORKS[0];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'fork-card';
    card.style.setProperty('--fork-accent', def.accent);
    card.innerHTML = `
      <span class="card-key-num hide-sm">${idx + 1}</span>
      <span class="fork-dir">${idx === 0 ? d.forkDirLeft : d.forkDirRight}</span>
      <div class="fork-name">${d.forks[fid].name}</div>
      <p class="fork-desc">${d.forks[fid].desc}</p>
    `;
    card.addEventListener('pointerenter', () => stage.setForkPreview(side));
    card.addEventListener('focus', () => stage.setForkPreview(side));
    card.addEventListener('pointerleave', () => stage.setForkPreview(0));
    card.addEventListener('blur', () => stage.setForkPreview(0));
    card.addEventListener('click', () => pickTrackFork(fid, side));
    forkCards.appendChild(card);
  });
  if (inputMode === 'gamepad' && run.phase === 'fork') ensurePadFocus();
}

function pickTrackFork(fid, side = -1) {
  if (run.phase !== 'fork') return;
  audio.unlock();
  const d = dict();
  save.stats.forks = (save.stats.forks || 0) + 1;
  forkOverlay.classList.add('hidden');
  let forkMsg = '';

  if (fid === 'express_vault') {
    const loco = getActiveLocoStats();
    const bonus = Math.round(getGateGold(run.station, save.upgrades.goldMult, loco.goldMult) * 2.4);
    save.gold += bonus;
    run.runGold += bonus;
    run.vaultBuffLeft = 3;
    audio.playChest();
    forkMsg = d.toastForkVaultFmt(formatNum(bonus));
  } else if (fid === 'royal_forge') {
    const upgradable = run.cars.map((c, i) => ({ c, i })).filter((x) => x.c.tier < 3);
    if (upgradable.length > 0) {
      const pick = upgradable[Math.floor(Math.random() * upgradable.length)];
      pick.c.tier += 1;
      recordCarDex(pick.c.id, pick.c.tier);
      syncTrainVisuals();
      stage.spawnMergeBurst(pick.i, pick.c.tier);
      audio.playMerge(pick.c.tier);
      forkMsg = d.toastForkForgeFmt(d.cars[pick.c.id].name, pick.c.tier);
    } else {
      run.runDmgMult += 0.3;
      audio.playMerge(3);
      forkMsg = d.toastForkForgeMax;
    }
  } else if (fid === 'boiler_overhaul') {
    const gain = Math.max(45, Math.round(run.maxSteam * 0.25));
    run.bonusMaxSteam += gain;
    run.maxSteam = getMaxSteam();
    run.steam = run.maxSteam;
    run.runRateMult = (run.runRateMult || 1.0) + 0.12;
    if (!run.feverActive) {
      run.feverActive = true;
      run.feverCharge = 3;
      run.runFevers += 1;
      save.stats.fevers = (save.stats.fevers || 0) + 1;
      stage.setFever(true);
    }
    audio.playMerge(3);
    forkMsg = d.toastForkBoilerFmt ? d.toastForkBoilerFmt(gain) : d.toastForkBoiler;
  } else {
    run.runDmgMult += 0.25;
    run.rerollsLeft += 1;
    audio.playMerge(2);
    forkMsg = d.toastForkArsenal;
  }

  showToast(forkMsg);
  persistSave(save);
  checkAchievements();
  runAutoAutomation();
  audio.playWhistle();
  run.phase = 'fork_turning';
  const tailOffset = run.cars.length > 0 ? 1.98 + (run.cars.length - 1) * 1.64 : 0;
  const approachTime = Math.max(0, -(stage.forkZ || 0)) / 24.0;
  run.forkTurnTimer = Math.max(7.5, approachTime + 6.0 + tailOffset / 10.5);
  stage.startForkTurn(side);
  updateHud();
  if (inputMode === 'gamepad') clearPadFocus();
}

function getUpgradableFullTrainIds() {
  const seen = new Set();
  const ids = [];
  for (const c of run.cars) {
    if (c.tier < 3 && !seen.has(c.id)) {
      seen.add(c.id);
      ids.push(c.id);
    }
  }
  return ids;
}

function syncDraftFooterVisibility() {
  if (!draftFooter) return;
  const anyVisible =
    !btnDraftMerge.classList.contains('hidden') ||
    !btnReroll.classList.contains('hidden') ||
    !btnDraftSupply.classList.contains('hidden');
  draftFooter.classList.toggle('hidden', !anyVisible);
}

function computeDraftChoices() {
  const isFull = run.cars.length >= MAX_CARS;
  if (isFull) {
    const upgradable = getUpgradableFullTrainIds().sort(() => Math.random() - 0.5);
    if (upgradable.length === 0) return [];
    if (upgradable.length === 1) return [upgradable[0], SUPPLY_DRAFT_ID];
    if (upgradable.length === 2) return [upgradable[0], upgradable[1], SUPPLY_DRAFT_ID];
    return upgradable.slice(0, 3);
  }
  const unlocked = getActiveCarPool().sort(() => Math.random() - 0.5);
  return [unlocked[0], unlocked[1 % unlocked.length], unlocked[2 % unlocked.length]];
}

function rollDraftChoices() {
  run.draftChoices = computeDraftChoices();
  renderDraftCards();
}

function getDraftSetPreview(cid) {
  const d = dict();
  const role = getCarDef(cid).role;
  let shooters = 0;
  let synergies = 0;
  let econSustain = 0;
  for (const c of run.cars) {
    const r = getCarDef(c.id).role;
    if (r === 'shooter') shooters++;
    else if (r === 'synergy') synergies++;
    else if (r === 'econ' || r === 'sustain') econSustain++;
  }
  if (role === 'shooter') {
    const next = shooters + 1;
    if (next === 2) return { text: d.draftSetReadyFmt(d.setBonuses.salvo(1)), ready: true };
    if (next === 4) return { text: d.draftSetReadyFmt(d.setBonuses.salvo(2)), ready: true };
  } else if (role === 'synergy' && synergies === 1) {
    return { text: d.draftSetReadyFmt(d.setBonuses.conduit), ready: true };
  } else if ((role === 'econ' || role === 'sustain') && econSustain === 1) {
    return { text: d.draftSetReadyFmt(d.setBonuses.caravan), ready: true };
  }
  return null;
}

const SUPPLY_CRATE_SVG = `<svg class="supply-emblem" viewBox="0 0 64 64" fill="none" aria-hidden="true">
  <rect x="11" y="21" width="42" height="31" rx="5" fill="#1d4d38" stroke="#6ce8a8" stroke-width="2.5"/>
  <rect x="8" y="15" width="48" height="10" rx="3" fill="#2c6f52" stroke="#ffe07a" stroke-width="2.2"/>
  <path d="M26 15v37M38 15v37" stroke="#f0c458" stroke-width="2.4" opacity="0.85"/>
  <circle cx="32" cy="36" r="9.5" fill="#142d22" stroke="#ffe07a" stroke-width="2.2"/>
  <path d="M32 29l2.1 4.9 4.9 2.1-4.9 2.1L32 43l-2.1-4.9L25 36l4.9-2.1L32 29z" fill="#ffe680"/>
</svg>`;

function renderDraftCards() {
  const d = dict();
  const isFull = run.cars.length >= MAX_CARS;
  const supply = getSupplyBonus();
  const upgradableFullCount = isFull ? getUpgradableFullTrainIds().length : 0;

  draftSub.classList.toggle('hidden', !isFull);
  draftSub.textContent = isFull ? d.draftFullSub : '';

  const choices = run.draftChoices.length ? run.draftChoices : computeDraftChoices();
  const hasSupplyCard = choices.includes(SUPPLY_DRAFT_ID);
  draftCards.classList.toggle('draft-grid--two', choices.length === 2);
  draftCards.innerHTML = '';

  choices.forEach((cid, i) => {
    if (cid === SUPPLY_DRAFT_ID) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'ticket-card is-supply-card';
      card.innerHTML = `
        <div class="ticket-head">
          <span class="card-key-num hide-sm">${i + 1}</span>
          <span></span>
          <span class="draft-tag draft-tag--supply">${d.draftSupplyCardTag}</span>
        </div>
        <div class="portrait-frame portrait-frame--ticket portrait-frame--supply">
          ${SUPPLY_CRATE_SVG}
        </div>
        <div class="ticket-body">
          <div class="ticket-name">${d.draftSupplyCardName}</div>
          <div class="draft-stat">${d.draftSupplyCardStatFmt(formatNum(supply.gold), supply.steam)}</div>
          <span class="draft-badge draft-badge--supply">${d.draftSupplyCardBadge}</span>
        </div>
      `;
      card.addEventListener('click', claimStationSupply);
      draftCards.appendChild(card);
      return;
    }

    const hasLv1Match = run.cars.some((c) => c.id === cid && c.tier === 1);
    const hasLv2Match = isFull && !hasLv1Match && run.cars.some((c) => c.id === cid && c.tier === 2);
    const ownedCount = run.cars.filter((c) => c.id === cid).length;
    const setPrev = !isFull ? getDraftSetPreview(cid) : null;
    const convertsToSupply = isFull && !hasLv1Match && !hasLv2Match;
    const badgeHtml = convertsToSupply
      ? `<span class="draft-badge draft-badge--supply">+✦${formatNum(supply.gold)}</span>`
      : hasLv1Match
      ? `<span class="draft-badge draft-badge--merge">${d.draftMergeHint}</span>`
      : hasLv2Match
      ? `<span class="draft-badge draft-badge--promote">${d.draftPromoteHint}</span>`
      : setPrev
      ? `<span class="draft-badge draft-badge--set">${setPrev.text}</span>`
      : '';

    const card = document.createElement('button');
    card.type = 'button';
    card.className = `ticket-card${hasLv1Match ? ' is-mergeable' : ''}${hasLv2Match ? ' is-mergeable is-promote' : ''}${convertsToSupply ? ' is-supply-fallback' : ''}`;
    card.innerHTML = `
      <div class="ticket-head">
        <span class="card-key-num hide-sm">${i + 1}</span>
        ${ownedCount > 0 ? `<span class="ticket-owned">${d.draftOwnedFmt(ownedCount)}</span>` : '<span></span>'}
        <span class="draft-tag">${d.cars[cid].tag}</span>
      </div>
      <div class="portrait-frame portrait-frame--ticket">
        <img class="portrait-img" src="${thumbs.cars[cid] || ''}" alt="${d.cars[cid].name}" />
      </div>
      <div class="ticket-body">
        <div class="ticket-name">${d.cars[cid].name}</div>
        <div class="draft-stat">${d.cars[cid].stat || d.cars[cid].short}</div>
        ${badgeHtml}
      </div>
    `;
    card.addEventListener('click', () => pickDraftCar(cid));
    draftCards.appendChild(card);
  });

  if (padDraftIdx >= choices.length) padDraftIdx = Math.max(0, choices.length - 1);

  const canRerollNow = run.rerollsLeft > 0 && (!isFull || upgradableFullCount > 3);
  btnReroll.classList.toggle('hidden', !canRerollNow);
  btnReroll.textContent = `↻ ${d.btnRerollFmt(run.rerollsLeft)}`;
  btnDraftSupply.classList.toggle('hidden', hasSupplyCard);
  btnDraftSupply.textContent = `✦ ${d.draftSkipSupplyFmt(formatNum(supply.gold), supply.steam)}`;
  btnDraftPeek.textContent = draftPeeking ? `▾ ${d.draftShowTickets}` : `◎ ${d.draftPeekTrain}`;
  draftOverlay.classList.toggle('is-peeking', draftPeeking);
  syncAutoGoCheckboxes();
  syncDraftFooterVisibility();
  updateHud();
  if (inputMode === 'gamepad' && run.phase === 'draft' && !draftEditingYard) ensurePadFocus();
}

function proceedAfterDraft() {
  if (run.cars.length >= 2 && !save.settings.autoGo) {
    enterPitStop();
  } else if (run.station % 3 === 0) {
    openTrackFork();
  } else {
    setupStation(run.station + 1);
  }
}

function claimStationSupply() {
  audio.unlock();
  const d = dict();
  const supply = getSupplyBonus();
  save.gold += supply.gold;
  run.runGold += supply.gold;
  run.steam = Math.min(run.maxSteam, run.steam + supply.steam);
  run.runDmgMult += 0.08;
  persistSave(save);
  audio.playChest();
  showToast(d.toastSupplyFmt(formatNum(supply.gold), supply.steam));

  run.lastWasSupply = true;
  draftPeeking = false;
  draftEditingYard = false;
  selectedCarIdx = -1;
  cancelActiveDrag();
  draftOverlay.classList.add('hidden');
  updateHud();
  proceedAfterDraft();
}

function pickDraftCar(cid) {
  if (cid === SUPPLY_DRAFT_ID) {
    claimStationSupply();
    return;
  }
  audio.unlock();
  const d = dict();
  run.lastWasSupply = false;
  draftPeeking = false;
  draftEditingYard = false;
  selectedCarIdx = -1;
  cancelActiveDrag();

  if (run.cars.length >= MAX_CARS) {
    const existingLv1 = run.cars.findIndex((c) => c.id === cid && c.tier === 1);
    if (existingLv1 >= 0) {
      run.cars.push({ id: cid, tier: 1 });
      run.carTimers.push(0.45);
      mergeCars(existingLv1, run.cars.length - 1);
    } else {
      const existingLv2 = run.cars.findIndex((c) => c.id === cid && c.tier === 2);
      if (existingLv2 >= 0) {
        const targetCar = run.cars[existingLv2];
        targetCar.tier = 3;
        run.runMerges += 1;
        save.stats.merges += 1;
        recordCarDex(cid, 3);
        persistSave(save);
        run.lastAddedCarId = cid;
        syncTrainVisuals();
        runAutoAutomation();
        const burstIdx = run.cars.indexOf(targetCar);
        stage.spawnMergeBurst(burstIdx >= 0 ? burstIdx : existingLv2, 3);
        audio.playMerge(3);
        showToast(d.toastMergeFmt(d.cars[cid]?.name || cid, 3));
        renderConsistStrip();
        checkAchievements();
        draftOverlay.classList.add('hidden');
        proceedAfterDraft();
        return;
      }
      // Never softlock at max cap — seamlessly convert to Station Supply Bonus!
      claimStationSupply();
      return;
    }
  } else {
    run.cars.push({ id: cid, tier: 1 });
    run.carTimers.push(0.45);
    recordCarDex(cid, 1);
    audio.playUiClick();
  }

  run.lastAddedCarId = cid;
  syncTrainVisuals();
  runAutoAutomation();
  renderConsistStrip();
  checkAchievements();
  draftOverlay.classList.add('hidden');
  proceedAfterDraft();
}

function openStationDraft() {
  selectedCarIdx = -1;
  cancelActiveDrag();
  stage.clearTrackFork();

  // If train is at 24-car cap with all cars Lv.3 (zero upgradable cars & zero merge pairs on board) ->
  // automatically grant Station Supplies & cruise straight ahead so players can relax and enjoy their finished consist!
  const choices = computeDraftChoices();
  const isFull = run.cars.length >= MAX_CARS;
  const anyChoiceUsable =
    !isFull || choices.some((cid) => cid !== SUPPLY_DRAFT_ID && run.cars.some((c) => c.id === cid && c.tier < 3));
  if (isFull && !anyChoiceUsable && countAllMergePairs() === 0) {
    const supply = getSupplyBonus();
    save.gold += supply.gold;
    run.runGold += supply.gold;
    run.steam = Math.min(run.maxSteam, run.steam + supply.steam);
    run.runDmgMult += 0.08;
    persistSave(save);
    audio.playChest();
    showToast(dict().toastAutoSupplyFmt(run.station, formatNum(supply.gold), supply.steam));
    if (run.station % 3 === 0) openTrackFork();
    else setupStation(run.station + 1);
    return;
  }

  run.phase = 'draft';
  draftPeeking = false;
  draftEditingYard = false;
  hideCarTooltip();
  stage.clearTrackEntities();
  run.draftChoices = choices;
  forkOverlay.classList.add('hidden');
  depotOverlay.classList.add('hidden');
  summaryOverlay.classList.add('hidden');
  btnPause.classList.add('hidden');
  stage.setCameraMode('draft');
  padDraftIdx = 0;
  renderDraftCards();
  draftOverlay.classList.remove('hidden');
  renderConsistStrip();
  updateHud();
  syncStageSafeBand();
  if (inputMode === 'gamepad') ensurePadFocus();
}

function enterPitStop() {
  const d = dict();
  run.phase = 'pitstop';
  padYardIdx = 0;
  hideCarTooltip();
  stage.setCameraMode('pitstop');
  btnPause.classList.add('hidden');
  pitstopTitle.textContent = run.lastWasSupply
    ? d.pitstopSupplyTitle
    : d.pitstopTitleFmt(d.cars[run.lastAddedCarId]?.name || '');
  btnResumeGo.textContent = `▶ ${d.btnGoNextFmt(run.station + 1)}`;
  syncAutoGoCheckboxes();
  renderConsistStrip();
  updateHud();
  window.requestAnimationFrame(() => {
    yardBoard.scrollTop = 0;
    yardTrackScroll.scrollLeft = yardTrackScroll.scrollWidth;
    if (inputMode === 'gamepad') ensurePadFocus();
  });
}

function renderSummary() {
  const d = dict();
  const biome = getBiomeForStation(run.station);
  const archChip = d.gateArch?.[run.gateArch?.id] || '';
  const eType = run.enemyType || 'gate';
  const gateName =
    eType !== 'gate'
      ? d.enemyLabels?.[eType] || d.gateNormal
      : run.station % 3 === 0
      ? d.gateBoss
      : archChip
      ? `${d.gateNormal} · ${archChip}`
      : d.gateNormal;
  const aff = computeDepotAffordability();

  const rawBiomeName = d.biomes[biome.id] || biome.id;
  const displayBiome = biome.cycle > 0 && d.miragePrefixFmt ? d.miragePrefixFmt(rawBiomeName, biome.cycle) : rawBiomeName;
  summaryTitle.textContent = d.summaryTitleFmt(run.station, displayBiome);
  summaryCause.textContent = d.summaryCauseFmt(run.station, gateName);
  summaryStats.innerHTML = `
    <div class="sum-stat"><span>${d.summaryStatGold}</span><strong>✦ ${formatNum(run.runGold)}</strong></div>
    <div class="sum-stat"><span>${d.summaryStatMerges}</span><strong>${run.runMerges}</strong></div>
    <div class="sum-stat"><span>${d.summaryStatTier}</span><strong>Lv.${run.runMaxTier}</strong></div>
    <div class="sum-stat"><span>${d.summaryStatFever}</span><strong>${run.runFevers}</strong></div>
  `;
  btnSummaryDepot.textContent = `▶ ${d.summaryBtnDepotFmt(aff.total)}`;
  btnSummaryRetry.textContent = `↻ ${d.summaryBtnRetry}`;
}

function showRunSummary() {
  run.phase = 'summary';
  run.hasEndedRun = true;
  run.recoilActive = false;
  run.recoilSpeed = 0;
  draftPeeking = false;
  draftEditingYard = false;
  selectedCarIdx = -1;
  cancelActiveDrag();
  stage.resetTrainRecoil();
  stage.clearTrackEntities();
  stage.clearTrackFork();
  stage.setFever(false);
  draftOverlay.classList.add('hidden');
  forkOverlay.classList.add('hidden');
  depotOverlay.classList.add('hidden');
  btnPause.classList.add('hidden');
  btnSpeed.classList.add('hidden');
  stage.setCameraMode('rolling');
  checkAchievements();
  persistSave(save);
  padSummaryIdx = 0;
  renderSummary();
  updateHud();
  summaryOverlay.classList.remove('hidden');
  if (inputMode === 'gamepad') ensurePadFocus();
}

function endRunToDepot() {
  const d = dict();
  run.phase = 'depot';
  run.hasEndedRun = true;
  run.recoilActive = false;
  run.recoilSpeed = 0;
  draftPeeking = false;
  draftEditingYard = false;
  selectedCarIdx = -1;
  padDepotZone = 'grid';
  padDepotIdx = -1;
  cancelActiveDrag();
  stage.resetTrainRecoil();
  stage.clearTrackEntities();
  stage.clearTrackFork();
  stage.setFever(false);
  summaryOverlay.classList.add('hidden');
  draftOverlay.classList.add('hidden');
  forkOverlay.classList.add('hidden');
  btnPause.classList.add('hidden');
  btnSpeed.classList.add('hidden');
  stage.setCameraMode('rolling');
  checkAchievements();
  persistSave(save);
  depotTitle.textContent = d.depotEndTitleFmt(run.station);
  depotSub.textContent = d.depotEndSubFmt(formatNum(run.runGold), run.runMerges);
  depotSub.classList.remove('hidden');
  depotOverlay.classList.remove('hidden');
  renderDepot();
  updateHud();
  if (inputMode === 'gamepad') ensurePadFocus();
}

function setMenuTab(tab) {
  if (!['guide', 'settings', 'changelog'].includes(tab)) return;
  menuTab = tab;
  for (const btn of menuDialog.querySelectorAll('.tab-btn')) {
    const active = btn.dataset.mtab === menuTab;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  }
  for (const panelId of ['guide', 'settings', 'changelog']) {
    document.getElementById(`panel-${panelId}`)?.classList.toggle('hidden', panelId !== menuTab);
  }
  if (menuDialogBody) menuDialogBody.scrollTop = 0;
  if (inputMode === 'gamepad' && menuDialog.open) ensurePadFocus();
}

function renderChangelog() {
  const d = dict();
  if (!changelogEntry) return;
  const bullets = (d.changelogBullets || []).map((b) => `<li>${b}</li>`).join('');
  changelogEntry.innerHTML = `
    <div class="changelog-head">
      <span class="changelog-ver">${d.changelogVersion}</span>
      <time class="changelog-date" datetime="${d.changelogDate}">${d.changelogDate}</time>
      <span class="changelog-heading">${d.changelogHeading}</span>
    </div>
    <ul class="changelog-bullets">${bullets}</ul>
  `;
}

// Localization Application
function applyLocalization() {
  clearToast();
  const d = dict();
  document.documentElement.lang = lang;
  document.title = d.pageTitle;

  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set('lbl-back-hub', d.backHub);
  set('lbl-back-home', d.btnEndRun);
  set('lbl-steam', d.steamLabel);
  document.querySelector('.fever-inline')?.setAttribute('title', d.feverLabel);
  set('fork-title', d.forkTitle);
  forkOverlay.setAttribute('aria-label', d.ariaFork);
  summaryOverlay.setAttribute('aria-label', d.ariaSummary);
  set('lbl-cabinet', d.btnCabinet);
  set('lbl-pause', run.phase === 'paused' ? d.btnResume : d.btnPause);
  set('btn-lang', d.langBtn);
  set('draft-title', d.draftTitle);
  set('lbl-opt-lang', d.optLang);
  set('lbl-opt-autogo', d.optAutoGo);
  set('lbl-opt-automerge', d.optAutoMerge);
  set('lbl-opt-autosort', d.optAutoSort);
  set('lbl-opt-bgm', d.optBgm);
  set('lbl-opt-bgm-vol', d.optBgmVol);
  set('lbl-opt-sfx', d.optSfx);
  set('lbl-opt-sfx-vol', d.optSfxVol);
  set('lbl-opt-chug', d.optChug);
  set('lbl-opt-reduced', d.optReducedMotion);
  set('mtab-guide', d.menuTabGuide);
  set('mtab-settings', d.menuTabSettings);
  set('mtab-changelog', d.menuTabChangelog);
  set('dialog-hub-link', d.dialogHubLink);
  set('btn-menu-close-footer', d.btnClose);
  set('changelog-links-title', d.feedbackTitle);
  set('changelog-feedback-lead', d.feedbackLead);
  set('link-github-repo', d.linkGithubRepo);
  set('link-github-issues', d.linkGithubIssues);
  if (run.phase === 'depot') {
    if (run.hasEndedRun) {
      set('depot-title', d.depotEndTitleFmt(run.station));
      set('depot-sub', d.depotEndSubFmt(formatNum(run.runGold), run.runMerges));
      depotSub.classList.remove('hidden');
    } else {
      set('depot-title', d.depotTitleIdle);
      depotSub.classList.add('hidden');
    }
  }
  canvas.setAttribute('aria-label', d.ariaCanvas);
  draftOverlay.setAttribute('aria-label', d.ariaDraft);
  depotOverlay.setAttribute('aria-label', d.ariaDepot);
  linkBackHub.setAttribute('title', d.titleHub);
  btnBackHome.setAttribute('title', d.titleBackHome);
  btnBackHome.setAttribute('aria-label', d.titleBackHome);
  btnSpeed.setAttribute('title', d.titleSpeed);
  btnPause.setAttribute('title', d.titlePause);
  btnPause.setAttribute('aria-label', run.phase === 'paused' ? d.btnResume : d.btnPause);
  document.getElementById('btn-cabinet')?.setAttribute('aria-label', d.btnCabinet);
  document.getElementById('btn-cabinet')?.setAttribute('title', d.btnCabinet);
  document.getElementById('btn-mute')?.setAttribute('aria-label', d.titleMute);
  document.getElementById('btn-mute')?.setAttribute('title', d.titleMute);
  document.getElementById('btn-menu')?.setAttribute('aria-label', d.titleMenu);
  document.getElementById('btn-menu')?.setAttribute('title', d.titleMenu);
  document.getElementById('btn-lang')?.setAttribute('title', d.titleLang);
  for (const cb of document.querySelectorAll('.close-btn')) cb.setAttribute('aria-label', d.btnClose);
  set('lbl-dtab-upgrades', d.depotTabUpgrades);
  set('lbl-dtab-cars', d.depotTabCars);
  set('lbl-dtab-locos', d.depotTabLocos);
  set('btn-depart', `▶ ${d.btnDepart}`);
  set('cabinet-title', d.cabinetTitle);
  set('ctab-dex', d.tabCarDex);
  set('ctab-locos', d.tabLocoDex);
  set('ctab-ach', d.tabAchievements);
  set('menu-title', d.menuTitle);
  set('menu-intro', d.menuIntro);
  set('btn-reset-ask', d.btnReset);
  set('reset-confirm-text', d.resetConfirm);
  set('btn-reset-cancel', d.btnCancel);
  set('btn-reset-yes', d.btnConfirmReset);

  const list = document.getElementById('menu-controls-list');
  list.innerHTML = (inputMode === 'gamepad' ? d.menuControlsPad : d.menuControls).map((line) => `<li>${line}</li>`).join('');
  renderChangelog();
  syncInputModeUI();

  muteIcon.innerHTML = save.settings.muted ? AUDIO_OFF : AUDIO_ON;
  syncSettingsControls();

  updateHud();
  renderConsistStrip();
  renderDepot();
  if (run.phase === 'draft') renderDraftCards();
  if (run.phase === 'fork') renderTrackFork();
  if (run.phase === 'summary') renderSummary();
  if (run.phase === 'pitstop') {
    pitstopTitle.textContent = run.lastWasSupply
      ? d.pitstopSupplyTitle
      : d.pitstopTitleFmt(d.cars[run.lastAddedCarId]?.name || '');
    btnResumeGo.textContent = `▶ ${d.btnGoNextFmt(run.station + 1)}`;
  } else if (run.phase === 'paused') {
    pitstopTitle.textContent = d.pitstopPausedTitle;
    btnResumeGo.textContent = `▶ ${d.btnGoResume}`;
  } else if (run.phase === 'draft' && draftEditingYard) {
    pitstopTitle.textContent = d.pitstopDraftYardTitle;
    btnResumeGo.textContent = draftPeeking ? `▾ ${d.btnBackToDraft}` : `▾ ${d.btnCloseYard}`;
  }
  if (cabinetDialog.open) renderCabinet();
  if (inputMode === 'gamepad') ensurePadFocus();
}

function setExplicitLang(nextLang) {
  if (!isValidLang(nextLang)) return;
  lang = nextLang;
  hasExplicitLang = true;
  saveCurrentSettings({ persistLang: true });
  applyLocalization();
}

function cycleLang() {
  audio.unlock();
  audio.playUiClick();
  const next = LANG_ORDER[(LANG_ORDER.indexOf(lang) + 1) % LANG_ORDER.length];
  setExplicitLang(next);
}

// Button Wiring
document.getElementById('btn-depart').addEventListener('click', startNewRun);
btnSummaryDepot.addEventListener('click', () => {
  audio.unlock();
  audio.playUiClick();
  endRunToDepot();
});
btnSummaryRetry.addEventListener('click', startNewRun);
document.getElementById('btn-lang').addEventListener('click', cycleLang);
setLangSelect?.addEventListener('change', () => {
  audio.unlock();
  audio.playUiClick();
  setExplicitLang(setLangSelect.value);
});

// Convert vertical mouse wheel over horizontal track strip into smooth horizontal scroll!
yardTrackScroll.addEventListener(
  'wheel',
  (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && yardTrackScroll.scrollWidth > yardTrackScroll.clientWidth) {
      e.preventDefault();
      yardTrackScroll.scrollLeft += e.deltaY;
    }
  },
  { passive: false }
);

btnReroll.addEventListener('click', () => {
  if (run.phase !== 'draft' || run.rerollsLeft <= 0 || btnReroll.classList.contains('hidden')) return;
  audio.unlock();
  run.rerollsLeft -= 1;
  audio.playUiClick();
  rollDraftChoices();
});

btnDraftMerge.addEventListener('click', performQuickMergeAll);
btnDraftSupply.addEventListener('click', claimStationSupply);
function isCompactDraftViewport() {
  return window.innerHeight < 680;
}

function syncDraftControls() {
  const d = dict();
  draftOverlay.classList.toggle('is-peeking', draftPeeking);
  stage.setCameraMode(draftPeeking ? 'pitstop' : 'draft');
  btnDraftPeek.textContent = draftPeeking ? `▾ ${d.draftShowTickets}` : `◎ ${d.draftPeekTrain}`;
  if (run.phase === 'draft' && draftEditingYard) {
    pitstopTitle.textContent = d.pitstopDraftYardTitle;
    btnResumeGo.textContent = draftPeeking ? `▾ ${d.btnBackToDraft}` : `▾ ${d.btnCloseYard}`;
  }
  const padLegendYardEl = document.getElementById('pad-legend-yard');
  if (padLegendYardEl) {
    padLegendYardEl.textContent = run.phase === 'draft' && draftEditingYard ? d.padLegendYardDraft : d.padLegendYard;
  }
}

function setDraftYardEditing(open) {
  draftEditingYard = !!open;
  hideCarTooltip();
  if (draftEditingYard) {
    padYardIdx = 0;
    if (isCompactDraftViewport()) draftPeeking = true;
    syncDraftControls();
    renderConsistStrip();
    updateHud();
  } else {
    selectedCarIdx = -1;
    stage.setDraggedCar(-1);
    draftPeeking = false;
    syncDraftControls();
    renderDraftCards();
    renderConsistStrip();
    updateHud();
  }
  window.requestAnimationFrame(() => {
    syncStageSafeBand();
    if (draftEditingYard) {
      yardBoard.scrollTop = 0;
      yardTrackScroll.scrollLeft = yardTrackScroll.scrollWidth;
    }
    if (inputMode === 'gamepad') ensurePadFocus();
  });
}

btnDraftPeek.addEventListener('click', () => {
  audio.unlock();
  audio.playUiClick();
  hideCarTooltip();
  if (draftPeeking && draftEditingYard && isCompactDraftViewport()) {
    setDraftYardEditing(false);
    return;
  }
  draftPeeking = !draftPeeking;
  if (!draftPeeking && run.phase === 'draft') renderDraftCards();
  syncDraftControls();
  window.requestAnimationFrame(syncStageSafeBand);
});
btnQuickMerge.addEventListener('click', performQuickMergeAll);
btnTrackMerge.addEventListener('click', performQuickMergeAll);
btnSmartSort.addEventListener('click', () => smartSortTrain(false));
btnOpenYard.addEventListener('click', () => {
  audio.unlock();
  audio.playUiClick();
  if (run.phase === 'rolling') {
    btnPause.click();
  } else if (run.phase === 'draft') {
    setDraftYardEditing(true);
  }
});
btnBackHome.addEventListener('click', () => {
  if (run.phase === 'depot') return;
  audio.unlock();
  audio.playUiClick();
  endRunToDepot();
});
btnMenuEndRun.addEventListener('click', () => {
  if (run.phase === 'depot') return;
  audio.unlock();
  audio.playUiClick();
  menuDialog.close();
  endRunToDepot();
});

btnSelLeft.addEventListener('click', () => {
  // Visual LEFT = toward Tail (higher index)
  if (selectedCarIdx >= 0 && selectedCarIdx < run.cars.length - 1) moveCar(selectedCarIdx, selectedCarIdx + 1);
});
btnSelRight.addEventListener('click', () => {
  // Visual RIGHT = toward Engine (lower index)
  if (selectedCarIdx > 0) moveCar(selectedCarIdx, selectedCarIdx - 1);
});
btnSelMerge.addEventListener('click', () => {
  if (selectedCarIdx < 0) return;
  const partner = findMergePartnerFor(selectedCarIdx);
  if (partner >= 0) {
    stage.setDraggedCar(-1);
    mergeCars(selectedCarIdx, partner);
  }
});
btnSelDetach.addEventListener('click', () => {
  if (selectedCarIdx < 0 || selectedCarIdx >= run.cars.length) return;
  audio.unlock();
  const [removed] = run.cars.splice(selectedCarIdx, 1);
  run.carTimers.splice(selectedCarIdx, 1);
  const refund = getDetachRefund(removed);
  save.gold += refund;
  run.runGold += refund;
  persistSave(save);
  selectedCarIdx = -1;
  stage.setDraggedCar(-1);
  syncTrainVisuals();
  if ((save.upgrades.smartSort || 0) >= 1 && save.settings.autoSort && run.cars.length >= 2) {
    smartSortTrain(true);
  }
  renderConsistStrip();
  if (run.phase === 'draft') renderDraftCards();
  audio.playChest();
  showToast(dict().toastDetachFmt(dict().cars[removed.id].name, formatNum(refund)));
});
btnSelCancel.addEventListener('click', () => {
  selectedCarIdx = -1;
  stage.setDraggedCar(-1);
  renderConsistStrip();
});

btnResumeGo.addEventListener('click', () => {
  audio.unlock();
  if (run.phase === 'draft' && draftEditingYard) {
    audio.playUiClick();
    setDraftYardEditing(false);
    return;
  }
  audio.playWhistle();
  if (run.phase === 'pitstop') {
    if (run.station % 3 === 0) openTrackFork();
    else setupStation(run.station + 1);
  } else if (run.phase === 'paused') {
    run.phase = 'rolling';
    selectedCarIdx = -1;
    hideCarTooltip();
    stage.setDraggedCar(-1);
    lblPause.textContent = dict().btnPause;
    btnPause.setAttribute('aria-label', dict().btnPause);
    stage.setCameraMode('rolling');
    renderConsistStrip();
    updateHud();
    if (inputMode === 'gamepad') clearPadFocus();
  }
});

btnPause.addEventListener('click', () => {
  const d = dict();
  if (run.phase === 'rolling') {
    run.phase = 'paused';
    padYardIdx = 0;
    hideCarTooltip();
    lblPause.textContent = d.btnResume;
    btnPause.setAttribute('aria-label', d.btnResume);
    stage.setCameraMode('pitstop');
    pitstopTitle.textContent = d.pitstopPausedTitle;
    btnResumeGo.textContent = `▶ ${d.btnGoResume}`;
    syncAutoGoCheckboxes();
    renderConsistStrip();
    updateHud();
    window.requestAnimationFrame(() => {
      yardBoard.scrollTop = 0;
      yardTrackScroll.scrollLeft = yardTrackScroll.scrollWidth;
      if (inputMode === 'gamepad') ensurePadFocus();
    });
  } else if (run.phase === 'paused') {
    btnResumeGo.click();
  }
});

btnSpeed.addEventListener('click', () => {
  audio.unlock();
  const cur = save.settings.speedMult || 1;
  const idx = SPEEDS.indexOf(cur);
  save.settings.speedMult = idx >= 0 ? SPEEDS[(idx + 1) % SPEEDS.length] : SPEEDS[1];
  saveCurrentSettings();
  audio.playUiClick();
  updateHud();
});

// Sync all Settings toggles & sliders (never locks language inheritance!)
chkAutoGoMenu.addEventListener('change', () => setAutoGo(chkAutoGoMenu.checked));
chkAutoMergeMenu.addEventListener('change', () => setAutoMerge(chkAutoMergeMenu.checked));
chkAutoSortMenu.addEventListener('change', () => setAutoSort(chkAutoSortMenu.checked));

chkBgm.addEventListener('change', () => {
  save.settings.bgm = chkBgm.checked;
  audio.setBgm(save.settings.bgm);
  saveCurrentSettings();
});

rngBgmVol?.addEventListener('input', () => {
  audio.unlock();
  const pct = Math.max(0, Math.min(100, Number(rngBgmVol.value) || 0));
  save.settings.bgmVolume = pct / 100;
  if (valBgmVol) valBgmVol.textContent = `${pct}%`;
  audio.setBgmVolume(save.settings.bgmVolume);
  saveCurrentSettings();
});

chkSfx?.addEventListener('change', () => {
  audio.unlock();
  save.settings.sfx = chkSfx.checked;
  audio.setSfx(save.settings.sfx);
  saveCurrentSettings();
});

rngSfxVol?.addEventListener('input', () => {
  audio.unlock();
  const pct = Math.max(0, Math.min(100, Number(rngSfxVol.value) || 0));
  save.settings.sfxVolume = pct / 100;
  if (valSfxVol) valSfxVol.textContent = `${pct}%`;
  audio.setSfxVolume(save.settings.sfxVolume);
  saveCurrentSettings();
});

chkChug.addEventListener('change', () => {
  save.settings.chug = chkChug.checked;
  audio.setChug(save.settings.chug);
  saveCurrentSettings();
});

chkReducedMotion?.addEventListener('change', () => {
  save.settings.reducedMotion = chkReducedMotion.checked;
  applyReducedMotion(save.settings.reducedMotion);
  saveCurrentSettings();
});

document.getElementById('btn-mute').addEventListener('click', () => {
  audio.unlock();
  save.settings.muted = !save.settings.muted;
  audio.setMuted(save.settings.muted);
  muteIcon.innerHTML = save.settings.muted ? AUDIO_OFF : AUDIO_ON;
  saveCurrentSettings();
});

for (const btn of depotOverlay.querySelectorAll('.tab-btn')) {
  btn.addEventListener('click', () => {
    depotTab = btn.dataset.dtab;
    audio.playUiClick();
    renderDepot();
  });
}

document.getElementById('btn-cabinet').addEventListener('click', () => {
  audio.unlock();
  audio.playUiClick();
  hideCarTooltip();
  renderCabinet();
  if (!('commandForElement' in HTMLButtonElement.prototype) && !cabinetDialog.open) {
    cabinetDialog.showModal();
  }
  window.requestAnimationFrame(() => {
    cabinetBody.scrollTop = 0;
  });
});
for (const btn of cabinetDialog.querySelectorAll('.tab-btn')) {
  btn.addEventListener('click', () => {
    cabinetTab = btn.dataset.ctab;
    audio.playUiClick();
    renderCabinet();
    cabinetBody.scrollTop = 0;
  });
}

document.getElementById('btn-menu').addEventListener('click', () => {
  audio.unlock();
  audio.playUiClick();
  hideCarTooltip();
  syncSettingsControls();
  resetConfirmBox.classList.add('hidden');
  if (!('commandForElement' in HTMLButtonElement.prototype) && !menuDialog.open) {
    menuDialog.showModal();
  }
  window.requestAnimationFrame(() => {
    if (menuDialogBody) menuDialogBody.scrollTop = 0;
  });
});
for (const btn of menuDialog.querySelectorAll('.tab-btn')) {
  btn.addEventListener('click', () => {
    audio.playUiClick();
    setMenuTab(btn.dataset.mtab);
  });
}

document.getElementById('btn-reset-ask').addEventListener('click', () => {
  resetConfirmBox.classList.remove('hidden');
  resetConfirmBox.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  if (inputMode === 'gamepad') setPadFocus(document.getElementById('btn-reset-cancel'));
});
document.getElementById('btn-reset-cancel').addEventListener('click', () => {
  resetConfirmBox.classList.add('hidden');
  if (inputMode === 'gamepad') setPadFocus(document.getElementById('btn-reset-ask'));
});
document.getElementById('btn-reset-yes').addEventListener('click', () => {
  save = clearSave(save.settings);
  applyAudioSettings();
  applyReducedMotion(save.settings.reducedMotion);
  audio.setScale(getBiomeForStation(1).scale);
  run.cars = [];
  run.carTimers = [];
  run.station = 1;
  run.enemyType = 'gate';
  run.gateArch = GATE_ARCHETYPES.standard;
  run.bonusMaxSteam = 0;
  run.maxSteam = getMaxSteam();
  run.steam = run.maxSteam;
  run.gateMaxHp = getGateHp(1);
  run.gateHp = run.gateMaxHp;
  run.gateFrosted = false;
  run.gateMeltPct = 0;
  run.gateKnockbackCount = 0;
  run.gateRamCount = 0;
  run.colossusShieldActive = false;
  run.runGold = 0;
  run.runMerges = 0;
  run.runFevers = 0;
  run.runMaxTier = 1;
  run.recoilActive = false;
  run.recoilSpeed = 0;
  run.phase = 'depot';
  run.hasEndedRun = false;
  run.draftChoices = [];
  run.forkChoices = [];
  run.runDmgMult = 1.0;
  run.runRateMult = 1.0;
  run.vaultBuffLeft = 0;
  run.feverCharge = 0;
  run.feverActive = false;
  draftPeeking = false;
  draftEditingYard = false;
  selectedCarIdx = -1;
  padDepotZone = 'grid';
  padDepotIdx = -1;
  cancelActiveDrag();
  stage.resetTrainRecoil();
  stage.setLocomotive('crimson');
  stage.setFever(false);
  stage.setCameraMode('rolling');
  stage.clearTrackEntities();
  stage.clearTrackFork(false);
  stage.applyBiome(1, true);
  syncTrainVisuals();
  summaryOverlay.classList.add('hidden');
  draftOverlay.classList.add('hidden');
  forkOverlay.classList.add('hidden');
  btnPause.classList.add('hidden');
  btnSpeed.classList.add('hidden');
  depotOverlay.classList.remove('hidden');
  resetConfirmBox.classList.add('hidden');
  menuDialog.close();
  applyLocalization();
  showToast(dict().resetDone);
});

// Native Dialog returnValue reset + Safari closedby="any" fallback
for (const dlg of [cabinetDialog, menuDialog]) {
  dlg.addEventListener('close', () => {
    dlg.returnValue = '';
    if (inputMode === 'gamepad') ensurePadFocus();
  });
}
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, d) => {
    const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dlg of document.querySelectorAll('dialog[closedby="any"]')) {
    let downOut = false;
    dlg.addEventListener('pointerdown', (e) => { downOut = outside(e, dlg); });
    dlg.addEventListener('pointerup', (e) => { if (downOut && outside(e, dlg)) dlg.close(); });
  }
}

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (cabinetDialog.open || menuDialog.open) return;
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'm' || e.key === 'M') {
    document.getElementById('btn-mute').click();
  } else if (run.phase === 'fork' && ['1', '2'].includes(e.key)) {
    const cards = forkCards.querySelectorAll('.fork-card');
    cards[Number(e.key) - 1]?.click();
  } else if (run.phase === 'draft' && !draftPeeking && ['1', '2', '3'].includes(e.key)) {
    const cards = draftCards.querySelectorAll('.ticket-card');
    cards[Number(e.key) - 1]?.click();
  } else if (e.code === 'Space') {
    if (e.target instanceof Element && e.target.closest('button, input, a, select, textarea, label')) {
      return;
    }
    e.preventDefault();
    if (run.phase === 'depot') startNewRun();
    else if (run.phase === 'summary') endRunToDepot();
    else if (run.phase === 'draft' && draftEditingYard) setDraftYardEditing(false);
    else if (run.phase === 'pitstop' || run.phase === 'paused') btnResumeGo.click();
    else if (run.phase === 'rolling') btnPause.click();
  }
});

// Console-Grade Gamepad Support & Auto Input-Mode Switching ('kbm' <-> 'gamepad'):
// - Automatically switches on-screen hints, badges & Menu Guide between KB/M and Gamepad on live input!
// - Renders an unmistakable cyan-gold `.is-pad-focus` cursor + `A` pill across EVERY screen & dialog,
//   auto-scrolls lists/Yard track, and lifts focused 3D cars so you ALWAYS see exactly what is selected!
let inputMode = 'kbm';
let padFocusEl = null;
let padDepotZone = 'grid'; // 'tabs' | 'grid' | 'depart'
let padDepotIdx = -1;
let padDraftIdx = 0;
let padForkIdx = 0;
let padYardIdx = 0;
let padSummaryIdx = 0;
let lastMouseX = -1;
let lastMouseY = -1;

let activePadIndex = -1;
let padNeedsSync = false;
const padPovNeutralSeen = new Set();
const padPrev = {
  a: false,
  b: false,
  x: false,
  y: false,
  lb: false,
  rb: false,
  lt: false,
  select: false,
  start: false,
  left: false,
  right: false,
  up: false,
  down: false,
};
let padRepeatDir = '';
let padRepeatTimer = 0;

function resetPadEdges(suppressNextFrame = false) {
  for (const k of Object.keys(padPrev)) padPrev[k] = false;
  padRepeatDir = '';
  padRepeatTimer = 0;
  padNeedsSync = suppressNextFrame;
}

function clearPadFocus() {
  if (padFocusEl) {
    padFocusEl.classList.remove('is-pad-focus');
    padFocusEl = null;
  }
  for (const stray of document.querySelectorAll('.is-pad-focus')) {
    stray.classList.remove('is-pad-focus');
  }
}

function syncInputModeUI() {
  const d = dict();
  const isPad = inputMode === 'gamepad';
  document.body.classList.toggle('input-gamepad', isPad);
  btnSpeed.setAttribute('title', isPad ? d.titleSpeedPad : d.titleSpeed);
  btnPause.setAttribute('title', isPad ? d.titlePausePad : d.titlePause);
  const btnMuteEl = document.getElementById('btn-mute');
  if (btnMuteEl) {
    btnMuteEl.setAttribute('title', isPad ? d.titleMutePad : d.titleMute);
    btnMuteEl.setAttribute('aria-label', isPad ? d.titleMutePad : d.titleMute);
  }
  const btnMenuEl = document.getElementById('btn-menu');
  if (btnMenuEl) {
    btnMenuEl.setAttribute('title', isPad ? d.titleMenuPad : d.titleMenu);
    btnMenuEl.setAttribute('aria-label', isPad ? d.titleMenuPad : d.titleMenu);
  }
  const list = document.getElementById('menu-controls-list');
  if (list) {
    list.innerHTML = (isPad ? d.menuControlsPad : d.menuControls).map((line) => `<li>${line}</li>`).join('');
  }
  const setTxt = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  };
  setTxt('pad-legend-depot', d.padLegendDepot);
  setTxt('pad-legend-draft', d.padLegendDraft);
  setTxt('pad-legend-fork', d.padLegendFork);
  setTxt('pad-legend-yard', run.phase === 'draft' && draftEditingYard ? d.padLegendYardDraft : d.padLegendYard);
  setTxt('pad-legend-summary', d.padLegendSummary);
  setTxt('pad-legend-cabinet', d.padLegendDialog);
  setTxt('pad-legend-menu', d.padLegendDialog);
}

function setInputMode(nextMode) {
  if (nextMode === inputMode) return;
  inputMode = nextMode;
  if (inputMode === 'gamepad') {
    lastMouseX = -1;
    lastMouseY = -1;
  }
  syncInputModeUI();
  if (inputMode === 'gamepad') {
    ensurePadFocus();
  } else {
    clearPadFocus();
    if (isYardEditorOpen()) {
      stage.setDraggedCar(selectedCarIdx >= 0 ? selectedCarIdx : -1);
    }
  }
}

let pendingKbmOnPointerUp = false;
window.addEventListener('keydown', () => {
  pendingKbmOnPointerUp = false;
  if (inputMode !== 'kbm') setInputMode('kbm');
}, { passive: true });
window.addEventListener('pointerdown', (e) => {
  if (!e.isTrusted || inputMode === 'kbm') return;
  // Defer gamepad -> kbm layout switch past click completion when pressing a button/link/control,
  // preventing [data-pad-key]::before collapse from shifting the button out from under the pointer!
  if (e.target instanceof Element && e.target.closest('button, a, label, input, select')) {
    pendingKbmOnPointerUp = true;
  } else {
    pendingKbmOnPointerUp = false;
    setInputMode('kbm');
  }
}, { passive: true });
window.addEventListener('pointerup', (e) => {
  if (e.isTrusted && pendingKbmOnPointerUp) {
    pendingKbmOnPointerUp = false;
    window.setTimeout(() => {
      if (inputMode !== 'kbm') setInputMode('kbm');
    }, 0);
  }
}, { passive: true });
window.addEventListener('pointercancel', () => {
  if (pendingKbmOnPointerUp) {
    pendingKbmOnPointerUp = false;
    if (inputMode !== 'kbm') setInputMode('kbm');
  }
}, { passive: true });
window.addEventListener('pointermove', (e) => {
  if (!e.isTrusted || e.pointerType !== 'mouse') return;
  if (inputMode !== 'gamepad') {
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    return;
  }
  if (lastMouseX < 0) {
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    return;
  }
  const overControl = e.target instanceof Element && !!e.target.closest('button, a, label, input, select');
  if (
    e.buttons === 0 &&
    !pendingKbmOnPointerUp &&
    !overControl &&
    Math.hypot(e.clientX - lastMouseX, e.clientY - lastMouseY) > 22
  ) {
    setInputMode('kbm');
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }
}, { passive: true });

function setPadFocus(el) {
  clearPadFocus();
  if (!(el instanceof HTMLElement) || inputMode !== 'gamepad') return;
  padFocusEl = el;
  el.classList.add('is-pad-focus');
  if (!el.hasAttribute('disabled')) {
    el.focus({ preventScroll: true });
  }
  if (el.classList.contains('yard-tile')) {
    const idx = Number(el.dataset.carIdx);
    if (Number.isFinite(idx)) {
      scrollSelectedYardTileIntoView(idx);
      stage.setDraggedCar(selectedCarIdx >= 0 ? selectedCarIdx : idx);
    }
  } else {
    const card = el.closest('.depot-card');
    if (card && depotBody.contains(card)) {
      const target = card.offsetHeight <= depotBody.clientHeight ? card : el;
      target.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    } else {
      const scrollTarget = el.closest('.toggle-row') || el;
      scrollTarget.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    }
  }
}

function getDepotGridItems() {
  return Array.from(depotBody.querySelectorAll('.buy-btn')).filter(
    (el) => el instanceof HTMLElement && !el.closest('.hidden') && el.offsetParent !== null
  );
}

function getDepotTabButtons() {
  return Array.from(depotOverlay.querySelectorAll('.tab-btn')).filter(
    (el) => el instanceof HTMLElement && el.offsetParent !== null
  );
}

function ensurePadFocus() {
  if (inputMode !== 'gamepad') return;
  const openDlg = menuDialog.open ? menuDialog : cabinetDialog.open ? cabinetDialog : null;
  if (openDlg) {
    if (padFocusEl && openDlg.contains(padFocusEl) && padFocusEl.offsetParent !== null && !padFocusEl.hasAttribute('disabled')) {
      return;
    }
    const items = getDialogFocusables(openDlg);
    const fallback = items[0] || openDlg.querySelector('.close-btn');
    if (fallback) setPadFocus(fallback);
    return;
  }
  if (run.phase === 'depot') {
    const departBtn = document.getElementById('btn-depart');
    if (padDepotZone === 'tabs') {
      const tabs = getDepotTabButtons();
      const activeTab = tabs.find((b) => b.dataset.dtab === depotTab) || tabs[0];
      if (activeTab) {
        setPadFocus(activeTab);
        return;
      }
      padDepotZone = 'grid';
    }
    if (padDepotZone === 'depart' && departBtn instanceof HTMLElement && departBtn.offsetParent !== null) {
      setPadFocus(departBtn);
      return;
    }
    const items = getDepotGridItems();
    if (items.length === 0) {
      if (departBtn instanceof HTMLElement) {
        padDepotZone = 'depart';
        setPadFocus(departBtn);
      }
      return;
    }
    if (padDepotIdx < 0 || padDepotIdx >= items.length) {
      const firstAff = items.findIndex((b) => !b.hasAttribute('disabled'));
      if (firstAff >= 0) {
        padDepotZone = 'grid';
        padDepotIdx = firstAff;
      } else {
        padDepotZone = 'grid';
        padDepotIdx = 0;
      }
    }
    padDepotZone = 'grid';
    setPadFocus(items[padDepotIdx]);
    return;
  }
  if (run.phase === 'fork') {
    const cards = Array.from(forkCards.querySelectorAll('.fork-card'));
    if (cards.length === 0) return;
    padForkIdx = Math.max(0, Math.min(cards.length - 1, padForkIdx));
    setPadFocus(cards[padForkIdx]);
    stage.setForkPreview(padForkIdx === 0 ? -1 : 1);
    return;
  }
  if (isYardEditorOpen()) {
    if (run.cars.length > 0) {
      padYardIdx = Math.max(0, Math.min(run.cars.length - 1, padYardIdx));
      const tile = consistStrip.querySelector(`.yard-tile[data-car-idx="${padYardIdx}"]`);
      if (tile) setPadFocus(tile);
      return;
    }
    setPadFocus(btnResumeGo);
    return;
  }
  if (run.phase === 'draft') {
    if (draftPeeking) {
      setPadFocus(btnDraftPeek);
      return;
    }
    const cards = Array.from(draftCards.querySelectorAll('.ticket-card'));
    if (cards.length === 0) return;
    padDraftIdx = Math.max(0, Math.min(cards.length - 1, padDraftIdx));
    setPadFocus(cards[padDraftIdx]);
    return;
  }
  if (run.phase === 'summary') {
    const btns = [btnSummaryDepot, btnSummaryRetry].filter(Boolean);
    padSummaryIdx = Math.max(0, Math.min(btns.length - 1, padSummaryIdx));
    setPadFocus(btns[padSummaryIdx]);
    return;
  }
  clearPadFocus();
}

function readPadState(pad) {
  const btn = (i) => {
    const b = pad.buttons?.[i];
    return !!(b && (b.pressed || (typeof b.value === 'number' && b.value > 0.5)));
  };
  const rawAxX = Number(pad.axes?.[0]) || 0;
  const rawAxY = Number(pad.axes?.[1]) || 0;
  // Dominant-axis stick filter prevents unintended diagonal misfires on worn thumbsticks!
  const axX = Math.abs(rawAxX) >= Math.abs(rawAxY) ? rawAxX : 0;
  const axY = Math.abs(rawAxY) > Math.abs(rawAxX) ? rawAxY : 0;

  // Support non-standard DirectInput / Linux D-Pad axes (axes[6]/axes[7] or POV hat axes[9])!
  let hatUp = false;
  let hatDown = false;
  let hatLeft = false;
  let hatRight = false;
  if (pad.mapping !== 'standard' && Array.isArray(pad.axes)) {
    const dAxX = Number(pad.axes[6]) || 0;
    const dAxY = Number(pad.axes[7]) || 0;
    if (Math.abs(dAxX) > 0.55 && Math.abs(dAxX) <= 1.05) {
      if (dAxX < -0.55) hatLeft = true;
      else hatRight = true;
    }
    if (Math.abs(dAxY) > 0.55 && Math.abs(dAxY) <= 1.05) {
      if (dAxY < -0.55) hatUp = true;
      else hatDown = true;
    }
    const hat = pad.axes.length > 9 ? Number(pad.axes[9]) : NaN;
    const padKey = typeof pad.index === 'number' ? pad.index : 0;
    if (Number.isFinite(hat) && hat > 1.15) {
      padPovNeutralSeen.add(padKey);
    }
    if (padPovNeutralSeen.has(padKey) && Number.isFinite(hat) && hat >= -1.05 && hat <= 1.05) {
      if (hat <= -0.82 || hat >= 0.88) hatUp = true;
      else if (hat >= -0.60 && hat <= -0.25) hatRight = true;
      else if (hat >= 0.06 && hat <= 0.30) hatDown = true;
      else if (hat >= 0.52 && hat <= 0.86) hatLeft = true;
    }
  }

  return {
    a: btn(0),
    b: btn(1),
    x: btn(2),
    y: btn(3),
    lb: btn(4),
    rb: btn(5),
    lt: btn(6),
    select: btn(8),
    start: btn(9),
    up: btn(12) || axY < -0.55 || hatUp,
    down: btn(13) || axY > 0.55 || hatDown,
    left: btn(14) || axX < -0.55 || hatLeft,
    right: btn(15) || axX > 0.55 || hatRight,
    rStickY: pad.mapping === 'standard' ? (Number(pad.axes?.[3]) || 0) : 0,
  };
}

function padHasLiveInput(pad) {
  if (!pad || pad.connected === false) return false;
  const st = readPadState(pad);
  return st.a || st.b || st.x || st.y || st.lb || st.rb || st.lt || st.select || st.start || st.up || st.down || st.left || st.right;
}

function findActiveGamepad() {
  const pads = navigator.getGamepads ? Array.from(navigator.getGamepads()) : [];
  // If ANY connected controller has live input right now, immediately prioritize it
  // (prevents idle/ghost virtual HID devices in slot 0 from blocking a real gamepad in slot 1..3!)
  for (let i = 0; i < pads.length; i++) {
    const g = pads[i];
    if (g && g.connected !== false && padHasLiveInput(g)) {
      const idx = typeof g.index === 'number' ? g.index : i;
      if (idx !== activePadIndex) {
        activePadIndex = idx;
        // Do NOT suppress edges on live wake/switch so the very first press works immediately!
        resetPadEdges(false);
      }
      return g;
    }
  }
  if (activePadIndex >= 0) {
    const sticky = pads[activePadIndex];
    if (sticky && sticky.connected !== false) return sticky;
    activePadIndex = -1;
    resetPadEdges(false);
  }
  const found = pads.find((g) => g && g.connected !== false) || null;
  if (found) {
    const idx = typeof found.index === 'number' ? found.index : pads.indexOf(found);
    if (idx !== activePadIndex) {
      activePadIndex = idx;
      resetPadEdges(false);
    }
  }
  return found;
}
function getDialogNavRows(dlg) {
  const isVis = (el) => el instanceof HTMLElement && !el.closest('.hidden') && el.offsetParent !== null && !el.hasAttribute('disabled');
  const rows = [];
  const tabs = Array.from(dlg.querySelectorAll('.tab-bar--dialog .tab-btn')).filter(isVis);
  if (tabs.length > 0) rows.push({ kind: 'tabs', items: tabs });

  if (dlg === menuDialog) {
    const panel = dlg.querySelector('.menu-panel:not(.hidden)');
    if (panel) {
      if (panel.id === 'panel-settings') {
        for (const el of panel.querySelectorAll('.settings-list select, .settings-list input')) {
          if (isVis(el)) rows.push({ kind: 'control', items: [el] });
        }
        const resetAsk = document.getElementById('btn-reset-ask');
        if (isVis(resetAsk)) rows.push({ kind: 'row', items: [resetAsk] });
        const resetBtns = Array.from(panel.querySelectorAll('#reset-confirm-box .reset-confirm-btns button')).filter(isVis);
        if (resetBtns.length > 0) rows.push({ kind: 'row', items: resetBtns });
      } else if (panel.id === 'panel-changelog') {
        const links = Array.from(panel.querySelectorAll('.changelog-link-row a[href]')).filter(isVis);
        if (links.length > 0) rows.push({ kind: 'row', items: links });
      }
    }
    const footerItems = Array.from(dlg.querySelectorAll('.dialog-footer a[href], .dialog-footer button')).filter(isVis);
    if (footerItems.length > 0) rows.push({ kind: 'row', items: footerItems });
  }
  return rows;
}
function getDialogFocusables(dlg) {
  const rows = getDialogNavRows(dlg);
  const items = [];
  for (const r of rows) {
    if (r.kind === 'tabs') {
      const activeTab = r.items.find((b) => b.classList.contains('is-active')) || r.items[0];
      if (activeTab) items.push(activeTab);
    } else {
      items.push(...r.items);
    }
  }
  return items;
}
function moveDialogFocusVertical(dlg, delta) {
  const rows = getDialogNavRows(dlg);
  if (rows.length <= 1) return false;
  const active = padFocusEl && dlg.contains(padFocusEl) ? padFocusEl : document.activeElement;
  let rIdx = rows.findIndex((r) => r.items.includes(active));
  if (rIdx < 0) rIdx = 0;
  const nextRIdx = (rIdx + delta + rows.length) % rows.length;
  const nextRow = rows[nextRIdx];
  let target = nextRow.items[0];
  if (nextRow.kind === 'tabs') {
    target = nextRow.items.find((b) => b.classList.contains('is-active')) || nextRow.items[0];
  } else if (nextRow.items.length > 1 && active instanceof HTMLElement) {
    const ar = active.getBoundingClientRect();
    const acx = (ar.left + ar.right) * 0.5;
    let bestDist = Infinity;
    for (const cand of nextRow.items) {
      const cr = cand.getBoundingClientRect();
      const d = Math.abs((cr.left + cr.right) * 0.5 - acx);
      if (d < bestDist) {
        bestDist = d;
        target = cand;
      }
    }
  }
  if (target) {
    setPadFocus(target);
    audio.playUiClick();
    return true;
  }
  return false;
}
function moveDialogFocusHorizontal(dlg, delta) {
  const active = padFocusEl && dlg.contains(padFocusEl) ? padFocusEl : document.activeElement;
  if (active instanceof HTMLElement && active.classList.contains('tab-btn')) {
    cycleDialogTab(dlg, delta, true);
    return true;
  }
  if (stepDialogControlValue(active, delta)) {
    audio.playUiClick();
    return true;
  }
  const rows = getDialogNavRows(dlg);
  const row = rows.find((r) => r.items.includes(active));
  if (row && row.items.length > 1) {
    const idx = row.items.indexOf(active);
    const next = row.items[(idx + delta + row.items.length) % row.items.length];
    setPadFocus(next);
    audio.playUiClick();
    return true;
  }
  return false;
}
function stepDialogControlValue(el, delta) {
  if (el instanceof HTMLInputElement && el.type === 'range') {
    const step = Number(el.step) || 5;
    const min = Number(el.min) || 0;
    const max = Number(el.max) || 100;
    const next = Math.max(min, Math.min(max, (Number(el.value) || 0) + delta * step));
    if (next !== Number(el.value)) {
      el.value = String(next);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return true;
  }
  if (el instanceof HTMLInputElement && el.type === 'checkbox') {
    el.checked = !el.checked;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  if (el instanceof HTMLSelectElement && el.options.length > 0) {
    el.selectedIndex = (el.selectedIndex + delta + el.options.length) % el.options.length;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return true;
  }
  return false;
}
function cycleDialogTab(dlg, delta, focusTab = false) {
  if (dlg === cabinetDialog) {
    const order = ['dex', 'locos', 'ach'];
    cabinetTab = order[(order.indexOf(cabinetTab) + delta + order.length) % order.length];
    audio.playUiClick();
    renderCabinet();
    cabinetBody.scrollTop = 0;
  } else if (dlg === menuDialog) {
    const order = ['guide', 'settings', 'changelog'];
    audio.playUiClick();
    setMenuTab(order[(order.indexOf(menuTab) + delta + order.length) % order.length]);
  }
  const activeTab = dlg.querySelector('.tab-bar--dialog .tab-btn.is-active');
  if (focusTab && activeTab) {
    setPadFocus(activeTab);
    return;
  }
  const rows = getDialogNavRows(dlg);
  const firstPanelRow = rows.find((r) => r.kind !== 'tabs');
  const target = (dlg === menuDialog && menuTab === 'settings' ? firstPanelRow?.items[0] : null) || activeTab || dlg.querySelector('.close-btn');
  if (target) setPadFocus(target);
}
function cycleDepotTab(delta, keepZone = 'grid') {
  const order = ['upgrades', 'cars', 'locos'];
  depotTab = order[(order.indexOf(depotTab) + delta + order.length) % order.length];
  padDepotZone = keepZone;
  padDepotIdx = 0;
  audio.playUiClick();
  renderDepot();
  depotBody.scrollTop = 0;
  ensurePadFocus();
}
function findDepotGridVerticalNeighbor(items, curIdx, wantDown) {
  if (items.length === 0) return -1;
  const idx = Math.max(0, Math.min(items.length - 1, curIdx));
  const curRect = items[idx].getBoundingClientRect();
  const curCx = (curRect.left + curRect.right) * 0.5;
  const curCy = (curRect.top + curRect.bottom) * 0.5;
  let bestIdx = -1;
  let bestScore = Infinity;
  for (let i = 0; i < items.length; i++) {
    if (i === idx) continue;
    const r = items[i].getBoundingClientRect();
    const cy = (r.top + r.bottom) * 0.5;
    const dy = wantDown ? cy - curCy : curCy - cy;
    if (dy <= 14) continue;
    const cx = (r.left + r.right) * 0.5;
    const dx = Math.abs(cx - curCx);
    const score = dy * 2.4 + dx;
    if (score < bestScore) {
      bestScore = score;
      bestIdx = i;
    }
  }
  return bestIdx;
}

function pollGamepad(dt = 0.016) {
  if (document.hidden) {
    resetPadEdges(true);
    return;
  }
  const pad = findActiveGamepad();
  if (!pad) {
    activePadIndex = -1;
    resetPadEdges(false);
    return;
  }
  const st = readPadState(pad);
  const cur = {
    a: st.a,
    b: st.b,
    x: st.x,
    y: st.y,
    lb: st.lb,
    rb: st.rb,
    lt: st.lt,
    select: st.select,
    start: st.start,
    up: st.up,
    down: st.down,
    left: st.left,
    right: st.right,
  };
  // Latch currently held buttons ONLY after tab blur/visibility resume so already-held buttons don't fire stray clicks!
  if (padNeedsSync) {
    Object.assign(padPrev, cur);
    padNeedsSync = false;
    return;
  }
  const edge = (k) => cur[k] && !padPrev[k];

  // Auto-repeat for held D-Pad / Left Stick navigation
  const activeDir = cur.left ? 'left' : cur.right ? 'right' : cur.up ? 'up' : cur.down ? 'down' : '';
  let repeatFired = '';
  if (activeDir) {
    if (activeDir === padRepeatDir) {
      padRepeatTimer -= dt;
      if (padRepeatTimer <= 0) {
        repeatFired = activeDir;
        padRepeatTimer = 0.115;
      }
    } else {
      padRepeatDir = activeDir;
      padRepeatTimer = 0.32;
    }
  } else {
    padRepeatDir = '';
    padRepeatTimer = 0;
  }
  const nav = (dir) => edge(dir) || repeatFired === dir;

  // Smooth Right-Stick scrolling for long Depot / Codex / Menu lists
  if (Math.abs(st.rStickY) > 0.25) {
    if (inputMode !== 'gamepad') setInputMode('gamepad');
    const scrollBox = menuDialog.open
      ? menuDialogBody
      : cabinetDialog.open
      ? cabinetBody
      : run.phase === 'depot'
      ? depotBody
      : null;
    if (scrollBox) scrollBox.scrollTop += st.rStickY * 520 * dt;
  }

  const anyFreshInput = Object.keys(cur).some((k) => edge(k)) || !!activeDir;
  const wokeGamepad = anyFreshInput && inputMode !== 'gamepad';
  if (wokeGamepad) {
    setInputMode('gamepad');
    // Only guard blind confirm/buy/cancel presses (A/B/X) before the player sees the highlight;
    // directional inputs, LB/RB tabs, Start, Select, and Y act IMMEDIATELY on the very first press!
    const confirmOnlyWake =
      (edge('a') || edge('b') || edge('x')) &&
      !edge('left') &&
      !edge('right') &&
      !edge('up') &&
      !edge('down') &&
      !edge('lb') &&
      !edge('rb') &&
      !edge('start') &&
      !edge('select') &&
      !(run.phase === 'rolling' && (edge('y') || edge('x')));
    if (confirmOnlyWake) {
      audio.playUiClick();
      Object.assign(padPrev, cur);
      return;
    }
  } else if (
    inputMode === 'gamepad' &&
    ((padFocusEl && (!document.body.contains(padFocusEl) || padFocusEl.offsetParent === null)) ||
      (!padFocusEl &&
        (menuDialog.open ||
          cabinetDialog.open ||
          run.phase === 'depot' ||
          run.phase === 'fork' ||
          run.phase === 'draft' ||
          run.phase === 'summary' ||
          isYardEditorOpen())))
  ) {
    ensurePadFocus();
  }

  const openDlg = menuDialog.open ? menuDialog : cabinetDialog.open ? cabinetDialog : null;
  if (openDlg) {
    const body = openDlg === menuDialog ? menuDialogBody : cabinetBody;
    if (edge('b') || edge('start') || (openDlg === cabinetDialog && edge('select'))) {
      audio.playUiClick();
      openDlg.close();
      ensurePadFocus();
    } else if (edge('lb')) {
      cycleDialogTab(openDlg, -1);
    } else if (edge('rb') || (openDlg === menuDialog && edge('select'))) {
      cycleDialogTab(openDlg, 1);
    } else if (nav('up')) {
      if (openDlg === cabinetDialog && body) {
        body.scrollBy({ top: -140, behavior: 'auto' });
      } else if (!moveDialogFocusVertical(openDlg, -1) && body) {
        body.scrollBy({ top: -130, behavior: 'auto' });
      }
    } else if (nav('down')) {
      if (openDlg === cabinetDialog && body) {
        body.scrollBy({ top: 140, behavior: 'auto' });
      } else if (!moveDialogFocusVertical(openDlg, 1) && body) {
        body.scrollBy({ top: 130, behavior: 'auto' });
      }
    } else if (nav('left')) {
      moveDialogFocusHorizontal(openDlg, -1);
    } else if (nav('right')) {
      moveDialogFocusHorizontal(openDlg, 1);
    } else if (edge('a')) {
      const ae = padFocusEl && openDlg.contains(padFocusEl) ? padFocusEl : document.activeElement;
      if (ae instanceof HTMLElement && openDlg.contains(ae) && !ae.hasAttribute('disabled')) {
        if (ae instanceof HTMLSelectElement) {
          stepDialogControlValue(ae, 1);
        } else {
          ae.click();
        }
      }
    }
    Object.assign(padPrev, cur);
    return;
  }

  // Global Start (Options/Menu) -> Guide & Settings Dialog (consistent with Cityseam & Ember Knight!)
  if (edge('start')) {
    document.getElementById('btn-menu')?.click();
    ensurePadFocus();
    Object.assign(padPrev, cur);
    return;
  }

  // Global Select -> Royal Railway Codex shortcut from any screen
  if (edge('select')) {
    document.getElementById('btn-cabinet')?.click();
    ensurePadFocus();
    Object.assign(padPrev, cur);
    return;
  }

  // Depot Navigation: Clean 3-Zone Flow (Tabs <-> Scrollable Card Grid <-> Depart CTA) + LB/RB + X Quick Depart
  if (run.phase === 'depot') {
    if (edge('lb')) cycleDepotTab(-1, padDepotZone === 'tabs' ? 'tabs' : 'grid');
    else if (edge('rb')) cycleDepotTab(1, padDepotZone === 'tabs' ? 'tabs' : 'grid');
    else if (edge('x')) startNewRun();
    else if (edge('b')) {
      if (padDepotZone !== 'depart') {
        padDepotZone = 'depart';
        ensurePadFocus();
        audio.playUiClick();
      }
    } else if (nav('left') || nav('up') || nav('right') || nav('down')) {
      const items = getDepotGridItems();
      const dir = nav('left') ? 'left' : nav('right') ? 'right' : nav('up') ? 'up' : 'down';
      if (padDepotZone === 'tabs') {
        if (dir === 'left') cycleDepotTab(-1, 'tabs');
        else if (dir === 'right') cycleDepotTab(1, 'tabs');
        else if (dir === 'down') {
          padDepotZone = items.length > 0 ? 'grid' : 'depart';
          padDepotIdx = 0;
          ensurePadFocus();
          audio.playUiClick();
        } else if (dir === 'up') {
          padDepotZone = 'depart';
          ensurePadFocus();
          audio.playUiClick();
        }
      } else if (padDepotZone === 'depart') {
        if (dir === 'up' && items.length > 0) {
          padDepotZone = 'grid';
          padDepotIdx = items.length - 1;
          ensurePadFocus();
          audio.playUiClick();
        } else if (dir === 'down') {
          padDepotZone = 'tabs';
          ensurePadFocus();
          audio.playUiClick();
        } else if (dir === 'left' || dir === 'right') {
          if (items.length > 0) {
            padDepotZone = 'grid';
            padDepotIdx = dir === 'left' ? items.length - 1 : 0;
            ensurePadFocus();
            audio.playUiClick();
          }
        }
      } else if (items.length > 0) {
        padDepotIdx = Math.max(0, Math.min(items.length - 1, padDepotIdx));
        if (dir === 'left') {
          if (padDepotIdx > 0) {
            padDepotIdx -= 1;
          } else {
            padDepotZone = 'tabs';
          }
        } else if (dir === 'right') {
          if (padDepotIdx < items.length - 1) {
            padDepotIdx += 1;
          } else {
            padDepotZone = 'depart';
          }
        } else if (dir === 'up') {
          const next = findDepotGridVerticalNeighbor(items, padDepotIdx, false);
          if (next >= 0) padDepotIdx = next;
          else padDepotZone = 'tabs';
        } else if (dir === 'down') {
          const next = findDepotGridVerticalNeighbor(items, padDepotIdx, true);
          if (next >= 0) padDepotIdx = next;
          else padDepotZone = 'depart';
        }
        ensurePadFocus();
        audio.playUiClick();
      }
    } else if (edge('a')) {
      if (padDepotZone === 'tabs') {
        padDepotZone = 'grid';
        padDepotIdx = 0;
        ensurePadFocus();
        audio.playUiClick();
      } else if (padDepotZone === 'depart') {
        startNewRun();
      } else {
        const items = getDepotGridItems();
        const target = items[padDepotIdx];
        if (target && !target.hasAttribute('disabled')) {
          target.click();
          ensurePadFocus();
        }
      }
    }
    Object.assign(padPrev, cur);
    return;
  }

  // Summary Screen Navigation
  if (run.phase === 'summary') {
    if (nav('left') || nav('right')) {
      padSummaryIdx = padSummaryIdx === 0 ? 1 : 0;
      ensurePadFocus();
      audio.playUiClick();
    } else if (edge('x')) {
      btnSummaryRetry.click();
    } else if (edge('b')) {
      endRunToDepot();
    } else if (edge('a')) {
      (padSummaryIdx === 1 ? btnSummaryRetry : btnSummaryDepot).click();
    }
    Object.assign(padPrev, cur);
    return;
  }

  // Y-Fork Selection & Speed Toggle
  if (run.phase === 'fork') {
    const cards = Array.from(forkCards.querySelectorAll('.fork-card'));
    if ((nav('left') || nav('right')) && cards.length > 0) {
      padForkIdx = (padForkIdx + (nav('left') ? -1 : 1) + cards.length) % cards.length;
      setPadFocus(cards[padForkIdx]);
      stage.setForkPreview(padForkIdx === 0 ? -1 : 1);
      audio.playUiClick();
    } else if (edge('y')) {
      btnSpeed.click();
    } else if (edge('a') && cards.length > 0) {
      cards[Math.max(0, Math.min(cards.length - 1, padForkIdx))]?.click();
    }
    Object.assign(padPrev, cur);
    return;
  }

  // Yard Editor (Paused / Pitstop / Draft Yard Edit): Full Car Selection, Swap, Shift, Detach, Merge & Sort!
  if (isYardEditorOpen()) {
    if (nav('up') && selectedCarIdx >= 0 && !btnSelDetach.closest('.hidden')) {
      setPadFocus(btnSelDetach);
      audio.playUiClick();
    } else if (nav('down') && padFocusEl === btnSelDetach) {
      ensurePadFocus();
      audio.playUiClick();
    } else if (run.cars.length > 0 && (nav('left') || nav('right'))) {
      // Visual layout mirrors 3D train: Tail (N-1) on LEFT, Engine (#1 / idx 0) on RIGHT!
      const next = nav('left')
        ? Math.min(run.cars.length - 1, padYardIdx + 1)
        : Math.max(0, padYardIdx - 1);
      if (next !== padYardIdx || padFocusEl === btnSelDetach) {
        padYardIdx = next;
        ensurePadFocus();
        audio.playUiClick();
      }
    } else if (edge('lt') && selectedCarIdx >= 0) {
      btnSelDetach.click();
      padYardIdx = Math.max(0, Math.min(run.cars.length - 1, padYardIdx));
      ensurePadFocus();
    } else if (edge('lb') && selectedCarIdx >= 0 && !btnSelLeft.disabled) {
      btnSelLeft.click();
      padYardIdx = Math.max(0, selectedCarIdx);
      ensurePadFocus();
    } else if (edge('rb') && selectedCarIdx >= 0 && !btnSelRight.disabled) {
      btnSelRight.click();
      padYardIdx = Math.max(0, selectedCarIdx);
      ensurePadFocus();
    } else if (edge('a')) {
      if (padFocusEl === btnSelDetach && selectedCarIdx >= 0) {
        btnSelDetach.click();
        padYardIdx = Math.max(0, Math.min(run.cars.length - 1, padYardIdx));
        ensurePadFocus();
      } else if (run.cars.length > 0) {
        handleYardTileClick(padYardIdx);
        padYardIdx = Math.max(0, Math.min(run.cars.length - 1, selectedCarIdx >= 0 ? selectedCarIdx : padYardIdx));
        ensurePadFocus();
      } else {
        btnResumeGo.click();
      }
    } else if (edge('x')) {
      if (selectedCarIdx >= 0 && !btnSelMerge.closest('.hidden')) {
        btnSelMerge.click();
      } else if (!btnQuickMerge.disabled) {
        btnQuickMerge.click();
      }
      ensurePadFocus();
    } else if (edge('y') && !btnSmartSort.classList.contains('hidden')) {
      btnSmartSort.click();
      ensurePadFocus();
    } else if (edge('b')) {
      if (padFocusEl === btnSelDetach) {
        ensurePadFocus();
      } else if (selectedCarIdx >= 0) {
        btnSelCancel.click();
        ensurePadFocus();
      } else if (run.phase === 'draft' && draftEditingYard) {
        setDraftYardEditing(false);
        ensurePadFocus();
      } else {
        btnResumeGo.click();
      }
    }
    Object.assign(padPrev, cur);
    return;
  }

  // Draft Card Selection
  if (run.phase === 'draft') {
    if (edge('b')) {
      btnDraftPeek.click();
      ensurePadFocus();
    } else if (edge('lb')) {
      setDraftYardEditing(true);
      padYardIdx = 0;
      ensurePadFocus();
    } else if (!draftPeeking && edge('x') && !btnReroll.classList.contains('hidden')) {
      btnReroll.click();
      ensurePadFocus();
    } else if (edge('y') && !btnDraftMerge.classList.contains('hidden')) {
      btnDraftMerge.click();
      ensurePadFocus();
    } else if (!draftPeeking && edge('rb')) {
      claimStationSupply();
    } else if (!draftPeeking) {
      const cards = Array.from(draftCards.querySelectorAll('.ticket-card'));
      if ((nav('left') || nav('right')) && cards.length > 0) {
        padDraftIdx = (padDraftIdx + (nav('left') ? -1 : 1) + cards.length) % cards.length;
        setPadFocus(cards[padDraftIdx]);
        audio.playUiClick();
      } else if (edge('a') && cards.length > 0) {
        cards[Math.max(0, Math.min(cards.length - 1, padDraftIdx))]?.click();
      }
    } else if (edge('a')) {
      btnDraftPeek.click();
      ensurePadFocus();
    }
    Object.assign(padPrev, cur);
    return;
  }

  // Rolling / Fork-Turning Live Shortcuts (LB or A opens Yard, Y speed, X merge, Start menu, Select codex)
  if (edge('lb') || edge('a')) {
    if (run.phase === 'rolling') {
      padYardIdx = 0;
      btnPause.click();
      ensurePadFocus();
    }
  } else if (edge('y')) {
    if (!btnSpeed.classList.contains('hidden')) btnSpeed.click();
  } else if (edge('x')) {
    if ((run.phase === 'rolling' || run.phase === 'coasting') && !btnTrackMerge.disabled) btnTrackMerge.click();
  }
  Object.assign(padPrev, cur);
}

window.addEventListener('resize', () => {
  if (run.phase === 'draft' && draftEditingYard && !draftPeeking && isCompactDraftViewport()) {
    draftPeeking = true;
    syncDraftControls();
  }
  stage.resize();
  syncStageSafeBand();
});
function syncLangAndSettingsFromStorage(syncSettings = false) {
  if (syncSettings) {
    save.settings = loadSettings(save.settings);
    applyAudioSettings();
    applyReducedMotion(save.settings.reducedMotion);
  }
  const resolved = resolvePreferredLang();
  const changed = resolved.lang !== lang || resolved.hasExplicitLang !== hasExplicitLang;
  lang = resolved.lang;
  hasExplicitLang = resolved.hasExplicitLang;
  if (changed || syncSettings) {
    // Refresh UI live without writing back to localStorage and without stealing focus!
    applyLocalization();
  }
}
function cancelDragOnWindowLeave() {
  resetPadEdges(true);
  if (ptrDownIdx >= 0 || stripDragIdx >= 0 || canvasPtrIdx >= 0 || canvasDragIdx >= 0 || stripGhostEl) {
    cancelActiveDrag();
    renderConsistStrip();
  }
}
window.addEventListener('blur', cancelDragOnWindowLeave);
window.addEventListener('gamepadconnected', (e) => {
  if (activePadIndex < 0 && typeof e.gamepad?.index === 'number') {
    activePadIndex = e.gamepad.index;
    resetPadEdges(false);
  }
});
window.addEventListener('gamepaddisconnected', (e) => {
  if (typeof e.gamepad?.index === 'number') padPovNeutralSeen.delete(e.gamepad.index);
  if (e.gamepad?.index === activePadIndex) {
    activePadIndex = -1;
    resetPadEdges(false);
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) cancelDragOnWindowLeave();
});
window.addEventListener('pagehide', () => persistSave(save));
window.addEventListener('pageshow', (e) => {
  if (e.persisted) syncLangAndSettingsFromStorage(true);
});
window.addEventListener('storage', (e) => {
  if (e.key === null || e.key === SETTINGS_KEY) {
    syncLangAndSettingsFromStorage(true);
  } else if (e.key === HUB_LANG_KEY || e.key === SITE_LANG_KEY) {
    syncLangAndSettingsFromStorage(false);
  }
});

let lastTrainSpeed = 0;

// Read-only state/framing diagnostic helper for automated testing
window.__RAILBURST_DEBUG__ = {
  getState: () => ({
    phase: run.phase,
    station: run.station,
    carCount: run.cars.length,
    autoGo: !!save.settings.autoGo,
    gold: save.gold,
    steam: Math.round(run.steam),
    maxSteam: Math.round(run.maxSteam),
    gateHp: Math.round(run.gateHp),
    gateMaxHp: Math.round(run.gateMaxHp),
    recoilActive: !!run.recoilActive,
    stationTookDamage: !!run.stationTookDamage,
    gateZ: Number((stage.gateZ || 0).toFixed(2)),
    hasGate: !!stage.gateMesh,
    enemyType: run.enemyType || 'gate',
    forkTurnActive: run.phase === 'fork_turning',
    trainSpeed: Number(lastTrainSpeed.toFixed(2)),
    groundOffsetY: Number((stage.getEffectiveGroundOffsetY?.() ?? stage.groundTex?.offset.y ?? 0).toFixed(4)),
    groundOffsetX: Number((stage.groundTex?.offset.x || 0).toFixed(4)),
    groundFadeProgress: Number((stage.groundFadeProgress ?? 1).toFixed(2)),
    skyFadeProgress: Number((stage.skyFadeProgress ?? 1).toFixed(2)),
    forkLocoX: Number((stage.forkLocoX || 0).toFixed(2)),
    forkYawDeg: Number((((stage.forkYaw || 0) * 180) / Math.PI).toFixed(1)),
    worldPivotYawDeg: Number((((stage.worldPivot?.rotation.y || 0) * 180) / Math.PI).toFixed(1)),
    propGroupX: Number((stage.propGroup?.position.x || 0).toFixed(2)),
    activePassage: stage.activePassage?.userData?.kind || null,
    draftPeeking,
    draftEditingYard,
    selectedCarIdx,
    inputMode,
    padFocusText: padFocusEl?.textContent?.trim()?.slice(0, 40) || null,
    cars: run.cars.map((c) => ({ id: c.id, tier: c.tier })),
    thumbCount: Object.keys(thumbs.cars).length + Object.keys(thumbs.locos).length,
  }),
  getCarScreenBounds: () => {
    stage.camera.updateMatrixWorld();
    const w = window.innerWidth;
    const h = window.innerHeight;
    const out = [];
    for (let i = 0; i < stage.carMeshes.length; i++) {
      const p = stage.getCarWorldPos(i).project(stage.camera);
      const px = ((p.x + 1) * 0.5) * w;
      const py = ((1 - p.y) * 0.5) * h;
      out.push({
        idx: i,
        ndcX: Number(p.x.toFixed(3)),
        ndcY: Number(p.y.toFixed(3)),
        px: Math.round(px),
        py: Math.round(py),
        inView: Math.abs(p.x) <= 1.0 && Math.abs(p.y) <= 1.0,
      });
    }
    return out;
  },
  debugFillMaxCars: (allTier3 = false) => {
    run.cars = [];
    run.carTimers = [];
    const pool = CAR_TYPES.map((c) => c.id);
    for (let i = 0; i < MAX_CARS; i++) {
      run.cars.push({ id: pool[i % pool.length], tier: allTier3 ? 3 : 1 });
      run.carTimers.push(0.5);
      recordCarDex(pool[i % pool.length], allTier3 ? 3 : 1);
    }
    syncTrainVisuals();
    stage.curCamPos.copy(stage.targetCamPos);
    stage.curLookAt.copy(stage.targetLookAt);
    stage.snapViewOffset?.();
    renderConsistStrip();
    updateHud();
  },
  debugOpenDraft: () => openStationDraft(),
  debugOpenFork: () => openTrackFork(),
  debugOpenSummary: () => showRunSummary(),
  debugSetStation: (st, instant = true) => {
    const target = Math.max(1, Math.floor(Number(st) || 1));
    setupStation(target, instant);
  },
  debugSpawnPassage: (kind = 'bridge', zPos = -4) => {
    stage.spawnPassageNow(kind, zPos);
  },
  debugSetCars: (list) => {
    run.cars = (Array.isArray(list) ? list : []).slice(0, MAX_CARS).map((c) => ({ id: c.id, tier: c.tier || 1 }));
    run.carTimers = run.cars.map(() => 0.5);
    syncTrainVisuals();
    renderConsistStrip();
    updateHud();
  },
};

// Boot (silently credit any newly added achievements already met by veteran saves)
checkAchievements(true);
applyLocalization();
// Paint the first live 3D railway frame behind the boot curtain before revealing Depot!
stage.update(0, 0, false);

function finishBootReveal() {
  const curtain = document.getElementById('boot-curtain');
  document.body.classList.remove('is-booting');
  if (!curtain) return;
  curtain.setAttribute('aria-hidden', 'true');
  curtain.classList.add('is-done');
  const instant =
    !!save.settings.reducedMotion ||
    Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (instant) {
    curtain.remove();
  } else {
    window.setTimeout(() => curtain.remove(), 400);
  }
}
window.requestAnimationFrame(() => finishBootReveal());

// Speed- & Refresh-Rate-Invariant Sub-Stepping (each sub-step <= 1/60s + exact fractional
// cooldown carryover + trapezoidal recoil integration => identical combat DPS at 1×, 2×, 3×
// AND silky-smooth frame pacing on 30Hz, 60Hz, 120Hz & 144Hz monitors!)
const MAX_SIM_STEP_DT = 1 / 60;

function stepRollingCombat(stepDt, subIdx = 0, frameMetas = null, frameSets = null) {
  const frostSlow = run.gateFrosted ? 0.74 : 1.0;
  const baseCruise = (6.0 + Math.min(3.2, run.station * 0.16)) * frostSlow;
  // Smooth scenic approach cruise while the next off-screen enemy rolls in (~3.5s sightseeing at 1x, zero DPS change once gateZ >= -26!)
  const farBoost =
    stage.gateMesh && run.enemyType !== 'loot_car' && stage.gateZ < -26
      ? Math.min(7.5, (-25 - stage.gateZ) * 0.25)
      : 0;
  const cruiseSpeed = baseCruise + farBoost;
  let stepSpeed = cruiseSpeed;
  if (run.recoilActive) {
    const prevV = run.recoilSpeed;
    run.recoilSpeed += 26 * stepDt;
    if (run.recoilSpeed >= cruiseSpeed) {
      run.recoilSpeed = cruiseSpeed;
      run.recoilActive = false;
    }
    stepSpeed = (prevV + run.recoilSpeed) * 0.5;
  }

  const contactZ = (ENEMY_TYPES[run.enemyType] || ENEMY_TYPES.gate).contactZ || -1.65;

  // Enemy-specific live track behaviors (Rival Train speed, Colossus Shield, Airship Bomb, Loot Car Chase!)
  if (stage.gateMesh && run.gateHp > 0) {
    if (run.enemyType === 'rival' && !run.recoilActive) {
      stage.gateZ += ENEMY_TYPES.rival.approachBonus * frostSlow * stepDt;
    } else if (run.enemyType === 'colossus') {
      if (!run.recoilActive && stage.gateZ < contactZ - 1.5) {
        stage.gateZ += ENEMY_TYPES.colossus.approachBonus * stepDt;
      }
      run.colossusShieldTimer -= stepDt;
      if (run.colossusShieldTimer <= 0) {
        run.colossusShieldActive = !run.colossusShieldActive;
        run.colossusShieldTimer += run.colossusShieldActive ? 1.8 : 2.5;
        stage.setEnemyShield(run.colossusShieldActive);
        hudDirty = true;
      }
    } else if (run.enemyType === 'airship' && stage.gateZ > -20.5 && stage.gateZ < -2.2) {
      run.airshipBombTimer -= stepDt;
      if (run.airshipBombTimer <= 0) {
        run.airshipBombTimer += 2.05;
        const rawLoss = Math.round((7 + run.station * 0.4) * getRamArmorMult());
        const loss = Math.max(4, Math.min(Math.round(run.maxSteam * 0.12), rawLoss));
        run.steam = Math.max(1, run.steam - loss);
        run.stationTookDamage = true;
        stage.addShake(0.16);
        stage.spawnAirshipBomb();
        audio.playShot('mortar');
        spawnFloatPopup(dict().toastAirshipBombFmt(loss), 'steam-loss', 'loco');
        hudDirty = true;
      }
    } else if (run.enemyType === 'loot_car') {
      if (run.lootEntering) {
        // Glide smoothly from off-screen right into chase slot after a brief scenic lead-in!
        stage.gateZ += 20 * stepDt;
        if (stage.gateZ >= -9.0) {
          stage.gateZ = -9.0;
          run.lootEntering = false;
        }
      } else {
        const escapeSpeed = stage.gateZ < -24.5 ? 26.0 : run.gateFrosted ? 1.05 : 1.72;
        stage.gateZ -= escapeSpeed * stepDt;
        const offEscapeZ = Math.min(-26.5, stage.getOffscreenAheadZ(2));
        if (stage.gateZ <= offEscapeZ) {
          stage.clearTrackEntities();
          audio.playWhistle();
          if (run.station > save.bestStation) save.bestStation = run.station;
          persistSave(save);
          showToast(dict().toastLootEscaped);
          checkAchievements();
          run.phase = 'coasting';
          run.coastTimer = 0.45;
          updateHud();
          return stepSpeed * stepDt;
        }
      }
    }
  }

  if (run.gateHp > 0 && run.phase === 'rolling' && stage.gateZ > -24.5 && stage.gateZ < contactZ + 0.15) {
    const metas = frameMetas || computeSynergyMeta();
    const sets = frameSets || computeSetBonuses();
    const synAmp = 1 + (save.upgrades.synergyAmp || 0) * 0.15 + (sets.conduitActive ? 0.2 : 0);
    const loco = getActiveLocoStats();
    const espressoHaste = getEspressoHasteMult();
    const mintM = getCarMasteryInfo('mint').mult;
    const mirrorM = getCarMasteryInfo('mirror').mult;
    const mirrorTierMult = [0, 0.75, 1.15, 1.70];

    const fireWeaponShot = (carIdx, weaponId, weaponDef, carTier, dmgMult, bonusCrit, stagger, isEcho) => {
      const dmg = Math.round(weaponDef.basePower * dmgMult);
      if (weaponId === 'ram') {
        stage.spawnProjectile(carIdx, isEcho ? 'echo' : 'slash', 0, carTier);
        audio.playShot('shell', stagger);
        damageGate(dmg, { isHeavy: true, bonusCrit }, sets);
      } else if (weaponId === 'dynamo') {
        stage.spawnLightning(carIdx, isEcho ? '#58f7ff' : carTier >= 3 ? '#ffe866' : '#6ef6ff', carTier);
        audio.playZap(carTier, stagger);
        damageGate(dmg, { isHeavy: false, bonusCrit }, sets);
      } else if (weaponId === 'catapult') {
        stage.spawnProjectile(carIdx, isEcho ? 'echo' : 'boulder', 0, carTier);
        audio.playShot('boulder', stagger);
        damageGate(dmg, { isHeavy: true, bonusCrit, siegeBonus: weaponDef.siegeBonus || 0 }, sets);
      } else if (weaponId === 'cannon') {
        stage.spawnProjectile(carIdx, isEcho ? 'echo' : 'shell', 0, carTier);
        audio.playShot('shell', stagger);
        damageGate(dmg, { isHeavy: false, bonusCrit }, sets);
      } else if (weaponId === 'frost') {
        run.gateFrosted = true;
        stage.spawnProjectile(carIdx, isEcho ? 'echo' : 'frost', 0, carTier);
        audio.playShot('frost', stagger);
        damageGate(dmg, { isHeavy: false, bonusCrit }, sets);
      } else if (weaponId === 'mortar') {
        const shells = weaponDef.burstCount || 3;
        audio.playShot('mortar', stagger);
        for (let m = 0; m < shells; m++) {
          if (run.gateHp <= 0 || run.phase !== 'rolling') break;
          stage.spawnProjectile(carIdx, isEcho ? 'echo' : 'mortar', m, carTier);
          damageGate(dmg, { isHeavy: true, bonusCrit }, sets);
        }
      } else if (weaponId === 'furnace') {
        stage.spawnProjectile(carIdx, isEcho ? 'echo' : 'magma', 0, carTier);
        audio.playShot('boulder', stagger);
        const meltGain = Math.round(([0, 10, 18, 30][carTier] || 10) * getCarMasteryInfo('furnace').mult);
        run.gateMeltPct = Math.min(600, (run.gateMeltPct || 0) + meltGain);
        damageGate(dmg, { isHeavy: true, bonusCrit }, sets);
      } else if (weaponId === 'organ') {
        stage.spawnSonicWave(carIdx, isEcho ? '#58f7ff' : '#ffe066', carTier);
        audio.playShot('shell', stagger);
        // Sonic resonance also applies +8% team-wide vulnerability per blast!
        run.gateMeltPct = Math.min(600, (run.gateMeltPct || 0) + 8);
        if (stage.gateMesh && run.enemyType !== 'loot_car' && stage.gateZ < contactZ - 0.5 && (run.gateRamCount || 0) < 2) {
          const kb = ([0, 1.35, 2.15, 3.2][carTier] || 1.35) * Math.pow(0.8, run.gateKnockbackCount || 0);
          if (kb >= 0.15) {
            stage.gateZ = Math.max(-23.5, stage.gateZ - kb);
            stage.gateMesh.position.z = stage.gateZ;
            run.gateKnockbackCount = (run.gateKnockbackCount || 0) + 1;
          }
        }
        if (!run.organFeverGiven && !run.feverActive && Math.random() < 0.35) {
          run.organFeverGiven = true;
          run.feverCharge = Math.min(3, run.feverCharge + 1);
          if (run.feverCharge >= 3) {
            run.feverActive = true;
            run.runFevers += 1;
            save.stats.fevers = (save.stats.fevers || 0) + 1;
            stage.setFever(true);
            audio.playMerge(3);
          }
        }
        damageGate(dmg, { isHeavy: true, bonusCrit }, sets);
      } else if (weaponId === 'railgun') {
        stage.spawnRailbeam(carIdx, isEcho ? '#58f7ff' : '#b58cff', carTier);
        audio.playZap(Math.max(2, carTier), stagger);
        damageGate(dmg, { isHeavy: true, bonusCrit }, sets);
      } else if (weaponId === 'vortex') {
        stage.spawnProjectile(carIdx, isEcho ? 'echo' : 'vortex', 0, carTier);
        audio.playShot('mortar', stagger);
        const pct = ([0, 0.026, 0.048, 0.08][carTier] || 0.026) * (1 + (save.carMastery?.vortex || 0) * 0.08);
        const gravityExtra = Math.min(Math.round(dmg * 10), Math.round(run.gateHp * pct));
        damageGate(dmg + gravityExtra, { isHeavy: true, bonusCrit }, sets);
      }
    };

    for (let i = 0; i < run.cars.length; i++) {
      if (run.gateHp <= 0 || run.phase !== 'rolling') break;
      const car = run.cars[i];
      const meta = metas[i];
      const isMirror = car.id === 'mirror';
      const weaponId = isMirror ? meta.mirrorSourceId : car.id;
      if (!weaponId) continue;
      const def = getCarDef(weaponId);
      if (def.cooldown <= 0) continue;
      // Sawblade Ram (or Mirror copying Ram) fires mid-close crescent saw waves once target nears!
      if (weaponId === 'ram' && stage.gateZ < -14.5) continue;

      const gearRateMult = 1 + (save.upgrades.overdriveGear || 0) * 0.08;
      const feverRateMult = run.feverActive ? 1.5 : 1.0;
      const hasteMult = (1 + meta.hastePct / 100) * loco.fireRateMult * gearRateMult * feverRateMult * espressoHaste * (run.runRateMult || 1.0);
      run.carTimers[i] -= stepDt * hasteMult;

      // Carry over exact fractional cooldown remainder (zero lost DPS at high haste or 2×/3× speed!)
      let firesThisStep = 0;
      while (run.carTimers[i] <= 0 && firesThisStep < 6 && run.gateHp > 0 && run.phase === 'rolling') {
        run.carTimers[i] += def.cooldown;
        firesThisStep += 1;

        const carM = getCarMasteryInfo(weaponId).mult;
        const railMult = meta.railgunBonusPct > 0 ? 1 + meta.railgunBonusPct / 100 : 1.0;
        const baseTierMult = isMirror ? mirrorTierMult[car.tier] * synAmp * mirrorM : TIER_MULT[car.tier];
        const dmgMult = baseTierMult * carM * railMult * (1 + (meta.prismBonusPct + (meta.boosterDmgPct || 0)) / 100);
        const shots = meta.totalShots;
        const bonusCrit = (def.critBonus || 0) + (meta.critBonusPct || 0) / 100;
        if (meta.boosted) stage.spawnBoostPulse(i + 1, i, '#ff9638');

        const stationBaseGold = getGateGold(run.station, save.upgrades.goldMult, loco.goldMult, run.gateArch, 'gate');
        for (const adj of [i - 1, i + 1]) {
          const neighbor = run.cars[adj];
          if (neighbor?.id === 'mint') {
            const mintVal = Math.max(2, Math.round(stationBaseGold * 0.045 * TIER_MULT[neighbor.tier] * mintM));
            save.gold += mintVal;
            run.runGold += mintVal;
            audio.playMintCoin();
          }
        }

        if (car.id === 'roulette') {
          const roll = Math.random();
          if (roll < 0.34) {
            // 777 Mega Crit Jackpot Cannonball!
            stage.spawnProjectile(i, 'jackpot', 0, car.tier);
            audio.playShot('boulder');
            spawnFloatPopup('★ 777!', 'crit', 'loco');
            damageGate(Math.round(def.basePower * 3.2 * dmgMult), { isHeavy: true, guaranteedCrit: true }, sets);
          } else if (roll < 0.62) {
            // Gold Rain Jackpot (scales cleanly with current station gold!)
            const jackpotGold = Math.max(12, Math.round(stationBaseGold * 0.25 * TIER_MULT[car.tier] * carM));
            save.gold += jackpotGold;
            run.runGold += jackpotGold;
            audio.playChest();
            spawnFloatPopup(`★ +✦${formatNum(jackpotGold)}`, 'gold');
            hudDirty = true;
          } else if (roll < 0.85) {
            // Synchronized Whole-Train Cooldown Half-Reset Salvo!
            for (let k = 0; k < run.carTimers.length; k++) {
              if (k !== i) run.carTimers[k] *= 0.45;
            }
            if (i > 0) stage.spawnBoostPulse(i, i - 1, '#ffe852');
            if (i + 1 < run.cars.length) stage.spawnBoostPulse(i, i + 1, '#ffe852');
            audio.playMerge(2);
            spawnFloatPopup('★ ⚡CD↓', 'crit', 'loco');
          } else {
            // Lucky Steam Refill (or 2.4x Jackpot Shot if full Steam or already overloading on repeated rams!)
            const healAmt = Math.round(([0, 10, 18, 30][car.tier] || 10) * carM);
            const missing = Math.round(run.maxSteam - run.steam);
            if (missing >= 3 && (run.gateRamCount || 0) < 2) {
              const actual = Math.min(missing, healAmt);
              run.steam = Math.min(run.maxSteam, run.steam + actual);
              audio.playChest();
              spawnFloatPopup(`★ +${actual}⚡`, 'steam-heal', 'loco');
              hudDirty = true;
            } else {
              stage.spawnProjectile(i, 'jackpot', 0, car.tier);
              audio.playShot('shell');
              damageGate(Math.round(def.basePower * 2.4 * dmgMult), { isHeavy: true, bonusCrit: 0.6 + (meta.critBonusPct || 0) / 100 }, sets);
            }
          }
          continue;
        }

        for (let s = 0; s < shots; s++) {
          if (run.gateHp <= 0 || run.phase !== 'rolling') break;
          fireWeaponShot(i, weaponId, def, car.tier, dmgMult, bonusCrit, s * 0.045 + subIdx * 0.012, isMirror);
        }
      }
    }
  }

  // Advance gate deterministically inside each fixed 1/60s step and check exact contact!
  const stepDz = stepSpeed * stepDt;
  if (run.phase !== 'rolling') return stepDz;

  if (stage.gateMesh && run.enemyType !== 'loot_car') {
    if (stepSpeed > 0 && stage.gateZ + stepDz >= contactZ) {
      const isBoss = run.station % 3 === 0;
      const armorRed = getRamArmorMult();
      const isCritRam = Math.random() < getCritChance();
      const smash = Math.round(getEngineSmash() * (isCritRam ? getCritDamageMult() : 1.0));
      const fullImpact = (20 + run.station * 1.35) * (isBoss ? 1.22 : 1.0);
      if (isCritRam) save.stats.crits = (save.stats.crits || 0) + 1;
      spawnFloatPopup(isCritRam ? `★ ${formatNum(smash)}!` : `-${formatNum(smash)}`, isCritRam ? 'crit' : 'dmg');
      if (run.gateHp <= smash) {
        const remFrac = Math.min(1, Math.max(0.05, run.gateHp / Math.max(1, run.gateMaxHp)));
        const steamLoss = Math.max(2, Math.round(fullImpact * Math.pow(remFrac, 0.75) * 0.72 * armorRed));
        run.steam = Math.max(0, run.steam - steamLoss);
        run.stationTookDamage = true;
        spawnFloatPopup(dict().steamLossFmt(steamLoss), 'steam-loss', 'loco');
        run.gateHp = 0;
        if (run.steam <= 0) {
          stage.gateZ = Math.min(stage.gateZ, contactZ);
          if (stage.gateMesh) stage.gateMesh.position.z = stage.gateZ;
          stage.pulseGateHit();
          audio.playGateSmash(false, isBoss);
          updateHud();
          showRunSummary();
          return 1.1 * stepDt;
        }
        const hasRam = run.cars.some((c) => c.id === 'ram');
        const brutalRamBreak = hasRam && steamLoss <= run.maxSteam * 0.18;
        onGateBroken(false, brutalRamBreak);
        return 3.8 * stepDt;
      }
      stage.gateZ = Math.min(stage.gateZ, contactZ);
      if (stage.gateMesh) stage.gateMesh.position.z = stage.gateZ;
      run.gateHp -= smash;
      run.gateRamCount = (run.gateRamCount || 0) + 1;
      const remFrac = Math.min(1, Math.max(0.05, run.gateHp / Math.max(1, run.gateMaxHp)));
      const fatigueMult = Math.pow(1.65, run.gateRamCount - 1);
      const flatLoss = fullImpact * (0.28 + 0.72 * remFrac) * armorRed * fatigueMult;
      // Escalating % maxSteam boiler-overload floor prevents endless bouncing on unbreakable high-station walls
      const pctFloor =
        run.gateRamCount === 1
          ? 0.08 * (0.35 + 0.65 * remFrac) * armorRed
          : Math.min(0.85, 0.12 * Math.pow(1.72, run.gateRamCount - 2) * (0.35 + 0.65 * remFrac));
      const steamLoss = Math.max(5, Math.round(Math.max(flatLoss, run.maxSteam * pctFloor)));
      run.steam = Math.max(0, run.steam - steamLoss);
      run.stationTookDamage = true;
      spawnFloatPopup(
        run.gateRamCount >= 2 ? dict().steamOverloadFmt(formatNum(steamLoss)) : dict().steamLossFmt(formatNum(steamLoss)),
        'steam-loss',
        'loco'
      );
      audio.playGateSmash(false, isBoss);
      if (run.steam <= 0) {
        stage.pulseGateHit();
        updateHud();
        showRunSummary();
        return 1.1 * stepDt;
      }
      run.recoilActive = true;
      run.recoilSpeed = -12.5;
      stage.triggerTrainRecoil();
      updateHud();
      return run.recoilSpeed * stepDt;
    }
    stage.gateZ += stepDz;
    stage.gateMesh.position.z = stage.gateZ;
  }
  return stepDz;
}

let lastTime = performance.now();
function tick(now) {
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const userSpeed = save.settings.speedMult || 1;
  const simSpeed = run.phase === 'rolling' ? userSpeed : 1;

  pollGamepad(rawDt);

  const modalOpen = cabinetDialog.open || menuDialog.open;
  let trainSpeed = 0;
  let moveGateInStage = true;
  const hasMagnet = run.cars.some((c) => c.id === 'magnet');

  if (modalOpen) {
    trainSpeed = 0;
  } else if (run.phase === 'rolling') {
    moveGateInStage = false;
    const totalSimDt = rawDt * simSpeed;
    const subSteps = Math.max(1, Math.ceil(totalSimDt / MAX_SIM_STEP_DT));
    const stepDt = totalSimDt / subSteps;
    const frameMetas = computeSynergyMeta();
    const frameSets = computeSetBonuses();
    let totalStepDz = 0;
    for (let subIdx = 0; subIdx < subSteps && run.phase === 'rolling'; subIdx++) {
      totalStepDz += stepRollingCombat(stepDt, subIdx, frameMetas, frameSets);
    }
    flushPendingDmgPopup(false);
    if (hudDirty) {
      hudDirty = false;
      updateHud();
    }
    trainSpeed = rawDt > 1e-5 ? totalStepDz / rawDt : 0;
    audio.updateChug(rawDt, Math.max(0, trainSpeed));
  } else if (run.phase === 'coasting') {
    trainSpeed = 3.8 * userSpeed;
    run.coastTimer -= rawDt * userSpeed;
    if (run.coastTimer <= 0) {
      openStationDraft();
    }
  } else if (run.phase === 'draft') {
    // Keep the train cruising smoothly through the living dreamscape with no gate ahead!
    trainSpeed = 3.4;
  } else if (run.phase === 'fork') {
    // Glide smoothly from off-screen ahead up to the glowing Y-junction switch throat (honors 1×/2×/3× speed!)
    const distToSwitch = -5.2 - (stage.forkZ ?? -5.2);
    if (distToSwitch > 0.08) {
      const desired = Math.min(34.0 * userSpeed, (distToSwitch * 1.65 + 1.4) * userSpeed);
      trainSpeed = Math.min(desired, distToSwitch / Math.max(0.016, rawDt));
    } else {
      trainSpeed = 0;
    }
  } else if (run.phase === 'fork_turning') {
    // Physically steer ALL cars through the Y-junction AND keep fork camera until the entire Y-junction scrolls OFF-SCREEN!
    // Honors 1×/2×/3× speed toggle so fast-forward accelerates turning cleanly!
    const tailOffset = run.cars.length > 0 ? 1.98 + (run.cars.length - 1) * 1.64 : 0;
    const curveClearS = 22.5 + tailOffset;
    const fz = stage.forkZ ?? -18;
    const baseForkSpeed =
      fz < 0
        ? Math.max(24.0, Math.min(36.0, -fz * 0.85 + 22.0))
        : fz < 22.0
        ? 16.5
        : fz < curveClearS
        ? Math.min(30.0, 19.0 + run.cars.length * 0.55)
        : 34.0;
    trainSpeed = baseForkSpeed * userSpeed;
    run.forkTurnTimer -= rawDt * userSpeed;
    if (stage.isForkOffscreenBehind() || run.forkTurnTimer <= 0) {
      stage.clearTrackFork(true);
      setupStation(run.station + 1);
    }
  } else if (run.phase === 'depot' || run.phase === 'summary') {
    trainSpeed = 1.1;
  }

  lastTrainSpeed = trainSpeed;
  stage.update(
    rawDt,
    trainSpeed,
    hasMagnet,
    (kind) => {
      if (kind === 'lantern') {
        const heal = 14;
        const before = run.steam;
        run.steam = Math.min(run.maxSteam, run.steam + heal);
        const actual = Math.round(run.steam - before);
        if (actual > 0) spawnFloatPopup(dict().steamHealFmt(actual), 'steam-heal', 'loco');
        audio.playChest();
        showToast(dict().toastLanternFmt(heal));
        updateHud();
      } else if (kind === 'chest') {
        let magnetPower = 0;
        for (const c of run.cars) {
          if (c.id === 'magnet') magnetPower += TIER_MULT[c.tier];
        }
        const loco = getActiveLocoStats();
        const magM = getCarMasteryInfo('magnet').mult;
        const stationBaseGold = getGateGold(run.station, save.upgrades.goldMult, loco.goldMult, run.gateArch, 'gate');
        const bonus = Math.max(8, Math.round(stationBaseGold * (0.28 + magnetPower * 0.24) * magM));
        save.gold += bonus;
        run.runGold += bonus;
        audio.playChest();
        updateHud();
      }
    },
    moveGateInStage
  );

  window.requestAnimationFrame(tick);
}
window.requestAnimationFrame(tick);
