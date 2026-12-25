import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';
import { BaseBossController, lerpAngle, smoothstep, lerp } from './base_boss.js';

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
      maxPoise: 160,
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
      const slamVolley = p3 ? (this.swingFlags.volley ??= { hit: false }) : null;
      if (t >= 0.96 && t <= 1.20) {
        trail = true;
        this.pos.addScaledVector(fwd, 5.6 * dt);
        if (t >= 1.00 && !this.swingFlags.h1 && (!slamVolley || !slamVolley.hit)) {
          if (this._tryBladeSegmentHit(player, { radius: 1.04, damage: p2 ? 310 : 265, staminaDrain: 48, parryable: true, fire: true, knockback: 4.0 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (slamVolley) slamVolley.hit = true;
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
        if (p2) {
          this.vfx.spawnHazardPool(imp, { radius: p3 ? 2.9 : 2.55, duration: 3.8, damage: 35, outerColor: 0xff3b10, innerColor: 0xffb848 });
        }
        if (p3) {
          this.vfx.spawnFireWave(this.pos.clone().addScaledVector(fwd, 2.0), fwd, 215, {
            outerColor: 0xff4210,
            innerColor: 0xfff0a0,
            sparkColor: 0xff9238,
            speed: 16.5,
            volley: slamVolley,
          });
        }
      }
      if (t >= 2.52) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p3 ? 0.92 : p2 ? 1.06 : 1.32;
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
      if (t >= 2.08) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p3 ? 0.92 : p2 ? 1.05 : 1.30;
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
          this.vfx.spawnHazardPool(this.pos, { radius: 3.2, duration: 4.2, damage: 35, outerColor: 0xff3b10, innerColor: 0xffaa38 });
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
      if (t >= 2.56) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p3 ? 1.15 : 1.38;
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
      if (t >= (p3 ? 2.65 : 2.34)) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p3 ? 0.98 : p2 ? 1.10 : 1.34;
      }
    } else if (this.currentAttack === 'CORONA_JUDGMENT') {
      // Calls down 2 fair-spaced (0.78s interval > 0.56s roll!) Black-Sun Sky Bolts -> lunging parryable execution cleave!
      if (t < 1.70) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
      if (t < 0.58 && t >= 0.20) this._showParryGlint((t - 0.20) / 0.38, true);
      const bolts = [
        { warn: 0.42, hit: 0.86, key: '1' },
        { warn: 1.20, hit: 1.64, key: '2' },
      ];
      for (const b of bolts) {
        if (!this.swingFlags['w' + b.key] && t >= b.warn) {
          this.swingFlags['w' + b.key] = true;
          const tgt = new THREE.Vector3(player.pos.x, 0.1, player.pos.z);
          this.swingFlags['pos' + b.key] = tgt;
          this.vfx.spawnRing(tgt, { color: 0xff6218, startScale: 3.0, endScale: 0.4, life: 0.46 });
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
      // Follow-up parryable lunging greatsword execution slash (1.72->2.04 dash close, 2.04->2.32 cleave)
      if (t >= 1.72 && t < 2.04) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
        if (dist > 2.2) {
          this.pos.addScaledVector(fwd, 12.5 * dt);
          this.walkCycle += dt * 11;
        }
      }
      if (t >= 1.80 && t < 2.08) this._showParryGlint((t - 1.80) / 0.28);
      if (t >= 2.04 && !this.swingFlags.s3) {
        this.swingFlags.s3 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 2.04 && t <= 2.32) {
        trail = true;
        this.pos.addScaledVector(fwd, (dist > 2.0 ? 16.5 : 6.0) * dt);
        if (t >= 2.08 && !this.swingFlags.h3) {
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
      if (t >= 3.52) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p3 ? 1.02 : p2 ? 1.16 : 1.42;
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
      if (t < 0.86) {
        const e = smoothstep(t / 0.86);
        pose.torsoX = lerp(0, -0.32, e);
        pose.lShX = lerp(-0.58, -1.85, e);
        pose.leftLegX = -0.46 * e;
        pose.rightLegX = 0.52 * e;
      } else if (t <= 1.32) {
        const e = smoothstep(Math.min(1, (t - 0.86) / 0.26));
        pose.bodyY = lerp(this.baseBodyY + 0.08, this.baseBodyY - 0.30, e);
        pose.torsoX = lerp(-0.32, 0.32, e);
        pose.lShX = lerp(-1.85, -0.58, e);
        pose.leftLegX = lerp(-0.46, -0.72, e);
        pose.rightLegX = lerp(0.52, 0.78, e);
      } else {
        const e = smoothstep(Math.min(1, (t - 1.32) / 0.70));
        pose.bodyY = lerp(this.baseBodyY - 0.30, this.baseBodyY, e);
        pose.torsoX = 0.32 * (1 - e);
        pose.lShX = -0.58;
        pose.leftLegX = -0.72 * (1 - e);
        pose.rightLegX = 0.78 * (1 - e);
      }
    } else if (this.currentAttack === 'ECLIPSE_WHIRLWIND') {
      // TRUE 2x360° Blazing Eclipse Cyclone (Soul-of-Cinder greatsword spin with centrifugal crouch!)
      if (t < 0.56) {
        const e = smoothstep(t / 0.56);
        pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.14, e);
        pose.bodyZ = -0.16 * e;
        pose.torsoY = lerp(-0.24, -0.92, e);
        pose.torsoX = 0.22 * e;
        pose.leftLegX = -0.36 * e;
        pose.rightLegX = 0.42 * e;
        pose.rShX = lerp(-1.22, -0.82, e);
        pose.rShZ = lerp(-0.34, -0.86, e);
        pose.swX = lerp(-0.18, 1.24, e);
        pose.lShX = lerp(-0.58, -1.25, e);
        pose.lShZ = lerp(0.25, 0.85, e);
      } else if (t <= 1.32) {
        const p = (t - 0.56) / 0.76;
        const e = smoothstep(p);
        const bIn = smoothstep(Math.min(1, p / 0.20));
        pose.bodyY = this.baseBodyY - 0.14;
        pose.bodyYRot = e * Math.PI * 4.38;
        pose.bodyZ = -0.16 * (1 - bIn) + 0.24 * Math.sin(p * Math.PI);
        pose.torsoY = lerp(-0.92, -0.32, bIn);
        pose.torsoX = lerp(0.22, 0.26, bIn);
        pose.leftLegX = lerp(-0.36, -0.45, bIn);
        pose.rightLegX = lerp(0.42, 0.48, bIn);
        pose.rShX = -0.82;
        pose.rShZ = -0.86;
        pose.swX = 1.24;
        pose.lShX = -1.25;
        pose.lShZ = 0.85;
      } else {
        const e = smoothstep(Math.min(1, (t - 1.32) / 0.65));
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY, e);
        pose.bodyYRot = Math.PI * 0.38 * (1 - e);
        pose.torsoY = lerp(-0.32, -0.24, e);
        pose.torsoX = 0.26 * (1 - e);
        pose.leftLegX = -0.45 * (1 - e);
        pose.rightLegX = 0.48 * (1 - e);
        pose.rShX = lerp(-0.82, -1.22, e);
        pose.rShZ = lerp(-0.86, -0.34, e);
        pose.swX = lerp(1.24, -0.18, e);
        pose.lShX = lerp(-1.25, -0.58, e);
        pose.lShZ = lerp(0.85, 0.25, e);
      }
    } else if (this.currentAttack === 'CORONA_JUDGMENT') {
      if (t < 1.72) {
        const e = smoothstep(Math.min(1, t / 0.52));
        pose.torsoY = -0.24 * (1 - e);
        pose.torsoX = -0.18 * e;
        pose.rShX = lerp(-1.22, -2.35, e);
        pose.rShZ = -0.34;
        pose.swX = lerp(-0.18, -0.12, e);
        pose.lShX = lerp(-0.58, -1.85, e);
      } else if (t < 2.04) {
        const e = smoothstep((t - 1.72) / 0.32);
        pose.torsoY = -0.68 * e;
        pose.torsoX = lerp(-0.18, -0.04, e);
        pose.rShX = lerp(-2.35, -1.55, e);
        pose.rShZ = lerp(-0.34, -0.76, e);
        pose.swX = lerp(-0.12, 0.35, e);
        pose.swZ = 0.24 * e;
        pose.lShX = lerp(-1.85, -0.58, e);
      } else if (t <= 2.32) {
        const e = smoothstep((t - 2.04) / 0.28);
        pose.torsoY = lerp(-0.68, 0.82, e);
        pose.torsoX = lerp(-0.04, 0.24, e);
        pose.rShX = lerp(-1.55, -0.68, e);
        pose.rShZ = lerp(-0.76, 0.56, e);
        pose.swX = lerp(0.35, 0.92, e);
        pose.swZ = lerp(0.24, -0.32, e);
        pose.lShX = -0.58;
      } else {
        const e = smoothstep((t - 2.32) / 0.68);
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
