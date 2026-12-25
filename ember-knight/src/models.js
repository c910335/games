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
 * Reusable Low Poly Sculpting Helpers (chiseled facets, zero runtime overhead).
 */
export function extrudeFlat(points, depth = 0.08, bevel = 0.018) {
  const shape = new THREE.Shape();
  points.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 3,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

export function makeTaperedBanner(topW, botW, height, depth = 0.055, notch = 0.18) {
  const tw = topW * 0.5;
  const bw = botW * 0.5;
  const pts =
    notch > 0
      ? [
          [-tw, 0],
          [tw, 0],
          [bw, -height],
          [bw * 0.34, -height + notch],
          [0, -height - notch * 0.32],
          [-bw * 0.34, -height + notch],
          [-bw, -height],
        ]
      : [
          [-tw, 0],
          [tw, 0],
          [bw, -height * 0.78],
          [0, -height],
          [-bw, -height * 0.78],
        ];
  return extrudeFlat(pts, depth, 0.012);
}

export function addArmoredLeg(legGroup, { legH, upperMat, greaveMat, trimMat, radius = 0.13, bootScale = 1.0 }) {
  const thighH = legH * 0.50;
  const shinH = legH * 0.48;

  const thigh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.12, radius * 0.90, thighH, 6), upperMat);
  thigh.position.y = -thighH * 0.50;
  legGroup.add(thigh);

  const knee = new THREE.Mesh(new THREE.OctahedronGeometry(radius * 1.16, 0), trimMat || greaveMat);
  knee.scale.set(0.95, 1.05, 1.12);
  knee.position.set(0, -thighH, radius * 0.32);
  legGroup.add(knee);

  const shin = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.96, radius * 0.78, shinH, 6), greaveMat);
  shin.position.y = -thighH - shinH * 0.46;
  legGroup.add(shin);

  const boot = new THREE.Mesh(
    new THREE.BoxGeometry(radius * 1.72 * bootScale, radius * 1.05 * bootScale, radius * 2.45 * bootScale),
    greaveMat
  );
  boot.position.set(0, -legH + radius * 0.45 * bootScale, radius * 0.52 * bootScale);
  legGroup.add(boot);

  const toe = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.82 * bootScale, radius * 1.15 * bootScale, 4), trimMat || greaveMat);
  toe.rotation.x = Math.PI / 2;
  toe.position.set(0, -legH + radius * 0.38 * bootScale, radius * 1.98 * bootScale);
  legGroup.add(toe);
}

export function addLayeredPauldron(
  shoulderGroup,
  { side = 1, size = 0.24, primaryMat, trimMat, armLen = 0.85, armMat, vambraceMat, spiked = false }
) {
  // Multi-tiered beveled pauldron (upper dome + swept outer lame + trim ridge)
  const mainPlate = new THREE.Mesh(new THREE.DodecahedronGeometry(size, 0), primaryMat);
  mainPlate.scale.set(1.24, 0.88, 1.08);
  shoulderGroup.add(mainPlate);

  const upperRidge = new THREE.Mesh(new THREE.BoxGeometry(size * 1.55, size * 0.28, size * 1.32), trimMat);
  upperRidge.position.set(side * size * 0.14, size * 0.46, 0);
  upperRidge.rotation.z = side * -0.26;
  shoulderGroup.add(upperRidge);

  const lowerLame = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.88, size * 1.08, size * 0.55, 6), primaryMat);
  lowerLame.position.set(side * size * 0.18, -size * 0.52, 0);
  lowerLame.rotation.z = side * 0.14;
  shoulderGroup.add(lowerLame);

  if (spiked) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(size * 0.32, size * 1.48, 4), trimMat);
    spike.position.set(side * size * 0.62, size * 0.88, 0);
    spike.rotation.z = side * -0.52;
    shoulderGroup.add(spike);
  }

  // Upper arm + elbow cop + flared armored vambrace
  const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(size * 0.46, size * 0.40, armLen * 0.52, 6), armMat);
  upperArm.position.y = -armLen * 0.28;
  shoulderGroup.add(upperArm);

  const elbow = new THREE.Mesh(new THREE.OctahedronGeometry(size * 0.48, 0), trimMat);
  elbow.position.set(0, -armLen * 0.52, -size * 0.16);
  shoulderGroup.add(elbow);

  const vambrace = new THREE.Mesh(
    new THREE.CylinderGeometry(size * 0.48, size * 0.40, armLen * 0.46, 6),
    vambraceMat || primaryMat
  );
  vambrace.position.y = -armLen * 0.74;
  shoulderGroup.add(vambrace);

  const fist = new THREE.Mesh(new THREE.DodecahedronGeometry(size * 0.42, 0), trimMat);
  fist.position.set(0, -armLen * 0.96, size * 0.06);
  shoulderGroup.add(fist);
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

  // Sculpted angular cuirass breastplate & gorget
  const breastplate = new THREE.Mesh(
    extrudeFlat(
      [
        [-0.28, 0.26],
        [0.28, 0.26],
        [0.22, -0.18],
        [0, -0.28],
        [-0.22, -0.18],
      ],
      0.10,
      0.018
    ),
    steelMat
  );
  breastplate.position.set(0, 0.36, 0.20);
  torso.add(breastplate);

  const gorget = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.14, 6), goldMat);
  gorget.position.y = 0.62;
  torso.add(gorget);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.27, 0.14, 6), leatherMat);
  belt.position.y = 0.03;
  torso.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 0.08), goldMat);
  buckle.position.set(0, 0.03, 0.23);
  torso.add(buckle);

  for (const s of [-1, 1]) {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.06), steelMat);
    tasset.position.set(s * 0.24, -0.10, 0.06);
    tasset.rotation.z = s * -0.18;
    torso.add(tasset);
  }

  const tabard = new THREE.Mesh(makeTaperedBanner(0.32, 0.24, 0.58, 0.05, 0), clothMat);
  tabard.position.set(0, 0.04, 0.25);
  tabard.rotation.x = -0.10;
  torso.add(tabard);

  // Tapered Knight Mantle Cape
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.60, -0.20);
  torso.add(capePivot);

  const capeMesh = new THREE.Mesh(makeTaperedBanner(0.54, 0.78, 0.98, 0.045, 0.14), clothMat);
  capeMesh.position.set(0, 0, -0.04);
  capeMesh.rotation.x = 0.16;
  capePivot.add(capeMesh);

  // Head & Fluted Knight Sallet Helm
  const head = new THREE.Group();
  head.position.set(0, 0.7, 0);
  torso.add(head);

  const helmBase = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), steelMat);
  helmBase.scale.set(0.92, 1.05, 1.02);
  helmBase.position.y = 0.14;
  head.add(helmBase);

  const visor = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 4), darkSteelMat);
  visor.rotation.x = Math.PI / 2;
  visor.position.set(0, 0.10, 0.17);
  head.add(visor);

  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.24), goldMat);
  browRidge.position.set(0, 0.20, 0.13);
  browRidge.rotation.x = 0.18;
  head.add(browRidge);

  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.08), visorMat);
  slit.position.set(0, 0.14, 0.23);
  head.add(slit);

  const crest = new THREE.Mesh(
    extrudeFlat(
      [
        [0, 0],
        [0.02, 0.16],
        [-0.24, 0.20],
        [-0.36, 0.04],
        [-0.12, -0.02],
      ],
      0.036,
      0.008
    ),
    goldMat
  );
  crest.rotation.y = -Math.PI / 2;
  crest.position.set(0, 0.28, 0.08);
  head.add(crest);

  // Right Arm (Layered Pauldron + Fluted Longsword)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(-0.38, 0.56, 0);
  torso.add(rightShoulder);

  addLayeredPauldron(rightShoulder, {
    side: -1,
    size: 0.17,
    primaryMat: steelMat,
    trimMat: goldMat,
    armLen: 0.52,
    armMat: darkSteelMat,
    vambraceMat: steelMat,
  });

  // Sword pivot at hand
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -0.5, 0.08);
  rightShoulder.add(swordPivot);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), goldMat);
  pommel.position.z = -0.15;
  swordPivot.add(pommel);

  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.24, 5), leatherMat);
  grip.rotation.x = Math.PI / 2;
  swordPivot.add(grip);

  // Swept medieval crossguard
  const guard = new THREE.Mesh(
    extrudeFlat(
      [
        [-0.21, 0.05],
        [-0.14, -0.02],
        [0.14, -0.02],
        [0.21, 0.05],
        [0.18, 0.08],
        [0, 0.02],
        [-0.18, 0.08],
      ],
      0.048,
      0.008
    ),
    goldMat
  );
  guard.rotation.x = Math.PI / 2;
  guard.position.z = 0.14;
  swordPivot.add(guard);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.024, 1.32), bladeMat);
  blade.position.z = 0.82;
  swordPivot.add(blade);

  const bladeFuller = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.038, 1.24), darkSteelMat);
  bladeFuller.position.z = 0.80;
  swordPivot.add(bladeFuller);

  const bladeTipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.24, 4), bladeMat);
  bladeTipMesh.rotation.x = Math.PI / 2;
  bladeTipMesh.position.z = 1.57;
  swordPivot.add(bladeTipMesh);

  // Charged Heavy Attack golden aura — sleek pointed blade sheath (no boxy club!)
  const chargeAuraMat = new THREE.MeshBasicMaterial({
    color: 0xffd15c,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const chargeAura = new THREE.Group();
  chargeAura.position.z = 0.90;
  const chargeBlade = new THREE.Mesh(
    extrudeFlat(
      [
        [-0.065, -0.70],
        [0.065, -0.70],
        [0.058, 0.56],
        [0.0, 0.86],
        [-0.058, 0.56],
      ],
      0.032,
      0.006
    ),
    chargeAuraMat
  );
  chargeBlade.rotation.x = Math.PI / 2;
  chargeAura.add(chargeBlade);
  for (const s of [-1, 1]) {
    const edgeFlare = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.28, 4), chargeAuraMat);
    edgeFlare.position.set(s * 0.08, 0, -0.15);
    edgeFlare.rotation.set(Math.PI / 2, 0, s * -0.25);
    chargeAura.add(edgeFlare);
  }
  swordPivot.add(chargeAura);

  // Anchors for dynamic sword trail
  const swordBase = new THREE.Object3D();
  swordBase.position.set(0, 0, 0.22);
  swordPivot.add(swordBase);

  const swordTip = new THREE.Object3D();
  swordTip.position.set(0, 0, 1.65);
  swordPivot.add(swordTip);

  // Left Arm (Heraldic Tapered Kite Shield + Estus Flask)
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(0.38, 0.56, 0);
  torso.add(leftShoulder);

  addLayeredPauldron(leftShoulder, {
    side: 1,
    size: 0.17,
    primaryMat: steelMat,
    trimMat: goldMat,
    armLen: 0.50,
    armMat: darkSteelMat,
    vambraceMat: steelMat,
  });

  const shieldPivot = new THREE.Group();
  shieldPivot.position.set(0.08, -0.42, 0.14);
  leftShoulder.add(shieldPivot);

  // Sculpted Pointed Medieval Kite Shield!
  const kiteOuterPts = [
    [-0.31, 0.34],
    [0, 0.40],
    [0.31, 0.34],
    [0.27, -0.06],
    [0, -0.48],
    [-0.27, -0.06],
  ];
  const kiteInnerPts = kiteOuterPts.map(([x, y]) => [x * 0.86, y * 0.88]);
  const shieldRim = new THREE.Mesh(extrudeFlat(kiteOuterPts, 0.055, 0.012), steelMat);
  shieldRim.position.set(0, -0.02, -0.01);
  shieldPivot.add(shieldRim);

  const shieldBody = new THREE.Mesh(extrudeFlat(kiteInnerPts, 0.052, 0.008), clothMat);
  shieldBody.position.set(0, -0.02, 0.015);
  shieldPivot.add(shieldBody);

  const shieldCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.03), goldMat);
  shieldCrossV.position.set(0, -0.03, 0.05);
  shieldPivot.add(shieldCrossV);

  const shieldCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.03), goldMat);
  shieldCrossH.position.set(0, 0.10, 0.05);
  shieldPivot.add(shieldCrossH);

  const shieldEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), goldMat);
  shieldEmblem.scale.set(1, 1.3, 0.4);
  shieldEmblem.position.set(0, 0.10, 0.075);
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

  // Armored Greaves, Knee Poleyns & Sabaton Boots
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.16, 0, 0);
  body.add(leftLeg);
  addArmoredLeg(leftLeg, { legH: 0.88, upperMat: darkSteelMat, greaveMat: steelMat, trimMat: goldMat, radius: 0.095 });

  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.16, 0, 0);
  body.add(rightLeg);
  addArmoredLeg(rightLeg, { legH: 0.88, upperMat: darkSteelMat, greaveMat: steelMat, trimMat: goldMat, radius: 0.095 });

  enableShadows(root);
  parryGlow.castShadow = false;
  parryGlow.receiveShadow = false;
  chargeAura.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = false;
      o.receiveShadow = false;
    }
  });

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

  // Broad armored chest + sculpted obsidian rib cuirass & hip tassets
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.38, 1.1, 6), obsidianMat);
  chest.position.y = 0.56;
  chest.scale.set(1.15, 1, 0.82);
  torso.add(chest);

  const breastplate = new THREE.Mesh(
    extrudeFlat(
      [
        [-0.46, 0.42],
        [0.46, 0.42],
        [0.36, -0.28],
        [0, -0.44],
        [-0.36, -0.28],
      ],
      0.16,
      0.025
    ),
    obsidianMat
  );
  breastplate.position.set(0, 0.62, 0.34);
  torso.add(breastplate);

  // Chest bronze gorget & angled ribs
  const chestTrim = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.62), bronzeMat);
  chestTrim.position.set(0, 0.82, 0.08);
  torso.add(chestTrim);

  for (const s of [-1, 1]) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.10), bronzeMat);
    rib.position.set(s * 0.22, 0.58, 0.44);
    rib.rotation.z = s * -0.28;
    torso.add(rib);
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.46, 0.09), obsidianMat);
    tasset.position.set(s * 0.36, -0.18, 0.14);
    tasset.rotation.z = s * -0.20;
    torso.add(tasset);
  }

  // Waist armor & belt clasp
  const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.48, 0.42, 6), darkIronMat);
  waist.position.y = -0.02;
  torso.add(waist);

  const beltClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), bronzeMat);
  beltClasp.scale.set(1.1, 0.9, 0.55);
  beltClasp.position.set(0, 0.04, 0.48);
  torso.add(beltClasp);

  const frontCloth = new THREE.Mesh(makeTaperedBanner(0.50, 0.36, 1.08, 0.07, 0.22), capeMat);
  frontCloth.position.set(0, 0.04, 0.44);
  frontCloth.rotation.x = -0.14;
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

  // Tattered Crimson Royal Mantle
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 1.04, -0.35);
  torso.add(capePivot);

  const capeMain = new THREE.Mesh(makeTaperedBanner(1.06, 1.48, 1.84, 0.065, 0.28), capeMat);
  capeMain.position.set(0, 0, -0.06);
  capeMain.rotation.x = 0.18;
  capePivot.add(capeMain);

  // Head & Sculpted Hollow Crown Greathelm
  const head = new THREE.Group();
  head.position.set(0, 1.18, 0);
  torso.add(head);

  const skullHelm = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.48, 6), obsidianMat);
  skullHelm.position.y = 0.22;
  head.add(skullHelm);

  const facePlate = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.36, 4), darkIronMat);
  facePlate.rotation.x = Math.PI / 2;
  facePlate.position.set(0, 0.16, 0.16);
  head.add(facePlate);

  const browBar = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.22), bronzeMat);
  browBar.position.set(0, 0.34, 0.18);
  head.add(browBar);

  // Glowing ember eyes
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.08), emberMat);
  eyeL.position.set(0.09, 0.24, 0.26);
  head.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = -0.09;
  head.add(eyeR);

  // Horned Crown Spikes
  const crownRing = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.27, 0.14, 6), bronzeMat);
  crownRing.position.y = 0.46;
  head.add(crownRing);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const spikeH = i === 0 || i === 3 ? 0.56 : 0.38;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, spikeH, 4), bronzeMat);
    spike.position.set(Math.sin(a) * 0.25, 0.52 + spikeH * 0.4, Math.cos(a) * 0.25);
    spike.rotation.z = -Math.sin(a) * 0.30;
    spike.rotation.x = Math.cos(a) * 0.30;
    head.add(spike);
  }

  // Right Arm (Spiked Layered Pauldron + Sculpted Hollow Greatsword)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(-0.72, 0.96, 0);
  torso.add(rightShoulder);

  addLayeredPauldron(rightShoulder, {
    side: -1,
    size: 0.31,
    primaryMat: obsidianMat,
    trimMat: bronzeMat,
    armLen: 0.95,
    armMat: darkIronMat,
    vambraceMat: obsidianMat,
    spiked: true,
  });

  // Greatsword Pivot
  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -0.9, 0.12);
  rightShoulder.add(swordPivot);

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), bronzeMat);
  pommel.position.z = -0.46;
  swordPivot.add(pommel);

  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, 0.62, 6), darkIronMat);
  hilt.rotation.x = Math.PI / 2;
  hilt.position.z = -0.14;
  swordPivot.add(hilt);

  // Swept winged bronze crossguard
  const crossguard = new THREE.Mesh(
    extrudeFlat(
      [
        [-0.54, 0.16],
        [-0.30, -0.05],
        [0.30, -0.05],
        [0.54, 0.16],
        [0.44, 0.22],
        [0, 0.04],
        [-0.44, 0.22],
      ],
      0.11,
      0.018
    ),
    bronzeMat
  );
  crossguard.rotation.x = Math.PI / 2;
  crossguard.position.z = 0.20;
  swordPivot.add(crossguard);

  // Faceted Greatsword Blade + Glowing Ember Core + Guard Ricasso
  const ricasso = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.42), bronzeMat);
  ricasso.position.z = 0.42;
  swordPivot.add(ricasso);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 2.55), bladeMat);
  blade.position.z = 1.54;
  swordPivot.add(blade);

  const bladeCore = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.095, 2.45), bladeCoreMat);
  bladeCore.position.z = 1.52;
  swordPivot.add(bladeCore);

  const bladeTipMesh = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.64, 4), bladeMat);
  bladeTipMesh.rotation.x = Math.PI / 2;
  bladeTipMesh.position.z = 3.12;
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

  // Left Arm (Spiked Layered Pauldron + Clawed Armored Gauntlet)
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(0.72, 0.96, 0);
  torso.add(leftShoulder);

  addLayeredPauldron(leftShoulder, {
    side: 1,
    size: 0.31,
    primaryMat: obsidianMat,
    trimMat: bronzeMat,
    armLen: 0.95,
    armMat: darkIronMat,
    vambraceMat: obsidianMat,
    spiked: true,
  });

  // Clawed Armored Gauntlet + Grab Telegraph Dark-Crimson Ember Aura
  const lGauntlet = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), bronzeMat);
  lGauntlet.position.set(0, -0.96, 0.06);
  lGauntlet.scale.set(1.05, 1.15, 1.15);
  leftShoulder.add(lGauntlet);
  for (const fx of [-0.09, 0, 0.09]) {
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.22, 4), obsidianMat);
    claw.rotation.x = Math.PI * 0.88;
    claw.position.set(fx, -1.10, 0.14);
    leftShoulder.add(claw);
  }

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

  // Armored Greaves, Knee Poleyns & Sabaton Boots (Ashval)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.26, 0, 0);
  body.add(leftLeg);
  addArmoredLeg(leftLeg, { legH: 1.44, upperMat: darkIronMat, greaveMat: obsidianMat, trimMat: bronzeMat, radius: 0.16 });

  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.26, 0, 0);
  body.add(rightLeg);
  addArmoredLeg(rightLeg, { legH: 1.44, upperMat: darkIronMat, greaveMat: obsidianMat, trimMat: bronzeMat, radius: 0.16 });

  // Phase 2 Visual Form: Dramatic Ember-Lord Metamorphosis — blazing Cinder Wings, Horned Flame Crown, Cracked Ember Chestplate & Giant Flame-Engulfed Greatsword!
  const phase2Visuals = new THREE.Group();
  phase2Visuals.visible = false;
  const p2FireMat = new THREE.MeshBasicMaterial({
    color: 0xff6218,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const p2CinderSolid = flatMat(0x2a0f0a, 0.45, 0.65, { emissive: 0xff4408, emissiveIntensity: 1.35 });
  const p2CrownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 6, 18), p2FireMat);
  p2CrownHalo.position.set(0, 1.56, -0.22);
  phase2Visuals.add(p2CrownHalo);
  // Sweeping Cinder-Flame Wing Blades & Volcanic Shoulder Horns
  for (const s of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.15, 5), p2CinderSolid);
    horn.position.set(s * 0.78, 1.24, -0.05);
    horn.rotation.z = s * -0.45;
    phase2Visuals.add(horn);
    for (let k = 0; k < 3; k++) {
      const wingBlade = new THREE.Mesh(new THREE.ConeGeometry(0.26 - k * 0.03, 2.55 - k * 0.32, 4), p2FireMat);
      wingBlade.position.set(s * (0.85 + k * 0.48), 1.18 - k * 0.30, -0.38 - k * 0.06);
      wingBlade.rotation.z = s * (-0.82 - k * 0.28);
      wingBlade.rotation.x = -0.18;
      phase2Visuals.add(wingBlade);
    }
  }
  const emberRibs = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), p2FireMat);
  emberRibs.scale.set(1.15, 1.35, 0.55);
  emberRibs.position.set(0, 0.58, 0.36);
  phase2Visuals.add(emberRibs);
  torso.add(phase2Visuals);

  // Ashval P2 Cinder Greatsword Enchant: razor-sharp tapered flame blade veil + licking ember tongues (zero boxy club!)
  const p2BladeFireMat = new THREE.MeshBasicMaterial({
    color: 0xff6a1a,
    transparent: true,
    opacity: 0.68,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const p2BladeAura = new THREE.Group();
  p2BladeAura.position.z = 1.80;
  const cinderSheath = new THREE.Mesh(
    extrudeFlat(
      [
        [-0.18, -1.42],
        [0.18, -1.42],
        [0.16, 1.08],
        [0.0, 1.76],
        [-0.16, 1.08],
      ],
      0.06,
      0.012
    ),
    p2BladeFireMat
  );
  cinderSheath.rotation.x = Math.PI / 2;
  p2BladeAura.add(cinderSheath);
  // 6 angled Low Poly licking ember flame tongues flaring along both cutting edges
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const tongue = new THREE.Mesh(new THREE.ConeGeometry(0.085 - k * 0.012, 0.52 - k * 0.06, 4), p2FireMat);
      tongue.position.set(s * (0.20 - k * 0.01), 0, -0.82 + k * 0.85);
      tongue.rotation.set(Math.PI / 2 - 0.14, 0, s * -0.42);
      p2BladeAura.add(tongue);
    }
  }
  p2BladeAura.visible = false;
  swordPivot.add(p2BladeAura);

  const applyArmorPhase = (phase) => {
    obsidianMat.emissive.setHex(phase >= 2 ? 0x6b1a04 : 0x000000);
    obsidianMat.emissiveIntensity = phase >= 2 ? 0.85 : 0;
    capeMat.emissive.setHex(phase >= 2 ? 0x8a2206 : 0x000000);
    capeMat.emissiveIntensity = phase >= 2 ? 0.65 : 0;
  };

  enableShadows(root);
  critSigil.castShadow = false;
  critRing.castShadow = false;
  parryGlint.castShadow = false;
  grabGlow.castShadow = false;
  grabRing.castShadow = false;
  phase2Visuals.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  p2BladeAura.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });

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
    phase2Visuals,
    p2BladeAura,
    applyArmorPhase,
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

  const targetBanner = new THREE.Mesh(makeTaperedBanner(0.42, 0.30, 0.80, 0.07, 0), clothMat);
  targetBanner.position.set(0, 0.06, 0.36);
  targetBanner.rotation.x = -0.14;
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

  const lGauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.24), ironMat);
  lGauntlet.position.y = -0.80;
  leftShoulder.add(lGauntlet);

  // Dark-Ember Unblockable Grab Telegraph Aura on Left Gauntlet (same readable cue as Boss Ashval!)
  const grabGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff2a6d,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const grabGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), grabGlowMat);
  grabGlow.position.set(0, -0.82, 0.14);
  leftShoulder.add(grabGlow);

  const grabRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.48, 10), grabGlowMat);
  grabRing.position.set(0, -0.82, 0.16);
  leftShoulder.add(grabRing);

  const grabLight = new THREE.PointLight(0xff2a6d, 0, 8, 1.8);
  grabLight.position.set(0, -0.82, 0.18);
  leftShoulder.add(grabLight);

  // Zero-intensity 2nd PointLight keeps active scene light count identical to Boss rigs -> 0 WebGL shader recompiles!
  const bladeLight = new THREE.PointLight(0xffe488, 0, 8, 1.8);
  bladeLight.position.set(0, 1.6, 0.2);
  torso.add(bladeLight);

  const grabAnchor = new THREE.Object3D();
  grabAnchor.position.set(0, -0.88, 0.24);
  leftShoulder.add(grabAnchor);

  // Articulated Wooden & Iron-Capped Legs (Training Dummy)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.22, 0, 0);
  body.add(leftLeg);
  addArmoredLeg(leftLeg, { legH: 1.28, upperMat: darkWoodMat, greaveMat: woodMat, trimMat: ironMat, radius: 0.125 });

  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.22, 0, 0);
  body.add(rightLeg);
  addArmoredLeg(rightLeg, { legH: 1.28, upperMat: darkWoodMat, greaveMat: woodMat, trimMat: ironMat, radius: 0.125 });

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
    grabGlow,
    grabRing,
    grabGlowMat,
    grabLight,
    grabAnchor,
    chestAnchor: critSigil,
  };
}

/**
 * Articulated Low Poly Boss #2: Veyra, Pale Duelist of the Moon (蒼白劍姬・薇拉)
 * Slender silver-armored fencer with sweeping pale cloak, moon-tiara half-mask,
 * long silver Estoc/Rapier (right hand) & curved Moonlit Parrying Saber (left hand).
 */
export function createBossVeyra() {
  const root = new THREE.Group();

  const paleSilverMat = flatMat(0xb8c6db, 0.34, 0.78);
  const midnightIndigoMat = flatMat(0x272e47, 0.52, 0.56);
  const cloakMat = flatMat(0xdce6f5, 0.84, 0.08);
  const trimGoldMat = flatMat(0xc9b48a, 0.32, 0.82);
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0x7be6ff,
    emissive: 0x3ec6ff,
    emissiveIntensity: 1.7,
    roughness: 0.25,
    flatShading: true,
  });
  const bladeMat = flatMat(0xe6effa, 0.22, 0.9);
  const bladeCoreMat = new THREE.MeshStandardMaterial({
    color: 0x5c7fa3,
    emissive: 0x5cd6ff,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.78,
    flatShading: true,
  });

  const body = new THREE.Group();
  body.position.y = 1.30;
  root.add(body);

  const torso = new THREE.Group();
  body.add(torso);

  // Slender sculpted silver fencer cuirass & corseted waist
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.26, 0.94, 6), paleSilverMat);
  chest.position.y = 0.48;
  chest.scale.set(1.06, 1, 0.78);
  torso.add(chest);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.22, 6), midnightIndigoMat);
  collar.position.y = 0.90;
  torso.add(collar);

  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.36, 6), midnightIndigoMat);
  sash.position.y = -0.04;
  torso.add(sash);

  // Sweeping pale-silver split skirt / tapered front drape
  const frontDrape = new THREE.Mesh(makeTaperedBanner(0.38, 0.26, 0.94, 0.055, 0), cloakMat);
  frontDrape.position.set(0, 0.02, 0.34);
  frontDrape.rotation.x = -0.16;
  torso.add(frontDrape);

  for (const s of [-1, 1]) {
    const hipLame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.36, 0.06), paleSilverMat);
    hipLame.position.set(s * 0.28, -0.14, 0.04);
    hipLame.rotation.z = s * -0.22;
    torso.add(hipLame);
  }

  // Critical Weakpoint Sigil on Chest
  const critSigilMat = new THREE.MeshBasicMaterial({
    color: 0xffdc64,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const critSigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), critSigilMat);
  critSigil.position.set(0, 0.52, 0.40);
  torso.add(critSigil);

  const critRing = new THREE.Mesh(new THREE.RingGeometry(0.30, 0.44, 8), critSigilMat);
  critRing.position.set(0, 0.52, 0.42);
  torso.add(critRing);

  // Flowing pale silver-white twin-tail duelist cloak
  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.92, -0.24);
  torso.add(capePivot);

  const capeMain = new THREE.Mesh(makeTaperedBanner(0.84, 1.28, 1.68, 0.05, 0.36), cloakMat);
  capeMain.position.set(0, 0, -0.04);
  capeMain.rotation.x = 0.22;
  capePivot.add(capeMain);

  // Head: Pale Moon-Tiara Half-Mask + Feathered Plume
  const head = new THREE.Group();
  head.position.set(0, 1.04, 0);
  torso.add(head);

  const helm = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), midnightIndigoMat);
  helm.scale.set(0.88, 1.08, 0.96);
  helm.position.y = 0.20;
  head.add(helm);

  const mask = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.26, 0.12), paleSilverMat);
  mask.position.set(0, 0.18, 0.18);
  head.add(mask);

  // Glowing icy-cyan duelist eyes
  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.036, 0.06), emberMat);
  eyeL.position.set(0.075, 0.21, 0.23);
  head.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = -0.075;
  head.add(eyeR);

  // Crescent Moon Tiara & Sweeping Silver Plume
  const tiaraL = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.42, 4), trimGoldMat);
  tiaraL.position.set(0.14, 0.46, 0.10);
  tiaraL.rotation.z = -0.35;
  head.add(tiaraL);
  const tiaraR = tiaraL.clone();
  tiaraR.position.x = -0.14;
  tiaraR.rotation.z = 0.35;
  head.add(tiaraR);

  const plume = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.72, 4), cloakMat);
  plume.position.set(0, 0.44, -0.24);
  plume.rotation.x = -1.15;
  head.add(plume);

  // Right Arm (Layered Silver Mantle + Cup-Hilt Estoc / Rapier)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(-0.52, 0.86, 0);
  torso.add(rightShoulder);

  addLayeredPauldron(rightShoulder, {
    side: -1,
    size: 0.21,
    primaryMat: paleSilverMat,
    trimMat: trimGoldMat,
    armLen: 0.80,
    armMat: midnightIndigoMat,
    vambraceMat: paleSilverMat,
  });

  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -0.78, 0.08);
  rightShoulder.add(swordPivot);

  const rapierPommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), trimGoldMat);
  rapierPommel.position.z = -0.22;
  swordPivot.add(rapierPommel);

  const rapierBasket = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 0), trimGoldMat);
  rapierBasket.scale.set(0.95, 0.95, 1.35);
  rapierBasket.position.z = 0.14;
  swordPivot.add(rapierBasket);

  const rapierQuillon = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.045, 0.06), trimGoldMat);
  rapierQuillon.position.z = 0.18;
  swordPivot.add(rapierQuillon);

  const rapierBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.034, 2.35), bladeMat);
  rapierBlade.position.z = 1.36;
  swordPivot.add(rapierBlade);

  const rapierCore = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.052, 2.22), bladeCoreMat);
  rapierCore.position.z = 1.34;
  swordPivot.add(rapierCore);

  const rapierTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.42, 4), bladeMat);
  rapierTip.rotation.x = Math.PI / 2;
  rapierTip.position.z = 2.70;
  swordPivot.add(rapierTip);

  const parryGlintMat = new THREE.MeshBasicMaterial({
    color: 0xffe488,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const parryGlint = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), parryGlintMat);
  parryGlint.position.set(0, 0.14, 0.45);
  swordPivot.add(parryGlint);

  const bladeLight = new THREE.PointLight(0x6ad9ff, 0, 10, 1.8);
  bladeLight.position.set(0, 0.1, 1.5);
  swordPivot.add(bladeLight);

  const swordBase = new THREE.Object3D();
  swordBase.position.set(0, 0, 0.24);
  swordPivot.add(swordBase);

  const swordTip = new THREE.Object3D();
  swordTip.position.set(0, 0, 2.86);
  swordPivot.add(swordTip);

  // Left Arm (Layered Silver Mantle + Curved Moonlit Parrying Saber)
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(0.52, 0.86, 0);
  torso.add(leftShoulder);

  addLayeredPauldron(leftShoulder, {
    side: 1,
    size: 0.21,
    primaryMat: paleSilverMat,
    trimMat: trimGoldMat,
    armLen: 0.80,
    armMat: midnightIndigoMat,
    vambraceMat: paleSilverMat,
  });

  const daggerPivot = new THREE.Group();
  daggerPivot.position.set(0, -0.78, 0.08);
  leftShoulder.add(daggerPivot);

  const daggerGuard = new THREE.Mesh(
    extrudeFlat(
      [
        [-0.24, 0.07],
        [-0.14, -0.02],
        [0.14, -0.02],
        [0.24, 0.07],
        [0.20, 0.10],
        [0, 0.02],
        [-0.20, 0.10],
      ],
      0.05,
      0.008
    ),
    trimGoldMat
  );
  daggerGuard.rotation.x = Math.PI / 2;
  daggerGuard.position.z = 0.12;
  daggerPivot.add(daggerGuard);

  // Swept curved crescent parrying saber blade
  const saberCurve = new THREE.Mesh(
    extrudeFlat(
      [
        [-0.04, 0.14],
        [0.05, 0.14],
        [0.11, 0.88],
        [0.08, 1.48],
        [-0.08, 1.78],
        [-0.02, 1.32],
        [-0.01, 0.72],
      ],
      0.032,
      0.006
    ),
    bladeMat
  );
  saberCurve.rotation.x = Math.PI / 2;
  daggerPivot.add(saberCurve);

  const daggerCore = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.048, 1.24), bladeCoreMat);
  daggerCore.position.set(0.03, 0, 0.86);
  daggerPivot.add(daggerCore);

  const daggerLight = new THREE.PointLight(0x9b82ff, 0, 8, 1.8);
  daggerLight.position.set(0, 0.08, 1.0);
  daggerPivot.add(daggerLight);

  const daggerBase = new THREE.Object3D();
  daggerBase.position.set(0, 0, 0.18);
  daggerPivot.add(daggerBase);

  const daggerTip = new THREE.Object3D();
  daggerTip.position.set(0, 0, 1.78);
  daggerPivot.add(daggerTip);

  // Slender Armored Silver Greaves & Fencing Boots
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.18, 0, 0);
  body.add(leftLeg);
  addArmoredLeg(leftLeg, {
    legH: 1.28,
    upperMat: midnightIndigoMat,
    greaveMat: paleSilverMat,
    trimMat: trimGoldMat,
    radius: 0.105,
    bootScale: 0.92,
  });

  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.18, 0, 0);
  body.add(rightLeg);
  addArmoredLeg(rightLeg, {
    legH: 1.28,
    upperMat: midnightIndigoMat,
    greaveMat: paleSilverMat,
    trimMat: trimGoldMat,
    radius: 0.105,
    bootScale: 0.92,
  });

  // Phase 2 Visual Form: Pale Moon Empress — Double Crescent Lunar Crown, Blooming Crystal Wing-Petals & Twin Glowing Moonlight Blades!
  const phase2Visuals = new THREE.Group();
  phase2Visuals.visible = false;
  const p2MoonMat = new THREE.MeshBasicMaterial({
    color: 0x70e0ff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const p2CrystalMat = flatMat(0xdbf6ff, 0.18, 0.85, { emissive: 0x4bc8ff, emissiveIntensity: 1.15 });
  const moonHalo = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.055, 6, 22), p2MoonMat);
  moonHalo.position.set(0, 1.38, -0.24);
  phase2Visuals.add(moonHalo);
  const innerHalo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.038, 6, 18), p2CrystalMat);
  innerHalo.position.set(0, 1.38, -0.22);
  phase2Visuals.add(innerHalo);
  for (const s of [-1, 1]) {
    for (let k = 0; k < 3; k++) {
      const petal = new THREE.Mesh(new THREE.ConeGeometry(0.28 - k * 0.04, 2.45 - k * 0.30, 4), k === 0 ? p2CrystalMat : p2MoonMat);
      petal.position.set(s * (0.85 + k * 0.45), 1.05 - k * 0.32, -0.30 - k * 0.05);
      petal.rotation.z = s * (-0.78 - k * 0.32);
      petal.rotation.x = -0.22;
      phase2Visuals.add(petal);
    }
  }
  torso.add(phase2Visuals);
  // Veyra P2 Moonlight Rapier & Crescent Saber Enchants: needle-tapered moon-veil + matching curved crescent arc!
  const p2MoonVeilMat = new THREE.MeshBasicMaterial({
    color: 0x8ce6ff,
    transparent: true,
    opacity: 0.66,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const p2BladeAura = new THREE.Group();
  p2BladeAura.position.z = 1.54;
  const rapierVeil = new THREE.Mesh(
    extrudeFlat(
      [
        [-0.085, -1.28],
        [0.085, -1.28],
        [0.055, 0.98],
        [0.0, 1.48],
        [-0.055, 0.98],
      ],
      0.036,
      0.008
    ),
    p2MoonVeilMat
  );
  rapierVeil.rotation.x = Math.PI / 2;
  p2BladeAura.add(rapierVeil);
  // Swept crystalline moonlight fins flaring cleanly from the rapier guard & mid-blade
  for (const s of [-1, 1]) {
    for (const [fz, flen] of [[-0.95, 0.42], [0.05, 0.34]]) {
      const fin = new THREE.Mesh(new THREE.ConeGeometry(0.048, flen, 4), p2MoonMat);
      fin.position.set(s * 0.10, 0, fz);
      fin.rotation.set(Math.PI / 2, 0, s * -0.34);
      p2BladeAura.add(fin);
    }
  }
  p2BladeAura.visible = false;
  swordPivot.add(p2BladeAura);

  // Offhand Crescent Parrying Saber Aura: hugs the exact sweeping crescent blade curve!
  const p2OffhandAura = new THREE.Group();
  p2OffhandAura.position.z = 0.96;
  const saberVeil = new THREE.Mesh(
    extrudeFlat(
      [
        [-0.06, -0.80],
        [0.08, -0.80],
        [0.15, -0.06],
        [0.11, 0.56],
        [-0.10, 0.92],
        [-0.03, 0.38],
        [-0.02, -0.22],
      ],
      0.036,
      0.008
    ),
    p2MoonVeilMat
  );
  saberVeil.rotation.x = Math.PI / 2;
  p2OffhandAura.add(saberVeil);
  p2OffhandAura.visible = false;
  daggerPivot.add(p2OffhandAura);

  const applyArmorPhase = (phase) => {
    paleSilverMat.emissive.setHex(phase >= 2 ? 0x1b6688 : 0x000000);
    paleSilverMat.emissiveIntensity = phase >= 2 ? 0.72 : 0;
    cloakMat.emissive.setHex(phase >= 2 ? 0x184c78 : 0x000000);
    cloakMat.emissiveIntensity = phase >= 2 ? 0.65 : 0;
  };

  enableShadows(root);
  critSigil.castShadow = false;
  critRing.castShadow = false;
  parryGlint.castShadow = false;
  phase2Visuals.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  p2BladeAura.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  p2OffhandAura.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });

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
    daggerPivot,
    daggerBase,
    daggerTip,
    leftLeg,
    rightLeg,
    bladeCoreMat,
    bladeLight,
    daggerLight,
    emberMat,
    phase2Visuals,
    p2BladeAura,
    p2OffhandAura,
    applyArmorPhase,
    armorMaterials: [paleSilverMat, midnightIndigoMat, cloakMat, trimGoldMat, emberMat, bladeMat, bladeCoreMat],
    critSigil,
    critRing,
    critSigilMat,
    parryGlint,
    parryGlintMat,
    chestAnchor: critSigil,
  };
}
