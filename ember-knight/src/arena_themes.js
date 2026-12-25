import * as THREE from 'three';

/**
 * Modular builder for Arenas #3–#10 (keeping all perimeter props wired into
 * `occluders` for smooth camera-occlusion semi-transparency and sharing the
 * 3 pooled lights in `arena.js` for zero WebGL shader recompilation!).
 */
export function buildExtraArenaThemes(scene, ARENA_RADIUS) {
  // Shared reusable BufferGeometries across all 8 arenas (#3–#10) to slash GPU memory & draw calls!
  const sharedFloorGeo = new THREE.CylinderGeometry(ARENA_RADIUS + 1.5, ARENA_RADIUS + 2.8, 2.2, 24);
  const sharedInnerDiscGeo = new THREE.CylinderGeometry(6.6, 6.8, 0.08, 18);
  const sharedCenterSealGeo = new THREE.RingGeometry(6.0, 6.42, 20);
  const sharedOuterRingGeo = new THREE.RingGeometry(ARENA_RADIUS - 0.48, ARENA_RADIUS + 0.16, 24);
  const sharedSpokeGeo = new THREE.BoxGeometry(0.16, 0.03, ARENA_RADIUS - 6.8);
  const sharedSlabGeo = new THREE.CylinderGeometry(1.05, 1.15, 0.08, 6);
  const sharedCurbGeo = new THREE.BoxGeometry(0.68, 0.24, 2.9);
  const sharedLampPlinthGeo = new THREE.CylinderGeometry(0.46, 0.56, 0.28, 6);
  const sharedLampStandGeo = new THREE.CylinderGeometry(0.18, 0.34, 1.32, 6);
  const sharedLampBowlGeo = new THREE.CylinderGeometry(0.62, 0.24, 0.42, 6);
  const sharedLampProngGeo = new THREE.ConeGeometry(0.08, 0.42, 4);
  const sharedLampOuterGeo = new THREE.OctahedronGeometry(0.40, 0);
  const sharedLampInnerGeo = new THREE.OctahedronGeometry(0.22, 0);
  const sharedHorizonGeos = {};
  const _instDummy = new THREE.Object3D();

  function makeBaseFloor(
    group,
    floorColor,
    innerColor,
    ringColor,
    ringEmissive = 0x000000,
    slabColor = null,
    {
      floorRoughness = 0.85,
      floorMetalness = 0.14,
      spokeCount = 8,
      innerRingSides = 8,
    } = {}
  ) {
    const floorMat = new THREE.MeshStandardMaterial({
      color: floorColor,
      roughness: floorRoughness,
      metalness: floorMetalness,
      flatShading: true,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: innerColor,
      roughness: Math.max(0.22, floorRoughness - 0.05),
      metalness: Math.min(0.85, floorMetalness + 0.05),
      flatShading: true,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: ringColor,
      emissive: ringEmissive,
      emissiveIntensity: ringEmissive ? 0.62 : 0,
      roughness: 0.42,
      metalness: 0.68,
      flatShading: true,
    });

    const floorMesh = new THREE.Mesh(sharedFloorGeo, floorMat);
    floorMesh.position.y = -1.1;
    floorMesh.receiveShadow = true;
    group.add(floorMesh);

    const innerDisc = new THREE.Mesh(sharedInnerDiscGeo, innerMat);
    innerDisc.position.y = 0.01;
    innerDisc.receiveShadow = true;
    group.add(innerDisc);

    const coreSeal = new THREE.Mesh(new THREE.RingGeometry(2.35, 2.72, innerRingSides), ringMat);
    coreSeal.rotation.x = -Math.PI / 2;
    coreSeal.position.y = 0.068;
    group.add(coreSeal);

    const centerSeal = new THREE.Mesh(sharedCenterSealGeo, ringMat);
    centerSeal.rotation.x = -Math.PI / 2;
    centerSeal.position.y = 0.066;
    group.add(centerSeal);

    // Radial compass inlays / glowing floor fissures (InstancedMesh -> 1 draw call!)
    const spokeLen = ARENA_RADIUS - 6.8;
    const midR = 6.3 + spokeLen * 0.5;
    const spokeInst = new THREE.InstancedMesh(sharedSpokeGeo, ringMat, spokeCount);
    spokeInst.receiveShadow = true;
    for (let s = 0; s < spokeCount; s++) {
      const a = (s / spokeCount) * Math.PI * 2;
      _instDummy.position.set(Math.sin(a) * midR, 0.042, Math.cos(a) * midR);
      _instDummy.rotation.set(0, a, 0);
      _instDummy.scale.set(1, 1, 1);
      _instDummy.updateMatrix();
      spokeInst.setMatrixAt(s, _instDummy.matrix);
    }
    spokeInst.instanceMatrix.needsUpdate = true;
    group.add(spokeInst);

    const outerRing = new THREE.Mesh(sharedOuterRingGeo, ringMat);
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.045;
    group.add(outerRing);

    // Chamfered floor slabs & perimeter curb stones (2 InstancedMeshes instead of 54 separate meshes!)
    const sMat = new THREE.MeshStandardMaterial({
      color: slabColor ?? innerColor,
      roughness: 0.82,
      metalness: 0.16,
      flatShading: true,
    });
    const slabInst = new THREE.InstancedMesh(sharedSlabGeo, sMat, 30);
    slabInst.receiveShadow = true;
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2 + (i % 3) * 0.1;
      const dist = 7.6 + ((i * 5) % 8);
      _instDummy.position.set(Math.cos(a) * dist, 0.02, Math.sin(a) * dist);
      _instDummy.rotation.set(0, i * 0.9, 0);
      _instDummy.scale.set(0.8 + (i % 3) * 0.18, 1, 0.78 + ((i + 1) % 3) * 0.2);
      _instDummy.updateMatrix();
      slabInst.setMatrixAt(i, _instDummy.matrix);
    }
    slabInst.instanceMatrix.needsUpdate = true;
    group.add(slabInst);

    const curbInst = new THREE.InstancedMesh(sharedCurbGeo, sMat, 24);
    curbInst.receiveShadow = true;
    for (let c = 0; c < 24; c++) {
      const a = (c / 24) * Math.PI * 2;
      _instDummy.position.set(Math.cos(a) * (ARENA_RADIUS + 0.45), 0.10, Math.sin(a) * (ARENA_RADIUS + 0.45));
      _instDummy.rotation.set(0, -a, 0);
      _instDummy.scale.set(1, 1, 1);
      _instDummy.updateMatrix();
      curbInst.setMatrixAt(c, _instDummy.matrix);
    }
    curbInst.instanceMatrix.needsUpdate = true;
    group.add(curbInst);
    return { floorMat, innerMat, ringMat, sMat };
  }

  function addHorizonRing(group, color, { count = 18, minR = 38, maxR = 54, minH = 12, maxH = 28, sides = 5 } = {}) {
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.96, flatShading: true });
    if (!sharedHorizonGeos[sides]) {
      sharedHorizonGeos[sides] = new THREE.ConeGeometry(1, 1, sides);
    }
    const inst = new THREE.InstancedMesh(sharedHorizonGeos[sides], mat, count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + 0.14;
      const dist = minR + ((i * 7) % 5) * ((maxR - minR) / 4);
      const h = minH + ((i * 5) % 5) * ((maxH - minH) / 4);
      const rad = 4.2 + (i % 4) * 1.8;
      _instDummy.position.set(Math.cos(a) * dist, h * 0.36 - 4.5, Math.sin(a) * dist);
      _instDummy.rotation.set(0, i * 0.85, 0);
      _instDummy.scale.set(rad, h, rad);
      _instDummy.updateMatrix();
      inst.setMatrixAt(i, _instDummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  function addPerimeterProps(group, occluders, count, buildPropFn) {
    const r = ARENA_RADIUS + 1.1;
    for (let i = 0; i < count; i++) {
      // Offset by half-step (+15° for 12 props) so -Z focal landmark & +Z combat camera have a framed sightline
      const angle = (i / count) * Math.PI * 2 + Math.PI / count;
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
    const standMatBase = new THREE.MeshStandardMaterial({
      color: standColor,
      roughness: 0.52,
      metalness: 0.74,
      flatShading: true,
    });
    const outerBase = new THREE.MeshBasicMaterial({ color: outerColor });
    const innerBase = new THREE.MeshBasicMaterial({ color: innerColor });

    for (let i = 0; i < 6; i++) {
      // Positioned at 0°, 60°, 120°, 180°, 240°, 300° — midway between offset props, clear of -Z & +Z centerlines
      const angle = (i / 6) * Math.PI * 2;
      const r = ARENA_RADIUS - 0.6;
      const bx = Math.cos(angle) * r;
      const bz = Math.sin(angle) * r;

      const sMat = standMatBase.clone();
      const oMat = outerBase.clone();
      const iMat = innerBase.clone();

      const bGroup = new THREE.Group();
      bGroup.position.set(bx, 0, bz);

      const plinth = new THREE.Mesh(sharedLampPlinthGeo, sMat);
      plinth.position.y = 0.14;
      plinth.receiveShadow = true;
      bGroup.add(plinth);

      const stand = new THREE.Mesh(sharedLampStandGeo, sMat);
      stand.position.y = 0.92;
      stand.castShadow = true;
      bGroup.add(stand);

      const bowl = new THREE.Mesh(sharedLampBowlGeo, sMat);
      bowl.position.y = 1.66;
      bowl.castShadow = true;
      bGroup.add(bowl);

      for (let p = 0; p < 3; p++) {
        const pa = (p / 3) * Math.PI * 2;
        const prong = new THREE.Mesh(sharedLampProngGeo, sMat);
        prong.position.set(Math.cos(pa) * 0.56, 1.98, Math.sin(pa) * 0.56);
        prong.rotation.z = -Math.cos(pa) * 0.25;
        prong.rotation.x = Math.sin(pa) * 0.25;
        bGroup.add(prong);
      }

      const flameOuter = new THREE.Mesh(sharedLampOuterGeo, oMat);
      flameOuter.position.y = 2.04;
      flameOuter.scale.set(0.85, 1.4, 0.85);
      bGroup.add(flameOuter);

      const flameInner = new THREE.Mesh(sharedLampInnerGeo, iMat);
      flameInner.position.y = 2.00;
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

  // =========================================================================
  // #3: Molten Foundry Hall (Brum)
  // =========================================================================
  function buildForge() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x261f1e, 0x352926, 0xff5a18, 0xff4400, 0x3c302c, { spokeCount: 8 });

    // Glowing molten lava moat encircling the iron foundry floor
    const lavaMat = new THREE.MeshBasicMaterial({ color: 0xd9380a });
    const lavaMoat = new THREE.Mesh(new THREE.RingGeometry(ARENA_RADIUS + 1.5, ARENA_RADIUS + 20, 28), lavaMat);
    lavaMoat.rotation.x = -Math.PI / 2;
    lavaMoat.position.y = -1.35;
    group.add(lavaMoat);

    const ironBase = new THREE.MeshStandardMaterial({ color: 0x382e2b, roughness: 0.60, metalness: 0.74, flatShading: true });
    const darkIron = new THREE.MeshStandardMaterial({ color: 0x201918, roughness: 0.72, metalness: 0.68, flatShading: true });
    const glowBase = new THREE.MeshBasicMaterial({ color: 0xff621a });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = ironBase.clone();
      const m2 = glowBase.clone();
      const m3 = darkIron.clone();
      const h = 7.8 + (i % 2) * 2.2;
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.1, 2.35), m3);
      plinth.position.y = 0.55;
      pg.add(plinth);
      const col = new THREE.Mesh(new THREE.BoxGeometry(1.75, h, 1.75), m1);
      col.position.y = 1.1 + h * 0.5;
      col.castShadow = true;
      pg.add(col);
      // Heavy iron girder ribs & glowing crucible vent
      for (const ry of [3.2, 5.8]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.36, 2.05), m3);
        rib.position.y = ry;
        pg.add(rib);
      }
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.1, 1.88), m2);
      vent.position.y = 2.6;
      pg.add(vent);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.55, 2.2), m3);
      cap.position.y = 1.1 + h + 0.25;
      pg.add(cap);
      return [m1, m2, m3];
    });

    // Focal Backdrop Landmark (z = -24.5): Colossal Crucible Blast Furnace & Pouring Molten Lava Cascades!
    const furnace = new THREE.Group();
    furnace.position.set(0, 0, -24.5);
    // Ground furnace body well below lavaMoat (y = -1.35) so bottom never hovers
    const furnaceBody = new THREE.Mesh(new THREE.BoxGeometry(13.5, 13.6, 4.8), darkIron);
    furnaceBody.position.y = 4.95;
    furnace.add(furnaceBody);
    const moltenStreamMat = new THREE.MeshBasicMaterial({ color: 0xff6a18 });
    const lavaStreams = [];
    for (const sx of [-4.2, 0, 4.2]) {
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.8, 1.2), ironBase);
      mouth.position.set(sx, 8.6, 2.6);
      furnace.add(mouth);
      const stream = new THREE.Mesh(new THREE.BoxGeometry(1.35, 10.8, 0.45), moltenStreamMat);
      stream.position.set(sx, 3.4, 2.85);
      furnace.add(stream);
      lavaStreams.push(stream);
    }
    // Overhead forged-iron gantry beam aligned through the furnace stacks so braces & shackles embed cleanly
    const gantryBeam = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.95, 1.4), ironBase);
    gantryBeam.position.set(0, 16.05, 0.0);
    furnace.add(gantryBeam);
    for (const s of [-1, 1]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.0, 10.5, 6), ironBase);
      stack.position.set(s * 4.8, 15.8, -0.5);
      furnace.add(stack);
      const chimneyGlow = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), moltenStreamMat);
      chimneyGlow.position.set(s * 4.8, 21.3, -0.5);
      furnace.add(chimneyGlow);
      // Angled crane brace embedded deeply into the stack (x=±5.0, z=0) & gantry shackle (x=±8.0, y=15.6)
      const brace = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.55, 0.8), darkIron);
      brace.position.set(s * 6.5, 14.25, 0.0);
      brace.rotation.z = s * 0.72;
      furnace.add(brace);
      const shackle = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.85, 1.15), darkIron);
      shackle.position.set(s * 8.4, 15.95, 0.0);
      furnace.add(shackle);
      // Giant forge chain hanging cleanly from the gantry shackle
      for (let k = 0; k < 5; k++) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.14, 5, 8), ironBase);
        link.position.set(s * 8.4, 15.1 - k * 1.15, 0.0);
        link.rotation.y = (k % 2) * (Math.PI / 2);
        furnace.add(link);
      }
    }
    group.add(furnace);
    addHorizonRing(group, 0x1a0e0c, { count: 16, minR: 38, maxR: 54, minH: 14, maxH: 26 });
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
      animate(elapsed, _dt, p2) {
        for (let i = 0; i < lavaStreams.length; i++) {
          const pulse = 0.92 + Math.sin(elapsed * 5.5 + i * 1.8) * 0.10 + p2 * 0.12;
          lavaStreams[i].scale.x = pulse;
        }
      },
    };
  }

  // =========================================================================
  // #4: Misty Bone Crypt (Malkai)
  // =========================================================================
  function buildCrypt() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x1a2625, 0x253633, 0x3be0a4, 0x1aa874, 0x2d3f3c);

    // Subtle low spectral mist veil swirling along the outer crypt floor
    const mistMat = new THREE.MeshBasicMaterial({
      color: 0x28d89a,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mistRing = new THREE.Mesh(new THREE.RingGeometry(8.5, ARENA_RADIUS + 4, 24), mistMat);
    mistRing.rotation.x = -Math.PI / 2;
    mistRing.position.y = 0.14;
    group.add(mistRing);

    const barkMat = new THREE.MeshStandardMaterial({ color: 0x1d2624, roughness: 0.94, flatShading: true });
    const tombMat = new THREE.MeshStandardMaterial({ color: 0x344744, roughness: 0.86, flatShading: true });
    const ironFenceMat = new THREE.MeshStandardMaterial({ color: 0x1c2826, roughness: 0.65, metalness: 0.68, flatShading: true });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = (i % 2 === 0 ? barkMat : tombMat).clone();
      const mFence = ironFenceMat.clone();
      if (i % 2 === 0) {
        // Multi-branched gnarled dead crypt tree with flared roots
        const root = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.6, 5), m1);
        root.position.y = 0.7;
        pg.add(root);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.72, 6.8, 5), m1);
        trunk.position.y = 3.5;
        trunk.rotation.z = 0.14;
        trunk.castShadow = true;
        pg.add(trunk);
        for (const [bx, by, bz, rz] of [[0.9, 5.8, 0.4, -0.78], [-0.7, 5.1, -0.5, 0.72], [0.4, 6.7, -0.3, -0.35]]) {
          const branch = new THREE.Mesh(new THREE.ConeGeometry(0.28, 3.2, 4), m1);
          branch.position.set(bx, by, bz);
          branch.rotation.z = rz;
          pg.add(branch);
        }
      } else {
        // Peaked Gothic mausoleum obelisk with stepped plinth & skull-cross finial
        const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.7, 1.7), m1);
        plinth.position.y = 0.35;
        pg.add(plinth);
        const ob = new THREE.Mesh(new THREE.BoxGeometry(1.55, 4.2, 1.15), m1);
        ob.position.y = 2.8;
        ob.castShadow = true;
        pg.add(ob);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.2, 1.7, 4), m1);
        roof.position.y = 5.75;
        roof.rotation.y = Math.PI / 4;
        pg.add(roof);
      }
      // Wrought-iron cemetery fence pickets aligned along the dodecagon chord
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 6.8), mFence);
      rail.position.set(-1.14, 1.35, 4.27);
      rail.rotation.y = -Math.PI / 12;
      const lowerRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 6.8), mFence);
      lowerRail.position.set(0, -0.85, 0);
      rail.add(lowerRail);
      for (const fz of [-2.4, -1.2, 0, 1.2, 2.4]) {
        const picket = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.9, 4), mFence);
        picket.position.set(0, -0.40, fz);
        rail.add(picket);
      }
      pg.add(rail);
      return [m1, mFence];
    });

    // Focal Backdrop Landmark (z = -24): Towering Gothic Crypt Mausoleum Gate & Floating Soul Lanterns!
    const cryptGate = new THREE.Group();
    cryptGate.position.set(0, 0, -24.5);
    const gateStone = new THREE.MeshStandardMaterial({ color: 0x223230, roughness: 0.88, flatShading: true });
    const portalMat = new THREE.MeshBasicMaterial({
      color: 0x32f0a8,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    for (const s of [-1, 1]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(2.8, 11.2, 2.6), gateStone);
      pier.position.set(s * 5.2, 5.6, 0);
      cryptGate.add(pier);
      const pinnacle = new THREE.Mesh(new THREE.ConeGeometry(1.85, 5.4, 4), tombMat);
      pinnacle.position.set(s * 5.2, 13.8, 0);
      pinnacle.rotation.y = Math.PI / 4;
      cryptGate.add(pinnacle);
    }
    // Bake 45° Y-alignment before non-uniform Z-scale so the triangular mausoleum pediment stays flush
    const pediment = new THREE.Mesh(new THREE.ConeGeometry(7.2, 5.4, 4).rotateY(Math.PI / 4), gateStone);
    pediment.position.set(0, 12.8, -0.2);
    pediment.scale.set(1.15, 1, 0.32);
    cryptGate.add(pediment);
    const portalGlow = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 9.6), portalMat);
    portalGlow.position.set(0, 4.8, 0.2);
    cryptGate.add(portalGlow);

    const floatingLanterns = [];
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0x52ffbe });
    for (const [lx, ly, lz] of [[-7.8, 5.5, 2.2], [7.8, 6.2, 2.2], [-3.2, 9.6, 2.4], [3.2, 9.6, 2.4]]) {
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), lanternMat);
      orb.position.set(lx, ly, lz);
      cryptGate.add(orb);
      floatingLanterns.push({ mesh: orb, baseY: ly });
    }
    group.add(cryptGate);
    addHorizonRing(group, 0x0e1918, { count: 16, minR: 38, maxR: 54, minH: 12, maxH: 24 });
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
      animate(elapsed) {
        mistRing.rotation.z = elapsed * 0.08;
        for (let i = 0; i < floatingLanterns.length; i++) {
          const fl = floatingLanterns[i];
          fl.mesh.position.y = fl.baseY + Math.sin(elapsed * 2.1 + i * 1.6) * 0.45;
          fl.mesh.rotation.y = elapsed * 1.4;
        }
      },
    };
  }

  // =========================================================================
  // #5: Cloud-Peak Storm Altar (Kaelvos)
  // =========================================================================
  function buildStormAltar() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x2e313b, 0x454752, 0xe8bc54, 0xc48b20, 0x52525c, { spokeCount: 8 });

    // Multi-layered Cloud Sea & Floating Low-Poly Sky Islands below the peak!
    const cloudSea = new THREE.Mesh(
      new THREE.RingGeometry(ARENA_RADIUS + 2, 58, 28),
      new THREE.MeshBasicMaterial({ color: 0x222c42, transparent: true, opacity: 0.78 })
    );
    cloudSea.rotation.x = -Math.PI / 2;
    cloudSea.position.y = -3.2;
    group.add(cloudSea);

    const islandMat = new THREE.MeshStandardMaterial({ color: 0x343a4c, roughness: 0.88, flatShading: true });
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0x54627f, roughness: 0.95, flatShading: true });
    const floatingIsles = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 + 0.25;
      const dist = 28 + (i % 3) * 8;
      const baseY = -1.2 + (i % 4) * 2.6;
      const isle = new THREE.Group();
      isle.position.set(Math.cos(a) * dist, baseY, Math.sin(a) * dist);
      const topSlab = new THREE.Mesh(new THREE.CylinderGeometry(3.2 + (i % 2) * 1.4, 2.2, 1.4, 6), islandMat);
      isle.add(topSlab);
      const underSpike = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4.4, 6), islandMat);
      underSpike.rotation.x = Math.PI;
      underSpike.position.y = -2.8;
      isle.add(underSpike);
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 0), cloudMat);
      puff.scale.set(1.6, 0.55, 1.3);
      puff.position.set(1.8, -1.5, 0.6);
      isle.add(puff);
      group.add(isle);
      floatingIsles.push({ mesh: isle, baseY, phase: i * 1.1 });
    }

    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0x7a653e, roughness: 0.45, metalness: 0.76, flatShading: true });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x474954, roughness: 0.8, flatShading: true });
    const stormGlow = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = stoneMat.clone();
      const m2 = bronzeMat.clone();
      const m3 = stormGlow.clone();
      const h = i % 2 === 0 ? 7.6 : 4.6;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.9, 1.75), m1);
      base.position.y = 0.45;
      pg.add(base);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.74, h, 6), m1);
      col.position.y = 0.9 + h * 0.5;
      col.castShadow = true;
      pg.add(col);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.76, 0.38, 6), m2);
      band.position.y = 0.9 + h;
      pg.add(band);
      // Twin-pronged bronze lightning conductor finial
      const rod = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.4, 4), m2);
      rod.position.y = 0.9 + h + 1.25;
      pg.add(rod);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.06, 5, 10), m3);
      ring.position.y = 0.9 + h + 0.85;
      ring.rotation.x = Math.PI / 2;
      pg.add(ring);
      return [m1, m2, m3];
    });

    // Focal Backdrop Landmark (z = -24.5): Twin Dragon-Horn Storm Obelisks & Rotating Lightning Halo!
    const stormGate = new THREE.Group();
    stormGate.position.set(0, 0, -24.5);
    for (const s of [-1, 1]) {
      const obelisk = new THREE.Mesh(new THREE.ConeGeometry(2.1, 18.5, 5), stoneMat);
      obelisk.position.set(s * 6.8, 8.6, 0);
      obelisk.rotation.z = s * -0.18;
      stormGate.add(obelisk);
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.85, 6.2, 4), bronzeMat);
      horn.position.set(s * 8.4, 15.8, 0.4);
      horn.rotation.z = s * -0.58;
      stormGate.add(horn);
    }
    const stormRingMat = new THREE.MeshBasicMaterial({
      color: 0xffe478,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const stormHalo = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.14, 6, 18), stormRingMat);
    stormHalo.position.set(0, 11.2, 0.2);
    stormGate.add(stormHalo);
    group.add(stormGate);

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
      animate(elapsed, dt, p2) {
        stormHalo.rotation.z += dt * (0.45 + p2 * 0.6);
        for (const fi of floatingIsles) {
          fi.mesh.position.y = fi.baseY + Math.sin(elapsed * 0.8 + fi.phase) * 0.45;
        }
      },
    };
  }

  // =========================================================================
  // #6: Bloodmoon Primeval Forest (Malgrath)
  // =========================================================================
  function buildBloodmoonForest() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x261519, 0x381c22, 0x99202e, 0x6e0e18, 0x3b2025);

    // Colossal Crimson Blood Moon + Pulsing Blood Haze Halo!
    const bloodMoon = new THREE.Mesh(
      new THREE.IcosahedronGeometry(6.4, 2),
      new THREE.MeshBasicMaterial({ color: 0xd91e2e, fog: false })
    );
    bloodMoon.position.set(-4, 15.8, -46);
    group.add(bloodMoon);

    const bloodHaloMat = new THREE.MeshBasicMaterial({
      color: 0xff2238,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const bloodHalo = new THREE.Mesh(new THREE.RingGeometry(6.6, 10.2, 24), bloodHaloMat);
    bloodHalo.position.set(-4, 15.8, -45.4);
    group.add(bloodHalo);

    const blackwoodMat = new THREE.MeshStandardMaterial({ color: 0x1c1215, roughness: 0.96, flatShading: true });
    const boneStoneMat = new THREE.MeshStandardMaterial({ color: 0x523b3f, roughness: 0.86, flatShading: true });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = blackwoodMat.clone();
      const m2 = boneStoneMat.clone();
      // Flared gnarled tree roots + twisted trunk + 3 jagged thorn boughs
      const roots = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.0, 5), m1);
      roots.position.y = 0.85;
      pg.add(roots);
      const h = 8.4 + (i % 3) * 1.5;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.84, h, 5), m1);
      trunk.position.y = h * 0.5;
      trunk.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.12;
      trunk.castShadow = true;
      pg.add(trunk);
      for (const [bx, by, bz, rz] of [[1.0, h * 0.78, 0.3, -0.68], [-0.9, h * 0.68, -0.4, 0.65], [0.5, h * 0.92, -0.2, -0.32]]) {
        const bough = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.6, 4), m1);
        bough.position.set(bx, by, bz);
        bough.rotation.z = rz;
        pg.add(bough);
      }
      if (i % 2 === 1) {
        const cairn = new THREE.Mesh(new THREE.ConeGeometry(0.68, 2.3, 5), m2);
        cairn.position.set(-1.05, 1.1, 1.15);
        cairn.rotation.z = 0.18;
        pg.add(cairn);
      }
      return [m1, m2];
    });

    // Focal Backdrop Landmark (z = -24): Overarching Twisted Elder-Tree Arch & Ritual Blood Cairn!
    const elderArch = new THREE.Group();
    elderArch.position.set(0, 0, -24.5);
    for (const s of [-1, 1]) {
      const giantTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.85, 15.0, 5), blackwoodMat);
      giantTrunk.position.set(s * 7.8, 7.2, 0);
      giantTrunk.rotation.z = s * 0.22;
      elderArch.add(giantTrunk);
      const crownBranch = new THREE.Mesh(new THREE.ConeGeometry(1.1, 9.5, 5), blackwoodMat);
      crownBranch.position.set(s * 3.8, 13.8, 0);
      crownBranch.rotation.z = s * 1.18;
      elderArch.add(crownBranch);
    }
    const altarRock = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6, 0), boneStoneMat);
    altarRock.scale.set(1.5, 0.72, 1.1);
    altarRock.position.set(0, 1.1, 0.6);
    elderArch.add(altarRock);
    group.add(elderArch);

    addHorizonRing(group, 0x16090c, { count: 18, minR: 38, maxR: 54, minH: 13, maxH: 25 });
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
      animate(elapsed, _dt, p2) {
        const s = 1.0 + Math.sin(elapsed * 1.8) * 0.05 + p2 * 0.08;
        bloodHalo.scale.setScalar(s);
      },
    };
  }

  // =========================================================================
  // #7: Frozen Glacial Throne (Eldr)
  // =========================================================================
  function buildFrostThrone() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x2b3e52, 0x3e5873, 0x8ce2ff, 0x38a6d6, 0x567594, {
      floorRoughness: 0.52,
      floorMetalness: 0.28,
      spokeCount: 6,
      innerRingSides: 6,
    });

    const iceMat = new THREE.MeshStandardMaterial({
      color: 0x8ad6f5,
      emissive: 0x1b5c80,
      emissiveIntensity: 0.38,
      roughness: 0.24,
      metalness: 0.48,
      flatShading: true,
    });
    const glacialRock = new THREE.MeshStandardMaterial({ color: 0x2a3d52, roughness: 0.82, flatShading: true });

    // Multi-prism Glacial Crystal Clusters around the perimeter (3 shards per cluster!)
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = iceMat.clone();
      const m2 = glacialRock.clone();
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), m2);
      rock.scale.set(1.2, 0.55, 1.2);
      rock.position.y = 0.4;
      pg.add(rock);
      const h = 5.6 + (i % 3) * 2.2;
      const mainSpire = new THREE.Mesh(new THREE.ConeGeometry(0.95, h, 6), m1);
      mainSpire.position.y = h * 0.5;
      mainSpire.rotation.z = i % 2 === 0 ? 0.14 : -0.14;
      mainSpire.castShadow = true;
      pg.add(mainSpire);
      for (const [sx, sh, rz] of [[-0.95, h * 0.62, 0.32], [0.92, h * 0.54, -0.34]]) {
        const shard = new THREE.Mesh(new THREE.ConeGeometry(0.58, sh, 5), m1);
        shard.position.set(sx, sh * 0.48, 0.35);
        shard.rotation.z = rz;
        shard.castShadow = true;
        pg.add(shard);
      }
      return [m1, m2];
    });

    // Focal Backdrop Landmark (z = -26.5): The Colossal Frozen Ice Throne & Northern Aurora Ribbons!
    // Front dais vertex sits at z = -26.5 + 6.2 = -20.3, well clear of ARENA_RADIUS (16) & perimeter crystals!
    const throneGroup = new THREE.Group();
    throneGroup.position.set(0, 0, -26.5);
    // Stepped glacial dais
    for (let st = 0; st < 3; st++) {
      const step = new THREE.Mesh(new THREE.CylinderGeometry(5.8 - st * 1.15, 6.2 - st * 1.15, 0.65, 6), glacialRock);
      step.position.y = 0.32 + st * 0.65;
      throneGroup.add(step);
    }
    // Giant jagged crystal seat & fan of towering frost backrest spires
    const seat = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.2, 3.6), iceMat);
    seat.position.set(0, 3.0, -0.2);
    throneGroup.add(seat);
    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.6, 4.0), glacialRock);
      arm.position.set(s * 2.8, 3.8, 0.2);
      throneGroup.add(arm);
    }
    for (let k = -3; k <= 3; k++) {
      const h = 13.5 - Math.abs(k) * 1.8;
      const backSpire = new THREE.Mesh(new THREE.ConeGeometry(0.95 - Math.abs(k) * 0.06, h, 5), iceMat);
      backSpire.position.set(k * 1.15, 2.4 + h * 0.48, -1.6 - Math.abs(k) * 0.15);
      backSpire.rotation.z = -k * 0.10;
      throneGroup.add(backSpire);
    }
    group.add(throneGroup);

    // Sculpted curving Northern Aurora sky-curtains (tapered S-wave ribbons, never flat rectangles!)
    function createAuroraCurtain(width, maxH, segs, colorHex, opacity, wavePhase) {
      const geo = new THREE.PlaneGeometry(width, maxH, segs, 1);
      const pos = geo.attributes.position;
      for (let vi = 0; vi < pos.count; vi++) {
        const vx = pos.getX(vi);
        const vy = pos.getY(vi);
        const u = (vx + width * 0.5) / width; // 0..1 across ribbon
        const taper = Math.pow(Math.sin(u * Math.PI), 0.75);
        const waveZ = Math.sin(u * Math.PI * 2.4 + wavePhase) * 4.8;
        const arcY = Math.sin(u * Math.PI * 1.5 + wavePhase * 0.6) * 1.9;
        // Taper top/bottom vertices smoothly to zero at both ends for organic Low Poly aurora wisps
        pos.setY(vi, vy * taper + arcY);
        pos.setZ(vi, waveZ);
      }
      geo.computeVertexNormals();
      const mat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      });
      return new THREE.Mesh(geo, mat);
    }
    const auroraRibbons = [];
    const aurora1 = createAuroraCurtain(52, 6.2, 16, 0x3ef2c8, 0.22, 0.4);
    aurora1.position.set(-4, 18.5, -42);
    group.add(aurora1);
    auroraRibbons.push({ mesh: aurora1, baseY: 18.5, phase: 0 });

    const aurora2 = createAuroraCurtain(44, 5.0, 14, 0x62b8ff, 0.18, 2.2);
    aurora2.position.set(7, 22.5, -47);
    group.add(aurora2);
    auroraRibbons.push({ mesh: aurora2, baseY: 22.5, phase: 2.1 });

    addHorizonRing(group, 0x1b3047, { count: 18, minR: 38, maxR: 56, minH: 15, maxH: 30, sides: 4 });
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
      animate(elapsed) {
        for (const ar of auroraRibbons) {
          ar.mesh.position.y = ar.baseY + Math.sin(elapsed * 0.65 + ar.phase) * 0.85;
          ar.mesh.rotation.z = Math.sin(elapsed * 0.35 + ar.phase) * 0.035;
        }
      },
    };
  }

  // =========================================================================
  // #8: Grand Dawn Sanctum (Aurelia)
  // =========================================================================
  function buildDawnSanctum() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x524b42, 0x73695b, 0xffd56b, 0xc9942c, 0x877b6a, { spokeCount: 12 });

    const alabasterMat = new THREE.MeshStandardMaterial({ color: 0xc9beaa, roughness: 0.56, metalness: 0.16, flatShading: true });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8c05e, roughness: 0.32, metalness: 0.82, flatShading: true });

    addPerimeterProps(group, occluders, 12, (pg) => {
      const m1 = alabasterMat.clone();
      const m2 = goldMat.clone();
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.0, 1.9), m1);
      plinth.position.y = 0.5;
      pg.add(plinth);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.70, 9.2, 8), m1);
      col.position.y = 5.6;
      col.castShadow = true;
      pg.add(col);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 0.68, 0.75, 8), m2);
      cap.position.y = 10.2;
      pg.add(cap);
      // Connecting gilded overhead sanctuary lintel arch spanning cleanly from column to column
      const arch = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.82, 8.85), m1);
      arch.position.set(-1.14, 10.65, 4.27);
      arch.rotation.y = -Math.PI / 12;
      const trimBar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.22, 8.85), m2);
      trimBar.position.set(0, -0.45, 0);
      arch.add(trimBar);
      pg.add(arch);
      return [m1, m2];
    });

    // Focal Backdrop Landmark (z = -24): Grand Dawn Cathedral High Altar & Radiant Golden Rose Window!
    const sanctumApse = new THREE.Group();
    sanctumApse.position.set(0, 0, -24.5);
    for (let st = 0; st < 3; st++) {
      const stair = new THREE.Mesh(new THREE.BoxGeometry(14 - st * 2.2, 0.55, 4.2 - st * 0.6), alabasterMat);
      stair.position.set(0, 0.28 + st * 0.55, 2.2 - st * 0.8);
      sanctumApse.add(stair);
    }
    for (const s of [-1, 1]) {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 15.5, 8), alabasterMat);
      pillar.position.set(s * 6.4, 7.8, 0);
      sanctumApse.add(pillar);
      const goldSpire = new THREE.Mesh(new THREE.ConeGeometry(1.25, 4.5, 6), goldMat);
      goldSpire.position.set(s * 6.4, 17.6, 0);
      sanctumApse.add(goldSpire);
      // Wing-relief golden buttress blades
      const wingRelief = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6.5, 4), goldMat);
      wingRelief.position.set(s * 8.8, 9.8, -0.4);
      wingRelief.rotation.z = s * -0.58;
      sanctumApse.add(wingRelief);
    }
    const sunWindowMat = new THREE.MeshBasicMaterial({
      color: 0xffe488,
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const roseFrame = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.30, 6, 18), goldMat);
    roseFrame.position.set(0, 8.2, 0.2);
    sanctumApse.add(roseFrame);
    // Gilded cathedral transom & flanking tie-bars anchoring the rose window cleanly to both apse pillars
    const apseTransom = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.68, 0.95), alabasterMat);
    apseTransom.position.set(0, 4.95, 0.15);
    sanctumApse.add(apseTransom);
    for (const s of [-1, 1]) {
      const apseTie = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.52, 0.72), goldMat);
      apseTie.position.set(s * 4.75, 8.2, 0.15);
      sanctumApse.add(apseTie);
      const altarPier = new THREE.Mesh(new THREE.BoxGeometry(0.62, 3.4, 0.75), alabasterMat);
      altarPier.position.set(s * 2.4, 3.25, 0.15);
      sanctumApse.add(altarPier);
    }
    const roseWindow = new THREE.Mesh(new THREE.RingGeometry(0.65, 3.05, 18), sunWindowMat);
    roseWindow.position.set(0, 8.2, 0.16);
    sanctumApse.add(roseWindow);
    const roseSpokes = new THREE.Group();
    roseSpokes.position.set(0, 8.2, 0.24);
    for (let sp = 0; sp < 6; sp++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.20, 6.1, 0.18), goldMat);
      bar.rotation.z = (sp / 6) * Math.PI;
      roseSpokes.add(bar);
    }
    sanctumApse.add(roseSpokes);
    group.add(sanctumApse);

    addHorizonRing(group, 0x352c22, { count: 16, minR: 40, maxR: 56, minH: 14, maxH: 26 });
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
      animate(elapsed, dt, p2) {
        roseSpokes.rotation.z += dt * (0.08 + p2 * 0.18);
        sunWindowMat.opacity = 0.70 + Math.sin(elapsed * 2.2) * 0.10;
      },
    };
  }

  // =========================================================================
  // #9: Astral Mirror Lake (Nox & Luna)
  // =========================================================================
  function buildAstralLake() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x14172b, 0x1c2242, 0x9080ff, 0x5c4be0, 0x262c54, {
      floorRoughness: 0.24,
      floorMetalness: 0.68,
      spokeCount: 8,
    });

    // Subtle mirror-lake outer cosmos surface
    const starLake = new THREE.Mesh(
      new THREE.RingGeometry(ARENA_RADIUS + 1.5, 58, 28),
      new THREE.MeshStandardMaterial({ color: 0x0d1024, roughness: 0.18, metalness: 0.82, flatShading: true })
    );
    starLake.rotation.x = -Math.PI / 2;
    starLake.position.y = -0.55;
    group.add(starLake);

    // Floating shattered obsidian monoliths + orbiting rune rings around the rim
    const obMat = new THREE.MeshStandardMaterial({ color: 0x252845, roughness: 0.42, metalness: 0.68, flatShading: true });
    const runeMat = new THREE.MeshBasicMaterial({ color: 0xa488ff });
    const floatingMonoliths = [];
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = obMat.clone();
      const m2 = runeMat.clone();
      const baseY = 3.8 + (i % 3) * 1.1;
      const floater = new THREE.Group();
      floater.position.y = baseY;
      const monolith = new THREE.Mesh(new THREE.OctahedronGeometry(1.12, 0), m1);
      monolith.scale.set(0.82, 3.2, 0.82);
      monolith.castShadow = true;
      floater.add(monolith);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.06, 6, 12), m2);
      ring.rotation.x = Math.PI / 2 + 0.35;
      floater.add(ring);
      const subShard = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), m1);
      subShard.position.set(1.1, -1.2, 0.4);
      floater.add(subShard);
      pg.add(floater);
      floatingMonoliths.push({ mesh: floater, ring, baseY, phase: i * 0.9 });
      return [m1, m2];
    });

    // Focal Backdrop Landmark (z = -26): Colossal Rotating Celestial Astrolabe Monument!
    const astroGroup = new THREE.Group();
    astroGroup.position.set(0, 11.2, -26.5);
    const astroGold = new THREE.MeshStandardMaterial({
      color: 0xb09aff,
      emissive: 0x5c42cc,
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: 0.82,
      flatShading: true,
    });
    const astroCoreMat = new THREE.MeshBasicMaterial({ color: 0xe6c8ff });
    const astroR1 = new THREE.Mesh(new THREE.TorusGeometry(7.2, 0.22, 6, 28), astroGold);
    const astroR2 = new THREE.Mesh(new THREE.TorusGeometry(5.5, 0.18, 6, 24), astroGold);
    const astroR3 = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.15, 6, 20), astroGold);
    const astroCore = new THREE.Mesh(new THREE.OctahedronGeometry(1.5, 0), astroCoreMat);
    astroGroup.add(astroR1, astroR2, astroR3, astroCore);
    group.add(astroGroup);

    addHorizonRing(group, 0x12142b, { count: 16, minR: 40, maxR: 56, minH: 14, maxH: 28, sides: 4 });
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
      animate(elapsed, dt, p2) {
        const sp = 1 + p2 * 0.7;
        astroR1.rotation.y += dt * 0.22 * sp;
        astroR1.rotation.x = 0.25;
        astroR2.rotation.x += dt * 0.34 * sp;
        astroR2.rotation.z += dt * 0.16 * sp;
        astroR3.rotation.y -= dt * 0.48 * sp;
        astroR3.rotation.z += dt * 0.25 * sp;
        astroCore.rotation.y += dt * 0.9;
        for (const fm of floatingMonoliths) {
          fm.mesh.position.y = fm.baseY + Math.sin(elapsed * 1.15 + fm.phase) * 0.35;
          fm.ring.rotation.z += dt * 0.55;
        }
      },
    };
  }

  // =========================================================================
  // #10: Summit of the Eclipse (Solaris — Final Boss!)
  // =========================================================================
  function buildEclipseSummit() {
    const group = new THREE.Group();
    const occluders = [];
    const lamps = [];
    makeBaseFloor(group, 0x241d20, 0x332729, 0xe89b38, 0xc46012, 0x3b2e30, { spokeCount: 8 });

    // Colossal Black-Sun Eclipse + Dual Counter-Rotating Blazing Coronas!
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

    // Jagged inner solar flare rays around the eclipse!
    const flareRing = new THREE.Group();
    flareRing.position.set(0, 15.8, -47.1);
    const flareMat = new THREE.MeshBasicMaterial({
      color: 0xffa838,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    for (let f = 0; f < 12; f++) {
      const a = (f / 12) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.95, 3.8 + (f % 2) * 1.4, 4), flareMat);
      ray.position.set(Math.cos(a) * 8.4, Math.sin(a) * 8.4, 0);
      ray.rotation.z = a - Math.PI / 2;
      flareRing.add(ray);
    }
    group.add(flareRing);

    // Sea of Sculpted Giant Planted Greatswords around the summit rim (blade spine, winged guard, hilt & pommel!)
    const bladeSteel = new THREE.MeshStandardMaterial({ color: 0x564f59, roughness: 0.42, metalness: 0.80, flatShading: true });
    const hiltBronze = new THREE.MeshStandardMaterial({ color: 0xa87c3e, roughness: 0.40, metalness: 0.78, flatShading: true });
    const ashRock = new THREE.MeshStandardMaterial({ color: 0x261c1d, roughness: 0.95, flatShading: true });
    addPerimeterProps(group, occluders, 12, (pg, i) => {
      const m1 = bladeSteel.clone();
      const m2 = hiltBronze.clone();
      const m3 = ashRock.clone();
      const h = 5.6 + (i % 3) * 1.8;
      const tilt = i % 2 === 0 ? 0.18 : -0.15;

      const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), m3);
      mound.scale.set(1.2, 0.45, 1.1);
      mound.position.y = 0.25;
      pg.add(mound);

      const swordGroup = new THREE.Group();
      // Rotate Y by +90° so the broad blade face & winged crossguard face inward toward the arena center!
      swordGroup.rotation.set(0, Math.PI / 2, tilt);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.64, h, 0.14), m1);
      blade.position.y = h * 0.42;
      blade.castShadow = true;
      swordGroup.add(blade);
      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.22, h * 0.95, 0.22), m2);
      spine.position.y = h * 0.44;
      swordGroup.add(spine);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.28, 0.30), m2);
      guard.position.y = h * 0.86;
      swordGroup.add(guard);
      for (const s of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.75, 4), m2);
        wing.position.set(s * 1.25, h * 0.82, 0);
        wing.rotation.z = s * -2.2;
        swordGroup.add(wing);
      }
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.35, 6), m3);
      grip.position.y = h * 0.86 + 0.75;
      swordGroup.add(grip);
      const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), m2);
      pommel.position.y = h * 0.86 + 1.52;
      swordGroup.add(pommel);
      pg.add(swordGroup);
      return [m1, m2, m3];
    });

    // Distant jagged volcanic ash peaks & leaning colossus blades framing the Eclipse!
    const kilnGroup = new THREE.Group();
    kilnGroup.position.set(0, 0, -28);
    for (const s of [-1, 1]) {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(7.2, 19.5, 5), ashRock);
      peak.position.set(s * 12.5, 7.5, -2.0);
      peak.rotation.z = s * -0.14;
      kilnGroup.add(peak);
      const giantSword = new THREE.Group();
      giantSword.position.set(s * 8.2, 0, 2.0);
      giantSword.rotation.z = s * 0.24;
      const giantBlade = new THREE.Mesh(new THREE.BoxGeometry(1.6, 14.5, 0.35), bladeSteel);
      giantBlade.position.y = 6.8;
      giantSword.add(giantBlade);
      const giantGuard = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.55, 0.55), hiltBronze);
      giantGuard.position.y = 13.8;
      giantSword.add(giantGuard);
      const giantGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.6, 6), ashRock);
      giantGrip.position.y = 15.2;
      giantSword.add(giantGrip);
      const giantPommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.65, 0), hiltBronze);
      giantPommel.position.y = 16.7;
      giantSword.add(giantPommel);
      kilnGroup.add(giantSword);
    }
    group.add(kilnGroup);

    addHorizonRing(group, 0x191012, { count: 16, minR: 40, maxR: 56, minH: 14, maxH: 28 });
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
      animate(elapsed, dt, p2) {
        flareRing.rotation.z += dt * (0.14 + p2 * 0.24);
        const s = 1.0 + Math.sin(elapsed * 2.4) * 0.04 + p2 * 0.06;
        corona.scale.setScalar(s);
      },
    };
  }

  return {
    forge: buildForge,
    crypt: buildCrypt,
    storm: buildStormAltar,
    bloodmoon: buildBloodmoonForest,
    frost: buildFrostThrone,
    sanctum: buildDawnSanctum,
    astral: buildAstralLake,
    eclipse: buildEclipseSummit,
  };
}
