import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';
import { BaseBossController, lerpAngle, smoothstep, lerp } from './base_boss.js';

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
      maxPoise: 135,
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
    this.ascensionCooldown = 0;
    this.spearRainCooldown = 0;
  }

  _onReset() {
    this.ascensionCooldown = 2.0;
    this.spearRainCooldown = 1.5;
  }

  _afterStateUpdate(dt) {
    if (this.ascensionCooldown > 0) this.ascensionCooldown = Math.max(0, this.ascensionCooldown - dt);
    if (this.spearRainCooldown > 0) this.spearRainCooldown = Math.max(0, this.spearRainCooldown - dt);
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
    const canAscend = this.ascensionCooldown <= 0;
    const canSpearRain = this.spearRainCooldown <= 0;
    const roll = Math.random();
    if (dist > 6.2) {
      if (roll < 0.28 && canAscend) this.currentAttack = 'SERAPH_ASCENSION';
      else if (roll < 0.56) this.currentAttack = 'SERAPH_SWOOP_CLEAVE';
      else if (roll < 0.76 && canSpearRain) this.currentAttack = 'JUDGMENT_SPEAR_RAIN';
      else if (roll < 0.88) this.currentAttack = 'HOLY_WAVE';
      else this.currentAttack = 'RADIANT_THRUST';
    } else if (roll < 0.26) {
      this.currentAttack = 'HALBERD_JUDGMENT';
    } else if (roll < 0.46) {
      this.currentAttack = 'SERAPH_SWOOP_CLEAVE';
    } else if (roll < 0.60 && canSpearRain) {
      this.currentAttack = 'JUDGMENT_SPEAR_RAIN';
    } else if (roll < 0.72 && canAscend) {
      this.currentAttack = 'SERAPH_ASCENSION';
    } else if (roll < 0.85) {
      this.currentAttack = 'RADIANT_THRUST';
    } else if (roll < 0.93) {
      this.currentAttack = 'DAWN_WRATH';
    } else {
      this.currentAttack = 'HOLY_WAVE';
    }
    if (this.currentAttack === 'SERAPH_ASCENSION') this.ascensionCooldown = 8.5;
    if (this.currentAttack === 'JUDGMENT_SPEAR_RAIN') this.spearRainCooldown = 6.5;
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
      // 0.68->2.15s: Hovers radiantly above sanctum, summoning Judgment Pillars (0.95s -> erupts 1.27s) + fair-spaced Sky Holy Lance -> Wave (1.88s)
      // 2.15->2.65s: Swoops smoothly down into a radiant landing!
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
      } else if (t < 2.15) {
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
        if (!this.swingFlags.skyWave && t >= 1.88) {
          this.swingFlags.skyWave = true;
          this.sound.playBossSwing(true, true);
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
      } else if (t <= 2.65) {
        const e = smoothstep((t - 2.15) / 0.50);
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
      if (t >= 3.58) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = this.phase >= 3 ? 1.08 : p2 ? 1.22 : 1.45;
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
        this.sound.playBossSwing(true, true);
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
      if (t >= 2.12) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.02 : 1.28;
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
        this.pos.y = Math.sin(((t - 0.48) / 0.36) * Math.PI) * 0.72;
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
      // Plants halberd upright and calls down 3 fair-cadence (0.78s interval > 0.56s roll!) Golden Sky Lances!
      this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7);
      if (t < 0.54 && t >= 0.16) this._showParryGlint((t - 0.16) / 0.38, true);
      const strikes = [
        { warn: 0.40, hit: 0.84, key: '1' },
        { warn: 1.18, hit: 1.62, key: '2' },
        { warn: 1.96, hit: 2.40, key: '3' },
      ];
      for (const st of strikes) {
        if (!this.swingFlags['w' + st.key] && t >= st.warn) {
          this.swingFlags['w' + st.key] = true;
          const tgt = new THREE.Vector3(player.pos.x, 0.1, player.pos.z);
          this.swingFlags['pos' + st.key] = tgt;
          this.vfx.spawnRing(tgt, { color: 0xffe488, startScale: 2.8, endScale: 0.4, life: 0.46 });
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
      if (t >= 3.62) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 1.10 : 1.38;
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
      if (t < 2.15) {
        pose.torsoX = -0.14;
        pose.rShX = -2.05;
        pose.rShZ = -0.45;
        pose.swX = -0.18;
        pose.lShX = -1.35;
        pose.lShZ = 0.78;
        pose.leftLegX = 0.22;
        pose.rightLegX = 0.34;
      } else {
        const e = smoothstep((t - 2.15) / 0.90);
        pose.torsoX = lerp(-0.14, 0, e);
        pose.rShX = lerp(-2.05, -0.62, e);
        pose.rShZ = lerp(-0.45, -0.32, e);
        pose.swX = lerp(-0.18, -0.45, e);
        pose.lShX = lerp(-1.35, -0.22, e);
        pose.lShZ = lerp(0.78, 0.42, e);
      }
    } else if (this.currentAttack === 'HALBERD_JUDGMENT') {
      if (t < 0.74) {
        this._poseSlash1(pose, t, 0.50, 0.74, 0.50, 0.50);
        pose.wingSpread = 0.70;
      } else if (t < 1.42) {
        // Hit 2: Graceful 360° Angelic Reverse Halberd Pirouette flowing seamlessly out of Hit 1's follow-through!
        const lt = t - 0.74;
        if (lt < 0.34) {
          const e = smoothstep(lt / 0.34);
          pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY + 0.16, e);
          pose.bodyZ = lerp(0.14, -0.18, e);
          pose.torsoY = lerp(0.82, 0.32, e);
          pose.torsoX = lerp(0.24, 0.18, e);
          pose.leftLegX = 0.46 * (1 - e);
          pose.rightLegX = -0.44 * (1 - e);
          pose.rShX = lerp(-0.68, -0.86, e);
          pose.rShZ = lerp(0.56, -0.78, e);
          pose.swX = lerp(0.92, 1.24, e);
          pose.swZ = -0.32 * (1 - e);
          pose.lShX = lerp(-0.18, -1.78, e);
          pose.lShZ = lerp(0.65, 0.82, e);
        } else if (lt <= 0.58) {
          const p = (lt - 0.34) / 0.24;
          const e = smoothstep(p);
          pose.bodyY = this.baseBodyY + 0.16 * (1 - p * 0.5);
          pose.bodyYRot = e * Math.PI * 2.24;
          pose.bodyZ = lerp(-0.18, 0.18, e);
          pose.torsoY = 0.32;
          pose.torsoX = 0.18;
          pose.leftLegX = -0.42 * Math.sin(p * Math.PI);
          pose.rightLegX = 0.48 * Math.sin(p * Math.PI);
          pose.rShX = -0.86;
          pose.rShZ = -0.78;
          pose.swX = 1.24;
          pose.lShX = -1.78;
          pose.lShZ = 0.82;
        } else {
          const e = smoothstep((lt - 0.58) / 0.10);
          pose.bodyY = lerp(this.baseBodyY + 0.08, this.baseBodyY, e);
          pose.bodyYRot = Math.PI * 0.24 * (1 - e);
          pose.bodyZ = 0.18 * (1 - e);
          pose.torsoY = 0.32 * (1 - e);
          pose.torsoX = 0.18 * (1 - e);
          pose.rShX = lerp(-0.86, -0.42, e);
          pose.rShZ = lerp(-0.78, -0.18, e);
          pose.swX = lerp(1.24, 0.30, e);
          pose.lShX = lerp(-1.78, -0.35, e);
          pose.lShZ = lerp(0.82, 0.25, e);
        }
        pose.wingSpread = 1.15;
        pose.wingFlap = Math.sin(t * 14) * 0.42;
      } else {
        const lt3 = t - 1.42;
        this._poseOverheadSlam(pose, lt3, 0.30, 0.56, 0.64);
        if (lt3 < 0.30) {
          pose.bodyY += 0.22 * smoothstep(lt3 / 0.30);
        } else if (lt3 < 0.56) {
          pose.bodyY += 0.22 * (1 - smoothstep((lt3 - 0.30) / 0.26));
        }
        pose.wingSpread = 0.95;
        pose.wingFlap = lt3 < 0.56 ? Math.sin(t * 15) * 0.45 : 0.12;
      }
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
        if (t < 0.48) {
          pose.bodyZ = -0.18 * smoothstep(t / 0.48);
        } else {
          // Aerodynamic low Valkyrie swoop-dive: glide above floor while angling halberd cleanly through chest height!
          const p = (t - 0.48) / 0.36;
          const swoop = Math.sin(p * Math.PI);
          pose.bodyZ = lerp(-0.18, 0.24, smoothstep(p));
          pose.torsoX += 0.16 * swoop;
          pose.rShX += 0.12 * swoop;
          pose.swX += 0.18 * swoop;
        }
      } else if (t < 1.12) {
        // Bank smoothly into reverse Valkyrie backhand coil at chest height!
        const e = smoothstep((t - 0.84) / 0.28);
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY - 0.04, e);
        pose.bodyZ = lerp(0.24, -0.22, e);
        pose.torsoY = lerp(0.82, 1.02, e);
        pose.torsoX = lerp(0.24, 0.22, e);
        pose.leftLegX = lerp(0.46, -0.38, e);
        pose.rightLegX = lerp(-0.44, 0.42, e);
        pose.rShX = lerp(-0.68, -0.64, e);
        pose.rShZ = lerp(0.56, 0.78, e);
        pose.swX = lerp(0.92, 0.96, e);
        pose.swZ = lerp(-0.32, -0.18, e);
        pose.lShX = lerp(-0.18, -1.45, e);
        pose.lShZ = lerp(0.65, 0.82, e);
      } else if (t <= 1.38) {
        // Hit 2: Sweeping reverse rising golden backhand cleave cleanly through chest height!
        const e = smoothstep((t - 1.12) / 0.26);
        pose.bodyY = lerp(this.baseBodyY - 0.04, this.baseBodyY - 0.14, e);
        pose.bodyZ = lerp(-0.22, 0.22, e);
        pose.torsoY = lerp(1.02, -0.88, e);
        pose.torsoX = lerp(0.22, 0.14, e);
        pose.leftLegX = lerp(-0.38, 0.44, e);
        pose.rightLegX = lerp(0.42, -0.42, e);
        pose.rShX = lerp(-0.64, -0.86, e);
        pose.rShZ = lerp(0.78, -0.76, e);
        pose.swX = lerp(0.96, 1.02, e);
        pose.swZ = lerp(-0.18, 0.24, e);
        pose.lShX = lerp(-1.45, -0.45, e);
        pose.lShZ = 0.82;
      } else {
        const e = smoothstep((t - 1.38) / 0.64);
        pose.bodyY = lerp(this.baseBodyY - 0.14, this.baseBodyY, e);
        pose.bodyZ = 0.22 * (1 - e);
        pose.torsoY = -0.88 * (1 - e);
        pose.torsoX = 0.14 * (1 - e);
        pose.leftLegX = 0.44 * (1 - e);
        pose.rightLegX = -0.42 * (1 - e);
        pose.rShX = lerp(-0.86, -0.62, e);
        pose.rShZ = lerp(-0.76, -0.32, e);
        pose.swX = lerp(1.02, -0.45, e);
        pose.swZ = 0.24 * (1 - e);
        pose.lShX = lerp(-0.45, -0.22, e);
        pose.lShZ = lerp(0.82, 0.42, e);
      }
      pose.wingSpread = 1.08;
      pose.wingFlap = Math.sin(t * 14) * 0.48;
    } else if (this.currentAttack === 'JUDGMENT_SPEAR_RAIN') {
      const e = t < 0.54 ? smoothstep(t / 0.54) : t > 2.52 ? 1 - smoothstep((t - 2.52) / 0.60) : 1;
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
