import * as THREE from 'three';

export const ARENA_RADIUS = 16.0;

/**
 * Builds the Low Poly gothic ruined colosseum arena, braziers,
 * ambient ash particles, and atmospheric lighting.
 */
export function createArena(scene) {
  const arenaGroup = new THREE.Group();
  scene.add(arenaGroup);

  // Fog & Sky background
  const fogColor = new THREE.Color(0x131019);
  scene.background = fogColor;
  scene.fog = new THREE.FogExp2(0x131019, 0.022);

  // Lights
  const hemiLight = new THREE.HemisphereLight(0x8898cc, 0x342428, 1.08);
  scene.add(hemiLight);

  // Cold moonlit key directional light with crisp shadows
  const moonLight = new THREE.DirectionalLight(0xd4e2ff, 1.6);
  moonLight.position.set(16, 28, -14);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.width = 2048;
  moonLight.shadow.mapSize.height = 2048;
  moonLight.shadow.camera.near = 2;
  moonLight.shadow.camera.far = 70;
  const d = 22;
  moonLight.shadow.camera.left = -d;
  moonLight.shadow.camera.right = d;
  moonLight.shadow.camera.top = d;
  moonLight.shadow.camera.bottom = -d;
  moonLight.shadow.bias = -0.0005;
  scene.add(moonLight);

  // Warm rim light from behind the boss / opposite side
  const emberRimLight = new THREE.DirectionalLight(0xff7733, 0.75);
  emberRimLight.position.set(-14, 10, 18);
  scene.add(emberRimLight);

  // Main stepped stone arena base
  const stoneMatDark = new THREE.MeshStandardMaterial({
    color: 0x2a2731,
    roughness: 0.92,
    metalness: 0.08,
    flatShading: true,
  });
  const stoneMatMid = new THREE.MeshStandardMaterial({
    color: 0x3b3642,
    roughness: 0.88,
    metalness: 0.1,
    flatShading: true,
  });
  const stoneMatAccent = new THREE.MeshStandardMaterial({
    color: 0x4b434b,
    roughness: 0.85,
    metalness: 0.14,
    flatShading: true,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0x8a6d3b,
    roughness: 0.55,
    metalness: 0.65,
    flatShading: true,
  });

  // Ground cylinder (low-poly 24-sided)
  const floorGeo = new THREE.CylinderGeometry(ARENA_RADIUS + 1.5, ARENA_RADIUS + 2.8, 2.2, 24);
  const floorMesh = new THREE.Mesh(floorGeo, stoneMatDark);
  floorMesh.position.y = -1.1;
  floorMesh.receiveShadow = true;
  arenaGroup.add(floorMesh);

  // Decorative concentric rings & center emblem on floor
  const innerDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(6.2, 6.4, 0.08, 16),
    stoneMatMid
  );
  innerDisc.position.y = 0.01;
  innerDisc.receiveShadow = true;
  arenaGroup.add(innerDisc);

  const centerSeal = new THREE.Mesh(
    new THREE.RingGeometry(5.6, 5.95, 16),
    goldTrimMat
  );
  centerSeal.rotation.x = -Math.PI / 2;
  centerSeal.position.y = 0.06;
  arenaGroup.add(centerSeal);

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(ARENA_RADIUS - 0.5, ARENA_RADIUS + 0.1, 24),
    stoneMatAccent
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.03;
  outerRing.receiveShadow = true;
  arenaGroup.add(outerRing);

  // Scattered low-poly stone flagstones for visual depth & speed sensation
  const slabGeo = new THREE.CylinderGeometry(1.1, 1.2, 0.09, 6);
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2 + (i % 3) * 0.12;
    const dist = 7.4 + ((i * 7) % 8);
    const slab = new THREE.Mesh(slabGeo, i % 2 === 0 ? stoneMatMid : stoneMatAccent);
    slab.position.set(Math.cos(angle) * dist, 0.02, Math.sin(angle) * dist);
    slab.rotation.y = (i * 1.13) % Math.PI;
    slab.scale.set(0.75 + (i % 4) * 0.22, 1, 0.7 + ((i + 2) % 3) * 0.25);
    slab.receiveShadow = true;
    arenaGroup.add(slab);
  }

  // Ruined Gothic Pillars around perimeter (each with individual materials for smooth camera-occlusion fade)
  const pillarCount = 12;
  const occluders = [];
  for (let i = 0; i < pillarCount; i++) {
    const angle = (i / pillarCount) * Math.PI * 2;
    const r = ARENA_RADIUS + 1.1;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;

    const pAccent = stoneMatAccent.clone();
    const pMid = stoneMatMid.clone();
    const pDark = stoneMatDark.clone();
    const pMats = [pAccent, pMid, pDark];

    const pillarGroup = new THREE.Group();
    pillarGroup.position.set(x, 0, z);
    pillarGroup.rotation.y = -angle;

    // Pedestal
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.2, 2.1), pAccent);
    base.position.y = 0.6;
    base.castShadow = true;
    base.receiveShadow = true;
    pillarGroup.add(base);

    // Column shaft (varying broken heights)
    const isBroken = i % 3 === 1;
    const height = isBroken ? 3.2 + (i % 4) * 0.8 : 7.8 + (i % 2) * 1.4;
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.82, height, 6),
      pMid
    );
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
      // Jagged broken top wedge
      const jag = new THREE.Mesh(new THREE.ConeGeometry(0.72, 1.1, 5), pAccent);
      jag.position.y = 1.2 + height + 0.45;
      jag.rotation.z = 0.22;
      jag.castShadow = true;
      pillarGroup.add(jag);
    }

    // Low perimeter wall segment between pillars
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.35, 6.2), pDark);
    wall.position.set(0.35, 0.65, 3.8);
    wall.rotation.y = Math.PI / pillarCount;
    wall.receiveShadow = true;
    wall.castShadow = true;
    pillarGroup.add(wall);

    arenaGroup.add(pillarGroup);

    // Approximate world midpoint of the attached wall segment for occlusion testing
    const nextAngle = angle + Math.PI / pillarCount;
    const wx = Math.cos(nextAngle) * (r + 0.2);
    const wz = Math.sin(nextAngle) * (r + 0.2);
    occluders.push({
      x,
      z,
      wx,
      wz,
      radius: 2.65,
      wallRadius: 2.2,
      materials: pMats,
      opacity: 1.0,
    });
  }

  // Distant dark monolith silhouettes outside the colosseum
  const monolithMat = new THREE.MeshStandardMaterial({
    color: 0x171420,
    roughness: 1,
    flatShading: true,
  });
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2 + 0.2;
    const dist = 34 + (i % 3) * 10;
    const h = 14 + (i % 5) * 7;
    const mono = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 3.4, h, 5),
      monolithMat
    );
    mono.position.set(Math.cos(angle) * dist, h * 0.35 - 4, Math.sin(angle) * dist);
    mono.rotation.y = i * 0.7;
    arenaGroup.add(mono);
  }

  // Moon disc in the sky
  const moonMesh = new THREE.Mesh(
    new THREE.IcosahedronGeometry(3.8, 1),
    new THREE.MeshBasicMaterial({ color: 0xe6e9f5, fog: false })
  );
  moonMesh.position.set(28, 34, -36);
  arenaGroup.add(moonMesh);

  // 6 Iron Braziers with flickering Low Poly fire + warm point lights
  const braziers = [];
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x222026,
    roughness: 0.65,
    metalness: 0.7,
    flatShading: true,
  });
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

    // Every other brazier gets a dynamic point light for crisp performance
    let light = null;
    if (i % 2 === 0) {
      light = new THREE.PointLight(0xff7d2c, 16, 22, 1.7);
      light.position.set(0, 2.35, 0);
      bGroup.add(light);
    }

    arenaGroup.add(bGroup);
    braziers.push({ flameOuter, flameInner, light, phase: i * 1.37 });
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

  // Ambient floating ash / ember particles
  const ashCount = 140;
  const ashPositions = new Float32Array(ashCount * 3);
  const ashSpeeds = new Float32Array(ashCount);
  for (let i = 0; i < ashCount; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = Math.random() * (ARENA_RADIUS + 4);
    ashPositions[i * 3] = Math.cos(a) * r;
    ashPositions[i * 3 + 1] = Math.random() * 11;
    ashPositions[i * 3 + 2] = Math.sin(a) * r;
    ashSpeeds[i] = 0.4 + Math.random() * 0.9;
  }
  const ashGeo = new THREE.BufferGeometry();
  ashGeo.setAttribute('position', new THREE.BufferAttribute(ashPositions, 3));
  const ashMat = new THREE.PointsMaterial({
    color: 0xffa652,
    size: 0.14,
    transparent: true,
    opacity: 0.75,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const ashPoints = new THREE.Points(ashGeo, ashMat);
  scene.add(ashPoints);

  let phase2Blend = 0;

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
    occluders,
    setPhase2(active) {
      this._targetPhase2 = active ? 1 : 0;
    },
    _targetPhase2: 0,
    update(dt, elapsed, camPos = null, playerPos = null, lookPos = null) {
      phase2Blend += (this._targetPhase2 - phase2Blend) * Math.min(1, dt * 1.4);

      // Smoothly fade pillars & perimeter walls that block the camera line of sight
      for (const occ of occluders) {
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

      // Shift arena atmosphere slightly crimson/ember in Phase 2
      const baseFog = new THREE.Color(0x131019);
      const p2Fog = new THREE.Color(0x211014);
      scene.background.lerpColors(baseFog, p2Fog, phase2Blend);
      scene.fog.color.copy(scene.background);
      emberRimLight.intensity = 0.75 + phase2Blend * 1.35;
      emberRimLight.color.setHex(phase2Blend > 0.3 ? 0xff4c1a : 0xff7733);

      // Animate braziers
      for (const b of braziers) {
        const flick = Math.sin(elapsed * 9.5 + b.phase) * 0.14 + Math.cos(elapsed * 15.2 + b.phase) * 0.08;
        b.flameOuter.scale.set(0.85 + flick * 0.5, 1.45 + flick * 1.5 + phase2Blend * 0.35, 0.85 + flick * 0.5);
        b.flameOuter.rotation.y = elapsed * 1.6 + b.phase;
        b.flameInner.scale.set(0.75 + flick * 0.4, 1.25 + flick * 1.2, 0.75 + flick * 0.4);
        if (b.light) {
          b.light.intensity = (16 + phase2Blend * 10) + flick * 18;
        }
      }

      // Float ash upwards faster in Phase 2
      const posAttr = ashGeo.attributes.position;
      const speedMult = 1 + phase2Blend * 2.2;
      for (let i = 0; i < ashCount; i++) {
        let x = posAttr.getX(i);
        let y = posAttr.getY(i) + ashSpeeds[i] * speedMult * dt;
        let z = posAttr.getZ(i);
        x += Math.sin(elapsed * 0.8 + i) * 0.25 * dt;
        z += Math.cos(elapsed * 0.7 + i) * 0.25 * dt;
        if (y > 12) {
          y = 0.1;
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
