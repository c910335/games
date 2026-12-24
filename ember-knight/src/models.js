import * as THREE from 'three';

function flatMat(color, roughness = 0.55, metalness = 0.35, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    flatShading: true,
    ...extra,
  });
}

function enableShadows(root) {
  root.traverse((obj) => {
    if (obj.isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });
}

/**
 * Articulated Low Poly Player Knight (Ashen Knight)
 * Forward direction is +Z in local space.
 */
export function createPlayerKnight() {
  const root = new THREE.Group();

  const steelMat = flatMat(0x8e99a8, 0.42, 0.72);
  const darkSteelMat = flatMat(0x424854, 0.55, 0.6);
  const clothMat = flatMat(0x284366, 0.88, 0.08);
  const leatherMat = flatMat(0x4b3526, 0.85, 0.1);
  const goldMat = flatMat(0xcba45a, 0.35, 0.8);
  const bladeMat = flatMat(0xd6dee8, 0.25, 0.88);
  const visorMat = flatMat(0x111318, 0.9, 0.1);

  // Body pivot (for roll tumble and crouch)
  const body = new THREE.Group();
  body.position.y = 0.92;
  root.add(body);

  // Torso
  const torso = new THREE.Group();
  body.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.64, 6), steelMat);
  chest.position.y = 0.32;
  chest.scale.set(1.08, 1, 0.78);
  torso.add(chest);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.26, 0.14, 6), leatherMat);
  belt.position.y = 0.03;
  torso.add(belt);

  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.56, 0.08), clothMat);
  tabard.position.set(0, -0.18, 0.17);
  torso.add(tabard);

  // Cape
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.58, -0.2);
  torso.add(capePivot);

  const capeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.96, 0.06), clothMat);
  capeMesh.position.set(0, -0.46, -0.06);
  capeMesh.rotation.x = 0.16;
  capePivot.add(capeMesh);

  // Head & Fluted Knight Helm
  const head = new THREE.Group();
  head.position.set(0, 0.7, 0);
  torso.add(head);

  const helmBase = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), steelMat);
  helmBase.scale.set(0.92, 1.05, 1.02);
  helmBase.position.y = 0.14;
  head.add(helmBase);

  const visor = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.3, 4), darkSteelMat);
  visor.rotation.x = Math.PI / 2;
  visor.position.set(0, 0.1, 0.16);
  head.add(visor);

  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.08), visorMat);
  slit.position.set(0, 0.14, 0.22);
  head.add(slit);

  const crest = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.34), goldMat);
  crest.position.set(0, 0.32, -0.02);
  head.add(crest);

  // Right Arm (Sword)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(-0.38, 0.56, 0);
  torso.add(rightShoulder);

  const rPauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), steelMat);
  rightShoulder.add(rPauldron);

  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.52, 5), darkSteelMat);
  rArm.position.y = -0.26;
  rightShoulder.add(rArm);

  // Sword pivot at hand
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -0.5, 0.08);
  rightShoulder.add(swordPivot);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 5), leatherMat);
  grip.rotation.x = Math.PI / 2;
  swordPivot.add(grip);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.07), goldMat);
  guard.position.z = 0.14;
  swordPivot.add(guard);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.028, 1.32), bladeMat);
  blade.position.z = 0.82;
  swordPivot.add(blade);

  const bladeTipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4), bladeMat);
  bladeTipMesh.rotation.x = Math.PI / 2;
  bladeTipMesh.position.z = 1.56;
  swordPivot.add(bladeTipMesh);

  // Charged Heavy Attack golden aura around blade
  const chargeAuraMat = new THREE.MeshBasicMaterial({
    color: 0xffd15c,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const chargeAura = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 1.5), chargeAuraMat);
  chargeAura.position.z = 0.92;
  swordPivot.add(chargeAura);

  // Anchors for dynamic sword trail
  const swordBase = new THREE.Object3D();
  swordBase.position.set(0, 0, 0.22);
  swordPivot.add(swordBase);

  const swordTip = new THREE.Object3D();
  swordTip.position.set(0, 0, 1.65);
  swordPivot.add(swordTip);

  // Left Arm (Kite Shield + Estus Flask)
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(0.38, 0.56, 0);
  torso.add(leftShoulder);

  const lPauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.17, 0), steelMat);
  leftShoulder.add(lPauldron);

  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.5, 5), darkSteelMat);
  lArm.position.y = -0.25;
  leftShoulder.add(lArm);

  const shieldPivot = new THREE.Group();
  shieldPivot.position.set(0.08, -0.42, 0.14);
  leftShoulder.add(shieldPivot);

  // Low-poly Kite Shield
  const shieldBody = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.72, 0.07), clothMat);
  shieldBody.position.y = -0.06;
  shieldPivot.add(shieldBody);

  const shieldRim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.78, 0.04), steelMat);
  shieldRim.position.set(0, -0.06, -0.015);
  shieldPivot.add(shieldRim);

  const shieldEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), goldMat);
  shieldEmblem.scale.set(1, 1.4, 0.35);
  shieldEmblem.position.set(0, -0.02, 0.05);
  shieldPivot.add(shieldEmblem);

  // Parry flash aura attached to shield
  const parryGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffdf7a,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const parryGlow = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.78, 12), parryGlowMat);
  parryGlow.position.set(0, 0, 0.14);
  shieldPivot.add(parryGlow);

  // Estus Flask (hidden unless healing)
  const flaskMesh = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffaa22,
      emissive: 0xff7700,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      flatShading: true,
    })
  );
  flaskMesh.position.set(0.04, -0.45, 0.22);
  flaskMesh.visible = false;
  leftShoulder.add(flaskMesh);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.16, 0, 0);
  body.add(leftLeg);
  const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.86, 5), darkSteelMat);
  lLegMesh.position.y = -0.44;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.16, 0, 0);
  body.add(rightLeg);
  const rLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.86, 5), darkSteelMat);
  rLegMesh.position.y = -0.44;
  rightLeg.add(rLegMesh);

  enableShadows(root);
  parryGlow.castShadow = false;
  parryGlow.receiveShadow = false;
  chargeAura.castShadow = false;
  chargeAura.receiveShadow = false;

  return {
    root,
    body,
    torso,
    head,
    capePivot,
    rightShoulder,
    swordPivot,
    swordBase,
    swordTip,
    chargeAura,
    chargeAuraMat,
    leftShoulder,
    shieldPivot,
    parryGlow,
    parryGlowMat,
    flaskMesh,
    leftLeg,
    rightLeg,
  };
}

/**
 * Articulated Low Poly Boss: Ashval, Knight of the Hollow Crown
 * Towering obsidian & bronze armored knight with horned crown and massive greatsword.
 */
export function createBossAshval() {
  const root = new THREE.Group();

  const obsidianMat = flatMat(0x3b3847, 0.45, 0.68);
  const darkIronMat = flatMat(0x282530, 0.56, 0.62);
  const bronzeMat = flatMat(0xb88b4a, 0.34, 0.78);
  const capeMat = flatMat(0x842026, 0.88, 0.06);
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff6b22,
    emissive: 0xff4d0a,
    emissiveIntensity: 1.6,
    roughness: 0.3,
    flatShading: true,
  });
  const bladeMat = flatMat(0x7c828f, 0.32, 0.86);
  const bladeCoreMat = new THREE.MeshStandardMaterial({
    color: 0x3b353a,
    emissive: 0xff4e00,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.7,
    flatShading: true,
  });

  const body = new THREE.Group();
  body.position.y = 1.48;
  root.add(body);

  const torso = new THREE.Group();
  body.add(torso);

  // Broad armored chest
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.38, 1.1, 6), obsidianMat);
  chest.position.y = 0.56;
  chest.scale.set(1.15, 1, 0.82);
  torso.add(chest);

  // Chest bronze ribs / trim
  const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.58), bronzeMat);
  chestTrim.position.set(0, 0.78, 0.06);
  torso.add(chestTrim);

  // Waist armor & tassets
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.42, 6), darkIronMat);
  waist.position.y = -0.02;
  torso.add(waist);

  const frontCloth = new THREE.Mesh(new THREE.BoxGeometry(0.48, 1.05, 0.1), capeMat);
  frontCloth.position.set(0, -0.42, 0.32);
  torso.add(frontCloth);

  // Critical Hit Weakpoint Sigil on Chest (glows bright gold when Staggered!)
  const critSigilMat = new THREE.MeshBasicMaterial({
    color: 0xffdc64,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const critSigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), critSigilMat);
  critSigil.position.set(0, 0.55, 0.56);
  torso.add(critSigil);

  const critRing = new THREE.Mesh(new THREE.RingGeometry(0.36, 0.52, 8), critSigilMat);
  critRing.position.set(0, 0.55, 0.58);
  torso.add(critRing);

  // Tattered Crimson Cape
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 1.02, -0.35);
  torso.add(capePivot);

  const capeMain = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.78, 0.08), capeMat);
  capeMain.position.set(0, -0.88, -0.14);
  capeMain.rotation.x = 0.18;
  capePivot.add(capeMain);

  // Head & Hollow Crown
  const head = new THREE.Group();
  head.position.set(0, 1.18, 0);
  torso.add(head);

  const skullHelm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.46, 6), obsidianMat);
  skullHelm.position.y = 0.22;
  head.add(skullHelm);

  // Glowing ember eyes
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.08), emberMat);
  eyeL.position.set(0.09, 0.24, 0.24);
  head.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = -0.09;
  head.add(eyeR);

  // Horned Crown Spikes
  const crownRing = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.26, 0.14, 6), bronzeMat);
  crownRing.position.y = 0.46;
  head.add(crownRing);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spikeH = i === 0 || i === 3 ? 0.52 : 0.34;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, spikeH, 4), bronzeMat);
    spike.position.set(Math.sin(a) * 0.24, 0.52 + spikeH * 0.4, Math.cos(a) * 0.24);
    spike.rotation.z = -Math.sin(a) * 0.28;
    spike.rotation.x = Math.cos(a) * 0.28;
    head.add(spike);
  }

  // Right Arm (Massive Greatsword)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(-0.72, 0.96, 0);
  torso.add(rightShoulder);

  const rPauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), obsidianMat);
  rPauldron.scale.set(1.2, 0.95, 1.05);
  rightShoulder.add(rPauldron);

  const rSpike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.44, 4), bronzeMat);
  rSpike.position.set(-0.18, 0.26, 0);
  rSpike.rotation.z = 0.55;
  rightShoulder.add(rSpike);

  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.95, 5), darkIronMat);
  rArm.position.y = -0.46;
  rightShoulder.add(rArm);

  // Greatsword Pivot
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -0.9, 0.12);
  rightShoulder.add(swordPivot);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), bronzeMat);
  pommel.position.z = -0.45;
  swordPivot.add(pommel);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.62, 5), darkIronMat);
  hilt.rotation.x = Math.PI / 2;
  hilt.position.z = -0.14;
  swordPivot.add(hilt);

  const crossguard = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.12, 0.14), bronzeMat);
  crossguard.position.z = 0.2;
  swordPivot.add(crossguard);

  // Faceted Greatsword Blade + Glowing Ember Core
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 2.55), bladeMat);
  blade.position.z = 1.52;
  swordPivot.add(blade);

  const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.085, 2.45), bladeCoreMat);
  bladeCore.position.z = 1.5;
  swordPivot.add(bladeCore);

  const bladeTipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.62, 4), bladeMat);
  bladeTipMesh.rotation.x = Math.PI / 2;
  bladeTipMesh.position.z = 3.1;
  swordPivot.add(bladeTipMesh);

  // Parry Telegraph Glint (bright star near crossguard right before a parryable strike!)
  const parryGlintMat = new THREE.MeshBasicMaterial({
    color: 0xffe488,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const parryGlint = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), parryGlintMat);
  parryGlint.position.set(0, 0.15, 0.5);
  swordPivot.add(parryGlint);

  // Dynamic point light on blade for Phase 2 flame aura
  const bladeLight = new THREE.PointLight(0xff5e14, 0, 11, 1.8);
  bladeLight.position.set(0, 0.1, 1.8);
  swordPivot.add(bladeLight);

  const swordBase = new THREE.Object3D();
  swordBase.position.set(0, 0, 0.3);
  swordPivot.add(swordBase);

  const swordTip = new THREE.Object3D();
  swordTip.position.set(0, 0, 3.35);
  swordPivot.add(swordTip);

  // Left Arm (Armored Gauntlet)
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(0.72, 0.96, 0);
  torso.add(leftShoulder);

  const lPauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), obsidianMat);
  lPauldron.scale.set(1.2, 0.95, 1.05);
  leftShoulder.add(lPauldron);

  const lSpike = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.44, 4), bronzeMat);
  lSpike.position.set(0.18, 0.26, 0);
  lSpike.rotation.z = -0.55;
  leftShoulder.add(lSpike);

  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.95, 5), darkIronMat);
  lArm.position.y = -0.46;
  leftShoulder.add(lArm);

  // Clawed Armored Gauntlet + Grab Telegraph Dark-Crimson Ember Aura
  const lGauntlet = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), bronzeMat);
  lGauntlet.position.set(0, -0.96, 0.06);
  lGauntlet.scale.set(1.05, 1.15, 1.15);
  leftShoulder.add(lGauntlet);

  const grabGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff2b6a,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const grabGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), grabGlowMat);
  grabGlow.position.set(0, -0.98, 0.14);
  leftShoulder.add(grabGlow);

  const grabRing = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.58, 10), grabGlowMat);
  grabRing.position.set(0, -0.98, 0.16);
  leftShoulder.add(grabRing);

  const grabLight = new THREE.PointLight(0xff2a6d, 0, 9, 1.8);
  grabLight.position.set(0, -0.98, 0.18);
  leftShoulder.add(grabLight);

  const grabAnchor = new THREE.Object3D();
  grabAnchor.position.set(0, -1.04, 0.28);
  leftShoulder.add(grabAnchor);

  // Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.26, 0, 0);
  body.add(leftLeg);
  const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 1.44, 5), obsidianMat);
  lLegMesh.position.y = -0.72;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.26, 0, 0);
  body.add(rightLeg);
  const rLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 1.44, 5), obsidianMat);
  rLegMesh.position.y = -0.72;
  rightLeg.add(rLegMesh);

  enableShadows(root);
  critSigil.castShadow = false;
  critRing.castShadow = false;
  parryGlint.castShadow = false;
  grabGlow.castShadow = false;
  grabRing.castShadow = false;

  return {
    root,
    body,
    torso,
    head,
    capePivot,
    rightShoulder,
    swordPivot,
    swordBase,
    swordTip,
    leftShoulder,
    grabGlow,
    grabRing,
    grabGlowMat,
    grabLight,
    grabAnchor,
    leftLeg,
    rightLeg,
    bladeCoreMat,
    bladeLight,
    emberMat,
    armorMaterials: [obsidianMat, darkIronMat, bronzeMat, capeMat, emberMat, bladeMat, bladeCoreMat],
    critSigil,
    critRing,
    critSigilMat,
    parryGlint,
    parryGlintMat,
    chestAnchor: critSigil,
  };
}

/**
 * Articulated Low Poly Wooden Sparring Automaton (演武人偶) for the Training Grounds.
 * Uses a single blunted wooden practice greatsword with golden parry glint & chest crit sigil.
 */
export function createTrainingDummy() {
  const root = new THREE.Group();

  const woodMat = flatMat(0x7c583b, 0.86, 0.08);
  const darkWoodMat = flatMat(0x4b3423, 0.9, 0.06);
  const strawMat = flatMat(0xc4a265, 0.88, 0.05);
  const ironMat = flatMat(0x5b616e, 0.46, 0.68);
  const clothMat = flatMat(0x7c2d2d, 0.88, 0.06);
  const bronzeMat = flatMat(0xb88b4a, 0.36, 0.76);

  const body = new THREE.Group();
  body.position.y = 1.32;
  root.add(body);

  const torso = new THREE.Group();
  body.add(torso);

  // Wooden/straw armored chest
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.33, 0.92, 6), strawMat);
  chest.position.y = 0.48;
  chest.scale.set(1.12, 1, 0.82);
  torso.add(chest);

  const ironBand = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.44, 0.16, 6), ironMat);
  ironBand.position.y = 0.56;
  ironBand.scale.set(1.12, 1, 0.82);
  torso.add(ironBand);

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.32, 6), darkWoodMat);
  waist.position.y = 0.0;
  torso.add(waist);

  const targetBanner = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.78, 0.09), clothMat);
  targetBanner.position.set(0, -0.28, 0.28);
  torso.add(targetBanner);

  // Critical Weakpoint Sigil on Chest (glows gold when parried/staggered!)
  const critSigilMat = new THREE.MeshBasicMaterial({
    color: 0xffdc64,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const critSigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), critSigilMat);
  critSigil.position.set(0, 0.54, 0.48);
  torso.add(critSigil);

  const critRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.46, 8), critSigilMat);
  critRing.position.set(0, 0.54, 0.50);
  torso.add(critRing);

  // Head & Wooden Practice Helm
  const head = new THREE.Group();
  head.position.set(0, 1.0, 0);
  torso.add(head);

  const headBlock = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.40, 6), woodMat);
  headBlock.position.y = 0.18;
  head.add(headBlock);

  const helmCap = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.28, 6), ironMat);
  helmCap.position.y = 0.44;
  head.add(helmCap);

  const visorBand = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.12), darkWoodMat);
  visorBand.position.set(0, 0.20, 0.20);
  head.add(visorBand);

  // Right Arm (Wooden Practice Greatsword)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(-0.58, 0.84, 0);
  torso.add(rightShoulder);

  const rPauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), ironMat);
  rightShoulder.add(rPauldron);

  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.78, 5), woodMat);
  rArm.position.y = -0.38;
  rightShoulder.add(rArm);

  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -0.76, 0.1);
  rightShoulder.add(swordPivot);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.48, 5), darkWoodMat);
  hilt.rotation.x = Math.PI / 2;
  hilt.position.z = -0.10;
  swordPivot.add(hilt);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.10, 0.11), bronzeMat);
  guard.position.z = 0.16;
  swordPivot.add(guard);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.065, 2.05), woodMat);
  blade.position.z = 1.22;
  swordPivot.add(blade);

  const bladeWrap = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.075, 0.28), ironMat);
  bladeWrap.position.z = 1.95;
  swordPivot.add(bladeWrap);

  const bladeTipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 4), woodMat);
  bladeTipMesh.rotation.x = Math.PI / 2;
  bladeTipMesh.position.z = 2.40;
  swordPivot.add(bladeTipMesh);

  // Golden Parry Telegraph Glint (same visual cue as Boss Ashval!)
  const parryGlintMat = new THREE.MeshBasicMaterial({
    color: 0xffe488,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const parryGlint = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), parryGlintMat);
  parryGlint.position.set(0, 0.14, 0.42);
  swordPivot.add(parryGlint);

  const swordBase = new THREE.Object3D();
  swordBase.position.set(0, 0, 0.24);
  swordPivot.add(swordBase);

  const swordTip = new THREE.Object3D();
  swordTip.position.set(0, 0, 2.52);
  swordPivot.add(swordTip);

  // Left Arm
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(0.58, 0.84, 0);
  torso.add(leftShoulder);

  const lPauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), ironMat);
  leftShoulder.add(lPauldron);

  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.10, 0.78, 5), woodMat);
  lArm.position.y = -0.38;
  leftShoulder.add(lArm);

  // Articulated Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.22, 0, 0);
  body.add(leftLeg);
  const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 1.28, 5), darkWoodMat);
  lLegMesh.position.y = -0.64;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.22, 0, 0);
  body.add(rightLeg);
  const rLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 1.28, 5), darkWoodMat);
  rLegMesh.position.y = -0.64;
  rightLeg.add(rLegMesh);

  enableShadows(root);
  critSigil.castShadow = false;
  critRing.castShadow = false;
  parryGlint.castShadow = false;

  return {
    root,
    body,
    torso,
    head,
    rightShoulder,
    swordPivot,
    swordBase,
    swordTip,
    leftShoulder,
    leftLeg,
    rightLeg,
    critSigil,
    critRing,
    critSigilMat,
    parryGlint,
    parryGlintMat,
    chestAnchor: critSigil,
  };
}
