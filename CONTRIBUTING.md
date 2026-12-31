# Contributing & New Game Conventions

This document defines the conventions shared by all browser games in the **Games Archive** (`https://tatsujin.moe/games/`). Follow this guide whenever adding a new game or updating an existing one.

---

## 1. Directory Structure, Vite Build & GitHub Pages Deployment

- **Directory name**: Place each game in its own kebab-case directory at the repository root (`<slug>/`, e.g., `my-new-game/`).
- **`package.json`**: Use `"type": "module"` and provide `dev` (`vite --host`), `build` (`vite build`), and `preview` (`vite preview --host`) scripts outputting to `dist/`.
- **`vite.config.js`**:
  - Always set `base: './'` so assets resolve cleanly under `/games/<slug>/`.
  - If bundling Three.js (or another large vendor library), split it into its own chunk and raise the warning limit:
    ```js
    import { defineConfig } from 'vite';

    export default defineConfig({
      base: './',
      build: {
        chunkSizeWarningLimit: 650,
        rolldownOptions: {
          output: {
            codeSplitting: {
              groups: [{ name: 'three-vendor', test: /node_modules[\\/]three/ }],
            },
          },
        },
      },
    });
    ```
- **Git tracking**: Built game bundles (`<slug>/dist/`) are tracked in git; the assembled site directory (`_site/`) is gitignored.
- **Deploy script ([`scripts/build-pages.sh`](./scripts/build-pages.sh))**:
  - The script automatically builds every root subdirectory containing `package.json` (or copies static `index.html` games) into `_site/<slug>/`.
  - When adding a new game, also add two entries in `scripts/build-pages.sh`:
    1. In the `SITE_ORIGIN` OG/canonical rewrite block: `rewrite("<slug>/index.html", "<slug>");`
    2. In the final sanity-check block:
       ```bash
       test -f "${OUT_DIR}/<slug>/index.html"
       test -f "${OUT_DIR}/<slug>/og-<slug>.jpg"
       ```
  - If a game ships a standalone static subpage (e.g., `<slug>/<subpage>/`), also add `rewrite("<slug>/<subpage>/index.html", "<slug>/<subpage>");`, a corresponding `test -f` check, and exclude any build/sync scripts when copying into `_site/`.
  - Note: `scripts/build-pages.sh` runs `npm ci`, which clears `node_modules/.vite/deps`. If a Vite dev server is running in the background while you run `build-pages.sh`, restart the dev server with `--force` afterward.

---

## 2. SEO, Open Graph / Twitter Previews & Favicon

- **Required artwork**:
  - `<slug>/public/og-<slug>.jpg`: `1200×630` JPEG social preview card (copied into `dist/` by Vite).
  - `assets/<slug>-cover.webp`: `1280×720` WebP cover image for the Games Hub card.
  - `assets/og-<slug>.jpg`: `1200×630` JPEG mirror in root `assets/`.
- **`<head>` metadata**:
  - `<html lang="zh-Hant">` and `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />`.
  - `<meta name="theme-color" content="..." />` and an inline `data:image/svg+xml` favicon.
  - Complete `<meta name="description" ... />`, Open Graph tags (`<meta property="og:type" content="website" />`, `og:site_name="GAMES ARCHIVE"`, `og:locale="zh_TW"`, `og:title`, `og:description`, `og:image`, `og:image:type="image/jpeg"`, `og:image:width="1200"`, `og:image:height="630"`, `og:image:alt`), and Twitter card tags (`twitter:card="summary_large_image"`, `twitter:title`, `twitter:description`, `twitter:image`).
  - **Regex requirements for `scripts/build-pages.sh` (`SITE_ORIGIN` rewrite)**:
    - Keep self-closing `/>` with double quotes on `<meta name="theme-color" content="..." />` and `<meta property="og:type" content="website" />` so CI injects `<link rel="canonical">` and `<meta property="og:url">`.
    - Write `<meta property="og:image" content="./og-<slug>.jpg" />` and `<meta name="twitter:image" content="./og-<slug>.jpg" />` with double quotes in that exact attribute order (`property`/`name` before `content="./..."`) so CI rewrites relative `./` preview URLs to absolute URLs.

---

## 3. Tri-Lingual Localization & One-Way Language Fallback

All games and the Games Hub support three locales with identical language codes:
- `LANG_ORDER = ['zh-Hant', 'en', 'ja']`
- Display labels: `正體中文` / `English` / `日本語` (inline toggle buttons typically use `◈ 正體中文`, `◈ English`, `◈ 日本語`).

### Hierarchical Fallback & Write Isolation

Because the root website (`https://tatsujin.moe`), the Games Hub (`/games/`), and all games (`/games/<slug>/`) share the same origin, language preferences follow a strict **child-overrides-parent, one-way fallback** model:

| Surface | Read Priority (highest → lowest) | Write Target |
| --- | --- | --- |
| `https://tatsujin.moe` | `site-lang` → browser → `'en'` | `site-lang` only |
| Games Hub (`hub.js`) | `games_hub_lang_v1` → `site-lang` → browser → `'zh-Hant'` | `games_hub_lang_v1` only |
| Each Game (`<slug>/`) | `<snake_slug>_settings_v1.lang` → `games_hub_lang_v1` → `site-lang` → browser → `'zh-Hant'` | `<snake_slug>_settings_v1` only |

*(Here `<snake_slug>` converts hyphens in `<slug>` to underscores, e.g., `my-new-game` → `my_new_game_settings_v1`.)*

Mandatory implementation details:

1. **Never write parent keys**: A game must **never** call `localStorage.setItem` on `games_hub_lang_v1` or `site-lang`.
2. **Do not lock language on unrelated setting changes**: Track whether the player has explicitly chosen a language in this game (`hasExplicitLang` / `saveSettings(s, { persistLang: true })`). Only write `.lang` into `<snake_slug>_settings_v1` when the user actively switches language (button or `<select>`). Saving BGM/SFX/difficulty/graphics before any explicit language switch must omit `.lang` so the game keeps inheriting from the Hub and root site.
3. **Cross-tab & bfcache live sync**: Listen to `window`'s `storage` event (for `e.key === null`, `<snake_slug>_settings_v1`, `games_hub_lang_v1`, and `site-lang`) and `pageshow` (`if (e.persisted)`). Re-resolve preferred language and refresh the UI **without** writing back to `localStorage` and **without** stealing focus. Ensure every live screen (title, HUD, dialogs, and result/end screens) updates cleanly.
4. **Defensive parsing**:
   - Validate language values with `typeof val === 'string' && LANG_ORDER.includes(val)` — never truthy bracket lookups like `STRINGS[val]`, which accept `Object.prototype` keys (`toString`, `constructor`, `__proto__`).
   - Reset `hasExplicitLang = false` *before* parsing `<snake_slug>_settings_v1`, wrap `JSON.parse()` in its own inner `try/catch`, and guard `isPlainObject(parsed)` (`parsed !== null && typeof parsed === 'object' && !Array.isArray(parsed)`) so malformed or primitive JSON never breaks fallback or injects numeric keys.
   - Run `detectBrowserLang()` (`ja*` → `'ja'`, `en*` → `'en'`, else `'zh-Hant'`) outside the `localStorage` `try/catch` block so storage-restricted browsers (`SecurityError`) still respect `navigator.language`.
5. **DOM parity**: Always update `document.documentElement.lang` and `document.title` when switching locales, and keep static HTML fallback text in `<slug>/index.html` aligned with the `zh-Hant` dictionary.

---

## 4. Taiwanese Traditional Chinese (`zh-TW`) Terminology Guide

All player-facing `zh-Hant` copy (HTML metadata, HUD, menus, tutorials, changelogs, and Games Hub cards) must use idiomatic **Taiwanese Traditional Chinese** and stay consistent between the game itself and its Hub card.

| Preferred (`zh-TW`) | Avoid (Mainland / non-TW) | Notes |
| --- | --- | --- |
| `正體中文` | `繁體中文` | Language labels & documentation |
| `重設` | `重置` | Reset save / settings / level |
| `復原` | `撤銷` | Undo action |
| `點選` | `點擊` | Click / tap |
| `設定` | `配置` | Configuration / settings |
| `預設` | `默認` | Default |
| `本機` | `本地` | Local storage / drafts |
| `智慧` | `智能` | Smart hints / auto-sort |
| `改善` / `最佳化` | `優化` | Improve / optimize |
| `過關` | `通關` | Level / stage clear |
| `清單` | `列表` | List / ARIA labels |
| `方格` / `格子` | `地塊` | Grid cell / board tile |
| `捷運` | `地鐵` | Metro / subway |
| `宅配` | `快遞` | Delivery / courier vehicle |
| `手把` | `手柄` | Gamepad / controller |
| `滑鼠` | `鼠標` | Mouse |
| `無敵時間` | `無敵幀` | Roll / dodge invincibility window (avoid `幀` in player-facing copy) |
| `格擋` (Parry) / `防禦` (Block) | `彈反` / `盾反` | Follows official Taiwan Souls-like localization |
| `頓挫` / `停頓` | `卡頓` | Frame stutter / hitstop |
| `平滑漸變` / `銜接` | `過渡` | Visual / lighting animation transitions |
| `殘響` | `混響` | Audio reverb |
| `摺疊` / `打摺` | `折疊` / `打褶` | Paper / block folding |
| `檢視原始碼` | `查看源碼` | View source link |
| `產生` | `生成` | Generate puzzle / image |
| `定時紅綠燈` / `號誌` | `綠波` | Traffic signal mechanics |
| `若且唯若` / `決定性` / `端對端` / `可靠性` | `當且僅當` / `確定性` / `端到端` / `健全性` | Technical / mathematical docs |

**Explicitly allowed terms**: `開源` (open-source), and action-game timing terms `前搖` / `後搖`.

---

## 5. Persistence & Destructive Actions

- Name keys in snake_case as `<snake_slug>_<purpose>_v1` (replacing hyphens in `<slug>` with underscores — e.g., `my_new_game_settings_v1`, `my_new_game_progress_v1`).
- Guard all `localStorage` reads and writes with `try/catch`, clamping numeric ranges and validating enums on load.
- Any destructive action (resetting progress or clearing saves) must require **two-step confirmation** (e.g., armed button state or confirmation prompt).

---

## 6. Navigation, Native `<dialog>`, Changelog & Feedback Links

- **Back to Games Hub**: Provide a clear `<a href="../">` link (`返回遊戲倉庫` / `Games Archive` / `ゲーム倉庫へ戻る`) from the title/header bar and/or menu dialog footer.
- **Native `<dialog>`**:
  - Use `<dialog closedby="any">` paired with a light-dismiss fallback for browsers without `closedBy` support (`if (!('closedBy' in HTMLDialogElement.prototype))`).
  - Do **not** add redundant `role="dialog"` or `aria-modal="true"` when opening via `showModal()`, and use an `<h1>` heading referenced by `aria-labelledby`.
  - When triggering dialogs via Invoker Commands (`command="show-modal" commandfor="..."`), provide a click fallback guarded by `if (!('commandForElement' in HTMLButtonElement.prototype))`.
- **Tabbed Menu Dialog** (`role="tablist"` / `role="tab"` / `role="tabpanel"`):
  1. **Guide / Controls**: Clear instructions tailored to supported input methods (KB+M, gamepad, touch).
  2. **Settings**: Language `<select>`, BGM toggle + volume slider, SFX toggle + volume slider, reduced motion / shake toggle (defaulting to `window.matchMedia('(prefers-reduced-motion: reduce)').matches`), and Reset Progress (may live in the Settings tab or the title-screen progress bar, always with 2-step confirmation).
  3. **Changelog & Feedback Links**:
     - Version badge, ISO date (`<time datetime="YYYY-MM-DD">`), and tri-lingual release notes: keep **one independent change per bullet** (never merge unrelated items into a single bullet), maintain 1:1 bullet parity across `zh-Hant` / `en` / `ja`, and use plain/nominal style (`常体／体言止め`) consistently in Japanese bullets.
     - Standard project & feedback links (all external links with `target="_blank" rel="noopener noreferrer"`):
       - GitHub Repo: `https://github.com/c910335/games`
       - GitHub Issues: `https://github.com/c910335/games/issues`
       - Plurk: `https://www.plurk.com/c910335`
       - Instagram: `https://www.instagram.com/c910335/`
       - Threads: `https://www.threads.com/@c910335`

---

## 7. Multi-Input, Audio/Tab Lifecycle, Accessibility & Responsive QA

- **Input parity**: Support the input modes advertised on the Hub card (`鍵鼠`, `純鍵`, `純鼠`, `手把`, `手機`).
  - When supporting gamepads: auto-detect the first connected controller in any slot (do not hardcode slot `0`), reset button edge state on disconnect/slot switch to avoid stray inputs, and ensure open `<dialog>` menus are navigable by gamepad.
  - If a game is desktop/gamepad-only, show a concise notice on coarse-pointer touch devices.
- **Audio, tab visibility & focus**:
  - Listen to `document` `visibilitychange` to suspend/resume Web Audio cleanly, and clear any hold-to-repeat timers (`setInterval`/`setTimeout`) on `visibilitychange` and `window` `blur`.
  - Real-time action games should also clear held keys and synchronously set paused state when auto-pausing on `visibilitychange` or `window` `blur` (do not rely solely on an async `MutationObserver`).
  - When muting or setting audio volume to `0`, zero out both the dry bus and any parallel convolver/reverb wet send so reverb tails never leak.
- **Accessibility**: Semantic ARIA (`aria-label`, `aria-selected`, `aria-live="polite"`, `role="status"`), no nested interactive controls, and preserve keyboard focus when cycling inline toggles with `Enter`.
- **5-viewport QA**: Verify layouts across `1440×900`, `1024×768`, `768×1024`, `375×812`, and `320×568` in all 3 locales:
  - Zero horizontal overflow (`scrollWidth <= innerWidth`).
  - Zero unintended ellipsis truncation on headings, badges, or buttons.
  - Modal primary CTAs visible above the fold.
  - Zero `pageerror`, `console.error`, or `console.warn`.

---

## 8. Publishing Checklist (Games Hub & Docs)

Before committing a new game:
1. Build `<slug>/dist/` (`npm run build`) with zero errors or chunk-size warnings.
2. Add artwork: `<slug>/public/og-<slug>.jpg`, `assets/<slug>-cover.webp`, and `assets/og-<slug>.jpg` (and check whether the root `assets/og-games-hub.jpg` montage should be refreshed to reflect the updated catalog).
3. Update [`scripts/build-pages.sh`](./scripts/build-pages.sh) (`rewrite(...)` and `test -f` sanity checks).
4. Register the game on the Games Hub:
   - In [`index.html`](./index.html): update `<meta name="description">`, `og:description`, `og:image:alt`, `twitter:description`, and `#catalog-count`, then add a `<div class="card-slot"><article class="game-card game-card--featured" data-game="<slug>">` card with a direct-child `<img>` (`assets/<slug>-cover.webp`), genre/tech/input badges, `data-i18n` attributes, `進入遊戲 →`, and `檢視原始碼`.
   - In [`hub.js`](./hub.js): update `catalogCount`, add localized card copy and `<prefix>CoverAlt` across `zh-Hant` / `en` / `ja` (keeping `COPY['zh-Hant']` 100% identical to the static HTML in `index.html`), **and** wire `document.querySelector('[data-game="<slug>"] > img')` inside `applyLang()` so cover `alt` updates across locales.
5. Add a row to the **Games** table in [`README.md`](./README.md).
6. Run `SITE_ORIGIN=https://tatsujin.moe/games bash scripts/build-pages.sh`, verify `<link rel="canonical">`, `og:url`, and absolute `og:image`/`twitter:image` URLs in `_site/<slug>/index.html`, and preview `_site/` locally over HTTP to verify Hub ↔ game navigation, language fallback, and zero console errors.
