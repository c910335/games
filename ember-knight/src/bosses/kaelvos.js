import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';
import { BaseBossController, lerpAngle, smoothstep, lerp } from './base_boss.js';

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
      maxPoise: 135,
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
      } else if (t < 2.02) {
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

        // Well-spaced Sky Lightning Bolts: 1 bolt in P1 (1.05s), 2 well-spaced bolts in P2/P3 (0.95s & 1.73s, 0.78s interval!)
        const boltSchedule = p2 ? [[0.95, 'bolt1'], [1.73, 'bolt2']] : [[1.05, 'bolt1']];
        for (const [bt, key] of boltSchedule) {
          if (!this.swingFlags[key] && t >= bt) {
            this.swingFlags[key] = true;
            this.sound.playBossSwing(true, true);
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
      } else if (t < 2.42) {
        // Clear 0.40s dive telegraph hover + warning ring on landing spot so player can cleanly dodge!
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
        this.pos.y = 4.6 + Math.sin((t - 2.02) * 10) * 0.12;
        this._showParryGlint(Math.min(1, (t - 2.02) / 0.30), true);
        if (t < 2.15) {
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
      } else if (t <= 3.00) {
        trail = true;
        const p = Math.min(1, (t - 2.42) / 0.58);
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
      if (t >= 4.55) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p3 ? 1.22 : p2 ? 1.35 : 1.52;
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
          this.sound.playBossSwing(h.key === '3', p2);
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
      if (t >= 2.48) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.08 : 1.35;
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
      if (t >= 2.06) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.00 : 1.26;
      }
    } else if (this.currentAttack === 'STORM_BOLT_WAVE') {
      if (t < 0.50) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.32 && t < 0.58) this._showParryGlint((t - 0.32) / 0.26);
      if (t >= 0.54 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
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
          this.sound.playBossSwing(th.key === '2', true);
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
      // Clear wing-raise gather -> downstroke drake wing gust (0.76s fair startup) -> soaring spear lightning crash!
      if (t < 0.72) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
        if (t >= 0.24) this._showParryGlint((t - 0.24) / 0.48, true);
        if (t >= 0.34 && !this.swingFlags.galeWarn) {
          this.swingFlags.galeWarn = true;
          this.vfx.spawnRing(new THREE.Vector3(this.pos.x, 0.12, this.pos.z), {
            color: 0xff5a3c,
            startScale: 4.0 + this.meleeHitRadiusBonus * 0.8,
            endScale: 0.9,
            life: 0.42,
          });
        }
      } else if (!this.swingFlags.gale && t >= 0.76) {
        this.swingFlags.gale = true;
        this.sound.playBossSwing(true, true);
        this.vfx.spawnRing(this.pos, { color: 0x80ecff, startScale: 0.5, endScale: 4.6, life: 0.42, y: 1.0 });
        this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.3, 0)), { count: 24, color: 0xffe488, speed: 9.5, life: 0.44, size: 1.0 });
        callbacks.onCameraShake(0.36);
        if (dist < 3.9 + this.meleeHitRadiusBonus) {
          player.receiveBossAttack({ damage: p2 ? 175 : 145, staminaDrain: 34, parryable: false, knockback: 1.8 }, this, callbacks);
        }
      }
      if (t >= 0.84 && t < 1.44) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
        const hop = Math.sin(((t - 0.84) / 0.60) * Math.PI);
        this.pos.y = hop * 2.2;
        if (t >= 1.14) this._showParryGlint((t - 1.14) / 0.30);
      } else if (t >= 1.44 && t <= 1.72) {
        this.pos.y = 0;
        trail = true;
        this.pos.addScaledVector(fwd, 9.5 * dt);
        if (!this.swingFlags.s2) {
          this.swingFlags.s2 = true;
          this.sound.playBossSwing(true, true);
        }
        if (t >= 1.48 && !this.swingFlags.h2) {
          if (this._tryBladeSegmentHit(player, { radius: 1.08, damage: p3 ? 285 : p2 ? 260 : 220, staminaDrain: 44, parryable: true, knockback: 3.8 }, callbacks, dt)) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
        if (t >= 1.66 && !this.swingFlags.bolt) {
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
      if (t >= 2.90) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.06 : 1.34;
      }
    }
    return trail;
  }

  _animateAttackPose(pose) {
    const t = this.attackTimer;
    if (this.currentAttack === 'STORM_FLIGHT_STRAFE') {
      if (t < 2.02) {
        // Powerful airborne drake wing-flapping & dynamic spear-hurl motion as each lightning bolt strikes!
        pose.wingFlap = Math.sin(t * 15) * 0.70;
        pose.wingSpread = 0.95;
        pose.torsoX = 0.22;
        pose.torsoZ = -0.22 * Math.sin(t * 2.0);
        const boltPulse =
          this.phase >= 2
            ? Math.exp(-Math.pow((t - 0.95) / 0.14, 2)) + Math.exp(-Math.pow((t - 1.73) / 0.14, 2))
            : Math.exp(-Math.pow((t - 1.05) / 0.14, 2));
        const hurl = Math.min(1, boltPulse);
        pose.rShX = lerp(-1.82, -0.78, hurl);
        pose.swX = lerp(0.28, 0.86, hurl);
        pose.leftLegX = 0.35;
        pose.rightLegX = 0.18;
      } else if (t < 2.42) {
        // Clear poised dive-lock hover overhead!
        const e = smoothstep((t - 2.02) / 0.40);
        pose.wingFlap = Math.sin(t * 18) * 0.45;
        pose.wingSpread = 1.05;
        pose.torsoX = lerp(0.22, -0.18, e);
        pose.rShX = lerp(-1.82, -2.25, e);
        pose.swX = lerp(0.28, -0.10, e);
      } else if (t <= 3.00) {
        // Swept-back spear meteor dive!
        const e = smoothstep((t - 2.42) / 0.58);
        pose.wingFlap = -0.45;
        pose.wingSpread = 0.4;
        pose.torsoX = lerp(-0.18, 0.42, e);
        pose.rShX = lerp(-2.25, -0.78, e);
        pose.swX = lerp(-0.10, 0.72, e);
      } else {
        // Heavy landing recovery kneel -> stand back up (clear punish window!)
        const e = smoothstep((t - 3.00) / 1.00);
        pose.bodyY = lerp(this.baseBodyY - 0.26, this.baseBodyY, e);
        pose.torsoX = lerp(0.42, 0.08, e);
        pose.rShX = lerp(-0.78, -0.75, e);
        pose.swX = 0.72;
        pose.wingFlap = Math.sin(t * 5) * 0.15;
      }
    } else if (this.currentAttack === 'SPEAR_COMBO') {
      if (t < 0.68) {
        this._poseThrustLunge(pose, t, 0.46, 0.68, 0.50);
        pose.wingSpread = 0.55;
      } else if (t < 1.32) {
        // Hit 2: Sweeping 360° Storm-Dragoon Lance Spin flowing seamlessly out of Hit 1's thrust!
        const lt = t - 0.68;
        if (lt < 0.30) {
          const e = smoothstep(lt / 0.30);
          pose.bodyY = lerp(this.baseBodyY - 0.22, this.baseBodyY + 0.08, e);
          pose.bodyZ = -0.16 * e;
          pose.torsoY = lerp(0.32, -0.35, e);
          pose.torsoX = lerp(0.28, 0.22, e);
          pose.leftLegX = -0.68 * (1 - e);
          pose.rightLegX = 0.74 * (1 - e);
          pose.rShX = lerp(-1.10, -0.84, e);
          pose.rShZ = lerp(0.12, -0.82, e);
          pose.swX = lerp(1.08, 1.24, e);
          pose.lShX = lerp(-0.15, -1.45, e);
          pose.lShZ = lerp(0.78, 0.85, e);
        } else if (lt <= 0.54) {
          const p = (lt - 0.30) / 0.24;
          const e = smoothstep(p);
          pose.bodyY = this.baseBodyY + 0.08 * (1 - p);
          pose.bodyYRot = e * Math.PI * 2.26;
          pose.bodyZ = lerp(-0.16, 0.22, e);
          pose.torsoY = -0.35;
          pose.torsoX = 0.22;
          pose.leftLegX = -0.42 * Math.sin(p * Math.PI);
          pose.rightLegX = 0.46 * Math.sin(p * Math.PI);
          pose.rShX = -0.84;
          pose.rShZ = -0.82;
          pose.swX = 1.24;
          pose.lShX = -1.45;
          pose.lShZ = 0.85;
        } else {
          const e = smoothstep((lt - 0.54) / 0.10);
          pose.bodyY = this.baseBodyY;
          pose.bodyYRot = Math.PI * 0.26 * (1 - e);
          pose.bodyZ = 0.22 * (1 - e);
          pose.torsoY = -0.35 * (1 - e);
          pose.torsoX = 0.22 * (1 - e);
          pose.rShX = lerp(-0.84, -0.42, e);
          pose.rShZ = lerp(-0.82, -0.18, e);
          pose.swX = lerp(1.24, 0.30, e);
          pose.lShX = lerp(-1.45, -0.35, e);
          pose.lShZ = lerp(0.85, 0.25, e);
        }
        pose.wingSpread = 1.10;
      } else {
        this._poseThrustLunge(pose, t - 1.32, 0.22, 0.50, 0.64);
        pose.wingSpread = 0.72;
      }
      pose.wingFlap = Math.sin(t * 13) * 0.30;
    } else if (this.currentAttack === 'THUNDER_DIVE') {
      this._posePlungeGround(pose, t, 0.88, 1.12, 0.86);
      pose.wingFlap = t < 1.08 ? Math.sin(t * 18) * 0.65 : 0.1;
      pose.wingSpread = t < 1.08 ? 0.95 : 0.25;
    } else if (this.currentAttack === 'STORM_PILLARS') {
      this._posePlungeGround(pose, t, 0.56, 0.80, 0.86);
    } else if (this.currentAttack === 'STORM_BOLT_WAVE') {
      this._poseThrustLunge(pose, t, 0.54, 0.80, 0.64);
    } else if (this.currentAttack === 'LIGHTNING_SKEWER') {
      if (t < 0.84) this._poseThrustLunge(pose, t, 0.48, 0.76, 0.08);
      else this._poseThrustLunge(pose, t - 0.84, 0.22, 0.52, 0.66);
      pose.wingSpread = 0.88;
      pose.wingFlap = -0.45;
    } else if (this.currentAttack === 'WING_GALE_SLAM') {
      if (t < 0.54) {
        // Clear wing-raise gather telegraph before blasting!
        const e = smoothstep(t / 0.54);
        pose.bodyY = lerp(this.baseBodyY, this.baseBodyY + 0.28, e);
        pose.torsoX = lerp(0, -0.30, e);
        pose.leftLegX = 0.35 * e;
        pose.rightLegX = 0.48 * e;
        pose.wingSpread = lerp(0.25, 1.38, e);
        pose.wingFlap = lerp(0, 0.96, e);
      } else if (t < 0.76) {
        // Crisp violent wing downstroke right into the 0.76s gale detonation!
        const e = smoothstep((t - 0.54) / 0.22);
        pose.bodyY = lerp(this.baseBodyY + 0.28, this.baseBodyY + 0.06, e);
        pose.torsoX = lerp(-0.30, 0.14, e);
        pose.leftLegX = lerp(0.35, 0.12, e);
        pose.rightLegX = lerp(0.48, 0.18, e);
        pose.wingSpread = lerp(1.38, 1.10, e);
        pose.wingFlap = lerp(0.96, -0.58, e);
      } else if (t < 0.84) {
        // Smooth C0 recoil bridge into the soaring hop slam
        const e = smoothstep((t - 0.76) / 0.08);
        pose.bodyY = lerp(this.baseBodyY + 0.06, this.baseBodyY + 0.10, e);
        pose.torsoX = lerp(0.14, 0.06, e);
        pose.leftLegX = lerp(0.12, 0.08, e);
        pose.rightLegX = lerp(0.18, 0.12, e);
        pose.wingSpread = lerp(1.10, 1.02, e);
        pose.wingFlap = lerp(-0.58, 0, e);
      } else {
        const lt = t - 0.84;
        this._poseOverheadSlam(pose, lt, 0.60, 0.88, 0.72);
        if (lt < 0.30) {
          const rem = 1 - smoothstep(lt / 0.30);
          pose.bodyY += 0.10 * rem;
          pose.torsoX += 0.06 * rem;
          pose.leftLegX += 0.08 * rem;
          pose.rightLegX += 0.12 * rem;
        }
        pose.wingSpread = lt < 0.60 ? 1.02 : lerp(1.02, 0.25, smoothstep((lt - 0.60) / 0.50));
        pose.wingFlap =
          lt < 0.60
            ? Math.sin(lt * 16) * 0.58
            : lerp(Math.sin(0.60 * 16) * 0.58, 0.1, smoothstep((lt - 0.60) / 0.30));
      }
    }
  }
}
