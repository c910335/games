import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';
import { BaseBossController, lerpAngle, smoothstep, lerp } from './base_boss.js';

// ============================================================================
// #7 霜冠守望・艾爾德 (Eldr, Frostbound Warden)
// Heavy Hoplite Glacial Tower Shield:
// - Reactive GUARDING (deflects frontal Light 35%, Guard-Counters on 2nd Light, shatters on Heavy 125%!)
// - Telegraphed PARRY_STANCE (parries frontal Light/Heavy into devastating PARRY_RIPOSTE;
//   beaten by waiting, flanking behind, or unparryable Full Charged Heavy!)
// - Signature Shield Attacks: SHIELD_BASH & GLACIAL_SHIELD_SLAM!
// ============================================================================
export class EldrController extends BaseBossController {
  constructor(rig, vfx, sound, trail) {
    super(rig, vfx, sound, trail, {
      maxHp: 2150,
      maxPoise: 115,
      moveSpeedP1: 3.2,
      moveSpeedP2: 3.9,
      strafeSpeed: 2.1,
      kneelBodyY: 1.06,
      p1TrailColor: 0xaadfff,
      p2TrailColor: 0x45ccff,
      p2BurstColor: 0x52d4ff,
      deathColor: 0xc2ecff,
      phaseScales: [1.0, 1.12],
    });
    this.guardCooldown = 2.0;
    this.parryCooldown = 5.0;
  }

  _onReset() {
    this.guardCooldown = 2.0;
    this.guardDuration = 2.1;
    this.guardHitsBlocked = 0;
    this.parryCooldown = 5.0;
    this.parryDuration = 1.45;
    this._parriedPlayerThisHit = false;
  }

  get isGuarding() {
    return this.state === 'GUARDING';
  }

  get isParrying() {
    return this.state === 'PARRY_STANCE';
  }

  _isFrontalAttack(opts) {
    if (!opts?.playerPos) return true;
    const dx = opts.playerPos.x - this.pos.x;
    const dz = opts.playerPos.z - this.pos.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.01) return true;
    const dot = (Math.sin(this.yaw) * dx + Math.cos(this.yaw) * dz) / len;
    return dot > 0.05;
  }

  _animateNeutralPose(pose) {
    // Stalwart Hoplite stance: Glacial Tower Shield held angled forward, greataxe held low!
    pose.torsoY = 0.22;
    pose.lShX = -0.78;
    pose.lShZ = -0.22;
    pose.shY = -0.22;
    pose.rShX = -0.28;
    pose.rShZ = -0.36;
    pose.swX = 0.45;
  }

  takeDamage(amount, poiseDamage, callbacks, opts = {}) {
    if (this.state === 'DEAD') return 0;
    const frontal = this._isFrontalAttack(opts);
    const shieldPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 0.95, 1.45, Math.cos(this.yaw) * 0.95));

    if (this.state === 'PARRY_STANCE' && frontal) {
      // Full Charged Heavy CANNOT be parried — smashes straight through Eldr's parry stance!
      if (opts.isCharged) {
        const effectiveDmg = Math.round(amount * 1.35);
        this.sound.playGuardBreak();
        this.vfx.spawnBurst(shieldPos, { count: 40, color: 0xffe688, speed: 11.5, life: 0.58, size: 1.3 });
        this.vfx.spawnRing(this.pos, { color: 0x7be4ff, startScale: 0.5, endScale: 5.8, life: 0.48 });
        this.state = 'NEUTRAL';
        this.attackCooldown = 1.05;
        this.parryCooldown = 9.0;
        return super.takeDamage(effectiveDmg, Math.round(poiseDamage * 2.4), callbacks, opts);
      }
      // BOSS PARRY SUCCESS! Deflects player's Light or uncharged Heavy and chains into PARRY_RIPOSTE!
      this._parriedPlayerThisHit = true;
      this.parryCooldown = 9.0;
      this.state = 'ATTACK';
      this.currentAttack = 'PARRY_RIPOSTE';
      this.attackTimer = 0;
      this.swingFlags = {};
      this.vfx.spawnBurst(shieldPos, { count: 34, color: 0xffe488, speed: 11.0, life: 0.52, size: 1.2 });
      this.vfx.spawnRing(shieldPos, { color: 0x8ce8ff, startScale: 0.4, endScale: 4.8, life: 0.44, y: 1.35 });
      return 0;
    }

    if (this.state === 'GUARDING' && frontal) {
      if (opts.isHeavy || opts.isCharged) {
        const effectiveDmg = Math.round(amount * 1.25);
        this.sound.playGuardBreak();
        this.vfx.spawnBurst(shieldPos, { count: 36, color: 0x8ce8ff, speed: 10.5, life: 0.55, size: 1.25 });
        this.vfx.spawnRing(this.pos, { color: 0x7be4ff, startScale: 0.5, endScale: 5.2, life: 0.45 });
        this.state = 'NEUTRAL';
        this.attackCooldown = 1.0;
        this.guardCooldown = 5.5;
        this.guardHitsBlocked = 0;
        return super.takeDamage(effectiveDmg, Math.round(poiseDamage * 2.2), callbacks, opts);
      } else {
        const effectiveDmg = Math.round(amount * 0.35);
        this.sound.playBlock();
        this.vfx.spawnBurst(shieldPos, { count: 16, color: 0xd8f3ff, speed: 7.5, life: 0.34, size: 0.9 });
        this.guardHitsBlocked += 1;
        // 2nd consecutive blocked Light hit triggers an instant Souls Guard Counter SHIELD_BASH!
        if (this.guardHitsBlocked >= 2) {
          this.guardHitsBlocked = 0;
          this.guardCooldown = 5.2;
          this.state = 'ATTACK';
          this.currentAttack = 'SHIELD_BASH';
          this.attackTimer = 0.14;
          this.swingFlags = {};
        }
        return super.takeDamage(effectiveDmg, 0, callbacks, opts);
      }
    }
    return super.takeDamage(amount, poiseDamage, callbacks, opts);
  }

  _afterStateUpdate(dt, player, dist) {
    if (this.guardCooldown > 0) this.guardCooldown = Math.max(0, this.guardCooldown - dt);
    if (this.parryCooldown > 0) this.parryCooldown = Math.max(0, this.parryCooldown - dt);
    // Reactive Hoplite Guard when player starts R1-spamming up close!
    if (
      this.state === 'NEUTRAL' &&
      this.guardCooldown <= 0 &&
      this.attackCooldown > 0.12 &&
      dist < 4.5 &&
      player &&
      player.state === 'LIGHT' &&
      player.stateTimer < 0.12 &&
      Math.random() < 0.38
    ) {
      this.state = 'GUARDING';
      this.stateTimer = 0;
      this.guardDuration = this.phase >= 2 ? 1.55 : 1.85;
      this.guardHitsBlocked = 0;
      this.sound.playBlock();
    }
  }

  _updateCustomState(dt, player, dist, targetYaw) {
    if (this.state === 'GUARDING') {
      this.yaw = lerpAngle(this.yaw, targetYaw, dt * 6.5);
      const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
      if (dist > 3.0) this.pos.addScaledVector(fwd, 1.5 * dt);
      if (Math.random() < 0.35) {
        const sPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 0.95, 1.35 + (Math.random() - 0.5) * 0.6, Math.cos(this.yaw) * 0.95));
        this.vfx.spawnBurst(sPos, { count: 1, color: 0x9ceeff, speed: 1.5, life: 0.25, gravity: -1.0, size: 0.65 });
      }
      if (this.stateTimer >= this.guardDuration) {
        this.state = 'ATTACK';
        this.attackTimer = 0;
        this.swingFlags = {};
        this.currentAttack = 'SHIELD_BASH';
        this.guardCooldown = 5.5;
        this.guardHitsBlocked = 0;
      }
    } else if (this.state === 'PARRY_STANCE') {
      // Lock facing after brief stance square-up so players who flank behind Eldr reliably bypass frontal parry!
      this.yaw = lerpAngle(this.yaw, targetYaw, dt * (this.stateTimer < 0.16 ? 6.5 : 0.9));
      const pulse = 0.65 + Math.sin(this.stateTimer * 18) * 0.35;
      this._showParryGlint(pulse, false);
      if (Math.random() < 0.45) {
        const sPos = this.pos.clone().add(new THREE.Vector3(Math.sin(this.yaw) * 0.9, 1.45, Math.cos(this.yaw) * 0.9));
        this.vfx.spawnBurst(sPos, { count: 1, color: 0xffe488, speed: 2.2, life: 0.26, gravity: -1.5, size: 0.75 });
      }
      if (this.stateTimer >= this.parryDuration) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.72;
        this.parryCooldown = 8.5;
      }
    }
  }

  _pickAttack(dist) {
    const p2 = this.phase === 2;
    const roll = Math.random();
    if (this.parryCooldown <= 0 && dist < 4.8 && roll < (p2 ? 0.24 : 0.18)) {
      this.state = 'PARRY_STANCE';
      this.stateTimer = 0;
      this.parryDuration = p2 ? 1.35 : 1.45;
      this.sound.playParryAttempt();
      this.vfx.spawnRing(this.pos, { color: 0xffe488, startScale: 0.35, endScale: 3.0, life: 0.35, y: 1.35 });
      return;
    }
    if (this.guardCooldown <= 0 && dist < 5.6 && roll < 0.46) {
      this.state = 'GUARDING';
      this.stateTimer = 0;
      this.guardDuration = p2 ? 1.85 : 2.2;
      this.guardHitsBlocked = 0;
      this.sound.playBlock();
      return;
    }

    this.state = 'ATTACK';
    this.attackTimer = 0;
    this.swingFlags = {};
    if (dist > 6.0) {
      this.currentAttack = p2 && roll < 0.5 ? 'GLACIAL_WAVE' : 'SHIELD_BASH';
    } else if (roll < 0.28) {
      this.currentAttack = 'AXE_CLEAVE';
    } else if (roll < 0.52) {
      this.currentAttack = 'SHIELD_BASH';
    } else if (roll < 0.74) {
      this.currentAttack = 'GLACIAL_SHIELD_SLAM';
    } else if (roll < 0.90) {
      this.currentAttack = 'FROST_SPIKES';
    } else {
      this.currentAttack = p2 ? 'GLACIAL_WAVE' : 'AXE_CLEAVE';
    }
  }

  _updateAttack(dt, player, dist, targetYaw, callbacks) {
    this.attackTimer += dt;
    const t = this.attackTimer;
    const p2 = this.phase === 2;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let trail = false;

    if (this.currentAttack === 'PARRY_RIPOSTE') {
      // Devastating Frost Greataxe Riposte Cleave right after Eldr parries the player!
      if (t < 0.52) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 12);
        if (t >= 0.22) this._showParryGlint((t - 0.22) / 0.30, true);
      }
      if (t >= 0.56 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 0.56 && t <= 0.84) {
        trail = true;
        this.pos.addScaledVector(fwd, 9.5 * dt);
        if (t >= 0.60 && !this.swingFlags.h1) {
          if (
            this._tryBladeSegmentHit(
              player,
              { radius: 1.15, damage: p2 ? 275 : 235, staminaDrain: 55, parryable: false, fire: false, knockback: 4.6, frost: 44 },
              callbacks,
              dt
            )
          ) {
            this.swingFlags.h1 = true;
            this.vfx.spawnRing(player.pos, { color: 0x6ce2ff, startScale: 0.4, endScale: 4.6, life: 0.42 });
            callbacks.onCameraShake(0.55);
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.48) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.82;
      }
    } else if (this.currentAttack === 'GLACIAL_SHIELD_SLAM') {
      // Overhead Glacial Tower Shield Earthshatter (unparryable shockwave) -> Frost Greataxe horizontal sweep!
      if (t < 0.62) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7.5);
        if (t >= 0.28) this._showParryGlint((t - 0.28) / 0.34, true);
      }
      if (t >= 0.68 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 0.68 && t <= 0.94) {
        this.pos.addScaledVector(fwd, 5.2 * dt);
        if (t >= 0.82 && !this.swingFlags.slam) {
          this.swingFlags.slam = true;
          this.sound.playGroundSlam(true);
          const impactPos = this.pos.clone().addScaledVector(fwd, 1.45);
          impactPos.y = 0.1;
          this.vfx.spawnRing(impactPos, { color: 0x62dcff, startScale: 0.5, endScale: 5.6, life: 0.48 });
          this.vfx.spawnBurst(impactPos.clone().add(new THREE.Vector3(0, 0.3, 0)), {
            count: 34,
            color: 0xb8f0ff,
            speed: 9.0,
            life: 0.52,
            size: 1.15,
          });
          callbacks.onCameraShake(0.52);
          if (Math.hypot(player.pos.x - impactPos.x, player.pos.z - impactPos.z) <= 3.6 + this.meleeHitRadiusBonus) {
            player.receiveBossAttack(
              { damage: p2 ? 250 : 210, staminaDrain: 46, parryable: false, knockback: 2.2, frost: p2 ? 40 : 34 },
              this,
              callbacks
            );
          }
        }
      }
      // Hit 2: Follow-up parryable Frost Greataxe horizontal sweep (1.34 -> 1.60s)
      if (t > 1.00 && t < 1.30) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
      if (t >= 1.12 && t < 1.38) this._showParryGlint((t - 1.12) / 0.26);
      if (t >= 1.34 && !this.swingFlags.s2) {
        this.swingFlags.s2 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 1.34 && t <= 1.60) {
        trail = true;
        this.pos.addScaledVector(fwd, 6.2 * dt);
        if (t >= 1.38 && !this.swingFlags.h2) {
          if (
            this._tryBladeSegmentHit(
              player,
              { radius: 1.05, damage: p2 ? 235 : 195, staminaDrain: 40, parryable: true, knockback: 3.6, frost: p2 ? 38 : 32 },
              callbacks,
              dt
            )
          ) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 2.26) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.68 : 0.92;
      }
    } else if (this.currentAttack === 'AXE_CLEAVE') {
      if (t < 0.56) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7.5);
      if (t >= 0.38 && t < 0.64) this._showParryGlint((t - 0.38) / 0.26);
      if (t >= 0.60 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 0.60 && t <= 0.84) {
        trail = true;
        this.pos.addScaledVector(fwd, 4.4 * dt);
        if (t >= 0.64 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.98, damage: p2 ? 225 : 190, staminaDrain: 38, parryable: true, frost: p2 ? 36 : 30 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t > 0.86 && t < 1.24) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
      if (t >= 1.06 && t < 1.32) this._showParryGlint((t - 1.06) / 0.26);
      if (t >= 1.28 && !this.swingFlags.s2) {
        this.swingFlags.s2 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 1.28 && t <= 1.54) {
        trail = true;
        this.pos.addScaledVector(fwd, 5.0 * dt);
        if (t >= 1.32 && !this.swingFlags.h2) {
          if (this._tryBladeSegmentHit(player, { radius: 1.02, damage: p2 ? 250 : 215, staminaDrain: 42, parryable: true, knockback: 3.4, frost: p2 ? 40 : 34 }, callbacks, dt)) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 2.24) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.68 : 0.92;
      }
    } else if (this.currentAttack === 'SHIELD_BASH') {
      if (t < 0.50) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
      if (t >= 0.32 && t < 0.60) this._showParryGlint((t - 0.32) / 0.28);
      if (t >= 0.54 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, false);
      }
      if (t >= 0.54 && t <= 0.84) {
        this.pos.addScaledVector(fwd, 15.0 * dt);
        if (Math.random() < 0.55) {
          const sPos = this.pos.clone().addScaledVector(fwd, 1.0).add(new THREE.Vector3(0, 1.2, 0));
          this.vfx.spawnBurst(sPos, { count: 1, color: 0x8ce8ff, speed: 3.2, life: 0.24, size: 0.8 });
        }
        if (t >= 0.58 && !this.swingFlags.h1 && dist < 2.55 + this.meleeHitRadiusBonus) {
          const toP = new THREE.Vector3(player.pos.x - this.pos.x, 0, player.pos.z - this.pos.z);
          const inFront = toP.lengthSq() < 0.01 || fwd.dot(toP.normalize()) > 0.25;
          if (inFront) {
            this.swingFlags.h1 = true;
            const res = player.receiveBossAttack(
              { damage: p2 ? 215 : 180, staminaDrain: 48, parryable: true, knockback: 4.0, frost: 30 },
              this,
              callbacks
            );
            if (res === 'PARRIED') {
              this.triggerStagger(true, callbacks);
              return false;
            }
            const impactPos = this.pos.clone().addScaledVector(fwd, 1.25);
            this.vfx.spawnRing(impactPos, { color: 0x8ce8ff, startScale: 0.35, endScale: 3.6, life: 0.34, y: 1.2 });
            callbacks.onCameraShake(0.36);
          }
        }
      }
      if (t >= 1.58) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.65 : 0.90;
      }
    } else if (this.currentAttack === 'FROST_SPIKES') {
      if (t < 0.58) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7);
        if (dist < 2.9) this.pos.addScaledVector(fwd, -2.5 * dt);
        if (t >= 0.22) this._showParryGlint((t - 0.22) / 0.36, true);
      } else if (t <= 0.88) {
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, true);
        }
        if (!this.swingFlags.wall && t >= 0.68) {
          this.swingFlags.wall = true;
          this.vfx.spawnFlameWall(this.pos, fwd, {
            phase2: p2,
            damage: p2 ? 255 : 220,
            frost: p2 ? 42 : 36,
            arenaRadius: ARENA_RADIUS - 0.9,
            arcRadius: 3.15,
            fissureColor: 0x3ec8ff,
            outerColor: 0x52d4ff,
            innerColor: 0xecfbff,
            lightColor: 0x62dcff,
          });
          callbacks.onCameraShake(0.32);
        }
      }
      if (t >= 1.70) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.72 : 0.95;
      }
    } else if (this.currentAttack === 'GLACIAL_WAVE') {
      if (t < 0.54) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
      if (t >= 0.36 && t < 0.62) this._showParryGlint((t - 0.36) / 0.26);
      if (t >= 0.58 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 0.58 && t <= 0.84) {
        trail = true;
        const volley = (this.swingFlags.volley ??= { hit: false });
        if (t >= 0.61 && !volley.hit) {
          if (this._tryBladeSegmentHit(player, { radius: 0.96, damage: 210, staminaDrain: 36, parryable: true, frost: 36 }, callbacks, dt)) {
            volley.hit = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
        if (!this.swingFlags.wave && t >= 0.76) {
          this.swingFlags.wave = true;
          this.vfx.spawnFireWave(this.pos.clone().addScaledVector(fwd, 2.0), fwd, 210, {
            outerColor: 0x45ccff,
            innerColor: 0xf0fbff,
            sparkColor: 0x8ce8ff,
            speed: 14.8,
            frost: 36,
            volley,
          });
        }
      }
      if (t >= 1.52) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.72;
      }
    }
    return trail;
  }

  _animateCustomStatePose(pose) {
    if (this.state === 'GUARDING') {
      const e = smoothstep(Math.min(1, this.stateTimer / 0.22));
      pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.10, e);
      pose.torsoX = 0.14 * e;
      pose.torsoY = lerp(0.22, 0.48, e);
      pose.lShX = lerp(-0.78, -1.32, e);
      pose.lShZ = lerp(-0.22, -0.66, e);
      pose.shY = lerp(-0.22, -0.52, e);
      pose.rShX = lerp(-0.28, -0.68, e);
      pose.rShZ = lerp(-0.36, -0.48, e);
    } else if (this.state === 'PARRY_STANCE') {
      const e = smoothstep(Math.min(1, this.stateTimer / 0.20));
      pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.08, e);
      pose.torsoX = 0.10 * e;
      pose.torsoY = lerp(0.22, 0.58, e);
      pose.lShX = lerp(-0.78, -1.16, e);
      pose.lShZ = lerp(-0.22, -0.82, e);
      pose.shY = lerp(-0.22, -0.72, e);
      pose.rShX = lerp(-0.28, -0.18, e);
      pose.rShZ = lerp(-0.36, -0.72, e);
      pose.swX = lerp(0.45, 0.62, e);
    }
  }

  _animateAttackPose(pose) {
    const t = this.attackTimer;
    if (this.currentAttack === 'PARRY_RIPOSTE') {
      if (t < 0.28) {
        // Crisp outward shield parry flourish throwing attacker wide open!
        const e = smoothstep(t / 0.28);
        pose.torsoY = lerp(0.58, -0.72, e);
        pose.lShX = lerp(-1.16, -1.45, e);
        pose.lShZ = lerp(-0.82, 0.88, e);
        pose.shY = lerp(-0.72, 0.45, e);
        pose.rShX = lerp(-0.18, -1.68, e);
        pose.rShZ = lerp(-0.72, -0.82, e);
        pose.swX = lerp(0.62, 0.38, e);
      } else if (t < 0.56) {
        const e = smoothstep((t - 0.28) / 0.28);
        pose.torsoY = lerp(-0.72, -0.78, e);
        pose.torsoX = -0.04 * e;
        pose.lShX = lerp(-1.45, -0.88, e);
        pose.lShZ = lerp(0.88, 0.25, e);
        pose.shY = lerp(0.45, -0.10, e);
        pose.rShX = lerp(-1.68, -1.55, e);
        pose.rShZ = lerp(-0.82, -0.76, e);
        pose.swX = lerp(0.38, 0.35, e);
        pose.swZ = 0.24 * e;
      } else if (t <= 0.84) {
        const e = smoothstep((t - 0.56) / 0.28);
        pose.torsoY = lerp(-0.78, 0.82, e);
        pose.torsoX = lerp(-0.04, 0.24, e);
        pose.lShX = lerp(-0.88, -0.78, e);
        pose.lShZ = lerp(0.25, -0.22, e);
        pose.shY = lerp(-0.10, -0.22, e);
        pose.rShX = lerp(-1.55, -0.68, e);
        pose.rShZ = lerp(-0.76, 0.56, e);
        pose.swX = lerp(0.35, 0.92, e);
        pose.swZ = lerp(0.24, -0.32, e);
      } else {
        const e = smoothstep((t - 0.84) / 0.64);
        pose.torsoY = lerp(0.82, 0.22, e);
        pose.torsoX = 0.24 * (1 - e);
        pose.lShX = -0.78;
        pose.lShZ = -0.22;
        pose.shY = -0.22;
        pose.rShX = lerp(-0.68, -0.28, e);
        pose.rShZ = lerp(0.56, -0.36, e);
        pose.swX = lerp(0.92, 0.45, e);
        pose.swZ = -0.32 * (1 - e);
      }
    } else if (this.currentAttack === 'GLACIAL_SHIELD_SLAM') {
      if (t < 0.68) {
        const e = smoothstep(t / 0.68);
        pose.torsoX = -0.22 * e;
        pose.torsoY = lerp(0.22, 0.42, e);
        pose.lShX = lerp(-0.78, -2.38, e);
        pose.lShZ = lerp(-0.22, -0.35, e);
        pose.shY = lerp(-0.22, -0.30, e);
        pose.rShX = lerp(-0.28, -0.58, e);
        pose.rShZ = -0.36;
        pose.swX = 0.45;
      } else if (t <= 0.94) {
        const e = smoothstep((t - 0.68) / 0.26);
        pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.22, e);
        pose.torsoX = lerp(-0.22, 0.42, e);
        pose.torsoY = lerp(0.42, -0.12, e);
        pose.lShX = lerp(-2.38, -0.82, e);
        pose.lShZ = lerp(-0.35, -0.18, e);
        pose.shY = -0.30;
        pose.rShX = -0.58;
        pose.rShZ = -0.36;
        pose.swX = 0.45;
      } else if (t < 1.34) {
        const e = smoothstep((t - 0.94) / 0.40);
        pose.bodyY = lerp(this.baseBodyY - 0.22, this.baseBodyY, e);
        pose.torsoX = lerp(0.42, -0.04, e);
        pose.torsoY = lerp(-0.12, -0.68, e);
        pose.lShX = lerp(-0.82, -0.78, e);
        pose.lShZ = lerp(-0.18, -0.22, e);
        pose.shY = lerp(-0.30, -0.22, e);
        pose.rShX = lerp(-0.58, -1.55, e);
        pose.rShZ = lerp(-0.36, -0.76, e);
        pose.swX = lerp(0.45, 0.35, e);
        pose.swZ = 0.24 * e;
      } else if (t <= 1.60) {
        const e = smoothstep((t - 1.34) / 0.26);
        pose.torsoX = lerp(-0.04, 0.24, e);
        pose.torsoY = lerp(-0.68, 0.82, e);
        pose.lShX = -0.78;
        pose.lShZ = -0.22;
        pose.shY = -0.22;
        pose.rShX = lerp(-1.55, -0.68, e);
        pose.rShZ = lerp(-0.76, 0.56, e);
        pose.swX = lerp(0.35, 0.92, e);
        pose.swZ = lerp(0.24, -0.32, e);
      } else {
        const e = smoothstep((t - 1.60) / 0.66);
        pose.torsoX = 0.24 * (1 - e);
        pose.torsoY = lerp(0.82, 0.22, e);
        pose.lShX = -0.78;
        pose.lShZ = -0.22;
        pose.shY = -0.22;
        pose.rShX = lerp(-0.68, -0.28, e);
        pose.rShZ = lerp(0.56, -0.36, e);
        pose.swX = lerp(0.92, 0.45, e);
        pose.swZ = -0.32 * (1 - e);
      }
    } else if (this.currentAttack === 'AXE_CLEAVE') {
      if (t < 0.94) this._poseSlash1(pose, t, 0.60, 0.84, 0.60, 0.10);
      else this._poseOverheadSlam(pose, t - 0.94, 0.34, 0.60, 0.70);
    } else if (this.currentAttack === 'SHIELD_BASH') {
      if (t < 0.54) {
        const e = smoothstep(t / 0.54);
        pose.torsoY = lerp(0.22, 0.55, e);
        pose.torsoX = 0.18 * e;
        pose.lShX = lerp(-0.78, -1.35, e);
        pose.lShZ = lerp(-0.22, -0.62, e);
      } else if (t <= 0.84) {
        const e = smoothstep((t - 0.54) / 0.30);
        pose.torsoY = lerp(0.55, -0.42, e);
        pose.torsoX = lerp(0.18, 0.32, e);
        pose.lShX = lerp(-1.35, -1.52, e);
        pose.lShZ = lerp(-0.62, 0.28, e);
      } else {
        const e = smoothstep((t - 0.84) / 0.74);
        pose.torsoY = lerp(-0.42, 0.22, e);
        pose.torsoX = 0.32 * (1 - e);
        pose.lShX = lerp(-1.52, -0.78, e);
        pose.lShZ = lerp(0.28, -0.22, e);
      }
    } else if (this.currentAttack === 'FROST_SPIKES') {
      this._posePlungeGround(pose, t, 0.58, 0.84, 0.86);
    } else if (this.currentAttack === 'GLACIAL_WAVE') {
      this._poseSlash1(pose, t, 0.58, 0.84, 0.58, 0.68);
    }
  }
}
