import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';
import { BaseBossController, lerpAngle, smoothstep, lerp } from './base_boss.js';

// ============================================================================
// #3 鑄鐵巨像・布隆 (Brum, The Iron Colossus) — TRUE 6.2m COLOSSAL GIANT TITAN!
// Massive furnace hammer shoulder-rest stance, earth-shaking COLOSSUS_STOMP,
// wide ground-scraping TITAN SWEEP, delayed ANVIL CRUSH, 360° MOLTEN QUAKE, P2 TRIPLE FORGE SLAM!
// ============================================================================
export class BrumController extends BaseBossController {
  constructor(rig, vfx, sound, trail) {
    super(rig, vfx, sound, trail, {
      maxHp: 2250,
      maxPoise: 130,
      moveSpeedP1: 2.6,
      moveSpeedP2: 3.3,
      strafeSpeed: 1.4,
      kneelBodyY: 0.40, // Scaled 2.15x -> kneeling furnace weakpoint aligns at ~1.53m for Critical Riposte!
      p1TrailColor: 0xd99b66,
      p2TrailColor: 0xff5a14,
      p2BurstColor: 0xff5a14,
      deathColor: 0xff9244,
      fireP2: true,
      isGiant: true,
      phaseScales: [2.15, 2.34],
      staggerStyle: 'giant_prone',
      collisionRadius: 2.15,
      meleeHitRadiusBonus: 1.15,
      critRangeBonus: 2.8,
      critStandOffBonus: 2.85,
      cameraDist: 10.6,
      cameraHeight: 4.6,
      cameraLookY: 2.8,
    });
  }

  _animateNeutralPose(pose) {
    // Heavy Titan stance: colossal furnace hammer resting back over right shoulder!
    const stompBob = Math.abs(Math.sin(this.walkCycle)) * 0.06;
    pose.bodyY = this.baseBodyY - stompBob;
    pose.torsoX = 0.08;
    pose.torsoY = -0.18;
    pose.rShX = -1.78;
    pose.rShZ = -0.42;
    pose.swX = -0.22;
    pose.lShX = -0.24;
    pose.lShZ = 0.34;
  }

  _pickAttack(dist) {
    this.state = 'ATTACK';
    this.attackTimer = 0;
    this.swingFlags = {};
    const p2 = this.phase === 2;
    const roll = Math.random();
    if (dist < 4.2 && roll < 0.28) {
      this.currentAttack = 'COLOSSUS_STOMP';
    } else if (dist > 6.4) {
      if (roll < 0.45) this.currentAttack = 'FORGE_CHARGE';
      else this.currentAttack = p2 && roll < 0.76 ? 'TRIPLE_FORGE_SLAM' : 'HAMMER_DELAYED_CRUSH';
    } else if (roll < 0.24) {
      this.currentAttack = 'HAMMER_SWEEP';
    } else if (roll < 0.42) {
      this.currentAttack = 'ANVIL_GOLF_SWING';
    } else if (roll < 0.60) {
      this.currentAttack = 'HAMMER_DELAYED_CRUSH';
    } else if (roll < 0.76) {
      this.currentAttack = 'FORGE_CHARGE';
    } else if (roll < 0.90) {
      this.currentAttack = 'MOLTEN_QUAKE';
    } else {
      this.currentAttack = p2 ? 'TRIPLE_FORGE_SLAM' : 'COLOSSUS_STOMP';
    }
  }

  _updateAttack(dt, player, dist, targetYaw, callbacks) {
    this.attackTimer += dt;
    const t = this.attackTimer;
    const p2 = this.phase === 2;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let trail = false;

    if (this.currentAttack === 'COLOSSUS_STOMP') {
      // Iconic Giant Boss attack: lifts towering iron foot high & stomps earth into a molten shockwave!
      if (t < 0.68) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 5.5);
        if (t >= 0.25) this._showParryGlint((t - 0.25) / 0.43, true);
      } else if (!this.swingFlags.stomp && t >= 0.78) {
        this.swingFlags.stomp = true;
        this.sound.playGroundSlam(true);
        const footPos = this.pos.clone().addScaledVector(fwd, 1.4);
        this.vfx.spawnRing(footPos, { color: 0xff6218, startScale: 0.7, endScale: 6.8, life: 0.52 });
        this.vfx.spawnBurst(footPos.clone().add(new THREE.Vector3(0, 0.35, 0)), { count: 36, color: 0xff8028, speed: 9.5, life: 0.55, size: 1.25 });
        callbacks.onCameraShake(0.62);
        if (dist < 5.2) {
          player.receiveBossAttack(
            { damage: p2 ? 245 : 205, staminaDrain: 46, parryable: false, fire: p2, knockback: 4.4 },
            this,
            callbacks
          );
        }
      }
      if (t >= 1.68) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.75 : 1.0;
      }
    } else if (this.currentAttack === 'HAMMER_SWEEP') {
      // Wide low ground-scraping colossal two-handed hammer sweep + reverse backhand!
      if (t < 0.64) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 6);
      if (t >= 0.44 && t < 0.74) this._showParryGlint((t - 0.44) / 0.30);
      if (t >= 0.68 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 0.68 && t <= 0.96) {
        trail = true;
        this.pos.addScaledVector(fwd, 3.8 * dt);
        if (Math.random() < 0.55) {
          this.vfx.spawnBurst(this._getBladeTipGroundPos(), { count: 2, color: 0xff7b22, speed: 5.5, life: 0.28, size: 0.85 });
        }
        if (t >= 0.72 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 1.35, damage: p2 ? 250 : 215, staminaDrain: 44, parryable: true, fire: p2, knockback: 3.8 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t > 0.98 && t < 1.34) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 6.5);
      if (t >= 1.18 && t < 1.46) this._showParryGlint((t - 1.18) / 0.28);
      if (t >= 1.40 && !this.swingFlags.s2) {
        this.swingFlags.s2 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 1.40 && t <= 1.68) {
        trail = true;
        this.pos.addScaledVector(fwd, 4.2 * dt);
        if (t >= 1.44 && !this.swingFlags.h2) {
          if (this._tryBladeSegmentHit(player, { radius: 1.35, damage: p2 ? 270 : 230, staminaDrain: 48, parryable: true, fire: p2, knockback: 4.0 }, callbacks, dt)) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 2.42) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.85 : 1.1;
      }
    } else if (this.currentAttack === 'HAMMER_DELAYED_CRUSH') {
      if (t < 1.02) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 5.2);
      if (t >= 0.84 && t < 1.14) this._showParryGlint((t - 0.84) / 0.30);
      if (t >= 1.08 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 1.08 && t <= 1.34) {
        trail = true;
        this.pos.addScaledVector(fwd, 4.6 * dt);
        if (t >= 1.12 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 1.75, damage: p2 ? 325 : 285, staminaDrain: 54, parryable: true, fire: p2, knockback: 4.5 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.30 && !this.swingFlags.slam) {
        this.swingFlags.slam = true;
        const impactPos = this._getBladeTipGroundPos();
        this.sound.playGroundSlam(true);
        this.vfx.spawnRing(impactPos, { color: 0xff6b1c, startScale: 0.7, endScale: 7.0, life: 0.52 });
        this.vfx.spawnBurst(impactPos.clone().add(new THREE.Vector3(0, 0.3, 0)), { count: 34, color: 0xff8028, speed: 9.5, life: 0.55, size: 1.2 });
        callbacks.onCameraShake(0.65);
      }
      if (t >= 2.32) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.82 : 1.08;
      }
    } else if (this.currentAttack === 'MOLTEN_QUAKE') {
      if (t < 0.68) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 6);
        if (dist < 3.4) this.pos.addScaledVector(fwd, -2.2 * dt);
        if (t >= 0.26) this._showParryGlint((t - 0.26) / 0.42, true);
      } else if (t <= 0.96) {
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, true);
        }
        if (!this.swingFlags.wall && t >= 0.84) {
          this.swingFlags.wall = true;
          this.vfx.spawnFlameWall(this.pos, fwd, {
            phase2: p2,
            damage: p2 ? 275 : 235,
            arenaRadius: ARENA_RADIUS - 0.9,
            ringMode: true,
            arcRadius: 3.9,
            fissureColor: 0xff5a12,
            outerColor: 0xff4c12,
            innerColor: 0xffe488,
            lightColor: 0xff6218,
          });
          callbacks.onCameraShake(0.52);
        }
      }
      if (t >= 1.88) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.82 : 1.08;
      }
    } else if (this.currentAttack === 'TRIPLE_FORGE_SLAM') {
      const beats = [
        { s: 0.62, e: 0.86, key: '1', dmg: 220, ring: 5.0 },
        { s: 1.32, e: 1.56, key: '2', dmg: 235, ring: 5.6 },
        { s: 2.10, e: 2.34, key: '3', dmg: 295, ring: 7.2 },
      ];
      for (const b of beats) {
        if (t > b.s - 0.35 && t < b.s - 0.04) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7.5);
        if (t >= b.s - 0.22 && t < b.s + 0.06) this._showParryGlint((t - (b.s - 0.22)) / 0.28);
        if (t >= b.s && !this.swingFlags['s' + b.key]) {
          this.swingFlags['s' + b.key] = true;
          this.sound.playBossSwing(true, true);
        }
        if (t >= b.s && t <= b.e) {
          trail = true;
          this.pos.addScaledVector(fwd, 5.2 * dt);
          if (t >= b.s + 0.04 && !this.swingFlags['h' + b.key]) {
            if (this._tryBladeSegmentHit(player, { radius: 1.75, damage: b.dmg, staminaDrain: 48, parryable: true, fire: true, knockback: 3.8 }, callbacks, dt)) {
              this.swingFlags['h' + b.key] = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
        if (t >= b.e - 0.04 && !this.swingFlags['sl' + b.key]) {
          this.swingFlags['sl' + b.key] = true;
          const imp = this._getBladeTipGroundPos();
          this.sound.playGroundSlam(true);
          this.vfx.spawnRing(imp, { color: 0xff5a14, startScale: 0.6, endScale: b.ring, life: 0.48 });
          callbacks.onCameraShake(0.55);
        }
      }
      if (t >= 3.12) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.95;
      }
    } else if (this.currentAttack === 'FORGE_CHARGE') {
      // Colossal Bulldozer Hammer Drag across the forge -> explosive upward shovel-uppercut!
      if (t < 0.60) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 6.5);
        if (t >= 0.22) this._showParryGlint((t - 0.22) / 0.38, true);
      } else if (t <= 1.16) {
        trail = true;
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playGroundSlam(false);
        }
        if (dist > 2.4) this.pos.addScaledVector(fwd, 13.5 * dt);
        if (Math.random() < 0.7) {
          const dragPos = this._getBladeTipGroundPos();
          this.vfx.spawnBurst(dragPos, { count: 2, color: 0xff7b22, speed: 4.5, life: 0.32, size: 0.95, upBias: 2.2 });
        }
        if (t >= 0.70 && !this.swingFlags.h1 && dist < 3.6 + this.meleeHitRadiusBonus) {
          const toP = new THREE.Vector3(player.pos.x - this.pos.x, 0, player.pos.z - this.pos.z);
          const inFront = toP.lengthSq() < 0.01 || fwd.dot(toP.normalize()) > 0.25;
          if (inFront) {
            this.swingFlags.h1 = true;
            player.receiveBossAttack(
              { damage: p2 ? 255 : 215, staminaDrain: 50, parryable: false, fire: true, knockback: 3.4 },
              this,
              callbacks
            );
            callbacks.onCameraShake(0.5);
          }
        }
      } else if (t <= 1.46) {
        trail = true;
        if (!this.swingFlags.s2) {
          this.swingFlags.s2 = true;
          this.sound.playBossSwing(true, true);
        }
        if (t >= 1.24 && !this.swingFlags.h1) {
          if (
            this._tryBladeSegmentHit(
              player,
              { radius: 1.85, damage: p2 ? 295 : 250, staminaDrain: 54, parryable: false, fire: true, knockback: 5.0 },
              callbacks,
              dt
            )
          ) {
            this.swingFlags.h1 = true;
            callbacks.onCameraShake(0.62);
          }
        }
      }
      if (t >= 2.24) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.85 : 1.12;
      }
    } else if (this.currentAttack === 'ANVIL_GOLF_SWING') {
      // Single delayed colossal ground-scraping 270° sweep with huge knockback!
      if (t < 0.82) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 6);
      if (t >= 0.64 && t < 0.94) this._showParryGlint((t - 0.64) / 0.30);
      if (t >= 0.88 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 0.88 && t <= 1.20) {
        trail = true;
        this.pos.addScaledVector(fwd, 5.8 * dt);
        if (Math.random() < 0.6) {
          const sp = this._getBladeTipGroundPos();
          this.vfx.spawnBurst(sp, { count: 2, color: 0xff8c28, speed: 5.5, life: 0.34, size: 1.0 });
        }
        if (t >= 0.92 && !this.swingFlags.h1) {
          if (
            this._tryBladeSegmentHit(
              player,
              { radius: 1.72, damage: p2 ? 305 : 260, staminaDrain: 52, parryable: true, fire: p2, knockback: 5.0 },
              callbacks,
              dt
            )
          ) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 2.04) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.80 : 1.05;
      }
    }
    return trail;
  }

  _animateAttackPose(pose) {
    const t = this.attackTimer;
    if (this.currentAttack === 'COLOSSUS_STOMP') {
      // Towering giant foot lift -> earth-shattering stomp!
      if (t < 0.66) {
        const e = smoothstep(t / 0.66);
        pose.torsoX = -0.18 * e;
        pose.torsoZ = -0.14 * e;
        pose.rightLegX = -1.12 * e;
        pose.rShX = lerp(-1.78, -2.05, e);
        pose.lShX = lerp(-0.24, -1.25, e);
        pose.lShZ = lerp(0.34, 0.72, e);
      } else if (t <= 0.84) {
        const e = smoothstep((t - 0.66) / 0.18);
        pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.14, e);
        pose.torsoX = lerp(-0.18, 0.24, e);
        pose.torsoZ = -0.14 * (1 - e);
        pose.rightLegX = lerp(-1.12, 0.18, e);
        pose.rShX = lerp(-2.05, -1.35, e);
        pose.lShX = lerp(-1.25, -0.55, e);
      } else {
        const e = smoothstep((t - 0.84) / 0.84);
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY, e);
        pose.torsoX = lerp(0.24, 0.08, e);
        pose.rightLegX = 0.18 * (1 - e);
        pose.rShX = lerp(-1.35, -1.78, e);
        pose.lShX = lerp(-0.55, -0.24, e);
        pose.lShZ = lerp(0.72, 0.34, e);
      }
    } else if (this.currentAttack === 'HAMMER_SWEEP') {
      // Exact giant-scale kinematics: sweeps right across player chest/waist height (worldY ≈ 1.05m, ZERO floor clip!)
      if (t < 0.68) {
        const e = smoothstep(t / 0.68);
        pose.bodyY = lerp(this.baseBodyY, 1.44, e);
        pose.torsoY = lerp(-0.18, -1.05, e);
        pose.torsoX = lerp(0.08, 0.34, e);
        pose.rShX = lerp(-1.78, -0.64, e);
        pose.rShZ = lerp(-0.42, -0.82, e);
        pose.lShX = lerp(-0.24, -0.72, e);
        pose.lShZ = lerp(0.34, -0.48, e);
        pose.swX = lerp(-0.22, 0.60, e);
      } else if (t <= 0.96) {
        const e = smoothstep((t - 0.68) / 0.28);
        pose.bodyY = 1.44;
        pose.torsoY = lerp(-1.05, 1.02, e);
        pose.torsoX = 0.34;
        pose.rShX = -0.64;
        pose.rShZ = lerp(-0.82, 0.68, e);
        pose.lShX = lerp(-0.72, -0.56, e);
        pose.lShZ = lerp(-0.48, 0.78, e);
        pose.swX = 0.61;
      } else if (t < 1.40) {
        const e = smoothstep((t - 0.96) / 0.44);
        pose.bodyY = 1.44;
        pose.torsoY = lerp(1.02, 1.08, e);
        pose.torsoX = 0.32;
        pose.rShX = lerp(-0.64, -0.72, e);
        pose.rShZ = lerp(0.68, 0.82, e);
        pose.lShX = lerp(-0.56, -0.68, e);
        pose.swX = lerp(0.61, 0.56, e);
      } else if (t <= 1.68) {
        const e = smoothstep((t - 1.40) / 0.28);
        pose.bodyY = 1.44;
        pose.torsoY = lerp(1.08, -0.94, e);
        pose.torsoX = 0.34;
        pose.rShX = lerp(-0.72, -0.64, e);
        pose.rShZ = lerp(0.82, -0.82, e);
        pose.swX = 0.61;
      } else {
        const e = smoothstep((t - 1.68) / 0.74);
        pose.bodyY = lerp(1.44, this.baseBodyY, e);
        pose.torsoY = lerp(-0.94, -0.18, e);
        pose.torsoX = lerp(0.34, 0.08, e);
        pose.rShX = lerp(-0.64, -1.78, e);
        pose.rShZ = lerp(-0.82, -0.42, e);
        pose.swX = lerp(0.61, -0.22, e);
      }
    } else if (this.currentAttack === 'HAMMER_DELAYED_CRUSH') {
      // Titanic overhead smash angled inward across centerline x=0, tip lands cleanly at worldY ≈ +0.34m!
      if (t < 1.08) {
        const e = smoothstep(t / 1.08);
        pose.torsoX = lerp(0.08, -0.26, e);
        pose.torsoY = lerp(-0.18, -0.22, e);
        pose.rShX = lerp(-1.78, -2.38, e);
        pose.rShY = 0.20 * e;
        pose.rShZ = lerp(-0.42, 0.18, e);
        pose.lShX = lerp(-0.24, -2.12, e);
        pose.lShZ = lerp(0.34, -0.12, e);
        pose.swX = lerp(-0.22, -0.14, e);
      } else if (t <= 1.34) {
        const e = smoothstep((t - 1.08) / 0.26);
        pose.bodyY = lerp(this.baseBodyY, 1.40, e);
        pose.torsoX = lerp(-0.26, 0.38, e);
        pose.torsoY = lerp(-0.22, 0.16, e);
        pose.rShX = lerp(-2.38, -0.82, e);
        pose.rShY = lerp(0.20, 0.36, e);
        pose.rShZ = lerp(0.18, 0.42, e);
        pose.lShX = lerp(-2.12, -0.80, e);
        pose.swX = lerp(-0.14, 0.86, e);
      } else {
        const e = smoothstep((t - 1.34) / 0.98);
        pose.bodyY = lerp(1.40, this.baseBodyY, e);
        pose.torsoX = lerp(0.38, 0.08, e);
        pose.torsoY = lerp(0.16, -0.18, e);
        pose.rShX = lerp(-0.82, -1.78, e);
        pose.rShY = 0.36 * (1 - e);
        pose.rShZ = lerp(0.42, -0.42, e);
        pose.lShX = lerp(-0.80, -0.24, e);
        pose.lShZ = lerp(-0.12, 0.34, e);
        pose.swX = lerp(0.86, -0.22, e);
      }
    } else if (this.currentAttack === 'MOLTEN_QUAKE') {
      this._posePlungeGround(pose, t, 0.68, 0.92, 0.96);
    } else if (this.currentAttack === 'TRIPLE_FORGE_SLAM') {
      const titanSlam = (lt, start, end, rec) => {
        if (lt < start) {
          const e = smoothstep(lt / Math.max(0.01, start));
          pose.torsoX = -0.22 * e;
          pose.torsoY = -0.20 * e;
          pose.rShX = lerp(-0.42, -2.25, e);
          pose.rShY = 0.22 * e;
          pose.rShZ = lerp(-0.18, 0.22, e);
          pose.lShX = lerp(-0.35, -1.85, e);
          pose.swX = lerp(0.30, -0.12, e);
        } else if (lt <= end) {
          const e = smoothstep((lt - start) / Math.max(0.01, end - start));
          pose.bodyY = lerp(this.baseBodyY, 1.40, e);
          pose.torsoX = lerp(-0.22, 0.38, e);
          pose.torsoY = lerp(-0.20, 0.16, e);
          pose.rShX = lerp(-2.25, -0.82, e);
          pose.rShY = lerp(0.22, 0.36, e);
          pose.rShZ = lerp(0.22, 0.42, e);
          pose.lShX = lerp(-1.85, -0.80, e);
          pose.swX = lerp(-0.12, 0.86, e);
        } else {
          const e = smoothstep((lt - end) / Math.max(0.01, rec));
          pose.bodyY = lerp(1.40, this.baseBodyY, e);
          pose.torsoX = 0.38 * (1 - e);
          pose.torsoY = 0.16 * (1 - e);
          pose.rShX = lerp(-0.82, -0.42, e);
          pose.rShY = 0.36 * (1 - e);
          pose.rShZ = lerp(0.42, -0.18, e);
          pose.lShX = lerp(-0.80, -0.35, e);
          pose.swX = lerp(0.86, 0.30, e);
        }
      };
      if (t < 1.02) titanSlam(t, 0.62, 0.86, 0.16);
      else if (t < 1.74) titanSlam(t - 1.02, 0.30, 0.54, 0.18);
      else titanSlam(t - 1.74, 0.36, 0.60, 0.78);
    } else if (this.currentAttack === 'FORGE_CHARGE') {
      if (t < 0.60) {
        const e = smoothstep(t / 0.60);
        pose.bodyY = lerp(this.baseBodyY, 1.44, e);
        pose.torsoX = lerp(0.08, 0.34, e);
        pose.rShX = lerp(-1.78, -0.66, e);
        pose.rShZ = lerp(-0.42, -0.50, e);
        pose.swX = lerp(-0.22, 0.72, e);
      } else if (t <= 1.16) {
        pose.bodyY = 1.44;
        pose.torsoX = 0.34;
        pose.rShX = -0.66;
        pose.rShZ = -0.46;
        pose.swX = 0.72;
        pose.leftLegX = Math.sin(t * 16) * 0.55;
        pose.rightLegX = -Math.sin(t * 16) * 0.55;
      } else if (t <= 1.46) {
        const e = smoothstep((t - 1.16) / 0.30);
        pose.bodyY = lerp(1.44, this.baseBodyY, e);
        pose.torsoX = lerp(0.34, -0.22, e);
        pose.torsoY = 0.85 * e;
        pose.rShX = lerp(-0.66, -1.95, e);
        pose.rShZ = lerp(-0.46, 0.48, e);
        pose.swX = lerp(0.72, 0.20, e);
      } else {
        const e = smoothstep((t - 1.46) / 0.78);
        pose.torsoX = lerp(-0.22, 0.08, e);
        pose.torsoY = 0.85 * (1 - e);
        pose.rShX = lerp(-1.95, -1.78, e);
        pose.rShZ = lerp(0.48, -0.42, e);
        pose.swX = lerp(0.20, -0.22, e);
      }
    } else if (this.currentAttack === 'ANVIL_GOLF_SWING') {
      if (t < 0.88) {
        const e = smoothstep(t / 0.88);
        pose.bodyY = lerp(this.baseBodyY, 1.42, e);
        pose.torsoY = lerp(-0.18, -1.24, e);
        pose.torsoX = lerp(0.08, 0.36, e);
        pose.rShX = lerp(-1.78, -0.64, e);
        pose.rShZ = lerp(-0.42, -0.92, e);
        pose.swX = lerp(-0.22, 0.62, e);
      } else if (t <= 1.20) {
        const e = smoothstep((t - 0.88) / 0.32);
        pose.bodyY = 1.42;
        pose.torsoY = lerp(-1.24, 1.22, e);
        pose.torsoX = 0.36;
        pose.rShX = -0.64;
        pose.rShZ = lerp(-0.92, 0.82, e);
        pose.swX = 0.62;
      } else {
        const e = smoothstep((t - 1.20) / 0.84);
        pose.bodyY = lerp(1.42, this.baseBodyY, e);
        pose.torsoY = lerp(1.22, -0.18, e);
        pose.torsoX = lerp(0.36, 0.08, e);
        pose.rShX = lerp(-0.64, -1.78, e);
        pose.rShZ = lerp(0.82, -0.42, e);
        pose.swX = lerp(0.62, -0.22, e);
      }
    }
  }
}

// ============================================================================
// #4 墓穴死神・莫爾凱 (Malkai, Crypt Reaper) — Floating Spectral Wraith!
// Non-hyper-armor wraith (`flinchMode: 'light'`, mist-blinks away after 2 flinches!),
// eerie hovering glide, 360° wide reaping scythe spin, translucent mist teleport!
// ============================================================================
export class MalkaiController extends BaseBossController {
  constructor(rig, vfx, sound, trail) {
    super(rig, vfx, sound, trail, {
      phases: [
        { maxHp: 1150, trigger: 'revive' },
        { maxHp: 1150 },
      ],
      maxPoise: 95,
      moveSpeedP1: 4.3,
      moveSpeedP2: 5.1,
      strafeSpeed: 3.3,
      baseBodyY: 1.62,
      kneelBodyY: 1.04,
      p1TrailColor: 0x70f5c4,
      p2TrailColor: 0x26ffaa,
      p2BurstColor: 0x28ffaa,
      deathColor: 0x7effcc,
      hasGrab: true,
      grabStyle: 'behead', // SCYTHE DECAPITATION GRAB!
      phaseScales: [1.0, 1.22],
      flinchMode: 'light',
      maxConsecutiveFlinches: 2,
    });
  }

  _isAirborne() {
    if (super._isAirborne()) return true;
    return this.state === 'ATTACK' && this.currentAttack === 'PHANTOM_GUILLOTINE';
  }

  _hasCurrentHyperArmor() {
    return (
      this.currentAttack === 'SHADOW_BLINK' ||
      this.currentAttack === 'SOUL_HARVEST' ||
      this.currentAttack === 'SPECTRAL_WAVE' ||
      this.currentAttack === 'REAPER_GRAB' ||
      this.currentAttack === 'PHANTOM_GUILLOTINE'
    );
  }

  _onFlinchEscape() {
    this.state = 'ATTACK';
    this.currentAttack = 'SHADOW_BLINK';
    this.attackTimer = 0;
    this.swingFlags = {};
    return true;
  }

  _setWraithOpacity(alpha) {
    const isFade = alpha < 0.99;
    for (const m of this.rig.armorMaterials) {
      if (m.transparent !== isFade) {
        m.transparent = isFade;
        m.depthWrite = !isFade;
        m.needsUpdate = true;
      }
      m.opacity = isFade ? alpha : 1.0;
    }
  }

  _afterStateUpdate() {
    // Ensure wraith opacity always returns to 1.0 outside SHADOW_BLINK, PHANTOM_GUILLOTINE & DEAD
    const isSpectralVanish =
      this.state === 'ATTACK' &&
      (this.currentAttack === 'SHADOW_BLINK' || this.currentAttack === 'PHANTOM_GUILLOTINE');
    if (this.state !== 'DEAD' && !isSpectralVanish) {
      this._setWraithOpacity(1.0);
    }
  }

  _animateNeutralPose(pose) {
    // Ghostly hovering glide — zero stiff knight leg-marching!
    pose.bodyY = this.baseBodyY + Math.sin(this.elapsedAnim * 2.8) * 0.14;
    pose.torsoX = 0.14;
    pose.torsoZ = Math.sin(this.elapsedAnim * 1.9) * 0.06;
    pose.rShX = -0.32;
    pose.rShZ = -0.48;
    pose.swX = -0.35;
    pose.lShX = -0.68;
    pose.lShZ = 0.42;
    pose.leftLegX = 0;
    pose.rightLegX = 0;
  }

  _pickAttack(dist, player) {
    this.state = 'ATTACK';
    this.attackTimer = 0;
    this.swingFlags = {};
    const p2 = this.phase >= 2;
    const roll = Math.random();
    if (player && player.isBlocking && dist < 5.2 && this.grabCooldown <= 0 && roll < 0.6) {
      this.currentAttack = 'REAPER_GRAB';
      this.grabCooldown = 7.5;
      return;
    }
    if (dist > 5.8) {
      if (roll < 0.38) this.currentAttack = 'PHANTOM_GUILLOTINE';
      else this.currentAttack = p2 && roll < 0.72 ? 'SPECTRAL_WAVE' : 'SHADOW_BLINK';
    } else if (roll < 0.22) {
      this.currentAttack = 'SCYTHE_REAP';
    } else if (roll < 0.42) {
      this.currentAttack = 'WRAITH_SPIN';
    } else if (roll < 0.58) {
      this.currentAttack = 'SHADOW_BLINK';
    } else if (roll < 0.72) {
      this.currentAttack = 'PHANTOM_GUILLOTINE';
    } else if (this.grabCooldown <= 0 && roll < 0.84) {
      this.currentAttack = 'REAPER_GRAB';
      this.grabCooldown = 7.5;
    } else if (roll < 0.93) {
      this.currentAttack = 'SOUL_HARVEST';
    } else {
      this.currentAttack = p2 ? 'SPECTRAL_WAVE' : 'SCYTHE_REAP';
    }
  }

  _updateAttack(dt, player, dist, targetYaw, callbacks) {
    this.attackTimer += dt;
    const t = this.attackTimer;
    const p2 = this.phase === 2;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let trail = false;

    if (this.currentAttack === 'SCYTHE_REAP') {
      // Wide low sweeping Grim Reaper spinning scythe harvest (2 fluid sweeping arcs!)
      if (t < 0.50) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8.5);
      if (t >= 0.32 && t < 0.58) this._showParryGlint((t - 0.32) / 0.26);
      if (t >= 0.54 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(false, p2);
      }
      if (t >= 0.54 && t <= 0.80) {
        trail = true;
        this.pos.addScaledVector(fwd, 5.4 * dt);
        if (t >= 0.58 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 1.02, damage: p2 ? 200 : 170, staminaDrain: 30, parryable: true }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t > 0.82 && t < 1.14) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
      if (t >= 0.96 && t < 1.24) this._showParryGlint((t - 0.96) / 0.28);
      if (t >= 1.18 && !this.swingFlags.s2) {
        this.swingFlags.s2 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 1.18 && t <= 1.46) {
        trail = true;
        this.pos.addScaledVector(fwd, 6.2 * dt);
        if (t >= 1.22 && !this.swingFlags.h2) {
          if (this._tryBladeSegmentHit(player, { radius: 1.04, damage: p2 ? 225 : 190, staminaDrain: 36, parryable: true, knockback: 3.0 }, callbacks, dt)) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 2.10) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.58 : 0.82;
      }
    } else if (this.currentAttack === 'SHADOW_BLINK') {
      // True spectral mist fade-out (0 -> 0.42s), flanking teleport, materialize + ambush reap!
      if (t < 0.42) {
        this._setWraithOpacity(Math.max(0.14, 1 - (t / 0.34) * 0.86));
        if (!this.swingFlags.vanish) {
          this.swingFlags.vanish = true;
          this.sound.playRoll();
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), {
            count: 26,
            color: 0x38ffbc,
            speed: 5.5,
            life: 0.45,
            gravity: -1.5,
            size: 1.0,
          });
        }
      } else {
        this._setWraithOpacity(Math.min(1, 0.18 + ((t - 0.42) / 0.16) * 0.82));
        if (!this.swingFlags.blinked) {
          this.swingFlags.blinked = true;
          const side = Math.random() < 0.5 ? 1 : -1;
          const angle = player.yaw + side * 1.15;
          this.pos.set(player.pos.x + Math.sin(angle) * 3.8, 0, player.pos.z + Math.cos(angle) * 3.8);
          const rLen = Math.hypot(this.pos.x, this.pos.z);
          if (rLen > ARENA_RADIUS - 1.5) {
            const s = (ARENA_RADIUS - 1.5) / rLen;
            this.pos.x *= s;
            this.pos.z *= s;
          }
          this.yaw = Math.atan2(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), {
            count: 28,
            color: 0x42ffb8,
            speed: 6.2,
            life: 0.42,
            gravity: -1.5,
            size: 1.05,
          });
        }
      }
      if (t >= 0.42 && t < 0.80) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 12);
        if (t >= 0.54) this._showParryGlint((t - 0.54) / 0.28);
      }
      if (t >= 0.84 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 0.84 && t <= 1.10) {
        trail = true;
        this.pos.addScaledVector(fwd, 9.5 * dt);
        if (t >= 0.88 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 1.0, damage: p2 ? 235 : 200, staminaDrain: 36, parryable: true, knockback: 3.0 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.76) {
        this._setWraithOpacity(1.0);
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.6 : 0.85;
      }
    } else if (this.currentAttack === 'SOUL_HARVEST') {
      if (t < 0.56) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7.5);
        if (dist < 2.9) this.pos.addScaledVector(fwd, -2.5 * dt);
        if (t >= 0.20) this._showParryGlint((t - 0.20) / 0.36, true);
      } else if (t <= 0.88) {
        trail = true;
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, true);
        }
        if (!this.swingFlags.wall && t >= 0.66) {
          this.swingFlags.wall = true;
          this.vfx.spawnFlameWall(this.pos, fwd, {
            phase2: p2,
            damage: p2 ? 245 : 210,
            arenaRadius: ARENA_RADIUS - 0.9,
            arcRadius: 3.15,
            fissureColor: 0x26e699,
            outerColor: 0x1ee69a,
            innerColor: 0xc8ffec,
            lightColor: 0x2cffb2,
          });
          callbacks.onCameraShake(0.28);
        }
      }
      if (t >= 1.66) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.68 : 0.9;
      }
    } else if (this.currentAttack === 'SPECTRAL_WAVE') {
      if (t < 0.54) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
      if (t >= 0.36 && t < 0.62) this._showParryGlint((t - 0.36) / 0.26);
      if (t >= 0.58 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 0.58 && t <= 0.84) {
        trail = true;
        const volley = (this.swingFlags.volley ??= { hit: false });
        if (t >= 0.62 && !volley.hit) {
          if (this._tryBladeSegmentHit(player, { radius: 0.96, damage: 210, staminaDrain: 34, parryable: true }, callbacks, dt)) {
            volley.hit = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
        if (!this.swingFlags.wave && t >= 0.76) {
          this.swingFlags.wave = true;
          this.vfx.spawnFireWave(this.pos.clone().addScaledVector(fwd, 2.0), fwd, 200, {
            outerColor: 0x24e69a,
            innerColor: 0xd9fff2,
            sparkColor: 0x42ffb8,
            speed: 15.5,
            volley,
          });
        }
      }
      if (t >= 1.52) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.68;
      }
    } else if (this.currentAttack === 'REAPER_GRAB') {
      if (t >= 0.88 && t <= 1.28) trail = true;
      this._runGrabLunge(dt, t, player, targetYaw, callbacks, fwd);
    } else if (this.currentAttack === 'WRAITH_SPIN') {
      // Levitating Spectral Scythe Cyclone: 2 continuous 360° gliding harvest spins!
      const spins = [
        { s: 0.50, e: 0.78, key: '1', dmg: p2 ? 185 : 155, kb: 1.4 },
        { s: 0.94, e: 1.22, key: '2', dmg: p2 ? 215 : 180, kb: 3.0 },
      ];
      for (const sp of spins) {
        if (t > sp.s - 0.24 && t < sp.s - 0.02) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
        if (t >= sp.s - 0.18 && t < sp.s + 0.06) this._showParryGlint((t - (sp.s - 0.18)) / 0.24);
        if (t >= sp.s && !this.swingFlags['s' + sp.key]) {
          this.swingFlags['s' + sp.key] = true;
          this.sound.playBossSwing(sp.key === '2', p2);
        }
        if (t >= sp.s && t <= sp.e) {
          trail = true;
          this.pos.addScaledVector(fwd, 7.6 * dt);
          if (Math.random() < 0.55) {
            this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), { count: 1, color: 0x38ffbc, speed: 4.0, life: 0.26, size: 0.85 });
          }
          if (t >= sp.s + 0.04 && !this.swingFlags['h' + sp.key]) {
            if (this._tryBladeSegmentHit(player, { radius: 1.12, damage: sp.dmg, staminaDrain: 30, parryable: true, knockback: sp.kb }, callbacks, dt)) {
              this.swingFlags['h' + sp.key] = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
      }
      if (t >= 1.88) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.58 : 0.82;
      }
    } else if (this.currentAttack === 'PHANTOM_GUILLOTINE') {
      // Spectral Vanish -> Airborne Materialize right in front -> Plunging Guillotine Scythe Chop!
      if (t < 0.42) {
        this._setWraithOpacity(Math.max(0.14, 1 - (t / 0.34) * 0.86));
        if (!this.swingFlags.vanish) {
          this.swingFlags.vanish = true;
          this.sound.playRoll();
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), { count: 24, color: 0x38ffbc, speed: 5.5, life: 0.45, gravity: -1.5, size: 1.0 });
        }
      } else if (!this.swingFlags.blinked) {
        this.swingFlags.blinked = true;
        const pFwd = new THREE.Vector3(Math.sin(player.yaw), 0, Math.cos(player.yaw));
        this.pos.copy(player.pos).addScaledVector(pFwd, 2.35);
        const rLen = Math.hypot(this.pos.x, this.pos.z);
        if (rLen > ARENA_RADIUS - 1.5) this.pos.multiplyScalar((ARENA_RADIUS - 1.5) / rLen);
        this.pos.y = 2.6;
        this.yaw = Math.atan2(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
        this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), { count: 24, color: 0x38ffbc, speed: 6.0, life: 0.42, size: 1.05 });
      }
      if (t >= 0.42 && t < 0.72) {
        this._setWraithOpacity(Math.min(1, 0.25 + ((t - 0.42) / 0.20) * 0.75));
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
        this.pos.y = lerp(2.6, 1.4, smoothstep((t - 0.42) / 0.30));
        if (t >= 0.46) this._showParryGlint((t - 0.46) / 0.26);
      } else if (t >= 0.72 && t <= 1.02) {
        this._setWraithOpacity(1);
        trail = true;
        this.pos.y = lerp(1.4, 0, smoothstep((t - 0.72) / 0.22));
        this.pos.addScaledVector(fwd, 5.0 * dt);
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, true);
        }
        if (t >= 0.76 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 1.16, damage: p2 ? 275 : 235, staminaDrain: 42, parryable: true, knockback: 3.6 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
        if (t >= 0.96 && !this.swingFlags.slam) {
          this.swingFlags.slam = true;
          const imp = this._getBladeTipGroundPos();
          this.sound.playGroundSlam(true);
          this.vfx.spawnRing(imp, { color: 0x26ffaa, startScale: 0.45, endScale: 4.8, life: 0.44 });
          callbacks.onCameraShake(0.45);
        }
      } else if (t > 1.02) {
        this.pos.y = 0;
        this._setWraithOpacity(1);
      }
      if (t >= 1.72) {
        this.pos.y = 0;
        this._setWraithOpacity(1);
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.62 : 0.86;
      }
    }
    return trail;
  }

  _animateAttackPose(pose) {
    const t = this.attackTimer;
    pose.leftLegX = 0;
    pose.rightLegX = 0;
    pose.bodyY = this.baseBodyY + Math.sin(this.elapsedAnim * 3.0) * 0.10;
    if (this.currentAttack === 'SCYTHE_REAP') {
      // Wide low horizontal Grim Reaper scythe sweep -> reverse spinning harvest at chest/waist height!
      if (t < 0.54) {
        const e = smoothstep(t / 0.54);
        pose.torsoY = -1.15 * e;
        pose.torsoX = 0.24 * e;
        pose.rShX = lerp(-0.32, -1.02, e);
        pose.rShZ = lerp(-0.48, -1.12, e);
        pose.swX = lerp(-0.35, 1.05, e);
      } else if (t <= 0.80) {
        const e = smoothstep((t - 0.54) / 0.26);
        pose.torsoY = lerp(-1.15, 1.18, e);
        pose.torsoX = 0.26;
        pose.rShX = lerp(-1.02, -0.78, e);
        pose.rShZ = lerp(-1.12, 0.92, e);
        pose.swX = 1.05;
      } else if (t < 1.18) {
        const e = smoothstep((t - 0.80) / 0.38);
        pose.torsoY = lerp(1.18, 1.35, e);
        pose.torsoX = 0.26;
        pose.rShX = lerp(-0.78, -1.04, e);
        pose.rShZ = lerp(0.92, 1.02, e);
        pose.swX = lerp(1.05, 1.12, e);
      } else if (t <= 1.46) {
        const e = smoothstep((t - 1.18) / 0.28);
        pose.torsoY = lerp(1.35, -1.20, e);
        pose.torsoX = 0.28;
        pose.rShX = lerp(-1.04, -0.74, e);
        pose.rShZ = lerp(1.02, -1.10, e);
        pose.swX = 1.15;
      } else {
        const e = smoothstep((t - 1.46) / 0.64);
        pose.torsoY = -1.20 * (1 - e);
        pose.torsoX = lerp(0.28, 0.14, e);
        pose.rShX = lerp(-0.74, -0.32, e);
        pose.rShZ = lerp(-1.10, -0.48, e);
        pose.swX = lerp(1.15, -0.35, e);
      }
    } else if (this.currentAttack === 'SHADOW_BLINK') {
      if (t < 0.42) {
        const e = smoothstep(t / 0.42);
        pose.torsoX = 0.36 * e;
        pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.32, e);
        pose.lShX = lerp(-0.68, -1.45, e);
      } else {
        this._poseSlash1(pose, t - 0.42, 0.42, 0.68, 0.42, 0.66);
        const rec = smoothstep(Math.min(1, (t - 0.42) / 0.42));
        pose.lShX = lerp(-1.45, -0.35, rec);
      }
    } else if (this.currentAttack === 'SOUL_HARVEST') {
      this._posePlungeGround(pose, t, 0.56, 0.82, 0.84);
    } else if (this.currentAttack === 'SPECTRAL_WAVE') {
      this._poseSlash1(pose, t, 0.58, 0.84, 0.58, 0.68);
    } else if (this.currentAttack === 'REAPER_GRAB') {
      this._poseScytheHookGrab(pose, t);
    } else if (this.currentAttack === 'WRAITH_SPIN') {
      const endSpin = 0.76 * 14.5;
      const endTorsoY = -1.25 * Math.cos(endSpin);
      const endRShZ = -1.18 * Math.cos(endSpin);
      if (t < 0.50) {
        const e = smoothstep(t / 0.50);
        pose.bodyY = this.baseBodyY + 0.25 * e;
        pose.torsoY = -1.25 * e;
        pose.torsoX = lerp(0.14, 0.24, e);
        pose.rShX = lerp(-0.32, -0.84, e);
        pose.rShZ = lerp(-0.48, -1.18, e);
        pose.swX = lerp(-0.35, 1.08, e);
      } else if (t <= 1.26) {
        const spin = (t - 0.50) * 14.5;
        pose.bodyY = this.baseBodyY + 0.25;
        pose.torsoY = -1.25 * Math.cos(spin);
        pose.torsoX = 0.24;
        pose.rShX = -0.84;
        pose.rShZ = -1.18 * Math.cos(spin);
        pose.swX = 1.08;
      } else {
        const e = smoothstep((t - 1.26) / 0.62);
        pose.bodyY = lerp(this.baseBodyY + 0.25, this.baseBodyY, e);
        pose.torsoY = endTorsoY * (1 - e);
        pose.torsoX = lerp(0.24, 0.14, e);
        pose.rShX = lerp(-0.84, -0.32, e);
        pose.rShZ = lerp(endRShZ, -0.48, e);
        pose.swX = lerp(1.08, -0.35, e);
      }
    } else if (this.currentAttack === 'PHANTOM_GUILLOTINE') {
      this._poseOverheadSlam(pose, Math.max(0, t - 0.42), 0.30, 0.58, 0.72);
    }
  }
}

// ============================================================================
// #5 雷霆龍騎・凱爾沃斯 (Kaelvos, Storm Dragoon) — TRUE WINGED AERIAL FLIGHT!
// Flapping drake wings, STORM_FLIGHT_STRAFE (soars to 4.6m, flies sweeping arc firing
// 2 aimed lightning bolts -> meteor dragoon spear dive!), braced polearm combo, Thunder Dive!
// ============================================================================
export class KaelvosController extends BaseBossController {
  constructor(rig, vfx, sound, trail) {
    super(rig, vfx, sound, trail, {
      phases: [
        { maxHp: 1450, trigger: 'threshold', threshold: 0.50 },
        { maxHp: 1450, trigger: 'revive' },
        { maxHp: 1150 },
      ],
      maxPoise: 100,
      moveSpeedP1: 4.3,
      moveSpeedP2: 5.1,
      moveSpeedP3: 5.7,
      strafeSpeed: 3.0,
      kneelBodyY: 1.04,
      p1TrailColor: 0xffe488,
      p2TrailColor: 0xffd23f,
      p3TrailColor: 0x80ecff,
      p2BurstColor: 0xffd23f,
      p3BurstColor: 0x62e2ff,
      deathColor: 0xffe999,
      phaseScales: [1.0, 1.12, 1.28],
      levitateOnRevive: true,
    });
    this.flightAngle = 0;
    this.flightCooldown = 3.5;
  }

  _onReset() {
    this.flightCooldown = 3.5;
  }

  _afterStateUpdate(dt) {
    if (this.flightCooldown > 0) this.flightCooldown = Math.max(0, this.flightCooldown - dt);
  }

  _isAirborne() {
    if (super._isAirborne()) return true;
    return (
      this.state === 'ATTACK' &&
      (this.currentAttack === 'THUNDER_DIVE' ||
        this.currentAttack === 'STORM_FLIGHT_STRAFE' ||
        this.currentAttack === 'WING_GALE_SLAM')
    );
  }

  _animateNeutralPose(pose) {
    // Low braced Dragoon spear guard with breathing golden drake wings!
    pose.torsoY = -0.35;
    pose.torsoX = 0.08;
    pose.rShX = -0.75;
    pose.rShZ = -0.25;
    pose.swX = 0.72;
    pose.lShX = -0.82;
    pose.lShZ = -0.25;
    pose.wingFlap = Math.sin(this.elapsedAnim * 3.4) * 0.16;
    pose.wingSpread = 0.25;
  }

  _pickAttack(dist) {
    this.state = 'ATTACK';
    this.attackTimer = 0;
    this.swingFlags = {};
    const p2 = this.phase >= 2;
    const roll = Math.random();
    const canFly = this.flightCooldown <= 0;
    if (dist > 6.2) {
      if (canFly && roll < 0.26) {
        this.currentAttack = 'STORM_FLIGHT_STRAFE';
        this.flightCooldown = 9.0;
      } else if (roll < 0.52) this.currentAttack = 'LIGHTNING_SKEWER';
      else if (p2 && roll < 0.78) this.currentAttack = 'STORM_BOLT_WAVE';
      else this.currentAttack = 'THUNDER_DIVE';
    } else if (roll < 0.24) {
      this.currentAttack = 'SPEAR_COMBO';
    } else if (roll < 0.44) {
      this.currentAttack = 'LIGHTNING_SKEWER';
    } else if (roll < 0.62) {
      this.currentAttack = 'WING_GALE_SLAM';
    } else if (canFly && roll < 0.76) {
      this.currentAttack = 'STORM_FLIGHT_STRAFE';
      this.flightCooldown = 9.0;
    } else if (roll < 0.88) {
      this.currentAttack = 'THUNDER_DIVE';
    } else if (roll < 0.94) {
      this.currentAttack = 'STORM_PILLARS';
    } else {
      this.currentAttack = p2 ? 'STORM_BOLT_WAVE' : 'SPEAR_COMBO';
    }
  }

  _updateAttack(dt, player, dist, targetYaw, callbacks) {
    this.attackTimer += dt;
    const t = this.attackTimer;
    const p2 = this.phase >= 2;
    const p3 = this.phase >= 3;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let trail = false;

    if (this.currentAttack === 'STORM_FLIGHT_STRAFE') {
      // BALANCED AERIAL FLIGHT ATTACK (fair rhythm + clear dive telegraph + juicy landing punish window!):
      // 0.00->0.60s: Ascends to y=4.6m
      // 0.60->1.95s: Banking strafe arc firing 1 (P1) or 2 well-spaced (P2/P3) Sky Lightning Bolts -> Lightning Waves
      // 1.95->2.35s: Clear hover-lock dive telegraph with crimson glint & ground landing warning ring!
      // 2.35->2.93s: Meteor dragoon spear dive onto locked spot (3.8m fair AoE)
      // 2.93->3.95s: Heavy landing recovery window for player punish!
      if (t < 0.60) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
        const e = smoothstep(t / 0.60);
        this.pos.y = 4.6 * e;
        if (!this.swingFlags.takeoff) {
          this.swingFlags.takeoff = true;
          this.flightAngle = Math.atan2(this.pos.z, this.pos.x);
          this.sound.playBossSwing(true, true);
          this.vfx.spawnRing(new THREE.Vector3(this.pos.x, 0.1, this.pos.z), { color: 0xffdc55, startScale: 0.5, endScale: 4.5, life: 0.42 });
        }
        if (t >= 0.25) this._showParryGlint((t - 0.25) / 0.35, true);
      } else if (t < 1.95) {
        this.pos.y = 4.6 + Math.sin((t - 0.60) * 5.2) * 0.30;
        this.flightAngle += dt * (p2 ? 1.25 : 1.05);
        const orbitR = 7.6;
        const tx = Math.cos(this.flightAngle) * orbitR;
        const tz = Math.sin(this.flightAngle) * orbitR;
        this.pos.x += (tx - this.pos.x) * Math.min(1, dt * 3.2);
        this.pos.z += (tz - this.pos.z) * Math.min(1, dt * 3.2);
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);

        if (Math.random() < 0.48) {
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.6, 0)), { count: 1, color: 0xffe46b, speed: 2.0, life: 0.26, size: 0.68 });
        }

        // Well-spaced Sky Lightning Bolts: 1 bolt in P1 (1.05s), 2 well-spaced bolts in P2/P3 (0.95s & 1.65s)
        const boltSchedule = p2 ? [[0.95, 'bolt1'], [1.65, 'bolt2']] : [[1.05, 'bolt1']];
        for (const [bt, key] of boltSchedule) {
          if (!this.swingFlags[key] && t >= bt) {
            this.swingFlags[key] = true;
            this.sound.playSwing(true, true);
            this.rig.root.rotation.y = this.yaw;
            this._animatePose(0);
            this.rig.root.updateMatrixWorld(true);
            const spearTip = new THREE.Vector3();
            this.rig.swordTip.getWorldPosition(spearTip);

            const aim = new THREE.Vector3().subVectors(player.pos, this.pos);
            aim.y = 0;
            if (aim.lengthSq() > 0.01) aim.normalize();
            else aim.copy(fwd);
            const groundOrigin = new THREE.Vector3(this.pos.x, 0.12, this.pos.z).addScaledVector(aim, 2.4);

            this.vfx.spawnSkyBolt(spearTip, groundOrigin, {
              outerColor: p3 ? 0x52e0ff : 0xffdc4a,
              innerColor: 0xffffff,
              sparkColor: p3 ? 0x8beeff : 0xffe885,
              life: 0.36,
            });
            callbacks.onCameraShake(0.20);

            this.vfx.spawnFireWave(groundOrigin, aim, p3 ? 160 : p2 ? 145 : 125, {
              outerColor: p3 ? 0x52e0ff : 0xffdc4a,
              innerColor: 0xf4fcff,
              sparkColor: 0x70dcff,
              speed: p3 ? 14.6 : p2 ? 13.8 : 13.0,
              style: 'lightning',
            });
          }
        }
        this.leapStart.copy(this.pos);
        this.leapTarget.copy(player.pos);
      } else if (t < 2.35) {
        // Clear 0.40s dive telegraph hover + warning ring on landing spot so player can cleanly dodge!
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
        this.pos.y = 4.6 + Math.sin((t - 1.95) * 10) * 0.12;
        this._showParryGlint(Math.min(1, (t - 1.95) / 0.30), true);
        if (t < 2.08) {
          this.leapStart.copy(this.pos);
          this.leapTarget.copy(player.pos);
        } else if (!this.swingFlags.diveWarn) {
          this.swingFlags.diveWarn = true;
          this.vfx.spawnRing(new THREE.Vector3(this.leapTarget.x, 0.12, this.leapTarget.z), {
            color: 0xff4c38,
            startScale: 3.6,
            endScale: 0.6,
            life: 0.42,
          });
        }
      } else if (t <= 2.93) {
        trail = true;
        const p = Math.min(1, (t - 2.35) / 0.58);
        const e = p * p;
        this.pos.x = lerp(this.leapStart.x, this.leapTarget.x, e);
        this.pos.z = lerp(this.leapStart.z, this.leapTarget.z, e);
        this.pos.y = lerp(this.leapStart.y, 0, e);
        if (!this.swingFlags.diveSfx) {
          this.swingFlags.diveSfx = true;
          this.sound.playBossSwing(true, true);
        }
      } else {
        this.pos.y = 0;
        if (!this.swingFlags.slam) {
          this.swingFlags.slam = true;
          this.sound.playGroundSlam(true);
          this.vfx.spawnRing(this.pos, { color: p3 ? 0x62e2ff : 0xffdc52, startScale: 0.5, endScale: 5.6, life: 0.46 });
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), { count: 32, color: p3 ? 0x8beeff : 0xffe885, speed: 9.5, life: 0.52, size: 1.1 });
          callbacks.onCameraShake(0.52);
          if (dist < 3.8) {
            player.receiveBossAttack({ damage: p3 ? 230 : p2 ? 210 : 185, staminaDrain: 40, parryable: false, knockback: 3.6 }, this, callbacks);
          }
        }
      }
      if (t >= 3.95) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p3 ? 0.85 : p2 ? 0.95 : 1.10;
      }
    } else if (this.currentAttack === 'SPEAR_COMBO') {
      const hits = [
        { s: 0.46, e: 0.68, key: '1', dmg: p2 ? 175 : 150, spd: 9.5 },
        { s: 0.98, e: 1.22, key: '2', dmg: p2 ? 190 : 165, spd: 8.5 },
        { s: 1.54, e: 1.82, key: '3', dmg: p2 ? 235 : 200, spd: 16.5 },
      ];
      for (const h of hits) {
        if (t > h.s - 0.30 && t < h.s - 0.04) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
        if (t >= h.s - 0.20 && t < h.s + 0.06) this._showParryGlint((t - (h.s - 0.20)) / 0.26);
        if (t >= h.s && !this.swingFlags['s' + h.key]) {
          this.swingFlags['s' + h.key] = true;
          this.sound.playSwing(h.key === '3', p2);
        }
        if (t >= h.s && t <= h.e) {
          trail = true;
          this.pos.addScaledVector(fwd, h.spd * dt);
          if (t >= h.s + 0.04 && !this.swingFlags['h' + h.key]) {
            if (this._tryBladeSegmentHit(player, { radius: 0.72, damage: h.dmg, staminaDrain: 30, parryable: true, knockback: 2.8 }, callbacks, dt)) {
              this.swingFlags['h' + h.key] = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
      }
      if (t >= 2.46) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.58 : 0.82;
      }
    } else if (this.currentAttack === 'THUNDER_DIVE') {
      if (t < 0.44) {
        if (t >= 0.14) this._showParryGlint((t - 0.14) / 0.30, true);
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
        this.leapStart.copy(this.pos);
        this.leapTarget.copy(player.pos);
      } else if (t <= 1.08) {
        trail = true;
        const p = Math.min(1, (t - 0.44) / 0.64);
        this.pos.lerpVectors(this.leapStart, this.leapTarget, p);
        this.pos.y = Math.sin(p * Math.PI) * 6.2;
        if (!this.swingFlags.s1 && p > 0.55) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, true);
        }
      } else {
        this.pos.y = 0;
        if (!this.swingFlags.slam) {
          this.swingFlags.slam = true;
          this.sound.playGroundSlam(true);
          this.vfx.spawnRing(this.pos, { color: p3 ? 0x62e2ff : 0xffdc52, startScale: 0.6, endScale: p3 ? 8.4 : 7.5, life: 0.50 });
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), { count: 38, color: p3 ? 0x8beeff : 0xffe885, speed: 11, life: 0.58, size: 1.15 });
          callbacks.onCameraShake(p3 ? 0.68 : 0.6);
          if (dist < (p3 ? 5.6 : 5.2)) {
            player.receiveBossAttack({ damage: p3 ? 300 : p2 ? 280 : 240, staminaDrain: 48, parryable: false, knockback: 4.2 }, this, callbacks);
          }
        }
      }
      if (t >= 1.98) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.68 : 0.92;
      }
    } else if (this.currentAttack === 'STORM_PILLARS') {
      if (t < 0.56) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
        if (dist < 2.9) this.pos.addScaledVector(fwd, -2.5 * dt);
        if (t >= 0.20) this._showParryGlint((t - 0.20) / 0.36, true);
      } else if (t <= 0.86) {
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, true);
        }
        if (!this.swingFlags.wall && t >= 0.66) {
          this.swingFlags.wall = true;
          this.vfx.spawnFlameWall(this.pos, fwd, {
            phase2: p2,
            damage: p2 ? 250 : 215,
            arenaRadius: ARENA_RADIUS - 0.9,
            arcRadius: 3.15,
            fissureColor: 0xffd23f,
            outerColor: 0xffd84a,
            innerColor: 0xf4fbff,
            lightColor: 0xffe066,
          });
          callbacks.onCameraShake(0.32);
        }
      }
      if (t >= 1.66) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.68 : 0.90;
      }
    } else if (this.currentAttack === 'STORM_BOLT_WAVE') {
      if (t < 0.50) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.32 && t < 0.58) this._showParryGlint((t - 0.32) / 0.26);
      if (t >= 0.54 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playSwing(true, true);
      }
      if (t >= 0.54 && t <= 0.80) {
        trail = true;
        const volley = (this.swingFlags.volley ??= { hit: false });
        if (t >= 0.57 && !volley.hit) {
          if (this._tryBladeSegmentHit(player, { radius: 0.86, damage: 205, staminaDrain: 34, parryable: true }, callbacks, dt)) {
            volley.hit = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
        if (!this.swingFlags.wave && t >= 0.72) {
          this.swingFlags.wave = true;
          const spawnPos = this.pos.clone().addScaledVector(fwd, 2.0);
          if (p3) {
            // Phase 3 Storm Overdrive: Twin V-Spread Crackling Lightning Waves (single-hit via shared volley!)
            for (const ang of [-0.20, 0.20]) {
              const d = new THREE.Vector3(Math.sin(this.yaw + ang), 0, Math.cos(this.yaw + ang));
              this.vfx.spawnFireWave(spawnPos, d, 215, {
                outerColor: 0x52e0ff,
                innerColor: 0xf4fcff,
                sparkColor: 0xffe46b,
                speed: 18.2,
                volley,
                style: 'lightning',
              });
            }
          } else {
            this.vfx.spawnFireWave(spawnPos, fwd, 205, {
              outerColor: 0xffdc4a,
              innerColor: 0xf4fcff,
              sparkColor: 0x70dcff,
              speed: 17.5,
              volley,
              style: 'lightning',
            });
          }
        }
      }
      if (t >= 1.44) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p3 ? 0.50 : 0.62;
      }
    } else if (this.currentAttack === 'LIGHTNING_SKEWER') {
      // Twin lightning-fast Dragoon zig-zag dash spear thrusts!
      const thrusts = [
        { s: 0.48, e: 0.76, key: '1', dmg: p2 ? 205 : 175, kb: 1.5 },
        { s: 1.06, e: 1.36, key: '2', dmg: p3 ? 255 : p2 ? 235 : 200, kb: 3.4 },
      ];
      for (const th of thrusts) {
        if (t > th.s - 0.28 && t < th.s - 0.02) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 12);
        if (t >= th.s - 0.20 && t < th.s + 0.06) this._showParryGlint((t - (th.s - 0.20)) / 0.26);
        if (t >= th.s && !this.swingFlags['s' + th.key]) {
          this.swingFlags['s' + th.key] = true;
          this.sound.playSwing(th.key === '2', true);
        }
        if (t >= th.s && t <= th.e) {
          trail = true;
          this.pos.addScaledVector(fwd, 14.5 * dt);
          if (Math.random() < 0.55) {
            this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), { count: 1, color: 0x70e8ff, speed: 4.5, life: 0.24, size: 0.8 });
          }
          if (t >= th.s + 0.04 && !this.swingFlags['h' + th.key]) {
            if (this._tryBladeSegmentHit(player, { radius: 0.84, damage: th.dmg, staminaDrain: 34, parryable: true, knockback: th.kb }, callbacks, dt)) {
              this.swingFlags['h' + th.key] = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
      }
      if (t >= 2.02) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.58 : 0.80;
      }
    } else if (this.currentAttack === 'WING_GALE_SLAM') {
      // Violent drake wing gust (unparryable close burst) -> soaring spear lightning crash!
      if (t < 0.44) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
        if (t >= 0.16) this._showParryGlint((t - 0.16) / 0.28, true);
      } else if (!this.swingFlags.gale && t >= 0.46) {
        this.swingFlags.gale = true;
        this.sound.playBossSwing(true, true);
        this.vfx.spawnRing(this.pos, { color: 0x80ecff, startScale: 0.5, endScale: 5.4, life: 0.42, y: 1.0 });
        this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), { count: 24, color: 0xffe488, speed: 9.5, life: 0.44, size: 1.0 });
        callbacks.onCameraShake(0.36);
        if (dist < 4.4 + this.meleeHitRadiusBonus) {
          player.receiveBossAttack({ damage: p2 ? 175 : 145, staminaDrain: 34, parryable: false, knockback: 1.8 }, this, callbacks);
        }
      }
      if (t >= 0.52 && t < 1.02) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
        const hop = Math.sin(((t - 0.52) / 0.50) * Math.PI);
        this.pos.y = hop * 2.2;
        if (t >= 0.76) this._showParryGlint((t - 0.76) / 0.28);
      } else if (t >= 1.02 && t <= 1.30) {
        this.pos.y = 0;
        trail = true;
        this.pos.addScaledVector(fwd, 9.5 * dt);
        if (!this.swingFlags.s2) {
          this.swingFlags.s2 = true;
          this.sound.playBossSwing(true, true);
        }
        if (t >= 1.06 && !this.swingFlags.h2) {
          if (this._tryBladeSegmentHit(player, { radius: 1.08, damage: p3 ? 285 : p2 ? 260 : 220, staminaDrain: 44, parryable: true, knockback: 3.8 }, callbacks, dt)) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
        if (t >= 1.24 && !this.swingFlags.bolt) {
          this.swingFlags.bolt = true;
          const imp = this._getBladeTipGroundPos();
          this.sound.playGroundSlam(true);
          this.vfx.spawnSkyBolt(new THREE.Vector3(imp.x, 12, imp.z), imp, { outerColor: 0x62e2ff, innerColor: 0xffffff, sparkColor: 0xffe46b, life: 0.36 });
          this.vfx.spawnRing(imp, { color: 0x70e8ff, startScale: 0.5, endScale: 5.2, life: 0.44 });
          callbacks.onCameraShake(0.5);
        }
      } else {
        this.pos.y = 0;
      }
      if (t >= 2.02) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.64 : 0.88;
      }
    }
    return trail;
  }

  _animateAttackPose(pose) {
    const t = this.attackTimer;
    if (this.currentAttack === 'STORM_FLIGHT_STRAFE') {
      if (t < 1.95) {
        // Powerful airborne drake wing-flapping & dynamic spear-hurl motion as each lightning bolt strikes!
        pose.wingFlap = Math.sin(t * 15) * 0.70;
        pose.wingSpread = 0.95;
        pose.torsoX = 0.22;
        pose.torsoZ = -0.22 * Math.sin(t * 2.0);
        const boltPulse =
          this.phase >= 2
            ? Math.exp(-Math.pow((t - 0.95) / 0.14, 2)) + Math.exp(-Math.pow((t - 1.65) / 0.14, 2))
            : Math.exp(-Math.pow((t - 1.05) / 0.14, 2));
        const hurl = Math.min(1, boltPulse);
        pose.rShX = lerp(-1.82, -0.78, hurl);
        pose.swX = lerp(0.28, 0.86, hurl);
        pose.leftLegX = 0.35;
        pose.rightLegX = 0.18;
      } else if (t < 2.35) {
        // Clear poised dive-lock hover overhead!
        const e = smoothstep((t - 1.95) / 0.40);
        pose.wingFlap = Math.sin(t * 18) * 0.45;
        pose.wingSpread = 1.05;
        pose.torsoX = lerp(0.22, -0.18, e);
        pose.rShX = lerp(-1.82, -2.25, e);
        pose.swX = lerp(0.28, -0.10, e);
      } else if (t <= 2.95) {
        // Swept-back spear meteor dive!
        const e = smoothstep((t - 2.35) / 0.60);
        pose.wingFlap = -0.45;
        pose.wingSpread = 0.4;
        pose.torsoX = lerp(-0.18, 0.42, e);
        pose.rShX = lerp(-2.25, -0.78, e);
        pose.swX = lerp(-0.10, 0.72, e);
      } else {
        // Heavy landing recovery kneel -> stand back up (clear punish window!)
        const e = smoothstep((t - 2.95) / 1.00);
        pose.bodyY = lerp(this.baseBodyY - 0.26, this.baseBodyY, e);
        pose.torsoX = lerp(0.42, 0.08, e);
        pose.rShX = lerp(-0.78, -0.75, e);
        pose.swX = 0.72;
        pose.wingFlap = Math.sin(t * 5) * 0.15;
      }
    } else if (this.currentAttack === 'SPEAR_COMBO') {
      if (t < 0.78) this._poseThrustLunge(pose, t, 0.46, 0.68, 0.10);
      else if (t < 1.32) this._poseSlash1(pose, t - 0.78, 0.20, 0.44, 0.20, 0.10);
      else this._poseThrustLunge(pose, t - 1.32, 0.22, 0.50, 0.64);
      pose.wingSpread = 0.45;
      pose.wingFlap = Math.sin(t * 12) * 0.22;
    } else if (this.currentAttack === 'THUNDER_DIVE') {
      this._posePlungeGround(pose, t, 0.88, 1.12, 0.86);
      pose.wingFlap = t < 1.08 ? Math.sin(t * 18) * 0.65 : 0.1;
      pose.wingSpread = t < 1.08 ? 0.9 : 0.25;
    } else if (this.currentAttack === 'STORM_PILLARS') {
      this._posePlungeGround(pose, t, 0.56, 0.80, 0.86);
    } else if (this.currentAttack === 'STORM_BOLT_WAVE') {
      this._poseThrustLunge(pose, t, 0.54, 0.80, 0.64);
    } else if (this.currentAttack === 'LIGHTNING_SKEWER') {
      if (t < 0.84) this._poseThrustLunge(pose, t, 0.48, 0.76, 0.08);
      else this._poseThrustLunge(pose, t - 0.84, 0.22, 0.52, 0.66);
      pose.wingSpread = 0.75;
      pose.wingFlap = -0.3;
    } else if (this.currentAttack === 'WING_GALE_SLAM') {
      if (t < 0.52) {
        const e = smoothstep(t / 0.46);
        pose.torsoX = lerp(-0.18, 0.24, e);
        pose.wingSpread = lerp(0.3, 1.25, e);
        pose.wingFlap = Math.sin(e * Math.PI) * 0.85;
      } else {
        this._poseOverheadSlam(pose, t - 0.52, 0.50, 0.78, 0.72);
        pose.wingSpread = 0.95;
        pose.wingFlap = t < 1.02 ? Math.sin(t * 16) * 0.55 : 0.1;
      }
    }
  }
}

// ============================================================================
// #6 血月狂獸・馬爾格拉斯 (Malgrath, Bloodmoon Stalker) — 4.0m FERAL WEREWOLF BEAST!
// Hunched lupine stance, quadruped bounding pounce, savage 3-BITE MAUL GRAB (jaws chomping!),
// wild double-claw frenzy, and Blood Moon Howl!
// ============================================================================
export class MalgrathController extends BaseBossController {
  constructor(rig, vfx, sound, trail) {
    super(rig, vfx, sound, trail, {
      phases: [
        { maxHp: 1250, trigger: 'revive' },
        { maxHp: 1250 },
      ],
      maxPoise: 95,
      moveSpeedP1: 4.9,
      moveSpeedP2: 5.8,
      strafeSpeed: 3.4,
      baseBodyY: 1.24,
      kneelBodyY: 1.14,
      dynamicKneelChestOffset: 0.20, // Keeps chest crit alignment exact across 1.08x Wolf -> 1.82x Colossal Beast morph!
      phaseScales: [1.08, 1.82],
      p1TrailColor: 0xff5a6e,
      p2TrailColor: 0xff1e38,
      p2BurstColor: 0xff2240,
      deathColor: 0xff7088,
      hasGrab: true,
      grabStyle: 'maul', // TRUE SAVAGE 3-BITE MAUL GRAB!
      isGiant: true,
      collisionRadius: 1.52,
      meleeHitRadiusBonus: 0.35,
      critRangeBonus: 0.45,
      critStandOffBonus: 0.20,
      cameraDist: 8.2,
      cameraHeight: 4.0,
      cameraLookY: 1.85,
    });
  }

  _isAirborne() {
    return this.state === 'ATTACK' && this.currentAttack === 'BEAST_POUNCE';
  }

  _animateNeutralPose(pose) {
    // Hunched feral werewolf prowl with panting snapping jaw!
    const prowl = Math.sin(this.walkCycle) * 0.14;
    pose.bodyY = this.baseBodyY - 0.14 + Math.abs(prowl) * 0.22;
    pose.torsoX = 0.40;
    pose.headX = -0.24;
    pose.jawX = 0.14 + Math.sin(this.elapsedAnim * 4.5) * 0.08;
    pose.rShX = -0.82 + prowl;
    pose.rShZ = -0.32;
    pose.lShX = -0.82 - prowl;
    pose.lShZ = 0.32;
  }

  _pickAttack(dist, player) {
    this.state = 'ATTACK';
    this.attackTimer = 0;
    this.swingFlags = {};
    const roll = Math.random();

    if (player.isBlocking && dist < 5.6 && this.grabCooldown <= 0 && roll < 0.6) {
      this.currentAttack = 'BEAST_GRAB';
      this.grabCooldown = 7.5;
      return;
    }

    if (dist > 5.8) {
      this.currentAttack = roll < 0.58 ? 'BEAST_POUNCE' : 'BLOOD_RUSH_BITE';
    } else if (roll < 0.24) {
      this.currentAttack = 'CLAW_FRENZY';
    } else if (roll < 0.44) {
      this.currentAttack = 'FERAL_UPPERCUT_SLAM';
    } else if (roll < 0.62) {
      this.currentAttack = 'BLOOD_RUSH_BITE';
    } else if (roll < 0.76) {
      this.currentAttack = 'BEAST_POUNCE';
    } else if (this.grabCooldown <= 0 && roll < 0.88) {
      this.currentAttack = 'BEAST_GRAB';
      this.grabCooldown = 7.5;
    } else {
      this.currentAttack = 'BLOOD_HOWL';
    }
  }

  _updateAttack(dt, player, dist, targetYaw, callbacks) {
    this.attackTimer += dt;
    const t = this.attackTimer;
    const p2 = this.phase === 2;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let trail = false;

    if (this.currentAttack === 'CLAW_FRENZY') {
      const swipes = [
        { s: 0.42, e: 0.60, key: '1', dagger: false, dmg: p2 ? 145 : 120 },
        { s: 0.78, e: 0.96, key: '2', dagger: true, dmg: p2 ? 145 : 120 },
        { s: 1.16, e: 1.34, key: '3', dagger: false, dmg: p2 ? 160 : 135 },
        { s: 1.62, e: 1.84, key: '4', dagger: true, dmg: p2 ? 205 : 175 },
      ];
      for (const sw of swipes) {
        if (t > sw.s - 0.22 && t < sw.s - 0.02) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
        if (t >= sw.s - 0.16 && t < sw.s + 0.05) this._showParryGlint((t - (sw.s - 0.16)) / 0.21);
        if (t >= sw.s && !this.swingFlags['s' + sw.key]) {
          this.swingFlags['s' + sw.key] = true;
          this.sound.playSwing(sw.key === '4', p2);
        }
        if (t >= sw.s && t <= sw.e) {
          trail = !sw.dagger;
          this.pos.addScaledVector(fwd, 7.6 * dt);
          if (t >= sw.s + 0.03 && !this.swingFlags['h' + sw.key]) {
            if (this._tryBladeSegmentHit(player, { useDagger: sw.dagger, radius: 1.12, damage: sw.dmg, staminaDrain: 24, parryable: true }, callbacks, dt)) {
              this.swingFlags['h' + sw.key] = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
      }
      if (t >= 2.42) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.52 : 0.76;
      }
    } else if (this.currentAttack === 'BEAST_POUNCE') {
      // Quadruped spring leap across the forest with outstretched twin claws!
      if (t < 0.48) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
      if (t >= 0.30 && t < 0.56) this._showParryGlint((t - 0.30) / 0.26);
      if (t >= 0.52 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 0.52 && t <= 0.88) {
        trail = true;
        const p = (t - 0.52) / 0.36;
        this.pos.addScaledVector(fwd, (dist < 2.4 ? 8.5 : (p2 ? 19.5 : 17.0)) * dt);
        this.pos.y = Math.sin(p * Math.PI) * 0.75;
        if (t >= 0.55 && !this.swingFlags.h1) {
          const hitR = this._tryBladeSegmentHit(player, { radius: 1.25, damage: p2 ? 235 : 195, staminaDrain: 36, parryable: true, knockback: 3.6 }, callbacks, dt);
          const hitL = !hitR && this._tryBladeSegmentHit(player, { useDagger: true, radius: 1.25, damage: p2 ? 235 : 195, staminaDrain: 36, parryable: true, knockback: 3.6 }, callbacks, dt);
          if (hitR || hitL) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      } else {
        this.pos.y = 0;
      }
      if (t >= 1.58) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.55 : 0.80;
      }
    } else if (this.currentAttack === 'BEAST_GRAB') {
      this._runGrabLunge(dt, t, player, targetYaw, callbacks, fwd);
    } else if (this.currentAttack === 'BLOOD_HOWL') {
      if (t < 0.62) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7);
        if (dist < 3.2) this.pos.addScaledVector(fwd, -2.5 * dt);
        if (t >= 0.22) this._showParryGlint((t - 0.22) / 0.40, true);
      } else if (t <= 0.92) {
        if (!this.swingFlags.wall && t >= 0.72) {
          this.swingFlags.wall = true;
          this.sound.playPhaseTransition();
          this.vfx.spawnFlameWall(this.pos, fwd, {
            phase2: p2,
            damage: p2 ? 255 : 215,
            arenaRadius: ARENA_RADIUS - 0.9,
            ringMode: true,
            arcRadius: 3.35,
            fissureColor: 0xc91430,
            outerColor: 0xff1e38,
            innerColor: 0xffc8d0,
            lightColor: 0xff2240,
          });
          callbacks.onCameraShake(0.48);
        }
      }
      if (t >= 1.72) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.62 : 0.88;
      }
    } else if (this.currentAttack === 'FERAL_UPPERCUT_SLAM') {
      // Twin-Claw Cross-Rend (parryable) -> Rearing Overhead Double-Fist Earth Slam (unparryable crimson shockwave!)
      if (t < 0.44) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.26 && t < 0.52) this._showParryGlint((t - 0.26) / 0.26);
      if (t >= 0.46 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playSwing(true, p2);
      }
      if (t >= 0.46 && t <= 0.68) {
        trail = true;
        this.pos.addScaledVector(fwd, 7.2 * dt);
        if (t >= 0.49 && !this.swingFlags.h1) {
          const hitR = this._tryBladeSegmentHit(player, { radius: 1.25, damage: p2 ? 190 : 155, staminaDrain: 30, parryable: true, knockback: 1.4 }, callbacks, dt);
          const hitL = !hitR && this._tryBladeSegmentHit(player, { useDagger: true, radius: 1.25, damage: p2 ? 190 : 155, staminaDrain: 30, parryable: true, knockback: 1.4 }, callbacks, dt);
          if (hitR || hitL) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t > 0.70 && t < 1.10) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8.5);
        if (t >= 0.78) this._showParryGlint((t - 0.78) / 0.32, true);
      }
      if (t >= 1.12 && !this.swingFlags.slam) {
        this.swingFlags.slam = true;
        this.sound.playGroundSlam(true);
        const imp = this.pos.clone().addScaledVector(fwd, 1.6 * (this.rigScale / this.baseRigScale));
        imp.y = 0.1;
        this.vfx.spawnRing(imp, { color: 0xff1e38, startScale: 0.6, endScale: 6.2, life: 0.48 });
        this.vfx.spawnBurst(imp.clone().add(new THREE.Vector3(0, 0.35, 0)), { count: 34, color: 0xff3b52, speed: 9.5, life: 0.52, size: 1.15 });
        callbacks.onCameraShake(0.58);
        if (Math.hypot(player.pos.x - imp.x, player.pos.z - imp.z) <= 4.1 + this.meleeHitRadiusBonus) {
          player.receiveBossAttack({ damage: p2 ? 285 : 235, staminaDrain: 48, parryable: false, knockback: 4.2 }, this, callbacks);
        }
      }
      if (t >= 1.94) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.60 : 0.85;
      }
    } else if (this.currentAttack === 'BLOOD_RUSH_BITE') {
      // Twin predatory lunging beast jaw-bites + claw slashes!
      const snaps = [
        { s: 0.46, e: 0.68, key: '1', dmg: p2 ? 195 : 160, kb: 1.5 },
        { s: 0.94, e: 1.18, key: '2', dmg: p2 ? 225 : 185, kb: 3.4 },
      ];
      for (const sn of snaps) {
        if (t > sn.s - 0.26 && t < sn.s - 0.02) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
        if (t >= sn.s - 0.18 && t < sn.s + 0.06) this._showParryGlint((t - (sn.s - 0.18)) / 0.24);
        if (t >= sn.s && !this.swingFlags['s' + sn.key]) {
          this.swingFlags['s' + sn.key] = true;
          this.sound.playBossSwing(sn.key === '2', p2);
        }
        if (t >= sn.s && t <= sn.e) {
          trail = true;
          this.pos.addScaledVector(fwd, 12.0 * dt);
          if (t >= sn.s + 0.03 && !this.swingFlags['h' + sn.key]) {
            const hitR = this._tryBladeSegmentHit(player, { radius: 1.28, damage: sn.dmg, staminaDrain: 32, parryable: true, knockback: sn.kb }, callbacks, dt);
            const hitL = !hitR && this._tryBladeSegmentHit(player, { useDagger: true, radius: 1.28, damage: sn.dmg, staminaDrain: 32, parryable: true, knockback: sn.kb }, callbacks, dt);
            if (hitR || hitL) {
              this.swingFlags['h' + sn.key] = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
      }
      if (t >= 1.84) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.56 : 0.80;
      }
    }
    return trail;
  }

  _animateAttackPose(pose) {
    const t = this.attackTimer;
    if (this.currentAttack === 'CLAW_FRENZY') {
      pose.torsoX = 0.42;
      pose.jawX = 0.35;
      if (t < 0.68) {
        this._poseSlash1(pose, t, 0.42, 0.60, 0.42, 0.08);
        pose.torsoX = 0.42;
      } else if (t < 1.06) {
        if (t < 0.78) {
          const e = smoothstep((t - 0.68) / 0.10);
          pose.torsoY = 0.56 * e;
          pose.lShX = lerp(-0.82, -1.55, e);
          pose.lShZ = lerp(0.32, 0.72, e);
        } else if (t <= 0.96) {
          const e = smoothstep((t - 0.78) / 0.18);
          pose.torsoY = lerp(0.56, -0.68, e);
          pose.lShX = lerp(-1.55, -0.58, e);
          pose.lShZ = lerp(0.72, -0.42, e);
        } else {
          const e = smoothstep((t - 0.96) / 0.10);
          pose.torsoY = -0.68 * (1 - e);
          pose.lShX = lerp(-0.58, -0.82, e);
          pose.lShZ = lerp(-0.42, 0.32, e);
        }
      } else if (t < 1.44) {
        this._poseSlash1(pose, t - 1.06, 0.10, 0.28, 0.10, 0.10);
        pose.torsoX = 0.42;
      } else {
        if (t < 1.62) {
          const e = smoothstep((t - 1.44) / 0.18);
          pose.torsoY = 0.62 * e;
          pose.lShX = lerp(-0.82, -1.58, e);
          pose.lShZ = lerp(0.32, 0.76, e);
        } else if (t <= 1.84) {
          const e = smoothstep((t - 1.62) / 0.22);
          pose.torsoY = lerp(0.62, -0.76, e);
          pose.lShX = lerp(-1.58, -0.65, e);
          pose.lShZ = lerp(0.76, -0.45, e);
        } else {
          const e = smoothstep((t - 1.84) / 0.58);
          pose.torsoY = -0.76 * (1 - e);
          pose.lShX = lerp(-0.65, -0.82, e);
          pose.lShZ = lerp(-0.45, 0.32, e);
        }
      }
    } else if (this.currentAttack === 'BEAST_POUNCE') {
      // Quadruped crouch coil -> airborne twin-claw pounce!
      if (t < 0.52) {
        const e = smoothstep(t / 0.52);
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY - 0.38, e);
        pose.torsoX = lerp(0.40, 0.72, e);
        pose.headX = -0.38 * e;
        pose.jawX = 0.48 * e;
        pose.rShX = lerp(-0.82, -1.35, e);
        pose.lShX = lerp(-0.82, -1.35, e);
      } else if (t <= 0.88) {
        const e = smoothstep((t - 0.52) / 0.36);
        pose.torsoX = lerp(0.72, 0.48, e);
        pose.jawX = 0.58;
        // Rake twin claws INWARD across centerline x=0 so they never bracket past a player in front!
        pose.rShX = lerp(-1.35, -0.72, e);
        pose.rShY = 0.35 * e;
        pose.rShZ = lerp(-0.32, 0.42, e);
        pose.lShX = lerp(-1.35, -0.72, e);
        pose.lShY = -0.35 * e;
        pose.lShZ = lerp(0.32, -0.42, e);
        pose.swX = 0.48;
        pose.dgX = 0.48;
        pose.leftLegX = 0.52;
        pose.rightLegX = 0.52;
      } else {
        const e = smoothstep((t - 0.88) / 0.70);
        pose.torsoX = lerp(0.48, 0.40, e);
        pose.jawX = 0.58 * (1 - e);
        pose.rShX = lerp(-0.72, -0.82, e);
        pose.rShY = 0.35 * (1 - e);
        pose.rShZ = lerp(0.42, -0.32, e);
        pose.lShX = lerp(-0.72, -0.82, e);
        pose.lShY = -0.35 * (1 - e);
        pose.lShZ = lerp(-0.42, 0.32, e);
        pose.swX = lerp(0.48, 0.30, e);
        pose.dgX = lerp(0.48, 0.35, e);
      }
    } else if (this.currentAttack === 'BEAST_GRAB') {
      // Low jaw-snapping predatory bite-grab lunge!
      if (t < 0.92) {
        const e = smoothstep(t / 0.92);
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY - 0.32, e);
        pose.torsoX = lerp(0.40, 0.62, e);
        pose.headX = -0.25;
        pose.jawX = 0.62 * e;
        pose.lShX = lerp(-0.82, -1.42, e);
        pose.lShZ = lerp(0.32, 0.78, e);
        pose.rShX = lerp(-0.82, -1.42, e);
        pose.rShZ = lerp(-0.32, -0.78, e);
      } else if (t <= 1.30) {
        const e = smoothstep((t - 0.92) / 0.38);
        pose.torsoX = lerp(0.62, 0.52, e);
        pose.jawX = 0.68;
        pose.lShX = lerp(-1.42, -1.68, e);
        pose.lShZ = lerp(0.78, 0.12, e);
        pose.rShX = lerp(-1.42, -1.68, e);
        pose.rShZ = lerp(-0.78, -0.12, e);
      } else {
        const e = smoothstep((t - 1.30) / 0.68);
        pose.torsoX = lerp(0.52, 0.40, e);
        pose.jawX = 0.68 * (1 - e);
        pose.lShX = lerp(-1.68, -0.82, e);
        pose.lShZ = lerp(0.12, 0.32, e);
        pose.rShX = lerp(-1.68, -0.82, e);
        pose.rShZ = lerp(-0.12, -0.32, e);
      }
    } else if (this.currentAttack === 'BLOOD_HOWL') {
      const p = t < 0.72 ? smoothstep(t / 0.72) : 1 - smoothstep((t - 0.72) / 1.0);
      pose.torsoX = lerp(0.40, -0.42, p);
      pose.headX = -0.62 * p;
      pose.jawX = 0.68 * p;
      pose.rShX = lerp(-0.82, -1.75, p);
      pose.rShZ = lerp(-0.32, -0.95, p);
      pose.lShX = lerp(-0.82, -1.75, p);
      pose.lShZ = lerp(0.32, 0.95, p);
    } else if (this.currentAttack === 'FERAL_UPPERCUT_SLAM') {
      if (t < 0.46) {
        const e = smoothstep(t / 0.46);
        pose.bodyY = this.baseBodyY - 0.14;
        pose.torsoX = lerp(0.40, 0.52, e);
        pose.jawX = 0.45 * e;
        pose.rShX = lerp(-0.82, -0.62, e);
        pose.rShZ = lerp(-0.32, -0.62, e);
        pose.lShX = lerp(-0.82, -0.62, e);
        pose.lShZ = lerp(0.32, 0.62, e);
        pose.swX = lerp(0.30, 0.52, e);
        pose.dgX = lerp(0.35, 0.52, e);
      } else if (t < 0.70) {
        const e = smoothstep((t - 0.46) / 0.24);
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY, e);
        pose.torsoX = lerp(0.52, 0.12, e);
        pose.jawX = lerp(0.45, 0.55, e);
        pose.rShX = lerp(-0.62, -1.55, e);
        pose.rShZ = lerp(-0.62, 0.38, e);
        pose.lShX = lerp(-0.62, -1.55, e);
        pose.lShZ = lerp(0.62, -0.38, e);
        pose.swX = 0.52;
        pose.dgX = 0.52;
      } else if (t < 1.12) {
        const e = smoothstep((t - 0.70) / 0.42);
        pose.bodyY = this.baseBodyY;
        pose.torsoX = lerp(0.12, -0.35, e);
        pose.jawX = lerp(0.55, 0.70, e);
        pose.rShX = lerp(-1.55, -2.35, e);
        pose.rShZ = lerp(0.38, -0.28, e);
        pose.lShX = lerp(-1.55, -2.35, e);
        pose.lShZ = lerp(-0.38, 0.28, e);
        pose.swX = lerp(0.52, 0.18, e);
        pose.dgX = lerp(0.52, 0.18, e);
      } else if (t < 1.42) {
        const e = smoothstep((t - 1.12) / 0.26);
        pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.16, e);
        pose.torsoX = lerp(-0.35, 0.34, e);
        pose.jawX = lerp(0.70, 0.35, e);
        pose.rShX = lerp(-2.35, -0.96, e);
        pose.rShZ = -0.28;
        pose.lShX = lerp(-2.35, -0.96, e);
        pose.lShZ = 0.28;
        pose.swX = lerp(0.18, 0.38, e);
        pose.dgX = lerp(0.18, 0.38, e);
      } else {
        const e = smoothstep((t - 1.42) / 0.52);
        pose.bodyY = lerp(this.baseBodyY - 0.16, this.baseBodyY - 0.14, e);
        pose.torsoX = lerp(0.34, 0.40, e);
        pose.jawX = 0.35 * (1 - e);
        pose.rShX = lerp(-0.96, -0.82, e);
        pose.rShZ = lerp(-0.28, -0.32, e);
        pose.lShX = lerp(-0.96, -0.82, e);
        pose.lShZ = lerp(0.28, 0.32, e);
        pose.swX = lerp(0.38, 0.30, e);
        pose.dgX = lerp(0.38, 0.35, e);
      }
    } else if (this.currentAttack === 'BLOOD_RUSH_BITE') {
      const cycle = t < 0.80 ? Math.max(0, (t - 0.42) / 0.34) : Math.max(0, (t - 0.90) / 0.34);
      const snap = Math.sin(Math.min(1, cycle) * Math.PI);
      pose.bodyY = this.baseBodyY - 0.24;
      pose.torsoX = 0.56 + 0.16 * snap;
      pose.headX = -0.15 + 0.32 * snap;
      pose.jawX = 0.72 * snap;
      pose.rShX = lerp(-0.82, -1.35, snap);
      pose.rShZ = lerp(-0.42, 0.38, snap);
      pose.lShX = lerp(-0.82, -1.35, snap);
      pose.lShZ = lerp(0.42, -0.38, snap);
      pose.swX = 0.58;
      pose.dgX = 0.58;
    }
  }
}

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
              { radius: 1.15, damage: p2 ? 275 : 235, staminaDrain: 55, parryable: false, fire: false, knockback: 4.6 },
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
              { damage: p2 ? 250 : 210, staminaDrain: 46, parryable: false, knockback: 2.2 },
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
              { radius: 1.05, damage: p2 ? 235 : 195, staminaDrain: 40, parryable: true, knockback: 3.6 },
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
          if (this._tryBladeSegmentHit(player, { radius: 0.98, damage: p2 ? 225 : 190, staminaDrain: 38, parryable: true }, callbacks, dt)) {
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
          if (this._tryBladeSegmentHit(player, { radius: 1.02, damage: p2 ? 250 : 215, staminaDrain: 42, parryable: true, knockback: 3.4 }, callbacks, dt)) {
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
              { damage: p2 ? 215 : 180, staminaDrain: 48, parryable: true, knockback: 4.0 },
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
          if (this._tryBladeSegmentHit(player, { radius: 0.96, damage: 210, staminaDrain: 36, parryable: true }, callbacks, dt)) {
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

// ============================================================================
// #8 聖光審判官・奧蕾莉亞 (Aurelia, Dawn Inquisitor) — WINGED SERAPH + HEAVY FLINCH!
// True Holy Levitation Flight (`SERAPH_ASCENSION`: rises 4.4m on radiant seraph wings,
// casts Judgment Pillar Ring + Holy Wave from heaven -> graceful swoop descent!),
// plus `flinchMode: 'heavy'` (Heavy/Charged Heavy flinches her outside signature Hyper-Armor moves!).
// ============================================================================
export class AureliaController extends BaseBossController {
  constructor(rig, vfx, sound, trail) {
    super(rig, vfx, sound, trail, {
      phases: [
        { maxHp: 1450, trigger: 'threshold', threshold: 0.50 },
        { maxHp: 1450, trigger: 'revive' },
        { maxHp: 1200 },
      ],
      maxPoise: 100,
      moveSpeedP1: 4.1,
      moveSpeedP2: 4.9,
      moveSpeedP3: 5.5,
      strafeSpeed: 2.9,
      kneelBodyY: 1.05,
      p1TrailColor: 0xffe999,
      p2TrailColor: 0xffc845,
      p3TrailColor: 0xfff8cc,
      p2BurstColor: 0xffd25a,
      p3BurstColor: 0xffe888,
      deathColor: 0xfff0b8,
      flinchMode: 'heavy',
      maxConsecutiveFlinches: 2,
      phaseScales: [1.0, 1.10, 1.26],
      levitateOnRevive: true,
    });
  }

  _isAirborne() {
    if (super._isAirborne()) return true;
    return this.state === 'ATTACK' && (this.currentAttack === 'SERAPH_ASCENSION' || this.currentAttack === 'SERAPH_SWOOP_CLEAVE');
  }

  _hasCurrentHyperArmor() {
    return (
      this.currentAttack === 'SERAPH_ASCENSION' ||
      this.currentAttack === 'DAWN_WRATH' ||
      this.currentAttack === 'RADIANT_THRUST' ||
      this.currentAttack === 'HOLY_WAVE' ||
      this.currentAttack === 'JUDGMENT_SPEAR_RAIN'
    );
  }

  _animateNeutralPose(pose) {
    // Graceful seraph paladin hover-stride with upright ceremonial halberd & glowing wings!
    pose.bodyY = this.baseBodyY + Math.sin(this.elapsedAnim * 3.0) * 0.06;
    pose.rShX = -0.62;
    pose.rShZ = -0.32;
    pose.swX = -0.45;
    pose.lShX = -0.22;
    pose.lShZ = 0.42;
    pose.wingFlap = Math.sin(this.elapsedAnim * 2.8) * 0.18;
    pose.wingSpread = 0.35;
  }

  _pickAttack(dist) {
    this.state = 'ATTACK';
    this.attackTimer = 0;
    this.swingFlags = {};
    const roll = Math.random();
    if (dist > 6.2) {
      if (roll < 0.30) this.currentAttack = 'SERAPH_ASCENSION';
      else if (roll < 0.54) this.currentAttack = 'SERAPH_SWOOP_CLEAVE';
      else if (roll < 0.78) this.currentAttack = 'JUDGMENT_SPEAR_RAIN';
      else if (roll < 0.90) this.currentAttack = 'HOLY_WAVE';
      else this.currentAttack = 'RADIANT_THRUST';
    } else if (roll < 0.24) {
      this.currentAttack = 'HALBERD_JUDGMENT';
    } else if (roll < 0.44) {
      this.currentAttack = 'SERAPH_SWOOP_CLEAVE';
    } else if (roll < 0.60) {
      this.currentAttack = 'JUDGMENT_SPEAR_RAIN';
    } else if (roll < 0.74) {
      this.currentAttack = 'SERAPH_ASCENSION';
    } else if (roll < 0.85) {
      this.currentAttack = 'RADIANT_THRUST';
    } else if (roll < 0.93) {
      this.currentAttack = 'DAWN_WRATH';
    } else {
      this.currentAttack = 'HOLY_WAVE';
    }
  }

  _updateAttack(dt, player, dist, targetYaw, callbacks) {
    this.attackTimer += dt;
    const t = this.attackTimer;
    const p2 = this.phase >= 2;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let trail = false;

    if (this.currentAttack === 'SERAPH_ASCENSION') {
      // TRUE ANGELIC FLIGHT ATTACK!
      // 0->0.68s: Spreads ivory seraph wings & ascends to y=4.4m while drifting gracefully backward
      // 0.68->1.85s: Hovers radiantly above sanctum, summoning Judgment Pillars under player + firing Sky Holy Lance -> Wave
      // 1.85->2.35s: Swoops smoothly down into a radiant landing!
      const p3 = this.phase >= 3;
      this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
      if (t < 0.68) {
        const e = smoothstep(t / 0.68);
        this.pos.y = 4.4 * e;
        if (dist < 6.5) this.pos.addScaledVector(fwd, -3.5 * dt);
        if (!this.swingFlags.ascend) {
          this.swingFlags.ascend = true;
          this.sound.playPhaseTransition();
          this.vfx.spawnRing(new THREE.Vector3(this.pos.x, 0.1, this.pos.z), { color: 0xffdc66, startScale: 0.5, endScale: 4.8, life: 0.48 });
        }
        if (t >= 0.25) this._showParryGlint((t - 0.25) / 0.43, true);
      } else if (t < 1.85) {
        this.pos.y = 4.4 + Math.sin((t - 0.68) * 5.0) * 0.25;
        if (Math.random() < 0.5) {
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), { count: 1, color: 0xffe999, speed: 1.8, life: 0.35, gravity: 1.5, size: 0.75 });
        }
        if (!this.swingFlags.pillars && t >= 0.95) {
          this.swingFlags.pillars = true;
          this.sound.playBossSwing(true, true);
          this.vfx.spawnFlameWall(player.pos.clone(), fwd, {
            phase2: p2,
            damage: p2 ? 225 : 190,
            arenaRadius: ARENA_RADIUS - 0.9,
            ringMode: true,
            arcRadius: 2.45,
            fissureColor: 0xffd24a,
            outerColor: 0xffc83b,
            innerColor: 0xfffce8,
            lightColor: 0xffdc66,
          });
          callbacks.onCameraShake(0.28);
        }
        if (!this.swingFlags.skyWave && t >= 1.48) {
          this.swingFlags.skyWave = true;
          this.sound.playSwing(true, true);
          this.rig.root.rotation.y = this.yaw;
          this._animatePose(0);
          this.rig.root.updateMatrixWorld(true);
          const halberdTip = new THREE.Vector3();
          this.rig.swordTip.getWorldPosition(halberdTip);

          const aim = new THREE.Vector3().subVectors(player.pos, this.pos);
          aim.y = 0;
          if (aim.lengthSq() > 0.01) aim.normalize();
          else aim.copy(fwd);
          const origin = new THREE.Vector3(this.pos.x, 0.12, this.pos.z).addScaledVector(aim, 2.4);

          // Radiant Golden Light Lance fires directly from Aurelia's hovering halberd down to the sanctum floor!
          this.vfx.spawnSkyBolt(halberdTip, origin, {
            outerColor: 0xffd54a,
            innerColor: 0xffffff,
            sparkColor: 0xffe999,
            life: 0.36,
          });
          if (p3) {
            const skyVolley = { hit: false };
            const baseAng = Math.atan2(aim.x, aim.z);
            for (const off of [-0.20, 0.20]) {
              const d = new THREE.Vector3(Math.sin(baseAng + off), 0, Math.cos(baseAng + off));
              this.vfx.spawnFireWave(origin, d, 210, {
                outerColor: 0xffe066,
                innerColor: 0xffffff,
                sparkColor: 0xfff0a0,
                speed: 17.4,
                volley: skyVolley,
              });
            }
          } else {
            this.vfx.spawnFireWave(origin, aim, p2 ? 195 : 165, {
              outerColor: 0xffc83b,
              innerColor: 0xfffce8,
              sparkColor: 0xffe488,
              speed: 16.2,
            });
          }
        }
      } else if (t <= 2.35) {
        const e = smoothstep((t - 1.85) / 0.50);
        this.pos.y = lerp(4.4, 0, e);
        this.pos.addScaledVector(fwd, 5.5 * dt);
      } else {
        this.pos.y = 0;
        if (!this.swingFlags.land) {
          this.swingFlags.land = true;
          this.sound.playGroundSlam(false);
          this.vfx.spawnRing(this.pos, { color: 0xffdc66, startScale: 0.4, endScale: 4.2, life: 0.4 });
        }
      }
      if (t >= 2.75) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.68 : 0.92;
      }
    } else if (this.currentAttack === 'HALBERD_JUDGMENT') {
      const hits = [
        { s: 0.50, e: 0.74, key: '1', dmg: p2 ? 190 : 160, spd: 5.0 },
        { s: 1.08, e: 1.32, key: '2', dmg: p2 ? 205 : 175, spd: 5.5 },
        { s: 1.72, e: 1.98, key: '3', dmg: p2 ? 255 : 215, spd: 6.5 },
      ];
      for (const h of hits) {
        if (t > h.s - 0.32 && t < h.s - 0.04) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
        if (t >= h.s - 0.22 && t < h.s + 0.06) this._showParryGlint((t - (h.s - 0.22)) / 0.28);
        if (t >= h.s && !this.swingFlags['s' + h.key]) {
          this.swingFlags['s' + h.key] = true;
          this.sound.playBossSwing(h.key === '3', p2);
        }
        if (t >= h.s && t <= h.e) {
          trail = true;
          this.pos.addScaledVector(fwd, h.spd * dt);
          if (t >= h.s + 0.04 && !this.swingFlags['h' + h.key]) {
            if (this._tryBladeSegmentHit(player, { radius: 0.95, damage: h.dmg, staminaDrain: 34, parryable: true }, callbacks, dt)) {
              this.swingFlags['h' + h.key] = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
      }
      if (t >= 2.62) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.58 : 0.82;
      }
    } else if (this.currentAttack === 'RADIANT_THRUST') {
      if (t < 0.52) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.34 && t < 0.62) this._showParryGlint((t - 0.34) / 0.28);
      if (t >= 0.56 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playSwing(true, true);
      }
      if (t >= 0.56 && t <= 0.86) {
        trail = true;
        this.pos.addScaledVector(fwd, (dist < 2.2 ? 9.5 : 19.5) * dt);
        if (t >= 0.58 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.78, damage: p2 ? 235 : 200, staminaDrain: 36, parryable: true, knockback: 3.2 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.56) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.6 : 0.85;
      }
    } else if (this.currentAttack === 'DAWN_WRATH') {
      if (t < 0.58) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
        if (dist < 2.9) this.pos.addScaledVector(fwd, -2.6 * dt);
        if (t >= 0.20) this._showParryGlint((t - 0.20) / 0.38, true);
      } else if (t <= 0.88) {
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, true);
        }
        if (!this.swingFlags.wall && t >= 0.68) {
          this.swingFlags.wall = true;
          this.vfx.spawnFlameWall(this.pos, fwd, {
            phase2: p2,
            damage: p2 ? 260 : 220,
            arenaRadius: ARENA_RADIUS - 0.9,
            ringMode: true,
            arcRadius: 3.1,
            fissureColor: 0xffd24a,
            outerColor: 0xffc83b,
            innerColor: 0xfffce8,
            lightColor: 0xffdc66,
          });
          callbacks.onCameraShake(0.35);
        }
      }
      if (t >= 1.70) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.68 : 0.92;
      }
    } else if (this.currentAttack === 'HOLY_WAVE') {
      if (t < 0.52) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.34 && t < 0.60) this._showParryGlint((t - 0.34) / 0.26);
      if (t >= 0.56 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 0.56 && t <= 0.82) {
        trail = true;
        const volley = (this.swingFlags.volley ??= { hit: false });
        if (t >= 0.59 && !volley.hit) {
          if (this._tryBladeSegmentHit(player, { radius: 0.94, damage: p2 ? 205 : 195, staminaDrain: 34, parryable: true }, callbacks, dt)) {
            volley.hit = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
        if (!this.swingFlags.wave && t >= 0.74) {
          this.swingFlags.wave = true;
          const p3 = this.phase >= 3;
          const spawnPos = this.pos.clone().addScaledVector(fwd, 2.0);
          if (p3) {
            // Phase 3 Ascended Seraph: 3-Way Radiant Fan Holy Waves (single-hit via shared volley!)
            for (const ang of [-0.28, 0, 0.28]) {
              const d = new THREE.Vector3(Math.sin(this.yaw + ang), 0, Math.cos(this.yaw + ang));
              this.vfx.spawnFireWave(spawnPos, d, 210, {
                outerColor: 0xffe066,
                innerColor: 0xffffff,
                sparkColor: 0xfff2a8,
                speed: 17.5,
                volley,
              });
            }
          } else if (p2) {
            for (const ang of [-0.22, 0.22]) {
              const d = new THREE.Vector3(Math.sin(this.yaw + ang), 0, Math.cos(this.yaw + ang));
              this.vfx.spawnFireWave(spawnPos, d, 190, {
                outerColor: 0xffc83b,
                innerColor: 0xfffce8,
                sparkColor: 0xffe488,
                speed: 16.5,
                volley,
              });
            }
          } else {
            this.vfx.spawnFireWave(spawnPos, fwd, 195, {
              outerColor: 0xffc83b,
              innerColor: 0xfffce8,
              sparkColor: 0xffe488,
              speed: 15.5,
              volley,
            });
          }
        }
      }
      if (t >= 1.48) {
        this.state = 'NEUTRAL';
        this.attackCooldown = this.phase >= 3 ? 0.50 : p2 ? 0.65 : 0.85;
      }
    } else if (this.currentAttack === 'SERAPH_SWOOP_CLEAVE') {
      // Low winged seraph swoop charge -> rising golden halberd arc!
      if (t < 0.44) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.26 && t < 0.54) this._showParryGlint((t - 0.26) / 0.28);
      if (t >= 0.48 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 0.48 && t <= 0.84) {
        trail = true;
        this.pos.y = Math.sin(((t - 0.48) / 0.36) * Math.PI) * 1.15;
        this.pos.addScaledVector(fwd, 13.5 * dt);
        if (t >= 0.52 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 1.04, damage: p2 ? 225 : 185, staminaDrain: 36, parryable: true, knockback: 1.6 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      } else {
        this.pos.y = 0;
      }
      if (t > 0.84 && t < 1.10) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
      if (t >= 0.92 && t < 1.18) this._showParryGlint((t - 0.92) / 0.26);
      if (t >= 1.12 && !this.swingFlags.s2) {
        this.swingFlags.s2 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 1.12 && t <= 1.38) {
        trail = true;
        this.pos.addScaledVector(fwd, 7.2 * dt);
        if (t >= 1.16 && !this.swingFlags.h2) {
          if (this._tryBladeSegmentHit(player, { radius: 1.06, damage: p2 ? 245 : 205, staminaDrain: 40, parryable: true, knockback: 3.6 }, callbacks, dt)) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 2.02) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.58 : 0.82;
      }
    } else if (this.currentAttack === 'JUDGMENT_SPEAR_RAIN') {
      // Plants halberd upright and calls down 3 staggered descending Golden Sky Lances tracking the player!
      this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7);
      if (t < 0.54 && t >= 0.16) this._showParryGlint((t - 0.16) / 0.38, true);
      const strikes = [
        { warn: 0.42, hit: 0.78, key: '1' },
        { warn: 0.86, hit: 1.22, key: '2' },
        { warn: 1.30, hit: 1.66, key: '3' },
      ];
      for (const st of strikes) {
        if (!this.swingFlags['w' + st.key] && t >= st.warn) {
          this.swingFlags['w' + st.key] = true;
          const tgt = new THREE.Vector3(player.pos.x, 0.1, player.pos.z);
          this.swingFlags['pos' + st.key] = tgt;
          this.vfx.spawnRing(tgt, { color: 0xffe488, startScale: 2.8, endScale: 0.4, life: 0.38 });
        }
        if (!this.swingFlags['h' + st.key] && t >= st.hit) {
          this.swingFlags['h' + st.key] = true;
          const tgt = this.swingFlags['pos' + st.key] || new THREE.Vector3(player.pos.x, 0.1, player.pos.z);
          this.sound.playGroundSlam(st.key === '3');
          this.vfx.spawnSkyBolt(new THREE.Vector3(tgt.x, 14, tgt.z), tgt, {
            outerColor: 0xffd54a,
            innerColor: 0xffffff,
            sparkColor: 0xffe999,
            life: 0.36,
          });
          this.vfx.spawnRing(tgt, { color: 0xffdc66, startScale: 0.45, endScale: 4.2, life: 0.42 });
          callbacks.onCameraShake(0.32);
          if (Math.hypot(player.pos.x - tgt.x, player.pos.z - tgt.z) <= 2.65) {
            player.receiveBossAttack(
              { damage: this.phase >= 3 ? 215 : p2 ? 195 : 165, staminaDrain: 36, parryable: false, knockback: 2.2 },
              this,
              callbacks
            );
          }
        }
      }
      if (t >= 2.38) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.68 : 0.92;
      }
    }
    return trail;
  }

  _animateAttackPose(pose) {
    const t = this.attackTimer;
    if (this.currentAttack === 'SERAPH_ASCENSION') {
      // Majestic airborne seraph pose with wide beating wings & raised sacred halberd!
      pose.wingSpread = 1.05;
      pose.wingFlap = Math.sin(t * 11) * 0.58;
      if (t < 1.85) {
        pose.torsoX = -0.14;
        pose.rShX = -2.05;
        pose.rShZ = -0.45;
        pose.swX = -0.18;
        pose.lShX = -1.35;
        pose.lShZ = 0.78;
        pose.leftLegX = 0.22;
        pose.rightLegX = 0.34;
      } else {
        const e = smoothstep((t - 1.85) / 0.90);
        pose.torsoX = lerp(-0.14, 0, e);
        pose.rShX = lerp(-2.05, -0.62, e);
        pose.rShZ = lerp(-0.45, -0.32, e);
        pose.swX = lerp(-0.18, -0.45, e);
        pose.lShX = lerp(-1.35, -0.22, e);
        pose.lShZ = lerp(0.78, 0.42, e);
      }
    } else if (this.currentAttack === 'HALBERD_JUDGMENT') {
      if (t < 0.84) this._poseSlash1(pose, t, 0.50, 0.74, 0.50, 0.10);
      else if (t < 1.42) this._poseSlash1(pose, t - 0.84, 0.24, 0.48, 0.24, 0.10);
      else this._poseOverheadSlam(pose, t - 1.42, 0.30, 0.56, 0.64);
      pose.wingSpread = 0.65;
    } else if (this.currentAttack === 'RADIANT_THRUST') {
      this._poseThrustLunge(pose, t, 0.56, 0.86, 0.70);
      pose.wingSpread = 0.85;
      pose.wingFlap = -0.35;
    } else if (this.currentAttack === 'DAWN_WRATH') {
      this._posePlungeGround(pose, t, 0.58, 0.84, 0.86);
      pose.wingSpread = 0.95;
    } else if (this.currentAttack === 'HOLY_WAVE') {
      this._poseSlash1(pose, t, 0.56, 0.82, 0.56, 0.66);
      pose.wingSpread = 0.7;
    } else if (this.currentAttack === 'SERAPH_SWOOP_CLEAVE') {
      if (t < 0.84) {
        this._poseSlash1(pose, t, 0.48, 0.84, 0.48, 0.20);
      } else if (t < 1.12) {
        // Smooth coil from Hit 1 follow-through directly into Hit 2 rising golden cleave!
        const e = smoothstep((t - 0.84) / 0.28);
        pose.torsoY = lerp(0.82, -0.68, e);
        pose.torsoX = lerp(0.24, -0.04, e);
        pose.rShX = lerp(-0.68, -1.55, e);
        pose.rShZ = lerp(0.56, -0.76, e);
        pose.swX = lerp(0.92, 0.35, e);
        pose.swZ = lerp(-0.32, 0.24, e);
      } else if (t <= 1.38) {
        const e = smoothstep((t - 1.12) / 0.26);
        pose.torsoY = lerp(-0.68, 0.82, e);
        pose.torsoX = lerp(-0.04, 0.24, e);
        pose.rShX = lerp(-1.55, -0.68, e);
        pose.rShZ = lerp(-0.76, 0.56, e);
        pose.swX = lerp(0.35, 0.92, e);
        pose.swZ = lerp(0.24, -0.32, e);
      } else {
        const e = smoothstep((t - 1.38) / 0.64);
        pose.torsoY = 0.82 * (1 - e);
        pose.torsoX = 0.24 * (1 - e);
        pose.rShX = lerp(-0.68, -0.62, e);
        pose.rShZ = lerp(0.56, -0.32, e);
        pose.swX = lerp(0.92, -0.45, e);
        pose.swZ = -0.32 * (1 - e);
      }
      pose.wingSpread = 1.05;
      pose.wingFlap = Math.sin(t * 14) * 0.45;
    } else if (this.currentAttack === 'JUDGMENT_SPEAR_RAIN') {
      const e = t < 0.54 ? smoothstep(t / 0.54) : t > 1.80 ? 1 - smoothstep((t - 1.80) / 0.58) : 1;
      pose.torsoX = -0.14 * e;
      pose.rShX = lerp(-0.62, -1.85, e);
      pose.swX = lerp(-0.45, -0.12, e);
      pose.lShX = lerp(-0.22, -2.25, e);
      pose.lShZ = lerp(0.42, 0.55, e);
      pose.wingSpread = 0.35 + 0.75 * e;
      pose.wingFlap = Math.sin(t * 9) * 0.32 * e;
    }
  }
}

// ============================================================================
// #10 日蝕古王・索拉瑞斯 (Solaris, Lord of the Eclipse) — GRAND FINAL BOSS!
// Regal two-handed greatsword stance, sweeping rising uppercut -> spinning eclipse cleave
// -> sun-splitter overhead slam, Eclipse Grab-and-Hurl, 7-pillar Eclipse Flare, P2 Cataclysm!
// ============================================================================
export class SolarisController extends BaseBossController {
  constructor(rig, vfx, sound, trail) {
    super(rig, vfx, sound, trail, {
      // TRUE 3-BAR / 3-PHASE GRAND FINAL BOSS!
      phases: [
        { maxHp: 1250, trigger: 'revive' },
        { maxHp: 1250, trigger: 'revive' },
        { maxHp: 1200 },
      ],
      maxPoise: 120,
      moveSpeedP1: 4.0,
      moveSpeedP2: 4.9,
      moveSpeedP3: 5.5,
      strafeSpeed: 2.8,
      kneelBodyY: 1.07,
      p1TrailColor: 0xffbe5c,
      p2TrailColor: 0xff5a18,
      p3TrailColor: 0xffe07d,
      p2BurstColor: 0xff621a,
      p3BurstColor: 0xff3214,
      deathColor: 0xffc864,
      hasGrab: true,
      grabStyle: 'hurl',
      grabDmg1: 130,
      grabDmg2P1: 255,
      grabDmg2P2: 310,
      fireP2: true,
      phaseScales: [1.0, 1.14, 1.30],
    });
  }

  _isAirborne() {
    if (super._isAirborne()) return true;
    return this.state === 'ATTACK' && this.currentAttack === 'ECLIPSE_CATACLYSM';
  }

  _animateNeutralPose(pose) {
    // Regal Lord of Cinder stance: coiled greatsword raised diagonally across right shoulder!
    pose.torsoY = -0.24;
    pose.rShX = -1.22;
    pose.rShZ = -0.34;
    pose.swX = -0.18;
    pose.lShX = -0.58;
    pose.lShZ = 0.14;
  }

  _pickAttack(dist, player) {
    this.state = 'ATTACK';
    this.attackTimer = 0;
    this.swingFlags = {};
    const p2 = this.phase >= 2;
    const roll = Math.random();

    if (player.isBlocking && dist < 5.2 && this.grabCooldown <= 0 && roll < 0.58) {
      this.currentAttack = 'ECLIPSE_GRAB';
      this.grabCooldown = 7.5;
      return;
    }

    if (dist > 6.8) {
      if (roll < 0.36) this.currentAttack = 'CORONA_JUDGMENT';
      else this.currentAttack = p2 && roll < 0.72 ? 'ECLIPSE_CATACLYSM' : 'SOLAR_THRUST';
    } else if (roll < 0.22) {
      this.currentAttack = 'ECLIPSE_COMBO';
    } else if (roll < 0.40) {
      this.currentAttack = 'ECLIPSE_WHIRLWIND';
    } else if (roll < 0.56) {
      this.currentAttack = 'DELAYED_ECLIPSE_SLAM';
    } else if (roll < 0.70) {
      this.currentAttack = 'CORONA_JUDGMENT';
    } else if (roll < 0.80) {
      this.currentAttack = 'SOLAR_THRUST';
    } else if (this.grabCooldown <= 0 && roll < 0.89) {
      this.currentAttack = 'ECLIPSE_GRAB';
      this.grabCooldown = 7.5;
    } else if (p2 && roll < 0.95) {
      this.currentAttack = 'ECLIPSE_CATACLYSM';
    } else {
      this.currentAttack = 'ECLIPSE_FLARE';
    }
  }

  _updateAttack(dt, player, dist, targetYaw, callbacks) {
    this.attackTimer += dt;
    const t = this.attackTimer;
    const p2 = this.phase >= 2;
    const p3 = this.phase >= 3;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    let trail = false;

    if (this.currentAttack === 'ECLIPSE_COMBO') {
      const hits = [
        { s: 0.50, e: 0.74, key: '1', dmg: p3 ? 220 : p2 ? 205 : 175, spd: 5.5, kb: 1.5 },
        { s: 1.08, e: 1.32, key: '2', dmg: p3 ? 235 : p2 ? 220 : 190, spd: 6.2, kb: 1.5 },
        { s: 1.72, e: 1.98, key: '3', dmg: p3 ? 285 : p2 ? 270 : 230, spd: 9.2, kb: p3 ? 1.8 : 3.6 },
      ];
      if (p3) {
        // Phase 3 First Flame Finisher: Blazing 4th sweeping wave slash!
        hits.push({ s: 2.34, e: 2.60, key: '4', dmg: 260, spd: 8.4, kb: 3.8, wave: true });
      }
      for (const h of hits) {
        if (t > h.s - 0.30 && t < h.s - 0.04) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8.5);
        if (t >= h.s - 0.22 && t < h.s + 0.06) this._showParryGlint((t - (h.s - 0.22)) / 0.28);
        if (t >= h.s && !this.swingFlags['s' + h.key]) {
          this.swingFlags['s' + h.key] = true;
          this.sound.playBossSwing(h.key === '3' || h.key === '4', p2);
        }
        if (t >= h.s && t <= h.e) {
          trail = true;
          this.pos.addScaledVector(fwd, h.spd * dt);
          const volley = h.wave ? (this.swingFlags.volley ??= { hit: false }) : null;
          if (t >= h.s + 0.04 && !this.swingFlags['h' + h.key] && (!volley || !volley.hit)) {
            if (this._tryBladeSegmentHit(player, { radius: 0.98, damage: h.dmg, staminaDrain: 38, parryable: true, fire: p2, knockback: h.kb }, callbacks, dt)) {
              this.swingFlags['h' + h.key] = true;
              if (volley) volley.hit = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
          if (h.wave && !this.swingFlags.w4 && t >= h.s + 0.18) {
            this.swingFlags.w4 = true;
            this.vfx.spawnFireWave(this.pos.clone().addScaledVector(fwd, 2.0), fwd, 215, {
              outerColor: 0xff4210,
              innerColor: 0xfff0a0,
              sparkColor: 0xffaa38,
              speed: 17.0,
              volley,
            });
          }
        }
      }
      if (t >= (p3 ? 3.24 : 2.66)) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p3 ? 0.45 : p2 ? 0.55 : 0.80;
      }
    } else if (this.currentAttack === 'DELAYED_ECLIPSE_SLAM') {
      if (t < 0.90) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 6.5);
      if (t >= 0.76 && t < 1.04) this._showParryGlint((t - 0.76) / 0.28);
      if (t >= 0.96 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 0.96 && t <= 1.20) {
        trail = true;
        this.pos.addScaledVector(fwd, 5.6 * dt);
        if (t >= 1.00 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 1.04, damage: p2 ? 310 : 265, staminaDrain: 48, parryable: true, fire: true, knockback: 4.0 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.15 && !this.swingFlags.slam) {
        this.swingFlags.slam = true;
        const imp = this._getBladeTipGroundPos();
        this.sound.playGroundSlam(true);
        this.vfx.spawnRing(imp, { color: p3 ? 0xff4210 : 0xff7b22, startScale: 0.5, endScale: p3 ? 6.4 : 5.4, life: 0.48 });
        callbacks.onCameraShake(p3 ? 0.58 : 0.5);
        if (p3) {
          this.vfx.spawnFireWave(this.pos.clone().addScaledVector(fwd, 2.0), fwd, 215, {
            outerColor: 0xff4210,
            innerColor: 0xfff0a0,
            sparkColor: 0xff9238,
            speed: 16.5,
            alreadyHit: Boolean(this.swingFlags.h1),
          });
        }
      }
      if (t >= 2.08) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.6 : 0.84;
      }
    } else if (this.currentAttack === 'SOLAR_THRUST') {
      if (t < 0.50) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.34 && t < 0.62) this._showParryGlint((t - 0.34) / 0.28);
      if (t >= 0.54 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(false, true);
      }
      if (t >= 0.54 && t <= 0.84) {
        trail = true;
        this.pos.addScaledVector(fwd, 19.5 * dt);
        if (t >= 0.60 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.64, damage: p2 ? 250 : 210, staminaDrain: 38, parryable: true, fire: p2, knockback: 3.4 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.56) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.6 : 0.85;
      }
    } else if (this.currentAttack === 'ECLIPSE_GRAB') {
      this._runGrabLunge(dt, t, player, targetYaw, callbacks, fwd);
    } else if (this.currentAttack === 'ECLIPSE_FLARE') {
      if (t < 0.56) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7.5);
        if (dist < 2.9) this.pos.addScaledVector(fwd, -2.5 * dt);
        if (t >= 0.22) this._showParryGlint((t - 0.22) / 0.34, true);
      } else if (t <= 0.88) {
        trail = true;
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, true);
        }
        if (!this.swingFlags.wall && t >= 0.66) {
          this.swingFlags.wall = true;
          this.vfx.spawnFlameWall(this.pos, fwd, {
            phase2: p2,
            damage: p3 ? 290 : p2 ? 275 : 235,
            arenaRadius: ARENA_RADIUS - 0.9,
            ringMode: p3,
            arcRadius: p3 ? 3.4 : 3.2,
            fissureColor: p3 ? 0xff3b10 : 0xff6218,
            outerColor: p3 ? 0xff3810 : 0xff5a12,
            innerColor: 0xffe994,
            lightColor: 0xff7b22,
          });
          callbacks.onCameraShake(p3 ? 0.42 : 0.32);
        }
      }
      if (t >= 1.66) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.65 : 0.9;
      }
    } else if (this.currentAttack === 'ECLIPSE_CATACLYSM') {
      if (t < 0.44) {
        if (t >= 0.14) this._showParryGlint((t - 0.14) / 0.30, true);
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
        this.leapStart.copy(this.pos);
        this.leapTarget.copy(player.pos);
      } else if (t <= 1.06) {
        trail = true;
        const p = Math.min(1, (t - 0.44) / 0.62);
        this.pos.lerpVectors(this.leapStart, this.leapTarget, p);
        this.pos.y = Math.sin(p * Math.PI) * 5.8;
        if (!this.swingFlags.s1 && p > 0.55) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, true);
        }
      } else {
        this.pos.y = 0;
        if (!this.swingFlags.slam) {
          this.swingFlags.slam = true;
          this.sound.playGroundSlam(true);
          this.vfx.spawnRing(this.pos, { color: 0xff6218, startScale: 0.6, endScale: 7.8, life: 0.5 });
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), { count: 42, color: 0xff8528, speed: 11, life: 0.6, size: 1.25 });
          callbacks.onCameraShake(0.68);
          const slamHit = dist < 5.4;
          if (slamHit) {
            player.receiveBossAttack({ damage: 305, staminaDrain: 52, parryable: false, fire: true, knockback: 4.5 }, this, callbacks);
          }
          const aim = new THREE.Vector3().subVectors(player.pos, this.pos);
          aim.y = 0;
          if (aim.lengthSq() > 0.01) aim.normalize();
          else aim.copy(fwd);
          if (p3) {
            const catVolley = { hit: slamHit };
            const baseAng = Math.atan2(aim.x, aim.z);
            for (const off of [-0.28, 0, 0.28]) {
              const d = new THREE.Vector3(Math.sin(baseAng + off), 0, Math.cos(baseAng + off));
              this.vfx.spawnFireWave(this.pos.clone().addScaledVector(d, 2.0), d, 225, {
                outerColor: 0xff3b10,
                innerColor: 0xfff5b8,
                sparkColor: 0xffa838,
                speed: 16.8,
                volley: catVolley,
              });
            }
          } else {
            this.vfx.spawnFireWave(this.pos.clone().addScaledVector(aim, 2.0), aim, 215, {
              outerColor: 0xff5a12,
              innerColor: 0xffe994,
              sparkColor: 0xff9238,
              speed: 15.5,
              alreadyHit: slamHit,
            });
          }
        }
      }
      if (t >= 2.02) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.72;
      }
    } else if (this.currentAttack === 'ECLIPSE_WHIRLWIND') {
      // Soul-of-Cinder Twin 360° Flame Greatsword Cyclone (plus P3 Solar Burst finisher!)
      const spins = [
        { s: 0.56, e: 0.84, key: '1', dmg: p3 ? 230 : p2 ? 210 : 180, kb: 1.5 },
        { s: 0.98, e: 1.26, key: '2', dmg: p3 ? 255 : p2 ? 235 : 205, kb: p3 ? 1.8 : 3.6 },
      ];
      for (const sp of spins) {
        if (t > sp.s - 0.28 && t < sp.s - 0.02) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
        if (t >= sp.s - 0.20 && t < sp.s + 0.06) this._showParryGlint((t - (sp.s - 0.20)) / 0.26);
        if (t >= sp.s && !this.swingFlags['s' + sp.key]) {
          this.swingFlags['s' + sp.key] = true;
          this.sound.playBossSwing(true, true);
        }
        if (t >= sp.s && t <= sp.e) {
          trail = true;
          this.pos.addScaledVector(fwd, 7.6 * dt);
          if (Math.random() < 0.65) {
            this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), { count: 2, color: 0xff6a1a, speed: 5.5, life: 0.30, size: 0.95 });
          }
          if (t >= sp.s + 0.04 && !this.swingFlags['h' + sp.key]) {
            if (this._tryBladeSegmentHit(player, { radius: 1.08, damage: sp.dmg, staminaDrain: 38, parryable: true, fire: true, knockback: sp.kb }, callbacks, dt)) {
              this.swingFlags['h' + sp.key] = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
      }
      if (p3 && t >= 1.26 && t < 1.50) this._showParryGlint((t - 1.26) / 0.24, true);
      if (p3 && !this.swingFlags.nova && t >= 1.50) {
        this.swingFlags.nova = true;
        this.sound.playGroundSlam(true);
        this.vfx.spawnRing(this.pos, { color: 0xff3b10, startScale: 0.6, endScale: 6.8, life: 0.46 });
        callbacks.onCameraShake(0.55);
        if (dist < 4.5 + this.meleeHitRadiusBonus) {
          player.receiveBossAttack({ damage: 245, staminaDrain: 46, parryable: false, fire: true, knockback: 4.0 }, this, callbacks);
        }
      }
      if (t >= (p3 ? 2.18 : 1.92)) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p3 ? 0.52 : p2 ? 0.62 : 0.85;
      }
    } else if (this.currentAttack === 'CORONA_JUDGMENT') {
      // Calls down 2 blazing Black-Sun Sky Bolts -> charges out of the flames into a parryable execution cleave!
      if (t < 1.25) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
      if (t < 0.58 && t >= 0.20) this._showParryGlint((t - 0.20) / 0.38, true);
      const bolts = [
        { warn: 0.46, hit: 0.82, key: '1' },
        { warn: 0.86, hit: 1.22, key: '2' },
      ];
      for (const b of bolts) {
        if (!this.swingFlags['w' + b.key] && t >= b.warn) {
          this.swingFlags['w' + b.key] = true;
          const tgt = new THREE.Vector3(player.pos.x, 0.1, player.pos.z);
          this.swingFlags['pos' + b.key] = tgt;
          this.vfx.spawnRing(tgt, { color: 0xff6218, startScale: 3.0, endScale: 0.4, life: 0.38 });
        }
        if (!this.swingFlags['b' + b.key] && t >= b.hit) {
          this.swingFlags['b' + b.key] = true;
          const tgt = this.swingFlags['pos' + b.key] || new THREE.Vector3(player.pos.x, 0.1, player.pos.z);
          this.sound.playGroundSlam(true);
          this.vfx.spawnSkyBolt(new THREE.Vector3(tgt.x, 14, tgt.z), tgt, {
            outerColor: p3 ? 0xff3b10 : 0xff7b22,
            innerColor: 0xfff5c0,
            sparkColor: 0xffaa38,
            life: 0.38,
          });
          this.vfx.spawnRing(tgt, { color: 0xff5a18, startScale: 0.5, endScale: 4.5, life: 0.44 });
          callbacks.onCameraShake(0.42);
          if (Math.hypot(player.pos.x - tgt.x, player.pos.z - tgt.z) <= 2.75) {
            player.receiveBossAttack(
              { damage: p3 ? 235 : p2 ? 215 : 185, staminaDrain: 38, parryable: false, fire: true, knockback: 1.8 },
              this,
              callbacks
            );
          }
        }
      }
      // Follow-up parryable lunging greatsword execution slash (1.26->1.56 dash close, 1.56->1.84 cleave)
      if (t >= 1.26 && t < 1.56) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
        if (dist > 2.2) {
          this.pos.addScaledVector(fwd, 12.5 * dt);
          this.walkCycle += dt * 11;
        }
      }
      if (t >= 1.34 && t < 1.62) this._showParryGlint((t - 1.34) / 0.28);
      if (t >= 1.56 && !this.swingFlags.s3) {
        this.swingFlags.s3 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 1.56 && t <= 1.84) {
        trail = true;
        this.pos.addScaledVector(fwd, (dist > 2.0 ? 16.5 : 6.0) * dt);
        if (t >= 1.60 && !this.swingFlags.h3) {
          if (
            this._tryBladeSegmentHit(
              player,
              { radius: 1.06, damage: p3 ? 295 : p2 ? 270 : 235, staminaDrain: 44, parryable: true, fire: true, knockback: 3.8 },
              callbacks,
              dt
            )
          ) {
            this.swingFlags.h3 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 2.52) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p3 ? 0.52 : p2 ? 0.65 : 0.88;
      }
    }
    return trail;
  }

  _animateAttackPose(pose) {
    const t = this.attackTimer;
    if (this.currentAttack === 'ECLIPSE_COMBO') {
      // Distinct Gwyn / Soul of Cinder rising diagonal uppercut -> reverse spinning chest cleave -> overhead sun-splitter!
      if (t < 0.84) {
        if (t < 0.50) {
          const e = smoothstep(t / 0.50);
          pose.torsoY = lerp(-0.24, -0.92, e);
          pose.torsoX = 0.28 * e;
          pose.rShX = lerp(-1.22, -0.28, e);
          pose.rShZ = lerp(-0.34, -0.92, e);
          pose.swX = lerp(-0.18, 1.24, e);
        } else if (t <= 0.74) {
          const e = smoothstep((t - 0.50) / 0.24);
          pose.torsoY = lerp(-0.92, 0.90, e);
          pose.torsoX = lerp(0.28, 0.04, e);
          pose.rShX = lerp(-0.28, -1.32, e);
          pose.rShZ = lerp(-0.92, 0.72, e);
          pose.swX = lerp(1.24, 0.72, e);
        } else {
          const e = smoothstep((t - 0.74) / 0.10);
          pose.torsoY = lerp(0.90, 0.78, e);
          pose.torsoX = lerp(0.04, 0.18, e);
          pose.rShX = lerp(-1.32, -1.05, e);
          pose.swX = lerp(0.72, 0.98, e);
        }
      } else if (t < 1.42) {
        const lt = t - 0.84;
        if (lt < 0.24) {
          const e = smoothstep(lt / 0.24);
          pose.torsoY = lerp(0.78, 1.08, e);
          pose.torsoX = 0.20;
          pose.rShX = lerp(-1.05, -0.88, e);
          pose.rShZ = lerp(0.72, 0.92, e);
          pose.swX = lerp(0.98, 1.10, e);
        } else if (lt <= 0.48) {
          const e = smoothstep((lt - 0.24) / 0.24);
          pose.torsoY = lerp(1.08, -0.88, e);
          pose.torsoX = 0.24;
          pose.rShX = lerp(-0.88, -0.74, e);
          pose.rShZ = lerp(0.92, -0.88, e);
          pose.swX = 1.12;
        } else {
          const e = smoothstep((lt - 0.48) / 0.10);
          pose.torsoY = -0.88 * (1 - e);
          pose.torsoX = 0.24 * (1 - e);
          pose.rShX = lerp(-0.74, -0.42, e);
          pose.rShZ = lerp(-0.88, -0.18, e);
          pose.swX = lerp(1.12, 0.30, e);
        }
      } else if (t < 2.08 || this.phase < 3) {
        this._poseOverheadSlam(pose, t - 1.42, 0.30, 0.56, this.phase >= 3 ? 0.10 : 0.68);
      } else {
        this._poseSlash1(pose, t - 2.08, 0.26, 0.52, 0.26, 0.64);
      }
    } else if (this.currentAttack === 'DELAYED_ECLIPSE_SLAM') {
      this._poseOverheadSlam(pose, t, 0.96, 1.20, 0.88);
    } else if (this.currentAttack === 'SOLAR_THRUST') {
      this._poseThrustLunge(pose, t, 0.54, 0.84, 0.72);
    } else if (this.currentAttack === 'ECLIPSE_GRAB') {
      this._poseGrabLunge(pose, t);
    } else if (this.currentAttack === 'ECLIPSE_FLARE') {
      this._posePlungeGround(pose, t, 0.56, 0.82, 0.84);
    } else if (this.currentAttack === 'ECLIPSE_CATACLYSM') {
      this._posePlungeGround(pose, t, 0.86, 1.12, 0.90);
    } else if (this.currentAttack === 'ECLIPSE_WHIRLWIND') {
      const endSpin = 0.76 * 14.5;
      const endTorsoY = -1.25 * Math.cos(endSpin);
      const endRShZ = -1.12 * Math.cos(endSpin);
      if (t < 0.56) {
        const e = smoothstep(t / 0.56);
        pose.torsoY = lerp(-0.24, -1.25, e);
        pose.torsoX = 0.22 * e;
        pose.rShX = lerp(-1.22, -0.82, e);
        pose.rShZ = lerp(-0.34, -1.12, e);
        pose.swX = lerp(-0.18, 1.10, e);
      } else if (t <= 1.32) {
        const spin = (t - 0.56) * 14.5;
        pose.torsoY = -1.25 * Math.cos(spin);
        pose.torsoX = 0.22;
        pose.rShX = -0.82;
        pose.rShZ = -1.12 * Math.cos(spin);
        pose.swX = 1.10;
      } else {
        const e = smoothstep((t - 1.32) / 0.65);
        pose.torsoY = lerp(endTorsoY, -0.24, e);
        pose.torsoX = 0.22 * (1 - e);
        pose.rShX = lerp(-0.82, -1.22, e);
        pose.rShZ = lerp(endRShZ, -0.34, e);
        pose.swX = lerp(1.10, -0.18, e);
      }
    } else if (this.currentAttack === 'CORONA_JUDGMENT') {
      if (t < 1.26) {
        const e = smoothstep(Math.min(1, t / 0.52));
        pose.torsoY = -0.24 * (1 - e);
        pose.torsoX = -0.18 * e;
        pose.rShX = lerp(-1.22, -2.35, e);
        pose.rShZ = -0.34;
        pose.swX = lerp(-0.18, -0.12, e);
        pose.lShX = lerp(-0.58, -1.85, e);
      } else if (t < 1.56) {
        const e = smoothstep((t - 1.26) / 0.30);
        pose.torsoY = -0.68 * e;
        pose.torsoX = lerp(-0.18, -0.04, e);
        pose.rShX = lerp(-2.35, -1.55, e);
        pose.rShZ = lerp(-0.34, -0.76, e);
        pose.swX = lerp(-0.12, 0.35, e);
        pose.swZ = 0.24 * e;
        pose.lShX = lerp(-1.85, -0.58, e);
      } else if (t <= 1.84) {
        const e = smoothstep((t - 1.56) / 0.28);
        pose.torsoY = lerp(-0.68, 0.82, e);
        pose.torsoX = lerp(-0.04, 0.24, e);
        pose.rShX = lerp(-1.55, -0.68, e);
        pose.rShZ = lerp(-0.76, 0.56, e);
        pose.swX = lerp(0.35, 0.92, e);
        pose.swZ = lerp(0.24, -0.32, e);
        pose.lShX = -0.58;
      } else {
        const e = smoothstep((t - 1.84) / 0.68);
        pose.torsoY = lerp(0.82, -0.24, e);
        pose.torsoX = 0.24 * (1 - e);
        pose.rShX = lerp(-0.68, -1.22, e);
        pose.rShZ = lerp(0.56, -0.34, e);
        pose.swX = lerp(0.92, -0.18, e);
        pose.swZ = -0.32 * (1 - e);
        pose.lShX = -0.58;
      }
    }
  }
}
