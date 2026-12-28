import * as THREE from 'three';
import { t, getBossLocalized } from './i18n.js';

export class HudController {
  constructor() {
    this.hud = document.getElementById('hud');
    this.titleScreen = document.getElementById('title-screen');
    this.resultScreen = document.getElementById('result-screen');
    this.resultBanner = document.getElementById('result-banner');
    this.resultEn = document.getElementById('result-en');
    this.resultZh = document.getElementById('result-zh');
    this.resultMeta = document.getElementById('result-meta');
    this.resultStats = document.getElementById('result-stats');

    this.playerHpFill = document.getElementById('player-hp-fill');
    this.playerHpTrail = document.getElementById('player-hp-trail');
    this.playerHpText = document.getElementById('player-hp-text');
    this.playerSpFill = document.getElementById('player-sp-fill');
    this.playerSpTrail = document.getElementById('player-sp-trail');
    this.playerSpTrack = this.playerSpFill.parentElement;

    this.flaskBox = document.getElementById('flask-box');
    this.flaskCount = document.getElementById('flask-count');
    this.lockonPill = document.getElementById('lockon-pill');
    this.lockonText = document.getElementById('lockon-text');
    this.guardPill = document.getElementById('guard-pill');

    this.bossHud = document.getElementById('boss-hud');
    this.trainingHud = document.getElementById('training-hud');
    this.sparringToggleBtn = document.getElementById('sparring-toggle-btn');
    this.enterBossBtn = document.getElementById('enter-boss-btn');
    this.trainingActionLabel = document.getElementById('training-action-label');
    this.trainingWindowBadge = document.getElementById('training-window-badge');
    this.trainingChargeFill = document.getElementById('training-charge-fill');
    this.trainingDamageCounter = document.getElementById('training-damage-counter');

    this.bossHpFill = document.getElementById('boss-hp-fill');
    this.bossHpTrail = document.getElementById('boss-hp-trail');
    this.bossHpTrack = this.bossHpFill?.parentElement;
    this.bossDamageCounter = document.getElementById('boss-damage-counter');
    this.trainingCallout = document.getElementById('training-callout');
    this.bossNameEl = document.getElementById('boss-name');
    this.bossSubtitleEl = document.getElementById('boss-subtitle');
    this.bossRosterList = document.getElementById('boss-roster-list');
    this.pantheonProgress = document.getElementById('pantheon-progress');
    this.resetProgressBtn = document.getElementById('reset-progress-btn');
    this.startBtn = document.getElementById('start-btn');
    this.nextBossBtn = document.getElementById('next-boss-btn');

    this.lockonReticle = document.getElementById('lockon-reticle');
    this.threatArc = document.getElementById('threat-arc');
    this.bossRushPill = document.getElementById('boss-rush-pill');
    this.introSkipHint = document.getElementById('intro-skip-hint');
    this.bossRushBtn = document.getElementById('boss-rush-btn');
    this.difficultyToggleBtn = document.getElementById('difficulty-toggle-btn');

    this.bleedRow = document.getElementById('status-bleed-row');
    this.bleedFill = document.getElementById('status-bleed-fill');
    this.frostRow = document.getElementById('status-frost-row');
    this.frostLabel = document.getElementById('status-frost-label');
    this.frostFill = document.getElementById('status-frost-fill');

    this.damageFlash = document.getElementById('damage-flash');
    this.parryFlash = document.getElementById('parry-flash');
    this.reducedFlash = false;

    this.comboDamage = 0;
    this.comboDamageTimer = 0;
    this.calloutTimer = 0;
    this._projVec = new THREE.Vector3();
    this._threatVec = new THREE.Vector3();
  }

  showTitle() {
    this.titleScreen.classList.remove('hidden');
    this.hud.classList.add('hidden');
    this.resultScreen.classList.add('hidden');
    this.bossRushPill?.classList.add('hidden');
    this.introSkipHint?.classList.add('hidden');
    this.threatArc?.classList.add('hidden');
    this.clearTrainingCallout();
  }

  showGame(isTraining = false, { bossRushIndex = -1, bossRushTotal = 10 } = {}) {
    this.titleScreen.classList.add('hidden');
    this.resultScreen.classList.add('hidden');
    this.hud.classList.remove('hidden');
    this.hud.classList.toggle('training-mode', isTraining);
    this.bossHud.classList.toggle('hidden', isTraining);
    this.trainingHud.classList.toggle('hidden', !isTraining);
    this.sparringToggleBtn.classList.toggle('hidden', !isTraining);
    this.enterBossBtn.classList.toggle('hidden', !isTraining);
    if (this.bossRushPill) {
      if (!isTraining && bossRushIndex >= 0) {
        this.bossRushPill.textContent = t('bossRushPill', bossRushIndex + 1, bossRushTotal);
        this.bossRushPill.classList.remove('hidden');
      } else {
        this.bossRushPill.classList.add('hidden');
      }
    }
    this.comboDamage = 0;
    this.comboDamageTimer = 0;
    this.bossDamageCounter.textContent = '';
    this.trainingDamageCounter.textContent = '';
    this.clearTrainingCallout();
  }

  setIntroHintVisible(visible) {
    this.introSkipHint?.classList.toggle('hidden', !visible);
  }

  setDifficultyLabel(difficulty, nightmareUnlocked = true) {
    const isEasy = difficulty === 'easy';
    const isHard = difficulty === 'hard';
    const isNightmare = difficulty === 'nightmare';
    const label = isEasy
      ? t('diffEasy')
      : isNightmare
      ? t('diffNightmare')
      : isHard
      ? t('diffHard')
      : t('diffNormal');
    if (this.difficultyToggleBtn) {
      this.difficultyToggleBtn.textContent = label;
      this.difficultyToggleBtn.title = nightmareUnlocked ? t('diffTooltip') : t('diffTooltipLocked');
      this.difficultyToggleBtn.classList.toggle('easy-mode', isEasy);
      this.difficultyToggleBtn.classList.toggle('hard-mode', isHard);
      this.difficultyToggleBtn.classList.toggle('nightmare-mode', isNightmare);
    }
    const settingsDiffEl = document.getElementById('setting-difficulty-val');
    if (settingsDiffEl) {
      settingsDiffEl.textContent = label;
      settingsDiffEl.classList.toggle('easy-mode', isEasy);
      settingsDiffEl.classList.toggle('hard-mode', isHard);
      settingsDiffEl.classList.toggle('nightmare-mode', isNightmare);
    }
  }

  showTrainingCallout(text, variant = 'gold') {
    if (!this.trainingCallout || !this.hud.classList.contains('training-mode')) return;
    this.trainingCallout.textContent = text;
    this.trainingCallout.className = `training-callout callout-${variant}`;
    // Restart subtle pop animation cleanly on rapid chained feedback
    void this.trainingCallout.offsetWidth;
    this.calloutTimer = 1.15;
  }

  clearTrainingCallout() {
    this.calloutTimer = 0;
    if (this.trainingCallout) {
      this.trainingCallout.classList.add('hidden');
      this.trainingCallout.textContent = '';
    }
  }

  setBossHeader(meta) {
    if (!meta) return;
    const loc = getBossLocalized(meta.id, meta);
    if (this.bossNameEl) this.bossNameEl.textContent = loc.name;
    if (this.bossSubtitleEl) {
      const sameName = loc.name.trim().toLowerCase() === (meta.subtitle || '').trim().toLowerCase();
      this.bossSubtitleEl.textContent = sameName ? (loc.arenaName || '').toUpperCase() : meta.subtitle;
    }
  }

  renderRoster(roster, selectedId, progress, isUnlockedFn, onSelect, difficulty = 'normal') {
    if (!this.bossRosterList) return;
    const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    const hadFocusInRoster = this.bossRosterList.contains(document.activeElement);
    this.bossRosterList.innerHTML = '';

    const defeatedCount = progress.defeated.length;
    if (this.pantheonProgress) {
      this.pantheonProgress.textContent = t('progressCount', defeatedCount, roster.length);
    }
    if (this.resetProgressBtn) {
      this.resetProgressBtn.classList.toggle('hidden', defeatedCount === 0);
      if (defeatedCount === 0) {
        this.resetProgressBtn.classList.remove('confirming');
        this.resetProgressBtn.textContent = t('resetProgress');
      } else {
        this.resetProgressBtn.textContent = this.resetProgressBtn.classList.contains('confirming')
          ? t('resetConfirm')
          : t('resetProgress');
      }
    }

    if (this.bossRushBtn) {
      const rushUnlocked = defeatedCount >= roster.length;
      this.bossRushBtn.classList.toggle('hidden', !rushUnlocked);
      const rushBest = progress.bossRushBest;
      const tierCrest = difficulty === 'nightmare' ? '◈' : difficulty === 'hard' ? '❖' : '';
      if (rushUnlocked && typeof rushBest === 'number') {
        const rm = Math.floor(rushBest / 60);
        const rs = Math.floor(rushBest % 60).toString().padStart(2, '0');
        this.bossRushBtn.textContent = t('bossRushBtnBest', progress.bossRushNoHit, `${rm}:${rs}`, tierCrest);
      } else {
        this.bossRushBtn.textContent = t('bossRushBtn');
      }
    }

    const visibleRoster = roster.filter((boss) => isUnlockedFn(boss.id, progress));
    this.bossRosterList.classList.toggle('single-boss', visibleRoster.length <= 1);

    for (const boss of visibleRoster) {
      const defeated = progress.defeated.includes(boss.id);
      const selected = boss.id === selectedId;
      const best = typeof progress.bestTimes?.[boss.id] === 'number' ? progress.bestTimes[boss.id] : null;
      const hasNightmare = difficulty === 'nightmare' && defeated;
      const hasHard = difficulty === 'hard' && defeated;
      const hasNoHit = defeated && Array.isArray(progress.noHit) && progress.noHit.includes(boss.id);
      const hasNoFlask = defeated && Array.isArray(progress.noFlask) && progress.noFlask.includes(boss.id);
      const loc = getBossLocalized(boss.id, boss);

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `boss-card${selected ? ' selected' : ''}`;
      btn.dataset.bossId = boss.id;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');

      let statusText = t('statusChallenge');
      let statusCls = '';
      if (defeated) {
        const m = Math.floor((best || 0) / 60);
        const s = Math.floor((best || 0) % 60).toString().padStart(2, '0');
        statusText = typeof best === 'number' ? t('statusDefeatedTime', `${m}:${s}`) : t('statusDefeated');
        statusCls = 'defeated';
      }

      const top = document.createElement('div');
      top.className = 'boss-card-top';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'boss-card-name';
      nameSpan.textContent = `${numerals[boss.index - 1] || boss.index}. ${loc.name}`;
      top.appendChild(nameSpan);
      if (hasNightmare || hasHard || hasNoHit || hasNoFlask) {
        const badgeSpan = document.createElement('span');
        badgeSpan.className = 'boss-badges';
        badgeSpan.title = [
          hasNightmare ? t('badgeNightmareClear') : '',
          hasHard ? t('badgeHardClear') : '',
          hasNoHit ? t('badgeNoHit') : '',
          hasNoFlask ? t('badgeNoFlask') : '',
        ]
          .filter(Boolean)
          .join(' • ');
        if (hasNightmare) {
          const nmCrest = document.createElement('span');
          nmCrest.className = 'badge-nightmare-crest';
          nmCrest.textContent = '◈';
          badgeSpan.appendChild(nmCrest);
        } else if (hasHard) {
          const hardCrest = document.createElement('span');
          hardCrest.className = 'badge-hard-crest';
          hardCrest.textContent = '❖';
          badgeSpan.appendChild(hardCrest);
        }
        if (hasNoHit || hasNoFlask) {
          const prestigeText = document.createElement('span');
          prestigeText.textContent = `${hasNoHit ? '✦' : ''}${hasNoFlask ? '◆' : ''}`;
          badgeSpan.appendChild(prestigeText);
        }
        top.appendChild(badgeSpan);
      }
      const statusSpan = document.createElement('span');
      statusSpan.className = `boss-card-status ${statusCls}`;
      statusSpan.textContent = statusText;
      top.appendChild(statusSpan);

      const meta = document.createElement('div');
      meta.className = 'boss-card-meta';
      // Hide moveset/style spoilers until the player has actually defeated this Boss!
      meta.textContent = defeated ? `${loc.arenaName}・${loc.styleTag}` : loc.arenaName;

      btn.appendChild(top);
      btn.appendChild(meta);

      btn.addEventListener('click', () => onSelect(boss.id));
      this.bossRosterList.appendChild(btn);
    }

    const selBtn = this.bossRosterList.querySelector(`.boss-card[data-boss-id="${selectedId}"]`);
    if (hadFocusInRoster) {
      selBtn?.focus({ preventScroll: true });
    }
    if (selBtn && !this.titleScreen.classList.contains('hidden')) {
      selBtn.scrollIntoView({ block: 'nearest' });
    }

    const active = roster.find((b) => b.id === selectedId) || roster[0];
    if (this.startBtn && active) {
      const loc = getBossLocalized(active.id, active);
      this.startBtn.textContent = t('startBtnBoss', loc.shortName);
    }
  }

  _renderResultContent(victory, stats, nextBoss = null, rushOpts = null, { bossMeta = null, difficulty = 'normal', justUnlockedNightmare = false } = {}) {
    this.resultBanner.classList.toggle('victory', victory);

    if (rushOpts?.completed) {
      this.resultEn.textContent = 'PANTHEON CONQUERED';
      this.resultZh.textContent = t('resultRushCompleteZh');
    } else if (rushOpts?.active && victory) {
      this.resultEn.textContent = `BOSS RUSH ${rushOpts.index + 1} / ${rushOpts.total}`;
      this.resultZh.textContent = t('resultVictoryZh');
    } else {
      this.resultEn.textContent = victory ? 'HEIR OF FIRE DESTROYED' : 'YOU DIED';
      this.resultZh.textContent = victory ? t('resultVictoryZh') : t('resultDefeatZh');
    }

    if (this.resultMeta) {
      const diffLabel =
        difficulty === 'easy'
          ? t('diffEasy')
          : difficulty === 'nightmare'
          ? t('diffNightmare')
          : difficulty === 'hard'
          ? t('diffHard')
          : t('diffNormal');
      const subject = rushOpts?.completed
        ? t('bossRushBtn')
        : bossMeta
        ? getBossLocalized(bossMeta.id, bossMeta).name
        : '';
      this.resultMeta.textContent = subject ? `${subject} • ${diffLabel}` : diffLabel;
      this.resultMeta.classList.toggle('nightmare-mode', difficulty === 'nightmare');
      this.resultMeta.classList.toggle('hard-mode', difficulty === 'hard');
      this.resultMeta.classList.toggle('easy-mode', difficulty === 'easy');
      this.resultMeta.classList.remove('hidden');
    }

    const retryBtn = document.getElementById('retry-btn');
    const backTitleBtn = document.getElementById('back-title-btn');
    const finalVictory = Boolean(victory && !nextBoss);
    if (retryBtn) {
      const hideMidRushRetry = Boolean(rushOpts?.active && victory);
      retryBtn.classList.toggle('hidden', hideMidRushRetry);
      retryBtn.classList.toggle('secondary-btn', finalVictory);
      retryBtn.textContent = rushOpts?.active && !victory ? t('retryRushBtn') : t('retryBtn');
    }
    if (backTitleBtn) {
      backTitleBtn.classList.toggle('secondary-btn', !finalVictory);
    }

    if (this.nextBossBtn) {
      if (victory && nextBoss) {
        const nextLoc = getBossLocalized(nextBoss.id, nextBoss);
        this.nextBossBtn.textContent = rushOpts?.active
          ? t('resultNextRush', rushOpts.index + 2, rushOpts.total, nextLoc.name)
          : t('resultNextBoss', nextLoc.name);
        this.nextBossBtn.classList.remove('hidden');
      } else {
        this.nextBossBtn.classList.add('hidden');
      }
    }

    const mins = Math.floor(stats.time / 60);
    const secs = Math.floor(stats.time % 60).toString().padStart(2, '0');
    const badges = [];
    if (victory && justUnlockedNightmare) {
      badges.push(`<span class="prestige-pill nightmare-unlock">◈ ${t('nightmareUnlockedBadge')}</span>`);
    }
    if (victory && stats.hitsTaken === 0) badges.push(`<span class="prestige-pill">✦ ${t('badgeNoHit')}</span>`);
    if (victory && (stats.flasksUsed ?? 0) === 0 && !rushOpts?.active) {
      badges.push(`<span class="prestige-pill">◆ ${t('badgeNoFlask')}</span>`);
    }
    this.resultStats.innerHTML = `
      <span class="stat-item">${t('statTime')}<strong>${mins}:${secs}</strong></span>
      <span class="stat-item">${t('statParries')}<strong>${t('statCount', stats.parries)}</strong></span>
      <span class="stat-item">${t('statCriticals')}<strong>${t('statCount', stats.criticals)}</strong></span>
      <span class="stat-item">${t('statDodges')}<strong>${t('statCount', stats.perfectDodges)}</strong></span>
      <span class="stat-item">${t('statHits')}<strong>${t('statCount', stats.hitsTaken)}</strong></span>
      ${badges.join('')}
    `;

    return { retryBtn, backTitleBtn, finalVictory };
  }

  refreshResultLocalization() {
    if (!this._lastResultPayload || this.resultScreen.classList.contains('hidden')) return;
    const { victory, stats, nextBoss, rushOpts, opts } = this._lastResultPayload;
    this._renderResultContent(victory, stats, nextBoss, rushOpts, opts);
  }

  showResult(victory, stats, nextBoss = null, rushOpts = null, { bossMeta = null, difficulty = 'normal', justUnlockedNightmare = false } = {}) {
    const opts = { bossMeta, difficulty, justUnlockedNightmare };
    this._lastResultPayload = {
      victory,
      stats: { ...stats },
      nextBoss,
      rushOpts: rushOpts ? { ...rushOpts } : null,
      opts,
    };
    this.hud.classList.add('hidden');
    this.resultScreen.classList.remove('hidden');
    const { retryBtn, backTitleBtn, finalVictory } = this._renderResultContent(victory, stats, nextBoss, rushOpts, opts);

    // Auto-focus primary CTA: Next Boss on mid-progression victory, Return to Pantheon after defeating the final boss, Retry otherwise!
    const primaryCta =
      this.nextBossBtn && !this.nextBossBtn.classList.contains('hidden')
        ? this.nextBossBtn
        : finalVictory && backTitleBtn
        ? backTitleBtn
        : retryBtn && !retryBtn.classList.contains('hidden')
        ? retryBtn
        : backTitleBtn;
    primaryCta?.focus();
  }

  addBossDamageNumber(dmg) {
    this.comboDamage += dmg;
    this.comboDamageTimer = 2.4;
    this.bossDamageCounter.textContent = `${this.comboDamage}`;
    this.trainingDamageCounter.textContent = t('trainingDamage', this.comboDamage);
  }

  flashDamage() {
    if (this.reducedFlash) return;
    this.damageFlash.style.opacity = '1';
    clearTimeout(this._dmgFlashTimeout);
    this._dmgFlashTimeout = setTimeout(() => {
      this.damageFlash.style.opacity = '0';
    }, 140);
  }

  flashParry() {
    if (this.reducedFlash) return;
    this.parryFlash.style.opacity = '1';
    clearTimeout(this._parryFlashTimeout);
    this._parryFlashTimeout = setTimeout(() => {
      this.parryFlash.style.opacity = '0';
    }, 180);
  }

  update(dt, player, target, camera, lockedOn, isTraining = false, lockedTarget = null) {
    // Player HP & Stamina
    const hpPct = (player.hp / player.maxHp) * 100;
    const spPct = (player.stamina / player.maxStamina) * 100;

    this.playerHpFill.style.width = `${hpPct}%`;
    this.playerHpTrail.style.width = `${hpPct}%`;
    this.playerHpText.textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;

    this.playerSpFill.style.width = `${spPct}%`;
    this.playerSpTrail.style.width = `${spPct}%`;
    this.playerSpTrack.classList.toggle('exhausted', player.exhaustedTimer > 0);

    // Status Effect Gauges (strictly hidden whenever 0!)
    if (this.bleedRow && this.bleedFill) {
      const showBleed = player.bleedBuildup > 0.5;
      this.bleedRow.classList.toggle('hidden', !showBleed);
      if (showBleed) this.bleedFill.style.width = `${Math.min(100, player.bleedBuildup)}%`;
    }
    if (this.frostRow && this.frostFill) {
      const chilled = player.frostDebuffTimer > 0;
      const showFrost = chilled || player.frostBuildup > 0.5;
      this.frostRow.classList.toggle('hidden', !showFrost);
      this.frostRow.classList.toggle('chilled', chilled);
      if (showFrost) {
        this.frostFill.style.width = chilled
          ? `${Math.min(100, (player.frostDebuffTimer / (player.frostDebuffDuration || 12.0)) * 100)}%`
          : `${Math.min(100, player.frostBuildup)}%`;
        if (this.frostLabel) {
          this.frostLabel.textContent = chilled ? t('frostChilledLabel') : t('frostLabel');
        }
      }
    }

    // Estus Flask
    this.flaskCount.textContent = isTraining ? '∞' : `${player.flasks}`;
    this.flaskBox.classList.toggle('empty', !isTraining && player.flasks <= 0);

    // Lock-on & Guard indicators (displayed ONLY in Training Grounds; hidden in Boss battles for clean HUD)
    this.lockonPill.classList.toggle('hidden', !isTraining);
    this.lockonPill.classList.toggle('active', lockedOn);
    this.lockonText.textContent = lockedOn ? t('lockonDummy') : t('lockonFree');
    this.guardPill.classList.toggle('hidden', !isTraining || !player.isBlocking);

    if (this.calloutTimer > 0) {
      this.calloutTimer -= dt;
      if (this.calloutTimer <= 0) {
        this.clearTrainingCallout();
      }
    }

    if (this.comboDamageTimer > 0) {
      this.comboDamageTimer -= dt;
      if (this.comboDamageTimer <= 0) {
        this.comboDamage = 0;
        this.bossDamageCounter.textContent = '';
        this.trainingDamageCounter.textContent = '';
      }
    }

    if (isTraining) {
      this._updateTrainingTelemetry(player);
    } else if (target) {
      // Boss HP only (Poise bar removed for clean Souls immersion)
      const bossHpPct = Math.max(0, Math.min(100, (target.hp / Math.max(1, target.maxHp)) * 100));
      this.bossHpFill.style.width = `${bossHpPct}%`;
      this.bossHpTrail.style.width = `${bossHpPct}%`;
      if (this.bossHpTrack) {
        const rev = Boolean(target.isReviving);
        this.bossHpTrack.classList.toggle('refilling', rev);
        this.bossHpTrack.classList.toggle('phase-2', !rev && target.phase === 2);
        this.bossHpTrack.classList.toggle('phase-3', !rev && target.phase >= 3);
      }
    }

    // 3D -> 2D projection for Lock-On Reticle + Zero-Clutter Golden Execution Ring (supports both Boss & Staggered Luna!)
    const critTarget = target && player.getCriticalTarget ? player.getCriticalTarget(target) : (target && player.canPerformCritical(target) ? target : null);
    const critReady = Boolean(critTarget);
    const reticleTarget = critReady ? critTarget : (lockedTarget || target);
    if (reticleTarget && target && target.state !== 'DEAD' && player.state !== 'DEAD') {
      const anchor =
        critReady && reticleTarget.staggerStyle === 'giant_prone' && reticleTarget.rig?.critSigil
          ? reticleTarget.rig.critSigil
          : reticleTarget.rig.chestAnchor;
      anchor.getWorldPosition(this._projVec);
      this._projVec.project(camera);
      const inView =
        this._projVec.z < 1 && Math.abs(this._projVec.x) <= 1.02 && Math.abs(this._projVec.y) <= 1.02;
      const sx = (this._projVec.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-this._projVec.y * 0.5 + 0.5) * window.innerHeight;

      if ((lockedOn || critReady) && inView) {
        this.lockonReticle.classList.remove('hidden');
        this.lockonReticle.classList.toggle('crit-ready', critReady);
        this.lockonReticle.style.left = `${sx}px`;
        this.lockonReticle.style.top = `${sy}px`;
      } else {
        this.lockonReticle.classList.add('hidden');
        this.lockonReticle.classList.remove('crit-ready');
      }
    } else {
      this.lockonReticle.classList.add('hidden');
      this.lockonReticle.classList.remove('crit-ready');
    }

    // Minimalist Off-Screen Threat Direction Arc (Luna casting / airborne flyers when outside view!)
    this._updateOffscreenThreatArc(target, camera, isTraining, player);
  }

  _updateOffscreenThreatArc(target, camera, isTraining, player) {
    if (!this.threatArc) return;
    if (isTraining || !target || target.state === 'DEAD' || player.state === 'DEAD') {
      this.threatArc.classList.add('hidden');
      return;
    }

    let threatWorldPos = null;
    let colorCls = '';
    if (
      target.partner &&
      target.lunaCastState &&
      target.lunaCastState !== 'ORBIT' &&
      target.lunaCastState !== 'RECOIL'
    ) {
      threatWorldPos = target.partner.pos;
      colorCls = 'threat-violet';
    } else if (target.pos && target.pos.y > 1.5) {
      threatWorldPos = target.pos;
      colorCls = 'threat-gold';
    }

    if (!threatWorldPos) {
      this.threatArc.classList.add('hidden');
      return;
    }

    this._threatVec.set(threatWorldPos.x, threatWorldPos.y + 1.4, threatWorldPos.z);
    this._threatVec.project(camera);
    const behind = this._threatVec.z > 1;
    let nx = this._threatVec.x;
    let ny = this._threatVec.y;
    const offscreen = behind || Math.abs(nx) > 0.92 || Math.abs(ny) > 0.92;
    if (!offscreen) {
      this.threatArc.classList.add('hidden');
      return;
    }

    if (behind) {
      nx = -nx;
      ny = -ny;
    }
    const ang = Math.atan2(ny, nx);
    const rx = window.innerWidth * 0.42;
    const ry = window.innerHeight * 0.40;
    const sx = window.innerWidth * 0.5 + Math.cos(ang) * rx;
    const sy = window.innerHeight * 0.5 - Math.sin(ang) * ry;
    const deg = (-ang * 180) / Math.PI + 90;

    this.threatArc.className = `threat-arc ${colorCls}`;
    this.threatArc.style.left = `${sx}px`;
    this.threatArc.style.top = `${sy}px`;
    this.threatArc.style.transform = `translate(-50%, -50%) rotate(${deg.toFixed(1)}deg)`;
  }

  _updateTrainingTelemetry(player) {
    const tt = t('trainingTelemetry');
    let label = tt.idle;
    let winText = tt.ready;
    let winClass = 'training-window';

    if (player.state === 'IDLE') {
      if (player.isBlocking) {
        label = tt.block;
        winText = tt.blockWin;
      } else if (player.isSprinting) {
        label = tt.sprint;
        winText = tt.sprintWin;
      }
    } else if (player.state === 'ROLL') {
      label = tt.roll;
      if (player.isInvulnerable()) {
        winText = tt.rollIframe;
        winClass = 'training-window active-iframe';
      } else {
        winText = tt.rollRec;
      }
    } else if (player.state === 'ROLL_ATTACK') {
      label = tt.rollAtk;
      winText = tt.rollAtkWin;
      winClass = 'training-window active-charge';
    } else if (player.state === 'RUN_ATTACK') {
      label = tt.runAtk;
      winText = tt.runAtkWin;
      winClass = 'training-window active-charge';
    } else if (player.state === 'LIGHT') {
      label = tt.light(player.comboStep);
      winText = tt.lightWin;
    } else if (player.state === 'HEAVY_CHARGE') {
      const pct = Math.round(player.chargeRatio * 100);
      label = tt.charge(pct);
      winText = pct >= 85 ? tt.chargeNear : tt.chargeHold;
      winClass = 'training-window active-charge';
    } else if (player.state === 'HEAVY') {
      label = player.chargeRatio >= 0.9 ? tt.heavyFull : tt.heavy;
      winText = player.chargeRatio >= 0.9 ? tt.heavyFullWin : tt.heavyWin;
      if (player.chargeRatio >= 0.9) winClass = 'training-window active-charge';
    } else if (player.state === 'PARRY') {
      label = tt.parry;
      if (player.isParryActive()) {
        winText = tt.parryActive;
        winClass = 'training-window active-parry';
      } else if (player.stateTimer < player.parryStartup) {
        winText = tt.parryStart;
      } else {
        winText = tt.parryRec;
      }
    } else if (player.state === 'PARRY_SUCCESS') {
      label = tt.parrySuccess;
      winText = tt.parryRiposte;
      winClass = 'training-window active-parry';
    } else if (player.state === 'GUARD_BREAK') {
      label = tt.guardBreak;
      winText = tt.guardBreakWin;
    } else if (player.state === 'CRITICAL') {
      label = tt.critical;
      winText = tt.criticalWin;
      winClass = 'training-window active-charge';
    } else if (player.state === 'GRABBED') {
      label = tt.grabbed;
      winText = tt.grabbedWin;
    } else if (player.state === 'HITSTUN') {
      label = tt.hitstun;
      winText = tt.hitstunWin;
    } else if (player.state === 'HEAL') {
      label = tt.heal;
      winText = tt.healWin;
    }

    this.trainingActionLabel.textContent = label;
    this.trainingWindowBadge.textContent = winText;
    this.trainingWindowBadge.className = winClass;
    this.trainingChargeFill.style.width = `${Math.round(player.chargeRatio * 100)}%`;
  }
}
