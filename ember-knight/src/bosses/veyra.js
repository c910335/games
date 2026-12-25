import * as THREE from 'three';
import { ARENA_RADIUS } from '../arena.js';
import { BaseBossController, lerpAngle, smoothstep } from './base_boss.js';

/**
 * Boss #2 AI & State Machine: Veyra, Pale Duelist of the Moon (蒼白劍姬・薇拉).
 * Agile twin-blade fencer wielding a long silver Rapier + curved Moonlit Dagger.
 * Phase 1: Rhythmic 3-hit fencing flurry, sidestep mist-feint lunge, delayed cross-blade rend, blossom crystal ring.
 * Phase 2 (<55% HP): Pale Moon Awakening — frostbite infusion, moonlight crescent waves, cyan afterimage dashes.
 */
export class VeyraController extends BaseBossController {
  constructor(rig, vfx, sound, trail) {
    super(rig, vfx, sound, trail, {
      maxHp: 1550,
      maxPoise: 115,
      poiseDecayDelayDur: 4.0,
      poiseDecayRate: 13,
      p2Threshold: 0.55,
      phaseScales: [1.0, 1.06],
      moveSpeedP1: 4.4,
      moveSpeedP2: 5.2,
      strafeSpeed: 3.4,
      strafeSpeedMid: 3.6,
      neutralFwdCreep: 0.5,
      closeBackpedalSpeed: 1.1,
      preferredClose: 2.2,
      preferredFar: 4.6,
      yawTurnSpeed: 8.5,
      walkRateFar: 9.5,
      walkRateClose: 7.5,
      walkRateMid: 8.0,
      strafeTimerBase: 1.1,
      strafeTimerRand: 1.2,
      initialAttackCooldown: 0.95,
      staggerParryDur: 2.40,
      staggerPoiseDur: 2.10,
      criticalRecoverDur: 1.22,
      flinchDur: 0.40,
      flinchKnockback: 3.6,
      baseBodyY: 1.30,
      kneelBodyY: 0.94,
      baseCapeX: 0.22,
      capeWalkScale: 0.42,
      legSwingAmp: 0.45,
      p1TrailColor: 0xdbf0ff,
      p1TrailAlpha: 0.44,
      p2TrailColor: 0x7be0ff,
      p2TrailAlpha: 0.66,
      p2BurstColor: 0x70dcff,
      p2BurstDamage: 190,
      p2BurstStamina: 40,
      p2BurstKnockback: 4.2,
      p2BurstShake: 0.58,
      parrySparkColor: 0xe6f8ff,
      staggerRingColor: 0xaadfff,
      deathColor: 0xe4f5ff,
      deathColorAlt: 0x7ed8ff,
      flinchMode: 'light',
      maxConsecutiveFlinches: 2,
      fireP2: false,
      maxHitYBase: 2.35,
    });
  }

  _onReset() {
    this.dashDir = 1;
  }

  _isAirborneLeap() {
    return this.state === 'ATTACK' && this.currentAttack === 'BACKFLIP_DART';
  }

  _hasCurrentHyperArmor() {
    return (
      this.currentAttack === 'SIDESTEP_FEINT' ||
      this.currentAttack === 'DELAYED_CROSS_REND' ||
      this.currentAttack === 'BLOSSOM_NOVA' ||
      this.currentAttack === 'MOONBEAM_ARC' ||
      this.currentAttack === 'BACKFLIP_DART'
    );
  }

  _onFlinchEscape() {
    this.state = 'ATTACK';
    this.currentAttack = 'SIDESTEP_FEINT';
    this.attackTimer = 0;
    this.swingFlags = {};
    this.dashDir = Math.random() < 0.5 ? 1 : -1;
    return true;
  }

  _pickAttack(dist, player) {
    this.state = 'ATTACK';
    this.attackTimer = 0;
    this.swingFlags = {};
    this.dashDir = Math.random() < 0.5 ? 1 : -1;

    const p2 = this.phase === 2;
    const roll = Math.random();

    // Punish Estus healing with lightning-fast sidestep lunge or moonbeam wave!
    if (player.state === 'HEAL' && dist > 3.8) {
      this.currentAttack = p2 && roll < 0.5 ? 'MOONBEAM_ARC' : 'SIDESTEP_FEINT';
      return;
    }

    if (dist > 6.5) {
      if (p2 && roll < 0.44) this.currentAttack = 'MOONBEAM_ARC';
      else if (roll < 0.72) this.currentAttack = 'BACKFLIP_DART';
      else this.currentAttack = 'SIDESTEP_FEINT';
    } else if (dist > 3.8) {
      if (roll < 0.28) this.currentAttack = 'SIDESTEP_FEINT';
      else if (roll < 0.50) this.currentAttack = 'DELAYED_CROSS_REND';
      else if (roll < 0.72) this.currentAttack = 'CRESCENT_WALTZ';
      else if (p2 && roll < 0.88) this.currentAttack = 'MOONBEAM_ARC';
      else this.currentAttack = 'RAPIER_FLURRY';
    } else {
      if (roll < 0.24) this.currentAttack = 'RAPIER_FLURRY';
      else if (roll < 0.44) this.currentAttack = 'CRESCENT_WALTZ';
      else if (roll < 0.62) this.currentAttack = 'DELAYED_CROSS_REND';
      else if (roll < 0.76) this.currentAttack = 'SIDESTEP_FEINT';
      else if (roll < 0.89) this.currentAttack = 'BACKFLIP_DART';
      else this.currentAttack = 'BLOSSOM_NOVA';
    }
  }

  _updateAttack(dt, player, dist, targetYaw, callbacks) {
    this.attackTimer += dt;
    const t = this.attackTimer;
    const p2 = this.phase === 2;
    const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    let trail = false;

    // 1. RAPIER_FLURRY — Graceful rhythmic fencing combo (3 hits)
    if (this.currentAttack === 'RAPIER_FLURRY') {
      // Hit 1: Swift right-hand diagonal rapier slash (0.46 -> 0.66s)
      if (t < 0.42) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.28 && t < 0.52) this._showParryGlint((t - 0.28) / 0.24);
      if (t >= 0.46 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(false, p2);
      }
      if (t >= 0.46 && t <= 0.66) {
        trail = true;
        this.pos.addScaledVector(fwd, 4.8 * dt);
        if (t >= 0.49 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.84, damage: p2 ? 155 : 130, staminaDrain: 24, parryable: true, knockback: 2.0, frost: p2 ? 22 : 0 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }

      // Hit 2: Reverse offhand Moonlit Dagger cross-cut (0.94 -> 1.14s)
      if (t > 0.68 && t < 0.90) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.78 && t < 1.00) this._showParryGlint((t - 0.78) / 0.22);
      if (t >= 0.94 && !this.swingFlags.s2) {
        this.swingFlags.s2 = true;
        this.sound.playBossSwing(false, false);
      }
      if (t >= 0.94 && t <= 1.14) {
        this.pos.addScaledVector(fwd, 5.2 * dt);
        if (t >= 0.97 && !this.swingFlags.h2) {
          if (this._tryBladeSegmentHit(player, { useDagger: true, radius: 0.86, damage: p2 ? 145 : 120, staminaDrain: 22, parryable: true, knockback: 2.0, frost: p2 ? 22 : 0 }, callbacks, dt)) {
            this.swingFlags.h2 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }

      // Hit 3: Stepping horizontal chest-height rapier thrust (1.50 -> 1.76s)
      if (t > 1.16 && t < 1.46) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 11);
      if (t >= 1.32 && t < 1.58) this._showParryGlint((t - 1.32) / 0.26);
      if (t >= 1.50 && !this.swingFlags.s3) {
        this.swingFlags.s3 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 1.50 && t <= 1.76) {
        trail = true;
        this.pos.addScaledVector(fwd, 13.5 * dt);
        if (t >= 1.55 && !this.swingFlags.h3) {
          if (this._tryBladeSegmentHit(player, { radius: 0.64, damage: p2 ? 210 : 175, staminaDrain: 32, parryable: true, knockback: 2.8, frost: p2 ? 30 : 0 }, callbacks, dt)) {
            this.swingFlags.h3 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }

      if (t >= 2.38) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.55 : 0.78;
      }
    }

    // 2. SIDESTEP_FEINT — Pale-mist lateral glide -> coiled poise -> lightning horizontal rapier lunge!
    else if (this.currentAttack === 'SIDESTEP_FEINT') {
      if (t < 0.40) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 14);
        const glideSpeed = p2 ? 12.8 : 11.0;
        this.pos.addScaledVector(right, this.dashDir * glideSpeed * dt);
        if (!this.swingFlags.dashSfx) {
          this.swingFlags.dashSfx = true;
          this.sound.playRoll();
        }
        if (Math.random() < 0.72) {
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 1.0, 0)), {
            count: 2,
            color: p2 ? 0x7be4ff : 0xd9eeff,
            speed: 1.6,
            life: 0.30,
            gravity: 0,
            size: 0.85,
            upBias: 0.3,
          });
        }
      } else if (t < 0.84) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 12);
        if (t >= 0.56) this._showParryGlint((t - 0.56) / 0.28);
      } else if (t <= 1.14) {
        trail = true;
        if (!this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, p2);
        }
        this.pos.addScaledVector(fwd, (p2 ? 20.5 : 18.0) * dt);
        if (t >= 0.89 && !this.swingFlags.h1) {
          if (this._tryBladeSegmentHit(player, { radius: 0.62, damage: p2 ? 225 : 190, staminaDrain: 34, parryable: true, knockback: 3.0, frost: p2 ? 32 : 0 }, callbacks, dt)) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.78) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.55 : 0.78;
      }
    }

    // 3. DELAYED_CROSS_REND — X-crossed twin blades delayed feint -> wide scissor cleave!
    else if (this.currentAttack === 'DELAYED_CROSS_REND') {
      if (t < 0.80) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8);
      if (t >= 0.66 && t < 0.94) this._showParryGlint((t - 0.66) / 0.28);
      if (t >= 0.86 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, p2);
      }
      if (t >= 0.86 && t <= 1.12) {
        trail = true;
        this.pos.addScaledVector(fwd, 10.5 * dt);
        if (t >= 0.90 && !this.swingFlags.h1) {
          const hitR = this._tryBladeSegmentHit(player, { radius: 0.88, damage: p2 ? 245 : 210, staminaDrain: 38, parryable: true, knockback: 3.2, frost: p2 ? 34 : 0 }, callbacks, dt);
          const hitL = !hitR && this._tryBladeSegmentHit(player, { useDagger: true, radius: 0.88, damage: p2 ? 245 : 210, staminaDrain: 38, parryable: true, knockback: 3.2, frost: p2 ? 34 : 0 }, callbacks, dt);
          if (hitR || hitL) {
            this.swingFlags.h1 = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
      }
      if (t >= 1.88) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.6 : 0.82;
      }
    }

    // 4. BLOSSOM_NOVA — Unparryable (red glint!) graceful hop-back + plunging rapier blooming a 360° Moonlit Crystal Spire Ring!
    else if (this.currentAttack === 'BLOSSOM_NOVA') {
      if (t < 0.44) {
        this.yaw = lerpAngle(this.yaw, targetYaw, dt * 9);
        if (dist < 3.0) {
          this.pos.addScaledVector(fwd, -3.2 * dt);
        }
        if (t >= 0.16) this._showParryGlint((t - 0.16) / 0.28, true);
      } else if (t < 0.72) {
        if (t < 0.58) this._showParryGlint(1.0, true);
        if (!this.swingFlags.s1 && t >= 0.52) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, true);
        }
        if (!this.swingFlags.bloom && t >= 0.62) {
          this.swingFlags.bloom = true;
          this.vfx.spawnFlameWall(this.pos, fwd, {
            phase2: p2,
            damage: p2 ? 240 : 205,
            frost: p2 ? 34 : 0,
            arenaRadius: ARENA_RADIUS - 0.9,
            ringMode: true,
            arcRadius: 2.95,
            fissureColor: p2 ? 0x9b6bff : 0xc052ff,
            outerColor: p2 ? 0x6ecbff : 0xb35eff,
            innerColor: 0xecfbff,
            lightColor: p2 ? 0x70d8ff : 0xb566ff,
          });
          callbacks.onCameraShake(0.28);
        }
      }
      if (t >= 2.02) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.98 : 1.24;
      }
    }

    // 5. MOONBEAM_ARC (Phase 2) — Wide sweeping crescent slash launching a blazing silver-cyan Moonlight Wave!
    else if (this.currentAttack === 'MOONBEAM_ARC') {
      if (t < 0.52) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 10);
      if (t >= 0.36 && t < 0.62) this._showParryGlint((t - 0.36) / 0.26);
      if (t >= 0.56 && !this.swingFlags.s1) {
        this.swingFlags.s1 = true;
        this.sound.playBossSwing(true, true);
      }
      if (t >= 0.56 && t <= 0.80) {
        trail = true;
        const volley = (this.swingFlags.volley ??= { hit: false });
        if (t >= 0.59 && !volley.hit) {
          if (this._tryBladeSegmentHit(player, { radius: 0.86, damage: 200, staminaDrain: 34, parryable: true, knockback: 2.0, frost: 30 }, callbacks, dt)) {
            volley.hit = true;
            if (this.state !== 'ATTACK') return false;
          }
        }
        if (!this.swingFlags.wave && t >= 0.73) {
          this.swingFlags.wave = true;
          const spawnPos = this.pos.clone().addScaledVector(fwd, 2.0);
          this.vfx.spawnFireWave(spawnPos, fwd, 195, {
            outerColor: 0x5cc8ff,
            innerColor: 0xf0fbff,
            sparkColor: 0x8be4ff,
            speed: 16.0,
            frost: 30,
            volley,
          });
        }
      }
      if (t >= 1.48) {
        this.state = 'NEUTRAL';
        this.attackCooldown = 0.62;
      }
    }

    // 6. CRESCENT_WALTZ — Balletic 3-Pirouette Ice-Moon Waltz + deep arabesque lunge!
    else if (this.currentAttack === 'CRESCENT_WALTZ') {
      const cuts = [
        { s: 0.44, e: 0.62, key: '1', dagger: false, dmg: p2 ? 140 : 115, spd: 6.8, kb: 1.2 },
        { s: 0.78, e: 0.96, key: '2', dagger: true, dmg: p2 ? 140 : 115, spd: 7.4, kb: 1.2 },
        { s: 1.12, e: 1.32, key: '3', dagger: false, dmg: p2 ? 160 : 135, spd: 8.2, kb: 1.4 },
        { s: 1.60, e: 1.86, key: '4', dagger: false, dmg: p2 ? 235 : 195, spd: 13.0, kb: 3.2 },
      ];
      if (t >= 0.22 && t <= 1.36 && Math.random() < 0.72) {
        const bladeTip = new THREE.Vector3();
        (t >= 0.62 && t < 0.98 ? this.rig.daggerTip : this.rig.swordTip).getWorldPosition(bladeTip);
        this.vfx.spawnBurst(bladeTip, {
          count: 1,
          color: p2 ? 0x7ce6ff : 0xe4f4ff,
          speed: 1.8,
          life: 0.34,
          gravity: -1.4,
          size: 0.72,
          upBias: 0.5,
        });
      }
      for (const c of cuts) {
        if (t > c.s - 0.24 && t < c.s - 0.02) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 12);
        if (t >= c.s - 0.18 && t < c.s + 0.06) this._showParryGlint((t - (c.s - 0.18)) / 0.24);
        if (t >= c.s && !this.swingFlags['s' + c.key]) {
          this.swingFlags['s' + c.key] = true;
          this.sound.playBossSwing(c.key === '4', p2);
        }
        if (t >= c.s && t <= c.e) {
          trail = !c.dagger;
          this.pos.addScaledVector(fwd, c.spd * dt);
          if (t >= c.s + 0.03 && !this.swingFlags['h' + c.key]) {
            if (
              this._tryBladeSegmentHit(
                player,
                {
                  useDagger: c.dagger,
                  radius: 0.96,
                  damage: c.dmg,
                  staminaDrain: 24,
                  parryable: true,
                  knockback: c.kb,
                  frost: p2 ? (c.key === '4' ? 30 : 20) : 0,
                },
                callbacks,
                dt
              )
            ) {
              this.swingFlags['h' + c.key] = true;
              if (this.state !== 'ATTACK') return false;
            }
          }
        }
      }
      if (t >= 2.84) {
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.95 : 1.22;
      }
    }

    // 7. BACKFLIP_DART — Acrobat backflip vault firing two staggered aimed silver-cyan crescent moon blades!
    else if (this.currentAttack === 'BACKFLIP_DART') {
      this.yaw = lerpAngle(this.yaw, targetYaw, dt * 12);
      if (t < 0.44) {
        const p = t / 0.44;
        this.pos.y = Math.sin(p * Math.PI) * 2.35;
        if (dist < 4.8) this.pos.addScaledVector(fwd, -8.5 * dt);
        if (!this.swingFlags.flip) {
          this.swingFlags.flip = true;
          this.sound.playRoll();
          this.vfx.spawnBurst(this.pos.clone().add(new THREE.Vector3(0, 0.4, 0)), { count: 16, color: 0x9ce8ff, speed: 5.0, life: 0.38, size: 0.85 });
        }
      } else {
        this.pos.y = 0;
      }
      if (t >= 0.36 && t < 0.54) this._showParryGlint((t - 0.36) / 0.18, true);
      if (!this.swingFlags.d1 && t >= 0.54) {
        this.swingFlags.d1 = true;
        this.sound.playBossSwing(false, true);
        const aim = new THREE.Vector3().subVectors(player.pos, this.pos);
        aim.y = 0;
        if (aim.lengthSq() > 0.01) aim.normalize();
        else aim.copy(fwd);
        this.vfx.spawnFireWave(this.pos.clone().addScaledVector(aim, 1.5), aim, p2 ? 165 : 140, {
          outerColor: 0x70dcff,
          innerColor: 0xf4fcff,
          sparkColor: 0xb8f0ff,
          speed: 18.2,
          frost: p2 ? 24 : 0,
        });
      }
      if (t >= 1.06 && t < 1.24) this._showParryGlint((t - 1.06) / 0.18, true);
      if (!this.swingFlags.d2 && t >= 1.24) {
        this.swingFlags.d2 = true;
        this.sound.playBossSwing(true, true);
        const aim = new THREE.Vector3().subVectors(player.pos, this.pos);
        aim.y = 0;
        if (aim.lengthSq() > 0.01) aim.normalize();
        else aim.copy(fwd);
        this.vfx.spawnFireWave(this.pos.clone().addScaledVector(aim, 1.5), aim, p2 ? 180 : 150, {
          outerColor: 0x9b70ff,
          innerColor: 0xf4fcff,
          sparkColor: 0xc8b2ff,
          speed: 19.0,
          frost: p2 ? 24 : 0,
        });
      }
      if (t >= 2.20) {
        this.pos.y = 0;
        this.state = 'NEUTRAL';
        this.attackCooldown = p2 ? 0.85 : 1.08;
      }
    }

    return trail;
  }

  _animateNeutralPose(pose) {
    // Poised balletic fencer stance — clean gliding stride (zero side-waddle, constant bodyY = 1.30)
    pose.torsoY = -0.22;
    pose.rShX = -0.52;
    pose.rShY = 0.12;
    pose.rShZ = -0.22;
    pose.swX = 0.42;
    pose.lShX = -0.46;
    pose.lShY = -0.18;
    pose.lShZ = 0.42;
    pose.dgX = 0.36;
    pose.dgZ = 0.18;
  }

  _animateCustomPhaseTransitionPose(pose) {
    const t = this.stateTimer;
    if (t < 1.45) {
      // Cross both blades gracefully across chest gathering moonlight (0 -> 1.45s)
      const p = Math.min(1, t / 0.78);
      const e = p * p * (3 - 2 * p);
      const tremor = t > 0.72 ? Math.sin(t * 42) * 0.018 : 0;
      pose.bodyY = 1.30 - 0.22 * e;
      pose.torsoX = 0.26 * e + tremor;
      pose.torsoY = -0.22 * (1 - e);
      pose.headX = 0.22 * e;
      pose.leftLegX = -0.34 * e;
      pose.rightLegX = 0.34 * e;
      pose.rShX = -0.52 + (-1.38 - -0.52) * e;
      pose.rShY = 0.12 + (0.74 - 0.12) * e;
      pose.rShZ = -0.22;
      pose.swX = 0.42 + (1.23 - 0.42) * e;
      pose.lShX = -0.46 + (-1.38 - -0.46) * e;
      pose.lShY = -0.18 + (-0.74 - -0.18) * e;
      pose.lShZ = 0.42 + (0.28 - 0.42) * e;
      pose.dgX = 0.36 + (1.30 - 0.36) * e;
      pose.dgZ = 0.18;
    } else if (t < 2.45) {
      // Spread both moonlit blades wide in an explosive silver blossom! (1.45 -> 2.45s)
      const p = Math.min(1, (t - 1.45) / 0.54);
      const e = 1 - Math.pow(1 - p, 2.5);
      pose.bodyY = 1.08 + (1.38 - 1.08) * e;
      pose.torsoX = 0.26 + (-0.28 - 0.26) * e;
      pose.headX = 0.22 + (-0.28 - 0.22) * e;
      pose.leftLegX = -0.34 * (1 - e);
      pose.rightLegX = 0.34 * (1 - e);
      pose.rShX = -1.38 + (-1.78 - -1.38) * e;
      pose.rShY = 0.74 + (-0.98 - 0.74) * e;
      pose.rShZ = -0.22 + (-1.00 - -0.22) * e;
      pose.swX = 1.23 + (0.42 - 1.23) * e;
      pose.lShX = -1.38 + (-1.78 - -1.38) * e;
      pose.lShY = -0.74 + (0.98 - -0.74) * e;
      pose.lShZ = 0.28 + (1.10 - 0.28) * e;
      pose.dgX = 1.30 + (0.36 - 1.30) * e;
      pose.dgZ = 0.18;
    } else {
      // Smoothly settle back into Phase 2 fencing stance (2.45 -> 3.35s)
      const p = Math.min(1, (t - 2.45) / 0.90);
      const e = p * p * (3 - 2 * p);
      pose.bodyY = 1.38 + (1.30 - 1.38) * e;
      pose.torsoX = -0.28 * (1 - e);
      pose.torsoY = -0.22 * e;
      pose.headX = -0.28 * (1 - e);
      pose.leftLegX = 0;
      pose.rightLegX = 0;
      pose.rShX = -1.78 + (-0.52 - -1.78) * e;
      pose.rShY = -0.98 + (0.12 - -0.98) * e;
      pose.rShZ = -1.00 + (-0.22 - -1.00) * e;
      pose.swX = 0.42;
      pose.lShX = -1.78 + (-0.46 - -1.78) * e;
      pose.lShY = 0.98 + (-0.18 - 0.98) * e;
      pose.lShZ = 1.10 + (0.42 - 1.10) * e;
      pose.dgX = 0.36;
      pose.dgZ = 0.18;
    }
    return true;
  }

  _animateAttackPose(pose) {
    // Veyra's twin-blade neutral baseline for attack interpolation
    pose.rShX = -0.52;
    pose.rShZ = -0.22;
    pose.swX = 0.42;
    pose.lShX = -0.46;
    pose.lShZ = 0.42;
    pose.dgX = 0.36;
    pose.dgZ = 0.18;

    const t = this.attackTimer;
    if (this.currentAttack === 'RAPIER_FLURRY') {
      if (t < 0.46) {
        const p = t / 0.46;
        const e = p * (2 - p);
        const tX = -0.10 * e;
        pose.bodyY = 1.30 + 0.08 * e;
        pose.bodyZ = -0.16 * e;
        pose.torsoY = -0.22 + (-0.82 - -0.22) * e;
        pose.torsoX = tX;
        pose.leftLegX = -0.32 * e;
        pose.rightLegX = 0.36 * e;
        pose.rShX = -0.52 + (-1.88 - -0.52) * e;
        pose.rShY = 0.12 + (-0.48 - 0.12) * e;
        pose.rShZ = -0.22 + (-0.52 - -0.22) * e;
        pose.swX = 0.42 + (-(tX + pose.rShX) - 0.24 - 0.42) * e;
        pose.swZ = -0.32 * e;
        pose.lShX = -0.46 + (-1.55 - -0.46) * e;
        pose.lShY = -0.18 * (1 - e);
        pose.lShZ = 0.42 + (0.68 - 0.42) * e;
      } else if (t < 0.72) {
        const p = Math.min(1, (t - 0.46) / 0.20);
        const e = p * p * (3 - 2 * p);
        const tX = -0.10 + 0.28 * e;
        pose.bodyY = 1.38 - 0.14 * e;
        pose.bodyZ = -0.16 + 0.34 * e;
        pose.torsoY = -0.82 + 1.72 * e;
        pose.torsoX = tX;
        pose.leftLegX = -0.32 + 0.68 * e;
        pose.rightLegX = 0.36 - 0.78 * e;
        pose.capeX = 0.68;
        pose.rShX = -1.88 + 1.24 * e;
        pose.rShY = -0.48 + 1.18 * e;
        pose.rShZ = -0.52 + 0.90 * e;
        pose.swX = -(tX + pose.rShX) + (-0.24 + 0.50 * e);
        pose.swZ = -0.32 + 0.76 * e;
        pose.lShX = -1.55 + (-0.65 - -1.55) * e;
        pose.lShZ = 0.68 + 0.24 * e;
      } else if (t < 0.94) {
        const p = (t - 0.72) / 0.22;
        const e = p * (2 - p);
        const tX = 0.18 * (1 - e * 0.5);
        pose.bodyY = 1.24 + 0.14 * e;
        pose.bodyZ = 0.18 * (1 - e) - 0.14 * e;
        pose.torsoY = 0.90 + 0.22 * e;
        pose.torsoX = tX;
        pose.leftLegX = 0.36 * (1 - e) - 0.45 * e;
        pose.rightLegX = -0.42 * (1 - e) + 0.38 * e;
        pose.capeX = 0.74;
        pose.rShX = -0.64 + (-1.72 - -0.64) * e;
        pose.rShY = 0.70 * (1 - e);
        pose.rShZ = 0.38 + (-0.75 - 0.38) * e;
        pose.swX = -(tX + pose.rShX) + (0.26 - 0.22 * e);
        pose.swZ = 0.44 * (1 - e);
        pose.lShX = -0.65 + (-1.62 - -0.65) * e;
        pose.lShY = 0.65 * e;
        pose.lShZ = 0.92 - 0.18 * e;
        pose.dgX = 0.36 + (-(tX + pose.lShX) - 0.15 - 0.36) * e;
      } else if (t < 1.22) {
        const p = Math.min(1, (t - 0.94) / 0.22);
        const e = p * p * (3 - 2 * p);
        const tX = 0.09 + 0.17 * e;
        pose.bodyY = 1.38 - 0.14 * e;
        pose.bodyYRot = -e * Math.PI * 2;
        pose.bodyZ = -0.14 + 0.30 * e;
        pose.torsoY = 1.12 - 1.96 * e;
        pose.torsoX = tX;
        pose.leftLegX = -0.45 + 0.85 * e;
        pose.rightLegX = 0.38 - 0.72 * e;
        pose.capeX = 0.88;
        pose.rShX = -1.72 + (0.35 - -1.72) * e;
        pose.rShZ = -0.75 + (-0.32 - -0.75) * e;
        pose.swX = -(tX + pose.rShX) + (0.04 - 0.02 * e);
        pose.lShX = -1.62 + 1.02 * e;
        pose.lShY = 0.65 - 1.45 * e;
        pose.lShZ = 0.74 - 0.86 * e;
        pose.dgX = -(tX + pose.lShX) + (-0.15 + 0.40 * e);
      } else if (t < 1.50) {
        const p = (t - 1.22) / 0.28;
        const e = p * (2 - p);
        const tX = 0.26;
        pose.bodyY = 1.24 - 0.16 * e;
        pose.bodyZ = 0.16 * (1 - e);
        pose.torsoY = -0.84 + 0.14 * e;
        pose.torsoX = tX;
        pose.leftLegX = 0.40 + (-0.64 - 0.40) * e;
        pose.rightLegX = -0.34 + (0.68 - -0.34) * e;
        pose.rShX = 0.35 + (0.45 - 0.35) * e;
        pose.rShZ = -0.32;
        pose.swX = -(tX + pose.rShX) + (0.02 - 0.01 * e);
        pose.lShX = -0.60 + (-1.85 - -0.60) * e;
        pose.lShY = -0.80 * (1 - e);
        pose.lShZ = -0.12 + (0.78 - -0.12) * e;
        pose.dgX = 0.59 + (0.36 - 0.59) * e;
      } else if (t < 1.82) {
        const p = Math.min(1, (t - 1.50) / 0.16);
        const e = 1 - Math.pow(1 - p, 2.5);
        const tX = 0.26 + 0.14 * e;
        pose.bodyY = 1.08;
        pose.torsoY = -0.70 + 1.00 * e;
        pose.torsoX = tX;
        pose.leftLegX = -0.64 + (-0.82 - -0.64) * e;
        pose.rightLegX = 0.68 + (0.86 - 0.68) * e;
        pose.capeX = 0.85;
        pose.rShX = 0.45 + (-1.45 - 0.45) * e;
        pose.rShY = 0.18 * e;
        pose.rShZ = -0.32 + 0.26 * e;
        pose.swX = -(tX + pose.rShX) + 0.01;
        pose.lShX = -1.85 + (-1.42 - -1.85) * e;
        pose.lShZ = 0.78 + 0.30 * e;
      } else {
        const p = Math.min(1, (t - 1.82) / 0.56);
        const e = p * p * (3 - 2 * p);
        const tX = 0.40 * (1 - e);
        pose.bodyY = 1.08 + 0.22 * e;
        pose.torsoY = 0.30 * (1 - e) - 0.22 * e;
        pose.torsoX = tX;
        pose.leftLegX = -0.82 * (1 - e);
        pose.rightLegX = 0.86 * (1 - e);
        pose.rShX = -1.45 + (-0.52 - -1.45) * e;
        pose.rShY = 0.18 * (1 - e) + 0.12 * e;
        pose.rShZ = -0.06 + (-0.22 - -0.06) * e;
        pose.swX = 1.06 * (1 - e) + 0.42 * e;
        pose.lShX = -1.42 + (-0.46 - -1.42) * e;
        pose.lShY = -0.18 * e;
        pose.lShZ = 1.08 + (0.42 - 1.08) * e;
      }
    } else if (this.currentAttack === 'SIDESTEP_FEINT') {
      if (t < 0.40) {
        const p = t / 0.40;
        const e = p * (2 - p);
        const tX = 0.26 * e;
        pose.bodyY = 1.30 - 0.22 * e;
        pose.torsoZ = -this.dashDir * 0.24 * e;
        pose.torsoY = -0.22 + (-0.55 - -0.22) * e;
        pose.torsoX = tX;
        pose.rShX = -0.52 + (0.42 - -0.52) * e;
        pose.rShY = 0.12 * (1 - e);
        pose.swX = 0.42 + (-(tX + pose.rShX) + 0.03 - 0.42) * e;
        pose.lShY = -0.18 * (1 - e);
        pose.lShZ = 0.42 + (0.80 - 0.42) * e;
      } else if (t < 0.84) {
        const p = (t - 0.40) / 0.44;
        const e = p * (2 - p);
        const tX = 0.26;
        pose.bodyY = 1.08;
        pose.torsoZ = -this.dashDir * 0.24 * (1 - e);
        pose.torsoY = -0.55 - 0.20 * e;
        pose.torsoX = tX;
        pose.rShX = 0.42 + 0.08 * e;
        pose.rShZ = -0.22 - 0.12 * e;
        pose.swX = -(tX + pose.rShX) + 0.02;
        pose.lShZ = 0.80;
      } else if (t < 1.22) {
        const p = Math.min(1, (t - 0.84) / 0.14);
        const e = 1 - Math.pow(1 - p, 2.6);
        const tX = 0.26 + 0.16 * e;
        pose.bodyY = 1.08;
        pose.torsoY = -0.75 + 1.05 * e;
        pose.torsoX = tX;
        pose.rShX = 0.50 + (-1.48 - 0.50) * e;
        pose.rShY = 0.18 * e;
        pose.rShZ = -0.34 + 0.28 * e;
        pose.swX = -(tX + pose.rShX) + 0.01;
        pose.lShZ = 0.80 + 0.15 * e;
      } else {
        const p = Math.min(1, (t - 1.22) / 0.56);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.08 + 0.22 * e;
        pose.torsoY = 0.30 * (1 - e) - 0.22 * e;
        pose.torsoX = 0.42 * (1 - e);
        pose.rShX = -1.48 + (-0.52 - -1.48) * e;
        pose.rShY = 0.18 * (1 - e) + 0.12 * e;
        pose.rShZ = -0.06 + (-0.22 - -0.06) * e;
        pose.swX = 1.07 * (1 - e) + 0.42 * e;
        pose.lShY = -0.18 * e;
        pose.lShZ = 0.95 + (0.42 - 0.95) * e;
      }
    } else if (this.currentAttack === 'DELAYED_CROSS_REND') {
      if (t < 0.86) {
        const p = Math.min(1, t / 0.42);
        const e = p * p * (3 - 2 * p);
        const tremor = t > 0.46 ? Math.sin(t * 32) * 0.015 : 0;
        const tX = 0.14 * e + tremor;
        pose.bodyY = 1.30 - 0.14 * e;
        pose.torsoX = tX;
        pose.torsoY = -0.22 * (1 - e);
        pose.rShX = -0.52 + (-1.42 - -0.52) * e;
        pose.rShY = 0.12 + (0.88 - 0.12) * e;
        pose.rShZ = -0.22 + (0.24 - -0.22) * e;
        pose.swX = 0.42 + (-(tX + pose.rShX) + 0.05 - 0.42) * e;
        pose.lShX = -0.46 + (-1.42 - -0.46) * e;
        pose.lShY = -0.18 + (-0.88 - -0.18) * e;
        pose.lShZ = 0.42 + (-0.14 - 0.42) * e;
        pose.dgX = 0.36 + (-(tX + pose.lShX) + 0.05 - 0.36) * e;
      } else if (t < 1.24) {
        const p = Math.min(1, (t - 0.86) / 0.20);
        const e = 1 - Math.pow(1 - p, 2.5);
        const tX = 0.14 + 0.22 * e;
        pose.bodyY = 1.16;
        pose.torsoX = tX;
        pose.rShX = -1.42 + 0.38 * e;
        pose.rShY = 0.88 - 1.88 * e;
        pose.rShZ = 0.24 - 0.92 * e;
        pose.swX = -(tX + pose.rShX) + 0.06;
        pose.lShX = -1.42 + 0.38 * e;
        pose.lShY = -0.88 + 1.88 * e;
        pose.lShZ = -0.14 + 0.92 * e;
        pose.dgX = -(tX + pose.lShX) + 0.06;
      } else {
        const p = Math.min(1, (t - 1.24) / 0.64);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.16 + 0.14 * e;
        pose.torsoX = 0.36 * (1 - e);
        pose.torsoY = -0.22 * e;
        pose.rShX = -1.04 + (-0.52 - -1.04) * e;
        pose.rShY = -1.00 * (1 - e) + 0.12 * e;
        pose.rShZ = -0.68 + (-0.22 - -0.68) * e;
        pose.swX = 0.74 * (1 - e) + 0.42 * e;
        pose.lShX = -1.04 + (-0.46 - -1.04) * e;
        pose.lShY = 1.00 * (1 - e) - 0.18 * e;
        pose.lShZ = 0.78 + (0.42 - 0.78) * e;
        pose.dgX = 0.74 * (1 - e) + 0.36 * e;
      }
    } else if (this.currentAttack === 'BLOSSOM_NOVA') {
      if (t < 0.44) {
        const p = t / 0.44;
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.30 + Math.sin(p * Math.PI) * 0.58;
        pose.bodyYRot = e * Math.PI * 2;
        pose.bodyZ = Math.sin(p * Math.PI) * 0.18;
        pose.torsoX = -0.22 * e;
        pose.torsoY = -0.22 * (1 - e);
        pose.leftLegX = -0.58 * Math.sin(p * Math.PI);
        pose.rightLegX = 0.48 * Math.sin(p * Math.PI);
        pose.capeX = 0.92;
        pose.rShX = -0.52 + (-2.42 - -0.52) * e;
        pose.rShY = 0.12 * (1 - e);
        pose.rShZ = -0.22 - 0.22 * e;
        pose.swX = 0.42 + (0.85 - 0.42) * e;
        pose.lShX = -0.46 + (-1.92 - -0.46) * e;
        pose.lShY = -0.18 * (1 - e);
        pose.lShZ = 0.42 + 0.72 * e;
      } else if (t < 0.92) {
        const p = Math.min(1, (t - 0.44) / 0.20);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.30 - 0.34 * e;
        pose.torsoX = -0.22 + (0.38 - -0.22) * e;
        pose.leftLegX = -0.72 * e;
        pose.rightLegX = 0.80 * e;
        pose.capeX = 0.65;
        pose.rShX = -2.42 + (-0.82 - -2.42) * e;
        pose.rShZ = -0.44 + (0.14 - -0.44) * e;
        pose.swX = 0.85 + (0.76 - 0.85) * e;
        pose.lShX = -1.92 + (-1.35 - -1.92) * e;
        pose.lShZ = 1.14 + 0.18 * e;
      } else {
        const p = Math.min(1, (t - 0.92) / 0.70);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 0.96 + 0.34 * e;
        pose.torsoX = 0.38 * (1 - e);
        pose.torsoY = -0.22 * e;
        pose.leftLegX = -0.72 * (1 - e);
        pose.rightLegX = 0.80 * (1 - e);
        pose.rShX = -0.82 + (-0.52 - -0.82) * e;
        pose.rShY = 0.12 * e;
        pose.rShZ = 0.14 + (-0.22 - 0.14) * e;
        pose.swX = 0.76 + (0.42 - 0.76) * e;
        pose.lShX = -1.35 + (-0.46 - -1.35) * e;
        pose.lShY = -0.18 * e;
        pose.lShZ = 1.32 + (0.42 - 1.32) * e;
      }
    } else if (this.currentAttack === 'MOONBEAM_ARC') {
      if (t < 0.56) {
        const p = t / 0.56;
        const e = p * (2 - p);
        const tX = -0.14 * e;
        pose.bodyY = 1.30 + 0.12 * e;
        pose.bodyZ = -0.18 * e;
        pose.torsoY = -0.22 + (-0.92 - -0.22) * e;
        pose.torsoX = tX;
        pose.leftLegX = -0.35 * e;
        pose.rightLegX = 0.42 * e;
        pose.rShX = -0.52 + (-1.88 - -0.52) * e;
        pose.rShY = 0.12 + (-0.52 - 0.12) * e;
        pose.rShZ = -0.22 + (-0.58 - -0.22) * e;
        pose.swX = 0.42 + (-(tX + pose.rShX) - 0.24 - 0.42) * e;
        pose.swZ = -0.35 * e;
        pose.lShX = -0.46 + (-1.75 - -0.46) * e;
        pose.lShY = -0.18 * (1 - e);
        pose.lShZ = 0.42 + 0.72 * e;
      } else if (t < 0.88) {
        const p = Math.min(1, (t - 0.56) / 0.26);
        const e = p * p * (3 - 2 * p);
        const tX = -0.14 + 0.34 * e;
        pose.bodyY = 1.42 - 0.18 * e;
        pose.bodyYRot = e * Math.PI * 2;
        pose.bodyZ = -0.18 + 0.38 * e;
        pose.torsoY = -0.92 + 1.92 * e;
        pose.torsoX = tX;
        pose.leftLegX = -0.35 + 0.78 * e;
        pose.rightLegX = 0.42 - 0.82 * e;
        pose.capeX = 0.94;
        pose.rShX = -1.88 + 1.22 * e;
        pose.rShY = -0.52 + 1.24 * e;
        pose.rShZ = -0.58 + 0.96 * e;
        pose.swX = -(tX + pose.rShX) + (-0.24 + 0.52 * e);
        pose.swZ = -0.35 + 0.80 * e;
        pose.lShX = -1.75 + (-0.82 - -1.75) * e;
        pose.lShZ = 1.14 - 0.22 * e;
      } else {
        const p = Math.min(1, (t - 0.88) / 0.60);
        const e = p * p * (3 - 2 * p);
        pose.bodyY = 1.24 + 0.06 * e;
        pose.bodyZ = 0.20 * (1 - e);
        pose.torsoY = 1.00 * (1 - e) - 0.22 * e;
        pose.torsoX = 0.20 * (1 - e);
        pose.leftLegX = 0.43 * (1 - e);
        pose.rightLegX = -0.40 * (1 - e);
        pose.rShX = -0.66 + (-0.52 - -0.66) * e;
        pose.rShY = 0.72 * (1 - e) + 0.12 * e;
        pose.rShZ = 0.38 + (-0.22 - 0.38) * e;
        pose.swX = 0.72 + (0.42 - 0.72) * e;
        pose.swZ = 0.45 * (1 - e);
        pose.lShX = -0.82 + (-0.46 - -0.82) * e;
        pose.lShY = -0.18 * e;
        pose.lShZ = 0.92 + (0.42 - 0.92) * e;
      }
    } else if (this.currentAttack === 'CRESCENT_WALTZ') {
      if (t < 0.18) {
        const e = smoothstep(t / 0.18);
        pose.bodyY = 1.30 - 0.16 * e;
        pose.bodyZ = -0.12 * e;
        pose.torsoX = 0.18 * e;
        pose.torsoY = -0.22 + (-0.45 - -0.22) * e;
        pose.leftLegX = -0.42 * e;
        pose.rightLegX = 0.46 * e;
        pose.rShX = -0.52 + (-1.05 - -0.52) * e;
        pose.rShY = 0.12 * (1 - e);
        pose.rShZ = -0.22 + (-0.85 - -0.22) * e;
        pose.swX = 0.42 + (0.78 - 0.42) * e;
        pose.lShX = -0.46 + (-1.95 - -0.46) * e;
        pose.lShY = -0.18 * (1 - e);
        pose.lShZ = 0.42 + (0.55 - 0.42) * e;
      } else if (t < 0.62) {
        const p = (t - 0.18) / 0.44;
        const e = smoothstep(p);
        const bIn = smoothstep(Math.min(1, p / 0.32));
        pose.bodyY = 1.14 + 0.24 * Math.sin(p * Math.PI * 0.85);
        pose.bodyYRot = e * Math.PI * 2.38;
        pose.bodyZ = -0.12 + 0.30 * Math.sin(p * Math.PI);
        pose.torsoX = 0.18 * (1 - e) + 0.14 * e;
        pose.torsoY = -0.45 * (1 - e) + 0.25 * e;
        pose.leftLegX = -0.42 * (1 - bIn) - 0.56 * Math.sin(p * Math.PI);
        pose.rightLegX = 0.46 + (0.22 - 0.46) * bIn;
        pose.capeX = 0.94;
        pose.rShX = -1.05 + (-0.82 - -1.05) * bIn;
        pose.rShZ = -0.85 + (-0.78 - -0.85) * bIn;
        pose.swX = 0.78 + (1.34 - 0.78) * bIn;
        pose.swZ = -0.22 * bIn;
        pose.lShX = -1.95 + (-2.28 - -1.95) * bIn;
        pose.lShZ = 0.55 + (0.42 - 0.55) * bIn;
        pose.dgX = 0.36 + (0.32 - 0.36) * bIn;
      } else if (t < 0.98) {
        const p = (t - 0.62) / 0.36;
        const e = smoothstep(p);
        const bIn = smoothstep(Math.min(1, p / 0.36));
        pose.bodyY = 1.249 - 0.189 * Math.sin(p * Math.PI * 0.75);
        pose.bodyYRot = Math.PI * 2.38 + (-Math.PI * 0.42 - Math.PI * 2.38) * e;
        pose.bodyZ = -0.12 * (1 - bIn) - 0.24 * Math.sin(p * Math.PI);
        pose.torsoX = 0.14 + (0.32 - 0.14) * bIn;
        pose.torsoY = 0.25 + (-0.28 - 0.25) * bIn;
        pose.leftLegX = 0.35 * bIn;
        pose.rightLegX = 0.22 * (1 - bIn) - 0.64 * Math.sin(p * Math.PI);
        pose.capeX = 0.98;
        pose.rShX = -0.82 + (-0.35 - -0.82) * bIn;
        pose.rShZ = -0.78 + (-1.14 - -0.78) * bIn;
        pose.swX = 1.34 + (0.55 - 1.34) * bIn;
        pose.swZ = -0.22 * (1 - bIn);
        pose.lShX = -2.28 + (-0.76 - -2.28) * bIn;
        pose.lShZ = 0.42 + (0.72 - 0.42) * bIn;
        pose.dgX = 0.32 + (1.36 - 0.32) * bIn;
      } else if (t < 1.36) {
        const p = (t - 0.98) / 0.38;
        const e = smoothstep(p);
        const bIn = smoothstep(Math.min(1, p / 0.34));
        const lift = Math.sin(p * Math.PI);
        pose.bodyY = 1.115 + (1.24 - 1.115) * bIn + lift * 0.34;
        pose.bodyYRot = -Math.PI * 0.42 + (Math.PI * 2.36 - -Math.PI * 0.42) * e;
        pose.bodyZ = 0.20 * lift;
        pose.torsoX = 0.32 + (0.16 - 0.32) * bIn - 0.10 * lift;
        pose.torsoY = -0.28 * (1 - bIn);
        pose.leftLegX = 0.35 * (1 - bIn) - 0.68 * lift;
        pose.rightLegX = 0.68 * lift;
        pose.capeX = 1.05;
        pose.rShX = -0.35 + (-0.78 - -0.35) * bIn;
        pose.rShZ = -1.14 + (-0.78 - -1.14) * bIn;
        pose.swX = 0.55 + (1.38 - 0.55) * bIn;
        pose.lShX = -0.76 + (-0.78 - -0.76) * bIn;
        pose.lShZ = 0.72 + (0.78 - 0.72) * bIn;
        pose.dgX = 1.36 + (1.38 - 1.36) * bIn;
      } else if (t < 1.60) {
        const e = smoothstep((t - 1.36) / 0.24);
        pose.bodyY = 1.24 + (1.08 - 1.24) * e;
        pose.bodyYRot = Math.PI * 0.36 * (1 - e);
        pose.torsoY = -0.74 * e;
        pose.torsoX = 0.16 + (0.26 - 0.16) * e;
        pose.leftLegX = -0.58 * e;
        pose.rightLegX = 0.64 * e;
        pose.rShX = -0.78 + (0.42 - -0.78) * e;
        pose.rShZ = -0.78 + (-0.32 - -0.78) * e;
        pose.swX = 1.38 + (-(0.26 + 0.42) + 0.04 - 1.38) * e;
        pose.lShX = -0.78 + (-1.92 - -0.78) * e;
        pose.lShZ = 0.78;
        pose.dgX = 1.38 + (0.45 - 1.38) * e;
      } else if (t < 1.88) {
        const p = Math.min(1, (t - 1.60) / 0.18);
        const e = 1 - Math.pow(1 - p, 2.5);
        pose.bodyY = 1.08;
        pose.torsoY = -0.74 + 1.04 * e;
        pose.torsoX = 0.26 + 0.14 * e;
        pose.leftLegX = -0.58 + (-0.84 - -0.58) * e;
        pose.rightLegX = 0.64 + (0.88 - 0.64) * e;
        pose.capeX = 0.88;
        pose.rShX = 0.42 + (-1.46 - 0.42) * e;
        pose.rShY = 0.18 * e;
        pose.rShZ = -0.32 + 0.26 * e;
        pose.swX = -(pose.torsoX + pose.rShX) + 0.02;
        pose.lShX = -1.92 + (-1.38 - -1.92) * e;
        pose.lShZ = 0.78 + 0.34 * e;
        pose.dgX = 0.45;
      } else {
        const e = smoothstep(Math.min(1, (t - 1.88) / 0.66));
        pose.bodyY = 1.08 + (1.30 - 1.08) * e;
        pose.torsoY = 0.30 * (1 - e) - 0.22 * e;
        pose.torsoX = 0.40 * (1 - e);
        pose.leftLegX = -0.84 * (1 - e);
        pose.rightLegX = 0.88 * (1 - e);
        pose.rShX = -1.46 + (-0.52 - -1.46) * e;
        pose.rShY = 0.18 * (1 - e) + 0.12 * e;
        pose.rShZ = -0.06 + (-0.22 - -0.06) * e;
        pose.swX = 1.08 * (1 - e) + 0.42 * e;
        pose.lShX = -1.38 + (-0.46 - -1.38) * e;
        pose.lShY = -0.18 * e;
        pose.lShZ = 1.12 + (0.42 - 1.12) * e;
        pose.dgX = 0.45 + (0.36 - 0.45) * e;
      }
    } else if (this.currentAttack === 'BACKFLIP_DART') {
      if (t < 0.44) {
        const p = t / 0.44;
        const eIn = Math.min(1, t / 0.12);
        pose.bodyX = -p * Math.PI * 2;
        pose.torsoY = -0.22 + (-0.68 - -0.22) * smoothstep(Math.max(0, (t - 0.22) / 0.22));
        pose.capeX = 1.05;
        pose.leftLegX = -0.52 * Math.sin(p * Math.PI);
        pose.rightLegX = 0.52 * Math.sin(p * Math.PI);
        pose.rShX = -0.52 + (-0.25 - -0.52) * eIn;
        pose.rShY = 0.12 * (1 - eIn);
        pose.rShZ = -0.22 + (-0.55 - -0.22) * eIn;
        pose.swX = 0.42 + (-0.35 - 0.42) * eIn;
        pose.lShX = -0.46 + (-0.25 - -0.46) * eIn;
        pose.lShY = -0.18 * (1 - eIn);
        pose.lShZ = 0.42 + (0.55 - 0.42) * eIn;
        pose.dgX = 0.36 + (-0.35 - 0.36) * eIn;
      } else if (t < 0.72) {
        const e = smoothstep((t - 0.44) / 0.24);
        pose.bodyY = 1.30 - 0.12 * Math.sin(e * Math.PI);
        pose.bodyZ = 0.18 * Math.sin(e * Math.PI);
        pose.torsoX = 0.18 * e;
        pose.torsoY = -0.68 + 1.48 * e;
        pose.leftLegX = -0.38 * e;
        pose.rightLegX = 0.44 * e;
        pose.rShX = -0.25 + (-1.12 - -0.25) * e;
        pose.rShZ = -0.55 + (0.68 - -0.55) * e;
        pose.swX = -0.35 + (1.02 - -0.35) * e;
        pose.lShX = -0.25 + (-1.68 - -0.25) * e;
        pose.lShZ = 0.55 + (0.68 - 0.55) * e;
        pose.dgX = -0.35 + (0.55 - -0.35) * e;
      } else if (t < 1.24) {
        const p = (t - 0.72) / 0.52;
        const e = smoothstep(p);
        const bIn = smoothstep(Math.min(1, p / 0.25));
        pose.bodyY = 1.30 + 0.16 * Math.sin(p * Math.PI);
        pose.bodyYRot = -e * Math.PI * 2;
        pose.bodyZ = -0.20 * Math.sin(p * Math.PI);
        pose.torsoX = 0.18;
        pose.torsoY = 0.80 * (1 - e) + 0.65 * e;
        pose.leftLegX = -0.38 * (1 - bIn) - 0.45 * Math.sin(p * Math.PI);
        pose.rightLegX = 0.44 + (0.32 - 0.44) * bIn;
        pose.capeX = 0.92;
        pose.rShX = -1.12 + (-1.75 - -1.12) * e;
        pose.rShZ = 0.68 + (-0.88 - 0.68) * e;
        pose.swX = 1.02 + (0.45 - 1.02) * e;
        pose.lShX = -1.68 + (-1.15 - -1.68) * e;
        pose.lShZ = 0.68 + (0.95 - 0.68) * e;
        pose.dgX = 0.55 + (0.98 - 0.55) * e;
      } else if (t < 1.56) {
        const e = smoothstep((t - 1.24) / 0.28);
        pose.bodyY = 1.30 - 0.10 * Math.sin(e * Math.PI);
        pose.bodyZ = -0.18 * Math.sin(e * Math.PI);
        pose.torsoX = 0.18 + 0.08 * e;
        pose.torsoY = 0.65 - 1.45 * e;
        pose.leftLegX = 0.45 * e;
        pose.rightLegX = 0.32 + (-0.42 - 0.32) * e;
        pose.capeX = 0.78;
        pose.rShX = -1.75 + (-0.85 - -1.75) * e;
        pose.rShZ = -0.88 + (-0.62 - -0.88) * e;
        pose.swX = 0.45 + (0.62 - 0.45) * e;
        pose.lShX = -1.15 + (-1.05 - -1.15) * e;
        pose.lShZ = 0.95 + (-0.52 - 0.95) * e;
        pose.dgX = 0.98;
      } else {
        const e = smoothstep(Math.min(1, (t - 1.56) / 0.52));
        pose.torsoX = 0.26 * (1 - e);
        pose.torsoY = -0.80 * (1 - e) - 0.22 * e;
        pose.leftLegX = 0.45 * (1 - e);
        pose.rightLegX = -0.42 * (1 - e);
        pose.rShX = -0.85 + (-0.52 - -0.85) * e;
        pose.rShY = 0.12 * e;
        pose.rShZ = -0.62 + (-0.22 - -0.62) * e;
        pose.swX = 0.62 + (0.42 - 0.62) * e;
        pose.lShX = -1.05 + (-0.46 - -1.05) * e;
        pose.lShY = -0.18 * e;
        pose.lShZ = -0.52 + (0.42 - -0.52) * e;
        pose.dgX = 0.98 + (0.36 - 0.98) * e;
      }
    }
  }
}
