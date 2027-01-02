import * as THREE from 'three';

/** Deterministic spatial hash in [0, 1) for organic non-repetitive scenery placement */
export function sceneryHash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Rich 512x512 Painterly Procedural Ground Texture with organic topography washes,
 * meadow/snow/sand contours, shimmering water/lava veins, cobblestones & micro-flora!
 */
export function createRichTerrainTexture(biome) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = biome.groundColor;
  ctx.fillRect(0, 0, 512, 512);

  const drawWrapped = (fn) => {
    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        fn(ox, oy);
      }
    }
  };

  const drawWrappedBlob = (cx, cy, r, col, alpha) => {
    drawWrapped((ox, oy) => {
      const g = ctx.createRadialGradient(cx + ox, cy + oy, 0, cx + ox, cy + oy, r);
      g.addColorStop(0, col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = alpha;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
      ctx.fill();
    });
  };

  // Multi-layer watercolor topography washes
  for (let i = 0; i < 24; i++) {
    const cx = (i * 137 + 41) % 512;
    const cy = (i * 193 + 67) % 512;
    const r = 48 + (i % 6) * 26;
    const col = i % 3 === 0 ? biome.accent : biome.groundAccent;
    drawWrappedBlob(cx, cy, r, col, i % 3 === 0 ? 0.14 : 0.34);
  }

  // Subtle tile-safe contour rings / terrain strata lines
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = biome.groundAccent;
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 8; i++) {
    const cx = (i * 163 + 55) % 512;
    const cy = (i * 119 + 83) % 512;
    const rx = 55 + (i % 3) * 32;
    const ry = 28 + (i % 4) * 14;
    for (const ox of [-512, 0, 512]) {
      for (const oy of [-512, 0, 512]) {
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, rx, ry, (i * 0.45) % Math.PI, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }

  if (biome.id === 'mirror') {
    for (let i = 0; i < 52; i++) {
      ctx.globalAlpha = 0.24 + (i % 3) * 0.08;
      ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#ffe8c2';
      const x = (i * 89) % 512;
      const y = (i * 131) % 512;
      const w = 26 + (i % 5) * 14;
      drawWrapped((ox, oy) => ctx.fillRect(x + ox, y + oy, w, 2.2));
    }
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < 12; i++) {
      const cx = (i * 97 + 20) % 512;
      const cy = (i * 149 + 33) % 512;
      const rx = 34 + (i % 3) * 18;
      const ry = 12 + (i % 3) * 5;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
  } else if (biome.id === 'volcano') {
    for (let i = 0; i < 6; i++) {
      const y0 = i * 86 + 22;
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = '#ff4800';
      ctx.lineWidth = 7.5;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      ctx.bezierCurveTo(130, y0 + 44, 260, y0 - 40, 390, y0 + 22);
      ctx.bezierCurveTo(450, y0 + 36, 490, y0 - 12, 512, y0);
      ctx.stroke();

      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = '#ffe078';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
  } else if (biome.id === 'emerald') {
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = 0.36;
      ctx.fillStyle = i % 3 === 0 ? '#78ffd6' : i % 3 === 1 ? '#a8ffe8' : '#2f8a68';
      const cx = (i * 89 + 11) % 512;
      const cy = (i * 151 + 29) % 512;
      const r = 2.2 + (i % 4) * 1.4;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (biome.id === 'sakura') {
    for (let i = 0; i < 140; i++) {
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = i % 3 === 0 ? '#ffe6f4' : i % 3 === 1 ? '#ff94c8' : '#ffd1e8';
      const cx = (i * 79 + 17) % 512;
      const cy = (i * 131 + 23) % 512;
      const rot = (i * 0.65) % Math.PI;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, 4.8, 2.2, rot, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (biome.id === 'coral') {
    ctx.globalAlpha = 0.32;
    ctx.strokeStyle = '#7afff5';
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 16; i++) {
      const cx = (i * 107 + 31) % 512;
      const cy = (i * 73 + 47) % 512;
      const rx = 42 + (i % 3) * 20;
      const ry = 22 + (i % 4) * 9;
      const rot = i * 0.5;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, rx, ry, rot, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
  } else if (biome.id === 'clockwork') {
    // Ornate Victorian inlaid brass cobblestone & compass medallions
    ctx.globalAlpha = 0.16;
    ctx.strokeStyle = '#d4a652';
    ctx.lineWidth = 1.2;
    for (let g = 0; g < 512; g += 64) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.28;
    ctx.strokeStyle = '#f5ce74';
    ctx.lineWidth = 1.8;
    for (let x = 128; x < 512; x += 256) {
      for (let y = 128; y < 512; y += 256) {
        ctx.beginPath();
        ctx.arc(x, y, 78, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(x, y, 36, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  } else if (biome.id === 'astral') {
    for (let i = 0; i < 180; i++) {
      ctx.globalAlpha = 0.26 + (i % 4) * 0.17;
      ctx.fillStyle = i % 4 === 0 ? '#ffe899' : i % 2 === 0 ? '#d4b8ff' : '#8cecff';
      const cx = (i * 83 + 19) % 512;
      const cy = (i * 137 + 41) % 512;
      const r = 1.2 + (i % 3) * 0.9;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, r, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (biome.id === 'forest') {
    // Lush sunlit woodland meadow: mossy glades, wildflowers & dappled golden sunlight patches (strictly 512px wrapped)
    for (let i = 0; i < 95; i++) {
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = i % 4 === 0 ? '#9be06e' : i % 2 === 0 ? '#2b5e32' : '#6ab352';
      const cx = (i * 89 + 17) % 512;
      const cy = (i * 137 + 29) % 512;
      const rx = 18 + (i % 4) * 8;
      const ry = 10 + (i % 3) * 5;
      const rot = i * 0.4;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    for (let i = 0; i < 75; i++) {
      ctx.globalAlpha = 0.65;
      ctx.fillStyle = i % 3 === 0 ? '#fff28c' : i % 3 === 1 ? '#ffffff' : '#ff9eb8';
      const cx = (i * 73 + 19) % 512;
      const cy = (i * 151 + 43) % 512;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, 2.2, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (biome.id === 'town') {
    // Countryside golden wheat fields, plowed dark-earth furrow stripes & emerald rice paddies (strictly 512px wrapped)
    const plots = [
      [0, 0, 240, 240, '#d9b85b', '#b89438', 16],
      [256, 0, 240, 240, '#72a34b', '#527d32', 20],
      [0, 256, 240, 240, '#966d46', '#704d2c', 14],
      [256, 256, 240, 240, '#ccb052', '#a88a32', 16],
    ];
    for (const [px, py, pw, ph, fill, furrow, step] of plots) {
      ctx.globalAlpha = 0.34;
      ctx.fillStyle = fill;
      ctx.fillRect(px, py, pw, ph);
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = furrow;
      ctx.lineWidth = 2.4;
      for (let fy = py + step; fy < py + ph; fy += step) {
        ctx.beginPath();
        ctx.moveTo(px + 6, fy);
        ctx.lineTo(px + pw - 6, fy);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 0.18;
    ctx.strokeStyle = '#635345';
    ctx.lineWidth = 3;
    for (const g of [0, 256, 512]) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
    }
  } else if (biome.id === 'savanna') {
    // Sun-baked golden savanna plains, wrapped ochre wildlife migration trails & swaying dry grass tufts
    for (let i = 0; i < 14; i++) {
      const cx = (i * 149 + 37) % 512;
      const cy = (i * 193 + 61) % 512;
      drawWrappedBlob(cx, cy, 52 + (i % 4) * 22, i % 3 === 0 ? '#e3c46b' : '#a87d34', 0.34);
    }
    ctx.globalAlpha = 0.26;
    ctx.strokeStyle = '#8c5e2a';
    ctx.lineWidth = 9;
    for (let row = 0; row < 4; row++) {
      const yBase = row * 128 + 44;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const y = yBase + Math.sin((x / 512) * Math.PI * 2 + row * 1.4) * 18;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 95; i++) {
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = i % 3 === 0 ? '#f2da85' : i % 3 === 1 ? '#6e8c32' : '#b88c38';
      const cx = (i * 83 + 17) % 512;
      const cy = (i * 137 + 29) % 512;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, 9 + (i % 3) * 4, 3.2, (i * 0.4) % Math.PI, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (biome.id === 'autumn') {
    // Crimson & golden fallen maple leaf carpet + mossy mountain stones (strictly 512px wrapped)
    for (let i = 0; i < 16; i++) {
      const cx = (i * 139 + 29) % 512;
      const cy = (i * 181 + 43) % 512;
      drawWrappedBlob(cx, cy, 44 + (i % 4) * 20, i % 3 === 0 ? '#d95326' : i % 3 === 1 ? '#e89d38' : '#7a331d', 0.34);
    }
    for (let i = 0; i < 130; i++) {
      ctx.globalAlpha = 0.56;
      ctx.fillStyle = i % 4 === 0 ? '#ff6433' : i % 4 === 1 ? '#ffbe42' : i % 4 === 2 ? '#c42e25' : '#ff9138';
      const cx = (i * 83 + 17) % 512;
      const cy = (i * 137 + 23) % 512;
      const rot = (i * 0.55) % Math.PI;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, 5.4, 2.8, rot, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (biome.id === 'oasis') {
    // Golden desert dunes, wind ripples & sandstone caravan trails (strictly 512px wrapped)
    for (let i = 0; i < 14; i++) {
      const cx = (i * 149 + 31) % 512;
      const cy = (i * 197 + 53) % 512;
      drawWrappedBlob(cx, cy, 52 + (i % 4) * 22, i % 3 === 0 ? '#f5d98c' : '#c99749', 0.36);
    }
    ctx.globalAlpha = 0.25;
    ctx.strokeStyle = '#fff0be';
    ctx.lineWidth = 2.6;
    for (let row = 0; row < 8; row++) {
      const yBase = row * 64 + 26;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const y = yBase + Math.sin((x / 512) * Math.PI * 4 + row * 0.8) * 10;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else if (biome.id === 'glacier') {
    // Arctic turquoise sea with floating white ice floe plates & shimmering crystalline cracks (strictly 512px wrapped)
    for (let i = 0; i < 20; i++) {
      const cx = (i * 131 + 29) % 512;
      const cy = (i * 173 + 47) % 512;
      const rx = 26 + (i % 4) * 14;
      const ry = 18 + (i % 3) * 11;
      const rot = (i * 0.45) % Math.PI;
      ctx.globalAlpha = i % 3 === 0 ? 0.56 : 0.38;
      ctx.fillStyle = i % 2 === 0 ? '#e8fbff' : '#a8efff';
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    ctx.globalAlpha = 0.26;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 18; i++) {
      const cx = (i * 97 + 19) % 512;
      const cy = (i * 151 + 37) % 512;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.moveTo(cx + ox - 20, cy + oy);
        ctx.lineTo(cx + ox + 20, cy + oy + 8);
        ctx.stroke();
      });
    }
  } else if (biome.id === 'coast') {
    // Strictly periodic sunlit coastal sand dunes, wrapped turquoise tide-pool glints & tiny beach shells
    for (let i = 0; i < 12; i++) {
      const cx = (i * 149 + 37) % 512;
      const cy = (i * 197 + 61) % 512;
      const r = 46 + (i % 4) * 20;
      drawWrappedBlob(cx, cy, r, i % 3 === 0 ? '#f7e5be' : '#d6b47e', 0.32);
    }
    // Periodic wind-swept sand ripple curves (exact 512px horizontal periodicity: y(0) === y(512))
    ctx.globalAlpha = 0.24;
    ctx.strokeStyle = '#f9edd0';
    ctx.lineWidth = 2.4;
    for (let row = 0; row < 8; row++) {
      const yBase = row * 64 + 28;
      const phase = row * 0.9;
      ctx.beginPath();
      for (let x = 0; x <= 512; x += 16) {
        const y = yBase + Math.sin((x / 512) * Math.PI * 4 + phase) * 9;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // Wrapped warm seashells, pebbles & sunlit sand sparkles
    for (let i = 0; i < 64; i++) {
      const px = (i * 83 + 29) % 512;
      const py = (i * 139 + 47) % 512;
      const rx = 2.5 + (i % 3) * 1.4;
      ctx.globalAlpha = i % 3 === 0 ? 0.55 : 0.36;
      ctx.fillStyle = i % 3 === 0 ? '#fff9eb' : i % 3 === 1 ? '#e8b98a' : '#8ce4f2';
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.arc(px + ox, py + oy, rx, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else if (biome.id === 'metro') {
    // Sleek nocturnal city asphalt grid with glowing neon streetlane markings & plaza tiles!
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = '#6378a6';
    ctx.lineWidth = 2;
    for (let g = 0; g < 512; g += 64) {
      ctx.beginPath();
      ctx.moveTo(g, 0);
      ctx.lineTo(g, 512);
      ctx.moveTo(0, g);
      ctx.lineTo(512, g);
      ctx.stroke();
    }
    for (let i = 0; i < 36; i++) {
      ctx.globalAlpha = 0.38;
      ctx.fillStyle = i % 3 === 0 ? '#4df6ff' : i % 3 === 1 ? '#ff52b4' : '#ffe066';
      const x = (i * 128 + 20) % 512;
      const y = (i * 96 + 12) % 512;
      drawWrapped((ox, oy) => ctx.fillRect(x + ox, y + oy, 18, 4));
    }
  } else if (biome.id === 'canyon') {
    // Layered desert sandstone ripples & red-rock pebble scatter (strictly 512px wrapped)
    for (let i = 0; i < 75; i++) {
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = i % 2 === 0 ? '#f0a668' : '#7a2c1c';
      const cx = (i * 97 + 19) % 512;
      const cy = (i * 143 + 31) % 512;
      const rx = 16 + (i % 4) * 9;
      const ry = 5 + (i % 3) * 3;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, rx, ry, 0.25, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  } else {
    // Alpine / Cloud: crisp snowdrifts & twinkling frost sparkles (strictly 512px wrapped)
    for (let i = 0; i < 85; i++) {
      ctx.globalAlpha = 0.26;
      ctx.fillStyle = i % 3 === 0 ? '#ffffff' : biome.groundAccent;
      const cx = (i * 107 + 23) % 512;
      const cy = (i * 149 + 17) % 512;
      const rx = 22 + (i % 5) * 9;
      const ry = 9 + (i % 4) * 4;
      const rot = (i * 0.35) % Math.PI;
      drawWrapped((ox, oy) => {
        ctx.beginPath();
        ctx.ellipse(cx + ox, cy + oy, rx, ry, rot, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    for (let i = 0; i < 70; i++) {
      ctx.globalAlpha = 0.55;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc((i * 73 + 13) % 512, (i * 157 + 41) % 512, 1.4 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(22, 22);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 3D Sculpted Ground Relief Features (rolling hills, frozen lakes, lava lagoons,
 * stepped canyon terraces, cloud banks, mossy knolls, brass foundry decks) that break
 * the flatness of the ground plane into a lush undulating 3D world!
 */
export function createTerrainFeature(biome, variant, mat, seed = 0) {
  const g = new THREE.Group();
  const style = biome.propStyle;
  const v = ((variant % 4) + 4) % 4;
  const accentMat = new THREE.MeshStandardMaterial({
    color: biome.accent || '#ffe28a',
    emissive: biome.accent || '#ffe28a',
    emissiveIntensity: 0.45,
    roughness: 0.28,
  });
  const hillMat = new THREE.MeshStandardMaterial({
    color: biome.groundAccent || biome.propColor,
    roughness: 0.84,
  });
  const darkRock = new THREE.MeshStandardMaterial({
    color: biome.horizonColor || '#435368',
    roughness: 0.88,
  });

  if (style === 'forest') {
    if (v === 0 || v === 2) {
      const knoll = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMat);
      knoll.scale.set(1.3, 0.48, 1.4);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 0), darkRock);
      rock.scale.set(1.2, 0.65, 1.1);
      rock.position.set(0.9, 0.72, 0.35);
      const bushMat = new THREE.MeshStandardMaterial({ color: '#2b7d3e', roughness: 0.78 });
      for (const [bx, bz, br] of [[-1.1, 0.6, 0.85], [0.5, -1.1, 0.78], [-0.4, -0.4, 0.92]]) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(br, 1), bushMat);
        bush.position.set(bx, 0.85, bz);
        g.add(bush);
      }
      g.add(knoll, rock);
    } else {
      const pond = new THREE.Mesh(
        new THREE.CircleGeometry(2.5, 14),
        new THREE.MeshStandardMaterial({ color: '#38a8c4', roughness: 0.14, metalness: 0.38 })
      );
      pond.rotation.x = -Math.PI / 2;
      pond.position.y = 0.05;
      const bank = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.28, 6, 14), darkRock);
      bank.rotation.x = Math.PI / 2;
      bank.position.y = 0.08;
      g.add(pond, bank);
      g.userData.waterRadius = 3.2;
    }
  } else if (style === 'town') {
    const soilMat = new THREE.MeshStandardMaterial({ color: '#78502e', roughness: 0.92 });
    const wheatMat = new THREE.MeshStandardMaterial({ color: '#e6c24c', roughness: 0.76 });
    const riceMat = new THREE.MeshStandardMaterial({ color: '#58a846', roughness: 0.72 });
    const fenceMat = new THREE.MeshStandardMaterial({ color: '#7a4d29', roughness: 0.85 });
    if (v === 0 || v === 2) {
      // Sculpted Golden Wheat Field with Raised Crop Furrows & Wooden Pasture Fence
      const plot = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 6.2), soilMat);
      plot.position.y = 0.09;
      g.add(plot);
      for (let r = -2; r <= 2; r++) {
        const crop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 5.6), v === 0 ? wheatMat : riceMat);
        crop.position.set(r * 0.96, 0.34, 0);
        g.add(crop);
      }
      for (const sx of [-2.6, 2.6]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 6.1), fenceMat);
        rail.position.set(sx, 0.56, 0);
        g.add(rail);
        for (const sz of [-2.8, 0, 2.8]) {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.68, 0.12), fenceMat);
          post.position.set(sx, 0.34, sz);
          g.add(post);
        }
      }
    } else {
      // Terraced Sunlit Rice Paddy / Irrigated Farmland Plot with Bund Wall
      const bund = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 5.6), new THREE.MeshStandardMaterial({ color: '#8f7d6a', roughness: 0.85 }));
      bund.position.y = 0.12;
      const water = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.12, 5.05), new THREE.MeshStandardMaterial({ color: '#58b8c9', roughness: 0.18, metalness: 0.32 }));
      water.position.y = 0.22;
      g.add(bund, water);
      for (let r = -1.5; r <= 1.5; r += 1) {
        const shoots = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.3, 4.4), riceMat);
        shoots.position.set(r * 1.05, 0.34, 0);
        g.add(shoots);
      }
      g.userData.waterRadius = 3.6;
    }
  } else if (style === 'savanna') {
    const ochre = new THREE.MeshStandardMaterial({ color: '#a86932', roughness: 0.86 });
    const dryGrass = new THREE.MeshStandardMaterial({ color: '#d4b24e', roughness: 0.82 });
    if (v === 0 || v === 2) {
      // Sun-Baked Savanna Watering Hole ringed with Ochre Mud & Grass Tufts
      const mud = new THREE.Mesh(new THREE.TorusGeometry(2.65, 0.42, 6, 16), ochre);
      mud.rotation.x = Math.PI / 2;
      mud.position.y = 0.08;
      const water = new THREE.Mesh(new THREE.CircleGeometry(2.55, 16), new THREE.MeshStandardMaterial({ color: '#3aa3ba', roughness: 0.15, metalness: 0.35 }));
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.05;
      g.add(mud, water);
      g.userData.waterRadius = 3.3;
    } else {
      // Iconic Savanna Kopje Granite Boulder Outcrop & Golden Grass Knoll
      const mound = new THREE.Mesh(new THREE.SphereGeometry(2.8, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.5), dryGrass);
      mound.scale.set(1.25, 0.32, 1.3);
      const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.45, 0), ochre);
      b1.scale.set(1.3, 0.72, 1.15);
      b1.position.set(-0.35, 0.78, 0.15);
      const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92, 0), darkRock);
      b2.scale.set(1.2, 0.65, 1.0);
      b2.position.set(1.15, 0.52, -0.45);
      g.add(mound, b1, b2);
    }
  } else if (style === 'autumn') {
    const crimson = new THREE.MeshStandardMaterial({ color: '#cf3825', roughness: 0.72 });
    const goldLeaf = new THREE.MeshStandardMaterial({ color: '#eb9e2f', roughness: 0.72 });
    if (v === 0 || v === 2) {
      const knoll = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMat);
      knoll.scale.set(1.25, 0.46, 1.35);
      for (const [bx, bz, m] of [[-1.0, 0.5, crimson], [0.9, -0.4, goldLeaf], [0.0, -0.9, crimson]]) {
        const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.88, 1), m);
        bush.position.set(bx, 0.82, bz);
        g.add(bush);
      }
      g.add(knoll);
    } else {
      // Steaming Mountain Hot-Spring Onsen Pool ringed with mossy boulders
      const rim = new THREE.Mesh(new THREE.TorusGeometry(2.45, 0.36, 6, 14), darkRock);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.12;
      const pool = new THREE.Mesh(new THREE.CircleGeometry(2.35, 14), new THREE.MeshStandardMaterial({ color: '#6ee6e8', emissive: '#1e6c78', emissiveIntensity: 0.35, roughness: 0.14 }));
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.06;
      g.add(rim, pool);
      g.userData.waterRadius = 3.15;
    }
  } else if (style === 'oasis') {
    const sandMat = new THREE.MeshStandardMaterial({ color: '#e6c278', roughness: 0.82 });
    if (v === 0 || v === 2) {
      const dune = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), sandMat);
      dune.scale.set(1.35, 0.36, 1.55);
      g.add(dune);
    } else {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.36, 6, 16), sandMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.08;
      const water = new THREE.Mesh(new THREE.CircleGeometry(2.5, 16), new THREE.MeshStandardMaterial({ color: '#28bdd6', roughness: 0.12, metalness: 0.4 }));
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.05;
      g.add(rim, water);
      g.userData.waterRadius = 3.25;
    }
  } else if (style === 'glacier') {
    const iceWhite = new THREE.MeshStandardMaterial({ color: '#eefaff', roughness: 0.42 });
    const iceCyan = new THREE.MeshStandardMaterial({ color: '#6ce2f7', roughness: 0.22, metalness: 0.25 });
    const floe = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.2, 0.42, 7), iceWhite);
    floe.scale.set(1.2, 1, 1.35);
    floe.position.y = 0.18;
    const ridge = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), iceCyan);
    ridge.scale.set(1.25, 0.72, 0.95);
    ridge.position.set(0.45, 0.78, -0.2);
    g.add(floe, ridge);
  } else if (style === 'coast') {
    if (v === 0 || v === 2) {
      const bank = new THREE.Mesh(new THREE.SphereGeometry(2.8, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), new THREE.MeshStandardMaterial({ color: '#edd4a6', roughness: 0.82 }));
      bank.scale.set(1.2, 0.24, 1.3);
      const cove = new THREE.Mesh(new THREE.CircleGeometry(2.0, 14), new THREE.MeshStandardMaterial({ color: '#28bdd9', roughness: 0.12, metalness: 0.35 }));
      cove.rotation.x = -Math.PI / 2;
      cove.position.set(0.3, 0.06, 0);
      g.add(bank, cove);
      g.userData.waterRadius = 3.2;
    } else {
      const foam = new THREE.Mesh(
        new THREE.RingGeometry(1.5, 2.25, 16),
        new THREE.MeshBasicMaterial({ color: '#f2fcff', transparent: true, opacity: 0.45, side: THREE.DoubleSide })
      );
      foam.rotation.x = -Math.PI / 2;
      foam.position.y = 0.05;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 0), darkRock);
      rock.scale.set(1.3, 0.52, 1.1);
      rock.position.y = 0.38;
      g.add(foam, rock);
    }
  } else if (style === 'metro') {
    // Dense Multi-Tower Metropolitan Skyscraper City Block with Glowing Window Rows & Neon Crowns!
    const deck = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.32, 6.2), darkRock);
    deck.position.y = 0.16;
    const glassA = new THREE.MeshStandardMaterial({ color: '#243456', metalness: 0.72, roughness: 0.24 });
    const glassB = new THREE.MeshStandardMaterial({ color: '#33466e', metalness: 0.65, roughness: 0.28 });
    const warmWin = new THREE.MeshBasicMaterial({ color: '#ffe38c' });
    const pinkGlow = new THREE.MeshBasicMaterial({ color: '#ff52b4' });
    const towers =
      v === 0 ? [[-1.1, -1.1, 2.2, 9.6, 2.2, glassA, accentMat], [1.2, 1.1, 2.0, 6.8, 2.2, glassB, pinkGlow]]
      : v === 1 ? [[0, 0, 2.6, 11.4, 2.6, glassA, pinkGlow], [1.5, -1.5, 1.6, 5.4, 1.6, glassB, accentMat]]
      : [[-1.0, 1.0, 2.1, 8.2, 2.1, glassB, accentMat], [1.1, -1.0, 2.2, 10.2, 2.0, glassA, pinkGlow]];
    g.add(deck);
    for (const [tx, tz, tw, th, td, tMat, crownMat] of towers) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), tMat);
      b.position.set(tx, th * 0.5 + 0.2, tz);
      const crown = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.12, 0.24, td + 0.12), crownMat);
      crown.position.set(tx, th + 0.24, tz);
      const bands = Math.min(6, Math.floor(th / 1.5));
      for (let f = 0; f < bands; f++) {
        const wBand = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.08, 0.24, td * 0.78), f % 2 === 0 ? warmWin : accentMat);
        wBand.position.set(tx, 1.3 + f * 1.45, tz);
        g.add(wBand);
      }
      g.add(b, crown);
    }
  } else if (style === 'cactus') {
    if (v === 0 || v === 2) {
      // Stepped Canyon Sandstone Ledge Terrace (compact footprint so edges stay clear of rail ballast)
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.3, 0.9, 7), hillMat);
      t1.scale.set(1.15, 1, 1.25);
      t1.position.y = 0.45;
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.3, 0.75, 7), darkRock);
      t2.scale.set(1.1, 1, 1.2);
      t2.position.set(-0.35, 1.2, 0.25);
      g.add(t1, t2);
    } else if (v === 1) {
      // Desert Oasis Pool ringed with reeds & boulders
      const rim = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.32, 6, 14), hillMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.08;
      const water = new THREE.Mesh(
        new THREE.CircleGeometry(2.3, 14),
        new THREE.MeshStandardMaterial({ color: '#42b8c4', roughness: 0.14, metalness: 0.35 })
      );
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.05;
      g.add(rim, water);
      g.userData.waterRadius = 3.1;
    } else {
      // Red-Rock Boulder Outcrop Cluster
      for (const [ox, oz, r] of [[0, 0, 1.4], [1.4, 0.7, 0.9], [-1.1, -0.6, 0.78]]) {
        const b = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), darkRock);
        b.scale.set(1.3, 0.55, 1.15);
        b.position.set(ox, r * 0.32, oz);
        g.add(b);
      }
    }
  } else if (style === 'mirror') {
    if (v === 0 || v === 2) {
      // Low Mossy Tidal Sandbar Islet with Sea-Grass Tufts
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.0, 0.45, 9), hillMat);
      bar.scale.set(1.2, 1, 1.3);
      bar.position.y = 0.22;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), darkRock);
      stone.scale.set(1.2, 0.5, 1.1);
      stone.position.set(0.75, 0.55, 0.35);
      g.add(bar, stone);
    } else {
      // Shimmering Starlight Water Ripple Ring & Floating Lily Pads
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.4, 2.3, 18),
        new THREE.MeshBasicMaterial({ color: '#e8faff', transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.04;
      g.add(ring);
    }
  } else if (style === 'cloud') {
    // Sculpted Billowing 3D Cumulus Cloud Bank with Golden Rim Highlight
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#f7fbff', roughness: 0.78 });
    for (const [ox, oy, oz, r] of [[0, 0.55, 0, 2.1], [1.7, 0.35, 0.6, 1.5], [-1.6, 0.4, -0.5, 1.45], [0.4, 0.85, -0.8, 1.35]]) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), cloudMat);
      puff.scale.set(1.25, 0.55, 1.15);
      puff.position.set(ox, oy, oz);
      g.add(puff);
    }
  } else if (style === 'spire') {
    if (v === 0 || v === 2) {
      // Basalt Hex-Column Volcanic Terrace
      for (const [ox, oz, h] of [[0, 0, 1.35], [1.1, 0.5, 0.95], [-1.0, 0.6, 1.05], [0.3, -1.1, 0.82]]) {
        const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, h, 6), darkRock);
        hex.position.set(ox, h * 0.5, oz);
        g.add(hex);
      }
    } else {
      // Glowing Molten Magma Lagoon Crust
      const crust = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.42, 6, 12), darkRock);
      crust.rotation.x = Math.PI / 2;
      crust.position.y = 0.14;
      const pool = new THREE.Mesh(new THREE.CircleGeometry(2.05, 12), new THREE.MeshBasicMaterial({ color: '#ff641a' }));
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.06;
      const core = new THREE.Mesh(new THREE.CircleGeometry(1.05, 10), new THREE.MeshBasicMaterial({ color: '#ffdb6e' }));
      core.rotation.x = -Math.PI / 2;
      core.position.y = 0.08;
      g.add(crust, pool, core);
      g.userData.waterRadius = 3.0;
    }
  } else if (style === 'emerald') {
    if (v === 0 || v === 2) {
      // Rolling Mossy Forest Knoll with Glowing Crystal Moss
      const knoll = new THREE.Mesh(new THREE.SphereGeometry(3.2, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMat);
      knoll.scale.set(1.25, 0.42, 1.45);
      const glow = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), accentMat);
      glow.position.set(0.6, 1.15, 0.2);
      g.add(knoll, glow);
    } else {
      // Glowing Emerald Spirit Spring
      const pool = new THREE.Mesh(
        new THREE.CircleGeometry(2.4, 14),
        new THREE.MeshBasicMaterial({ color: '#42f2c8', transparent: true, opacity: 0.55 })
      );
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.05;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.25, 6, 14), hillMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.08;
      g.add(pool, ring);
      g.userData.waterRadius = 3.0;
    }
  } else if (style === 'sakura') {
    if (v === 0 || v === 2) {
      // Soft Cherry-Petal Draped Garden Mound with Mossy Zen Stones
      const mound = new THREE.Mesh(new THREE.SphereGeometry(3.0, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMat);
      mound.scale.set(1.3, 0.38, 1.45);
      const zen = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), darkRock);
      zen.scale.set(1.2, 0.72, 1.0);
      zen.position.set(0.9, 0.85, 0.3);
      g.add(mound, zen);
    } else {
      // Koi Garden Pond with Stepping Stones & Pink Lotus
      const pond = new THREE.Mesh(
        new THREE.CircleGeometry(2.35, 16),
        new THREE.MeshStandardMaterial({ color: '#2b4a6e', roughness: 0.14, metalness: 0.42 })
      );
      pond.rotation.x = -Math.PI / 2;
      pond.position.y = 0.05;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.24, 6, 16), darkRock);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.08;
      for (const [lx, lz] of [[0.5, 0.4], [-0.8, -0.3], [0.1, -0.9]]) {
        const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 8), new THREE.MeshStandardMaterial({ color: '#3b8c58' }));
        pad.position.set(lx, 0.08, lz);
        g.add(pad);
      }
      g.add(pond, rim);
      g.userData.waterRadius = 3.05;
    }
  } else if (style === 'crystal') {
    // Faceted Amethyst Nebula Rock Shelf & Glowing Starlight Rune Circle
    const shelf = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.0, 0.85, 6), darkRock);
    shelf.scale.set(1.15, 1, 1.3);
    shelf.position.y = 0.42;
    const rune = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.08, 6, 20), accentMat);
    rune.rotation.x = Math.PI / 2;
    rune.position.y = 0.88;
    g.add(shelf, rune);
  } else if (style === 'coral') {
    // Sculpted Coral Sandbar Dune & Seafloor Rock Reef
    const dune = new THREE.Mesh(new THREE.SphereGeometry(2.9, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), hillMat);
    dune.scale.set(1.2, 0.38, 1.3);
    const reef = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85, 0), accentMat);
    reef.scale.set(1.1, 0.6, 1.1);
    reef.position.set(-0.6, 0.85, 0.4);
    g.add(dune, reef);
  } else if (style === 'clockwork') {
    // Raised Riveted Brass Industrial Grate Platform with Glowing Steam Vent
    const goldMat = new THREE.MeshStandardMaterial({ color: '#d4a64a', metalness: 0.82, roughness: 0.28 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.42, 5.2), darkRock);
    deck.position.y = 0.21;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(4.65, 0.14, 5.45), goldMat);
    rim.position.y = 0.44;
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.32, 10), goldMat);
    vent.position.set(0.6, 0.6, 0.4);
    g.add(deck, rim, vent);
  } else {
    // Aurora Alpine: Rolling Snowdrifts + Shimmering Frozen Glacier Ice Ponds!
    if (v === 0 || v === 2) {
      const snowMat = new THREE.MeshStandardMaterial({ color: '#edf6ff', roughness: 0.74 });
      const hill = new THREE.Mesh(new THREE.SphereGeometry(2.9, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), snowMat);
      hill.scale.set(1.2, 0.4, 1.35);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9, 0), darkRock);
      rock.scale.set(1.15, 0.65, 1.0);
      rock.position.set(-1.0, 0.55, 0.45);
      g.add(hill, rock);
    } else {
      const ice = new THREE.Mesh(
        new THREE.CircleGeometry(2.7, 16),
        new THREE.MeshStandardMaterial({ color: '#9ee8ff', roughness: 0.12, metalness: 0.45 })
      );
      ice.rotation.x = -Math.PI / 2;
      ice.position.y = 0.05;
      const bank = new THREE.Mesh(new THREE.TorusGeometry(2.75, 0.34, 6, 16), new THREE.MeshStandardMaterial({ color: '#f2f9ff', roughness: 0.78 }));
      bank.rotation.x = Math.PI / 2;
      bank.position.y = 0.1;
      g.add(ice, bank);
      g.userData.waterRadius = 3.35;
    }
  }

  g.userData.spinners = [];
  g.userData.bobbers = [];
  void mat;
  void seed;
  return g;
}

/**
 * Grand Overhead Trackside Railway Setpieces (Stone Bridges, Crimson Torii Arches,
 * Brass Signal Gantries, Living Root Arches, Celestial Rings) the train PHYSICALLY passes under!
 */
export function createTrackArch(biome) {
  const g = new THREE.Group();
  const spinners = [];
  const style = biome.propStyle;
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e6be5c', metalness: 0.85, roughness: 0.24 });
  const warmGlow = new THREE.MeshBasicMaterial({ color: '#ffe594' });
  const accentGlow = new THREE.MeshBasicMaterial({ color: biome.accent || '#ffe28a' });
  const spanX = 3.2; // Safely outside ballast (±1.17) AND trackside signal poles (-2.35) with clean clearance!

  if (style === 'forest') {
    const timber = new THREE.MeshStandardMaterial({ color: '#6b3e22', roughness: 0.8 });
    const leaf = new THREE.MeshStandardMaterial({ color: '#2d7a44', roughness: 0.75 });
    for (const sx of [-spanX, spanX]) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.76), new THREE.MeshStandardMaterial({ color: '#787e85', roughness: 0.85 }));
      base.position.set(sx, 0.36, 0);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.44, 4.4, 0.44), timber);
      post.position.set(sx, 2.6, 0);
      g.add(base, post);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.2, 0.48, 0.56), timber);
    beam.position.y = 4.65;
    const gable = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.6, 0.26, 1.25), leaf);
    gable.position.y = 5.05;
    for (const lx of [-1.6, 1.6]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), warmGlow);
      lamp.position.set(lx, 4.2, 0.2);
      g.add(lamp);
    }
    g.add(beam, gable);
  } else if (style === 'town') {
    const brick = new THREE.MeshStandardMaterial({ color: '#a84d3b', roughness: 0.74 });
    const stone = new THREE.MeshStandardMaterial({ color: '#d9cbb8', roughness: 0.72 });
    for (const sx of [-spanX, spanX]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.86, 4.6, 0.96), brick);
      pier.position.set(sx, 2.3, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.24, 1.12), stone);
      cap.position.set(sx, 4.7, 0);
      g.add(pier, cap);
    }
    const span = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.3, 0.72, 1.02), brick);
    span.position.y = 4.72;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.5, 0.18, 1.16), stone);
    trim.position.y = 5.14;
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.54, 18), warmGlow);
    clock.position.set(0, 4.72, 0.56);
    g.add(span, trim, clock);
  } else if (style === 'savanna') {
    const timber = new THREE.MeshStandardMaterial({ color: '#7a4d24', roughness: 0.84 });
    const canvasMat = new THREE.MeshStandardMaterial({ color: '#f2d99b', roughness: 0.76 });
    for (const sx of [-spanX, spanX]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.65, 7), new THREE.MeshStandardMaterial({ color: '#9c5c2d', roughness: 0.86 }));
      base.position.set(sx, 0.32, 0);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 4.4, 7), timber);
      post.position.set(sx, 2.6, 0);
      g.add(base, post);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.4, 0.42, 0.46), timber);
    beam.position.y = 4.65;
    const awning = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.8, 0.16, 1.15), canvasMat);
    awning.position.y = 4.96;
    for (const lx of [-1.6, 1.6]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), warmGlow);
      lamp.position.set(lx, 4.24, 0.16);
      g.add(lamp);
    }
    g.add(beam, awning);
  } else if (style === 'autumn') {
    const redIron = new THREE.MeshStandardMaterial({ color: '#b83228', metalness: 0.45, roughness: 0.48 });
    const goldLeaf = new THREE.MeshStandardMaterial({ color: '#eb9632', roughness: 0.72 });
    for (const sx of [-spanX, spanX]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.66, 4.5, 0.68), redIron);
      pier.position.set(sx, 2.25, 0);
      g.add(pier);
    }
    const truss = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.3, 0.56, 0.64), redIron);
    truss.position.y = 4.65;
    const garland = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.6, 0.22, 0.78), goldLeaf);
    garland.position.y = 5.04;
    for (const lx of [-1.5, 1.5]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), warmGlow);
      lamp.position.set(lx, 4.2, 0.22);
      g.add(lamp);
    }
    g.add(truss, garland);
  } else if (style === 'oasis') {
    const sandStone = new THREE.MeshStandardMaterial({ color: '#d9b16e', roughness: 0.78 });
    const lapis = new THREE.MeshStandardMaterial({ color: '#22599e', roughness: 0.48 });
    for (const sx of [-spanX, spanX]) {
      const pylon = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.78, 4.7, 4), sandStone);
      pylon.rotation.y = Math.PI / 4;
      pylon.position.set(sx, 2.35, 0);
      g.add(pylon);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.5, 0.78, 0.88), sandStone);
    lintel.position.y = 4.75;
    const frieze = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.8, 0.24, 0.94), lapis);
    frieze.position.y = 4.82;
    const sunDisk = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), goldMat);
    sunDisk.position.set(0, 4.82, 0.42);
    g.add(lintel, frieze, sunDisk);
  } else if (style === 'glacier') {
    const iceMat = new THREE.MeshStandardMaterial({ color: '#9cf0ff', emissive: '#1e6e8f', emissiveIntensity: 0.35, roughness: 0.18 });
    for (const sx of [-spanX, spanX]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.48, 3.8, 6), iceMat);
      col.position.set(sx, 1.9, 0);
      g.add(col);
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(spanX, 0.34, 6, 18, Math.PI), iceMat);
    arch.position.y = 3.35;
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), accentGlow);
    beacon.position.y = 3.35 + spanX + 0.32;
    spinners.push({ mesh: beacon, axis: 'y', speed: 1.6 });
    g.add(arch, beacon);
  } else if (style === 'coast') {
    const white = new THREE.MeshStandardMaterial({ color: '#f5f8fc', roughness: 0.55 });
    const azure = new THREE.MeshStandardMaterial({ color: '#268ec4', roughness: 0.45 });
    for (const sx of [-spanX, spanX]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 4.4, 10), white);
      col.position.set(sx, 2.2, 0);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 6, 14), azure);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(sx, 3.6, 0);
      g.add(col, ring);
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(spanX, 0.22, 8, 22, Math.PI), white);
    arch.position.y = 3.2;
    const sign = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.52, 0.22), azure);
    sign.position.y = 5.1;
    // Vertical hanger rods anchoring the coastal sign board directly up into the arch torus!
    for (const hx of [-1.2, 1.2]) {
      const archY = 3.2 + Math.sqrt(Math.max(0.2, spanX * spanX - hx * hx));
      const rodH = Math.max(0.2, archY - 5.32);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, rodH, 6), white);
      rod.position.set(hx, 5.32 + rodH * 0.5, 0);
      g.add(rod);
    }
    for (const lx of [-1.25, 1.25]) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.18, 6), white);
      stem.position.set(lx, 4.78, 0);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), warmGlow);
      lamp.position.set(lx, 4.62, 0);
      g.add(stem, lamp);
    }
    g.add(arch, sign);
  } else if (style === 'metro') {
    const steel = new THREE.MeshStandardMaterial({ color: '#2a334a', metalness: 0.78, roughness: 0.32 });
    const pinkGlow = new THREE.MeshBasicMaterial({ color: '#ff52b4' });
    for (const sx of [-spanX, spanX]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.68, 4.7, 0.76), steel);
      pier.position.set(sx, 2.35, 0);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.8, 0.8), accentGlow);
      strip.position.set(sx, 2.4, 0);
      g.add(pier, strip);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.2, 0.62, 0.92), steel);
    beam.position.y = 4.72;
    const neonTop = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.6, 0.14, 0.98), accentGlow);
    neonTop.position.y = 4.94;
    const neonBot = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.2, 0.14, 0.98), pinkGlow);
    neonBot.position.y = 4.48;
    const holo = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.72, 0.16), pinkGlow);
    holo.position.set(0, 5.45, 0);
    g.add(beam, neonTop, neonBot, holo);
  } else if (style === 'sakura' || style === 'mirror') {
    // Grand Vermilion Festival Railway Torii Arch with Hanging Glowing Lanterns!
    const redMat = new THREE.MeshStandardMaterial({ color: '#cc3238', roughness: 0.4 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#2b2029', roughness: 0.55 });
    for (const sx of [-spanX, spanX]) {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.55, 8), darkMat);
      base.position.set(sx, 0.27, 0);
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.7, 10), redMat);
      col.position.set(sx, 2.55, 0);
      g.add(base, col);
    }
    const lowerBeam = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.2, 0.28, 0.32), redMat);
    lowerBeam.position.y = 4.1;
    const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 2.2, 0.42, 0.52), redMat);
    upperBeam.position.y = 4.95;
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 2.45, 0.16, 0.62), darkMat);
    roofCap.position.y = 5.24;
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.72, 0.36), goldMat);
    plaque.position.y = 4.52;
    g.add(lowerBeam, upperBeam, roofCap, plaque);
    for (const lx of [-1.45, 1.45]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 5), goldMat);
      cord.position.set(lx, 3.78, 0);
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), warmGlow);
      lantern.scale.set(0.85, 1.25, 0.85);
      lantern.position.set(lx, 3.42, 0);
      g.add(cord, lantern);
    }
  } else if (style === 'clockwork' || style === 'cloud') {
    // Ornate Victorian Brass & Iron Truss Railway Signal Gantry with Spinning Gear & Lamps!
    const ironMat = new THREE.MeshStandardMaterial({ color: style === 'cloud' ? '#eef5ff' : '#3d312a', metalness: style === 'cloud' ? 0.2 : 0.75, roughness: 0.4 });
    for (const sx of [-spanX, spanX]) {
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.8, 0.75), ironMat);
      plinth.position.set(sx, 0.4, 0);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.42, 4.4, 0.42), ironMat);
      tower.position.set(sx, 2.8, 0);
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 6), goldMat);
      finial.position.set(sx, 5.4, 0);
      g.add(plinth, tower, finial);
    }
    const truss = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.6, 0.48, 0.48), goldMat);
    truss.position.y = 4.65;
    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.56, 18), warmGlow);
    dial.position.set(0, 4.65, 0.28);
    const gear = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 6, 16), goldMat);
    gear.position.set(0, 4.65, 0.24);
    spinners.push({ mesh: gear, axis: 'z', speed: 1.2 });
    g.add(truss, dial, gear);
  } else if (style === 'crystal' || style === 'coral') {
    // Luminous Celestial / Atlantean Portal Ring Arch
    const colMat = new THREE.MeshStandardMaterial({ color: style === 'coral' ? '#9be0eb' : '#6b54a8', roughness: 0.35 });
    for (const sx of [-spanX, spanX]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 3.6, 10), colMat);
      col.position.set(sx, 1.8, 0);
      g.add(col);
    }
    const arch = new THREE.Mesh(new THREE.TorusGeometry(spanX, 0.22, 8, 24, Math.PI), goldMat);
    arch.position.y = 3.4;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), accentGlow);
    gem.position.y = 3.4 + spanX + 0.35;
    spinners.push({ mesh: gem, axis: 'y', speed: 1.8 });
    g.add(arch, gem);
  } else if (style === 'emerald') {
    // Living Ancient Root & Glowing Jade Lantern Overpass Arch
    const bark = new THREE.MeshStandardMaterial({ color: '#453226', roughness: 0.88 });
    for (const sx of [-spanX, spanX]) {
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 3.8, 7), bark);
      root.position.set(sx, 1.9, 0);
      g.add(root);
    }
    const canopyArch = new THREE.Mesh(new THREE.TorusGeometry(spanX, 0.34, 7, 18, Math.PI), bark);
    canopyArch.position.y = 3.3;
    const vineMat = new THREE.MeshStandardMaterial({ color: '#248f6e', roughness: 0.72 });
    const moss = new THREE.Mesh(new THREE.TorusGeometry(spanX + 0.14, 0.22, 6, 16, Math.PI), vineMat);
    moss.position.y = 3.45;
    g.add(canopyArch, moss);
    for (const lx of [-1.45, 0, 1.45]) {
      const archUnderY = 3.3 + Math.sqrt(Math.max(0.2, spanX * spanX - lx * lx)) - 0.28;
      const orbY = archUnderY - 0.62;
      const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, archUnderY - orbY, 5), vineMat);
      vine.position.set(lx, (archUnderY + orbY) * 0.5, 0);
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentGlow);
      orb.position.set(lx, orbY, 0);
      g.add(vine, orb);
    }
  } else if (style === 'spire') {
    // Forged Obsidian Iron Furnace Gantry with Blazing Hanging Braziers
    const obsMat = new THREE.MeshStandardMaterial({ color: '#2b2226', metalness: 0.65, roughness: 0.45 });
    for (const sx of [-spanX, spanX]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.6, 0.75), obsMat);
      pier.position.set(sx, 2.3, 0);
      const brazier = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), new THREE.MeshBasicMaterial({ color: '#ff7b29' }));
      brazier.position.set(sx, 5.0, 0);
      g.add(pier, brazier);
    }
    const beam = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.0, 0.56, 0.68), obsMat);
    beam.position.y = 4.6;
    const emberBar = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 - 0.6, 0.16, 0.72), new THREE.MeshBasicMaterial({ color: '#ff9633' }));
    emberBar.position.y = 4.6;
    g.add(beam, emberBar);
  } else {
    // Alpine / Canyon: Grand Snow-Capped Stone or Red-Rock Railway Viaduct Signal Bridge!
    const stone = new THREE.MeshStandardMaterial({
      color: style === 'cactus' ? '#b35334' : '#7385a1',
      roughness: 0.78,
    });
    for (const sx of [-spanX, spanX]) {
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.82, 4.5, 0.92), stone);
      pier.position.set(sx, 2.25, 0);
      g.add(pier);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.4, 0.68, 1.05), stone);
    bridge.position.y = 4.65;
    if (style !== 'cactus') {
      const snowCap = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.5, 0.22, 1.12), new THREE.MeshStandardMaterial({ color: '#f5fbff', roughness: 0.74 }));
      snowCap.position.y = 5.08;
      g.add(snowCap);
    }
    for (const lx of [-1.8, 1.8]) {
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), warmGlow);
      lamp.position.set(lx, 4.18, 0.42);
      g.add(lamp);
    }
    g.add(bridge);
  }

  g.userData.spinners = spinners;
  g.userData.bobbers = [];
  return g;
}

/**
 * Artisan Handcrafted Midground Diorama Props (8 distinct richly detailed multi-part models
 * per biome = 80 bespoke miniatures across all 10 biomes!).
 */
export function createArtisanProp(style, variant, propMat, trunkMat, accentHex = '#ffe28a', seed = 0) {
  const g = new THREE.Group();
  const spinners = [];
  const bobbers = [];
  const v = ((variant % 8) + 8) % 8;
  const goldMat = new THREE.MeshStandardMaterial({ color: '#e6be68', metalness: 0.84, roughness: 0.24 });
  const warmWin = new THREE.MeshBasicMaterial({ color: '#ffe38c' });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 0.72,
    roughness: 0.22,
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#7a8799', roughness: 0.84 });
  const snowMat = new THREE.MeshStandardMaterial({ color: '#f5fbff', roughness: 0.76 });

  if (style === 'forest') {
    const bark = new THREE.MeshStandardMaterial({ color: '#5c341d', roughness: 0.88 });
    const darkGreen = new THREE.MeshStandardMaterial({ color: '#1b5932', roughness: 0.78 });
    const brightGreen = new THREE.MeshStandardMaterial({ color: '#45a649', roughness: 0.74 });
    const jungleLeaf = new THREE.MeshStandardMaterial({ color: '#28853c', roughness: 0.74 });
    const autumnGold = new THREE.MeshStandardMaterial({ color: '#e08b36', roughness: 0.72 });
    if (v === 0 || v === 7) {
      // Dense Multi-Tree Deep Mountain Jungle Cluster (5 layered trees + giant fern undergrowth!)
      // Keep towering 5-tree pine clusters strictly on the far (-X) side so foreground sightlines stay clear!
      g.userData.farSideOnly = true;
      const trees = [
        [0, 0, 4.8, 1.28, propMat],
        [0.95, 0.45, 3.6, 1.0, darkGreen],
        [-0.88, -0.38, 3.2, 0.92, brightGreen],
        [0.32, -0.95, 2.7, 0.82, jungleLeaf],
        [-0.45, 0.88, 2.4, 0.76, darkGreen],
      ];
      for (const [ox, oz, h, r, m] of trees) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * (r / 1.05), 0.28 * (r / 1.05), h * 0.48, 7), bark);
        trunk.position.set(ox, h * 0.24, oz);
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(r, h * 0.42, 8), m);
        c1.position.set(ox, h * 0.56, oz);
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(r * 0.74, h * 0.36, 8), m);
        c2.position.set(ox, h * 0.82, oz);
        g.add(trunk, c1, c2);
      }
      for (let f = 0; f < 4; f++) {
        const ang = (f / 4) * Math.PI * 2;
        const fern = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), brightGreen);
        fern.scale.set(1.4, 0.5, 1.1);
        fern.position.set(Math.cos(ang) * 1.15, 0.24, Math.sin(ang) * 1.15);
        g.add(fern);
      }
    } else if (v === 1 || v === 6) {
      // Towering Broadleaf Jungle Banyan Grove with Buttress Roots & Lush Shrubs
      const mLeaf = seed % 3 === 0 ? autumnGold : seed % 2 === 0 ? brightGreen : jungleLeaf;
      for (const [ox, oz, sc] of [[0, 0, 1.15], [0.92, 0.42, 0.85], [-0.78, -0.45, 0.78]]) {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.32 * sc, 1.65 * sc, 7), bark);
        tr.position.set(ox, 0.82 * sc, oz);
        const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 * sc, 1), mLeaf);
        b1.position.set(ox, 2.05 * sc, oz);
        const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.66 * sc, 1), darkGreen);
        b2.position.set(ox + 0.42 * sc, 1.68 * sc, oz + 0.22 * sc);
        g.add(tr, b1, b2);
      }
    } else if (v === 2) {
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.88, 1.12), bark);
      cabin.position.y = 0.44;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.3, 0.56), warmWin);
      win.position.y = 0.52;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.24, 0.76, 4), new THREE.MeshStandardMaterial({ color: '#8f3d28', roughness: 0.72 }));
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.26;
      const chim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.22), stoneMat);
      chim.position.set(0.32, 1.42, -0.2);
      g.add(cabin, win, roof, chim);
    } else if (v === 3) {
      // Giant Jungle Fern Thicket & Moss-Covered Boulders
      for (const [ox, oz, r] of [[0, 0, 0.68], [0.68, 0.28, 0.46], [-0.58, -0.22, 0.42]]) {
        const st = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), stoneMat);
        st.scale.set(1.2, 0.68, 1.0);
        st.position.set(ox, r * 0.42, oz);
        g.add(st);
      }
      for (let f = 0; f < 5; f++) {
        const ang = (f / 5) * Math.PI * 2;
        const frond = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.08, 0.34), brightGreen);
        frond.position.set(Math.cos(ang) * 0.55, 0.62, Math.sin(ang) * 0.55);
        frond.rotation.y = -ang;
        frond.rotation.z = -0.35;
        g.add(frond);
      }
    } else if (v === 4) {
      // Living Forest Deer Duo trotting in a Sunny Woodland Glade!
      const deerMat = new THREE.MeshStandardMaterial({ color: '#a86939', roughness: 0.76 });
      const bellyMat = new THREE.MeshStandardMaterial({ color: '#f0dec2', roughness: 0.8 });
      for (const [ox, oz, sc] of [[0, 0, 1.0], [-0.72, 0.55, 0.76]]) {
        const deer = new THREE.Group();
        deer.position.set(ox, 0, oz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.36 * sc, 0.34 * sc, 0.76 * sc), deerMat);
        body.position.y = 0.62 * sc;
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.18 * sc, 0.38 * sc, 0.2 * sc), deerMat);
        neck.position.set(0, 0.88 * sc, -0.32 * sc);
        neck.rotation.x = 0.28;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.2 * sc, 0.2 * sc, 0.3 * sc), deerMat);
        head.position.set(0, 1.06 * sc, -0.44 * sc);
        const tail = new THREE.Mesh(new THREE.SphereGeometry(0.08 * sc, 6, 6), bellyMat);
        tail.position.set(0, 0.68 * sc, 0.42 * sc);
        for (const [lx, lz] of [[-0.12, -0.24], [0.12, -0.24], [-0.12, 0.24], [0.12, 0.24]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07 * sc, 0.48 * sc, 0.07 * sc), deerMat);
          leg.position.set(lx * sc, 0.24 * sc, lz * sc);
          deer.add(leg);
        }
        deer.add(body, neck, head, tail);
        bobbers.push({ mesh: deer, baseY: 0, amp: 0.1 * sc, speed: 5.2 + sc });
        g.add(deer);
      }
    } else {
      for (const [lx, lz] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.65, 6), bark);
        leg.position.set(lx, 0.82, lz);
        g.add(leg);
      }
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.62, 0.92), bark);
      box.position.y = 1.92;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.26, 0.68), warmWin);
      win.position.y = 1.96;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.86, 0.52, 4), darkGreen);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 2.48;
      g.add(box, win, roof);
    }
  } else if (style === 'town') {
    const plaster = new THREE.MeshStandardMaterial({ color: '#f2e4cc', roughness: 0.78 });
    const redBarn = new THREE.MeshStandardMaterial({ color: '#b8372c', roughness: 0.68 });
    const slateRoof = new THREE.MeshStandardMaterial({ color: '#455a78', roughness: 0.65 });
    const timber = new THREE.MeshStandardMaterial({ color: '#5c3822', roughness: 0.82 });
    const wheatGold = new THREE.MeshStandardMaterial({ color: '#e6c24c', roughness: 0.8 });
    const cropGreen = new THREE.MeshStandardMaterial({ color: '#4b9e42', roughness: 0.76 });
    if (v === 0) {
      // Iconic Red Countryside Barn & Cylindrical Grain Silo!
      const barn = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.18, 1.85), redBarn);
      barn.position.set(-0.22, 0.59, 0);
      const trimX = new THREE.Mesh(new THREE.BoxGeometry(1.69, 0.56, 0.52), plaster);
      trimX.position.set(-0.22, 0.34, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.52, 0.86, 4), slateRoof);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(-0.22, 1.6, 0);
      const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.48, 2.05, 10), plaster);
      silo.position.set(0.95, 1.02, -0.35);
      const siloDome = new THREE.Mesh(new THREE.SphereGeometry(0.46, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), redBarn);
      siloDome.position.set(0.95, 2.05, -0.35);
      g.add(barn, trimX, roof, silo, siloDome);
    } else if (v === 1) {
      // Golden Wheat Crop Rows + Wooden Fence + Countryside Scarecrow (deep skirt stays anchored on hillsides!)
      const soil = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 2.2), timber);
      soil.position.y = -0.22;
      g.add(soil);
      for (let r = -1; r <= 1; r++) {
        const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.56, 1.95), seed % 2 === 0 ? wheatGold : cropGreen);
        stalk.position.set(r * 0.65, 0.36, 0);
        g.add(stalk);
      }
      const scPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.38, 6), timber);
      scPole.position.set(0, 0.69, 0.1);
      const scArms = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.08), timber);
      scArms.position.set(0, 1.05, 0.1);
      const scShirt = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.2), redBarn);
      scShirt.position.set(0, 0.94, 0.1);
      const scHat = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.22, 8), wheatGold);
      scHat.position.set(0, 1.34, 0.1);
      g.add(scPole, scArms, scShirt, scHat);
    } else if (v === 2) {
      // Cozy Half-Timbered Country Farmhouse & Orchard Trees
      const wall = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.15, 1.14), plaster);
      wall.position.y = 0.58;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 0.56), warmWin);
      win.position.y = 0.72;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.26, 0.84, 4), redBarn);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.56;
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.7, 6), timber);
      tr.position.set(0.95, 0.35, 0.3);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 1), cropGreen);
      crown.position.set(0.95, 0.92, 0.3);
      g.add(wall, win, roof, tr, crown);
    } else if (v === 3) {
      // Farm Tractor & Stacked Golden Hay Bales!
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.46, 1.15), redBarn);
      chassis.position.set(-0.25, 0.48, 0);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.52, 0.56), slateRoof);
      cab.position.set(-0.25, 0.92, 0.22);
      for (const sx of [-0.62, 0.12]) {
        const wBack = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 10), new THREE.MeshStandardMaterial({ color: '#242428', roughness: 0.8 }));
        wBack.rotation.z = Math.PI / 2;
        wBack.position.set(sx, 0.32, 0.26);
        const wFront = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 8), new THREE.MeshStandardMaterial({ color: '#242428', roughness: 0.8 }));
        wFront.rotation.z = Math.PI / 2;
        wFront.position.set(sx, 0.2, -0.36);
        g.add(wBack, wFront);
      }
      for (const [hx, hy, hz] of [[0.72, 0.28, -0.18], [0.72, 0.28, 0.42], [0.72, 0.78, 0.12]]) {
        const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.52, 10), wheatGold);
        hay.rotation.z = Math.PI / 2;
        hay.position.set(hx, hy, hz);
        g.add(hay);
      }
      g.add(chassis, cab);
    } else if (v === 4) {
      // Grazing Farm Sheep & Pasture Fence (living countryside livestock!)
      const woolMat = new THREE.MeshStandardMaterial({ color: '#faf6ec', roughness: 0.86 });
      const darkFace = new THREE.MeshStandardMaterial({ color: '#38322e', roughness: 0.8 });
      for (const [sx, sz, rot] of [[-0.45, -0.25, 0.4], [0.48, 0.15, -0.8], [-0.08, 0.56, 1.3], [0.55, -0.58, -1.9]]) {
        const sheep = new THREE.Group();
        sheep.position.set(sx, 0, sz);
        sheep.rotation.y = rot;
        const body = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 1), woolMat);
        body.scale.set(1.0, 0.85, 1.35);
        body.position.y = 0.36;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.2), darkFace);
        head.position.set(0, 0.38, -0.36);
        for (const [lx, lz] of [[-0.1, -0.14], [0.1, -0.14], [-0.1, 0.14], [0.1, 0.14]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.05), darkFace);
          leg.position.set(lx, 0.11, lz);
          sheep.add(leg);
        }
        sheep.add(body, head);
        bobbers.push({ mesh: sheep, baseY: 0, amp: 0.04, speed: 3.4 + Math.abs(sx) * 2 });
        g.add(sheep);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.07, 0.07), timber);
      rail.position.set(0, 0.46, -0.92);
      for (const px of [-0.9, 0, 0.9]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.58, 0.09), timber);
        post.position.set(px, 0.29, -0.92);
        g.add(post);
      }
      g.add(rail);
    } else if (v === 5) {
      const mill = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.64, 1.95, 8), plaster);
      mill.position.y = 0.98;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.58, 8), redBarn);
      cap.position.y = 2.22;
      const rotor = new THREE.Group();
      rotor.position.set(0.52, 1.72, 0);
      for (let b = 0; b < 4; b++) {
        const sail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.25, 0.24), timber);
        sail.rotation.x = (b / 4) * Math.PI * 2;
        rotor.add(sail);
      }
      spinners.push({ mesh: rotor, axis: 'x', speed: 1.5 });
      g.add(mill, cap, rotor);
    } else if (v === 6) {
      // Farm Greenhouse & Orchard Row
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.34, 1.76), plaster);
      base.position.y = 0.17;
      const glass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.68, 1.72, 10, 1, false, 0, Math.PI),
        new THREE.MeshStandardMaterial({ color: '#c4f0ff', transparent: true, opacity: 0.65, roughness: 0.15 })
      );
      glass.rotation.z = Math.PI / 2;
      glass.rotation.y = Math.PI / 2;
      glass.position.y = 0.34;
      const beds = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 1.44), cropGreen);
      beds.position.y = 0.42;
      g.add(base, glass, beds);
    } else {
      // Stone Farm Well + Golden Hay Bales + Wooden Fence
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.56, 8), stoneMat);
      well.position.y = 0.28;
      for (const sx of [-0.34, 0.34]) {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.78, 6), timber);
        p.position.set(sx, 0.88, 0);
        g.add(p);
      }
      const wRoof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.42, 4), redBarn);
      wRoof.rotation.y = Math.PI / 4;
      wRoof.position.y = 1.42;
      for (const [hx, hz] of [[0.78, 0.2], [0.78, -0.38]]) {
        const hay = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.48, 10), wheatGold);
        hay.rotation.z = Math.PI / 2;
        hay.position.set(hx, 0.28, hz);
        g.add(hay);
      }
      g.add(well, wRoof);
    }
  } else if (style === 'savanna') {
    const acaciaBark = new THREE.MeshStandardMaterial({ color: '#6b4728', roughness: 0.86 });
    const acaciaLeaf = new THREE.MeshStandardMaterial({ color: '#588232', roughness: 0.76 });
    const dryYellow = new THREE.MeshStandardMaterial({ color: '#d9b54e', roughness: 0.84 });
    const clayRed = new THREE.MeshStandardMaterial({ color: '#a8572a', roughness: 0.86 });
    const zebraWhite = new THREE.MeshStandardMaterial({ color: '#f7f4ec', roughness: 0.72 });
    const zebraDark = new THREE.MeshStandardMaterial({ color: '#242124', roughness: 0.78 });
    const giraffeGold = new THREE.MeshStandardMaterial({ color: '#e6a840', roughness: 0.72 });
    const giraffeSpot = new THREE.MeshStandardMaterial({ color: '#7a451d', roughness: 0.78 });
    const elephantGrey = new THREE.MeshStandardMaterial({ color: '#6f737d', roughness: 0.82 });
    const tuskIvory = new THREE.MeshStandardMaterial({ color: '#fff8e6', roughness: 0.42 });
    const wildeDark = new THREE.MeshStandardMaterial({ color: '#45352c', roughness: 0.8 });

    if (v === 0) {
      // Iconic Umbrella Acacia Tree Cluster & Golden Savanna Grass Tufts
      for (const [ox, oz, h, r] of [[0, 0, 2.8, 1.55], [1.1, 0.45, 2.05, 1.12], [-0.95, -0.35, 1.75, 0.92]]) {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, h, 7), acaciaBark);
        tr.position.set(ox, h * 0.5, oz);
        const brL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, h * 0.42, 6), acaciaBark);
        brL.position.set(ox - r * 0.24, h * 0.82, oz);
        brL.rotation.z = 0.55;
        const brR = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, h * 0.42, 6), acaciaBark);
        brR.position.set(ox + r * 0.24, h * 0.82, oz);
        brR.rotation.z = -0.55;
        const canopy = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.78, 0.34, 10), acaciaLeaf);
        canopy.position.set(ox, h + 0.08, oz);
        g.add(tr, brL, brR, canopy);
      }
    } else if (v === 1) {
      // MIGRATING ZEBRA HERD (5 galloping striped zebras racing across the golden savanna!)
      const herd = new THREE.Group();
      const offsets = [[0, 0, 1.0], [-0.72, 0.65, 0.95], [0.68, 0.48, 0.92], [-0.35, 1.28, 0.85], [0.42, -0.75, 0.96]];
      for (const [ox, oz, sc] of offsets) {
        const z = new THREE.Group();
        z.position.set(ox, 0, oz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.34 * sc, 0.36 * sc, 0.84 * sc), zebraWhite);
        body.position.y = 0.62 * sc;
        const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.36 * sc, 0.34 * sc, 0.12 * sc), zebraDark);
        stripe1.position.set(0, 0.62 * sc, -0.14 * sc);
        const stripe2 = stripe1.clone();
        stripe2.position.z = 0.14 * sc;
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.18 * sc, 0.42 * sc, 0.22 * sc), zebraWhite);
        neck.position.set(0, 0.88 * sc, -0.36 * sc);
        neck.rotation.x = 0.32;
        const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08 * sc, 0.44 * sc, 0.09 * sc), zebraDark);
        mane.position.set(0, 0.92 * sc, -0.26 * sc);
        mane.rotation.x = 0.32;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.18 * sc, 0.18 * sc, 0.32 * sc), zebraDark);
        head.position.set(0, 1.05 * sc, -0.5 * sc);
        for (const [lx, lz] of [[-0.11, -0.28], [0.11, -0.28], [-0.11, 0.28], [0.11, 0.28]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07 * sc, 0.48 * sc, 0.07 * sc), zebraWhite);
          leg.position.set(lx * sc, 0.24 * sc, lz * sc);
          z.add(leg);
        }
        z.add(body, stripe1, stripe2, neck, mane, head);
        bobbers.push({ mesh: z, baseY: 0, amp: 0.14 * sc, speed: 7.5 + sc * 1.4 });
        herd.add(z);
      }
      g.userData.migrateSpeed = 3.2;
      g.add(herd);
    } else if (v === 2) {
      // MIGRATING GIRAFFE FAMILY (2 towering spotted giraffes + 1 calf striding across the plains!)
      for (const [ox, oz, sc] of [[0, 0, 1.05], [0.85, 0.65, 0.92], [-0.62, 0.52, 0.62]]) {
        const gir = new THREE.Group();
        gir.position.set(ox, 0, oz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.42 * sc, 0.46 * sc, 0.95 * sc), giraffeGold);
        body.position.y = 1.02 * sc;
        const spot = new THREE.Mesh(new THREE.BoxGeometry(0.45 * sc, 0.24 * sc, 0.42 * sc), giraffeSpot);
        spot.position.y = 1.06 * sc;
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.2 * sc, 1.45 * sc, 0.24 * sc), giraffeGold);
        neck.position.set(0, 1.85 * sc, -0.44 * sc);
        neck.rotation.x = 0.22;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.22 * sc, 0.22 * sc, 0.36 * sc), giraffeGold);
        head.position.set(0, 2.55 * sc, -0.62 * sc);
        for (const [lx, lz] of [[-0.14, -0.32], [0.14, -0.32], [-0.14, 0.32], [0.14, 0.32]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08 * sc, 0.88 * sc, 0.08 * sc), giraffeGold);
          leg.position.set(lx * sc, 0.44 * sc, lz * sc);
          gir.add(leg);
        }
        gir.add(body, spot, neck, head);
        bobbers.push({ mesh: gir, baseY: 0, amp: 0.09 * sc, speed: 4.4 + sc });
        g.add(gir);
      }
      g.userData.migrateSpeed = 2.0;
    } else if (v === 3) {
      // MIGRATING SAVANNA ELEPHANT HERD (2 giant elephants with white ivory tusks + calf!)
      for (const [ox, oz, sc] of [[0, 0, 1.08], [-0.95, 0.85, 0.92], [0.82, 0.65, 0.56]]) {
        const el = new THREE.Group();
        el.position.set(ox, 0, oz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.92 * sc, 0.88 * sc, 1.42 * sc), elephantGrey);
        body.position.y = 1.08 * sc;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.72 * sc, 0.68 * sc, 0.66 * sc), elephantGrey);
        head.position.set(0, 1.24 * sc, -0.82 * sc);
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * sc, 0.16 * sc, 0.86 * sc, 7), elephantGrey);
        trunk.position.set(0, 0.82 * sc, -1.16 * sc);
        trunk.rotation.x = 0.24;
        for (const sx of [-0.46, 0.46]) {
          const ear = new THREE.Mesh(new THREE.BoxGeometry(0.12 * sc, 0.62 * sc, 0.52 * sc), elephantGrey);
          ear.position.set(sx * sc, 1.28 * sc, -0.72 * sc);
          ear.rotation.y = sx > 0 ? -0.35 : 0.35;
          el.add(ear);
        }
        for (const sx of [-0.22, 0.22]) {
          const tusk = new THREE.Mesh(new THREE.ConeGeometry(0.055 * sc, 0.58 * sc, 6), tuskIvory);
          tusk.rotation.x = -Math.PI / 2 - 0.25;
          tusk.position.set(sx * sc, 0.98 * sc, -1.24 * sc);
          el.add(tusk);
        }
        for (const [lx, lz] of [[-0.28, -0.45], [0.28, -0.45], [-0.28, 0.45], [0.28, 0.45]]) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * sc, 0.16 * sc, 0.72 * sc, 7), elephantGrey);
          leg.position.set(lx * sc, 0.36 * sc, lz * sc);
          el.add(leg);
        }
        el.add(body, head, trunk);
        bobbers.push({ mesh: el, baseY: 0, amp: 0.07 * sc, speed: 3.6 + sc });
        g.add(el);
      }
      g.userData.migrateSpeed = 1.6;
    } else if (v === 4) {
      // MIGRATING WILDEBEEST / ANTELOPE STAMPEDE (6 swift running horned ungulates!)
      const offsets = [[0, 0], [-0.62, 0.42], [0.58, 0.36], [-0.35, 1.05], [0.42, 0.98], [-0.1, -0.68]];
      for (let k = 0; k < offsets.length; k++) {
        const [ox, oz] = offsets[k];
        const wb = new THREE.Group();
        wb.position.set(ox, 0, oz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.74), k % 2 === 0 ? wildeDark : clayRed);
        body.position.y = 0.56;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.28), wildeDark);
        head.position.set(0, 0.72, -0.42);
        const horn = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 5, 10, Math.PI), tuskIvory);
        horn.position.set(0, 0.86, -0.4);
        horn.rotation.x = Math.PI;
        for (const [lx, lz] of [[-0.1, -0.22], [0.1, -0.22], [-0.1, 0.22], [0.1, 0.22]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.06), wildeDark);
          leg.position.set(lx, 0.21, lz);
          wb.add(leg);
        }
        wb.add(body, head, horn);
        bobbers.push({ mesh: wb, baseY: 0, amp: 0.16, speed: 8.6 + (k % 3) * 0.9 });
        g.add(wb);
      }
      g.userData.migrateSpeed = 4.0;
    } else if (v === 5) {
      // Towering Red-Clay Savanna Termite Mound Spire & Grass Bushes
      const m1 = new THREE.Mesh(new THREE.ConeGeometry(0.72, 2.35, 7), clayRed);
      m1.position.y = 1.18;
      const m2 = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.48, 7), clayRed);
      m2.position.set(0.55, 0.74, 0.22);
      const grass = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), dryYellow);
      grass.scale.set(1.4, 0.55, 1.2);
      grass.position.set(-0.55, 0.22, 0.32);
      g.add(m1, m2, grass);
    } else if (v === 6) {
      // Safari Outpost Canvas Tent & Wooden Ranger Watchtower
      const tent = new THREE.Mesh(new THREE.ConeGeometry(0.88, 1.15, 4), new THREE.MeshStandardMaterial({ color: '#f2dfb3', roughness: 0.8 }));
      tent.rotation.y = Math.PI / 4;
      tent.position.set(-0.48, 0.58, 0);
      for (const [lx, lz] of [[0.35, -0.3], [0.95, -0.3], [0.35, 0.3], [0.95, 0.3]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.14, 6), acaciaBark);
        leg.position.set(lx, 1.07, lz);
        g.add(leg);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.14, 0.85), acaciaBark);
      deck.position.set(0.65, 1.6, 0);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.76), acaciaBark);
      rail.position.set(0.65, 1.76, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.42, 4), dryYellow);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(0.65, 2.25, 0);
      g.add(tent, deck, rail, roof);
    } else {
      // Ancient Giant Baobab Tree with Massive Swollen Trunk & Crown
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.88, 2.15, 8), acaciaBark);
      trunk.position.y = 1.08;
      for (const [ox, oy, oz, r] of [[0, 2.55, 0, 1.15], [0.75, 2.25, 0.35, 0.78], [-0.72, 2.28, -0.32, 0.74]]) {
        const c = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), acaciaLeaf);
        c.scale.set(1.25, 0.65, 1.15);
        c.position.set(ox, oy, oz);
        g.add(c);
      }
      g.add(trunk);
    }
  } else if (style === 'autumn') {
    const bark = new THREE.MeshStandardMaterial({ color: '#542d1e', roughness: 0.86 });
    const crimson = new THREE.MeshStandardMaterial({ color: '#d93224', roughness: 0.7 });
    const scarlet = new THREE.MeshStandardMaterial({ color: '#f05a28', roughness: 0.7 });
    const goldLeaf = new THREE.MeshStandardMaterial({ color: '#f2b134', roughness: 0.72 });
    const darkRoof = new THREE.MeshStandardMaterial({ color: '#33282b', roughness: 0.65 });
    const plaster = new THREE.MeshStandardMaterial({ color: '#f2e6d4', roughness: 0.75 });
    if (v === 0 || v === 1 || v === 7) {
      // Dense 5-Tree Flaming Autumn Maple Grove (crimson, scarlet & gold layered foliage!)
      const specs = [
        [0, 0, 2.8, 1.15, crimson],
        [0.95, 0.42, 2.25, 0.92, goldLeaf],
        [-0.92, -0.35, 2.05, 0.88, scarlet],
        [0.35, -0.92, 1.85, 0.78, crimson],
        [-0.42, 0.88, 1.75, 0.74, goldLeaf],
      ];
      for (const [ox, oz, h, r, m] of specs) {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, h * 0.58, 7), bark);
        tr.position.set(ox, h * 0.29, oz);
        const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), m);
        c1.scale.set(1.2, 0.75, 1.15);
        c1.position.set(ox, h * 0.72, oz);
        const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 0.72, 1), m === crimson ? scarlet : goldLeaf);
        c2.position.set(ox + 0.28, h * 0.96, oz - 0.16);
        g.add(tr, c1, c2);
      }
    } else if (v === 2) {
      // Steaming Mountain Hot-Spring Ryokan Inn with Glowing Shoji & Rising Steam Plume
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.26, 1.48), stoneMat);
      base.position.y = 0.13;
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.54, 1.12, 1.28), plaster);
      body.position.y = 0.82;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.44, 0.88), warmWin);
      win.position.y = 0.82;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.48, 0.74, 4), darkRoof);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.74;
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.74, 0.18, 10), new THREE.MeshStandardMaterial({ color: '#6ef0f2', roughness: 0.16 }));
      pool.position.set(1.1, 0.09, 0.22);
      const steam = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.52 }));
      steam.position.set(1.1, 0.65, 0.22);
      bobbers.push({ mesh: steam, baseY: 0.65, amp: 0.24, speed: 2.2 });
      g.add(base, body, win, roof, pool, steam);
    } else if (v === 3) {
      // Vermilion Shrine Torii Row & Maple Arch
      for (const oz of [-0.62, 0, 0.62]) {
        for (const sx of [-0.46, 0.46]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 1.72, 8), crimson);
          p.position.set(sx, 0.86, oz);
          g.add(p);
        }
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 0.18), crimson);
        top.position.set(0, 1.72, oz);
        g.add(top);
      }
    } else if (v === 4) {
      // Maple Valley Wooden Tea-House & Red Umbrella Bench
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.16, 1.25), bark);
      deck.position.y = 0.08;
      const hut = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.82, 0.92), plaster);
      hut.position.set(-0.18, 0.56, 0);
      const shoji = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.42, 0.56), warmWin);
      shoji.position.set(-0.18, 0.56, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.04, 0.58, 4), darkRoof);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(-0.18, 1.26, 0);
      const umbPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.05, 6), bark);
      umbPole.position.set(0.62, 0.58, 0.25);
      const umb = new THREE.Mesh(new THREE.ConeGeometry(0.56, 0.22, 10), crimson);
      umb.position.set(0.62, 1.12, 0.25);
      g.add(deck, hut, shoji, roof, umbPole, umb);
    } else if (v === 5) {
      // Cascading Autumn Waterfall Rock Cliff & Golden Foliage
      const rock = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 6), stoneMat);
      rock.position.y = 1.1;
      const falls = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.95, 0.22), new THREE.MeshBasicMaterial({ color: '#8ef2ff', transparent: true, opacity: 0.8 }));
      falls.position.set(0.56, 0.98, 0);
      const leafCrown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.75, 0), goldLeaf);
      leafCrown.position.set(-0.25, 2.15, 0);
      g.add(rock, falls, leafCrown);
    } else {
      // Golden Gingko & Crimson Maple Alley with Glowing Stone Lanterns
      for (const [ox, oz, m] of [[-0.65, 0, goldLeaf], [0.65, 0.22, crimson]]) {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 1.35, 6), bark);
        tr.position.set(ox, 0.68, oz);
        const c = new THREE.Mesh(new THREE.DodecahedronGeometry(0.76, 1), m);
        c.position.set(ox, 1.62, oz);
        g.add(tr, c);
      }
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.9, 6), stoneMat);
      post.position.y = 0.45;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.32), warmWin);
      box.position.y = 1.04;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.28, 6), stoneMat);
      cap.position.y = 1.32;
      g.add(post, box, cap);
    }
  } else if (style === 'oasis') {
    const sandStone = new THREE.MeshStandardMaterial({ color: '#deb46d', roughness: 0.8 });
    const darkSand = new THREE.MeshStandardMaterial({ color: '#b58442', roughness: 0.82 });
    const palmBark = new THREE.MeshStandardMaterial({ color: '#7d4f28', roughness: 0.86 });
    const palmLeaf = new THREE.MeshStandardMaterial({ color: '#2e8c45', roughness: 0.72 });
    const lapis = new THREE.MeshStandardMaterial({ color: '#225ba3', roughness: 0.48 });
    const crimsonCloth = new THREE.MeshStandardMaterial({ color: '#cc3b32', roughness: 0.68 });
    const camelFur = new THREE.MeshStandardMaterial({ color: '#d49d56', roughness: 0.8 });
    if (v === 0 || v === 7) {
      // Dense 4-Tree Desert Palm Oasis Grove & Cool Turquoise Spring!
      const pool = new THREE.Mesh(new THREE.CircleGeometry(1.15, 12), new THREE.MeshStandardMaterial({ color: '#28bdd9', roughness: 0.15 }));
      pool.rotation.x = -Math.PI / 2;
      pool.position.y = 0.04;
      g.add(pool);
      for (const [ox, oz, h, lean] of [[0.78, 0.32, 2.55, 0.18], [-0.82, -0.28, 2.25, -0.2], [0.22, -0.88, 1.95, 0.14], [-0.35, 0.82, 1.78, -0.15]]) {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.19, h, 7), palmBark);
        tr.position.set(ox, h * 0.5, oz);
        tr.rotation.z = lean;
        const tx = ox - Math.sin(lean) * h * 0.45;
        for (let f = 0; f < 5; f++) {
          const ang = (f / 5) * Math.PI * 2;
          const frond = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.25), palmLeaf);
          frond.position.set(tx + Math.cos(ang) * 0.44, h * 0.94, oz + Math.sin(ang) * 0.44);
          frond.rotation.y = -ang;
          frond.rotation.z = -0.35;
          g.add(frond);
        }
        g.add(tr);
      }
    } else if (v === 1 || v === 4) {
      // ANIMATED MARCHING CAMEL CARAVAN (4 loaded merchant camels striding across the golden dunes!)
      for (let k = 0; k < 4; k++) {
        const oz = (k - 1.5) * 1.32;
        const ox = k % 2 === 0 ? -0.24 : 0.24;
        const cam = new THREE.Group();
        cam.position.set(ox, 0, oz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.92), camelFur);
        body.position.y = 0.84;
        const hump = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), camelFur);
        hump.position.set(0, 1.16, 0.02);
        const pack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.42), k % 2 === 0 ? crimsonCloth : lapis);
        pack.position.set(0, 1.14, 0.02);
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.22), camelFur);
        neck.position.set(0, 1.12, -0.48);
        neck.rotation.x = 0.35;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.34), camelFur);
        head.position.set(0, 1.36, -0.66);
        for (const [lx, lz] of [[-0.14, -0.3], [0.14, -0.3], [-0.14, 0.3], [0.14, 0.3]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.08), camelFur);
          leg.position.set(lx, 0.33, lz);
          cam.add(leg);
        }
        cam.add(body, hump, pack, neck, head);
        bobbers.push({ mesh: cam, baseY: 0, amp: 0.09, speed: 4.5 + k * 0.4 });
        g.add(cam);
      }
      g.userData.migrateSpeed = 1.9;
    } else if (v === 2) {
      // Vibrant Desert Oasis Bazaar Stalls & Domed Sandstone Market House
      const house = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.12, 1.35), sandStone);
      house.position.set(-0.22, 0.56, 0);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), goldMat);
      dome.position.set(-0.22, 1.12, 0);
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.49, 0.32, 0.52), warmWin);
      win.position.set(-0.22, 0.64, 0);
      const awning = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 1.18), seed % 2 === 0 ? crimsonCloth : lapis);
      awning.position.set(0.82, 0.86, 0);
      awning.rotation.z = -0.22;
      g.add(house, dome, win, awning);
    } else if (v === 3) {
      // Golden-Capped Egyptian Sandstone Obelisk
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.32, 0.88), darkSand);
      base.position.y = 0.16;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 2.35, 4), sandStone);
      shaft.rotation.y = Math.PI / 4;
      shaft.position.y = 1.48;
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.45, 4), goldMat);
      tip.rotation.y = Math.PI / 4;
      tip.position.y = 2.88;
      g.add(base, shaft, tip);
    } else if (v === 5) {
      // Miniature Step-Pyramid Temple Shrine & Glowing Sun Altar
      for (let t = 0; t < 4; t++) {
        const w = 1.8 - t * 0.38;
        const step = new THREE.Mesh(new THREE.BoxGeometry(w, 0.36, w), t % 2 === 0 ? sandStone : darkSand);
        step.position.y = 0.18 + t * 0.36;
        g.add(step);
      }
      const altar = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), warmWin);
      altar.position.y = 1.72;
      spinners.push({ mesh: altar, axis: 'y', speed: 1.5 });
      g.add(altar);
    } else {
      // Oasis Nomad Silk Pavilion Tent
      const tent = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.32, 6), crimsonCloth);
      tent.position.y = 0.66;
      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.07, 5, 12), goldMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = 0.52;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), goldMat);
      finial.position.y = 1.36;
      g.add(tent, trim, finial);
    }
  } else if (style === 'glacier') {
    const iceWhite = new THREE.MeshStandardMaterial({ color: '#eefaff', roughness: 0.38 });
    const iceBlue = new THREE.MeshStandardMaterial({ color: '#6be2fa', roughness: 0.2, metalness: 0.24 });
    const pengDark = new THREE.MeshStandardMaterial({ color: '#1b2430', roughness: 0.55 });
    const orangeBeak = new THREE.MeshStandardMaterial({ color: '#ff8a2b', roughness: 0.45 });
    const stationRed = new THREE.MeshStandardMaterial({ color: '#d94238', roughness: 0.45 });
    if (v === 0 || v === 7) {
      // Towering Sculpted Multi-Spire Turquoise Iceberg Cluster!
      for (const [ox, oz, r, h, m] of [[0, 0, 1.15, 3.2, iceBlue], [0.92, 0.45, 0.82, 2.2, iceWhite], [-0.85, -0.35, 0.76, 1.85, iceWhite]]) {
        const berg = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), m);
        berg.position.set(ox, h * 0.5, oz);
        g.add(berg);
      }
    } else if (v === 1 || v === 4) {
      // ANIMATED WADDLING PENGUIN COLONY ON FLOATING ICE FLOE (6 cute penguins waddling!)
      const floe = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.56, 0.22, 8), iceWhite);
      floe.position.y = 0.11;
      g.add(floe);
      const pts = [[0, 0], [-0.55, 0.45], [0.58, 0.36], [-0.45, -0.48], [0.48, -0.42], [0.05, 0.76]];
      for (let k = 0; k < pts.length; k++) {
        const [ox, oz] = pts[k];
        const pg = new THREE.Group();
        pg.position.set(ox, 0.22, oz);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 0.52, 8), pengDark);
        body.position.y = 0.26;
        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), iceWhite);
        belly.scale.set(0.85, 1.35, 0.72);
        belly.position.set(0, 0.24, -0.1);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), pengDark);
        head.position.y = 0.58;
        const beak = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.14, 5), orangeBeak);
        beak.rotation.x = -Math.PI / 2;
        beak.position.set(0, 0.56, -0.16);
        pg.add(body, belly, head, beak);
        bobbers.push({ mesh: pg, baseY: 0.22, amp: 0.08, speed: 6.2 + k * 0.7 });
        g.add(pg);
      }
      g.userData.migrateSpeed = 1.2;
    } else if (v === 2) {
      // ANIMATED SWIMMING ORCA / ARCTIC WHALE POD surfacing beside the rails!
      for (const [ox, oz, sc] of [[0, 0, 1.05], [0.95, 0.85, 0.72]]) {
        const orca = new THREE.Group();
        orca.position.set(ox, 0.18, oz);
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.42 * sc, 10, 8), pengDark);
        body.scale.set(0.85, 0.72, 2.35);
        const belly = new THREE.Mesh(new THREE.SphereGeometry(0.32 * sc, 8, 6), iceWhite);
        belly.scale.set(0.8, 0.5, 1.9);
        belly.position.y = -0.12 * sc;
        const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.14 * sc, 0.62 * sc, 4), pengDark);
        dorsal.position.set(0, 0.44 * sc, 0.08 * sc);
        const fluke = new THREE.Mesh(new THREE.BoxGeometry(0.76 * sc, 0.08 * sc, 0.34 * sc), pengDark);
        fluke.position.set(0, 0.04 * sc, 0.96 * sc);
        orca.add(body, belly, dorsal, fluke);
        bobbers.push({ mesh: orca, baseY: 0.18, amp: 0.18 * sc, speed: 3.2 + sc });
        g.add(orca);
      }
      g.userData.migrateSpeed = 3.1;
    } else if (v === 3) {
      // Glowing Geodesic Polar Research Outpost Dome & Radar Dish
      const floe = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.24, 8), iceWhite);
      floe.position.y = 0.12;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.86, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), stationRed);
      dome.position.y = 0.24;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.28, 0.56), warmWin);
      win.position.y = 0.56;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 1.2, 6), iceWhite);
      mast.position.set(0.72, 0.82, -0.35);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), accentMat);
      beacon.position.set(0.72, 1.46, -0.35);
      g.add(floe, dome, win, mast, beacon);
    } else if (v === 5) {
      // Polar Icebreaker Vessel cutting through the Arctic Ice Floes!
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.48, 2.45), stationRed);
      hull.position.y = 0.24;
      const deck = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.52, 1.15), iceWhite);
      deck.position.set(0, 0.72, 0.35);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.22, 0.76), warmWin);
      win.position.set(0, 0.78, 0.35);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.62, 8), pengDark);
      stack.position.set(0, 1.18, 0.58);
      g.add(hull, deck, win, stack);
      g.userData.migrateSpeed = 2.1;
    } else {
      // Natural Sculpted Glacial Ice Arch
      for (const sx of [-0.62, 0.62]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.55, 6), iceBlue);
        leg.position.set(sx, 0.78, 0);
        g.add(leg);
      }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.24, 6, 14, Math.PI), iceWhite);
      arch.position.y = 1.48;
      g.add(arch);
    }
  } else if (style === 'coast') {
    const palmTrunk = new THREE.MeshStandardMaterial({ color: '#8f5e38', roughness: 0.84 });
    const palmLeaf = new THREE.MeshStandardMaterial({ color: '#2ca352', roughness: 0.7 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f7fafc', roughness: 0.5 });
    const coralRed = new THREE.MeshStandardMaterial({ color: '#e8524a', roughness: 0.48 });
    const oceanBlue = new THREE.MeshStandardMaterial({ color: '#2690c9', roughness: 0.42 });
    if (v === 0) {
      for (const [ox, oz, h, lean] of [[0, 0, 2.25, 0.16], [0.65, 0.28, 1.72, -0.22]]) {
        const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, h, 7), palmTrunk);
        tr.position.set(ox, h * 0.5, oz);
        tr.rotation.z = lean;
        const topX = ox - Math.sin(lean) * h * 0.48;
        const topY = h * 0.96;
        for (let f = 0; f < 5; f++) {
          const ang = (f / 5) * Math.PI * 2;
          const frond = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.26), palmLeaf);
          frond.position.set(topX + Math.cos(ang) * 0.46, topY - 0.06, oz + Math.sin(ang) * 0.46);
          frond.rotation.y = -ang;
          frond.rotation.z = -0.35;
          g.add(frond);
        }
        g.add(tr);
      }
    } else if (v === 1) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 1.48, 6), whiteMat);
      pole.position.y = 0.74;
      const dome = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.36, 8), seed % 2 === 0 ? coralRed : oceanBlue);
      dome.position.y = 1.5;
      const chair = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.92), whiteMat);
      chair.position.set(0.58, 0.2, 0.14);
      chair.rotation.x = -0.22;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: '#ffcf42', roughness: 0.35 }));
      ball.position.set(-0.52, 0.2, 0.36);
      g.add(pole, dome, chair, ball);
    } else if (v === 2) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), stoneMat);
      rock.scale.set(1.25, 0.4, 1.25);
      rock.position.y = 0.18;
      const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.1, 10), whiteMat);
      t1.position.y = 0.85;
      const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, 0.56, 10), coralRed);
      t2.position.y = 1.66;
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.32, 10), warmWin);
      lamp.position.y = 2.08;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.36, 10), coralRed);
      cap.position.y = 2.4;
      g.add(rock, t1, t2, lamp, cap);
    } else if (v === 3) {
      for (const [lx, lz] of [[-0.5, -0.4], [0.5, -0.4], [-0.5, 0.4], [0.5, 0.4]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.56, 6), palmTrunk);
        leg.position.set(lx, 0.28, lz);
        g.add(leg);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.12, 1.1), palmTrunk);
      deck.position.y = 0.56;
      const hut = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.72, 0.88), whiteMat);
      hut.position.y = 0.98;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.06, 0.56, 4), oceanBlue);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.6;
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.05, 0.06), coralRed);
      board.position.set(0.68, 0.54, 0.26);
      board.rotation.z = 0.22;
      g.add(deck, hut, roof, board);
    } else if (v === 4) {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.32, 1.56), whiteMat);
      hull.position.y = 0.2;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.1, 1.58), oceanBlue);
      stripe.position.y = 0.26;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.68, 6), palmTrunk);
      mast.position.y = 1.14;
      const sail = new THREE.Mesh(new THREE.ConeGeometry(0.64, 1.38, 3), coralRed);
      sail.position.set(0, 1.18, 0.2);
      g.add(hull, stripe, mast, sail);
    } else if (v === 5) {
      for (const [lx, lz] of [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.12, 6), whiteMat);
        leg.position.set(lx, 0.56, lz);
        g.add(leg);
      }
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.68, 0.92), whiteMat);
      box.position.y = 1.44;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.2, 0.96), coralRed);
      stripe.position.y = 1.34;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.12, 1.12), coralRed);
      roof.position.y = 1.84;
      g.add(box, stripe, roof);
    } else if (v === 6) {
      const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), stoneMat);
      r1.scale.set(1.2, 0.95, 1.1);
      r1.position.y = 0.45;
      const buoy = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.52, 10), coralRed);
      buoy.position.set(0.76, 0.26, 0.2);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), warmWin);
      beacon.position.set(0.76, 0.64, 0.2);
      g.add(r1, buoy, beacon);
    } else {
      for (const [ox, h] of [[-0.45, 0.88], [0, 1.12], [0.45, 0.76]]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, h, 8), palmTrunk);
        post.position.set(ox, h * 0.5, 0);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), whiteMat);
        cap.position.set(ox, h, 0);
        g.add(post, cap);
      }
    }
  } else if (style === 'metro') {
    const glassA = new THREE.MeshStandardMaterial({ color: '#25385e', metalness: 0.74, roughness: 0.2 });
    const glassB = new THREE.MeshStandardMaterial({ color: '#394b73', metalness: 0.65, roughness: 0.26 });
    const concrete = new THREE.MeshStandardMaterial({ color: '#4c5469', roughness: 0.76 });
    const cyanGlow = new THREE.MeshBasicMaterial({ color: '#4df6ff' });
    const pinkGlow = new THREE.MeshBasicMaterial({ color: '#ff52b4' });
    if (v === 0 || v === 1 || v === 5 || v === 6) {
      // Dense Multi-Tower Skyscraper Cluster (2–3 tightly packed glowing urban high-rises per prop!)
      const specs =
        v === 0 ? [[0, 0, 1.45, 5.8, 1.45, glassA, cyanGlow], [1.15, 0.55, 1.05, 4.1, 1.1, glassB, pinkGlow], [-0.95, -0.5, 0.95, 3.2, 0.95, concrete, warmWin]]
        : v === 1 ? [[0, 0, 1.38, 4.9, 1.38, glassB, pinkGlow], [-1.05, 0.48, 1.1, 3.6, 1.05, glassA, cyanGlow]]
        : v === 5 ? [[0, 0, 1.42, 6.4, 1.42, glassA, pinkGlow], [1.02, -0.52, 1.02, 4.5, 1.02, glassB, cyanGlow]]
        : [[0, 0, 1.52, 4.2, 1.28, concrete, cyanGlow], [-0.98, -0.45, 1.08, 5.2, 1.08, glassA, pinkGlow]];
      for (const [tx, tz, tw, th, td, tMat, topMat] of specs) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, td), tMat);
        tower.position.set(tx, th * 0.5, tz);
        const rows = Math.min(6, Math.max(3, Math.floor(th / 0.9)));
        for (let f = 0; f < rows; f++) {
          const win = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.06, 0.16, td * 0.8), f % 2 === 0 ? warmWin : cyanGlow);
          win.position.set(tx, 0.65 + f * ((th - 0.8) / rows), tz);
          g.add(win);
        }
        const crown = new THREE.Mesh(new THREE.BoxGeometry(tw + 0.08, 0.16, td + 0.08), topMat);
        crown.position.set(tx, th + 0.06, tz);
        g.add(tower, crown);
      }
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.07, 1.35, 6), concrete);
      spire.position.set(0, specs[0][3] + 0.72, 0);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), pinkGlow);
      beacon.position.set(0, specs[0][3] + 1.42, 0);
      g.add(spire, beacon);
      g.userData.farSideOnly = true;
    } else if (v === 2) {
      for (const sx of [-0.46, 0.46]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 2.2, 6), concrete);
        leg.position.set(sx, 1.1, 0);
        g.add(leg);
      }
      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.96, 0.18), glassA);
      frame.position.y = 1.88;
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.8, 0.22), seed % 2 === 0 ? pinkGlow : cyanGlow);
      screen.position.y = 1.88;
      g.add(frame, screen);
      g.userData.farSideOnly = true;
    } else if (v === 3) {
      const shop = new THREE.Mesh(new THREE.BoxGeometry(1.52, 1.25, 1.28), concrete);
      shop.position.y = 0.62;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.48, 0.86), warmWin);
      win.position.y = 0.48;
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.24, 1.32), cyanGlow);
      sign.position.y = 1.24;
      const sign2 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.14), pinkGlow);
      sign2.position.set(0.54, 1.56, 0.42);
      g.add(shop, win, sign, sign2);
    } else if (v === 4) {
      const planter = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.32, 1.36), concrete);
      planter.position.y = 0.16;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 1.42), cyanGlow);
      trim.position.y = 0.32;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.88, 6), trunkMat);
      trunk.position.y = 0.72;
      const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), new THREE.MeshStandardMaterial({ color: '#2ea86b', roughness: 0.72 }));
      foliage.position.y = 1.38;
      g.add(planter, trim, trunk, foliage);
    } else {
      // Glowing Cyber-City Streetcar / Illuminated Traffic Duo gliding beside the skyscrapers!
      for (const [ox, oz, col] of [[0, -0.5, cyanGlow], [0.55, 0.75, pinkGlow]]) {
        const carBody = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.34, 1.25), glassB);
        carBody.position.set(ox, 0.28, oz);
        const roof = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.72), glassA);
        roof.position.set(ox, 0.54, oz);
        const headL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.08), warmWin);
        headL.position.set(ox, 0.28, oz - 0.64);
        const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.08), col);
        tailL.position.set(ox, 0.28, oz + 0.64);
        g.add(carBody, roof, headL, tailL);
      }
      g.userData.migrateSpeed = 4.6;
    }
  } else if (style === 'cactus') {
    const redRock = new THREE.MeshStandardMaterial({ color: '#b55233', roughness: 0.8 });
    const adobe = new THREE.MeshStandardMaterial({ color: '#d98856', roughness: 0.76 });
    const timber = new THREE.MeshStandardMaterial({ color: '#6e3f24', roughness: 0.84 });
    if (v === 0) {
      // Sculpted Desert Saguaro Family + Blooming Prickly Pear & Sandstone Mound
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.95, 0.24, 7), redRock);
      base.position.y = 0.12;
      const main = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.05, 8), propMat);
      main.position.y = 1.1;
      const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.82, 7), propMat);
      arm1.position.set(0.36, 1.32, 0);
      arm1.rotation.z = -0.5;
      const arm1Up = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.65, 7), propMat);
      arm1Up.position.set(0.62, 1.72, 0);
      const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.66, 7), propMat);
      arm2.position.set(-0.32, 1.05, 0.08);
      arm2.rotation.z = 0.52;
      const flower = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), accentMat);
      flower.position.y = 2.2;
      const pup = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.85, 7), propMat);
      pup.position.set(-0.56, 0.52, -0.22);
      g.add(base, main, arm1, arm1Up, arm2, flower, pup);
    } else if (v === 1) {
      // Frontier Timber Station Depot with Porch Awning, Barrels & Glowing Lantern
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.18, 1.25), timber);
      deck.position.y = 0.09;
      const hall = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.92, 0.88), adobe);
      hall.position.set(0, 0.64, -0.1);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 1.15), timber);
      roof.position.set(0, 1.18, -0.02);
      roof.rotation.x = 0.14;
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.32, 0.1), timber);
      sign.position.set(0, 1.38, 0.42);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.36, 0.92), warmWin);
      win.position.set(0, 0.64, -0.1);
      for (const px of [-0.62, 0.62]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.95, 6), timber);
        post.position.set(px, 0.62, 0.48);
        g.add(post);
      }
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.32, 8), timber);
      barrel.position.set(0.68, 0.34, 0.22);
      g.add(deck, hall, roof, sign, win, barrel);
    } else if (v === 2) {
      // Frontier Wooden Railway Water Tower with Spout & Cross-Braces
      for (const [lx, lz] of [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.25, 6), timber);
        leg.position.set(lx, 0.62, lz);
        g.add(leg);
      }
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.08, 0.75), timber);
      brace.position.y = 0.68;
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.92, 12), new THREE.MeshStandardMaterial({ color: '#9e5d32', roughness: 0.75 }));
      tank.position.y = 1.65;
      const hoop1 = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.03, 5, 14), goldMat);
      hoop1.rotation.x = Math.PI / 2;
      hoop1.position.y = 1.45;
      const hoop2 = hoop1.clone();
      hoop2.position.y = 1.85;
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.62, 6), goldMat);
      spout.position.set(0.58, 1.38, 0);
      spout.rotation.z = -0.9;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.48, 12), timber);
      roof.position.y = 2.34;
      g.add(brace, tank, hoop1, hoop2, spout, roof);
    } else if (v === 3) {
      // Glowing Desert Canyon Sun-Rune Obelisk with Stone Plinth
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.32, 0.92), redRock);
      plinth.position.y = 0.16;
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.36, 2.2, 4), adobe);
      ob.position.y = 1.36;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.04, 6, 16), goldMat);
      ring.rotation.x = 1.1;
      ring.position.y = 2.45;
      const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), accentMat);
      rune.position.y = 2.68;
      bobbers.push({ mesh: rune, baseY: 2.68, amp: 0.12, speed: 2.4 });
      spinners.push({ mesh: rune, axis: 'y', speed: 2.0 }, { mesh: ring, axis: 'y', speed: -1.4 });
      g.add(plinth, ob, ring, rune);
    } else if (v === 4) {
      // ANIMATED GALLOPING WILD MUSTANG HORSE HERD (4 chestnut & white horses racing across the canyon!)
      const chestnut = new THREE.MeshStandardMaterial({ color: '#8f4022', roughness: 0.74 });
      const mustangWhite = new THREE.MeshStandardMaterial({ color: '#f2e8dc', roughness: 0.74 });
      const maneMat = new THREE.MeshStandardMaterial({ color: '#2b1b14', roughness: 0.8 });
      const offsets = [[0, 0, 1.0], [-0.72, 0.56, 0.92], [0.68, 0.42, 0.96], [-0.25, 1.18, 0.88]];
      for (let k = 0; k < offsets.length; k++) {
        const [ox, oz, sc] = offsets[k];
        const horse = new THREE.Group();
        horse.position.set(ox, 0, oz);
        const coat = k % 3 === 0 ? mustangWhite : chestnut;
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.36 * sc, 0.38 * sc, 0.88 * sc), coat);
        body.position.y = 0.66 * sc;
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.18 * sc, 0.44 * sc, 0.22 * sc), coat);
        neck.position.set(0, 0.92 * sc, -0.38 * sc);
        neck.rotation.x = 0.32;
        const mane = new THREE.Mesh(new THREE.BoxGeometry(0.08 * sc, 0.45 * sc, 0.1 * sc), maneMat);
        mane.position.set(0, 0.96 * sc, -0.28 * sc);
        mane.rotation.x = 0.32;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.18 * sc, 0.18 * sc, 0.32 * sc), coat);
        head.position.set(0, 1.1 * sc, -0.52 * sc);
        for (const [lx, lz] of [[-0.12, -0.28], [0.12, -0.28], [-0.12, 0.28], [0.12, 0.28]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07 * sc, 0.52 * sc, 0.07 * sc), coat);
          leg.position.set(lx * sc, 0.26 * sc, lz * sc);
          horse.add(leg);
        }
        horse.add(body, neck, mane, head);
        bobbers.push({ mesh: horse, baseY: 0, amp: 0.16 * sc, speed: 8.2 + k * 0.7 });
        g.add(horse);
      }
      g.userData.migrateSpeed = 3.8;
    } else if (v === 5) {
      // Desert Nomad Camp: Painted Tent, Covered Wagon Wheel & Glowing Campfire
      const tent = new THREE.Mesh(new THREE.ConeGeometry(0.82, 1.28, 6), new THREE.MeshStandardMaterial({ color: '#f0d2a8', roughness: 0.8 }));
      tent.position.set(-0.28, 0.64, -0.1);
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 5, 12), new THREE.MeshStandardMaterial({ color: '#d44835' }));
      stripe.rotation.x = Math.PI / 2;
      stripe.position.set(-0.28, 0.55, -0.1);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.05, 6, 12), timber);
      wheel.position.set(-0.88, 0.34, 0.25);
      wheel.rotation.y = 0.4;
      const fire = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), warmWin);
      fire.position.set(0.62, 0.26, 0.25);
      bobbers.push({ mesh: fire, baseY: 0.26, amp: 0.07, speed: 5.0 });
      g.add(tent, stripe, wheel, fire);
    } else if (v === 6) {
      // Adobe Watchtower with Battlements, Glowing Window & Fluttering Sunset Banner
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.45, 1.05), redRock);
      base.position.y = 0.22;
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.65, 0.84), adobe);
      tower.position.y = 1.22;
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.22, 1.02), adobe);
      parapet.position.y = 2.08;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.28, 0.28), warmWin);
      win.position.y = 1.48;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.95, 6), goldMat);
      pole.position.set(0.26, 2.55, 0);
      const flag = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.26, 0.04), new THREE.MeshBasicMaterial({ color: '#ff5247' }));
      flag.position.set(0.5, 2.82, 0);
      g.add(base, tower, parapet, win, pole, flag);
    } else {
      // Spinning Frontier Wind-Pump Mill
      const frame = new THREE.Mesh(new THREE.ConeGeometry(0.52, 2.1, 4, 1, true), timber);
      frame.position.y = 1.05;
      const rotor = new THREE.Group();
      rotor.position.set(0.28, 2.12, 0);
      for (let b = 0; b < 6; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.85, 0.14), goldMat);
        blade.rotation.x = (b / 6) * Math.PI * 2;
        rotor.add(blade);
      }
      spinners.push({ mesh: rotor, axis: 'x', speed: 2.2 });
      g.add(frame, rotor);
    }
  } else if (style === 'mirror') {
    const redMat = new THREE.MeshStandardMaterial({ color: '#d43f38', roughness: 0.4 });
    const slate = new THREE.MeshStandardMaterial({ color: '#2b526e', roughness: 0.48 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f5efe6', roughness: 0.48 });
    if (v === 0) {
      // Ornate Double-Beam Sea-Shrine Torii with Stone Bases & Hanging Bell
      for (const sx of [-0.52, 0.52]) {
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.26, 8), slate);
        base.position.set(sx, 0.13, 0);
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.85, 8), redMat);
        p.position.set(sx, 1.0, 0);
        g.add(base, p);
      }
      const mid = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.12, 0.16), redMat);
      mid.position.y = 1.52;
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.18, 0.24), redMat);
      top.position.y = 1.92;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.08, 0.28), slate);
      cap.position.y = 2.04;
      const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.18), goldMat);
      plaque.position.y = 1.72;
      g.add(mid, top, cap, plaque);
    } else if (v === 1) {
      // Trio of Bobbing Glowing Paper Water-Lanterns with Wooden Roofs
      for (const [ox, oz, sc] of [[0, 0, 1.0], [0.66, 0.38, 0.76], [-0.54, -0.34, 0.68]]) {
        const tray = new THREE.Mesh(new THREE.BoxGeometry(0.58 * sc, 0.08, 0.58 * sc), trunkMat);
        tray.position.set(ox, 0.06, oz);
        const paper = new THREE.Mesh(new THREE.BoxGeometry(0.36 * sc, 0.44 * sc, 0.36 * sc), warmWin);
        paper.position.set(ox, 0.32 * sc, oz);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.38 * sc, 0.18 * sc, 4), trunkMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(ox, 0.62 * sc, oz);
        g.add(tray, paper, roof);
      }
      bobbers.push({ mesh: g, baseY: 0, amp: 0.08, speed: 2.2 });
    } else if (v === 2) {
      // ANIMATED GLIDING WOODEN SAILBOAT FLEET (2 vessels sailing across the Mirror Sea!)
      for (const [ox, oz, sc] of [[0, 0, 1.0], [0.85, 0.95, 0.76]]) {
        const boat = new THREE.Group();
        boat.position.set(ox, 0, oz);
        const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.36 * sc, 0.22 * sc, 1.85 * sc, 8), trunkMat);
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1.35, 1.0, 0.62);
        hull.position.y = 0.18 * sc;
        const deck = new THREE.Mesh(new THREE.BoxGeometry(0.58 * sc, 0.08 * sc, 1.45 * sc), new THREE.MeshStandardMaterial({ color: '#b58452', roughness: 0.72 }));
        deck.position.y = 0.32 * sc;
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * sc, 0.045 * sc, 1.55 * sc, 6), goldMat);
        mast.position.set(0, 1.08 * sc, -0.1 * sc);
        const sail = new THREE.Mesh(
          new THREE.CylinderGeometry(0.65 * sc, 0.65 * sc, 1.08 * sc, 8, 1, true, -0.5, 1.0),
          new THREE.MeshStandardMaterial({ color: '#fff2de', side: THREE.DoubleSide, roughness: 0.6 })
        );
        sail.rotation.y = Math.PI / 2;
        sail.position.set(-0.55 * sc, 1.15 * sc, -0.1 * sc);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12 * sc, 8, 8), warmWin);
        lamp.position.set(0, 0.56 * sc, -0.82 * sc);
        boat.add(hull, deck, mast, sail, lamp);
        bobbers.push({ mesh: boat, baseY: 0, amp: 0.09 * sc, speed: 1.7 + sc });
        g.add(boat);
      }
      g.userData.migrateSpeed = 2.4;
    } else if (v === 3) {
      // Stilted Waterfront Tea-Pavilion with Veranda, Glowing Shoji & Curved Gable Roof
      for (const [sx, sz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
        const stilt = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 1.5, 6), trunkMat);
        stilt.position.set(sx, 0.75, sz);
        g.add(stilt);
      }
      const deck = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 1.42), trunkMat);
      deck.position.y = 0.55;
      const room = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.82, 0.95), whiteMat);
      room.position.y = 1.02;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.44, 0.62), warmWin);
      win.position.y = 1.04;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.22, 0.68, 4), slate);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.76;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), goldMat);
      finial.position.y = 2.12;
      g.add(deck, room, win, roof, finial);
    } else if (v === 4) {
      // Miniature Red-and-White Coastal Bell Buoy with Blinking Beacon
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.54, 0.45, 10), redMat);
      base.position.y = 0.22;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.46, 0.18, 10), whiteMat);
      band.position.y = 0.46;
      const frame = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.15, 4, 1, true), whiteMat);
      frame.position.y = 1.1;
      const light = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), warmWin);
      light.position.y = 1.76;
      bobbers.push({ mesh: g, baseY: 0, amp: 0.12, speed: 2.0 });
      g.add(base, band, frame, light);
    } else if (v === 5) {
      // Miniature Coastal Harbor Pier (grounded on 4 wooden pilings) & Wooden Boathouse
      for (const [px, pz] of [[-0.72, -0.34], [0.72, -0.34], [-0.72, 0.34], [0.72, 0.34]]) {
        const piling = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.38, 6), trunkMat);
        piling.position.set(px, 0.19, pz);
        g.add(piling);
      }
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.16, 0.88), trunkMat);
      pier.position.y = 0.36;
      const house = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.72, 0.76), whiteMat);
      house.position.set(-0.28, 0.78, 0);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.26, 0.38), warmWin);
      win.position.set(-0.28, 0.82, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.48, 4), redMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(-0.28, 1.38, 0);
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.34, 8), slate);
      bollard.position.set(0.58, 0.56, 0.22);
      g.add(pier, house, win, roof, bollard);
    } else if (v === 6) {
      // Tidal Stepping Stone Cluster with Glowing Starfish & Reed Grass
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 0), slate);
      st.scale.set(1.35, 0.45, 1.15);
      st.position.y = 0.22;
      const st2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), slate);
      st2.scale.set(1.2, 0.4, 1.1);
      st2.position.set(0.72, 0.14, 0.28);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), accentMat);
      star.position.y = 0.56;
      g.add(st, st2, star);
    } else {
      // Carved Stone Sea-Lantern Shrine on Water Pedestal
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.52, 0.55, 6), slate);
      base.position.y = 0.27;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.82, 6), stoneMat);
      post.position.y = 0.92;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.42), warmWin);
      box.position.y = 1.5;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.6, 0.38, 6), slate);
      roof.position.y = 1.88;
      g.add(base, post, box, roof);
    }
  } else if (style === 'cloud') {
    const marble = new THREE.MeshStandardMaterial({ color: '#f2f7ff', roughness: 0.34 });
    if (v === 0) {
      // Multi-Puff Golden-Ringed Sky Cloud Cluster with Glowing Star Crystal
      const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.05, 6, 18), goldMat);
      brassRing.rotation.x = Math.PI / 2;
      brassRing.position.y = 1.18;
      g.add(brassRing);
      for (const [ox, oy, r] of [[0, 1.52, 0.72], [-0.56, 1.32, 0.5], [0.58, 1.36, 0.54], [0, 1.24, 0.55]]) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), marble);
        puff.position.set(ox, oy, 0);
        g.add(puff);
      }
      bobbers.push({ mesh: g, baseY: 0, amp: 0.16, speed: 1.4 });
    } else if (v === 1) {
      // DENSE HOT-AIR BALLOON FESTIVAL CLUSTER (3 colorful floating balloons bobbing together!)
      const palette = ['#ff7b5c', '#45d4c8', '#f5c242', '#a87bff', '#ff6fa8', '#5ec8ff'];
      const bSpecs = [[0, 2.55, 0, 1.0], [0.95, 3.25, 0.52, 0.76], [-0.88, 2.15, -0.45, 0.7]];
      for (let k = 0; k < bSpecs.length; k++) {
        const [bx, by, bz, sc] = bSpecs[k];
        const bCol = palette[(Math.floor(sceneryHash(seed + 19)) + k * 2) % palette.length];
        const bg = new THREE.Group();
        bg.position.set(bx, by, bz);
        const bal = new THREE.Mesh(new THREE.SphereGeometry(0.64 * sc, 14, 10), new THREE.MeshStandardMaterial({ color: bCol, roughness: 0.38 }));
        bal.scale.set(1, 1.24, 1);
        const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.63 * sc, 0.06 * sc, 6, 16), goldMat);
        stripe.rotation.x = Math.PI / 2;
        const burner = new THREE.Mesh(new THREE.SphereGeometry(0.13 * sc, 8, 6), warmWin);
        burner.position.y = -0.86 * sc;
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.12 * sc, 0.38 * sc, 6, 1, true), goldMat);
        rope.position.y = -0.96 * sc;
        const basket = new THREE.Mesh(new THREE.BoxGeometry(0.32 * sc, 0.25 * sc, 0.32 * sc), trunkMat);
        basket.position.y = -1.24 * sc;
        bg.add(bal, stripe, burner, rope, basket);
        bobbers.push({ mesh: bg, baseY: by, amp: 0.24 * sc, speed: 1.4 + k * 0.35 });
        g.add(bg);
      }
      g.userData.farSideOnly = true;
    } else if (v === 2) {
      // Floating Marble Sky-Gazebo with 6 Columns, Golden Dome & Hanging Lamp
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.56, 0.36, 8), marble);
      base.position.y = 0.68;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
      dome.position.y = 1.72;
      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), goldMat);
      finial.position.y = 2.58;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), warmWin);
      lamp.position.y = 1.48;
      for (let c = 0; c < 6; c++) {
        const ang = (c / 6) * Math.PI * 2;
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.92, 6), marble);
        col.position.set(Math.cos(ang) * 0.6, 1.28, Math.sin(ang) * 0.6);
        g.add(col);
      }
      bobbers.push({ mesh: g, baseY: 0, amp: 0.18, speed: 1.3 });
      g.add(base, dome, finial, lamp);
    } else if (v === 3) {
      // Spinning Brass Sky Wind-Turbine Beacon
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.55, 8), marble);
      base.position.y = 0.27;
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 1.85, 8), goldMat);
      mast.position.y = 1.42;
      const hub = new THREE.Group();
      hub.position.set(0.16, 2.25, 0);
      for (let b = 0; b < 4; b++) {
        const vane = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.95, 0.18), warmWin);
        vane.rotation.x = (b / 4) * Math.PI * 2;
        hub.add(vane);
      }
      spinners.push({ mesh: hub, axis: 'x', speed: 3.0 });
      g.add(base, mast, hub);
    } else if (v === 4) {
      // Winged Marble & Gold Sky-Beacon Obelisk
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.32, 0.68), marble);
      ped.position.y = 0.16;
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.24, 1.75, 6), goldMat);
      ob.position.y = 1.15;
      for (const sx of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.06), marble);
        wing.position.set(sx * 0.42, 1.65, 0);
        wing.rotation.z = -sx * 0.38;
        g.add(wing);
      }
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), accentMat);
      gem.position.y = 2.28;
      spinners.push({ mesh: gem, axis: 'y', speed: 2.2 });
      g.add(ped, ob, gem);
    } else if (v === 5) {
      // ANIMATED CRUISING STEAMPUNK SKY-AIRSHIP SQUADRON gliding through the clouds!
      for (const [ox, oy, oz, sc] of [[0, 1.9, 0, 1.0], [0.95, 2.55, 0.85, 0.72]]) {
        const skiff = new THREE.Group();
        skiff.position.set(ox, oy, oz);
        const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * sc, 0.18 * sc, 1.55 * sc, 8), new THREE.MeshStandardMaterial({ color: '#8f472c', roughness: 0.55 }));
        hull.rotation.x = Math.PI / 2;
        hull.scale.set(1.25, 1.0, 0.65);
        hull.position.y = -0.68 * sc;
        const balloon = new THREE.Mesh(new THREE.SphereGeometry(0.46 * sc, 12, 10), marble);
        balloon.scale.set(0.85, 0.72, 1.95);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.39 * sc, 0.04 * sc, 6, 14), goldMat);
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * sc, 0.03 * sc, 0.72 * sc, 5), goldMat);
        strut.position.y = -0.34 * sc;
        const prop = new THREE.Mesh(new THREE.BoxGeometry(0.06 * sc, 0.52 * sc, 0.09 * sc), goldMat);
        prop.position.set(0, -0.68 * sc, 0.82 * sc);
        spinners.push({ mesh: prop, axis: 'z', speed: 7.0 });
        bobbers.push({ mesh: skiff, baseY: oy, amp: 0.22 * sc, speed: 1.5 + sc });
        skiff.add(hull, balloon, band, strut, prop);
        g.add(skiff);
      }
      g.userData.migrateSpeed = 3.2;
      g.userData.farSideOnly = true;
    } else if (v === 6) {
      // Suspended Tether Stone Pylon with Luminous Crystal
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), new THREE.MeshStandardMaterial({ color: '#9ab6d4', roughness: 0.65 }));
      rock.scale.set(1.15, 0.72, 1.15);
      rock.position.y = 0.78;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.3, 0), accentMat);
      crystal.scale.set(0.7, 1.65, 0.7);
      crystal.position.y = 1.55;
      bobbers.push({ mesh: g, baseY: 0, amp: 0.16, speed: 1.6 });
      g.add(rock, crystal);
    } else {
      // Cloud-Gardens Marble Arch & Golden Sunburst Bell
      for (const sx of [-0.48, 0.48]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.55, 8), marble);
        col.position.set(sx, 0.77, 0);
        g.add(col);
      }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.1, 6, 14, Math.PI), marble);
      arch.position.y = 1.52;
      const bell = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.28, 8), goldMat);
      bell.position.y = 1.72;
      g.add(arch, bell);
    }
  } else if (style === 'spire') {
    const obs = new THREE.MeshStandardMaterial({ color: '#2b2226', metalness: 0.62, roughness: 0.55 });
    const lavaGlow = new THREE.MeshBasicMaterial({ color: '#ff6e1a' });
    if (v === 0) {
      // Multi-Spire Basalt Magma Crystal Cluster
      const rock = new THREE.Mesh(new THREE.ConeGeometry(0.76, 2.55, 5), obs);
      rock.position.y = 1.27;
      const rock2 = new THREE.Mesh(new THREE.ConeGeometry(0.46, 1.5, 5), obs);
      rock2.position.set(0.48, 0.75, 0.22);
      const rock3 = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.1, 5), obs);
      rock3.position.set(-0.42, 0.55, -0.2);
      const lava = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshStandardMaterial({ color: '#ff7a33', emissive: '#ff3800', emissiveIntensity: 0.95 }));
      lava.position.y = 2.66;
      g.add(rock, rock2, rock3, lava);
    } else if (v === 1) {
      // Ornate Dwarven Obsidian Lava Brazier with Iron Chains & Rising Flame
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.66, 0.32, 6), obs);
      plinth.position.y = 0.16;
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.32, 0.85, 6), obs);
      bowl.position.y = 0.72;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 6, 12), goldMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 1.16;
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), warmWin);
      flame.position.y = 1.52;
      bobbers.push({ mesh: flame, baseY: 1.52, amp: 0.12, speed: 3.6 });
      g.add(plinth, bowl, rim, flame);
    } else if (v === 2) {
      // Glowing Dwarven Rune Anvil Forge with Hammer & Glowing Ingot
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.45, 0.68), obs);
      ped.position.y = 0.22;
      const anvil = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.36, 0.46), new THREE.MeshStandardMaterial({ color: '#4d4046', metalness: 0.85 }));
      anvil.position.y = 0.68;
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 6), new THREE.MeshStandardMaterial({ color: '#4d4046', metalness: 0.85 }));
      horn.rotation.z = -Math.PI / 2;
      horn.position.set(0.72, 0.68, 0);
      const ingot = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.15, 0.22), warmWin);
      ingot.position.y = 0.94;
      g.add(ped, anvil, horn, ingot);
    } else if (v === 3) {
      // Molten Magma Geyser Vent
      const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.78, 0.72, 7), obs);
      mound.position.y = 0.36;
      const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.08, 10), lavaGlow);
      pool.position.y = 0.74;
      const jet = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), warmWin);
      jet.position.y = 1.4;
      bobbers.push({ mesh: jet, baseY: 1.4, amp: 0.36, speed: 4.0 });
      g.add(mound, pool, jet);
    } else if (v === 4) {
      // Dense Dwarven Iron Smelter Block & Molten Ore Cart gliding on side rails!
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.25, 0.88), obs);
      col.position.set(-0.42, 1.12, 0);
      const grate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.72, 0.48), lavaGlow);
      grate.position.set(-0.42, 1.18, 0);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.58, 4), goldMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(-0.42, 2.52, 0);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 1.85, 8), obs);
      stack.position.set(0.58, 0.92, -0.32);
      const glowTop = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), warmWin);
      glowTop.position.set(0.58, 1.92, -0.32);
      g.add(col, grate, cap, stack, glowTop);
    } else if (v === 5) {
      // ANIMATED GLIDING MOLTEN ORE-CART CONVOY racing past the volcanic foundry!
      for (const oz of [-0.62, 0.62]) {
        const cart = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.46, 0.95), obs);
        cart.position.set(0, 0.34, oz);
        const ore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), lavaGlow);
        ore.scale.set(1.0, 0.65, 1.2);
        ore.position.set(0, 0.64, oz);
        g.add(cart, ore);
      }
      g.userData.migrateSpeed = 3.4;
    } else if (v === 6) {
      // Dwarven Molten Crucible Cauldron on Iron Tripod
      for (let k = 0; k < 3; k++) {
        const ang = (k / 3) * Math.PI * 2;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 6), obs);
        leg.position.set(Math.cos(ang) * 0.45, 0.55, Math.sin(ang) * 0.45);
        g.add(leg);
      }
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.48, 12, 8, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65), obs);
      pot.position.y = 0.95;
      const molten = new THREE.Mesh(new THREE.CircleGeometry(0.42, 10), warmWin);
      molten.rotation.x = -Math.PI / 2;
      molten.position.y = 1.08;
      g.add(pot, molten);
    } else {
      // Forged Iron Rune Obelisk Gate
      for (const sx of [-0.46, 0.46]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.7, 0.28), obs);
        p.position.set(sx, 0.85, 0);
        g.add(p);
      }
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.28, 0.34), obs);
      top.position.y = 1.78;
      const rune = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), lavaGlow);
      rune.position.y = 1.15;
      spinners.push({ mesh: rune, axis: 'y', speed: 2.0 });
      g.add(top, rune);
    }
  } else if (style === 'emerald') {
    const mossy = new THREE.MeshStandardMaterial({ color: '#2b6150', roughness: 0.84 });
    const stemMat = new THREE.MeshStandardMaterial({ color: '#b5ffe8', emissive: '#1e6e58', emissiveIntensity: 0.38 });
    if (v === 0) {
      // Bioluminescent Fairy Mushroom Cottage with Carved Round Glowing Door & Companion Shrooms!
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 1.25, 10), stemMat);
      stem.position.y = 0.62;
      const door = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 10), warmWin);
      door.rotation.x = Math.PI / 2;
      door.position.set(0, 0.36, 0.38);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(1.02, 0.72, 12), accentMat);
      cap.position.y = 1.48;
      const stem2 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.68, 7), stemMat);
      stem2.position.set(0.72, 0.34, 0.22);
      const cap2 = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.36, 8), new THREE.MeshStandardMaterial({ color: '#8ef5ff', emissive: '#22a6bf', emissiveIntensity: 0.7 }));
      cap2.position.set(0.72, 0.78, 0.22);
      g.add(stem, door, cap, stem2, cap2);
    } else if (v === 1) {
      // Mossy Forest Stone Lantern with Floating Jade Rune & Moss Base
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.26, 6), mossy);
      base.position.y = 0.13;
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.12, 0.42), mossy);
      ped.position.y = 0.72;
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.25, 0), accentMat);
      orb.position.y = 1.65;
      bobbers.push({ mesh: orb, baseY: 1.65, amp: 0.12, speed: 2.5 });
      spinners.push({ mesh: orb, axis: 'y', speed: 2.2 });
      g.add(base, ped, orb);
    } else if (v === 2) {
      // Lush Glowing Crystal Fern Bouquet
      for (let f = 0; f < 5; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.3 + (f % 2) * 0.42, 5), f === 0 ? accentMat : propMat);
        const ang = (f / 5) * Math.PI * 2;
        frond.position.set(Math.cos(ang) * 0.3, 0.68, Math.sin(ang) * 0.3);
        frond.rotation.z = -Math.cos(ang) * 0.34;
        g.add(frond);
      }
    } else if (v === 3) {
      // Dense 3-Tree Giant Bioluminescent Spirit-Root Grove with Fairy Doors!
      for (const [ox, oz, sc] of [[0, 0, 1.15], [0.95, 0.42, 0.84], [-0.88, -0.38, 0.76]]) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.32 * sc, 0.56 * sc, 1.85 * sc, 8), trunkMat);
        trunk.position.set(ox, 0.92 * sc, oz);
        const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.98 * sc, 0), propMat);
        c1.position.set(ox, 2.15 * sc, oz);
        const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.64 * sc, 0), accentMat);
        c2.position.set(ox + 0.48 * sc, 1.88 * sc, oz + 0.22 * sc);
        g.add(trunk, c1, c2);
      }
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.56, 0.68), warmWin);
      door.position.y = 0.36;
      g.add(door);
    } else if (v === 4) {
      // ANIMATED LEAPING LUMINOUS SPIRIT-DEER HERD gliding through the glowing jungle!
      const spiritMat = new THREE.MeshStandardMaterial({ color: '#9effe8', emissive: '#28d9a6', emissiveIntensity: 0.9, roughness: 0.2 });
      for (const [ox, oz, sc] of [[0, 0, 1.0], [-0.72, 0.68, 0.82], [0.65, 0.55, 0.88]]) {
        const stag = new THREE.Group();
        stag.position.set(ox, 0, oz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.32 * sc, 0.34 * sc, 0.8 * sc), spiritMat);
        body.position.y = 0.68 * sc;
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.16 * sc, 0.42 * sc, 0.18 * sc), spiritMat);
        neck.position.set(0, 0.96 * sc, -0.34 * sc);
        neck.rotation.x = 0.28;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.18 * sc, 0.18 * sc, 0.28 * sc), spiritMat);
        head.position.set(0, 1.15 * sc, -0.46 * sc);
        const antler = new THREE.Mesh(new THREE.TorusGeometry(0.2 * sc, 0.03 * sc, 5, 10, Math.PI), warmWin);
        antler.position.set(0, 1.32 * sc, -0.44 * sc);
        antler.rotation.x = Math.PI;
        for (const [lx, lz] of [[-0.1, -0.24], [0.1, -0.24], [-0.1, 0.24], [0.1, 0.24]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06 * sc, 0.52 * sc, 0.06 * sc), spiritMat);
          leg.position.set(lx * sc, 0.26 * sc, lz * sc);
          stag.add(leg);
        }
        stag.add(body, neck, head, antler);
        bobbers.push({ mesh: stag, baseY: 0, amp: 0.2 * sc, speed: 6.0 + sc * 1.2 });
        g.add(stag);
      }
      g.userData.migrateSpeed = 3.2;
    } else if (v === 5) {
      // Luminous Fairy Pond Ring with Glowing Lotus Blossoms
      const pond = new THREE.Mesh(new THREE.CircleGeometry(0.82, 14), new THREE.MeshBasicMaterial({ color: '#3ee8c4', transparent: true, opacity: 0.72 }));
      pond.rotation.x = -Math.PI / 2;
      pond.position.y = 0.05;
      for (const [ox, oz] of [[0.22, 0.14], [-0.28, -0.2], [0.05, -0.36]]) {
        const lotus = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshBasicMaterial({ color: '#ffd4f0' }));
        lotus.position.set(ox, 0.18, oz);
        g.add(lotus);
      }
      g.add(pond);
    } else if (v === 6) {
      // Forest Spirit Wooden Waterwheel Mill Shrine
      const hut = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.9, 0.85), trunkMat);
      hut.position.y = 0.45;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.88, 0.56, 4), mossy);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.18;
      const wheel = new THREE.Group();
      wheel.position.set(0.56, 0.48, 0);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 12), goldMat);
      rim.rotation.y = Math.PI / 2;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.08), goldMat);
      wheel.add(rim, spoke);
      spinners.push({ mesh: wheel, axis: 'x', speed: 1.8 });
      g.add(hut, roof, wheel);
    } else {
      // Overgrown Jade Obelisk & Firefly Ring
      const ob = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.36, 2.0, 5), mossy);
      ob.position.y = 1.0;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 6, 16), accentMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.5;
      spinners.push({ mesh: ring, axis: 'z', speed: 1.5 });
      g.add(ob, ring);
    }
  } else if (style === 'sakura') {
    const redMat = new THREE.MeshStandardMaterial({ color: '#cf343c', roughness: 0.42 });
    const darkRoof = new THREE.MeshStandardMaterial({ color: '#38243d', roughness: 0.55 });
    const stone = new THREE.MeshStandardMaterial({ color: '#6e6478', roughness: 0.85 });
    if (v === 0) {
      // Dense 4-Tree Glowing Night-Sakura Blossom Grove with Hanging Festival Lanterns!
      const pinkB = new THREE.MeshStandardMaterial({ color: '#ffc4df', roughness: 0.6 });
      const pinkC = new THREE.MeshStandardMaterial({ color: '#ffe0f0', roughness: 0.6 });
      for (const [ox, oz, sc] of [[0, 0, 1.15], [0.95, 0.45, 0.85], [-0.88, -0.35, 0.8], [0.22, -0.88, 0.72]]) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * sc, 0.24 * sc, 1.25 * sc, 7), trunkMat);
        trunk.position.set(ox, 0.62 * sc, oz);
        const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.92 * sc, 0), propMat);
        c1.position.set(ox, 1.72 * sc, oz);
        const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62 * sc, 0), sc > 0.9 ? pinkB : pinkC);
        c2.position.set(ox + 0.48 * sc, 1.48 * sc, oz + 0.18 * sc);
        g.add(trunk, c1, c2);
      }
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 8), new THREE.MeshStandardMaterial({ color: '#ff7066', emissive: '#ff4433', emissiveIntensity: 0.95 }));
      lantern.position.set(0.58, 0.96, 0.22);
      g.add(lantern);
    } else if (v === 1) {
      // Dense Senbon Torii (千本鳥居) Shrine Corridor Row!
      for (const oz of [-0.75, -0.25, 0.25, 0.75]) {
        for (const sx of [-0.46, 0.46]) {
          const p = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.09, 1.7, 8), redMat);
          p.position.set(sx, 0.85, oz);
          g.add(p);
        }
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.15, 0.16), redMat);
        top.position.set(0, 1.72, oz);
        g.add(top);
      }
    } else if (v === 2) {
      // ANIMATED FLOATING FESTIVAL LANTERN PROCESSION gliding through the night sakura!
      for (let k = 0; k < 4; k++) {
        const oz = (k - 1.5) * 0.78;
        const ox = k % 2 === 0 ? -0.3 : 0.3;
        const lg = new THREE.Group();
        lg.position.set(ox, 1.2 + (k % 2) * 0.4, oz);
        const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), k % 2 === 0 ? warmWin : new THREE.MeshBasicMaterial({ color: '#ff96c8' }));
        lantern.scale.set(0.85, 1.35, 0.85);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 8), redMat);
        cap.position.y = 0.28;
        lg.add(lantern, cap);
        bobbers.push({ mesh: lg, baseY: lg.position.y, amp: 0.18, speed: 2.2 + k * 0.4 });
        g.add(lg);
      }
      g.userData.migrateSpeed = 2.0;
      g.userData.farSideOnly = true;
    } else if (v === 3) {
      // Clustered Kyoto Machiya Townhouse Street Duo with Glowing Shoji & Eaves!
      for (const [ox, oz, h] of [[-0.56, 0, 1.05], [0.62, 0.25, 1.38]]) {
        const walls = new THREE.Mesh(new THREE.BoxGeometry(1.06, h, 1.15), new THREE.MeshStandardMaterial({ color: '#59333d', roughness: 0.72 }));
        walls.position.set(ox, h * 0.5, oz);
        const shoji = new THREE.Mesh(new THREE.BoxGeometry(1.1, h * 0.48, 0.72), warmWin);
        shoji.position.set(ox, h * 0.5, oz);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(1.04, 0.62, 4), darkRoof);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(ox, h + 0.3, oz);
        g.add(walls, shoji, roof);
      }
    } else if (v === 4) {
      // Curved Vermilion Garden Drum-Bridge with Gold Finial Posts
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.14, 6, 14, Math.PI), redMat);
      arch.position.y = 0.05;
      const archBack = arch.clone();
      archBack.position.z = -0.45;
      const deck = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.09, 6, 14, Math.PI), trunkMat);
      deck.position.set(0, 0.04, -0.22);
      g.add(arch, archBack, deck);
    } else if (v === 5) {
      // Bamboo Grove & Festive Paper Wagasa Umbrella over Tea Bench
      const bamMat = new THREE.MeshStandardMaterial({ color: '#458f56', roughness: 0.65 });
      for (const [bx, bz, h] of [[-0.4, -0.15, 1.95], [-0.16, 0.24, 1.65], [0.22, -0.24, 1.78]]) {
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, h, 6), bamMat);
        stalk.position.set(bx, h * 0.5, bz);
        g.add(stalk);
      }
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.22, 0.34), redMat);
      bench.position.set(0.38, 0.14, 0.18);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.15, 6), trunkMat);
      handle.position.set(0.38, 0.62, 0.18);
      const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.24, 12), new THREE.MeshStandardMaterial({ color: '#e63c5e', roughness: 0.45 }));
      canopy.position.set(0.38, 1.18, 0.18);
      g.add(bench, handle, canopy);
    } else if (v === 6) {
      // Miniature Red 2-Story Garden Pagoda Lantern
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.72), stone);
      base.position.y = 0.12;
      g.add(base);
      for (let t = 0; t < 2; t++) {
        const sc = 1 - t * 0.24;
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.56 * sc, 0.55, 0.56 * sc), redMat);
        body.position.y = 0.52 + t * 0.76;
        const win = new THREE.Mesh(new THREE.BoxGeometry(0.59 * sc, 0.22, 0.26 * sc), warmWin);
        win.position.y = 0.52 + t * 0.76;
        const roof = new THREE.Mesh(new THREE.ConeGeometry(0.66 * sc, 0.34, 4), darkRoof);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 0.94 + t * 0.76;
        g.add(body, win, roof);
      }
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.05, 0.45, 6), goldMat);
      spire.position.y = 2.02;
      g.add(spire);
    } else {
      // Festival Hanging Lantern Stand (Chochin Pole Rack)
      for (const sx of [-0.46, 0.46]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.65, 6), trunkMat);
        post.position.set(sx, 0.82, 0);
        g.add(post);
      }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 6), trunkMat);
      bar.rotation.z = Math.PI / 2;
      bar.position.y = 1.6;
      g.add(bar);
      for (const lx of [-0.26, 0, 0.26]) {
        const ch = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), lx === 0 ? warmWin : new THREE.MeshBasicMaterial({ color: '#ff8fb8' }));
        ch.scale.set(0.85, 1.3, 0.85);
        ch.position.set(lx, 1.34, 0);
        g.add(ch);
      }
    }
  } else if (style === 'crystal') {
    if (v === 0) {
      const c1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 0), accentMat);
      c1.scale.set(0.7, 2.2, 0.7);
      c1.position.y = 1.3;
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.04, 6, 20), warmWin);
      orbit.rotation.x = 1.1;
      orbit.position.y = 1.45;
      spinners.push({ mesh: orbit, axis: 'z', speed: 2.0 });
      bobbers.push({ mesh: c1, baseY: 1.3, amp: 0.12, speed: 2.2 });
      g.add(c1, orbit);
    } else if (v === 1) {
      // Spinning Brass Astrolabe Armillary Sphere on Fluted Column
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.48, 0.28, 8), propMat);
      base.position.y = 0.14;
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.78, 8), goldMat);
      ped.position.y = 0.65;
      const r1 = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.045, 6, 20), goldMat);
      r1.position.y = 1.58;
      const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.038, 6, 18), warmWin);
      r2.position.y = 1.58;
      r2.rotation.y = Math.PI / 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), accentMat);
      star.position.y = 1.58;
      spinners.push({ mesh: r1, axis: 'y', speed: 1.3 }, { mesh: r2, axis: 'x', speed: 1.9 });
      g.add(base, ped, r1, r2, star);
    } else if (v === 2) {
      // Floating Crescent-Moon Star Shrine
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 0.38, 8), propMat);
      base.position.y = 0.19;
      const moon = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.11, 6, 16, Math.PI * 1.35), warmWin);
      moon.position.y = 1.38;
      moon.rotation.z = 0.6;
      bobbers.push({ mesh: moon, baseY: 1.38, amp: 0.14, speed: 1.8 });
      g.add(base, moon);
    } else if (v === 3) {
      // Crystalline Prism Cluster with Starlight Core
      for (const [ox, oz, h, rz] of [[0, 0, 1.85, 0], [0.38, 0.18, 1.25, -0.32], [-0.36, -0.16, 1.12, 0.28]]) {
        const pr = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), accentMat);
        pr.scale.set(0.65, h, 0.65);
        pr.position.set(ox, h * 0.45, oz);
        pr.rotation.z = rz;
        g.add(pr);
      }
    } else if (v === 4) {
      // Nebula Sundial Pillar
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.38, 8), propMat);
      col.position.y = 0.69;
      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.08, 12), goldMat);
      dial.position.y = 1.4;
      const pin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.58, 4), warmWin);
      pin.position.y = 1.68;
      pin.rotation.z = -0.35;
      g.add(col, dial, pin);
    } else if (v === 5) {
      // ANIMATED CRUISING STAR-CRUISER SPACECRAFT SQUADRON gliding through the nebula!
      const hullMat = new THREE.MeshStandardMaterial({ color: '#d8e6ff', metalness: 0.72, roughness: 0.22 });
      const engineGlow = new THREE.MeshBasicMaterial({ color: '#78f5ff' });
      for (const [ox, oy, oz, sc] of [[0, 1.85, 0, 1.0], [0.85, 2.35, 0.82, 0.72], [-0.82, 1.45, 0.72, 0.68]]) {
        const ship = new THREE.Group();
        ship.position.set(ox, oy, oz);
        const nose = new THREE.Mesh(new THREE.ConeGeometry(0.28 * sc, 1.25 * sc, 6), hullMat);
        nose.rotation.x = -Math.PI / 2;
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.15 * sc, 0.08 * sc, 0.42 * sc), accentMat);
        wing.position.z = 0.22 * sc;
        const thr = new THREE.Mesh(new THREE.SphereGeometry(0.16 * sc, 8, 6), engineGlow);
        thr.position.z = 0.66 * sc;
        ship.add(nose, wing, thr);
        bobbers.push({ mesh: ship, baseY: oy, amp: 0.18 * sc, speed: 2.0 + sc });
        g.add(ship);
      }
      g.userData.migrateSpeed = 4.6;
      g.userData.farSideOnly = true;
    } else if (v === 6) {
      // Miniature Astral Brass Telescope Tripod
      const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.32, 1.15, 6), goldMat);
      ped.position.y = 0.57;
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.35, 10), goldMat);
      tube.rotation.z = -0.78;
      tube.position.set(0.18, 1.32, 0);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), accentMat);
      lens.position.set(0.65, 1.75, 0);
      g.add(ped, tube, lens);
    } else {
      // Starlight Miniature Portal Arch
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.1, 6, 20), goldMat);
      ring.position.y = 0.95;
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.28, 0.45), propMat);
      base.position.y = 0.14;
      const veil = new THREE.Mesh(new THREE.CircleGeometry(0.66, 16), new THREE.MeshBasicMaterial({ color: '#9e6bff', transparent: true, opacity: 0.42, side: THREE.DoubleSide }));
      veil.position.y = 0.95;
      g.add(base, ring, veil);
    }
  } else if (style === 'coral') {
    const marble = new THREE.MeshStandardMaterial({ color: '#9ee0eb', roughness: 0.42 });
    if (v === 0) {
      // Dense Multi-Branch Glowing Reef Coral Garden Cluster!
      for (const [ox, oz, sc] of [[0, 0, 1.15], [0.85, 0.42, 0.84], [-0.78, -0.35, 0.78]]) {
        for (let b = 0; b < 4; b++) {
          const br = new THREE.Mesh(new THREE.CylinderGeometry(0.1 * sc, 0.2 * sc, (1.35 + (b % 2) * 0.55) * sc, 7), b % 2 === 1 ? accentMat : propMat);
          const ang = (b / 4) * Math.PI * 2;
          br.position.set(ox + Math.cos(ang) * 0.28 * sc, 0.78 * sc, oz + Math.sin(ang) * 0.28 * sc);
          br.rotation.z = -Math.cos(ang) * 0.34;
          g.add(br);
        }
      }
    } else if (v === 1) {
      // ANIMATED SWIMMING MANTA RAY & GLOWING SCHOOL OF FISH gliding through the deep reef!
      const rayMat = new THREE.MeshStandardMaterial({ color: '#2ea8d4', emissive: '#105878', emissiveIntensity: 0.55, roughness: 0.25 });
      const manta = new THREE.Group();
      manta.position.y = 1.95;
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.45, 4), rayMat);
      wing.scale.set(1.6, 0.16, 1.0);
      wing.rotation.y = Math.PI / 4;
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.01, 1.35, 5), accentMat);
      tail.rotation.x = Math.PI / 2;
      tail.position.z = 1.05;
      manta.add(wing, tail);
      bobbers.push({ mesh: manta, baseY: 1.95, amp: 0.28, speed: 2.2 });
      g.add(manta);
      for (let f = 0; f < 5; f++) {
        const fish = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), f % 2 === 0 ? warmWin : accentMat);
        fish.scale.set(0.55, 0.75, 1.65);
        fish.position.set((f - 2) * 0.32, 1.05 + (f % 2) * 0.35, (f % 3 - 1) * 0.38);
        g.add(fish);
      }
      g.userData.migrateSpeed = 3.4;
      g.userData.farSideOnly = true;
    } else if (v === 2) {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.58, 10, 8, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: '#d49eff', roughness: 0.35 }));
      shell.position.y = 0.58;
      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.25, 12, 10), new THREE.MeshBasicMaterial({ color: '#e8ffff' }));
      pearl.position.y = 0.58;
      g.add(shell, pearl);
    } else if (v === 3) {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.26, 0.75), marble);
      base.position.y = 0.13;
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 1.75, 10), marble);
      col.position.y = 1.05;
      col.rotation.z = 0.1;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.68), marble);
      cap.position.set(-0.09, 1.92, 0);
      const kelp = new THREE.Mesh(new THREE.ConeGeometry(0.24, 1.15, 6), accentMat);
      kelp.position.set(0.42, 0.58, 0.15);
      g.add(base, col, cap, kelp);
    } else if (v === 4) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 0), propMat);
      rock.scale.set(1.2, 0.55, 1.2);
      rock.position.y = 0.22;
      const anem = new THREE.MeshStandardMaterial({ color: '#ff7ec4', emissive: '#a82268', emissiveIntensity: 0.65 });
      for (let t = 0; t < 6; t++) {
        const ang = (t / 6) * Math.PI * 2;
        const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.76, 6), anem);
        stalk.position.set(Math.cos(ang) * 0.26, 0.66, Math.sin(ang) * 0.26);
        stalk.rotation.z = -Math.cos(ang) * 0.35;
        g.add(stalk);
      }
      g.add(rock);
    } else if (v === 5) {
      // Sunken Treasure Ship Hull Ribs seated into grounded wooden keel & seafloor sand mound
      const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.92, 0.24, 8), propMat);
      mound.position.y = 0.12;
      const keel = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 1.08), trunkMat);
      keel.position.y = 0.18;
      g.add(mound, keel);
      for (const oz of [-0.38, 0, 0.38]) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.075, 5, 10, Math.PI * 0.75), trunkMat);
        rib.position.set(0, 0.42, oz);
        rib.rotation.z = -0.35;
        g.add(rib);
      }
      const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), warmWin);
      lantern.position.set(0.15, 0.38, 0);
      g.add(lantern);
    } else if (v === 6) {
      // Sunken Brass Diving Bell with Glowing Porthole
      const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 1.12, 10), goldMat);
      bell.position.y = 0.56;
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
      dome.position.y = 1.12;
      const port = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), warmWin);
      port.position.set(0, 0.68, 0.52);
      g.add(bell, dome, port);
    } else {
      // Glowing Sea-Spire Coral Arch
      for (const sx of [-0.46, 0.46]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.25, 7), propMat);
        leg.position.set(sx, 0.62, 0);
        g.add(leg);
      }
      const arch = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.14, 6, 12, Math.PI), accentMat);
      arch.position.y = 1.22;
      g.add(arch);
    }
  } else if (style === 'clockwork') {
    const copper = new THREE.MeshStandardMaterial({ color: '#a86032', metalness: 0.78, roughness: 0.3 });
    const iron = new THREE.MeshStandardMaterial({ color: '#3b322e', metalness: 0.72, roughness: 0.42 });
    if (v === 0) {
      // Grounded Brass Gear Pedestal with Stanchion, Hub & Twin Interlocking Gears
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.24, 0.68), iron);
      base.position.y = 0.12;
      const ped = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.48), trunkMat);
      ped.position.y = 0.54;
      const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.86, 8), goldMat);
      stanchion.position.set(0, 1.18, -0.08);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.2, 8), goldMat);
      hub.rotation.x = Math.PI / 2;
      hub.position.set(0, 1.56, -0.02);
      const gear = new THREE.Group();
      gear.position.y = 1.56;
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.1, 8, 16), goldMat);
      const bar1 = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.12, 0.08), goldMat);
      const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.14, 0.08), goldMat);
      gear.add(ring, bar1, bar2);
      spinners.push({ mesh: gear, axis: 'z', speed: 1.8 });
      g.add(base, ped, stanchion, hub, gear);
    } else if (v === 1) {
      // Ornate Victorian Dual-Globe Brass Lamp Post
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 0.42, 8), iron);
      base.position.y = 0.21;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 1.95, 8), goldMat);
      post.position.y = 1.32;
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.06), goldMat);
      arm.position.y = 2.18;
      for (const ox of [-0.36, 0.36]) {
        const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), warmWin);
        orb.position.set(ox, 2.34, 0);
        g.add(orb);
      }
      g.add(base, post, arm);
    } else if (v === 2) {
      // Brass Steam-Pressure Boiler Tower with Pipe, Gauge & Spinning Flywheel
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, 0.95), iron);
      plinth.position.y = 0.11;
      const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.48, 1.48, 12), copper);
      tank.position.y = 0.94;
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.44, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), goldMat);
      cap.position.y = 1.68;
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.65, 8), iron);
      stack.position.set(-0.22, 2.15, 0);
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 6), goldMat);
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0.44, 0.98, 0);
      const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.065, 6, 14), goldMat);
      wheel.position.set(0.54, 0.98, 0);
      wheel.rotation.y = Math.PI / 2;
      spinners.push({ mesh: wheel, axis: 'x', speed: 2.6 });
      g.add(plinth, tank, cap, stack, axle, wheel);
    } else if (v === 3) {
      // Ornate Victorian Clock-Face Kiosk with Corner Columns & Glowing Dials
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.26, 0.92), iron);
      base.position.y = 0.13;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.45, 0.76), trunkMat);
      body.position.y = 0.95;
      for (const [fx, fz, ry] of [[0, 0.4, 0], [0.4, 0, Math.PI / 2]]) {
        const face = new THREE.Mesh(new THREE.CircleGeometry(0.28, 16), warmWin);
        face.position.set(fx, 1.32, fz);
        face.rotation.y = ry;
        g.add(face);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.68, 0.56, 4), goldMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.94;
      g.add(base, body, roof);
    } else if (v === 4) {
      // Ornate Copper Tesla-Coil Spire with Grounded Central Core Mast & Glowing Arc Bulb
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.42, 0.5, 8), iron);
      base.position.y = 0.25;
      const coreMast = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.12, 1.32, 8), copper);
      coreMast.position.y = 1.1;
      for (let r = 0; r < 3; r++) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.28 - r * 0.045, 0.045, 6, 14), goldMat);
        coil.rotation.x = Math.PI / 2;
        coil.position.y = 0.72 + r * 0.32;
        g.add(coil);
      }
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), accentMat);
      bulb.position.y = 1.78;
      g.add(base, coreMast, bulb);
    } else if (v === 5) {
      // Brass Viaduct Stone Pier with Glowing Lantern Cupola
      const pier = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.55, 1.02), propMat);
      pier.position.y = 0.77;
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.18, 1.14), goldMat);
      trim.position.y = 1.58;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), warmWin);
      lamp.position.y = 1.88;
      g.add(pier, trim, lamp);
    } else if (v === 6) {
      // Dense Steampunk Factory Block Duo (twin brass boilers, smokestacks & glowing control hall!)
      for (const [ox, oz, h] of [[-0.52, 0, 1.65], [0.58, 0.22, 2.25]]) {
        const hall = new THREE.Mesh(new THREE.BoxGeometry(0.95, h, 0.98), iron);
        hall.position.set(ox, h * 0.5, oz);
        const glass = new THREE.Mesh(new THREE.BoxGeometry(0.99, 0.42, 0.68), warmWin);
        glass.position.set(ox, h * 0.62, oz);
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.15, 8), copper);
        stack.position.set(ox, h + 0.55, oz);
        g.add(hall, glass, stack);
      }
    } else {
      // ANIMATED GLIDING BRASS STEAM-CARRIAGE cruising beside the clockwork factories!
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.42, 1.52), copper);
      chassis.position.y = 0.38;
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.86), iron);
      cab.position.set(0, 0.82, 0.18);
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.52), warmWin);
      win.position.set(0, 0.86, 0.18);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), warmWin);
      lamp.position.set(0, 0.5, -0.78);
      g.add(chassis, cab, win, lamp);
      g.userData.migrateSpeed = 3.5;
    }
  } else {
    // Aurora Alpine: 8 richly crafted dense northern miniatures + living reindeer herds!
    const darkPine = new THREE.MeshStandardMaterial({ color: '#16453a', roughness: 0.78 });
    const redTimber = new THREE.MeshStandardMaterial({ color: '#8f362c', roughness: 0.72 });
    if (v === 0) {
      // Dense 5-Tree Snow-Laden Alpine Pine Forest Cluster!
      const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.38, 0.22, 8), snowMat);
      mound.position.y = 0.11;
      g.add(mound);
      for (const [ox, oz, sc, matP] of [[0, 0, 1.18, propMat], [0.85, 0.36, 0.88, darkPine], [-0.78, -0.32, 0.82, propMat], [0.28, -0.82, 0.72, darkPine], [-0.36, 0.78, 0.68, propMat]]) {
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * sc, 0.2 * sc, 0.72 * sc, 7), trunkMat);
        trunk.position.set(ox, 0.36 * sc, oz);
        const t1 = new THREE.Mesh(new THREE.ConeGeometry(0.92 * sc, 1.22 * sc, 7), matP);
        t1.position.set(ox, 1.16 * sc, oz);
        const t2 = new THREE.Mesh(new THREE.ConeGeometry(0.68 * sc, 1.08 * sc, 7), matP);
        t2.position.set(ox, 1.78 * sc, oz);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38 * sc, 0.54 * sc, 7), snowMat);
        cap.position.set(ox, 2.24 * sc, oz);
        g.add(trunk, t1, t2, cap);
      }
    } else if (v === 4) {
      // ANIMATED TROTTING ARCTIC REINDEER HERD (4 antlered reindeer racing through the snow!)
      const furMat = new THREE.MeshStandardMaterial({ color: '#9c7352', roughness: 0.78 });
      const antlerMat = new THREE.MeshStandardMaterial({ color: '#e6d6bc', roughness: 0.65 });
      const pts = [[0, 0, 1.0], [-0.68, 0.58, 0.9], [0.64, 0.44, 0.92], [-0.18, 1.15, 0.76]];
      for (let k = 0; k < pts.length; k++) {
        const [ox, oz, sc] = pts[k];
        const rd = new THREE.Group();
        rd.position.set(ox, 0, oz);
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.34 * sc, 0.36 * sc, 0.8 * sc), furMat);
        body.position.y = 0.64 * sc;
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.18 * sc, 0.38 * sc, 0.2 * sc), furMat);
        neck.position.set(0, 0.9 * sc, -0.34 * sc);
        neck.rotation.x = 0.28;
        const head = new THREE.Mesh(new THREE.BoxGeometry(0.18 * sc, 0.18 * sc, 0.3 * sc), furMat);
        head.position.set(0, 1.08 * sc, -0.46 * sc);
        const antler = new THREE.Mesh(new THREE.TorusGeometry(0.22 * sc, 0.03 * sc, 5, 10, Math.PI), antlerMat);
        antler.position.set(0, 1.24 * sc, -0.42 * sc);
        antler.rotation.x = Math.PI;
        for (const [lx, lz] of [[-0.11, -0.24], [0.11, -0.24], [-0.11, 0.24], [0.11, 0.24]]) {
          const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06 * sc, 0.5 * sc, 0.06 * sc), furMat);
          leg.position.set(lx * sc, 0.25 * sc, lz * sc);
          rd.add(leg);
        }
        rd.add(body, neck, head, antler);
        bobbers.push({ mesh: rd, baseY: 0, amp: 0.14 * sc, speed: 6.8 + k * 0.7 });
        g.add(rd);
      }
      g.userData.migrateSpeed = 3.0;
    } else if (v === 1) {
      // Artisan Alpine Timber Chalet with Stone Foundation, Overhanging Snow Roof, Glowing Panes & Chimney!
      const found = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.28, 1.12), stoneMat);
      found.position.y = 0.14;
      const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.82, 1.0), seed % 2 === 0 ? trunkMat : redTimber);
      cabin.position.y = 0.66;
      const winL = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.28, 0.28), warmWin);
      winL.position.set(0, 0.68, -0.22);
      const winR = winL.clone();
      winR.position.z = 0.22;
      const door = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.44, 1.04), new THREE.MeshStandardMaterial({ color: '#422818' }));
      door.position.set(0, 0.48, 0);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(1.16, 0.78, 4), snowMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = 1.44;
      const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.52, 0.24), stoneMat);
      chimney.position.set(0.32, 1.56, -0.22);
      const smoke = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 6), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.65 }));
      smoke.position.set(0.32, 2.02, -0.22);
      bobbers.push({ mesh: smoke, baseY: 2.02, amp: 0.14, speed: 2.0 });
      g.add(found, cabin, winL, winR, door, roof, chimney, smoke);
    } else if (v === 2) {
      // Sparkling Frozen Glacier Crystal Cluster on Ice Base
      const base = new THREE.Mesh(new THREE.DodecahedronGeometry(0.58, 0), snowMat);
      base.scale.set(1.25, 0.35, 1.25);
      base.position.y = 0.14;
      const c1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), accentMat);
      c1.scale.set(0.65, 2.25, 0.65);
      c1.position.y = 1.0;
      const c2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), accentMat);
      c2.scale.set(0.65, 1.85, 0.65);
      c2.position.set(0.38, 0.62, 0.18);
      c2.rotation.z = -0.35;
      const c3 = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), accentMat);
      c3.scale.set(0.65, 1.5, 0.65);
      c3.position.set(-0.34, 0.48, -0.15);
      c3.rotation.z = 0.32;
      g.add(base, c1, c2, c3);
    } else if (v === 3) {
      // Alpine Stone-Base Timber Windmill Tower with Spinning Sails & Warm Window
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.68, 0.55, 8), stoneMat);
      base.position.y = 0.27;
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.52, 1.48, 8), trunkMat);
      tower.position.y = 1.25;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.52, 8), snowMat);
      roof.position.y = 2.22;
      const win = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.92), warmWin);
      win.position.y = 1.15;
      const rotor = new THREE.Group();
      rotor.position.set(0.48, 1.82, 0);
      for (let b = 0; b < 4; b++) {
        const sail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.05, 0.2), new THREE.MeshStandardMaterial({ color: '#f7ead4', roughness: 0.7 }));
        sail.rotation.x = (b / 4) * Math.PI * 2;
        rotor.add(sail);
      }
      spinners.push({ mesh: rotor, axis: 'x', speed: 1.6 });
      g.add(base, tower, roof, win, rotor);
    } else if (v === 5) {
      // Cozy Winter Campfire, Log Bench & Frosted Top-Hat Snowman with Scarf
      const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.34, 10, 8), snowMat);
      b1.position.set(-0.34, 0.32, 0);
      const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), snowMat);
      b2.position.set(-0.34, 0.78, 0);
      const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.05, 5, 10), redTimber);
      scarf.rotation.x = Math.PI / 2;
      scarf.position.set(-0.34, 0.6, 0);
      const hat = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.24, 8), new THREE.MeshStandardMaterial({ color: '#2b2430', roughness: 0.7 }));
      hat.position.set(-0.34, 1.06, 0);
      const logs = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.56, 6), trunkMat);
      logs.rotation.z = Math.PI / 2;
      logs.position.set(0.48, 0.08, 0.18);
      const fire = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), warmWin);
      fire.position.set(0.48, 0.28, 0.18);
      bobbers.push({ mesh: fire, baseY: 0.28, amp: 0.07, speed: 4.5 });
      g.add(b1, b2, scarf, hat, logs, fire);
    } else if (v === 6) {
      // Miniature Northern Bell-Tower Chapel with Glowing Rose Window
      const nave = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.92, 1.15), stoneMat);
      nave.position.y = 0.46;
      const steeple = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.25, 0.56), stoneMat);
      steeple.position.set(0, 1.22, -0.25);
      const spire = new THREE.Mesh(new THREE.ConeGeometry(0.46, 0.95, 4), new THREE.MeshStandardMaterial({ color: '#2b4a78', roughness: 0.5 }));
      spire.rotation.y = Math.PI / 4;
      spire.position.set(0, 2.3, -0.25);
      const rose = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), warmWin);
      rose.position.set(0, 0.62, 0.6);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.92, 0.55, 4), snowMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(0, 1.18, 0.14);
      g.add(nave, steeple, spire, rose, roof);
    } else {
      // Alpine Timber Watch-Gazebo & Glowing Brass Telegraph Mast
      const deck = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.22, 6), stoneMat);
      deck.position.y = 0.11;
      for (let k = 0; k < 4; k++) {
        const ang = (k / 4) * Math.PI * 2;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.05, 6), trunkMat);
        post.position.set(Math.cos(ang) * 0.46, 0.72, Math.sin(ang) * 0.46);
        g.add(post);
      }
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.84, 0.56, 6), snowMat);
      roof.position.y = 1.48;
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), warmWin);
      lamp.position.y = 1.05;
      g.add(deck, roof, lamp);
    }
  }

  g.userData.spinners = spinners;
  g.userData.bobbers = bobbers;
  return g;
}

/**
 * Exact C¹-smooth Hermite plateau elevation + slope evaluator shared by tracks, terrain,
 * passages, train cars, enemies & camera!
 */
export function evalPassageElevation(meta, localZ) {
  if (!meta || !meta.peakY) return { y: 0, slope: 0 };
  const d = Math.abs(localZ);
  const hf = meta.halfFlat || 18;
  const rl = meta.rampLen || 16;
  if (d <= hf) return { y: meta.peakY, slope: 0 };
  if (d >= hf + rl) return { y: 0, slope: 0 };
  const u = (d - hf) / rl;
  const f = 1 - (3 * u * u - 2 * u * u * u);
  const dfDu = -(6 * u - 6 * u * u);
  const sign = localZ >= 0 ? 1 : -1;
  return { y: meta.peakY * f, slope: meta.peakY * sign * (dfDu / rl) };
}

/** Helper to build a stylized low-poly vehicle (car, bus, truck, tractor) for overpasses & crossings */
function makeTrafficVehicle(kind, bodyCol, warmGlow) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.44, metalness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#9ee8ff', roughness: 0.16, metalness: 0.55 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#22242a', roughness: 0.8 });
  const tailGlow = new THREE.MeshBasicMaterial({ color: '#ff4238' });

  const len = kind === 'bus' ? 2.5 : kind === 'truck' ? 2.0 : 1.45;
  const h = kind === 'bus' ? 0.82 : 0.42;
  const w = kind === 'bus' ? 0.78 : 0.68;
  const base = new THREE.Mesh(new THREE.BoxGeometry(w, h, len), bodyMat);
  base.position.y = 0.24 + h * 0.5;
  g.add(base);
  if (kind === 'car') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.88, 0.34, len * 0.54), glassMat);
    cab.position.set(0, 0.78, 0.06);
    g.add(cab);
  } else if (kind === 'bus') {
    const win = new THREE.Mesh(new THREE.BoxGeometry(w + 0.04, 0.28, len * 0.84), warmGlow);
    win.position.set(0, 0.8, 0);
    g.add(win);
  } else {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(w * 0.9, 0.44, 0.62), bodyMat);
    cab.position.set(0, 0.82, -len * 0.26);
    const cargo = new THREE.Mesh(new THREE.BoxGeometry(w * 0.94, 0.48, len * 0.54), new THREE.MeshStandardMaterial({ color: '#ebe4d5', roughness: 0.7 }));
    cargo.position.set(0, 0.84, len * 0.22);
    g.add(cab, cargo);
  }
  const headL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.1, 0.08), warmGlow);
  headL.position.set(0, 0.38, -len * 0.5 - 0.02);
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(w * 0.86, 0.1, 0.08), tailGlow);
  tailL.position.set(0, 0.38, len * 0.5 + 0.02);
  g.add(headL, tailL);
  for (const sx of [-w * 0.48, w * 0.48]) {
    for (const sz of [-len * 0.32, len * 0.32]) {
      const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 8), wheelMat);
      wh.rotation.z = Math.PI / 2;
      wh.position.set(sx, 0.18, sz);
      g.add(wh);
    }
  }
  return g;
}

/**
 * Dynamic 3D Elevation & Railway Engineering Passages that the train PHYSICALLY CLIMBS, DIVES & DRIVES THROUGH:
 * - 'viaduct'  (peakY +4.2): Monumental elevated stone/steel/neon viaduct high above rivers/roads with traffic below!
 * - 'underpass'(peakY -2.2): Sunken cutaway subway/highway underpass with animated road traffic driving OVERHEAD!
 * - 'bridge'   (peakY +1.8): Elevated sea-crossing / maple-gorge / polar-iceberg truss bridge with islands & ships!
 * - 'tunnel'   (peakY +1.2 mountain OR -1.2 glass undersea aquarium / metro overpass) with swimming rays/sharks or peaks!
 * - 'crossing' (peakY 0.0):  Busy roadside level crossing with station platform, lowered gates & waiting vehicles!
 */
export function createTrackPassage(biome, kind = 'bridge') {
  const g = new THREE.Group();
  const spinners = [];
  const movers = [];
  const style = biome.propStyle;
  const warmGlow = new THREE.MeshBasicMaterial({ color: '#ffe594' });
  const accentGlow = new THREE.MeshBasicMaterial({ color: biome.accent || '#ffe28a' });
  const spanX = 2.65;

  if (kind === 'sky_ascent') {
    // SOARING CELESTIAL SKY-ASCENT VIADUCT: 128-unit marble & gold sky-bridge climbing +9.5u straight up into the clouds!
    const HALF_FLAT = 26;
    const RAMP_LEN = 38;
    const PEAK_Y = 9.5;
    const TOTAL_HALF = HALF_FLAT + RAMP_LEN;
    const TOTAL_LEN = TOTAL_HALF * 2;
    const evMeta = { peakY: PEAK_Y, halfFlat: HALF_FLAT, rampLen: RAMP_LEN, groundDip: 0 };

    const marbleMat = new THREE.MeshStandardMaterial({ color: '#eef4ff', roughness: 0.42, metalness: 0.12 });
    const trimGold = new THREE.MeshStandardMaterial({ color: '#f0c45a', roughness: 0.26, metalness: 0.84 });
    const cloudMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78 });
    const cloudRimMat = new THREE.MeshStandardMaterial({ color: '#dbeaff', roughness: 0.82 });

    // Continuous pitched marble viaduct deck + gilded balustrades along BOTH ramps AND summit!
    const segStep = 2.0;
    for (let z0 = -TOTAL_HALF; z0 < TOTAL_HALF - 0.01; z0 += segStep) {
      const z1 = Math.min(TOTAL_HALF, z0 + segStep);
      const zm = (z0 + z1) * 0.5;
      const y0 = evalPassageElevation(evMeta, z0).y;
      const y1 = evalPassageElevation(evMeta, z1).y;
      const ym = (y0 + y1) * 0.5;
      const dy = y1 - y0;
      const dzSeg = z1 - z0;
      const segLen = Math.hypot(dzSeg, dy) + 0.18;
      const rx = Math.atan(-dy / dzSeg);

      const deck = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.86, 0.48, segLen), marbleMat);
      deck.position.set(0, ym - 0.30, zm);
      deck.rotation.x = rx;

      const farRail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.74, segLen), trimGold);
      farRail.position.set(-spanX - 0.2, ym + 0.32, zm);
      farRail.rotation.x = rx;

      const nearRail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.36, segLen), trimGold);
      nearRail.position.set(spanX + 0.2, ym + 0.14, zm);
      nearRail.rotation.x = rx;

      g.add(deck, farRail, nearRail);
    }

    // Tall Monumental Marble Colonnade Piers plunging down through the clouds + glowing celestial lanterns!
    for (let z = -TOTAL_HALF + 4; z <= TOTAL_HALF - 4; z += 8.0) {
      const ev = evalPassageElevation(evMeta, z);
      const py = ev.y;
      const slopeDrop = Math.abs(ev.slope) * 0.56;
      const capY = py - 0.56;
      const pierTop = py - 0.36 - slopeDrop;
      if (pierTop > 0.3) {
        const pierH = pierTop + 0.25;
        const pier = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.72, pierH, 1.12), marbleMat);
        pier.position.set(0, pierH * 0.5 - 0.25, z);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 1.06, 0.4, 1.82), trimGold);
        cap.position.set(0, capY, z);
        cap.rotation.x = Math.atan(-ev.slope);
        g.add(pier, cap);
      }
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.0, 6), trimGold);
      post.position.set(-spanX - 0.16, py + 0.98, z);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), warmGlow);
      orb.position.set(-spanX - 0.16, py + 2.1, z);
      g.add(post, orb);
    }

    // 6 Grand Golden Celestial Archways framing the skyward ascent & open Summit Plaza (z in [-10, +10] clear for Boss Gate!)
    for (const az of [-48, -26, -12, 12, 26, 48]) {
      const ay = evalPassageElevation(evMeta, az).y;
      for (const sx of [-spanX - 0.15, spanX + 0.15]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 3.6, 8), marbleMat);
        col.position.set(sx, ay + 1.8, az);
        g.add(col);
      }
      const crown = new THREE.Mesh(new THREE.TorusGeometry(spanX + 0.15, 0.22, 8, 22, Math.PI), trimGold);
      crown.position.set(0, ay + 3.55, az);
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 0), warmGlow);
      star.position.set(0, ay + 3.55 + spanX + 0.55, az);
      g.add(crown, star);
    }

    // Swirling 3D Cumulus Cloud Sea drifting lazily UNDERNEATH the soaring +9.5u sky-viaduct piers!
    const cloudConfigs = [
      [-16, -42, 1.8, 2.4], [12, -34, 2.8, -2.1], [-26, -22, 4.8, 2.8], [18, -16, 4.4, -2.4],
      [-8, -10, 5.8, 2.2], [22, -2, 5.4, -2.6], [-20, 6, 6.0, 2.5], [10, 12, 5.6, -2.0],
      [-28, 20, 4.9, 2.7], [16, 26, 3.8, -2.3], [-12, 34, 2.8, 2.1], [20, 42, 1.9, -2.2],
      [0, -24, 5.2, 1.9], [0, 22, 4.8, -1.8],
    ];
    cloudConfigs.forEach(([cx, cz, cy, spd], idx) => {
      const deckY = evalPassageElevation(evMeta, cz).y;
      const safeY = Math.min(cy, Math.max(0.65, deckY - 2.45));
      const cg = new THREE.Group();
      for (const [px, py, pz, r] of [[0, 0, 0, 2.8], [2.4, -0.2, 0.8, 2.0], [-2.3, -0.15, -0.6, 2.1], [0.6, 0.55, -0.9, 1.8]]) {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 1), idx % 2 === 0 ? cloudMat : cloudRimMat);
        puff.scale.set(1.55, 0.52, 1.25);
        puff.position.set(px, py, pz);
        cg.add(puff);
      }
      cg.position.set(cx, safeY, cz);
      g.add(cg);
      movers.push({ mesh: cg, baseX: cx, baseY: safeY, bobAmp: 0.22, speedX: spd, minX: -48, maxX: 40 });
    });

    g.userData.length = TOTAL_LEN;
    g.userData.flatLength = TOTAL_LEN;
    g.userData.kind = 'sky_ascent';
    g.userData.elev = evMeta;
    g.userData.movers = movers;
  } else if (kind === 'viaduct') {
    // GRAND ELEVATED SKY-VIADUCT: Train climbs +4.2 units into the air over rivers & highways!
    const LEN = 48;
    const HALF_FLAT = 24;
    const RAMP_LEN = 22;
    const PEAK_Y = 4.2;
    const isMetro = style === 'metro';
    const isModern = isMetro || style === 'crystal' || style === 'glacier';
    const pierMat = new THREE.MeshStandardMaterial({
      color: isMetro ? '#334263' : style === 'autumn' ? '#9e382b' : style === 'oasis' ? '#cfa463' : style === 'spire' ? '#36262a' : '#8a8177',
      metalness: isModern ? 0.58 : 0.16,
      roughness: isModern ? 0.36 : 0.78,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: isMetro ? '#4df6ff' : style === 'clockwork' || style === 'oasis' ? '#e6be5c' : '#d6cfc2',
      metalness: 0.45,
      roughness: 0.42,
    });

    // High Elevated Deck at y = PEAK_Y (flush with HALF_FLAT, top cleanly beneath rails!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.76, 0.44, LEN), pierMat);
    deck.position.set(0, PEAK_Y - 0.235, 0);
    const farRail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, LEN), trimMat);
    farRail.position.set(-spanX - 0.18, PEAK_Y + 0.36, 0);
    const nearRail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, LEN), trimMat);
    nearRail.position.set(spanX + 0.18, PEAK_Y + 0.21, 0);
    g.add(deck, farRail, nearRail);

    // Tall Monumental Viaduct Piers & Thick End Abutments dropping all the way down to ground (y = 0)!
    // End abutments (2.8u deep, ±3.03 wide) cleanly enclose the ±2.85 embankment ramp transition!
    const pierStep = 8.0;
    for (let z = -HALF_FLAT; z <= HALF_FLAT + 0.1; z += pierStep) {
      const isEnd = Math.abs(Math.abs(z) - HALF_FLAT) < 0.5;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.76, PEAK_Y - 0.05, isEnd ? 2.8 : 1.45), pierMat);
      pier.position.set(0, (PEAK_Y - 0.05) * 0.5, z);
      const lampPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.85, 6), trimMat);
      lampPost.position.set(-spanX - 0.12, PEAK_Y + 0.92, z);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), isMetro ? accentGlow : warmGlow);
      lamp.position.set(-spanX - 0.12, PEAK_Y + 1.92, z);
      g.add(pier, lampPost, lamp);
      if (z < HALF_FLAT - 0.5) {
        // Arch crown sits at 0.15 + 3.28 + 0.28 = 3.71, cleanly tucked beneath the 3.745 viaduct deck soffit!
        const arch = new THREE.Mesh(new THREE.TorusGeometry(pierStep * 0.41, 0.28, 6, 14, Math.PI), pierMat);
        arch.rotation.y = Math.PI / 2;
        arch.position.set(-spanX * 0.65, PEAK_Y - 4.05, z + pierStep * 0.5);
        g.add(arch);
      }
    }

    // Ground-level River OR City Avenue passing UNDERNEATH the towering viaduct!
    if (isMetro || style === 'town' || style === 'clockwork') {
      const roadMat = new THREE.MeshStandardMaterial({ color: '#3b404d', roughness: 0.88 });
      const road = new THREE.Mesh(new THREE.PlaneGeometry(480, 14), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(0, 0.02, 0);
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(480, 0.3), warmGlow);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(0, 0.026, 0);
      g.add(road, dash);
      const carPalette = ['#e84a3c', '#3d98e6', '#f2be38', '#42c982', '#eef2f7', '#ff64a8'];
      const lanes = [
        [-22, -3.6, 5.2, 'car'], [-4, -3.6, 5.2, 'bus'], [14, -3.6, 5.2, 'car'],
        [24, 3.6, -4.6, 'truck'], [6, 3.6, -4.6, 'car'], [-14, 3.6, -4.6, 'car'],
      ];
      lanes.forEach(([cx, cz, spd, vKind], idx) => {
        const veh = makeTrafficVehicle(vKind, carPalette[idx % carPalette.length], warmGlow);
        veh.position.set(cx, 0.02, cz);
        veh.rotation.y = spd > 0 ? -Math.PI / 2 : Math.PI / 2;
        g.add(veh);
        movers.push({ mesh: veh, baseX: cx, baseY: 0.02, bobAmp: 0.0, speedX: spd, minX: -40, maxX: 34 });
      });
    } else {
      const waterCol = style === 'spire' ? '#ff5514' : style === 'crystal' ? '#2c1b66' : '#248db5';
      const river = new THREE.Mesh(
        new THREE.PlaneGeometry(480, 32),
        new THREE.MeshStandardMaterial({ color: waterCol, emissive: style === 'spire' ? '#c92e00' : '#0b2d42', emissiveIntensity: style === 'spire' ? 0.8 : 0.25, roughness: 0.14, metalness: 0.42 })
      );
      river.rotation.x = -Math.PI / 2;
      river.position.set(0, 0.02, 0);
      g.add(river);
      if (style !== 'spire' && style !== 'crystal') {
        const whiteMat = new THREE.MeshStandardMaterial({ color: '#f7fafc', roughness: 0.45 });
        const woodMat = new THREE.MeshStandardMaterial({ color: '#824b28', roughness: 0.8 });
        for (const [sx, sz, spd] of [[-18, -4.0, 2.8], [16, 4.0, -2.5], [-8, 11.5, 3.2]]) {
          const boat = new THREE.Group();
          boat.position.set(sx, 0.04, sz);
          boat.rotation.y = spd > 0 ? Math.PI / 2 : -Math.PI / 2;
          const hull = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.42, 2.45), whiteMat);
          hull.position.y = 0.22;
          const cab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.46, 1.25), woodMat);
          cab.position.y = 0.64;
          const win = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.18, 0.92), warmGlow);
          win.position.y = 0.68;
          boat.add(hull, cab, win);
          g.add(boat);
          movers.push({ mesh: boat, baseX: sx, baseY: 0.04, bobAmp: 0.05, speedX: spd, minX: -40, maxX: 34 });
        }
      }
    }

    g.userData.length = (HALF_FLAT + RAMP_LEN) * 2;
    g.userData.flatLength = LEN;
    g.userData.kind = 'viaduct';
    g.userData.elev = { peakY: PEAK_Y, halfFlat: HALF_FLAT, rampLen: RAMP_LEN, groundDip: 0 };
    g.userData.movers = movers;
  } else if (kind === 'underpass') {
    // SUNKEN SUBWAY / HIGHWAY UNDERPASS: Train dives -3.0 units underground while a COMPLETE, CONTINUOUS
    // horizon-to-horizon avenue crosses overhead with 3.19u clearance (clears tallest 2.61u Lv.3 halos cleanly!)
    const LEN = 36;
    const HALF_FLAT = 18;
    const RAMP_LEN = 20;
    const PEAK_Y = -3.0;
    const isMetro = style === 'metro';
    const wallMat = new THREE.MeshStandardMaterial({
      color: isMetro ? '#2d3752' : style === 'town' || style === 'autumn' ? '#7a4b3a' : '#58606e',
      roughness: 0.84,
    });
    const concreteMat = new THREE.MeshStandardMaterial({ color: '#78808f', roughness: 0.8 });
    const roadMat = new THREE.MeshStandardMaterial({ color: '#393e4a', roughness: 0.88 });
    const railGlow = isMetro || style === 'crystal' || style === 'coral' ? accentGlow : warmGlow;

    // Clean Far Retaining Wall anchored flush to ground level (y = +0.20) with pilasters & recessed subway strip!
    const wallH = Math.abs(PEAK_Y) + 0.2;
    const farWall = new THREE.Mesh(new THREE.BoxGeometry(0.7, wallH, LEN), wallMat);
    farWall.position.set(-spanX - 0.35, PEAK_Y + wallH * 0.5, 0);
    const farCoping = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.22, LEN + 0.4), concreteMat);
    farCoping.position.set(-spanX - 0.35, 0.24, 0);
    const lightStrip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, LEN - 0.6), railGlow);
    lightStrip.position.set(-spanX + 0.04, PEAK_Y + 1.65, 0);
    const nearCurb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, LEN), concreteMat);
    nearCurb.position.set(spanX + 0.25, PEAK_Y + 0.24, 0);
    g.add(farWall, farCoping, lightStrip, nearCurb);

    // Recessed Concrete Retaining Pilasters & Warm Wall Sconces along Far Wall (no floating mid-air ceiling ribs!)
    for (let z = -HALF_FLAT + 1; z <= HALF_FLAT - 0.9; z += 6.0) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, wallH, 0.42), concreteMat);
      col.position.set(-spanX - 0.04, PEAK_Y + wallH * 0.5, z);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.26, 0.55), railGlow);
      lamp.position.set(-spanX + 0.14, PEAK_Y + 2.2, z);
      g.add(col, lamp);
    }

    // CONTINUOUS HORIZON-TO-HORIZON OVERPASS AVENUE crossing cleanly over the sunken railway trench!
    // Spans x in [-4.4, +14.2] at y = +0.56 (soffit +0.19 => 3.19u clearance above PEAK_Y = -3.0!), with gentle ground ramps on BOTH sides!
    const roadW = 7.4;
    const BRIDGE_TOP_Y = 0.56;
    const GROUND_ROAD_Y = 0.03;
    const SPAN_X0 = -4.4;
    const SPAN_X1 = 14.2;
    const RAMP_X = 8.5;
    const spanLen = SPAN_X1 - SPAN_X0;
    const spanMidX = (SPAN_X0 + SPAN_X1) * 0.5;

    const getRoadTopY = (x) => {
      if (x >= SPAN_X0 && x <= SPAN_X1) return BRIDGE_TOP_Y;
      if (x < SPAN_X0 && x > SPAN_X0 - RAMP_X) {
        const u = (x - (SPAN_X0 - RAMP_X)) / RAMP_X;
        return GROUND_ROAD_Y + (BRIDGE_TOP_Y - GROUND_ROAD_Y) * (u * u * (3 - 2 * u));
      }
      if (x > SPAN_X1 && x < SPAN_X1 + RAMP_X) {
        const u = (SPAN_X1 + RAMP_X - x) / RAMP_X;
        return GROUND_ROAD_Y + (BRIDGE_TOP_Y - GROUND_ROAD_Y) * (u * u * (3 - 2 * u));
      }
      return GROUND_ROAD_Y;
    };

    // Main Structural Overpass Girder Deck across the trench (x = -4.4 .. +14.2)
    const bridgeDeck = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.36, roadW), concreteMat);
    bridgeDeck.position.set(spanMidX, BRIDGE_TOP_Y - 0.19, 0);
    const bridgeAsphalt = new THREE.Mesh(new THREE.BoxGeometry(spanLen + 0.1, 0.04, roadW - 0.56), roadMat);
    bridgeAsphalt.position.set(spanMidX, BRIDGE_TOP_Y, 0);
    const bridgeDash = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.025, 0.24), warmGlow);
    bridgeDash.position.set(spanMidX, BRIDGE_TOP_Y + 0.025, 0);
    g.add(bridgeDeck, bridgeAsphalt, bridgeDash);

    // Low Concrete Safety Parapets along the Bridge Span
    for (const sz of [-roadW * 0.5 + 0.16, roadW * 0.5 - 0.16]) {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(spanLen, 0.44, 0.28), concreteMat);
      parapet.position.set(spanMidX, BRIDGE_TOP_Y + 0.22, sz);
      g.add(parapet);
    }

    // Solid Grounded Bridge Abutments at BOTH Banks (-4.1 & +14.0) + Intermediate Piers outside Train Clearance (+3.7 & +8.8)
    for (const [px, botY, pw] of [
      [-4.1, PEAK_Y - 0.2, 1.3],
      [3.7, PEAK_Y - 0.2, 0.9],
      [8.8, PEAK_Y * 0.55 - 0.2, 0.9],
      [14.0, -0.6, 1.3],
    ]) {
      const pierH = BRIDGE_TOP_Y - 0.36 - botY;
      if (pierH > 0.1) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.25, 0.28, roadW - 0.25), concreteMat);
        cap.position.set(px, BRIDGE_TOP_Y - 0.42, 0);
        g.add(cap);
        for (const bz of [-2.4, 2.4]) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(pw, pierH, 1.1), wallMat);
          pier.position.set(px, botY + pierH * 0.5, bz);
          g.add(pier);
        }
      }
    }

    // Smooth Earth-Anchored Road Approaches connecting Bridge Ends down to Ground Level on BOTH Sides!
    const rampDy = BRIDGE_TOP_Y - GROUND_ROAD_Y;
    const rampHyp = Math.hypot(RAMP_X, rampDy) + 0.2;
    const rampTilt = Math.atan2(rampDy, RAMP_X);
    for (const side of [-1, 1]) {
      const rxMid = side < 0 ? SPAN_X0 - RAMP_X * 0.5 : SPAN_X1 + RAMP_X * 0.5;
      const rzRot = side < 0 ? rampTilt : -rampTilt;
      const rampSlab = new THREE.Mesh(new THREE.BoxGeometry(rampHyp, 0.28, roadW - 0.2), roadMat);
      rampSlab.position.set(rxMid, (BRIDGE_TOP_Y + GROUND_ROAD_Y) * 0.5 - 0.145, 0);
      rampSlab.rotation.z = rzRot;
      const rampDash = new THREE.Mesh(new THREE.BoxGeometry(rampHyp, 0.025, 0.24), warmGlow);
      rampDash.position.set(rxMid, (BRIDGE_TOP_Y + GROUND_ROAD_Y) * 0.5 + 0.012, 0);
      rampDash.rotation.z = rzRot;
      g.add(rampSlab, rampDash);
      for (const sz of [-roadW * 0.5 + 0.16, roadW * 0.5 - 0.16]) {
        const rCurb = new THREE.Mesh(new THREE.BoxGeometry(rampHyp, 0.22, 0.24), concreteMat);
        rCurb.position.set(rxMid, (BRIDGE_TOP_Y + GROUND_ROAD_Y) * 0.5 + 0.06, sz);
        rCurb.rotation.z = rzRot;
        g.add(rCurb);
      }
    }

    // Continuous Ground-Level City Avenue extending cleanly into the Horizon Fog (x = -240 .. -12.9 and +22.7 .. +240)!
    const farRoadLen = 228;
    const farRoadX = SPAN_X0 - RAMP_X - farRoadLen * 0.5 + 0.45;
    const nearRoadLen = 218;
    const nearRoadX = SPAN_X1 + RAMP_X + nearRoadLen * 0.5 - 0.45;
    for (const [cx, len] of [[farRoadX, farRoadLen], [nearRoadX, nearRoadLen]]) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(len, roadW - 0.35), roadMat);
      road.rotation.x = -Math.PI / 2;
      road.position.set(cx, GROUND_ROAD_Y, 0);
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.24), warmGlow);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(cx, GROUND_ROAD_Y + 0.012, 0);
      g.add(road, dash);
    }

    // Streetlamps along the Far Parapet of the Continuous Overpass Avenue
    for (const lx of [-24, -14, -2.5, 5.5, 13.0, 25]) {
      const ly = getRoadTopY(lx);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.2, 6), concreteMat);
      pole.position.set(lx, ly + 1.15, -roadW * 0.5 + 0.22);
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), railGlow);
      orb.position.set(lx, ly + 2.3, -roadW * 0.5 + 0.22);
      g.add(pole, orb);
    }

    // Animated Cars, Buses & Trucks cruising CONTINUOUSLY across BOTH sides of the Overpass Bridge!
    const carCols = ['#f05242', '#3aa6eb', '#f5c63d', '#4fd48b', '#e6ebf5', '#c875ff'];
    const overLanes = [
      [-42, -1.8, 6.2, 'car'], [-18, -1.8, 6.2, 'bus'], [6, -1.8, 6.2, 'car'], [30, -1.8, 6.2, 'car'],
      [38, 1.8, -5.6, 'truck'], [14, 1.8, -5.6, 'car'], [-10, 1.8, -5.6, 'car'], [-34, 1.8, -5.6, 'bus'],
    ];
    overLanes.forEach(([cx, cz, spd, vKind], idx) => {
      const veh = makeTrafficVehicle(vKind, carCols[idx % carCols.length], warmGlow);
      veh.position.set(cx, getRoadTopY(cx) + 0.02, cz);
      veh.rotation.y = spd > 0 ? -Math.PI / 2 : Math.PI / 2;
      g.add(veh);
      movers.push({
        mesh: veh,
        baseX: cx,
        baseY: GROUND_ROAD_Y + 0.02,
        getY: (x) => getRoadTopY(x) + 0.02,
        bobAmp: 0.0,
        speedX: spd,
        minX: -58,
        maxX: 50,
      });
    });

    g.userData.length = (HALF_FLAT + RAMP_LEN) * 2;
    g.userData.flatLength = LEN;
    g.userData.kind = 'underpass';
    g.userData.elev = { peakY: PEAK_Y, halfFlat: HALF_FLAT, rampLen: RAMP_LEN, groundDip: PEAK_Y, cutawayNear: true };
    g.userData.movers = movers;
  } else if (kind === 'bridge') {
    const LEN = 46;
    const HALF_FLAT = 23;
    const RAMP_LEN = 16;
    const PEAK_Y = 1.8;
    const isStone = style === 'town' || style === 'sakura' || style === 'pine' || style === 'cactus' || style === 'savanna' || style === 'oasis';
    const steelMat = new THREE.MeshStandardMaterial({
      color:
        style === 'autumn' ? '#b83228'
        : style === 'glacier' ? '#4687b5'
        : style === 'oasis' ? '#cfa463'
        : style === 'metro' ? '#2c3b5c'
        : style === 'coast' ? '#e8eef5'
        : style === 'spire' ? '#362629'
        : isStone ? '#8a7f74'
        : '#4a5a6e',
      metalness: isStone ? 0.18 : 0.72,
      roughness: isStone ? 0.78 : 0.34,
    });
    const waterCol =
      style === 'spire' ? '#ff5514'
      : style === 'crystal' ? '#2c1b66'
      : style === 'cloud' ? '#d8ecff'
      : style === 'glacier' ? '#1a6c94'
      : style === 'coast' || style === 'mirror' || style === 'coral' ? '#1c96c2'
      : '#2c7da6';
    const waterMat = new THREE.MeshStandardMaterial({
      color: waterCol,
      emissive: style === 'spire' ? '#c92e00' : style === 'crystal' ? '#44249c' : '#0b2d42',
      emissiveIntensity: style === 'spire' ? 0.85 : 0.28,
      roughness: 0.14,
      metalness: 0.46,
    });

    const river = new THREE.Mesh(new THREE.PlaneGeometry(480, LEN - 2), waterMat);
    river.rotation.x = -Math.PI / 2;
    river.position.set(0, 0.02, 0);
    g.add(river);
    const bankMat = new THREE.MeshStandardMaterial({ color: biome.groundAccent || '#6e655a', roughness: 0.88 });
    const bankW = 237;
    const bankOffsetX = spanX + 0.25 + bankW * 0.5;
    for (const sz of [-LEN * 0.5, LEN * 0.5]) {
      for (const sx of [-1, 1]) {
        const bank = new THREE.Mesh(new THREE.BoxGeometry(bankW, 0.12, 1.4), bankMat);
        bank.position.set(sx * bankOffsetX, 0.06, sz);
        g.add(bank);
      }
    }

    // Scenic Islands / Icebergs / Maple Rocks & Animated Gliding Ships flanking the Elevated Sea-Bridge!
    if (style !== 'spire' && style !== 'crystal' && style !== 'cloud') {
      const isGlacier = style === 'glacier';
      const isAutumn = style === 'autumn';
      const sandMat = new THREE.MeshStandardMaterial({ color: isGlacier ? '#eefaff' : '#e8cfa0', roughness: isGlacier ? 0.35 : 0.82 });
      const rockMat = new THREE.MeshStandardMaterial({ color: isGlacier ? '#7ce6fa' : '#5c6b78', roughness: isGlacier ? 0.25 : 0.86 });
      const leafMat = new THREE.MeshStandardMaterial({ color: isAutumn ? '#d93c26' : '#2b9448', roughness: 0.72 });
      const barkMat = new THREE.MeshStandardMaterial({ color: '#7a4e2c', roughness: 0.85 });
      const whiteMat = new THREE.MeshStandardMaterial({ color: '#f7fafc', roughness: 0.48 });
      const redMat = new THREE.MeshStandardMaterial({ color: '#d94138', roughness: 0.48 });
      const islands = [
        [-13.5, -10.5, 3.2, true],
        [-25.0, 5.0, 4.4, false],
        [-16.5, 13.5, 2.8, false],
        [12.5, -7.5, 2.5, false],
        [19.5, 10.0, 3.4, true],
      ];
      for (const [ix, iz, ir, hasLh] of islands) {
        const isl = new THREE.Group();
        isl.position.set(ix, 0, iz);
        const beach = new THREE.Mesh(new THREE.CylinderGeometry(ir * 0.82, ir * 1.15, 0.55, 8), sandMat);
        beach.position.y = 0.25;
        const hill = new THREE.Mesh(isGlacier ? new THREE.ConeGeometry(ir * 0.68, ir * 1.25, 6) : new THREE.DodecahedronGeometry(ir * 0.62, 0), rockMat);
        if (!isGlacier) hill.scale.set(1.15, 0.55, 1.1);
        hill.position.y = isGlacier ? ir * 0.62 : 0.72;
        isl.add(beach, hill);
        if (hasLh && !isGlacier) {
          const t1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.6, 10), whiteMat);
          t1.position.y = 1.65;
          const t2 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.6, 10), redMat);
          t2.position.y = 2.75;
          const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.36, 10), warmGlow);
          lamp.position.y = 3.22;
          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.4, 10), redMat);
          cap.position.y = 3.58;
          isl.add(t1, t2, lamp, cap);
        } else if (!isGlacier) {
          for (const [px, pz, ph] of [[-0.5, 0.2, 2.0], [0.6, -0.3, 1.6]]) {
            const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, ph, 6), barkMat);
            tr.position.set(px, 0.7 + ph * 0.5, pz);
            const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), leafMat);
            crown.scale.set(1.3, 0.55, 1.3);
            crown.position.set(px, 0.75 + ph, pz);
            isl.add(tr, crown);
          }
        }
        g.add(isl);
      }

      const shipSpecs = [
        [-18.0, -15.5, 1.15, 2.2, 'cargo'],
        [-9.2, -3.5, 0.9, -2.8, 'sail'],
        [-21.0, 12.0, 1.0, 2.5, 'ferry'],
        [10.2, -13.0, 0.85, 2.4, 'sail'],
        [14.5, 2.5, 1.05, -2.1, 'ferry'],
        [-11.5, 15.5, 0.82, 3.0, 'sail'],
      ];
      for (const [sx, sz, sc, spd, sKind] of shipSpecs) {
        const boat = new THREE.Group();
        boat.position.set(sx, 0.04, sz);
        boat.rotation.y = spd > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (sKind === 'cargo') {
          const hull = new THREE.Mesh(new THREE.BoxGeometry(1.4 * sc, 0.65 * sc, 4.2 * sc), redMat);
          hull.position.y = 0.34 * sc;
          const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.1 * sc, 1.1 * sc, 1.0 * sc), whiteMat);
          bridge.position.set(0, 1.15 * sc, 1.2 * sc);
          const cWin = new THREE.Mesh(new THREE.BoxGeometry(1.16 * sc, 0.25 * sc, 0.5 * sc), warmGlow);
          cWin.position.set(0, 1.35 * sc, 1.2 * sc);
          const contA = new THREE.Mesh(new THREE.BoxGeometry(1.0 * sc, 0.56 * sc, 1.1 * sc), new THREE.MeshStandardMaterial({ color: '#2b7cc9', roughness: 0.5 }));
          contA.position.set(0, 0.92 * sc, -0.35 * sc);
          const contB = new THREE.Mesh(new THREE.BoxGeometry(1.0 * sc, 0.56 * sc, 1.0 * sc), new THREE.MeshStandardMaterial({ color: '#e6a832', roughness: 0.5 }));
          contB.position.set(0, 0.92 * sc, -1.52 * sc);
          boat.add(hull, bridge, cWin, contA, contB);
        } else if (sKind === 'ferry') {
          const hull = new THREE.Mesh(new THREE.BoxGeometry(1.2 * sc, 0.5 * sc, 3.2 * sc), whiteMat);
          hull.position.y = 0.25 * sc;
          const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.0 * sc, 0.65 * sc, 2.2 * sc), new THREE.MeshStandardMaterial({ color: isGlacier ? '#d94238' : '#287eb8', roughness: 0.45 }));
          cabin.position.y = 0.78 * sc;
          const win = new THREE.Mesh(new THREE.BoxGeometry(1.06 * sc, 0.24 * sc, 1.8 * sc), warmGlow);
          win.position.y = 0.82 * sc;
          boat.add(hull, cabin, win);
        } else {
          const hull = new THREE.Mesh(new THREE.BoxGeometry(0.75 * sc, 0.34 * sc, 1.85 * sc), whiteMat);
          hull.position.y = 0.18 * sc;
          const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * sc, 0.05 * sc, 2.1 * sc, 6), barkMat);
          mast.position.y = 1.25 * sc;
          const sail = new THREE.Mesh(new THREE.ConeGeometry(0.78 * sc, 1.75 * sc, 3), whiteMat);
          sail.position.set(0, 1.28 * sc, 0.18 * sc);
          boat.add(hull, mast, sail);
        }
        g.add(boat);
        movers.push({ mesh: boat, baseX: sx, baseY: 0.04, bobAmp: 0.06, speedX: spd, minX: sx < 0 ? -42 : 7.8, maxX: sx < 0 ? -7.8 : 34 });
      }
    }

    // Elevated Bridge Deck & Piers anchored down into the ocean/river at y = 0!
    // End abutments (2.8u deep, ±3.03 wide) cleanly enclose the ±2.85 embankment ramp transition!
    const deck = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.76, 0.36, LEN), steelMat);
    deck.position.set(0, PEAK_Y - 0.195, 0);
    g.add(deck);
    for (let z = -HALF_FLAT; z <= HALF_FLAT + 0.1; z += 11.5) {
      const isEnd = Math.abs(Math.abs(z) - HALF_FLAT) < 0.5;
      const pier = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.76, PEAK_Y - 0.04, isEnd ? 2.8 : 1.4), steelMat);
      pier.position.set(0, (PEAK_Y - 0.04) * 0.5, z);
      g.add(pier);
    }

    const nearCurb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.52, LEN), steelMat);
    nearCurb.position.set(spanX, PEAK_Y + 0.26, 0);
    const farBotBeam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.45, LEN), steelMat);
    farBotBeam.position.set(-spanX, PEAK_Y + 0.24, 0);
    const farTopBeam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, LEN), steelMat);
    farTopBeam.position.set(-spanX, PEAK_Y + 3.85, 0);
    g.add(nearCurb, farBotBeam, farTopBeam);

    for (let z = -LEN * 0.5; z <= LEN * 0.5 + 0.1; z += 5.75) {
      const farPost = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3.9, 0.32), steelMat);
      farPost.position.set(-spanX, PEAK_Y + 1.95, z);
      const nearPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.72, 0.24), steelMat);
      nearPost.position.set(spanX, PEAK_Y + 0.36, z);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), warmGlow);
      lamp.position.set(-spanX + 0.25, PEAK_Y + 3.45, z);
      g.add(farPost, nearPost, lamp);
      if (z < LEN * 0.5 - 1) {
        const diag = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 6.7), steelMat);
        diag.position.set(-spanX, PEAK_Y + 2.05, z + 2.875);
        diag.rotation.x = 0.58;
        const diag2 = diag.clone();
        diag2.rotation.x = -0.58;
        g.add(diag, diag2);
      }
    }

    for (const sz of [-LEN * 0.5, LEN * 0.5]) {
      for (const sx of [-spanX, spanX]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.45, 0.58), steelMat);
        p.position.set(sx, PEAK_Y + 2.22, sz);
        g.add(p);
      }
      const cross = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 0.7, 0.48, 0.56), steelMat);
      cross.position.set(0, PEAK_Y + 4.35, sz);
      const light = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.14, 0.62), style === 'metro' ? accentGlow : warmGlow);
      light.position.set(0, PEAK_Y + 4.35, sz);
      g.add(cross, light);
    }
    g.userData.length = (HALF_FLAT + RAMP_LEN) * 2;
    g.userData.flatLength = LEN;
    g.userData.kind = 'bridge';
    g.userData.elev = { peakY: PEAK_Y, halfFlat: HALF_FLAT, rampLen: RAMP_LEN, groundDip: 0 };
    g.userData.movers = movers;
  } else if (kind === 'tunnel') {
    const LEN = 36;
    const HALF_FLAT = 18;
    const RAMP_LEN = 15;
    const isGlass = style === 'coral' || style === 'mirror' || style === 'glacier';
    const isMetro = style === 'metro';
    const PEAK_Y = isGlass ? -1.2 : isMetro ? -1.4 : 1.2;
    const wallMat = isGlass
      ? new THREE.MeshStandardMaterial({ color: '#6ef2ff', transparent: true, opacity: 0.24, roughness: 0.1, metalness: 0.3 })
      : new THREE.MeshStandardMaterial({
          color: isMetro ? '#283044' : style === 'cactus' ? '#8c3d26' : style === 'town' ? '#7a3c2e' : '#4a525e',
          roughness: 0.86,
        });
    const ribMat = new THREE.MeshStandardMaterial({
      color: isMetro ? '#3e4d6e' : isGlass ? '#b8f4ff' : '#353942',
      metalness: 0.65,
      roughness: 0.42,
    });
    const hillMat = new THREE.MeshStandardMaterial({
      color: biome.horizonColor || biome.groundAccent || '#3b4a3e',
      roughness: 0.9,
    });
    const snowCapMat = new THREE.MeshStandardMaterial({ color: '#f2f9ff', roughness: 0.72 });

    const boreGroup = new THREE.Group();
    boreGroup.position.y = PEAK_Y;
    g.add(boreGroup);
    const downExt = Math.max(0, PEAK_Y); // Ground mountain tunnels flush to world y = 0 when elevated!

    for (const sz of [-LEN * 0.5, LEN * 0.5]) {
      for (const sx of [-spanX - 0.35, spanX + 0.35]) {
        const pierH = 4.9 + downExt;
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.1, pierH, 1.35), ribMat);
        pier.position.set(sx, 2.45 - downExt * 0.5, sz);
        boreGroup.add(pier);
      }
      const header = new THREE.Mesh(new THREE.BoxGeometry(spanX * 2 + 2.1, 1.15, 1.45), ribMat);
      header.position.set(0, 4.95, sz);
      const portalLamp = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.22, 1.5), isMetro || isGlass ? accentGlow : warmGlow);
      portalLamp.position.set(0, 4.55, sz);
      boreGroup.add(header, portalLamp);
    }

    const farWallH = 4.7 + downExt;
    const farWall = new THREE.Mesh(new THREE.BoxGeometry(0.6, farWallH, LEN), wallMat);
    farWall.position.set(-spanX - 0.2, 2.35 - downExt * 0.5, 0);
    const roofDeck = new THREE.Mesh(new THREE.BoxGeometry(spanX * 1.45, 0.36, LEN), wallMat);
    roofDeck.position.set(-spanX * 0.35, 4.65, 0);
    const paraH = 0.48 + downExt;
    const nearParapet = new THREE.Mesh(new THREE.BoxGeometry(0.46, paraH, LEN), ribMat);
    nearParapet.position.set(spanX + 0.22, 0.24 - downExt * 0.5, 0);
    boreGroup.add(farWall, roofDeck, nearParapet);

    if (isGlass) {
      // TRANSPARENT GLASS UNDERSEA AQUARIUM TUNNEL: Animated Manta Rays & Glowing Fish swimming right outside the glass!
      const rayMat = new THREE.MeshStandardMaterial({ color: '#38c7eb', emissive: '#10668a', emissiveIntensity: 0.72 });
      for (const [rx, ry, rz, spd] of [[-5.5, 2.8, -8, 2.4], [-9.5, 4.2, 2, -2.0], [-6.2, 3.3, 10, 2.8]]) {
        const manta = new THREE.Group();
        manta.position.set(rx, ry, rz);
        manta.rotation.y = spd > 0 ? Math.PI / 2 : -Math.PI / 2;
        const wing = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.75, 4), rayMat);
        wing.scale.set(1.65, 0.16, 1.0);
        wing.rotation.y = Math.PI / 4;
        const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.01, 1.5, 5), accentGlow);
        tail.rotation.x = Math.PI / 2;
        tail.position.z = 1.2;
        manta.add(wing, tail);
        g.add(manta);
        movers.push({ mesh: manta, baseX: rx, baseY: ry, bobAmp: 0.22, speedX: spd, minX: -22, maxX: -3.8 });
      }
    } else if (!isMetro) {
      // Monumental Towering Mountain Massif rising directly ABOVE & BEHIND the elevated mountain tunnel!
      const hasSnow = style === 'pine' || style === 'cloud' || style === 'clockwork';
      const peaks = [
        [-spanX - 7.4, -LEN * 0.34, 7.6, 15.5],
        [-spanX - 9.2, -LEN * 0.12, 9.2, 22.5],
        [-spanX - 8.4, LEN * 0.12, 8.8, 19.8],
        [-spanX - 7.2, LEN * 0.34, 7.4, 14.8],
      ];
      for (const [px, pz, rad, h] of peaks) {
        const safeX = Math.min(px, -spanX - 0.85 - rad * 0.72);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(rad, h, 7), hillMat);
        cone.scale.set(0.72, 1.0, 1.12);
        cone.position.set(safeX, h * 0.5, pz);
        g.add(cone);
        if (hasSnow) {
          const cap = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.42, h * 0.36, 7), snowCapMat);
          cap.scale.set(0.72, 1.0, 1.12);
          cap.position.set(safeX, h * 0.82, pz);
          g.add(cap);
        }
      }
      const roofPeak = new THREE.Mesh(new THREE.ConeGeometry(7.2, 12.5, 6), hillMat);
      roofPeak.scale.set(0.52, 1.0, 1.9);
      roofPeak.position.set(-spanX * 1.15, 4.84 + 6.25, 0);
      boreGroup.add(roofPeak);
      if (hasSnow) {
        const roofCap = new THREE.Mesh(new THREE.ConeGeometry(3.1, 4.6, 6), snowCapMat);
        roofCap.scale.set(0.52, 1.0, 1.9);
        roofCap.position.set(-spanX * 1.15, 4.84 + 10.2, 0);
        boreGroup.add(roofCap);
      }
    }

    const ribR = 1.96;
    for (let z = -LEN * 0.42; z <= LEN * 0.44; z += 5.2) {
      const ribPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.45, 0.24), ribMat);
      ribPost.position.set(-spanX + 0.13, 1.225, z);
      const rib = new THREE.Mesh(new THREE.TorusGeometry(ribR, 0.14, 6, 16, Math.PI * 0.5), ribMat);
      rib.position.set(-spanX + 0.13 + ribR, 2.44, z);
      rib.rotation.z = Math.PI * 0.5;
      const roofAnchor = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.18, 0.24), ribMat);
      roofAnchor.position.set(-0.45, 4.4, z);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.34), isMetro || isGlass ? accentGlow : warmGlow);
      lamp.position.set(-0.6, 4.3, z);
      boreGroup.add(ribPost, rib, roofAnchor, lamp);
    }
    g.userData.length = (HALF_FLAT + RAMP_LEN) * 2;
    g.userData.flatLength = LEN;
    g.userData.kind = 'tunnel';
    g.userData.elev = { peakY: PEAK_Y, halfFlat: HALF_FLAT, rampLen: RAMP_LEN, groundDip: PEAK_Y < 0 ? PEAK_Y : 0, cutawayNear: PEAK_Y < 0 };
    g.userData.movers = movers;
  } else {
    const LEN = 26;
    const roadMat = new THREE.MeshStandardMaterial({ color: '#464a54', roughness: 0.88 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#f5f7fa', roughness: 0.5 });
    const redMat = new THREE.MeshStandardMaterial({ color: '#d93832', roughness: 0.45 });
    const brickMat = new THREE.MeshStandardMaterial({ color: '#9c4e3c', roughness: 0.78 });
    const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4226', roughness: 0.8 });

    const road = new THREE.Mesh(new THREE.PlaneGeometry(480, 5.2), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.018, 4.5);
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(480, 0.24), warmGlow);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.022, 4.5);
    g.add(road, dash);

    for (const sx of [-3.1, 3.1]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.5, 8), whiteMat);
      post.position.set(sx, 1.25, 1.75);
      const xA = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.14, 0.08), whiteMat);
      xA.position.set(sx, 2.2, 1.75);
      xA.rotation.z = 0.65;
      const xB = xA.clone();
      xB.rotation.z = -0.65;
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: '#ff4238' }));
      beacon.position.set(sx, 2.56, 1.75);
      for (let seg = 0; seg < 4; seg++) {
        const piece = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.95), seg % 2 === 0 ? redMat : whiteMat);
        piece.position.set(sx + (sx > 0 ? 0.12 : -0.12), 1.05, 2.25 + seg * 0.96);
        g.add(piece);
      }
      g.add(post, xA, xB, beacon);
    }

    // Waiting colorful cars & trucks queued politely behind BOTH lowered crossing barriers!
    const queueSpecs = [
      [-5.6, 5.5, -Math.PI / 2, 'car', '#e64d3b'],
      [-8.8, 5.5, -Math.PI / 2, 'truck', '#3896db'],
      [5.8, 3.5, Math.PI / 2, 'car', '#f0be38'],
      [9.2, 3.5, Math.PI / 2, 'bus', '#42c47c'],
    ];
    for (const [qx, qz, ry, qKind, qCol] of queueSpecs) {
      const veh = makeTrafficVehicle(qKind, qCol, warmGlow);
      veh.position.set(qx, 0.02, qz);
      veh.rotation.y = ry;
      g.add(veh);
    }

    const plat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.42, 13.5), new THREE.MeshStandardMaterial({ color: '#c2b6a3', roughness: 0.82 }));
    plat.position.set(-3.45, 0.21, -5.8);
    const edgeLine = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 13.5), warmGlow);
    edgeLine.position.set(-2.24, 0.21, -5.8);
    for (const sz of [-10.8, -5.8, -0.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.6, 8), woodMat);
      col.position.set(-3.7, 1.68, sz);
      g.add(col);
      if (sz !== -5.8) {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.34, 6), woodMat);
        stem.position.set(-2.85, 2.9, sz);
        const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 6), warmGlow);
        lamp.position.set(-2.85, 2.66, sz);
        g.add(stem, lamp);
      }
    }
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.18, 12.6), brickMat);
    canopy.position.set(-3.55, 3.05, -5.8);
    canopy.rotation.z = -0.1;
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 3.2), new THREE.MeshStandardMaterial({ color: '#223654', roughness: 0.5 }));
    signBoard.position.set(-2.8, 2.55, -5.8);
    for (const hz of [-7.0, -4.6]) {
      const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 6), woodMat);
      hanger.position.set(-2.8, 2.94, hz);
      g.add(hanger);
    }
    const clock = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), warmGlow);
    clock.rotation.y = Math.PI / 2;
    clock.position.set(-2.72, 2.55, -5.8);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.42, 2.4), woodMat);
    bench.position.set(-3.75, 0.62, -3.5);
    g.add(plat, edgeLine, canopy, signBoard, clock, bench);

    g.userData.length = LEN;
    g.userData.flatLength = LEN;
    g.userData.kind = 'crossing';
    g.userData.elev = { peakY: 0, halfFlat: 13, rampLen: 0, groundDip: 0 };
    g.userData.movers = movers;
  }

  g.userData.spinners = spinners;
  g.userData.bobbers = [];
  return g;
}

/**
 * True 360° Continuous Dual-Ridge Atmospheric Distant Panorama Ring (R = 136 inner + R = 168 outer).
 * Surrounds the entire horizon with zero seams and zero gaps so ±25° Y-fork turns pan smoothly
 * across continuous distant mountain ranges, skylines, archipelagos, mesas, glaciers & cloud banks!
 */
export function createPanoramaRing(biome) {
  const g = new THREE.Group();
  const materials = [];
  const style = biome.propStyle || 'forest';

  const fogCol = new THREE.Color(biome.skyMid || biome.skyBot || '#203048').lerp(
    new THREE.Color(biome.skyHorizon || biome.skyBot || '#446080'),
    0.36
  );
  const baseHorizon = new THREE.Color(biome.horizonColor || biome.propColor || '#38526e');
  const skyMid = new THREE.Color(biome.skyMid || biome.skyTop || '#24344d');
  const accentCol = new THREE.Color(biome.accent || '#ffe08a');

  const peakTint =
    style === 'pine' || style === 'glacier' ? new THREE.Color('#eef7ff')
    : style === 'autumn' ? new THREE.Color('#e36332')
    : style === 'sakura' ? new THREE.Color('#f7b5d4')
    : style === 'metro' ? new THREE.Color('#5ce4ff')
    : style === 'clockwork' ? new THREE.Color('#e3b45b')
    : style === 'spire' ? new THREE.Color('#ff6b26')
    : style === 'oasis' || style === 'cactus' || style === 'savanna' ? new THREE.Color('#e6b872')
    : style === 'cloud' ? new THREE.Color('#fff9f0')
    : style === 'emerald' ? new THREE.Color('#5ae6b8')
    : style === 'coral' ? new THREE.Color('#5ce6f2')
    : style === 'crystal' ? new THREE.Color('#c89eff')
    : new THREE.Color('#dce8f2');

  const heightAt = (theta, layerIdx) => {
    const ph = layerIdx * 1.9 + (biome.id ? biome.id.charCodeAt(0) * 0.13 : 0);
    if (style === 'metro' || style === 'clockwork') {
      // Stepped 360° distant metropolis / steampunk skyline silhouette (periodic wrap so θ=0 matches θ=2π!)
      const cells = layerIdx === 0 ? 44 : 56;
      const cell = ((Math.floor((theta / (Math.PI * 2)) * cells) % cells) + cells) % cells;
      const hHash = sceneryHash((cell + layerIdx * 7) * 13.7 + (layerIdx === 0 ? 1.1 : 5.3));
      const cluster = 0.55 + 0.45 * Math.sin(theta * 3 + ph);
      const baseH = layerIdx === 0 ? 8 : 13;
      const peakH = layerIdx === 0 ? 18 : 26;
      return baseH + Math.pow(hHash, 1.35) * peakH * cluster;
    }
    if (style === 'coast' || style === 'mirror' || style === 'coral') {
      // Sweeping distant misty archipelago, volcanic headlands & coastal sea-mountains (zero flat horizon gap!)
      const w1 = Math.sin(theta * 3 + ph);
      const w2 = Math.sin(theta * 7 - ph * 1.4);
      const w3 = Math.cos(theta * 11 + ph * 0.7);
      const raw = w1 * 0.52 + w2 * 0.34 + w3 * 0.24;
      const island = Math.max(0, raw + 0.08);
      const swell = 0.5 + 0.5 * Math.sin(theta * 5 + ph * 0.6);
      const scale = layerIdx === 0 ? 19 : 28;
      return (layerIdx === 0 ? 3.2 : 5.2) + swell * (layerIdx === 0 ? 2.4 : 4.0) + Math.pow(island, 1.1) * scale;
    }
    if (style === 'oasis' || style === 'cactus' || style === 'savanna') {
      // Flat-topped canyon mesas, Kilimanjaro plateaus & distant desert pyramids
      const w1 = Math.sin(theta * 4 + ph) * 0.52 + Math.cos(theta * 9 - ph) * 0.32 + Math.sin(theta * 15 + ph * 0.5) * 0.16;
      const plateau = Math.min(0.68, Math.max(-0.2, w1));
      const pyr = style === 'oasis' ? Math.max(0, Math.cos(theta * 6 + ph * 0.8) - 0.62) * 2.4 : 0;
      const base = layerIdx === 0 ? 6.5 : 10.5;
      const amp = layerIdx === 0 ? 14 : 21;
      return base + (plateau + 0.25) * amp + pyr * (layerIdx === 0 ? 12 : 16);
    }
    if (style === 'pine' || style === 'glacier' || style === 'spire') {
      // Dramatic jagged alpine peaks / glacial spires / volcanic caldera ridge
      const ridge1 = 1 - Math.abs(Math.sin(theta * 4 + ph));
      const ridge2 = 1 - Math.abs(Math.sin(theta * 9 - ph * 1.3));
      const ridge3 = 0.5 + 0.5 * Math.cos(theta * 15 + ph);
      const base = layerIdx === 0 ? 9 : 14;
      const amp = layerIdx === 0 ? 19 : 29;
      return base + (ridge1 * 0.5 + ridge2 * 0.34 + ridge3 * 0.16) * amp;
    }
    if (style === 'cloud') {
      // Billowing 360° cumulus cloud-sea walls
      const puff1 = Math.abs(Math.sin(theta * 6 + ph));
      const puff2 = Math.abs(Math.cos(theta * 13 - ph * 0.8));
      const base = layerIdx === 0 ? 6 : 11;
      return base + (puff1 * 0.62 + puff2 * 0.38) * (layerIdx === 0 ? 13 : 20);
    }
    // Forest, Town, Autumn, Sakura, Emerald, Crystal: sweeping layered harmonic mountain ranges
    const m1 = 0.5 + 0.5 * Math.sin(theta * 3 + ph);
    const m2 = 0.5 + 0.5 * Math.cos(theta * 7 - ph * 1.2);
    const m3 = 0.5 + 0.5 * Math.sin(theta * 13 + ph * 0.7);
    const m4 = 0.5 + 0.5 * Math.cos(theta * 19 - ph * 0.4);
    const base = layerIdx === 0 ? 7.5 : 12.5;
    const amp = layerIdx === 0 ? 15.5 : 24.5;
    return base + (m1 * 0.46 + m2 * 0.28 + m3 * 0.16 + m4 * 0.1) * amp;
  };

  const buildLayer = (radius, layerIdx) => {
    const SEG = 128;
    const rows = 3; // 0: base (-8), 1: mid-slope, 2: crest
    const vertCount = (SEG + 1) * rows;
    const positions = new Float32Array(vertCount * 3);
    const colors = new Float32Array(vertCount * 3);
    const indices = [];

    const midCol = baseHorizon.clone().lerp(skyMid, layerIdx === 0 ? 0.28 : 0.54);
    const botCol = fogCol.clone().lerp(midCol, layerIdx === 0 ? 0.32 : 0.18);
    const crestBase = midCol.clone().lerp(peakTint, layerIdx === 0 ? 0.22 : 0.34);
    const tmpCol = new THREE.Color();

    let minH = Infinity;
    let maxH = -Infinity;
    const hs = new Float32Array(SEG + 1);
    for (let i = 0; i <= SEG; i++) {
      const th = (i / SEG) * Math.PI * 2;
      const h = heightAt(th, layerIdx);
      hs[i] = h;
      if (h < minH) minH = h;
      if (h > maxH) maxH = h;
    }
    const hSpan = Math.max(1, maxH - minH);

    for (let i = 0; i <= SEG; i++) {
      const th = (i / SEG) * Math.PI * 2;
      const cx = Math.cos(th) * radius;
      const cz = Math.sin(th) * radius;
      const h = hs[i];
      const hNorm = (h - minH) / hSpan;

      const ys = [-8.0, Math.max(0.4, h * 0.48), h];
      for (let r = 0; r < rows; r++) {
        const vi = (i * rows + r) * 3;
        positions[vi] = cx;
        positions[vi + 1] = ys[r];
        positions[vi + 2] = cz;

        if (r === 0) {
          tmpCol.copy(botCol);
        } else if (r === 1) {
          tmpCol.copy(midCol).lerp(botCol, 0.22);
        } else {
          const capAmt = hNorm > 0.52 ? Math.min(1, (hNorm - 0.52) / 0.42) : 0;
          tmpCol.copy(crestBase).lerp(peakTint, capAmt * (style === 'pine' || style === 'glacier' ? 0.72 : 0.48));
        }
        colors[vi] = tmpCol.r;
        colors[vi + 1] = tmpCol.g;
        colors[vi + 2] = tmpCol.b;
      }
    }

    for (let i = 0; i < SEG; i++) {
      for (let r = 0; r < rows - 1; r++) {
        const a = i * rows + r;
        const b = (i + 1) * rows + r;
        const c = a + 1;
        const d = b + 1;
        indices.push(a, c, b, b, c, d);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();

    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      fog: true,
      transparent: false,
      opacity: 1,
      depthWrite: true,
    });
    materials.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    g.add(mesh);

    // Subtle glowing skyline beacons / volcanic rim sparks embedded into the inner 360° ridge
    if (layerIdx === 0 && (style === 'metro' || style === 'clockwork' || style === 'spire' || style === 'crystal')) {
      const bPositions = [];
      for (let i = 0; i < SEG; i += 2) {
        const h = hs[i];
        const hNorm = (h - minH) / hSpan;
        if (hNorm < 0.45) continue;
        const th = (i / SEG) * Math.PI * 2;
        const br = radius - 0.8;
        bPositions.push(Math.cos(th) * br, h - (style === 'metro' ? 1.6 : 0.8), Math.sin(th) * br);
      }
      if (bPositions.length > 0) {
        const pGeo = new THREE.BufferGeometry();
        pGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPositions, 3));
        const pMat = new THREE.PointsMaterial({
          color: style === 'spire' ? '#ff7c2e' : accentCol,
          size: style === 'metro' ? 2.4 : 2.0,
          sizeAttenuation: true,
          transparent: true,
          opacity: 0.78,
          fog: true,
          depthWrite: false,
        });
        pMat.userData.baseOpacity = 0.78;
        materials.push(pMat);
        g.add(new THREE.Points(pGeo, pMat));
      }
    }
  };

  // Outer misty far mountain/skyline ring (R = 168) + Inner layered ridge ring (R = 136)
  buildLayer(168, 1);
  buildLayer(136, 0);

  g.userData.materials = materials;
  return g;
}
