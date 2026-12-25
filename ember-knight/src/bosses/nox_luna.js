import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';
import { BaseBossController, lerpAngle, smoothstep, lerp } from './base_boss.js';
import { t } from '../i18n.js';

/**
 * Boss #9: 深淵雙子・諾克斯與露娜 (Nox & Luna, Abyssal Twins) — True 1v2 Twin Boss!
 * - Nox (primary melee rig): Swift twin void-blade duelist pressuring up close.
 * - Luna (secondary hovering oracle rig `this.rig.luna`): Orbits across the mirror lake,
 *   casting telegraphed violet Starlight Waves & Constellation Eruptions.
 * - Shared Twin Soul HP pool: Player can damage EITHER Nox OR Luna! Striking Luna directly
 *   recoils her & interrupts her active cast.
 * - Fairness safeguard: Luna pauses casts cleanly during Critical Riposte on Nox.
 */
export class NoxLunaController extends BaseBossController {
  constructor(rig, vfx, sound, trail) {
    super(rig, vfx, sound, trail, {
      phases: [
        { maxHp: 1400, trigger: 'revive' },
        { maxHp: 1400 },
      ],
      maxPoise: 125,
      moveSpeedP1: 4.4,
      moveSpeedP2: 5.2,
      strafeSpeed: 3.3,
      baseBodyY: 1.38,
      kneelBodyY: 1.02,
      p1TrailColor: 0x8ea4ff,
      p2TrailColor: 0xc278ff,
      p2BurstColor: 0x9b6bff,
      deathColor: 0xc4b5ff,
      phaseScales: [1.0, 1.12],
      flinchMode: 'light',
      maxConsecutiveFlinches: 2,
    });
    Object.defineProperty(this, 'primaryLabel', {
      get: () => t('twinNox'),
      enumerable: true,
    });
  }

  _hasCurrentHyperArmor() {
    return this.currentAttack === 'ABYSS_LUNGE' || this.currentAttack === 'TWIN_SCISSOR';
  }

  _onFlinchEscape() {
    // Sleek void-assassin counter-dash out of R1 stunlock!
    this.state = 'ATTACK';
    this.currentAttack = 'ABYSS_LUNGE';
    this.attackTimer = 0;
    this.swingFlags = {};
    return true;
  }

  _animateNeutralPose(pose) {
    // Low crouched dual-blade assassin stance!
    pose.bodyY = this.baseBodyY - 0.10;
    pose.torsoX = 0.22;
    pose.rShX = -0.25;
    pose.rShZ = -0.58;
    pose.swX = 0.62;
    pose.lShX = -0.25;
    pose.lShZ = 0.58;
    pose.dgX = 0.62;
  }

  _onReset() {
    this.lunaPos = this.rig.luna.root.position;
    // Align initial orbit angle directly to Luna's northeast spawn (5.2, -6.2) so she gracefully
    // orbits across the northern flank instead of rushing straight into the player's face!
    this.lunaOrbitAngle = Math.atan2(-6.2, 5.2);
    this.lunaOrbitDir = -1;
    this.lunaPos.set(5.2, 0, -6.2);
    this.lunaYaw = 0;
    this.rig.luna.root.rotation.set(0, this.lunaYaw, 0);
    this.lunaCastCooldown = 2.6;
    this.lunaCastState = 'ORBIT'; // ORBIT | CAST_WAVE | CAST_CONSTELLATION | CAST_STARFALL | RECOIL | STAGGERED | CRITICAL_VICTIM | CRITICAL_RECOVER
    this.lunaCastTimer = 0;
    this.lunaCastFired = false;
    this.lunaElapsed = 0;
    this.lunaMaxPoise = 95;
    this.lunaPoise = 0;
    this.lunaPoiseDecayDelay = 0;
    this.lunaStaggerDur = 2.35;
    this.criticalTarget = 'nox';
    this.lastHitWasLuna = false;
    this.reviveFallen = 'nox';

    this.rig.luna.root.visible = true;
    this.rig.luna.root.scale.setScalar(1.0);
    this.rig.luna.body.position.y = 1.60;
    this.rig.luna.body.rotation.set(0, 0, 0);
    this.rig.luna.staffPivot.rotation.set(0, 0, 0);
    this.rig.luna.eyeMat.emissiveIntensity = 1.85;
    if (this.rig.luna.critSigilMat) this.rig.luna.critSigilMat.opacity = 0;
    for (const m of this.rig.luna.materials) {
      if (m.transparent) {
        m.transparent = false;
        m.depthWrite = true;
        m.needsUpdate = true;
      }
      m.opacity = 1.0;
    }

    this.partner = {
      get name() {
        return t('twinLuna');
      },
      pos: this.lunaPos,
      rig: this.rig.luna,
      isPartner: true,
      get yaw() {
        return this._owner.lunaYaw;
      },
      get isStaggered() {
        return this._owner.lunaCastState === 'STAGGERED';
      },
      get state() {
        return this._owner.state;
      },
      _owner: this,
    };
  }

  _getReviveFocalPos() {
    return this.reviveFallen === 'luna' && this.lunaPos ? this.lunaPos : this.pos;
  }

  _shouldFacePlayerDuringRevive() {
    return !(this.reviveFallen === 'luna' && this.stateTimer < 3.45);
  }

  _clampLunaPos() {
    const lr = Math.hypot(this.lunaPos.x, this.lunaPos.z);
    if (lr > ARENA_RADIUS - 1.1) {
      const s = (ARENA_RADIUS - 1.1) / lr;
      this.lunaPos.x *= s;
      this.lunaPos.z *= s;
    }
  }

  _startNextPhase(callbacks, triggerType = 'threshold') {
    this.reviveFallen = this.lastHitWasLuna ? 'luna' : 'nox';
    this.lunaCastState = 'ORBIT';
    this.lunaCastTimer = 0;
    this.lunaPoise = 0;
    if (this.rig.luna?.critSigilMat) this.rig.luna.critSigilMat.opacity = 0;
    super._startNextPhase(callbacks, triggerType);
  }

  _die(callbacks) {
    this.lunaCastState = 'ORBIT';
    this.lunaCastTimer = 0;
    this.lunaPoise = 0;
    if (this.rig.luna?.critSigilMat) this.rig.luna.critSigilMat.opacity = 0;
    super._die(callbacks);
  }

  enterCriticalVictim(targetIsPartner = false) {
    if (targetIsPartner) {
      this.criticalTarget = 'luna';
      this.lunaCastState = 'CRITICAL_VICTIM';
      this.lunaCastTimer = 0;
      this.lunaPoise = 0;
      if (this.rig.luna?.critSigilMat) this.rig.luna.critSigilMat.opacity = 0;
      return;
    }
    this.criticalTarget = 'nox';
    super.enterCriticalVictim();
  }

  exitCriticalVictim(callbacks) {
    if (this.criticalTarget === 'luna') {
      this.criticalTarget = 'nox';
      if (this.state === 'DEAD') return;
      const curCfg = this._currentPhaseCfg();
      const hasNext = this._hasNextPhase();
      if (this.hp <= 0) {
        if (hasNext && curCfg.trigger === 'revive') {
          this.lastHitWasLuna = true;
          this._startNextPhase(callbacks, 'revive');
          return;
        }
        this._die(callbacks);
        return;
      }
      this.lunaCastState = 'CRITICAL_RECOVER';
      this.lunaCastTimer = 0;
      return;
    }
    super.exitCriticalVictim(callbacks);
  }

  takeDamage(amount, poiseDamage, callbacks, opts = {}) {
    if (this.state === 'DEAD') return 0;
    if (this.state === 'PHASE_TRANSITION' && this.transitionType === 'revive') return 0;
    this.lastHitWasLuna = Boolean(opts.hitPartner);
    if (opts.hitPartner) {
      // Player directly struck Luna! Accumulate Luna's own poise toward a full stagger & Riposte window!
      this.vfx.spawnBurst(this.lunaPos.clone().add(new THREE.Vector3(0, 1.5, 0)), {
        count: 22,
        color: 0xd09cff,
        speed: 7.5,
        life: 0.42,
        size: 1.0,
      });
      const canPoiseLuna =
        this.lunaCastState !== 'STAGGERED' &&
        this.lunaCastState !== 'CRITICAL_VICTIM' &&
        this.lunaCastState !== 'CRITICAL_RECOVER' &&
        this.state !== 'PHASE_TRANSITION';
      if (canPoiseLuna) {
        if (poiseDamage > 0) {
          this.lunaPoise = Math.min(this.lunaMaxPoise, this.lunaPoise + poiseDamage);
          this.lunaPoiseDecayDelay = 4.2;
        }
        if (this.lunaPoise >= this.lunaMaxPoise) {
          this.lunaCastState = 'STAGGERED';
          this.lunaCastTimer = 0;
          this.lunaCastCooldown = Math.max(this.lunaCastCooldown, 2.2);
          this.sound.playStagger(false);
          this.vfx.spawnRing(this.lunaPos, { color: 0xffd566, startScale: 0.45, endScale: 4.5, life: 0.45 });
          callbacks?.onBossStagger?.(false);
        } else {
          this.lunaCastState = 'RECOIL';
          this.lunaCastTimer = 0;
          this.lunaCastCooldown = Math.max(this.lunaCastCooldown, 2.2);
        }
      }
    }
    const isLunaCritHit = Boolean(opts.hitPartner && this.lunaCastState === 'CRITICAL_VICTIM');
    const wouldBeLethal = !opts.preventLethal && this.hp - amount <= 0;
    // During Luna's Critical Riposte, defer lethal revive/death until exitCriticalVictim just like Nox's riposte!
    const dmgRes = super.takeDamage(
      amount,
      opts.hitPartner ? 0 : poiseDamage,
      callbacks,
      isLunaCritHit ? { ...opts, preventLethal: true } : opts
    );
    if (isLunaCritHit && wouldBeLethal) {
      this.hp = 0;
    }
    return dmgRes;
  }

  _pickAttack(dist) {
    this.state = 'ATTACK';
    this.attackTimer = 0;
    this.swingFlags = {};
    this.dashDir = Math.random() < 0.5 ? 1 : -1;
    const roll = Math.random();
    if (dist > 5.4) {
      this.currentAttack = roll < 0.56 ? 'ABYSS_LUNGE' : 'SHADOW_CROSS_STEP';
    } else if (roll < 0.30) {
      this.currentAttack = 'VOID_FLURRY';
    } else if (roll < 0.58) {
      this.currentAttack = 'SHADOW_CROSS_STEP';
    } else if (roll < 0.80) {
      this.currentAttack = 'TWIN_SCISSOR';
    } else {
      this.currentAttack = 'ABYSS_LUNGE';
    }
  }

  _updateAttack(dt, player, dist, targetYaw, callbacks) {
    this.attackTimer += dt;
    const t = this.attackTimer;
    const p2 = this.phase === 2;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let trail = false;

    if (this.currentAttack === 'VOID_FLURRY') {
      // Hit 1: Right void blade slash (0.44 -> 0.64s)
      if (t < 0.40) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.26 && t < 0.50) this._showParryGlint((t - 0.26) / 0.24);
      if (t >= 0.44 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(false, p2);
      }
      if (t >= 0.44 && t <= 0.64) {
        trail = true;
        this.pos.addScaledVector(fwd, 5.2 * dt);
        if (t >= 0.48 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.88, damage: p2 ? 155 : 130, staminaDrain: 24, parryable: true, bleed: p2 ? 24 : 0 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      // Hit 2: Offhand void blade cross-cut (0.90 -> 1.10s)
      if (t > 0.66 && t < 0.86) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.74 && t < 0.96) this._showParryGlint((t - 0.74) / 0.22);
      if (t >= 0.90 && !this.swingFlags.s2) {
        this.swingFlags.s2 = true;
        this.sound.playBossSwing(false, p2);
      }
      if (t >= 0.90 && t <= 1.10) {
        this.pos.addScaledVector(fwd, 5.6 * dt);
        if (t >= 0.94 && !this.swingFlags.h2) {
          if (this._tryBladeSegmentHit(player, { useDagger: true, radius: 0.88, damage: p2 ? 155 : 130, staminaDrain: 24, parryable: true, bleed: p2 ? 24 : 0 }, callbacks, dt)) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      // Hit 3: Twin void thrust finisher (1.46 -> 1.72s)
      if (t > 1.12 && t < 1.42) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
      if (t >= 1.28 && t < 1.54) this._showParryGlint((t - 1.28) / 0.26);
      if (t >= 1.46 && !this.swingFlags.s3) {
        this.swingFlags.s3 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 1.46 && t <= 1.72) {
        trail = true;
        this.pos.addScaledVector(fwd, 12.5 * dt);
        if (t >= 1.51 && !this.swingFlags.h3) {
          if (this._tryBladeSegmentHit(player, { radius: 0.72, damage: p2 ? 205 : 170, staminaDrain: 32, parryable: true, knockback: 2.8, bleed: p2 ? 32 : 0 }, callbacks, dt)) {
            this.swingFlags.h3 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 2.34) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.58 : 0.82;
      }
    } else if (this.currentAttack === 'ABYSS_LUNGE') {
      if (t < 0.48) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
      if (t >= 0.30 && t < 0.56) this._showParryGlint((t - 0.30) / 0.26);
      if (t >= 0.52 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 0.52 && t <= 0.82) {
        trail = true;
        this.pos.addScaledVector(fwd, 19.0 * dt);
        if (t >= 0.58 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.64, damage: p2 ? 215 : 185, staminaDrain: 34, parryable: true, knockback: 3.0, bleed: p2 ? 34 : 0 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.54) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.6 : 0.84;
      }
    } else if (this.currentAttack === 'TWIN_SCISSOR') {
      if (t < 0.78) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
      if (t >= 0.62 && t < 0.90) this._showParryGlint((t - 0.62) / 0.28);
      if (t >= 0.84 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 0.84 && t <= 1.10) {
        trail = true;
        this.pos.addScaledVector(fwd, 7.2 * dt);
        if (t >= 0.88 && !this.swingFlags.h1) {
          const hitR = this._tryBladeSegmentHit(player, { radius: 0.92, damage: p2 ? 235 : 195, staminaDrain: 36, parryable: true, knockback: 3.2, bleed: p2 ? 38 : 0 }, callbacks, dt);
          const hitL = !hitR && this._tryBladeSegmentHit(player, { useDagger: true, radius: 0.92, damage: p2 ? 235 : 195, staminaDrain: 36, parryable: true, knockback: 3.2, bleed: p2 ? 38 : 0 }, callbacks, dt);
          if (hitR || hitL) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 2.28) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.98 : 1.24;
      }
    } else if (this.currentAttack === 'SHADOW_CROSS_STEP') {
      // Swift curved flanking shadow-step -> inward void slash -> reverse twin X-cleave!
      const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
      const dir = this.dashDir || 1;
      if (t < 0.34) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 14);
        this.pos.addScaledVector(right, dir * 8.5 * dt);
        this.pos.addScaledVector(fwd, 5.2 * dt);
        if (!this.swingFlags.dash) {
          this.swingFlags.dash = true;
          this.sound.playRoll();
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), { count: 14, color: 0xa480ff, speed: 4.8, life: 0.34, size: 0.85 });
        }
      }
      if (t >= 0.34 && t < 0.50) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 12);
      if (t >= 0.36 && t < 0.60) this._showParryGlint((t - 0.36) / 0.24);
      if (t >= 0.52 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(false, p2);
      }
      if (t >= 0.52 && t <= 0.76) {
        trail = true;
        this.pos.addScaledVector(fwd, 8.2 * dt);
        if (t >= 0.56 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.94, damage: p2 ? 185 : 155, staminaDrain: 28, parryable: true, knockback: 1.4, bleed: p2 ? 26 : 0 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t > 0.78 && t < 1.04) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 12);
      if (t >= 0.86 && t < 1.14) this._showParryGlint((t - 0.86) / 0.28);
      if (t >= 1.08 && !this.swingFlags.s2) {
        this.swingFlags.s2 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 1.08 && t <= 1.34) {
        trail = true;
        this.pos.addScaledVector(fwd, 9.5 * dt);
        if (t >= 1.12 && !this.swingFlags.h2) {
          const hitR = this._tryBladeSegmentHit(player, { radius: 0.96, damage: p2 ? 225 : 190, staminaDrain: 34, parryable: true, knockback: 3.2, bleed: p2 ? 34 : 0 }, callbacks, dt);
          const hitL = !hitR && this._tryBladeSegmentHit(player, { useDagger: true, radius: 0.96, damage: p2 ? 225 : 190, staminaDrain: 34, parryable: true, knockback: 3.2, bleed: p2 ? 34 : 0 }, callbacks, dt);
          if (hitR || hitL) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 2.38) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.92 : 1.18;
      }
    }
    return trail;
  }

  _afterStateUpdate(dt, player, _dist, _targetYaw, callbacks) {
    this._updateLuna(dt, player, callbacks);
  }

  _updateLuna(dt, player, callbacks) {
    const luna = this.rig.luna;
    if (!luna) return;
    this.lunaElapsed += dt;
    const p2 = this.phase === 2;

    // Hover & face player (freeze facing while Luna is staggered or taking a Critical Riposte!)
    const toPlayer = new THREE.Vector3().subVectors(player.pos, this.lunaPos);
    toPlayer.y = 0;
    const desiredYaw = Math.atan2(toPlayer.x, toPlayer.z);
    if (this.lunaCastState !== 'STAGGERED' && this.lunaCastState !== 'CRITICAL_VICTIM') {
      this.lunaYaw = lerpAngle(this.lunaYaw, desiredYaw, Math.min(1, dt * 7));
    }
    luna.root.rotation.y = this.lunaYaw;
    luna.halo.rotation.z += dt * 1.4;
    if (luna.phase2Visuals && luna.phase2Visuals.visible) {
      luna.phase2Visuals.rotation.y += dt * 0.9;
    }
    luna.orb.rotation.y += dt * 2.6;
    if (
      this.lunaCastState !== 'STAGGERED' &&
      this.lunaCastState !== 'CRITICAL_VICTIM' &&
      this.lunaCastState !== 'CRITICAL_RECOVER'
    ) {
      luna.body.position.y = 1.60 + Math.sin(this.lunaElapsed * 2.8) * 0.18;
    }
    if (luna.critSigilMat && (this.lunaCastState !== 'STAGGERED' || player.state === 'DEAD')) {
      luna.critSigilMat.opacity = 0;
    }

    // Luna poise decay when not staggered/riposted
    if (this.lunaCastState !== 'STAGGERED' && this.lunaCastState !== 'CRITICAL_VICTIM' && this.lunaPoise > 0) {
      if (this.lunaPoiseDecayDelay > 0) {
        this.lunaPoiseDecayDelay -= dt;
      } else {
        this.lunaPoise = Math.max(0, this.lunaPoise - 12 * dt);
      }
    }

    // Twin Princes-style resurrection ritual:
    // - If Nox was downed ('nox'): Nox collapses & Luna glides behind him to channel starlight revival.
    // - If Luna was downed ('luna'): Luna crashes to the stone floor in defeat while Nox rushes over,
    //   kneels beside her, and channels abyssal twin-soul light to lift her back into the sky!
    if (this.state === 'PHASE_TRANSITION' && this.transitionType === 'revive') {
      this.lunaCastState = 'ORBIT';
      this.lunaCastTimer = 0;
      const t = this.stateTimer;

      if (this.reviveFallen === 'luna') {
        if (t < 1.35) {
          // Luna falls from hovering height and collapses onto the mirror-lake flagstones!
          const e = smoothstep(t / 1.35);
          luna.body.position.y = lerp(1.60, 0.34, e);
          luna.body.rotation.set(0.82 * e, 0, 0.52 * e);
          luna.staffPivot.rotation.x = 0.72 * e;
          luna.eyeMat.emissiveIntensity = lerp(1.85, 0.08, e);
        } else if (t < 1.95) {
          // False-defeat hush while Nox kneels beside her!
          luna.body.position.y = 0.34;
          luna.body.rotation.set(0.82, 0, 0.52);
          luna.staffPivot.rotation.x = 0.72;
          luna.eyeMat.emissiveIntensity = 0.08;
        } else if (t < 3.45) {
          // Resurrected by Nox's twin-soul channel — Luna ignites and rises majestically back into the sky!
          const e = smoothstep((t - 1.95) / 1.50);
          luna.body.position.y = lerp(0.34, 1.78, e);
          luna.body.rotation.set(0.82 * (1 - e), 0, 0.52 * (1 - e));
          luna.staffPivot.rotation.x = lerp(0.72, -1.45, e);
          luna.eyeMat.emissiveIntensity = lerp(0.08, 2.6, e);
          if (Math.random() < 0.7) {
            const soulPos = this.pos.clone().lerp(this.lunaPos, Math.random());
            soulPos.y = 0.7 + Math.random() * 1.1;
            this.vfx.spawnBurst(soulPos, { count: 2, color: 0xb880ff, speed: 3.6, life: 0.42, gravity: -2.2, size: 0.85 });
          }
        } else {
          // Phase 2 Astral Awakening hover flare!
          const e = smoothstep((t - 3.45) / Math.max(0.25, this.transitionDuration - 3.45));
          luna.body.position.y = lerp(1.78, 1.62, e) + Math.sin(this.lunaElapsed * 3.0) * 0.14;
          luna.body.rotation.set(0, 0, 0);
          luna.staffPivot.rotation.x = lerp(-1.45, 0, e);
          luna.eyeMat.emissiveIntensity = lerp(2.6, 2.0, e);
        }

        // Nox rushes to fallen Luna's side (0->1.0s) and turns to face her while kneeling & reviving!
        const toLuna = new THREE.Vector3().subVectors(this.lunaPos, this.pos);
        toLuna.y = 0;
        const dLuna = toLuna.length();
        if (t < 2.20 && dLuna > 2.05) {
          toLuna.normalize();
          const rushSpd = t < 0.95 ? 12.5 : 6.0;
          this.pos.addScaledVector(toLuna, Math.min(dLuna - 1.95, rushSpd * dt));
          this.walkCycle += dt * 11;
        }
        if (t < 3.45 && dLuna > 0.2) {
          this.yaw = lerpAngle(this.yaw, Math.atan2(this.lunaPos.x - this.pos.x, this.lunaPos.z - this.pos.z), Math.min(1, dt * 8));
        }
        this._clampLunaPos();
        return;
      }

      const behindX = this.pos.x - Math.sin(this.yaw) * 2.2;
      const behindZ = this.pos.z - Math.cos(this.yaw) * 2.2;
      this.lunaPos.x += (behindX - this.lunaPos.x) * Math.min(1, dt * 4.5);
      this.lunaPos.z += (behindZ - this.lunaPos.z) * Math.min(1, dt * 4.5);
      this._clampLunaPos();
      luna.staffPivot.rotation.x += (-1.55 - luna.staffPivot.rotation.x) * Math.min(1, dt * 5);
      if (t >= 1.50 && t <= 3.50 && Math.random() < 0.65) {
        const orbPos = new THREE.Vector3();
        luna.orb.getWorldPosition(orbPos);
        this.vfx.spawnBurst(orbPos, { count: 2, color: 0xd09cff, speed: 4.5, life: 0.45, gravity: 2.0, size: 0.9 });
      }
      return;
    }

    // Respectfully pause Luna's active/new casts during Nox's Critical Riposte, Stand-up, or Phase Transition
    // (intentionally keep Luna casting during Nox's STAGGERED, and never hijack Luna's own STAGGERED / CRITICAL_VICTIM / CRITICAL_RECOVER poses!).
    const pauseCasts =
      this.lunaCastState !== 'STAGGERED' &&
      this.lunaCastState !== 'CRITICAL_VICTIM' &&
      this.lunaCastState !== 'CRITICAL_RECOVER' &&
      (this.state === 'CRITICAL_VICTIM' ||
        this.state === 'CRITICAL_RECOVER' ||
        this.state === 'PHASE_TRANSITION' ||
        player.state === 'CRITICAL' ||
        player.state === 'DEAD');

    if (pauseCasts) {
      if (this.lunaCastState === 'CAST_WAVE' || this.lunaCastState === 'CAST_CONSTELLATION' || this.lunaCastState === 'CAST_STARFALL') {
        this.lunaCastState = 'ORBIT';
        this.lunaCastTimer = 0;
      }
      luna.staffPivot.rotation.x *= 0.9;
      return;
    }

    if (this.lunaCastState === 'STAGGERED') {
      this.lunaCastTimer += dt;
      const st = this.lunaCastTimer;
      const drop = smoothstep(Math.min(1, st / 0.28));
      const rise = st > this.lunaStaggerDur - 0.36 ? smoothstep((st - (this.lunaStaggerDur - 0.36)) / 0.36) : 0;
      const kneel = drop * (1 - rise);
      luna.body.position.y = lerp(1.60, 0.86, kneel);
      luna.body.rotation.set(0.36 * kneel, 0, 0.12 * kneel);
      luna.staffPivot.rotation.x = 0.78 * kneel;
      if (luna.critSigilMat && luna.critSigil && luna.critRing) {
        const showSigil = player.state !== 'DEAD' && player.state !== 'CRITICAL';
        const pulse = showSigil ? (0.65 + Math.sin(st * 12) * 0.35) * Math.min(1, st / 0.2) : 0;
        luna.critSigilMat.opacity = pulse;
        luna.critSigil.rotation.y += dt * 3.6;
        luna.critRing.scale.setScalar(0.95 + pulse * 0.25);
      }
      if (st >= this.lunaStaggerDur) {
        this.lunaCastState = 'ORBIT';
        this.lunaCastTimer = 0;
        this.lunaPoise = 0;
        luna.body.rotation.set(0, 0, 0);
        if (luna.critSigilMat) luna.critSigilMat.opacity = 0;
      }
      return;
    }

    if (this.lunaCastState === 'CRITICAL_VICTIM') {
      this.lunaCastTimer += dt;
      const ct = this.lunaCastTimer;
      const hit1Jolt = ct >= 0.34 && ct < 0.72 ? Math.sin(((ct - 0.34) / 0.38) * Math.PI) : 0;
      const hit2Blast = ct >= 1.04 ? smoothstep(Math.min(1, (ct - 1.04) / 0.32)) : 0;
      luna.body.position.y = 0.86 - 0.22 * hit2Blast;
      luna.body.rotation.set(0.36 - 0.45 * hit1Jolt - 0.55 * hit2Blast, 0, 0.12 * (1 - hit2Blast));
      luna.staffPivot.rotation.x = 0.78 + 0.4 * hit2Blast;
      return;
    }

    if (this.lunaCastState === 'CRITICAL_RECOVER') {
      this.lunaCastTimer += dt;
      const e = smoothstep(Math.min(1, this.lunaCastTimer / 0.85));
      if (this.lunaCastTimer < 0.30) {
        const backX = -Math.sin(this.lunaYaw);
        const backZ = -Math.cos(this.lunaYaw);
        this.lunaPos.x += backX * 5.2 * (1 - this.lunaCastTimer / 0.30) * dt;
        this.lunaPos.z += backZ * 5.2 * (1 - this.lunaCastTimer / 0.30) * dt;
        this._clampLunaPos();
      }
      luna.body.position.y = lerp(0.64, 1.60, e);
      luna.body.rotation.set(lerp(-0.19, 0, e), 0, 0);
      luna.staffPivot.rotation.x = lerp(1.18, 0, e);
      if (this.lunaCastTimer >= 0.85) {
        luna.body.rotation.set(0, 0, 0);
        this.lunaCastState = 'ORBIT';
        this.lunaCastTimer = 0;
        this.lunaOrbitAngle = Math.atan2(this.lunaPos.z, this.lunaPos.x);
      }
      return;
    }

    if (this.lunaCastState === 'RECOIL') {
      this.lunaCastTimer += dt;
      luna.body.rotation.x = -0.32 * (1 - Math.min(1, this.lunaCastTimer / 0.55));
      if (this.lunaCastTimer >= 0.55) {
        luna.body.rotation.x = 0;
        this.lunaCastState = 'ORBIT';
        this.lunaCastTimer = 0;
      }
      return;
    }

    if (this.lunaCastState === 'ORBIT') {
      // Smoothly orbit at ~7.6m from arena center; deterministically steer away if orbit nears player (zero ping-pong)!
      const orbitR = 7.6;
      const baseSpeed = p2 ? 0.52 : 0.38;
      let dir = this.lunaOrbitDir || -1;
      const curTargetX = Math.cos(this.lunaOrbitAngle) * orbitR;
      const curTargetZ = Math.sin(this.lunaOrbitAngle) * orbitR;
      const distOrbitToPlayer = Math.hypot(curTargetX - player.pos.x, curTargetZ - player.pos.z);
      if (distOrbitToPlayer < 5.4) {
        const eps = 0.15;
        const dPlus = Math.hypot(
          Math.cos(this.lunaOrbitAngle + eps) * orbitR - player.pos.x,
          Math.sin(this.lunaOrbitAngle + eps) * orbitR - player.pos.z
        );
        const dMinus = Math.hypot(
          Math.cos(this.lunaOrbitAngle - eps) * orbitR - player.pos.x,
          Math.sin(this.lunaOrbitAngle - eps) * orbitR - player.pos.z
        );
        dir = dPlus >= dMinus ? 1 : -1;
        this.lunaOrbitDir = dir;
        this.lunaOrbitAngle += dt * baseSpeed * 2.2 * dir;
      } else {
        this.lunaOrbitAngle += dt * baseSpeed * dir;
      }
      const targetX = Math.cos(this.lunaOrbitAngle) * orbitR;
      const targetZ = Math.sin(this.lunaOrbitAngle) * orbitR;
      this.lunaPos.x += (targetX - this.lunaPos.x) * Math.min(1, dt * 2.2);
      this.lunaPos.z += (targetZ - this.lunaPos.z) * Math.min(1, dt * 2.2);
      this._clampLunaPos();
      luna.staffPivot.rotation.x += (0 - luna.staffPivot.rotation.x) * Math.min(1, dt * 6);

      this.lunaCastCooldown -= dt;
      if (this.lunaCastCooldown <= 0) {
        const castRoll = Math.random();
        this.lunaCastState = castRoll < 0.38 ? 'CAST_WAVE' : castRoll < 0.70 ? 'CAST_CONSTELLATION' : 'CAST_STARFALL';
        this.lunaCastTimer = 0;
        this.lunaCastFired = false;
        this.lunaStarCount = 0;
        this.sound.playSpellCharge?.();
      }
    } else if (this.lunaCastState === 'CAST_STARFALL') {
      // Triple rhythmic violet starlight barrage (0.76s cadence > 0.56s roll for clean dodging!)
      this.lunaCastTimer += dt;
      const ct = this.lunaCastTimer;
      luna.halo.rotation.z += dt * 4.5;
      luna.staffPivot.rotation.x = lerp(0, -1.42, smoothstep(Math.min(1, ct / 0.55)));
      const shotTimes = [0.68, 1.44, 2.20];
      if (this.lunaStarCount < shotTimes.length && ct >= shotTimes[this.lunaStarCount]) {
        this.lunaStarCount += 1;
        this.sound.playBossSwing(false, true);
        const aim = new THREE.Vector3().subVectors(player.pos, this.lunaPos);
        aim.y = 0;
        if (aim.lengthSq() > 0.01) aim.normalize();
        else aim.set(0, 0, 1);
        this.vfx.spawnFireWave(this.lunaPos.clone().addScaledVector(aim, 1.4), aim, p2 ? 145 : 120, {
          outerColor: 0xb078ff,
          innerColor: 0xf8f0ff,
          sparkColor: 0xd9b8ff,
          speed: p2 ? 17.6 : 15.8,
        });
      }
      if (ct >= 2.62) {
        this.lunaCastState = 'ORBIT';
        this.lunaCastCooldown = p2 ? 3.0 : 4.2;
      }
    } else if (this.lunaCastState === 'CAST_WAVE') {
      this.lunaCastTimer += dt;
      const ct = this.lunaCastTimer;
      // Raise astral staff with clear violet glow particles before firing
      if (ct < 0.85) {
        luna.staffPivot.rotation.x = lerp(0, -1.25, smoothstep(ct / 0.85));
        if (Math.random() < 0.55) {
          const orbPos = new THREE.Vector3();
          luna.orb.getWorldPosition(orbPos);
          this.vfx.spawnBurst(orbPos, { count: 1, color: 0xc280ff, speed: 2.2, life: 0.25, gravity: -1.5, size: 0.7 });
        }
      } else {
        if (!this.lunaCastFired) {
          this.lunaCastFired = true;
          this.sound.playBossSwing(false, true);
          const aim = new THREE.Vector3().subVectors(player.pos, this.lunaPos);
          aim.y = 0;
          if (aim.lengthSq() > 0.01) aim.normalize();
          else aim.set(0, 0, 1);
          this.vfx.spawnFireWave(this.lunaPos.clone().addScaledVector(aim, 1.4), aim, p2 ? 175 : 145, {
            outerColor: 0x8f66ff,
            innerColor: 0xf4e8ff,
            sparkColor: 0xc49cff,
            speed: p2 ? 15.2 : 13.4,
          });
        }
        luna.staffPivot.rotation.x = lerp(-1.25, 0, smoothstep((ct - 0.85) / 0.45));
      }
      if (ct >= 1.32) {
        this.lunaCastState = 'ORBIT';
        this.lunaCastCooldown = p2 ? 2.8 : 3.9;
      }
    } else if (this.lunaCastState === 'CAST_CONSTELLATION') {
      this.lunaCastTimer += dt;
      const ct = this.lunaCastTimer;
      if (ct < 0.90) {
        luna.staffPivot.rotation.x = lerp(0, -1.55, smoothstep(ct / 0.90));
        if (Math.random() < 0.6) {
          const orbPos = new THREE.Vector3();
          luna.orb.getWorldPosition(orbPos);
          this.vfx.spawnBurst(orbPos, { count: 1, color: 0x9b80ff, speed: 2.8, life: 0.28, gravity: -2.0, size: 0.8 });
        }
      } else {
        if (!this.lunaCastFired) {
          this.lunaCastFired = true;
          this.sound.playBossSwing(true, true);
          const aim = new THREE.Vector3().subVectors(player.pos, this.lunaPos);
          aim.y = 0;
          if (aim.lengthSq() > 0.01) aim.normalize();
          else aim.set(0, 0, 1);
          this.vfx.spawnFlameWall(player.pos.clone(), aim, {
            phase2: p2,
            damage: p2 ? 195 : 165,
            arenaRadius: ARENA_RADIUS - 0.9,
            ringMode: true,
            arcRadius: 2.35,
            fissureColor: 0x8f6bff,
            outerColor: 0x7c5cff,
            innerColor: 0xf5eeff,
            lightColor: 0xa480ff,
          });
          callbacks.onCameraShake(0.24);
        }
        luna.staffPivot.rotation.x = lerp(-1.55, 0, smoothstep((ct - 0.90) / 0.50));
      }
      if (ct >= 1.42) {
        this.lunaCastState = 'ORBIT';
        this.lunaCastCooldown = p2 ? 3.2 : 4.4;
      }
    }
  }

  _animateCustomPhaseTransitionPose(pose) {
    if (this.transitionType !== 'revive' || this.reviveFallen !== 'luna') return false;
    // Nox does NOT collapse when Luna was downed — he rushes to Luna, kneels beside her, and channels twin-soul revival!
    const t = this.stateTimer;
    const by = this.baseBodyY;
    const ky = Math.max(0.36, this.kneelBodyY);
    if (t < 0.72) {
      // Sprint leaning forward toward fallen Luna
      pose.bodyY = by - 0.10;
      pose.torsoX = 0.34;
      pose.rShX = -0.35;
      pose.rShZ = -0.58;
      pose.lShX = -0.35;
      pose.lShZ = 0.58;
    } else if (t < 1.95) {
      // Kneel beside fallen Luna, bowing head & plunging twin blades into mirror lake to summon soul link
      const e = smoothstep(Math.min(1, (t - 0.72) / 0.55));
      pose.bodyY = lerp(by - 0.10, ky, e);
      pose.torsoX = lerp(0.34, 0.42, e);
      pose.headX = 0.44 * e;
      pose.leftLegX = -0.82 * e;
      pose.rightLegX = 0.86 * e;
      pose.rShX = lerp(-0.35, -0.78, e);
      pose.rShZ = lerp(-0.58, -0.26, e);
      pose.swX = lerp(0.62, 1.05, e);
      pose.lShX = lerp(-0.35, -0.78, e);
      pose.lShZ = lerp(0.58, 0.26, e);
      pose.dgX = lerp(0.62, 1.05, e);
    } else if (t < 3.45) {
      // Channel surging abyssal energy into Luna as she rises and HP refills!
      const e = smoothstep((t - 1.95) / 1.15);
      const tremor = Math.sin(t * 36) * 0.02;
      pose.bodyY = lerp(ky, by + 0.04, e);
      pose.torsoX = lerp(0.42, -0.22, e) + tremor;
      pose.headX = lerp(0.44, -0.30, e);
      pose.leftLegX = -0.82 * (1 - e);
      pose.rightLegX = 0.86 * (1 - e);
      pose.rShX = lerp(-0.78, -1.85, e);
      pose.rShZ = lerp(-0.26, -0.88, e);
      pose.swX = lerp(1.05, 0.18, e);
      pose.lShX = lerp(-0.78, -1.85, e);
      pose.lShZ = lerp(0.26, 0.88, e);
      pose.dgX = lerp(1.05, 0.18, e);
    } else if (t < 4.30) {
      // Twin Astral Awakening flare!
      const e = smoothstep(Math.min(1, (t - 3.45) / 0.45));
      pose.bodyY = by + 0.04;
      pose.torsoX = lerp(-0.22, -0.34, e);
      pose.headX = -0.34;
      pose.rShX = lerp(-1.85, -2.18, e);
      pose.rShZ = lerp(-0.88, -1.04, e);
      pose.lShX = lerp(-1.85, -2.18, e);
      pose.lShZ = lerp(0.88, 1.04, e);
    } else {
      // Settle smoothly into dual-blade combat stance
      const e = smoothstep((t - 4.30) / Math.max(0.25, this.transitionDuration - 4.30));
      pose.bodyY = lerp(by + 0.04, by - 0.10, e);
      pose.torsoX = lerp(-0.34, 0.22, e);
      pose.headX = -0.34 * (1 - e);
      pose.rShX = lerp(-2.18, -0.25, e);
      pose.rShZ = lerp(-1.04, -0.58, e);
      pose.swX = lerp(0.18, 0.62, e);
      pose.lShX = lerp(-2.18, -0.25, e);
      pose.lShZ = lerp(1.04, 0.58, e);
      pose.dgX = lerp(0.18, 0.62, e);
    }
    return true;
  }

  _animateDeath(dt) {
    super._animateDeath(dt);
    // Synchronized dissolution for hovering twin Luna (collapses first if she took the final blow)!
    const luna = this.rig.luna;
    if (!luna) return;
    const t = this.stateTimer;
    const drop = smoothstep(t / (this.lastHitWasLuna ? 0.88 : 1.2));
    luna.body.position.y = lerp(1.60, 0.38, drop);
    luna.body.rotation.set(0.75 * drop, 0, (this.lastHitWasLuna ? 0.48 : 0.22) * drop);
    luna.eyeMat.emissiveIntensity = Math.max(0, 1.85 * (1 - Math.min(1, t / 1.0)));
    if (t >= 0.85 && t <= 2.85 && Math.random() < 0.6) {
      this.vfx.spawnBurst(this.lunaPos.clone().add(new THREE.Vector3(0, 1.0, 0)), {
        count: 2,
        color: 0xc4b5ff,
        speed: 1.5,
        life: 1.1,
        gravity: -2.0,
        size: 0.8,
        upBias: 1.8,
      });
    }
    if (t >= 1.90) {
      const opacity = Math.max(0, 1 - Math.min(1, (t - 1.90) / 0.90));
      for (const m of luna.materials) {
        if (!m.transparent) {
          m.transparent = true;
          m.depthWrite = false;
          m.needsUpdate = true;
        }
        m.opacity = opacity;
      }
      if (opacity <= 0.01) luna.root.visible = false;
    }
  }

  _animateAttackPose(pose) {
    const t = this.attackTimer;
    if (this.currentAttack === 'VOID_FLURRY') {
      if (t < 0.64) {
        this._poseSlash1(pose, t, 0.44, 0.64, 0.44, 0.50);
      } else if (t < 1.18) {
        // Hit 2: Low crouched 360° Assassin Reverse Offhand Spin-Slash flowing seamlessly out of Hit 1!
        if (t < 0.90) {
          const e = smoothstep((t - 0.64) / 0.26);
          pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY - 0.18, e);
          pose.bodyZ = lerp(0.14, -0.20, e);
          pose.torsoY = lerp(0.82, 0.56, e);
          pose.torsoX = lerp(0.24, 0.26, e);
          pose.leftLegX = lerp(0.46, -0.42, e);
          pose.rightLegX = lerp(-0.44, 0.46, e);
          pose.lShX = lerp(-0.18, -0.92, e);
          pose.lShZ = lerp(0.65, 0.88, e);
          pose.dgX = lerp(0.35, 1.24, e);
          pose.rShX = lerp(-0.68, -0.28, e);
          pose.rShZ = lerp(0.56, -0.82, e);
          pose.swX = lerp(0.92, 0.30, e);
          pose.swZ = -0.32 * (1 - e);
        } else if (t <= 1.10) {
          const p = (t - 0.90) / 0.20;
          const e = smoothstep(p);
          pose.bodyY = this.baseBodyY - 0.18;
          pose.bodyYRot = -e * Math.PI * 2.24;
          pose.bodyZ = lerp(-0.20, 0.16, e);
          pose.torsoY = lerp(0.56, -0.32, e);
          pose.torsoX = 0.26;
          pose.leftLegX = -0.42 + 0.82 * e;
          pose.rightLegX = 0.46 - 0.86 * e;
          pose.lShX = -0.92;
          pose.lShZ = 0.88;
          pose.dgX = 1.24;
          pose.rShX = -0.28;
          pose.rShZ = -0.82;
        } else {
          const e = smoothstep((t - 1.10) / 0.08);
          pose.bodyY = lerp(this.baseBodyY - 0.18, this.baseBodyY, e);
          pose.bodyYRot = -Math.PI * 0.24 * (1 - e);
          pose.bodyZ = 0.16 * (1 - e);
          pose.torsoY = -0.32 * (1 - e);
          pose.torsoX = 0.26 * (1 - e);
          pose.leftLegX = 0.40 * (1 - e);
          pose.rightLegX = -0.40 * (1 - e);
          pose.lShX = lerp(-0.92, -0.35, e);
          pose.lShZ = lerp(0.88, 0.25, e);
          pose.dgX = lerp(1.24, 0.35, e);
          pose.rShX = lerp(-0.28, -0.42, e);
          pose.rShZ = lerp(-0.82, -0.18, e);
        }
      } else {
        this._poseThrustLunge(pose, t - 1.18, 0.28, 0.54, 0.62);
      }
    } else if (this.currentAttack === 'ABYSS_LUNGE') {
      this._poseThrustLunge(pose, t, 0.52, 0.82, 0.72);
    } else if (this.currentAttack === 'TWIN_SCISSOR') {
      if (t < 0.84) {
        const e = smoothstep(t / 0.84);
        pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.22, e);
        pose.torsoX = 0.12 * e;
        pose.leftLegX = -0.52 * e;
        pose.rightLegX = 0.56 * e;
        pose.rShX = lerp(-0.42, -1.24, e);
        pose.rShZ = lerp(-0.18, 0.52, e);
        pose.swX = lerp(0.30, 0.82, e);
        pose.lShX = lerp(-0.35, -1.24, e);
        pose.lShZ = lerp(0.25, -0.52, e);
        pose.dgX = lerp(0.35, 0.82, e);
      } else if (t <= 1.10) {
        const e = smoothstep((t - 0.84) / 0.26);
        pose.bodyY = lerp(this.baseBodyY - 0.22, this.baseBodyY - 0.10, e);
        pose.torsoX = lerp(0.12, 0.34, e);
        pose.leftLegX = lerp(-0.52, 0.58, e);
        pose.rightLegX = lerp(0.56, -0.56, e);
        pose.rShX = lerp(-1.24, -0.74, e);
        pose.rShZ = lerp(0.52, -0.95, e);
        pose.swX = lerp(0.82, 1.18, e);
        pose.lShX = lerp(-1.24, -0.74, e);
        pose.lShZ = lerp(-0.52, 0.95, e);
        pose.dgX = lerp(0.82, 1.18, e);
      } else {
        const e = smoothstep((t - 1.10) / 0.74);
        pose.bodyY = lerp(this.baseBodyY - 0.10, this.baseBodyY, e);
        pose.torsoX = 0.34 * (1 - e);
        pose.leftLegX = 0.58 * (1 - e);
        pose.rightLegX = -0.56 * (1 - e);
        pose.rShX = lerp(-0.74, -0.42, e);
        pose.rShZ = lerp(-0.95, -0.18, e);
        pose.swX = lerp(1.18, 0.30, e);
        pose.lShX = lerp(-0.74, -0.35, e);
        pose.lShZ = lerp(0.95, 0.25, e);
        pose.dgX = lerp(1.18, 0.35, e);
      }
    } else if (this.currentAttack === 'SHADOW_CROSS_STEP') {
      const dir = this.dashDir || 1;
      if (t < 0.76) {
        this._poseSlash1(pose, Math.max(0, t - 0.10), 0.42, 0.66, 0.42, 0.20);
        if (t < 0.34) {
          const e = smoothstep(t / 0.34);
          pose.bodyY -= 0.18 * Math.sin(e * Math.PI);
          pose.bodyZ -= dir * 0.26 * Math.sin(e * Math.PI);
        }
      } else if (t < 1.08) {
        // Smooth coil directly from Hit 1 follow-through into crouched twin X-scissor windup!
        const e = smoothstep((t - 0.76) / 0.32);
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY - 0.22, e);
        pose.bodyZ = 0.14 * (1 - e);
        pose.torsoY = 0.82 * (1 - e);
        pose.torsoX = lerp(0.24, 0.10, e);
        pose.leftLegX = lerp(0.46, -0.48, e);
        pose.rightLegX = lerp(-0.44, 0.52, e);
        pose.rShX = lerp(-0.68, -1.24, e);
        pose.rShZ = lerp(0.56, 0.52, e);
        pose.swX = lerp(0.92, 0.90, e);
        pose.swZ = -0.32 * (1 - e);
        pose.lShX = lerp(-0.18, -1.24, e);
        pose.lShZ = lerp(0.65, -0.52, e);
        pose.dgX = lerp(0.35, 0.90, e);
      } else if (t <= 1.34) {
        const e = smoothstep((t - 1.08) / 0.26);
        pose.bodyY = lerp(this.baseBodyY - 0.22, this.baseBodyY - 0.10, e);
        pose.torsoX = lerp(0.10, 0.34, e);
        pose.leftLegX = lerp(-0.48, 0.56, e);
        pose.rightLegX = lerp(0.52, -0.54, e);
        pose.rShX = lerp(-1.24, -0.74, e);
        pose.rShZ = lerp(0.52, -0.95, e);
        pose.swX = lerp(0.90, 1.18, e);
        pose.lShX = lerp(-1.24, -0.74, e);
        pose.lShZ = lerp(-0.52, 0.95, e);
        pose.dgX = lerp(0.90, 1.18, e);
      } else {
        const e = smoothstep((t - 1.34) / 0.64);
        pose.bodyY = lerp(this.baseBodyY - 0.10, this.baseBodyY, e);
        pose.torsoX = 0.34 * (1 - e);
        pose.leftLegX = 0.56 * (1 - e);
        pose.rightLegX = -0.54 * (1 - e);
        pose.rShX = lerp(-0.74, -0.42, e);
        pose.rShZ = lerp(-0.95, -0.18, e);
        pose.swX = lerp(1.18, 0.30, e);
        pose.lShX = lerp(-0.74, -0.35, e);
        pose.lShZ = lerp(0.95, 0.25, e);
        pose.dgX = lerp(1.18, 0.35, e);
      }
    }
  }
}
