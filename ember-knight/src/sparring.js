import * as THREE from 'three';
import { ARENA_RADIUS } from './arena.js';
import { t } from './i18n.js';

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/**
 * Training Grounds Sparring Automaton (演武人偶) — 4 Practice Modes (Zero Damage!):
 *  - 'parry' : 彈反練習（金光可彈反斜劈）
 *  - 'mix'   : 金紅混招（交替出金光可彈反斜劈 + 紅光不可彈反重砸）
 *  - 'grab'  : 抓技閃避（紫紅暗焰無視防禦/彈反，練習翻滾無敵幀）
 *  - 'off'   : 靜止人偶（練習輕重連擊、翻滾攻擊、衝刺攻擊與蓄力削韌）
 */
const PRACTICE_MODES = ['parry', 'mix', 'grab', 'off'];

export class SparringController {
  constructor(rig, vfx, sound, trail) {
    this.rig = rig;
    this.vfx = vfx;
    this.sound = sound;
    this.trail = trail;

    this.maxPoise = 100;
    this.homePos = new THREE.Vector3(0, 0, -4.5);
    this.practiceMode = 'parry';
    this.mixCounter = 0;
    this.currentAttackKind = 'PARRY_CLEAVE'; // PARRY_CLEAVE | RED_SLAM | GRAB_LUNGE
    this.reset();
  }

  get attackEnabled() {
    return this.practiceMode !== 'off';
  }

  set attackEnabled(v) {
    this.setAttackEnabled(v);
  }

  getModeLabel() {
    const labels = t('sparringModes');
    return labels[this.practiceMode] || labels.parry;
  }

  setMode(mode) {
    if (!PRACTICE_MODES.includes(mode)) return this.practiceMode;
    this.practiceMode = mode;
    this.mixCounter = 0;
    if (this.state === 'ATTACK') {
      this.state = 'IDLE';
      this.attackTimer = 0;
      this.swingFlags = {};
      this.rig.parryGlintMat.opacity = 0;
      this.rig.grabGlowMat.opacity = 0;
      this.rig.grabLight.intensity = 0;
      this.trail.clear();
    }
    this.attackCooldown = 0.85;
    return this.practiceMode;
  }

  cycleMode() {
    const idx = PRACTICE_MODES.indexOf(this.practiceMode);
    const next = PRACTICE_MODES[(idx + 1) % PRACTICE_MODES.length];
    return this.setMode(next);
  }

  reset() {
    this.poise = 0;
    this.poiseDecayDelay = 0;
    this.state = 'IDLE'; // IDLE | ATTACK | GRAB_EXECUTION | STAGGERED | CRITICAL_VICTIM | CRITICAL_RECOVER
    this.stateTimer = 0;
    this.attackTimer = 0;
    this.attackCooldown = 1.1;
    this.staggerFromParry = false;
    this.grabStage1Done = false;
    this.grabStage2Done = false;
    this.swingFlags = {};
    this.mixCounter = 0;
    this.currentAttackKind = 'PARRY_CLEAVE';

    // Spring-damper hit recoil wobble when struck by player combos
    this.wobbleX = 0;
    this.wobbleZ = 0;
    this.velX = 0;
    this.velZ = 0;

    this.pos = this.rig.root.position;
    this.pos.copy(this.homePos);
    this.yaw = 0;
    this.rig.root.rotation.set(0, this.yaw, 0);

    this.rig.critSigilMat.opacity = 0;
    this.rig.parryGlintMat.opacity = 0;
    this.rig.grabGlowMat.opacity = 0;
    this.rig.grabLight.intensity = 0;
    this.trail.setColor(0xead6a8, 0.44);
    this.trail.clear();
    this._animatePose(0);
    this.rig.root.updateMatrixWorld(true);
  }

  setAttackEnabled(enabled) {
    const on = Boolean(enabled);
    this.setMode(on ? (this.practiceMode === 'off' ? 'parry' : this.practiceMode) : 'off');
    return this.attackEnabled;
  }

  takeDamage(amount, poiseDamage, callbacks, playerPos = null) {
    // Recoil spring impulse away from player strike direction
    if (playerPos) {
      const dx = this.pos.x - playerPos.x;
      const dz = this.pos.z - playerPos.z;
      const len = Math.hypot(dx, dz) || 1;
      const strength = Math.min(12, 4.5 + poiseDamage * 0.08);
      this.velX += (dz / len) * strength;
      this.velZ -= (dx / len) * strength;
    }

    if (this.state !== 'STAGGERED' && this.state !== 'CRITICAL_VICTIM' && this.state !== 'GRAB_EXECUTION') {
      this.poise = Math.min(this.maxPoise, this.poise + poiseDamage);
      this.poiseDecayDelay = 4.2;
      if (this.poise >= this.maxPoise) {
        this.triggerStagger(false, callbacks);
      }
    }
  }

  triggerStagger(fromParry, callbacks) {
    this.state = 'STAGGERED';
    this.stateTimer = 0;
    this.poise = this.maxPoise;
    this.staggerFromParry = Boolean(fromParry);
    this.rig.parryGlintMat.opacity = 0;

    if (fromParry) {
      const bladePos = new THREE.Vector3();
      this.rig.swordBase.getWorldPosition(bladePos);
      this.vfx.spawnBurst(bladePos, { count: 24, color: 0xfff0a0, speed: 10, life: 0.48, size: 1.1, upBias: 4.0 });
      this.sound.playStagger(true);
    } else {
      this.sound.playStagger(false);
      this.vfx.spawnRing(this.pos, { color: 0xffd260, startScale: 0.45, endScale: 4.2, life: 0.42 });
    }
    callbacks.onBossStagger(fromParry);
  }

  enterCriticalVictim() {
    this.state = 'CRITICAL_VICTIM';
    this.stateTimer = 0;
    this.poise = 0;
    this.rig.critSigilMat.opacity = 0;
  }

  exitCriticalVictim() {
    this.state = 'CRITICAL_RECOVER';
    this.stateTimer = 0;
    this.swingFlags = {};
  }

  _showParryGlint(intensity, colorHex = 0xffe488) {
    this.rig.parryGlintMat.color.setHex(colorHex);
    this.rig.parryGlintMat.opacity = Math.min(1, intensity);
    this.rig.parryGlint.scale.setScalar(0.75 + intensity * 0.7);
    this.rig.parryGlint.rotation.z += 0.25;
  }

  _tryBladeSegmentHit(player, callbacks, dt = 0, { parryable = true, staminaDrain = 26, knockback = 1.8 } = {}) {
    const sampleAt = (timeVal) => {
      const savedT = this.attackTimer;
      this.attackTimer = timeVal;
      this.rig.root.rotation.y = this.yaw;
      this._animatePose(0);
      this.rig.root.updateMatrixWorld(true);
      this.attackTimer = savedT;

      const a = new THREE.Vector3();
      const b = new THREE.Vector3();
      this.rig.swordBase.getWorldPosition(a);
      this.rig.swordTip.getWorldPosition(b);

      const vx = b.x - a.x;
      const vz = b.z - a.z;
      const wx = player.pos.x - a.x;
      const wz = player.pos.z - a.z;
      const lenSq = vx * vx + vz * vz;
      const u = lenSq > 1e-5 ? Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq)) : 0;
      const closestY = a.y + u * (b.y - a.y);
      if (closestY > 2.3) return false;
      const dist = Math.hypot(player.pos.x - (a.x + u * vx), player.pos.z - (a.z + u * vz));
      return dist <= 0.90;
    };

    let hit = false;
    if (dt > 0.02) {
      hit = sampleAt(Math.max(0, this.attackTimer - dt * 0.5));
    }
    if (!hit) hit = sampleAt(this.attackTimer);
    if (!hit) return false;

    // ZERO HP damage — safe for practicing Block, Parry, Partial Parry, Guard Break & Roll i-frames!
    const result = player.receiveBossAttack(
      { damage: 0, staminaDrain, parryable, fire: false, knockback },
      this,
      callbacks
    );
    if (result === 'PARRIED') {
      this.triggerStagger(true, callbacks);
    }
    return true;
  }

  update(dt, player, callbacks) {
    // Spring-damper recoil wobble when hit by player
    const k = 72;
    const damp = 8.0;
    this.velX += (-k * this.wobbleX - damp * this.velX) * dt;
    this.velZ += (-k * this.wobbleZ - damp * this.velZ) * dt;
    this.wobbleX = Math.max(-0.42, Math.min(0.42, this.wobbleX + this.velX * dt));
    this.wobbleZ = Math.max(-0.42, Math.min(0.42, this.wobbleZ + this.velZ * dt));

    if (this.state !== 'STAGGERED' && this.poise > 0) {
      if (this.poiseDecayDelay > 0) {
        this.poiseDecayDelay -= dt;
      } else {
        this.poise = Math.max(0, this.poise - 14 * dt);
      }
    }

    this.stateTimer += dt;
    this.rig.parryGlintMat.opacity = 0;
    this.rig.grabGlowMat.opacity = 0;
    this.rig.grabLight.intensity = 0;
    let emitTrail = false;

    const toPlayer = new THREE.Vector3().subVectors(player.pos, this.pos);
    toPlayer.y = 0;
    const dist = toPlayer.length();
    const targetYaw = Math.atan2(toPlayer.x, toPlayer.z);

    if (this.state === 'IDLE') {
      this.yaw = lerpAngle(this.yaw, targetYaw, Math.min(1, dt * 6.0));
      // Gently drift back to home anchor after critical knockback
      if (this.pos.distanceToSquared(this.homePos) > 0.01) {
        this.pos.lerp(this.homePos, Math.min(1, dt * 1.6));
      }
      if (this.attackCooldown > 0) {
        this.attackCooldown = Math.max(0, this.attackCooldown - dt);
      }
      if (this.attackEnabled && this.attackCooldown <= 0 && dist <= 4.6 && player.state !== 'CRITICAL') {
        this.state = 'ATTACK';
        this.attackTimer = 0;
        this.swingFlags = {};
        if (this.practiceMode === 'grab') {
          this.currentAttackKind = 'GRAB_LUNGE';
        } else if (this.practiceMode === 'mix') {
          this.mixCounter += 1;
          this.currentAttackKind = this.mixCounter % 2 === 0 ? 'RED_SLAM' : 'PARRY_CLEAVE';
        } else {
          this.currentAttackKind = 'PARRY_CLEAVE';
        }
      }
    } else if (this.state === 'ATTACK') {
      this.attackTimer += dt;
      const t = this.attackTimer;
      const fwd = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));

      if (this.currentAttackKind === 'RED_SLAM') {
        // Red-glint UNPARRYABLE overhead practice slam (0 dmg — tests rolling or partial-parry warning!)
        if (t < 0.68) this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7.5);
        if (t >= 0.28 && t < 0.76) this._showParryGlint((t - 0.28) / 0.48, 0xff3b3b);
        if (t >= 0.74 && !this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playBossSwing(true, false);
        }
        if (t >= 0.74 && t <= 1.00) {
          emitTrail = true;
          if (t >= 0.78 && !this.swingFlags.h1) {
            if (this._tryBladeSegmentHit(player, callbacks, dt, { parryable: false, staminaDrain: 34, knockback: 2.6 })) {
              this.swingFlags.h1 = true;
            }
          }
        }
        if (t >= 0.96 && !this.swingFlags.slam) {
          this.swingFlags.slam = true;
          this.sound.playGroundSlam(false);
          const imp = this.pos.clone().addScaledVector(fwd, 1.8);
          this.vfx.spawnRing(imp, { color: 0xff4c38, startScale: 0.4, endScale: 4.0, life: 0.42 });
          callbacks.onCameraShake(0.28);
        }
        if (t >= 1.72) {
          this.state = 'IDLE';
          this.stateTimer = 0;
          this.attackCooldown = 1.60;
        }
      } else if (this.currentAttackKind === 'GRAB_LUNGE') {
        // Purple-crimson UNBLOCKABLE / UNPARRYABLE practice grab lunge -> full 0-damage hoist & hurl execution!
        if (t < 0.78) {
          this.yaw = lerpAngle(this.yaw, targetYaw, dt * 8.0);
          if (!this.swingFlags.warn) {
            this.swingFlags.warn = true;
            this.sound.playGrabTelegraph();
          }
          const pulse = Math.min(1, t / 0.45) * (0.78 + Math.sin(t * 28) * 0.22);
          this.rig.grabGlowMat.opacity = pulse;
          this.rig.grabLight.intensity = 10 * pulse;
          this.rig.grabGlow.scale.setScalar(0.8 + pulse * 0.52);
          this.rig.grabGlow.rotation.y += dt * 8;
          this.rig.grabRing.scale.setScalar(0.85 + pulse * 0.42);
          if (Math.random() < 0.55) {
            const handPos = new THREE.Vector3();
            this.rig.grabAnchor.getWorldPosition(handPos);
            this.vfx.spawnBurst(handPos, { count: 1, color: 0xff2e88, speed: 3.0, life: 0.28, gravity: -1.5, size: 0.82 });
          }
        } else if (t <= 1.14) {
          this.rig.grabGlowMat.opacity = 1.0;
          this.rig.grabLight.intensity = 13;
          this.rig.grabGlow.rotation.y += dt * 12;
          if (!this.swingFlags.s1) {
            this.swingFlags.s1 = true;
            this.sound.playBossSwing(false, true);
          }
          this.pos.addScaledVector(fwd, 10.5 * dt);
          if (t >= 0.82 && !this.swingFlags.h1) {
            this.rig.root.rotation.y = this.yaw;
            this._animatePose(0);
            this.rig.root.updateMatrixWorld(true);
            const handPos = new THREE.Vector3();
            this.rig.grabAnchor.getWorldPosition(handPos);
            const dHand = Math.hypot(player.pos.x - handPos.x, player.pos.z - handPos.z);
            if (dHand <= 1.28) {
              this.swingFlags.h1 = true;
              const caught = player.receiveBossGrab(this, callbacks, 'hurl');
              if (caught) {
                this.state = 'GRAB_EXECUTION';
                this.stateTimer = 0;
                this.grabStage1Done = false;
                this.grabStage2Done = false;
                this.swingFlags = {};
                this.sound.playGrabCatch();
                this.vfx.spawnBurst(handPos, {
                  count: 24,
                  color: 0xff2e88,
                  speed: 7.2,
                  life: 0.42,
                  size: 1.0,
                });
                callbacks.onTrainingGrabCaught?.();
                this.trail.update(this.rig.swordBase, this.rig.swordTip, false);
                return;
              }
            }
          }
        }
        if (t >= 1.88) {
          this.state = 'IDLE';
          this.stateTimer = 0;
          this.attackCooldown = 1.65;
        }
      } else {
        // Default: Rhythmic golden-glint PARRYABLE diagonal cleave!
        if (t < 0.50) {
          this.yaw = lerpAngle(this.yaw, targetYaw, dt * 7.5);
        }
        if (t >= 0.38 && t < 0.64) {
          this._showParryGlint((t - 0.38) / 0.26, 0xffe488);
        }
        if (t >= 0.58 && !this.swingFlags.s1) {
          this.swingFlags.s1 = true;
          this.sound.playSwing(true, false);
        }
        if (t >= 0.58 && t <= 0.82) {
          emitTrail = true;
          if (t >= 0.61 && !this.swingFlags.h1) {
            if (this._tryBladeSegmentHit(player, callbacks, dt, { parryable: true, staminaDrain: 26, knockback: 1.8 })) {
              this.swingFlags.h1 = true;
              if (this.state !== 'ATTACK') {
                this.trail.update(this.rig.swordBase, this.rig.swordTip, false);
                return;
              }
            }
          }
        }
        if (t >= 1.48) {
          this.state = 'IDLE';
          this.stateTimer = 0;
          this.attackCooldown = 1.55;
        }
      }
    } else if (this.state === 'GRAB_EXECUTION') {
      // Zero-damage 3-stage Practice Grab-Hoist-and-Hurl (2.55s, synced with player GRABBED 'hurl')!
      const t = this.stateTimer;
      if (t < 1.58) {
        const pulse = 0.72 + Math.sin(t * 24) * 0.25;
        this.rig.grabGlowMat.opacity = pulse;
        this.rig.grabLight.intensity = 9 + pulse * 5;
        this.rig.grabGlow.rotation.y += dt * 7;
        this.rig.grabRing.scale.setScalar(0.92 + pulse * 0.28);
      }
      if (!this.grabStage1Done && t >= 0.92) {
        this.grabStage1Done = true;
        this.sound.playPlayerHurt();
        const handPos = new THREE.Vector3();
        this.rig.grabAnchor.getWorldPosition(handPos);
        this.vfx.spawnBurst(handPos, { count: 22, color: 0xff3668, speed: 7.2, life: 0.44, size: 1.0 });
        callbacks.onCameraShake(0.30);
      }
      if (!this.swingFlags.throwSwoosh && t >= 1.48) {
        this.swingFlags.throwSwoosh = true;
        this.sound.playBossSwing(true, false);
        const handPos = new THREE.Vector3();
        this.rig.grabAnchor.getWorldPosition(handPos);
        this.vfx.spawnBurst(handPos, { count: 20, color: 0xff6238, speed: 8.8, life: 0.40, size: 1.0 });
        callbacks.onCameraShake(0.32);
      }
      if (!this.grabStage2Done && t >= 2.04) {
        this.grabStage2Done = true;
        this.sound.playGroundSlam(false);
        const landPos = player.pos.clone();
        landPos.y = 0.1;
        this.vfx.spawnRing(landPos, { color: 0xff5a88, startScale: 0.45, endScale: 4.8, life: 0.45 });
        this.vfx.spawnBurst(landPos.clone().add(new THREE.Vector3(0, 0.28, 0)), {
          count: 30,
          color: 0xd9c2a0,
          speed: 8.5,
          life: 0.52,
          size: 1.05,
        });
        callbacks.onCameraShake(0.55);
      }
      if (t >= 2.55) {
        this.state = 'IDLE';
        this.stateTimer = 0;
        this.attackCooldown = 1.65;
      }
    } else if (this.state === 'STAGGERED') {
      if (this.staggerFromParry && this.stateTimer < 0.36) {
        emitTrail = true;
      }
      const sigilFade = this.staggerFromParry
        ? Math.min(1, Math.max(0, (this.stateTimer - 0.30) / 0.24))
        : Math.min(1, this.stateTimer / 0.2);
      const pulse = (0.65 + Math.sin(this.stateTimer * 12) * 0.35) * sigilFade;
      this.rig.critSigilMat.opacity = pulse;
      this.rig.critSigil.rotation.y += dt * 3.5;
      this.rig.critRing.scale.setScalar(0.95 + pulse * 0.25);

      const staggerDur = 3.8;
      if (this.stateTimer >= staggerDur) {
        this.state = 'IDLE';
        this.stateTimer = 0;
        this.poise = 0;
        this.staggerFromParry = false;
        this.rig.critSigilMat.opacity = 0;
        this.attackCooldown = 1.25;
      }
    } else if (this.state === 'CRITICAL_VICTIM') {
      // Driven by PlayerController CRITICAL state
    } else if (this.state === 'CRITICAL_RECOVER') {
      const t = this.stateTimer;
      if (t < 0.32) {
        const back = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        this.pos.addScaledVector(back, 5.8 * (1 - t / 0.32) * dt);
      }
      if (!this.swingFlags.rise && t >= 0.36) {
        this.swingFlags.rise = true;
        this.sound.playRoll();
      }
      if (t >= 1.15) {
        this.state = 'IDLE';
        this.stateTimer = 0;
        this.attackCooldown = 1.45;
      }
    }

    // Clamp dummy inside arena walls after lunges or knockback
    const rLen = Math.hypot(this.pos.x, this.pos.z);
    const maxR = ARENA_RADIUS - 1.2;
    if (rLen > maxR) {
      this.pos.x = (this.pos.x / rLen) * maxR;
      this.pos.z = (this.pos.z / rLen) * maxR;
    }

    this.rig.root.rotation.y = this.yaw;
    this._animatePose(dt);
    this.trail.update(this.rig.swordBase, this.rig.swordTip, emitTrail);
  }

  _animatePose() {
    const r = this.rig;
    r.body.position.y = 1.32;
    r.body.rotation.set(0, 0, 0);
    r.torso.rotation.set(this.wobbleX, 0, this.wobbleZ);
    r.head.rotation.set(0, 0, 0);
    r.leftLeg.rotation.x = 0;
    r.rightLeg.rotation.x = 0;
    if (this.state !== 'STAGGERED') {
      r.critSigilMat.opacity = 0;
    }

    let rShX = -0.32;
    let rShY = 0;
    let rShZ = -0.22;
    let swX = 0.45;
    let swY = 0;
    let swZ = 0;
    let lShX = -0.25;
    let lShZ = 0.25;

    if (this.state === 'STAGGERED') {
      const st = this.stateTimer;
      if (this.staggerFromParry && st < 0.72) {
        if (st < 0.40) {
          // Stage 1: Wooden practice sword violently flung UP & BACK-RIGHT off player's shield!
          const p = st / 0.40;
          const whip = 1 - Math.pow(1 - p, 3);
          r.body.position.y = 1.32 - 0.06 * whip;
          r.torso.rotation.x = -0.44 * whip;
          r.torso.rotation.y = -0.88 * whip;
          r.head.rotation.x = -0.35 * whip;
          rShX = -0.45 - 2.05 * whip;
          rShY = -1.10 * whip;
          rShZ = -1.20 * whip;
          swX = 0.35 - 0.85 * whip;
          swZ = -0.58 * whip;
          lShX = -0.80 * whip;
          lShZ = 1.10 * whip;
        } else {
          // Stage 2: Collapses cleanly onto one knee exposing golden chest sigil
          const p = (st - 0.40) / 0.32;
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.26 + (0.96 - 1.26) * e;
          r.torso.rotation.x = -0.44 + (0.24 - -0.44) * e;
          r.torso.rotation.y = -0.88 * (1 - e);
          r.head.rotation.x = -0.35 + (0.35 - -0.35) * e;
          rShX = -2.50 + (-0.15 - -2.50) * e;
          rShY = -1.10 * (1 - e);
          rShZ = -1.20 + (-0.75 - -1.20) * e;
          swX = -0.50 + (1.02 - -0.50) * e;
          swZ = -0.58 * (1 - e);
          lShX = -0.80 + (-0.15 - -0.80) * e;
          lShZ = 1.10 + (0.65 - 1.10) * e;
          r.leftLeg.rotation.x = -0.75 * e;
          r.rightLeg.rotation.x = 0.85 * e;
        }
      } else {
        const staggerDur = 3.8;
        const drop = this.staggerFromParry ? 1 : Math.min(1, st / 0.28);
        const rise = st > staggerDur - 0.38 ? Math.min(1, (st - (staggerDur - 0.38)) / 0.38) : 0;
        const kneel = drop * (2 - drop) * (1 - rise * rise * (3 - 2 * rise));
        r.body.position.y = 1.32 + (0.96 - 1.32) * kneel;
        r.torso.rotation.x = 0.24 * kneel;
        r.head.rotation.x = 0.35 * kneel;
        r.leftLeg.rotation.x = -0.75 * kneel;
        r.rightLeg.rotation.x = 0.85 * kneel;
        rShX = -0.32 + (-0.15 - -0.32) * kneel;
        rShZ = -0.22 + (-0.75 - -0.22) * kneel;
        swX = 0.45 + (1.02 - 0.45) * kneel;
        lShX = -0.25 + (-0.15 - -0.25) * kneel;
        lShZ = 0.25 + (0.65 - 0.25) * kneel;
      }
    } else if (this.state === 'CRITICAL_VICTIM') {
      const t = this.stateTimer;
      if (t < 0.34) {
        r.body.position.y = 0.96;
        r.torso.rotation.x = 0.24;
        r.head.rotation.x = 0.35;
        r.leftLeg.rotation.x = -0.75;
        r.rightLeg.rotation.x = 0.85;
        rShX = -0.15;
        rShZ = -0.75;
        lShX = -0.15;
        lShZ = 0.65;
      } else if (t < 1.02) {
        const imp = Math.min(1, (t - 0.34) / 0.16);
        const e = 1 - Math.pow(1 - imp, 2.5);
        r.body.position.y = 0.96 + 0.06 * e;
        r.torso.rotation.x = 0.24 + (-0.08 - 0.24) * e + Math.sin(t * 46) * 0.025;
        r.head.rotation.x = 0.35 + (-0.45 - 0.35) * e;
        r.leftLeg.rotation.x = -0.75;
        r.rightLeg.rotation.x = 0.85;
        rShX = -0.15 - 0.35 * e;
        rShZ = -0.75 - 0.30 * e;
        lShX = -0.15 - 0.45 * e;
        lShZ = 0.65 + 0.45 * e;
      } else {
        const p = Math.min(1, (t - 1.02) / 0.28);
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 1.02 + (0.88 - 1.02) * e;
        r.torso.rotation.x = -0.08 + (-0.42 - -0.08) * e;
        r.head.rotation.x = -0.45;
        r.leftLeg.rotation.x = -0.75;
        r.rightLeg.rotation.x = 0.85;
        rShX = -0.50 + (-0.18 - -0.50) * e;
        rShZ = -1.05 + (-1.10 - -1.05) * e;
        swX = 0.45 + (0.95 - 0.45) * e;
        lShX = -0.60 + (-0.18 - -0.60) * e;
        lShZ = 1.10 + (1.06 - 1.10) * e;
      }
    } else if (this.state === 'CRITICAL_RECOVER') {
      const t = this.stateTimer;
      if (t < 0.34) {
        const p = t / 0.34;
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 0.88 + (0.80 - 0.88) * e;
        r.torso.rotation.x = -0.42 + (0.36 - -0.42) * e;
        r.head.rotation.x = -0.45 + (0.34 - -0.45) * e;
        r.leftLeg.rotation.x = -0.75;
        r.rightLeg.rotation.x = 0.85;
        rShX = -0.18 + (-0.72 - -0.18) * e;
        rShZ = -1.10 + (-0.30 - -1.10) * e;
        swX = 0.95 + (1.05 - 0.95) * e;
        lShX = -0.18 + (-1.00 - -0.18) * e;
        lShZ = 1.06 + (0.24 - 1.06) * e;
      } else if (t < 0.86) {
        const p = (t - 0.34) / 0.52;
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 0.80 + (1.32 - 0.80) * e;
        r.torso.rotation.x = 0.36 + (0.06 - 0.36) * e;
        r.head.rotation.x = 0.34 + (0.04 - 0.34) * e;
        r.leftLeg.rotation.x = -0.75 * (1 - e);
        r.rightLeg.rotation.x = 0.85 * (1 - e);
        rShX = -0.72 + (-0.45 - -0.72) * e;
        rShZ = -0.30 + (-0.22 - -0.30) * e;
        swX = 1.05 + (0.50 - 1.05) * e;
        lShX = -1.00 + (-0.38 - -1.00) * e;
        lShZ = 0.24 + (0.25 - 0.24) * e;
      } else {
        const p = Math.min(1, (t - 0.86) / 0.29);
        const e = p * p * (3 - 2 * p);
        r.body.position.y = 1.32;
        r.torso.rotation.x = 0.06 * (1 - e);
        r.head.rotation.x = 0.04 * (1 - e);
        r.leftLeg.rotation.x = 0;
        r.rightLeg.rotation.x = 0;
        rShX = -0.45 + (-0.32 - -0.45) * e;
        rShZ = -0.22;
        swX = 0.50 + (0.45 - 0.50) * e;
        lShX = -0.38 + (-0.25 - -0.38) * e;
        lShZ = 0.25;
      }
    } else if (this.state === 'GRAB_EXECUTION') {
      const t = this.stateTimer;
      if (t < 0.78) {
        // Stage 1: Clamp onto knight and hoist high into the air with glowing left gauntlet!
        const p = t / 0.78;
        const e = 1 - Math.pow(1 - p, 2.4);
        const tX = -0.14 * e;
        r.torso.rotation.y = 0.28 * e;
        r.torso.rotation.x = tX;
        lShX = -1.48 + (-2.50 - -1.48) * e;
        lShZ = 0.14 + (0.08 - 0.14) * e;
        rShX = 0.16 + (0.28 - 0.16) * e;
        rShZ = -0.52 + (-0.42 - -0.52) * e;
        swX = -(tX + rShX) - 0.18;
      } else if (t < 1.44) {
        // Stage 2: Channel violet-crimson shockwave, then cock left arm back like a catapult!
        const wind = Math.max(0, (t - 1.10) / 0.34);
        const e = wind * wind * (3 - 2 * wind);
        const shake = Math.sin(t * 48) * 0.025 * (1 - wind);
        const tX = -0.18 - 0.12 * e + shake;
        r.torso.rotation.y = 0.28 + 0.62 * e;
        r.torso.rotation.x = tX;
        lShX = -2.50 - 0.42 * e + shake;
        lShZ = 0.08 + 0.35 * e;
        rShX = 0.30;
        rShZ = -0.48;
        swX = -(tX + rShX) - 0.18;
      } else if (t < 1.72) {
        // Stage 3: Explosive forward hurl flinging the knight across the Training Grounds!
        const p = (t - 1.44) / 0.28;
        const e = 1 - Math.pow(1 - p, 2.8);
        const tX = -0.30 + 0.58 * e;
        r.torso.rotation.y = 0.90 - 1.72 * e;
        r.torso.rotation.x = tX;
        lShX = -2.92 + 1.76 * e;
        lShZ = 0.43 - 0.85 * e;
        rShX = 0.30;
        rShZ = -0.48;
        swX = -(tX + rShX) - 0.18;
      } else {
        // Stage 4: Follow-through watching knight skid to a halt, then return smoothly to ready stance
        const p = Math.min(1, (t - 1.72) / 0.83);
        const e = p * p * (3 - 2 * p);
        r.torso.rotation.y = -0.82 * (1 - e);
        r.torso.rotation.x = 0.28 * (1 - e);
        lShX = -1.16 + (-0.25 - -1.16) * e;
        lShZ = -0.42 + (0.25 - -0.42) * e;
        rShX = 0.30 * (1 - e) - 0.32 * e;
        rShZ = -0.48 * (1 - e) - 0.22 * e;
        swX = -0.76 + (0.45 - -0.76) * e;
      }
    } else if (this.state === 'ATTACK') {
      const t = this.attackTimer;
      if (this.currentAttackKind === 'RED_SLAM') {
        if (t < 0.74) {
          const p = t / 0.74;
          const e = p * p * (3 - 2 * p);
          r.torso.rotation.x = -0.26 * e;
          rShX = -0.32 + (-2.48 - -0.32) * e;
          lShX = -0.25 + (-2.05 - -0.25) * e;
          swX = 0.45 + (-0.15 - 0.45) * e;
        } else if (t < 1.02) {
          const p = (t - 0.74) / 0.28;
          const e = p * p * (3 - 2 * p);
          r.torso.rotation.x = -0.26 + 0.66 * e;
          rShX = -2.48 + 1.98 * e;
          lShX = -2.05 + 1.45 * e;
          swX = -0.15 + 1.25 * e;
        } else {
          const p = Math.min(1, (t - 1.02) / 0.70);
          const e = p * p * (3 - 2 * p);
          r.torso.rotation.x = 0.40 * (1 - e);
          rShX = -0.50 + (-0.32 - -0.50) * e;
          lShX = -0.60 + (-0.25 - -0.60) * e;
          swX = 1.10 + (0.45 - 1.10) * e;
        }
      } else if (this.currentAttackKind === 'GRAB_LUNGE') {
        if (t < 0.78) {
          // Coiled predatory crouch: draw glowing left gauntlet wide back & brace legs to spring!
          const p = t / 0.78;
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.32 - 0.18 * e;
          r.torso.rotation.x = 0.30 * e;
          r.torso.rotation.y = 0.58 * e;
          r.head.rotation.x = -0.18 * e;
          r.leftLeg.rotation.x = 0.42 * e;
          r.rightLeg.rotation.x = -0.46 * e;
          lShX = -0.25 + (0.58 - -0.25) * e;
          lShZ = 0.25 + (0.68 - 0.25) * e;
          rShX = -0.32 + (0.38 - -0.32) * e;
          rShZ = -0.22 + (-0.48 - -0.22) * e;
        } else if (t <= 1.14) {
          // Explosive forward grab lunge: whip torso & drive glowing left gauntlet straight ahead!
          const p = (t - 0.78) / 0.36;
          const e = 1 - Math.pow(1 - p, 2.4);
          r.body.position.y = 1.14 + 0.06 * e;
          r.torso.rotation.x = 0.30 + 0.16 * e;
          r.torso.rotation.y = 0.58 - 1.14 * e;
          r.head.rotation.x = -0.18 + 0.10 * e;
          r.leftLeg.rotation.x = 0.42 - 0.94 * e;
          r.rightLeg.rotation.x = -0.46 + 1.02 * e;
          lShX = 0.58 + (-1.68 - 0.58) * e;
          lShZ = 0.93 + (-0.10 - 0.93) * e;
          rShX = 0.38;
          rShZ = -0.48;
        } else {
          // Whiff recovery back to balanced guard stance
          const p = Math.min(1, (t - 1.14) / 0.74);
          const e = p * p * (3 - 2 * p);
          r.body.position.y = 1.20 + (1.32 - 1.20) * e;
          r.torso.rotation.x = 0.46 * (1 - e);
          r.torso.rotation.y = -0.56 * (1 - e);
          r.head.rotation.x = -0.08 * (1 - e);
          r.leftLeg.rotation.x = -0.52 * (1 - e);
          r.rightLeg.rotation.x = 0.56 * (1 - e);
          lShX = -1.68 + (-0.25 - -1.68) * e;
          lShZ = -0.10 + (0.25 - -0.10) * e;
          rShX = 0.38 + (-0.32 - 0.38) * e;
          rShZ = -0.48 + (-0.22 - -0.48) * e;
        }
      } else if (t < 0.58) {
        // Clear, readable high-right windup!
        const p = t / 0.58;
        const e = p * (2 - p);
        const tX = -0.12 * e;
        r.torso.rotation.y = -0.82 * e;
        r.torso.rotation.x = tX;
        rShX = -0.32 + (-1.92 - -0.32) * e;
        rShY = -0.45 * e;
        rShZ = -0.22 + (-0.45 - -0.22) * e;
        const targetSwX = -(tX + rShX) - 0.28;
        swX = 0.45 + (targetSwX - 0.45) * e;
        swZ = -0.35 * e;
      } else if (t < 0.86) {
        // Single simple High-Right -> Center Chest -> Low-Left Diagonal Cleave!
        const p = Math.min(1, (t - 0.58) / 0.22);
        const e = p * p * (3 - 2 * p);
        const tX = -0.12 + 0.34 * e;
        r.torso.rotation.y = -0.82 + 1.80 * e;
        r.torso.rotation.x = tX;
        rShX = -1.92 + 1.28 * e;
        rShY = -0.45 + 1.12 * e;
        rShZ = -0.45 + 0.84 * e;
        swX = -(tX + rShX) + (-0.28 + 0.58 * e);
        swZ = -0.35 + 0.82 * e;
      } else {
        // Smooth recovery back to ready combat stance
        const p = Math.min(1, (t - 0.86) / 0.62);
        const e = p * p * (3 - 2 * p);
        r.torso.rotation.y = 0.98 * (1 - e);
        r.torso.rotation.x = 0.22 * (1 - e);
        rShX = -0.64 + (-0.32 - -0.64) * e;
        rShY = 0.67 * (1 - e);
        rShZ = 0.39 + (-0.22 - 0.39) * e;
        swX = 0.72 + (0.45 - 0.72) * e;
        swZ = 0.47 * (1 - e);
      }
    }

    r.rightShoulder.rotation.set(rShX, rShY, rShZ);
    r.swordPivot.rotation.set(swX, swY, swZ);
    r.leftShoulder.rotation.set(lShX, 0, lShZ);
  }
}
