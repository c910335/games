/**
 * Cityseam — Three.js 3D Tactile Cloth Diorama Renderer & VFX (Upgraded Edition)
 * Features:
 * - Architectural paper-and-wood miniature city blocks with real 3D V-fold creasing
 * - Full-board tailor's chalk seam guidelines + bobbing 3D golden sewing needle
 * - Legal partner-pin emerald beacons + BFS Hint beacons + Water-quench preview shimmer
 * - Dotted curved next-step thread arcs, rebound U-turn arcs & crimson Van-clash warnings
 * - Diegetic Switch-to-Gate/Goal embroidered circuit threads + smooth gate sink animation
 * - Spinning/frozen brass Sweeper wind-up keys + Pocket stasis indicator beads
 * - Expressive bounce, defeat (pit/water/fire/van), and victory spin-jump animations
 * - Outer workshop diorama props (dynamic wooden thread spools, pincushion, brass shears)
 * - Smart mobile interior drag axis-inference & 2D screen-space pin tie-breaking
 * - Full GPU resource disposal with zero Three.js r188 deprecation warnings
 */
import * as THREE from 'three';
import { CHAPTERS } from './levels.js';
import {
  DIRS,
  ARROW_DIRS,
  computeStepPreview,
  previewStitchReactions,
  isIndexTucked,
  isCellActive,
  validatePleat,
} from './engine.js';

const TILE_SIZE = 1.0;
const PLEAT_GAP = 0.22;
const PEEK_GAP = 0.72;

export const SPOOL_PALETTE = [
  { color: '#ffe074', emissive: '#b87d00' }, // Spool #1: Warm Gold (Cross-stitch X)
  { color: '#c99bff', emissive: '#6e34c7' }, // Spool #2: Lavender-Violet (Parallel rail-stitch =)
  { color: '#ff96b0', emissive: '#a83458' }, // Spool #3: Coral-Rose (Diamond lock-stitch)
];

const CHAPTER_LIGHTING = {
  1: {
    hemiSky: '#fff5e4', hemiGround: '#443225', hemiInt: 0.96,
    sunCol: '#ffebd0', sunInt: 1.52, sunPos: [6.2, 10.5, 6.8],
    rimCol: '#98ccff', rimInt: 0.34, exposure: 1.08,
  },
  2: {
    hemiSky: '#e8f6ff', hemiGround: '#2a3d4f', hemiInt: 1.02,
    sunCol: '#fffdf5', sunInt: 1.55, sunPos: [4.5, 12.8, 5.5],
    rimCol: '#6ad4ff', rimInt: 0.48, exposure: 1.10,
  },
  3: {
    hemiSky: '#ffe9d2', hemiGround: '#382c24', hemiInt: 0.92,
    sunCol: '#ffdaaa', sunInt: 1.48, sunPos: [5.8, 11.0, 6.0],
    rimCol: '#70b8ff', rimInt: 0.52, exposure: 1.06,
  },
  4: {
    // Dramatic Dusk Indigo + Low Warm Sunset + Glowing Windows!
    hemiSky: '#9888d4', hemiGround: '#24183c', hemiInt: 0.72,
    sunCol: '#ffab6e', sunInt: 1.38, sunPos: [-7.2, 7.6, 5.8],
    rimCol: '#7ea8ff', rimInt: 0.62, exposure: 1.04,
  },
  5: {
    hemiSky: '#f2fff7', hemiGround: '#253830', hemiInt: 0.98,
    sunCol: '#fff7e6', sunInt: 1.54, sunPos: [3.8, 12.2, 6.2],
    rimCol: '#88e6c4', rimInt: 0.42, exposure: 1.09,
  },
  6: {
    // Midnight Blueprint Nexus: Sapphire Moon + Warm Brass Drafting Lamp + Electric Cyan Rim
    hemiSky: '#86a6eb', hemiGround: '#131c30', hemiInt: 0.76,
    sunCol: '#ffe2a8', sunInt: 1.42, sunPos: [-6.4, 9.2, 6.2],
    rimCol: '#5ed6ff', rimInt: 0.68, exposure: 1.07,
  },
};

function createWindowTexture(isTwilight) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = isTwilight ? '#2e2442' : '#3a4a58';
  ctx.fillRect(0, 0, 128, 64);
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 4; col++) {
      const lit = isTwilight && ((row * 3 + col * 5) % 3 !== 0);
      ctx.fillStyle = lit ? '#ffdf80' : isTwilight ? '#4c4166' : '#586d80';
      ctx.fillRect(8 + col * 30, 8 + row * 28, 22, 20);
      ctx.strokeStyle = isTwilight ? '#261d38' : '#2d3a46';
      ctx.lineWidth = 2;
      ctx.strokeRect(8 + col * 30, 8 + row * 28, 22, 20);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMetroSignTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#185980';
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#6ef2ff';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 56, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 42px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('M', 32, 35);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFabricTextures(baseHex, altHex, chapterId = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 128;
  bumpCanvas.height = 128;
  const bctx = bumpCanvas.getContext('2d');
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 128, 128);

  // Architectural paperboard base
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);

  if (chapterId === 2) {
    // Blue Canal Quarter: Waterfront paving stone slabs + subtle harbor grid
    ctx.strokeStyle = altHex;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.55;
    bctx.strokeStyle = '#c4c4c4';
    bctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 32) {
      const shift = (y / 32) % 2 === 0 ? 0 : 16;
      for (let x = -16; x < 128; x += 32) {
        ctx.strokeRect(x + shift + 2, y + 2, 28, 28);
        bctx.strokeRect(x + shift + 2, y + 2, 28, 28);
      }
    }
  } else if (chapterId === 3) {
    // Metro Works: Concrete precast panels + architectural diagonal hatch
    ctx.strokeStyle = altHex;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.36;
    bctx.strokeStyle = '#b4b4b4';
    bctx.lineWidth = 2;
    for (let i = -128; i < 256; i += 18) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 128, 128);
      ctx.stroke();
      bctx.beginPath();
      bctx.moveTo(i, 0);
      bctx.lineTo(i + 128, 128);
      bctx.stroke();
    }
    ctx.globalAlpha = 0.32;
    ctx.strokeRect(18, 18, 92, 92);
  } else if (chapterId === 4) {
    // Twilight Viaduct: Crisp transit blueprint micro-grid + central intersection mark
    ctx.strokeStyle = altHex;
    ctx.lineWidth = 1.6;
    ctx.globalAlpha = 0.52;
    for (let i = 16; i < 128; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 128);
      ctx.moveTo(0, i);
      ctx.lineTo(128, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(130, 82, 168, 0.24)';
    ctx.lineWidth = 2;
    ctx.strokeRect(22, 22, 84, 84);
  } else if (chapterId === 5) {
    // Heritage Restoration: Classical paper courtyard mosaic & corner tiles
    ctx.fillStyle = altHex;
    ctx.globalAlpha = 0.38;
    ctx.fillRect(10, 10, 46, 46);
    ctx.fillRect(72, 72, 46, 46);
    ctx.strokeStyle = 'rgba(42, 110, 86, 0.28)';
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, 96, 96);
    bctx.fillStyle = '#a8a8a8';
    bctx.fillRect(10, 10, 46, 46);
    bctx.fillRect(72, 72, 46, 46);
  } else if (chapterId === 6) {
    // Midnight Nexus: Architectural blueprint precision grid + registration crosshairs
    ctx.strokeStyle = altHex;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = 0.56;
    bctx.strokeStyle = '#bcbcbc';
    bctx.lineWidth = 1.4;
    for (let i = 16; i < 128; i += 16) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 128);
      ctx.moveTo(0, i);
      ctx.lineTo(128, i);
      ctx.stroke();
      if (i % 32 === 0) {
        bctx.beginPath();
        bctx.moveTo(i, 0);
        bctx.lineTo(i, 128);
        bctx.moveTo(0, i);
        bctx.lineTo(128, i);
        bctx.stroke();
      }
    }
    ctx.strokeStyle = 'rgba(47, 95, 184, 0.34)';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 100, 100);
    ctx.beginPath();
    ctx.moveTo(56, 64);
    ctx.lineTo(72, 64);
    ctx.moveTo(64, 56);
    ctx.lineTo(64, 72);
    ctx.stroke();
  } else {
    // Morning Old Town: Sunlit architectural paperboard + sidewalk curb inset
    ctx.fillStyle = altHex;
    ctx.globalAlpha = 0.28;
    ctx.fillRect(10, 10, 108, 108);
    ctx.strokeStyle = 'rgba(110, 84, 52, 0.16)';
    ctx.lineWidth = 1.5;
    for (let i = 32; i < 128; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 10);
      ctx.lineTo(i, 118);
      ctx.moveTo(10, i);
      ctx.lineTo(118, i);
      ctx.stroke();
    }
    bctx.strokeStyle = '#9e9e9e';
    bctx.lineWidth = 2;
    bctx.strokeRect(10, 10, 108, 108);
  }
  ctx.globalAlpha = 1;

  // Crisp paper-model fold-crease border
  ctx.strokeStyle = 'rgba(72, 54, 36, 0.26)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 5]);
  ctx.strokeRect(5, 5, 118, 118);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.anisotropy = 4;
  return { map, bumpMap };
}

function createTableTexture(tableHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = tableHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(255, 232, 190, 0.06)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(255, 232, 190, 0.11)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(256, 0);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 256);
  ctx.stroke();
  // Subtle architectural cutting-mat millimeter ticks along major grid lines
  ctx.strokeStyle = 'rgba(255, 232, 190, 0.14)';
  for (let t = 8; t < 256; t += 8) {
    const tick = t % 32 === 0 ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(t, 0);
    ctx.lineTo(t, tick);
    ctx.moveTo(0, t);
    ctx.lineTo(tick, t);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function dirToAngle(dir) {
  switch (dir) {
    case 'E': return 0;
    case 'S': return -Math.PI / 2;
    case 'W': return Math.PI;
    case 'N': return Math.PI / 2;
    default: return 0;
  }
}

export class CityseamStage3D {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.callbacks = callbacks || {};

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#271e18');
    this.scene.fog = new THREE.Fog('#271e18', 16, 40);

    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 140);
    this.cameraTarget = new THREE.Vector3(0, 0, 0);
    this.cameraPos = new THREE.Vector3(0, 9.5, 6.2);
    this.desiredCameraPos = this.cameraPos.clone();

    // Lighting — adaptive 5-district architectural atelier
    const hemi = new THREE.HemisphereLight('#fff5e4', '#3b2c25', 0.94);
    this.hemiLight = hemi;
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight('#ffeed2', 1.48);
    sun.position.set(5.5, 11.5, 6.5);
    sun.castShadow = true;
    const shadowRes = Math.max(window.innerWidth, window.innerHeight) >= 900 ? 2048 : 1024;
    sun.shadow.mapSize.set(shadowRes, shadowRes);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 36;
    const d = 10.5;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0008;
    this.sunLight = sun;
    this.scene.add(sun);

    const rim = new THREE.DirectionalLight('#8ec5ff', 0.34);
    rim.position.set(-6, 5, -6);
    this.rimLight = rim;
    this.scene.add(rim);

    // Table surface
    this.tableMat = new THREE.MeshStandardMaterial({
      color: '#3a2b20',
      roughness: 0.88,
      metalness: 0.05,
    });
    this.tableMesh = new THREE.Mesh(new THREE.PlaneGeometry(56, 56), this.tableMat);
    this.tableMesh.rotation.x = -Math.PI / 2;
    this.tableMesh.position.y = -0.44;
    this.tableMesh.receiveShadow = true;
    this.scene.add(this.tableMesh);

    // Board root container
    this.boardGroup = new THREE.Group();
    this.scene.add(this.boardGroup);

    // Dynamic layers
    this.tileLayer = new THREE.Group();
    this.tetherLayer = new THREE.Group();
    this.entityLayer = new THREE.Group();
    this.seamLayer = new THREE.Group();
    this.previewLayer = new THREE.Group();
    this.propsLayer = new THREE.Group();
    this.vfxLayer = new THREE.Group();
    this.boardGroup.add(
      this.tileLayer,
      this.tetherLayer,
      this.entityLayer,
      this.seamLayer,
      this.previewLayer,
      this.propsLayer,
      this.vfxLayer
    );

    // Registries
    this.state = null;
    this.chapter = CHAPTERS[0];
    this.tileNodes = [];
    this.entityNodes = new Map();
    this.seamPins = [];
    this.pleatRidges = new Map();
    this.previewItems = [];
    this.tetherLines = [];
    this.spoolProps = [];
    this.particles = [];
    this.threadAnims = [];
    this.metroOrbs = [];
    this.ambientMotes = [];
    this._lastHoverTileKey = '';
    this._winTexDay = createWindowTexture(false);
    this._winTexTwilight = createWindowTexture(true);
    this._metroSignTex = createMetroSignTexture();
    this.quenchPreviewMeshes = [];
    this.ignitePreviewMeshes = [];
    this.pileWarnMeshes = [];
    this.ghostPreviewMeshes = [];
    this.tutorialArcMeshes = [];
    this.lastCandidateKey = '';
    this.unrollT = 0;
    this.shakeT = 0;
    this.winZoomT = 0;
    this.startedFromClothInterior = false;
    this.desktopPanning = null;

    // Animated layout coordinates
    this.colPos = [];
    this.colScale = [];
    this.rowPos = [];
    this.rowScale = [];

    // Interaction state
    this.selectedSeam = null;
    this.hoveredSeam = null;
    this.hoveredPleatId = null;
    this.targetedPleatId = null;
    this.manualPeekAll = false;
    this.hintHighlight = null; // { type: 'stitch'|'snip'|'step', axis?, start?, end?, pleatId? }

    // Pointer / Mobile deferred-axis drag & 2-finger pinch-zoom state
    this.pointerDragging = false;
    this.dragMovedToOtherSeam = false;
    this.pendingClothDrag = null; // { pointerId, startX, startY, hitWorld }
    this.activePointers = new Map();
    this.pinchState = null;
    this.suppressSingleUntilZero = false;
    this.userZoom = 1.0;
    this.userPanX = 0;
    this.userPanZ = 0;
    this.baseDistUnzoomed = 10;
    this.cushionProp = null;
    this.shearsProp = null;
    this.editMode = false;
    this.editPainting = false;
    this.lastPaintedTileKey = '';
    this.editCursor = { x: 0, y: 0 };
    this.cameraTilt = { x: 0, y: 0 };
    this.reducedMotion = false;
    this._toolThumbCache = new Map();

    // Shared reusable geometries (never disposed per-frame / per-step)
    this._sharedGeo = {
      stitchBar: new THREE.BoxGeometry(0.24, 0.05, 0.055),
      previewRing: new THREE.RingGeometry(0.20, 0.28, 20),
      arcDot: new THREE.SphereGeometry(0.048, 8, 8),
      dangerBar: new THREE.BoxGeometry(0.07, 0.22, 0.07),
      pocketDot: new THREE.SphereGeometry(0.085, 10, 10),
      quenchRing: new THREE.RingGeometry(0.26, 0.36, 18),
      particleOct: new THREE.OctahedronGeometry(0.07, 0),
      particleBox: new THREE.BoxGeometry(0.08, 0.04, 0.08),
      threadSeg: new THREE.CylinderGeometry(0.032, 0.032, 1, 6),
      threadTip: new THREE.SphereGeometry(0.062, 8, 8),
      animNeedleShaft: new THREE.ConeGeometry(0.038, 0.56, 8),
      animNeedleEye: new THREE.TorusGeometry(0.055, 0.018, 6, 12),
      shearBlade: new THREE.BoxGeometry(0.055, 0.028, 0.54),
      shearShank: new THREE.BoxGeometry(0.042, 0.028, 0.24),
      shearRing: new THREE.TorusGeometry(0.115, 0.028, 8, 16),
      shearScrew: new THREE.CylinderGeometry(0.042, 0.042, 0.052, 10),
    };
    this._sharedGeoSet = new Set(Object.values(this._sharedGeo));
    this._tmpA = new THREE.Vector3();
    this._tmpB = new THREE.Vector3();
    this._tmpDir = new THREE.Vector3();
    this._tmpUp = new THREE.Vector3(0, 1, 0);

    // Raycasting & persistent helpers
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.clothPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.10);
    this.elapsed = 0;

    this._initPersistentGuides();
    this._bindPointerEvents();
    this.resize();
  }

  _initPersistentGuides() {
    this.persistentObjects = new Set();

    // Band preview overlay
    this.bandPreviewMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.08, 1),
      new THREE.MeshBasicMaterial({
        color: '#ffd966',
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      })
    );
    this.bandPreviewMesh.visible = false;
    this.previewLayer.add(this.bandPreviewMesh);
    this.persistentObjects.add(this.bandPreviewMesh);

    // Full-board tailor's chalk seam guidelines (hovered & selected)
    this.hoverGuideMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.035, 1),
      new THREE.MeshBasicMaterial({
        color: '#fff2b2',
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      })
    );
    this.hoverGuideMesh.visible = false;
    this.previewLayer.add(this.hoverGuideMesh);
    this.persistentObjects.add(this.hoverGuideMesh);

    this.selectGuideMesh = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.045, 1),
      new THREE.MeshBasicMaterial({
        color: '#ffe066',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    this.selectGuideMesh.visible = false;
    this.previewLayer.add(this.selectGuideMesh);
    this.persistentObjects.add(this.selectGuideMesh);

    // Floating 3D Golden Sewing Needle above focused/selected pin
    const needleGroup = new THREE.Group();
    const goldMetal = new THREE.MeshStandardMaterial({
      color: '#ffe588',
      emissive: '#a87400',
      emissiveIntensity: 0.45,
      metalness: 0.85,
      roughness: 0.2,
    });
    const shaft = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.62, 8), goldMetal);
    shaft.rotation.x = Math.PI; // point downward!
    shaft.position.y = 0.34;
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.02, 6, 12), goldMetal);
    eye.position.y = 0.68;
    needleGroup.add(shaft, eye);
    needleGroup.visible = false;
    this.needleMesh = needleGroup;
    this.previewLayer.add(this.needleMesh);
    this.persistentObjects.add(this.needleMesh);
    needleGroup.traverse((c) => this.persistentObjects.add(c));

    // WYSIWYG 3D Studio tile cursor frame
    const cursorGroup = new THREE.Group();
    const curMat = new THREE.MeshBasicMaterial({ color: '#ffe57f' });
    const barL = new THREE.BoxGeometry(0.98, 0.06, 0.07);
    const barS = new THREE.BoxGeometry(0.07, 0.06, 0.98);
    const c1 = new THREE.Mesh(barL, curMat);
    c1.position.set(0, 0.14, 0.46);
    const c2 = new THREE.Mesh(barL, curMat);
    c2.position.set(0, 0.14, -0.46);
    const c3 = new THREE.Mesh(barS, curMat);
    c3.position.set(0.46, 0.14, 0);
    const c4 = new THREE.Mesh(barS, curMat);
    c4.position.set(-0.46, 0.14, 0);
    cursorGroup.add(c1, c2, c3, c4);
    cursorGroup.visible = false;
    this.editCursorMesh = cursorGroup;
    this.previewLayer.add(this.editCursorMesh);
    this.persistentObjects.add(this.editCursorMesh);
    cursorGroup.traverse((c) => this.persistentObjects.add(c));
  }

  setEditMode(enabled) {
    this.editMode = Boolean(enabled);
    this.editPainting = false;
    this.lastPaintedTileKey = '';
    if (this.editMode) {
      this.selectedSeam = null;
      this.hoveredSeam = null;
      this.hoveredPleatId = null;
    }
    this.seamLayer.visible = !this.editMode;
    this.editCursorMesh.visible = this.editMode;
  }

  setEditCursor(x, y) {
    if (!this.state) return;
    this.editCursor.x = Math.max(0, Math.min(this.state.width - 1, x));
    this.editCursor.y = Math.max(0, Math.min(this.state.height - 1, y));
  }

  setReducedMotion(val) {
    this.reducedMotion = !!val;
  }

  setHintHighlight(action) {
    this.hintHighlight = action || null;
  }

  setTargetedPleatId(pleatId) {
    this.targetedPleatId = pleatId ?? null;
  }

  resize() {
    const parent = this.canvas.parentElement;
    const w = parent ? parent.clientWidth : window.innerWidth;
    const h = parent ? parent.clientHeight : window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = Math.max(w / Math.max(h, 1), 0.3);
    this.camera.updateProjectionMatrix();
    this._updateCameraFraming();
  }

  resetView() {
    this.userZoom = 1.0;
    this.userPanX = 0;
    this.userPanZ = 0;
    this._updateCameraFraming();
    this.callbacks.onZoomChange?.(1.0);
  }

  _updateCameraFraming() {
    if (!this.state) return;
    const aspect = this.camera.aspect;
    const isPortrait = aspect < 0.85;
    const isCompactLandscape = aspect > 1.4 && (this.canvas.clientHeight || window.innerHeight) < 520;
    const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
    const tanHalfV = Math.tan(fovRad / 2);
    const tanHalfH = tanHalfV * aspect;

    // Exact playable half-extents (no pins in Studio edit mode -> fill full screen width!)
    const halfX = this.state.width * 0.5 + (this.editMode ? 0.14 : 0.52);
    const halfZ = this.state.height * 0.5 + (this.editMode ? 0.16 : 0.52);

    // Slightly steeper tabletop angle on portrait mobile for maximum tile clarity & zero clipping
    const dirY = isPortrait ? 0.94 : 0.88;
    const dirZ = isPortrait ? 0.36 : 0.56;
    const dirLen = Math.hypot(dirY, dirZ);
    const cosTilt = dirY / dirLen;
    const sinTilt = dirZ / dirLen;

    const fillX = isPortrait ? (this.editMode ? 0.96 : 0.95) : isCompactLandscape ? 0.86 : 0.8;
    const fillV = isPortrait
      ? this.editMode
        ? 0.64
        : 0.68
      : isCompactLandscape
        ? this.editMode
          ? 0.62
          : 0.6
        : this.editMode
          ? 0.56
          : 0.7;

    const distH = halfX / (fillX * tanHalfH) + halfZ * sinTilt;
    const distV = (halfZ * cosTilt) / (fillV * tanHalfV) + halfZ * sinTilt;
    const unzoomedDist = Math.max(distH, distV, isPortrait ? 6.2 : 6.4);
    this.baseDistUnzoomed = unzoomedDist;

    const effDist = unzoomedDist / this.userZoom;
    // Center the board cleanly between top HUD & bottom dock/palette
    const baseTargetZ = isPortrait
      ? this.editMode
        ? unzoomedDist * 0.012
        : -unzoomedDist * 0.026
      : isCompactLandscape && !this.editMode
        ? -unzoomedDist * 0.034
        : this.editMode
          ? unzoomedDist * 0.028
          : -0.05;
    const maxPanX = this.userZoom > 1.02 ? this.state.width * 0.48 : 0;
    const maxPanZ = this.userZoom > 1.02 ? this.state.height * 0.48 : 0;
    this.userPanX = THREE.MathUtils.clamp(this.userPanX, -maxPanX, maxPanX);
    this.userPanZ = THREE.MathUtils.clamp(this.userPanZ, -maxPanZ, maxPanZ);

    const targetX = this.userPanX;
    const targetZ = baseTargetZ + this.userPanZ;

    if (this.sunLight) {
      const sd = Math.max(9.0, Math.max(this.state.width, this.state.height) * 0.95);
      this.sunLight.shadow.camera.left = -sd;
      this.sunLight.shadow.camera.right = sd;
      this.sunLight.shadow.camera.top = sd;
      this.sunLight.shadow.camera.bottom = -sd;
      this.sunLight.shadow.camera.updateProjectionMatrix();
    }

    this.desiredCameraPos.set(targetX, effDist * (dirY / dirLen), targetZ + effDist * (dirZ / dirLen));
    this.cameraTarget.set(targetX, -0.05, targetZ);
    if (this.scene.fog && 'near' in this.scene.fog) {
      this.scene.fog.near = unzoomedDist * 1.45;
      this.scene.fog.far = unzoomedDist * 3.1;
    }
    this._layoutWorkshopProps();
  }

  loadLevel(state, chapterId, { preserveCamera = false } = {}) {
    this.state = state;
    this.chapter = CHAPTERS.find((c) => c.id === chapterId) || CHAPTERS[0];
    this.selectedSeam = null;
    this.hoveredSeam = null;
    this.hoveredPleatId = null;
    this.targetedPleatId = null;
    this.manualPeekAll = false;
    this.hintHighlight = null;

    this.scene.background.set(this.chapter.tableColor);
    this.scene.fog.color.set(this.chapter.tableColor);
    // Apply per-district atmospheric lighting & color temperature!
    const lCfg = CHAPTER_LIGHTING[this.chapter.id] || CHAPTER_LIGHTING[1];
    if (this.hemiLight) {
      this.hemiLight.color.set(lCfg.hemiSky);
      this.hemiLight.groundColor.set(lCfg.hemiGround);
      this.hemiLight.intensity = lCfg.hemiInt;
    }
    if (this.sunLight) {
      this.sunLight.color.set(lCfg.sunCol);
      this.sunLight.intensity = lCfg.sunInt;
      this.sunLight.position.set(lCfg.sunPos[0], lCfg.sunPos[1], lCfg.sunPos[2]);
    }
    if (this.rimLight) {
      this.rimLight.color.set(lCfg.rimCol);
      this.rimLight.intensity = lCfg.rimInt;
    }
    this.renderer.toneMappingExposure = lCfg.exposure;

    if (this.tableMat.map) this.tableMat.map.dispose();
    this.tableMat.map = createTableTexture(this.chapter.tableColor);
    this.tableMat.color.set('#ffffff');
    this.tableMat.needsUpdate = true;

    this._clearGroup(this.tileLayer);
    this._clearGroup(this.tetherLayer);
    this._clearGroup(this.entityLayer);
    this._clearGroup(this.seamLayer);
    this._clearGroup(this.propsLayer);
    this._clearGroup(this.vfxLayer);
    this._clearPreviewItems();
    this.tileNodes = [];
    this.entityNodes.clear();
    this.seamPins = [];
    this.pleatRidges.clear();
    this.tetherLines = [];
    this.spoolProps = [];
    this.particles = [];
    this.threadAnims = [];
    this.metroOrbs = [];
    this.ambientMotes = [];
    this._clearCandidatePreviews();

    if (this.fabricTexA) this.fabricTexA.dispose();
    if (this.fabricTexB) this.fabricTexB.dispose();
    if (this.fabricBump) this.fabricBump.dispose();
    const texA = createFabricTextures(this.chapter.fabricBase, this.chapter.fabricAlt, this.chapter.id);
    const texB = createFabricTextures(this.chapter.fabricAlt, this.chapter.fabricBase, this.chapter.id);
    this.fabricTexA = texA.map;
    this.fabricTexB = texB.map;
    this.fabricBump = texA.bumpMap;
    texB.bumpMap.dispose();

    const layout = this._computeAxisTargets(state);
    this.colPos = [...layout.colPos];
    this.colScale = [...layout.colScale];
    this.rowPos = [...layout.rowPos];
    this.rowScale = [...layout.rowScale];

    for (let y = 0; y < state.height; y++) {
      const row = [];
      for (let x = 0; x < state.width; x++) {
        const node = this._createTileNode(x, y, state.tiles[y][x], state);
        node.group.position.set(this.colPos[x], 0, this.rowPos[y]);
        this.tileLayer.add(node.group);
        row.push(node);
      }
      this.tileNodes.push(row);
    }

    let commuterIdx = 0;
    for (const ent of state.entities) {
      const enode = this._createEntityNode(ent, ent.type === 'commuter' ? commuterIdx++ : 0);
      enode.curPos.set(this.colPos[ent.x], 0.16, this.rowPos[ent.y]);
      enode.curYaw = dirToAngle(ent.dir);
      enode.group.position.copy(enode.curPos);
      enode.group.rotation.y = enode.curYaw;
      this.entityLayer.add(enode.group);
      this.entityNodes.set(ent.id, enode);
    }

    this._buildSwitchTethers(state);
    this._buildWorkshopProps(state);
    this._buildAmbientMotes();
    this._rebuildSeamPins();
    this._rebuildPleatRidges();
    this._rebuildStepPreviews();
    this.winZoomT = 0;
    this.shakeT = 0;
    this.unrollT = preserveCamera || this.reducedMotion ? 0 : 1.0;
    if (!preserveCamera) {
      this.userZoom = 1.0;
      this.userPanX = 0;
      this.userPanZ = 0;
      this.callbacks.onZoomChange?.(1.0);
    }
    this._updateCameraFraming();
    if (!preserveCamera) {
      this.cameraPos.copy(this.desiredCameraPos);
      this.camera.position.copy(this.cameraPos);
      this.camera.lookAt(this.cameraTarget);
    }
  }

  syncState(newState) {
    if (!this.state || newState.levelId !== this.state.levelId) return;
    const prevState = this.state;
    this.state = newState;
    this.hintHighlight = null;

    for (let y = 0; y < newState.height; y++) {
      for (let x = 0; x < newState.width; x++) {
        const node = this.tileNodes[y][x];
        const cell = newState.tiles[y][x];
        const isSignalFlip =
          (node.type === 'signal_green' && cell.type === 'signal_red') ||
          (node.type === 'signal_red' && cell.type === 'signal_green');
        if (node.type !== cell.type) {
          node.type = cell.type;
          if (isSignalFlip && node.signalRefs) {
            node.signalRefs.flashT = 1.0;
          } else {
            this._rebuildTileVisual(node, cell, x, y, newState);
          }
        }
        this._updateTileDynamicState(node, cell, x, y, newState);
      }
    }

    // Trigger expressive VFX & entity micro-animations from lastEvents
    for (const ev of newState.lastEvents || []) {
      if (ev.type === 'stitch') {
        const pIdx = Math.max(0, newState.pleats.findIndex((p) => p.id === ev.pleat.id));
        const pCol = SPOOL_PALETTE[pIdx % SPOOL_PALETTE.length].color;
        this._spawnPleatParticles(ev.pleat, pCol, 18);
        this._spawnSpoolThreadAnim('pull', pIdx, ev.pleat);
      } else if (ev.type === 'snip') {
        const sIdx = Math.min(Math.max(0, this.spoolProps.length - 1), newState.pleats.length);
        this._spawnPleatParticles(ev.pleat, '#ffffff', 14);
        this._spawnSpoolThreadAnim('recoil', sIdx, ev.pleat);
      } else if (ev.type === 'extinguish') {
        this._spawnTileParticles(ev.x, ev.y, '#e8f7ff', 18, 1.4);
      } else if (ev.type === 'ignite') {
        this._spawnTileParticles(ev.x, ev.y, '#ff7d2a', 14, 1.2);
      } else if (ev.type === 'push') {
        this._spawnTileParticles(ev.x, ev.y, '#f2c15c', 10, 0.9);
      } else if (ev.type === 'glide') {
        this._spawnTileParticles(ev.x, ev.y, '#d6f4ff', 12, 1.1);
        const en = this.entityNodes.get(ev.id);
        if (en && !this.reducedMotion && ev.path?.length >= 2) {
          en.glideWaypoints = ev.path;
          en.glideT = 1.0;
        }
      } else if (ev.type === 'metro') {
        this._spawnTileParticles(ev.fromX, ev.fromY, '#5ce8ff', 14, 1.3);
        this._spawnTileParticles(ev.toX, ev.toY, '#7efcff', 16, 1.5);
        const en = this.entityNodes.get(ev.id);
        if (en && !this.reducedMotion) {
          en.metroT = 1.0;
          en.metroFrom = { x: ev.fromX, y: ev.fromY };
          en.metroTo = { x: ev.toX, y: ev.toY };
          this._spawnMetroPulseOrb(ev.fromX, ev.fromY, ev.toX, ev.toY);
        }
      } else if (ev.type === 'bounce') {
        const en = this.entityNodes.get(ev.id);
        if (en) en.bounceT = 1.0;
      } else if (ev.type === 'win') {
        this._spawnTileParticles(ev.x, ev.y, '#ffd85e', 44, 2.4);
        this.winZoomT = this.reducedMotion ? 0 : 1.0;
        for (const en of this.entityNodes.values()) {
          if (en.type === 'commuter') en.winT = 1.0;
        }
      } else if (ev.type === 'fail') {
        const color = ev.reason === 'water' ? '#7fd6ff' : ev.reason === 'fire' ? '#ff7d2a' : '#ff4d5a';
        this._spawnTileParticles(ev.x, ev.y, color, 26, 1.8);
        if (ev.reason === 'van' || ev.reason === 'fire') {
          this.shakeT = this.reducedMotion ? 0 : 1.0;
        }
        const tNode =
          (ev.id && this.entityNodes.get(ev.id)) ||
          this.entityNodes.get('t') ||
          Array.from(this.entityNodes.values()).find((e) => e.type === 'commuter');
        if (tNode) {
          tNode.failReason = ev.reason;
          tNode.failT = 1.0;
        }
      }
    }

    // Clear fail/win anims on Undo
    if (newState.status === 'playing') {
      this.winZoomT = 0;
      this.shakeT = 0;
      for (const en of this.entityNodes.values()) {
        en.failT = 0;
        en.failReason = null;
        en.winT = 0;
      }
    }

    if (this.selectedSeam && newState.pleats.length >= newState.spools) {
      this.selectedSeam = null;
    }
    if (this.targetedPleatId && !newState.pleats.some((p) => p.id === this.targetedPleatId)) {
      this.targetedPleatId = null;
    }

    this._rebuildPleatRidges();
    this._rebuildStepPreviews();

    const prevById = new Map(prevState.entities.map((pe) => [pe.id, pe]));
    for (const e of newState.entities) {
      const en = this.entityNodes.get(e.id);
      const pe = prevById.get(e.id);
      if (!en) continue;
      if (pe && (pe.x !== e.x || pe.y !== e.y)) {
        if (en.metroT > 0 || en.glideT > 0) {
          // Metro dive-pop and Walkway multi-waypoint glide drive their own trajectories cleanly!
          en.slideOffsetX = 0;
          en.slideOffsetZ = 0;
          en.hopT = 0;
        } else {
          // Carry over relative world delta so stepping/pushing/undoing glides smoothly,
          // while stitching/snipping (same tile coords) locks 1:1 to the ground tile with zero lag!
          en.slideOffsetX += (this.colPos[pe.x] ?? 0) - (this.colPos[e.x] ?? 0);
          en.slideOffsetZ += (this.rowPos[pe.y] ?? 0) - (this.rowPos[e.y] ?? 0);
          if (newState.steps !== prevState.steps && e.type !== 'crate' && isCellActive(newState, e.x, e.y)) {
            en.hopT = 1.0;
          }
        }
      }
    }
  }

  flashBlockingPiles(piles) {
    for (const [rx, ry] of piles || []) {
      const node = this.tileNodes[ry]?.[rx];
      if (node) {
        node.shakeT = 1.0;
        this._spawnTileParticles(rx, ry, '#ff8e52', 10, 1.1);
      }
    }
  }

  _disposeObjectTree(obj) {
    obj.traverse((child) => {
      if (this.persistentObjects.has(child)) return;
      if (child.geometry && !this._sharedGeoSet.has(child.geometry)) {
        child.geometry.dispose();
      }
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const m of mats) m.dispose();
      }
    });
  }

  _clearGroup(group) {
    while (group.children.length > 0) {
      const child = group.children[0];
      group.remove(child);
      if (!this.persistentObjects.has(child)) {
        this._disposeObjectTree(child);
      }
    }
  }

  _clearPreviewItems() {
    for (let i = this.previewLayer.children.length - 1; i >= 0; i--) {
      const child = this.previewLayer.children[i];
      if (!this.persistentObjects.has(child)) {
        this.previewLayer.remove(child);
        this._disposeObjectTree(child);
      }
    }
    this.previewItems = [];
    this._clearCandidatePreviews();
  }

  _clearCandidatePreviews() {
    for (const arr of [
      this.quenchPreviewMeshes,
      this.ignitePreviewMeshes,
      this.pileWarnMeshes,
      this.ghostPreviewMeshes,
      this.tutorialArcMeshes,
    ]) {
      for (const m of arr) {
        this.previewLayer.remove(m);
        this._disposeObjectTree(m);
      }
      arr.length = 0;
    }
    this.lastCandidateKey = '';
  }

  _buildAmbientMotes() {
    this.ambientMotes = [];
    if (this.reducedMotion || !this.state) return;
    const moteColors = { 1: '#ffeec2', 2: '#9be6ff', 3: '#ffb074', 4: '#e8b8ff', 5: '#a8ffd8', 6: '#82d8ff' };
    const col = moteColors[this.chapter.id] || '#ffeec2';
    const spanX = this.state.width + 3;
    const spanZ = this.state.height + 3;
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(
        this._sharedGeo.arcDot,
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.28, depthWrite: false })
      );
      m.scale.setScalar(0.55 + (i % 3) * 0.2);
      const bx = (Math.random() - 0.5) * spanX;
      const bz = (Math.random() - 0.5) * spanZ;
      const by = 0.55 + Math.random() * 1.4;
      m.position.set(bx, by, bz);
      this.vfxLayer.add(m);
      this.ambientMotes.push({ mesh: m, bx, by, bz, phase: Math.random() * Math.PI * 2, spd: 0.4 + Math.random() * 0.5 });
    }
  }

  // ================= WORKSHOP TABLE DIORAMA PROPS =================

  _buildWorkshopProps(state) {
    this._clearGroup(this.propsLayer);
    this.spoolProps = [];
    const halfX = state.width * 0.5 + 1.35;
    const halfZ = state.height * 0.5 + 0.35;

    // Dynamic wooden thread spools on the cutting mat (1 per spool in level, color-matched to SPOOL_PALETTE!)
    const woodMat = new THREE.MeshStandardMaterial({ color: '#7a5233', roughness: 0.72 });
    for (let i = 0; i < state.spools; i++) {
      const pal = SPOOL_PALETTE[i % SPOOL_PALETTE.length];
      const sg = new THREE.Group();
      const topFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 16), woodMat.clone());
      topFlange.position.y = 0.22;
      topFlange.castShadow = true;
      const botFlange = topFlange.clone();
      botFlange.position.y = -0.14;
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.34, 12), woodMat.clone());
      core.position.y = 0.04;
      const threadMat = new THREE.MeshStandardMaterial({
        color: pal.color,
        emissive: pal.emissive,
        emissiveIntensity: 0.36,
        roughness: 0.42,
        metalness: 0.22,
      });
      const winding = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.30, 16), threadMat);
      winding.position.y = 0.04;
      winding.castShadow = true;
      // Top thread-spool ring indicator so standing spools stay readable from steeper angles too
      const topRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 8, 16), threadMat);
      topRing.rotation.x = Math.PI / 2;
      topRing.position.y = 0.255;
      sg.add(topFlange, botFlange, core, winding, topRing);
      sg.position.set(-halfX - 0.15, -0.22, -0.45 + i * 0.85);
      this.propsLayer.add(sg);
      this.spoolProps.push({ group: sg, winding, topRing, threadMat, spinVel: 0 });
    }
    woodMat.dispose();

    // Chapter-specific upper-right architectural desk prop (5 distinct district miniatures!)
    const deskProp = new THREE.Group();
    const chId = this.chapter?.id || 1;
    if (chId === 1) {
      // Ch.1 Old Town: Miniature unpainted balsa & cream paper scale-house
      const balsaMat = new THREE.MeshStandardMaterial({ color: '#e6d3b3', roughness: 0.82 });
      const roofMat = new THREE.MeshStandardMaterial({ color: '#c45b43', roughness: 0.72 });
      const winMat = new THREE.MeshStandardMaterial({ color: '#394b59', roughness: 0.4 });
      const baseHouse = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.38), balsaMat);
      baseHouse.position.y = -0.27;
      baseHouse.castShadow = true;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.24, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 0.02;
      roof.castShadow = true;
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.08), balsaMat);
      chimney.position.set(0.11, 0.04, -0.06);
      const w1 = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.10, 0.02), winMat);
      w1.position.set(-0.10, -0.24, 0.195);
      const w2 = w1.clone();
      w2.position.x = 0.10;
      deskProp.add(baseHouse, roof, chimney, w1, w2);
    } else if (chId === 2) {
      // Ch.2 Blue Canal: Crisp white origami paper boat on a swatch mat
      const paperMat = new THREE.MeshStandardMaterial({ color: '#f5f2ea', roughness: 0.78 });
      const swatchMat = new THREE.MeshStandardMaterial({ color: '#3d7da6', roughness: 0.65 });
      const matPad = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.36, 0.03, 18), swatchMat);
      matPad.position.y = -0.41;
      const hull = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.18, 4), paperMat);
      hull.rotation.x = Math.PI;
      hull.rotation.y = Math.PI / 4;
      hull.scale.set(1.45, 1, 0.72);
      hull.position.y = -0.30;
      hull.castShadow = true;
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.30, 3), paperMat);
      sail.position.y = -0.14;
      sail.castShadow = true;
      deskProp.add(matPad, hull, sail);
    } else if (chId === 3) {
      // Ch.3 Metro Works: Rolled cyan architectural blueprint scroll + brass compass
      const bpMat = new THREE.MeshStandardMaterial({ color: '#2b6a94', roughness: 0.68 });
      const edgeMat = new THREE.MeshStandardMaterial({ color: '#e6f2fa', roughness: 0.75 });
      const brassMat = new THREE.MeshStandardMaterial({ color: '#dfb44e', metalness: 0.76, roughness: 0.28 });
      const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.66, 14), bpMat);
      roll.rotation.z = Math.PI / 2;
      roll.position.set(0, -0.34, -0.04);
      roll.castShadow = true;
      for (const sx of [-0.33, 0.33]) {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.02, 12), edgeMat);
        cap.rotation.z = Math.PI / 2;
        cap.position.set(sx, -0.34, -0.04);
        deskProp.add(cap);
      }
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.06, 12), brassMat);
      band.rotation.z = Math.PI / 2;
      band.position.set(0, -0.34, -0.04);
      const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.025, 0.36), brassMat);
      leg1.position.set(-0.07, -0.40, 0.16);
      leg1.rotation.y = 0.24;
      const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.025, 0.36), brassMat);
      leg2.position.set(0.07, -0.40, 0.16);
      leg2.rotation.y = -0.24;
      deskProp.add(roll, band, leg1, leg2);
    } else if (chId === 4) {
      // Ch.4 Twilight Viaduct: Warm glowing miniature brass architect desk lamp!
      const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a64a', metalness: 0.78, roughness: 0.26 });
      const shadeMat = new THREE.MeshStandardMaterial({ color: '#394b6b', roughness: 0.45, metalness: 0.35 });
      const bulbMat = new THREE.MeshStandardMaterial({
        color: '#fff2b0',
        emissive: '#ffaa28',
        emissiveIntensity: 1.4,
        roughness: 0.2,
      });
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.06, 16), brassMat);
      base.position.y = -0.40;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.42, 8), brassMat);
      stem.position.set(0.05, -0.19, 0);
      stem.rotation.z = 0.22;
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.20, 14, 1, true), shadeMat);
      shade.position.set(-0.06, 0.02, 0);
      shade.rotation.z = 0.48;
      shade.castShadow = true;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), bulbMat);
      bulb.position.set(-0.08, -0.04, 0);
      deskProp.add(base, stem, shade, bulb);
    } else if (chId === 5) {
      // Ch.5 Heritage District: Crimson & brass wax-seal stamp resting on a sealed wax disc
      const waxMat = new THREE.MeshStandardMaterial({ color: '#b8322c', roughness: 0.38, metalness: 0.12 });
      const brassMat = new THREE.MeshStandardMaterial({ color: '#e3ba56', metalness: 0.82, roughness: 0.24 });
      const woodMat2 = new THREE.MeshStandardMaterial({ color: '#593320', roughness: 0.58 });
      const sealDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.045, 16), waxMat);
      sealDisc.position.set(-0.14, -0.40, 0.12);
      const stampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.09, 16), brassMat);
      stampBase.position.set(0.10, -0.37, -0.06);
      stampBase.castShadow = true;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.28, 12), woodMat2);
      handle.position.set(0.10, -0.19, -0.06);
      handle.castShadow = true;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), woodMat2);
      finial.position.set(0.10, -0.04, -0.06);
      deskProp.add(sealDisc, stampBase, handle, finial);
    } else {
      // Ch.6 Midnight Nexus: Miniature Brass Celestial Astrolabe / Drafting Orrery
      const plinthMat = new THREE.MeshStandardMaterial({ color: '#1b2842', roughness: 0.52, metalness: 0.25 });
      const brassMat = new THREE.MeshStandardMaterial({ color: '#e8c05a', metalness: 0.84, roughness: 0.24 });
      const coreMat = new THREE.MeshStandardMaterial({
        color: '#a8ecff',
        emissive: '#3cb4ff',
        emissiveIntensity: 1.15,
        roughness: 0.22,
      });
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.08, 18), plinthMat);
      plinth.position.y = -0.39;
      plinth.castShadow = true;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.22, 10), brassMat);
      stem.position.y = -0.26;
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 10, 24), brassMat);
      outerRing.position.y = -0.04;
      outerRing.rotation.set(0.45, 0.35, 0);
      outerRing.castShadow = true;
      const innerRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 10, 20), brassMat);
      innerRing.position.y = -0.04;
      innerRing.rotation.set(-0.65, 0.9, 0.35);
      const coreOrb = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), coreMat);
      coreOrb.position.y = -0.04;
      deskProp.add(plinth, stem, outerRing, innerRing, coreOrb);
    }
    deskProp.position.set(halfX + 0.22, 0, -halfZ * 0.55);
    deskProp.rotation.y = -0.35;
    this.propsLayer.add(deskProp);
    this.cushionProp = deskProp;

    // Architect's brass scale ruler + yellow drafting pencil on lower-right desk margin
    const deskTools = new THREE.Group();
    const rulerMat = new THREE.MeshStandardMaterial({ color: '#d8b25a', metalness: 0.72, roughness: 0.3 });
    const ruler = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.03, 0.14), rulerMat);
    ruler.position.set(0, -0.41, 0.10);
    ruler.castShadow = true;
    const pencilBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.72, 6),
      new THREE.MeshStandardMaterial({ color: '#f0b832', roughness: 0.5 })
    );
    pencilBody.rotation.z = Math.PI / 2;
    pencilBody.position.set(0.02, -0.39, -0.10);
    pencilBody.castShadow = true;
    const pencilTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.036, 0.14, 6),
      new THREE.MeshStandardMaterial({ color: '#dfc092', roughness: 0.7 })
    );
    pencilTip.rotation.z = -Math.PI / 2;
    pencilTip.position.set(0.45, -0.39, -0.10);
    const pencilLead = new THREE.Mesh(
      new THREE.ConeGeometry(0.014, 0.05, 6),
      new THREE.MeshStandardMaterial({ color: '#2b2b2b', roughness: 0.5 })
    );
    pencilLead.rotation.z = -Math.PI / 2;
    pencilLead.position.set(0.51, -0.39, -0.10);
    const eraser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.036, 0.08, 8),
      new THREE.MeshStandardMaterial({ color: '#de7c7c', roughness: 0.8 })
    );
    eraser.rotation.z = Math.PI / 2;
    eraser.position.set(-0.37, -0.39, -0.10);
    deskTools.add(ruler, pencilBody, pencilTip, pencilLead, eraser);
    deskTools.position.set(halfX + 0.24, 0, halfZ * 0.45);
    deskTools.rotation.y = -0.36;
    this.propsLayer.add(deskTools);
    this.shearsProp = deskTools;
    this._layoutWorkshopProps();
  }

  _layoutWorkshopProps(aspectOverride = null) {
    if (!this.state) return;
    const aspect = aspectOverride ?? this.camera.aspect;
    const isPortrait = aspect < 0.85;
    const halfX = this.state.width * 0.5 + 1.35;
    const halfZ = this.state.height * 0.5 + 0.35;

    if (isPortrait) {
      // Place props neatly below the cloth on portrait screens; lay thread spools on their side
      // so the glowing wound thread coil & unwinding animation are 100% visible from top-down mobile angles!
      const shelfZ = this.state.height * 0.5 + (this.editMode ? 0.88 : 1.18);
      const leftAnchor = -Math.max(1.2, this.state.width * 0.5 - 0.55);
      const rightAnchor = Math.max(1.2, this.state.width * 0.5 - 0.55);
      this.spoolProps.forEach((sp, i) => {
        sp.group.position.set(leftAnchor + i * 0.78, -0.16, shelfZ);
        sp.group.rotation.set(0, -0.16, Math.PI / 2);
      });
      if (this.cushionProp) {
        this.cushionProp.position.set(rightAnchor - 0.85, 0, shelfZ);
      }
      if (this.shearsProp) {
        this.shearsProp.position.set(rightAnchor + 0.05, 0, shelfZ);
        this.shearsProp.rotation.y = -0.22;
      }
    } else {
      this.spoolProps.forEach((sp, i) => {
        sp.group.position.set(-halfX - 0.15, -0.22, -0.45 + i * 0.85);
        sp.group.rotation.set(0, 0, 0);
      });
      if (this.cushionProp) {
        this.cushionProp.position.set(halfX + 0.18, 0, -halfZ * 0.55);
      }
      if (this.shearsProp) {
        this.shearsProp.position.set(halfX + 0.22, 0, halfZ * 0.45);
        this.shearsProp.rotation.y = -0.42;
      }
    }
  }

  // ================= SWITCH -> GATE / GOAL TETHERS =================

  _buildSwitchTethers(state) {
    this._clearGroup(this.tetherLayer);
    this.tetherLines = [];
    const switches = [];
    const targets = [];
    const metros = [];

    for (let y = 0; y < state.height; y++) {
      for (let x = 0; x < state.width; x++) {
        const type = state.tiles[y][x].type;
        if (type === 'switch') switches.push({ x, y });
        if (type === 'gate' || (type === 'goal' && state.goalLocked)) targets.push({ x, y });
        if (type === 'metro') metros.push({ x, y });
      }
    }

    for (const sw of switches) {
      for (const tg of targets) {
        const mat = new THREE.MeshBasicMaterial({
          color: '#ff7a18',
          transparent: true,
          opacity: 0.96,
          depthWrite: false,
        });
        const casingMat = new THREE.MeshBasicMaterial({
          color: '#2b1e14',
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        });
        const segs = [];
        const segGeo = new THREE.BoxGeometry(0.055, 0.045, 0.22);
        const caseGeo = new THREE.BoxGeometry(0.088, 0.032, 0.25);
        for (let k = 0; k < 9; k++) {
          const g = new THREE.Group();
          const casing = new THREE.Mesh(caseGeo, casingMat);
          const core = new THREE.Mesh(segGeo, mat);
          core.position.y = 0.01;
          g.add(casing, core);
          this.tetherLayer.add(g);
          segs.push(g);
        }
        // Moving directional pulse arrowhead gliding from Switch -> Target
        const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.22, 6), mat);
        arrow.rotation.x = Math.PI / 2;
        const arrowHolder = new THREE.Group();
        arrowHolder.add(arrow);
        this.tetherLayer.add(arrowHolder);

        const linePts = 24;
        const lineGeo = new THREE.BufferGeometry();
        lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(linePts * 3), 3));
        const lineMat = new THREE.LineBasicMaterial({
          color: '#ff7a18',
          transparent: true,
          opacity: 0.72,
          depthWrite: false,
        });
        const line = new THREE.Line(lineGeo, lineMat);
        this.tetherLayer.add(line);
        this.tetherLines.push({
          kind: 'switch',
          sw,
          tg,
          segs,
          arrowHolder,
          mat,
          casingMat,
          line,
          lineGeo,
          lineMat,
          linePts,
        });
      }
    }

    // Glowing cyan underground transit line linking paired Metro stations!
    if (metros.length >= 2) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#5ce8ff',
        transparent: true,
        opacity: 0.84,
        depthWrite: false,
      });
      const segs = [];
      for (let k = 0; k < 7; k++) {
        const dot = new THREE.Mesh(this._sharedGeo.arcDot, mat);
        dot.scale.set(0.88, 0.88, 0.88);
        this.tetherLayer.add(dot);
        segs.push(dot);
      }
      const linePts = 20;
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(linePts * 3), 3));
      const lineMat = new THREE.LineBasicMaterial({
        color: '#5ce8ff',
        transparent: true,
        opacity: 0.52,
        depthWrite: false,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      this.tetherLayer.add(line);
      this.tetherLines.push({ kind: 'metro', sw: metros[0], tg: metros[1], segs, mat, line, lineGeo, lineMat, linePts });
    }
  }

  // ================= TILES & ENTITIES =================

  _createTileNode(x, y, cell, state) {
    const group = new THREE.Group();
    const node = {
      x,
      y,
      group,
      type: cell.type,
      propGroup: new THREE.Group(),
      baseMesh: null,
      pileMesh: null,
      switchCap: null,
      gateBars: null,
      goalLock: null,
      goalStar: null,
      fireGroup: null,
      waterMesh: null,
      shakeT: 0,
      gateTargetY: 0,
    };
    group.add(node.propGroup);
    this._rebuildTileVisual(node, cell, x, y, state);

    if (cell.pile) {
      const pile = this._createSteelPile();
      group.add(pile);
      node.pileMesh = pile;
    } else if (cell.girder) {
      const girder = this._createRailGirder(cell.girder);
      group.add(girder);
      node.pileMesh = girder;
    }
    this._updateTileDynamicState(node, cell, x, y, state);
    return node;
  }

  _createSteelPile() {
    const g = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({
      color: '#e08046',
      roughness: 0.26,
      metalness: 0.84,
      emissive: '#451d07',
      emissiveIntensity: 0.28,
    });
    // Slim hammered-copper corner-bracket grommet rim around tile perimeter (unmistakable even under Timbers/Gates!)
    const barH = new THREE.BoxGeometry(0.96, 0.045, 0.055);
    const barV = new THREE.BoxGeometry(0.055, 0.045, 0.96);
    for (const z of [-0.46, 0.46]) {
      const b = new THREE.Mesh(barH, metal);
      b.position.set(0, 0.098, z);
      g.add(b);
    }
    for (const x of [-0.46, 0.46]) {
      const b = new THREE.Mesh(barV, metal);
      b.position.set(x, 0.098, 0);
      g.add(b);
    }
    const domeGeo = new THREE.SphereGeometry(0.105, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
    for (const [cx, cz] of [[0.38, -0.38], [-0.38, 0.38], [-0.38, -0.38], [0.38, 0.38]]) {
      const dome = new THREE.Mesh(domeGeo, metal);
      dome.position.set(cx, 0.115, cz);
      dome.castShadow = true;
      g.add(dome);
    }
    return g;
  }

  _createRailGirder(axis) {
    // Axis-Locked Seam Girder: twin brass bar-tacks along the locked fold direction
    const g = new THREE.Group();
    const brass = new THREE.MeshStandardMaterial({
      color: '#f0b84c',
      roughness: 0.25,
      metalness: 0.85,
      emissive: '#4d3200',
      emissiveIntensity: 0.25,
    });
    const capGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.05, 10);
    if (axis === 'x') {
      // Locks column folding (vertical pleats) -> horizontal clamping bars across left/right edges!
      const barGeo = new THREE.BoxGeometry(0.96, 0.055, 0.085);
      for (const z of [-0.40, 0.40]) {
        const bar = new THREE.Mesh(barGeo, brass);
        bar.position.set(0, 0.11, z);
        bar.castShadow = true;
        g.add(bar);
        for (const x of [-0.42, 0.42]) {
          const cap = new THREE.Mesh(capGeo, brass);
          cap.position.set(x, 0.12, z);
          g.add(cap);
        }
      }
    } else {
      // Locks row folding (horizontal pleats) -> vertical clamping bars across top/bottom edges!
      const barGeo = new THREE.BoxGeometry(0.085, 0.055, 0.96);
      for (const x of [-0.40, 0.40]) {
        const bar = new THREE.Mesh(barGeo, brass);
        bar.position.set(x, 0.11, 0);
        bar.castShadow = true;
        g.add(bar);
        for (const z of [-0.42, 0.42]) {
          const cap = new THREE.Mesh(capGeo, brass);
          cap.position.set(x, 0.12, z);
          g.add(cap);
        }
      }
    }
    return g;
  }

  _detectCorridorAxis(x, y, state) {
    if (!state || !state.tiles) return 'ns';
    const isOpen = (nx, ny) =>
      nx >= 0 &&
      nx < state.width &&
      ny >= 0 &&
      ny < state.height &&
      state.tiles[ny][nx].type !== 'wall';
    const horiz = isOpen(x - 1, y) || isOpen(x + 1, y);
    const vert = isOpen(x, y - 1) || isOpen(x, y + 1);
    if (horiz && !vert) return 'ew';
    if (vert && !horiz) return 'ns';
    return horiz && vert ? '4way' : 'ns';
  }

  _rebuildTileVisual(node, cell, x, y, state = this.state) {
    this._clearGroup(node.propGroup);
    node.switchCap = null;
    node.gateBars = null;
    node.gateBeacons = null;
    node.goalLock = null;
    node.goalStar = null;
    node.fireGroup = null;
    node.fireFlames = null;
    node.waterMesh = null;
    node.waterWaves = null;
    node.glideMesh = null;
    node.glideChevrons = null;
    node.signalRefs = null;

    const isPit = cell.type === 'pit';

    if (!isPit) {
      const tex = (x + y) % 2 === 0 ? this.fabricTexA : this.fabricTexB;
      const topMat = new THREE.MeshStandardMaterial({
        map: tex,
        bumpMap: this.fabricBump,
        bumpScale: 0.022,
        roughness: 0.82,
        metalness: 0.03,
      });
      const backingMat = new THREE.MeshStandardMaterial({
        color: '#524438',
        roughness: 0.94,
      });
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 0.96), [
        topMat,
        topMat,
        topMat,
        backingMat,
        topMat,
        topMat,
      ]);
      base.receiveShadow = true;
      base.castShadow = true;
      node.propGroup.add(base);
      node.baseMesh = base;
    } else {
      // Open broken-bridge construction pit cutout revealing cutting mat beneath + hazard curb
      const curbMat = new THREE.MeshStandardMaterial({ color: '#3b322c', roughness: 0.85 });
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.07, 0.08), curbMat);
      b1.position.set(0, 0.025, 0.44);
      const b2 = b1.clone();
      b2.position.z = -0.44;
      const b3 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.96), curbMat);
      b3.position.set(0.44, 0.025, 0);
      const b4 = b3.clone();
      b4.position.x = -0.44;
      node.propGroup.add(b1, b2, b3, b4);

      const stripeMat = new THREE.MeshStandardMaterial({ color: '#eab83a', roughness: 0.55 });
      const sGeoH = new THREE.BoxGeometry(0.14, 0.025, 0.085);
      const sGeoV = new THREE.BoxGeometry(0.085, 0.025, 0.14);
      for (const off of [-0.26, 0.0, 0.26]) {
        const sh1 = new THREE.Mesh(sGeoH, stripeMat);
        sh1.position.set(off, 0.06, 0.44);
        const sh2 = new THREE.Mesh(sGeoH, stripeMat);
        sh2.position.set(-off, 0.06, -0.44);
        const sv1 = new THREE.Mesh(sGeoV, stripeMat);
        sv1.position.set(0.44, 0.06, off);
        const sv2 = new THREE.Mesh(sGeoV, stripeMat);
        sv2.position.set(-0.44, 0.06, -off);
        node.propGroup.add(sh1, sh2, sv1, sv2);
      }
      node.baseMesh = b1;
    }

    if (cell.type === 'wall') {
      // Miniature Architectural Paper-and-Balsa City Buildings (3 deterministic silhouettes!)
      const variant = (x * 7 + y * 13 + this.chapter.id) % 3;
      const bodyColors = {
        1: ['#f6ebd8', '#eddcc2', '#e4d0b2'],
        2: ['#e6eef5', '#d5e2ed', '#ede5d8'],
        3: ['#ebd8c8', '#dfd0c2', '#e4cbb8'],
        4: ['#e6dff0', '#d8cfe6', '#ece4f2'],
        5: ['#e2eee6', '#d4e4da', '#ece8da'],
        6: ['#cdd9ec', '#becde3', '#d7e1f0'],
      };
      const roofColors = {
        1: ['#c86446', '#7b8fa1', '#b57b45'],
        2: ['#3d6e99', '#c4684b', '#527892'],
        3: ['#9e4e38', '#5e6b73', '#b8723d'],
        4: ['#6f4b8c', '#4b5b8c', '#a85f7a'],
        5: ['#3b7d65', '#b57644', '#507268'],
        6: ['#2b4c8c', '#20657d', '#544a8e'],
      };
      const bCol = (bodyColors[this.chapter.id] || bodyColors[1])[variant];
      const rCol = (roofColors[this.chapter.id] || roofColors[1])[variant];
      const wallMat = new THREE.MeshStandardMaterial({ color: bCol, roughness: 0.78 });
      const roofMat = new THREE.MeshStandardMaterial({ color: rCol, roughness: 0.68 });
      const isTwilight = this.chapter.id === 4 || this.chapter.id === 6;
      const winTex = isTwilight ? this._winTexTwilight : this._winTexDay;
      const winMat = new THREE.MeshStandardMaterial({
        map: winTex,
        color: '#ffffff',
        emissive: isTwilight ? '#e09822' : '#000000',
        emissiveMap: isTwilight ? winTex : null,
        emissiveIntensity: isTwilight ? 0.85 : 0,
        roughness: 0.32,
      });

      const h = variant === 1 ? 0.64 : variant === 2 ? 0.50 : 0.44;
      const block = new THREE.Mesh(new THREE.BoxGeometry(0.76, h, 0.76), wallMat);
      block.position.y = 0.09 + h * 0.5;
      block.castShadow = true;
      block.receiveShadow = true;
      node.propGroup.add(block);

      const winBand = new THREE.Mesh(new THREE.BoxGeometry(0.78, h * 0.42, 0.62), winMat);
      winBand.position.y = 0.09 + h * 0.56;
      const winBand2 = new THREE.Mesh(new THREE.BoxGeometry(0.62, h * 0.42, 0.78), winMat);
      winBand2.position.y = 0.09 + h * 0.56;
      node.propGroup.add(winBand, winBand2);

      if (variant === 0) {
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.26, 4), roofMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.09 + h + 0.13;
        roof.castShadow = true;
        node.propGroup.add(roof);
        // Occasional miniature balsa courtyard tree tucked at the corner
        if ((x + y) % 2 === 0) {
          const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.022, 0.028, 0.12, 6),
            new THREE.MeshStandardMaterial({ color: '#6b472b', roughness: 0.85 })
          );
          trunk.position.set(0.36, 0.15, 0.36);
          const crown = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.095, 0),
            new THREE.MeshStandardMaterial({
              color: this.chapter.id === 6 ? '#2d5758' : this.chapter.id === 4 ? '#3d6354' : '#5e9658',
              roughness: 0.75,
            })
          );
          crown.position.set(0.36, 0.25, 0.36);
          crown.castShadow = true;
          node.propGroup.add(trunk, crown);
        }
      } else if (variant === 1) {
        const topBox = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.18, 0.52), roofMat);
        topBox.position.y = 0.09 + h + 0.09;
        topBox.castShadow = true;
        node.propGroup.add(topBox);
      } else {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.06, 0.80), roofMat);
        cap.position.y = 0.09 + h + 0.03;
        const unit = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.28), wallMat);
        unit.position.set(0.12, 0.09 + h + 0.10, -0.10);
        // Cute café storefront awning on street level
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(0.52, 0.05, 0.14),
          new THREE.MeshStandardMaterial({ color: rCol, roughness: 0.6 })
        );
        awning.position.set(0, 0.24, 0.40);
        awning.rotation.x = 0.36;
        node.propGroup.add(cap, unit, awning);
      }
    } else if (cell.type === 'water') {
      const rimMat = new THREE.MeshStandardMaterial({ color: '#b8b1a4', roughness: 0.85 });
      const rim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.06, 0.92), rimMat);
      rim.position.y = 0.085;
      node.propGroup.add(rim);

      const wMat = new THREE.MeshStandardMaterial({
        color: '#2e8ec7',
        roughness: 0.22,
        metalness: 0.16,
        emissive: '#0c4166',
        emissiveIntensity: 0.35,
      });
      const water = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.07, 0.78), wMat);
      water.position.y = 0.114;
      water.receiveShadow = true;

      const foamMat = new THREE.MeshBasicMaterial({ color: '#c7f0ff', transparent: true, opacity: 0.82 });
      const waves = [];
      for (const [zOff, phase] of [[-0.17, 0], [0.15, 2.4]]) {
        const wave = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.015, 0.045), foamMat);
        wave.position.set(0, 0.042, zOff);
        water.add(wave);
        waves.push({ mesh: wave, phase, zOff });
      }
      node.propGroup.add(water);
      node.waterMesh = water;
      node.waterWaves = waves;
    } else if (cell.type === 'fire') {
      const fg = new THREE.Group();
      const emberBase = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.39, 0.055, 10),
        new THREE.MeshStandardMaterial({ color: '#2e140e', emissive: '#ff4200', emissiveIntensity: 0.62 })
      );
      emberBase.position.y = 0.10;
      fg.add(emberBase);

      const flames = [];
      const specs = [
        { r: 0.21, h: 0.56, seg: 6, col: '#ff4d1a', em: '#d92800', ox: -0.05, oz: -0.04, rz: 0.12, ph: 0 },
        { r: 0.17, h: 0.46, seg: 5, col: '#ff851a', em: '#ff5200', ox: 0.09, oz: 0.05, rz: -0.15, ph: 2.1 },
        { r: 0.12, h: 0.35, seg: 5, col: '#ffe866', em: '#ffaa00', ox: 0.0, oz: 0.02, rz: 0.04, ph: 4.2 },
      ];
      for (const sp of specs) {
        const m = new THREE.Mesh(
          new THREE.ConeGeometry(sp.r, sp.h, sp.seg),
          new THREE.MeshStandardMaterial({
            color: sp.col,
            emissive: sp.em,
            emissiveIntensity: 0.88,
            roughness: 0.32,
            transparent: true,
            opacity: 0.92,
          })
        );
        m.position.set(sp.ox, 0.11 + sp.h * 0.48, sp.oz);
        m.rotation.z = sp.rz;
        m.castShadow = true;
        fg.add(m);
        flames.push({ mesh: m, baseY: m.position.y, baseRz: sp.rz, ph: sp.ph });
      }

      node.propGroup.add(fg);
      node.fireGroup = fg;
      node.fireFlames = flames;
    } else if (cell.type === 'timber') {
      const timberMat = new THREE.MeshStandardMaterial({ color: '#9c6838', roughness: 0.82 });
      const hazardMat = new THREE.MeshStandardMaterial({ color: '#e0642c', roughness: 0.55 });
      for (let i = 0; i < 4; i++) {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.085, 0.10), i % 2 === 0 ? timberMat : hazardMat);
        beam.position.set(0, 0.15 + i * 0.085, i % 2 === 0 ? -0.14 : 0.14);
        beam.rotation.y = i % 2 === 0 ? 0.38 : -0.38;
        beam.rotation.z = (i - 1.5) * 0.06;
        beam.castShadow = true;
        node.propGroup.add(beam);
      }
      for (const sx of [-0.26, 0.26]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.08), timberMat);
        post.position.set(sx, 0.26, 0);
        post.castShadow = true;
        node.propGroup.add(post);
      }
    } else if (cell.type === 'switch') {
      const rim = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 0.055, 0.76),
        new THREE.MeshStandardMaterial({ color: '#3b3530', metalness: 0.45, roughness: 0.55 })
      );
      rim.position.y = 0.105;
      node.propGroup.add(rim);

      const cap = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.095, 0.56),
        new THREE.MeshStandardMaterial({
          color: '#ff8a24',
          emissive: '#b84800',
          emissiveIntensity: 0.5,
          metalness: 0.25,
          roughness: 0.28,
        })
      );
      cap.position.y = 0.145;
      cap.castShadow = true;
      node.propGroup.add(cap);
      node.switchCap = cap;
    } else if (cell.type === 'gate') {
      const gateGroup = new THREE.Group();
      const postMat = new THREE.MeshStandardMaterial({ color: '#474e57', metalness: 0.65, roughness: 0.35 });
      const redMat = new THREE.MeshStandardMaterial({ color: '#d9413b', roughness: 0.45 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: '#f7f3ea', roughness: 0.45 });
      const beaconMat = new THREE.MeshStandardMaterial({
        color: '#ff8a24',
        emissive: '#d44c00',
        emissiveIntensity: 0.9,
        roughness: 0.2,
      });
      const corridor = this._detectCorridorAxis(x, y, state);

      if (corridor === '4way') {
        // Open 4-way intersection: 4 tall red-and-white retractable hydraulic bollards + perimeter crossbars!
        const corners = [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]];
        for (const [cx, cz] of corners) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.46, 10), redMat);
          post.position.set(cx, 0.31, cz);
          post.castShadow = true;
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.073, 0.073, 0.11, 10), whiteMat);
          band.position.set(cx, 0.34, cz);
          const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.078, 10, 8), beaconMat);
          lamp.position.set(cx, 0.58, cz);
          gateGroup.add(post, band, lamp);

          const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.102, 0.03, 10), beaconMat);
          sock.position.set(cx, 0.105, cz);
          node.propGroup.add(sock);
        }
        // 4 slim striped caution rails framing all 4 approaches
        for (const zOff of [-0.34, 0.34]) {
          for (let i = 0; i < 3; i++) {
            const seg = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.072, 0.065), i % 2 === 0 ? redMat : whiteMat);
            seg.position.set(-0.20 + i * 0.20, 0.38, zOff);
            seg.castShadow = true;
            gateGroup.add(seg);
          }
        }
        for (const xOff of [-0.34, 0.34]) {
          for (let i = 0; i < 3; i++) {
            const seg = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.072, 0.20), i % 2 === 0 ? redMat : whiteMat);
            seg.position.set(xOff, 0.38, -0.20 + i * 0.20);
            seg.castShadow = true;
            gateGroup.add(seg);
          }
        }
      } else {
        // Corridor crossing gate: auto-oriented perpendicular to the road ('ns' = bar along X, 'ew' = rotated 90° along Z!)
        const rotY = corridor === 'ew' ? Math.PI / 2 : 0;
        const sockHolder = new THREE.Group();
        sockHolder.rotation.y = rotY;
        gateGroup.rotation.y = rotY;
        for (const xOff of [-0.34, 0.34]) {
          const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.52, 8), postMat);
          post.position.set(xOff, 0.34, 0);
          post.castShadow = true;
          const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), beaconMat);
          lamp.position.set(xOff, 0.63, 0);
          gateGroup.add(post, lamp);

          const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.03, 10), beaconMat);
          sock.position.set(xOff, 0.105, 0);
          sockHolder.add(sock);
        }
        for (let i = 0; i < 5; i++) {
          const seg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.095, 0.10), i % 2 === 0 ? redMat : whiteMat);
          seg.position.set(-0.30 + i * 0.15, 0.42, 0);
          seg.castShadow = true;
          gateGroup.add(seg);
        }
        node.propGroup.add(sockHolder);
      }
      node.propGroup.add(gateGroup);
      node.gateBars = gateGroup;
      node.gateBeacons = beaconMat;
    } else if (cell.type === 'goal') {
      const plazaMat = new THREE.MeshStandardMaterial({ color: '#e8d9b8', roughness: 0.72 });
      const goldMat = new THREE.MeshStandardMaterial({
        color: '#f7c948',
        emissive: '#8f5d00',
        emissiveIntensity: 0.38,
        metalness: 0.65,
        roughness: 0.24,
      });
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.42, 0.05, 20), goldMat);
      pad.position.y = 0.105;
      node.propGroup.add(pad);

      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.35, 0.055, 8, 20, Math.PI), goldMat);
      arch.position.y = 0.16;
      arch.castShadow = true;
      node.propGroup.add(arch);

      const clockFinial = new THREE.Group();
      const turret = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), plazaMat);
      const face = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.08, 0.24, 12),
        new THREE.MeshStandardMaterial({ color: '#2b241d', roughness: 0.4 })
      );
      face.rotation.x = Math.PI / 2;
      const dome = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.18, 6), goldMat);
      dome.position.y = 0.19;
      clockFinial.add(turret, face, dome);
      clockFinial.position.y = 0.34;
      node.propGroup.add(clockFinial);
      node.goalStar = clockFinial;

      const lockGroup = new THREE.Group();
      const lockMat = new THREE.MeshStandardMaterial({
        color: '#d9483b',
        emissive: '#821810',
        emissiveIntensity: 0.5,
        metalness: 0.45,
        roughness: 0.32,
      });
      const lockBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.13), lockMat);
      lockBody.position.y = 0.32;
      const lockShackle = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.032, 6, 12, Math.PI), lockMat);
      lockShackle.position.y = 0.43;
      const lockHalo = new THREE.Mesh(
        new THREE.TorusGeometry(0.41, 0.044, 8, 24),
        new THREE.MeshStandardMaterial({
          color: '#ff8a24',
          emissive: '#d44c00',
          emissiveIntensity: 0.9,
          roughness: 0.22,
        })
      );
      lockHalo.rotation.x = Math.PI / 2;
      lockHalo.position.y = 0.135;
      lockGroup.add(lockBody, lockShackle, lockHalo);
      node.propGroup.add(lockGroup);
      node.goalLock = lockGroup;
    } else if (cell.type === 'glide') {
      // Omni-Directional Glazed Glide Lane: symmetric ice-cyan glass tile + 4-edge silver trim + radial diamond shimmer!
      const trackMat = new THREE.MeshStandardMaterial({
        color: '#8ee4f5',
        emissive: '#1a607a',
        emissiveIntensity: 0.38,
        roughness: 0.14,
        metalness: 0.42,
      });
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.045, 0.86), trackMat);
      ribbon.position.y = 0.10;
      ribbon.receiveShadow = true;
      node.propGroup.add(ribbon);

      // Symmetric 4-sided brushed-aluminum perimeter frame (zero directional bias!)
      const trimMat = new THREE.MeshStandardMaterial({ color: '#dde8ef', metalness: 0.62, roughness: 0.25 });
      const barH = new THREE.BoxGeometry(0.88, 0.058, 0.045);
      const barV = new THREE.BoxGeometry(0.045, 0.058, 0.88);
      for (const off of [-0.42, 0.42]) {
        const rh = new THREE.Mesh(barH, trimMat);
        rh.position.set(0, 0.112, off);
        const rv = new THREE.Mesh(barV, trimMat);
        rv.position.set(off, 0.112, 0);
        node.propGroup.add(rh, rv);
      }
      // 2 concentric symmetric diamond shimmer rings pulsing radially outward (reads as omni-directional frictionless glide!)
      const rings = [];
      for (let ci = 0; ci < 2; ci++) {
        const rMat = new THREE.MeshBasicMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.36, 4), rMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.128;
        node.propGroup.add(ring);
        rings.push({ mesh: ring, mat: rMat, slot: ci });
      }
      node.glideMesh = ribbon;
      node.glideChevrons = rings;
    } else if (cell.type === 'signal_green' || cell.type === 'signal_red') {
      const isGreen = cell.type === 'signal_green';
      const corridor = this._detectCorridorAxis(x, y, state);
      const zebraMat = new THREE.MeshStandardMaterial({
        color: isGreen ? '#d8ffea' : '#ffe0e2',
        emissive: isGreen ? '#12994c' : '#a8141e',
        emissiveIntensity: 0.32,
        roughness: 0.5,
      });

      const stopMat = new THREE.MeshStandardMaterial({
        color: '#ff4d57',
        emissive: '#a8141e',
        emissiveIntensity: 0.58,
        roughness: 0.32,
      });
      const stopGroup = new THREE.Group();
      stopGroup.position.y = isGreen ? -0.24 : 0;
      stopGroup.visible = !isGreen;

      if (corridor === '4way') {
        // Open 4-way intersection: glowing crosswalk frame + 4 rising red edge stop-bars!
        const zBarH = new THREE.BoxGeometry(0.56, 0.02, 0.09);
        const zBarV = new THREE.BoxGeometry(0.09, 0.02, 0.56);
        for (const off of [-0.30, 0.30]) {
          const zh = new THREE.Mesh(zBarH, zebraMat);
          zh.position.set(0, 0.102, off);
          const zv = new THREE.Mesh(zBarV, zebraMat);
          zv.position.set(off, 0.102, 0);
          node.propGroup.add(zh, zv);

          const sh = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.10, 0.075), stopMat);
          sh.position.set(0, 0.145, off);
          sh.castShadow = true;
          const sv = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.10, 0.62), stopMat);
          sv.position.set(off, 0.145, 0);
          sv.castShadow = true;
          stopGroup.add(sh, sv);
        }
      } else {
        // Auto-aligned corridor crosswalk & perpendicular red stop-barrier!
        const rotY = corridor === 'ew' ? Math.PI / 2 : 0;
        const crossGroup = new THREE.Group();
        crossGroup.rotation.y = rotY;
        for (const zOff of [-0.24, 0, 0.24]) {
          const bar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.02, 0.11), zebraMat);
          bar.position.set(0, 0.102, zOff);
          crossGroup.add(bar);
        }
        node.propGroup.add(crossGroup);

        stopGroup.rotation.y = rotY;
        const stopBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.11, 0.10), stopMat);
        stopBar.position.set(0, 0.15, 0);
        stopBar.castShadow = true;
        stopGroup.add(stopBar);
      }
      node.propGroup.add(stopGroup);

      // 4-sided illuminated traffic light lantern atop corner pole (visible from EVERY direction!)
      const poleMat = new THREE.MeshStandardMaterial({ color: '#3b4048', metalness: 0.65, roughness: 0.35 });
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.56, 8), poleMat);
      pole.position.set(-0.34, 0.36, -0.34);
      pole.castShadow = true;
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.28, 0.15), poleMat);
      housing.position.set(-0.34, 0.58, -0.34);
      housing.castShadow = true;
      const redMat = new THREE.MeshStandardMaterial({
        color: isGreen ? '#4d1b1f' : '#ff4d57',
        emissive: '#ff303d',
        emissiveIntensity: isGreen ? 0.06 : 1.0,
        roughness: 0.2,
      });
      const greenMat = new THREE.MeshStandardMaterial({
        color: isGreen ? '#47f090' : '#18422a',
        emissive: '#22e078',
        emissiveIntensity: isGreen ? 1.0 : 0.06,
        roughness: 0.2,
      });
      // Wide glowing lens bands protruding cleanly on all 4 sides of the traffic lantern!
      const redBand = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.085, 0.185), redMat);
      redBand.position.set(-0.34, 0.64, -0.34);
      const greenBand = new THREE.Mesh(new THREE.BoxGeometry(0.185, 0.085, 0.185), greenMat);
      greenBand.position.set(-0.34, 0.52, -0.34);
      node.propGroup.add(pole, housing, redBand, greenBand);

      node.signalRefs = {
        redMat,
        greenMat,
        zebraMat,
        stopBar: stopGroup,
        stopMat,
        targetGreen: isGreen,
        flashT: 0,
      };
    } else if (cell.type === 'metro') {
      const frameMat = new THREE.MeshStandardMaterial({ color: '#276a94', metalness: 0.55, roughness: 0.32 });
      const darkStepMat = new THREE.MeshStandardMaterial({ color: '#17232e', roughness: 0.9 });
      const pit = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.68), darkStepMat);
      pit.position.y = 0.098;
      node.propGroup.add(pit);

      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 18, Math.PI), frameMat);
      arch.position.set(0, 0.16, -0.12);
      arch.castShadow = true;
      const arch2 = arch.clone();
      arch2.position.z = 0.12;
      node.propGroup.add(arch, arch2);

      // Glowing illuminated "M" Transit Signboard atop the Metro arch!
      const signFaceMat = new THREE.MeshStandardMaterial({
        map: this._metroSignTex,
        emissive: '#3cd8ff',
        emissiveMap: this._metroSignTex,
        emissiveIntensity: 0.55,
        roughness: 0.25,
      });
      const signRimMat = new THREE.MeshStandardMaterial({ color: '#184e73', metalness: 0.6, roughness: 0.3 });
      const signBox = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, 0.26), [
        signFaceMat,
        signFaceMat,
        signRimMat,
        signRimMat,
        signFaceMat,
        signFaceMat,
      ]);
      signBox.position.y = 0.54;
      signBox.castShadow = true;
      node.propGroup.add(signBox);
      node.goalStar = signBox;
    } else if (ARROW_DIRS[cell.type]) {
      // Dark embroidered medallion backing for crisp contrast on light fabric
      const medallion = new THREE.Mesh(
        new THREE.CylinderGeometry(0.35, 0.37, 0.025, 18),
        new THREE.MeshStandardMaterial({ color: '#3b2b1e', roughness: 0.85 })
      );
      medallion.position.y = 0.098;
      node.propGroup.add(medallion);

      const arrowMat = new THREE.MeshStandardMaterial({
        color: '#ffd25a',
        emissive: '#8f5900',
        emissiveIntensity: 0.35,
        roughness: 0.38,
      });
      const arrowGroup = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.032, 0.115), arrowMat);
      shaft.position.set(-0.08, 0.118, 0);
      // Flat horizontal triangle on XZ plane so N/S/E/W arrows are identically wide and crisp!
      const triShape = new THREE.Shape();
      triShape.moveTo(0.14, 0);
      triShape.lineTo(-0.12, 0.165);
      triShape.lineTo(-0.12, -0.165);
      triShape.closePath();
      const headGeo = new THREE.ExtrudeGeometry(triShape, { depth: 0.032, bevelEnabled: false });
      const head = new THREE.Mesh(headGeo, arrowMat);
      head.rotation.x = Math.PI / 2;
      head.position.set(0.15, 0.134, 0);
      arrowGroup.add(shaft, head);
      arrowGroup.rotation.y = dirToAngle(ARROW_DIRS[cell.type]);
      node.propGroup.add(arrowGroup);
    }
  }

  _updateTileDynamicState(node, cell, x, y, state) {
    if (cell.type === 'switch' && node.switchCap) {
      const pressed = state.entities.some((e) => e.x === x && e.y === y);
      node.switchCap.position.y = pressed ? 0.115 : 0.155;
      node.switchCap.material.color.set(pressed ? '#24e87e' : '#ff8a24');
      node.switchCap.material.emissive.set(pressed ? '#0b8a42' : '#b84800');
      node.switchCap.material.emissiveIntensity = pressed ? 0.8 : 0.5;
    }
    if (cell.type === 'gate' && node.gateBars) {
      node.gateTargetY = state.doorsOpen ? -0.58 : 0;
      if (node.gateBeacons) {
        node.gateBeacons.color.set(state.doorsOpen ? '#24e87e' : '#ff8a24');
        node.gateBeacons.emissive.set(state.doorsOpen ? '#0b8a42' : '#d44c00');
      }
    }
    if (cell.type === 'goal') {
      const locked = state.goalLocked && !state.doorsOpen;
      if (node.goalLock) node.goalLock.visible = locked;
      if (node.goalStar) node.goalStar.visible = !locked;
    }
    if ((cell.type === 'signal_green' || cell.type === 'signal_red') && node.signalRefs) {
      node.signalRefs.targetGreen = cell.type === 'signal_green';
    }
  }

  _createEntityNode(ent, commuterVariant = 0) {
    const group = new THREE.Group();
    const bodyGroup = new THREE.Group();
    group.add(bodyGroup);
    let windupKey = null;
    let sweeperBrush = null;

    if (ent.type === 'commuter') {
      const isSecond = commuterVariant > 0;
      const coatMat = new THREE.MeshStandardMaterial({
        color: isSecond ? '#2a7da6' : '#e6a82e',
        roughness: 0.62,
      });
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.23, 0.44, 12), coatMat);
      body.position.y = 0.24;
      body.castShadow = true;
      bodyGroup.add(body);

      const collar = new THREE.Mesh(
        new THREE.TorusGeometry(0.14, 0.036, 6, 12),
        new THREE.MeshStandardMaterial({ color: isSecond ? '#d9eef7' : '#fff2cf', roughness: 0.7 })
      );
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.44;
      bodyGroup.add(collar);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.145, 14, 12),
        new THREE.MeshStandardMaterial({ color: '#f6e1c6', roughness: 0.55 })
      );
      head.position.y = 0.56;
      head.castShadow = true;
      bodyGroup.add(head);

      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15, 0.16, 0.08, 12),
        new THREE.MeshStandardMaterial({ color: isSecond ? '#1d4d6b' : '#b8422e', roughness: 0.55 })
      );
      cap.position.set(0, 0.68, 0);
      cap.castShadow = true;
      bodyGroup.add(cap);

      const eyeMat = new THREE.MeshBasicMaterial({ color: '#1b1410' });
      const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), eyeMat);
      e1.position.set(0.125, 0.56, 0.052);
      const e2 = e1.clone();
      e2.position.z = -0.052;
      bodyGroup.add(e1, e2);

      const ptr = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.16, 4),
        new THREE.MeshStandardMaterial({
          color: isSecond ? '#8ef0d0' : '#ffe066',
          emissive: isSecond ? '#1c8064' : '#a67400',
          emissiveIntensity: 0.48,
        })
      );
      ptr.rotation.z = -Math.PI / 2;
      ptr.position.set(0.36, 0.22, 0);
      bodyGroup.add(ptr);
    } else if (ent.type === 'crate') {
      const woodMat = new THREE.MeshStandardMaterial({ color: '#c48c46', roughness: 0.72 });
      const frameMat = new THREE.MeshStandardMaterial({ color: '#45382e', metalness: 0.55, roughness: 0.4 });
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.40, 0.48), woodMat);
      crate.position.y = 0.26;
      crate.castShadow = true;
      const topTrim = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.52), frameMat);
      topTrim.position.y = 0.46;
      const botTrim = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.06, 0.52), frameMat);
      botTrim.position.y = 0.08;
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.50, 0.10, 0.50),
        new THREE.MeshStandardMaterial({ color: '#f5c247', emissive: '#6e4c00', emissiveIntensity: 0.25, roughness: 0.45 })
      );
      stripe.position.y = 0.26;
      bodyGroup.add(crate, topTrim, botTrim, stripe);
    } else if (ent.type === 'sweeper') {
      const botMat = new THREE.MeshStandardMaterial({ color: '#3272ad', roughness: 0.55 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: '#eef4fa', roughness: 0.5 });
      const wheelMat = new THREE.MeshStandardMaterial({ color: '#262b30', roughness: 0.85 });
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.38), botMat);
      chassis.position.y = 0.16;
      chassis.castShadow = true;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.34), whiteMat);
      cab.position.set(-0.04, 0.34, 0);
      cab.castShadow = true;
      const brush = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.40, 10), new THREE.MeshStandardMaterial({ color: '#f0be4a', roughness: 0.7 }));
      brush.rotation.x = Math.PI / 2;
      brush.position.set(0.27, 0.10, 0);
      sweeperBrush = brush;
      for (const [wx, wz] of [[-0.14, 0.20], [-0.14, -0.20], [0.12, 0.20], [0.12, -0.20]]) {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.05, 10), wheelMat);
        wh.rotation.x = Math.PI / 2;
        wh.position.set(wx, 0.07, wz);
        bodyGroup.add(wh);
      }
      windupKey = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.11, 0.11),
        new THREE.MeshStandardMaterial({
          color: '#ffd24a',
          emissive: '#d48200',
          emissiveIntensity: 0.75,
          roughness: 0.25,
        })
      );
      windupKey.position.set(-0.04, 0.49, 0);
      bodyGroup.add(chassis, cab, brush, windupKey);

      const ptr = new THREE.Mesh(
        new THREE.ConeGeometry(0.065, 0.14, 4),
        new THREE.MeshStandardMaterial({ color: '#8fd0ff', emissive: '#1e5b8c', emissiveIntensity: 0.45 })
      );
      ptr.rotation.z = -Math.PI / 2;
      ptr.position.set(0.38, 0.20, 0);
      bodyGroup.add(ptr);
    } else if (ent.type === 'van') {
      const vanMat = new THREE.MeshStandardMaterial({
        color: '#c42934',
        emissive: '#4d080d',
        emissiveIntensity: 0.3,
        roughness: 0.52,
      });
      const wheelMat = new THREE.MeshStandardMaterial({ color: '#222226', roughness: 0.85 });
      const cargo = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.34), vanMat);
      cargo.position.set(-0.08, 0.24, 0);
      cargo.castShadow = true;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.24, 0.32), vanMat);
      cab.position.set(0.21, 0.20, 0);
      cab.castShadow = true;
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.12, 0.28),
        new THREE.MeshStandardMaterial({ color: '#d8f1ff', roughness: 0.2 })
      );
      glass.position.set(0.29, 0.25, 0);
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.43, 0.06, 0.35),
        new THREE.MeshStandardMaterial({ color: '#ffdc66', roughness: 0.4 })
      );
      stripe.position.set(-0.08, 0.22, 0);
      const lightMat = new THREE.MeshBasicMaterial({ color: '#fff080' });
      const h1 = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), lightMat);
      h1.position.set(0.32, 0.14, 0.10);
      const h2 = h1.clone();
      h2.position.z = -0.10;
      for (const [wx, wz] of [[-0.16, 0.18], [-0.16, -0.18], [0.18, 0.18], [0.18, -0.18]]) {
        const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 10), wheelMat);
        wh.rotation.x = Math.PI / 2;
        wh.position.set(wx, 0.075, wz);
        bodyGroup.add(wh);
      }
      bodyGroup.add(cargo, cab, glass, stripe, h1, h2);
    }

    // Translucent golden time-stasis halo shown whenever an entity is tucked inside a pleat
    const stasisRing = new THREE.Mesh(
      this._sharedGeo.previewRing,
      new THREE.MeshBasicMaterial({
        color: '#ffe484',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      })
    );
    stasisRing.rotation.x = -Math.PI / 2;
    stasisRing.position.y = 0.34;
    stasisRing.visible = false;
    group.add(stasisRing);

    return {
      id: ent.id,
      type: ent.type,
      group,
      bodyGroup,
      windupKey,
      brush: sweeperBrush,
      stasisRing,
      curPos: new THREE.Vector3(),
      slideOffsetX: 0,
      slideOffsetZ: 0,
      curYaw: 0,
      hopT: 0,
      bounceT: 0,
      failT: 0,
      failReason: null,
      winT: 0,
      metroT: 0,
      metroFrom: null,
      metroTo: null,
      glideT: 0,
      glideWaypoints: null,
    };
  }

  _computeAxisTargets(state) {
    const computeOne = (size, axis) => {
      const pos = new Array(size).fill(0);
      const scale = new Array(size).fill(1);
      const seamX = new Array(size + 1).fill(0);

      let cursor = 0;
      let i = 0;
      while (i < size) {
        const pleat = state.pleats.find((p) => p.axis === axis && i >= p.start && i < p.end);
        if (pleat) {
          const isPeeking =
            this.manualPeekAll || this.hoveredPleatId === pleat.id || this.targetedPleatId === pleat.id;
          const count = pleat.end - pleat.start;
          const totalGap = isPeeking ? count * PEEK_GAP : PLEAT_GAP;
          const step = totalGap / count;
          seamX[pleat.start] = cursor;
          for (let k = pleat.start; k < pleat.end; k++) {
            pos[k] = cursor + (k - pleat.start + 0.5) * step;
            scale[k] = isPeeking ? PEEK_GAP * 0.92 : Math.max(0.14, step * 0.88);
            if (k > pleat.start) seamX[k] = cursor + (k - pleat.start) * step;
          }
          cursor += totalGap;
          seamX[pleat.end] = cursor;
          i = pleat.end;
        } else {
          seamX[i] = cursor;
          pos[i] = cursor + TILE_SIZE * 0.5;
          scale[i] = 1.0;
          cursor += TILE_SIZE;
          seamX[i + 1] = cursor;
          i++;
        }
      }

      const half = cursor * 0.5;
      for (let k = 0; k < size; k++) pos[k] -= half;
      for (let k = 0; k <= size; k++) seamX[k] -= half;
      return { pos, scale, seamPos: seamX, totalSpan: cursor };
    };

    const xRes = computeOne(state.width, 'x');
    const yRes = computeOne(state.height, 'y');
    return {
      colPos: xRes.pos,
      colScale: xRes.scale,
      seamX: xRes.seamPos,
      spanX: xRes.totalSpan,
      rowPos: yRes.pos,
      rowScale: yRes.scale,
      seamZ: yRes.seamPos,
      spanZ: yRes.totalSpan,
    };
  }

  _rebuildSeamPins() {
    this._clearGroup(this.seamLayer);
    this.seamPins = [];
    if (!this.state) return;

    const pinGeo = new THREE.SphereGeometry(0.14, 14, 12);
    const stemGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.22, 8);
    const hitGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.55, 10);

    const makePin = (axis, index, side) => {
      const mat = new THREE.MeshStandardMaterial({
        color: '#e5b95c',
        metalness: 0.55,
        roughness: 0.3,
        emissive: '#4d3200',
        emissiveIntensity: 0.2,
      });
      const g = new THREE.Group();
      const head = new THREE.Mesh(pinGeo.clone(), mat);
      head.position.y = 0.22;
      head.castShadow = true;
      const stem = new THREE.Mesh(stemGeo.clone(), mat);
      stem.position.y = 0.09;
      g.add(head, stem);

      const hit = new THREE.Mesh(hitGeo.clone(), new THREE.MeshBasicMaterial({ visible: false }));
      hit.position.y = 0.18;
      hit.userData = { kind: 'seam', axis, index };
      g.add(hit);

      this.seamLayer.add(g);
      this.seamPins.push({ axis, index, side, group: g, mat, hit });
    };

    for (let x = 0; x <= this.state.width; x++) {
      makePin('x', x, -1);
      makePin('x', x, 1);
    }
    for (let y = 0; y <= this.state.height; y++) {
      makePin('y', y, -1);
      makePin('y', y, 1);
    }
    pinGeo.dispose();
    stemGeo.dispose();
    hitGeo.dispose();
  }

  _rebuildPleatRidges() {
    for (const entry of this.pleatRidges.values()) {
      this.seamLayer.remove(entry.group);
      this._disposeObjectTree(entry.group);
    }
    this.pleatRidges.clear();
    if (!this.state) return;

    this.state.pleats.forEach((pleat, pIdx) => {
      const g = new THREE.Group();
      const crossCount = pleat.axis === 'x' ? this.state.height * 2 : this.state.width * 2;
      const len = pleat.axis === 'x' ? this.state.height : this.state.width;
      const palette = SPOOL_PALETTE[pIdx % SPOOL_PALETTE.length];
      const barMat = new THREE.MeshStandardMaterial({
        color: palette.color,
        emissive: palette.emissive,
        emissiveIntensity: 0.45,
        metalness: 0.4,
        roughness: 0.3,
      });

      const stitchPairs = [];
      const stitchStyle = pIdx % 3; // 0: X cross-stitch (Gold), 1: = parallel rail-stitch (Violet), 2: ◆ diamond lock-stitch (Coral)
      for (let i = 0; i < crossCount; i++) {
        const offset = -len / 2 + (i + 0.5) * (len / crossCount);
        const barA = new THREE.Mesh(this._sharedGeo.stitchBar, barMat);
        const barB = new THREE.Mesh(this._sharedGeo.stitchBar, barMat);
        if (stitchStyle === 0) {
          barA.rotation.y = Math.PI / 4;
          barB.rotation.y = -Math.PI / 4;
          if (pleat.axis === 'x') {
            barA.position.set(0, 0.16, offset);
            barB.position.set(0, 0.16, offset);
          } else {
            barA.position.set(offset, 0.16, 0);
            barB.position.set(offset, 0.16, 0);
          }
        } else if (stitchStyle === 1) {
          // Twin parallel rail-stitches '=' clearly distinct even in grayscale/colorblind vision!
          if (pleat.axis === 'x') {
            barA.position.set(0, 0.16, offset - 0.06);
            barB.position.set(0, 0.16, offset + 0.06);
          } else {
            barA.rotation.y = Math.PI / 2;
            barB.rotation.y = Math.PI / 2;
            barA.position.set(offset - 0.06, 0.16, 0);
            barB.position.set(offset + 0.06, 0.16, 0);
          }
        } else {
          // Bold diamond lock-stitches '◆' for Spool #3
          barA.scale.set(0.76, 1.15, 1.35);
          barB.scale.set(0.76, 1.15, 1.35);
          barA.rotation.y = Math.PI / 4;
          barB.rotation.y = -Math.PI / 4;
          if (pleat.axis === 'x') {
            barA.position.set(0, 0.165, offset);
            barB.position.set(0, 0.165, offset);
          } else {
            barA.position.set(offset, 0.165, 0);
            barB.position.set(offset, 0.165, 0);
          }
        }
        g.add(barA, barB);
        stitchPairs.push({ barA, barB, baseScale: barA.scale.clone(), tNorm: (i + 0.5) / crossCount });
      }

      // Complete pocket stasis indicator beads (entities + Fire/Water/Switch tucked inside!)
      const badges = [];
      let hasPressedSwitch = false;
      let hasVan = false;
      let hasCommuter = false;
      let hasSweeper = false;
      let hasCrate = false;
      let hasFire = false;
      let hasWater = false;
      let hasSignalG = false;
      let hasSignalR = false;
      let hasMetro = false;
      for (const e of this.state.entities) {
        const inside =
          pleat.axis === 'x'
            ? e.x >= pleat.start && e.x < pleat.end
            : e.y >= pleat.start && e.y < pleat.end;
        if (!inside) continue;
        if (e.type === 'van') hasVan = true;
        if (e.type === 'commuter') hasCommuter = true;
        if (e.type === 'sweeper') hasSweeper = true;
        if (e.type === 'crate') hasCrate = true;
        if (this.state.tiles[e.y][e.x].type === 'switch') hasPressedSwitch = true;
      }
      for (let ty = 0; ty < this.state.height; ty++) {
        for (let tx = 0; tx < this.state.width; tx++) {
          const inside =
            pleat.axis === 'x'
              ? tx >= pleat.start && tx < pleat.end
              : ty >= pleat.start && ty < pleat.end;
          if (!inside) continue;
          const tt = this.state.tiles[ty][tx].type;
          if (tt === 'fire') hasFire = true;
          if (tt === 'water') hasWater = true;
          if (tt === 'signal_green') hasSignalG = true;
          if (tt === 'signal_red') hasSignalR = true;
          if (tt === 'metro') hasMetro = true;
        }
      }
      if (hasPressedSwitch) badges.push('#6ef5a4');
      if (hasCommuter) badges.push('#ffe066');
      if (hasVan) badges.push('#ff5464');
      if (hasSweeper) badges.push('#7cc4ff');
      if (hasCrate) badges.push('#f5c16c');
      if (hasMetro) badges.push('#5ce8ff');
      if (hasSignalG) badges.push('#47f090');
      if (hasSignalR) badges.push('#ff4d57');
      if (hasFire) badges.push('#ff7d2a');
      if (hasWater) badges.push('#4cc9ff');
      badges.slice(0, 5).forEach((col, bi, arr) => {
        const b = new THREE.Mesh(
          this._sharedGeo.pocketDot,
          new THREE.MeshBasicMaterial({ color: col })
        );
        const off = (bi - (arr.length - 1) * 0.5) * 0.24;
        b.position.set(pleat.axis === 'x' ? 0 : off, 0.34, pleat.axis === 'x' ? off : 0);
        g.add(b);
      });

      // Clickable snip hitbox strictly INSIDE the cloth so border seam pins remain unobstructed
      const hitLen = Math.max(0.55, len - 0.24);
      const hitGeo =
        pleat.axis === 'x'
          ? new THREE.BoxGeometry(0.32, 0.42, hitLen)
          : new THREE.BoxGeometry(hitLen, 0.42, 0.32);
      const hitMesh = new THREE.Mesh(hitGeo, new THREE.MeshBasicMaterial({ visible: false }));
      hitMesh.position.y = 0.18;
      hitMesh.userData = { kind: 'pleat', pleatId: pleat.id };
      g.add(hitMesh);

      this.seamLayer.add(g);
      this.pleatRidges.set(pleat.id, { group: g, hitMesh, barMat, pleat, palette, stitchPairs });
    });
  }

  _rebuildStepPreviews() {
    this._clearPreviewItems();
    if (!this.state || this.state.status !== 'playing') return;

    const previews = computeStepPreview(this.state);
    for (const p of previews) {
      if (!p.active) continue;
      const isCommuter = p.type === 'commuter';
      const color = p.danger || p.vanClash
        ? '#ff4d5a'
        : isCommuter
          ? '#ffe270'
          : p.type === 'van'
            ? '#ff6b7a'
            : '#7cc4ff';

      // Destination ring
      if (p.fromX !== p.toX || p.fromY !== p.toY || p.bounced) {
        const ring = new THREE.Mesh(
          this._sharedGeo.previewRing,
          new THREE.MeshBasicMaterial({
            color,
            side: THREE.DoubleSide,
            transparent: true,
            opacity: isCommuter || p.vanClash ? 0.85 : 0.48,
          })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.115;
        this.previewLayer.add(ring);

        // Dotted arc trail from (fromX, fromY) to (toX, toY)
        const dots = [];
        for (let k = 1; k <= 3; k++) {
          const dot = new THREE.Mesh(
            this._sharedGeo.arcDot,
            new THREE.MeshBasicMaterial({
              color,
              transparent: true,
              opacity: isCommuter ? 0.82 : 0.48,
            })
          );
          this.previewLayer.add(dot);
          dots.push(dot);
        }

        // Danger exclamation marker for terrain hazard or Van clash!
        let alertMarker = null;
        if (isCommuter && (p.danger || p.vanClash)) {
          alertMarker = new THREE.Mesh(
            this._sharedGeo.dangerBar,
            new THREE.MeshBasicMaterial({ color: '#ff4d5a' })
          );
          this.previewLayer.add(alertMarker);
        }

        this.previewItems.push({
          ring,
          dots,
          alertMarker,
          fromX: p.fromX,
          fromY: p.fromY,
          toX: p.toX,
          toY: p.toY,
          bounced: p.bounced,
          initialDir: p.initialDir,
          isCommuter,
        });
      }
    }
  }

  _updateQuenchPreviews(coords) {
    for (const m of this.quenchPreviewMeshes) {
      this.previewLayer.remove(m);
      m.material.dispose();
    }
    this.quenchPreviewMeshes = [];
    for (const [qx, qy] of coords || []) {
      const m = new THREE.Mesh(
        this._sharedGeo.quenchRing,
        new THREE.MeshBasicMaterial({
          color: '#7cd9ff',
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(this.colPos[qx] ?? 0, 0.24, this.rowPos[qy] ?? 0);
      this.previewLayer.add(m);
      this.quenchPreviewMeshes.push(m);
    }
  }

  _spawnTileParticles(x, y, colorHex, count, speed = 1.4) {
    if (this.reducedMotion) return;
    const wx = this.colPos[x] ?? 0;
    const wz = this.rowPos[y] ?? 0;

    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        this._sharedGeo.particleOct,
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 })
      );
      m.position.set(wx + (Math.random() - 0.5) * 0.4, 0.25, wz + (Math.random() - 0.5) * 0.4);
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.4 + Math.random() * 0.8) * speed;
      this.vfxLayer.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(ang) * spd,
        vy: 1.4 + Math.random() * 1.8 * speed,
        vz: Math.sin(ang) * spd,
        life: 0.55 + Math.random() * 0.35,
        maxLife: 0.9,
      });
    }
  }

  _spawnPleatParticles(pleat, colorHex, count) {
    if (this.reducedMotion || !this.state) return;
    const layout = this._computeAxisTargets(this.state);
    const seamPos = pleat.axis === 'x' ? layout.seamX[pleat.start] : layout.seamZ[pleat.start];

    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(
        this._sharedGeo.particleBox,
        new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 })
      );
      const spread = (Math.random() - 0.5) * (pleat.axis === 'x' ? this.state.height : this.state.width);
      m.position.set(
        pleat.axis === 'x' ? seamPos : spread,
        0.22,
        pleat.axis === 'x' ? spread : seamPos
      );
      this.vfxLayer.add(m);
      this.particles.push({
        mesh: m,
        vx: (Math.random() - 0.5) * 1.2,
        vy: 1.2 + Math.random() * 1.4,
        vz: (Math.random() - 0.5) * 1.2,
        life: 0.5 + Math.random() * 0.25,
        maxLife: 0.75,
      });
    }
  }

  _spawnMetroPulseOrb(fromX, fromY, toX, toY) {
    if (this.reducedMotion) return;
    const mat = new THREE.MeshBasicMaterial({ color: '#9cfaff', transparent: true, opacity: 0.96 });
    const orb = new THREE.Mesh(this._sharedGeo.threadTip, mat);
    orb.scale.setScalar(1.65);
    this.vfxLayer.add(orb);
    this.metroOrbs.push({
      mesh: orb,
      mat,
      fromX,
      fromY,
      toX,
      toY,
      age: 0,
      duration: 0.34,
    });
  }

  _spawnSpoolThreadAnim(mode, spoolIdx, pleat) {
    if (this.reducedMotion || !this.state || !pleat) return;
    const sp = this.spoolProps[spoolIdx] || this.spoolProps[0];
    if (!sp) return;

    // Spin the physical wooden thread spool while unwinding (pull) or rewinding (recoil)
    sp.spinVel = mode === 'pull' ? 20 : -20;

    const layout = this._computeAxisTargets(this.state);
    const pal = SPOOL_PALETTE[spoolIdx % SPOOL_PALETTE.length];
    const pSpool = new THREE.Vector3(sp.group.position.x, sp.group.position.y + 0.14, sp.group.position.z);

    // Compute the two endpoints of the seam in world space, picking the nearer end to the spool as seamStart
    let endNeg;
    let endPos;
    if (pleat.axis === 'x') {
      const midX = (layout.seamX[pleat.start] + layout.seamX[pleat.end]) * 0.5;
      const halfZ = layout.spanZ * 0.5;
      endNeg = new THREE.Vector3(midX, 0.22, -halfZ);
      endPos = new THREE.Vector3(midX, 0.22, halfZ);
    } else {
      const midZ = (layout.seamZ[pleat.start] + layout.seamZ[pleat.end]) * 0.5;
      const halfX = layout.spanX * 0.5;
      endNeg = new THREE.Vector3(-halfX, 0.22, midZ);
      endPos = new THREE.Vector3(halfX, 0.22, midZ);
    }
    const startAtNeg = pSpool.distanceToSquared(endNeg) <= pSpool.distanceToSquared(endPos);
    const pStart = startAtNeg ? endNeg : endPos;
    const pEnd = startAtNeg ? endPos : endNeg;
    const pMidSeam = pStart.clone().add(pEnd).multiplyScalar(0.5);
    const pArcMid = pSpool.clone().add(pStart).multiplyScalar(0.5);

    const mat = new THREE.MeshBasicMaterial({
      color: pal.color,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
    });
    const extraMats = [];
    const group = new THREE.Group();

    // 10 feeder arc segments (spool -> seamStart) + 10 seam-sweep segments (seamStart -> seamEnd)
    const feederSegs = [];
    const seamSegs = [];
    for (let k = 0; k < 10; k++) {
      const s1 = new THREE.Mesh(this._sharedGeo.threadSeg, mat);
      s1.visible = false;
      group.add(s1);
      feederSegs.push(s1);
      const s2 = new THREE.Mesh(this._sharedGeo.threadSeg, mat);
      s2.visible = false;
      group.add(s2);
      seamSegs.push(s2);
    }

    let needle = null;
    let shears = null;
    if (mode === 'pull') {
      // Gleaming 3D golden sewing needle leading the thread from spool -> seamStart -> seamEnd
      const needleMat = new THREE.MeshStandardMaterial({
        color: '#ffe994',
        emissive: '#c48600',
        emissiveIntensity: 0.55,
        metalness: 0.85,
        roughness: 0.18,
        transparent: true,
        opacity: 1,
      });
      extraMats.push(needleMat);
      needle = new THREE.Group();
      const shaft = new THREE.Mesh(this._sharedGeo.animNeedleShaft, needleMat);
      shaft.rotation.x = Math.PI; // point downward into the seam
      shaft.position.y = 0.28;
      const eye = new THREE.Mesh(this._sharedGeo.animNeedleEye, needleMat);
      eye.position.y = 0.58;
      needle.add(shaft, eye);
      needle.position.copy(pSpool);
      group.add(needle);
    } else {
      // Articulated 3D Brass Tailor's Shears (twin metallic blades + brass finger loops + pivot screw!)
      const steelMat = new THREE.MeshStandardMaterial({
        color: '#e8eff5',
        emissive: '#384654',
        emissiveIntensity: 0.28,
        metalness: 0.88,
        roughness: 0.18,
        transparent: true,
        opacity: 1,
      });
      const brassMat = new THREE.MeshStandardMaterial({
        color: '#f2c152',
        emissive: '#8f5a00',
        emissiveIntensity: 0.35,
        metalness: 0.82,
        roughness: 0.24,
        transparent: true,
        opacity: 1,
      });
      extraMats.push(steelMat, brassMat);
      shears = new THREE.Group();

      const makeHalf = (sign) => {
        const half = new THREE.Group();
        const blade = new THREE.Mesh(this._sharedGeo.shearBlade, steelMat);
        blade.position.set(sign * 0.014, 0.01 * sign, 0.27);
        const shank = new THREE.Mesh(this._sharedGeo.shearShank, brassMat);
        shank.position.set(-sign * 0.02, 0.01 * sign, -0.14);
        const ring = new THREE.Mesh(this._sharedGeo.shearRing, brassMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(-sign * 0.105, 0.01 * sign, -0.34);
        half.add(blade, shank, ring);
        return half;
      };
      const halfA = makeHalf(1);
      const halfB = makeHalf(-1);
      const screw = new THREE.Mesh(this._sharedGeo.shearScrew, brassMat);
      shears.add(halfA, halfB, screw);
      shears.userData = { halfA, halfB };
      shears.position.set(pMidSeam.x, 0.85, pMidSeam.z);
      // Orient shears so blades cut cleanly across the seam direction
      const seamYaw = Math.atan2(pEnd.x - pStart.x, pEnd.z - pStart.z);
      shears.rotation.set(0.32, seamYaw + Math.PI * 0.35, 0);
      group.add(shears);
    }

    this.vfxLayer.add(group);
    this.threadAnims.push({
      mode,
      pleatId: pleat.id,
      startAtNeg,
      group,
      feederSegs,
      seamSegs,
      needle,
      shears,
      mat,
      extraMats,
      pSpool,
      pArcMid,
      pStart,
      pEnd,
      pMidSeam,
      snippedBurst: false,
      age: 0,
      duration: mode === 'pull' ? 0.62 : 0.68,
    });
  }

  // ================= 3-PLATFORM INPUT HELPERS =================

  setManualPeek(enabled) {
    this.manualPeekAll = !!enabled;
  }

  setGamepadFocus(seam, pleatId = null) {
    this.hoveredSeam = seam;
    this.hoveredPleatId = pleatId;
  }

  selectOrCommitSeam(axis, index) {
    if (!this.state || this.state.status !== 'playing') return;
    if (!this.selectedSeam) {
      if (this.state.pleats.length >= this.state.spools) {
        this.callbacks.onRejected?.({ reason: 'no_spools' });
        return;
      }
      this.selectedSeam = { axis, index };
      this.callbacks.onSeamSelect?.(this.selectedSeam);
      return;
    }

    if (this.selectedSeam.axis === axis && this.selectedSeam.index === index) {
      this.selectedSeam = null;
      this.callbacks.onSeamSelect?.(null);
      return;
    }

    if (this.selectedSeam.axis !== axis) {
      this.selectedSeam = { axis, index };
      this.callbacks.onSeamSelect?.(this.selectedSeam);
      return;
    }

    const a = this.selectedSeam.index;
    const b = index;
    this.selectedSeam = null;
    this.callbacks.onSeamSelect?.(null);
    this.callbacks.onRequestStitch?.(axis, a, b);
  }

  clearSelection() {
    this.selectedSeam = null;
    this.callbacks.onSeamSelect?.(null);
  }

  _isInteriorHiddenPin(axis, index) {
    if (!this.state) return false;
    return this.state.pleats.some((p) => p.axis === axis && index > p.start && index < p.end);
  }

  _projectToScreen(vec3) {
    const v = vec3.clone().project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: rect.left + (v.x * 0.5 + 0.5) * rect.width,
      y: rect.top + (-v.y * 0.5 + 0.5) * rect.height,
    };
  }

  _nearestSeamIndexForWorld(axis, worldPt) {
    if (!this.state) return 0;
    const layout = this._computeAxisTargets(this.state);
    const arr = axis === 'x' ? layout.seamX : layout.seamZ;
    const val = axis === 'x' ? worldPt.x : worldPt.z;
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < arr.length; i++) {
      if (this._isInteriorHiddenPin(axis, i)) continue;
      const d = Math.abs(arr[i] - val);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  _pickTarget(clientX, clientY) {
    if (!this.state) return null;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    // 1. Border seam pins — tie-break overlapping pins by exact 2D screen distance!
    const visiblePins = this.seamPins.filter((sp) => {
      if (this._isInteriorHiddenPin(sp.axis, sp.index)) return false;
      if (this.selectedSeam && this.pointerDragging && sp.axis !== this.selectedSeam.axis) return false;
      return true;
    });
    const pinHits = this.raycaster.intersectObjects(
      visiblePins.map((sp) => sp.hit),
      false
    );
    if (pinHits.length > 0) {
      let bestUd = pinHits[0].object.userData;
      let bestPxDist = Infinity;
      for (const h of pinHits) {
        const wp = new THREE.Vector3();
        h.object.getWorldPosition(wp);
        const scr = this._projectToScreen(wp);
        const d2 = Math.hypot(scr.x - clientX, scr.y - clientY);
        if (d2 < bestPxDist) {
          bestPxDist = d2;
          bestUd = h.object.userData;
        }
      }
      return { kind: 'seam', axis: bestUd.axis, index: bestUd.index };
    }

    // 2. Interior golden pleat ridges (tap inside cloth to snip)
    const pleatMeshes = Array.from(this.pleatRidges.values()).map((e) => e.hitMesh);
    if (pleatMeshes.length > 0 && !this.selectedSeam) {
      const pHits = this.raycaster.intersectObjects(pleatMeshes, false);
      if (pHits.length > 0) {
        return { kind: 'pleat', pleatId: pHits[0].object.userData.pleatId };
      }
    }

    // 3. Cloth interior plane hit (for smooth axis-inferred drag-to-pleat on phones & mouse!)
    const hitWorld = new THREE.Vector3();
    if (this.raycaster.ray.intersectPlane(this.clothPlane, hitWorld)) {
      const layout = this._computeAxisTargets(this.state);
      // While actively dragging a seam, clamp even outside the cloth border so drag never drops!
      if (this.pointerDragging && this.selectedSeam) {
        const idx = this._nearestSeamIndexForWorld(this.selectedSeam.axis, hitWorld);
        return { kind: 'seam', axis: this.selectedSeam.axis, index: idx };
      }
      if (
        Math.abs(hitWorld.x) <= layout.spanX * 0.5 + 0.4 &&
        Math.abs(hitWorld.z) <= layout.spanZ * 0.5 + 0.4
      ) {
        if (this.selectedSeam) {
          const idx = this._nearestSeamIndexForWorld(this.selectedSeam.axis, hitWorld);
          return { kind: 'seam', axis: this.selectedSeam.axis, index: idx };
        }
        return { kind: 'cloth', world: hitWorld };
      }
    }

    return null;
  }

  _pickEditTile(clientX, clientY) {
    if (!this.state) return null;
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hitWorld = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.clothPlane, hitWorld)) return null;
    const layout = this._computeAxisTargets(this.state);
    if (
      Math.abs(hitWorld.x) > layout.spanX * 0.5 + 0.1 ||
      Math.abs(hitWorld.z) > layout.spanZ * 0.5 + 0.1
    ) {
      return null;
    }
    let bestX = 0;
    let bestDx = Infinity;
    for (let x = 0; x < this.state.width; x++) {
      const dx = Math.abs(this.colPos[x] - hitWorld.x);
      if (dx < bestDx) {
        bestDx = dx;
        bestX = x;
      }
    }
    let bestY = 0;
    let bestDy = Infinity;
    for (let y = 0; y < this.state.height; y++) {
      const dy = Math.abs(this.rowPos[y] - hitWorld.z);
      if (dy < bestDy) {
        bestDy = dy;
        bestY = y;
      }
    }
    return { x: bestX, y: bestY };
  }

  _bindPointerEvents() {
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.state) return;
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.1 : 0.91;
        const nextZoom = THREE.MathUtils.clamp(this.userZoom * factor, 1.0, 2.4);
        this.userZoom = nextZoom;
        if (nextZoom <= 1.03) {
          this.userPanX = 0;
          this.userPanZ = 0;
        }
        this._updateCameraFraming();
        this.callbacks.onZoomChange?.(this.userZoom);
      },
      { passive: false }
    );

    this.canvas.addEventListener('pointerdown', (e) => {
      // Middle-button or Shift+left-drag pans when zoomed in on desktop
      if ((e.button === 1 || (e.button === 0 && e.shiftKey)) && this.userZoom > 1.03) {
        this.desktopPanning = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          startPanX: this.userPanX,
          startPanZ: this.userPanZ,
        };
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        return;
      }

      if (e.button === 2) {
        if (this.editMode) {
          // Right-click in Studio: instant erase tile & entity!
          const cell = this._pickEditTile(e.clientX, e.clientY);
          if (cell) {
            this.setEditCursor(cell.x, cell.y);
            this.callbacks.onEditErase?.(cell.x, cell.y);
          }
        } else if (this.selectedSeam) {
          this.clearSelection();
        } else {
          // Desktop convenience: right-click directly on a pleat ridge to snip it!
          const target = this._pickTarget(e.clientX, e.clientY);
          if (target?.kind === 'pleat') {
            this.callbacks.onRequestSnip?.(target.pleatId);
          }
        }
        return;
      }

      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size >= 2) {
        // Two-finger pinch-to-zoom & pan: cancel any 1-finger drag/paint cleanly
        this.pointerDragging = false;
        this.dragMovedToOtherSeam = false;
        this.pendingClothDrag = null;
        this.editPainting = false;
        this.lastPaintedTileKey = '';
        this.suppressSingleUntilZero = true;
        if (this.selectedSeam) this.clearSelection();
        const pts = Array.from(this.activePointers.values());
        this.pinchState = {
          startDist: Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y)),
          startZoom: this.userZoom,
          startMidX: (pts[0].x + pts[1].x) * 0.5,
          startMidY: (pts[0].y + pts[1].y) * 0.5,
          startPanX: this.userPanX,
          startPanZ: this.userPanZ,
        };
        return;
      }
      if (this.suppressSingleUntilZero) return;

      if (this.editMode) {
        const cell = this._pickEditTile(e.clientX, e.clientY);
        if (cell) {
          this.setEditCursor(cell.x, cell.y);
          this.editPainting = true;
          this.lastPaintedTileKey = `${cell.x},${cell.y}`;
          this.callbacks.onEditTile?.(cell.x, cell.y, false);
          try {
            this.canvas.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }
        return;
      }
      const target = this._pickTarget(e.clientX, e.clientY);
      if (!target) {
        if (this.selectedSeam) this.clearSelection();
        return;
      }
      if (target.kind === 'pleat') {
        this.callbacks.onRequestSnip?.(target.pleatId);
        return;
      }
      if (target.kind === 'seam') {
        if (
          this.selectedSeam &&
          this.selectedSeam.axis === target.axis &&
          this.selectedSeam.index !== target.index
        ) {
          this.selectOrCommitSeam(target.axis, target.index);
          this.pointerDragging = false;
        } else {
          this.selectOrCommitSeam(target.axis, target.index);
          this.pointerDragging = !!this.selectedSeam;
          this.dragMovedToOtherSeam = false;
          this.hoveredSeam = { axis: target.axis, index: target.index };
          try {
            this.canvas.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }
        }
        return;
      }
      if (target.kind === 'cloth' && !this.selectedSeam) {
        // Defer axis lock until drag exceeds 12px so vertical and horizontal drags work equally naturally!
        this.pendingClothDrag = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          hitWorld: target.world.clone(),
        };
        try {
          this.canvas.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      if (this.desktopPanning && e.pointerId === this.desktopPanning.pointerId && this.state) {
        const rect = this.canvas.getBoundingClientRect();
        const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
        const tanHalfV = Math.tan(fovRad / 2);
        const tanHalfH = tanHalfV * this.camera.aspect;
        const effDist = this.baseDistUnzoomed / this.userZoom;
        const worldPerPxX = (2 * effDist * tanHalfH) / Math.max(rect.width, 1);
        const worldPerPxZ = (2 * effDist * tanHalfV) / Math.max(rect.height, 1);
        this.userPanX = this.desktopPanning.startPanX - (e.clientX - this.desktopPanning.startX) * worldPerPxX;
        this.userPanZ = this.desktopPanning.startPanZ - (e.clientY - this.desktopPanning.startY) * worldPerPxZ;
        this._updateCameraFraming();
        return;
      }

      if (this.activePointers.has(e.pointerId)) {
        this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (this.activePointers.size >= 2 && this.pinchState && this.state) {
        const pts = Array.from(this.activePointers.values());
        const curDist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
        const curMidX = (pts[0].x + pts[1].x) * 0.5;
        const curMidY = (pts[0].y + pts[1].y) * 0.5;
        const nextZoom = THREE.MathUtils.clamp(
          this.pinchState.startZoom * (curDist / this.pinchState.startDist),
          1.0,
          2.4
        );
        this.userZoom = nextZoom;
        if (nextZoom <= 1.03) {
          this.userPanX = 0;
          this.userPanZ = 0;
        } else {
          const rect = this.canvas.getBoundingClientRect();
          const fovRad = THREE.MathUtils.degToRad(this.camera.fov);
          const tanHalfV = Math.tan(fovRad / 2);
          const tanHalfH = tanHalfV * this.camera.aspect;
          const effDist = this.baseDistUnzoomed / nextZoom;
          const worldPerPxX = (2 * effDist * tanHalfH) / Math.max(rect.width, 1);
          const worldPerPxZ = (2 * effDist * tanHalfV) / Math.max(rect.height, 1);
          this.userPanX = this.pinchState.startPanX - (curMidX - this.pinchState.startMidX) * worldPerPxX;
          this.userPanZ = this.pinchState.startPanZ - (curMidY - this.pinchState.startMidY) * worldPerPxZ;
        }
        this._updateCameraFraming();
        this.callbacks.onZoomChange?.(this.userZoom);
        return;
      }
      if (this.suppressSingleUntilZero) return;

      if (e.pointerType !== 'touch') {
        const rect = this.canvas.getBoundingClientRect();
        this.cameraTilt.x = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 0.42;
        this.cameraTilt.y = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 0.28;
      }

      if (this.editMode) {
        const cell = this._pickEditTile(e.clientX, e.clientY);
        if (cell) {
          this.setEditCursor(cell.x, cell.y);
          this.canvas.style.cursor = 'crosshair';
          const key = `${cell.x},${cell.y}`;
          if (this.editPainting && key !== this.lastPaintedTileKey) {
            this.lastPaintedTileKey = key;
            this.callbacks.onEditTile?.(cell.x, cell.y, true);
          }
        } else {
          this.canvas.style.cursor = 'default';
        }
        return;
      }

      // Resolve deferred interior-cloth drag axis once pointer travels >= 12px
      if (this.pendingClothDrag && !this.selectedSeam) {
        const dx = e.clientX - this.pendingClothDrag.startX;
        const dy = e.clientY - this.pendingClothDrag.startY;
        if (Math.hypot(dx, dy) >= 12) {
          const inferredAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
          const dirSign = inferredAxis === 'x' ? Math.sign(dx) : Math.sign(dy);
          // Snap start seam to trailing edge of touched tile along drag direction for intuitive tile-swipe folding!
          const layout = this._computeAxisTargets(this.state);
          const arr = inferredAxis === 'x' ? layout.seamX : layout.seamZ;
          const val = inferredAxis === 'x' ? this.pendingClothDrag.hitWorld.x : this.pendingClothDrag.hitWorld.z;
          let startIdx = this._nearestSeamIndexForWorld(inferredAxis, this.pendingClothDrag.hitWorld);
          if (dirSign > 0) {
            for (let i = arr.length - 1; i >= 0; i--) {
              if (!this._isInteriorHiddenPin(inferredAxis, i) && arr[i] <= val + 0.15) {
                startIdx = i;
                break;
              }
            }
          } else if (dirSign < 0) {
            for (let i = 0; i < arr.length; i++) {
              if (!this._isInteriorHiddenPin(inferredAxis, i) && arr[i] >= val - 0.15) {
                startIdx = i;
                break;
              }
            }
          }
          this.pendingClothDrag = null;
          this.selectOrCommitSeam(inferredAxis, startIdx);
          if (this.selectedSeam) {
            this.pointerDragging = true;
            this.startedFromClothInterior = true;
            this.dragMovedToOtherSeam = false;
          }
        } else {
          return;
        }
      }

      const target = this._pickTarget(e.clientX, e.clientY);
      if (target?.kind === 'pleat') {
        this.hoveredPleatId = target.pleatId;
        this.hoveredSeam = null;
        this.canvas.style.cursor = 'pointer';
      } else if (target?.kind === 'seam') {
        this.hoveredPleatId = null;
        this.hoveredSeam = { axis: target.axis, index: target.index };
        if (
          this.pointerDragging &&
          this.selectedSeam &&
          target.axis === this.selectedSeam.axis &&
          target.index !== this.selectedSeam.index
        ) {
          this.dragMovedToOtherSeam = true;
        }
        this.canvas.style.cursor = 'pointer';
      } else {
        this.hoveredPleatId = null;
        if (!this.pointerDragging) this.hoveredSeam = null;
        this.canvas.style.cursor = 'default';
      }

      // Desktop Tile Inspector hover tracking (non-intrusive, paused while dragging/selecting)
      if (e.pointerType !== 'touch' && !this.pointerDragging && !this.selectedSeam) {
        const hoverCell = target?.kind === 'cloth' ? this._pickEditTile(e.clientX, e.clientY) : null;
        const hKey = hoverCell ? `${hoverCell.x},${hoverCell.y}` : '';
        if (hKey !== this._lastHoverTileKey) {
          this._lastHoverTileKey = hKey;
          this.callbacks.onHoverTile?.(hoverCell);
        }
      } else if (this._lastHoverTileKey) {
        this._lastHoverTileKey = '';
        this.callbacks.onHoverTile?.(null);
      }
    });

    this.canvas.addEventListener('pointerleave', () => {
      if (this._lastHoverTileKey) {
        this._lastHoverTileKey = '';
        this.callbacks.onHoverTile?.(null);
      }
    });

    const endDrag = (e) => {
      if (this.desktopPanning && e.pointerId === this.desktopPanning.pointerId) {
        this.desktopPanning = null;
      }
      this.activePointers.delete(e.pointerId);
      if (this.activePointers.size < 2) {
        this.pinchState = null;
      }
      if (this.activePointers.size === 0) {
        this.suppressSingleUntilZero = false;
      }
      this.pointerDragging = false;
      this.startedFromClothInterior = false;
      this.dragMovedToOtherSeam = false;
      this.pendingClothDrag = null;
      this.editPainting = false;
      this.lastPaintedTileKey = '';
      try {
        this.canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    this.canvas.addEventListener('pointerup', (e) => {
      if (this.pointerDragging && this.selectedSeam && this.dragMovedToOtherSeam && this.hoveredSeam) {
        if (
          this.hoveredSeam.axis === this.selectedSeam.axis &&
          this.hoveredSeam.index !== this.selectedSeam.index
        ) {
          this.selectOrCommitSeam(this.hoveredSeam.axis, this.hoveredSeam.index);
        }
      } else if (this.startedFromClothInterior && this.selectedSeam && !this.dragMovedToOtherSeam) {
        // Auto-clear stuck selection if user aborted a cloth-interior swipe before reaching a 2nd seam
        this.clearSelection();
      }
      endDrag(e);
    });

    this.canvas.addEventListener('pointercancel', (e) => {
      endDrag(e);
      this.clearSelection();
    });

    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ================= RENDER LOOP =================

  render(dtInput = 1 / 60) {
    const dt = Math.min(Math.max(dtInput, 0.001), 0.05);
    this.elapsed += dt;

    if (this.state) {
      const lerpSpeed = this.reducedMotion ? 1.0 : Math.min(1, dt * 11.5);
      const layout = this._computeAxisTargets(this.state);

      for (let x = 0; x < this.state.width; x++) {
        this.colPos[x] = THREE.MathUtils.lerp(this.colPos[x], layout.colPos[x], lerpSpeed);
        this.colScale[x] = THREE.MathUtils.lerp(this.colScale[x], layout.colScale[x], lerpSpeed);
      }
      for (let y = 0; y < this.state.height; y++) {
        this.rowPos[y] = THREE.MathUtils.lerp(this.rowPos[y], layout.rowPos[y], lerpSpeed);
        this.rowScale[y] = THREE.MathUtils.lerp(this.rowScale[y], layout.rowScale[y], lerpSpeed);
      }

      // Candidate band preview + full live stitch-consequence previews (quench, ignite, ghost step arcs & pile halos!)
      let previewCheck = null;
      let previewAxis = null;
      let previewStart = -1;
      let previewEnd = -1;
      let candidateKey = '';
      if (
        !this.editMode &&
        this.selectedSeam &&
        this.hoveredSeam &&
        this.selectedSeam.axis === this.hoveredSeam.axis &&
        this.selectedSeam.index !== this.hoveredSeam.index
      ) {
        previewAxis = this.selectedSeam.axis;
        previewStart = Math.min(this.selectedSeam.index, this.hoveredSeam.index);
        previewEnd = Math.max(this.selectedSeam.index, this.hoveredSeam.index);
        previewCheck = validatePleat(this.state, previewAxis, previewStart, previewEnd);
        candidateKey = `${previewAxis}:${previewStart}-${previewEnd}:${previewCheck.ok}`;
      }

      if (candidateKey !== this.lastCandidateKey) {
        this._clearCandidatePreviews();
        this.lastCandidateKey = candidateKey;
        if (candidateKey && previewCheck) {
          if (previewCheck.ok) {
            const rxn = previewStitchReactions(this.state, previewAxis, previewStart, previewEnd);
            if (rxn.ok) {
              this._updateQuenchPreviews(rxn.extinguishedCoords);
              // Amber spark rings on Timbers that will ignite on next Step!
              for (const [bx, by] of rxn.ignitedTimberCoords || []) {
                const m = new THREE.Mesh(
                  this._sharedGeo.quenchRing,
                  new THREE.MeshBasicMaterial({
                    color: '#ff9632',
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 0.9,
                  })
                );
                m.rotation.x = -Math.PI / 2;
                m.userData = { gx: bx, gy: by };
                this.previewLayer.add(m);
                this.ignitePreviewMeshes.push(m);
              }
              // Ghost post-fold Commuter step destination ring + trail dots!
              for (const gp of rxn.previews || []) {
                if (gp.type !== 'commuter' || !gp.active) continue;
                if (gp.fromX === gp.toX && gp.fromY === gp.toY && !gp.bounced) continue;
                const gCol = gp.danger || gp.vanClash ? '#ff5c6c' : '#7efcff';
                const ring = new THREE.Mesh(
                  this._sharedGeo.previewRing,
                  new THREE.MeshBasicMaterial({
                    color: gCol,
                    side: THREE.DoubleSide,
                    transparent: true,
                    opacity: 0.92,
                  })
                );
                ring.rotation.x = -Math.PI / 2;
                ring.userData = { kind: 'ring', fromX: gp.fromX, fromY: gp.fromY, toX: gp.toX, toY: gp.toY };
                this.previewLayer.add(ring);
                this.ghostPreviewMeshes.push(ring);
                for (let k = 1; k <= 3; k++) {
                  const dot = new THREE.Mesh(
                    this._sharedGeo.arcDot,
                    new THREE.MeshBasicMaterial({ color: gCol, transparent: true, opacity: 0.85 })
                  );
                  dot.userData = {
                    kind: 'dot',
                    u: k / 4,
                    fromX: gp.fromX,
                    fromY: gp.fromY,
                    toX: gp.toX,
                    toY: gp.toY,
                  };
                  this.previewLayer.add(dot);
                  this.ghostPreviewMeshes.push(dot);
                }
              }
            }
          } else if (previewCheck.blockingPiles?.length) {
            // Copper-red warning halo directly on blocking piles/girders during hover!
            for (const [rx, ry] of previewCheck.blockingPiles) {
              const m = new THREE.Mesh(
                this._sharedGeo.quenchRing,
                new THREE.MeshBasicMaterial({
                  color: '#ff4d5a',
                  side: THREE.DoubleSide,
                  transparent: true,
                  opacity: 0.92,
                })
              );
              m.rotation.x = -Math.PI / 2;
              m.userData = { gx: rx, gy: ry };
              this.previewLayer.add(m);
              this.pileWarnMeshes.push(m);
            }
          }
        }
      }

      // Position live candidate reaction overlays
      for (let i = 0; i < this.quenchPreviewMeshes.length; i++) {
        const m = this.quenchPreviewMeshes[i];
        m.position.y = 0.25 + Math.sin(this.elapsed * 8) * 0.04;
      }
      for (const m of this.ignitePreviewMeshes) {
        m.position.set(this.colPos[m.userData.gx] ?? 0, 0.28 + Math.sin(this.elapsed * 9) * 0.04, this.rowPos[m.userData.gy] ?? 0);
        m.scale.setScalar(0.95 + Math.sin(this.elapsed * 7) * 0.12);
      }
      for (const m of this.pileWarnMeshes) {
        m.position.set(this.colPos[m.userData.gx] ?? 0, 0.24 + Math.sin(this.elapsed * 10) * 0.03, this.rowPos[m.userData.gy] ?? 0);
        m.scale.setScalar(1.05 + Math.sin(this.elapsed * 9) * 0.14);
      }
      for (const m of this.ghostPreviewMeshes) {
        const { kind, u, fromX, fromY, toX, toY } = m.userData;
        const fx = this.colPos[fromX] ?? 0;
        const fz = this.rowPos[fromY] ?? 0;
        const tx = this.colPos[toX] ?? 0;
        const tz = this.rowPos[toY] ?? 0;
        if (kind === 'ring') {
          m.position.set(tx, 0.16, tz);
          m.scale.setScalar(1.12 + Math.sin(this.elapsed * 7) * 0.12);
        } else {
          m.position.set(
            THREE.MathUtils.lerp(fx, tx, u),
            0.22 + Math.sin(u * Math.PI) * 0.22,
            THREE.MathUtils.lerp(fz, tz, u)
          );
        }
      }

      // Diegetic Level 1-1 Turn-0 Onboarding Thread Arc (sweeps from seam x:1 to x:3 until first interaction!)
      const showTut11 =
        !this.editMode &&
        this.state.levelId === '1-1' &&
        this.state.steps === 0 &&
        this.state.stitches === 0 &&
        !this.selectedSeam;
      if (showTut11 && this.tutorialArcMeshes.length === 0) {
        for (let k = 0; k < 7; k++) {
          const d = new THREE.Mesh(
            this._sharedGeo.arcDot,
            new THREE.MeshBasicMaterial({ color: '#ffe678', transparent: true, opacity: 0.9 })
          );
          this.previewLayer.add(d);
          this.tutorialArcMeshes.push(d);
        }
      } else if (!showTut11 && this.tutorialArcMeshes.length > 0) {
        for (const m of this.tutorialArcMeshes) {
          this.previewLayer.remove(m);
          this._disposeObjectTree(m);
        }
        this.tutorialArcMeshes.length = 0;
      }
      if (this.tutorialArcMeshes.length > 0) {
        const x1 = layout.seamX[1] ?? -0.5;
        const x2 = layout.seamX[3] ?? 0.5;
        const zEdge = layout.spanZ * 0.5 + 0.36;
        const sweep = (this.elapsed * 0.65) % 1;
        this.tutorialArcMeshes.forEach((d, idx) => {
          const frac = (idx / (this.tutorialArcMeshes.length - 1) + sweep) % 1;
          d.position.set(
            THREE.MathUtils.lerp(x1, x2, frac),
            0.24 + Math.sin(frac * Math.PI) * 0.42,
            zEdge
          );
          d.scale.setScalar(0.65 + Math.sin(frac * Math.PI) * 0.6);
        });
      }

      // Crisp 260ms cloth-unroll entrance animation
      if (this.unrollT > 0) {
        this.unrollT = Math.max(0, this.unrollT - dt * 3.8);
        const ease = 1 - this.unrollT * this.unrollT;
        this.tileLayer.scale.set(1, 0.55 + 0.45 * ease, 0.88 + 0.12 * ease);
        this.entityLayer.scale.setScalar(0.85 + 0.15 * ease);
      } else {
        this.tileLayer.scale.set(1, 1, 1);
        this.entityLayer.scale.set(1, 1, 1);
      }

      // Animate tiles (including true 3D V-fold tilt!)
      for (let y = 0; y < this.state.height; y++) {
        const pleatY = this.state.pleats.find((p) => p.axis === 'y' && y >= p.start && y < p.end);
        for (let x = 0; x < this.state.width; x++) {
          const node = this.tileNodes[y][x];
          const pleatX = this.state.pleats.find((p) => p.axis === 'x' && x >= p.start && x < p.end);
          const tucked = Boolean(pleatX || pleatY);
          const isInPreview =
            previewAxis === 'x'
              ? x >= previewStart && x < previewEnd
              : previewAxis === 'y'
                ? y >= previewStart && y < previewEnd
                : false;

          let targetY = 0;
          let targetRotZ = 0;
          let targetRotX = 0;
          if (tucked) {
            const pMatch = pleatX || pleatY;
            const peeking =
              this.manualPeekAll || this.hoveredPleatId === pMatch.id || this.targetedPleatId === pMatch.id;
            targetY = peeking ? -0.10 : -0.30;
            if (!peeking && pleatX) {
              const mid = (pleatX.start + pleatX.end - 1) * 0.5;
              targetRotZ = x <= mid ? -0.34 : 0.34;
            }
            if (!peeking && pleatY) {
              const mid = (pleatY.start + pleatY.end - 1) * 0.5;
              targetRotX = y <= mid ? 0.34 : -0.34;
            }
          } else if (isInPreview && previewCheck?.ok) {
            targetY = -0.09;
          }

          let shakeX = 0;
          if (node.shakeT > 0) {
            node.shakeT = Math.max(0, node.shakeT - dt * 3.5);
            shakeX = Math.sin(node.shakeT * 36) * 0.08 * node.shakeT;
          }

          node.group.position.x = this.colPos[x] + shakeX;
          node.group.position.z = this.rowPos[y];
          node.group.position.y = THREE.MathUtils.lerp(node.group.position.y, targetY, lerpSpeed);
          node.group.rotation.z = THREE.MathUtils.lerp(node.group.rotation.z, targetRotZ, lerpSpeed);
          node.group.rotation.x = THREE.MathUtils.lerp(node.group.rotation.x, targetRotX, lerpSpeed);
          node.group.scale.x = this.colScale[x];
          node.group.scale.z = this.rowScale[y];

          if (node.gateBars) {
            node.gateBars.position.y = THREE.MathUtils.lerp(node.gateBars.position.y, node.gateTargetY, lerpSpeed);
            node.gateBars.visible = node.gateBars.position.y > -0.52;
          }
          if (node.fireGroup && !tucked) {
            const flick = 0.92 + Math.sin(this.elapsed * 9 + x * 2 + y) * 0.12;
            node.fireGroup.scale.set(1, flick, 1);
            if (node.fireFlames) {
              for (const fl of node.fireFlames) {
                const s = 0.88 + Math.sin(this.elapsed * 13 + fl.ph + x) * 0.18;
                fl.mesh.scale.set(1, s, 1);
                fl.mesh.rotation.z = fl.baseRz + Math.sin(this.elapsed * 11 + fl.ph) * 0.08;
              }
            }
            if (!this.reducedMotion && this.particles.length < 80 && Math.random() < dt * 2.2) {
              const em = new THREE.Mesh(
                this._sharedGeo.arcDot,
                new THREE.MeshBasicMaterial({ color: '#ffbb44', transparent: true, opacity: 0.95 })
              );
              em.scale.setScalar(0.55);
              em.position.set(
                this.colPos[x] + (Math.random() - 0.5) * 0.28,
                0.38,
                this.rowPos[y] + (Math.random() - 0.5) * 0.28
              );
              this.vfxLayer.add(em);
              this.particles.push({
                mesh: em,
                vx: (Math.random() - 0.5) * 0.35,
                vy: 1.55 + Math.random() * 0.6,
                vz: (Math.random() - 0.5) * 0.35,
                life: 0.42,
                maxLife: 0.42,
              });
            }
          }
          if (node.waterMesh && !tucked) {
            node.waterMesh.position.y = 0.114 + Math.sin(this.elapsed * 3.2 + x + y) * 0.008;
            if (node.waterWaves && !this.reducedMotion) {
              for (const w of node.waterWaves) {
                w.mesh.position.x = Math.sin(this.elapsed * 1.45 + w.phase + x * 0.7) * 0.16;
              }
            }
          }
          if (node.glideChevrons && !tucked && !this.reducedMotion) {
            const pulse = (this.elapsed * 0.68) % 1;
            for (const c of node.glideChevrons) {
              const frac = (c.slot * 0.5 + pulse) % 1;
              c.mesh.scale.setScalar(0.28 + frac * 0.88);
              c.mat.opacity = Math.sin(frac * Math.PI) * 0.72;
            }
          }
          if (node.signalRefs) {
            const sr = node.signalRefs;
            const targetStopY = sr.targetGreen ? -0.24 : 0;
            sr.stopBar.position.y = THREE.MathUtils.lerp(sr.stopBar.position.y, targetStopY, lerpSpeed);
            sr.stopBar.visible = sr.stopBar.position.y > -0.19;
            if (sr.flashT > 0) {
              sr.flashT = Math.max(0, sr.flashT - dt * 5.2);
              sr.redMat.color.set('#ffba3b');
              sr.redMat.emissive.set('#ff9900');
              sr.redMat.emissiveIntensity = 1.1;
              sr.greenMat.color.set('#ffba3b');
              sr.greenMat.emissive.set('#ff9900');
              sr.greenMat.emissiveIntensity = 1.1;
            } else {
              sr.redMat.color.set(sr.targetGreen ? '#4d1b1f' : '#ff4d57');
              sr.redMat.emissive.set('#ff303d');
              sr.redMat.emissiveIntensity = sr.targetGreen ? 0.06 : 1.05;
              sr.greenMat.color.set(sr.targetGreen ? '#47f090' : '#18422a');
              sr.greenMat.emissive.set('#22e078');
              sr.greenMat.emissiveIntensity = sr.targetGreen ? 1.05 : 0.06;
              sr.zebraMat.color.set(sr.targetGreen ? '#d8ffea' : '#ffe0e2');
              sr.zebraMat.emissive.set(sr.targetGreen ? '#12994c' : '#a8141e');
            }
          }
          if (node.goalStar && node.goalStar.visible) {
            node.goalStar.rotation.y = this.elapsed * 1.8;
            node.goalStar.position.y = (node.type === 'metro' ? 0.54 : 0.36) + Math.sin(this.elapsed * 3.0) * 0.04;
          }
        }
      }

      // Animate Switch -> Gate/Goal conduits & Paired Metro underground transit arcs
      for (const tether of this.tetherLines) {
        if (tether.kind === 'metro') {
          const bothActive =
            isCellActive(this.state, tether.sw.x, tether.sw.y) &&
            isCellActive(this.state, tether.tg.x, tether.tg.y);
          const mCol = bothActive ? '#5ce8ff' : '#7b8b96';
          tether.mat.color.set(mCol);
          tether.mat.opacity = bothActive ? 0.86 : 0.24;
          if (tether.lineMat) {
            tether.lineMat.color.set(mCol);
            tether.lineMat.opacity = bothActive ? 0.54 : 0.16;
          }
          const sx = this.colPos[tether.sw.x];
          const sz = this.rowPos[tether.sw.y];
          const tx = this.colPos[tether.tg.x];
          const tz = this.rowPos[tether.tg.y];
          const sy = this.tileNodes[tether.sw.y][tether.sw.x].group.position.y + 0.44;
          const ty = this.tileNodes[tether.tg.y][tether.tg.x].group.position.y + 0.44;
          const span = Math.hypot(tx - sx, tz - sz);
          const peakH = Math.min(1.12, 0.54 + span * 0.10);
          const flow = bothActive ? (this.elapsed * 0.55) % 1 : 0;
          for (let k = 0; k < tether.segs.length; k++) {
            const frac = ((k + 0.5) / tether.segs.length + flow) % 1;
            const arcY = Math.sin(frac * Math.PI) * peakH;
            tether.segs[k].position.set(
              THREE.MathUtils.lerp(sx, tx, frac),
              THREE.MathUtils.lerp(sy, ty, frac) + arcY,
              THREE.MathUtils.lerp(sz, tz, frac)
            );
          }
          if (tether.lineGeo) {
            const posAttr = tether.lineGeo.attributes.position;
            const n = tether.linePts;
            for (let i = 0; i < n; i++) {
              const frac = i / (n - 1);
              const arcY = Math.sin(frac * Math.PI) * peakH;
              posAttr.setXYZ(
                i,
                THREE.MathUtils.lerp(sx, tx, frac),
                THREE.MathUtils.lerp(sy, ty, frac) + arcY,
                THREE.MathUtils.lerp(sz, tz, frac)
              );
            }
            posAttr.needsUpdate = true;
          }
          continue;
        }
        const swPressed = this.state.entities.some((e) => e.x === tether.sw.x && e.y === tether.sw.y);
        const colHex = swPressed ? '#24e87e' : '#ff7a18';
        tether.mat.color.set(colHex);
        tether.mat.opacity = 0.96;
        if (tether.lineMat) {
          tether.lineMat.color.set(colHex);
          tether.lineMat.opacity = swPressed ? 0.84 : 0.68;
        }
        const sx = this.colPos[tether.sw.x];
        const sz = this.rowPos[tether.sw.y];
        const tx = this.colPos[tether.tg.x];
        const tz = this.rowPos[tether.tg.y];
        const sy = this.tileNodes[tether.sw.y][tether.sw.x].group.position.y + 0.24;
        const ty = this.tileNodes[tether.tg.y][tether.tg.x].group.position.y + 0.48;
        const span = Math.hypot(tx - sx, tz - sz);
        const peakH = Math.min(1.32, 0.72 + span * 0.12);
        const arcPt = (f) => ({
          x: THREE.MathUtils.lerp(sx, tx, f),
          y: THREE.MathUtils.lerp(sy, ty, f) + Math.sin(f * Math.PI) * peakH,
          z: THREE.MathUtils.lerp(sz, tz, f),
        });
        const flow = (this.elapsed * (swPressed ? 0.62 : 0.28)) % 1;
        for (let k = 0; k < tether.segs.length; k++) {
          const frac = ((k + 0.5) / tether.segs.length + flow) % 1;
          const p0 = arcPt(frac);
          const p1 = arcPt(Math.min(1, frac + 0.04));
          tether.segs[k].position.set(p0.x, p0.y, p0.z);
          tether.segs[k].lookAt(p1.x, p1.y, p1.z);
        }
        if (tether.arrowHolder) {
          const af = 0.12 + ((this.elapsed * (swPressed ? 0.85 : 0.45)) % 0.78);
          const a0 = arcPt(af);
          const a1 = arcPt(Math.min(1, af + 0.04));
          tether.arrowHolder.position.set(a0.x, a0.y + 0.04, a0.z);
          tether.arrowHolder.lookAt(a1.x, a1.y + 0.04, a1.z);
        }
        if (tether.lineGeo) {
          const posAttr = tether.lineGeo.attributes.position;
          const n = tether.linePts;
          for (let i = 0; i < n; i++) {
            const p = arcPt(i / (n - 1));
            posAttr.setXYZ(i, p.x, p.y, p.z);
          }
          posAttr.needsUpdate = true;
        }
      }

      // Animate workshop table wooden spool coils (spool #i unwinds when pleat #i is active!)
      const usedSpools = this.state.pleats.length;
      this.spoolProps.forEach((sp, idx) => {
        const isAvailable = idx >= usedSpools;
        const targetR = isAvailable ? 1.0 : 0.40;
        sp.winding.scale.x = THREE.MathUtils.lerp(sp.winding.scale.x, targetR, lerpSpeed);
        sp.winding.scale.z = THREE.MathUtils.lerp(sp.winding.scale.z, targetR, lerpSpeed);
        if (sp.spinVel) {
          sp.winding.rotation.y += sp.spinVel * dt;
          sp.spinVel *= Math.exp(-dt * 6.5);
          if (Math.abs(sp.spinVel) < 0.05) sp.spinVel = 0;
        }
        if (sp.topRing) {
          const ringScale = isAvailable ? 1.0 : 0.55;
          sp.topRing.scale.setScalar(THREE.MathUtils.lerp(sp.topRing.scale.x, ringScale, lerpSpeed));
        }
        sp.threadMat.emissiveIntensity = isAvailable ? 0.42 : 0.04;
      });

      // Animate candidate band preview
      if (previewAxis && previewCheck) {
        this.bandPreviewMesh.visible = true;
        this.bandPreviewMesh.material.color.set(previewCheck.ok ? '#ffe066' : '#ff4d5a');
        this.bandPreviewMesh.material.opacity = previewCheck.ok
          ? 0.28 + Math.sin(this.elapsed * 7) * 0.06
          : 0.38;
        if (previewAxis === 'x') {
          const x0 = layout.seamX[previewStart];
          const x1 = layout.seamX[previewEnd];
          this.bandPreviewMesh.scale.set(Math.max(0.15, x1 - x0), 1, layout.spanZ + 0.15);
          this.bandPreviewMesh.position.set((x0 + x1) * 0.5, 0.14, 0);
        } else {
          const z0 = layout.seamZ[previewStart];
          const z1 = layout.seamZ[previewEnd];
          this.bandPreviewMesh.scale.set(layout.spanX + 0.15, 1, Math.max(0.15, z1 - z0));
          this.bandPreviewMesh.position.set(0, 0.14, (z0 + z1) * 0.5);
        }
      } else {
        this.bandPreviewMesh.visible = false;
      }

      // Position full-board tailor's chalk seam guidelines + bobbing 3D sewing needle!
      const placeGuide = (mesh, seam) => {
        if (!seam) {
          mesh.visible = false;
          return;
        }
        mesh.visible = true;
        if (seam.axis === 'x') {
          const sx = layout.seamX[seam.index] ?? 0;
          mesh.scale.set(0.06, 1, layout.spanZ + 0.72);
          mesh.position.set(sx, 0.135, 0);
        } else {
          const sz = layout.seamZ[seam.index] ?? 0;
          mesh.scale.set(layout.spanX + 0.72, 1, 0.06);
          mesh.position.set(0, 0.135, sz);
        }
      };
      placeGuide(this.hoverGuideMesh, this.hoveredSeam);
      placeGuide(this.selectGuideMesh, this.selectedSeam);

      const needleSeam = this.hoveredSeam || this.selectedSeam;
      if (!this.editMode && needleSeam && this.state.status === 'playing') {
        this.needleMesh.visible = true;
        const bob = Math.sin(this.elapsed * 5.5) * 0.07;
        if (needleSeam.axis === 'x') {
          const sx = layout.seamX[needleSeam.index] ?? 0;
          this.needleMesh.position.set(sx, 0.42 + bob, -(layout.spanZ * 0.5 + 0.36));
        } else {
          const sz = layout.seamZ[needleSeam.index] ?? 0;
          this.needleMesh.position.set(-(layout.spanX * 0.5 + 0.36), 0.42 + bob, sz);
        }
        this.needleMesh.rotation.y = this.elapsed * 1.4;
      } else {
        this.needleMesh.visible = false;
      }

      if (this.editMode && this.editCursorMesh) {
        this.editCursorMesh.visible = true;
        const cx = this.colPos[this.editCursor.x] ?? 0;
        const cz = this.rowPos[this.editCursor.y] ?? 0;
        this.editCursorMesh.position.set(cx, 0.02 + Math.sin(this.elapsed * 6) * 0.02, cz);
      } else if (this.editCursorMesh) {
        this.editCursorMesh.visible = false;
      }

      // Position seam pins with legal partner beacons & BFS hint pulse!
      for (const sp of this.seamPins) {
        const hiddenInterior = this._isInteriorHiddenPin(sp.axis, sp.index);
        sp.group.visible = !hiddenInterior;
        if (hiddenInterior) continue;

        const isSel =
          this.selectedSeam && this.selectedSeam.axis === sp.axis && this.selectedSeam.index === sp.index;
        const isHov =
          this.hoveredSeam && this.hoveredSeam.axis === sp.axis && this.hoveredSeam.index === sp.index;
        const isHintPin =
          this.hintHighlight?.type === 'stitch' &&
          this.hintHighlight.axis === sp.axis &&
          (this.hintHighlight.start === sp.index || this.hintHighlight.end === sp.index);

        let isValidPartner = false;
        let isInvalidPartner = false;
        if (this.selectedSeam && !isSel) {
          if (this.selectedSeam.axis === sp.axis) {
            const v = validatePleat(this.state, sp.axis, this.selectedSeam.index, sp.index);
            isValidPartner = v.ok;
            isInvalidPartner = !v.ok;
          } else {
            isInvalidPartner = true;
          }
        }

        let boundaryNudge = 0;
        for (const p of this.state.pleats) {
          if (p.axis !== sp.axis) continue;
          const isPeeking =
            this.manualPeekAll || this.hoveredPleatId === p.id || this.targetedPleatId === p.id;
          if (!isPeeking) {
            if (sp.index === p.start) boundaryNudge -= 0.11;
            if (sp.index === p.end) boundaryNudge += 0.11;
          }
        }

        if (sp.axis === 'x') {
          const sx = layout.seamX[sp.index] + boundaryNudge;
          const sz = sp.side * (layout.spanZ * 0.5 + 0.36);
          sp.group.position.set(sx, 0, sz);
        } else {
          const sz = layout.seamZ[sp.index] + boundaryNudge;
          const sx = sp.side * (layout.spanX * 0.5 + 0.36);
          sp.group.position.set(sx, 0, sz);
        }

        const hintPulse = isHintPin ? 1.28 + Math.sin(this.elapsed * 8) * 0.18 : 1.0;
        const validPulse = isValidPartner ? 1.15 + Math.sin(this.elapsed * 6) * 0.09 : 1.0;
        const pinBoost = this.camera.aspect < 0.85 ? 1.16 : 1.0;
        const targetScale =
          (isSel
            ? 1.46
            : isHov
              ? 1.28
              : isHintPin
                ? hintPulse
                : isValidPartner
                  ? validPulse
                  : isInvalidPartner
                    ? 0.68
                    : 0.92) * pinBoost;
        sp.group.scale.setScalar(THREE.MathUtils.lerp(sp.group.scale.x, targetScale, lerpSpeed));

        if (isSel) {
          sp.mat.color.set('#ffffff');
          sp.mat.emissive.set('#ffae00');
          sp.mat.emissiveIntensity = 0.95;
        } else if (isHintPin) {
          sp.mat.color.set('#7efcff');
          sp.mat.emissive.set('#14a3c7');
          sp.mat.emissiveIntensity = 0.85;
        } else if (isValidPartner) {
          sp.mat.color.set('#80ffb4');
          sp.mat.emissive.set('#1a9c52');
          sp.mat.emissiveIntensity = 0.65;
        } else if (isHov) {
          sp.mat.color.set('#ffe88a');
          sp.mat.emissive.set('#9c6e00');
          sp.mat.emissiveIntensity = 0.55;
        } else if (isInvalidPartner) {
          sp.mat.color.set('#6e5c4a');
          sp.mat.emissive.set('#1c140e');
          sp.mat.emissiveIntensity = 0.05;
        } else {
          sp.mat.color.set(this.chapter.threadColor);
          sp.mat.emissive.set('#3d2800');
          sp.mat.emissiveIntensity = 0.18;
        }
      }

      // Position multi-spool color-coded pleat ridges
      for (const { group, barMat, pleat, palette } of this.pleatRidges.values()) {
        const isSnipTarget =
          this.hoveredPleatId === pleat.id ||
          this.targetedPleatId === pleat.id ||
          (this.hintHighlight?.type === 'snip' && this.hintHighlight.pleatId === pleat.id);
        const lifted = isSnipTarget || this.manualPeekAll;
        if (pleat.axis === 'x') {
          const midX = (layout.seamX[pleat.start] + layout.seamX[pleat.end]) * 0.5;
          group.position.set(midX, lifted ? 0.08 : 0, 0);
          group.scale.set(1, 1, layout.spanZ / this.state.height);
        } else {
          const midZ = (layout.seamZ[pleat.start] + layout.seamZ[pleat.end]) * 0.5;
          group.position.set(0, lifted ? 0.08 : 0, midZ);
          group.scale.set(layout.spanX / this.state.width, 1, 1);
        }
        const isHintSnip = this.hintHighlight?.type === 'snip' && this.hintHighlight.pleatId === pleat.id;
        barMat.color.set(isHintSnip ? '#7efcff' : isSnipTarget ? '#ff8f8f' : palette.color);
        barMat.emissive.set(isHintSnip ? '#14a3c7' : isSnipTarget ? '#b32424' : palette.emissive);
      }

      // Animate entities (with spinning/frozen Sweeper key, bounce lunge, defeat & win animations!)
      for (const ent of this.state.entities) {
        const en = this.entityNodes.get(ent.id);
        if (!en) continue;
        const active = isCellActive(this.state, ent.x, ent.y);
        const tileY = this.tileNodes[ent.y][ent.x].group.position.y;
        const targetX = this.colPos[ent.x];
        const targetZ = this.rowPos[ent.y];
        const targetY = tileY + 0.10;

        en.slideOffsetX = THREE.MathUtils.lerp(en.slideOffsetX, 0, lerpSpeed);
        en.slideOffsetZ = THREE.MathUtils.lerp(en.slideOffsetZ, 0, lerpSpeed);
        if (Math.abs(en.slideOffsetX) < 0.0005) en.slideOffsetX = 0;
        if (Math.abs(en.slideOffsetZ) < 0.0005) en.slideOffsetZ = 0;

        let drawX = targetX + en.slideOffsetX;
        let drawZ = targetZ + en.slideOffsetZ;
        let metroScale = 1.0;
        let metroYOff = 0;
        if (en.metroT > 0 && en.metroFrom && en.metroTo) {
          en.metroT = Math.max(0, en.metroT - dt * 2.8);
          const prog = 1 - en.metroT;
          if (prog < 0.44) {
            const p = prog / 0.44;
            drawX = this.colPos[en.metroFrom.x] ?? targetX;
            drawZ = this.rowPos[en.metroFrom.y] ?? targetZ;
            metroScale = Math.max(0.08, 1 - p * 0.92);
            metroYOff = -p * 0.18;
          } else {
            const p = (prog - 0.44) / 0.56;
            drawX = this.colPos[en.metroTo.x] ?? targetX;
            drawZ = this.rowPos[en.metroTo.y] ?? targetZ;
            metroScale = 0.08 + Math.min(1, p * 1.12) * 0.92 + Math.sin(p * Math.PI) * 0.14;
            metroYOff = (1 - p) * -0.14 + Math.sin(p * Math.PI) * 0.14;
          }
        } else if (en.glideT > 0 && en.glideWaypoints?.length >= 2) {
          // Smooth ground-hugging multi-waypoint glide along Moving Walkways!
          en.glideT = Math.max(0, en.glideT - dt * 3.4);
          const prog = 1 - en.glideT;
          const segs = en.glideWaypoints.length - 1;
          const scaled = Math.min(segs, prog * segs);
          const idx = Math.min(segs - 1, Math.floor(scaled));
          const frac = scaled - idx;
          const [ax, ay] = en.glideWaypoints[idx];
          const [bx, by] = en.glideWaypoints[idx + 1];
          drawX = THREE.MathUtils.lerp(this.colPos[ax] ?? targetX, this.colPos[bx] ?? targetX, frac);
          drawZ = THREE.MathUtils.lerp(this.rowPos[ay] ?? targetZ, this.rowPos[by] ?? targetZ, frac);
        }
        en.curPos.set(drawX, targetY, drawZ);

        let hopLift = 0;
        if (en.hopT > 0) {
          en.hopT = Math.max(0, en.hopT - dt * 4.2);
          hopLift = Math.sin(en.hopT * Math.PI) * 0.24;
        }
        let bounceSquash = 1.0;
        if (en.bounceT > 0) {
          en.bounceT = Math.max(0, en.bounceT - dt * 5.0);
          bounceSquash = 1.0 - Math.sin(en.bounceT * Math.PI) * 0.22;
        }
        let extraY = 0;
        let extraSpin = 0;
        let failScale = 1.0;
        if (en.failT > 0) {
          en.failT = Math.max(0.01, en.failT - dt * 1.8);
          const prog = 1 - en.failT;
          if (en.failReason === 'pit') {
            extraY = -prog * 0.72;
            extraSpin = prog * Math.PI * 2.5;
            failScale = Math.max(0.25, 1 - prog * 0.75);
          } else if (en.failReason === 'water') {
            extraY = -prog * 0.34;
          } else if (en.failReason === 'fire') {
            extraY = Math.sin(prog * Math.PI * 2) * 0.28;
          } else if (en.failReason === 'van') {
            extraY = Math.sin(prog * Math.PI) * 0.22;
            extraSpin = prog * 0.65;
          }
        }
        if (en.winT > 0) {
          en.winT = Math.max(0.01, en.winT - dt * 1.4);
          const prog = 1 - en.winT;
          extraY = Math.sin(prog * Math.PI) * 0.42;
          extraSpin = prog * Math.PI * 2;
        }

        const idleBob =
          active && en.failT === 0 && ent.type !== 'crate'
            ? ent.type === 'van'
              ? Math.sin(this.elapsed * 22 + ent.x) * 0.009
              : Math.sin(this.elapsed * 3.6 + ent.x) * 0.022
            : 0;
        en.group.position.set(en.curPos.x, en.curPos.y + hopLift + idleBob + extraY + metroYOff, en.curPos.z);

        const targetYaw = dirToAngle(ent.dir);
        let diff = targetYaw - en.curYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        en.curYaw += diff * lerpSpeed;
        en.group.rotation.y = en.curYaw + extraSpin;

        // Expressive character motion: commuter step waddle & spinning sweeper brush/beacon!
        if (ent.type === 'commuter') {
          en.bodyGroup.rotation.z = en.hopT > 0 ? Math.sin(en.hopT * Math.PI * 2) * 0.14 : 0;
        }
        if (en.windupKey && active && !this.reducedMotion) {
          en.windupKey.rotation.y += dt * 4.2;
        }
        if (en.brush && active && !this.reducedMotion) {
          en.brush.rotation.z += dt * 8.5;
        }
        // Golden time-stasis halo around tucked entities so freeze-in-time reads visually
        if (en.stasisRing) {
          en.stasisRing.visible = !active;
          if (!active) {
            en.stasisRing.scale.setScalar(1.0 + Math.sin(this.elapsed * 4.2) * 0.08);
          }
        }

        const scX = active ? 1 : Math.max(0.45, this.colScale[ent.x]);
        const scZ = active ? 1 : Math.max(0.45, this.rowScale[ent.y]);
        const sMin = Math.min(scX, scZ) * failScale * metroScale;
        en.bodyGroup.scale.set(
          sMin / bounceSquash,
          (active ? 1 : 0.72) * bounceSquash * failScale * metroScale,
          sMin
        );
      }

      // Position next-step preview rings, dotted curved arcs & danger markers
      for (const item of this.previewItems) {
        const fx = this.colPos[item.fromX];
        const fz = this.rowPos[item.fromY];
        const tx = this.colPos[item.toX];
        const tz = this.rowPos[item.toY];
        const pulse = 0.92 + Math.sin(this.elapsed * 5.2) * 0.11;

        item.ring.position.x = tx;
        item.ring.position.z = tz;
        item.ring.scale.setScalar(pulse);

        if (item.alertMarker) {
          item.alertMarker.position.set(tx, 0.44 + Math.sin(this.elapsed * 8) * 0.07, tz);
        }

        const dVec = DIRS[item.initialDir] || { dx: 0, dy: 0 };
        for (let k = 0; k < item.dots.length; k++) {
          const u = (k + 1) / (item.dots.length + 1);
          if (item.bounced) {
            // Rebound U-turn arc: bulge slightly toward the blocking wall then curve back to destination!
            const wallX = fx + dVec.dx * 0.36;
            const wallZ = fz + dVec.dy * 0.36;
            const bx = (1 - u) * (1 - u) * fx + 2 * (1 - u) * u * wallX + u * u * tx;
            const bz = (1 - u) * (1 - u) * fz + 2 * (1 - u) * u * wallZ + u * u * tz;
            item.dots[k].position.set(bx, 0.14 + Math.sin(u * Math.PI) * 0.18, bz);
          } else {
            item.dots[k].position.set(
              THREE.MathUtils.lerp(fx, tx, u),
              0.13 + Math.sin(u * Math.PI) * 0.14,
              THREE.MathUtils.lerp(fz, tz, u)
            );
          }
        }
      }
    }

    // Update spool-to-seam end-to-end sewing needle & articulated brass shears snip-recoil animations
    const placeSegs = (segs, evalFn, t0, t1) => {
      const span = t1 - t0;
      const n = segs.length;
      if (span <= 0.002) {
        for (let k = 0; k < n; k++) segs[k].visible = false;
        return;
      }
      for (let k = 0; k < n; k++) {
        const s0 = t0 + (span * k) / n;
        const s1 = t0 + (span * (k + 1)) / n;
        evalFn(s0, this._tmpA);
        evalFn(s1, this._tmpB);
        this._tmpDir.subVectors(this._tmpB, this._tmpA);
        const len = this._tmpDir.length();
        const seg = segs[k];
        if (len < 0.002) {
          seg.visible = false;
          continue;
        }
        seg.visible = true;
        seg.position.copy(this._tmpA).add(this._tmpB).multiplyScalar(0.5);
        seg.scale.set(1, len * 1.08, 1);
        this._tmpDir.divideScalar(len);
        seg.quaternion.setFromUnitVectors(this._tmpUp, this._tmpDir);
      }
    };

    for (let i = this.threadAnims.length - 1; i >= 0; i--) {
      const anim = this.threadAnims[i];
      anim.age += dt;
      const u = Math.min(1, anim.age / anim.duration);
      const ridge = anim.mode === 'pull' ? this.pleatRidges.get(anim.pleatId) : null;

      if (u >= 1) {
        if (ridge?.stitchPairs) {
          for (const sp of ridge.stitchPairs) {
            sp.barA.scale.copy(sp.baseScale);
            sp.barB.scale.copy(sp.baseScale);
          }
        }
        this.vfxLayer.remove(anim.group);
        anim.mat.dispose();
        for (const em of anim.extraMats) em.dispose();
        this.threadAnims.splice(i, 1);
        continue;
      }

      if (anim.mode === 'pull') {
        // Phase 1 (0..0.22): Arc from spool -> seamStart; Phase 2 (0.22..0.84): Sew seamStart -> seamEnd; Phase 3 (0.84..1): Finish taut
        const p1 = Math.min(1, u / 0.22);
        const p2 = u <= 0.22 ? 0 : Math.min(1, (u - 0.22) / 0.62);
        const p3 = u <= 0.84 ? 0 : Math.min(1, (u - 0.84) / 0.16);
        const p1Ease = 1 - Math.pow(1 - p1, 3);
        const p2Ease = p2 < 0.5 ? 2 * p2 * p2 : 1 - Math.pow(-2 * p2 + 2, 2) / 2;

        const arcLift = 1.05 * (1 - 0.65 * u);
        const evalFeeder = (s, out) => {
          const inv = 1 - s;
          out.x = inv * inv * anim.pSpool.x + 2 * inv * s * anim.pArcMid.x + s * s * anim.pStart.x;
          out.y = inv * inv * anim.pSpool.y + 2 * inv * s * (anim.pArcMid.y + arcLift) + s * s * anim.pStart.y;
          out.z = inv * inv * anim.pSpool.z + 2 * inv * s * anim.pArcMid.z + s * s * anim.pStart.z;
        };
        const evalSeam = (s, out) => {
          out.x = THREE.MathUtils.lerp(anim.pStart.x, anim.pEnd.x, s);
          out.z = THREE.MathUtils.lerp(anim.pStart.z, anim.pEnd.z, s);
          out.y = anim.pStart.y + Math.abs(Math.sin(s * Math.PI * 6)) * 0.14 * (1 - p3);
        };

        // Feeder strand runs spool -> seamStart, then snaps off into seamStart during Phase 3
        placeSegs(anim.feederSegs, evalFeeder, p3 * p3, p1Ease);
        // Seam strand grows end-to-end behind the moving sewing needle!
        placeSegs(anim.seamSegs, evalSeam, 0, p2Ease);

        // Progressively pop-in the actual cross-stitches right behind the needle!
        if (ridge?.stitchPairs) {
          for (const pair of ridge.stitchPairs) {
            const ord = anim.startAtNeg ? pair.tNorm : 1 - pair.tNorm;
            const local = (p2Ease - ord + 0.08) / 0.14;
            const sc = local <= 0 ? 0.001 : local >= 1 ? 1.0 : Math.sin(local * Math.PI * 0.5) * 1.12;
            pair.barA.scale.copy(pair.baseScale).multiplyScalar(sc);
            pair.barB.scale.copy(pair.baseScale).multiplyScalar(sc);
          }
        }

        if (anim.needle) {
          if (u < 0.22) {
            evalFeeder(p1Ease, anim.needle.position);
            anim.needle.rotation.set(0.35, 0, -0.35);
          } else {
            evalSeam(p2Ease, anim.needle.position);
            const dip = Math.abs(Math.sin(p2Ease * Math.PI * 7));
            anim.needle.position.y += 0.06 + dip * 0.24 + p3 * 0.45;
            const yaw = Math.atan2(anim.pEnd.x - anim.pStart.x, anim.pEnd.z - anim.pStart.z);
            anim.needle.rotation.set(0.45 - dip * 0.22, yaw, 0);
          }
          const nOpacity = 1 - p3;
          for (const em of anim.extraMats) em.opacity = nOpacity;
        }
        anim.mat.opacity = u > 0.84 ? Math.max(0, 1 - p3) * 0.96 : 0.96;
      } else {
        // SNIP & RECOIL: Phase 1 (0..0.34) Shears swoop in open; (0.34..0.44) CHOMP shut + sparks;
        // Phase 2 (0.38..1.00) Thread unzips from seamEnd -> seamStart and whips back into the wooden spool!
        const swoop = Math.min(1, u / 0.32);
        const swoopEase = 1 - Math.pow(1 - swoop, 3);
        const chomp = u <= 0.30 ? 0 : Math.min(1, (u - 0.30) / 0.14);
        const shearsOut = u <= 0.46 ? 0 : Math.min(1, (u - 0.46) / 0.24);
        const unzip = u <= 0.38 ? 0 : Math.min(1, (u - 0.38) / 0.28);
        const whip = u <= 0.54 ? 0 : Math.min(1, (u - 0.54) / 0.46);

        if (u >= 0.38 && !anim.snippedBurst) {
          anim.snippedBurst = true;
          // Crisp golden snip spark burst right where the brass blades meet!
          for (let s = 0; s < 10; s++) {
            const pm = new THREE.Mesh(
              this._sharedGeo.particleOct,
              new THREE.MeshBasicMaterial({ color: '#fff3a8', transparent: true, opacity: 1 })
            );
            pm.position.set(anim.pMidSeam.x, 0.34, anim.pMidSeam.z);
            pm.scale.setScalar(0.8);
            this.vfxLayer.add(pm);
            this.particles.push({
              mesh: pm,
              vx: (Math.random() - 0.5) * 2.4,
              vy: 1.4 + Math.random() * 1.4,
              vz: (Math.random() - 0.5) * 2.4,
              life: 0.36 + Math.random() * 0.18,
              maxLife: 0.54,
            });
          }
        }

        if (anim.shears) {
          const { halfA, halfB } = anim.shears.userData;
          // Wide open -> crisp snap shut!
          const bladeAngle = THREE.MathUtils.lerp(0.48, 0.05, Math.pow(chomp, 1.8));
          halfA.rotation.y = bladeAngle;
          halfB.rotation.y = -bladeAngle;
          anim.shears.position.set(
            anim.pMidSeam.x,
            THREE.MathUtils.lerp(1.15, 0.40, swoopEase) + shearsOut * 0.55,
            anim.pMidSeam.z
          );
          anim.shears.scale.setScalar(1.08 * (1 - shearsOut * 0.25));
          const sOp = Math.min(1, swoop * 2.4) * (1 - shearsOut);
          anim.shears.visible = sOp > 0.02;
          for (const em of anim.extraMats) em.opacity = sOp;
        }

        const evalSeam = (s, out) => {
          out.x = THREE.MathUtils.lerp(anim.pStart.x, anim.pEnd.x, s);
          out.z = THREE.MathUtils.lerp(anim.pStart.z, anim.pEnd.z, s);
          out.y = anim.pStart.y + Math.sin(s * Math.PI) * 0.18 * unzip;
        };
        const recoilLift = 1.15 * Math.sin(Math.min(1, whip * 1.15) * Math.PI * 0.85 + 0.2);
        const evalFeeder = (s, out) => {
          const inv = 1 - s;
          out.x = inv * inv * anim.pSpool.x + 2 * inv * s * anim.pArcMid.x + s * s * anim.pStart.x;
          out.y = inv * inv * anim.pSpool.y + 2 * inv * s * (anim.pArcMid.y + recoilLift) + s * s * anim.pStart.y;
          out.z = inv * inv * anim.pSpool.z + 2 * inv * s * anim.pArcMid.z + s * s * anim.pStart.z;
        };

        // Seam thread stays visible until chomp, then unzips rapidly from seamEnd -> seamStart!
        const seamRemain = 1 - Math.pow(unzip, 1.5);
        placeSegs(anim.seamSegs, evalSeam, 0, seamRemain);
        // As seam unzips, thread lifts in an elastic arc from seamStart back into the wooden spool!
        const feedHead = u < 0.38 ? 0 : Math.min(1, (u - 0.38) / 0.22);
        const feedTail = Math.pow(whip, 1.6);
        placeSegs(anim.feederSegs, evalFeeder, 1 - feedHead, 1 - feedTail);
        anim.mat.opacity = whip > 0.72 ? Math.max(0, (1 - whip) / 0.28) * 0.96 : 0.96;
      }
    }

    // Animate flying Metro warp pulse orbs along the curved cyan transit arc
    for (let i = this.metroOrbs.length - 1; i >= 0; i--) {
      const mo = this.metroOrbs[i];
      mo.age += dt;
      const u = mo.age / mo.duration;
      if (u >= 1) {
        this.vfxLayer.remove(mo.mesh);
        mo.mat.dispose();
        this.metroOrbs.splice(i, 1);
        continue;
      }
      const sx = this.colPos[mo.fromX] ?? 0;
      const sz = this.rowPos[mo.fromY] ?? 0;
      const tx = this.colPos[mo.toX] ?? 0;
      const tz = this.rowPos[mo.toY] ?? 0;
      const span = Math.hypot(tx - sx, tz - sz);
      const peakH = Math.min(1.18, 0.58 + span * 0.10);
      mo.mesh.position.set(
        THREE.MathUtils.lerp(sx, tx, u),
        0.48 + Math.sin(u * Math.PI) * peakH,
        THREE.MathUtils.lerp(sz, tz, u)
      );
      mo.mesh.scale.setScalar(1.3 + Math.sin(u * Math.PI) * 0.9);
      mo.mat.opacity = 1 - u * 0.55;
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.vfxLayer.remove(pt.mesh);
        pt.mesh.material.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy -= 4.2 * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      pt.mesh.rotation.x += dt * 4;
      pt.mesh.rotation.y += dt * 5;
      pt.mesh.material.opacity = Math.max(0, pt.life / pt.maxLife);
    }

    // Animate subtle ambient chapter dust/sparkles
    for (const am of this.ambientMotes) {
      am.mesh.position.x = am.bx + Math.sin(this.elapsed * am.spd + am.phase) * 0.35;
      am.mesh.position.y = am.by + Math.sin(this.elapsed * am.spd * 0.8 + am.phase) * 0.16;
    }

    // Gentle camera parallax + victory slight zoom-in + brief impact camera shake
    const tiltFactor = this.reducedMotion || this.camera.aspect < 0.85 || this.userZoom > 1.02 ? 0 : 1;
    const camLerp = this.pinchState ? Math.min(1, dt * 16) : Math.min(1, dt * 5.5);
    const winScale = this.winZoomT > 0 ? 1.0 - 0.10 * (1 - Math.max(0, this.winZoomT - dt * 1.4)) : 1.0;
    if (this.winZoomT > 0) this.winZoomT = Math.max(0.01, this.winZoomT - dt * 1.3);
    let sx = 0;
    let sz = 0;
    if (this.shakeT > 0) {
      this.shakeT = Math.max(0, this.shakeT - dt * 6.5);
      sx = Math.sin(this.elapsed * 65) * 0.16 * this.shakeT;
      sz = Math.cos(this.elapsed * 58) * 0.12 * this.shakeT;
    }
    const tx = this.desiredCameraPos.x * winScale + this.cameraTilt.x * tiltFactor + sx;
    const ty = this.desiredCameraPos.y * winScale;
    const tz = this.desiredCameraPos.z * winScale + this.cameraTilt.y * tiltFactor + sz;
    this.cameraPos.x = THREE.MathUtils.lerp(this.cameraPos.x, tx, camLerp);
    this.cameraPos.y = THREE.MathUtils.lerp(this.cameraPos.y, ty, camLerp);
    this.cameraPos.z = THREE.MathUtils.lerp(this.cameraPos.z, tz, camLerp);
    this.camera.position.copy(this.cameraPos);
    this.camera.lookAt(this.cameraTarget);

    this.renderer.render(this.scene, this.camera);
  }

  /**
   * Render real 3D miniature thumbnail images for every Studio tool using the
   * exact same Three.js tile/entity builders & district textures as the live board.
   * Uses a single offscreen WebGLRenderTarget on the existing renderer (zero extra contexts).
   */
  renderToolThumbnails(chapterId = this.chapter?.id || 1) {
    if (this._toolThumbCache.has(chapterId)) {
      return this._toolThumbCache.get(chapterId);
    }

    const size = 112;
    const targetChapter = CHAPTERS.find((c) => c.id === chapterId) || CHAPTERS[0];

    const prevChapter = this.chapter;
    const prevTexA = this.fabricTexA;
    const prevTexB = this.fabricTexB;
    const prevBump = this.fabricBump;

    const reuseTextures = Boolean(this.fabricTexA && this.fabricBump && this.chapter?.id === targetChapter.id);
    let tempTexA = null;
    let tempBump = null;
    if (!reuseTextures) {
      const built = createFabricTextures(targetChapter.fabricBase, targetChapter.fabricAlt, targetChapter.id);
      tempTexA = built.map;
      tempBump = built.bumpMap;
      this.fabricTexA = tempTexA;
      this.fabricTexB = tempTexA;
      this.fabricBump = tempBump;
    }
    this.chapter = targetChapter;

    // Precompute ACES-filmic linear -> sRGB LUT matching main canvas tone mapping
    const lut = new Uint8Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i / 255) * 1.18;
      const mapped = Math.min(1, Math.max(0, (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14)));
      const srgb = mapped <= 0.0031308 ? mapped * 12.92 : 1.055 * Math.pow(mapped, 1 / 2.4) - 0.055;
      lut[i] = Math.round(Math.min(1, Math.max(0, srgb)) * 255);
    }

    const rt = new THREE.WebGLRenderTarget(size, size, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });
    const thumbScene = new THREE.Scene();
    thumbScene.background = new THREE.Color('#3b3027');

    const hemi = new THREE.HemisphereLight('#fff6e8', '#4a382c', 1.12);
    const key = new THREE.DirectionalLight('#fff0d8', 1.55);
    key.position.set(2.4, 4.4, 3.0);
    const rim = new THREE.DirectionalLight('#9ad0ff', 0.45);
    rim.position.set(-3.0, 2.5, -2.2);
    thumbScene.add(hemi, key, rim);

    const holder = new THREE.Group();
    thumbScene.add(holder);

    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 20);
    const pixelBuf = new Uint8Array(size * size * 4);
    const outCanvas = document.createElement('canvas');
    outCanvas.width = size;
    outCanvas.height = size;
    const ctx = outCanvas.getContext('2d');
    const imgData = ctx.createImageData(size, size);

    const dummyState = { entities: [], doorsOpen: false, goalLocked: false };
    const wallX = (3 - (targetChapter.id % 3)) % 3;

    const specs = [
      { id: 'tile:.', cell: { type: 'road' }, cam: [1.38, 1.85, 1.72], look: [0, 0.08, 0] },
      { id: 'tile:#', cell: { type: 'wall' }, tx: wallX, cam: [1.55, 1.78, 1.85], look: [0, 0.34, 0] },
      { id: 'tile:O', cell: { type: 'pit' }, cam: [1.35, 1.92, 1.68], look: [0, 0.04, 0] },
      { id: 'tile:~', cell: { type: 'water' }, cam: [1.38, 1.85, 1.72], look: [0, 0.10, 0] },
      { id: 'tile:F', cell: { type: 'fire' }, cam: [1.45, 1.65, 1.80], look: [0, 0.28, 0] },
      { id: 'tile:B', cell: { type: 'timber' }, cam: [1.42, 1.62, 1.78], look: [0, 0.22, 0] },
      { id: 'tile:=', cell: { type: 'glide' }, cam: [1.38, 1.85, 1.72], look: [0, 0.10, 0] },
      { id: 'tile:signal', cell: { type: 'signal_green' }, cam: [1.42, 1.62, 1.85], look: [-0.08, 0.30, -0.05] },
      { id: 'tile:M', cell: { type: 'metro' }, cam: [1.45, 1.68, 1.85], look: [0, 0.28, 0] },
      { id: 'tile:S', cell: { type: 'switch' }, cam: [1.38, 1.85, 1.72], look: [0, 0.12, 0] },
      { id: 'tile:G', cell: { type: 'gate' }, cam: [1.22, 1.60, 1.92], look: [0, 0.30, 0] },
      { id: 'tile:X', cell: { type: 'goal' }, cam: [1.45, 1.68, 1.86], look: [0, 0.28, 0] },
      { id: 'tile:X_locked', cell: { type: 'goal' }, goalLocked: true, cam: [1.45, 1.68, 1.86], look: [0, 0.28, 0] },
      { id: 'tile:arrow', cell: { type: 'arrow_E' }, cam: [1.20, 2.05, 1.50], look: [0, 0.08, 0] },
      { id: 'pile', cell: { type: 'road', pile: true }, cam: [1.38, 1.88, 1.72], look: [0, 0.10, 0] },
      { id: 'girder', cell: { type: 'road', girder: 'x' }, cam: [1.38, 1.88, 1.72], look: [0, 0.10, 0] },
      { id: 'ent:commuter', cell: { type: 'road' }, ent: 'commuter', yaw: -0.48, cam: [1.32, 1.50, 1.82], look: [0, 0.36, 0] },
      { id: 'ent:crate', cell: { type: 'road' }, ent: 'crate', yaw: 0.22, cam: [1.38, 1.56, 1.76], look: [0, 0.28, 0] },
      { id: 'ent:sweeper', cell: { type: 'road' }, ent: 'sweeper', yaw: -0.45, cam: [1.36, 1.54, 1.78], look: [0, 0.28, 0] },
      { id: 'ent:van', cell: { type: 'road' }, ent: 'van', yaw: -0.45, cam: [1.42, 1.56, 1.86], look: [0, 0.28, 0] },
      { id: 'ent:clear', cell: { type: 'road' }, clearOverlay: true, cam: [1.38, 1.85, 1.72], look: [0, 0.08, 0] },
    ];

    const prevRT = this.renderer.getRenderTarget();
    const prevShadows = this.renderer.shadowMap.enabled;
    this.renderer.shadowMap.enabled = false;

    const result = {};
    for (const sp of specs) {
      this._clearGroup(holder);
      const tileState = sp.goalLocked ? { ...dummyState, goalLocked: true } : dummyState;
      const tNode = this._createTileNode(sp.tx || 0, 0, sp.cell, tileState);
      holder.add(tNode.group);

      if (sp.ent) {
        const eNode = this._createEntityNode({ type: sp.ent, x: 0, y: 0, dir: 'E' }, 0);
        eNode.group.position.set(0, 0.10, 0);
        eNode.group.rotation.y = sp.yaw ?? -0.45;
        holder.add(eNode.group);
      }

      cam.position.set(sp.cam[0], sp.cam[1], sp.cam[2]);
      cam.lookAt(sp.look[0], sp.look[1], sp.look[2]);
      cam.updateProjectionMatrix();

      this.renderer.setRenderTarget(rt);
      this.renderer.clear();
      this.renderer.render(thumbScene, cam);
      this.renderer.readRenderTargetPixels(rt, 0, 0, size, size, pixelBuf);

      // Flip Y and apply ACES-filmic sRGB LUT
      const dst = imgData.data;
      for (let y = 0; y < size; y++) {
        const srcRow = (size - 1 - y) * size * 4;
        const dstRow = y * size * 4;
        for (let x = 0; x < size * 4; x += 4) {
          dst[dstRow + x] = lut[pixelBuf[srcRow + x]];
          dst[dstRow + x + 1] = lut[pixelBuf[srcRow + x + 1]];
          dst[dstRow + x + 2] = lut[pixelBuf[srcRow + x + 2]];
          dst[dstRow + x + 3] = 255;
        }
      }
      ctx.putImageData(imgData, 0, 0);

      if (sp.clearOverlay) {
        // Bold coral-red cross badge over empty street tile to signify "remove object"
        ctx.save();
        ctx.fillStyle = 'rgba(28, 20, 15, 0.42)';
        ctx.beginPath();
        ctx.arc(size / 2, size / 2, 28, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ff6b63';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(size / 2 - 14, size / 2 - 14);
        ctx.lineTo(size / 2 + 14, size / 2 + 14);
        ctx.moveTo(size / 2 + 14, size / 2 - 14);
        ctx.lineTo(size / 2 - 14, size / 2 + 14);
        ctx.stroke();
        ctx.restore();
      }

      result[sp.id] = outCanvas.toDataURL('image/png');
    }

    this._clearGroup(holder);
    rt.dispose();
    this.renderer.setRenderTarget(prevRT);
    this.renderer.shadowMap.enabled = prevShadows;

    this.chapter = prevChapter;
    this.fabricTexA = prevTexA;
    this.fabricTexB = prevTexB;
    this.fabricBump = prevBump;
    if (tempTexA) tempTexA.dispose();
    if (tempBump) tempBump.dispose();

    this._toolThumbCache.set(chapterId, result);
    return result;
  }

  captureSnapshot(targetW = 872, targetH = 368) {
    const snap = document.createElement('canvas');
    snap.width = Math.max(1, targetW);
    snap.height = Math.max(1, targetH);
    const ctx = snap.getContext('2d');
    if (!ctx) return snap;

    const aspect = snap.width / snap.height;
    const prevDpr = this.renderer.getPixelRatio();
    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);

    // Save transient interactive cursor / hover / selection / hint visuals so the postcard
    // always captures a spotless 3D miniature diorama regardless of keyboard/gamepad focus.
    const prevHoverGuideVis = this.hoverGuideMesh ? this.hoverGuideMesh.visible : false;
    const prevSelectGuideVis = this.selectGuideMesh ? this.selectGuideMesh.visible : false;
    const prevNeedleVis = this.needleMesh ? this.needleMesh.visible : false;
    const prevEditCursorVis = this.editCursorMesh ? this.editCursorMesh.visible : false;
    const prevPinStates = this.seamPins.map((sp) => ({
      scale: sp.group.scale.x,
      color: sp.mat.color.getHex(),
      emissive: sp.mat.emissive.getHex(),
      emissiveIntensity: sp.mat.emissiveIntensity,
    }));
    const prevRidgeStates = Array.from(this.pleatRidges.values()).map((r) => ({
      ridge: r,
      y: r.group.position.y,
      color: r.barMat.color.getHex(),
      emissive: r.barMat.emissive.getHex(),
    }));

    try {
      if (this.hoverGuideMesh) this.hoverGuideMesh.visible = false;
      if (this.selectGuideMesh) this.selectGuideMesh.visible = false;
      if (this.needleMesh) this.needleMesh.visible = false;
      if (this.editCursorMesh) this.editCursorMesh.visible = false;
      for (const sp of this.seamPins) {
        sp.group.scale.setScalar(0.92);
        sp.mat.color.set(this.chapter.threadColor);
        sp.mat.emissive.set('#3d2800');
        sp.mat.emissiveIntensity = 0.18;
      }
      for (const { ridge } of prevRidgeStates) {
        ridge.group.position.y = 0;
        ridge.barMat.color.set(ridge.palette.color);
        ridge.barMat.emissive.set(ridge.palette.emissive);
      }

      // Temporarily arrange desk props for the landscape postcard aspect so portrait phones
      // don't leave spools / miniature house tops poking into the bottom edge of the frame.
      this._layoutWorkshopProps(aspect);

      // Build a dedicated aspect-matched framing camera so portrait phones, tablets, and desktops
      // all produce the exact same uncropped, centered 3D diorama postcard!
      const snapCam = this.camera.clone();
      snapCam.aspect = aspect;
      snapCam.fov = 38;
      snapCam.updateProjectionMatrix();

      if (this.state) {
        const fovRad = THREE.MathUtils.degToRad(snapCam.fov);
        const tanHalfV = Math.tan(fovRad / 2);
        const tanHalfH = tanHalfV * aspect;
        const halfX = this.state.width * 0.5 + 0.78;
        const halfZ = this.state.height * 0.5 + 0.62;
        const dirY = 0.88;
        const dirZ = 0.54;
        const dirLen = Math.hypot(dirY, dirZ);
        const cosTilt = dirY / dirLen;
        const sinTilt = dirZ / dirLen;
        const distH = halfX / (0.86 * tanHalfH) + halfZ * sinTilt;
        const distV = (halfZ * cosTilt) / (0.86 * tanHalfV) + halfZ * sinTilt;
        const dist = Math.max(distH, distV, 6.2);
        snapCam.position.set(0, (dirY / dirLen) * dist, (dirZ / dirLen) * dist);
        snapCam.lookAt(0, 0.08, 0);
      }

      this.renderer.setPixelRatio(1);
      this.renderer.setSize(snap.width, snap.height, false);
      this.renderer.render(this.scene, snapCam);
      ctx.drawImage(this.canvas, 0, 0, snap.width, snap.height);
    } finally {
      // Restore live props layout, interactive highlights, viewport size & render immediately
      // (same synchronous tick -> zero flicker even on error).
      if (this.hoverGuideMesh) this.hoverGuideMesh.visible = prevHoverGuideVis;
      if (this.selectGuideMesh) this.selectGuideMesh.visible = prevSelectGuideVis;
      if (this.needleMesh) this.needleMesh.visible = prevNeedleVis;
      if (this.editCursorMesh) this.editCursorMesh.visible = prevEditCursorVis;
      for (let i = 0; i < this.seamPins.length; i++) {
        const sp = this.seamPins[i];
        const prev = prevPinStates[i];
        if (!prev) continue;
        sp.group.scale.setScalar(prev.scale);
        sp.mat.color.setHex(prev.color);
        sp.mat.emissive.setHex(prev.emissive);
        sp.mat.emissiveIntensity = prev.emissiveIntensity;
      }
      for (const { ridge, y, color, emissive } of prevRidgeStates) {
        ridge.group.position.y = y;
        ridge.barMat.color.setHex(color);
        ridge.barMat.emissive.setHex(emissive);
      }
      this._layoutWorkshopProps();
      this.renderer.setPixelRatio(prevDpr);
      this.renderer.setSize(prevSize.x, prevSize.y, false);
      this.renderer.render(this.scene, this.camera);
    }
    return snap;
  }
}
