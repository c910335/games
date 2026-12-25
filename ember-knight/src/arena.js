import * as THREE from 'three';
import { buildExtraArenaThemes } from './arena_themes.js';

export const ARENA_RADIUS = 16.0;

/**
 * Multi-theme Low Poly 3D Arena Manager.
 * Uses a SINGLE persistent set of scene lights (hemi, key directional, rim directional,
 * and 3 pooled perimeter point lights) so switching arenas NEVER triggers WebGL shader
 * recompilation while still transforming architecture, palette, sky, and atmosphere.
 *
 * Supported themes:
 *  - 'colosseum' : Ruined Gothic Colosseum (Ashval — obsidian stone, iron braziers, rising embers)
 *  - 'moonlight' : Moonlit Cathedral Courtyard (Veyra — pale marble, tombstones, huge full moon, falling silver petals)
 */
export function createArena(scene) {
  const fogColor = new THREE.Color(0x131019);
  scene.background = fogColor;
  scene.fog = new THREE.FogExp2(0x131019, 0.022);

  // Persistent Scene Lights (constant count across all themes -> 0 shader recompilation!)
  const hemiLight = new THREE.HemisphereLight(0x8898cc, 0x342428, 1.08);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xd4e2ff, 1.6);
  keyLight.position.set(16, 28, -14);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 70;
  const d = 22;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xff7733, 0.75);
  rimLight.position.set(-14, 10, 18);
  scene.add(rimLight);

  // 3 Pooled perimeter PointLights shared across every arena's braziers / lanterns
  // Positioned at 0°, 120°, 240° (matching lamp indices 0, 2, 4) so -Z landmark & +Z camera stay unobstructed
  const pooledLights = [];
  for (let i = 0; i < 3; i++) {
    const angle = ((i * 2) / 6) * Math.PI * 2;
    const r = ARENA_RADIUS - 0.6;
    const pl = new THREE.PointLight(0xff7d2c, 16, 22, 1.7);
    pl.position.set(Math.cos(angle) * r, 2.35, Math.sin(angle) * r);
    scene.add(pl);
    pooledLights.push(pl);
  }

  // Ambient floating particles (rising embers in colosseum, falling silver petals in moonlight)
  const particleCount = 140;
  const particlePositions = new Float32Array(particleCount * 3);
  const particleSpeeds = new Float32Array(particleCount);
  for (let i = 0; i < particleCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * (ARENA_RADIUS + 4);
    particlePositions[i * 3] = Math.cos(a) * r;
    particlePositions[i * 3 + 1] = Math.random() * 11;
    particlePositions[i * 3 + 2] = Math.sin(a) * r;
    particleSpeeds[i] = 0.4 + Math.random() * 0.9;
  }
  const particleGeo = new THREE.BufferGeometry();
  particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
  const particleMat = new THREE.PointsMaterial({
    color: 0xffa652,
    size: 0.14,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const particlePoints = new THREE.Points(particleGeo, particleMat);
  scene.add(particlePoints);

  // =========================================================================
  // Theme 1: Ruined Gothic Colosseum (Ashval)
  // =========================================================================
  function buildColosseum() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];

    const stoneMatDark = new THREE.MeshStandardMaterial({ color: 0x2a2731, roughness: 0.92, metalness: 0.08, flatShading: true });
    const stoneMatMid = new THREE.MeshStandardMaterial({ color: 0x3b3642, roughness: 0.88, metalness: 0.1, flatShading: true });
    const stoneMatAccent = new THREE.MeshStandardMaterial({ color: 0x4b434b, roughness: 0.85, metalness: 0.14, flatShading: true });
    const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0x8a6d3b, roughness: 0.55, metalness: 0.65, flatShading: true });

    const floorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_RADIUS + 1.5, ARENA_RADIUS + 2.8, 2.2, 24),
      stoneMatDark
    );
    floorMesh.position.y = -1.1;
    floorMesh.receiveShadow = true;
    group.add(floorMesh);

    const innerDisc = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.4, 0.08, 16), stoneMatMid);
    innerDisc.position.y = 0.01;
    innerDisc.receiveShadow = true;
    group.add(innerDisc);

    const centerSeal = new THREE.Mesh(new THREE.RingGeometry(5.6, 5.95, 16), goldTrimMat);
    centerSeal.rotation.x = -Math.PI / 2;
    centerSeal.position.y = 0.065;
    group.add(centerSeal);

    const innerMedallion = new THREE.Mesh(new THREE.RingGeometry(2.5, 2.85, 8), goldTrimMat);
    innerMedallion.rotation.x = -Math.PI / 2;
    innerMedallion.position.y = 0.065;
    group.add(innerMedallion);

    // 8 radial stone-bronze compass inlays across the Colosseum floor (InstancedMesh -> 1 draw call!)
    const spokeGeo = new THREE.BoxGeometry(0.18, 0.03, ARENA_RADIUS - 6.6);
    const spokeInst = new THREE.InstancedMesh(spokeGeo, goldTrimMat, 8);
    spokeInst.receiveShadow = true;
    const dummy = new THREE.Object3D();
    const midR = 6.0 + (ARENA_RADIUS - 6.6) * 0.5;
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      dummy.position.set(Math.sin(a) * midR, 0.038, Math.cos(a) * midR);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      spokeInst.setMatrixAt(s, dummy.matrix);
    }
    spokeInst.instanceMatrix.needsUpdate = true;
    group.add(spokeInst);

    const outerRing = new THREE.Mesh(new THREE.RingGeometry(ARENA_RADIUS - 0.5, ARENA_RADIUS + 0.1, 24), stoneMatAccent);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.03;
    outerRing.receiveShadow = true;
    group.add(outerRing);

    const slabGeo = new THREE.CylinderGeometry(1.1, 1.2, 0.09, 6);
    const slabMidInst = new THREE.InstancedMesh(slabGeo, stoneMatMid, 18);
    const slabAccInst = new THREE.InstancedMesh(slabGeo, stoneMatAccent, 18);
    slabMidInst.receiveShadow = true;
    slabAccInst.receiveShadow = true;
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2 + (i % 3) * 0.12;
      const dist = 7.4 + ((i * 7) % 8);
      dummy.position.set(Math.cos(angle) * dist, 0.02, Math.sin(angle) * dist);
      dummy.rotation.set(0, (i * 1.13) % Math.PI, 0);
      dummy.scale.set(0.75 + (i % 4) * 0.22, 1, 0.7 + ((i + 2) % 3) * 0.25);
      dummy.updateMatrix();
      if (i % 2 === 0) slabMidInst.setMatrixAt(i >> 1, dummy.matrix);
      else slabAccInst.setMatrixAt(i >> 1, dummy.matrix);
    }
    slabMidInst.instanceMatrix.needsUpdate = true;
    slabAccInst.instanceMatrix.needsUpdate = true;
    group.add(slabMidInst, slabAccInst);

    // Shared pillar sub-geometries hoisted out of loop
    const plinthGeo = new THREE.BoxGeometry(2.45, 0.45, 2.45);
    const baseGeo = new THREE.BoxGeometry(2.05, 0.95, 2.05);
    const shaftUnitGeo = new THREE.CylinderGeometry(0.68, 0.82, 1, 6);
    const collarGeo = new THREE.CylinderGeometry(0.92, 0.72, 0.42, 6);
    const capGeo = new THREE.BoxGeometry(2.15, 0.65, 2.15);
    const bannerGeo = new THREE.BoxGeometry(0.08, 3.1, 0.88);
    const bannerTipGeo = new THREE.ConeGeometry(0.44, 0.65, 4);
    const jagGeo = new THREE.ConeGeometry(0.72, 1.25, 5);
    const rubbleGeo = new THREE.DodecahedronGeometry(0.62, 0);
    const wallGeo = new THREE.BoxGeometry(0.7, 1.35, 7.0);
    const merlonGeo = new THREE.BoxGeometry(0.78, 0.52, 0.88);

    const pillarCount = 12;
    for (let i = 0; i < pillarCount; i++) {
      const angle = (i / pillarCount) * Math.PI * 2 + Math.PI / pillarCount;
      const r = ARENA_RADIUS + 1.1;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      const pAccent = stoneMatAccent.clone();
      const pMid = stoneMatMid.clone();
      const pDark = stoneMatDark.clone();
      const pBanner = new THREE.MeshStandardMaterial({ color: 0x6e1c22, roughness: 0.9, flatShading: true });

      const pillarGroup = new THREE.Group();
      pillarGroup.position.set(x, 0, z);
      pillarGroup.rotation.y = -angle;

      const plinth = new THREE.Mesh(plinthGeo, pDark);
      plinth.position.y = 0.225;
      plinth.receiveShadow = true;
      pillarGroup.add(plinth);

      const base = new THREE.Mesh(baseGeo, pAccent);
      base.position.y = 0.92;
      base.castShadow = true;
      base.receiveShadow = true;
      pillarGroup.add(base);

      const isBroken = i % 3 === 1;
      const height = isBroken ? 3.2 + (i % 4) * 0.8 : 7.8 + (i % 2) * 1.4;
      const shaft = new THREE.Mesh(shaftUnitGeo, pMid);
      shaft.scale.y = height;
      shaft.position.y = 1.35 + height / 2;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      pillarGroup.add(shaft);

      if (!isBroken) {
        const collar = new THREE.Mesh(collarGeo, pAccent);
        collar.position.y = 1.35 + height;
        pillarGroup.add(collar);
        const cap = new THREE.Mesh(capGeo, pAccent);
        cap.position.y = 1.35 + height + 0.45;
        cap.castShadow = true;
        pillarGroup.add(cap);
        // Hanging tattered crimson war-banner facing inward toward arena center
        const banner = new THREE.Mesh(bannerGeo, pBanner);
        banner.position.set(-0.84, 1.35 + height - 1.8, 0);
        pillarGroup.add(banner);
        const bannerTip = new THREE.Mesh(bannerTipGeo, pBanner);
        bannerTip.rotation.x = Math.PI;
        bannerTip.position.set(-0.84, 1.35 + height - 3.62, 0);
        bannerTip.scale.set(0.22, 1, 1);
        pillarGroup.add(bannerTip);
      } else {
        const jag = new THREE.Mesh(jagGeo, pAccent);
        jag.position.y = 1.35 + height + 0.50;
        jag.rotation.z = 0.24;
        jag.castShadow = true;
        pillarGroup.add(jag);
        // Fallen rubble stone chunk beside broken column
        const rubble = new THREE.Mesh(rubbleGeo, pMid);
        rubble.position.set(-1.1, 0.36, 0.95);
        rubble.rotation.set(0.4, i * 0.9, 0.2);
        rubble.scale.set(1.2, 0.65, 1.0);
        rubble.receiveShadow = true;
        pillarGroup.add(rubble);
      }

      const wall = new THREE.Mesh(wallGeo, pDark);
      wall.position.set(-1.15, 0.65, 4.30);
      wall.rotation.y = -Math.PI / pillarCount;
      wall.receiveShadow = true;
      wall.castShadow = true;
      // Battlement merlon notches mounted directly on top of the rotated wall
      for (const mz of [-2.1, 0, 2.1]) {
        const merlon = new THREE.Mesh(merlonGeo, pAccent);
        merlon.position.set(0, 0.90, mz);
        wall.add(merlon);
      }
      pillarGroup.add(wall);

      group.add(pillarGroup);

      const nextAngle = angle + Math.PI / pillarCount;
      occluders.push({
        x,
        z,
        wx: Math.cos(nextAngle) * (r + 0.2),
        wz: Math.sin(nextAngle) * (r + 0.2),
        radius: 2.65,
        wallRadius: 2.2,
        materials: [pAccent, pMid, pDark, pBanner],
        opacity: 1.0,
      });
    }

    // Focal Backdrop Landmark (z = -24.5): Ruined Gothic Colosseum Grand Archway & Twin Shattered Towers!
    const archGroup = new THREE.Group();
    archGroup.position.set(0, 0, -24.5);
    const ruinStone = new THREE.MeshStandardMaterial({ color: 0x322c3c, roughness: 0.90, flatShading: true });
    const ruinTrim = new THREE.MeshStandardMaterial({ color: 0x544960, roughness: 0.84, flatShading: true });
    const beaconGlow = new THREE.MeshBasicMaterial({ color: 0xff7824 });
    for (const s of [-1, 1]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 2.0, 15.5 + (s > 0 ? 2.0 : 0), 6), ruinStone);
      tower.position.set(s * 6.2, 7.6, 0);
      archGroup.add(tower);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.75, 4.4, 6), ruinTrim);
      spire.position.set(s * 6.2, 16.5 + (s > 0 ? 1.8 : -0.4), 0);
      spire.rotation.z = s * -0.08;
      archGroup.add(spire);
      // Warm distant ember-beacon nestled in each watchtower embrasure (0 extra PointLights)
      const embrasure = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), beaconGlow);
      embrasure.position.set(s * 6.2, 10.6, 1.45);
      embrasure.scale.set(0.75, 1.4, 0.75);
      archGroup.add(embrasure);
      // Broken arch ribs reaching toward the shattered keystone
      const archRib = new THREE.Mesh(new THREE.BoxGeometry(4.8, 1.35, 1.6), ruinTrim);
      archRib.position.set(s * 3.5, 11.4, 0);
      archRib.rotation.z = s * -0.46;
      archGroup.add(archRib);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.95, 1.4), ruinStone);
    lintel.position.set(0, 13.0, -0.4);
    archGroup.add(lintel);
    group.add(archGroup);

    const monolithMat = new THREE.MeshStandardMaterial({ color: 0x171420, roughness: 1, flatShading: true });
    const monoGeo = new THREE.ConeGeometry(1, 1, 5);
    const monoInst = new THREE.InstancedMesh(monoGeo, monolithMat, 18);
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2 + 0.18;
      const dist = 36 + (i % 3) * 9;
      const h = 15 + (i % 5) * 6;
      const rad = 3.8 + (i % 3) * 1.4;
      dummy.position.set(Math.cos(angle) * dist, h * 0.36 - 4, Math.sin(angle) * dist);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.set(rad, h, rad);
      dummy.updateMatrix();
      monoInst.setMatrixAt(i, dummy.matrix);
    }
    monoInst.instanceMatrix.needsUpdate = true;
    group.add(monoInst);

    const moonMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.8, 1),
      new THREE.MeshBasicMaterial({ color: 0xe6e9f5, fog: false })
    );
    moonMesh.position.set(28, 34, -36);
    group.add(moonMesh);

    const colMoonHalo = new THREE.Mesh(
      new THREE.RingGeometry(4.0, 6.2, 20),
      new THREE.MeshBasicMaterial({
        color: 0xbec8eb,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    colMoonHalo.position.set(28, 34, -35.6);
    group.add(colMoonHalo);

    const ironMat = new THREE.MeshStandardMaterial({ color: 0x222026, roughness: 0.65, metalness: 0.7, flatShading: true });
    const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
    const flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xffd25a });
    const brazierStandGeo = new THREE.CylinderGeometry(0.22, 0.45, 1.35, 6);
    const brazierBowlGeo = new THREE.CylinderGeometry(0.68, 0.3, 0.48, 6);
    const brazierOuterGeo = new THREE.OctahedronGeometry(0.42, 0);
    const brazierInnerGeo = new THREE.OctahedronGeometry(0.24, 0);

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const r = ARENA_RADIUS - 0.6;
      const bx = Math.cos(angle) * r;
      const bz = Math.sin(angle) * r;

      const bIron = ironMat.clone();
      const bFlameOuter = flameOuterMat.clone();
      const bFlameInner = flameInnerMat.clone();

      const bGroup = new THREE.Group();
      bGroup.position.set(bx, 0, bz);

      const stand = new THREE.Mesh(brazierStandGeo, bIron);
      stand.position.y = 0.675;
      stand.castShadow = true;
      bGroup.add(stand);

      const bowl = new THREE.Mesh(brazierBowlGeo, bIron);
      bowl.position.y = 1.48;
      bowl.castShadow = true;
      bGroup.add(bowl);

      const flameOuter = new THREE.Mesh(brazierOuterGeo, bFlameOuter);
      flameOuter.position.y = 1.9;
      flameOuter.scale.set(0.85, 1.45, 0.85);
      bGroup.add(flameOuter);

      const flameInner = new THREE.Mesh(brazierInnerGeo, bFlameInner);
      flameInner.position.y = 1.85;
      flameInner.scale.set(0.75, 1.25, 0.75);
      bGroup.add(flameInner);

      group.add(bGroup);
      lamps.push({ flameOuter, flameInner, lightIdx: i % 2 === 0 ? i / 2 : -1, phase: i * 1.37 });
      occluders.push({
        x: bx,
        z: bz,
        wx: bx,
        wz: bz,
        radius: 2.1,
        wallRadius: 0,
        materials: [bIron, bFlameOuter, bFlameInner],
        opacity: 1.0,
      });
    }

    scene.add(group);
    return {
      group,
      occluders,
      lamps,
      baseFog: new THREE.Color(0x131019),
      p2Fog: new THREE.Color(0x211014),
      hemiSky: 0x8898cc,
      hemiGround: 0x342428,
      hemiIntensity: 1.08,
      keyColor: 0xd4e2ff,
      keyIntensity: 1.6,
      rimBaseColor: 0xff7733,
      rimP2Color: 0xff4c1a,
      rimBaseIntensity: 0.75,
      rimP2Boost: 1.35,
      lampLightColor: 0xff7d2c,
      lampBaseIntensity: 16,
      particleColor: 0xffa652,
      particleP2Color: 0xff7636,
      particleFall: false,
    };
  }

  // =========================================================================
  // Theme 2: Moonlit Cathedral Courtyard (Veyra, Pale Duelist)
  // =========================================================================
  function buildMoonlightCourtyard() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];

    const marbleDark = new THREE.MeshStandardMaterial({ color: 0x262c3d, roughness: 0.72, metalness: 0.16, flatShading: true });
    const marbleMid = new THREE.MeshStandardMaterial({ color: 0x3b445c, roughness: 0.65, metalness: 0.2, flatShading: true });
    const marblePale = new THREE.MeshStandardMaterial({ color: 0x62708f, roughness: 0.58, metalness: 0.24, flatShading: true });
    const silverTrim = new THREE.MeshStandardMaterial({
      color: 0xaad4f5,
      emissive: 0x3b76b0,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.72,
      flatShading: true,
    });

    // Pale moonlit marble courtyard disc
    const floorMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(ARENA_RADIUS + 1.5, ARENA_RADIUS + 2.8, 2.2, 24),
      marbleDark
    );
    floorMesh.position.y = -1.1;
    floorMesh.receiveShadow = true;
    group.add(floorMesh);

    const innerDisc = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.4, 0.08, 20), marbleMid);
    innerDisc.position.y = 0.01;
    innerDisc.receiveShadow = true;
    group.add(innerDisc);

    // Silver crescent / cathedral rose-window floor rings + 8 starlight compass rays
    const outerMoonRing = new THREE.Mesh(new THREE.RingGeometry(6.65, 7.05, 24), silverTrim);
    outerMoonRing.rotation.x = -Math.PI / 2;
    outerMoonRing.position.y = 0.065;
    group.add(outerMoonRing);

    const innerMoonRing = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.46, 16), silverTrim);
    innerMoonRing.rotation.x = -Math.PI / 2;
    innerMoonRing.position.y = 0.065;
    group.add(innerMoonRing);

    const rayGeo = new THREE.BoxGeometry(0.14, 0.03, ARENA_RADIUS - 7.4);
    const rayInst = new THREE.InstancedMesh(rayGeo, silverTrim, 8);
    const dummyM = new THREE.Object3D();
    const midRM = 7.1 + (ARENA_RADIUS - 7.6) * 0.5;
    for (let s = 0; s < 8; s++) {
      const a = (s / 8) * Math.PI * 2;
      dummyM.position.set(Math.sin(a) * midRM, 0.04, Math.cos(a) * midRM);
      dummyM.rotation.set(0, a, 0);
      dummyM.scale.set(1, 1, 1);
      dummyM.updateMatrix();
      rayInst.setMatrixAt(s, dummyM.matrix);
    }
    rayInst.instanceMatrix.needsUpdate = true;
    group.add(rayInst);

    const borderRing = new THREE.Mesh(new THREE.RingGeometry(ARENA_RADIUS - 0.45, ARENA_RADIUS + 0.12, 24), marblePale);
    borderRing.rotation.x = -Math.PI / 2;
    borderRing.position.y = 0.03;
    borderRing.receiveShadow = true;
    group.add(borderRing);

    // Pale flagstones & fallen flower petals scattered across the courtyard (InstancedMesh!)
    const slabGeo = new THREE.BoxGeometry(1.7, 0.08, 1.3);
    const paleCount = Math.ceil(32 / 3);
    const midCount = 32 - paleCount;
    const slabPaleInst = new THREE.InstancedMesh(slabGeo, marblePale, paleCount);
    const slabMidInst = new THREE.InstancedMesh(slabGeo, marbleMid, midCount);
    slabPaleInst.receiveShadow = true;
    slabMidInst.receiveShadow = true;
    let pi = 0;
    let mi = 0;
    for (let i = 0; i < 32; i++) {
      const angle = (i / 32) * Math.PI * 2 + (i % 2) * 0.1;
      const dist = 8.4 + ((i * 5) % 7);
      dummyM.position.set(Math.cos(angle) * dist, 0.02, Math.sin(angle) * dist);
      dummyM.rotation.set(0, angle + 0.4, 0);
      dummyM.scale.set(1, 1, 1);
      dummyM.updateMatrix();
      if (i % 3 === 0) slabPaleInst.setMatrixAt(pi++, dummyM.matrix);
      else slabMidInst.setMatrixAt(mi++, dummyM.matrix);
    }
    slabPaleInst.instanceMatrix.needsUpdate = true;
    slabMidInst.instanceMatrix.needsUpdate = true;
    group.add(slabPaleInst, slabMidInst);

    // Perimeter Gothic Spires & Carved Stone Tombstones (shared geometries!)
    const mPlinthGeo = new THREE.BoxGeometry(1.7, 1.1, 1.7);
    const mShaftUnitGeo = new THREE.CylinderGeometry(0.44, 0.62, 1, 6);
    const mFinialGeo = new THREE.ConeGeometry(0.62, 2.2, 6);
    const mTombBaseGeo = new THREE.BoxGeometry(1.6, 0.55, 2.2);
    const mSteleUnitGeo = new THREE.BoxGeometry(0.55, 1, 1.5);
    const mCrossBarGeo = new THREE.BoxGeometry(0.45, 0.35, 2.1);
    const mWallGeo = new THREE.BoxGeometry(0.55, 1.1, 7.0);

    const spireCount = 12;
    for (let i = 0; i < spireCount; i++) {
      const angle = (i / spireCount) * Math.PI * 2 + Math.PI / spireCount;
      const r = ARENA_RADIUS + 1.15;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      const pPale = marblePale.clone();
      const pMid = marbleMid.clone();
      const pDark = marbleDark.clone();

      const propGroup = new THREE.Group();
      propGroup.position.set(x, 0, z);
      propGroup.rotation.y = -angle;

      if (i % 2 === 0) {
        // Tall slender gothic cathedral spire pillar
        const plinth = new THREE.Mesh(mPlinthGeo, pPale);
        plinth.position.y = 0.55;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        propGroup.add(plinth);

        const h = 8.6 + (i % 3) * 1.4;
        const shaft = new THREE.Mesh(mShaftUnitGeo, pMid);
        shaft.scale.y = h;
        shaft.position.y = 1.1 + h / 2;
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        propGroup.add(shaft);

        const finial = new THREE.Mesh(mFinialGeo, pPale);
        finial.position.y = 1.1 + h + 1.1;
        finial.castShadow = true;
        propGroup.add(finial);
      } else {
        // Weathered tall Gothic tombstone & cross stele
        const tombBase = new THREE.Mesh(mTombBaseGeo, pMid);
        tombBase.position.y = 0.275;
        tombBase.castShadow = true;
        tombBase.receiveShadow = true;
        propGroup.add(tombBase);

        const slabH = 3.2 + (i % 3) * 0.7;
        const stele = new THREE.Mesh(mSteleUnitGeo, pPale);
        stele.scale.y = slabH;
        stele.position.y = 0.55 + slabH / 2;
        stele.rotation.z = (i % 4 === 1 ? 0.08 : -0.06);
        stele.castShadow = true;
        stele.receiveShadow = true;
        propGroup.add(stele);

        const crossBar = new THREE.Mesh(mCrossBarGeo, pPale);
        crossBar.position.y = 0.55 + slabH * 0.72;
        crossBar.castShadow = true;
        propGroup.add(crossBar);
      }

      // Low ornate iron-stone balustrade wall spanning cleanly between spires
      const wall = new THREE.Mesh(mWallGeo, pDark);
      wall.position.set(-1.15, 0.55, 4.29);
      wall.rotation.y = -Math.PI / spireCount;
      wall.receiveShadow = true;
      wall.castShadow = true;
      propGroup.add(wall);

      group.add(propGroup);

      const nextAngle = angle + Math.PI / spireCount;
      occluders.push({
        x,
        z,
        wx: Math.cos(nextAngle) * (r + 0.2),
        wz: Math.sin(nextAngle) * (r + 0.2),
        radius: 2.45,
        wallRadius: 2.0,
        materials: [pPale, pMid, pDark],
        opacity: 1.0,
      });
    }

    // Focal Backdrop Landmark (z = -24.5): Moonlit Gothic Chapel Facade & Glowing Silver Rose Window!
    const chapelGroup = new THREE.Group();
    chapelGroup.position.set(0, 0, -24.5);
    const chapelStone = new THREE.MeshStandardMaterial({ color: 0x22293c, roughness: 0.78, flatShading: true });
    const chapelTrim = new THREE.MeshStandardMaterial({ color: 0x4b5878, roughness: 0.65, flatShading: true });
    const roseGlowMat = new THREE.MeshBasicMaterial({
      color: 0x9ad8ff,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const s of [-1, 1]) {
      const spireBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 13.5, 2.4), chapelStone);
      spireBase.position.set(s * 6.8, 6.75, 0);
      chapelGroup.add(spireBase);
      const spireRoof = new THREE.Mesh(new THREE.ConeGeometry(2.0, 6.8, 4), chapelTrim);
      spireRoof.position.set(s * 6.8, 16.8, 0);
      spireRoof.rotation.y = Math.PI / 4;
      chapelGroup.add(spireRoof);
      // Pointed Gothic arch ribs meeting cleanly at the apex keystone (x = 0)
      const archButtress = new THREE.Mesh(new THREE.BoxGeometry(7.2, 1.15, 1.35), chapelTrim);
      archButtress.position.set(s * 3.15, 12.15, 0);
      archButtress.rotation.z = s * -0.46;
      chapelGroup.add(archButtress);
      // Lateral stone spandrel mullions anchoring the rose window solidly into both towers
      const sidePier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.6, 1.0), chapelStone);
      sidePier.position.set(s * 3.05, 8.7, 0.15);
      chapelGroup.add(sidePier);
      const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.72, 0.95), chapelTrim);
      tieBeam.position.set(s * 4.35, 8.6, 0.15);
      chapelGroup.add(tieBeam);
    }
    // Lower stone gallery transom & apex keystone joining the Gothic facade into one cohesive structure
    const transom = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.95, 1.3), chapelStone);
    transom.position.set(0, 5.45, 0.1);
    chapelGroup.add(transom);
    const keystone = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), chapelTrim);
    keystone.position.set(0, 13.65, 0.1);
    chapelGroup.add(keystone);
    // Bake 45° Y-alignment into ConeGeometry BEFORE non-uniform Z-scale so the triangular gable stays perfectly flush
    const gable = new THREE.Mesh(new THREE.ConeGeometry(6.8, 5.2, 4).rotateY(Math.PI / 4), chapelStone);
    gable.position.set(0, 14.2, -0.5);
    gable.scale.set(1.15, 1, 0.22);
    chapelGroup.add(gable);
    const roseOuter = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.24, 6, 16), chapelTrim);
    roseOuter.position.set(0, 8.6, 0.35);
    chapelGroup.add(roseOuter);
    const roseInner = new THREE.Mesh(new THREE.RingGeometry(0.65, 2.55, 16), roseGlowMat);
    roseInner.position.set(0, 8.6, 0.32);
    chapelGroup.add(roseInner);
    for (let sp = 0; sp < 8; sp++) {
      const a = (sp / 8) * Math.PI * 2;
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.16, 5.1, 0.14), chapelTrim);
      mullion.position.set(0, 8.6, 0.38);
      mullion.rotation.z = a;
      chapelGroup.add(mullion);
    }
    group.add(chapelGroup);

    // Distant gothic cathedral silhouettes & dead cypress needles (InstancedMesh!)
    const spireSilMat = new THREE.MeshStandardMaterial({ color: 0x151b2c, roughness: 1, flatShading: true });
    const spireSilGeo = new THREE.ConeGeometry(2.2, 1, 5);
    const spireSilInst = new THREE.InstancedMesh(spireSilGeo, spireSilMat, 18);
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2 + 0.15;
      const dist = 34 + (i % 3) * 9;
      const h = 15 + (i % 4) * 6;
      dummyM.position.set(Math.cos(angle) * dist, h * 0.42 - 3, Math.sin(angle) * dist);
      dummyM.rotation.set(0, 0, 0);
      dummyM.scale.set(1, h, 1);
      dummyM.updateMatrix();
      spireSilInst.setMatrixAt(i, dummyM.matrix);
    }
    spireSilInst.instanceMatrix.needsUpdate = true;
    group.add(spireSilInst);

    // Colossal Pale Full Moon looming behind the courtyard!
    const hugeMoon = new THREE.Mesh(
      new THREE.IcosahedronGeometry(8.5, 2),
      new THREE.MeshBasicMaterial({ color: 0xdfefff, fog: false })
    );
    hugeMoon.position.set(8, 22, -46);
    group.add(hugeMoon);

    const moonHalo = new THREE.Mesh(
      new THREE.RingGeometry(8.8, 12.6, 24),
      new THREE.MeshBasicMaterial({
        color: 0x7db8ff,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    moonHalo.position.set(8, 22, -45.5);
    group.add(moonHalo);

    // 6 Tall Silver-Iron Soul Lanterns with pale moon-cyan flame orbs (shared geometries!)
    const lanternIronMat = new THREE.MeshStandardMaterial({ color: 0x333c4d, roughness: 0.5, metalness: 0.78, flatShading: true });
    const soulOuterMat = new THREE.MeshBasicMaterial({ color: 0x70d6ff });
    const soulInnerMat = new THREE.MeshBasicMaterial({ color: 0xe8fbff });
    const lPoleGeo = new THREE.CylinderGeometry(0.11, 0.24, 2.1, 6);
    const lCageGeo = new THREE.CylinderGeometry(0.38, 0.24, 0.58, 6);
    const lOuterGeo = new THREE.OctahedronGeometry(0.36, 0);
    const lInnerGeo = new THREE.OctahedronGeometry(0.20, 0);

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const r = ARENA_RADIUS - 0.6;
      const bx = Math.cos(angle) * r;
      const bz = Math.sin(angle) * r;

      const lIron = lanternIronMat.clone();
      const lOuter = soulOuterMat.clone();
      const lInner = soulInnerMat.clone();

      const lGroup = new THREE.Group();
      lGroup.position.set(bx, 0, bz);

      const pole = new THREE.Mesh(lPoleGeo, lIron);
      pole.position.y = 1.05;
      pole.castShadow = true;
      lGroup.add(pole);

      const cage = new THREE.Mesh(lCageGeo, lIron);
      cage.position.y = 2.15;
      lGroup.add(cage);

      const flameOuter = new THREE.Mesh(lOuterGeo, lOuter);
      flameOuter.position.y = 2.38;
      flameOuter.scale.set(0.85, 1.35, 0.85);
      lGroup.add(flameOuter);

      const flameInner = new THREE.Mesh(lInnerGeo, lInner);
      flameInner.position.y = 2.36;
      flameInner.scale.set(0.75, 1.15, 0.75);
      lGroup.add(flameInner);

      group.add(lGroup);
      lamps.push({ flameOuter, flameInner, lightIdx: i % 2 === 0 ? i / 2 : -1, phase: i * 1.15 });
      occluders.push({
        x: bx,
        z: bz,
        wx: bx,
        wz: bz,
        radius: 1.9,
        wallRadius: 0,
        materials: [lIron, lOuter, lInner],
        opacity: 1.0,
      });
    }

    group.visible = false;
    scene.add(group);
    return {
      group,
      occluders,
      lamps,
      baseFog: new THREE.Color(0x0d1222),
      p2Fog: new THREE.Color(0x131932),
      hemiSky: 0xaad0ff,
      hemiGround: 0x222c46,
      hemiIntensity: 1.22,
      keyColor: 0xe6f2ff,
      keyIntensity: 1.75,
      rimBaseColor: 0x6ecbff,
      rimP2Color: 0x9c88ff,
      rimBaseIntensity: 0.9,
      rimP2Boost: 1.25,
      lampLightColor: 0x6fd8ff,
      lampBaseIntensity: 15,
      particleColor: 0xdbeeff,
      particleP2Color: 0x8ce5ff,
      particleFall: true,
    };
  }

  const themeBuilders = {
    colosseum: buildColosseum,
    moonlight: buildMoonlightCourtyard,
    ...buildExtraArenaThemes(scene, ARENA_RADIUS),
  };
  const themes = {};

  function ensureTheme(themeId) {
    const key = themeBuilders[themeId] ? themeId : 'colosseum';
    if (!themes[key]) {
      themes[key] = themeBuilders[key]();
    }
    return { key, theme: themes[key] };
  }

  let activeThemeName = 'colosseum';
  let activeTheme = ensureTheme('colosseum').theme;
  let phase2Blend = 0;
  const _rimBaseColorObj = new THREE.Color();
  const _rimP2ColorObj = new THREE.Color();
  const _partBaseColorObj = new THREE.Color();
  const _partP2ColorObj = new THREE.Color();

  function applyTheme(themeId) {
    const { key: nextName, theme: nextTheme } = ensureTheme(themeId);
    activeThemeName = nextName;
    for (const [key, t] of Object.entries(themes)) {
      t.group.visible = key === nextName;
      // Restore opacity on hidden theme occluders cleanly
      if (key !== nextName) {
        for (const occ of t.occluders) {
          occ.opacity = 1.0;
          for (const m of occ.materials) {
            if (m.transparent) {
              m.transparent = false;
              m.depthWrite = true;
              m.needsUpdate = true;
            }
            m.opacity = 1.0;
          }
        }
      }
    }
    activeTheme = nextTheme;
    phase2Blend = 0;

    scene.background.copy(activeTheme.baseFog);
    scene.fog.color.copy(activeTheme.baseFog);
    hemiLight.color.setHex(activeTheme.hemiSky);
    hemiLight.groundColor.setHex(activeTheme.hemiGround);
    hemiLight.intensity = activeTheme.hemiIntensity;
    keyLight.color.setHex(activeTheme.keyColor);
    keyLight.intensity = activeTheme.keyIntensity;
    rimLight.color.setHex(activeTheme.rimBaseColor);
    rimLight.intensity = activeTheme.rimBaseIntensity;
    particleMat.color.setHex(activeTheme.particleColor);
    for (const pl of pooledLights) {
      pl.color.setHex(activeTheme.lampLightColor);
      pl.intensity = activeTheme.lampBaseIntensity;
    }
  }

  applyTheme('colosseum');

  function distToSegment2D(px, pz, ax, az, bx, bz) {
    const vx = bx - ax;
    const vz = bz - az;
    const wx = px - ax;
    const wz = pz - az;
    const lenSq = vx * vx + vz * vz;
    if (lenSq < 1e-6) return Math.hypot(wx, wz);
    const t = Math.max(0, Math.min(1, (wx * vx + wz * vz) / lenSq));
    return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
  }

  return {
    get occluders() {
      return activeTheme.occluders;
    },
    get currentTheme() {
      return activeThemeName;
    },
    setTheme(themeId) {
      applyTheme(themeId);
    },
    setPhase(phase) {
      this._targetPhase2 = phase >= 3 ? 1.65 : phase >= 2 ? 1.0 : 0;
    },
    setPhase2(active) {
      this.setPhase(active ? 2 : 1);
    },
    _targetPhase2: 0,
    update(dt, elapsed, camPos = null, playerPos = null, lookPos = null) {
      phase2Blend += (this._targetPhase2 - phase2Blend) * Math.min(1, dt * 1.4);
      const t = activeTheme;

      // Smoothly fade perimeter pillars/tombstones/lamps blocking the camera line of sight
      for (const occ of t.occluders) {
        let blocked = false;
        if (camPos && playerPos) {
          const dPlayer = distToSegment2D(occ.x, occ.z, camPos.x, camPos.z, playerPos.x, playerPos.z);
          const dWall = distToSegment2D(occ.wx, occ.wz, camPos.x, camPos.z, playerPos.x, playerPos.z);
          const dCam = Math.hypot(occ.x - camPos.x, occ.z - camPos.z);
          const dLook = lookPos
            ? distToSegment2D(occ.x, occ.z, camPos.x, camPos.z, lookPos.x, lookPos.z)
            : 999;

          if (dPlayer < occ.radius || dWall < occ.wallRadius || dCam < 3.6 || dLook < occ.radius * 0.92) {
            blocked = true;
          }
        }
        const targetOpacity = blocked ? 0.18 : 1.0;
        occ.opacity += (targetOpacity - occ.opacity) * Math.min(1, dt * 12);
        const isFaded = occ.opacity < 0.985;
        for (const m of occ.materials) {
          if (m.transparent !== isFaded) {
            m.transparent = isFaded;
            m.depthWrite = !isFaded;
            m.needsUpdate = true;
          }
          m.opacity = isFaded ? occ.opacity : 1.0;
        }
      }

      // Shift arena atmosphere smoothly across Phase 1 (0), Phase 2 (1.0), and Phase 3 Overdrive (1.65)
      const p2Lerp = Math.min(1, phase2Blend);
      scene.background.lerpColors(t.baseFog, t.p2Fog, p2Lerp);
      scene.fog.color.copy(scene.background);
      rimLight.intensity = t.rimBaseIntensity + phase2Blend * t.rimP2Boost;
      _rimBaseColorObj.setHex(t.rimBaseColor);
      _rimP2ColorObj.setHex(t.rimP2Color);
      rimLight.color.lerpColors(_rimBaseColorObj, _rimP2ColorObj, p2Lerp);
      _partBaseColorObj.setHex(t.particleColor);
      _partP2ColorObj.setHex(t.particleP2Color);
      particleMat.color.lerpColors(_partBaseColorObj, _partP2ColorObj, p2Lerp);

      // Animate arena-specific monumental & celestial details (astrolabe, eclipse corona, aurora, lava)
      if (typeof t.animate === 'function') {
        t.animate(elapsed, dt, phase2Blend);
      }

      // Animate braziers / soul lanterns & pooled lights
      for (const lamp of t.lamps) {
        const flick = Math.sin(elapsed * 9.5 + lamp.phase) * 0.14 + Math.cos(elapsed * 15.2 + lamp.phase) * 0.08;
        lamp.flameOuter.scale.set(0.85 + flick * 0.5, 1.4 + flick * 1.4 + phase2Blend * 0.35, 0.85 + flick * 0.5);
        lamp.flameOuter.rotation.y = elapsed * 1.6 + lamp.phase;
        lamp.flameInner.scale.set(0.75 + flick * 0.4, 1.2 + flick * 1.1, 0.75 + flick * 0.4);
        if (lamp.lightIdx >= 0) {
          pooledLights[lamp.lightIdx].intensity = (t.lampBaseIntensity + phase2Blend * 10) + flick * 16;
        }
      }

      // Animate ambient ash (rising) or moonlit petals (drifting downward)
      const posAttr = particleGeo.attributes.position;
      const speedMult = 1 + phase2Blend * 2.0;
      const dir = t.particleFall ? -1 : 1;
      for (let i = 0; i < particleCount; i++) {
        let x = posAttr.getX(i);
        let y = posAttr.getY(i) + dir * particleSpeeds[i] * speedMult * dt;
        let z = posAttr.getZ(i);
        x += Math.sin(elapsed * 0.9 + i) * (t.particleFall ? 0.55 : 0.25) * dt;
        z += Math.cos(elapsed * 0.75 + i) * (t.particleFall ? 0.45 : 0.25) * dt;
        if ((!t.particleFall && y > 12) || (t.particleFall && y < 0.1)) {
          y = t.particleFall ? 11.5 : 0.1;
          const a = Math.random() * Math.PI * 2;
          const r = Math.random() * (ARENA_RADIUS + 2);
          x = Math.cos(a) * r;
          z = Math.sin(a) * r;
        }
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;
    },
  };
}
