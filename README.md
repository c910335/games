# Games — Web Mini-Game Collection

個人網頁小遊戲倉庫，所有作品皆可直接於瀏覽器遊玩，並透過 GitHub Actions 自動建置並部署至 GitHub Pages。

- **線上遊玩（GitHub Pages）**：https://c910335.github.io/games/
- **Repository**：`git@github.com:c910335/games.git`

---

## 遊戲列表 / Games

| 遊戲 | 類型 | 技術 | 特色 | 連結 |
| --- | --- | --- | --- | --- |
| **餘燼騎士 / Ember Knight** | Low Poly 3D 類魂動作 | Three.js + Vite + Web Audio MIDI | 十王殿堂 10 隻獨立風格 Boss（含巨型 Boss、雙子 1v2、三階段與多血條復活）、翻滾無敵幀、盾牌彈反與致命一擊、演武場四模式練習、十王連戰、標準／苦難難度、完整手把支援、中／英／日三語 | [立即遊玩](https://c910335.github.io/games/ember-knight/) · [原始碼](./ember-knight/) |

*(後續新增的網頁小遊戲將陸續收錄於此倉庫，並自動出現在主頁與 GitHub Pages。)*

---

## 本機開發 / Local Development

### 1. 開發單一遊戲（以《餘燼騎士》為例）

```bash
cd ember-knight
npm install
npm run dev
```

### 2. 本機組裝完整 GitHub Pages 靜態站點

執行與 GitHub Actions 完全相同的建置腳本，將主頁與所有子遊戲一起打包至 `_site/`：

```bash
bash scripts/build-pages.sh
python3 -m http.server 8080 --directory _site
```

開啟 `http://127.0.0.1:8080/` 即可完整預覽遊戲主頁與 `./ember-knight/`。

---

## 如何新增下一款遊戲 / Adding a New Game

1. 在倉庫根目錄建立新資料夾（例如 `my-new-game/`）：
   - **Node / Vite 專案**：放置 `package.json` 並確保 `vite.config.js` 設定 `base: './'`、建置輸出至 `dist/`。
   - **純靜態 HTML 遊戲**：直接放置 `index.html` 與靜態資源。
2. 於根目錄 [index.html](./index.html) 與 [hub.js](./hub.js) 加入新遊戲卡片與多語系介紹。
3. 推送到 `main` 分支後，`.github/workflows/deploy-pages.yml` 會透過 [scripts/build-pages.sh](./scripts/build-pages.sh) 自動偵測並建置每個遊戲資料夾至 `_site/<game-slug>/` 並發佈到 GitHub Pages。

---

## GitHub Pages 自動部署設定

本倉庫已內建 [.github/workflows/deploy-pages.yml](./.github/workflows/deploy-pages.yml)，推送至 `main` 分支（或手動觸發 `workflow_dispatch`）即自動部署。

首次推送到 GitHub 後，請於 Repository 頁面確認一次設定：

1. 前往 **Settings → Pages**
2. 在 **Build and deployment → Source** 選擇 **GitHub Actions**
3. 等待 **Actions** 中的 `Deploy Games Hub to GitHub Pages` 執行完成，即可透過 `https://c910335.github.io/games/` 遊玩。

---

## 授權 / License

本專案採 [MIT License](./LICENSE) 授權。
