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
    version: 'v1.1.2',
    date: '2026-12-28',
    tag: { 'zh-Hant': '最新', en: 'LATEST', ja: '最新' },
    summary: {
      'zh-Hant': '補齊純鍵盤全流程快捷操作，並升級多手把插槽自動偵測與熱插拔防誤觸。',
      en: 'Completed full keyboard-only menu and Training Grounds controls, plus multi-slot gamepad auto-detection and hot-plug edge protection.',
      ja: 'キーボード単体での全操作・演武場ショートカットを完備し、マルチスロットのコントローラー自動検出と再接続時の誤作動防止に対応しました。',
    },
    notes: {
      'zh-Hant': [
        '主畫面未聚焦其他操作按鈕時，直接按 Enter 即可開始挑戰目前選中的 Boss。',
        '修正純鍵盤聚焦難度或語系按鈕按 Enter 切換後失去焦點的問題，可連續按 Enter 循環切換。',
        '演武場新增鍵盤快捷鍵：按 T 切換人偶練習模式、按 B 直接踏入霧門挑戰 Boss（按鈕與操作說明同步標示）。',
        '手把輸入改為自動偵測第一支已連線的控制器（不再限定 0 號插槽），並於斷線／切換插槽時重設按鍵狀態以防重連誤觸翻滾。',
      ],
      en: [
        'Allowed pressing Enter directly on the Title Screen to start the selected Boss fight when no other action button is focused.',
        'Fixed keyboard focus being lost after pressing Enter on the Difficulty or Language buttons so players can cycle them repeatedly without a mouse.',
        'Added Training Grounds keyboard shortcuts: T to cycle dummy sparring modes and B to traverse the fog into the selected Boss fight (labeled on buttons and Controls guide).',
        'Updated gamepad input to auto-detect the first connected controller in any slot (not just slot 0) and reset button edge state on disconnect or slot switch to prevent stray rolls.',
      ],
      ja: [
        'タイトル画面で他の操作ボタンにフォーカスしていない状態から、Enter キーでそのまま選択中のボス戦を開始できるよう改善。',
        '難易度・言語ボタンをキーボードの Enter で操作した際にフォーカスが外れる不具合を修正し、連続切替に対応。',
        '演武場にキーボード用ショートカットを追加（T で人形モード切替、B で霧をくぐってボス戦へ移行；ボタンと操作ガイドへ表記追加）。',
        'コントローラー入力を 0 番スロット固定から最初の接続済みデバイス自動検出へ変更し、切断・切替時のボタン状態初期化で再接続時の誤回避を防止。',
      ],
    },
  },
  {
    version: 'v1.1.1',
    date: '2026-12-26',
    summary: {
      'zh-Hant': '新增最高難度「惡夢」並全面改為四難度獨立存檔，同時微調凱爾沃斯振翼氣爆前搖與玩家格擋前搖時間。',
      en: 'Added the Nightmare difficulty tier, separated all four difficulties into independent save slots, and tuned Kaelvos’s Wing Gale Slam and player parry startup.',
      ja: '最高難易度「悪夢」を追加して全 4 難易度を完全独立セーブ化し、カエルヴォスの翼嵐小跳躍とプレイヤーのパリィ発生フレームを調整しました。',
    },
    notes: {
      'zh-Hant': [
        '四種難度（簡單／標準／困難／惡夢）改為完全獨立存檔，各自保存 Boss 解鎖進度、十王連戰解鎖、最佳時間與無傷／無喝水徽章（既有紀錄自動遷移至對應難度）。',
        '新增更高難度「惡夢」（標準或困難十王全破後解鎖，附 ◈ 榮譽標記）。',
        '首次達成「惡夢」解鎖條件時，於勝利結算畫面顯示專屬解鎖提示徽章。',
        '強化「困難」難度的 Boss 挑戰性。',
        '移除難度按鈕與提示中的倍率數值說明，保留探索未知強度的類魂體驗。',
        '「重設進度」按鈕改為僅清除目前所選難度的存檔，不影響其他難度紀錄。',
        '延長凱爾沃斯振翼氣爆小跳前搖至 0.76s、新增地面收縮預警圈並拉開後續落雷斬節奏，改善近戰閃避體驗。',
        '玩家盾牌格擋前搖由 0.167s 縮短為 0.133s（維持 0.200s 有效判定時間），出招反應更俐落。',
      ],
      en: [
        'Separated Easy, Standard, Hard, and Nightmare into fully independent save slots—each tracking its own Boss unlocks, Boss Rush unlock, best times, and No-Hit/No-Flask badges (existing saves migrate automatically).',
        'Added a new Nightmare difficulty tier (unlocked after clearing all 10 Lords on Standard or Hard, with ◈ clear crests).',
        'Added a dedicated Nightmare unlock badge on the Victory Result Screen when first unlocking Nightmare.',
        'Raised the Boss challenge of Hard mode.',
        'Removed numerical multiplier hints from difficulty labels and tooltips so players can experience each tier organically.',
        'Scoped Reset Save to clear only the currently selected difficulty without wiping other difficulty saves.',
        'Extended Kaelvos’s Wing Gale Slam startup to 0.76s with a contracting ground warning ring and wider spacing before the follow-up lightning slam.',
        'Reduced player shield parry startup from 10f to 8f while keeping the 12f active window for snappier responsiveness.',
      ],
      ja: [
        '4 つの難易度（簡単／標準／困難／悪夢）を完全独立セーブ化し、ボス解放・十王連戦解放・最速記録・ノーダメージ／回復なし称号を難易度別に管理（既存セーブは自動移行）。',
        '上位難易度「悪夢」（標準または困難で十王制覇後に解放・◈ 紋章付き）を新設。',
        '「悪夢」を初めて解放した際、勝利リザルト画面に専用の解放通知バッジを表示。',
        '「困難」難易度のボス戦の手応えを強化。',
        '難易度ボタンとツールチップから倍率数値表記を撤廃し、手探りで挑むソウルライク体験を重視。',
        '「進行リセット」を現在選択中の難易度のみ初期化する仕様に変更。',
        'カエルヴォスの翼嵐小跳躍の発生を 0.76s へ延長し、地面収縮予兆リングを追加しつつ後続の落雷斬との間隔を拡大。',
        'プレイヤーのパリィ発生を 10F から 8F へ短縮（有効 12F は維持）し、応答性を向上。',
      ],
    },
  },
  {
    version: 'v1.1.0',
    date: '2026-12-26',
    summary: {
      'zh-Hant': '大幅升級交響 BGM 與戰鬥音效質感，全面精修十王戰鬥公平性、雙子機制、4× MSAA 畫面抗鋸齒與多項介面細節。',
      en: 'Major orchestral BGM & combat SFX overhaul, ten-lord combat fairness & Abyssal Twins upgrades, 4× MSAA Bloom rendering, and UI/UX polish.',
      ja: '交響 BGM・戦闘効果音を大幅に刷新し、十王戦の公平性・深淵の双子ギミック・4× MSAA 描画・UI／UX の細部を徹底改善しました。',
    },
    notes: {
      'zh-Hant': [
        '交響 BGM 引擎重鍛：導入立體聲樂團擺位與 3.8 秒大教堂空間殘響，升級 3-Formant 合唱團、延遲顫音弦樂、飽和低音銅管、戰鼓與鍛鐵鐵砧。',
        'BGM 編曲深化：新增主畫面慢板鋼琴旋律、樂句定音鼓過門滾奏，以及索拉瑞斯三階孤寂鋼琴動機。',
        '音效空間化與分層：加入石室空間反射、連段揮劍音色起伏、盔甲打擊瞬態、原素瓶聖火和弦、霧門低鳴與選單輕點音效。',
        '完美格擋、失衡與處決瞬間新增短暫 BGM 壓低效果，強化重音衝擊感。',
        '修正艾爾德瞬間讀指令格擋陷阱（舉盾滿 0.20s 才生效，每次揮刀僅判定一次反應）。',
        '修正 Boss 跳躍過頭時鎖定視角 180° 猛甩導致方向反轉的問題。',
        '修正索拉瑞斯三階斬擊波在晚格擋後仍會反炸玩家的雙重命中問題。',
        '移除熔岩池持續傷害的 55ms 全畫面打擊停頓，避免干擾翻滾與格擋節奏。',
        '為奧蕾莉亞新增飛天與光矛雨冷卻，避免遠距離無限連發。',
        '為全體 Boss 加入避免連續重複施放相同招式的保護。',
        '修正手把 B／○ 衝刺與翻滾門檻重疊導致多翻滾的問題。',
        '修正蓄力重擊遭打斷或取消時蓄力條殘留未歸零的問題。',
        '修正破防與出血／凍傷爆發未計入受擊次數的問題。',
        '修正場地邊緣發動致命一擊時角色與 Boss 穿模重疊的問題。',
        '深淵雙子一刀同時揮中諾克斯與露娜時，兩者皆判定命中並扣雙倍血量。',
        '修正露娜開場公轉角度錯誤導致直衝玩家臉上的問題。',
        '改善露娜近身公轉拉距走位，避免貼身繞圈。',
        '為露娜新增獨立失衡機制、金色處決準心與完整二段致命一擊。',
        '開啟 Bloom 後製時同步啟用 4× MSAA 抗鋸齒。',
        '微調輝光門檻與明亮場地材質，降低地板過度反光。',
        'Boss 轉階段時的場地燈光切換改為平滑漸變。',
        '為 Boss 進出攻擊補上姿勢平滑混合，消除切換動作時的瞬間跳動。',
        '將十座場地的重複幾何體改為 Instancing 批次繪製，降低 GPU 繪製負擔。',
        '消除進入演武場時的 Shader 重編譯頓挫。',
        '新增戰鬥中切換分頁或視窗失焦時自動暫停的功能。',
        '結算畫面新增 Boss 名稱與難度標籤。',
        '遊戲設定分頁新增目前難度顯示。',
        '改為依難度獨立保存最佳時間，簡單模式不再覆蓋標準／困難紀錄。',
        '困難模式討伐與十王連戰新增 ❖ 榮譽標記。',
        '首訪改依瀏覽器語系自動偵測，不再預設寫死正體中文。',
        '修正英文版 Boss 血條副標重複顯示名稱的問題。',
        '修正英文版十王全破後標題頂部工具列換行破版的問題。',
        '版本紀錄分頁新增「返回遊戲倉庫」連結。',
        '版本紀錄底部連結支援手把左右鍵切換焦點。',
        '觸控裝置主畫面新增鍵鼠／手把建議提示。',
        '修正跳過演出提示在手機、平板與筆電寬度上遮擋 Boss 血條的問題。',
        '直式螢幕自動放寬攝影機視角（FOV），避免 Boss 與自身角色遭到裁切。',
      ],
      en: [
        'Orchestral BGM Overhaul: Added stereo orchestral staging and 3.8s cathedral early-reflection reverb, upgrading 3-formant choir, ensemble strings with delayed vibrato, saturated brass, pitched war drums, and forged anvils.',
        'BGM Arrangement Depth: Added a new Title Sanctuary felt-piano melody, phrase-climax timpani rolls, and a Solaris Phase 3 piano counterpoint.',
        'Spatial & Layered SFX: Added stone-arena chamber reverb, combo-varied sword swings, metallic impact layers, bonfire Estus chord, Fog Gate swell, and subtle UI ticks.',
        'Added brief BGM impact ducking on Perfect Parry, Stagger, and Critical Riposte finishers.',
        'Fixed Eldr’s 0-frame parry trap (parry activates after the 0.20s shield raise; reactive defense rolls once per swing).',
        'Fixed lock-on camera 180° whip when bosses leap directly overhead.',
        'Fixed Solaris Phase 3 delayed slam wave double-hitting after a late parry.',
        'Removed 55ms hitstop stutter from molten pool DoT ticks so rolls and parries stay crisp.',
        'Added flight and spear-rain cooldowns for Aurelia to prevent back-to-back aerial lockouts.',
        'Added lightweight anti-repeat protection across all bosses to avoid identical consecutive moves.',
        'Fixed gamepad B/Circle sprint-vs-roll threshold overlap causing accidental extra rolls.',
        'Fixed the Heavy charge gauge getting stuck after an attack interrupt or combo cancel.',
        'Fixed Guard Breaks and Bleed/Frostbite procs not incrementing Hits Taken for No-Hit badges.',
        'Fixed arena-edge Critical Riposte wall clipping against perimeter boundaries.',
        'Abyssal Twins: Cleaving both Nox & Luna in one swing now hits both for double damage.',
        'Fixed Luna’s opening orbit angle causing her to rush straight into the player.',
        'Improved Luna’s orbital flank-spacing steering when the player closes in.',
        'Added independent poise stagger, golden execution reticle, and full 2-stage Critical Ripostes for Luna.',
        'Enabled 4× MSAA anti-aliasing with Bloom active.',
        'Tuned Bloom threshold and bright-arena floor materials to reduce glare.',
        'Smoothed arena lighting color transitions across Boss phase shifts.',
        'Added Boss pose crossfading across attack transitions to remove 1-frame stance snaps.',
        'Instanced repeated arena geometry across all ten arenas to reduce GPU draw overhead.',
        'Eliminated shader recompilation stutters when entering the Training Grounds.',
        'Added automatic pause when switching browser tabs or losing window focus mid-fight.',
        'Added Boss Name & Difficulty pill on the Result Screen.',
        'Added active difficulty display in the Settings tab.',
        'Tracked best clear times per difficulty so Easy clears never overwrite Standard/Hard records.',
        'Added Hard-mode ❖ clear crests for Bosses and Boss Rush.',
        'Added first-visit browser language auto-detection instead of always defaulting to Traditional Chinese.',
        'Fixed duplicate Boss names appearing in English Boss HP bar subtitles.',
        'Fixed the English title header toolbar wrapping onto two rows at 10/10 completion.',
        'Added a Games Archive link to the Changelog panel.',
        'Added horizontal gamepad navigation across the Changelog links row.',
        'Added a keyboard/gamepad recommendation notice on the Title Screen for touch devices.',
        'Fixed the skip-intro prompt overlapping the Boss HP bar across mobile, tablet, and laptop viewports.',
        'Automatically widened camera FOV on portrait screens so the player and Boss stay cleanly framed.',
      ],
      ja: [
        '交響 BGM エンジン刷新：オーケストラ立体定位と 3.8 秒大聖堂リバーブを導入し、3-Formant 合唱・遅延ビブラート弦楽・飽和低音金管・戦太鼓・鍛鉄アンビルを強化。',
        'BGM 編曲深化：タイトル画面のピアノ主旋律、フレーズ末尾のティンパニロール、ソラリス三段階のピアノ動機を追加。',
        '効果音の空間化と多層化：石室空間リバーブ、連撃ごとの剣戟音色変化、甲冑打撃層、エスト瓶の聖火和音、霧門低鳴、UI クリック音を追加。',
        'パリィ成功・体勢崩し・致命の一撃の瞬間に BGM ダッキングを追加し、重低音の迫力を強化。',
        'エルドルの 0F パリィ罠を修正（構え 0.20s 後から有効、1 振りにつき 1 回のみ反応判定）。',
        'ボス頭上跳躍時にロックオン視点が 180° 急回転して操作が反転する問題を修正。',
        'ソラリス三段階の遅延斬撃波が遅めパリィ後に二重被弾する問題を修正。',
        '溶岩ダメージの 55ms ヒットストップ硬直を撤廃し、回避・パリィのテンポを改善。',
        'アウレリアの飛翔・光槍雨にクールダウンを追加し、連続滞空を防止。',
        '全ボスに同一攻撃の連続選出を抑える保護を追加。',
        'コントローラー B／○ のダッシュと回避の判定重複による誤回避を修正。',
        'タメ強攻撃の中断・キャンセル時にタメゲージが残留する不具合を修正。',
        'ガード崩しや出血／凍傷の爆発が被弾回数に加算されない不具合を修正。',
        'アリーナ端で致命の一撃を出した際のめり込み問題を修正。',
        '深淵の双子でノクスとルナを同時斬りした際、両方ヒットして 2 倍ダメージが入るように変更。',
        'ルナの開幕公転角度ズレにより正面へ突進してしまう不具合を修正。',
        'ルナの近距離回避における公転軌道制御を改善。',
        'ルナに独立した体勢崩し・黄金処刑照準・完全な二段致命の一撃を追加。',
        'Bloom 有効時に 4× MSAA アンチエイリアスを有効化。',
        'ブルーム閾値と明るいアリーナの床質感を調整し、過剰な反射を抑制。',
        'ボスの段階移行時におけるアリーナ照明色の切替を滑らかに改善。',
        'ボスの攻撃前後へ姿勢クロスフェードを追加し、1 フレームの姿勢跳ねを解消。',
        '全 10 アリーナの反復幾何体をインスタンス化し、GPU 描画負荷を軽減。',
        '演武場へ遷移する際のシェーダー再コンパイルによる引っかかりを解消。',
        '戦闘中にタブ切替またはウィンドウ非アクティブ時に自動で一時停止する機能を追加。',
        'リザルト画面にボス名＆難易度タグを追加。',
        'ゲーム設定タブに現在の難易度表示を追加。',
        '難易度別の最速記録管理を導入し、簡単クリアで標準／困難記録が上書きされないよう改善。',
        '困難モード討伐および十王連戦クリアに ❖ 紋章を追加。',
        '初回訪問時のブラウザ言語自動判定を追加。',
        '英語版のボス HP バー副題で名称が重複表示される問題を修正。',
        '英語版で全 10 体討伐後にタイトル上部ツールバーが 2 段折り返す問題を修正。',
        '更新履歴タブに「ゲーム倉庫へ戻る」リンクを追加。',
        '更新履歴下部のリンク一覧でコントローラー左右移動に対応。',
        'タッチ端末のタイトル画面にキーボード／コントローラー推奨案内を追加。',
        'スキップ表示がスマートフォン・タブレット・ノート PC 幅でボス HP バーに重なる問題を修正。',
        '縦画面時にカメラ FOV を自動で広げ、プレイヤーとボスが見切れないように改善。',
      ],
    },
  },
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
        '完整類魂戰鬥：包含輕重連擊、蓄力重擊、翻滾突刺、衝刺斬、舉盾防禦、精準格擋、破防致命一擊、出血／凍傷異常狀態與原素瓶回復。',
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
    diffHard: '難度：困難',
    diffNightmare: '難度：惡夢',
    diffTooltip: '切換難度：簡單 ／ 標準 ／ 困難 ／ 惡夢（各難度獨立保存進度）',
    diffTooltipLocked: '切換難度：簡單 ／ 標準 ／ 困難（各難度獨立保存進度；標準或困難十王全破解鎖惡夢）',
    titleMenuBtn: '設定 / 說明',
    resetProgress: '重設進度',
    resetConfirm: '確認重設？',
    statusChallenge: '可挑戰',
    statusDefeated: '已討伐',
    statusDefeatedTime: (t) => `已討伐 ${t}`,
    badgeNoHit: '無傷討伐',
    badgeNoFlask: '無喝水討伐',
    badgeHardClear: '困難模式討伐',
    badgeNightmareClear: '惡夢模式討伐',
    nightmareUnlockedBadge: '已解鎖新難度：惡夢',
    startBtnBoss: (shortName) => `踏入霧門 — 挑戰${shortName}`,
    bossRushBtn: '十王連戰',
    bossRushBtnBest: (crown, time, crest) => {
      const c = typeof crest === 'string' ? crest : crest ? '❖' : '';
      return `十王連戰${c ? ` ${c}` : ''}${crown ? ' ✦' : ''} (${time})`;
    },
    bossRushTooltip: '連續討伐十王（每場恢復 2 瓶原素瓶）',
    sparringTooltip: '循環切換演武人偶練習模式',
    trainingBtn: '演武場 — 自由試動作',
    titleHint: 'WASD 移動・Space 翻滾・左鍵輕擊・E 蓄力重擊・右鍵防禦・F 格擋・R 喝水（支援手把）',
    touchNotice: '偵測到觸控裝置：本作需使用鍵盤滑鼠或藍牙手把遊玩。',
    twinNox: '諾克斯',
    twinLuna: '露娜',
    aria: {
      canvas: '餘燼騎士 3D 戰鬥畫面',
      playerHud: '玩家狀態',
      bossHud: 'Boss 狀態',
      trainingHud: '演武場練習狀態',
      keybinds: '快捷鍵提示',
      roster: 'Boss 選擇清單',
      dialogTabs: '選單分頁',
    },
    flaskName: '原素瓶',
    bleedLabel: '出血',
    frostLabel: '凍傷',
    frostChilledLabel: '凍傷中',
    lockonDummy: '已鎖定人偶 (Tab)',
    lockonFree: '自由視角 (Tab)',
    guardPill: '舉盾防禦',
    enterBossBtn: '踏入霧門 (B)',
    menuBtn: '選單 / 設定 (Esc)',
    bossRushPill: (cur, total) => `十王連戰 ${cur} / ${total}`,
    introSkipHint: '按任意鍵跳過演出',
    sparringModes: {
      parry: '人偶：格擋練習 (T)',
      mix: '人偶：金紅混招 (T)',
      grab: '人偶：抓技閃避 (T)',
      off: '人偶：關 (T)',
    },
    trainingTitle: '演武場・實戰對練',
    trainingSubtitle: 'TRAINING GROUNDS — 靠近演武人偶練習防禦、格擋、閃避抓技與致命一擊（無傷害）',
    trainingDamage: (d) => `傷害 ${d}`,
    chargeLabel: '蓄力 CHARGE',
    keybinds: [
      ['WASD', '移動'],
      ['Space', '翻滾'],
      ['Shift', '衝刺'],
      ['左鍵/J', '輕擊'],
      ['E/K', '蓄力重擊'],
      ['右鍵/L', '防禦'],
      ['F/Q', '格擋'],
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
      rollIframe: '無敵時間 ACTIVE',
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
      heavyFullWin: '超高失衡傷害',
      heavyWin: '重斬判定',
      parry: '盾牌格擋 PARRY',
      parryActive: '格擋判定有效！',
      parryStart: '前搖收盾',
      parryRec: '後搖收招',
      parrySuccess: '完美格擋！',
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
      grabCaught: '被抓到了！請用翻滾無敵時間閃避',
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
    statParries: '成功格擋',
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
    linkGamesHub: '返回遊戲倉庫',
    dialogBackTitle: '返回十王殿堂',
    dialogRestart: '重新開始',
    dialogResume: '繼續',
    dialogClose: '關閉',
    settings: {
      difficulty: '目前難度',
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
      '<kbd>Space</kbd>：翻滾閃避（內含無敵時間；翻滾後接輕攻可發動<strong>翻滾突刺</strong>）',
      '<kbd>Shift</kbd>：按住衝刺（衝刺中按輕攻可發動<strong>衝刺突進斬</strong>）',
      '<kbd>滑鼠左鍵</kbd> 或 <kbd>J</kbd>：輕攻擊（三段連擊；Boss 失衡時於正面按下觸發<strong>致命一擊</strong>）',
      '<kbd>E</kbd> 或 <kbd>K</kbd>：重攻擊（短按普通重擊；<strong>按住蓄力</strong>至劍身閃光可使出滿蓄力重擊）',
      '<kbd>滑鼠右鍵</kbd> 或 <kbd>L</kbd>：按住舉盾防禦（減傷並消耗精力，精力歸零會破防）',
      '<kbd>F</kbd> 或 <kbd>Q</kbd>：盾牌格擋（攻擊命中前瞬間撥開，直接使 Boss 失衡）',
      '<kbd>R</kbd>：飲用原素瓶（每場 3 瓶，飲用時移動變慢）',
      '<kbd>Tab</kbd> 或 <kbd>中鍵</kbd>：鎖定 / 解除鎖定；雙子戰可用 <kbd>C</kbd> / <kbd>滾輪</kbd> 切換目標',
      '<kbd>自由視角</kbd>：解除鎖定後移動滑鼠或按 <kbd>方向鍵</kbd> 可 360° 旋轉與上下仰俯；<kbd>Esc</kbd> 開啟選單',
      '<strong>純鍵盤／演武場快捷</strong>：主畫面 <kbd>↑</kbd><kbd>↓</kbd> 選王、<kbd>Enter</kbd> 直接開戰；演武場按 <kbd>T</kbd> 切換人偶模式、<kbd>B</kbd> 踏入霧門',
    ],
    guidePadTitle: '手把操作（Xbox / PlayStation）',
    guidePadItems: [
      '<kbd>左搖桿</kbd>：角色移動（<kbd>右搖桿</kbd> 自由視角 360° 與上下仰俯；雙子鎖定時左右撥動切換目標）',
      '<kbd>B</kbd> / <kbd>○</kbd>：<strong>輕按放開翻滾</strong>、<strong>按住衝刺</strong>（類魂操作；搭配 <kbd>RB</kbd> 可出<strong>翻滾突刺</strong>與<strong>衝刺突進斬</strong>）',
      '<kbd>RB</kbd> / <kbd>R1</kbd>：輕攻擊（三段連擊；Boss 失衡時於正面按下發動<strong>致命一擊</strong>）',
      '<kbd>RT</kbd> / <kbd>R2</kbd>：重攻擊（短按普通重擊；<strong>按住蓄力</strong>發動滿蓄力重擊）',
      '<kbd>LB</kbd> / <kbd>L1</kbd>：按住舉盾防禦',
      '<kbd>LT</kbd> / <kbd>L2</kbd>：盾牌格擋',
      '<kbd>X</kbd> / <kbd>□</kbd>：飲用原素瓶',
      '<kbd>R3</kbd>：鎖定 / 解除鎖定；<kbd>十字鍵左右</kbd>：雙子戰切換目標',
      '<kbd>Start</kbd> / <kbd>Options</kbd>：於主畫面或戰鬥中開啟選單與設定；<kbd>Select</kbd>：演武場切換人偶模式',
      '<strong>選單導覽</strong>：十字鍵／左搖桿選擇、<kbd>右搖桿</kbd> 捲動說明、<kbd>A</kbd>/<kbd>✕</kbd> 確認、<kbd>B</kbd>/<kbd>○</kbd> 返回、<kbd>X</kbd>/<kbd>□</kbd> 十王連戰（解鎖後）、<kbd>Y</kbd>/<kbd>△</kbd> 演武場、<kbd>LB</kbd>/<kbd>RB</kbd>（或 <kbd>Select</kbd>）切換難度／選單分頁',
    ],
    guideBossTitle: 'Boss 攻略要點',
    guideBossItems: [
      '<strong>格擋與紅光辨識</strong>：Boss 劍鋒出現<strong>金色閃光</strong>並開始揮斬的瞬間按 <kbd>F</kbd> / <kbd>LT</kbd> 完美格擋；出現<strong>紅色閃光</strong>代表不可格擋（強行格擋會觸發<strong>勉強格擋</strong>：僅部分減傷並消耗 1.55 倍精力，極易破防，建議翻滾躲避）。',
      '<strong>擒拿抓技（無視防禦／格擋）</strong>：Boss 護手或鐮刀亮起<strong>紫紅暗焰</strong>並俯身突進時，舉盾與格擋皆完全無效，必須用<strong>翻滾無敵時間</strong>躲開，閃過後會有絕佳輸出空檔！',
      '<strong>異常狀態與地火</strong>：墓穴死神的鐮刀、血月狂獸與深淵雙子（二階）攻擊會累積<strong>出血</strong>（滿值爆發大量傷害），蒼白劍姬（二階）與霜冠守望會累積<strong>凍傷</strong>（滿值爆發並暫時減緩精力恢復）；巨像與日蝕古王的重砸會留下灼熱<strong>熔岩殘火</strong>，請及時撤離。',
      '<strong>架勢與致命一擊</strong>：持續以重攻擊、蓄力重擊或格擋累積 Boss 失衡值，打滿後 Boss 會跪地失衡並亮起<strong>金色處決準心</strong>，衝到正面（巨型 Boss 為頭部）按輕攻處決！',
      '<strong>舉盾與格擋強敵（艾爾德）</strong>：敵方舉盾時連砍輕攻會觸發盾衝反擊，建議用<strong>重攻擊破盾</strong>或繞背；敵方進入金色<strong>格擋架勢</strong>時請勿正面輕攻，改用<strong>滿蓄力重擊（無法被格擋）</strong>破架、繞背或等待架勢結束。',
      '<strong>韌性與多階段復活</strong>：輕量 Boss（薇拉、莫爾凱、諾克斯）平時可被打斷硬直，重裝／巨型 Boss 則需靠格擋或重擊破防；部分強敵一條血歸零後將觸發復活回滿血，終盤強敵更擁有<strong>第三階段</strong>終極覺醒！',
    ],
  },

  en: {
    pageTitle: 'Ember Knight — Low Poly Souls-like Boss Rush',
    eyebrow: 'LOW POLY SOULS-LIKE • TEN LORDS PANTHEON',
    gameTitle: 'EMBER KNIGHT',
    gameSubtitle: 'PANTHEON OF THE TEN LORDS',
    pantheonTitle: 'PANTHEON OF THE TEN LORDS (UNLOCK IN ORDER)',
    progressCount: (n, total) => `SLAIN ${n} / ${total}`,
    diffEasy: 'EASY',
    diffNormal: 'STANDARD',
    diffHard: 'HARD',
    diffNightmare: 'NIGHTMARE',
    diffTooltip: 'Switch difficulty: Easy / Standard / Hard / Nightmare (independent save per difficulty)',
    diffTooltipLocked: 'Switch difficulty: Easy / Standard / Hard (independent saves; clear all 10 Lords on Standard or Hard to unlock Nightmare)',
    titleMenuBtn: 'Settings / Guide',
    resetProgress: 'Reset Save',
    resetConfirm: 'Confirm?',
    statusChallenge: 'READY',
    statusDefeated: 'SLAIN',
    statusDefeatedTime: (t) => `SLAIN ${t}`,
    badgeNoHit: 'No-Hit Victory',
    badgeNoFlask: 'No-Flask Victory',
    badgeHardClear: 'Hard Mode Clear',
    badgeNightmareClear: 'Nightmare Mode Clear',
    nightmareUnlockedBadge: 'New Difficulty Unlocked: Nightmare',
    startBtnBoss: (shortName) => `TRAVERSE FOG — ${shortName}`,
    bossRushBtn: 'BOSS RUSH',
    bossRushBtnBest: (crown, time, crest) => {
      const c = typeof crest === 'string' ? crest : crest ? '❖' : '';
      return `BOSS RUSH${c ? ` ${c}` : ''}${crown ? ' ✦' : ''} (${time})`;
    },
    bossRushTooltip: 'Defeat all 10 Lords in a row (+2 Estus restored between fights)',
    sparringTooltip: 'Cycle Training Dummy sparring mode',
    trainingBtn: 'TRAINING GROUNDS',
    titleHint: 'WASD Move • Space Roll • LMB Light • E Charged Heavy • RMB Guard • F Parry • R Flask (Gamepad Supported)',
    touchNotice: 'Touch device detected: Keyboard & Mouse or a Bluetooth Gamepad is required to play.',
    twinNox: 'Nox',
    twinLuna: 'Luna',
    aria: {
      canvas: 'Ember Knight 3D Combat Viewport',
      playerHud: 'Player Status',
      bossHud: 'Boss Status',
      trainingHud: 'Training Grounds Telemetry',
      keybinds: 'Keybind Hints',
      roster: 'Boss Roster List',
      dialogTabs: 'Menu Tabs',
    },
    flaskName: 'ESTUS',
    bleedLabel: 'BLEED',
    frostLabel: 'FROST',
    frostChilledLabel: 'CHILLED',
    lockonDummy: 'Locked On (Tab)',
    lockonFree: 'Free Cam (Tab)',
    guardPill: 'GUARDING',
    enterBossBtn: 'Traverse Fog (B)',
    menuBtn: 'Menu / Settings (Esc)',
    bossRushPill: (cur, total) => `BOSS RUSH ${cur} / ${total}`,
    introSkipHint: 'Press any key to skip',
    sparringModes: {
      parry: 'Dummy: Parry Drill (T)',
      mix: 'Dummy: Gold / Red Mix (T)',
      grab: 'Dummy: Grab Dodge (T)',
      off: 'Dummy: Passive (T)',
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
    linkGamesHub: 'Games Archive',
    dialogBackTitle: 'Return to Pantheon',
    dialogRestart: 'Restart',
    dialogResume: 'Resume',
    dialogClose: 'Close',
    settings: {
      difficulty: 'Active Difficulty',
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
      '<strong>Keyboard-Only / Training</strong>: Title <kbd>↑</kbd><kbd>↓</kbd> browse & <kbd>Enter</kbd> start; Training Grounds <kbd>T</kbd> cycle dummy mode, <kbd>B</kbd> enter Boss fight',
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
    diffHard: '難易度：困難',
    diffNightmare: '難易度：悪夢',
    diffTooltip: '難易度切替：簡単 ／ 標準 ／ 困難 ／ 悪夢（難易度ごとにセーブ独立）',
    diffTooltipLocked: '難易度切替：簡単 ／ 標準 ／ 困難（難易度ごとにセーブ独立・標準または困難の十王制覇で悪夢解放）',
    titleMenuBtn: '設定 / ガイド',
    resetProgress: '進行リセット',
    resetConfirm: '本当に実行？',
    statusChallenge: '挑戦可能',
    statusDefeated: '討伐済',
    statusDefeatedTime: (t) => `討伐済 ${t}`,
    badgeNoHit: 'ノーダメージ討伐',
    badgeNoFlask: '回復なし討伐',
    badgeHardClear: '困難モード討伐',
    badgeNightmareClear: '悪夢モード討伐',
    nightmareUnlockedBadge: '新難易度解放：悪夢',
    startBtnBoss: (shortName) => `霧をくぐる — ${shortName}`,
    bossRushBtn: '十王連戦',
    bossRushBtnBest: (crown, time, crest) => {
      const c = typeof crest === 'string' ? crest : crest ? '❖' : '';
      return `十王連戦${c ? ` ${c}` : ''}${crown ? ' ✦' : ''} (${time})`;
    },
    bossRushTooltip: '十王を連続討伐（各戦ごとにエスト瓶を2本回復）',
    sparringTooltip: '演武人形の練習モードを切り替え',
    trainingBtn: '演武場 — 動作練習',
    titleHint: 'WASD 移動・Space 回避・左クリック 弱攻撃・E タメ強攻撃・右クリック ガード・F パリィ・R 回復（コントローラー対応）',
    touchNotice: 'タッチ端末を検出：プレイにはキーボード＆マウスまたは Bluetooth コントローラーが必要です。',
    twinNox: 'ノクス',
    twinLuna: 'ルナ',
    aria: {
      canvas: '余燼の騎士 3D 戦闘画面',
      playerHud: 'プレイヤー状態',
      bossHud: 'ボス状態',
      trainingHud: '演武場ステータス',
      keybinds: '操作ヒント',
      roster: 'ボス選択リスト',
      dialogTabs: 'メニュータブ',
    },
    flaskName: 'エスト瓶',
    bleedLabel: '出血',
    frostLabel: '凍傷',
    frostChilledLabel: '凍傷中',
    lockonDummy: 'ロックオン中 (Tab)',
    lockonFree: '自由視点 (Tab)',
    guardPill: '盾ガード中',
    enterBossBtn: '霧をくぐる (B)',
    menuBtn: 'メニュー / 設定 (Esc)',
    bossRushPill: (cur, total) => `十王連戦 ${cur} / ${total}`,
    introSkipHint: 'いずれかのキーでスキップ',
    sparringModes: {
      parry: '人形：パリィ練習 (T)',
      mix: '人形：金赤ミックス (T)',
      grab: '人形：掴み回避練習 (T)',
      off: '人形：停止 (T)',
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
    linkGamesHub: 'ゲーム倉庫へ戻る',
    dialogBackTitle: '十王の殿堂へ戻る',
    dialogRestart: 'やり直す',
    dialogResume: 'ゲームに戻る',
    dialogClose: '閉じる',
    settings: {
      difficulty: '現在の難易度',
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
      '<strong>キーボード単体／演武場</strong>：タイトル <kbd>↑</kbd><kbd>↓</kbd> 選択・<kbd>Enter</kbd> 開戦；演武場 <kbd>T</kbd> 人形モード切替、<kbd>B</kbd> 霧をくぐる',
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
  setText('touch-device-notice', t('touchNotice'));
  setText('lang-toggle-btn', `◈ ${LANG_LABELS[currentLang]}`);
  setText('title-menu-btn', t('titleMenuBtn'));

  const setAttr = (selector, attr, val) => {
    const el = document.querySelector(selector);
    if (el && typeof val === 'string') el.setAttribute(attr, val);
  };
  setAttr('#boss-rush-btn', 'title', t('bossRushTooltip'));
  setAttr('#sparring-toggle-btn', 'title', t('sparringTooltip'));
  const aria = t('aria');
  if (aria) {
    setAttr('#game-canvas', 'aria-label', aria.canvas);
    setAttr('.player-hud', 'aria-label', aria.playerHud);
    setAttr('#boss-hud', 'aria-label', aria.bossHud);
    setAttr('#training-hud', 'aria-label', aria.trainingHud);
    setAttr('#keybind-strip', 'aria-label', aria.keybinds);
    setAttr('#boss-roster-list', 'aria-label', aria.roster);
    setAttr('.dialog-tabs', 'aria-label', aria.dialogTabs);
  }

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
  setText('link-games-hub', t('linkGamesHub'));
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
        const dateEl = document.createElement('time');
        dateEl.className = 'changelog-date';
        dateEl.dateTime = entry.date;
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
  setText('label-setting-diff', s.difficulty);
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
