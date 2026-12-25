import * as THREE from 'three';
import { ARENA_RADIUS } from './arena.js';

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export class PlayerController {
  constructor(rig, vfx, sound, trail) {
    this.rig = rig;
    this.vfx = vfx;
    this.sound = sound;
    this.trail = trail;

    this.maxHp = 1000;
    this.maxStamina = 100;
    this.maxFlasks = 3;
    this.incomingDamageMult = 1.0;

    // Single source of truth for Parry timing (60fps frame-tuned: 10f startup 0.167s, 12f active 0.200s -> 0.367s, 0.253s recovery)
    this.parryStartup = 0.167;
    this.parryActiveEnd = 0.367;
    this.parryDuration = 0.62;

    this.reset();
  }

  setIncomingDamageMultiplier(mult = 1.0) {
    this.incomingDamageMult = Math.max(0.5, Number(mult) || 1.0);
  }

  reset() {
    this.hp = this.maxHp;
    this.stamina = this.maxStamina;
    this.flasks = this.maxFlasks;
    this.staminaRegenDelay = 0;
    this.exhaustedTimer = 0;

    this.state = 'IDLE'; // IDLE | ROLL | LIGHT | HEAVY | PARRY | HEAL | CRITICAL | HITSTUN | GUARD_BREAK | DEAD
    this.stateTimer = 0;
    this.stateDuration = 0;

    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.attackHasHit = false;
    this.healApplied = false;

    // Hold-to-charge Heavy Attack tracking
    this.chargeTime = 0;
    this.chargeRatio = 0;
    this.chargeFullTriggered = false;
    this.minChargeTime = 0.22;
    this.maxChargeTime = 0.78;

    this.isBlocking = false;
    this.isSprinting = false;
    this.sprintMomentumTimer = 0;
    this.postRollWindow = 0;
    this.walkCycle = 0;

    // Status Effects: Bleed (Malgrath) & Frostbite (Eldr)
    this.bleedBuildup = 0;
    this.bleedImmunity = 0;
    this.bleedDecayDelay = 0;
    this.frostBuildup = 0;
    this.frostDebuffTimer = 0;
    this.frostDebuffDuration = 12.0;
    this.frostDecayDelay = 0;

    // Input buffer for authentic Souls-like responsiveness
    this.bufferedAction = null;
    this.bufferTimer = 0;

    // Critical riposte tracking
    this.critStage1Done = false;
    this.critStage2Done = false;
    this.criticalPartner = false;

    // Physics / transform
    this.pos = this.rig.root.position;
    this.pos.set(0, 0, 8.5);
    this.yaw = Math.PI; // facing -Z toward boss
    this.rig.root.rotation.set(0, this.yaw, 0);
    this.rollDir = new THREE.Vector3(0, 0, -1);
    this.guardBreakDir = new THREE.Vector3(0, 0, 1);
    this.throwDir = new THREE.Vector3(0, 0, 1);
    this.throwStartY = 2.0;
    this.throwReleased = false;
    this.grabStyle = 'hurl';
    this.hookStartPos = null;
    this.hookKneelPos = null;
    this.riposteBaseYaw = null;
    this.riposteStandSpot = null;
    this.riposteLaySpot = null;
    this.deathFallDone = false;
    this.deadProne = false;

    this.rig.body.position.set(0, 0.92, 0);
    this.rig.body.rotation.set(0, 0, 0);
    this.rig.torso.rotation.set(0, 0, 0);
    this.rig.head.rotation.set(0, 0, 0);
    this.rig.flaskMesh.visible = false;
    this.rig.parryGlowMat.opacity = 0;
    this.rig.chargeAuraMat.opacity = 0;
    this.trail.clear();

    // Continuous pose crossfade state for fluid transitions between hits & states
    this.curPose = {
      bodyY: 0.92,
      torsoX: 0,
      torsoY: 0,
      rShX: -0.35,
      rShY: 0,
      rShZ: -0.18,
      swX: 0.25,
      swY: 0,
      swZ: 0,
      lShX: -0.38,
      lShY: 0.15,
      lShZ: 0.2,
      shRotX: 0.25,
      shRotY: 0.3,
      shRotZ: 0,
      leftLegX: 0,
      rightLegX: 0,
    };
    this._capeX = 0.12;
    this.rollExitRotX = 0;
    this.blendFrom = { ...this.curPose };
    this.blendTimer = 1;
    this.blendDuration = 0.001;
    this._animatePose(0);
    this.rig.root.updateMatrixWorld(true);
  }

  _beginPoseBlend(duration = 0.14) {
    this.blendFrom = { ...this.curPose };
    if (this.state === 'ROLL') {
      // Capture shortest signed residual somersault pitch so early ROLL -> ROLL_ATTACK cancel rolls smoothly upright!
      const raw = this.rig.body.rotation.x;
      this.rollExitRotX = ((((raw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
    } else {
      this.rollExitRotX = 0;
    }
    this.blendTimer = 0;
    this.blendDuration = Math.max(0.001, duration);
  }

  queueAction(action) {
    if (this.state === 'DEAD' || this.state === 'CRITICAL' || this.state === 'GRABBED') return;
    this.bufferedAction = action;
    // Allow buffering Roll Attack cleanly from anywhere inside a roll!
    this.bufferTimer = this.state === 'ROLL' && action === 'LIGHT' ? 0.42 : 0.24;
  }

  isInvulnerable() {
    if (this.state === 'CRITICAL') return true;
    if (this.state === 'PARRY_SUCCESS' && this.stateTimer <= 0.22) return true;
    if (this.state === 'ROLL') {
      return this.stateTimer >= 0.02 && this.stateTimer <= 0.37;
    }
    return false;
  }

  isParryActive() {
    return (
      this.state === 'PARRY' &&
      this.stateTimer >= this.parryStartup &&
      this.stateTimer <= this.parryActiveEnd
    );
  }

  canSpendStamina(cost) {
    return this.stamina >= 4 && this.exhaustedTimer <= 0;
  }

  spendStamina(cost, delay = 0.72) {
    this.stamina = Math.max(0, this.stamina - cost);
    this.staminaRegenDelay = Math.max(this.staminaRegenDelay, delay);
    if (this.stamina <= 0.01) {
      this.exhaustedTimer = 1.0;
      this.staminaRegenDelay = Math.max(this.staminaRegenDelay, 1.0);
    }
  }

  getCriticalTarget(boss) {
    if (!boss || boss.state === 'DEAD') return null;

    if (boss.state === 'STAGGERED') {
      // For Colossal Giant Bosses collapsed forward (Brum), check proximity directly to the fallen HEAD weakpoint!
      if (boss.staggerStyle === 'giant_prone' && boss.rig?.critSigil) {
        const headPos = new THREE.Vector3();
        boss.rig.critSigil.getWorldPosition(headPos);
        const distHead = Math.hypot(this.pos.x - headPos.x, this.pos.z - headPos.z);
        if (distHead <= 3.6) return boss;
      }
      const toPlayer = new THREE.Vector3().subVectors(this.pos, boss.pos);
      toPlayer.y = 0;
      const dist = toPlayer.length();
      const maxCritDist = 3.5 + (boss.critRangeBonus ?? 0);
      if (dist <= maxCritDist) {
        const bossFwd = new THREE.Vector3(Math.sin(boss.yaw), 0, Math.cos(boss.yaw));
        if (dist < 0.01 || bossFwd.dot(toPlayer.normalize()) > 0.15) {
          return boss;
        }
      }
    }

    // Twin Boss Partner (Luna) independent stagger & riposte support!
    if (boss.partner && boss.partner.isStaggered) {
      const toPlayer = new THREE.Vector3().subVectors(this.pos, boss.partner.pos);
      toPlayer.y = 0;
      const dist = toPlayer.length();
      if (dist <= 3.5) {
        const pYaw = boss.partner.yaw ?? 0;
        const pFwd = new THREE.Vector3(Math.sin(pYaw), 0, Math.cos(pYaw));
        if (dist < 0.01 || pFwd.dot(toPlayer.normalize()) > -0.1) {
          return boss.partner;
        }
      }
    }

    return null;
  }

  canPerformCritical(boss) {
    return Boolean(this.getCriticalTarget(boss));
  }

  update(dt, input, cameraYaw, boss, callbacks, lockedTarget = null) {
    const aimTarget = lockedTarget || boss;
    if (this.state === 'DEAD') {
      this.stateTimer += dt;
      this._animateDeath();
      this.trail.update(this.rig.swordBase, this.rig.swordTip, false);
      return;
    }

    if (this.bufferTimer > 0) {
      this.bufferTimer -= dt;
      if (this.bufferTimer <= 0) this.bufferedAction = null;
    }
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }
    if (this.exhaustedTimer > 0) {
      this.exhaustedTimer = Math.max(0, this.exhaustedTimer - dt);
    }
    if (this.sprintMomentumTimer > 0) {
      this.sprintMomentumTimer = Math.max(0, this.sprintMomentumTimer - dt);
    }
    if (this.postRollWindow > 0) {
      this.postRollWindow = Math.max(0, this.postRollWindow - dt);
    }

    // Status Effect timers & decay
    if (this.bleedImmunity > 0) this.bleedImmunity = Math.max(0, this.bleedImmunity - dt);
    if (this.bleedDecayDelay > 0) {
      this.bleedDecayDelay -= dt;
    } else if (this.bleedBuildup > 0) {
      this.bleedBuildup = Math.max(0, this.bleedBuildup - 3.2 * dt);
    }

    if (this.frostDebuffTimer > 0) {
      this.frostDebuffTimer = Math.max(0, this.frostDebuffTimer - dt);
      if (Math.random() < 0.22) {
        this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.7, 0.8 + Math.random() * 0.6, (Math.random() - 0.5) * 0.7)), {
          count: 1,
          color: 0x8beeff,
          speed: 1.2,
          life: 0.3,
          gravity: 0.6,
          size: 0.62,
          upBias: 0.2,
        });
      }
    }
    if (this.frostDecayDelay > 0) {
      this.frostDecayDelay -= dt;
    } else if (this.frostBuildup > 0) {
      this.frostBuildup = Math.max(0, this.frostBuildup - 3.0 * dt);
    }

    // Compute world movement vector from input & camera orientation
    const moveVec = new THREE.Vector3();
    const camFwd = new THREE.Vector3(-Math.sin(cameraYaw), 0, -Math.cos(cameraYaw));
    const camRight = new THREE.Vector3(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
    moveVec.addScaledVector(camFwd, input.moveY);
    moveVec.addScaledVector(camRight, input.moveX);
    const hasMove = moveVec.lengthSq() > 0.01;
    if (hasMove) moveVec.normalize();

    // Try executing buffered actions when allowed
    const lightCancelRatio = this.comboStep === 3 ? 0.78 : 0.64;
    const canCancelCombo =
      (this.state === 'LIGHT' && this.stateTimer >= this.stateDuration * lightCancelRatio) ||
      (this.state === 'ROLL_ATTACK' && this.stateTimer >= this.stateDuration * 0.72) ||
      (this.state === 'RUN_ATTACK' && this.stateTimer >= this.stateDuration * 0.74) ||
      (this.state === 'HEAVY' && this.stateTimer >= this.stateDuration * 0.78) ||
      (this.state === 'PARRY_SUCCESS' && this.stateTimer >= 0.18);
    const canRollAttack =
      this.state === 'ROLL' &&
      this.stateTimer >= this.stateDuration * 0.62 &&
      this.bufferedAction === 'LIGHT';

    if (canRollAttack && this.canSpendStamina(16)) {
      this._startRollAttack(aimTarget);
      this.bufferedAction = null;
    } else if (this.bufferedAction && (this.state === 'IDLE' || canCancelCombo)) {
      const act = this.bufferedAction;
      if (act === 'ROLL' && this.canSpendStamina(28)) {
        this._startRoll(hasMove ? moveVec : null, boss);
        this.bufferedAction = null;
      } else if (act === 'PARRY' && this.canSpendStamina(18)) {
        this._startParry(boss);
        this.bufferedAction = null;
      } else if (act === 'HEAL' && this.state === 'IDLE' && (this.flasks > 0 || callbacks.isTraining)) {
        if (this.hp < this.maxHp || callbacks.isTraining) {
          this._startHeal();
        }
        this.bufferedAction = null;
      } else if (act === 'LIGHT') {
        if ((this.state === 'IDLE' || this.state === 'PARRY_SUCCESS') && this.canPerformCritical(boss)) {
          this._startCritical(boss, callbacks);
          this.bufferedAction = null;
        } else if (this.state === 'IDLE' && this.postRollWindow > 0 && this.canSpendStamina(16)) {
          this._startRollAttack(aimTarget);
          this.bufferedAction = null;
        } else if (this.state === 'IDLE' && (this.isSprinting || this.sprintMomentumTimer > 0) && this.canSpendStamina(20)) {
          this._startRunAttack(aimTarget);
          this.bufferedAction = null;
        } else if (this.canSpendStamina(15)) {
          this._startLightAttack(boss);
          this.bufferedAction = null;
        }
      } else if (act === 'HEAVY' && this.canSpendStamina(38)) {
        this._startHeavyCharge();
        this.bufferedAction = null;
      }
    }

    this.stateTimer += dt;
    this.isBlocking = false;
    this.isSprinting = false;
    let emitTrail = false;

    if (this.state === 'IDLE') {
      this.isBlocking = Boolean(input.block) && this.exhaustedTimer <= 0;
      const wantSprint = Boolean(input.sprint) && hasMove && !this.isBlocking && this.canSpendStamina(6);
      this.isSprinting = wantSprint;

      let speed = 5.4;
      if (this.isBlocking) speed = 3.1;
      else if (this.isSprinting) {
        speed = 9.5;
        this.sprintMomentumTimer = 0.18;
        this.spendStamina(17.5 * dt, 0.38);
      }

      if (hasMove) {
        this.pos.addScaledVector(moveVec, speed * dt);
        this.walkCycle += dt * (this.isSprinting ? 14 : this.isBlocking ? 7 : 10);
      } else {
        this.walkCycle = 0;
      }

      // Orientation: face locked target (Nox or Luna!) when locked on (unless sprinting freely), else face move dir
      if (input.lockedOn && aimTarget && !this.isSprinting) {
        const targetYaw = Math.atan2(aimTarget.pos.x - this.pos.x, aimTarget.pos.z - this.pos.z);
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 14));
      } else if (hasMove) {
        const targetYaw = Math.atan2(moveVec.x, moveVec.z);
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 13));
      }
    } else if (this.state === 'ROLL') {
      const t = this.stateTimer / this.stateDuration;
      const speedCurve = t < 0.72 ? 10.6 * (1 - t * 0.35) : 3.2;
      this.pos.addScaledVector(this.rollDir, speedCurve * dt);

      // Subtle ghost trail during i-frames
      if (this.isInvulnerable() && Math.random() < 0.45) {
        const p = this.pos.clone();
        p.y += 0.9;
        this.vfx.spawnBurst(p, { count: 1, color: 0xaad4ff, speed: 1.0, life: 0.2, gravity: 0, size: 0.65, upBias: 0.2 });
      }

      if (this.stateTimer >= this.stateDuration) {
        this._beginPoseBlend(0.14);
        this.postRollWindow = 0.16;
        this.state = 'IDLE';
      }
    } else if (this.state === 'ROLL_ATTACK') {
      // Classic Dark Souls Roll-Poke Thrust (翻滾突刺): swift low forward stab!
      const t = this.stateTimer / this.stateDuration;
      if (t < 0.24 && aimTarget && (input.lockedOn || this.pos.distanceTo(aimTarget.pos) < 5.0 + (boss?.meleeHitRadiusBonus ?? 0))) {
        const targetYaw = Math.atan2(aimTarget.pos.x - this.pos.x, aimTarget.pos.z - this.pos.z);
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 15));
      }
      if (t >= 0.08 && t <= 0.44) {
        const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        this.pos.addScaledVector(fwd, 6.4 * dt);
      }
      const active = t >= 0.16 && t <= 0.50;
      emitTrail = active;
      if (active && !this.attackHasHit) {
        if (this._checkMeleeHit(boss, 3.45, 0.30, 96, 18, false, callbacks)) {
          this.attackHasHit = true;
        }
      }
      if (this.stateTimer >= this.stateDuration) {
        this._beginPoseBlend(0.15);
        this.state = 'IDLE';
        this.comboResetTimer = 0.72;
      }
    } else if (this.state === 'RUN_ATTACK') {
      // Classic Dark Souls Running Lunge Slash (衝刺突進斬): carries forward sprint momentum!
      const t = this.stateTimer / this.stateDuration;
      if (t < 0.22 && aimTarget && (input.lockedOn || this.pos.distanceTo(aimTarget.pos) < 5.4 + (boss?.meleeHitRadiusBonus ?? 0))) {
        const targetYaw = Math.atan2(aimTarget.pos.x - this.pos.x, aimTarget.pos.z - this.pos.z);
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 13));
      }
      if (t >= 0.04 && t <= 0.48) {
        const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        const speedDecel = 1 - Math.max(0, (t - 0.15) / 0.45) * 0.45;
        this.pos.addScaledVector(fwd, 9.6 * speedDecel * dt);
      }
      const active = t >= 0.18 && t <= 0.54;
      emitTrail = active;
      if (active && !this.attackHasHit) {
        if (this._checkMeleeHit(boss, 3.55, 0.30, 108, 21, false, callbacks)) {
          this.attackHasHit = true;
        }
      }
      if (this.stateTimer >= this.stateDuration) {
        this._beginPoseBlend(0.16);
        this.state = 'IDLE';
        this.comboResetTimer = 0.72;
      }
    } else if (this.state === 'LIGHT') {
      const t = this.stateTimer / this.stateDuration;
      // Weighty forward step during active slash
      if (t > 0.20 && t < 0.56) {
        const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        this.pos.addScaledVector(fwd, (this.comboStep === 3 ? 3.8 : 3.0) * dt);
      }
      // Track locked target during startup when locked on or within close melee range
      if (t < 0.26 && aimTarget && (input.lockedOn || this.pos.distanceTo(aimTarget.pos) < 4.5 + (boss?.meleeHitRadiusBonus ?? 0))) {
        const targetYaw = Math.atan2(aimTarget.pos.x - this.pos.x, aimTarget.pos.z - this.pos.z);
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 10));
      }

      const activeStart = 0.28;
      const activeEnd = this.comboStep === 3 ? 0.58 : 0.62;
      const active = t >= activeStart && t <= activeEnd;
      emitTrail = active;
      if (active && !this.attackHasHit) {
        const dmg = this.comboStep === 3 ? 115 : this.comboStep === 2 ? 88 : 80;
        const poise = this.comboStep === 3 ? 20 : this.comboStep === 2 ? 15 : 13;
        if (this._checkMeleeHit(boss, 3.05, 0.35, dmg, poise, false, callbacks)) {
          this.attackHasHit = true;
        }
      }

      if (this.stateTimer >= this.stateDuration) {
        this._beginPoseBlend(0.18);
        this.state = 'IDLE';
        this.comboResetTimer = 0.72;
      }
    } else if (this.state === 'HEAVY_CHARGE') {
      this.chargeTime += dt;
      if (aimTarget && (input.lockedOn || this.pos.distanceTo(aimTarget.pos) < 4.6 + (boss?.meleeHitRadiusBonus ?? 0))) {
        const targetYaw = Math.atan2(aimTarget.pos.x - this.pos.x, aimTarget.pos.z - this.pos.z);
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 10));
      }

      this.chargeRatio = Math.max(0, Math.min(1, (this.chargeTime - this.minChargeTime) / (this.maxChargeTime - this.minChargeTime)));

      // Rising golden charge sparkles while holding past tap threshold
      if (this.chargeTime > this.minChargeTime && Math.random() < 0.35 + this.chargeRatio * 0.4) {
        const tipPos = new THREE.Vector3();
        this.rig.swordTip.getWorldPosition(tipPos);
        this.vfx.spawnBurst(tipPos, {
          count: 1,
          color: this.chargeRatio > 0.75 ? 0xfff0a8 : 0xffbe42,
          speed: 1.6,
          life: 0.24,
          gravity: -2.2,
          size: 0.55 + this.chargeRatio * 0.4,
          upBias: 1.0,
        });
      }

      if (!this.chargeFullTriggered && this.chargeTime >= this.maxChargeTime) {
        this.chargeFullTriggered = true;
        this.sound.playChargeFull();
        const tipPos = new THREE.Vector3();
        this.rig.swordTip.getWorldPosition(tipPos);
        this.vfx.spawnBurst(tipPos, { count: 18, color: 0xffe994, speed: 6.5, life: 0.35, gravity: 2, size: 0.95 });
        this._releaseHeavyAttack();
      } else if (this.chargeTime >= this.minChargeTime && !input.heavyHeld) {
        this._releaseHeavyAttack();
      }
    } else if (this.state === 'HEAVY') {
      const t = this.stateTimer / this.stateDuration;
      const isCharged = this.chargeRatio >= 0.9;
      if (t < 0.22 && aimTarget && (input.lockedOn || this.pos.distanceTo(aimTarget.pos) < 4.6 + (boss?.meleeHitRadiusBonus ?? 0))) {
        const targetYaw = Math.atan2(aimTarget.pos.x - this.pos.x, aimTarget.pos.z - this.pos.z);
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 11));
      }
      if (t >= 0.10 && t <= 0.42) {
        const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
        const lungeSpd = 6.2 + this.chargeRatio * 4.2;
        this.pos.addScaledVector(fwd, lungeSpd * dt);
      }
      const active = t >= 0.14 && t <= 0.48;
      emitTrail = active;
      if (active && !this.attackHasHit) {
        const dmg = Math.round(165 + this.chargeRatio * 150); // 165 (tap) -> 315 (full charge!)
        const poise = Math.round(38 + this.chargeRatio * 42); // 38 (tap) -> 80 (full charge!)
        const range = 3.45 + this.chargeRatio * 0.6;
        const hitTargetPos = this._checkMeleeHit(boss, range, 0.32, dmg, poise, true, callbacks, isCharged);
        if (hitTargetPos) {
          this.attackHasHit = true;
          if (isCharged) {
            this.vfx.spawnRing(hitTargetPos, { color: 0xffe07d, startScale: 0.4, endScale: 4.8, life: 0.42 });
          }
        }
      }
      if (this.stateTimer >= this.stateDuration) {
        this.chargeRatio = 0;
        this._beginPoseBlend(0.18);
        this.state = 'IDLE';
      }
    } else if (this.state === 'PARRY') {
      if (boss && this.stateTimer < this.parryStartup && (input.lockedOn || this.pos.distanceTo(boss.pos) < 4.5)) {
        const targetYaw = Math.atan2(boss.pos.x - this.pos.x, boss.pos.z - this.pos.z);
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 16));
      }
      if (this.stateTimer >= this.stateDuration) {
        this._beginPoseBlend(0.14);
        this.state = 'IDLE';
      }
    } else if (this.state === 'PARRY_SUCCESS') {
      // Heroic shield deflection follow-through; allow early movement cancel after 0.22s
      if (hasMove && this.stateTimer >= 0.22) {
        this._beginPoseBlend(0.14);
        this.state = 'IDLE';
      } else if (this.stateTimer >= this.stateDuration) {
        this._beginPoseBlend(0.14);
        this.state = 'IDLE';
      }
    } else if (this.state === 'HEAL') {
      if (hasMove) {
        this.pos.addScaledVector(moveVec, 2.0 * dt);
        this.walkCycle += dt * 5;
      }
      if (!this.healApplied && this.stateTimer >= 0.52) {
        this.healApplied = true;
        if (!callbacks.isTraining) {
          this.flasks = Math.max(0, this.flasks - 1);
        }
        this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.56));
        this.sound.playHeal();
        const p = this.pos.clone();
        p.y += 1.0;
        this.vfx.spawnBurst(p, { count: 20, color: 0xffc84a, speed: 4.5, life: 0.65, gravity: -3.5, size: 1.0, upBias: 3.2 });
        this.vfx.spawnRing(this.pos, { color: 0xffcf56, startScale: 0.4, endScale: 2.8, life: 0.48 });
      }
      if (this.stateTimer >= this.stateDuration) {
        this.rig.flaskMesh.visible = false;
        this._beginPoseBlend(0.14);
        this.state = 'IDLE';
      }
    } else if (this.state === 'CRITICAL') {
      emitTrail = (this.stateTimer >= 0.22 && this.stateTimer <= 0.44) || (this.stateTimer >= 0.92 && this.stateTimer <= 1.24);
      const getCritImpactPos = () => {
        if (this.criticalPartner && boss?.partner?.pos) {
          return boss.partner.pos.clone().add(new THREE.Vector3(0, 1.35, 0));
        }
        if (boss?.staggerStyle === 'giant_prone' && boss.rig?.critSigil) {
          const wp = new THREE.Vector3();
          boss.rig.critSigil.getWorldPosition(wp);
          return wp;
        }
        return boss.pos.clone().add(new THREE.Vector3(0, 1.50, 0));
      };
      if (!this.critStage1Done && this.stateTimer >= 0.34) {
        this.critStage1Done = true;
        this.sound.playCriticalThrust();
        const hitPos = getCritImpactPos();
        this.vfx.spawnBurst(hitPos, { count: 28, color: 0xffd266, speed: 9.0, life: 0.48, size: 1.15 });
        this.vfx.spawnBurst(hitPos, { count: 14, color: 0xff4b22, speed: 7.5, life: 0.42, size: 0.95 });
        callbacks.onCriticalStage1(160, this.criticalPartner);
      }
      if (!this.critStage2Done && this.stateTimer >= 1.04) {
        this.critStage2Done = true;
        this.sound.playCriticalFinish();
        const hitPos = getCritImpactPos();
        this.vfx.spawnBurst(hitPos, { count: 48, color: 0xffe488, speed: 12.5, life: 0.72, size: 1.35 });
        this.vfx.spawnBurst(hitPos, { count: 26, color: 0xff5a22, speed: 10.0, life: 0.58, size: 1.15 });
        this.vfx.spawnRing(new THREE.Vector3(hitPos.x, 0.1, hitPos.z), { color: 0xffd566, startScale: 0.6, endScale: 6.8, life: 0.52 });
        callbacks.onCriticalStage2(340, this.criticalPartner);
      }
      if (this.stateTimer >= this.stateDuration) {
        this._beginPoseBlend(0.18);
        this.state = 'IDLE';
        this.criticalPartner = false;
        callbacks.onCriticalEnd();
      }
    } else if (this.state === 'HITSTUN') {
      if (this.stateTimer >= this.stateDuration) {
        this._beginPoseBlend(0.12);
        this.state = 'IDLE';
      }
    } else if (this.state === 'GUARD_BREAK') {
      // Stumble backward during the initial shield blow-open impact
      if (this.stateTimer < 0.28) {
        const push = 4.2 * (1 - this.stateTimer / 0.28);
        this.pos.addScaledVector(this.guardBreakDir, push * dt);
      }
      if (this.stateTimer >= this.stateDuration) {
        this._beginPoseBlend(0.16);
        this.state = 'IDLE';
      }
    } else if (this.state === 'GRABBED') {
      if (this.grabStyle === 'parry_riposte' && boss) {
        // Boss Parry -> 2-Stage Greataxe Knockdown & Vertical Waist-Cleave Execution (Eldr):
        // 0.00->0.68s: Staggers slightly back facing Eldr (~1.85m in front)
        // 0.68->0.94s: Swept sideways by Stage 1 horizontal slash, crashing horizontally across Eldr's front (perpendicular yaw!)
        // 0.94->1.92s: Lies sideways flat across the ice (waist dead-center at ~2.15m in front of Eldr) taking vertical waist-cleave at t=1.48s!
        // 1.92->3.32s: Deliberate weighted 3-stage armored get-up (1.40s: tuck knees & plant hands -> heave upright -> settle into stance)
        const refYaw = this.riposteBaseYaw ?? boss.yaw;
        const bossFwd = new THREE.Vector3(Math.sin(refYaw), 0, Math.cos(refYaw));
        if (this.stateTimer < 0.68) {
          this.riposteBaseYaw = boss.yaw;
          const liveFwd = new THREE.Vector3(Math.sin(boss.yaw), 0, Math.cos(boss.yaw));
          const targetSpot = boss.pos.clone().addScaledVector(liveFwd, 1.85);
          const snap = Math.min(1, this.stateTimer / 0.24);
          if (this.hookStartPos && snap < 1) {
            this.pos.lerpVectors(this.hookStartPos, targetSpot, snap * snap * (3 - 2 * snap));
          } else {
            this.pos.copy(targetSpot);
          }
          this.riposteStandSpot = targetSpot.clone();
          this.riposteLaySpot = boss.pos.clone().addScaledVector(liveFwd, 2.15);
          this.pos.y = 0;
          this.yaw = Math.atan2(boss.pos.x - this.pos.x, boss.pos.z - this.pos.z);
        } else if (this.stateTimer < 1.92) {
          const slide = Math.min(1, (this.stateTimer - 0.68) / 0.26);
          const ease = slide * slide * (3 - 2 * slide);
          const standSpot = this.riposteStandSpot || boss.pos.clone().addScaledVector(bossFwd, 1.85);
          const laySpot = this.riposteLaySpot || boss.pos.clone().addScaledVector(bossFwd, 2.15);
          this.pos.lerpVectors(standSpot, laySpot, ease);
          this.pos.y = 0;
          // Rotate 90 degrees so the felled knight lies SIDEWAYS (perpendicular) across Eldr's vertical guillotine chop!
          const faceYaw = refYaw + Math.PI;
          const sidewaysYaw = refYaw + Math.PI * 0.5;
          this.yaw = faceYaw + (sidewaysYaw - faceYaw) * ease;
        } else {
          // Smooth weighted roll-and-turn back toward Eldr while stepping slightly back as knight heaves up!
          const rise = Math.min(1, (this.stateTimer - 1.92) / 1.08);
          const ease = rise * rise * (3 - 2 * rise);
          const laySpot = this.riposteLaySpot || this.pos.clone();
          const recoverSpot = laySpot.clone().addScaledVector(bossFwd, 0.35);
          this.pos.lerpVectors(laySpot, recoverSpot, ease);
          const sidewaysYaw = refYaw + Math.PI * 0.5;
          const faceYaw = refYaw + Math.PI;
          this.yaw = sidewaysYaw + (faceYaw - sidewaysYaw) * ease;
          this.pos.y = 0;
        }
        const rDist = Math.hypot(this.pos.x, this.pos.z);
        if (rDist > ARENA_RADIUS - 0.8) {
          this.pos.x *= (ARENA_RADIUS - 0.8) / rDist;
          this.pos.z *= (ARENA_RADIUS - 0.8) / rDist;
        }
        if (this.stateTimer >= this.stateDuration) {
          this.pos.y = 0;
          this._beginPoseBlend(0.18);
          this.state = 'IDLE';
        }
      } else if (this.grabStyle === 'behead' && boss) {
        // Reaper Scythe Hook-Yank & Decapitation (Malkai):
        // 0.00->0.68s: Physically LOCKED to the curved scythe crescent hook (grabAnchor) as Malkai yanks the scythe straight back!
        // 0.68->1.60s: Drops onto one knee directly in front of Malkai awaiting the guillotine cleave
        // 1.60->2.22s: Blasted flat backward across the crypt stones by the horizontal scythe slash!
        const bossFwd = new THREE.Vector3(Math.sin(boss.yaw), 0, Math.cos(boss.yaw));
        if (this.stateTimer < 0.68) {
          boss.rig.root.updateMatrixWorld(true);
          const hookPos = new THREE.Vector3();
          boss.rig.grabAnchor.getWorldPosition(hookPos);
          // Blend smoothly from exact catch spot onto the live moving scythe crescent hook over the first 0.14s!
          const snap = Math.min(1, this.stateTimer / 0.14);
          if (this.hookStartPos && snap < 1) {
            this.pos.x = this.hookStartPos.x + (hookPos.x - this.hookStartPos.x) * snap;
            this.pos.z = this.hookStartPos.z + (hookPos.z - this.hookStartPos.z) * snap;
          } else {
            this.pos.x = hookPos.x;
            this.pos.z = hookPos.z;
          }
          this.pos.y = 0;
          this.yaw = Math.atan2(boss.pos.x - this.pos.x, boss.pos.z - this.pos.z);
          this.hookKneelPos = this.pos.clone();
        } else if (this.stateTimer < 1.60) {
          // Settle smoothly onto kneeling execution spot (~1.85m straight in front of Malkai)
          const targetKneel = boss.pos.clone().addScaledVector(bossFwd, 1.85);
          if (this.hookKneelPos) {
            const k = Math.min(1, (this.stateTimer - 0.68) / 0.18);
            this.pos.lerpVectors(this.hookKneelPos, targetKneel, k);
          } else {
            this.pos.copy(targetKneel);
          }
          this.pos.y = 0;
          this.yaw = Math.atan2(boss.pos.x - this.pos.x, boss.pos.z - this.pos.z);
        } else if (this.stateTimer < 2.22) {
          const f = (this.stateTimer - 1.60) / 0.62;
          this.pos.addScaledVector(bossFwd, 13.0 * (1 - f * 0.68) * dt);
          this.pos.y = Math.max(0, 0.32 * Math.sin(f * Math.PI));
        } else {
          this.pos.y = 0;
        }
      } else if (this.grabStyle === 'maul' && boss) {
        // Savage Feral 3-Bite Maul Grab (Malgrath): pinned low directly in front of jaws (0->1.98s), then flung back!
        const bossFwd = new THREE.Vector3(Math.sin(boss.yaw), 0, Math.cos(boss.yaw));
        const maulDist = 1.75 * ((boss.rigScale ?? 1.08) / (boss.baseRigScale ?? 1.08));
        if (this.stateTimer < 1.98) {
          this.pos.copy(boss.pos).addScaledVector(bossFwd, maulDist);
          this.pos.y = 0;
          this.yaw = Math.atan2(boss.pos.x - this.pos.x, boss.pos.z - this.pos.z);
        } else if (this.stateTimer < 2.24) {
          this.pos.y = 0;
          const skid = 1 - (this.stateTimer - 1.98) / 0.26;
          this.pos.addScaledVector(bossFwd, 17.7 * skid * dt);
        } else {
          this.pos.y = 0;
        }
      } else if (boss && this.stateTimer < 1.54) {
        boss.rig.root.updateMatrixWorld(true);
        const handPos = new THREE.Vector3();
        boss.rig.grabAnchor.getWorldPosition(handPos);
        this.pos.set(handPos.x, Math.max(0, handPos.y - 1.05), handPos.z);
        this.yaw = Math.atan2(boss.pos.x - this.pos.x, boss.pos.z - this.pos.z);
      } else if (this.stateTimer < 2.04) {
        if (!this.throwReleased && boss) {
          this.throwReleased = true;
          this.throwStartY = Math.max(1.2, this.pos.y);
          this.throwDir.set(Math.sin(boss.yaw), 0, Math.cos(boss.yaw)).normalize();
        }
        const f = Math.min(1, (this.stateTimer - 1.54) / 0.50);
        // Weighty forward hurl (~8.8m flight!) with parabolic apex arc
        this.pos.addScaledVector(this.throwDir, 17.5 * dt);
        this.pos.y = this.throwStartY * (1 - f * f) + Math.sin(f * Math.PI) * 1.25;
        if (Math.random() < 0.65) {
          const p = this.pos.clone();
          p.y += 0.8;
          this.vfx.spawnBurst(p, { count: 1, color: 0xff6b38, speed: 2.0, life: 0.28, gravity: 3, size: 0.75, upBias: 0.4 });
        }
      } else {
        // Crash landing & skidding slide across stone floor!
        this.pos.y = 0;
        if (this.stateTimer < 2.28) {
          const skid = 1 - (this.stateTimer - 2.04) / 0.24;
          this.pos.addScaledVector(this.throwDir, 6.8 * skid * dt);
          if (Math.random() < 0.5) {
            this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.15, 0)), {
              count: 1,
              color: 0xc9b99b,
              speed: 3.0,
              life: 0.25,
              gravity: 8,
              size: 0.65,
              upBias: 1.4,
            });
          }
        }
      }
      if (this.stateTimer >= this.stateDuration) {
        this.pos.y = 0;
        this._beginPoseBlend(0.18);
        this.state = 'IDLE';
      }
    }

    // Stamina Regeneration (Balanced Souls pacing; Frostbite slows regen by 40%!)
    if (this.staminaRegenDelay > 0) {
      this.staminaRegenDelay -= dt;
    } else if (this.state === 'IDLE' || this.state === 'HEAL') {
      const frostMult = this.frostDebuffTimer > 0 ? 0.60 : 1.0;
      const rate = (this.isBlocking ? 7.5 : 29) * frostMult;
      this.stamina = Math.min(this.maxStamina, this.stamina + rate * dt);
    }

    // Defensive ground lock whenever not actively hoisted/hurled in a Boss Grab
    if (this.state !== 'GRABBED' && this.pos.y !== 0) {
      this.pos.y = 0;
    }

    // Soft collision separation with Boss (respecting Giant collisionRadius!) + Twin Partner + Arena clamp
    if (boss && this.state !== 'CRITICAL' && this.state !== 'GRABBED' && boss.state !== 'DEAD') {
      const sep = new THREE.Vector3().subVectors(this.pos, boss.pos);
      sep.y = 0;
      const d = sep.length();
      const minSep = boss.collisionRadius ?? 1.48;
      if (d > 0.001 && d < minSep && boss.pos.y < 1.5) {
        sep.normalize();
        this.pos.addScaledVector(sep, (minSep - d) * 0.7);
      }
      if (boss.partner && boss.partner.pos) {
        const pSep = new THREE.Vector3().subVectors(this.pos, boss.partner.pos);
        pSep.y = 0;
        const pd = pSep.length();
        if (pd > 0.001 && pd < 1.25) {
          pSep.normalize();
          this.pos.addScaledVector(pSep, (1.25 - pd) * 0.65);
        }
      }
    }
    const rLen = Math.hypot(this.pos.x, this.pos.z);
    if (rLen > ARENA_RADIUS - 0.8) {
      const scale = (ARENA_RADIUS - 0.8) / rLen;
      this.pos.x *= scale;
      this.pos.z *= scale;
    }

    this.rig.root.rotation.y = this.yaw;
    this._animatePose(dt);
    this.trail.update(this.rig.swordBase, this.rig.swordTip, emitTrail);
  }

  _clearChargeState() {
    this.chargeTime = 0;
    this.chargeRatio = 0;
    this.chargeFullTriggered = false;
  }

  _startRoll(moveVec, boss) {
    this._clearChargeState();
    this.spendStamina(28);
    this.state = 'ROLL';
    this.stateTimer = 0;
    this.stateDuration = 0.54;
    this.comboStep = 0;
    this.rig.flaskMesh.visible = false;

    if (moveVec) {
      this.rollDir.copy(moveVec);
    } else {
      // Roll forward in facing direction if no directional input
      this.rollDir.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    }
    this.yaw = Math.atan2(this.rollDir.x, this.rollDir.z);
    this.sound.playRoll();
  }

  _startLightAttack(boss) {
    this._clearChargeState();
    this.spendStamina(15);
    const chainedFromCombo = this.state === 'LIGHT' || this.state === 'ROLL_ATTACK' || this.state === 'RUN_ATTACK';
    this.comboStep = (this.comboStep % 3) + 1;
    this._beginPoseBlend(chainedFromCombo ? 0.13 : 0.12);
    this.state = 'LIGHT';
    this.stateTimer = 0;
    // Deliberate, weighty medieval longsword cadence
    this.stateDuration = this.comboStep === 3 ? 0.78 : this.comboStep === 2 ? 0.62 : 0.64;
    this.attackHasHit = false;
    this.rig.flaskMesh.visible = false;
    this.trail.setColor(0xdbe9ff, 0.42);
    this.sound.playSwing(this.comboStep === 3, false, this.comboStep);
  }

  _startRollAttack(aimTarget) {
    this._clearChargeState();
    this.spendStamina(16, 0.64);
    this._beginPoseBlend(0.08);
    this.comboStep = 1; // Chaining R1 after Roll Attack flows cleanly into Combo Hit 2!
    this.postRollWindow = 0;
    this.state = 'ROLL_ATTACK';
    this.stateTimer = 0;
    this.stateDuration = 0.48;
    this.attackHasHit = false;
    this.rig.flaskMesh.visible = false;
    if (aimTarget && this.pos.distanceTo(aimTarget.pos) < 5.5) {
      this.yaw = Math.atan2(aimTarget.pos.x - this.pos.x, aimTarget.pos.z - this.pos.z);
    }
    this.trail.setColor(0xfff0c2, 0.54);
    this.sound.playSwing(false, false);
  }

  _startRunAttack(aimTarget) {
    this._clearChargeState();
    this.spendStamina(20, 0.68);
    this._beginPoseBlend(0.08);
    this.comboStep = 1; // Chaining R1 after Running Attack flows into Combo Hit 2!
    this.sprintMomentumTimer = 0;
    this.state = 'RUN_ATTACK';
    this.stateTimer = 0;
    this.stateDuration = 0.56;
    this.attackHasHit = false;
    this.rig.flaskMesh.visible = false;
    if (aimTarget && this.pos.distanceTo(aimTarget.pos) < 6.0) {
      this.yaw = Math.atan2(aimTarget.pos.x - this.pos.x, aimTarget.pos.z - this.pos.z);
    }
    this.trail.setColor(0xffe6a6, 0.58);
    this.sound.playSwing(true, false);
  }

  _startHeavyCharge() {
    this.spendStamina(14, 0.72);
    this._beginPoseBlend(0.14);
    this.comboStep = 0;
    this.state = 'HEAVY_CHARGE';
    this.stateTimer = 0;
    this.stateDuration = this.maxChargeTime;
    this.chargeTime = 0;
    this.chargeRatio = 0;
    this.chargeFullTriggered = false;
    this.rig.flaskMesh.visible = false;
    this.sound.playChargeStart();
  }

  _releaseHeavyAttack() {
    const extraStamina = Math.round(24 + this.chargeRatio * 10); // total 38 (tap) -> 48 (full charge)
    this.spendStamina(extraStamina, 0.78);
    const isCharged = this.chargeRatio >= 0.9;
    this._beginPoseBlend(0.06);
    this.state = 'HEAVY';
    this.stateTimer = 0;
    this.stateDuration = isCharged ? 0.78 : 0.68;
    this.attackHasHit = false;
    this.trail.setColor(isCharged ? 0xffe888 : 0xffd278, isCharged ? 0.78 : 0.56);
    this.sound.playSwing(true, isCharged);
  }

  _startParry(boss) {
    this._clearChargeState();
    this.spendStamina(18);
    this._beginPoseBlend(0.06);
    this.state = 'PARRY';
    this.stateTimer = 0;
    this.stateDuration = this.parryDuration;
    this.comboStep = 0;
    this.rig.flaskMesh.visible = false;
    this.sound.playParryAttempt();
  }

  _startHeal() {
    this._clearChargeState();
    this._beginPoseBlend(0.14);
    this.state = 'HEAL';
    this.stateTimer = 0;
    this.stateDuration = 0.96;
    this.healApplied = false;
    this.rig.flaskMesh.visible = true;
  }

  _startCritical(boss, callbacks) {
    this._clearChargeState();
    const critTarget = this.getCriticalTarget(boss) || boss;
    const isPartner = Boolean(critTarget?.isPartner);
    this.criticalPartner = isPartner;
    this.state = 'CRITICAL';
    this.stateTimer = 0;
    this.stateDuration = 1.55;
    this.critStage1Done = false;
    this.critStage2Done = false;
    this.rig.flaskMesh.visible = false;
    this.trail.setColor(0xffe07d, 0.72);

    // Position player cleanly in front of the kneeling boss/partner (with standoff bonus for Giant Bosses!).
    // If near the arena perimeter facing outward, pull both target & Player radially inward so neither clips into each other!
    const targetPos = critTarget.pos;
    const targetYaw = critTarget.yaw ?? boss.yaw ?? 0;
    const bossFwd = new THREE.Vector3(Math.sin(targetYaw), 0, Math.cos(targetYaw));
    const standOff = isPartner ? 2.05 : 2.22 + (boss.critStandOffBonus ?? 0);
    const desiredPos = targetPos.clone().addScaledVector(bossFwd, standOff);
    const maxPlayerR = ARENA_RADIUS - 0.95;
    const distR = Math.hypot(desiredPos.x, desiredPos.z);
    if (distR > maxPlayerR) {
      const scale = maxPlayerR / distR;
      const shiftX = desiredPos.x * (scale - 1);
      const shiftZ = desiredPos.z * (scale - 1);
      desiredPos.x += shiftX;
      desiredPos.z += shiftZ;
      targetPos.x += shiftX;
      targetPos.z += shiftZ;
      const maxBossR = ARENA_RADIUS - Math.max(1.1, (isPartner ? 1.2 : (boss.collisionRadius ?? 1.48)) * 0.72);
      const bR = Math.hypot(targetPos.x, targetPos.z);
      if (bR > maxBossR) {
        targetPos.x *= maxBossR / bR;
        targetPos.z *= maxBossR / bR;
      }
    }
    this.pos.copy(desiredPos);
    this.pos.y = 0;
    this.yaw = Math.atan2(targetPos.x - this.pos.x, targetPos.z - this.pos.z);

    callbacks.onCriticalStart(isPartner);
  }

  _checkMeleeHit(boss, range, minDot, damage, poiseDamage, isHeavy, callbacks, isCharged = false) {
    if (!boss || boss.state === 'DEAD') return false;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));

    const testTargetPos = (tPos, hitPartner = false) => {
      if (Math.abs(tPos.y - this.pos.y) > 2.2) return false;
      const toTarget = new THREE.Vector3().subVectors(tPos, this.pos);
      toTarget.y = 0;
      const dist = toTarget.length();
      const effectiveRange = range + (hitPartner ? 0.2 : (boss.meleeHitRadiusBonus ?? 0));
      if (dist > effectiveRange) return false;
      toTarget.normalize();
      if (fwd.dot(toTarget) < minDot) return false;

      const hitPos = tPos.clone().add(new THREE.Vector3(0, 1.5, 0));
      this.vfx.spawnBurst(hitPos, {
        count: isCharged ? 32 : isHeavy ? 18 : 11,
        color: isCharged ? 0xffe985 : isHeavy ? 0xffcb5c : 0xffe4b8,
        speed: isCharged ? 10.5 : isHeavy ? 7.5 : 5.5,
        life: isCharged ? 0.52 : 0.34,
        size: isCharged ? 1.3 : isHeavy ? 1.05 : 0.85,
      });
      this.sound.playHit(isHeavy, isCharged);
      callbacks.onHitBoss(damage, poiseDamage, isHeavy, isCharged, hitPartner);
      return true;
    };

    // Cleaving BOTH Nox & Luna in the same swing hits both and deals double shared damage (classic Souls reward!)
    let hitPos = null;
    if (testTargetPos(boss.pos, false)) {
      hitPos = boss.pos;
    }
    if (
      boss.partner &&
      boss.partner.pos &&
      boss.state !== 'DEAD' &&
      !(boss.state === 'PHASE_TRANSITION' && boss.transitionType === 'revive') &&
      testTargetPos(boss.partner.pos, true)
    ) {
      hitPos = hitPos || boss.partner.pos;
    }
    return hitPos;
  }

  receiveBossGrab(boss, callbacks, grabStyle = 'hurl') {
    if (this.state === 'DEAD' || this.state === 'CRITICAL' || this.state === 'GRABBED') {
      return false;
    }
    if (this.isInvulnerable()) {
      if (this.state === 'ROLL' && callbacks.onPerfectDodge) {
        const p = this.pos.clone().add(new THREE.Vector3(0, 0.9, 0));
        this.vfx.spawnBurst(p, { count: 14, color: 0xbde4ff, speed: 4.8, life: 0.32, gravity: 2, size: 0.85, upBias: 1.4 });
        callbacks.onPerfectDodge();
      }
      return false;
    }

    // Grab pierces BOTH Block and Parry!
    this._clearChargeState();
    this.state = 'GRABBED';
    this.grabStyle = grabStyle;
    this.hookStartPos = this.pos.clone();
    this.hookKneelPos = null;
    this.stateTimer = 0;
    this.stateDuration = 3.58;
    this.throwReleased = false;
    this.bufferedAction = null;
    this.comboStep = 0;
    this.isBlocking = false;
    this.rig.flaskMesh.visible = false;
    return true;
  }

  applyGrabDamage(amount, preventLethal, callbacks, statusOpts = null) {
    if (this.state === 'DEAD') return;
    const scaledAmount = Math.round(amount * this.incomingDamageMult);
    const fromProne =
      this.state === 'GRABBED' &&
      (this.grabStyle === 'maul' ||
        (this.grabStyle === 'behead' && this.stateTimer >= 1.60) ||
        (this.grabStyle === 'parry_riposte' && this.stateTimer >= 1.40) ||
        this.stateTimer >= 2.00);
    const minHp = preventLethal ? 1 : 0;
    this.hp = Math.max(minHp, this.hp - scaledAmount);
    if (this.hp <= 0) {
      this.pos.y = 0;
      this._die(callbacks, { fromProne });
      return;
    }
    if (statusOpts?.bleed) {
      this.addStatusBuildup('bleed', statusOpts.bleed, callbacks, preventLethal, fromProne);
    }
    if (statusOpts?.frost && this.state !== 'DEAD') {
      this.addStatusBuildup('frost', statusOpts.frost, callbacks, preventLethal, fromProne);
    }
    if (this.state === 'DEAD') return;
    callbacks.onPlayerDamaged(scaledAmount);
  }

  /**
   * Accumulate Bleed (Malgrath) or Frostbite (Eldr) status buildup.
   */
  addStatusBuildup(type, amount, callbacks, preventLethal = false, fromProne = false) {
    if (!amount || amount <= 0 || this.state === 'DEAD') return false;
    if (type === 'bleed') {
      if (this.bleedImmunity > 0) return false;
      this.bleedBuildup = Math.min(100, this.bleedBuildup + amount);
      this.bleedDecayDelay = 4.2;
      if (this.bleedBuildup >= 100) {
        this.bleedBuildup = 0;
        this.bleedImmunity = 3.5;
        const burstDmg = 220;
        const minHp = preventLethal ? 1 : 0;
        this.hp = Math.max(minHp, this.hp - burstDmg);
        const pos = this.pos.clone().add(new THREE.Vector3(0, 1.15, 0));
        this.vfx.spawnBurst(pos, { count: 44, color: 0xd9142c, speed: 10.5, life: 0.62, size: 1.25 });
        this.vfx.spawnRing(this.pos, { color: 0xff1e38, startScale: 0.4, endScale: 4.6, life: 0.48, y: 0.14 });
        this.sound.playStatusProc('bleed');
        callbacks?.onStatusProc?.('bleed', burstDmg);
        if (this.hp <= 0) {
          if (fromProne) this.pos.y = 0;
          this._die(callbacks, { fromProne });
        }
        return true;
      }
    } else if (type === 'frost') {
      if (this.frostDebuffTimer > 0) return false;
      this.frostBuildup = Math.min(100, this.frostBuildup + amount);
      this.frostDecayDelay = 4.2;
      if (this.frostBuildup >= 100) {
        this.frostBuildup = 0;
        this.frostDebuffTimer = this.frostDebuffDuration;
        const burstDmg = 160;
        const minHp = preventLethal ? 1 : 0;
        this.hp = Math.max(minHp, this.hp - burstDmg);
        const pos = this.pos.clone().add(new THREE.Vector3(0, 1.15, 0));
        this.vfx.spawnBurst(pos, { count: 40, color: 0x6ce8ff, speed: 9.8, life: 0.60, size: 1.2 });
        this.vfx.spawnRing(this.pos, { color: 0x7beeff, startScale: 0.4, endScale: 4.8, life: 0.48, y: 0.14 });
        this.sound.playStatusProc('frost');
        callbacks?.onStatusProc?.('frost', burstDmg);
        if (this.hp <= 0) {
          if (fromProne) this.pos.y = 0;
          this._die(callbacks, { fromProne });
        }
        return true;
      }
    }
    return false;
  }

  /**
   * Lingering molten/ember floor hazard tick (non-staggering burn damage, respects i-frames).
   */
  applyHazardDamage(amount, callbacks) {
    if (this.state === 'DEAD' || this.state === 'GRABBED' || this.isInvulnerable()) return false;
    const scaledAmount = Math.round(amount * this.incomingDamageMult);
    this.hp = Math.max(0, this.hp - scaledAmount);
    const p = this.pos.clone().add(new THREE.Vector3(0, 0.55, 0));
    this.vfx.spawnBurst(p, { count: 14, color: 0xff6a1c, speed: 4.8, life: 0.36, size: 0.9, upBias: 2.8 });
    this.sound.playPlayerHurt();
    if (this.hp <= 0) {
      this._die(callbacks);
      return true;
    }
    if (callbacks?.onHazardTick) {
      callbacks.onHazardTick(scaledAmount);
    } else {
      callbacks?.onPlayerDamaged?.(scaledAmount);
    }
    return true;
  }

  receiveBossAttack(
    { damage, staminaDrain, parryable, fire = false, knockback = 2.0, threatPos = null, threatDir = null, bleed = 0, frost = 0 },
    boss,
    callbacks
  ) {
    if (this.state === 'DEAD' || this.state === 'GRABBED') {
      return this.state;
    }
    if (this.isInvulnerable()) {
      if (this.state === 'ROLL' && callbacks.onPerfectDodge) {
        const p = this.pos.clone().add(new THREE.Vector3(0, 0.9, 0));
        this.vfx.spawnBurst(p, { count: 10, color: 0xbde4ff, speed: 4.2, life: 0.28, gravity: 2, size: 0.75, upBias: 1.2 });
        callbacks.onPerfectDodge();
      }
      return 'EVADED';
    }

    // 1. Check Perfect Parry!
    if (parryable && this.isParryActive()) {
      this.sound.playParrySuccess();
      const sparkPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 0.85, 1.38, Math.cos(this.yaw) * 0.85));
      this.vfx.spawnBurst(sparkPos, { count: 42, color: 0xffe27a, speed: 12, life: 0.62, size: 1.25 });
      this.vfx.spawnRing(this.pos, { color: 0xffe07d, startScale: 0.4, endScale: 5.8, life: 0.44, y: 1.15 });
      // Enter crisp deflection follow-through pose (cancellable into Riposte/move quickly)
      this._beginPoseBlend(0.06);
      this.state = 'PARRY_SUCCESS';
      this.stateTimer = 0;
      this.stateDuration = 0.34;
      this.stamina = Math.min(this.maxStamina, this.stamina + 20); // Adrenaline stamina refund on perfect parry
      callbacks.onParrySuccess();
      return 'PARRIED';
    }

    let toBoss;
    if (threatDir) {
      toBoss = new THREE.Vector3(threatDir.x, 0, threatDir.z);
    } else if (threatPos) {
      toBoss = new THREE.Vector3(threatPos.x - this.pos.x, 0, threatPos.z - this.pos.z);
    } else {
      toBoss = new THREE.Vector3().subVectors(boss.pos, this.pos);
    }
    toBoss.y = 0;
    if (toBoss.lengthSq() < 1e-5) {
      toBoss.subVectors(boss.pos, this.pos);
      toBoss.y = 0;
    }
    if (toBoss.lengthSq() < 1e-5) {
      toBoss.set(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    } else {
      toBoss.normalize();
    }
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const facingThreat = fwd.dot(toBoss) > -0.15;

    // 1b. Check Partial Parry! (Souls-style: raised-shield startup guard, hitting an unparryable attack
    // during active parry frames, or grazing the late edge -> partial damage reduction, heavier stamina drain than Block!)
    const isUnparryableActiveHit = !parryable && this.isParryActive();
    const isEarlyParryStartup =
      this.state === 'PARRY' &&
      this.stateTimer < this.parryStartup;
    const isLateParryGraze =
      parryable &&
      this.state === 'PARRY' &&
      this.stateTimer > this.parryActiveEnd &&
      this.stateTimer <= this.parryActiveEnd + 0.06;

    const scaledDamage = Math.round(damage * this.incomingDamageMult);
    if (facingThreat && (isUnparryableActiveHit || isEarlyParryStartup || isLateParryGraze)) {
      const partialDmgRatio = fire ? 0.5 : 0.45;
      const partialDamage = Math.round(scaledDamage * partialDmgRatio);
      const heavyStaminaDrain = Math.round(staminaDrain * 1.55);

      this.hp = Math.max(0, this.hp - partialDamage);
      this.stamina = Math.max(0, this.stamina - heavyStaminaDrain);
      this.staminaRegenDelay = 0.95;
      this.pos.addScaledVector(toBoss, -knockback * 0.62);

      const sparkPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 0.72, 1.25, Math.cos(this.yaw) * 0.72));
      this.vfx.spawnBurst(sparkPos, { count: 22, color: 0xff9e44, speed: 8.5, life: 0.38, size: 1.0 });

      if (bleed > 0) this.addStatusBuildup('bleed', Math.round(bleed * 0.55), callbacks);
      if (frost > 0) this.addStatusBuildup('frost', Math.round(frost * 0.55), callbacks);
      if (this.state === 'DEAD') return 'KILLED';

      if (this.hp <= 0) {
        this._die(callbacks);
        return 'KILLED';
      }

      if (this.stamina <= 0.01) {
        this._triggerGuardBreak(toBoss, callbacks);
        return 'GUARD_BREAK';
      }

      this._clearChargeState();
      this._beginPoseBlend(0.06);
      this.state = 'HITSTUN';
      this.stateTimer = 0;
      this.stateDuration = 0.32;
      this.sound.playBlock();
      this.sound.playPlayerHurt();
      if (callbacks.onPartialParry) {
        callbacks.onPartialParry(partialDamage);
      } else {
        callbacks.onPlayerDamaged(partialDamage);
      }
      return 'PARTIAL_PARRY';
    }

    // 2. Check Block!
    if (this.isBlocking && facingThreat) {
      const chipRatio = fire ? 0.25 : 0.08;
      const chipDamage = Math.round(scaledDamage * chipRatio);
      this.hp = Math.max(0, this.hp - chipDamage);
      this.stamina = Math.max(0, this.stamina - staminaDrain);
      this.staminaRegenDelay = 0.82;

      // Pushback from block
      this.pos.addScaledVector(toBoss, -knockback * 0.42);
      const sparkPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 0.65, 1.25, Math.cos(this.yaw) * 0.65));
      this.vfx.spawnBurst(sparkPos, { count: 16, color: 0xffd278, speed: 7, life: 0.3, size: 0.85 });

      if (bleed > 0) this.addStatusBuildup('bleed', Math.round(bleed * 0.35), callbacks);
      if (frost > 0) this.addStatusBuildup('frost', Math.round(frost * 0.35), callbacks);
      if (this.state === 'DEAD') return 'KILLED';

      if (this.hp <= 0) {
        this._die(callbacks);
        return 'KILLED';
      }

      if (this.stamina <= 0.01) {
        this._triggerGuardBreak(toBoss, callbacks);
        return 'GUARD_BREAK';
      }

      this.sound.playBlock();
      callbacks.onBlock(chipDamage);
      return 'BLOCKED';
    }

    // 3. Direct Hit
    this.hp = Math.max(0, this.hp - scaledDamage);
    this.rig.flaskMesh.visible = false;
    this.pos.addScaledVector(toBoss, -knockback * 0.65);

    const hitPos = this.pos.clone().add(new THREE.Vector3(0, 1.15, 0));
    const hitColor = fire ? 0xff6222 : scaledDamage === 0 ? 0xffcf78 : 0xd9262c;
    this.vfx.spawnBurst(hitPos, { count: scaledDamage === 0 ? 14 : 20, color: hitColor, speed: 6.5, life: 0.4, size: 1.0 });
    this.sound.playPlayerHurt();

    if (this.hp <= 0) {
      this._die(callbacks);
      return 'KILLED';
    }

    if (bleed > 0) this.addStatusBuildup('bleed', bleed, callbacks);
    if (frost > 0) this.addStatusBuildup('frost', frost, callbacks);
    if (this.state === 'DEAD') return 'KILLED';

    this._clearChargeState();
    this._beginPoseBlend(0.06);
    this.state = 'HITSTUN';
    this.stateTimer = 0;
    this.stateDuration = 0.42;
    this.comboStep = 0;
    callbacks.onPlayerDamaged(scaledDamage);
    return 'HIT';
  }

  _triggerGuardBreak(toBoss, callbacks) {
    this._clearChargeState();
    this._beginPoseBlend(0.05);
    this.state = 'GUARD_BREAK';
    this.stateTimer = 0;
    this.stateDuration = 0.96;
    this.exhaustedTimer = 1.0;
    this.staminaRegenDelay = 1.0;
    this.comboStep = 0;
    this.guardBreakDir.copy(toBoss).multiplyScalar(-1);
    this.sound.playGuardBreak();

    // Shatter sparks & shock ring bursting directly off the blown-open kite shield!
    const shieldPos = new THREE.Vector3();
    this.rig.shieldPivot.getWorldPosition(shieldPos);
    this.vfx.spawnBurst(shieldPos, { count: 28, color: 0xffb85c, speed: 10, life: 0.48, size: 1.05, upBias: 3.5 });
    this.vfx.spawnBurst(shieldPos, { count: 16, color: 0x9fd8ff, speed: 8.5, life: 0.42, size: 0.9, upBias: 2.8 });
    this.vfx.spawnRing(this.pos, { color: 0xff6b52, startScale: 0.35, endScale: 3.4, life: 0.38, y: 1.1 });

    callbacks.onGuardBreak();
  }

  receiveBossParry(boss, callbacks) {
    if (this.state === 'DEAD' || this.state === 'CRITICAL' || this.state === 'GRABBED') return false;
    const away = new THREE.Vector3().subVectors(this.pos, boss.pos);
    away.y = 0;
    if (away.lengthSq() < 0.001) away.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    else away.normalize();

    this._clearChargeState();
    this._beginPoseBlend(0.05);
    // Enter locked 2-Stage Boss Critical Riposte sequence (authentic Souls parried-by-boss punish!)
    this.state = 'GRABBED';
    this.grabStyle = 'parry_riposte';
    this.hookStartPos = this.pos.clone();
    this.riposteBaseYaw = boss.yaw;
    this.riposteStandSpot = null;
    this.riposteLaySpot = null;
    this.stateTimer = 0;
    this.stateDuration = 3.32;
    this.exhaustedTimer = 0.85;
    this.staminaRegenDelay = 0.85;
    this.comboStep = 0;
    this.attackHasHit = true;
    this.bufferedAction = null;
    this.guardBreakDir.copy(away);
    this.rig.flaskMesh.visible = false;
    this.sound.playParrySuccess();

    const sparkPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 0.75, 1.35, Math.cos(this.yaw) * 0.75));
    this.vfx.spawnBurst(sparkPos, { count: 36, color: 0x9ceeff, speed: 11.5, life: 0.54, size: 1.2, upBias: 3.2 });
    this.vfx.spawnBurst(sparkPos, { count: 18, color: 0xffe488, speed: 9.0, life: 0.44, size: 1.0, upBias: 2.6 });
    this.vfx.spawnRing(this.pos, { color: 0x7be4ff, startScale: 0.4, endScale: 4.8, life: 0.42, y: 1.15 });
    if (callbacks?.onBossParriedPlayer) callbacks.onBossParriedPlayer();
    return true;
  }

  _die(callbacks, { fromProne = false } = {}) {
    if (this.state === 'DEAD') return;
    this._clearChargeState();
    this.state = 'DEAD';
    this.stateTimer = 0;
    this.deathFallDone = false;
    this.deadProne = Boolean(fromProne);
    this.deathStartBodyY = this.rig.body.position.y;
    this.deathStartRotX = this.rig.body.rotation.x;
    this.hp = 0;
    this.rig.flaskMesh.visible = false;
    this.sound.playDeath();
    callbacks.onPlayerDeath();
  }

  _animateDeath() {
    // 2-Stage Dark Souls Ashen Knight Collapse (or smooth prone topple/settle if killed by Grab!)
    const r = this.rig;
    const t = this.stateTimer;
    r.parryGlowMat.opacity = 0;
    r.chargeAuraMat.opacity = 0;

    if (this.deadProne) {
      // Smoothly topple/settle limp from exact grab-end posture (zero 1-frame snap for kneeling behead, maul, or hurl!)
      const p = Math.min(1, t / 0.45);
      const e = p * p * (3 - 2 * p);
      const startY = this.deathStartBodyY ?? 0.34;
      const startRotX = this.deathStartRotX ?? (-Math.PI / 2 + 0.16);
      const targetRotX = -Math.PI / 2 + 0.16;
      r.body.position.y = startY + (0.24 - startY) * e;
      r.body.rotation.set(startRotX + (targetRotX - startRotX) * e, 0, -0.18 * e);
      r.torso.rotation.set(0.08 * e, 0, -0.10 * e);
      r.head.rotation.set(0.18 * e, 0, -0.14 * e);
      r.leftLeg.rotation.x = 0.25 * e;
      r.rightLeg.rotation.x = -0.15 * e;
      r.rightShoulder.rotation.set(-0.25, 0, -0.95 - 0.25 * e);
      r.swordPivot.rotation.set(0.45, 0, -0.25 * e);
      r.leftShoulder.rotation.set(-0.25, 0.15, 0.95 + 0.25 * e);
      return;
    }

    if (t < 0.48) {
      const p = t / 0.48;
      const e = p * p * (3 - 2 * p);
      r.body.position.y = 0.92 + (0.56 - 0.92) * e;
      r.body.rotation.set(0.12 * e, 0, -0.08 * e);
      r.torso.rotation.set(0.32 * e, 0.14 * e, 0);
      r.head.rotation.set(0.42 * e, 0, 0);
      r.leftLeg.rotation.x = -0.82 * e;
      r.rightLeg.rotation.x = 0.88 * e;
      r.rightShoulder.rotation.set(-0.35 + 0.15 * e, 0, -0.18 - 0.35 * e);
      r.swordPivot.rotation.set(0.25 + 0.72 * e, 0, 0);
      r.leftShoulder.rotation.set(-0.38 - 0.22 * e, 0.15, 0.2 + 0.32 * e);
    } else {
      const p = Math.min(1, (t - 0.48) / 0.57);
      const e = p * p * (3 - 2 * p);
      r.body.position.y = 0.56 + (0.28 - 0.56) * e;
      r.body.rotation.set(0.12 + 0.22 * e, 0, -0.08 - 0.56 * e);
      r.torso.rotation.set(0.32 + 0.65 * e, 0.14 * (1 - e), -0.35 * e);
      r.head.rotation.set(0.42 + 0.32 * e, 0, -0.20 * e);
      r.leftLeg.rotation.x = -0.82 + 0.45 * e;
      r.rightLeg.rotation.x = 0.88 - 0.45 * e;
      r.rightShoulder.rotation.set(-0.20 + 0.35 * e, 0, -0.53 - 0.55 * e);
      r.swordPivot.rotation.set(0.97 - 0.45 * e, 0, -0.35 * e);
      r.leftShoulder.rotation.set(-0.60 + 0.70 * e, 0.15, 0.52 + 0.62 * e);

      if (!this.deathFallDone && t >= 0.92) {
        this.deathFallDone = true;
        this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.12, 0)), {
          count: 12,
          color: 0xc2b59c,
          speed: 3.4,
          life: 0.4,
          gravity: 9,
          size: 0.75,
          upBias: 1.2,
        });
      }
    }
  }

  _animatePose(dt) {
    const r = this.rig;
    // Reset non-blended overrides
    r.body.rotation.set(0, 0, 0);
    r.parryGlowMat.opacity = 0;
    r.chargeAuraMat.opacity = 0;

    // Target pose (blended smoothly with curPose for continuous transitions!)
    let bodyY = 0.92;
    let torsoX = 0;
    let torsoY = 0;
    let rShX = -0.35;
    let rShY = 0;
    let rShZ = -0.18;
    let swX = 0.25;
    let swY = 0;
    let swZ = 0;
    let lShX = -0.38;
    let lShY = 0.15;
    let lShZ = 0.2;
    let shRotX = 0.25;
    let shRotY = 0.3;
    let shRotZ = 0;

    // Leg walk cycle
    const legSwing = Math.sin(this.walkCycle) * 0.58;
    r.leftLeg.rotation.x = legSwing;
    r.rightLeg.rotation.x = -legSwing;
    r.capePivot.rotation.x = 0.12 + Math.abs(legSwing) * 0.4 + (this.isSprinting ? 0.35 : 0);

    if (this.state === 'IDLE') {
      if (this.isBlocking) {
        // Disciplined upright Knight Kite-Shield Guard: front emblem 100% straight forward, tip vertical across center-chest!
        torsoX = 0.08;
        torsoY = -0.34;
        lShX = -1.18;
        lShY = -0.20;
        lShZ = -0.58;
        shRotX = 0.927;
        shRotY = 0.934;
        shRotZ = 0.203;
        rShX = -0.52;
      } else if (this.isSprinting) {
        // Athletic Souls-like forward-leaning sprint: sword swept back along hip, shield tucked tight to flank!
        torsoX = 0.28;
        torsoY = Math.sin(this.walkCycle) * 0.10;
        rShX = 0.56;
        rShZ = -0.28;
        swX = 0.52;
        lShX = -0.68 + Math.sin(this.walkCycle) * 0.14;
        lShY = -0.18;
        lShZ = 0.32;
        shRotX = 0.45;
      }
    } else if (this.state === 'ROLL') {
      // Dynamic athletic shoulder-tuck combat roll: crouch -> tight tucked somersault -> agile landing stride!
      const t = this.stateTimer / this.stateDuration;
      const tuck = Math.sin(t * Math.PI);
      r.body.rotation.x = t * Math.PI * 2;
      bodyY = 0.92 - tuck * 0.36;
      torsoX = 0.28 * tuck;
      r.leftLeg.rotation.x = 1.05 * tuck - 0.22 * (1 - tuck) * (t > 0.5 ? 1 : 0);
      r.rightLeg.rotation.x = 0.82 * tuck + 0.26 * (1 - tuck) * (t > 0.5 ? 1 : 0);
      rShX = -0.35 + (0.48 - -0.35) * tuck;
      rShZ = -0.18 - 0.35 * tuck;
      swX = 0.25 + 0.55 * tuck;
      lShX = -0.38 + (-1.18 - -0.38) * tuck;
      lShZ = 0.20 - 0.48 * tuck;
      shRotX = 0.25 + 0.72 * tuck;
    } else if (this.state === 'ROLL_ATTACK') {
      // Crisp crouched spring-poke thrust out of roll (翻滾突刺) with grounded deep lunge footwork!
      const t = this.stateTimer / this.stateDuration;
      if (t < 0.22) {
        const e = t / 0.22;
        bodyY = 0.76 + 0.06 * e;
        torsoX = 0.34;
        torsoY = -0.44 * e;
        r.leftLeg.rotation.x = -0.58 * e;
        r.rightLeg.rotation.x = 0.62 * e;
        rShX = -0.65 - 0.35 * e;
        rShY = 0.15;
        rShZ = -0.15;
        swX = 0.85;
        lShX = -0.58;
        lShZ = 0.38;
      } else if (t < 0.56) {
        const s = (t - 0.22) / 0.34;
        const e = 1 - Math.pow(1 - s, 2.5);
        bodyY = 0.82 + 0.06 * e;
        torsoX = 0.34 - 0.10 * e;
        torsoY = -0.44 + 0.88 * e;
        r.leftLeg.rotation.x = -0.58 - 0.24 * e;
        r.rightLeg.rotation.x = 0.62 + 0.24 * e;
        r.capePivot.rotation.x = 0.72 * e + 0.25;
        rShX = -1.00 - 0.62 * e;
        rShY = 0.15 + 0.12 * e;
        rShZ = -0.15 + 0.12 * e;
        swX = 0.85 + 0.62 * e;
        lShX = -0.58 + 0.42 * e;
        lShZ = 0.38 + 0.42 * e;
      } else {
        const rec = (t - 0.56) / 0.44;
        const e = rec * rec * (3 - 2 * rec);
        bodyY = 0.88 + 0.04 * e;
        torsoX = 0.24 * (1 - e);
        torsoY = 0.44 * (1 - e);
        r.leftLeg.rotation.x = -0.82 * (1 - e);
        r.rightLeg.rotation.x = 0.86 * (1 - e);
        rShX = -1.62 + (-0.35 - -1.62) * e;
        rShY = 0.27 * (1 - e);
        rShZ = -0.03 + (-0.18 - -0.03) * e;
        swX = 1.47 + (0.25 - 1.47) * e;
        lShX = -0.16 + (-0.38 - -0.16) * e;
        lShZ = 0.80 + (0.20 - 0.80) * e;
      }
    } else if (this.state === 'RUN_ATTACK') {
      // High-momentum running lunge diagonal cleave (衝刺突進斬) with explosive stride & shield counterweight!
      const t = this.stateTimer / this.stateDuration;
      if (t < 0.22) {
        const e = t / 0.22;
        bodyY = 0.86 - 0.04 * e;
        torsoX = 0.28;
        torsoY = -0.78 * e;
        r.leftLeg.rotation.x = -0.56 * e;
        r.rightLeg.rotation.x = 0.60 * e;
        r.capePivot.rotation.x = 0.62 + 0.20 * e;
        rShX = -1.75 * e - 0.35 * (1 - e);
        rShY = -0.52 * e;
        rShZ = -0.68 * e;
        swX = 0.25 + 0.18 * e;
        swZ = -0.48 * e;
        lShX = -0.38 + (-0.82 - -0.38) * e;
        lShZ = 0.20 + (-0.18 - 0.20) * e;
      } else if (t < 0.58) {
        const s = (t - 0.22) / 0.36;
        const e = 1 - Math.pow(1 - s, 2.3);
        bodyY = 0.82 + 0.06 * e;
        torsoX = 0.28 + 0.12 * e;
        torsoY = -0.78 + 1.62 * e;
        r.leftLeg.rotation.x = -0.56 + 1.08 * e;
        r.rightLeg.rotation.x = 0.60 - 1.10 * e;
        r.capePivot.rotation.x = 0.82 + 0.16 * Math.sin(e * Math.PI);
        rShX = -1.75 + 1.45 * e;
        rShY = -0.52 + 1.56 * e;
        rShZ = -0.68 + 1.32 * e;
        swX = 0.43 + 0.24 * e;
        swZ = -0.48 + 1.04 * e;
        lShX = -0.82 + (-0.14 - -0.82) * e;
        lShZ = -0.18 + (0.78 - -0.18) * e;
      } else {
        const rec = (t - 0.58) / 0.42;
        const e = rec * rec * (3 - 2 * rec);
        bodyY = 0.88 + 0.04 * e;
        torsoX = 0.40 * (1 - e);
        torsoY = 0.84 * (1 - e);
        r.leftLeg.rotation.x = 0.52 * (1 - e);
        r.rightLeg.rotation.x = -0.50 * (1 - e);
        rShX = -0.30 + (-0.35 - -0.30) * e;
        rShY = 1.04 * (1 - e);
        rShZ = 0.64 + (-0.18 - 0.64) * e;
        swX = 0.67 + (0.25 - 0.67) * e;
        swZ = 0.56 * (1 - e);
        lShX = -0.14 + (-0.38 - -0.14) * e;
        lShZ = 0.78 + (0.20 - 0.78) * e;
      }
    } else if (this.state === 'LIGHT') {
      const t = this.stateTimer / this.stateDuration;
      if (this.comboStep === 1) {
        // Hit 1: High-Right -> Low-Left Weighty Diagonal Cleave (右上往左下斜劈) with grounded martial footwork & shield counterweight!
        if (t < 0.28) {
          const w = t / 0.28;
          const e = w * w * (3 - 2 * w);
          bodyY = 0.92 - 0.04 * e;
          torsoY = -0.56 * e;
          torsoX = -0.09 * e;
          r.leftLeg.rotation.x = -0.28 * e;
          r.rightLeg.rotation.x = 0.32 * e;
          rShX = -0.35 + (-2.28 - -0.35) * e;
          rShY = -0.66 * e;
          rShZ = -0.18 + (-0.58 - -0.18) * e;
          swX = 0.25 + (0.12 - 0.25) * e;
          swZ = -0.45 * e;
          lShX = -0.38 + (-0.72 - -0.38) * e;
          lShZ = 0.20 + (-0.12 - 0.20) * e;
        } else if (t < 0.62) {
          const s = (t - 0.28) / 0.34;
          const e = 1 - Math.pow(1 - s, 2.2);
          bodyY = 0.88 - 0.05 * e;
          torsoY = -0.56 + 1.16 * e;
          torsoX = -0.09 + 0.29 * e;
          r.leftLeg.rotation.x = -0.28 + 0.72 * e;
          r.rightLeg.rotation.x = 0.32 - 0.74 * e;
          r.capePivot.rotation.x = 0.45 + 0.28 * Math.sin(e * Math.PI);
          rShX = -2.28 + 1.92 * e;
          rShY = -0.66 + 1.58 * e;
          rShZ = -0.58 + 1.04 * e;
          swX = 0.12 + 0.22 * e;
          swZ = -0.45 + 0.96 * e;
          lShX = -0.72 + (-0.20 - -0.72) * e;
          lShZ = -0.12 + (0.70 - -0.12) * e;
        } else {
          // Settled low-left follow-through — feeds directly into Hit 2!
          const rec = (t - 0.62) / 0.38;
          const settle = rec * (2 - rec);
          bodyY = 0.83 + 0.04 * settle;
          torsoY = 0.60 - 0.08 * settle;
          torsoX = 0.20 - 0.04 * settle;
          r.leftLeg.rotation.x = 0.44 - 0.08 * settle;
          r.rightLeg.rotation.x = -0.42 + 0.08 * settle;
          rShX = -0.36;
          rShY = 0.92 - 0.08 * settle;
          rShZ = 0.46;
          swX = 0.34;
          swZ = 0.51;
          lShX = -0.20 + (-0.34 - -0.20) * settle;
          lShZ = 0.70 + (0.58 - 0.70) * settle;
        }
      } else if (this.comboStep === 2) {
        // Hit 2: High-Left -> Low-Right Diagonal Cleave (承接第 1 擊左側順勢舉高，由左上往右下斜劈！)
        if (t < 0.28) {
          const w = t / 0.28;
          const e = w * w * (3 - 2 * w);
          bodyY = 0.87 + 0.03 * e;
          torsoY = 0.54 + 0.06 * e;
          torsoX = 0.14 + (-0.09 - 0.14) * e;
          r.leftLeg.rotation.x = 0.36 + (0.18 - 0.36) * e;
          r.rightLeg.rotation.x = -0.34 + (-0.18 - -0.34) * e;
          rShX = -0.36 + (-2.22 - -0.36) * e;
          rShY = 0.86 + (0.74 - 0.86) * e;
          rShZ = 0.46 + (0.58 - 0.46) * e;
          swX = 0.34 + (0.14 - 0.34) * e;
          swZ = 0.50;
          lShX = -0.34 + (-0.24 - -0.34) * e;
          lShZ = 0.58 + (0.76 - 0.58) * e;
        } else if (t < 0.62) {
          const s = (t - 0.28) / 0.34;
          const e = 1 - Math.pow(1 - s, 2.2);
          bodyY = 0.90 - 0.07 * e;
          torsoY = 0.60 - 1.18 * e;
          torsoX = -0.09 + 0.30 * e;
          r.leftLeg.rotation.x = 0.18 + (-0.48 - 0.18) * e;
          r.rightLeg.rotation.x = -0.18 + (0.50 - -0.18) * e;
          r.capePivot.rotation.x = 0.46 + 0.28 * Math.sin(e * Math.PI);
          rShX = -2.22 + 1.88 * e;
          rShY = 0.74 - 1.60 * e;
          rShZ = 0.58 - 1.06 * e;
          swX = 0.14 + 0.20 * e;
          swZ = 0.50 - 1.00 * e;
          lShX = -0.24 + (-0.72 - -0.24) * e;
          lShZ = 0.76 + (-0.08 - 0.76) * e;
        } else {
          // Settled low-right follow-through — lifts smoothly up right side into Hit 3!
          const rec = (t - 0.62) / 0.38;
          const settle = rec * (2 - rec);
          bodyY = 0.83 + 0.04 * settle;
          torsoY = -0.58 + 0.06 * settle;
          torsoX = 0.21 - 0.05 * settle;
          r.leftLeg.rotation.x = -0.48 + 0.12 * settle;
          r.rightLeg.rotation.x = 0.50 - 0.12 * settle;
          rShX = -0.34;
          rShY = -0.86 + 0.08 * settle;
          rShZ = -0.48;
          swX = 0.34;
          swZ = -0.50;
          lShX = -0.72 + (-0.64 - -0.72) * settle;
          lShZ = -0.08 + (0.04 - -0.08) * settle;
        }
      } else {
        // Hit 3: Lift smoothly up right side -> Steep Overhead Diagonal Cleave -> Sweep Back to Right Shoulder!
        if (t < 0.28) {
          const w = t / 0.28;
          const e = w * w * (3 - 2 * w);
          bodyY = 0.87 + 0.09 * e;
          torsoY = -0.52 + 0.12 * e;
          torsoX = 0.14 + (-0.20 - 0.14) * e;
          r.leftLeg.rotation.x = -0.36 + (-0.28 - -0.36) * e;
          r.rightLeg.rotation.x = 0.38 + (0.32 - 0.38) * e;
          rShX = -0.38 + (-2.70 - -0.38) * e;
          rShY = -0.78 + 0.44 * e;
          rShZ = -0.48 + 0.18 * e;
          swX = 0.32 + (0.10 - 0.32) * e;
          swZ = -0.48 + 0.18 * e;
          lShX = -0.64 + (-0.92 - -0.64) * e;
          lShZ = 0.04 + (-0.18 - 0.04) * e;
        } else if (t < 0.56) {
          const s = (t - 0.28) / 0.28;
          const e = 1 - Math.pow(1 - s, 2.4);
          bodyY = 0.96 - 0.16 * e;
          torsoY = -0.40 + 0.90 * e;
          torsoX = -0.20 + 0.52 * e;
          r.leftLeg.rotation.x = -0.28 + (-0.66 - -0.28) * e;
          r.rightLeg.rotation.x = 0.32 + (0.70 - 0.32) * e;
          r.capePivot.rotation.x = 0.52 + 0.36 * Math.sin(e * Math.PI);
          rShX = -2.70 + 2.48 * e;
          rShY = -0.34 + 1.02 * e;
          rShZ = -0.30 + 0.72 * e;
          swX = 0.10 + 0.32 * e;
          swZ = -0.30 + 0.76 * e;
          lShX = -0.92 + (-0.16 - -0.92) * e;
          lShZ = -0.18 + (0.82 - -0.18) * e;
        } else {
          // Smooth martial recovery arc: draws sword back up across body toward Right Shoulder
          // so chaining Hit 3 -> Hit 1 feels completely continuous!
          const rec = (t - 0.56) / 0.44;
          const e = rec * rec * (3 - 2 * rec);
          bodyY = 0.80 + 0.12 * e;
          torsoY = 0.50 + (-0.42 - 0.50) * e;
          torsoX = 0.32 + (-0.05 - 0.32) * e;
          r.leftLeg.rotation.x = -0.66 * (1 - e);
          r.rightLeg.rotation.x = 0.70 * (1 - e);
          rShX = -0.22 + (-1.65 - -0.22) * e;
          rShY = 0.68 + (-0.54 - 0.68) * e;
          rShZ = 0.42 + (-0.42 - 0.42) * e;
          swX = 0.42 + (0.16 - 0.42) * e;
          swZ = 0.46 + (-0.34 - 0.46) * e;
          lShX = -0.16 + (-0.38 - -0.16) * e;
          lShZ = 0.82 + (0.20 - 0.82) * e;
        }
      }
    } else if (this.state === 'HEAVY_CHARGE') {
      const pull = Math.min(1, this.chargeTime / this.minChargeTime);
      const extra = this.chargeRatio;
      bodyY = 0.92 - 0.08 * pull - 0.08 * extra;
      torsoY = -0.75 * pull - 0.35 * extra;
      torsoX = -0.1 * extra;
      r.leftLeg.rotation.x = -0.42 * pull - 0.18 * extra;
      r.rightLeg.rotation.x = 0.46 * pull + 0.20 * extra;
      rShX = -2.15 * pull - 0.45 * extra + (extra > 0.2 ? Math.sin(this.chargeTime * 48) * 0.03 * extra : 0);
      rShZ = -0.35 * pull - 0.25 * extra;
      swX = 0.25 - 0.35 * extra;
      lShX = -0.38 - 0.42 * pull - 0.14 * extra;
      lShZ = 0.20 - 0.28 * pull;

      if (this.chargeTime > 0.14) {
        r.chargeAuraMat.opacity = Math.min(0.92, 0.18 + extra * 0.74);
        r.chargeAuraMat.color.setHex(extra > 0.8 ? 0xfff0a0 : 0xffbe42);
        const s = 0.85 + extra * 0.65 + Math.sin(this.chargeTime * 30) * 0.08;
        r.chargeAura.scale.set(s, s, 1 + extra * 0.15);
      }
    } else if (this.state === 'HEAVY') {
      const t = this.stateTimer / this.stateDuration;
      const s = Math.min(1, t / 0.30);
      const e = 1 - Math.pow(1 - s, 2.3);
      const rawRec = t > 0.54 ? (t - 0.54) / 0.46 : 0;
      const re = rawRec * rawRec * (3 - 2 * rawRec);
      const power = 1 + this.chargeRatio * 0.28;
      const swingBodyY = 0.82 - 0.06 * e;
      const swingTorsoY = -1.05 + e * 1.85;
      const swingTorsoX = 0.36 * power * e;
      const swingRShX = -2.55 + e * 2.95;
      const swingRShY = -0.40 + e * 1.10;
      const swingRShZ = -0.55 + e * 0.95;
      const swingSwZ = -0.40 + e * 0.85;
      const swingLLeg = -0.56 + 1.12 * e;
      const swingRLeg = 0.60 - 1.14 * e;
      const swingLShX = -0.84 + 0.70 * e;
      const swingLShZ = -0.08 + 0.94 * e;
      bodyY = swingBodyY + (0.92 - swingBodyY) * re;
      torsoY = swingTorsoY * (1 - re);
      torsoX = swingTorsoX * (1 - re);
      r.leftLeg.rotation.x = swingLLeg * (1 - re);
      r.rightLeg.rotation.x = swingRLeg * (1 - re);
      r.capePivot.rotation.x = (0.58 + 0.36 * Math.sin(e * Math.PI)) * (1 - re) + 0.12 * re;
      rShX = swingRShX + (-0.35 - swingRShX) * re;
      rShY = swingRShY * (1 - re);
      rShZ = swingRShZ + (-0.18 - swingRShZ) * re;
      swZ = swingSwZ * (1 - re);
      lShX = swingLShX + (-0.38 - swingLShX) * re;
      lShZ = swingLShZ + (0.20 - swingLShZ) * re;
      if (this.chargeRatio > 0.2 && t < 0.52) {
        r.chargeAuraMat.opacity = (1 - t / 0.52) * (0.35 + this.chargeRatio * 0.55);
      }
    } else if (this.state === 'PARRY') {
      const st = this.stateTimer;
      const start = this.parryStartup;
      const activeEnd = this.parryActiveEnd;
      const dur = this.parryDuration;

      if (st < start) {
        // Startup (10f): briskly raise shield upright across right-chest with FRONT FACE 100% straight forward (early partial block!), then hold coiled!
        const p = Math.min(1, st / (start * 0.45));
        const ease = 1 - (1 - p) * (1 - p);
        torsoY = -0.62 * ease;
        torsoX = 0.08 * ease;
        lShX = -0.38 + (-1.20 - -0.38) * ease;
        lShY = 0.15 + (-0.15 - 0.15) * ease;
        lShZ = 0.2 + (-0.88 - 0.2) * ease;
        shRotX = 0.25 + (-0.074 - 0.25) * ease;
        shRotY = 0.3 + (1.289 - 0.3) * ease;
        shRotZ = 1.297 * ease;
        r.parryGlowMat.opacity = 0;
      } else if (st <= activeEnd) {
        // Active (12f): ease-in whip acceleration (deliberate coiled push-off -> explosive upward-left-forward snap into recovery freeze!), synced 1:1 with golden glow!
        const p = (st - start) / (activeEnd - start);
        const sweepEase = Math.pow(p, 1.85);
        const arcLift = Math.sin(sweepEase * Math.PI);
        torsoY = -0.62 + sweepEase * 0.66;
        torsoX = 0.08 - sweepEase * 0.12;
        lShX = -1.20 + (-1.78 - -1.20) * sweepEase - 0.16 * arcLift;
        lShY = -0.15;
        lShZ = -0.88 + (0.30 - -0.88) * sweepEase;
        shRotX = -0.074 + (-0.240 - -0.074) * sweepEase;
        shRotY = 1.289 + (0.541 - 1.289) * sweepEase;
        shRotZ = 1.297 + (0.133 - 1.297) * sweepEase;

        const glowEnvelope = Math.sin(p * Math.PI);
        r.parryGlowMat.opacity = 0.25 + glowEnvelope * 0.7;
        r.parryGlow.scale.setScalar(0.85 + glowEnvelope * 0.45);
      } else {
        // Recovery: freeze visibly at extended upper-left-front pose (tip forward-upper-left, inner face downward + 20° right, glow off) for ~45%, then smoothly retract!
        const recP = Math.min(1, (st - activeEnd) / (dur - activeEnd));
        const holdFrac = 0.45;
        const retract = recP <= holdFrac ? 0 : (recP - holdFrac) / (1 - holdFrac);
        const ease = retract * retract * (3 - 2 * retract);
        torsoY = 0.04 * (1 - ease);
        torsoX = -0.04 * (1 - ease);
        lShX = -1.78 + (-0.38 - -1.78) * ease;
        lShY = -0.15 + (0.15 - -0.15) * ease;
        lShZ = 0.30 + (0.20 - 0.30) * ease;
        shRotX = -0.240 + (0.25 - -0.240) * ease;
        shRotY = 0.541 + (0.30 - 0.541) * ease;
        shRotZ = 0.133 * (1 - ease);
        r.parryGlowMat.opacity = 0;
      }
    } else if (this.state === 'PARRY_SUCCESS') {
      const p = Math.min(1, this.stateTimer / this.stateDuration);
      const snap = 1 - Math.pow(1 - Math.min(1, p / 0.35), 2.5);
      const easeOut = p > 0.55 ? (p - 0.55) / 0.45 : 0;
      torsoY = (0.12 * snap) * (1 - easeOut * 0.5);
      torsoX = -0.08 * snap * (1 - easeOut);
      lShX = (-1.62 - 0.24 * snap) * (1 - easeOut * 0.5) - 0.38 * easeOut * 0.5;
      lShY = (-0.12 * snap) * (1 - easeOut * 0.5) + 0.15 * easeOut * 0.5;
      lShZ = (0.36 * snap) * (1 - easeOut * 0.5) + 0.20 * easeOut * 0.5;
      shRotX = -0.240 * (1 - easeOut * 0.5) + 0.25 * easeOut * 0.5;
      shRotY = 0.541 * (1 - easeOut * 0.5) + 0.30 * easeOut * 0.5;
      shRotZ = 0.133 * (1 - easeOut * 0.5);
      rShX = -0.35 - 0.65 * snap * (1 - easeOut * 0.5);
      rShY = -0.45 * snap * (1 - easeOut * 0.5);
      r.parryGlowMat.opacity = (1 - p) * 0.9;
      r.parryGlow.scale.setScalar(1.25 + p * 0.65);
    } else if (this.state === 'HEAL') {
      // 3-Stage Estus Flask Drink: brisk lift to visor -> held head-tilt drink -> smooth lower!
      const t = this.stateTimer / this.stateDuration;
      const lift =
        t < 0.28
          ? (t / 0.28) * (t / 0.28) * (3 - 2 * (t / 0.28))
          : t <= 0.68
            ? 1
            : 1 - ((t - 0.68) / 0.32) * ((t - 0.68) / 0.32) * (3 - 2 * ((t - 0.68) / 0.32));
      const sip = t >= 0.28 && t <= 0.68 ? Math.sin(((t - 0.28) / 0.40) * Math.PI) : 0;
      torsoX = -0.08 * lift - 0.06 * sip;
      lShX = -0.38 - 1.56 * lift;
      lShY = 0.15 - 0.62 * lift;
      lShZ = 0.20 - 0.14 * lift;
      shRotX = 0.25 - 0.58 * lift;
      shRotY = 0.30 + 0.58 * lift;
      rShX = -0.35 + 0.18 * lift;
      swX = 0.25 + 0.22 * lift;
      r.head.rotation.x = -0.26 * lift - 0.12 * sip;
    } else if (this.state === 'CRITICAL') {
      // 4-Stage Precision Chest Impale with grounded deep-lunge & extraction footwork:
      // Total blade pitch = torsoX + rShX + swX. Setting swX = -(torsoX + rShX) - 0.08 keeps blade
      // aimed horizontally / slightly upward directly through the center of kneeling Boss's chest!
      const t = this.stateTimer;
      if (t < 0.24) {
        // Stage 1 (0 -> 0.24s): Draw sword back horizontally aimed squarely at chest sigil
        const p = t / 0.24;
        const e = p * (2 - p);
        bodyY = 0.94 - 0.04 * e;
        torsoY = -0.22 * e;
        torsoX = 0.02 * e;
        r.leftLeg.rotation.x = -0.32 * e;
        r.rightLeg.rotation.x = 0.36 * e;
        rShX = -0.35 + (-0.65 - -0.35) * e;
        rShY = 0.14 * e;
        rShZ = -0.18 + (-0.08 - -0.18) * e;
        swX = -(torsoX + rShX) - 0.08 * e;
        lShX = -0.45;
        lShZ = 0.42 * e;
        r.body.position.z = -0.42 * e;
      } else if (t < 0.42) {
        // Stage 2 (0.24 -> 0.42s): Explosive deep-lunge straight thrust plunging blade into chest!
        const p = (t - 0.24) / 0.18;
        const e = 1 - Math.pow(1 - p, 2.8);
        bodyY = 0.90 + 0.04 * e;
        torsoY = -0.22 + 0.56 * e;
        torsoX = 0.02 + 0.08 * e;
        r.leftLeg.rotation.x = -0.32 - 0.34 * e;
        r.rightLeg.rotation.x = 0.36 + 0.34 * e;
        r.capePivot.rotation.x = 0.35 + 0.42 * e;
        rShX = -0.65 + (-1.78 - -0.65) * e;
        rShY = 0.14 + 0.08 * e;
        rShZ = -0.08 + 0.06 * e;
        swX = -(torsoX + rShX) - 0.06;
        swZ = 0.0;
        lShX = -0.45 + 0.45 * e;
        lShZ = 0.42 + 0.24 * e;
        r.body.position.z = -0.42 + 0.72 * e;
      } else if (t < 0.92) {
        // Stage 3 (0.42 -> 0.92s): Blade buried deep in center of chest, twisting under tension!
        const p = (t - 0.42) / 0.50;
        const shake = Math.sin(t * 52) * 0.02;
        bodyY = 0.94;
        torsoY = 0.34 + 0.05 * p;
        torsoX = 0.10 + 0.04 * p;
        r.leftLeg.rotation.x = -0.66;
        r.rightLeg.rotation.x = 0.70;
        rShX = -1.78 - 0.04 * p;
        rShY = 0.22;
        rShZ = -0.02;
        swX = -(torsoX + rShX) - 0.06;
        swZ = p * 0.55;
        lShX = 0.0;
        lShZ = 0.66;
        r.body.position.z = 0.30 + 0.06 * p + shake;
      } else if (t < 1.24) {
        // Stage 4 (0.92 -> 1.24s): Violent straight-line yank pulling the blade cleanly back out of the chest!
        const p = (t - 0.92) / 0.32;
        const e = 1 - Math.pow(1 - p, 2.4);
        bodyY = 0.94 - 0.02 * e;
        torsoY = 0.39 + (-0.20 - 0.39) * e;
        torsoX = 0.14 + (-0.12 - 0.14) * e;
        r.leftLeg.rotation.x = -0.66 + 1.06 * e;
        r.rightLeg.rotation.x = 0.70 - 1.08 * e;
        r.capePivot.rotation.x = 0.70 * (1 - e * 0.5);
        rShX = -1.82 + (-0.52 - -1.82) * e;
        rShY = 0.22 + (0.04 - 0.22) * e;
        rShZ = -0.02 + (-0.22 - -0.02) * e;
        swX = -(torsoX + rShX) - 0.04;
        swZ = 0.55 * (1 - e);
        lShX = -0.45 * e;
        lShZ = 0.66 + (0.45 - 0.66) * e;
        r.body.position.z = 0.36 + (-0.52 - 0.36) * e;
      } else {
        // Stage 5 (1.24 -> 1.55s): Smooth settle back into ready combat stance
        const p = Math.min(1, (t - 1.24) / 0.31);
        const e = p * p * (3 - 2 * p);
        bodyY = 0.92;
        torsoY = -0.20 * (1 - e);
        torsoX = -0.12 * (1 - e);
        r.leftLeg.rotation.x = 0.40 * (1 - e);
        r.rightLeg.rotation.x = -0.38 * (1 - e);
        rShX = -0.52 + (-0.35 - -0.52) * e;
        rShY = 0.04 * (1 - e);
        rShZ = -0.22 + (-0.18 - -0.22) * e;
        swX = 0.60 * (1 - e) + 0.25 * e;
        lShX = -0.45 + (-0.38 - -0.45) * e;
        lShZ = 0.45 + (0.20 - 0.45) * e;
        r.body.position.z = -0.52 * (1 - e);
      }
    } else if (this.state === 'HITSTUN') {
      const t = this.stateTimer / this.stateDuration;
      const recoil = Math.sin(t * Math.PI);
      bodyY = 0.92 - 0.08 * recoil;
      torsoX = -0.42 * recoil;
      r.leftLeg.rotation.x = 0.32 * recoil;
      r.rightLeg.rotation.x = -0.26 * recoil;
      lShX = -0.38 - 0.28 * recoil;
      lShZ = 0.20 + 0.75 * recoil;
      rShX = -0.35 - 0.22 * recoil;
      rShZ = -0.18 - 0.62 * recoil;
    } else if (this.state === 'GUARD_BREAK') {
      // Dramatic 3-Stage Souls Guard Break starting seamlessly from our upright Guard pose!
      const t = this.stateTimer / this.stateDuration;
      if (t < 0.24) {
        // Stage 1: Shield arm violently blasted wide open to the far left, chest exposed!
        const p = t / 0.24;
        const whip = 1 - Math.pow(1 - p, 3);
        bodyY = 0.92 - 0.08 * whip;
        torsoX = 0.08 + (-0.44 - 0.08) * whip;
        torsoY = -0.34 + (0.86 - -0.34) * whip;
        r.head.rotation.x = -0.34 * whip;
        lShX = -1.18 + (-1.42 - -1.18) * whip;
        lShY = -0.20 + (1.68 - -0.20) * whip;
        lShZ = -0.58 + (1.38 - -0.58) * whip;
        shRotX = 0.927 + (0.20 - 0.927) * whip;
        shRotY = 0.934 + (1.32 - 0.934) * whip;
        shRotZ = 0.203 * (1 - whip);
        rShX = -0.52 + (-0.20 - -0.52) * whip;
        rShZ = -0.18 + (-1.05 - -0.18) * whip;
        r.leftLeg.rotation.x = -0.32 * whip;
        r.rightLeg.rotation.x = 0.38 * whip;
      } else if (t < 0.68) {
        // Stage 2: Stunned & swaying wide open with shield flung out to the left
        const p = (t - 0.24) / 0.44;
        const sway = Math.sin(p * Math.PI * 3) * 0.06;
        bodyY = 0.84 + sway * 0.3;
        torsoX = -0.44 + 0.14 * p + sway;
        torsoY = 0.86 - 0.12 * p;
        r.head.rotation.x = -0.34 + 0.16 * p;
        lShX = -1.42 + 0.22 * p;
        lShY = 1.68 - 0.18 * p;
        lShZ = 1.38 - 0.12 * p + sway;
        shRotX = 0.20;
        shRotY = 1.32;
        rShX = -0.20;
        rShZ = -1.05 + 0.2 * p;
        r.leftLeg.rotation.x = -0.32 * (1 - p * 0.3);
        r.rightLeg.rotation.x = 0.38 * (1 - p * 0.3);
      } else {
        // Stage 3: Struggling to pull the heavy shield back into combat stance
        const p = Math.min(1, (t - 0.68) / 0.32);
        const e = p * p * (3 - 2 * p);
        bodyY = 0.84 + 0.08 * e;
        torsoX = -0.30 * (1 - e);
        torsoY = 0.74 * (1 - e);
        r.head.rotation.x = -0.18 * (1 - e);
        lShX = -1.20 + (-0.38 - -1.20) * e;
        lShY = 1.50 + (0.15 - 1.50) * e;
        lShZ = 1.26 + (0.20 - 1.26) * e;
        shRotX = 0.20 + (0.25 - 0.20) * e;
        shRotY = 1.32 + (0.30 - 1.32) * e;
        rShX = -0.20 + (-0.35 - -0.20) * e;
        rShZ = -0.85 + (-0.18 - -0.85) * e;
        r.leftLeg.rotation.x = -0.22 * (1 - e);
        r.rightLeg.rotation.x = 0.26 * (1 - e);
      }
    } else if (this.state === 'GRABBED') {
      const t = this.stateTimer;
      if (this.grabStyle === 'parry_riposte') {
        // Flung wide open by Eldr's shield parry (0->0.68s) -> knocked SIDEWAYS flat onto the ice by Stage 1 sweep (0.68->0.94s)
        // -> lies horizontally across Eldr's path awaiting overhead chop (0.94->1.48s) -> jolts under vertical waist-cleave (1.48->2.06s) -> scrambles up!
        if (t < 0.68) {
          const e = Math.min(1, t / 0.24);
          const sway = Math.sin(t * 14) * 0.05;
          bodyY = 0.92 - 0.14 * e;
          torsoX = -0.34 * e + sway;
          torsoY = 0.72 * e;
          r.head.rotation.x = -0.22 * e;
          lShX = -0.38 + (-1.22 - -0.38) * e;
          lShZ = 0.20 + (1.28 - 0.20) * e;
          rShX = -0.35 + (-0.18 - -0.35) * e;
          rShZ = -0.18 + (-1.12 - -0.18) * e;
          r.leftLeg.rotation.x = -0.36 * e;
          r.rightLeg.rotation.x = 0.42 * e;
        } else if (t < 0.94) {
          // Swept violently off feet and slammed flat sideways onto the frozen floor!
          const f = (t - 0.68) / 0.26;
          const e = f * f * (3 - 2 * f);
          bodyY = 0.78 + (0.34 - 0.78) * e;
          r.body.rotation.x = (-Math.PI / 2 + 0.14) * e;
          torsoX = -0.34 * (1 - e);
          torsoY = 0.72 * (1 - e);
          r.head.rotation.x = -0.22 * (1 - e);
          r.leftLeg.rotation.x = -0.36 * (1 - e);
          r.rightLeg.rotation.x = 0.42 * (1 - e);
          lShX = -1.22 + (-0.45 - -1.22) * e;
          lShZ = 1.28 + (0.95 - 1.28) * e;
          rShX = -0.18 + (-0.45 - -0.18) * e;
          rShZ = -1.12 + (-0.95 - -1.12) * e;
        } else if (t < 1.48) {
          // Sprawled helplessly sideways flat across the ice as Eldr raises the frost greataxe overhead!
          const groan = Math.sin(t * 16) * 0.04;
          bodyY = 0.34;
          r.body.rotation.x = -Math.PI / 2 + 0.14;
          torsoX = groan;
          r.head.rotation.x = 0.16;
          lShX = -0.45;
          lShZ = 0.95;
          rShX = -0.45;
          rShZ = -0.95;
        } else if (t < 1.92) {
          // Violent jolt flat on the ice from the vertical waist-cleave guillotine impact!
          const imp = Math.max(0, 1 - (t - 1.48) / 0.24);
          bodyY = 0.34 + imp * 0.08;
          r.body.rotation.x = -Math.PI / 2 + 0.14;
          torsoX = -0.28 * imp;
          r.head.rotation.x = -0.22 * imp;
          lShX = -0.45 - 0.35 * imp;
          lShZ = 0.95 + 0.28 * imp;
          rShX = -0.45 - 0.35 * imp;
          rShZ = -0.95 - 0.28 * imp;
        } else if (t < 2.40) {
          // Stand-up Stage 1 (0.48s): Deliberate heavy knee-tuck & torso roll, planting hands on the ice to push off!
          const p = (t - 1.92) / 0.48;
          const e = p * p * (3 - 2 * p);
          bodyY = 0.34 + (0.56 - 0.34) * e;
          r.body.rotation.x = (-Math.PI / 2 + 0.14) * (1 - e) + -0.34 * e;
          torsoX = 0.56 * e;
          torsoY = -0.24 * e;
          r.head.rotation.x = 0.28 * e;
          r.leftLeg.rotation.x = -0.84 * e;
          r.rightLeg.rotation.x = 0.68 * e;
          lShX = -0.45 + (-1.18 - -0.45) * e;
          lShZ = 0.95 + (0.34 - 0.95) * e;
          rShX = -0.45 + (-1.08 - -0.45) * e;
          rShZ = -0.95 + (-0.34 - -0.95) * e;
        } else if (t < 2.94) {
          // Stand-up Stage 2 (0.54s): Strained drive up off planted knee & hand, heaving armored weight upright!
          const p = (t - 2.40) / 0.54;
          const e = p * p * (3 - 2 * p);
          bodyY = 0.56 + (0.88 - 0.56) * e;
          r.body.rotation.x = -0.34 * (1 - e);
          torsoX = 0.56 + (0.16 - 0.56) * e;
          torsoY = -0.24 * (1 - e);
          r.head.rotation.x = 0.28 + (0.08 - 0.28) * e;
          r.leftLeg.rotation.x = -0.84 + (-0.18 - -0.84) * e;
          r.rightLeg.rotation.x = 0.68 + (0.18 - 0.68) * e;
          lShX = -1.18 + (-0.58 - -1.18) * e;
          lShZ = 0.34 + (0.24 - 0.34) * e;
          rShX = -1.08 + (-0.52 - -1.08) * e;
          rShZ = -0.34 + (-0.22 - -0.34) * e;
        } else {
          // Stand-up Stage 3 (0.38s): Heavy breath & settle smoothly upright into balanced combat stance!
          const p = Math.min(1, (t - 2.94) / 0.38);
          const e = p * p * (3 - 2 * p);
          bodyY = 0.88 + (0.92 - 0.88) * e;
          r.body.rotation.x = 0;
          torsoX = 0.16 * (1 - e);
          r.head.rotation.x = 0.08 * (1 - e);
          r.leftLeg.rotation.x = -0.18 * (1 - e);
          r.rightLeg.rotation.x = 0.18 * (1 - e);
          lShX = -0.58 + (-0.38 - -0.58) * e;
          lShZ = 0.24 + (0.20 - 0.24) * e;
          rShX = -0.52 + (-0.35 - -0.52) * e;
          rShZ = -0.22 + (-0.18 - -0.22) * e;
        }
      } else if (this.grabStyle === 'behead') {
        // Hooked & yanked forward by Malkai's curved scythe (0->0.62s) -> drops onto one knee stunned (0.62->1.60s)
        // -> decapitation slash blasts knight flat backward (1.60->2.22s) -> weighted 3-stage armored get-up (2.22->3.58s)!
        if (t < 0.62) {
          const e = t / 0.62;
          bodyY = 0.92 + (0.62 - 0.92) * e;
          torsoX = 0.34 * e;
          r.head.rotation.x = 0.42 * e;
          r.leftLeg.rotation.x = -0.78 * e;
          r.rightLeg.rotation.x = 0.84 * e;
          lShX = -0.38 + (-1.15 - -0.38) * e;
          lShZ = 0.20 + (0.48 - 0.20) * e;
          rShX = -0.35 + (-1.05 - -0.35) * e;
          rShZ = -0.18 + (-0.48 - -0.18) * e;
        } else if (t < 1.60) {
          const tremor = Math.sin(t * 22) * 0.04;
          bodyY = 0.62;
          torsoX = 0.34 + tremor;
          r.head.rotation.x = 0.42;
          r.leftLeg.rotation.x = -0.78;
          r.rightLeg.rotation.x = 0.84;
          lShX = -1.15;
          lShZ = 0.48;
          rShX = -1.05;
          rShZ = -0.48;
        } else if (t < 2.22) {
          const f = Math.min(1, (t - 1.60) / 0.30);
          bodyY = 0.62 + (0.34 - 0.62) * f;
          r.body.rotation.x = (-Math.PI / 2 + 0.16) * f;
          torsoX = 0.34 * (1 - f) - 0.32 * f;
          r.head.rotation.x = 0.42 * (1 - f);
          r.leftLeg.rotation.x = -0.78 * (1 - f);
          r.rightLeg.rotation.x = 0.84 * (1 - f);
          lShZ = 0.95;
          rShZ = -0.95;
        } else {
          // Deliberate weighted 3-stage armored get-up off the crypt stones (1.36s after landing cleanly at t=2.22s)!
          const u = Math.min(1, (t - 2.22) / 1.36);
          if (u < 0.35) {
            const p = u / 0.35;
            const e = p * p * (3 - 2 * p);
            bodyY = 0.34 + (0.56 - 0.34) * e;
            r.body.rotation.x = (-Math.PI / 2 + 0.16) * (1 - e) + -0.34 * e;
            torsoX = -0.32 * (1 - e) + 0.54 * e;
            r.head.rotation.x = 0.26 * e;
            r.leftLeg.rotation.x = -0.82 * e;
            r.rightLeg.rotation.x = 0.66 * e;
            lShX = -0.38 + (-1.16 - -0.38) * e;
            lShZ = 0.95 + (0.34 - 0.95) * e;
            rShX = -0.35 + (-1.06 - -0.35) * e;
            rShZ = -0.95 + (-0.34 - -0.95) * e;
          } else if (u < 0.74) {
            const p = (u - 0.35) / 0.39;
            const e = p * p * (3 - 2 * p);
            bodyY = 0.56 + (0.88 - 0.56) * e;
            r.body.rotation.x = -0.34 * (1 - e);
            torsoX = 0.54 + (0.14 - 0.54) * e;
            r.head.rotation.x = 0.26 + (0.06 - 0.26) * e;
            r.leftLeg.rotation.x = -0.82 + (-0.16 - -0.82) * e;
            r.rightLeg.rotation.x = 0.66 + (0.16 - 0.66) * e;
            lShX = -1.16 + (-0.54 - -1.16) * e;
            lShZ = 0.34 + (0.24 - 0.34) * e;
            rShX = -1.06 + (-0.48 - -1.06) * e;
            rShZ = -0.34 + (-0.22 - -0.34) * e;
          } else {
            const p = Math.min(1, (u - 0.74) / 0.26);
            const e = p * p * (3 - 2 * p);
            bodyY = 0.88 + (0.92 - 0.88) * e;
            r.body.rotation.x = 0;
            torsoX = 0.14 * (1 - e);
            r.head.rotation.x = 0.06 * (1 - e);
            r.leftLeg.rotation.x = -0.16 * (1 - e);
            r.rightLeg.rotation.x = 0.16 * (1 - e);
            lShX = -0.54 + (-0.38 - -0.54) * e;
            lShZ = 0.24 + (0.20 - 0.24) * e;
            rShX = -0.48 + (-0.35 - -0.48) * e;
            rShZ = -0.22 + (-0.18 - -0.22) * e;
          }
        }
      } else if (this.grabStyle === 'maul') {
        // Pinned low on the floor while Malgrath savagely bites 3 times (0.55s, 1.15s, 1.75s), flung back (1.98->2.24s), then weighted get-up!
        if (t < 1.98) {
          const jolt = Math.sin(t * 28) * 0.14;
          bodyY = 0.42;
          r.body.rotation.x = -Math.PI * 0.42;
          torsoX = 0.18 + jolt;
          torsoY = Math.sin(t * 19) * 0.18;
          lShX = -1.2 + jolt;
          lShZ = 0.85;
          rShX = -1.2 - jolt;
          rShZ = -0.85;
          r.leftLeg.rotation.x = 0.35 + jolt;
          r.rightLeg.rotation.x = -0.25 - jolt;
        } else if (t < 2.24) {
          bodyY = 0.34;
          r.body.rotation.x = -Math.PI / 2 + 0.16;
          lShZ = 0.95;
          rShZ = -0.95;
        } else {
          // Deliberate weighted 3-stage armored get-up off the forest floor (1.34s after skid stops at t=2.24s)!
          const u = Math.min(1, (t - 2.24) / 1.34);
          if (u < 0.35) {
            const p = u / 0.35;
            const e = p * p * (3 - 2 * p);
            bodyY = 0.34 + (0.56 - 0.34) * e;
            r.body.rotation.x = (-Math.PI / 2 + 0.16) * (1 - e) + -0.34 * e;
            torsoX = 0.54 * e;
            r.head.rotation.x = 0.26 * e;
            r.leftLeg.rotation.x = -0.82 * e;
            r.rightLeg.rotation.x = 0.66 * e;
            lShX = -0.38 + (-1.16 - -0.38) * e;
            lShZ = 0.95 + (0.34 - 0.95) * e;
            rShX = -0.35 + (-1.06 - -0.35) * e;
            rShZ = -0.95 + (-0.34 - -0.95) * e;
          } else if (u < 0.74) {
            const p = (u - 0.35) / 0.39;
            const e = p * p * (3 - 2 * p);
            bodyY = 0.56 + (0.88 - 0.56) * e;
            r.body.rotation.x = -0.34 * (1 - e);
            torsoX = 0.54 + (0.14 - 0.54) * e;
            r.head.rotation.x = 0.26 + (0.06 - 0.26) * e;
            r.leftLeg.rotation.x = -0.82 + (-0.16 - -0.82) * e;
            r.rightLeg.rotation.x = 0.66 + (0.16 - 0.66) * e;
            lShX = -1.16 + (-0.54 - -1.16) * e;
            lShZ = 0.34 + (0.24 - 0.34) * e;
            rShX = -1.06 + (-0.48 - -1.06) * e;
            rShZ = -0.34 + (-0.22 - -0.34) * e;
          } else {
            const p = Math.min(1, (u - 0.74) / 0.26);
            const e = p * p * (3 - 2 * p);
            bodyY = 0.88 + (0.92 - 0.88) * e;
            r.body.rotation.x = 0;
            torsoX = 0.14 * (1 - e);
            r.head.rotation.x = 0.06 * (1 - e);
            r.leftLeg.rotation.x = -0.16 * (1 - e);
            r.rightLeg.rotation.x = 0.16 * (1 - e);
            lShX = -0.54 + (-0.38 - -0.54) * e;
            lShZ = 0.24 + (0.20 - 0.24) * e;
            rShX = -0.48 + (-0.35 - -0.48) * e;
            rShZ = -0.22 + (-0.18 - -0.22) * e;
          }
        }
      } else if (t < 1.54) {
        // Suspended helplessly in Ashval's left gauntlet, legs & arms struggling!
        const flail = Math.sin(t * 22);
        bodyY = 0.92;
        torsoX = -0.25 + flail * 0.08;
        torsoY = flail * 0.14;
        r.leftLeg.rotation.x = 0.35 + flail * 0.38;
        r.rightLeg.rotation.x = 0.35 - flail * 0.38;
        lShX = -0.8 + flail * 0.25;
        lShZ = 0.75;
        rShX = -0.8 - flail * 0.25;
        rShZ = -0.75;
      } else if (t < 2.04) {
        // Hurled head-over-heels backwards through the air!
        const f = (t - 1.54) / 0.50;
        bodyY = 0.85;
        r.body.rotation.x = -f * Math.PI * 1.55;
        r.leftLeg.rotation.x = 0.7;
        r.rightLeg.rotation.x = -0.4;
        lShX = -1.6;
        lShZ = 1.0;
        rShX = -1.4;
        rShZ = -1.0;
      } else if (t < 2.28) {
        // Crashed flat & skidding along the stone floor!
        bodyY = 0.34;
        r.body.rotation.x = -Math.PI / 2 + 0.16;
        lShZ = 0.95;
        rShZ = -0.95;
      } else {
        // Deliberate weighted 3-stage armored get-up off the arena flagstones (1.30s after skid stops at t=2.28s)!
        const u = Math.min(1, (t - 2.28) / 1.30);
        if (u < 0.35) {
          const p = u / 0.35;
          const e = p * p * (3 - 2 * p);
          bodyY = 0.34 + (0.56 - 0.34) * e;
          r.body.rotation.x = (-Math.PI / 2 + 0.16) * (1 - e) + -0.34 * e;
          torsoX = 0.54 * e;
          r.head.rotation.x = 0.26 * e;
          r.leftLeg.rotation.x = -0.82 * e;
          r.rightLeg.rotation.x = 0.66 * e;
          lShX = -0.38 + (-1.16 - -0.38) * e;
          lShZ = 0.95 + (0.34 - 0.95) * e;
          rShX = -0.35 + (-1.06 - -0.35) * e;
          rShZ = -0.95 + (-0.34 - -0.95) * e;
        } else if (u < 0.74) {
          const p = (u - 0.35) / 0.39;
          const e = p * p * (3 - 2 * p);
          bodyY = 0.56 + (0.88 - 0.56) * e;
          r.body.rotation.x = -0.34 * (1 - e);
          torsoX = 0.54 + (0.14 - 0.54) * e;
          r.head.rotation.x = 0.26 + (0.06 - 0.26) * e;
          r.leftLeg.rotation.x = -0.82 + (-0.16 - -0.82) * e;
          r.rightLeg.rotation.x = 0.66 + (0.16 - 0.66) * e;
          lShX = -1.16 + (-0.54 - -1.16) * e;
          lShZ = 0.34 + (0.24 - 0.34) * e;
          rShX = -1.06 + (-0.48 - -1.06) * e;
          rShZ = -0.34 + (-0.22 - -0.34) * e;
        } else {
          const p = Math.min(1, (u - 0.74) / 0.26);
          const e = p * p * (3 - 2 * p);
          bodyY = 0.88 + (0.92 - 0.88) * e;
          r.body.rotation.x = 0;
          torsoX = 0.14 * (1 - e);
          r.head.rotation.x = 0.06 * (1 - e);
          r.leftLeg.rotation.x = -0.16 * (1 - e);
          r.rightLeg.rotation.x = 0.16 * (1 - e);
          lShX = -0.54 + (-0.38 - -0.54) * e;
          lShZ = 0.24 + (0.20 - 0.24) * e;
          rShX = -0.48 + (-0.35 - -0.48) * e;
          rShZ = -0.22 + (-0.18 - -0.22) * e;
        }
      }
    }

    const target = {
      bodyY,
      torsoX,
      torsoY,
      rShX,
      rShY,
      rShZ,
      swX,
      swY,
      swZ,
      lShX,
      lShY,
      lShZ,
      shRotX,
      shRotY,
      shRotZ,
      leftLegX: r.leftLeg.rotation.x,
      rightLegX: r.rightLeg.rotation.x,
    };
    const targetCapeX = r.capePivot.rotation.x;

    // Apply smooth pose crossfading across combo transitions & state changes!
    if (this.state === 'ROLL' || this.state === 'CRITICAL' || this.state === 'GRABBED') {
      Object.assign(this.curPose, target);
    } else if (this.blendTimer < this.blendDuration) {
      this.blendTimer = Math.min(this.blendDuration, this.blendTimer + dt);
      const u = this.blendTimer / this.blendDuration;
      const alpha = u * u * (3 - 2 * u); // smoothstep crossfade
      for (const k in target) {
        this.curPose[k] = this.blendFrom[k] + (target[k] - this.blendFrom[k]) * alpha;
      }
      if (this.rollExitRotX !== 0) {
        r.body.rotation.x = this.rollExitRotX * (1 - alpha);
      }
    } else if (this.state === 'IDLE') {
      this.rollExitRotX = 0;
      // Smooth continuous damping in IDLE (e.g. raising/lowering shield or sprinting)
      const damp = 1 - Math.exp(-16 * dt);
      for (const k in target) {
        this.curPose[k] += (target[k] - this.curPose[k]) * damp;
      }
    } else {
      this.rollExitRotX = 0;
      Object.assign(this.curPose, target);
    }

    const p = this.curPose;
    r.body.position.y = p.bodyY;
    r.torso.rotation.set(p.torsoX, p.torsoY, 0);
    r.rightShoulder.rotation.set(p.rShX, p.rShY, p.rShZ);
    r.swordPivot.rotation.set(p.swX, p.swY, p.swZ);
    r.leftShoulder.rotation.set(p.lShX, p.lShY, p.lShZ);
    r.shieldPivot.rotation.set(p.shRotX, p.shRotY, p.shRotZ);
    r.leftLeg.rotation.x = p.leftLegX;
    r.rightLeg.rotation.x = p.rightLegX;
    if (dt > 0) {
      const capeDamp = 1 - Math.exp(-15 * dt);
      this._capeX += (targetCapeX - this._capeX) * capeDamp;
    }
    r.capePivot.rotation.x = this._capeX;
    if (this.state !== 'CRITICAL') {
      r.body.position.z = 0;
    }
    if (this.state !== 'HEAL' && this.state !== 'GUARD_BREAK' && this.state !== 'GRABBED') {
      r.head.rotation.x = 0;
    }
  }
}
