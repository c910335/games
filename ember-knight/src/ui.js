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
    this.bossPoiseFill = document.getElementById('boss-poise-fill');
    this.bossPoiseTrack = this.bossPoiseFill.parentElement;
    this.bossDamageCounter = document.getElementById('boss-damage-counter');

    this.lockonReticle = document.getElementById('lockon-reticle');

    this.damageFlash = document.getElementById('damage-flash');
    this.parryFlash = document.getElementById('parry-flash');

    this.comboDamage = 0;
    this.comboDamageTimer = 0;
    this._projVec = new THREE.Vector3();
  }

  showTitle() {
    this.titleScreen.classList.remove('hidden');
    this.hud.classList.add('hidden');
    this.resultScreen.classList.add('hidden');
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
  }

  showResult(victory, stats) {
    this.hud.classList.add('hidden');
    this.resultScreen.classList.remove('hidden');
    this.resultBanner.classList.toggle('victory', victory);
    this.resultEn.textContent = victory ? 'HEIR OF FIRE DESTROYED' : 'YOU DIED';
    this.resultZh.textContent = victory ? '薪 王 已 滅' : '陣　亡';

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

  update(dt, player, target, camera, lockedOn, isTraining = false) {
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

    // Lock-on & Guard indicators
    this.lockonPill.classList.toggle('active', lockedOn);
    this.lockonText.textContent = lockedOn
      ? (isTraining ? '已鎖定人偶 (Tab)' : '已鎖定 (Tab)')
      : '自由視角 (Tab)';
    this.guardPill.classList.toggle('hidden', !player.isBlocking);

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
      // Boss HP & Poise
      const bossHpPct = (target.hp / target.maxHp) * 100;
      const bossPoisePct = (target.poise / target.maxPoise) * 100;
      this.bossHpFill.style.width = `${bossHpPct}%`;
      this.bossHpTrail.style.width = `${bossHpPct}%`;
      this.bossPoiseFill.style.width = `${bossPoisePct}%`;
      this.bossPoiseTrack.classList.toggle('staggered', target.state === 'STAGGERED');
    }

    // 3D -> 2D projection for Lock-On Reticle
    if (target && target.state !== 'DEAD' && player.state !== 'DEAD') {
      target.rig.chestAnchor.getWorldPosition(this._projVec);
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
