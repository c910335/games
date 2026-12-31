/**
 * Ten Lords Pantheon Registry (十王殿堂) & Sequential Unlock Progression.
 * Bosses unlock strictly in order: defeating Boss #N unlocks Boss #(N+1),
 * while any previously unlocked/defeated Boss can be challenged again at any time.
 */

const STORAGE_KEY = 'ember_knight_pantheon_v1';
const SETTINGS_KEY = 'ember_knight_settings_v1';

export const DEFAULT_SETTINGS = {
  lang: 'zh-Hant', // 'zh-Hant' | 'en' | 'ja'
  bgmEnabled: true,
  bgmVolume: 100,
  sfxEnabled: true,
  sfxVolume: 85,
  mouseSensitivity: 1.0,
  pointerLock: false,
  bloom: true,
  reducedShake: false,
  gamepadRumble: true,
  difficulty: 'normal', // 'easy' (1.0x HP, 1.0x DMG) | 'normal' (1.6x HP, 1.0x DMG) | 'hard' (2.0x HP, 1.6x DMG) | 'nightmare' (4.0x HP, 2.0x DMG)
};

export const BOSS_ROSTER = [
  {
    id: 'ashval',
    index: 1,
    name: '餘燼騎士・阿什瓦爾',
    subtitle: 'ASHVAL, KNIGHT OF THE HOLLOW CROWN',
    arenaName: '廢墟競技場',
    arenaTheme: 'colosseum',
    bgmTheme: 'ashval',
    soundProfile: 'steel',
    styleTag: '巨劍均衡・火牆・擒拿',
    implemented: true,
  },
  {
    id: 'veyra',
    index: 2,
    name: '蒼白劍姬・薇拉',
    subtitle: 'VEYRA, PALE DUELIST OF THE MOON',
    arenaName: '月光墓庭',
    arenaTheme: 'moonlight',
    bgmTheme: 'veyra',
    soundProfile: 'blade_light',
    styleTag: '高速雙刃・可打斷受擊・月光劍氣',
    implemented: true,
  },
  {
    id: 'brum',
    index: 3,
    name: '鑄鐵巨像・布隆',
    subtitle: 'BRUM, THE IRON COLOSSUS',
    arenaName: '熔爐鍛造廳',
    arenaTheme: 'forge',
    bgmTheme: 'brum',
    soundProfile: 'colossus_iron',
    styleTag: '超巨型鐵巨人・巨足震地・熔爐巨錘',
    implemented: true,
  },
  {
    id: 'malkai',
    index: 4,
    name: '墓穴死神・莫爾凱',
    subtitle: 'MALKAI, CRYPT REAPER',
    arenaName: '迷霧墓園',
    arenaTheme: 'crypt',
    bgmTheme: 'malkai',
    soundProfile: 'spectral',
    styleTag: '浮空死神・鐮刀斬首抓技・二條血復活',
    implemented: true,
  },
  {
    id: 'kaelvos',
    index: 5,
    name: '雷霆龍騎・凱爾沃斯',
    subtitle: 'KAELVOS, STORM DRAGOON',
    arenaName: '雲巔雷祭壇',
    arenaTheme: 'storm',
    bgmTheme: 'kaelvos',
    soundProfile: 'thunder',
    styleTag: '三階段雷龍・飛空落雷波・龍槍連刺',
    implemented: true,
  },
  {
    id: 'malgrath',
    index: 6,
    name: '血月狂獸・馬爾格拉斯',
    subtitle: 'MALGRATH, BLOODMOON STALKER',
    arenaName: '猩紅古林',
    arenaTheme: 'bloodmoon',
    bgmTheme: 'malgrath',
    soundProfile: 'beast',
    styleTag: '巨型血狼・出血啃咬抓技・二條血復活',
    implemented: true,
  },
  {
    id: 'eldr',
    index: 7,
    name: '霜冠守望・艾爾德',
    subtitle: 'ELDR, FROSTBOUND WARDEN',
    arenaName: '冰封雪原王座',
    arenaTheme: 'frost',
    bgmTheme: 'eldr',
    soundProfile: 'frost',
    styleTag: '戰斧重盾防禦・凍傷・重擊破盾',
    implemented: true,
  },
  {
    id: 'aurelia',
    index: 8,
    name: '聖光審判官・奧蕾莉亞',
    subtitle: 'AURELIA, DAWN INQUISITOR',
    arenaName: '破曉大聖殿',
    arenaTheme: 'sanctum',
    bgmTheme: 'aurelia',
    soundProfile: 'holy',
    styleTag: '三階段熾天使・升空審判・重擊打斷',
    implemented: true,
  },
  {
    id: 'nox_luna',
    index: 9,
    name: '深淵雙子・諾克斯與露娜',
    subtitle: 'NOX & LUNA, ABYSSAL TWINS',
    arenaName: '星海虛空鏡湖',
    arenaTheme: 'astral',
    bgmTheme: 'nox_luna',
    soundProfile: 'void',
    styleTag: '1v2 切換鎖定・雙子復活・星術支援',
    implemented: true,
  },
  {
    id: 'solaris',
    index: 10,
    name: '日蝕古王・索拉瑞斯',
    subtitle: 'SOLARIS, LORD OF THE ECLIPSE',
    arenaName: '日蝕終焉之巔',
    arenaTheme: 'eclipse',
    bgmTheme: 'solaris',
    soundProfile: 'eclipse',
    styleTag: '三條血三階段終極薪王・日蝕火牆與滅世跳劈',
    implemented: true,
  },
];

export function getBossMeta(bossId) {
  return BOSS_ROSTER.find((b) => b.id === bossId) || BOSS_ROSTER[0];
}

export function getNextPlayableBoss(bossId) {
  const idx = BOSS_ROSTER.findIndex((b) => b.id === bossId);
  if (idx < 0 || idx + 1 >= BOSS_ROSTER.length) return null;
  const next = BOSS_ROSTER[idx + 1];
  return next.implemented ? next : null;
}

export const DIFFICULTIES = ['easy', 'normal', 'hard', 'nightmare'];

export function normalizeDifficulty(difficulty) {
  return DIFFICULTIES.includes(difficulty) ? difficulty : 'normal';
}

const VALID_BOSS_IDS = new Set(BOSS_ROSTER.map((b) => b.id));

function createEmptySlot() {
  return {
    defeated: [],
    bestTimes: {},
    noHit: [],
    noFlask: [],
    bossRushBest: null,
    bossRushNoHit: false,
  };
}

function sanitizeSlot(raw) {
  const slot = createEmptySlot();
  if (!raw || typeof raw !== 'object') return slot;
  if (Array.isArray(raw.defeated)) {
    slot.defeated = [...new Set(raw.defeated.filter((id) => VALID_BOSS_IDS.has(id)))];
  }
  const defeatedSet = new Set(slot.defeated);
  if (raw.bestTimes && typeof raw.bestTimes === 'object') {
    for (const [id, val] of Object.entries(raw.bestTimes)) {
      if (VALID_BOSS_IDS.has(id) && typeof val === 'number' && Number.isFinite(val) && val >= 0) {
        slot.bestTimes[id] = val;
      }
    }
  }
  if (Array.isArray(raw.noHit)) {
    slot.noHit = [...new Set(raw.noHit.filter((id) => defeatedSet.has(id)))];
  }
  if (Array.isArray(raw.noFlask)) {
    slot.noFlask = [...new Set(raw.noFlask.filter((id) => defeatedSet.has(id)))];
  }
  if (typeof raw.bossRushBest === 'number' && Number.isFinite(raw.bossRushBest) && raw.bossRushBest >= 0) {
    slot.bossRushBest = raw.bossRushBest;
  }
  slot.bossRushNoHit = slot.bossRushBest !== null && Boolean(raw.bossRushNoHit);
  return slot;
}

function isSlotEmpty(slot) {
  return (
    slot.defeated.length === 0 &&
    Object.keys(slot.bestTimes).length === 0 &&
    slot.noHit.length === 0 &&
    slot.noFlask.length === 0 &&
    slot.bossRushBest === null &&
    !slot.bossRushNoHit
  );
}

export function loadAllProgress() {
  const fallback = {
    version: 2,
    nightmareUnlocked: false,
    byDifficulty: {
      easy: createEmptySlot(),
      normal: createEmptySlot(),
      hard: createEmptySlot(),
      nightmare: createEmptySlot(),
    },
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;

    if (parsed.byDifficulty && typeof parsed.byDifficulty === 'object') {
      const byDifficulty = {
        easy: sanitizeSlot(parsed.byDifficulty.easy),
        normal: sanitizeSlot(parsed.byDifficulty.normal),
        hard: sanitizeSlot(parsed.byDifficulty.hard),
        nightmare: sanitizeSlot(parsed.byDifficulty.nightmare),
      };
      const unlocked =
        Boolean(parsed.nightmareUnlocked) ||
        BOSS_ROSTER.every((b) => byDifficulty.normal.defeated.includes(b.id)) ||
        BOSS_ROSTER.every((b) => byDifficulty.hard.defeated.includes(b.id)) ||
        byDifficulty.nightmare.defeated.length > 0;
      return {
        version: 2,
        nightmareUnlocked: unlocked,
        byDifficulty,
      };
    }

    // Migrate legacy v1.0.0 / v1.1.0 flat saves into independent per-difficulty slots
    const byDiff = parsed.bestTimesByDiff && typeof parsed.bestTimesByDiff === 'object' ? parsed.bestTimesByDiff : null;
    const rushByDiff =
      parsed.bossRushBestByDiff && typeof parsed.bossRushBestByDiff === 'object' ? parsed.bossRushBestByDiff : null;
    const legacyBest = parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {};
    const legacyDefeated = Array.isArray(parsed.defeated) ? parsed.defeated : [];

    const easyBest = byDiff?.easy && typeof byDiff.easy === 'object' ? byDiff.easy : {};
    const hardBest = byDiff?.hard && typeof byDiff.hard === 'object' ? byDiff.hard : {};
    const normalBest = byDiff?.normal && typeof byDiff.normal === 'object' ? byDiff.normal : legacyBest;

    const easyDefeated = Object.keys(easyBest);
    const hardDefeated = [
      ...new Set([...(Array.isArray(parsed.hardDefeated) ? parsed.hardDefeated : []), ...Object.keys(hardBest)]),
    ];
    const easyOnlyOrHard = new Set([...easyDefeated, ...hardDefeated]);
    const normalDefeated = byDiff
      ? [...new Set([...Object.keys(normalBest), ...legacyDefeated.filter((id) => !easyOnlyOrHard.has(id))])]
      : legacyDefeated;

    const easyRushBest = typeof rushByDiff?.easy === 'number' ? rushByDiff.easy : null;
    const hardRushBest = typeof rushByDiff?.hard === 'number' ? rushByDiff.hard : null;
    const normalRushBest =
      typeof rushByDiff?.normal === 'number'
        ? rushByDiff.normal
        : easyRushBest === null && hardRushBest === null && typeof parsed.bossRushBest === 'number'
        ? parsed.bossRushBest
        : null;

    const normalSet = new Set(normalDefeated);
    const hardSet = new Set(hardDefeated);
    const easySet = new Set(easyDefeated);
    const routeBadges = (list) => {
      const out = { easy: [], normal: [], hard: [] };
      if (!Array.isArray(list)) return out;
      for (const id of list) {
        if (normalSet.has(id)) out.normal.push(id);
        else if (hardSet.has(id)) out.hard.push(id);
        else if (easySet.has(id)) out.easy.push(id);
      }
      return out;
    };
    const routedNoHit = routeBadges(parsed.noHit);
    const routedNoFlask = routeBadges(parsed.noFlask);
    const legacyRushNoHit = Boolean(parsed.bossRushNoHit);
    const normalRushNoHit = legacyRushNoHit && normalRushBest !== null;
    const hardRushNoHit = legacyRushNoHit && !normalRushNoHit && hardRushBest !== null;
    const easyRushNoHit = legacyRushNoHit && !normalRushNoHit && !hardRushNoHit && easyRushBest !== null;

    const migrated = {
      easy: sanitizeSlot({
        defeated: easyDefeated,
        bestTimes: easyBest,
        noHit: routedNoHit.easy,
        noFlask: routedNoFlask.easy,
        bossRushBest: easyRushBest,
        bossRushNoHit: easyRushNoHit,
      }),
      normal: sanitizeSlot({
        defeated: normalDefeated,
        bestTimes: normalBest,
        noHit: routedNoHit.normal,
        noFlask: routedNoFlask.normal,
        bossRushBest: normalRushBest,
        bossRushNoHit: normalRushNoHit,
      }),
      hard: sanitizeSlot({
        defeated: hardDefeated,
        bestTimes: hardBest,
        noHit: routedNoHit.hard,
        noFlask: routedNoFlask.hard,
        bossRushBest: hardRushBest,
        bossRushNoHit: hardRushNoHit,
      }),
      nightmare: createEmptySlot(),
    };
    const migratedNightmareUnlocked =
      BOSS_ROSTER.every((b) => migrated.normal.defeated.includes(b.id)) ||
      BOSS_ROSTER.every((b) => migrated.hard.defeated.includes(b.id));

    return {
      version: 2,
      nightmareUnlocked: migratedNightmareUnlocked,
      byDifficulty: migrated,
    };
  } catch {
    return fallback;
  }
}

export function isNightmareUnlocked(allProgress = loadAllProgress()) {
  if (!allProgress?.byDifficulty) return false;
  if (allProgress.nightmareUnlocked) return true;
  const { normal, hard, nightmare } = allProgress.byDifficulty;
  return (
    BOSS_ROSTER.every((b) => normal.defeated.includes(b.id)) ||
    BOSS_ROSTER.every((b) => hard.defeated.includes(b.id)) ||
    nightmare.defeated.length > 0
  );
}

export function getAvailableDifficulties(allProgress = loadAllProgress()) {
  return isNightmareUnlocked(allProgress) ? DIFFICULTIES : ['easy', 'normal', 'hard'];
}

export function saveAllProgress(allProgress) {
  try {
    const unlocked = isNightmareUnlocked(allProgress);
    const allEmpty = DIFFICULTIES.every((d) => isSlotEmpty(allProgress.byDifficulty[d]));
    if (allEmpty && !unlocked) {
      window.localStorage.removeItem(STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 2, nightmareUnlocked: unlocked, byDifficulty: allProgress.byDifficulty })
      );
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadProgress(difficulty = 'normal') {
  const diff = normalizeDifficulty(difficulty);
  return loadAllProgress().byDifficulty[diff];
}

export function saveProgress(progress, difficulty = 'normal') {
  const diff = normalizeDifficulty(difficulty);
  const all = loadAllProgress();
  all.byDifficulty[diff] = sanitizeSlot(progress);
  saveAllProgress(all);
}

export function resetProgress(difficulty = 'normal') {
  const diff = normalizeDifficulty(difficulty);
  const all = loadAllProgress();
  all.byDifficulty[diff] = createEmptySlot();
  saveAllProgress(all);
  return all.byDifficulty[diff];
}

export function markBossDefeated(bossId, timeSec, { noHit = false, noFlask = false, difficulty = 'normal' } = {}) {
  const diff = normalizeDifficulty(difficulty);
  const all = loadAllProgress();
  const slot = all.byDifficulty[diff];
  const rounded = Number(timeSec.toFixed(1));
  if (!slot.defeated.includes(bossId)) {
    slot.defeated.push(bossId);
  }
  if (typeof slot.bestTimes[bossId] !== 'number' || rounded < slot.bestTimes[bossId]) {
    slot.bestTimes[bossId] = rounded;
  }
  if (noHit && !slot.noHit.includes(bossId)) {
    slot.noHit.push(bossId);
  }
  if (noFlask && !slot.noFlask.includes(bossId)) {
    slot.noFlask.push(bossId);
  }
  if (
    diff === 'nightmare' ||
    ((diff === 'normal' || diff === 'hard') && BOSS_ROSTER.every((b) => slot.defeated.includes(b.id)))
  ) {
    all.nightmareUnlocked = true;
  }
  saveAllProgress(all);
  return slot;
}

export function markBossRushComplete(totalTimeSec, { noHit = false, difficulty = 'normal' } = {}) {
  const diff = normalizeDifficulty(difficulty);
  const all = loadAllProgress();
  const slot = all.byDifficulty[diff];
  const rounded = Number(totalTimeSec.toFixed(1));
  if (typeof slot.bossRushBest !== 'number' || rounded < slot.bossRushBest) {
    slot.bossRushBest = rounded;
  }
  if (noHit) {
    slot.bossRushNoHit = true;
  }
  saveAllProgress(all);
  return slot;
}

export function isBossRushUnlocked(progress = loadProgress()) {
  return BOSS_ROSTER.every((b) => progress.defeated.includes(b.id));
}

const HUB_LANG_KEY = 'games_hub_lang_v1';
const SITE_LANG_KEY = 'site-lang';
const VALID_LANGS = ['zh-Hant', 'en', 'ja'];
export const LANG_STORAGE_KEYS = [SETTINGS_KEY, HUB_LANG_KEY, SITE_LANG_KEY];

let hasExplicitLang = false;

function detectBrowserLang() {
  try {
    const nav = (typeof navigator !== 'undefined' && (navigator.language || navigator.languages?.[0])) || '';
    const lower = String(nav).toLowerCase();
    if (lower.startsWith('ja')) return 'ja';
    if (lower.startsWith('en')) return 'en';
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS.lang;
}

function isPlainObject(val) {
  return val !== null && typeof val === 'object' && !Array.isArray(val);
}

export function resolvePreferredLang() {
  hasExplicitLang = false;
  const fallbackLang = detectBrowserLang();
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (isPlainObject(parsed) && VALID_LANGS.includes(parsed.lang)) {
          hasExplicitLang = true;
          return parsed.lang;
        }
      } catch {
        // ignore malformed settings JSON and fall through to hub/site fallback
      }
    }
    const hubLang = window.localStorage.getItem(HUB_LANG_KEY);
    if (VALID_LANGS.includes(hubLang)) return hubLang;
    const siteLang = window.localStorage.getItem(SITE_LANG_KEY);
    if (VALID_LANGS.includes(siteLang)) return siteLang;
  } catch {
    // ignore
  }
  return fallbackLang;
}

function detectReducedMotion() {
  try {
    return Boolean(typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);
  } catch {
    return false;
  }
}

export function loadSettings() {
  const lang = resolvePreferredLang();
  const defaultReducedShake = detectReducedMotion();
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SETTINGS,
        lang,
        reducedShake: defaultReducedShake,
      };
    }
    const parsed = JSON.parse(raw);
    if (!isPlainObject(parsed)) {
      return {
        ...DEFAULT_SETTINGS,
        lang,
        reducedShake: defaultReducedShake,
      };
    }
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      lang,
      bgmEnabled: Boolean(parsed.bgmEnabled ?? DEFAULT_SETTINGS.bgmEnabled),
      bgmVolume: Math.max(0, Math.min(100, Number(parsed.bgmVolume ?? DEFAULT_SETTINGS.bgmVolume))),
      sfxEnabled: Boolean(parsed.sfxEnabled ?? DEFAULT_SETTINGS.sfxEnabled),
      sfxVolume: Math.max(0, Math.min(100, Number(parsed.sfxVolume ?? DEFAULT_SETTINGS.sfxVolume))),
      mouseSensitivity: Math.max(0.5, Math.min(2.0, Number(parsed.mouseSensitivity ?? DEFAULT_SETTINGS.mouseSensitivity))),
      pointerLock: Boolean(parsed.pointerLock ?? DEFAULT_SETTINGS.pointerLock),
      bloom: Boolean(parsed.bloom ?? DEFAULT_SETTINGS.bloom),
      reducedShake: Boolean(parsed.reducedShake ?? defaultReducedShake),
      gamepadRumble: Boolean(parsed.gamepadRumble ?? DEFAULT_SETTINGS.gamepadRumble),
      difficulty: DIFFICULTIES.includes(parsed.difficulty) ? parsed.difficulty : 'normal',
    };
  } catch {
    return { ...DEFAULT_SETTINGS, lang, reducedShake: defaultReducedShake };
  }
}

export function saveSettings(settings, { persistLang = false } = {}) {
  try {
    if (persistLang && VALID_LANGS.includes(settings?.lang)) {
      hasExplicitLang = true;
    }
    const toStore = { ...settings };
    if (!hasExplicitLang) {
      delete toStore.lang;
    }
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(toStore));
  } catch {
    // Ignore storage errors
  }
}

export function isBossUnlocked(bossId, progress = loadProgress()) {
  const idx = BOSS_ROSTER.findIndex((b) => b.id === bossId);
  if (idx < 0) return false;
  if (!BOSS_ROSTER[idx].implemented) return false;
  if (idx === 0) return true;
  const prevId = BOSS_ROSTER[idx - 1].id;
  return progress.defeated.includes(bossId) || progress.defeated.includes(prevId);
}

export function getHighestUnlockedBossId(progress = loadProgress()) {
  let highest = BOSS_ROSTER[0].id;
  for (const boss of BOSS_ROSTER) {
    if (isBossUnlocked(boss.id, progress)) {
      highest = boss.id;
    }
  }
  return highest;
}
