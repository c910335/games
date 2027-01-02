/**
 * Railburst (無盡破關列車 / 無尽突破トレイン) — Mathematically Calibrated Game Data SSOT
 * - 6 Scenic Biomes with procedural terrain & weather palettes
 * - 4 Unlockable Locomotives (including endgame Astral Sovereign)
 * - 12 Synergy Cars (Lv.1 -> Lv.2 Silver -> Lv.3 Golden Ace) + 3 Train Set Synergies
 * - 10 Permanent Depot Engineering Upgrades (ROI & payback-period calibrated)
 * - 4 Gate Archetypes, 4 Boss Track-Switch Events, Steam Overdrive Fever & 15 Milestones
 */

export const MAX_CARS = 24;

export const BIOMES = [
  {
    id: 'forest',
    fromStation: 1,
    skyTop: '#16426e',
    skyMid: '#4c94c9',
    skyHorizon: '#d9f0c2',
    skyBot: '#1d3826',
    groundColor: '#4c8c4a',
    groundAccent: '#336b39',
    horizonColor: '#234f36',
    propColor: '#2a7542',
    propStyle: 'forest',
    celestial: 'sunbeams',
    weather: 'leaves',
    lightColor: '#fff4d6',
    hemiSky: '#c4ebff',
    hemiGround: '#24422a',
    rimColor: '#9cff85',
    gateColor: '#6e492e',
    accent: '#88f078',
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  },
  {
    id: 'town',
    fromStation: 3,
    skyTop: '#24589c',
    skyMid: '#68a6db',
    skyHorizon: '#ffe4ba',
    skyBot: '#40342b',
    groundColor: '#9eb876',
    groundAccent: '#7d9960',
    horizonColor: '#6d5e57',
    propColor: '#c95c47',
    propStyle: 'town',
    celestial: 'sun',
    weather: 'mist',
    lightColor: '#ffeed1',
    hemiSky: '#d4eeff',
    hemiGround: '#4a3d33',
    rimColor: '#ffd485',
    gateColor: '#8c4e38',
    accent: '#ffc46b',
    scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33],
  },
  {
    id: 'savanna',
    fromStation: 5,
    skyTop: '#235c9e',
    skyMid: '#7cb5db',
    skyHorizon: '#ffe4a3',
    skyBot: '#6b4d23',
    groundColor: '#c9a952',
    groundAccent: '#9e7c33',
    horizonColor: '#7a592b',
    propColor: '#4c7a34',
    propStyle: 'savanna',
    celestial: 'sun',
    weather: 'dust',
    lightColor: '#fff0c4',
    hemiSky: '#ffe3a8',
    hemiGround: '#593e1a',
    rimColor: '#ffd26b',
    gateColor: '#7d542d',
    accent: '#ffd866',
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  },
  {
    id: 'autumn',
    fromStation: 7,
    skyTop: '#243e6e',
    skyMid: '#7d8ab8',
    skyHorizon: '#ffd4a3',
    skyBot: '#3d1e18',
    groundColor: '#a65e32',
    groundAccent: '#7d3b22',
    horizonColor: '#692a24',
    propColor: '#d94c26',
    propStyle: 'autumn',
    celestial: 'sun',
    weather: 'leaves',
    lightColor: '#ffe4bd',
    hemiSky: '#ffd9ad',
    hemiGround: '#4a2117',
    rimColor: '#ff9642',
    gateColor: '#7a2f22',
    accent: '#ff9e4a',
    scale: [293.66, 329.63, 392.0, 440.0, 493.88, 587.33],
  },
  {
    id: 'coast',
    fromStation: 9,
    skyTop: '#12549c',
    skyMid: '#3aa4de',
    skyHorizon: '#ffeac2',
    skyBot: '#186b8c',
    groundColor: '#e8cfa0',
    groundAccent: '#3aa8d6',
    horizonColor: '#287ea6',
    propColor: '#369954',
    propStyle: 'coast',
    celestial: 'sunbeams',
    weather: 'spray',
    lightColor: '#fff6de',
    hemiSky: '#bceeff',
    hemiGround: '#24667d',
    rimColor: '#6ef2ff',
    gateColor: '#367c9c',
    accent: '#4eeeff',
    scale: [329.63, 369.99, 415.3, 493.88, 554.37, 659.25],
  },
  {
    id: 'oasis',
    fromStation: 11,
    skyTop: '#174c8c',
    skyMid: '#599cd4',
    skyHorizon: '#ffe6ad',
    skyBot: '#6e4d23',
    groundColor: '#e0bc72',
    groundAccent: '#c29248',
    horizonColor: '#9c6e34',
    propColor: '#388744',
    propStyle: 'oasis',
    celestial: 'sun',
    weather: 'dust',
    lightColor: '#fff0c7',
    hemiSky: '#ffe7b3',
    hemiGround: '#63431c',
    rimColor: '#ffcf5c',
    gateColor: '#a67638',
    accent: '#ffd86b',
    scale: [293.66, 311.13, 369.99, 392.0, 440.0, 587.33],
  },
  {
    id: 'metro',
    fromStation: 13,
    skyTop: '#0a0f26',
    skyMid: '#1f2654',
    skyHorizon: '#ff6699',
    skyBot: '#111524',
    groundColor: '#2c3140',
    groundAccent: '#3e475c',
    horizonColor: '#262f4d',
    propColor: '#48608a',
    propStyle: 'metro',
    celestial: 'moon',
    weather: 'sparks',
    lightColor: '#d9e6ff',
    hemiSky: '#80a8ff',
    hemiGround: '#1a1e30',
    rimColor: '#ff52b4',
    gateColor: '#3a4666',
    accent: '#4df6ff',
    scale: [349.23, 392.0, 440.0, 523.25, 587.33, 698.46],
  },
  {
    id: 'alpine',
    fromStation: 15,
    skyTop: '#060e26',
    skyMid: '#132b59',
    skyHorizon: '#2c6496',
    skyBot: '#09142b',
    groundColor: '#d0e6f7',
    groundAccent: '#98bddb',
    horizonColor: '#365882',
    propColor: '#1b5c4d',
    propStyle: 'pine',
    celestial: 'aurora',
    weather: 'snow',
    lightColor: '#e8f0ff',
    hemiSky: '#a8d4ff',
    hemiGround: '#243a5c',
    rimColor: '#48ffd4',
    gateColor: '#8f5932',
    accent: '#48ffd4',
    scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  },
  {
    id: 'glacier',
    fromStation: 17,
    skyTop: '#0a2b52',
    skyMid: '#2475a6',
    skyHorizon: '#b5f5ff',
    skyBot: '#0b3859',
    groundColor: '#1e6e94',
    groundAccent: '#8ce3f5',
    horizonColor: '#469ac2',
    propColor: '#d8f5ff',
    propStyle: 'glacier',
    celestial: 'aurora',
    weather: 'snow',
    lightColor: '#e6f9ff',
    hemiSky: '#b5f2ff',
    hemiGround: '#134663',
    rimColor: '#66f7ff',
    gateColor: '#327ca3',
    accent: '#78faff',
    scale: [329.63, 369.99, 440.0, 493.88, 554.37, 659.25],
  },
  {
    id: 'canyon',
    fromStation: 19,
    skyTop: '#2c1538',
    skyMid: '#943a2c',
    skyHorizon: '#ffb866',
    skyBot: '#381710',
    groundColor: '#d47448',
    groundAccent: '#9e4424',
    horizonColor: '#7a2f22',
    propColor: '#3f7d44',
    propStyle: 'cactus',
    celestial: 'sun',
    weather: 'dust',
    lightColor: '#ffd28c',
    hemiSky: '#ffbe82',
    hemiGround: '#4a1d14',
    rimColor: '#ff7e47',
    gateColor: '#7d4b34',
    accent: '#ffa852',
    scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33],
  },
  {
    id: 'sakura',
    fromStation: 21,
    skyTop: '#1c1030',
    skyMid: '#59295e',
    skyHorizon: '#ff9ec2',
    skyBot: '#24122e',
    groundColor: '#382540',
    groundAccent: '#5c345e',
    horizonColor: '#4f2857',
    propColor: '#ff9ec8',
    propStyle: 'sakura',
    celestial: 'moon',
    weather: 'petals',
    lightColor: '#ffd9eb',
    hemiSky: '#ffb8dc',
    hemiGround: '#331b3b',
    rimColor: '#ff8cc2',
    gateColor: '#b53138',
    accent: '#ffa3ce',
    scale: [293.66, 329.63, 392.0, 440.0, 523.25, 587.33],
  },
  {
    id: 'clockwork',
    fromStation: 23,
    skyTop: '#141724',
    skyMid: '#3d3124',
    skyHorizon: '#f5be58',
    skyBot: '#1c1814',
    groundColor: '#2e251d',
    groundAccent: '#4f3a24',
    horizonColor: '#594227',
    propColor: '#e8b954',
    propStyle: 'clockwork',
    celestial: 'orrery',
    weather: 'sparks',
    lightColor: '#ffe2a6',
    hemiSky: '#f0cf88',
    hemiGround: '#291e14',
    rimColor: '#5ce6d6',
    gateColor: '#7a5729',
    accent: '#ffd166',
    scale: [293.66, 349.23, 392.0, 440.0, 523.25, 587.33],
  },
  {
    id: 'mirror',
    fromStation: 25,
    skyTop: '#162854',
    skyMid: '#3a7c9c',
    skyHorizon: '#ffb6c8',
    skyBot: '#1d4466',
    groundColor: '#5fa8c9',
    groundAccent: '#8fd2e6',
    horizonColor: '#386b8c',
    propColor: '#e85d52',
    propStyle: 'mirror',
    celestial: 'mirror_sunset',
    weather: 'lanterns',
    lightColor: '#ffe0cc',
    hemiSky: '#b5eeff',
    hemiGround: '#245275',
    rimColor: '#ff9cc4',
    gateColor: '#b3443c',
    accent: '#7ceeff',
    scale: [329.63, 369.99, 415.3, 493.88, 554.37, 659.25],
  },
  {
    id: 'cloud',
    fromStation: 27,
    skyTop: '#163b78',
    skyMid: '#4889d4',
    skyHorizon: '#ffe4b8',
    skyBot: '#295794',
    groundColor: '#eef5ff',
    groundAccent: '#c4daf7',
    horizonColor: '#6994c9',
    propColor: '#d4e5ff',
    propStyle: 'cloud',
    celestial: 'sunbeams',
    weather: 'mist',
    lightColor: '#fff3d6',
    hemiSky: '#d9eeff',
    hemiGround: '#5478a8',
    rimColor: '#ffda85',
    gateColor: '#4c71ad',
    accent: '#9cd8ff',
    scale: [349.23, 392.0, 440.0, 523.25, 587.33, 698.46],
  },
  {
    id: 'emerald',
    fromStation: 29,
    skyTop: '#081f24',
    skyMid: '#134d4a',
    skyHorizon: '#63e8b5',
    skyBot: '#0d2e2d',
    groundColor: '#1d453d',
    groundAccent: '#2c6b58',
    horizonColor: '#1a574d',
    propColor: '#36d99a',
    propStyle: 'emerald',
    celestial: 'mist_moon',
    weather: 'fireflies',
    lightColor: '#c4ffe2',
    hemiSky: '#78f0c8',
    hemiGround: '#13332b',
    rimColor: '#54ffd0',
    gateColor: '#2c6e58',
    accent: '#5effb8',
    scale: [261.63, 311.13, 349.23, 392.0, 466.16, 523.25],
  },
  {
    id: 'coral',
    fromStation: 31,
    skyTop: '#051a33',
    skyMid: '#0d4e73',
    skyHorizon: '#42e8dc',
    skyBot: '#0a2d4a',
    groundColor: '#123e59',
    groundAccent: '#1f6482',
    horizonColor: '#155473',
    propColor: '#ff6ba6',
    propStyle: 'coral',
    celestial: 'abyss_rays',
    weather: 'bubbles',
    lightColor: '#a8f6ff',
    hemiSky: '#5ce8f5',
    hemiGround: '#0c2b42',
    rimColor: '#ff75ba',
    gateColor: '#256c85',
    accent: '#54f0e8',
    scale: [329.63, 392.0, 440.0, 493.88, 587.33, 659.25],
  },
  {
    id: 'volcano',
    fromStation: 33,
    skyTop: '#1a0912',
    skyMid: '#6b1c14',
    skyHorizon: '#ff6e26',
    skyBot: '#240a08',
    groundColor: '#2d2122',
    groundAccent: '#692314',
    horizonColor: '#4a1814',
    propColor: '#e85224',
    propStyle: 'spire',
    celestial: 'eclipse',
    weather: 'embers',
    lightColor: '#ffab73',
    hemiSky: '#ff7d52',
    hemiGround: '#2e0e0a',
    rimColor: '#ff4818',
    gateColor: '#4a3f46',
    accent: '#ff7340',
    scale: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],
  },
  {
    id: 'astral',
    fromStation: 35,
    skyTop: '#08051c',
    skyMid: '#241659',
    skyHorizon: '#9e6bff',
    skyBot: '#0f0929',
    groundColor: '#1c143d',
    groundAccent: '#382475',
    horizonColor: '#3b2478',
    propColor: '#b38aff',
    propStyle: 'crystal',
    celestial: 'planet',
    weather: 'stars',
    lightColor: '#e4d6ff',
    hemiSky: '#b094ff',
    hemiGround: '#1a1140',
    rimColor: '#7ae8ff',
    gateColor: '#5e4ab3',
    accent: '#c7a6ff',
    scale: [392.0, 440.0, 493.88, 587.33, 659.25, 783.99],
  },
];

export const LOCOMOTIVES = [
  {
    id: 'crimson',
    cost: 0,
    ocBaseCost: 480,
    bodyColor: '#cf362d',
    trimColor: '#e8bc54',
    ramMult: 1.0,
    steamMult: 1.0,
    fireRateMult: 1.0,
    goldMult: 1.0,
    critBonus: 0,
  },
  {
    id: 'bullet',
    cost: 900,
    ocBaseCost: 850,
    bodyColor: '#2572c4',
    trimColor: '#a8e4ff',
    ramMult: 1.05,
    steamMult: 1.12,
    fireRateMult: 1.32,
    goldMult: 1.16,
    critBonus: 0.06,
  },
  {
    id: 'juggernaut',
    cost: 4200,
    ocBaseCost: 2400,
    bodyColor: '#c9932c',
    trimColor: '#fff0a8',
    ramMult: 1.65,
    steamMult: 1.5,
    fireRateMult: 1.12,
    goldMult: 1.3,
    critBonus: 0.08,
  },
  {
    id: 'astral',
    cost: 18000,
    ocBaseCost: 6500,
    bodyColor: '#5e3ec9',
    trimColor: '#ffe77a',
    ramMult: 1.55,
    steamMult: 1.55,
    fireRateMult: 1.4,
    goldMult: 1.48,
    critBonus: 0.16,
  },
];

export const TIER_MULT = [1.0, 1.0, 2.3, 5.2]; // index 1 = Lv.1, 2 = Lv.2, 3 = Lv.3
export const SYN_TIER = [1.0, 1.0, 1.9, 3.2];  // balanced aura scaling for Prism & Overdrive

export const CAR_TYPES = [
  { id: 'ram',       role: 'melee',   color: '#e6633e', unlockCost: 0,     cooldown: 1.55, basePower: 34 },
  { id: 'dynamo',    role: 'shooter', color: '#38d6ff', unlockCost: 0,     cooldown: 1.50, basePower: 24, critBonus: 0.15 },
  { id: 'catapult',  role: 'shooter', color: '#f2a438', unlockCost: 0,     cooldown: 2.20, basePower: 40, siegeBonus: 0.25 },
  { id: 'magnet',    role: 'econ',    color: '#f5cc45', unlockCost: 0,     cooldown: 0,    basePower: 35 },
  { id: 'booster',   role: 'synergy', color: '#ff6b35', unlockCost: 0,     cooldown: 0,    basePower: 1  },
  { id: 'espresso',  role: 'sustain', color: '#4cd693', unlockCost: 160,   cooldown: 0,    basePower: 24 },
  { id: 'cannon',    role: 'shooter', color: '#e8b64d', unlockCost: 360,   cooldown: 1.12, basePower: 22 },
  { id: 'frost',     role: 'shooter', color: '#78e3ff', unlockCost: 700,   cooldown: 1.80, basePower: 24 },
  { id: 'prism',     role: 'synergy', color: '#26e8b8', unlockCost: 1300,  cooldown: 0,    basePower: 22 },
  { id: 'mortar',    role: 'shooter', color: '#ff6699', unlockCost: 2400,  cooldown: 2.35, basePower: 17, burstCount: 3 },
  { id: 'mint',      role: 'econ',    color: '#ffd94a', unlockCost: 3800,  cooldown: 0,    basePower: 10 },
  { id: 'overdrive', role: 'synergy', color: '#ff3dd4', unlockCost: 6000,  cooldown: 0,    basePower: 45 },
  { id: 'furnace',   role: 'shooter', color: '#ff5a26', unlockCost: 9200,  cooldown: 1.40, basePower: 22 },
  { id: 'organ',     role: 'shooter', color: '#f5c84c', unlockCost: 14000, cooldown: 2.05, basePower: 32 },
  { id: 'roulette',  role: 'econ',    color: '#ff4fa3', unlockCost: 21000, cooldown: 2.15, basePower: 32 },
  { id: 'mirror',    role: 'synergy', color: '#4ef2ff', unlockCost: 32000, cooldown: 0,    basePower: 75 },
  { id: 'railgun',   role: 'shooter', color: '#9b7aff', unlockCost: 48000, cooldown: 2.15, basePower: 38 },
  { id: 'vortex',    role: 'shooter', color: '#7d3cff', unlockCost: 72000, cooldown: 2.35, basePower: 34 },
];

/** Mathematically calibrated 10-node Locomotive Engineering Bay (6 Endless Overclock Nodes + 4 Capped Utility Nodes) */
export const DEPOT_UPGRADES = [
  { id: 'engine',        baseCost: 50,  mult: 1.58, softCap: 10, endlessMult: 1.24, maxLv: Infinity },
  { id: 'boiler',        baseCost: 55,  mult: 1.58, softCap: 10, endlessMult: 1.24, maxLv: Infinity },
  { id: 'goldMult',      baseCost: 70,  mult: 1.68, softCap: 9,  endlessMult: 1.26, maxLv: Infinity },
  { id: 'critCore',      baseCost: 100, mult: 1.74, softCap: 8,  endlessMult: 1.26, maxLv: Infinity },
  { id: 'overdriveGear', baseCost: 110, mult: 1.76, softCap: 8,  endlessMult: 1.26, maxLv: Infinity },
  { id: 'synergyAmp',    baseCost: 140, mult: 1.88, softCap: 5,  endlessMult: 1.28, maxLv: Infinity },
  { id: 'armorPlating',  baseCost: 90,  mult: 1.72, maxLv: 8 },
  { id: 'startCar',      baseCost: 160, mult: 2.65, maxLv: 4 },
  { id: 'reroll',        baseCost: 140, mult: 2.20, maxLv: 3 },
  { id: 'smartSort',     baseCost: 2800, mult: 1.0,  maxLv: 1 },
];

/** Gate Archetypes (triggered deterministically/varied from Station 4+ for tactical flair!) */
export const GATE_ARCHETYPES = {
  standard:  { id: 'standard',  hpMult: 1.0,  goldMult: 1.0,  steamHeal: 0,  armorPct: 0,    accent: '#d4a356' },
  armored:   { id: 'armored',   hpMult: 1.15, goldMult: 1.35, steamHeal: 0,  armorPct: 0.25, accent: '#9bb4d4' },
  vault:     { id: 'vault',     hpMult: 1.08, goldMult: 2.25, steamHeal: 0,  armorPct: 0,    accent: '#ffe066' },
  steamlock: { id: 'steamlock', hpMult: 1.02, goldMult: 1.15, steamHeal: 24, armorPct: 0,    accent: '#63e8a7' },
};

/** Boss Track-Switch Fork Relics (2 choices offered after every Boss Gate St.3, 6, 9...) */
export const TRACK_FORKS = [
  { id: 'express_vault',   accent: '#ffe066' }, // Instant big gold + 3 stations +40% gold
  { id: 'royal_forge',     accent: '#c490ff' }, // Upgrade 1 random car +1 tier (or big damage boost if all Lv.3!)
  { id: 'boiler_overhaul', accent: '#63e8a7' }, // Full Steam heal + +35 run Max Steam
  { id: 'arsenal_crate',   accent: '#ff8a4c' }, // +25% permanent run damage & +1 Reroll
];

const sumValues = (obj) => Object.values(obj || {}).reduce((acc, v) => acc + (Number(v) || 0), 0);
const countGoldDex = (s) => Object.values(s.carDex || {}).filter((lv) => (Number(lv) || 0) >= 3).length;

export const ACHIEVEMENT_CATEGORIES = ['expedition', 'combat', 'consist', 'collection'];

export const ACHIEVEMENTS = [
  // Expedition & Biomes (21)
  { id: 'first_boss',      cat: 'expedition', reward: 120,        target: 3,             cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 3 },
  { id: 'reach_town',      cat: 'expedition', reward: 160,        target: 3,             cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 3 },
  { id: 'reach_savanna',   cat: 'expedition', reward: 240,        target: 5,             cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 5 },
  { id: 'reach_autumn',    cat: 'expedition', reward: 320,        target: 7,             cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 7 },
  { id: 'reach_coast',     cat: 'expedition', reward: 440,        target: 9,             cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 9 },
  { id: 'reach_oasis',     cat: 'expedition', reward: 600,        target: 11,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 11 },
  { id: 'reach_metro',     cat: 'expedition', reward: 820,        target: 13,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 13 },
  { id: 'reach_glacier',   cat: 'expedition', reward: 1200,       target: 17,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 17 },
  { id: 'reach_canyon',    cat: 'expedition', reward: 1600,       target: 19,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 19 },
  { id: 'reach_sakura',    cat: 'expedition', reward: 2200,       target: 21,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 21 },
  { id: 'reach_clockwork', cat: 'expedition', reward: 3200,       target: 23,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 23 },
  { id: 'reach_mirror',    cat: 'expedition', reward: 4600,       target: 25,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 25 },
  { id: 'reach_cloud',     cat: 'expedition', reward: 6800,       target: 27,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 27 },
  { id: 'reach_emerald',   cat: 'expedition', reward: 10000,      target: 29,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 29 },
  { id: 'reach_coral',     cat: 'expedition', reward: 15000,      target: 31,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 31 },
  { id: 'reach_volcano',   cat: 'expedition', reward: 22000,      target: 33,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 33 },
  { id: 'reach_astral',    cat: 'expedition', reward: 32000,      target: 35,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 35 },
  { id: 'reach_mirage',    cat: 'expedition', reward: 55000,      target: 37,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 37 },
  { id: 'reach_st35',      cat: 'expedition', reward: 95000,      target: 42,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 42 },
  { id: 'reach_st60',      cat: 'expedition', reward: 750000,     target: 60,            cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 60 },
  { id: 'reach_st100',     cat: 'expedition', reward: 25000000,   target: 100,           cur: (s) => s.bestStation,          check: (s) => s.bestStation >= 100 },

  // Combat & Feats (10)
  { id: 'zero_dmg_boss',   cat: 'combat',     reward: 400,        target: 1,             cur: (s) => s.stats.cleanBosses || 0, check: (s) => (s.stats.cleanBosses || 0) >= 1 },
  { id: 'clean_boss_10',   cat: 'combat',     reward: 4200,       target: 10,            cur: (s) => s.stats.cleanBosses || 0, check: (s) => (s.stats.cleanBosses || 0) >= 10 },
  { id: 'steam_fever',     cat: 'combat',     reward: 260,        target: 1,             cur: (s) => s.stats.fevers || 0,      check: (s) => (s.stats.fevers || 0) >= 1 },
  { id: 'fever_15',        cat: 'combat',     reward: 3600,       target: 15,            cur: (s) => s.stats.fevers || 0,      check: (s) => (s.stats.fevers || 0) >= 15 },
  { id: 'fever_50',        cat: 'combat',     reward: 25000,      target: 50,            cur: (s) => s.stats.fevers || 0,      check: (s) => (s.stats.fevers || 0) >= 50 },
  { id: 'crit_master',     cat: 'combat',     reward: 380,        target: 25,            cur: (s) => s.stats.crits || 0,       check: (s) => (s.stats.crits || 0) >= 25 },
  { id: 'crit_250',        cat: 'combat',     reward: 3200,       target: 250,           cur: (s) => s.stats.crits || 0,       check: (s) => (s.stats.crits || 0) >= 250 },
  { id: 'crit_1500',       cat: 'combat',     reward: 35000,      target: 1500,          cur: (s) => s.stats.crits || 0,       check: (s) => (s.stats.crits || 0) >= 1500 },
  { id: 'track_fork',      cat: 'combat',     reward: 220,        target: 1,             cur: (s) => s.stats.forks || 0,       check: (s) => (s.stats.forks || 0) >= 1 },
  { id: 'fork_15',         cat: 'combat',     reward: 4800,       target: 15,            cur: (s) => s.stats.forks || 0,       check: (s) => (s.stats.forks || 0) >= 15 },

  // Consist & Forging (9)
  { id: 'merge_lv2',       cat: 'consist',    reward: 150,        target: 1,             cur: (s) => s.stats.merges || 0,      check: (s) => (s.stats.merges || 0) >= 1 },
  { id: 'merge_lv3',       cat: 'consist',    reward: 550,        target: 3,             cur: (s) => s.stats.maxTier || 1,     check: (s) => (s.stats.maxTier || 1) >= 3 },
  { id: 'merge_30',        cat: 'consist',    reward: 2800,       target: 30,            cur: (s) => s.stats.merges || 0,      check: (s) => (s.stats.merges || 0) >= 30 },
  { id: 'merge_120',       cat: 'consist',    reward: 28000,      target: 120,           cur: (s) => s.stats.merges || 0,      check: (s) => (s.stats.merges || 0) >= 120 },
  { id: 'long_train',      cat: 'consist',    reward: 320,        target: 8,             cur: (s) => s.stats.longestTrain || 0, check: (s) => (s.stats.longestTrain || 0) >= 8 },
  { id: 'train_16',        cat: 'consist',    reward: 1800,       target: 16,            cur: (s) => s.stats.longestTrain || 0, check: (s) => (s.stats.longestTrain || 0) >= 16 },
  { id: 'train_24',        cat: 'consist',    reward: 6000,       target: 24,            cur: (s) => s.stats.longestTrain || 0, check: (s) => (s.stats.longestTrain || 0) >= 24 },
  { id: 'runs_5',          cat: 'consist',    reward: 900,        target: 5,             cur: (s) => s.stats.runs || 0,        check: (s) => (s.stats.runs || 0) >= 5 },
  { id: 'runs_20',         cat: 'consist',    reward: 8500,       target: 20,            cur: (s) => s.stats.runs || 0,        check: (s) => (s.stats.runs || 0) >= 20 },

  // Collection & Endless Growth (12)
  { id: 'unlock_8_cars',   cat: 'collection', reward: 480,        target: 8,             cur: (s) => s.unlockedCars.length,  check: (s) => s.unlockedCars.length >= 8 },
  { id: 'unlock_14_cars',  cat: 'collection', reward: 5500,       target: 14,            cur: (s) => s.unlockedCars.length,  check: (s) => s.unlockedCars.length >= 14 },
  { id: 'unlock_all_cars', cat: 'collection', reward: 24000,      target: 18,            cur: (s) => s.unlockedCars.length,  check: (s) => s.unlockedCars.length >= 18 },
  { id: 'unlock_all_loco', cat: 'collection', reward: 1600,       target: 4,             cur: (s) => s.unlockedLocos.length, check: (s) => s.unlockedLocos.length >= 4 },
  { id: 'dex_gold_6',      cat: 'collection', reward: 4500,       target: 6,             cur: (s) => countGoldDex(s),        check: (s) => countGoldDex(s) >= 6 },
  { id: 'dex_gold_18',     cat: 'collection', reward: 120000,     target: 18,            cur: (s) => countGoldDex(s),        check: (s) => countGoldDex(s) >= 18 },
  { id: 'depot_upg_30',    cat: 'collection', reward: 6000,       target: 30,            cur: (s) => sumValues(s.upgrades),  check: (s) => sumValues(s.upgrades) >= 30 },
  { id: 'depot_upg_80',    cat: 'collection', reward: 150000,     target: 80,            cur: (s) => sumValues(s.upgrades),  check: (s) => sumValues(s.upgrades) >= 80 },
  { id: 'mastery_20',      cat: 'collection', reward: 18000,      target: 20,            cur: (s) => sumValues(s.carMastery), check: (s) => sumValues(s.carMastery) >= 20 },
  { id: 'loco_oc_10',      cat: 'collection', reward: 35000,      target: 10,            cur: (s) => sumValues(s.locoOverclock), check: (s) => sumValues(s.locoOverclock) >= 10 },
  { id: 'gold_1m',         cat: 'collection', reward: 12000,      target: 1_000_000,     cur: (s) => s.gold,                 check: (s) => s.gold >= 1_000_000 },
  { id: 'gold_1b',         cat: 'collection', reward: 5_000_000,  target: 1_000_000_000, cur: (s) => s.gold,                 check: (s) => s.gold >= 1_000_000_000 },
];

export function getRerollConfig(lv = 0) {
  if (lv <= 0) return { start: 0, every: 0, cap: 0 };
  if (lv === 1) return { start: 1, every: 4, cap: 3 };
  if (lv === 2) return { start: 2, every: 3, cap: 4 };
  return { start: 3, every: 2, cap: 5 };
}

/**
 * Shifts a hex color's HSL hue by `deg` degrees for endless prismatic realm evolution (St. 21+).
 * Zero external dependencies and deterministic per station cycle!
 */
export function shiftHexHue(hex, deg, satBoost = 0, lightBoost = 0) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return hex;
  const n = parseInt(m[1], 16);
  let r = ((n >> 16) & 255) / 255;
  let g = ((n >> 8) & 255) / 255;
  let b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  let l = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  h = ((h + deg / 360) % 1 + 1) % 1;
  s = Math.max(0.08, Math.min(0.95, s + satBoost));
  l = Math.max(0.06, Math.min(0.92, l + lightBoost));
  const hue2rgb = (p, q, t) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const nr = Math.round(hue2rgb(p, q, h + 1 / 3) * 255);
  const ng = Math.round(hue2rgb(p, q, h) * 255);
  const nb = Math.round(hue2rgb(p, q, h - 1 / 3) * 255);
  return `#${((1 << 24) + (nr << 16) + (ng << 8) + nb).toString(16).slice(1)}`;
}

/**
 * 10 handcrafted dreamscape biomes switching every 2 stations (St. 1–20),
 * followed by endless prismatic mirage cycles (St. 21+) shifting hues by golden angle (137.5°)
 * + per-station sky mood progression (Arrival vs. Luminous Twilight / Boss Eclipse)!
 */
export function getBiomeForStation(station) {
  const s = Math.max(1, Math.floor(station || 1));
  const idxTotal = Math.floor((s - 1) / 2);
  const biomeIdx = idxTotal % BIOMES.length;
  const cycle = Math.floor(idxTotal / BIOMES.length);
  const subStep = (s - 1) % 2; // 0 = Radiant Arrival, 1 = Luminous Twilight
  const isBoss = s % 3 === 0;
  const base = BIOMES[biomeIdx];
  const hueShift = cycle > 0 ? Math.round((cycle * 137.5) % 360) : 0;
  const moodShift = subStep === 1 ? 14 : 0;
  const bossShift = isBoss ? -12 : 0;
  const totalSkyShift = hueShift + moodShift + bossShift;

  if (cycle === 0 && subStep === 0 && !isBoss) {
    return { ...base, biomeIdx, cycle, subStep, isBoss, variantKey: `${base.id}_c0_s0_b0` };
  }

  return {
    ...base,
    biomeIdx,
    cycle,
    subStep,
    isBoss,
    variantKey: `${base.id}_c${cycle}_s${subStep}_b${isBoss ? 1 : 0}`,
    skyTop: shiftHexHue(base.skyTop, totalSkyShift, cycle > 0 ? 0.08 : 0, isBoss ? -0.04 : 0),
    skyMid: shiftHexHue(base.skyMid, totalSkyShift, cycle > 0 ? 0.08 : 0.04, subStep === 1 ? 0.03 : 0),
    skyHorizon: shiftHexHue(base.skyHorizon, totalSkyShift * 0.85, 0.06, isBoss ? -0.03 : 0.02),
    skyBot: shiftHexHue(base.skyBot, totalSkyShift, cycle > 0 ? 0.06 : 0, isBoss ? -0.03 : 0),
    groundColor: cycle > 0 ? shiftHexHue(base.groundColor, hueShift * 0.7, 0.04, 0) : base.groundColor,
    groundAccent: cycle > 0 ? shiftHexHue(base.groundAccent, hueShift * 0.7, 0.06, 0) : base.groundAccent,
    horizonColor: shiftHexHue(base.horizonColor, hueShift * 0.8 + moodShift * 0.5, 0.04, 0),
    propColor: cycle > 0 ? shiftHexHue(base.propColor, hueShift * 0.85, 0.08, 0) : base.propColor,
    accent: shiftHexHue(base.accent, hueShift + moodShift * 0.5, 0.08, 0),
    rimColor: shiftHexHue(base.rimColor, hueShift + moodShift, 0.08, 0),
  };
}

/** Dynamic Enemy Types (Gates, Rival Armored Trains, Sky Airships, Track Colossus Bosses & Runaway Loot Convoys!) */
export const ENEMY_TYPES = {
  gate:     { id: 'gate',     hpMult: 1.0,  goldMult: 1.0,  approachBonus: 0,    targetY: 1.3,  contactZ: -1.65 },
  rival:    { id: 'rival',    hpMult: 0.94, goldMult: 1.45, approachBonus: 2.1,  targetY: 1.25, contactZ: -3.35 },
  airship:  { id: 'airship',  hpMult: 0.98, goldMult: 1.55, approachBonus: 0.2,  targetY: 3.55, contactZ: -1.85 },
  colossus: { id: 'colossus', hpMult: 1.06, goldMult: 1.35, approachBonus: -0.9, targetY: 2.25, contactZ: -2.45 },
  loot_car: { id: 'loot_car', hpMult: 0.78, goldMult: 2.6,  approachBonus: 0,    targetY: 1.15, contactZ: -1.65 },
};

export function getEnemyTypeForStation(station) {
  const s = Math.max(1, Math.floor(station || 1));
  if (s % 6 === 0) return 'colossus';
  if (s % 3 === 0) return 'gate';
  if (s >= 7 && s % 7 === 0) return 'loot_car';
  if (s >= 4 && s % 4 === 0) return 'rival';
  if (s >= 5 && s % 4 === 1) return 'airship';
  return 'gate';
}

export function getGateArchetype(station, enemyType = 'gate') {
  if (enemyType !== 'gate') return GATE_ARCHETYPES.standard;
  if (station < 4 || station % 3 === 0) return GATE_ARCHETYPES.standard;
  const mod = station % 5;
  if (mod === 0) return GATE_ARCHETYPES.vault;
  if (mod === 2) return GATE_ARCHETYPES.steamlock;
  if (mod === 4) return GATE_ARCHETYPES.armored;
  return GATE_ARCHETYPES.standard;
}

export function getCarDef(id) {
  return CAR_TYPES.find((c) => c.id === id) || CAR_TYPES[0];
}

export function getLocoDef(id) {
  return LOCOMOTIVES.find((l) => l.id === id) || LOCOMOTIVES[0];
}

function roundPrice(raw) {
  if (Number.isNaN(raw) || raw <= 0) return 0;
  if (!Number.isFinite(raw)) return Infinity;
  if (raw < 200) return Math.round(raw / 5) * 5;
  if (raw < 1000) return Math.round(raw / 10) * 10;
  if (raw < 5000) return Math.round(raw / 25) * 25;
  if (raw < 50000) return Math.round(raw / 50) * 50;
  const mag = Math.pow(10, Math.max(2, Math.floor(Math.log10(raw)) - 2));
  const rounded = Math.round(raw / mag) * mag;
  return Number.isFinite(rounded) ? rounded : Infinity;
}

export function getDepotUpgradeCost(upg, lv) {
  const level = Math.max(0, Math.floor(lv || 0));
  const cap = Number.isFinite(upg.softCap) ? upg.softCap : upg.maxLv;
  let raw;
  if (!Number.isFinite(upg.maxLv) && level > cap) {
    const baseAtCap = upg.baseCost * Math.pow(upg.mult, cap);
    raw = baseAtCap * Math.pow(upg.endlessMult || 1.26, level - cap);
  } else {
    raw = upg.baseCost * Math.pow(upg.mult, level);
  }
  return roundPrice(raw);
}

export function getCarMasteryCost(car, lv = 0) {
  const base = Math.max(220, Math.round((car.unlockCost || 220) * 0.65));
  return roundPrice(base * Math.pow(1.32, Math.max(0, Math.floor(lv || 0))));
}

export function getLocoOverclockCost(loco, lv = 0) {
  const base = loco.ocBaseCost || Math.max(450, Math.round((loco.cost || 450) * 0.55));
  return roundPrice(base * Math.pow(1.34, Math.max(0, Math.floor(lv || 0))));
}

export function getEffectiveLocoStats(loco, ocLv = 0) {
  const lv = Math.max(0, Math.floor(ocLv || 0));
  return {
    ...loco,
    ocLv: lv,
    ramMult: Number((loco.ramMult * (1 + lv * 0.14)).toFixed(2)),
    steamMult: Number((loco.steamMult * (1 + lv * 0.12)).toFixed(2)),
    fireRateMult: Number((loco.fireRateMult * (1 + lv * 0.06)).toFixed(2)),
    goldMult: Number((loco.goldMult * (1 + lv * 0.12)).toFixed(2)),
    critBonus: loco.critBonus || 0,
  };
}

export function getGateHp(station, arch = GATE_ARCHETYPES.standard, enemyType = 'gate') {
  const isBoss = station % 3 === 0;
  const eDef = ENEMY_TYPES[enemyType] || ENEMY_TYPES.gate;
  // Monte-Carlo calibrated curve: welcoming St.1-3, crisp 1.365x mid ramp & gentle endless acceleration!
  const linear = 16 + station * 14 + Math.pow(station, 1.48) * 4.8;
  const midExp = Math.pow(1.365, Math.max(0, station - 2));
  const lateExp = Math.pow(1.035, Math.max(0, station - 24));
  const base = Math.round(linear * midExp * lateExp * (arch?.hpMult || 1) * (eDef.hpMult || 1));
  return isBoss ? Math.round(base * (station <= 3 ? 1.28 : 1.32)) : base;
}

export function getGateGold(station, goldMultLv = 0, locoMult = 1.0, arch = GATE_ARCHETYPES.standard, enemyType = 'gate') {
  const isBoss = station % 3 === 0;
  const eDef = ENEMY_TYPES[enemyType] || ENEMY_TYPES.gate;
  const mult = (1 + goldMultLv * 0.22) * locoMult * (arch?.goldMult || 1) * (eDef.goldMult || 1);
  const base = Math.round((16 + station * 8 + (isBoss ? 24 : 0)) * Math.pow(1.12, Math.max(0, station - 2)));
  return Math.round(base * mult);
}

export function formatNum(n) {
  const raw = Number(n);
  if (Number.isNaN(raw)) return '0';
  if (!Number.isFinite(raw)) return '∞';
  const v = Math.floor(raw);
  if (v < 10000) return v.toLocaleString('en-US');
  if (v < 1e6) return `${(v / 1e3).toFixed(1)}K`;
  if (v < 1e9) return `${(v / 1e6).toFixed(2)}M`;
  if (v < 1e12) return `${(v / 1e9).toFixed(2)}B`;
  if (v < 1e15) return `${(v / 1e12).toFixed(2)}T`;
  if (v < 1e18) return `${(v / 1e15).toFixed(2)}Qa`;
  if (v < 1e21) return `${(v / 1e18).toFixed(2)}Qi`;
  if (v < 1e24) return `${(v / 1e21).toFixed(2)}Sx`;
  if (v < 1e27) return `${(v / 1e24).toFixed(2)}Sp`;
  if (v < 1e30) return `${(v / 1e27).toFixed(2)}Oc`;
  return v.toExponential(2).replace('+', '');
}
