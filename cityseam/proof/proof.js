const UI = {
  'zh-Hant': {
    pageTitle: '城市縫合 Cityseam — 盤面可解性之 PSPACE-Completeness 證明',
    backGame: '回到《城市縫合》',
    printPdf: '列印 / PDF',
    githubMd: 'GitHub 原檔',
    tocHeading: '章節目錄',
    tocMobileLabel: '展開章節目錄',
    zoomHint: '點選放大',
    closeLightbox: '關閉',
    footerNote: 'Tatsujin Chin · 城市縫合 Cityseam 計算複雜度完整證明',
    playCta: '前往遊玩《城市縫合》',
    githubUrl: 'https://github.com/c910335/games/blob/main/cityseam/docs/PSPACE_PROOF.md',
    skipText: '跳至正文',
  },
  en: {
    pageTitle: 'Cityseam — PSPACE-Completeness & Complexity Landscape Proof',
    backGame: 'Play Cityseam',
    printPdf: 'Print / PDF',
    githubMd: 'GitHub Markdown',
    tocHeading: 'Contents',
    tocMobileLabel: 'Table of Contents',
    zoomHint: 'Click to zoom',
    closeLightbox: 'Close',
    footerNote: 'Tatsujin Chin · Complexity Theory Paper for Generalized Cityseam',
    playCta: 'Play Cityseam Online',
    githubUrl: 'https://github.com/c910335/games/blob/main/cityseam/docs/PSPACE_PROOF_EN.md',
    skipText: 'Skip to paper',
  },
};

function normalizeLang(raw) {
  if (!raw || typeof raw !== 'string') return null;
  const s = raw.trim().toLowerCase();
  if (s === 'zh' || s.startsWith('zh-') || s.startsWith('zh_')) return 'zh-Hant';
  if (s === 'en' || s.startsWith('en-') || s.startsWith('en_') || s.startsWith('ja')) return 'en';
  return null;
}

function detectInitialLang() {
  // 1. Explicit URL ?lang=zh|en takes highest priority for direct sharing
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    const fromQuery = normalizeLang(q);
    if (fromQuery) return fromQuery;
  } catch {
    // ignore
  }
  // 2. Explicit language-prefixed anchor (#zh-* / #en-*) overrides stored defaults
  try {
    const rawHash = decodeURIComponent(window.location.hash || '');
    if (rawHash.startsWith('#zh-')) return 'zh-Hant';
    if (rawHash.startsWith('#en-')) return 'en';
  } catch {
    // ignore
  }
  // 3. Site-wide shared language priority: cityseam_settings_v1.lang -> games_hub_lang_v1 -> site-lang -> navigator.language -> zh-Hant
  try {
    const rawSettings = localStorage.getItem('cityseam_settings_v1');
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      const fromGame = normalizeLang(parsed && parsed.lang);
      if (fromGame) return fromGame;
    }
  } catch {
    // ignore
  }
  try {
    const fromHub = normalizeLang(localStorage.getItem('games_hub_lang_v1'));
    if (fromHub) return fromHub;
    const fromSite = normalizeLang(localStorage.getItem('site-lang'));
    if (fromSite) return fromSite;
  } catch {
    // ignore
  }
  const fromNav = normalizeLang(navigator.language || '');
  return fromNav || 'zh-Hant';
}

const articleZh = document.getElementById('paper-zh');
const articleEn = document.getElementById('paper-en');
const tocDesktopList = document.getElementById('toc-desktop-list');
const tocSidebar = tocDesktopList ? tocDesktopList.closest('.toc-sidebar') : null;
const tocMobileList = document.getElementById('toc-mobile-list');
const tocMobileDetails = document.getElementById('toc-mobile');

const btnLangZh = document.getElementById('btn-lang-zh');
const btnLangEn = document.getElementById('btn-lang-en');
const btnPrint = document.getElementById('btn-print');
const linkBackGame = document.getElementById('link-back-game');
const linkGithubMd = document.getElementById('link-github-md');
const linkFooterPlay = document.getElementById('link-footer-play');
const linkFooterGithub = document.getElementById('link-footer-github');
const lblBackGame = document.getElementById('lbl-back-game');
const lblPrint = document.getElementById('lbl-print');
const lblGithubMd = document.getElementById('lbl-github-md');
const lblTocDesktop = document.getElementById('lbl-toc-desktop');
const lblTocMobile = document.getElementById('lbl-toc-mobile');
const lblFooterNote = document.getElementById('lbl-footer-note');
const lblFooterPlay = document.getElementById('lbl-footer-play');
const lblFooterGithub = document.getElementById('lbl-footer-github');
const skipLink = document.getElementById('skip-link');

const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxTitle = document.getElementById('lightbox-title');
const lightboxClose = document.getElementById('lightbox-close');

let currentLang = 'zh-Hant';
let activeTocId = null;
let tocScrollCleanup = null;
let tocSyncFn = null;
let tocHovering = false;
let tocNeedsSync = false;
let userInteractedBeforeLoad = false;

const markUserInteracted = () => {
  userInteractedBeforeLoad = true;
};
for (const evt of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
  window.addEventListener(evt, markUserInteracted, { passive: true, once: true });
}

if (tocSidebar) {
  tocSidebar.addEventListener('pointerenter', () => {
    tocHovering = true;
  });
  tocSidebar.addEventListener('pointerleave', () => {
    tocHovering = false;
    if (tocNeedsSync && tocSyncFn) {
      tocSyncFn(false, true);
    }
  });
}

function getActiveArticle() {
  return currentLang === 'zh-Hant' ? articleZh : articleEn;
}

function keepTocItemVisible(activeLink, instant = false) {
  if (!tocSidebar || !activeLink) return;
  if (tocSidebar.offsetParent === null) {
    tocNeedsSync = false;
    return; // hidden on mobile
  }
  if (tocSidebar.scrollHeight <= tocSidebar.clientHeight + 1) {
    tocNeedsSync = false;
    return;
  }

  const barRect = tocSidebar.getBoundingClientRect();
  const linkRect = activeLink.getBoundingClientRect();
  const pad = 36;
  if (linkRect.top >= barRect.top + pad && linkRect.bottom <= barRect.bottom - pad) {
    tocNeedsSync = false;
    return;
  }
  if (tocHovering) {
    tocNeedsSync = true;
    return;
  }
  tocNeedsSync = false;
  const targetTop =
    tocSidebar.scrollTop +
    (linkRect.top - barRect.top) -
    (tocSidebar.clientHeight - linkRect.height) * 0.4;
  const reducedMotion =
    instant || Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  tocSidebar.scrollTo({
    top: Math.max(0, Math.min(tocSidebar.scrollHeight - tocSidebar.clientHeight, targetTop)),
    behavior: reducedMotion ? 'instant' : 'smooth',
  });
}

function scrollToHashTarget() {
  if (!window.location.hash || window.location.hash.length <= 1) return false;
  let targetId = '';
  try {
    targetId = decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return false;
  }
  if (!targetId) return false;
  const targetEl = document.getElementById(targetId);
  const article = getActiveArticle();
  if (!targetEl || !article || !article.contains(targetEl)) return false;
  targetEl.scrollIntoView({ behavior: 'instant', block: 'start' });
  if (tocSyncFn) tocSyncFn(true, true);
  return true;
}

function buildToc() {
  const article = getActiveArticle();
  const headings = Array.from(article.querySelectorAll('h2[id], h3[id]'));
  const desktopLinksById = new Map();
  const renderList = (container, closeMobileOnClick) => {
    container.innerHTML = '';
    for (const h of headings) {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `#${h.id}`;
      a.className = h.tagName === 'H3' ? 'toc-link toc-link--sub' : 'toc-link';
      a.dataset.targetId = h.id;
      // Clean plain-text heading label (strip rendered KaTeX aria-hidden duplication if already rendered)
      a.textContent = h.dataset.tocLabel || h.textContent.trim();
      if (closeMobileOnClick) {
        a.addEventListener('click', () => {
          tocMobileDetails.open = false;
        });
      } else {
        desktopLinksById.set(h.id, a);
      }
      li.appendChild(a);
      container.appendChild(li);
    }
  };
  renderList(tocDesktopList, false);
  renderList(tocMobileList, true);

  if (tocScrollCleanup) {
    tocScrollCleanup();
    tocScrollCleanup = null;
  }
  tocSyncFn = null;
  tocNeedsSync = false;
  activeTocId = null;

  if (headings.length > 0) {
    const setActive = (id, instant = false, forceVisible = false) => {
      if (!id) return;
      if (id === activeTocId) {
        if (forceVisible || tocNeedsSync) {
          const currentLink = desktopLinksById.get(id);
          if (currentLink) keepTocItemVisible(currentLink, instant);
        }
        return;
      }
      activeTocId = id;
      let activeLink = null;
      for (const [hid, a] of desktopLinksById.entries()) {
        const isCurrent = hid === id;
        a.setAttribute('aria-current', isCurrent ? 'true' : 'false');
        if (isCurrent) activeLink = a;
      }
      if (activeLink) keepTocItemVisible(activeLink, instant);
    };

    const pickActiveHeadingId = () => {
      const docEl = document.documentElement;
      if (window.scrollY + window.innerHeight >= docEl.scrollHeight - 24) {
        return headings[headings.length - 1].id;
      }
      const threshold = 112;
      let current = headings[0].id;
      for (let i = 0; i < headings.length; i++) {
        if (headings[i].getBoundingClientRect().top <= threshold) {
          current = headings[i].id;
        } else {
          break;
        }
      }
      return current;
    };

    let rafPending = false;
    let pendingInstant = false;
    let pendingForceVisible = false;
    const scheduleSync = (instant = false, forceVisible = false) => {
      if (instant) pendingInstant = true;
      if (forceVisible) pendingForceVisible = true;
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(() => {
        rafPending = false;
        const useInstant = pendingInstant;
        const useForce = pendingForceVisible;
        pendingInstant = false;
        pendingForceVisible = false;
        setActive(pickActiveHeadingId(), useInstant, useForce);
      });
    };

    const onScroll = () => scheduleSync(false, false);
    const onResize = () => scheduleSync(true, true);

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    tocScrollCleanup = () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
    tocSyncFn = (instant = false, forceVisible = false) => {
      setActive(pickActiveHeadingId(), instant, forceVisible);
    };

    setActive(pickActiveHeadingId(), true, true);
  }
}

function renderMathForArticle(article) {
  if (typeof window.renderMathInElement !== 'function') return;
  if (article.dataset.mathRendered === 'true') return;
  window.renderMathInElement(article, {
    delimiters: [
      { left: '$$', right: '$$', display: true },
      { left: '$', right: '$', display: false },
    ],
    throwOnError: false,
    strict: false,
  });
  article.dataset.mathRendered = 'true';
}

function setLang(lang, updateUrl = false) {
  currentLang = lang === 'en' ? 'en' : 'zh-Hant';
  const t = UI[currentLang];

  document.documentElement.lang = currentLang;
  document.title = t.pageTitle;

  articleZh.hidden = currentLang !== 'zh-Hant';
  articleEn.hidden = currentLang !== 'en';

  btnLangZh.setAttribute('aria-pressed', String(currentLang === 'zh-Hant'));
  btnLangEn.setAttribute('aria-pressed', String(currentLang === 'en'));

  lblBackGame.textContent = t.backGame;
  lblPrint.textContent = t.printPdf;
  lblGithubMd.textContent = t.githubMd;
  lblTocDesktop.textContent = t.tocHeading;
  lblTocMobile.textContent = t.tocMobileLabel;
  lblFooterNote.textContent = t.footerNote;
  lblFooterPlay.textContent = t.playCta;
  lblFooterGithub.textContent = t.githubMd;
  lightboxClose.textContent = t.closeLightbox;
  skipLink.textContent = t.skipText;

  linkGithubMd.href = t.githubUrl;
  linkFooterGithub.href = t.githubUrl;
  linkBackGame.href = '../';
  linkFooterPlay.href = '../';

  for (const hint of document.querySelectorAll('.fig-zoom-hint')) {
    hint.textContent = t.zoomHint;
  }

  renderMathForArticle(getActiveArticle());
  buildToc();

  if (updateUrl) {
    try {
      const url = new URL(window.location.href);
      const langPrefix = currentLang === 'en' ? 'en' : 'zh';
      url.searchParams.set('lang', langPrefix);
      let targetMappedId = null;
      if (url.hash && url.hash.length > 1) {
        const rawHash = decodeURIComponent(url.hash.slice(1));
        const match = /^(?:zh|en)-(.+)$/.exec(rawHash);
        const article = getActiveArticle();
        if (match) {
          const mappedId = `${langPrefix}-${match[1]}`;
          const mappedEl = document.getElementById(mappedId);
          if (mappedEl && article && article.contains(mappedEl)) {
            if (mappedId !== rawHash) {
              targetMappedId = mappedId;
              url.hash = '';
            }
          } else {
            url.hash = '';
          }
        } else {
          const existingEl = document.getElementById(rawHash);
          if (!existingEl || !article || !article.contains(existingEl)) {
            url.hash = '';
          }
        }
      }
      window.history.replaceState(null, '', url.toString());
      if (targetMappedId) {
        window.location.replace(`#${encodeURIComponent(targetMappedId)}`);
        scrollToHashTarget();
      }
    } catch {
      // ignore
    }
  }
}

btnLangZh.addEventListener('click', () => setLang('zh-Hant', true));
btnLangEn.addEventListener('click', () => setLang('en', true));
btnPrint.addEventListener('click', () => window.print());

// Figure Lightbox using native <dialog closedby="any">
document.addEventListener('click', (e) => {
  const btn = e.target.closest('.fig-zoom-btn');
  if (!btn) return;
  const img = btn.querySelector('img');
  const figure = btn.closest('figure');
  const caption = figure ? figure.querySelector('figcaption') : null;
  if (!img) return;
  lightboxImg.src = img.currentSrc || img.src;
  lightboxImg.alt = img.alt;
  lightboxTitle.textContent = caption ? caption.textContent.trim() : img.alt;
  lightbox.showModal();
});

lightboxClose.addEventListener('click', () => lightbox.close());

// Safari / fallback for closedby="any" per modern-web-guidance
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const isOutside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  lightbox.addEventListener('pointerdown', (e) => {
    pressedOutside = isOutside(e, lightbox);
  });
  lightbox.addEventListener('pointerup', (e) => {
    if (pressedOutside && isOutside(e, lightbox)) lightbox.close();
  });
}

// Initialize language & trigger KaTeX rendering once deferred scripts finish
const initialLang = detectInitialLang();
setLang(initialLang, false);
if (getActiveArticle().dataset.mathRendered === 'true' && !userInteractedBeforeLoad && window.location.hash) {
  scrollToHashTarget();
}

window.addEventListener('load', () => {
  renderMathForArticle(getActiveArticle());
  if (!userInteractedBeforeLoad && window.location.hash) {
    scrollToHashTarget();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (!userInteractedBeforeLoad && window.location.hash) {
          scrollToHashTarget();
        }
      });
    }
  }
});
