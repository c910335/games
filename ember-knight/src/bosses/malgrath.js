import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';
import { BaseBossController, lerpAngle, smoothstep, lerp } from './base_boss.js';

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
      maxPoise: 125,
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
          this.sound.playBossSwing(sw.key === '4', p2);
        }
        if (t >= sw.s && t <= sw.e) {
          trail = !sw.dagger;
          this.pos.addScaledVector(fwd, 7.6 * dt);
          if (t >= sw.s + 0.03 && !this.swingFlags['h' + sw.key]) {
            if (this._tryBladeSegmentHit(player, { useDagger: sw.dagger, radius: 0.78, damage: sw.dmg, staminaDrain: 24, parryable: true, bleed: p2 ? 32 : 26 }, callbacks, dt)) {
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
          const hitR = this._tryBladeSegmentHit(player, { radius: 0.84, damage: p2 ? 235 : 195, staminaDrain: 36, parryable: true, knockback: 3.6, bleed: p2 ? 42 : 36 }, callbacks, dt);
          const hitL = !hitR && this._tryBladeSegmentHit(player, { useDagger: true, radius: 0.84, damage: p2 ? 235 : 195, staminaDrain: 36, parryable: true, knockback: 3.6, bleed: p2 ? 42 : 36 }, callbacks, dt);
          if (hitR || hitL) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      } else {
        this.pos.y = 0;
      }
      if (t >= 2.02) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.92 : 1.18;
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
            bleed: p2 ? 40 : 34,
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
      if (t >= 2.14) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.00 : 1.26;
      }
    } else if (this.currentAttack === 'FERAL_UPPERCUT_SLAM') {
      // Twin-Claw Cross-Rend (parryable) -> Rearing Overhead Double-Fist Earth Slam (unparryable crimson shockwave!)
      if (t < 0.44) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.26 && t < 0.52) this._showParryGlint((t - 0.26) / 0.26);
      if (t >= 0.46 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 0.46 && t <= 0.68) {
        trail = true;
        this.pos.addScaledVector(fwd, 7.2 * dt);
        if (t >= 0.49 && !this.swingFlags.h1) {
          const hitR = this._tryBladeSegmentHit(player, { radius: 0.84, damage: p2 ? 190 : 155, staminaDrain: 30, parryable: true, knockback: 1.4, bleed: 32 }, callbacks, dt);
          const hitL = !hitR && this._tryBladeSegmentHit(player, { useDagger: true, radius: 0.84, damage: p2 ? 190 : 155, staminaDrain: 30, parryable: true, knockback: 1.4, bleed: 32 }, callbacks, dt);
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
        if (Math.hypot(player.pos.x - imp.x, player.pos.z - imp.z) <= 3.55 + this.meleeHitRadiusBonus * 0.45) {
          player.receiveBossAttack({ damage: p2 ? 285 : 235, staminaDrain: 48, parryable: false, knockback: 4.2, bleed: 40 }, this, callbacks);
        }
      }
      if (t >= 2.40) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.02 : 1.28;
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
            const hitR = this._tryBladeSegmentHit(player, { radius: 0.86, damage: sn.dmg, staminaDrain: 32, parryable: true, knockback: sn.kb, bleed: p2 ? 38 : 34 }, callbacks, dt);
            const hitL = !hitR && this._tryBladeSegmentHit(player, { useDagger: true, radius: 0.86, damage: sn.dmg, staminaDrain: 32, parryable: true, knockback: sn.kb, bleed: p2 ? 38 : 34 }, callbacks, dt);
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
    // Match Malgrath's hunched lupine neutral head tilt so every attack enters/exits without a headX pop!
    pose.headX = -0.24;
    if (this.currentAttack === 'CLAW_FRENZY') {
      pose.torsoX = 0.42;
      pose.jawX = 0.35;
      if (t < 0.68) {
        this._poseSlash1(pose, t, 0.42, 0.60, 0.42, 0.08);
        if (t < 0.42) {
          // Seamless entry from Malgrath's hunched neutral prowl (zero arm/height/jaw pop!)
          const e = smoothstep(t / 0.42);
          pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY - 0.08, e);
          pose.torsoX = lerp(0.40, 0.42, e);
          pose.jawX = lerp(0.14, 0.35, e);
          pose.rShX = lerp(-0.82, -1.55, e);
          pose.rShZ = lerp(-0.32, -0.76, e);
          pose.lShX = lerp(-0.82, -0.65, e);
          pose.lShZ = lerp(0.32, 0.45, e);
        } else {
          pose.torsoX = 0.42;
        }
      } else if (t < 1.06) {
        if (t < 0.78) {
          const e = smoothstep((t - 0.68) / 0.10);
          pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.16, e);
          pose.bodyZ = 0.14 * e;
          pose.torsoY = 0.56 * e;
          pose.leftLegX = 0.38 * e;
          pose.rightLegX = -0.40 * e;
          pose.lShX = lerp(-0.35, -1.55, e);
          pose.lShZ = lerp(0.25, 0.72, e);
        } else if (t <= 0.96) {
          const e = smoothstep((t - 0.78) / 0.18);
          pose.bodyY = this.baseBodyY - 0.16;
          pose.bodyZ = lerp(0.14, -0.16, e);
          pose.torsoY = lerp(0.56, -0.68, e);
          pose.leftLegX = lerp(0.38, -0.48, e);
          pose.rightLegX = lerp(-0.40, 0.50, e);
          pose.lShX = lerp(-1.55, -0.58, e);
          pose.lShZ = lerp(0.72, -0.42, e);
        } else {
          const e = smoothstep((t - 0.96) / 0.10);
          pose.bodyY = lerp(this.baseBodyY - 0.16, this.baseBodyY, e);
          pose.bodyZ = -0.16 * (1 - e);
          pose.torsoY = -0.68 * (1 - e);
          pose.leftLegX = -0.48 * (1 - e);
          pose.rightLegX = 0.50 * (1 - e);
          pose.lShX = lerp(-0.58, -0.35, e);
          pose.lShZ = lerp(-0.42, 0.25, e);
        }
      } else if (t < 1.44) {
        this._poseSlash1(pose, t - 1.06, 0.10, 0.28, 0.10, 0.10);
        pose.torsoX = 0.42;
      } else {
        if (t < 1.62) {
          const e = smoothstep((t - 1.44) / 0.18);
          pose.bodyY = lerp(this.baseBodyY, this.baseBodyY - 0.18, e);
          pose.bodyZ = 0.14 * e;
          pose.torsoY = 0.62 * e;
          pose.leftLegX = 0.42 * e;
          pose.rightLegX = -0.44 * e;
          pose.lShX = lerp(-0.35, -1.58, e);
          pose.lShZ = lerp(0.25, 0.76, e);
        } else if (t <= 1.84) {
          const e = smoothstep((t - 1.62) / 0.22);
          pose.bodyY = this.baseBodyY - 0.18;
          pose.bodyZ = lerp(0.14, -0.18, e);
          pose.torsoY = lerp(0.62, -0.76, e);
          pose.leftLegX = lerp(0.42, -0.54, e);
          pose.rightLegX = lerp(-0.44, 0.56, e);
          pose.lShX = lerp(-1.58, -0.65, e);
          pose.lShZ = lerp(0.76, -0.45, e);
        } else {
          const e = smoothstep(Math.min(1, (t - 1.84) / 0.58));
          pose.bodyY = lerp(this.baseBodyY - 0.18, this.baseBodyY - 0.14, e);
          pose.bodyZ = -0.18 * (1 - e);
          pose.torsoX = lerp(0.42, 0.40, e);
          pose.torsoY = -0.76 * (1 - e);
          pose.jawX = lerp(0.35, 0.14, e);
          pose.leftLegX = -0.54 * (1 - e);
          pose.rightLegX = 0.56 * (1 - e);
          pose.rShX = lerp(-0.42, -0.82, e);
          pose.rShZ = lerp(-0.18, -0.32, e);
          pose.lShX = lerp(-0.65, -0.82, e);
          pose.lShZ = lerp(-0.45, 0.32, e);
        }
      }
    } else if (this.currentAttack === 'BEAST_POUNCE') {
      // Quadruped hind-leg crouch coil -> explosive spring airborne twin-claw pounce!
      if (t < 0.52) {
        const e = smoothstep(t / 0.52);
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY - 0.38, e);
        pose.torsoX = lerp(0.40, 0.72, e);
        pose.headX = lerp(-0.24, -0.38, e);
        pose.jawX = lerp(0.14, 0.48, e);
        pose.leftLegX = -0.62 * e;
        pose.rightLegX = -0.62 * e;
        pose.rShX = lerp(-0.82, -1.35, e);
        pose.rShZ = -0.32;
        pose.lShX = lerp(-0.82, -1.35, e);
        pose.lShZ = 0.32;
      } else if (t <= 0.88) {
        const e = smoothstep((t - 0.52) / 0.36);
        pose.bodyY = lerp(this.baseBodyY - 0.38, this.baseBodyY - 0.14, e);
        pose.torsoX = lerp(0.72, 0.48, e);
        pose.headX = lerp(-0.38, -0.24, e);
        pose.jawX = lerp(0.48, 0.58, e);
        // Rake twin claws INWARD across centerline x=0 while hind legs spring backward!
        pose.rShX = lerp(-1.35, -0.72, e);
        pose.rShY = 0.35 * e;
        pose.rShZ = lerp(-0.32, 0.42, e);
        pose.lShX = lerp(-1.35, -0.72, e);
        pose.lShY = -0.35 * e;
        pose.lShZ = lerp(0.32, -0.42, e);
        pose.swX = lerp(0.30, 0.48, e);
        pose.dgX = lerp(0.35, 0.48, e);
        pose.leftLegX = lerp(-0.62, 0.52, e);
        pose.rightLegX = lerp(-0.62, 0.52, e);
      } else {
        const e = smoothstep(Math.min(1, (t - 0.88) / 0.70));
        pose.bodyY = this.baseBodyY - 0.14;
        pose.torsoX = lerp(0.48, 0.40, e);
        pose.jawX = lerp(0.58, 0.14, e);
        pose.rShX = lerp(-0.72, -0.82, e);
        pose.rShY = 0.35 * (1 - e);
        pose.rShZ = lerp(0.42, -0.32, e);
        pose.lShX = lerp(-0.72, -0.82, e);
        pose.lShY = -0.35 * (1 - e);
        pose.lShZ = lerp(-0.42, 0.32, e);
        pose.swX = lerp(0.48, 0.30, e);
        pose.dgX = lerp(0.48, 0.35, e);
        pose.leftLegX = 0.52 * (1 - e);
        pose.rightLegX = 0.52 * (1 - e);
      }
    } else if (this.currentAttack === 'BEAST_GRAB') {
      // Low jaw-snapping predatory bite-grab lunge with stalking hind-leg drive!
      if (t < 0.92) {
        const e = smoothstep(t / 0.92);
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY - 0.32, e);
        pose.torsoX = lerp(0.40, 0.62, e);
        pose.headX = lerp(-0.24, -0.32, e);
        pose.jawX = lerp(0.14, 0.62, e);
        pose.leftLegX = -0.48 * e;
        pose.rightLegX = 0.52 * e;
        pose.lShX = lerp(-0.82, -1.42, e);
        pose.lShZ = lerp(0.32, 0.78, e);
        pose.rShX = lerp(-0.82, -1.42, e);
        pose.rShZ = lerp(-0.32, -0.78, e);
      } else if (t <= 1.30) {
        const e = smoothstep((t - 0.92) / 0.38);
        pose.bodyY = lerp(this.baseBodyY - 0.32, this.baseBodyY - 0.16, e);
        pose.torsoX = lerp(0.62, 0.52, e);
        pose.headX = lerp(-0.32, -0.24, e);
        pose.jawX = lerp(0.62, 0.68, e);
        pose.leftLegX = lerp(-0.48, 0.54, e);
        pose.rightLegX = lerp(0.52, -0.52, e);
        pose.lShX = lerp(-1.42, -1.68, e);
        pose.lShZ = lerp(0.78, 0.12, e);
        pose.rShX = lerp(-1.42, -1.68, e);
        pose.rShZ = lerp(-0.78, -0.12, e);
      } else {
        const e = smoothstep(Math.min(1, (t - 1.30) / 0.68));
        pose.bodyY = lerp(this.baseBodyY - 0.16, this.baseBodyY - 0.14, e);
        pose.torsoX = lerp(0.52, 0.40, e);
        pose.jawX = lerp(0.68, 0.14, e);
        pose.leftLegX = 0.54 * (1 - e);
        pose.rightLegX = -0.52 * (1 - e);
        pose.lShX = lerp(-1.68, -0.82, e);
        pose.lShZ = lerp(0.12, 0.32, e);
        pose.rShX = lerp(-1.68, -0.82, e);
        pose.rShZ = lerp(-0.12, -0.32, e);
      }
    } else if (this.currentAttack === 'BLOOD_HOWL') {
      const p = t < 0.72 ? smoothstep(t / 0.72) : 1 - smoothstep(Math.min(1, (t - 0.72) / 1.0));
      pose.bodyY = this.baseBodyY - 0.14;
      pose.torsoX = lerp(0.40, -0.42, p);
      pose.headX = lerp(-0.24, -0.62, p);
      pose.jawX = lerp(0.14, 0.68, p);
      pose.leftLegX = -0.28 * p;
      pose.rightLegX = 0.32 * p;
      pose.rShX = lerp(-0.82, -1.75, p);
      pose.rShZ = lerp(-0.32, -0.95, p);
      pose.lShX = lerp(-0.82, -1.75, p);
      pose.lShZ = lerp(0.32, 0.95, p);
    } else if (this.currentAttack === 'FERAL_UPPERCUT_SLAM') {
      if (t < 0.46) {
        const e = smoothstep(t / 0.46);
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY - 0.28, e);
        pose.torsoX = lerp(0.40, 0.52, e);
        pose.jawX = lerp(0.14, 0.45, e);
        pose.leftLegX = -0.44 * e;
        pose.rightLegX = 0.48 * e;
        pose.rShX = lerp(-0.82, -0.62, e);
        pose.rShZ = lerp(-0.32, -0.62, e);
        pose.lShX = lerp(-0.82, -0.62, e);
        pose.lShZ = lerp(0.32, 0.62, e);
        pose.swX = lerp(0.30, 0.52, e);
        pose.dgX = lerp(0.35, 0.52, e);
      } else if (t < 0.70) {
        const e = smoothstep((t - 0.46) / 0.24);
        pose.bodyY = lerp(this.baseBodyY - 0.28, this.baseBodyY + 0.04, e);
        pose.torsoX = lerp(0.52, 0.12, e);
        pose.jawX = lerp(0.45, 0.55, e);
        pose.leftLegX = lerp(-0.44, 0.36, e);
        pose.rightLegX = lerp(0.48, -0.34, e);
        pose.rShX = lerp(-0.62, -1.55, e);
        pose.rShZ = lerp(-0.62, 0.38, e);
        pose.lShX = lerp(-0.62, -1.55, e);
        pose.lShZ = lerp(0.62, -0.38, e);
        pose.swX = 0.52;
        pose.dgX = 0.52;
      } else if (t < 1.12) {
        const e = smoothstep((t - 0.70) / 0.42);
        pose.bodyY = lerp(this.baseBodyY + 0.04, this.baseBodyY + 0.12, e);
        pose.torsoX = lerp(0.12, -0.35, e);
        pose.jawX = lerp(0.55, 0.70, e);
        pose.leftLegX = lerp(0.36, -0.28, e);
        pose.rightLegX = lerp(-0.34, 0.32, e);
        pose.rShX = lerp(-1.55, -2.35, e);
        pose.rShZ = lerp(0.38, -0.28, e);
        pose.lShX = lerp(-1.55, -2.35, e);
        pose.lShZ = lerp(-0.38, 0.28, e);
        pose.swX = lerp(0.52, 0.18, e);
        pose.dgX = lerp(0.52, 0.18, e);
      } else if (t < 1.42) {
        const e = smoothstep(Math.min(1, (t - 1.12) / 0.26));
        pose.bodyY = lerp(this.baseBodyY + 0.12, this.baseBodyY - 0.24, e);
        pose.torsoX = lerp(-0.35, 0.34, e);
        pose.jawX = lerp(0.70, 0.35, e);
        pose.leftLegX = lerp(-0.28, -0.62, e);
        pose.rightLegX = lerp(0.32, 0.66, e);
        pose.rShX = lerp(-2.35, -0.96, e);
        pose.rShZ = -0.28;
        pose.lShX = lerp(-2.35, -0.96, e);
        pose.lShZ = 0.28;
        pose.swX = lerp(0.18, 0.38, e);
        pose.dgX = lerp(0.18, 0.38, e);
      } else {
        const e = smoothstep(Math.min(1, (t - 1.42) / 0.52));
        pose.bodyY = lerp(this.baseBodyY - 0.24, this.baseBodyY - 0.14, e);
        pose.torsoX = lerp(0.34, 0.40, e);
        pose.jawX = lerp(0.35, 0.14, e);
        pose.leftLegX = -0.62 * (1 - e);
        pose.rightLegX = 0.66 * (1 - e);
        pose.rShX = lerp(-0.96, -0.82, e);
        pose.rShZ = lerp(-0.28, -0.32, e);
        pose.lShX = lerp(-0.96, -0.82, e);
        pose.lShZ = lerp(0.28, 0.32, e);
        pose.swX = lerp(0.38, 0.30, e);
        pose.dgX = lerp(0.38, 0.35, e);
      }
    } else if (this.currentAttack === 'BLOOD_RUSH_BITE') {
      const env = t < 0.24 ? smoothstep(t / 0.24) : t > 1.32 ? 1 - smoothstep(Math.min(1, (t - 1.32) / 0.52)) : 1;
      const cycle = t < 0.80 ? Math.max(0, (t - 0.42) / 0.34) : Math.max(0, (t - 0.90) / 0.34);
      const snap = Math.sin(Math.min(1, cycle) * Math.PI);
      pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY - 0.26, env);
      pose.torsoX = lerp(0.40, 0.56 + 0.16 * snap, env);
      pose.headX = lerp(-0.24, -0.15 + 0.32 * snap, env);
      pose.jawX = lerp(0.14, 0.14 + 0.58 * snap, env);
      pose.leftLegX = Math.sin(t * 14) * 0.54 * env;
      pose.rightLegX = -Math.sin(t * 14) * 0.54 * env;
      pose.rShX = lerp(-0.82, -1.35, snap * env);
      pose.rShZ = lerp(-0.32, lerp(-0.42, 0.38, snap), env);
      pose.lShX = lerp(-0.82, -1.35, snap * env);
      pose.lShZ = lerp(0.32, lerp(0.42, -0.38, snap), env);
      pose.swX = lerp(0.30, 0.58, env);
      pose.dgX = lerp(0.35, 0.58, env);
    }
  }
}
