# Games — Web Mini-Game Collection

A personal collection of browser-playable web games, automatically built and deployed to GitHub Pages via GitHub Actions.

- **Play Online**: https://tatsujin.moe/games/
- **Repository**: `git@github.com:c910335/games.git`

---

## Games

| Game | Genre | Tech Stack | Highlights | Links |
| --- | --- | --- | --- | --- |
| **Ember Knight** (`餘燼騎士`) | Low Poly 3D Souls-like Action | Three.js + Vite + Web Audio MIDI | Ten Lords Pantheon (10 distinct bosses including Iron Colossus, 1v2 Twins, multi-bar & 3-phase lords), roll i-frames, shield parry & critical riposte, 4-mode Training Grounds, Ten Lords Boss Rush, Easy / Standard / Hard Mode, full gamepad support, and ZH-Hant / EN / JA localization | [Play Now](https://tatsujin.moe/games/ember-knight/) · [Source](./ember-knight/) |

*(Additional web games added to this repository will automatically appear on the arcade hub and deploy to GitHub Pages.)*

---

## Local Development

### 1. Run a Single Game (e.g., Ember Knight)

```bash
cd ember-knight
npm install
npm run dev
```

### 2. Assemble the Full GitHub Pages Site Locally

Run the same build script used by GitHub Actions to bundle the landing page and every game subdirectory into `_site/`:

```bash
bash scripts/build-pages.sh
python3 -m http.server 8080 --directory _site
```

Open `http://127.0.0.1:8080/` to preview the hub and `./ember-knight/`.

---

## Adding a New Game

1. Create a new directory at the repository root (e.g., `my-new-game/`):
   - **Node / Vite project**: Include `package.json`, set `base: './'` in `vite.config.js`, and output production files to `dist/`.
   - **Plain static HTML game**: Place `index.html` and static assets directly inside the folder.
2. Add a game card and localized metadata to [index.html](./index.html) and [hub.js](./hub.js).
3. Push to `main` — [.github/workflows/deploy-pages.yml](./.github/workflows/deploy-pages.yml) runs [scripts/build-pages.sh](./scripts/build-pages.sh) to automatically build and publish every game folder to `_site/<game-slug>/`.

---

## Deployment

This repository deploys automatically via [.github/workflows/deploy-pages.yml](./.github/workflows/deploy-pages.yml) on every push to `main` (or manual `workflow_dispatch`):

- **Live Hub**: https://tatsujin.moe/games/
- **Pages Source**: **Settings → Pages → Build and deployment → Source: GitHub Actions**

---

## License

Released under the [MIT License](./LICENSE).
