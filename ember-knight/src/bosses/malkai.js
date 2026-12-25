import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';
import { BaseBossController, lerpAngle, smoothstep, lerp } from './base_boss.js';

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
      maxPoise: 125,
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
          if (this._tryBladeSegmentHit(player, { radius: 1.02, damage: p2 ? 200 : 170, staminaDrain: 30, parryable: true, bleed: p2 ? 32 : 26 }, callbacks, dt)) {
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
          if (this._tryBladeSegmentHit(player, { radius: 1.04, damage: p2 ? 225 : 190, staminaDrain: 36, parryable: true, knockback: 3.0, bleed: p2 ? 36 : 30 }, callbacks, dt)) {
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
          if (this._tryBladeSegmentHit(player, { radius: 1.0, damage: p2 ? 235 : 200, staminaDrain: 36, parryable: true, knockback: 3.0, bleed: p2 ? 38 : 32 }, callbacks, dt)) {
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
      if (t >= 2.08) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.02 : 1.28;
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
          if (this._tryBladeSegmentHit(player, { radius: 0.96, damage: 210, staminaDrain: 34, parryable: true, bleed: 34 }, callbacks, dt)) {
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
        { s: 0.50, e: 0.78, key: '1', dmg: p2 ? 185 : 155, kb: 1.4, bleed: p2 ? 28 : 22 },
        { s: 0.94, e: 1.22, key: '2', dmg: p2 ? 215 : 180, kb: 3.0, bleed: p2 ? 32 : 26 },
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
            if (this._tryBladeSegmentHit(player, { radius: 1.12, damage: sp.dmg, staminaDrain: 30, parryable: true, knockback: sp.kb, bleed: sp.bleed }, callbacks, dt)) {
              this.swingFlags['h' + sp.key] = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
      }
      if (t >= 2.30) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.96 : 1.22;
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
          if (this._tryBladeSegmentHit(player, { radius: 1.16, damage: p2 ? 275 : 235, staminaDrain: 42, parryable: true, knockback: 3.6, bleed: p2 ? 44 : 38 }, callbacks, dt)) {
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
      if (t >= 2.18) {
        this.pos.y = 0;
        this._setWraithOpacity(1);
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.05 : 1.32;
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
      // TRUE 2x360° Levitating Spectral Scythe Cyclone (no left-right wobble!)
      if (t < 0.50) {
        const e = smoothstep(t / 0.50);
        pose.bodyY = this.baseBodyY + 0.24 * e;
        pose.bodyZ = -0.18 * e;
        pose.torsoY = -0.82 * e;
        pose.torsoX = lerp(0.14, 0.24, e);
        pose.rShX = lerp(-0.32, -0.82, e);
        pose.rShZ = lerp(-0.48, -0.88, e);
        pose.swX = lerp(-0.35, 1.24, e);
        pose.lShX = lerp(-0.68, -1.55, e);
        pose.lShZ = lerp(0.42, 0.92, e);
      } else if (t <= 1.26) {
        const p = (t - 0.50) / 0.76;
        const e = smoothstep(p);
        const bIn = smoothstep(Math.min(1, p / 0.20));
        pose.bodyY = this.baseBodyY + 0.24 + Math.sin(p * Math.PI) * 0.14;
        pose.bodyYRot = e * Math.PI * 4.38;
        pose.bodyZ = -0.18 * (1 - bIn) + 0.24 * Math.sin(p * Math.PI);
        pose.torsoY = lerp(-0.82, -0.35, bIn);
        pose.torsoX = 0.24;
        pose.rShX = -0.82;
        pose.rShZ = -0.88;
        pose.swX = 1.24;
        pose.lShX = -1.55;
        pose.lShZ = 0.92;
      } else {
        const e = smoothstep(Math.min(1, (t - 1.26) / 0.68));
        pose.bodyY = lerp(this.baseBodyY + 0.24, this.baseBodyY, e);
        pose.bodyYRot = Math.PI * 0.38 * (1 - e);
        pose.torsoY = -0.35 * (1 - e);
        pose.torsoX = lerp(0.24, 0.14, e);
        pose.rShX = lerp(-0.82, -0.32, e);
        pose.rShZ = lerp(-0.88, -0.48, e);
        pose.swX = lerp(1.24, -0.35, e);
        pose.lShX = lerp(-1.55, -0.68, e);
        pose.lShZ = lerp(0.92, 0.42, e);
      }
      pose.leftLegX = 0.22;
      pose.rightLegX = 0.36;
    } else if (this.currentAttack === 'PHANTOM_GUILLOTINE') {
      this._poseOverheadSlam(pose, Math.max(0, t - 0.42), 0.30, 0.58, 0.72);
      pose.leftLegX = 0.24;
      pose.rightLegX = 0.38;
    }
    // Preserve hovering wraith silhouette on shared archetypes
    if (this.currentAttack === 'SOUL_HARVEST' || this.currentAttack === 'SPECTRAL_WAVE' || this.currentAttack === 'SHADOW_BLINK') {
      pose.leftLegX = 0.18;
      pose.rightLegX = 0.30;
    }
  }
}
