import * as THREE from 'three';
import { extrudeFlat, makeTaperedBanner, addArmoredLeg, addLayeredPauldron } from './models.js';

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

  // Sculpted angular pectoral cuirass overlay & gorget collar
  const breastplate = new THREE.Mesh(
    extrudeFlat(
      [
        [-chestTop * 0.80, chestH * 0.36],
        [chestTop * 0.80, chestH * 0.36],
        [chestBot * 0.86, -chestH * 0.24],
        [0, -chestH * 0.38],
        [-chestBot * 0.86, -chestH * 0.24],
      ],
      0.14,
      0.022
    ),
    primaryMat
  );
  breastplate.position.set(0, chestH * 0.58, chestTop * 0.56);
  torso.add(breastplate);

  const trim = new THREE.Mesh(new THREE.BoxGeometry(chestTop * 1.54, 0.16, chestTop * 1.0), trimMat);
  trim.position.set(0, chestH * 0.78, 0.06);
  torso.add(trim);

  const gorget = new THREE.Mesh(new THREE.CylinderGeometry(chestTop * 0.54, chestTop * 0.72, 0.20, 6), trimMat);
  gorget.position.y = chestH * 0.98;
  torso.add(gorget);

  if (helmStyle === 'anvil') {
    // Glowing molten furnace chest with iron vertical grate bars & twin chimney stacks for Colossal Titan Brum!
    const grate = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.52, 0.14), emberMat);
    grate.position.set(0, chestH * 0.48, chestTop * 0.74);
    torso.add(grate);
    const grateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.08), secondaryMat);
    grateFrame.position.set(0, chestH * 0.48, chestTop * 0.70);
    torso.add(grateFrame);
    for (const bx of [-0.22, 0, 0.22]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 0.18), secondaryMat);
      bar.position.set(bx, chestH * 0.48, chestTop * 0.76);
      torso.add(bar);
    }
    for (const s of [-1, 1]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 0.88, 6), secondaryMat);
      stack.position.set(s * 0.58, chestH + 0.30, -0.22);
      stack.rotation.z = s * -0.18;
      torso.add(stack);
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.12, 6), trimMat);
      collar.position.set(s * 0.61, chestH + 0.56, -0.22);
      collar.rotation.z = s * -0.18;
      torso.add(collar);
      const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), emberMat);
      glow.position.set(s * 0.65, chestH + 0.72, -0.22);
      torso.add(glow);
    }
  } else if (helmStyle === 'frost') {
    // Heavy fur-trimmed frost mantle & chest runic ice-crest for Eldr
    const frostMantle = new THREE.Mesh(new THREE.CylinderGeometry(chestTop * 1.18, chestTop * 1.32, 0.24, 6), capeMat);
    frostMantle.position.set(0, chestH * 0.92, -0.04);
    torso.add(frostMantle);
    const chestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), bladeCoreMat);
    chestRune.scale.set(0.9, 1.45, 0.45);
    chestRune.position.set(0, chestH * 0.54, chestTop * 0.74);
    torso.add(chestRune);
  } else if (helmStyle === 'eclipse' || helmStyle === 'halo') {
    // Royal sunburst chest filigree emblem for Solaris / Aurelia
    const sunEmblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.20, 0), trimMat);
    sunEmblem.scale.set(1.25, 1.25, 0.45);
    sunEmblem.position.set(0, chestH * 0.56, chestTop * 0.74);
    torso.add(sunEmblem);
  }

  const waist = new THREE.Mesh(new THREE.CylinderGeometry(chestBot * 1.05, chestBot * 1.24, 0.4, 6), secondaryMat);
  waist.position.y = -0.02;
  torso.add(waist);

  const beltBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), trimMat);
  beltBuckle.scale.set(1.15, 0.9, 0.55);
  beltBuckle.position.set(0, 0.04, chestBot * 1.18);
  torso.add(beltBuckle);

  if (!isWraith) {
    for (const s of [-1, 1]) {
      const tasset = new THREE.Mesh(new THREE.BoxGeometry(chestBot * 0.85, 0.46, 0.08), primaryMat);
      tasset.position.set(s * chestBot * 0.95, -0.18, 0.12);
      tasset.rotation.z = s * -0.20;
      torso.add(tasset);
    }
  }

  const frontCloth = new THREE.Mesh(makeTaperedBanner(chestBot * 1.24, chestBot * 0.86, 1.02, 0.065, 0.18), capeMat);
  frontCloth.position.set(0, 0.04, chestBot * 1.12);
  frontCloth.rotation.x = -0.14;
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

  // Tapered Sweeping Royal / Tattered Cape
  const capePivot = new THREE.Group();
  capePivot.position.set(0, chestH * 0.96, -chestTop * 0.62);
  torso.add(capePivot);

  const capeMain = new THREE.Mesh(makeTaperedBanner(chestTop * 1.72, chestTop * 2.38, 1.78, 0.065, 0.28), capeMat);
  capeMain.position.set(0, 0, -0.06);
  capeMain.rotation.x = 0.18;
  capePivot.add(capeMain);

  // Articulated 4-Pinion Sculpted Wings for Winged Bosses (#5 Kaelvos Drake Wings / #8 Aurelia Seraph Wings)
  let leftWing = null;
  let rightWing = null;
  if (helmStyle === 'drake' || helmStyle === 'halo') {
    const isSeraph = helmStyle === 'halo';
    const wingPrimaryMat = isSeraph ? capeMat : trimMat;
    const wingAccentMat = isSeraph ? emberMat : primaryMat;

    const buildWing = (side) => {
      const wp = new THREE.Group();
      wp.position.set(side * 0.34, chestH * 0.86, -chestTop * 0.64);
      const spar = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.11), wingAccentMat);
      spar.position.set(side * 0.86, 0.32, -0.10);
      spar.rotation.z = side * 0.34;
      wp.add(spar);
      const wingClaw = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 4), trimMat);
      wingClaw.position.set(side * 1.62, 0.68, -0.08);
      wingClaw.rotation.z = side * -0.45;
      wp.add(wingClaw);
      // 4 dramatic sweeping low-poly wing blades / seraph pinions
      for (let f = 0; f < 4; f++) {
        const len = 2.15 - f * 0.26;
        const feather = new THREE.Mesh(
          new THREE.ConeGeometry(0.25 - f * 0.025, len, 4),
          f % 2 === 0 ? wingPrimaryMat : wingAccentMat
        );
        feather.position.set(side * (0.64 + f * 0.38), 0.26 - f * 0.28, -0.16 - f * 0.035);
        feather.rotation.z = side * (-0.92 - f * 0.20);
        feather.rotation.x = -0.18;
        wp.add(feather);
      }
      torso.add(wp);
      return wp;
    };
    leftWing = buildWing(1);
    rightWing = buildWing(-1);
  }

  // Head & Bespoke Sculpted Helm
  const head = new THREE.Group();
  head.position.set(0, chestH + 0.08, 0);
  torso.add(head);

  const helmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.29, 0.48, 6), primaryMat);
  helmMesh.position.y = 0.22;
  head.add(helmMesh);

  const helmVisor = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.32, 4), secondaryMat);
  helmVisor.rotation.x = Math.PI / 2;
  helmVisor.position.set(0, 0.16, 0.14);
  head.add(helmVisor);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.048, 0.08), emberMat);
  eyeL.position.set(0.09, 0.24, 0.26);
  head.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = -0.09;
  head.add(eyeR);

  const p1OnlyVisuals = new THREE.Group();
  head.add(p1OnlyVisuals);

  if (helmStyle === 'anvil') {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 0.46), trimMat);
    brow.position.set(0, 0.48, 0.02);
    head.add(brow);
    for (const s of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 0.34), secondaryMat);
      cheek.position.set(s * 0.28, 0.22, 0.06);
      head.add(cheek);
    }
    // Mount Critical Weakpoint Sigil right on Brum's Anvil Helmet/Forehead for Colossal Headshot Riposte!
    critSigil.position.set(0, 0.34, 0.34);
    head.add(critSigil);
    critRing.position.set(0, 0.34, 0.37);
    head.add(critRing);
  } else if (helmStyle === 'hood') {
    // Hood shatters off in Phase 2 to reveal Malkai's Horned Spectral Reaper Skull!
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.78, 5), capeMat);
    hood.position.set(0, 0.42, -0.08);
    hood.rotation.x = -0.22;
    p1OnlyVisuals.add(hood);
    const cowlDrape = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 0.28, 5), capeMat);
    cowlDrape.position.set(0, 0.10, -0.04);
    p1OnlyVisuals.add(cowlDrape);
  } else if (helmStyle === 'drake') {
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.92, 4), trimMat);
    crest.position.set(0, 0.58, -0.08);
    crest.rotation.x = -0.42;
    head.add(crest);
    for (const s of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.66, 4), trimMat);
      horn.position.set(s * 0.28, 0.54, -0.08);
      horn.rotation.z = s * -0.58;
      horn.rotation.x = -0.22;
      head.add(horn);
      const cheekFin = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 4), bladeCoreMat);
      cheekFin.position.set(s * 0.26, 0.22, 0.04);
      cheekFin.rotation.z = s * -1.15;
      head.add(cheekFin);
    }
  } else if (helmStyle === 'frost') {
    // Nordic Iron Brow Band + Jagged Ice-Crystal Crown & Swept Side Horns for Eldr!
    const browBand = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.14, 6), secondaryMat);
    browBand.position.y = 0.44;
    head.add(browBand);
    for (let i = 0; i < 5; i++) {
      const a = ((i - 2) / 2) * 0.92;
      const crystal = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.56 + (2 - Math.abs(i - 2)) * 0.16, 4), bladeCoreMat);
      crystal.position.set(Math.sin(a) * 0.24, 0.60, Math.cos(a) * 0.16);
      crystal.rotation.z = -Math.sin(a) * 0.35;
      head.add(crystal);
    }
    for (const s of [-1, 1]) {
      const sideHorn = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.54, 4), trimMat);
      sideHorn.position.set(s * 0.34, 0.46, 0.02);
      sideHorn.rotation.z = s * -0.82;
      head.add(sideHorn);
    }
  } else if (helmStyle === 'halo') {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.055, 6, 16), emberMat);
    halo.position.set(0, 0.46, -0.14);
    head.add(halo);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ray = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.32, 4), trimMat);
      ray.position.set(Math.cos(a) * 0.60, 0.46 + Math.sin(a) * 0.60, -0.14);
      ray.rotation.z = a - Math.PI / 2;
      head.add(ray);
    }
  } else if (helmStyle === 'void') {
    const hood = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.68, 5), secondaryMat);
    hood.position.set(0, 0.42, -0.06);
    hood.rotation.x = -0.28;
    head.add(hood);
    const scarf = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.18, 6), capeMat);
    scarf.position.y = 0.04;
    head.add(scarf);
  } else if (helmStyle === 'eclipse') {
    // Iconic burning Black-Sun Eclipse Halo + 8-point Royal Cinder Crown!
    const darkSun = new THREE.Mesh(new THREE.CircleGeometry(0.56, 16), flatMat(0x09080c, 0.9, 0.1, { side: THREE.DoubleSide }));
    darkSun.position.set(0, 0.56, -0.24);
    head.add(darkSun);
    const corona = new THREE.Mesh(new THREE.TorusGeometry(0.60, 0.085, 6, 18), emberMat);
    corona.position.set(0, 0.56, -0.22);
    head.add(corona);
    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.27, 0.14, 6), trimMat);
    crownBand.position.y = 0.46;
    head.add(crownBand);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const h = i % 2 === 0 ? 0.48 : 0.32;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.052, h, 4), trimMat);
      sp.position.set(Math.sin(a) * 0.25, 0.54 + h * 0.35, Math.cos(a) * 0.25);
      sp.rotation.z = -Math.sin(a) * 0.24;
      sp.rotation.x = Math.cos(a) * 0.24;
      head.add(sp);
    }
  }

  // Right Arm (Layered Pauldron + Bespoke Sculpted Weapon)
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(-shoulderX, chestH * 0.88, 0);
  torso.add(rightShoulder);

  addLayeredPauldron(rightShoulder, {
    side: -1,
    size: 0.29,
    primaryMat,
    trimMat,
    armLen,
    armMat: secondaryMat,
    vambraceMat: primaryMat,
    spiked: helmStyle === 'anvil' || helmStyle === 'frost' || helmStyle === 'eclipse',
  });

  const swordPivot = new THREE.Group();
  swordPivot.position.set(0, -armLen * 0.94, 0.12);
  rightShoulder.add(swordPivot);

  let tipZ = 3.25;
  let baseZ = 0.35;

  if (weaponType === 'hammer') {
    // Brum's Sculpted Octagonal Crucible Forge-Maul with Flared Striking Faces & Furnace Vents!
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 2.95, 6), secondaryMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 1.15;
    swordPivot.add(shaft);
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), trimMat);
    pommel.position.z = -0.36;
    swordPivot.add(pommel);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.36, 6), trimMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.z = 2.02;
    swordPivot.add(collar);
    // Beveled octagonal maul body
    const maulHead = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.48, -0.44],
          [0.48, -0.44],
          [0.58, -0.26],
          [0.58, 0.26],
          [0.48, 0.44],
          [-0.48, 0.44],
          [-0.58, 0.26],
          [-0.58, -0.26],
        ],
        0.72,
        0.05
      ),
      primaryMat
    );
    maulHead.rotation.x = Math.PI / 2;
    maulHead.position.z = 2.66;
    swordPivot.add(maulHead);
    // Flared iron striking caps on left & right faces (outer X = ±0.65, cleanly outside maulHead bevel at ±0.63 -> 0 z-fighting!)
    for (const s of [-1, 1]) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.84, 0.84), trimMat);
      cap.position.set(s * 0.58, 0, 2.66);
      swordPivot.add(cap);
    }
    const core = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.26, 0.62), bladeCoreMat);
    core.position.z = 2.66;
    swordPivot.add(core);
    const anvilSpike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 4), trimMat);
    anvilSpike.rotation.x = Math.PI / 2;
    anvilSpike.position.z = 3.24;
    swordPivot.add(anvilSpike);
    tipZ = 3.35;
    baseZ = 0.55;
  } else if (weaponType === 'scythe') {
    // Malkai's Sweeping Curved Grim-Reaper Crescent Scythe (hook passes cleanly through grabAnchor (0.58, 0, 2.75)!)
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 3.3, 6), secondaryMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 1.35;
    swordPivot.add(shaft);
    const pommelSpike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 4), trimMat);
    pommelSpike.rotation.x = -Math.PI / 2;
    pommelSpike.position.z = -0.44;
    swordPivot.add(pommelSpike);
    const ferrule = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), trimMat);
    ferrule.scale.set(1.0, 0.9, 1.8);
    ferrule.position.z = 2.86;
    swordPivot.add(ferrule);
    // Curved crescent scythe blade (X = reach out, Y -> +Z along shaft after rotation.x = PI/2)
    const crescent = new THREE.Mesh(
      extrudeFlat(
        [
          [0.0, 2.94],
          [0.64, 3.18],
          [1.30, 2.96],
          [1.76, 2.26],
          [1.24, 2.58],
          [0.66, 2.78],
          [0.06, 2.66],
        ],
        0.055,
        0.014
      ),
      bladeMat
    );
    crescent.rotation.x = Math.PI / 2;
    swordPivot.add(crescent);
    // Glowing spectral inner razor edge along the concave hook!
    const innerEdge = new THREE.Mesh(
      extrudeFlat(
        [
          [0.10, 2.68],
          [0.66, 2.79],
          [1.24, 2.60],
          [1.78, 2.24],
          [1.28, 2.48],
          [0.66, 2.69],
          [0.10, 2.58],
        ],
        0.068,
        0.008
      ),
      bladeCoreMat
    );
    innerEdge.rotation.x = Math.PI / 2;
    swordPivot.add(innerEdge);
    // Wicked curved rear beak spike on -X side
    const rearBeak = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.04, 2.90],
          [-0.46, 2.96],
          [-0.56, 2.70],
          [-0.04, 2.70],
        ],
        0.055,
        0.012
      ),
      trimMat
    );
    rearBeak.rotation.x = Math.PI / 2;
    swordPivot.add(rearBeak);
    tipZ = 3.35;
    baseZ = 0.8;
  } else if (weaponType === 'spear' || weaponType === 'halberd') {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 2.8, 6), trimMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 1.15;
    swordPivot.add(shaft);
    const pommel = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.28, 4), trimMat);
    pommel.rotation.x = -Math.PI / 2;
    pommel.position.z = -0.36;
    swordPivot.add(pommel);
    const collar = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), trimMat);
    collar.scale.set(1.15, 0.9, 1.35);
    collar.position.z = 2.38;
    swordPivot.add(collar);
    const spearHead = new THREE.Mesh(new THREE.ConeGeometry(0.20, 1.18, 4), bladeMat);
    spearHead.rotation.x = Math.PI / 2;
    spearHead.position.z = 3.00;
    swordPivot.add(spearHead);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 1.12), bladeCoreMat);
    core.position.z = 2.68;
    swordPivot.add(core);
    if (weaponType === 'halberd') {
      // Aurelia's Gothic Curved Seraph Halberd: sweeping crescent axe-wing + glowing edge + rear war-pick!
      const axeWing = new THREE.Mesh(
        extrudeFlat(
          [
            [0.06, 2.18],
            [0.52, 1.98],
            [0.70, 2.38],
            [0.54, 2.76],
            [0.06, 2.58],
          ],
          0.05,
          0.012
        ),
        bladeMat
      );
      axeWing.rotation.x = Math.PI / 2;
      swordPivot.add(axeWing);
      const wingEdge = new THREE.Mesh(
        extrudeFlat(
          [
            [0.50, 1.98],
            [0.60, 1.94],
            [0.78, 2.38],
            [0.62, 2.80],
            [0.52, 2.74],
            [0.66, 2.38],
          ],
          0.062,
          0.008
        ),
        bladeCoreMat
      );
      wingEdge.rotation.x = Math.PI / 2;
      swordPivot.add(wingEdge);
      const warPick = new THREE.Mesh(
        extrudeFlat(
          [
            [-0.06, 2.52],
            [-0.50, 2.42],
            [-0.62, 2.16],
            [-0.06, 2.30],
          ],
          0.05,
          0.01
        ),
        trimMat
      );
      warPick.rotation.x = Math.PI / 2;
      swordPivot.add(warPick);
    } else {
      // Kaelvos's Swept Winged Storm-Drake Crossguard Lance!
      const drakeWings = new THREE.Mesh(
        extrudeFlat(
          [
            [-0.52, 2.24],
            [-0.24, 2.34],
            [0, 2.56],
            [0.24, 2.34],
            [0.52, 2.24],
            [0.42, 2.52],
            [0, 2.72],
            [-0.42, 2.52],
          ],
          0.075,
          0.014
        ),
        trimMat
      );
      drakeWings.rotation.x = Math.PI / 2;
      swordPivot.add(drakeWings);
    }
    tipZ = 3.58;
    baseZ = 0.30;
  } else if (weaponType === 'axe') {
    // Eldr's Sculpted Norse Double-Bit Bearded Frost Greataxe (curved crescent blades + glowing frost edges on BOTH sides!)
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.066, 2.95, 6), secondaryMat);
    shaft.rotation.x = Math.PI / 2;
    shaft.position.z = 1.15;
    swordPivot.add(shaft);
    const pommelSpike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 4), trimMat);
    pommelSpike.rotation.x = -Math.PI / 2;
    pommelSpike.position.z = -0.46;
    swordPivot.add(pommelSpike);
    // Iron hub housing the twin curved axe blades
    const hub = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.62), trimMat);
    hub.position.z = 2.32;
    swordPivot.add(hub);
    const axeHead = new THREE.Mesh(
      extrudeFlat(
        [
          [0.10, 2.08],
          [0.62, 1.76],
          [0.74, 2.18],
          [0.70, 2.58],
          [0.54, 2.86],
          [0.10, 2.54],
          [-0.10, 2.54],
          [-0.54, 2.86],
          [-0.70, 2.58],
          [-0.74, 2.18],
          [-0.62, 1.76],
          [-0.10, 2.08],
        ],
        0.075,
        0.018
      ),
      bladeMat
    );
    axeHead.rotation.x = Math.PI / 2;
    swordPivot.add(axeHead);
    // Glowing frost-crystal cutting edges curving along BOTH outer arcs (±X)!
    for (const s of [-1, 1]) {
      const frostArc = new THREE.Mesh(
        extrudeFlat(
          [
            [s * 0.58, 1.78],
            [s * 0.69, 1.72],
            [s * 0.83, 2.18],
            [s * 0.78, 2.62],
            [s * 0.61, 2.92],
            [s * 0.50, 2.83],
            [s * 0.65, 2.56],
            [s * 0.69, 2.18],
          ],
          0.088,
          0.012
        ),
        bladeCoreMat
      );
      frostArc.rotation.x = Math.PI / 2;
      swordPivot.add(frostArc);
    }
    // Top faceted frost spear-spike finial
    const topSpike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.52, 4), bladeCoreMat);
    topSpike.rotation.x = Math.PI / 2;
    topSpike.position.z = 2.94;
    swordPivot.add(topSpike);
    tipZ = 3.12;
    baseZ = 0.80;
  } else if (weaponType === 'twin_void') {
    // Nox's Swept Assassin Void-Blade (curved dark-crystal sabre + crescent guard!)
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), trimMat);
    pommel.position.z = -0.26;
    swordPivot.add(pommel);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.45, 5), trimMat);
    hilt.rotation.x = Math.PI / 2;
    swordPivot.add(hilt);
    const guard = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.26, 0.10],
          [-0.14, 0.0],
          [0.14, 0.0],
          [0.26, 0.10],
          [0.20, 0.14],
          [0, 0.04],
          [-0.20, 0.14],
        ],
        0.06,
        0.01
      ),
      trimMat
    );
    guard.rotation.x = Math.PI / 2;
    guard.position.z = 0.18;
    swordPivot.add(guard);
    const blade = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.06, 0.22],
          [0.08, 0.22],
          [0.16, 1.35],
          [0.12, 2.25],
          [-0.08, 2.75],
          [-0.03, 2.08],
          [-0.02, 1.15],
        ],
        0.045,
        0.01
      ),
      bladeMat
    );
    blade.rotation.x = Math.PI / 2;
    swordPivot.add(blade);
    // Curved glowing void-edge core hugging the swept assassin sabre (zero straight stick!)
    const core = new THREE.Mesh(
      extrudeFlat(
        [
          [0.01, 0.28],
          [0.065, 0.28],
          [0.135, 1.35],
          [0.10, 2.20],
          [-0.04, 2.58],
          [0.03, 2.12],
          [0.06, 1.32],
        ],
        0.056,
        0.006
      ),
      bladeCoreMat
    );
    core.rotation.x = Math.PI / 2;
    swordPivot.add(core);
    tipZ = 2.75;
    baseZ = 0.28;
  } else {
    // Solaris's Iconic Coiled Eclipse Greatsword (horned sunburst guard + twisting ember coils!)
    const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), emberMat);
    pommel.position.z = -0.48;
    swordPivot.add(pommel);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.054, 0.64, 6), secondaryMat);
    hilt.rotation.x = Math.PI / 2;
    hilt.position.z = -0.14;
    swordPivot.add(hilt);
    const guard = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.64, 0.24],
          [-0.36, -0.06],
          [0.36, -0.06],
          [0.64, 0.24],
          [0.52, 0.30],
          [0, 0.06],
          [-0.52, 0.30],
        ],
        0.12,
        0.02
      ),
      trimMat
    );
    guard.rotation.x = Math.PI / 2;
    guard.position.z = 0.20;
    swordPivot.add(guard);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 2.62), bladeMat);
    blade.position.z = 1.56;
    swordPivot.add(blade);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.10, 2.52), bladeCoreMat);
    core.position.z = 1.54;
    swordPivot.add(core);
    // 3 twisting dark-iron & glowing-ember Coiled Sword ribs wrapping the blade!
    for (const cz of [0.85, 1.55, 2.25]) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 5, 8), trimMat);
      coil.position.z = cz;
      coil.rotation.x = 0.55;
      coil.rotation.y = 0.35;
      swordPivot.add(coil);
    }
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.20, 0.68, 4), bladeMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 3.18;
    swordPivot.add(tip);
    tipZ = 3.48;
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

  // Left Arm (Layered Pauldron + Gothic Glacial Greatshield / Curved Offhand Void-Blade / Grab Anchor)
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(shoulderX, chestH * 0.88, 0);
  torso.add(leftShoulder);

  addLayeredPauldron(leftShoulder, {
    side: 1,
    size: 0.29,
    primaryMat,
    trimMat,
    armLen,
    armMat: secondaryMat,
    vambraceMat: primaryMat,
    spiked: helmStyle === 'anvil' || helmStyle === 'frost' || helmStyle === 'eclipse',
  });

  let shieldPivot = null;
  if (hasShield) {
    shieldPivot = new THREE.Group();
    shieldPivot.position.set(0.14, -armLen * 0.72, 0.22);
    leftShoulder.add(shieldPivot);
    // Gothic Coffin-Shaped Glacial Tower Shield with Frost Spikes & Glowing Runic Core!
    const shieldOuterPts = [
      [-0.48, 0.78],
      [0, 0.94],
      [0.48, 0.78],
      [0.56, 0.12],
      [0.44, -0.58],
      [0, -0.90],
      [-0.44, -0.58],
      [-0.56, 0.12],
    ];
    const shieldInnerPts = shieldOuterPts.map(([x, y]) => [x * 0.82, y * 0.84]);
    const shieldRim = new THREE.Mesh(extrudeFlat(shieldOuterPts, 0.12, 0.022), secondaryMat);
    shieldPivot.add(shieldRim);
    const shieldWall = new THREE.Mesh(extrudeFlat(shieldInnerPts, 0.12, 0.015), primaryMat);
    shieldWall.position.z = 0.025;
    shieldPivot.add(shieldWall);
    const shieldSpine = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.56, 0.06), trimMat);
    shieldSpine.position.z = 0.095;
    shieldPivot.add(shieldSpine);
    const shieldCross = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.10, 0.06), trimMat);
    shieldCross.position.set(0, 0.18, 0.095);
    shieldPivot.add(shieldCross);
    for (const s of [-1, 1]) {
      const shard = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.38, 4), bladeCoreMat);
      shard.position.set(s * 0.44, 0.88, 0.03);
      shard.rotation.z = s * -0.32;
      shieldPivot.add(shard);
    }
    const shieldRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), bladeCoreMat);
    shieldRune.scale.set(0.95, 1.55, 0.42);
    shieldRune.position.set(0, 0.18, 0.13);
    shieldPivot.add(shieldRune);
  }

  let daggerPivot = null;
  let daggerBase = null;
  let daggerTip = null;
  if (hasOffhandBlade) {
    daggerPivot = new THREE.Group();
    daggerPivot.position.set(0, -armLen * 0.94, 0.1);
    leftShoulder.add(daggerPivot);
    const offGuard = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 0.08), trimMat);
    offGuard.position.z = 0.16;
    daggerPivot.add(offGuard);
    const offBlade = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.05, 0.18],
          [0.06, 0.18],
          [0.12, 1.05],
          [0.08, 1.62],
          [-0.07, 1.92],
          [-0.02, 1.42],
          [-0.01, 0.85],
        ],
        0.04,
        0.008
      ),
      bladeMat
    );
    offBlade.rotation.x = Math.PI / 2;
    daggerPivot.add(offBlade);
    // Curved glowing void-edge core hugging the offhand sabre
    const offCore = new THREE.Mesh(
      extrudeFlat(
        [
          [0.0, 0.22],
          [0.048, 0.22],
          [0.10, 1.05],
          [0.068, 1.58],
          [-0.04, 1.82],
          [0.02, 1.48],
          [0.04, 0.98],
        ],
        0.048,
        0.005
      ),
      bladeCoreMat
    );
    offCore.rotation.x = Math.PI / 2;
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
    addArmoredLeg(leftLeg, {
      legH,
      upperMat: secondaryMat,
      greaveMat: primaryMat,
      trimMat,
      radius: 0.15,
      bootScale: helmStyle === 'anvil' ? 1.25 : 1.0,
    });
    addArmoredLeg(rightLeg, {
      legH,
      upperMat: secondaryMat,
      greaveMat: primaryMat,
      trimMat,
      radius: 0.15,
      bootScale: helmStyle === 'anvil' ? 1.25 : 1.0,
    });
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
  const p2BladeVeilMat = new THREE.MeshBasicMaterial({
    color: lightColor1,
    transparent: true,
    opacity: 0.64,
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
  let shieldParryWard = null;
  let shieldParryWardMat = null;

  if (helmStyle === 'anvil') {
    // #3 Brum P2: Superheated Molten Lava Titan — Blazing Magma Chimneys, Cracking Furnace Shoulder Cauldrons & Jagged Flame Vents!
    for (const s of [-1, 1]) {
      const plume = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.05, 5), p2AuraMat);
      plume.position.set(s * 0.65, chestH + 1.55, -0.22);
      phase2Visuals.add(plume);
      const cauldron = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), p2SolidMat);
      cauldron.position.set(s * (shoulderX + 0.08), chestH * 0.95, 0);
      phase2Visuals.add(cauldron);
      // Angled volcanic magma crystal spires erupting from the side furnace grates (zero rectangular bricks!)
      const magmaFang = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.92, 4), p2AuraMat);
      magmaFang.position.set(s * 0.66, chestH * 0.62, 0.24);
      magmaFang.rotation.set(0.25, 0, s * -0.58);
      phase2Visuals.add(magmaFang);
      const magmaShard = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.62, 4), p2SolidMat);
      magmaShard.position.set(s * 0.58, chestH * 0.42, 0.30);
      magmaShard.rotation.set(0.38, 0, s * -0.82);
      phase2Visuals.add(magmaShard);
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
      // Silhouette-hugging octagonal glacial frost veil + jagged ice rim spikes so the sculpted Gothic shield & rune shine through!
      p2OffhandAura = new THREE.Group();
      const frostVeilPts = [
        [-0.55, 0.86],
        [0, 1.04],
        [0.55, 0.86],
        [0.64, 0.14],
        [0.50, -0.66],
        [0, -1.00],
        [-0.50, -0.66],
        [-0.64, 0.14],
      ];
      const shieldVeil = new THREE.Mesh(extrudeFlat(frostVeilPts, 0.16, 0.025), p2BladeVeilMat);
      shieldVeil.position.z = 0.01;
      p2OffhandAura.add(shieldVeil);
      for (const s of [-1, 1]) {
        const topSp = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.86, 4), p2AuraMat);
        topSp.position.set(s * 0.54, 1.08, 0.04);
        topSp.rotation.z = s * -0.28;
        p2OffhandAura.add(topSp);
        const sideSp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.58, 4), p2AuraMat);
        sideSp.position.set(s * 0.72, 0.14, 0.04);
        sideSp.rotation.z = s * -1.35;
        p2OffhandAura.add(sideSp);
      }
      p2OffhandAura.visible = false;
      shieldPivot.add(p2OffhandAura);

      // Dedicated Golden Shield Parry Ward Ring on Eldr's left tower shield (unambiguous vs right-hand axe parryable gold star!)
      shieldParryWardMat = new THREE.MeshBasicMaterial({
        color: 0xffe488,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      shieldParryWard = new THREE.Group();
      shieldParryWard.position.set(0, 0.14, 0.20);
      const wardOuter = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 6, 18), shieldParryWardMat);
      const wardInner = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 8), shieldParryWardMat);
      shieldParryWard.add(wardOuter, wardInner);
      shieldParryWard.visible = false;
      shieldPivot.add(shieldParryWard);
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
      // Nox Offhand Curved Void-Sabre Enchant: hugs exact curved crescent blade + trailing void wisps!
      p2OffhandAura = new THREE.Group();
      p2OffhandAura.position.z = 1.04;
      const offVoidVeil = new THREE.Mesh(
        extrudeFlat(
          [
            [-0.075, -0.86],
            [0.09, -0.86],
            [0.16, 0.04],
            [0.12, 0.64],
            [-0.10, 0.98],
            [-0.03, 0.42],
            [-0.02, -0.18],
          ],
          0.044,
          0.008
        ),
        p2AuraMat
      );
      offVoidVeil.rotation.x = Math.PI / 2;
      p2OffhandAura.add(offVoidVeil);
      for (const [wx, wz] of [[0.18, -0.22], [0.16, 0.34]]) {
        const wisp = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.38, 4), p2AuraMat);
        wisp.position.set(wx, 0, wz);
        wisp.rotation.set(Math.PI / 2, 0, -0.45);
        p2OffhandAura.add(wisp);
      }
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

  // Bespoke silhouette-hugging Low Poly elemental weapon enchants for every weapon archetype (zero boxy clubs!)
  const p2BladeAura = new THREE.Group();

  if (weaponType === 'hammer') {
    // #3 Brum: Chamfered octagonal molten mantle hugging maulHead + erupting magma spikes!
    p2BladeAura.position.set(0, 0, 2.66);
    const maulMantle = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.56, -0.49],
          [0.56, -0.49],
          [0.66, -0.30],
          [0.66, 0.30],
          [0.56, 0.49],
          [-0.56, 0.49],
          [-0.66, 0.30],
          [-0.66, -0.30],
        ],
        0.78,
        0.04
      ),
      p2BladeVeilMat
    );
    maulMantle.rotation.x = Math.PI / 2;
    p2BladeAura.add(maulMantle);
    // Volcanic flame fangs bursting off left/right hammer faces & top anvil spike
    for (const s of [-1, 1]) {
      for (const fy of [-0.26, 0.26]) {
        const burst = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.46, 4), p2AuraMat);
        burst.position.set(s * 0.72, fy, 0);
        burst.rotation.z = s * -Math.PI / 2;
        p2BladeAura.add(burst);
      }
    }
    const topFlame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.68, 4), p2AuraMat);
    topFlame.rotation.x = Math.PI / 2;
    topFlame.position.z = 0.68;
    p2BladeAura.add(topFlame);
  } else if (weaponType === 'scythe') {
    // #4 Malkai: Razor-thin spectral crescent veil + trailing soul-wisp tails along the outer spine!
    p2BladeAura.position.set(0, 0, 2.75);
    const scytheVeil = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.04, 0.25],
          [0.68, 0.52],
          [1.38, 0.28],
          [1.88, -0.56],
          [1.24, -0.22],
          [0.64, -0.02],
          [0.02, -0.14],
        ],
        0.075,
        0.014
      ),
      p2BladeVeilMat
    );
    scytheVeil.rotation.x = Math.PI / 2;
    p2BladeAura.add(scytheVeil);
    for (const [wx, wz, rz] of [[0.55, 0.52, -0.55], [1.22, 0.34, -0.95], [1.62, -0.14, -1.45]]) {
      const wisp = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.54, 4), p2AuraMat);
      wisp.position.set(wx, 0, wz);
      wisp.rotation.set(Math.PI / 2, 0, rz);
      p2BladeAura.add(wisp);
    }
  } else if (weaponType === 'spear') {
    // #5 Kaelvos: Diamond lightning lancehead veil + swept storm-wing arcs + crackling zigzag bolts!
    p2BladeAura.position.set(0, 0, 2.75);
    const lanceVeil = new THREE.Mesh(new THREE.ConeGeometry(0.26, 1.48, 4), p2BladeVeilMat);
    lanceVeil.rotation.x = Math.PI / 2;
    lanceVeil.position.z = 0.34;
    p2BladeAura.add(lanceVeil);
    const wingArc = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.64, -0.54],
          [-0.28, -0.40],
          [0, -0.16],
          [0.28, -0.40],
          [0.64, -0.54],
          [0.50, -0.20],
          [0, 0.04],
          [-0.50, -0.20],
        ],
        0.08,
        0.012
      ),
      p2AuraMat
    );
    wingArc.rotation.x = Math.PI / 2;
    p2BladeAura.add(wingArc);
    // Crackling lightning fork arcs darting along the lancehead
    for (const s of [-1, 1]) {
      const bolt1 = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.62, 4), p2AuraMat);
      bolt1.position.set(s * 0.24, 0.04, 0.08);
      bolt1.rotation.set(Math.PI / 2, 0, s * -0.42);
      p2BladeAura.add(bolt1);
      const bolt2 = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.48, 4), p2AuraMat);
      bolt2.position.set(s * 0.16, -0.04, 0.56);
      bolt2.rotation.set(Math.PI / 2, 0, s * 0.34);
      p2BladeAura.add(bolt2);
    }
  } else if (weaponType === 'halberd') {
    // #8 Aurelia: Pointed seraph spear radiance + crescent wing-blade light + rear pick ray + mini solar halo!
    p2BladeAura.position.set(0, 0, 2.55);
    const tipRadiance = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.38, 4), p2BladeVeilMat);
    tipRadiance.rotation.x = Math.PI / 2;
    tipRadiance.position.z = 0.52;
    p2BladeAura.add(tipRadiance);
    const crescentRadiance = new THREE.Mesh(
      extrudeFlat(
        [
          [0.06, -0.38],
          [0.58, -0.62],
          [0.84, -0.17],
          [0.62, 0.28],
          [0.06, 0.06],
        ],
        0.065,
        0.012
      ),
      p2BladeVeilMat
    );
    crescentRadiance.rotation.x = Math.PI / 2;
    p2BladeAura.add(crescentRadiance);
    const pickRadiance = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.06, 0.00],
          [-0.56, -0.10],
          [-0.72, -0.42],
          [-0.06, -0.26],
        ],
        0.055,
        0.01
      ),
      p2AuraMat
    );
    pickRadiance.rotation.x = Math.PI / 2;
    p2BladeAura.add(pickRadiance);
    const collarHalo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.036, 6, 14), p2AuraMat);
    collarHalo.position.z = -0.17;
    p2BladeAura.add(collarHalo);
  } else if (weaponType === 'axe') {
    // #7 Eldr: Razor double-bit frost crescent veil + jagged frost-crystal spikes & spear tip!
    p2BladeAura.position.set(0, 0, 2.34);
    const axeVeil = new THREE.Mesh(
      extrudeFlat(
        [
          [0.10, -0.30],
          [0.68, -0.64],
          [0.88, -0.16],
          [0.82, 0.30],
          [0.60, 0.62],
          [0.10, 0.24],
          [-0.10, 0.24],
          [-0.60, 0.62],
          [-0.82, 0.30],
          [-0.88, -0.16],
          [-0.68, -0.64],
          [-0.10, -0.30],
        ],
        0.095,
        0.016
      ),
      p2BladeVeilMat
    );
    axeVeil.rotation.x = Math.PI / 2;
    p2BladeAura.add(axeVeil);
    const frostFinial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.68, 4), p2AuraMat);
    frostFinial.rotation.x = Math.PI / 2;
    frostFinial.position.z = 0.66;
    p2BladeAura.add(frostFinial);
    for (const s of [-1, 1]) {
      for (const [fz, rz] of [[-0.42, -1.95], [0.36, -1.15]]) {
        const iceSpike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.42, 4), p2AuraMat);
        iceSpike.position.set(s * 0.84, 0, fz);
        iceSpike.rotation.set(Math.PI / 2, 0, s * rz);
        p2BladeAura.add(iceSpike);
      }
    }
  } else if (weaponType === 'twin_void') {
    // #9 Nox: Sweeping curved void-sabre crescent veil + trailing abyssal wisps!
    p2BladeAura.position.set(0, 0, 1.48);
    const voidVeil = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.085, -1.26],
          [0.11, -1.26],
          [0.21, -0.12],
          [0.16, 0.82],
          [-0.11, 1.40],
          [-0.04, 0.64],
          [-0.03, -0.32],
        ],
        0.052,
        0.01
      ),
      p2BladeVeilMat
    );
    voidVeil.rotation.x = Math.PI / 2;
    p2BladeAura.add(voidVeil);
    for (const [wx, wz] of [[0.24, -0.45], [0.24, 0.25], [0.16, 0.88]]) {
      const wisp = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.46, 4), p2AuraMat);
      wisp.position.set(wx, 0, wz);
      wisp.rotation.set(Math.PI / 2, 0, -0.48);
      p2BladeAura.add(wisp);
    }
  } else {
    // #10 Solaris: Flamberge Coiled First-Flame Greatsword — wavy serrated pointed flame blade + blazing coils + licking tongues!
    p2BladeAura.position.set(0, 0, 1.85);
    const flameBlade = new THREE.Mesh(
      extrudeFlat(
        [
          [-0.19, -1.48],
          [0.19, -1.48],
          [0.22, -0.82],
          [0.15, -0.25],
          [0.21, 0.35],
          [0.14, 0.96],
          [0.0, 1.84],
          [-0.14, 0.96],
          [-0.21, 0.35],
          [-0.15, -0.25],
          [-0.22, -0.82],
        ],
        0.065,
        0.012
      ),
      p2BladeVeilMat
    );
    flameBlade.rotation.x = Math.PI / 2;
    p2BladeAura.add(flameBlade);
    for (const cz of [-0.95, -0.25, 0.45]) {
      const flameCoil = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 5, 10), p2AuraMat);
      flameCoil.position.z = cz;
      flameCoil.rotation.set(0.55, 0.35, 0);
      p2BladeAura.add(flameCoil);
    }
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const tongue = new THREE.Mesh(new THREE.ConeGeometry(0.095 - k * 0.012, 0.58 - k * 0.06, 4), p2AuraMat);
        tongue.position.set(s * (0.23 - k * 0.015), 0, -1.05 + k * 0.72);
        tongue.rotation.set(Math.PI / 2 - 0.14, 0, s * -0.44);
        p2BladeAura.add(tongue);
      }
    }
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
  p2BladeAura.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  if (p2OffhandAura) p2OffhandAura.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  if (shieldParryWard) shieldParryWard.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });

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
      o.material !== p2BladeVeilMat &&
      o.material !== p3AuraMat &&
      o.material !== shieldParryWardMat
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
    shieldParryWard,
    shieldParryWardMat,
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

  // Hunched muscular lupine chest + thick jagged wolf mane ruff + back spines
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.38, 1.05, 6), furMat);
  chest.position.set(0, 0.50, 0.14);
  chest.rotation.x = 0.28;
  chest.scale.set(1.16, 1, 0.94);
  torso.add(chest);

  // Sculpted jagged feral wolf mane ruff framing neck & shoulders
  for (let m = 0; m < 7; m++) {
    const a = ((m - 3) / 3) * 1.15;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.62, 4), m % 2 === 0 ? furMat : darkBoneMat);
    tuft.position.set(Math.sin(a) * 0.56, 0.96, 0.08 + Math.cos(a) * 0.18 - 0.12);
    tuft.rotation.z = -Math.sin(a) * 0.65;
    tuft.rotation.x = -0.32;
    torso.add(tuft);
  }
  for (const s of [-1, 1]) {
    const ribPlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.10, 0.14), darkBoneMat);
    ribPlate.position.set(s * 0.28, 0.56, 0.54);
    ribPlate.rotation.z = s * -0.35;
    torso.add(ribPlate);
  }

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

  const rPaw = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), furMat);
  rPaw.scale.set(1.25, 0.85, 1.15);
  rPaw.position.z = 0.08;
  swordPivot.add(rPaw);

  for (let i = -1; i <= 1; i++) {
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.075, 1.38, 4), clawMat);
    claw.rotation.x = Math.PI / 2;
    claw.position.set(i * 0.16, 0, 0.72);
    swordPivot.add(claw);
    const vein = new THREE.Mesh(new THREE.ConeGeometry(0.04, 1.18, 4), bladeCoreMat);
    vein.rotation.x = Math.PI / 2;
    vein.position.set(i * 0.16, 0.03, 0.70);
    swordPivot.add(vein);
  }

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
  swordTip.position.set(0, 0, 1.38);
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

  const lPaw = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), furMat);
  lPaw.scale.set(1.25, 0.85, 1.15);
  lPaw.position.z = 0.08;
  daggerPivot.add(lPaw);

  for (let i = -1; i <= 1; i++) {
    const claw = new THREE.Mesh(new THREE.ConeGeometry(0.075, 1.38, 4), clawMat);
    claw.rotation.x = Math.PI / 2;
    claw.position.set(i * 0.16, 0, 0.72);
    daggerPivot.add(claw);
    const vein = new THREE.Mesh(new THREE.ConeGeometry(0.04, 1.18, 4), bladeCoreMat);
    vein.rotation.x = Math.PI / 2;
    vein.position.set(i * 0.16, 0.03, 0.70);
    daggerPivot.add(vein);
  }
  const daggerBase = new THREE.Object3D();
  daggerBase.position.set(0, 0, 0.15);
  daggerPivot.add(daggerBase);
  const daggerTip = new THREE.Object3D();
  daggerTip.position.set(0, 0, 1.38);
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

  // Muscular Hind Beast Legs with Wolf Haunches & Clawed Paws
  const buildBeastLeg = (legGroup) => {
    const haunch = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.15, 0.66, 6), furMat);
    haunch.position.set(0, -0.32, 0.04);
    haunch.rotation.x = -0.22;
    legGroup.add(haunch);
    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.11, 0.64, 5), darkBoneMat);
    shin.position.set(0, -0.88, -0.02);
    shin.rotation.x = 0.18;
    legGroup.add(shin);
    const paw = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.36), furMat);
    paw.position.set(0, -1.17, 0.12);
    legGroup.add(paw);
    for (const cx of [-0.09, 0, 0.09]) {
      const toeClaw = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.22, 4), clawMat);
      toeClaw.rotation.x = Math.PI / 2;
      toeClaw.position.set(cx, -1.19, 0.34);
      legGroup.add(toeClaw);
    }
  };
  const leftLeg = new THREE.Group();
  leftLeg.position.set(0.30, 0, -0.10);
  body.add(leftLeg);
  buildBeastLeg(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(-0.30, 0, -0.10);
  body.add(rightLeg);
  buildBeastLeg(rightLeg);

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
  p2BladeAura.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  p2OffhandAura.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });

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

  const lDress = new THREE.Mesh(new THREE.ConeGeometry(0.60, 1.80, 7), robeMat);
  lDress.position.y = -0.25;
  lBody.add(lDress);

  const lOverskirt = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.96, 6), silverMat);
  lOverskirt.position.y = 0.06;
  lBody.add(lOverskirt);

  const lSash = new THREE.Mesh(makeTaperedBanner(0.32, 0.22, 1.05, 0.04, 0), silverMat);
  lSash.position.set(0, 0.24, 0.25);
  lSash.rotation.x = -0.32;
  lBody.add(lSash);

  const lTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.72, 6), silverMat);
  lTorso.position.y = 0.56;
  lBody.add(lTorso);

  const lMantle = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.24, 6), robeMat);
  lMantle.position.y = 0.84;
  lBody.add(lMantle);

  const lHead = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 1), silverMat);
  lHead.position.y = 1.14;
  lBody.add(lHead);

  for (const s of [-1, 1]) {
    const lEye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.035, 0.06), astralEyeMat);
    lEye.position.set(s * 0.08, 1.16, 0.21);
    lBody.add(lEye);
    const lCrownHorn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.38, 4), silverMat);
    lCrownHorn.position.set(s * 0.16, 1.38, 0.06);
    lCrownHorn.rotation.z = s * -0.38;
    lBody.add(lCrownHorn);
  }

  const lHalo = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.048, 6, 14), astralEyeMat);
  lHalo.position.set(0, 1.18, -0.14);
  lBody.add(lHalo);

  const lStaffPivot = new THREE.Group();
  lStaffPivot.position.set(-0.56, 0.78, 0.12);
  lBody.add(lStaffPivot);

  const lStaffShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 2.25, 6), silverMat);
  lStaffShaft.position.y = 0.25;
  lStaffPivot.add(lStaffShaft);

  // Sculpted Celestial Crescent-Moon Cradle framing Luna's hovering purple starlight orb!
  const lCrescent = new THREE.Mesh(
    extrudeFlat(
      [
        [0, 1.08],
        [0.34, 1.24],
        [0.38, 1.54],
        [0.18, 1.74],
        [0.24, 1.50],
        [0.16, 1.30],
        [0, 1.22],
        [-0.16, 1.30],
        [-0.24, 1.50],
        [-0.18, 1.74],
        [-0.38, 1.54],
        [-0.34, 1.24],
      ],
      0.06,
      0.012
    ),
    silverMat
  );
  lStaffPivot.add(lCrescent);

  const lOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), astralEyeMat);
  lOrb.position.y = 1.46;
  lStaffPivot.add(lOrb);

  const lChestAnchor = new THREE.Object3D();
  lChestAnchor.position.set(0, 0.65, 0.32);
  lBody.add(lChestAnchor);

  // Golden Critical Riposte Execution Sigil on Luna's chest (visible only when staggered!)
  const lCritSigilMat = new THREE.MeshBasicMaterial({
    color: 0xffe478,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const lCritSigil = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), lCritSigilMat);
  lCritSigil.position.set(0, 0.65, 0.38);
  lBody.add(lCritSigil);
  const lCritRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.44, 12), lCritSigilMat);
  lCritSigil.add(lCritRing);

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
  lCritSigil.castShadow = false;
  lCritRing.castShadow = false;

  nox.luna = {
    root: lunaRoot,
    body: lBody,
    halo: lHalo,
    phase2Visuals: lPhase2Ring,
    staffPivot: lStaffPivot,
    orb: lOrb,
    chestAnchor: lChestAnchor,
    critSigil: lCritSigil,
    critRing: lCritRing,
    critSigilMat: lCritSigilMat,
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
