import * as THREE from 'three';
import type { InteriorKind, InteriorStation } from './types';

export const INTERIOR_ORIGIN = { x: 0, z: -2600 } as const;

export interface InteriorObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface InteriorZoneRect {
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface BuildingInteriorRig {
  group: THREE.Group;
  stations: InteriorStation[];
  obstacles: InteriorObstacleBox[];
  zones: InteriorZoneRect[];
  spawnX: number;
  spawnZ: number;
  halfW: number;
  halfD: number;
  wallH: number;
  markerRings: THREE.Mesh[];
  fanPivot: THREE.Group | null;
  steamPuffs: THREE.Mesh[];
  flameMeshes: THREE.Mesh[];
  disposables: {
    textures: THREE.Texture[];
  };
}

function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
  track?: THREE.Texture[],
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  if (track) track.push(tex);
  return tex;
}

function createWoodFloorTexture(track: THREE.Texture[], repeatX: number, repeatY: number): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#9c6841';
      ctx.fillRect(0, 0, w, h);
      const planks = 6;
      const ph = h / planks;
      const tones = ['#a46e46', '#945f39', '#ab744b', '#8d5935', '#9d6840', '#915c37'];
      for (let i = 0; i < planks; i++) {
        const y = i * ph;
        ctx.fillStyle = tones[i % tones.length];
        ctx.fillRect(0, y, w, ph - 2);
        // Subtle grain streaks
        ctx.fillStyle = 'rgba(65,35,14,0.12)';
        for (let g = 0; g < 6; g++) {
          ctx.fillRect(0, y + 4 + g * (ph / 7), w, 1.5);
        }
        // Plank seams & staggered cross joint
        ctx.fillStyle = 'rgba(42,22,8,0.45)';
        ctx.fillRect(0, y + ph - 2, w, 2);
        const jointX = ((i * 89) % (w - 40)) + 20;
        ctx.fillRect(jointX, y, 2, ph);
      }
    },
    repeatX,
    repeatY,
    track,
  );
}

function createTileFloorTexture(
  c1: string,
  c2: string,
  grout: string,
  repeatX: number,
  repeatY: number,
  track: THREE.Texture[],
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = grout;
      ctx.fillRect(0, 0, w, h);
      const half = w / 2;
      for (let ry = 0; ry < 2; ry++) {
        for (let rx = 0; rx < 2; rx++) {
          ctx.fillStyle = (rx + ry) % 2 === 0 ? c1 : c2;
          ctx.fillRect(rx * half + 3, ry * half + 3, half - 6, half - 6);
          ctx.strokeStyle = 'rgba(255,255,255,0.14)';
          ctx.lineWidth = 2;
          ctx.strokeRect(rx * half + 8, ry * half + 8, half - 16, half - 16);
        }
      }
    },
    repeatX,
    repeatY,
    track,
  );
}

function createConcreteFloorTexture(track: THREE.Texture[]): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#5c6670';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 650; i++) {
        const x = (i * 73) % w;
        const y = (i * 137) % h;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.08)';
        ctx.fillRect(x, y, 3, 3);
      }
      ctx.strokeStyle = 'rgba(30,41,59,0.45)';
      ctx.lineWidth = 3;
      ctx.strokeRect(0, 0, w, h);
    },
    4,
    3,
    track,
  );
}

function createWallPlasterTexture(
  topColor: string,
  dadoColor: string,
  stripeColor: string,
  track: THREE.Texture[],
  repeatX = 3,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = topColor;
      ctx.fillRect(0, 0, w, h);
      // Warm hand-troweled variation
      for (let i = 0; i < 160; i++) {
        const x = (i * 53) % w;
        const y = (i * 41) % (h * 0.65);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(120,85,48,0.045)';
        ctx.fillRect(x, y, 16, 10);
      }
      // Dado lower band
      const dadoY = Math.round(h * 0.66);
      ctx.fillStyle = dadoColor;
      ctx.fillRect(0, dadoY, w, h - dadoY);
      // Border rail stripe
      ctx.fillStyle = stripeColor;
      ctx.fillRect(0, dadoY - 5, w, 10);
      // Subtle wainscoting panel marks
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 2;
      for (let p = 0; p < 2; p++) {
        ctx.strokeRect(p * 128 + 12, dadoY + 14, 104, h - dadoY - 26);
      }
    },
    repeatX,
    1,
    track,
  );
}

function createDhurrieRugTexture(
  bg: string,
  accentA: string,
  accentB: string,
  track: THREE.Texture[],
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    192,
    (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = accentA;
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 4;
      ctx.strokeRect(22, 22, w - 44, h - 44);
      // Striped end motifs
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = i % 2 === 0 ? accentA : accentB;
        ctx.fillRect(32, 32 + i * 22, 14, 12);
        ctx.fillRect(w - 46, 32 + i * 22, 14, 12);
      }
      // Central diamond medallion
      ctx.fillStyle = accentB;
      ctx.beginPath();
      ctx.moveTo(w / 2, 42);
      ctx.lineTo(w / 2 + 56, h / 2);
      ctx.lineTo(w / 2, h - 42);
      ctx.lineTo(w / 2 - 56, h / 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accentA;
      ctx.beginPath();
      ctx.moveTo(w / 2, 62);
      ctx.lineTo(w / 2 + 34, h / 2);
      ctx.lineTo(w / 2, h - 62);
      ctx.lineTo(w / 2 - 34, h / 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, 11, 0, Math.PI * 2);
      ctx.fill();
    },
    1,
    1,
    track,
  );
}

function createRangoliTexture(track: THREE.Texture[]): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;
      // Outer saffron petals
      const colors = ['#f97316', '#e11d48', '#facc15', '#14b8a6'];
      for (let ring = 0; ring < 2; ring++) {
        const count = ring === 0 ? 12 : 8;
        const r = ring === 0 ? 84 : 52;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2;
          ctx.fillStyle = colors[(i + ring) % colors.length];
          ctx.beginPath();
          ctx.ellipse(
            cx + Math.cos(a) * r,
            cy + Math.sin(a) * r,
            ring === 0 ? 22 : 18,
            ring === 0 ? 11 : 10,
            a,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(cx, cy, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(cx, cy, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fill();
    },
    1,
    1,
    track,
  );
}

function createBannerTexture(
  title: string,
  subtitle: string,
  bg: string,
  border: string,
  textColor: string,
  track: THREE.Texture[],
): THREE.CanvasTexture {
  return makeCanvasTexture(
    512,
    128,
    (ctx, w, h) => {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = border;
      ctx.lineWidth = 8;
      ctx.strokeRect(6, 6, w - 12, h - 12);
      ctx.fillStyle = textColor;
      ctx.font = 'bold 42px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(title, w / 2, subtitle ? 50 : 66);
      if (subtitle) {
        ctx.fillStyle = border;
        ctx.font = 'bold 24px sans-serif';
        ctx.fillText(subtitle, w / 2, 92);
      }
    },
    1,
    1,
    track,
  );
}

function createPaintingTexture(
  variant: 'mountains' | 'sunset' | 'blueprint',
  track: THREE.Texture[],
): THREE.CanvasTexture {
  return makeCanvasTexture(
    256,
    160,
    (ctx, w, h) => {
      if (variant === 'blueprint') {
        ctx.fillStyle = '#1e3a5f';
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = 'rgba(186,230,253,0.28)';
        ctx.lineWidth = 1;
        for (let x = 0; x < w; x += 16) {
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, h);
          ctx.stroke();
        }
        for (let y = 0; y < h; y += 16) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(w, y);
          ctx.stroke();
        }
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 3;
        ctx.strokeRect(52, 60, 148, 42);
        ctx.strokeRect(114, 34, 62, 26);
        ctx.beginPath();
        ctx.arc(82, 108, 18, 0, Math.PI * 2);
        ctx.arc(170, 108, 18, 0, Math.PI * 2);
        ctx.stroke();
        return;
      }
      // Sky
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      if (variant === 'mountains') {
        grad.addColorStop(0, '#38bdf8');
        grad.addColorStop(0.65, '#dbeafe');
        grad.addColorStop(1, '#fef3c7');
      } else {
        grad.addColorStop(0, '#7c2d12');
        grad.addColorStop(0.45, '#f97316');
        grad.addColorStop(1, '#fde047');
      }
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
      // Sun
      ctx.fillStyle = variant === 'mountains' ? '#fff7ed' : '#fef08a';
      ctx.beginPath();
      ctx.arc(variant === 'mountains' ? 196 : 128, variant === 'mountains' ? 44 : 84, 22, 0, Math.PI * 2);
      ctx.fill();
      // Peaks
      ctx.fillStyle = variant === 'mountains' ? '#334155' : '#451a03';
      ctx.beginPath();
      ctx.moveTo(0, h);
      ctx.lineTo(54, 66);
      ctx.lineTo(106, 112);
      ctx.lineTo(154, 48);
      ctx.lineTo(212, 102);
      ctx.lineTo(w, 72);
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();
      if (variant === 'mountains') {
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.moveTo(154, 48);
        ctx.lineTo(132, 78);
        ctx.lineTo(156, 72);
        ctx.lineTo(176, 80);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(54, 66);
        ctx.lineTo(38, 90);
        ctx.lineTo(58, 86);
        ctx.lineTo(72, 92);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = variant === 'mountains' ? '#0f766e' : '#1c1917';
      ctx.fillRect(0, h - 28, w, 28);
    },
    1,
    1,
    track,
  );
}

function createClockTexture(track: THREE.Texture[]): THREE.CanvasTexture {
  return makeCanvasTexture(
    128,
    128,
    (ctx, w, h) => {
      const cx = w / 2;
      const cy = h / 2;
      ctx.fillStyle = '#fefce8';
      ctx.beginPath();
      ctx.arc(cx, cy, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.fillStyle = '#1e293b';
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 42, cy + Math.sin(a) * 42, i % 3 === 0 ? 4 : 2, 0, Math.PI * 2);
        ctx.fill();
      }
      // Hands
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx - 20, cy - 12);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + 16, cy - 28);
      ctx.stroke();
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
    },
    1,
    1,
    track,
  );
}

function addFramedArt(
  parent: THREE.Group,
  tex: THREE.CanvasTexture,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  rotY: number,
): void {
  const frameGrp = new THREE.Group();
  frameGrp.position.set(x, y, z);
  frameGrp.rotation.y = rotY;
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.16, h + 0.16, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.65 }),
  );
  const canvas = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 }),
  );
  canvas.position.z = 0.045;
  frameGrp.add(frame, canvas);
  parent.add(frameGrp);
}

function addWindow(
  parent: THREE.Group,
  x: number,
  y: number,
  z: number,
  rotY: number,
  w: number,
  h: number,
  curtainColor: number,
  paneColor = 0xdbeafe,
): void {
  const wg = new THREE.Group();
  wg.position.set(x, y, z);
  wg.rotation.y = rotY;
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.65 });
  const backing = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, h + 0.22, 0.12), frameMat);
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ color: paneColor }),
  );
  pane.position.z = 0.065;
  // Cross mullions
  const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.06, h, 0.06), frameMat);
  mullV.position.z = 0.08;
  const mullH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, 0.06), frameMat);
  mullH.position.z = 0.08;
  const sill = new THREE.Mesh(new THREE.BoxGeometry(w + 0.36, 0.1, 0.28), frameMat);
  sill.position.set(0, -h / 2 - 0.1, 0.08);
  wg.add(backing, pane, mullV, mullH, sill);

  if (curtainColor >= 0) {
    const cMat = new THREE.MeshStandardMaterial({ color: curtainColor, roughness: 0.88 });
    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, w + 0.56, 8),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.6, roughness: 0.3 }),
    );
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, h / 2 + 0.16, 0.14);
    wg.add(rod);
    for (const side of [-1, 1]) {
      const drape = new THREE.Mesh(new THREE.BoxGeometry(0.32, h + 0.36, 0.1), cMat);
      drape.position.set(side * (w / 2 + 0.06), 0.02, 0.14);
      wg.add(drape);
    }
  }
  parent.add(wg);
}

function addPottedPlant(
  parent: THREE.Group,
  x: number,
  z: number,
  scale = 1,
  potColor = 0xc2410c,
): void {
  const pg = new THREE.Group();
  pg.position.set(x, 0, z);
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28 * scale, 0.2 * scale, 0.44 * scale, 10),
    new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.78 }),
  );
  pot.position.y = 0.22 * scale;
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.28 * scale, 0.035 * scale, 6, 12),
    new THREE.MeshStandardMaterial({ color: potColor, roughness: 0.75 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.44 * scale;
  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24 * scale, 0.24 * scale, 0.04, 10),
    new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.95 }),
  );
  soil.position.y = 0.44 * scale;
  pg.add(pot, rim, soil);
  const leafMatA = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
  const leafMatB = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.68 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const leaf = new THREE.Mesh(
      new THREE.ConeGeometry(0.16 * scale, 0.62 * scale, 6),
      i % 2 === 0 ? leafMatA : leafMatB,
    );
    leaf.position.set(Math.cos(a) * 0.14 * scale, 0.72 * scale, Math.sin(a) * 0.14 * scale);
    leaf.rotation.z = -Math.cos(a) * 0.55;
    leaf.rotation.x = Math.sin(a) * 0.55;
    pg.add(leaf);
  }
  parent.add(pg);
}

function addCeilingFan(parent: THREE.Group, y: number): THREE.Group {
  const mount = new THREE.Group();
  mount.position.set(0, y, -0.4);
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.65, roughness: 0.3 }),
  );
  rod.position.y = -0.25;
  mount.add(rod);
  const fanPivot = new THREE.Group();
  fanPivot.position.y = -0.54;
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.26, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.7, roughness: 0.28 }),
  );
  fanPivot.add(hub);
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.55, metalness: 0.15 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.035, 0.2), bladeMat);
    blade.position.set(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72);
    blade.rotation.y = -a;
    fanPivot.add(blade);
  }
  mount.add(fanPivot);
  parent.add(mount);
  return fanPivot;
}

function addPaneledExitDoor(
  parent: THREE.Group,
  wallZ: number,
  wallH: number,
  kind: InteriorKind,
  isGarland: boolean,
): void {
  const doorGrp = new THREE.Group();
  doorGrp.position.set(0, 0, wallZ - 0.16);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.62 });

  if (kind === 'garage') {
    const bayW = 4.6;
    const bayH = 3.2;
    const bayMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.55 });
    const bay = new THREE.Mesh(new THREE.BoxGeometry(bayW, bayH, 0.12), bayMat);
    bay.position.set(0, bayH / 2, 0);
    doorGrp.add(bay);
    for (let r = 0; r < 6; r++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(bayW - 0.12, 0.08, 0.16),
        new THREE.MeshStandardMaterial({ color: r === 0 ? 0xfacc15 : 0x475569, roughness: 0.42 }),
      );
      slat.position.set(0, 0.25 + r * 0.5, 0);
      doorGrp.add(slat);
    }
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.22, bayH + 0.2, 0.26), frameMat);
    leftPost.position.set(-bayW / 2 - 0.1, bayH / 2, 0);
    const rightPost = leftPost.clone();
    rightPost.position.x = bayW / 2 + 0.1;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(bayW + 0.44, 0.26, 0.28), frameMat);
    lintel.position.set(0, bayH + 0.1, 0);
    doorGrp.add(leftPost, rightPost, lintel);
    parent.add(doorGrp);
    return;
  }

  const doorW = 1.95;
  const doorH = 2.65;
  const doorLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(doorW, doorH, 0.12),
    new THREE.MeshStandardMaterial({ color: kind === 'home' ? 0x7c2d12 : 0x0f766e, roughness: 0.58 }),
  );
  doorLeaf.position.y = doorH / 2;
  const panelMat = new THREE.MeshStandardMaterial({
    color: kind === 'home' ? 0x9a3412 : 0x115e59,
    roughness: 0.52,
  });
  for (const py of [0.75, 1.85]) {
    for (const px of [-0.42, 0.42]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.16), panelMat);
      panel.position.set(px, py, -0.02);
      doorGrp.add(panel);
    }
  }
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22 }),
  );
  knob.position.set(0.68, 1.18, -0.11);

  const leftJamb = new THREE.Mesh(new THREE.BoxGeometry(0.2, doorH + 0.25, 0.26), frameMat);
  leftJamb.position.set(-doorW / 2 - 0.1, doorH / 2 + 0.1, -0.02);
  const rightJamb = leftJamb.clone();
  rightJamb.position.x = doorW / 2 + 0.1;
  const header = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.46, 0.26, 0.3), frameMat);
  header.position.set(0, doorH + 0.12, -0.02);
  // Warm lit transom window above door
  const transom = new THREE.Mesh(
    new THREE.PlaneGeometry(doorW - 0.15, Math.min(0.65, wallH - doorH - 0.7)),
    new THREE.MeshBasicMaterial({ color: 0xfef3c7 }),
  );
  transom.position.set(0, doorH + 0.62, -0.04);
  transom.rotation.y = Math.PI;
  doorGrp.add(doorLeaf, knob, leftJamb, rightJamb, header, transom);

  if (isGarland) {
    const marigoldColors = [0xf97316, 0xfacc15, 0xf97316, 0x16a34a];
    for (let i = -5; i <= 5; i++) {
      const ball = new THREE.Mesh(
        new THREE.SphereGeometry(0.095, 8, 8),
        new THREE.MeshStandardMaterial({ color: marigoldColors[Math.abs(i) % marigoldColors.length], roughness: 0.75 }),
      );
      const t = i / 5;
      ball.position.set(t * (doorW * 0.56), doorH - 0.08 - (1 - t * t) * 0.14, -0.16);
      doorGrp.add(ball);
    }
  }
  parent.add(doorGrp);
}

function addSteamCluster(parent: THREE.Group, x: number, y: number, z: number, out: THREE.Mesh[]): void {
  const mat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.55, depthWrite: false });
  for (let i = 0; i < 3; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11 + i * 0.03, 8, 8), mat.clone());
    puff.position.set(x + (i - 1) * 0.06, y + i * 0.24, z);
    puff.userData.baseY = y;
    puff.userData.phase = i * 2.1;
    parent.add(puff);
    out.push(puff);
  }
}

export function createBuildingInteriorRoom(
  kind: InteriorKind,
  buildingName: string,
): BuildingInteriorRig {
  const ox = INTERIOR_ORIGIN.x;
  const oz = INTERIOR_ORIGIN.z;
  const halfW = kind === 'home' ? 7.8 : kind === 'garage' ? 7.2 : 6.4;
  const halfD = kind === 'home' ? 6.3 : kind === 'garage' ? 5.8 : 5.2;
  const wallH = 4.4;

  const group = new THREE.Group();
  group.position.set(ox, 0, oz);

  const trackedTextures: THREE.Texture[] = [];
  const stations: InteriorStation[] = [];
  const obstacles: InteriorObstacleBox[] = [];
  const zones: InteriorZoneRect[] = [];
  const markerRings: THREE.Mesh[] = [];
  const steamPuffs: THREE.Mesh[] = [];
  const flameMeshes: THREE.Mesh[] = [];
  let fanPivot: THREE.Group | null = null;

  const addObs = (lxMin: number, lxMax: number, lzMin: number, lzMax: number) => {
    obstacles.push({
      minX: ox + lxMin,
      maxX: ox + lxMax,
      minZ: oz + lzMin,
      maxZ: oz + lzMax,
    });
  };

  const addStationRing = (lx: number, lz: number, color: number) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.96, 28),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(lx, 0.035, lz);
    group.add(ring);
    markerRings.push(ring);
  };

  // Floor texture by building kind
  const floorTex =
    kind === 'garage'
      ? createConcreteFloorTexture(trackedTextures)
      : kind === 'shop'
        ? createTileFloorTexture('#e7cfa8', '#b45309', '#78350f', 4, 4, trackedTextures)
        : createWoodFloorTexture(trackedTextures, 5, 4);
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(halfW * 2, 0.24, halfD * 2),
    new THREE.MeshStandardMaterial({ map: floorTex, roughness: kind === 'garage' ? 0.85 : 0.72 }),
  );
  floor.position.set(0, -0.12, 0);
  floor.receiveShadow = true;
  group.add(floor);

  // Full 4 enclosed walls with procedural plaster + dado paneling
  const wallTexLong =
    kind === 'garage'
      ? createWallPlasterTexture('#cbd5e1', '#475569', '#eab308', trackedTextures, 4)
      : kind === 'shop'
        ? createWallPlasterTexture('#fef3c7', '#c2410c', '#f59e0b', trackedTextures, 3)
        : createWallPlasterTexture('#fdf6e3', '#0f766e', '#d97706', trackedTextures, 4);
  const wallTexSide =
    kind === 'garage'
      ? createWallPlasterTexture('#cbd5e1', '#475569', '#eab308', trackedTextures, 3)
      : kind === 'shop'
        ? createWallPlasterTexture('#fef3c7', '#c2410c', '#f59e0b', trackedTextures, 3)
        : createWallPlasterTexture('#fdf6e3', '#0f766e', '#d97706', trackedTextures, 3);
  const wallMatLong = new THREE.MeshStandardMaterial({ map: wallTexLong, roughness: 0.84 });
  const wallMatSide = new THREE.MeshStandardMaterial({ map: wallTexSide, roughness: 0.84 });
  const trimColor = kind === 'garage' ? 0x334155 : 0x5c341a;
  const trimMat = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.62 });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.35, wallH, 0.28), wallMatLong);
  backWall.position.set(0, wallH * 0.5, -halfD);
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2 + 0.35, wallH, 0.28), wallMatLong);
  frontWall.position.set(0, wallH * 0.5, halfD);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, wallH, halfD * 2), wallMatSide);
  leftWall.position.set(-halfW, wallH * 0.5, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, wallH, halfD * 2), wallMatSide);
  rightWall.position.set(halfW, wallH * 0.5, 0);
  group.add(backWall, frontWall, leftWall, rightWall);

  // Dark wood baseboards & crown molding around all 4 walls
  for (const by of [0.1, wallH - 0.1]) {
    const bBack = new THREE.Mesh(new THREE.BoxGeometry(halfW * 2, 0.2, 0.36), trimMat);
    bBack.position.set(0, by, -halfD);
    const bFront = bBack.clone();
    bFront.position.z = halfD;
    const bLeft = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.2, halfD * 2), trimMat);
    bLeft.position.set(-halfW, by, 0);
    const bRight = bLeft.clone();
    bRight.position.x = halfW;
    group.add(bBack, bFront, bLeft, bRight);
  }

  // Enclosed warm ceiling with exposed wooden beams
  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(halfW * 2 + 0.35, 0.24, halfD * 2 + 0.35),
    new THREE.MeshStandardMaterial({ color: kind === 'garage' ? 0x64748b : 0xede0cc, roughness: 0.9 }),
  );
  ceiling.position.set(0, wallH + 0.1, 0);
  ceiling.userData.isCeiling = true;
  group.add(ceiling);
  for (let bx = -halfW + 2.2; bx <= halfW - 2.0; bx += 3.2) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, halfD * 2), trimMat);
    beam.position.set(bx, wallH - 0.12, 0);
    group.add(beam);
  }

  // Real exit door on the +Z front wall (zero floating sticks!)
  addPaneledExitDoor(group, halfD, wallH, kind, kind !== 'garage');

  // Warm multi-point lighting so every corner feels cozy & vivid
  const mainLight = new THREE.PointLight(0xffe7b8, 52, 28, 1.1);
  mainLight.position.set(0, wallH - 0.65, 0.2);
  const backLightL = new THREE.PointLight(0xffdfb0, 26, 18, 1.2);
  backLightL.position.set(-halfW * 0.55, wallH - 0.9, -halfD * 0.45);
  const backLightR = new THREE.PointLight(0xffdfb0, 26, 18, 1.2);
  backLightR.position.set(halfW * 0.55, wallH - 0.9, -halfD * 0.45);
  group.add(mainLight, backLightL, backLightR);

  // Room banner sign on back wall
  const bannerTex = createBannerTexture(
    buildingName.toUpperCase(),
    kind === 'home' ? 'मेरा घर · WELCOME HOME' : kind === 'garage' ? 'DIESEL · REPAIRS · UPGRADES' : 'ग्रामीण दुकान · CHAI & SNACKS',
    kind === 'garage' ? '#0f172a' : '#0f3f3a',
    '#fbbf24',
    '#fef3c7',
    trackedTextures,
  );
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(4.4, 1.0),
    new THREE.MeshBasicMaterial({ map: bannerTex }),
  );
  banner.position.set(0, 3.25, -halfD + 0.17);
  group.add(banner);

  // Wall clock on front wall (above door flank)
  const clockTex = createClockTexture(trackedTextures);
  const clockMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 20),
    new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.5 }),
  );
  clockMesh.position.set(kind === 'home' ? -3.6 : 2.8, 3.15, halfD - 0.17);
  clockMesh.rotation.y = Math.PI;
  group.add(clockMesh);

  // Exit doormat station right inside the real wooden door
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.04, 1.15),
    new THREE.MeshStandardMaterial({ color: kind === 'garage' ? 0x334155 : 0xb45309, roughness: 0.9 }),
  );
  matMesh.position.set(0, 0.02, halfD - 0.95);
  group.add(matMesh);
  addStationRing(0, halfD - 1.25, 0xfbbf24);
  stations.push({
    id: 'exit',
    kind: 'exit_door',
    label: 'Step Outside',
    sublabel: 'Return to the village street',
    x: ox,
    z: oz + halfD - 1.25,
    radius: 1.45,
  });

  if (kind === 'home') {
    // Zone definitions so HUD tells you which room you're exploring!
    zones.push(
      { label: 'Kitchen & Dining', minX: ox - halfW, maxX: ox - 0.5, minZ: oz - halfD, maxZ: oz - 0.2 },
      { label: 'Bedroom', minX: ox + 0.5, maxX: ox + halfW, minZ: oz - halfD, maxZ: oz - 0.2 },
      { label: 'Study Corner', minX: ox + 2.2, maxX: ox + halfW, minZ: oz - 0.2, maxZ: oz + halfD },
      { label: 'Living Room', minX: ox - halfW, maxX: ox + 2.2, minZ: oz - 0.2, maxZ: oz + halfD - 2.0 },
      { label: 'Entry Foyer', minX: ox - 3.0, maxX: ox + 3.0, minZ: oz + halfD - 2.2, maxZ: oz + halfD },
    );

    // Ceiling fan spinning in the living area
    fanPivot = addCeilingFan(group, wallH);

    // Windows with curtains & warm mountain sky light on all walls
    addWindow(group, -4.4, 2.35, -halfD + 0.14, 0, 2.4, 1.5, 0xf97316, 0xbae6fd);
    addWindow(group, 4.4, 2.35, -halfD + 0.14, 0, 2.4, 1.5, 0x0d9488, 0xc7d2fe);
    addWindow(group, -halfW + 0.14, 2.35, 1.6, Math.PI / 2, 2.3, 1.5, 0xe11d48, 0xbae6fd);
    addWindow(group, halfW - 0.14, 2.35, 2.0, -Math.PI / 2, 2.2, 1.5, 0xf59e0b, 0xfde68a);

    // Wall art & framed Himalayan paintings
    const mountainArt = createPaintingTexture('mountains', trackedTextures);
    const sunsetArt = createPaintingTexture('sunset', trackedTextures);
    addFramedArt(group, mountainArt, 1.8, 1.15, -halfW + 0.18, 2.45, -2.1, Math.PI / 2);
    addFramedArt(group, sunsetArt, 1.8, 1.15, halfW - 0.18, 2.45, -2.5, -Math.PI / 2);
    addFramedArt(group, mountainArt, 1.4, 0.9, 4.4, 2.45, halfD - 0.18, Math.PI);

    // ─── FOYER (south center): Rangoli, shoe rack, brass diya, tulsi planter ───
    const rangoliTex = createRangoliTexture(trackedTextures);
    const rangoli = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 2.2),
      new THREE.MeshBasicMaterial({ map: rangoliTex, transparent: true }),
    );
    rangoli.rotation.x = -Math.PI / 2;
    rangoli.position.set(0, 0.025, halfD - 2.9);
    group.add(rangoli);

    // Shoe rack beside door (left)
    const shoeRack = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 0.72, 0.5),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 }),
    );
    shoeRack.position.set(-2.45, 0.36, halfD - 0.55);
    group.add(shoeRack);
    for (const sx of [-2.85, -2.1]) {
      const slipper = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.08, 0.36),
        new THREE.MeshStandardMaterial({ color: sx < -2.5 ? 0x0ea5e9 : 0xe11d48, roughness: 0.8 }),
      );
      slipper.position.set(sx, 0.76, halfD - 0.55);
      group.add(slipper);
    }
    addObs(-3.25, -1.65, halfD - 0.85, halfD);

    // Brass diya stand beside door (right)
    const diyaBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.28, 0.85, 12),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8, roughness: 0.28 }),
    );
    diyaBase.position.set(2.05, 0.425, halfD - 0.65);
    const diyaFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.22, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a }),
    );
    diyaFlame.position.set(2.05, 0.96, halfD - 0.65);
    flameMeshes.push(diyaFlame);
    group.add(diyaBase, diyaFlame);
    addPottedPlant(group, -6.9, halfD - 1.0, 1.15);
    addPottedPlant(group, 6.9, halfD - 1.0, 1.1, 0x0f766e);

    // ─── LIVING ROOM (south-west & center): Dhurrie rug, diwan sofa, coffee table, bookshelf, TV ───
    const rugTex = createDhurrieRugTexture('#b91c1c', '#f59e0b', '#0d9488', trackedTextures);
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.035, 3.6),
      new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.9 }),
    );
    rug.position.set(-2.9, 0.018, 1.4);
    group.add(rug);

    // Carved Wooden Diwan Sofa with embroidered bolsters & cushions
    const sofaX = -4.6;
    const sofaZ = 1.4;
    const sofaFrame = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 0.48, 3.55),
      new THREE.MeshStandardMaterial({ color: 0x6b3a1d, roughness: 0.68 }),
    );
    sofaFrame.position.set(sofaX, 0.24, sofaZ);
    const sofaSeat = new THREE.Mesh(
      new THREE.BoxGeometry(1.38, 0.22, 3.35),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.85 }),
    );
    sofaSeat.position.set(sofaX + 0.05, 0.56, sofaZ);
    const sofaBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.78, 3.45),
      new THREE.MeshStandardMaterial({ color: 0x6b3a1d, roughness: 0.68 }),
    );
    sofaBack.position.set(sofaX - 0.66, 0.84, sofaZ);
    group.add(sofaFrame, sofaSeat, sofaBack);
    for (const [cz, col] of [
      [-1.35, 0xf59e0b],
      [1.35, 0xf59e0b],
      [-0.45, 0xe11d48],
      [0.45, 0x38bdf8],
    ] as const) {
      const bolster = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, 0.82, 10),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.86 }),
      );
      bolster.rotation.z = Math.PI / 2;
      bolster.position.set(sofaX + 0.05, 0.78, sofaZ + cz);
      group.add(bolster);
    }
    addObs(sofaX - 0.85, sofaX + 0.82, sofaZ - 1.85, sofaZ + 1.85);

    // Coffee Table with brass chai tray & terracotta kulhads
    const cTable = new THREE.Mesh(
      new THREE.BoxGeometry(1.25, 0.48, 2.0),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.62 }),
    );
    cTable.position.set(-2.25, 0.24, 1.4);
    const tray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.38, 0.34, 0.05, 16),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.75, roughness: 0.28 }),
    );
    tray.position.set(-2.25, 0.51, 1.4);
    for (const [kx, kz] of [
      [-0.12, -0.1],
      [0.14, 0.08],
    ] as const) {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.055, 0.14, 8),
        new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.85 }),
      );
      cup.position.set(-2.25 + kx, 0.6, 1.4 + kz);
      group.add(cup);
    }
    group.add(cTable, tray);
    addObs(-2.9, -1.6, 0.35, 2.45);

    // Glowing floor lamp beside sofa
    const lampPole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 1.9, 8),
      new THREE.MeshStandardMaterial({ color: 0xb45309, metalness: 0.7, roughness: 0.32 }),
    );
    lampPole.position.set(-6.6, 0.95, 3.6);
    const lampShade = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.42, 0.46, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.85, roughness: 0.5 }),
    );
    lampShade.position.set(-6.6, 1.95, 3.6);
    group.add(lampPole, lampShade);

    // Bookshelf packed with colorful books (west wall)
    const shelfBack = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 2.4, 2.1),
      new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.72 }),
    );
    shelfBack.position.set(-halfW + 0.48, 1.2, 3.6);
    group.add(shelfBack);
    const bookColors = [0xdc2626, 0x0284c7, 0x16a34a, 0xd97706, 0x9333ea, 0xf43f5e];
    for (let row = 0; row < 3; row++) {
      for (let b = 0; b < 5; b++) {
        const book = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.38, 0.28),
          new THREE.MeshStandardMaterial({ color: bookColors[(row * 5 + b) % bookColors.length], roughness: 0.7 }),
        );
        book.position.set(-halfW + 0.65, 0.6 + row * 0.62, 2.85 + b * 0.36);
        group.add(book);
      }
    }
    addObs(-halfW, -halfW + 0.9, 2.45, 4.75);

    // Relax on Sofa station
    addStationRing(-1.1, 1.4, 0x2dd4bf);
    stations.push({
      id: 'home-sofa',
      kind: 'rest',
      label: 'Relax on Sofa & Sip Chai',
      sublabel: 'Free · Restores +40% Energy & Warmth',
      x: ox - 1.1,
      z: oz + 1.4,
      radius: 1.95,
    });

    // ─── KITCHEN & DINING (north-west): Checker tile floor, counter, gas stove, steam, fridge, dining table ───
    const kTileTex = createTileFloorTexture('#f5f5f4', '#0f766e', '#cbd5e1', 3, 2, trackedTextures);
    const kFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(7.2, 5.6),
      new THREE.MeshStandardMaterial({ map: kTileTex, roughness: 0.65 }),
    );
    kFloor.rotation.x = -Math.PI / 2;
    kFloor.position.set(-4.1, 0.015, -3.3);
    group.add(kFloor);

    // Stone Kitchen Countertop along back-west wall
    const kCounter = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.96, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.72 }),
    );
    kCounter.position.set(-4.2, 0.48, -halfD + 0.9);
    const kTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.32, 0.08, 1.44),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.32, metalness: 0.15 }),
    );
    kTop.position.set(-4.2, 0.99, -halfD + 0.9);
    group.add(kCounter, kTop);
    // Spice shelf & steel dabbas mounted cleanly on west kitchen wall (keeps north window unobstructed)
    const spiceShelf = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.14, 2.7),
      new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.65 }),
    );
    spiceShelf.position.set(-halfW + 0.36, 2.15, -3.55);
    group.add(spiceShelf);
    for (let j = 0; j < 5; j++) {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.28, 10),
        new THREE.MeshStandardMaterial({
          color: j % 2 === 0 ? 0xe5e7eb : 0xf59e0b,
          metalness: j % 2 === 0 ? 0.8 : 0.2,
          roughness: 0.3,
        }),
      );
      jar.position.set(-halfW + 0.38, 2.36, -4.55 + j * 0.5);
      group.add(jar);
    }
    // Stove burner + steaming chai kettle + brass pressure cooker
    const stovePlate = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.1, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 }),
    );
    stovePlate.position.set(-4.6, 1.07, -halfD + 0.92);
    const cooker = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.36, 12),
      new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.22 }),
    );
    cooker.position.set(-4.95, 1.3, -halfD + 0.92);
    const kettle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.24, 0.3, 12),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.25 }),
    );
    kettle.position.set(-4.15, 1.26, -halfD + 0.92);
    const stoveFlame = new THREE.Mesh(
      new THREE.SphereGeometry(0.12, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf97316 }),
    );
    stoveFlame.position.set(-4.95, 1.12, -halfD + 0.92);
    flameMeshes.push(stoveFlame);
    group.add(stovePlate, cooker, kettle, stoveFlame);
    addSteamCluster(group, -4.95, 1.62, -halfD + 0.92, steamPuffs);
    addSteamCluster(group, -4.15, 1.56, -halfD + 0.92, steamPuffs);
    addObs(-6.85, -1.55, -halfD, -halfD + 1.65);

    // Vintage mint-green refrigerator (north-west corner)
    const fridge = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 2.3, 1.08),
      new THREE.MeshStandardMaterial({ color: 0x6ee7b7, roughness: 0.32, metalness: 0.2 }),
    );
    fridge.position.set(-halfW + 0.72, 1.15, -halfD + 0.75);
    const fridgeHandle = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.55, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.85, roughness: 0.2 }),
    );
    fridgeHandle.position.set(-halfW + 1.08, 1.35, -halfD + 1.32);
    group.add(fridge, fridgeHandle);

    // Wooden dining table & 2 chairs with brass thalis
    const dTable = new THREE.Mesh(
      new THREE.BoxGeometry(2.35, 0.84, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 }),
    );
    dTable.position.set(-4.35, 0.42, -2.55);
    for (const tx of [-4.9, -3.8]) {
      const thali = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.24, 0.05, 12),
        new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.75, roughness: 0.26 }),
      );
      thali.position.set(tx, 0.87, -2.55);
      group.add(thali);
    }
    for (const cx of [-5.85, -2.85]) {
      const seat = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.48, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.72 }),
      );
      seat.position.set(cx, 0.24, -2.55);
      const back = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.96, 0.55),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 }),
      );
      back.position.set(cx + (cx < -4.35 ? -0.22 : 0.22), 0.68, -2.55);
      group.add(seat, back);
    }
    group.add(dTable);
    addObs(-5.6, -3.1, -3.25, -1.85);

    addStationRing(-2.1, -3.2, 0x22c55e);
    stations.push({
      id: 'home-eat',
      kind: 'eat',
      label: 'Cook & Eat Home Meal',
      sublabel: 'Free · Restores Hunger, Warmth & Energy',
      x: ox - 2.1,
      z: oz - 3.2,
      radius: 2.05,
    });

    // ─── BEDROOM (north-east): Carved divider pillar, charpai double bed, nightstand lamp, wooden almirah ───
    const bedRugTex = createDhurrieRugTexture('#0f766e', '#fbbf24', '#e11d48', trackedTextures);
    const bedRug = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.032, 3.6),
      new THREE.MeshStandardMaterial({ map: bedRugTex, roughness: 0.9 }),
    );
    bedRug.position.set(4.1, 0.016, -3.0);
    group.add(bedRug);

    // Low waist-high carved room divider console so back wall banner stays fully visible
    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.98, 2.15),
      new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.65 }),
    );
    divider.position.set(0.25, 0.49, -halfD + 1.15);
    const dividerTop = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.08, 2.25),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.55 }),
    );
    dividerTop.position.set(0.25, 1.02, -halfD + 1.15);
    const vase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.18, 0.34, 10),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.78, roughness: 0.26 }),
    );
    vase.position.set(0.25, 1.23, -halfD + 1.55);
    group.add(divider, dividerTop, vase);
    addObs(0.0, 0.5, -halfD, -halfD + 2.25);

    // Carved teak double bed with patchwork quilt
    const bedBase = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.48, 3.15),
      new THREE.MeshStandardMaterial({ color: 0x5c341a, roughness: 0.68 }),
    );
    bedBase.position.set(4.1, 0.24, -halfD + 1.85);
    const headboard = new THREE.Mesh(
      new THREE.BoxGeometry(2.7, 1.45, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.65 }),
    );
    headboard.position.set(4.1, 0.85, -halfD + 0.35);
    const mattress = new THREE.Mesh(
      new THREE.BoxGeometry(2.42, 0.2, 2.95),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.88 }),
    );
    mattress.position.set(4.1, 0.56, -halfD + 1.85);
    const quilt = new THREE.Mesh(
      new THREE.BoxGeometry(2.46, 0.14, 1.95),
      new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.85 }),
    );
    quilt.position.set(4.1, 0.68, -halfD + 2.35);
    for (const px of [-0.62, 0.62]) {
      const pillow = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.22, 0.55),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }),
      );
      pillow.position.set(4.1 + px, 0.74, -halfD + 0.85);
      group.add(pillow);
    }
    group.add(bedBase, headboard, mattress, quilt);
    addObs(2.75, 5.45, -halfD, -halfD + 3.5);

    // Nightstand + warm table lamp
    const stand = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.62, 0.68),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 }),
    );
    stand.position.set(2.15, 0.31, -halfD + 0.78);
    const nLamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.22, 0.3, 10),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.4 }),
    );
    nLamp.position.set(2.15, 0.78, -halfD + 0.78);
    group.add(stand, nLamp);

    // Tall wooden Almirah / Wardrobe (north-east corner)
    const almirah = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.75, 1.85),
      new THREE.MeshStandardMaterial({ color: 0x6b3a1d, roughness: 0.6 }),
    );
    almirah.position.set(halfW - 0.72, 1.375, -halfD + 1.5);
    const handleA = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.36, 0.06),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.22 }),
    );
    handleA.position.set(halfW - 1.3, 1.45, -halfD + 1.4);
    const handleB = handleA.clone();
    handleB.position.z = -halfD + 1.6;
    group.add(almirah, handleA, handleB);
    addObs(halfW - 1.35, halfW, -halfD + 0.5, -halfD + 2.5);

    addStationRing(1.65, -2.6, 0x38bdf8);
    stations.push({
      id: 'home-sleep',
      kind: 'sleep',
      label: 'Sleep Until Morning',
      sublabel: 'Restore Energy 100% · Wake at 7:00 AM',
      x: ox + 1.65,
      z: oz - 2.6,
      radius: 2.05,
    });

    // ─── STUDY / ROUTE MAP DESK (south-east corner) ───
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.86, 2.15),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.64 }),
    );
    desk.position.set(halfW - 0.88, 0.43, 2.2);
    const mapBook = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.06, 0.92),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 }),
    );
    mapBook.position.set(halfW - 0.88, 0.89, 2.15);
    const deskLamp = new THREE.Mesh(
      new THREE.ConeGeometry(0.2, 0.26, 10),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.6, roughness: 0.4 }),
    );
    deskLamp.position.set(halfW - 0.72, 1.15, 1.5);
    group.add(desk, mapBook, deskLamp);
    addObs(halfW - 1.52, halfW, 1.05, 3.35);

    addStationRing(4.85, 2.2, 0xf59e0b);
    stations.push({
      id: 'home-map',
      kind: 'open_map',
      label: 'Check Town Route Map',
      sublabel: 'Plan your next drive across 20 towns',
      x: ox + 4.85,
      z: oz + 2.2,
      radius: 1.9,
    });
  } else if (kind === 'garage') {
    zones.push(
      { label: 'Service Bay', minX: ox - 3.5, maxX: ox + 3.5, minZ: oz - halfD, maxZ: oz + halfD },
      { label: 'Fuel & Tire Corner', minX: ox - halfW, maxX: ox - 3.5, minZ: oz - halfD, maxZ: oz + halfD },
      { label: 'Upgrades Bench', minX: ox + 3.5, maxX: ox + halfW, minZ: oz - halfD, maxZ: oz + halfD },
    );

    // Yellow hazard bay stripes on concrete floor
    for (const sx of [-2.8, 2.8]) {
      const stripe = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.025, halfD * 1.45),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      );
      stripe.position.set(sx, 0.015, 0.2);
      group.add(stripe);
    }

    // Garage windows & truck blueprint poster
    const blueprintTex = createPaintingTexture('blueprint', trackedTextures);
    addFramedArt(group, blueprintTex, 2.2, 1.35, -halfW + 0.18, 2.35, 0.4, Math.PI / 2);
    addWindow(group, halfW - 0.14, 2.55, 0.4, -Math.PI / 2, 2.8, 1.3, -1, 0xe0f2fe);

    // Fuel Jerrycan Rack (back-left)
    const rack = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 1.05, 1.25),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.45 }),
    );
    rack.position.set(-4.1, 0.525, -halfD + 1.0);
    group.add(rack);
    for (let c = -1; c <= 1; c++) {
      const can = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.66, 0.28),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.34, metalness: 0.25 }),
      );
      can.position.set(-4.1 + c * 0.78, 1.38, -halfD + 1.0);
      const spout = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.08, 0.16, 8),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }),
      );
      spout.position.set(-4.1 + c * 0.78 + 0.12, 1.74, -halfD + 1.0);
      group.add(can, spout);
    }
    addObs(-5.55, -2.65, -halfD, -halfD + 1.7);

    // Blue & yellow oil drums + stacked spare truck tires (west wall)
    for (const [dz, col] of [
      [-1.9, 0x0284c7],
      [-0.85, 0xeab308],
    ] as const) {
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 1.15, 14),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.4, metalness: 0.4 }),
      );
      drum.position.set(-halfW + 0.72, 0.575, dz);
      group.add(drum);
    }
    for (let t = 0; t < 3; t++) {
      const tire = new THREE.Mesh(
        new THREE.TorusGeometry(0.48, 0.18, 10, 18),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 }),
      );
      tire.rotation.x = Math.PI / 2;
      tire.position.set(-halfW + 0.82, 0.2 + t * 0.32, 2.35);
      group.add(tire);
    }
    addObs(-halfW, -halfW + 1.45, -2.4, 3.0);

    // Workbench & red rolling tool cabinet (back-right)
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.98, 1.3),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.48, metalness: 0.35 }),
    );
    bench.position.set(4.1, 0.49, -halfD + 1.0);
    const toolbox = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.56, 0.58),
      new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.38, metalness: 0.3 }),
    );
    toolbox.position.set(4.1, 1.26, -halfD + 1.0);
    const redCab = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 1.4, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.42, metalness: 0.4 }),
    );
    redCab.position.set(halfW - 0.85, 0.7, 1.85);
    group.add(bench, toolbox, redCab);
    addObs(2.55, 5.65, -halfD, -halfD + 1.7);
    addObs(halfW - 1.5, halfW, 1.3, 2.4);

    // Overhead shop lamp bars
    for (const lx of [-3.0, 3.0]) {
      const tube = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.1, 0.28),
        new THREE.MeshBasicMaterial({ color: 0xf8fafc }),
      );
      tube.position.set(lx, wallH - 0.25, 0);
      group.add(tube);
    }

    addStationRing(-3.6, -2.5, 0xef4444);
    stations.push({
      id: 'garage-fuel',
      kind: 'fuel_can',
      label: 'Fill Fuel Jerrycan',
      sublabel: '10 Coins (Free reserve if broke) · Refill Truck',
      x: ox - 3.6,
      z: oz - 2.5,
      radius: 2.25,
    });

    addStationRing(3.6, -2.5, 0x38bdf8);
    stations.push({
      id: 'garage-shop',
      kind: 'garage_shop',
      label: 'Open Garage Upgrades',
      sublabel: 'Blade, Engine, Tires & Truck Skins',
      x: ox + 3.6,
      z: oz - 2.5,
      radius: 2.25,
    });
  } else {
    // Richly furnished Village Shop / Dhaba / Neighbor House interior
    zones.push(
      { label: 'Chai & Samosa Counter', minX: ox - halfW, maxX: ox + 0.5, minZ: oz - halfD, maxZ: oz - 0.6 },
      { label: 'Supply Shelf', minX: ox + 0.5, maxX: ox + halfW, minZ: oz - halfD, maxZ: oz - 0.6 },
      { label: 'Seating Area', minX: ox - halfW, maxX: ox + halfW, minZ: oz - 0.6, maxZ: oz + halfD },
    );
    fanPivot = addCeilingFan(group, wallH);

    // Windows + warm Indian wall art
    addWindow(group, -halfW + 0.14, 2.35, -1.0, Math.PI / 2, 2.3, 1.45, 0xf97316, 0xbae6fd);
    addWindow(group, halfW - 0.14, 2.35, -0.8, -Math.PI / 2, 2.3, 1.45, 0x0d9488, 0xfde68a);
    const sunsetArt = createPaintingTexture('sunset', trackedTextures);
    addFramedArt(group, sunsetArt, 1.7, 1.1, -halfW + 0.18, 2.4, 2.2, Math.PI / 2);

    // Rangoli welcome mandala in center
    const rangoliTex = createRangoliTexture(trackedTextures);
    const rangoli = new THREE.Mesh(
      new THREE.PlaneGeometry(2.0, 2.0),
      new THREE.MeshBasicMaterial({ map: rangoliTex, transparent: true }),
    );
    rangoli.rotation.x = -Math.PI / 2;
    rangoli.position.set(0, 0.024, 1.6);
    group.add(rangoli);

    // Tea & Samosa Display Counter (back-left)
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 1.0, 1.35),
      new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.68 }),
    );
    counter.position.set(-3.4, 0.5, -halfD + 1.05);
    const glassCase = new THREE.Mesh(
      new THREE.BoxGeometry(1.3, 0.58, 0.72),
      new THREE.MeshStandardMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.45, roughness: 0.15 }),
    );
    glassCase.position.set(-2.6, 1.3, -halfD + 1.05);
    const kettle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.3, 0.42, 12),
      new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.8, roughness: 0.25 }),
    );
    kettle.position.set(-4.35, 1.21, -halfD + 1.05);
    group.add(counter, glassCase, kettle);
    addSteamCluster(group, -4.35, 1.56, -halfD + 1.05, steamPuffs);
    // Samosa pile inside glass case
    for (let s = 0; s < 3; s++) {
      const samosa = new THREE.Mesh(
        new THREE.ConeGeometry(0.14, 0.22, 3),
        new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 }),
      );
      samosa.position.set(-2.9 + s * 0.3, 1.12, -halfD + 1.05);
      group.add(samosa);
    }
    addObs(-5.15, -1.65, -halfD, -halfD + 1.78);

    // Fuel Jerrycan & Supply Shelf (back-right)
    const shelf = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.85, 0.95),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 }),
    );
    shelf.position.set(3.2, 0.925, -halfD + 0.75);
    const jerry = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.68, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 }),
    );
    jerry.position.set(2.5, 1.28, -halfD + 0.95);
    const spout = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }),
    );
    spout.position.set(2.62, 1.66, -halfD + 0.95);
    group.add(shelf, jerry, spout);
    addObs(1.85, 4.55, -halfD, -halfD + 1.35);

    // Two cozy wooden dhaba tables with benches & kulhad cups
    for (const tx of [-3.6, 3.6]) {
      const dt = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.78, 1.2),
        new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.68 }),
      );
      dt.position.set(tx, 0.39, 1.45);
      const bench = new THREE.Mesh(
        new THREE.BoxGeometry(1.65, 0.44, 0.48),
        new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.8 }),
      );
      bench.position.set(tx, 0.22, 2.55);
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.06, 0.15, 8),
        new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.85 }),
      );
      cup.position.set(tx, 0.86, 1.45);
      group.add(dt, bench, cup);
      addObs(tx - 0.92, tx + 0.92, 0.8, 2.1);
    }

    addPottedPlant(group, -5.5, 3.6, 1.05);
    addPottedPlant(group, 5.5, 3.6, 1.05, 0x0f766e);

    addStationRing(-2.6, -2.0, 0x22c55e);
    stations.push({
      id: 'shop-eat',
      kind: 'eat',
      label: 'Eat Samosa & Chai',
      sublabel: '8 Coins · Restores Hunger, Warmth & Energy',
      x: ox - 2.6,
      z: oz - 2.0,
      radius: 2.05,
    });

    addStationRing(2.3, -2.15, 0xef4444);
    stations.push({
      id: 'shop-fuel',
      kind: 'fuel_can',
      label: 'Buy Fuel Jerrycan',
      sublabel: '15 Coins · Carry back to refill truck',
      x: ox + 2.3,
      z: oz - 2.15,
      radius: 1.95,
    });

    addStationRing(3.6, 3.25, 0x38bdf8);
    stations.push({
      id: 'shop-rest',
      kind: 'rest',
      label: 'Take a Short Rest',
      sublabel: 'Free · Restore +38% Energy & Warmth',
      x: ox + 3.6,
      z: oz + 3.25,
      radius: 1.95,
    });
  }

  return {
    group,
    stations,
    obstacles,
    zones,
    spawnX: ox,
    spawnZ: oz + halfD - 3.35,
    halfW: halfW - 0.55,
    halfD: halfD - 0.55,
    wallH,
    markerRings,
    fanPivot,
    steamPuffs,
    flameMeshes,
    disposables: {
      textures: trackedTextures,
    },
  };
}

export function disposeBuildingInteriorRig(rig: BuildingInteriorRig): void {
  for (const tex of rig.disposables.textures) {
    tex.dispose();
  }
}

export function animateBuildingInteriorRig(rig: BuildingInteriorRig, nowSec: number, dt: number): void {
  if (rig.fanPivot) {
    rig.fanPivot.rotation.y += dt * 3.1;
  }
  for (let i = 0; i < rig.steamPuffs.length; i++) {
    const p = rig.steamPuffs[i];
    const baseY = Number(p.userData.baseY ?? p.position.y);
    const phase = Number(p.userData.phase ?? 0);
    const cyc = (nowSec * 0.75 + phase) % 1;
    p.position.y = baseY + cyc * 0.72;
    const sc = 0.65 + cyc * 0.95;
    p.scale.set(sc, sc, sc);
    const mat = p.material as THREE.MeshBasicMaterial;
    mat.opacity = Math.sin(cyc * Math.PI) * 0.45;
  }
  for (let i = 0; i < rig.flameMeshes.length; i++) {
    const f = rig.flameMeshes[i];
    const s = 0.88 + Math.sin(nowSec * 14 + i * 2.3) * 0.16;
    f.scale.set(s, 0.9 + Math.cos(nowSec * 17 + i) * 0.18, s);
  }
  for (let i = 0; i < rig.markerRings.length; i++) {
    const r = rig.markerRings[i];
    const pulse = 0.96 + Math.sin(nowSec * 2.6 + i * 0.9) * 0.05;
    r.scale.set(pulse, pulse, 1);
  }
}

export function resolveInteriorObstacles(
  x: number,
  z: number,
  radius: number,
  obstacles: InteriorObstacleBox[],
): { x: number; z: number } {
  let rx = x;
  let rz = z;
  for (let i = 0; i < obstacles.length; i++) {
    const o = obstacles[i];
    const cx = Math.max(o.minX, Math.min(o.maxX, rx));
    const cz = Math.max(o.minZ, Math.min(o.maxZ, rz));
    const dx = rx - cx;
    const dz = rz - cz;
    const d2 = dx * dx + dz * dz;
    if (d2 < radius * radius) {
      if (d2 > 1e-6) {
        const d = Math.sqrt(d2);
        const push = radius - d;
        rx += (dx / d) * push;
        rz += (dz / d) * push;
      } else {
        // Inside box center: push out via nearest face
        const dL = Math.abs(rx - o.minX);
        const dR = Math.abs(o.maxX - rx);
        const dB = Math.abs(rz - o.minZ);
        const dF = Math.abs(o.maxZ - rz);
        const m = Math.min(dL, dR, dB, dF);
        if (m === dL) rx = o.minX - radius;
        else if (m === dR) rx = o.maxX + radius;
        else if (m === dB) rz = o.minZ - radius;
        else rz = o.maxZ + radius;
      }
    }
  }
  return { x: rx, z: rz };
}
