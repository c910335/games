#!/usr/bin/env bash
set -euo pipefail
shopt -s nullglob

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_DIR="${ROOT_DIR}/_site"

rm -rf "${OUT_DIR}"
mkdir -p "${OUT_DIR}"

# 1. Copy root Games Hub static files
cp "${ROOT_DIR}/index.html" "${OUT_DIR}/index.html"
cp "${ROOT_DIR}/styles.css" "${OUT_DIR}/styles.css"
cp "${ROOT_DIR}/hub.js" "${OUT_DIR}/hub.js"
if [ -d "${ROOT_DIR}/assets" ]; then
  cp -R "${ROOT_DIR}/assets" "${OUT_DIR}/assets"
fi
touch "${OUT_DIR}/.nojekyll"

# 2. Auto-build and publish every game subdirectory
for dir in "${ROOT_DIR}"/*/; do
  name="$(basename "${dir}")"
  case "${name}" in
    _site|assets|scripts|node_modules|.git|.github) continue ;;
  esac

  if [ -f "${dir}package.json" ]; then
    echo "==> Building Node/Vite game: ${name}"
    (
      cd "${dir}"
      if [ -f package-lock.json ]; then
        npm ci
      else
        npm install
      fi
      npm run build
    )
    if [ ! -d "${dir}dist" ]; then
      echo "ERROR: ${name} build did not produce dist/" >&2
      exit 1
    fi
    mkdir -p "${OUT_DIR}/${name}"
    cp -R "${dir}dist/." "${OUT_DIR}/${name}/"
  elif [ -f "${dir}index.html" ]; then
    echo "==> Copying static HTML game: ${name}"
    mkdir -p "${OUT_DIR}/${name}"
    tar \
      --exclude='.git' \
      --exclude='node_modules' \
      --exclude='.vite' \
      --exclude='.DS_Store' \
      -C "${dir}" -cf - . | tar -C "${OUT_DIR}/${name}" -xf -
  fi
done

# 2b. Verify & publish Cityseam static complexity proof page (SSOT synced from cityseam/docs/*.md)
if [ -d "${ROOT_DIR}/cityseam/proof" ]; then
  echo "==> Verifying & publishing Cityseam complexity proof page"
  if [ -f "${ROOT_DIR}/cityseam/proof/sync-from-docs.mjs" ]; then
    node "${ROOT_DIR}/cityseam/proof/sync-from-docs.mjs" --check
  fi
  mkdir -p "${OUT_DIR}/cityseam/proof"
  tar \
    --exclude='sync-from-docs.mjs' \
    --exclude='.DS_Store' \
    -C "${ROOT_DIR}/cityseam/proof" -cf - . | tar -C "${OUT_DIR}/cityseam/proof" -xf -
fi

# 3. Optional absolute OG/canonical URL injection when SITE_ORIGIN is set
#    (e.g. SITE_ORIGIN="https://tatsujin.moe/games" in GitHub Pages CI, or your own server URL).
#    When unset, HTML keeps portable relative og:image URLs (./og-cityseam.jpg, ./assets/og-games-hub.jpg).
if [ -n "${SITE_ORIGIN:-}" ]; then
  BASE_URL="${SITE_ORIGIN%/}"
  echo "==> Rewriting OG preview URLs for origin: ${BASE_URL}"
  node -e '
    const fs = require("fs");
    const path = require("path");
    const outDir = process.argv[1];
    const base = process.argv[2];
    const rewrite = (relHtml, subPath) => {
      const file = path.join(outDir, relHtml);
      if (!fs.existsSync(file)) return;
      let html = fs.readFileSync(file, "utf8");
      const pageUrl = subPath ? `${base}/${subPath}/` : `${base}/`;
      const imgPrefix = subPath ? `${base}/${subPath}/` : `${base}/`;
      html = html.replace(
        /(<meta\s+(?:property="og:image"|name="twitter:image")\s+content=")\.\/([^"]+")/g,
        `$1${imgPrefix}$2`
      );
      if (!html.includes("rel=\"canonical\"")) {
        html = html.replace(
          /(<meta\s+name="theme-color"[^>]*\/>)/,
          `$1\n    <link rel="canonical" href="${pageUrl}" />`
        );
      }
      if (!html.includes("property=\"og:url\"")) {
        html = html.replace(
          /(<meta\s+property="og:type"[^>]*\/>)/,
          `$1\n    <meta property="og:url" content="${pageUrl}" />`
        );
      }
      fs.writeFileSync(file, html);
    };
    rewrite("index.html", "");
    rewrite("ember-knight/index.html", "ember-knight");
    rewrite("cityseam/index.html", "cityseam");
    rewrite("cityseam/proof/index.html", "cityseam/proof");
    rewrite("railburst/index.html", "railburst");
  ' "${OUT_DIR}" "${BASE_URL}"
fi

# 4. Sanity-check generated output
test -f "${OUT_DIR}/index.html"
test -f "${OUT_DIR}/ember-knight/index.html"
test -f "${OUT_DIR}/ember-knight/og-ember-knight.jpg"
test -f "${OUT_DIR}/cityseam/index.html"
test -f "${OUT_DIR}/cityseam/og-cityseam.jpg"
test -f "${OUT_DIR}/cityseam/proof/index.html"
test -f "${OUT_DIR}/cityseam/proof/assets/og-cityseam-proof.png"
test ! -e "${OUT_DIR}/cityseam/proof/sync-from-docs.mjs"
test -f "${OUT_DIR}/railburst/index.html"
test -f "${OUT_DIR}/railburst/og-railburst.jpg"
echo "==> GitHub Pages artifact ready at ${OUT_DIR}"
