import * as THREE from 'three';
import { createArena } from './arena.js';
import { createPlayerKnight, createBossAshval, createTrainingDummy } from './models.js';
import { SoundEngine } from './audio.js';
import { BgmEngine } from './bgm.js';
import { SwordTrail, VfxSystem } from './vfx.js';
import { PlayerController } from './player.js';
import { BossController } from './boss.js';
import { SparringController } from './sparring.js';
import { HudController } from './ui.js';

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

// Fallback for <dialog closedby="any"> on browsers without closedby support (per modern-web-guidance)
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e, dialog)) dialog.close();
    });
  }
}

class EmberKnightGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 160);

    // Core systems
    this.arena = createArena(this.scene);
    this.sound = new SoundEngine();
    this.bgm = new BgmEngine(this.sound);
    this.vfx = new VfxSystem(this.scene);
    this.hud = new HudController();

    // Characters & Practice Dummy
    this.playerRig = createPlayerKnight();
    this.bossRig = createBossAshval();
    this.dummyRig = createTrainingDummy();
    this.dummyRig.root.position.set(0, 0, -4.5);
    this.dummyRig.root.visible = false;
    this.scene.add(this.playerRig.root);
    this.scene.add(this.bossRig.root);
    this.scene.add(this.dummyRig.root);

    this.playerTrail = new SwordTrail(this.scene, 0xdbe9ff, 12);
    this.bossTrail = new SwordTrail(this.scene, 0xc4d0e6, 16);
    this.dummyTrail = new SwordTrail(this.scene, 0xead6a8, 12);

    this.player = new PlayerController(this.playerRig, this.vfx, this.sound, this.playerTrail);
    this.boss = new BossController(this.bossRig, this.vfx, this.sound, this.bossTrail);
    this.sparring = new SparringController(this.dummyRig, this.vfx, this.sound, this.dummyTrail);
    this.trainingDummy = this.sparring;

    // Game State
    this.mode = 'TITLE'; // TITLE | PLAYING | RESULT
    this.isTraining = false;
    this.paused = false;
    this.lockedOn = true;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.elapsed = 0;
    this.resultDelayTimer = 0;
    this.pendingVictory = null;

    // Camera state
    this.camYaw = 0;
    this.camPitch = 0.28;
    this.camCurrentPos = new THREE.Vector3(0, 6, 17);
    this.camCurrentLook = new THREE.Vector3(0, 1.5, 0);

    // Combat stats
    this.stats = { time: 0, parries: 0, criticals: 0, perfectDodges: 0, hitsTaken: 0 };

    // Input state
    this.keys = new Set();
    this.mouseRightDown = false;
    this.prevPadButtons = [];

    this._bindEvents();
    this._bindUI();
    this.hud.showTitle();

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _bindUI() {
    const startBtn = document.getElementById('start-btn');
    const trainingBtn = document.getElementById('training-btn');
    const enterBossBtn = document.getElementById('enter-boss-btn');
    const sparringToggleBtn = document.getElementById('sparring-toggle-btn');
    const retryBtn = document.getElementById('retry-btn');
    const bgmBtn = document.getElementById('bgm-btn');
    const muteBtn = document.getElementById('mute-btn');
    const helpBtn = document.getElementById('help-btn');
    const dialog = document.getElementById('controls-dialog');

    // Start subtle fog-gate cathedral drone on first interaction while on Title Screen
    // (Skip if the user clicked directly on Start/Training so Title chords don't overlap Phase 1!)
    const wakeTitleBgm = (e) => {
      window.removeEventListener('pointerdown', wakeTitleBgm);
      if (e.target && e.target.closest('#start-btn, #training-btn')) return;
      if (this.mode === 'TITLE') {
        this.sound.unlock();
        this.bgm.setMode('TITLE');
      }
    };
    window.addEventListener('pointerdown', wakeTitleBgm);

    startBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.startMatch();
    });

    trainingBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.startTraining();
    });

    enterBossBtn.addEventListener('click', () => {
      this.sound.unlock();
      enterBossBtn.blur();
      this.startMatch();
    });

    sparringToggleBtn.addEventListener('click', () => {
      this.sound.unlock();
      const on = this.sparring.setAttackEnabled(!this.sparring.attackEnabled);
      sparringToggleBtn.textContent = on ? '人偶攻擊：開' : '人偶攻擊：關';
      sparringToggleBtn.blur();
    });

    retryBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.startMatch();
    });

    bgmBtn.addEventListener('click', () => {
      this.sound.unlock();
      const on = this.bgm.toggleEnabled();
      bgmBtn.textContent = on ? 'BGM：開' : 'BGM：關';
      bgmBtn.blur();
    });

    muteBtn.addEventListener('click', () => {
      const muted = this.sound.toggleMute();
      muteBtn.textContent = muted ? '音效：關' : '音效：開';
      muteBtn.blur();
    });

    // Ensure fallback when Invoker Commands aren't natively supported
    if (!('commandForElement' in HTMLButtonElement.prototype)) {
      helpBtn.addEventListener('click', () => {
        if (!dialog.open) dialog.showModal();
      });
    }

    // Pause automatically while modal dialog is open
    const syncPauseFromDialog = () => {
      this.paused = dialog.open;
      this.bgm.setDucked(dialog.open);
      if (dialog.open) {
        dialog.scrollTop = 0;
        requestAnimationFrame(() => {
          dialog.scrollTop = 0;
        });
      }
    };
    const observer = new MutationObserver(syncPauseFromDialog);
    observer.observe(dialog, { attributes: true, attributeFilter: ['open'] });

    dialog.addEventListener('close', () => {
      const action = dialog.returnValue;
      dialog.returnValue = '';
      this.paused = false;
      this.bgm.setDucked(false);
      // Blur invoker button after native focus restoration so Enter during gameplay doesn't re-open modal
      queueMicrotask(() => {
        if (document.activeElement === helpBtn) {
          helpBtn.blur();
        }
      });
      if (action === 'restart') {
        this.startMatch();
      } else if (action === 'training') {
        this.startTraining();
      }
    });
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });

    // Prevent context menu so right-click blocking feels seamless
    window.addEventListener('contextmenu', (e) => {
      if (this.mode === 'PLAYING') e.preventDefault();
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;

      if (code === 'Escape' && this.mode === 'PLAYING') {
        const dialog = document.getElementById('controls-dialog');
        if (!dialog.open) {
          e.preventDefault();
          dialog.showModal();
        }
        return;
      }

      if (this.mode !== 'PLAYING' || this.paused) return;
      this.sound.unlock();

      if (code === 'Tab') {
        e.preventDefault();
        this.lockedOn = !this.lockedOn;
        return;
      }

      const wasDown = this.keys.has(code);
      this.keys.add(code);
      if (wasDown) return;

      if (code === 'Space') {
        e.preventDefault();
        this.player.queueAction('ROLL');
      } else if (code === 'KeyJ') {
        this.player.queueAction('LIGHT');
      } else if (code === 'KeyE' || code === 'KeyK') {
        this.player.queueAction('HEAVY');
      } else if (code === 'KeyF' || code === 'KeyQ') {
        this.player.queueAction('PARRY');
      } else if (code === 'KeyR') {
        this.player.queueAction('HEAL');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseRightDown = false;
    });

    // Suspend Web Audio & clear inputs when tab is hidden to prevent background BGM stutter
    this._audioWasRunningBeforeHide = false;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.keys.clear();
        this.mouseRightDown = false;
        const ctx = this.sound.ctx;
        if (ctx && ctx.state === 'running') {
          this._audioWasRunningBeforeHide = true;
          ctx.suspend().catch(() => {});
        }
      } else if (this._audioWasRunningBeforeHide) {
        this._audioWasRunningBeforeHide = false;
        const ctx = this.sound.ctx;
        if (ctx && ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.mode !== 'PLAYING' || this.paused) return;
      this.sound.unlock();
      if (e.button === 0) {
        this.player.queueAction('LIGHT');
      } else if (e.button === 1) {
        e.preventDefault();
        this.lockedOn = !this.lockedOn;
      } else if (e.button === 2) {
        this.mouseRightDown = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) {
        this.mouseRightDown = false;
      }
    });

    // Subtle free-camera orbit with mouse movement when unlocked
    window.addEventListener('mousemove', (e) => {
      if (this.mode === 'PLAYING' && !this.paused && !this.lockedOn) {
        this.camYaw -= e.movementX * 0.0045;
      }
    });
  }

  startMatch() {
    this.mode = 'PLAYING';
    this.isTraining = false;
    this.paused = false;
    this.lockedOn = true;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.resultDelayTimer = 0;
    this.pendingVictory = null;
    this.keys.clear();
    this.mouseRightDown = false;
    this.stats = { time: 0, parries: 0, criticals: 0, perfectDodges: 0, hitsTaken: 0 };

    this.vfx.clearAll();
    this.arena.setPhase2(false);
    this.bossRig.root.visible = true;
    this.dummyRig.root.visible = false;
    this.dummyTrail.clear();
    this.player.reset();
    this.boss.reset();
    this.camYaw = 0;

    this.hud.showGame(false);
    this.bgm.setMode('PHASE1');
  }

  startTraining() {
    this.mode = 'PLAYING';
    this.isTraining = true;
    this.paused = false;
    this.lockedOn = true;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.resultDelayTimer = 0;
    this.pendingVictory = null;
    this.keys.clear();
    this.mouseRightDown = false;

    this.vfx.clearAll();
    this.arena.setPhase2(false);
    this.bossRig.root.visible = false;
    this.bossTrail.clear();
    this.dummyRig.root.visible = true;
    this.sparring.reset();

    const sparringToggleBtn = document.getElementById('sparring-toggle-btn');
    if (sparringToggleBtn) {
      sparringToggleBtn.textContent = this.sparring.attackEnabled ? '人偶攻擊：開' : '人偶攻擊：關';
    }

    this.player.reset();
    this.player.pos.set(0, 0, 1.0);
    this.camYaw = 0;

    this.hud.showGame(true);
    this.bgm.setMode('TITLE');
  }

  _readInput() {
    let moveX = 0;
    let moveY = 0;
    if (this.keys.has('KeyA')) moveX -= 1;
    if (this.keys.has('KeyD')) moveX += 1;
    if (this.keys.has('KeyW')) moveY += 1;
    if (this.keys.has('KeyS')) moveY -= 1;

    // Unlocked arrow camera rotation fallback
    if (!this.lockedOn) {
      if (this.keys.has('ArrowLeft')) this.camYaw += 0.04;
      if (this.keys.has('ArrowRight')) this.camYaw -= 0.04;
    }

    let block = this.mouseRightDown || this.keys.has('KeyL');
    let sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    let heavyHeld = this.keys.has('KeyE') || this.keys.has('KeyK');

    // Optional Gamepad support (Standard Xbox/PS Souls mapping!)
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      const lx = Math.abs(pad.axes[0]) > 0.18 ? pad.axes[0] : 0;
      const ly = Math.abs(pad.axes[1]) > 0.18 ? -pad.axes[1] : 0;
      if (lx !== 0 || ly !== 0) {
        moveX = lx;
        moveY = ly;
      }
      if (!this.lockedOn && Math.abs(pad.axes[2]) > 0.2) {
        this.camYaw -= pad.axes[2] * 0.05;
      }
      if (pad.buttons[4]?.pressed) block = true; // LB / L1 Block
      if (pad.buttons[1]?.pressed) sprint = true; // B / Circle hold
      if (pad.buttons[7]?.pressed) heavyHeld = true; // RT / R2 Hold to charge heavy

      const edge = (idx) => Boolean(pad.buttons[idx]?.pressed && !this.prevPadButtons[idx]);
      if (edge(1)) this.player.queueAction('ROLL'); // B / Circle
      if (edge(5)) this.player.queueAction('LIGHT'); // RB / R1
      if (edge(7)) this.player.queueAction('HEAVY'); // RT / R2
      if (edge(6)) this.player.queueAction('PARRY'); // LT / L2
      if (edge(2)) this.player.queueAction('HEAL'); // X / Square
      if (edge(11)) this.lockedOn = !this.lockedOn; // R3

      this.prevPadButtons = pad.buttons.map((b) => b.pressed);
    }

    return {
      moveX,
      moveY,
      block,
      sprint,
      heavyHeld,
      lockedOn: this.lockedOn,
    };
  }

  _callbacks() {
    return {
      isTraining: this.isTraining,
      onHitBoss: (damage, poiseDamage, isHeavy, isCharged = false) => {
        if (this.isTraining) {
          this.sparring.takeDamage(damage, poiseDamage, this._callbacks(), this.player.pos);
        } else {
          this.boss.takeDamage(damage, poiseDamage, this._callbacks());
        }
        this.hud.addBossDamageNumber(damage);
        this.hitstopTimer = isCharged ? 0.11 : isHeavy ? 0.065 : 0.032;
        this.shakeIntensity = Math.max(this.shakeIntensity, isCharged ? 0.48 : isHeavy ? 0.28 : 0.12);
      },
      onBossStagger: (fromParry) => {
        this.hitstopTimer = fromParry ? 0.15 : 0.1;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
      },
      onParrySuccess: () => {
        if (!this.isTraining) this.stats.parries += 1;
        this.hud.flashParry();
      },
      onPerfectDodge: () => {
        if (!this.isTraining) this.stats.perfectDodges += 1;
      },
      onBlock: () => {
        this.hitstopTimer = 0.04;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.22);
      },
      onPartialParry: (dmg = 0) => {
        if (!this.isTraining) this.stats.hitsTaken += 1;
        this.hitstopTimer = 0.065;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.34);
        if (dmg > 0) this.hud.flashDamage();
      },
      onGuardBreak: () => {
        this.hitstopTimer = 0.09;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.45);
        this.hud.flashDamage();
      },
      onPlayerDamaged: (dmg = 0) => {
        if (!this.isTraining) this.stats.hitsTaken += 1;
        this.hitstopTimer = 0.055;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.28);
        if (dmg > 0) this.hud.flashDamage();
      },
      onBossGrabCatch: () => {
        this.hitstopTimer = 0.07;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
        this.hud.flashDamage();
      },
      onCriticalStart: () => {
        if (!this.isTraining) this.stats.criticals += 1;
        const target = this.isTraining ? this.sparring : this.boss;
        target.enterCriticalVictim();
      },
      onCriticalStage1: (dmg) => {
        if (this.isTraining) {
          this.sparring.takeDamage(dmg, 0, this._callbacks(), this.player.pos);
        } else {
          // Defer lethal kill to Stage 2 pull-out so Riposte animation finishes cleanly without double _die()
          this.boss.takeDamage(dmg, 0, this._callbacks(), { preventLethal: true });
        }
        this.hud.addBossDamageNumber(dmg);
        this.hitstopTimer = 0.08;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.34);
      },
      onCriticalStage2: (dmg) => {
        if (this.isTraining) {
          this.sparring.takeDamage(dmg, 0, this._callbacks(), this.player.pos);
          this.hud.addBossDamageNumber(dmg);
        } else if (this.boss.state !== 'DEAD') {
          this.boss.takeDamage(dmg, 0, this._callbacks());
          this.hud.addBossDamageNumber(dmg);
        }
        this.hitstopTimer = 0.14;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.6);
        this.hud.flashParry();
      },
      onCriticalEnd: () => {
        if (this.isTraining) {
          this.sparring.exitCriticalVictim();
        } else {
          this.boss.exitCriticalVictim(this._callbacks());
        }
      },
      onPhase2Start: () => {
        this.arena.setPhase2(true);
        this.bgm.setMode('PHASE2');
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.35);
      },
      onCameraShake: (amount) => {
        this.shakeIntensity = Math.max(this.shakeIntensity, amount);
      },
      onPlayerDeath: () => {
        if (this.pendingVictory !== null) return;
        this.bgm.setMode('SILENT');
        this.pendingVictory = false;
        this.resultDelayTimer = 1.65;
      },
      onBossDeath: () => {
        if (this.pendingVictory !== null) return;
        this.bgm.setMode('SILENT');
        this.pendingVictory = true;
        this.resultDelayTimer = 2.45;
      },
    };
  }

  _updateCamera(dt) {
    if (this.mode === 'TITLE') {
      // Dramatic circling vista of the Low Poly Colosseum & Ashval
      const angle = this.elapsed * 0.22;
      this.camera.position.set(Math.sin(angle) * 14.5, 5.2, Math.cos(angle) * 14.5 - 2.0);
      this.camera.lookAt(0, 2.2, -3.5);
      return;
    }

    const isCrit = this.player.state === 'CRITICAL';
    const isGrab = this.player.state === 'GRABBED';
    const activeTarget = this.isTraining ? this.trainingDummy : this.boss;
    let targetDist = isCrit ? 5.2 : isGrab ? 6.0 : 7.8;
    let targetHeight = isCrit ? 2.2 : isGrab ? 2.9 : 3.9;

    if (this.lockedOn && activeTarget && activeTarget.state !== 'DEAD') {
      const dx = this.player.pos.x - activeTarget.pos.x;
      const dz = this.player.pos.z - activeTarget.pos.z;
      const desiredYaw = Math.atan2(dx, dz) + (isCrit ? 0.88 : isGrab ? 0.78 : 0.14);
      this.camYaw = lerpAngle(this.camYaw, desiredYaw, Math.min(1, dt * (isCrit || isGrab ? 8 : 5.5)));
    }

    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);
    const shoulderOffset = this.lockedOn && !isCrit && !isGrab ? 0.72 : 0;

    const desiredPos = new THREE.Vector3(
      this.player.pos.x + Math.sin(this.camYaw) * targetDist + rightX * shoulderOffset,
      this.player.pos.y + targetHeight,
      this.player.pos.z + Math.cos(this.camYaw) * targetDist + rightZ * shoulderOffset
    );

    const desiredLook = new THREE.Vector3();
    if (isCrit && activeTarget) {
      desiredLook.lerpVectors(this.player.pos, activeTarget.pos, 0.6);
      desiredLook.y += 1.65;
    } else if (isGrab) {
      const lookWeight = this.player.stateTimer >= 1.54 ? 0.32 : 0.6;
      desiredLook.lerpVectors(this.player.pos, this.boss.pos, lookWeight);
      desiredLook.y += this.player.stateTimer >= 1.54 ? 1.25 : 1.85;
    } else if (this.lockedOn && activeTarget && activeTarget.state !== 'DEAD') {
      desiredLook.lerpVectors(this.player.pos, activeTarget.pos, 0.42);
      desiredLook.y += 1.75;
    } else {
      desiredLook.copy(this.player.pos);
      desiredLook.y += 1.65;
    }

    const smooth = Math.min(1, dt * 8.5);
    this.camCurrentPos.lerp(desiredPos, smooth);
    this.camCurrentLook.lerp(desiredLook, smooth);

    // Apply decaying trauma camera shake
    const shakePos = this.camCurrentPos.clone();
    if (this.shakeIntensity > 0.001) {
      const s = this.shakeIntensity * 0.42;
      shakePos.x += (Math.random() * 2 - 1) * s;
      shakePos.y += (Math.random() * 2 - 1) * s;
      shakePos.z += (Math.random() * 2 - 1) * s;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.9);
    }

    // Dynamic FOV punch during critical hit or grab execution
    const targetFov = isCrit ? 43 : isGrab ? 45 : 50;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 7);
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(shakePos);
    this.camera.lookAt(this.camCurrentLook);
  }

  _loop(now) {
    requestAnimationFrame((t) => this._loop(t));
    const rawDt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.paused) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.elapsed += rawDt;

    if (this.mode === 'PLAYING') {
      if (!this.isTraining && this.pendingVictory === null) {
        this.stats.time += rawDt;
      }

      const activeTarget = this.isTraining ? this.trainingDummy : this.boss;

      // Hitstop freeze frames for crunchy impact feel
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= rawDt;
      } else {
        const input = this._readInput();
        const cbs = this._callbacks();
        this.player.update(rawDt, input, this.camYaw, activeTarget, cbs);
        if (this.isTraining) {
          this.sparring.update(rawDt, this.player, cbs);
          this.vfx.update(rawDt, null);
        } else {
          this.boss.update(rawDt, this.player, cbs);
          this.vfx.update(
            rawDt,
            (proj) => {
              if (this.pendingVictory !== null) return false;
              // Exact oriented-box (OBB) collision matching the 3.4m x 0.55m flame wall!
              const dx = this.player.pos.x - proj.group.position.x;
              const dz = this.player.pos.z - proj.group.position.z;
              const along = dx * proj.dir.x + dz * proj.dir.z;
              const across = dx * -proj.dir.z + dz * proj.dir.x;
              if (Math.abs(along) < proj.halfDepth && Math.abs(across) < proj.halfWidth) {
                this.player.receiveBossAttack(
                  { damage: proj.damage, staminaDrain: 35, parryable: false, fire: true, knockback: 3.0 },
                  this.boss,
                  cbs
                );
                return true;
              }
              return false;
            },
            () => {
              this.sound.playGroundSlam(true);
              this.shakeIntensity = Math.max(this.shakeIntensity, 0.44);
            },
            (fw) => {
              if (this.pendingVictory !== null) return false;
              for (const pl of fw.pillars) {
                const d = Math.hypot(this.player.pos.x - pl.x, this.player.pos.z - pl.z);
                if (d <= fw.pillarRadius) {
                  this.player.receiveBossAttack(
                    { damage: fw.damage, staminaDrain: 44, parryable: false, fire: true, knockback: 3.4 },
                    this.boss,
                    cbs
                  );
                  return true;
                }
              }
              return false;
            }
          );
        }
      }

      if (!this.isTraining && this.pendingVictory !== null) {
        this.resultDelayTimer -= rawDt;
        if (this.resultDelayTimer <= 0) {
          this.mode = 'RESULT';
          this.hud.showResult(this.pendingVictory, this.stats);
          this.bgm.setMode(this.pendingVictory ? 'VICTORY' : 'DEFEAT');
        }
      }

      this._updateCamera(rawDt);
      this.arena.update(rawDt, this.elapsed, this.camera.position, this.player.pos, this.camCurrentLook);
      this.hud.update(rawDt, this.player, activeTarget, this.camera, this.lockedOn, this.isTraining);
    } else {
      this._updateCamera(rawDt);
      this.arena.update(rawDt, this.elapsed);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.__emberGame = new EmberKnightGame();
