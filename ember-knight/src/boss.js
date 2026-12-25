import * as THREE from 'three';
import { ARENA_RADIUS } from './arena.js';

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
 * Boss AI & State Machine: Ashval, Knight of the Hollow Crown.
 * Phase 1: Readable rhythmic knight combos, delayed slam, gap-closer thrust, cinder rake flame wall, unblockable grab lunge.
 * Phase 2 (<55% HP): Ember Awakening — flame-infused blade, 3-hit combo, leap flame slam, ember wave.
 */
export class BossController {
  constructor(rig, vfx, sound, trail) {
    this.rig = rig;
    this.vfx = vfx;
    this.sound = sound;
    this.trail = trail;

    this.baseMaxHp = 1800;
    this.hpMultiplier = 1.0;
    this.maxHp = this.baseMaxHp;
    this.maxPoise = 100;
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

    this.state = 'NEUTRAL'; // NEUTRAL | ATTACK | GRAB_EXECUTION | PHASE_TRANSITION | STAGGERED | CRITICAL_VICTIM | CRITICAL_RECOVER | DEAD
    this.stateTimer = 0;
    this.attackCooldown = 1.1;
    this.grabCooldown = 4.0;
    this.strafeDir = 1;
    this.strafeTimer = 2.0;
    this.transitionType = 'threshold';
    this.transitionDuration = 3.35;
    this.isReviving = false;
    this.maxPhases = 2;
    this.pendingThresholdAfterStandup = false;

    this.currentAttack = null;
    this.attackTimer = 0;
    this.swingFlags = {};
    this.staggerFromParry = false;
    this.grabStage1Done = false;
    this.grabStage2Done = false;
    this.deathKneeDone = false;
    this.deathFallDone = false;

    this.pos = this.rig.root.position;
    this.pos.set(0, 0, -6.5);
    this.yaw = 0; // facing +Z toward player
    this.rig.root.rotation.set(0, this.yaw, 0);
    this.rig.root.visible = true;

    this.leapStart = new THREE.Vector3();
    this.leapTarget = new THREE.Vector3();
    this.walkCycle = 0;
    this._capeX = 0.14;

    // Reset Phase 2, Grab & Death dissolution visuals
    this.rig.bladeCoreMat.emissiveIntensity = 0.25;
    this.rig.emberMat.emissiveIntensity = 1.6;
    this.rig.bladeLight.intensity = 0;
    this.rig.critSigilMat.opacity = 0;
    this.rig.parryGlintMat.opacity = 0;
    this.rig.grabGlowMat.opacity = 0;
    this.rig.grabLight.intensity = 0;
    if (this.rig.phase2Visuals) this.rig.phase2Visuals.visible = false;
    if (this.rig.p2BladeAura) this.rig.p2BladeAura.visible = false;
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
    this.trail.setColor(0xc4d0e6, 0.35);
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

    // Check Phase 2 trigger (does not interrupt Critical Riposte, Stand-up, or Grab Execution)
    if (
      this.phase === 1 &&
      this.hp <= this.maxHp * 0.55 &&
      this.state !== 'CRITICAL_VICTIM' &&
      this.state !== 'CRITICAL_RECOVER' &&
      this.state !== 'GRAB_EXECUTION'
    ) {
      this._startPhase2(callbacks);
      return amount;
    }

    // Poise accumulation (only when not already staggered, in critical, recovering, or executing grab)
    if (
      this.state !== 'STAGGERED' &&
      this.state !== 'CRITICAL_VICTIM' &&
      this.state !== 'CRITICAL_RECOVER' &&
      this.state !== 'PHASE_TRANSITION' &&
      this.state !== 'GRAB_EXECUTION'
    ) {
      this.poise = Math.min(this.maxPoise, this.poise + poiseDamage);
      this.poiseDecayDelay = 4.6;
      if (this.poise >= this.maxPoise) {
        this.triggerStagger(false, callbacks);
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
    this.rig.grabGlowMat.opacity = 0;
    this.rig.grabLight.intensity = 0;

    if (fromParry) {
      // Extra metallic deflection sparks blasting directly off the Boss's greatsword!
      const bladePos = new THREE.Vector3();
      this.rig.swordBase.getWorldPosition(bladePos);
      this.vfx.spawnBurst(bladePos, { count: 28, color: 0xfff0a0, speed: 11, life: 0.5, size: 1.15, upBias: 4.5 });
      this.sound.playStagger(true);
    } else {
      this.sound.playStagger(false);
      this.vfx.spawnRing(this.pos, { color: 0xffd260, startScale: 0.5, endScale: 5.0, life: 0.45 });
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
    this.rig.grabGlowMat.opacity = 0;
    this.rig.grabLight.intensity = 0;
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
    this.rig.bladeLight.intensity = 0;
    this.rig.grabGlowMat.opacity = 0;
    this.rig.grabLight.intensity = 0;
    if (this.rig.p2BladeAura) this.rig.p2BladeAura.visible = false;
    this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.65, 0)), {
      count: 32,
      color: 0xffb85c,
      speed: 5.5,
      life: 1.1,
      gravity: -2.0,
      size: 1.05,
      upBias: 2.8,
    });
    this.sound.playVictory();
    callbacks.onBossDeath();
  }

  update(dt, player, callbacks) {
    // Ensure Boss always returns to ground level whenever not actively leaping in LEAP_FLAME_SLAM
    const isAirborneLeap = this.state === 'ATTACK' && this.currentAttack === 'LEAP_FLAME_SLAM';
    if (!isAirborneLeap && this.pos.y > 0) {
      this.pos.y = Math.max(0, this.pos.y - 18 * dt);
    }

    if (this.state === 'DEAD') {
      this.stateTimer += dt;
      this._animateDeath(dt);
      this.trail.update(this.rig.swordBase, this.rig.swordTip, false);
      return;
    }

    // Poise slow regen if left unpressured
    if (this.state !== 'STAGGERED' && this.poise > 0) {
      if (this.poiseDecayDelay > 0) {
        this.poiseDecayDelay -= dt;
      } else {
        this.poise = Math.max(0, this.poise - 11 * dt);
      }
    }

    // Phase 2 fiery blade embers (ignite right at eruption burst!)
    if (this.phase === 2 && !(this.state === 'PHASE_TRANSITION' && !this.swingFlags.burst)) {
      this.rig.bladeCoreMat.emissiveIntensity = 1.65 + Math.sin(performance.now() * 0.012) * 0.4;
      this.rig.bladeLight.intensity = 10 + Math.sin(performance.now() * 0.015) * 3;
      if (Math.random() < 0.28) {
        const tipPos = new THREE.Vector3();
        this.rig.swordTip.getWorldPosition(tipPos);
        this.vfx.spawnBurst(tipPos, { count: 1, color: 0xff6e1a, speed: 1.4, life: 0.3, gravity: -3, size: 0.65, upBias: 1.4 });
      }
    }

    this.stateTimer += dt;
    if (this.grabCooldown > 0) this.grabCooldown = Math.max(0, this.grabCooldown - dt);
    this.rig.parryGlintMat.opacity = 0;
    this.rig.grabGlowMat.opacity = 0;
    this.rig.grabLight.intensity = 0;
    let emitTrail = false;

    const toPlayer = new THREE.Vector3().subVectors(player.pos, this.pos);
    toPlayer.y = 0;
    const dist = toPlayer.length();
    const targetYaw = Math.atan2(toPlayer.x, toPlayer.z);

    if (this.state === 'NEUTRAL') {
      this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 6.5));
      this.attackCooldown -= dt;
      this.strafeTimer -= dt;
      if (this.strafeTimer <= 0) {
        this.strafeDir *= -1;
        this.strafeTimer = 1.4 + Math.random() * 1.4;
      }

      // Stalk toward or strafe around the player
      const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const moveSpeed = this.phase === 2 ? 4.3 : 3.5;

      if (dist > 4.4) {
        this.pos.addScaledVector(fwd, moveSpeed * dt);
        this.walkCycle += dt * 7.5;
      } else if (dist < 2.5) {
        this.pos.addScaledVector(right, this.strafeDir * 2.1 * dt);
        this.walkCycle += dt * 5;
      } else {
        this.pos.addScaledVector(right, this.strafeDir * 2.4 * dt);
        this.pos.addScaledVector(fwd, 0.7 * dt);
        this.walkCycle += dt * 5.8;
      }

      if (this.attackCooldown <= 0 && player.state !== 'DEAD') {
        this._pickAttack(dist, player);
      }
    } else if (this.state === 'ATTACK') {
      emitTrail = this._updateAttack(dt, player, dist, targetYaw, callbacks);
    } else if (this.state === 'GRAB_EXECUTION') {
      // 3-Stage Weighty Cinematic Grab-and-Hurl (2.55s total):
      // Hoist high (0->0.78s) -> Ember burn + cock arm back (0.78->1.44s) -> Hurl knight across arena (1.44->2.55s)!
      const t = this.stateTimer;
      if (t < 1.58) {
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
        player.applyGrabDamage(120, true, callbacks);
        callbacks.onCameraShake(0.32);
      }
      if (!this.swingFlags.throwSwoosh && t >= 1.48) {
        this.swingFlags.throwSwoosh = true;
        this.sound.playBossSwing(true, true);
        const handPos = new THREE.Vector3();
        this.rig.grabAnchor.getWorldPosition(handPos);
        this.vfx.spawnBurst(handPos, { count: 22, color: 0xff6238, speed: 9.5, life: 0.42, size: 1.05 });
        callbacks.onCameraShake(0.35);
      }
      if (!this.grabStage2Done && t >= 2.04) {
        this.grabStage2Done = true;
        const crashDmg = this.phase === 2 ? 290 : 240;
        this.sound.playGroundSlam(true);
        const landPos = player.pos.clone();
        landPos.y = 0.1;
        this.vfx.spawnRing(landPos, { color: 0xff5a28, startScale: 0.45, endScale: 5.6, life: 0.48 });
        this.vfx.spawnBurst(landPos.clone().add(new THREE.Vector3(0, 0.3, 0)), {
          count: 38,
          color: 0xd9c2a0,
          speed: 9.5,
          life: 0.58,
          size: 1.15,
        });
        this.vfx.spawnBurst(landPos.clone().add(new THREE.Vector3(0, 0.35, 0)), {
          count: 20,
          color: 0xff4c24,
          speed: 8.0,
          life: 0.48,
          size: 1.0,
        });
        player.applyGrabDamage(crashDmg, false, callbacks);
        callbacks.onCameraShake(0.68);
      }
      if (t >= 2.55) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 1.75;
        this.grabCooldown = 8.0;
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
        this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 5));
      }
      if (t >= 1.25) {
        const shouldShift = this.pendingThresholdAfterStandup || (this.phase === 1 && this.hp <= this.maxHp * 0.55);
        this.pendingThresholdAfterStandup = false;
        if (shouldShift) {
          this._startPhase2(callbacks);
        } else {
          this.state = 'NEUTRAL';
          this.attackCooldown = 0.52;
        }
      }
    } else if (this.state === 'PHASE_TRANSITION') {
      const t = this.stateTimer;
      this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 4));
      if (t < 1.45) {
        if (!this.swingFlags.warn1 && t >= 0.18) {
          this.swingFlags.warn1 = true;
          this.vfx.spawnRing(this.pos, { color: 0xff6b1c, startScale: 5.0, endScale: 0.6, life: 0.6 });
        }
        if (!this.swingFlags.warn2 && t >= 0.85) {
          this.swingFlags.warn2 = true;
          this.vfx.spawnRing(this.pos, { color: 0xff6b1c, startScale: 0.45, endScale: 5.5, life: 0.55 });
          callbacks.onCameraShake(0.24);
        }
        if (Math.random() < 0.6) {
          const ang = Math.random() * Math.PI * 2;
          const rad = 1.4 + Math.random() * 1.9;
          this.vfx.spawnBurst(
            this.pos.clone().add(new THREE.Vector3(Math.cos(ang) * rad, 0.35 + Math.random() * 1.4, Math.sin(ang) * rad)),
            { count: 1, color: 0xff7722, speed: 3.0, life: 0.42, gravity: -2.4, size: 0.82, upBias: 2.5 }
          );
        }
      }
      if (!this.swingFlags.burst && t >= 1.45) {
        this.swingFlags.burst = true;
        this.sound.playGroundSlam(true);
        if (this.rig.phase2Visuals) this.rig.phase2Visuals.visible = true;
        if (this.rig.p2BladeAura) this.rig.p2BladeAura.visible = true;
        if (this.rig.applyArmorPhase) this.rig.applyArmorPhase(2);
        this.rig.root.scale.setScalar(1.08);
        this.trail.setColor(0xff6b1c, 0.62);
        this.vfx.spawnRing(this.pos, { color: 0xff5a14, startScale: 0.6, endScale: 10.0, life: 0.65 });
        this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), {
          count: 52,
          color: 0xff7722,
          speed: 11.5,
          life: 0.78,
          gravity: 3.8,
          size: 1.35,
          upBias: 5.2,
        });
        callbacks.onCameraShake(0.68);
        if (dist < 6.4) {
          player.receiveBossAttack(
            { damage: 220, staminaDrain: 45, parryable: false, fire: true, knockback: 4.5 },
            this,
            callbacks
          );
        }
      }
      if (!this.swingFlags.burst2 && t >= 1.98) {
        this.swingFlags.burst2 = true;
        this.vfx.spawnRing(this.pos, { color: 0xffa838, startScale: 0.5, endScale: 6.8, life: 0.48 });
        callbacks.onCameraShake(0.32);
      }
      if (t >= this.transitionDuration) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.55;
      }
    } else if (this.state === 'STAGGERED') {
      // If parried: Boss stumbles backward while his greatsword is flung high off the player's shield!
      if (this.staggerFromParry && this.stateTimer < 0.36) {
        emitTrail = true;
        const back = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        this.pos.addScaledVector(back, 2.3 * (1 - this.stateTimer / 0.36) * dt);
      }

      // Pulse golden critical weakpoint on chest (fades in smoothly as he drops to his knee)
      const sigilFade = this.staggerFromParry ? Math.min(1, Math.max(0, (this.stateTimer - 0.32) / 0.25)) : Math.min(1, this.stateTimer / 0.2);
      const pulse = (0.65 + Math.sin(this.stateTimer * 12) * 0.35) * sigilFade;
      this.rig.critSigilMat.opacity = pulse;
      this.rig.critSigil.rotation.y += dt * 3.5;
      this.rig.critRing.scale.setScalar(0.95 + pulse * 0.25);

      const staggerDur = this.staggerFromParry ? 4.25 : 3.8;
      if (this.stateTimer >= staggerDur) {
        this.state = 'NEUTRAL';
        this.poise = 0;
        this.staggerFromParry = false;
        this.rig.critSigilMat.opacity = 0;
        this.attackCooldown = 0.7;
      }
    } else if (this.state === 'CRITICAL_VICTIM') {
      // Controlled by player's CRITICAL state
    }

    // Clamp to arena
    const rLen = Math.hypot(this.pos.x, this.pos.z);
    if (rLen > ARENA_RADIUS - 1.1) {
      const scale = (ARENA_RADIUS - 1.1) / rLen;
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

    const p2 = this.phase === 2;
    const roll = Math.random();

    // Punish Estus healing at mid/far range with fast lunge or fire wave!
    if (player.state === 'HEAL' && dist > 4.2) {
      this.currentAttack = p2 && roll < 0.45 ? 'EMBER_WAVE' : 'LUNGE_THRUST';
      return;
    }

    // Punish shield-turtling at close/mid range with the unblockable Grab Attack!
    if (player.isBlocking && dist < 5.2 && this.grabCooldown <= 0 && roll < 0.62) {
      this.currentAttack = 'GRAB_LUNGE';
      this.grabCooldown = 7.5;
      return;
    }

    if (dist > 7.2) {
      if (p2 && roll < 0.48) this.currentAttack = 'LEAP_FLAME_SLAM';
      else if (p2 && roll < 0.78) this.currentAttack = 'EMBER_WAVE';
      else this.currentAttack = 'LUNGE_THRUST';
    } else if (dist > 4.4) {
      if (roll < 0.24) this.currentAttack = 'LUNGE_THRUST';
      else if (roll < 0.44) this.currentAttack = 'DELAYED_SLAM';
      else if (roll < 0.62) this.currentAttack = 'ASHEN_UPPERCUT_SLAM';
      else if (this.grabCooldown <= 0 && roll < 0.76) {
        this.currentAttack = 'GRAB_LUNGE';
        this.grabCooldown = 7.5;
      } else if (p2 && roll < 0.89) this.currentAttack = 'LEAP_FLAME_SLAM';
      else this.currentAttack = 'SLASH_COMBO';
    } else {
      // Close range duel!
      if (roll < 0.24) this.currentAttack = 'SLASH_COMBO';
      else if (roll < 0.42) this.currentAttack = 'ASHEN_UPPERCUT_SLAM';
      else if (roll < 0.58) this.currentAttack = 'BACKSTEP_CLEAVE';
      else if (roll < 0.72) this.currentAttack = 'DELAYED_SLAM';
      else if (this.grabCooldown <= 0 && roll < 0.84) {
        this.currentAttack = 'GRAB_LUNGE';
        this.grabCooldown = 7.5;
      } else if (roll < 0.94) this.currentAttack = 'CINDER_RAKE';
      else this.currentAttack = p2 ? 'EMBER_WAVE' : 'SLASH_COMBO';
    }
  }

  _showParryGlint(intensity, danger = false) {
    this.rig.parryGlintMat.color.setHex(danger ? 0xff3b3b : 0xffe488);
    this.rig.parryGlintMat.opacity = Math.min(1, intensity);
    this.rig.parryGlint.scale.setScalar(0.75 + intensity * 0.7);
    this.rig.parryGlint.rotation.z += 0.25;
  }

  _tryBladeSegmentHit(player, { radius = 0.85, damage, staminaDrain, parryable, fire = false, knockback = 2.4 }, callbacks, dt = 0) {
    const sampleAt = (timeVal) => {
      const savedT = this.attackTimer;
      this.attackTimer = timeVal;
      this.rig.root.rotation.y = this.yaw;
      this._animatePose(0);
      this.rig.root.updateMatrixWorld(true);
      this.attackTimer = savedT;

      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      this.rig.swordBase.getWorldPosition(a);
      this.rig.swordTip.getWorldPosition(b);

      const vx = b.x - a.x;
      const vz = b.z - a.z;
      const wx = player.pos.x - a.x;
      const wz = player.pos.z - a.z;
      const lenSq = vx * vx + vz * vz;
      const u = lenSq > 1e-5 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
      const closestY = a.y + u * (b.y - a.y);
      // Do not hit a standing knight if the blade segment closest to them is still way overhead
      if (closestY > 2.35) return false;
      const dist = Math.hypot(player.pos.x - (a.x + u * vx), player.pos.z - (a.z + u * vz));
      return dist <= radius;
    };

    let hit = false;
    if (dt > 0.02) {
      hit = sampleAt(Math.max(0, this.attackTimer - dt * 0.5));
    }
    if (!hit) {
      hit = sampleAt(this.attackTimer);
    }
    if (!hit) return false;

    const result = player.receiveBossAttack(
      { damage, staminaDrain, parryable, fire, knockback },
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

  _updateAttack(dt, player, dist, targetYaw, callbacks) {
    this.attackTimer += dt;
    const t = this.attackTimer;
    const p2 = this.phase === 2;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let trail = false;

    // 1. SLASH_COMBO (2 hits in Phase 1, 3 hits with overhead slam in Phase 2)
    if (this.currentAttack === 'SLASH_COMBO') {
      // Hit 1: visual swing 0.56s-0.78s, exact 3D blade-segment hit check!
      if (t < 0.50) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
      if (t >= 0.38 && t < 0.63) this._showParryGlint((t - 0.38) / 0.25);
      if (t >= 0.56 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(false, p2);
      }
      if (t >= 0.56 && t <= 0.80) {
        trail = true;
        this.pos.addScaledVector(fwd, 4.0 * dt);
        if (t >= 0.59 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.94, damage: p2 ? 195 : 165, staminaDrain: 30, parryable: true, fire: p2 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }

      // Hit 2 (Rising Backhand): visual swing 1.14s-1.38s, exact 3D blade-segment hit check!
      if (t > 0.80 && t < 1.10) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8.5);
      if (t >= 0.96 && t < 1.21) this._showParryGlint((t - 0.96) / 0.25);
      if (t >= 1.14 && !this.swingFlags.s2) {
        this.swingFlags.s2 = true;
        this.sound.playBossSwing(false, p2);
      }
      if (t >= 1.14 && t <= 1.38) {
        trail = true;
        this.pos.addScaledVector(fwd, 4.4 * dt);
        if (t >= 1.17 && !this.swingFlags.h2) {
          if (this._tryBladeSegmentHit(player, { radius: 0.94, damage: p2 ? 210 : 180, staminaDrain: 34, parryable: true, fire: p2 }, callbacks, dt)) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }

      // Phase 2 Finisher (Hit 3 Overhead Slam): visual 1.88s-2.10s
      if (p2) {
        if (t > 1.38 && t < 1.82) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7);
        if (t >= 1.70 && t < 1.96) this._showParryGlint((t - 1.70) / 0.26);
        if (t >= 1.88 && !this.swingFlags.s3) {
          this.swingFlags.s3 = true;
          this.sound.playBossSwing(true, true);
        }
        if (t >= 1.88 && t <= 2.10) {
          trail = true;
          this.pos.addScaledVector(fwd, 4.8 * dt);
          if (t >= 1.92 && !this.swingFlags.h3) {
            if (this._tryBladeSegmentHit(player, { radius: 1.0, damage: 270, staminaDrain: 46, parryable: true, fire: true, knockback: 3.4 }, callbacks, dt)) {
              this.swingFlags.h3 = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
        if (t >= 2.04 && !this.swingFlags.slam3) {
          this.swingFlags.slam3 = true;
          const impactPos = this._getBladeTipGroundPos();
          this.sound.playGroundSlam(true);
          this.vfx.spawnRing(impactPos, { color: 0xff6b1c, startScale: 0.4, endScale: 4.5, life: 0.4 });
          callbacks.onCameraShake(0.35);
        }
      }

      const endTime = p2 ? 2.85 : 2.05;
      if (t >= endTime) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.65 : 0.88;
      }
    }

    // 2. DELAYED_SLAM — Classic Souls delayed overhead smash with exact 3D blade-segment hitbox!
    else if (this.currentAttack === 'DELAYED_SLAM') {
      if (t < 0.88) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 6);
      // Clear parry glint right as the delayed descent begins
      if (t >= 0.78 && t < 1.04) this._showParryGlint((t - 0.78) / 0.26);
      if (t >= 0.96 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 0.96 && t <= 1.18) {
        trail = true;
        this.pos.addScaledVector(fwd, 5.4 * dt);
        if (t >= 0.99 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 1.0, damage: p2 ? 290 : 250, staminaDrain: 46, parryable: true, fire: p2, knockback: 3.8 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.12 && !this.swingFlags.slam) {
        this.swingFlags.slam = true;
        const impactPos = this._getBladeTipGroundPos();
        this.sound.playGroundSlam(p2);
        this.vfx.spawnRing(impactPos, { color: p2 ? 0xff621a : 0xdcc7a1, startScale: 0.4, endScale: 4.8, life: 0.44 });
        this.vfx.spawnBurst(impactPos.clone().add(new THREE.Vector3(0, 0.25, 0)), {
          count: 20,
          color: p2 ? 0xff7b26 : 0xc9bca4,
          speed: 7,
          life: 0.45,
          size: 0.95,
        });
        callbacks.onCameraShake(0.42);
      }
      if (t >= 2.45) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.95 : 1.25;
      }
    }

    // 3. LUNGE_THRUST — Fast piercing gap closer with TRUE 3D blade-segment hitbox!
    else if (this.currentAttack === 'LUNGE_THRUST') {
      if (t < 0.50) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.36 && t < 0.64) this._showParryGlint((t - 0.36) / 0.28);
      if (t >= 0.54 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(false, p2);
      }
      if (t >= 0.54 && t <= 0.84) {
        trail = true;
        this.pos.addScaledVector(fwd, (dist < 2.4 ? 9.0 : 19.0) * dt);
        // Active once the horizontal thrust extends forward; checks exact 3D blade segment!
        if (t >= 0.56 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.68, damage: p2 ? 235 : 200, staminaDrain: 36, parryable: true, fire: p2, knockback: 3.2 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.58) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.65 : 0.9;
      }
    }

    // 4. CINDER_RAKE — Plunges greatsword tip into the stones, drags back & rips open an erupting Wall of Fire!
    // Unparryable (red glint — erupting ground flames cannot be parried; roll through or evade!)
    else if (this.currentAttack === 'CINDER_RAKE') {
      if (t < 0.54) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7);
      // Slight backward drag-step when player is point-blank so the 3.25m flame arc lands squarely on melee range!
      if (t < 0.56 && dist < 2.85) {
        this.pos.addScaledVector(fwd, -2.4 * dt);
      }
      if (t >= 0.22 && t < 0.62) this._showParryGlint((t - 0.22) / 0.40, true);
      if (t >= 0.28 && t <= 0.68 && Math.random() < 0.65) {
        const sparkPos = this._getBladeTipGroundPos();
        this.vfx.spawnBurst(sparkPos, {
          count: 2,
          color: p2 ? 0xff5a18 : 0xff9b3a,
          speed: 4.2,
          life: 0.28,
          gravity: 9,
          size: 0.75,
          upBias: 2.8,
        });
      }
      if (t >= 0.56 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 0.56 && t <= 0.88) {
        trail = true;
      }
      if (t >= 0.64 && !this.swingFlags.wall) {
        this.swingFlags.wall = true;
        this.vfx.spawnFlameWall(this.pos, fwd, {
          phase2: p2,
          damage: p2 ? 255 : 220,
          arenaRadius: ARENA_RADIUS - 0.9,
        });
        callbacks.onCameraShake(0.24);
      }
      if (t >= 2.05) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.05 : 1.32;
      }
    }

    // 5. LEAP_FLAME_SLAM (Phase 2) — Leaps into air and crashes with ember shockwave (crimson warning glint!)
    else if (this.currentAttack === 'LEAP_FLAME_SLAM') {
      if (t < 0.42) {
        if (t >= 0.14) this._showParryGlint((t - 0.14) / 0.28, true);
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
        this.leapStart.copy(this.pos);
        // Aim slightly short of player's current spot
        this.leapTarget.copy(player.pos);
      } else if (t <= 1.04) {
        trail = true;
        const p = Math.min(1, (t - 0.42) / 0.62);
        this.pos.lerpVectors(this.leapStart, this.leapTarget, p);
        this.pos.y = Math.sin(p * Math.PI) * 5.2;
        if (!this.swingFlags.s1 && p > 0.55) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, true);
        }
      } else {
        this.pos.y = 0;
        if (!this.swingFlags.slam) {
          this.swingFlags.slam = true;
          this.sound.playGroundSlam(true);
          this.vfx.spawnRing(this.pos, { color: 0xff5a14, startScale: 0.6, endScale: 7.4, life: 0.48 });
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), {
            count: 38,
            color: 0xff7722,
            speed: 10.5,
            life: 0.6,
            size: 1.2,
          });
          callbacks.onCameraShake(0.6);
          if (dist < 5.4) {
            player.receiveBossAttack(
              { damage: 295, staminaDrain: 52, parryable: false, fire: true, knockback: 4.5 },
              this,
              callbacks
            );
          }
        }
      }
      if (t >= 2.48) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = 1.28;
      }
    }

    // 6. EMBER_WAVE (Phase 2) — Wide flame slash that launches a traveling wave!
    else if (this.currentAttack === 'EMBER_WAVE') {
      if (t < 0.58) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
      if (t >= 0.42 && t < 0.69) this._showParryGlint((t - 0.42) / 0.27);
      if (t >= 0.62 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 0.62 && t <= 0.86) {
        trail = true;
        const volley = (this.swingFlags.volley ??= { hit: false });
        if (t >= 0.65 && !volley.hit) {
          if (this._tryBladeSegmentHit(player, { radius: 0.94, damage: 220, staminaDrain: 38, parryable: true, fire: true }, callbacks, dt)) {
            volley.hit = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
        if (!this.swingFlags.wave && t >= 0.79) {
          this.swingFlags.wave = true;
          const spawnPos = this.pos.clone().addScaledVector(fwd, 2.2);
          this.vfx.spawnFireWave(spawnPos, fwd, 215, { volley });
        }
      }
      if (t >= 1.56) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.72;
      }
    }

    // 7. GRAB_LUNGE — Unblockable, unparryable dark-ember gauntlet grab (deliberate telegraph -> roll!)
    else if (this.currentAttack === 'GRAB_LUNGE') {
      if (t < 0.92) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8.5);
        if (!this.swingFlags.warn) {
          this.swingFlags.warn = true;
          this.sound.playGrabTelegraph();
        }
        // Bright pulsing crimson-violet gauntlet warning aura!
        const pulse = Math.min(1, t / 0.55) * (0.78 + Math.sin(t * 28) * 0.22);
        this.rig.grabGlowMat.opacity = pulse;
        this.rig.grabLight.intensity = 12 * pulse;
        this.rig.grabGlow.scale.setScalar(0.8 + pulse * 0.55);
        this.rig.grabGlow.rotation.y += dt * 8;
        this.rig.grabRing.scale.setScalar(0.85 + pulse * 0.45);
      } else if (t <= 1.30) {
        this.rig.grabGlowMat.opacity = 1.0;
        this.rig.grabLight.intensity = 15;
        this.rig.grabGlow.rotation.y += dt * 12;
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(false, true);
        }
        this.pos.addScaledVector(fwd, 12.0 * dt);

        if (t >= 0.98 && !this.swingFlags.h1) {
          // Check actual 3D glowing gauntlet world position on the exact current frame!
          this.rig.root.rotation.y = this.yaw;
          this._animatePose(0);
          this.rig.root.updateMatrixWorld(true);
          const handPos = new THREE.Vector3();
          this.rig.grabAnchor.getWorldPosition(handPos);
          const dHand = Math.hypot(player.pos.x - handPos.x, player.pos.z - handPos.z);
          if (dHand <= 1.25) {
            this.swingFlags.h1 = true;
            const caught = player.receiveBossGrab(this, callbacks);
            if (caught) {
              this.state = 'GRAB_EXECUTION';
              this.stateTimer = 0;
              this.grabStage1Done = false;
              this.grabStage2Done = false;
              this.swingFlags.throwSwoosh = false;
              this.sound.playGrabCatch();
              callbacks.onBossGrabCatch();
              return false;
            }
          }
        }
      }

      // Generous whiff recovery punish window if the player rolled cleanly past!
      if (t >= 2.82) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.05 : 1.32;
      }
    }

    // 8. BACKSTEP_CLEAVE — Agile tactical hop-back -> coiled ember glint -> explosive lunging horizontal cleave!
    else if (this.currentAttack === 'BACKSTEP_CLEAVE') {
      if (t < 0.34) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
        if (dist < 3.8) this.pos.addScaledVector(fwd, -7.2 * dt);
        if (!this.swingFlags.hop) {
          this.swingFlags.hop = true;
          this.sound.playRoll();
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.25, 0)), { count: 14, color: 0xff8a3d, speed: 4.5, life: 0.38, size: 0.85 });
        }
      } else if (t < 0.66) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
        if (t >= 0.42) this._showParryGlint((t - 0.42) / 0.26);
      } else if (t <= 0.96) {
        trail = true;
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, p2);
        }
        this.pos.addScaledVector(fwd, (dist > 2.2 ? 15.5 : 8.5) * dt);
        if (t >= 0.70 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.98, damage: p2 ? 225 : 190, staminaDrain: 36, parryable: true, fire: p2, knockback: 3.4 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.68) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.58 : 0.80;
      }
    }

    // 9. ASHEN_UPPERCUT_SLAM — Low rising flame uppercut chaining into an overhead greatsword earth-crush!
    else if (this.currentAttack === 'ASHEN_UPPERCUT_SLAM') {
      // Hit 1: Low rising diagonal cleave (0.48 -> 0.72s)
      if (t < 0.44) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
      if (t >= 0.28 && t < 0.54) this._showParryGlint((t - 0.28) / 0.26);
      if (t >= 0.48 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(false, p2);
      }
      if (t >= 0.48 && t <= 0.72) {
        trail = true;
        this.pos.addScaledVector(fwd, 5.4 * dt);
        if (t >= 0.52 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.96, damage: p2 ? 195 : 165, staminaDrain: 30, parryable: true, fire: p2, knockback: 1.5 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      // Hit 2: Overhead cinder crush (1.06 -> 1.32s)
      if (t > 0.74 && t < 1.02) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9.5);
      if (t >= 0.86 && t < 1.12) this._showParryGlint((t - 0.86) / 0.26);
      if (t >= 1.06 && !this.swingFlags.s2) {
        this.swingFlags.s2 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 1.06 && t <= 1.32) {
        trail = true;
        this.pos.addScaledVector(fwd, 7.2 * dt);
        if (t >= 1.10 && !this.swingFlags.h2) {
          if (this._tryBladeSegmentHit(player, { radius: 1.04, damage: p2 ? 275 : 235, staminaDrain: 44, parryable: true, fire: true, knockback: 3.8 }, callbacks, dt)) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.28 && !this.swingFlags.slam) {
        this.swingFlags.slam = true;
        const imp = this.pos.clone().addScaledVector(fwd, 2.0);
        imp.y = 0.1;
        this.sound.playGroundSlam(p2);
        this.vfx.spawnRing(imp, { color: 0xff6b22, startScale: 0.45, endScale: 4.8, life: 0.44 });
        callbacks.onCameraShake(0.42);
      }
      if (t >= 2.48) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.00 : 1.28;
      }
    }

    return trail;
  }

  _animateDeath(dt) {
    const r = this.rig;
    const t = this.stateTimer;

    // 3-Stage Noble Dark Souls Lord Death:
    // Stage 1 (0 -> 0.72s): Clutch chest, plant greatsword into stone, drop onto one knee
    // Stage 2 (0.72 -> 1.32s): Weakly look up as Hollow Crown ember eyes & blade extinguish
    // Stage 3 (1.32 -> 2.85s): Slump sideways onto the stones and dissolve into rising golden ash!
    if (t < 0.72) {
      const p = t / 0.72;
      const e = p * p * (3 - 2 * p);
      // Slight backward stagger on first 0.25s
      if (t < 0.25) {
        const back = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        this.pos.addScaledVector(back, 1.6 * (1 - t / 0.25) * dt);
      }
      r.body.position.y = 1.48 + (0.94 - 1.48) * e;
      r.body.rotation.set(0, 0, 0);
      r.torso.rotation.set(0.28 * e, -0.18 * e, 0);
      r.head.rotation.set(0.36 * e, 0, 0);
      // Kneel onto one knee
      r.leftLeg.rotation.x = -0.82 * e;
      r.rightLeg.rotation.x = 0.90 * e;
      // Right hand plants massive greatsword downward to prop himself up
      r.rightShoulder.rotation.set(-0.55 * e, 0.22 * e, -0.35 * e);
      r.swordPivot.rotation.set(1.22 * e, 0, 0);
      // Left gauntleted hand clutches his wounded chest!
      r.leftShoulder.rotation.set(-1.12 * e, -0.62 * e, -0.32 * e);

      if (!this.deathKneeDone && t >= 0.60) {
        this.deathKneeDone = true;
        this.sound.playRoll();
        this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.15, 0)), {
          count: 14,
          color: 0xc2b59c,
          speed: 4.0,
          life: 0.45,
          gravity: 9,
          size: 0.85,
          upBias: 1.4,
        });
      }
    } else if (t < 1.32) {
      const p = (t - 0.72) / 0.60;
      const e = p * (2 - p);
      const tremor = Math.sin(t * 28) * 0.018 * (1 - p * 0.5);
      r.body.position.y = 0.94;
      r.body.rotation.set(0, 0, 0);
      // Weakly lifts crowned head one last time as the ember in his eyes dies out
      r.torso.rotation.set(0.28 - 0.10 * e + tremor, -0.18, 0.06 * e);
      r.head.rotation.set(0.36 - 0.58 * e, 0.10 * e, 0);
      r.leftLeg.rotation.x = -0.82;
      r.rightLeg.rotation.x = 0.90;
      r.rightShoulder.rotation.set(-0.55, 0.22, -0.35);
      r.swordPivot.rotation.set(1.22, 0, 0);
      r.leftShoulder.rotation.set(-1.12, -0.62, -0.32);

      // Extinguish glowing ember eyes & blade core!
      r.emberMat.emissiveIntensity = Math.max(0, 1.6 * (1 - p));
      r.bladeCoreMat.emissiveIntensity = Math.max(0, r.bladeCoreMat.emissiveIntensity * (1 - dt * 3.5));
    } else {
      const p = Math.min(1, (t - 1.32) / 0.75);
      const e = p * p * (3 - 2 * p);
      // Strength gives out -> slumps sideways/forward off the planted sword onto the floor
      r.body.position.y = 0.94 + (0.42 - 0.94) * e;
      r.body.rotation.set(0.22 * e, 0, 0.58 * e);
      r.torso.rotation.set(0.18 + 0.78 * e, -0.18 + 0.35 * e, 0.06 + 0.38 * e);
      r.head.rotation.set(-0.22 + 0.72 * e, 0.10 * (1 - e), 0.22 * e);
      r.leftLeg.rotation.x = -0.82 + 0.45 * e;
      r.rightLeg.rotation.x = 0.90 - 0.50 * e;
      // Right arm slips limp off greatsword; left arm falls to the flagstones
      r.rightShoulder.rotation.set(-0.55 + 0.35 * e, 0.22 * (1 - e), -0.35 - 0.75 * e);
      r.swordPivot.rotation.set(1.22 - 0.42 * e, 0, -0.35 * e);
      r.leftShoulder.rotation.set(-1.12 + 0.85 * e, -0.62 * (1 - e), -0.32 + 1.15 * e);
      r.emberMat.emissiveIntensity = 0;
      r.bladeCoreMat.emissiveIntensity = 0;

      if (!this.deathFallDone && t >= 1.88) {
        this.deathFallDone = true;
        this.sound.playRoll();
        this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.2, 0)), {
          count: 18,
          color: 0xc2b59c,
          speed: 4.5,
          life: 0.55,
          gravity: 8,
          size: 0.9,
          upBias: 1.5,
        });
      }
    }

    // Continuous Souls-style rising golden ash & ember stream as Ashval dissolves!
    if (t >= 0.9 && t <= 2.9 && Math.random() < 0.75) {
      const ashPos = this.pos.clone().add(
        new THREE.Vector3(
          (Math.random() - 0.5) * 1.6,
          0.35 + Math.random() * 1.4,
          (Math.random() - 0.5) * 1.6
        )
      );
      this.vfx.spawnBurst(ashPos, {
        count: 2,
        color: Math.random() < 0.65 ? 0xffcb66 : 0xff7a2e,
        speed: 1.6,
        life: 1.25,
        gravity: -2.2,
        size: 0.85,
        upBias: 2.0,
      });
    }

    // Smoothly dissolve fallen armor into ash between 1.95s -> 2.85s
    if (t >= 1.95) {
      const fade = Math.min(1, (t - 1.95) / 0.90);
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

  _animatePose(dt) {
    const r = this.rig;
    r.body.position.y = 1.48;
    r.body.rotation.set(0, 0, 0);
    r.torso.rotation.set(0, 0, 0);
    r.head.rotation.set(0, 0, 0);
    if (this.state !== 'STAGGERED') {
      r.critSigilMat.opacity = 0;
    }

    let rShX = -0.32;
    let rShY = 0;
    let rShZ = -0.22;
    let swX = 0.45;
    let swY = 0;
    let swZ = 0;
    let lShX = -0.25;
    let lShZ = 0.25;

    const legSwing = Math.sin(this.walkCycle) * 0.42;
    r.leftLeg.rotation.x = legSwing;
    r.rightLeg.rotation.x = -legSwing;
    r.capePivot.rotation.x = 0.14 + Math.abs(legSwing) * 0.3;

    if (this.state === 'STAGGERED') {
      const st = this.stateTimer;
      if (this.staggerFromParry && st < 0.76) {
        if (st < 0.42) {
          // Stage 1 (0 -> 0.42s): Greatsword violently deflected UP & BACK-RIGHT off the player's shield!
          const p = st / 0.42;
          const whip = 1 - Math.pow(1 - p, 3);
          r.body.position.y = 1.48 - 0.08 * whip;
          r.torso.rotation.x = -0.46 * whip; // Jolted backward wide-open!
          r.torso.rotation.y = -0.92 * whip; // Torso twisted open to the right
          r.head.rotation.x = -0.38 * whip;
          r.head.rotation.y = -0.35 * whip;
          // Greatsword arm flung high and wide to the right!
          rShX = -0.5 - 2.15 * whip;
          rShY = -1.15 * whip;
          rShZ = -1.28 * whip;
          swX = 0.35 - 0.95 * whip;
          swZ = -0.65 * whip;
          // Left arm flails outward for balance
          lShX = -0.85 * whip;
          lShZ = 1.15 * whip;
          r.leftLeg.rotation.x = 0.28 * whip;
          r.rightLeg.rotation.x = -0.32 * whip;
        } else {
          // Stage 2 (0.42 -> 0.76s): Loses balance and collapses smoothly onto one knee!
          const p = (st - 0.42) / 0.34;
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.40 + (0.98 - 1.40) * e;
          r.torso.rotation.x = -0.46 + (0.24 - -0.46) * e;
          r.torso.rotation.y = -0.92 * (1 - e);
          r.head.rotation.x = -0.38 + (0.35 - -0.38) * e;
          r.head.rotation.y = -0.35 * (1 - e);
          rShX = -2.65 + (-0.15 - -2.65) * e;
          rShY = -1.15 * (1 - e);
          rShZ = -1.28 + (-0.78 - -1.28) * e;
          swX = -0.60 + (1.05 - -0.60) * e;
          swZ = -0.65 * (1 - e);
          lShX = -0.85 + (-0.15 - -0.85) * e;
          lShZ = 1.15 + (0.68 - 1.15) * e;
          r.leftLeg.rotation.x = 0.28 + (-0.75 - 0.28) * e;
          r.rightLeg.rotation.x = -0.32 + (0.85 - -0.32) * e;
        }
      } else {
        // Kneeling stagger (with smooth knee-drop AND smooth rise over final 0.38s before timeout!)
        const staggerDur = this.staggerFromParry ? 4.25 : 3.8;
        const drop = this.staggerFromParry ? 1 : Math.min(1, st / 0.30);
        const rise = st > staggerDur - 0.38 ? Math.min(1, (st - (staggerDur - 0.38)) / 0.38) : 0;
        const kneel = drop * (2 - drop) * (1 - rise * rise * (3 - 2 * rise));
        r.body.position.y = 1.48 + (0.98 - 1.48) * kneel;
        r.torso.rotation.x = 0.24 * kneel;
        r.head.rotation.x = 0.35 * kneel;
        r.leftLeg.rotation.x = -0.75 * kneel;
        r.rightLeg.rotation.x = 0.85 * kneel;
        rShX = -0.32 + (-0.15 - -0.32) * kneel;
        rShZ = -0.22 + (-0.78 - -0.22) * kneel;
        swX = 0.45 + (1.05 - 0.45) * kneel;
        lShX = -0.25 + (-0.15 - -0.25) * kneel;
        lShZ = 0.25 + (0.68 - 0.25) * kneel;
      }
    } else if (this.state === 'CRITICAL_VICTIM') {
      const t = this.stateTimer;
      if (t < 0.34) {
        // Still kneeling exposed as knight aims and plunges forward
        r.body.position.y = 0.98;
        r.torso.rotation.x = 0.24;
        r.head.rotation.x = 0.35;
        r.leftLeg.rotation.x = -0.75;
        r.rightLeg.rotation.x = 0.85;
        rShX = -0.15;
        rShZ = -0.78;
        lShX = -0.15;
        lShZ = 0.68;
      } else if (t < 1.02) {
        // Impaled! Stays kneeling pinned on the blade while head & shoulders arch back in agony
        const imp = Math.min(1, (t - 0.34) / 0.16);
        const e = 1 - Math.pow(1 - imp, 2.5);
        r.body.position.y = 0.98 + 0.06 * e;
        r.torso.rotation.x = 0.24 + (-0.08 - 0.24) * e + Math.sin(t * 46) * 0.025;
        r.head.rotation.x = 0.35 + (-0.45 - 0.35) * e;
        r.leftLeg.rotation.x = -0.75;
        r.rightLeg.rotation.x = 0.85;
        rShX = -0.15 - 0.35 * e;
        rShZ = -0.78 - 0.30 * e;
        lShX = -0.15 - 0.45 * e;
        lShZ = 0.68 + 0.45 * e;
      } else {
        // Sword violently ripped out -> blown backward onto one knee, ready for weighted CRITICAL_RECOVER stand-up!
        const p = Math.min(1, (t - 1.02) / 0.28);
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 1.04 + (0.90 - 1.04) * e;
        r.torso.rotation.x = -0.08 + (-0.44 - -0.08) * e;
        r.head.rotation.x = -0.45;
        r.leftLeg.rotation.x = -0.75;
        r.rightLeg.rotation.x = 0.85;
        rShX = -0.50 + (-0.18 - -0.50) * e;
        rShZ = -1.08 + (-1.12 - -1.08) * e;
        swX = 0.45 + (0.95 - 0.45) * e;
        lShX = -0.60 + (-0.18 - -0.60) * e;
        lShZ = 1.13 + (1.08 - 1.13) * e;
      }
    } else if (this.state === 'CRITICAL_RECOVER') {
      // Weighty 3-stage stand-up animation after Critical Riposte (1.25s)
      const t = this.stateTimer;
      if (t < 0.36) {
        const p = t / 0.36;
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 0.90 + (0.82 - 0.90) * e;
        r.torso.rotation.x = -0.44 + (0.38 - -0.44) * e;
        r.head.rotation.x = -0.45 + (0.36 - -0.45) * e;
        r.leftLeg.rotation.x = -0.75;
        r.rightLeg.rotation.x = 0.85;
        rShX = -0.18 + (-0.72 - -0.18) * e;
        rShZ = -1.12 + (-0.32 - -1.12) * e;
        swX = 0.95 + (1.08 - 0.95) * e;
        lShX = -0.18 + (-1.05 - -0.18) * e;
        lShZ = 1.08 + (0.22 - 1.08) * e;
      } else if (t < 0.92) {
        const p = (t - 0.36) / 0.56;
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 0.82 + (1.48 - 0.82) * e;
        r.torso.rotation.x = 0.38 + (0.08 - 0.38) * e;
        r.head.rotation.x = 0.36 + (0.06 - 0.36) * e;
        r.leftLeg.rotation.x = -0.75 * (1 - e);
        r.rightLeg.rotation.x = 0.85 * (1 - e);
        rShX = -0.72 + (-0.50 - -0.72) * e;
        rShZ = -0.32 + (-0.24 - -0.32) * e;
        swX = 1.08 + (0.55 - 1.08) * e;
        lShX = -1.05 + (-0.42 - -1.05) * e;
        lShZ = 0.22 + (0.25 - 0.22) * e;
      } else {
        const p = Math.min(1, (t - 0.92) / 0.33);
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 1.48;
        r.torso.rotation.x = 0.08 * (1 - e);
        r.head.rotation.x = 0.06 * (1 - e);
        r.leftLeg.rotation.x = 0;
        r.rightLeg.rotation.x = 0;
        rShX = -0.50 + (-0.32 - -0.50) * e;
        rShZ = -0.24 + (-0.22 - -0.24) * e;
        swX = 0.55 + (0.45 - 0.55) * e;
        lShX = -0.42 + (-0.25 - -0.42) * e;
        lShZ = 0.25;
      }
    } else if (this.state === 'GRAB_EXECUTION') {
      const t = this.stateTimer;
      if (t < 0.78) {
        // Stage 1: Clamp onto knight and slowly hoist high into the air with left gauntlet!
        const p = t / 0.78;
        const e = 1 - Math.pow(1 - p, 2.4);
        const tX = -0.14 * e;
        r.torso.rotation.y = 0.28 * e;
        r.torso.rotation.x = tX;
        lShX = -1.45 + (-2.52 - -1.45) * e;
        lShZ = 0.15 + (0.08 - 0.15) * e;
        rShX = 0.13 + (0.25 - 0.13) * e;
        rShZ = -0.57 + (-0.45 - -0.57) * e;
        swX = -(tX + rShX) - 0.18;
      } else if (t < 1.44) {
        // Stage 2: Channel ember crush, then wind left arm back like a catapult to hurl the knight!
        const wind = Math.max(0, (t - 1.10) / 0.34);
        const e = wind * wind * (3 - 2 * wind);
        const shake = Math.sin(t * 48) * 0.025 * (1 - wind);
        const tX = -0.18 - 0.12 * e + shake;
        r.torso.rotation.y = 0.28 + 0.62 * e;
        r.torso.rotation.x = tX;
        lShX = -2.52 - 0.42 * e + shake;
        lShZ = 0.08 + 0.35 * e;
        rShX = 0.3;
        rShZ = -0.5;
        swX = -(tX + rShX) - 0.18;
      } else if (t < 1.72) {
        // Stage 3: Explosive forward hurl flinging the knight across the colosseum!
        const p = (t - 1.44) / 0.28;
        const e = 1 - Math.pow(1 - p, 2.8);
        const tX = -0.30 + 0.58 * e;
        r.torso.rotation.y = 0.90 - 1.75 * e;
        r.torso.rotation.x = tX;
        lShX = -2.94 + 1.78 * e;
        lShZ = 0.43 - 0.85 * e;
        rShX = 0.3;
        rShZ = -0.5;
        swX = -(tX + rShX) - 0.18;
      } else {
        // Stage 4: Follow-through watching knight crash across arena, then return to stance
        const p = Math.min(1, (t - 1.72) / 0.83);
        const e = p * p * (3 - 2 * p);
        r.torso.rotation.y = -0.85 * (1 - e);
        r.torso.rotation.x = 0.28 * (1 - e);
        lShX = -1.16 + (-0.25 - -1.16) * e;
        lShZ = -0.42 + (0.25 - -0.42) * e;
        rShX = 0.3 * (1 - e) - 0.32 * e;
        rShZ = -0.5 * (1 - e) - 0.22 * e;
        swX = -0.76 + (0.45 - -0.76) * e;
      }
    } else if (this.state === 'PHASE_TRANSITION') {
      const t = this.stateTimer;
      if (t < 1.45) {
        // Stage 1 (0 -> 1.45s): Deep crouch & drive greatsword into stones gathering ember energy
        const p = Math.min(1, t / 0.78);
        const e = p * p * (3 - 2 * p);
        const tremor = t > 0.72 ? Math.sin(t * 42) * 0.02 : 0;
        r.body.position.y = 1.48 - 0.28 * e;
        r.torso.rotation.x = 0.32 * e + tremor;
        r.head.rotation.x = 0.26 * e;
        r.leftLeg.rotation.x = -0.40 * e;
        r.rightLeg.rotation.x = 0.40 * e;
        rShX = -0.32 + (-1.18 - -0.32) * e;
        rShY = 0.42 * e;
        swX = 0.45 + (1.50 - 0.45) * e;
        lShX = -0.25 + (-1.08 - -0.25) * e;
      } else if (t < 2.45) {
        // Stage 2 (1.45 -> 2.45s): Explosive ember eruption — wrench flaming greatsword skyward & roar!
        const p = Math.min(1, (t - 1.45) / 0.55);
        const e = 1 - Math.pow(1 - p, 2.6);
        r.body.position.y = 1.20 + (1.54 - 1.20) * e;
        r.torso.rotation.x = 0.32 + (-0.32 - 0.32) * e;
        r.head.rotation.x = 0.26 + (-0.32 - 0.26) * e;
        r.leftLeg.rotation.x = -0.40 * (1 - e);
        r.rightLeg.rotation.x = 0.40 * (1 - e);
        rShX = -1.18 + (-2.48 - -1.18) * e;
        rShY = 0.42 * (1 - e);
        rShZ = -0.22 + (-0.52 - -0.22) * e;
        swX = 1.50 + (-0.16 - 1.50) * e;
        lShX = -1.08 + (-1.68 - -1.08) * e;
        lShZ = 0.25 + (0.86 - 0.25) * e;
      } else {
        // Stage 3 (2.45 -> 3.35s): Smoothly settle back into Phase 2 combat stance
        const p = Math.min(1, (t - 2.45) / 0.90);
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 1.54 + (1.48 - 1.54) * e;
        r.torso.rotation.x = -0.32 * (1 - e);
        r.head.rotation.x = -0.32 * (1 - e);
        rShX = -2.48 + (-0.32 - -2.48) * e;
        rShZ = -0.52 + (-0.22 - -0.52) * e;
        swX = -0.16 + (0.45 - -0.16) * e;
        lShX = -1.68 + (-0.25 - -1.68) * e;
        lShZ = 0.86 + (0.25 - 0.86) * e;
      }
    } else if (this.state === 'ATTACK') {
      const t = this.attackTimer;
      if (this.currentAttack === 'SLASH_COMBO') {
        if (t < 0.56) {
          // Windup 1: Raise greatsword high over right shoulder with grounded athletic weight transfer
          const p = t / 0.56;
          const e = p * (2 - p);
          const tX = -0.12 * e;
          r.body.position.y = 1.48 - 0.06 * e;
          r.body.rotation.z = -0.08 * e;
          r.torso.rotation.y = -0.85 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.32 * e;
          r.rightLeg.rotation.x = 0.36 * e;
          rShX = -0.32 + (-1.95 - -0.32) * e;
          rShY = -0.45 * e;
          rShZ = -0.22 + (-0.45 - -0.22) * e;
          const targetSwX = -(tX + rShX) - 0.30;
          swX = 0.45 + (targetSwX - 0.45) * e;
          swZ = -0.35 * e;
          lShX = -0.25 + (-0.72 - -0.25) * e;
          lShZ = 0.25 + (0.18 - 0.25) * e;
        } else if (t < 0.86) {
          // Swing 1: Heavy High-Right -> Center Chest -> Low-Left Diagonal Cleave with forward stride!
          const p = Math.min(1, (t - 0.56) / 0.22);
          const e = p * p * (3 - 2 * p);
          const tX = -0.12 + 0.36 * e;
          r.body.position.y = 1.42 - 0.10 * e;
          r.body.rotation.z = -0.08 + 0.22 * e;
          r.torso.rotation.y = -0.85 + 1.85 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.32 + 0.80 * e;
          r.rightLeg.rotation.x = 0.36 - 0.82 * e;
          r.capePivot.rotation.x = 0.42 + 0.34 * Math.sin(e * Math.PI);
          rShX = -1.95 + 1.30 * e;
          rShY = -0.45 + 1.15 * e;
          rShZ = -0.45 + 0.85 * e;
          swX = -(tX + rShX) + (-0.30 + 0.62 * e);
          swZ = -0.35 + 0.83 * e;
          lShX = -0.72 + (-0.14 - -0.72) * e;
          lShZ = 0.18 + (0.72 - 0.18) * e;
        } else if (t < 1.14) {
          // Windup 2: Coil low-left for rising diagonal backhand
          const p = (t - 0.86) / 0.28;
          const tX = 0.24;
          r.body.position.y = 1.32 - 0.04 * p;
          r.body.rotation.z = 0.14 + 0.04 * p;
          r.torso.rotation.y = 1.00 + p * 0.08;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = 0.48;
          r.rightLeg.rotation.x = -0.46;
          rShX = -0.65;
          rShY = 0.70 + p * 0.08;
          rShZ = 0.40 + p * 0.06;
          swX = -(tX + rShX) + 0.32;
          swZ = 0.48;
          lShX = -0.14;
          lShZ = 0.72;
        } else if (t < 1.44) {
          // Swing 2: Low-Left -> Center Chest -> High-Right Rising Diagonal Backhand!
          const p = Math.min(1, (t - 1.14) / 0.22);
          const e = p * p * (3 - 2 * p);
          const tX = 0.24 - 0.38 * e;
          r.body.position.y = 1.28 + 0.20 * e;
          r.body.rotation.z = 0.18 - 0.30 * e;
          r.torso.rotation.y = 1.08 - 1.95 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = 0.48 - 0.94 * e;
          r.rightLeg.rotation.x = -0.46 + 0.96 * e;
          r.capePivot.rotation.x = 0.45 + 0.35 * Math.sin(e * Math.PI);
          rShX = -0.65 - 1.25 * e;
          rShY = 0.78 - 1.25 * e;
          rShZ = 0.46 - 0.90 * e;
          swX = -(tX + rShX) + (0.32 - 0.64 * e);
          swZ = 0.48 - 0.86 * e;
          lShX = -0.14 + (-0.62 - -0.14) * e;
          lShZ = 0.72 + (0.18 - 0.72) * e;
        } else if (this.phase === 1) {
          // Phase 1 smooth recovery back from Hit 2's high-right finish to combat stance!
          const p = Math.min(1, (t - 1.44) / 0.61);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.48;
          r.body.rotation.z = -0.12 * (1 - e);
          r.torso.rotation.y = -0.87 * (1 - e);
          r.torso.rotation.x = -0.14 * (1 - e);
          r.leftLeg.rotation.x = -0.46 * (1 - e);
          r.rightLeg.rotation.x = 0.50 * (1 - e);
          rShX = -1.90 + (-0.32 - -1.90) * e;
          rShY = -0.47 * (1 - e);
          rShZ = -0.44 + (-0.22 - -0.44) * e;
          swX = 1.72 + (0.45 - 1.72) * e;
          swZ = -0.38 * (1 - e);
          lShX = -0.62 + (-0.25 - -0.62) * e;
          lShZ = 0.18 + (0.25 - 0.18) * e;
        } else if (t < 1.88) {
          // Phase 2: Raise high overhead from Hit 2's high-right finish for Hit 3 Finisher!
          const p = (t - 1.44) / 0.44;
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.48 + 0.08 * e;
          r.body.rotation.z = -0.12 * (1 - e);
          r.torso.rotation.y = -0.87 + (0.14 - -0.87) * e;
          r.torso.rotation.x = -0.14 + (-0.22 - -0.14) * e;
          r.leftLeg.rotation.x = -0.46 + (-0.28 - -0.46) * e;
          r.rightLeg.rotation.x = 0.50 + (0.32 - 0.50) * e;
          rShX = -1.90 + (-2.45 - -1.90) * e;
          rShY = -0.47 + (0.14 - -0.47) * e;
          rShZ = -0.44 + (0.12 - -0.44) * e;
          swX = 1.72 + (0.65 - 1.72) * e;
          swZ = -0.38 + (-Math.PI * 0.5 - -0.38) * e;
          lShX = -0.62 + (-1.25 - -0.62) * e;
          lShZ = 0.18 + (0.25 - 0.18) * e;
        } else if (t < 2.24) {
          // Phase 2 Hit 3: Crushing centerline overhead slam planting blade edge onto the stones!
          const p = Math.min(1, (t - 1.88) / 0.18);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.56 - 0.30 * e;
          r.torso.rotation.y = 0.14 + 0.04 * e;
          r.torso.rotation.x = -0.22 + (0.38 - -0.22) * e;
          r.leftLeg.rotation.x = -0.28 + (-0.58 - -0.28) * e;
          r.rightLeg.rotation.x = 0.32 + (0.62 - 0.32) * e;
          r.capePivot.rotation.x = 0.55 + 0.38 * Math.sin(e * Math.PI);
          rShX = -2.45 + (-0.82 - -2.45) * e;
          rShY = 0.14 + 0.04 * e;
          rShZ = 0.12 + 0.04 * e;
          swX = 0.65 + (0.92 - 0.65) * e;
          swZ = -Math.PI * 0.5;
          lShX = -1.25 + (0.10 - -1.25) * e;
        } else {
          // Phase 2 Hit 3 smooth recovery pulling greatsword back up to neutral!
          const p = Math.min(1, (t - 2.24) / 0.61);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.26 + 0.22 * e;
          r.torso.rotation.y = 0.18 * (1 - e);
          r.torso.rotation.x = 0.38 * (1 - e);
          r.leftLeg.rotation.x = -0.58 * (1 - e);
          r.rightLeg.rotation.x = 0.62 * (1 - e);
          rShX = -0.82 + (-0.32 - -0.82) * e;
          rShY = 0.18 * (1 - e);
          rShZ = 0.16 + (-0.22 - 0.16) * e;
          swX = 0.92 + (0.45 - 0.92) * e;
          swZ = -Math.PI * 0.5 * (1 - e);
          lShX = 0.10 + (-0.25 - 0.10) * e;
        }
      } else if (this.currentAttack === 'DELAYED_SLAM') {
        if (t < 0.96) {
          // Smoothly hoist greatsword high overhead with ominous delayed pause (edge aligned vertically)!
          const p = Math.min(1, t / 0.48);
          const e = p * p * (3 - 2 * p);
          const tremor = t > 0.52 ? Math.sin(t * 28) * 0.015 : 0;
          r.body.position.y = 1.48 + 0.08 * e;
          r.torso.rotation.y = 0.14 * e;
          r.torso.rotation.x = -0.22 * e + tremor;
          r.leftLeg.rotation.x = -0.26 * e;
          r.rightLeg.rotation.x = 0.30 * e;
          rShX = -0.32 + (-2.45 - -0.32) * e;
          rShY = 0.14 * e;
          rShZ = -0.22 + (0.12 - -0.22) * e;
          lShX = -0.25 + (-1.35 - -0.25) * e;
          swX = 0.45 + (0.65 - 0.45) * e;
          swZ = -Math.PI * 0.5 * e;
        } else if (t < 1.38) {
          // Explosive centerline overhead slam planting blade edge onto the stones!
          const p = Math.min(1, (t - 0.96) / 0.18);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.56 - 0.30 * e;
          r.torso.rotation.y = 0.14 + 0.04 * e;
          r.torso.rotation.x = -0.22 + (0.38 - -0.22) * e;
          r.leftLeg.rotation.x = -0.26 + (-0.58 - -0.26) * e;
          r.rightLeg.rotation.x = 0.30 + (0.62 - 0.30) * e;
          r.capePivot.rotation.x = 0.55 + 0.38 * Math.sin(e * Math.PI);
          rShX = -2.45 + (-0.82 - -2.45) * e;
          rShY = 0.14 + 0.04 * e;
          rShZ = 0.12 + 0.04 * e;
          lShX = -1.35 + (0.10 - -1.35) * e;
          swX = 0.65 + (0.92 - 0.65) * e;
          swZ = -Math.PI * 0.5;
        } else {
          // Smooth recovery pulling greatsword up from the flagstones
          const p = Math.min(1, (t - 1.38) / 0.70);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.26 + 0.22 * e;
          r.torso.rotation.y = 0.18 * (1 - e);
          r.torso.rotation.x = 0.38 * (1 - e);
          r.leftLeg.rotation.x = -0.58 * (1 - e);
          r.rightLeg.rotation.x = 0.62 * (1 - e);
          rShX = -0.82 + (-0.32 - -0.82) * e;
          rShY = 0.18 * (1 - e);
          rShZ = 0.16 + (-0.22 - 0.16) * e;
          lShX = 0.10 + (-0.25 - 0.10) * e;
          swX = 0.92 + (0.45 - 0.92) * e;
          swZ = -Math.PI * 0.5 * (1 - e);
        }
      } else if (this.currentAttack === 'LUNGE_THRUST') {
        if (t < 0.54) {
          // Windup: Crouch low and pull greatsword HORIZONTALLY back by right hip aimed at player chest!
          const p = t / 0.54;
          const e = p * (2 - p);
          const tX = 0.24 * e;
          r.body.position.y = 1.48 - 0.36 * e;
          r.torso.rotation.y = -0.68 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.44 * e;
          r.rightLeg.rotation.x = 0.48 * e;
          rShX = -0.32 + (0.48 - -0.32) * e;
          rShZ = -0.22 - 0.15 * e;
          swX = -(tX + rShX) + 0.04;
          lShX = -0.25 + (-0.82 - -0.25) * e;
          lShZ = 0.25 + 0.38 * e;
        } else if (t < 0.96) {
          // Explosive forward thrust driving the 3.35m greatsword HORIZONTALLY straight at chest height (~1.4m)!
          const p = Math.min(1, (t - 0.54) / 0.16);
          const e = 1 - Math.pow(1 - p, 2.5);
          const tX = 0.24 + 0.18 * e;
          r.body.position.y = 1.12;
          r.torso.rotation.y = -0.68 + 0.92 * e;
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.44 - 0.34 * e;
          r.rightLeg.rotation.x = 0.48 + 0.34 * e;
          r.capePivot.rotation.x = 0.65 + 0.30 * e;
          rShX = 0.48 + (-1.42 - 0.48) * e;
          rShY = 0.16 * e;
          rShZ = -0.37 + 0.30 * e;
          swX = -(tX + rShX) + 0.02;
          lShX = -0.82 + (-0.08 - -0.82) * e;
          lShZ = 0.63 + 0.26 * e;
        } else {
          // Smooth recovery back to combat stance
          const p = Math.min(1, (t - 0.96) / 0.62);
          const e = p * p * (3 - 2 * p);
          const tX = 0.42 * (1 - e);
          r.body.position.y = 1.12 + 0.36 * e;
          r.torso.rotation.y = 0.24 * (1 - e);
          r.torso.rotation.x = tX;
          r.leftLeg.rotation.x = -0.78 * (1 - e);
          r.rightLeg.rotation.x = 0.82 * (1 - e);
          rShX = -1.42 + (-0.32 - -1.42) * e;
          rShY = 0.16 * (1 - e);
          rShZ = -0.07 + (-0.22 - -0.07) * e;
          swX = 1.02 * (1 - e) + 0.45 * e;
          lShX = -0.08 + (-0.25 - -0.08) * e;
          lShZ = 0.89 + (0.25 - 0.89) * e;
        }
      } else if (this.currentAttack === 'CINDER_RAKE') {
        if (t < 0.56) {
          // Stage 1: Crouch low & plunge greatsword tip onto the flagstones to drag-rake!
          const p = t / 0.56;
          const e = p * p * (3 - 2 * p);
          const tX = 0.34 * e;
          r.body.position.y = 1.48 - 0.26 * e;
          r.torso.rotation.x = tX;
          r.torso.rotation.y = -0.82 * e;
          rShX = -0.32 + (-0.62 - -0.32) * e;
          rShY = -0.35 * e;
          rShZ = -0.22 + (-0.30 - -0.22) * e;
          swX = 0.45 + (0.88 - 0.45) * e;
          swZ = -0.25 * e;
          lShX = -0.25 + (-0.65 - -0.25) * e;
          lShZ = 0.25 + 0.40 * e;
        } else if (t < 0.90) {
          // Stage 2: Explosive upward ground-rake ripping open the blazing Wall of Fire!
          const p = Math.min(1, (t - 0.56) / 0.26);
          const e = p * p * (3 - 2 * p);
          const tX = 0.34 + (-0.18 - 0.34) * e;
          r.body.position.y = 1.22 + (1.44 - 1.22) * e;
          r.torso.rotation.x = tX;
          r.torso.rotation.y = -0.82 + (0.86 - -0.82) * e;
          rShX = -0.62 + (-2.05 - -0.62) * e;
          rShY = -0.35 + (0.62 - -0.35) * e;
          rShZ = -0.30 + (0.42 - -0.30) * e;
          const endSwX = -(tX + rShX) - 0.38;
          swX = 0.88 + (endSwX - 0.88) * e;
          swZ = -0.25 + (0.42 - -0.25) * e;
          lShX = -0.65 + (-1.15 - -0.65) * e;
          lShZ = 0.65 + 0.25 * e;
        } else {
          // Stage 3: Smooth recovery back to combat stance
          const p = Math.min(1, (t - 0.90) / 0.76);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.44 + (1.48 - 1.44) * e;
          r.torso.rotation.x = -0.18 * (1 - e);
          r.torso.rotation.y = 0.86 * (1 - e);
          rShX = -2.05 + (-0.32 - -2.05) * e;
          rShY = 0.62 * (1 - e);
          rShZ = 0.42 + (-0.22 - 0.42) * e;
          swX = 1.85 + (0.45 - 1.85) * e;
          swZ = 0.42 * (1 - e);
          lShX = -1.15 + (-0.25 - -1.15) * e;
          lShZ = 0.90 + (0.25 - 0.90) * e;
        }
      } else if (this.currentAttack === 'LEAP_FLAME_SLAM') {
        if (t < 0.42) {
          // Smooth crouch coil before leaping (twisting greatsword blade edge into vertical plane!)
          const p = t / 0.42;
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.48 - 0.36 * e;
          r.torso.rotation.x = 0.34 * e;
          r.torso.rotation.y = 0.12 * e;
          r.leftLeg.rotation.x = -0.45 * e;
          r.rightLeg.rotation.x = 0.45 * e;
          rShX = -0.32 + (-2.05 - -0.32) * e;
          rShY = 0.12 * e;
          rShZ = -0.22 + (0.10 - -0.22) * e;
          lShX = -0.25 + (-0.95 - -0.25) * e;
          swX = 0.45 + (0.55 - 0.45) * e;
          swZ = -Math.PI * 0.5 * e;
        } else if (t < 0.84) {
          // Airborne ascent & apex: hoist flaming greatsword high overhead!
          const p = (t - 0.42) / 0.42;
          const e = 1 - Math.pow(1 - p, 2.2);
          r.body.position.y = 1.12 + 0.36 * e;
          r.torso.rotation.x = 0.34 + (-0.24 - 0.34) * e;
          r.torso.rotation.y = 0.12 + 0.04 * e;
          r.leftLeg.rotation.x = -0.45 + 0.70 * e;
          r.rightLeg.rotation.x = 0.45 - 0.80 * e;
          r.capePivot.rotation.x = 0.45 + 0.45 * e;
          rShX = -2.05 + (-2.55 - -2.05) * e;
          rShY = 0.12 + 0.04 * e;
          rShZ = 0.10 + 0.04 * e;
          lShX = -0.95 + (-1.45 - -0.95) * e;
          swX = 0.55 + (0.72 - 0.55) * e;
          swZ = -Math.PI * 0.5;
        } else if (t < 1.32) {
          // Descending flame slam planting blade edge cleanly onto impact crater (zero underground clip!)
          const p = Math.min(1, (t - 0.84) / 0.22);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.48 - 0.30 * e;
          r.torso.rotation.x = -0.24 + (0.42 - -0.24) * e;
          r.torso.rotation.y = 0.16 + 0.04 * e;
          r.leftLeg.rotation.x = 0.25 + (-0.52 - 0.25) * e;
          r.rightLeg.rotation.x = -0.35 + (0.52 - -0.35) * e;
          rShX = -2.55 + (-0.86 - -2.55) * e;
          rShY = 0.16 + 0.04 * e;
          rShZ = 0.14 + 0.02 * e;
          lShX = -1.45 + (0.12 - -1.45) * e;
          swX = 0.72 + (0.86 - 0.72) * e;
          swZ = -Math.PI * 0.5;
        } else {
          // Smooth rise from impact crater back to combat stance
          const p = Math.min(1, (t - 1.32) / 0.66);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.18 + 0.30 * e;
          r.torso.rotation.x = 0.42 * (1 - e);
          r.torso.rotation.y = 0.20 * (1 - e);
          r.leftLeg.rotation.x = -0.52 * (1 - e);
          r.rightLeg.rotation.x = 0.52 * (1 - e);
          rShX = -0.86 + (-0.32 - -0.86) * e;
          rShY = 0.20 * (1 - e);
          rShZ = 0.16 + (-0.22 - 0.16) * e;
          lShX = 0.12 + (-0.25 - 0.12) * e;
          swX = 0.86 + (0.45 - 0.86) * e;
          swZ = -Math.PI * 0.5 * (1 - e);
        }
      } else if (this.currentAttack === 'EMBER_WAVE') {
        if (t < 0.62) {
          // Diagonal upper-right coil for fiery wave cleave
          const p = t / 0.62;
          const e = p * (2 - p);
          const tX = -0.12 * e;
          r.torso.rotation.y = -0.92 * e;
          r.torso.rotation.x = tX;
          rShX = -0.32 + (-1.92 - -0.32) * e;
          rShY = -0.50 * e;
          rShZ = -0.22 + (-0.48 - -0.22) * e;
          const targetSwX = -(tX + rShX) - 0.26;
          swX = 0.45 + (targetSwX - 0.45) * e;
          swZ = -0.36 * e;
        } else if (t < 0.92) {
          const p = Math.min(1, (t - 0.62) / 0.22);
          const e = p * p * (3 - 2 * p);
          const tX = -0.12 + 0.34 * e;
          r.torso.rotation.y = -0.92 + 1.92 * e;
          r.torso.rotation.x = tX;
          rShX = -1.92 + 1.28 * e;
          rShY = -0.50 + 1.24 * e;
          rShZ = -0.48 + 0.90 * e;
          swX = -(tX + rShX) + (-0.26 + 0.56 * e);
          swZ = -0.36 + 0.82 * e;
        } else {
          // Smooth recovery from low-left wave follow-through back to combat stance
          const p = Math.min(1, (t - 0.92) / 0.64);
          const e = p * p * (3 - 2 * p);
          r.torso.rotation.y = 1.00 * (1 - e);
          r.torso.rotation.x = 0.22 * (1 - e);
          rShX = -0.64 + (-0.32 - -0.64) * e;
          rShY = 0.74 * (1 - e);
          rShZ = 0.42 + (-0.22 - 0.42) * e;
          swX = 0.72 + (0.45 - 0.72) * e;
          swZ = 0.46 * (1 - e);
        }
      } else if (this.currentAttack === 'GRAB_LUNGE') {
        if (t < 0.94) {
          // Windup: Deliberate dark-ember coil holding greatsword off the ground behind right side!
          const p = Math.min(1, t / 0.72);
          const e = p * (2 - p);
          const tremor = t > 0.72 ? Math.sin(t * 36) * 0.018 : 0;
          const tX = 0.22 * e + tremor;
          r.body.position.y = 1.48 - 0.22 * e;
          r.torso.rotation.y = 0.72 * e;
          r.torso.rotation.x = tX;
          lShX = -0.25 + (0.68 - -0.25) * e;
          lShZ = 0.25 + 0.42 * e;
          rShX = -0.32 + 0.45 * e;
          rShZ = -0.22 - 0.35 * e;
          const targetSwX = -(tX + rShX) - 0.20;
          swX = 0.45 + (targetSwX - 0.45) * e;
        } else if (t < 1.34) {
          // Lunge: Left gauntlet shoots straight forward reaching to grab player!
          const p = Math.min(1, (t - 0.94) / 0.20);
          const e = 1 - Math.pow(1 - p, 2.5);
          const tX = 0.22 + 0.14 * e;
          r.body.position.y = 1.26;
          r.torso.rotation.y = 0.72 - 1.18 * e;
          r.torso.rotation.x = tX;
          lShX = 0.68 + (-1.62 - 0.68) * e;
          lShZ = 0.67 - 0.52 * e;
          rShX = 0.13;
          rShZ = -0.57;
          swX = -(tX + rShX) - 0.20;
        } else {
          // Whiff stumble recovery (generous punish window!)
          const p = Math.min(1, (t - 1.34) / 1.04);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.26 + 0.22 * e;
          r.torso.rotation.y = -0.46 * (1 - e);
          r.torso.rotation.x = 0.36 * (1 - e);
          lShX = -1.62 + (-0.25 - -1.62) * e;
          lShZ = 0.15 + 0.10 * e;
          rShX = 0.13 + (-0.32 - 0.13) * e;
          rShZ = -0.57 + (-0.22 - -0.57) * e;
          swX = -0.69 + (0.45 - -0.69) * e;
        }
      } else if (this.currentAttack === 'BACKSTEP_CLEAVE') {
        if (t < 0.34) {
          const e = smoothstep(t / 0.34);
          r.body.position.y = 1.48 - 0.24 * Math.sin(e * Math.PI);
          r.body.rotation.z = -0.14 * e;
          r.torso.rotation.x = 0.22 * e;
          r.torso.rotation.y = -0.65 * e;
          r.leftLeg.rotation.x = 0.45 * Math.sin(e * Math.PI);
          r.rightLeg.rotation.x = -0.45 * Math.sin(e * Math.PI);
          rShX = -0.32 + (-0.65 - -0.32) * e;
          rShZ = -0.22 + (-0.82 - -0.22) * e;
          swX = 0.45 + (0.98 - 0.45) * e;
          lShX = -0.25 + (-0.75 - -0.25) * e;
        } else if (t < 0.68) {
          const e = smoothstep((t - 0.34) / 0.34);
          r.body.position.y = 1.48 - 0.18 * e;
          r.body.rotation.z = -0.14;
          r.torso.rotation.x = 0.22 + 0.02 * e;
          r.torso.rotation.y = -0.65 + (-0.98 - -0.65) * e;
          r.leftLeg.rotation.x = -0.36 * e;
          r.rightLeg.rotation.x = 0.40 * e;
          rShX = -0.65 + (-0.92 - -0.65) * e;
          rShZ = -0.82 + (-0.98 - -0.82) * e;
          swX = 0.98 + (1.06 - 0.98) * e;
          lShX = -0.75;
        } else if (t < 0.96) {
          const e = smoothstep((t - 0.68) / 0.28);
          r.body.position.y = 1.30 + 0.14 * e;
          r.body.rotation.z = -0.14 + 0.30 * e;
          r.torso.rotation.x = 0.24 + (0.28 - 0.24) * e;
          r.torso.rotation.y = -0.98 + 2.02 * e;
          r.leftLeg.rotation.x = -0.36 + 0.88 * e;
          r.rightLeg.rotation.x = 0.40 - 0.90 * e;
          r.capePivot.rotation.x = 0.50 + 0.36 * Math.sin(e * Math.PI);
          rShX = -0.92 + (-0.72 - -0.92) * e;
          rShZ = -0.98 + 1.82 * e;
          swX = 1.06;
          lShX = -0.75 + (-0.12 - -0.75) * e;
          lShZ = 0.25 + 0.62 * e;
        } else {
          const e = smoothstep((t - 0.96) / 0.72);
          r.body.position.y = 1.44 + 0.04 * e;
          r.body.rotation.z = 0.16 * (1 - e);
          r.torso.rotation.x = 0.28 * (1 - e);
          r.torso.rotation.y = 1.04 * (1 - e);
          r.leftLeg.rotation.x = 0.52 * (1 - e);
          r.rightLeg.rotation.x = -0.50 * (1 - e);
          rShX = -0.72 + (-0.32 - -0.72) * e;
          rShZ = 0.84 + (-0.22 - 0.84) * e;
          swX = 1.06 + (0.45 - 1.06) * e;
          lShX = -0.12 + (-0.25 - -0.12) * e;
          lShZ = 0.87 + (0.25 - 0.87) * e;
        }
      } else if (this.currentAttack === 'ASHEN_UPPERCUT_SLAM') {
        if (t < 0.48) {
          const e = smoothstep(t / 0.48);
          r.body.position.y = 1.48 - 0.16 * e;
          r.body.rotation.z = -0.12 * e;
          r.torso.rotation.y = -0.88 * e;
          r.torso.rotation.x = 0.26 * e;
          r.leftLeg.rotation.x = -0.40 * e;
          r.rightLeg.rotation.x = 0.44 * e;
          rShX = -0.32 + (-0.28 - -0.32) * e;
          rShZ = -0.22 + (-0.88 - -0.22) * e;
          swX = 0.45 + (1.18 - 0.45) * e;
          lShX = -0.25 + (-0.72 - -0.25) * e;
        } else if (t < 0.74) {
          const e = smoothstep((t - 0.48) / 0.26);
          r.body.position.y = 1.32 + 0.20 * e;
          r.body.rotation.z = -0.12 + 0.26 * e;
          r.torso.rotation.y = -0.88 + 1.65 * e;
          r.torso.rotation.x = 0.26 + (-0.06 - 0.26) * e;
          r.leftLeg.rotation.x = -0.40 + 0.78 * e;
          r.rightLeg.rotation.x = 0.44 - 0.80 * e;
          rShX = -0.28 + (-1.35 - -0.28) * e;
          rShZ = -0.88 + 1.50 * e;
          swX = 1.18 + (0.72 - 1.18) * e;
          lShX = -0.72 + (-0.18 - -0.72) * e;
          lShZ = 0.25 + 0.55 * e;
        } else if (t < 1.06) {
          const e = smoothstep((t - 0.74) / 0.32);
          r.body.position.y = 1.52 + 0.08 * e;
          r.body.rotation.z = 0.14 * (1 - e);
          r.torso.rotation.y = 0.77 * (1 - e);
          r.torso.rotation.x = -0.06 + (-0.24 - -0.06) * e;
          r.leftLeg.rotation.x = 0.38 + (-0.26 - 0.38) * e;
          r.rightLeg.rotation.x = -0.36 + (0.30 - -0.36) * e;
          rShX = -1.35 + (-2.32 - -1.35) * e;
          rShZ = 0.62 + (-0.22 - 0.62) * e;
          swX = 0.72 + (-0.08 - 0.72) * e;
          swZ = -Math.PI * 0.5 * e;
          lShX = -0.18 + (-1.55 - -0.18) * e;
          lShZ = 0.80 + (0.25 - 0.80) * e;
        } else if (t < 1.34) {
          const e = smoothstep((t - 1.06) / 0.28);
          r.body.position.y = 1.60 - 0.34 * e;
          r.torso.rotation.x = -0.24 + (0.38 - -0.24) * e;
          r.leftLeg.rotation.x = -0.26 + (-0.60 - -0.26) * e;
          r.rightLeg.rotation.x = 0.30 + (0.64 - 0.30) * e;
          r.capePivot.rotation.x = 0.55 + 0.38 * Math.sin(e * Math.PI);
          rShX = -2.32 + (-0.78 - -2.32) * e;
          rShZ = -0.22 + (0.08 - -0.22) * e;
          swX = -0.08 + (0.82 - -0.08) * e;
          swZ = -Math.PI * 0.5;
          lShX = -1.55 + (-0.55 - -1.55) * e;
        } else {
          const e = smoothstep((t - 1.34) / 0.74);
          r.body.position.y = 1.26 + 0.22 * e;
          r.torso.rotation.x = 0.38 * (1 - e);
          r.leftLeg.rotation.x = -0.60 * (1 - e);
          r.rightLeg.rotation.x = 0.64 * (1 - e);
          rShX = -0.78 + (-0.32 - -0.78) * e;
          rShZ = 0.08 + (-0.22 - 0.08) * e;
          swX = 0.82 + (0.45 - 0.82) * e;
          swZ = -Math.PI * 0.5 * (1 - e);
          lShX = -0.55 + (-0.25 - -0.55) * e;
        }
      }
    }

    r.rightShoulder.rotation.set(rShX, rShY, rShZ);
    r.swordPivot.rotation.set(swX, swY, swZ);
    r.leftShoulder.rotation.set(lShX, 0, lShZ);
    if (dt > 0) {
      const targetCapeX = r.capePivot.rotation.x;
      this._capeX += (targetCapeX - this._capeX) * (1 - Math.exp(-14 * dt));
    }
    r.capePivot.rotation.x = this._capeX;
  }
}
