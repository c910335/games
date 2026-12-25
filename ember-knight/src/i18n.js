/**
 * Tri-lingual Localization Engine (正體中文 / English / 日本語) for Ember Knight.
 * Authentic Souls-like dark-fantasy terminology across all 3 languages.
 */

export const SUPPORTED_LANGS = ['zh-Hant', 'en', 'ja'];

export const LANG_LABELS = {
  'zh-Hant': '正體中文',
  en: 'English',
  ja: '日本語',
};

export const CHANGELOG_ENTRIES = [
  {
    version: 'v1.0.0',
    date: '2026-12-25',
    tag: { 'zh-Hant': '初版', en: 'INITIAL', ja: '初版' },
    summary: {
      'zh-Hant': '《餘燼騎士》是一款以 Low Poly 3D 打造的瀏覽器類魂 Boss 戰動作遊戲，支援鍵盤滑鼠與遊戲手把，打開網頁即可直接開戰。',
      en: 'Ember Knight is a Low Poly 3D Souls-like browser Boss Rush action game supporting both Keyboard & Mouse and Gamepad.',
      ja: '『余燼の騎士』はブラウザ上でそのまま遊べる Low Poly 3D ソウルライク・ボス戦アクションゲームです（キーボード＆マウス／コントローラー対応）。',
    },
    notes: {
      'zh-Hant': [
        '十王殿堂：收錄 10 位風格迥異的 Boss（巨劍騎士、雙刃劍姬、鑄鐵巨像、浮空死神、雷霆龍騎、血月狂獸、重盾守望、熾天使、深淵雙子與三階段日蝕古王），並附帶十王連戰與三段難度（簡單／標準／困難）。',
        '完整類魂戰鬥：包含輕重連擊、蓄力重擊、翻滾突刺、衝刺斬、舉盾防禦、精準彈反、破防致命一擊、出血／凍傷異常狀態與原素瓶回復。',
        '實戰輔助與自訂：內建演武場人偶對練、三語介面（正體中文／English／日本語）、即時音量與輝光設定，以及無傷／無喝水榮譽徽章。',
      ],
      en: [
        'Pantheon of the Ten Lords: 10 distinct Bosses—from Greatsword Knight and Twin-Blade Duelist to Iron Colossus, Abyssal Twins, and the 3-Phase Lord of the Eclipse—plus Boss Rush and 3 difficulty tiers (Easy / Standard / Hard).',
        'Full Souls-like combat: light/heavy & charged attacks, roll & running attacks, shield guard, precision parry, stance-break critical ripostes, Bleed/Frostbite statuses, and Estus Flasks.',
        'Practice & polish: Training Grounds sparring automaton, tri-lingual UI (ZH / EN / JA), live audio & Bloom settings, and No-Hit / No-Flask prestige badges.',
      ],
      ja: [
        '十王の殿堂：個性豊かな 10 体のボス（大剣騎士・双刃剣姫・鋳鉄の巨像・墓所の死神・雷霆の竜騎士・血月の狂獣・大盾番人・熾天使・深淵の双子・三段階の日蝕の古王）に加え、十王連戦と3段階の難易度（簡単／標準／困難）を搭載。',
        '本格ソウルライク戦闘：弱／強／タメ強攻撃、ロリ突き・ダッシュ斬り、盾ガード、パリィ、体勢崩し致命の一撃、出血／凍傷の状態異常、エスト瓶回復。',
        '稽古と設定：演武場での人形対練、3言語切替（正體中文／English／日本語）、音量・ブルーム設定、ノーダメージ／回復なし称号に対応。',
      ],
    },
  },
];

const BOSS_I18N = {
  ashval: {
    'zh-Hant': { name: '餘燼騎士・阿什瓦爾', arenaName: '廢墟競技場', styleTag: '巨劍均衡・火牆・擒拿' },
    en: { name: 'Ashval, Ember Knight', arenaName: 'Ruined Colosseum', styleTag: 'Greatsword • Flame Wall • Grab' },
    ja: { name: '余燼の騎士・アシュヴァル', arenaName: '廃墟の闘技場', styleTag: '大剣・炎の壁・掴み投げ' },
  },
  veyra: {
    'zh-Hant': { name: '蒼白劍姬・薇拉', arenaName: '月光墓庭', styleTag: '高速雙刃・可打斷受擊・二階月光凍傷' },
    en: { name: 'Veyra, Pale Duelist', arenaName: 'Moonlit Courtyard', styleTag: 'Twin Blades • Low Poise • P2 Frostbite' },
    ja: { name: '蒼白の剣姫・ヴェイラ', arenaName: '月光の墓庭', styleTag: '双刃連撃・強靭低・二段階月光凍傷' },
  },
  brum: {
    'zh-Hant': { name: '鑄鐵巨像・布隆', arenaName: '熔爐鍛造廳', styleTag: '超巨型鐵巨人・巨足震地・熔爐殘火' },
    en: { name: 'Brum, Iron Colossus', arenaName: 'Crucible Forge Hall', styleTag: 'Colossus Giant • Stomp • Molten Pools' },
    ja: { name: '鋳鉄の巨像・ブルム', arenaName: '溶鉱鍛造の間', styleTag: '超大型巨人・踏みつけ・溶岩残火' },
  },
  malkai: {
    'zh-Hant': { name: '墓穴死神・莫爾凱', arenaName: '迷霧墓園', styleTag: '浮空死神・出血鐮刀斬首・二條血復活' },
    en: { name: 'Malkai, Crypt Reaper', arenaName: 'Misty Graveyard', styleTag: 'Hovering Wraith • Bleed Scythe • Revive' },
    ja: { name: '墓所の死神・マルカイ', arenaName: '霧の墓地', styleTag: '浮遊死神・出血大鎌斬首・復活二連戦' },
  },
  kaelvos: {
    'zh-Hant': { name: '雷霆龍騎・凱爾沃斯', arenaName: '雲巔雷祭壇', styleTag: '三階段雷龍・飛空落雷波・龍槍連刺' },
    en: { name: 'Kaelvos, Storm Dragoon', arenaName: 'Cloudspire Storm Altar', styleTag: '3-Phase Dragoon • Aerial Lightning • Dive' },
    ja: { name: '雷霆の竜騎士・カエルヴォス', arenaName: '雲頂の雷祭壇', styleTag: '三段階竜騎士・飛翔雷撃波・竜槍連突' },
  },
  malgrath: {
    'zh-Hant': { name: '血月狂獸・馬爾格拉斯', arenaName: '猩紅古林', styleTag: '巨型血狼・出血啃咬抓技・二條血復活' },
    en: { name: 'Malgrath, Bloodmoon Stalker', arenaName: 'Crimson Ancient Wood', styleTag: 'Beast Morph • Bleed & Maul • Revive' },
    ja: { name: '血月の狂獣・マルグラス', arenaName: '深紅の古森', styleTag: '巨獣変身・出血噛みつき・復活二連戦' },
  },
  eldr: {
    'zh-Hant': { name: '霜冠守望・艾爾德', arenaName: '冰封雪原王座', styleTag: '戰斧重盾防禦・凍傷・重擊破盾' },
    en: { name: 'Eldr, Frostbound Warden', arenaName: 'Frozen Throne', styleTag: 'Greatshield Guard & Parry • Frostbite' },
    ja: { name: '霜冠の番人・エルドル', arenaName: '氷封の玉座', styleTag: '大盾防御＆パリィ・凍傷・重撃崩し' },
  },
  aurelia: {
    'zh-Hant': { name: '聖光審判官・奧蕾莉亞', arenaName: '破曉大聖殿', styleTag: '三階段熾天使・升空審判・重擊打斷' },
    en: { name: 'Aurelia, Dawn Inquisitor', arenaName: 'Cathedral of Dawn', styleTag: '3-Phase Seraph • Holy Flight • Heavy Flinch' },
    ja: { name: '聖光の審判官・アウレリア', arenaName: '暁の大聖堂', styleTag: '三段階熾天使・飛翔審判・強攻撃怯み' },
  },
  nox_luna: {
    'zh-Hant': { name: '深淵雙子・諾克斯與露娜', arenaName: '星海虛空鏡湖', styleTag: '1v2 切換鎖定・二階出血雙刃・星術支援' },
    en: { name: 'Nox & Luna, Abyssal Twins', arenaName: 'Astral Mirror Lake', styleTag: '1v2 Target Switch • P2 Bleed Blades • Sorcery' },
    ja: { name: '深淵の双子・ノクス＆ルナ', arenaName: '星海の鏡湖', styleTag: '1対2ロック切替・二段階出血双刃・星術支援' },
  },
  solaris: {
    'zh-Hant': { name: '日蝕古王・索拉瑞斯', arenaName: '日蝕終焉之巔', styleTag: '三條血三階段終極薪王・日蝕火牆與滅世跳劈' },
    en: { name: 'Solaris, Lord of the Eclipse', arenaName: 'Kiln of the Eclipse', styleTag: '3-Bar Final Lord • Eclipse Flare • Cataclysm' },
    ja: { name: '日蝕の古王・ソラリス', arenaName: '日蝕終焉の頂き', styleTag: '三段階最終薪の王・日蝕炎壁・滅世跳躍斬' },
  },
};

const DICT = {
  'zh-Hant': {
    pageTitle: '餘燼騎士 — Low Poly 類魂 Boss 戰',
    eyebrow: 'LOW POLY SOULS-LIKE • TEN LORDS PANTHEON',
    gameTitle: '餘燼騎士',
    gameSubtitle: 'EMBER KNIGHT — PANTHEON OF THE TEN LORDS',
    pantheonTitle: '十王殿堂（依序擊敗解鎖）',
    progressCount: (n, total) => `已討伐 ${n} / ${total}`,
    diffEasy: '難度：簡單',
    diffNormal: '難度：標準',
    diffHard: '難度：困難 (傷 ×1.6)',
    diffTooltip: '切換難度：簡單（原版血量）／標準（預設，血量 ×1.6）／困難（血量 ×1.6、Boss 傷害 ×1.6）',
    titleMenuBtn: '設定 / 說明',
    resetProgress: '重置進度',
    resetConfirm: '確認重置？',
    statusChallenge: '可挑戰',
    statusDefeated: '已討伐',
    statusDefeatedTime: (t) => `已討伐 ${t}`,
    badgeNoHit: '無傷討伐',
    badgeNoFlask: '無喝水討伐',
    startBtnBoss: (shortName) => `踏入霧門 — 挑戰${shortName}`,
    bossRushBtn: '十王連戰',
    bossRushBtnBest: (crown, time) => `十王連戰${crown ? ' ✦' : ''} (${time})`,
    trainingBtn: '演武場 — 自由試動作',
    titleHint: 'WASD 移動・Space 翻滾・左鍵輕擊・E 蓄力重擊・右鍵防禦・F 彈反・R 喝水（支援手把）',
    flaskName: '原素瓶',
    bleedLabel: '出血',
    frostLabel: '凍傷',
    frostChilledLabel: '凍傷中',
    lockonDummy: '已鎖定人偶 (Tab)',
    lockonFree: '自由視角 (Tab)',
    guardPill: '舉盾防禦',
    enterBossBtn: '踏入霧門（挑戰 Boss）',
    menuBtn: '選單 / 設定 (Esc)',
    bossRushPill: (cur, total) => `十王連戰 ${cur} / ${total}`,
    introSkipHint: '按任意鍵跳過演出',
    sparringModes: {
      parry: '人偶：彈反練習',
      mix: '人偶：金紅混招',
      grab: '人偶：抓技閃避',
      off: '人偶：關',
    },
    trainingTitle: '演武場・實戰對練',
    trainingSubtitle: 'TRAINING GROUNDS — 靠近演武人偶練習防禦、彈反、閃避抓技與致命一擊（無傷害）',
    trainingDamage: (d) => `傷害 ${d}`,
    chargeLabel: '蓄力 CHARGE',
    keybinds: [
      ['WASD', '移動'],
      ['Space', '翻滾'],
      ['Shift', '衝刺'],
      ['左鍵/J', '輕擊'],
      ['E/K', '蓄力重擊'],
      ['右鍵/L', '防禦'],
      ['F/Q', '彈反'],
      ['R', '喝水'],
    ],
    trainingTelemetry: {
      idle: '待機 IDLE',
      ready: '準備就緒',
      block: '舉盾防禦 BLOCK',
      blockWin: '防禦減傷中',
      sprint: '衝刺 SPRINT',
      sprintWin: '按輕攻出衝刺斬',
      roll: '翻滾 ROLL',
      rollIframe: '無敵幀 ACTIVE',
      rollRec: '按輕攻出翻滾突刺',
      rollAtk: '翻滾突刺 ROLL ATK',
      rollAtkWin: '敏捷穿刺判定',
      runAtk: '衝刺突進斬 RUN ATK',
      runAtkWin: '高速斬擊判定',
      light: (step) => `輕攻擊 ${step}/3 斜劈`,
      lightWin: '揮砍判定',
      charge: (pct) => `蓄力重擊 ${pct}%`,
      chargeNear: '即將滿蓄力！',
      chargeHold: '蓄力聚氣中',
      heavyFull: '滿蓄力重擊！',
      heavy: '重攻擊 HEAVY',
      heavyFullWin: '超高削韌',
      heavyWin: '重斬判定',
      parry: '盾牌格擋 PARRY',
      parryActive: '彈反有效幀！',
      parryStart: '前搖收盾',
      parryRec: '後搖收招',
      parrySuccess: '完美彈反！',
      parryRiposte: '可接致命一擊',
      guardBreak: '防禦崩潰',
      guardBreakWin: '精力歸零破防',
      critical: '致命一擊',
      criticalWin: '處決演武人偶',
      hitstun: '受擊硬直',
      hitstunWin: '演武場無傷害',
      grabbed: '遭抓技擒拿',
      grabbedWin: '無傷害（請翻滾閃避）',
      heal: '飲用原素瓶',
      healWin: '練習動作',
    },
    callouts: {
      chargedHeavy: '滿蓄力重擊！',
      staggered: '失衡破防！可按左鍵致命一擊',
      parrySuccess: '格擋成功！',
      perfectDodge: '完美閃避！',
      partialParry: '勉強格擋',
      guardBreak: '防禦崩潰！',
      critical: '致命一擊！',
      grabCaught: '被抓到了！請用翻滾無敵幀閃避',
    },
    resultVictoryZh: '薪 王 已 滅',
    resultDefeatZh: '陣　亡',
    resultRushCompleteZh: '十 王 連 戰 制 霸',
    resultNextBoss: (name) => `挑戰下一王：${name}`,
    resultNextRush: (n, total, name) => `繼續連戰 (${n}/${total})：${name}`,
    retryBtn: '再次挑戰',
    retryRushBtn: '重新挑戰十王連戰',
    backTitleBtn: '返回十王殿堂',
    statTime: '戰鬥時間',
    statParries: '成功彈反',
    statCriticals: '致命一擊',
    statDodges: '完美閃避',
    statHits: '受擊次數',
    statCount: (n) => `${n} 次`,
    dialogTitle: '遊戲設定與戰鬥指南',
    dialogLead: '遊戲已暫停。可即時調整語言、音量與畫面，或查閱操作說明、Boss 攻略與版本紀錄：',
    dialogLeadTitle: '可即時調整語言、音量與畫面，或查閱操作說明、Boss 攻略與版本紀錄：',
    tabGuide: '操作說明',
    tabBoss: 'Boss 攻略',
    tabSettings: '遊戲設定',
    tabChangelog: '版本紀錄',
    changelogTitle: '版本紀錄',
    changelogLinksTitle: '專案與問題回報',
    changelogFeedbackLead: '若遇到 Bug 或有任何建議，歡迎到 GitHub 開 Issue，或私訊 Plurk、Instagram、Threads 回報：',
    linkGithubRepo: 'GitHub 專案',
    linkGithubIssues: 'GitHub 開 Issue',
    dialogBackTitle: '返回十王殿堂',
    dialogRestart: '重新開始',
    dialogResume: '繼續',
    dialogClose: '關閉',
    settings: {
      language: '顯示語言 (Language)',
      bgmEnabled: '開啟背景音樂 (BGM)',
      bgmVol: '背景音樂音量 (BGM)',
      sfxEnabled: '開啟戰鬥音效 (SFX)',
      sfxVol: '戰鬥音效音量 (SFX)',
      mouseSens: '自由視角滑鼠靈敏度',
      pointerLock: '自由視角鎖定游標 (Pointer Lock)',
      bloom: '輝光後製特效 (Bloom)',
      reducedShake: '減緩畫面震動與全螢幕閃光',
      rumble: '手把震動回饋 (Haptics)',
    },
    guideKbTitle: '鍵盤 / 滑鼠操作',
    guideKbItems: [
      '<kbd>W A S D</kbd>：角色移動（鎖定時繞圈移動）',
      '<kbd>Space</kbd>：翻滾閃避（內含無敵幀；翻滾後接輕攻可發動<strong>翻滾突刺</strong>）',
      '<kbd>Shift</kbd>：按住衝刺（衝刺中按輕攻可發動<strong>衝刺突進斬</strong>）',
      '<kbd>滑鼠左鍵</kbd> 或 <kbd>J</kbd>：輕攻擊（三段連擊；Boss 失衡時於正面按下觸發<strong>致命一擊</strong>）',
      '<kbd>E</kbd> 或 <kbd>K</kbd>：重攻擊（短按普通重擊；<strong>按住蓄力</strong>至劍身閃光可使出滿蓄力重擊）',
      '<kbd>滑鼠右鍵</kbd> 或 <kbd>L</kbd>：按住舉盾防禦（減傷並消耗精力，精力歸零會破防）',
      '<kbd>F</kbd> 或 <kbd>Q</kbd>：盾牌彈反（攻擊命中前瞬間彈開，直接使 Boss 失衡）',
      '<kbd>R</kbd>：飲用原素瓶（每場 3 瓶，飲用時移動變慢）',
      '<kbd>Tab</kbd> 或 <kbd>中鍵</kbd>：鎖定 / 解除鎖定；雙子戰可用 <kbd>C</kbd> / <kbd>滾輪</kbd> 切換目標',
      '<kbd>自由視角</kbd>：解除鎖定後移動滑鼠或按 <kbd>方向鍵</kbd> 可 360° 旋轉與上下仰俯；<kbd>Esc</kbd> 開啟選單',
    ],
    guidePadTitle: '手把操作（Xbox / PlayStation）',
    guidePadItems: [
      '<kbd>左搖桿</kbd>：角色移動（<kbd>右搖桿</kbd> 自由視角 360° 與上下仰俯；雙子鎖定時左右撥動切換目標）',
      '<kbd>B</kbd> / <kbd>○</kbd>：<strong>輕按放開翻滾</strong>、<strong>按住衝刺</strong>（類魂操作；搭配 <kbd>RB</kbd> 可出<strong>翻滾突刺</strong>與<strong>衝刺突進斬</strong>）',
      '<kbd>RB</kbd> / <kbd>R1</kbd>：輕攻擊（三段連擊；Boss 失衡時於正面按下發動<strong>致命一擊</strong>）',
      '<kbd>RT</kbd> / <kbd>R2</kbd>：重攻擊（短按普通重擊；<strong>按住蓄力</strong>發動滿蓄力重擊）',
      '<kbd>LB</kbd> / <kbd>L1</kbd>：按住舉盾防禦',
      '<kbd>LT</kbd> / <kbd>L2</kbd>：盾牌彈反',
      '<kbd>X</kbd> / <kbd>□</kbd>：飲用原素瓶',
      '<kbd>R3</kbd>：鎖定 / 解除鎖定；<kbd>十字鍵左右</kbd>：雙子戰切換目標',
      '<kbd>Start</kbd> / <kbd>Options</kbd>：於主畫面或戰鬥中開啟選單與設定；<kbd>Select</kbd>：演武場切換人偶模式',
      '<strong>選單導覽</strong>：十字鍵／左搖桿選擇、<kbd>右搖桿</kbd> 捲動說明、<kbd>A</kbd>/<kbd>✕</kbd> 確認、<kbd>B</kbd>/<kbd>○</kbd> 返回、<kbd>X</kbd>/<kbd>□</kbd> 十王連戰（解鎖後）、<kbd>Y</kbd>/<kbd>△</kbd> 演武場、<kbd>LB</kbd>/<kbd>RB</kbd>（或 <kbd>Select</kbd>）切換難度／選單分頁',
    ],
    guideBossTitle: 'Boss 攻略要點',
    guideBossItems: [
      '<strong>彈反與紅光辨識</strong>：Boss 劍鋒出現<strong>金色閃光</strong>並開始揮斬的瞬間按 <kbd>F</kbd> / <kbd>LT</kbd> 完美彈反；出現<strong>紅色閃光</strong>代表不可彈反（硬彈會觸發<strong>勉強格擋</strong>：僅部分減傷並消耗 1.55 倍精力，極易破防，建議翻滾躲避）。',
      '<strong>擒拿抓技（無視防禦／彈反）</strong>：Boss 護手或鐮刀亮起<strong>紫紅暗焰</strong>並俯身突進時，舉盾與彈反皆完全無效，必須用<strong>翻滾無敵幀</strong>躲開，閃過後會有絕佳輸出空檔！',
      '<strong>異常狀態與地火</strong>：墓穴死神的鐮刀、血月狂獸與深淵雙子（二階）攻擊會累積<strong>出血</strong>（滿值爆發大量傷害），蒼白劍姬（二階）與霜冠守望會累積<strong>凍傷</strong>（滿值爆發並暫時減緩精力恢復）；巨像與日蝕古王的重砸會留下灼熱<strong>熔岩殘火</strong>，請及時撤離。',
      '<strong>架勢與致命一擊</strong>：持續以重攻擊、蓄力重擊或彈反累積 Boss 失衡值，打滿後 Boss 會跪地失衡並亮起<strong>金色處決準心</strong>，衝到正面（巨型 Boss 為頭部）按輕攻處決！',
      '<strong>舉盾與彈反強敵（艾爾德）</strong>：敵方舉盾時連砍輕攻會觸發盾衝反擊，建議用<strong>重攻擊破盾</strong>或繞背；敵方進入金色<strong>盾反架勢</strong>時請勿正面輕攻，改用<strong>滿蓄力重擊（無法被彈反）</strong>破架、繞背或等待架勢結束。',
      '<strong>韌性與多階段復活</strong>：輕量 Boss（薇拉、莫爾凱、諾克斯）平時可被打斷硬直，重裝／巨型 Boss 則需靠彈反或重擊破防；部分強敵一條血歸零後將觸發復活回滿血，終盤強敵更擁有<strong>第三階段</strong>終極覺醒！',
    ],
  },

  en: {
    pageTitle: 'Ember Knight — Low Poly Souls-like Boss Rush',
    eyebrow: 'LOW POLY SOULS-LIKE • TEN LORDS PANTHEON',
    gameTitle: 'EMBER KNIGHT',
    gameSubtitle: 'PANTHEON OF THE TEN LORDS',
    pantheonTitle: 'PANTHEON OF THE TEN LORDS (UNLOCK IN ORDER)',
    progressCount: (n, total) => `SLAIN ${n} / ${total}`,
    diffEasy: 'MODE: EASY',
    diffNormal: 'MODE: STANDARD',
    diffHard: 'MODE: HARD (DMG ×1.6)',
    diffTooltip: 'Switch difficulty: Easy (Base HP) / Standard (Default, HP ×1.6) / Hard (HP ×1.6, Boss DMG ×1.6)',
    titleMenuBtn: 'Settings / Guide',
    resetProgress: 'Reset Save',
    resetConfirm: 'Confirm?',
    statusChallenge: 'READY',
    statusDefeated: 'SLAIN',
    statusDefeatedTime: (t) => `SLAIN ${t}`,
    badgeNoHit: 'No-Hit Victory',
    badgeNoFlask: 'No-Flask Victory',
    startBtnBoss: (shortName) => `TRAVERSE FOG — ${shortName}`,
    bossRushBtn: 'BOSS RUSH',
    bossRushBtnBest: (crown, time) => `BOSS RUSH${crown ? ' ✦' : ''} (${time})`,
    trainingBtn: 'TRAINING GROUNDS',
    titleHint: 'WASD Move • Space Roll • LMB Light • E Charged Heavy • RMB Guard • F Parry • R Flask (Gamepad Supported)',
    flaskName: 'ESTUS',
    bleedLabel: 'BLEED',
    frostLabel: 'FROST',
    frostChilledLabel: 'CHILLED',
    lockonDummy: 'Locked On (Tab)',
    lockonFree: 'Free Cam (Tab)',
    guardPill: 'GUARDING',
    enterBossBtn: 'Traverse Fog (Fight Boss)',
    menuBtn: 'Menu / Settings (Esc)',
    bossRushPill: (cur, total) => `BOSS RUSH ${cur} / ${total}`,
    introSkipHint: 'Press any key to skip',
    sparringModes: {
      parry: 'Dummy: Parry Drill',
      mix: 'Dummy: Gold / Red Mix',
      grab: 'Dummy: Grab Dodge',
      off: 'Dummy: Passive',
    },
    trainingTitle: 'TRAINING GROUNDS',
    trainingSubtitle: 'PRACTICE GUARD, PARRY, ROLL ATTACK, RUNNING ATTACK & GRAB DODGE (ZERO DAMAGE)',
    trainingDamage: (d) => `DMG ${d}`,
    chargeLabel: 'CHARGE',
    keybinds: [
      ['WASD', 'Move'],
      ['Space', 'Roll'],
      ['Shift', 'Sprint'],
      ['LMB/J', 'Light'],
      ['E/K', 'Heavy'],
      ['RMB/L', 'Guard'],
      ['F/Q', 'Parry'],
      ['R', 'Flask'],
    ],
    trainingTelemetry: {
      idle: 'IDLE',
      ready: 'Ready',
      block: 'GUARDING',
      blockWin: 'Blocking Damage',
      sprint: 'SPRINTING',
      sprintWin: 'Light → Run Attack',
      roll: 'ROLLING',
      rollIframe: 'I-FRAMES ACTIVE',
      rollRec: 'Light → Roll Thrust',
      rollAtk: 'ROLL ATTACK',
      rollAtkWin: 'Swift Thrust',
      runAtk: 'RUNNING ATTACK',
      runAtkWin: 'Momentum Cleave',
      light: (step) => `LIGHT COMBO ${step}/3`,
      lightWin: 'Active Slash',
      charge: (pct) => `CHARGING ${pct}%`,
      chargeNear: 'Almost Full!',
      chargeHold: 'Gathering Power',
      heavyFull: 'FULLY CHARGED HEAVY!',
      heavy: 'HEAVY ATTACK',
      heavyFullWin: 'Massive Poise Break',
      heavyWin: 'Heavy Cleave',
      parry: 'PARRY',
      parryActive: 'PARRY ACTIVE!',
      parryStart: 'Startup',
      parryRec: 'Recovery',
      parrySuccess: 'PERFECT PARRY!',
      parryRiposte: 'Riposte Ready',
      guardBreak: 'GUARD BROKEN',
      guardBreakWin: 'Stamina Depleted',
      critical: 'CRITICAL RIPOSTE',
      criticalWin: 'Executing Dummy',
      hitstun: 'STAGGERED',
      hitstunWin: 'Zero Damage Mode',
      grabbed: 'GRABBED',
      grabbedWin: '0 DMG (Dodge w/ Roll)',
      heal: 'ESTUS FLASK',
      healWin: 'Practice Action',
    },
    callouts: {
      chargedHeavy: 'FULLY CHARGED HEAVY!',
      staggered: 'STANCE BROKEN — PRESS LIGHT FOR CRITICAL!',
      parrySuccess: 'PARRY SUCCESS!',
      perfectDodge: 'PERFECT DODGE!',
      partialParry: 'PARTIAL PARRY',
      guardBreak: 'GUARD BROKEN!',
      critical: 'CRITICAL RIPOSTE!',
      grabCaught: 'GRABBED! USE ROLL I-FRAMES TO DODGE',
    },
    resultVictoryZh: 'VICTORY ACHIEVED',
    resultDefeatZh: 'FALLEN IN BATTLE',
    resultRushCompleteZh: 'TEN LORDS VANQUISHED',
    resultNextBoss: (name) => `NEXT LORD: ${name}`,
    resultNextRush: (n, total, name) => `CONTINUE RUSH (${n}/${total}): ${name}`,
    retryBtn: 'TRY AGAIN',
    retryRushBtn: 'RETRY BOSS RUSH',
    backTitleBtn: 'RETURN TO PANTHEON',
    statTime: 'TIME',
    statParries: 'PARRIES',
    statCriticals: 'CRITICALS',
    statDodges: 'DODGES',
    statHits: 'HITS TAKEN',
    statCount: (n) => `${n}`,
    dialogTitle: 'SETTINGS & COMBAT GUIDE',
    dialogLead: 'Game paused. Adjust language, audio, and visuals, or review controls, boss tips, and changelog:',
    dialogLeadTitle: 'Adjust language, audio, and visuals, or review controls, boss tips, and changelog:',
    tabGuide: 'Controls',
    tabBoss: 'Boss Guide',
    tabSettings: 'Settings',
    tabChangelog: 'Changelog',
    changelogTitle: 'Version History',
    changelogLinksTitle: 'Links & Bug Reports',
    changelogFeedbackLead: 'Found a bug or have feedback? Open a GitHub Issue or send a DM on Plurk, Instagram, or Threads:',
    linkGithubRepo: 'GitHub Repository',
    linkGithubIssues: 'Open GitHub Issue',
    dialogBackTitle: 'Return to Pantheon',
    dialogRestart: 'Restart',
    dialogResume: 'Resume',
    dialogClose: 'Close',
    settings: {
      language: 'Language',
      bgmEnabled: 'Background Music (BGM)',
      bgmVol: 'Music Volume (BGM)',
      sfxEnabled: 'Combat Sound Effects (SFX)',
      sfxVol: 'Effects Volume (SFX)',
      mouseSens: 'Free-Cam Mouse Sensitivity',
      pointerLock: 'Free-Cam Pointer Lock',
      bloom: 'Post-Processing Bloom',
      reducedShake: 'Reduced Screen Shake & Flash',
      rumble: 'Gamepad Haptics / Rumble',
    },
    guideKbTitle: 'Keyboard & Mouse',
    guideKbItems: [
      '<kbd>W A S D</kbd>: Move (strafe around target while locked on)',
      '<kbd>Space</kbd>: Dodge Roll (invulnerability frames; press Light to perform a <strong>Roll Thrust</strong>)',
      '<kbd>Shift</kbd>: Hold to Sprint (press Light while sprinting for a <strong>Running Slash</strong>)',
      '<kbd>LMB</kbd> or <kbd>J</kbd>: Light Attack (3-hit combo; press in front of staggered Boss for a <strong>Critical Riposte</strong>)',
      '<kbd>E</kbd> or <kbd>K</kbd>: Heavy Attack (tap for Heavy; <strong>hold to charge</strong> until the blade flashes)',
      '<kbd>RMB</kbd> or <kbd>L</kbd>: Hold to Guard with Shield (consumes stamina; 0 stamina causes Guard Break)',
      '<kbd>F</kbd> or <kbd>Q</kbd>: Shield Parry (deflect gold-glint strikes just before impact to stagger the Boss)',
      '<kbd>R</kbd>: Drink Estus Flask (3 per battle; slows movement while drinking)',
      '<kbd>Tab</kbd> or <kbd>MMB</kbd>: Toggle Lock-On; Twin Boss: <kbd>C</kbd> or <kbd>Scroll</kbd> to switch target',
      '<kbd>Free Camera</kbd>: Move mouse or <kbd>Arrow Keys</kbd> while unlocked to orbit & pitch up/down; <kbd>Esc</kbd> opens Menu',
    ],
    guidePadTitle: 'Gamepad (Xbox / PlayStation)',
    guidePadItems: [
      '<kbd>Left Stick</kbd>: Move (<kbd>Right Stick</kbd> orbits & pitches free camera; flicks left/right to switch Twin target)',
      '<kbd>B</kbd> / <kbd>○</kbd>: <strong>Tap-release to Roll</strong>, <strong>Hold to Sprint</strong> (combine with <kbd>RB</kbd> for <strong>Roll / Running Attacks</strong>)',
      '<kbd>RB</kbd> / <kbd>R1</kbd>: Light Attack (3-hit combo / <strong>Critical Riposte</strong> on staggered Boss)',
      '<kbd>RT</kbd> / <kbd>R2</kbd>: Heavy Attack (tap or <strong>hold to charge</strong>)',
      '<kbd>LB</kbd> / <kbd>L1</kbd>: Hold to Guard',
      '<kbd>LT</kbd> / <kbd>L2</kbd>: Shield Parry',
      '<kbd>X</kbd> / <kbd>□</kbd>: Drink Estus Flask',
      '<kbd>R3</kbd>: Toggle Lock-On; <kbd>D-Pad Left/Right</kbd>: Switch Twin target',
      '<kbd>Start</kbd> / <kbd>Options</kbd>: Open Menu & Settings (Title & Combat); <kbd>Select</kbd>: Cycle Training Dummy mode',
      '<strong>Menu Navigation</strong>: D-Pad / Stick browse, <kbd>Right Stick</kbd> scroll guide, <kbd>A</kbd>/<kbd>✕</kbd> Confirm, <kbd>B</kbd>/<kbd>○</kbd> Back, <kbd>X</kbd>/<kbd>□</kbd> Boss Rush (unlocked), <kbd>Y</kbd>/<kbd>△</kbd> Training, <kbd>LB</kbd>/<kbd>RB</kbd> (or <kbd>Select</kbd>) Difficulty / Tabs',
    ],
    guideBossTitle: 'Combat & Boss Tips',
    guideBossItems: [
      '<strong>Gold vs Red Glints</strong>: Deflect <strong>gold-glint</strong> attacks with <kbd>F</kbd> / <kbd>LT</kbd> for an instant stagger. <strong>Red-glint</strong> attacks are unparryable (parrying triggers a costly Partial Parry — roll instead).',
      '<strong>Unblockable Grabs</strong>: When a Boss gauntlet or scythe ignites with <strong>violet-crimson flame</strong>, both Guard and Parry fail completely — dodge through with roll i-frames!',
      '<strong>Status Effects & Hazards</strong>: Malkai’s scythe, Malgrath, and Nox (Phase 2) inflict <strong>Bleed</strong> (burst damage at 100%), Veyra (Phase 2) and Eldr inflict <strong>Frostbite</strong> (burst + slower stamina regen), and heavy slams from Brum & Solaris leave burning <strong>Molten Pools</strong>.',
      '<strong>Stagger & Golden Reticle</strong>: Break Boss poise with Heavy, Charged Heavy, or Parry. When the lock-on ring turns into a <strong>Golden Execution Reticle</strong>, press Light for a devastating Riposte!',
      '<strong>Shield & Parry Warden (Eldr)</strong>: Shatter his tower shield guard with Heavy attacks, and break his golden Parry Stance with an unparryable <strong>Fully Charged Heavy</strong> or flank behind him.',
      '<strong>Poise & Multi-Phase Revives</strong>: Agile bosses (Veyra, Malkai, Nox) flinch on hits; late-game Lords revive with full health bars and even ascend into a <strong>Phase 3</strong>!',
    ],
  },

  ja: {
    pageTitle: '余燼の騎士 — Low Poly ソウルライク ボス戦',
    eyebrow: 'LOW POLY SOULS-LIKE • TEN LORDS PANTHEON',
    gameTitle: '余燼の騎士',
    gameSubtitle: 'EMBER KNIGHT — 十王の殿堂',
    pantheonTitle: '十王の殿堂（順次討伐で解放）',
    progressCount: (n, total) => `討伐数 ${n} / ${total}`,
    diffEasy: '難易度：簡単',
    diffNormal: '難易度：標準',
    diffHard: '難易度：困難 (被ダメ ×1.6)',
    diffTooltip: '難易度切替：簡単（基準HP）／標準（既定・HP ×1.6）／困難（HP ×1.6・被ダメージ ×1.6）',
    titleMenuBtn: '設定 / ガイド',
    resetProgress: '進行リセット',
    resetConfirm: '本当に実行？',
    statusChallenge: '挑戦可能',
    statusDefeated: '討伐済',
    statusDefeatedTime: (t) => `討伐済 ${t}`,
    badgeNoHit: 'ノーダメージ討伐',
    badgeNoFlask: '回復なし討伐',
    startBtnBoss: (shortName) => `霧をくぐる — ${shortName}`,
    bossRushBtn: '十王連戦',
    bossRushBtnBest: (crown, time) => `十王連戦${crown ? ' ✦' : ''} (${time})`,
    trainingBtn: '演武場 — 動作練習',
    titleHint: 'WASD 移動・Space 回避・左クリック 弱攻撃・E タメ強攻撃・右クリック ガード・F パリィ・R 回復（コントローラー対応）',
    flaskName: 'エスト瓶',
    bleedLabel: '出血',
    frostLabel: '凍傷',
    frostChilledLabel: '凍傷中',
    lockonDummy: 'ロックオン中 (Tab)',
    lockonFree: '自由視点 (Tab)',
    guardPill: '盾ガード中',
    enterBossBtn: '霧をくぐる（ボスへ挑む）',
    menuBtn: 'メニュー / 設定 (Esc)',
    bossRushPill: (cur, total) => `十王連戦 ${cur} / ${total}`,
    introSkipHint: 'いずれかのキーでスキップ',
    sparringModes: {
      parry: '人形：パリィ練習',
      mix: '人形：金赤ミックス',
      grab: '人形：掴み回避練習',
      off: '人形：停止',
    },
    trainingTitle: '演武場・実戦稽古',
    trainingSubtitle: 'TRAINING GROUNDS — ガード・パリィ・ローリング攻撃・ダッシュ攻撃・掴み回避を安全に練習（被ダメージ0）',
    trainingDamage: (d) => `ダメージ ${d}`,
    chargeLabel: 'タメ CHARGE',
    keybinds: [
      ['WASD', '移動'],
      ['Space', '回避'],
      ['Shift', 'ダッシュ'],
      ['左/J', '弱攻撃'],
      ['E/K', 'タメ強攻撃'],
      ['右/L', 'ガード'],
      ['F/Q', 'パリィ'],
      ['R', '回復'],
    ],
    trainingTelemetry: {
      idle: '待機 IDLE',
      ready: '準備完了',
      block: 'ガード中 BLOCK',
      blockWin: 'ダメージ軽減中',
      sprint: 'ダッシュ SPRINT',
      sprintWin: '弱攻撃でダッシュ斬り',
      roll: 'ローリング ROLL',
      rollIframe: '無敵時間 ACTIVE',
      rollRec: '弱攻撃でロリ突き',
      rollAtk: 'ローリング突き',
      rollAtkWin: '鋭い突き判定',
      runAtk: 'ダッシュ斬り',
      runAtkWin: '踏み込み斬撃',
      light: (step) => `弱攻撃 ${step}/3 斬撃`,
      lightWin: '攻撃判定中',
      charge: (pct) => `タメ強攻撃 ${pct}%`,
      chargeNear: '最大タメ間近！',
      chargeHold: '力を収束中',
      heavyFull: '最大タメ強攻撃！',
      heavy: '強攻撃 HEAVY',
      heavyFullWin: '特大の体勢崩し',
      heavyWin: '重斬撃判定',
      parry: 'パリィ PARRY',
      parryActive: 'パリィ受付中！',
      parryStart: '発生前隙',
      parryRec: '硬直中',
      parrySuccess: 'パリィ成功！',
      parryRiposte: '致命の一撃が可能',
      guardBreak: 'ガード崩し',
      guardBreakWin: 'スタミナ枯渇',
      critical: '致命の一撃',
      criticalWin: '演武人形を処刑',
      hitstun: '被弾硬直',
      hitstunWin: '演武場ノーダメージ',
      grabbed: '掴み拘束中',
      grabbedWin: '0ダメ（回避で避ける）',
      heal: 'エスト瓶使用',
      healWin: '回復モーション',
    },
    callouts: {
      chargedHeavy: '最大タメ強攻撃！',
      staggered: '体勢崩し！正面から弱攻撃で致命の一撃',
      parrySuccess: 'パリィ成功！',
      perfectDodge: 'ジャスト回避！',
      partialParry: '不完全パリィ',
      guardBreak: 'ガード崩し！',
      critical: '致命の一撃！',
      grabCaught: '掴まれた！ローリング無敵時間で回避せよ',
    },
    resultVictoryZh: '薪 の 王 、 撃 破',
    resultDefeatZh: '死　亡',
    resultRushCompleteZh: '十 王 連 戦 制 覇',
    resultNextBoss: (name) => `次の王へ挑む：${name}`,
    resultNextRush: (n, total, name) => `連戦続行 (${n}/${total})：${name}`,
    retryBtn: '再挑戦する',
    retryRushBtn: '十王連戦に再挑戦',
    backTitleBtn: '十王の殿堂へ戻る',
    statTime: '戦闘時間',
    statParries: 'パリィ成功',
    statCriticals: '致命の一撃',
    statDodges: 'ジャスト回避',
    statHits: '被弾回数',
    statCount: (n) => `${n} 回`,
    dialogTitle: 'ゲーム設定・戦闘ガイド',
    dialogLead: '一時停止中です。言語・音量・映像設定の変更や操作方法・ボス攻略・更新履歴の確認ができます：',
    dialogLeadTitle: '言語・音量・映像設定の変更や操作方法・ボス攻略・更新履歴の確認ができます：',
    tabGuide: '操作方法',
    tabBoss: 'ボス攻略',
    tabSettings: 'ゲーム設定',
    tabChangelog: '更新履歴',
    changelogTitle: 'バージョン履歴',
    changelogLinksTitle: 'リンク・不具合報告',
    changelogFeedbackLead: '不具合のご報告やご意見は、GitHub の Issue または Plurk・Instagram・Threads の DM までお寄せください：',
    linkGithubRepo: 'GitHub リポジトリ',
    linkGithubIssues: 'GitHub で Issue を立てる',
    dialogBackTitle: '十王の殿堂へ戻る',
    dialogRestart: 'やり直す',
    dialogResume: 'ゲームに戻る',
    dialogClose: '閉じる',
    settings: {
      language: '表示言語 (Language)',
      bgmEnabled: 'BGM 有効 (BGM)',
      bgmVol: 'BGM 音量',
      sfxEnabled: '効果音有効 (SFX)',
      sfxVol: '効果音 音量 (SFX)',
      mouseSens: '自由視点マウス感度',
      pointerLock: '自由視点カーソル固定 (Pointer Lock)',
      bloom: 'ブルーム発光演出 (Bloom)',
      reducedShake: '画面揺れ・フラッシュを軽減',
      rumble: 'コントローラー振動 (Haptics)',
    },
    guideKbTitle: 'キーボード / マウス操作',
    guideKbItems: [
      '<kbd>W A S D</kbd>：移動（ロックオン時は旋回移動）',
      '<kbd>Space</kbd>：ローリング回避（無敵時間あり；直後に弱攻撃で<strong>ローリング突き</strong>）',
      '<kbd>Shift</kbd>：長押しでダッシュ（ダッシュ中に弱攻撃で<strong>ダッシュ斬り</strong>）',
      '<kbd>左クリック</kbd> / <kbd>J</kbd>：弱攻撃（3段コンボ；体勢崩し中に正面で<strong>致命の一撃</strong>）',
      '<kbd>E</kbd> / <kbd>K</kbd>：強攻撃（短押しで強攻撃；<strong>長押し</strong>で最大タメ強攻撃）',
      '<kbd>右クリック</kbd> / <kbd>L</kbd>：長押しで盾ガード（スタミナ消費、0になるとガード崩し）',
      '<kbd>F</kbd> / <kbd>Q</kbd>：盾パリィ（攻撃直前に弾き、ボスを一撃で体勢崩し）',
      '<kbd>R</kbd>：エスト瓶で回復（各戦3回、飲用中は移動低下）',
      '<kbd>Tab</kbd> / <kbd>中クリック</kbd>：ロックオン切替；双子戦は <kbd>C</kbd> / <kbd>ホイール</kbd> で対象変更',
      '<kbd>自由視点</kbd>：ロック解除中にマウス移動または <kbd>方向キー</kbd> で360°回転・上下仰俯；<kbd>Esc</kbd> でメニュー',
    ],
    guidePadTitle: 'コントローラー操作（Xbox / PlayStation）',
    guidePadItems: [
      '<kbd>左スティック</kbd>：移動（<kbd>右スティック</kbd> 自由視点の回転・上下仰俯；双子ロック時は左右で対象変更）',
      '<kbd>B</kbd> / <kbd>○</kbd>：<strong>短押し離しで回避</strong>、<strong>長押しでダッシュ</strong>（<kbd>RB</kbd> 併用で<strong>ロリ突き／ダッシュ斬り</strong>）',
      '<kbd>RB</kbd> / <kbd>R1</kbd>：弱攻撃（3段コンボ／体勢崩し中に<strong>致命の一撃</strong>）',
      '<kbd>RT</kbd> / <kbd>R2</kbd>：強攻撃（短押し／<strong>長押しで最大タメ強攻撃</strong>）',
      '<kbd>LB</kbd> / <kbd>L1</kbd>：長押しで盾ガード',
      '<kbd>LT</kbd> / <kbd>L2</kbd>：盾パリィ',
      '<kbd>X</kbd> / <kbd>□</kbd>：エスト瓶で回復',
      '<kbd>R3</kbd>：ロックオン切替；<kbd>十字キー左右</kbd>：双子戦の対象切替',
      '<kbd>Start</kbd> / <kbd>Options</kbd>：タイトル／戦闘中にメニューと設定を開く；<kbd>Select</kbd>：演武場の人形モード切替',
      '<strong>メニュー操作</strong>：十字キー／左スティック選択、<kbd>右スティック</kbd> ガイドスクロール、<kbd>A</kbd>/<kbd>✕</kbd> 決定、<kbd>B</kbd>/<kbd>○</kbd> 戻る、<kbd>X</kbd>/<kbd>□</kbd> 十王連戦（解放後）、<kbd>Y</kbd>/<kbd>△</kbd> 演武場、<kbd>LB</kbd>/<kbd>RB</kbd>（または <kbd>Select</kbd>）難易度／タブ切替',
    ],
    guideBossTitle: 'ボス攻略の要点',
    guideBossItems: [
      '<strong>金閃と赤閃の見極め</strong>：武器が<strong>金色に光る</strong>攻撃は <kbd>F</kbd> / <kbd>LT</kbd> でパリィ可能。<strong>赤く光る</strong>攻撃はパリィ不可（無理に弾くと不完全パリィとなりスタミナを1.55倍消費するため回避推奨）。',
      '<strong>ガード・パリィ不能の掴み技</strong>：籠手や大鎌が<strong>紫紅の暗炎</strong>を纏って突進する技はガードもパリィも無効。ローリングの無敵時間でかわすと絶好の反撃機会になる！',
      '<strong>状態異常と溶岩残火</strong>：墓所の死神の大鎌・血月の狂獣・深淵の双子（二段階）は<strong>出血</strong>（蓄積最大で大ダメージ）、蒼白の剣姫（二段階）と霜冠の番人は<strong>凍傷</strong>（大ダメージ＋スタミナ回復低下）を付与。巨像と日蝕の古王の重撃は<strong>溶岩残火</strong>を残すため距離を取ろう。',
      '<strong>体勢崩しと黄金処刑レティクル</strong>：強攻撃・タメ強攻撃・パリィで体勢を崩すと、ロックオン照準が<strong>黄金の処刑リング</strong>に変化。正面（巨像は頭部）から弱攻撃で致命の一撃を叩き込め！',
      '<strong>大盾＆パリィ使い（エルドル）</strong>：盾ガード中は強攻撃で崩すか背後を取ろう。黄金の<strong>パリィ構え</strong>には正面から弱攻撃せず、パリィ不能な<strong>最大タメ強攻撃</strong>か背後攻撃で対処。',
      '<strong>強靭と多段階復活</strong>：軽量級ボス（ヴェイラ・マルカイ・ノクス）は攻撃で怯ませることが可能。終盤の強敵はHP0からの完全復活や<strong>第三段階</strong>への覚醒を備える！',
    ],
  },
};

let currentLang = 'zh-Hant';

export function getLang() {
  return currentLang;
}

export function setLang(lang) {
  currentLang = SUPPORTED_LANGS.includes(lang) ? lang : 'zh-Hant';
  if (typeof document !== 'undefined') {
    document.documentElement.lang = currentLang;
    document.title = t('pageTitle');
  }
  return currentLang;
}

export function cycleLang() {
  const idx = SUPPORTED_LANGS.indexOf(currentLang);
  return setLang(SUPPORTED_LANGS[(idx + 1) % SUPPORTED_LANGS.length]);
}

export function t(key, ...args) {
  const table = DICT[currentLang] || DICT['zh-Hant'];
  const val = table[key] ?? DICT['zh-Hant'][key];
  return typeof val === 'function' ? val(...args) : val;
}

export function getBossLocalized(bossId, fallbackMeta = null) {
  const entry = BOSS_I18N[bossId];
  const loc = entry?.[currentLang] || entry?.['zh-Hant'];
  if (!loc) {
    return {
      name: fallbackMeta?.name || bossId,
      arenaName: fallbackMeta?.arenaName || '',
      styleTag: fallbackMeta?.styleTag || '',
      shortName: (fallbackMeta?.name || bossId).split('・')[0],
    };
  }
  const shortName = currentLang === 'en' ? loc.name.split(',')[0] : loc.name.split('・')[0];
  return { ...loc, shortName };
}

/**
 * Applies current language to all static DOM elements across Title Screen, HUD, Result Screen, and Controls/Settings Dialog.
 */
export function applyStaticI18n() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = currentLang;
  document.title = t('pageTitle');

  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el && typeof text === 'string') el.textContent = text;
  };
  const setHtml = (id, html) => {
    const el = document.getElementById(id);
    if (el && typeof html === 'string') el.innerHTML = html;
  };

  setText('title-eyebrow', t('eyebrow'));
  setText('game-title-heading', t('gameTitle'));
  setText('game-subtitle-text', t('gameSubtitle'));
  setText('pantheon-title-text', t('pantheonTitle'));
  setText('training-btn', t('trainingBtn'));
  setText('title-hint-line', t('titleHint'));
  setText('lang-toggle-btn', `◈ ${LANG_LABELS[currentLang]}`);
  setText('title-menu-btn', t('titleMenuBtn'));

  setText('flask-name-label', t('flaskName'));
  setText('status-bleed-label', t('bleedLabel'));
  setText('guard-pill', t('guardPill'));
  setText('enter-boss-btn', t('enterBossBtn'));
  setText('help-btn', t('menuBtn'));
  setText('intro-skip-hint', t('introSkipHint'));
  setText('training-title-name', t('trainingTitle'));
  setText('training-title-subtitle', t('trainingSubtitle'));
  setText('training-charge-label', t('chargeLabel'));
  setText('back-title-btn', t('backTitleBtn'));

  // Keybind strip
  const kbStrip = document.getElementById('keybind-strip');
  if (kbStrip) {
    kbStrip.innerHTML = t('keybinds')
      .map(([k, lbl]) => `<span><kbd>${k}</kbd> ${lbl}</span>`)
      .join('');
  }

  // Controls & Settings Dialog
  setText('controls-dialog-title', t('dialogTitle'));
  setText('controls-dialog-lead', t('dialogLead'));
  setText('tab-guide-btn', t('tabGuide'));
  setText('tab-boss-btn', t('tabBoss'));
  setText('tab-settings-btn', t('tabSettings'));
  setText('tab-changelog-btn', t('tabChangelog'));
  setText('changelog-title', t('changelogTitle'));
  setText('changelog-links-title', t('changelogLinksTitle'));
  setText('changelog-feedback-lead', t('changelogFeedbackLead'));
  setText('link-github-repo', t('linkGithubRepo'));
  setText('link-github-issues', t('linkGithubIssues'));
  setText('dialog-title-btn', t('dialogBackTitle'));
  setText('dialog-restart-btn', t('dialogRestart'));
  setText('dialog-resume-btn', t('dialogResume'));

  const changelogList = document.getElementById('changelog-list');
  if (changelogList) {
    changelogList.replaceChildren();
    for (const entry of CHANGELOG_ENTRIES) {
      const card = document.createElement('article');
      card.className = 'changelog-entry';

      const header = document.createElement('div');
      header.className = 'changelog-entry-header';

      const ver = document.createElement('span');
      ver.className = 'changelog-version';
      ver.textContent = entry.version;
      header.appendChild(ver);

      const tagText = entry.tag?.[currentLang] || entry.tag?.['zh-Hant'];
      if (tagText) {
        const tag = document.createElement('span');
        tag.className = 'changelog-tag';
        tag.textContent = tagText;
        header.appendChild(tag);
      }

      if (entry.date) {
        const dateEl = document.createElement('span');
        dateEl.className = 'changelog-date';
        dateEl.textContent = entry.date;
        header.appendChild(dateEl);
      }
      card.appendChild(header);

      const summaryText = entry.summary?.[currentLang] || entry.summary?.['zh-Hant'];
      if (summaryText) {
        const p = document.createElement('p');
        p.className = 'changelog-summary';
        p.textContent = summaryText;
        card.appendChild(p);
      }

      const items = entry.notes?.[currentLang] || entry.notes?.['zh-Hant'] || [];
      if (items.length > 0) {
        const ul = document.createElement('ul');
        ul.className = 'changelog-notes';
        for (const item of items) {
          const li = document.createElement('li');
          li.textContent = item;
          ul.appendChild(li);
        }
        card.appendChild(ul);
      }

      changelogList.appendChild(card);
    }
  }

  setText('guide-kb-title', t('guideKbTitle'));
  setHtml('guide-kb-list', t('guideKbItems').map((li) => `<li>${li}</li>`).join(''));
  setText('guide-pad-title', t('guidePadTitle'));
  setHtml('guide-pad-list', t('guidePadItems').map((li) => `<li>${li}</li>`).join(''));
  setText('guide-boss-title', t('guideBossTitle'));
  setHtml('guide-boss-list', t('guideBossItems').map((li) => `<li>${li}</li>`).join(''));

  const s = t('settings');
  setText('label-setting-lang', s.language);
  setText('label-setting-bgm-on', s.bgmEnabled);
  setText('label-setting-bgm', s.bgmVol);
  setText('label-setting-sfx-on', s.sfxEnabled);
  setText('label-setting-sfx', s.sfxVol);
  setText('label-setting-sens', s.mouseSens);
  setText('label-setting-plock', s.pointerLock);
  setText('label-setting-bloom', s.bloom);
  setText('label-setting-shake', s.reducedShake);
  setText('label-setting-rumble', s.rumble);

  const langSel = document.getElementById('setting-language');
  if (langSel && langSel.value !== currentLang) {
    langSel.value = currentLang;
  }
}
