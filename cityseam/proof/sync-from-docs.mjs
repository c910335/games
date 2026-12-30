#!/usr/bin/env node
/**
 * Single-Source-of-Truth generator for Cityseam Complexity Proof webpage.
 * Reads cityseam/docs/PSPACE_PROOF.md & PSPACE_PROOF_EN.md and regenerates
 * cityseam/proof/index.html deterministically (zero external dependencies).
 *
 * Usage: node cityseam/proof/sync-from-docs.mjs
 *        node cityseam/proof/sync-from-docs.mjs --check   (exits 1 if out of sync)
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROOF_DIR = __dirname;
const CITYSEAM_DIR = path.resolve(PROOF_DIR, '..');
const DOCS_DIR = path.join(CITYSEAM_DIR, 'docs');
const ASSETS_DIR = path.join(PROOF_DIR, 'assets');

function escHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escAttr(s) {
  return escHtml(s).replace(/"/g, '&quot;');
}

function pngDims(fname) {
  const buf = fs.readFileSync(path.join(ASSETS_DIR, fname));
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

function inlineMd(text, fnCtx = null) {
  const tokens = [];
  const store = (rendered) => {
    const idx = tokens.length;
    tokens.push(rendered);
    return `\u0000TOK${idx}\u0000`;
  };

  // 0. GitHub backtick-delimited inline math $`...`$ (MUST run before inline code `...`)
  text = text.replace(/\$`([^`\n]+)`\$/g, (_, expr) => store(escHtml(`$${expr}$`)));

  // 1. Inline code (CommonMark precedence)
  text = text.replace(/`([^`]+)`/g, (_, code) => store(`<code>${escHtml(code)}</code>`));

  // 2. Display & inline KaTeX math spans (HTML-escape < > & inside math)
  text = text.replace(/\$\$[^$]+?\$\$|(?<!\$)\$(?!\$)[^$\n]+?(?<!\$)\$(?!\$)/g, (m) => store(escHtml(m)));

  // 3. Email autolinks <user@host>
  text = text.replace(/<([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})>/g, (_, em) =>
    store(`<a href="mailto:${escAttr(em)}">${escHtml(em)}</a>`)
  );

  // 4. Markdown links [label](url)
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const attrs = url.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : '';
    return store(`<a href="${escAttr(url)}"${attrs}>${inlineMd(label, fnCtx)}</a>`);
  });

  // 5. Bare https:// URLs
  text = text.replace(/https:\/\/[^\s<>\u3000\uff0c\u3002\uff1b]+/g, (raw) => {
    let url = raw;
    let trail = '';
    while (url && '.,;:)'.includes(url[url.length - 1])) {
      trail = url[url.length - 1] + trail;
      url = url.slice(0, -1);
    }
    return store(`<a href="${escAttr(url)}" target="_blank" rel="noopener noreferrer">${escHtml(url)}</a>`) + trail;
  });

  // 5.5. GFM footnote references [^id] (after math/code/links protection)
  if (fnCtx && fnCtx.defs.size > 0) {
    text = text.replace(/\[\^([A-Za-z0-9_-]+)\]/g, (m, id) => {
      if (!fnCtx.defs.has(id)) return m;
      let num = fnCtx.nums.get(id);
      if (!num) {
        num = fnCtx.order.length + 1;
        fnCtx.nums.set(id, num);
        fnCtx.order.push(id);
      }
      const seen = (fnCtx.refCounts.get(id) || 0) + 1;
      fnCtx.refCounts.set(id, seen);
      const refId = seen === 1 ? `${fnCtx.prefix}-fnref-${id}` : `${fnCtx.prefix}-fnref-${id}-${seen}`;
      const ariaLbl = fnCtx.isZh ? `註腳 ${num}` : `Footnote ${num}`;
      return store(
        `<sup class="fn-ref"><a id="${escAttr(refId)}" href="#${escAttr(fnCtx.prefix)}-fn-${escAttr(id)}" aria-label="${escAttr(ariaLbl)}">${num}</a></sup>`
      );
    });
  }

  // 6. Escape remaining raw HTML
  text = escHtml(text);

  // 7. Bold & italic
  text = text.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  text = text.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');

  // 8. Restore protected tokens (use replacer function so $& / $$ inside math are never interpreted!)
  for (let i = 0; i < tokens.length; i++) {
    text = text.replace(`\u0000TOK${i}\u0000`, () => tokens[i]);
  }
  return text;
}

function cleanTocLabel(raw) {
  let s = raw.trim().replace(/\$`([^`\n]+)`\$/g, (_, expr) => `$${expr}$`);
  const repls = [
    ['$\\text{CITYSEAM-SOLVABILITY} \\in \\text{PSPACE}$', 'CITYSEAM-SOLVABILITY ∈ PSPACE'],
    ['$\\in \\mathbf{P}$', '∈ P'],
    ['$\\mathbf{P}$', 'P'],
    ['$\\mathbf{NP\\text{-}complete}$', 'NP-complete'],
    ['$\\mathbf{PSPACE\\text{-}complete}$', 'PSPACE-complete'],
    ['$S = 1$', 'S = 1'],
    ['$S$', 'S'],
    ['$7 \\times 6$', '7×6'],
    ['`M`', 'M'],
    ['`EDGE(e)`', 'EDGE(e)'],
  ];
  for (const [a, b] of repls) s = s.replaceAll(a, b);
  return s.replaceAll('`', '').replaceAll('$', '');
}

function mdToArticleHtml(mdText, langPrefix, parentFnCtx = null) {
  const isZh = langPrefix === 'zh' || langPrefix.startsWith('zh_');
  const rawLines = mdText.replace(/\r\n/g, '\n').split('\n');
  let fnCtx = parentFnCtx;
  let lines = rawLines;

  if (!fnCtx) {
    const defs = new Map();
    const kept = [];
    let inFence = false;
    for (let k = 0; k < rawLines.length; k++) {
      const ln = rawLines[k];
      if (ln.trim().startsWith('```')) {
        inFence = !inFence;
        kept.push(ln);
        continue;
      }
      if (!inFence) {
        const fm = ln.match(/^\[\^([A-Za-z0-9_-]+)\]:\s*(.*)$/);
        if (fm) {
          const id = fm[1];
          const parts = [fm[2].trim()];
          while (k + 1 < rawLines.length && /^(?: {2,}|\t)\S/.test(rawLines[k + 1])) {
            parts.push(rawLines[++k].trim());
          }
          defs.set(id, parts.join(' '));
          continue;
        }
      }
      kept.push(ln);
    }
    lines = kept;
    fnCtx = {
      defs,
      order: [],
      nums: new Map(),
      refCounts: new Map(),
      prefix: langPrefix,
      isZh,
    };
  }

  const out = [];
  let i = 0;
  const n = lines.length;
  let hCounter = 0;

  const nextId = (tag) => `${langPrefix}-${tag}-${++hCounter}`;
  const indentOf = (ln) => ln.length - ln.trimStart().length;

  function renderTable(tLines) {
    const splitRow = (r) => r.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    const headers = splitRow(tLines[0]);
    const rows = tLines.slice(2).map(splitRow);
    const thead = headers.map((h) => `<th>${inlineMd(h, fnCtx)}</th>`).join('');
    const tbody = rows
      .map((row) => `<tr>${row.map((c) => `<td>${inlineMd(c, fnCtx)}</td>`).join('')}</tr>`)
      .join('\n');
    return (
      `<div class="table-scroll">\n<table>\n<thead><tr>${thead}</tr></thead>\n<tbody>\n${tbody}\n</tbody>\n</table>\n</div>`
    );
  }

  function parseList(startIdx, baseIndent) {
    let idx = startIdx;
    const m0 = lines[idx].match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    const isOl = /^\d+\.$/.test(m0[2]);
    const tag = isOl ? 'ol' : 'ul';
    const items = [];

    while (idx < n) {
      const line = lines[idx];
      if (!line.trim()) {
        let j = idx + 1;
        while (j < n && !lines[j].trim()) j++;
        if (j < n) {
          const mNext = lines[j].match(/^(\s*)([-*]|\d+\.)\s+/);
          if (mNext && mNext[1].length === baseIndent && /^\d+\.$/.test(mNext[2]) === isOl) {
            idx = j;
            continue;
          }
          if (indentOf(lines[j]) > baseIndent && !lines[j].trimStart().startsWith('#')) {
            idx = j;
            if (items.length) {
              if (lines[idx].trim().startsWith('```')) {
                const code = [];
                idx++;
                while (idx < n && !lines[idx].trim().startsWith('```')) code.push(lines[idx++]);
                if (idx < n) idx++;
                items[items.length - 1] += `\n<pre><code>${escHtml(code.join('\n'))}</code></pre>`;
                continue;
              }
              items[items.length - 1] += `\n<p>${inlineMd(lines[idx].trim(), fnCtx)}</p>`;
              idx++;
              continue;
            }
          }
        }
        break;
      }

      const m = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
      if (m && m[1].length === baseIndent && /^\d+\.$/.test(m[2]) === isOl) {
        let buf = inlineMd(m[3].trim(), fnCtx);
        idx++;
        while (idx < n) {
          if (!lines[idx].trim()) {
            let j = idx + 1;
            while (j < n && !lines[j].trim()) j++;
            if (j < n && indentOf(lines[j]) > baseIndent) {
              idx = j;
              continue;
            }
            break;
          }
          const subInd = indentOf(lines[idx]);
          if (subInd <= baseIndent) break;
          if (lines[idx].trim().startsWith('```')) {
            const langTag = lines[idx].trim().slice(3).trim().toLowerCase();
            const code = [];
            idx++;
            while (idx < n && !lines[idx].trim().startsWith('```')) code.push(lines[idx++]);
            if (idx < n) idx++;
            const nonEmpty = code.filter((l) => l.trim());
            const minPad = nonEmpty.length ? Math.min(...nonEmpty.map(indentOf)) : 0;
            const dedented = code.map((l) => (l.length >= minPad ? l.slice(minPad) : l)).join('\n');
            if (langTag === 'math') {
              buf += `\n<p class="math-display">${escHtml(`$$\n${dedented}\n$$`)}</p>`;
            } else {
              buf += `\n<pre><code>${escHtml(dedented)}</code></pre>`;
            }
          } else if (lines[idx].trim().startsWith('$$')) {
            buf += `\n<p class="math-display">${inlineMd(lines[idx].trim(), fnCtx)}</p>`;
            idx++;
          } else if (/^\$`\\displaystyle\s+([^`\n]+)`\$$/.test(lines[idx].trim())) {
            const mDisp = lines[idx].trim().match(/^\$`\\displaystyle\s+([^`\n]+)`\$$/);
            buf += `\n<p class="math-display">${escHtml(`$$${mDisp[1]}$$`)}</p>`;
            idx++;
          } else if (/^(\s*)([-*]|\d+\.)\s+/.test(lines[idx])) {
            const sub = parseList(idx, subInd);
            buf += '\n' + sub.html;
            idx = sub.nextIdx;
          } else if (lines[idx].trim().startsWith('|')) {
            const tLines = [];
            while (idx < n && lines[idx].trim().startsWith('|')) tLines.push(lines[idx++].trim());
            if (tLines.length >= 2) {
              buf += '\n' + renderTable(tLines);
            }
          } else {
            buf += `\n<p>${inlineMd(lines[idx].trim(), fnCtx)}</p>`;
            idx++;
          }
        }
        items.push(buf);
      } else {
        break;
      }
    }

    return {
      html: `<${tag}>\n${items.map((it) => `<li>${it}</li>`).join('\n')}\n</${tag}>`,
      nextIdx: idx,
    };
  }

  while (i < n) {
    const line = lines[i];
    const stripped = line.trim();
    if (!stripped) {
      i++;
      continue;
    }
    if (stripped === '---') {
      out.push('<hr />');
      i++;
      continue;
    }

    const hm = stripped.match(/^(#{1,4})\s+(.*)$/);
    if (hm) {
      const lvl = hm[1].length;
      const rawH = hm[2].trim();
      if (lvl === 1) {
        out.push(`<h1>${inlineMd(rawH, fnCtx)}</h1>`);
      } else if (lvl === 2 || lvl === 3) {
        const hid = nextId(`h${lvl}`);
        out.push(`<h${lvl} id="${hid}" data-toc-label="${escAttr(cleanTocLabel(rawH))}">${inlineMd(rawH, fnCtx)}</h${lvl}>`);
      } else {
        out.push(`<h${lvl}>${inlineMd(rawH, fnCtx)}</h${lvl}>`);
      }
      i++;
      continue;
    }

    if (stripped.startsWith('**作者**：') || stripped.startsWith('**Author**:')) {
      out.push(`<p class="paper-author">${inlineMd(stripped, fnCtx)}</p>`);
      i++;
      continue;
    }

    if (stripped.startsWith('>')) {
      const bq = [];
      while (i < n && lines[i].trim().startsWith('>')) {
        bq.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      const isImportant = bq.length > 0 && bq[0].trim() === '[!IMPORTANT]';
      const body = isImportant ? bq.slice(1) : bq;
      const cls = isImportant ? 'callout-important' : 'theorem-box';
      out.push(`<div class="${cls}">\n${mdToArticleHtml(body.join('\n'), `${langPrefix}_bq`, fnCtx)}\n</div>`);
      continue;
    }

    if (stripped.startsWith('```')) {
      const langTag = stripped.slice(3).trim().toLowerCase();
      const code = [];
      i++;
      while (i < n && !lines[i].trim().startsWith('```')) code.push(lines[i++]);
      if (i < n) i++;
      if (langTag === 'math') {
        out.push(`<p class="math-display">${escHtml(`$$\n${code.join('\n')}\n$$`)}</p>`);
      } else if (langTag === 'mermaid') {
        const fname = isZh ? 'fig_wiring.png' : 'fig_wiring_en.png';
        const { w, h } = pngDims(fname);
        const cap = isZh
          ? 'NCL 頂點接線與主迴廊架構圖（第 3.4 節：所有非勝利釋放與入站通道皆安全匯回主迴廊）'
          : 'NCL Vertex Wiring & Hallway Loop Architecture (Section 3.4: all non-goal lanes merge back to the Hallway Loop)';
        const zoomLbl = isZh ? '點選放大' : 'Click to zoom';
        out.push(
          `<figure class="paper-figure">\n` +
            `  <button type="button" class="fig-zoom-btn" aria-label="${escAttr(cap)}">\n` +
            `    <img src="./assets/${fname}" alt="${escAttr(cap)}" width="${w}" height="${h}" decoding="async" />\n` +
            `    <span class="fig-zoom-hint" aria-hidden="true">${zoomLbl}</span>\n` +
            `  </button>\n` +
            `  <figcaption>${escHtml(cap)}</figcaption>\n` +
            `</figure>`
        );
      } else {
        out.push(`<pre><code>${escHtml(code.join('\n'))}</code></pre>`);
      }
      continue;
    }

    const im = stripped.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (im) {
      const cap = im[1];
      const fname = path.basename(im[2]);
      const { w, h } = pngDims(fname);
      const zoomLbl = isZh ? '點選放大' : 'Click to zoom';
      out.push(
        `<figure class="paper-figure">\n` +
          `  <button type="button" class="fig-zoom-btn" aria-label="${escAttr(cap)}">\n` +
          `    <img src="./assets/${fname}" alt="${escAttr(cap)}" width="${w}" height="${h}" decoding="async" />\n` +
          `    <span class="fig-zoom-hint" aria-hidden="true">${zoomLbl}</span>\n` +
          `  </button>\n` +
          `  <figcaption>${escHtml(cap)}</figcaption>\n` +
          `</figure>`
      );
      i++;
      continue;
    }

    if (stripped.startsWith('|')) {
      const tLines = [];
      while (i < n && lines[i].trim().startsWith('|')) tLines.push(lines[i++].trim());
      if (tLines.length >= 2) {
        out.push(renderTable(tLines));
      }
      continue;
    }

    if (stripped.startsWith('$$')) {
      out.push(`<p class="math-display">${inlineMd(stripped, fnCtx)}</p>`);
      i++;
      continue;
    }

    const lm = line.match(/^(\s*)([-*]|\d+\.)\s+/);
    if (lm) {
      const res = parseList(i, lm[1].length);
      out.push(res.html);
      i = res.nextIdx;
      continue;
    }

    const pLines = [];
    while (i < n && lines[i].trim()) {
      const s = lines[i].trim();
      if (/^(#|>|\||```|\$\$|!\[)/.test(s) || s === '---' || /^(\s*)([-*]|\d+\.)\s+/.test(lines[i])) break;
      pLines.push(s);
      i++;
    }
    out.push(`<p>${inlineMd(pLines.join(' '), fnCtx)}</p>`);
  }

  if (!parentFnCtx && fnCtx.order.length > 0) {
    const fnHeading = isZh ? '註腳' : 'Footnotes';
    const backLbl = isZh ? '返回正文' : 'Back to content';
    const itemsHtml = fnCtx.order
      .map((id) => {
        const bodyHtml = inlineMd(fnCtx.defs.get(id), null);
        return (
          `<li id="${escAttr(langPrefix)}-fn-${escAttr(id)}">` +
          `${bodyHtml} ` +
          `<a class="fn-backref" href="#${escAttr(langPrefix)}-fnref-${escAttr(id)}" aria-label="${escAttr(backLbl)}" title="${escAttr(backLbl)}">↩</a>` +
          `</li>`
        );
      })
      .join('\n');
    out.push(
      `<section class="footnotes" aria-labelledby="${escAttr(langPrefix)}-fn-label">\n` +
        `<p class="footnotes-heading" id="${escAttr(langPrefix)}-fn-label">${escHtml(fnHeading)}</p>\n` +
        `<ol>\n${itemsHtml}\n</ol>\n` +
        `</section>`
    );
  }

  return out.join('\n');
}

function generateHtml() {
  const zhMd = fs.readFileSync(path.join(DOCS_DIR, 'PSPACE_PROOF.md'), 'utf8');
  const enMd = fs.readFileSync(path.join(DOCS_DIR, 'PSPACE_PROOF_EN.md'), 'utf8');
  const zhHtml = mdToArticleHtml(zhMd, 'zh');
  const enHtml = mdToArticleHtml(enMd, 'en');

  return `<!doctype html>
<html lang="zh-Hant">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>城市縫合 Cityseam — 盤面可解性之 PSPACE-Completeness 證明</title>
    <meta
      name="description"
      content="《城市縫合 Cityseam》推廣至任意 W × H 盤面的五個核心機制片段計算複雜度分層證明（P / NP-complete / PSPACE-complete），含中英雙語全文、原創化約圖解與公開重現驗證套件。"
    />
    <meta name="theme-color" content="#d99a32" />
    <link
      rel="icon"
      type="image/svg+xml"
      href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect x='6' y='6' width='52' height='52' rx='10' fill='%232e261f' stroke='%23e8b954' stroke-width='4'/%3E%3Crect x='14' y='28' width='12' height='22' rx='2' fill='%23efe5d1'/%3E%3Crect x='38' y='18' width='12' height='32' rx='2' fill='%23efe5d1'/%3E%3Cpath d='M32 12 L32 52' stroke='%23ffe074' stroke-width='4' stroke-dasharray='5 4' stroke-linecap='round'/%3E%3Ccircle cx='32' cy='32' r='4.5' fill='%23e05a46'/%3E%3C/svg%3E"
    />
    <!-- Open Graph / Social Link Preview -->
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="GAMES ARCHIVE" />
    <meta property="og:locale" content="zh_TW" />
    <meta property="og:title" content="城市縫合 Cityseam — 盤面可解性之 PSPACE-Completeness 證明" />
    <meta
      property="og:description"
      content="刻畫《城市縫合 Cityseam》一般化盤面五個核心機制片段之計算複雜度分層（P / NP-complete / PSPACE-complete）：單縫線推箱 PSPACE-complete（NCL）、多站捷運與水火木障 NP-complete、純靜態與固定站數捷運屬於 P。"
    />
    <meta property="og:image" content="./assets/og-cityseam-proof.png" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="城市縫合 Cityseam 盤面可解性之 PSPACE-Completeness 與核心機制複雜度分層證明" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="城市縫合 Cityseam — 盤面可解性之 PSPACE-Completeness 證明" />
    <meta
      name="twitter:description"
      content="刻畫《城市縫合 Cityseam》一般化盤面五個核心機制片段之 P / NP-complete / PSPACE-complete 計算複雜度分層（中英雙語論文、向量圖解與重現驗證套件）。"
    />
    <meta name="twitter:image" content="./assets/og-cityseam-proof.png" />

    <!-- Fonts & KaTeX -->
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@400;600;700;800&family=Noto+Serif+TC:wght@700;800&display=swap"
    />
    <link
      rel="stylesheet"
      href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css"
      crossorigin="anonymous"
    />
    <link rel="stylesheet" href="./proof.css" />
    <script
      defer
      src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"
      crossorigin="anonymous"
    ></script>
    <script
      defer
      src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"
      crossorigin="anonymous"
    ></script>
    <script type="module" src="./proof.js"></script>
  </head>
  <body>
    <a id="skip-link" class="skip-link" href="#paper-main">跳至正文</a>

    <header class="topbar">
      <div class="topbar-inner">
        <div class="topbar-left">
          <a id="link-back-game" class="nav-btn nav-btn--primary" href="../">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M19 12H5" />
              <path d="m12 19-7-7 7-7" />
            </svg>
            <span id="lbl-back-game">回到《城市縫合》</span>
          </a>
        </div>

        <div class="topbar-actions">
          <div class="lang-switch" role="group" aria-label="Language">
            <button type="button" id="btn-lang-zh" class="lang-btn" aria-pressed="true">正體中文</button>
            <button type="button" id="btn-lang-en" class="lang-btn" aria-pressed="false">English</button>
          </div>
          <button type="button" id="btn-print" class="nav-btn">
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <polyline points="6 9 6 2 18 2 18 9" />
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
              <rect x="6" y="14" width="12" height="8" />
            </svg>
            <span id="lbl-print">列印 / PDF</span>
          </button>
          <a
            id="link-github-md"
            class="nav-btn"
            href="https://github.com/c910335/games/blob/main/cityseam/docs/PSPACE_PROOF.md"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
            <span id="lbl-github-md">GitHub 原檔</span>
          </a>
        </div>
      </div>
    </header>

    <div class="page-shell">
      <aside class="toc-sidebar" aria-labelledby="lbl-toc-desktop">
        <p id="lbl-toc-desktop" class="toc-title">章節目錄</p>
        <nav aria-label="Table of contents">
          <ul id="toc-desktop-list" class="toc-list"></ul>
        </nav>
      </aside>

      <main id="paper-main" class="paper-column">
        <details id="toc-mobile" class="toc-mobile">
          <summary><span id="lbl-toc-mobile">展開章節目錄</span></summary>
          <nav aria-label="Mobile table of contents">
            <ul id="toc-mobile-list" class="toc-list"></ul>
          </nav>
        </details>

        <div class="paper-sheet">
          <article id="paper-zh" class="paper-article" lang="zh-Hant">
${zhHtml}
          </article>

          <article id="paper-en" class="paper-article" lang="en" hidden>
${enHtml}
          </article>

          <footer class="paper-footer">
            <p id="lbl-footer-note" class="paper-footer-note">Tatsujin Chin · 城市縫合 Cityseam 計算複雜度完整證明</p>
            <div class="paper-footer-links">
              <a id="link-footer-play" class="nav-btn nav-btn--primary" href="../">
                <span id="lbl-footer-play">前往遊玩《城市縫合》</span>
              </a>
              <a
                id="link-footer-github"
                class="nav-btn"
                href="https://github.com/c910335/games/blob/main/cityseam/docs/PSPACE_PROOF.md"
                target="_blank"
                rel="noopener noreferrer"
              >
                <span id="lbl-footer-github">GitHub 原檔</span>
              </a>
            </div>
          </footer>
        </div>
      </main>
    </div>

    <!-- Native Modal Dialog Lightbox (no role="dialog"/aria-modal per modern-web-guidance) -->
    <dialog id="lightbox" class="lightbox-dialog" closedby="any" aria-labelledby="lightbox-title">
      <div class="lightbox-header">
        <h1 id="lightbox-title" class="lightbox-title">Figure</h1>
        <button type="button" id="lightbox-close" class="lightbox-close" autofocus>關閉</button>
      </div>
      <div class="lightbox-body">
        <img id="lightbox-img" alt="" />
      </div>
    </dialog>
  </body>
</html>
`;
}

const outPath = path.join(PROOF_DIR, 'index.html');
const generated = generateHtml();
if (process.argv.includes('--check')) {
  const existing = fs.existsSync(outPath) ? fs.readFileSync(outPath, 'utf8') : '';
  if (existing !== generated) {
    console.error('ERROR: cityseam/proof/index.html is out of sync with cityseam/docs/PSPACE_PROOF*.md! Run: node cityseam/proof/sync-from-docs.mjs');
    process.exit(1);
  }
  console.log('OK: cityseam/proof/index.html is in sync with cityseam/docs/*.md');
} else {
  fs.writeFileSync(outPath, generated, 'utf8');
  console.log(`Synced ${outPath} (${Buffer.byteLength(generated, 'utf8')} bytes) from cityseam/docs/PSPACE_PROOF*.md`);
}
