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

# 3. Sanity-check generated output
test -f "${OUT_DIR}/index.html"
test -f "${OUT_DIR}/ember-knight/index.html"
echo "==> GitHub Pages artifact ready at ${OUT_DIR}"
