import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';

export function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function smoothstep(p) {
  const c = Math.max(0, Math.min(1, p));
  return c * c * (3 - 2 * c);
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * Shared Base AI & Articulation Controller for all Pantheon Bosses (#1–#10).
 * Supports:
 *  - Flinch & selective Hyper-Armor (`flinchMode: 'none' | 'light' | 'heavy'`)
 *  - Giant / Colossal Boss scaling (`isGiant`, custom collision/melee/crit/camera sizing)
 *  - Airborne flight & articulated flapping wings (`_isAirborne()`, `leftWing`/`rightWing`)
 *  - Multi-style Grabs: `'hurl'` (Hoist & Throw), `'maul'` (3-Bite Feral Maul), `'behead'` (Scythe Hook), `'parry_riposte'`
 *  - Exponential cape damping (`_capeX`, probe-safe when `dt === 0`)
 *  - Shared poise break, Parry deflection whip-back, Critical Riposte alignment, Phase transitions, and 3-stage death.
 */
export class BaseBossController {
  constructor(rig, vfx, sound, trail, cfg = {}) {
    this.rig = rig;
    this.vfx = vfx;
    this.sound = sound;
    this.trail = trail;

    this.baseMaxHp = cfg.maxHp ?? 1850;
    this.maxHp = this.baseMaxHp;
    this.maxPoise = cfg.maxPoise ?? 135;
    this.poiseDecayDelayDur = cfg.poiseDecayDelayDur ?? 4.2;
    this.poiseDecayRate = cfg.poiseDecayRate ?? 12;
    this.p2Threshold = cfg.p2Threshold ?? 0.55;
    this.basePhases =
      Array.isArray(cfg.phases) && cfg.phases.length >= 2
        ? cfg.phases.map((p) => ({ ...p }))
        : [
            { maxHp: this.baseMaxHp, trigger: 'threshold', threshold: this.p2Threshold },
            { maxHp: this.baseMaxHp },
          ];
    this.hpMultiplier = 1.0;
    this.phases = this.basePhases.map((p) => ({ ...p }));
    this.maxPhases = this.phases.length;
    this.moveSpeedP1 = cfg.moveSpeedP1 ?? 3.7;
    this.moveSpeedP2 = cfg.moveSpeedP2 ?? 4.5;
    this.moveSpeedP3 = cfg.moveSpeedP3 ?? (this.moveSpeedP2 + 0.55);
    this.strafeSpeed = cfg.strafeSpeed ?? 2.5;
    this.strafeSpeedMid = cfg.strafeSpeedMid ?? (this.strafeSpeed * 1.1);
    this.neutralFwdCreep = cfg.neutralFwdCreep ?? 0.65;
    this.closeBackpedalSpeed = cfg.closeBackpedalSpeed ?? 0;
    this.preferredClose = cfg.preferredClose ?? 2.4;
    this.preferredFar = cfg.preferredFar ?? 4.6;
    this.yawTurnSpeed = cfg.yawTurnSpeed ?? 7.2;
    this.walkRateFar = cfg.walkRateFar ?? 8.0;
    this.walkRateClose = cfg.walkRateClose ?? 5.8;
    this.walkRateMid = cfg.walkRateMid ?? 6.5;
    this.strafeTimerBase = cfg.strafeTimerBase ?? 1.3;
    this.strafeTimerRand = cfg.strafeTimerRand ?? 1.4;
    this.initialAttackCooldown = cfg.initialAttackCooldown ?? 1.0;
    this.initialGrabCooldown = cfg.initialGrabCooldown ?? 4.5;
    this.staggerParryDur = cfg.staggerParryDur ?? 2.45;
    this.staggerPoiseDur = cfg.staggerPoiseDur ?? 2.15;
    this.criticalRecoverDur = cfg.criticalRecoverDur ?? 1.25;
    this.flinchDur = cfg.flinchDur ?? 0.42;
    this.flinchKnockback = cfg.flinchKnockback ?? 3.2;
    this.maxHitYBase = cfg.maxHitYBase ?? 2.65;

    this.baseBodyY = cfg.baseBodyY ?? (rig.baseBodyY ?? 1.46);
    this.kneelBodyY = cfg.kneelBodyY ?? 1.05;
    this.baseCapeX = cfg.baseCapeX ?? 0.16;
    this.capeWalkScale = cfg.capeWalkScale ?? 0.36;
    this.legSwingAmp = cfg.legSwingAmp ?? 0.42;
    this.p1TrailColor = cfg.p1TrailColor ?? 0xc8d8ee;
    this.p1TrailAlpha = cfg.p1TrailAlpha ?? 0.42;
    this.p2TrailColor = cfg.p2TrailColor ?? 0xff7b28;
    this.p2TrailAlpha = cfg.p2TrailAlpha ?? 0.65;
    this.p3TrailColor = cfg.p3TrailColor ?? 0xfff0a8;
    this.p2BurstColor = cfg.p2BurstColor ?? 0xff7b28;
    this.p2BurstDamage = cfg.p2BurstDamage ?? 205;
    this.p2BurstStamina = cfg.p2BurstStamina ?? 42;
    this.p2BurstKnockback = cfg.p2BurstKnockback ?? 4.4;
    this.p2BurstShake = cfg.p2BurstShake ?? 0.66;
    this.p3BurstColor = cfg.p3BurstColor ?? this.p2BurstColor;
    this.parrySparkColor = cfg.parrySparkColor ?? 0xfff0a8;
    this.staggerRingColor = cfg.staggerRingColor ?? 0xffd566;
    this.deathColor = cfg.deathColor ?? 0xd9e8ff;
    this.deathColorAlt = cfg.deathColorAlt ?? this.deathColor;
    this.hasGrab = Boolean(cfg.hasGrab);
    this.grabStyle = cfg.grabStyle ?? 'hurl'; // 'hurl' | 'maul' | 'behead' | 'parry_riposte'
    this.staggerStyle = cfg.staggerStyle ?? 'kneel'; // 'kneel' | 'giant_prone'
    this.grabDmg1 = cfg.grabDmg1 ?? 120;
    this.grabDmg2P1 = cfg.grabDmg2P1 ?? 235;
    this.grabDmg2P2 = cfg.grabDmg2P2 ?? 285;
    this.fireP2 = Boolean(cfg.fireP2);
    this.levitateOnRevive = Boolean(cfg.levitateOnRevive);

    // Flinch / Hyper-Armor settings
    this.flinchMode = cfg.flinchMode ?? 'none'; // 'none' | 'light' | 'heavy'
    this.maxConsecutiveFlinches = cfg.maxConsecutiveFlinches ?? 2;

    // Giant / Large scale & Phase Metamorphosis ergonomics
    this.baseRigScale = rig.rigScale ?? 1.0;
    this.phaseScales = Array.isArray(cfg.phaseScales)
      ? cfg.phaseScales
      : [this.baseRigScale, this.baseRigScale, this.baseRigScale];
    this.rigScale = this.phaseScales[0] ?? this.baseRigScale;
    this.baseCollisionRadius = cfg.collisionRadius ?? 1.48;
    this.baseMeleeHitRadiusBonus = cfg.meleeHitRadiusBonus ?? 0;
    this.baseCritRangeBonus = cfg.critRangeBonus ?? 0;
    this.baseCritStandOffBonus = cfg.critStandOffBonus ?? 0;
    this.baseCameraDist = cfg.cameraDist ?? 7.8;
    this.baseCameraHeight = cfg.cameraHeight ?? 3.9;
    this.baseCameraLookY = cfg.cameraLookY ?? 1.75;
    this.baseKneelBodyY = cfg.kneelBodyY ?? 1.05;
    this.dynamicKneelChestOffset = cfg.dynamicKneelChestOffset ?? null;

    this.isGiant = Boolean(cfg.isGiant);
    this.collisionRadius = this.baseCollisionRadius;
    this.meleeHitRadiusBonus = this.baseMeleeHitRadiusBonus;
    this.critRangeBonus = this.baseCritRangeBonus;
    this.critStandOffBonus = this.baseCritStandOffBonus;
    this.cameraDist = this.baseCameraDist;
    this.cameraHeight = this.baseCameraHeight;
    this.cameraLookY = this.baseCameraLookY;

    this.reset();
  }

  _setDynamicScale(scale) {
    this.rigScale = scale;
    this.rig.root.scale.setScalar(scale);
    const ratio = scale / Math.max(0.1, this.baseRigScale);
    this.collisionRadius = this.baseCollisionRadius * Math.pow(ratio, 0.75);
    this.meleeHitRadiusBonus = this.baseMeleeHitRadiusBonus + Math.max(0, (scale - this.baseRigScale) * 0.95);
    this.critRangeBonus = this.baseCritRangeBonus + Math.max(0, (scale - this.baseRigScale) * 0.85);
    this.critStandOffBonus = this.baseCritStandOffBonus + Math.max(0, (scale - this.baseRigScale) * 0.72);
    this.cameraDist = this.baseCameraDist + Math.max(0, (scale - this.baseRigScale) * 2.6);
    this.cameraHeight = this.baseCameraHeight + Math.max(0, (scale - this.baseRigScale) * 0.9);
    this.cameraLookY = this.baseCameraLookY + Math.max(0, (scale - this.baseRigScale) * 0.75);
    if (this.dynamicKneelChestOffset !== null) {
      this.kneelBodyY = Math.max(0.42, 1.45 / scale - this.dynamicKneelChestOffset);
    }
  }

  _applyPhaseVisuals(phase) {
    const p2 = phase >= 2;
    const p3 = phase >= 3;
    if (this.rig.p1OnlyVisuals) this.rig.p1OnlyVisuals.visible = !p2;
    if (this.rig.phase2Visuals) {
      this.rig.phase2Visuals.visible = p2;
      this.rig.phase2Visuals.scale.setScalar(p3 ? 1.12 : 1.0);
    }
    if (this.rig.phase3Visuals) {
      this.rig.phase3Visuals.visible = p3;
      this.rig.phase3Visuals.scale.setScalar(1.0);
    }
    if (this.rig.p2BladeAura) {
      this.rig.p2BladeAura.visible = p2;
      this.rig.p2BladeAura.scale.setScalar(p3 ? 1.16 : 1.0);
    }
    if (this.rig.p2OffhandAura) {
      this.rig.p2OffhandAura.visible = p2;
      this.rig.p2OffhandAura.scale.setScalar(p3 ? 1.14 : 1.0);
    }
    if (this.rig.luna?.phase2Visuals) {
      this.rig.luna.phase2Visuals.visible = p2;
      this.rig.luna.root.scale.setScalar(p2 ? 1.18 : 1.0);
    }
    if (this.rig.applyArmorPhase) this.rig.applyArmorPhase(phase);
  }

  setHpMultiplier(mult = 1.0) {
    this.hpMultiplier = Math.max(0.5, Number(mult) || 1.0);
    this.phases = this.basePhases.map((p) => ({
      ...p,
      maxHp: Math.round(p.maxHp * this.hpMultiplier),
    }));
  }

  reset() {
    this.phase = 1;
    this.maxHp = this.phases[0].maxHp;
    this.hp = this.maxHp;
    this.poise = 0;
    this.poiseDecayDelay = 0;

    this.state = 'NEUTRAL'; // NEUTRAL | ATTACK | FLINCH | GRAB_EXECUTION | PHASE_TRANSITION | STAGGERED | CRITICAL_VICTIM | CRITICAL_RECOVER | DEAD
    this.stateTimer = 0;
    this.attackCooldown = this.initialAttackCooldown;
    this.grabCooldown = this.initialGrabCooldown;
    this.strafeDir = 1;
    this.strafeTimer = this.strafeTimerBase + 0.5;
    this.flinchCount = 0;
    this.flinchResetTimer = 0;
    this.elapsedAnim = 0;
    this.transitionType = 'threshold'; // 'threshold' | 'revive'
    this.transitionDuration = 3.35;
    this.isReviving = false;
    this.pendingNextMaxHp = this.maxHp;
    this.pendingThresholdAfterStandup = false;

    this.currentAttack = null;
    this.attackTimer = 0;
    this.swingFlags = {};
    this.staggerFromParry = false;
    this.grabStage1Done = false;
    this.grabStage2Done = false;
    this.grabBiteCount = 0;
    this.deathKneeDone = false;
    this.deathFallDone = false;

    this.pos = this.rig.root.position;
    this.pos.set(0, 0, -6.5);
    this.yaw = 0;
    this.rig.root.rotation.set(0, this.yaw, 0);
    this.rig.root.visible = true;

    this.leapStart = new THREE.Vector3();
    this.leapTarget = new THREE.Vector3();
    this.walkCycle = 0;
    this._capeX = this.baseCapeX;
    this._lastAttack = null;
    this._curPose = null;
    this._blendFrom = null;
    this._blendTimer = 1;
    this._blendDuration = 0.001;
    this._lastPoseKey = '';

    this.rig.bladeCoreMat.emissiveIntensity = 0.35;
    this.rig.emberMat.emissiveIntensity = 1.7;
    this.rig.bladeLight.intensity = 0;
    if (this.rig.daggerLight) this.rig.daggerLight.intensity = 0;
    this.rig.critSigilMat.opacity = 0;
    this.rig.parryGlintMat.opacity = 0;
    if (this.rig.grabGlowMat) this.rig.grabGlowMat.opacity = 0;
    if (this.rig.grabLight) this.rig.grabLight.intensity = 0;
    if (this.rig.jawPivot) this.rig.jawPivot.rotation.set(0, 0, 0);
    this.kneelBodyY = this.baseKneelBodyY;
    this._setDynamicScale(this.phaseScales[0] ?? this.baseRigScale);
    this._applyPhaseVisuals(1);

    for (const m of this.rig.armorMaterials) {
      if (m.transparent) {
        m.transparent = false;
        m.depthWrite = true;
        m.needsUpdate = true;
      }
      m.opacity = 1.0;
    }

    this._onReset();
    this._animatePose(0);
    this.rig.root.updateMatrixWorld(true);
    this.trail.setColor(this.p1TrailColor, this.p1TrailAlpha);
    this.trail.clear();
  }

  _onReset() {}
  _isAirborneLeap() {
    return false;
  }
  _isAirborne() {
    if (this.state === 'PHASE_TRANSITION' && this.transitionType === 'revive' && this.levitateOnRevive) {
      return true;
    }
    return this._isAirborneLeap();
  }
  _hasCurrentHyperArmor() {
    return true;
  }
  _onFlinchEscape() {
    return false;
  }

  _hasNextPhase() {
    return this.phase < this.maxPhases;
  }

  _currentPhaseCfg() {
    return this.phases[this.phase - 1] || this.phases[this.phases.length - 1];
  }

  takeDamage(amount, poiseDamage, callbacks, opts = {}) {
    if (this.state === 'DEAD') return 0;

    // During a Full-Bar Revive transition, Boss is invulnerable while kneeling & refilling HP!
    if (this.state === 'PHASE_TRANSITION') {
      if (this.transitionType === 'revive') return 0;
      const mitigated = Math.max(1, Math.round(amount * 0.25));
      this.hp = Math.max(1, this.hp - mitigated);
      return mitigated;
    }

    const curCfg = this._currentPhaseCfg();
    const hasNext = this._hasNextPhase();
    // Prevent massive burst damage from skipping a threshold phase into premature death
    const minHp = opts.preventLethal || (hasNext && curCfg.trigger === 'threshold') ? 1 : 0;
    this.hp = Math.max(minHp, this.hp - amount);

    if (this.hp <= 0) {
      if (hasNext && curCfg.trigger === 'revive') {
        if (this.state !== 'CRITICAL_VICTIM' && this.state !== 'GRAB_EXECUTION') {
          this._startNextPhase(callbacks, 'revive');
        }
        return amount;
      }
      this._die(callbacks);
      return amount;
    }

    if (
      hasNext &&
      curCfg.trigger === 'threshold' &&
      this.hp <= this.maxHp * (curCfg.threshold ?? this.p2Threshold) &&
      this.state !== 'CRITICAL_VICTIM' &&
      this.state !== 'CRITICAL_RECOVER' &&
      this.state !== 'GRAB_EXECUTION'
    ) {
      this._startNextPhase(callbacks, 'threshold');
      return amount;
    }

    if (
      this.state !== 'STAGGERED' &&
      this.state !== 'CRITICAL_VICTIM' &&
      this.state !== 'CRITICAL_RECOVER' &&
      this.state !== 'PHASE_TRANSITION' &&
      this.state !== 'GRAB_EXECUTION'
    ) {
      this.poise = Math.min(this.maxPoise, this.poise + poiseDamage);
      this.poiseDecayDelay = this.poiseDecayDelayDur;
      if (this.poise >= this.maxPoise) {
        this.triggerStagger(false, callbacks);
        return amount;
      }

      // Non-hyper-armor Bosses can flinch & have non-hyper-armor attacks interrupted!
      if (this.flinchMode !== 'none' && !opts.hitPartner) {
        const heavyHit = Boolean(opts.isHeavy || opts.isCharged);
        const qualifies = this.flinchMode === 'light' || heavyHit;
        const hasArmor = this.state === 'ATTACK' && this._hasCurrentHyperArmor();
        if (qualifies && !hasArmor) {
          this.flinchCount += 1;
          this.flinchResetTimer = 1.65;
          if (this.flinchCount > this.maxConsecutiveFlinches) {
            this.flinchCount = 0;
            // Anti-stunlock escape counter (e.g., mist blink / dash counter)!
            if (!this._onFlinchEscape()) {
              // Gain brief poise reset back to neutral if no escape move
            }
          } else {
            this._enterFlinch();
          }
        }
      }
    }
    return amount;
  }

  _enterFlinch() {
    this.state = 'FLINCH';
    this.stateTimer = 0;
    this.currentAttack = null;
    this.swingFlags = {};
    this.rig.parryGlintMat.opacity = 0;
    if (this.rig.grabGlowMat) this.rig.grabGlowMat.opacity = 0;
    if (this.rig.grabLight) this.rig.grabLight.intensity = 0;
  }

  triggerStagger(fromParry, callbacks) {
    if (this.state === 'DEAD') return;
    this.state = 'STAGGERED';
    this.stateTimer = 0;
    this.poise = this.maxPoise;
    this.staggerFromParry = Boolean(fromParry);
    this.currentAttack = null;
    this.flinchCount = 0;
    this.rig.parryGlintMat.opacity = 0;
    if (this.rig.grabGlowMat) this.rig.grabGlowMat.opacity = 0;
    if (this.rig.grabLight) this.rig.grabLight.intensity = 0;

    if (fromParry) {
      const bladePos = new THREE.Vector3();
      this.rig.swordBase.getWorldPosition(bladePos);
      this.vfx.spawnBurst(bladePos, { count: 28, color: this.parrySparkColor, speed: 11, life: 0.48, size: 1.1, upBias: 4.5 });
      this.sound.playStagger(true);
    } else {
      this.sound.playStagger(false);
      this.vfx.spawnRing(this.pos, { color: this.staggerRingColor, startScale: 0.5, endScale: 5.0 * Math.min(1.6, this.rigScale), life: 0.45 });
    }
    callbacks.onBossStagger(fromParry);
  }

  enterCriticalVictim() {
    this.state = 'CRITICAL_VICTIM';
    this.stateTimer = 0;
    this.poise = 0;
    this.rig.critSigilMat.opacity = 0;
  }

  exitCriticalVictim(callbacks) {
    if (this.state === 'DEAD') return;
    const curCfg = this._currentPhaseCfg();
    const hasNext = this._hasNextPhase();
    if (this.hp <= 0) {
      if (hasNext && curCfg.trigger === 'revive') {
        const back = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        this.pos.addScaledVector(back, 1.0);
        this._startNextPhase(callbacks, 'revive');
        return;
      }
      this._die(callbacks);
      return;
    }

    // Enter weighted stand-up animation (CRITICAL_RECOVER) instead of snapping upright!
    this.pendingThresholdAfterStandup =
      hasNext && curCfg.trigger === 'threshold' && this.hp <= this.maxHp * (curCfg.threshold ?? this.p2Threshold);
    this.state = 'CRITICAL_RECOVER';
    this.stateTimer = 0;
    this.swingFlags = {};
  }

  _startNextPhase(callbacks, triggerType = 'threshold') {
    const nextPhase = Math.min(this.maxPhases, this.phase + 1);
    const nextCfg = this.phases[nextPhase - 1] || this.phases[this.phases.length - 1];
    this.phase = nextPhase;
    this.state = 'PHASE_TRANSITION';
    this.stateTimer = 0;
    this.transitionType = triggerType;
    this.transitionDuration = triggerType === 'revive' ? (nextPhase >= 3 ? 5.35 : 5.10) : 3.35;
    this.isReviving = triggerType === 'revive';
    this.pendingNextMaxHp = nextCfg.maxHp;
    this.morphStartScale = this.rigScale;
    this.morphTargetScale = this.phaseScales[nextPhase - 1] ?? this.phaseScales[this.phaseScales.length - 1] ?? this.baseRigScale;

    this.currentAttack = null;
    this.swingFlags = {};
    this.poise = 0;
    this.flinchCount = 0;
    this.rig.parryGlintMat.opacity = 0;
    this.rig.critSigilMat.opacity = 0;
    if (this.rig.grabGlowMat) this.rig.grabGlowMat.opacity = 0;
    if (this.rig.grabLight) this.rig.grabLight.intensity = 0;

    if (triggerType === 'revive') {
      // Dramatic false-defeat hush before resurrection surge kicks in at t = 1.20s!
      this.hp = 0;
      this.sound.playStagger(true);
      if (callbacks.onReviveSilence) callbacks.onReviveSilence();
    } else {
      this.sound.playPhaseTransition();
      if (callbacks.onPhaseChange) callbacks.onPhaseChange(this.phase);
      else if (callbacks.onPhase2Start) callbacks.onPhase2Start();
    }
  }

  _startPhase2(callbacks) {
    this._startNextPhase(callbacks, 'threshold');
  }

  _die(callbacks) {
    if (this.state === 'DEAD') return;
    this.state = 'DEAD';
    this.stateTimer = 0;
    this.deathKneeDone = false;
    this.deathFallDone = false;
    this.hp = 0;
    this.poise = 0;
    this.currentAttack = null;
    this.rig.critSigilMat.opacity = 0;
    this.rig.parryGlintMat.opacity = 0;
    this.rig.bladeLight.intensity = 0;
    if (this.rig.daggerLight) this.rig.daggerLight.intensity = 0;
    if (this.rig.grabGlowMat) this.rig.grabGlowMat.opacity = 0;
    if (this.rig.grabLight) this.rig.grabLight.intensity = 0;
    if (this.rig.p2BladeAura) this.rig.p2BladeAura.visible = false;
    if (this.rig.p2OffhandAura) this.rig.p2OffhandAura.visible = false;
    if (this.rig.shieldParryWard) this.rig.shieldParryWard.visible = false;
    if (this.rig.shieldParryWardMat) this.rig.shieldParryWardMat.opacity = 0;

    this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.55 * this.rigScale, 0)), {
      count: 34,
      color: this.deathColor,
      speed: 5.5,
      life: 1.15,
      gravity: -2.0,
      size: 1.05 * Math.min(1.5, this.rigScale),
      upBias: 2.8,
    });
    this.sound.playVictory();
    callbacks.onBossDeath();
  }

  update(dt, player, callbacks) {
    this.elapsedAnim += dt;
    if (!this._isAirborne() && this.pos.y > 0) {
      this.pos.y = Math.max(0, this.pos.y - 18 * dt);
    }

    if (this.state === 'DEAD') {
      this.stateTimer += dt;
      this._animateDeath(dt);
      this.trail.update(this.rig.swordBase, this.rig.swordTip, false);
      return;
    }

    if (this.flinchResetTimer > 0) {
      this.flinchResetTimer -= dt;
      if (this.flinchResetTimer <= 0) this.flinchCount = 0;
    }

    if (this.state !== 'STAGGERED' && this.poise > 0) {
      if (this.poiseDecayDelay > 0) this.poiseDecayDelay -= dt;
      else this.poise = Math.max(0, this.poise - this.poiseDecayRate * dt);
    }

    if (this.phase >= 2 && !(this.state === 'PHASE_TRANSITION' && !this.swingFlags.burst)) {
      const p3 = this.phase >= 3;
      const now = performance.now();
      this.rig.bladeCoreMat.emissiveIntensity = (p3 ? 2.55 : 1.7) + Math.sin(now * (p3 ? 0.018 : 0.013)) * (p3 ? 0.55 : 0.4);
      this.rig.emberMat.emissiveIntensity = p3 ? 2.65 + Math.sin(now * 0.016) * 0.4 : 1.95;
      this.rig.bladeLight.intensity = (p3 ? 14.5 : 10) + Math.sin(now * 0.015) * (p3 ? 3.8 : 2.8);
      if (this.rig.daggerLight) {
        this.rig.daggerLight.intensity = (p3 ? 8 : 6) + Math.cos(now * 0.015) * 2.0;
      }
      if (p3 && this.rig.phase3Visuals) {
        const pulse = 1.0 + Math.sin(now * 0.010) * 0.05;
        this.rig.phase3Visuals.scale.setScalar(pulse);
      } else if (p3 && this.rig.phase2Visuals) {
        const pulse = 1.12 + Math.sin(now * 0.011) * 0.06;
        this.rig.phase2Visuals.scale.setScalar(pulse);
      }
      if (Math.random() < (p3 ? 0.50 : 0.25)) {
        const tipPos = new THREE.Vector3();
        this.rig.swordTip.getWorldPosition(tipPos);
        this.vfx.spawnBurst(tipPos, {
          count: p3 ? 2 : 1,
          color: p3 ? this.p3TrailColor : this.p2TrailColor,
          speed: p3 ? 2.0 : 1.3,
          life: p3 ? 0.36 : 0.28,
          gravity: -2.8,
          size: p3 ? 0.78 : 0.6,
          upBias: 1.5,
        });
      }
    }

    this.stateTimer += dt;
    if (this.grabCooldown > 0) this.grabCooldown = Math.max(0, this.grabCooldown - dt);
    this.rig.parryGlintMat.opacity = 0;
    if (this.rig.grabGlowMat) this.rig.grabGlowMat.opacity = 0;
    if (this.rig.grabLight) this.rig.grabLight.intensity = 0;
    let emitTrail = false;

    const toPlayer = new THREE.Vector3().subVectors(player.pos, this.pos);
    toPlayer.y = 0;
    const dist = toPlayer.length();
    const targetYaw = Math.atan2(toPlayer.x, toPlayer.z);

    if (this.state === 'NEUTRAL') {
      this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * this.yawTurnSpeed));
      this.attackCooldown -= dt;
      this.strafeTimer -= dt;
      if (this.strafeTimer <= 0) {
        this.strafeDir *= -1;
        this.strafeTimer = this.strafeTimerBase + Math.random() * this.strafeTimerRand;
      }

      const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const moveSpeed =
        this.phase >= 3 ? this.moveSpeedP3 : this.phase === 2 ? this.moveSpeedP2 : this.moveSpeedP1;
      const preferredClose = this.preferredClose + this.meleeHitRadiusBonus;
      const preferredFar = this.preferredFar + this.meleeHitRadiusBonus * 1.4;

      if (dist > preferredFar) {
        this.pos.addScaledVector(fwd, moveSpeed * dt);
        this.walkCycle += dt * (this.isGiant ? 4.4 : this.walkRateFar);
      } else if (dist < preferredClose) {
        this.pos.addScaledVector(right, this.strafeDir * this.strafeSpeed * dt);
        if (this.closeBackpedalSpeed > 0) {
          this.pos.addScaledVector(fwd, -this.closeBackpedalSpeed * dt);
        }
        this.walkCycle += dt * (this.isGiant ? 3.5 : this.walkRateClose);
      } else {
        this.pos.addScaledVector(right, this.strafeDir * this.strafeSpeedMid * dt);
        this.pos.addScaledVector(fwd, this.neutralFwdCreep * dt);
        this.walkCycle += dt * (this.isGiant ? 3.8 : this.walkRateMid);
      }

      if (this.attackCooldown <= 0 && player.state !== 'DEAD') {
        const prevAtk = this._lastAttack;
        // Snapshot mutable special/grab cooldowns so a rejected repeat roll never burns a cooldown!
        const savedGrabCd = this.grabCooldown;
        const savedFlightCd = this.flightCooldown;
        const savedAscCd = this.ascensionCooldown;
        const savedSpearCd = this.spearRainCooldown;
        this._pickAttack(dist, player);
        if (this.state === 'ATTACK' && this.currentAttack && this.currentAttack === prevAtk) {
          this.grabCooldown = savedGrabCd;
          if (savedFlightCd !== undefined) this.flightCooldown = savedFlightCd;
          if (savedAscCd !== undefined) this.ascensionCooldown = savedAscCd;
          if (savedSpearCd !== undefined) this.spearRainCooldown = savedSpearCd;
          this._pickAttack(dist, player);
        }
        if (this.state === 'ATTACK' && this.currentAttack) {
          this._lastAttack = this.currentAttack;
        }
      }
    } else if (this.state === 'FLINCH') {
      const back = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      if (this.stateTimer < 0.22) {
        this.pos.addScaledVector(back, this.flinchKnockback * (1 - this.stateTimer / 0.22) * dt);
      }
      if (this.stateTimer >= this.flinchDur) {
        this.state = 'NEUTRAL';
        this.attackCooldown = Math.min(this.attackCooldown, 0.35);
      }
    } else if (this.state === 'ATTACK') {
      emitTrail = this._updateAttack(dt, player, dist, targetYaw, callbacks);
    } else if (this.state === 'GRAB_EXECUTION') {
      if (this.grabStyle === 'maul') {
        this._updateMaulGrabExecution(dt, player, callbacks);
      } else if (this.grabStyle === 'behead') {
        emitTrail = this._updateBeheadGrabExecution(dt, player, callbacks);
      } else if (this.grabStyle === 'parry_riposte') {
        emitTrail = this._updateParryRiposteExecution(dt, player, targetYaw, callbacks);
      } else {
        this._updateGrabExecution(dt, player, callbacks);
      }
    } else if (this.state === 'CRITICAL_RECOVER') {
      const t = this.stateTimer;
      if (t < 0.34) {
        const back = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        this.pos.addScaledVector(back, 7.6 * (1 - t / 0.34) * dt);
      }
      if (!this.swingFlags.riseDust && t >= 0.38) {
        this.swingFlags.riseDust = true;
        this.sound.playRoll();
        this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), {
          count: 10,
          color: 0xc9bca4,
          speed: 3.4,
          life: 0.42,
          size: 0.8,
          upBias: 1.4,
        });
      }
      if (t >= 0.72) {
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 5.0));
      }
      if (t >= (this.staggerStyle === 'giant_prone' ? 1.45 : this.criticalRecoverDur)) {
        const curCfg = this._currentPhaseCfg();
        const shouldShift =
          this.pendingThresholdAfterStandup ||
          (this._hasNextPhase() &&
            curCfg.trigger === 'threshold' &&
            this.hp <= this.maxHp * (curCfg.threshold ?? this.p2Threshold));
        this.pendingThresholdAfterStandup = false;
        if (shouldShift) {
          this._startNextPhase(callbacks, 'threshold');
        } else {
          this.state = 'NEUTRAL';
          this.attackCooldown = 0.48;
        }
      }
    } else if (this.state === 'PHASE_TRANSITION') {
      this._updatePhaseTransition(dt, player, dist, targetYaw, callbacks);
    } else if (this.state === 'STAGGERED') {
      if (this.staggerFromParry && this.stateTimer < 0.36) {
        emitTrail = true;
        const back = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        this.pos.addScaledVector(back, 2.3 * (1 - this.stateTimer / 0.36) * dt);
      }
      if (this.staggerStyle === 'giant_prone') {
        if (!this.swingFlags.kneeHit && this.stateTimer >= 0.26) {
          this.swingFlags.kneeHit = true;
          this.sound.playRoll();
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), { count: 14, color: 0xc9bca4, speed: 4.5, life: 0.42, size: 0.9 });
          callbacks.onCameraShake(0.22);
        }
        if (!this.swingFlags.proneCrash && this.stateTimer >= 0.56) {
          this.swingFlags.proneCrash = true;
          this.sound.playGroundSlam(false);
          const crashPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 2.8, 0.1, Math.cos(this.yaw) * 2.8));
          this.vfx.spawnRing(crashPos, { color: 0xff9b42, startScale: 0.6, endScale: 5.2, life: 0.48 });
          this.vfx.spawnBurst(crashPos.clone().add(new THREE.Vector3(0, 0.25, 0)), { count: 24, color: 0xc9bca4, speed: 6.5, life: 0.5, size: 1.1 });
          callbacks.onCameraShake(0.45);
        }
      }

      const sigilFade = this.staggerFromParry
        ? Math.min(1, Math.max(0, (this.stateTimer - 0.30) / 0.24))
        : Math.min(1, this.stateTimer / 0.2);
      const pulse = (0.65 + Math.sin(this.stateTimer * 12) * 0.35) * sigilFade;
      this.rig.critSigilMat.opacity = pulse;
      this.rig.critSigil.rotation.y += dt * 3.6;
      this.rig.critRing.scale.setScalar(0.95 + pulse * 0.25);

      const staggerDur = this.staggerFromParry ? this.staggerParryDur : this.staggerPoiseDur;
      if (this.stateTimer >= staggerDur) {
        this.state = 'NEUTRAL';
        this.poise = 0;
        this.staggerFromParry = false;
        this.rig.critSigilMat.opacity = 0;
        this.attackCooldown = 0.65;
      }
    } else {
      this._updateCustomState(dt, player, dist, targetYaw, callbacks);
    }

    this._afterStateUpdate(dt, player, dist, targetYaw, callbacks);

    const maxR = ARENA_RADIUS - Math.max(1.1, this.collisionRadius * 0.72);
    const rLen = Math.hypot(this.pos.x, this.pos.z);
    if (rLen > maxR) {
      const scale = maxR / rLen;
      this.pos.x *= scale;
      this.pos.z *= scale;
    }

    this.rig.root.rotation.y = this.yaw;
    this._animatePose(dt);
    this.trail.update(this.rig.swordBase, this.rig.swordTip, emitTrail);
  }

  _getReviveFocalPos() {
    return this.pos;
  }

  _shouldFacePlayerDuringRevive() {
    return true;
  }

  _animateCustomPhaseTransitionPose() {
    return false;
  }

  _animateCustomGrabExecutionPose() {
    return false;
  }

  _updatePhaseTransition(dt, player, dist, targetYaw, callbacks) {
    const t = this.stateTimer;
    const p3 = this.phase >= 3;
    const burstColor = p3 ? this.p3BurstColor : this.p2BurstColor;
    const trailColor = p3 ? this.p3TrailColor : this.p2TrailColor;
    const scaleClamp = Math.min(1.45, this.rigScale);

    if (this.transitionType === 'revive') {
      // 5-Stage True Collapse-to-Ground -> Resurrection (~5.10s–5.35s):
      // 0.00 -> 0.85s: Drops onto one knee, glow dims
      // 0.85 -> 1.95s: Collapses completely onto the arena floor in false defeat (heavy thud + silence!)
      // 1.95 -> 3.45s: Eyes blaze awake, BGM surges in, HP bar smoothly refills 0% -> 100%, heaves up off floor!
      // 3.45 -> 4.30s: Cataclysmic awakening detonation + visual form ignition + secondary shockwave
      // 4.30 -> end  : Settle / descend into aggressive new stance
      if (t >= 2.20 && this._shouldFacePlayerDuringRevive()) {
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 4.5));
      }

      const focalPos = this._getReviveFocalPos();
      if (t < 1.95) {
        const dim = 1 - smoothstep(Math.min(1, t / 1.15));
        this.rig.emberMat.emissiveIntensity = 0.05 + 1.65 * dim;
        this.rig.bladeCoreMat.emissiveIntensity = 0.05 + 0.45 * dim;
        this.rig.bladeLight.intensity = 1.5 * dim;
        if (!this.swingFlags.knee && t >= 0.62) {
          this.swingFlags.knee = true;
          this.sound.playRoll();
        }
        if (!this.swingFlags.collapseThud && t >= 1.38) {
          this.swingFlags.collapseThud = true;
          this.sound.playGroundSlam(false);
          this.vfx.spawnBurst(focalPos.clone().add(new THREE.Vector3(0, 0.25, 0)), {
            count: 20,
            color: 0xc2b59c,
            speed: 4.8,
            life: 0.58,
            gravity: 7,
            size: 0.95,
            upBias: 1.6,
          });
          callbacks.onCameraShake(0.28);
        }
        if (Math.random() < 0.35) {
          this.vfx.spawnBurst(focalPos.clone().add(new THREE.Vector3(0, 0.55 * this.rigScale, 0)), {
            count: 1,
            color: this.deathColor,
            speed: 1.3,
            life: 0.78,
            gravity: -1.8,
            size: 0.75,
            upBias: 1.4,
          });
        }
      } else if (t < 3.45) {
        if (!this.swingFlags.reviveSurge) {
          this.swingFlags.reviveSurge = true;
          this.maxHp = this.pendingNextMaxHp;
          this.sound.playPhaseTransition();
          if (callbacks.onPhaseChange) callbacks.onPhaseChange(this.phase);
          else if (callbacks.onPhase2Start) callbacks.onPhase2Start();
          this.vfx.spawnRing(focalPos, { color: burstColor, startScale: 5.8 * scaleClamp, endScale: 0.6, life: 0.68 });
          callbacks.onCameraShake(0.36);
        }
        const refillP = smoothstep((t - 1.95) / 1.45);
        this.hp = Math.round(this.maxHp * refillP);
        // Smooth physical body growth metamorphosis during resurrection surge (e.g., Malgrath 1.08x -> 1.82x Giant Beast!)
        if (this.morphTargetScale !== undefined) {
          this._setDynamicScale(lerp(this.morphStartScale ?? this.baseRigScale, this.morphTargetScale, refillP));
        }
        this.rig.emberMat.emissiveIntensity = lerp(0.15, p3 ? 2.8 : 2.1, refillP);
        this.rig.bladeCoreMat.emissiveIntensity = lerp(0.10, p3 ? 2.4 : 1.7, refillP);
        this.rig.bladeLight.intensity = lerp(1.0, p3 ? 13 : 9, refillP);

        if (this.levitateOnRevive && t >= 2.45) {
          this.pos.y = lerp(0, 2.35, smoothstep((t - 2.45) / 0.95));
        }

        if (!this.swingFlags.warnRing2 && t >= 2.75) {
          this.swingFlags.warnRing2 = true;
          this.vfx.spawnRing(new THREE.Vector3(focalPos.x, 0.1, focalPos.z), {
            color: burstColor,
            startScale: 0.4,
            endScale: 5.6 * scaleClamp,
            life: 0.58,
          });
        }
        if (Math.random() < 0.70) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 1.6 + Math.random() * 2.2;
          const pPos = focalPos.clone().add(
            new THREE.Vector3(Math.cos(ang) * rad, 0.35 + Math.random() * 1.8 * this.rigScale, Math.sin(ang) * rad)
          );
          this.vfx.spawnBurst(pPos, {
            count: 2,
            color: burstColor,
            speed: 3.5,
            life: 0.46,
            gravity: -2.8,
            size: 0.88,
            upBias: 2.7,
          });
        }
      } else {
        this.hp = this.maxHp;
        if (!this.swingFlags.burst) {
          this.swingFlags.burst = true;
          this.sound.playGroundSlam(true);
          if (this.morphTargetScale !== undefined) this._setDynamicScale(this.morphTargetScale);
          this._applyPhaseVisuals(this.phase);
          this.trail.setColor(trailColor, p3 ? 0.78 : 0.65);

          const groundPos = new THREE.Vector3(focalPos.x, 0.1, focalPos.z);
          this.vfx.spawnRing(groundPos, { color: burstColor, startScale: 0.6, endScale: 10.8 * scaleClamp, life: 0.68 });
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.2 * this.rigScale, 0)), {
            count: p3 ? 64 : 50,
            color: burstColor,
            speed: 12.2,
            life: 0.84,
            gravity: 3.2,
            size: p3 ? 1.42 : 1.28,
            upBias: 5.2,
          });
          callbacks.onCameraShake(p3 ? 0.84 : 0.70);
          if (dist < 6.4 + this.meleeHitRadiusBonus) {
            player.receiveBossAttack(
              { damage: p3 ? 230 : 205, staminaDrain: 45, parryable: false, fire: this.fireP2 || p3, knockback: 4.8 },
              this,
              callbacks
            );
          }
        }
        if (!this.swingFlags.burst2 && t >= 3.98) {
          this.swingFlags.burst2 = true;
          this.sound.playBossSwing(true, true);
          this.vfx.spawnRing(new THREE.Vector3(this.pos.x, 0.1, this.pos.z), {
            color: trailColor,
            startScale: 0.5,
            endScale: 7.4 * scaleClamp,
            life: 0.52,
          });
          callbacks.onCameraShake(0.36);
        }
        if (this.levitateOnRevive && t >= 4.25) {
          this.pos.y = lerp(2.35, 0, smoothstep((t - 4.25) / Math.max(0.25, this.transitionDuration - 4.25)));
        }
      }

      if (t >= this.transitionDuration) {
        this.pos.y = 0;
        this.hp = this.maxHp;
        this.isReviving = false;
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.55;
      }
      return;
    }

    // Threshold Phase Transition (~3.35s):
    // 0.00 -> 1.45s: Deep kneel/channel with swirling aura & ground warning rings
    // 1.45 -> 2.45s: Explosive transformation burst (visuals ignite!) + aftershock ring at 1.98s
    // 2.45 -> 3.35s: Smoothly settle into empowered combat stance
    this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 4.5));
    if (t < 1.45) {
      if (!this.swingFlags.warn1 && t >= 0.18) {
        this.swingFlags.warn1 = true;
        this.vfx.spawnRing(this.pos, { color: burstColor, startScale: 5.0 * scaleClamp, endScale: 0.6, life: 0.60 });
      }
      if (!this.swingFlags.warn2 && t >= 0.85) {
        this.swingFlags.warn2 = true;
        this.vfx.spawnRing(this.pos, { color: burstColor, startScale: 0.45, endScale: 5.5 * scaleClamp, life: 0.55 });
        callbacks.onCameraShake(0.24);
      }
      if (Math.random() < 0.58) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 1.4 + Math.random() * 1.9;
        this.vfx.spawnBurst(
          this.pos.clone().add(new THREE.Vector3(Math.cos(ang) * rad, 0.3 + Math.random() * 1.5 * this.rigScale, Math.sin(ang) * rad)),
          { count: 1, color: burstColor, speed: 3.0, life: 0.42, gravity: -2.4, size: 0.8, upBias: 2.4 }
        );
      }
    }
    if (!this.swingFlags.burst && t >= 1.45) {
      this.swingFlags.burst = true;
      this.sound.playGroundSlam(true);
      if (this.morphTargetScale !== undefined) this._setDynamicScale(this.morphTargetScale);
      this._applyPhaseVisuals(this.phase);
      this.trail.setColor(trailColor, p3 ? 0.78 : this.p2TrailAlpha);

      this.vfx.spawnRing(this.pos, { color: burstColor, startScale: 0.55, endScale: 9.8 * scaleClamp, life: 0.64 });
      this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.15 * this.rigScale, 0)), {
        count: 50,
        color: burstColor,
        speed: 11.2,
        life: 0.78,
        gravity: 3.4,
        size: 1.3,
        upBias: 4.8,
      });
      callbacks.onCameraShake(this.p2BurstShake);
      if (dist < 6.2 + this.meleeHitRadiusBonus) {
        player.receiveBossAttack(
          {
            damage: this.p2BurstDamage,
            staminaDrain: this.p2BurstStamina,
            parryable: false,
            fire: this.fireP2,
            knockback: this.p2BurstKnockback,
          },
          this,
          callbacks
        );
      }
    }
    if (!this.swingFlags.burst2 && t >= 1.98) {
      this.swingFlags.burst2 = true;
      this.vfx.spawnRing(this.pos, { color: trailColor, startScale: 0.5, endScale: 6.8 * scaleClamp, life: 0.48 });
      callbacks.onCameraShake(0.32);
    }
    if (t >= this.transitionDuration) {
      this.state = 'NEUTRAL';
      this.attackCooldown = 0.52;
    }
  }

  _updateCustomState() {}
  _afterStateUpdate() {}
  _pickAttack() {}
  _updateAttack() {
    return false;
  }

  _updateGrabExecution(dt, player, callbacks) {
    const t = this.stateTimer;
    if (t < 1.58 && this.rig.grabGlowMat && this.rig.grabLight) {
      const pulse = 0.72 + Math.sin(t * 24) * 0.25;
      this.rig.grabGlowMat.opacity = pulse;
      this.rig.grabLight.intensity = 10 + pulse * 6;
      this.rig.grabGlow.rotation.y += dt * 7;
      this.rig.grabRing.scale.setScalar(0.95 + pulse * 0.3);
    }
    if (!this.grabStage1Done && t >= 0.92) {
      this.grabStage1Done = true;
      this.sound.playPlayerHurt();
      const handPos = new THREE.Vector3();
      this.rig.grabAnchor.getWorldPosition(handPos);
      this.vfx.spawnBurst(handPos, { count: 24, color: 0xff3668, speed: 7.5, life: 0.45, size: 1.05 });
      player.applyGrabDamage(this.grabDmg1, true, callbacks);
      callbacks.onCameraShake(0.32);
    }
    if (!this.swingFlags.throwSwoosh && t >= 1.48) {
      this.swingFlags.throwSwoosh = true;
      this.sound.playBossSwing(true, true);
      const handPos = new THREE.Vector3();
      this.rig.grabAnchor.getWorldPosition(handPos);
      this.vfx.spawnBurst(handPos, { count: 22, color: this.p2BurstColor, speed: 9.5, life: 0.42, size: 1.05 });
      callbacks.onCameraShake(0.35);
    }
    if (!this.grabStage2Done && t >= 2.04) {
      this.grabStage2Done = true;
      const crashDmg = this.phase >= 2 ? this.grabDmg2P2 : this.grabDmg2P1;
      this.sound.playGroundSlam(true);
      const landPos = player.pos.clone();
      landPos.y = 0.1;
      this.vfx.spawnRing(landPos, { color: this.p2BurstColor, startScale: 0.45, endScale: 5.6, life: 0.48 });
      this.vfx.spawnBurst(landPos.clone().add(new THREE.Vector3(0, 0.3, 0)), {
        count: 36,
        color: 0xd9c2a0,
        speed: 9.5,
        life: 0.56,
        size: 1.15,
      });
      player.applyGrabDamage(crashDmg, false, callbacks);
      callbacks.onCameraShake(0.65);
    }
    if (t >= 2.55) {
      this.state = 'NEUTRAL';
      this.attackCooldown = 1.75;
      this.grabCooldown = 8.0;
    }
  }

  // Savage Feral Bite-Maul Grab (Malgrath): pins knight in front & delivers 3 ferocious jaw-bites + fling back!
  _updateMaulGrabExecution(dt, player, callbacks) {
    const t = this.stateTimer;
    const biteTimes = [0.55, 1.15, 1.75];
    const p2 = this.phase >= 2;
    const biteDmg = p2 ? 128 : 110;

    if (this.grabBiteCount < biteTimes.length && t >= biteTimes[this.grabBiteCount]) {
      const idx = this.grabBiteCount;
      this.grabBiteCount += 1;
      this.sound.playPlayerHurt();
      this.sound.playHit(true);
      const bitePos = player.pos.clone().add(new THREE.Vector3(0, 1.05, 0));
      this.vfx.spawnBurst(bitePos, { count: 28, color: 0xff1a34, speed: 9.0, life: 0.48, size: 1.15 });
      this.vfx.spawnBurst(bitePos, { count: 12, color: 0xffc8d0, speed: 6.5, life: 0.32, size: 0.8 });
      // First 2 bites keep player alive so full 3-bite maul plays out; 3rd bite can kill!
      player.applyGrabDamage(biteDmg, idx < 2, callbacks, { bleed: 26 });
      callbacks.onCameraShake(idx === 2 ? 0.62 : 0.40);
    }
    if (!this.swingFlags.throwSwoosh && t >= 1.98) {
      this.swingFlags.throwSwoosh = true;
      this.sound.playBossSwing(true, true);
      callbacks.onCameraShake(0.32);
    }
    if (t >= 2.55) {
      this.state = 'NEUTRAL';
      this.attackCooldown = 1.75;
      this.grabCooldown = 8.0;
    }
  }

  // Reaper Scythe Hook-and-Behead Grab (Malkai):
  // Stage 1 (0.00->0.72s): Yanks hooked knight right up to Malkai on curved scythe blade (100 hook-rip dmg)
  // Stage 2 (0.72->1.50s): Knight kneels stunned while Malkai draws blazing emerald scythe wide back-right
  // Stage 3 (1.50->1.84s): Lightning horizontal decapitation sweep slicing through neck (255/305 dmg!)
  // Stage 4 (1.84->2.55s): Reaper flourish back to hovering wraith stance
  _updateBeheadGrabExecution(dt, player, callbacks) {
    const t = this.stateTimer;
    const p2 = this.phase >= 2;
    let trail = false;

    if (t < 0.72 && this.rig.grabGlowMat && this.rig.grabLight) {
      const pulse = 0.75 + Math.sin(t * 26) * 0.25;
      this.rig.grabGlowMat.opacity = pulse;
      this.rig.grabLight.intensity = 11 + pulse * 6;
      this.rig.grabGlow.rotation.y += dt * 9;
      this.rig.grabRing.scale.setScalar(0.95 + pulse * 0.3);
    }

    if (!this.grabStage1Done && t >= 0.56) {
      this.grabStage1Done = true;
      this.sound.playPlayerHurt();
      const hookPos = player.pos.clone().add(new THREE.Vector3(0, 1.25, 0));
      this.vfx.spawnBurst(hookPos, { count: 22, color: 0xff2e6b, speed: 7.2, life: 0.44, size: 1.0 });
      this.vfx.spawnBurst(hookPos, { count: 14, color: 0x38ffbc, speed: 6.2, life: 0.40, size: 0.9 });
      player.applyGrabDamage(100, true, callbacks, { bleed: 26 });
      callbacks.onCameraShake(0.32);
    }

    // Gleam curved scythe blade blinding emerald-white during the chilling executioner pause!
    if (t >= 0.92 && t < 1.54) {
      this.rig.bladeCoreMat.emissiveIntensity = 3.2;
      this.rig.bladeLight.intensity = 17;
    } else if (!p2 && t >= 1.54) {
      this.rig.bladeCoreMat.emissiveIntensity = 0.35;
      this.rig.bladeLight.intensity = 0;
    }

    if (t >= 1.50 && t <= 1.84) {
      trail = true;
      if (!this.swingFlags.beheadSwoosh) {
        this.swingFlags.beheadSwoosh = true;
        this.sound.playBossSwing(true, true);
      }
    }

    if (!this.grabStage2Done && t >= 1.60) {
      this.grabStage2Done = true;
      const slashDmg = p2 ? 305 : 255;
      this.sound.playCriticalFinish();
      const neckPos = player.pos.clone().add(new THREE.Vector3(0, 1.18, 0));
      this.vfx.spawnBurst(neckPos, { count: 40, color: 0xff2244, speed: 11.5, life: 0.56, size: 1.22 });
      this.vfx.spawnBurst(neckPos, { count: 26, color: 0x38ffbc, speed: 9.8, life: 0.52, size: 1.12 });
      this.vfx.spawnRing(neckPos, { color: 0x26ffaa, startScale: 0.45, endScale: 6.0, life: 0.46, y: neckPos.y });
      player.applyGrabDamage(slashDmg, false, callbacks, { bleed: p2 ? 44 : 36 });
      callbacks.onCameraShake(0.78);
    }

    if (t >= 2.55) {
      if (!p2) {
        this.rig.bladeCoreMat.emissiveIntensity = 0.35;
        this.rig.bladeLight.intensity = 0;
      }
      this.state = 'NEUTRAL';
      this.attackCooldown = 1.75;
      this.grabCooldown = 8.0;
    }
    return trail;
  }

  // Boss Parry Critical Riposte (Eldr — 2-Stage Greataxe Knockdown & Vertical Waist-Cleave Execution):
  // Stage 1 (0.00->0.42s): Outward tower-shield deflect throwing knight open + wide right-side greataxe coil
  // Stage 2 (0.42->0.82s): Heavy horizontal greataxe sweep (t=0.68s) knocking the knight sideways flat across the ice!
  // Stage 3 (0.82->1.34s): Executioner overhead Frost Greataxe hoist towering over the supine sideways knight
  // Stage 4 (1.34->1.62s): Brutal vertical guillotine chop straight down across the knight's waist (t=1.48s)!
  // Stage 5 (1.62->2.40s): Axe buried in cracked ice -> heavy lift back to Hoplite stance
  _updateParryRiposteExecution(dt, player, targetYaw, callbacks) {
    const t = this.stateTimer;
    const p2 = this.phase >= 2;
    let trail = false;

    if (t < 0.50) {
      this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 14));
    }

    // Gleam frost greataxe blinding glacial-cyan during the horizontal knockdown & vertical guillotine chop!
    if (t >= 0.44 && t < 1.66) {
      this.rig.bladeCoreMat.emissiveIntensity = 3.2;
      this.rig.bladeLight.intensity = 16;
    } else if (!p2 && t >= 1.66) {
      this.rig.bladeCoreMat.emissiveIntensity = 0.35;
      this.rig.bladeLight.intensity = 0;
    }

    if ((t >= 0.54 && t <= 0.80) || (t >= 1.32 && t <= 1.58)) {
      trail = true;
    }

    if (!this.swingFlags.sweepSwoosh && t >= 0.56) {
      this.swingFlags.sweepSwoosh = true;
      this.sound.playBossSwing(true, true);
    }

    if (!this.grabStage1Done && t >= 0.68) {
      this.grabStage1Done = true;
      this.sound.playHit(true);
      const hitPos = player.pos.clone().add(new THREE.Vector3(0, 1.15, 0));
      this.vfx.spawnBurst(hitPos, { count: 30, color: 0xffe488, speed: 9.0, life: 0.46, size: 1.12 });
      this.vfx.spawnBurst(hitPos, { count: 20, color: 0x62e2ff, speed: 8.0, life: 0.44, size: 1.02 });
      this.vfx.spawnRing(hitPos, { color: 0x8ceeff, startScale: 0.35, endScale: 4.2, life: 0.38, y: hitPos.y });
      // Non-lethal Stage 1 horizontal sweep knocking the knight sideways flat onto the ice!
      player.applyGrabDamage(p2 ? 155 : 130, true, callbacks, { frost: 24 });
      callbacks.onCameraShake(0.46);
    }

    if (!this.swingFlags.fallThud && t >= 0.90) {
      this.swingFlags.fallThud = true;
      this.sound.playGroundSlam(false);
      this.vfx.spawnBurst(player.pos.clone().add(new THREE.Vector3(0, 0.22, 0)), {
        count: 18,
        color: 0xc8ebff,
        speed: 4.5,
        life: 0.42,
        size: 0.88,
      });
    }

    if (!this.swingFlags.guillotineSwoosh && t >= 1.34) {
      this.swingFlags.guillotineSwoosh = true;
      this.sound.playBossSwing(true, true);
    }

    if (!this.grabStage2Done && t >= 1.48) {
      this.grabStage2Done = true;
      this.sound.playCriticalFinish();
      this.sound.playGroundSlam(true);
      const waistPos = player.pos.clone().add(new THREE.Vector3(0, 0.42, 0));
      this.vfx.spawnBurst(waistPos, { count: 48, color: 0x7beeff, speed: 12.2, life: 0.62, size: 1.28 });
      this.vfx.spawnBurst(waistPos, { count: 28, color: 0xff2842, speed: 10.2, life: 0.54, size: 1.14 });
      this.vfx.spawnRing(player.pos, { color: 0x52d4ff, startScale: 0.45, endScale: 6.8, life: 0.50, y: 0.14 });
      // Lethal Stage 2 vertical Frost Greataxe waist-cleave guillotine chop!
      player.applyGrabDamage(p2 ? 245 : 210, false, callbacks, { frost: 30 });
      callbacks.onCameraShake(0.84);
    }

    if (t >= 2.40) {
      if (!p2) {
        this.rig.bladeCoreMat.emissiveIntensity = 0.35;
        this.rig.bladeLight.intensity = 0;
      }
      this.state = 'NEUTRAL';
      this.attackCooldown = 1.65;
      this.parryCooldown = 4.6;
    }
    return trail;
  }

  _runGrabLunge(dt, t, player, targetYaw, callbacks, fwd) {
    const isScytheHook = this.grabStyle === 'behead';
    const windEnd = isScytheHook ? 0.86 : 0.92;
    const activeEnd = isScytheHook ? 1.32 : 1.30;
    const hitStart = isScytheHook ? 0.96 : 0.98;

    if (t < windEnd) {
      this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8.5);
      // For Malkai's long-reach Scythe Hook, backstep slightly if player is point-blank so the curved hook aligns cleanly!
      if (isScytheHook) {
        const curDist = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
        if (curDist < 3.4) this.pos.addScaledVector(fwd, -2.8 * dt);
      }
      if (!this.swingFlags.warn) {
        this.swingFlags.warn = true;
        this.sound.playGrabTelegraph();
      }
      const pulse = Math.min(1, t / 0.52) * (0.78 + Math.sin(t * 28) * 0.22);
      this.rig.grabGlowMat.opacity = pulse;
      this.rig.grabLight.intensity = 12 * pulse;
      this.rig.grabGlow.scale.setScalar(0.8 + pulse * 0.55);
      this.rig.grabGlow.rotation.y += dt * 8;
      this.rig.grabRing.scale.setScalar(0.85 + pulse * 0.45);
    } else if (t <= activeEnd) {
      this.rig.grabGlowMat.opacity = 1.0;
      this.rig.grabLight.intensity = 15;
      this.rig.grabGlow.rotation.y += dt * 12;
      if (!this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(isScytheHook, true);
      }
      // Glide forward only when target is beyond close hook range so Malkai never glides past a point-blank player!
      const curDist = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
      const glideSpd = isScytheHook ? (curDist > 3.25 && t < 1.10 ? 7.8 : 0) : 13.5;
      if (glideSpd > 0) this.pos.addScaledVector(fwd, glideSpd * dt);

      if (t >= hitStart && !this.swingFlags.h1) {
        this.rig.root.rotation.y = this.yaw;
        this._animatePose(0);
        this.rig.root.updateMatrixWorld(true);
        const hookPos = new THREE.Vector3();
        this.rig.grabAnchor.getWorldPosition(hookPos);

        let caught = false;
        if (isScytheHook) {
          // Only hook when the curved scythe crescent blade physically wraps right across the player at body/neck height!
          const a = new THREE.Vector3();
          const b = new THREE.Vector3();
          this.rig.swordBase.getWorldPosition(a);
          this.rig.swordTip.getWorldPosition(b);
          const vx = b.x - a.x;
          const vz = b.z - a.z;
          const wx = player.pos.x - a.x;
          const wz = player.pos.z - a.z;
          const lenSq = vx * vx + vz * vz;
          const u = lenSq > 1e-5 ? Math.max(0.45, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 1;
          const segDist = Math.hypot(player.pos.x - (a.x + u * vx), player.pos.z - (a.z + u * vz));
          const hookDist = Math.hypot(player.pos.x - hookPos.x, player.pos.z - hookPos.z);
          caught = hookPos.y <= 2.15 && (hookDist <= 1.12 || segDist <= 0.88);
        } else if (this.grabStyle === 'maul') {
          // Two-paw/jaw beast lunge: check BOTH left grabAnchor, right paw, AND their centerline jaw midpoint!
          const rightPaw = new THREE.Vector3();
          if (this.rig.swordPivot) this.rig.swordPivot.getWorldPosition(rightPaw);
          else rightPaw.copy(hookPos);
          const midJaw = hookPos.clone().add(rightPaw).multiplyScalar(0.5);
          const dLeft = Math.hypot(player.pos.x - hookPos.x, player.pos.z - hookPos.z);
          const dRight = Math.hypot(player.pos.x - rightPaw.x, player.pos.z - rightPaw.z);
          const dMid = Math.hypot(player.pos.x - midJaw.x, player.pos.z - midJaw.z);
          const catchRadius = 1.15 + this.meleeHitRadiusBonus * 0.50;
          caught = Math.min(dLeft, dRight, dMid) <= catchRadius;
        } else {
          const catchRadius = 1.18 + this.meleeHitRadiusBonus * 0.72;
          caught = Math.hypot(player.pos.x - hookPos.x, player.pos.z - hookPos.z) <= catchRadius;
        }

        if (caught) {
          this.swingFlags.h1 = true;
          if (player.receiveBossGrab(this, callbacks, this.grabStyle)) {
            this.state = 'GRAB_EXECUTION';
            this.stateTimer = 0;
            this.currentAttack = null;
            this.swingFlags = {};
            this.grabStage1Done = false;
            this.grabStage2Done = false;
            this.grabBiteCount = 0;
            this.sound.playGrabCatch();
            this.vfx.spawnBurst(hookPos, { count: 30, color: 0xff3668, speed: 9.0, life: 0.45, size: 1.15 });
            if (callbacks.onBossGrabCatch) callbacks.onBossGrabCatch();
            return true;
          }
        }
      }
    }
    // Generous Souls punish window when the player dodges an unblockable grab!
    if (t >= 2.42) {
      this.state = 'NEUTRAL';
      this.attackCooldown = 1.35;
    }
    return false;
  }

  _showParryGlint(intensity, danger = false) {
    this.rig.parryGlintMat.color.setHex(danger ? 0xff3b3b : 0xffe488);
    this.rig.parryGlintMat.opacity = Math.min(1, intensity);
    this.rig.parryGlint.scale.setScalar(0.75 + intensity * 0.7);
    this.rig.parryGlint.rotation.z += 0.25;
  }

  _tryBladeSegmentHit(
    player,
    { useDagger = false, radius = 0.88, damage, staminaDrain, parryable = true, fire = false, knockback = 2.4, bleed = 0, frost = 0 },
    callbacks,
    dt = 0
  ) {
    const baseObj = useDagger && this.rig.daggerBase ? this.rig.daggerBase : this.rig.swordBase;
    const tipObj = useDagger && this.rig.daggerTip ? this.rig.daggerTip : this.rig.swordTip;

    const sampleAt = (timeVal) => {
      const savedT = this.attackTimer;
      this.attackTimer = timeVal;
      this.rig.root.rotation.y = this.yaw;
      this._animatePose(0);
      this.rig.root.updateMatrixWorld(true);
      this.attackTimer = savedT;

      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      baseObj.getWorldPosition(a);
      tipObj.getWorldPosition(b);

      const vx = b.x - a.x;
      const vz = b.z - a.z;
      const wx = player.pos.x - a.x;
      const wz = player.pos.z - a.z;
      const lenSq = vx * vx + vz * vz;
      const u = lenSq > 1e-5 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
      const closestY = a.y + u * (b.y - a.y);
      const scaleGrowth = Math.max(0, this.rigScale - this.baseRigScale);
      const maxHitY = this.maxHitYBase + Math.max(0, this.rigScale - 1.0) * 1.45;
      // Weapon length already scales via rigScale; only add modest thickness margin for morphed giant paws/weapons!
      const effectiveRadius = radius + scaleGrowth * 0.32;
      if (closestY > maxHitY) return false;
      const dist = Math.hypot(player.pos.x - (a.x + u * vx), player.pos.z - (a.z + u * vz));
      return dist <= effectiveRadius;
    };

    let hit = false;
    if (dt > 0.02) hit = sampleAt(Math.max(0, this.attackTimer - dt * 0.5));
    if (!hit) hit = sampleAt(this.attackTimer);
    if (!hit) return false;

    const result = player.receiveBossAttack(
      { damage, staminaDrain, parryable, fire, knockback, bleed, frost },
      this,
      callbacks
    );
    if (result === 'PARRIED') {
      this.triggerStagger(true, callbacks);
    }
    return true;
  }

  _getBladeTipGroundPos() {
    this.rig.root.rotation.y = this.yaw;
    this._animatePose(0);
    this.rig.root.updateMatrixWorld(true);
    const tip = new THREE.Vector3();
    this.rig.swordTip.getWorldPosition(tip);
    tip.y = 0.12;
    return tip;
  }

  _animateDeath(dt) {
    const r = this.rig;
    const t = this.stateTimer;
    const by = this.baseBodyY;
    const ky = Math.max(0.32, this.kneelBodyY - 0.05);

    if (t < 0.72) {
      const e = smoothstep(t / 0.72);
      r.body.position.y = lerp(by, ky, e);
      r.body.rotation.set(0, 0, 0);
      r.torso.rotation.set(0.28 * e, -0.15 * e, 0);
      r.head.rotation.set(0.32 * e, 0, 0);
      r.leftLeg.rotation.x = -0.80 * e;
      r.rightLeg.rotation.x = 0.86 * e;
      r.rightShoulder.rotation.set(-0.52 * e, 0.18 * e, -0.32 * e);
      r.swordPivot.rotation.set(1.08 * e, 0, 0);
      r.leftShoulder.rotation.set(-1.0 * e, -0.45 * e, -0.22 * e);
      if (r.daggerPivot) r.daggerPivot.rotation.set(0.65 * e, 0, 0);
      if (!this.deathKneeDone && t >= 0.60) {
        this.deathKneeDone = true;
        this.sound.playRoll();
      }
    } else if (t < 1.32) {
      const p = (t - 0.72) / 0.60;
      const e = p * (2 - p);
      r.body.position.y = ky;
      r.torso.rotation.set(0.28 - 0.08 * e, -0.15, 0.06 * e);
      r.head.rotation.set(0.32 - 0.45 * e, 0.08 * e, 0);
      r.emberMat.emissiveIntensity = Math.max(0, 1.7 * (1 - p));
      r.bladeCoreMat.emissiveIntensity = Math.max(0, r.bladeCoreMat.emissiveIntensity * (1 - dt * 3.5));
    } else {
      const e = smoothstep((t - 1.32) / 0.75);
      r.body.position.y = lerp(ky, 0.34, e);
      r.body.rotation.set(0.22 * e, 0, 0.56 * e);
      r.torso.rotation.set(0.20 + 0.70 * e, -0.15 + 0.30 * e, 0.06 + 0.36 * e);
      r.head.rotation.set(-0.13 + 0.60 * e, 0.08 * (1 - e), 0.22 * e);
      r.leftLeg.rotation.x = -0.80 + 0.42 * e;
      r.rightLeg.rotation.x = 0.86 - 0.44 * e;
      r.rightShoulder.rotation.set(-0.52 + 0.32 * e, 0.18 * (1 - e), -0.32 - 0.65 * e);
      r.swordPivot.rotation.set(1.08 - 0.42 * e, 0, -0.32 * e);
      r.leftShoulder.rotation.set(-1.0 + 0.75 * e, -0.45 * (1 - e), -0.22 + 0.95 * e);
      r.emberMat.emissiveIntensity = 0;
      r.bladeCoreMat.emissiveIntensity = 0;
      if (!this.deathFallDone && t >= 1.88) {
        this.deathFallDone = true;
        this.sound.playGroundSlam(false);
      }
    }

    if (t >= 0.85 && t <= 2.85 && Math.random() < 0.75) {
      const spread = 1.6 * Math.min(1.8, this.rigScale);
      const pPos = this.pos.clone().add(
        new THREE.Vector3((Math.random() - 0.5) * spread, 0.3 + Math.random() * 1.4 * this.rigScale, (Math.random() - 0.5) * spread)
      );
      this.vfx.spawnBurst(pPos, {
        count: 2,
        color: Math.random() < 0.65 ? this.deathColor : this.deathColorAlt,
        speed: 1.5,
        life: 1.2,
        gravity: -2.0,
        size: 0.85,
        upBias: 1.9,
      });
    }

    if (t >= 1.90) {
      const fade = Math.min(1, (t - 1.90) / 0.90);
      const opacity = Math.max(0, 1 - fade);
      for (const m of r.armorMaterials) {
        if (!m.transparent) {
          m.transparent = true;
          m.depthWrite = false;
          m.needsUpdate = true;
        }
        m.opacity = opacity;
      }
      if (opacity <= 0.01) r.root.visible = false;
    }
  }

  _createBasePose() {
    const legSwing = Math.sin(this.walkCycle) * this.legSwingAmp;
    return {
      bodyY: this.baseBodyY,
      bodyX: 0,
      bodyYRot: 0,
      bodyZ: 0,
      torsoX: 0,
      torsoY: 0,
      torsoZ: 0,
      headX: 0,
      headY: 0,
      jawX: 0,
      wingFlap: 0,
      wingSpread: 0,
      rShX: -0.42,
      rShY: 0,
      rShZ: -0.18,
      swX: 0.30,
      swY: 0,
      swZ: 0,
      lShX: -0.35,
      lShY: 0,
      lShZ: 0.25,
      dgX: 0.35,
      dgZ: 0.12,
      shX: 0,
      shY: 0,
      shZ: 0,
      leftLegX: legSwing,
      rightLegX: -legSwing,
      capeX: null,
    };
  }

  _animateNeutralPose() {}

  _animatePose(dt = 0) {
    const r = this.rig;
    const pose = this._createBasePose();

    if (this.state !== 'STAGGERED') {
      r.critSigilMat.opacity = 0;
    }
    if (r.shieldParryWard && this.state !== 'PARRY_STANCE') {
      r.shieldParryWard.visible = false;
      if (r.shieldParryWardMat) r.shieldParryWardMat.opacity = 0;
    }

    // Subtle idle wing breathing if winged
    if (r.leftWing && r.rightWing) {
      pose.wingFlap = Math.sin(this.elapsedAnim * 2.6) * 0.12;
      pose.wingSpread = 0.15;
    }

    if (this.state === 'NEUTRAL') {
      this._animateNeutralPose(pose);
    } else if (this.state === 'FLINCH') {
      const neutral = this._createBasePose();
      this._animateNeutralPose(neutral);
      const p = this.stateTimer / this.flinchDur;
      const recoil = p < 0.32 ? smoothstep(p / 0.32) : 1 - smoothstep((p - 0.32) / 0.68);
      pose.bodyY = neutral.bodyY;
      pose.torsoX = lerp(neutral.torsoX, -0.36, recoil);
      pose.torsoY = lerp(neutral.torsoY, -0.42, recoil);
      pose.headX = lerp(neutral.headX, -0.34, recoil);
      pose.rShX = lerp(neutral.rShX, -1.15, recoil);
      pose.rShY = lerp(neutral.rShY, 0, recoil);
      pose.rShZ = lerp(neutral.rShZ, -0.78, recoil);
      pose.swX = neutral.swX;
      pose.lShX = lerp(neutral.lShX, -0.95, recoil);
      pose.lShY = lerp(neutral.lShY, 0, recoil);
      pose.lShZ = lerp(neutral.lShZ, 0.85, recoil);
      pose.dgX = neutral.dgX;
      pose.dgZ = neutral.dgZ;
    } else if (this.state === 'STAGGERED') {
      const st = this.stateTimer;
      const staggerDur = this.staggerFromParry ? this.staggerParryDur : this.staggerPoiseDur;
      if (this.staggerStyle === 'giant_prone') {
        // Natural 2-Stage Colossal Giant Collapse (Brum):
        // Stage 1 (0.00 -> 0.30s): Knees buckle & drop heavily to kneeling!
        // Stage 2 (0.30 -> 0.62s): Pitches forward off knees onto hands & anvil head (y ≈ 1.54m) and stays prone until final 0.42s!
        // Timeout recovery (final 0.42s): Pushes up to knees (0.21s) -> heaves upright to standing (0.21s)!
        const by = this.baseBodyY;
        const neutral = this._createBasePose();
        this._animateNeutralPose(neutral);
        if (st < 0.30) {
          const e = smoothstep(st / 0.30);
          pose.bodyY = lerp(by, 0.70, e);
          pose.bodyX = 0.14 * e;
          pose.torsoX = lerp(0.08, 0.28, e);
          pose.torsoY = lerp(neutral.torsoY, 0, e);
          pose.headX = 0.20 * e;
          pose.leftLegX = -0.82 * e;
          pose.rightLegX = 0.86 * e;
          pose.rShX = lerp(-1.78, -0.88, e);
          pose.rShZ = lerp(-0.42, -0.38, e);
          pose.swX = lerp(-0.22, 0.32, e);
          pose.lShX = lerp(-0.24, -0.82, e);
          pose.lShZ = lerp(0.34, 0.35, e);
        } else if (st < staggerDur - 0.42) {
          const e = smoothstep(Math.min(1, (st - 0.30) / 0.32));
          pose.bodyY = lerp(0.70, 0.56, e);
          pose.bodyX = lerp(0.14, 1.18, e);
          pose.torsoX = lerp(0.28, 0.30, e);
          pose.headX = lerp(0.20, -0.25, e);
          pose.leftLegX = lerp(-0.82, 0.25, e);
          pose.rightLegX = lerp(0.86, 0.35, e);
          pose.rShX = lerp(-0.88, -1.35, e);
          pose.rShZ = lerp(-0.38, -0.35, e);
          pose.swX = lerp(0.32, 0.72, e);
          pose.lShX = lerp(-0.82, -1.35, e);
          pose.lShZ = 0.35;
        } else if (st < staggerDur - 0.21) {
          // Timeout recovery stage 1: Push torso up off hands onto knees
          const e = smoothstep((st - (staggerDur - 0.42)) / 0.21);
          pose.bodyY = lerp(0.56, 0.70, e);
          pose.bodyX = lerp(1.18, 0.14, e);
          pose.torsoX = lerp(0.30, 0.28, e);
          pose.headX = lerp(-0.25, 0.20, e);
          pose.leftLegX = lerp(0.25, -0.82, e);
          pose.rightLegX = lerp(0.35, 0.86, e);
          pose.rShX = lerp(-1.35, -0.88, e);
          pose.rShZ = -0.35;
          pose.swX = lerp(0.72, 0.32, e);
          pose.lShX = lerp(-1.35, -0.82, e);
          pose.lShZ = 0.35;
        } else {
          // Timeout recovery stage 2: Heave upright off knees back to Titan stance
          const e = smoothstep((st - (staggerDur - 0.21)) / 0.21);
          pose.bodyY = lerp(0.70, by, e);
          pose.bodyX = 0.14 * (1 - e);
          pose.torsoX = lerp(0.28, 0.08, e);
          pose.torsoY = lerp(0, neutral.torsoY, e);
          pose.headX = 0.20 * (1 - e);
          pose.leftLegX = -0.82 * (1 - e);
          pose.rightLegX = 0.86 * (1 - e);
          pose.rShX = lerp(-0.88, -1.78, e);
          pose.rShZ = lerp(-0.35, -0.42, e);
          pose.swX = lerp(0.32, -0.22, e);
          pose.lShX = lerp(-0.82, -0.24, e);
          pose.lShZ = lerp(0.35, 0.34, e);
        }
      } else {
        const kneelTorsoX = this.isGiant ? 0.35 : 0.22;
        if (this.staggerFromParry && st < 0.72) {
          if (st < 0.38) {
            const p = st / 0.38;
            const whip = 1 - Math.pow(1 - p, 3);
            pose.bodyY = this.baseBodyY - 0.06 * whip;
            pose.torsoX = -0.42 * whip;
            pose.torsoY = -0.84 * whip;
            pose.headX = -0.32 * whip;
            pose.rShX = -0.42 - 1.95 * whip;
            pose.rShY = -1.05 * whip;
            pose.rShZ = -1.18 * whip;
            pose.swX = 0.30 - 0.85 * whip;
            pose.swZ = -0.55 * whip;
            pose.lShX = -0.82 * whip;
            pose.lShZ = 1.10 * whip;
          } else {
            const e = smoothstep((st - 0.38) / 0.34);
            pose.bodyY = lerp(this.baseBodyY - 0.06, this.kneelBodyY, e);
            pose.torsoX = lerp(-0.42, kneelTorsoX, e);
            pose.torsoY = -0.84 * (1 - e);
            pose.headX = lerp(-0.32, 0.32, e);
            pose.rShX = lerp(-2.37, -0.18, e);
            pose.rShY = -1.05 * (1 - e);
            pose.rShZ = lerp(-1.18, -0.72, e);
            pose.swX = lerp(-0.55, 0.96, e);
            pose.swZ = -0.55 * (1 - e);
            pose.lShX = lerp(-0.82, -0.18, e);
            pose.lShZ = lerp(1.10, 0.68, e);
            pose.leftLegX = -0.74 * e;
            pose.rightLegX = 0.84 * e;
          }
        } else {
          const neutral = this._createBasePose();
          this._animateNeutralPose(neutral);
          const drop = this.staggerFromParry ? 1 : Math.min(1, st / 0.28);
          const rise = st > staggerDur - 0.36 ? Math.min(1, (st - (staggerDur - 0.36)) / 0.36) : 0;
          const kneel = drop * (2 - drop) * (1 - smoothstep(rise));
          pose.bodyY = lerp(neutral.bodyY, this.kneelBodyY, kneel);
          pose.torsoX = lerp(neutral.torsoX, kneelTorsoX, kneel);
          pose.torsoY = neutral.torsoY * (1 - kneel);
          pose.headX = lerp(neutral.headX, 0.32, kneel);
          pose.leftLegX = -0.74 * kneel;
          pose.rightLegX = 0.84 * kneel;
          pose.rShX = lerp(neutral.rShX, -0.18, kneel);
          pose.rShY = neutral.rShY * (1 - kneel);
          pose.rShZ = lerp(neutral.rShZ, -0.72, kneel);
          pose.swX = lerp(neutral.swX, 0.96, kneel);
          pose.lShX = lerp(neutral.lShX, -0.18, kneel);
          pose.lShY = neutral.lShY * (1 - kneel);
          pose.lShZ = lerp(neutral.lShZ, 0.68, kneel);
          pose.dgX = lerp(neutral.dgX, 0.35, kneel);
          pose.dgZ = lerp(neutral.dgZ, 0.12, kneel);
        }
      }
    } else if (this.state === 'CRITICAL_VICTIM') {
      const t = this.stateTimer;
      if (this.staggerStyle === 'giant_prone') {
        // Colossal Giant Headshot Riposte Victim! Stays collapsed forward while head jolts on blade stab & extraction!
        pose.bodyY = 0.56;
        pose.bodyX = 1.18;
        pose.leftLegX = 0.25;
        pose.rightLegX = 0.35;
        pose.rShX = -1.35;
        pose.rShZ = -0.35;
        pose.swX = 0.72;
        pose.lShX = -1.35;
        pose.lShZ = 0.35;
        if (t < 0.34) {
          pose.torsoX = 0.30;
          pose.headX = -0.25;
        } else if (t < 1.04) {
          const e = Math.min(1, (t - 0.34) / 0.16);
          pose.torsoX = lerp(0.30, 0.20, e) + Math.sin(t * 42) * 0.02;
          pose.headX = lerp(-0.25, -0.58, e);
        } else {
          const e = Math.min(1, (t - 1.04) / 0.28);
          pose.bodyY = lerp(0.56, 0.52, e);
          pose.bodyX = lerp(1.18, 1.08, e);
          pose.torsoX = lerp(0.20, 0.05, e);
          pose.headX = lerp(-0.58, -0.72, e);
        }
      } else {
        const kneelTorsoX = this.isGiant ? 0.35 : 0.22;
        pose.bodyY = this.kneelBodyY;
        pose.leftLegX = -0.74;
        pose.rightLegX = 0.84;
        pose.rShX = -0.18;
        pose.rShZ = -0.74;
        pose.lShX = -0.18;
        pose.lShZ = 0.70;
        pose.swX = 0.95;
        if (t < 0.34) {
          pose.torsoX = kneelTorsoX;
          pose.headX = 0.32;
        } else if (t < 1.04) {
          const e = Math.min(1, (t - 0.34) / 0.16);
          pose.torsoX = lerp(kneelTorsoX, -0.18, e);
          pose.headX = lerp(0.32, -0.28, e);
          pose.rShZ = lerp(-0.74, -1.05, e);
          pose.lShZ = lerp(0.70, 1.02, e);
        } else {
          const e = Math.min(1, (t - 1.04) / 0.28);
          pose.bodyY = lerp(this.kneelBodyY, Math.max(0.32, this.kneelBodyY - 0.10), e);
          pose.torsoX = lerp(-0.18, -0.44, e);
          pose.headX = lerp(-0.28, -0.45, e);
          pose.rShZ = lerp(-1.05, -1.12, e);
          pose.lShZ = lerp(1.02, 1.08, e);
        }
      }
    } else if (this.state === 'CRITICAL_RECOVER') {
      // Weighty 3-stage stand-up animation after Critical Riposte (1.25s total)
      const t = this.stateTimer;
      const by = this.baseBodyY;
      if (this.staggerStyle === 'giant_prone') {
        // Natural 3-Stage Giant Stand-Up (Brum, 1.45s):
        // Stage 1 (0.00 -> 0.44s): Pushes heavy torso up off hands back onto kneeling knees!
        // Stage 2 (0.44 -> 1.05s): Plants hammer shaft & heaves colossal frame up off knees to standing!
        // Stage 3 (1.05 -> 1.45s): Hoists colossal furnace hammer back onto right shoulder!
        const neutral = this._createBasePose();
        this._animateNeutralPose(neutral);
        if (t < 0.44) {
          const e = smoothstep(t / 0.44);
          pose.bodyY = lerp(0.52, 0.70, e);
          pose.bodyX = lerp(1.08, 0.16, e);
          pose.torsoX = lerp(0.05, 0.34, e);
          pose.headX = lerp(-0.72, 0.24, e);
          pose.leftLegX = lerp(0.25, -0.82, e);
          pose.rightLegX = lerp(0.35, 0.86, e);
          pose.rShX = lerp(-1.35, -0.86, e);
          pose.rShZ = -0.36;
          pose.swX = lerp(0.72, 0.96, e);
          pose.lShX = lerp(-1.35, -0.88, e);
          pose.lShZ = 0.35;
        } else if (t < 1.05) {
          const e = smoothstep((t - 0.44) / 0.61);
          pose.bodyY = lerp(0.70, by, e);
          pose.bodyX = 0.16 * (1 - e);
          pose.torsoX = lerp(0.34, 0.12, e);
          pose.headX = lerp(0.24, 0.04, e);
          pose.leftLegX = -0.82 * (1 - e);
          pose.rightLegX = 0.86 * (1 - e);
          pose.rShX = lerp(-0.86, -1.48, e);
          pose.rShZ = lerp(-0.36, -0.40, e);
          pose.swX = lerp(0.96, 0.08, e);
          pose.lShX = lerp(-0.88, -0.42, e);
          pose.lShZ = 0.35;
        } else {
          const e = smoothstep((t - 1.05) / 0.40);
          pose.bodyY = lerp(by, neutral.bodyY, e);
          pose.bodyX = 0;
          pose.torsoX = lerp(0.12, neutral.torsoX, e);
          pose.torsoY = lerp(0, neutral.torsoY, e);
          pose.headX = 0.04 * (1 - e);
          pose.rShX = lerp(-1.48, neutral.rShX, e);
          pose.rShZ = lerp(-0.40, neutral.rShZ, e);
          pose.swX = lerp(0.08, neutral.swX, e);
          pose.lShX = lerp(-0.42, neutral.lShX, e);
          pose.lShZ = lerp(0.35, neutral.lShZ, e);
        }
      } else {
        const kyLow = Math.max(0.32, this.kneelBodyY - 0.10);
        const kyBrace = Math.max(0.28, this.kneelBodyY - 0.18);
        if (t < 0.36) {
          const e = smoothstep(t / 0.36);
          pose.bodyY = lerp(kyLow, kyBrace, e);
          pose.torsoX = lerp(-0.44, 0.38, e);
          pose.headX = lerp(-0.45, 0.36, e);
          pose.leftLegX = -0.74;
          pose.rightLegX = 0.84;
          pose.rShX = lerp(-0.18, -0.72, e);
          pose.rShZ = lerp(-1.12, -0.32, e);
          pose.swX = lerp(0.95, 1.08, e);
          pose.lShX = lerp(-0.18, -1.05, e);
          pose.lShZ = lerp(1.08, 0.22, e);
        } else if (t < 0.92) {
          const e = smoothstep((t - 0.36) / 0.56);
          pose.bodyY = lerp(kyBrace, by, e);
          pose.torsoX = lerp(0.38, 0.08, e);
          pose.headX = lerp(0.36, 0.06, e);
          pose.leftLegX = -0.74 * (1 - e);
          pose.rightLegX = 0.84 * (1 - e);
          pose.rShX = lerp(-0.72, -0.52, e);
          pose.rShZ = lerp(-0.32, -0.24, e);
          pose.swX = lerp(1.08, 0.48, e);
          pose.lShX = lerp(-1.05, -0.45, e);
          pose.lShZ = lerp(0.22, 0.25, e);
        } else {
          const e = smoothstep(Math.min(1, (t - 0.92) / Math.max(0.18, this.criticalRecoverDur - 0.92)));
          const neutral = this._createBasePose();
          this._animateNeutralPose(neutral);
          pose.bodyY = lerp(by, neutral.bodyY, e);
          pose.torsoX = lerp(0.08, neutral.torsoX, e);
          pose.torsoY = lerp(0, neutral.torsoY, e);
          pose.headX = lerp(0.06, neutral.headX, e);
          pose.leftLegX = 0;
          pose.rightLegX = 0;
          pose.rShX = lerp(-0.52, neutral.rShX, e);
          pose.rShY = lerp(0, neutral.rShY, e);
          pose.rShZ = lerp(-0.24, neutral.rShZ, e);
          pose.swX = lerp(0.48, neutral.swX, e);
          pose.lShX = lerp(-0.45, neutral.lShX, e);
          pose.lShY = lerp(0, neutral.lShY, e);
          pose.lShZ = lerp(0.25, neutral.lShZ, e);
          pose.dgX = lerp(0.35, neutral.dgX, e);
          pose.dgZ = lerp(0.12, neutral.dgZ, e);
        }
      }
    } else if (this.state === 'GRAB_EXECUTION') {
      const t = this.stateTimer;
      if (this._animateCustomGrabExecutionPose(pose, t)) {
        // Custom grab-execution choreography applied by subclass
      } else if (this.grabStyle === 'parry_riposte') {
        // Boss Parry -> 2-Stage Greataxe Knockdown & Vertical Waist-Cleave Execution (Eldr):
        // 0.00->0.30s: Crisp outward tower-shield deflect throwing player open
        // 0.30->0.54s: Coils heavy twin-headed greataxe wide back-right
        // 0.54->0.82s: Full-body horizontal sweep (t=0.68s) knocking the knight sideways flat onto the ice!
        // 0.82->1.34s: Squares up & hoists blazing Frost Greataxe HIGH OVERHEAD above crown (executioner beat!)
        // 1.34->1.56s: Brutal VERTICAL GUILLOTINE CHOP straight down across the sideways knight's waist (t=1.48s)!
        // 1.56->1.84s: Heavy axe blade buried in the frost/waist with impact tremor
        // 1.84->2.40s: Heavy lift smoothly back into Hoplite stance
        const neutral = this._createBasePose();
        this._animateNeutralPose(neutral);
        if (t < 0.30) {
          const e = smoothstep(t / 0.30);
          pose.torsoY = lerp(-0.18, 0.42, e);
          pose.torsoX = lerp(0.10, -0.06, e);
          pose.lShX = lerp(-1.12, -1.26, e);
          pose.lShY = lerp(-0.42, 0.32, e);
          pose.lShZ = lerp(-0.46, 0.78, e);
          pose.shX = lerp(1.06, 1.14, e);
          pose.shY = lerp(0.62, 0.12, e);
          pose.shZ = lerp(0.24, -0.18, e);
          pose.rShX = lerp(-0.18, -0.78, e);
          pose.rShZ = lerp(-0.82, -0.84, e);
          pose.swX = lerp(0.62, 0.52, e);
        } else if (t < 0.54) {
          // Coil wide back-right for Stage 1 knockdown horizontal sweep!
          const e = smoothstep((t - 0.30) / 0.24);
          pose.torsoY = lerp(0.42, -0.84, e);
          pose.torsoX = lerp(-0.06, 0.04, e);
          pose.lShX = lerp(-1.26, -0.72, e);
          pose.lShY = lerp(0.32, -0.10, e);
          pose.lShZ = lerp(0.78, 0.32, e);
          pose.shX = lerp(1.14, 0.68, e);
          pose.shY = lerp(0.12, 0.08, e);
          pose.shZ = lerp(-0.18, -0.06, e);
          pose.rShX = lerp(-0.78, -1.34, e);
          pose.rShZ = lerp(-0.84, -0.88, e);
          pose.swX = lerp(0.52, 0.62, e);
          pose.swZ = 0.28 * e;
        } else if (t < 0.82) {
          // Stage 1 Horizontal Sweep knocking the knight sideways flat across the ice!
          const e = smoothstep((t - 0.54) / 0.28);
          pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.10, e);
          pose.torsoY = lerp(-0.84, 0.86, e);
          pose.torsoX = lerp(0.04, 0.24, e);
          pose.leftLegX = -0.24 * e;
          pose.rightLegX = 0.26 * e;
          pose.lShX = -0.72;
          pose.lShY = -0.10;
          pose.lShZ = 0.32;
          pose.shX = 0.68;
          pose.shY = 0.08;
          pose.shZ = -0.06;
          pose.rShX = lerp(-1.34, -0.82, e);
          pose.rShZ = lerp(-0.88, 0.60, e);
          pose.swX = lerp(0.62, 1.00, e);
          pose.swZ = lerp(0.28, -0.32, e);
        } else if (t < 1.34) {
          // Chilling executioner overhead Frost Greataxe hoist towering over the sideways-lying knight!
          // Twist wrist swZ -> +PI/2 so the twin frost blades align vertically in the chop plane (razor-edge cut, never flat slap!)
          const e = smoothstep(Math.min(1, (t - 0.82) / 0.36));
          pose.bodyY = lerp(this.baseBodyY - 0.10, this.baseBodyY + 0.04, e);
          pose.torsoY = lerp(0.86, 0.06, e);
          pose.torsoX = lerp(0.24, -0.26, e);
          pose.leftLegX = lerp(-0.24, -0.16, e);
          pose.rightLegX = lerp(0.26, 0.18, e);
          pose.lShX = lerp(-0.72, -0.84, e);
          pose.lShY = lerp(-0.10, 0.10, e);
          pose.lShZ = lerp(0.32, 0.44, e);
          pose.shX = lerp(0.68, 0.78, e);
          pose.shY = lerp(0.08, -0.06, e);
          pose.shZ = -0.06;
          pose.rShX = lerp(-0.82, -2.44, e);
          pose.rShZ = lerp(0.60, -0.16, e);
          pose.swX = lerp(1.00, -0.28, e);
          pose.swZ = lerp(-0.32, -Math.PI * 0.5, e);
        } else if (t < 1.56) {
          // Stage 2 VERTICAL GUILLOTINE CHOP straight down across the sideways knight's waist (razor edge locked vertical)!
          const e = smoothstep((t - 1.34) / 0.22);
          pose.bodyY = lerp(this.baseBodyY + 0.04, this.baseBodyY - 0.26, e);
          pose.torsoY = lerp(0.06, 0.18, e);
          pose.torsoX = lerp(-0.26, 0.46, e);
          pose.leftLegX = lerp(-0.16, -0.40, e);
          pose.rightLegX = lerp(0.18, 0.44, e);
          pose.lShX = -0.84;
          pose.lShY = 0.10;
          pose.lShZ = 0.44;
          pose.shX = 0.78;
          pose.shY = -0.06;
          pose.shZ = -0.06;
          pose.rShX = lerp(-2.44, -0.80, e);
          pose.rShZ = lerp(-0.16, 0.18, e);
          pose.swX = lerp(-0.28, 1.34, e);
          pose.swZ = -Math.PI * 0.5;
        } else if (t < 1.84) {
          // Heavy frost greataxe blade buried vertically across the knight's waist & cracked ice!
          const tremor = Math.sin(t * 28) * 0.025;
          pose.bodyY = this.baseBodyY - 0.26;
          pose.torsoY = 0.18;
          pose.torsoX = 0.46 + tremor;
          pose.leftLegX = -0.40;
          pose.rightLegX = 0.44;
          pose.lShX = -0.84;
          pose.lShY = 0.10;
          pose.lShZ = 0.44;
          pose.shX = 0.78;
          pose.shY = -0.06;
          pose.shZ = -0.06;
          pose.rShX = -0.80 + tremor;
          pose.rShZ = 0.18;
          pose.swX = 1.34;
          pose.swZ = -Math.PI * 0.5;
        } else {
          const e = smoothstep((t - 1.84) / 0.56);
          pose.bodyY = lerp(this.baseBodyY - 0.26, neutral.bodyY, e);
          pose.torsoY = lerp(0.18, neutral.torsoY, e);
          pose.torsoX = lerp(0.46, neutral.torsoX, e);
          pose.leftLegX = -0.40 * (1 - e);
          pose.rightLegX = 0.44 * (1 - e);
          pose.lShX = lerp(-0.84, neutral.lShX, e);
          pose.lShY = lerp(0.10, neutral.lShY, e);
          pose.lShZ = lerp(0.44, neutral.lShZ, e);
          pose.shX = lerp(0.78, neutral.shX, e);
          pose.shY = lerp(-0.06, neutral.shY, e);
          pose.shZ = lerp(-0.06, neutral.shZ, e);
          pose.rShX = lerp(-0.80, neutral.rShX, e);
          pose.rShZ = lerp(0.18, neutral.rShZ, e);
          pose.swX = lerp(1.34, neutral.swX, e);
          pose.swZ = lerp(-Math.PI * 0.5, neutral.swZ, e);
        }
      } else if (this.grabStyle === 'behead') {
        // Exact 3D Scythe Hook-Yank -> Neck-Level Guillotine Decapitation Pose (Malkai):
        // 0.00->0.68s: Curved crescent blade LOCKED at neck height (worldY ≈ 1.24m), violently yanks arm straight back!
        // 0.68->1.50s: Draws glowing scythe wide back-right at kneeling neck height (worldY ≈ 1.15m) & pauses
        // 1.50->1.84s: Blinding horizontal guillotine decapitation sweep right through kneeling knight's neck!
        // 1.84->2.55s: Smooth hover flourish back to neutral stance
        pose.leftLegX = 0;
        pose.rightLegX = 0;
        pose.bodyY = this.baseBodyY + Math.sin(this.elapsedAnim * 3.0) * 0.06;
        if (t < 0.68) {
          const e = smoothstep(t / 0.68);
          pose.torsoY = lerp(0.32, 0.04, e);
          pose.torsoX = lerp(0.20, -0.26, e);
          pose.rShX = lerp(-1.14, 0.22, e);
          pose.rShZ = lerp(0.34, 0.14, e);
          pose.swX = 0.22 - (pose.torsoX + pose.rShX); // Keeps curved scythe hook dead-level while yanking knight ~1.3m inward!
          pose.swZ = lerp(0.24, 0.10, e);
          pose.lShX = lerp(-0.78, -0.95, e);
          pose.lShZ = lerp(0.42, 0.62, e);
        } else if (t < 1.24) {
          const e = smoothstep((t - 0.68) / 0.56);
          pose.torsoY = lerp(0.04, -1.12, e);
          pose.torsoX = lerp(-0.26, 0.10, e);
          pose.rShX = lerp(0.22, -0.82, e);
          pose.rShZ = lerp(0.14, -1.14, e);
          pose.swX = 0.26 - (pose.torsoX + pose.rShX); // Poised level with kneeling knight's neck (y ≈ 1.15m)!
          pose.swZ = 0.10 * (1 - e);
          pose.lShX = lerp(-0.95, -0.58, e);
          pose.lShZ = lerp(0.62, 0.55, e);
        } else if (t < 1.50) {
          const tremor = Math.sin(t * 38) * 0.018;
          pose.torsoY = -1.12;
          pose.torsoX = 0.10 + tremor;
          pose.rShX = -0.82 + tremor;
          pose.rShZ = -1.14;
          pose.swX = 0.26 - (pose.torsoX + pose.rShX);
          pose.lShX = -0.58;
          pose.lShZ = 0.55;
        } else if (t < 1.84) {
          const e = smoothstep((t - 1.50) / 0.34);
          pose.torsoY = lerp(-1.12, 1.26, e);
          pose.torsoX = lerp(0.10, 0.24, e);
          pose.rShX = lerp(-0.82, -0.78, e);
          pose.rShZ = lerp(-1.14, 1.00, e);
          pose.swX = 0.28 - (pose.torsoX + pose.rShX); // Slices dead-level across kneeling neck!
          pose.lShX = lerp(-0.58, -0.92, e);
          pose.lShZ = lerp(0.55, 0.85, e);
        } else {
          const e = smoothstep((t - 1.84) / 0.71);
          pose.torsoY = 1.26 * (1 - e);
          pose.torsoX = lerp(0.24, 0.14, e);
          pose.rShX = lerp(-0.78, -0.32, e);
          pose.rShZ = lerp(1.00, -0.48, e);
          pose.swX = lerp(0.82, -0.35, e);
          pose.lShX = lerp(-0.92, -0.68, e);
          pose.lShZ = lerp(0.85, 0.42, e);
        }
      } else if (this.grabStyle === 'maul') {
        // Savage Feral 3-Bite Maul Pose! Crouches low over pinned player, snaps jaw wide & lunges head 3 times!
        if (t < 1.98) {
          pose.bodyY = this.baseBodyY - 0.32;
          pose.rShX = -1.15;
          pose.rShZ = 0.28;
          pose.lShX = -1.15;
          pose.lShZ = -0.28;
          // 3 biting chomp cycles centered around 0.55s, 1.15s, 1.75s
          const cycle = (t % 0.60) / 0.60;
          const lunge = cycle < 0.45 ? smoothstep(cycle / 0.45) : 1 - smoothstep((cycle - 0.45) / 0.55);
          pose.torsoX = 0.32 + 0.34 * lunge;
          pose.torsoY = Math.sin(t * 15) * 0.22;
          pose.headX = 0.15 + 0.38 * lunge;
          pose.jawX = cycle < 0.72 ? 0.58 * (1 - Math.abs(cycle - 0.35) * 2.2) : 0.04;
        } else {
          // Savage upward fling tossing knight backward!
          const e = smoothstep((t - 1.98) / 0.57);
          pose.bodyY = lerp(this.baseBodyY - 0.32, this.baseBodyY, e);
          pose.torsoX = lerp(0.45, -0.24, Math.min(1, e * 2)) * (1 - e);
          pose.rShX = lerp(-1.15, -0.42, e);
          pose.lShX = lerp(-1.15, -0.35, e);
          pose.jawX = 0.35 * (1 - e);
        }
      } else if (t < 0.78) {
        const e = smoothstep(t / 0.78);
        pose.torsoX = lerp(0.20, -0.16, e);
        pose.torsoY = lerp(0.28, -0.18, e);
        pose.lShX = lerp(-1.55, -2.55, e);
        pose.lShZ = lerp(0.10, 0.22, e);
        pose.rShX = -0.25;
        pose.rShZ = -0.45;
      } else if (t < 1.44) {
        const e = smoothstep((t - 0.78) / 0.66);
        pose.torsoX = lerp(-0.16, -0.24, e);
        pose.torsoY = lerp(-0.18, -0.82, e);
        pose.lShX = lerp(-2.55, -2.62, e);
        pose.lShZ = lerp(0.22, 0.56, e);
        pose.rShX = -0.25;
        pose.rShZ = -0.52;
      } else if (t < 1.72) {
        const e = smoothstep((t - 1.44) / 0.28);
        pose.torsoX = lerp(-0.24, 0.34, e);
        pose.torsoY = lerp(-0.82, 0.78, e);
        pose.lShX = lerp(-2.62, -0.95, e);
        pose.lShZ = lerp(0.56, -0.15, e);
        pose.rShX = -0.35;
        pose.rShZ = -0.32;
      } else {
        const e = smoothstep((t - 1.72) / 0.83);
        pose.torsoX = 0.34 * (1 - e);
        pose.torsoY = 0.78 * (1 - e);
        pose.lShX = lerp(-0.95, -0.35, e);
        pose.lShZ = lerp(-0.15, 0.25, e);
        pose.rShX = lerp(-0.35, -0.42, e);
        pose.rShZ = lerp(-0.32, -0.18, e);
      }
    } else if (this.state === 'PHASE_TRANSITION') {
      if (this._animateCustomPhaseTransitionPose(pose)) {
        // Custom twin/partner phase-transition pose applied by subclass!
      } else {
        const t = this.stateTimer;
        const by = this.baseBodyY;
        const ky = Math.max(0.36, this.kneelBodyY);
        if (this.transitionType === 'revive') {
        // Dramatic 5-Stage Collapse-to-Ground -> Resurrection Animation (5.10s–5.35s)
        if (t < 0.85) {
          // Stage 1: Drops onto one knee clutching chest
          const e = smoothstep(t / 0.80);
          pose.bodyY = lerp(by, ky, e);
          pose.torsoX = 0.28 * e;
          pose.torsoY = -0.15 * e;
          pose.headX = 0.34 * e;
          pose.leftLegX = -0.80 * e;
          pose.rightLegX = 0.86 * e;
          pose.rShX = lerp(-0.42, -0.52, e);
          pose.rShZ = lerp(-0.18, -0.32, e);
          pose.swX = lerp(0.30, 1.08, e);
          pose.lShX = lerp(-0.35, -1.00, e);
          pose.lShZ = lerp(0.25, -0.22, e);
          pose.wingSpread = 0.08 * (1 - e);
        } else if (t < 1.95) {
          // Stage 2: Collapses completely onto the stone floor in false defeat!
          const e = smoothstep(Math.min(1, (t - 0.85) / 0.65));
          pose.bodyY = lerp(ky, 0.34, e);
          pose.bodyX = 0.22 * e;
          pose.bodyZ = 0.62 * e;
          pose.torsoX = lerp(0.28, 0.88, e);
          pose.torsoY = lerp(-0.15, 0.15, e);
          pose.torsoZ = 0.38 * e;
          pose.headX = lerp(0.34, 0.60, e);
          pose.leftLegX = lerp(-0.80, -0.38, e);
          pose.rightLegX = lerp(0.86, 0.42, e);
          pose.rShX = lerp(-0.52, -0.20, e);
          pose.rShZ = lerp(-0.32, -0.95, e);
          pose.swX = lerp(1.08, 0.66, e);
          pose.swZ = -0.30 * e;
          pose.lShX = lerp(-1.00, -0.25, e);
          pose.lShZ = lerp(-0.22, 0.72, e);
          pose.wingSpread = 0;
        } else if (t < 2.68) {
          // Stage 3A: Stirs back to life — rolls upright onto knee & plants weapon to heave off ground!
          const e = smoothstep((t - 1.95) / 0.73);
          const tremor = Math.sin(t * 42) * 0.02 * Math.sin(e * Math.PI);
          pose.bodyY = lerp(0.34, ky, e);
          pose.bodyX = 0.22 * (1 - e);
          pose.bodyZ = 0.62 * (1 - e);
          pose.torsoX = lerp(0.88, 0.36, e) + tremor;
          pose.torsoY = 0.15 * (1 - e);
          pose.torsoZ = 0.38 * (1 - e);
          pose.headX = lerp(0.60, 0.10, e);
          pose.leftLegX = lerp(-0.38, -0.78, e);
          pose.rightLegX = lerp(0.42, 0.84, e);
          pose.rShX = lerp(-0.20, -0.68, e);
          pose.rShZ = lerp(-0.95, -0.45, e);
          pose.swX = lerp(0.66, 0.96, e);
          pose.swZ = -0.30 * (1 - e);
          pose.lShX = lerp(-0.25, -0.95, e);
          pose.lShZ = lerp(0.72, 0.45, e);
          pose.wingSpread = 0.35 * e;
        } else if (t < 3.45) {
          // Stage 3B: Heaves off kneeling leg into surging awakening stance as HP finishes refilling!
          const e = smoothstep((t - 2.68) / 0.77);
          const tremor = Math.sin(t * 44) * 0.022 * Math.sin(e * Math.PI);
          pose.bodyY = lerp(ky, by + 0.06, e);
          pose.torsoX = lerp(0.36, -0.18, e) + tremor;
          pose.headX = lerp(0.10, -0.32, e);
          pose.jawX = 0.58 * e;
          pose.leftLegX = -0.78 * (1 - e);
          pose.rightLegX = 0.84 * (1 - e);
          pose.rShX = lerp(-0.68, -1.78, e);
          pose.rShZ = lerp(-0.45, -0.68, e);
          pose.swX = lerp(0.96, 0.12, e);
          pose.lShX = lerp(-0.95, -1.55, e);
          pose.lShZ = lerp(0.45, 0.68, e);
          pose.wingSpread = lerp(0.35, 0.92, e);
          pose.wingFlap = Math.sin(t * 10) * 0.38 * e;
        } else if (t < 4.30) {
          // Stage 4: Cataclysmic awakening roar & flare!
          const e = smoothstep(Math.min(1, (t - 3.45) / 0.52));
          pose.bodyY = by + 0.06;
          pose.torsoX = lerp(-0.18, -0.36, e);
          pose.headX = lerp(-0.32, -0.44, e);
          pose.jawX = 0.70;
          pose.rShX = lerp(-1.78, -2.28, e);
          pose.rShZ = lerp(-0.68, -1.02, e);
          pose.swX = lerp(0.12, -0.14, e);
          pose.lShX = lerp(-1.55, -2.02, e);
          pose.lShZ = lerp(0.68, 1.05, e);
          pose.wingSpread = 1.15;
          pose.wingFlap = Math.sin(t * 16) * 0.55;
        } else {
          // Stage 5: Settle smoothly back into combat stance
          const e = smoothstep((t - 4.30) / Math.max(0.25, this.transitionDuration - 4.30));
          pose.bodyY = lerp(by + 0.06, by, e);
          pose.torsoX = -0.36 * (1 - e);
          pose.headX = -0.44 * (1 - e);
          pose.jawX = 0.70 * (1 - e);
          pose.rShX = lerp(-2.28, -0.42, e);
          pose.rShZ = lerp(-1.02, -0.18, e);
          pose.swX = lerp(-0.14, 0.30, e);
          pose.lShX = lerp(-2.02, -0.35, e);
          pose.lShZ = lerp(1.05, 0.25, e);
          pose.wingSpread = lerp(1.15, 0.28, e);
          pose.wingFlap = Math.sin(t * 10) * 0.22 * (1 - e);
        }
      } else {
        // Longer 3-Stage Threshold Phase Transition Animation (3.35s)
        if (t < 1.45) {
          const e = smoothstep(Math.min(1, t / 0.78));
          const tremor = t > 0.72 ? Math.sin(t * 40) * 0.02 : 0;
          pose.bodyY = lerp(by, by - 0.24, e);
          pose.torsoX = 0.30 * e + tremor;
          pose.headX = 0.26 * e;
          pose.leftLegX = -0.38 * e;
          pose.rightLegX = 0.38 * e;
          pose.rShX = lerp(-0.42, -1.68, e);
          pose.rShZ = lerp(-0.18, -0.60, e);
          pose.swX = lerp(0.30, 0.92, e);
          pose.lShX = lerp(-0.35, -1.48, e);
          pose.lShZ = lerp(0.25, 0.62, e);
          pose.wingSpread = 0.85 * e;
        } else if (t < 2.45) {
          const e = smoothstep(Math.min(1, (t - 1.45) / 0.52));
          pose.bodyY = lerp(by - 0.24, by + 0.05, e);
          pose.torsoX = lerp(0.30, -0.34, e);
          pose.headX = lerp(0.26, -0.34, e);
          pose.jawX = 0.62 * e;
          pose.leftLegX = -0.38 * (1 - e);
          pose.rightLegX = 0.38 * (1 - e);
          pose.rShX = lerp(-1.68, -2.24, e);
          pose.rShZ = lerp(-0.60, -0.98, e);
          pose.swX = lerp(0.92, -0.14, e);
          pose.lShX = lerp(-1.48, -1.94, e);
          pose.lShZ = lerp(0.62, 0.98, e);
          pose.wingSpread = 1.08;
          pose.wingFlap = Math.sin(t * 15) * 0.50;
        } else {
          const e = smoothstep((t - 2.45) / 0.90);
          pose.bodyY = lerp(by + 0.05, by, e);
          pose.torsoX = -0.34 * (1 - e);
          pose.headX = -0.34 * (1 - e);
          pose.jawX = 0.62 * (1 - e);
          pose.rShX = lerp(-2.24, -0.42, e);
          pose.rShZ = lerp(-0.98, -0.18, e);
          pose.swX = lerp(-0.14, 0.30, e);
          pose.lShX = lerp(-1.94, -0.35, e);
          pose.lShZ = lerp(0.98, 0.25, e);
          pose.wingSpread = lerp(1.08, 0.22, e);
          pose.wingFlap = Math.sin(t * 10) * 0.20 * (1 - e);
        }
      }
      }
    } else if (this.state === 'ATTACK') {
      this._animateAttackPose(pose);
    } else {
      this._animateCustomStatePose(pose);
    }

    // Smooth probe-safe pose crossfade on live gameplay state/attack transitions (dt > 0).
    // When dt === 0 (reset, swept blade hitbox probes, or C0 probes), apply exact raw pose!
    if (dt > 0) {
      const poseKey = this.state === 'ATTACK' ? `ATTACK:${this.currentAttack || ''}` : this.state;
      const skipCrossfade =
        this.state === 'GRAB_EXECUTION' ||
        this.state === 'CRITICAL_VICTIM' ||
        this.state === 'DEAD';
      if (skipCrossfade) {
        this._blendTimer = 1;
        this._blendDuration = 0.001;
        this._blendFrom = null;
      } else if (this._lastPoseKey && poseKey !== this._lastPoseKey && this._curPose) {
        this._blendFrom = { ...this._curPose };
        this._blendTimer = 0;
        this._blendDuration = 0.11;
      }
      this._lastPoseKey = poseKey;

      if (this._blendTimer < this._blendDuration && this._blendFrom) {
        this._blendTimer = Math.min(this._blendDuration, this._blendTimer + dt);
        const alpha = smoothstep(this._blendTimer / this._blendDuration);
        for (const k in pose) {
          if (k === 'capeX' || typeof pose[k] !== 'number' || typeof this._blendFrom[k] !== 'number') continue;
          if (k === 'bodyYRot') {
            const fromWrapped =
              ((((this._blendFrom[k] + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
            pose[k] = lerpAngle(fromWrapped, pose[k], alpha);
          } else {
            pose[k] = lerp(this._blendFrom[k], pose[k], alpha);
          }
        }
      }
      this._curPose = { ...pose };
    }

    r.body.position.y = pose.bodyY;
    r.body.rotation.set(pose.bodyX, pose.bodyYRot, pose.bodyZ);
    r.torso.rotation.set(pose.torsoX, pose.torsoY, pose.torsoZ);
    r.head.rotation.set(pose.headX, pose.headY, 0);
    if (r.jawPivot) r.jawPivot.rotation.x = Math.max(0, pose.jawX);
    if (r.leftWing && r.rightWing) {
      r.leftWing.rotation.set(0, -0.35 + pose.wingFlap, pose.wingSpread * 0.28 + pose.wingFlap * 0.35);
      r.rightWing.rotation.set(0, 0.35 - pose.wingFlap, -(pose.wingSpread * 0.28 + pose.wingFlap * 0.35));
    }
    r.rightShoulder.rotation.set(pose.rShX, pose.rShY, pose.rShZ);
    r.swordPivot.rotation.set(pose.swX, pose.swY, pose.swZ);
    r.leftShoulder.rotation.set(pose.lShX, pose.lShY, pose.lShZ);
    if (r.daggerPivot) r.daggerPivot.rotation.set(pose.dgX, 0, pose.dgZ);
    if (r.shieldPivot) r.shieldPivot.rotation.set(pose.shX, pose.shY, pose.shZ);
    r.leftLeg.rotation.x = pose.leftLegX;
    r.rightLeg.rotation.x = pose.rightLegX;
    const targetCapeX = pose.capeX !== null ? pose.capeX : (this.baseCapeX + Math.abs(pose.leftLegX) * this.capeWalkScale);
    if (dt > 0) {
      this._capeX += (targetCapeX - this._capeX) * (1 - Math.exp(-14 * dt));
    }
    r.capePivot.rotation.x = this._capeX;
  }

  _animateAttackPose() {}
  _animateCustomStatePose() {}

  // Reusable smooth animation archetypes for Boss subclasses (with grounded athletic footwork & weight transfer!)
  _poseSlash1(pose, t, start, end, windup, recover) {
    if (t < start) {
      const e = smoothstep(t / Math.max(0.01, start));
      pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.08, e);
      pose.bodyZ = -0.10 * e;
      pose.torsoY = -0.68 * e;
      pose.torsoX = -0.04 * e;
      pose.leftLegX = -0.28 * e;
      pose.rightLegX = 0.34 * e;
      pose.rShX = lerp(-0.42, -1.55, e);
      pose.rShZ = lerp(-0.18, -0.76, e);
      pose.swX = lerp(0.30, 0.35, e);
      pose.swZ = 0.24 * e;
      pose.lShX = lerp(-0.35, -0.65, e);
      pose.lShZ = lerp(0.25, 0.45, e);
    } else if (t <= end) {
      const e = smoothstep((t - start) / Math.max(0.01, end - start));
      pose.bodyY = lerp(this.baseBodyY - 0.08, this.baseBodyY - 0.14, e);
      pose.bodyZ = lerp(-0.10, 0.14, e);
      pose.torsoY = lerp(-0.68, 0.82, e);
      pose.torsoX = lerp(-0.04, 0.24, e);
      pose.leftLegX = lerp(-0.28, 0.46, e);
      pose.rightLegX = lerp(0.34, -0.44, e);
      pose.rShX = lerp(-1.55, -0.68, e);
      pose.rShZ = lerp(-0.76, 0.56, e);
      pose.swX = lerp(0.35, 0.92, e);
      pose.swZ = lerp(0.24, -0.32, e);
      pose.lShX = lerp(-0.65, -0.18, e);
      pose.lShZ = lerp(0.45, 0.65, e);
    } else {
      const e = smoothstep((t - end) / Math.max(0.01, recover));
      pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY, e);
      pose.bodyZ = 0.14 * (1 - e);
      pose.torsoY = 0.82 * (1 - e);
      pose.torsoX = 0.24 * (1 - e);
      pose.leftLegX = 0.46 * (1 - e);
      pose.rightLegX = -0.44 * (1 - e);
      pose.rShX = lerp(-0.68, -0.42, e);
      pose.rShZ = lerp(0.56, -0.18, e);
      pose.swX = lerp(0.92, 0.30, e);
      pose.swZ = -0.32 * (1 - e);
      pose.lShX = lerp(-0.18, -0.35, e);
      pose.lShZ = lerp(0.65, 0.25, e);
    }
  }

  _poseOverheadSlam(pose, t, start, end, recover) {
    if (t < start) {
      const e = smoothstep(t / Math.max(0.01, start));
      pose.bodyY = lerp(this.baseBodyY, this.baseBodyY + 0.08, e);
      pose.torsoX = -0.22 * e;
      pose.torsoY = -0.14 * e;
      pose.leftLegX = -0.24 * e;
      pose.rightLegX = 0.28 * e;
      pose.rShX = lerp(-0.42, -2.25, e);
      pose.rShZ = lerp(-0.18, -0.24, e);
      pose.swX = lerp(0.30, -0.15, e);
      // Twist weapon shaft -90 deg so +X cutting edge / scythe crescent / halberd axe-wing / hammer face strikes DOWNWARD!
      pose.swZ = -Math.PI * 0.5 * e;
      pose.lShX = lerp(-0.35, -1.65, e);
    } else if (t <= end) {
      const e = smoothstep((t - start) / Math.max(0.01, end - start));
      pose.bodyY = lerp(this.baseBodyY + 0.08, this.baseBodyY - 0.20, e);
      pose.torsoX = lerp(-0.22, 0.34, e);
      // Bring slamming arm inward across boss centerline so vertical chops strike straight onto frontal targets at all rigScales!
      pose.torsoY = lerp(-0.14, 0.24, e);
      pose.leftLegX = lerp(-0.24, -0.52, e);
      pose.rightLegX = lerp(0.28, 0.56, e);
      pose.rShX = lerp(-2.25, -0.78, e);
      pose.rShZ = lerp(-0.24, 0.26, e);
      pose.swX = lerp(-0.15, 0.72, e);
      pose.swZ = -Math.PI * 0.5;
      pose.lShX = lerp(-1.65, -0.65, e);
    } else {
      const e = smoothstep((t - end) / Math.max(0.01, recover));
      pose.bodyY = lerp(this.baseBodyY - 0.20, this.baseBodyY, e);
      pose.torsoX = 0.34 * (1 - e);
      pose.torsoY = 0.24 * (1 - e);
      pose.leftLegX = -0.52 * (1 - e);
      pose.rightLegX = 0.56 * (1 - e);
      pose.rShX = lerp(-0.78, -0.42, e);
      pose.rShZ = lerp(0.26, -0.18, e);
      pose.swX = lerp(0.72, 0.30, e);
      pose.swZ = -Math.PI * 0.5 * (1 - e);
      pose.lShX = lerp(-0.65, -0.35, e);
    }
  }

  _poseThrustLunge(pose, t, start, end, recover) {
    if (t < start) {
      const e = smoothstep(t / Math.max(0.01, start));
      pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.14, e);
      pose.torsoY = -0.52 * e;
      pose.torsoX = 0.14 * e;
      pose.leftLegX = -0.36 * e;
      pose.rightLegX = 0.40 * e;
      pose.rShX = lerp(-0.42, -0.78, e);
      pose.rShZ = lerp(-0.18, -0.22, e);
      pose.swX = lerp(0.30, -(0.14 - 0.78) + 0.18, e);
      pose.lShX = lerp(-0.35, -0.82, e);
      pose.lShZ = lerp(0.25, 0.52, e);
    } else if (t <= end) {
      const e = smoothstep((t - start) / Math.max(0.01, end - start));
      pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY - 0.22, e);
      pose.torsoY = lerp(-0.52, 0.32, e);
      pose.torsoX = lerp(0.14, 0.28, e);
      pose.leftLegX = lerp(-0.36, -0.68, e);
      pose.rightLegX = lerp(0.40, 0.74, e);
      pose.rShX = lerp(-0.78, -1.10, e);
      pose.rShZ = lerp(-0.22, 0.12, e);
      // Chest-height horizontal spear/halberd thrust (y ≈ 1.3m, never sailing over player's head!)
      pose.swX = -(pose.torsoX + pose.rShX) + 0.26;
      pose.lShX = lerp(-0.82, -0.15, e);
      pose.lShZ = lerp(0.52, 0.78, e);
    } else {
      const e = smoothstep((t - end) / Math.max(0.01, recover));
      pose.bodyY = lerp(this.baseBodyY - 0.22, this.baseBodyY, e);
      pose.torsoY = 0.32 * (1 - e);
      pose.torsoX = 0.28 * (1 - e);
      pose.leftLegX = -0.68 * (1 - e);
      pose.rightLegX = 0.74 * (1 - e);
      pose.rShX = lerp(-1.10, -0.42, e);
      pose.rShZ = lerp(0.12, -0.18, e);
      pose.swX = lerp(1.08, 0.30, e);
      pose.lShX = lerp(-0.15, -0.35, e);
      pose.lShZ = lerp(0.78, 0.25, e);
    }
  }

  _posePlungeGround(pose, t, start, end, recover) {
    if (t < start) {
      const e = smoothstep(t / Math.max(0.01, start));
      pose.bodyY = lerp(this.baseBodyY, this.baseBodyY + 0.08, e);
      pose.torsoX = -0.14 * e;
      pose.leftLegX = -0.22 * e;
      pose.rightLegX = 0.26 * e;
      pose.rShX = lerp(-0.42, -1.95, e);
      pose.rShZ = lerp(-0.18, -0.26, e);
      pose.swX = lerp(0.30, -0.10, e);
      pose.swZ = -Math.PI * 0.5 * e;
    } else if (t <= end) {
      const e = smoothstep((t - start) / Math.max(0.01, end - start));
      pose.bodyY = lerp(this.baseBodyY + 0.08, this.baseBodyY - 0.22, e);
      pose.torsoX = lerp(-0.14, 0.32, e);
      pose.leftLegX = lerp(-0.22, -0.56, e);
      pose.rightLegX = lerp(0.26, 0.60, e);
      pose.rShX = lerp(-1.95, -0.78, e);
      pose.rShZ = lerp(-0.26, -0.10, e);
      pose.swX = lerp(-0.10, 0.68, e);
      pose.swZ = -Math.PI * 0.5;
    } else {
      const e = smoothstep((t - end) / Math.max(0.01, recover));
      pose.bodyY = lerp(this.baseBodyY - 0.22, this.baseBodyY, e);
      pose.torsoX = 0.32 * (1 - e);
      pose.leftLegX = -0.56 * (1 - e);
      pose.rightLegX = 0.60 * (1 - e);
      pose.rShX = lerp(-0.78, -0.42, e);
      pose.rShZ = lerp(-0.10, -0.18, e);
      pose.swX = lerp(0.68, 0.30, e);
      pose.swZ = -Math.PI * 0.5 * (1 - e);
    }
  }

  _poseScytheHookGrab(pose, t) {
    // Exact 3D Neck-Level Scythe Hook Lunge:
    // 0.00->0.86s: Poises glowing crimson-violet crescent scythe LOW & wide-right at neck height (worldY ≈ 1.24m)
    // 0.86->1.08s: Thrusts scythe straight forward past player's shoulder at exact neck height
    // 1.08->1.32s: Snaps crescent blade sharply INWARD around player's neck to hook them!
    // 1.32->1.98s: Smooth recovery if whiffed
    pose.leftLegX = 0;
    pose.rightLegX = 0;
    if (t < 0.86) {
      const e = smoothstep(t / 0.86);
      pose.torsoY = -0.58 * e;
      pose.torsoX = lerp(0.14, 0.18, e);
      pose.rShX = lerp(-0.32, -0.72, e);
      pose.rShZ = lerp(-0.48, -0.54, e);
      pose.swX = lerp(-0.35, 0.20 - (0.18 - 0.72), e);
      pose.lShX = lerp(-0.68, -0.46, e);
      pose.lShZ = lerp(0.42, 0.64, e);
    } else if (t < 1.08) {
      // Thrust straight forward along player's side so curved crescent reaches behind their neck!
      const e = smoothstep((t - 0.86) / 0.22);
      pose.torsoY = lerp(-0.58, -0.16, e);
      pose.torsoX = lerp(0.18, 0.20, e);
      pose.rShX = lerp(-0.72, -1.14, e);
      pose.rShZ = lerp(-0.54, -0.22, e);
      pose.swX = 0.20 - (pose.torsoX + pose.rShX); // Exact neck-height level shaft!
      pose.lShX = lerp(-0.46, -0.70, e);
      pose.lShZ = lerp(0.64, 0.48, e);
    } else if (t <= 1.32) {
      // Snap curved crescent hook sharply INWARD across centerline (x = 0, y ≈ 1.24m) to snag player!
      const e = smoothstep((t - 1.08) / 0.24);
      pose.torsoY = lerp(-0.16, 0.32, e);
      pose.torsoX = 0.20;
      pose.rShX = -1.14;
      pose.rShZ = lerp(-0.22, 0.34, e);
      pose.swX = 0.20 - (pose.torsoX + pose.rShX);
      pose.swZ = 0.24 * e;
      pose.lShX = lerp(-0.70, -0.78, e);
      pose.lShZ = lerp(0.48, 0.42, e);
    } else {
      const e = smoothstep((t - 1.32) / 0.66);
      pose.torsoY = 0.32 * (1 - e);
      pose.torsoX = lerp(0.20, 0.14, e);
      pose.rShX = lerp(-1.14, -0.32, e);
      pose.rShZ = lerp(0.34, -0.48, e);
      pose.swX = lerp(1.14, -0.35, e);
      pose.swZ = 0.24 * (1 - e);
      pose.lShX = lerp(-0.78, -0.68, e);
      pose.lShZ = 0.42;
    }
  }

  _poseGrabLunge(pose, t) {
    if (t < 0.92) {
      const e = smoothstep(t / 0.92);
      pose.torsoY = -0.45 * e;
      pose.torsoX = 0.14 * e;
      pose.lShX = lerp(-0.35, -1.25, e);
      pose.lShZ = lerp(0.25, 0.72, e);
      pose.rShX = lerp(-0.42, -0.18, e);
      pose.rShZ = lerp(-0.18, -0.58, e);
    } else if (t <= 1.30) {
      const e = smoothstep((t - 0.92) / 0.38);
      pose.torsoY = lerp(-0.45, 0.34, e);
      pose.torsoX = lerp(0.14, 0.24, e);
      pose.lShX = lerp(-1.25, -1.62, e);
      pose.lShZ = lerp(0.72, -0.06, e);
      pose.rShX = -0.18;
      pose.rShZ = -0.58;
    } else {
      const e = smoothstep((t - 1.30) / 0.68);
      pose.torsoY = 0.34 * (1 - e);
      pose.torsoX = 0.24 * (1 - e);
      pose.lShX = lerp(-1.62, -0.35, e);
      pose.lShZ = lerp(-0.06, 0.25, e);
      pose.rShX = lerp(-0.18, -0.42, e);
      pose.rShZ = lerp(-0.58, -0.18, e);
    }
  }
}
