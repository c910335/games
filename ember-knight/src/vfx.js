import * as THREE from 'three';

/**
 * Dynamic ribbon trail attached to a weapon's base & tip Object3Ds.
 */
export class SwordTrail {
  constructor(scene, color = 0xdbe9ff, maxSegments = 14) {
    this.maxSegments = maxSegments;
    this.points = [];
    this.active = false;

    const vertCount = maxSegments * 2;
    this.positions = new Float32Array(vertCount * 3);
    const indices = [];
    for (let i = 0; i < maxSegments - 1; i++) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setIndex(indices);

    this.material = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    scene.add(this.mesh);
    this._tmpBase = new THREE.Vector3();
    this._tmpTip = new THREE.Vector3();
  }

  setColor(hex, opacity = 0.42) {
    this.material.color.setHex(hex);
    this.material.opacity = opacity;
  }

  clear() {
    this.points.length = 0;
    this.mesh.visible = false;
  }

  update(baseObj, tipObj, emit) {
    if (emit) {
      baseObj.getWorldPosition(this._tmpBase);
      tipObj.getWorldPosition(this._tmpTip);
      this.points.unshift({
        base: this._tmpBase.clone(),
        tip: this._tmpTip.clone(),
      });
      if (this.points.length > this.maxSegments) {
        this.points.pop();
      }
    } else if (this.points.length > 0) {
      this.points.pop();
    }

    if (this.points.length < 2) {
      this.mesh.visible = false;
      return;
    }

    this.mesh.visible = true;
    for (let i = 0; i < this.maxSegments; i++) {
      const sample = this.points[Math.min(i, this.points.length - 1)];
      const idx = i * 6;
      this.positions[idx] = sample.base.x;
      this.positions[idx + 1] = sample.base.y;
      this.positions[idx + 2] = sample.base.z;
      this.positions[idx + 3] = sample.tip.x;
      this.positions[idx + 4] = sample.tip.y;
      this.positions[idx + 5] = sample.tip.z;
    }
    this.geometry.attributes.position.needsUpdate = true;
  }
}

/**
 * Low Poly combat VFX manager: spark/ember particles, expanding shockwaves,
 * and traveling Phase 2 fire waves.
 */
export class VfxSystem {
  constructor(scene) {
    this.scene = scene;
    this.maxParticles = 640;
    this.particles = [];
    this.rings = [];
    this.projectiles = [];
    this.flameWalls = [];
    this.bolts = [];
    this.hazardPools = [];

    this._octGeo = new THREE.OctahedronGeometry(0.11, 0);
    this._ringGeo = new THREE.RingGeometry(0.72, 1.0, 20);
    this._poolDiscGeo = new THREE.CircleGeometry(1.0, 18);
    // Sculpted Low Poly swept crescent blade-wave (matches 3.4m x 0.55m OBB collision with zero blocky brick!)
    const waveShape = new THREE.Shape();
    waveShape.moveTo(-1.72, -0.34);
    waveShape.lineTo(-1.12, 0.16);
    waveShape.lineTo(-0.48, 0.34);
    waveShape.lineTo(0.0, 0.40);
    waveShape.lineTo(0.48, 0.34);
    waveShape.lineTo(1.12, 0.16);
    waveShape.lineTo(1.72, -0.34);
    waveShape.lineTo(1.02, -0.08);
    waveShape.lineTo(0.42, 0.04);
    waveShape.lineTo(0.0, 0.08);
    waveShape.lineTo(-0.42, 0.04);
    waveShape.lineTo(-1.02, -0.08);
    waveShape.closePath();
    this._waveGeo = new THREE.ExtrudeGeometry(waveShape, {
      depth: 0.52,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.06,
      bevelSegments: 1,
    });
    this._waveGeo.rotateX(Math.PI / 2);
    this._waveGeo.translate(0, 0.26, 0);
    this._boltSegGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.0, 5);
    this._fissureGeo = new THREE.CircleGeometry(0.72, 6);
    this._pillarOuterGeo = new THREE.ConeGeometry(0.62, 3.2, 5);
    this._pillarOuterGeo.translate(0, 1.6, 0);
    this._pillarInnerGeo = new THREE.ConeGeometry(0.32, 2.5, 4);
    this._pillarInnerGeo.translate(0, 1.25, 0);

    // Pre-allocated InstancedMesh particle pool (zero per-particle Mesh/Material allocations or GC!)
    this._particleMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this._particleMesh = new THREE.InstancedMesh(this._octGeo, this._particleMat, this.maxParticles);
    this._particleMesh.count = 0;
    this._particleMesh.frustumCulled = false;
    this._particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this._dummy = new THREE.Object3D();
    this._tmpColor = new THREE.Color();
    // Initialize instanceColor buffer upfront so WebGL shader compiles once at boot
    this._particleMesh.setColorAt(0, this._tmpColor.setHex(0xffffff));
    this._particleMesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this._particleMesh);

    // Persistent pooled PointLight for erupting Flame Walls (prevents mid-combat shader recompilation!)
    this._flameWallLight = new THREE.PointLight(0xff5a18, 0, 13, 1.8);
    this._flameWallLight.position.set(0, 1.4, 0);
    this.scene.add(this._flameWallLight);
  }

  spawnBurst(pos, { count = 14, color = 0xffcf6b, speed = 7, life = 0.45, gravity = 14, size = 1.0, upBias = 2.8 } = {}) {
    this._tmpColor.setHex(color);
    const cr = this._tmpColor.r;
    const cg = this._tmpColor.g;
    const cb = this._tmpColor.b;
    for (let i = 0; i < count; i++) {
      const s = size * (0.6 + Math.random() * 0.9);
      const theta = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.85);
      const actualLife = life * (0.7 + Math.random() * 0.5);
      const p = {
        x: pos.x,
        y: pos.y,
        z: pos.z,
        vx: Math.cos(theta) * spd,
        vy: upBias + Math.random() * spd * 0.65,
        vz: Math.sin(theta) * spd,
        rx: Math.random() * Math.PI,
        ry: Math.random() * Math.PI,
        r: cr,
        g: cg,
        b: cb,
        gravity,
        life: actualLife,
        maxLife: Math.max(0.05, actualLife),
        baseScale: s,
      };
      if (this.particles.length >= this.maxParticles) {
        this.particles.shift();
      }
      this.particles.push(p);
    }
  }

  /**
   * Lingering molten/ember ground hazard pool (ZERO extra PointLights!).
   * Deals periodic fire tick damage to the player if standing inside.
   */
  spawnHazardPool(
    pos,
    {
      radius = 2.8,
      duration = 4.0,
      damage = 35,
      tickInterval = 0.55,
      outerColor = 0xff4510,
      innerColor = 0xffae38,
    } = {}
  ) {
    const group = new THREE.Group();
    group.position.set(pos.x, 0.06, pos.z);

    const discMat = new THREE.MeshBasicMaterial({
      color: outerColor,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: innerColor,
      transparent: true,
      opacity: 0.62,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const rimMat = new THREE.MeshBasicMaterial({
      color: innerColor,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const disc = new THREE.Mesh(this._poolDiscGeo, discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.scale.setScalar(radius);

    const core = new THREE.Mesh(this._poolDiscGeo, coreMat);
    core.rotation.x = -Math.PI / 2;
    core.position.y = 0.015;
    core.scale.setScalar(radius * 0.56);

    const rim = new THREE.Mesh(this._ringGeo, rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.025;
    rim.scale.setScalar(radius);

    group.add(disc, core, rim);
    this.scene.add(group);

    this.hazardPools.push({
      group,
      x: pos.x,
      z: pos.z,
      radius,
      damage,
      tickInterval,
      tickTimer: 0.25,
      life: duration,
      maxLife: duration,
      elapsed: 0,
      sparkColor: innerColor,
      mats: [discMat, coreMat, rimMat],
      core,
      rim,
    });
  }

  spawnRing(pos, { color = 0xffb347, startScale = 0.5, endScale = 5.5, life = 0.42, y = 0.12 } = {}) {
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(this._ringGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(pos.x, y, pos.z);
    mesh.scale.setScalar(startScale);
    this.scene.add(mesh);
    this.rings.push({ mesh, mat, startScale, endScale, life, maxLife: life });
  }

  /**
   * Jagged 3D Sky-to-Ground Lightning Bolt connecting an airborne weapon/caster directly to the ground impact point!
   */
  spawnSkyBolt(
    fromPos,
    toPos,
    { outerColor = 0x70dcff, innerColor = 0xffffff, sparkColor = 0xffe46b, life = 0.36, segments = 7 } = {}
  ) {
    const group = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({
      color: outerColor,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: innerColor,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const pts = [];
    for (let i = 0; i <= segments; i++) {
      const f = i / segments;
      const p = new THREE.Vector3().lerpVectors(fromPos, toPos, f);
      if (i > 0 && i < segments) {
        const jitter = Math.sin(f * Math.PI) * 0.65;
        p.x += (Math.random() - 0.5) * jitter;
        p.z += (Math.random() - 0.5) * jitter;
      }
      pts.push(p);
    }

    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    for (let i = 0; i < segments; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      dir.subVectors(b, a);
      const len = Math.max(0.05, dir.length());
      const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
      const q = new THREE.Quaternion().setFromUnitVectors(up, dir.clone().normalize());

      const outer = new THREE.Mesh(this._boltSegGeo, outerMat);
      outer.position.copy(mid);
      outer.quaternion.copy(q);
      outer.scale.set(1.55, len, 1.55);
      group.add(outer);

      const inner = new THREE.Mesh(this._boltSegGeo, innerMat);
      inner.position.copy(mid);
      inner.quaternion.copy(q);
      inner.scale.set(0.68, len, 0.68);
      group.add(inner);
    }

    this.scene.add(group);
    this.bolts.push({ group, mats: [outerMat, innerMat], life, maxLife: life });

    // Impact ring & crackling electric burst right where the sky bolt strikes the stone!
    this.spawnRing(toPos, { color: outerColor, startScale: 0.35, endScale: 3.4, life: 0.34, y: 0.14 });
    this.spawnBurst(toPos.clone().add(new THREE.Vector3(0, 0.25, 0)), {
      count: 16,
      color: sparkColor,
      speed: 7.5,
      life: 0.36,
      gravity: 6,
      size: 0.95,
      upBias: 3.8,
    });
  }

  spawnFireWave(
    origin,
    dir,
    damage = 210,
    {
      outerColor = 0xff5a14,
      innerColor = 0xffe07d,
      sparkColor = 0xff8022,
      speed = 14.5,
      volley = null,
      alreadyHit = false,
      style = 'wave', // 'wave' | 'lightning'
      bleed = 0,
      frost = 0,
    } = {}
  ) {
    const group = new THREE.Group();
    group.position.set(origin.x, style === 'lightning' ? 0.62 : 0.55, origin.z);
    group.rotation.y = Math.atan2(dir.x, dir.z);

    const outerMat = new THREE.MeshBasicMaterial({
      color: outerColor,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: innerColor,
      transparent: true,
      opacity: 0.98,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    if (style === 'lightning') {
      // Crackling Jagged Electric Lightning Wall: zig-zag horizontal arcs + vertical electric forks!
      const up = new THREE.Vector3(0, 1, 0);
      const addSeg = (a, b, rOuter, rInner) => {
        const segDir = new THREE.Vector3().subVectors(b, a);
        const len = Math.max(0.05, segDir.length());
        const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
        const q = new THREE.Quaternion().setFromUnitVectors(up, segDir.clone().normalize());
        const om = new THREE.Mesh(this._boltSegGeo, outerMat);
        om.position.copy(mid);
        om.quaternion.copy(q);
        om.scale.set(rOuter, len, rOuter);
        group.add(om);
        const im = new THREE.Mesh(this._boltSegGeo, innerMat);
        im.position.copy(mid);
        im.quaternion.copy(q);
        im.scale.set(rInner, len, rInner);
        group.add(im);
      };

      // Primary zig-zag lightning arc across 3.6m wave width
      const arcPts = [
        new THREE.Vector3(-1.80, -0.18, -0.10),
        new THREE.Vector3(-1.15, 0.34, 0.14),
        new THREE.Vector3(-0.55, -0.22, -0.06),
        new THREE.Vector3(0.0, 0.48, 0.18),
        new THREE.Vector3(0.58, -0.18, -0.08),
        new THREE.Vector3(1.18, 0.36, 0.12),
        new THREE.Vector3(1.80, -0.16, -0.10),
      ];
      for (let i = 0; i < arcPts.length - 1; i++) {
        addSeg(arcPts[i], arcPts[i + 1], 1.45, 0.65);
      }
      // Secondary jagged upper lightning forks shooting upward!
      const forks = [
        [new THREE.Vector3(-1.15, 0.34, 0.14), new THREE.Vector3(-1.38, 1.15, -0.05)],
        [new THREE.Vector3(-0.40, 0.15, 0.05), new THREE.Vector3(-0.18, 1.38, -0.10)],
        [new THREE.Vector3(0.0, 0.48, 0.18), new THREE.Vector3(0.28, 1.52, -0.06)],
        [new THREE.Vector3(0.65, 0.10, 0.02), new THREE.Vector3(0.95, 1.24, -0.08)],
        [new THREE.Vector3(1.18, 0.36, 0.12), new THREE.Vector3(1.48, 1.05, 0.02)],
      ];
      for (const [fa, fb] of forks) {
        addSeg(fa, fb, 1.05, 0.48);
      }
    } else {
      const outer = new THREE.Mesh(this._waveGeo, outerMat);
      const inner = new THREE.Mesh(this._waveGeo, innerMat);
      inner.scale.set(0.84, 0.55, 0.6);
      group.add(outer);
      group.add(inner);
    }
    this.scene.add(group);

    this.projectiles.push({
      group,
      mats: [outerMat, innerMat],
      dir: dir.clone().normalize(),
      speed,
      sparkColor,
      life: 1.55,
      maxLife: 1.55,
      damage,
      halfDepth: 0.72,
      halfWidth: 1.85,
      hit: Boolean(alreadyHit),
      volley,
      isLightning: style === 'lightning',
      bleed,
      frost,
    });
  }

  /**
   * Curved erupting Wall of Fire (or 360° Blossom Spire Ring when ringMode=true):
   * 0.00-0.32s glowing floor fissures telegraph -> 0.32-0.72s jagged spires erupt (active hitbox) -> 0.72-1.18s fade.
   */
  spawnFlameWall(
    origin,
    dir,
    {
      phase2 = false,
      damage = 220,
      arenaRadius = 15.1,
      ringMode = false,
      fissureColor = null,
      outerColor = null,
      innerColor = null,
      lightColor = 0xff5a18,
      arcRadius = 3.25,
      bleed = 0,
      frost = 0,
    } = {}
  ) {
    const baseAngle = Math.atan2(dir.x, dir.z);
    const offsets = ringMode
      ? [0, Math.PI * 0.25, Math.PI * 0.5, Math.PI * 0.75, Math.PI, Math.PI * 1.25, Math.PI * 1.5, Math.PI * 1.75]
      : [-1.05, -0.70, -0.35, 0, 0.35, 0.70, 1.05];

    const group = new THREE.Group();
    const fissureMat = new THREE.MeshBasicMaterial({
      color: fissureColor ?? (phase2 ? 0xff4a18 : 0xff6b26),
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerMat = new THREE.MeshBasicMaterial({
      color: outerColor ?? (phase2 ? 0xff4512 : 0xff641c),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: innerColor ?? (phase2 ? 0xffe488 : 0xffd274),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const pillars = [];
    for (let i = 0; i < offsets.length; i++) {
      const a = baseAngle + offsets[i];
      let px = origin.x + Math.sin(a) * arcRadius;
      let pz = origin.z + Math.cos(a) * arcRadius;
      const rLen = Math.hypot(px, pz);
      if (rLen > arenaRadius) {
        const s = arenaRadius / rLen;
        px *= s;
        pz *= s;
      }

      const fissure = new THREE.Mesh(this._fissureGeo, fissureMat);
      fissure.rotation.x = -Math.PI / 2;
      fissure.rotation.z = i * 0.7;
      fissure.position.set(px, 0.08, pz);
      group.add(fissure);

      const spireGroup = new THREE.Group();
      spireGroup.position.set(px, 0.04, pz);
      spireGroup.rotation.y = i * 1.1;
      spireGroup.visible = false;

      const outer = new THREE.Mesh(this._pillarOuterGeo, outerMat);
      const inner = new THREE.Mesh(this._pillarInnerGeo, innerMat);
      spireGroup.add(outer);
      spireGroup.add(inner);
      group.add(spireGroup);

      pillars.push({
        x: px,
        z: pz,
        fissure,
        spireGroup,
        phase: i * 0.9,
        heightMult: 0.88 + (i % 3) * 0.14,
      });
    }

    const center = ringMode ? { x: origin.x, z: origin.z } : pillars[Math.floor(pillars.length / 2)];
    this.scene.add(group);
    this.flameWalls.push({
      group,
      pillars,
      mats: [fissureMat, outerMat, innerMat],
      centerX: center.x,
      centerZ: center.z,
      lightColor,
      sparkColor: outerColor ?? 0xff7b22,
      lightIntensity: 4,
      elapsed: 0,
      telegraphDur: 0.32,
      activeEnd: 0.72,
      totalDur: 1.18,
      damage,
      pillarRadius: 1.02,
      erupted: false,
      hit: false,
      bleed,
      frost,
    });
  }

  clearAll() {
    this.particles.length = 0;
    this._particleMesh.count = 0;

    for (const r of this.rings) {
      this.scene.remove(r.mesh);
      r.mat.dispose();
    }
    this.rings.length = 0;

    for (const pr of this.projectiles) {
      this.scene.remove(pr.group);
      pr.mats.forEach((m) => m.dispose());
    }
    this.projectiles.length = 0;

    for (const fw of this.flameWalls) {
      this.scene.remove(fw.group);
      fw.mats.forEach((m) => m.dispose());
    }
    this.flameWalls.length = 0;

    for (const b of this.bolts) {
      this.scene.remove(b.group);
      b.mats.forEach((m) => m.dispose());
    }
    this.bolts.length = 0;

    for (const hp of this.hazardPools) {
      this.scene.remove(hp.group);
      hp.mats.forEach((m) => m.dispose());
    }
    this.hazardPools.length = 0;

    this._flameWallLight.intensity = 0;
  }

  update(dt, onProjectileHitPlayer, onFlameWallErupt = null, onFlameWallHitPlayer = null, onHazardTick = null) {
    // Update pooled InstancedMesh particles (zero per-frame allocations!)
    let writeIdx = 0;
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) continue;

      p.vy -= p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.08) {
        p.y = 0.08;
        p.vy *= -0.35;
        p.vx *= 0.7;
        p.vz *= 0.7;
      }
      p.rx += 7 * dt;
      p.ry += 5 * dt;

      const ratio = Math.max(0, Math.min(1, p.life / p.maxLife));
      const sc = p.baseScale * (0.25 + 0.75 * ratio);

      this._dummy.position.set(p.x, p.y, p.z);
      this._dummy.rotation.set(p.rx, p.ry, 0);
      this._dummy.scale.setScalar(sc);
      this._dummy.updateMatrix();
      this._particleMesh.setMatrixAt(writeIdx, this._dummy.matrix);
      // AdditiveBlending: scaling RGB by ratio cleanly fades particle alpha to 0!
      this._tmpColor.setRGB(p.r * ratio, p.g * ratio, p.b * ratio);
      this._particleMesh.setColorAt(writeIdx, this._tmpColor);

      this.particles[writeIdx] = p;
      writeIdx++;
    }
    this.particles.length = writeIdx;
    this._particleMesh.count = writeIdx;
    if (writeIdx > 0) {
      this._particleMesh.instanceMatrix.needsUpdate = true;
      if (this._particleMesh.instanceColor) {
        this._particleMesh.instanceColor.needsUpdate = true;
      }
    }

    // Update lingering molten/ember ground hazard pools
    for (let i = this.hazardPools.length - 1; i >= 0; i--) {
      const hp = this.hazardPools[i];
      hp.life -= dt;
      hp.elapsed += dt;
      if (hp.life <= 0) {
        this.scene.remove(hp.group);
        hp.mats.forEach((m) => m.dispose());
        this.hazardPools.splice(i, 1);
        continue;
      }
      const fadeIn = Math.min(1, hp.elapsed / 0.25);
      const fadeOut = Math.min(1, hp.life / 0.65);
      const vis = fadeIn * fadeOut;
      const pulse = 0.88 + Math.sin(hp.elapsed * 9.5) * 0.12;
      hp.mats[0].opacity = 0.46 * vis * pulse;
      hp.mats[1].opacity = 0.62 * vis * pulse;
      hp.mats[2].opacity = 0.82 * vis * pulse;
      hp.core.scale.setScalar(hp.radius * (0.54 + Math.sin(hp.elapsed * 7.0) * 0.06));
      hp.rim.rotation.z += dt * 0.9;

      if (Math.random() < 0.42 * vis) {
        const ang = Math.random() * Math.PI * 2;
        const rr = Math.sqrt(Math.random()) * hp.radius * 0.9;
        this.spawnBurst(new THREE.Vector3(hp.x + Math.cos(ang) * rr, 0.12, hp.z + Math.sin(ang) * rr), {
          count: 1,
          color: hp.sparkColor,
          speed: 1.8,
          life: 0.42,
          gravity: -2.4,
          size: 0.72,
          upBias: 2.2,
        });
      }

      if (hp.life > 0.35 && onHazardTick) {
        hp.tickTimer -= dt;
        if (hp.tickTimer <= 0) {
          hp.tickTimer = hp.tickInterval;
          onHazardTick(hp);
        }
      }
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) {
        this.scene.remove(r.mesh);
        r.mat.dispose();
        this.rings.splice(i, 1);
        continue;
      }
      const t = 1 - r.life / r.maxLife;
      const eased = 1 - Math.pow(1 - t, 3);
      const scale = r.startScale + (r.endScale - r.startScale) * eased;
      r.mesh.scale.setScalar(scale);
      r.mat.opacity = (1 - t) * 0.9;
    }

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const b = this.bolts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.group);
        b.mats.forEach((m) => m.dispose());
        this.bolts.splice(i, 1);
        continue;
      }
      const ratio = Math.max(0, b.life / b.maxLife);
      const flick = 0.65 + Math.random() * 0.35;
      b.mats[0].opacity = ratio * 0.92 * flick;
      b.mats[1].opacity = ratio * flick;
    }

    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) {
        this.scene.remove(pr.group);
        pr.mats.forEach((m) => m.dispose());
        this.projectiles.splice(i, 1);
        continue;
      }
      pr.group.position.addScaledVector(pr.dir, pr.speed * dt);
      if (pr.isLightning) {
        // Electric crackling jitter & higher spark density!
        pr.group.scale.set(0.95 + Math.random() * 0.14, 0.85 + Math.random() * 0.32, 1.0);
        if (Math.random() < 0.72) {
          this.spawnBurst(
            pr.group.position.clone().add(new THREE.Vector3((Math.random() - 0.5) * 2.8, Math.random() * 0.9, (Math.random() - 0.5) * 0.5)),
            {
              count: 1,
              color: pr.sparkColor ?? 0x70dcff,
              speed: 3.4,
              life: 0.22,
              gravity: -1.5,
              size: 0.75,
              upBias: 2.0,
            }
          );
        }
      } else if (Math.random() < 0.45) {
        this.spawnBurst(pr.group.position, {
          count: 1,
          color: pr.sparkColor ?? 0xff8022,
          speed: 2.2,
          life: 0.25,
          gravity: -2,
          size: 0.7,
          upBias: 1.5,
        });
      }
      if (!pr.hit && !(pr.volley && pr.volley.hit) && onProjectileHitPlayer) {
        if (onProjectileHitPlayer(pr)) {
          pr.hit = true;
          if (pr.volley) pr.volley.hit = true;
        }
      }
      const ratio = Math.min(1, pr.life / 0.3);
      pr.mats.forEach((m) => {
        m.opacity = ratio * (pr.isLightning ? 0.75 + Math.random() * 0.25 : 0.9);
      });
    }

    let bestLightWall = null;
    for (let i = this.flameWalls.length - 1; i >= 0; i--) {
      const fw = this.flameWalls[i];
      fw.elapsed += dt;
      if (fw.elapsed >= fw.totalDur) {
        this.scene.remove(fw.group);
        fw.mats.forEach((m) => m.dispose());
        this.flameWalls.splice(i, 1);
        continue;
      }

      const [fissureMat, outerMat, innerMat] = fw.mats;
      if (fw.elapsed < fw.telegraphDur) {
        // Sizzling ground fissure telegraph
        const p = fw.elapsed / fw.telegraphDur;
        const pulse = 0.55 + Math.sin(fw.elapsed * 38) * 0.25 + p * 0.35;
        fissureMat.opacity = Math.min(1, pulse);
        fw.lightIntensity = 4 + p * 7;
        for (const pl of fw.pillars) {
          pl.fissure.scale.setScalar(0.7 + p * 0.48);
          if (Math.random() < 0.22) {
            this.spawnBurst(new THREE.Vector3(pl.x, 0.14, pl.z), {
              count: 1,
              color: fw.sparkColor ?? 0xff8b2e,
              speed: 2.2,
              life: 0.24,
              gravity: -3.0,
              size: 0.65,
              upBias: 2.6,
            });
          }
        }
      } else {
        if (!fw.erupted) {
          fw.erupted = true;
          if (onFlameWallErupt) onFlameWallErupt(fw);
          for (const pl of fw.pillars) {
            pl.spireGroup.visible = true;
            this.spawnBurst(new THREE.Vector3(pl.x, 0.35, pl.z), {
              count: 6,
              color: fw.sparkColor ?? 0xff7b22,
              speed: 5.5,
              life: 0.45,
              gravity: 4.5,
              size: 0.95,
              upBias: 6.0,
            });
          }
        }

        if (fw.elapsed <= fw.activeEnd) {
          const eruptP = Math.min(1, (fw.elapsed - fw.telegraphDur) / 0.11);
          const grow = 1 - Math.pow(1 - eruptP, 2.5);
          fissureMat.opacity = 0.95;
          outerMat.opacity = 0.88;
          innerMat.opacity = 0.95;
          fw.lightIntensity = 16;
          for (const pl of fw.pillars) {
            const flick = 1 + Math.sin(fw.elapsed * 42 + pl.phase) * 0.12;
            pl.spireGroup.scale.set(0.95 + Math.sin(fw.elapsed * 30 + pl.phase) * 0.08, grow * pl.heightMult * flick, 0.95);
            pl.spireGroup.rotation.y += dt * 4.5;
          }
          if (!fw.hit && onFlameWallHitPlayer) {
            if (onFlameWallHitPlayer(fw)) {
              fw.hit = true;
            }
          }
        } else {
          const fade = Math.min(1, (fw.elapsed - fw.activeEnd) / (fw.totalDur - fw.activeEnd));
          const rem = 1 - fade;
          fissureMat.opacity = rem * 0.8;
          outerMat.opacity = rem * 0.82;
          innerMat.opacity = rem * 0.9;
          fw.lightIntensity = rem * 12;
          for (const pl of fw.pillars) {
            pl.spireGroup.scale.set(0.85 + fade * 0.25, Math.max(0.05, rem * pl.heightMult), 0.85 + fade * 0.25);
            pl.spireGroup.rotation.y += dt * 2.8;
          }
        }
      }

      if (!bestLightWall || fw.lightIntensity > bestLightWall.lightIntensity) {
        bestLightWall = fw;
      }
    }

    if (bestLightWall) {
      this._flameWallLight.color.setHex(bestLightWall.lightColor ?? 0xff5a18);
      this._flameWallLight.position.set(bestLightWall.centerX, 1.4, bestLightWall.centerZ);
      this._flameWallLight.intensity = bestLightWall.lightIntensity;
    } else {
      this._flameWallLight.intensity = 0;
    }
  }
}
