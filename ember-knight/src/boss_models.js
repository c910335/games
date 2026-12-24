import * as THREE from 'three';

function flatMat(color, roughness = 0.52, metalness = 0.38, extra = {}) {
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
 * Shared humanoid/knight articulated rig builder with customizable proportions,
 * palette, helmet style, cape, weapon style, offhand, and grab anchor.
 * Every rig always contains EXACTLY 2 PointLights (bladeLight + auxLight) so
 * switching between any of the 10 bosses never triggers WebGL shader recompilation.
 */
function buildStandardBossRig({
  bodyY = 1.46,
  chestTop = 0.56,
  chestBot = 0.36,
  chestH = 1.06,
  shoulderX = 0.70,
  armLen = 0.92,
  legH = 1.42,
  primaryColor,
  secondaryColor,
  trimColor,
  capeColor,
  eyeColor,
  bladeColor,
  bladeEmissive,
  lightColor1,
  lightColor2,
  weaponType = 'sword', // 'hammer' | 'scythe' | 'spear' | 'axe' | 'halberd' | 'eclipse' | 'twin_void'
  helmStyle = 'horned', // 'anvil' | 'hood' | 'drake' | 'frost' | 'halo' | 'void' | 'eclipse'
  hasShield = false,
  hasGrab = false,
  hasOffhandBlade = false,
  isWraith = false,
  rigScale = 1.0,
}) {
  const root = new THREE.Group();

  const primaryMat = flatMat(primaryColor, 0.44, 0.68);
  const secondaryMat = flatMat(secondaryColor, 0.56, 0.6);
  const trimMat = flatMat(trimColor, 0.34, 0.8);
  const capeMat = flatMat(capeColor, 0.86, 0.08);
  const emberMat = new THREE.MeshStandardMaterial({
    color: eyeColor,
    emissive: eyeColor,
    emissiveIntensity: 1.7,
    roughness: 0.25,
    flatShading: true,
  });
  const bladeMat = flatMat(bladeColor, 0.26, 0.88);
  const bladeCoreMat = new THREE.MeshStandardMaterial({
    color: secondaryColor,
    emissive: bladeEmissive,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.75,
    flatShading: true,
  });

  const body = new THREE.Group();
  body.position.y = bodyY;
  root.add(body);

  const torso = new THREE.Group();
  body.add(torso);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(chestTop, chestBot, chestH, 6), primaryMat);
  chest.position.y = chestH * 0.52;
  chest.scale.set(1.14, 1, 0.82);
  torso.add(chest);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(chestTop * 1.48, 0.16, chestTop * 0.96), trimMat);
  trim.position.set(0, chestH * 0.72, 0.05);
  torso.add(trim);

  if (helmStyle === 'anvil') {
    // Glowing molten furnace chest ribs & chimney stacks for Colossal Titan Brum!
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.50, 0.16), emberMat);
    grate.position.set(0, chestH * 0.48, chestTop * 0.74);
    torso.add(grate);
    for (const s of [-1, 1]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 0.85, 6), secondaryMat);
      stack.position.set(s * 0.56, chestH + 0.28, -0.22);
      stack.rotation.z = s * -0.18;
      torso.add(stack);
      const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), emberMat);
      glow.position.set(s * 0.63, chestH + 0.70, -0.22);
      torso.add(glow);
    }
  }

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(chestBot * 1.05, chestBot * 1.24, 0.4, 6), secondaryMat);
  waist.position.y = -0.02;
  torso.add(waist);

  const frontCloth = new THREE.Mesh(new THREE.BoxGeometry(chestBot * 1.2, 0.98, 0.09), capeMat);
  frontCloth.position.set(0, -0.4, chestBot * 0.82);
  torso.add(frontCloth);

  // Critical Weakpoint Sigil (mounted on HEAD for Colossal Giant Brum, CHEST for all others!)
  const critSigilMat = new THREE.MeshBasicMaterial({
    color: 0xffdc64,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const critSigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), critSigilMat);
  const critRing = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.5, 8), critSigilMat);
  if (helmStyle !== 'anvil') {
    critSigil.position.set(0, chestH * 0.50, chestTop * 0.95);
    torso.add(critSigil);
    critRing.position.set(0, chestH * 0.50, chestTop * 0.97);
    torso.add(critRing);
  }

  // Cape / Wings
  const capePivot = new THREE.Group();
  capePivot.position.set(0, chestH * 0.94, -chestTop * 0.62);
  torso.add(capePivot);

  const capeMain = new THREE.Mesh(new THREE.BoxGeometry(chestTop * 1.85, 1.72, 0.08), capeMat);
  capeMain.position.set(0, -0.84, -0.14);
  capeMain.rotation.x = 0.18;
  capePivot.add(capeMain);

  // Articulated Flapping Wings for Winged Bosses (#5 Kaelvos Drake Wings / #8 Aurelia Seraph Wings)
  let leftWing = null;
  let rightWing = null;
  if (helmStyle === 'drake' || helmStyle === 'halo') {
    const isSeraph = helmStyle === 'halo';
    const wingPrimaryMat = isSeraph ? capeMat : trimMat;
    const wingAccentMat = isSeraph ? emberMat : primaryMat;

    const buildWing = (side) => {
      const wp = new THREE.Group();
      wp.position.set(side * 0.34, chestH * 0.86, -chestTop * 0.64);
      const spar = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.14, 0.10), wingAccentMat);
      spar.position.set(side * 0.78, 0.28, -0.10);
      spar.rotation.z = side * 0.32;
      wp.add(spar);
      // 3 dramatic sweeping low-poly wing blades / seraph pinions
      for (let f = 0; f < 3; f++) {
        const len = 1.95 - f * 0.28;
        const feather = new THREE.Mesh(new THREE.ConeGeometry(0.26 - f * 0.03, len, 4), f === 0 ? wingPrimaryMat : wingAccentMat);
        feather.position.set(side * (0.68 + f * 0.44), 0.18 - f * 0.30, -0.16 - f * 0.04);
        feather.rotation.z = side * (-0.98 - f * 0.24);
        feather.rotation.x = -0.18;
        wp.add(feather);
      }
      torso.add(wp);
      return wp;
    };
    leftWing = buildWing(1);
    rightWing = buildWing(-1);
  }

  // Head & Distinct Helm
  const head = new THREE.Group();
  head.position.set(0, chestH + 0.08, 0);
  torso.add(head);

  const helmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.46, 6), primaryMat);
  helmMesh.position.y = 0.22;
  head.add(helmMesh);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.08), emberMat);
  eyeL.position.set(0.09, 0.24, 0.24);
  head.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = -0.09;
  head.add(eyeR);

  const p1OnlyVisuals = new THREE.Group();
  head.add(p1OnlyVisuals);

  if (helmStyle === 'anvil') {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.42), trimMat);
    brow.position.set(0, 0.48, 0.02);
    head.add(brow);
    // Mount Critical Weakpoint Sigil right on Brum's Anvil Helmet/Forehead for Colossal Headshot Riposte!
    critSigil.position.set(0, 0.34, 0.32);
    head.add(critSigil);
    critRing.position.set(0, 0.34, 0.35);
    head.add(critRing);
  } else if (helmStyle === 'hood') {
    // Hood shatters off in Phase 2 to reveal Malkai's Horned Spectral Reaper Skull!
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.72, 5), capeMat);
    hood.position.set(0, 0.42, -0.08);
    hood.rotation.x = -0.22;
    p1OnlyVisuals.add(hood);
  } else if (helmStyle === 'drake') {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.85, 4), trimMat);
    crest.position.set(0, 0.56, -0.06);
    crest.rotation.x = -0.35;
    head.add(crest);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.58, 4), trimMat);
      horn.position.set(s * 0.28, 0.52, -0.06);
      horn.rotation.z = s * -0.58;
      head.add(horn);
    }
  } else if (helmStyle === 'frost') {
    for (let i = 0; i < 5; i++) {
      const a = ((i - 2) / 2) * 0.9;
      const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.55 + (2 - Math.abs(i - 2)) * 0.14, 4), bladeCoreMat);
      crystal.position.set(Math.sin(a) * 0.24, 0.58, Math.cos(a) * 0.16);
      crystal.rotation.z = -Math.sin(a) * 0.35;
      head.add(crystal);
    }
  } else if (helmStyle === 'halo') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.055, 6, 16), emberMat);
    halo.position.set(0, 0.44, -0.14);
    head.add(halo);
  } else if (helmStyle === 'void') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.40, 0.62, 5), secondaryMat);
    hood.position.set(0, 0.42, -0.06);
    hood.rotation.x = -0.26;
    head.add(hood);
  } else if (helmStyle === 'eclipse') {
    // Iconic burning Black-Sun Eclipse Halo behind crown!
    const darkSun = new THREE.Mesh(new THREE.CircleGeometry(0.54, 16), flatMat(0x09080c, 0.9, 0.1, { side: THREE.DoubleSide }));
    darkSun.position.set(0, 0.56, -0.24);
    head.add(darkSun);
    const corona = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.08, 6, 18), emberMat);
    corona.position.set(0, 0.56, -0.22);
    head.add(corona);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.42, 4), trimMat);
      sp.position.set(Math.sin(a) * 0.24, 0.56, Math.cos(a) * 0.24);
      head.add(sp);
    }
  }

  // Right Arm + Bespoke Weapon
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(-shoulderX, chestH * 0.88, 0);
  torso.add(rightShoulder);

  const rPauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.30, 0), primaryMat);
  rPauldron.scale.set(1.2, 0.95, 1.05);
  rightShoulder.add(rPauldron);

  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, armLen, 5), secondaryMat);
  rArm.position.y = -armLen * 0.48;
  rightShoulder.add(rArm);

  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -armLen * 0.94, 0.12);
  rightShoulder.add(swordPivot);

  let tipZ = 3.25;
  let baseZ = 0.35;

  if (weaponType === 'hammer') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 2.8, 6), secondaryMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 1.2;
    swordPivot.add(shaft);
    const headBlock = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 1.15), primaryMat);
    headBlock.position.z = 2.65;
    swordPivot.add(headBlock);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.28, 0.82), bladeCoreMat);
    core.position.z = 2.65;
    swordPivot.add(core);
    tipZ = 3.30;
    baseZ = 0.55;
  } else if (weaponType === 'scythe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3.2, 6), secondaryMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 1.4;
    swordPivot.add(shaft);
    const crescent = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.08, 0.42), bladeMat);
    crescent.position.set(0.68, 0, 2.86);
    crescent.rotation.y = -0.32;
    swordPivot.add(crescent);
    const edge = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 0.16), bladeCoreMat);
    edge.position.set(0.64, 0, 2.74);
    edge.rotation.y = -0.32;
    swordPivot.add(edge);
    tipZ = 3.35;
    baseZ = 0.8;
  } else if (weaponType === 'spear' || weaponType === 'halberd') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 2.7, 6), trimMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 1.15;
    swordPivot.add(shaft);
    const spearHead = new THREE.Mesh(new THREE.ConeGeometry(0.20, 1.15, 4), bladeMat);
    spearHead.rotation.x = Math.PI / 2;
    spearHead.position.z = 2.95;
    swordPivot.add(spearHead);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.10, 1.1), bladeCoreMat);
    core.position.z = 2.55;
    swordPivot.add(core);
    if (weaponType === 'halberd') {
      const axeWing = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.58), bladeMat);
      axeWing.position.set(0.32, 0, 2.45);
      swordPivot.add(axeWing);
    } else {
      const crossProng = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.12), trimMat);
      crossProng.position.z = 2.38;
      swordPivot.add(crossProng);
    }
    tipZ = 3.55;
    baseZ = 0.30;
  } else if (weaponType === 'axe') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 6), secondaryMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 1.15;
    swordPivot.add(shaft);
    const axeBlade = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.09, 0.88), bladeMat);
    axeBlade.position.z = 2.45;
    swordPivot.add(axeBlade);
    const iceEdge = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.11, 0.34), bladeCoreMat);
    iceEdge.position.z = 2.68;
    swordPivot.add(iceEdge);
    tipZ = 3.05;
    baseZ = 0.8;
  } else if (weaponType === 'twin_void') {
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.45, 5), trimMat);
    hilt.rotation.x = Math.PI / 2;
    swordPivot.add(hilt);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.045, 2.15), bladeMat);
    blade.position.z = 1.28;
    swordPivot.add(blade);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 2.05), bladeCoreMat);
    core.position.z = 1.26;
    swordPivot.add(core);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.45, 4), bladeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 2.55;
    swordPivot.add(tip);
    tipZ = 2.75;
    baseZ = 0.28;
  } else {
    // Eclipse Coiled Greatsword (Solaris)
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.62, 5), secondaryMat);
    hilt.rotation.x = Math.PI / 2;
    hilt.position.z = -0.14;
    swordPivot.add(hilt);
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.14), trimMat);
    guard.position.z = 0.2;
    swordPivot.add(guard);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 2.6), bladeMat);
    blade.position.z = 1.56;
    swordPivot.add(blade);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.095, 2.52), bladeCoreMat);
    core.position.z = 1.54;
    swordPivot.add(core);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.64, 4), bladeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 3.16;
    swordPivot.add(tip);
    tipZ = 3.45;
  }

  const parryGlintMat = new THREE.MeshBasicMaterial({
    color: 0xffe488,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const parryGlint = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), parryGlintMat);
  parryGlint.position.set(0, 0.16, 0.55);
  swordPivot.add(parryGlint);

  // Light #1 (always attached)
  const bladeLight = new THREE.PointLight(lightColor1, 0, 11, 1.8);
  bladeLight.position.set(0, 0.1, tipZ * 0.58);
  swordPivot.add(bladeLight);

  const swordBase = new THREE.Object3D();
  swordBase.position.set(0, 0, baseZ);
  swordPivot.add(swordBase);

  const swordTip = new THREE.Object3D();
  swordTip.position.set(0, 0, tipZ);
  swordPivot.add(swordTip);

  // Left Arm + Optional Shield / Offhand Blade / Grab Anchor
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(shoulderX, chestH * 0.88, 0);
  torso.add(leftShoulder);

  const lPauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.30, 0), primaryMat);
  lPauldron.scale.set(1.2, 0.95, 1.05);
  leftShoulder.add(lPauldron);

  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, armLen, 5), secondaryMat);
  lArm.position.y = -armLen * 0.48;
  leftShoulder.add(lArm);

  let shieldPivot = null;
  if (hasShield) {
    shieldPivot = new THREE.Group();
    shieldPivot.position.set(0.14, -armLen * 0.72, 0.22);
    leftShoulder.add(shieldPivot);
    const shieldWall = new THREE.Mesh(new THREE.BoxGeometry(1.05, 1.65, 0.14), primaryMat);
    shieldPivot.add(shieldWall);
    const shieldRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), bladeCoreMat);
    shieldRune.scale.set(1, 1.6, 0.35);
    shieldRune.position.z = 0.10;
    shieldPivot.add(shieldRune);
  }

  let daggerPivot = null;
  let daggerBase = null;
  let daggerTip = null;
  if (hasOffhandBlade) {
    daggerPivot = new THREE.Group();
    daggerPivot.position.set(0, -armLen * 0.94, 0.1);
    leftShoulder.add(daggerPivot);
    const offBlade = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 1.7), bladeMat);
    offBlade.position.z = 0.96;
    daggerPivot.add(offBlade);
    const offCore = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 1.6), bladeCoreMat);
    offCore.position.z = 0.96;
    daggerPivot.add(offCore);
    daggerBase = new THREE.Object3D();
    daggerBase.position.set(0, 0, 0.2);
    daggerPivot.add(daggerBase);
    daggerTip = new THREE.Object3D();
    daggerTip.position.set(0, 0, 1.9);
    daggerPivot.add(daggerTip);
  }

  // Light #2 + Optional Grab Glow/Anchor (always 2 lights total per boss!)
  // Mounted right on the curved Scythe Hook for Malkai, or left gauntlet for hand-grab Bosses!
  const grabGlowMat = new THREE.MeshBasicMaterial({
    color: lightColor2,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const isScytheHook = weaponType === 'scythe' && hasGrab;
  const grabHost = isScytheHook ? swordPivot : leftShoulder;
  const gx = isScytheHook ? 0.58 : 0;
  const gy = isScytheHook ? 0.04 : -armLen * 0.96;
  const gz = isScytheHook ? 2.75 : 0.14;

  const grabGlow = new THREE.Mesh(new THREE.OctahedronGeometry(isScytheHook ? 0.52 : 0.44, 0), grabGlowMat);
  grabGlow.position.set(gx, gy, gz);
  grabHost.add(grabGlow);

  const grabRing = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.62, 10), grabGlowMat);
  grabRing.position.set(gx, gy, gz + 0.02);
  grabHost.add(grabRing);

  const grabLight = new THREE.PointLight(lightColor2, 0, 10, 1.8);
  grabLight.position.set(gx, gy, gz + 0.04);
  grabHost.add(grabLight);

  const grabAnchor = new THREE.Object3D();
  grabAnchor.position.set(gx, isScytheHook ? 0 : -armLen * 1.02, isScytheHook ? 2.75 : 0.28);
  grabHost.add(grabAnchor);

  if (!hasGrab) {
    grabGlow.visible = false;
    grabRing.visible = false;
  }

  // Legs (or floating tattered spectral robe skirt for Wraith Boss #4 Malkai)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(chestBot * 0.68, 0, 0);
  body.add(leftLeg);
  const rightLeg = new THREE.Group();
  rightLeg.position.set(-chestBot * 0.68, 0, 0);
  body.add(rightLeg);

  if (isWraith) {
    const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.66, legH * 0.96, 6, 1, true), capeMat);
    skirt.material = capeMat.clone();
    skirt.material.side = THREE.DoubleSide;
    skirt.position.y = -legH * 0.44;
    body.add(skirt);
    const wraithTail = new THREE.Mesh(new THREE.ConeGeometry(0.44, legH * 0.72, 5), secondaryMat);
    wraithTail.position.set(0, -legH * 0.56, -0.18);
    wraithTail.rotation.x = 0.25;
    body.add(wraithTail);
  } else {
    const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, legH, 5), primaryMat);
    lLegMesh.position.y = -legH * 0.5;
    leftLeg.add(lLegMesh);
    const rLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, legH, 5), primaryMat);
    rLegMesh.position.y = -legH * 0.5;
    rightLeg.add(rLegMesh);
  }

  // Dramatic Phase 2 & Phase 3 Visual Metamorphosis (solid low-poly structures + radiant auras, ZERO extra PointLights!)
  const phase2Visuals = new THREE.Group();
  phase2Visuals.visible = false;
  const phase3Visuals = new THREE.Group();
  phase3Visuals.visible = false;

  const p2AuraMat = new THREE.MeshBasicMaterial({
    color: lightColor1,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const p2SolidMat = flatMat(trimColor, 0.30, 0.72, { emissive: lightColor1, emissiveIntensity: 1.25 });
  const p3AuraMat = new THREE.MeshBasicMaterial({
    color: helmStyle === 'drake' ? 0x52e0ff : helmStyle === 'halo' ? 0xfff4b8 : 0xff3b10,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const p3SolidMat = flatMat(
    helmStyle === 'drake' ? 0x70e8ff : helmStyle === 'halo' ? 0xfff8dc : 0xffaa28,
    0.22,
    0.82,
    { emissive: helmStyle === 'drake' ? 0x38d2ff : helmStyle === 'halo' ? 0xffe478 : 0xff4510, emissiveIntensity: 1.6 }
  );

  let p2OffhandAura = null;

  if (helmStyle === 'anvil') {
    // #3 Brum P2: Superheated Molten Lava Titan — Blazing Magma Chimneys, Cracking Furnace Shoulder Cauldrons & Glowing Core!
    for (const s of [-1, 1]) {
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.05, 5), p2AuraMat);
      plume.position.set(s * 0.65, chestH + 1.55, -0.22);
      phase2Visuals.add(plume);
      const cauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), p2SolidMat);
      cauldron.position.set(s * (shoulderX + 0.08), chestH * 0.95, 0);
      phase2Visuals.add(cauldron);
      const lavaVent = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.45), p2AuraMat);
      lavaVent.position.set(s * 0.62, chestH * 0.55, 0.24);
      phase2Visuals.add(lavaVent);
    }
    const moltenCrest = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.95, 4), p2AuraMat);
    moltenCrest.position.set(0, chestH + 0.95, 0.02);
    phase2Visuals.add(moltenCrest);
  } else if (helmStyle === 'hood') {
    // #4 Malkai P2 (Hood Shatters!): Skeletal Angel of Death — Giant Ram Horns, Tattered Bone Wings & Spectral Crown!
    const boneMat = flatMat(0xd6ede4, 0.55, 0.25, { emissive: 0x22e69b, emissiveIntensity: 0.7 });
    const skullMask = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), boneMat);
    skullMask.position.set(0, chestH + 0.30, 0.05);
    phase2Visuals.add(skullMask);
    for (const s of [-1, 1]) {
      const ramHorn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.15, 5), boneMat);
      ramHorn.position.set(s * 0.42, chestH + 0.62, -0.05);
      ramHorn.rotation.z = s * -0.75;
      ramHorn.rotation.x = -0.28;
      phase2Visuals.add(ramHorn);
      for (let k = 0; k < 4; k++) {
        const bonePinion = new THREE.Mesh(new THREE.ConeGeometry(0.18 - k * 0.02, 2.75 - k * 0.32, 4), k === 0 ? boneMat : p2AuraMat);
        bonePinion.position.set(s * (0.85 + k * 0.48), chestH * 0.98 - k * 0.28, -0.42);
        bonePinion.rotation.z = s * (-0.82 - k * 0.24);
        bonePinion.rotation.x = -0.20;
        phase2Visuals.add(bonePinion);
      }
    }
    const deathCrown = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.055, 6, 16), p2AuraMat);
    deathCrown.position.set(0, chestH + 0.68, -0.08);
    deathCrown.rotation.x = Math.PI / 2;
    phase2Visuals.add(deathCrown);
  } else if (helmStyle === 'drake') {
    // #5 Kaelvos P2: Golden Storm-Drake Awakening — Expanded Lightning Wing-Blades & Golden Dragon Crest!
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.05, 4), p2SolidMat);
      horn.position.set(s * 0.48, chestH + 0.68, -0.08);
      horn.rotation.z = s * -0.58;
      phase2Visuals.add(horn);
      for (let k = 0; k < 3; k++) {
        const arc = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.75 - k * 0.28, 4), p2AuraMat);
        arc.position.set(s * (1.05 + k * 0.58), chestH * 0.92 + 0.22 - k * 0.30, -chestTop * 0.88);
        arc.rotation.z = s * (-0.98 - k * 0.22);
        phase2Visuals.add(arc);
      }
    }
    // #5 Kaelvos P3: AZURE STORM-DRAGON GOD APOTHEOSIS — Massive Electric-Blue Dragon Wings + Ring of 6 Orbiting Lightning Spears!
    const stormHalo = new THREE.Mesh(new THREE.TorusGeometry(1.28, 0.07, 6, 22), p3AuraMat);
    stormHalo.position.set(0, chestH * 0.95, -0.55);
    phase3Visuals.add(stormHalo);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const spearRay = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.45, 4), p3SolidMat);
      spearRay.position.set(Math.cos(a) * 1.65, chestH * 0.95 + Math.sin(a) * 1.45, -0.58);
      spearRay.rotation.z = a - Math.PI / 2;
      phase3Visuals.add(spearRay);
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const megaWing = new THREE.Mesh(new THREE.ConeGeometry(0.32 - k * 0.03, 3.45 - k * 0.35, 4), k % 2 === 0 ? p3AuraMat : p3SolidMat);
        megaWing.position.set(s * (1.28 + k * 0.62), chestH * 1.15 - k * 0.35, -0.58);
        megaWing.rotation.z = s * (-0.75 - k * 0.25);
        phase3Visuals.add(megaWing);
      }
    }
  } else if (helmStyle === 'frost') {
    // #7 Eldr P2: Towering Glacial Colossus — Massive Crystal Shoulder Spires, Ice Crown & Giant Glacial Shield Bulwark!
    const glacierMat = flatMat(0xbbeeff, 0.16, 0.65, { emissive: 0x32b8ff, emissiveIntensity: 1.05 });
    for (const s of [-1, 1]) {
      for (let k = 0; k < 2; k++) {
        const iceSpike = new THREE.Mesh(new THREE.ConeGeometry(0.30 - k * 0.05, 1.85 - k * 0.35, 4), k === 0 ? glacierMat : p2AuraMat);
        iceSpike.position.set(s * (0.88 + k * 0.32), chestH + 0.45 - k * 0.18, -0.14 - k * 0.1);
        iceSpike.rotation.z = s * (-0.38 - k * 0.32);
        phase2Visuals.add(iceSpike);
      }
    }
    const frostRing = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.075, 6, 18), p2AuraMat);
    frostRing.position.set(0, chestH + 0.55, -0.22);
    phase2Visuals.add(frostRing);
    if (shieldPivot) {
      p2OffhandAura = new THREE.Group();
      const iceWall = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.15, 0.24), glacierMat);
      p2OffhandAura.add(iceWall);
      for (const s of [-1, 1]) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 4), p2AuraMat);
        sp.position.set(s * 0.55, 1.15, 0.08);
        sp.rotation.z = s * -0.25;
        p2OffhandAura.add(sp);
      }
      p2OffhandAura.visible = false;
      shieldPivot.add(p2OffhandAura);
    }
  } else if (helmStyle === 'halo') {
    // #8 Aurelia P2: Six-Winged Seraph Ascension — Solid Ivory-Gold 2nd & 3rd Wing Pairs + Expanded Halo!
    const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 6, 22), p2AuraMat);
    outerHalo.position.set(0, chestH + 0.54, -0.24);
    phase2Visuals.add(outerHalo);
    for (const s of [-1, 1]) {
      const upperWing = new THREE.Mesh(new THREE.ConeGeometry(0.38, 2.95, 4), p2SolidMat);
      upperWing.position.set(s * 1.25, chestH * 1.28, -chestTop * 0.85);
      upperWing.rotation.z = s * -0.62;
      phase2Visuals.add(upperWing);
      const lowerWing = new THREE.Mesh(new THREE.ConeGeometry(0.30, 2.35, 4), p2AuraMat);
      lowerWing.position.set(s * 1.12, chestH * 0.22, -chestTop * 0.82);
      lowerWing.rotation.z = s * -1.48;
      phase2Visuals.add(lowerWing);
    }
    // #8 Aurelia P3: GODDESS OF DAWN APOTHEOSIS — Giant 12-Ray Cathedral Sunburst Halo & Massive 5m Golden Archangel Wings!
    const roseHalo = new THREE.Mesh(new THREE.TorusGeometry(1.68, 0.085, 6, 26), p3AuraMat);
    roseHalo.position.set(0, chestH + 0.45, -0.42);
    phase3Visuals.add(roseHalo);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.12, i % 2 === 0 ? 1.35 : 0.85, 4), p3SolidMat);
      ray.position.set(Math.cos(a) * 1.98, chestH + 0.45 + Math.sin(a) * 1.98, -0.45);
      ray.rotation.z = a - Math.PI / 2;
      phase3Visuals.add(ray);
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const seraphPinion = new THREE.Mesh(new THREE.ConeGeometry(0.36, 3.6 - k * 0.35, 4), p3AuraMat);
        seraphPinion.position.set(s * (1.45 + k * 0.55), chestH * 1.25 - k * 0.45, -0.52);
        seraphPinion.rotation.z = s * (-0.65 - k * 0.32);
        phase3Visuals.add(seraphPinion);
      }
    }
  } else if (helmStyle === 'void') {
    // #9 Nox P2: Abyssal Void-Lord — Sweeping Starlight Shadow-Wings, Void Crown & Dual Blazing Void Blades!
    const starRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.055, 6, 18), p2AuraMat);
    starRing.position.set(0, chestH + 0.48, -0.20);
    phase2Visuals.add(starRing);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const vWing = new THREE.Mesh(new THREE.ConeGeometry(0.24, 2.35 - k * 0.30, 4), k === 0 ? p2SolidMat : p2AuraMat);
        vWing.position.set(s * (0.85 + k * 0.45), chestH * 0.98 - k * 0.28, -0.32);
        vWing.rotation.z = s * (-0.80 - k * 0.28);
        phase2Visuals.add(vWing);
      }
    }
    if (daggerPivot) {
      p2OffhandAura = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.10, 2.05), p2AuraMat);
      p2OffhandAura.position.z = 1.05;
      p2OffhandAura.visible = false;
      daggerPivot.add(p2OffhandAura);
    }
  } else if (helmStyle === 'eclipse') {
    // #10 Solaris P2: Eclipse Incarnate — Blazing Solar-Flare Wings & Solid Obsidian-Gold Crown!
    const megaCorona = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.09, 6, 22), p2AuraMat);
    megaCorona.position.set(0, chestH + 0.62, -0.30);
    phase2Visuals.add(megaCorona);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const flare = new THREE.Mesh(new THREE.ConeGeometry(0.32, 3.0 - k * 0.32, 4), k === 0 ? p2SolidMat : p2AuraMat);
        flare.position.set(s * (1.02 + k * 0.58), chestH * 1.02 - k * 0.30, -chestTop * 0.85);
        flare.rotation.z = s * (-0.78 - k * 0.28);
        phase2Visuals.add(flare);
      }
    }
    // #10 Solaris P3: LORD OF THE FIRST FLAME APOTHEOSIS — Colossal Floating Black-Sun Eclipse Disk (2.6m) + 16 Corona Spikes + Massive Demon-Flame Wings!
    const colossalSun = new THREE.Mesh(
      new THREE.CircleGeometry(1.25, 20),
      flatMat(0x060408, 0.95, 0.05, { side: THREE.DoubleSide })
    );
    colossalSun.position.set(0, chestH + 0.72, -0.58);
    phase3Visuals.add(colossalSun);
    const colossalRing = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.14, 6, 26), p3AuraMat);
    colossalRing.position.set(0, chestH + 0.72, -0.56);
    phase3Visuals.add(colossalRing);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, i % 2 === 0 ? 1.15 : 0.72, 4), p3SolidMat);
      spike.position.set(Math.cos(a) * 1.78, chestH + 0.72 + Math.sin(a) * 1.78, -0.55);
      spike.rotation.z = a - Math.PI / 2;
      phase3Visuals.add(spike);
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const cWing = new THREE.Mesh(new THREE.ConeGeometry(0.38 - k * 0.03, 3.85 - k * 0.35, 4), p3AuraMat);
        cWing.position.set(s * (1.35 + k * 0.65), chestH * 1.18 - k * 0.38, -0.62);
        cWing.rotation.z = s * (-0.68 - k * 0.28);
        phase3Visuals.add(cWing);
      }
    }
  }
  torso.add(phase2Visuals);
  torso.add(phase3Visuals);

  const p2BladeAura =
    weaponType === 'hammer'
      ? new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.96, 1.42), p2AuraMat)
      : weaponType === 'scythe'
      ? new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.16, 0.62), p2AuraMat)
      : new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, Math.max(2.0, tipZ - 0.35)), p2AuraMat);
  if (weaponType === 'hammer') {
    p2BladeAura.position.set(0, 0, 2.65);
  } else if (weaponType === 'scythe') {
    p2BladeAura.position.set(0.74, 0, 2.86);
    p2BladeAura.rotation.y = -0.32;
  } else {
    p2BladeAura.position.z = tipZ * 0.56;
  }
  p2BladeAura.visible = false;
  swordPivot.add(p2BladeAura);

  const applyArmorPhase = (phase) => {
    if (phase >= 3) {
      const p3Emissive = helmStyle === 'drake' ? 0x1688cc : helmStyle === 'halo' ? 0xd9a832 : 0x8a1c04;
      primaryMat.emissive.setHex(p3Emissive);
      primaryMat.emissiveIntensity = 0.48;
      capeMat.emissive.setHex(p3Emissive);
      capeMat.emissiveIntensity = 0.52;
    } else if (phase === 2) {
      const p2Emissive =
        helmStyle === 'anvil'
          ? 0xb83206
          : helmStyle === 'hood'
          ? 0x0b6b46
          : helmStyle === 'frost'
          ? 0x146699
          : helmStyle === 'void'
          ? 0x3b248a
          : helmStyle === 'halo'
          ? 0x996e14
          : helmStyle === 'drake'
          ? 0x8f620a
          : 0x6b1804;
      primaryMat.emissive.setHex(p2Emissive);
      primaryMat.emissiveIntensity = helmStyle === 'anvil' ? 0.72 : 0.36;
      capeMat.emissive.setHex(p2Emissive);
      capeMat.emissiveIntensity = 0.38;
    } else {
      primaryMat.emissive.setHex(0x000000);
      primaryMat.emissiveIntensity = 0;
      capeMat.emissive.setHex(0x000000);
      capeMat.emissiveIntensity = 0;
    }
  };

  if (rigScale !== 1.0) {
    root.scale.setScalar(rigScale);
  }

  enableShadows(root);
  critSigil.castShadow = false;
  critRing.castShadow = false;
  parryGlint.castShadow = false;
  grabGlow.castShadow = false;
  grabRing.castShadow = false;
  phase2Visuals.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  phase3Visuals.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  p2BladeAura.castShadow = false;
  if (p2OffhandAura) p2OffhandAura.traverse((o) => { if (o.isMesh) o.castShadow = false; });

  const armorMaterials = [primaryMat, secondaryMat, trimMat, capeMat, emberMat, bladeMat, bladeCoreMat];
  root.traverse((o) => {
    if (
      o.isMesh &&
      o.material &&
      !armorMaterials.includes(o.material) &&
      o.material !== critSigilMat &&
      o.material !== parryGlintMat &&
      o.material !== grabGlowMat &&
      o.material !== p2AuraMat &&
      o.material !== p3AuraMat
    ) {
      armorMaterials.push(o.material);
    }
  });

  return {
    root,
    body,
    torso,
    head,
    capePivot,
    leftWing,
    rightWing,
    rightShoulder,
    swordPivot,
    swordBase,
    swordTip,
    leftShoulder,
    shieldPivot,
    daggerPivot,
    daggerBase,
    daggerTip,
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
    p1OnlyVisuals,
    phase2Visuals,
    phase3Visuals,
    p2BladeAura,
    p2OffhandAura,
    applyArmorPhase,
    armorMaterials,
    critSigil,
    critRing,
    critSigilMat,
    parryGlint,
    parryGlintMat,
    chestAnchor: critSigil,
    baseBodyY: bodyY,
    rigScale,
  };
}

// #3 鑄鐵巨像・布隆 (Brum, The Iron Colossus) — TRUE 6.2m COLOSSAL GIANT TITAN!
export function createBossBrum() {
  return buildStandardBossRig({
    bodyY: 1.56,
    chestTop: 0.74,
    chestBot: 0.50,
    chestH: 1.18,
    shoulderX: 0.90,
    armLen: 1.0,
    legH: 1.50,
    primaryColor: 0x4b4340,
    secondaryColor: 0x2b2624,
    trimColor: 0xa66f38,
    capeColor: 0x5c2b1e,
    eyeColor: 0xff6214,
    bladeColor: 0x5a504d,
    bladeEmissive: 0xff520a,
    lightColor1: 0xff5a14,
    lightColor2: 0xff7b28,
    weaponType: 'hammer',
    helmStyle: 'anvil',
    rigScale: 2.15,
  });
}

// #4 墓穴死神・莫爾凱 (Malkai, Crypt Reaper) — Floating Spectral Wraith!
export function createBossMalkai() {
  return buildStandardBossRig({
    bodyY: 1.62,
    chestTop: 0.48,
    chestBot: 0.30,
    chestH: 1.08,
    shoulderX: 0.64,
    armLen: 0.94,
    legH: 1.40,
    primaryColor: 0x243330,
    secondaryColor: 0x161f1e,
    trimColor: 0x628f7f,
    capeColor: 0x192b28,
    eyeColor: 0x42ffb8,
    bladeColor: 0x99b8ad,
    bladeEmissive: 0x22e69b,
    lightColor1: 0x2cf2a5,
    lightColor2: 0xff2e6b,
    weaponType: 'scythe',
    helmStyle: 'hood',
    hasGrab: true,
    isWraith: true,
  });
}

// #5 雷霆龍騎・凱爾沃斯 (Kaelvos, Storm Dragoon)
export function createBossKaelvos() {
  return buildStandardBossRig({
    bodyY: 1.44,
    chestTop: 0.54,
    chestBot: 0.36,
    chestH: 1.06,
    shoulderX: 0.68,
    armLen: 0.92,
    legH: 1.40,
    primaryColor: 0x5c4f32,
    secondaryColor: 0x2d2922,
    trimColor: 0xdfb24e,
    capeColor: 0x8a2424,
    eyeColor: 0xffe46b,
    bladeColor: 0xdccca0,
    bladeEmissive: 0xffd23f,
    lightColor1: 0xffdc55,
    lightColor2: 0x70c8ff,
    weaponType: 'spear',
    helmStyle: 'drake',
  });
}

// #6 血月狂獸・馬爾格拉斯 (Malgrath, Bloodmoon Stalker) — Feral Beast Rig!
export function createBossMalgrath() {
  const root = new THREE.Group();

  const furMat = flatMat(0x2a1b20, 0.92, 0.06);
  const darkBoneMat = flatMat(0x4b3b3c, 0.72, 0.22);
  const clawMat = flatMat(0xb8a39b, 0.35, 0.65);
  const bloodMat = flatMat(0x7c1520, 0.68, 0.16);
  const emberMat = new THREE.MeshStandardMaterial({
    color: 0xff2238,
    emissive: 0xff162c,
    emissiveIntensity: 2.0,
    roughness: 0.2,
    flatShading: true,
  });
  const bladeCoreMat = new THREE.MeshStandardMaterial({
    color: 0x5c1119,
    emissive: 0xff1e38,
    emissiveIntensity: 0.45,
    roughness: 0.3,
    flatShading: true,
  });

  const body = new THREE.Group();
  body.position.y = 1.24;
  root.add(body);

  const torso = new THREE.Group();
  body.add(torso);

  // Hunched muscular lupine chest + jagged back spines
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.38, 1.05, 6), furMat);
  chest.position.set(0, 0.50, 0.14);
  chest.rotation.x = 0.28;
  chest.scale.set(1.16, 1, 0.94);
  torso.add(chest);

  for (let i = 0; i < 4; i++) {
    const spine = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52 - i * 0.06, 4), darkBoneMat);
    spine.position.set(0, 0.92 - i * 0.22, -0.26 - i * 0.06);
    spine.rotation.x = -0.82;
    torso.add(spine);
  }

  const critSigilMat = new THREE.MeshBasicMaterial({
    color: 0xffdc64,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const critSigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), critSigilMat);
  critSigil.position.set(0, 0.46, 0.68);
  torso.add(critSigil);

  const critRing = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.50, 8), critSigilMat);
  critRing.position.set(0, 0.46, 0.70);
  torso.add(critRing);

  const capePivot = new THREE.Group();
  capePivot.position.set(0, 0.12, -0.35);
  torso.add(capePivot);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 1.35, 5), furMat);
  tail.position.set(0, -0.35, -0.52);
  tail.rotation.x = -1.1;
  capePivot.add(tail);

  // Wolf-beast snarling skull head
  const head = new THREE.Group();
  head.position.set(0, 0.96, 0.34);
  torso.add(head);

  const skull = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), furMat);
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.64, 5), darkBoneMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.set(0, 0.04, 0.38);
  head.add(snout);

  // Articulated Lower Wolf Jaw + Gleaming Fangs for Savage Bite-Maul Grab!
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, -0.09, 0.14);
  head.add(jawPivot);
  const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.52), darkBoneMat);
  lowerJaw.position.set(0, -0.04, 0.24);
  jawPivot.add(lowerJaw);
  for (const s of [-1, 1]) {
    const uFang = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 4), clawMat);
    uFang.rotation.x = Math.PI;
    uFang.position.set(s * 0.10, -0.08, 0.46);
    head.add(uFang);
    const lFang = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.16, 4), clawMat);
    lFang.position.set(s * 0.09, 0.05, 0.42);
    jawPivot.add(lFang);
  }

  for (const s of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.44, 4), furMat);
    ear.position.set(s * 0.22, 0.34, -0.05);
    ear.rotation.z = s * -0.25;
    head.add(ear);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.05, 0.08), emberMat);
    eye.position.set(s * 0.13, 0.10, 0.28);
    head.add(eye);
  }

  // Right Clawed Forearm (acts as swordPivot for unified blade-segment claw sweeps!)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(-0.74, 0.80, 0.12);
  torso.add(rightShoulder);

  const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 1.05, 5), furMat);
  rArm.position.y = -0.50;
  rightShoulder.add(rArm);

  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -0.96, 0.14);
  rightShoulder.add(swordPivot);

  for (let i = -1; i <= 1; i++) {
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.35, 4), clawMat);
    claw.rotation.x = Math.PI / 2;
    claw.position.set(i * 0.16, 0, 0.68);
    swordPivot.add(claw);
  }
  const rBloodGlow = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.15), bladeCoreMat);
  rBloodGlow.position.z = 0.64;
  swordPivot.add(rBloodGlow);

  const parryGlintMat = new THREE.MeshBasicMaterial({
    color: 0xffe488,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const parryGlint = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), parryGlintMat);
  parryGlint.position.set(0, 0.16, 0.45);
  swordPivot.add(parryGlint);

  const bladeLight = new THREE.PointLight(0xff2440, 0, 11, 1.8);
  bladeLight.position.set(0, 0.1, 0.8);
  swordPivot.add(bladeLight);

  const swordBase = new THREE.Object3D();
  swordBase.position.set(0, 0, 0.15);
  swordPivot.add(swordBase);

  const swordTip = new THREE.Object3D();
  swordTip.position.set(0, 0, 1.85);
  swordPivot.add(swordTip);

  // Left Clawed Forearm (acts as daggerPivot + feral grab claw!)
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(0.74, 0.80, 0.12);
  torso.add(leftShoulder);

  const lArm = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 1.05, 5), furMat);
  lArm.position.y = -0.50;
  leftShoulder.add(lArm);

  const daggerPivot = new THREE.Group();
  daggerPivot.position.set(0, -0.96, 0.14);
  leftShoulder.add(daggerPivot);

  for (let i = -1; i <= 1; i++) {
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.08, 1.35, 4), clawMat);
    claw.rotation.x = Math.PI / 2;
    claw.position.set(i * 0.16, 0, 0.68);
    daggerPivot.add(claw);
  }
  const daggerBase = new THREE.Object3D();
  daggerBase.position.set(0, 0, 0.15);
  daggerPivot.add(daggerBase);
  const daggerTip = new THREE.Object3D();
  daggerTip.position.set(0, 0, 1.85);
  daggerPivot.add(daggerTip);

  const grabGlowMat = new THREE.MeshBasicMaterial({
    color: 0xff2255,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const grabGlow = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), grabGlowMat);
  grabGlow.position.set(0, -1.0, 0.22);
  leftShoulder.add(grabGlow);

  const grabRing = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.58, 10), grabGlowMat);
  grabRing.position.set(0, -1.0, 0.24);
  leftShoulder.add(grabRing);

  const grabLight = new THREE.PointLight(0xff2244, 0, 9, 1.8);
  grabLight.position.set(0, -1.0, 0.24);
  leftShoulder.add(grabLight);

  const grabAnchor = new THREE.Object3D();
  grabAnchor.position.set(0, -1.05, 0.34);
  leftShoulder.add(grabAnchor);

  // Hind Beast Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.30, 0, -0.10);
  body.add(leftLeg);
  const lLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 1.24, 5), furMat);
  lLegMesh.position.y = -0.62;
  leftLeg.add(lLegMesh);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.30, 0, -0.10);
  body.add(rightLeg);
  const rLegMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 1.24, 5), furMat);
  rLegMesh.position.y = -0.62;
  rightLeg.add(rLegMesh);

  // #6 Malgrath Phase 2 TRUE GIANT BLOOD-BEAST METAMORPHOSIS (grows 1.08x -> 1.82x colossal ~5.0m monster!)
  const phase2Visuals = new THREE.Group();
  phase2Visuals.visible = false;
  const p2BloodMat = new THREE.MeshBasicMaterial({
    color: 0xff1e38,
    transparent: true,
    opacity: 0.90,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beastBoneMat = flatMat(0xd6c6be, 0.58, 0.22, { emissive: 0x6b0b18, emissiveIntensity: 0.55 });
  const beastManeMat = flatMat(0x1b090e, 0.92, 0.08, { emissive: 0x5c0814, emissiveIntensity: 0.65 });

  // Hulking monstrous shoulder-hunch & jagged wolf-mane ruff
  const beastHunch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.74, 0), beastManeMat);
  beastHunch.scale.set(1.28, 0.95, 1.08);
  beastHunch.position.set(0, 0.86, 0.02);
  phase2Visuals.add(beastHunch);

  for (let i = 0; i < 6; i++) {
    const a = ((i - 2.5) / 2.5) * 1.15;
    const maneSpike = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.18, 4), i % 2 === 0 ? beastManeMat : p2BloodMat);
    maneSpike.position.set(Math.sin(a) * 0.78, 1.06, -0.05 - Math.abs(a) * 0.16);
    maneSpike.rotation.z = -a * 0.72;
    maneSpike.rotation.x = -0.35;
    phase2Visuals.add(maneSpike);
  }
  for (let i = 0; i < 5; i++) {
    const bSpine = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.32 - i * 0.12, 4), i % 2 === 0 ? beastBoneMat : p2BloodMat);
    bSpine.position.set(0, 1.32 - i * 0.24, -0.36 - i * 0.09);
    bSpine.rotation.x = -0.85;
    phase2Visuals.add(bSpine);
  }
  for (const s of [-1, 1]) {
    for (let r = 0; r < 3; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.11, 0.14), beastBoneMat);
      rib.position.set(s * 0.42, 0.72 - r * 0.20, 0.44);
      rib.rotation.y = s * -0.42;
      rib.rotation.z = s * -0.18;
      phase2Visuals.add(rib);
    }
  }
  const p2HeadHorns = new THREE.Group();
  for (const s of [-1, 1]) {
    const antler1 = new THREE.Mesh(new THREE.ConeGeometry(0.13, 1.18, 5), beastBoneMat);
    antler1.position.set(s * 0.34, 0.62, -0.08);
    antler1.rotation.z = s * -0.58;
    antler1.rotation.x = -0.32;
    p2HeadHorns.add(antler1);
    const antler2 = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.72, 4), p2BloodMat);
    antler2.position.set(s * 0.68, 0.88, -0.18);
    antler2.rotation.z = s * -0.22;
    p2HeadHorns.add(antler2);
  }
  p2HeadHorns.visible = false;
  head.add(p2HeadHorns);

  const bloodHalo = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.075, 6, 18), p2BloodMat);
  bloodHalo.position.set(0, 1.32, -0.22);
  phase2Visuals.add(bloodHalo);
  torso.add(phase2Visuals);

  const buildMegaClaws = () => {
    const g = new THREE.Group();
    for (let i = -1; i <= 1; i++) {
      const mc = new THREE.Mesh(new THREE.ConeGeometry(0.11, 1.85, 4), p2BloodMat);
      mc.rotation.x = Math.PI / 2;
      mc.position.set(i * 0.22, 0, 0.96);
      g.add(mc);
    }
    g.visible = false;
    return g;
  };
  const p2BladeAura = buildMegaClaws();
  swordPivot.add(p2BladeAura);
  const p2OffhandAura = buildMegaClaws();
  daggerPivot.add(p2OffhandAura);

  const applyArmorPhase = (phase) => {
    const isBeast = phase >= 2;
    p2HeadHorns.visible = isBeast;
    furMat.color.setHex(isBeast ? 0x16090d : 0x2a1b20);
    furMat.emissive.setHex(isBeast ? 0x5c0816 : 0x000000);
    furMat.emissiveIntensity = isBeast ? 0.72 : 0;
    darkBoneMat.emissive.setHex(isBeast ? 0x8a1024 : 0x000000);
    darkBoneMat.emissiveIntensity = isBeast ? 0.65 : 0;
  };

  root.scale.setScalar(1.08);

  enableShadows(root);
  critSigil.castShadow = false;
  critRing.castShadow = false;
  parryGlint.castShadow = false;
  grabGlow.castShadow = false;
  grabRing.castShadow = false;
  phase2Visuals.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  p2HeadHorns.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  p2BladeAura.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  p2OffhandAura.traverse((o) => { if (o.isMesh) o.castShadow = false; });

  return {
    root,
    body,
    torso,
    head,
    jawPivot,
    capePivot,
    rightShoulder,
    swordPivot,
    swordBase,
    swordTip,
    leftShoulder,
    daggerPivot,
    daggerBase,
    daggerTip,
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
    p2OffhandAura,
    applyArmorPhase,
    armorMaterials: [furMat, darkBoneMat, clawMat, bloodMat, emberMat, bladeCoreMat],
    critSigil,
    critRing,
    critSigilMat,
    parryGlint,
    parryGlintMat,
    chestAnchor: critSigil,
    baseBodyY: 1.24,
    rigScale: 1.08,
  };
}

// #7 霜冠守望・艾爾德 (Eldr, Frostbound Warden) — Greataxe + Glacial Tower Shield!
export function createBossEldr() {
  return buildStandardBossRig({
    bodyY: 1.48,
    chestTop: 0.62,
    chestBot: 0.42,
    chestH: 1.12,
    shoulderX: 0.76,
    armLen: 0.94,
    legH: 1.44,
    primaryColor: 0x5c7288,
    secondaryColor: 0x2e3b4c,
    trimColor: 0xb6dcff,
    capeColor: 0x263954,
    eyeColor: 0x76e8ff,
    bladeColor: 0xc8e4f7,
    bladeEmissive: 0x45ccff,
    lightColor1: 0x54d4ff,
    lightColor2: 0x8ce8ff,
    weaponType: 'axe',
    helmStyle: 'frost',
    hasShield: true,
  });
}

// #8 聖光審判官・奧蕾莉亞 (Aurelia, Dawn Inquisitor) — Radiant Halo & Sacred Halberd!
export function createBossAurelia() {
  return buildStandardBossRig({
    bodyY: 1.46,
    chestTop: 0.50,
    chestBot: 0.32,
    chestH: 1.08,
    shoulderX: 0.64,
    armLen: 0.90,
    legH: 1.42,
    primaryColor: 0xe6dec8,
    secondaryColor: 0x8a7554,
    trimColor: 0xffd166,
    capeColor: 0xf7f0dd,
    eyeColor: 0xffe484,
    bladeColor: 0xfff5d6,
    bladeEmissive: 0xffc845,
    lightColor1: 0xffd460,
    lightColor2: 0xffe999,
    weaponType: 'halberd',
    helmStyle: 'halo',
  });
}

// #9 深淵雙子・諾克斯與露娜 (Nox & Luna, Abyssal Twins) — True 1v2 Twin Rigs!
export function createBossNoxLuna() {
  // Primary melee twin: Nox (uses 1 bladeLight + 1 auxLight = 2 lights total across the twin pair!)
  const nox = buildStandardBossRig({
    bodyY: 1.38,
    chestTop: 0.46,
    chestBot: 0.30,
    chestH: 1.00,
    shoulderX: 0.60,
    armLen: 0.86,
    legH: 1.34,
    primaryColor: 0x23243b,
    secondaryColor: 0x141526,
    trimColor: 0x7d8cff,
    capeColor: 0x1b1d36,
    eyeColor: 0x8ea4ff,
    bladeColor: 0x9ca6d9,
    bladeEmissive: 0x6274ff,
    lightColor1: 0x6c80ff,
    lightColor2: 0xb280ff,
    weaponType: 'twin_void',
    helmStyle: 'void',
    hasOffhandBlade: true,
  });

  // Secondary astral mage twin: Luna (no extra PointLights so total light count stays strictly 2!)
  const lunaRoot = new THREE.Group();
  const robeMat = flatMat(0x2d244d, 0.82, 0.16);
  const silverMat = flatMat(0xcbd6f5, 0.32, 0.78);
  const astralEyeMat = new THREE.MeshStandardMaterial({
    color: 0xd09cff,
    emissive: 0xb366ff,
    emissiveIntensity: 1.85,
    roughness: 0.2,
    flatShading: true,
  });

  const lBody = new THREE.Group();
  lBody.position.y = 1.60;
  lunaRoot.add(lBody);

  const lDress = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.75, 6), robeMat);
  lDress.position.y = -0.25;
  lBody.add(lDress);

  const lTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.72, 6), silverMat);
  lTorso.position.y = 0.56;
  lBody.add(lTorso);

  const lHead = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), silverMat);
  lHead.position.y = 1.14;
  lBody.add(lHead);

  const lHalo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.045, 6, 14), astralEyeMat);
  lHalo.position.set(0, 1.18, -0.14);
  lBody.add(lHalo);

  const lStaffPivot = new THREE.Group();
  lStaffPivot.position.set(-0.56, 0.78, 0.12);
  lBody.add(lStaffPivot);

  const lStaffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), silverMat);
  lStaffShaft.position.y = 0.25;
  lStaffPivot.add(lStaffShaft);

  const lOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), astralEyeMat);
  lOrb.position.y = 1.42;
  lStaffPivot.add(lOrb);

  const lChestAnchor = new THREE.Object3D();
  lChestAnchor.position.set(0, 0.65, 0.32);
  lBody.add(lChestAnchor);

  // Luna Phase 2 Constellation Astrolabe — Triple Intersecting Rotating Astral Rings!
  const lPhase2Ring = new THREE.Group();
  const lAstroMat = new THREE.MeshBasicMaterial({
    color: 0xd09cff,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const lRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 20), lAstroMat);
  lRing1.position.set(0, 1.18, -0.18);
  lPhase2Ring.add(lRing1);
  const lRing2 = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.045, 6, 20), lAstroMat);
  lRing2.position.set(0, 1.05, -0.18);
  lRing2.rotation.x = Math.PI * 0.35;
  lRing2.rotation.y = Math.PI * 0.2;
  lPhase2Ring.add(lRing2);
  const lRing3 = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.045, 6, 20), lAstroMat);
  lRing3.position.set(0, 1.05, -0.18);
  lRing3.rotation.x = -Math.PI * 0.35;
  lRing3.rotation.y = -Math.PI * 0.2;
  lPhase2Ring.add(lRing3);
  lPhase2Ring.visible = false;
  lBody.add(lPhase2Ring);

  enableShadows(lunaRoot);
  lPhase2Ring.traverse((o) => { if (o.isMesh) o.castShadow = false; });

  nox.luna = {
    root: lunaRoot,
    body: lBody,
    halo: lHalo,
    phase2Visuals: lPhase2Ring,
    staffPivot: lStaffPivot,
    orb: lOrb,
    chestAnchor: lChestAnchor,
    materials: [robeMat, silverMat, astralEyeMat],
    eyeMat: astralEyeMat,
  };
  return nox;
}

// #10 日蝕古王・索拉瑞斯 (Solaris, Lord of the Eclipse) — Final Boss!
export function createBossSolaris() {
  return buildStandardBossRig({
    bodyY: 1.54,
    chestTop: 0.62,
    chestBot: 0.40,
    chestH: 1.14,
    shoulderX: 0.76,
    armLen: 0.96,
    legH: 1.48,
    primaryColor: 0x262129,
    secondaryColor: 0x161218,
    trimColor: 0xe6ad4c,
    capeColor: 0x6e181d,
    eyeColor: 0xffa62b,
    bladeColor: 0x4b4349,
    bladeEmissive: 0xff7718,
    lightColor1: 0xff8020,
    lightColor2: 0xff3b2f,
    weaponType: 'eclipse',
    helmStyle: 'eclipse',
    hasGrab: true,
  });
}
