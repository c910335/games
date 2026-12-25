const LANG_ORDER = ['zh-Hant', 'en', 'ja'];
const STORAGE_KEY = 'games_hub_lang_v1';

const COPY = {
  'zh-Hant': {
    pageTitle: 'GAMES ARCHIVE — 網頁遊戲倉庫',
    langBtn: '◈ 正體中文',
    navAria: '倉庫導覽與語言切換',
    featuresAria: '遊戲特色',
    eyebrow: 'WEB ARCADE • BROWSER GAMES COLLECTION',
    title: '網頁遊戲倉庫',
    subtitle: '收錄於瀏覽器即開即玩的原創小遊戲，支援鍵盤滑鼠與遊戲手把。',
    catalogHeading: '收錄作品',
    catalogCount: '1 款可遊玩',
    ekCoverAlt: '餘燼騎士實機畫面：玩家騎士於 Low Poly 廢墟競技場正面迎戰餘燼騎士阿什瓦爾',
    ekBadgeGenre: '3D 類魂動作',
    ekBadgePad: '支援手把',
    ekTitle: '餘燼騎士 — Ember Knight',
    ekDesc:
      'Low Poly 3D 硬派類魂 Boss 挑戰遊戲。內含十王殿堂 10 隻獨立風格首領（巨型巨像、雙子 1v2、三階段古王）、盾牌彈反與致命一擊、演武場四模式練習、十王連戰與中英日三語。',
    ekFeat1: '10 隻獨立造型、場地與配樂 Boss',
    ekFeat2: '翻滾無敵幀・彈反處決・蓄力重擊',
    ekFeat3: '演武場練習・三段難度・十王連戰',
    playCta: '進入遊戲 →',
    sourceLink: '檢視原始碼',
    soonBadge: '籌備中',
    soonTitle: '下一款作品開發中',
    soonDesc: '此倉庫已配置自動化多遊戲建置流程，未來新增的網頁遊戲將直接上架於此。',
  },
  en: {
    pageTitle: 'GAMES ARCHIVE — Browser Mini-Game Collection',
    langBtn: '◈ English',
    navAria: 'Repository navigation and language switcher',
    featuresAria: 'Game features',
    eyebrow: 'WEB ARCADE • BROWSER GAMES COLLECTION',
    title: 'GAMES ARCHIVE',
    subtitle: 'Original browser games built to play instantly — supporting keyboard, mouse, and gamepad.',
    catalogHeading: 'Featured Games',
    catalogCount: '1 Playable',
    ekCoverAlt: 'Ember Knight gameplay screenshot: player knight facing Boss Ashval in the Low Poly Ruined Colosseum',
    ekBadgeGenre: '3D Souls-like',
    ekBadgePad: 'Gamepad',
    ekTitle: 'Ember Knight',
    ekDesc:
      'Low Poly 3D Souls-like boss rush action game. Challenge 10 distinct lords (Iron Colossus, 1v2 Twins, 3-phase Final Lord) with roll i-frames, shield parries, critical ripostes, 4-mode Training Grounds, Boss Rush, and ZH/EN/JA localization.',
    ekFeat1: '10 unique bosses with custom rigs, arenas & MIDI scores',
    ekFeat2: 'Roll i-frames, shield parry, ripostes & charged heavies',
    ekFeat3: 'Training Grounds, 3 Difficulty Tiers & Boss Rush',
    playCta: 'Play Now →',
    sourceLink: 'Source Code',
    soonBadge: 'Coming Soon',
    soonTitle: 'Next Game In Development',
    soonDesc: 'This repository auto-builds and publishes every game added to it directly to GitHub Pages.',
  },
  ja: {
    pageTitle: 'GAMES ARCHIVE — ブラウザゲーム倉庫',
    langBtn: '◈ 日本語',
    navAria: 'リポジトリナビゲーションと言語切替',
    featuresAria: 'ゲームの特徴',
    eyebrow: 'WEB ARCADE • BROWSER GAMES COLLECTION',
    title: 'ブラウザゲーム倉庫',
    subtitle: 'ブラウザですぐに遊べるオリジナルゲーム集。キーボード・マウス・コントローラー対応。',
    catalogHeading: '収録タイトル',
    catalogCount: '1 作品プレイ可能',
    ekCoverAlt: '余燼の騎士プレイ画面：ローポリの廃墟闘技場でボス・アシュヴァルと対峙する騎士',
    ekBadgeGenre: '3D ソウルライク',
    ekBadgePad: 'コントローラー対応',
    ekTitle: '余燼の騎士 — Ember Knight',
    ekDesc:
      'ローポリ 3D ソウルライク・ボスバトルアクション。個性豊かな十王（超大型巨人、1対2の双子、三段階の最終薪の王）、回避無敵・パリィ・致命の一撃、演武場 4 モード練習、十王連戦、中・英・日 3 言語を収録。',
    ekFeat1: '固有モデル・闘技場・楽曲を持つ 10 体のボス',
    ekFeat2: 'ローリング回避・パリィ致命・タメ強攻撃',
    ekFeat3: '演武場練習・3段階難易度・十王連戦',
    playCta: 'プレイする →',
    sourceLink: 'ソースコード',
    soonBadge: '開発中',
    soonTitle: '新作ゲーム準備中',
    soonDesc: 'このリポジトリは複数ゲームの自動ビルドに対応しており、今後追加される作品もここに公開されます。',
  },
};

function loadLang() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved && COPY[saved]) return saved;
    const ekRaw = window.localStorage.getItem('ember_knight_settings_v1');
    if (ekRaw) {
      const ekLang = JSON.parse(ekRaw)?.lang;
      if (ekLang && COPY[ekLang]) return ekLang;
    }
    const nav = (navigator.language || navigator.languages?.[0] || '').toLowerCase();
    if (nav.startsWith('ja')) return 'ja';
    if (nav.startsWith('en')) return 'en';
  } catch {
    // ignore storage restrictions
  }
  return 'zh-Hant';
}

function applyLang(lang, persist = false) {
  const dict = COPY[lang] || COPY['zh-Hant'];
  document.documentElement.lang = lang;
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
  const coverImg = document.querySelector('[data-game="ember-knight"] > img');
  if (coverImg && dict.ekCoverAlt) coverImg.alt = dict.ekCoverAlt;

  if (persist) {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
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
