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
  difficulty: 'normal', // 'easy' (1.0x HP) | 'normal' (1.6x HP) | 'hard' (1.6x HP, 1.6x Boss DMG)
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

export function loadProgress() {
  const fallback = {
    defeated: [],
    hardDefeated: [],
    bestTimes: {},
    bestTimesByDiff: { easy: {}, normal: {}, hard: {} },
    noHit: [],
    noFlask: [],
    bossRushBest: null,
    bossRushBestByDiff: {},
    bossRushNoHit: false,
    bossRushHard: false,
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const byDiff = parsed.bestTimesByDiff && typeof parsed.bestTimesByDiff === 'object' ? parsed.bestTimesByDiff : null;
    const legacyBestTimes = parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {};
    const normalTimes =
      byDiff && byDiff.normal && typeof byDiff.normal === 'object'
        ? { ...byDiff.normal }
        : { ...legacyBestTimes };
    const rushByDiff =
      parsed.bossRushBestByDiff && typeof parsed.bossRushBestByDiff === 'object'
        ? { ...parsed.bossRushBestByDiff }
        : typeof parsed.bossRushBest === 'number'
        ? { normal: parsed.bossRushBest }
        : {};
    return {
      defeated: Array.isArray(parsed.defeated) ? parsed.defeated : [],
      hardDefeated: Array.isArray(parsed.hardDefeated) ? parsed.hardDefeated : [],
      bestTimes: legacyBestTimes,
      bestTimesByDiff: {
        easy: byDiff?.easy && typeof byDiff.easy === 'object' ? { ...byDiff.easy } : {},
        normal: normalTimes,
        hard: byDiff?.hard && typeof byDiff.hard === 'object' ? { ...byDiff.hard } : {},
      },
      noHit: Array.isArray(parsed.noHit) ? parsed.noHit : [],
      noFlask: Array.isArray(parsed.noFlask) ? parsed.noFlask : [],
      bossRushBest: typeof parsed.bossRushBest === 'number' ? parsed.bossRushBest : null,
      bossRushBestByDiff: rushByDiff,
      bossRushNoHit: Boolean(parsed.bossRushNoHit),
      bossRushHard: Boolean(parsed.bossRushHard),
    };
  } catch {
    return fallback;
  }
}

export function saveProgress(progress) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function resetProgress() {
  const empty = {
    defeated: [],
    hardDefeated: [],
    bestTimes: {},
    bestTimesByDiff: { easy: {}, normal: {}, hard: {} },
    noHit: [],
    noFlask: [],
    bossRushBest: null,
    bossRushBestByDiff: {},
    bossRushNoHit: false,
    bossRushHard: false,
  };
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return empty;
}

export function markBossDefeated(bossId, timeSec, { noHit = false, noFlask = false, difficulty = 'normal' } = {}) {
  const prog = loadProgress();
  const diff = ['easy', 'normal', 'hard'].includes(difficulty) ? difficulty : 'normal';
  const rounded = Number(timeSec.toFixed(1));
  if (!prog.defeated.includes(bossId)) {
    prog.defeated.push(bossId);
  }
  if (diff === 'hard' && !prog.hardDefeated.includes(bossId)) {
    prog.hardDefeated.push(bossId);
  }
  const diffMap = prog.bestTimesByDiff[diff] || (prog.bestTimesByDiff[diff] = {});
  if (typeof diffMap[bossId] !== 'number' || rounded < diffMap[bossId]) {
    diffMap[bossId] = rounded;
  }
  // Recompute summary bestTimes[bossId] from Standard/Hard clears whenever any exist
  // (Easy clears never overwrite Standard/Hard or legacy records!).
  const nonEasy = [prog.bestTimesByDiff.normal?.[bossId], prog.bestTimesByDiff.hard?.[bossId]].filter(
    (v) => typeof v === 'number'
  );
  if (nonEasy.length > 0) {
    prog.bestTimes[bossId] = Math.min(...nonEasy);
  } else if (typeof prog.bestTimesByDiff.easy?.[bossId] === 'number') {
    prog.bestTimes[bossId] = prog.bestTimesByDiff.easy[bossId];
  }
  if (noHit && !prog.noHit.includes(bossId)) {
    prog.noHit.push(bossId);
  }
  if (noFlask && !prog.noFlask.includes(bossId)) {
    prog.noFlask.push(bossId);
  }
  saveProgress(prog);
  return prog;
}

export function markBossRushComplete(totalTimeSec, { noHit = false, difficulty = 'normal' } = {}) {
  const prog = loadProgress();
  const diff = ['easy', 'normal', 'hard'].includes(difficulty) ? difficulty : 'normal';
  const rounded = Number(totalTimeSec.toFixed(1));
  const prevDiffBest = prog.bossRushBestByDiff[diff];
  if (typeof prevDiffBest !== 'number' || rounded < prevDiffBest) {
    prog.bossRushBestByDiff[diff] = rounded;
  }
  const nonEasyRush = [prog.bossRushBestByDiff.normal, prog.bossRushBestByDiff.hard].filter(
    (v) => typeof v === 'number'
  );
  if (nonEasyRush.length > 0) {
    prog.bossRushBest = Math.min(...nonEasyRush);
  } else if (typeof prog.bossRushBestByDiff.easy === 'number') {
    prog.bossRushBest = prog.bossRushBestByDiff.easy;
  }
  if (noHit) {
    prog.bossRushNoHit = true;
  }
  if (diff === 'hard') {
    prog.bossRushHard = true;
  }
  saveProgress(prog);
  return prog;
}

export function isBossRushUnlocked(progress = loadProgress()) {
  return BOSS_ROSTER.every((b) => progress.defeated.includes(b.id));
}

const HUB_LANG_KEY = 'games_hub_lang_v1';
const VALID_LANGS = ['zh-Hant', 'en', 'ja'];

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

export function loadSettings() {
  const fallbackLang = detectBrowserLang();
  try {
    const hubLang = window.localStorage.getItem(HUB_LANG_KEY);
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return {
        ...DEFAULT_SETTINGS,
        lang: VALID_LANGS.includes(hubLang) ? hubLang : fallbackLang,
      };
    }
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      // Prefer shared Hub language key whenever valid (saveSettings keeps both keys mirrored!)
      lang: VALID_LANGS.includes(hubLang)
        ? hubLang
        : VALID_LANGS.includes(parsed.lang)
        ? parsed.lang
        : fallbackLang,
      bgmEnabled: Boolean(parsed.bgmEnabled ?? DEFAULT_SETTINGS.bgmEnabled),
      bgmVolume: Math.max(0, Math.min(100, Number(parsed.bgmVolume ?? DEFAULT_SETTINGS.bgmVolume))),
      sfxEnabled: Boolean(parsed.sfxEnabled ?? DEFAULT_SETTINGS.sfxEnabled),
      sfxVolume: Math.max(0, Math.min(100, Number(parsed.sfxVolume ?? DEFAULT_SETTINGS.sfxVolume))),
      mouseSensitivity: Math.max(0.5, Math.min(2.0, Number(parsed.mouseSensitivity ?? DEFAULT_SETTINGS.mouseSensitivity))),
      pointerLock: Boolean(parsed.pointerLock ?? DEFAULT_SETTINGS.pointerLock),
      bloom: Boolean(parsed.bloom ?? DEFAULT_SETTINGS.bloom),
      reducedShake: Boolean(parsed.reducedShake ?? DEFAULT_SETTINGS.reducedShake),
      gamepadRumble: Boolean(parsed.gamepadRumble ?? DEFAULT_SETTINGS.gamepadRumble),
      difficulty: ['easy', 'normal', 'hard'].includes(parsed.difficulty) ? parsed.difficulty : 'normal',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    if (VALID_LANGS.includes(settings?.lang)) {
      window.localStorage.setItem(HUB_LANG_KEY, settings.lang);
    }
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
  return progress.defeated.includes(prevId);
}
