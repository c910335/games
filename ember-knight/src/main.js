import * as THREE from 'three';
import { createArena } from './arena.js';
import { createPlayerKnight, createBossAshval, createBossVeyra, createTrainingDummy } from './models.js';
import {
  createBossBrum,
  createBossMalkai,
  createBossKaelvos,
  createBossMalgrath,
  createBossEldr,
  createBossAurelia,
  createBossNoxLuna,
  createBossSolaris,
} from './boss_models.js';
import { SoundEngine } from './audio.js';
import { BgmEngine } from './bgm.js';
import { SwordTrail, VfxSystem } from './vfx.js';
import { PlayerController } from './player.js';
import { BossController } from './boss.js';
import { VeyraController } from './bosses/veyra.js';
import {
  BrumController,
  MalkaiController,
  KaelvosController,
  MalgrathController,
  EldrController,
  AureliaController,
  SolarisController,
} from './bosses/lords.js';
import { NoxLunaController } from './bosses/nox_luna.js';
import { SparringController } from './sparring.js';
import { HudController } from './ui.js';
import {
  BOSS_ROSTER,
  getBossMeta,
  getNextPlayableBoss,
  loadProgress,
  markBossDefeated,
  resetProgress,
  isBossUnlocked,
} from './roster.js';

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

    // Characters, All 10 Bosses & Practice Automaton
    this.playerRig = createPlayerKnight();
    this.bossRigs = {
      ashval: createBossAshval(),
      veyra: createBossVeyra(),
      brum: createBossBrum(),
      malkai: createBossMalkai(),
      kaelvos: createBossKaelvos(),
      malgrath: createBossMalgrath(),
      eldr: createBossEldr(),
      aurelia: createBossAurelia(),
      nox_luna: createBossNoxLuna(),
      solaris: createBossSolaris(),
    };
    this.dummyRig = createTrainingDummy();
    this.dummyRig.root.position.set(0, 0, -4.5);
    this.dummyRig.root.visible = false;
    this.scene.add(this.playerRig.root);
    for (const [id, rig] of Object.entries(this.bossRigs)) {
      rig.root.visible = id === 'ashval';
      this.scene.add(rig.root);
      if (rig.luna) {
        rig.luna.root.visible = false;
        this.scene.add(rig.luna.root);
      }
    }
    this.scene.add(this.dummyRig.root);

    this.playerTrail = new SwordTrail(this.scene, 0xdbe9ff, 12);
    this.bossTrail = new SwordTrail(this.scene, 0xc4d0e6, 16);
    this.dummyTrail = new SwordTrail(this.scene, 0xead6a8, 12);

    this.player = new PlayerController(this.playerRig, this.vfx, this.sound, this.playerTrail);
    this.bosses = {
      ashval: new BossController(this.bossRigs.ashval, this.vfx, this.sound, this.bossTrail),
      veyra: new VeyraController(this.bossRigs.veyra, this.vfx, this.sound, this.bossTrail),
      brum: new BrumController(this.bossRigs.brum, this.vfx, this.sound, this.bossTrail),
      malkai: new MalkaiController(this.bossRigs.malkai, this.vfx, this.sound, this.bossTrail),
      kaelvos: new KaelvosController(this.bossRigs.kaelvos, this.vfx, this.sound, this.bossTrail),
      malgrath: new MalgrathController(this.bossRigs.malgrath, this.vfx, this.sound, this.bossTrail),
      eldr: new EldrController(this.bossRigs.eldr, this.vfx, this.sound, this.bossTrail),
      aurelia: new AureliaController(this.bossRigs.aurelia, this.vfx, this.sound, this.bossTrail),
      nox_luna: new NoxLunaController(this.bossRigs.nox_luna, this.vfx, this.sound, this.bossTrail),
      solaris: new SolarisController(this.bossRigs.solaris, this.vfx, this.sound, this.bossTrail),
    };
    this.selectedBossId = 'ashval';
    this.boss = this.bosses.ashval;
    this.bossRig = this.bossRigs.ashval;
    this.sparring = new SparringController(this.dummyRig, this.vfx, this.sound, this.dummyTrail);
    this.trainingDummy = this.sparring;
    this.progress = loadProgress();

    // Game State
    this.mode = 'TITLE'; // TITLE | PLAYING | RESULT
    this.isTraining = false;
    this.paused = false;
    this.lockedOn = true;
    this.lockTargetIndex = 0; // 0 = Primary Boss (Nox), 1 = Twin Partner (Luna)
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
    this.padRollHoldTime = 0;
    this.padNavCooldown = 0;
    this.padRightStickSwitchLatch = false;
    this.lastWheelSwitchMs = 0;

    this._bindEvents();
    this._bindUI();
    this.returnToTitle();

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this._loop(t));
  }

  _syncBossVisibility(activeId) {
    for (const [id, ctrl] of Object.entries(this.bosses)) {
      const show = id === activeId;
      ctrl.rig.root.visible = show;
      if (ctrl.rig.luna) {
        ctrl.rig.luna.root.visible = show;
      }
    }
  }

  selectBoss(bossId, { force = false } = {}) {
    if (!this.bosses[bossId]) return false;
    if (!force && !isBossUnlocked(bossId, this.progress)) return false;
    this.selectedBossId = bossId;
    this.boss = this.bosses[bossId];
    this.bossRig = this.boss.rig;

    const meta = getBossMeta(bossId);
    this.boss.reset();
    this._syncBossVisibility(bossId);
    this.arena.setTheme(meta.arenaTheme);
    this.arena.setPhase2(false);
    this.hud.setBossHeader(meta);
    this.hud.renderRoster(BOSS_ROSTER, this.selectedBossId, this.progress, isBossUnlocked, (id) => {
      this.sound.unlock();
      this.selectBoss(id);
    });
    return true;
  }

  returnToTitle() {
    this.mode = 'TITLE';
    this.isTraining = false;
    this.paused = false;
    this.lockTargetIndex = 0;
    this.pendingVictory = null;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.resultDelayTimer = 0;
    this.keys.clear();
    this.mouseRightDown = false;
    this._syncGamepadEdges();
    clearTimeout(this._resetConfirmTimer);
    const resetBtn = document.getElementById('reset-progress-btn');
    if (resetBtn) {
      resetBtn.classList.remove('confirming');
      resetBtn.textContent = '重置進度';
    }
    this.vfx.clearAll();
    this.bossTrail.clear();
    this.dummyTrail.clear();
    this.player.reset();
    this.dummyRig.root.visible = false;
    if (this.camera.fov !== 50) {
      this.camera.fov = 50;
      this.camera.updateProjectionMatrix();
    }
    this.progress = loadProgress();
    if (!isBossUnlocked(this.selectedBossId, this.progress)) {
      this.selectedBossId = 'ashval';
    }
    this.selectBoss(this.selectedBossId);
    this.hud.showTitle();
    if (this.sound.ctx && this.sound.ctx.state === 'running') {
      this.bgm.setMode('TITLE');
    }
  }

  _bindUI() {
    const startBtn = document.getElementById('start-btn');
    const trainingBtn = document.getElementById('training-btn');
    const resetProgressBtn = document.getElementById('reset-progress-btn');
    const enterBossBtn = document.getElementById('enter-boss-btn');
    const sparringToggleBtn = document.getElementById('sparring-toggle-btn');
    const retryBtn = document.getElementById('retry-btn');
    const nextBossBtn = document.getElementById('next-boss-btn');
    const backTitleBtn = document.getElementById('back-title-btn');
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

    this._resetConfirmTimer = null;
    if (resetProgressBtn) {
      resetProgressBtn.addEventListener('click', () => {
        this.sound.unlock();
        if (!resetProgressBtn.classList.contains('confirming')) {
          resetProgressBtn.classList.add('confirming');
          resetProgressBtn.textContent = '確認重置？';
          clearTimeout(this._resetConfirmTimer);
          this._resetConfirmTimer = setTimeout(() => {
            resetProgressBtn.classList.remove('confirming');
            resetProgressBtn.textContent = '重置進度';
          }, 3500);
          return;
        }
        clearTimeout(this._resetConfirmTimer);
        resetProgressBtn.classList.remove('confirming');
        resetProgressBtn.textContent = '重置進度';
        this.progress = resetProgress();
        this.selectedBossId = 'ashval';
        this.selectBoss('ashval');
        resetProgressBtn.blur();
      });
    }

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
      this.startMatch(this.selectedBossId);
    });

    nextBossBtn.addEventListener('click', () => {
      this.sound.unlock();
      const next = getNextPlayableBoss(this.selectedBossId);
      if (next && isBossUnlocked(next.id, this.progress)) {
        this.startMatch(next.id);
      }
    });

    backTitleBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.returnToTitle();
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
        if (this.isTraining) this.startTraining();
        else this.startMatch(this.selectedBossId);
      } else if (action === 'training') {
        this.startTraining();
      } else if (action === 'title') {
        this.returnToTitle();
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

      if (code === 'KeyC') {
        e.preventDefault();
        this.switchLockTarget();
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

    // Mouse wheel switches lock-on target during Twin Boss (#9 Nox & Luna)
    window.addEventListener(
      'wheel',
      (e) => {
        if (this.mode === 'PLAYING' && !this.paused && this.lockedOn && Math.abs(e.deltaY) > 4) {
          const now = performance.now();
          if (now - this.lastWheelSwitchMs > 160) {
            this.lastWheelSwitchMs = now;
            this.switchLockTarget();
          }
        }
      },
      { passive: true }
    );
  }

  getLockedTarget() {
    if (this.isTraining) return this.trainingDummy;
    if (this.boss && this.boss.partner && this.lockTargetIndex === 1 && this.boss.state !== 'DEAD') {
      return {
        pos: this.boss.partner.pos,
        rig: this.boss.partner.rig,
        state: this.boss.state,
        isPartner: true,
        label: this.boss.partner.name || '露娜',
      };
    }
    return this.boss;
  }

  switchLockTarget() {
    if (this.isTraining || !this.boss || !this.boss.partner || this.boss.state === 'DEAD') return false;
    this.lockedOn = true;
    this.lockTargetIndex = this.lockTargetIndex === 0 ? 1 : 0;
    return true;
  }

  _syncGamepadEdges() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    this.prevPadButtons = pad ? pad.buttons.map((b) => Boolean(b?.pressed)) : [];
    this.padRollHoldTime = 0;
  }

  startMatch(bossId = this.selectedBossId) {
    if (bossId && this.bosses[bossId]) {
      this.selectedBossId = bossId;
    }
    this.boss = this.bosses[this.selectedBossId];
    this.bossRig = this.boss.rig;
    const meta = getBossMeta(this.selectedBossId);

    this.mode = 'PLAYING';
    this.isTraining = false;
    this.paused = false;
    this.lockedOn = true;
    this.lockTargetIndex = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.resultDelayTimer = 0;
    this.pendingVictory = null;
    this.keys.clear();
    this.mouseRightDown = false;
    this._syncGamepadEdges();
    clearTimeout(this._resetConfirmTimer);
    const resetBtn = document.getElementById('reset-progress-btn');
    if (resetBtn) {
      resetBtn.classList.remove('confirming');
      resetBtn.textContent = '重置進度';
    }
    this.stats = { time: 0, parries: 0, criticals: 0, perfectDodges: 0, hitsTaken: 0 };

    this.vfx.clearAll();
    this.arena.setTheme(meta.arenaTheme);
    this.arena.setPhase2(false);
    this.dummyRig.root.visible = false;
    this.dummyTrail.clear();
    this.bossTrail.clear();
    this.player.reset();
    this.boss.reset();
    this._syncBossVisibility(this.selectedBossId);
    this.camYaw = 0;

    this.hud.setBossHeader(meta);
    this.hud.showGame(false);
    this.bgm.setBossTheme(meta.bgmTheme);
    this.bgm.setMode('PHASE1', true);
  }

  startTraining() {
    this.mode = 'PLAYING';
    this.isTraining = true;
    this.paused = false;
    this.lockedOn = true;
    this.lockTargetIndex = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.resultDelayTimer = 0;
    this.pendingVictory = null;
    this.keys.clear();
    this.mouseRightDown = false;
    this._syncGamepadEdges();
    clearTimeout(this._resetConfirmTimer);
    const resetBtn = document.getElementById('reset-progress-btn');
    if (resetBtn) {
      resetBtn.classList.remove('confirming');
      resetBtn.textContent = '重置進度';
    }

    this.vfx.clearAll();
    this.arena.setTheme('colosseum');
    this.arena.setPhase2(false);
    this._syncBossVisibility(null);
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

  _readInput(dt = 0.016) {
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

    // Gamepad Combat Support (Authentic Souls Mapping: B/Circle TAP-RELEASE = Roll, HOLD = Sprint!)
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      const lx = Math.abs(pad.axes[0]) > 0.18 ? pad.axes[0] : 0;
      const ly = Math.abs(pad.axes[1]) > 0.18 ? -pad.axes[1] : 0;
      if (lx !== 0 || ly !== 0) {
        moveX = lx;
        moveY = ly;
      }
      const rx = pad.axes[2] ?? 0;
      if (!this.lockedOn && Math.abs(rx) > 0.2) {
        this.camYaw -= rx * 0.05;
      } else if (this.lockedOn && this.boss?.partner) {
        // Right-stick horizontal flick switches lock-on target between Twins!
        if (Math.abs(rx) > 0.72) {
          if (!this.padRightStickSwitchLatch) {
            this.padRightStickSwitchLatch = true;
            this.switchLockTarget();
          }
        } else if (Math.abs(rx) < 0.32) {
          this.padRightStickSwitchLatch = false;
        }
      }

      const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
      const edgeDown = (idx) => pressed(idx) && !this.prevPadButtons[idx];
      const edgeUp = (idx) => !pressed(idx) && Boolean(this.prevPadButtons[idx]);

      if (pressed(4)) block = true; // LB / L1 Block
      if (pressed(7)) heavyHeld = true; // RT / R2 Hold to charge heavy

      // Authentic Souls B/Circle: hold >= 0.22s sprints smoothly with NO unwanted roll; quick tap-release (<0.28s) rolls!
      if (pressed(1)) {
        this.padRollHoldTime += dt;
        if (this.padRollHoldTime >= 0.22) {
          sprint = true;
        }
      } else {
        if (edgeUp(1) && this.padRollHoldTime < 0.28) {
          this.player.queueAction('ROLL');
        }
        this.padRollHoldTime = 0;
      }

      if (edgeDown(5)) this.player.queueAction('LIGHT'); // RB / R1
      if (edgeDown(7)) this.player.queueAction('HEAVY'); // RT / R2
      if (edgeDown(6)) this.player.queueAction('PARRY'); // LT / L2
      if (edgeDown(2)) this.player.queueAction('HEAL'); // X / Square
      if (edgeDown(11)) this.lockedOn = !this.lockedOn; // R3 Lock-on toggle
      if (edgeDown(14) || edgeDown(15)) this.switchLockTarget(); // D-Pad Left/Right switches Twin target
      if (edgeDown(9)) {
        // Start / Options opens Pause/Controls modal!
        const dialog = document.getElementById('controls-dialog');
        if (dialog && !dialog.open) dialog.showModal();
      }
      if (this.isTraining && edgeDown(8)) {
        // Select / Back toggles Sparring Automaton in Training Grounds
        const btn = document.getElementById('sparring-toggle-btn');
        if (btn) btn.click();
      }

      this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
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

  _pollMenuGamepad(dt) {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (!pad) return;

    if (this.padNavCooldown > 0) this.padNavCooldown = Math.max(0, this.padNavCooldown - dt);
    const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
    const edgeDown = (idx) => pressed(idx) && !this.prevPadButtons[idx];

    const ax = pad.axes[0] ?? 0;
    const ay = pad.axes[1] ?? 0;
    const navLeft = edgeDown(14) || (this.padNavCooldown <= 0 && ax < -0.55);
    const navRight = edgeDown(15) || (this.padNavCooldown <= 0 && ax > 0.55);
    const navUp = edgeDown(12) || (this.padNavCooldown <= 0 && ay < -0.55);
    const navDown = edgeDown(13) || (this.padNavCooldown <= 0 && ay > 0.55);
    const didNav = navLeft || navRight || navUp || navDown;
    if (didNav) this.padNavCooldown = 0.22;

    const dialog = document.getElementById('controls-dialog');

    // 1. Pause / Controls <dialog> open
    if (dialog && dialog.open) {
      const btns = [...dialog.querySelectorAll('.dialog-actions button')].filter((b) => !b.classList.contains('hidden'));
      let idx = btns.indexOf(document.activeElement);
      if (idx < 0) idx = btns.length - 1;
      if (navLeft || navUp) {
        idx = (idx - 1 + btns.length) % btns.length;
        btns[idx]?.focus();
      } else if (navRight || navDown) {
        idx = (idx + 1) % btns.length;
        btns[idx]?.focus();
      }
      if (edgeDown(0)) {
        btns[idx]?.click();
      } else if (edgeDown(1) || edgeDown(9)) {
        dialog.close('resume');
      }
      this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
      return;
    }

    // 2. Title Screen (Ten Lords Pantheon Roster + Start / Training)
    if (this.mode === 'TITLE') {
      const unlocked = BOSS_ROSTER.filter((b) => isBossUnlocked(b.id, this.progress));
      if (didNav && unlocked.length > 0) {
        let curIdx = unlocked.findIndex((b) => b.id === this.selectedBossId);
        if (curIdx < 0) curIdx = 0;
        if (navRight) curIdx = (curIdx + 1) % unlocked.length;
        else if (navLeft) curIdx = (curIdx - 1 + unlocked.length) % unlocked.length;
        else if (navDown) curIdx = Math.min(unlocked.length - 1, curIdx + 2);
        else if (navUp) curIdx = Math.max(0, curIdx - 2);
        this.sound.unlock();
        this.selectBoss(unlocked[curIdx].id);
        const selCard = document.querySelector(`.boss-card[data-boss-id="${unlocked[curIdx].id}"]`);
        selCard?.scrollIntoView({ block: 'nearest' });
      }
      if (edgeDown(0) || edgeDown(9)) {
        this.sound.unlock();
        this.startMatch();
      } else if (edgeDown(3)) {
        this.sound.unlock();
        this.startTraining();
      } else if (edgeDown(8)) {
        const resetBtn = document.getElementById('reset-progress-btn');
        if (resetBtn && !resetBtn.classList.contains('hidden')) resetBtn.click();
      }
      this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
      return;
    }

    // 3. Result Screen (Next Boss / Retry / Return to Pantheon)
    if (this.mode === 'RESULT') {
      const btns = [...document.querySelectorAll('#result-screen .result-btn-row button')].filter(
        (b) => !b.classList.contains('hidden')
      );
      if (btns.length > 0) {
        let idx = btns.indexOf(document.activeElement);
        if (idx < 0) {
          idx = 0;
          btns[0].focus();
        }
        if (navLeft || navUp) {
          idx = (idx - 1 + btns.length) % btns.length;
          btns[idx]?.focus();
        } else if (navRight || navDown) {
          idx = (idx + 1) % btns.length;
          btns[idx]?.focus();
        }
        if (edgeDown(0)) {
          btns[idx]?.click();
        } else if (edgeDown(1)) {
          document.getElementById('back-title-btn')?.click();
        }
      }
      this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
    }
  }

  _callbacks() {
    return {
      isTraining: this.isTraining,
      onHitBoss: (damage, poiseDamage, isHeavy, isCharged = false, hitPartner = false) => {
        let displayedDamage = damage;
        let parriedByBoss = false;
        const cbs = this._callbacks();
        if (this.isTraining) {
          this.sparring.takeDamage(damage, poiseDamage, cbs, this.player.pos);
          if (isCharged) this.hud.showTrainingCallout('滿蓄力重擊！', 'gold');
        } else {
          const prevParryFlag = this.boss._parriedPlayerThisHit;
          this.boss._parriedPlayerThisHit = false;
          const dealt = this.boss.takeDamage(damage, poiseDamage, cbs, {
            isHeavy,
            isCharged,
            hitPartner,
            playerPos: this.player.pos,
          });
          if (this.boss._parriedPlayerThisHit) {
            parriedByBoss = true;
            this.boss._parriedPlayerThisHit = false;
            this.player.receiveBossParry(this.boss, cbs);
          } else {
            this.boss._parriedPlayerThisHit = prevParryFlag;
            if (typeof dealt === 'number') displayedDamage = dealt;
          }
        }
        if (parriedByBoss) {
          this.hitstopTimer = 0.14;
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.48);
          this.hud.flashParry();
          return;
        }
        this.hud.addBossDamageNumber(displayedDamage);
        this.hitstopTimer = isCharged ? 0.11 : isHeavy ? 0.065 : 0.032;
        this.shakeIntensity = Math.max(this.shakeIntensity, isCharged ? 0.48 : isHeavy ? 0.28 : 0.12);
      },
      onBossParriedPlayer: () => {
        this.hitstopTimer = 0.14;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.48);
        this.hud.flashParry();
      },
      onBossStagger: (fromParry) => {
        if (this.isTraining && !fromParry) {
          this.hud.showTrainingCallout('失衡破防！可按左鍵致命一擊', 'gold');
        }
        this.hitstopTimer = fromParry ? 0.15 : 0.1;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.42);
      },
      onParrySuccess: () => {
        if (this.isTraining) {
          this.hud.showTrainingCallout('格擋成功！', 'gold');
        } else {
          this.stats.parries += 1;
        }
        this.hud.flashParry();
      },
      onPerfectDodge: () => {
        if (this.isTraining) {
          this.hud.showTrainingCallout('完美閃避！', 'cyan');
        } else {
          this.stats.perfectDodges += 1;
        }
      },
      onBlock: () => {
        this.hitstopTimer = 0.04;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.22);
      },
      onPartialParry: (dmg = 0) => {
        if (this.isTraining) {
          this.hud.showTrainingCallout('勉強格擋', 'danger');
        } else {
          this.stats.hitsTaken += 1;
        }
        this.hitstopTimer = 0.065;
        this.shakeIntensity = Math.max(this.shakeIntensity, 0.34);
        if (dmg > 0) this.hud.flashDamage();
      },
      onGuardBreak: () => {
        if (this.isTraining) {
          this.hud.showTrainingCallout('防禦崩潰！', 'danger');
        }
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
        if (this.isTraining) {
          this.hud.showTrainingCallout('致命一擊！', 'gold');
        } else {
          this.stats.criticals += 1;
        }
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
      onReviveSilence: () => {
        this.bgm.setMode('SILENT');
      },
      onPhaseChange: (phase) => {
        this.arena.setPhase(phase);
        this.bgm.setMode(phase >= 3 ? 'PHASE3' : 'PHASE2', true);
        this.shakeIntensity = Math.max(this.shakeIntensity, phase >= 3 ? 0.50 : 0.35);
      },
      onPhase2Start: () => {
        this.arena.setPhase(2);
        this.bgm.setMode('PHASE2', true);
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
    const isPhaseTrans = !this.isTraining && this.boss?.state === 'PHASE_TRANSITION';
    const activeTarget = this.getLockedTarget();
    const critTarget = this.isTraining ? this.trainingDummy : this.boss;
    const baseDist = !this.isTraining && this.boss?.cameraDist ? this.boss.cameraDist : 7.8;
    const baseHeight = !this.isTraining && this.boss?.cameraHeight ? this.boss.cameraHeight : 3.9;
    const baseLookY = !this.isTraining && this.boss?.cameraLookY ? this.boss.cameraLookY : 1.75;
    const airborneLift = activeTarget && activeTarget.pos.y > 0.5 ? Math.min(2.6, activeTarget.pos.y * 0.55) : 0;

    let targetDist = isCrit
      ? 5.2 + (critTarget?.staggerStyle === 'giant_prone' ? 1.4 : (critTarget?.critStandOffBonus ?? 0))
      : isGrab
      ? 6.2
      : baseDist + airborneLift * 1.55 + (isPhaseTrans ? 1.35 : 0);
    let targetHeight = isCrit
      ? 2.2
      : isGrab
      ? 2.9
      : baseHeight + airborneLift * 0.88 + (isPhaseTrans ? 0.45 : 0);

    const yawTarget = isCrit && critTarget ? critTarget : activeTarget;
    if (this.lockedOn && yawTarget && yawTarget.state !== 'DEAD') {
      const dx = this.player.pos.x - yawTarget.pos.x;
      const dz = this.player.pos.z - yawTarget.pos.z;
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
    if (isCrit && critTarget) {
      if (critTarget.staggerStyle === 'giant_prone' && critTarget.rig?.critSigil) {
        const headPos = new THREE.Vector3();
        critTarget.rig.critSigil.getWorldPosition(headPos);
        desiredLook.lerpVectors(this.player.pos, headPos, 0.55);
        desiredLook.y = 1.55;
      } else {
        desiredLook.lerpVectors(this.player.pos, critTarget.pos, 0.6);
        desiredLook.y += 1.65;
      }
    } else if (isGrab) {
      const lookWeight = this.player.stateTimer >= 1.54 ? 0.32 : 0.6;
      desiredLook.lerpVectors(this.player.pos, this.boss.pos, lookWeight);
      desiredLook.y += this.player.stateTimer >= 1.54 ? 1.25 : 1.85;
    } else if (this.lockedOn && activeTarget && activeTarget.state !== 'DEAD') {
      desiredLook.lerpVectors(this.player.pos, activeTarget.pos, 0.42);
      desiredLook.y += baseLookY + airborneLift * 0.26;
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

    // Dynamic FOV punch during critical hit, grab execution, or dramatic phase transitions
    const targetFov = isCrit ? 43 : isGrab ? 45 : isPhaseTrans ? (this.boss.swingFlags?.burst ? 52 : 47) : 50;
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
      this._pollMenuGamepad(rawDt);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.elapsed += rawDt;

    if (this.mode === 'PLAYING') {
      if (!this.isTraining && this.pendingVictory === null) {
        this.stats.time += rawDt;
      }

      const activeTarget = this.isTraining ? this.trainingDummy : this.boss;
      const lockedTarget = this.getLockedTarget();

      // Hitstop freeze frames for crunchy impact feel
      if (this.hitstopTimer > 0) {
        this.hitstopTimer -= rawDt;
      } else {
        const input = this._readInput(rawDt);
        const cbs = this._callbacks();
        this.player.update(rawDt, input, this.camYaw, activeTarget, cbs, lockedTarget);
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
                  {
                    damage: proj.damage,
                    staminaDrain: 35,
                    parryable: false,
                    fire: true,
                    knockback: 3.0,
                    threatDir: { x: -proj.dir.x, z: -proj.dir.z },
                  },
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
                    {
                      damage: fw.damage,
                      staminaDrain: 44,
                      parryable: false,
                      fire: true,
                      knockback: 3.4,
                      threatPos: { x: pl.x, z: pl.z },
                    },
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
          let nextBoss = null;
          if (this.pendingVictory) {
            this.progress = markBossDefeated(this.selectedBossId, this.stats.time);
            nextBoss = getNextPlayableBoss(this.selectedBossId);
          }
          this.hud.showResult(this.pendingVictory, this.stats, nextBoss);
          this._syncGamepadEdges();
          this.bgm.setMode(this.pendingVictory ? 'VICTORY' : 'DEFEAT');
        }
      }

      this._updateCamera(rawDt);
      this.arena.update(rawDt, this.elapsed, this.camera.position, this.player.pos, this.camCurrentLook);
      this.hud.update(rawDt, this.player, activeTarget, this.camera, this.lockedOn, this.isTraining, lockedTarget);
    } else {
      this._pollMenuGamepad(rawDt);
      this._updateCamera(rawDt);
      this.arena.update(rawDt, this.elapsed);
    }

    this.renderer.render(this.scene, this.camera);
  }
}

window.__emberGame = new EmberKnightGame();
