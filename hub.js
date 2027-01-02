const LANG_ORDER = ['zh-Hant', 'en', 'ja'];
const STORAGE_KEY = 'games_hub_lang_v1';
const SITE_LANG_KEY = 'site-lang';

const COPY = {
  'zh-Hant': {
    pageTitle: 'GAMES ARCHIVE — 網頁遊戲倉庫',
    langBtn: '◈ 正體中文',
    homeLinkAria: '返回 tatsujin.moe 首頁',
    navAria: '倉庫導覽與語言切換',
    featuresAria: '遊戲特色',
    eyebrow: 'WEB ARCADE • BROWSER GAMES COLLECTION',
    title: '網頁遊戲倉庫',
    subtitle: '收錄於瀏覽器即開即玩的原創小遊戲，支援鍵盤滑鼠、遊戲手把與手機觸控。',
    catalogHeading: '收錄作品',
    catalogCount: '2 款可遊玩',
    ekCoverAlt: '餘燼騎士實機畫面：玩家騎士於 Low Poly 廢墟競技場正面迎戰餘燼騎士阿什瓦爾',
    ekBadgeGenre: '3D 類魂動作',
    badgeKbm: '鍵鼠',
    badgeKbOnly: '純鍵',
    badgeMouseOnly: '純鼠',
    badgePad: '手把',
    badgeMobile: '手機',
    ekTitle: '餘燼騎士 — Ember Knight',
    ekDesc:
      'Low Poly 3D 硬派類魂 Boss 挑戰遊戲。內含十王殿堂 10 隻獨立風格首領（巨型巨像、雙子 1v2、三階段古王）、盾牌格擋與致命一擊、演武場四模式練習、十王連戰與中英日三語。',
    ekFeat1: '10 隻獨立造型、場地與配樂 Boss',
    ekFeat2: '翻滾無敵時間・格擋處決・蓄力重擊',
    ekFeat3: '演武場練習・四段難度・十王連戰',
    csCoverAlt: '城市縫合實機畫面：3D 建築師微縮城市紙藝模型上以金線摺疊縫合街區',
    csBadgeGenre: '3D 城市解謎',
    csTitle: '城市縫合 — Cityseam',
    csDesc:
      '零反應門檻的原創 3D 微縮城市摺疊解謎遊戲。把建築師桌上的紙藝立體城市打摺縫合，同時接通斷橋並凍結夾層中的紅綠燈與時間；內含 5 大城區 30 道精雕關卡、紅綠燈定格、捷運轉乘、智慧提示、3D 所見即所得規劃室與 5 區專屬配樂。',
    csFeat1: '原創「街區縫合定格＋定時紅綠燈＋捷運封站」3D 機制',
    csFeat2: '5 大微縮城區・30 道精雕關卡＋3D 所見即所得規劃室',
    csFeat3: '鍵鼠・手把・手機捏摺操作・智慧提示與中英日三語',
    playCta: '進入遊戲 →',
    sourceLink: '檢視原始碼',
    soonBadge: '籌備中',
    soonTitle: '下一款作品開發中',
    soonDesc: '此倉庫已設定自動化多遊戲建置流程，未來新增的網頁遊戲將直接上架於此。',
  },
  en: {
    pageTitle: 'GAMES ARCHIVE — Browser Mini-Game Collection',
    langBtn: '◈ English',
    homeLinkAria: 'Back to tatsujin.moe',
    navAria: 'Repository navigation and language switcher',
    featuresAria: 'Game features',
    eyebrow: 'WEB ARCADE • BROWSER GAMES COLLECTION',
    title: 'GAMES ARCHIVE',
    subtitle: 'Original browser games built to play instantly — supporting keyboard, mouse, gamepad, and mobile.',
    catalogHeading: 'Featured Games',
    catalogCount: '2 Playable',
    ekCoverAlt: 'Ember Knight gameplay screenshot: player knight facing Boss Ashval in the Low Poly Ruined Colosseum',
    ekBadgeGenre: '3D Souls-like',
    badgeKbm: 'KB + Mouse',
    badgeKbOnly: 'Keyboard Only',
    badgeMouseOnly: 'Mouse Only',
    badgePad: 'Gamepad',
    badgeMobile: 'Mobile',
    ekTitle: 'Ember Knight',
    ekDesc:
      'Low Poly 3D Souls-like boss rush action game. Challenge 10 distinct lords (Iron Colossus, 1v2 Twins, 3-phase Final Lord) with roll i-frames, shield parries, critical ripostes, 4-mode Training Grounds, Boss Rush, and ZH/EN/JA localization.',
    ekFeat1: '10 unique bosses with custom rigs, arenas & MIDI scores',
    ekFeat2: 'Roll i-frames, shield parry, ripostes & charged heavies',
    ekFeat3: 'Training Grounds, 4 Difficulty Tiers & Boss Rush',
    csCoverAlt: 'Cityseam gameplay screenshot: 3D miniature paper-and-wood architectural city folded with glowing seams',
    csBadgeGenre: '3D City Puzzle',
    csTitle: 'Cityseam',
    csDesc:
      'Zero-reflex original 3D miniature city-folding puzzle game. Fold paper-and-wood city blocks into seams to bridge broken roads while freezing traffic lights and time inside — featuring 5 city districts (30 handcrafted levels), timed traffic signals, paired metro stations, smart hints, a live 3D City Studio, and 5 district soundscapes.',
    csFeat1: 'Original 3D fold-to-freeze, Traffic Signal sync & Metro bypass',
    csFeat2: '5 miniature districts · 30 handcrafted levels + 3D City Studio',
    csFeat3: 'Desktop, Gamepad & Mobile pinch-drag + Smart Hints + ZH/EN/JA',
    playCta: 'Play Now →',
    sourceLink: 'Source Code',
    soonBadge: 'Coming Soon',
    soonTitle: 'Next Game In Development',
    soonDesc: 'This repository auto-builds and publishes every game added to it directly to GitHub Pages.',
  },
  ja: {
    pageTitle: 'GAMES ARCHIVE — ブラウザゲーム倉庫',
    langBtn: '◈ 日本語',
    homeLinkAria: 'tatsujin.moe ホームへ戻る',
    navAria: 'リポジトリナビゲーションと言語切替',
    featuresAria: 'ゲームの特徴',
    eyebrow: 'WEB ARCADE • BROWSER GAMES COLLECTION',
    title: 'ブラウザゲーム倉庫',
    subtitle: 'ブラウザですぐに遊べるオリジナルゲーム集。キーボード・マウス・コントローラー・スマホ対応。',
    catalogHeading: '収録タイトル',
    catalogCount: '2 作品プレイ可能',
    ekCoverAlt: '余燼の騎士プレイ画面：ローポリの廃墟闘技場でボス・アシュヴァルと対峙する騎士',
    ekBadgeGenre: '3D ソウルライク',
    badgeKbm: 'KB+マウス',
    badgeKbOnly: 'KBのみ',
    badgeMouseOnly: 'マウスのみ',
    badgePad: 'コントローラー',
    badgeMobile: 'スマホ',
    ekTitle: '余燼の騎士 — Ember Knight',
    ekDesc:
      'ローポリ 3D ソウルライク・ボスバトルアクション。個性豊かな十王（超大型巨人、1対2の双子、三段階の最終薪の王）、回避無敵・パリィ・致命の一撃、演武場 4 モード練習、十王連戦、中・英・日 3 言語を収録。',
    ekFeat1: '固有モデル・闘技場・楽曲を持つ 10 体のボス',
    ekFeat2: 'ローリング回避・パリィ致命・タメ強攻撃',
    ekFeat3: '演武場練習・4段階難易度・十王連戦',
    csCoverAlt: '街縫いプレイ画面：建築家のミニチュア紙木都市モデルを金の縫い目で折り合わせる様子',
    csBadgeGenre: '3D 都市パズル',
    csTitle: '街縫い — Cityseam',
    csDesc:
      '反射神経いらずのオリジナル 3D ミニチュア都市折りパズル。建築家の机上の紙木都市モデルを折り縫合して断橋を繋ぎつつ、信号機や時間を停止！全 5 街区 30 ステージ、信号同期、地下鉄ワープ＆封鎖通過、スマートヒント、3D 都市工房、5 街区専用 BGM を収録。',
    csFeat1: '「街区折り時間停止・信号機同期・地下鉄封鎖」の独自 3D 機構',
    csFeat2: '全 5 つのミニチュア街区・30 ステージ＋3D 都市工房エディタ',
    csFeat3: 'KB/マウス・パッド・スマホ対応・スマートヒント＆中英日 3 言語',
    playCta: 'プレイする →',
    sourceLink: 'ソースコード',
    soonBadge: '開発中',
    soonTitle: '新作ゲーム準備中',
    soonDesc: 'このリポジトリは複数ゲームの自動ビルドに対応しており、今後追加される作品もここに公開されます。',
  },
};

function isValidLang(val) {
  return typeof val === 'string' && LANG_ORDER.includes(val);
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

function loadLang() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isValidLang(saved)) return saved;
    const siteLang = window.localStorage.getItem(SITE_LANG_KEY);
    if (isValidLang(siteLang)) return siteLang;
  } catch {
    // ignore storage restrictions
  }
  return detectBrowserLang();
}

function applyLang(lang, persist = false) {
  const safeLang = isValidLang(lang) ? lang : 'zh-Hant';
  const dict = COPY[safeLang];
  document.documentElement.lang = safeLang;
  document.title = dict.pageTitle;

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  setText('hub-lang-btn', dict.langBtn);
  setText('hub-eyebrow', dict.eyebrow);
  setText('hub-title', dict.title);
  setText('hub-subtitle', dict.subtitle);
  setText('catalog-heading', dict.catalogHeading);
  setText('catalog-count', dict.catalogCount);

  for (const el of document.querySelectorAll('[data-i18n]')) {
    const key = el.dataset.i18n;
    if (key && dict[key]) el.textContent = dict[key];
  }
  for (const el of document.querySelectorAll('[data-i18n-aria]')) {
    const key = el.dataset.i18nAria;
    if (key && dict[key]) el.setAttribute('aria-label', dict[key]);
  }
  for (const el of document.querySelectorAll('[data-i18n-title]')) {
    const key = el.dataset.i18nTitle;
    if (key && dict[key]) el.setAttribute('title', dict[key]);
  }
  const coverImg = document.querySelector('[data-game="ember-knight"] > img');
  if (coverImg && dict.ekCoverAlt) coverImg.alt = dict.ekCoverAlt;
  const csCoverImg = document.querySelector('[data-game="cityseam"] > img');
  if (csCoverImg && dict.csCoverAlt) csCoverImg.alt = dict.csCoverAlt;

  if (persist) {
    try {
      window.localStorage.setItem(STORAGE_KEY, safeLang);
    } catch {
      // ignore storage restrictions
    }
  }
}

let currentLang = loadLang();
applyLang(currentLang, false);

const langBtn = document.getElementById('hub-lang-btn');
langBtn?.addEventListener('click', () => {
  const nextIdx = (LANG_ORDER.indexOf(currentLang) + 1) % LANG_ORDER.length;
  currentLang = LANG_ORDER[nextIdx];
  applyLang(currentLang, true);
});

const syncLangFromStorage = () => {
  const next = loadLang();
  if (next !== currentLang) {
    currentLang = next;
    applyLang(currentLang, false);
  }
};

window.addEventListener('storage', (event) => {
  if (event.key === null || event.key === STORAGE_KEY || event.key === SITE_LANG_KEY) {
    syncLangFromStorage();
  }
});

window.addEventListener('pageshow', (event) => {
  if (event.persisted) syncLangFromStorage();
});

const copyrightYearEl = document.getElementById('hub-copyright-year');
if (copyrightYearEl) {
  const year = new Date().getFullYear();
  if (year > 2026) copyrightYearEl.textContent = `2026–${year}`;
}
