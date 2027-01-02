/**
 * Railburst (無盡破關列車) — Ornate Three.js 3D Railway Stage & Portrait Studio
 * - 3 Detailed Brass-and-Enamel Locomotives with animated spoked wheels & drive rods
 * - 12 Handcrafted Train Cars with animated mechanisms & Lv.1/Lv.2 Silver/Lv.3 Golden Ace upgrades
 * - 6 Scenic Biomes with ballast roadbed, multi-part props, ornate fortress/boss gates & pickups
 * - Exact Full-Train Projective Camera Framing (zero clipping from 0 up to 24 coupled cars!)
 * - Zero-Extra-Context 3D Studio Thumbnail Generator for Codex, Draft Cards, Depot & Dispatch Yard
 */

import * as THREE from 'three';
import { getBiomeForStation } from './data.js';
import {
  createRichTerrainTexture,
  createTerrainFeature,
  createTrackArch,
  createTrackPassage,
  createArtisanProp,
  createPanoramaRing,
  evalPassageElevation,
  sceneryHash,
} from './scenery3d.js';
import {
  createLocomotiveMesh,
  createTrainCarMesh,
  createEnemyMesh,
} from './models3d.js';

export { createLocomotiveMesh, createTrainCarMesh };

/** Safely disposes owned geometries, materials & textures in a removed Three.js hierarchy */
function disposeObject(root, skipGeos = null, skipMats = null) {
  if (!root) return;
  const seenG = new Set();
  const seenM = new Set();
  const seenT = new Set();
  root.traverse((obj) => {
    if (obj.geometry && !seenG.has(obj.geometry) && (!skipGeos || !skipGeos.has(obj.geometry))) {
      seenG.add(obj.geometry);
      obj.geometry.dispose();
    }
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of mats) {
      if (m && !seenM.has(m) && (!skipMats || !skipMats.has(m))) {
        seenM.add(m);
        if (m.map && !seenT.has(m.map)) {
          seenT.add(m.map);
          m.map.dispose();
        }
        m.dispose();
      }
    }
  });
}

/** Procedural 512x256 5-stop painterly Sky Dome CanvasTexture with stars, cloud bands & nebula glow */
function createSkyTexture(biome) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, biome.skyTop);
  grad.addColorStop(0.28, biome.skyMid || biome.skyTop);
  grad.addColorStop(0.47, biome.skyHorizon || biome.accent);
  grad.addColorStop(0.55, biome.skyHorizon || biome.skyMid);
  grad.addColorStop(1.0, biome.skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Seamless 360°-periodic horizon glow & cloud bands so rotating skyDome through any heading has ZERO UV seam!
  for (const ox of [-512, 0, 512]) {
    const hGlow = ctx.createRadialGradient(210 + ox, 118, 10, 210 + ox, 118, 185);
    hGlow.addColorStop(0, biome.skyHorizon || biome.accent);
    hGlow.addColorStop(0.42, biome.accent);
    hGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, 0, 512, 256);
  }

  for (let i = 0; i < 18; i++) {
    const y = 26 + i * 5.2;
    const rx = (i * 89 + 40) % 512;
    const rad = 78 + (i % 4) * 28;
    for (const ox of [-512, 0, 512]) {
      const gx = rx + ox;
      if (gx + rad < 0 || gx - rad > 512) continue;
      const g = ctx.createRadialGradient(gx, y, 4, gx, y, rad);
      g.addColorStop(0, i % 2 === 0 ? biome.skyHorizon || '#ffffff' : biome.accent);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = g;
      ctx.fillRect(0, y - 22, 512, 44);
    }
  }

  const starCount = biome.id === 'cloud' ? 40 : biome.id === 'astral' ? 280 : 150;
  for (let i = 0; i < starCount; i++) {
    const sx = (i * 173 + 31) % 512;
    const sy = 8 + ((i * 67 + 13) % 102);
    const sr = i % 11 === 0 ? 2.0 : i % 3 === 0 ? 1.3 : 0.85;
    ctx.globalAlpha = 0.38 + (i % 5) * 0.14;
    ctx.fillStyle = i % 7 === 0 ? biome.accent : '#fffaf0';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft-faded volumetric light-beam texture (zero harsh rectangle edges!) */
function createSoftBeamTexture(colHex) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 128;
  const ctx = c.getContext('2d');
  const gx = ctx.createLinearGradient(0, 0, 64, 0);
  gx.addColorStop(0, 'rgba(0,0,0,0)');
  gx.addColorStop(0.5, colHex);
  gx.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gx;
  ctx.fillRect(0, 0, 64, 128);
  ctx.globalCompositeOperation = 'destination-in';
  const gy = ctx.createLinearGradient(0, 0, 0, 128);
  gy.addColorStop(0, 'rgba(0,0,0,0)');
  gy.addColorStop(0.28, 'rgba(255,255,255,1)');
  gy.addColorStop(0.72, 'rgba(255,255,255,0.85)');
  gy.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = gy;
  ctx.fillRect(0, 0, 64, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural soft radial glowing orb texture for weather particles (zero blocky squares!) */
function createSoftParticleTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255,255,255,1)');
  g.addColorStop(0.42, 'rgba(255,255,255,0.78)');
  g.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural 4-point radiant star-flare + soft halo texture for crisp weapon muzzle flashes, trails & impact bursts */
function createStarFlareTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const cx = 64;
  const cy = 64;
  const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 58);
  halo.addColorStop(0.0, 'rgba(255,255,255,1)');
  halo.addColorStop(0.22, 'rgba(255,255,255,0.82)');
  halo.addColorStop(0.55, 'rgba(255,255,255,0.22)');
  halo.addColorStop(1.0, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 128, 128);

  const drawRay = (rx, ry, alpha) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx / 60, ry / 60);
    const rg = ctx.createRadialGradient(0, 0, 1, 0, 0, 60);
    rg.addColorStop(0.0, `rgba(255,255,255,${alpha})`);
    rg.addColorStop(0.45, `rgba(255,255,255,${alpha * 0.45})`);
    rg.addColorStop(1.0, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(0, 0, 60, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };
  drawRay(62, 6, 0.96);
  drawRay(6, 62, 0.96);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.translate(-cx, -cy);
  drawRay(38, 4.5, 0.6);
  drawRay(4.5, 38, 0.6);
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural vertical glowing aurora curtain texture with smooth feathered horizontal edges */
function createAuroraTexture(colA, colB) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  for (let x = 0; x < 256; x += 3) {
    const edgeTaper = Math.pow(Math.max(0, Math.sin((x / 256) * Math.PI)), 0.75);
    const wave = 0.5 + 0.5 * Math.sin(x * 0.075) * Math.cos(x * 0.031);
    const g = ctx.createLinearGradient(0, 128, 0, 0);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.25, colA);
    g.addColorStop(0.65, colB);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = (0.28 + wave * 0.52) * edgeTaper;
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 4, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * True Diverging Y-Junction Railway Turnout Math:
 * Each branch curves smoothly from 0° (-Z) over 22 units to a TRUE diverging angle of ±25° (50° Y-split!)
 * and continues straight along that diverging heading into the horizon fog — NEVER bending back parallel!
 * Exact arc-length parameterization guarantees car coupling distance (1.64) stays 100% invariant!
 */
const FORK_CURVE_LEN = 22.0;
const FORK_MAX_S = 280.0;
const FORK_STEP_S = 0.25;
const FORK_YAW_RAD = (25 * Math.PI) / 180; // ±25° -> 50° grand Y-divergence!

// Unified High-Density World Scenery Pool SSOT (2x+ lush object density across every biome!)
const PROP_COUNT = 220;
const PROP_STEP = 0.96;
const PROP_SPAN = PROP_COUNT * PROP_STEP;

const TERRAIN_COUNT = 44;
const TERRAIN_STEP = 4.8;
const TERRAIN_SPAN = TERRAIN_COUNT * TERRAIN_STEP;

const HORIZON_COUNT = 18;
const HORIZON_STEP = 18.0;
const HORIZON_SPAN = HORIZON_COUNT * HORIZON_STEP;

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const _FORK_TABLE = (() => {
  const n = Math.ceil(FORK_MAX_S / FORK_STEP_S) + 1;
  const xs = new Float32Array(n);
  const zs = new Float32Array(n);
  const yaws = new Float32Array(n);
  const yawAt = (s) => {
    const t = Math.min(1, Math.max(0, s / FORK_CURVE_LEN));
    return FORK_YAW_RAD * (t * t * (3 - 2 * t));
  };
  let x = 0;
  let z = 0;
  for (let i = 0; i < n; i++) {
    const s = i * FORK_STEP_S;
    xs[i] = x;
    zs[i] = z;
    yaws[i] = yawAt(s);
    if (i < n - 1) {
      const ym = yawAt(s + FORK_STEP_S * 0.5);
      x += Math.sin(ym) * FORK_STEP_S;
      z -= Math.cos(ym) * FORK_STEP_S;
    }
  }
  return { xs, zs, yaws, n };
})();

function sampleForkBranch(s, side) {
  if (s <= 0 || !side) return { x: 0, z: -s, yaw: 0 };
  if (s >= FORK_MAX_S) {
    const last = _FORK_TABLE.n - 1;
    const extra = s - FORK_MAX_S;
    const y = side * FORK_YAW_RAD;
    return {
      x: side * _FORK_TABLE.xs[last] + Math.sin(y) * extra,
      z: _FORK_TABLE.zs[last] - Math.cos(y) * extra,
      yaw: y,
    };
  }
  const f = s / FORK_STEP_S;
  const i0 = Math.floor(f);
  const frac = f - i0;
  const i1 = Math.min(_FORK_TABLE.n - 1, i0 + 1);
  return {
    x: side * (_FORK_TABLE.xs[i0] + (_FORK_TABLE.xs[i1] - _FORK_TABLE.xs[i0]) * frac),
    z: _FORK_TABLE.zs[i0] + (_FORK_TABLE.zs[i1] - _FORK_TABLE.zs[i0]) * frac,
    yaw: side * (_FORK_TABLE.yaws[i0] + (_FORK_TABLE.yaws[i1] - _FORK_TABLE.yaws[i0]) * frac),
  };
}

/** Exact signed perpendicular clearance from a diverging Y-branch centerline in fork-local space */
function isPointClearOfForkBranch(px, pz, side, marginNeg, marginPos) {
  if (pz > 4.5) return true;
  // Project (px, pz) approximately onto branch arc-length s
  const sinY = Math.sin(side * FORK_YAW_RAD);
  const cosY = Math.cos(FORK_YAW_RAD);
  const approxS = Math.max(0, Math.min(FORK_MAX_S, -pz * cosY + px * sinY));
  // Refine with dense local samples around approxS (wider window catches curve transition near throat!)
  let bestD2 = Infinity;
  let bestSign = 1;
  for (let ds = -9; ds <= 9; ds += 1.5) {
    const ss = Math.max(0, approxS + ds);
    const pt = sampleForkBranch(ss, side);
    const dx = px - pt.x;
    const dz = pz - pt.z;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestD2) {
      bestD2 = d2;
      // Right-hand normal of tangent (sin yaw, -cos yaw) is (cos yaw, sin yaw)
      bestSign = dx * Math.cos(pt.yaw) + dz * Math.sin(pt.yaw) >= 0 ? 1 : -1;
    }
  }
  const dist = Math.sqrt(bestD2);
  return bestSign >= 0 ? dist >= marginPos : dist >= marginNeg;
}

function isPointRightOfLeftForkBranch(px, pzRel, pad) {
  if (pzRel > 4.5) return false;
  const approxS = Math.max(0, Math.min(FORK_MAX_S, -pzRel * Math.cos(FORK_YAW_RAD) - px * Math.sin(FORK_YAW_RAD)));
  const pt = sampleForkBranch(approxS, -1);
  return (px - pt.x) * Math.cos(pt.yaw) + (pzRel - pt.z) * Math.sin(pt.yaw) > -pad;
}

function createTrackForkGroup(leftAccent = '#ffe066', rightAccent = '#c490ff') {
  const g = new THREE.Group();
  const makeBranchMats = (accent) => ({
    ballastMat: new THREE.MeshStandardMaterial({ color: '#3b3330', roughness: 0.92 }),
    tieMat: new THREE.MeshStandardMaterial({ color: '#593b25', roughness: 0.92 }),
    railMat: new THREE.MeshStandardMaterial({ color: '#e6effa', metalness: 0.92, roughness: 0.2 }),
    brassMat: new THREE.MeshStandardMaterial({ color: '#e6be5c', metalness: 0.88, roughness: 0.22 }),
    glowMat: new THREE.MeshBasicMaterial({ color: accent, transparent: true, opacity: 0.65 }),
  });
  const leftMats = makeBranchMats(leftAccent);
  const rightMats = makeBranchMats(rightAccent);
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e6be5c', metalness: 0.88, roughness: 0.22 });

  const buildBranch = (side, bm) => {
    const { ballastMat, tieMat, railMat, brassMat: bBrass, glowMat } = bm;
    // 1. Smooth 22-unit diverging curve from 0° to ±25°
    const segs = 18;
    const step = FORK_CURVE_LEN / segs;
    for (let i = 0; i < segs; i++) {
      const s0 = i * step;
      const s1 = (i + 1) * step;
      const sm = (s0 + s1) * 0.5;
      const pm = sampleForkBranch(sm, side);
      const len = step + 0.14;
      const rotY = -pm.yaw;
      const nx = Math.cos(pm.yaw);
      const nz = Math.sin(pm.yaw);

      const bed = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.05, len), ballastMat);
      bed.position.set(pm.x, 0.025, pm.z);
      bed.rotation.y = rotY;
      g.add(bed);

      const tie = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.06, 0.24), tieMat);
      tie.position.set(pm.x, 0.048, pm.z);
      tie.rotation.y = rotY;
      g.add(tie);

      for (const ro of [-0.52, 0.52]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.1, len), railMat);
        rail.position.set(pm.x + nx * ro, 0.075, pm.z + nz * ro);
        rail.rotation.y = rotY;
        g.add(rail);
      }

      const guide = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, len * 0.78), glowMat);
      guide.position.set(pm.x, 0.076, pm.z);
      guide.rotation.y = rotY;
      g.add(guide);
    }

    // 2. Straight diverging Y-leg continuing out at TRUE ±25° for 250 units into the fog!
    const pEnd = sampleForkBranch(FORK_CURVE_LEN, side);
    const extLen = 250;
    const extYaw = pEnd.yaw;
    const tx = Math.sin(extYaw);
    const tz = -Math.cos(extYaw);
    const nx = Math.cos(extYaw);
    const nz = Math.sin(extYaw);
    const midX = pEnd.x + tx * (extLen * 0.5);
    const midZ = pEnd.z + tz * (extLen * 0.5);

    const extBed = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.05, extLen), ballastMat);
    extBed.position.set(midX, 0.025, midZ);
    extBed.rotation.y = -extYaw;
    g.add(extBed);
    for (const ro of [-0.52, 0.52]) {
      const extRail = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.1, extLen), railMat);
      extRail.position.set(midX + nx * ro, 0.075, midZ + nz * ro);
      extRail.rotation.y = -extYaw;
      g.add(extRail);
    }
    const extGuide = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, extLen), glowMat);
    extGuide.position.set(midX, 0.076, midZ);
    extGuide.rotation.y = -extYaw;
    g.add(extGuide);
    for (let d = 1.4; d <= extLen - 1.0; d += 1.4) {
      const extTie = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.06, 0.24), tieMat);
      extTie.position.set(pEnd.x + tx * d, 0.048, pEnd.z + tz * d);
      extTie.rotation.y = -extYaw;
      g.add(extTie);
    }

    // Glowing Branch Signal Lantern beside the diverging mouth
    const lp = sampleForkBranch(7.5, side);
    const lx = lp.x + side * 1.65 * Math.cos(lp.yaw);
    const lz = lp.z + side * 1.65 * Math.sin(lp.yaw);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.5, 8), bBrass);
    post.position.set(lx, 1.25, lz);
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), glowMat);
    orb.position.set(lx, 2.75, lz);
    g.add(post, orb);
  };

  buildBranch(-1, leftMats);
  buildBranch(1, rightMats);

  // Brass Switch Stand at junction throat
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.38, 8), brassMat);
  stand.position.set(1.62, 0.69, -0.75);
  const arrow = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.17, 0.15), brassMat);
  arrow.position.set(1.62, 1.46, -0.75);
  g.add(stand, arrow);

  g.userData.leftMats = leftMats;
  g.userData.rightMats = rightMats;
  g.userData.leftGlowMat = leftMats.glowMat;
  g.userData.rightGlowMat = rightMats.glowMat;
  g.userData.switchArrow = arrow;
  return g;
}

function createSignalPole() {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#332924', metalness: 0.65, roughness: 0.4 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#dfb154', metalness: 0.85, roughness: 0.22 });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffe28a' });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.5, 8), postMat);
  post.position.y = 1.25;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.06), brassMat);
  arm.position.set(-0.22, 2.38, 0);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat);
  lamp.position.set(-0.46, 2.26, 0);
  g.add(post, arm, lamp);
  return g;
}

/**
 * Builds the iconic far-sky Celestial Wonder per biome (aurora curtains, radiant setting sun,
 * colossal harvest moon, Saturn-like ringed planet, solar eclipse, sunlit abyss rays, celestial orrery!)
 */
function createCelestialBackdrop(biome) {
  const g = new THREE.Group();
  const spinners = [];
  const bobbers = [];
  const mode = biome.celestial || 'aurora';

  if (mode === 'aurora') {
    // Sweeping dual undulating 3D Northern Lights curtains encircling the far sky strictly BEHIND the R = 168 panorama ring!
    const texA = createAuroraTexture(biome.accent || '#2effc8', '#8a54ff');
    const texB = createAuroraTexture('#42dcff', '#e066ff');
    for (let k = 0; k < 2; k++) {
      const geo = new THREE.CylinderGeometry(205 + k * 14, 205 + k * 14, 42 + k * 10, 48, 1, true, Math.PI * 0.55, Math.PI * 1.45);
      const mat = new THREE.MeshBasicMaterial({
        map: k === 0 ? texA : texB,
        transparent: true,
        opacity: k === 0 ? 0.72 : 0.48,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      const curtain = new THREE.Mesh(geo, mat);
      curtain.position.set(0, 38 + k * 10, 0);
      curtain.rotation.z = k === 0 ? 0.05 : -0.04;
      g.add(curtain);
      bobbers.push({ mesh: curtain, baseY: 38 + k * 10, amp: 2.2, speed: 0.65 + k * 0.2 });
      spinners.push({ mesh: curtain, axis: 'y', speed: k === 0 ? 0.032 : -0.024 });
    }
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(10.5, 22, 16),
      new THREE.MeshBasicMaterial({ color: '#fff8dc', fog: false })
    );
    moon.position.set(-178, 42, -138);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(11.5, 20.0, 32),
      new THREE.MeshBasicMaterial({ color: biome.accent, transparent: true, opacity: 0.24, side: THREE.DoubleSide, fog: false, depthWrite: false })
    );
    halo.position.copy(moon.position);
    halo.lookAt(0, 14, 0);
    g.add(moon, halo);
  } else if (mode === 'sun' || mode === 'mirror_sunset' || mode === 'sunbeams') {
    const sunCol = mode === 'mirror_sunset' ? '#ffd6e2' : mode === 'sunbeams' ? '#fff7d4' : '#ffcf6e';
    const haloCol = mode === 'mirror_sunset' ? '#ff94bd' : biome.skyHorizon || '#ff9848';
    const sun = new THREE.Mesh(
      new THREE.SphereGeometry(mode === 'sun' ? 20.5 : 18.0, 26, 20),
      new THREE.MeshBasicMaterial({ color: sunCol, fog: false })
    );
    // Center at R ≈ 224 so even the outermost soft glow stays at R >= 180 (strictly BEHIND R = 168 mountains!)
    sun.position.set(-185, mode === 'sunbeams' ? 42 : 30, -126);
    g.add(sun);
    // Painterly feathered radial halo (zero harsh additive white bullseye stripes on bright pastel skies!)
    const glowTex = createSoftParticleTexture();
    const useNormalBlend = mode === 'mirror_sunset' || mode === 'sunbeams';
    for (let r = 0; r < 2; r++) {
      const sz = r === 0 ? 74 : 112;
      const halo = new THREE.Mesh(
        new THREE.PlaneGeometry(sz, sz),
        new THREE.MeshBasicMaterial({
          map: glowTex,
          color: r === 0 ? sunCol : haloCol,
          transparent: true,
          opacity: useNormalBlend ? (r === 0 ? 0.36 : 0.2) : (r === 0 ? 0.34 : 0.18),
          side: THREE.DoubleSide,
          blending: useNormalBlend ? THREE.NormalBlending : THREE.AdditiveBlending,
          fog: false,
          depthWrite: false,
        })
      );
      halo.position.copy(sun.position);
      halo.lookAt(0, 14, 0);
      g.add(halo);
    }
    // Soft-faded volumetric diagonal sunbeam shafts along R = 216 strictly BEHIND R = 168 outer panorama!
    const beamTex = createSoftBeamTexture(sunCol);
    const sunAz = Math.atan2(-126, -185);
    for (let b = 0; b < 4; b++) {
      const th = sunAz + (b - 1.5) * 0.13;
      const beam = new THREE.Mesh(
        new THREE.PlaneGeometry(20 + b * 3.0, 92),
        new THREE.MeshBasicMaterial({
          map: beamTex,
          transparent: true,
          opacity: useNormalBlend ? 0.16 : 0.19,
          side: THREE.DoubleSide,
          blending: useNormalBlend ? THREE.NormalBlending : THREE.AdditiveBlending,
          fog: false,
          depthWrite: false,
        })
      );
      beam.position.set(Math.cos(th) * 216, 54, Math.sin(th) * 216);
      beam.lookAt(0, 38, 0);
      beam.rotation.z = -0.28 - b * 0.04;
      g.add(beam);
    }
  } else if (mode === 'eclipse') {
    // Blazing volcanic Solar Eclipse towering strictly behind the R = 168 caldera ring (inner edge >= 180)
    const core = new THREE.Mesh(
      new THREE.SphereGeometry(19.5, 26, 20),
      new THREE.MeshBasicMaterial({ color: '#140608', fog: false })
    );
    core.position.set(-185, 36, -126);
    const corona = new THREE.Mesh(
      new THREE.RingGeometry(19.2, 31.0, 40),
      new THREE.MeshBasicMaterial({
        color: '#ff6624',
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        depthWrite: false,
      })
    );
    corona.position.copy(core.position);
    corona.lookAt(0, 14, 0);
    const outer = new THREE.Mesh(
      new THREE.RingGeometry(30.0, 44.0, 40),
      new THREE.MeshBasicMaterial({
        color: '#ffaa38',
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        depthWrite: false,
      })
    );
    outer.position.copy(core.position);
    outer.lookAt(0, 14, 0);
    g.add(core, corona, outer);
  } else if (mode === 'moon' || mode === 'mist_moon') {
    // Colossal glowing harvest / jade moon rising strictly behind the R = 168 mountain silhouette
    const col = mode === 'mist_moon' ? '#c4ffe8' : '#fff2d2';
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(24.5, 28, 22),
      new THREE.MeshBasicMaterial({ color: col, fog: false })
    );
    moon.position.set(-185, 36, -126);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(24.8, 42.0, 40),
      new THREE.MeshBasicMaterial({
        color: biome.accent,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fog: false,
        depthWrite: false,
      })
    );
    halo.position.copy(moon.position);
    halo.lookAt(0, 14, 0);
    g.add(moon, halo);
  } else if (mode === 'planet') {
    // Giant ringed Saturn-like astral gas planet strictly behind the R = 168 horizon ring (inner edge >= 179)
    const planetGroup = new THREE.Group();
    planetGroup.position.set(-185, 38, -124);
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(21.5, 28, 22),
      new THREE.MeshStandardMaterial({ color: '#7854d6', emissive: '#3e208c', emissiveIntensity: 0.72, roughness: 0.4, fog: false })
    );
    const ring1 = new THREE.Mesh(
      new THREE.RingGeometry(26.5, 37.5, 44),
      new THREE.MeshBasicMaterial({ color: '#e6c2ff', transparent: true, opacity: 0.56, side: THREE.DoubleSide, fog: false })
    );
    ring1.rotation.set(1.22, 0.28, 0.35);
    const ring2 = new THREE.Mesh(
      new THREE.RingGeometry(39.0, 43.5, 44),
      new THREE.MeshBasicMaterial({ color: '#78e8ff', transparent: true, opacity: 0.34, side: THREE.DoubleSide, fog: false })
    );
    ring2.rotation.set(1.22, 0.28, 0.35);
    const sat = new THREE.Mesh(
      new THREE.SphereGeometry(4.8, 14, 12),
      new THREE.MeshBasicMaterial({ color: '#ffe89c', fog: false })
    );
    sat.position.set(36, 11, 6);
    planetGroup.add(body, ring1, ring2, sat);
    spinners.push({ mesh: planetGroup, axis: 'y', speed: 0.08 });
    g.add(planetGroup);
  } else if (mode === 'abyss_rays') {
    // Soft-faded turquoise underwater god-rays encircling the abyssal horizon behind R = 168 + gliding manta
    const rayTex = createSoftBeamTexture('#72ffff');
    for (let b = 0; b < 8; b++) {
      const th = (b / 8) * Math.PI * 2;
      const ray = new THREE.Mesh(
        new THREE.PlaneGeometry(20, 102),
        new THREE.MeshBasicMaterial({
          map: rayTex,
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          fog: false,
          depthWrite: false,
        })
      );
      ray.position.set(Math.cos(th) * 214, 40, Math.sin(th) * 214);
      ray.lookAt(0, 34, 0);
      ray.rotation.z = -0.2;
      g.add(ray);
    }
    const manta = new THREE.Group();
    const wing = new THREE.Mesh(
      new THREE.ConeGeometry(10.5, 16.0, 4),
      new THREE.MeshBasicMaterial({ color: '#2bd8e8', transparent: true, opacity: 0.42, fog: false })
    );
    wing.scale.set(1.8, 0.16, 1.0);
    wing.rotation.y = Math.PI / 4;
    const tail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.06, 16.0, 6),
      new THREE.MeshBasicMaterial({ color: '#78ffff', transparent: true, opacity: 0.48, fog: false })
    );
    tail.rotation.x = Math.PI / 2;
    tail.position.z = 11.4;
    manta.add(wing, tail);
    manta.position.set(-182, 38, -110);
    bobbers.push({ mesh: manta, baseY: 38, amp: 3.0, speed: 0.85 });
    g.add(manta);
  } else {
    // Grand Celestial Brass Astrolabe Orrery rotating strictly behind the R = 168 skyline (inner edge >= 184)
    const orrery = new THREE.Group();
    orrery.position.set(-185, 38, -124);
    const goldMat = new THREE.MeshBasicMaterial({ color: '#ffd878', transparent: true, opacity: 0.72, fog: false });
    const tealMat = new THREE.MeshBasicMaterial({ color: '#6ef2dc', transparent: true, opacity: 0.5, fog: false });
    const sunCore = new THREE.Mesh(new THREE.SphereGeometry(9.8, 18, 14), new THREE.MeshBasicMaterial({ color: '#fff0ad', fog: false }));
    const rA = new THREE.Mesh(new THREE.TorusGeometry(21.5, 0.75, 8, 36), goldMat);
    const rB = new THREE.Mesh(new THREE.TorusGeometry(30.5, 0.6, 8, 40), tealMat);
    rB.rotation.x = 0.65;
    const rC = new THREE.Mesh(new THREE.TorusGeometry(38.0, 0.5, 8, 42), goldMat);
    rC.rotation.y = 0.55;
    spinners.push({ mesh: rA, axis: 'z', speed: 0.22 });
    spinners.push({ mesh: rB, axis: 'y', speed: -0.18 });
    spinners.push({ mesh: rC, axis: 'x', speed: 0.14 });
    orrery.add(sunCore, rA, rB, rC);
    g.add(orrery);
  }

  // Full 360° high-altitude drifting cloud ring floating strictly between R = 214..234 (behind R = 168, inside R = 268 skyDome!)
  if (mode !== 'abyss_rays' && mode !== 'planet') {
    const cloudMat = new THREE.MeshBasicMaterial({
      color: biome.skyHorizon || '#ffffff',
      transparent: true,
      opacity: mode === 'sunbeams' ? 0.42 : 0.22,
      fog: false,
      depthWrite: false,
    });
    const celAz = Math.atan2(-132, -182);
    for (let c = 0; c < 16; c++) {
      const th = (c / 16) * Math.PI * 2 + 0.15;
      // Keep a clear angular window around the celestial moon/sun/eclipse/orrery so no cloud polygon slices across it!
      const dAng = Math.abs(Math.atan2(Math.sin(th - celAz), Math.cos(th - celAz)));
      if (dAng < 0.34) continue;
      const rad = 214 + (c % 3) * 10;
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(7.2 + (p === 1 ? 3.0 : 0), 0), cloudMat);
        puff.scale.set(1.85, 0.48, 1.0);
        puff.position.set((p - 1) * 9.0, p === 1 ? 1.8 : 0, 0);
        cg.add(puff);
      }
      cg.position.set(Math.cos(th) * rad, 34 + (c % 4) * 8.0, Math.sin(th) * rad);
      cg.lookAt(0, cg.position.y, 0);
      bobbers.push({ mesh: cg, baseY: cg.position.y, amp: 1.0, speed: 0.45 + (c % 4) * 0.1 });
      g.add(cg);
    }
  }

  g.userData.spinners = spinners;
  g.userData.bobbers = bobbers;
  return g;
}

/** Asymmetric track corridor safety check: wider clearance on foreground +X side so tall props never visually block rails! */
function isOutsideTrackCorridor(x) {
  return x <= -4.6 || x >= 5.6;
}

function pushOutsideTrackCorridor(x, seed = 0) {
  if (x >= 0) return Math.max(5.8 + sceneryHash(seed * 3.17 + 0.4) * 3.2, x);
  return Math.min(-(4.8 + sceneryHash(seed * 3.17 + 0.4) * 2.8), x);
}

/**
 * Handcrafted Monumental Distant Landmarks (5 distinct monumental sights per biome!)
 * Always placed along the far (-X) horizon so zoomed-out 24-car trains are never occluded.
 */
function createHorizonSilhouette(biome, mat, variant = 0) {
  const g = new THREE.Group();
  const spinners = [];
  const bobbers = [];
  const accentGlow = new THREE.MeshBasicMaterial({ color: biome.accent || '#ffe28a' });
  const warmGlow = new THREE.MeshBasicMaterial({ color: '#ffdf8c' });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e8bc54', metalness: 0.84, roughness: 0.24 });
  const style = biome.propStyle;
  const v = ((variant % 5) + 5) % 5;

  if (style === 'forest') {
    const bark = new THREE.MeshStandardMaterial({ color: '#54331d', roughness: 0.88 });
    const leaf = new THREE.MeshStandardMaterial({ color: '#276b3b', roughness: 0.78 });
    if (v === 0) {
      // Sunlit Green Pine Mountain Range with Waterfall Streak
      const m1 = new THREE.Mesh(new THREE.ConeGeometry(6.8, 11.8, 6), mat);
      m1.position.y = 5.9;
      const m2 = new THREE.Mesh(new THREE.ConeGeometry(4.6, 8.2, 6), leaf);
      m2.position.set(2.4, 4.1, 2.6);
      const falls = new THREE.Mesh(new THREE.BoxGeometry(1.1, 7.2, 0.5), new THREE.MeshBasicMaterial({ color: '#9cf2ff', transparent: true, opacity: 0.78 }));
      falls.position.set(3.2, 3.6, 0);
      g.add(m1, m2, falls);
    } else if (v === 1) {
      // Giant Ancient Cathedral Redwood Sequoia Tree
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.1, 8.5, 8), bark);
      tr.position.y = 4.25;
      const c1 = new THREE.Mesh(new THREE.ConeGeometry(5.6, 6.2, 8), leaf);
      c1.position.y = 9.4;
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(3.8, 4.8, 8), leaf);
      c2.position.y = 12.8;
      g.add(tr, c1, c2);
    } else if (v === 2) {
      // High Timber Trestle Bridge Span Across Forest Valley (deep foundation piers stay rooted on steep slopes!)
      for (const sz of [-3.6, 0, 3.6]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 11.4, 1.2), bark);
        pier.position.set(0, 1.7, sz);
        g.add(pier);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 10.2), bark);
      deck.position.y = 7.6;
      g.add(deck);
    } else if (v === 3) {
      // Mountain Forester Lodge & Watchtower on Forested Hill
      const hill = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 6.5, 4.8, 7), mat);
      hill.position.y = 2.4;
      const lodge = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.6, 4.6), bark);
      lodge.position.y = 6.0;
      const win = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.9, 2.6), warmGlow);
      win.position.y = 6.0;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.6, 4), new THREE.MeshStandardMaterial({ color: '#8f3d28', roughness: 0.72 }));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 8.6;
      g.add(hill, lodge, win, roof);
    } else {
      // Layered Emerald Rolling Hills & Sunlit Mist Ridge
      const h1 = new THREE.Mesh(new THREE.SphereGeometry(5.6, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
      h1.scale.set(1.2, 0.95, 1.5);
      const h2 = new THREE.Mesh(new THREE.SphereGeometry(4.2, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), leaf);
      h2.position.set(1.8, 0, 3.4);
      g.add(h1, h2);
    }
  } else if (style === 'town') {
    const plaster = new THREE.MeshStandardMaterial({ color: '#f0e2c8', roughness: 0.74 });
    const redTile = new THREE.MeshStandardMaterial({ color: '#bf4938', roughness: 0.62 });
    const slate = new THREE.MeshStandardMaterial({ color: '#455978', roughness: 0.64 });
    if (v === 0) {
      // Grand Hilltop European Cathedral & Bell Spire
      const hill = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 6.8, 3.8, 8), mat);
      hill.position.y = 1.9;
      const nave = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.4, 6.4), plaster);
      nave.position.y = 5.8;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.9, 5.2, 4), slate);
      spire.rotation.y = Math.PI / 4;
      spire.position.set(0, 10.6, -1.6);
      const rose = new THREE.Mesh(new THREE.CircleGeometry(1.1, 14), warmGlow);
      rose.rotation.y = Math.PI / 2;
      rose.position.set(2.15, 6.4, 0);
      g.add(hill, nave, spire, rose);
    } else if (v === 1) {
      // Terraced Red-Roofed Old Town Cluster climbing a Hillside
      for (const [ox, oy, oz, h] of [[0, 0, -2.2, 5.2], [1.4, 0, 0.8, 4.2], [-1.2, 0, 2.4, 6.4]]) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(2.8, h, 2.6), plaster);
        b.position.set(ox, h * 0.5, oz);
        const w = new THREE.Mesh(new THREE.BoxGeometry(2.9, 1.0, 1.6), warmGlow);
        w.position.set(ox, h * 0.62, oz);
        const r = new THREE.Mesh(new THREE.ConeGeometry(2.4, 2.2, 4), redTile);
        r.rotation.y = Math.PI / 4;
        r.position.set(ox, h + 1.1, oz);
        g.add(b, w, r);
      }
    } else if (v === 2) {
      // Grand Romanesque Stone Aqueduct Viaduct (deep foundation piers stay rooted on steep slopes!)
      for (const sz of [-3.6, 0, 3.6]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 11.6, 1.5), plaster);
        pier.position.set(0, 1.8, sz);
        g.add(pier);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 10.2), plaster);
      top.position.y = 8.0;
      g.add(top);
    } else if (v === 3) {
      // Hilltop Fairytale Stone Castle Keep with Pennant Turrets
      const keep = new THREE.Mesh(new THREE.BoxGeometry(4.4, 7.2, 5.2), plaster);
      keep.position.y = 3.6;
      const win = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.4, 2.8), warmGlow);
      win.position.y = 4.6;
      for (const sz of [-2.2, 2.2]) {
        const tur = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 9.2, 8), plaster);
        tur.position.set(0.8, 4.6, sz);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.8, 8), slate);
        cap.position.set(0.8, 10.6, sz);
        g.add(tur, cap);
      }
      g.add(keep, win);
    } else {
      // Twin Giant Countryside Windmills on a Rolling Ridge
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 6.4, 3.4, 7), mat);
      ridge.position.y = 1.7;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.9, 6.2, 8), plaster);
      tower.position.y = 6.2;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.0, 8), redTile);
      cap.position.y = 10.3;
      const rotor = new THREE.Group();
      rotor.position.set(1.5, 8.6, 0);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.4, 0.45), goldMat);
        blade.rotation.x = (b / 4) * Math.PI * 2;
        rotor.add(blade);
      }
      spinners.push({ mesh: rotor, axis: 'x', speed: 1.1 });
      g.add(ridge, tower, cap, rotor);
    }
  } else if (style === 'savanna') {
    const ochre = new THREE.MeshStandardMaterial({ color: '#9c5f2b', roughness: 0.84 });
    const snowMat = new THREE.MeshStandardMaterial({ color: '#f7f4ec', roughness: 0.72 });
    const acaciaLeaf = new THREE.MeshStandardMaterial({ color: '#4c752b', roughness: 0.78 });
    if (v === 0) {
      // Iconic Distant Mount Kilimanjaro Snow-Crowned Flat Volcanic Peak!
      const peak = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 10.2, 12.6, 8), mat);
      peak.position.y = 6.3;
      const snow = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 5.2, 2.4, 8), snowMat);
      snow.position.y = 11.7;
      g.add(peak, snow);
    } else if (v === 1) {
      // Iconic Savanna Pride-Rock Kopje Plateau Escarpment
      const base = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 8.2, 5.4, 7), ochre);
      base.position.y = 2.7;
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.4, 4.4), ochre);
      ledge.position.set(2.4, 6.0, 0);
      ledge.rotation.z = -0.14;
      g.add(base, ledge);
    } else if (v === 2) {
      // Sweeping Savanna Mesa Ridge & Sunset Acacia Silhouette Grove
      const mesa = new THREE.Mesh(new THREE.CylinderGeometry(6.0, 7.6, 4.2, 7), mat);
      mesa.position.y = 2.1;
      for (const [oz, h, r] of [[-2.4, 4.2, 2.8], [1.8, 3.6, 2.4]]) {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.44, h, 6), ochre);
        tr.position.set(0.6, 4.2 + h * 0.5, oz);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.7, 0.6, 8), acaciaLeaf);
        cap.position.set(0.6, 4.2 + h, oz);
        g.add(tr, cap);
      }
      g.add(mesa);
    } else {
      // Rolling Golden Savanna Hills & Distant Baobab Silhouette
      const h1 = new THREE.Mesh(new THREE.SphereGeometry(7.2, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), mat);
      h1.scale.set(1.2, 0.58, 1.5);
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.7, 5.2, 7), ochre);
      tr.position.set(1.4, 5.2, 0.6);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 1), acaciaLeaf);
      crown.scale.set(1.3, 0.6, 1.2);
      crown.position.set(1.4, 8.2, 0.6);
      g.add(h1, tr, crown);
    }
  } else if (style === 'autumn') {
    const crimson = new THREE.MeshStandardMaterial({ color: '#c43224', roughness: 0.74 });
    const goldLeaf = new THREE.MeshStandardMaterial({ color: '#e69b2e', roughness: 0.74 });
    const darkRoof = new THREE.MeshStandardMaterial({ color: '#2e2226', roughness: 0.58 });
    if (v === 0) {
      // Flaming Autumn Maple Mountain Peaks with Silvery Waterfall
      const m1 = new THREE.Mesh(new THREE.ConeGeometry(6.8, 12.2, 6), crimson);
      m1.position.y = 6.1;
      const m2 = new THREE.Mesh(new THREE.ConeGeometry(4.8, 8.6, 6), goldLeaf);
      m2.position.set(2.4, 4.3, 2.8);
      const falls = new THREE.Mesh(new THREE.BoxGeometry(1.15, 7.6, 0.55), new THREE.MeshBasicMaterial({ color: '#9cf2ff', transparent: true, opacity: 0.78 }));
      falls.position.set(3.2, 3.8, 0);
      g.add(m1, m2, falls);
    } else if (v === 1) {
      // Illuminated 3-Tier Vermilion Autumn Pagoda on Crimson Ridge
      const hill = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.6, 3.2, 6), mat);
      hill.position.y = 1.6;
      g.add(hill);
      for (let t = 0; t < 3; t++) {
        const sc = 1 - t * 0.2;
        const body = new THREE.Mesh(new THREE.BoxGeometry(3.2 * sc, 1.8, 3.2 * sc), crimson);
        body.position.y = 4.0 + t * 2.4;
        const win = new THREE.Mesh(new THREE.BoxGeometry(3.3 * sc, 0.65, 1.5 * sc), warmGlow);
        win.position.y = 4.0 + t * 2.4;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3 * sc, 1.1, 4), darkRoof);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 5.3 + t * 2.4;
        g.add(body, win, roof);
      }
    } else if (v === 2) {
      // High Crimson Steel-Truss Gorge Viaduct Bridge (deep foundation piers stay rooted on steep slopes!)
      for (const sz of [-3.6, 0, 3.6]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.6, 11.8, 1.2), crimson);
        pier.position.set(0, 1.9, sz);
        g.add(pier);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.95, 10.6), crimson);
      deck.position.y = 8.0;
      g.add(deck);
    } else {
      // Layered Scarlet & Amber Autumn Mountain Ridge
      const p1 = new THREE.Mesh(new THREE.ConeGeometry(6.2, 10.4, 6), mat);
      p1.position.y = 5.2;
      const p2 = new THREE.Mesh(new THREE.ConeGeometry(4.5, 7.8, 6), goldLeaf);
      p2.position.set(1.8, 3.9, 3.2);
      g.add(p1, p2);
    }
  } else if (style === 'oasis') {
    const sandStone = new THREE.MeshStandardMaterial({ color: '#deb062', roughness: 0.78 });
    const darkSand = new THREE.MeshStandardMaterial({ color: '#b5843d', roughness: 0.82 });
    if (v === 0 || v === 1) {
      // Iconic Towering Great Pyramids of Giza with Gleaming Golden Capstones!
      const p1 = new THREE.Mesh(new THREE.ConeGeometry(8.8, 12.8, 4), sandStone);
      p1.rotation.y = Math.PI / 4;
      p1.position.y = 6.4;
      const cap1 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 2.75, 4), goldMat);
      cap1.rotation.y = Math.PI / 4;
      cap1.position.y = 11.45;
      const p2 = new THREE.Mesh(new THREE.ConeGeometry(5.6, 8.2, 4), darkSand);
      p2.rotation.y = Math.PI / 4;
      p2.position.set(3.2, 4.1, 4.8);
      g.add(p1, cap1, p2);
    } else if (v === 2) {
      // Monumental Great Sphinx Sandstone Sculpture!
      const body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 3.8, 9.6), sandStone);
      body.position.y = 1.9;
      const head = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.6, 3.2), sandStone);
      head.position.set(0, 5.2, -3.2);
      const nemes = new THREE.Mesh(new THREE.ConeGeometry(2.9, 3.8, 4), goldMat);
      nemes.rotation.y = Math.PI / 4;
      nemes.position.set(0, 5.6, -3.0);
      g.add(body, head, nemes);
    } else {
      // Grand Sandstone Temple Pylon & Twin Golden Obelisks
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(3.6, 7.6, 7.4), sandStone);
      pylon.position.y = 3.8;
      for (const sz of [-2.4, 2.4]) {
        const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.9, 10.6, 4), darkSand);
        ob.rotation.y = Math.PI / 4;
        ob.position.set(2.2, 5.3, sz);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.2, 4), goldMat);
        tip.rotation.y = Math.PI / 4;
        tip.position.set(2.2, 11.2, sz);
        g.add(ob, tip);
      }
      g.add(pylon);
    }
  } else if (style === 'glacier') {
    const iceWhite = new THREE.MeshStandardMaterial({ color: '#eefaff', roughness: 0.36 });
    const iceBlue = new THREE.MeshStandardMaterial({ color: '#63daf5', roughness: 0.22, metalness: 0.22 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#d94238', roughness: 0.45 });
    if (v === 0 || v === 1) {
      // Colossal Towering Turquoise Iceberg Massif & Glacial Spire!
      const b1 = new THREE.Mesh(new THREE.ConeGeometry(7.2, 13.4, 6), iceBlue);
      b1.position.y = 6.7;
      const b2 = new THREE.Mesh(new THREE.ConeGeometry(4.8, 9.2, 6), iceWhite);
      b2.position.set(2.6, 4.6, 3.2);
      g.add(b1, b2);
    } else if (v === 2) {
      // Monumental Natural Polar Ice-Bridge Arch rising out of the Sea
      for (const sz of [-4.2, 4.2]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, 4.8, 6), iceBlue);
        leg.position.set(0, 2.4, sz);
        g.add(leg);
      }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(4.2, 1.4, 6, 16, Math.PI), iceWhite);
      arch.rotation.y = Math.PI / 2;
      arch.position.y = 4.2;
      g.add(arch);
    } else {
      // Grand Crimson Polar Icebreaker Ship & Arctic Cliff Lighthouse
      const hull = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 9.6), redMat);
      hull.position.y = 1.1;
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 3.2), iceWhite);
      bridge.position.set(0, 3.8, 1.4);
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.9, 2.2), warmGlow);
      win.position.set(0, 4.4, 1.4);
      bobbers.push({ mesh: g, baseY: 0, amp: 0.2, speed: 1.2 });
      g.add(hull, bridge, win);
    }
  } else if (style === 'coast') {
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f7fafc', roughness: 0.48 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#d94138', roughness: 0.46 });
    const cliffMat = new THREE.MeshStandardMaterial({ color: '#d4b48a', roughness: 0.82 });
    if (v === 0) {
      // Towering Coastal Headland Lighthouse with Sweeping Light Beam!
      const cliff = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.8, 4.2, 7), cliffMat);
      cliff.position.y = 2.1;
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.7, 5.2, 12), whiteMat);
      t1.position.y = 6.6;
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 2.4, 12), redMat);
      t2.position.y = 10.2;
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 1.2, 12), warmGlow);
      lamp.position.y = 11.8;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.25, 1.5, 12), redMat);
      cap.position.y = 13.0;
      g.add(cliff, t1, t2, lamp, cap);
    } else if (v === 1) {
      // Grand Three-Masted Tall Sailing Ship gliding across the Sea Horizon!
      const ship = new THREE.Group();
      const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.8, 8.8), new THREE.MeshStandardMaterial({ color: '#6b3a24', roughness: 0.72 }));
      hull.position.y = 1.0;
      for (const sz of [-2.4, 0.2, 2.8]) {
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 7.6, 6), goldMat);
        mast.position.set(0, 5.2, sz);
        const sail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.2, 2.2), whiteMat);
        sail.position.set(0.35, 5.4, sz);
        ship.add(mast, sail);
      }
      ship.add(hull);
      bobbers.push({ mesh: ship, baseY: 0, amp: 0.25, speed: 1.4 });
      g.add(ship);
    } else if (v === 2) {
      // Coastal Suspension Sea-Bridge Tower Pair
      for (const sz of [-3.4, 3.4]) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(1.4, 11.4, 1.2), redMat);
        tower.position.set(0, 5.7, sz);
        g.add(tower);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 11.4), whiteMat);
      deck.position.y = 5.4;
      const cable = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 6, 16, Math.PI), redMat);
      cable.rotation.y = Math.PI / 2;
      cable.rotation.x = Math.PI;
      cable.position.y = 10.6;
      g.add(deck, cable);
    } else if (v === 3) {
      // Tropical Volcano Island & Palm-Crowned Sea Stack
      const peak = new THREE.Mesh(new THREE.ConeGeometry(6.4, 9.6, 7), new THREE.MeshStandardMaterial({ color: '#2b7d54', roughness: 0.78 }));
      peak.position.y = 4.8;
      const beach = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 7.6, 1.2, 8), cliffMat);
      beach.position.y = 0.6;
      g.add(peak, beach);
    } else {
      // Seaside Resort Ferris Wheel on Ocean Pier with Grounded A-Frame Support Legs!
      const pier = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.2, 8.6), whiteMat);
      pier.position.y = 1.1;
      for (const sz of [-1.45, 1.45]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.0, 0.42), redMat);
        leg.position.set(0, 4.9, sz * 0.42);
        leg.rotation.x = sz > 0 ? -0.2 : 0.2;
        g.add(leg);
      }
      const wheel = new THREE.Group();
      wheel.position.set(0, 7.8, 0);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.34, 8, 22), whiteMat);
      rim.rotation.y = Math.PI / 2;
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.9, 12), redMat);
      hub.rotation.z = Math.PI / 2;
      const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 8.8, 0.32), redMat);
      const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 8.8), redMat);
      wheel.add(rim, hub, sp1, sp2);
      spinners.push({ mesh: wheel, axis: 'x', speed: 0.35 });
      g.add(pier, wheel);
    }
  } else if (style === 'metro') {
    const glass = new THREE.MeshStandardMaterial({ color: '#243254', metalness: 0.72, roughness: 0.22 });
    const cyan = new THREE.MeshBasicMaterial({ color: '#4df6ff' });
    const pink = new THREE.MeshBasicMaterial({ color: '#ff52b4' });
    if (v === 0 || v === 1) {
      // Ultra-Dense Towering Metropolitan Skyscraper Wall (5 packed high-rises per skyline cluster!)
      const cluster = [
        [0, -3.2, 3.8, 22.0, 3.6, cyan],
        [1.8, 0.2, 3.4, 17.5, 3.4, pink],
        [-1.6, 3.4, 3.6, 19.2, 3.5, warmGlow],
        [2.2, -5.8, 3.0, 14.5, 3.0, pink],
        [-1.2, -0.4, 3.2, 15.8, 3.2, cyan],
      ];
      for (const [ox, oz, w, h, d, col] of cluster) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glass);
        b.position.set(ox, h * 0.5, oz);
        const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.5, d + 0.2), col);
        top.position.set(ox, h + 0.12, oz);
        const rows = Math.min(6, Math.floor(h / 2.8));
        for (let f = 0; f < rows; f++) {
          const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.48, d * 0.76), f % 2 === 0 ? warmGlow : col);
          band.position.set(ox, 2.4 + f * 2.7, oz);
          g.add(band);
        }
        g.add(b, top);
      }
    } else if (v === 2) {
      // Iconic Illuminated Broadcast Sky-Tower (Tokyo Tower / Skytree Silhouette!)
      const base = new THREE.Mesh(new THREE.ConeGeometry(3.6, 12.8, 4), glass);
      base.position.y = 6.4;
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1.2, 12), pink);
      deck.position.y = 8.4;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.65, 5.2, 8), cyan);
      spire.position.y = 14.6;
      g.add(base, deck, spire);
    } else if (v === 3) {
      // Giant Glowing Neon Skyline Ferris Wheel with Grounded A-Frame Legs, Hub & Spokes!
      for (const sz of [-1.8, 1.8]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.55, 9.2, 0.55), glass);
        leg.position.set(0, 4.4, sz * 0.48);
        leg.rotation.x = sz > 0 ? -0.19 : 0.19;
        g.add(leg);
      }
      const wheel = new THREE.Group();
      wheel.position.set(0, 8.8, 0);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.1, 12), pink);
      hub.rotation.z = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.34, 8, 24), cyan);
      rim.rotation.y = Math.PI / 2;
      const inner = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.2, 6, 18), pink);
      inner.rotation.y = Math.PI / 2;
      const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 9.6, 0.32), cyan);
      const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 9.6), cyan);
      wheel.add(hub, rim, inner, sp1, sp2);
      spinners.push({ mesh: wheel, axis: 'x', speed: 0.4 });
      g.add(wheel);
    } else {
      // Futuristic Domed Metro Arena & Skybridge
      const dome = new THREE.Mesh(new THREE.SphereGeometry(4.8, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(5.0, 0.28, 6, 24), pink);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.4;
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.45, 7.5, 8), cyan);
      spire.position.set(0, 6.2, 0);
      g.add(dome, ring, spire);
    }
  } else if (style === 'cactus') {
    if (v === 0) {
      // Stepped Monument Valley Red-Rock Mesa
      const b1 = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 6.8, 5.4, 6), mat);
      b1.position.y = 2.7;
      const b2 = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.8, 3.2, 6), mat);
      b2.position.set(1.8, 6.8, 0);
      g.add(b1, b2);
    } else if (v === 1) {
      // Giant Natural Sandstone Canyon Arch
      const pL = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 7.6, 7), mat);
      pL.position.set(0, 3.8, -3.4);
      const pR = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.2, 7.6, 7), mat);
      pR.position.set(0, 3.8, 3.4);
      const span = new THREE.Mesh(new THREE.TorusGeometry(3.4, 1.15, 7, 16, Math.PI), mat);
      span.rotation.y = Math.PI / 2;
      span.position.set(0, 6.8, 0);
      g.add(pL, pR, span);
    } else if (v === 2) {
      // Ancient Canyon Cliff Beacon Spire
      const rock = new THREE.Mesh(new THREE.ConeGeometry(4.2, 10.2, 6), mat);
      rock.position.y = 5.1;
      const brazier = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), warmGlow);
      brazier.position.y = 10.6;
      g.add(rock, brazier);
    } else if (v === 3) {
      // Adobe Sun-Mesa Cliff Citadel with Glowing Terraced Windows
      const cliff = new THREE.Mesh(new THREE.BoxGeometry(5.6, 6.8, 7.8), mat);
      cliff.position.y = 3.4;
      const adobe = new THREE.MeshStandardMaterial({ color: '#d68152', roughness: 0.78 });
      const keep = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.8, 4.4), adobe);
      keep.position.set(0.8, 8.6, -0.6);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.35, 5.4, 8), adobe);
      tower.position.set(1.2, 9.4, 2.4);
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.7, 2.8), warmGlow);
      win.position.set(0.8, 8.8, -0.6);
      g.add(cliff, keep, tower, win);
    } else {
      // Twin-Span Red-Rock Viaduct & Desert Windmill (deep foundation piers stay rooted on steep slopes!)
      for (const sz of [-3.6, 0, 3.6]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(2.2, 10.8, 1.5), mat);
        pier.position.set(0, 1.4, sz);
        g.add(pier);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.0, 9.4), mat);
      deck.position.y = 7.0;
      const millTower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 4.2, 6), goldMat);
      millTower.position.set(0, 9.4, 0);
      const rotor = new THREE.Group();
      rotor.position.set(0.9, 11.1, 0);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.8, 0.35), warmGlow);
        blade.rotation.x = (b / 4) * Math.PI * 2;
        rotor.add(blade);
      }
      spinners.push({ mesh: rotor, axis: 'x', speed: 1.5 });
      g.add(deck, millTower, rotor);
    }
  } else if (style === 'mirror') {
    if (v === 0) {
      // Towering Coastal Lighthouse with Rotating Golden Searchlight Beam!
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.6, 0), mat);
      rock.scale.set(1.3, 0.45, 1.3);
      rock.position.y = 0.8;
      const whiteMat = new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.5 });
      const redMat = new THREE.MeshStandardMaterial({ color: '#c93832', roughness: 0.45 });
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.55, 4.5, 12), whiteMat);
      t1.position.y = 3.5;
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 2.2, 12), redMat);
      t2.position.y = 6.8;
      const t3 = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 2.2, 12), whiteMat);
      t3.position.y = 9.0;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.6, 12), redMat);
      cap.position.y = 11.4;
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.1, 12), warmGlow);
      lamp.position.y = 10.2;
      const beamPivot = new THREE.Group();
      beamPivot.position.y = 10.2;
      const beamTex = createSoftBeamTexture('#fff2ba');
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(2.1, 13.5, 12, 1, true),
        new THREE.MeshBasicMaterial({
          map: beamTex,
          color: '#fff2ba',
          transparent: true,
          opacity: 0.24,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      cone.rotation.z = Math.PI / 2;
      cone.position.x = 6.75;
      beamPivot.add(cone);
      spinners.push({ mesh: beamPivot, axis: 'y', speed: 0.65 });
      g.add(rock, t1, t2, t3, lamp, cap, beamPivot);
    } else if (v === 1) {
      // Grand Crimson Sea-Torii Shrine standing in Mirror Waters
      const redMat = new THREE.MeshStandardMaterial({ color: '#d43c35', roughness: 0.42 });
      for (const sz of [-2.4, 2.4]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.46, 8.2, 10), redMat);
        col.position.set(0, 4.1, sz);
        g.add(col);
      }
      const beamTop = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.75, 7.8), redMat);
      beamTop.position.y = 8.1;
      const beamMid = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.48, 6.2), redMat);
      beamMid.position.y = 6.5;
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.1, 0.8), goldMat);
      plaque.position.y = 7.3;
      g.add(beamTop, beamMid, plaque);
    } else if (v === 2) {
      // Sculpted Phantom Tall-Masted Golden Clipper Sailing on the Mirror Horizon!
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.55, 6.4, 8), mat);
      hull.rotation.x = Math.PI / 2;
      hull.scale.set(1.2, 1.0, 0.72);
      hull.position.y = 0.7;
      const bow = new THREE.Mesh(new THREE.ConeGeometry(0.75, 2.2, 6), goldMat);
      bow.rotation.x = -Math.PI / 2;
      bow.position.set(0, 0.85, -4.1);
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.6), mat);
      cabin.position.set(0, 1.35, 1.9);
      const cabinWin = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.35, 0.9), warmGlow);
      cabinWin.position.set(0, 1.4, 1.9);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 7.6, 8), goldMat);
      mast.position.y = 4.6;
      const mast2 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 5.6, 8), goldMat);
      mast2.position.set(0, 3.6, -2.0);
      const sailMat = new THREE.MeshBasicMaterial({ color: '#ffecd9', transparent: true, opacity: 0.86, side: THREE.DoubleSide });
      const sail1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 4.6, 10, 1, true, -0.45, 0.9), sailMat);
      sail1.rotation.y = Math.PI / 2;
      sail1.position.set(-2.35, 5.0, 0);
      const sail2 = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 3.4, 10, 1, true, -0.45, 0.9), sailMat);
      sail2.rotation.y = Math.PI / 2;
      sail2.position.set(-1.8, 4.2, -2.0);
      const pennant = new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.4, 4), new THREE.MeshBasicMaterial({ color: '#ff7066' }));
      pennant.rotation.x = Math.PI / 2;
      pennant.position.set(0, 8.4, 0.7);
      bobbers.push({ mesh: g, baseY: 0, amp: 0.22, speed: 1.2 });
      g.add(hull, bow, cabin, cabinWin, mast, mast2, sail1, sail2, pennant);
    } else if (v === 3) {
      // Sea-Stack Islet with Glowing Waterfront Pavilion & Pine
      const islet = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 0), mat);
      islet.scale.set(1.4, 0.55, 1.6);
      islet.position.y = 1.2;
      const hall = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.4, 3.8), new THREE.MeshStandardMaterial({ color: '#f2e6d5', roughness: 0.6 }));
      hall.position.y = 3.6;
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.35, 0.9, 2.4), warmGlow);
      win.position.y = 3.5;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 1.9, 4), new THREE.MeshStandardMaterial({ color: '#2b546e', roughness: 0.5 }));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 5.7;
      g.add(islet, hall, win, roof);
    } else {
      // Crescent Sea-Arch Rock & Glowing Star-Spire Beacon (grounded on twin sea-rock piers)
      for (const sz of [-4.4, 4.4]) {
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.65, 2.2, 7), mat);
        pier.position.set(0, 1.1, sz);
        g.add(pier);
      }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(4.4, 1.1, 7, 16, Math.PI), mat);
      arch.rotation.y = Math.PI / 2;
      arch.position.y = 1.6;
      const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), accentGlow);
      beacon.position.y = 7.5;
      bobbers.push({ mesh: beacon, baseY: 7.5, amp: 0.35, speed: 1.6 });
      spinners.push({ mesh: beacon, axis: 'y', speed: 1.2 });
      g.add(arch, beacon);
    }
  } else if (style === 'cloud') {
    if (v === 0) {
      // Floating Marble Sky Temple Island with Cascading Luminous Waterfall
      const isl = new THREE.Mesh(new THREE.DodecahedronGeometry(4.6, 0), mat);
      isl.scale.set(1.3, 0.65, 1.2);
      isl.position.y = 6.4;
      const marble = new THREE.MeshStandardMaterial({ color: '#f5f8ff', roughness: 0.35 });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
      dome.position.y = 10.6;
      for (let p = 0; p < 4; p++) {
        const ang = (p / 4) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.4, 8), marble);
        col.position.set(Math.cos(ang) * 1.8, 9.4, Math.sin(ang) * 1.8);
        g.add(col);
      }
      const fall = new THREE.Mesh(
        new THREE.BoxGeometry(0.4, 7.2, 1.4),
        new THREE.MeshBasicMaterial({ color: '#9ceeff', transparent: true, opacity: 0.65 })
      );
      fall.position.set(3.2, 3.0, 0);
      bobbers.push({ mesh: g, baseY: 0, amp: 0.55, speed: 0.9 });
      g.add(isl, dome, fall);
    } else if (v === 1) {
      // Majestic Golden Steampunk Airship with Gondola & Spinning Propeller!
      const ship = new THREE.Group();
      ship.position.y = 9.5;
      const envelope = new THREE.Mesh(new THREE.SphereGeometry(2.4, 18, 12), new THREE.MeshStandardMaterial({ color: '#f5e4c4', roughness: 0.48 }));
      envelope.scale.set(0.95, 0.85, 2.2);
      const band = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.14, 8, 20), goldMat);
      const gondola = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 2.8), new THREE.MeshStandardMaterial({ color: '#7a3524', roughness: 0.5 }));
      gondola.position.y = -2.6;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.35, 1.8), warmGlow);
      win.position.y = -2.5;
      const prop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.8, 0.25), goldMat);
      prop.position.set(0, -2.6, 1.7);
      spinners.push({ mesh: prop, axis: 'z', speed: 6.0 });
      bobbers.push({ mesh: ship, baseY: 9.5, amp: 0.75, speed: 1.0 });
      ship.add(envelope, band, gondola, win, prop);
      g.add(ship);
    } else if (v === 2) {
      // Floating Cloud Island with Golden Wind-Turbine
      const isl = new THREE.Mesh(new THREE.DodecahedronGeometry(3.8, 0), mat);
      isl.scale.set(1.2, 0.55, 1.1);
      isl.position.y = 5.4;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.9, 4.2, 8), goldMat);
      tower.position.y = 8.4;
      const rotor = new THREE.Group();
      rotor.position.set(0.8, 10.2, 0);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.8, 0.45), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
        blade.rotation.x = (b / 3) * Math.PI * 2;
        rotor.add(blade);
      }
      spinners.push({ mesh: rotor, axis: 'x', speed: 1.8 });
      g.add(isl, tower, rotor);
    } else if (v === 3) {
      // Floating Sky-Bridge Aqueduct Arches in the Clouds
      const marble = new THREE.MeshStandardMaterial({ color: '#edf4ff', roughness: 0.4 });
      for (const sz of [-3.4, 3.4]) {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.1, 7.6, 8), marble);
        pillar.position.set(0, 6.2, sz);
        g.add(pillar);
      }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.65, 7, 16, Math.PI), marble);
      arch.rotation.y = Math.PI / 2;
      arch.position.y = 9.4;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.7, 9.8), goldMat);
      rail.position.y = 12.6;
      bobbers.push({ mesh: g, baseY: 0, amp: 0.45, speed: 0.85 });
      g.add(arch, rail);
    } else {
      // Colossal Sky-Cathedral Spire Island with Twin Golden Belfries
      const isl = new THREE.Mesh(new THREE.DodecahedronGeometry(4.8, 0), mat);
      isl.scale.set(1.2, 0.6, 1.4);
      isl.position.y = 5.2;
      const nave = new THREE.Mesh(new THREE.BoxGeometry(3.4, 4.0, 5.4), new THREE.MeshStandardMaterial({ color: '#f7f3eb', roughness: 0.42 }));
      nave.position.y = 8.4;
      for (const sz of [-2.0, 2.0]) {
        const spire = new THREE.Mesh(new THREE.ConeGeometry(1.0, 4.4, 6), goldMat);
        spire.position.set(0, 12.2, sz);
        g.add(spire);
      }
      const rose = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), warmGlow);
      rose.rotation.y = Math.PI / 2;
      rose.position.set(1.78, 8.8, 0);
      bobbers.push({ mesh: g, baseY: 0, amp: 0.5, speed: 0.8 });
      g.add(isl, nave, rose);
    }
  } else if (style === 'spire') {
    if (v === 0) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(6.8, 11.4, 7), mat);
      cone.position.y = 5.7;
      const crater = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.4, 0.8, 10), new THREE.MeshBasicMaterial({ color: '#ff5e1a' }));
      crater.position.y = 10.9;
      const glow = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), new THREE.MeshBasicMaterial({ color: '#ffd15c' }));
      glow.position.y = 12.1;
      bobbers.push({ mesh: glow, baseY: 12.1, amp: 0.4, speed: 2.5 });
      g.add(cone, crater, glow);
    } else if (v === 1) {
      for (const sz of [-2.6, 2.6]) {
        const horn = new THREE.Mesh(new THREE.ConeGeometry(1.8, 10.5, 5), mat);
        horn.position.set(0, 5.2, sz);
        horn.rotation.x = sz > 0 ? -0.18 : 0.18;
        g.add(horn);
      }
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(1.6, 0), new THREE.MeshBasicMaterial({ color: '#ff7b29' }));
      orb.position.y = 8.4;
      spinners.push({ mesh: orb, axis: 'y', speed: 1.8 });
      g.add(orb);
    } else if (v === 2) {
      // Molten Magma Waterfall Basalt Cliff
      const cliff = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 6.2, 10.4, 6), mat);
      cliff.position.y = 5.2;
      const lava = new THREE.Mesh(new THREE.BoxGeometry(0.75, 9.6, 2.0), new THREE.MeshBasicMaterial({ color: '#ff661a' }));
      lava.position.set(4.0, 4.8, 0);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.85, 9.6, 0.75), new THREE.MeshBasicMaterial({ color: '#ffe078' }));
      core.position.set(4.05, 4.8, 0);
      g.add(cliff, lava, core);
    } else if (v === 3) {
      // Dwarven Iron Smelter Fortress with Twin Chimneys
      const base = new THREE.Mesh(new THREE.BoxGeometry(4.8, 6.4, 6.2), mat);
      base.position.y = 3.2;
      const furnace = new THREE.Mesh(new THREE.BoxGeometry(5.0, 2.0, 3.2), new THREE.MeshBasicMaterial({ color: '#ff7b29' }));
      furnace.position.y = 2.6;
      for (const sz of [-1.8, 1.8]) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.0, 5.2, 8), mat);
        stack.position.set(0, 8.8, sz);
        g.add(stack);
      }
      g.add(base, furnace);
    } else {
      // Jagged Obsidian Crown Ridge with Floating Ember Ring
      for (let k = -1; k <= 1; k++) {
        const pk = new THREE.Mesh(new THREE.ConeGeometry(2.4, 8.4 + (k === 0 ? 3.2 : 0), 5), mat);
        pk.position.set(0, (8.4 + (k === 0 ? 3.2 : 0)) * 0.5, k * 2.6);
        g.add(pk);
      }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.18, 6, 20), new THREE.MeshBasicMaterial({ color: '#ff9633' }));
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 9.2;
      spinners.push({ mesh: ring, axis: 'z', speed: 1.1 });
      g.add(ring);
    }
  } else if (style === 'emerald') {
    if (v === 0) {
      const cliff = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 6.2, 10.2, 7), mat);
      cliff.position.y = 5.1;
      const fall = new THREE.Mesh(new THREE.BoxGeometry(0.6, 9.6, 2.2), new THREE.MeshBasicMaterial({ color: '#6effd2', transparent: true, opacity: 0.72 }));
      fall.position.set(3.8, 4.8, 0);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(4.8, 0), new THREE.MeshStandardMaterial({ color: '#1b6b54', roughness: 0.7 }));
      crown.scale.set(1.2, 0.55, 1.2);
      crown.position.y = 10.8;
      g.add(cliff, fall, crown);
    } else if (v === 1) {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.6, 8.6, 8), new THREE.MeshStandardMaterial({ color: '#3b2d22', roughness: 0.85 }));
      trunk.position.y = 4.3;
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(5.6, 0), new THREE.MeshStandardMaterial({ color: '#249474', emissive: '#104a3c', emissiveIntensity: 0.65 }));
      canopy.scale.set(1.3, 0.72, 1.3);
      canopy.position.y = 9.8;
      const runeRing = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.14, 6, 24), accentGlow);
      runeRing.rotation.x = Math.PI / 2;
      runeRing.position.y = 7.4;
      spinners.push({ mesh: runeRing, axis: 'z', speed: 0.8 });
      g.add(trunk, canopy, runeRing);
    } else if (v === 2) {
      // Giant Bioluminescent Mushroom Canopy Grove
      for (const [oz, h, r] of [[0, 7.6, 4.2], [3.2, 5.2, 2.8], [-2.8, 4.6, 2.5]]) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, h, 8), new THREE.MeshStandardMaterial({ color: '#9cf5dc', roughness: 0.6 }));
        stem.position.set(0, h * 0.5, oz);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(r, h * 0.36, 10), accentGlow);
        cap.position.set(0, h + 0.4, oz);
        g.add(stem, cap);
      }
    } else if (v === 3) {
      // Overgrown Jade Sanctuary Pagoda
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.8, 2.4, 6), mat);
      base.position.y = 1.2;
      g.add(base);
      for (let t = 0; t < 2; t++) {
        const sc = 1 - t * 0.25;
        const wall = new THREE.Mesh(new THREE.BoxGeometry(3.2 * sc, 2.4, 3.2 * sc), mat);
        wall.position.y = 3.6 + t * 3.0;
        const glow = new THREE.Mesh(new THREE.BoxGeometry(3.35 * sc, 0.9, 1.6 * sc), accentGlow);
        glow.position.y = 3.6 + t * 3.0;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(3.3 * sc, 1.3, 6), new THREE.MeshStandardMaterial({ color: '#1b7a5e', roughness: 0.55 }));
        roof.position.y = 5.3 + t * 3.0;
        g.add(wall, glow, roof);
      }
    } else {
      // Ancient Mossy Megalith Stone Ring with Floating Jade Core
      for (let p = 0; p < 5; p++) {
        const ang = (p / 5) * Math.PI * 2;
        const stone = new THREE.Mesh(new THREE.BoxGeometry(1.1, 6.4, 1.4), mat);
        stone.position.set(Math.cos(ang) * 3.2, 3.2, Math.sin(ang) * 3.2);
        g.add(stone);
      }
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), accentGlow);
      core.position.y = 5.6;
      bobbers.push({ mesh: core, baseY: 5.6, amp: 0.45, speed: 1.5 });
      spinners.push({ mesh: core, axis: 'y', speed: 1.1 });
      g.add(core);
    }
  } else if (style === 'sakura') {
    if (v === 0) {
      // Illuminated 3-Tier Golden-Eaved Pagoda on Misty Ridge!
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 5.2, 2.8, 6), mat);
      base.position.y = 1.4;
      const redMat = new THREE.MeshStandardMaterial({ color: '#9e2830', roughness: 0.45 });
      g.add(base);
      for (let t = 0; t < 3; t++) {
        const sc = 1 - t * 0.2;
        const body = new THREE.Mesh(new THREE.BoxGeometry(3.4 * sc, 1.8, 3.4 * sc), redMat);
        body.position.y = 3.6 + t * 2.4;
        const win = new THREE.Mesh(new THREE.BoxGeometry(3.5 * sc, 0.65, 1.6 * sc), warmGlow);
        win.position.y = 3.6 + t * 2.4;
        const eave = new THREE.Mesh(new THREE.ConeGeometry(3.4 * sc, 1.1, 4), goldMat);
        eave.rotation.y = Math.PI / 4;
        eave.position.y = 4.9 + t * 2.4;
        g.add(body, win, eave);
      }
      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.22, 2.2, 8), goldMat);
      finial.position.y = 11.4;
      g.add(finial);
    } else if (v === 1) {
      const p1 = new THREE.Mesh(new THREE.ConeGeometry(6.0, 10.6, 5), mat);
      p1.position.y = 5.3;
      const blos = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), new THREE.MeshStandardMaterial({ color: '#ffa8d2', emissive: '#a8346e', emissiveIntensity: 0.45 }));
      blos.position.set(2.8, 5.5, 1.4);
      g.add(p1, blos);
    } else if (v === 2) {
      // Moonlit White Castle Keep (Tenshukaku) amidst Cherry Clouds
      const wall = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.4, 3.6, 4), mat);
      wall.rotation.y = Math.PI / 4;
      wall.position.y = 1.8;
      const white = new THREE.MeshStandardMaterial({ color: '#f7eef5', roughness: 0.55 });
      const darkRoof = new THREE.MeshStandardMaterial({ color: '#392845', roughness: 0.5 });
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.4, 4.4), white);
      b1.position.y = 4.8;
      const r1 = new THREE.Mesh(new THREE.ConeGeometry(4.4, 1.3, 4), darkRoof);
      r1.rotation.y = Math.PI / 4;
      r1.position.y = 6.5;
      const b2 = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.0, 2.8), white);
      b2.position.y = 8.0;
      const r2 = new THREE.Mesh(new THREE.ConeGeometry(2.9, 1.4, 4), darkRoof);
      r2.rotation.y = Math.PI / 4;
      r2.position.y = 9.7;
      const win = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.65, 1.4), warmGlow);
      win.position.y = 8.0;
      g.add(wall, b1, r1, b2, r2, win);
    } else if (v === 3) {
      // Giant Weeping Sakura Sacred Tree on Hilltop
      const hill = new THREE.Mesh(new THREE.DodecahedronGeometry(4.4, 0), mat);
      hill.scale.set(1.3, 0.55, 1.4);
      hill.position.y = 1.5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.4, 5.2, 7), new THREE.MeshStandardMaterial({ color: '#4d2d36', roughness: 0.85 }));
      trunk.position.y = 4.6;
      const crown1 = new THREE.Mesh(new THREE.DodecahedronGeometry(4.2, 0), new THREE.MeshStandardMaterial({ color: '#ff9ece', emissive: '#8f295c', emissiveIntensity: 0.35 }));
      crown1.scale.set(1.3, 0.72, 1.3);
      crown1.position.y = 8.4;
      g.add(hill, trunk, crown1);
    } else {
      // Vermilion Hilltop Shrine Gate & Lantern Staircase
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.8, 4.2, 6), mat);
      ridge.position.y = 2.1;
      const redMat = new THREE.MeshStandardMaterial({ color: '#cf343c', roughness: 0.42 });
      for (const sz of [-1.8, 1.8]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.38, 5.6, 8), redMat);
        p.position.set(0, 6.8, sz);
        g.add(p);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.65, 5.8), redMat);
      top.position.y = 9.5;
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.1, 6), goldMat);
      cord.position.set(0, 8.95, 0);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.65, 10, 8), warmGlow);
      lantern.position.set(0, 8.15, 0);
      g.add(ridge, top, cord, lantern);
    }
  } else if (style === 'crystal') {
    if (v === 0) {
      const mono = new THREE.Mesh(new THREE.OctahedronGeometry(3.9, 0), new THREE.MeshStandardMaterial({ color: '#9a72ff', emissive: '#5424bf', emissiveIntensity: 0.6, roughness: 0.16 }));
      mono.scale.set(0.58, 2.5, 0.58);
      mono.position.y = 6.2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(4.8, 0.16, 6, 28), goldMat);
      ring.rotation.x = 1.15;
      ring.position.y = 6.4;
      spinners.push({ mesh: ring, axis: 'z', speed: 0.85 });
      bobbers.push({ mesh: mono, baseY: 6.2, amp: 0.6, speed: 1.2 });
      g.add(mono, ring);
    } else if (v === 1) {
      const portal = new THREE.Mesh(new THREE.TorusGeometry(5.2, 0.42, 8, 30), goldMat);
      portal.rotation.y = Math.PI / 2;
      portal.position.y = 6.2;
      const veil = new THREE.Mesh(
        new THREE.CircleGeometry(4.7, 24),
        new THREE.MeshBasicMaterial({ color: '#9e6bff', transparent: true, opacity: 0.35, side: THREE.DoubleSide })
      );
      veil.rotation.y = Math.PI / 2;
      veil.position.y = 6.2;
      spinners.push({ mesh: portal, axis: 'x', speed: 0.45 });
      g.add(portal, veil);
    } else if (v === 2) {
      // Shattered Ringed Asteroid Cluster Floating Over Horizon
      const core = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), mat);
      core.position.y = 7.4;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(5.4, 0.25, 6, 24), accentGlow);
      ring.rotation.x = 1.3;
      ring.position.y = 7.4;
      spinners.push({ mesh: core, axis: 'y', speed: 0.35 });
      bobbers.push({ mesh: g, baseY: 0, amp: 0.55, speed: 1.0 });
      g.add(core, ring);
    } else if (v === 3) {
      // Celestial Brass Telescope Citadel
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.0, 4.4, 5.2, 8), mat);
      base.position.y = 2.6;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.8, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
      dome.position.y = 5.2;
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 5.8, 10), goldMat);
      tube.rotation.z = -0.65;
      tube.position.set(1.8, 8.2, 0);
      g.add(base, dome, tube);
    } else {
      // Twin-Helix Starlight Obelisks
      for (const sz of [-2.4, 2.4]) {
        const ob = new THREE.Mesh(new THREE.OctahedronGeometry(2.1, 0), accentGlow);
        ob.scale.set(0.55, 3.2, 0.55);
        ob.position.set(0, 6.4, sz);
        g.add(ob);
      }
      const arc = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.14, 6, 20), warmGlow);
      arc.position.y = 8.8;
      spinners.push({ mesh: arc, axis: 'y', speed: 1.2 });
      g.add(arc);
    }
  } else if (style === 'coral') {
    if (v === 0) {
      const marble = new THREE.MeshStandardMaterial({ color: '#9be0eb', roughness: 0.4 });
      for (const sz of [-2.8, 2.8]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 8.6, 10), marble);
        col.position.set(0, 4.3, sz);
        g.add(col);
      }
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 7.6), marble);
      lintel.position.y = 8.9;
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12), new THREE.MeshBasicMaterial({ color: '#d6ffff' }));
      pearl.position.y = 5.4;
      bobbers.push({ mesh: pearl, baseY: 5.4, amp: 0.5, speed: 1.5 });
      g.add(lintel, pearl);
    } else if (v === 1) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(4.2, 10.6, 6), mat);
      spire.position.y = 5.3;
      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(2.8, 0.28, 8, 20), new THREE.MeshBasicMaterial({ color: '#ff78b8' }));
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.y = 7.4;
      g.add(spire, glowRing);
    } else if (v === 2) {
      // Sunken Atlantean Crystal Dome Sanctuary
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.8, 3.2, 10), mat);
      plinth.position.y = 1.6;
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(3.8, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: '#78fff5', transparent: true, opacity: 0.45 })
      );
      dome.position.y = 3.2;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), warmGlow);
      core.position.y = 5.0;
      g.add(plinth, dome, core);
    } else if (v === 3) {
      // Giant Bioluminescent Reef Whale Silhouette Gliding in the Deep
      const whale = new THREE.Group();
      whale.position.y = 8.4;
      const body = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 10), new THREE.MeshStandardMaterial({ color: '#2b7a9e', emissive: '#104666', emissiveIntensity: 0.55 }));
      body.scale.set(0.9, 0.8, 2.8);
      const tail = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.3, 1.4), accentGlow);
      tail.position.set(0, 0.2, 5.6);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.25, 1.4), accentGlow);
      fin.position.set(0, -0.5, -0.8);
      bobbers.push({ mesh: whale, baseY: 8.4, amp: 0.75, speed: 0.85 });
      whale.add(body, tail, fin);
      g.add(whale);
    } else {
      // Towering Coral-Crown Sea Arch (grounded on twin reef-rock piers)
      for (const sz of [-4.5, 4.5]) {
        const pier = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.85, 2.8, 7), mat);
        pier.position.set(0, 1.4, sz);
        g.add(pier);
      }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(4.5, 1.2, 7, 16, Math.PI), mat);
      arch.rotation.y = Math.PI / 2;
      arch.position.y = 2.2;
      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), new THREE.MeshBasicMaterial({ color: '#ff8ec8' }));
      crown.position.y = 8.4;
      g.add(arch, crown);
    }
  } else if (style === 'clockwork') {
    if (v === 0) {
      // Grounded Victorian Clockwork Gantry supporting interlocking giant gearwheels
      const towerA = new THREE.Mesh(new THREE.BoxGeometry(1.7, 7.2, 2.2), mat);
      towerA.position.set(-0.9, 3.6, -1.8);
      const axleA = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.5, 10), goldMat);
      axleA.rotation.z = Math.PI / 2;
      axleA.position.set(-0.2, 6.8, -1.8);
      const towerB = new THREE.Mesh(new THREE.BoxGeometry(1.3, 10.9, 1.5), mat);
      towerB.position.set(-0.5, 5.45, 3.0);
      const axleB = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.6, 10), goldMat);
      axleB.rotation.z = Math.PI / 2;
      axleB.position.set(0.15, 10.6, 3.0);
      const wheelA = new THREE.Group();
      wheelA.position.set(0, 6.8, -1.8);
      const rimA = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.42, 8, 24), goldMat);
      const spokeA = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.48, 0.28), goldMat);
      const spokeB = new THREE.Mesh(new THREE.BoxGeometry(0.48, 8.2, 0.28), goldMat);
      wheelA.add(rimA, spokeA, spokeB);
      wheelA.rotation.y = Math.PI / 2;
      const wheelB = new THREE.Group();
      wheelB.position.set(0.6, 10.6, 3.0);
      const rimB = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.34, 8, 18), new THREE.MeshStandardMaterial({ color: '#5ce6d6', metalness: 0.75, roughness: 0.25 }));
      const spC = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.36, 0.22), goldMat);
      wheelB.add(rimB, spC);
      wheelB.rotation.y = Math.PI / 2;
      spinners.push({ mesh: wheelA, axis: 'x', speed: 0.38 });
      spinners.push({ mesh: wheelB, axis: 'x', speed: -0.62 });
      g.add(towerA, axleA, towerB, axleB, wheelA, wheelB);
    } else if (v === 1) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(3.2, 10.2, 3.2), mat);
      tower.position.y = 5.1;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.5, 4.2, 4), goldMat);
      spire.rotation.y = Math.PI / 4;
      spire.position.y = 12.2;
      const dial = new THREE.Mesh(new THREE.CircleGeometry(1.3, 20), warmGlow);
      dial.rotation.y = Math.PI / 2;
      dial.position.set(1.65, 8.2, 0);
      g.add(tower, spire, dial);
    } else if (v === 2) {
      // Grand Victorian Steam Foundry with Arched Glass Roof & Smokestacks
      const hall = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.2, 7.2), mat);
      hall.position.y = 2.6;
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 7.2, 12, 1, false, 0, Math.PI), goldMat);
      roof.rotation.z = Math.PI / 2;
      roof.rotation.y = Math.PI / 2;
      roof.position.y = 5.2;
      const win = new THREE.Mesh(new THREE.BoxGeometry(4.55, 1.8, 5.2), warmGlow);
      win.position.y = 2.8;
      for (const sz of [-2.4, 2.4]) {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.72, 6.4, 8), mat);
        stack.position.set(-1.2, 7.8, sz);
        g.add(stack);
      }
      g.add(hall, roof, win);
    } else if (v === 3) {
      // Rotating Brass Orrery Observatory Dome
      const base = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.6, 5.2, 10), mat);
      base.position.y = 2.6;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(3.4, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
      dome.position.y = 5.2;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.16, 6, 24), warmGlow);
      ring.rotation.x = 1.2;
      ring.position.y = 8.4;
      spinners.push({ mesh: ring, axis: 'y', speed: 0.75 });
      g.add(base, dome, ring);
    } else {
      // Iron Filigree Viaduct Bridge Span (deep foundation piers stay rooted on steep slopes!)
      for (const sz of [-3.6, 3.6]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, 12.6, 1.6), mat);
        pier.position.set(0, 2.3, sz);
        g.add(pier);
      }
      const span = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.45, 6, 16, Math.PI), goldMat);
      span.rotation.y = Math.PI / 2;
      span.position.y = 5.6;
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 9.6), goldMat);
      top.position.y = 9.0;
      g.add(span, top);
    }
  } else {
    // Aurora Alpine: 5 distinct northern wonders!
    if (v === 0) {
      const p1 = new THREE.Mesh(new THREE.ConeGeometry(6.4, 11.4, 5), mat);
      p1.position.y = 5.7;
      const cap1 = new THREE.Mesh(new THREE.ConeGeometry(2.5, 4.4, 5), new THREE.MeshStandardMaterial({ color: '#fff0eb', roughness: 0.72 }));
      cap1.position.y = 9.25;
      const p2 = new THREE.Mesh(new THREE.ConeGeometry(4.2, 7.6, 5), mat);
      p2.position.set(2.4, 3.8, 2.2);
      const cap2 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 2.9, 5), new THREE.MeshStandardMaterial({ color: '#ffe6e0', roughness: 0.72 }));
      cap2.position.set(2.4, 6.2, 2.2);
      g.add(p1, cap1, p2, cap2);
    } else if (v === 1) {
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 6.2, 6.4, 6), mat);
      ridge.position.y = 3.2;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
      dome.position.y = 6.4;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.9, 1.4), warmGlow);
      win.position.set(2.1, 6.2, 0);
      g.add(ridge, dome, win);
    } else if (v === 2) {
      const spire = new THREE.Mesh(
        new THREE.OctahedronGeometry(3.2, 0),
        new THREE.MeshStandardMaterial({ color: '#9cf6ff', emissive: '#228fa8', emissiveIntensity: 0.5, roughness: 0.14 })
      );
      spire.scale.set(0.75, 3.0, 0.75);
      spire.position.y = 5.4;
      g.add(spire);
    } else if (v === 3) {
      // Snow-Capped Alpine Stone Railway Viaduct Bridge (deep foundation piers stay rooted on steep slopes!)
      const stone = new THREE.MeshStandardMaterial({ color: '#788ca8', roughness: 0.78 });
      for (const sz of [-3.6, 0, 3.6]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(2.0, 10.8, 1.4), stone);
        pier.position.set(0, 1.4, sz);
        g.add(pier);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.0, 9.6), stone);
      deck.position.y = 7.0;
      const snow = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.36, 9.7), new THREE.MeshStandardMaterial({ color: '#f5fbff', roughness: 0.75 }));
      snow.position.y = 7.65;
      g.add(deck, snow);
    } else {
      // Northern Fortress Spire Castle on Snow Cliff
      const cliff = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 5.8, 4.6, 6), mat);
      cliff.position.y = 2.3;
      const keep = new THREE.Mesh(new THREE.BoxGeometry(3.2, 4.6, 3.6), new THREE.MeshStandardMaterial({ color: '#94a7c2', roughness: 0.65 }));
      keep.position.y = 6.6;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 3.4, 4), new THREE.MeshStandardMaterial({ color: '#2b4a78', roughness: 0.55 }));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 10.6;
      const win = new THREE.Mesh(new THREE.BoxGeometry(3.35, 1.1, 1.6), warmGlow);
      win.position.y = 6.8;
      g.add(cliff, keep, roof, win);
    }
  }

  g.userData.spinners = spinners;
  g.userData.bobbers = bobbers;
  return g;
}

/** Graceful living sky details gliding through the upper scene (soaring birds, sky lanterns, fireflies, shooting stars!) */
function createAmbientLife(biome) {
  const g = new THREE.Group();
  const actors = [];
  const w = biome.weather || 'snow';
  const col =
    w === 'lanterns' || w === 'petals' ? '#ffd980'
      : w === 'fireflies' ? '#7dffb8'
      : w === 'bubbles' ? '#9cf6ff'
      : w === 'stars' ? '#fff0a8'
      : w === 'embers' ? '#ff8538'
      : '#fffaf0';
  const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide });

  for (let i = 0; i < 12; i++) {
    const actor = new THREE.Group();
    if (w === 'snow' || w === 'dust' || w === 'mist' || w === 'leaves' || w === 'spray') {
      // Soaring graceful low-poly sky bird silhouette
      const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.24), mat);
      wingL.position.x = -0.32;
      wingL.rotation.z = 0.28;
      const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.65, 0.24), mat);
      wingR.position.x = 0.32;
      wingR.rotation.z = -0.28;
      actor.add(wingL, wingR);
    } else if (w === 'lanterns' || w === 'petals') {
      // Rising glowing warm sky lantern!
      const box = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.14, 0.42, 8), mat);
      actor.add(box);
    } else {
      // Glowing firefly / star wisp / ocean shimmer
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), mat);
      actor.add(orb);
    }
    actor.position.set(-4 - (i % 6) * 5.2, 3.2 + (i % 5) * 1.9, -28 + i * 6.5);
    g.add(actor);
    actors.push({
      mesh: actor,
      baseY: actor.position.y,
      phase: i * 1.15,
      driftSpeed: w === 'stars' ? 4.8 : 1.35 + (i % 3) * 0.4,
    });
  }
  g.userData.actors = actors;
  return g;
}

function createChestMesh(isLantern = false) {
  const g = new THREE.Group();
  if (isLantern) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 1.12, 8), new THREE.MeshStandardMaterial({ color: '#473422', metalness: 0.4 }));
    post.position.y = 0.56;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.06), new THREE.MeshStandardMaterial({ color: '#e6bd64', metalness: 0.85 }));
    arm.position.set(0.14, 1.12, 0);
    const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshStandardMaterial({ color: '#9effcc', emissive: '#2be08c', emissiveIntensity: 1.0 }));
    glow.position.set(0.28, 0.96, 0);
    g.add(post, arm, glow);
    return g;
  }
  const wood = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.44), new THREE.MeshStandardMaterial({ color: '#8f4d1d', roughness: 0.52 }));
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.62, 12, 1, false, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#7a3f15', roughness: 0.52 }));
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 0.18;
  const gold = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.12, 0.48), new THREE.MeshStandardMaterial({ color: '#ffd95e', metalness: 0.88, roughness: 0.18, emissive: '#754e00', emissiveIntensity: 0.45 }));
  gold.position.y = 0.12;
  g.add(wood, lid, gold);
  return g;
}

const TRACK_Z_MIN = -250;
const TRACK_Z_MAX = 185;
const TRACK_Z_SPAN = TRACK_Z_MAX - TRACK_Z_MIN;

const GROUND_Z_MIN = -260;
const GROUND_Z_MAX = 160;
const GROUND_Z_SPAN = GROUND_Z_MAX - GROUND_Z_MIN;
const GROUND_Z_STEP = 2.5;
const GROUND_NZ = Math.round(GROUND_Z_SPAN / GROUND_Z_STEP);
const GROUND_X_HALF = 360;
const GROUND_REPEAT_X = 30;
const GROUND_REPEAT_Z = 18;

const GROUND_X_STOPS = [
  -360, -240, -185, -150, -125, -106, -90, -76, -64, -54, -45, -37, -30, -24, -19, -15, -11.5, -8.5, -6.2, -4.4, -3.0, -1.6,
  0,
  1.6, 3.0, 4.4, 6.2, 8.5, 11.5, 15.5, 20, 26, 35, 48, 68, 96, 135, 190, 265, 360,
];
const BIOME_TRANS_LEN = 38;

function createDeformableGroundGeometry() {
  const nx = GROUND_X_STOPS.length;
  const nz = GROUND_NZ + 1;
  const positions = new Float32Array(nx * nz * 3);
  const colors = new Float32Array(nx * nz * 3);
  const uvs = new Float32Array(nx * nz * 2);
  const indices = [];
  let pIdx = 0;
  let cIdx = 0;
  let uIdx = 0;
  for (let iz = 0; iz < nz; iz++) {
    const z = GROUND_Z_MIN + iz * GROUND_Z_STEP;
    const tz = iz / GROUND_NZ;
    const v = 1 - tz;
    for (let ix = 0; ix < nx; ix++) {
      const x = GROUND_X_STOPS[ix];
      positions[pIdx++] = x;
      positions[pIdx++] = 0;
      positions[pIdx++] = z;
      colors[cIdx++] = 1;
      colors[cIdx++] = 1;
      colors[cIdx++] = 1;
      uvs[uIdx++] = (x + GROUND_X_HALF) / (GROUND_X_HALF * 2);
      uvs[uIdx++] = v;
    }
  }
  for (let iz = 0; iz < nz - 1; iz++) {
    for (let ix = 0; ix < nx - 1; ix++) {
      const i00 = iz * nx + ix;
      const i10 = i00 + 1;
      const i01 = i00 + nx;
      const i11 = i01 + 1;
      indices.push(i00, i01, i10, i10, i01, i11);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const RIBBON_Z_STEP = 1.25; // Exact 1/2 of GROUND_Z_STEP (2.5) so track embankment & terrain phase-lock 2:1 to Earth!
const RIBBON_NZ = Math.round(TRACK_Z_SPAN / RIBBON_Z_STEP);
function createStripMesh(xOffsets, mat) {
  const cols = xOffsets.length;
  const rows = RIBBON_NZ + 1;
  const positions = new Float32Array(rows * cols * 3);
  const indices = [];
  for (let iz = 0; iz < rows; iz++) {
    const z = TRACK_Z_MIN + iz * RIBBON_Z_STEP;
    for (let ic = 0; ic < cols; ic++) {
      const idx = (iz * cols + ic) * 3;
      positions[idx] = xOffsets[ic];
      positions[idx + 1] = 0;
      positions[idx + 2] = z;
    }
  }
  for (let iz = 0; iz < RIBBON_NZ; iz++) {
    for (let ic = 0; ic < cols - 1; ic++) {
      const i00 = iz * cols + ic;
      const i10 = i00 + 1;
      const i01 = i00 + cols;
      const i11 = i01 + 1;
      indices.push(i00, i01, i10, i10, i01, i11);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.userData.xOffsets = xOffsets;
  return mesh;
}

function createDynamicTrackRibbon() {
  const g = new THREE.Group();
  const ballastMat = new THREE.MeshStandardMaterial({ color: '#3b3330', roughness: 0.92, side: THREE.DoubleSide });
  const railMat = new THREE.MeshStandardMaterial({ color: '#e6effa', roughness: 0.18, metalness: 0.94, side: THREE.DoubleSide });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#c49844', roughness: 0.35, metalness: 0.78, side: THREE.DoubleSide });
  const ballast = createStripMesh([-2.85, -1.18, 1.18, 2.85], ballastMat);
  const railL = createStripMesh([-0.58, -0.46], railMat);
  const railR = createStripMesh([0.46, 0.58], railMat);
  const curbL = createStripMesh([-1.21, -1.11], curbMat);
  const curbR = createStripMesh([1.11, 1.21], curbMat);
  g.add(ballast, railL, railR, curbL, curbR);
  g.userData = { ballast, railL, railR, curbL, curbR };
  return g;
}

export class RailStage {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.localClippingEnabled = true;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog('#131d2e', 65, 225);

    this.camera = new THREE.PerspectiveCamera(42, 1, 0.1, 420);
    this.curCamPos = new THREE.Vector3(8.0, 5.6, 7.6);
    this.targetCamPos = this.curCamPos.clone();
    this.curLookAt = new THREE.Vector3(0, 0.85, -2.5);
    this.targetLookAt = this.curLookAt.clone();
    this.cameraMode = 'rolling';
    this.curViewOffsetY = 0;
    this.targetViewOffsetY = 0;
    this._viewOffsetInit = false;

    this.hemiLight = new THREE.HemisphereLight('#c8e4ff', '#324866', 1.15);
    this.scene.add(this.hemiLight);
    this.dirLight = new THREE.DirectionalLight('#ffe8d4', 2.2);
    this.dirLight.position.set(10, 16, 9);
    this.scene.add(this.dirLight);
    this.rimLight = new THREE.DirectionalLight('#66f2d8', 0.85);
    this.rimLight.position.set(-12, 7, -10);
    this.scene.add(this.rimLight);

    // Painterly 3D Atmospheric Sky Dome + Secondary Crossfade Dome (expanded to R = 275/268 to enclose R = 224 celestials!)
    this.skyTex = null;
    this.skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
    this.skyDome = new THREE.Mesh(new THREE.SphereGeometry(275, 32, 20), this.skyMat);
    this.scene.add(this.skyDome);

    this.skyFadeTex = null;
    this.skyFadeMat = new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      fog: false,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    });
    this.skyFadeDome = new THREE.Mesh(new THREE.SphereGeometry(268, 32, 20), this.skyFadeMat);
    this.skyFadeDome.visible = false;
    this.scene.add(this.skyFadeDome);
    this.skyFadeProgress = 1;

    // Celestial Horizon Wonders (Aurora Curtains, Setting Sun, Harvest Moon, Ringed Planet, Eclipse, Orrery!)
    this.celestialGroup = new THREE.Group();
    this.scene.add(this.celestialGroup);
    this.celestialActors = { spinners: [], bobbers: [] };
    this.celestialOffsetY = 0;
    this.celestialTransPhase = 'idle'; // 'idle' | 'out' | 'in'
    this.pendingCelestialBiome = null;
    this.worldHeadingYaw = 0;
    this.celestialYawOffset = 0;
    this.horizonScale = 1.0;

    // True 360° Continuous Dual-Ridge Atmospheric Panorama Ring (+ Smooth Crossfade Layer!)
    this.panoramaGroup = new THREE.Group();
    this.scene.add(this.panoramaGroup);
    this.panoramaFadeGroup = new THREE.Group();
    this.panoramaFadeGroup.visible = false;
    this.scene.add(this.panoramaFadeGroup);
    this.panoramaFadeProgress = 1;

    // Living Ambient Sky Actors (Soaring Birds, Sky Lanterns, Fireflies, Shooting Stars!)
    this.ambientGroup = new THREE.Group();
    this.scene.add(this.ambientGroup);
    this.ambientActors = [];

    // Single persistent locomotive headlight PointLight (zero runtime shader recompilation!)
    this.headlight = new THREE.PointLight('#ffe099', 2.4, 16);
    this.headlight.position.set(0, 1.4, -2.4);
    this.scene.add(this.headlight);

    // Rigid World Pivot Frame: rotates & translates ALL ground, rails, ties, poles, props,
    // terrains, arches, passages & Y-junction forks together as ONE physically rigid 3D world!
    this.worldPivot = new THREE.Group();
    this.scene.add(this.worldPivot);

    // Deformable 3D Relief Ground Mesh with Spatial Biome Frontier Shader (1 draw call, zero whole-ground morph/flash!)
    this.groundTex = null;
    this.groundNextTex = null;
    this.groundShaderUniforms = {
      uNextMap: { value: null },
      uHasNextTex: { value: 0.0 },
      uFrontierZ: { value: -9999.0 },
      uTransLen: { value: BIOME_TRANS_LEN },
      uHasForkWarp: { value: 0.0 },
      uWarpFrontierZ: { value: -9999.0 },
      uWarpPx: { value: 0.0 },
      uWarpPz: { value: 0.0 },
      uWarpCy: { value: 1.0 },
      uWarpSy: { value: 0.0 },
      uWarpScrollOff: { value: 0.0 },
      uWarpOldScrollZ: { value: 0.0 },
    };
    this.groundMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.86,
      metalness: 0.08,
      vertexColors: true,
    });
    this.groundMat.onBeforeCompile = (shader) => {
      shader.uniforms.uNextMap = this.groundShaderUniforms.uNextMap;
      shader.uniforms.uHasNextTex = this.groundShaderUniforms.uHasNextTex;
      shader.uniforms.uFrontierZ = this.groundShaderUniforms.uFrontierZ;
      shader.uniforms.uTransLen = this.groundShaderUniforms.uTransLen;
      shader.uniforms.uHasForkWarp = this.groundShaderUniforms.uHasForkWarp;
      shader.uniforms.uWarpFrontierZ = this.groundShaderUniforms.uWarpFrontierZ;
      shader.uniforms.uWarpPx = this.groundShaderUniforms.uWarpPx;
      shader.uniforms.uWarpPz = this.groundShaderUniforms.uWarpPz;
      shader.uniforms.uWarpCy = this.groundShaderUniforms.uWarpCy;
      shader.uniforms.uWarpSy = this.groundShaderUniforms.uWarpSy;
      shader.uniforms.uWarpScrollOff = this.groundShaderUniforms.uWarpScrollOff;
      shader.uniforms.uWarpOldScrollZ = this.groundShaderUniforms.uWarpOldScrollZ;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGroundLocalXZ;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGroundLocalXZ = position.xz;');
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform sampler2D uNextMap;
          uniform float uHasNextTex;
          uniform float uFrontierZ;
          uniform float uTransLen;
          uniform float uHasForkWarp;
          uniform float uWarpFrontierZ;
          uniform float uWarpPx;
          uniform float uWarpPz;
          uniform float uWarpCy;
          uniform float uWarpSy;
          uniform float uWarpScrollOff;
          uniform float uWarpOldScrollZ;
          varying vec2 vGroundLocalXZ;`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
          #ifdef USE_MAP
          vec2 gUvOld = vMapUv;
          float gWarpNew = 1.0;
          if (uHasForkWarp > 0.5) {
            float dxW = vGroundLocalXZ.x - uWarpPx;
            float dzW = vGroundLocalXZ.y + uWarpScrollOff - uWarpPz;
            float lx = dxW * uWarpCy - dzW * uWarpSy;
            float lz = dxW * uWarpSy + dzW * uWarpCy;
            gUvOld = vec2(
              (lx + ${GROUND_X_HALF.toFixed(1)}) * ${(GROUND_REPEAT_X / (GROUND_X_HALF * 2)).toFixed(8)},
              (1.0 - (lz - uWarpOldScrollZ - (${GROUND_Z_MIN.toFixed(1)})) / ${GROUND_Z_SPAN.toFixed(1)}) * ${GROUND_REPEAT_Z.toFixed(1)}
            );
            gWarpNew = 1.0 - smoothstep(uWarpFrontierZ - 54.0, uWarpFrontierZ, vGroundLocalXZ.y);
            vec4 oldBaseTexel = texture2D(map, gUvOld);
            diffuseColor.rgb = mix(oldBaseTexel.rgb, diffuseColor.rgb, gWarpNew);
          }
          if (uHasNextTex > 0.5) {
            float bMix = 1.0 - smoothstep(uFrontierZ - uTransLen, uFrontierZ, vGroundLocalXZ.y);
            vec3 nextRgb = texture2D(uNextMap, vMapUv).rgb;
            if (uHasForkWarp > 0.5) {
              vec3 oldNextRgb = texture2D(uNextMap, gUvOld).rgb;
              nextRgb = mix(oldNextRgb, nextRgb, gWarpNew);
            }
            diffuseColor.rgb = mix(diffuseColor.rgb, nextRgb, bMix);
          }
          #endif`
        );
    };
    this.groundGeo = createDeformableGroundGeometry();
    this.groundMesh = new THREE.Mesh(this.groundGeo, this.groundMat);
    this.worldPivot.add(this.groundMesh);
    this._lastGroundGridIdx = null;
    this._lastRibbonGridIdx = null;
    this.groundFadeProgress = 1;
    this.baseBiome = null;
    this.nextBiome = null;
    this.queuedBiome = null;
    this.biomeFrontierS = -99999;
    this.baseReliefColors = { cliff: new THREE.Color('#6b6258'), highland: new THREE.Color('#4c7a52'), peak: new THREE.Color('#eef5fa') };
    this.nextReliefColors = { cliff: new THREE.Color('#6b6258'), highland: new THREE.Color('#4c7a52'), peak: new THREE.Color('#eef5fa') };
    this.postForkWarp = null;
    this.terrainDirty = true;

    // Outer 360° horizon floor skirt beneath the panorama ring base (guarantees zero void gap at any aspect/train length!)
    this.groundSkirtMat = new THREE.MeshStandardMaterial({
      color: '#284038',
      roughness: 0.92,
      metalness: 0.04,
    });
    this.groundSkirtMesh = new THREE.Mesh(new THREE.RingGeometry(155, 290, 48), this.groundSkirtMat);
    this.groundSkirtMesh.rotation.x = -Math.PI / 2;
    this.groundSkirtMesh.position.set(0, -0.05, 0);
    this.scene.add(this.groundSkirtMesh);

    // Dynamic 3D Elevated/Sloped Track Ribbon (active during all rolling & elevation profiles!)
    this.dynamicTrackGroup = createDynamicTrackRibbon();
    this.worldPivot.add(this.dynamicTrackGroup);

    // Flat Y-Junction Approach Track (swapped in cleanly ONLY while forkGroup is active!)
    this.mainTrackGroup = new THREE.Group();
    const ballast = new THREE.Mesh(
      new THREE.BoxGeometry(2.34, 0.05, 300),
      new THREE.MeshStandardMaterial({ color: '#3b3330', roughness: 0.92 })
    );
    ballast.position.set(0, 0.025, 0);
    this.mainTrackGroup.add(ballast);

    const railEdgeMat = new THREE.MeshStandardMaterial({ color: '#c49844', roughness: 0.35, metalness: 0.78 });
    for (const bx of [-1.16, 1.16]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 300), railEdgeMat);
      curb.position.set(bx, 0.04, 0);
      this.mainTrackGroup.add(curb);
    }

    const railMat = new THREE.MeshStandardMaterial({ color: '#e6effa', roughness: 0.18, metalness: 0.94 });
    for (const x of [-0.52, 0.52]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.1, 300), railMat);
      rail.position.set(x, 0.07, 0);
      this.mainTrackGroup.add(rail);
    }
    this.mainTrackGroup.position.set(0, 0, -5);
    this.mainTrackGroup.visible = false;
    this.worldPivot.add(this.mainTrackGroup);

    this.worldScrollZ = 0;
    this.elevBlend = 1;
    this.trackElevBlend = 1;
    this.curveBlend = 1;
    this.curTrainElevY = 0;
    this.curTrainCurveX = 0;
    this._normCounter = 0;
    this.curCliffColor = new THREE.Color('#6b6258');
    this.curHighlandColor = new THREE.Color('#4c7a52');
    this.curPeakColor = new THREE.Color('#eef5fa');
    this.targetCliffColor = new THREE.Color('#6b6258');
    this.targetHighlandColor = new THREE.Color('#4c7a52');
    this.targetPeakColor = new THREE.Color('#eef5fa');

    this.tieMat = new THREE.MeshStandardMaterial({ color: '#5c3c24', roughness: 0.82 });
    this.tiesGroup = new THREE.Group();
    this.worldPivot.add(this.tiesGroup);
    this.ties = [];
    for (let i = 0; i < 155; i++) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.06, 0.24), this.tieMat);
      tie.rotation.order = 'YXZ';
      tie.position.set(0, 0.045, 92 - i * 1.4);
      this.tiesGroup.add(tie);
      this.ties.push(tie);
    }

    // Trackside glowing brass signal/lantern poles along the far rail side (never blocks foreground train!)
    this.polesGroup = new THREE.Group();
    this.worldPivot.add(this.polesGroup);
    this.poles = [];
    for (let i = 0; i < 16; i++) {
      const pole = createSignalPole();
      pole.position.set(-2.35, 0, 82 - i * 12);
      pole.rotation.y = Math.PI;
      this.polesGroup.add(pole);
      this.poles.push(pole);
    }

    // Mid-far monumental landmarks (parented inside worldPivot for true 1:1 ground-locked rigid-body physics!)
    this.horizonGroup = new THREE.Group();
    this.worldPivot.add(this.horizonGroup);
    this.horizons = [];
    this.horizonMat = new THREE.MeshStandardMaterial({ color: '#4c6d94', roughness: 0.86 });

    // Biome atmospheric weather particles (160 soft glowing orbs confined clear of camera near-field!)
    const W_COUNT = 160;
    const wPos = new Float32Array(W_COUNT * 3);
    for (let i = 0; i < W_COUNT; i++) {
      wPos[i * 3] = -24 + Math.random() * 28.5;
      wPos[i * 3 + 1] = 0.6 + Math.random() * 12;
      wPos[i * 3 + 2] = -38 + Math.random() * 86;
    }
    this.weatherGeo = new THREE.BufferGeometry();
    this.weatherGeo.setAttribute('position', new THREE.BufferAttribute(wPos, 3));
    this.weatherTex = createSoftParticleTexture();
    this.weatherMat = new THREE.PointsMaterial({
      color: '#ffffff',
      map: this.weatherTex,
      size: 0.42,
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
    });
    this.weatherPoints = new THREE.Points(this.weatherGeo, this.weatherMat);
    this.weatherMode = 'snow';
    this.scene.add(this.weatherPoints);

    this.propGroup = new THREE.Group();
    this.worldPivot.add(this.propGroup);
    this.props = [];
    this.terrainGroup = new THREE.Group();
    this.worldPivot.add(this.terrainGroup);
    this.terrains = [];
    this.archGroup = new THREE.Group();
    this.worldPivot.add(this.archGroup);
    this.arches = [];
    this.passageGroup = new THREE.Group();
    this.worldPivot.add(this.passageGroup);
    this.activePassage = null;
    this.departingPassage = null;
    this.pendingSkyAscent = false;
    this.passageCooldown = 8;
    this.passageKindIdx = 0;
    this.tunnelDepth = 0;
    this.terrainSeedCounter = 1;
    this.propMat = new THREE.MeshStandardMaterial({ color: '#1f5e4e', roughness: 0.76 });
    this.biomeMatCache = new Map();
    this.currentBiomeId = '';
    this.currentVariantKey = '';
    this.targetBiome = null;
    this.targetRealmKey = '';
    this.targetFogColor = new THREE.Color('#131d2e');
    this.targetGroundSkirtColor = new THREE.Color('#284038');
    this.targetHemiSky = new THREE.Color('#c8e4ff');
    this.targetHemiGround = new THREE.Color('#324866');
    this.targetDirColor = new THREE.Color('#ffe8d4');
    this.targetRimColor = new THREE.Color('#66f2d8');
    this.targetWeatherColor = new THREE.Color('#f4f9ff');
    this.targetGroundMetal = 0.08;
    this.targetGroundRough = 0.86;
    this.propSeedCounter = 1;
    this.horizonSeedCounter = 1;
    this.feverActive = false;

    // Train Assembly
    this.trainGroup = new THREE.Group();
    this.scene.add(this.trainGroup);
    this.locoId = 'crimson';
    this.loco = createLocomotiveMesh('crimson');
    this.loco.rotation.order = 'YXZ';
    this.trainGroup.add(this.loco);
    this.carMeshes = [];

    // Active entities
    this.gateMesh = null;
    this.gateZ = -28;
    this.enemyType = 'gate';
    this.forkGroup = null;
    this.forkZ = -24;
    this.forkArcS = 0;
    this.forkInTurn = false;
    this.forkTurnSide = 0; // -1 left, +1 right, 0 deciding
    this.forkTurnProgress = 0;
    this.forkLocoX = 0;
    this.forkYaw = 0;
    this.pickups = [];
    this.projectiles = [];
    this.beams = [];
    this.shockRings = [];
    this.fxSprites = [];
    this.debris = [];
    this.steamPuffs = [];
    this.starFlareTex = createStarFlareTexture();
    this.softGlowTex = createSoftParticleTexture();
    this.steamTimer = 0;
    this.animClock = 0;
    this.shake = 0;
    this.gateShake = 0;
    this.reducedMotion = false;
    this.trainRecoilZ = 0;
    this.trainRecoilVel = 0;
    this.trainCompress = 0;
    this.locoPitch = 0;
    this.draggedCarIdx = -1;
    this.safeTopFrac = 0.14;
    this.safeBotFrac = 0.82;

    // Shared FX geometries & material cache (ZERO per-shot GPU buffer/shader churn at 24 cars × 3× speed!)
    this.steamGeo = new THREE.SphereGeometry(0.19, 7, 5);
    this.debrisGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    this.projShellGeo = new THREE.SphereGeometry(0.16, 8, 6);
    this.projPolyGeo = new THREE.DodecahedronGeometry(0.24, 0);
    this.ringFxGeo = new THREE.TorusGeometry(0.45, 0.06, 7, 18);
    this.flashFxGeo = new THREE.SphereGeometry(0.24, 8, 6);
    this.fxGeos = {
      mortarBody: new THREE.CylinderGeometry(0.11, 0.13, 0.72, 7),
      mortarTip: new THREE.ConeGeometry(0.13, 0.28, 7),
      mortarFlame: new THREE.ConeGeometry(0.14, 0.56, 6),
      shellTip: new THREE.SphereGeometry(0.15, 8, 6),
      shellTail: new THREE.ConeGeometry(0.14, 0.95, 7),
      frostGem: new THREE.OctahedronGeometry(0.28, 0),
      frostHalo: new THREE.TorusGeometry(0.38, 0.04, 6, 14),
      vortexHole: new THREE.SphereGeometry(0.34, 10, 8),
      vortexDisk: new THREE.TorusGeometry(0.58, 0.08, 7, 18),
      vortexHalo: new THREE.TorusGeometry(0.72, 0.04, 6, 16),
      jackpotCoin: new THREE.CylinderGeometry(0.42, 0.42, 0.12, 14),
      jackpotHalo: new THREE.TorusGeometry(0.54, 0.045, 6, 16),
      slashArc: new THREE.TorusGeometry(0.68, 0.1, 6, 14, Math.PI * 0.85),
      slashInner: new THREE.TorusGeometry(0.54, 0.05, 6, 14, Math.PI * 0.75),
      echoPrism: new THREE.OctahedronGeometry(0.24, 0),
      echoRing: new THREE.TorusGeometry(0.36, 0.04, 6, 14),
      boulderRock: new THREE.DodecahedronGeometry(0.3, 0),
      boulderAura: new THREE.SphereGeometry(0.38, 8, 6),
      magmaRock: new THREE.DodecahedronGeometry(0.34, 0),
      magmaAura: new THREE.SphereGeometry(0.44, 8, 6),
      bombBody: new THREE.SphereGeometry(0.24, 8, 6),
      bombRing: new THREE.TorusGeometry(0.28, 0.04, 6, 12),
      beamUnitCyl: new THREE.CylinderGeometry(1, 1, 1, 7),
      sonicRing0: new THREE.TorusGeometry(0.46, 0.078, 7, 20),
      sonicRing1: new THREE.TorusGeometry(0.6, 0.064, 7, 20),
      sonicRing2: new THREE.TorusGeometry(0.74, 0.05, 7, 20),
      ringThin: new THREE.TorusGeometry(0.55, 0.034, 7, 24),
      starSpike: new THREE.ConeGeometry(0.11, 0.85, 5),
      shardCrystal: new THREE.OctahedronGeometry(0.17, 0),
      crescentBlade: new THREE.TorusGeometry(0.84, 0.088, 7, 20, Math.PI * 0.92),
      helixRing: new THREE.TorusGeometry(0.42, 0.032, 6, 18),
      pillarUnit: new THREE.CylinderGeometry(0.32, 0.56, 1.0, 10, 1, true),
      shellFin: new THREE.BoxGeometry(0.46, 0.04, 0.34),
      mortarFin: new THREE.BoxGeometry(0.42, 0.04, 0.28),
    };
    this.fxMatCache = new Map();
    this.sharedGeos = new Set([
      this.steamGeo,
      this.debrisGeo,
      this.projShellGeo,
      this.projPolyGeo,
      this.ringFxGeo,
      this.flashFxGeo,
      ...Object.values(this.fxGeos),
    ]);
    this.sharedMats = new Set([this.propMat, this.tieMat, this.horizonMat]);

    this.raycaster = new THREE.Raycaster();
    this.trackPlane = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
    this._ndc = new THREE.Vector2();

    this.applyBiome(1, true);
    this.resize();
  }

  /**
   * Renders crisp 3D studio portraits for all 12 Train Cars and 3 Locomotives
   * using a single offscreen WebGLRenderTarget (zero extra WebGL contexts, zero flicker!).
   */
  generateThumbnails(carIds, locoIds) {
    const W = 320;
    const H = 224;
    const rt = new THREE.WebGLRenderTarget(W, H, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
    });
    const studio = new THREE.Scene();
    studio.add(new THREE.HemisphereLight('#fffaf2', '#6e523a', 2.35));
    const key = new THREE.DirectionalLight('#ffeed6', 2.95);
    key.position.set(5, 8, 6);
    studio.add(key);
    const fill = new THREE.DirectionalLight('#a6d8ff', 1.75);
    fill.position.set(-6, 5, -5);
    studio.add(fill);
    const frontFill = new THREE.DirectionalLight('#ffe4b5', 1.5);
    frontFill.position.set(2, 3, -6);
    studio.add(frontFill);

    // Subtle brass turntable plinth inside studio
    const plinth = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 1.24, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: '#2b241d', metalness: 0.55, roughness: 0.45 })
    );
    plinth.position.y = -0.07;
    const plinthRim = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.035, 8, 28),
      new THREE.MeshStandardMaterial({ color: '#dfaf54', metalness: 0.9, roughness: 0.2 })
    );
    plinthRim.rotation.x = Math.PI / 2;
    plinthRim.position.y = 0.0;
    studio.add(plinth, plinthRim);

    const cam = new THREE.PerspectiveCamera(34, W / H, 0.1, 40);
    const canvas2d = document.createElement('canvas');
    canvas2d.width = W;
    canvas2d.height = H;
    const ctx = canvas2d.getContext('2d');
    const pixels = new Uint8Array(W * H * 4);
    const flipped = new Uint8ClampedArray(W * H * 4);

    const prevTarget = this.renderer.getRenderTarget();
    const prevClearAlpha = this.renderer.getClearAlpha();
    const prevClearColor = new THREE.Color();
    this.renderer.getClearColor(prevClearColor);

    const renderItem = (mesh, isLoco) => {
      studio.add(mesh);
      if (isLoco) {
        mesh.traverse((o) => {
          if (o.userData?.isHeadlightBeam) o.visible = false;
        });
        plinth.scale.set(1.22, 1, 1.22);
        plinthRim.scale.set(1.22, 1.22, 1);
        cam.position.set(3.65, 2.48, -3.55);
        cam.lookAt(0, 0.98, -0.06);
      } else {
        plinth.scale.set(1, 1, 1);
        plinthRim.scale.set(1, 1, 1);
        cam.position.set(2.58, 1.88, -2.52);
        cam.lookAt(0, 0.88, 0);
      }
      this.renderer.setRenderTarget(rt);
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.clear();
      this.renderer.render(studio, cam);
      this.renderer.readRenderTargetPixels(rt, 0, 0, W, H, pixels);
      studio.remove(mesh);
      disposeObject(mesh);

      // Flip Y into 2D canvas
      const rowSize = W * 4;
      for (let y = 0; y < H; y++) {
        const srcOff = (H - 1 - y) * rowSize;
        const dstOff = y * rowSize;
        flipped.set(pixels.subarray(srcOff, srcOff + rowSize), dstOff);
      }
      ctx.putImageData(new ImageData(flipped, W, H), 0, 0);
      return canvas2d.toDataURL('image/png');
    };

    const thumbs = { cars: {}, locos: {} };
    for (const cid of carIds) {
      thumbs.cars[cid] = renderItem(createTrainCarMesh(cid, 1), false);
    }
    for (const lid of locoIds) {
      thumbs.locos[lid] = renderItem(createLocomotiveMesh(lid), true);
    }

    this.renderer.setRenderTarget(prevTarget);
    this.renderer.setClearColor(prevClearColor, prevClearAlpha);
    disposeObject(plinth);
    disposeObject(plinthRim);
    rt.dispose();
    return thumbs;
  }

  setLocomotive(locoId) {
    if (locoId === this.locoId) return;
    this.locoId = locoId;
    this.trainGroup.remove(this.loco);
    disposeObject(this.loco);
    this.loco = createLocomotiveMesh(locoId);
    this.loco.rotation.order = 'YXZ';
    this.trainGroup.add(this.loco);
  }

  setFever(active) {
    this.feverActive = !!active;
    this.headlight.color.set(this.feverActive ? '#ffcf48' : this.locoId === 'bullet' ? '#8ff6ff' : '#ffe099');
    this.headlight.intensity = this.feverActive ? 4.2 : 2.4;
  }

  _getBiomeMats(b, realmKey) {
    let entry = this.biomeMatCache.get(realmKey);
    if (!entry) {
      const propMat = new THREE.MeshStandardMaterial({ color: b.propColor, roughness: 0.76 });
      const horizonMat = new THREE.MeshStandardMaterial({ color: b.horizonColor || b.propColor, roughness: 0.86 });
      this.sharedMats.add(propMat);
      this.sharedMats.add(horizonMat);
      entry = { propMat, horizonMat };
      this.biomeMatCache.set(realmKey, entry);
    }
    return entry;
  }

  _weatherColorFor(weather) {
    return weather === 'embers' ? '#ff6a2b'
      : weather === 'petals' ? '#ffaad0'
      : weather === 'stars' ? '#d9c4ff'
      : weather === 'dust' ? '#f0be84'
      : weather === 'leaves' ? '#a8f078'
      : weather === 'spray' ? '#e6fbff'
      : weather === 'fireflies' ? '#7affc4'
      : weather === 'bubbles' ? '#9cf6ff'
      : weather === 'lanterns' || weather === 'sparks' ? '#ffe08a'
      : '#f4f9ff';
  }

  _getReliefColors(b) {
    const s = b?.propStyle || 'forest';
    if (s === 'cactus') return { cliff: '#b85c3d', highland: '#e09d63', peak: '#fae0b0' };
    if (s === 'oasis') return { cliff: '#ad7a45', highland: '#e6c27a', peak: '#fff0c4' };
    if (s === 'savanna') return { cliff: '#995f3a', highland: '#cf9851', peak: '#f7efe0' };
    if (s === 'pine' || s === 'glacier') return { cliff: '#6b7e96', highland: '#9cb5cf', peak: '#ffffff' };
    if (s === 'emerald') return { cliff: '#2d6e5f', highland: '#42a387', peak: '#a8ffe6' };
    if (s === 'autumn') return { cliff: '#7a4d40', highland: '#d4653b', peak: '#ffd06b' };
    if (s === 'town') return { cliff: '#787166', highland: '#73a362', peak: '#ebf2f7' };
    if (s === 'sakura') return { cliff: '#664a75', highland: '#a86794', peak: '#ffe0f0' };
    if (s === 'spire') return { cliff: '#4a2a2c', highland: '#7a3529', peak: '#ff964f' };
    if (s === 'coast' || s === 'mirror' || s === 'coral') return { cliff: '#5b768a', highland: '#528f7f', peak: '#e6f5fc' };
    if (s === 'clockwork') return { cliff: '#5c493a', highland: '#94744d', peak: '#f5d78c' };
    if (s === 'crystal') return { cliff: '#4a3380', highland: '#7e59c4', peak: '#e8d4ff' };
    if (s === 'metro') return { cliff: '#455475', highland: '#5d7399', peak: '#a3d1fa' };
    if (s === 'cloud') return { cliff: '#a3c2e6', highland: '#e3f0ff', peak: '#ffffff' };
    return { cliff: '#6e6557', highland: '#548c5c', peak: '#e3eff5' };
  }

  _getWaterOverlap(x, z, extraPad = 0.95) {
    for (let i = 0; i < this.terrains.length; i++) {
      const tf = this.terrains[i];
      const wr = tf.userData.waterRadius;
      if (!tf.visible || !wr) continue;
      const r = wr * tf.scale.x + extraPad;
      const tx = tf.userData.baseX ?? tf.position.x;
      const dx = x - tx;
      const dz = z - tf.position.z;
      if (dx * dx + dz * dz < r * r) {
        return { tf, r, dx, dz };
      }
    }
    return null;
  }

  _resolveWaterClearance(prop, seed = 1) {
    const z = prop.position.z;
    const px = prop.userData.baseX ?? prop.position.x;
    const hit = this._getWaterOverlap(px, z, 0.95);
    if (!hit) return true;
    const farOnly = !!prop.userData.farSideOnly;
    const origSide = px >= 0 ? 1 : -1;
    const shift = hit.r + 1.05 + sceneryHash(seed * 2.17) * 1.4;
    const tfX = hit.tf.userData.baseX ?? hit.tf.position.x;
    const candidates = [
      [tfX + origSide * shift, z],
      [tfX - origSide * shift, z],
      [px, z - shift],
      [px, z + shift],
    ];
    for (const [cx, cz] of candidates) {
      if ((cx >= 0 ? 1 : -1) !== origSide) continue;
      if (farOnly && cx > -4.8) continue;
      if (Math.abs(cx) > 25.5 || !isOutsideTrackCorridor(cx)) continue;
      if (cz > 86 || cz < 88 - PROP_SPAN) continue;
      if (!this._getWaterOverlap(cx, cz, 0.95)) {
        prop.userData.baseX = cx;
        prop.position.x = cx + (this.forkInTurn ? 0 : this.getTrackCurveAtZ(cz).x);
        prop.position.z = cz;
        return true;
      }
    }
    return false;
  }

  _spawnPropMesh(b, realmKey, slotIdx, zPos, forcedX = null) {
    const mats = this._getBiomeMats(b, realmKey);
    const seed = this.propSeedCounter++;
    const variant = Math.floor(sceneryHash(seed * 3.17 + slotIdx * 1.3) * 8);
    const prop = createArtisanProp(b.propStyle, variant, mats.propMat, this.tieMat, b.accent, seed);
    let x = forcedX;
    if (x === null) {
      const side = prop.userData.farSideOnly ? -1 : slotIdx % 2 === 0 ? -1 : 1;
      const band = slotIdx % 3; // 0: near-mid, 1: mid grove, 2: outer vista
      const r = sceneryHash(seed * 5.71 + slotIdx * 2.13);
      const isTallNear = side > 0 && b.propStyle !== 'mirror' && b.propStyle !== 'coast';
      const nearMin = isTallNear ? 7.6 : side > 0 ? 6.0 : 4.6;
      const dist = band === 0 ? nearMin + r * 3.0 : band === 1 ? nearMin + 3.2 + r * 5.8 : 13.8 + r * 10.5;
      x = side * dist;
    } else {
      if (prop.userData.farSideOnly && x > -4.8) x = -Math.max(5.4, Math.abs(x));
      if (!isOutsideTrackCorridor(x)) x = pushOutsideTrackCorridor(x, seed);
    }
    const zJitter = forcedX === null ? (sceneryHash(seed * 7.31 + 1.9) - 0.5) * 0.85 : 0;
    const zFinal = zPos + zJitter;
    prop.userData.baseX = x;
    prop.position.set(x + (this.forkInTurn ? 0 : this.getTrackCurveAtZ(zFinal).x), 0, zFinal);
    if (!this._resolveWaterClearance(prop, seed)) {
      prop.visible = false;
    }
    x = prop.userData.baseX;
    const sc = 0.84 + sceneryHash(seed * 9.13 + 0.7) * 0.52;
    if (b.propStyle === 'metro') {
      // Far side builds a towering dense skyscraper canyon; near side frames low/mid without blocking the train!
      prop.scale.set(sc, x < 0 ? sc * 1.38 : sc * 0.46, sc);
    } else if (x > 0 && !prop.userData.migrateSpeed) {
      // Keep camera-side foreground tall scenery capped while preserving readable cabin/hut walls!
      prop.scale.set(sc * 0.88, sc * 0.62, sc * 0.88);
    } else if (x < 0 && !prop.userData.migrateSpeed && (b.propStyle === 'forest' || b.propStyle === 'autumn' || b.propStyle === 'pine' || b.propStyle === 'sakura' || b.propStyle === 'emerald' || b.propStyle === 'clockwork')) {
      prop.scale.set(sc, sc * 1.24, sc);
    } else {
      prop.scale.setScalar(sc);
    }
    if (prop.userData.migrateSpeed) {
      // Migrating animal herds & street traffic move cleanly parallel to the railway corridor!
      prop.rotation.y = seed % 3 === 0 ? Math.PI : 0;
      prop.userData.migrateDir = prop.rotation.y === 0 ? -1 : 1;
    } else {
      prop.rotation.y = (sceneryHash(seed * 11.43 + 3.1) - 0.5) * Math.PI * 1.35;
    }
    prop.userData.realmKey = realmKey;
    prop.userData.slotIdx = slotIdx;
    return prop;
  }

  _spawnTerrainMesh(b, realmKey, slotIdx, zPos) {
    const mats = this._getBiomeMats(b, realmKey);
    const seed = this.terrainSeedCounter++;
    const variant = (slotIdx + Math.floor(sceneryHash(seed * 2.71 + 0.3) * 2)) % 4;
    const feat = createTerrainFeature(b, variant, mats.propMat, seed);
    const side = b.propStyle === 'metro' ? -1 : slotIdx % 2 === 0 ? -1 : 1;
    const dist = side > 0 ? 11.6 + sceneryHash(seed * 4.91) * 13.0 : 10.6 + sceneryHash(seed * 4.91) * 15.5;
    const baseX = side * dist;
    feat.userData.baseX = baseX;
    feat.position.set(baseX + (this.forkInTurn ? 0 : this.getTrackCurveAtZ(zPos).x), 0, zPos);
    const sc = 0.88 + sceneryHash(seed * 6.13) * 0.52;
    feat.scale.setScalar(sc);
    feat.rotation.y = b.propStyle === 'town' || b.propStyle === 'metro' ? (slotIdx % 2) * (Math.PI / 2) : sceneryHash(seed * 8.47) * Math.PI * 2;
    feat.userData.realmKey = realmKey;
    feat.userData.slotIdx = slotIdx;
    feat.userData.farSideOnly = b.propStyle === 'metro';
    return feat;
  }

  _spawnArchMesh(b, realmKey, slotIdx, zPos) {
    const arch = createTrackArch(b);
    arch.position.set(0, 0, zPos);
    arch.userData.realmKey = realmKey;
    arch.userData.slotIdx = slotIdx;
    return arch;
  }

  _spawnHorizonMesh(b, realmKey, slotIdx, zPos) {
    const mats = this._getBiomeMats(b, realmKey);
    const seed = this.horizonSeedCounter++;
    // Strictly cycle all 5 distinct landmarks so no two adjacent monuments EVER copy-paste repeat!
    const variant = ((slotIdx % 5) + 5) % 5;
    const sil = createHorizonSilhouette(b, mats.horizonMat, variant);
    const baseX = -(44 + sceneryHash(seed * 6.37 + slotIdx) * 30);
    sil.userData.baseX = baseX;
    sil.position.set(baseX + (this.forkInTurn ? 0 : this.getTrackCurveAtZ(zPos).x), 0, zPos);
    sil.scale.setScalar(0.95 + sceneryHash(seed * 8.21 + 2.3) * 0.45);
    sil.rotation.y = (sceneryHash(seed * 2.97 + 1.1) - 0.5) * 0.42;
    sil.userData.realmKey = realmKey;
    sil.userData.slotIdx = slotIdx;
    return sil;
  }

  _setPanoramaOpacity(group, alpha, solid = false) {
    for (const ch of group.children) {
      const mats = ch.userData?.materials || [];
      for (const m of mats) {
        const baseOp = m.userData?.baseOpacity ?? 1;
        if (solid && baseOp >= 0.99) {
          m.transparent = false;
          m.opacity = 1;
          m.depthWrite = true;
        } else {
          m.transparent = true;
          m.opacity = Math.max(0, Math.min(1, alpha)) * baseOp;
          m.depthWrite = false;
        }
        m.needsUpdate = true;
      }
    }
  }

  _clearGroupChildren(group) {
    while (group.children.length > 0) {
      const ch = group.children[0];
      group.remove(ch);
      disposeObject(ch, this.sharedGeos, this.sharedMats);
    }
  }

  _replacePanorama(b) {
    this._clearGroupChildren(this.panoramaFadeGroup);
    this.panoramaFadeGroup.visible = false;
    this.panoramaFadeProgress = 1;
    this._clearGroupChildren(this.panoramaGroup);
    const ring = createPanoramaRing(b);
    this.panoramaGroup.add(ring);
    this._setPanoramaOpacity(this.panoramaGroup, 1, true);
  }

  _replaceCelestialAndAmbient(b) {
    while (this.celestialGroup.children.length > 0) {
      const cch = this.celestialGroup.children[0];
      this.celestialGroup.remove(cch);
      disposeObject(cch, this.sharedGeos, this.sharedMats);
    }
    const cel = createCelestialBackdrop(b);
    this.celestialGroup.add(cel);
    this.celestialActors = {
      spinners: cel.userData.spinners || [],
      bobbers: cel.userData.bobbers || [],
    };

    while (this.ambientGroup.children.length > 0) {
      const ach = this.ambientGroup.children[0];
      this.ambientGroup.remove(ach);
      disposeObject(ach, this.sharedGeos, this.sharedMats);
    }
    const amb = createAmbientLife(b);
    this.ambientGroup.add(amb);
    this.ambientActors = amb.userData.actors || [];
  }

  _getSharedFxMat(key, factory) {
    let m = this.fxMatCache.get(key);
    if (!m) {
      m = factory();
      this.fxMatCache.set(key, m);
      this.sharedMats.add(m);
    }
    return m;
  }

  _setReliefColorSet(targetSet, biome) {
    const c = this._getReliefColors(biome);
    targetSet.cliff.set(c.cliff);
    targetSet.highland.set(c.highland);
    targetSet.peak.set(c.peak);
  }

  _commitSpatialBiomeTransition() {
    if (!this.nextBiome) return;
    this.baseBiome = this.nextBiome;
    this.nextBiome = null;
    this._setReliefColorSet(this.baseReliefColors, this.baseBiome);
    if (this.groundNextTex) {
      if (this.groundTex) this.groundTex.dispose();
      this.groundTex = this.groundNextTex;
      this.groundNextTex = null;
      this.groundMat.map = this.groundTex;
      this.groundMat.needsUpdate = true;
    }
    this.groundShaderUniforms.uHasNextTex.value = 0.0;
    this.groundShaderUniforms.uNextMap.value = this.groundTex;
    this.groundShaderUniforms.uFrontierZ.value = -9999.0;
    this.groundFadeProgress = 1;
    this.terrainDirty = true;
    if (this.queuedBiome) {
      const nextQ = this.queuedBiome;
      this.queuedBiome = null;
      this._startSpatialBiomeTransition(nextQ);
    }
  }

  _startSpatialBiomeTransition(b) {
    if (!this.baseBiome) {
      this.baseBiome = b;
      this._setReliefColorSet(this.baseReliefColors, b);
      return;
    }
    if (this.nextBiome) {
      const curFrontierZ = this.biomeFrontierS + this.worldScrollZ;
      if (curFrontierZ > 145) {
        this._commitSpatialBiomeTransition();
      } else {
        // Queue smoothly until the current visible borderland scrolls behind the train (ZERO mid-screen color pop!)
        this.queuedBiome = b;
        return;
      }
    }
    this.nextBiome = b;
    this._setReliefColorSet(this.nextReliefColors, b);
    // Keep biome frontier strictly past even towering far-background mountains (x = -75) on the right viewport edge!
    const offZ = Math.min(-68, this.getOffscreenAheadZ(28));
    this.biomeFrontierS = offZ - this.worldScrollZ;
    if (this.groundNextTex) this.groundNextTex.dispose();
    this.groundNextTex = createRichTerrainTexture(b);
    this.groundNextTex.repeat.set(GROUND_REPEAT_X, GROUND_REPEAT_Z);
    if (this.groundTex) this.groundNextTex.offset.copy(this.groundTex.offset);
    this.groundShaderUniforms.uNextMap.value = this.groundNextTex;
    this.groundShaderUniforms.uHasNextTex.value = 1.0;
    const snapScrollZ = Math.floor(this.worldScrollZ / GROUND_Z_STEP) * GROUND_Z_STEP;
    this.groundShaderUniforms.uFrontierZ.value = this.biomeFrontierS + snapScrollZ;
    this.groundFadeProgress = 0;
    this.terrainDirty = true;
    for (const tf of this.terrains) {
      if (tf.position.z - this.worldScrollZ <= this.biomeFrontierS + 10) tf.userData._gCacheS = undefined;
    }
    for (const p of this.props) {
      if (p.position.z - this.worldScrollZ <= this.biomeFrontierS + 10) p.userData._gCacheS = undefined;
    }
    for (const h of this.horizons) {
      if (h.position.z - this.worldScrollZ <= this.biomeFrontierS + 10) h.userData._gCacheS = undefined;
    }
  }

  applyBiome(station, instant = false) {
    const b = getBiomeForStation(station);
    const prevStyle = this.targetBiome?.propStyle || null;
    const realmKey = `${b.id}_c${b.cycle || 0}`;
    const vKey = b.variantKey || b.id;
    const doInstant = instant || !this.currentBiomeId;

    this.targetBiome = b;
    this.targetRealmKey = realmKey;
    this.targetFogColor.set(b.skyMid || b.skyBot).lerp(new THREE.Color(b.skyHorizon || b.skyBot), 0.36);
    this.targetGroundSkirtColor.set(b.groundColor || b.skyBot).lerp(new THREE.Color(b.horizonColor || b.groundColor || b.skyBot), 0.35);
    this.targetHemiSky.set(b.hemiSky || '#fff5e4');
    this.targetHemiGround.set(b.hemiGround || '#263042');
    this.targetDirColor.set(b.lightColor || '#ffe4ba');
    this.targetRimColor.set(b.rimColor || b.accent || '#7cc2ff');
    this.targetWeatherColor.set(this._weatherColorFor(b.weather || 'snow'));
    const relCols = this._getReliefColors(b);
    this.targetCliffColor.set(relCols.cliff);
    this.targetHighlandColor.set(relCols.highland);
    this.targetPeakColor.set(relCols.peak);
    this.targetGroundMetal = b.id === 'mirror' ? 0.26 : b.id === 'clockwork' ? 0.32 : 0.08;
    this.targetGroundRough = b.id === 'mirror' ? 0.36 : b.id === 'coral' ? 0.65 : 0.86;
    this.weatherMode = b.weather || 'snow';

    document.documentElement.style.setProperty('--sky-top', b.skyTop);
    document.documentElement.style.setProperty('--sky-bot', b.skyBot);
    document.documentElement.style.setProperty('--biome-accent', b.accent || '#fae09e');

    if (doInstant) {
      this._clearActivePassage();
      this.passageCooldown = 8;
      this.elevBlend = 1;
      this.trackElevBlend = this.forkGroup ? 0 : 1;
      this.curveBlend = this.forkGroup ? 0 : 1;
      this.propMat.color.set(b.propColor);
      this.horizonMat.color.set(b.horizonColor || b.propColor);
      this.scene.fog.color.copy(this.targetFogColor);
      this.groundSkirtMat.color.copy(this.targetGroundSkirtColor);
      this.hemiLight.color.copy(this.targetHemiSky);
      this.hemiLight.groundColor.copy(this.targetHemiGround);
      this.dirLight.color.copy(this.targetDirColor);
      this.rimLight.color.copy(this.targetRimColor);
      this.weatherMat.color.copy(this.targetWeatherColor);
      this.curCliffColor.copy(this.targetCliffColor);
      this.curHighlandColor.copy(this.targetHighlandColor);
      this.curPeakColor.copy(this.targetPeakColor);
      this.groundMat.metalness = this.targetGroundMetal;
      this.groundMat.roughness = this.targetGroundRough;

      // Capture whether any gradual sky/realm transition was in-flight BEFORE clearing fade buffers
      const hadSkyFade = !!this.skyFadeTex || this.skyFadeProgress < 1;
      const hadRealmTrans =
        !!this.nextBiome ||
        !!this.queuedBiome ||
        !!this.groundNextTex ||
        this.groundFadeProgress < 1 ||
        this.panoramaFadeProgress < 1 ||
        this.celestialTransPhase !== 'idle' ||
        this.props.some((p) => p.userData.realmKey !== realmKey) ||
        this.terrains.some((t) => t.userData.realmKey !== realmKey) ||
        this.arches.some((a) => a.userData.realmKey !== realmKey) ||
        this.horizons.some((h) => h.userData.realmKey !== realmKey);

      // Cancel any in-flight sky/ground spatial transitions
      if (this.skyFadeTex) {
        this.skyFadeTex.dispose();
        this.skyFadeTex = null;
      }
      this.skyFadeDome.visible = false;
      this.skyFadeMat.opacity = 0;
      this.skyFadeProgress = 1;

      if (this.groundNextTex) {
        this.groundNextTex.dispose();
        this.groundNextTex = null;
      }
      this.baseBiome = b;
      this.nextBiome = null;
      this.queuedBiome = null;
      this.postForkWarp = null;
      this.biomeFrontierS = -99999;
      this._setReliefColorSet(this.baseReliefColors, b);
      this._setReliefColorSet(this.nextReliefColors, b);
      this.groundShaderUniforms.uHasNextTex.value = 0.0;
      this.groundShaderUniforms.uFrontierZ.value = -9999.0;
      this.groundShaderUniforms.uHasForkWarp.value = 0.0;
      this.groundFadeProgress = 1;
      this.elevBlend = 1;
      this.trackElevBlend = this.forkGroup ? 0 : 1;
      this.terrainDirty = true;

      if (vKey !== this.currentVariantKey || !this.skyTex || hadSkyFade) {
        this.currentVariantKey = vKey;
        if (this.skyTex) this.skyTex.dispose();
        this.skyTex = createSkyTexture(b);
        this.skyMat.map = this.skyTex;
        this.skyMat.needsUpdate = true;
      }

      if (realmKey !== this.currentBiomeId || this.props.length === 0 || hadRealmTrans) {
        this.currentBiomeId = realmKey;
        this._clearActivePassage();
        this.passageCooldown = 12;
        if (this.groundTex) this.groundTex.dispose();
        this.groundTex = createRichTerrainTexture(b);
        this.groundTex.repeat.set(GROUND_REPEAT_X, GROUND_REPEAT_Z);
        const snapScrollZ = Math.floor(this.worldScrollZ / GROUND_Z_STEP) * GROUND_Z_STEP;
        this.groundTex.offset.y = snapScrollZ * (GROUND_REPEAT_Z / GROUND_Z_SPAN);
        this.groundMat.map = this.groundTex;
        this.groundMat.needsUpdate = true;
        this.groundShaderUniforms.uNextMap.value = this.groundTex;

        this.worldHeadingYaw = 0;
        this.celestialYawOffset = 0;
        this.celestialOffsetY = 0;
        this.celestialTransPhase = 'idle';
        this.pendingCelestialBiome = null;
        this._replaceCelestialAndAmbient(b);
        this._replacePanorama(b);

        while (this.terrainGroup.children.length > 0) {
          const tch = this.terrainGroup.children[0];
          this.terrainGroup.remove(tch);
          disposeObject(tch, this.sharedGeos, this.sharedMats);
        }
        this.terrains = [];
        for (let i = 0; i < TERRAIN_COUNT; i++) {
          const feat = this._spawnTerrainMesh(b, realmKey, i, 86 - i * TERRAIN_STEP);
          this.terrainGroup.add(feat);
          this.terrains.push(feat);
        }

        while (this.propGroup.children.length > 0) {
          const ch = this.propGroup.children[0];
          this.propGroup.remove(ch);
          disposeObject(ch, this.sharedGeos, this.sharedMats);
        }
        this.props = [];
        for (let i = 0; i < PROP_COUNT; i++) {
          const prop = this._spawnPropMesh(b, realmKey, i, 88 - i * PROP_STEP);
          this.propGroup.add(prop);
          this.props.push(prop);
        }

        while (this.archGroup.children.length > 0) {
          const ach = this.archGroup.children[0];
          this.archGroup.remove(ach);
          disposeObject(ach, this.sharedGeos, this.sharedMats);
        }
        this.arches = [];
        for (let i = 0; i < 4; i++) {
          const arch = this._spawnArchMesh(b, realmKey, i, 70 - i * 54);
          this.archGroup.add(arch);
          this.arches.push(arch);
        }

        while (this.horizonGroup.children.length > 0) {
          const hch = this.horizonGroup.children[0];
          this.horizonGroup.remove(hch);
          disposeObject(hch, this.sharedGeos, this.sharedMats);
        }
        this.horizons = [];
        for (let i = 0; i < HORIZON_COUNT; i++) {
          const sil = this._spawnHorizonMesh(b, realmKey, i, 90 - i * HORIZON_STEP);
          this.horizonGroup.add(sil);
          this.horizons.push(sil);
        }
      }
      if (b.propStyle === 'cloud' && !this.forkGroup && !this.activePassage) {
        const ascentZ = this.getOffscreenAheadZ(8) - 64;
        this._spawnSkyAscentAt(b, ascentZ);
        this.pendingSkyAscent = false;
      } else if (b.propStyle !== 'cloud') {
        this.pendingSkyAscent = false;
      }
      return;
    }

    // GRADUAL ROLLING TRANSITION: crossfade sky, crossfade ground, sink-and-rise celestials,
    // and stream new biome props & horizon landmarks smoothly out of the far horizon fog!
    if (vKey !== this.currentVariantKey) {
      this.currentVariantKey = vKey;
      if (this.skyFadeTex) {
        // Promote current fade mid-way if player blasts through biomes rapidly
        if (this.skyTex) this.skyTex.dispose();
        this.skyTex = this.skyFadeTex;
        this.skyMat.map = this.skyTex;
        this.skyMat.needsUpdate = true;
        this.skyFadeTex = null;
      }
      this.skyFadeTex = createSkyTexture(b);
      this.skyFadeMat.map = this.skyFadeTex;
      this.skyFadeMat.opacity = 0;
      this.skyFadeMat.needsUpdate = true;
      this.skyFadeDome.visible = true;
      this.skyFadeProgress = 0;
    }

    if (realmKey !== this.currentBiomeId) {
      this.currentBiomeId = realmKey;
      // Spatial Biome Frontier: already-visible ground stays 100% unchanged; ONLY newly arriving ground
      // beyond the off-screen frontier smoothly transitions its texture, relief colors, hills & curves!
      this._startSpatialBiomeTransition(b);

      // Gently sink departing celestial wonder behind the 360° mountain ring, then rise new realm's wonder!
      this.pendingCelestialBiome = b;
      this.celestialTransPhase = 'out';

      // Smoothly crossfade the 360° atmospheric panorama ring into the new biome's mountain/skyline profile!
      if (this.panoramaFadeGroup.children.length > 0) {
        this._clearGroupChildren(this.panoramaGroup);
        while (this.panoramaFadeGroup.children.length > 0) {
          const ch = this.panoramaFadeGroup.children[0];
          this.panoramaFadeGroup.remove(ch);
          ch.scale.setScalar(1);
          this.panoramaGroup.add(ch);
        }
        this._setPanoramaOpacity(this.panoramaGroup, 1, true);
      }
      const nextPano = createPanoramaRing(b);
      nextPano.scale.setScalar(0.992);
      this.panoramaFadeGroup.add(nextPano);
      this._setPanoramaOpacity(this.panoramaFadeGroup, 0, false);
      this.panoramaFadeGroup.visible = true;
      this.panoramaFadeProgress = 0;

      // Immediately seed active frontier biome terrains FIRST, then props, arches & horizon monuments ONLY when each object's
      // actual 3D world position projects strictly OFF-SCREEN ahead AND past the spatial biome ground frontier!
      // (Uses this.nextBiome || b so a queued biome never spawns props onto the still-active previous biome's ground texture!)
      const spawnB = this.nextBiome || b;
      const spawnKey = `${spawnB.id}_c${spawnB.cycle || 0}`;
      const probes = this._makeCamProbes();
      const pastFrontierZ = (z) => !this.nextBiome || z - this.worldScrollZ <= this.biomeFrontierS - BIOME_TRANS_LEN * 0.72;
      const newWaterTerrains = [];
      for (let i = 0; i < this.terrains.length; i++) {
        const old = this.terrains[i];
        if (old.userData.realmKey !== spawnKey && pastFrontierZ(old.position.z) && this._isOffscreenAheadWithProbes(probes, old.position.x, 0.6, old.position.z + 5.5, 0.25)) {
          const z = old.position.z;
          const slotIdx = old.userData.slotIdx ?? i;
          this.terrainGroup.remove(old);
          disposeObject(old, this.sharedGeos, this.sharedMats);
          const next = this._spawnTerrainMesh(spawnB, spawnKey, slotIdx, z);
          this.terrainGroup.add(next);
          this.terrains[i] = next;
          if (next.userData.waterRadius) newWaterTerrains.push(next);
        }
      }
      for (let i = 0; i < this.props.length; i++) {
        const old = this.props[i];
        if (old.userData.realmKey !== spawnKey && pastFrontierZ(old.position.z) && this._isOffscreenAheadWithProbes(probes, old.position.x, 1.5, old.position.z + 2.5, 0.25)) {
          const z = old.position.z;
          const slotIdx = old.userData.slotIdx ?? i;
          this.propGroup.remove(old);
          disposeObject(old, this.sharedGeos, this.sharedMats);
          const next = this._spawnPropMesh(spawnB, spawnKey, slotIdx, z);
          this.propGroup.add(next);
          this.props[i] = next;
        }
      }
      if (newWaterTerrains.length > 0) {
        for (let t = 0; t < newWaterTerrains.length; t++) {
          const tf = newWaterTerrains[t];
          if (!tf.visible) continue;
          const r = tf.userData.waterRadius * tf.scale.x + 0.95;
          const rSq = r * r;
          for (let j = 0; j < this.props.length; j++) {
            const pr = this.props[j];
            if (!pr.visible) continue;
            const dx = pr.position.x - tf.position.x;
            const dz = pr.position.z - tf.position.z;
            if (dx * dx + dz * dz < rSq) {
              if (!this._resolveWaterClearance(pr, j + this.animClock + t * 3.1)) pr.visible = false;
            }
          }
        }
      }
      for (let i = 0; i < this.arches.length; i++) {
        const old = this.arches[i];
        if (old.userData.realmKey !== spawnKey && pastFrontierZ(old.position.z) && this._isOffscreenAheadWithProbes(probes, 0, 2.5, old.position.z + 2.0, 0.25)) {
          const z = old.position.z;
          const slotIdx = old.userData.slotIdx ?? i;
          this.archGroup.remove(old);
          disposeObject(old, this.sharedGeos, this.sharedMats);
          const next = this._spawnArchMesh(spawnB, spawnKey, slotIdx, z);
          this.archGroup.add(next);
          this.arches[i] = next;
        }
      }
      for (let i = 0; i < this.horizons.length; i++) {
        const old = this.horizons[i];
        if (old.userData.realmKey !== spawnKey && pastFrontierZ(old.position.z) && this._isOffscreenAheadWithProbes(probes, old.position.x - 6, 5.0, old.position.z + 7.5, 0.3)) {
          const z = old.position.z;
          const slotIdx = old.userData.slotIdx ?? i;
          this.horizonGroup.remove(old);
          disposeObject(old, this.sharedGeos, this.sharedMats);
          const next = this._spawnHorizonMesh(spawnB, spawnKey, slotIdx, z);
          this.horizonGroup.add(next);
          this.horizons[i] = next;
        }
      }

      // Automatically launch a grand Soaring Sky-Ascent Viaduct strictly OFF-SCREEN ahead when climbing into Skycloud Kingdom!
      // If an earlier St.26 passage is still rolling past behind/around the train, retire it cleanly into departingPassage
      // so zero visible passages pop AND sky_ascent + the St.27 Summit Boss Gate still spawn immediately ahead!
      if (b.propStyle === 'cloud') {
        if (!this.forkGroup && this.elevBlend > 0.85) {
          const prevFlat = !prevStyle || prevStyle === 'mirror' || prevStyle === 'coast';
          let ascentZ = prevFlat ? this.getOffscreenAheadZ(8) - 64 : this.getOffscreenAheadZ(94);
          if (this.activePassage && this.activePassage.userData?.kind !== 'sky_ascent') {
            this._clearDepartingPassage();
            this.departingPassage = this.activePassage;
            this.activePassage = null;
            const dep = this.departingPassage;
            const depEv = dep.userData.elev;
            const depHalf = depEv
              ? (depEv.halfFlat ?? 18) + (depEv.rampLen ?? 16) + 34
              : (dep.userData.length || 36) * 0.5 + 34;
            ascentZ = Math.min(ascentZ, dep.position.z - depHalf - 70);
          }
          if (!this.activePassage) {
            this._spawnSkyAscentAt(b, ascentZ);
            this.pendingSkyAscent = false;
          }
        } else if (!this.activePassage || this.activePassage.userData?.kind !== 'sky_ascent') {
          this.pendingSkyAscent = true;
          this.passageCooldown = 0;
        }
      } else {
        this.pendingSkyAscent = false;
      }
    }
  }

  _spawnSkyAscentAt(biome, ascentZ) {
    const passage = createTrackPassage(biome, 'sky_ascent');
    passage.position.set(0, 0, ascentZ);
    this.passageGroup.add(passage);
    this.activePassage = passage;
    this.terrainDirty = true;
    const fullHalf = (passage.userData.length || 128) * 0.5 + 4.0;
    for (const p of this.props) {
      if (p.position.z < -26 && Math.abs(p.position.z - ascentZ) < fullHalf) p.visible = false;
    }
    for (const tf of this.terrains) {
      if (tf.position.z < -26 && Math.abs(tf.position.z - ascentZ) < fullHalf + 3.5) tf.visible = false;
    }
    for (const pl of this.poles) {
      if (pl.position.z < -26 && Math.abs(pl.position.z - ascentZ) < fullHalf) pl.visible = false;
    }
    for (const a of this.arches) {
      if (a.position.z < -26 && Math.abs(a.position.z - ascentZ) < fullHalf) {
        a.userData.waitWrap = true;
        a.visible = false;
      }
    }
    for (const h of this.horizons) {
      if (h.position.z < -26 && this._isHorizonBlockedByPassage(h.position.z)) h.visible = false;
    }
  }

  /** carList: [{ id, tier }], synergyMeta: [{ boosted, prismCount, overdriveCount }] */
  syncCars(carList, synergyMeta = []) {
    if (this.draggedCarIdx >= carList.length) this.draggedCarIdx = -1;
    for (const m of this.carMeshes) {
      this.trainGroup.remove(m);
      disposeObject(m);
    }
    this.carMeshes = [];
    const inForkTurn = this.forkInTurn && this.forkTurnSide !== 0;
    const forkL = inForkTurn ? sampleForkBranch(this.forkArcS, this.forkTurnSide) : null;
    const forkCosY = forkL ? Math.cos(forkL.yaw) : 1;
    const forkSinY = forkL ? Math.sin(forkL.yaw) : 0;

    carList.forEach((car, idx) => {
      const m = createTrainCarMesh(car.id, car.tier || 1);
      m.rotation.order = 'YXZ';
      const baseSc = m.userData.baseScale || 1.0;
      const isDragged = idx === this.draggedCarIdx;
      const liftY = isDragged ? 0.78 : 0;
      m.userData.liftY = liftY;
      m.scale.setScalar(isDragged ? baseSc * 1.16 : baseSc);

      if (inForkTurn && forkL) {
        const sCar = this.forkArcS - (1.98 + idx * 1.64);
        const C = sampleForkBranch(sCar, this.forkTurnSide);
        const dx = C.x - forkL.x;
        const dzLocal = C.z - forkL.z;
        m.position.set(dx * forkCosY + dzLocal * forkSinY, liftY, -dx * forkSinY + dzLocal * forkCosY);
        m.rotation.y = forkL.yaw - C.yaw;
        m.rotation.x = 0;
      } else {
        const compressShift = this.trainCompress * Math.min(idx + 1, 6) * 0.18;
        const localZ = 1.98 + idx * 1.64 - compressShift;
        const carWorldZ = localZ + this.trainGroup.position.z;
        const carCurve = this.getTrackCurveAtZ(carWorldZ);
        const carProf = this.getTrackProfileAtZ(carWorldZ);
        m.position.set(carCurve.x, carProf.y + liftY, localZ);
        m.rotation.y = carCurve.yaw;
        m.rotation.x = Math.atan(-carProf.slope);
      }

      const meta = synergyMeta[idx];
      if (meta?.boosted) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(0.7, 0.05, 8, 28),
          new THREE.MeshBasicMaterial({ color: '#ff9638', transparent: true, opacity: 0.92 })
        );
        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.14;
        m.add(ring);
      }
      if (meta?.prismCount > 0 || meta?.overdriveCount > 0 || meta?.mirrorActive) {
        const pRing = new THREE.Mesh(
          new THREE.TorusGeometry(0.82, 0.04, 8, 28),
          new THREE.MeshBasicMaterial({ color: meta?.mirrorActive ? '#58f7ff' : '#c490ff', transparent: true, opacity: 0.8 })
        );
        pRing.rotation.x = Math.PI / 2;
        pRing.position.y = 0.2;
        m.add(pRing);
      }

      m.traverse((obj) => {
        obj.userData.carIdx = idx;
      });
      this.trainGroup.add(m);
      m.updateMatrixWorld(true);
      this.carMeshes.push(m);
    });
    this._updateCameraTargets();
  }

  setCameraMode(mode) {
    this.cameraMode = mode;
    this._updateCameraTargets();
  }

  /** Sets the exact unobstructed vertical viewport band [topFrac, botFrac] in 0..1 screen coordinates */
  setViewportBand(topFrac, botFrac) {
    const t = Math.max(0.05, Math.min(0.72, topFrac));
    const b = Math.max(t + 0.08, Math.min(0.95, botFrac));
    if (Math.abs(t - this.safeTopFrac) > 0.005 || Math.abs(b - this.safeBotFrac) > 0.005) {
      this.safeTopFrac = t;
      this.safeBotFrac = b;
      this._updateCameraTargets();
    }
  }

  /**
   * Exact projective full-train framing inside the live unobstructed [safeTopFrac, safeBotFrac] band
   * using camera.setViewOffset so 0..24 coupled cars NEVER clip or hide behind top/bottom UI!
   */
  _updateCameraTargets() {
    const n = this.carMeshes.length;
    const w = this.canvas.clientWidth || window.innerWidth || 1280;
    const h = this.canvas.clientHeight || window.innerHeight || 720;
    const aspect = Math.max(0.42, w / Math.max(1, h));
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const tanV = Math.tan(vFov * 0.5);
    const tanH = tanV * aspect;

    // Exact front-to-tail bounds of the coupled train
    const frontZ = -2.2;
    const rearZ = n > 0 ? 1.98 + (n - 1) * 1.64 + 1.25 : 1.4;
    const halfSpan = (rearZ - frontZ) * 0.5;
    const midZ = (frontZ + rearZ) * 0.5;

    // Shift the frustum vertically to center the train squarely inside [safeTopFrac, safeBotFrac]!
    // Interpolate viewOffsetY smoothly in update() so hiding overlays (e.g. fork -> fork_turning) never snaps 1 frame!
    const bandHeightFrac = Math.max(0.16, this.safeBotFrac - this.safeTopFrac);
    const bandCenterFrac = (this.safeTopFrac + this.safeBotFrac) * 0.5;
    const offsetY = h * (0.5 - bandCenterFrac);
    this.targetViewOffsetY = offsetY;
    if (!this._viewOffsetInit) {
      this._viewOffsetInit = true;
      this.curViewOffsetY = offsetY;
      this._applyViewOffset();
    }

    // Cinematic heroic scenic vista in rolling mode reveals sweeping 35%+ sky, auroras, moons, planets & landmarks!
    const dir = this.cameraMode === 'draft'
      ? new THREE.Vector3(0.92, 0.28, 0.26).normalize()
      : this.cameraMode === 'fork'
      ? new THREE.Vector3(0.56, 0.44, 0.70).normalize()
      : this.cameraMode === 'pitstop'
      ? new THREE.Vector3(0.86, 0.34, 0.34).normalize()
      : new THREE.Vector3(0.76, 0.21, 0.61).normalize();

    const lookY = this.cameraMode === 'rolling' ? 1.85 : this.cameraMode === 'fork' ? 1.15 : 0.92;
    const lookZ = this.cameraMode === 'rolling'
      ? midZ - Math.max(0.6, 2.8 - n * 0.1)
      : this.cameraMode === 'fork'
      ? midZ - Math.max(2.6, 5.2 - n * 0.12)
      : midZ;
    const nearSpan = Math.max(rearZ - lookZ, lookZ - frontZ);

    const zAxis = new THREE.Vector3(0, 0, 1);
    const cosAng = Math.abs(dir.dot(zAxis));
    const sinAng = Math.sqrt(Math.max(0.15, 1 - cosAng * cosAng));
    const projHalfWidth = nearSpan * sinAng + 1.45;
    // Vertical projection of a diagonal train along the view ray (+ grade clearance for steep uphill/downhill crests!)
    const gradePad = this.cameraMode === 'rolling' ? 1.85 : 0.75;
    const projHalfHeight = Math.max(1.55, nearSpan * dir.y * cosAng + 1.55 + gradePad);

    const fillH = aspect < 0.8 ? 0.72 : 0.78;
    const fillV = Math.max(0.12, bandHeightFrac * 0.74);
    // Include near-end perspective depth offset (nearSpan * cosAng) so 24th tail car NEVER clips on 16:9+ desktop!
    const distH = projHalfWidth / (tanH * fillH) + nearSpan * cosAng;
    const distV = projHalfHeight / (tanV * fillV) + nearSpan * cosAng * 0.5;

    const minDist = aspect < 0.78 ? 14.2 : 11.4;
    const extraAhead = this.cameraMode === 'rolling' ? Math.max(0, 3.8 - n * 0.14) : 0;
    const dist = Math.max(minDist, distH, distV) + extraAhead;

    this.targetLookAt.set(0, lookY, lookZ);
    this.targetCamPos.set(dir.x * dist, lookY + dir.y * dist, lookZ + dir.z * dist);

    // Dynamically expand fog & distant horizon scale so 24-car portrait framing never clips or exposes a ground/panorama seam!
    this.horizonScale = 1 + Math.max(0, (dist - 40) * 0.0055);
    const nextFar = Math.max(520, Math.round(315 * this.horizonScale + dist + 80));
    if (Math.abs(this.camera.far - nextFar) > 20) {
      this.camera.far = nextFar;
      this.camera.updateProjectionMatrix();
    }
    if (this.scene.fog) {
      this.scene.fog.near = Math.max(65, dist + halfSpan + 20);
      this.scene.fog.far = Math.max(225, dist + halfSpan + 125);
    }
  }

  setDraggedCar(idx) {
    this.draggedCarIdx = idx;
  }

  raycastCar(ndcX, ndcY) {
    if (this.carMeshes.length === 0) return -1;
    this._ndc.set(ndcX, ndcY);
    this.raycaster.setFromCamera(this._ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.carMeshes, true);
    if (hits.length > 0 && typeof hits[0].object.userData.carIdx === 'number') {
      return hits[0].object.userData.carIdx;
    }
    // Generous 3D hull bounding-box fallback so low-profile or zoomed-out cars are effortless to grab!
    const ray = this.raycaster.ray;
    const hitPt = new THREE.Vector3();
    const box = new THREE.Box3();
    let bestIdx = -1;
    let bestDistSq = Infinity;
    for (let i = 0; i < this.carMeshes.length; i++) {
      const m = this.carMeshes[i];
      const cx = m.position.x + this.trainGroup.position.x;
      const cz = m.position.z + this.trainGroup.position.z;
      const cy = m.position.y;
      box.min.set(cx - 0.82, cy + 0.04, cz - 0.78);
      box.max.set(cx + 0.82, cy + 1.65, cz + 0.78);
      if (ray.intersectBox(box, hitPt)) {
        const dSq = ray.origin.distanceToSquared(hitPt);
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          bestIdx = i;
        }
      }
    }
    return bestIdx;
  }

  projectPointerToCarSlot(ndcX, ndcY) {
    const n = this.carMeshes.length;
    if (n <= 0 || Math.abs(ndcX) > 1 || Math.abs(ndcY) > 1) return -1;
    this.camera.updateMatrixWorld();
    const aspect = this.camera.aspect || 1;
    const baseX = this.trainGroup.position.x;
    const baseZ = this.trainGroup.position.z;
    const p = this._slotProjVec || (this._slotProjVec = new THREE.Vector3());
    let bestIdx = -1;
    let bestDistSq = Infinity;
    for (let i = 0; i < n; i++) {
      const m = this.carMeshes[i];
      const carWorldZ = (m ? m.position.z : 1.98 + i * 1.64) + baseZ;
      const tc = this.getTrackCurveAtZ(carWorldZ);
      const tp = this.getTrackProfileAtZ(carWorldZ);
      p.set(baseX + tc.x, tp.y + 0.9, carWorldZ).project(this.camera);
      if (p.z > 1) continue;
      const dx = (p.x - ndcX) * aspect;
      const dy = p.y - ndcY;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        bestIdx = i;
      }
    }
    // Require pointer to remain within a generous proximity band around the projected train
    // so dragging away into the sky or over the bottom dock aborts pending 3D merges cleanly!
    return bestDistSq <= 0.1156 ? bestIdx : -1;
  }

  clearTrackEntities() {
    if (this.gateMesh) {
      this.scene.remove(this.gateMesh);
      disposeObject(this.gateMesh);
      this.gateMesh = null;
    }
    for (const p of this.pickups) {
      if (!p.grabbed) {
        this.scene.remove(p.mesh);
        disposeObject(p.mesh);
      }
    }
    this.pickups = [];
  }

  spawnGate(station, distanceZ = -24, arch = null, enemyType = 'gate') {
    this.clearTrackEntities();
    const biome = getBiomeForStation(station);
    const isBoss = station % 3 === 0;
    this.enemyType = enemyType || 'gate';
    if (this.activePassage && !(this.activePassage.userData?.kind === 'sky_ascent' && this.enemyType === 'gate')) {
      const pZ = this.activePassage.position.z;
      const pHalf = (this.activePassage.userData.length || 34) * 0.5;
      const extraPad = this.enemyType === 'rival' ? 28 : 20;
      if (distanceZ >= pZ - pHalf - extraPad && distanceZ <= pZ + pHalf + 18) {
        distanceZ = Math.min(distanceZ, pZ - pHalf - extraPad);
      }
    }
    this.gateMesh = createEnemyMesh(this.enemyType, biome, isBoss, arch);
    this.gateMesh.rotation.order = 'YXZ';
    this.gateZ = distanceZ;
    const gc = this.getTrackCurveAtZ(this.gateZ);
    this.gateMesh.position.set(gc.x, this.getTrackProfileAtZ(this.gateZ).y, this.gateZ);
    this.gateMesh.rotation.y = gc.yaw;
    this.scene.add(this.gateMesh);
    // Suppress any off-screen overhead arch that overlaps this freshly spawned gate (never pops on-screen arches!)
    if (this.enemyType !== 'loot_car') {
      for (const a of this.arches) {
        if (Math.abs(a.position.z - this.gateZ) < 11.0) {
          a.userData.waitWrap = true;
          a.visible = false;
        }
      }
    }
    const offZ = Math.min(-26, this.getOffscreenAheadZ(2));
    const pZ0 = Math.min(offZ, distanceZ * 0.58);
    const pZ1 = Math.min(offZ - 4.0, distanceZ + 12.0);
    const pickupZs = [pZ0, pZ1];
    for (let i = 0; i < 2; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const isLantern = i === 1 && station % 2 === 0;
      const mesh = createChestMesh(isLantern);
      const z = pickupZs[i];
      const pc = this.getTrackCurveAtZ(z);
      mesh.position.set(pc.x + side * 1.95 * Math.cos(pc.yaw), this.getTrackProfileAtZ(z).y + (isLantern ? 0 : 0.22), z);
      this.scene.add(mesh);
      this.pickups.push({ mesh, z, side, kind: isLantern ? 'lantern' : 'chest', grabbed: false });
    }
  }

  setEnemyShield(active) {
    if (this.gateMesh?.userData?.shieldMesh) {
      this.gateMesh.userData.shieldMesh.visible = !!active;
    }
  }

  getEnemyTargetY() {
    const base =
      this.enemyType === 'airship' ? 3.55
      : this.enemyType === 'colossus' ? 2.25
      : this.enemyType === 'loot_car' ? 1.15
      : 1.3;
    return base + this.getTrackProfileAtZ(this.gateZ).y;
  }

  _getHillAmpForStyle(s) {
    if (s === 'mirror' || s === 'coast') return 0.0;
    if (s === 'coral') return 0.75;
    if (s === 'metro' || s === 'cloud' || s === 'glacier') return 2.1;
    if (s === 'town' || s === 'savanna' || s === 'oasis' || s === 'sakura' || s === 'clockwork' || s === 'crystal') return 3.3;
    return 4.8;
  }

  _getCurveAmpForStyle(s) {
    if (s === 'coast' || s === 'mirror' || s === 'coral' || s === 'metro') return 6.2;
    if (s === 'town' || s === 'savanna' || s === 'oasis' || s === 'clockwork' || s === 'crystal' || s === 'cloud' || s === 'glacier') return 8.0;
    return 10.0;
  }

  /** Biome geological signature weights: { mesa, plateau, mountain, scale, coastDelay } */
  _getLandformProfileForStyle(s) {
    if (s === 'cactus') return { mesa: 1.35, plateau: 0.95, mountain: 0.75, scale: 1.15, coastDelay: 0 };
    if (s === 'savanna' || s === 'oasis') return { mesa: 1.15, plateau: 1.2, mountain: 0.7, scale: 1.05, coastDelay: 0 };
    if (s === 'pine' || s === 'spire' || s === 'autumn') return { mesa: 0.55, plateau: 0.85, mountain: 1.38, scale: 1.2, coastDelay: 0 };
    if (s === 'glacier') return { mesa: 0.85, plateau: 0.9, mountain: 1.3, scale: 1.1, coastDelay: 12 };
    if (s === 'forest' || s === 'emerald' || s === 'sakura') return { mesa: 0.8, plateau: 1.15, mountain: 1.18, scale: 1.1, coastDelay: 0 };
    if (s === 'town' || s === 'clockwork' || s === 'crystal') return { mesa: 0.85, plateau: 1.1, mountain: 0.95, scale: 0.95, coastDelay: 0 };
    if (s === 'mirror' || s === 'coast') return { mesa: 0, plateau: 0, mountain: 0, scale: 0, coastDelay: 0 };
    if (s === 'coral') return { mesa: 0.85, plateau: 0.85, mountain: 1.0, scale: 0.55, coastDelay: 22 };
    if (s === 'cloud') return { mesa: 1.05, plateau: 1.15, mountain: 0.8, scale: 0.85, coastDelay: 10 };
    return { mesa: 0.65, plateau: 0.85, mountain: 0.7, scale: 0.72, coastDelay: 16 };
  }

  _getBiomeBlendAtS(s) {
    if (!this.nextBiome) return 0;
    return smoothstep(this.biomeFrontierS, this.biomeFrontierS - BIOME_TRANS_LEN, s);
  }

  _getBiomeHillAmpAtS(s) {
    const a = this._getHillAmpForStyle((this.baseBiome || this.targetBiome)?.propStyle || 'forest');
    if (!this.nextBiome) return a;
    const t = this._getBiomeBlendAtS(s);
    if (t <= 0.001) return a;
    const b = this._getHillAmpForStyle(this.nextBiome.propStyle || 'forest');
    return a + (b - a) * t;
  }

  _getBiomeCurveAmpAtS(s) {
    const a = this._getCurveAmpForStyle((this.baseBiome || this.targetBiome)?.propStyle || 'forest');
    if (!this.nextBiome) return a;
    const t = this._getBiomeBlendAtS(s);
    if (t <= 0.001) return a;
    const b = this._getCurveAmpForStyle(this.nextBiome.propStyle || 'forest');
    return a + (b - a) * t;
  }

  /** Smooth spatial taper to 0 strictly off-screen ahead of the Y-fork throat (ZERO mutation of already-visible scenery/track!) */
  _getForkFade(z) {
    if (!this.forkGroup) return { fade: 1, slope: 0 };
    if (this.forkInTurn) return { fade: 0, slope: 0 };
    const fz = this.forkGroup.position.z;
    const flatEnd = fz + (this.forkStraightLead || 12);
    const fadeLen = this.forkFadeLen || 28;
    if (z <= flatEnd) return { fade: 0, slope: 0 };
    if (z >= flatEnd + fadeLen) return { fade: 1, slope: 0 };
    const u = (z - flatEnd) / fadeLen;
    return {
      fade: u * u * (3 - 2 * u),
      slope: (6 * u * (1 - u)) / fadeLen,
    };
  }

  /**
   * Carves a smooth flat Y-junction valley pass ONLY along the stem & diverging ±25° Y-branches
   * while leaving ALL surrounding mesas, highland plateaus & towering mountains standing tall!
   */
  _forkValleyMask(x, z, fz) {
    const localZ = z - fz;
    const dStem = localZ >= 0 ? Math.abs(x) : Math.hypot(x, localZ);
    let dMin = dStem;
    if (localZ <= 6) {
      const sinY = Math.sin(FORK_YAW_RAD);
      const cosY = Math.cos(FORK_YAW_RAD);
      // Left branch (-1): 1 tangent Newton refinement step so curved turnout + far asymptote are exact!
      const sL0 = Math.max(0, Math.min(FORK_MAX_S, -localZ * cosY - x * sinY));
      const pL0 = sampleForkBranch(sL0, -1);
      const sL = Math.max(
        0,
        Math.min(FORK_MAX_S, sL0 + (x - pL0.x) * Math.sin(pL0.yaw) - (localZ - pL0.z) * Math.cos(pL0.yaw))
      );
      const pL = sampleForkBranch(sL, -1);
      // Keep the camera-foreground (+X) / V-wedge interior sightline-safe (prevents foreground mountain walls occluding the Left branch!),
      // while leaving all far-left mountains (rightOfLeft < -7.5) standing tall with C1 continuity (dMin <= dL = 7.5 at boundary)!
      const rightOfLeft = (x - pL.x) * Math.cos(pL.yaw) + (localZ - pL.z) * Math.sin(pL.yaw);
      if (rightOfLeft > -7.5) return 0;
      const dL = Math.hypot(x - pL.x, localZ - pL.z);
      if (dL < dMin) dMin = dL;
      // Right branch (+1): 1 tangent Newton refinement step
      const sR0 = Math.max(0, Math.min(FORK_MAX_S, -localZ * cosY + x * sinY));
      const pR0 = sampleForkBranch(sR0, 1);
      const sR = Math.max(
        0,
        Math.min(FORK_MAX_S, sR0 + (x - pR0.x) * Math.sin(pR0.yaw) - (localZ - pR0.z) * Math.cos(pR0.yaw))
      );
      const pR = sampleForkBranch(sR, 1);
      const dR = Math.hypot(x - pR.x, localZ - pR.z);
      if (dR < dMin) dMin = dR;
    }
    return smoothstep(7.5, 24.0, dMin);
  }

  /** Exact spatial warp blend matching getGroundYAt's postForkWarp transition (0 on flat fork exit valley, 1 ahead off-screen) */
  _getPostForkWarpBlend(z) {
    if (!this.postForkWarp || this.forkGroup) return { t: 1, slope: 0 };
    const s = z - this.worldScrollZ;
    const fS = this.postForkWarp.frontierS;
    if (s >= fS) return { t: 0, slope: 0 };
    if (s <= fS - 54) return { t: 1, slope: 0 };
    const u = (fS - s) / 54;
    return {
      t: u * u * (3 - 2 * u),
      slope: -(6 * u * (1 - u)) / 54,
    };
  }

  /**
   * Continuous sweeping non-fork railway curvature: { x, slopeX, yaw }.
   * Smoothly straightens to x = 0 across bridges/viaducts/tunnels/underpasses/crossings, Y-fork approaches & postForkWarp!
   * Because s = z - worldScrollZ stays constant for ground-locked props, props have ZERO lateral skating!
   */
  getTrackCurveAtZ(z) {
    if (this.forkInTurn || this.curveBlend < 0.0005) return { x: 0, slopeX: 0, yaw: 0 };
    let passFade = 1;
    let passFadeSlope = 0;
    for (let pi = 0; pi < 2; pi++) {
      const pass = pi === 0 ? this.activePassage : this.departingPassage;
      if (!pass) continue;
      const pZ = pass.position.z;
      const ev = pass.userData.elev;
      const span = ev
        ? (ev.halfFlat ?? 18) + (ev.rampLen ?? 16) + 4
        : (pass.userData.length || 36) * 0.5 + 8;
      const localZ = z - pZ;
      const d = Math.abs(localZ);
      if (d <= span) {
        return { x: 0, slopeX: 0, yaw: 0 };
      } else if (d < span + 26) {
        const u = (d - span) / 26;
        const f = u * u * (3 - 2 * u);
        const fs = (localZ >= 0 ? 1 : -1) * ((6 * u * (1 - u)) / 26);
        passFadeSlope = passFadeSlope * f + passFade * fs;
        passFade *= f;
      }
    }
    const ff = this._getForkFade(z);
    if (ff.fade <= 0.0001) return { x: 0, slopeX: 0, yaw: 0 };
    const pf = this._getPostForkWarpBlend(z);
    if (pf.t <= 0.0001) return { x: 0, slopeX: 0, yaw: 0 };
    const pff = passFade * ff.fade;
    const pffSlope = passFadeSlope * ff.fade + passFade * ff.slope;
    const env = pff * pf.t * this.curveBlend;
    const envSlope = (pffSlope * pf.t + pff * pf.slope) * this.curveBlend;
    const s = z - this.worldScrollZ;
    const amp = this._getBiomeCurveAmpAtS(s);
    const rawX = amp * (Math.sin(s * 0.038) * 0.56 + Math.sin(s * 0.017 + 1.9) * 0.44);
    const rawSlope =
      amp * (Math.cos(s * 0.038) * 0.56 * 0.038 + Math.cos(s * 0.017 + 1.9) * 0.44 * 0.017);
    const x = rawX * env;
    const slopeX = rawSlope * env + rawX * envSlope;
    return { x, slopeX, yaw: Math.atan(slopeX) };
  }

  /** Returns { y, slope } where slope = dy/dz (negative slope = climbing forward toward -Z => positive rotation.x!) */
  getTrackProfileAtZ(z) {
    if (this.forkInTurn || this.trackElevBlend < 0.0005) return { y: 0, slope: 0 };
    const ff = this._getForkFade(z);
    if (ff.fade <= 0.0001) return { y: 0, slope: 0 };
    const pf = this._getPostForkWarpBlend(z);
    if (pf.t <= 0.0001) return { y: 0, slope: 0 };
    let py = 0;
    let pSlope = 0;
    let passageFade = 1;
    let passageFadeSlope = 0;
    for (let pi = 0; pi < 2; pi++) {
      const pass = pi === 0 ? this.activePassage : this.departingPassage;
      if (!pass?.userData?.elev) continue;
      const ev = pass.userData.elev;
      const localZ = z - pass.position.z;
      const res = evalPassageElevation(ev, localZ);
      py += res.y;
      pSlope += res.slope;
      const span = (ev.halfFlat ?? 18) + (ev.rampLen ?? 16);
      const d = Math.abs(localZ);
      if (d <= span + 4) {
        passageFade = 0;
        passageFadeSlope = 0;
      } else if (d < span + 30 && passageFade > 0) {
        const u = (d - (span + 4)) / 26;
        const f = u * u * (3 - 2 * u);
        const fs = (localZ >= 0 ? 1 : -1) * ((6 * u * (1 - u)) / 26);
        passageFadeSlope = passageFadeSlope * f + passageFade * fs;
        passageFade *= f;
      }
    }
    const env = ff.fade * pf.t * this.trackElevBlend;
    const envSlope = (ff.slope * pf.t + ff.fade * pf.slope) * this.trackElevBlend;
    const waveEnv = env * passageFade;
    const waveEnvSlope = envSlope * passageFade + env * passageFadeSlope;
    const s = z - this.worldScrollZ;
    const amp = this._getBiomeHillAmpAtS(s);
    let wy = 0;
    let wSlope = 0;
    if (amp > 0.001 && waveEnv > 0.0001) {
      // Dramatic mountain-pass climbs, hilltop crests & deep valley dips (up to ~±10° visible railway grades!)
      const rawY =
        amp * (Math.sin(s * 0.052) * 0.46 + Math.sin(s * 0.019 + 1.35) * 0.54) +
        amp * 0.45 * (0.5 + 0.5 * Math.sin(s * 0.011 - 0.6));
      const rawS =
        amp * (Math.cos(s * 0.052) * 0.46 * 0.052 + Math.cos(s * 0.019 + 1.35) * 0.54 * 0.019) +
        amp * 0.225 * Math.cos(s * 0.011 - 0.6) * 0.011;
      wy = rawY * waveEnv;
      wSlope = rawS * waveEnv + rawY * waveEnvSlope;
    }
    return {
      y: py * env + wy,
      slope: pSlope * env + py * envSlope + wSlope,
    };
  }

  /** Evaluates macro-landform elevation for ONE specific biome style at lateral offset `dx` & Earth coord `s` */
  _evalStyleLandformY(dx, s, style, trackWave, masterEnv) {
    const prof = this._getLandformProfileForStyle(style);
    if (Math.abs(dx) <= 3.4) return trackWave;

    // Camera foreground (+X): gentle valley drop-offs & sightline-safe low banks (never blocks the train!)
    if (dx > 3.4) {
      const sideBlend = Math.min(1, (dx - 3.4) / 18);
      if (prof.scale <= 0 || prof.coastDelay >= 20) return trackWave * (1 - sideBlend);
      const valleyWave =
        Math.sin(s * 0.028 + dx * 0.065) * 1.65 +
        Math.cos(s * 0.016 - dx * 0.042) * 1.15 -
        0.55;
      const clampedFore = Math.max(-2.4, Math.min(0.95, valleyWave * 0.72 * prof.scale));
      return trackWave * (1 - sideBlend * 0.65) + clampedFore * sideBlend * masterEnv;
    }

    // Far side (-X): rich evolving geological landforms — Stepped Tablelands (台地), Highland Plateaus (高原), Towering Mountains (高山)!
    const dist = -dx - 3.4;
    if (prof.scale <= 0) {
      return trackWave * Math.max(0, 1 - dist / 14);
    }
    const startDist = prof.coastDelay || 0;
    const effDist = dist - startDist;
    if (effDist <= 0) {
      const coastDecay = Math.min(1, dist / Math.max(4, startDist));
      return trackWave * (1 - coastDecay);
    }

    const nearRamp = smoothstep(0, 14, effDist);
    const farRamp = smoothstep(8, 42, effDist);

    const zPh = s * 0.010;
    const wMesaRaw = Math.pow(Math.max(0.08, 0.5 + 0.5 * Math.sin(zPh)), 2.2) * prof.mesa;
    const wPlatRaw = Math.pow(Math.max(0.08, 0.5 + 0.5 * Math.sin(zPh + 2.094)), 2.2) * prof.plateau;
    const wMtnRaw = Math.pow(Math.max(0.08, 0.5 + 0.5 * Math.sin(zPh + 4.189)), 2.2) * prof.mountain;
    const wSum = wMesaRaw + wPlatRaw + wMtnRaw;
    if (wSum <= 1e-6) {
      return trackWave * Math.max(0, 1 - dist / 14);
    }
    const wMesa = wMesaRaw / wSum;
    const wPlat = wPlatRaw / wSum;
    const wMtn = wMtnRaw / wSum;

    // 1. Stepped Tablelands / Mesas (台地)
    const mesaNoise =
      0.5 +
      0.35 * Math.sin(s * 0.024 + 0.7) * Math.cos(effDist * 0.044 - 0.5) +
      0.20 * Math.sin(s * 0.043 - effDist * 0.028 + 1.2) +
      0.18 * smoothstep(14, 52, effDist);
    const step1 = smoothstep(0.32, 0.40, mesaNoise);
    const step2 = smoothstep(0.62, 0.70, mesaNoise);
    const hMesa = (step1 * 8.6 + step2 * 9.2) * nearRamp;

    // 2. Broad Highland Plateaus (高原)
    const platField =
      0.54 +
      0.36 * Math.sin(s * 0.016 + 2.2) +
      0.22 * Math.cos(effDist * 0.036 - s * 0.011);
    const platMask = smoothstep(0.24, 0.42, platField);
    const platUndul =
      Math.sin(s * 0.038 + effDist * 0.048) * 1.15 + Math.cos(s * 0.021 - effDist * 0.032) * 0.9;
    const hPlateau = (platMask * (9.6 + platUndul) + Math.min(5.6, effDist * 0.075)) * nearRamp;

    // 3. Towering Ridged Alpine Mountains (高山)
    const r1 = 1 - Math.abs(Math.sin(s * 0.024 + effDist * 0.035 + 0.4));
    const r2 = 1 - Math.abs(Math.sin(s * 0.047 - effDist * 0.052 + 1.8));
    const r3 = 1 - Math.abs(Math.cos(s * 0.015 + effDist * 0.023));
    const ridgeCore = Math.pow(r1, 1.75) * 0.56 + Math.pow(r2, 1.95) * 0.27 + Math.pow(r3, 1.5) * 0.17;
    const hMountain = ridgeCore * (19.0 + 18.0 * farRamp) * nearRamp;

    const landformY = (wMesa * hMesa + wPlat * hPlateau + wMtn * hMountain) * prof.scale;
    const trackBlend = Math.max(0, 1 - dist / 14);
    return trackWave * trackBlend + landformY * masterEnv;
  }

  /** Evaluates the current straight/curved terrain field (supports spatial biome frontier & Y-fork valley carving!) */
  _evalBaseGroundY(x, z, txOverride = null, forceScrollZ = null, forceForkZ = null, baseStyleOverride = null, nextStyleOverride = undefined, frontierSOverride = null, trackElevOverride = null) {
    let passageFade = 1;
    if (forceForkZ === null) {
      for (let pi = 0; pi < 2; pi++) {
        const pass = pi === 0 ? this.activePassage : this.departingPassage;
        if (!pass?.userData?.elev) continue;
        const ev = pass.userData.elev;
        const localZ = z - pass.position.z;
        const span = (ev.halfFlat ?? 18) + (ev.rampLen ?? 16);
        const d = Math.abs(localZ);
        if (d <= span + 4) {
          const res = evalPassageElevation(ev, localZ);
          const bedRecess = -0.15 * (1 - smoothstep(1.9, 3.0, Math.abs(x)));
          if (ev.groundDip < 0) {
            const dip = res.y;
            if (x <= -3.3) return 0;
            if (x <= 2.9) return dip + bedRecess;
            if (x >= 13.5) return 0;
            const u = (x - 2.9) / (13.5 - 2.9);
            return dip * (1 - u * u * (3 - 2 * u));
          }
          // Recess strictly where the track itself sits at ground level (crossings, tunnels & ramp touchdowns),
          // keeping water/ground beneath elevated bridges, viaducts & sky_ascent completely flat at y = 0!
          return bedRecess * (1 - smoothstep(0.05, 0.35, res.y));
        } else if (d < span + 30) {
          const u = (d - (span + 4)) / 26;
          passageFade *= u * u * (3 - 2 * u);
        }
      }
    }

    const activeForkZ = forceForkZ !== null ? forceForkZ : this.forkGroup ? this.forkGroup.position.z : null;
    const tx = txOverride !== null ? txOverride : this.getTrackCurveAtZ(z).x;
    const dx = x - tx;
    // Lateral fade depends strictly on |dx| (invariant to Z motion!); Z-fade occurs strictly beyond visible fog!
    const latDist = Math.abs(dx);
    const latFade = latDist <= 125 ? 1 : latDist >= 165 ? 0 : 1 - smoothstep(125, 165, latDist);
    const zFadeAhead = z >= -185 ? 1 : z <= -235 ? 0 : smoothstep(-235, -185, z);
    const zFadeRear = z <= 115 ? 1 : z >= 148 ? 0 : 1 - smoothstep(115, 148, z);
    const masterEnv = passageFade * latFade * zFadeAhead * zFadeRear;
    if (masterEnv <= 0.0005) return 0;

    const scrollZ = forceScrollZ !== null ? forceScrollZ : this.worldScrollZ;
    const s = z - scrollZ;

    const baseStyle = baseStyleOverride || (this.baseBiome || this.targetBiome)?.propStyle || 'forest';
    const nextStyle = nextStyleOverride !== undefined ? nextStyleOverride : this.nextBiome?.propStyle || null;
    const fS = frontierSOverride !== null ? frontierSOverride : this.biomeFrontierS;
    const bMix = nextStyle ? smoothstep(fS, fS - BIOME_TRANS_LEN, s) : 0;

    const tElev = trackElevOverride !== null ? trackElevOverride : this.trackElevBlend;
    const forkFlatEnd = activeForkZ !== null ? activeForkZ + (this.forkStraightLead || 12) : 0;
    const forkFadeLen = this.forkFadeLen || 28;
    const trackFF =
      (activeForkZ !== null
        ? z <= forkFlatEnd
          ? 0
          : z >= forkFlatEnd + forkFadeLen
          ? 1
          : smoothstep(forkFlatEnd, forkFlatEnd + forkFadeLen, z)
        : 1) * tElev;
    const waveCore =
      (Math.sin(s * 0.052) * 0.46 + Math.sin(s * 0.019 + 1.35) * 0.54) +
      0.45 * (0.5 + 0.5 * Math.sin(s * 0.011 - 0.6));

    let y;
    if (bMix <= 0.001) {
      const tw = this._getHillAmpForStyle(baseStyle) * masterEnv * trackFF * waveCore;
      y = this._evalStyleLandformY(dx, s, baseStyle, tw, masterEnv);
    } else if (bMix >= 0.999) {
      const tw = this._getHillAmpForStyle(nextStyle) * masterEnv * trackFF * waveCore;
      y = this._evalStyleLandformY(dx, s, nextStyle, tw, masterEnv);
    } else {
      const twA = this._getHillAmpForStyle(baseStyle) * masterEnv * trackFF * waveCore;
      const twB = this._getHillAmpForStyle(nextStyle) * masterEnv * trackFF * waveCore;
      const yA = this._evalStyleLandformY(dx, s, baseStyle, twA, masterEnv);
      const yB = this._evalStyleLandformY(dx, s, nextStyle, twB, masterEnv);
      y = yA + (yB - yA) * bMix;
    }

    // Carve ONLY a smooth flat valley pass under the Y-fork branches — keep ALL surrounding mountains standing tall!
    if (activeForkZ !== null && z <= activeForkZ + 14) {
      const valleyMask = this._forkValleyMask(x, z, activeForkZ);
      const approachBlend = z <= activeForkZ + 2 ? 1 : 1 - smoothstep(activeForkZ + 2, activeForkZ + 14, z);
      y *= 1 - approachBlend * (1 - valleyMask);
    }
    // Subtle roadbed recess strictly inside the opaque ballast footprint (|dx| <= 1.9..3.0) so ground triangles
    // NEVER bow above ballast/ties across concave grades or passage transitions, tapering smoothly before a Y-fork throat!
    const recessFade =
      activeForkZ === null
        ? 1
        : z <= activeForkZ + 2
        ? 0
        : z >= activeForkZ + 14
        ? 1
        : smoothstep(activeForkZ + 2, activeForkZ + 14, z);
    if (recessFade > 0.001) {
      const absDx = Math.abs(dx);
      if (absDx < 3.0) {
        y -= 0.15 * recessFade * (1 - smoothstep(1.9, 3.0, absDx));
      }
    }
    return y;
  }

  /**
   * Continuous 3D Macro-Landform Terrain at any (x, z):
   * - Smoothly blends spatial biome frontiers ONLY on newly arriving ground (zero whole-ground flash/morph!)
   * - Keeps surrounding mesas, plateaus & mountains standing tall throughout Y-forks!
   * - Seamlessly preserves visible Y-fork mountains on exit via `postForkWarp`!
   */
  getGroundYAt(x, z, txOverride = null) {
    if (this.postForkWarp && !this.forkGroup) {
      const w = this.postForkWarp;
      const s = z - this.worldScrollZ;
      const tNew = smoothstep(w.frontierS, w.frontierS - 54, s);
      if (tNew >= 0.999) {
        return this._evalBaseGroundY(x, z, txOverride);
      }
      const deltaScroll = this.worldScrollZ - w.exitScrollZ;
      const dxW = x - w.px;
      const dzW = z - deltaScroll - w.pz;
      const lx = dxW * w.cy - dzW * w.sy;
      const lz = dxW * w.sy + dzW * w.cy;
      const yOld = this._evalBaseGroundY(lx, lz, 0, w.oldScrollZ, w.fzAtExit, w.baseStyle, w.nextStyle, w.biomeFrontierS, 0);
      if (tNew <= 0.001) return yOld;
      const yNew = this._evalBaseGroundY(x, z, txOverride);
      return yOld + (yNew - yOld) * tNew;
    }
    return this._evalBaseGroundY(x, z, txOverride);
  }

  /** Continuous effective world ground texture scroll offset (combines integer UV step + fractional Earth-locked mesh slide) */
  getEffectiveGroundOffsetY() {
    const scale = GROUND_REPEAT_Z / GROUND_Z_SPAN;
    return (this.groundTex?.offset.y || 0) + (this.groundMesh?.position.z || 0) * scale;
  }

  _updateTerrainAndTrackGeometry(forceGround = false, updateTrack = true) {
    if (!this.groundGeo || !this.groundMesh || !this.dynamicTrackGroup) return;
    const useDynamic = !this.forkInTurn;
    this.dynamicTrackGroup.visible = useDynamic;
    this.mainTrackGroup.visible = !useDynamic;

    // During rigid worldPivot Y-fork turn, keep groundMesh & groundGeo FROZEN with its carved Y-valley + towering mountains!
    if (!useDynamic) return;

    // Earth-Locked Sliding Grid:
    // - groundMesh.position.z slides smoothly by fracZ = worldScrollZ - gridIdx * GROUND_Z_STEP
    // - Every vertex row stays locked to an exact integer Earth coordinate s = zLocal - gridIdx * step
    // - Vertices, X-curve alignment, relief colors, UVs & normals ONLY rebuild on integer gridIdx steps (or explicit force),
    //   eliminating 100% of vertex swimming & 20Hz normal flickering while cutting per-frame CPU terrain work by ~90%!
    const gridIdx = Math.floor(this.worldScrollZ / GROUND_Z_STEP);
    const snapScrollZ = gridIdx * GROUND_Z_STEP;
    const fracZ = this.worldScrollZ - snapScrollZ;
    this.groundMesh.position.z = fracZ;

    const groundUvScale = GROUND_REPEAT_Z / GROUND_Z_SPAN;
    const texOffY = snapScrollZ * groundUvScale;
    if (this.groundTex) this.groundTex.offset.y = texOffY;
    if (this.groundNextTex) this.groundNextTex.offset.y = texOffY;
    if (this.nextBiome) {
      this.groundShaderUniforms.uFrontierZ.value = this.biomeFrontierS + snapScrollZ;
    }
    if (this.postForkWarp && !this.forkGroup) {
      const w = this.postForkWarp;
      this.groundShaderUniforms.uHasForkWarp.value = 1.0;
      this.groundShaderUniforms.uWarpFrontierZ.value = w.frontierS + snapScrollZ;
      this.groundShaderUniforms.uWarpPx.value = w.px;
      this.groundShaderUniforms.uWarpPz.value = w.pz;
      this.groundShaderUniforms.uWarpCy.value = w.cy;
      this.groundShaderUniforms.uWarpSy.value = w.sy;
      this.groundShaderUniforms.uWarpScrollOff.value = w.exitScrollZ - snapScrollZ;
      this.groundShaderUniforms.uWarpOldScrollZ.value = w.oldScrollZ;
    } else {
      this.groundShaderUniforms.uHasForkWarp.value = 0.0;
    }

    if (forceGround || gridIdx !== this._lastGroundGridIdx) {
      this._lastGroundGridIdx = gridIdx;
      const gPos = this.groundGeo.attributes.position;
      const gCol = this.groundGeo.attributes.color;
      const gUv = this.groundGeo.attributes.uv;
      const pArr = gPos.array;
      const cArr = gCol.array;
      const uArr = gUv.array;
      const nx = GROUND_X_STOPS.length;
      const nz = GROUND_NZ + 1;
      const invXSpan = 1 / (GROUND_X_HALF * 2);

      const bCol = this.baseReliefColors;
      const nCol = this.nextReliefColors;
      const hasNextBiome = !!this.nextBiome;

      // Track-aligned X vertices (xWorld = GROUND_X_STOPS[ix] + rowTx) keep roadbed & cliff edges locked to the same triangles!
      let idx = 0;
      let uIdx = 0;
      for (let iz = 0; iz < nz; iz++) {
        const zLocal = GROUND_Z_MIN + iz * GROUND_Z_STEP;
        const zWorld = zLocal + fracZ;
        const rowTx = this.getTrackCurveAtZ(zWorld).x;
        for (let ix = 0; ix < nx; ix++) {
          const xWorld = GROUND_X_STOPS[ix] + rowTx;
          pArr[idx] = xWorld;
          pArr[idx + 1] = this.getGroundYAt(xWorld, zWorld, rowTx);
          idx += 3;
          uArr[uIdx] = (xWorld + GROUND_X_HALF) * invXSpan;
          uIdx += 2;
        }
      }

      // Per-vertex geological relief shading with spatial biome color transition along Z!
      for (let iz = 0; iz < nz; iz++) {
        const zLocal = GROUND_Z_MIN + iz * GROUND_Z_STEP;
        const bMix = hasNextBiome ? this._getBiomeBlendAtS(zLocal - snapScrollZ) : 0;
        const cr = bCol.cliff.r + (nCol.cliff.r - bCol.cliff.r) * bMix;
        const cg = bCol.cliff.g + (nCol.cliff.g - bCol.cliff.g) * bMix;
        const cb = bCol.cliff.b + (nCol.cliff.b - bCol.cliff.b) * bMix;
        const hr = bCol.highland.r + (nCol.highland.r - bCol.highland.r) * bMix;
        const hg = bCol.highland.g + (nCol.highland.g - bCol.highland.g) * bMix;
        const hb = bCol.highland.b + (nCol.highland.b - bCol.highland.b) * bMix;
        const pr = bCol.peak.r + (nCol.peak.r - bCol.peak.r) * bMix;
        const pg = bCol.peak.g + (nCol.peak.g - bCol.peak.g) * bMix;
        const pb = bCol.peak.b + (nCol.peak.b - bCol.peak.b) * bMix;

        const rowBase = iz * nx;
        for (let ix = 0; ix < nx; ix++) {
          const vi = (rowBase + ix) * 3;
          const y = pArr[vi + 1];
          if (y <= 1.2) {
            const shade = y < -0.4 ? Math.max(0.76, 1 + (y + 0.4) * 0.12) : 1;
            cArr[vi] = shade;
            cArr[vi + 1] = shade;
            cArr[vi + 2] = shade;
            continue;
          }
          const ixL = ix > 0 ? ix - 1 : ix;
          const ixR = ix < nx - 1 ? ix + 1 : ix;
          const spanX = Math.max(0.5, GROUND_X_STOPS[ixR] - GROUND_X_STOPS[ixL]);
          const slopeX = Math.abs(pArr[(rowBase + ixR) * 3 + 1] - pArr[(rowBase + ixL) * 3 + 1]) / spanX;

          const highAmt = smoothstep(2.4, 10.5, y) * 0.52;
          const cliffAmt = smoothstep(0.24, 0.68, slopeX) * smoothstep(1.2, 3.2, y) * 0.86;
          const peakAmt = smoothstep(13.5, 24.0, y) * 0.82;

          let r = 1 + (hr - 1) * highAmt;
          let g = 1 + (hg - 1) * highAmt;
          let b = 1 + (hb - 1) * highAmt;
          r += (cr - r) * cliffAmt;
          g += (cg - g) * cliffAmt;
          b += (cb - b) * cliffAmt;
          r += (pr - r) * peakAmt;
          g += (pg - g) * peakAmt;
          b += (pb - b) * peakAmt;
          cArr[vi] = r;
          cArr[vi + 1] = g;
          cArr[vi + 2] = b;
        }
      }

      gPos.needsUpdate = true;
      gCol.needsUpdate = true;
      gUv.needsUpdate = true;
      // Compute crisp normals on EVERY rebuild (zero 3-frame staggered lighting jitter!)
      this.groundGeo.computeVertexNormals();
    }

    if (!updateTrack) return;

    // Earth-Locked Sliding Track Ribbon (RIBBON_Z_STEP = 1.25 = exact 1/2 of GROUND_Z_STEP):
    // Slides rigidly with worldScrollZ between integer steps so bridge/viaduct/sky_ascent ramps,
    // abutments, embankments, curves & hills have ZERO vertex crawling or sawtooth jitter!
    const ribbonGridIdx = Math.floor(this.worldScrollZ / RIBBON_Z_STEP);
    const ribbonSnapScrollZ = ribbonGridIdx * RIBBON_Z_STEP;
    const ribbonFracZ = this.worldScrollZ - ribbonSnapScrollZ;
    this.dynamicTrackGroup.position.z = ribbonFracZ;

    if (!forceGround && ribbonGridIdx === this._lastRibbonGridIdx) return;
    this._lastRibbonGridIdx = ribbonGridIdx;

    const { ballast, railL, railR, curbL, curbR } = this.dynamicTrackGroup.userData;
    const bArr = ballast.geometry.attributes.position.array;
    const rlArr = railL.geometry.attributes.position.array;
    const rrArr = railR.geometry.attributes.position.array;
    const clArr = curbL.geometry.attributes.position.array;
    const crArr = curbR.geometry.attributes.position.array;

    const bOff = ballast.userData.xOffsets;
    const rlOff = railL.userData.xOffsets;
    const rrOff = railR.userData.xOffsets;
    const clOff = curbL.userData.xOffsets;
    const crOff = curbR.userData.xOffsets;

    const bridgeSpans = [];
    for (let pi = 0; pi < 2; pi++) {
      const p = pi === 0 ? this.activePassage : this.departingPassage;
      if (!p) continue;
      const isSky = p.userData.kind === 'sky_ascent';
      if (p.userData.kind === 'viaduct' || p.userData.kind === 'bridge' || isSky) {
        bridgeSpans.push({
          z: p.position.z,
          halfFlat: isSky
            ? (p.userData.elev?.halfFlat || 26) + (p.userData.elev?.rampLen || 38)
            : p.userData.elev?.halfFlat || 0,
          thresh: isSky ? 0.0 : -0.45,
        });
      }
    }
    const clampMinZ = this.forkGroup ? this.forkGroup.position.z : -9999;

    for (let iz = 0; iz <= RIBBON_NZ; iz++) {
      const zLocalRaw = TRACK_Z_MIN + iz * RIBBON_Z_STEP;
      const zWorldRaw = zLocalRaw + ribbonFracZ;
      const zWorld = zWorldRaw < clampMinZ ? clampMinZ : zWorldRaw;
      const zLocal = zWorld - ribbonFracZ;
      const tc = this.getTrackCurveAtZ(zWorld);
      const tx = tc.x;
      const secYaw = Math.hypot(1, tc.slopeX);
      const ty = this.getTrackProfileAtZ(zWorld).y;
      const xL = tx + bOff[0] * secYaw;
      const xR = tx + bOff[3] * secYaw;
      const rawGyL = Math.min(ty - 0.04, this.getGroundYAt(xL, zWorld, tx) - 0.14);
      const rawGyR = Math.min(ty - 0.04, this.getGroundYAt(xR, zWorld, tx) - 0.14);
      const spanBot = ty - 0.24;
      // Conceal the deck-to-embankment height transition strictly INSIDE the ±1.4u solid end abutments!
      let insideDeck = false;
      for (let bi2 = 0; bi2 < bridgeSpans.length; bi2++) {
        const bs = bridgeSpans[bi2];
        if (Math.abs(zWorld - bs.z) - bs.halfFlat <= bs.thresh) {
          insideDeck = true;
          break;
        }
      }
      const gyL = insideDeck ? spanBot : rawGyL;
      const gyR = insideDeck ? spanBot : rawGyR;

      const bi = iz * 12;
      bArr[bi] = xL;
      bArr[bi + 1] = gyL;
      bArr[bi + 2] = zLocal;
      bArr[bi + 3] = tx + bOff[1] * secYaw;
      bArr[bi + 4] = ty + 0.03;
      bArr[bi + 5] = zLocal;
      bArr[bi + 6] = tx + bOff[2] * secYaw;
      bArr[bi + 7] = ty + 0.03;
      bArr[bi + 8] = zLocal;
      bArr[bi + 9] = xR;
      bArr[bi + 10] = gyR;
      bArr[bi + 11] = zLocal;

      const ri = iz * 6;
      rlArr[ri] = tx + rlOff[0] * secYaw;
      rlArr[ri + 1] = ty + 0.095;
      rlArr[ri + 2] = zLocal;
      rlArr[ri + 3] = tx + rlOff[1] * secYaw;
      rlArr[ri + 4] = ty + 0.095;
      rlArr[ri + 5] = zLocal;

      rrArr[ri] = tx + rrOff[0] * secYaw;
      rrArr[ri + 1] = ty + 0.095;
      rrArr[ri + 2] = zLocal;
      rrArr[ri + 3] = tx + rrOff[1] * secYaw;
      rrArr[ri + 4] = ty + 0.095;
      rrArr[ri + 5] = zLocal;

      clArr[ri] = tx + clOff[0] * secYaw;
      clArr[ri + 1] = ty + 0.055;
      clArr[ri + 2] = zLocal;
      clArr[ri + 3] = tx + clOff[1] * secYaw;
      clArr[ri + 4] = ty + 0.055;
      clArr[ri + 5] = zLocal;

      crArr[ri] = tx + crOff[0] * secYaw;
      crArr[ri + 1] = ty + 0.055;
      crArr[ri + 2] = zLocal;
      crArr[ri + 3] = tx + crOff[1] * secYaw;
      crArr[ri + 4] = ty + 0.055;
      crArr[ri + 5] = zLocal;
    }
    ballast.geometry.attributes.position.needsUpdate = true;
    ballast.geometry.computeVertexNormals();
    railL.geometry.attributes.position.needsUpdate = true;
    railR.geometry.attributes.position.needsUpdate = true;
    curbL.geometry.attributes.position.needsUpdate = true;
    curbR.geometry.attributes.position.needsUpdate = true;
  }

  _makeCamProbes() {
    const cx = this.curTrainCurveX || 0;
    const cy = this.curTrainElevY || 0;
    return [
      { pos: new THREE.Vector3(this.curCamPos.x + cx, this.curCamPos.y + cy, this.curCamPos.z), look: new THREE.Vector3(this.curLookAt.x + cx, this.curLookAt.y + cy, this.curLookAt.z) },
      { pos: new THREE.Vector3(this.targetCamPos.x + cx, this.targetCamPos.y + cy, this.targetCamPos.z), look: new THREE.Vector3(this.targetLookAt.x + cx, this.targetLookAt.y + cy, this.targetLookAt.z) },
    ].map((pr) => {
      const cam = this.camera.clone();
      cam.position.copy(pr.pos);
      cam.lookAt(pr.look);
      cam.updateMatrixWorld();
      return cam;
    });
  }

  _isOffscreenAheadWithProbes(probes, x, y, z, padNdc = 0.25) {
    if (z >= -24) return false;
    for (const cam of probes) {
      const pt = new THREE.Vector3(x, y, z).project(cam);
      if (!(pt.x > 1 + padNdc || pt.y > 1 + padNdc || pt.z > 1.0)) return false;
    }
    return true;
  }

  /**
   * Computes a world Z coordinate strictly OFF-SCREEN ahead along the track (past the right/top viewport edge)
   * using BOTH current and target camera poses so newly spawned enemies & forks NEVER pop into thin air!
   */
  getOffscreenAheadZ(margin = 6) {
    const probes = this._makeCamProbes();
    let bestZ = -32;
    for (const tmpCam of probes) {
      let found = -88;
      for (let z = -22; z >= -112; z -= 2) {
        const cx = this.getTrackCurveAtZ(z).x;
        const pt = new THREE.Vector3(cx, 1.4, z).project(tmpCam);
        if (pt.x > 1.18 || pt.y > 1.18 || pt.z > 1.0) {
          found = z;
          break;
        }
      }
      if (found < bestZ) bestZ = found;
    }
    return Math.max(-185, Math.min(-34, bestZ - margin));
  }

  /** 9-point perimeter relief sampler (cardinal + diagonal corners catch convex crests & diagonal hillside drops!) */
  _sampleRelief(x, z, r) {
    const d = r * 0.7071;
    const gy = this.getGroundYAt(x, z);
    const yL = this.getGroundYAt(x - r, z);
    const yR = this.getGroundYAt(x + r, z);
    const yF = this.getGroundYAt(x, z - r);
    const yB = this.getGroundYAt(x, z + r);
    const yFL = this.getGroundYAt(x - d, z - d);
    const yFR = this.getGroundYAt(x + d, z - d);
    const yBL = this.getGroundYAt(x - d, z + d);
    const yBR = this.getGroundYAt(x + d, z + d);
    const minY = Math.min(gy, yL, yR, yF, yB, yFL, yFR, yBL, yBR);
    const maxY = Math.max(gy, yL, yR, yF, yB, yFL, yFR, yBL, yBR);
    return { gy, minY, maxY, span: maxY - minY };
  }

  _isHorizonBlockedByPassage(zPos) {
    const style = (this.targetBiome || this.baseBiome)?.propStyle || '';
    for (let pi = 0; pi < 2; pi++) {
      const pass = pi === 0 ? this.activePassage : this.departingPassage;
      if (!pass) continue;
      const kind = pass.userData.kind;
      const pZ = pass.position.z;
      if (kind === 'viaduct' && Math.abs(zPos - pZ) < 28) return true;
      if (kind === 'bridge' && style !== 'coast' && style !== 'mirror' && Math.abs(zPos - pZ) < 32) return true;
      if (kind === 'underpass' && Math.abs(zPos - pZ) < 16) return true;
      if (kind === 'crossing' && Math.abs(zPos - pZ) < 14) return true;
    }
    return false;
  }

  _clearDepartingPassage() {
    if (this.departingPassage) {
      this.passageGroup.remove(this.departingPassage);
      disposeObject(this.departingPassage, this.sharedGeos, this.sharedMats);
      this.departingPassage = null;
      this.terrainDirty = true;
    }
  }

  _clearActivePassage(includeDeparting = true) {
    if (this.activePassage) {
      this.passageGroup.remove(this.activePassage);
      disposeObject(this.activePassage, this.sharedGeos, this.sharedMats);
      this.activePassage = null;
      this.terrainDirty = true;
    }
    if (includeDeparting) this._clearDepartingPassage();
  }

  _pickPassageKindForBiome(biome) {
    const s = biome?.propStyle || 'forest';
    const seq =
      s === 'town' ? ['crossing', 'viaduct', 'underpass', 'bridge']
      : s === 'savanna' ? ['viaduct', 'bridge', 'crossing']
      : s === 'autumn' ? ['bridge', 'viaduct', 'tunnel']
      : s === 'coast' ? ['bridge', 'viaduct', 'underpass']
      : s === 'oasis' ? ['viaduct', 'bridge', 'crossing']
      : s === 'metro' ? ['underpass', 'viaduct', 'tunnel']
      : s === 'pine' ? ['tunnel', 'viaduct', 'bridge']
      : s === 'glacier' ? ['bridge', 'tunnel', 'viaduct']
      : s === 'cactus' ? ['viaduct', 'tunnel', 'bridge']
      : s === 'sakura' ? ['bridge', 'viaduct', 'crossing']
      : s === 'clockwork' ? ['viaduct', 'underpass', 'tunnel']
      : s === 'mirror' ? ['bridge', 'tunnel', 'viaduct']
      : s === 'cloud' ? ['sky_ascent', 'viaduct']
      : s === 'coral' ? ['tunnel', 'bridge', 'viaduct']
      : ['viaduct', 'tunnel', 'bridge'];
    const kind = seq[this.passageKindIdx % seq.length];
    this.passageKindIdx += 1;
    return kind;
  }

  spawnPassageNow(kind = 'bridge', zPos = -4) {
    if (!this.targetBiome || this.forkGroup) return;
    this._clearActivePassage();
    this.elevBlend = 1;
    const passage = createTrackPassage(this.targetBiome, kind);
    passage.position.set(0, 0, zPos);
    this.passageGroup.add(passage);
    this.activePassage = passage;
    this.terrainDirty = true;
    const flatHalf = (passage.userData.flatLength || passage.userData.length || 32) * 0.58;
    const fullHalf = (passage.userData.length || passage.userData.flatLength || 32) * 0.5 + 3.0;
    for (const p of this.props) {
      if (Math.abs(p.position.z - zPos) < flatHalf) p.visible = false;
    }
    for (const tf of this.terrains) {
      if (Math.abs(tf.position.z - zPos) < flatHalf + 3.5) tf.visible = false;
    }
    for (const pl of this.poles) {
      if (Math.abs(pl.position.z - zPos) < fullHalf) pl.visible = false;
    }
    for (const a of this.arches) {
      if (Math.abs(a.position.z - zPos) < fullHalf) {
        a.userData.waitWrap = true;
        a.visible = false;
      }
    }
    for (const h of this.horizons) {
      if (this._isHorizonBlockedByPassage(h.position.z)) h.visible = false;
    }
  }

  _trySpawnPassage() {
    if (this.activePassage || this.departingPassage || this.forkGroup || this.postForkWarp || !this.targetBiome || this.elevBlend < 0.95) return;
    const forceSky = this.pendingSkyAscent && this.targetBiome.propStyle === 'cloud';
    const kind = forceSky ? 'sky_ascent' : this._pickPassageKindForBiome(this.targetBiome);
    // Guarantee the ENTIRE passage elevation + 26u outer terrain fade apron starts strictly OFF-SCREEN ahead
    // (ZERO visible terrain flattening when any bridge/viaduct/tunnel/underpass/crossing spawns!)
    const margin =
      kind === 'sky_ascent' ? 94
      : kind === 'viaduct' ? 72
      : kind === 'bridge' ? 66
      : kind === 'underpass' ? 64
      : kind === 'tunnel' ? 59
      : 47;
    const gateClear = Math.max(54, margin + 20);
    const spawnZ = this.getOffscreenAheadZ(margin);
    if (this.gateMesh) {
      // Never spawn passages while an airborne/moving/titan enemy is active ahead,
      // and keep sufficient clearance from any already-placed gate so ramps/portals never spawn underneath it!
      if (this.enemyType !== 'gate' && this.gateZ < 14) return;
      if (Math.abs(spawnZ - this.gateZ) < gateClear) return;
    }
    if (forceSky) this.pendingSkyAscent = false;
    const passage = createTrackPassage(this.targetBiome, kind);
    passage.position.set(0, 0, spawnZ);
    this.passageGroup.add(passage);
    this.activePassage = passage;
    this.terrainDirty = true;
    const flatHalf = (passage.userData.flatLength || passage.userData.length || 32) * 0.58;
    const fullHalf = (passage.userData.length || passage.userData.flatLength || 32) * 0.5 + 3.0;
    // Suppress overlapping OFF-SCREEN props, terrains, poles & arches across the full elevation ramp span!
    for (const p of this.props) {
      if (Math.abs(p.position.z - spawnZ) < flatHalf) p.visible = false;
    }
    for (const tf of this.terrains) {
      if (Math.abs(tf.position.z - spawnZ) < flatHalf + 3.5) tf.visible = false;
    }
    for (const pl of this.poles) {
      if (Math.abs(pl.position.z - spawnZ) < fullHalf) pl.visible = false;
    }
    for (const a of this.arches) {
      if (Math.abs(a.position.z - spawnZ) < fullHalf) {
        a.userData.waitWrap = true;
        a.visible = false;
      }
    }
    for (const h of this.horizons) {
      if (h.position.z < -26 && this._isHorizonBlockedByPassage(h.position.z)) h.visible = false;
    }
  }

  /**
   * Returns true ONLY after all train cars have completed the 22-unit Y-turn curve AND the entire
   * switch throat + diverging unchosen Y-branch have naturally swept OFF-SCREEN behind/beside the viewport!
   */
  isForkOffscreenBehind() {
    if (!this.forkGroup) return true;
    const n = this.carMeshes.length;
    const tailOffset = n > 0 ? 1.98 + (n - 1) * 1.64 : 0;
    const minCurveClearS = FORK_CURVE_LEN + 0.5 + tailOffset;
    // Wait until ALL cars straighten onto the diverging Y-leg AND the 10-unit guide-stripe / ground crossfade finishes!
    if (this.forkArcS < minCurveClearS + 10.5) return false;
    this.camera.updateMatrixWorld();
    this.worldPivot.updateMatrixWorld(true);
    const unchosenSide = this.forkTurnSide === -1 ? 1 : -1;
    const chosenEnd = sampleForkBranch(FORK_CURVE_LEN, this.forkTurnSide || 1);
    const unchosenA = sampleForkBranch(10, unchosenSide);
    const unchosenB = sampleForkBranch(26, unchosenSide);
    const checkPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(chosenEnd.x, 0, chosenEnd.z),
      new THREE.Vector3(unchosenA.x, 0, unchosenA.z),
      new THREE.Vector3(unchosenB.x, 0, unchosenB.z),
    ];
    let allOff = true;
    for (const lp of checkPts) {
      const wp = lp.clone();
      this.forkGroup.localToWorld(wp);
      wp.project(this.camera);
      if (!(wp.x < -1.12 || wp.x > 1.12 || wp.y < -1.12 || wp.z > 1.0)) {
        allOff = false;
        break;
      }
    }
    return allOff || this.forkArcS >= minCurveClearS + 44;
  }

  _applyForkClearanceToProp(p, fzOrigin) {
    const px = p.userData.baseX ?? p.position.x;
    const pzRel = p.position.z - fzOrigin;
    if (pzRel > 4.5) {
      if (!isOutsideTrackCorridor(px)) p.visible = false;
      return;
    }
    const rightOfLeft = isPointRightOfLeftForkBranch(px, pzRel, 5.4);
    const banV = this.forkTurnSide !== 1;
    const clear =
      isPointClearOfForkBranch(px, pzRel, -1, 5.8, 6.8) &&
      isPointClearOfForkBranch(px, pzRel, 1, 5.8, 6.8) &&
      !(banV && p.userData.farSideOnly && rightOfLeft);
    if (!clear) {
      p.visible = false;
    } else if (!p.userData.migrateSpeed && !(this.forkTurnSide === 1 && p.userData.farSideOnly) && isPointRightOfLeftForkBranch(px, pzRel, 0.5) && p.scale.y > p.scale.x * 0.65) {
      p.scale.y = p.scale.x * 0.52;
    }
  }

  _applyForkClearanceToTerrain(tf, fzOrigin) {
    const tx = tf.userData.baseX ?? tf.position.x;
    const tzRel = tf.position.z - fzOrigin;
    if (tzRel > 4.5) {
      if (Math.abs(tx) < 10.6) tf.visible = false;
      return;
    }
    const rightOfLeft = isPointRightOfLeftForkBranch(tx, tzRel, 10.8);
    const banV = this.forkTurnSide !== 1;
    const clear =
      isPointClearOfForkBranch(tx, tzRel, -1, 11.0, 11.0) &&
      isPointClearOfForkBranch(tx, tzRel, 1, 11.0, 11.0) &&
      !(banV && tf.userData.farSideOnly && rightOfLeft);
    if (!clear) tf.visible = false;
  }

  _applyForkClearanceToHorizon(h, fzOrigin) {
    const hx = h.userData.baseX ?? h.position.x;
    const hzRel = h.position.z - fzOrigin;
    if (hzRel > 4.5) return;
    const rightOfLeft = isPointRightOfLeftForkBranch(hx, hzRel, 19);
    const banV = this.forkTurnSide !== 1;
    const clear =
      isPointClearOfForkBranch(hx, hzRel, -1, 22, 22) &&
      isPointClearOfForkBranch(hx, hzRel, 1, 22, 22) &&
      !(banV && rightOfLeft);
    if (!clear) h.visible = false;
  }

  spawnTrackFork(leftAccent = '#ffe066', rightAccent = '#c490ff') {
    this.clearTrackFork(false);
    this.forkGroup = createTrackForkGroup(leftAccent, rightAccent);
    const tailOffset = this.carMeshes.length > 0 ? 1.98 + (this.carMeshes.length - 1) * 1.64 : 0;
    // Place the ENTIRE spatial straightening/leveling transition [forkZ, forkZ + straightLead + fadeLen]
    // strictly OFF-SCREEN ahead (past far-background mountains AND any currently visible passage!) so ZERO
    // already-visible terrain, curves, hills, bridges, or scenery EVER change when encountering a Y-fork!
    let offZ = Math.min(-64, this.getOffscreenAheadZ(26));
    for (let pi = 0; pi < 2; pi++) {
      const pass = pi === 0 ? this.activePassage : this.departingPassage;
      if (!pass) continue;
      const ev = pass.userData.elev;
      const span = ev
        ? (ev.halfFlat ?? 18) + (ev.rampLen ?? 16) + 32
        : (pass.userData.length || 36) * 0.5 + 34;
      const passFarZ = pass.position.z - span;
      if (passFarZ < offZ) offZ = passFarZ;
    }
    this.forkFadeLen = 28;
    this.forkStraightLead = Math.max(10, Math.ceil(tailOffset) + 6);
    this.forkZ = offZ - this.forkFadeLen - this.forkStraightLead;
    this.forkArcS = 0;
    this.forkInTurn = false;
    this.forkTurnSide = 0;
    this.forkTurnProgress = 0;
    this.forkLocoX = 0;
    this.forkYaw = 0;
    this.forkGroup.position.set(0, 0, this.forkZ);
    this.worldPivot.add(this.forkGroup);
    this.terrainDirty = true;

    // One-time OFF-SCREEN diverging Y-corridor clearance strictly ahead of forkZ (z <= forkZ + 4.5 is far off-screen!).
    // Never touches or hides any already-visible scenery!
    const fzOrigin = this.forkZ;
    for (const p of this.props) {
      if (p.position.z <= offZ + 4) p.userData._gCacheS = undefined;
      this._applyForkClearanceToProp(p, fzOrigin);
    }
    for (const tf of this.terrains) {
      if (tf.position.z <= offZ + 4) tf.userData._gCacheS = undefined;
      this._applyForkClearanceToTerrain(tf, fzOrigin);
    }
    for (const h of this.horizons) {
      if (h.position.z <= offZ + 4) h.userData._gCacheS = undefined;
      this._applyForkClearanceToHorizon(h, fzOrigin);
    }
  }

  _isWorldPointInView(wx, wy, wz, padNdc = 1.38) {
    const pBase = new THREE.Vector3(wx, 0, wz).project(this.camera);
    if (pBase.z >= -1.0 && pBase.z <= 1.0 && Math.abs(pBase.x) <= padNdc && Math.abs(pBase.y) <= padNdc) {
      return true;
    }
    if (wy > 0.1) {
      const pTop = new THREE.Vector3(wx, wy, wz).project(this.camera);
      if (pTop.z >= -1.0 && pTop.z <= 1.0 && Math.abs(pTop.x) <= padNdc && Math.abs(pTop.y) <= padNdc) {
        return true;
      }
    }
    return false;
  }

  setForkPreview(side) {
    if (!this.forkGroup) return;
    const { leftGlowMat, rightGlowMat, switchArrow } = this.forkGroup.userData;
    if (leftGlowMat) leftGlowMat.opacity = side === -1 ? 0.98 : side === 1 ? 0.25 : 0.65;
    if (rightGlowMat) rightGlowMat.opacity = side === 1 ? 0.98 : side === -1 ? 0.25 : 0.65;
    if (switchArrow) switchArrow.rotation.y = side === -1 ? 0.45 : side === 1 ? -0.45 : 0;
  }

  _populateRightForkFarFlank() {
    if (!this.forkGroup || this.forkTurnSide !== 1) return;
    this.camera.updateMatrixWorld();
    this.worldPivot.updateMatrixWorld(true);
    const fzOrigin = this.forkGroup.position.z;
    const tmpW = new THREE.Vector3();

    const tryPlaceAlongRightFarFlank = (obj, sMin, sMax, offMin, offRange, checkY, mNeg, mPos, seed, checkWater, kind) => {
      for (let attempt = 0; attempt < 6; attempt++) {
        const h1 = sceneryHash(seed + attempt * 11.73);
        const h2 = sceneryHash(seed * 1.91 + attempt * 7.37 + 3.1);
        const s = sMin + h1 * (sMax - sMin);
        const off = offMin + h2 * offRange;
        const B = sampleForkBranch(s, 1);
        // Far (-X) background flank of the Right (+1) branch: left-hand normal (-cos yaw, -sin yaw)
        const lx = B.x - Math.cos(B.yaw) * off;
        const lzRel = B.z - Math.sin(B.yaw) * off;
        const lz = fzOrigin + lzRel;
        if (
          !isPointClearOfForkBranch(lx, lzRel, -1, mNeg, mPos) ||
          !isPointClearOfForkBranch(lx, lzRel, 1, mNeg, mPos)
        ) {
          continue;
        }
        if (checkWater && this._getWaterOverlap(lx, lz, 0.95)) continue;
        // Seat firmly onto the standing Y-fork mountains (never buried at y = 0!)
        let placeY = 0;
        if (kind === 'terrain') {
          const sr = (obj.userData.waterRadius || 2.8) * obj.scale.x;
          // Reject candidates overlapping any already-visible terrain feature (prevents overlapping pond clusters!)
          let overlapped = false;
          for (let j = 0; j < this.terrains.length; j++) {
            const other = this.terrains[j];
            if (!other.visible || other === obj) continue;
            const oR = (other.userData.waterRadius || 2.8) * other.scale.x;
            const minD = sr + oR + 1.2;
            const dx = lx - other.position.x;
            const dz = lz - other.position.z;
            if (dx * dx + dz * dz < minD * minD) {
              overlapped = true;
              break;
            }
          }
          if (overlapped) continue;
          // For water ponds, also reject candidates overlapping already-visible props (zero props stranded inside ponds!)
          if (obj.userData.waterRadius) {
            const pMinD = sr + 1.25;
            const pMinSq = pMinD * pMinD;
            for (let j = 0; j < this.props.length; j++) {
              const pr = this.props[j];
              if (!pr.visible) continue;
              const dx = lx - pr.position.x;
              const dz = lz - pr.position.z;
              if (dx * dx + dz * dz < pMinSq) {
                overlapped = true;
                break;
              }
            }
            if (overlapped) continue;
          }
          const rel = this._sampleRelief(lx, lz, sr);
          if (rel.span > (obj.userData.waterRadius ? 0.22 : 0.72)) continue;
          placeY = obj.userData.waterRadius ? rel.maxY + 0.02 : rel.minY - 0.1;
        } else if (kind === 'prop') {
          const isMig = !!obj.userData.migrateSpeed;
          const sr = (isMig ? 1.45 : 1.15) * Math.max(0.75, obj.scale.x);
          const rel = this._sampleRelief(lx, lz, sr);
          if (rel.span > (isMig ? 0.78 : 0.85) * Math.max(0.8, obj.scale.x)) continue;
          placeY = rel.gy - Math.min(0.68 * obj.scale.y, Math.max(0, rel.gy - rel.minY) * 0.95);
        } else if (kind === 'horizon') {
          const hasSelfBob = obj.userData.bobbers && obj.userData.bobbers.some((b) => b.mesh === obj);
          if (!hasSelfBob) {
            const rel = this._sampleRelief(lx, lz, 5.2 * obj.scale.x);
            if (rel.span > 6.5) continue;
            placeY = rel.minY - 0.45;
          }
        }
        tmpW.set(lx, placeY, lz).applyMatrix4(this.worldPivot.matrixWorld);
        if (this._isWorldPointInView(tmpW.x, placeY + checkY, tmpW.z, 1.12)) continue;
        obj.userData.baseX = lx;
        obj.userData._gCacheS = undefined;
        obj.position.set(lx, placeY, lz);
        obj.visible = true;
        return true;
      }
      return false;
    };

    // First populate terrains (e.g., Metro multi-tower city blocks) so subsequent prop water checks see final terrain positions!
    let tIdx = 0;
    for (let i = 0; i < this.terrains.length; i++) {
      const tf = this.terrains[i];
      if (tf.visible) continue;
      if (!tf.userData.farSideOnly && i % 2 !== 0) continue;
      const segStart = 30 + (tIdx % 14) * 10.5;
      tIdx++;
      tryPlaceAlongRightFarFlank(tf, segStart, segStart + 14, 11.6, 15.0, 2.5, 11.4, 11.4, i * 6.41 + 1.9, false, 'terrain');
    }

    // Populate hidden far-side props (e.g., Metro skyscrapers & billboards, forest pines) along the Right branch's far flank!
    let pIdx = 0;
    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (p.visible) continue;
      if (!p.userData.farSideOnly && i % 3 !== 0) continue;
      const segStart = 24 + (pIdx % 32) * 4.8;
      pIdx++;
      if (tryPlaceAlongRightFarFlank(p, segStart, segStart + 8, 6.2, 16.5, 4.5, 6.2, 7.2, i * 5.29 + 2.3, true, 'prop')) {
        if (p.userData.migrateSpeed) {
          p.rotation.y = p.userData.migrateDir === -1 ? 0 : Math.PI;
        }
      }
    }

    // Populate hidden mid-far monumental horizons across the Right branch's far skyline!
    let hIdx = 0;
    for (let i = 0; i < this.horizons.length; i++) {
      const h = this.horizons[i];
      if (h.visible) continue;
      const segStart = 42 + (hIdx % 10) * 15.0;
      hIdx++;
      tryPlaceAlongRightFarFlank(h, segStart, segStart + 18, 42.0, 26.0, 12.0, 22.0, 22.0, i * 8.17 + 4.1, false, 'horizon');
    }
  }

  startForkTurn(side) {
    if (!this.forkGroup) return;
    this.forkTurnSide = side === -1 ? -1 : 1;
    this.forkTurnProgress = 0;
    this.setForkPreview(this.forkTurnSide);
    if (this.forkTurnSide === 1) {
      this._populateRightForkFarFlank();
    }
  }

  _relocateOffscreenAheadZ(x, y, minZ, padNdc, seed) {
    const floorZ = minZ + 0.5;
    let safeMaxZ = floorZ;
    let foundOffscreen = false;
    for (let z = -22; z >= floorZ; z -= 4) {
      if (!this._isWorldPointInView(x, y, z, padNdc)) {
        safeMaxZ = z;
        foundOffscreen = true;
        break;
      }
    }
    if (foundOffscreen) {
      const band = Math.max(0, safeMaxZ - floorZ);
      // Distribute uniformly across the ENTIRE off-screen ahead span [floorZ, safeMaxZ] (zero horizon clumping!)
      const h = sceneryHash(seed);
      const zPos = band <= 0 ? floorZ : safeMaxZ - h * band;
      return { z: zPos, ok: true };
    }
    // Far-side vanishing-point fallback: spread evenly across a wide 54-unit deep horizon band (never clumped!)
    const fallbackSpan = Math.max(12, Math.min(54, -72 - floorZ));
    const zPos = floorZ + sceneryHash(seed) * fallbackSpan;
    return { z: zPos, ok: true };
  }

  clearTrackFork(preserveWorldShift = false) {
    // Redundant cleanup call after fork is already cleared: do NOT flip hidden corridor props/poles back to visible!
    if (
      !this.forkGroup &&
      !this.forkInTurn &&
      Math.abs(this.forkLocoX) < 1e-6 &&
      Math.abs(this.forkYaw) < 1e-6 &&
      this.forkTurnSide === 0
    ) {
      return;
    }

    // Bake current world-space positions of props, terrains & horizons BEFORE resetting worldPivot to identity!
    const bakedYaw = preserveWorldShift ? this.worldPivot.rotation.y : 0;
    const hasRigidTransform = preserveWorldShift && (this.forkInTurn || Math.abs(bakedYaw) > 1e-4);
    this.worldPivot.updateMatrixWorld(true);
    const propWorldPos = hasRigidTransform
      ? this.props.map((p) => {
          const v = new THREE.Vector3();
          p.getWorldPosition(v);
          return { x: v.x, y: v.y, z: v.z, vis: p.visible };
        })
      : null;
    const terrainWorldPos = hasRigidTransform
      ? this.terrains.map((tf) => {
          const v = new THREE.Vector3();
          tf.getWorldPosition(v);
          return { x: v.x, y: v.y, z: v.z, vis: tf.visible };
        })
      : null;
    const horizonWorldPos = hasRigidTransform
      ? this.horizons.map((h) => {
          const v = new THREE.Vector3();
          h.getWorldPosition(v);
          return { x: v.x, y: v.y, z: v.z, vis: h.visible };
        })
      : null;

    // Capture exact rigid inverse transform BEFORE resetting worldPivot so visible Y-fork mountains
    // continue scrolling with 0.000mm snap while new straight-ahead mountains stream in strictly off-screen!
    if (hasRigidTransform) {
      const offZ = Math.min(-68, this.getOffscreenAheadZ(28));
      this.postForkWarp = {
        px: this.worldPivot.position.x,
        pz: this.worldPivot.position.z,
        cy: Math.cos(bakedYaw),
        sy: Math.sin(bakedYaw),
        fzAtExit: 0,
        oldScrollZ: this.worldScrollZ,
        exitScrollZ: this.worldScrollZ,
        frontierS: offZ - this.worldScrollZ,
        baseStyle: (this.baseBiome || this.targetBiome)?.propStyle || 'forest',
        nextStyle: this.nextBiome?.propStyle || null,
        biomeFrontierS: this.biomeFrontierS,
      };
    } else {
      this.postForkWarp = null;
      this.groundShaderUniforms.uHasForkWarp.value = 0.0;
    }

    if (this.forkGroup) {
      this.worldPivot.remove(this.forkGroup);
      disposeObject(this.forkGroup);
      this.forkGroup = null;
    }

    this.worldPivot.position.set(0, 0, 0);
    this.worldPivot.rotation.set(0, 0, 0);
    this.horizonGroup.rotation.set(0, 0, 0);
    this.horizonGroup.position.set(0, 0, 0);
    if (hasRigidTransform) {
      // Preserve exact world heading seamlessly on Sky Dome, Celestials & 360° Panorama Ring (ZERO snap!)
      this.worldHeadingYaw += bakedYaw;
    }

    this.forkTurnSide = 0;
    this.forkTurnProgress = 0;
    this.forkArcS = 0;
    this.forkInTurn = false;
    this.forkLocoX = 0;
    this.forkYaw = 0;
    this.elevBlend = 1;
    this.trackElevBlend = 1;
    this.curveBlend = 1;
    this._lastGroundGridIdx = null;
    this._lastRibbonGridIdx = null;
    this.terrainDirty = true;
    this.curTrainElevY = 0;
    this.curTrainCurveX = 0;
    for (const tf of this.terrains) tf.userData._gCacheS = undefined;
    for (const p of this.props) p.userData._gCacheS = undefined;
    for (const h of this.horizons) h.userData._gCacheS = undefined;
    if (this.mainTrackGroup) {
      this.mainTrackGroup.position.set(0, 0, -5);
    }
    for (let i = 0; i < this.ties.length; i++) {
      this.ties[i].visible = true;
      this.ties[i].position.set(0, 0.045, 92 - i * 1.4);
    }

    this.camera.updateMatrixWorld();
    const rearZ = this.carMeshes.length > 0 ? 1.98 + (this.carMeshes.length - 1) * 1.64 + 1.25 : 1.4;
    const visMinZ = Math.min(-75, this.getOffscreenAheadZ(8));
    const visMaxZ = Math.max(48, rearZ + 14);
    for (let i = 0; i < this.terrains.length; i++) {
      const tf = this.terrains[i];
      if (terrainWorldPos) {
        const wt = terrainWorldPos[i];
        tf.position.set(wt.x, wt.y, wt.z);
        tf.rotation.y += bakedYaw;
        const onScreen = wt.vis && this._isWorldPointInView(wt.x, 2.5, wt.z, 1.38);
        if (onScreen) {
          // Keep every currently visible on-screen terrain locked at its exact baked pixel (ZERO pop, ZERO vanish!)
          tf.visible = Math.abs(tf.position.x) >= 9.6;
        } else {
          while (tf.position.z > 86) tf.position.z -= TERRAIN_SPAN;
          while (tf.position.z < 86 - TERRAIN_SPAN) tf.position.z += TERRAIN_SPAN;
          if (tf.userData.farSideOnly && (tf.position.x > -10.6 || tf.position.x < -30)) {
            tf.position.x = -(11.2 + sceneryHash(i * 4.91) * 14);
          } else if (!tf.userData.farSideOnly && (Math.abs(tf.position.x) < 10.6 || Math.abs(tf.position.x) > 30)) {
            const side = i % 2 === 0 ? -1 : 1;
            tf.position.x = side * (11.2 + sceneryHash(i * 4.91) * 14);
          }
          // Only relocate if wrap landed inside the visible frustum; split evenly between off-screen ahead & behind camera (1.0× natural density!)
          if (this._isWorldPointInView(tf.position.x, 2.5, tf.position.z, 1.04)) {
            if (i % 2 === 1 && visMaxZ < 84) {
              tf.position.z = visMaxZ + sceneryHash(i * 6.17 + 1.3) * (85 - visMaxZ);
            } else {
              const rel = this._relocateOffscreenAheadZ(tf.position.x, 2.5, 86 - TERRAIN_SPAN, 1.04, i * 6.17 + 1.3);
              tf.position.z = rel.z;
            }
          }
          // Verify slope & separation from visible terrains/props before unhiding relocated terrain features!
          const tfSampleR = (tf.userData.waterRadius || 2.8) * tf.scale.x;
          const tfRel = this._sampleRelief(tf.position.x, tf.position.z, tfSampleR);
          const tfMaxSpan = tf.userData.waterRadius ? 0.22 : 0.72;
          let tfBlocked = tfRel.span > tfMaxSpan;
          if (!tfBlocked) {
            for (let j = 0; j < this.terrains.length; j++) {
              if (j === i) continue;
              const other = this.terrains[j];
              const oVis = j < i ? other.visible : terrainWorldPos[j].vis;
              if (!oVis) continue;
              const ox = j < i ? other.position.x : terrainWorldPos[j].x;
              const oz = j < i ? other.position.z : terrainWorldPos[j].z;
              const oR = (other.userData.waterRadius || 2.8) * other.scale.x;
              const minD = tfSampleR + oR + 1.2;
              const dx = tf.position.x - ox;
              const dz = tf.position.z - oz;
              if (dx * dx + dz * dz < minD * minD) {
                tfBlocked = true;
                break;
              }
            }
          }
          if (!tfBlocked && tf.userData.waterRadius && propWorldPos) {
            const pMinD = tfSampleR + 1.25;
            const pMinSq = pMinD * pMinD;
            for (let j = 0; j < propWorldPos.length; j++) {
              const wp = propWorldPos[j];
              if (!wp.vis) continue;
              const dx = tf.position.x - wp.x;
              const dz = tf.position.z - wp.z;
              if (dx * dx + dz * dz < pMinSq) {
                tfBlocked = true;
                break;
              }
            }
          }
          if (tfBlocked) {
            tf.visible = false;
          } else {
            tf.position.y = tf.userData.waterRadius ? tfRel.maxY + 0.02 : tfRel.minY - 0.1;
            tf.visible = true;
          }
        }
        tf.userData.baseX = tf.position.x;
      } else {
        if (Math.abs(tf.position.x) < 10.6) {
          tf.position.x = (tf.position.x >= 0 ? 1 : -1) * (11.0 + Math.abs(tf.position.x) * 0.5);
        }
        tf.userData.baseX = tf.position.x;
        tf.visible = true;
      }
    }

    for (let i = 0; i < this.props.length; i++) {
      const p = this.props[i];
      if (propWorldPos) {
        const wp = propWorldPos[i];
        p.position.set(wp.x, wp.y, wp.z);
        p.rotation.y += bakedYaw;
        const onScreen = wp.vis && this._isWorldPointInView(wp.x, 4.5, wp.z, 1.38);
        if (onScreen) {
          p.userData.baseX = p.position.x;
          p.visible = isOutsideTrackCorridor(p.position.x) && !this._getWaterOverlap(p.position.x, p.position.z, 0.85);
        } else {
          while (p.position.z > 88) p.position.z -= PROP_SPAN;
          while (p.position.z < 88 - PROP_SPAN) p.position.z += PROP_SPAN;
          if (p.position.x < -26) p.position.x = -26 + ((p.position.x + 26) % 52 + 52) % 52;
          else if (p.position.x > 26) p.position.x = -26 + ((p.position.x + 26) % 52 + 52) % 52;
          if (p.userData.farSideOnly && p.position.x > -4.8) {
            p.position.x = -(5.4 + sceneryHash((p.userData.slotIdx || i + 1) * 4.3) * 14);
          } else if (!isOutsideTrackCorridor(p.position.x)) {
            p.position.x = pushOutsideTrackCorridor(p.position.x, p.userData.slotIdx || i + 1);
          }
          if (p.position.x > 0 && !p.userData.migrateSpeed && p.scale.y > p.scale.x * 0.6) {
            p.scale.y = p.scale.x * 0.5;
          }
          if (p.userData.migrateSpeed) {
            p.rotation.y = p.userData.migrateDir === -1 ? 0 : Math.PI;
          }
          // Only relocate if wrap landed inside the visible frustum; split evenly between off-screen ahead & behind camera (1.0× natural density!)
          if (this._isWorldPointInView(p.position.x, 4.5, p.position.z, 1.04)) {
            const seed = (p.userData.slotIdx || i + 1) * 5.73 + 2.7;
            if (i % 2 === 1 && visMaxZ < 86) {
              p.position.z = visMaxZ + sceneryHash(seed) * (87 - visMaxZ);
            } else {
              const rel = this._relocateOffscreenAheadZ(p.position.x, 4.5, 88 - PROP_SPAN, 1.04, seed);
              p.position.z = rel.z;
            }
          }
          p.userData.baseX = p.position.x;
          p.visible = this._resolveWaterClearance(p, p.userData.slotIdx || i + 1);
        }
      } else {
        if (p.position.x < -26) p.position.x += 52;
        else if (p.position.x > 26) p.position.x -= 52;
        if (!isOutsideTrackCorridor(p.position.x)) {
          p.position.x = pushOutsideTrackCorridor(p.position.x, p.userData.slotIdx || i + 1);
        }
        p.userData.baseX = p.position.x;
        p.visible = this._resolveWaterClearance(p, p.userData.slotIdx || i + 1);
      }
    }

    if (horizonWorldPos) {
      for (let i = 0; i < this.horizons.length; i++) {
        const h = this.horizons[i];
        const wh = horizonWorldPos[i];
        h.position.set(wh.x, wh.y, wh.z);
        h.rotation.y += bakedYaw;
        const onScreen = wh.vis && this._isWorldPointInView(wh.x, 12.0, wh.z, 1.42);
        if (onScreen) {
          // Keep every visible mid-far landmark locked in place — NEVER pop or vanish on exit!
          h.visible = Math.abs(h.position.x) >= 16;
        } else {
          while (h.position.z > 90) h.position.z -= HORIZON_SPAN;
          while (h.position.z < 90 - HORIZON_SPAN) h.position.z += HORIZON_SPAN;
          if (h.position.x > -42 || h.position.x < -76) {
            h.position.x = -(44 + sceneryHash(i * 6.37) * 30);
          }
          if (this._isWorldPointInView(h.position.x, 12.0, h.position.z, 1.06)) {
            if (i % 2 === 1 && visMaxZ < 88) {
              h.position.z = visMaxZ + sceneryHash(i * 7.13 + 3.1) * (89 - visMaxZ);
            } else {
              const rel = this._relocateOffscreenAheadZ(h.position.x, 12.0, 90 - HORIZON_SPAN, 1.06, i * 7.13 + 3.1);
              h.position.z = rel.z;
            }
          }
          h.visible = true;
        }
        h.userData.baseX = h.position.x;
      }
    } else {
      for (let i = 0; i < this.horizons.length; i++) {
        const h = this.horizons[i];
        if (h.position.x > -42 || h.position.x < -76) {
          h.position.x = -(44 + sceneryHash(i * 6.37) * 30);
        }
        h.userData.baseX = h.position.x;
        h.visible = true;
      }
    }

    for (let i = 0; i < this.arches.length; i++) {
      const a = this.arches[i];
      if (preserveWorldShift && a.position.z > visMinZ && a.position.z < visMaxZ) {
        a.userData.waitWrap = true;
        a.visible = false;
      } else {
        a.userData.waitWrap = false;
      }
    }
    for (let i = 0; i < this.poles.length; i++) {
      const pl = this.poles[i];
      pl.position.set(-2.35, 0, 82 - i * 12);
      pl.visible = !preserveWorldShift || pl.position.z < visMinZ || pl.position.z > visMaxZ;
    }
    if (this.loco) {
      this.loco.position.set(0, 0, 0);
      this.loco.rotation.y = 0;
    }
    for (let i = 0; i < this.carMeshes.length; i++) {
      const m = this.carMeshes[i];
      m.position.set(0, 0, 1.98 + i * 1.64);
      m.rotation.y = 0;
    }
  }

  getGateScreenPos() {
    const z = this.gateMesh ? this.gateZ : -10;
    const x = this.getTrackCurveAtZ(z).x;
    const y = this.getEnemyTargetY() + 0.95;
    const p = new THREE.Vector3(x, y, z).project(this.camera);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    return {
      x: ((p.x + 1) * 0.5) * w,
      y: ((1 - p.y) * 0.5) * h,
    };
  }

  getLocoScreenPos() {
    const x = this.getTrackCurveAtZ(-0.25).x;
    const y = this.getTrackProfileAtZ(-0.25).y + 2.15;
    const p = new THREE.Vector3(x, y, -0.25).project(this.camera);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    return {
      x: ((p.x + 1) * 0.5) * w,
      y: ((1 - p.y) * 0.5) * h,
    };
  }

  getCarScreenPos(carIdx) {
    const p = this.getCarWorldPos(carIdx).clone();
    p.y += 0.72;
    p.project(this.camera);
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    return {
      x: ((p.x + 1) * 0.5) * w,
      y: ((1 - p.y) * 0.5) * h,
    };
  }

  getCarWorldPos(carIdx) {
    const m = this.carMeshes[carIdx] || this.loco;
    const p = new THREE.Vector3(0, 1.32, 0);
    m.localToWorld(p);
    return p;
  }

  addShake(amount) {
    if (!this.reducedMotion) this.shake = Math.max(this.shake, amount);
  }

  spawnMergeBurst(carIdx, tier) {
    const pos = this.getCarWorldPos(carIdx);
    const col = tier >= 3 ? '#ffe866' : '#c8eaff';
    this._burstDebris(pos, col, tier >= 3 ? 28 : 16);
    this._burstDebris(pos, '#ffffff', 10);
    this.addShake(tier >= 3 ? 0.28 : 0.16);
  }

  spawnFxSprite(pos, color = '#ffe588', opts = {}) {
    const cap = this.reducedMotion ? 24 : 120;
    if (this.fxSprites.length >= cap) return;
    const isStar = opts.star !== false;
    const mat = new THREE.SpriteMaterial({
      map: isStar ? this.starFlareTex : this.softGlowTex,
      color,
      transparent: true,
      opacity: opts.opacity ?? 0.95,
      blending: opts.normalBlend ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    sp.position.copy(pos);
    const startScale = opts.startScale ?? 0.7;
    sp.scale.setScalar(startScale);
    if (opts.angle) mat.rotation = opts.angle;
    this.scene.add(sp);
    this.fxSprites.push({
      sprite: sp,
      mat,
      vx: opts.vx || 0,
      vy: opts.vy || 0,
      vz: opts.vz || 0,
      drag: opts.drag ?? 2.2,
      grav: opts.grav ?? 0,
      startScale,
      endScale: opts.endScale ?? 0.05,
      spin: opts.spin || 0,
      baseOp: opts.opacity ?? 0.95,
      life: 0,
      maxLife: opts.maxLife ?? 0.28,
    });
  }

  _spawnSparkShower(pos, primaryCol, accentCol, count = 8, speed = 5.5, opts = {}) {
    const actual = this.reducedMotion ? Math.min(2, count) : Math.min(count, Math.max(0, 120 - this.fxSprites.length));
    for (let i = 0; i < actual; i++) {
      const ang = (i / Math.max(1, actual)) * Math.PI * 2 + (Math.random() - 0.5) * 0.65;
      const elev = (opts.upBias ?? 0.35) + (Math.random() - 0.35) * 1.1;
      const spd = speed * (0.55 + Math.random() * 0.75);
      const col = i % 3 === 0 ? accentCol : primaryCol;
      const inward = !!opts.inward;
      const spawnPos = inward
        ? pos.clone().add(new THREE.Vector3(Math.cos(ang) * 2.1, (Math.random() - 0.5) * 1.8, Math.sin(ang) * 2.1))
        : pos.clone();
      const vx = inward ? (pos.x - spawnPos.x) * 3.4 : Math.cos(ang) * spd;
      const vy = inward ? (pos.y - spawnPos.y) * 3.4 : elev * spd;
      const vz = inward ? (pos.z - spawnPos.z) * 3.4 : Math.sin(ang) * spd * 0.75;
      this.spawnFxSprite(spawnPos, col, {
        star: i % 2 === 0,
        normalBlend: i % 2 === 1,
        vx,
        vy,
        vz,
        drag: inward ? 0.6 : opts.drag ?? 3.2,
        grav: opts.grav ?? -5.2,
        startScale: (opts.size ?? 0.62) * (0.75 + Math.random() * 0.5),
        endScale: 0.04,
        spin: (Math.random() - 0.5) * 6,
        opacity: 0.96,
        maxLife: (opts.life ?? 0.36) * (0.8 + Math.random() * 0.4),
      });
    }
  }

  _spawnBeamSegment(a, b, radius, color, maxLife = 0.24, opacity = 0.95, shrinkWidth = true, normalBlend = false) {
    const cap = this.reducedMotion ? 16 : 48;
    if (this.beams.length >= cap) return;
    const diff = b.clone().sub(a);
    const len = Math.max(0.08, diff.length());
    const mid = a.clone().addScaledVector(diff, 0.5);
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      blending: normalBlend ? THREE.NormalBlending : THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this.fxGeos.beamUnitCyl, mat);
    mesh.position.copy(mid);
    mesh.quaternion.copy(quat);
    mesh.scale.set(radius, len, radius);
    this.scene.add(mesh);
    this.beams.push({
      line: mesh,
      geo: null,
      mat,
      baseRad: shrinkWidth ? radius : 0,
      baseLen: len,
      baseOp: opacity,
      life: 0,
      maxLife,
    });
  }

  spawnMuzzleFlash(pos, color = '#ffe588', scale = 1.0, tier = 1) {
    const tierBoost = tier >= 3 ? 1.32 : tier >= 2 ? 1.15 : 1.0;
    const s = scale * tierBoost;
    this.spawnFxSprite(pos, color, {
      star: false,
      normalBlend: true,
      startScale: 0.95 * s,
      endScale: 2.25 * s,
      opacity: 0.84,
      maxLife: 0.19,
    });
    this.spawnFxSprite(pos, '#ffffff', {
      star: true,
      startScale: 0.9 * s,
      endScale: 2.15 * s,
      spin: 4.5,
      opacity: 0.96,
      maxLife: 0.16,
    });
    if (tier >= 2 && !this.reducedMotion) {
      this.spawnShockRing(pos, tier >= 3 ? '#ffdf66' : color, 1.45 * s, 0.2, false, { thin: true, startScale: 0.25 });
    }
  }

  spawnShockRing(pos, color = '#ffe588', endScale = 3.2, maxLife = 0.34, faceUp = false, opts = {}) {
    const cap = this.reducedMotion ? 12 : 44;
    if (this.shockRings.length >= cap) return;
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: opts.opacity ?? 0.9,
      blending: opts.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      depthWrite: false,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    });
    const geo = opts.geo || (opts.thin ? this.fxGeos.ringThin : this.ringFxGeo);
    const ring = new THREE.Mesh(geo, mat);
    ring.position.copy(pos);
    if (faceUp) ring.rotation.x = Math.PI / 2;
    if (opts.rotX !== undefined) ring.rotation.x = opts.rotX;
    if (opts.rotY !== undefined) ring.rotation.y = opts.rotY;
    if (opts.rotZ !== undefined) ring.rotation.z = opts.rotZ;
    const startScale = opts.startScale ?? 0.4;
    if (opts.pillar) {
      ring.scale.set(startScale, 0.5, startScale);
    } else {
      ring.scale.setScalar(startScale);
    }
    this.scene.add(ring);
    this.shockRings.push({
      mesh: ring,
      mat,
      life: 0,
      maxLife,
      startScale,
      endScale,
      baseOp: opts.opacity ?? 0.95,
      spinZ: opts.spinZ || 0,
      pillar: !!opts.pillar,
      endHeight: opts.endHeight || 5.2,
    });
  }

  _spawnImpactSpectacle(end, kind, color, tier = 1) {
    const tScale = tier >= 3 ? 1.32 : tier >= 2 ? 1.15 : 1.0;
    const goldCol = tier >= 3 ? '#fff099' : '#ffffff';

    // Radiant core flash + saturated color halo on every ranged impact
    this.spawnFxSprite(end, color, {
      star: false,
      normalBlend: true,
      startScale: 1.45 * tScale,
      endScale: 3.1 * tScale,
      opacity: 0.82,
      maxLife: 0.26,
    });
    this.spawnFxSprite(end, '#ffffff', {
      star: true,
      startScale: 1.15 * tScale,
      endScale: 2.9 * tScale,
      spin: 3.8,
      opacity: 0.96,
      maxLife: 0.22,
    });

    if (kind === 'frost') {
      // Crystalline ice-spike eruption + freezing aura ring + diamond frost motes!
      this.spawnShockRing(end, '#9cf4ff', 3.4 * tScale, 0.34, false, { thin: true });
      this.spawnShockRing(end, '#e0fbff', 2.9 * tScale, 0.3, true, { thin: true });
      const spikes = this.reducedMotion ? 2 : tier >= 3 ? 6 : 4;
      for (let k = 0; k < spikes; k++) {
        const ang = (k / spikes) * Math.PI * 2 + 0.35;
        const p = end.clone().add(new THREE.Vector3(Math.cos(ang) * 0.45, Math.sin(ang) * 0.35, 0.2));
        this.spawnShockRing(p, k % 2 === 0 ? '#a8f6ff' : '#ffffff', 1.65 * tScale, 0.32, false, {
          geo: this.fxGeos.starSpike,
          startScale: 0.45,
          rotZ: ang - Math.PI / 2,
          rotX: (Math.random() - 0.5) * 0.5,
        });
      }
      this._spawnSparkShower(end, '#8cf2ff', '#ffffff', 9, 5.4, { grav: -1.8, size: 0.58, life: 0.42 });
      this._burstDebris(end, '#a8f6ff', 7);
    } else if (kind === 'magma') {
      // Molten eruption pillar + blazing dual fire rings + rising ember fountain!
      const basePos = end.clone();
      basePos.y -= 0.4;
      this.spawnShockRing(basePos, '#ff6a26', 1.45 * tScale, 0.42, false, {
        geo: this.fxGeos.pillarUnit,
        pillar: true,
        startScale: 0.45,
        endHeight: 4.8 * tScale,
        doubleSide: true,
        opacity: 0.85,
      });
      this.spawnShockRing(end, '#ff4818', 3.9 * tScale, 0.36, false);
      this.spawnShockRing(end, '#ffd15c', 3.4 * tScale, 0.32, true, { thin: true });
      this._spawnSparkShower(end, '#ff6b26', '#ffe478', 11, 6.2, { upBias: 0.85, grav: -6.5, size: 0.68, life: 0.44 });
      this._burstDebris(end, '#ff551c', 10);
    } else if (kind === 'vortex') {
      // Gravitational implosion ring -> outward amethyst nova + inward-sucking star motes!
      this.spawnShockRing(end, '#c580ff', 0.28, 0.34, false, { thin: true, startScale: 4.2 * tScale, spinZ: 6.5 });
      this.spawnShockRing(end, '#7a33ff', 4.4 * tScale, 0.4, false, { startScale: 0.35, spinZ: -4.5 });
      this.spawnShockRing(end, '#f0b8ff', 3.5 * tScale, 0.36, true, { thin: true });
      this.spawnShockRing(end, '#5c1fd6', 1.2 * tScale, 0.38, false, {
        geo: this.fxGeos.pillarUnit,
        pillar: true,
        startScale: 0.35,
        endHeight: 4.6 * tScale,
        doubleSide: true,
        opacity: 0.72,
      });
      this._spawnSparkShower(end, '#c580ff', '#fff0ff', 10, 4.8, { inward: true, size: 0.64, life: 0.34 });
      this._burstDebris(end, '#9b4dff', 10);
    } else if (kind === 'mortar') {
      // Multi-layered magenta-gold starburst fireworks blast!
      this.spawnShockRing(end, '#ff5ca8', 3.8 * tScale, 0.34, false);
      this.spawnShockRing(end, '#ffe070', 3.1 * tScale, 0.28, false, { thin: true, rotY: 0.5 });
      this.spawnShockRing(end, '#ff9ad0', 2.8 * tScale, 0.32, true, { thin: true });
      this._spawnSparkShower(end, '#ff6cb8', '#ffe36e', 11, 6.8, { upBias: 0.55, grav: -7.0, size: 0.65, life: 0.4 });
      this._burstDebris(end, '#ff5ca8', 9);
    } else if (kind === 'jackpot') {
      // 777 Imperial Gold Starburst & Coin Glitter Fountain!
      this.spawnShockRing(end, '#ffe852', 4.4 * tScale, 0.38, false);
      this.spawnShockRing(end, '#ffffff', 3.6 * tScale, 0.32, false, { thin: true });
      this.spawnShockRing(end, '#ffd142', 3.8 * tScale, 0.36, true, { thin: true });
      this._spawnSparkShower(end, '#ffe852', '#ffffff', 14, 7.2, { upBias: 0.75, grav: -6.2, size: 0.76, life: 0.46 });
      this._burstDebris(end, '#ffe852', 12);
    } else if (kind === 'boulder') {
      // Flaming meteor impact crater rings + ember shower!
      this.spawnShockRing(end, '#ff8e38', 3.7 * tScale, 0.34, false);
      this.spawnShockRing(end, '#ffd26b', 3.3 * tScale, 0.32, true);
      this._spawnSparkShower(end, '#ff943b', '#ffe685', 10, 6.2, { upBias: 0.6, grav: -7.2, size: 0.64, life: 0.4 });
      this._burstDebris(end, '#ff8a36', 11);
    } else if (kind === 'slash') {
      // Cross-slash blazing crescent impact!
      this.spawnShockRing(end, '#ffaa44', 3.1 * tScale, 0.26, false, {
        geo: this.fxGeos.crescentBlade,
        startScale: 0.7,
        rotZ: 0.75,
        spinZ: 4.0,
      });
      this.spawnShockRing(end, goldCol, 2.7 * tScale, 0.24, false, { thin: true, rotZ: -0.75 });
      this._spawnSparkShower(end, '#ffae47', '#fff4c2', 8, 6.2, { grav: -4.2, size: 0.58, life: 0.32 });
      this._burstDebris(end, '#ff9e42', 7);
    } else if (kind === 'echo') {
      // Refractive holographic cyan-violet prism burst!
      this.spawnShockRing(end, '#58f7ff', 3.2 * tScale, 0.3, false, { thin: true, spinZ: 4.2 });
      this.spawnShockRing(end, '#d48cff', 2.6 * tScale, 0.28, false, { thin: true, rotY: 0.65, spinZ: -4.2 });
      this._spawnSparkShower(end, '#58f7ff', '#e0a8ff', 8, 5.6, { grav: -2.0, size: 0.58, life: 0.36 });
      this._burstDebris(end, '#58f7ff', 7);
    } else {
      // Golden Starlight Cannon (shell) & default
      this.spawnShockRing(end, color, 2.8 * tScale, 0.28, false, { thin: true });
      if (tier >= 2) this.spawnShockRing(end, goldCol, 2.2 * tScale, 0.24, true, { thin: true });
      this._spawnSparkShower(end, color, goldCol, tier >= 3 ? 9 : 6, 5.8, { grav: -4.2, size: 0.56, life: 0.32 });
      this._burstDebris(end, color, 7);
    }
  }

  spawnLightning(carIdx, color = '#6ef6ff', tier = 1) {
    if (this.beams.length >= (this.reducedMotion ? 16 : 48)) return;
    const start = this.getCarWorldPos(carIdx);
    const targetZ = this.gateMesh ? this.gateZ : -14;
    const end = new THREE.Vector3(this.getTrackCurveAtZ(targetZ).x, this.getEnemyTargetY(), targetZ);
    const tScale = tier >= 3 ? 1.28 : tier >= 2 ? 1.14 : 1.0;
    this.spawnMuzzleFlash(start, color, 1.25, tier);

    // Real volumetric 3D jagged lightning bolt (white-hot core + colored plasma jacket) + branching forks!
    const segs = this.reducedMotion ? 4 : 6;
    const mainPts = [start.clone()];
    for (let i = 1; i < segs; i++) {
      const f = i / segs;
      const p = new THREE.Vector3().lerpVectors(start, end, f);
      const jitter = (1.15 + (tier - 1) * 0.25) * Math.sin(f * Math.PI);
      p.x += (Math.random() - 0.5) * jitter * 1.45;
      p.y += (Math.random() - 0.5) * jitter * 0.85 + 0.38;
      mainPts.push(p);
    }
    mainPts.push(end.clone());

    for (let i = 0; i < mainPts.length - 1; i++) {
      this._spawnBeamSegment(mainPts[i], mainPts[i + 1], 0.16 * tScale, color, 0.26, 0.76, true, true);
      this._spawnBeamSegment(mainPts[i], mainPts[i + 1], 0.06 * tScale, '#ffffff', 0.2, 1.0, true, false);
    }

    // Secondary jagged arc + forked sub-bolts!
    if (!this.reducedMotion) {
      const branchCount = tier >= 3 ? 3 : 2;
      for (let b = 0; b < branchCount; b++) {
        const anchorIdx = Math.min(mainPts.length - 2, Math.max(1, 1 + b * 2));
        const bStart = mainPts[anchorIdx];
        const bMid = bStart.clone().lerp(end, 0.52).add(
          new THREE.Vector3((Math.random() - 0.5) * 2.1, (Math.random() - 0.35) * 1.4, (Math.random() - 0.5) * 1.2)
        );
        const bEnd = b === 0 ? end.clone() : bMid.clone().add(new THREE.Vector3((Math.random() - 0.5) * 1.5, -0.4 + Math.random() * 0.9, -0.8));
        const bCol = tier >= 3 && b % 2 === 1 ? '#ffd838' : '#26d8ff';
        this._spawnBeamSegment(bStart, bMid, 0.052 * tScale, bCol, 0.22, 0.88, true, true);
        this._spawnBeamSegment(bMid, bEnd, 0.036 * tScale, bCol, 0.2, 0.78, true, true);
      }
    }

    this.spawnFxSprite(end, '#ffffff', { star: true, startScale: 1.3 * tScale, endScale: 3.0 * tScale, spin: 5, maxLife: 0.2 });
    this.spawnShockRing(end, color, 3.3 * tScale, 0.3, false, { thin: true });
    if (tier >= 2) this.spawnShockRing(end, '#ffffff', 2.4 * tScale, 0.24, true, { thin: true });
    this._spawnSparkShower(end, color, '#ffffff', tier >= 3 ? 10 : 7, 6.2, { grav: -3.2, size: 0.56, life: 0.3 });
    this._burstDebris(end, color, 6);
  }

  spawnProjectile(carIdx, kind = 'boulder', spreadIdx = 0, tier = 1) {
    const cap = kind === 'jackpot' || kind === 'vortex' ? 34 : 28;
    if (this.projectiles.length >= cap) return;
    const start = this.getCarWorldPos(carIdx);
    const color =
      kind === 'frost' ? '#8ef2ff'
      : kind === 'mortar' ? '#ff5ca8'
      : kind === 'magma' ? '#ff551c'
      : kind === 'echo' ? '#58f7ff'
      : kind === 'vortex' ? '#a654ff'
      : kind === 'jackpot' ? '#ffe852'
      : kind === 'slash' ? '#ff9e42'
      : kind === 'shell' ? '#ffe078'
      : '#ff8a36';

    const tScale = tier >= 3 ? 1.24 : tier >= 2 ? 1.12 : 1.0;
    this.spawnMuzzleFlash(start, color, kind === 'vortex' || kind === 'jackpot' ? 1.35 : 1.0, tier);

    const group = new THREE.Group();
    const coreMat = this._getSharedFxMat(`core_${color}`, () =>
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.25, roughness: 0.16 })
    );
    const glowCol =
      kind === 'vortex' ? '#dc8cff'
      : kind === 'frost' ? '#e8fdff'
      : kind === 'echo' ? '#d49cff'
      : kind === 'mortar' ? '#ffe378'
      : '#fff6c8';
    const glowOp = kind === 'boulder' || kind === 'magma' ? 0.58 : 0.88;
    const glowMat = this._getSharedFxMat(`glow_${glowCol}_${glowOp}`, () =>
      new THREE.MeshBasicMaterial({
        color: glowCol,
        transparent: true,
        opacity: glowOp,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const goldAuraMat = this._getSharedFxMat('proj_gold_aura', () =>
      new THREE.MeshBasicMaterial({
        color: '#ffea7a',
        transparent: true,
        opacity: 0.78,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const g = this.fxGeos;

    if (kind === 'mortar') {
      const flameMat = this._getSharedFxMat('mortar_flame', () =>
        new THREE.MeshBasicMaterial({ color: '#ffcf5c', transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      const body = new THREE.Mesh(g.mortarBody, coreMat);
      body.rotation.x = Math.PI / 2;
      const tip = new THREE.Mesh(g.mortarTip, glowMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.z = 0.48;
      const fin1 = new THREE.Mesh(g.mortarFin, goldAuraMat);
      fin1.position.z = -0.22;
      const fin2 = new THREE.Mesh(g.mortarFin, goldAuraMat);
      fin2.rotation.z = Math.PI / 2;
      fin2.position.z = -0.22;
      const flame = new THREE.Mesh(g.mortarFlame, flameMat);
      flame.rotation.x = -Math.PI / 2;
      flame.position.z = -0.58;
      group.add(body, tip, fin1, fin2, flame);
    } else if (kind === 'shell') {
      const tip = new THREE.Mesh(g.shellTip, glowMat);
      const tail = new THREE.Mesh(g.shellTail, coreMat);
      tail.rotation.x = -Math.PI / 2;
      tail.position.z = -0.48;
      const fin = new THREE.Mesh(g.shellFin, glowMat);
      fin.position.z = -0.2;
      group.add(tip, tail, fin);
    } else if (kind === 'frost') {
      const gem = new THREE.Mesh(g.frostGem, coreMat);
      const halo = new THREE.Mesh(g.frostHalo, glowMat);
      halo.rotation.x = Math.PI / 2;
      const halo2 = new THREE.Mesh(g.helixRing, coreMat);
      halo2.rotation.y = Math.PI / 3;
      group.add(gem, halo, halo2);
    } else if (kind === 'vortex') {
      const holeMat = this._getSharedFxMat('vortex_hole', () => new THREE.MeshBasicMaterial({ color: '#090314' }));
      const hole = new THREE.Mesh(g.vortexHole, holeMat);
      const disk = new THREE.Mesh(g.vortexDisk, coreMat);
      disk.rotation.x = 1.15;
      const halo = new THREE.Mesh(g.vortexHalo, glowMat);
      halo.rotation.y = 0.8;
      const ring3 = new THREE.Mesh(g.ringThin, glowMat);
      ring3.rotation.x = -0.9;
      group.add(hole, disk, halo, ring3);
    } else if (kind === 'jackpot') {
      const coin = new THREE.Mesh(g.jackpotCoin, coreMat);
      coin.rotation.x = Math.PI / 2;
      const halo = new THREE.Mesh(g.jackpotHalo, glowMat);
      const halo2 = new THREE.Mesh(g.ringThin, goldAuraMat);
      halo2.rotation.y = Math.PI / 2;
      group.add(coin, halo, halo2);
    } else if (kind === 'slash') {
      const arc = new THREE.Mesh(g.crescentBlade, coreMat);
      arc.rotation.x = Math.PI / 2;
      arc.rotation.z = Math.PI * 0.54;
      const inner = new THREE.Mesh(g.slashInner, glowMat);
      inner.rotation.x = Math.PI / 2;
      inner.rotation.z = Math.PI * 0.62;
      group.add(arc, inner);
    } else if (kind === 'echo') {
      const prism = new THREE.Mesh(g.echoPrism, coreMat);
      const r1 = new THREE.Mesh(g.echoRing, glowMat);
      const r2 = new THREE.Mesh(g.helixRing, coreMat);
      r2.rotation.x = Math.PI / 2;
      group.add(prism, r1, r2);
    } else {
      const rock = new THREE.Mesh(kind === 'magma' ? g.magmaRock : g.boulderRock, coreMat);
      const aura = new THREE.Mesh(kind === 'magma' ? g.magmaAura : g.boulderAura, glowMat);
      const flareRing = new THREE.Mesh(g.helixRing, glowMat);
      flareRing.rotation.x = 0.9;
      group.add(rock, aura, flareRing);
    }

    // Lv.3 Golden Ace orbital energy ring accent on every signature projectile!
    if (tier >= 3 && kind !== 'slash') {
      const aceRing = new THREE.Mesh(g.helixRing, goldAuraMat);
      aceRing.rotation.x = 0.65;
      aceRing.rotation.y = 0.65;
      aceRing.scale.setScalar(1.32);
      group.add(aceRing);
    }

    group.scale.setScalar(tScale);
    group.position.copy(start);
    this.scene.add(group);
    const spread = kind === 'mortar' ? (spreadIdx - 1) * 0.92 : 0;
    this.projectiles.push({
      mesh: group,
      isGroup: true,
      kind,
      tier,
      start: start.clone(),
      color,
      trailCol: glowCol,
      spreadX: spread,
      arcH: kind === 'boulder' ? 3.8 : kind === 'mortar' ? 4.5 + spreadIdx * 0.68 : kind === 'vortex' ? 1.85 : kind === 'slash' ? 0.25 : 1.05,
      trailTimer: 0,
      t: 0,
      dur: kind === 'shell' || kind === 'echo' || kind === 'slash' ? 0.26 : kind === 'mortar' ? 0.46 + spreadIdx * 0.08 : kind === 'vortex' ? 0.56 : 0.42,
    });
  }

  spawnAirshipBomb() {
    if (!this.gateMesh || this.projectiles.length >= 34) return;
    const start = new THREE.Vector3(this.getTrackCurveAtZ(this.gateZ).x, this.getTrackProfileAtZ(this.gateZ).y + 2.4, this.gateZ);
    const group = new THREE.Group();
    const bombMat = this._getSharedFxMat('bomb_body', () =>
      new THREE.MeshStandardMaterial({ color: '#2b242c', metalness: 0.78, roughness: 0.32 })
    );
    const glow = this._getSharedFxMat('bomb_glow', () => new THREE.MeshBasicMaterial({ color: '#ff4a2e' }));
    const body = new THREE.Mesh(this.fxGeos.bombBody, bombMat);
    const ring = new THREE.Mesh(this.fxGeos.bombRing, glow);
    group.add(body, ring);
    group.position.copy(start);
    this.scene.add(group);
    this.projectiles.push({
      mesh: group,
      isGroup: true,
      kind: 'bomb',
      tier: 1,
      start,
      targetLoco: true,
      color: '#ff5233',
      trailCol: '#ff9a52',
      spreadX: 0,
      arcH: 0.4,
      trailTimer: 0,
      t: 0,
      dur: 0.38,
    });
  }

  spawnSonicWave(carIdx, color = '#ffe066', tier = 1) {
    if (this.projectiles.length >= 28) return;
    const start = this.getCarWorldPos(carIdx);
    const tScale = tier >= 3 ? 1.24 : tier >= 2 ? 1.12 : 1.0;
    this.spawnMuzzleFlash(start, color, 1.25, tier);
    const geos = [this.fxGeos.sonicRing0, this.fxGeos.sonicRing1, this.fxGeos.sonicRing2, this.fxGeos.ringThin];
    const waveCount = tier >= 3 ? 4 : 3;
    for (let k = 0; k < waveCount; k++) {
      const mat = new THREE.MeshBasicMaterial({
        color: k === 0 ? '#ffe566' : k === 3 ? '#ffaa28' : color,
        transparent: true,
        opacity: 0.94 - k * 0.12,
        blending: k === 0 ? THREE.AdditiveBlending : THREE.NormalBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geos[k], mat);
      mesh.position.copy(start);
      mesh.scale.setScalar(tScale);
      this.scene.add(mesh);
      this.projectiles.push({
        mesh,
        geo: null,
        mat,
        kind: 'sonic',
        tier,
        start: start.clone(),
        color,
        trailCol: '#fff7c2',
        spreadX: 0,
        arcH: 0.24,
        isRing: true,
        trailTimer: 0,
        t: -k * 0.14,
        dur: 0.34,
      });
    }
  }

  spawnRailbeam(carIdx, color = '#b58cff', tier = 1) {
    if (this.beams.length >= (this.reducedMotion ? 16 : 48)) return;
    const start = this.getCarWorldPos(carIdx);
    const targetZ = this.gateMesh ? this.gateZ : -14;
    const end = new THREE.Vector3(this.getTrackCurveAtZ(targetZ).x, this.getEnemyTargetY(), targetZ);
    const diff = end.clone().sub(start);
    const len = Math.max(0.5, diff.length());
    const dir = diff.clone().normalize();
    const tScale = tier >= 3 ? 1.32 : tier >= 2 ? 1.16 : 1.0;

    // Blinding muzzle starburst + charging ring
    this.spawnMuzzleFlash(start, color, 1.55, tier);
    this.spawnShockRing(start, '#ffffff', 2.2 * tScale, 0.24, false, { thin: true, startScale: 0.3 });

    // Saturated amethyst outer sheath + white-hot additive core lance + gilded Lv.3 outer halo
    this._spawnBeamSegment(start, end, 0.32 * tScale, color, 0.36, 0.78, true, true);
    this._spawnBeamSegment(start, end, 0.11 * tScale, '#ffffff', 0.28, 1.0, true, false);
    if (tier >= 3) {
      this._spawnBeamSegment(start, end, 0.44 * tScale, '#ffcf48', 0.32, 0.38, true, true);
    }

    // Wrapping helical plasma ribbon segments spiraling around the beam!
    if (!this.reducedMotion) {
      const upRef = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
      const right = new THREE.Vector3().crossVectors(dir, upRef).normalize();
      const up = new THREE.Vector3().crossVectors(right, dir).normalize();
      const helixSteps = 8;
      let prevP = null;
      const helixCol = tier >= 3 ? '#ffd84a' : '#c06eff';
      for (let s = 0; s <= helixSteps; s++) {
        const f = s / helixSteps;
        const ang = f * Math.PI * 4.5;
        const rad = 0.48 * tScale * Math.sin(f * Math.PI);
        const p = new THREE.Vector3().lerpVectors(start, end, f)
          .addScaledVector(right, Math.cos(ang) * rad)
          .addScaledVector(up, Math.sin(ang) * rad);
        if (prevP) this._spawnBeamSegment(prevP, p, 0.048 * tScale, helixCol, 0.32, 0.88, true, true);
        prevP = p;
      }
    }

    // Cascading Mach shockwave rings along the beam trajectory
    const machCount = this.reducedMotion ? 2 : tier >= 3 ? 5 : 4;
    for (let k = 1; k <= machCount; k++) {
      const rp = start.clone().lerp(end, k / (machCount + 1));
      this.spawnShockRing(rp, k % 2 === 0 ? '#ffd866' : color, (2.2 + k * 0.25) * tScale, 0.32, false, { thin: true, spinZ: 4 });
    }

    // Colossal impact discharge plume + twin cross-tilted shockwaves + starburst sparks
    this.spawnFxSprite(end, '#ffffff', { star: true, startScale: 1.7 * tScale, endScale: 4.4 * tScale, spin: 3.5, maxLife: 0.28 });
    this.spawnShockRing(end, '#ffffff', 4.6 * tScale, 0.38, false);
    this.spawnShockRing(end, color, 4.0 * tScale, 0.36, true, { thin: true });
    this._spawnSparkShower(end, color, '#ffffff', tier >= 3 ? 14 : 10, 7.2, { grav: -2.8, size: 0.72, life: 0.4 });
    this._burstDebris(end, color, 10);
  }

  spawnBoostPulse(fromCarIdx, toCarIdx, color = '#ff9638') {
    if (this.beams.length >= (this.reducedMotion ? 16 : 48)) return;
    const from = this.getCarWorldPos(fromCarIdx);
    const to = this.getCarWorldPos(toCarIdx);
    this._spawnBeamSegment(from, to, 0.06, color, 0.3, 0.95, true);
    this._spawnBeamSegment(from, to, 0.13, '#ffe49e', 0.24, 0.45, true);
    this.spawnMuzzleFlash(to, color, 0.72, 1);
  }

  setReducedMotion(flag) {
    this.reducedMotion = !!flag;
    if (this.reducedMotion) {
      this.shake = 0;
      this.gateShake = 0;
    }
  }

  shatterGate(colorHex = '#d99a54', isBoss = false) {
    if (!this.gateMesh) return;
    const pos = new THREE.Vector3(this.getTrackCurveAtZ(this.gateZ).x, this.getEnemyTargetY(), this.gateZ);
    this.scene.remove(this.gateMesh);
    disposeObject(this.gateMesh);
    this.gateMesh = null;
    if (!this.reducedMotion) this.shake = isBoss ? 0.42 : 0.26;
    this._burstDebris(pos, colorHex, isBoss ? 36 : 24);
    this._burstDebris(pos, '#ffe07a', isBoss ? 24 : 12);
  }

  pulseGateHit() {
    if (!this.gateMesh) return;
    if (!this.reducedMotion) {
      this.shake = Math.max(this.shake, 0.16);
      this.gateShake = 0.24;
    }
    this._burstDebris(new THREE.Vector3(this.getTrackCurveAtZ(this.gateZ).x, this.getEnemyTargetY(), this.gateZ), '#ffcf70', 12);
  }

  triggerTrainRecoil() {
    // Physically jolt the locomotive & cars backward on impact while the heavy gate stays rooted in place!
    if (!this.reducedMotion) {
      this.shake = Math.max(this.shake, 0.26);
      this.gateShake = 0.28;
    }
    this.trainRecoilVel = this.reducedMotion ? 2.4 : 5.6;
    this.trainCompress = this.reducedMotion ? 0.08 : 0.24;
    this.locoPitch = this.reducedMotion ? -0.025 : -0.095;
    const impactZ = Math.min(-1.1, this.gateZ + 0.35);
    const impactX = this.getTrackCurveAtZ(impactZ).x;
    const locoX = this.getTrackCurveAtZ(-1.1).x;
    const locoY = this.getTrackProfileAtZ(-0.45).y;
    this._burstDebris(new THREE.Vector3(impactX, this.getEnemyTargetY(), impactZ), '#ffcf70', 14);
    this._burstDebris(new THREE.Vector3(locoX, locoY + 0.9, -1.1), '#ffffff', 6);
    if (this.reducedMotion) return;
    for (let k = 0; k < 4; k++) {
      const mat = new THREE.MeshStandardMaterial({
        color: '#f5f2eb',
        roughness: 0.9,
        transparent: true,
        opacity: 0.85,
      });
      const puff = new THREE.Mesh(this.steamGeo, mat);
      puff.position.set(locoX + (k % 2 === 0 ? -1 : 1) * (0.45 + k * 0.12), locoY + 0.72 + k * 0.18, -0.45 + k * 0.2);
      this.scene.add(puff);
      this.steamPuffs.push({ mesh: puff, mat, life: 0, maxLife: 0.65 });
    }
  }

  resetTrainRecoil() {
    this.gateShake = 0;
    this.trainRecoilZ = 0;
    this.trainRecoilVel = 0;
    this.trainCompress = 0;
    this.locoPitch = 0;
    this.trainGroup.position.z = 0;
    if (this.loco) this.loco.rotation.x = 0;
    for (let i = 0; i < this.carMeshes.length; i++) {
      this.carMeshes[i].position.z = 1.98 + i * 1.64;
    }
  }

  _burstDebris(pos, colorHex, count = 10) {
    const avail = Math.max(0, 56 - this.debris.length);
    if (avail <= 0) return;
    const rawCount = this.reducedMotion ? Math.min(3, Math.ceil(count * 0.2)) : this.debris.length > 28 ? Math.ceil(count * 0.5) : count;
    const actualCount = Math.min(avail, rawCount);
    if (actualCount <= 0) return;
    const mat = this._getSharedFxMat(`debris_${colorHex}`, () =>
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42 })
    );
    for (let i = 0; i < actualCount; i++) {
      const m = new THREE.Mesh(this.debrisGeo, mat);
      m.position.copy(pos);
      this.scene.add(m);
      this.debris.push({
        mesh: m,
        vel: new THREE.Vector3((Math.random() - 0.5) * 7.4, 2.5 + Math.random() * 5.2, (Math.random() - 0.5) * 6.2),
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35,
      });
    }
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
    this._updateCameraTargets();
    this.snapViewOffset();
  }

  _applyViewOffset() {
    const w = this.canvas.clientWidth || window.innerWidth || 1280;
    const h = this.canvas.clientHeight || window.innerHeight || 720;
    this.camera.setViewOffset(w, h, 0, Math.round(this.curViewOffsetY), w, h);
  }

  snapViewOffset() {
    this.curViewOffsetY = this.targetViewOffsetY;
    this._applyViewOffset();
  }

  update(dt, speed, hasMagnet, onPickup, moveGate = true) {
    const cdt = Math.min(0.05, dt);
    this.animClock += cdt;
    const dz = speed * cdt;

    // Split dz cleanly on the exact frame the locomotive crosses the Y-fork apex (z = 0) so
    // ground UV & world scenery advance strictly by preForkDz and NEVER double-apply postForkDz (forkArcS)!
    const crossingForkEntry =
      !!this.forkGroup && !this.forkInTurn && this.forkTurnSide !== 0 && this.forkZ + dz >= 0;
    const preForkDz = crossingForkEntry ? Math.max(0, -this.forkZ) : this.forkInTurn ? 0 : dz;
    const postForkDz = crossingForkEntry ? Math.max(0, dz - preForkDz) : 0;

    // Keep ALL terrain, curves & track elevations 100% locked in place (elevBlend = trackElevBlend = curveBlend = 1)!
    // Y-fork straightening/leveling happens purely SPATIALLY off-screen ahead via _getForkFade(z), so already-visible scenery NEVER mutates!
    this.elevBlend = 1;
    this.trackElevBlend = 1;
    this.curveBlend = 1;
    if (crossingForkEntry) {
      this._clearActivePassage();
      this.curTrainElevY = 0;
      this.curTrainCurveX = 0;
      this.forkGroup.position.z = 0;
      this.forkZ = 0;
      this.terrainDirty = true;
    } else if (this.forkGroup && !this.forkInTurn && preForkDz !== 0) {
      // Advance forkGroup in lockstep with worldScrollZ BEFORE terrain rebuild (zero 1-frame valley phase shift!)
      this.forkZ += preForkDz;
      this.forkGroup.position.z = this.forkZ;
    }
    if (preForkDz !== 0) {
      this.worldScrollZ += preForkDz;
    }

    // Spatial Biome Frontier: already-visible ground stays 100% old biome while ONLY newly arriving ground smoothly grades in!
    let atmoReady = true;
    if (this.nextBiome) {
      const frontierZ = this.biomeFrontierS + this.worldScrollZ;
      this.groundFadeProgress = Math.max(0, Math.min(1, (frontierZ + 72) / 217));
      atmoReady = frontierZ > -45;
      if (frontierZ > 145) {
        this._commitSpatialBiomeTransition();
      }
    }
    if (this.postForkWarp && this.postForkWarp.frontierS + this.worldScrollZ > 145) {
      this.postForkWarp = null;
      this.groundShaderUniforms.uHasForkWarp.value = 0.0;
      this.terrainDirty = true;
    }

    // Smooth progressive biome lighting, fog, weather, sky-dome & celestial transitions (synced to arriving biome border!)
    if (atmoReady) {
      const bioRate = Math.min(1, Math.max(0.55 * cdt, Math.abs(dz) / 14));
      this.scene.fog.color.lerp(this.targetFogColor, bioRate);
      this.groundSkirtMat.color.lerp(this.targetGroundSkirtColor, bioRate);
      this.hemiLight.color.lerp(this.targetHemiSky, bioRate);
      this.hemiLight.groundColor.lerp(this.targetHemiGround, bioRate);
      this.dirLight.color.lerp(this.targetDirColor, bioRate);
      this.rimLight.color.lerp(this.targetRimColor, bioRate);
      this.weatherMat.color.lerp(this.targetWeatherColor, bioRate);
      this.curCliffColor.lerp(this.targetCliffColor, bioRate);
      this.curHighlandColor.lerp(this.targetHighlandColor, bioRate);
      this.curPeakColor.lerp(this.targetPeakColor, bioRate);
      this.groundMat.metalness += (this.targetGroundMetal - this.groundMat.metalness) * bioRate;
      this.groundMat.roughness += (this.targetGroundRough - this.groundMat.roughness) * bioRate;

      if (this.skyFadeProgress < 1 && this.skyFadeTex) {
        this.skyFadeProgress = Math.min(1, this.skyFadeProgress + Math.max(0.24 * cdt, Math.abs(dz) / 28));
        this.skyFadeMat.opacity = this.skyFadeProgress;
        if (this.skyFadeProgress >= 1) {
          if (this.skyTex) this.skyTex.dispose();
          this.skyTex = this.skyFadeTex;
          this.skyFadeTex = null;
          this.skyMat.map = this.skyTex;
          this.skyMat.needsUpdate = true;
          this.skyFadeDome.visible = false;
          this.skyFadeMat.opacity = 0;
        }
      }

      if (this.panoramaFadeProgress < 1 && this.panoramaFadeGroup.children.length > 0) {
        this.panoramaFadeProgress = Math.min(1, this.panoramaFadeProgress + Math.max(0.24 * cdt, Math.abs(dz) / 28));
        // Symmetrically dissolve outgoing panorama while fading incoming panorama in (ZERO 1-frame snap!)
        this._setPanoramaOpacity(this.panoramaGroup, 1 - this.panoramaFadeProgress, false);
        this._setPanoramaOpacity(this.panoramaFadeGroup, this.panoramaFadeProgress, false);
        if (this.panoramaFadeProgress >= 1) {
          this._clearGroupChildren(this.panoramaGroup);
          while (this.panoramaFadeGroup.children.length > 0) {
            const ch = this.panoramaFadeGroup.children[0];
            this.panoramaFadeGroup.remove(ch);
            ch.scale.setScalar(1);
            this.panoramaGroup.add(ch);
          }
          this._setPanoramaOpacity(this.panoramaGroup, 1, true);
          this.panoramaFadeGroup.visible = false;
        }
      }

      if (this.celestialTransPhase === 'out') {
        this.celestialOffsetY -= Math.max(44 * cdt, Math.abs(dz) * 3.4);
        if (this.celestialOffsetY <= -82) {
          this.celestialOffsetY = -82;
          // Re-center new biome's celestial wonder silently while completely hidden below the 360° mountains!
          this.celestialYawOffset = -this.worldHeadingYaw;
          if (this.pendingCelestialBiome) {
            this._replaceCelestialAndAmbient(this.pendingCelestialBiome);
            this.pendingCelestialBiome = null;
          }
          this.celestialTransPhase = 'in';
        }
      } else if (this.celestialTransPhase === 'in') {
        this.celestialOffsetY += Math.max(44 * cdt, Math.abs(dz) * 3.4);
        if (this.celestialOffsetY >= 0) {
          this.celestialOffsetY = 0;
          this.celestialTransPhase = 'idle';
        }
      }
    }

    // Scroll world entities ONLY by preForkDz (never double-shifted on fork entry or during frozen rigid worldPivot Y-turn!)
    const scrollDz = preForkDz;

    // Dynamic 3D Elevation & Engineering Passages — advance BEFORE ties, poles, terrain & track ribbon so
    // ties/poles never suffer a 1-frame phase lag above/below sloped ramps at 3× speed or Y-fork approach!
    if (!this.forkInTurn) {
      const tailEnd = this.carMeshes.length > 0 ? 1.98 + (this.carMeshes.length - 1) * 1.64 : 2;
      const stepPassage = (pass, isDeparting) => {
        pass.position.z += scrollDz;
        if (pass.userData.movers) {
          for (const mv of pass.userData.movers) {
            mv.mesh.position.x += mv.speedX * cdt;
            if (mv.mesh.position.x > mv.maxX) mv.mesh.position.x = mv.minX;
            else if (mv.mesh.position.x < mv.minX) mv.mesh.position.x = mv.maxX;
            const by = mv.getY ? mv.getY(mv.mesh.position.x) : mv.baseY !== undefined ? mv.baseY : 0.04;
            const ba = mv.bobAmp !== undefined ? mv.bobAmp : 0.06;
            mv.mesh.position.y = by + (ba > 0 ? Math.sin(this.animClock * 2.1 + mv.baseX) * ba : 0);
          }
        }
        const pLen = pass.userData.length || 36;
        const ev = pass.userData.elev;
        const passApron = ev ? (ev.halfFlat ?? 18) + (ev.rampLen ?? 16) + 34 : pLen * 0.65 + 30;
        // Wait until the ENTIRE 34u rear terrain-fade apron scrolls off-screen behind camera & tail (ZERO visible pop!)
        const rearClear = Math.max(52, tailEnd + 22) + passApron;
        if (pass.position.z > rearClear) {
          if (isDeparting) {
            this._clearDepartingPassage();
          } else {
            this._clearActivePassage(false);
            this.passageCooldown = this.pendingSkyAscent ? 0 : 12 + Math.random() * 10;
          }
        }
      };
      if (this.departingPassage) stepPassage(this.departingPassage, true);
      if (this.activePassage) {
        stepPassage(this.activePassage, false);
      } else if (!this.departingPassage && !this.forkGroup && Math.abs(scrollDz) > 0.001) {
        this.passageCooldown -= Math.abs(scrollDz);
        if (this.passageCooldown <= 0) {
          this._trySpawnPassage();
        }
      }
    }

    for (const t of this.ties) {
      t.position.z += scrollDz;
      if (t.position.z > 92) t.position.z -= 155 * 1.4;
      else if (t.position.z < 92 - 155 * 1.4) t.position.z += 155 * 1.4;
      const tc = this.getTrackCurveAtZ(t.position.z);
      const tp = this.getTrackProfileAtZ(t.position.z);
      t.position.x = tc.x;
      t.position.y = tp.y + 0.045;
      t.rotation.y = tc.yaw;
      t.rotation.x = Math.atan(-tp.slope);
    }
    for (const pl of this.poles) {
      pl.position.z += scrollDz;
      if (pl.position.z > 82) {
        pl.position.z -= 16 * 12;
        if (!this.forkGroup) pl.visible = true;
      } else if (pl.position.z < 82 - 16 * 12) {
        pl.position.z += 16 * 12;
      }
      const tc = this.getTrackCurveAtZ(pl.position.z);
      const tp = this.getTrackProfileAtZ(pl.position.z);
      pl.position.x = tc.x - 2.35 * Math.cos(tc.yaw);
      pl.position.y = tp.y - Math.abs(tp.slope) * 0.28;
      pl.rotation.y = Math.PI + tc.yaw;
    }
    // Update Earth-locked 3D terrain mesh & elevated/sloped track ribbon!
    const forceGround = this.terrainDirty;
    const needTrack = forceGround || Math.abs(scrollDz) > 1e-6;
    if (forceGround || needTrack || !this.forkInTurn) {
      this._updateTerrainAndTrackGeometry(forceGround, needTrack);
      this.terrainDirty = false;
    }

    // Smooth Atmospheric Tunnel / Underpass Lighting (brighten headlight beam & softly shade daylight inside bores!)
    let inTunnel = false;
    for (let pi = 0; pi < 2; pi++) {
      const pass = pi === 0 ? this.activePassage : this.departingPassage;
      if (
        pass &&
        (pass.userData.kind === 'tunnel' || pass.userData.kind === 'underpass') &&
        Math.abs(pass.position.z) < (pass.userData.flatLength || pass.userData.length || 32) * 0.54
      ) {
        inTunnel = true;
        break;
      }
    }
    this.tunnelDepth += ((inTunnel ? 1 : 0) - this.tunnelDepth) * Math.min(1, cdt * 5.5);
    this.dirLight.intensity = 2.2 - this.tunnelDepth * 0.92;
    this.headlight.intensity = (this.feverActive ? 4.2 : 2.4) + this.tunnelDepth * 3.4;
    this.headlight.position.x = this.getTrackCurveAtZ(-2.4).x;
    this.headlight.position.y = this.getTrackProfileAtZ(-2.4).y + 1.4;

    const passageZ = this.activePassage ? this.activePassage.position.z : 9999;
    const passageHalf = this.activePassage ? (this.activePassage.userData.flatLength || this.activePassage.userData.length || 32) * 0.56 : 0;
    const passageFullHalf = this.activePassage ? (this.activePassage.userData.length || this.activePassage.userData.flatLength || 32) * 0.5 + 3.0 : 0;

    const depZ = this.departingPassage ? this.departingPassage.position.z : 9999;
    const depFullHalf = this.departingPassage ? (this.departingPassage.userData.length || this.departingPassage.userData.flatLength || 32) * 0.5 + 3.0 : 0;

    if (!this.forkGroup) {
      for (const pl of this.poles) {
        if (
          (this.activePassage && Math.abs(pl.position.z - passageZ) < passageFullHalf) ||
          (this.departingPassage && Math.abs(pl.position.z - depZ) < depFullHalf)
        ) {
          pl.visible = false;
        }
      }
    }

    // Pre-compute exact frame forkZ origin BEFORE scrolling/wrapping terrains, props & horizons!
    // (forkZ was already advanced by preForkDz in lockstep with worldScrollZ above!)
    const forkOriginZ = this.forkGroup ? (this.forkInTurn || crossingForkEntry ? 0 : this.forkZ) : 0;
    const canGroundCache =
      !this.forkGroup &&
      !this.postForkWarp &&
      !this.activePassage &&
      !this.departingPassage &&
      Math.abs(this.trackElevBlend - 1) < 0.005 &&
      Math.abs(this.curveBlend - 1) < 0.005;
    // Active frontier spawn biome: matches the ground texture currently crossing biomeFrontierS (never leaks queuedBiome onto previous ground!)
    const spawnBiome = this.nextBiome || this.targetBiome;
    const spawnRealmKey = spawnBiome ? `${spawnBiome.id}_c${spawnBiome.cycle || 0}` : this.targetRealmKey;

    for (let i = 0; i < this.terrains.length; i++) {
      let tf = this.terrains[i];
      let wrappedWater = false;
      tf.position.z += scrollDz;
      if (tf.position.z > 86) {
        const nextZ = tf.position.z - TERRAIN_SPAN;
        const pastBiomeFrontier = !this.nextBiome || nextZ - this.worldScrollZ <= this.biomeFrontierS - BIOME_TRANS_LEN * 0.72;
        if (spawnBiome && pastBiomeFrontier && tf.userData.realmKey !== spawnRealmKey) {
          const slotIdx = tf.userData.slotIdx ?? i;
          this.terrainGroup.remove(tf);
          disposeObject(tf, this.sharedGeos, this.sharedMats);
          tf = this._spawnTerrainMesh(spawnBiome, spawnRealmKey, slotIdx, nextZ);
          this.terrainGroup.add(tf);
          this.terrains[i] = tf;
          if (this.forkGroup) this._applyForkClearanceToTerrain(tf, forkOriginZ);
        } else {
          tf.position.z = nextZ;
          tf.userData._gCacheS = undefined;
          let bx = tf.userData.baseX ?? tf.position.x;
          if (!this.forkGroup) {
            if (bx < -28) bx += 56;
            else if (bx > 28) bx -= 56;
            if (tf.userData.farSideOnly && (bx > -10.6 || bx < -28)) {
              bx = -(11.0 + sceneryHash(i * 4.1 + this.animClock) * 12);
            } else if (!tf.userData.farSideOnly && Math.abs(bx) < 10.6) {
              bx = (bx >= 0 ? 1 : -1) * (11.0 + sceneryHash(i * 4.1 + this.animClock) * 12);
            }
            tf.userData.baseX = bx;
            tf.visible = !(this.activePassage && Math.abs(tf.position.z - passageZ) < passageHalf + 3.5);
          } else {
            tf.userData.baseX = bx;
            tf.visible = true;
            this._applyForkClearanceToTerrain(tf, forkOriginZ);
          }
        }
        wrappedWater = !!tf.userData.waterRadius && tf.visible;
      } else if (!this.forkGroup && tf.position.z < 86 - TERRAIN_SPAN) {
        tf.position.z += TERRAIN_SPAN;
        tf.userData._gCacheS = undefined;
      }
      const tfBx = tf.userData.baseX ?? tf.position.x;
      if (!this.forkGroup && tf.visible && Math.abs(tfBx) < 10.2) {
        tf.visible = false;
      }
      if (!this.forkInTurn) {
        tf.position.x = tfBx + this.getTrackCurveAtZ(tf.position.z).x;
        if (tf.visible) {
          const objS = tf.position.z - this.worldScrollZ;
          const inBiomeBand = !!this.nextBiome && objS <= this.biomeFrontierS + 10;
          const cacheHit = canGroundCache && !inBiomeBand && tf.userData._gCacheS !== undefined && Math.abs(tf.userData._gCacheS - objS) < 0.05;
          if (!cacheHit) {
            const wasFresh = tf.userData._gCacheS === undefined;
            const sampleR = (tf.userData.waterRadius ? tf.userData.waterRadius * 1.18 : 2.8) * tf.scale.x;
            const rel = this._sampleRelief(tf.position.x, tf.position.z, sampleR);
            const maxSpan = tf.userData.waterRadius ? 0.22 : 0.72;
            const waterOnCrest = !!tf.userData.waterRadius && rel.maxY > 2.4 && (tf.position.z < -32 || wasFresh);
            const waterTooSteep =
              !!tf.userData.waterRadius &&
              (waterOnCrest || rel.span > 0.45 || (rel.span > 0.22 && (tf.position.z < -32 || wasFresh)));
            if (waterTooSteep || (rel.span > maxSpan && (tf.position.z < -32 || (wasFresh && !this.postForkWarp)))) {
              tf.visible = false;
            } else if (tf.userData.waterRadius) {
              tf.position.y = rel.maxY + 0.02;
              if (canGroundCache && !inBiomeBand) tf.userData._gCacheS = objS;
            } else {
              tf.position.y = rel.minY - 0.1;
              if (canGroundCache && !inBiomeBand) tf.userData._gCacheS = objS;
            }
          }
        }
      }
      // If a water pond just wrapped far ahead off-screen, clear any off-screen props sitting inside its footprint!
      if (wrappedWater && !this.forkGroup && tf.visible && tf.position.z < -58) {
        const r = tf.userData.waterRadius * tf.scale.x + 0.95;
        const rSq = r * r;
        const tfRefX = tf.userData.baseX ?? tf.position.x;
        for (let j = 0; j < this.props.length; j++) {
          const pr = this.props[j];
          if (!pr.visible || pr.position.z > -54) continue;
          const prRefX = pr.userData.baseX ?? pr.position.x;
          const dx = prRefX - tfRefX;
          const dz = pr.position.z - tf.position.z;
          if (dx * dx + dz * dz < rSq) {
            if (!this._resolveWaterClearance(pr, j + this.animClock)) pr.visible = false;
          }
        }
      }
    }

    for (let i = 0; i < this.props.length; i++) {
      let p = this.props[i];
      let pBx = p.userData.baseX ?? p.position.x;
      let migDz = !this.forkInTurn && p.userData.migrateSpeed ? p.userData.migrateSpeed * (p.userData.migrateDir || -1) * cdt : 0;
      // Lookahead turnaround for migrating herds/vehicles BEFORE stepping onto Y-branches, V-wedge (farSideOnly), OR water ponds!
      if (migDz !== 0 && p.visible) {
        const nextZPos = p.position.z + scrollDz + migDz;
        let blocked = false;
        if (this.forkGroup) {
          const nextRel = nextZPos - forkOriginZ;
          if (
            nextRel <= 4.5 &&
            (!isPointClearOfForkBranch(pBx, nextRel, -1, 6.2, 7.2) ||
              !isPointClearOfForkBranch(pBx, nextRel, 1, 6.2, 7.2) ||
              (p.userData.farSideOnly && isPointRightOfLeftForkBranch(pBx, nextRel, 5.8)))
          ) {
            blocked = true;
          }
        }
        if (!blocked && this._getWaterOverlap(pBx, nextZPos, 1.85)) {
          blocked = true;
        }
        if (blocked) {
          p.userData.migrateDir = -(p.userData.migrateDir || -1);
          p.rotation.y = p.userData.migrateDir === -1 ? 0 : Math.PI;
          migDz = 0;
        }
      }
      // Smoothly align migrating herds/vehicles along the curving railway heading (zero crab-walking!)
      if (!this.forkGroup && p.visible && p.userData.migrateSpeed) {
        const curveYaw = this.getTrackCurveAtZ(p.position.z).yaw;
        const targetRot = (p.userData.migrateDir === -1 ? 0 : Math.PI) + curveYaw;
        const diff = ((((targetRot - p.rotation.y + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) - Math.PI;
        if (Math.abs(diff) > 0.004) {
          p.rotation.y += diff * Math.min(1, cdt * 5.5);
        }
      }
      p.position.z += scrollDz + migDz;
      if (p.position.z > 88) {
        const nextZ = p.position.z - PROP_SPAN;
        const pastBiomeFrontier = !this.nextBiome || nextZ - this.worldScrollZ <= this.biomeFrontierS - BIOME_TRANS_LEN * 0.72;
        if (spawnBiome && pastBiomeFrontier && p.userData.realmKey !== spawnRealmKey) {
          const slotIdx = p.userData.slotIdx ?? i;
          this.propGroup.remove(p);
          disposeObject(p, this.sharedGeos, this.sharedMats);
          p = this._spawnPropMesh(spawnBiome, spawnRealmKey, slotIdx, nextZ);
          this.propGroup.add(p);
          this.props[i] = p;
          pBx = p.userData.baseX ?? p.position.x;
          if (this.forkGroup) this._applyForkClearanceToProp(p, forkOriginZ);
        } else {
          p.position.z = nextZ;
          p.userData._gCacheS = undefined;
          if (p.userData.migrateSpeed) {
            p.rotation.y = (p.userData.migrateDir === -1 ? 0 : Math.PI) + this.getTrackCurveAtZ(nextZ).yaw;
          }
          if (!this.forkGroup) {
            if (pBx < -26) pBx += 52;
            else if (pBx > 26) pBx -= 52;
            if (p.userData.farSideOnly && pBx > -4.8) {
              pBx = -(5.4 + sceneryHash((i + this.animClock) * 3.7) * 14);
            } else if (!isOutsideTrackCorridor(pBx)) {
              pBx = pushOutsideTrackCorridor(pBx, i + this.animClock);
            }
            p.userData.baseX = pBx;
            if (pBx > 0 && !p.userData.migrateSpeed && p.scale.y > p.scale.x * 0.6) {
              p.scale.y = p.scale.x * 0.5;
            }
            p.visible = !(this.activePassage && Math.abs(p.position.z - passageZ) < passageHalf);
            if (p.visible && !this._resolveWaterClearance(p, i + this.animClock)) {
              p.visible = false;
            }
            pBx = p.userData.baseX ?? pBx;
          } else {
            p.userData.baseX = pBx;
            p.visible = true;
            this._applyForkClearanceToProp(p, forkOriginZ);
          }
        }
      } else if (!this.forkGroup && p.position.z < 88 - PROP_SPAN) {
        p.position.z += PROP_SPAN;
        p.userData._gCacheS = undefined;
        if (p.userData.migrateSpeed) {
          p.rotation.y = (p.userData.migrateDir === -1 ? 0 : Math.PI) + this.getTrackCurveAtZ(p.position.z).yaw;
        }
        if (p.visible && !this._resolveWaterClearance(p, i + this.animClock)) {
          p.visible = false;
        }
        pBx = p.userData.baseX ?? pBx;
      }
      // Gently steer migrating herds/vehicles around sculpted water ponds so they never walk through water!
      if (p.visible && p.userData.migrateSpeed) {
        const hit = this._getWaterOverlap(pBx, p.position.z, 1.35);
        if (hit) {
          const pushDir = hit.dx === 0 ? (pBx >= 0 ? 1 : -1) : Math.sign(hit.dx);
          const nextX = pBx + pushDir * Math.min(0.65, cdt * 4.5);
          const forkOk =
            !this.forkGroup ||
            (isPointClearOfForkBranch(nextX, p.position.z - forkOriginZ, -1, 6.2, 7.2) &&
              isPointClearOfForkBranch(nextX, p.position.z - forkOriginZ, 1, 6.2, 7.2));
          if (forkOk && isOutsideTrackCorridor(nextX) && Math.abs(nextX) <= 27 && (!p.userData.farSideOnly || nextX <= -4.8)) {
            pBx = nextX;
            p.userData.baseX = pBx;
          }
        }
      }
      if (!this.forkGroup && p.visible && !isOutsideTrackCorridor(pBx)) {
        p.visible = false;
      }
      if (!this.forkInTurn) {
        p.position.x = pBx + this.getTrackCurveAtZ(p.position.z).x;
        if (p.visible) {
          const objS = p.position.z - this.worldScrollZ;
          const inBiomeBand = !!this.nextBiome && objS <= this.biomeFrontierS + 10;
          const cacheHit =
            canGroundCache &&
            !inBiomeBand &&
            !p.userData.migrateSpeed &&
            p.userData._gCacheS !== undefined &&
            Math.abs(p.userData._gCacheS - objS) < 0.05;
          if (!cacheHit) {
            const wasFresh = p.userData._gCacheS === undefined;
            const isMig = !!p.userData.migrateSpeed;
            const sampleR = (isMig ? 1.45 : 1.15) * Math.max(0.75, p.scale.x);
            const maxPropSpan = (isMig ? 0.78 : 0.85) * Math.max(0.8, p.scale.x);
            const rel = this._sampleRelief(p.position.x, p.position.z, sampleR);
            if (rel.span > maxPropSpan && (p.position.z < -32 || (wasFresh && !this.postForkWarp))) {
              p.visible = false;
            } else {
              const embed = Math.min(0.68 * p.scale.y, Math.max(0, rel.gy - rel.minY) * 0.95);
              p.position.y = rel.gy - embed;
              if (canGroundCache && !inBiomeBand && !isMig) p.userData._gCacheS = objS;
            }
          }
        }
      }
      if (p.userData.spinners) {
        for (const sp of p.userData.spinners) sp.mesh.rotation[sp.axis] += cdt * sp.speed;
      }
      if (p.userData.bobbers) {
        for (const b of p.userData.bobbers) {
          b.mesh.position.y = b.baseY + Math.sin(this.animClock * b.speed + p.position.z * 0.15) * b.amp;
        }
      }
    }

    // Grand Overhead Railway Arches (train drives straight underneath; only suppressed off-screen ahead, NEVER mid-screen!)
    const ARCH_SPAN = 4 * 54;
    for (let i = 0; i < this.arches.length; i++) {
      let a = this.arches[i];
      a.position.z += scrollDz;
      if (a.position.z > 70) {
        const nextZ = a.position.z - ARCH_SPAN;
        const pastBiomeFrontier = !this.nextBiome || nextZ - this.worldScrollZ <= this.biomeFrontierS - BIOME_TRANS_LEN * 0.72;
        if (spawnBiome && pastBiomeFrontier && a.userData.realmKey !== spawnRealmKey) {
          const slotIdx = a.userData.slotIdx ?? i;
          this.archGroup.remove(a);
          disposeObject(a, this.sharedGeos, this.sharedMats);
          a = this._spawnArchMesh(spawnBiome, spawnRealmKey, slotIdx, nextZ);
          this.archGroup.add(a);
          this.arches[i] = a;
        } else {
          a.position.z = nextZ;
          a.userData.waitWrap = false;
        }
        if (
          (this.gateMesh && this.enemyType !== 'loot_car' && Math.abs(a.position.z - this.gateZ) < 11.0) ||
          (this.activePassage && Math.abs(a.position.z - passageZ) < passageFullHalf)
        ) {
          a.userData.waitWrap = true;
        }
      } else if (a.position.z < 70 - ARCH_SPAN) {
        a.position.z += ARCH_SPAN;
      }
      if (!this.forkInTurn) {
        if (!this.forkGroup) a.visible = !a.userData.waitWrap;
        if (a.visible) {
          const ac = this.getTrackCurveAtZ(a.position.z);
          const ap = this.getTrackProfileAtZ(a.position.z);
          a.position.x = ac.x;
          a.position.y = ap.y - Math.abs(ap.slope) * 0.5;
          a.rotation.y = ac.yaw;
        }
      }
      if (a.visible && a.userData.spinners) {
        for (const sp of a.userData.spinners) sp.mesh.rotation[sp.axis] += cdt * sp.speed;
      }
    }

    // Mid-far monumental landmarks move at TRUE 1.0x world speed inside worldPivot (zero ground skating!)
    for (let i = 0; i < this.horizons.length; i++) {
      let h = this.horizons[i];
      h.position.z += scrollDz;
      if (h.position.z > 90) {
        const nextZ = h.position.z - HORIZON_SPAN;
        const pastBiomeFrontier = !this.nextBiome || nextZ - this.worldScrollZ <= this.biomeFrontierS - BIOME_TRANS_LEN * 0.72;
        if (spawnBiome && pastBiomeFrontier && h.userData.realmKey !== spawnRealmKey) {
          const slotIdx = h.userData.slotIdx ?? i;
          this.horizonGroup.remove(h);
          disposeObject(h, this.sharedGeos, this.sharedMats);
          h = this._spawnHorizonMesh(spawnBiome, spawnRealmKey, slotIdx, nextZ);
          this.horizonGroup.add(h);
          this.horizons[i] = h;
          if (this.forkGroup) this._applyForkClearanceToHorizon(h, forkOriginZ);
          else if (this._isHorizonBlockedByPassage(h.position.z)) h.visible = false;
        } else {
          h.position.z = nextZ;
          h.userData._gCacheS = undefined;
          let hBx = h.userData.baseX ?? h.position.x;
          if (!this.forkGroup) {
            if (hBx > -42 || hBx < -76) {
              hBx = -(44 + sceneryHash(i * 6.37 + this.animClock) * 30);
            }
            h.userData.baseX = hBx;
            h.visible = !this._isHorizonBlockedByPassage(h.position.z);
          } else {
            h.userData.baseX = hBx;
            h.visible = !this._isHorizonBlockedByPassage(h.position.z);
            this._applyForkClearanceToHorizon(h, forkOriginZ);
          }
        }
      } else if (!this.forkGroup && h.position.z < 90 - HORIZON_SPAN) {
        h.position.z += HORIZON_SPAN;
        h.userData._gCacheS = undefined;
      }
      const hBx = h.userData.baseX ?? h.position.x;
      if (!this.forkGroup && h.visible && Math.abs(hBx) < 16) {
        h.visible = false;
      }
      if (!this.forkInTurn) {
        h.position.x = hBx + this.getTrackCurveAtZ(h.position.z).x;
      }
      const hasSelfBob = h.userData.bobbers && h.userData.bobbers.some((b) => b.mesh === h);
      if (!hasSelfBob && !this.forkInTurn && h.visible) {
        const objS = h.position.z - this.worldScrollZ;
        const inBiomeBand = !!this.nextBiome && objS <= this.biomeFrontierS + 10;
        const cacheHit =
          canGroundCache && !inBiomeBand && h.userData._gCacheS !== undefined && Math.abs(h.userData._gCacheS - objS) < 0.05;
        if (!cacheHit) {
          const wasFresh = h.userData._gCacheS === undefined;
          const rel = this._sampleRelief(h.position.x, h.position.z, 5.2 * h.scale.x);
          if (rel.span > 6.5 && (h.position.z < -42 || (wasFresh && !this.postForkWarp))) {
            h.visible = false;
          } else {
            h.position.y = rel.minY - 1.15;
            if (canGroundCache && !inBiomeBand) h.userData._gCacheS = objS;
          }
        }
      }
      if (h.userData.spinners) {
        for (const sp of h.userData.spinners) sp.mesh.rotation[sp.axis] += cdt * sp.speed;
      }
      if (h.userData.bobbers) {
        for (const b of h.userData.bobbers) {
          b.mesh.position.y = b.baseY + Math.sin(this.animClock * b.speed + h.position.z * 0.08) * b.amp;
        }
      }
    }

    for (const a of this.ambientActors) {
      a.mesh.position.z += (dz * 0.35 + a.driftSpeed * cdt);
      a.mesh.position.y = a.baseY + Math.sin(this.animClock * 2.1 + a.phase) * 0.55;
      if (a.mesh.children.length === 2) {
        // Flapping bird wings
        const flap = Math.sin(this.animClock * 6.5 + a.phase) * 0.42;
        a.mesh.children[0].rotation.z = 0.25 + flap;
        a.mesh.children[1].rotation.z = -0.25 - flap;
      }
      if (a.mesh.position.z > 48) a.mesh.position.z -= 82;
      else if (a.mesh.position.z < -36) a.mesh.position.z += 82;
    }

    // Animate atmospheric weather particles (snow / dust / lanterns / mist / embers / fireflies / petals / stars / bubbles / sparks)
    if (this.weatherGeo) {
      const posAttr = this.weatherGeo.attributes.position;
      const arr = posAttr.array;
      const rise = this.weatherMode === 'embers' || this.weatherMode === 'bubbles' || this.weatherMode === 'lanterns' || this.weatherMode === 'fireflies';
      const fallSpeed = rise ? -1.15 : this.weatherMode === 'stars' ? 0.14 : 0.95;
      for (let i = 0; i < arr.length; i += 3) {
        arr[i] += Math.sin(this.animClock * 1.6 + i) * cdt * 0.45;
        if (arr[i] > 4.5) arr[i] = -23.5;
        else if (arr[i] < -25.0) arr[i] = 4.0;
        arr[i + 1] -= fallSpeed * cdt;
        arr[i + 2] += dz * 0.55;
        if (arr[i + 1] < 0.3) arr[i + 1] = 12.2;
        if (arr[i + 1] > 12.6) arr[i + 1] = 0.5;
        if (arr[i + 2] > 48) arr[i + 2] -= 86;
        else if (arr[i + 2] < -38) arr[i + 2] += 86;
      }
      posAttr.needsUpdate = true;
    }

    if (this.gateMesh) {
      if (moveGate && this.enemyType !== 'loot_car') {
        this.gateZ += dz;
      }
      const gc = this.getTrackCurveAtZ(this.gateZ);
      const gp = this.getTrackProfileAtZ(this.gateZ);
      this.gateMesh.position.z = this.gateZ;
      this.gateMesh.rotation.y = gc.yaw;
      if (this.enemyType === 'rival' || this.enemyType === 'loot_car') {
        this.gateMesh.position.y = gp.y;
        this.gateMesh.rotation.x = Math.atan(-gp.slope);
      } else {
        this.gateMesh.position.y = gp.y - (this.enemyType === 'airship' ? 0 : Math.abs(gp.slope) * 0.48);
        this.gateMesh.rotation.x = 0;
      }
      if (this.gateShake > 0.004) {
        this.gateMesh.position.x = gc.x + (Math.random() - 0.5) * this.gateShake;
        this.gateShake *= Math.pow(0.06, cdt);
      } else {
        this.gateMesh.position.x = gc.x;
        this.gateShake = 0;
      }
      if (this.gateMesh.userData.bossCog) {
        this.gateMesh.userData.bossCog.rotation.z += cdt * 1.4;
      }
      if (this.gateMesh.userData.wheels) {
        const ew = (this.enemyType === 'rival' ? 1 : -1) * Math.max(2.5, Math.abs(speed)) * cdt * 3.0;
        for (const w of this.gateMesh.userData.wheels) w.rotation.x += ew;
      }
      if (this.gateMesh.userData.spinners) {
        for (const sp of this.gateMesh.userData.spinners) sp.mesh.rotation[sp.axis] += cdt * sp.speed;
      }
      if (this.gateMesh.userData.bobbers) {
        for (const b of this.gateMesh.userData.bobbers) {
          b.mesh.position.y = b.baseY + Math.sin(this.animClock * b.speed) * b.amp;
        }
      }
    }

    // True Diverging 3D Y-Junction Turnout (±25° -> 50° Y-split) in ONE Rigid World Pivot Frame!
    // Unchosen branch naturally diverges 50° off-screen with ZERO artificial fading; all ground,
    // trees, houses, hills, poles, ties & horizons rotate and translate together as one rigid body!
    if (this.forkGroup) {
      if (!this.forkInTurn) {
        if (crossingForkEntry) {
          this.forkInTurn = true;
          this.forkArcS = postForkDz;
          this.forkZ = this.forkArcS;
          this.forkGroup.position.z = 0;
          if (this.dynamicTrackGroup) this.dynamicTrackGroup.visible = false;
          if (this.mainTrackGroup) this.mainTrackGroup.visible = true;
        }
      } else {
        this.forkArcS += dz;
        this.forkZ = this.forkArcS;
      }

      if (this.forkInTurn && this.forkTurnSide !== 0) {
        const side = this.forkTurnSide;
        const L = sampleForkBranch(this.forkArcS, side);
        const cosY = Math.cos(L.yaw);
        const sinY = Math.sin(L.yaw);
        this.forkLocoX = L.x;
        this.forkYaw = L.yaw;

        // Rigid SE(2) world transform keeps locomotive centered at (0,0,0) facing -Z!
        // Ground, tracks, props, terrains & mid-far landmarks all share worldPivot as ONE solid Earth!
        this.worldPivot.rotation.y = L.yaw;
        this.worldPivot.position.set(-(L.x * cosY + L.z * sinY), 0, -(-L.x * sinY + L.z * cosY));

        this.loco.position.x = 0;
        this.loco.rotation.y = 0;
        for (let i = 0; i < this.carMeshes.length; i++) {
          const m = this.carMeshes[i];
          const sCar = this.forkArcS - (1.98 + i * 1.64);
          const C = sampleForkBranch(sCar, side);
          const dx = C.x - L.x;
          const dzLocal = C.z - L.z;
          m.position.x = dx * cosY + dzLocal * sinY;
          m.position.z = -dx * sinY + dzLocal * cosY;
          m.rotation.y = L.yaw - C.yaw;
        }

        // Smoothly fade ONLY the chosen branch's glowing guide stripe over the final straight run-out
        // (mountains & ground remain 100% solid in 3D without any flat ground-snap overlay!)
        const tailOffset = this.carMeshes.length > 0 ? 1.98 + (this.carMeshes.length - 1) * 1.64 : 0;
        const fadeStartS = FORK_CURVE_LEN + 0.5 + tailOffset;
        if (this.forkArcS > fadeStartS) {
          const frac = Math.min(1, (this.forkArcS - fadeStartS) / 10);
          const chosen = side === -1 ? this.forkGroup.userData.leftMats : this.forkGroup.userData.rightMats;
          if (chosen?.glowMat) {
            chosen.glowMat.opacity = (1 - frac) * 0.98;
          }
        }
      }

      const fzOrigin = this.forkGroup.position.z;
      if (this.mainTrackGroup) {
        this.mainTrackGroup.position.set(0, 0, fzOrigin + 150);
      }
      for (const t of this.ties) {
        t.visible = t.position.z >= fzOrigin - 0.25;
        if (this.forkInTurn) {
          t.position.x = 0;
          t.rotation.y = 0;
        }
      }
      for (const pl of this.poles) {
        const blockedByPass = this.activePassage && Math.abs(pl.position.z - passageZ) < passageFullHalf;
        pl.visible = fzOrigin - pl.position.z < -1.8 && !blockedByPass;
        if (this.forkInTurn) {
          pl.position.x = -2.35;
          pl.rotation.y = Math.PI;
        }
      }
      for (const a of this.arches) {
        if (a.position.z <= fzOrigin + 2.5) {
          a.userData.waitWrap = true;
          a.visible = false;
        } else {
          a.visible = !a.userData.waitWrap;
        }
      }
    }

    // 0-Frame Synchronized True World Heading & Scale for Infinite Sky Dome, Celestials & 360° Panorama Ring!
    // Never glued to the camera during Y-turns and never snaps on exit (worldHeadingYaw accumulates bakedYaw)!
    const totalHeadingYaw = this.worldHeadingYaw + (this.forkInTurn ? this.forkYaw : 0);
    const hScale = this.horizonScale || 1;
    const camCenterX = this.curLookAt.x + this.curTrainCurveX;
    if (this.skyDome) {
      this.skyDome.position.set(camCenterX, 0, this.curLookAt.z);
      this.skyDome.rotation.y = totalHeadingYaw + this.animClock * 0.004;
      this.skyDome.scale.setScalar(hScale);
    }
    if (this.skyFadeDome && this.skyFadeDome.visible) {
      this.skyFadeDome.position.set(camCenterX, 0, this.curLookAt.z);
      this.skyFadeDome.rotation.y = totalHeadingYaw + this.animClock * 0.004;
      this.skyFadeDome.scale.setScalar(hScale);
    }
    if (this.celestialGroup) {
      this.celestialGroup.position.set(camCenterX, this.celestialOffsetY * hScale, this.curLookAt.z);
      this.celestialGroup.rotation.y = totalHeadingYaw + this.celestialYawOffset;
      this.celestialGroup.scale.setScalar(hScale);
      for (const sp of this.celestialActors.spinners) sp.mesh.rotation[sp.axis] += cdt * sp.speed;
      for (const b of this.celestialActors.bobbers) {
        b.mesh.position.y = b.baseY + Math.sin(this.animClock * b.speed) * b.amp;
      }
    }
    if (this.panoramaGroup) {
      this.panoramaGroup.position.set(camCenterX, 0, this.curLookAt.z);
      this.panoramaGroup.rotation.y = totalHeadingYaw;
      this.panoramaGroup.scale.setScalar(hScale);
    }
    if (this.panoramaFadeGroup && this.panoramaFadeGroup.visible) {
      this.panoramaFadeGroup.position.set(camCenterX, 0, this.curLookAt.z);
      this.panoramaFadeGroup.rotation.y = totalHeadingYaw;
      this.panoramaFadeGroup.scale.setScalar(hScale);
    }
    if (this.groundSkirtMesh) {
      this.groundSkirtMesh.position.set(camCenterX, -0.05, this.curLookAt.z);
      this.groundSkirtMesh.scale.setScalar(hScale);
    }
    if (this.weatherPoints) this.weatherPoints.position.x = this.curTrainCurveX;
    if (this.ambientGroup) this.ambientGroup.position.x = this.curTrainCurveX;

    // Damped spring physics for Train Knockback Recoil + Accordion Car Compression
    if (Math.abs(this.trainRecoilZ) > 0.001 || Math.abs(this.trainRecoilVel) > 0.001) {
      const springK = 36;
      const dampC = 9.5;
      const acc = -springK * this.trainRecoilZ - dampC * this.trainRecoilVel;
      this.trainRecoilVel += acc * cdt;
      this.trainRecoilZ = Math.max(-0.12, Math.min(1.1, this.trainRecoilZ + this.trainRecoilVel * cdt));
      this.trainGroup.position.z = this.trainRecoilZ;
    } else if (this.trainGroup.position.z !== 0) {
      this.trainGroup.position.z = 0;
    }
    if (this.trainCompress > 0.001) {
      this.trainCompress *= Math.pow(0.04, cdt);
      if (this.trainCompress < 0.002) this.trainCompress = 0;
    }
    if (Math.abs(this.locoPitch) > 0.001) {
      this.locoPitch *= Math.pow(0.025, cdt);
    } else {
      this.locoPitch = 0;
    }

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      if (p.grabbed) {
        this.pickups.splice(i, 1);
        continue;
      }
      p.z += dz;
      const pc = this.getTrackCurveAtZ(p.z);
      p.mesh.position.x = pc.x + (p.side || 1) * 1.95 * Math.cos(pc.yaw);
      p.mesh.position.z = p.z;
      p.mesh.position.y = this.getTrackProfileAtZ(p.z).y + (p.kind === 'lantern' ? 0 : 0.22);
      p.mesh.rotation.y += cdt * 2.2;
      if (p.kind === 'lantern' && p.z > -1.5 && p.z < 2.5) {
        p.grabbed = true;
        this._burstDebris(p.mesh.position, '#7bffb8', 10);
        this.scene.remove(p.mesh);
        disposeObject(p.mesh);
        this.pickups.splice(i, 1);
        onPickup?.('lantern');
      } else if (p.kind === 'chest' && hasMagnet && p.z > -3.5 && p.z < 4.5) {
        p.grabbed = true;
        this._burstDebris(p.mesh.position, '#ffe066', 8);
        this.scene.remove(p.mesh);
        disposeObject(p.mesh);
        this.pickups.splice(i, 1);
        onPickup?.('chest');
      } else if (p.z > 28) {
        p.grabbed = true;
        this.scene.remove(p.mesh);
        disposeObject(p.mesh);
        this.pickups.splice(i, 1);
      }
    }

    // Animate spoked wheels, connecting rods, spinners & bobbers!
    const wheelSpin = speed * cdt * 2.6;
    if (this.loco.userData.wheels) {
      for (const w of this.loco.userData.wheels) w.rotation.x -= wheelSpin;
    }
    if (this.loco.userData.rods && Math.abs(speed) > 0.1) {
      const ang = this.animClock * speed * 1.8;
      for (const r of this.loco.userData.rods) {
        r.mesh.position.y = r.baseY + Math.sin(ang) * 0.08;
        r.mesh.position.z = r.baseZ + Math.cos(ang) * 0.08;
      }
    }
    if (this.loco.userData.spinners) {
      for (const sp of this.loco.userData.spinners) sp.mesh.rotation[sp.axis] += cdt * sp.speed;
    }

    for (let i = 0; i < this.carMeshes.length; i++) {
      const m = this.carMeshes[i];
      if (!this.forkInTurn) {
        const compressShift = this.trainCompress * Math.min(i + 1, 6) * 0.18;
        m.position.z = 1.98 + i * 1.64 - compressShift;
      }
      if (m.userData.wheels) {
        for (const w of m.userData.wheels) w.rotation.x -= wheelSpin;
      }
      if (m.userData.spinners) {
        for (const sp of m.userData.spinners) sp.mesh.rotation[sp.axis] += cdt * sp.speed;
      }
      if (m.userData.bobbers) {
        for (const b of m.userData.bobbers) {
          b.mesh.position.y = b.baseY + Math.sin(this.animClock * b.speed + i) * b.amp;
        }
      }
      const carWorldZ = m.position.z + this.trainGroup.position.z;
      const carCurve = this.getTrackCurveAtZ(carWorldZ);
      const carProf = this.getTrackProfileAtZ(carWorldZ);
      if (!this.forkInTurn) {
        m.position.x = carCurve.x;
        m.rotation.y = carCurve.yaw;
      }
      const baseSc = m.userData.baseScale || 1.0;
      const isDragged = i === this.draggedCarIdx;
      const targetLift = isDragged ? 0.78 : 0;
      const curLift = m.userData.liftY ?? 0;
      const nextLift =
        Math.abs(targetLift - curLift) < 0.004
          ? targetLift
          : curLift + (targetLift - curLift) * Math.min(1, cdt * 24);
      m.userData.liftY = nextLift;
      m.position.y = carProf.y + nextLift;
      const targetSc = isDragged ? baseSc * 1.16 : baseSc;
      m.rotation.x = Math.atan(-carProf.slope);
      const sc = m.scale.x + (targetSc - m.scale.x) * Math.min(1, cdt * 14);
      m.scale.setScalar(sc);
    }

    const locoCurve = this.getTrackCurveAtZ(this.trainGroup.position.z);
    const locoProf = this.getTrackProfileAtZ(this.trainGroup.position.z);
    if (!this.forkInTurn) {
      this.loco.position.x = locoCurve.x;
      this.loco.rotation.y = locoCurve.yaw;
    }
    this.loco.rotation.x = Math.atan(-locoProf.slope) + this.locoPitch;
    if (speed > 0.2) {
      this.loco.position.y = locoProf.y + Math.abs(Math.sin(this.animClock * 13)) * 0.055;
      this.steamTimer -= cdt;
      if (this.steamTimer <= 0 && this.steamPuffs.length < 14) {
        this.steamTimer = this.feverActive ? 0.10 : 0.15;
        const mat = new THREE.MeshStandardMaterial({
          color: this.feverActive ? '#ffe478' : this.locoId === 'bullet' ? '#b8f4ff' : this.locoId === 'astral' ? '#dfbdff' : '#f7f4ec',
          emissive: this.feverActive ? '#ff9d1c' : '#000000',
          emissiveIntensity: this.feverActive ? 0.65 : 0,
          roughness: 0.9,
          transparent: true,
          opacity: 0.78,
        });
        const puff = new THREE.Mesh(this.steamGeo, mat);
        puff.position.set(locoCurve.x, locoProf.y + 1.88, -0.78);
        this.scene.add(puff);
        this.steamPuffs.push({ mesh: puff, mat, life: 0, maxLife: 0.85 });
      }
    } else {
      this.loco.position.y += (locoProf.y - this.loco.position.y) * Math.min(1, cdt * 14);
    }

    for (let i = this.steamPuffs.length - 1; i >= 0; i--) {
      const s = this.steamPuffs[i];
      s.life += cdt;
      s.mesh.position.y += 1.65 * cdt;
      s.mesh.position.z += (speed * 0.45 + 1.55) * cdt;
      const t = s.life / s.maxLife;
      s.mesh.scale.setScalar(1 + t * 1.4);
      s.mat.opacity = Math.max(0, (1 - t) * 0.72);
      if (t >= 1) {
        this.scene.remove(s.mesh);
        s.mat.dispose();
        this.steamPuffs.splice(i, 1);
      }
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.t += cdt / pr.dur;
      if (pr.t < 0) {
        pr.mesh.visible = false;
        continue;
      }
      pr.mesh.visible = true;
      const targetZ = pr.targetLoco ? -0.4 : this.gateMesh ? this.gateZ : -14;
      const targetY = pr.targetLoco ? this.getTrackProfileAtZ(-0.4).y + 1.15 : this.getEnemyTargetY();
      const targetX = this.getTrackCurveAtZ(targetZ).x + (pr.spreadX || 0);
      const end = new THREE.Vector3(targetX, targetY, targetZ);
      const u = Math.min(1, pr.t);
      const prevPos = pr.mesh.position.clone();
      pr.mesh.position.lerpVectors(pr.start, end, u);
      pr.mesh.position.x += Math.sin(u * Math.PI) * (pr.spreadX || 0) * 0.6;
      pr.mesh.position.y += Math.sin(u * Math.PI) * pr.arcH;
      if (pr.isRing) {
        const ringBase = pr.tier >= 3 ? 1.2 : pr.tier >= 2 ? 1.1 : 1.0;
        pr.mesh.scale.setScalar((1 + u * 3.3) * ringBase);
        pr.mesh.rotation.z += cdt * 5.2;
        pr.mat.opacity = Math.max(0, (1 - u * 0.7) * 0.94);
        pr.trailTimer = (pr.trailTimer || 0) - cdt;
        if (pr.trailTimer <= 0 && !this.reducedMotion) {
          pr.trailTimer = 0.055;
          const offA = Math.random() * Math.PI * 2;
          const rOff = 0.55 + u * 0.85;
          const spPos = pr.mesh.position.clone().add(new THREE.Vector3(Math.cos(offA) * rOff, Math.sin(offA) * rOff * 0.6, 0));
          this.spawnFxSprite(spPos, pr.trailCol || pr.color, {
            star: true,
            startScale: 0.58,
            endScale: 0.05,
            spin: 5,
            opacity: 0.88,
            maxLife: 0.22,
          });
        }
      } else {
        if (pr.kind === 'mortar' || pr.kind === 'shell') {
          const velDir = pr.mesh.position.clone().sub(prevPos);
          if (velDir.lengthSq() > 1e-6) pr.mesh.lookAt(pr.mesh.position.clone().add(velDir));
        } else if (pr.kind === 'vortex' || pr.kind === 'frost' || pr.kind === 'echo') {
          pr.mesh.rotation.y += cdt * 12;
          pr.mesh.rotation.z += cdt * 7.5;
        } else if (pr.kind === 'slash') {
          pr.mesh.rotation.y += cdt * 16;
        } else {
          pr.mesh.rotation.x += cdt * 10;
          pr.mesh.rotation.y += cdt * 7;
        }
        // Dedicated luminous star-flare & glow comet ribbon trail (isolated from shockRings pool!)
        pr.trailTimer = (pr.trailTimer || 0) - cdt;
        if (pr.trailTimer <= 0) {
          pr.trailTimer = this.reducedMotion ? 0.09 : 0.028;
          const tScale = pr.tier >= 3 ? 1.24 : pr.tier >= 2 ? 1.12 : 1.0;
          const isBig = pr.kind === 'vortex' || pr.kind === 'magma' || pr.kind === 'jackpot' || pr.kind === 'mortar' || pr.kind === 'boulder';
          this.spawnFxSprite(pr.mesh.position, pr.color || '#ffcf5c', {
            star: false,
            normalBlend: true,
            startScale: (isBig ? 0.96 : 0.68) * tScale,
            endScale: 0.06,
            opacity: 0.82,
            maxLife: isBig ? 0.24 : 0.18,
          });
          if (!this.reducedMotion && Math.random() < 0.72) {
            const jPos = pr.mesh.position.clone().add(
              new THREE.Vector3((Math.random() - 0.5) * 0.32, (Math.random() - 0.5) * 0.32, (Math.random() - 0.5) * 0.22)
            );
            this.spawnFxSprite(jPos, pr.trailCol || '#ffffff', {
              star: true,
              vx: (Math.random() - 0.5) * 1.4,
              vy: (Math.random() - 0.2) * 1.2,
              vz: 1.0 + Math.random() * 1.2,
              drag: 2.8,
              startScale: (isBig ? 0.64 : 0.48) * tScale,
              endScale: 0.04,
              spin: (Math.random() - 0.5) * 7,
              opacity: 0.92,
              maxLife: 0.22,
            });
          }
        }
      }
      if (pr.t >= 1) {
        if (pr.isRing) {
          this.spawnFxSprite(end, '#ffffff', { star: true, startScale: 1.1, endScale: 2.8, spin: 4, maxLife: 0.2 });
          this.spawnShockRing(end, pr.color || '#ffe066', 3.4, 0.32, false, { thin: true });
          this._spawnSparkShower(end, pr.color || '#ffe066', '#ffffff', 7, 5.4, { grav: -2.2, size: 0.54, life: 0.32 });
          this._burstDebris(end, pr.color || '#ffe066', 6);
        } else {
          this._spawnImpactSpectacle(end, pr.kind, pr.color || '#ffad42', pr.tier || 1);
        }
        this.scene.remove(pr.mesh);
        if (pr.isGroup) {
          disposeObject(pr.mesh, this.sharedGeos, this.sharedMats);
        } else {
          if (pr.geo) pr.geo.dispose();
          if (pr.mat) pr.mat.dispose();
        }
        this.projectiles.splice(i, 1);
      }
    }

    for (let i = this.shockRings.length - 1; i >= 0; i--) {
      const sr = this.shockRings[i];
      sr.life += cdt;
      const u = Math.min(1, sr.life / sr.maxLife);
      const easeOut = 1 - Math.pow(1 - u, 2);
      const sc = sr.startScale + (sr.endScale - sr.startScale) * easeOut;
      if (sr.pillar) {
        const h = 0.5 + (sr.endHeight - 0.5) * easeOut;
        sr.mesh.scale.set(sc, h, sc);
      } else {
        sr.mesh.scale.setScalar(Math.max(0.02, sc));
      }
      if (sr.spinZ) sr.mesh.rotation.z += sr.spinZ * cdt;
      sr.mat.opacity = Math.max(0, (1 - u) * (sr.baseOp ?? 0.92));
      if (sr.life >= sr.maxLife) {
        this.scene.remove(sr.mesh);
        sr.mat.dispose();
        this.shockRings.splice(i, 1);
      }
    }

    for (let i = this.fxSprites.length - 1; i >= 0; i--) {
      const sp = this.fxSprites[i];
      sp.life += cdt;
      const u = Math.min(1, sp.life / sp.maxLife);
      const damp = Math.exp(-sp.drag * cdt);
      sp.vx *= damp;
      sp.vy = sp.vy * damp + sp.grav * cdt;
      sp.vz *= damp;
      sp.sprite.position.x += sp.vx * cdt;
      sp.sprite.position.y += sp.vy * cdt;
      sp.sprite.position.z += sp.vz * cdt;
      const sc = sp.startScale + (sp.endScale - sp.startScale) * u;
      sp.sprite.scale.setScalar(Math.max(0.02, sc));
      if (sp.spin) sp.mat.rotation += sp.spin * cdt;
      sp.mat.opacity = Math.max(0, (1 - u * u) * sp.baseOp);
      if (sp.life >= sp.maxLife) {
        this.scene.remove(sp.sprite);
        sp.mat.dispose();
        this.fxSprites.splice(i, 1);
      }
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life += cdt;
      const u = Math.min(1, b.life / b.maxLife);
      b.mat.opacity = Math.max(0, (1 - u) * (b.baseOp ?? 1.0));
      if (b.baseRad > 0) {
        const r = Math.max(0.008, b.baseRad * (1 - u * 0.72));
        b.line.scale.set(r, b.baseLen, r);
      }
      if (b.life >= b.maxLife) {
        this.scene.remove(b.line);
        if (b.geo) b.geo.dispose();
        b.mat.dispose();
        this.beams.splice(i, 1);
      }
    }

    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i];
      d.life += cdt;
      d.vel.y -= 15 * cdt;
      d.mesh.position.addScaledVector(d.vel, cdt);
      d.mesh.rotation.x += cdt * 8;
      d.mesh.rotation.y += cdt * 7;
      d.mesh.scale.setScalar(Math.max(0.01, 1 - d.life / d.maxLife));
      if (d.life >= d.maxLife) {
        this.scene.remove(d.mesh);
        this.debris.splice(i, 1);
      }
    }

    const camLerp = Math.min(1, cdt * 4.5);
    const targetTrainY = this.forkInTurn ? 0 : this.getTrackProfileAtZ(this.targetLookAt.z).y;
    const targetTrainX = this.forkInTurn ? 0 : this.getTrackCurveAtZ(this.targetLookAt.z).x;
    this.curTrainElevY += (targetTrainY - this.curTrainElevY) * Math.min(1, cdt * 4.2);
    this.curTrainCurveX += (targetTrainX - this.curTrainCurveX) * Math.min(1, cdt * 5.2);
    this.curCamPos.lerp(this.targetCamPos, camLerp);
    this.curLookAt.lerp(this.targetLookAt, camLerp);
    if (Math.abs(this.curViewOffsetY - this.targetViewOffsetY) > 0.1) {
      this.curViewOffsetY += (this.targetViewOffsetY - this.curViewOffsetY) * Math.min(1, cdt * 6.5);
      if (Math.abs(this.curViewOffsetY - this.targetViewOffsetY) <= 0.25) {
        this.curViewOffsetY = this.targetViewOffsetY;
      }
      this._applyViewOffset();
    }

    const elevY = this.curTrainElevY;
    const curveX = this.curTrainCurveX;
    if (!this.reducedMotion && this.shake > 0.005) {
      this.camera.position.set(
        this.curCamPos.x + curveX + (Math.random() - 0.5) * this.shake,
        this.curCamPos.y + elevY + (Math.random() - 0.5) * this.shake,
        this.curCamPos.z
      );
      this.shake *= 0.85;
    } else {
      this.camera.position.set(this.curCamPos.x + curveX, this.curCamPos.y + elevY, this.curCamPos.z);
      this.shake = 0;
    }
    this.camera.lookAt(this.curLookAt.x + curveX, this.curLookAt.y + elevY, this.curLookAt.z);
    this.renderer.render(this.scene, this.camera);
  }
}
