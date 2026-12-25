import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';
import { BaseBossController, lerpAngle, smoothstep } from './base_boss.js';

/**
 * Boss #1 AI & State Machine: Ashval, Knight of the Hollow Crown (空冠騎士・艾許瓦爾).
 * Phase 1: Readable rhythmic knight combos, delayed slam, gap-closer thrust, cinder rake flame wall, unblockable grab lunge.
 * Phase 2 (<55% HP): Ember Awakening — flame-infused blade, 3-hit combo, leap flame slam, ember wave.
 */
export class AshvalController extends BaseBossController {
  constructor(rig, vfx, sound, trail) {
    super(rig, vfx, sound, trail, {
      maxHp: 1800,
      maxPoise: 135,
      poiseDecayDelayDur: 4.4,
      poiseDecayRate: 12,
      p2Threshold: 0.55,
      phaseScales: [1.0, 1.08],
      moveSpeedP1: 3.5,
      moveSpeedP2: 4.3,
      strafeSpeed: 2.1,
      strafeSpeedMid: 2.4,
      neutralFwdCreep: 0.7,
      preferredClose: 2.5,
      preferredFar: 4.4,
      yawTurnSpeed: 6.5,
      walkRateFar: 7.5,
      walkRateClose: 5.0,
      walkRateMid: 5.8,
      strafeTimerBase: 1.4,
      strafeTimerRand: 1.4,
      initialAttackCooldown: 1.1,
      initialGrabCooldown: 4.0,
      staggerParryDur: 2.55,
      staggerPoiseDur: 2.30,
      baseBodyY: 1.48,
      kneelBodyY: 0.98,
      baseCapeX: 0.14,
      capeWalkScale: 0.30,
      p1TrailColor: 0xc4d0e6,
      p1TrailAlpha: 0.35,
      p2TrailColor: 0xff6b1c,
      p2TrailAlpha: 0.62,
      p2BurstColor: 0xff5a14,
      p2BurstDamage: 220,
      p2BurstStamina: 45,
      p2BurstKnockback: 4.5,
      p2BurstShake: 0.68,
      parrySparkColor: 0xfff0a0,
      staggerRingColor: 0xffd260,
      deathColor: 0xffcb66,
      deathColorAlt: 0xff7a2e,
      hasGrab: true,
      grabStyle: 'hurl',
      grabDmg1: 120,
      grabDmg2P1: 240,
      grabDmg2P2: 290,
      fireP2: true,
      maxHitYBase: 2.35,
    });
  }

  _isAirborneLeap() {
    return this.state === 'ATTACK' && this.currentAttack === 'LEAP_FLAME_SLAM';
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
    else if (this.currentAttack === 'CINDER_RAKE') {
      if (t < 0.54) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7);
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
          this.rig.root.rotation.y = this.yaw;
          this._animatePose(0);
          this.rig.root.updateMatrixWorld(true);
          const handPos = new THREE.Vector3();
          this.rig.grabAnchor.getWorldPosition(handPos);
          const dHand = Math.hypot(player.pos.x - handPos.x, player.pos.z - handPos.z);
          if (dHand <= 1.25) {
            this.swingFlags.h1 = true;
            const caught = player.receiveBossGrab(this, callbacks, 'hurl');
            if (caught) {
              this.state = 'GRAB_EXECUTION';
              this.stateTimer = 0;
              this.currentAttack = null;
              this.swingFlags = {};
              this.grabStage1Done = false;
              this.grabStage2Done = false;
              this.sound.playGrabCatch();
              if (callbacks.onBossGrabCatch) callbacks.onBossGrabCatch();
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

  _animateNeutralPose(pose) {
    pose.rShX = -0.32;
    pose.rShZ = -0.22;
    pose.swX = 0.45;
    pose.lShX = -0.25;
    pose.lShZ = 0.25;
  }

  _animateCustomGrabExecutionPose(pose, t) {
    if (t < 0.78) {
      // Stage 1: Clamp onto knight and slowly hoist high into the air with left gauntlet!
      const p = t / 0.78;
      const e = 1 - Math.pow(1 - p, 2.4);
      const tX = -0.14 * e;
      pose.torsoY = 0.28 * e;
      pose.torsoX = tX;
      pose.lShX = -1.45 + (-2.52 - -1.45) * e;
      pose.lShZ = 0.15 + (0.08 - 0.15) * e;
      pose.rShX = 0.13 + (0.25 - 0.13) * e;
      pose.rShZ = -0.57 + (-0.45 - -0.57) * e;
      pose.swX = -(tX + pose.rShX) - 0.18;
    } else if (t < 1.44) {
      // Stage 2: Channel ember crush, then wind left arm back like a catapult to hurl the knight!
      const wind = Math.max(0, (t - 1.10) / 0.34);
      const e = wind * wind * (3 - 2 * wind);
      const shake = Math.sin(t * 48) * 0.025 * (1 - wind);
      const tX = -0.18 - 0.12 * e + shake;
      pose.torsoY = 0.28 + 0.62 * e;
      pose.torsoX = tX;
      pose.lShX = -2.52 - 0.42 * e + shake;
      pose.lShZ = 0.08 + 0.35 * e;
      pose.rShX = 0.3;
      pose.rShZ = -0.5;
      pose.swX = -(tX + pose.rShX) - 0.18;
    } else if (t < 1.72) {
      // Stage 3: Explosive forward hurl flinging the knight across the colosseum!
      const p = (t - 1.44) / 0.28;
      const e = 1 - Math.pow(1 - p, 2.8);
      const tX = -0.30 + 0.58 * e;
      pose.torsoY = 0.90 - 1.75 * e;
      pose.torsoX = tX;
      pose.lShX = -2.94 + 1.78 * e;
      pose.lShZ = 0.43 - 0.85 * e;
      pose.rShX = 0.3;
      pose.rShZ = -0.5;
      pose.swX = -(tX + pose.rShX) - 0.18;
    } else {
      // Stage 4: Follow-through watching knight crash across arena, then return to stance
      const p = Math.min(1, (t - 1.72) / 0.83);
      const e = p * p * (3 - 2 * p);
      pose.torsoY = -0.85 * (1 - e);
      pose.torsoX = 0.28 * (1 - e);
      pose.lShX = -1.16 + (-0.25 - -1.16) * e;
      pose.lShZ = -0.42 + (0.25 - -0.42) * e;
      pose.rShX = 0.3 * (1 - e) - 0.32 * e;
      pose.rShZ = -0.5 * (1 - e) - 0.22 * e;
      pose.swX = -0.76 + (0.45 - -0.76) * e;
    }
    return true;
  }

  _animateCustomPhaseTransitionPose(pose) {
    const t = this.stateTimer;
    if (t < 1.45) {
      // Stage 1 (0 -> 1.45s): Deep crouch & drive greatsword into stones gathering ember energy
      const p = Math.min(1, t / 0.78);
      const e = p * p * (3 - 2 * p);
      const tremor = t > 0.72 ? Math.sin(t * 42) * 0.02 : 0;
      pose.bodyY = 1.48 - 0.28 * e;
      pose.torsoX = 0.32 * e + tremor;
      pose.headX = 0.26 * e;
      pose.leftLegX = -0.40 * e;
      pose.rightLegX = 0.40 * e;
      pose.rShX = -0.32 + (-1.18 - -0.32) * e;
      pose.rShY = 0.42 * e;
      pose.rShZ = -0.22;
      pose.swX = 0.45 + (1.50 - 0.45) * e;
      pose.lShX = -0.25 + (-1.08 - -0.25) * e;
      pose.lShZ = 0.25;
    } else if (t < 2.45) {
      // Stage 2 (1.45 -> 2.45s): Explosive ember eruption — wrench flaming greatsword skyward & roar!
      const p = Math.min(1, (t - 1.45) / 0.55);
      const e = 1 - Math.pow(1 - p, 2.6);
      pose.bodyY = 1.20 + (1.54 - 1.20) * e;
      pose.torsoX = 0.32 + (-0.32 - 0.32) * e;
      pose.headX = 0.26 + (-0.32 - 0.26) * e;
      pose.leftLegX = -0.40 * (1 - e);
      pose.rightLegX = 0.40 * (1 - e);
      pose.rShX = -1.18 + (-2.48 - -1.18) * e;
      pose.rShY = 0.42 * (1 - e);
      pose.rShZ = -0.22 + (-0.52 - -0.22) * e;
      pose.swX = 1.50 + (-0.16 - 1.50) * e;
      pose.lShX = -1.08 + (-1.68 - -1.08) * e;
      pose.lShZ = 0.25 + (0.86 - 0.25) * e;
    } else {
      // Stage 3 (2.45 -> 3.35s): Smoothly settle back into Phase 2 combat stance
      const p = Math.min(1, (t - 2.45) / 0.90);
      const e = p * p * (3 - 2 * p);
      pose.bodyY = 1.54 + (1.48 - 1.54) * e;
      pose.torsoX = -0.32 * (1 - e);
      pose.headX = -0.32 * (1 - e);
      pose.leftLegX = 0;
      pose.rightLegX = 0;
      pose.rShX = -2.48 + (-0.32 - -2.48) * e;
      pose.rShZ = -0.52 + (-0.22 - -0.52) * e;
      pose.swX = -0.16 + (0.45 - -0.16) * e;
      pose.lShX = -1.68 + (-0.25 - -1.68) * e;
      pose.lShZ = 0.86 + (0.25 - 0.86) * e;
    }
    return true;
  }

  _animateAttackPose(pose) {
    // Ashval's greatsword neutral baseline for attack interpolation
    pose.rShX = -0.32;
    pose.rShZ = -0.22;
    pose.swX = 0.45;
    pose.lShX = -0.25;
    pose.lShZ = 0.25;

    const t = this.attackTimer;
    if (this.currentAttack === 'SLASH_COMBO') {
      if (t < 0.56) {
        const p = t / 0.56;
        const e = p * (2 - p);
        const tX = -0.12 * e;
        pose.bodyY = 1.48 - 0.06 * e;
        pose.bodyZ = -0.08 * e;
        pose.torsoY = -0.85 * e;
        pose.torsoX = tX;
        pose.leftLegX = -0.32 * e;
        pose.rightLegX = 0.36 * e;
        pose.rShX = -0.32 + (-1.95 - -0.32) * e;
        pose.rShY = -0.45 * e;
        pose.rShZ = -0.22 + (-0.45 - -0.22) * e;
        const targetSwX = -(tX + pose.rShX) - 0.30;
        pose.swX = 0.45 + (targetSwX - 0.45) * e;
        pose.swZ = -0.35 * e;
        pose.lShX = -0.25 + (-0.72 - -0.25) * e;
        pose.lShZ = 0.25 + (0.18 - 0.25) * e;
      } else if (t < 0.86) {
        const p = Math.min(1, (t - 0.56) / 0.22);
        const e = p * p * (3 - 2 * p);
        const tX = -0.12 + 0.36 * e;
        pose.bodyY = 1.42 - 0.10 * e;
        pose.bodyZ = -0.08 + 0.22 * e;
        pose.torsoY = -0.85 + 1.85 * e;
        pose.torsoX = tX;
        pose.leftLegX = -0.32 + 0.80 * e;
        pose.rightLegX = 0.36 - 0.82 * e;
        pose.capeX = 0.42 + 0.34 * Math.sin(e * Math.PI);
        pose.rShX = -1.95 + 1.30 * e;
        pose.rShY = -0.45 + 1.15 * e;
        pose.rShZ = -0.45 + 0.85 * e;
        pose.swX = -(tX + pose.rShX) + (-0.30 + 0.62 * e);
        pose.swZ = -0.35 + 0.83 * e;
        pose.lShX = -0.72 + (-0.14 - -0.72) * e;
        pose.lShZ = 0.18 + (0.72 - 0.18) * e;
      } else if (t < 1.14) {
        const p = (t - 0.86) / 0.28;
        const tX = 0.24;
        pose.bodyY = 1.32 - 0.04 * p;
        pose.bodyZ = 0.14 + 0.04 * p;
        pose.torsoY = 1.00 + p * 0.08;
        pose.torsoX = tX;
        pose.leftLegX = 0.48;
        pose.rightLegX = -0.46;
        pose.rShX = -0.65;
        pose.rShY = 0.70 + p * 0.08;
        pose.rShZ = 0.40 + p * 0.06;
        pose.swX = -(tX + pose.rShX) + 0.32;
        pose.swZ = 0.48;
        pose.lShX = -0.14;
        pose.lShZ = 0.72;
      } else if (t < 1.44) {
        const p = Math.min(1, (t - 1.14) / 0.22);
        const e = p * p * (3 - 2 * p);
        const tX = 0.24 - 0.38 * e;
        pose.bodyY = 1.28 + 0.20 * e;
        pose.bodyZ = 0.18 - 0.30 * e;
        pose.torsoY = 1.08 - 1.95 * e;
        pose.torsoX = tX;
        pose.leftLegX = 0.48 - 0.94 * e;
        pose.rightLegX = -0.46 + 0.96 * e;
        pose.capeX = 0.45 + 0.35 * Math.sin(e * Math.PI);
        pose.rShX = -0.65 - 1.25 * e;
        pose.rShY = 0.78 - 1.25 * e;
        pose.rShZ = 0.46 - 0.90 * e;
        pose.swX = -(tX + pose.rShX) + (0.32 - 0.64 * e);
        pose.swZ = 0.48 - 0.86 * e;
        pose.lShX = -0.14 + (-0.62 - -0.14) * e;
        pose.lShZ = 0.72 + (0.18 - 0.72) * e;
      } else if (this.phase === 1) {
        const p = Math.min(1, (t - 1.44) / 0.61);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.48;
        pose.bodyZ = -0.12 * (1 - e);
        pose.torsoY = -0.87 * (1 - e);
        pose.torsoX = -0.14 * (1 - e);
        pose.leftLegX = -0.46 * (1 - e);
        pose.rightLegX = 0.50 * (1 - e);
        pose.rShX = -1.90 + (-0.32 - -1.90) * e;
        pose.rShY = -0.47 * (1 - e);
        pose.rShZ = -0.44 + (-0.22 - -0.44) * e;
        pose.swX = 1.72 + (0.45 - 1.72) * e;
        pose.swZ = -0.38 * (1 - e);
        pose.lShX = -0.62 + (-0.25 - -0.62) * e;
        pose.lShZ = 0.18 + (0.25 - 0.18) * e;
      } else if (t < 1.88) {
        const p = (t - 1.44) / 0.44;
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.48 + 0.08 * e;
        pose.bodyZ = -0.12 * (1 - e);
        pose.torsoY = -0.87 + (0.14 - -0.87) * e;
        pose.torsoX = -0.14 + (-0.22 - -0.14) * e;
        pose.leftLegX = -0.46 + (-0.28 - -0.46) * e;
        pose.rightLegX = 0.50 + (0.32 - 0.50) * e;
        pose.rShX = -1.90 + (-2.45 - -1.90) * e;
        pose.rShY = -0.47 + (0.14 - -0.47) * e;
        pose.rShZ = -0.44 + (0.12 - -0.44) * e;
        pose.swX = 1.72 + (0.65 - 1.72) * e;
        pose.swZ = -0.38 + (-Math.PI * 0.5 - -0.38) * e;
        pose.lShX = -0.62 + (-1.25 - -0.62) * e;
        pose.lShZ = 0.18 + (0.25 - 0.18) * e;
      } else if (t < 2.24) {
        const p = Math.min(1, (t - 1.88) / 0.18);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.56 - 0.30 * e;
        pose.torsoY = 0.14 + 0.04 * e;
        pose.torsoX = -0.22 + (0.38 - -0.22) * e;
        pose.leftLegX = -0.28 + (-0.58 - -0.28) * e;
        pose.rightLegX = 0.32 + (0.62 - 0.32) * e;
        pose.capeX = 0.55 + 0.38 * Math.sin(e * Math.PI);
        pose.rShX = -2.45 + (-0.82 - -2.45) * e;
        pose.rShY = 0.14 + 0.04 * e;
        pose.rShZ = 0.12 + 0.04 * e;
        pose.swX = 0.65 + (0.92 - 0.65) * e;
        pose.swZ = -Math.PI * 0.5;
        pose.lShX = -1.25 + (0.10 - -1.25) * e;
      } else {
        const p = Math.min(1, (t - 2.24) / 0.61);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.26 + 0.22 * e;
        pose.torsoY = 0.18 * (1 - e);
        pose.torsoX = 0.38 * (1 - e);
        pose.leftLegX = -0.58 * (1 - e);
        pose.rightLegX = 0.62 * (1 - e);
        pose.rShX = -0.82 + (-0.32 - -0.82) * e;
        pose.rShY = 0.18 * (1 - e);
        pose.rShZ = 0.16 + (-0.22 - 0.16) * e;
        pose.swX = 0.92 + (0.45 - 0.92) * e;
        pose.swZ = -Math.PI * 0.5 * (1 - e);
        pose.lShX = 0.10 + (-0.25 - 0.10) * e;
      }
    } else if (this.currentAttack === 'DELAYED_SLAM') {
      if (t < 0.96) {
        const p = Math.min(1, t / 0.48);
        const e = p * p * (3 - 2 * p);
        const tremor = t > 0.52 ? Math.sin(t * 28) * 0.015 : 0;
        pose.bodyY = 1.48 + 0.08 * e;
        pose.torsoY = 0.14 * e;
        pose.torsoX = -0.22 * e + tremor;
        pose.leftLegX = -0.26 * e;
        pose.rightLegX = 0.30 * e;
        pose.rShX = -0.32 + (-2.45 - -0.32) * e;
        pose.rShY = 0.14 * e;
        pose.rShZ = -0.22 + (0.12 - -0.22) * e;
        pose.lShX = -0.25 + (-1.35 - -0.25) * e;
        pose.swX = 0.45 + (0.65 - 0.45) * e;
        pose.swZ = -Math.PI * 0.5 * e;
      } else if (t < 1.38) {
        const p = Math.min(1, (t - 0.96) / 0.18);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.56 - 0.30 * e;
        pose.torsoY = 0.14 + 0.04 * e;
        pose.torsoX = -0.22 + (0.38 - -0.22) * e;
        pose.leftLegX = -0.26 + (-0.58 - -0.26) * e;
        pose.rightLegX = 0.30 + (0.62 - 0.30) * e;
        pose.capeX = 0.55 + 0.38 * Math.sin(e * Math.PI);
        pose.rShX = -2.45 + (-0.82 - -2.45) * e;
        pose.rShY = 0.14 + 0.04 * e;
        pose.rShZ = 0.12 + 0.04 * e;
        pose.lShX = -1.35 + (0.10 - -1.35) * e;
        pose.swX = 0.65 + (0.92 - 0.65) * e;
        pose.swZ = -Math.PI * 0.5;
      } else {
        const p = Math.min(1, (t - 1.38) / 0.70);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.26 + 0.22 * e;
        pose.torsoY = 0.18 * (1 - e);
        pose.torsoX = 0.38 * (1 - e);
        pose.leftLegX = -0.58 * (1 - e);
        pose.rightLegX = 0.62 * (1 - e);
        pose.rShX = -0.82 + (-0.32 - -0.82) * e;
        pose.rShY = 0.18 * (1 - e);
        pose.rShZ = 0.16 + (-0.22 - 0.16) * e;
        pose.lShX = 0.10 + (-0.25 - 0.10) * e;
        pose.swX = 0.92 + (0.45 - 0.92) * e;
        pose.swZ = -Math.PI * 0.5 * (1 - e);
      }
    } else if (this.currentAttack === 'LUNGE_THRUST') {
      if (t < 0.54) {
        const p = t / 0.54;
        const e = p * (2 - p);
        const tX = 0.24 * e;
        pose.bodyY = 1.48 - 0.36 * e;
        pose.torsoY = -0.68 * e;
        pose.torsoX = tX;
        pose.leftLegX = -0.44 * e;
        pose.rightLegX = 0.48 * e;
        pose.rShX = -0.32 + (0.48 - -0.32) * e;
        pose.rShZ = -0.22 - 0.15 * e;
        pose.swX = 0.45 + (-(tX + pose.rShX) + 0.04 - 0.45) * e;
        pose.lShX = -0.25 + (-0.82 - -0.25) * e;
        pose.lShZ = 0.25 + 0.38 * e;
      } else if (t < 0.96) {
        const p = Math.min(1, (t - 0.54) / 0.16);
        const e = 1 - Math.pow(1 - p, 2.5);
        const tX = 0.24 + 0.18 * e;
        pose.bodyY = 1.12;
        pose.torsoY = -0.68 + 0.92 * e;
        pose.torsoX = tX;
        pose.leftLegX = -0.44 - 0.34 * e;
        pose.rightLegX = 0.48 + 0.34 * e;
        pose.capeX = 0.65 + 0.30 * e;
        pose.rShX = 0.48 + (-1.42 - 0.48) * e;
        pose.rShY = 0.16 * e;
        pose.rShZ = -0.37 + 0.30 * e;
        pose.swX = -(tX + pose.rShX) + 0.02;
        pose.lShX = -0.82 + (-0.08 - -0.82) * e;
        pose.lShZ = 0.63 + 0.26 * e;
      } else {
        const p = Math.min(1, (t - 0.96) / 0.62);
        const e = p * p * (3 - 2 * p);
        const tX = 0.42 * (1 - e);
        pose.bodyY = 1.12 + 0.36 * e;
        pose.torsoY = 0.24 * (1 - e);
        pose.torsoX = tX;
        pose.leftLegX = -0.78 * (1 - e);
        pose.rightLegX = 0.82 * (1 - e);
        pose.rShX = -1.42 + (-0.32 - -1.42) * e;
        pose.rShY = 0.16 * (1 - e);
        pose.rShZ = -0.07 + (-0.22 - -0.07) * e;
        pose.swX = 1.02 * (1 - e) + 0.45 * e;
        pose.lShX = -0.08 + (-0.25 - -0.08) * e;
        pose.lShZ = 0.89 + (0.25 - 0.89) * e;
      }
    } else if (this.currentAttack === 'CINDER_RAKE') {
      if (t < 0.56) {
        const p = t / 0.56;
        const e = p * p * (3 - 2 * p);
        const tX = 0.34 * e;
        pose.bodyY = 1.48 - 0.26 * e;
        pose.torsoX = tX;
        pose.torsoY = -0.82 * e;
        pose.rShX = -0.32 + (-0.62 - -0.32) * e;
        pose.rShY = -0.35 * e;
        pose.rShZ = -0.22 + (-0.30 - -0.22) * e;
        pose.swX = 0.45 + (0.88 - 0.45) * e;
        pose.swZ = -0.25 * e;
        pose.lShX = -0.25 + (-0.65 - -0.25) * e;
        pose.lShZ = 0.25 + 0.40 * e;
      } else if (t < 0.90) {
        const p = Math.min(1, (t - 0.56) / 0.26);
        const e = p * p * (3 - 2 * p);
        const tX = 0.34 + (-0.18 - 0.34) * e;
        pose.bodyY = 1.22 + (1.44 - 1.22) * e;
        pose.torsoX = tX;
        pose.torsoY = -0.82 + (0.86 - -0.82) * e;
        pose.rShX = -0.62 + (-2.05 - -0.62) * e;
        pose.rShY = -0.35 + (0.62 - -0.35) * e;
        pose.rShZ = -0.30 + (0.42 - -0.30) * e;
        const endSwX = -(tX + pose.rShX) - 0.38;
        pose.swX = 0.88 + (endSwX - 0.88) * e;
        pose.swZ = -0.25 + (0.42 - -0.25) * e;
        pose.lShX = -0.65 + (-1.15 - -0.65) * e;
        pose.lShZ = 0.65 + 0.25 * e;
      } else {
        const p = Math.min(1, (t - 0.90) / 0.76);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.44 + (1.48 - 1.44) * e;
        pose.torsoX = -0.18 * (1 - e);
        pose.torsoY = 0.86 * (1 - e);
        pose.rShX = -2.05 + (-0.32 - -2.05) * e;
        pose.rShY = 0.62 * (1 - e);
        pose.rShZ = 0.42 + (-0.22 - 0.42) * e;
        pose.swX = 1.85 + (0.45 - 1.85) * e;
        pose.swZ = 0.42 * (1 - e);
        pose.lShX = -1.15 + (-0.25 - -1.15) * e;
        pose.lShZ = 0.90 + (0.25 - 0.90) * e;
      }
    } else if (this.currentAttack === 'LEAP_FLAME_SLAM') {
      if (t < 0.42) {
        const p = t / 0.42;
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.48 - 0.36 * e;
        pose.torsoX = 0.34 * e;
        pose.torsoY = 0.12 * e;
        pose.leftLegX = -0.45 * e;
        pose.rightLegX = 0.45 * e;
        pose.rShX = -0.32 + (-2.05 - -0.32) * e;
        pose.rShY = 0.12 * e;
        pose.rShZ = -0.22 + (0.10 - -0.22) * e;
        pose.lShX = -0.25 + (-0.95 - -0.25) * e;
        pose.swX = 0.45 + (0.55 - 0.45) * e;
        pose.swZ = -Math.PI * 0.5 * e;
      } else if (t < 0.84) {
        const p = (t - 0.42) / 0.42;
        const e = 1 - Math.pow(1 - p, 2.2);
        pose.bodyY = 1.12 + 0.36 * e;
        pose.torsoX = 0.34 + (-0.24 - 0.34) * e;
        pose.torsoY = 0.12 + 0.04 * e;
        pose.leftLegX = -0.45 + 0.70 * e;
        pose.rightLegX = 0.45 - 0.80 * e;
        pose.capeX = 0.45 + 0.45 * e;
        pose.rShX = -2.05 + (-2.55 - -2.05) * e;
        pose.rShY = 0.12 + 0.04 * e;
        pose.rShZ = 0.10 + 0.04 * e;
        pose.lShX = -0.95 + (-1.45 - -0.95) * e;
        pose.swX = 0.55 + (0.72 - 0.55) * e;
        pose.swZ = -Math.PI * 0.5;
      } else if (t < 1.32) {
        const p = Math.min(1, (t - 0.84) / 0.22);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.48 - 0.30 * e;
        pose.torsoX = -0.24 + (0.42 - -0.24) * e;
        pose.torsoY = 0.16 + 0.04 * e;
        pose.leftLegX = 0.25 + (-0.52 - 0.25) * e;
        pose.rightLegX = -0.35 + (0.52 - -0.35) * e;
        pose.rShX = -2.55 + (-0.86 - -2.55) * e;
        pose.rShY = 0.16 + 0.04 * e;
        pose.rShZ = 0.14 + 0.02 * e;
        pose.lShX = -1.45 + (0.12 - -1.45) * e;
        pose.swX = 0.72 + (0.86 - 0.72) * e;
        pose.swZ = -Math.PI * 0.5;
      } else {
        const p = Math.min(1, (t - 1.32) / 0.66);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.18 + 0.30 * e;
        pose.torsoX = 0.42 * (1 - e);
        pose.torsoY = 0.20 * (1 - e);
        pose.leftLegX = -0.52 * (1 - e);
        pose.rightLegX = 0.52 * (1 - e);
        pose.rShX = -0.86 + (-0.32 - -0.86) * e;
        pose.rShY = 0.20 * (1 - e);
        pose.rShZ = 0.16 + (-0.22 - 0.16) * e;
        pose.lShX = 0.12 + (-0.25 - 0.12) * e;
        pose.swX = 0.86 + (0.45 - 0.86) * e;
        pose.swZ = -Math.PI * 0.5 * (1 - e);
      }
    } else if (this.currentAttack === 'EMBER_WAVE') {
      if (t < 0.62) {
        const p = t / 0.62;
        const e = p * (2 - p);
        const tX = -0.12 * e;
        pose.torsoY = -0.92 * e;
        pose.torsoX = tX;
        pose.rShX = -0.32 + (-1.92 - -0.32) * e;
        pose.rShY = -0.50 * e;
        pose.rShZ = -0.22 + (-0.48 - -0.22) * e;
        const targetSwX = -(tX + pose.rShX) - 0.26;
        pose.swX = 0.45 + (targetSwX - 0.45) * e;
        pose.swZ = -0.36 * e;
      } else if (t < 0.92) {
        const p = Math.min(1, (t - 0.62) / 0.22);
        const e = p * p * (3 - 2 * p);
        const tX = -0.12 + 0.34 * e;
        pose.torsoY = -0.92 + 1.92 * e;
        pose.torsoX = tX;
        pose.rShX = -1.92 + 1.28 * e;
        pose.rShY = -0.50 + 1.24 * e;
        pose.rShZ = -0.48 + 0.90 * e;
        pose.swX = -(tX + pose.rShX) + (-0.26 + 0.56 * e);
        pose.swZ = -0.36 + 0.82 * e;
      } else {
        const p = Math.min(1, (t - 0.92) / 0.64);
        const e = p * p * (3 - 2 * p);
        pose.torsoY = 1.00 * (1 - e);
        pose.torsoX = 0.22 * (1 - e);
        pose.rShX = -0.64 + (-0.32 - -0.64) * e;
        pose.rShY = 0.74 * (1 - e);
        pose.rShZ = 0.42 + (-0.22 - 0.42) * e;
        pose.swX = 0.72 + (0.45 - 0.72) * e;
        pose.swZ = 0.46 * (1 - e);
      }
    } else if (this.currentAttack === 'GRAB_LUNGE') {
      if (t < 0.94) {
        const p = Math.min(1, t / 0.72);
        const e = p * (2 - p);
        const tremor = t > 0.72 ? Math.sin(t * 36) * 0.018 : 0;
        const tX = 0.22 * e + tremor;
        pose.bodyY = 1.48 - 0.22 * e;
        pose.torsoY = 0.72 * e;
        pose.torsoX = tX;
        pose.lShX = -0.25 + (0.68 - -0.25) * e;
        pose.lShZ = 0.25 + 0.42 * e;
        pose.rShX = -0.32 + 0.45 * e;
        pose.rShZ = -0.22 - 0.35 * e;
        const targetSwX = -(tX + pose.rShX) - 0.20;
        pose.swX = 0.45 + (targetSwX - 0.45) * e;
      } else if (t < 1.34) {
        const p = Math.min(1, (t - 0.94) / 0.20);
        const e = 1 - Math.pow(1 - p, 2.5);
        const tX = 0.22 + 0.14 * e;
        pose.bodyY = 1.26;
        pose.torsoY = 0.72 - 1.18 * e;
        pose.torsoX = tX;
        pose.lShX = 0.68 + (-1.62 - 0.68) * e;
        pose.lShZ = 0.67 - 0.52 * e;
        pose.rShX = 0.13;
        pose.rShZ = -0.57;
        pose.swX = -(tX + pose.rShX) - 0.20;
      } else {
        const p = Math.min(1, (t - 1.34) / 1.04);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.26 + 0.22 * e;
        pose.torsoY = -0.46 * (1 - e);
        pose.torsoX = 0.36 * (1 - e);
        pose.lShX = -1.62 + (-0.25 - -1.62) * e;
        pose.lShZ = 0.15 + 0.10 * e;
        pose.rShX = 0.13 + (-0.32 - 0.13) * e;
        pose.rShZ = -0.57 + (-0.22 - -0.57) * e;
        pose.swX = -0.69 + (0.45 - -0.69) * e;
      }
    } else if (this.currentAttack === 'BACKSTEP_CLEAVE') {
      if (t < 0.34) {
        const e = smoothstep(t / 0.34);
        pose.bodyY = 1.48 - 0.24 * Math.sin(e * Math.PI);
        pose.bodyZ = -0.14 * e;
        pose.torsoX = 0.22 * e;
        pose.torsoY = -0.65 * e;
        pose.leftLegX = 0.45 * Math.sin(e * Math.PI);
        pose.rightLegX = -0.45 * Math.sin(e * Math.PI);
        pose.rShX = -0.32 + (-0.65 - -0.32) * e;
        pose.rShZ = -0.22 + (-0.82 - -0.22) * e;
        pose.swX = 0.45 + (0.98 - 0.45) * e;
        pose.lShX = -0.25 + (-0.75 - -0.25) * e;
      } else if (t < 0.68) {
        const e = smoothstep((t - 0.34) / 0.34);
        pose.bodyY = 1.48 - 0.18 * e;
        pose.bodyZ = -0.14;
        pose.torsoX = 0.22 + 0.02 * e;
        pose.torsoY = -0.65 + (-0.98 - -0.65) * e;
        pose.leftLegX = -0.36 * e;
        pose.rightLegX = 0.40 * e;
        pose.rShX = -0.65 + (-0.92 - -0.65) * e;
        pose.rShZ = -0.82 + (-0.98 - -0.82) * e;
        pose.swX = 0.98 + (1.06 - 0.98) * e;
        pose.lShX = -0.75;
      } else if (t < 0.96) {
        const e = smoothstep((t - 0.68) / 0.28);
        pose.bodyY = 1.30 + 0.14 * e;
        pose.bodyZ = -0.14 + 0.30 * e;
        pose.torsoX = 0.24 + (0.28 - 0.24) * e;
        pose.torsoY = -0.98 + 2.02 * e;
        pose.leftLegX = -0.36 + 0.88 * e;
        pose.rightLegX = 0.40 - 0.90 * e;
        pose.capeX = 0.50 + 0.36 * Math.sin(e * Math.PI);
        pose.rShX = -0.92 + (-0.72 - -0.92) * e;
        pose.rShZ = -0.98 + 1.82 * e;
        pose.swX = 1.06;
        pose.lShX = -0.75 + (-0.12 - -0.75) * e;
        pose.lShZ = 0.25 + 0.62 * e;
      } else {
        const e = smoothstep((t - 0.96) / 0.72);
        pose.bodyY = 1.44 + 0.04 * e;
        pose.bodyZ = 0.16 * (1 - e);
        pose.torsoX = 0.28 * (1 - e);
        pose.torsoY = 1.04 * (1 - e);
        pose.leftLegX = 0.52 * (1 - e);
        pose.rightLegX = -0.50 * (1 - e);
        pose.rShX = -0.72 + (-0.32 - -0.72) * e;
        pose.rShZ = 0.84 + (-0.22 - 0.84) * e;
        pose.swX = 1.06 + (0.45 - 1.06) * e;
        pose.lShX = -0.12 + (-0.25 - -0.12) * e;
        pose.lShZ = 0.87 + (0.25 - 0.87) * e;
      }
    } else if (this.currentAttack === 'ASHEN_UPPERCUT_SLAM') {
      if (t < 0.48) {
        const e = smoothstep(t / 0.48);
        pose.bodyY = 1.48 - 0.16 * e;
        pose.bodyZ = -0.12 * e;
        pose.torsoY = -0.88 * e;
        pose.torsoX = 0.26 * e;
        pose.leftLegX = -0.40 * e;
        pose.rightLegX = 0.44 * e;
        pose.rShX = -0.32 + (-0.28 - -0.32) * e;
        pose.rShZ = -0.22 + (-0.88 - -0.22) * e;
        pose.swX = 0.45 + (1.18 - 0.45) * e;
        pose.lShX = -0.25 + (-0.72 - -0.25) * e;
      } else if (t < 0.74) {
        const e = smoothstep((t - 0.48) / 0.26);
        pose.bodyY = 1.32 + 0.20 * e;
        pose.bodyZ = -0.12 + 0.26 * e;
        pose.torsoY = -0.88 + 1.65 * e;
        pose.torsoX = 0.26 + (-0.06 - 0.26) * e;
        pose.leftLegX = -0.40 + 0.78 * e;
        pose.rightLegX = 0.44 - 0.80 * e;
        pose.rShX = -0.28 + (-1.35 - -0.28) * e;
        pose.rShZ = -0.88 + 1.50 * e;
        pose.swX = 1.18 + (0.72 - 1.18) * e;
        pose.lShX = -0.72 + (-0.18 - -0.72) * e;
        pose.lShZ = 0.25 + 0.55 * e;
      } else if (t < 1.06) {
        const e = smoothstep((t - 0.74) / 0.32);
        pose.bodyY = 1.52 + 0.08 * e;
        pose.bodyZ = 0.14 * (1 - e);
        pose.torsoY = 0.77 * (1 - e);
        pose.torsoX = -0.06 + (-0.24 - -0.06) * e;
        pose.leftLegX = 0.38 + (-0.26 - 0.38) * e;
        pose.rightLegX = -0.36 + (0.30 - -0.36) * e;
        pose.rShX = -1.35 + (-2.32 - -1.35) * e;
        pose.rShZ = 0.62 + (-0.22 - 0.62) * e;
        pose.swX = 0.72 + (-0.08 - 0.72) * e;
        pose.swZ = -Math.PI * 0.5 * e;
        pose.lShX = -0.18 + (-1.55 - -0.18) * e;
        pose.lShZ = 0.80 + (0.25 - 0.80) * e;
      } else if (t < 1.34) {
        const e = smoothstep((t - 1.06) / 0.28);
        pose.bodyY = 1.60 - 0.34 * e;
        pose.torsoX = -0.24 + (0.38 - -0.24) * e;
        pose.leftLegX = -0.26 + (-0.60 - -0.26) * e;
        pose.rightLegX = 0.30 + (0.64 - 0.30) * e;
        pose.capeX = 0.55 + 0.38 * Math.sin(e * Math.PI);
        pose.rShX = -2.32 + (-0.78 - -2.32) * e;
        pose.rShZ = -0.22 + (0.08 - -0.22) * e;
        pose.swX = -0.08 + (0.82 - -0.08) * e;
        pose.swZ = -Math.PI * 0.5;
        pose.lShX = -1.55 + (-0.55 - -1.55) * e;
      } else {
        const e = smoothstep((t - 1.34) / 0.74);
        pose.bodyY = 1.26 + 0.22 * e;
        pose.torsoX = 0.38 * (1 - e);
        pose.leftLegX = -0.60 * (1 - e);
        pose.rightLegX = 0.64 * (1 - e);
        pose.rShX = -0.78 + (-0.32 - -0.78) * e;
        pose.rShZ = 0.08 + (-0.22 - 0.08) * e;
        pose.swX = 0.82 + (0.45 - 0.82) * e;
        pose.swZ = -Math.PI * 0.5 * (1 - e);
        pose.lShX = -0.55 + (-0.25 - -0.55) * e;
      }
    }
  }
}
