import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

function smoothstep(p) {
  const c = Math.max(0, Math.min(1, p));
  return c * c * (3 - 2 * c);
}

/**
 * Boss #2 AI & State Machine: Veyra, Pale Duelist of the Moon (蒼白劍姬・薇拉).
 * Agile twin-blade fencer wielding a long silver Rapier + curved Moonlit Dagger.
 * Phase 1: Rhythmic 3-hit fencing flurry, sidestep mist-feint lunge, delayed cross-blade rend, blossom crystal ring.
 * Phase 2 (<55% HP): Pale Moon Awakening — faster combos (4-hit cross finisher), moonlight crescent waves, cyan afterimage dashes.
 */
export class VeyraController {
  constructor(rig, vfx, sound, trail) {
    this.rig = rig;
    this.vfx = vfx;
    this.sound = sound;
    this.trail = trail;

    this.baseMaxHp = 1550;
    this.hpMultiplier = 1.0;
    this.maxHp = this.baseMaxHp;
    this.maxPoise = 85;
    this.reset();
  }

  setHpMultiplier(mult = 1.0) {
    this.hpMultiplier = Math.max(0.5, Number(mult) || 1.0);
    this.maxHp = Math.round(this.baseMaxHp * this.hpMultiplier);
  }

  reset() {
    this.hp = this.maxHp;
    this.poise = 0;
    this.poiseDecayDelay = 0;
    this.phase = 1;

    this.state = 'NEUTRAL'; // NEUTRAL | ATTACK | FLINCH | PHASE_TRANSITION | STAGGERED | CRITICAL_VICTIM | CRITICAL_RECOVER | DEAD
    this.stateTimer = 0;
    this.attackCooldown = 0.95;
    this.strafeDir = 1;
    this.strafeTimer = 1.6;
    this.dashDir = 1;
    this.flinchCount = 0;
    this.flinchResetTimer = 0;
    this.transitionType = 'threshold';
    this.transitionDuration = 3.35;
    this.isReviving = false;
    this.maxPhases = 2;
    this.pendingThresholdAfterStandup = false;

    this.currentAttack = null;
    this.attackTimer = 0;
    this.swingFlags = {};
    this.staggerFromParry = false;
    this.deathKneeDone = false;
    this.deathFallDone = false;

    this.pos = this.rig.root.position;
    this.pos.set(0, 0, -6.5);
    this.yaw = 0;
    this.rig.root.rotation.set(0, this.yaw, 0);
    this.rig.root.visible = true;
    this.walkCycle = 0;

    this.rig.bladeCoreMat.emissiveIntensity = 0.35;
    this.rig.emberMat.emissiveIntensity = 1.7;
    this._capeX = 0.22;
    this.rig.bladeLight.intensity = 0;
    this.rig.daggerLight.intensity = 0;
    this.rig.critSigilMat.opacity = 0;
    this.rig.parryGlintMat.opacity = 0;
    if (this.rig.phase2Visuals) this.rig.phase2Visuals.visible = false;
    if (this.rig.p2BladeAura) this.rig.p2BladeAura.visible = false;
    if (this.rig.p2OffhandAura) this.rig.p2OffhandAura.visible = false;
    if (this.rig.applyArmorPhase) this.rig.applyArmorPhase(1);
    this.rig.root.scale.setScalar(1.0);
    for (const m of this.rig.armorMaterials) {
      if (m.transparent) {
        m.transparent = false;
        m.depthWrite = true;
        m.needsUpdate = true;
      }
      m.opacity = 1.0;
    }
    this._animatePose(0);
    this.rig.root.updateMatrixWorld(true);
    this.trail.setColor(0xdbf0ff, 0.44);
    this.trail.clear();
  }

  takeDamage(amount, poiseDamage, callbacks, { preventLethal = false } = {}) {
    if (this.state === 'DEAD') return 0;

    if (this.state === 'PHASE_TRANSITION') {
      const mitigated = Math.max(1, Math.round(amount * 0.25));
      this.hp = Math.max(1, this.hp - mitigated);
      return mitigated;
    }

    const minHp = preventLethal || this.phase === 1 ? 1 : 0;
    this.hp = Math.max(minHp, this.hp - amount);
    if (this.hp <= 0) {
      this._die(callbacks);
      return amount;
    }

    if (
      this.phase === 1 &&
      this.hp <= this.maxHp * 0.55 &&
      this.state !== 'CRITICAL_VICTIM' &&
      this.state !== 'CRITICAL_RECOVER'
    ) {
      this._startPhase2(callbacks);
      return amount;
    }

    if (
      this.state !== 'STAGGERED' &&
      this.state !== 'CRITICAL_VICTIM' &&
      this.state !== 'CRITICAL_RECOVER' &&
      this.state !== 'PHASE_TRANSITION'
    ) {
      this.poise = Math.min(this.maxPoise, this.poise + poiseDamage);
      this.poiseDecayDelay = 4.2;
      if (this.poise >= this.maxPoise) {
        this.triggerStagger(false, callbacks);
        return amount;
      }
      // Veyra is an agile non-hyper-armor duelist! Only signature/evasive moves have hyper-armor;
      // after 2 consecutive flinches she mist-dashes out into SIDESTEP_FEINT!
      const hasHyperArmor =
        this.state === 'ATTACK' &&
        (this.currentAttack === 'SIDESTEP_FEINT' ||
          this.currentAttack === 'DELAYED_CROSS_REND' ||
          this.currentAttack === 'BLOSSOM_NOVA' ||
          this.currentAttack === 'MOONBEAM_ARC' ||
          this.currentAttack === 'BACKFLIP_DART');
      if (!hasHyperArmor) {
        this.flinchCount += 1;
        this.flinchResetTimer = 1.65;
        if (this.flinchCount > 2) {
          this.flinchCount = 0;
          this.state = 'ATTACK';
          this.currentAttack = 'SIDESTEP_FEINT';
          this.attackTimer = 0;
          this.swingFlags = {};
          this.dashDir = Math.random() < 0.5 ? 1 : -1;
        } else {
          this.state = 'FLINCH';
          this.stateTimer = 0;
          this.currentAttack = null;
          this.swingFlags = {};
          this.rig.parryGlintMat.opacity = 0;
        }
      }
    }
    return amount;
  }

  triggerStagger(fromParry, callbacks) {
    if (this.state === 'DEAD') return;
    this.state = 'STAGGERED';
    this.stateTimer = 0;
    this.poise = this.maxPoise;
    this.staggerFromParry = Boolean(fromParry);
    this.currentAttack = null;
    this.rig.parryGlintMat.opacity = 0;

    if (fromParry) {
      const bladePos = new THREE.Vector3();
      this.rig.swordBase.getWorldPosition(bladePos);
      this.vfx.spawnBurst(bladePos, { count: 28, color: 0xe6f8ff, speed: 11, life: 0.48, size: 1.1, upBias: 4.5 });
      this.sound.playStagger(true);
    } else {
      this.sound.playStagger(false);
      this.vfx.spawnRing(this.pos, { color: 0xaadfff, startScale: 0.45, endScale: 4.8, life: 0.45 });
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
    if (this.hp <= 0) {
      this._die(callbacks);
      return;
    }
    this.pendingThresholdAfterStandup = this.phase === 1 && this.hp <= this.maxHp * 0.55;
    this.state = 'CRITICAL_RECOVER';
    this.stateTimer = 0;
    this.swingFlags = {};
  }

  _startPhase2(callbacks) {
    this.phase = 2;
    this.state = 'PHASE_TRANSITION';
    this.stateTimer = 0;
    this.transitionType = 'threshold';
    this.transitionDuration = 3.35;
    this.currentAttack = null;
    this.swingFlags = {};
    this.poise = 0;
    this.rig.parryGlintMat.opacity = 0;
    this.rig.critSigilMat.opacity = 0;
    this.sound.playPhaseTransition();
    if (callbacks.onPhaseChange) callbacks.onPhaseChange(2);
    else if (callbacks.onPhase2Start) callbacks.onPhase2Start();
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
    if (this.rig.p2BladeAura) this.rig.p2BladeAura.visible = false;
    if (this.rig.p2OffhandAura) this.rig.p2OffhandAura.visible = false;
    this.rig.bladeLight.intensity = 0;
    this.rig.daggerLight.intensity = 0;
    this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.5, 0)), {
      count: 34,
      color: 0xd9f2ff,
      speed: 5.2,
      life: 1.15,
      gravity: -2.0,
      size: 1.0,
      upBias: 2.8,
    });
    this.sound.playVictory();
    callbacks.onBossDeath();
  }

  update(dt, player, callbacks) {
    if (!(this.state === 'ATTACK' && this.currentAttack === 'BACKFLIP_DART') && this.pos.y > 0) {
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
      if (this.poiseDecayDelay > 0) {
        this.poiseDecayDelay -= dt;
      } else {
        this.poise = Math.max(0, this.poise - 12 * dt);
      }
    }

    // Phase 2 pale-moonlight blade aura (ignite right at eruption burst!)
    if (this.phase === 2 && !(this.state === 'PHASE_TRANSITION' && !this.swingFlags.burst)) {
      this.rig.bladeCoreMat.emissiveIntensity = 1.85 + Math.sin(performance.now() * 0.014) * 0.4;
      this.rig.bladeLight.intensity = 9 + Math.sin(performance.now() * 0.016) * 2.5;
      this.rig.daggerLight.intensity = 6 + Math.cos(performance.now() * 0.015) * 2.0;
      if (Math.random() < 0.25) {
        const tipPos = new THREE.Vector3();
        this.rig.swordTip.getWorldPosition(tipPos);
        this.vfx.spawnBurst(tipPos, { count: 1, color: 0x8be6ff, speed: 1.2, life: 0.3, gravity: -2.6, size: 0.58, upBias: 1.2 });
      }
    }

    this.stateTimer += dt;
    this.rig.parryGlintMat.opacity = 0;
    let emitTrail = false;

    const toPlayer = new THREE.Vector3().subVectors(player.pos, this.pos);
    toPlayer.y = 0;
    const dist = toPlayer.length();
    const targetYaw = Math.atan2(toPlayer.x, toPlayer.z);

    if (this.state === 'NEUTRAL') {
      this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 8.5));
      this.attackCooldown -= dt;
      this.strafeTimer -= dt;
      if (this.strafeTimer <= 0) {
        this.strafeDir *= -1;
        this.strafeTimer = 1.1 + Math.random() * 1.2;
      }

      // Nimble fencer footwork: circles faster than Ashval!
      const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const moveSpeed = this.phase === 2 ? 5.2 : 4.4;

      if (dist > 4.6) {
        this.pos.addScaledVector(fwd, moveSpeed * dt);
        this.walkCycle += dt * 9.5;
      } else if (dist < 2.2) {
        this.pos.addScaledVector(right, this.strafeDir * 3.4 * dt);
        this.pos.addScaledVector(fwd, -1.1 * dt);
        this.walkCycle += dt * 7.5;
      } else {
        this.pos.addScaledVector(right, this.strafeDir * 3.6 * dt);
        this.pos.addScaledVector(fwd, 0.5 * dt);
        this.walkCycle += dt * 8.0;
      }

      if (this.attackCooldown <= 0 && player.state !== 'DEAD') {
        this._pickAttack(dist, player);
      }
    } else if (this.state === 'FLINCH') {
      const back = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
      if (this.stateTimer < 0.22) {
        this.pos.addScaledVector(back, 3.6 * (1 - this.stateTimer / 0.22) * dt);
      }
      if (this.stateTimer >= 0.40) {
        this.state = 'NEUTRAL';
        this.attackCooldown = Math.min(this.attackCooldown, 0.32);
      }
    } else if (this.state === 'ATTACK') {
      emitTrail = this._updateAttack(dt, player, dist, targetYaw, callbacks);
    } else if (this.state === 'CRITICAL_RECOVER') {
      const t = this.stateTimer;
      if (t < 0.34) {
        const back = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        this.pos.addScaledVector(back, 7.8 * (1 - t / 0.34) * dt);
      }
      if (!this.swingFlags.riseDust && t >= 0.38) {
        this.swingFlags.riseDust = true;
        this.sound.playRoll();
        this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), {
          count: 10,
          color: 0xd9f2ff,
          speed: 3.2,
          life: 0.40,
          size: 0.75,
          upBias: 1.4,
        });
      }
      if (t >= 0.72) {
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 6));
      }
      if (t >= 1.22) {
        const shouldShift = this.pendingThresholdAfterStandup || (this.phase === 1 && this.hp <= this.maxHp * 0.55);
        this.pendingThresholdAfterStandup = false;
        if (shouldShift) {
          this._startPhase2(callbacks);
        } else {
          this.state = 'NEUTRAL';
          this.attackCooldown = 0.45;
        }
      }
    } else if (this.state === 'PHASE_TRANSITION') {
      const t = this.stateTimer;
      this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 5));
      if (t < 1.45) {
        if (!this.swingFlags.warn1 && t >= 0.18) {
          this.swingFlags.warn1 = true;
          this.vfx.spawnRing(this.pos, { color: 0x70dcff, startScale: 4.8, endScale: 0.55, life: 0.6 });
        }
        if (!this.swingFlags.warn2 && t >= 0.85) {
          this.swingFlags.warn2 = true;
          this.vfx.spawnRing(this.pos, { color: 0x70dcff, startScale: 0.45, endScale: 5.4, life: 0.55 });
          callbacks.onCameraShake(0.22);
        }
        if (Math.random() < 0.6) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 1.4 + Math.random() * 1.8;
          this.vfx.spawnBurst(
            this.pos.clone().add(new THREE.Vector3(Math.cos(ang) * rad, 0.35 + Math.random() * 1.4, Math.sin(ang) * rad)),
            { count: 1, color: 0xa8e8ff, speed: 3.0, life: 0.42, gravity: -2.4, size: 0.78, upBias: 2.3 }
          );
        }
      }
      if (!this.swingFlags.burst && t >= 1.45) {
        this.swingFlags.burst = true;
        this.sound.playGroundSlam(true);
        if (this.rig.phase2Visuals) this.rig.phase2Visuals.visible = true;
        if (this.rig.p2BladeAura) this.rig.p2BladeAura.visible = true;
        if (this.rig.p2OffhandAura) this.rig.p2OffhandAura.visible = true;
        if (this.rig.applyArmorPhase) this.rig.applyArmorPhase(2);
        this.rig.root.scale.setScalar(1.06);
        this.trail.setColor(0x7be0ff, 0.66);
        this.vfx.spawnRing(this.pos, { color: 0x70dcff, startScale: 0.5, endScale: 9.8, life: 0.64 });
        this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), {
          count: 48,
          color: 0xa8e8ff,
          speed: 11.0,
          life: 0.76,
          gravity: 3,
          size: 1.25,
          upBias: 4.8,
        });
        callbacks.onCameraShake(0.58);
        if (dist < 6.2) {
          player.receiveBossAttack(
            { damage: 190, staminaDrain: 40, parryable: false, fire: false, knockback: 4.2 },
            this,
            callbacks
          );
        }
      }
      if (!this.swingFlags.burst2 && t >= 1.98) {
        this.swingFlags.burst2 = true;
        this.vfx.spawnRing(this.pos, { color: 0xd9f5ff, startScale: 0.45, endScale: 6.5, life: 0.48 });
        callbacks.onCameraShake(0.28);
      }
      if (t >= this.transitionDuration) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.48;
      }
    } else if (this.state === 'STAGGERED') {
      if (this.staggerFromParry && this.stateTimer < 0.34) {
        emitTrail = true;
        const back = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        this.pos.addScaledVector(back, 2.5 * (1 - this.stateTimer / 0.34) * dt);
      }

      const sigilFade = this.staggerFromParry
        ? Math.min(1, Math.max(0, (this.stateTimer - 0.30) / 0.24))
        : Math.min(1, this.stateTimer / 0.2);
      const pulse = (0.65 + Math.sin(this.stateTimer * 12) * 0.35) * sigilFade;
      this.rig.critSigilMat.opacity = pulse;
      this.rig.critSigil.rotation.y += dt * 3.8;
      this.rig.critRing.scale.setScalar(0.95 + pulse * 0.25);

      const staggerDur = this.staggerFromParry ? 4.0 : 3.5;
      if (this.stateTimer >= staggerDur) {
        this.state = 'NEUTRAL';
        this.poise = 0;
        this.staggerFromParry = false;
        this.rig.critSigilMat.opacity = 0;
        this.attackCooldown = 0.6;
      }
    }

    const rLen = Math.hypot(this.pos.x, this.pos.z);
    if (rLen > ARENA_RADIUS - 1.0) {
      const scale = (ARENA_RADIUS - 1.0) / rLen;
      this.pos.x *= scale;
      this.pos.z *= scale;
    }

    this.rig.root.rotation.y = this.yaw;
    this._animatePose(dt);
    this.trail.update(this.rig.swordBase, this.rig.swordTip, emitTrail);
  }

  _pickAttack(dist, player) {
    this.state = 'ATTACK';
    this.attackTimer = 0;
    this.swingFlags = {};
    this.dashDir = Math.random() < 0.5 ? 1 : -1;

    const p2 = this.phase === 2;
    const roll = Math.random();

    // Punish Estus healing with lightning-fast sidestep lunge or moonbeam wave!
    if (player.state === 'HEAL' && dist > 3.8) {
      this.currentAttack = p2 && roll < 0.5 ? 'MOONBEAM_ARC' : 'SIDESTEP_FEINT';
      return;
    }

    if (dist > 6.5) {
      if (p2 && roll < 0.44) this.currentAttack = 'MOONBEAM_ARC';
      else if (roll < 0.72) this.currentAttack = 'BACKFLIP_DART';
      else this.currentAttack = 'SIDESTEP_FEINT';
    } else if (dist > 3.8) {
      if (roll < 0.28) this.currentAttack = 'SIDESTEP_FEINT';
      else if (roll < 0.50) this.currentAttack = 'DELAYED_CROSS_REND';
      else if (roll < 0.72) this.currentAttack = 'CRESCENT_WALTZ';
      else if (p2 && roll < 0.88) this.currentAttack = 'MOONBEAM_ARC';
      else this.currentAttack = 'RAPIER_FLURRY';
    } else {
      if (roll < 0.24) this.currentAttack = 'RAPIER_FLURRY';
      else if (roll < 0.44) this.currentAttack = 'CRESCENT_WALTZ';
      else if (roll < 0.62) this.currentAttack = 'DELAYED_CROSS_REND';
      else if (roll < 0.76) this.currentAttack = 'SIDESTEP_FEINT';
      else if (roll < 0.89) this.currentAttack = 'BACKFLIP_DART';
      else this.currentAttack = 'BLOSSOM_NOVA';
    }
  }

  _showParryGlint(intensity, danger = false) {
    this.rig.parryGlintMat.color.setHex(danger ? 0xff3b52 : 0xffe488);
    this.rig.parryGlintMat.opacity = Math.min(1, intensity);
    this.rig.parryGlint.scale.setScalar(0.75 + intensity * 0.7);
    this.rig.parryGlint.rotation.z += 0.28;
  }

  _tryBladeSegmentHit(
    player,
    { useDagger = false, radius = 0.78, damage, staminaDrain, parryable = true, knockback = 2.0, frost = 0 },
    callbacks,
    dt = 0
  ) {
    const baseObj = useDagger ? this.rig.daggerBase : this.rig.swordBase;
    const tipObj = useDagger ? this.rig.daggerTip : this.rig.swordTip;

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
      if (closestY > 2.35) return false;
      const dist = Math.hypot(player.pos.x - (a.x + u * vx), player.pos.z - (a.z + u * vz));
      return dist <= radius;
    };

    let hit = false;
    if (dt > 0.02) {
      hit = sampleAt(Math.max(0, this.attackTimer - dt * 0.5));
    }
    if (!hit) hit = sampleAt(this.attackTimer);
    if (!hit) return false;

    const result = player.receiveBossAttack(
      { damage, staminaDrain, parryable, fire: false, knockback, frost },
      this,
      callbacks
    );
    if (result === 'PARRIED') {
      this.triggerStagger(true, callbacks);
    }
    return true;
  }

  _updateAttack(dt, player, dist, targetYaw, callbacks) {
    this.attackTimer += dt;
    const t = this.attackTimer;
    const p2 = this.phase === 2;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    let trail = false;

    // 1. RAPIER_FLURRY — Graceful rhythmic fencing combo (3 hits P1, 4th cross-cleave in P2!)
    if (this.currentAttack === 'RAPIER_FLURRY') {
      // Hit 1: Swift right-hand diagonal rapier slash (0.46 -> 0.66s)
      if (t < 0.42) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.28 && t < 0.52) this._showParryGlint((t - 0.28) / 0.24);
      if (t >= 0.46 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playSwing(false, p2);
      }
      if (t >= 0.46 && t <= 0.66) {
        trail = true;
        this.pos.addScaledVector(fwd, 4.8 * dt);
        if (t >= 0.49 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.84, damage: p2 ? 155 : 130, staminaDrain: 24, parryable: true, frost: p2 ? 22 : 0 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }

      // Hit 2: Reverse offhand Moonlit Dagger cross-cut (0.94 -> 1.14s)
      if (t > 0.68 && t < 0.90) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.78 && t < 1.00) this._showParryGlint((t - 0.78) / 0.22);
      if (t >= 0.94 && !this.swingFlags.s2) {
        this.swingFlags.s2 = true;
        this.sound.playSwing(false, false);
      }
      if (t >= 0.94 && t <= 1.14) {
        this.pos.addScaledVector(fwd, 5.2 * dt);
        if (t >= 0.97 && !this.swingFlags.h2) {
          if (this._tryBladeSegmentHit(player, { useDagger: true, radius: 0.86, damage: p2 ? 145 : 120, staminaDrain: 22, parryable: true, frost: p2 ? 22 : 0 }, callbacks, dt)) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }

      // Hit 3: Stepping horizontal chest-height rapier thrust (1.50 -> 1.76s)
      if (t > 1.16 && t < 1.46) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
      if (t >= 1.32 && t < 1.58) this._showParryGlint((t - 1.32) / 0.26);
      if (t >= 1.50 && !this.swingFlags.s3) {
        this.swingFlags.s3 = true;
        this.sound.playSwing(true, p2);
      }
      if (t >= 1.50 && t <= 1.76) {
        trail = true;
        this.pos.addScaledVector(fwd, 13.5 * dt);
        if (t >= 1.55 && !this.swingFlags.h3) {
          if (this._tryBladeSegmentHit(player, { radius: 0.64, damage: p2 ? 210 : 175, staminaDrain: 32, parryable: true, knockback: 2.8, frost: p2 ? 30 : 0 }, callbacks, dt)) {
            this.swingFlags.h3 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }

      const endTime = 2.38;
      if (t >= endTime) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.55 : 0.78;
      }
    }

    // 2. SIDESTEP_FEINT — Pale-mist lateral glide -> coiled poise -> lightning horizontal rapier lunge!
    else if (this.currentAttack === 'SIDESTEP_FEINT') {
      if (t < 0.40) {
        // Rapid graceful sidestep glide around player!
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 14);
        const glideSpeed = p2 ? 12.8 : 11.0;
        this.pos.addScaledVector(right, this.dashDir * glideSpeed * dt);
        if (!this.swingFlags.dashSfx) {
          this.swingFlags.dashSfx = true;
          this.sound.playRoll();
        }
        if (Math.random() < 0.72) {
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), {
            count: 2,
            color: p2 ? 0x7be4ff : 0xd9eeff,
            speed: 1.6,
            life: 0.30,
            gravity: 0,
            size: 0.85,
            upBias: 0.3,
          });
        }
      } else if (t < 0.84) {
        // Brief poised fencing feint with clear gold parry glint
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 12);
        if (t >= 0.56) this._showParryGlint((t - 0.56) / 0.28);
      } else if (t <= 1.14) {
        trail = true;
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playSwing(true, p2);
        }
        this.pos.addScaledVector(fwd, (p2 ? 20.5 : 18.0) * dt);
        if (t >= 0.89 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.62, damage: p2 ? 225 : 190, staminaDrain: 34, parryable: true, knockback: 3.0, frost: p2 ? 32 : 0 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.78) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.55 : 0.78;
      }
    }

    // 3. DELAYED_CROSS_REND — X-crossed twin blades delayed feint -> wide scissor cleave!
    else if (this.currentAttack === 'DELAYED_CROSS_REND') {
      if (t < 0.80) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
      if (t >= 0.66 && t < 0.94) this._showParryGlint((t - 0.66) / 0.28);
      if (t >= 0.86 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 0.86 && t <= 1.12) {
        trail = true;
        this.pos.addScaledVector(fwd, 10.5 * dt);
        if (t >= 0.90 && !this.swingFlags.h1) {
          const hitR = this._tryBladeSegmentHit(player, { radius: 0.88, damage: p2 ? 245 : 210, staminaDrain: 38, parryable: true, knockback: 3.2, frost: p2 ? 34 : 0 }, callbacks, dt);
          const hitL = !hitR && this._tryBladeSegmentHit(player, { useDagger: true, radius: 0.88, damage: p2 ? 245 : 210, staminaDrain: 38, parryable: true, knockback: 3.2, frost: p2 ? 34 : 0 }, callbacks, dt);
          if (hitR || hitL) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.88) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.6 : 0.82;
      }
    }

    // 4. BLOSSOM_NOVA — Unparryable (red glint!) graceful hop-back + plunging rapier blooming a 360° Moonlit Crystal Spire Ring!
    else if (this.currentAttack === 'BLOSSOM_NOVA') {
      if (t < 0.44) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
        if (dist < 3.0) {
          this.pos.addScaledVector(fwd, -3.2 * dt);
        }
        if (t >= 0.16) this._showParryGlint((t - 0.16) / 0.28, true);
      } else if (t < 0.72) {
        if (t < 0.58) this._showParryGlint(1.0, true);
        if (!this.swingFlags.s1 && t >= 0.52) {
          this.swingFlags.s1 = true;
          this.sound.playSwing(true, true);
        }
        if (!this.swingFlags.bloom && t >= 0.62) {
          this.swingFlags.bloom = true;
          this.vfx.spawnFlameWall(this.pos, fwd, {
            phase2: p2,
            damage: p2 ? 240 : 205,
            frost: p2 ? 34 : 0,
            arenaRadius: ARENA_RADIUS - 0.9,
            ringMode: true,
            arcRadius: 2.95,
            fissureColor: p2 ? 0x9b6bff : 0xc052ff,
            outerColor: p2 ? 0x6ecbff : 0xb35eff,
            innerColor: 0xecfbff,
            lightColor: p2 ? 0x70d8ff : 0xb566ff,
          });
          callbacks.onCameraShake(0.28);
        }
      }
      if (t >= 2.02) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.98 : 1.24;
      }
    }

    // 5. MOONBEAM_ARC (Phase 2) — Wide sweeping crescent slash launching a blazing silver-cyan Moonlight Wave!
    else if (this.currentAttack === 'MOONBEAM_ARC') {
      if (t < 0.52) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.36 && t < 0.62) this._showParryGlint((t - 0.36) / 0.26);
      if (t >= 0.56 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 0.56 && t <= 0.80) {
        trail = true;
        const volley = (this.swingFlags.volley ??= { hit: false });
        if (t >= 0.59 && !volley.hit) {
          if (this._tryBladeSegmentHit(player, { radius: 0.86, damage: 200, staminaDrain: 34, parryable: true, frost: 30 }, callbacks, dt)) {
            volley.hit = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
        if (!this.swingFlags.wave && t >= 0.73) {
          this.swingFlags.wave = true;
          const spawnPos = this.pos.clone().addScaledVector(fwd, 2.0);
          this.vfx.spawnFireWave(spawnPos, fwd, 195, {
            outerColor: 0x5cc8ff,
            innerColor: 0xf0fbff,
            sparkColor: 0x8be4ff,
            speed: 16.0,
            frost: 30,
            volley,
          });
        }
      }
      if (t >= 1.48) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.62;
      }
    }

    // 6. CRESCENT_WALTZ — Balletic 3-Pirouette Ice-Moon Waltz (360° rising spin -> low reverse spin -> aerial grand jeté twirl -> deep arabesque lunge!)
    else if (this.currentAttack === 'CRESCENT_WALTZ') {
      const cuts = [
        { s: 0.44, e: 0.62, key: '1', dagger: false, dmg: p2 ? 140 : 115, spd: 6.8, kb: 1.2 },
        { s: 0.78, e: 0.96, key: '2', dagger: true, dmg: p2 ? 140 : 115, spd: 7.4, kb: 1.2 },
        { s: 1.12, e: 1.32, key: '3', dagger: false, dmg: p2 ? 160 : 135, spd: 8.2, kb: 1.4 },
        { s: 1.60, e: 1.86, key: '4', dagger: false, dmg: p2 ? 235 : 195, spd: 13.0, kb: 3.2 },
      ];
      // Flowing moonlit ribbon sparkles trailing her balletic pirouettes!
      if (t >= 0.22 && t <= 1.36 && Math.random() < 0.72) {
        const bladeTip = new THREE.Vector3();
        (t >= 0.62 && t < 0.98 ? this.rig.daggerTip : this.rig.swordTip).getWorldPosition(bladeTip);
        this.vfx.spawnBurst(bladeTip, {
          count: 1,
          color: p2 ? 0x7ce6ff : 0xe4f4ff,
          speed: 1.8,
          life: 0.34,
          gravity: -1.4,
          size: 0.72,
          upBias: 0.5,
        });
      }
      for (const c of cuts) {
        if (t > c.s - 0.24 && t < c.s - 0.02) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 12);
        if (t >= c.s - 0.18 && t < c.s + 0.06) this._showParryGlint((t - (c.s - 0.18)) / 0.24);
        if (t >= c.s && !this.swingFlags['s' + c.key]) {
          this.swingFlags['s' + c.key] = true;
          this.sound.playSwing(c.key === '4', p2);
        }
        if (t >= c.s && t <= c.e) {
          trail = !c.dagger;
          this.pos.addScaledVector(fwd, c.spd * dt);
          if (t >= c.s + 0.03 && !this.swingFlags['h' + c.key]) {
            if (
              this._tryBladeSegmentHit(
                player,
                {
                  useDagger: c.dagger,
                  radius: 0.96,
                  damage: c.dmg,
                  staminaDrain: 24,
                  parryable: true,
                  knockback: c.kb,
                  frost: p2 ? (c.key === '4' ? 30 : 20) : 0,
                },
                callbacks,
                dt
              )
            ) {
              this.swingFlags['h' + c.key] = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
      }
      if (t >= 2.84) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.95 : 1.22;
      }
    }

    // 7. BACKFLIP_DART — Acrobat backflip vault firing two staggered aimed silver-cyan crescent moon blades!
    else if (this.currentAttack === 'BACKFLIP_DART') {
      this.yaw = lerpAngle(this.yaw, targetYaw, dt * 12);
      if (t < 0.44) {
        const p = t / 0.44;
        this.pos.y = Math.sin(p * Math.PI) * 2.35;
        if (dist < 4.8) this.pos.addScaledVector(fwd, -8.5 * dt);
        if (!this.swingFlags.flip) {
          this.swingFlags.flip = true;
          this.sound.playRoll();
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), { count: 16, color: 0x9ce8ff, speed: 5.0, life: 0.38, size: 0.85 });
        }
      } else {
        this.pos.y = 0;
      }
      if (t >= 0.36 && t < 0.54) this._showParryGlint((t - 0.36) / 0.18, true);
      if (!this.swingFlags.d1 && t >= 0.54) {
        this.swingFlags.d1 = true;
        this.sound.playSwing(false, true);
        const aim = new THREE.Vector3().subVectors(player.pos, this.pos);
        aim.y = 0;
        if (aim.lengthSq() > 0.01) aim.normalize();
        else aim.copy(fwd);
        this.vfx.spawnFireWave(this.pos.clone().addScaledVector(aim, 1.5), aim, p2 ? 165 : 140, {
          outerColor: 0x70dcff,
          innerColor: 0xf4fcff,
          sparkColor: 0xb8f0ff,
          speed: 18.2,
          frost: p2 ? 24 : 0,
        });
      }
      if (!this.swingFlags.d2 && t >= 1.24) {
        this.swingFlags.d2 = true;
        this.sound.playSwing(true, true);
        const aim = new THREE.Vector3().subVectors(player.pos, this.pos);
        aim.y = 0;
        if (aim.lengthSq() > 0.01) aim.normalize();
        else aim.copy(fwd);
        this.vfx.spawnFireWave(this.pos.clone().addScaledVector(aim, 1.5), aim, p2 ? 180 : 150, {
          outerColor: 0x9b70ff,
          innerColor: 0xf4fcff,
          sparkColor: 0xc8b2ff,
          speed: 19.0,
          frost: p2 ? 24 : 0,
        });
      }
      if (t >= 2.20) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.85 : 1.08;
      }
    }

    return trail;
  }

  _animateDeath(dt) {
    const r = this.rig;
    const t = this.stateTimer;

    // 3-Stage Graceful Pale Duelist Death:
    // Stage 1 (0 -> 0.70s): Plants silver rapier into marble, drops onto one knee clutching chest
    // Stage 2 (0.70 -> 1.30s): Bows feathered mask weakly as icy-cyan eyes & blades extinguish
    // Stage 3 (1.30 -> 2.80s): Collapses lightly sideways and dissolves into rising silver-white petals!
    if (t < 0.70) {
      const p = t / 0.70;
      const e = p * p * (3 - 2 * p);
      r.body.position.y = 1.30 + (0.88 - 1.30) * e;
      r.body.rotation.set(0, 0, 0);
      r.torso.rotation.set(0.26 * e, -0.16 * e, 0);
      r.head.rotation.set(0.32 * e, 0, 0);
      r.leftLeg.rotation.x = -0.80 * e;
      r.rightLeg.rotation.x = 0.88 * e;
      r.rightShoulder.rotation.set(-0.52 * e, 0.20 * e, -0.32 * e);
      r.swordPivot.rotation.set(1.18 * e, 0, 0);
      r.leftShoulder.rotation.set(-1.05 * e, -0.52 * e, -0.25 * e);
      r.daggerPivot.rotation.set(0.65 * e, 0, 0);

      if (!this.deathKneeDone && t >= 0.58) {
        this.deathKneeDone = true;
        this.sound.playRoll();
      }
    } else if (t < 1.30) {
      const p = (t - 0.70) / 0.60;
      const e = p * (2 - p);
      r.body.position.y = 0.88;
      r.torso.rotation.set(0.26 - 0.08 * e, -0.16, 0.06 * e);
      r.head.rotation.set(0.32 - 0.48 * e, 0.08 * e, 0);
      r.emberMat.emissiveIntensity = Math.max(0, 1.7 * (1 - p));
      r.bladeCoreMat.emissiveIntensity = Math.max(0, r.bladeCoreMat.emissiveIntensity * (1 - dt * 3.5));
    } else {
      const p = Math.min(1, (t - 1.30) / 0.75);
      const e = p * p * (3 - 2 * p);
      r.body.position.y = 0.88 + (0.36 - 0.88) * e;
      r.body.rotation.set(0.20 * e, 0, 0.56 * e);
      r.torso.rotation.set(0.18 + 0.72 * e, -0.16 + 0.30 * e, 0.06 + 0.36 * e);
      r.head.rotation.set(-0.16 + 0.64 * e, 0.08 * (1 - e), 0.22 * e);
      r.leftLeg.rotation.x = -0.80 + 0.42 * e;
      r.rightLeg.rotation.x = 0.88 - 0.46 * e;
      r.rightShoulder.rotation.set(-0.52 + 0.32 * e, 0.20 * (1 - e), -0.32 - 0.70 * e);
      r.swordPivot.rotation.set(1.18 - 0.45 * e, 0, -0.32 * e);
      r.leftShoulder.rotation.set(-1.05 + 0.80 * e, -0.52 * (1 - e), -0.25 + 1.05 * e);
      r.emberMat.emissiveIntensity = 0;
      r.bladeCoreMat.emissiveIntensity = 0;
      if (!this.deathFallDone && t >= 1.85) {
        this.deathFallDone = true;
        this.sound.playRoll();
      }
    }

    if (t >= 0.85 && t <= 2.85 && Math.random() < 0.75) {
      const petalPos = this.pos.clone().add(
        new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.3 + Math.random() * 1.3, (Math.random() - 0.5) * 1.5)
      );
      this.vfx.spawnBurst(petalPos, {
        count: 2,
        color: Math.random() < 0.6 ? 0xe4f5ff : 0x7ed8ff,
        speed: 1.5,
        life: 1.2,
        gravity: -2.0,
        size: 0.8,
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
      if (opacity <= 0.01) {
        r.root.visible = false;
      }
    }
  }

  _animatePose(dt = 0) {
    const r = this.rig;
    r.body.position.y = 1.30;
    r.body.rotation.set(0, 0, 0);
    r.torso.rotation.set(0, 0, 0);
    r.head.rotation.set(0, 0, 0);
    if (this.state !== 'STAGGERED') {
      r.critSigilMat.opacity = 0;
    }

    // Poised balletic fencer neutral stance (angled silhouette, rapier poised forward, offhand dagger arched gracefully)
    let rShX = -0.52;
    let rShY = 0;
    let rShZ = -0.22;
    let swX = 0.42;
    let swY = 0;
    let swZ = 0;
    let lShX = -0.46;
    let lShY = 0;
    let lShZ = 0.42;
    let dgX = 0.36;
    let dgZ = 0.18;

    const legSwing = Math.sin(this.walkCycle) * 0.45;
    r.leftLeg.rotation.x = legSwing;
    r.rightLeg.rotation.x = -legSwing;
    r.capePivot.rotation.x = 0.22 + Math.abs(legSwing) * 0.42;
    if (this.state === 'NEUTRAL') {
      r.torso.rotation.y = -0.22;
      rShY = 0.12;
      lShY = -0.18;
    }

    if (this.state === 'FLINCH') {
      const p = this.stateTimer / 0.40;
      const e = p < 0.30 ? (p / 0.30) : Math.max(0, 1 - (p - 0.30) / 0.70);
      r.torso.rotation.x = -0.34 * e;
      r.torso.rotation.y = -0.45 * e;
      r.head.rotation.x = -0.30 * e;
      rShX = -0.45 - 0.75 * e;
      rShZ = -0.18 - 0.65 * e;
      lShX = -0.38 - 0.55 * e;
      lShZ = 0.28 + 0.65 * e;
    } else if (this.state === 'STAGGERED') {
      const st = this.stateTimer;
      if (this.staggerFromParry && st < 0.72) {
        if (st < 0.38) {
          const p = st / 0.38;
          const whip = 1 - Math.pow(1 - p, 3);
          r.body.position.y = 1.30 - 0.06 * whip;
          r.torso.rotation.x = -0.44 * whip;
          r.torso.rotation.y = -0.88 * whip;
          r.head.rotation.x = -0.34 * whip;
          rShX = -0.45 - 2.05 * whip;
          rShY = -1.10 * whip;
          rShZ = -1.22 * whip;
          swX = 0.35 - 0.90 * whip;
          swZ = -0.58 * whip;
          lShX = -0.85 * whip;
          lShZ = 1.15 * whip;
        } else {
          const p = (st - 0.38) / 0.34;
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.24 + (0.94 - 1.24) * e;
          r.torso.rotation.x = -0.44 + (0.22 - -0.44) * e;
          r.torso.rotation.y = -0.88 * (1 - e);
          r.head.rotation.x = -0.34 + (0.32 - -0.34) * e;
          rShX = -2.50 + (-0.18 - -2.50) * e;
          rShY = -1.10 * (1 - e);
          rShZ = -1.22 + (-0.74 - -1.22) * e;
          swX = -0.55 + (1.02 - -0.55) * e;
          swZ = -0.58 * (1 - e);
          lShX = -0.85 + (-0.18 - -0.85) * e;
          lShZ = 1.15 + (0.68 - 1.15) * e;
          r.leftLeg.rotation.x = -0.74 * e;
          r.rightLeg.rotation.x = 0.84 * e;
        }
      } else {
        const staggerDur = this.staggerFromParry ? 4.0 : 3.5;
        const drop = this.staggerFromParry ? 1 : Math.min(1, st / 0.28);
        const rise = st > staggerDur - 0.36 ? Math.min(1, (st - (staggerDur - 0.36)) / 0.36) : 0;
        const kneel = drop * (2 - drop) * (1 - rise * rise * (3 - 2 * rise));
        r.body.position.y = 1.30 + (0.94 - 1.30) * kneel;
        r.torso.rotation.x = 0.22 * kneel;
        r.head.rotation.x = 0.32 * kneel;
        r.leftLeg.rotation.x = -0.74 * kneel;
        r.rightLeg.rotation.x = 0.84 * kneel;
        rShX = -0.45 + (-0.18 - -0.45) * kneel;
        rShZ = -0.18 + (-0.74 - -0.18) * kneel;
        swX = 0.35 + (1.02 - 0.35) * kneel;
        lShX = -0.38 + (-0.18 - -0.38) * kneel;
        lShZ = 0.28 + (0.68 - 0.28) * kneel;
      }
    } else if (this.state === 'CRITICAL_VICTIM') {
      const t = this.stateTimer;
      if (t < 0.34) {
        r.body.position.y = 0.94;
        r.torso.rotation.x = 0.22;
        r.head.rotation.x = 0.32;
        r.leftLeg.rotation.x = -0.74;
        r.rightLeg.rotation.x = 0.84;
        rShX = -0.18;
        rShZ = -0.74;
        lShX = -0.18;
        lShZ = 0.68;
      } else if (t < 1.02) {
        const imp = Math.min(1, (t - 0.34) / 0.16);
        const e = 1 - Math.pow(1 - imp, 2.5);
        r.body.position.y = 0.94 + 0.06 * e;
        r.torso.rotation.x = 0.22 + (-0.10 - 0.22) * e + Math.sin(t * 46) * 0.025;
        r.head.rotation.x = 0.32 + (-0.42 - 0.32) * e;
        r.leftLeg.rotation.x = -0.74;
        r.rightLeg.rotation.x = 0.84;
        rShX = -0.18 - 0.35 * e;
        rShZ = -0.74 - 0.30 * e;
        lShX = -0.18 - 0.42 * e;
        lShZ = 0.68 + 0.42 * e;
      } else {
        const p = Math.min(1, (t - 1.02) / 0.28);
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 1.00 + (0.86 - 1.00) * e;
        r.torso.rotation.x = -0.10 + (-0.42 - -0.10) * e;
        r.head.rotation.x = -0.42;
        r.leftLeg.rotation.x = -0.74;
        r.rightLeg.rotation.x = 0.84;
        rShX = -0.53 + (-0.18 - -0.53) * e;
        rShZ = -1.04 + (-1.10 - -1.04) * e;
        swX = 0.35 + (0.92 - 0.35) * e;
        lShX = -0.60 + (-0.18 - -0.60) * e;
        lShZ = 1.10 + (1.06 - 1.10) * e;
      }
    } else if (this.state === 'CRITICAL_RECOVER') {
      const t = this.stateTimer;
      if (t < 0.36) {
        const p = t / 0.36;
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 0.86 + (0.78 - 0.86) * e;
        r.torso.rotation.x = -0.42 + (0.36 - -0.42) * e;
        r.head.rotation.x = -0.42 + (0.34 - -0.42) * e;
        r.leftLeg.rotation.x = -0.74;
        r.rightLeg.rotation.x = 0.84;
        rShX = -0.18 + (-0.75 - -0.18) * e;
        rShZ = -1.10 + (-0.30 - -1.10) * e;
        swX = 0.92 + (1.04 - 0.92) * e;
        lShX = -0.18 + (-0.98 - -0.18) * e;
        lShZ = 1.06 + (0.24 - 1.06) * e;
      } else if (t < 0.90) {
        const p = (t - 0.36) / 0.54;
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 0.78 + (1.30 - 0.78) * e;
        r.torso.rotation.x = 0.36 + (0.06 - 0.36) * e;
        r.head.rotation.x = 0.34 + (0.04 - 0.34) * e;
        r.leftLeg.rotation.x = -0.74 * (1 - e);
        r.rightLeg.rotation.x = 0.84 * (1 - e);
        rShX = -0.75 + (-0.52 - -0.75) * e;
        rShZ = -0.30 + (-0.20 - -0.30) * e;
        swX = 1.04 + (0.45 - 1.04) * e;
        lShX = -0.98 + (-0.42 - -0.98) * e;
        lShZ = 0.24 + (0.28 - 0.24) * e;
      } else {
        const p = Math.min(1, (t - 0.90) / 0.32);
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 1.30;
        r.torso.rotation.x = 0.06 * (1 - e);
        r.head.rotation.x = 0.04 * (1 - e);
        r.leftLeg.rotation.x = 0;
        r.rightLeg.rotation.x = 0;
        rShX = -0.52 + (-0.45 - -0.52) * e;
        rShZ = -0.20 + (-0.18 - -0.20) * e;
        swX = 0.45 + (0.35 - 0.45) * e;
        lShX = -0.42 + (-0.38 - -0.42) * e;
        lShZ = 0.28;
      }
    } else if (this.state === 'PHASE_TRANSITION') {
      const t = this.stateTimer;
      if (t < 1.45) {
        // Cross both blades gracefully across chest gathering moonlight (0 -> 1.45s)
        const p = Math.min(1, t / 0.78);
        const e = p * p * (3 - 2 * p);
        const tremor = t > 0.72 ? Math.sin(t * 42) * 0.018 : 0;
        r.body.position.y = 1.30 - 0.22 * e;
        r.torso.rotation.x = 0.26 * e + tremor;
        r.head.rotation.x = 0.22 * e;
        r.leftLeg.rotation.x = -0.34 * e;
        r.rightLeg.rotation.x = 0.34 * e;
        rShX = -0.45 + (-1.38 - -0.45) * e;
        rShY = 0.74 * e;
        swX = 0.35 + (0.88 - 0.35) * e;
        lShX = -0.38 + (-1.38 - -0.38) * e;
        lShY = -0.74 * e;
        dgX = 0.42 + (0.88 - 0.42) * e;
      } else if (t < 2.45) {
        // Spread both moonlit blades wide in an explosive silver blossom! (1.45 -> 2.45s)
        const p = Math.min(1, (t - 1.45) / 0.54);
        const e = 1 - Math.pow(1 - p, 2.5);
        r.body.position.y = 1.08 + (1.38 - 1.08) * e;
        r.torso.rotation.x = 0.26 + (-0.28 - 0.26) * e;
        r.head.rotation.x = 0.22 + (-0.28 - 0.22) * e;
        r.leftLeg.rotation.x = -0.34 * (1 - e);
        r.rightLeg.rotation.x = 0.34 * (1 - e);
        rShX = -1.38 + (-1.78 - -1.38) * e;
        rShY = 0.74 + (-0.98 - 0.74) * e;
        rShZ = -0.18 - 0.82 * e;
        swX = 1.23 + (0.35 - 1.23) * e;
        lShX = -1.38 + (-1.78 - -1.38) * e;
        lShY = -0.74 + (0.98 - -0.74) * e;
        lShZ = 0.28 + 0.82 * e;
        dgX = 1.30 + (0.35 - 1.30) * e;
      } else {
        // Smoothly settle back into Phase 2 fencing stance (2.45 -> 3.35s)
        const p = Math.min(1, (t - 2.45) / 0.90);
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 1.38 + (1.30 - 1.38) * e;
        r.torso.rotation.x = -0.28 * (1 - e);
        r.head.rotation.x = -0.28 * (1 - e);
        rShX = -1.78 + (-0.45 - -1.78) * e;
        rShY = -0.98 * (1 - e);
        rShZ = -1.00 + (-0.18 - -1.00) * e;
        lShX = -1.78 + (-0.38 - -1.78) * e;
        lShY = 0.98 * (1 - e);
        lShZ = 1.10 + (0.28 - 1.10) * e;
      }
    } else if (this.state === 'ATTACK') {
      const t = this.attackTimer;
      if (this.currentAttack === 'RAPIER_FLURRY') {
        // Balletic 3-beat fencing waltz: sweeping slash -> spinning dagger cross-cut -> deep arabesque lunge!
        if (t < 0.46) {
          const p = t / 0.46;
          const e = p * (2 - p);
          const tX = -0.10 * e;
          r.body.position.y = 1.30 + 0.08 * e;
          r.body.rotation.z = -0.16 * e;
          r.torso.rotation.y = -0.82 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.32 * e;
          r.rightLeg.rotation.x = 0.36 * e;
          rShX = -0.52 + (-1.88 - -0.52) * e;
          rShY = -0.48 * e;
          rShZ = -0.22 + (-0.52 - -0.22) * e;
          swX = 0.42 + (-(tX + rShX) - 0.24 - 0.42) * e;
          swZ = -0.32 * e;
          lShX = -0.46 + (-1.55 - -0.46) * e;
          lShZ = 0.42 + (0.68 - 0.42) * e;
        } else if (t < 0.72) {
          const p = Math.min(1, (t - 0.46) / 0.20);
          const e = p * p * (3 - 2 * p);
          const tX = -0.10 + 0.28 * e;
          r.body.position.y = 1.38 - 0.14 * e;
          r.body.rotation.z = -0.16 + 0.34 * e;
          r.torso.rotation.y = -0.82 + 1.72 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.32 + 0.68 * e;
          r.rightLeg.rotation.x = 0.36 - 0.78 * e;
          r.capePivot.rotation.x = 0.68;
          rShX = -1.88 + 1.24 * e;
          rShY = -0.48 + 1.18 * e;
          rShZ = -0.52 + 0.90 * e;
          swX = -(tX + rShX) + (-0.24 + 0.50 * e);
          swZ = -0.32 + 0.76 * e;
          lShX = -1.55 + (-0.65 - -1.55) * e;
          lShZ = 0.68 + 0.24 * e;
        } else if (t < 0.94) {
          // Graceful demi-turn rising into reverse Moonlit Dagger sweep!
          const p = (t - 0.72) / 0.22;
          const e = p * (2 - p);
          const tX = 0.18 * (1 - e * 0.5);
          r.body.position.y = 1.24 + 0.14 * e;
          r.body.rotation.z = 0.18 * (1 - e) - 0.14 * e;
          r.torso.rotation.y = 0.90 + 0.22 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = 0.36 * (1 - e) - 0.45 * e;
          r.rightLeg.rotation.x = -0.42 * (1 - e) + 0.38 * e;
          r.capePivot.rotation.x = 0.74;
          rShX = -0.64 + (-1.72 - -0.64) * e;
          rShY = 0.70 * (1 - e);
          rShZ = 0.38 + (-0.75 - 0.38) * e;
          swX = -(tX + rShX) + (0.26 - 0.22 * e);
          swZ = 0.44 * (1 - e);
          lShX = -0.65 + (-1.62 - -0.65) * e;
          lShY = 0.65 * e;
          lShZ = 0.92 - 0.18 * e;
          dgX = 0.36 + (-(tX + lShX) - 0.15 - 0.36) * e;
        } else if (t < 1.22) {
          // Sweeping 360° reverse ballerina dagger cross-cut!
          const p = Math.min(1, (t - 0.94) / 0.22);
          const e = p * p * (3 - 2 * p);
          const tX = 0.09 + 0.17 * e;
          r.body.position.y = 1.38 - 0.14 * e;
          r.body.rotation.y = -e * Math.PI * 2;
          r.body.rotation.z = -0.14 + 0.30 * e;
          r.torso.rotation.y = 1.12 - 1.96 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.45 + 0.85 * e;
          r.rightLeg.rotation.x = 0.38 - 0.72 * e;
          r.capePivot.rotation.x = 0.88;
          rShX = -1.72 + (0.35 - -1.72) * e;
          rShZ = -0.75 + (-0.32 - -0.75) * e;
          swX = -(tX + rShX) + (0.04 - 0.02 * e);
          lShX = -1.62 + 1.02 * e;
          lShY = 0.65 - 1.45 * e;
          lShZ = 0.74 - 0.86 * e;
          dgX = -(tX + lShX) + (-0.15 + 0.40 * e);
        } else if (t < 1.50) {
          // Poised ballet en-garde crouch drawing silver rapier back horizontally at waist
          const p = (t - 1.22) / 0.28;
          const e = p * (2 - p);
          const tX = 0.26;
          r.body.position.y = 1.24 - 0.16 * e;
          r.body.rotation.z = 0.16 * (1 - e);
          r.torso.rotation.y = -0.84 + 0.14 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = 0.40 + (-0.64 - 0.40) * e;
          r.rightLeg.rotation.x = -0.34 + (0.68 - -0.34) * e;
          rShX = 0.35 + (0.45 - 0.35) * e;
          rShZ = -0.32;
          swX = -(tX + rShX) + (0.02 - 0.01 * e);
          lShX = -0.60 + (-1.85 - -0.60) * e;
          lShY = -0.80 * (1 - e);
          lShZ = -0.12 + (0.78 - -0.12) * e;
          dgX = 0.59 + (0.36 - 0.59) * e;
        } else if (t < 1.82) {
          // Deep full-extension fencer's arabesque lunge!
          const p = Math.min(1, (t - 1.50) / 0.16);
          const e = 1 - Math.pow(1 - p, 2.5);
          const tX = 0.26 + 0.14 * e;
          r.body.position.y = 1.08;
          r.torso.rotation.y = -0.70 + 1.00 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.64 + (-0.82 - -0.64) * e;
          r.rightLeg.rotation.x = 0.68 + (0.86 - 0.68) * e;
          r.capePivot.rotation.x = 0.85;
          rShX = 0.45 + (-1.45 - 0.45) * e;
          rShY = 0.18 * e;
          rShZ = -0.32 + 0.26 * e;
          swX = -(tX + rShX) + 0.01;
          lShX = -1.85 + (-1.42 - -1.85) * e;
          lShZ = 0.78 + 0.30 * e;
        } else {
          // Graceful curtsy-rise recovery back to poised fencer stance
          const p = Math.min(1, (t - 1.82) / 0.56);
          const e = p * p * (3 - 2 * p);
          const tX = 0.40 * (1 - e);
          r.body.position.y = 1.08 + 0.22 * e;
          r.torso.rotation.y = 0.30 * (1 - e) - 0.22 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.82 * (1 - e);
          r.rightLeg.rotation.x = 0.86 * (1 - e);
          rShX = -1.45 + (-0.52 - -1.45) * e;
          rShY = 0.18 * (1 - e) + 0.12 * e;
          rShZ = -0.06 + (-0.22 - -0.06) * e;
          swX = 1.06 * (1 - e) + 0.42 * e;
          lShX = -1.42 + (-0.46 - -1.42) * e;
          lShZ = 1.08 + (0.42 - 1.08) * e;
        }
      } else if (this.currentAttack === 'SIDESTEP_FEINT') {
        if (t < 0.40) {
          // Low misty lateral glide
          const p = t / 0.40;
          const e = p * (2 - p);
          const tX = 0.26 * e;
          r.body.position.y = 1.30 - 0.22 * e;
          r.torso.rotation.z = -this.dashDir * 0.24 * e;
          r.torso.rotation.y = -0.55 * e;
          r.torso.rotation.x = tX;
          rShX = -0.45 + (0.42 - -0.45) * e;
          swX = -(tX + rShX) + 0.03;
          lShZ = 0.28 + 0.52 * e;
        } else if (t < 0.84) {
          // Coiled en-garde pause aimed horizontally at player chest
          const p = (t - 0.40) / 0.44;
          const e = p * (2 - p);
          const tX = 0.26;
          r.body.position.y = 1.08;
          r.torso.rotation.z = -this.dashDir * 0.24 * (1 - e);
          r.torso.rotation.y = -0.55 - 0.20 * e;
          r.torso.rotation.x = tX;
          rShX = 0.42 + 0.08 * e;
          rShZ = -0.18 - 0.16 * e;
          swX = -(tX + rShX) + 0.02;
          lShZ = 0.80;
        } else if (t < 1.22) {
          // Lightning horizontal chest-height rapier lunge!
          const p = Math.min(1, (t - 0.84) / 0.14);
          const e = 1 - Math.pow(1 - p, 2.6);
          const tX = 0.26 + 0.16 * e;
          r.body.position.y = 1.08;
          r.torso.rotation.y = -0.75 + 1.05 * e;
          r.torso.rotation.x = tX;
          rShX = 0.50 + (-1.48 - 0.50) * e;
          rShY = 0.18 * e;
          rShZ = -0.34 + 0.28 * e;
          swX = -(tX + rShX) + 0.01;
          lShZ = 0.80 + 0.15 * e;
        } else {
          const p = Math.min(1, (t - 1.22) / 0.56);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.08 + 0.22 * e;
          r.torso.rotation.y = 0.30 * (1 - e);
          r.torso.rotation.x = 0.42 * (1 - e);
          rShX = -1.48 + (-0.45 - -1.48) * e;
          rShY = 0.18 * (1 - e);
          rShZ = -0.06 + (-0.18 - -0.06) * e;
          swX = 1.07 * (1 - e) + 0.35 * e;
          lShZ = 0.95 + (0.28 - 0.95) * e;
        }
      } else if (this.currentAttack === 'DELAYED_CROSS_REND') {
        if (t < 0.86) {
          // Delayed X-crossed twin blades guard across chest!
          const p = Math.min(1, t / 0.42);
          const e = p * p * (3 - 2 * p);
          const tremor = t > 0.46 ? Math.sin(t * 32) * 0.015 : 0;
          const tX = 0.14 * e + tremor;
          r.body.position.y = 1.30 - 0.14 * e;
          r.torso.rotation.x = tX;
          rShX = -0.45 + (-1.42 - -0.45) * e;
          rShY = 0.88 * e;
          rShZ = -0.18 + 0.42 * e;
          swX = 0.35 + (-(tX + rShX) + 0.05 - 0.35) * e;
          lShX = -0.38 + (-1.42 - -0.38) * e;
          lShY = -0.88 * e;
          lShZ = 0.28 - 0.42 * e;
          dgX = 0.42 + (-(tX + lShX) + 0.05 - 0.42) * e;
        } else if (t < 1.24) {
          // Explosive twin-blade outward scissor rend!
          const p = Math.min(1, (t - 0.86) / 0.20);
          const e = 1 - Math.pow(1 - p, 2.5);
          const tX = 0.14 + 0.22 * e;
          r.body.position.y = 1.16;
          r.torso.rotation.x = tX;
          rShX = -1.42 + 0.38 * e;
          rShY = 0.88 - 1.88 * e;
          rShZ = 0.24 - 0.92 * e;
          swX = -(tX + rShX) + 0.06;
          lShX = -1.42 + 0.38 * e;
          lShY = -0.88 + 1.88 * e;
          lShZ = -0.14 + 0.92 * e;
          dgX = -(tX + lShX) + 0.06;
        } else {
          const p = Math.min(1, (t - 1.24) / 0.64);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.16 + 0.14 * e;
          r.torso.rotation.x = 0.36 * (1 - e);
          rShX = -1.04 + (-0.45 - -1.04) * e;
          rShY = -1.00 * (1 - e);
          rShZ = -0.68 + (-0.18 - -0.68) * e;
          swX = 0.74 * (1 - e) + 0.35 * e;
          lShX = -1.04 + (-0.38 - -1.04) * e;
          lShY = 1.00 * (1 - e);
          lShZ = 0.78 + (0.28 - 0.78) * e;
          dgX = 0.74 * (1 - e) + 0.42 * e;
        }
      } else if (this.currentAttack === 'BLOSSOM_NOVA') {
        if (t < 0.44) {
          // Aerial 360° Moonlit Ballet Pirouette Leap raising icy rapier skyward!
          const p = t / 0.44;
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.30 + Math.sin(p * Math.PI) * 0.58;
          r.body.rotation.y = e * Math.PI * 2;
          r.body.rotation.z = Math.sin(p * Math.PI) * 0.18;
          r.torso.rotation.x = -0.22 * e;
          r.leftLeg.rotation.x = -0.58 * Math.sin(p * Math.PI);
          r.rightLeg.rotation.x = 0.48 * Math.sin(p * Math.PI);
          r.capePivot.rotation.x = 0.92;
          rShX = -0.52 + (-2.42 - -0.52) * e;
          rShZ = -0.22 - 0.22 * e;
          swX = 0.42 + (0.85 - 0.42) * e;
          lShX = -0.46 + (-1.92 - -0.46) * e;
          lShZ = 0.42 + 0.72 * e;
        } else if (t < 0.92) {
          // Land softly into a dramatic one-knee dancer curtsy, plunging silver rapier into marble to bloom 360° crystal ring!
          const p = Math.min(1, (t - 0.44) / 0.20);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.30 - 0.34 * e;
          r.torso.rotation.x = -0.22 + (0.38 - -0.22) * e;
          r.leftLeg.rotation.x = -0.72 * e;
          r.rightLeg.rotation.x = 0.80 * e;
          r.capePivot.rotation.x = 0.65;
          rShX = -2.42 + (-0.82 - -2.42) * e;
          rShZ = -0.44 + (0.14 - -0.44) * e;
          swX = 0.85 + (0.76 - 0.85) * e;
          lShX = -1.92 + (-1.35 - -1.92) * e;
          lShZ = 1.14 + 0.18 * e;
        } else {
          const p = Math.min(1, (t - 0.92) / 0.70);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 0.96 + 0.34 * e;
          r.torso.rotation.x = 0.38 * (1 - e);
          r.leftLeg.rotation.x = -0.72 * (1 - e);
          r.rightLeg.rotation.x = 0.80 * (1 - e);
          rShX = -0.82 + (-0.52 - -0.82) * e;
          rShZ = 0.14 + (-0.22 - 0.14) * e;
          swX = 0.76 + (0.42 - 0.76) * e;
          lShX = -1.35 + (-0.46 - -1.35) * e;
          lShZ = 1.32 + (0.42 - 1.32) * e;
        }
      } else if (this.currentAttack === 'MOONBEAM_ARC') {
        // Sweeping 360° Crescent Moon Pirouette launching an icy silver-cyan Moonlight Wave!
        if (t < 0.56) {
          const p = t / 0.56;
          const e = p * (2 - p);
          const tX = -0.14 * e;
          r.body.position.y = 1.30 + 0.12 * e;
          r.body.rotation.z = -0.18 * e;
          r.torso.rotation.y = -0.92 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.35 * e;
          r.rightLeg.rotation.x = 0.42 * e;
          rShX = -0.52 + (-1.88 - -0.52) * e;
          rShY = -0.52 * e;
          rShZ = -0.22 + (-0.58 - -0.22) * e;
          swX = 0.42 + (-(tX + rShX) - 0.24 - 0.42) * e;
          swZ = -0.35 * e;
          lShX = -0.46 + (-1.75 - -0.46) * e;
          lShZ = 0.42 + 0.72 * e;
        } else if (t < 0.88) {
          const p = Math.min(1, (t - 0.56) / 0.26);
          const e = p * p * (3 - 2 * p);
          const tX = -0.14 + 0.34 * e;
          r.body.position.y = 1.42 - 0.18 * e;
          r.body.rotation.y = e * Math.PI * 2;
          r.body.rotation.z = -0.18 + 0.38 * e;
          r.torso.rotation.y = -0.92 + 1.92 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.35 + 0.78 * e;
          r.rightLeg.rotation.x = 0.42 - 0.82 * e;
          r.capePivot.rotation.x = 0.94;
          rShX = -1.88 + 1.22 * e;
          rShY = -0.52 + 1.24 * e;
          rShZ = -0.58 + 0.96 * e;
          swX = -(tX + rShX) + (-0.24 + 0.52 * e);
          swZ = -0.35 + 0.80 * e;
          lShX = -1.75 + (-0.82 - -1.75) * e;
          lShZ = 1.14 - 0.22 * e;
        } else {
          const p = Math.min(1, (t - 0.88) / 0.60);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.24 + 0.06 * e;
          r.body.rotation.z = 0.20 * (1 - e);
          r.torso.rotation.y = 1.00 * (1 - e) - 0.22 * e;
          r.torso.rotation.x = 0.20 * (1 - e);
          r.leftLeg.rotation.x = 0.43 * (1 - e);
          r.rightLeg.rotation.x = -0.40 * (1 - e);
          rShX = -0.66 + (-0.52 - -0.66) * e;
          rShY = 0.72 * (1 - e) + 0.12 * e;
          rShZ = 0.38 + (-0.22 - 0.38) * e;
          swX = 0.72 + (0.42 - 0.72) * e;
          swZ = 0.45 * (1 - e);
          lShX = -0.82 + (-0.46 - -0.82) * e;
          lShZ = 0.92 + (0.42 - 0.92) * e;
        }
      } else if (this.currentAttack === 'CRESCENT_WALTZ') {
        // TRUE 3-PIROUETTE BALLET WALTZ + DEEP ARABESQUE LUNGE FINISHER!
        // Beat 1 (0.00->0.62s): Rising demi-pointe 360° right-rapier pirouette (left dagger arched high overhead!)
        // Beat 2 (0.62->0.98s): Low crouched figure-skater REVERSE 360° left-dagger sweep!
        // Beat 3 (0.98->1.36s): Airborne grand jeté 360° twin-wing ballet twirl!
        // Beat 4 (1.36->1.88s): Poised en-garde beat -> deep full-extension fencer's arabesque lunge!
        // Beat 5 (1.88->2.84s): Graceful curtain-call flourish back to neutral stance
        if (t < 0.18) {
          // Plié prep coil before launching into Waltz Beat 1!
          const e = smoothstep(t / 0.18);
          r.body.position.y = 1.30 - 0.16 * e;
          r.body.rotation.z = -0.12 * e;
          r.torso.rotation.x = 0.18 * e;
          r.torso.rotation.y = -0.45 * e;
          r.leftLeg.rotation.x = -0.42 * e;
          r.rightLeg.rotation.x = 0.46 * e;
          rShX = -0.52 + (-1.05 - -0.52) * e;
          rShZ = -0.22 + (-0.85 - -0.22) * e;
          swX = 0.42 + (0.78 - 0.42) * e;
          lShX = -0.46 + (-1.95 - -0.46) * e;
          lShZ = 0.42 + (0.55 - 0.42) * e;
        } else if (t < 0.62) {
          // Beat 1: Rising demi-pointe 360°+ pirouette sweeping right rapier dead-center across front during 0.44->0.62s!
          const p = (t - 0.18) / 0.44;
          const e = smoothstep(p);
          const bIn = smoothstep(Math.min(1, p / 0.32));
          r.body.position.y = 1.14 + 0.24 * Math.sin(p * Math.PI * 0.85);
          r.body.rotation.y = e * Math.PI * 2.38;
          r.body.rotation.z = -0.12 + 0.30 * Math.sin(p * Math.PI);
          r.torso.rotation.x = 0.18 * (1 - e) + 0.14 * e;
          r.torso.rotation.y = -0.45 * (1 - e) + 0.25 * e;
          r.leftLeg.rotation.x = -0.42 * (1 - bIn) - 0.56 * Math.sin(p * Math.PI);
          r.rightLeg.rotation.x = 0.46 + (0.22 - 0.46) * bIn;
          r.capePivot.rotation.x = 0.94;
          rShX = -1.05 + (-0.82 - -1.05) * bIn;
          rShZ = -0.85 + (-0.78 - -0.85) * bIn;
          swX = 0.78 + (1.34 - 0.78) * bIn;
          swZ = -0.22 * bIn;
          // Ballerina crown arm holding moonlit dagger gracefully overhead!
          lShX = -1.95 + (-2.28 - -1.95) * bIn;
          lShZ = 0.55 + (0.42 - 0.55) * bIn;
          dgX = 0.36 + (0.32 - 0.36) * bIn;
        } else if (t < 0.98) {
          // Beat 2: Sweeping low figure-skater REVERSE pirouette slashing left Moonlit Dagger dead-center during 0.78->0.96s!
          const p = (t - 0.62) / 0.36;
          const e = smoothstep(p);
          const bIn = smoothstep(Math.min(1, p / 0.36));
          r.body.position.y = 1.249 - 0.189 * Math.sin(p * Math.PI * 0.75);
          r.body.rotation.y = Math.PI * 2.38 + (-Math.PI * 0.42 - Math.PI * 2.38) * e;
          r.body.rotation.z = -0.12 * (1 - bIn) - 0.24 * Math.sin(p * Math.PI);
          r.torso.rotation.x = 0.14 + (0.32 - 0.14) * bIn;
          r.torso.rotation.y = 0.25 + (-0.28 - 0.25) * bIn;
          r.leftLeg.rotation.x = 0.35 * bIn;
          r.rightLeg.rotation.x = 0.22 * (1 - bIn) - 0.64 * Math.sin(p * Math.PI);
          r.capePivot.rotation.x = 0.98;
          // Right rapier tucked gracefully back as counterweight while left dagger sweeps wide & low!
          rShX = -0.82 + (-0.35 - -0.82) * bIn;
          rShZ = -0.78 + (-1.14 - -0.78) * bIn;
          swX = 1.34 + (0.55 - 1.34) * bIn;
          swZ = -0.22 * (1 - bIn);
          lShX = -2.28 + (-0.76 - -2.28) * bIn;
          lShZ = 0.42 + (0.72 - 0.42) * bIn;
          dgX = 0.32 + (1.36 - 0.32) * bIn;
        } else if (t < 1.36) {
          // Beat 3: Airy Grand Jeté Twin-Wing Ballet Twirl sweeping cleanly dead-center during 1.12->1.32s!
          const p = (t - 0.98) / 0.38;
          const e = smoothstep(p);
          const bIn = smoothstep(Math.min(1, p / 0.34));
          const lift = Math.sin(p * Math.PI);
          r.body.position.y = 1.115 + (1.24 - 1.115) * bIn + lift * 0.34;
          r.body.rotation.y = -Math.PI * 0.42 + (Math.PI * 2.36 - -Math.PI * 0.42) * e;
          r.body.rotation.z = 0.20 * lift;
          r.torso.rotation.x = 0.32 + (0.16 - 0.32) * bIn - 0.10 * lift;
          r.torso.rotation.y = -0.28 * (1 - bIn);
          r.leftLeg.rotation.x = 0.35 * (1 - bIn) - 0.68 * lift;
          r.rightLeg.rotation.x = 0.68 * lift;
          r.capePivot.rotation.x = 1.05;
          // Twin blades spread wide like soaring silver-ice wings angled at chest level!
          rShX = -0.35 + (-0.78 - -0.35) * bIn;
          rShZ = -1.14 + (-0.78 - -1.14) * bIn;
          swX = 0.55 + (1.38 - 0.55) * bIn;
          lShX = -0.76 + (-0.78 - -0.76) * bIn;
          lShZ = 0.72 + (0.78 - 0.72) * bIn;
          dgX = 1.36 + (1.38 - 1.36) * bIn;
        } else if (t < 1.60) {
          // Beat 4a: Crisp en-garde landing poise smoothly unwinding spin & drawing rapier horizontally back!
          const e = smoothstep((t - 1.36) / 0.24);
          r.body.position.y = 1.24 + (1.08 - 1.24) * e;
          r.body.rotation.y = Math.PI * 0.36 * (1 - e);
          r.torso.rotation.y = -0.74 * e;
          r.torso.rotation.x = 0.16 + (0.26 - 0.16) * e;
          r.leftLeg.rotation.x = -0.58 * e;
          r.rightLeg.rotation.x = 0.64 * e;
          rShX = -0.78 + (0.42 - -0.78) * e;
          rShZ = -0.78 + (-0.32 - -0.78) * e;
          swX = 1.38 + (-(0.26 + 0.42) + 0.04 - 1.38) * e;
          lShX = -0.78 + (-1.92 - -0.78) * e;
          lShZ = 0.78;
          dgX = 1.38 + (0.45 - 1.38) * e;
        } else if (t < 1.88) {
          // Beat 4b: Deep full-extension balletic arabesque lunge driving silver rapier straight forward!
          const p = Math.min(1, (t - 1.60) / 0.18);
          const e = 1 - Math.pow(1 - p, 2.5);
          r.body.position.y = 1.08;
          r.torso.rotation.y = -0.74 + 1.04 * e;
          r.torso.rotation.x = 0.26 + 0.14 * e;
          r.leftLeg.rotation.x = -0.58 + (-0.84 - -0.58) * e;
          r.rightLeg.rotation.x = 0.64 + (0.88 - 0.64) * e;
          r.capePivot.rotation.x = 0.88;
          rShX = 0.42 + (-1.46 - 0.42) * e;
          rShY = 0.18 * e;
          rShZ = -0.32 + 0.26 * e;
          swX = -(r.torso.rotation.x + rShX) + 0.02;
          lShX = -1.92 + (-1.38 - -1.92) * e;
          lShZ = 0.78 + 0.34 * e;
          dgX = 0.45;
        } else {
          // Beat 5: Graceful rising curtsy flourish back to neutral stance
          const e = smoothstep(Math.min(1, (t - 1.88) / 0.66));
          r.body.position.y = 1.08 + (1.30 - 1.08) * e;
          r.torso.rotation.y = 0.30 * (1 - e) - 0.22 * e;
          r.torso.rotation.x = 0.40 * (1 - e);
          r.leftLeg.rotation.x = -0.84 * (1 - e);
          r.rightLeg.rotation.x = 0.88 * (1 - e);
          rShX = -1.46 + (-0.52 - -1.46) * e;
          rShY = 0.18 * (1 - e) + 0.12 * e;
          rShZ = -0.06 + (-0.22 - -0.06) * e;
          swX = 1.08 * (1 - e) + 0.42 * e;
          lShX = -1.38 + (-0.46 - -1.38) * e;
          lShZ = 1.12 + (0.42 - 1.12) * e;
          dgX = 0.45 + (0.36 - 0.45) * e;
        }
      } else if (this.currentAttack === 'BACKFLIP_DART') {
        // Acrobat somersault -> crisp right-hand crescent flick -> graceful 360° pirouette -> sweeping left-hand finale!
        if (t < 0.44) {
          const p = t / 0.44;
          const eIn = Math.min(1, t / 0.12);
          r.body.rotation.x = -p * Math.PI * 2;
          r.torso.rotation.y = -0.68 * smoothstep(Math.max(0, (t - 0.22) / 0.22));
          r.capePivot.rotation.x = 1.05;
          r.leftLeg.rotation.x = -0.52 * Math.sin(p * Math.PI);
          r.rightLeg.rotation.x = 0.52 * Math.sin(p * Math.PI);
          rShX = -0.52 + (-0.25 - -0.52) * eIn;
          rShZ = -0.22 + (-0.55 - -0.22) * eIn;
          swX = 0.42 + (-0.35 - 0.42) * eIn;
          lShX = -0.46 + (-0.25 - -0.46) * eIn;
          lShZ = 0.42 + (0.55 - 0.42) * eIn;
          dgX = 0.36 + (-0.35 - 0.36) * eIn;
        } else if (t < 0.72) {
          // Dart 1: Crisp right-hand horizontal crescent whip (t = 0.54s) with skater lean!
          const e = smoothstep((t - 0.44) / 0.24);
          r.body.position.y = 1.30 - 0.12 * Math.sin(e * Math.PI);
          r.body.rotation.z = 0.18 * Math.sin(e * Math.PI);
          r.torso.rotation.x = 0.18 * e;
          r.torso.rotation.y = -0.68 + 1.48 * e;
          r.leftLeg.rotation.x = -0.38 * e;
          r.rightLeg.rotation.x = 0.44 * e;
          rShX = -0.25 + (-1.12 - -0.25) * e;
          rShZ = -0.55 + (0.68 - -0.55) * e;
          swX = -0.35 + (1.02 - -0.35) * e;
          lShX = -0.25 + (-1.68 - -0.25) * e;
          lShZ = 0.55 + (0.68 - 0.55) * e;
          dgX = -0.35 + (0.55 - -0.35) * e;
        } else if (t < 1.24) {
          // Graceful 360° moonlit setup pirouette leading into Dart 2!
          const p = (t - 0.72) / 0.52;
          const e = smoothstep(p);
          const bIn = smoothstep(Math.min(1, p / 0.25));
          r.body.position.y = 1.30 + 0.16 * Math.sin(p * Math.PI);
          r.body.rotation.y = -e * Math.PI * 2;
          r.body.rotation.z = -0.20 * Math.sin(p * Math.PI);
          r.torso.rotation.x = 0.18;
          r.torso.rotation.y = 0.80 * (1 - e) + 0.65 * e;
          r.leftLeg.rotation.x = -0.38 * (1 - bIn) - 0.45 * Math.sin(p * Math.PI);
          r.rightLeg.rotation.x = 0.44 + (0.32 - 0.44) * bIn;
          r.capePivot.rotation.x = 0.92;
          rShX = -1.12 + (-1.75 - -1.12) * e;
          rShZ = 0.68 + (-0.88 - 0.68) * e;
          swX = 1.02 + (0.45 - 1.02) * e;
          lShX = -1.68 + (-1.15 - -1.68) * e;
          lShZ = 0.68 + (0.95 - 0.68) * e;
          dgX = 0.55 + (0.98 - 0.55) * e;
        } else if (t < 1.56) {
          // Dart 2: Sweeping left-hand crescent flourish (t = 1.24s) with outstretched dancer finale!
          const e = smoothstep((t - 1.24) / 0.28);
          r.body.position.y = 1.30 - 0.10 * Math.sin(e * Math.PI);
          r.body.rotation.z = -0.18 * Math.sin(e * Math.PI);
          r.torso.rotation.x = 0.18 + 0.08 * e;
          r.torso.rotation.y = 0.65 - 1.45 * e;
          r.leftLeg.rotation.x = 0.45 * e;
          r.rightLeg.rotation.x = 0.32 + (-0.42 - 0.32) * e;
          r.capePivot.rotation.x = 0.78;
          rShX = -1.75 + (-0.85 - -1.75) * e;
          rShZ = -0.88 + (-0.62 - -0.88) * e;
          swX = 0.45 + (0.62 - 0.45) * e;
          lShX = -1.15 + (-1.05 - -1.15) * e;
          lShZ = 0.95 + (-0.52 - 0.95) * e;
          dgX = 0.98;
        } else {
          const e = smoothstep(Math.min(1, (t - 1.56) / 0.52));
          r.torso.rotation.x = 0.26 * (1 - e);
          r.torso.rotation.y = -0.80 * (1 - e) - 0.22 * e;
          r.leftLeg.rotation.x = 0.45 * (1 - e);
          r.rightLeg.rotation.x = -0.42 * (1 - e);
          rShX = -0.85 + (-0.52 - -0.85) * e;
          rShZ = -0.62 + (-0.22 - -0.62) * e;
          swX = 0.62 + (0.42 - 0.62) * e;
          lShX = -1.05 + (-0.46 - -1.05) * e;
          lShZ = -0.52 + (0.42 - -0.52) * e;
          dgX = 0.98 + (0.36 - 0.98) * e;
        }
      }
    }

    r.rightShoulder.rotation.set(rShX, rShY, rShZ);
    r.swordPivot.rotation.set(swX, swY, swZ);
    r.leftShoulder.rotation.set(lShX, lShY, lShZ);
    r.daggerPivot.rotation.set(dgX, 0, dgZ);
    if (dt > 0) {
      const targetCapeX = r.capePivot.rotation.x;
      this._capeX += (targetCapeX - this._capeX) * (1 - Math.exp(-14 * dt));
    }
    r.capePivot.rotation.x = this._capeX;
  }
}
