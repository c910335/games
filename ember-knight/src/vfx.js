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
    this.particles = [];
    this.rings = [];
    this.projectiles = [];
    this.flameWalls = [];

    this._octGeo = new THREE.OctahedronGeometry(0.11, 0);
    this._ringGeo = new THREE.RingGeometry(0.72, 1.0, 20);
    this._waveGeo = new THREE.BoxGeometry(3.4, 0.72, 0.55);
    this._fissureGeo = new THREE.CircleGeometry(0.72, 6);
    this._pillarOuterGeo = new THREE.ConeGeometry(0.62, 3.2, 5);
    this._pillarOuterGeo.translate(0, 1.6, 0);
    this._pillarInnerGeo = new THREE.ConeGeometry(0.32, 2.5, 4);
    this._pillarInnerGeo.translate(0, 1.25, 0);

    // Persistent pooled PointLight for erupting Flame Walls (prevents mid-combat shader recompilation!)
    this._flameWallLight = new THREE.PointLight(0xff5a18, 0, 13, 1.8);
    this._flameWallLight.position.set(0, 1.4, 0);
    this.scene.add(this._flameWallLight);
  }

  spawnBurst(pos, { count = 14, color = 0xffcf6b, speed = 7, life = 0.45, gravity = 14, size = 1.0, upBias = 2.8 } = {}) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this._octGeo, mat);
      mesh.position.copy(pos);
      const s = size * (0.6 + Math.random() * 0.9);
      mesh.scale.setScalar(s);

      const theta = Math.random() * Math.PI * 2;
      const spd = speed * (0.4 + Math.random() * 0.85);
      const vel = new THREE.Vector3(
        Math.cos(theta) * spd,
        upBias + Math.random() * spd * 0.65,
        Math.sin(theta) * spd
      );

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        mat,
        vel,
        gravity,
        life: life * (0.7 + Math.random() * 0.5),
        maxLife: life,
        baseScale: s,
      });
    }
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

  spawnFireWave(origin, dir, damage = 210) {
    const group = new THREE.Group();
    group.position.set(origin.x, 0.55, origin.z);
    group.rotation.y = Math.atan2(dir.x, dir.z);

    const outerMat = new THREE.MeshBasicMaterial({
      color: 0xff5a14,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0xffe07d,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    const outer = new THREE.Mesh(this._waveGeo, outerMat);
    const inner = new THREE.Mesh(this._waveGeo, innerMat);
    inner.scale.set(0.84, 0.55, 0.6);
    group.add(outer);
    group.add(inner);
    this.scene.add(group);

    this.projectiles.push({
      group,
      mats: [outerMat, innerMat],
      dir: dir.clone().normalize(),
      speed: 14.5,
      life: 1.55,
      maxLife: 1.55,
      damage,
      halfDepth: 0.72,
      halfWidth: 1.85,
      hit: false,
    });
  }

  /**
   * Curved erupting Wall of Fire (劍尖拖地・餘燼火牆):
   * 0.00-0.32s glowing floor fissures telegraph -> 0.32-0.72s jagged flame pillars erupt (active hitbox) -> 0.72-1.18s fade.
   */
  spawnFlameWall(origin, dir, { phase2 = false, damage = 220, arenaRadius = 15.1 } = {}) {
    const baseAngle = Math.atan2(dir.x, dir.z);
    const offsets = [-1.05, -0.70, -0.35, 0, 0.35, 0.70, 1.05];
    const arcRadius = 3.25;

    const group = new THREE.Group();
    const fissureMat = new THREE.MeshBasicMaterial({
      color: phase2 ? 0xff4a18 : 0xff6b26,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const outerMat = new THREE.MeshBasicMaterial({
      color: phase2 ? 0xff4512 : 0xff641c,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      color: phase2 ? 0xffe488 : 0xffd274,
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

    const center = pillars[Math.floor(pillars.length / 2)];
    this.scene.add(group);
    this.flameWalls.push({
      group,
      pillars,
      mats: [fissureMat, outerMat, innerMat],
      centerX: center.x,
      centerZ: center.z,
      lightIntensity: 4,
      elapsed: 0,
      telegraphDur: 0.32,
      activeEnd: 0.72,
      totalDur: 1.18,
      damage,
      pillarRadius: 1.02,
      erupted: false,
      hit: false,
    });
  }

  clearAll() {
    for (const p of this.particles) {
      this.scene.remove(p.mesh);
      p.mat.dispose();
    }
    this.particles.length = 0;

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
    this._flameWallLight.intensity = 0;
  }

  update(dt, onProjectileHitPlayer, onFlameWallErupt = null, onFlameWallHitPlayer = null) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mat.dispose();
        this.particles.splice(i, 1);
        continue;
      }
      p.vel.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.08) {
        p.mesh.position.y = 0.08;
        p.vel.y *= -0.35;
        p.vel.x *= 0.7;
        p.vel.z *= 0.7;
      }
      p.mesh.rotation.x += 7 * dt;
      p.mesh.rotation.y += 5 * dt;
      const ratio = Math.max(0, p.life / p.maxLife);
      p.mat.opacity = ratio;
      p.mesh.scale.setScalar(p.baseScale * (0.25 + 0.75 * ratio));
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
      if (Math.random() < 0.45) {
        this.spawnBurst(pr.group.position, {
          count: 1,
          color: 0xff8022,
          speed: 2.2,
          life: 0.25,
          gravity: -2,
          size: 0.7,
          upBias: 1.5,
        });
      }
      if (!pr.hit && onProjectileHitPlayer) {
        if (onProjectileHitPlayer(pr)) {
          pr.hit = true;
        }
      }
      const ratio = Math.min(1, pr.life / 0.3);
      pr.mats.forEach((m) => {
        m.opacity = ratio * 0.9;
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
              color: 0xff8b2e,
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
              color: 0xff7b22,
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
      this._flameWallLight.position.set(bestLightWall.centerX, 1.4, bestLightWall.centerZ);
      this._flameWallLight.intensity = bestLightWall.lightIntensity;
    } else {
      this._flameWallLight.intensity = 0;
    }
  }
}
