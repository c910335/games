/**
 * Ten Lords Pantheon Registry (十王殿堂) & Sequential Unlock Progression.
 * Bosses unlock strictly in order: defeating Boss #N unlocks Boss #(N+1),
 * while any previously unlocked/defeated Boss can be challenged again at any time.
 */

const STORAGE_KEY = 'ember_knight_pantheon_v1';

export const BOSS_ROSTER = [
  {
    id: 'ashval',
    index: 1,
    name: '餘燼騎士・阿什瓦爾',
    subtitle: 'ASHVAL, KNIGHT OF THE HOLLOW CROWN',
    arenaName: '廢墟競技場',
    arenaTheme: 'colosseum',
    bgmTheme: 'ashval',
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
    styleTag: '巨型血狼・啃咬抓技・二條血復活',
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
    styleTag: '戰斧重盾防禦・重擊破盾・冰柱',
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
  const fallback = { defeated: [], bestTimes: {} };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      defeated: Array.isArray(parsed.defeated) ? parsed.defeated : [],
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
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
  const empty = { defeated: [], bestTimes: {} };
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  return empty;
}

export function markBossDefeated(bossId, timeSec) {
  const prog = loadProgress();
  if (!prog.defeated.includes(bossId)) {
    prog.defeated.push(bossId);
  }
  const prevBest = prog.bestTimes[bossId];
  if (typeof prevBest !== 'number' || timeSec < prevBest) {
    prog.bestTimes[bossId] = Number(timeSec.toFixed(1));
  }
  saveProgress(prog);
  return prog;
}

export function isBossUnlocked(bossId, progress = loadProgress()) {
  const idx = BOSS_ROSTER.findIndex((b) => b.id === bossId);
  if (idx < 0) return false;
  if (!BOSS_ROSTER[idx].implemented) return false;
  if (idx === 0) return true;
  const prevId = BOSS_ROSTER[idx - 1].id;
  return progress.defeated.includes(prevId);
}
