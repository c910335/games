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
      maxPoise: 175,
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
      if (t >= 2.78) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.20 : 1.48;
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
          this.vfx.spawnHazardPool(this.pos, { radius: 3.2, duration: 4.0, damage: 35, outerColor: 0xff4c10, innerColor: 0xffb038 });
          callbacks.onCameraShake(0.52);
        }
      }
      if (t >= 2.34) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.18 : 1.46;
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
          if (b.key === '3') {
            this.vfx.spawnHazardPool(imp, { radius: 2.9, duration: 4.0, damage: 35, outerColor: 0xff4c10, innerColor: 0xffb038 });
          }
          callbacks.onCameraShake(0.55);
        }
      }
      if (t >= 3.68) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 1.45;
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
        if (t >= 0.72 && !this.swingFlags.h1) {
          // Hit only if player is actually struck by the dragged hammer OR directly inside Brum's narrow charging chest corridor!
          const hitHammer = this._tryBladeSegmentHit(
            player,
            { radius: 1.05, damage: p2 ? 255 : 215, staminaDrain: 50, parryable: false, fire: true, knockback: 3.4 },
            callbacks,
            dt
          );
          if (hitHammer) {
            this.swingFlags.h1 = true;
            callbacks.onCameraShake(0.5);
          } else {
            const dx = player.pos.x - this.pos.x;
            const dz = player.pos.z - this.pos.z;
            const along = dx * fwd.x + dz * fwd.z;
            const across = Math.abs(dx * -fwd.z + dz * fwd.x);
            if (along >= 0.2 && along <= 2.75 && across <= 1.55) {
              this.swingFlags.h1 = true;
              player.receiveBossAttack(
                { damage: p2 ? 255 : 215, staminaDrain: 50, parryable: false, fire: true, knockback: 3.4 },
                this,
                callbacks
              );
              callbacks.onCameraShake(0.5);
            }
          }
        }
      } else if (t <= 1.46) {
        trail = true;
        if (!this.swingFlags.s2) {
          this.swingFlags.s2 = true;
          this.sound.playBossSwing(true, true);
        }
        if (t >= 1.18 && !this.swingFlags.h1) {
          if (
            this._tryBladeSegmentHit(
              player,
              { radius: 1.28, damage: p2 ? 295 : 250, staminaDrain: 54, parryable: false, fire: true, knockback: 5.0 },
              callbacks,
              dt
            )
          ) {
            this.swingFlags.h1 = true;
            callbacks.onCameraShake(0.62);
          }
        }
      }
      if (t >= 2.72) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.22 : 1.50;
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
      if (t >= 2.48) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.15 : 1.42;
      }
    }
    return trail;
  }

  _animateAttackPose(pose) {
    const t = this.attackTimer;
    if (this.currentAttack === 'COLOSSUS_STOMP') {
      // Towering giant foot lift -> earth-shattering stomp!
      pose.torsoY = -0.18;
      pose.rShZ = -0.42;
      pose.swX = -0.22;
      if (t < 0.66) {
        const e = smoothstep(t / 0.66);
        pose.torsoX = lerp(0.08, -0.18, e);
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
        pose.lShZ = 0.72;
      } else {
        const e = smoothstep(Math.min(1, (t - 0.84) / 0.84));
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY, e);
        pose.torsoX = lerp(0.24, 0.08, e);
        pose.rightLegX = 0.18 * (1 - e);
        pose.rShX = lerp(-1.35, -1.78, e);
        pose.lShX = lerp(-0.55, -0.24, e);
        pose.lShZ = lerp(0.72, 0.34, e);
      }
    } else if (this.currentAttack === 'HAMMER_SWEEP') {
      // Exact giant-scale kinematics with colossal titan footwork & centrifugal body lean (worldY ≈ 1.05m, ZERO floor clip!)
      if (t < 0.68) {
        const e = smoothstep(t / 0.68);
        pose.bodyY = lerp(this.baseBodyY, 1.44, e);
        pose.bodyZ = -0.14 * e;
        pose.torsoY = lerp(-0.18, -1.05, e);
        pose.torsoX = lerp(0.08, 0.34, e);
        pose.leftLegX = -0.36 * e;
        pose.rightLegX = 0.38 * e;
        pose.rShX = lerp(-1.78, -0.64, e);
        pose.rShZ = lerp(-0.42, -0.82, e);
        pose.lShX = lerp(-0.24, -0.72, e);
        pose.lShZ = lerp(0.34, -0.48, e);
        pose.swX = lerp(-0.22, 0.60, e);
      } else if (t <= 0.96) {
        const e = smoothstep((t - 0.68) / 0.28);
        pose.bodyY = 1.44;
        pose.bodyZ = lerp(-0.14, 0.16, e);
        pose.torsoY = lerp(-1.05, 1.02, e);
        pose.torsoX = 0.34;
        pose.leftLegX = lerp(-0.36, 0.44, e);
        pose.rightLegX = lerp(0.38, -0.42, e);
        pose.rShX = -0.64;
        pose.rShZ = lerp(-0.82, 0.68, e);
        pose.lShX = lerp(-0.72, -0.56, e);
        pose.lShZ = lerp(-0.48, 0.78, e);
        pose.swX = 0.61;
      } else if (t < 1.40) {
        const e = smoothstep((t - 0.96) / 0.44);
        pose.bodyY = 1.44;
        pose.bodyZ = 0.16;
        pose.torsoY = lerp(1.02, 1.08, e);
        pose.torsoX = 0.32;
        pose.leftLegX = lerp(0.44, 0.46, e);
        pose.rightLegX = lerp(-0.42, -0.44, e);
        pose.rShX = lerp(-0.64, -0.72, e);
        pose.rShZ = lerp(0.68, 0.82, e);
        pose.lShX = lerp(-0.56, -0.68, e);
        pose.lShZ = 0.78;
        pose.swX = lerp(0.61, 0.56, e);
      } else if (t <= 1.68) {
        const e = smoothstep((t - 1.40) / 0.28);
        pose.bodyY = 1.44;
        pose.bodyZ = lerp(0.16, -0.14, e);
        pose.torsoY = lerp(1.08, -0.94, e);
        pose.torsoX = 0.34;
        pose.leftLegX = lerp(0.46, -0.44, e);
        pose.rightLegX = lerp(-0.44, 0.46, e);
        pose.rShX = lerp(-0.72, -0.64, e);
        pose.rShZ = lerp(0.82, -0.82, e);
        pose.lShX = lerp(-0.68, -0.52, e);
        pose.lShZ = lerp(0.78, -0.22, e);
        pose.swX = 0.61;
      } else {
        const e = smoothstep((t - 1.68) / 0.74);
        pose.bodyY = lerp(1.44, this.baseBodyY, e);
        pose.bodyZ = -0.14 * (1 - e);
        pose.torsoY = lerp(-0.94, -0.18, e);
        pose.torsoX = lerp(0.34, 0.08, e);
        pose.leftLegX = -0.44 * (1 - e);
        pose.rightLegX = 0.46 * (1 - e);
        pose.rShX = lerp(-0.64, -1.78, e);
        pose.rShZ = lerp(-0.82, -0.42, e);
        pose.lShX = lerp(-0.52, -0.24, e);
        pose.lShZ = lerp(-0.22, 0.34, e);
        pose.swX = lerp(0.61, -0.22, e);
      }
    } else if (this.currentAttack === 'HAMMER_DELAYED_CRUSH') {
      // Titanic overhead smash with heavy giant bracing & stomp-slam impact!
      if (t < 1.08) {
        const e = smoothstep(t / 1.08);
        pose.bodyY = lerp(this.baseBodyY, this.baseBodyY + 0.08, e);
        pose.torsoX = lerp(0.08, -0.26, e);
        pose.torsoY = lerp(-0.18, -0.22, e);
        pose.leftLegX = -0.26 * e;
        pose.rightLegX = 0.30 * e;
        pose.rShX = lerp(-1.78, -2.38, e);
        pose.rShY = 0.20 * e;
        pose.rShZ = lerp(-0.42, 0.18, e);
        pose.lShX = lerp(-0.24, -2.12, e);
        pose.lShZ = lerp(0.34, -0.12, e);
        pose.swX = lerp(-0.22, -0.14, e);
        pose.swZ = -Math.PI * 0.5 * e;
      } else if (t <= 1.34) {
        const e = smoothstep((t - 1.08) / 0.26);
        pose.bodyY = lerp(this.baseBodyY + 0.08, 1.40, e);
        pose.torsoX = lerp(-0.26, 0.38, e);
        pose.torsoY = lerp(-0.22, 0.16, e);
        pose.leftLegX = lerp(-0.26, -0.58, e);
        pose.rightLegX = lerp(0.30, 0.62, e);
        pose.rShX = lerp(-2.38, -0.82, e);
        pose.rShY = lerp(0.20, 0.36, e);
        pose.rShZ = lerp(0.18, 0.42, e);
        pose.lShX = lerp(-2.12, -0.80, e);
        pose.lShZ = -0.12;
        pose.swX = lerp(-0.14, 0.86, e);
        pose.swZ = -Math.PI * 0.5;
      } else {
        const e = smoothstep((t - 1.34) / 0.98);
        pose.bodyY = lerp(1.40, this.baseBodyY, e);
        pose.torsoX = lerp(0.38, 0.08, e);
        pose.torsoY = lerp(0.16, -0.18, e);
        pose.leftLegX = -0.58 * (1 - e);
        pose.rightLegX = 0.62 * (1 - e);
        pose.rShX = lerp(-0.82, -1.78, e);
        pose.rShY = 0.36 * (1 - e);
        pose.rShZ = lerp(0.42, -0.42, e);
        pose.lShX = lerp(-0.80, -0.24, e);
        pose.lShZ = lerp(-0.12, 0.34, e);
        pose.swX = lerp(0.86, -0.22, e);
        pose.swZ = -Math.PI * 0.5 * (1 - e);
      }
    } else if (this.currentAttack === 'MOLTEN_QUAKE') {
      // Brum-native molten hammer plunge starting & ending cleanly at Brum's shoulder-rest neutral!
      if (t < 0.68) {
        const e = smoothstep(t / 0.68);
        pose.bodyY = lerp(this.baseBodyY, this.baseBodyY + 0.08, e);
        pose.torsoX = lerp(0.08, -0.16, e);
        pose.torsoY = lerp(-0.18, 0, e);
        pose.leftLegX = -0.24 * e;
        pose.rightLegX = 0.28 * e;
        pose.rShX = lerp(-1.78, -2.05, e);
        pose.rShZ = lerp(-0.42, -0.24, e);
        pose.lShX = lerp(-0.24, -1.45, e);
        pose.lShZ = lerp(0.34, 0.18, e);
        pose.swX = lerp(-0.22, -0.10, e);
        pose.swZ = -Math.PI * 0.5 * e;
      } else if (t <= 0.92) {
        const e = smoothstep((t - 0.68) / 0.24);
        pose.bodyY = lerp(this.baseBodyY + 0.08, 1.40, e);
        pose.torsoX = lerp(-0.16, 0.34, e);
        pose.leftLegX = lerp(-0.24, -0.56, e);
        pose.rightLegX = lerp(0.28, 0.60, e);
        pose.rShX = lerp(-2.05, -0.78, e);
        pose.rShZ = lerp(-0.24, -0.10, e);
        pose.lShX = lerp(-1.45, -0.68, e);
        pose.lShZ = lerp(0.18, 0.24, e);
        pose.swX = lerp(-0.10, 0.68, e);
        pose.swZ = -Math.PI * 0.5;
      } else {
        const e = smoothstep(Math.min(1, (t - 0.92) / 0.96));
        pose.bodyY = lerp(1.40, this.baseBodyY, e);
        pose.torsoX = lerp(0.34, 0.08, e);
        pose.torsoY = lerp(0, -0.18, e);
        pose.leftLegX = -0.56 * (1 - e);
        pose.rightLegX = 0.60 * (1 - e);
        pose.rShX = lerp(-0.78, -1.78, e);
        pose.rShZ = lerp(-0.10, -0.42, e);
        pose.lShX = lerp(-0.68, -0.24, e);
        pose.lShZ = lerp(0.24, 0.34, e);
        pose.swX = lerp(0.68, -0.22, e);
        pose.swZ = -Math.PI * 0.5 * (1 - e);
      }
    } else if (this.currentAttack === 'TRIPLE_FORGE_SLAM') {
      const titanSlam = (lt, start, end, rec, fromNeutral = false, toNeutral = false) => {
        const sTX = fromNeutral ? 0.08 : 0.0;
        const sTY = fromNeutral ? -0.18 : 0.0;
        const sRShX = fromNeutral ? -1.78 : -0.42;
        const sRShZ = fromNeutral ? -0.42 : -0.18;
        const sLShX = fromNeutral ? -0.24 : -0.35;
        const sLShZ = fromNeutral ? 0.34 : 0.25;
        const sSwX = fromNeutral ? -0.22 : 0.30;
        const eTX = toNeutral ? 0.08 : 0.0;
        const eTY = toNeutral ? -0.18 : 0.0;
        const eRShX = toNeutral ? -1.78 : -0.42;
        const eRShZ = toNeutral ? -0.42 : -0.18;
        const eLShX = toNeutral ? -0.24 : -0.35;
        const eLShZ = toNeutral ? 0.34 : 0.25;
        const eSwX = toNeutral ? -0.22 : 0.30;
        if (lt < start) {
          const e = smoothstep(lt / Math.max(0.01, start));
          pose.bodyY = lerp(this.baseBodyY, this.baseBodyY + 0.08, e);
          pose.torsoX = lerp(sTX, -0.22, e);
          pose.torsoY = lerp(sTY, -0.20, e);
          pose.leftLegX = -0.26 * e;
          pose.rightLegX = 0.30 * e;
          pose.rShX = lerp(sRShX, -2.25, e);
          pose.rShY = 0.22 * e;
          pose.rShZ = lerp(sRShZ, 0.22, e);
          pose.lShX = lerp(sLShX, -1.85, e);
          pose.lShZ = lerp(sLShZ, 0.25, e);
          pose.swX = lerp(sSwX, -0.12, e);
          pose.swZ = -Math.PI * 0.5 * e;
        } else if (lt <= end) {
          const e = smoothstep((lt - start) / Math.max(0.01, end - start));
          pose.bodyY = lerp(this.baseBodyY + 0.08, 1.40, e);
          pose.torsoX = lerp(-0.22, 0.38, e);
          pose.torsoY = lerp(-0.20, 0.16, e);
          pose.leftLegX = lerp(-0.26, -0.56, e);
          pose.rightLegX = lerp(0.30, 0.60, e);
          pose.rShX = lerp(-2.25, -0.82, e);
          pose.rShY = lerp(0.22, 0.36, e);
          pose.rShZ = lerp(0.22, 0.42, e);
          pose.lShX = lerp(-1.85, -0.80, e);
          pose.lShZ = 0.25;
          pose.swX = lerp(-0.12, 0.86, e);
          pose.swZ = -Math.PI * 0.5;
        } else {
          const e = smoothstep(Math.min(1, (lt - end) / Math.max(0.01, rec)));
          pose.bodyY = lerp(1.40, this.baseBodyY, e);
          pose.torsoX = lerp(0.38, eTX, e);
          pose.torsoY = lerp(0.16, eTY, e);
          pose.leftLegX = -0.56 * (1 - e);
          pose.rightLegX = 0.60 * (1 - e);
          pose.rShX = lerp(-0.82, eRShX, e);
          pose.rShY = 0.36 * (1 - e);
          pose.rShZ = lerp(0.42, eRShZ, e);
          pose.lShX = lerp(-0.80, eLShX, e);
          pose.lShZ = lerp(0.25, eLShZ, e);
          pose.swX = lerp(0.86, eSwX, e);
          pose.swZ = -Math.PI * 0.5 * (1 - e);
        }
      };
      if (t < 1.02) titanSlam(t, 0.62, 0.86, 0.16, true, false);
      else if (t < 1.74) titanSlam(t - 1.02, 0.30, 0.54, 0.18, false, false);
      else titanSlam(t - 1.74, 0.36, 0.60, 0.78, false, true);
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
        // Lead horizontal scoop across centerline x=0 before skyward lift so uppercut physically connects in front!
        const e = smoothstep((t - 1.16) / 0.30);
        const eSweep = smoothstep((t - 1.16) / 0.20);
        const eLift = e * e;
        pose.bodyY = lerp(1.44, this.baseBodyY, eLift);
        pose.torsoX = lerp(0.34, -0.22, eLift);
        pose.torsoY = 0.85 * eSweep;
        pose.rShX = lerp(-0.66, -1.68, eLift);
        pose.rShZ = lerp(-0.46, 0.48, eSweep);
        pose.swX = lerp(0.72, 0.36, eLift);
      } else {
        const e = smoothstep((t - 1.46) / 0.78);
        pose.torsoX = lerp(-0.22, 0.08, e);
        pose.torsoY = 0.85 * (1 - e);
        pose.rShX = lerp(-1.68, -1.78, e);
        pose.rShZ = lerp(0.48, -0.42, e);
        pose.swX = lerp(0.36, -0.22, e);
      }
    } else if (this.currentAttack === 'ANVIL_GOLF_SWING') {
      if (t < 0.88) {
        const e = smoothstep(t / 0.88);
        pose.bodyY = lerp(this.baseBodyY, 1.42, e);
        pose.bodyZ = -0.16 * e;
        pose.torsoY = lerp(-0.18, -1.24, e);
        pose.torsoX = lerp(0.08, 0.36, e);
        pose.leftLegX = -0.42 * e;
        pose.rightLegX = 0.46 * e;
        pose.rShX = lerp(-1.78, -0.64, e);
        pose.rShZ = lerp(-0.42, -0.92, e);
        pose.lShX = lerp(-0.24, -0.82, e);
        pose.lShZ = lerp(0.34, -0.42, e);
        pose.swX = lerp(-0.22, 0.62, e);
      } else if (t <= 1.20) {
        const e = smoothstep((t - 0.88) / 0.32);
        pose.bodyY = 1.42;
        pose.bodyZ = lerp(-0.16, 0.20, e);
        pose.torsoY = lerp(-1.24, 1.22, e);
        pose.torsoX = 0.36;
        pose.leftLegX = lerp(-0.42, 0.56, e);
        pose.rightLegX = lerp(0.46, -0.54, e);
        pose.rShX = -0.64;
        pose.rShZ = lerp(-0.92, 0.82, e);
        pose.lShX = lerp(-0.82, -0.24, e);
        pose.lShZ = lerp(-0.42, 0.88, e);
        pose.swX = 0.62;
      } else {
        const e = smoothstep((t - 1.20) / 0.84);
        pose.bodyY = lerp(1.42, this.baseBodyY, e);
        pose.bodyZ = 0.20 * (1 - e);
        pose.torsoY = lerp(1.22, -0.18, e);
        pose.torsoX = lerp(0.36, 0.08, e);
        pose.leftLegX = 0.56 * (1 - e);
        pose.rightLegX = -0.54 * (1 - e);
        pose.rShX = lerp(-0.64, -1.78, e);
        pose.rShZ = lerp(0.82, -0.42, e);
        pose.lShX = -0.24;
        pose.lShZ = lerp(0.88, 0.34, e);
        pose.swX = lerp(0.62, -0.22, e);
      }
    }
  }
}
