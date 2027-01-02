/**
 * Railburst (無盡破關列車) — Artisan 3D Rolling Stock & Enemy Model Studio
 * - 4 Highly Detailed Brass-and-Enamel Locomotives (spoked wheels, rods, valves, crests)
 * - 18 Bespoke Train Cars with dual bogies, springs, side plaques, animated parts & Lv.1/2/3 visual evolution
 * - 5 Dramatic Multi-Part Enemy Classes (Fortress/Boss/Archetype Gates, 2-Car Rival Train,
 *   Armed Sky Raider Airship, Steam-Titan Track Colossus & Royal Treasure Loot Convoy)
 */

import * as THREE from 'three';
import { getCarDef, getLocoDef } from './data.js';

export function createSpokedWheel(radius, thickness, rimMat, hubMat) {
  const wheel = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, thickness, 16), rimMat);
  tire.rotation.z = Math.PI / 2;
  const flange = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.13, radius * 1.13, thickness * 0.34, 16), hubMat);
  flange.rotation.z = Math.PI / 2;
  flange.position.x = -thickness * 0.28;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.4, radius * 0.4, thickness * 1.32, 10), hubMat);
  hub.rotation.z = Math.PI / 2;
  const spokeA = new THREE.Mesh(new THREE.BoxGeometry(thickness * 1.04, radius * 1.72, radius * 0.14), hubMat);
  const spokeB = new THREE.Mesh(new THREE.BoxGeometry(thickness * 1.04, radius * 0.14, radius * 1.72), hubMat);
  const spokeC = new THREE.Mesh(new THREE.BoxGeometry(thickness * 1.02, radius * 1.66, radius * 0.1), hubMat);
  spokeC.rotation.x = Math.PI / 4;
  const spokeD = spokeC.clone();
  spokeD.rotation.x = -Math.PI / 4;
  wheel.add(tire, flange, hub, spokeA, spokeB, spokeC, spokeD);
  return wheel;
}

export function createLocomotiveMesh(locoId = 'crimson') {
  const def = getLocoDef(locoId);
  const g = new THREE.Group();
  const wheels = [];
  const spinners = [];
  const rods = [];

  const bodyMat = new THREE.MeshStandardMaterial({ color: def.bodyColor, roughness: 0.26, metalness: 0.38 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1f1c24', roughness: 0.46, metalness: 0.65 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#393440', roughness: 0.4, metalness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: def.trimColor, roughness: 0.18, metalness: 0.9 });
  const copperMat = new THREE.MeshStandardMaterial({ color: '#c9723c', roughness: 0.24, metalness: 0.82 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#5c341f', roughness: 0.7, metalness: 0.12 });
  const windowGlow = new THREE.MeshStandardMaterial({
    color: '#ffe8a8',
    emissive: locoId === 'bullet' ? '#4de8ff' : locoId === 'astral' ? '#b87aff' : '#ffaa38',
    emissiveIntensity: 1.0,
    roughness: 0.14,
  });
  const lampGlow = new THREE.MeshBasicMaterial({ color: locoId === 'bullet' ? '#a6f9ff' : '#fff5c4' });

  // Heavy riveted underframe, buffer beams & rear spring buffers
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.25, 2.34), darkMat);
  chassis.position.set(0, 0.36, 0.02);
  const deckRim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 2.4), trimMat);
  deckRim.position.set(0, 0.5, 0.02);
  const rearCoupler = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.28), ironMat);
  rearCoupler.position.set(0, 0.34, 1.24);
  g.add(chassis, deckRim, rearCoupler);

  for (const sx of [-0.42, 0.42]) {
    const buf = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.18, 8), trimMat);
    buf.rotation.x = Math.PI / 2;
    buf.position.set(sx, 0.38, 1.24);
    g.add(buf);
  }

  // Side steam pistons, guide bars & valve gear rods
  for (const sx of [-0.63, 0.63]) {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.56, 12), ironMat);
    cyl.rotation.x = Math.PI / 2;
    cyl.position.set(sx, 0.36, -0.76);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 12), trimMat);
    cap.rotation.x = Math.PI / 2;
    cap.position.set(sx, 0.36, -1.04);
    const slideBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.62), copperMat);
    slideBar.position.set(sx * 1.02, 0.46, -0.25);
    g.add(cyl, cap, slideBar);

    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.085, 1.48), trimMat);
    rod.position.set(sx * 1.04, 0.28, 0.02);
    g.add(rod);
    rods.push({ mesh: rod, baseY: 0.28, baseZ: 0.02 });
  }

  if (locoId === 'bullet') {
    // Cobalt Art-Deco Streamliner + Twin Aero Side Pods & Plasma Intake
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.74, 1.68), bodyMat);
    hull.position.set(0, 0.87, 0.16);
    const roofSpine = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 1.68, 18, 1, false, 0, Math.PI), bodyMat);
    roofSpine.rotation.z = Math.PI / 2;
    roofSpine.rotation.y = Math.PI / 2;
    roofSpine.position.set(0, 1.14, 0.16);

    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.68, 1.24, 10), bodyMat);
    nose.rotation.x = -Math.PI / 2;
    nose.position.set(0, 0.84, -1.18);
    const noseRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.035, 8, 22), trimMat);
    noseRing.position.set(0, 0.84, -0.96);
    const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), trimMat);
    noseTip.position.set(0, 0.84, -1.78);

    for (const sy of [0.7, 0.9, 1.06]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.055, 1.84), sy === 0.9 ? lampGlow : trimMat);
      stripe.position.set(0, sy, -0.02);
      g.add(stripe);
    }

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.36, 0.66), windowGlow);
    canopy.position.set(0, 1.2, -0.34);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.09, 0.72), trimMat);
    visor.position.set(0, 1.4, -0.34);

    // Swept dorsal crest & twin jet nacelles
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.46, 1.24), trimMat);
    fin.position.set(0, 1.54, 0.34);
    const finGlow = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.96), lampGlow);
    finGlow.position.set(0, 1.62, 0.36);
    for (const sx of [-0.62, 0.62]) {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 1.42, 12), bodyMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(sx, 0.54, 0.12);
      const podRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 6, 16), lampGlow);
      podRing.position.set(sx, 0.54, -0.58);
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.3, 1.98), bodyMat);
      skirt.position.set(sx * 0.94, 0.36, 0.02);
      g.add(pod, podRing, skirt);
    }

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.042, 8, 22), lampGlow);
    ring.position.set(0, 0.84, -1.36);
    spinners.push({ mesh: ring, axis: 'z', speed: 5.2 });

    g.add(hull, roofSpine, nose, noseRing, noseTip, canopy, visor, fin, finGlow, ring);
  } else if (locoId === 'juggernaut') {
    // Gilded Imperial Juggernaut Fortress Engine + Armored Flank Bastions & Twin Crowned Stacks
    const boiler = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.86, 1.52), bodyMat);
    boiler.position.set(0, 0.94, -0.2);
    const topArch = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.5, 16), ironMat);
    topArch.rotation.x = Math.PI / 2;
    topArch.position.set(0, 1.14, -0.2);

    for (const bz of [-0.76, -0.24, 0.28]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.96, 0.11), trimMat);
      rib.position.set(0, 0.96, bz);
      g.add(rib);
    }

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.1, 0.92), bodyMat);
    cab.position.set(0, 1.06, 0.72);
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.34, 0.46), windowGlow);
    cabWin.position.set(0, 1.2, 0.72);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.13, 1.08), trimMat);
    roof.position.set(0, 1.66, 0.72);
    const clerestory = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.2, 0.76), ironMat);
    clerestory.position.set(0, 1.78, 0.72);

    for (const sx of [-0.32, 0.32]) {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.66, 12), darkMat);
      stack.position.set(sx, 1.7, -0.56);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.045, 8, 18), trimMat);
      lip.rotation.x = Math.PI / 2;
      lip.position.set(sx, 2.02, -0.56);
      const ember = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 10), windowGlow);
      ember.position.set(sx, 2.01, -0.56);
      g.add(stack, lip, ember);
    }

    // Heavy Imperial Ram Prow + Triple Armored Tusks
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.8, 0.98, 4), trimMat);
    prow.rotation.x = -Math.PI / 2;
    prow.rotation.z = Math.PI / 4;
    prow.position.set(0, 0.5, -1.46);
    for (const sx of [-0.38, 0, 0.38]) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 6), trimMat);
      spike.rotation.x = -Math.PI / 2;
      spike.position.set(sx, 0.54, -1.62);
      g.add(spike);
    }

    for (const sx of [-0.67, 0.67]) {
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 1.42), trimMat);
      shield.position.set(sx, 0.56, -0.18);
      const slit = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 1.0), windowGlow);
      slit.position.set(sx, 0.56, -0.18);
      const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), trimMat);
      emblem.position.set(sx * 1.06, 1.06, 0.72);
      g.add(shield, slit, emblem);
    }

    for (const sx of [-0.38, 0.38]) {
      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.18, 12), trimMat);
      housing.rotation.x = Math.PI / 2;
      housing.position.set(sx, 1.06, -1.0);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), lampGlow);
      lens.position.set(sx, 1.06, -1.08);
      g.add(housing, lens);
    }
    const crestRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 8, 20), trimMat);
    crestRing.position.set(0, 2.02, 0.72);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), windowGlow);
    crest.position.set(0, 2.02, 0.72);
    spinners.push({ mesh: crest, axis: 'y', speed: 2.6 });
    spinners.push({ mesh: crestRing, axis: 'y', speed: -1.6 });

    g.add(boiler, topArch, cab, cabWin, roof, clerestory, prow, crest, crestRing);
  } else if (locoId === 'astral') {
    // 4th Legendary Flagship: Astral Sovereign — Winged Celestial Starlight Engine!
    const starGlowMat = new THREE.MeshStandardMaterial({
      color: '#e8d8ff',
      emissive: '#a864ff',
      emissiveIntensity: 1.05,
      roughness: 0.12,
      metalness: 0.28,
    });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.54, 1.74), bodyMat);
    hull.position.set(0, 0.74, 0.04);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.5, 1.48, 20), bodyMat);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 1.04, -0.18);
    for (const z of [-0.74, -0.26, 0.22]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.036, 8, 24), trimMat);
      band.position.set(0, 1.04, z);
      g.add(band);
    }

    const starCore = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      new THREE.MeshStandardMaterial({ color: '#fff8c4', emissive: '#ffcf5c', emissiveIntensity: 1.1, roughness: 0.08 })
    );
    starCore.position.set(0, 1.76, -0.24);
    const haloOuter = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.038, 8, 28), trimMat);
    haloOuter.position.set(0, 1.76, -0.24);
    haloOuter.rotation.x = 0.55;
    const haloInner = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.028, 8, 24), starGlowMat);
    haloInner.position.set(0, 1.76, -0.24);
    haloInner.rotation.y = 0.7;
    spinners.push({ mesh: starCore, axis: 'y', speed: 3.2 });
    spinners.push({ mesh: haloOuter, axis: 'z', speed: 2.0 });
    spinners.push({ mesh: haloInner, axis: 'x', speed: -2.6 });

    for (const sx of [-1, 1]) {
      const wingTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.065, 0.82), trimMat);
      wingTop.position.set(sx * 0.76, 1.22, 0.14);
      wingTop.rotation.z = sx * 0.36;
      wingTop.rotation.y = sx * -0.26;
      const wingMid = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.058, 0.66), starGlowMat);
      wingMid.position.set(sx * 0.7, 0.98, 0.34);
      wingMid.rotation.z = sx * 0.22;
      wingMid.rotation.y = sx * -0.18;
      const wingLow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.052, 0.5), trimMat);
      wingLow.position.set(sx * 0.6, 0.78, 0.48);
      wingLow.rotation.z = sx * 0.12;
      g.add(wingTop, wingMid, wingLow);
    }

    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.96, 6), trimMat);
    prow.rotation.x = -Math.PI / 2;
    prow.position.set(0, 0.9, -1.26);
    const prowRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.042, 8, 22), starGlowMat);
    prowRing.position.set(0, 0.9, -0.92);
    const noseOrb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), lampGlow);
    noseOrb.position.set(0, 0.9, -1.68);

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.04, 0.86), bodyMat);
    cab.position.set(0, 1.04, 0.72);
    const cabWin = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.38, 0.48), windowGlow);
    cabWin.position.set(0, 1.18, 0.72);
    const roofRim = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.09, 0.98), trimMat);
    roofRim.position.set(0, 1.56, 0.72);
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.46, 4), trimMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.set(0, 1.82, 0.72);

    g.add(hull, boiler, starCore, haloOuter, haloInner, prow, prowRing, noseOrb, cab, cabWin, roofRim, spire);
  } else {
    // Classic Royal Crimson Steam Engine — Upgraded Brass Piping, Royal Crest, Lantern Hood & Bell!
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.4, 22), bodyMat);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 0.9, -0.26);
    const smokebox = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.4, 22), darkMat);
    smokebox.rotation.x = Math.PI / 2;
    smokebox.position.set(0, 0.9, -0.88);
    const smokeDoor = new THREE.Mesh(new THREE.SphereGeometry(0.37, 16, 10), ironMat);
    smokeDoor.scale.set(1, 1, 0.35);
    smokeDoor.position.set(0, 0.9, -1.07);
    const doorWheel = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 14), trimMat);
    doorWheel.position.set(0, 0.9, -1.2);

    for (const z of [-0.68, -0.26, 0.16]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.465, 0.035, 8, 22), trimMat);
      band.position.set(0, 0.9, z);
      g.add(band);
    }

    const dome1 = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.28, 14), trimMat);
    dome1.position.set(0, 1.4, -0.34);
    const dome1Cap = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 10), trimMat);
    dome1Cap.position.set(0, 1.53, -0.34);
    const dome2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.24, 12), copperMat);
    dome2.position.set(0, 1.38, 0.08);
    const dome2Cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), trimMat);
    dome2Cap.position.set(0, 1.49, 0.08);

    // Brass steam bell on front boiler
    const bell = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.16, 10), trimMat);
    bell.position.set(0, 1.42, -0.6);

    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.13, 0.64, 14), darkMat);
    stack.position.set(0, 1.54, -0.84);
    const stackCrown = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.045, 8, 18), trimMat);
    stackCrown.rotation.x = Math.PI / 2;
    stackCrown.position.set(0, 1.85, -0.84);

    for (const sx of [-0.49, 0.49]) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.46, 8), trimMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(sx, 1.04, -0.3);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.36, 8), copperMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx * 0.96, 0.68, -0.26);
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.46), trimMat);
      plaque.position.set(sx * 1.14, 0.84, 0.68);
      g.add(rail, pipe, plaque);
    }

    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.98, 0.88), bodyMat);
    cab.position.set(0, 1.02, 0.68);
    const cabSideWin = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.48), windowGlow);
    cabSideWin.position.set(0, 1.16, 0.68);
    const cabFrontWin = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.28, 0.92), windowGlow);
    cabFrontWin.position.set(0, 1.2, 0.68);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.12, 1.08), trimMat);
    roof.position.set(0, 1.54, 0.68);
    const roofVent = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.13, 0.56), woodMat);
    roofVent.position.set(0, 1.65, 0.68);

    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.2, 14), trimMat);
    lampBase.rotation.x = Math.PI / 2;
    lampBase.position.set(0, 1.28, -1.04);
    const lampLens = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 14), lampGlow);
    lampLens.rotation.x = Math.PI / 2;
    lampLens.position.set(0, 1.28, -1.15);

    const cowcatcher = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.76, 4), ironMat);
    cowcatcher.rotation.x = -Math.PI / 2;
    cowcatcher.rotation.z = Math.PI / 4;
    cowcatcher.position.set(0, 0.35, -1.36);
    for (const sx of [-0.28, 0, 0.28]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.72), trimMat);
      bar.position.set(sx, 0.35, -1.34);
      bar.rotation.x = 0.26;
      g.add(bar);
    }

    const whistle = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.26, 8), trimMat);
    whistle.position.set(0.2, 1.5, 0.2);
    const firebox = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.2, 0.66),
      new THREE.MeshStandardMaterial({ color: '#ff9438', emissive: '#ff4800', emissiveIntensity: 0.98 })
    );
    firebox.position.set(0, 0.45, 0.52);

    g.add(boiler, smokebox, smokeDoor, doorWheel, dome1, dome1Cap, dome2, dome2Cap, bell, stack, stackCrown, cab, cabSideWin, cabFrontWin, roof, roofVent, lampBase, lampLens, cowcatcher, whistle, firebox);
  }

  // Headlight volumetric beam cone
  const beamMat = new THREE.MeshBasicMaterial({
    color: locoId === 'bullet' ? '#8cf6ff' : '#ffe599',
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.22, 4.2, 16, 1, true), beamMat);
  beam.rotation.x = Math.PI / 2;
  beam.position.set(0, 0.94, -3.2);
  beam.userData.isHeadlightBeam = true;
  g.add(beam);

  // Six spoked brass wheels
  for (const x of [-0.58, 0.58]) {
    for (const z of [-0.66, 0.02, 0.68]) {
      const w = createSpokedWheel(0.25, 0.11, trimMat, ironMat);
      w.position.set(x, 0.25, z);
      g.add(w);
      wheels.push(w);
    }
  }

  g.userData.wheels = wheels;
  g.userData.spinners = spinners;
  g.userData.rods = rods;
  return g;
}

export function createTrainCarMesh(carId, tier = 1) {
  const g = new THREE.Group();
  const def = getCarDef(carId);
  const wheels = [];
  const spinners = [];
  const bobbers = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: def.color,
    roughness: tier >= 3 ? 0.14 : tier === 2 ? 0.24 : 0.36,
    metalness: tier >= 3 ? 0.66 : tier === 2 ? 0.45 : 0.22,
    emissive: tier >= 3 ? def.color : tier === 2 ? def.color : '#000000',
    emissiveIntensity: tier >= 3 ? 0.32 : tier === 2 ? 0.12 : 0,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: tier >= 3 ? '#3b2410' : tier === 2 ? '#233145' : '#221e28',
    roughness: tier >= 2 ? 0.34 : 0.48,
    metalness: tier >= 2 ? 0.78 : 0.64,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: tier >= 3 ? '#ffe078' : tier === 2 ? '#c4e2ff' : '#5c6678',
    roughness: 0.24,
    metalness: 0.86,
  });
  const copperMat = new THREE.MeshStandardMaterial({ color: '#c8733d', roughness: 0.28, metalness: 0.8 });
  const woodMat = new THREE.MeshStandardMaterial({
    color: tier >= 3 ? '#8f1f24' : tier === 2 ? '#344f6e' : '#6b4226',
    roughness: tier >= 2 ? 0.46 : 0.74,
    metalness: tier >= 2 ? 0.28 : 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: tier >= 3 ? '#ffe85c' : tier === 2 ? '#e6f5ff' : '#c89b45',
    roughness: tier >= 2 ? 0.14 : 0.26,
    metalness: 0.92,
    emissive: tier >= 3 ? '#996a00' : tier === 2 ? '#2c6c9c' : '#000000',
    emissiveIntensity: tier >= 3 ? 0.58 : tier === 2 ? 0.34 : 0,
  });

  // Heavy articulated bogie chassis, coil springs, riveted side skirts, hardwood deck & twin brass buffers!
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.22, 1.44), darkMat);
  base.position.y = 0.32;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.08, 1.48), woodMat);
  deck.position.y = 0.45;
  const frontCoupler = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.24), trimMat);
  frontCoupler.position.set(0, 0.32, -0.78);
  const rearCoupler = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.24), trimMat);
  rearCoupler.position.set(0, 0.32, 0.78);
  g.add(base, deck, frontCoupler, rearCoupler);

  // Bogie side frames, brass axle springs, corner bollards & flank crest plaques
  for (const sx of [-0.53, 0.53]) {
    const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 1.5), trimMat);
    sideRail.position.set(sx, 0.46, 0);
    const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.16, 1.18), darkMat);
    skirt.position.set(sx * 1.02, 0.31, 0);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), trimMat);
    crest.scale.set(0.45, 1.0, 1.35);
    crest.position.set(sx * 1.06, 0.46, 0);
    g.add(sideRail, skirt, crest);

    for (const sz of [-0.66, 0.66]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.26, 8), trimMat);
      post.position.set(sx, 0.59, sz);
      g.add(post);
    }
    for (const sz of [-0.44, 0.44]) {
      const spring = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.14, 8), copperMat);
      spring.position.set(sx * 0.94, 0.32, sz);
      g.add(spring);
    }
  }
  for (const sz of [-0.74, 0.74]) {
    for (const sx of [-0.36, 0.36]) {
      const buf = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.045, 0.12, 8), steelMat);
      buf.rotation.x = Math.PI / 2;
      buf.position.set(sx, 0.34, sz);
      g.add(buf);
    }
  }

  // Tier 2 Silver Vanguard Armor: Wide Chrome Flank Skirts, Glowing Cyan Strips, Twin Pylons & 2 Star Gems!
  if (tier === 2) {
    const silverRim = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.11, 1.56), trimMat);
    silverRim.position.y = 0.47;
    const cyanGlow = new THREE.MeshBasicMaterial({ color: '#78e8ff' });
    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.032, 6, 24), cyanGlow);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.42;
    g.add(silverRim, baseRing);
    for (const sx of [-0.62, 0.62]) {
      const armorWing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 1.24), trimMat);
      armorWing.position.set(sx, 0.56, 0);
      armorWing.rotation.z = sx > 0 ? 0.32 : -0.32;
      const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 1.18), cyanGlow);
      neonStrip.position.set(sx * 1.1, 0.58, 0);
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.065, 0.52, 6), trimMat);
      pylon.position.set(sx * 0.92, 0.78, 0.42);
      const pylonOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), cyanGlow);
      pylonOrb.position.set(sx * 0.92, 1.1, 0.42);
      spinners.push({ mesh: pylonOrb, axis: 'y', speed: 3.4 });
      g.add(armorWing, neonStrip, pylon, pylonOrb);
    }
    // Twin Floating Silver Star Chevrons above roofline (unmistakable Lv.2 marker!)
    for (const sx of [-0.22, 0.22]) {
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), cyanGlow);
      star.position.set(sx, 1.78, 0);
      spinners.push({ mesh: star, axis: 'y', speed: 3.0 });
      bobbers.push({ mesh: star, baseY: 1.78, amp: 0.05, speed: 3.2 });
      g.add(star);
    }
  }

  // Tier 3 Golden Royal Ace: Radiant Imperial Wings, Twin Cathedral Arches, Glowing Base Ring & 3-Star Crown Halo!
  if (tier >= 3) {
    const goldGlow = new THREE.MeshBasicMaterial({ color: '#fff078' });
    const whiteStar = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const rim = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.12, 1.58), trimMat);
    rim.position.y = 0.47;
    const baseHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.042, 8, 28), goldGlow);
    baseHalo.rotation.x = Math.PI / 2;
    baseHalo.position.y = 0.36;
    g.add(rim, baseHalo);

    // Swept Dual-Tier Golden Imperial Flank Wings
    for (const sx of [-1, 1]) {
      const wingUpper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 1.12), trimMat);
      wingUpper.position.set(sx * 0.72, 0.76, 0.06);
      wingUpper.rotation.z = sx * 0.42;
      const wingLower = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.88), goldGlow);
      wingLower.position.set(sx * 0.66, 0.56, 0.14);
      wingLower.rotation.z = sx * 0.24;
      g.add(wingUpper, wingLower);
    }
    for (const sz of [-0.66, 0.66]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.052, 8, 22, Math.PI), trimMat);
      arch.position.set(0, 0.5, sz);
      g.add(arch);
    }
    // Orbiting 3-Star Royal Golden Ace Crown Halo!
    const crownGroup = new THREE.Group();
    crownGroup.position.y = 1.88;
    const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.055, 8, 28), goldGlow);
    crownHalo.rotation.x = Math.PI / 2;
    crownGroup.add(crownHalo);
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), k === 0 ? whiteStar : goldGlow);
      gem.position.set(Math.cos(ang) * 0.56, 0.12, Math.sin(ang) * 0.56);
      crownGroup.add(gem);
    }
    g.add(crownGroup);
    spinners.push({ mesh: crownGroup, axis: 'y', speed: 2.6 });
    bobbers.push({ mesh: crownGroup, baseY: 1.88, amp: 0.07, speed: 3.2 });
  }

  // Four spoked wheels
  for (const x of [-0.53, 0.53]) {
    for (const z of [-0.44, 0.44]) {
      const w = createSpokedWheel(0.21, 0.095, trimMat, darkMat);
      w.position.set(x, 0.21, z);
      g.add(w);
      wheels.push(w);
    }
  }

  // =========================================================================
  // 18 ARTISAN TRAIN CAR SUPERSTRUCTURES (Dramatically Upgraded Silhouettes!)
  // =========================================================================
  if (carId === 'dynamo') {
    // TWIN-TOWER COPPER TESLA COIL BRIDGE + Crackling Horizontal Lightning Arc Bolt!
    const baseDeck = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 1.06), darkMat);
    baseDeck.position.y = 0.6;
    const arcMat = new THREE.MeshBasicMaterial({ color: '#8ef5ff' });
    for (const sx of [-0.32, 0.32]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.86, 12), bodyMat);
      tower.position.set(sx, 1.08, 0);
      for (const cy of [0.82, 1.02, 1.22, 1.38]) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.032, 6, 16), copperMat);
        coil.rotation.x = Math.PI / 2;
        coil.position.set(sx, cy, 0);
        g.add(coil);
      }
      const capOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.19, 12, 10),
        new THREE.MeshStandardMaterial({ color: '#c4fbff', emissive: '#28d8ff', emissiveIntensity: 1.15, roughness: 0.1 })
      );
      capOrb.position.set(sx, 1.56, 0);
      g.add(tower, capOrb);
    }
    // Zig-zag high-voltage electric arc crackling between the twin towers!
    const boltGroup = new THREE.Group();
    boltGroup.position.set(0, 1.56, 0);
    const seg1 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.075), arcMat);
    seg1.position.set(-0.14, 0.07, 0);
    seg1.rotation.z = 0.48;
    const seg2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.075, 0.075), arcMat);
    seg2.position.set(0.14, -0.05, 0);
    seg2.rotation.z = 0.48;
    const spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
    boltGroup.add(seg1, seg2, spark);
    spinners.push({ mesh: boltGroup, axis: 'x', speed: 8.5 });
    g.add(baseDeck, boltGroup);
  } else if (carId === 'catapult') {
    // Siege Trebuchet Platform + Iron-Banded Counterweight Box + Side Shields + Flaming Magma Boulder
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 1.12), bodyMat);
    frameL.position.set(-0.34, 0.8, 0);
    const frameR = frameL.clone();
    frameR.position.x = 0.34;
    for (const sx of [-0.43, 0.43]) {
      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.86), trimMat);
      shield.position.set(sx, 0.78, -0.1);
      const gear = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.035, 6, 12), steelMat);
      gear.rotation.y = Math.PI / 2;
      gear.position.set(sx * 1.06, 0.7, 0.34);
      spinners.push({ mesh: gear, axis: 'x', speed: 2.2 });
      g.add(shield, gear);
    }
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.82, 10), trimMat);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.set(0, 1.0, -0.2);
    const counterWt = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.32), darkMat);
    counterWt.position.set(0, 0.76, -0.44);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 1.12), trimMat);
    arm.position.set(0, 1.1, 0.08);
    arm.rotation.x = -0.44;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.15, 0.16, 12), darkMat);
    cup.position.set(0, 1.3, 0.46);
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.23, 0),
      new THREE.MeshStandardMaterial({ color: '#ff9642', emissive: '#e63d00', emissiveIntensity: 0.95, roughness: 0.35 })
    );
    rock.position.set(0, 1.42, 0.46);
    const magmaRing = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 6, 16), new THREE.MeshBasicMaterial({ color: '#ffc44d' }));
    magmaRing.position.set(0, 1.42, 0.46);
    magmaRing.rotation.x = Math.PI / 2;
    spinners.push({ mesh: rock, axis: 'y', speed: 2.2 });
    spinners.push({ mesh: magmaRing, axis: 'z', speed: -2.8 });
    g.add(frameL, frameR, crossBar, counterWt, arm, cup, rock, magmaRing);
  } else if (carId === 'booster') {
    // High-Pressure Twin Copper Boilers + Glowing Firebox + Spinning Pressure Fan + Dual Turbo Conduits
    const firebox = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.64, 1.08), bodyMat);
    firebox.position.y = 0.8;
    const grate = new THREE.Mesh(
      new THREE.BoxGeometry(0.96, 0.28, 0.56),
      new THREE.MeshStandardMaterial({ color: '#ffca5c', emissive: '#ff5200', emissiveIntensity: 1.05 })
    );
    grate.position.y = 0.78;
    for (const sx of [-0.26, 0.26]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.92, 12), copperMat);
      tank.rotation.x = Math.PI / 2;
      tank.position.set(sx, 1.18, 0.08);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.026, 6, 16), trimMat);
      band.position.set(sx, 1.18, 0.08);
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.62, 10), trimMat);
      pipe.rotation.x = -Math.PI / 2 + 0.28;
      pipe.position.set(sx, 1.24, -0.52);
      g.add(tank, band, pipe);
    }
    const fan = new THREE.Group();
    fan.position.set(0, 1.38, 0.34);
    for (let b = 0; b < 4; b++) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 0.09), trimMat);
      bl.rotation.y = (b / 4) * Math.PI * 2;
      fan.add(bl);
    }
    spinners.push({ mesh: fan, axis: 'y', speed: 7.5 });
    g.add(firebox, grate, fan);
  } else if (carId === 'magnet') {
    // Riveted Bullion Vault + Gems + Hydraulic Turret + Glowing Magnetic Force Ring
    const bin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.44, 1.08), bodyMat);
    bin.position.y = 0.7;
    for (let i = 0; i < 3; i++) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.15, 0.4), trimMat);
      bar.position.set((i - 1) * 0.25, 0.96, 0.18);
      g.add(bar);
    }
    const ruby = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: '#ff426b', emissive: '#a80032', emissiveIntensity: 0.7, roughness: 0.15 })
    );
    ruby.position.set(0, 1.06, -0.24);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.42, 10), darkMat);
    mast.position.set(0, 1.02, -0.02);
    const crane = new THREE.Group();
    crane.position.set(0, 1.24, -0.02);
    const magArch = new THREE.Mesh(
      new THREE.TorusGeometry(0.34, 0.1, 10, 22, Math.PI),
      new THREE.MeshStandardMaterial({ color: '#e63946', metalness: 0.68, roughness: 0.22 })
    );
    const tipMat = new THREE.MeshStandardMaterial({ color: '#e8f4ff', emissive: '#66d8ff', emissiveIntensity: 0.45, metalness: 0.9, roughness: 0.12 });
    const tipL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.18, 10), tipMat);
    tipL.position.set(-0.34, -0.07, 0);
    const tipR = tipL.clone();
    tipR.position.x = 0.34;
    const magHalo = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.024, 6, 20), new THREE.MeshBasicMaterial({ color: '#ffe866' }));
    magHalo.rotation.x = Math.PI / 2;
    magHalo.position.y = 0.12;
    crane.add(magArch, tipL, tipR, magHalo);
    spinners.push({ mesh: crane, axis: 'y', speed: 2.0 });
    g.add(bin, ruby, mast, crane);
  } else if (carId === 'espresso') {
    // Double-Deck Victorian Royal Café Coach + Striped Awnings + Brass Coffee-Pot Chimney + Skylight
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.76, 1.22), bodyMat);
    cabin.position.y = 0.86;
    const winGlow = new THREE.MeshStandardMaterial({ color: '#fff0b8', emissive: '#ffaa38', emissiveIntensity: 0.95 });
    for (const sz of [-0.36, 0, 0.36]) {
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.3, 0.22), winGlow);
      win.position.set(0, 0.94, sz);
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.03, 0.05, 0.26), trimMat);
      frame.position.set(0, 0.78, sz);
      g.add(win, frame);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 1.32), trimMat);
    roof.position.y = 1.28;
    const clerestory = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.92), bodyMat);
    clerestory.position.y = 1.42;
    const clWin = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 0.74), winGlow);
    clWin.position.y = 1.44;
    const clRoof = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.07, 0.98), trimMat);
    clRoof.position.y = 1.56;
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.26, 10), copperMat);
    pot.position.set(0, 1.72, -0.22);
    const potCap = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.12, 10), trimMat);
    potCap.position.set(0, 1.9, -0.22);
    const awningMat = new THREE.MeshStandardMaterial({ color: '#e85d4a', roughness: 0.48 });
    for (const sx of [-0.56, 0.56]) {
      const awning = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.06, 1.16), awningMat);
      awning.position.set(sx, 1.14, 0);
      awning.rotation.z = sx > 0 ? -0.35 : 0.35;
      g.add(awning);
    }
    g.add(cabin, roof, clerestory, clWin, clRoof, pot, potCap);
  } else if (carId === 'cannon') {
    // Twin-Barrel Rapid Brass Artillery Turret + Gun Shield + Recoil Cylinders + Ammo Drum
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.5, 0.24, 16), darkMat);
    ring.position.y = 0.6;
    const turret = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.46, 14), bodyMat);
    turret.position.y = 0.88;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), trimMat);
    dome.position.y = 1.1;
    for (const sx of [-0.14, 0.14]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.12, 12), trimMat);
      barrel.rotation.x = -Math.PI / 2 + 0.12;
      barrel.position.set(sx, 1.0, -0.56);
      const muzzle = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.03, 8, 14), copperMat);
      muzzle.rotation.x = 0.12;
      muzzle.position.set(sx, 1.067, -1.11);
      g.add(barrel, muzzle);
    }
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.46, 0.09), trimMat);
    shield.position.set(0, 1.0, -0.34);
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.32, 12), darkMat);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 0.96, 0.38);
    g.add(ring, turret, dome, shield, drum);
  } else if (carId === 'prism') {
    // GIANT TRIANGULAR OPTICAL GLASS PRISM + RAINBOW REFRACTION FAN BEAMS (zero rings — unmistakable PRISM!)
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 1.18), darkMat);
    bench.position.y = 0.6;
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.14, 0.84), trimMat);
    mount.position.y = 0.78;
    // Tall sharp 3-sided Optical Triangular Prism standing prominently on deck!
    const prismBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 0.92, 3),
      new THREE.MeshStandardMaterial({
        color: '#a8ffe8',
        emissive: '#14d4a6',
        emissiveIntensity: 0.85,
        roughness: 0.05,
        metalness: 0.25,
        transparent: true,
        opacity: 0.9,
      })
    );
    prismBody.rotation.y = Math.PI / 6;
    prismBody.position.set(0, 1.32, -0.06);
    const prismCap = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.06, 3), trimMat);
    prismCap.rotation.y = Math.PI / 6;
    prismCap.position.set(0, 1.78, -0.06);
    // 3 Diverging Translucent Rainbow Spectrum Beams fanning REARWARD (+Z) toward boosted cars!
    const rayCols = ['#ff5286', '#ffe452', '#42f5ff'];
    rayCols.forEach((col, idx) => {
      const ray = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.16, 0.82),
        new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.88 })
      );
      ray.position.set((idx - 1) * 0.24, 1.18 + (idx === 1 ? 0.16 : 0), 0.46);
      ray.rotation.y = (idx - 1) * 0.28;
      g.add(ray);
    });
    // Forward condenser lens collar
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12), trimMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(0, 1.16, -0.56);
    bobbers.push({ mesh: prismBody, baseY: 1.32, amp: 0.05, speed: 2.8 });
    g.add(bench, mount, prismBody, prismCap, lens);
  } else if (carId === 'frost') {
    // LIQUID-NITROGEN HORIZONTAL CRYO TANKER + GIANT SPINNING 6-POINTED SNOWFLAKE EMITTER!
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.24, 1.14), darkMat);
    saddle.position.y = 0.6;
    const cryoMat = new THREE.MeshStandardMaterial({
      color: '#dafcff',
      emissive: '#38c8ff',
      emissiveIntensity: 0.48,
      roughness: 0.14,
      metalness: 0.24,
    });
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 1.06, 16), cryoMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(0, 0.98, 0.1);
    for (const sz of [-0.26, 0.1, 0.46]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.032, 6, 18), trimMat);
      band.position.set(0, 0.98, sz);
      g.add(band);
    }
    // Giant crisp 6-pointed Spinning Snowflake Crystal mounted high on front!
    const flake = new THREE.Group();
    flake.position.set(0, 1.48, -0.42);
    const snowMat = new THREE.MeshBasicMaterial({ color: '#e8feff' });
    for (let k = 0; k < 3; k++) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.09, 0.07), snowMat);
      arm.rotation.z = (k / 3) * Math.PI;
      flake.add(arm);
    }
    const centerHex = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 6), cryoMat);
    centerHex.rotation.x = Math.PI / 2;
    flake.add(centerHex);
    spinners.push({ mesh: flake, axis: 'z', speed: 2.2 });
    g.add(saddle, tank, flake);
  } else if (carId === 'mortar') {
    // 9-Tube Honeycomb Rocket Battery + Hydraulic Tilt Mount + Spinning Targeting Radar!
    const rack = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.46, 1.04), bodyMat);
    rack.position.y = 0.72;
    const battery = new THREE.Group();
    battery.position.set(0, 1.12, -0.04);
    battery.rotation.x = 0.3;
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.68), darkMat);
    battery.add(pod);
    const tipMat = new THREE.MeshStandardMaterial({ color: '#ff85b3', emissive: '#ff2b78', emissiveIntensity: 0.95 });
    for (const ox of [-0.24, 0, 0.24]) {
      for (const oy of [-0.14, 0.14]) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.74, 10), trimMat);
        tube.rotation.x = -Math.PI / 2;
        tube.position.set(ox, oy, -0.02);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 8), tipMat);
        cone.rotation.x = -Math.PI / 2;
        cone.position.set(ox, oy, -0.44);
        battery.add(tube, cone);
      }
    }
    const radar = new THREE.Group();
    radar.position.set(0, 1.14, 0.44);
    const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.06, 0.12, 12), trimMat);
    dish.rotation.x = Math.PI / 2;
    radar.add(dish);
    spinners.push({ mesh: radar, axis: 'y', speed: 3.4 });
    g.add(rack, battery, radar);
  } else if (carId === 'mint') {
    // Imperial Vault Car + Twin Spinning Vault Wheels + Reciprocating Stamping Press + Giant Spinning Coin
    const vault = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.68, 1.12), bodyMat);
    vault.position.y = 0.82;
    for (const sx of [-0.49, 0.49]) {
      const wheel = new THREE.Group();
      wheel.position.set(sx, 0.84, 0);
      const doorRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.042, 8, 18), trimMat);
      doorRing.rotation.y = Math.PI / 2;
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.44, 0.05), trimMat);
      wheel.add(doorRing, bar);
      spinners.push({ mesh: wheel, axis: 'x', speed: sx > 0 ? 1.8 : -1.8 });
      g.add(wheel);
    }
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.045, 6, 16, Math.PI), darkMat);
    frame.position.y = 1.16;
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 22), trimMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.y = 1.5;
    spinners.push({ mesh: coin, axis: 'y', speed: 3.0 });
    bobbers.push({ mesh: coin, baseY: 1.5, amp: 0.06, speed: 3.8 });
    g.add(vault, frame, coin);
  } else if (carId === 'overdrive') {
    // TWIN-FLYWHEEL V-TURBINE SUPERCHARGER + FORE-AND-AFT OVERCLOCK BUS-BARS (100% distinct from Prism!)
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 1.14), darkMat);
    block.position.y = 0.78;
    const magGlow = new THREE.MeshBasicMaterial({ color: '#ff52e0' });
    const yellowGlow = new THREE.MeshBasicMaterial({ color: '#ffe866' });
    // Exposed glowing V-engine supercharger cylinders pumping on top!
    for (const sx of [-0.22, 0.22]) {
      for (const sz of [-0.28, 0.0, 0.28]) {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.42, 8), bodyMat);
        cyl.position.set(sx, 1.16, sz);
        cyl.rotation.z = sx > 0 ? -0.35 : 0.35;
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), yellowGlow);
        cap.position.set(sx * 1.32, 1.36, sz);
        g.add(cyl, cap);
      }
    }
    // Twin Massive Vertical Side Flywheel Turbines spinning furiously on BOTH flanks!
    for (const sx of [-0.5, 0.5]) {
      const wheel = new THREE.Group();
      wheel.position.set(sx, 1.02, 0);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.068, 8, 20), trimMat);
      rim.rotation.y = Math.PI / 2;
      const glowRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 6, 18), magGlow);
      glowRim.rotation.y = Math.PI / 2;
      const spA = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.78, 0.09), trimMat);
      const spB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.78), trimMat);
      wheel.add(rim, glowRim, spA, spB);
      spinners.push({ mesh: wheel, axis: 'x', speed: sx > 0 ? 7.5 : -7.5 });
      g.add(wheel);
    }
    // Twin Glowing Overclock Conduit Bars reaching FORWARD & BACKWARD to both adjacent neighbors!
    for (const sz of [-0.66, 0.66]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.14, 0.18), magGlow);
      bar.position.set(0, 1.16, sz);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 4), yellowGlow);
      tip.rotation.x = sz < 0 ? -Math.PI / 2 : Math.PI / 2;
      tip.position.set(0, 1.16, sz + (sz < 0 ? -0.14 : 0.14));
      g.add(bar, tip);
    }
    g.add(block);
  } else if (carId === 'furnace') {
    // Blast Furnace Smelter + 4 Curved Blast Pipes + Glowing Grates + Churning Lava Dome & Heat Crown
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.4, 0.68, 12), darkMat);
    pot.position.y = 0.82;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.048, 8, 20), trimMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 1.02;
    const grate = new THREE.Mesh(
      new THREE.CylinderGeometry(0.49, 0.49, 0.2, 12),
      new THREE.MeshStandardMaterial({ color: '#ff9638', emissive: '#ff3800', emissiveIntensity: 1.1 })
    );
    grate.position.y = 0.78;
    const lava = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 14, 10),
      new THREE.MeshStandardMaterial({ color: '#ffae42', emissive: '#ff3c00', emissiveIntensity: 1.25, roughness: 0.2 })
    );
    lava.scale.set(1, 0.68, 1);
    lava.position.y = 1.16;
    const heatRing = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.028, 6, 20), new THREE.MeshBasicMaterial({ color: '#ffbf42' }));
    heatRing.rotation.x = Math.PI / 2;
    heatRing.position.y = 1.42;
    for (const sx of [-0.44, 0.44]) {
      for (const sz of [-0.22, 0.22]) {
        const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.62, 8), copperMat);
        vent.position.set(sx, 1.02, sz);
        vent.rotation.z = sx > 0 ? -0.18 : 0.18;
        g.add(vent);
      }
    }
    bobbers.push({ mesh: lava, baseY: 1.16, amp: 0.055, speed: 4.5 });
    spinners.push({ mesh: heatRing, axis: 'z', speed: 3.2 });
    g.add(pot, band, grate, lava, heatRing);
  } else if (carId === 'organ') {
    // Baroque 7-Pipe Royal Steam Organ + Keyboard Console + Twin Sonic Brass Horns + Pulsing Wave Ring
    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.46, 1.04), bodyMat);
    chest.position.y = 0.7;
    const keys = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.24), new THREE.MeshStandardMaterial({ color: '#fff8e8', roughness: 0.4 }));
    keys.position.set(0, 0.96, -0.34);
    const pipeHeights = [0.54, 0.74, 0.96, 1.22, 0.96, 0.74, 0.54];
    pipeHeights.forEach((ph, idx) => {
      const ox = (idx - 3) * 0.135;
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, ph, 10), trimMat);
      pipe.position.set(ox, 0.9 + ph * 0.5, 0.24);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.016, 6, 12), copperMat);
      lip.rotation.x = Math.PI / 2;
      lip.position.set(ox, 0.9 + ph, 0.24);
      g.add(pipe, lip);
    });
    const hornMat = trimMat.clone();
    hornMat.side = THREE.DoubleSide;
    for (const sx of [-0.22, 0.22]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.58, 14, 1, true), hornMat);
      horn.rotation.x = Math.PI / 2;
      horn.position.set(sx, 1.12, -0.36);
      g.add(horn);
    }
    const waveRing = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.035, 8, 24), new THREE.MeshBasicMaterial({ color: '#ffe97d' }));
    waveRing.position.set(0, 1.12, -0.68);
    spinners.push({ mesh: waveRing, axis: 'z', speed: 3.6 });
    g.add(chest, keys, waveRing);
  } else if (carId === 'roulette') {
    // Neon Casino Jackpot Car + 12-Spoke Multicolor Spinning Wheel + Marquee Bulbs + Top Crown
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.38, 1.04), bodyMat);
    stand.position.y = 0.66;
    const bulbMat = new THREE.MeshBasicMaterial({ color: '#fff08a' });
    for (const sx of [-0.47, 0.47]) {
      for (const sz of [-0.36, 0, 0.36]) {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), bulbMat);
        bulb.position.set(sx, 0.86, sz);
        g.add(bulb);
      }
    }
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, 1.28, 0);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 8, 24), trimMat);
    rim.rotation.y = Math.PI / 2;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.18, 12), trimMat);
    hub.rotation.z = Math.PI / 2;
    wheelGroup.add(rim, hub);
    const segColors = ['#ff426b', '#ffd642', '#3ce896', '#4dc8ff', '#b56bff', '#ff8636', '#ff426b', '#ffd642'];
    segColors.forEach((col, idx) => {
      const ang = (idx / segColors.length) * Math.PI * 2;
      const spoke = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.39, 0.14),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.48, roughness: 0.25 })
      );
      spoke.position.set(0, Math.cos(ang) * 0.24, Math.sin(ang) * 0.24);
      spoke.rotation.x = ang;
      wheelGroup.add(spoke);
    });
    const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 4), trimMat);
    pointer.rotation.x = Math.PI;
    pointer.position.set(0, 1.84, 0);
    spinners.push({ mesh: wheelGroup, axis: 'x', speed: 4.8 });
    g.add(stand, wheelGroup, pointer);
  } else if (carId === 'mirror') {
    // TALL BAROQUE FULL-LENGTH SILVER MIRROR FACING FORWARD (unmistakable flat rectangular mirror!)
    const baseBox = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.88), darkMat);
    baseBox.position.y = 0.6;
    const frameOuter = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.14, 0.16), trimMat);
    frameOuter.position.set(0, 1.24, 0.08);
    const glassPane = new THREE.Mesh(
      new THREE.BoxGeometry(0.78, 0.94, 0.2),
      new THREE.MeshStandardMaterial({
        color: '#e0ffff',
        emissive: '#32e8ff',
        emissiveIntensity: 1.0,
        roughness: 0.04,
        metalness: 0.85,
      })
    );
    glassPane.position.set(0, 1.24, 0.08);
    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.24, 4), trimMat);
    crest.rotation.y = Math.PI / 4;
    crest.position.set(0, 1.9, 0.08);
    // Angled bronze back-stand braces supporting the tall standing mirror
    for (const sx of [-0.34, 0.34]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.08), trimMat);
      strut.position.set(sx, 1.04, 0.32);
      strut.rotation.x = -0.45;
      g.add(strut);
    }
    g.add(baseBox, frameOuter, glassPane, crest);
  } else if (carId === 'railgun') {
    // Elongated Twin Gauss Rails + 5 Glowing Accelerator Coils + Dual Capacitor Banks + Swept Tail Fins + Muzzle Orb
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.44, 1.18), bodyMat);
    chassis.position.y = 0.7;
    const coilMat = new THREE.MeshStandardMaterial({ color: '#e2ccff', emissive: '#945cff', emissiveIntensity: 1.1, roughness: 0.15 });
    for (const sx of [-0.16, 0.16]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.15, 1.62), darkMat);
      rail.position.set(sx, 1.08, -0.32);
      rail.rotation.x = 0.11;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.56, 10), trimMat);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(sx * 2.4, 0.84, 0.24);
      g.add(rail, cap);
    }
    for (let k = 0; k < 5; k++) {
      const coil = new THREE.Mesh(new THREE.TorusGeometry(0.25 - k * 0.012, 0.03, 6, 16), coilMat);
      coil.position.set(0, 0.99 + k * 0.034, 0.26 - k * 0.28);
      g.add(coil);
    }
    const muzzleOrb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: '#e0b8ff' }));
    muzzleOrb.position.set(0, 1.18, -1.12);
    bobbers.push({ mesh: muzzleOrb, baseY: 1.18, amp: 0.03, speed: 8.0 });
    for (const sx of [-0.26, 0.26]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.44), trimMat);
      fin.position.set(sx, 1.2, 0.44);
      fin.rotation.x = -0.35;
      fin.rotation.z = sx > 0 ? -0.22 : 0.22;
      g.add(fin);
    }
    g.add(chassis, muzzleOrb);
  } else if (carId === 'vortex') {
    // QUASAR BLACK HOLE: Pitch-Black Event Horizon + Sweeping Flat Accretion Disk + Twin Relativistic Polar Jets!
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 0.28, 12), darkMat);
    ped.position.y = 0.62;
    const hole = new THREE.Mesh(
      new THREE.SphereGeometry(0.34, 18, 14),
      new THREE.MeshStandardMaterial({ color: '#05010a', emissive: '#1e0447', emissiveIntensity: 0.5, roughness: 0.02 })
    );
    hole.position.y = 1.32;
    // Wide flat tilted Saturn-like swirling accretion disk (instantly recognizable black hole silhouette!)
    const diskGroup = new THREE.Group();
    diskGroup.position.y = 1.32;
    diskGroup.rotation.x = 1.32;
    diskGroup.rotation.y = 0.24;
    const innerDisk = new THREE.Mesh(
      new THREE.RingGeometry(0.38, 0.64, 28),
      new THREE.MeshBasicMaterial({ color: '#d878ff', transparent: true, opacity: 0.92, side: THREE.DoubleSide })
    );
    const outerDisk = new THREE.Mesh(
      new THREE.RingGeometry(0.64, 0.82, 28),
      new THREE.MeshBasicMaterial({ color: '#6e2bff', transparent: true, opacity: 0.62, side: THREE.DoubleSide })
    );
    diskGroup.add(innerDisk, outerDisk);
    // Twin glowing relativistic polar quasar jets shooting straight UP & DOWN!
    const jetMat = new THREE.MeshBasicMaterial({ color: '#e6c4ff', transparent: true, opacity: 0.82 });
    const jetUp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72, 10), jetMat);
    jetUp.position.y = 1.82;
    const jetDown = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.52, 10), jetMat);
    jetDown.rotation.x = Math.PI;
    jetDown.position.y = 0.86;
    spinners.push({ mesh: diskGroup, axis: 'z', speed: 5.5 });
    bobbers.push({ mesh: hole, baseY: 1.32, amp: 0.05, speed: 3.0 });
    g.add(ped, hole, diskGroup, jetUp, jetDown);
  } else {
    // Sawblade Ram Car — Sloped Armored Plow + Twin 12-Tooth Circular Saws + Turbo Exhaust Pipes
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.58, 1.14), bodyMat);
    hull.position.y = 0.76;
    const plow = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.52, 4), trimMat);
    plow.rotation.x = -Math.PI / 2;
    plow.rotation.z = Math.PI / 4;
    plow.position.set(0, 0.68, -0.78);
    const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.74, 12), darkMat);
    engine.rotation.x = Math.PI / 2;
    engine.position.set(0, 1.0, 0.08);
    for (const sx of [-0.36, 0.36]) {
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.44, 8), copperMat);
      exhaust.position.set(sx, 1.18, 0.38);
      exhaust.rotation.x = 0.32;
      g.add(exhaust);

      const bladeGroup = new THREE.Group();
      bladeGroup.position.set(sx * 0.9, 0.96, -0.46);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.065, 18), trimMat);
      disc.rotation.z = Math.PI / 2;
      bladeGroup.add(disc);
      for (let t = 0; t < 12; t++) {
        const ang = (t / 12) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.14, 4), steelMat);
        tooth.position.set(0, Math.cos(ang) * 0.42, Math.sin(ang) * 0.42);
        tooth.rotation.x = ang;
        bladeGroup.add(tooth);
      }
      spinners.push({ mesh: bladeGroup, axis: 'x', speed: 8.5 });
      g.add(bladeGroup);
    }
    g.add(hull, plow, engine);
  }

  const baseScale = tier >= 3 ? 1.18 : tier === 2 ? 1.08 : 1.0;
  g.userData.baseScale = baseScale;
  g.userData.wheels = wheels;
  g.userData.spinners = spinners;
  g.userData.bobbers = bobbers;
  g.scale.setScalar(baseScale);
  return g;
}

export function createGateMesh(biome, isBoss, arch = null) {
  const g = new THREE.Group();
  const spinners = [];
  const archId = arch?.id || 'standard';
  const doorColor =
    archId === 'vault'
      ? '#c9932c'
      : archId === 'armored'
      ? '#4f6078'
      : archId === 'steamlock'
      ? '#267856'
      : biome.gateColor;
  const mat = new THREE.MeshStandardMaterial({
    color: doorColor,
    roughness: archId === 'vault' ? 0.24 : 0.46,
    metalness: isBoss || archId !== 'standard' ? 0.64 : 0.28,
  });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#282530', roughness: 0.42, metalness: 0.76 });
  const trimColor =
    archId === 'vault'
      ? '#fff08a'
      : archId === 'armored'
      ? '#d4e2f2'
      : archId === 'steamlock'
      ? '#7affc4'
      : isBoss
      ? '#ffd15c'
      : '#e0b05c';
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.2,
    metalness: 0.9,
    emissive: isBoss || archId === 'vault' ? '#7a4500' : archId === 'steamlock' ? '#145c38' : '#000000',
    emissiveIntensity: 0.52,
  });
  const flameMat = new THREE.MeshStandardMaterial({
    color: archId === 'steamlock' ? '#8effc8' : isBoss ? '#ff7b3b' : '#ffc85c',
    emissive: archId === 'steamlock' ? '#1fd67d' : isBoss ? '#ff3800' : '#ff8c00',
    emissiveIntensity: 1.1,
  });

  const h = isBoss ? 4.35 : 3.05;
  // Twin Fortified Gatehouse Towers with Buttresses, Battlements, Braziers & Banners
  for (const x of [-1.52, 1.52]) {
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.5, 1.24), ironMat);
    basePlinth.position.set(x, 0.25, 0);
    const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.45, h * 0.65, 1.44), ironMat);
    buttress.position.set(x + (x > 0 ? 0.35 : -0.35), h * 0.32, 0);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.86, h, 0.94), mat);
    pillar.position.set(x, h * 0.5, 0);
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.18, 1.04), trimMat);
    band.position.set(x, h * 0.55, 0);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.24, 1.12), trimMat);
    cornice.position.set(x, h, 0);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.64, isBoss ? 1.2 : 0.78, 4), trimMat);
    cap.rotation.y = Math.PI / 4;
    cap.position.set(x, h + (isBoss ? 0.7 : 0.5), 0);
    const brazier = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.24, 8), ironMat);
    brazier.position.set(x * 0.9, h + 0.08, 0.56);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), flameMat);
    flame.position.set(x * 0.9, h + 0.32, 0.56);
    spinners.push({ mesh: flame, axis: 'y', speed: 3.2 });
    g.add(basePlinth, buttress, pillar, band, cornice, cap, brazier, flame);
  }

  // Heavy Riveted Twin-Leaf Gate Doors + Iron Portcullis Bars + Crenellated Lintel
  const door = new THREE.Mesh(new THREE.BoxGeometry(2.26, h * 0.84, 0.48), mat);
  door.position.set(0, h * 0.42, 0);
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.12, h * 0.84, 0.56), trimMat);
  seam.position.set(0, h * 0.42, 0);
  for (const bx of [-0.78, -0.34, 0.34, 0.78]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.09, h * 0.84, 0.56), ironMat);
    bar.position.set(bx, h * 0.42, 0);
    g.add(bar);
  }
  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.22, 0.58), ironMat);
  crossBeam.position.set(0, h * 0.28, 0);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.86, 0.5, 0.82), trimMat);
  lintel.position.set(0, h * 0.89, 0);
  for (let m = -3; m <= 3; m++) {
    const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.72), mat);
    merlon.position.set(m * 0.52, h * 0.89 + 0.36, 0);
    g.add(merlon);
  }

  // Archetype Centerpiece Mechanism
  if (archId === 'vault') {
    const dial = new THREE.Group();
    dial.position.set(0, h * 0.5, 0.36);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.09, 8, 22), trimMat);
    const spA = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.1, 0.1), trimMat);
    const spB = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.1, 0.1), trimMat);
    dial.add(rim, spA, spB);
    spinners.push({ mesh: dial, axis: 'z', speed: 1.6 });
    g.add(dial);
  } else if (archId === 'steamlock') {
    for (const sx of [-0.62, 0.62]) {
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.15, 12), flameMat);
      tank.position.set(sx, h * 0.48, 0.36);
      g.add(tank);
    }
    const valve = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.06, 8, 16), trimMat);
    valve.position.set(0, h * 0.5, 0.4);
    spinners.push({ mesh: valve, axis: 'z', speed: -2.4 });
    g.add(valve);
  } else {
    const sealRing = new THREE.Mesh(new THREE.TorusGeometry(isBoss ? 0.68 : 0.46, 0.06, 8, 20), trimMat);
    sealRing.position.set(0, h * 0.5, 0.34);
    const seal = new THREE.Mesh(
      new THREE.OctahedronGeometry(isBoss ? 0.52 : 0.34, 0),
      new THREE.MeshStandardMaterial({ color: '#ffe49e', emissive: isBoss ? '#ff5520' : '#ffaa38', emissiveIntensity: 1.0 })
    );
    seal.position.set(0, h * 0.5, 0.38);
    spinners.push({ mesh: seal, axis: 'y', speed: 2.2 });
    g.add(sealRing, seal);
  }
  g.add(door, seam, crossBeam, lintel);

  if (archId === 'armored') {
    for (const sy of [h * 0.3, h * 0.58]) {
      for (const sx of [-0.72, 0, 0.72]) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.56, 6), trimMat);
        spike.rotation.x = Math.PI / 2;
        spike.position.set(sx, sy, 0.42);
        g.add(spike);
      }
    }
  }

  if (isBoss) {
    // Grand Triumphal Boss Crown: Twin Counter-Rotating Gears + Crystal Spire + Side War Banners!
    const cogOuter = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.12, 8, 18), trimMat);
    cogOuter.position.set(0, h + 0.62, 0);
    const cogInner = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.08, 8, 12), ironMat);
    cogInner.position.set(0, h + 0.62, 0.1);
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.46, 0), flameMat);
    crest.position.set(0, h + 0.62, 0.12);
    spinners.push({ mesh: cogInner, axis: 'z', speed: -2.2 });
    spinners.push({ mesh: crest, axis: 'y', speed: 2.8 });
    for (const sx of [-2.18, 2.18]) {
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 1.85, 0.06),
        new THREE.MeshStandardMaterial({ color: '#b52828', emissive: '#590808', emissiveIntensity: 0.4, roughness: 0.6 })
      );
      banner.position.set(sx, h * 0.62, 0.36);
      g.add(banner);
    }
    g.add(cogOuter, cogInner, crest);
    g.userData.bossCog = cogOuter;
  }
  g.userData.spinners = spinners;
  return g;
}

export function createEnemyMesh(enemyType, biome, isBoss, arch = null) {
  if (enemyType === 'gate' || !enemyType) return createGateMesh(biome, isBoss, arch);

  const g = new THREE.Group();
  const wheels = [];
  const spinners = [];
  const bobbers = [];
  const darkMat = new THREE.MeshStandardMaterial({ color: '#221e26', roughness: 0.42, metalness: 0.74 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e6be5c', roughness: 0.22, metalness: 0.9 });

  if (enemyType === 'rival') {
    // 2-Car Heavy Imperial Armored Interceptor Train charging head-on (+Z)!
    const ironMat = new THREE.MeshStandardMaterial({ color: '#3d1e28', roughness: 0.34, metalness: 0.78 });
    const glowRed = new THREE.MeshStandardMaterial({ color: '#ff5247', emissive: '#ff1f14', emissiveIntensity: 1.35 });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.38, 3.2), darkMat);
    frame.position.set(0, 0.42, -0.35);
    const boiler = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.62, 1.95, 16), ironMat);
    boiler.rotation.x = Math.PI / 2;
    boiler.position.set(0, 1.08, 0.1);
    for (const bz of [-0.45, 0.1, 0.65]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.048, 8, 18), brassMat);
      band.position.set(0, 1.08, bz);
      g.add(band);
    }
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.46, 1.34, 1.12), ironMat);
    cab.position.set(0, 1.26, -1.32);
    const cabSlit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.64), glowRed);
    cabSlit.position.set(0, 1.46, -1.32);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.16, 1.28), brassMat);
    roof.position.set(0, 1.98, -1.32);
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.18, 0.78, 12), darkMat);
    stack.position.set(0, 1.76, 0.6);
    const stackLip = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.04, 8, 16), brassMat);
    stackLip.rotation.x = Math.PI / 2;
    stackLip.position.set(0, 2.14, 0.6);

    // Saw-toothed Dreadnought Plow + Side Armored Skirts
    const plow = new THREE.Mesh(new THREE.ConeGeometry(0.84, 1.12, 4), brassMat);
    plow.rotation.x = Math.PI / 2;
    plow.rotation.y = Math.PI / 4;
    plow.position.set(0, 0.58, 1.48);
    for (const sx of [-0.42, 0, 0.42]) {
      const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.56, 6), glowRed);
      tusk.rotation.x = Math.PI / 2;
      tusk.position.set(sx, 0.54, 1.74);
      g.add(tusk);
    }
    const headlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 14), glowRed);
    headlamp.rotation.x = Math.PI / 2;
    headlamp.position.set(0, 1.16, 1.1);
    const beamCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.85, 3.0, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ff4238', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide })
    );
    beamCone.rotation.x = -Math.PI / 2;
    beamCone.position.set(0, 1.0, 2.65);

    // Coupled Rear Armored Gun Tender with Rotating Twin Turret!
    const tender = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.02, 1.95), ironMat);
    tender.position.set(0, 0.94, -3.15);
    const turret = new THREE.Group();
    turret.position.set(0, 1.62, -3.15);
    const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.34, 12), brassMat);
    for (const sx of [-0.14, 0.14]) {
      const gun = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.96, 8), darkMat);
      gun.rotation.x = Math.PI / 2;
      gun.position.set(sx, 0.08, 0.45);
      turret.add(gun);
    }
    turret.add(tBase);
    spinners.push({ mesh: turret, axis: 'y', speed: 1.4 });

    g.add(frame, boiler, cab, cabSlit, roof, stack, stackLip, plow, headlamp, beamCone, tender, turret);
    for (const wz of [-3.7, -2.55, -1.4, -0.35, 0.65]) {
      for (const sx of [-0.76, 0.76]) {
        const w = createSpokedWheel(0.32, 0.12, brassMat, darkMat);
        w.position.set(sx, 0.34, wz);
        wheels.push(w);
        g.add(w);
      }
    }
  } else if (enemyType === 'airship') {
    // Dreadnought Sky Raider Zeppelin hovering overhead at y = 3.55!
    const ship = new THREE.Group();
    ship.position.y = 3.55;
    const hullMat = new THREE.MeshStandardMaterial({ color: '#962c24', roughness: 0.34, metalness: 0.38 });
    const armorBand = new THREE.MeshStandardMaterial({ color: '#332b36', roughness: 0.38, metalness: 0.75 });
    const balloon = new THREE.Mesh(new THREE.SphereGeometry(1.26, 22, 16), hullMat);
    balloon.scale.set(0.96, 0.86, 2.38);
    const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.72, 10), brassMat);
    noseCone.rotation.x = Math.PI / 2;
    noseCone.position.z = 3.05;
    for (const sz of [-1.4, -0.5, 0.4, 1.3]) {
      const r = sz === -1.4 || sz === 1.3 ? 0.98 : 1.14;
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(r, 0.068, 8, 22), brassMat);
      stripe.position.z = sz;
      ship.add(stripe);
    }
    // Armored ventral battle gondola + top conning bridge + bomb bay + outrigger propellers
    const topBridge = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.38, 1.1), armorBand);
    topBridge.position.set(0, 1.18, 0.4);
    const gondola = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.66, 2.05), armorBand);
    gondola.position.set(0, -1.28, 0.15);
    const keel = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 1.45), brassMat);
    keel.position.set(0, -1.68, 0.15);
    const winGlow = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.22, 1.48),
      new THREE.MeshBasicMaterial({ color: '#ffe478' })
    );
    winGlow.position.set(0, -1.22, 0.15);
    const finTop = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.92, 1.24), brassMat);
    finTop.position.set(0, 0.84, -2.05);
    const finBot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.68, 0.98), brassMat);
    finBot.position.set(0, -0.78, -2.05);
    const finSide = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.1, 1.1), brassMat);
    finSide.position.set(0, 0, -2.1);
    const spotCone = new THREE.Mesh(
      new THREE.ConeGeometry(1.8, 3.4, 18, 1, true),
      new THREE.MeshBasicMaterial({ color: '#ffe68c', transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false })
    );
    spotCone.position.set(0, -2.75, 0.4);
    ship.add(balloon, noseCone, topBridge, gondola, keel, winGlow, finTop, finBot, finSide, spotCone);

    for (const sx of [-1.42, 1.42]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.12, 0.24), brassMat);
      strut.position.set(sx * 0.72, -0.72, -0.1);
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.76, 10), armorBand);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(sx, -0.72, -0.15);
      const prop = new THREE.Group();
      prop.position.set(sx, -0.72, 0.26);
      for (let b = 0; b < 4; b++) {
        const bl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 1.05, 0.06), brassMat);
        bl.rotation.z = (b / 4) * Math.PI * 2;
        prop.add(bl);
      }
      spinners.push({ mesh: prop, axis: 'z', speed: 14.0 });
      ship.add(strut, pod, prop);
    }
    bobbers.push({ mesh: ship, baseY: 3.55, amp: 0.26, speed: 2.3 });
    g.add(ship);
  } else if (enemyType === 'colossus') {
    // Steam-Titan Track Colossus Boss straddling both rails — Articulated Legs, Chest Furnace,
    // Dual Shoulder Cannons, Rotating Brass Gears, Horned War Helm & Hex Energy Barrier!
    const armorMat = new THREE.MeshStandardMaterial({ color: biome.gateColor, roughness: 0.3, metalness: 0.7 });
    const coreMat = new THREE.MeshStandardMaterial({
      color: biome.accent,
      emissive: biome.accent,
      emissiveIntensity: 1.25,
      roughness: 0.12,
    });
    for (const sx of [-1.82, 1.82]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.56, 1.56), darkMat);
      foot.position.set(sx, 0.28, 0);
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.35, 0.94), armorMat);
      shin.position.set(sx, 1.18, 0);
      const knee = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.98, 12), brassMat);
      knee.rotation.z = Math.PI / 2;
      knee.position.set(sx, 1.9, 0.08);
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.1, 1.02), armorMat);
      thigh.position.set(sx, 2.52, 0);
      const pauldron = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.96, 1.38), brassMat);
      pauldron.position.set(sx * 1.12, 3.68, 0);
      const shoulderGun = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.45, 10), darkMat);
      shoulderGun.rotation.x = Math.PI / 2;
      shoulderGun.position.set(sx * 1.12, 4.18, 0.52);
      const cog = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.11, 8, 14), brassMat);
      cog.rotation.y = Math.PI / 2;
      cog.position.set(sx * 1.44, 3.58, 0);
      spinners.push({ mesh: cog, axis: 'x', speed: sx > 0 ? 2.6 : -2.6 });
      g.add(foot, shin, knee, thigh, pauldron, shoulderGun, cog);
    }
    const torso = new THREE.Mesh(new THREE.BoxGeometry(3.68, 1.78, 1.48), armorMat);
    torso.position.set(0, 3.35, 0);
    const chestRim = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.11, 8, 20), brassMat);
    chestRim.position.set(0, 3.2, 0.76);
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), coreMat);
    core.position.set(0, 3.2, 0.78);
    spinners.push({ mesh: core, axis: 'y', speed: 3.2 });

    // Horned Titan Helm + Glowing Visor
    const head = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.02, 1.16), darkMat);
    head.position.set(0, 4.72, 0.12);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.26, 0.14), coreMat);
    visor.position.set(0, 4.76, 0.72);
    for (const sx of [-0.72, 0.72]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.96, 6), brassMat);
      horn.position.set(sx, 5.25, 0.12);
      horn.rotation.z = sx > 0 ? -0.45 : 0.45;
      g.add(horn);
    }
    const shield = new THREE.Mesh(
      new THREE.CylinderGeometry(2.35, 2.35, 0.16, 6),
      new THREE.MeshBasicMaterial({ color: '#6ef6ff', transparent: true, opacity: 0.42, side: THREE.DoubleSide })
    );
    shield.rotation.x = Math.PI / 2;
    shield.position.set(0, 2.55, 1.38);
    shield.visible = false;
    g.userData.shieldMesh = shield;
    g.add(torso, chestRim, core, head, visor, shield);
  } else if (enemyType === 'loot_car') {
    // Royal Treasure Vault Convoy overflowing with Gold Bars, Gems, Spinning Crown & Twin Plasma Boosters!
    const goldMat = new THREE.MeshStandardMaterial({ color: '#ffd94a', emissive: '#945e00', emissiveIntensity: 0.48, roughness: 0.18, metalness: 0.92 });
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.44, 2.52), darkMat);
    bed.position.y = 0.46;
    const vault = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.86, 1.98), goldMat);
    vault.position.y = 1.04;
    // Overflowing treasure pile: gold bullion & glowing emerald/ruby/sapphire gems!
    const gemCols = ['#ff3864', '#38f2a6', '#4dc8ff', '#ffd94a'];
    for (let k = 0; k < 8; k++) {
      const gem = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.22, 0),
        new THREE.MeshStandardMaterial({ color: gemCols[k % 4], emissive: gemCols[k % 4], emissiveIntensity: 0.65, roughness: 0.12 })
      );
      gem.position.set(((k % 3) - 1) * 0.36, 1.56 + (k % 2) * 0.14, -0.6 + Math.floor(k / 3) * 0.55);
      g.add(gem);
    }
    const coinCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.16, 20), goldMat);
    coinCrown.rotation.x = Math.PI / 2;
    coinCrown.position.y = 2.18;
    const crownHalo = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.045, 8, 22), new THREE.MeshBasicMaterial({ color: '#fff28a' }));
    crownHalo.position.y = 2.18;
    spinners.push({ mesh: coinCrown, axis: 'y', speed: 4.8 });
    spinners.push({ mesh: crownHalo, axis: 'y', speed: -3.2 });
    const flameMat = new THREE.MeshBasicMaterial({ color: '#78f4ff' });
    for (const sx of [-0.38, 0.38]) {
      const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.42, 10), darkMat);
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(sx, 0.78, 1.24);
      const jet = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.1, 8), flameMat);
      jet.rotation.x = Math.PI / 2;
      jet.position.set(sx, 0.78, 1.88);
      bobbers.push({ mesh: jet, baseY: 0.78, amp: 0.05, speed: 18 });
      g.add(nozzle, jet);
    }
    for (const wz of [-0.78, 0.78]) {
      for (const sx of [-0.74, 0.74]) {
        const w = createSpokedWheel(0.3, 0.12, goldMat, darkMat);
        w.position.set(sx, 0.32, wz);
        wheels.push(w);
        g.add(w);
      }
    }
    g.add(bed, vault, coinCrown, crownHalo);
  }

  g.userData.wheels = wheels;
  g.userData.spinners = spinners;
  g.userData.bobbers = bobbers;
  g.userData.enemyType = enemyType;
  return g;
}
