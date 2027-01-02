/**
 * Cityseam (城市縫合 / 街縫い) — ZH-Hant / EN / JA Localization Dictionary (v3.0 Urban Diorama Edition)
 * Features de-spoilered urban district tips, 3-tier smart hints, Traffic Signal & Metro mechanics,
 * Daily District mode, 2× Victory Replay & Live 3D Architect Studio (zero BFS jargon!).
 */

export const LANG_ORDER = ['zh-Hant', 'en', 'ja'];

export const STRINGS = {
  'zh-Hant': {
    pageTitle: '城市縫合 Cityseam — 3D 微縮城市摺疊解謎',
    langBtn: '◈ 正體中文',
    eyebrow: '3D MINIATURE CITY PUZZLE • 36 LEVELS + DAILY + 3D STUDIO',
    gameTitle: '城市縫合',
    gameSubtitle: 'CITYSEAM — FOLD THE BLOCKS, FREEZE THE CITY',
    continueBtn: '繼續規劃',
    startBtn: '開始縫合',
    dailyBtn: '☀ 每日街區',
    studioBtn: '規劃出題',
    menuBtn: '說明 / 設定',
    backHub: '返回遊戲倉庫',
    progressFmt: (done, total, stars) => `已過關 ${done}/${total}・★ 完美 ${stars}/${total}（依序解鎖）`,
    lockedLabel: '通過上一關解鎖',
    spoolsFmt: (free, total) => `縫線 ${free}/${total}`,
    actionsFmt: (cur, par) => (par ? `操作 ${cur}/${par}` : `操作 ${cur}`),
    stepsFmt: (cur, parSteps, stitches, parStitches) =>
      parStitches ? `摺 ${stitches}/${parStitches} · 步 ${cur}/${parSteps}` : `步數 ${cur} (目標 ${parSteps})`,
    btnUndo: '復原',
    btnRedo: '重做',
    btnSnip: '剪線',
    btnPeek: '掀摺',
    btnHint: '提示',
    btnStep: '推進一步',
    btnReset: '重設',
    btnLevels: '城區',
    btnPrevLevel: '上一關',
    btnNextLevelShort: '下一關',
    btnMenu: '選單',
    btnBackStudio: '編輯',
    btnDialogLevels: '返回城區選擇',
    btnDialogRestart: '重設本關',
    ariaCanvas: '城市縫合 3D 微縮城市舞台',
    ariaPleats: '已縫合的街區摺痕',
    ariaDock: '操作列',
    ariaChapters: '城區章節選擇',
    ariaLevels: '關卡選擇',
    ariaDialogTabs: '選單分頁',
    titleHint: '點選或拖曳兩枚定位針（1～2 格）縫合街區・點縫線或右鍵拆開・支援鍵鼠／手把／手機雙指縮放',
    titleHintPad: '[十字/左搖桿] 選關 · [LB/RB] 換城區 · [A] 開始 · [Y] 語言 · [Start] 規則與設定',
    hintBarKbm: '[WASD/方向鍵] 移針 · [Enter] 下針 · [Space] 推進 · [X/1·2/右鍵] 剪線 · [Z/Shift+Z] 復原/重做 · [H] 提示 · [[/]] 換關',
    hintBarPad: '[十字/搖桿] 移針 · [A] 下針 · [X/RT] 推進 · [B] 剪線 · [LT] 換剪目標 · [Y] 復原 · [LB/RB] 上/下一關 · [L3] 掀摺 · [R3] 提示 · [Start] 選單',
    hintBarStudioKbm: '[WASD/方向鍵] 移格 · [Enter/Space] 繪製 · [右鍵] 清除 · [Q/E] 換畫筆 · [F] 預設摺 · [Alt+方向] 平移 · [Ctrl+Z/Y] 復原/重做 · [Esc] 返回',
    hintBarStudioPad: '[十字/搖桿] 移格 · [A] 繪製 · [LB/RB] 換畫筆 · [L3] 預設摺 · [X] 試玩 · [Y] 分享 · [B/Start] 返回',
    hintPinStart: '已定位：再點亮起綠光的同軸定位針（1～2 格）完成街區縫合',
    hintThinking: '⋯ 推算提示中…',
    hintDeadEnd: '目前街區佈局已無解，試試復原一步 (Z) 或重設本關！',
    hintTooComplex: '目前佈局變化過多，暫無法自動推算，請嘗試縫合或復原一步。',
    hintTier1Step: '思路提示：目前街區摺合已到位，試著按「推進一步」！',
    hintTier1Snip: '思路提示：試著剪開一條已縫好的縫線展開街區！',
    hintTier1StitchX: '思路提示：試著在「直向（上下）」定位針之間摺合街區！',
    hintTier1StitchY: '思路提示：試著在「橫向（左右）」定位針之間摺合街區！',
    hintTier2Stitch: '已標出建議下針的青色定位針，點選兩針即可縫合！',
    hintTier2Snip: '已標出建議剪開的青色縫線！',
    hintTier2Step: '下一步直接按「推進一步」！',
    errNoSpools: '縫線用完了！先點選現有縫線剪開再重新摺合',
    errTooWide: '單條縫線最多只能摺合 1～2 排街區喔',
    errOverlap: '無法與現有縫合摺重疊',
    errPile: '該處有深層地基鋼樁或高架鋼樑固定，無法沿此方向摺合！',
    errEmpty: '不能把整座微縮城市全部摺空',
    winTitle: '街區貫通！',
    winMasterTitle: '首席都市建築師全破！',
    winDailyTitle: (day) => `每日街區 #${day} 過關！`,
    dailyStreakFmt: (n) => `🔥 已連續過關 ${n} 天每日街區！`,
    winChapterUnlockFmt: (chName) => `已解鎖新城區：${chName}！`,
    winSubGold: '★ 完美最少操作數達標！',
    winSubStitchPar: '✦ 完美精簡摺數達標！',
    winSubNormal: '順利抵達鐘樓車站！',
    winStatsFmt: (actions, parActions, stitches, snips, steps) =>
      parActions
        ? `總操作 ${actions} 次（目標 ${parActions}）・縫 ${stitches}・剪 ${snips}・步 ${steps}`
        : `總操作 ${actions} 次・縫 ${stitches}・剪 ${snips}・步 ${steps}`,
    btnNextLevel: '下一關 →',
    btnWatchReplay: '▶ 欣賞重播',
    btnReturnStudio: '返回編輯',
    btnShareDaily: '分享今日戰績',
    btnShareCustom: '分享關卡',
    customShareProofCopiedFmt: (ops) => `✓ 已附帶過關驗證路徑（${ops} 操作），分享連結已複製！`,
    customShareProofUrlFmt: (ops) => `✓ 已附帶過關驗證路徑（${ops} 操作），可直接複製網址列分享！`,
    customProofVerifiedTip: '已重播連結內附的過關路徑完成驗解（保證有解！）',
    customProofInvalidToast: '⚠ 連結內的過關路徑驗證未通過，改以自由試玩模式開啟',
    dailyCopied: '✓ 已複製戰績文字與連結，可搭配下方截圖卡分享！',
    dailyImgCopied: '✓ 已複製戰績截圖到剪貼簿！',
    dailyImgCopyFail: '⚠ 此瀏覽器不支援直接複製圖片（請確認為 HTTPS，或直接長按圖片／點「下載圖片」）',
    dailySharedNative: '✓ 已分享今日戰績截圖與連結！',
    btnCopyShareImg: '複製圖片',
    btnCopyShareText: '複製文字與連結',
    btnDownloadShareImg: '下載圖片',
    dailyCardHeaderFmt: (day) => `城市縫合 每日街區 #${day}`,
    dailyCardStreakFmt: (streak) => `🔥 ${streak} 連勝`,
    dailyCardStatsFmt: (medal, actions, par, stitches, snips, steps) =>
      `${medal} 操作 ${actions}/${par}（縫 ${stitches}・剪 ${snips}・步 ${steps}）`,
    dailyShareFmt: ({ day, date, streak, medal, actions, par, stitches, snips, steps, timeline, url }) =>
      `城市縫合 每日街區 #${day} (${date})${streak >= 2 ? ` · 🔥 ${streak}連勝` : ''}\n${medal} 操作 ${actions}/${par}（縫 ${stitches}・剪 ${snips}・步 ${steps}）${timeline}\n${url}`,
    replayPlayingToast: '正在 2× 速重播你的精妙城市縫合過程…',
    btnReplay: '重玩本關',
    btnLevelSelect: '選擇城區',
    failTitle: '通行受阻',
    failReasons: {
      pit: '行人掉進斷橋施工坑了！復原一步並先把斷橋縫合。',
      water: '行人掉進運河水池裡了！復原一步調整縫線吧。',
      fire: '行人誤入街區火場了！把運河水縫過來消防滅火或繞開。',
      van: '行人撞上失控宅配車了！把宅配車或行人摺進時間夾層躲過去。',
    },
    btnUndoLast: '復原一步 (Z)',
    btnUndoLastPad: '復原一步 (Y)',
    btnUndoLastTouch: '復原一步',
    customLevelName: '規劃室自訂街區',
    customLevelTip: '玩家分享的自訂城市謎題（已自動驗證有解）',
    studioPlaytestTip: '規劃室試玩模式（點「編輯」可隨時返回修改）',
    customUnverifiedTip: '規劃室自由試玩模式（尚未完成自動驗解）',
    dailyLevelName: (day) => `每日街區 #${day}`,
    dailyLevelTip: '每日限定驗證街區・挑戰最少總操作數！',
    chapters: {
      1: 'Ch.1 晨光老街',
      2: 'Ch.2 藍岸運河',
      3: 'Ch.3 捷運工地',
      4: 'Ch.4 暮光高架',
      5: 'Ch.5 古城修復',
      6: 'Ch.6 午夜中樞',
    },
    levels: {
      '1-1': { name: '斷橋縫合', tip: '點選或拖曳施工斷橋兩側的定位針縫合街區，再按「推進一步」。', intro: true },
      '1-2': { name: '橫街捷徑', tip: '左右兩側定位針可「橫向摺合」，單次最多收起 2 排街區；踏上箭頭路標會依方向轉彎。', intro: true },
      '1-3': { name: '時間停車格', tip: '自動掃街車壓住橘色感應墊就能解鎖上鎖車站；把街區摺進夾層時，裡面的時間會完全靜止！', concept: '等掃街車壓住感應墊後，把那一排橫向摺進夾層即可永久鎖住開門狀態！', intro: true },
      '1-4': { name: '滑行大道', tip: '踏上冰藍「滑行道」會沿前進方向一口氣滑過所有相連滑行道格，並停在離開後的緊鄰第一格（出口受阻則停在末格）。', concept: '第一步先看行人滑過兩格滑行道並停在普通街道上，再縫合斷口與下方施工坑！', intro: true },
      '1-5': { name: '巷口避車', tip: '紅色「失控宅配車」會高速來回行駛，正面撞上會通行受阻！試著把它摺進時間夾層錯開拍點。', concept: '先縫合斷橋讓行人下轉，再剪線改將宅配車摺進夾層即可安全錯身！', intro: true },
      '1-6': { name: '老街交響', tip: '晨光老街終章：融合斷橋、滑行道、掃街車解鎖與失控宅配車！', concept: '先跨越上方斷橋滑向右側，抓準掃街車壓墊時機並避開下方宅配車直奔上鎖車站。' },
      '2-1': { name: '號誌定格', tip: '「紅綠燈」每推進一步都會先切換綠⇄紅再通行；摺進夾層會凍結計時，也能透過摺短街區調整拍點！', concept: '既可摺住紅綠燈暫停計時，也能直接摺合中段街區一次跳過錯拍號誌！', intro: true },
      '2-2': { name: '運河滅火', tip: '把藍色「運河水池」縫合到紅色「街區火場」相鄰處，即可立刻消防滅火！', intro: true },
      '2-3': { name: '借火清障', tip: '「木質路障」會擋住去路；把街區火場摺到木障相鄰處並推進一步可將其燒除，再用運河水澆熄！', concept: '先將上排火場摺近木障並推進燒除，剪線後再把下排運河摺上來滅火跨坑！', intro: true },
      '2-4': { name: '推箱開閘', tip: '行人可將木質「貨箱」向前推 1 格壓住感應墊，降下紅白「平交道柵欄」！', concept: '先縫合斷橋，把貨箱一路推上感應墊即可永久降下上方平交道柵欄！', intro: true },
      '2-5': { name: '地基鋼樁', tip: '四角釘有「深層地基鋼樁」的方格無法沿任何方向摺合，請改摺其餘街區來對齊雙紅綠燈拍點！', concept: '利用未釘鋼樁的中段街區調整 1 步拍差，連過兩座綠燈後再跨過斷坑。', intro: true },
      '2-6': { name: '運河匯流', tip: '藍岸運河區終章：火水清障、定時號誌、掃街車平交道與鋼樁斷橋的總驗收！', concept: '先以橫摺借火燒除鋼樁木障並滅火，再抓準綠燈與掃街車開閘拍點跨坑進站！' },
      '3-1': { name: '捷運直達', tip: '踩進發亮青色「配對捷運站 M」會瞬間搭車直達另一端出口，直接穿越高牆！', intro: true },
      '3-2': { name: '封站直行', tip: '中段捷運站會把人傳回死巷？只要把另一端的配對捷運站摺進夾層暫時封站，就能直接走過站口！', concept: '先橫摺下排配對捷運站關閉路線，走過上排站口後再剪線縫合右側斷橋！', intro: true },
      '3-3': { name: '高架鋼樑', tip: '「高架鋼樑」只鎖定單一方向，另一軸依然能自由摺合——除了繞過平交道，也藏著更短的捷徑！', concept: '觀察高架鋼樑允許摺合的軸向，思考能否用更少操作切過樓群直奔車站。', intro: true },
      '3-4': { name: '雙道捷徑', tip: '下方有紅綠燈與平交道正路，但上方大樓後方似乎藏著一條直達滑行道！', concept: '走下方正路可穩健過關，但若善用高架鋼樑直摺穿過路標與牆面，操作數能大幅縮短！' },
      '3-5': { name: '月台避車', tip: '失控宅配車就在捷運出口不遠處來回巡邏。', concept: '善用捷運直達跨過鋼樁高牆，再看準宅配車動向縫合斷口直奔車站！' },
      '3-6': { name: '工地總控', tip: '捷運工地區終章：火水清障、掃街車平交道、配對捷運、紅綠燈與高架鋼樑全面合流！', concept: '先清除木障並趁平交道開啟搭上捷運，再抓準下排紅綠燈與斷坑拍點進站！' },
      '4-1': { name: '雙線高架', tip: '解鎖第 2 條縫線（暖金＋紫絲）！可同時維持兩道縫合跨越三格寬谷。', intro: true },
      '4-2': { name: '雙軸交會', tip: '兩條縫線並行，橫向時間定格與直向架橋同時發揮！', concept: '等掃街車壓住感應墊時以橫摺凍結，再用第 2 條紫線直摺跨過雙格斷橋！' },
      '4-3': { name: '雙市民協作', tip: '黃雨衣與藍大衣兩位市民必須在「同一回合」一起抵達各自的鐘樓車站！', concept: '讓上排市民跨過三格寬坑把貨箱推上感應墊開閘，同時算好滑行道步數讓兩人同拍進站！', intro: true },
      '4-4': { name: '暮光捷徑', tip: '跨越三格斷坑與紅綠燈後就是捷運口——搭車繞行或封站直行，哪條路更精簡？', concept: '搭捷運繞行下排可穩妥過關，但若能及時橫摺封閉下排配對捷運站，就能沿滑行道直衝終點！' },
      '4-5': { name: '雙墊調度', tip: '上下兩台掃街車各有獨立車道與節拍，善用鍵盤 1/2 或手把 LT 切換剪線目標！', concept: '用雙縫線跨越寬坑與縱向斷口，並抓準兩台掃街車同時壓墊或凍結的時機解鎖終點！' },
      '4-6': { name: '暮光樞紐', tip: '暮光高架區終章：雙縫線、火水清障、紅綠燈、平交道與三格寬坑的緊密聯動！', concept: '善用雙線同步調度火水清障與號誌拍點，穿越平交道後一次併摺跨過三格寬坑！' },
      '5-1': { name: '拆封古渠', tip: '古城圖紙一開始就留有舊縫線！先剪開舊摺看看裡面封存了什麼。', intro: true },
      '5-2': { name: '解封捷運線', tip: '一條古老的捷運出口正被封在既有舊摺之中。', concept: '先剪開下排舊摺讓配對捷運站重見天日，再搭捷運跨過鋼樁高牆直奔車站！' },
      '5-3': { name: '借線過關', tip: '前人早已把掃街車封存在感應墊上。', concept: '先趁平交道敞開穿過，再拆開舊摺回收縫線跨過右側斷橋！' },
      '5-4': { name: '古城貨箱', tip: '工程貨箱沉睡在預設舊摺裡。', concept: '先剪開舊摺喚醒貨箱，再以雙線橋接三格寬坑把貨箱推上感應墊！' },
      '5-5': { name: '雙市民重逢', tip: '藍大衣市民正靜靜封存在下排舊摺之中。', concept: '抓準時機剪開舊摺喚醒另一位市民，同時由上排推箱開閘，讓兩人同拍抵達雙車站！' },
      '5-6': { name: '古都總師', tip: '古城修復區終章：保留或釋放舊摺的抉擇，串聯火水、號誌、平交道、捷運與三格寬坑！', concept: '先借舊摺開閘清除木障並搭上捷運，再果斷剪開舊摺回收第 2 條線跨過出口三格寬坑！' },
      '6-1': { name: '雙線轉運', tip: '歡迎來到高難度大師城區「午夜中樞」！雙市民、貨箱、配對捷運、號誌與滑行道的精密協作。', concept: '協調貨箱壓墊開閘與配對捷運轉乘，並以雙線交替架橋讓兩位市民同拍抵達雙車站！', intro: true },
      '6-2': { name: '午夜封站', tip: '開局站口緊鄰配對捷運，後方更有木障、定時號誌與三格深谷連環把關。', concept: '先封閉下排配對站直接穿過捷運口，再接續完成火水清障、號誌對拍與雙線跨谷！' },
      '6-3': { name: '三線天塹', tip: '主線首度解鎖第 3 條縫線（暖金＋紫絲＋玫絲）！唯有三線齊發才能跨越五格深谷！', concept: '先以三條縫線同時架過五格斷橋，過橋後再依序拆線回收，調整紅綠燈並凍結掃街車開鎖！', intro: true },
      '6-4': { name: '午夜雙軌', tip: '兩道平行平交道、紅綠燈、失控宅配車與三格寬坑同時夾擊雙市民！', concept: '善用雙線交替控管宅配車拍點與雙排斷口，抓準掃街車開閘瞬間讓雙市民同步進站！' },
      '6-5': { name: '雙封古蹟', tip: '上下兩道舊摺同時封存著火場與運河，先拆封再與貨箱平交道展開長線連鎖！', concept: '解封上下舊摺後先借火燒木障、再借橫摺滅火，同時推箱壓墊開閘並雙線跨越三格寬坑！' },
      '6-6': { name: '首席建築師', tip: '全 36 關最終大試煉：三縫線、舊摺釋放與回拍、火水木障、五格天塹與雙市民同拍進站！', concept: '關鍵在於精準時機剪開舊摺釋放第 3 條線跨越五格深谷，同時算準掃街車巡邏回踩感應墊的瞬間！' },
    },
    dialogTitle: '城市縫合 — 規則與設定',
    tabRules: '玩法與操作',
    tabSettings: '遊戲設定',
    tabChangelog: '版本紀錄',
    changelogIntroHtml: `
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.1.0</span>
        <strong class="changelog-ver-title">第六城區「午夜中樞」與全主線關卡體驗升級</strong>
        <time class="changelog-ver-date" datetime="2027-01-02">2027-01-02</time>
      </div>
      <ul>
        <li><strong>全新第六城區「午夜中樞（6-1～6-6）」</strong>：新增 6 道高難度大師關卡，包含主線首度登場的三縫線五格深谷、雙舊摺連鎖與 10×7 終極試煉。</li>
        <li><strong>第六城區專屬 3D 主題與原創配樂</strong>：加入午夜藍圖靛青色系、十字藍圖格線、夜間窗光、黃銅星盤桌飾，以及全新 16 小節 F# 小調夜曲脈動原創配樂，並同步開放於每日街區與 3D 規劃室。</li>
        <li><strong>前中段元素逐一登場與導引重整</strong>：重排 Ch.1～Ch.3 關卡節奏，讓掃街車、滑行道、失控宅配車、紅綠燈、木質路障、貨箱、平交道、地基鋼樁、配對捷運與高架鋼樑依序單獨亮相並附上方教學說明。</li>
        <li><strong>滑行道說明與教學關（1-4）重製</strong>：修正三語規則與檢視提示，清楚說明踏上滑行道會一口氣滑過相連滑行道格並停在出口後的緊鄰第一格，並重新設計 1-4 盤面於開局直接呈現此行為。</li>
        <li><strong>新增多組最佳捷徑關卡</strong>：除 3-3 外，於 2-1、3-4、4-4 與 6-6 加入「直覺正路可過、但藏有更短最佳捷徑」的多解法設計。</li>
        <li><strong>各城區終章與雙市民關卡升級</strong>：全面強化 1-6～5-6 各區壓軸關卡深度，並重做 4-3、5-5 為需要推箱開閘與精準對拍的雙市民協作謎題。</li>
        <li><strong>重設 4-5「雙墊調度」消除開門悖論</strong>：以建築隔開下方掃街車車道與上鎖車站，避免觸發反直覺的開關門因果衝突。</li>
        <li><strong>六城區選單對稱排版</strong>：調整城區頁籤為桌機／平板 2×3 與窄螢幕 3×2 對稱格線，確保中英日三語不截斷、無橫向捲軸。</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.3</span>
        <strong class="changelog-ver-title">五大城區原創配樂全面重製</strong>
        <time class="changelog-ver-date" datetime="2026-12-29">2026-12-29</time>
      </div>
      <ul>
        <li><strong>五大城區全新 16 小節原創編曲</strong>：每區皆改寫為包含主題、變奏、副歌與留白間奏的完整樂段，呈現晨光毛氈鋼琴＋木吉他、運河 3/4 圓舞曲、捷運搖擺爵士、暮光 Lo-Fi 電鋼琴與古城室內弦樂。</li>
        <li><strong>物理建模撥弦與立體聲場升級</strong>：導入 Karplus-Strong 物理建模吉他與豎琴音色、立體聲樂器擺位與溫暖木質空間殘響，提升整體原聲質感。</li>
        <li><strong>無縫切區淡入淡出與即時音量反應</strong>：切換城區或開關背景音樂時會自動平滑淡入淡出，拖曳音樂音量滑桿亦會即時套用於弦樂與延音尾韻。</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.2</span>
        <strong class="changelog-ver-title">紅綠燈判定直覺化與求解器大幅加速</strong>
        <time class="changelog-ver-date" datetime="2026-12-29">2026-12-29</time>
      </div>
      <ul>
        <li><strong>紅綠燈判定時序調整</strong>：改為與平交道一致看「推進這一步切換後的燈號」——紅燈按下推進即轉綠通行、綠燈按下推進則轉紅攔停，同步更新主線紅綠燈關卡初始燈號與說明。</li>
        <li><strong>自訂關卡求解器與引擎加速</strong>：強化精確最佳解估算（完整支援配對捷運、滑行道、鋼樁／鋼樑鎖定、雙市民分站與縫線上限）並最佳化步進與參考解精簡效能，大幅縮短複雜關卡驗解時間。</li>
        <li><strong>分享連結驗解提示改善</strong>：開啟附帶驗證路徑的自訂連結時，會先於背景靜默嘗試計算精確最佳解，確認無法算得最佳解後才顯示內附路徑驗解橫幅，且重開關卡不重複排隊計算。</li>
        <li><strong>方格提示整合呈現</strong>：帶有地基鋼樁或高架鋼樑的特殊方格（如紅綠燈、車站）現在會同時顯示機關功能與鎖定說明，不再互相遮蓋。</li>
        <li><strong>跨分頁語言偏好同步</strong>：與遊戲倉庫共用語系偏好，切換語言時可於瀏覽器各分頁間即時同步。</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.1</span>
        <strong class="changelog-ver-title">提示閱讀與結算介面改善</strong>
        <time class="changelog-ver-date" datetime="2026-12-28">2026-12-28</time>
      </div>
      <ul>
        <li><strong>結算畫面關卡標示</strong>：過關與失敗結算卡片上方新增關卡編號與名稱徽章（涵蓋主線關卡、每日街區天數與日期、自訂街區名稱），方便辨識與截圖留念。</li>
        <li><strong>提示停留時間與點選收起</strong>：延長智慧提示顯示時間至 10～12 秒（一般提示延長至 4 秒），並支援點選提示橫幅立即收起。</li>
        <li><strong>手機多行提示排版調整</strong>：調整行動裝置上長提示文字的換行與間距，避免小螢幕截斷或擁擠。</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.0</span>
        <strong class="changelog-ver-title">《城市縫合 — Cityseam》首發正式版</strong>
        <time class="changelog-ver-date" datetime="2026-12-28">2026-12-28</time>
      </div>
      <p class="changelog-summary">
        一款無需反應速度的 3D 微縮城市摺疊解謎遊戲。在建築師的紙木城市模型桌上，透過縫合街區、定格夾層內的時間，讓馬路重新接軌，平安引導市民抵達鐘樓車站。
      </p>
      <ul>
        <li><strong>5 大主題城區・30 道原創關卡</strong>：從老城斷橋、運河火場、配對捷運與紅綠燈，到雙線交錯縫合、雙市民重逢與舊摺古都修復。</li>
        <li><strong>每日街區挑戰</strong>：每日依日期產生全新隨機謎題，支援連勝紀錄與無雷戰績截圖分享。</li>
        <li><strong>3D 城市規劃室</strong>：所見即所得自由打造最高 10×8、1～3 條縫線的自訂關卡，支援背景求解驗證、本機草稿匣與網址一鍵分享。</li>
        <li><strong>跨平台完整操作</strong>：支援鍵鼠、手把與手機觸控，並會依使用裝置自動切換操作說明。</li>
        <li><strong>原創配樂與音效</strong>：收錄 5 大城區原創風格配樂、動態定格音效與最佳解專屬慶祝鈴聲。</li>
      </ul>
    `,
    changelogLinksTitle: '專案與問題回報',
    changelogFeedbackLead: '本遊戲開源於 GitHub。若遇到任何 Bug、關卡問題或有建議，歡迎到 GitHub 開 Issue，或私訊 Plurk、Instagram、Threads 回報（帳號皆為 @c910335）：',
    linkGithubRepo: 'GitHub 專案',
    linkGithubIssues: 'GitHub 開 Issue',
    linkComplexityProof: '計算複雜度證明',
    rulesHtml: `
      <h3>核心法則</h3>
      <ul>
        <li><strong>街區縫合</strong>：選取同軸 2 枚定位針（1～2 格）摺合，夾層內<strong>時間定格</strong>、兩側馬路直接接軌；多條縫線以<strong>暖金／紫絲／玫絲</strong>區分。</li>
        <li><strong>感應墊與平交道</strong>：所有橘色感應墊被壓住時，平交道柵欄會降下或解鎖鐘樓車站；把壓墊的角色或貨箱摺進夾層即可永久維持開啟。</li>
        <li><strong>紅綠燈路口</strong>：每推進一步會<strong>先切換綠燈 ⇄ 紅燈再通行</strong>（轉綠可過、轉紅禁行）；把紅綠燈摺進夾層即可<strong>凍結計時</strong>，調出一路綠燈。</li>
        <li><strong>配對捷運站 M</strong>：踩進捷運站會直達另一端出口；若把<strong>配對站摺進夾層</strong>暫時封站，就能直接走過站口而不傳送。</li>
        <li><strong>運河・火場・木障</strong>：火場相鄰木質路障時推進可將其燒除；把運河水池縫到火場旁即可立刻消防滅火。</li>
        <li><strong>地基鋼樁</strong>：四角銅樁會鎖死該格的直向與橫向，無法沿任何方向摺合。</li>
        <li><strong>高架鋼樑</strong>：長條鋼樑只鎖定單一方向，另一軸仍可自由摺合。</li>
        <li><strong>滑行道</strong>：踏上冰藍光面滑行道時，會沿前進方向一口氣滑過所有相連滑行道格，並停在離開後的緊鄰第一格（若出口被大樓、路障等障礙物擋住，則停在最後一格滑行道上）。</li>
        <li><strong>貨箱</strong>：行人可將木質貨箱向前推 1 格，用來壓住感應墊或擋下失控宅配車。</li>
        <li><strong>雙市民同行</strong>：同時有 2 位市民時，必須在<strong>同一回合</strong>一起抵達鐘樓車站才能過關。</li>
      </ul>
      <h3>操作方式</h3>
      <ul>
        <li><strong>滑鼠／手機</strong>：拖曳或點選兩枚定位針（或直接滑過模型）縫合；雙指縮放與平移（桌機可用滾輪＋中鍵/Shift 拖曳）；長按「推進一步」安全連走。</li>
        <li><strong>鍵盤</strong>：<kbd>WASD/方向鍵</kbd> 移針・<kbd>Tab</kbd> 換軸・<kbd>Enter</kbd> 下針・<kbd>Space</kbd> 推進・<kbd>X</kbd>/<kbd>1</kbd><kbd>2</kbd> 剪線・<kbd>Z</kbd>/<kbd>Shift+Z</kbd> 復原/重做・<kbd>H</kbd> 提示・<kbd>P</kbd> 掀摺・<kbd>[</kbd><kbd>]</kbd> 換關・<kbd>R</kbd> 重設。</li>
        <li><strong>手把</strong>：<kbd>十字/左搖桿</kbd> 移動・<kbd>A</kbd> 確認/下針・<kbd>B</kbd> 剪線/返回・<kbd>LT</kbd> 換剪目標・<kbd>X/RT</kbd> 推進・<kbd>Y</kbd> 復原・<kbd>LB/RB</kbd> 上/下一關・<kbd>L3</kbd> 掀摺・<kbd>R3</kbd> 提示・<kbd>Start</kbd> 選單。</li>
      </ul>
    `,
    settingLang: '顯示語言',
    settingBgm: '城區背景音樂 (BGM)',
    settingBgmVol: '音樂音量',
    settingSfx: '模型與機關音效 (SFX / 震動)',
    settingSfxVol: '音效音量',
    settingReduced: '減緩動態、粒子與震動',
    btnResetProgress: '清除過關紀錄',
    resetConfirm: '確定要清除所有關卡進度嗎？',
    btnClose: '繼續遊玩',
    studioTitle: '✂ 城市規劃室',
    studioNamePh: '關卡名稱…',
    studioFreePlayToast: '自由試玩模式：可自由測試這個佈局（點「編輯」可隨時返回微調）',
    studioLead: '點選或拖曳 3D 街區繪製（右鍵可快速清除・重複點紅綠燈/箭頭/鋼樑/角色可切換狀態與方向・點「預設摺」預先縫入舊摺）',
    studioFoldLead: '【預設摺模式】點選或拖曳兩枚定位針加入初始摺，點選縫線即可剪除！',
    studioSize: '尺寸',
    studioSpools: '縫線',
    studioTheme: '城區',
    studioTemplatePh: '官方範本…',
    studioDraftsGroup: '我的草稿',
    studioRemixGroup: '改編官方關卡',
    studioFold: '預設摺',
    studioSave: '＋ 存草稿',
    studioDraftsBtn: '草稿匣',
    studioManageDraftsOpt: '🗑 管理 / 刪除草稿…',
    studioDraftsTitle: '已儲存的草稿',
    studioDraftsEmpty: '目前沒有已儲存的草稿。點選「存草稿」即可保留目前的街區設計！',
    studioDraftLoad: '載入',
    studioDraftDelete: '刪除',
    studioDraftDeleted: '✓ 已刪除草稿',
    studioDraftsClearAll: '清空全部草稿',
    studioDraftsClearConfirm: '確定要刪除所有已儲存的草稿嗎？',
    studioDraftsCleared: '✓ 已清空所有草稿',
    studioDraftsClose: '關閉',
    studioSol: '示範解法',
    studioSolStop: '■ 停止',
    studioClear: '清空',
    studioPlay: '試玩',
    studioShare: '分享',
    studioClose: '返回',
    studioSavedDraft: '✓ 已儲存至本機草稿匣！',
    studioVerifying: '⋯ 驗解中…',
    studioBadgeNoHero: '✕ 缺行人',
    studioBadgeNoGoal: '✕ 缺車站',
    studioBadgeUnsolvable: '✕ 無解',
    studioBadgeComplex: '⋯ 佈局複雜',
    studioBadgeCheese: '⚠ 可 0 摺過關',
    studioBadgeOkFmt: (act) => `✓ ${act} 操作`,
    studioBadgeProvenFmt: (act) => `✓ 自證 ${act} 操作`,
    studioBadgeProvenTitle: '已由玩家親自過關驗證（分享連結會自動附帶過關路徑）',
    studioBadgeApproxFmt: (act) => `✓ ~${act} 操作`,
    studioBadgeApproxTitle: '已找到合法解（盤面極複雜，可能仍有更少操作解法）',
    studioSolutionPrefix: '參考解法：',
    studioDemoStepFmt: (cur, total, text) => `▶ 示範 (${cur}/${total})：${text}`,
    studioFmtStitch: (axis, start, end) => {
      const a = start + 1;
      const b = end;
      const span = a === b ? `第 ${a} ` : `第 ${a}～${b} `;
      return axis === 'x' ? `直摺${span}欄` : `橫摺${span}排`;
    },
    studioFmtSnip: (axis, start, end) => {
      const a = start + 1;
      const b = end;
      const span = a === b ? `${a}` : `${a}～${b}`;
      return axis === 'x' ? `剪開直摺(${span}欄)` : `剪開橫摺(${span}排)`;
    },
    studioFmtSteps: (count) => `前進 ${count} 步`,
    studioErrNoCommuter: '請先在街區上放置 1～2 位行人！',
    studioErrNoGoal: '請先在街區上放置至少 1 座鐘樓車站 (X)！',
    studioErrInvalidEntTile: '無法將角色或貨箱放在建築、路障、平交道或危險地形上！',
    studioErrUnsolvable: '驗解未通過：目前佈局似乎無解，請調整街區或增加縫線數量。',
    studioErrTooComplex: '佈局過於複雜，自動驗解逾時；請精簡街區或調整尺寸後再試。',
    studioCopiedFmt: (par) => `✓ 驗解通過（最佳 ${par} 操作），已複製分享連結！`,
    studioUrlReadyFmt: (par) => `✓ 驗解通過（最佳 ${par} 操作），可直接複製網址列分享！`,
    studioCats: {
      all: '全部',
      terrain: '地形',
      mech: '機關',
      entities: '角色與物件',
    },
    inspectTile: {
      wall: '建築大樓：阻擋前進，角色撞上會反彈轉向',
      pit: '斷橋施工坑：直接踩入會掉落，需以縫線摺合跨過',
      water: '運河水池：踩入會落水；縫合到火場相鄰處可立刻滅火',
      fire: '街區火場：踩入會受傷；推進時會燒毀相鄰木障',
      timber: '木質路障：阻擋通行，引導火場到相鄰處即可燒除',
      glide: '滑行道：一口氣滑過所有相連滑行道格，並停在離開後的緊鄰第一格（出口受阻則停在末格滑行道）',
      signal_green: '紅綠燈（目前綠燈）：下一步將切換為紅燈（禁行）；摺入夾層可凍結計時',
      signal_red: '紅綠燈（目前紅燈）：下一步將切換為綠燈（可通行）；摺入夾層可凍結計時',
      metro: '配對捷運站 M：踩入直達另一端出口；把配對站摺入夾層即可暫時封站',
      switch: '路面感應墊：壓住全部感應墊可降下平交道柵欄或解鎖鐘樓車站',
      gate: '平交道柵欄：壓住所有感應墊時會降下開啟通道',
      goal: '鐘樓車站：引導全部市民抵達即可過關',
      arrow: '轉彎路標：踏上時將移動方向轉向箭頭所指',
      pile: '深層地基鋼樁：鎖死直向與橫向，此格無法被摺入任何夾層',
      girder_x: '高架鋼樑（直鎖）：鎖定直向摺合，但仍可橫向摺合',
      girder_y: '高架鋼樑（橫鎖）：鎖定橫向摺合，但仍可直向摺合',
      commuter: '市民行人：每推進一步自動向前移動，需抵達鐘樓車站',
      crate: '木質貨箱：可被行人向前推 1 格，能壓住感應墊或阻擋車輛',
      sweeper: '自動掃街車：每步來回巡邏，不會傷害行人，可壓住感應墊',
      van: '失控宅配車：高速來回行駛，撞到行人會導致通行受阻！',
    },
    studioTools: {
      'tile:.': '街道',
      'tile:#': '建築',
      'tile:O': '斷橋',
      'tile:~': '運河',
      'tile:F': '火場',
      'tile:B': '木障',
      'tile:=': '滑行道',
      'tile:signal': '紅綠燈↻',
      'tile:M': '捷運M',
      'tile:S': '感應墊',
      'tile:G': '平交道',
      'tile:X': '車站',
      'tile:X_locked': '上鎖車站',
      'tile:arrow': '路標↻',
      pile: '地基樁',
      girder: '高架樑',
      'ent:commuter': '行人',
      'ent:crate': '貨箱',
      'ent:sweeper': '掃街車',
      'ent:van': '宅配車',
      'ent:clear': '清物件',
    },
  },

  en: {
    pageTitle: 'Cityseam — 3D Miniature City Folding Puzzle',
    langBtn: '◈ English',
    eyebrow: '3D MINIATURE CITY PUZZLE • 36 LEVELS + DAILY + 3D STUDIO',
    gameTitle: 'Cityseam',
    gameSubtitle: 'FOLD THE BLOCKS • FREEZE THE CITY',
    continueBtn: 'Continue',
    startBtn: 'Start Folding',
    dailyBtn: '☀ Daily District',
    studioBtn: 'City Studio',
    menuBtn: 'Guide / Settings',
    backHub: 'Back to Games Hub',
    progressFmt: (done, total, stars) => `Cleared ${done}/${total} · ★ Master ${stars}/${total}`,
    lockedLabel: 'Clear previous level',
    spoolsFmt: (free, total) => `Seams ${free}/${total}`,
    actionsFmt: (cur, par) => (par ? `Actions ${cur}/${par}` : `Actions ${cur}`),
    stepsFmt: (cur, parSteps, stitches, parStitches) =>
      parStitches ? `Folds ${stitches}/${parStitches} · Steps ${cur}/${parSteps}` : `Steps ${cur} (Par ${parSteps})`,
    btnUndo: 'Undo',
    btnRedo: 'Redo',
    btnSnip: 'Snip',
    btnPeek: 'Peek',
    btnHint: 'Hint',
    btnStep: 'Step',
    btnReset: 'Reset',
    btnLevels: 'Districts',
    btnPrevLevel: 'Previous Level',
    btnNextLevelShort: 'Next Level',
    btnMenu: 'Menu',
    btnBackStudio: 'Edit',
    btnDialogLevels: 'District Select',
    btnDialogRestart: 'Reset Level',
    ariaCanvas: 'Cityseam 3D miniature architectural city stage',
    ariaPleats: 'Active folded city seams',
    ariaDock: 'Action dock',
    ariaChapters: 'District selection',
    ariaLevels: 'Level selection',
    ariaDialogTabs: 'Menu tabs',
    titleHint: 'Tap or drag two brass pins (1–2 blocks) to fold • Tap or right-click seam to snip • Pinch/wheel to zoom',
    titleHintPad: '[D-Pad/Stick] Select · [LB/RB] District · [A] Play · [Y] Language · [Start] Guide & Settings',
    hintBarKbm: '[WASD/Arrows] Move · [Enter] Fold · [Space] Step · [X/1·2/R-Click] Snip · [Z/Shift+Z] Undo/Redo · [H] Hint · [[/]] Prev/Next',
    hintBarPad: '[D-Pad/Stick] Move · [A] Fold · [X/RT] Step · [B] Snip · [LT] Cycle Seam · [Y] Undo · [LB/RB] Prev/Next · [L3] Peek · [R3] Hint · [Start] Menu',
    hintBarStudioKbm: '[WASD/Arrows] Move · [Enter/Space] Paint · [R-Click] Erase · [Q/E] Brush · [F] Pre-Fold · [Alt+Arrows] Shift · [Ctrl+Z/Y] Undo/Redo · [Esc] Back',
    hintBarStudioPad: '[D-Pad/Stick] Move · [A] Paint · [LB/RB] Brush · [L3] Pre-Fold · [X] Play · [Y] Share · [B/Start] Back',
    hintPinStart: 'Pin placed: pick a glowing green parallel pin (1–2 blocks away) to fold',
    hintThinking: '⋯ Computing hint…',
    hintDeadEnd: 'This layout has no solution — try Undo (Z) or Reset!',
    hintTooComplex: 'This layout has too many branches to solve quickly — try folding or Undo (Z).',
    hintTier1Step: 'Hint: Your current folds look solid — try pressing Step!',
    hintTier1Snip: 'Hint: Try snipping one of your active city seams!',
    hintTier1StitchX: 'Hint: Try folding between two vertical (top/bottom) pins!',
    hintTier1StitchY: 'Hint: Try folding between two horizontal (left/right) pins!',
    hintTier2Stitch: 'Glowing cyan pins mark the recommended next fold!',
    hintTier2Snip: 'The glowing cyan seam is recommended to snip!',
    hintTier2Step: 'Press Step next!',
    errNoSpools: 'No seam threads left! Snip an active seam first.',
    errTooWide: 'A single seam can only fold 1–2 blocks wide.',
    errOverlap: 'Cannot overlap an existing city fold.',
    errPile: 'Anchored by Foundation Steel Piles or an Elevated Rail Girder along this axis!',
    errEmpty: 'You cannot fold away the entire city model.',
    winTitle: 'District Connected!',
    winMasterTitle: 'Master City Architect!',
    winDailyTitle: (day) => `Daily District #${day} Clear!`,
    dailyStreakFmt: (n) => `🔥 ${n}-Day Daily District Streak!`,
    winChapterUnlockFmt: (chName) => `Unlocked New District: ${chName}!`,
    winSubGold: '★ Optimal Action Count Mastered!',
    winSubStitchPar: '✦ Optimal Fold Count Mastered!',
    winSubNormal: 'Smooth commute to the Clock Tower Station!',
    winStatsFmt: (actions, parActions, stitches, snips, steps) =>
      parActions
        ? `Actions ${actions} (Par ${parActions}) · ${stitches}F · ${snips}N · ${steps}S`
        : `Actions ${actions} · ${stitches}F · ${snips}N · ${steps}S`,
    btnNextLevel: 'Next Level →',
    btnWatchReplay: '▶ Watch Replay',
    btnReturnStudio: 'Back to Studio',
    btnShareDaily: 'Share Daily Result',
    btnShareCustom: 'Share Level',
    customShareProofCopiedFmt: (ops) => `✓ Clear-proof embedded (${ops} actions) — share link copied!`,
    customShareProofUrlFmt: (ops) => `✓ Clear-proof embedded (${ops} actions) — copy the URL bar to share!`,
    customProofVerifiedTip: 'Verified solvable via embedded player clear-proof!',
    customProofInvalidToast: '⚠ Embedded clear-proof failed verification — opened in free playtest mode',
    dailyCopied: '✓ Result & link copied! Copy or save the card below to share.',
    dailyImgCopied: '✓ Share card image copied!',
    dailyImgCopyFail: '⚠ Image clipboard copy is blocked on this browser (requires HTTPS, or long-press / click Save Image).',
    dailySharedNative: '✓ Shared Daily card & link!',
    btnCopyShareImg: 'Copy Image',
    btnCopyShareText: 'Copy Text & Link',
    btnDownloadShareImg: 'Save Image',
    dailyCardHeaderFmt: (day) => `Cityseam Daily #${day}`,
    dailyCardStreakFmt: (streak) => `🔥 ${streak}d streak`,
    dailyCardStatsFmt: (medal, actions, par, stitches, snips, steps) =>
      `${medal} Actions ${actions}/${par} (${stitches}F · ${snips}N · ${steps}S)`,
    dailyShareFmt: ({ day, date, streak, medal, actions, par, stitches, snips, steps, timeline, url }) =>
      `Cityseam Daily #${day} (${date})${streak >= 2 ? ` · 🔥 ${streak}d streak` : ''}\n${medal} Actions ${actions}/${par} (${stitches}F · ${snips}N · ${steps}S)${timeline}\n${url}`,
    replayPlayingToast: 'Replaying your city folds at 2× speed…',
    btnReplay: 'Replay',
    btnLevelSelect: 'Districts',
    failTitle: 'Route Blocked',
    failReasons: {
      pit: 'The commuter fell into a broken bridge pit! Undo and fold the gap first.',
      water: 'The commuter stepped into the canal! Undo and adjust your seams.',
      fire: 'Stopped by a street fire! Fold canal water adjacent to quench it.',
      van: 'Hit by a runaway express van! Fold the van or commuter into stasis.',
    },
    btnUndoLast: 'Undo Last Step (Z)',
    btnUndoLastPad: 'Undo Last Step (Y)',
    btnUndoLastTouch: 'Undo Last Step',
    customLevelName: 'Custom City Block',
    customLevelTip: 'Player-shared urban puzzle (auto-verified solvable)',
    studioPlaytestTip: 'City Studio playtest (click Edit anytime to tweak)',
    customUnverifiedTip: 'City Studio free playtest (layout unverified)',
    dailyLevelName: (day) => `Daily District #${day}`,
    dailyLevelTip: 'Daily verified urban puzzle — beat Par Actions!',
    chapters: {
      1: 'Ch.1 Old Town',
      2: 'Ch.2 Blue Canal',
      3: 'Ch.3 Metro Works',
      4: 'Ch.4 Twilight',
      5: 'Ch.5 Heritage',
      6: 'Ch.6 Midnight',
    },
    levels: {
      '1-1': { name: 'First Bridge', tip: 'Tap or drag two brass pins framing the broken bridge to fold it shut, then press Step.', intro: true },
      '1-2': { name: 'Cross Street', tip: 'Left/right pins create horizontal folds up to 2 blocks wide; stepping on turn signs redirects your path.', intro: true },
      '1-3': { name: 'Frozen Pad', tip: 'A sweeper bot holding the orange sensor unlocks the locked station — fold its row to freeze time inside!', concept: 'Wait until the sweeper steps onto the sensor pad, then fold that row horizontally to hold it open forever!', intro: true },
      '1-4': { name: 'Glide Lane', tip: 'Stepping onto an ice-blue Glide Lane slides you across every consecutive connected Glide Lane tile and stops on the tile right after exiting (or the last Glide tile if blocked).', concept: 'Step first to watch the commuter glide across both tiles and stop on regular street before the pit, then fold the gaps!', intro: true },
      '1-5': { name: 'Express Lane', tip: 'A crimson runaway express van patrols back and forth — contact blocks your route! Fold it into stasis to slip past.', concept: 'Bridge the upper pit first, then snip and fold the express van into a seam pocket to cross safely!', intro: true },
      '1-6': { name: 'Old Town Finale', tip: 'Morning Old Town final exam: pits, Glide Lanes, sweeper lock timing, and a runaway van!', concept: 'Bridge the upper gap to glide east, then sync the sweeper lock and dodge the lower van to reach the station.' },
      '2-1': { name: 'Green Wave', tip: 'Traffic lights flip Green ⇄ Red before each step — fold a signal to freeze its timer, or fold road blocks to shift rhythm!', concept: 'You can pause the lower signal row in a fold, or fold out the mismatched pair directly for a shorter clear!', intro: true },
      '2-2': { name: 'Hydrant Seam', tip: 'Fold blue Canal Water directly beside a crimson Street Fire to extinguish it immediately!', intro: true },
      '2-3': { name: 'Clear Timber', tip: 'Wooden Timber Barricades block passage — fold Fire beside Timber and Step to burn it away, then quench with Canal Water!', concept: 'Pull upper fire to the timber and step to ignite, then snip and pull canal water up to quench before bridging the pit!', intro: true },
      '2-4': { name: 'Cargo Push', tip: 'Commuters can push a wooden Cargo Crate 1 block forward onto a sensor pad to lower the red-and-white Crossing Gate!', concept: 'Fold the broken bridge and push the crate straight onto the sensor pad to keep the upper gate open!', intro: true },
      '2-5': { name: 'Steel Piles', tip: 'Tiles anchored by corner Foundation Steel Piles cannot be folded along either axis — fold unanchored blocks to sync twin signals!', concept: 'Use the unanchored middle column to shift timing by 1 beat and ride both green lights to the station.', intro: true },
      '2-6': { name: 'Canal Finale', tip: 'Blue Canal Quarter finale: fire/water clearing, timed signal, sweeper gate, and anchored pit!', concept: 'Burn and quench the anchored timber first, then sync the green light and sweeper gate before bridging the final pit!' },
      '3-1': { name: 'Subway Hop', tip: 'Step onto a glowing cyan Paired Metro Station (M) to warp instantaneously to its partner exit!', intro: true },
      '3-2': { name: 'Station Closed', tip: 'That mid-block Metro entrance warps you into a dead end — fold its PARTNER station into a seam to close the line and walk straight past!', concept: 'Fold the lower partner Metro row to disable warping, pass the upper station, then snip and bridge the pit!', intro: true },
      '3-3': { name: 'Rail Girders', tip: 'Elevated Rail Girders lock only ONE fold axis while the perpendicular axis stays free — and a clever shortcut awaits!', concept: 'Check each girder orientation to see which axis stays unlocked, and look for a tighter route than the long detour.', intro: true },
      '3-4': { name: 'Twin-Lane Cut', tip: 'The lower signal-and-gate route works, yet an express Glide Lane hides right behind the upper building!', concept: 'Following the lower road clears cleanly, or fold right across the turn sign and wall for a blazing shortcut!' },
      '3-5': { name: 'Platform Dodge', tip: 'A runaway express van patrols outside the East Metro exit.', concept: 'Take the subway under the anchored wall, then bridge the pit cleanly past the van!' },
      '3-6': { name: 'Metro Finale', tip: 'Metro Works finale: fire/water alchemy, sweeper gate, paired Metro, traffic signal, and rail girders!', concept: 'Clear the timber, time the gate into the Metro, then sync the lower signal and final pit to arrive!' },
      '4-1': { name: 'Twin Viaduct', tip: 'Unlocked Thread #2 (Gold + Violet)! Hold two simultaneous seams to cross 3-wide chasms.', intro: true },
      '4-2': { name: 'Cross Overpass', tip: 'Combine two seams at once: horizontal time-freeze plus vertical bridging!', concept: 'Freeze the sweeper on the sensor with a horizontal seam, then bridge the 2-wide pit vertically!' },
      '4-3': { name: 'Twin Dispatch', tip: 'Both Yellow and Cobalt commuters must step into their Clock Tower Stations on the EXACT same turn!', concept: 'Guide the upper commuter to push the crate onto the sensor for the lower gate while syncing both arrivals!', intro: true },
      '4-4': { name: 'Dusk Bypass', tip: 'A 3-wide chasm and red light lead into a Metro hub — take the subway loop or close the partner line?', concept: 'Riding the Metro works cleanly, or close the lower partner station in a fold to glide straight into the goal!' },
      '4-5': { name: 'Dual Sensors', tip: 'Two sweeper bots patrol separate lanes on different beats — press 1/2 or LT to pick which seam to snip!', concept: 'Coordinate two threads across both pits and sync both sensor pads cleanly without interference!' },
      '4-6': { name: 'Twilight Finale', tip: 'Twilight Viaduct finale: dual threads, fire/water clearing, signal, gate, and a 3-wide pit!', concept: 'Use both threads to orchestrate burning, quenching, signal timing, and a simultaneous 3-wide bridge!' },
      '5-1': { name: 'Unpick Canal', tip: 'Heritage blueprints start pre-folded! Snip the legacy seam first to discover what lies inside.', intro: true },
      '5-2': { name: 'Old Metro Line', tip: 'An ancient paired Metro exit sleeps sealed inside a pre-folded row.', concept: 'Snip the lower legacy fold to reactivate the subway line, then warp past the anchored wall!' },
      '5-3': { name: 'Borrowed Seam', tip: 'A sweeper bot starts frozen on the sensor pad.', concept: 'Cross while the gate stays open, then snip the legacy seam to reclaim your thread for the bridge!' },
      '5-4': { name: 'Vaulted Crate', tip: 'A cargo crate sleeps inside a pre-folded legacy seam.', concept: 'Snip the legacy seam to free the crate, then use two threads across the 3-wide pit!' },
      '5-5': { name: 'Reunited Pair', tip: 'The Cobalt commuter waits sealed inside the lower legacy seam.', concept: 'Time the snip to wake your partner while the upper commuter pushes the crate to open the gate for a simultaneous finish!' },
      '5-6': { name: 'Heritage Finale', tip: 'Heritage District finale: know when to hold a legacy seam and when to release it!', concept: 'Keep the legacy fold holding the gate while clearing timber and boarding Metro, then snip it to bridge the 3-wide exit!' },
      '6-1': { name: 'Nexus Transfer', tip: 'Welcome to the Master District: Midnight Nexus! Twin commuters, cargo crate, Metro, signal, and Glide Lane in concert.', concept: 'Push the crate onto the sensor, ride the Metro transfer, and alternate two seams for a synchronized twin finish!', intro: true },
      '6-2': { name: 'Midnight Bypass', tip: 'A Metro entrance guards the start, followed by timber, a timed signal, and a 3-wide abyss.', concept: 'Shut the lower partner station to walk straight past, then chain fire, water, signal freeze, and a 2-seam bridge!' },
      '6-3': { name: 'Threefold Chasm', tip: 'Thread #3 (Gold + Violet + Coral) unlocked in Campaign! Only all three seams together can span a 5-wide chasm!', concept: 'Bridge all 5 pit tiles simultaneously with 3 threads, then snip and repurpose them to sync the signal and lock the sweeper!', intro: true },
      '6-4': { name: 'Midnight Express', tip: 'Twin crossing gates, a timed signal, a runaway van, and a 3-wide pit challenge both commuters at once!', concept: 'Juggle both threads to phase the van and pits while catching the sweeper opening both gates simultaneously!' },
      '6-5': { name: 'Twin Seals', tip: 'Both upper fire and lower canal begin sealed in dual legacy seams above a cargo-gate labyrinth!', concept: 'Unpick both legacy seams to chain fire-and-water clearing with crate delivery and a final 3-wide bridge!' },
      '6-6': { name: 'Grand Architect', tip: 'Level 36 Ultimate Finale: 3 threads, legacy release & re-sync, fire/water, a 5-wide chasm, and Twin Commuters!', concept: 'Release the legacy seam at the exact beat to free your 3rd thread for the 5-wide chasm as the sweeper loops right back onto the pad!' },
    },
    dialogTitle: 'Cityseam — Guide & Settings',
    tabRules: 'Rules & Controls',
    tabSettings: 'Settings',
    tabChangelog: 'Release Notes',
    changelogIntroHtml: `
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.1.0</span>
        <strong class="changelog-ver-title">Chapter 6 "Midnight Nexus" &amp; Full Campaign Overhaul</strong>
        <time class="changelog-ver-date" datetime="2027-01-02">2027-01-02</time>
      </div>
      <ul>
        <li><strong>New Chapter 6: Midnight Nexus (6-1–6-6)</strong>: Added 6 all-hard master levels featuring the campaign's first 3-thread 5-wide chasms, dual pre-folded legacy seams, and a 10×7 Grand Finale.</li>
        <li><strong>Chapter 6 Blueprint 3D Theme &amp; Original Soundtrack</strong>: Added a sapphire blueprint aesthetic, technical crosshair grid, lit night windows, a brass celestial astrolabe desk prop, and a new 16-bar F# minor nocturne soundtrack, also available in Daily District and City Studio.</li>
        <li><strong>One-Mechanic-at-a-Time Onboarding</strong>: Reordered and tuned Ch.1–Ch.3 so Sweepers, Glide Lanes, Vans, Signals, Timber, Crates, Gates, Foundation Piles, Paired Metros, and Rail Girders each debut individually with clear top-banner explanations.</li>
        <li><strong>Accurate Glide Lane Copy &amp; Tutorial (1-4)</strong>: Rewrote rules, tile inspector, and level tips across all three languages to clearly explain sliding across consecutive connected Glide tiles and stopping on the next tile after exiting (or the last Glide tile if blocked), backed by a redesigned 1-4 board.</li>
        <li><strong>More Optimal Shortcut Puzzles</strong>: Added multi-route "intuitive clear vs. tighter optimal shortcut" puzzles in 2-1, 3-4, 4-4, and 6-6 alongside 3-3.</li>
        <li><strong>Upgraded Chapter Finales &amp; Twin-Commuter Levels</strong>: Strengthened every district finale (1-6–5-6) and redesigned 4-3 and 5-5 into multi-step cooperative Twin-Commuter puzzles.</li>
        <li><strong>Paradox-Free 4-5 "Dual Sensors"</strong>: Separated the lower sweeper's lane from the locked station with a building to eliminate counterintuitive gate-opening causal conflicts.</li>
        <li><strong>Symmetric 6-District Tab Layout</strong>: Updated district tabs to a balanced 2×3 grid (3×2 on narrow mobile) for crisp, overflow-free display across all three languages.</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.3</span>
        <strong class="changelog-ver-title">All-New 5-District Original Soundtrack</strong>
        <time class="changelog-ver-date" datetime="2026-12-29">2026-12-29</time>
      </div>
      <ul>
        <li><strong>16-Bar Compositions for Every District</strong>: Rewrote all 5 district themes with full A–A'–B–Interlude phrasing and distinct genres — Morning Felt Piano &amp; Acoustic Guitar, 3/4 Canal Harp Waltz, Metro Swing Jazz, Twilight Lo-Fi Rhodes, and Heritage Chamber Strings &amp; Celesta.</li>
        <li><strong>Physical-Modeling Plucks &amp; Stereo Soundstage</strong>: Added Karplus-Strong plucked guitar and harp synthesis, stereo instrument panning, and a warmer wooden room reverb for a richer acoustic diorama sound.</li>
        <li><strong>Seamless Chapter Crossfades &amp; Live Volume Smoothing</strong>: Switching districts or toggling BGM now crossfades smoothly without cuts or clicks, with immediate volume response on sustaining pads.</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.2</span>
        <strong class="changelog-ver-title">Intuitive Signal Timing &amp; Solver Overhaul</strong>
        <time class="changelog-ver-date" datetime="2026-12-29">2026-12-29</time>
      </div>
      <ul>
        <li><strong>Post-Step Traffic Signal Timing</strong>: Traffic signals now check their state <em>after</em> toggling on each step (matching Railway Crossings): stepping toward Red turns it Green to pass, while stepping toward Green turns it Red to block. Campaign signal levels and rules copy were updated to match.</li>
        <li><strong>Major Solver &amp; Engine Speedup</strong>: Upgraded exact optimal search with tighter admissible bounds (covering Paired Metros, Walkways, Foundation Pile / Rail Girder locks, twin-commuter station matching, and spool reuse), Copy-on-Write step state sharing, and improved subpath polishing for complex custom boards.</li>
        <li><strong>Deferred Shared-Link Proof Banner</strong>: Shared custom links with embedded clear proofs now silently attempt exact optimal search first, only displaying the proof-verified banner if exact par cannot be proven, without re-queueing work when resetting mid-search.</li>
        <li><strong>Combined Tile Inspector Tooltips</strong>: Special tiles anchored with foundation piles or rail girders (such as Traffic Signals and Stations) now display both their mechanic description and lock status together.</li>
        <li><strong>Cross-Tab Language Sync</strong>: Language preferences are now shared with the Games Hub and stay synchronized across open browser tabs.</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.1</span>
        <strong class="changelog-ver-title">Hint Readability &amp; Result Card Polish</strong>
        <time class="changelog-ver-date" datetime="2026-12-28">2026-12-28</time>
      </div>
      <ul>
        <li><strong>Level Badge on Result Cards</strong>: Added a level ID &amp; name badge to victory and defeat cards across Campaign levels, Daily Districts (day number, district theme &amp; date), and Custom levels.</li>
        <li><strong>Longer Hint Display &amp; Tap-to-Dismiss</strong>: Extended smart hint toast durations to 10–12 seconds (4 seconds for standard notices) and added tap/click-to-dismiss on the hint banner.</li>
        <li><strong>Mobile Multi-Line Hint Layout</strong>: Improved line wrapping and spacing for longer hints on narrow mobile viewports.</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.0</span>
        <strong class="changelog-ver-title">Cityseam — Initial Release</strong>
        <time class="changelog-ver-date" datetime="2026-12-28">2026-12-28</time>
      </div>
      <p class="changelog-summary">
        A zero-reflex 3D miniature city folding puzzle set on an architect's paper-and-wood diorama desk. Stitch city blocks together to bridge broken streets while freezing time inside each fold, guiding commuters safely to the Clock Tower Station.
      </p>
      <ul>
        <li><strong>5 Districts · 30 Handcrafted Levels</strong>: From Old Town bridges, canals &amp; fires, paired metro stations &amp; traffic signals to multi-thread cross-folds, twin commuters, and pre-folded heritage blueprints.</li>
        <li><strong>Daily District Mode</strong>: A fresh date-seeded puzzle every day with streak tracking and spoiler-free share cards.</li>
        <li><strong>Live 3D City Studio</strong>: WYSIWYG level editor up to 10×8 with 1–3 seams, background solver verification, local drafts, and shareable custom URLs.</li>
        <li><strong>Cross-Platform Controls</strong>: Full support for Keyboard/Mouse, Gamepad, and Touch with automatic input-prompt switching.</li>
        <li><strong>Procedural Soundtrack &amp; Foley</strong>: 5 district soundtracks, time-freeze audio filter, and a dedicated optimal-clear chime.</li>
      </ul>
    `,
    changelogLinksTitle: 'Project & Feedback',
    changelogFeedbackLead: 'Open-source on GitHub. Found a bug or have suggestions? Feel free to open a GitHub Issue or DM @c910335 on Plurk, Instagram, or Threads:',
    linkGithubRepo: 'GitHub Repo',
    linkGithubIssues: 'Open GitHub Issue',
    linkComplexityProof: 'Complexity Proof',
    rulesHtml: `
      <h3>Core Laws</h3>
      <ul>
        <li><strong>City Seam Folding</strong>: Pick two parallel pins (1–2 blocks apart) to fold blocks underground. Everything inside <strong>freezes in time</strong> while both streets join seamlessly. Multiple seams are color-coded (<strong>Gold / Violet / Coral</strong>).</li>
        <li><strong>Sensor Pads & Crossing Gates</strong>: Holding down every orange sensor pad lowers crossing gates and unlocks locked stations; fold an entity on a pad to keep it active permanently.</li>
        <li><strong>Traffic Signals</strong>: Flip <strong>Green ⇄ Red</strong> on each step before movement (Green = passable, Red = blocked). Fold a signal into a seam to <strong>freeze its timer</strong> and sync a green wave.</li>
        <li><strong>Paired Metro Stations (M)</strong>: Step onto M to warp to its active partner exit. Fold the <strong>partner station</strong> into a seam to close the line and walk straight past.</li>
        <li><strong>Canal, Fire & Timber</strong>: Street fires burn adjacent timber barricades on step; fold canal water next to fire to extinguish it immediately.</li>
        <li><strong>Foundation Steel Piles</strong>: Corner piles anchor a block along both axes so it cannot be folded in either direction.</li>
        <li><strong>Elevated Rail Girders</strong>: Twin rail girders lock only one fold axis while leaving the perpendicular axis free.</li>
        <li><strong>Glide Lanes</strong>: Stepping onto an ice-blue Glide Lane slides you straight across every consecutive connected Glide Lane tile and stops on the tile right after exiting (or on the last Glide Lane tile if an obstacle blocks the exit).</li>
        <li><strong>Cargo Crates</strong>: Commuters can push wooden crates 1 block forward to hold sensor pads or block runaway express vans.</li>
        <li><strong>Twin Commuters</strong>: When two commuters are on the board, both must reach Clock Tower Stations on the <strong>same turn</strong> to clear the district.</li>
      </ul>
      <h3>Controls</h3>
      <ul>
        <li><strong>Mouse / Touch</strong>: Tap or drag pins (or drag directly across the city) to fold; pinch or scroll wheel to zoom; middle/Shift-drag to pan; hold Step to auto-walk.</li>
        <li><strong>Keyboard</strong>: <kbd>WASD/Arrows</kbd> Move · <kbd>Tab</kbd> Axis · <kbd>Enter</kbd> Fold · <kbd>Space</kbd> Step · <kbd>X</kbd>/<kbd>1</kbd><kbd>2</kbd> Snip · <kbd>Z</kbd>/<kbd>Shift+Z</kbd> Undo/Redo · <kbd>H</kbd> Hint · <kbd>P</kbd> Peek · <kbd>[</kbd><kbd>]</kbd> Prev/Next · <kbd>R</kbd> Reset.</li>
        <li><strong>Gamepad</strong>: <kbd>D-Pad/Stick</kbd> Move · <kbd>A</kbd> Confirm/Fold · <kbd>B</kbd> Snip/Back · <kbd>LT</kbd> Cycle Seam · <kbd>X/RT</kbd> Step · <kbd>Y</kbd> Undo · <kbd>LB/RB</kbd> Prev/Next · <kbd>L3</kbd> Peek · <kbd>R3</kbd> Hint · <kbd>Start</kbd> Menu.</li>
      </ul>
    `,
    settingLang: 'Language',
    settingBgm: 'District Music (BGM)',
    settingBgmVol: 'Music Volume',
    settingSfx: 'City & Model SFX / Haptics',
    settingSfxVol: 'SFX Volume',
    settingReduced: 'Reduced Motion & Haptics',
    btnResetProgress: 'Reset All Progress',
    resetConfirm: 'Reset all cleared levels and star records?',
    btnClose: 'Resume',
    studioTitle: '✂ City Studio',
    studioNamePh: 'Level name…',
    studioFreePlayToast: 'Free Playtest Mode: test your layout freely (click Edit anytime to tweak)',
    studioLead: 'Tap or drag directly on the 3D city (right-click to erase • tap Signal/Arrow/Girder/Entity again to rotate/toggle • Pre-Fold adds initial seams)',
    studioFoldLead: '[Legacy Fold Mode] Pick two pins to add a pre-folded seam, or tap a seam ridge to remove it!',
    studioSize: 'Size',
    studioSpools: 'Seams',
    studioTheme: 'District',
    studioTemplatePh: 'Templates…',
    studioDraftsGroup: 'Saved Drafts',
    studioRemixGroup: 'Remix Official Level',
    studioFold: 'Pre-Fold',
    studioSave: '+ Save Draft',
    studioDraftsBtn: 'Drafts',
    studioManageDraftsOpt: '🗑 Manage / Delete Drafts…',
    studioDraftsTitle: 'Saved Drafts',
    studioDraftsEmpty: 'No saved drafts yet. Click Save to keep your current city layout!',
    studioDraftLoad: 'Load',
    studioDraftDelete: 'Delete',
    studioDraftDeleted: '✓ Draft deleted',
    studioDraftsClearAll: 'Delete All Drafts',
    studioDraftsClearConfirm: 'Delete all saved drafts?',
    studioDraftsCleared: '✓ All drafts deleted',
    studioDraftsClose: 'Close',
    studioSol: 'Demo',
    studioSolStop: '■ Stop',
    studioClear: 'Clear',
    studioPlay: 'Play',
    studioShare: 'Share',
    studioClose: 'Back',
    studioSavedDraft: '✓ Saved to local drafts!',
    studioVerifying: '⋯ Checking…',
    studioBadgeNoHero: '✕ No Commuter',
    studioBadgeNoGoal: '✕ No Station',
    studioBadgeUnsolvable: '✕ Unsolvable',
    studioBadgeComplex: '⋯ Complex',
    studioBadgeCheese: '⚠ 0-Fold Clearable',
    studioBadgeOkFmt: (act) => `✓ ${act} Ops`,
    studioBadgeProvenFmt: (act) => `✓ Proven ${act} Ops`,
    studioBadgeProvenTitle: 'Verified by your playtest clear (clear-proof embeds automatically in share links)',
    studioBadgeApproxFmt: (act) => `✓ ~${act} Ops`,
    studioBadgeApproxTitle: 'Valid solution found (very complex layout — shorter path may exist)',
    studioSolutionPrefix: 'Solution: ',
    studioDemoStepFmt: (cur, total, text) => `▶ Demo (${cur}/${total}): ${text}`,
    studioFmtStitch: (axis, start, end) => {
      const a = start + 1;
      const b = end;
      const range = a === b ? `${a}` : `${a}–${b}`;
      return axis === 'x' ? `Fold Col${a === b ? '' : 's'} ${range}` : `Fold Row${a === b ? '' : 's'} ${range}`;
    },
    studioFmtSnip: (axis, start, end) => {
      const a = start + 1;
      const b = end;
      const range = a === b ? `${a}` : `${a}–${b}`;
      return axis === 'x' ? `Snip Col${a === b ? '' : 's'} ${range}` : `Snip Row${a === b ? '' : 's'} ${range}`;
    },
    studioFmtSteps: (count) => (count > 1 ? `Step ×${count}` : 'Step'),
    studioErrNoCommuter: 'Place 1–2 commuters on the city board first!',
    studioErrNoGoal: 'Place at least 1 Clock Tower Station (X) first!',
    studioErrInvalidEntTile: 'Cannot place actors or crates on buildings, barricades, gates, pits, water, or fire!',
    studioErrUnsolvable: 'Layout appears unsolvable — adjust blocks or add a seam thread.',
    studioErrTooComplex: 'Layout is too complex for instant verification — simplify and retry.',
    studioCopiedFmt: (par) => `✓ Verified solvable (Best ${par} actions) — share link copied!`,
    studioUrlReadyFmt: (par) => `✓ Verified solvable (Best ${par} actions) — copy the URL bar to share!`,
    studioCats: {
      all: 'All',
      terrain: 'Terrain',
      mech: 'Devices',
      entities: 'Actors',
    },
    inspectTile: {
      wall: 'Building: blocks movement and rebounds actors backward',
      pit: 'Broken Bridge Pit: hazardous gap — fold it shut with a seam',
      water: 'Canal Water: hazardous to step in; fold beside Fire to quench it',
      fire: 'Street Fire: hazardous; burns adjacent Timber Barricades on step',
      timber: 'Timber Barricade: blocks passage — fold Fire beside it to burn away',
      glide: 'Glide Lane: slides across every consecutive connected Glide tile and stops on the tile right after exiting (or on the last Glide tile if blocked)',
      signal_green: 'Traffic Light (Green now): flips Red next step (blocked) — fold to freeze',
      signal_red: 'Traffic Light (Red now): flips Green next step (passable) — fold to freeze',
      metro: 'Paired Metro Station (M): warps to partner exit; fold partner to close line',
      switch: 'Sensor Pad: hold all pads to lower crossing gates or unlock stations',
      gate: 'Crossing Gate: lowers open while every sensor pad is held',
      goal: 'Clock Tower Station: guide all commuters here to clear the district',
      arrow: 'Turn Sign: redirects moving actors along its arrow',
      pile: 'Foundation Piles: locks both axes — cannot be folded in any direction',
      girder_x: 'Rail Girder (Vertical Lock): blocks vertical folds; horizontal stays free',
      girder_y: 'Rail Girder (Horizontal Lock): blocks horizontal folds; vertical stays free',
      commuter: 'Commuter: walks forward every step toward the Clock Tower Station',
      crate: 'Cargo Crate: pushable 1 block to hold sensor pads or block vans',
      sweeper: 'Sweeper Bot: harmless patrol that can hold sensor pads',
      van: 'Runaway Express Van: dangerous on contact — fold or block its lane!',
    },
    studioTools: {
      'tile:.': 'Street',
      'tile:#': 'Building',
      'tile:O': 'Pit',
      'tile:~': 'Canal',
      'tile:F': 'Fire',
      'tile:B': 'Timber',
      'tile:=': 'Glide Lane',
      'tile:signal': 'Signal↻',
      'tile:M': 'Metro M',
      'tile:S': 'Sensor',
      'tile:G': 'Gate',
      'tile:X': 'Station',
      'tile:X_locked': 'Locked Stn',
      'tile:arrow': 'Sign↻',
      pile: 'Pile',
      girder: 'Girder',
      'ent:commuter': 'Commuter',
      'ent:crate': 'Crate',
      'ent:sweeper': 'Sweeper',
      'ent:van': 'Van',
      'ent:clear': 'Erase',
    },
  },

  ja: {
    pageTitle: '街縫い Cityseam — 3D ミニチュア都市折りパズル',
    langBtn: '◈ 日本語',
    eyebrow: '3D MINIATURE CITY PUZZLE • 全36面＋デイリー＋3Dエディタ',
    gameTitle: '街縫い',
    gameSubtitle: 'CITYSEAM — FOLD THE BLOCKS, FREEZE THE CITY',
    continueBtn: 'つづきから',
    startBtn: '街を縫う',
    dailyBtn: '☀ 今日の街区',
    studioBtn: '都市工房',
    menuBtn: '遊び方 / 設定',
    backHub: 'ゲーム倉庫へ戻る',
    progressFmt: (done, total, stars) => `クリア ${done}/${total}・★ 完璧 ${stars}/${total}（順次解放）`,
    lockedLabel: '前のステージをクリアで解放',
    spoolsFmt: (free, total) => `縫い糸 ${free}/${total}`,
    actionsFmt: (cur, par) => (par ? `操作 ${cur}/${par}` : `操作 ${cur}`),
    stepsFmt: (cur, parSteps, stitches, parStitches) =>
      parStitches ? `折 ${stitches}/${parStitches} · 歩 ${cur}/${parSteps}` : `歩数 ${cur} (目標 ${parSteps})`,
    btnUndo: '戻す',
    btnRedo: 'やり直す',
    btnSnip: '切る',
    btnPeek: '覗く',
    btnHint: 'ヒント',
    btnStep: '一歩進む',
    btnReset: 'やり直す',
    btnLevels: '街区',
    btnPrevLevel: '前のステージ',
    btnNextLevelShort: '次のステージ',
    btnMenu: 'メニュー',
    btnBackStudio: '編集',
    btnDialogLevels: '街区選択へ',
    btnDialogRestart: 'この面をやり直す',
    ariaCanvas: '街縫い 3D ミニチュア都市ステージ',
    ariaPleats: '縫合中の街区折り目',
    ariaDock: '操作バー',
    ariaChapters: '街区チャプター選択',
    ariaLevels: 'ステージ選択',
    ariaDialogTabs: 'メニュータブ',
    titleHint: 'ピン2本（1〜2マス）をタップ・ドラッグで街区を折り縫合・縫い目クリック/右クリックで解除・ピンチで拡大',
    titleHintPad: '[十字/左スティック] 選択 · [LB/RB] 街区切替 · [A] 開始 · [Y] 言語 · [Start] 遊び方/設定',
    hintBarKbm: '[WASD/矢印] 移動 · [Enter] 縫う · [Space] 進む · [X/1·2/右クリック] 切る · [Z/Shift+Z] 戻す/やり直す · [H] ヒント · [[/]] 面切替',
    hintBarPad: '[十字/スティック] 移動 · [A] 縫う · [X/RT] 進む · [B] 切る · [LT] 対象切替 · [Y] 戻す · [LB/RB] 前/次の面 · [L3] 覗く · [R3] ヒント · [Start] メニュー',
    hintBarStudioKbm: '[WASD/矢印] 移動 · [Enter/Space] 配置 · [右クリック] 消去 · [Q/E] ブラシ · [F] 初期折り · [Alt+矢印] 全体移動 · [Ctrl+Z/Y] 戻す/やり直す · [Esc] 戻る',
    hintBarStudioPad: '[十字/スティック] 移動 · [A] 配置 · [LB/RB] ブラシ · [L3] 初期折り · [X] 試遊 · [Y] 共有 · [B/Start] 戻る',
    hintPinStart: 'ピン配置済み：緑に光る同軸ピン（1〜2マス）を選んで折り縫合',
    hintThinking: '⋯ ヒントを計算中…',
    hintDeadEnd: '現在の配置ではクリアできません。「戻す (Z)」か「やり直す」をお試しください！',
    hintTooComplex: '分岐が多いため自動計算できません。折り直すか一手戻してください。',
    hintTier1Step: 'ヒント：折り目はバッチリです。「一歩進む」を試してみましょう！',
    hintTier1Snip: 'ヒント：縫合中の糸を1本切って街区を広げてみましょう！',
    hintTier1StitchX: 'ヒント：「縦方向（上下）」のピン同士を折ってみましょう！',
    hintTier1StitchY: 'ヒント：「横方向（左右）」のピン同士を折ってみましょう！',
    hintTier2Stitch: '水色に光る2本のピンを縫ってみましょう！',
    hintTier2Snip: '水色に光る縫い目を切ってみましょう！',
    hintTier2Step: '次は「一歩進む」を押しましょう！',
    errNoSpools: '縫い糸が残っていません！先に既存の縫い目を切ってください。',
    errTooWide: '1本の糸で折れる幅は 1〜2 マスまでです。',
    errOverlap: '既存の折り目と重ねて折ることはできません。',
    errPile: '基礎鋼杭または高架ビームで固定されているため、この方向には折れません！',
    errEmpty: '街区全体を折り畳むことはできません。',
    winTitle: '街区開通！',
    winMasterTitle: 'マスター都市建築家クリア！',
    winDailyTitle: (day) => `今日の街区 #${day} クリア！`,
    dailyStreakFmt: (n) => `🔥 今日の街区 ${n} 日連続クリア！`,
    winChapterUnlockFmt: (chName) => `新街区を解放しました：${chName}！`,
    winSubGold: '★ 最少手数パー達成！',
    winSubStitchPar: '✦ 最少折り数パー達成！',
    winSubNormal: '時計台駅に到着しました！',
    winStatsFmt: (actions, parActions, stitches, snips, steps) =>
      parActions
        ? `総操作 ${actions} 回（目標 ${parActions}）・縫 ${stitches}・切 ${snips}・歩 ${steps}`
        : `総操作 ${actions} 回・縫 ${stitches}・切 ${snips}・歩 ${steps}`,
    btnNextLevel: '次の面へ →',
    btnWatchReplay: '▶ リプレイを見る',
    btnReturnStudio: '編集へ戻る',
    btnShareDaily: '結果を共有',
    btnShareCustom: 'ステージを共有',
    customShareProofCopiedFmt: (ops) => `✓ クリア証明ルート付き（${ops} 手）・共有URLをコピーしました！`,
    customShareProofUrlFmt: (ops) => `✓ クリア証明ルート付き（${ops} 手）・アドレスバーのURLを共有できます！`,
    customProofVerifiedTip: '内蔵されたクリア証明ルートで自動検証済み（クリア保証！）',
    customProofInvalidToast: '⚠ 埋め込みクリア証明の検証に失敗しました（フリー試遊で開きます）',
    dailyCopied: '✓ 結果とURLをコピーしました！下の画像カードも共有できます。',
    dailyImgCopied: '✓ 戦績画像をクリップボードにコピーしました！',
    dailyImgCopyFail: '⚠ このブラウザでは画像コピー非対応です（HTTPS環境か確認のうえ、画像を長押し・または「画像を保存」をご利用ください）。',
    dailySharedNative: '✓ デイリー戦績画像とリンクを共有しました！',
    btnCopyShareImg: '画像をコピー',
    btnCopyShareText: 'テキスト＋URLをコピー',
    btnDownloadShareImg: '画像を保存',
    dailyCardHeaderFmt: (day) => `街縫い デイリー #${day}`,
    dailyCardStreakFmt: (streak) => `🔥 ${streak}日連続`,
    dailyCardStatsFmt: (medal, actions, par, stitches, snips, steps) =>
      `${medal} 操作 ${actions}/${par}（縫 ${stitches}・切 ${snips}・歩 ${steps}）`,
    dailyShareFmt: ({ day, date, streak, medal, actions, par, stitches, snips, steps, timeline, url }) =>
      `街縫い デイリー #${day} (${date})${streak >= 2 ? ` · 🔥 ${streak}日連続` : ''}\n${medal} 操作 ${actions}/${par}（縫 ${stitches}・切 ${snips}・歩 ${steps}）${timeline}\n${url}`,
    replayPlayingToast: '2倍速でクリア手順をリプレイ中…',
    btnReplay: 'もう一度',
    btnLevelSelect: '街区選択',
    failTitle: '通行トラブル',
    failReasons: {
      pit: '工事の断橋に落ちてしまいました！一手戻して先に橋を縫合しましょう。',
      water: '運河に落ちてしまいました！一手戻して縫い目を調整しましょう。',
      fire: '街区火災に巻き込まれました！運河を隣接させて消火しましょう。',
      van: '暴走配達車に衝突！車か歩行者を折り目に閉じ込めてやり過ごしましょう。',
    },
    btnUndoLast: '一手戻す (Z)',
    btnUndoLastPad: '一手戻す (Y)',
    btnUndoLastTouch: '一手戻す',
    customLevelName: '工房カスタム街区',
    customLevelTip: '共有されたオリジナル都市パズル（解あり検証済み）',
    studioPlaytestTip: '都市工房テストプレイ（「編集」でいつでも戻れます）',
    customUnverifiedTip: '都市工房フリー試遊モード（自動検証未完了）',
    dailyLevelName: (day) => `今日の街区 #${day}`,
    dailyLevelTip: '毎日更新の検証済み街区・最少総操作数に挑戦！',
    chapters: {
      1: 'Ch.1 朝焼け旧街',
      2: 'Ch.2 青岸運河',
      3: 'Ch.3 地下鉄工事',
      4: 'Ch.4 黄昏高架',
      5: 'Ch.5 古都修復',
      6: 'Ch.6 真夜中ハブ',
    },
    levels: {
      '1-1': { name: '初めての縫橋', tip: '断橋の両側にある金色ピン2本を選んで折り畳み、「一歩進む」を押しましょう。', intro: true },
      '1-2': { name: '横通りの近道', tip: '左右のピンで「横折り」ができ、一度に最大2行まで畳めます。矢印標識を踏むと向きが変わります。', intro: true },
      '1-3': { name: '静止の停車枠', tip: '清掃ロボがオレンジセンサーを踏むと施錠駅が開きます。折り畳まれた区画では時間が完全に静止します！', concept: '清掃ロボがセンサーに乗った瞬間にその行を横折りすれば、時計台駅がずっと開いたままになります！', intro: true },
      '1-4': { name: '滑走路', tip: '氷色の「滑走路」に乗ると、連続してつながる滑走路マスを一気に滑り抜け、出口のすぐ次のマスで止まります（出口が塞がれていれば最後の滑走路マスで停止）。', concept: 'まず1歩進んで滑走路の先の通常道路で止まる動きを確かめ、途切れと下の断橋を縫合しましょう！', intro: true },
      '1-5': { name: '路地の暴走車', tip: '赤い「暴走配達車」は高速で往復し、ぶつかると失敗になります！折り目に閉じ込めてタイミングをずらしましょう。', concept: '先に上の断橋を縫合して下へ降り、糸を切り替えて配達車を折り目に止めれば安全にすれ違えます！', intro: true },
      '1-6': { name: '旧街フィナーレ', tip: '朝焼け旧街の総決算：断橋・滑走路・清掃ロボ解錠・暴走配達車の連携試練！', concept: '上の断橋を越えて滑走路で東へ進み、清掃ロボの拍に合わせながら配達車をかわして施錠駅へ。' },
      '2-1': { name: '青信号の波', tip: '「信号機」は1歩ごとに先に青⇄赤が切り替わってから通行！折り目に隠すとタイマーが止まり、道路を折って拍を合わせることもできます。', concept: '下の信号行を折って止める方法に加え、中間の区画を折って最短で抜ける近道もあります！', intro: true },
      '2-2': { name: '運河の消火', tip: '青い「運河」を赤い「街区火災」の隣に縫合すると瞬時に消火できます！', intro: true },
      '2-3': { name: '延焼と消火', tip: '「木製バリケード」は通行不可。火災を隣接させて1歩進むと焼き払え、その火は運河の水で消せます！', concept: 'まず上の火を木障へ寄せて焼き払い、糸を切ってから下の運河を引き上げて消火し断橋を越えましょう！', intro: true },
      '2-4': { name: '木箱と踏切', tip: '歩行者は木製「貨物箱」を1マス前へ押してセンサーを踏み続け、赤白の「踏切ゲート」を開けられます！', concept: '断橋を縫合して貨物箱をセンサーまで押し込み、上の踏切をずっと開いたままにしましょう！', intro: true },
      '2-5': { name: '基礎鋼杭', tip: '四隅に「基礎鋼杭」があるマスは縦横どちらも折れません。固定されていない列を折って2つの信号機を揃えましょう！', concept: '鋼杭のない中間の区画を折って1歩分の拍差を調整し、連続青信号で駆け抜けましょう。', intro: true },
      '2-6': { name: '運河フィナーレ', tip: '青岸運河の総決算：水火の消火・信号機・清掃ロボ踏切・鋼杭断橋の総合テスト！', concept: '横折りで鋼杭の木障を焼き消してから、青信号と踏切の拍に合わせて最後の断橋を突破しましょう！' },
      '3-1': { name: '地下鉄ワープ', tip: '水色に光る「地下鉄駅 M」に入ると、対になるもう一方の出口へ瞬間移動します！', intro: true },
      '3-2': { name: '封鎖通過', tip: '途中の地下鉄に入ると行き止まりへ飛ばされてしまう…対になる側の駅を折り目に隠して封鎖すれば、ワープせず直進できます！', concept: '下の対駅を横折りして路線を閉じ、上の駅を通過してから糸を切って右の断橋を縫合しましょう！', intro: true },
      '3-3': { name: '高架ビーム', tip: '「高架ビーム」は片軸のみ固定し、もう片方の軸は自由に折れます——正攻法より短い近道も隠されています！', concept: 'ビームの向きを見極めて折れる軸を探り、より少ない手数で抜けるルートを見つけましょう。', intro: true },
      '3-4': { name: '二通りの道', tip: '下の信号＆踏切ルートでも進めますが、上の建物の裏に直通の滑走路が隠れています！', concept: '下の正攻法で着実に進むことも、標識ごと建物を縦折りして滑走路へ飛び込む最短ルートも可能です！' },
      '3-5': { name: 'ホーム回避', tip: '東口の外では暴走配達車が巡回しています。', concept: '鋼杭の壁を地下鉄でくぐり抜け、車の動きを見ながら断橋を縫合しましょう！' },
      '3-6': { name: '工事フィナーレ', tip: '地下鉄工事区の総決算：水火消火・清掃ロボ踏切・地下鉄・信号機・高架ビームが総登場！', concept: '木障を処理して踏切から地下鉄へ乗り継ぎ、下の信号と断橋の拍を揃えてゴールへ！' },
      '4-1': { name: '二本糸の高架', tip: '2本目の糸（金＋バイオレット）解禁！同時に2箇所折って3マス幅の断橋も越えられます。', intro: true },
      '4-2': { name: '立体交差', tip: '横折りで時間停止しながら、もう1本で縦架橋！', concept: '清掃ロボがセンサーに乗ったら横折りで固定し、2本目の糸で縦に2マス断橋を折りましょう！' },
      '4-3': { name: '双子の連携', tip: '黄色と青の2人の通勤者は「同じターン」にそれぞれの時計台駅へ到着する必要があります！', concept: '上の通勤者が木箱をセンサーへ押して下の踏切を開きつつ、滑走路の歩数を合わせて同時到着！', intro: true },
      '4-4': { name: '黄昏バイパス', tip: '3マス断橋と信号の先に地下鉄駅——乗り継いで回るか、対駅を閉じて直進するか？', concept: '地下鉄で下を回ってもクリアできますが、対の駅を横折りで封鎖すれば滑走路で一気に最短ゴール！' },
      '4-5': { name: '複線ディスパッチ', tip: '独立したレーンを巡回する上下2台の清掃ロボ。1/2キーやLTボタンで切る糸を選び分けましょう！', concept: '2本の糸で断橋と2つのセンサーをさばき、両方のセンサーを揃えて施錠駅を突破しましょう！' },
      '4-6': { name: '黄昏フィナーレ', tip: '黄昏高架の総決算：2本糸・水火消火・信号・踏切・3マス大断橋の緻密な連携！', concept: '2本糸で木障の燃焼・消火と信号の拍を組み立て、踏切後に3マス大断橋を一気に越えよう！' },
      '5-1': { name: '古運河の開封', tip: '古都の図面は最初から折られています！まずは古い糸を切って中身を確認。', intro: true },
      '5-2': { name: '眠れる地下鉄', tip: '古い折り目の中に、もう一つの地下鉄出口が封じられています。', concept: '先に下の旧折り目を切って地下鉄線を復旧させ、鋼杭の壁をくぐり抜けましょう！' },
      '5-3': { name: '借り物の糸', tip: '清掃ロボが最初からセンサー上に封印されています。', concept: '踏切が開いているうちに渡り、古い糸を回収して右の断橋を突破しましょう！' },
      '5-4': { name: '古都の貨物庫', tip: '貨物箱が初期折り目の中に眠っています。', concept: '古い折り目を切って貨物箱を呼び出し、2本糸で3マス断橋を越えてセンサーへ！' },
      '5-5': { name: '再会の二人', tip: '青コートの通勤者が下の初期折り目の中で静かに待っています。', concept: '絶好の拍で旧折り目を切って相棒を起こし、上の木箱で踏切を開いて2人同時ゴールを決めよう！' },
      '5-6': { name: '古都フィナーレ', tip: '古都修復の総決算：旧折り目を保つ拍と解き放つ拍を見極める大建築！', concept: '旧折り目で踏切を保ったまま木障を処理して地下鉄へ乗り、最後に旧糸を回収して出口の3マス断橋へ！' },
      '6-1': { name: '真夜中ハブ', tip: '高難度マスター街区「真夜中ハブ」へようこそ！双子通勤者・木箱・地下鉄・信号・滑走路の精密連携。', concept: '木箱で踏切を開きつつ地下鉄と2本糸を切り替え、2人同時のゴールを目指しましょう！', intro: true },
      '6-2': { name: '深夜封鎖線', tip: '入口直後の地下鉄駅、さらに木障・信号機・3マス大断橋が待ち受ける難関！', concept: 'まず下の対駅を封鎖して通過し、水火消火・信号停止・2本糸の架橋を切れ目なく繋げよう！' },
      '6-3': { name: '三本糸の大峡谷', tip: '本編初の3本目の糸（金＋バイオレット＋コーラル）解禁！3本総動員で5マス大断橋を越えよう！', concept: '3本すべてを使って5マス断橋を一気に渡り、渡り終えたら糸を回収して信号と清掃ロボを制御！', intro: true },
      '6-4': { name: 'ミッドナイト急行', tip: '並列踏切・信号機・暴走配達車・3マス断橋が2人の通勤者を同時に試す！', concept: '2本糸で配達車と断橋の拍を操り、清掃ロボが2つの踏切を開く瞬間に同時到着を決めよう！' },
      '6-5': { name: '二重封印', tip: '上下2本の旧折り目に火災と運河が封印された、木箱＆踏切の連鎖迷宮！', concept: '上下の旧折り目を解いて水火処理と木箱搬送を同時に進め、最後は2本糸で3マス断橋を突破！' },
      '6-6': { name: 'グランドアーキテクト', tip: '全36面の最終試練：3本糸・旧折り目の解放と再同期・水火・5マス大断橋・双子同時ゴール！', concept: '旧折り目を絶妙な拍で解いて3本目の糸を5マス大断橋へ回し、巡回して戻った清掃ロボがセンサーを踏む瞬間に同時クリア！' },
    },
    dialogTitle: '街縫い — 遊び方と設定',
    tabRules: 'ルール・操作',
    tabSettings: '設定',
    tabChangelog: '更新履歴',
    changelogIntroHtml: `
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.1.0</span>
        <strong class="changelog-ver-title">第6街区「真夜中ハブ」＆全本編ステージ刷新</strong>
        <time class="changelog-ver-date" datetime="2027-01-02">2027-01-02</time>
      </div>
      <ul>
        <li><strong>新街区「Ch.6 真夜中ハブ（6-1〜6-6）」を追加</strong>：本編初となる3本糸・5マス大断橋、二重初期折り目、10×7 最終試練を含む全6面の高難度マスターステージを収録。</li>
        <li><strong>第6街区専用3Dテーマ＆書き下ろしBGM</strong>：深い青写真インディゴ配色・設計図グリッド・夜景窓・真鍮天球儀の机上小物と、16小節 F# マイナー夜想曲の新規BGMを実装し、デイリー街区と都市工房にも対応。</li>
        <li><strong>ギミックを1つずつ学べる導入構成へ刷新</strong>：Ch.1〜Ch.3 の順序と盤面を調整し、清掃ロボ・滑走路・暴走配達車・信号機・木障・貨物箱・踏切・鋼杭・地下鉄・高架ビームが段階的に上部解説付きで初登場するように改善。</li>
        <li><strong>滑走路の解説とチュートリアル面（1-4）を全面修正</strong>：連続する滑走路マスを滑り抜けて出口直後のマスで停止する挙動を3言語で正確に記載し、1歩目で直感的に確認できる 1-4 へ刷新。</li>
        <li><strong>最短ショートカットが光るステージを増設</strong>：3-3 に加え、2-1・3-4・4-4・6-6 でも正攻法とより短い最短ルートの双方を楽しめる構成を導入。</li>
        <li><strong>各街区フィナーレ＆双子通勤者ステージを強化</strong>：1-6〜5-6 の各最終面を歯ごたえのある複合パズルへ強化し、4-3・5-5 を木箱連携と同時到着を要する双子パズルへ刷新。</li>
        <li><strong>4-5「複線ディスパッチ」の因果矛盾を解消</strong>：下の清掃ロボの巡回レーンと施錠駅を建物で隔て、直感に反する開閉競合が起きない構成へ改訂。</li>
        <li><strong>6街区タブの対称レイアウト対応</strong>：街区選択タブを 2×3（狭幅スマホは 3×2）の均等グリッドへ調整し、3言語での視認性を改善。</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.3</span>
        <strong class="changelog-ver-title">全5街区オリジナルBGMを全面刷新</strong>
        <time class="changelog-ver-date" datetime="2026-12-29">2026-12-29</time>
      </div>
      <ul>
        <li><strong>全5街区の新規16小節オリジナル楽曲</strong>：主題・変奏・サビ・余白の間奏を備えた構成へ全面刷新（朝のフェルトピアノ＆ギター、運河の3/4ワルツ、地下鉄スイングジャズ、黄昏Lo-Fiエレピ、古都の室内弦楽＆チェレスタ）。</li>
        <li><strong>物理モデリング撥弦と立体ステレオ音場</strong>：Karplus-Strong 方式のギター／ハープ音色、ステレオ定位、温かみのある木質リバーブを導入し、生楽器らしい響きを実現。</li>
        <li><strong>シームレスな街区クロスフェードと音量連動</strong>：街区切替や設定変更時のフェードを滑らかに改善し、音量スライダー操作が持続音にも即時反映されるように調整。</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.2</span>
        <strong class="changelog-ver-title">信号判定の直感化＆ソルバー大幅高速化</strong>
        <time class="changelog-ver-date" datetime="2026-12-29">2026-12-29</time>
      </div>
      <ul>
        <li><strong>信号機の判定タイミング改善</strong>：踏切と揃え、1歩進めて切り替わった「後」の色で判定するように変更（赤信号へ進むと青に変わって通行、青信号へ進むと赤に変わって停止）。本編の信号ステージ初期状態とルール表記も合わせて更新しました。</li>
        <li><strong>カスタム面の検算・エンジン高速化</strong>：地下鉄・動く歩道・鋼杭／鋼梁ロック・双子通勤者・糸巻き上限に対応した厳密な最短探索と高速ステート共有を導入し、複雑な盤面の最適解検算と参考解の短縮性能を大幅に向上。</li>
        <li><strong>共有リンク検算バナーの改善</strong>：クリア手順付きカスタム URL を開いた際、バックグラウンドで厳密最適解を先に検算し、見つからない場合のみ手順検証済みバナーを表示。検算中のリセットでも重複実行しないように最適化しました。</li>
        <li><strong>マス説明ツールチップの併記対応</strong>：基礎鋼杭や高架ビームが付いた特殊マス（信号機・駅など）で、ギミック説明と固定状態の双方を併記して表示するように改善。</li>
        <li><strong>タブ間・ゲーム倉庫との言語同期</strong>：ゲーム倉庫と共通の言語設定に対応し、言語切り替えがブラウザの他タブにも即時反映されるようになりました。</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.1</span>
        <strong class="changelog-ver-title">ヒント表示とリザルト画面の改善</strong>
        <time class="changelog-ver-date" datetime="2026-12-28">2026-12-28</time>
      </div>
      <ul>
        <li><strong>リザルト画面にステージ番号・名前を表示</strong>：クリア／失敗カード上部にステージ番号とステージ名のバッジを追加（通常ステージ・デイリー街区の日数と日付・カスタム面すべてに対応）。</li>
        <li><strong>ヒント表示時間の延長とタップ消去</strong>：スマートヒントの表示時間を 10〜12 秒（通常通知は 4 秒）へ延長し、バナーのタップ／クリックで即座に閉じられるように改善。</li>
        <li><strong>スマホでの長文ヒント表示調整</strong>：狭い画面でも複数行ヒントが読みやすく折り返されるようにレイアウトを調整。</li>
      </ul>
      <hr class="changelog-divider" />
      <div class="changelog-ver-row">
        <span class="changelog-ver-badge">v1.0.0</span>
        <strong class="changelog-ver-title">街縫い Cityseam — 初期リリース</strong>
        <time class="changelog-ver-date" datetime="2026-12-28">2026-12-28</time>
      </div>
      <p class="changelog-summary">
        反射神経不要の 3D ミニチュア都市折り畳みパズル。建築家の紙木ジオラマ机の上で街区を縫い合わせ、折り目の中の時間を止めながら道路を繋ぎ、通勤者を時計台駅へ導きます。
      </p>
      <ul>
        <li><strong>5 つの街区・全 30 ステージ</strong>：旧市街の断橋、運河と火災、地下鉄ワープ、連動信号、2本糸の交差折り、双子通勤者、初期折り目の修復まで段階的に収録。</li>
        <li><strong>デイリー街区</strong>：日替わりシードのパズルに挑戦でき、連勝記録とネタバレなし戦績シェアに対応。</li>
        <li><strong>3D 都市計画スタジオ</strong>：最大 10×8・1〜3 本糸のカスタム面を直感的に作成でき、自動検算・下書き保存・URL シェアに対応。</li>
        <li><strong>3 プラットフォーム操作対応</strong>：キーボード＆マウス、ゲームパッド、スマホタッチに対応し、使用デバイスに応じて操作ガイドを自動切替。</li>
        <li><strong>オリジナル楽曲と効果音</strong>：5 街区ごとの背景音楽、時間静止フィルター、最短クリア専用チャイムを収録。</li>
      </ul>
    `,
    changelogLinksTitle: 'プロジェクト・不具合報告',
    changelogFeedbackLead: 'GitHub で公開しています。不具合やご意見があれば、GitHub で Issue を立てるか、Plurk・Instagram・Threads（すべて @c910335）までお気軽にご連絡ください：',
    linkGithubRepo: 'GitHub リポジトリ',
    linkGithubIssues: 'GitHub で Issue を報告',
    linkComplexityProof: '計算量証明',
    rulesHtml: `
      <h3>基本ルール</h3>
      <ul>
        <li><strong>街区縫合</strong>：同軸のピン2本（1〜2マス）を選んで折り畳みます。折り目の中は<strong>時間が静止</strong>し、両側が直結します。複数糸は<strong>金／バイオレット／コーラル</strong>で色分けされます。</li>
        <li><strong>センサーと踏切</strong>：すべてのオレンジセンサーが踏まれると踏切が開き、施錠された駅も解錠されます。乗ったまま折り畳むと開放状態を固定できます。</li>
        <li><strong>信号機</strong>：1歩ごとに<strong>先に青⇄赤が切り替わってから通行</strong>（青で通過・赤は進入不可）。折り目に隠すと<strong>タイマーが停止</strong>し、青信号の波を作れます。</li>
        <li><strong>地下鉄駅 M</strong>：駅に入ると対になる出口へワープ。<strong>対の駅を折り目に隠す</strong>と路線が一時閉鎖され、ワープせず通過できます。</li>
        <li><strong>運河・火災・木障</strong>：火災の隣にある木製バリケードは一歩進むと焼け落ちます。運河を火災の隣に縫合すると瞬時に消火できます。</li>
        <li><strong>基礎鋼杭</strong>：四隅に鋼杭があるマスは縦横どちらも折り畳めません。</li>
        <li><strong>高架ビーム</strong>：2本のビームは片軸のみ固定し、もう片方の軸は自由に折れます。</li>
        <li><strong>滑走路</strong>：氷色の滑走路に乗ると、連続する滑走路マスを進行方向へ一気に滑り抜け、出口のすぐ次のマスで止まります（出口が障害物で塞がれている場合は最後の滑走路マスで停止します）。</li>
        <li><strong>貨物箱</strong>：歩行者は木製の貨物箱を1マス前へ押し、センサーを踏み続けたり配達車を止めたりできます。</li>
        <li><strong>二人同時ゴール</strong>：通勤者が2人いる面では、<strong>同じターン</strong>に2人とも時計台駅へ到着する必要があります。</li>
      </ul>
      <h3>操作方法</h3>
      <ul>
        <li><strong>マウス／スマホ</strong>：ピンをタップ・ドラッグ（または盤面ドラッグ）で縫合、ピンチ／ホイールで拡大、長押し「一歩進む」で連続移動。</li>
        <li><strong>キーボード</strong>：<kbd>WASD/矢印</kbd> 移動・<kbd>Tab</kbd> 軸切替・<kbd>Enter</kbd> 縫う・<kbd>Space</kbd> 進む・<kbd>X</kbd>/<kbd>1</kbd><kbd>2</kbd> 切る・<kbd>Z</kbd>/<kbd>Shift+Z</kbd> 戻す/やり直す・<kbd>H</kbd> ヒント・<kbd>P</kbd> 覗く・<kbd>[</kbd><kbd>]</kbd> 面切替・<kbd>R</kbd> やり直す。</li>
        <li><strong>コントローラー</strong>：<kbd>十字/スティック</kbd> 移動・<kbd>A</kbd> 決定/縫う・<kbd>B</kbd> 切る/戻る・<kbd>LT</kbd> 対象切替・<kbd>X/RT</kbd> 進む・<kbd>Y</kbd> 戻す・<kbd>LB/RB</kbd> 前/次の面・<kbd>L3</kbd> 覗く・<kbd>R3</kbd> ヒント・<kbd>Start</kbd> メニュー。</li>
      </ul>
    `,
    settingLang: '表示言語',
    settingBgm: '街区 BGM',
    settingBgmVol: 'BGM 音量',
    settingSfx: '効果音・振動 (SFX)',
    settingSfxVol: '効果音 音量',
    settingReduced: '演出・パーティクル・振動を抑える',
    btnResetProgress: '進行データを初期化',
    resetConfirm: 'すべてのクリア記録を削除しますか？',
    btnClose: 'ゲームに戻る',
    studioTitle: '✂ 都市工房',
    studioNamePh: 'ステージ名…',
    studioFreePlayToast: 'フリー試遊モード：自由にテストプレイできます（「編集」でいつでも戻れます）',
    studioLead: '3D街区をタップ／ドラッグして配置（右クリック消去・信号/矢印/高架/キャラは再タップ切替・初期折り対応）',
    studioFoldLead: '【初期折りモード】ピン2本を選んで初期折り目を追加、縫い目タップで削除できます！',
    studioSize: 'サイズ',
    studioSpools: '縫い糸',
    studioTheme: '街区',
    studioTemplatePh: '公式見本…',
    studioDraftsGroup: '保存済み下書き',
    studioRemixGroup: '公式面をアレンジ',
    studioFold: '初期折り',
    studioSave: '＋ 下書き保存',
    studioDraftsBtn: '下書き',
    studioManageDraftsOpt: '🗑 下書きを管理・削除…',
    studioDraftsTitle: '保存済みの下書き',
    studioDraftsEmpty: '保存済みの下書きはありません。「保存」で現在の街区を保存できます！',
    studioDraftLoad: '読込',
    studioDraftDelete: '削除',
    studioDraftDeleted: '✓ 下書きを削除しました',
    studioDraftsClearAll: 'すべて削除',
    studioDraftsClearConfirm: '保存済みの下書きをすべて削除しますか？',
    studioDraftsCleared: '✓ 下書きをすべて削除しました',
    studioDraftsClose: '閉じる',
    studioSol: '解法実演',
    studioSolStop: '■ 停止',
    studioClear: '初期化',
    studioPlay: '試遊',
    studioShare: '共有',
    studioClose: '戻る',
    studioSavedDraft: '✓ 下書きを保存しました！',
    studioVerifying: '⋯ 検証中…',
    studioBadgeNoHero: '✕ 歩行者なし',
    studioBadgeNoGoal: '✕ 駅なし',
    studioBadgeUnsolvable: '✕ 解なし',
    studioBadgeComplex: '⋯ 複雑すぎ',
    studioBadgeCheese: '⚠ 0折で解ける',
    studioBadgeOkFmt: (act) => `✓ ${act} 手`,
    studioBadgeProvenFmt: (act) => `✓ 実証 ${act} 手`,
    studioBadgeProvenTitle: 'プレイヤー自身の試遊クリアで証明済み（共有URLにルートを内蔵します）',
    studioBadgeApproxFmt: (act) => `✓ ~${act} 手`,
    studioBadgeApproxTitle: '解を発見（非常に複雑なため、さらに短い手順が存在する可能性があります）',
    studioSolutionPrefix: '参考手順：',
    studioDemoStepFmt: (cur, total, text) => `▶ 実演 (${cur}/${total})：${text}`,
    studioFmtStitch: (axis, start, end) => {
      const a = start + 1;
      const b = end;
      const range = a === b ? `${a}` : `${a}〜${b}`;
      return axis === 'x' ? `縦折り(${range}列)` : `横折り(${range}行)`;
    },
    studioFmtSnip: (axis, start, end) => {
      const a = start + 1;
      const b = end;
      const range = a === b ? `${a}` : `${a}〜${b}`;
      return axis === 'x' ? `縦折り解除(${range}列)` : `横折り解除(${range}行)`;
    },
    studioFmtSteps: (count) => `${count}歩進む`,
    studioErrNoCommuter: '先に歩行者を1〜2人配置してください！',
    studioErrNoGoal: '先に時計台駅 (X) を1つ以上配置してください！',
    studioErrInvalidEntTile: '建物・木障・踏切・断橋・運河・火災の上には配置できません！',
    studioErrUnsolvable: '解が見つかりませんでした。街区や糸の本数を調整してください。',
    studioErrTooComplex: '複雑すぎて検証がタイムアウトしました。少し簡略化してください。',
    studioCopiedFmt: (par) => `✓ 解あり検証済み（最善 ${par} 手）・共有URLをコピーしました！`,
    studioUrlReadyFmt: (par) => `✓ 解あり検証済み（最善 ${par} 手）・アドレスバーのURLを共有できます！`,
    studioCats: {
      all: 'すべて',
      terrain: '地形',
      mech: 'ギミック',
      entities: 'キャラ',
    },
    inspectTile: {
      wall: '建物：通行不可。ぶつかると反転します',
      pit: '断橋の坑：落ちると失敗。縫い目で折り畳んで渡りましょう',
      water: '運河：入ると失敗。火災の隣へ縫合すると瞬時に消火',
      fire: '街区火災：入ると失敗。隣の木製バリケードを焼き払います',
      timber: '木製バリケード：通行不可。火災を隣接させて焼き払いましょう',
      glide: '滑走路：連続する滑走路マスを一気に滑り抜け、出口直後のマスで停止（出口が塞がれていれば最後の滑走路マスで停止）',
      signal_green: '信号機（現在青）：次の一歩で赤（進入不可）に変化。折ると停止',
      signal_red: '信号機（現在赤）：次の一歩で青（通行可能）に変化。折ると停止',
      metro: '地下鉄駅 M：対の出口へワープ。対の駅を折ると路線閉鎖',
      switch: 'センサー：すべて踏むと踏切や施錠駅が開きます',
      gate: '踏切ゲート：全センサーが踏まれている間だけ開通します',
      goal: '時計台駅：全通勤者を導けばクリア',
      arrow: '方向標識：踏むと矢印の方向へ進行向きを変更',
      pile: '基礎鋼杭：縦横どちらも折れない固定マス',
      girder_x: '高架ビーム（縦固定）：縦折り不可・横折りは可能',
      girder_y: '高架ビーム（横固定）：横折り不可・縦折りは可能',
      commuter: '通勤者：一歩ごとに前進し時計台駅を目指します',
      crate: '貨物箱：1マス前へ押してセンサー固定や車止めに使えます',
      sweeper: '清掃車：無害な巡回ロボ。センサーを踏ませられます',
      van: '暴走配達車：ぶつかると失敗！折り目や箱で回避しましょう',
    },
    studioTools: {
      'tile:.': '道路',
      'tile:#': '建物',
      'tile:O': '断橋',
      'tile:~': '運河',
      'tile:F': '火災',
      'tile:B': '木障',
      'tile:=': '滑走路',
      'tile:signal': '信号↻',
      'tile:M': '地下鉄',
      'tile:S': 'センサー',
      'tile:G': '踏切',
      'tile:X': '駅',
      'tile:X_locked': '施錠駅',
      'tile:arrow': '標識↻',
      pile: '鋼杭',
      girder: '高架梁',
      'ent:commuter': '歩行者',
      'ent:crate': '貨物箱',
      'ent:sweeper': '清掃車',
      'ent:van': '配達車',
      'ent:clear': '消去',
    },
  },
};
