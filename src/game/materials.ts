import * as THREE from 'three';
import { RoadSurfaceKind } from './types';

export interface ProceduralTextures {
  snowBump: THREE.CanvasTexture;
  roadAlbedo: THREE.CanvasTexture;
  roadRoughness: THREE.CanvasTexture;
  asphaltAlbedo: THREE.CanvasTexture;
  brickRoadAlbedo: THREE.CanvasTexture;
  timberRoadAlbedo: THREE.CanvasTexture;
  gravelRoadAlbedo: THREE.CanvasTexture;
  sandRoadAlbedo: THREE.CanvasTexture;
  wallBrickBump: THREE.CanvasTexture;
  wallTimberBump: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  garagePad: THREE.CanvasTexture;
  flakeCrystalTex: THREE.CanvasTexture;
  autumnLeafTex: THREE.CanvasTexture;
  springPetalTex: THREE.CanvasTexture;
  rainDropTex: THREE.CanvasTexture;
  waterSurfaceTex: THREE.CanvasTexture;
}

function makeNoisePattern(
  size: number,
  bgHex: string,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
  srgb: boolean,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, size, size);
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  if (srgb) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. Snow micro-sparkle bump texture (linear grayscale)
  const snowBump = makeNoisePattern(
    256,
    '#808080',
    (sCtx) => {
      for (let i = 0; i < 2400; i++) {
        const x = (i * 73) % 256;
        const y = (i * 137 + Math.floor(i / 256) * 29) % 256;
        const v = 100 + ((i * 31) % 60);
        sCtx.fillStyle = `rgb(${v},${v},${v})`;
        sCtx.fillRect(x, y, 2, 2);
      }
    },
    false,
    28,
    28,
    maxAnisotropy,
  );

  // 2. Cobblestone road texture (sRGB + roughness)
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 256;
  roadCanvas.height = 256;
  const rCtx = roadCanvas.getContext('2d')!;
  rCtx.fillStyle = '#475361';
  rCtx.fillRect(0, 0, 256, 256);
  const cols = 8;
  const rows = 8;
  const cw = 256 / cols;
  const ch = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 68 + ((r * 13 + c * 29) % 18);
      rCtx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 18})`;
      rCtx.fillRect(c * cw + offset + 2, r * ch + 2, cw - 4, ch - 4);
    }
  }
  rCtx.fillStyle = 'rgba(220, 236, 248, 0.14)';
  for (let i = 0; i < 180; i++) {
    rCtx.fillRect((i * 97) % 256, (i * 53) % 256, 3, 2);
  }
  const roadAlbedo = new THREE.CanvasTexture(roadCanvas);
  roadAlbedo.colorSpace = THREE.SRGBColorSpace;
  roadAlbedo.wrapS = THREE.RepeatWrapping;
  roadAlbedo.wrapT = THREE.RepeatWrapping;
  roadAlbedo.repeat.set(8, 8);
  roadAlbedo.anisotropy = maxAnisotropy;

  const roadRoughness = new THREE.CanvasTexture(roadCanvas);
  roadRoughness.wrapS = THREE.RepeatWrapping;
  roadRoughness.wrapT = THREE.RepeatWrapping;
  roadRoughness.repeat.set(8, 8);

  // 3. Realistic weathered Asphalt highway texture with faint twin tire tracks
  const asphaltAlbedo = makeNoisePattern(
    256,
    '#343d48',
    (ctx) => {
      for (let i = 0; i < 3600; i++) {
        const x = (i * 67) % 256;
        const y = (i * 113 + Math.floor(i / 64) * 19) % 256;
        const v = 40 + ((i * 17) % 30);
        ctx.fillStyle = `rgb(${v},${v + 4},${v + 10})`;
        ctx.fillRect(x, y, 2, 2);
      }
      // Faint twin tire wear tracks along lane centers
      ctx.fillStyle = 'rgba(20, 26, 34, 0.22)';
      ctx.fillRect(54, 0, 26, 256);
      ctx.fillRect(176, 0, 26, 256);
      ctx.fillStyle = 'rgba(230,238,245,0.14)';
      ctx.fillRect(8, 0, 5, 256);
      ctx.fillRect(243, 0, 5, 256);
    },
    true,
    4,
    4,
    maxAnisotropy,
  );

  // 4. Red/Warm Brick Paver road texture
  const brickRoadAlbedo = makeNoisePattern(
    256,
    '#6b4d48',
    (ctx) => {
      const bw = 32;
      const bh = 16;
      for (let row = 0; row < 16; row++) {
        const off = (row % 2) * 16;
        for (let col = -1; col < 9; col++) {
          const r = 132 + ((row * 17 + col * 23) % 28);
          const g = 88 + ((row * 11 + col * 19) % 20);
          const b = 82 + ((row * 7 + col * 13) % 16);
          ctx.fillStyle = `rgb(${r},${g},${b})`;
          ctx.fillRect(col * bw + off + 2, row * bh + 2, bw - 3, bh - 3);
        }
      }
    },
    true,
    6,
    6,
    maxAnisotropy,
  );

  // 5. Timber Boardwalk / Bridge Planks
  const timberRoadAlbedo = makeNoisePattern(
    256,
    '#5e432d',
    (ctx) => {
      for (let y = 0; y < 256; y += 24) {
        const shade = 112 + ((y * 13) % 26);
        ctx.fillStyle = `rgb(${shade}, ${Math.round(shade * 0.72)}, ${Math.round(shade * 0.48)})`;
        ctx.fillRect(0, y + 2, 256, 20);
        ctx.fillStyle = 'rgba(40, 22, 10, 0.25)';
        ctx.fillRect(0, y + 10, 256, 2);
      }
    },
    true,
    4,
    4,
    maxAnisotropy,
  );

  // 6. Gravel / Rural Track
  const gravelRoadAlbedo = makeNoisePattern(
    256,
    '#7d7468',
    (ctx) => {
      for (let i = 0; i < 2800; i++) {
        const x = (i * 89) % 256;
        const y = (i * 151) % 256;
        const v = 98 + ((i * 29) % 48);
        ctx.fillStyle = `rgb(${v + 8},${v + 2},${v - 8})`;
        ctx.fillRect(x, y, 3, 2);
      }
    },
    true,
    5,
    5,
    maxAnisotropy,
  );

  // 7. Sunstone Sand Track
  const sandRoadAlbedo = makeNoisePattern(
    256,
    '#c7a675',
    (ctx) => {
      for (let i = 0; i < 2200; i++) {
        const x = (i * 61) % 256;
        const y = (i * 107) % 256;
        const v = 175 + ((i * 23) % 45);
        ctx.fillStyle = `rgb(${v},${Math.round(v * 0.84)},${Math.round(v * 0.58)})`;
        ctx.fillRect(x, y, 3, 2);
      }
    },
    true,
    5,
    5,
    maxAnisotropy,
  );

  // 8. Architectural Wall Micro-Relief Bump Maps (Brick & Timber Siding)
  const wallBrickBump = makeNoisePattern(
    256,
    '#666666',
    (ctx) => {
      for (let y = 0; y < 256; y += 20) {
        const off = ((y / 20) % 2) * 24;
        for (let x = -24; x < 256; x += 48) {
          const v = 152 + ((x + y) % 34);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(x + off + 2, y + 2, 44, 16);
        }
      }
    },
    false,
    2,
    2,
    maxAnisotropy,
  );

  const wallTimberBump = makeNoisePattern(
    256,
    '#707070',
    (ctx) => {
      for (let y = 0; y < 256; y += 28) {
        const v = 148 + ((y * 7) % 35);
        ctx.fillStyle = `rgb(${v},${v},${v})`;
        ctx.fillRect(0, y + 2, 256, 23);
      }
    },
    false,
    2,
    2,
    maxAnisotropy,
  );

  // 9. Soft radial contact shadow disc
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 128;
  shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(18, 30, 48, 0.72)');
  grad.addColorStop(0.55, 'rgba(18, 30, 48, 0.3)');
  grad.addColorStop(1, 'rgba(18, 30, 48, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.CanvasTexture(shCanvas);
  contactShadow.colorSpace = THREE.SRGBColorSpace;

  // 10. Garage repair bay striped pad texture
  const gpCanvas = document.createElement('canvas');
  gpCanvas.width = 256;
  gpCanvas.height = 256;
  const gpCtx = gpCanvas.getContext('2d')!;
  gpCtx.fillStyle = '#334659';
  gpCtx.fillRect(0, 0, 256, 256);
  gpCtx.strokeStyle = '#f2b138';
  gpCtx.lineWidth = 14;
  gpCtx.strokeRect(14, 14, 228, 228);
  gpCtx.fillStyle = '#f2b138';
  for (let i = -256; i < 256; i += 44) {
    gpCtx.beginPath();
    gpCtx.moveTo(i, 240);
    gpCtx.lineTo(i + 20, 240);
    gpCtx.lineTo(i + 48, 212);
    gpCtx.lineTo(i + 28, 212);
    gpCtx.closePath();
    gpCtx.fill();
  }
  gpCtx.fillStyle = '#f8f2e4';
  gpCtx.font = 'bold 34px sans-serif';
  gpCtx.textAlign = 'center';
  gpCtx.fillText('GARAGE', 128, 118);
  gpCtx.font = 'bold 20px sans-serif';
  gpCtx.fillStyle = '#ffd166';
  gpCtx.fillText('PRESS [B]', 128, 152);

  const garagePad = new THREE.CanvasTexture(gpCanvas);
  garagePad.colorSpace = THREE.SRGBColorSpace;
  garagePad.anisotropy = maxAnisotropy;

  // 11. Real feathered 6-point Snowflake Crystal sprite texture
  const flCanvas = document.createElement('canvas');
  flCanvas.width = 64;
  flCanvas.height = 64;
  const flCtx = flCanvas.getContext('2d')!;
  const flGlow = flCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  flGlow.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
  flGlow.addColorStop(0.32, 'rgba(240, 249, 255, 0.72)');
  flGlow.addColorStop(0.68, 'rgba(210, 236, 255, 0.22)');
  flGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  flCtx.fillStyle = flGlow;
  flCtx.fillRect(0, 0, 64, 64);
  flCtx.save();
  flCtx.translate(32, 32);
  flCtx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  flCtx.lineCap = 'round';
  for (let arm = 0; arm < 6; arm++) {
    flCtx.save();
    flCtx.rotate((arm * Math.PI) / 3);
    flCtx.lineWidth = 2.2;
    flCtx.beginPath();
    flCtx.moveTo(0, 0);
    flCtx.lineTo(0, -23);
    flCtx.stroke();
    flCtx.lineWidth = 1.5;
    for (const r of [9, 16]) {
      flCtx.beginPath();
      flCtx.moveTo(0, -r);
      flCtx.lineTo(-5.5, -r - 4.5);
      flCtx.moveTo(0, -r);
      flCtx.lineTo(5.5, -r - 4.5);
      flCtx.stroke();
    }
    flCtx.restore();
  }
  flCtx.restore();
  const flakeCrystalTex = new THREE.CanvasTexture(flCanvas);
  flakeCrystalTex.colorSpace = THREE.SRGBColorSpace;

  // 12. Autumn Maple/Oak Falling Leaf sprite texture
  const leafCanvas = document.createElement('canvas');
  leafCanvas.width = 64;
  leafCanvas.height = 64;
  const leafCtx = leafCanvas.getContext('2d')!;
  leafCtx.save();
  leafCtx.translate(32, 34);
  leafCtx.fillStyle = '#ffffff';
  leafCtx.beginPath();
  leafCtx.moveTo(0, -24);
  leafCtx.quadraticCurveTo(10, -14, 21, -8);
  leafCtx.quadraticCurveTo(15, 4, 20, 12);
  leafCtx.quadraticCurveTo(8, 12, 2, 18);
  leafCtx.lineTo(0, 26);
  leafCtx.lineTo(-2, 18);
  leafCtx.quadraticCurveTo(-8, 12, -20, 12);
  leafCtx.quadraticCurveTo(-15, 4, -21, -8);
  leafCtx.quadraticCurveTo(-10, -14, 0, -24);
  leafCtx.closePath();
  leafCtx.fill();
  leafCtx.strokeStyle = 'rgba(180, 110, 40, 0.35)';
  leafCtx.lineWidth = 1.6;
  leafCtx.beginPath();
  leafCtx.moveTo(0, 22);
  leafCtx.lineTo(0, -18);
  leafCtx.stroke();
  leafCtx.restore();
  const autumnLeafTex = new THREE.CanvasTexture(leafCanvas);
  autumnLeafTex.colorSpace = THREE.SRGBColorSpace;

  // 13. Spring Sakura Blossom Petal sprite texture
  const petCanvas = document.createElement('canvas');
  petCanvas.width = 64;
  petCanvas.height = 64;
  const petCtx = petCanvas.getContext('2d')!;
  petCtx.save();
  petCtx.translate(32, 32);
  petCtx.rotate(-0.35);
  const petGrad = petCtx.createRadialGradient(0, -4, 3, 0, 0, 24);
  petGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  petGrad.addColorStop(0.65, 'rgba(255, 228, 240, 0.92)');
  petGrad.addColorStop(1, 'rgba(255, 200, 225, 0)');
  petCtx.fillStyle = petGrad;
  petCtx.beginPath();
  petCtx.moveTo(0, 20);
  petCtx.bezierCurveTo(18, 10, 19, -12, 5, -20);
  petCtx.lineTo(0, -14);
  petCtx.lineTo(-5, -20);
  petCtx.bezierCurveTo(-19, -12, -18, 10, 0, 20);
  petCtx.closePath();
  petCtx.fill();
  petCtx.restore();
  const springPetalTex = new THREE.CanvasTexture(petCanvas);
  springPetalTex.colorSpace = THREE.SRGBColorSpace;

  // 13b. Monsoon Rain vertical streak droplet texture
  const rainCanvas = document.createElement('canvas');
  rainCanvas.width = 16;
  rainCanvas.height = 64;
  const rainCtx = rainCanvas.getContext('2d')!;
  const rainGrad = rainCtx.createLinearGradient(8, 2, 8, 62);
  rainGrad.addColorStop(0, 'rgba(210, 234, 255, 0)');
  rainGrad.addColorStop(0.28, 'rgba(205, 232, 255, 0.72)');
  rainGrad.addColorStop(0.85, 'rgba(235, 246, 255, 0.92)');
  rainGrad.addColorStop(1, 'rgba(235, 246, 255, 0)');
  rainCtx.fillStyle = rainGrad;
  rainCtx.fillRect(6, 2, 4, 60);
  const rainDropTex = new THREE.CanvasTexture(rainCanvas);
  rainDropTex.colorSpace = THREE.SRGBColorSpace;

  // 14. Shimmering Rippled Water Surface texture (Sea / Harbor / Canal / Pond / River)
  const waterSurfaceTex = makeNoisePattern(
    256,
    '#1b5c8a',
    (wCtx) => {
      for (let i = 0; i < 420; i++) {
        const x = (i * 73) % 256;
        const y = (i * 139) % 256;
        const w = 18 + (i % 26);
        const shade = i % 3 === 0 ? 'rgba(125, 211, 252, 0.24)' : 'rgba(12, 74, 110, 0.28)';
        wCtx.fillStyle = shade;
        wCtx.fillRect(x, y, w, 3);
      }
      wCtx.strokeStyle = 'rgba(224, 242, 254, 0.22)';
      wCtx.lineWidth = 2;
      for (let row = 0; row < 16; row++) {
        const y = row * 16 + 6;
        wCtx.beginPath();
        for (let x = 0; x <= 256; x += 16) {
          const wy = y + Math.sin((x / 256) * Math.PI * 4 + row) * 2.6;
          if (x === 0) wCtx.moveTo(x, wy);
          else wCtx.lineTo(x, wy);
        }
        wCtx.stroke();
      }
    },
    true,
    4,
    4,
    maxAnisotropy,
  );

  return {
    snowBump,
    roadAlbedo,
    roadRoughness,
    asphaltAlbedo,
    brickRoadAlbedo,
    timberRoadAlbedo,
    gravelRoadAlbedo,
    sandRoadAlbedo,
    wallBrickBump,
    wallTimberBump,
    contactShadow,
    garagePad,
    flakeCrystalTex,
    autumnLeafTex,
    springPetalTex,
    rainDropTex,
    waterSurfaceTex,
  };
}

export function getRoadTextureForSurface(
  textures: ProceduralTextures,
  surface: RoadSurfaceKind,
): THREE.CanvasTexture {
  switch (surface) {
    case 'asphalt':
      return textures.asphaltAlbedo;
    case 'brick':
      return textures.brickRoadAlbedo;
    case 'timber':
    case 'footpath':
      return textures.timberRoadAlbedo;
    case 'gravel':
      return textures.gravelRoadAlbedo;
    case 'sand':
      return textures.sandRoadAlbedo;
    case 'cobble':
    default:
      return textures.roadAlbedo;
  }
}
