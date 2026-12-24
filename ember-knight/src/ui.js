import * as THREE from 'three';

export class HudController {
  constructor() {
    this.hud = document.getElementById('hud');
    this.titleScreen = document.getElementById('title-screen');
    this.resultScreen = document.getElementById('result-screen');
    this.resultBanner = document.getElementById('result-banner');
    this.resultEn = document.getElementById('result-en');
    this.resultZh = document.getElementById('result-zh');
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

    this.damageFlash = document.getElementById('damage-flash');
    this.parryFlash = document.getElementById('parry-flash');

    this.comboDamage = 0;
    this.comboDamageTimer = 0;
    this.calloutTimer = 0;
    this._projVec = new THREE.Vector3();
  }

  showTitle() {
    this.titleScreen.classList.remove('hidden');
    this.hud.classList.add('hidden');
    this.resultScreen.classList.add('hidden');
    this.clearTrainingCallout();
  }

  showGame(isTraining = false) {
    this.titleScreen.classList.add('hidden');
    this.resultScreen.classList.add('hidden');
    this.hud.classList.remove('hidden');
    this.hud.classList.toggle('training-mode', isTraining);
    this.bossHud.classList.toggle('hidden', isTraining);
    this.trainingHud.classList.toggle('hidden', !isTraining);
    this.sparringToggleBtn.classList.toggle('hidden', !isTraining);
    this.enterBossBtn.classList.toggle('hidden', !isTraining);
    this.comboDamage = 0;
    this.comboDamageTimer = 0;
    this.bossDamageCounter.textContent = '';
    this.trainingDamageCounter.textContent = '';
    this.clearTrainingCallout();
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
    if (this.bossNameEl) this.bossNameEl.textContent = meta.name;
    if (this.bossSubtitleEl) this.bossSubtitleEl.textContent = meta.subtitle;
  }

  renderRoster(roster, selectedId, progress, isUnlockedFn, onSelect) {
    if (!this.bossRosterList) return;
    const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    this.bossRosterList.innerHTML = '';

    const defeatedCount = progress.defeated.length;
    if (this.pantheonProgress) {
      this.pantheonProgress.textContent = `已討伐 ${defeatedCount} / ${roster.length}`;
    }
    if (this.resetProgressBtn) {
      this.resetProgressBtn.classList.toggle('hidden', defeatedCount === 0);
      if (defeatedCount === 0) {
        this.resetProgressBtn.classList.remove('confirming');
        this.resetProgressBtn.textContent = '重置進度';
      }
    }

    const visibleRoster = roster.filter((boss) => isUnlockedFn(boss.id, progress));
    this.bossRosterList.classList.toggle('single-boss', visibleRoster.length <= 1);

    for (const boss of visibleRoster) {
      const defeated = progress.defeated.includes(boss.id);
      const selected = boss.id === selectedId;
      const best = progress.bestTimes[boss.id];

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `boss-card${selected ? ' selected' : ''}`;
      btn.dataset.bossId = boss.id;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', selected ? 'true' : 'false');

      let statusText = '可挑戰';
      let statusCls = '';
      if (defeated) {
        const m = Math.floor((best || 0) / 60);
        const s = Math.floor((best || 0) % 60).toString().padStart(2, '0');
        statusText = typeof best === 'number' ? `已討伐 ${m}:${s}` : '已討伐';
        statusCls = 'defeated';
      }

      const top = document.createElement('div');
      top.className = 'boss-card-top';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'boss-card-name';
      nameSpan.textContent = `${numerals[boss.index - 1] || boss.index}. ${boss.name}`;
      const statusSpan = document.createElement('span');
      statusSpan.className = `boss-card-status ${statusCls}`;
      statusSpan.textContent = statusText;
      top.appendChild(nameSpan);
      top.appendChild(statusSpan);

      const meta = document.createElement('div');
      meta.className = 'boss-card-meta';
      // Hide moveset/style spoilers until the player has actually defeated this Boss!
      meta.textContent = defeated ? `${boss.arenaName}・${boss.styleTag}` : boss.arenaName;

      btn.appendChild(top);
      btn.appendChild(meta);

      btn.addEventListener('click', () => onSelect(boss.id));
      this.bossRosterList.appendChild(btn);
    }

    const active = roster.find((b) => b.id === selectedId) || roster[0];
    if (this.startBtn && active) {
      this.startBtn.textContent = `踏入霧門 — 挑戰${active.name.split('・')[0]}`;
    }
  }

  showResult(victory, stats, nextBoss = null) {
    this.hud.classList.add('hidden');
    this.resultScreen.classList.remove('hidden');
    this.resultBanner.classList.toggle('victory', victory);
    this.resultEn.textContent = victory ? 'HEIR OF FIRE DESTROYED' : 'YOU DIED';
    this.resultZh.textContent = victory ? '薪 王 已 滅' : '陣　亡';

    if (this.nextBossBtn) {
      if (victory && nextBoss) {
        this.nextBossBtn.textContent = `挑戰下一王：${nextBoss.name}`;
        this.nextBossBtn.classList.remove('hidden');
      } else {
        this.nextBossBtn.classList.add('hidden');
      }
    }

    const mins = Math.floor(stats.time / 60);
    const secs = Math.floor(stats.time % 60).toString().padStart(2, '0');
    this.resultStats.innerHTML = `
      <span class="stat-item">戰鬥時間<strong>${mins}:${secs}</strong></span>
      <span class="stat-item">成功彈反<strong>${stats.parries} 次</strong></span>
      <span class="stat-item">致命一擊<strong>${stats.criticals} 次</strong></span>
      <span class="stat-item">完美閃避<strong>${stats.perfectDodges} 次</strong></span>
      <span class="stat-item">受擊次數<strong>${stats.hitsTaken} 次</strong></span>
    `;
  }

  addBossDamageNumber(dmg) {
    this.comboDamage += dmg;
    this.comboDamageTimer = 2.4;
    this.bossDamageCounter.textContent = `${this.comboDamage}`;
    this.trainingDamageCounter.textContent = `傷害 ${this.comboDamage}`;
  }

  flashDamage() {
    this.damageFlash.style.opacity = '1';
    clearTimeout(this._dmgFlashTimeout);
    this._dmgFlashTimeout = setTimeout(() => {
      this.damageFlash.style.opacity = '0';
    }, 140);
  }

  flashParry() {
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

    // Estus Flask
    this.flaskCount.textContent = isTraining ? '∞' : `${player.flasks}`;
    this.flaskBox.classList.toggle('empty', !isTraining && player.flasks <= 0);

    // Lock-on & Guard indicators (displayed ONLY in Training Grounds; hidden in Boss battles for clean HUD)
    this.lockonPill.classList.toggle('hidden', !isTraining);
    this.lockonPill.classList.toggle('active', lockedOn);
    this.lockonText.textContent = lockedOn ? '已鎖定人偶 (Tab)' : '自由視角 (Tab)';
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

    // 3D -> 2D projection for Lock-On Reticle (snaps cleanly to Nox OR Luna!)
    const reticleTarget = lockedTarget || target;
    if (reticleTarget && target && target.state !== 'DEAD' && player.state !== 'DEAD') {
      reticleTarget.rig.chestAnchor.getWorldPosition(this._projVec);
      this._projVec.project(camera);
      const inFront = this._projVec.z < 1;
      const sx = (this._projVec.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-this._projVec.y * 0.5 + 0.5) * window.innerHeight;

      if (lockedOn && inFront) {
        this.lockonReticle.classList.remove('hidden');
        this.lockonReticle.style.left = `${sx}px`;
        this.lockonReticle.style.top = `${sy}px`;
      } else {
        this.lockonReticle.classList.add('hidden');
      }
    } else {
      this.lockonReticle.classList.add('hidden');
    }
  }

  _updateTrainingTelemetry(player) {
    let label = '待機 IDLE';
    let winText = '準備就緒';
    let winClass = 'training-window';

    if (player.state === 'IDLE') {
      if (player.isBlocking) {
        label = '舉盾防禦 BLOCK';
        winText = '防禦減傷中';
      } else if (player.isSprinting) {
        label = '衝刺 SPRINT';
        winText = '消耗精力中';
      }
    } else if (player.state === 'ROLL') {
      label = '翻滾 ROLL';
      if (player.isInvulnerable()) {
        winText = '無敵幀 ACTIVE';
        winClass = 'training-window active-iframe';
      } else {
        winText = '收招硬直';
      }
    } else if (player.state === 'LIGHT') {
      label = `輕攻擊 ${player.comboStep}/3 斜劈`;
      winText = '揮砍判定';
    } else if (player.state === 'HEAVY_CHARGE') {
      const pct = Math.round(player.chargeRatio * 100);
      label = `蓄力重擊 ${pct}%`;
      winText = pct >= 85 ? '即將滿蓄力！' : '蓄力聚氣中';
      winClass = 'training-window active-charge';
    } else if (player.state === 'HEAVY') {
      label = player.chargeRatio >= 0.9 ? '滿蓄力重擊！' : '重攻擊 HEAVY';
      winText = player.chargeRatio >= 0.9 ? '超高削韌' : '重斬判定';
      if (player.chargeRatio >= 0.9) winClass = 'training-window active-charge';
    } else if (player.state === 'PARRY') {
      label = '盾牌格擋 PARRY';
      if (player.isParryActive()) {
        winText = '彈反有效幀！';
        winClass = 'training-window active-parry';
      } else if (player.stateTimer < player.parryStartup) {
        winText = '前搖收盾';
      } else {
        winText = '後搖收招';
      }
    } else if (player.state === 'PARRY_SUCCESS') {
      label = '完美彈反！';
      winText = '可接致命一擊';
      winClass = 'training-window active-parry';
    } else if (player.state === 'GUARD_BREAK') {
      label = '防禦崩潰';
      winText = '精力歸零破防';
    } else if (player.state === 'CRITICAL') {
      label = '致命一擊';
      winText = '處決演武人偶';
      winClass = 'training-window active-charge';
    } else if (player.state === 'HITSTUN') {
      label = '受擊硬直';
      winText = '演武場無傷害';
    } else if (player.state === 'HEAL') {
      label = '飲用原素瓶';
      winText = '練習動作';
    }

    this.trainingActionLabel.textContent = label;
    this.trainingWindowBadge.textContent = winText;
    this.trainingWindowBadge.className = winClass;
    this.trainingChargeFill.style.width = `${Math.round(player.chargeRatio * 100)}%`;
  }
}
