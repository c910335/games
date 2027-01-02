# Games — Web Mini-Game Collection

A personal collection of browser-playable web games, automatically built and deployed to GitHub Pages via GitHub Actions.

- **Play Online**: https://tatsujin.moe/games/
- **Repository**: `git@github.com:c910335/games.git`

---

## Games

| Game | Genre | Tech Stack | Highlights | Links |
| --- | --- | --- | --- | --- |
| **Ember Knight** (`餘燼騎士`) | Low Poly 3D Souls-like Action | Three.js + Vite + Web Audio MIDI | Ten Lords Pantheon (10 distinct bosses including Iron Colossus, 1v2 Twins, multi-bar & 3-phase lords), roll i-frames, shield parry & critical riposte, 4-mode Training Grounds, Ten Lords Boss Rush, 4 independent difficulty save slots (Easy / Standard / Hard / unlockable Nightmare), keyboard-only, KB+M & full gamepad support, and ZH-Hant / EN / JA localization | [Play Now](https://tatsujin.moe/games/ember-knight/) · [Source](./ember-knight/) |
| **Cityseam** (`城市縫合` / `街縫い`) | 3D Miniature City Folding Puzzle | Three.js + Vite + Web Audio | Zero-reflex original spatial puzzle on an architect's paper-and-wood miniature city diorama: fold 1–2 city blocks into stitched seams to bridge broken roads while freezing time inside; 5 architectural city districts (30 Dual-Par verified levels up to 9×6 featuring Timed Traffic Signals, Paired Metro Stations with fold-to-bypass, Moving Walkways, pushable Cargo Crates, Elevated Rail Girders, Twin Commuters, 2-thread cross-folds & Ch.5 pre-folded legacy blueprints), seeded Daily District mode, 2× Victory Replay, 3-tier de-spoilered smart hints, live 3D WYSIWYG City Studio (up to 10×8, 1–3 threads, non-destructive resize, Undo/Redo, Web Worker verifier, pre-folded seams & URL sharing), lookahead 5-district BGM + mobile haptics, KB+M / Gamepad / Mobile pinch-zoom support, and ZH-Hant / EN / JA localization | [Play Now](https://tatsujin.moe/games/cityseam/) · [Source](./cityseam/) · [Complexity Proof](https://tatsujin.moe/games/cityseam/proof/) ([ZH](./cityseam/docs/PSPACE_PROOF.md) / [EN](./cityseam/docs/PSPACE_PROOF_EN.md)) |
| **Railburst** (`無盡破關列車` / `無尽突破トレイン`) | 3D Auto-Train Roguelite Builder | Three.js + Vite + Web Audio | Zero-reflex 3D miniature steam-train roguelite builder with bespoke riveted brass & Edmondson ticket UI: automatically barrel through 5 enemy types (Gates with 4 archetypes, Rival Trains, Sky Raiders, Track Colossi & Golden Loot Cars) across 18 dynamic scenic rail biomes & endless prismatic realms with 360° horizon panoramas, bridges, viaducts, underpasses, and mountain/aquarium tunnels; draft 1 of 3 cars across 18 distinct synergy types with 3 Train Set Synergies, drag 3D cars or yard cards to reorder live & merge into Lv.2 Silver / Lv.3 Golden Aces (up to 24 cars + auto-supply + dynamic Auto-Align & Auto-Merge toggles), ignite Steam Overdrive Fever & steer 3D diverging Y-junction Boss Track Forks, unlock 4 overclockable 3D locomotives, 10 Depot upgrades (6 endless overclock nodes), 3D Studio Portrait Codex + 52 Milestones, procedural BGM & SFX with volume sliders + reduced-motion support, Mouse / Touch / KB / Gamepad support, and ZH-Hant / EN / JA localization | [Play Now](https://tatsujin.moe/games/railburst/) · [Source](./railburst/) |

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

See [`CONTRIBUTING.md`](./CONTRIBUTING.md) for the full set of repository conventions (Vite/OG setup, tri-lingual one-way language fallback, `zh-TW` terminology, `<dialog>`/changelog/feedback links, input/lifecycle/RWD QA, and Hub registration).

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
