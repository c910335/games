/**
 * Railburst (無盡破關列車) — Persistent Save State, Isolated Settings & Achievement Tracker
 * Conforms to Games Archive CONTRIBUTING.md §3 & §5 (`railburst_settings_v1` & `railburst_save_v1`).
 */

import { ACHIEVEMENTS, CAR_TYPES, DEPOT_UPGRADES, LOCOMOTIVES } from './data.js';
import { SETTINGS_KEY, isPlainObject, isValidLang } from './i18n.js';

const VALID_CAR_IDS = new Set(CAR_TYPES.map((c) => c.id));
const VALID_LOCO_IDS = new Set(LOCOMOTIVES.map((l) => l.id));
const VALID_ACH_IDS = new Set(ACHIEVEMENTS.map((a) => a.id));

export const SAVE_KEY = 'railburst_save_v1';
const LEGACY_SAVE_KEY_V2 = 'railburst_save_v2';
const MAX_ENDLESS_LV = 9999;

function clampInt(val, min, max = Number.MAX_SAFE_INTEGER) {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  const f = Math.floor(n);
  if (f < min) return min;
  return Number.isFinite(max) ? Math.min(f, max) : f;
}

function clampUnit(val, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, Math.round(n * 100) / 100));
}

export function getDefaultReducedMotion() {
  try {
    return !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function createDefaultSettings() {
  return {
    autoGo: true,
    autoMerge: true,
    autoSort: true,
    muted: false,
    bgm: true,
    bgmVolume: 0.75,
    sfx: true,
    sfxVolume: 0.85,
    chug: true,
    reducedMotion: getDefaultReducedMotion(),
    speedMult: 1,
  };
}

function sanitizeSettings(raw, legacyRoot = null) {
  const settings = createDefaultSettings();
  const src = isPlainObject(raw) ? raw : {};
  for (const key of ['autoGo', 'autoMerge', 'autoSort', 'muted', 'bgm', 'sfx', 'chug', 'reducedMotion']) {
    if (Object.prototype.hasOwnProperty.call(src, key) && typeof src[key] === 'boolean') {
      settings[key] = src[key];
    }
  }
  if (isPlainObject(legacyRoot)) {
    if (!Object.prototype.hasOwnProperty.call(src, 'muted') && typeof legacyRoot.muted === 'boolean') {
      settings.muted = legacyRoot.muted;
    }
    if (!Object.prototype.hasOwnProperty.call(src, 'autoGo') && typeof legacyRoot.autoGo === 'boolean') {
      settings.autoGo = legacyRoot.autoGo;
    }
  }
  if (Object.prototype.hasOwnProperty.call(src, 'bgmVolume')) {
    settings.bgmVolume = clampUnit(src.bgmVolume, settings.bgmVolume);
  }
  if (Object.prototype.hasOwnProperty.call(src, 'sfxVolume')) {
    settings.sfxVolume = clampUnit(src.sfxVolume, settings.sfxVolume);
  }
  const rawSpeed = Number(src.speedMult);
  if (rawSpeed === 1.5) settings.speedMult = 2;
  else if (rawSpeed === 1 || rawSpeed === 2 || rawSpeed === 3) settings.speedMult = rawSpeed;
  else settings.speedMult = 1;
  return settings;
}

export function loadSettings(legacyFallback = null, legacyRoot = null) {
  let raw = null;
  try {
    raw = window.localStorage.getItem(SETTINGS_KEY);
  } catch {
    raw = null;
  }
  if (raw) {
    let parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
    if (isPlainObject(parsed)) {
      return sanitizeSettings(parsed);
    }
  }
  return sanitizeSettings(legacyFallback, legacyRoot);
}

/**
 * Persists game settings to `railburst_settings_v1` ONLY (never writes parent Hub/site keys).
 * Includes `.lang` ONLY when `persistLang` is true (explicit user language selection),
 * so changing audio/gameplay preferences never locks language inheritance.
 */
export function persistSettings(settings, { persistLang = false, lang = null } = {}) {
  const clean = sanitizeSettings(settings);
  const payload = { ...clean };
  if (persistLang && isValidLang(lang)) {
    payload.lang = lang;
  }
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage restrictions
  }
}

export function createDefaultSave(settingsOverride = null) {
  return {
    version: 2,
    gold: 0,
    bestStation: 0,
    activeLoco: 'crimson',
    unlockedLocos: ['crimson'],
    unlockedCars: ['ram', 'dynamo', 'catapult', 'magnet', 'booster'],
    disabledCars: [],
    upgrades: {
      engine: 0,
      boiler: 0,
      goldMult: 0,
      critCore: 0,
      overdriveGear: 0,
      armorPlating: 0,
      synergyAmp: 0,
      startCar: 0,
      reroll: 0,
      smartSort: 0,
    },
    carMastery: {},    // { carId: endless mastery lv (0..∞) }
    locoOverclock: {}, // { locoId: endless overclock lv (0..∞) }
    carDex: {},       // { carId: maxTierSeen (1..3) }
    achievements: [], // array of claimed achievement ids
    stats: {
      runs: 0,
      merges: 0,
      maxTier: 1,
      longestTrain: 0,
      cleanBosses: 0,
      fevers: 0,
      crits: 0,
      forks: 0,
      frontierBest: 0,
    },
    settings: settingsOverride ? sanitizeSettings(settingsOverride) : loadSettings(),
  };
}

export function loadSave() {
  let rawV1 = null;
  let rawV2 = null;
  let hasSettingsKey = false;
  try {
    rawV1 = window.localStorage.getItem(SAVE_KEY);
    if (!rawV1) rawV2 = window.localStorage.getItem(LEGACY_SAVE_KEY_V2);
    hasSettingsKey = !!window.localStorage.getItem(SETTINGS_KEY);
  } catch {
    rawV1 = null;
    rawV2 = null;
  }
  const raw = rawV1 || rawV2;
  if (!raw) return createDefaultSave();

  let p = null;
  try {
    p = JSON.parse(raw);
  } catch {
    p = null;
  }
  if (!isPlainObject(p)) return createDefaultSave();

  const def = createDefaultSave();
  const rawUpgrades = isPlainObject(p.upgrades) ? p.upgrades : {};
  const upgrades = { ...def.upgrades };
  for (const u of DEPOT_UPGRADES) {
    const cap = Number.isFinite(u.maxLv) ? u.maxLv : MAX_ENDLESS_LV;
    const v = Object.prototype.hasOwnProperty.call(rawUpgrades, u.id) ? rawUpgrades[u.id] : 0;
    upgrades[u.id] = clampInt(v, 0, cap);
  }

  const carDex = {};
  if (isPlainObject(p.carDex)) {
    for (const [k, v] of Object.entries(p.carDex)) {
      if (VALID_CAR_IDS.has(k)) {
        const tier = clampInt(v, 0, 3);
        if (tier >= 1) carDex[k] = tier;
      }
    }
  }

  const rawStats = isPlainObject(p.stats) ? p.stats : {};
  const statVal = (k) => (Object.prototype.hasOwnProperty.call(rawStats, k) ? rawStats[k] : undefined);
  const stats = {
    runs: clampInt(statVal('runs'), 0),
    merges: clampInt(statVal('merges'), 0),
    maxTier: clampInt(statVal('maxTier'), 1, 3),
    longestTrain: clampInt(statVal('longestTrain'), 0, 24),
    cleanBosses: clampInt(statVal('cleanBosses'), 0),
    fevers: clampInt(statVal('fevers'), 0),
    crits: clampInt(statVal('crits'), 0),
    forks: clampInt(statVal('forks'), 0),
    frontierBest: clampInt(statVal('frontierBest'), 0, 999999),
  };

  const hasLegacySettings =
    isPlainObject(p.settings) || typeof p.muted === 'boolean' || typeof p.autoGo === 'boolean';
  const settings = loadSettings(isPlainObject(p.settings) ? p.settings : null, p);
  // Persist migrated legacy settings into railburst_settings_v1 (without .lang!) BEFORE any persistSave() removes v2!
  if (!hasSettingsKey && hasLegacySettings) {
    persistSettings(settings, { persistLang: false });
  }

  const unlockedCars = [
    ...new Set([
      ...def.unlockedCars,
      ...(Array.isArray(p.unlockedCars) ? p.unlockedCars.filter((id) => VALID_CAR_IDS.has(id)) : []),
    ]),
  ];
  const unlockedSet = new Set(unlockedCars);
  const rawDisabled = Array.isArray(p.disabledCars)
    ? [...new Set(p.disabledCars.filter((id) => unlockedSet.has(id)))]
    : [];
  const maxBan = Math.max(0, unlockedCars.length - 3);

  const unlockedLocos = [
    ...new Set([
      'crimson',
      ...(Array.isArray(p.unlockedLocos) ? p.unlockedLocos.filter((id) => VALID_LOCO_IDS.has(id)) : []),
    ]),
  ];
  const activeLoco = typeof p.activeLoco === 'string' && unlockedLocos.includes(p.activeLoco) ? p.activeLoco : 'crimson';

  const carMastery = {};
  if (isPlainObject(p.carMastery)) {
    for (const [k, v] of Object.entries(p.carMastery)) {
      if (VALID_CAR_IDS.has(k)) {
        const lv = clampInt(v, 0, MAX_ENDLESS_LV);
        if (lv > 0) carMastery[k] = lv;
      }
    }
  }

  const locoOverclock = {};
  if (isPlainObject(p.locoOverclock)) {
    for (const [k, v] of Object.entries(p.locoOverclock)) {
      if (VALID_LOCO_IDS.has(k)) {
        const lv = clampInt(v, 0, MAX_ENDLESS_LV);
        if (lv > 0) locoOverclock[k] = lv;
      }
    }
  }

  const rawGold = Number(p.gold);
  const safeGold = !Number.isFinite(rawGold) || rawGold <= 0 ? 0 : Math.min(1e300, Math.floor(rawGold));

  return {
    version: 2,
    gold: safeGold,
    bestStation: clampInt(p.bestStation, 0, 999999),
    activeLoco,
    unlockedLocos,
    unlockedCars,
    disabledCars: rawDisabled.slice(0, maxBan),
    upgrades,
    carMastery,
    locoOverclock,
    carDex,
    achievements: Array.isArray(p.achievements)
      ? [...new Set(p.achievements.filter((id) => VALID_ACH_IDS.has(id)))]
      : [],
    stats,
    settings,
  };
}

export function persistSave(save) {
  try {
    const { settings: _omitSettings, ...progressOnly } = save;
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(progressOnly));
    // Remove legacy v2 duplicate once migrated cleanly to v1
    window.localStorage.removeItem(LEGACY_SAVE_KEY_V2);
  } catch {
    // ignore storage restrictions
  }
}

export function clearSave(currentSettings = null) {
  try {
    window.localStorage.removeItem(SAVE_KEY);
    window.localStorage.removeItem(LEGACY_SAVE_KEY_V2);
  } catch {
    // ignore storage restrictions
  }
  return createDefaultSave(currentSettings);
}

/**
 * Checks all milestones, awards gold for newly unlocked ones, and returns the newly unlocked list.
 */
export function evaluateAchievements(save) {
  const newly = [];
  for (const a of ACHIEVEMENTS) {
    if (save.achievements.includes(a.id)) continue;
    if (a.check(save)) {
      save.achievements.push(a.id);
      save.gold += a.reward;
      newly.push(a);
    }
  }
  return newly;
}
