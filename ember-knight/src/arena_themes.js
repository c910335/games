import * as THREE from 'three';

/**
 * Modular builder for Arenas #3–#10 (keeping all perimeter props wired into
 * `occluders` for smooth camera-occlusion semi-transparency and sharing the
 * 3 pooled lights in `arena.js` for zero WebGL shader recompilation!).
 */
export function buildExtraArenaThemes(scene, ARENA_RADIUS) {
  function makeBaseFloor(group, floorColor, innerColor, ringColor, ringEmissive = 0x000000, slabColor = null) {
    const floorMat = new THREE.MeshStandardMaterial({ color: floorColor, roughness: 0.85, metalness: 0.14, flatShading: true });
    const innerMat = new THREE.MeshStandardMaterial({ color: innerColor, roughness: 0.8, metalness: 0.18, flatShading: true });
    const ringMat = new THREE.MeshStandardMaterial({
      color: ringColor,
      emissive: ringEmissive,
      emissiveIntensity: ringEmissive ? 0.55 : 0,
      roughness: 0.45,
      metalness: 0.65,
      flatShading: true,
    });

    const floorMesh = new THREE.Mesh(new THREE.CylinderGeometry(ARENA_RADIUS + 1.5, ARENA_RADIUS + 2.8, 2.2, 24), floorMat);
    floorMesh.position.y = -1.1;
    floorMesh.receiveShadow = true;
    group.add(floorMesh);

    const innerDisc = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.8, 0.08, 18), innerMat);
    innerDisc.position.y = 0.01;
    innerDisc.receiveShadow = true;
    group.add(innerDisc);

    const centerSeal = new THREE.Mesh(new THREE.RingGeometry(6.0, 6.4, 20), ringMat);
    centerSeal.rotation.x = -Math.PI / 2;
    centerSeal.position.y = 0.06;
    group.add(centerSeal);

    const outerRing = new THREE.Mesh(new THREE.RingGeometry(ARENA_RADIUS - 0.48, ARENA_RADIUS + 0.14, 24), ringMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.04;
    group.add(outerRing);

    const sMat = new THREE.MeshStandardMaterial({ color: slabColor ?? innerColor, roughness: 0.82, metalness: 0.15, flatShading: true });
    const slabGeo = new THREE.CylinderGeometry(1.05, 1.15, 0.08, 6);
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + (i % 3) * 0.1;
      const dist = 7.6 + ((i * 5) % 8);
      const slab = new THREE.Mesh(slabGeo, sMat);
      slab.position.set(Math.cos(a) * dist, 0.02, Math.sin(a) * dist);
      slab.rotation.y = i * 0.9;
      slab.receiveShadow = true;
      group.add(slab);
    }
    return { floorMat, innerMat, ringMat };
  }

  function addPerimeterProps(group, occluders, count, buildPropFn) {
    const r = ARENA_RADIUS + 1.1;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2;
      const x = Math.cos(angle) * r;
      const z = Math.sin(angle) * r;
      const propGroup = new THREE.Group();
      propGroup.position.set(x, 0, z);
      propGroup.rotation.y = -angle;
      const mats = buildPropFn(propGroup, i);
      group.add(propGroup);

      const nextAngle = angle + Math.PI / count;
      occluders.push({
        x,
        z,
        wx: Math.cos(nextAngle) * (r + 0.2),
        wz: Math.sin(nextAngle) * (r + 0.2),
        radius: 2.5,
        wallRadius: 1.8,
        materials: mats,
        opacity: 1.0,
      });
    }
  }

  function addPerimeterLamps(group, occluders, lamps, standColor, outerColor, innerColor) {
    const standMatBase = new THREE.MeshStandardMaterial({ color: standColor, roughness: 0.55, metalness: 0.72, flatShading: true });
    const outerBase = new THREE.MeshBasicMaterial({ color: outerColor });
    const innerBase = new THREE.MeshBasicMaterial({ color: innerColor });

    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const r = ARENA_RADIUS - 0.6;
      const bx = Math.cos(angle) * r;
      const bz = Math.sin(angle) * r;

      const sMat = standMatBase.clone();
      const oMat = outerBase.clone();
      const iMat = innerBase.clone();

      const bGroup = new THREE.Group();
      bGroup.position.set(bx, 0, bz);
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.42, 1.55, 6), sMat);
      stand.position.y = 0.78;
      stand.castShadow = true;
      bGroup.add(stand);

      const flameOuter = new THREE.Mesh(new THREE.OctahedronGeometry(0.40, 0), oMat);
      flameOuter.position.y = 1.95;
      flameOuter.scale.set(0.85, 1.4, 0.85);
      bGroup.add(flameOuter);

      const flameInner = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), iMat);
      flameInner.position.y = 1.92;
      flameInner.scale.set(0.75, 1.2, 0.75);
      bGroup.add(flameInner);

      group.add(bGroup);
      lamps.push({ flameOuter, flameInner, lightIdx: i % 2 === 0 ? i / 2 : -1, phase: i * 1.25 });
      occluders.push({
        x: bx,
        z: bz,
        wx: bx,
        wz: bz,
        radius: 1.95,
        wallRadius: 0,
        materials: [sMat, oMat, iMat],
        opacity: 1.0,
      });
    }
  }

  // #3: Molten Foundry Hall (Brum)
  function buildForge() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x261f1e, 0x352926, 0xff5a18, 0xff4400, 0x3c302c);

    // Glowing molten lava moat encircling the iron foundry floor
    const lavaMoat = new THREE.Mesh(
      new THREE.RingGeometry(ARENA_RADIUS + 1.5, ARENA_RADIUS + 18, 28),
      new THREE.MeshBasicMaterial({ color: 0xd6360a })
    );
    lavaMoat.rotation.x = -Math.PI / 2;
    lavaMoat.position.y = -1.35;
    group.add(lavaMoat);

    const ironBase = new THREE.MeshStandardMaterial({ color: 0x382e2b, roughness: 0.62, metalness: 0.72, flatShading: true });
    const glowBase = new THREE.MeshBasicMaterial({ color: 0xff621a });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = ironBase.clone();
      const m2 = glowBase.clone();
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.8, 7.6 + (i % 2) * 2.2, 1.8), m1);
      col.position.y = 3.8;
      col.castShadow = true;
      pg.add(col);
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 1.92), m2);
      vent.position.y = 2.4;
      pg.add(vent);
      return [m1, m2];
    });
    addPerimeterLamps(group, occluders, lamps, 0x28201e, 0xff4e12, 0xffe066);
    group.visible = false;
    scene.add(group);
    return {
      group, occluders, lamps,
      baseFog: new THREE.Color(0x1f100e), p2Fog: new THREE.Color(0x32110c),
      hemiSky: 0xd98052, hemiGround: 0x3b1812, hemiIntensity: 1.15,
      keyColor: 0xffcba0, keyIntensity: 1.55,
      rimBaseColor: 0xff5514, rimP2Color: 0xff2b00, rimBaseIntensity: 1.1, rimP2Boost: 1.4,
      lampLightColor: 0xff5a18, lampBaseIntensity: 18,
      particleColor: 0xff7b28, particleP2Color: 0xffe066, particleFall: false,
    };
  }

  // #4: Misty Bone Crypt (Malkai)
  function buildCrypt() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x1a2625, 0x253633, 0x3be0a4, 0x1aa874, 0x2d3f3c);

    const barkMat = new THREE.MeshStandardMaterial({ color: 0x1d2624, roughness: 0.94, flatShading: true });
    const tombMat = new THREE.MeshStandardMaterial({ color: 0x344744, roughness: 0.86, flatShading: true });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = (i % 2 === 0 ? barkMat : tombMat).clone();
      if (i % 2 === 0) {
        // Twisted dead crypt tree
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.72, 6.8, 5), m1);
        trunk.position.y = 3.4;
        trunk.rotation.z = 0.14;
        trunk.castShadow = true;
        pg.add(trunk);
        const branch = new THREE.Mesh(new THREE.ConeGeometry(0.4, 3.6, 4), m1);
        branch.position.set(0.7, 5.8, 0.4);
        branch.rotation.z = -0.7;
        pg.add(branch);
      } else {
        // Mossy mausoleum obelisk
        const ob = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.4, 1.2), m1);
        ob.position.y = 2.2;
        ob.castShadow = true;
        pg.add(ob);
      }
      return [m1];
    });
    addPerimeterLamps(group, occluders, lamps, 0x1c2927, 0x28f0a4, 0xc8ffea);
    group.visible = false;
    scene.add(group);
    return {
      group, occluders, lamps,
      baseFog: new THREE.Color(0x0c1918), p2Fog: new THREE.Color(0x0a221c),
      hemiSky: 0x72ccb2, hemiGround: 0x162925, hemiIntensity: 1.08,
      keyColor: 0xbaf5e4, keyIntensity: 1.45,
      rimBaseColor: 0x28e89e, rimP2Color: 0x45ffbe, rimBaseIntensity: 0.95, rimP2Boost: 1.3,
      lampLightColor: 0x2ef0a8, lampBaseIntensity: 17,
      particleColor: 0x62ffca, particleP2Color: 0xb0ffe4, particleFall: false,
    };
  }

  // #5: Cloud-Peak Storm Altar (Kaelvos)
  function buildStormAltar() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x2e313b, 0x454752, 0xe8bc54, 0xc48b20, 0x52525c);

    // Cloud sea swirling far below the peak
    const cloudSea = new THREE.Mesh(
      new THREE.RingGeometry(ARENA_RADIUS + 2, 55, 28),
      new THREE.MeshBasicMaterial({ color: 0x222c42, transparent: true, opacity: 0.75 })
    );
    cloudSea.rotation.x = -Math.PI / 2;
    cloudSea.position.y = -2.8;
    group.add(cloudSea);

    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x6b5c3d, roughness: 0.5, metalness: 0.72, flatShading: true });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x474954, roughness: 0.8, flatShading: true });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = stoneMat.clone();
      const m2 = bronzeMat.clone();
      const h = i % 2 === 0 ? 7.4 : 4.2;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.78, h, 6), m1);
      col.position.y = h / 2;
      col.castShadow = true;
      pg.add(col);
      const rod = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.2, 4), m2);
      rod.position.y = h + 1.0;
      pg.add(rod);
      return [m1, m2];
    });
    addPerimeterLamps(group, occluders, lamps, 0x54472c, 0xffd84d, 0xfff8cc);
    group.visible = false;
    scene.add(group);
    return {
      group, occluders, lamps,
      baseFog: new THREE.Color(0x161d2e), p2Fog: new THREE.Color(0x212438),
      hemiSky: 0x9cb8eb, hemiGround: 0x302b24, hemiIntensity: 1.24,
      keyColor: 0xfff1cc, keyIntensity: 1.75,
      rimBaseColor: 0xffd24a, rimP2Color: 0x70d0ff, rimBaseIntensity: 1.05, rimP2Boost: 1.4,
      lampLightColor: 0xffd85c, lampBaseIntensity: 18,
      particleColor: 0xffe484, particleP2Color: 0x8ce0ff, particleFall: false,
    };
  }

  // #6: Bloodmoon Primeval Forest (Malgrath)
  function buildBloodmoonForest() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x261519, 0x381c22, 0x99202e, 0x6e0e18, 0x3b2025);

    // Colossal Crimson Blood Moon!
    const bloodMoon = new THREE.Mesh(
      new THREE.IcosahedronGeometry(6.2, 2),
      new THREE.MeshBasicMaterial({ color: 0xd91e2e, fog: false })
    );
    bloodMoon.position.set(-4, 15.2, -46);
    group.add(bloodMoon);

    const blackwoodMat = new THREE.MeshStandardMaterial({ color: 0x1c1215, roughness: 0.96, flatShading: true });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = blackwoodMat.clone();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.85, 8.2 + (i % 3) * 1.4, 5), m1);
      trunk.position.y = 4.1;
      trunk.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.12;
      trunk.castShadow = true;
      pg.add(trunk);
      const bough = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.8, 5), m1);
      bough.position.set(0.6, 7.2, 0);
      bough.rotation.z = -0.5;
      pg.add(bough);
      return [m1];
    });
    addPerimeterLamps(group, occluders, lamps, 0x241418, 0xff2238, 0xff949e);
    group.visible = false;
    scene.add(group);
    return {
      group, occluders, lamps,
      baseFog: new THREE.Color(0x1f0b10), p2Fog: new THREE.Color(0x300810),
      hemiSky: 0xd4606e, hemiGround: 0x290e12, hemiIntensity: 1.12,
      keyColor: 0xffb8bf, keyIntensity: 1.5,
      rimBaseColor: 0xff263c, rimP2Color: 0xff0d24, rimBaseIntensity: 1.1, rimP2Boost: 1.45,
      lampLightColor: 0xff2a3e, lampBaseIntensity: 17,
      particleColor: 0xff4c5e, particleP2Color: 0xff1e36, particleFall: false,
    };
  }

  // #7: Frozen Glacial Throne (Eldr)
  function buildFrostThrone() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x2b3e52, 0x3e5873, 0x8ce2ff, 0x38a6d6, 0x567594);

    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x8ad6f5,
      emissive: 0x1b5c80,
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.45,
      flatShading: true,
    });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = iceMat.clone();
      const h = 5.6 + (i % 3) * 2.2;
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.15, h, 5), m1);
      spire.position.y = h / 2;
      spire.rotation.z = (i % 2 === 0 ? 0.14 : -0.14);
      spire.castShadow = true;
      pg.add(spire);
      return [m1];
    });
    addPerimeterLamps(group, occluders, lamps, 0x3c5266, 0x6be0ff, 0xe8fcff);
    group.visible = false;
    scene.add(group);
    return {
      group, occluders, lamps,
      baseFog: new THREE.Color(0x132236), p2Fog: new THREE.Color(0x0d263d),
      hemiSky: 0xbce6ff, hemiGround: 0x243b52, hemiIntensity: 1.32,
      keyColor: 0xebf8ff, keyIntensity: 1.75,
      rimBaseColor: 0x5ed4ff, rimP2Color: 0x8cf0ff, rimBaseIntensity: 1.0, rimP2Boost: 1.3,
      lampLightColor: 0x62dbff, lampBaseIntensity: 16,
      particleColor: 0xe6f8ff, particleP2Color: 0x99ecff, particleFall: true,
    };
  }

  // #8: Grand Dawn Sanctum (Aurelia)
  function buildDawnSanctum() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x524b42, 0x73695b, 0xffd56b, 0xc9942c, 0x877b6a);

    const alabasterMat = new THREE.MeshStandardMaterial({ color: 0xbfb49e, roughness: 0.6, metalness: 0.16, flatShading: true });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe6be5c, roughness: 0.35, metalness: 0.8, flatShading: true });
    addPerimeterProps(group, occluders, 12, (pg) => {
      const m1 = alabasterMat.clone();
      const m2 = goldMat.clone();
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 9.2, 8), m1);
      col.position.y = 4.6;
      col.castShadow = true;
      pg.add(col);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.55, 8), m2);
      band.position.y = 8.9;
      pg.add(band);
      return [m1, m2];
    });
    addPerimeterLamps(group, occluders, lamps, 0xb89648, 0xffd45c, 0xfff8dc);
    group.visible = false;
    scene.add(group);
    return {
      group, occluders, lamps,
      baseFog: new THREE.Color(0x2b241c), p2Fog: new THREE.Color(0x3a2c18),
      hemiSky: 0xfff0cc, hemiGround: 0x4d3f2e, hemiIntensity: 1.36,
      keyColor: 0xfff5db, keyIntensity: 1.85,
      rimBaseColor: 0xffd266, rimP2Color: 0xffe488, rimBaseIntensity: 1.15, rimP2Boost: 1.4,
      lampLightColor: 0xffd666, lampBaseIntensity: 18,
      particleColor: 0xffe899, particleP2Color: 0xfff6cc, particleFall: true,
    };
  }

  // #9: Astral Mirror Lake (Nox & Luna)
  function buildAstralLake() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x14172b, 0x1c2242, 0x9080ff, 0x5c4be0, 0x262c54);

    // Floating shattered obsidian monoliths orbiting rim
    const obMat = new THREE.MeshStandardMaterial({ color: 0x252845, roughness: 0.45, metalness: 0.65, flatShading: true });
    const runeMat = new THREE.MeshBasicMaterial({ color: 0xa488ff });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = obMat.clone();
      const m2 = runeMat.clone();
      const monolith = new THREE.Mesh(new THREE.OctahedronGeometry(1.15, 0), m1);
      monolith.scale.set(0.85, 3.2, 0.85);
      monolith.position.y = 3.8 + (i % 3) * 1.1;
      monolith.castShadow = true;
      pg.add(monolith);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.06, 6, 12), m2);
      ring.position.y = 3.8 + (i % 3) * 1.1;
      ring.rotation.x = Math.PI / 2 + 0.35;
      pg.add(ring);
      return [m1, m2];
    });
    addPerimeterLamps(group, occluders, lamps, 0x2b2c4f, 0x9c7aff, 0xe8dcff);
    group.visible = false;
    scene.add(group);
    return {
      group, occluders, lamps,
      baseFog: new THREE.Color(0x0b0d1f), p2Fog: new THREE.Color(0x140e2e),
      hemiSky: 0x949eff, hemiGround: 0x1b1936, hemiIntensity: 1.18,
      keyColor: 0xd9e0ff, keyIntensity: 1.6,
      rimBaseColor: 0x9c78ff, rimP2Color: 0xd070ff, rimBaseIntensity: 1.1, rimP2Boost: 1.4,
      lampLightColor: 0x9a7eff, lampBaseIntensity: 17,
      particleColor: 0xc2b0ff, particleP2Color: 0xe6c8ff, particleFall: false,
    };
  }

  // #10: Summit of the Eclipse (Solaris — Final Boss!)
  function buildEclipseSummit() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x241d20, 0x332729, 0xe89b38, 0xc46012, 0x3b2e30);

    // Colossal Black-Sun Eclipse dominating the apocalyptic ash sky!
    const blackSun = new THREE.Mesh(
      new THREE.IcosahedronGeometry(6.6, 2),
      new THREE.MeshBasicMaterial({ color: 0x050408, fog: false })
    );
    blackSun.position.set(0, 15.8, -48);
    group.add(blackSun);

    const corona = new THREE.Mesh(
      new THREE.RingGeometry(6.5, 9.2, 32),
      new THREE.MeshBasicMaterial({
        color: 0xff881c,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      })
    );
    corona.position.set(0, 15.8, -47.4);
    group.add(corona);

    // Sea of giant planted broken greatswords around the summit rim!
    const bladeSteel = new THREE.MeshStandardMaterial({ color: 0x524c54, roughness: 0.45, metalness: 0.78, flatShading: true });
    const hiltBronze = new THREE.MeshStandardMaterial({ color: 0x9c7238, roughness: 0.45, metalness: 0.75, flatShading: true });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = bladeSteel.clone();
      const m2 = hiltBronze.clone();
      const h = 5.4 + (i % 3) * 1.8;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.65, h, 0.16), m1);
      blade.position.y = h * 0.45;
      blade.rotation.z = (i % 2 === 0 ? 0.18 : -0.15);
      blade.castShadow = true;
      pg.add(blade);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.26, 0.28), m2);
      guard.position.y = h * 0.85;
      guard.rotation.z = (i % 2 === 0 ? 0.18 : -0.15);
      pg.add(guard);
      return [m1, m2];
    });
    addPerimeterLamps(group, occluders, lamps, 0x261f22, 0xff7b1c, 0xffe488);
    group.visible = false;
    scene.add(group);
    return {
      group, occluders, lamps,
      baseFog: new THREE.Color(0x1a1214), p2Fog: new THREE.Color(0x2b100e),
      hemiSky: 0xd99b66, hemiGround: 0x331c1a, hemiIntensity: 1.18,
      keyColor: 0xffd2a0, keyIntensity: 1.65,
      rimBaseColor: 0xff8020, rimP2Color: 0xff3b18, rimBaseIntensity: 1.15, rimP2Boost: 1.5,
      lampLightColor: 0xff7b22, lampBaseIntensity: 19,
      particleColor: 0xffb854, particleP2Color: 0xff5a18, particleFall: false,
    };
  }

  return {
    forge: buildForge(),
    crypt: buildCrypt(),
    storm: buildStormAltar(),
    bloodmoon: buildBloodmoonForest(),
    frost: buildFrostThrone(),
    sanctum: buildDawnSanctum(),
    astral: buildAstralLake(),
    eclipse: buildEclipseSummit(),
  };
}
