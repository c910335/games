import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createArena, ARENA_RADIUS } from './arena.js';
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
import { AshvalController } from './bosses/ashval.js';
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
  markBossRushComplete,
  isBossRushUnlocked,
  isNightmareUnlocked,
  getAvailableDifficulties,
  resetProgress,
  isBossUnlocked,
  getHighestUnlockedBossId,
  loadSettings,
  saveSettings,
  resolvePreferredLang,
  LANG_STORAGE_KEYS,
} from './roster.js';
import { t, setLang, cycleLang, applyStaticI18n } from './i18n.js';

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

    // Characters, Lazy-Built Bosses (builds on demand & caches!) & Practice Automaton
    this.playerRig = createPlayerKnight();
    this.bossFactories = {
      ashval: () => {
        const rig = createBossAshval();
        return { rig, ctrl: new AshvalController(rig, this.vfx, this.sound, this.bossTrail) };
      },
      veyra: () => {
        const rig = createBossVeyra();
        return { rig, ctrl: new VeyraController(rig, this.vfx, this.sound, this.bossTrail) };
      },
      brum: () => {
        const rig = createBossBrum();
        return { rig, ctrl: new BrumController(rig, this.vfx, this.sound, this.bossTrail) };
      },
      malkai: () => {
        const rig = createBossMalkai();
        return { rig, ctrl: new MalkaiController(rig, this.vfx, this.sound, this.bossTrail) };
      },
      kaelvos: () => {
        const rig = createBossKaelvos();
        return { rig, ctrl: new KaelvosController(rig, this.vfx, this.sound, this.bossTrail) };
      },
      malgrath: () => {
        const rig = createBossMalgrath();
        return { rig, ctrl: new MalgrathController(rig, this.vfx, this.sound, this.bossTrail) };
      },
      eldr: () => {
        const rig = createBossEldr();
        return { rig, ctrl: new EldrController(rig, this.vfx, this.sound, this.bossTrail) };
      },
      aurelia: () => {
        const rig = createBossAurelia();
        return { rig, ctrl: new AureliaController(rig, this.vfx, this.sound, this.bossTrail) };
      },
      nox_luna: () => {
        const rig = createBossNoxLuna();
        return { rig, ctrl: new NoxLunaController(rig, this.vfx, this.sound, this.bossTrail) };
      },
      solaris: () => {
        const rig = createBossSolaris();
        return { rig, ctrl: new SolarisController(rig, this.vfx, this.sound, this.bossTrail) };
      },
    };
    this.bossRigs = {};
    this.bosses = {};

    this.dummyRig = createTrainingDummy();
    this.dummyRig.root.position.set(0, 0, -4.5);
    this.dummyRig.root.visible = false;
    this.scene.add(this.playerRig.root);
    this.scene.add(this.dummyRig.root);

    this.playerTrail = new SwordTrail(this.scene, 0xdbe9ff, 12);
    this.bossTrail = new SwordTrail(this.scene, 0xc4d0e6, 16);
    this.dummyTrail = new SwordTrail(this.scene, 0xead6a8, 12);

    this.player = new PlayerController(this.playerRig, this.vfx, this.sound, this.playerTrail);
    this.selectedBossId = 'ashval';
    this._ensureBoss('ashval');
    this.boss = this.bosses.ashval;
    this.bossRig = this.bossRigs.ashval;
    this.sparring = new SparringController(this.dummyRig, this.vfx, this.sound, this.dummyTrail);
    this.trainingDummy = this.sparring;
    this.settings = loadSettings();
    if (this.settings.difficulty === 'nightmare' && !isNightmareUnlocked()) {
      this.settings.difficulty = 'normal';
    }
    this.progress = loadProgress(this.settings.difficulty);
    this.composer = null;
    this.bloomPass = null;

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
    this.resultInputGraceTimer = 0;
    this.resultMidRushVictory = false;
    this.pendingVictory = null;
    this._programmaticPointerUnlock = false;
    this._titleBgmWoken = false;
    this.introTimer = 0;
    this.introDuration = 1.6;
    this._prevFlasks = 3;

    // Ten Lords Boss Rush State
    this.bossRushActive = false;
    this.bossRushIndex = 0;
    this.bossRushFlasks = 3;
    this.bossRushStats = { time: 0, parries: 0, criticals: 0, perfectDodges: 0, hitsTaken: 0, flasksUsed: 0 };

    // Camera state
    this.camYaw = 0;
    this.camPitch = 0.28;
    this.camCurrentPos = new THREE.Vector3(0, 6, 17);
    this.camCurrentLook = new THREE.Vector3(0, 1.5, 0);

    // Combat stats
    this.stats = { time: 0, parries: 0, criticals: 0, perfectDodges: 0, hitsTaken: 0, flasksUsed: 0 };

    // Input state
    this.keys = new Set();
    this.mouseRightDown = false;
    this._activeGamepadIndex = -1;
    this.prevPadButtons = [];
    this.padRollHoldTime = 0;
    this.padDidSprint = false;
    this.padSuppressRollUntilRelease = false;
    this.padNavCooldown = 0;
    this.padRightStickSwitchLatch = false;
    this.lastWheelSwitchMs = 0;

    setLang(this.settings.lang);
    this._bindEvents();
    this._bindUI();
    this._applySettings(false);
    this.returnToTitle();
    this._refreshLocalizedUI();

    this.lastTime = performance.now();
    requestAnimationFrame((tNow) => this._loop(tNow));
  }

  _ensureComposer() {
    if (this.composer) return this.composer;
    const dpr = Math.min(window.devicePixelRatio, 2);
    const maxSamples = this.renderer.capabilities?.maxSamples || 0;
    const rt = new THREE.WebGLRenderTarget(
      Math.max(1, Math.floor(window.innerWidth * dpr)),
      Math.max(1, Math.floor(window.innerHeight * dpr)),
      {
        type: THREE.HalfFloatType,
        samples: Math.min(4, maxSamples),
      }
    );
    const composer = new EffectComposer(this.renderer, rt);
    composer.setPixelRatio(dpr);
    composer.setSize(window.innerWidth, window.innerHeight);
    composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.26,
      0.40,
      0.94
    );
    composer.addPass(this.bloomPass);
    composer.addPass(new OutputPass());
    this.composer = composer;
    return composer;
  }

  _renderFrame() {
    if (this.settings.bloom) {
      this._ensureComposer().render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  _getActiveGamepad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      if (p && p.connected !== false) return p;
    }
    return null;
  }

  _rumble(strong = 0.5, weak = 0.3, durationMs = 120) {
    if (!this.settings.gamepadRumble) return;
    const pad = this._getActiveGamepad();
    const act = pad?.vibrationActuator;
    if (!act || typeof act.playEffect !== 'function') return;
    try {
      const p = act.playEffect('dual-rumble', {
        startDelay: 0,
        duration: durationMs,
        strongMagnitude: Math.max(0, Math.min(1, strong)),
        weakMagnitude: Math.max(0, Math.min(1, weak)),
      });
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch {
      // Ignore unsupported gamepad haptics
    }
  }

  _addShake(amount) {
    const mult = this.settings.reducedShake ? 0.25 : 1.0;
    this.shakeIntensity = Math.max(this.shakeIntensity, amount * mult);
  }

  _exitPointerLock() {
    if (document.pointerLockElement && typeof document.exitPointerLock === 'function') {
      this._programmaticPointerUnlock = true;
      try {
        document.exitPointerLock();
      } catch {
        this._programmaticPointerUnlock = false;
      }
    }
  }

  skipIntro() {
    if (this.introTimer > 0) {
      this.introTimer = 0;
      this.hud.setIntroHintVisible(false);
    }
  }

  setLanguage(lang) {
    this.settings.lang = setLang(lang);
    saveSettings(this.settings, { persistLang: true });
    this._refreshLocalizedUI();
  }

  _refreshLocalizedUI() {
    applyStaticI18n();
    this.hud.setDifficultyLabel(this.settings.difficulty, isNightmareUnlocked());
    if (this.mode === 'TITLE') {
      const leadEl = document.getElementById('controls-dialog-lead');
      if (leadEl) leadEl.textContent = t('dialogLeadTitle');
      const resumeEl = document.getElementById('dialog-resume-btn');
      if (resumeEl) resumeEl.textContent = t('dialogClose');
    }
    this.hud.setBossHeader(getBossMeta(this.selectedBossId));
    this.hud.renderRoster(BOSS_ROSTER, this.selectedBossId, this.progress, isBossUnlocked, (id) => {
      this.sound.unlock();
      if (id !== this.selectedBossId) this.sound.playUiSelect();
      this.selectBoss(id);
    }, this.settings.difficulty);
    this._syncTouchNotice();
    const sparringBtn = document.getElementById('sparring-toggle-btn');
    if (sparringBtn) sparringBtn.textContent = this.sparring.getModeLabel();
    if (this.bossRushActive && this.mode === 'PLAYING' && this.hud.bossRushPill) {
      this.hud.bossRushPill.textContent = t('bossRushPill', this.bossRushIndex + 1, BOSS_ROSTER.length);
    }
    if (this.mode === 'RESULT') {
      this.hud.refreshResultLocalization();
    }
  }

  _syncTouchNotice() {
    const el = document.getElementById('touch-device-notice');
    if (!el) return;
    const isCoarse = Boolean(window.matchMedia?.('(pointer: coarse)')?.matches);
    const hasGamepad = Boolean(this._getActiveGamepad());
    el.classList.toggle('hidden', !(isCoarse && !hasGamepad));
  }

  _getBaseFov() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    if (aspect < 0.85) {
      const k = Math.max(0, Math.min(1, (aspect - 0.45) / 0.40));
      return THREE.MathUtils.lerp(66, 50, k);
    }
    return 50;
  }

  _autoPauseIfPlaying() {
    if (this.mode === 'PLAYING' && !this.isTraining && !this.paused && this.pendingVictory === null) {
      this._openMenuDialog();
    }
  }

  _applySettings(persist = true) {
    const nmUnlocked = isNightmareUnlocked();
    if (this.settings.difficulty === 'nightmare' && !nmUnlocked) {
      this.settings.difficulty = 'normal';
    }
    if (persist) saveSettings(this.settings);
    this.bgm.setEnabled(this.settings.bgmEnabled);
    this.bgm.setVolume(this.settings.bgmVolume / 100);
    this.sound.setMuted(!this.settings.sfxEnabled);
    this.sound.setVolume(this.settings.sfxVolume / 100);
    this.hud.reducedFlash = Boolean(this.settings.reducedShake);
    this.hud.setDifficultyLabel(this.settings.difficulty, nmUnlocked);
    this.progress = loadProgress(this.settings.difficulty);
    if (this.mode === 'TITLE') {
      clearTimeout(this._resetConfirmTimer);
      const resetBtn = document.getElementById('reset-progress-btn');
      if (resetBtn) {
        resetBtn.classList.remove('confirming');
        resetBtn.textContent = t('resetProgress');
      }
      if (!isBossUnlocked(this.selectedBossId, this.progress)) {
        this.selectedBossId = getHighestUnlockedBossId(this.progress);
        this.selectBoss(this.selectedBossId);
      } else {
        this.hud.renderRoster(BOSS_ROSTER, this.selectedBossId, this.progress, isBossUnlocked, (id) => {
          this.sound.unlock();
          if (id !== this.selectedBossId) this.sound.playUiSelect();
          this.selectBoss(id);
        }, this.settings.difficulty);
      }
    }
    if (!this.settings.pointerLock) this._exitPointerLock();

    const syncRange = (id, valId, val, fmt) => {
      const el = document.getElementById(id);
      const out = document.getElementById(valId);
      const label = fmt(val);
      if (el) {
        el.value = String(val);
        const min = Number(el.min || 0);
        const max = Number(el.max || 100);
        const pct = max > min ? Math.max(0, Math.min(100, ((Number(val) - min) / (max - min)) * 100)) : 0;
        el.style.setProperty('--slider-progress', `${pct.toFixed(1)}%`);
        el.setAttribute('aria-valuetext', label);
      }
      if (out) out.textContent = label;
    };
    const syncCheck = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.checked = Boolean(val);
    };
    syncCheck('setting-bgm-enabled', this.settings.bgmEnabled);
    syncRange('setting-bgm-vol', 'setting-bgm-vol-val', this.settings.bgmVolume, (v) => `${v}%`);
    syncCheck('setting-sfx-enabled', this.settings.sfxEnabled);
    syncRange('setting-sfx-vol', 'setting-sfx-vol-val', this.settings.sfxVolume, (v) => `${v}%`);
    syncRange('setting-mouse-sens', 'setting-mouse-sens-val', this.settings.mouseSensitivity, (v) => `${Number(v).toFixed(1)}×`);
    syncCheck('setting-pointer-lock', this.settings.pointerLock);
    syncCheck('setting-bloom', this.settings.bloom);
    syncCheck('setting-reduced-shake', this.settings.reducedShake);
    syncCheck('setting-rumble', this.settings.gamepadRumble);
    const langSel = document.getElementById('setting-language');
    if (langSel) langSel.value = this.settings.lang;
  }

  _ensureBoss(bossId) {
    if (!this.bossFactories[bossId]) return null;
    if (!this.bosses[bossId]) {
      const { rig, ctrl } = this.bossFactories[bossId]();
      rig.root.visible = false;
      this.scene.add(rig.root);
      if (rig.luna) {
        rig.luna.root.visible = false;
        this.scene.add(rig.luna.root);
      }
      this.bossRigs[bossId] = rig;
      this.bosses[bossId] = ctrl;
    }
    return this.bosses[bossId];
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
    if (!this.bossFactories[bossId]) return false;
    if (!force && !isBossUnlocked(bossId, this.progress)) return false;
    this._ensureBoss(bossId);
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
      if (id !== this.selectedBossId) this.sound.playUiSelect();
      this.selectBoss(id);
    }, this.settings.difficulty);
    return true;
  }

  returnToTitle() {
    this.mode = 'TITLE';
    this.isTraining = false;
    this.bossRushActive = false;
    this.paused = false;
    this.lockTargetIndex = 0;
    this.pendingVictory = null;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.resultDelayTimer = 0;
    this.introTimer = 0;
    this.keys.clear();
    this.mouseRightDown = false;
    this._exitPointerLock();
    this._syncGamepadEdges();
    clearTimeout(this._resetConfirmTimer);
    const resetBtn = document.getElementById('reset-progress-btn');
    if (resetBtn) {
      resetBtn.classList.remove('confirming');
      resetBtn.textContent = t('resetProgress');
    }
    this.vfx.clearAll();
    this.bossTrail.clear();
    this.dummyTrail.clear();
    this.player.reset();
    this.playerRig.root.visible = false;
    this.sparring.reset();
    this.dummyRig.root.visible = false;
    this._titleCamSnap = true;
    const baseFov = this._getBaseFov();
    if (Math.abs(this.camera.fov - baseFov) > 0.05) {
      this.camera.fov = baseFov;
      this.camera.updateProjectionMatrix();
    }
    this.progress = loadProgress(this.settings.difficulty);
    this.hud.setDifficultyLabel(this.settings.difficulty, isNightmareUnlocked());
    if (!isBossUnlocked(this.selectedBossId, this.progress)) {
      this.selectedBossId = getHighestUnlockedBossId(this.progress);
    }
    this.hud.showTitle();
    this.selectBoss(this.selectedBossId);
    this._syncTouchNotice();
    if (this.sound.ctx && this.sound.ctx.state === 'running') {
      this.bgm.setMode('TITLE');
    }
  }

  _bindUI() {
    const startBtn = document.getElementById('start-btn');
    const bossRushBtn = document.getElementById('boss-rush-btn');
    const trainingBtn = document.getElementById('training-btn');
    const difficultyToggleBtn = document.getElementById('difficulty-toggle-btn');
    const langToggleBtn = document.getElementById('lang-toggle-btn');
    const resetProgressBtn = document.getElementById('reset-progress-btn');
    const enterBossBtn = document.getElementById('enter-boss-btn');
    const sparringToggleBtn = document.getElementById('sparring-toggle-btn');
    const retryBtn = document.getElementById('retry-btn');
    const nextBossBtn = document.getElementById('next-boss-btn');
    const backTitleBtn = document.getElementById('back-title-btn');
    const helpBtn = document.getElementById('help-btn');
    const titleMenuBtn = document.getElementById('title-menu-btn');
    const dialog = document.getElementById('controls-dialog');

    // Start subtle fog-gate cathedral drone on first interaction (mouse, keyboard, or gamepad) while on Title Screen
    this._wakeTitleBgm = () => {
      if (this._titleBgmWoken || this.mode !== 'TITLE') return;
      this._titleBgmWoken = true;
      this.sound.unlock();
      this.bgm.setMode('TITLE');
    };
    const wakeTitleBgmPointer = (e) => {
      window.removeEventListener('pointerdown', wakeTitleBgmPointer);
      if (e.target && e.target.closest('#start-btn, #boss-rush-btn, #training-btn')) {
        this._titleBgmWoken = true;
        return;
      }
      this._wakeTitleBgm();
    };
    window.addEventListener('pointerdown', wakeTitleBgmPointer);

    startBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.bossRushActive = false;
      this.startMatch();
    });

    if (bossRushBtn) {
      bossRushBtn.addEventListener('click', () => {
        this.sound.unlock();
        if (isBossRushUnlocked(this.progress)) {
          this.startBossRush();
        }
      });
    }

    trainingBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.startTraining();
    });

    const cycleDifficulty = (delta = 1) => {
      const order = getAvailableDifficulties();
      const curIdx = Math.max(0, order.indexOf(this.settings.difficulty));
      this.settings.difficulty = order[(curIdx + delta + order.length) % order.length];
      this._applySettings(true);
    };
    this._cycleDifficulty = cycleDifficulty;

    if (difficultyToggleBtn) {
      difficultyToggleBtn.addEventListener('click', (e) => {
        this.sound.unlock();
        this.sound.playUiSelect();
        cycleDifficulty(1);
        if (e.detail > 0) difficultyToggleBtn.blur();
      });
    }

    if (langToggleBtn) {
      langToggleBtn.addEventListener('click', (e) => {
        this.sound.unlock();
        this.sound.playUiSelect();
        this.settings.lang = cycleLang();
        saveSettings(this.settings, { persistLang: true });
        this._refreshLocalizedUI();
        if (e.detail > 0) langToggleBtn.blur();
      });
    }

    this._resetConfirmTimer = null;
    if (resetProgressBtn) {
      resetProgressBtn.addEventListener('click', () => {
        this.sound.unlock();
        if (!resetProgressBtn.classList.contains('confirming')) {
          resetProgressBtn.classList.add('confirming');
          resetProgressBtn.textContent = t('resetConfirm');
          clearTimeout(this._resetConfirmTimer);
          this._resetConfirmTimer = setTimeout(() => {
            resetProgressBtn.classList.remove('confirming');
            resetProgressBtn.textContent = t('resetProgress');
          }, 3500);
          return;
        }
        clearTimeout(this._resetConfirmTimer);
        resetProgressBtn.classList.remove('confirming');
        resetProgressBtn.textContent = t('resetProgress');
        this.progress = resetProgress(this.settings.difficulty);
        this.selectedBossId = 'ashval';
        this.selectBoss('ashval');
        resetProgressBtn.blur();
      });
    }

    enterBossBtn.addEventListener('click', () => {
      this.sound.unlock();
      enterBossBtn.blur();
      this.bossRushActive = false;
      this.startMatch();
    });

    sparringToggleBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.sparring.cycleMode();
      sparringToggleBtn.textContent = this.sparring.getModeLabel();
      sparringToggleBtn.blur();
    });

    retryBtn.addEventListener('click', () => {
      this.sound.unlock();
      if (this.bossRushActive) {
        this.startBossRush();
      } else {
        this.startMatch(this.selectedBossId);
      }
    });

    nextBossBtn.addEventListener('click', () => {
      this.sound.unlock();
      if (this.bossRushActive) {
        this._advanceBossRush();
        return;
      }
      const next = getNextPlayableBoss(this.selectedBossId);
      if (next && isBossUnlocked(next.id, this.progress)) {
        this.startMatch(next.id);
      }
    });

    backTitleBtn.addEventListener('click', () => {
      this.sound.unlock();
      this.returnToTitle();
    });

    // Dialog Tabs (Game Settings -> Controls -> Boss Guide -> Changelog)
    const tabSettingsBtn = document.getElementById('tab-settings-btn');
    const tabGuideBtn = document.getElementById('tab-guide-btn');
    const tabBossBtn = document.getElementById('tab-boss-btn');
    const tabChangelogBtn = document.getElementById('tab-changelog-btn');
    const panelSettings = document.getElementById('panel-settings');
    const panelGuide = document.getElementById('panel-guide');
    const panelBoss = document.getElementById('panel-boss');
    const panelChangelog = document.getElementById('panel-changelog');
    const dialogBody = document.querySelector('#controls-dialog .dialog-body');
    const dialogTabEntries = [
      { key: 'settings', btn: tabSettingsBtn, panel: panelSettings },
      { key: 'guide', btn: tabGuideBtn, panel: panelGuide },
      { key: 'boss', btn: tabBossBtn, panel: panelBoss },
      { key: 'changelog', btn: tabChangelogBtn, panel: panelChangelog },
    ];
    const switchDialogTab = (tab) => {
      for (const entry of dialogTabEntries) {
        const active = entry.key === tab;
        entry.btn?.classList.toggle('active', active);
        entry.btn?.setAttribute('aria-selected', active ? 'true' : 'false');
        entry.panel?.classList.toggle('hidden', !active);
      }
      if (dialogBody) dialogBody.scrollTop = 0;
    };
    for (const entry of dialogTabEntries) {
      entry.btn?.addEventListener('click', () => {
        this.sound.playUiSelect();
        switchDialogTab(entry.key);
      });
      entry.btn?.addEventListener('keydown', (e) => {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        const idx = dialogTabEntries.indexOf(entry);
        const next = dialogTabEntries[(idx + (e.key === 'ArrowRight' ? 1 : -1) + dialogTabEntries.length) % dialogTabEntries.length];
        switchDialogTab(next.key);
        next.btn?.focus();
      });
    }

    // Settings Controls Listeners
    document.getElementById('setting-language')?.addEventListener('change', (e) => {
      this.setLanguage(e.target.value);
    });
    document.getElementById('setting-bgm-enabled')?.addEventListener('change', (e) => {
      this.settings.bgmEnabled = Boolean(e.target.checked);
      if (this.settings.bgmEnabled) this.sound.unlock();
      this._applySettings(true);
    });
    document.getElementById('setting-bgm-vol')?.addEventListener('input', (e) => {
      this.settings.bgmVolume = Number(e.target.value);
      this._applySettings(true);
    });
    document.getElementById('setting-sfx-enabled')?.addEventListener('change', (e) => {
      this.settings.sfxEnabled = Boolean(e.target.checked);
      if (this.settings.sfxEnabled) this.sound.unlock();
      this._applySettings(true);
    });
    document.getElementById('setting-sfx-vol')?.addEventListener('input', (e) => {
      this.settings.sfxVolume = Number(e.target.value);
      this._applySettings(true);
    });
    document.getElementById('setting-mouse-sens')?.addEventListener('input', (e) => {
      this.settings.mouseSensitivity = Number(e.target.value);
      this._applySettings(true);
    });
    document.getElementById('setting-pointer-lock')?.addEventListener('change', (e) => {
      this.settings.pointerLock = Boolean(e.target.checked);
      this._applySettings(true);
    });
    document.getElementById('setting-bloom')?.addEventListener('change', (e) => {
      this.settings.bloom = Boolean(e.target.checked);
      this._applySettings(true);
    });
    document.getElementById('setting-reduced-shake')?.addEventListener('change', (e) => {
      this.settings.reducedShake = Boolean(e.target.checked);
      this._applySettings(true);
    });
    document.getElementById('setting-rumble')?.addEventListener('change', (e) => {
      this.settings.gamepadRumble = Boolean(e.target.checked);
      this._applySettings(true);
    });

    // Pause automatically while modal dialog is open & adapt copy/actions for Title Screen vs Combat
    const syncDialogButtons = () => {
      const onTitle = this.mode === 'TITLE';
      document.getElementById('dialog-title-btn')?.classList.toggle('hidden', onTitle);
      document.getElementById('dialog-restart-btn')?.classList.toggle('hidden', onTitle);
      const leadEl = document.getElementById('controls-dialog-lead');
      if (leadEl) leadEl.textContent = onTitle ? t('dialogLeadTitle') : t('dialogLead');
      const resumeEl = document.getElementById('dialog-resume-btn');
      if (resumeEl) resumeEl.textContent = onTitle ? t('dialogClose') : t('dialogResume');
    };
    this._openMenuDialog = () => {
      syncDialogButtons();
      if (!dialog.open) {
        dialog.showModal();
        this.paused = true;
        this.bgm.setDucked(true);
        this._exitPointerLock();
      }
    };
    helpBtn.addEventListener('click', syncDialogButtons, { capture: true });
    titleMenuBtn?.addEventListener('click', syncDialogButtons, { capture: true });

    // Ensure fallback when Invoker Commands aren't natively supported
    if (!('commandForElement' in HTMLButtonElement.prototype)) {
      helpBtn.addEventListener('click', () => this._openMenuDialog());
      titleMenuBtn?.addEventListener('click', () => this._openMenuDialog());
    }

    const syncPauseFromDialog = () => {
      this.paused = dialog.open;
      this.bgm.setDucked(dialog.open);
      syncDialogButtons();
      if (dialog.open) {
        this._exitPointerLock();
        dialog.scrollTop = 0;
        if (dialogBody) dialogBody.scrollTop = 0;
        requestAnimationFrame(() => {
          dialog.scrollTop = 0;
          if (dialogBody) dialogBody.scrollTop = 0;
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
      // Sync gamepad edges & suppress B/Circle release so closing Menu with B NEVER triggers a roll!
      this._syncGamepadEdges();
      // Blur invoker button after native focus restoration so Enter during gameplay doesn't re-open modal
      queueMicrotask(() => {
        if (document.activeElement === helpBtn || document.activeElement === titleMenuBtn) {
          document.activeElement.blur();
        }
      });
      if (action === 'restart') {
        if (this.isTraining) this.startTraining();
        else if (this.bossRushActive) this.startBossRush();
        else this.startMatch(this.selectedBossId);
      } else if (action === 'title') {
        this.returnToTitle();
      }
    });
  }

  _bindEvents() {
    window.addEventListener('resize', () => {
      const dpr = Math.min(window.devicePixelRatio, 2);
      this.camera.aspect = window.innerWidth / window.innerHeight;
      if (this.mode === 'TITLE') {
        this.camera.fov = this._getBaseFov();
      }
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      if (this.composer) {
        this.composer.setPixelRatio(dpr);
        this.composer.setSize(window.innerWidth, window.innerHeight);
      }
    });

    // Prevent context menu so right-click blocking feels seamless
    window.addEventListener('contextmenu', (e) => {
      if (this.mode === 'PLAYING') e.preventDefault();
    });

    // Auto-pause if user presses Esc to exit Free-Cam Pointer Lock (browser consumes Esc before keydown!)
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement) {
        if (this._programmaticPointerUnlock) {
          this._programmaticPointerUnlock = false;
          return;
        }
        if (this.mode === 'PLAYING' && !this.paused && !this.lockedOn) {
          this._openMenuDialog();
        }
      }
    });

    window.addEventListener('keydown', (e) => {
      const code = e.code;

      if (code === 'Escape' && (this.mode === 'PLAYING' || this.mode === 'TITLE')) {
        const dialog = document.getElementById('controls-dialog');
        if (dialog && !dialog.open) {
          e.preventDefault();
          this._openMenuDialog();
        }
        return;
      }

      // Keyboard navigation on Title Screen (clamped Up/Down roster browse + Enter to start + wake BGM!)
      if (this.mode === 'TITLE') {
        const dialog = document.getElementById('controls-dialog');
        if (dialog && dialog.open) return;
        this._wakeTitleBgm();
        if (code === 'ArrowDown' || code === 'ArrowUp') {
          const unlocked = BOSS_ROSTER.filter((b) => isBossUnlocked(b.id, this.progress));
          if (unlocked.length > 0) {
            e.preventDefault();
            let curIdx = unlocked.findIndex((b) => b.id === this.selectedBossId);
            if (curIdx < 0) curIdx = 0;
            const nextIdx =
              code === 'ArrowDown'
                ? Math.min(unlocked.length - 1, curIdx + 1)
                : Math.max(0, curIdx - 1);
            if (nextIdx !== curIdx) {
              this.selectBoss(unlocked[nextIdx].id);
              const selCard = document.querySelector(`.boss-card[data-boss-id="${unlocked[nextIdx].id}"]`);
              selCard?.scrollIntoView({ block: 'nearest' });
            }
          }
          return;
        }
        if (code === 'Enter' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) {
          const active = document.activeElement;
          const isOtherActionControl =
            active &&
            active !== document.body &&
            active.id !== 'start-btn' &&
            !active.classList.contains('boss-card') &&
            ['BUTTON', 'A', 'SELECT', 'INPUT'].includes(active.tagName);
          if (!isOtherActionControl) {
            e.preventDefault();
            const cardBossId = active?.classList?.contains('boss-card') ? active.dataset.bossId : null;
            this.sound.unlock();
            this.bossRushActive = false;
            this.startMatch(cardBossId || this.selectedBossId);
          }
          return;
        }
        return;
      }

      // Keyboard left/right button switch on Result Screen
      if (this.mode === 'RESULT' && (code === 'ArrowLeft' || code === 'ArrowRight')) {
        const btns = [...document.querySelectorAll('#result-screen .result-btn-row button')].filter(
          (b) => !b.classList.contains('hidden')
        );
        if (btns.length > 0) {
          e.preventDefault();
          let idx = btns.indexOf(document.activeElement);
          if (idx < 0) {
            const backIdx = this.resultDefaultBack ? btns.findIndex((b) => b.id === 'back-title-btn') : -1;
            idx = backIdx >= 0 ? backIdx : 0;
          } else {
            idx = (idx + (code === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length;
          }
          btns[idx]?.focus();
        }
        return;
      }

      if (this.mode !== 'PLAYING' || this.paused) return;
      this.sound.unlock();

      // Consume the intro-skip keypress cleanly so Space/Tab/J/F never trigger frame-1 rolls/attacks/unlocks!
      if (this.introTimer > 0) {
        if (code === 'Space' || code === 'Tab') e.preventDefault();
        this.skipIntro();
        return;
      }

      if (code === 'Tab') {
        e.preventDefault();
        this.lockedOn = !this.lockedOn;
        if (this.lockedOn) {
          this._exitPointerLock();
          this.camPitch = 0.28;
        }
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
      } else if (this.isTraining && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (code === 'KeyT') {
          e.preventDefault();
          document.getElementById('sparring-toggle-btn')?.click();
        } else if (code === 'KeyB') {
          e.preventDefault();
          document.getElementById('enter-boss-btn')?.click();
        }
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseRightDown = false;
      this._autoPauseIfPlaying();
    });

    // Suspend Web Audio, clear inputs & auto-pause Boss combat when tab is hidden
    this._audioWasRunningBeforeHide = false;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.keys.clear();
        this.mouseRightDown = false;
        this._autoPauseIfPlaying();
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

    const syncPreferredLang = () => {
      const next = resolvePreferredLang();
      if (next && next !== this.settings.lang) {
        this.settings.lang = setLang(next);
        this._refreshLocalizedUI();
      }
    };
    window.addEventListener('storage', (e) => {
      if (e.key === null || LANG_STORAGE_KEYS.includes(e.key)) {
        syncPreferredLang();
      }
    });
    window.addEventListener('pageshow', (e) => {
      if (e.persisted) syncPreferredLang();
    });

    window.addEventListener('gamepadconnected', () => {
      this._syncTouchNotice();
      this._syncGamepadEdges();
    });
    window.addEventListener('gamepaddisconnected', () => {
      this._syncTouchNotice();
      this._syncGamepadEdges();
    });

    this.canvas.addEventListener('mousedown', (e) => {
      if (this.mode !== 'PLAYING' || this.paused) return;
      this.sound.unlock();
      if (this.introTimer > 0) {
        this.skipIntro();
        return;
      }
      if (e.button !== 1 && this.settings.pointerLock && !this.lockedOn && document.pointerLockElement !== this.canvas) {
        try {
          this.canvas.requestPointerLock?.();
        } catch {
          // Ignore pointer lock rejection
        }
      }
      if (e.button === 0) {
        this.player.queueAction('LIGHT');
      } else if (e.button === 1) {
        e.preventDefault();
        this.lockedOn = !this.lockedOn;
        if (this.lockedOn) {
          this._exitPointerLock();
          this.camPitch = 0.28;
        }
      } else if (e.button === 2) {
        this.mouseRightDown = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 2) {
        this.mouseRightDown = false;
      }
    });

    // Free-camera orbit with mouse movement (full 360° yaw + wide vertical pitch only when unlocked!)
    window.addEventListener('mousemove', (e) => {
      if (this.mode !== 'PLAYING' || this.paused || this.lockedOn) return;
      const dx = THREE.MathUtils.clamp(e.movementX || 0, -80, 80);
      const dy = THREE.MathUtils.clamp(e.movementY || 0, -60, 60);
      this.camYaw -= dx * 0.0045 * this.settings.mouseSensitivity;
      this.camPitch = THREE.MathUtils.clamp(
        this.camPitch + dy * 0.0042 * this.settings.mouseSensitivity,
        -0.68,
        1.08
      );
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
    if (!this.lockedOn) {
      this.lockedOn = true;
      this._exitPointerLock();
      this.camPitch = 0.28;
    }
    this.lockTargetIndex = this.lockTargetIndex === 0 ? 1 : 0;
    return true;
  }

  _syncGamepadEdges() {
    const pad = this._getActiveGamepad();
    this._activeGamepadIndex = pad ? pad.index : -1;
    this.prevPadButtons = pad ? pad.buttons.map((b) => Boolean(b?.pressed)) : [];
    this.padRollHoldTime = 0;
    this.padDidSprint = false;
    this.padSuppressRollUntilRelease = Boolean(pad?.buttons[1]?.pressed);
    this.padRightStickSwitchLatch = false;
  }

  startBossRush() {
    this.bossRushActive = true;
    this.bossRushIndex = 0;
    this.bossRushFlasks = this.player.maxFlasks;
    this.bossRushStats = { time: 0, parries: 0, criticals: 0, perfectDodges: 0, hitsTaken: 0, flasksUsed: 0 };
    this.startMatch(BOSS_ROSTER[0].id, { keepBossRush: true, initialFlasks: this.bossRushFlasks });
  }

  _advanceBossRush() {
    if (!this.bossRushActive) return;
    this.bossRushIndex += 1;
    if (this.bossRushIndex >= BOSS_ROSTER.length) {
      this.bossRushActive = false;
      this.returnToTitle();
      return;
    }
    const nextMeta = BOSS_ROSTER[this.bossRushIndex];
    this.startMatch(nextMeta.id, { keepBossRush: true, initialFlasks: this.bossRushFlasks });
  }

  startMatch(bossId = this.selectedBossId, { keepBossRush = false, initialFlasks = null, skipIntro = false } = {}) {
    if (!keepBossRush) this.bossRushActive = false;
    if (bossId && this.bossFactories[bossId]) {
      this.selectedBossId = bossId;
    }
    this._ensureBoss(this.selectedBossId);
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
    this.introTimer = skipIntro ? 0 : this.introDuration;
    this.keys.clear();
    this.mouseRightDown = false;
    this._exitPointerLock();
    this._syncGamepadEdges();
    clearTimeout(this._resetConfirmTimer);
    const resetBtn = document.getElementById('reset-progress-btn');
    if (resetBtn) {
      resetBtn.classList.remove('confirming');
      resetBtn.textContent = t('resetProgress');
    }
    this.stats = { time: 0, parries: 0, criticals: 0, perfectDodges: 0, hitsTaken: 0, flasksUsed: 0 };

    this.vfx.clearAll();
    this.arena.setTheme(meta.arenaTheme);
    this.arena.setPhase2(false);
    this.sparring.reset();
    this.dummyRig.root.visible = false;
    this.dummyTrail.clear();
    this.bossTrail.clear();
    this.player.reset();
    this.playerRig.root.visible = true;
    if (typeof initialFlasks === 'number') {
      this.player.flasks = Math.max(0, Math.min(this.player.maxFlasks, initialFlasks));
    }
    this._prevFlasks = this.player.flasks;

    // Apply 4-Tier Difficulty:
    // Easy (1.0x HP, 1.0x DMG) | Standard (1.6x HP, 1.0x DMG) | Hard (2.0x HP, 1.6x Boss DMG) | Nightmare (4.0x HP, 2.0x Boss DMG)
    const diff = this.settings.difficulty;
    const hpMult = diff === 'nightmare' ? 4.0 : diff === 'hard' ? 2.0 : diff === 'normal' ? 1.6 : 1.0;
    const dmgMult = diff === 'nightmare' ? 2.0 : diff === 'hard' ? 1.6 : 1.0;
    this.boss.setHpMultiplier?.(hpMult);
    this.player.setIncomingDamageMultiplier?.(dmgMult);
    this.boss.reset();
    this.sound.setBossProfile(meta.soundProfile);
    this._syncBossVisibility(this.selectedBossId);
    this.camYaw = 0;
    this.camPitch = 0.28;

    this.hud.setBossHeader(meta);
    this.hud.showGame(false, {
      bossRushIndex: this.bossRushActive ? this.bossRushIndex : -1,
      bossRushTotal: BOSS_ROSTER.length,
    });
    this.hud.setIntroHintVisible(this.introTimer > 0);
    if (!skipIntro) this.sound.playFogGate();
    this.bgm.setBossTheme(meta.bgmTheme);
    this.bgm.setMode('PHASE1', true);
  }

  startTraining() {
    this.mode = 'PLAYING';
    this.isTraining = true;
    this.bossRushActive = false;
    this.paused = false;
    this.lockedOn = true;
    this.lockTargetIndex = 0;
    this.hitstopTimer = 0;
    this.shakeIntensity = 0;
    this.resultDelayTimer = 0;
    this.pendingVictory = null;
    this.introTimer = 0;
    this.keys.clear();
    this.mouseRightDown = false;
    this._exitPointerLock();
    this._syncGamepadEdges();
    clearTimeout(this._resetConfirmTimer);
    const resetBtn = document.getElementById('reset-progress-btn');
    if (resetBtn) {
      resetBtn.classList.remove('confirming');
      resetBtn.textContent = t('resetProgress');
    }

    this.vfx.clearAll();
    this.arena.setTheme('colosseum');
    this.arena.setPhase2(false);
    this._syncBossVisibility(null);
    this.bossTrail.clear();
    this.dummyRig.root.visible = true;
    this.sparring.reset();
    this.player.setIncomingDamageMultiplier?.(1.0);
    this.sound.setBossProfile('steel');

    const sparringToggleBtn = document.getElementById('sparring-toggle-btn');
    if (sparringToggleBtn) {
      sparringToggleBtn.textContent = this.sparring.getModeLabel();
    }

    this.player.reset();
    this.playerRig.root.visible = true;
    this._prevFlasks = this.player.flasks;
    this.player.pos.set(0, 0, 1.0);
    this.camYaw = 0;
    this.camPitch = 0.28;

    this.hud.showGame(true);
    this.hud.setIntroHintVisible(false);
    this.bgm.setMode('TITLE');
  }

  _readInput(dt = 0.016) {
    let moveX = 0;
    let moveY = 0;
    if (this.keys.has('KeyA')) moveX -= 1;
    if (this.keys.has('KeyD')) moveX += 1;
    if (this.keys.has('KeyW')) moveY += 1;
    if (this.keys.has('KeyS')) moveY -= 1;

    // Unlocked keyboard camera rotation & vertical pitch
    if (!this.lockedOn) {
      if (this.keys.has('ArrowLeft')) this.camYaw += 2.4 * dt;
      if (this.keys.has('ArrowRight')) this.camYaw -= 2.4 * dt;
      if (this.keys.has('ArrowUp')) {
        this.camPitch = THREE.MathUtils.clamp(this.camPitch - 1.65 * dt, -0.68, 1.08);
      }
      if (this.keys.has('ArrowDown')) {
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + 1.65 * dt, -0.68, 1.08);
      }
    }

    let block = this.mouseRightDown || this.keys.has('KeyL');
    let sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    let heavyHeld = this.keys.has('KeyE') || this.keys.has('KeyK');

    // Gamepad Combat Support (Authentic Souls Mapping: B/Circle TAP-RELEASE = Roll, HOLD = Sprint!)
    const pad = this._getActiveGamepad();
    if (!pad) {
      if (this._activeGamepadIndex !== -1 || this.prevPadButtons.length > 0) {
        this._syncGamepadEdges();
      }
    } else if (pad.index !== this._activeGamepadIndex) {
      this._syncGamepadEdges();
    } else {
      const lx = Math.abs(pad.axes[0]) > 0.18 ? pad.axes[0] : 0;
      const ly = Math.abs(pad.axes[1]) > 0.18 ? -pad.axes[1] : 0;
      if (lx !== 0 || ly !== 0) {
        moveX = lx;
        moveY = ly;
      }
      const rx = pad.axes[2] ?? 0;
      const ry = pad.axes[3] ?? 0;
      if (!this.lockedOn && Math.abs(rx) > 0.2) {
        this.camYaw -= rx * 3.0 * dt;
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
      // Right-stick vertical tilts camera up/down only in Free Camera (unlocked)
      if (!this.lockedOn && Math.abs(ry) > 0.2) {
        this.camPitch = THREE.MathUtils.clamp(this.camPitch + ry * 2.1 * dt, -0.68, 1.08);
      }

      const pressed = (idx) => Boolean(pad.buttons[idx]?.pressed);
      const edgeDown = (idx) => pressed(idx) && !this.prevPadButtons[idx];
      const edgeUp = (idx) => !pressed(idx) && Boolean(this.prevPadButtons[idx]);

      // Consume gamepad intro-skip press cleanly (no accidental frame-1 menu/roll/attack/unlock!)
      if (this.introTimer > 0 && pad.buttons.some((b, i) => Boolean(b?.pressed) && !this.prevPadButtons[i])) {
        this.skipIntro();
        if (pressed(1)) this.padSuppressRollUntilRelease = true;
        this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
        return { moveX: 0, moveY: 0, block: false, sprint: false, heavyHeld: false, lockedOn: this.lockedOn };
      }

      if (pressed(4)) block = true; // LB / L1 Block
      if (pressed(7)) heavyHeld = true; // RT / R2 Hold to charge heavy

      // Authentic Souls B/Circle: hold >= 0.22s sprints smoothly with NO unwanted roll; quick tap-release (<0.22s) rolls!
      // Suppress B/Circle completely until released if it was held while closing a menu or starting a match!
      if (this.padSuppressRollUntilRelease) {
        if (!pressed(1)) {
          this.padSuppressRollUntilRelease = false;
        }
        this.padRollHoldTime = 0;
        this.padDidSprint = false;
      } else if (pressed(1)) {
        this.padRollHoldTime += dt;
        if (this.padRollHoldTime >= 0.22) {
          sprint = true;
          this.padDidSprint = true;
        }
      } else {
        if (edgeUp(1) && !this.padDidSprint && this.padRollHoldTime < 0.22) {
          this.player.queueAction('ROLL');
        }
        this.padRollHoldTime = 0;
        this.padDidSprint = false;
      }

      if (edgeDown(5)) this.player.queueAction('LIGHT'); // RB / R1
      if (edgeDown(7)) this.player.queueAction('HEAVY'); // RT / R2
      if (edgeDown(6)) this.player.queueAction('PARRY'); // LT / L2
      if (edgeDown(2)) this.player.queueAction('HEAL'); // X / Square
      if (edgeDown(11)) {
        this.lockedOn = !this.lockedOn; // R3 Lock-on toggle
        if (this.lockedOn) {
          this._exitPointerLock();
          this.camPitch = 0.28;
        }
      }
      if (edgeDown(14) || edgeDown(15)) this.switchLockTarget(); // D-Pad Left/Right switches Twin target
      if (edgeDown(9)) {
        // Start / Options opens Pause/Controls modal!
        this._openMenuDialog();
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
    const pad = this._getActiveGamepad();
    if (!pad) {
      if (this._activeGamepadIndex !== -1 || this.prevPadButtons.length > 0) {
        this._syncGamepadEdges();
      }
      return;
    }
    if (pad.index !== this._activeGamepadIndex) {
      this._syncGamepadEdges();
      return;
    }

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

    // 1. Pause / Settings, Controls, Boss Guide & Changelog <dialog> open
    if (dialog && dialog.open) {
      const tabSettingsBtn = document.getElementById('tab-settings-btn');
      const tabGuideBtn = document.getElementById('tab-guide-btn');
      const tabBossBtn = document.getElementById('tab-boss-btn');
      const tabChangelogBtn = document.getElementById('tab-changelog-btn');
      const panelSettings = document.getElementById('panel-settings');
      const dialogBody = dialog.querySelector('.dialog-body');
      const tabBtns = [tabSettingsBtn, tabGuideBtn, tabBossBtn, tabChangelogBtn].filter(Boolean);

      // Right-stick vertical smoothly scrolls the dialog body
      const ry = pad.axes[3] ?? 0;
      if (Math.abs(ry) > 0.22 && dialogBody) {
        dialogBody.scrollTop += ry * 420 * dt;
      }

      const focusEl = (el) => {
        if (!el) return;
        el.focus();
        el.scrollIntoView({ block: 'nearest' });
      };

      const activeTabIdx = Math.max(
        0,
        tabBtns.findIndex((b) => b.classList.contains('active'))
      );

      // LB (4) cycles tabs left; RB (5) / Select (8) cycles tabs right across all 3 tabs!
      if (edgeDown(4) || edgeDown(5) || edgeDown(8)) {
        const delta = edgeDown(4) ? -1 : 1;
        const nextBtn = tabBtns[(activeTabIdx + delta + tabBtns.length) % tabBtns.length];
        nextBtn?.click();
        if (nextBtn === tabSettingsBtn) {
          focusEl(dialog.querySelector('#panel-settings select, #panel-settings input'));
        } else {
          focusEl(nextBtn);
        }
        this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
        return;
      }

      const settingsOpen = !panelSettings?.classList.contains('hidden');
      const changelogOpen = !document.getElementById('panel-changelog')?.classList.contains('hidden');
      const settingsControls = settingsOpen
        ? [...dialog.querySelectorAll('#panel-settings select, #panel-settings input')]
        : changelogOpen
          ? [...dialog.querySelectorAll('#panel-changelog a')]
          : [];
      const actionBtns = [...dialog.querySelectorAll('.dialog-actions button')].filter(
        (b) => !b.classList.contains('hidden')
      );

      // Vertical focus order: active tab -> (all settings rows if Settings tab open) -> bottom action buttons
      const activeTabBtn = tabBtns[activeTabIdx] || tabSettingsBtn;
      const verticalTrack = [activeTabBtn, ...settingsControls, ...actionBtns].filter(Boolean);

      let cur = document.activeElement;
      if (!cur || !dialog.contains(cur)) {
        cur = settingsOpen ? (settingsControls[0] || actionBtns[actionBtns.length - 1]) : actionBtns[actionBtns.length - 1];
        focusEl(cur);
      }

      const isTab = tabBtns.includes(cur);
      const isAction = actionBtns.includes(cur);

      if (cur && cur.tagName === 'INPUT' && cur.type === 'range' && (navLeft || navRight)) {
        const step = Number(cur.step) || 1;
        const min = Number(cur.min);
        const max = Number(cur.max);
        const nextVal = Math.max(min, Math.min(max, Number(cur.value) + (navRight ? step : -step)));
        cur.value = String(Number(nextVal.toFixed(2)));
        cur.dispatchEvent(new Event('input', { bubbles: true }));
      } else if (cur && cur.tagName === 'SELECT' && (navLeft || navRight)) {
        const opts = [...cur.options];
        const nextOpt = (cur.selectedIndex + (navRight ? 1 : -1) + opts.length) % opts.length;
        cur.selectedIndex = nextOpt;
        cur.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (cur && cur.tagName === 'INPUT' && cur.type === 'checkbox' && (navLeft || navRight)) {
        cur.checked = !cur.checked;
        cur.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (cur && cur.tagName === 'A' && settingsControls.length > 0 && (navLeft || navRight)) {
        const aIdx = settingsControls.indexOf(cur);
        focusEl(settingsControls[(aIdx + (navRight ? 1 : -1) + settingsControls.length) % settingsControls.length]);
      } else if (isTab && (navLeft || navRight)) {
        const tIdx = tabBtns.indexOf(cur);
        const nextTab = tabBtns[(tIdx + (navRight ? 1 : -1) + tabBtns.length) % tabBtns.length];
        nextTab?.click();
        focusEl(nextTab);
      } else if (isAction && (navLeft || navRight)) {
        const bIdx = actionBtns.indexOf(cur);
        focusEl(actionBtns[(bIdx + (navRight ? 1 : -1) + actionBtns.length) % actionBtns.length]);
      } else if (navUp || navDown) {
        let vIdx = verticalTrack.indexOf(cur);
        if (vIdx < 0) vIdx = isTab ? 0 : verticalTrack.length - 1;
        if (isAction && navUp) {
          // Jump cleanly from any bottom button to the last setting (or active tab on Guide/Boss)
          vIdx = settingsControls.length > 0 ? 1 + settingsControls.length - 1 : 0;
        } else if (isAction && navDown) {
          vIdx = 0;
        } else {
          vIdx = (vIdx + (navDown ? 1 : -1) + verticalTrack.length) % verticalTrack.length;
        }
        focusEl(verticalTrack[vIdx]);
      }

      if (edgeDown(0)) {
        const active = document.activeElement;
        if (active && active.tagName === 'INPUT' && active.type === 'checkbox') {
          active.checked = !active.checked;
          active.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (active && active.tagName === 'SELECT') {
          const opts = [...active.options];
          active.selectedIndex = (active.selectedIndex + 1) % opts.length;
          active.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (active === tabSettingsBtn) {
          tabSettingsBtn.click();
          focusEl(dialog.querySelector('#panel-settings select, #panel-settings input'));
        } else if (active && (active.tagName === 'BUTTON' || active.tagName === 'A')) {
          active.click();
        }
      } else if (edgeDown(1) || edgeDown(9)) {
        if (pressed(1)) this.padSuppressRollUntilRelease = true;
        dialog.close('resume');
      }
      this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
      return;
    }

    // 2. Title Screen (Ten Lords Pantheon Roster + Start / Boss Rush / Training / Difficulty / Menu)
    if (this.mode === 'TITLE') {
      const unlocked = BOSS_ROSTER.filter((b) => isBossUnlocked(b.id, this.progress));
      if (didNav && unlocked.length > 0) {
        let curIdx = unlocked.findIndex((b) => b.id === this.selectedBossId);
        if (curIdx < 0) curIdx = 0;
        let nextIdx = curIdx;
        if (navDown || navRight) nextIdx = Math.min(unlocked.length - 1, curIdx + 1);
        else if (navUp || navLeft) nextIdx = Math.max(0, curIdx - 1);
        if (nextIdx !== curIdx) {
          this._wakeTitleBgm();
          this.sound.unlock();
          this.selectBoss(unlocked[nextIdx].id);
          const selCard = document.querySelector(`.boss-card[data-boss-id="${unlocked[nextIdx].id}"]`);
          selCard?.scrollIntoView({ block: 'nearest' });
        }
      }
      if (edgeDown(0)) {
        // A / Cross: Challenge selected Boss
        this.sound.unlock();
        this.bossRushActive = false;
        this.startMatch();
      } else if (edgeDown(2)) {
        // X / Square: Enter Ten Lords Boss Rush (only when unlocked!)
        const bossRushBtn = document.getElementById('boss-rush-btn');
        if (bossRushBtn && !bossRushBtn.classList.contains('hidden')) {
          this.sound.unlock();
          this.startBossRush();
        }
      } else if (edgeDown(3)) {
        // Y / Triangle: Enter Training Grounds
        this.sound.unlock();
        this.startTraining();
      } else if (edgeDown(4) || edgeDown(5) || edgeDown(8)) {
        // LB cycles Difficulty left; RB / Select cycles Difficulty right (Easy <-> Standard <-> Hard); reset progress intentionally mouse-only!
        const diffBtn = document.getElementById('difficulty-toggle-btn');
        if (diffBtn && !diffBtn.classList.contains('hidden')) {
          this._wakeTitleBgm();
          this.sound.unlock();
          this._cycleDifficulty?.(edgeDown(4) ? -1 : 1);
        }
      } else if (edgeDown(9)) {
        // Start / Options: Open Menu & Settings directly from Title Screen
        this._wakeTitleBgm();
        this._openMenuDialog();
      }
      this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
      return;
    }

    // 3. Result Screen (Next Boss / Retry / Return to Pantheon)
    if (this.mode === 'RESULT') {
      if (this.resultInputGraceTimer > 0) {
        this.resultInputGraceTimer = Math.max(0, this.resultInputGraceTimer - dt);
        this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
        return;
      }
      const btns = [...document.querySelectorAll('#result-screen .result-btn-row button')].filter(
        (b) => !b.classList.contains('hidden')
      );
      if (btns.length > 0) {
        let idx = btns.indexOf(document.activeElement);
        if (idx < 0) {
          const backIdx = this.resultDefaultBack ? btns.findIndex((b) => b.id === 'back-title-btn') : -1;
          idx = backIdx >= 0 ? backIdx : 0;
          btns[idx]?.focus();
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
        } else if (edgeDown(1) && !this.resultMidRushVictory) {
          // Disable single-tap B abort during active mid-Boss-Rush victories so stray roll taps never kill the run!
          document.getElementById('back-title-btn')?.click();
        }
      }
      this.prevPadButtons = pad.buttons.map((b) => Boolean(b?.pressed));
    }
  }

  _callbacks() {
    const callouts = t('callouts');
    return {
      isTraining: this.isTraining,
      onHitBoss: (damage, poiseDamage, isHeavy, isCharged = false, hitPartner = false) => {
        let displayedDamage = damage;
        let parriedByBoss = false;
        const cbs = this._callbacks();
        if (this.isTraining) {
          this.sparring.takeDamage(damage, poiseDamage, cbs, this.player.pos);
          if (isCharged) this.hud.showTrainingCallout(callouts.chargedHeavy, 'gold');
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
            if (!this.player.receiveBossParry(this.boss, cbs) && this.boss.state === 'GRAB_EXECUTION') {
              this.boss.state = 'NEUTRAL';
              this.boss.attackCooldown = 0.6;
            }
          } else {
            this.boss._parriedPlayerThisHit = prevParryFlag;
            if (typeof dealt === 'number') displayedDamage = dealt;
          }
        }
        if (parriedByBoss) {
          this.hitstopTimer = 0.14;
          this._addShake(0.48);
          this._rumble(0.85, 0.65, 220);
          this.hud.flashParry();
          return;
        }
        this.hud.addBossDamageNumber(displayedDamage);
        this.hitstopTimer = isCharged ? 0.11 : isHeavy ? 0.065 : 0.032;
        this._addShake(isCharged ? 0.48 : isHeavy ? 0.28 : 0.12);
        if (isCharged) this._rumble(0.75, 0.5, 160);
        else if (isHeavy) this._rumble(0.42, 0.25, 90);
      },
      onBossParriedPlayer: () => {
        this.hitstopTimer = 0.14;
        this._addShake(0.48);
        this._rumble(0.85, 0.65, 220);
        this.bgm.pulseDuck(0.36, 0.18, 0.45);
        this.hud.flashParry();
      },
      onBossStagger: (fromParry) => {
        if (this.isTraining && !fromParry) {
          this.hud.showTrainingCallout(callouts.staggered, 'gold');
        }
        this.hitstopTimer = fromParry ? 0.15 : 0.1;
        this._addShake(0.42);
        this._rumble(0.75, 0.55, 180);
        if (!fromParry) this.bgm.pulseDuck(0.50, 0.14, 0.36);
      },
      onParrySuccess: () => {
        if (this.isTraining) {
          this.hud.showTrainingCallout(callouts.parrySuccess, 'gold');
        } else {
          this.stats.parries += 1;
        }
        this._rumble(0.85, 0.7, 175);
        this.bgm.pulseDuck(0.34, 0.18, 0.44);
        this.hud.flashParry();
      },
      onPerfectDodge: () => {
        if (this.isTraining) {
          this.hud.showTrainingCallout(callouts.perfectDodge, 'cyan');
        } else {
          this.stats.perfectDodges += 1;
        }
      },
      onTrainingGrabCaught: () => {
        if (this.isTraining) {
          this.hud.showTrainingCallout(callouts.grabCaught, 'danger');
        }
        this._addShake(0.32);
        this._rumble(0.65, 0.45, 160);
      },
      onBlock: () => {
        this.hitstopTimer = 0.04;
        this._addShake(0.22);
        this._rumble(0.38, 0.3, 85);
      },
      onPartialParry: (dmg = 0) => {
        if (this.isTraining) {
          this.hud.showTrainingCallout(callouts.partialParry, 'danger');
        } else {
          this.stats.hitsTaken += 1;
        }
        this.hitstopTimer = 0.065;
        this._addShake(0.34);
        this._rumble(0.6, 0.45, 140);
        if (dmg > 0) this.hud.flashDamage();
      },
      onGuardBreak: () => {
        if (this.isTraining) {
          this.hud.showTrainingCallout(callouts.guardBreak, 'danger');
        } else {
          this.stats.hitsTaken += 1;
        }
        this.hitstopTimer = 0.09;
        this._addShake(0.45);
        this._rumble(0.9, 0.6, 260);
        this.hud.flashDamage();
      },
      onPlayerDamaged: (dmg = 0) => {
        if (!this.isTraining) this.stats.hitsTaken += 1;
        this.hitstopTimer = 0.055;
        this._addShake(0.28);
        this._rumble(0.55, 0.4, 130);
        if (dmg > 0) this.hud.flashDamage();
      },
      onHazardTick: (dmg = 0) => {
        // Non-staggering floor burn tick (lava/ember pools): no 55ms hitstop stutter!
        if (!this.isTraining) this.stats.hitsTaken += 1;
        this._addShake(0.14);
        this._rumble(0.25, 0.2, 80);
        if (dmg > 0) this.hud.flashDamage();
      },
      onStatusProc: (_type, _dmg) => {
        if (!this.isTraining) this.stats.hitsTaken += 1;
        this._addShake(0.52);
        this._rumble(0.9, 0.7, 260);
        this.hud.flashDamage();
      },
      onBossGrabCatch: () => {
        this.hitstopTimer = 0.07;
        this._addShake(0.42);
        this._rumble(0.75, 0.5, 220);
        this.hud.flashDamage();
      },
      onCriticalStart: (isPartner = false) => {
        if (this.isTraining) {
          this.hud.showTrainingCallout(callouts.critical, 'gold');
        } else {
          this.stats.criticals += 1;
        }
        const target = this.isTraining ? this.sparring : this.boss;
        target.enterCriticalVictim(isPartner);
      },
      onCriticalStage1: (dmg, isPartner = false) => {
        if (this.isTraining) {
          this.sparring.takeDamage(dmg, 0, this._callbacks(), this.player.pos);
        } else {
          // Defer lethal kill to Stage 2 pull-out so Riposte animation finishes cleanly without double _die()
          this.boss.takeDamage(dmg, 0, this._callbacks(), { preventLethal: true, hitPartner: isPartner });
        }
        this.hud.addBossDamageNumber(dmg);
        this.hitstopTimer = 0.08;
        this._addShake(0.34);
        this._rumble(0.7, 0.45, 160);
      },
      onCriticalStage2: (dmg, isPartner = false) => {
        if (this.isTraining) {
          this.sparring.takeDamage(dmg, 0, this._callbacks(), this.player.pos);
          this.hud.addBossDamageNumber(dmg);
        } else if (this.boss.state !== 'DEAD') {
          this.boss.takeDamage(dmg, 0, this._callbacks(), { hitPartner: isPartner });
          this.hud.addBossDamageNumber(dmg);
        }
        this.hitstopTimer = 0.14;
        this._addShake(0.6);
        this._rumble(1.0, 0.8, 280);
        this.bgm.pulseDuck(0.30, 0.20, 0.52);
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
        this._addShake(phase >= 3 ? 0.50 : 0.35);
        this._rumble(0.85, 0.55, 320);
      },
      onPhase2Start: () => {
        this.arena.setPhase(2);
        this.bgm.setMode('PHASE2', true);
        this._addShake(0.35);
        this._rumble(0.75, 0.45, 280);
      },
      onCameraShake: (amount) => {
        this._addShake(amount);
        if (amount >= 0.45) this._rumble(Math.min(1, amount), amount * 0.6, 150);
      },
      onPlayerDeath: () => {
        if (this.pendingVictory !== null) return;
        this.bgm.setMode('SILENT');
        this.pendingVictory = false;
        this.resultDelayTimer = 1.65;
        this._rumble(0.95, 0.5, 420);
      },
      onBossDeath: () => {
        if (this.pendingVictory !== null) return;
        this.bgm.setMode('SILENT');
        this.pendingVictory = true;
        this.resultDelayTimer = 2.45;
        this._rumble(0.8, 0.6, 360);
      },
    };
  }

  _updateCamera(dt) {
    if (this.mode === 'TITLE') {
      // Heroic Low Poly 3D Stage Showcase: frames the selected Boss cleanly in the open right/upper viewport
      const boss = this.boss;
      const sc = Math.min(2.4, boss?.rigScale ?? 1.05);
      const hasTwin = Boolean(boss?.rig?.luna?.root?.visible);
      const bx = (boss?.pos?.x ?? 0) + (hasTwin ? 2.6 : 0);
      const bz = boss?.pos?.z ?? -6.5;

      const isMobileStack = window.innerWidth <= 900;
      const aspect = this.camera.aspect || (window.innerWidth / Math.max(1, window.innerHeight));
      const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
      const swayAmp = hasTwin && isMobileStack ? 0.14 : 0.34;
      const sway = (hasTwin && isMobileStack ? 0 : -0.20) + Math.sin(this.elapsed * 0.24) * swayAmp;

      let baseDist = (5.2 + sc * 4.05 + (hasTwin ? 2.4 : 0)) * (isMobileStack ? (sc > 1.5 ? 1.34 : 1.24) : 1.0);
      if (hasTwin && isMobileStack) {
        // Ensure both Nox (x=0) and Luna (x=5.2) fit cleanly inside narrow portrait aspect ratios
        const twinPortraitDist = 9.6 / (2 * tanHalfFov * Math.max(0.42, aspect));
        baseDist = Math.max(baseDist, twinPortraitDist);
      }

      const camY = 1.68 + sc * 1.32;
      const lookY = 1.52 * sc;

      const desiredPos = new THREE.Vector3(
        bx + Math.sin(sway) * baseDist,
        camY,
        bz + Math.cos(sway) * baseDist
      );
      const desiredLook = new THREE.Vector3(bx, lookY, bz);

      const halfH = baseDist * tanHalfFov;
      if (!isMobileStack) {
        // Shift lookAt left along camera-right vector so Boss stands prominently in the open right ~58% stage
        const effectiveAspect = Math.min(aspect, 1.85);
        const shiftLeft = halfH * effectiveAspect * 0.36;
        const rightX = Math.cos(sway);
        const rightZ = -Math.sin(sway);
        desiredLook.x -= rightX * shiftLeft;
        desiredLook.z -= rightX !== 0 || rightZ !== 0 ? rightZ * shiftLeft : 0;
      } else {
        // Lower lookAt so Boss sits centered in the open upper showcase above the bottom-docked title slab
        const dropFactor = sc > 1.5 ? 0.29 : 0.42;
        desiredLook.y -= halfH * dropFactor;
      }

      if (this._titleCamSnap) {
        this.camCurrentPos.copy(desiredPos);
        this.camCurrentLook.copy(desiredLook);
        this._titleCamSnap = false;
      } else {
        const k = Math.min(1, dt * 4.2);
        this.camCurrentPos.lerp(desiredPos, k);
        this.camCurrentLook.lerp(desiredLook, k);
      }
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      return;
    }

    // Skippable 1.6s Fog-Gate Boss Intro Sweep: low heroic Boss reveal -> behind the Knight!
    if (this.introTimer > 0 && !this.isTraining && this.boss) {
      const p = 1 - Math.max(0, this.introTimer) / this.introDuration;
      const e = p * p * (3 - 2 * p);
      const scaleH = Math.min(2.4, this.boss.rigScale ?? 1.0);
      const startPos = new THREE.Vector3(this.boss.pos.x + 3.4, 1.9 + scaleH * 0.7, this.boss.pos.z + 5.6);
      const endPos = new THREE.Vector3(this.player.pos.x + 0.7, this.boss.cameraHeight || 3.9, this.player.pos.z + (this.boss.cameraDist || 7.8));
      const startLook = new THREE.Vector3(this.boss.pos.x, 1.8 * scaleH, this.boss.pos.z);
      const endLook = new THREE.Vector3().lerpVectors(this.player.pos, this.boss.pos, 0.42);
      endLook.y += this.boss.cameraLookY || 1.75;

      this.camCurrentPos.lerpVectors(startPos, endPos, e);
      this.camCurrentLook.lerpVectors(startLook, endLook, e);
      const baseFov = this._getBaseFov();
      const introFov = (baseFov - 8) + 8 * e;
      if (Math.abs(this.camera.fov - introFov) > 0.05) {
        this.camera.fov = introFov;
        this.camera.updateProjectionMatrix();
      }
      this.camera.position.copy(this.camCurrentPos);
      this.camera.lookAt(this.camCurrentLook);
      return;
    }

    const isCrit = this.player.state === 'CRITICAL';
    const isGrab = this.player.state === 'GRABBED';
    const isPhaseTrans = !this.isTraining && this.boss?.state === 'PHASE_TRANSITION';
    const activeTarget = this.getLockedTarget();
    const critTarget = this.isTraining
      ? this.trainingDummy
      : isCrit && this.player.criticalPartner && this.boss?.partner
      ? this.boss.partner
      : this.boss;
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

    const yawTarget = (isCrit || isGrab) && critTarget ? critTarget : activeTarget;
    if ((this.lockedOn || isGrab) && yawTarget && yawTarget.state !== 'DEAD') {
      const dx = this.player.pos.x - yawTarget.pos.x;
      const dz = this.player.pos.z - yawTarget.pos.z;
      const horizDist = Math.hypot(dx, dz);
      const overhead = !isCrit && !isGrab && yawTarget.pos.y > 1.8 && horizDist < 2.2;
      if (isCrit || isGrab || (!overhead && horizDist >= 0.9)) {
        const desiredYaw = Math.atan2(dx, dz) + (isCrit ? 0.88 : isGrab ? 0.78 : 0.14);
        const rawScale = isCrit || isGrab ? 1 : Math.min(1, (horizDist - 0.9) / 1.4);
        const smoothScale = rawScale * rawScale * (3 - 2 * rawScale);
        const turnRate = (isCrit || isGrab ? 8 : 5.5) * smoothScale;
        this.camYaw = lerpAngle(this.camYaw, desiredYaw, Math.min(1, dt * turnRate));
      }
    }

    const rightX = Math.cos(this.camYaw);
    const rightZ = -Math.sin(this.camYaw);
    const shoulderOffset = this.lockedOn && !isCrit && !isGrab ? 0.72 : 0;

    // Apply player vertical camera pitch only in Free Camera (unlocked) — Locked-On stays steady on combat framing!
    const activePitch = !this.lockedOn && !isCrit && !isGrab
      ? THREE.MathUtils.clamp(this.camPitch, -0.68, 1.08)
      : 0.28;

    let camDistHoriz = targetDist;
    let camHeight = targetHeight;
    let skyLookBoost = 0;

    if (!this.lockedOn && !isCrit && !isGrab) {
      const orbitDist = Math.hypot(targetDist, Math.max(0.5, targetHeight - 1.65));
      if (activePitch >= 0) {
        camDistHoriz = Math.cos(activePitch) * orbitDist;
        camHeight = 1.65 + Math.sin(activePitch) * orbitDist;
      } else {
        const skyTilt = -activePitch;
        camDistHoriz = Math.cos(skyTilt * 0.85) * orbitDist;
        camHeight = Math.max(0.75, 1.65 - Math.sin(skyTilt) * 1.9);
        skyLookBoost = Math.tan(skyTilt) * 13.5;
      }
    }

    const desiredPos = new THREE.Vector3(
      this.player.pos.x + Math.sin(this.camYaw) * camDistHoriz + rightX * shoulderOffset,
      this.player.pos.y + camHeight,
      this.player.pos.z + Math.cos(this.camYaw) * camDistHoriz + rightZ * shoulderOffset
    );

    // Elastic Arena-Edge Camera Clamp: prevents perimeter wall-jamming against Giant Bosses!
    const camR = Math.hypot(desiredPos.x, desiredPos.z);
    const maxCamR = ARENA_RADIUS + 2.0;
    if (camR > maxCamR) {
      const overflow = camR - maxCamR;
      const s = maxCamR / camR;
      desiredPos.x *= s;
      desiredPos.z *= s;
      desiredPos.y += Math.min(2.6, overflow * 0.42);
    }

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
    } else if (isGrab && critTarget) {
      const lookWeight = this.player.stateTimer >= 1.54 ? 0.32 : 0.6;
      desiredLook.lerpVectors(this.player.pos, critTarget.pos, lookWeight);
      desiredLook.y += this.player.stateTimer >= 1.54 ? 1.25 : 1.85;
    } else if (this.lockedOn && activeTarget && activeTarget.state !== 'DEAD') {
      desiredLook.lerpVectors(this.player.pos, activeTarget.pos, 0.42);
      desiredLook.y += baseLookY + airborneLift * 0.26;
    } else {
      const lookAhead = activePitch < 0 ? 14.0 * Math.min(1, -activePitch / 0.35) : 0;
      desiredLook.set(
        this.player.pos.x - Math.sin(this.camYaw) * lookAhead,
        this.player.pos.y + 1.65 + skyLookBoost,
        this.player.pos.z - Math.cos(this.camYaw) * lookAhead
      );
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

    // Dynamic FOV punch during critical hit, grab execution, or dramatic phase transitions (portrait-aware!)
    const baseFov = this._getBaseFov();
    const targetFov = isCrit
      ? baseFov - 7
      : isGrab
      ? baseFov - 5
      : isPhaseTrans
      ? baseFov + (this.boss.swingFlags?.burst ? 2 : -3)
      : baseFov;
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
      this._renderFrame();
      return;
    }

    this.elapsed += rawDt;

    if (this.mode === 'PLAYING') {
      const activeTarget = this.isTraining ? this.trainingDummy : this.boss;
      const lockedTarget = this.getLockedTarget();

      // Auto-skip intro if a script/test directly forces boss out of neutral
      if (this.introTimer > 0 && !this.isTraining && this.boss && this.boss.state !== 'NEUTRAL') {
        this.skipIntro();
      }

      if (this.introTimer > 0 && !this.isTraining) {
        this._readInput(rawDt); // Polls gamepad for instant skip
        this.introTimer = Math.max(0, this.introTimer - rawDt);
        if (this.introTimer <= 0) this.hud.setIntroHintVisible(false);
        this.vfx.update(rawDt, null);
      } else {
        if (!this.isTraining && this.pendingVictory === null) {
          this.stats.time += rawDt;
        }

        // Hitstop freeze frames for crunchy impact feel (keep polling gamepad input so actions buffer seamlessly!)
        if (this.hitstopTimer > 0) {
          this._readInput(rawDt);
          this.hitstopTimer -= rawDt;
        } else {
          const input = this._readInput(rawDt);
          const cbs = this._callbacks();
          this.player.update(rawDt, input, this.camYaw, activeTarget, cbs, lockedTarget);
          if (this.player.flasks < this._prevFlasks) {
            this.stats.flasksUsed += this._prevFlasks - this.player.flasks;
          }
          this._prevFlasks = this.player.flasks;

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
                      fire: !proj.frost,
                      knockback: 3.0,
                      threatDir: { x: -proj.dir.x, z: -proj.dir.z },
                      bleed: proj.bleed || 0,
                      frost: proj.frost || 0,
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
                this._addShake(0.44);
                this._rumble(0.55, 0.35, 130);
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
                        fire: !fw.frost && !fw.bleed,
                        knockback: 3.4,
                        threatPos: { x: pl.x, z: pl.z },
                        bleed: fw.bleed || 0,
                        frost: fw.frost || 0,
                      },
                      this.boss,
                      cbs
                    );
                    return true;
                  }
                }
                return false;
              },
              (hp) => {
                if (this.pendingVictory !== null) return;
                const d = Math.hypot(this.player.pos.x - hp.x, this.player.pos.z - hp.z);
                if (d <= hp.radius) {
                  this.player.applyHazardDamage(hp.damage, cbs);
                }
              }
            );
          }
        }
      }

      if (!this.isTraining && this.pendingVictory !== null) {
        this.resultDelayTimer -= rawDt;
        if (this.resultDelayTimer <= 0) {
          this.mode = 'RESULT';
          this._exitPointerLock();
          let nextBoss = null;
          let rushOpts = null;
          let displayStats = this.stats;
          let justUnlockedNightmare = false;

          if (this.pendingVictory) {
            const wasNightmareUnlocked = isNightmareUnlocked();
            const noHit = this.stats.hitsTaken === 0;
            const noFlask = this.stats.flasksUsed === 0;
            this.progress = markBossDefeated(this.selectedBossId, this.stats.time, {
              noHit,
              noFlask,
              difficulty: this.settings.difficulty,
            });
            justUnlockedNightmare = !wasNightmareUnlocked && isNightmareUnlocked();

            if (this.bossRushActive) {
              this.bossRushStats.time += this.stats.time;
              this.bossRushStats.parries += this.stats.parries;
              this.bossRushStats.criticals += this.stats.criticals;
              this.bossRushStats.perfectDodges += this.stats.perfectDodges;
              this.bossRushStats.hitsTaken += this.stats.hitsTaken;
              this.bossRushStats.flasksUsed += this.stats.flasksUsed;
              this.bossRushFlasks = Math.min(this.player.maxFlasks, this.player.flasks + 2);

              const completed = this.bossRushIndex >= BOSS_ROSTER.length - 1;
              if (completed) {
                this.progress = markBossRushComplete(this.bossRushStats.time, {
                  noHit: this.bossRushStats.hitsTaken === 0,
                  difficulty: this.settings.difficulty,
                });
                displayStats = this.bossRushStats;
                this.bossRushActive = false;
                rushOpts = { active: false, completed: true, index: BOSS_ROSTER.length - 1, total: BOSS_ROSTER.length };
              } else {
                nextBoss = BOSS_ROSTER[this.bossRushIndex + 1];
                rushOpts = { active: true, completed: false, index: this.bossRushIndex, total: BOSS_ROSTER.length };
              }
            } else {
              nextBoss = getNextPlayableBoss(this.selectedBossId);
            }
          } else if (this.bossRushActive) {
            rushOpts = { active: true, completed: false, index: this.bossRushIndex, total: BOSS_ROSTER.length };
          }

          this.resultInputGraceTimer = 0.35;
          this.resultMidRushVictory = Boolean(rushOpts?.active && this.pendingVictory);
          this.resultDefaultBack = Boolean(this.pendingVictory && !nextBoss);
          this.hud.showResult(this.pendingVictory, displayStats, nextBoss, rushOpts, {
            bossMeta: getBossMeta(this.selectedBossId),
            difficulty: this.settings.difficulty,
            justUnlockedNightmare,
          });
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

    this._renderFrame();
  }
}

window.__emberGame = new EmberKnightGame();
