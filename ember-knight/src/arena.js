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
  const pooledLights = [];
  for (let i = 0; i < 3; i++) {
    const angle = ((i * 2) / 6) * Math.PI * 2 + Math.PI / 6;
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
    centerSeal.position.y = 0.06;
    group.add(centerSeal);

    const outerRing = new THREE.Mesh(new THREE.RingGeometry(ARENA_RADIUS - 0.5, ARENA_RADIUS + 0.1, 24), stoneMatAccent);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.03;
    outerRing.receiveShadow = true;
    group.add(outerRing);

    const slabGeo = new THREE.CylinderGeometry(1.1, 1.2, 0.09, 6);
    for (let i = 0; i < 36; i++) {
      const angle = (i / 36) * Math.PI * 2 + (i % 3) * 0.12;
      const dist = 7.4 + ((i * 7) % 8);
      const slab = new THREE.Mesh(slabGeo, i % 2 === 0 ? stoneMatMid : stoneMatAccent);
      slab.position.set(Math.cos(angle) * dist, 0.02, Math.sin(angle) * dist);
      slab.rotation.y = (i * 1.13) % Math.PI;
      slab.scale.set(0.75 + (i % 4) * 0.22, 1, 0.7 + ((i + 2) % 3) * 0.25);
      slab.receiveShadow = true;
      group.add(slab);
    }

    const pillarCount = 12;
    for (let i = 0; i < pillarCount; i++) {
      const angle = (i / pillarCount) * Math.PI * 2;
      const r = ARENA_RADIUS + 1.1;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;

      const pAccent = stoneMatAccent.clone();
      const pMid = stoneMatMid.clone();
      const pDark = stoneMatDark.clone();

      const pillarGroup = new THREE.Group();
      pillarGroup.position.set(x, 0, z);
      pillarGroup.rotation.y = -angle;

      const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 2.1), pAccent);
      base.position.y = 0.6;
      base.castShadow = true;
      base.receiveShadow = true;
      pillarGroup.add(base);

      const isBroken = i % 3 === 1;
      const height = isBroken ? 3.2 + (i % 4) * 0.8 : 7.8 + (i % 2) * 1.4;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, height, 6), pMid);
      shaft.position.y = 1.2 + height / 2;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      pillarGroup.add(shaft);

      if (!isBroken) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.7, 2.0), pAccent);
        cap.position.y = 1.2 + height + 0.35;
        cap.castShadow = true;
        pillarGroup.add(cap);
      } else {
        const jag = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.1, 5), pAccent);
        jag.position.y = 1.2 + height + 0.45;
        jag.rotation.z = 0.22;
        jag.castShadow = true;
        pillarGroup.add(jag);
      }

      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.35, 6.2), pDark);
      wall.position.set(0.35, 0.65, 3.8);
      wall.rotation.y = Math.PI / pillarCount;
      wall.receiveShadow = true;
      wall.castShadow = true;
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
        materials: [pAccent, pMid, pDark],
        opacity: 1.0,
      });
    }

    const monolithMat = new THREE.MeshStandardMaterial({ color: 0x171420, roughness: 1, flatShading: true });
    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2 + 0.2;
      const dist = 34 + (i % 3) * 10;
      const h = 14 + (i % 5) * 7;
      const mono = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3.4, h, 5), monolithMat);
      mono.position.set(Math.cos(angle) * dist, h * 0.35 - 4, Math.sin(angle) * dist);
      mono.rotation.y = i * 0.7;
      group.add(mono);
    }

    const moonMesh = new THREE.Mesh(
      new THREE.IcosahedronGeometry(3.8, 1),
      new THREE.MeshBasicMaterial({ color: 0xe6e9f5, fog: false })
    );
    moonMesh.position.set(28, 34, -36);
    group.add(moonMesh);

    const ironMat = new THREE.MeshStandardMaterial({ color: 0x222026, roughness: 0.65, metalness: 0.7, flatShading: true });
    const flameOuterMat = new THREE.MeshBasicMaterial({ color: 0xff6a1a });
    const flameInnerMat = new THREE.MeshBasicMaterial({ color: 0xffd25a });

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const r = ARENA_RADIUS - 0.6;
      const bx = Math.cos(angle) * r;
      const bz = Math.sin(angle) * r;

      const bIron = ironMat.clone();
      const bFlameOuter = flameOuterMat.clone();
      const bFlameInner = flameInnerMat.clone();

      const bGroup = new THREE.Group();
      bGroup.position.set(bx, 0, bz);

      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.45, 1.35, 6), bIron);
      stand.position.y = 0.675;
      stand.castShadow = true;
      bGroup.add(stand);

      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.3, 0.48, 6), bIron);
      bowl.position.y = 1.48;
      bowl.castShadow = true;
      bGroup.add(bowl);

      const flameOuter = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), bFlameOuter);
      flameOuter.position.y = 1.9;
      flameOuter.scale.set(0.85, 1.45, 0.85);
      bGroup.add(flameOuter);

      const flameInner = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), bFlameInner);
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

    // Silver crescent / cathedral rose-window floor rings
    const outerMoonRing = new THREE.Mesh(new THREE.RingGeometry(6.65, 7.05, 24), silverTrim);
    outerMoonRing.rotation.x = -Math.PI / 2;
    outerMoonRing.position.y = 0.06;
    group.add(outerMoonRing);

    const innerMoonRing = new THREE.Mesh(new THREE.RingGeometry(3.2, 3.42, 16), silverTrim);
    innerMoonRing.rotation.x = -Math.PI / 2;
    innerMoonRing.position.y = 0.06;
    group.add(innerMoonRing);

    const borderRing = new THREE.Mesh(new THREE.RingGeometry(ARENA_RADIUS - 0.45, ARENA_RADIUS + 0.12, 24), marblePale);
    borderRing.rotation.x = -Math.PI / 2;
    borderRing.position.y = 0.03;
    borderRing.receiveShadow = true;
    group.add(borderRing);

    // Pale flagstones & fallen flower petals scattered across the courtyard
    const slabGeo = new THREE.BoxGeometry(1.7, 0.08, 1.3);
    for (let i = 0; i < 32; i++) {
      const angle = (i / 32) * Math.PI * 2 + (i % 2) * 0.1;
      const dist = 8.4 + ((i * 5) % 7);
      const slab = new THREE.Mesh(slabGeo, i % 3 === 0 ? marblePale : marbleMid);
      slab.position.set(Math.cos(angle) * dist, 0.02, Math.sin(angle) * dist);
      slab.rotation.y = angle + 0.4;
      slab.receiveShadow = true;
      group.add(slab);
    }

    // Perimeter Gothic Spires & Carved Stone Tombstones (all camera-occludable!)
    const spireCount = 12;
    for (let i = 0; i < spireCount; i++) {
      const angle = (i / spireCount) * Math.PI * 2;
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
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.1, 1.7), pPale);
        plinth.position.y = 0.55;
        plinth.castShadow = true;
        plinth.receiveShadow = true;
        propGroup.add(plinth);

        const h = 8.6 + (i % 3) * 1.4;
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.62, h, 6), pMid);
        shaft.position.y = 1.1 + h / 2;
        shaft.castShadow = true;
        shaft.receiveShadow = true;
        propGroup.add(shaft);

        const finial = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.2, 6), pPale);
        finial.position.y = 1.1 + h + 1.1;
        finial.castShadow = true;
        propGroup.add(finial);
      } else {
        // Weathered tall Gothic tombstone & cross stele
        const tombBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.55, 2.2), pMid);
        tombBase.position.y = 0.275;
        tombBase.castShadow = true;
        tombBase.receiveShadow = true;
        propGroup.add(tombBase);

        const slabH = 3.2 + (i % 3) * 0.7;
        const stele = new THREE.Mesh(new THREE.BoxGeometry(0.55, slabH, 1.5), pPale);
        stele.position.y = 0.55 + slabH / 2;
        stele.rotation.z = (i % 4 === 1 ? 0.08 : -0.06);
        stele.castShadow = true;
        stele.receiveShadow = true;
        propGroup.add(stele);

        const crossBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.35, 2.1), pPale);
        crossBar.position.y = 0.55 + slabH * 0.72;
        crossBar.castShadow = true;
        propGroup.add(crossBar);
      }

      // Low ornate iron-stone balustrade wall between spires
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.1, 6.2), pDark);
      wall.position.set(0.35, 0.55, 3.8);
      wall.rotation.y = Math.PI / spireCount;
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

    // Distant gothic cathedral silhouettes & dead cypress needles
    const spireSilMat = new THREE.MeshStandardMaterial({ color: 0x151b2c, roughness: 1, flatShading: true });
    for (let i = 0; i < 18; i++) {
      const angle = (i / 18) * Math.PI * 2 + 0.15;
      const dist = 32 + (i % 3) * 9;
      const h = 15 + (i % 4) * 6;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(2.2, h, 5), spireSilMat);
      spire.position.set(Math.cos(angle) * dist, h * 0.42 - 3, Math.sin(angle) * dist);
      group.add(spire);
    }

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

    // 6 Tall Silver-Iron Soul Lanterns with pale moon-cyan flame orbs
    const lanternIronMat = new THREE.MeshStandardMaterial({ color: 0x333c4d, roughness: 0.5, metalness: 0.78, flatShading: true });
    const soulOuterMat = new THREE.MeshBasicMaterial({ color: 0x70d6ff });
    const soulInnerMat = new THREE.MeshBasicMaterial({ color: 0xe8fbff });

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const r = ARENA_RADIUS - 0.6;
      const bx = Math.cos(angle) * r;
      const bz = Math.sin(angle) * r;

      const lIron = lanternIronMat.clone();
      const lOuter = soulOuterMat.clone();
      const lInner = soulInnerMat.clone();

      const lGroup = new THREE.Group();
      lGroup.position.set(bx, 0, bz);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.24, 2.1, 6), lIron);
      pole.position.y = 1.05;
      pole.castShadow = true;
      lGroup.add(pole);

      const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.24, 0.58, 6), lIron);
      cage.position.y = 2.15;
      lGroup.add(cage);

      const flameOuter = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), lOuter);
      flameOuter.position.y = 2.38;
      flameOuter.scale.set(0.85, 1.35, 0.85);
      lGroup.add(flameOuter);

      const flameInner = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), lInner);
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
      scene.background.lerpColors(t.baseFog, t.p2Fog, Math.min(1, phase2Blend));
      scene.fog.color.copy(scene.background);
      rimLight.intensity = t.rimBaseIntensity + phase2Blend * t.rimP2Boost;
      rimLight.color.setHex(phase2Blend > 0.3 ? t.rimP2Color : t.rimBaseColor);
      particleMat.color.setHex(phase2Blend > 0.4 ? t.particleP2Color : t.particleColor);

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
