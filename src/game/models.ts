import * as THREE from 'three';
import { getSeasonalWardrobeSpec, VillagerSpec } from './interactions';
import { WorldSignpostSpec } from './openWorld';
import { CarSkinSpec } from './skins';
import { BuildingSpec } from './townLayout';
import {
  CargoKind,
  DitchRescueSite,
  GadgetId,
  LandmarkKind,
  RampSpec,
  ShortcutZone,
  TownVisualStyle,
  UpgradeLevels,
  WaterPondSpec,
  WeatherId,
} from './types';

export interface TruckMeshRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  doorPivot: THREE.Group;
  contactShadow: THREE.Mesh;
  beaconGroup: THREE.Group;
  bladeGroup: THREE.Group;
  bladeMain: THREE.Mesh;
  wingLeft: THREE.Mesh;
  wingRight: THREE.Mesh;
  bladeDeflector: THREE.Mesh;
  bladeStrobes: THREE.Mesh[];
  wingTrimMat: THREE.MeshStandardMaterial;
  frontLeftPivot: THREE.Group;
  frontRightPivot: THREE.Group;
  wheelGroups: THREE.Group[];
  tireChainGroups: THREE.Group[];
  wheelMeshes: THREE.Mesh[];
  exhaustLeft: THREE.Mesh;
  blowerScoop: THREE.Group;
  boostTanksGroup: THREE.Group;
  gadgetSaltGroup: THREE.Group;
  saltSpinner: THREE.Mesh;
  gadgetMagnetGroup: THREE.Group;
  magnetOrbitCoil: THREE.Group;
  magnetAuraRing: THREE.Mesh;
  gadgetBlowerGroup: THREE.Group;
  blowerTurbines: THREE.Mesh[];
  cabMat: THREE.MeshStandardMaterial;
  hopperMat: THREE.MeshStandardMaterial;
  bladeMat: THREE.MeshStandardMaterial;
  beaconMat: THREE.MeshStandardMaterial;
  beamGroup: THREE.Group;
  fogLampGroup: THREE.Group;
  baseCabColor: THREE.Color;
  cargoGroceries: THREE.Group;
  cargoFirewood: THREE.Group;
  cargoParcel: THREE.Group;
  cargoPassenger: THREE.Group;
}

interface TruckDetailTextures {
  paintBump: THREE.CanvasTexture | null;
  hopperMap: THREE.CanvasTexture | null;
  hopperBump: THREE.CanvasTexture | null;
  tireMap: THREE.CanvasTexture | null;
  tireBump: THREE.CanvasTexture | null;
  bladeBump: THREE.CanvasTexture | null;
  chevronMap: THREE.CanvasTexture | null;
  plateMap: THREE.CanvasTexture | null;
}

let cachedTruckTextures: TruckDetailTextures | null = null;
let cachedBeamTexture: THREE.CanvasTexture | null = null;

function getVolumetricBeamTexture(): THREE.CanvasTexture | null {
  if (cachedBeamTexture) return cachedBeamTexture;
  if (typeof document === 'undefined') return null;

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // V=1 at top of canvas (y=0) corresponds to the bright Fresnel lens neck;
    // V=0 at bottom (y=256) fades smoothly to zero for soft atmospheric dissipation.
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0.0, 'rgba(255, 250, 224, 0.96)');
    grad.addColorStop(0.14, 'rgba(255, 244, 194, 0.62)');
    grad.addColorStop(0.45, 'rgba(254, 232, 150, 0.22)');
    grad.addColorStop(0.78, 'rgba(254, 226, 130, 0.05)');
    grad.addColorStop(1.0, 'rgba(254, 226, 130, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedBeamTexture = tex;
  return tex;
}

function getTruckDetailTextures(): TruckDetailTextures {
  if (cachedTruckTextures) return cachedTruckTextures;
  if (typeof document === 'undefined') {
    cachedTruckTextures = {
      paintBump: null,
      hopperMap: null,
      hopperBump: null,
      tireMap: null,
      tireBump: null,
      bladeBump: null,
      chevronMap: null,
      plateMap: null,
    };
    return cachedTruckTextures;
  }

  // 1. Metallic Brushed Paint Bump (micro grain + panel seams + rivets)
  const paintCanvas = document.createElement('canvas');
  paintCanvas.width = 256;
  paintCanvas.height = 256;
  const pCtx = paintCanvas.getContext('2d');
  if (pCtx) {
    pCtx.fillStyle = '#808080';
    pCtx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const shade = 118 + Math.floor(Math.random() * 24);
      pCtx.fillStyle = `rgb(${shade},${shade},${shade})`;
      pCtx.fillRect(Math.random() * 256, Math.random() * 256, 3, 1);
    }
    // Panel seam lines & rivets
    pCtx.fillStyle = '#525252';
    pCtx.fillRect(0, 126, 256, 3);
    pCtx.fillRect(126, 0, 3, 256);
    pCtx.fillStyle = '#b8b8b8';
    for (let rx = 14; rx < 256; rx += 28) {
      pCtx.beginPath();
      pCtx.arc(rx, 118, 2.2, 0, Math.PI * 2);
      pCtx.arc(rx, 136, 2.2, 0, Math.PI * 2);
      pCtx.fill();
    }
  }
  const paintBump = new THREE.CanvasTexture(paintCanvas);
  paintBump.wrapS = THREE.RepeatWrapping;
  paintBump.wrapT = THREE.RepeatWrapping;
  paintBump.repeat.set(2, 2);

  // 2. Ribbed Cargo Bed / Hopper Albedo & Bump Texture
  const hopColCanvas = document.createElement('canvas');
  hopColCanvas.width = 256;
  hopColCanvas.height = 256;
  const hcCtx = hopColCanvas.getContext('2d');
  const hopBumpCanvas = document.createElement('canvas');
  hopBumpCanvas.width = 256;
  hopBumpCanvas.height = 256;
  const hbCtx = hopBumpCanvas.getContext('2d');
  if (hcCtx && hbCtx) {
    hcCtx.fillStyle = '#f2f2f2';
    hcCtx.fillRect(0, 0, 256, 256);
    hbCtx.fillStyle = '#888888';
    hbCtx.fillRect(0, 0, 256, 256);
    // Vertical steel ribs / heavy bed planks
    for (let x = 0; x < 256; x += 32) {
      hcCtx.fillStyle = '#c8ced6';
      hcCtx.fillRect(x, 0, 6, 256);
      hcCtx.fillStyle = '#ffffff';
      hcCtx.fillRect(x + 6, 0, 5, 256);
      hbCtx.fillStyle = '#404040';
      hbCtx.fillRect(x, 0, 6, 256);
      hbCtx.fillStyle = '#d0d0d0';
      hbCtx.fillRect(x + 6, 0, 10, 256);
    }
    // Top & bottom welded border channels + rivets
    hcCtx.fillStyle = '#b4bcc6';
    hcCtx.fillRect(0, 0, 256, 16);
    hcCtx.fillRect(0, 236, 256, 20);
    hbCtx.fillStyle = '#b8b8b8';
    hbCtx.fillRect(0, 0, 256, 16);
    hbCtx.fillRect(0, 236, 256, 20);
    for (let rx = 12; rx < 256; rx += 24) {
      hcCtx.fillStyle = '#788290';
      hcCtx.beginPath();
      hcCtx.arc(rx, 8, 2.5, 0, Math.PI * 2);
      hcCtx.arc(rx, 246, 2.5, 0, Math.PI * 2);
      hcCtx.fill();
      hbCtx.fillStyle = '#eeeeee';
      hbCtx.beginPath();
      hbCtx.arc(rx, 8, 2.5, 0, Math.PI * 2);
      hbCtx.arc(rx, 246, 2.5, 0, Math.PI * 2);
      hbCtx.fill();
    }
    // Subtle diamond wear grain
    for (let i = 0; i < 600; i++) {
      hcCtx.fillStyle = 'rgba(80,90,105,0.06)';
      hcCtx.fillRect(Math.random() * 256, Math.random() * 256, 4, 2);
    }
  }
  const hopperMap = new THREE.CanvasTexture(hopColCanvas);
  hopperMap.colorSpace = THREE.SRGBColorSpace;
  hopperMap.wrapS = THREE.RepeatWrapping;
  hopperMap.wrapT = THREE.RepeatWrapping;
  const hopperBump = new THREE.CanvasTexture(hopBumpCanvas);
  hopperBump.wrapS = THREE.RepeatWrapping;
  hopperBump.wrapT = THREE.RepeatWrapping;

  // 3. Heavy Off-Road Snow Tire Chevron Tread Texture
  const tireColCanvas = document.createElement('canvas');
  tireColCanvas.width = 256;
  tireColCanvas.height = 256;
  const tcCtx = tireColCanvas.getContext('2d');
  const tireBumpCanvas = document.createElement('canvas');
  tireBumpCanvas.width = 256;
  tireBumpCanvas.height = 256;
  const tbCtx = tireBumpCanvas.getContext('2d');
  if (tcCtx && tbCtx) {
    tcCtx.fillStyle = '#15191f';
    tcCtx.fillRect(0, 0, 256, 256);
    tbCtx.fillStyle = '#242424';
    tbCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 32) {
      // Left & right staggered chevron lugs
      tcCtx.fillStyle = '#2b323c';
      tbCtx.fillStyle = '#e6e6e6';
      tcCtx.beginPath();
      tcCtx.moveTo(16, y + 4);
      tcCtx.lineTo(122, y + 16);
      tcCtx.lineTo(122, y + 26);
      tcCtx.lineTo(16, y + 14);
      tcCtx.closePath();
      tcCtx.fill();
      tbCtx.beginPath();
      tbCtx.moveTo(16, y + 4);
      tbCtx.lineTo(122, y + 16);
      tbCtx.lineTo(122, y + 26);
      tbCtx.lineTo(16, y + 14);
      tbCtx.closePath();
      tbCtx.fill();

      tcCtx.beginPath();
      tcCtx.moveTo(240, y + 18);
      tcCtx.lineTo(134, y + 6);
      tcCtx.lineTo(134, y + 16);
      tcCtx.lineTo(240, y + 28);
      tcCtx.closePath();
      tcCtx.fill();
      tbCtx.beginPath();
      tbCtx.moveTo(240, y + 18);
      tbCtx.lineTo(134, y + 6);
      tbCtx.lineTo(134, y + 16);
      tbCtx.lineTo(240, y + 28);
      tbCtx.closePath();
      tbCtx.fill();
    }
  }
  const tireMap = new THREE.CanvasTexture(tireColCanvas);
  tireMap.colorSpace = THREE.SRGBColorSpace;
  tireMap.wrapS = THREE.RepeatWrapping;
  tireMap.wrapT = THREE.RepeatWrapping;
  tireMap.repeat.set(1, 3);
  const tireBump = new THREE.CanvasTexture(tireBumpCanvas);
  tireBump.wrapS = THREE.RepeatWrapping;
  tireBump.wrapT = THREE.RepeatWrapping;
  tireBump.repeat.set(1, 3);

  // 4. Steel Plow Blade Wear & Rib Bump
  const bladeCanvas = document.createElement('canvas');
  bladeCanvas.width = 256;
  bladeCanvas.height = 128;
  const blCtx = bladeCanvas.getContext('2d');
  if (blCtx) {
    blCtx.fillStyle = '#808080';
    blCtx.fillRect(0, 0, 256, 128);
    for (let x = 24; x < 256; x += 48) {
      blCtx.fillStyle = '#bdbdbd';
      blCtx.fillRect(x, 0, 5, 128);
    }
    for (let i = 0; i < 400; i++) {
      blCtx.fillStyle = i % 2 === 0 ? '#686868' : '#9c9c9c';
      blCtx.fillRect(Math.random() * 256, Math.random() * 128, 12, 1.5);
    }
  }
  const bladeBump = new THREE.CanvasTexture(bladeCanvas);
  bladeBump.wrapS = THREE.RepeatWrapping;
  bladeBump.wrapT = THREE.RepeatWrapping;

  // 5. Hazard Diagonal Chevron Strip (Tailgate & Rear Bumper)
  const chevCanvas = document.createElement('canvas');
  chevCanvas.width = 512;
  chevCanvas.height = 128;
  const chCtx = chevCanvas.getContext('2d');
  if (chCtx) {
    chCtx.fillStyle = '#f59e0b';
    chCtx.fillRect(0, 0, 512, 128);
    chCtx.fillStyle = '#18202c';
    for (let x = -128; x < 640; x += 64) {
      chCtx.beginPath();
      chCtx.moveTo(x, 128);
      chCtx.lineTo(x + 32, 128);
      chCtx.lineTo(x + 96, 0);
      chCtx.lineTo(x + 64, 0);
      chCtx.closePath();
      chCtx.fill();
    }
  }
  const chevronMap = new THREE.CanvasTexture(chevCanvas);
  chevronMap.colorSpace = THREE.SRGBColorSpace;
  chevronMap.wrapS = THREE.RepeatWrapping;
  chevronMap.wrapT = THREE.ClampToEdgeWrapping;

  // 6. Crisp Rear License Plate ("FROST-01")
  const plateCanvas = document.createElement('canvas');
  plateCanvas.width = 256;
  plateCanvas.height = 128;
  const plCtx = plateCanvas.getContext('2d');
  if (plCtx) {
    plCtx.fillStyle = '#f8fafc';
    plCtx.fillRect(0, 0, 256, 128);
    plCtx.strokeStyle = '#1e3a8a';
    plCtx.lineWidth = 10;
    plCtx.strokeRect(8, 8, 240, 112);
    plCtx.fillStyle = '#0284c7';
    plCtx.fillRect(14, 14, 228, 24);
    plCtx.fillStyle = '#ffffff';
    plCtx.font = 'bold 16px sans-serif';
    plCtx.textAlign = 'center';
    plCtx.fillText('FROSTPINE RIDGE', 128, 31);
    plCtx.fillStyle = '#0f172a';
    plCtx.font = 'bold 42px monospace';
    plCtx.fillText('PLOW-01', 128, 92);
  }
  const plateMap = new THREE.CanvasTexture(plateCanvas);
  plateMap.colorSpace = THREE.SRGBColorSpace;

  cachedTruckTextures = {
    paintBump,
    hopperMap,
    hopperBump,
    tireMap,
    tireBump,
    bladeBump,
    chevronMap,
    plateMap,
  };
  return cachedTruckTextures;
}

export function createSnowplowTruck(
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
): TruckMeshRig {
  const tex = getTruckDetailTextures();
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Soft contact shadow grounded at y = 0.03
  const shadowGeo = new THREE.CircleGeometry(2.45, 24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: contactShadowTex,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.03;
  contactShadow.scale.set(1.04, 1, 1.38);
  root.add(contactShadow);

  // Textured Materials with clear roughness/metalness contrast
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x202832,
    roughness: 0.52,
    metalness: 0.68,
    bumpMap: tex.paintBump ?? undefined,
    bumpScale: 0.012,
  });
  const trimSteelMat = new THREE.MeshStandardMaterial({
    color: 0x2c3644,
    roughness: 0.42,
    metalness: 0.72,
  });
  const baseCabColor = new THREE.Color(0xd94436);
  const cabMat = new THREE.MeshStandardMaterial({
    color: baseCabColor.clone(),
    roughness: 0.28,
    metalness: 0.22,
    bumpMap: tex.paintBump ?? undefined,
    bumpScale: 0.016,
  });
  const hopperMat = new THREE.MeshStandardMaterial({
    color: 0xe6dac3,
    map: tex.hopperMap ?? undefined,
    bumpMap: tex.hopperBump ?? undefined,
    bumpScale: 0.028,
    roughness: 0.58,
    metalness: 0.16,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x162b40,
    roughness: 0.08,
    metalness: 0.62,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.16,
    metalness: 0.92,
  });
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x181c22,
    map: tex.tireMap ?? undefined,
    bumpMap: tex.tireBump ?? undefined,
    bumpScale: 0.036,
    roughness: 0.88,
    metalness: 0.06,
  });
  const mudflapMat = new THREE.MeshStandardMaterial({
    color: 0x14181f,
    roughness: 0.92,
    metalness: 0.05,
  });
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xf4a62a,
    bumpMap: tex.bladeBump ?? undefined,
    bumpScale: 0.022,
    roughness: 0.34,
    metalness: 0.54,
  });
  const wingTrimMat = new THREE.MeshStandardMaterial({
    color: 0xe8b948,
    roughness: 0.25,
    metalness: 0.75,
  });
  const chevronMat = new THREE.MeshStandardMaterial({
    map: tex.chevronMap ?? undefined,
    color: 0xffffff,
    roughness: 0.42,
    metalness: 0.22,
  });
  const plateMat = new THREE.MeshStandardMaterial({
    map: tex.plateMap ?? undefined,
    color: 0xffffff,
    roughness: 0.32,
    metalness: 0.25,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfff6d6,
    emissive: 0xffe48f,
    emissiveIntensity: 1.65,
    roughness: 0.16,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xff3b30,
    emissive: 0xe11d48,
    emissiveIntensity: 1.45,
    roughness: 0.22,
  });
  const amberSignalMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.0,
    roughness: 0.25,
  });
  const reverseLightMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xffa726,
    emissive: 0xff9800,
    emissiveIntensity: 2.0,
    roughness: 0.15,
  });

  // 1. Heavy Steel Chassis Frame + Underbody Saddle Fuel Tanks + Chrome Side Step Running Boards
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.26, 3.26), chassisMat);
  chassis.position.set(0, 0.44, -0.06);
  chassis.castShadow = castShadows;
  chassis.receiveShadow = true;
  bodyGroup.add(chassis);

  for (const sx of [-0.72, 0.72]) {
    // Cylindrical saddle fuel tank tucked below doors
    const fuelTank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.72, 12), trimSteelMat);
    fuelTank.rotation.x = Math.PI / 2;
    fuelTank.position.set(sx, 0.38, 0.05);
    bodyGroup.add(fuelTank);

    // Chrome side running board step bar
    const stepBar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 1.05), chromeMat);
    stepBar.position.set(sx + Math.sign(sx) * 0.14, 0.42, 0.18);
    bodyGroup.add(stepBar);
  }

  // 2. Sculpted Cab Silhouette + Flared Wheel Arches + Hood Louvers + Twin Mirrors
  const cabShape = new THREE.Shape();
  cabShape.moveTo(-0.35, 0);
  cabShape.lineTo(1.22, 0);
  cabShape.lineTo(1.22, 0.62);
  cabShape.lineTo(0.74, 0.76);
  cabShape.lineTo(0.45, 1.32);
  cabShape.lineTo(-0.35, 1.32);
  cabShape.closePath();

  const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
    depth: 1.52,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  cabGeo.rotateY(-Math.PI / 2);
  cabGeo.translate(0.76, 0.56, 0.15);
  const cabMesh = new THREE.Mesh(cabGeo, cabMat);
  cabMesh.castShadow = castShadows;
  cabMesh.receiveShadow = true;
  bodyGroup.add(cabMesh);

  // Hood intake louver ribs & twin windshield wipers
  const hoodVent = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.32), trimSteelMat);
  hoodVent.position.set(0, 1.24, 1.02);
  bodyGroup.add(hoodVent);
  for (const wx of [-0.3, 0.3]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.03), mudflapMat);
    wiper.position.set(wx, 1.34, 0.85);
    wiper.rotation.z = 0.24;
    bodyGroup.add(wiper);
  }

  // Front Windshield, Side Windows & Recessed Rear Cab Window (featured prominently in 2nd POV!)
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.46, 0.12), glassMat);
  windshield.position.set(0, 1.48, 0.74);
  windshield.rotation.x = -0.34;
  bodyGroup.add(windshield);

  const sideWindows = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.4, 0.62), glassMat);
  sideWindows.position.set(0, 1.48, 0.24);
  bodyGroup.add(sideWindows);

  // Rear cab window + rubber bezel + steel center slider bar
  const rearWinBezel = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.46, 0.08), mudflapMat);
  rearWinBezel.position.set(0, 1.5, -0.25);
  const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.36, 0.1), glassMat);
  rearWindow.position.set(0, 1.5, -0.26);
  const rearWinMullion = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.11), trimSteelMat);
  rearWinMullion.position.set(0, 1.5, -0.26);
  bodyGroup.add(rearWinBezel, rearWindow, rearWinMullion);

  // Steel Headache Rack behind rear cab window + Twin Rear Work Floodlights
  const headacheRack = new THREE.Group();
  headacheRack.position.set(0, 1.35, -0.34);
  for (const rx of [-0.66, 0.66]) {
    const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.72, 8), trimSteelMat);
    upright.position.set(rx, 0.26, 0);
    headacheRack.add(upright);
  }
  const topRackBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.06), trimSteelMat);
  topRackBar.position.set(0, 0.6, 0);
  headacheRack.add(topRackBar);
  for (const ry of [0.28, 0.44]) {
    const meshBar = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.03, 0.03), trimSteelMat);
    meshBar.position.set(0, ry, 0);
    headacheRack.add(meshBar);
  }
  for (const fx of [-0.48, 0.48]) {
    const workPod = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.08), trimSteelMat);
    workPod.position.set(fx, 0.66, -0.02);
    const workLens = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.03), reverseLightMat);
    workLens.position.set(fx, 0.66, -0.06);
    headacheRack.add(workPod, workLens);
  }
  bodyGroup.add(headacheRack);

  // Driver-side hinged cab door (+X flank) + Passenger mirror (-X flank)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(0.82, 0.64, 0.58);
  const doorLower = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.64, 0.74), cabMat);
  doorLower.position.set(0, 0.34, -0.37);
  doorLower.castShadow = castShadows;
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.46, 0.68), cabMat);
  doorFrame.position.set(0, 0.88, -0.36);
  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.34, 0.54), glassMat);
  doorGlass.position.set(0, 0.88, -0.36);
  const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.18), chromeMat);
  doorHandle.position.set(0.05, 0.56, -0.58);
  const sideMirrorL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.08), chromeMat);
  sideMirrorL.position.set(0.14, 0.78, -0.08);
  const mirrorArmL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), trimSteelMat);
  mirrorArmL.position.set(0.06, 0.78, -0.08);
  doorPivot.add(doorLower, doorFrame, doorGlass, doorHandle, sideMirrorL, mirrorArmL);
  bodyGroup.add(doorPivot);

  // Right-side matching mirror + handle
  const rightHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.18), chromeMat);
  rightHandle.position.set(-0.87, 1.2, 0.0);
  const sideMirrorR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.08), chromeMat);
  sideMirrorR.position.set(-0.96, 1.42, 0.5);
  const mirrorArmR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), trimSteelMat);
  mirrorArmR.position.set(-0.86, 1.42, 0.5);
  bodyGroup.add(rightHandle, sideMirrorR, mirrorArmR);

  // Flared Wheel Arches (Fender Flares on all 4 corners)
  for (const fx of [-0.84, 0.84]) {
    for (const fz of [0.92, -0.98]) {
      const flare = new THREE.Mesh(
        new THREE.TorusGeometry(0.49, 0.075, 6, 12, Math.PI),
        trimSteelMat,
      );
      flare.rotation.y = Math.PI / 2;
      flare.position.set(fx, 0.44, fz);
      bodyGroup.add(flare);
    }
  }

  // 3. Roof Safari Rack + Quad Off-Road Spotlights + CB Whip Antenna
  const roofRack = new THREE.Group();
  roofRack.position.set(0, 1.94, 0.14);
  for (const rx of [-0.58, 0.58]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.76), trimSteelMat);
    rail.position.set(rx, 0.04, 0);
    roofRack.add(rail);
  }
  for (const rz of [-0.34, 0.34]) {
    const cross = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.06), trimSteelMat);
    cross.position.set(0, 0.04, rz);
    roofRack.add(cross);
  }
  // 4 Forward Roof Spotlights
  for (const sx of [-0.42, -0.15, 0.15, 0.42]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.1, 10), trimSteelMat);
    pod.rotation.x = Math.PI / 2;
    pod.position.set(sx, 0.1, 0.36);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 10), headlightMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx, 0.1, 0.415);
    roofRack.add(pod, lens);
  }
  // Whip Radio Antenna on rear-left cab roof
  const antennaMast = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.76, 6), chromeMat);
  antennaMast.position.set(0.62, 0.38, -0.34);
  antennaMast.rotation.x = -0.14;
  const antennaTip = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), taillightMat);
  antennaTip.position.set(0.62, 0.76, -0.39);
  roofRack.add(antennaMast, antennaTip);
  bodyGroup.add(roofRack);

  // 4. Recessed Open-Top Cargo Hopper Bed + Tie Rails + Detailed Tailgate & Rear Bumper (Hero 2nd POV Rear!)
  const bedGroup = new THREE.Group();
  bedGroup.position.set(0, 0.58, -0.98);
  bodyGroup.add(bedGroup);

  // Bed floor deck
  const bedFloor = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 1.44), hopperMat);
  bedFloor.position.set(0, 0.06, 0);
  bedFloor.receiveShadow = true;
  bedGroup.add(bedFloor);

  // Left, Right & Front recessed cargo bed walls (with vertical steel stake ribs + top chrome bed rails)
  for (const sx of [-0.74, 0.74]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.66, 1.44), hopperMat);
    sideWall.position.set(sx, 0.38, 0);
    sideWall.castShadow = castShadows;
    sideWall.receiveShadow = true;
    bedGroup.add(sideWall);

    // Top chrome tie-down bed rail
    const tieRail = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.32, 8), chromeMat);
    tieRail.rotation.x = Math.PI / 2;
    tieRail.position.set(sx, 0.76, 0);
    bedGroup.add(tieRail);

    // Side structural vertical ribs along bed outer flank
    for (const rz of [-0.46, 0, 0.46]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.62, 0.08), trimSteelMat);
      rib.position.set(sx + Math.sign(sx) * 0.065, 0.38, rz);
      bedGroup.add(rib);
    }
  }

  // Front bulkhead
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.66, 0.12), hopperMat);
  frontWall.position.set(0, 0.38, 0.66);
  frontWall.castShadow = castShadows;
  bedGroup.add(frontWall);

  // 4 Corner Steel Stake Posts
  for (const cx of [-0.76, 0.76]) {
    for (const cz of [-0.68, 0.68]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.74, 0.11), trimSteelMat);
      post.position.set(cx, 0.4, cz);
      bedGroup.add(post);
    }
  }

  // Hero Rear Tailgate (facing camera directly in 2nd POV Chase!)
  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.64, 0.11), hopperMat);
  tailgate.position.set(0, 0.38, -0.68);
  tailgate.castShadow = castShadows;
  tailgate.receiveShadow = true;
  bedGroup.add(tailgate);

  // Top chrome tailgate trim cap + recessed center chrome latch handle
  const tgCap = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.06, 0.13), chromeMat);
  tgCap.position.set(0, 0.71, -0.68);
  const tgLatch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.04), chromeMat);
  tgLatch.position.set(0, 0.56, -0.74);
  // Recessed tailgate frame molding bars
  const tgBarTop = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.05, 0.03), trimSteelMat);
  tgBarTop.position.set(0, 0.48, -0.74);
  bedGroup.add(tgCap, tgLatch, tgBarTop);

  // Hazard Caution Chevron Strip across lower tailgate + FROST-01 License Plate
  const chevronPlate = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.14, 0.03), chevronMat);
  chevronPlate.position.set(0, 0.16, -0.74);
  const plateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.21, 0.03), trimSteelMat);
  plateFrame.position.set(0, 0.34, -0.74);
  const licensePlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.17, 0.035), plateMat);
  licensePlate.position.set(0, 0.34, -0.745);
  bedGroup.add(chevronPlate, plateFrame, licensePlate);

  // Heavy Steel Rear Step Bumper + Tow Hitch + Red Recovery Shackle + Dual Rubber Mudflaps
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.16, 0.22), trimSteelMat);
  rearBumper.position.set(0, 0.36, -1.74);
  rearBumper.castShadow = castShadows;
  const bumperStep = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.16), chromeMat);
  bumperStep.position.set(0, 0.44, -1.78);
  const towHitch = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), chassisMat);
  towHitch.position.set(0, 0.28, -1.84);
  const towShackle = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.025, 8, 12), taillightMat);
  towShackle.position.set(0, 0.24, -1.94);
  bodyGroup.add(rearBumper, bumperStep, towHitch, towShackle);

  for (const mx of [-0.74, 0.74]) {
    const mudflap = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.05), mudflapMat);
    mudflap.position.set(mx, 0.23, -1.66);
    mudflap.rotation.x = -0.14;
    const flapReflector = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.02), amberSignalMat);
    flapReflector.position.set(mx, 0.16, -1.69);
    bodyGroup.add(mudflap, flapReflector);
  }

  // Salt load mound seated cleanly inside the open cargo bed
  const saltMound = new THREE.Mesh(
    new THREE.ConeGeometry(0.62, 0.38, 7),
    new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.92, metalness: 0.0 }),
  );
  saltMound.position.set(0, 1.06, -0.98);
  saltMound.scale.set(1.02, 0.95, 1.02);
  bodyGroup.add(saltMound);

  // 5. Chrome Exhaust Stacks with Perforated Heat Shields (Twin stack + Hood Supercharger unlocked via Engine upgrades)
  const makeExhaustStack = (exX: number) => {
    const stackGroup = new THREE.Group();
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.076, 1.18, 10), chromeMat);
    pipe.castShadow = castShadows;
    const tipCurve = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.18, 10), chromeMat);
    tipCurve.position.set(0, 0.62, -0.05);
    tipCurve.rotation.x = -0.38;
    const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.65, 10, 1, true), trimSteelMat);
    heatShield.position.y = -0.06;
    stackGroup.add(pipe, tipCurve, heatShield);
    stackGroup.position.set(exX, 1.44, -0.25);
    return stackGroup;
  };
  const exhaustRight = makeExhaustStack(-0.75);
  bodyGroup.add(exhaustRight);

  const exhaustLeft = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.08, 1.18, 10), chromeMat);
  exhaustLeft.position.set(0.75, 1.44, -0.25);
  exhaustLeft.castShadow = castShadows;
  exhaustLeft.visible = false;
  bodyGroup.add(exhaustLeft);

  // Supercharger hood scoop (Engine lvl 2+)
  const blowerScoop = new THREE.Group();
  blowerScoop.position.set(0, 1.26, 1.04);
  const scoopBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.42), chromeMat);
  const scoopIntakeMat = new THREE.MeshStandardMaterial({
    color: 0xff5722,
    emissive: 0xe64a19,
    emissiveIntensity: 0.7,
    roughness: 0.35,
  });
  const scoopValves = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.1, 0.1), scoopIntakeMat);
  scoopValves.position.set(0, 0.05, 0.21);
  blowerScoop.add(scoopBase, scoopValves);
  blowerScoop.visible = false;
  bodyGroup.add(blowerScoop);

  // Dual Cocoa/Nitro Boost Canisters along hopper sides (Boost lvl 1+)
  const boostTanksGroup = new THREE.Group();
  const boostBodyMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.25,
    metalness: 0.7,
  });
  const boostGlowMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  for (const sx of [-0.91, 0.91]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.92, 12), boostBodyMat);
    tank.rotation.x = Math.PI / 2;
    tank.position.set(sx, 0.92, -0.96);
    tank.castShadow = castShadows;
    const strapA = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.02, 6, 12), chromeMat);
    strapA.position.set(sx, 0.92, -0.72);
    const strapB = strapA.clone();
    strapB.position.z = -1.2;
    const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 10), boostGlowMat);
    nozzle.rotation.x = -Math.PI / 2;
    nozzle.position.set(sx, 0.92, -1.52);
    boostTanksGroup.add(tank, strapA, strapB, nozzle);
  }
  boostTanksGroup.visible = false;
  bodyGroup.add(boostTanksGroup);

  // Detailed Slatted Front Radiator Grille + Front Steel Bumper + Red Tow Hooks
  const grilleHousing = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.42, 0.1), trimSteelMat);
  grilleHousing.position.set(0, 0.88, 1.4);
  bodyGroup.add(grilleHousing);
  for (let gx = -0.38; gx <= 0.38; gx += 0.19) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.04), chromeMat);
    slat.position.set(gx, 0.88, 1.45);
    bodyGroup.add(slat);
  }
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.16, 0.2), trimSteelMat);
  frontBumper.position.set(0, 0.52, 1.46);
  bodyGroup.add(frontBumper);
  for (const thx of [-0.52, 0.52]) {
    const towHook = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.022, 6, 10), taillightMat);
    towHook.position.set(thx, 0.5, 1.58);
    const hitchBracket = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.16), trimSteelMat);
    hitchBracket.position.set(thx * 0.72, 0.44, 1.59);
    bodyGroup.add(towHook, hitchBracket);
  }
  const hitchCrossbar = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.1, 0.1), trimSteelMat);
  hitchCrossbar.position.set(0, 0.36, 1.64);
  bodyGroup.add(hitchCrossbar);

  // 6. Headlights, Multi-Lens Tail Light Clusters & Night Headlight Cones
  const beamGroup = new THREE.Group();
  const beamGeo = new THREE.ConeGeometry(1.4, 6.2, 12, 1, true);
  beamGeo.rotateX(-Math.PI / 2);
  beamGeo.translate(0, 0, 3.1);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xffe8a3,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  for (const sx of [-0.62, 0.62]) {
    const hlBezel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.08), chromeMat);
    hlBezel.position.set(sx, 0.9, 1.41);
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.1, 12), headlightMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(sx, 0.9, 1.42);
    bodyGroup.add(hlBezel, hl);

    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(sx, 0.72, 1.45);
    beamGroup.add(beam);

    // Multi-lens tail light housing (brake red + amber turn + white reverse)
    const tlX = Math.sign(sx) * 0.74;
    const tlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.08), trimSteelMat);
    tlHousing.position.set(tlX, 0.88, -1.7);
    const tlBrake = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.13, 0.04), taillightMat);
    tlBrake.position.set(tlX, 0.96, -1.735);
    const tlAmber = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.07, 0.04), amberSignalMat);
    tlAmber.position.set(tlX, 0.86, -1.735);
    const tlRev = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.04), reverseLightMat);
    tlRev.position.set(tlX, 0.79, -1.735);
    bodyGroup.add(tlHousing, tlBrake, tlAmber, tlRev);
  }
  beamGroup.visible = false;
  bodyGroup.add(beamGroup);

  // Twin Amber Bumper Fog Lamps (Regional Trust >= 45%)
  const fogLampGroup = new THREE.Group();
  const fogLensMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.9,
    roughness: 0.2,
  });
  const fogBeamMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const fogBeamGeo = new THREE.ConeGeometry(1.15, 4.4, 10, 1, true);
  fogBeamGeo.rotateX(-Math.PI / 2);
  fogBeamGeo.translate(0, 0, 2.2);
  for (const sx of [-0.34, 0.34]) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.1), trimSteelMat);
    housing.position.set(sx, 0.56, 1.49);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 10), fogLensMat);
    lens.rotation.x = Math.PI / 2;
    lens.position.set(sx, 0.56, 1.53);
    const fBeam = new THREE.Mesh(fogBeamGeo, fogBeamMat);
    fBeam.position.set(sx, 0.48, 1.54);
    fogLampGroup.add(housing, lens, fBeam);
  }
  fogLampGroup.visible = false;
  bodyGroup.add(fogLampGroup);

  // 7. Rotating Roof Amber Beacon Lightbar
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 2.04, 0.14);
  const beaconBar = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.09, 0.24), chassisMat);
  beaconGroup.add(beaconBar);
  const beaconDomeL = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.16, 12), beaconMat);
  beaconDomeL.position.set(-0.3, 0.11, 0);
  const beaconDomeR = beaconDomeL.clone();
  beaconDomeR.position.set(0.3, 0.11, 0);
  const beaconCenter = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.14), reverseLightMat);
  beaconCenter.position.set(0, 0.09, 0);
  beaconGroup.add(beaconDomeL, beaconDomeR, beaconCenter);
  bodyGroup.add(beaconGroup);

  // 8. Detailed Off-Road Wheels: Chunky Tread Lugs, Sidewall Stencil, 6-Spoke Alloy Rim, Beadlock & Lugs
  const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.36, 20);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimBarrelGeo = new THREE.CylinderGeometry(0.265, 0.265, 0.375, 16);
  rimBarrelGeo.rotateZ(Math.PI / 2);
  const beadRingGeo = new THREE.TorusGeometry(0.258, 0.022, 6, 16);
  beadRingGeo.rotateY(Math.PI / 2);
  const hubCapGeo = new THREE.CylinderGeometry(0.095, 0.095, 0.42, 10);
  hubCapGeo.rotateZ(Math.PI / 2);
  const lugBoltGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.41, 6);
  lugBoltGeo.rotateZ(Math.PI / 2);
  const treadLugGeo = new THREE.BoxGeometry(0.32, 0.042, 0.085);
  const sidewallDashGeo = new THREE.BoxGeometry(0.375, 0.032, 0.095);
  const chainGeo = new THREE.TorusGeometry(0.44, 0.036, 6, 16);
  chainGeo.rotateY(Math.PI / 2);

  const treadRubberMat = new THREE.MeshStandardMaterial({
    color: 0x222831,
    roughness: 0.9,
    metalness: 0.06,
  });
  const alloyDarkMat = new THREE.MeshStandardMaterial({
    color: 0x2b3442,
    roughness: 0.38,
    metalness: 0.78,
  });
  const sidewallMarkMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ee,
    roughness: 0.65,
    metalness: 0.08,
  });

  const wheelMeshes: THREE.Mesh[] = [];
  const wheelGroups: THREE.Group[] = [];
  const tireChainGroups: THREE.Group[] = [];
  const frontLeftPivot = new THREE.Group();
  const frontRightPivot = new THREE.Group();

  const makeWheel = () => {
    const wGroup = new THREE.Group();
    const tire = new THREE.Mesh(wheelGeo, rubberMat);
    tire.castShadow = castShadows;
    const rimBarrel = new THREE.Mesh(rimBarrelGeo, alloyDarkMat);
    const hubCap = new THREE.Mesh(hubCapGeo, chromeMat);
    // Locking hub dial bar so rotation reads crisply at hub center
    const hubDial = new THREE.Mesh(new THREE.BoxGeometry(0.435, 0.035, 0.13), taillightMat);
    wGroup.add(tire, rimBarrel, hubCap, hubDial);

    // Bead-lock rim rings on both outer & inner faces
    for (const bx of [-0.175, 0.175]) {
      const bead = new THREE.Mesh(beadRingGeo, chromeMat);
      bead.position.x = bx;
      wGroup.add(bead);
    }

    // 12 Raised Off-Road Tread Lugs around circumference (visibly roll in Chase & Iso POVs)
    for (let t = 0; t < 12; t++) {
      const ang = (t / 12) * Math.PI * 2;
      const lug = new THREE.Mesh(treadLugGeo, treadRubberMat);
      lug.position.set(
        t % 2 === 0 ? 0.02 : -0.02,
        Math.cos(ang) * 0.422,
        Math.sin(ang) * 0.422,
      );
      lug.rotation.x = -ang;
      wGroup.add(lug);
    }

    // 4 High-Contrast Tire Sidewall Trim Dashes (BFG-style rotation cue from side/iso)
    for (let d = 0; d < 4; d++) {
      const ang = (d / 4) * Math.PI * 2 + 0.25;
      const dash = new THREE.Mesh(sidewallDashGeo, sidewallMarkMat);
      dash.position.set(0, Math.cos(ang) * 0.34, Math.sin(ang) * 0.34);
      dash.rotation.x = -ang;
      wGroup.add(dash);
    }

    // 6-Spoke Alloy Rim Ribs + 6 Lug Bolts + 1 Accent Spoke Tag
    for (let s = 0; s < 6; s++) {
      const ang = (s / 6) * Math.PI * 2;
      const spokeMat = s === 0 ? wingTrimMat : chromeMat;
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.395, 0.052, 0.23), spokeMat);
      spoke.rotation.x = ang;
      spoke.position.set(0, Math.sin(ang) * 0.125, Math.cos(ang) * 0.125);
      wGroup.add(spoke);

      const lug = new THREE.Mesh(lugBoltGeo, chromeMat);
      lug.position.set(0, Math.sin(ang + 0.32) * 0.135, Math.cos(ang + 0.32) * 0.135);
      wGroup.add(lug);
    }

    const chains = new THREE.Group();
    for (const cx of [-0.11, 0.11]) {
      const ring = new THREE.Mesh(chainGeo, chromeMat);
      ring.position.x = cx;
      chains.add(ring);
    }
    chains.visible = false;
    wGroup.add(chains);
    wheelMeshes.push(tire);
    wheelGroups.push(wGroup);
    tireChainGroups.push(chains);
    return wGroup;
  };

  frontLeftPivot.position.set(0.86, 0.44, 0.92);
  frontLeftPivot.add(makeWheel());
  frontRightPivot.position.set(-0.86, 0.44, 0.92);
  frontRightPivot.add(makeWheel());

  const rearLeft = makeWheel();
  rearLeft.position.set(0.86, 0.44, -0.98);
  const rearRight = makeWheel();
  rearRight.position.set(-0.86, 0.44, -0.98);

  bodyGroup.add(frontLeftPivot, frontRightPivot, rearLeft, rearRight);

  // 9. Reinforced Curved V-Plow Blade Assembly with Backing Ribs, Piston Arms & Corner Markers
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.22, 1.72);

  // Hydraulic arms + angled cylinder sleeves
  for (const sx of [-0.48, 0.48]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.72), chromeMat);
    arm.position.set(sx, 0.28, -0.22);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 8), trimSteelMat);
    sleeve.rotation.x = Math.PI / 2;
    sleeve.position.set(sx, 0.42, -0.1);
    bladeGroup.add(arm, sleeve);
  }

  // Main curved steel blade via ExtrudeGeometry
  const bladeProfile = new THREE.Shape();
  bladeProfile.moveTo(0, 0);
  bladeProfile.lineTo(0.24, 0);
  bladeProfile.quadraticCurveTo(0.06, 0.42, 0.32, 0.74);
  bladeProfile.lineTo(0.14, 0.78);
  bladeProfile.quadraticCurveTo(-0.12, 0.42, 0, 0);

  const bladeMainGeo = new THREE.ExtrudeGeometry(bladeProfile, {
    depth: 2.9,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.03,
    bevelSegments: 2,
  });
  bladeMainGeo.rotateY(Math.PI / 2);
  bladeMainGeo.translate(-1.45, 0, 0.12);
  const bladeMain = new THREE.Mesh(bladeMainGeo, bladeMat);
  bladeMain.castShadow = castShadows;
  bladeMain.receiveShadow = true;
  bladeGroup.add(bladeMain);

  // Structural rear blade gusset ribs (visible in Chase & Hood POVs)
  for (const rx of [-1.05, -0.35, 0.35, 1.05]) {
    const gusset = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.62, 0.16), trimSteelMat);
    gusset.position.set(rx, 0.38, 0.1);
    bladeGroup.add(gusset);
  }

  // Tall orange blade corner guide rods (helps judge plow edges in Cab/Chase POV)
  for (const mx of [-1.42, 1.42]) {
    const markerStick = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6), taillightMat);
    markerStick.position.set(mx, 0.96, 0.28);
    const markerTip = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), amberSignalMat);
    markerTip.position.set(mx, 1.24, 0.28);
    bladeGroup.add(markerStick, markerTip);
  }

  // Scraper lip along bottom edge
  const scraperLip = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.08, 0.12), mudflapMat);
  scraperLip.position.set(0, 0.04, 0.34);
  bladeGroup.add(scraperLip);

  // Top Snow Deflector Shield (Blade lvl 2+) + LED Blade Strobes (Blade lvl 3+)
  const bladeDeflector = new THREE.Mesh(
    new THREE.BoxGeometry(2.96, 0.16, 0.34),
    wingTrimMat,
  );
  bladeDeflector.position.set(0, 0.84, 0.28);
  bladeDeflector.rotation.x = 0.32;
  bladeDeflector.visible = false;
  bladeGroup.add(bladeDeflector);

  const bladeStrobes: THREE.Mesh[] = [];
  for (const sx of [-1.42, 1.42]) {
    const strobe = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.26, 8), beaconMat);
    strobe.position.set(sx, 0.96, 0.22);
    strobe.visible = false;
    bladeStrobes.push(strobe);
    bladeGroup.add(strobe);
  }

  // Upgradeable side wings (angled forward slightly, visible/widened as blade level rises)
  const wingGeo = new THREE.BoxGeometry(0.75, 0.72, 0.12);
  const wingLeft = new THREE.Mesh(wingGeo, wingTrimMat);
  wingLeft.position.set(1.68, 0.38, 0.26);
  wingLeft.rotation.y = -0.38;
  wingLeft.castShadow = castShadows;

  const wingRight = new THREE.Mesh(wingGeo, wingTrimMat);
  wingRight.position.set(-1.68, 0.38, 0.26);
  wingRight.rotation.y = 0.38;
  wingRight.castShadow = castShadows;

  bladeGroup.add(wingLeft, wingRight);
  bodyGroup.add(bladeGroup);

  // 10. Visual Gadget Modules (Salt Spreader, Magnet Coil, Snow Blower)
  // 10a. Rear Salt Spreader Spinner Chute
  const gadgetSaltGroup = new THREE.Group();
  gadgetSaltGroup.position.set(0, 0.52, -1.96);
  const saltMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.9,
    roughness: 0.25,
    metalness: 0.6,
  });
  const saltChute = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.38, 10), chassisMat);
  saltChute.position.y = 0.16;
  const saltSpinner = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.08, 12), saltMat);
  saltSpinner.position.y = -0.06;
  const finA = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.08, 0.06), chromeMat);
  finA.position.y = 0.04;
  const finB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.84), chromeMat);
  finB.position.y = 0.04;
  saltSpinner.add(finA, finB);
  gadgetSaltGroup.add(saltChute, saltSpinner);
  gadgetSaltGroup.visible = false;
  bodyGroup.add(gadgetSaltGroup);

  // 10b. Magnet Coil Turret + Expanding Floor Aura Ring
  const gadgetMagnetGroup = new THREE.Group();
  gadgetMagnetGroup.position.set(0, 1.32, -0.96);
  const magnetMat = new THREE.MeshStandardMaterial({
    color: 0xa855f7,
    emissive: 0x7e22ce,
    emissiveIntensity: 1.0,
    roughness: 0.25,
    metalness: 0.72,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.3,
    metalness: 0.85,
  });
  const coilPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.45, 12), chassisMat);
  coilPillar.position.y = 0.1;
  const magnetOrbitCoil = new THREE.Group();
  magnetOrbitCoil.position.y = 0.42;
  const magnetRing = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.09, 10, 18), magnetMat);
  magnetRing.rotation.x = Math.PI / 2;
  const copperLoop = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.06, 8, 16), copperMat);
  magnetOrbitCoil.add(magnetRing, copperLoop);
  const magnetAuraGeo = new THREE.RingGeometry(2.6, 3.05, 32);
  magnetAuraGeo.rotateX(-Math.PI / 2);
  const magnetAuraRing = new THREE.Mesh(
    magnetAuraGeo,
    new THREE.MeshBasicMaterial({
      color: 0xc084fc,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  magnetAuraRing.position.set(0, -1.2, 0.96);
  magnetAuraRing.visible = false;
  gadgetMagnetGroup.add(coilPillar, magnetOrbitCoil, magnetAuraRing);
  gadgetMagnetGroup.visible = false;
  bodyGroup.add(gadgetMagnetGroup);

  // 10c. Front Twin-Turbine Snow Blower Cannon
  const gadgetBlowerGroup = new THREE.Group();
  gadgetBlowerGroup.position.set(0, 0.82, 1.98);
  const blowerHousingMat = new THREE.MeshStandardMaterial({
    color: 0x06b6d4,
    emissive: 0x0891b2,
    emissiveIntensity: 0.75,
    roughness: 0.28,
    metalness: 0.55,
  });
  const blowerBar = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.34, 0.42), chassisMat);
  const blowerTurbines: THREE.Mesh[] = [];
  for (const sx of [-0.62, 0.62]) {
    const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.38, 14), blowerHousingMat);
    shroud.rotation.x = Math.PI / 2;
    shroud.position.set(sx, 0, 0.08);
    const fan = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.08), chromeMat);
    fan.position.set(sx, 0, 0.3);
    const fan2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.08), chromeMat);
    fan.add(fan2);
    blowerTurbines.push(fan);
    gadgetBlowerGroup.add(shroud, fan);
  }
  const blowerTopChute = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.52, 10), blowerHousingMat);
  blowerTopChute.position.set(0, 0.38, -0.04);
  blowerTopChute.rotation.x = 0.42;
  gadgetBlowerGroup.add(blowerBar, blowerTopChute);
  gadgetBlowerGroup.visible = false;
  bodyGroup.add(gadgetBlowerGroup);

  // 11. Open-World Chore Cargo Visuals (Bed Crates / Firewood / Groceries / Cab Passenger)
  const cargoGroceries = new THREE.Group();
  cargoGroceries.position.set(0, 1.06, -0.92);
  const bagMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });
  const crateWoodMat = new THREE.MeshStandardMaterial({ color: 0x9a6b3e, roughness: 0.82 });
  const appleMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 });
  for (const [cx, cz] of [[-0.28, -0.1], [0.26, 0.14]]) {
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.36), bagMat);
    bag.position.set(cx, 0.22, cz);
    const bread = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.18, 4, 8), crateWoodMat);
    bread.position.set(cx + 0.06, 0.48, cz);
    bread.rotation.z = 0.25;
    const apple = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), appleMat);
    apple.position.set(cx - 0.08, 0.46, cz + 0.06);
    const greens = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 7), leafMat);
    greens.position.set(cx, 0.48, cz - 0.06);
    cargoGroceries.add(bag, bread, apple, greens);
  }
  cargoGroceries.visible = false;
  bodyGroup.add(cargoGroceries);

  const cargoFirewood = new THREE.Group();
  cargoFirewood.position.set(0, 1.06, -0.92);
  const logBarkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  const logCutMat = new THREE.MeshStandardMaterial({ color: 0xe3b883, roughness: 0.82 });
  for (let row = 0; row < 2; row++) {
    for (let col = -1; col <= 1; col++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.96, 8), logBarkMat);
      log.rotation.x = Math.PI / 2;
      log.position.set(col * 0.27, 0.14 + row * 0.22, 0);
      const endCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.98, 8), logCutMat);
      endCap.rotation.x = Math.PI / 2;
      endCap.position.copy(log.position);
      cargoFirewood.add(log, endCap);
    }
  }
  cargoFirewood.visible = false;
  bodyGroup.add(cargoFirewood);

  const cargoParcel = new THREE.Group();
  cargoParcel.position.set(0, 1.06, -0.92);
  const parcelBoxMat = new THREE.MeshStandardMaterial({ color: 0xc2955e, roughness: 0.82 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.4 });
  const boxA = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.68), parcelBoxMat);
  boxA.position.set(0, 0.26, 0);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.54, 0.12), tapeMat);
  tape.position.set(0, 0.26, 0);
  const boxB = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 0.42), parcelBoxMat);
  boxB.position.set(0.1, 0.68, -0.05);
  boxB.rotation.y = 0.35;
  cargoParcel.add(boxA, tape, boxB);
  cargoParcel.visible = false;
  bodyGroup.add(cargoParcel);

  const cargoPassenger = new THREE.Group();
  cargoPassenger.position.set(-0.34, 1.24, 0.28);
  const passCoatMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.7 });
  const passHeadMat = new THREE.MeshStandardMaterial({ color: 0xf7cbb0, roughness: 0.65 });
  const passHatMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.7 });
  const pBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 8), passCoatMat);
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), passHeadMat);
  pHead.position.y = 0.26;
  const pHat = new THREE.Mesh(new THREE.SphereGeometry(0.145, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), passHatMat);
  pHat.position.y = 0.28;
  cargoPassenger.add(pBody, pHead, pHat);
  cargoPassenger.visible = false;
  bodyGroup.add(cargoPassenger);

  return {
    root,
    bodyGroup,
    doorPivot,
    beaconGroup,
    bladeGroup,
    bladeMain,
    wingLeft,
    wingRight,
    bladeDeflector,
    bladeStrobes,
    wingTrimMat,
    frontLeftPivot,
    frontRightPivot,
    wheelGroups,
    tireChainGroups,
    wheelMeshes,
    exhaustLeft,
    blowerScoop,
    boostTanksGroup,
    gadgetSaltGroup,
    saltSpinner,
    gadgetMagnetGroup,
    magnetOrbitCoil,
    magnetAuraRing,
    gadgetBlowerGroup,
    blowerTurbines,
    cabMat,
    contactShadow,
    hopperMat,
    bladeMat,
    beaconMat,
    beamGroup,
    fogLampGroup,
    baseCabColor,
    cargoGroceries,
    cargoFirewood,
    cargoParcel,
    cargoPassenger,
  };
}

export function applyTruckCargoVisuals(rig: TruckMeshRig, cargo: CargoKind | null): void {
  rig.cargoGroceries.visible = cargo === 'groceries';
  rig.cargoFirewood.visible = cargo === 'firewood';
  rig.cargoParcel.visible = cargo === 'parcel';
  rig.cargoPassenger.visible = cargo === 'passenger';
}

export function applyTruckUpgradesToRig(
  rig: TruckMeshRig,
  upgradesOrBladeLevel: number | UpgradeLevels,
  skin?: CarSkinSpec,
): void {
  const levels: UpgradeLevels =
    typeof upgradesOrBladeLevel === 'number'
      ? { blade: upgradesOrBladeLevel, engine: 0, tires: 0, boost: 0 }
      : upgradesOrBladeLevel;

  const widthScale = 1 + levels.blade * 0.1;
  rig.bladeGroup.scale.set(widthScale, 1 + Math.min(levels.blade, 6) * 0.03, 1);
  rig.wingLeft.visible = levels.blade >= 1;
  rig.wingRight.visible = levels.blade >= 1;
  rig.bladeDeflector.visible = levels.blade >= 2;
  rig.bladeStrobes.forEach((s) => {
    s.visible = levels.blade >= 3;
  });

  // Engine visual upgrades: twin exhaust at lvl 1+, hood supercharger scoop at lvl 2+
  rig.exhaustLeft.visible = levels.engine >= 1;
  rig.blowerScoop.visible = levels.engine >= 2;

  // Tires visual upgrades: beefier wheels + studded snow chains at lvl 1+
  const tireScale = 1 + levels.tires * 0.045;
  rig.wheelGroups.forEach((wg) => {
    wg.scale.set(1 + levels.tires * 0.065, tireScale, tireScale);
  });
  rig.tireChainGroups.forEach((cg) => {
    cg.visible = levels.tires >= 1;
  });

  // Boost tank visual upgrades: twin rear nitro canisters at lvl 1+
  rig.boostTanksGroup.visible = levels.boost >= 1;

  if (skin) {
    rig.wingTrimMat.color.setHex(skin.trimHex);
  } else {
    rig.wingTrimMat.color.setHex(levels.blade >= 3 ? 0xffd15c : 0xe8b948);
  }
}

export function applyTruckSkinToRig(
  rig: TruckMeshRig,
  skin: CarSkinSpec,
  upgrades: number | UpgradeLevels,
): void {
  rig.baseCabColor.setHex(skin.cabHex);
  rig.cabMat.color.setHex(skin.cabHex);
  rig.hopperMat.color.setHex(skin.hopperHex);
  rig.bladeMat.color.setHex(skin.bladeHex);
  rig.wingTrimMat.color.setHex(skin.trimHex);
  rig.beaconMat.color.setHex(skin.beaconHex);
  rig.beaconMat.emissive.setHex(skin.beaconHex);
  applyTruckUpgradesToRig(rig, upgrades, skin);
}

export function applyTruckGadgetVisuals(
  rig: TruckMeshRig,
  equippedGadget: GadgetId,
  isActive: boolean,
  timeSec: number,
): void {
  rig.gadgetSaltGroup.visible = equippedGadget === 'salt';
  rig.gadgetMagnetGroup.visible = equippedGadget === 'magnet';
  rig.gadgetBlowerGroup.visible = equippedGadget === 'blower';

  if (equippedGadget === 'salt') {
    const spinRate = isActive ? 14 : 1.6;
    rig.saltSpinner.rotation.y = timeSec * spinRate;
  } else if (equippedGadget === 'magnet') {
    rig.magnetOrbitCoil.rotation.y = timeSec * (isActive ? 7.5 : 1.5);
    rig.magnetAuraRing.visible = isActive;
    if (isActive) {
      const pulse = 1 + Math.sin(timeSec * 8) * 0.16;
      rig.magnetAuraRing.scale.setScalar(pulse);
    }
  } else if (equippedGadget === 'blower') {
    const fanSpeed = isActive ? 22 : 2.2;
    rig.blowerTurbines.forEach((f, idx) => {
      f.rotation.z = timeSec * fanSpeed * (idx === 0 ? 1 : -1);
    });
  }
}

export function createPickupMesh(
  kind: 'cocoa' | 'coin_crate',
  contactShadowTex: THREE.Texture,
): THREE.Group {
  const group = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 16),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  group.add(shadow);

  const ringColor = kind === 'cocoa' ? 0x56c2f0 : 0xffd166;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.68, 0.86, 20),
    new THREE.MeshBasicMaterial({
      color: ringColor,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  group.add(ring);

  const bobGroup = new THREE.Group();
  bobGroup.name = 'bob';

  if (kind === 'cocoa') {
    const mugMat = new THREE.MeshStandardMaterial({
      color: 0xd94436,
      roughness: 0.3,
      metalness: 0.15,
    });
    const creamMat = new THREE.MeshStandardMaterial({
      color: 0xfff9ed,
      roughness: 0.85,
    });
    const cocoaMat = new THREE.MeshStandardMaterial({
      color: 0x593420,
      roughness: 0.45,
    });

    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.72, 12), mugMat);
    mug.position.y = 0.82;
    const handle = new THREE.Mesh(
      new THREE.TorusGeometry(0.22, 0.065, 8, 12),
      mugMat,
    );
    handle.position.set(0.42, 0.82, 0);
    const cocoaTop = new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.06, 12), cocoaMat);
    cocoaTop.position.y = 1.16;
    const cream = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.34, 8), creamMat);
    cream.position.y = 1.32;

    bobGroup.add(mug, handle, cocoaTop, cream);
  } else {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5b3c, roughness: 0.78 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffd15c,
      emissive: 0xd98a1e,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.82,
    });

    const crate = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.72, 0.82), woodMat);
    crate.position.y = 0.76;
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.16, 0.86), goldMat);
    band.position.y = 0.76;
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 14), goldMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.y = 1.44;

    bobGroup.add(crate, band, coin);
  }

  group.add(bobGroup);
  return group;
}

interface IndianPosterPreset {
  bg: string;
  accent: string;
  border: string;
  title: string;
  subtitle: string;
  priceTag: string;
  motif: 'medallion' | 'kulhad' | 'spice_pyramid' | 'truck_art';
}

const INDIAN_LOCAL_POSTERS: IndianPosterPreset[] = [
  {
    bg: '#fef08a',
    accent: '#dc2626',
    border: '#1e293b',
    title: 'SHREE DHABA',
    subtitle: 'तंदूरी रोटी • DAL TADKA',
    priceTag: 'THALI RS 80',
    motif: 'medallion',
  },
  {
    bg: '#ffedd5',
    accent: '#0f766e',
    border: '#c2410c',
    title: 'गरम चाय',
    subtitle: 'ADRAK KULHAD • BUN MASKA',
    priceTag: 'CHAI RS 10',
    motif: 'kulhad',
  },
  {
    bg: '#fee2e2',
    accent: '#b91c1c',
    border: '#ca8a04',
    title: 'सीतारामजी',
    subtitle: 'DESI JALEBI • MITHAI',
    priceTag: 'PURE GHEE',
    motif: 'medallion',
  },
  {
    bg: '#dbeafe',
    accent: '#1d4ed8',
    border: '#d97706',
    title: 'INDIAN ART',
    subtitle: 'PAINTINGS • MATKA • BRASS',
    priceTag: 'TREASURE',
    motif: 'truck_art',
  },
  {
    bg: '#ffe4e6',
    accent: '#be123c',
    border: '#1e293b',
    title: 'रंग वर्क्स',
    subtitle: 'द रेस्टोरेन्ट • PAINTS',
    priceTag: 'TOKEN PLEASE',
    motif: 'truck_art',
  },
  {
    bg: '#fef3c7',
    accent: '#b45309',
    border: '#047857',
    title: 'BHARAT MASALA',
    subtitle: 'HALDI • MIRCH • JEERA',
    priceTag: 'TAZA SPICE',
    motif: 'spice_pyramid',
  },
  {
    bg: '#dcfce7',
    accent: '#15803d',
    border: '#dc2626',
    title: 'HORN OK PLEASE',
    subtitle: 'USTAD AUTO & TYRE',
    priceTag: '24x7 SEVA',
    motif: 'truck_art',
  },
  {
    bg: '#fae8ff',
    accent: '#a21caf',
    border: '#f59e0b',
    title: 'SHAKTI SAREES',
    subtitle: 'BANARASI • HANDLOOM RUGS',
    priceTag: 'BAZAAR RD',
    motif: 'medallion',
  },
  {
    bg: '#fef9c3',
    accent: '#9a3412',
    border: '#0f766e',
    title: 'KESAR LASSI',
    subtitle: 'MALAI KULFI • RABRI',
    priceTag: 'RS 20/-',
    motif: 'kulhad',
  },
  {
    bg: '#e0f2fe',
    accent: '#0369a1',
    border: '#b45309',
    title: 'KISAN MANDI',
    subtitle: 'TAZA SABZI • MARIGOLD',
    priceTag: 'THELA MART',
    motif: 'spice_pyramid',
  },
  {
    bg: '#fce7f3',
    accent: '#db2777',
    border: '#1e40af',
    title: 'GRAM MELA',
    subtitle: 'CHAUPATI STREET FEST',
    priceTag: 'AAJ SHAAM',
    motif: 'medallion',
  },
  {
    bg: '#ecfccb',
    accent: '#4d7c0f',
    border: '#b91c1c',
    title: 'CHACHA TAPRI',
    subtitle: 'SAMACHAR • GARAM CHAI',
    priceTag: 'OPEN 6 AM',
    motif: 'kulhad',
  },
  {
    bg: '#fff7ed',
    accent: '#ea580c',
    border: '#7c2d12',
    title: 'JAIPUR RUGS',
    subtitle: 'CARPETS • GADDI PILLOWS',
    priceTag: 'HANDWOVEN',
    motif: 'truck_art',
  },
  {
    bg: '#fef2f2',
    accent: '#991b1b',
    border: '#eab308',
    title: 'MANGAL SWEETS',
    subtitle: 'LADOO • BARFI • SAMOSA',
    priceTag: 'RS 15/-',
    motif: 'spice_pyramid',
  },
  {
    bg: '#f1f5f9',
    accent: '#1e3a8a',
    border: '#0d9488',
    title: 'PANCHAYAT SEVA',
    subtitle: 'SWACHH MOHALLA DRIVE',
    priceTag: 'TOWN HALL',
    motif: 'medallion',
  },
  {
    bg: '#fffbeb',
    accent: '#d97706',
    border: '#be123c',
    title: 'MARIGOLD MART',
    subtitle: 'TORAN • PUJA FLOWERS',
    priceTag: 'FRESH DAILY',
    motif: 'spice_pyramid',
  },
];

export interface IndianShopPreset {
  bg: string;
  stripe: string;
  text: string;
  subText: string;
  headline: string;
  sub: string;
  style: 'classic' | 'white_black' | 'crimson_gold' | 'sunset_arch';
}

export const INDIAN_SHOP_PRESETS: IndianShopPreset[] = [
  {
    bg: '#ffffff',
    stripe: '#1e293b',
    text: '#0f172a',
    subText: '#1d4ed8',
    headline: 'TREASURE OF INDIAN ART',
    sub: 'MINIATURES • POTTERY • GADDI',
    style: 'white_black',
  },
  {
    bg: '#ffffff',
    stripe: '#dc2626',
    text: '#111827',
    subText: '#b91c1c',
    headline: 'सीतारामजी • रंग वर्क्स',
    sub: 'द रेस्टोरेन्ट • TOKEN PLEASE',
    style: 'white_black',
  },
  {
    bg: '#0f766e',
    stripe: '#fbbf24',
    text: '#fffbeb',
    subText: '#fde047',
    headline: 'CHACHA KULHAD CHAI',
    sub: 'ADRAK CHAI • BUN MASKA • SAMACHAR',
    style: 'classic',
  },
  {
    bg: '#f97316',
    stripe: '#fef08a',
    text: '#fffbeb',
    subText: '#fef08a',
    headline: 'LAKSHMI MASALA & KIRANA',
    sub: 'HALDI • MIRCH • GLASS JAR RATION',
    style: 'sunset_arch',
  },
  {
    bg: '#b91c1c',
    stripe: '#fbbf24',
    text: '#fffbeb',
    subText: '#fde047',
    headline: 'SHAKTI SAREES & CARPETS',
    sub: 'BANARASI • HANDLOOM • RUGS',
    style: 'crimson_gold',
  },
  {
    bg: '#9a3412',
    stripe: '#fbbf24',
    text: '#fffbeb',
    subText: '#fef08a',
    headline: 'SHREE GANESH DHABA',
    sub: 'TANDOORI ROTI • THALI • LASSI',
    style: 'classic',
  },
  {
    bg: '#1e3a8a',
    stripe: '#facc15',
    text: '#fffbeb',
    subText: '#fde047',
    headline: 'SHARMA PROVISION MART',
    sub: 'ATTA • DAL • COLD DRINKS',
    style: 'classic',
  },
  {
    bg: '#065f46',
    stripe: '#f59e0b',
    text: '#fffbeb',
    subText: '#fde047',
    headline: 'USTAD AUTO & PLOW WORKS',
    sub: 'HORN OK PLEASE • 24x7 SERVICE',
    style: 'classic',
  },
  {
    bg: '#7c2d12',
    stripe: '#fcd34d',
    text: '#fffbeb',
    subText: '#fde047',
    headline: 'GRAM PANCHAYAT HAVELI',
    sub: 'ATITHI DEVO BHAVA • TOWN HALL',
    style: 'crimson_gold',
  },
  {
    bg: '#78350f',
    stripe: '#84cc16',
    text: '#fffbeb',
    subText: '#d9f99d',
    headline: 'KISAN ANAJ & SABZI MANDI',
    sub: 'FARM WHEAT • SPICES • WOOD',
    style: 'classic',
  },
  {
    bg: '#9d174d',
    stripe: '#fbbf24',
    text: '#fffbeb',
    subText: '#fef08a',
    headline: 'BHOLE MITHAI & JALEBI',
    sub: 'KESAR BARFI • KULHAD MILK',
    style: 'sunset_arch',
  },
  {
    bg: '#334155',
    stripe: '#f97316',
    text: '#fffbeb',
    subText: '#fdba74',
    headline: 'LOHA & BRASS BHANDAR',
    sub: 'TOOLS • MATKA STANDS • HARDWARE',
    style: 'classic',
  },
  {
    bg: '#1d4ed8',
    stripe: '#fef08a',
    text: '#ffffff',
    subText: '#fde047',
    headline: 'JODHPUR POTTERY HOUSE',
    sub: 'PAINTED MATKAS • CLAY ART',
    style: 'crimson_gold',
  },
  {
    bg: '#b45309',
    stripe: '#fde047',
    text: '#fffbeb',
    subText: '#fef08a',
    headline: 'JAIPUR VASTRA EMPORIUM',
    sub: 'KURTA • BANDHANI • CUSHIONS',
    style: 'sunset_arch',
  },
  {
    bg: '#047857',
    stripe: '#fef08a',
    text: '#fffbeb',
    subText: '#fde047',
    headline: 'PAHADI TEA & MAGGI CORNER',
    sub: 'MASALA CHAI • PAKORA • RS 15',
    style: 'classic',
  },
  {
    bg: '#881337',
    stripe: '#fbbf24',
    text: '#fffbeb',
    subText: '#fde047',
    headline: 'SWADESHI HANDICRAFTS',
    sub: 'WOOD CARVING • BRASS LAMPS',
    style: 'crimson_gold',
  },
];

export interface FacadePalettePreset {
  id: string;
  wallColor: number;
  trimColor: number;
  plinthColor: number;
  roofColor: number;
  accentColor: number;
  shutterColor: number;
}

export const FACADE_PALETTES: FacadePalettePreset[] = [
  {
    id: 'jodhpur_blue',
    wallColor: 0x1d4ed8,
    trimColor: 0xf8fafc,
    plinthColor: 0x1e40af,
    roofColor: 0x2563eb,
    accentColor: 0xe11d48,
    shutterColor: 0x0f766e,
  },
  {
    id: 'jaipur_pink',
    wallColor: 0xd94854,
    trimColor: 0xfef3c7,
    plinthColor: 0xb93842,
    roofColor: 0x991b1b,
    accentColor: 0xf59e0b,
    shutterColor: 0x7c2d12,
  },
  {
    id: 'sandstone_ochre',
    wallColor: 0xd9a05b,
    trimColor: 0xf7ebd2,
    plinthColor: 0xa66a38,
    roofColor: 0xb45309,
    accentColor: 0xb91c1c,
    shutterColor: 0x1d4ed8,
  },
  {
    id: 'tapri_mustard_teal',
    wallColor: 0xe2a829,
    trimColor: 0xfaf5e4,
    plinthColor: 0x9a3412,
    roofColor: 0x475569,
    accentColor: 0x0d9488,
    shutterColor: 0x0d9488,
  },
  {
    id: 'ivory_skyblue',
    wallColor: 0xf1e7d5,
    trimColor: 0xd6c3a5,
    plinthColor: 0x9c7b63,
    roofColor: 0xa44a3f,
    accentColor: 0x2563eb,
    shutterColor: 0x2563eb,
  },
  {
    id: 'saffron_bazaar',
    wallColor: 0xe07428,
    trimColor: 0xfff3d6,
    plinthColor: 0x8d4925,
    roofColor: 0x991b1b,
    accentColor: 0x15803d,
    shutterColor: 0xb91c1c,
  },
  {
    id: 'chalk_indigo',
    wallColor: 0xe9eef5,
    trimColor: 0x1e3a8a,
    plinthColor: 0x334155,
    roofColor: 0xc2410c,
    accentColor: 0xf59e0b,
    shutterColor: 0x1e40af,
  },
  {
    id: 'terracotta_sage',
    wallColor: 0xb95343,
    trimColor: 0xf5ebd8,
    plinthColor: 0x7c342b,
    roofColor: 0x78350f,
    accentColor: 0x14b8a6,
    shutterColor: 0x0f766e,
  },
];

export type BuildingDoorStyle =
  | 'carved_haveli'
  | 'blue_paneled'
  | 'teal_louver'
  | 'open_art_alcove'
  | 'open_spice_alcove'
  | 'open_textile_alcove';

export type BuildingWindowStyle = 'jharokha_arch' | 'diamond_grille' | 'shuttered_wood';
export type BuildingRoofCrownStyle = 'pitched_kalash' | 'kangura_watertank' | 'chhatri_parapet';
export type BuildingAwningStyle =
  | 'rounded_fascia'
  | 'crimson_gold_fascia'
  | 'striped_tirpal'
  | 'corrugated_tapri';
export type BuildingFrontPropStyle =
  | 'gaddi_cushions'
  | 'tapri_bench'
  | 'spice_sacks'
  | 'kumbh_matka';

export interface BuildingVisualVariant {
  shopIndex: number;
  shop: IndianShopPreset;
  palette: FacadePalettePreset;
  doorStyle: BuildingDoorStyle;
  windowStyle: BuildingWindowStyle;
  roofCrownStyle: BuildingRoofCrownStyle;
  awningStyle: BuildingAwningStyle;
  frontPropStyle: BuildingFrontPropStyle;
  posterOffset: number;
  posterCount: number;
}

const DOOR_STYLES: BuildingDoorStyle[] = [
  'open_art_alcove',
  'open_spice_alcove',
  'teal_louver',
  'open_textile_alcove',
  'blue_paneled',
  'carved_haveli',
];
const WINDOW_STYLES: BuildingWindowStyle[] = ['jharokha_arch', 'diamond_grille', 'shuttered_wood'];
const ROOF_CROWN_STYLES: BuildingRoofCrownStyle[] = [
  'kangura_watertank',
  'pitched_kalash',
  'chhatri_parapet',
];
const AWNING_STYLES: BuildingAwningStyle[] = [
  'rounded_fascia',
  'crimson_gold_fascia',
  'corrugated_tapri',
  'striped_tirpal',
];
const FRONT_PROP_STYLES: BuildingFrontPropStyle[] = [
  'gaddi_cushions',
  'tapri_bench',
  'spice_sacks',
  'kumbh_matka',
];

/**
 * Assigns every building in a town a mathematically non-repeating combination of shop sign,
 * facade palette, doorway style, window motif, roof crown, awning, and sidewalk props.
 */
const NON_GARAGE_SHOP_INDICES = INDIAN_SHOP_PRESETS.map((_, i) => i).filter((i) => i !== 7);

export function pickBuildingVisualVariant(
  spec: BuildingSpec,
  indexInTown = 0,
  townSeed = 1,
): BuildingVisualVariant {
  const safeIdx = Math.max(0, Math.floor(indexInTown));
  const safeSeed = Math.max(1, Math.floor(townSeed));

  // Co-prime strides guarantee all slots in a town stay distinct with zero neighbor repeats
  const nonGarageSlot = ((safeSeed - 1) * 7 + safeIdx * 4) % NON_GARAGE_SHOP_INDICES.length;
  const resolvedShopIndex =
    spec.kind === 'garage' ? 7 : NON_GARAGE_SHOP_INDICES[nonGarageSlot];

  const paletteIdx = ((safeSeed - 1) * 3 + safeIdx * 3) % FACADE_PALETTES.length;
  const doorStyle: BuildingDoorStyle =
    spec.kind === 'garage'
      ? 'carved_haveli'
      : DOOR_STYLES[(safeSeed + safeIdx) % DOOR_STYLES.length];
  const windowStyle = WINDOW_STYLES[(safeSeed * 2 + safeIdx) % WINDOW_STYLES.length];
  const roofCrownStyle: BuildingRoofCrownStyle =
    spec.kind === 'lodge' || spec.kind === 'observatory_hall' || spec.kind === 'pagoda'
      ? 'pitched_kalash'
      : ROOF_CROWN_STYLES[(safeSeed + safeIdx * 2) % ROOF_CROWN_STYLES.length];
  const awningStyle = AWNING_STYLES[(safeSeed + safeIdx * 3) % AWNING_STYLES.length];
  const frontPropStyle: BuildingFrontPropStyle =
    spec.kind === 'garage'
      ? 'kumbh_matka'
      : FRONT_PROP_STYLES[(safeSeed * 2 + safeIdx * 3) % FRONT_PROP_STYLES.length];

  const posterOffset = (safeSeed * 5 + safeIdx * 3) % INDIAN_LOCAL_POSTERS.length;
  const posterCount = spec.kind === 'garage' ? 2 : 1 + ((safeIdx + safeSeed) % 3);

  return {
    shopIndex: resolvedShopIndex,
    shop: INDIAN_SHOP_PRESETS[resolvedShopIndex],
    palette: FACADE_PALETTES[paletteIdx],
    doorStyle,
    windowStyle,
    roofCrownStyle,
    awningStyle,
    frontPropStyle,
    posterOffset,
    posterCount,
  };
}

const cachedPosterTextures = new Map<number, THREE.CanvasTexture>();
const cachedShopBoardTextures = new Map<string, THREE.CanvasTexture>();
let streetLampCounter = 0;

function getIndianLocalPosterTexture(index: number): THREE.CanvasTexture | null {
  const idx = Math.abs(index) % INDIAN_LOCAL_POSTERS.length;
  const hit = cachedPosterTextures.get(idx);
  if (hit) return hit;
  if (typeof document === 'undefined') return null;

  const preset = INDIAN_LOCAL_POSTERS[idx];
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 320;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = preset.bg;
  ctx.fillRect(0, 0, 256, 320);

  // Outer folk border & inner dotted frame
  ctx.strokeStyle = preset.border;
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 300);

  if (preset.motif === 'truck_art') {
    // Colorful triangle corners inspired by Indian Truck Art & Handbills
    for (const [cx, cy, dx, dy] of [
      [20, 20, 1, 1],
      [236, 20, -1, 1],
      [20, 300, 1, -1],
      [236, 300, -1, -1],
    ]) {
      ctx.fillStyle = preset.accent;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + dx * 34, cy);
      ctx.lineTo(cx, cy + dy * 34);
      ctx.closePath();
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = preset.accent;
    ctx.lineWidth = 4;
    ctx.setLineDash([10, 6]);
    ctx.strokeRect(24, 24, 208, 272);
    ctx.setLineDash([]);
  }

  // Top header ribbon
  ctx.fillStyle = preset.accent;
  ctx.fillRect(28, 32, 200, 64);
  ctx.fillStyle = '#fffbeb';
  ctx.font = 'bold 25px "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(preset.title, 128, 64);

  // Varied central illustration per motif
  if (preset.motif === 'kulhad') {
    // Steaming terracotta kulhad cup illustration
    ctx.fillStyle = '#b45309';
    ctx.beginPath();
    ctx.moveTo(98, 128);
    ctx.lineTo(158, 128);
    ctx.lineTo(148, 194);
    ctx.lineTo(108, 194);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = '#ea580c';
    ctx.beginPath();
    ctx.moveTo(116, 118);
    ctx.quadraticCurveTo(108, 108, 118, 98);
    ctx.moveTo(136, 118);
    ctx.quadraticCurveTo(144, 108, 134, 98);
    ctx.stroke();
  } else if (preset.motif === 'spice_pyramid') {
    // Colorful spice bowls/heaps motif
    const colors = ['#eab308', '#dc2626', '#16a34a'];
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = colors[k];
      ctx.beginPath();
      ctx.arc(76 + k * 52, 168, 24, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#7c2d12';
      ctx.fillRect(50 + k * 52, 168, 52, 14);
    }
  } else {
    // Decorative folk medallion / mandala flower
    ctx.beginPath();
    ctx.arc(128, 158, 46, 0, Math.PI * 2);
    ctx.fillStyle = '#fffaf0';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = preset.border;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(128, 158, 32, 0, Math.PI * 2);
    ctx.fillStyle = preset.accent;
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('✦ ✦ ✦', 128, 160);
  }

  // Bottom text + price stamp
  ctx.fillStyle = '#1e293b';
  ctx.font = 'bold 16px "Noto Sans Devanagari", sans-serif';
  ctx.fillText(preset.subtitle, 128, 228);

  ctx.fillStyle = preset.border;
  ctx.fillRect(46, 250, 164, 34);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 17px "Noto Sans Devanagari", sans-serif';
  ctx.fillText(preset.priceTag, 128, 268);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedPosterTextures.set(idx, tex);
  return tex;
}

function getIndianShopBoardTexture(
  preset: IndianShopPreset,
  customHeadline?: string,
): THREE.CanvasTexture | null {
  const headline = customHeadline ?? preset.headline;
  const key = `${preset.style}:${preset.bg}:${headline}`;
  const hit = cachedShopBoardTextures.get(key);
  if (hit) return hit;
  if (typeof document === 'undefined') return null;

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 140;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = preset.bg;
  ctx.fillRect(0, 0, 512, 140);

  if (preset.style === 'white_black') {
    // Bold crisp hand-painted white Rajasthani signboard with black border (image_57ff007b.png)
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 128);
    ctx.strokeStyle = preset.stripe;
    ctx.lineWidth = 3;
    ctx.strokeRect(16, 16, 480, 108);
  } else {
    ctx.strokeStyle = preset.stripe;
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 124);
    for (const cx of [38, 474]) {
      ctx.beginPath();
      ctx.arc(cx, 70, 20, 0, Math.PI * 2);
      ctx.fillStyle = preset.stripe;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx, 70, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
    }
  }

  ctx.fillStyle = preset.text;
  ctx.font = 'bold 28px "Noto Sans Devanagari", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(headline, 256, 50);

  ctx.fillStyle = preset.subText;
  ctx.font = 'bold 17px "Noto Sans Devanagari", sans-serif';
  ctx.fillText(preset.sub, 256, 98);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedShopBoardTextures.set(key, tex);
  return tex;
}

export function createBuildingMesh(
  spec: BuildingSpec,
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
  visualStyle?: TownVisualStyle,
  wallBumpTex?: THREE.Texture,
  indexInTown = 0,
  townSeed = 1,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(spec.x, 0, spec.z);
  group.rotation.y = spec.facing;

  const variant = pickBuildingVisualVariant(spec, indexInTown, townSeed);
  const pal = variant.palette;

  // Ground shadow footprint
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(spec.w * 1.28, spec.d * 1.28),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  group.add(shadow);

  // Distinct per-building materials from non-repeating palette
  const stoneMat = new THREE.MeshStandardMaterial({
    color: pal.plinthColor,
    roughness: 0.88,
    metalness: 0.04,
  });
  const sandstoneTrimMat = new THREE.MeshStandardMaterial({
    color: pal.trimColor,
    roughness: 0.72,
    metalness: 0.04,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.28,
    metalness: 0.76,
  });
  const marigoldMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.14,
    roughness: 0.62,
  });
  const mangoLeafMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.72,
  });
  const crimsonTrimMat = new THREE.MeshStandardMaterial({
    color: pal.accentColor,
    roughness: 0.56,
  });
  const shutterMat = new THREE.MeshStandardMaterial({
    color: pal.shutterColor,
    roughness: 0.62,
  });
  const skyDoorMat = new THREE.MeshStandardMaterial({
    color: 0x1d6fb8,
    roughness: 0.54,
  });
  const turquoiseShutterMat = new THREE.MeshStandardMaterial({
    color: 0x0d9488,
    roughness: 0.58,
  });
  const brickMat = new THREE.MeshStandardMaterial({
    color: 0xa13b2c,
    roughness: 0.9,
  });
  const blackPlasticMat = new THREE.MeshStandardMaterial({
    color: 0x181c22,
    roughness: 0.58,
    metalness: 0.12,
  });

  // 1. Raised Indian Otla / Chabutra Stone Plinth + Front Entrance Steps
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w + 0.5, 0.65, spec.d + 0.5),
    stoneMat,
  );
  plinth.position.y = 0.325;
  plinth.castShadow = castShadows;
  plinth.receiveShadow = true;
  group.add(plinth);

  if (spec.kind !== 'garage') {
    const stepBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 0.95), sandstoneTrimMat);
    stepBase.position.set(0, 0.12, spec.d * 0.5 + 0.52);
    stepBase.receiveShadow = true;
    const stepTop = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.22, 0.58), sandstoneTrimMat);
    stepTop.position.set(0, 0.34, spec.d * 0.5 + 0.36);
    stepTop.receiveShadow = true;
    group.add(stepBase, stepTop);

    // Threshold Rangoli Welcome Motif on front courtyard ground (alternates shapes per building)
    if (indexInTown % 2 === 0) {
      const rangoliOuter = new THREE.Mesh(
        new THREE.CircleGeometry(0.92, 16),
        new THREE.MeshStandardMaterial({
          color: pal.accentColor,
          roughness: 0.85,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      rangoliOuter.rotation.x = -Math.PI / 2;
      rangoliOuter.position.set(0, 0.032, spec.d * 0.5 + 1.55);
      const rangoliMid = new THREE.Mesh(
        new THREE.CircleGeometry(0.62, 12),
        new THREE.MeshStandardMaterial({
          color: 0xfef3c7,
          roughness: 0.85,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
      );
      rangoliMid.rotation.x = -Math.PI / 2;
      rangoliMid.position.set(0, 0.035, spec.d * 0.5 + 1.55);
      const rangoliCenter = new THREE.Mesh(
        new THREE.CircleGeometry(0.3, 8),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          roughness: 0.82,
          polygonOffset: true,
          polygonOffsetFactor: -3,
          polygonOffsetUnits: -3,
        }),
      );
      rangoliCenter.rotation.x = -Math.PI / 2;
      rangoliCenter.position.set(0, 0.038, spec.d * 0.5 + 1.55);
      group.add(rangoliOuter, rangoliMid, rangoliCenter);
    }
  }

  // 2. Main Heritage Haveli Walls (vibrant non-repeating Rajasthani & Indian street hues)
  const wallTint = new THREE.Color(pal.wallColor);
  if (visualStyle === 'canyon_sandstone') {
    wallTint.lerp(new THREE.Color(0xdba262), 0.14);
  }
  const wallMat = new THREE.MeshStandardMaterial({
    color: wallTint,
    roughness: visualStyle === 'canyon_sandstone' ? 0.86 : 0.74,
    metalness: 0.04,
    bumpMap: wallBumpTex ?? null,
    bumpScale: wallBumpTex ? 0.06 : 0,
  });
  const wallHeight = spec.h - 0.65;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(spec.w, wallHeight, spec.d), wallMat);
  walls.position.y = 0.65 + wallHeight * 0.5;
  walls.castShadow = castShadows;
  walls.receiveShadow = true;
  group.add(walls);

  // Carved Corner Pilasters & Horizontal Haveli Cornice Molding Bands (Patti)
  for (const px of [-spec.w * 0.5, spec.w * 0.5]) {
    for (const pz of [-spec.d * 0.5, spec.d * 0.5]) {
      const pilaster = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, wallHeight + 0.12, 0.38),
        sandstoneTrimMat,
      );
      pilaster.position.set(px, 0.65 + wallHeight * 0.5, pz);
      group.add(pilaster);
    }
  }
  const midBelt = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w + 0.26, 0.18, spec.d + 0.26),
    sandstoneTrimMat,
  );
  midBelt.position.y = 0.65 + wallHeight * 0.52;
  const eaveCornice = new THREE.Mesh(
    new THREE.BoxGeometry(spec.w + 0.42, 0.24, spec.d + 0.42),
    sandstoneTrimMat,
  );
  eaveCornice.position.y = spec.h - 0.08;
  group.add(midBelt, eaveCornice);

  // Decorative white Mandana diamond chalk artwork on upper facade wall (from image_57ff007b.png)
  if (variant.windowStyle === 'jharokha_arch' && spec.kind !== 'garage') {
    const mandana = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.04), sandstoneTrimMat);
    mandana.rotation.z = Math.PI / 4;
    mandana.position.set(0, Math.min(spec.h - 0.65, 4.15), spec.d * 0.5 + 0.05);
    group.add(mandana);
  }

  // 3. Varied Roof Silhouettes (Flat Rajasthani Terrace + Kangura + WaterTank/Umbrella vs Pitched Roof)
  const roofTint = new THREE.Color(pal.roofColor);
  const roofMat = new THREE.MeshStandardMaterial({
    color: roofTint,
    roughness: 0.65,
    metalness: 0.08,
  });
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8fc,
    roughness: 0.85,
    metalness: 0.02,
  });

  if (variant.roofCrownStyle === 'kangura_watertank') {
    // Flat Rajasthani terrace deck + scalloped white Kangura battlements + black Sintex water tank + pink patio umbrella
    const terrace = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w + 0.46, 0.34, spec.d + 0.46),
      sandstoneTrimMat,
    );
    terrace.position.y = spec.h + 0.17;
    terrace.castShadow = castShadows;
    terrace.receiveShadow = true;
    group.add(terrace);

    const parapetWall = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w + 0.36, 0.52, spec.d + 0.36),
      wallMat,
    );
    parapetWall.position.y = spec.h + 0.48;
    group.add(parapetWall);

    // Scalloped Kangura crenellations along all 4 sides
    const kCount = Math.max(4, Math.floor(spec.w / 1.35));
    for (let k = 0; k < kCount; k++) {
      const kx = -spec.w * 0.42 + (k / Math.max(1, kCount - 1)) * (spec.w * 0.84);
      for (const kz of [-spec.d * 0.5 - 0.12, spec.d * 0.5 + 0.12]) {
        const merlon = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), sandstoneTrimMat);
        merlon.position.set(kx, spec.h + 0.84, kz);
        group.add(merlon);
      }
    }

    // Iconic Black Ribbed Rooftop Water Tank (Sintex style from image_57ff007b.png)
    const tankX = spec.w * 0.25;
    const tankZ = -spec.d * 0.18;
    const tankBody = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.75, 1.35, 12), blackPlasticMat);
    tankBody.position.set(tankX, spec.h + 1.35, tankZ);
    tankBody.castShadow = castShadows;
    group.add(tankBody);
    for (const ry of [0.95, 1.35, 1.75]) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.055, 6, 12), blackPlasticMat);
      rib.rotation.x = Math.PI / 2;
      rib.position.set(tankX, spec.h + ry, tankZ);
      group.add(rib);
    }

    // Rooftop Pink/Saffron Sun Umbrella (alternates by building index)
    if (indexInTown % 2 === 0) {
      const umbX = -spec.w * 0.24;
      const umbZ = spec.d * 0.12;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.85, 6), sandstoneTrimMat);
      pole.position.set(umbX, spec.h + 1.55, umbZ);
      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 0.52, 10),
        indexInTown % 4 === 0 ? crimsonTrimMat : marigoldMat,
      );
      canopy.position.set(umbX, spec.h + 2.48, umbZ);
      canopy.castShadow = castShadows;
      group.add(pole, canopy);
    }

    // Flat winter snow sheet perched atop terrace
    const flatSnow = new THREE.Mesh(
      new THREE.BoxGeometry(spec.w + 0.18, 0.16, spec.d + 0.18),
      snowMat,
    );
    flatSnow.position.y = spec.h + 0.78;
    flatSnow.userData.winterOnly = true;
    group.add(flatSnow);
  } else {
    // Heritage Pitched Terracotta/Slate Roof + Ridge Finials + Winter Snow Cap
    const roofShape = new THREE.Shape();
    const rw = spec.w * 0.5 + 0.72;
    const rh = spec.kind === 'lodge' ? 3.05 : 2.15 + (indexInTown % 2) * 0.35;
    roofShape.moveTo(-rw, 0);
    roofShape.lineTo(0, rh);
    roofShape.lineTo(rw, 0);
    roofShape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(roofShape, {
      depth: spec.d + 0.96,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.08,
      bevelSegments: 1,
    });
    roofGeo.translate(0, spec.h, -(spec.d + 0.96) * 0.5);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.castShadow = castShadows;
    roof.receiveShadow = true;
    group.add(roof);

    if (spec.kind !== 'adobe' && spec.kind !== 'garage') {
      const ridgeCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.18, spec.d + 1.05, 8),
        sandstoneTrimMat,
      );
      ridgeCap.rotation.x = Math.PI / 2;
      ridgeCap.position.set(0, spec.h + rh + 0.04, 0);
      group.add(ridgeCap);

      for (const kz of [-(spec.d * 0.44), spec.d * 0.44]) {
        const kPot = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), goldTrimMat);
        kPot.position.set(0, spec.h + rh + 0.26, kz);
        const kSpire = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.34, 8), goldTrimMat);
        kSpire.position.set(0, spec.h + rh + 0.5, kz);
        group.add(kPot, kSpire);
      }
    }

    const snowCapShape = new THREE.Shape();
    snowCapShape.moveTo(-rw - 0.08, 0.12);
    snowCapShape.lineTo(0, rh + 0.32);
    snowCapShape.lineTo(rw + 0.08, 0.12);
    snowCapShape.lineTo(rw - 0.02, 0.02);
    snowCapShape.lineTo(0, rh + 0.1);
    snowCapShape.lineTo(-rw + 0.02, 0.02);
    snowCapShape.closePath();

    const snowCapGeo = new THREE.ExtrudeGeometry(snowCapShape, {
      depth: spec.d + 1.02,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 1,
    });
    snowCapGeo.translate(0, spec.h + 0.06, -(spec.d + 1.02) * 0.5);
    const snowCap = new THREE.Mesh(snowCapGeo, snowMat);
    snowCap.castShadow = castShadows;
    snowCap.receiveShadow = true;
    snowCap.userData.winterOnly = true;
    group.add(snowCap);
  }

  // 4. Varied Windows & Ground Shopfronts / Alcoves / Doors
  const windowMat = new THREE.MeshStandardMaterial({
    color: 0xffd27d,
    emissive: 0xffab40,
    emissiveIntensity: 1.35,
    roughness: 0.2,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x5c341f,
    roughness: 0.68,
  });
  const darkAlcoveMat = new THREE.MeshStandardMaterial({
    color: 0x3b2618,
    roughness: 0.85,
  });

  // Helper to build the non-repeating doorway/shopfront center bay
  const buildCenterShopfront = (wx: number) => {
    const fz = spec.d * 0.5;
    let activeDoorPivot: THREE.Group | null = null;
    if (variant.doorStyle === 'blue_paneled') {
      // Sky-Blue Paneled Heritage Double Doors + Brass Ring Knockers (image_aafdda44.png left)
      const stoneArch = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.55, 0.24), sandstoneTrimMat);
      stoneArch.position.set(wx, 1.92, fz + 0.04);
      const recess = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.3, 0.14), darkAlcoveMat);
      recess.position.set(wx, 1.82, fz + 0.02);
      const doorPivot = new THREE.Group();
      doorPivot.position.set(wx - 0.81, 1.82, fz + 0.06);
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.62, 2.3, 0.16), skyDoorMat);
      door.position.set(0.81, 0, 0);
      doorPivot.add(door);
      for (const sx of [-0.4, 0.4]) {
        const panel = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.85, 0.06), shutterMat);
        panel.position.set(0.81 + sx, 0.02, 0.11);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 6, 10), goldTrimMat);
        ring.position.set(0.81 + sx * 0.45, -0.07, 0.15);
        doorPivot.add(panel, ring);
      }
      group.add(stoneArch, recess, doorPivot);
      activeDoorPivot = doorPivot;
    } else if (variant.doorStyle === 'teal_louver') {
      // Turquoise-Teal Louvered Folding Shop Shutters + Ochre Shop Counter (image_be7c1ce2.png)
      const alcoveBg = new THREE.Mesh(new THREE.BoxGeometry(2.45, 2.3, 0.2), wallMat);
      alcoveBg.position.set(wx, 1.8, fz + 0.03);
      const interiorBack = new THREE.Mesh(
        new THREE.BoxGeometry(2.15, 1.95, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.72 }),
      );
      interiorBack.position.set(wx, 1.82, fz + 0.12);
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.92, 0.55), brickMat);
      counter.position.set(wx, 1.1, fz + 0.3);
      group.add(alcoveBg, interiorBack, counter);

      // Slatted Turquoise Louvered Folding Shutter Wing on Right
      const wing = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.15, 0.12), turquoiseShutterMat);
      wing.position.set(wx + 1.08, 1.74, fz + 0.42);
      wing.rotation.y = -0.35;
      group.add(wing);
      for (let sl = 0; sl < 5; sl++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.08, 0.15), shutterMat);
        slat.position.set(wx + 1.08, 1.15 + sl * 0.34, fz + 0.42);
        slat.rotation.y = -0.35;
        group.add(slat);
      }
    } else if (
      variant.doorStyle === 'open_art_alcove' ||
      variant.doorStyle === 'open_spice_alcove' ||
      variant.doorStyle === 'open_textile_alcove'
    ) {
      // Recessed Open Bazaar Alcove (Art Gallery / Spice Kirana / Saree Carpet Showroom)
      const alcoveW = Math.min(spec.w * 0.46, 2.95);
      const recessBox = new THREE.Mesh(new THREE.BoxGeometry(alcoveW, 2.35, 0.24), darkAlcoveMat);
      recessBox.position.set(wx, 1.85, fz + 0.05);
      const alcoveFrame = new THREE.Mesh(
        new THREE.BoxGeometry(alcoveW + 0.34, 2.55, 0.16),
        sandstoneTrimMat,
      );
      alcoveFrame.position.set(wx, 1.92, fz + 0.02);
      group.add(alcoveFrame, recessBox);

      if (variant.doorStyle === 'open_art_alcove') {
        // Framed Folk Miniature Paintings + Colorful Painted Clay Matka Jars (image_57ff007b.png)
        const artColors = [0xf59e0b, 0x16a34a, 0xe11d48, 0x38bdf8];
        for (let a = 0; a < 4; a++) {
          const ax = wx - alcoveW * 0.32 + (a % 2) * (alcoveW * 0.64);
          const ay = a < 2 ? 2.48 : 1.88;
          const pFrame = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.08), goldTrimMat);
          pFrame.position.set(ax, ay, fz + 0.16);
          const pCanvas = new THREE.Mesh(
            new THREE.BoxGeometry(0.46, 0.34, 0.1),
            new THREE.MeshStandardMaterial({ color: artColors[a], roughness: 0.55 }),
          );
          pCanvas.position.set(ax, ay, fz + 0.165);
          group.add(pFrame, pCanvas);
        }
        // Bright terracotta/turquoise painted pots on shop sill
        for (let m = -1; m <= 1; m++) {
          const pot = new THREE.Mesh(
            new THREE.SphereGeometry(0.18, 9, 8),
            new THREE.MeshStandardMaterial({
              color: m === 0 ? 0x0d9488 : m < 0 ? 0xd97706 : 0xe11d48,
              roughness: 0.5,
            }),
          );
          pot.position.set(wx + m * 0.52, 0.88, fz + 0.24);
          group.add(pot);
        }
      } else if (variant.doorStyle === 'open_spice_alcove') {
        // Spice & Kirana Shelves w/ Jars + Interior Bunting + Bright Spice Mounds (image_aafdda44.png)
        for (const sy of [1.75, 2.25]) {
          const shelf = new THREE.Mesh(new THREE.BoxGeometry(alcoveW - 0.3, 0.07, 0.26), frameMat);
          shelf.position.set(wx, sy, fz + 0.16);
          group.add(shelf);
          for (let j = -2; j <= 2; j++) {
            const jar = new THREE.Mesh(
              new THREE.CylinderGeometry(0.08, 0.08, 0.22, 8),
              new THREE.MeshStandardMaterial({
                color: j % 2 === 0 ? 0xfbbf24 : 0xbae6fd,
                roughness: 0.3,
              }),
            );
            jar.position.set(wx + j * 0.36, sy + 0.15, fz + 0.18);
            group.add(jar);
          }
        }
        // Hanging triangular festival bunting inside top of opening
        for (let b = -3; b <= 3; b++) {
          const flag = new THREE.Mesh(
            new THREE.ConeGeometry(0.11, 0.22, 4),
            b % 2 === 0 ? marigoldMat : crimsonTrimMat,
          );
          flag.rotation.x = Math.PI;
          flag.position.set(wx + b * 0.3, 2.84, fz + 0.22);
          group.add(flag);
        }
        // Turmeric Yellow, Chili Red & Green Spice Mounds in bowls on counter
        const spiceColors = [0xeab308, 0xdc2626, 0x16a34a, 0xf97316];
        for (let sp = 0; sp < 4; sp++) {
          const mound = new THREE.Mesh(
            new THREE.ConeGeometry(0.2, 0.2, 8),
            new THREE.MeshStandardMaterial({ color: spiceColors[sp], roughness: 0.85 }),
          );
          mound.position.set(wx - 0.72 + sp * 0.48, 0.92, fz + 0.28);
          group.add(mound);
        }
      } else {
        // Saree / Carpet Textile Showroom: Vertical Hanging Carpet + Folded Fabric Stacks (image_aafdda44.png)
        const carpet = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, 1.85, 0.08),
          new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.7 }),
        );
        carpet.position.set(wx + alcoveW * 0.22, 1.75, fz + 0.2);
        const carpetDiamond = new THREE.Mesh(
          new THREE.BoxGeometry(0.46, 0.46, 0.1),
          goldTrimMat,
        );
        carpetDiamond.rotation.z = Math.PI / 4;
        carpetDiamond.position.set(wx + alcoveW * 0.22, 1.75, fz + 0.21);
        group.add(carpet, carpetDiamond);

        const clothColors = [0xf59e0b, 0x0d9488, 0xec4899, 0x3b82f6, 0x22c55e];
        for (let f = 0; f < 5; f++) {
          const bolt = new THREE.Mesh(
            new THREE.BoxGeometry(0.72, 0.18, 0.34),
            new THREE.MeshStandardMaterial({ color: clothColors[f], roughness: 0.65 }),
          );
          bolt.position.set(wx - alcoveW * 0.24, 0.92 + f * 0.22, fz + 0.22);
          group.add(bolt);
        }
      }
    } else {
      // Classic Carved Haveli Wooden Door + Sandstone Pillars
      const recess = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.28, 0.12), darkAlcoveMat);
      recess.position.set(wx, 1.78, fz + 0.02);
      const doorPivot = new THREE.Group();
      doorPivot.position.set(wx - 0.71, 1.78, fz + 0.08);
      const door = new THREE.Mesh(new THREE.BoxGeometry(1.42, 2.28, 0.14), frameMat);
      door.position.set(0.71, 0, 0);
      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), goldTrimMat);
      knob.position.set(1.22, -0.06, 0.1);
      doorPivot.add(door, knob);
      group.add(recess, doorPivot);
      activeDoorPivot = doorPivot;
      for (const sx of [-0.82, 0.82]) {
        const pillar = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.13, 2.55, 8),
          sandstoneTrimMat,
        );
        pillar.position.set(wx + sx, 1.92, fz + 0.24);
        group.add(pillar);
      }
    }

    if (activeDoorPivot) {
      group.userData.doorPivot = activeDoorPivot;
    }
    group.userData.doorLocalX = wx;
    group.userData.doorLocalZ = fz + 1.05;
    group.userData.doorKind = spec.id === 'shuu-home' ? 'home' : 'shop';

    // Marigold & Mango-Leaf Toran Garland draped across the doorway lintel
    for (let g = -3; g <= 3; g++) {
      const gx = wx + g * 0.24;
      const dip = Math.cos((g / 3.5) * Math.PI * 0.5) * 0.12;
      const bead = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 7, 7),
        g % 2 === 0 ? marigoldMat : mangoLeafMat,
      );
      bead.position.set(gx, 2.94 - dip, fz + 0.24);
      group.add(bead);
    }
  };

  const numFrontWin = spec.w >= 9 ? 3 : 2;
  for (let i = 0; i < numFrontWin; i++) {
    const wx = (i - (numFrontWin - 1) / 2) * 2.35;
    if (i === Math.floor(numFrontWin / 2) && spec.kind !== 'garage') {
      buildCenterShopfront(wx);
    } else if (variant.windowStyle === 'jharokha_arch') {
      // Ornate Rajasthani Jharokha Arch Window w/ White Lattice & Corbels (image_57ff007b.png)
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.38, 0.22), sandstoneTrimMat);
      winFrame.position.set(wx, 2.56, spec.d * 0.5 + 0.06);
      const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.02, 0.24), windowMat);
      winGlass.position.set(wx, 2.54, spec.d * 0.5 + 0.07);
      const archCrown = new THREE.Mesh(
        new THREE.CylinderGeometry(0.68, 0.68, 0.22, 12, 1, false, 0, Math.PI),
        sandstoneTrimMat,
      );
      archCrown.rotation.z = Math.PI / 2;
      archCrown.rotation.y = Math.PI / 2;
      archCrown.position.set(wx, 3.22, spec.d * 0.5 + 0.08);
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 0.42), sandstoneTrimMat);
      sill.position.set(wx, 1.82, spec.d * 0.5 + 0.16);
      // Carved corbel brackets supporting sill
      for (const cx of [-0.52, 0.52]) {
        const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.34), sandstoneTrimMat);
        corbel.position.set(wx + cx, 1.62, spec.d * 0.5 + 0.14);
        group.add(corbel);
      }
      group.add(winFrame, winGlass, archCrown, sill);
    } else if (variant.windowStyle === 'diamond_grille') {
      // Colonial-Indian Diamond Lattice Upper Window (image_aafdda44.png)
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.32, 1.24, 0.16), sandstoneTrimMat);
      winFrame.position.set(wx, 2.58, spec.d * 0.5 + 0.04);
      const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.96, 0.18), windowMat);
      winGlass.position.set(wx, 2.58, spec.d * 0.5 + 0.05);
      const barA = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 0.2), frameMat);
      barA.rotation.z = 0.72;
      barA.position.set(wx, 2.58, spec.d * 0.5 + 0.06);
      const barB = barA.clone();
      barB.rotation.z = -0.72;
      const sill = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.3), sandstoneTrimMat);
      sill.position.set(wx, 1.9, spec.d * 0.5 + 0.12);
      group.add(winFrame, winGlass, barA, barB, sill);
    } else {
      // Shuttered Painted Haveli Window
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.3, 0.16), frameMat);
      winFrame.position.set(wx, 2.54, spec.d * 0.5 + 0.04);
      const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.0, 0.18), windowMat);
      winGlass.position.set(wx, 2.54, spec.d * 0.5 + 0.05);
      for (const sx of [-0.66, 0.66]) {
        const sh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.26, 0.14), shutterMat);
        sh.position.set(wx + sx, 2.54, spec.d * 0.5 + 0.08);
        group.add(sh);
      }
      group.add(winFrame, winGlass);
    }
  }

  // Side Jharokha arched windows
  for (const sx of [-1, 1]) {
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.15, 1.4), windowMat);
    sideWin.position.set(sx * (spec.w * 0.5 + 0.04), 2.58, 0);
    const sideHood = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 1.7), roofMat);
    sideHood.position.set(sx * (spec.w * 0.5 + 0.2), 3.3, 0);
    sideHood.rotation.z = -sx * 0.22;
    group.add(sideWin, sideHood);
  }

  // 5. Traditional Terrace / Hearth Vent (non-garage buildings with pitched roof)
  if (spec.kind !== 'garage' && variant.roofCrownStyle !== 'kangura_watertank') {
    const hearthVent = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.1, 0.95), stoneMat);
    hearthVent.position.set(spec.w * 0.28, spec.h + 1.3, -spec.d * 0.22);
    hearthVent.castShadow = castShadows;
    const ventCap = new THREE.Mesh(new THREE.ConeGeometry(0.75, 0.65, 4), roofMat);
    ventCap.rotation.y = Math.PI / 4;
    ventCap.position.set(spec.w * 0.28, spec.h + 2.6, -spec.d * 0.22);
    group.add(hearthVent, ventCap);
  }

  // Signature Indian architectural crowns per building kind
  if (spec.kind === 'lodge') {
    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(3.3, 4.1, 3.3), wallMat);
    towerBase.position.set(0, spec.h + 3.25, 0);
    towerBase.castShadow = castShadows;
    group.add(towerBase);

    const pavilionBase = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.35, 3.6), sandstoneTrimMat);
    pavilionBase.position.set(0, spec.h + 5.45, 0);
    group.add(pavilionBase);

    for (const px of [-1.25, 1.25]) {
      for (const pz of [-1.25, 1.25]) {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.16, 1.55, 8),
          sandstoneTrimMat,
        );
        col.position.set(px, spec.h + 6.35, pz);
        group.add(col);
      }
    }

    const chhatriEave = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.55, 0.38, 8), roofMat);
    chhatriEave.position.set(0, spec.h + 7.25, 0);
    const onionDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.65, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      sandstoneTrimMat,
    );
    onionDome.scale.set(1, 1.15, 1);
    onionDome.position.set(0, spec.h + 7.45, 0);
    onionDome.castShadow = castShadows;
    const kalashPot = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), goldTrimMat);
    kalashPot.position.set(0, spec.h + 9.45, 0);
    const kalashSpire = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.72, 10), goldTrimMat);
    kalashSpire.position.set(0, spec.h + 9.95, 0);
    group.add(chhatriEave, onionDome, kalashPot, kalashSpire);

    for (let k = -1; k <= 1; k++) {
      const merlon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), sandstoneTrimMat);
      merlon.position.set(k * 1.05, spec.h + 5.68, 1.72);
      group.add(merlon);
    }

    const clockDial = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.88, 0.22, 20),
      new THREE.MeshStandardMaterial({
        color: 0xfff5d6,
        emissive: 0xffd578,
        emissiveIntensity: 0.95,
        roughness: 0.3,
      }),
    );
    clockDial.rotation.x = Math.PI / 2;
    clockDial.position.set(0, spec.h + 4.05, 1.7);
    const clockRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.08, 8, 20), goldTrimMat);
    clockRing.position.set(0, spec.h + 4.05, 1.76);
    group.add(clockDial, clockRing);
  } else if (spec.kind === 'barn') {
    const siloMat = new THREE.MeshStandardMaterial({ color: 0xebd6b7, roughness: 0.74 });
    const silo = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.55, spec.h + 2.0, 12), siloMat);
    silo.position.set(spec.w * 0.5 + 1.35, (spec.h + 2.0) * 0.5, -spec.d * 0.15);
    silo.castShadow = castShadows;
    const siloDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.58, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      roofMat,
    );
    siloDome.position.set(spec.w * 0.5 + 1.35, spec.h + 1.95, -spec.d * 0.15);
    const siloKalash = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 8), goldTrimMat);
    siloKalash.position.set(spec.w * 0.5 + 1.35, spec.h + 3.05, -spec.d * 0.15);
    const loftTrim = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.7, 0.18), sandstoneTrimMat);
    loftTrim.position.set(0, spec.h - 0.6, spec.d * 0.5 + 0.06);
    group.add(silo, siloDome, siloKalash, loftTrim);
  } else if (spec.kind === 'conservatory') {
    const glassDomeMat = new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.25,
      roughness: 0.1,
      metalness: 0.3,
      transparent: true,
      opacity: 0.82,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(Math.min(spec.w, spec.d) * 0.38, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      glassDomeMat,
    );
    dome.position.set(0, spec.h + 1.1, 0);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.65, 8), goldTrimMat);
    finial.position.set(0, spec.h + 1.1 + Math.min(spec.w, spec.d) * 0.38 + 0.25, 0);
    group.add(dome, finial);
  } else if (spec.kind === 'pagoda') {
    const tierWall = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.62, 1.7, spec.d * 0.62), wallMat);
    tierWall.position.set(0, spec.h + 2.0, 0);
    tierWall.castShadow = castShadows;
    const tierDome = new THREE.Mesh(
      new THREE.SphereGeometry(spec.w * 0.34, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      goldTrimMat,
    );
    tierDome.position.set(0, spec.h + 2.85, 0);
    const tierKalash = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.55, 8), goldTrimMat);
    tierKalash.position.set(0, spec.h + 4.05, 0);
    group.add(tierWall, tierDome, tierKalash);
  } else if (spec.kind === 'adobe') {
    const parapet = new THREE.Mesh(new THREE.BoxGeometry(spec.w + 0.5, 0.5, spec.d + 0.5), wallMat);
    parapet.position.set(0, spec.h + 0.2, 0);
    const jharokhaBalcony = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 0.9), sandstoneTrimMat);
    jharokhaBalcony.position.set(0, spec.h - 0.65, spec.d * 0.5 + 0.42);
    const jharokhaCupola = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
      roofMat,
    );
    jharokhaCupola.position.set(0, spec.h + 0.15, spec.d * 0.5 + 0.42);
    group.add(parapet, jharokhaBalcony, jharokhaCupola);
  } else if (spec.kind === 'foundry') {
    const stackMat = new THREE.MeshStandardMaterial({ color: 0x8b3a32, roughness: 0.78 });
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.92, 5.2, 10), stackMat);
    stack.position.set(-spec.w * 0.3, spec.h + 2.4, -spec.d * 0.2);
    stack.castShadow = castShadows;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.35, 10), goldTrimMat);
    band.position.set(-spec.w * 0.3, spec.h + 4.4, -spec.d * 0.2);
    group.add(stack, band);
  } else if (spec.kind === 'observatory_hall') {
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(2.2, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      sandstoneTrimMat,
    );
    dome.position.set(0, spec.h + 1.2, 0);
    const brassArc = new THREE.Mesh(new THREE.TorusGeometry(2.22, 0.09, 8, 20, Math.PI), goldTrimMat);
    brassArc.position.set(0, spec.h + 1.2, 0);
    group.add(dome, brassArc);
  } else if (spec.kind === 'warehouse') {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(spec.w * 0.45, 0.9, spec.d * 0.4), roofMat);
    vent.position.set(0, spec.h + 1.3, 0);
    group.add(vent);
  } else if (spec.kind === 'garage') {
    const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45, metalness: 0.45 });
    const bayMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.48 });
    const bayRecess = new THREE.Mesh(new THREE.BoxGeometry(4.55, 2.85, 0.14), darkAlcoveMat);
    bayRecess.position.set(0, 2.05, spec.d * 0.5 + 0.01);
    group.add(bayRecess);

    const garageDoorPivot = new THREE.Group();
    garageDoorPivot.position.set(0, 3.45, spec.d * 0.5 + 0.06);
    const bayDoor = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.85, 0.18), bayMat);
    bayDoor.position.set(0, -1.4, 0);
    garageDoorPivot.add(bayDoor);

    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(4.95, 3.12, 0.14), doorFrameMat);
    doorFrame.position.set(0, 2.1, spec.d * 0.5 + 0.01);
    group.add(doorFrame);

    for (let s = 0; s < 5; s++) {
      const slat = new THREE.Mesh(
        new THREE.BoxGeometry(4.36, 0.08, 0.24),
        s % 2 === 0 ? marigoldMat : doorFrameMat,
      );
      slat.position.set(0, -2.45 + s * 0.52, 0.02);
      garageDoorPivot.add(slat);
    }
    group.add(garageDoorPivot);
    group.userData.doorPivot = garageDoorPivot;
    group.userData.doorLocalX = 0;
    group.userData.doorLocalZ = spec.d * 0.5 + 1.3;
    group.userData.doorKind = 'garage';

    for (let f = -3; f <= 3; f++) {
      const flag = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.36, 4),
        f % 3 === 0 ? marigoldMat : f % 3 === 1 ? crimsonTrimMat : mangoLeafMat,
      );
      flag.rotation.x = Math.PI;
      flag.position.set(f * 0.72, 4.46, spec.d * 0.5 + 0.36);
      group.add(flag);
    }

    const floodLightMat = new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffd578,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    for (const lx of [-1.6, 1.6]) {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.55), doorFrameMat);
      arm.position.set(lx, 3.65, spec.d * 0.5 + 0.36);
      const hood = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 10), goldTrimMat);
      hood.position.set(lx, 3.55, spec.d * 0.5 + 0.62);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), floodLightMat);
      bulb.position.set(lx, 3.45, spec.d * 0.5 + 0.62);
      group.add(arm, hood, bulb);
    }

    const drumRedMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.45, metalness: 0.25 });
    const drumBlueMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45, metalness: 0.25 });
    const tirePropMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.88 });

    const drum1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.88, 12), drumRedMat);
    drum1.position.set(-3.2, 0.44, spec.d * 0.5 + 0.55);
    drum1.castShadow = castShadows;
    const drum2 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.88, 12), drumBlueMat);
    drum2.position.set(-2.55, 0.44, spec.d * 0.5 + 0.65);
    drum2.castShadow = castShadows;

    const spareTire1 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.14, 8, 14), tirePropMat);
    spareTire1.position.set(3.25, 0.34, spec.d * 0.5 + 0.48);
    spareTire1.rotation.x = 0.22;
    const spareTire2 = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.14, 8, 14), tirePropMat);
    spareTire2.position.set(3.28, 0.66, spec.d * 0.5 + 0.52);
    spareTire2.rotation.x = 0.18;

    const toolbox = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.55, 0.48), drumRedMat);
    toolbox.position.set(2.55, 0.28, spec.d * 0.5 + 0.52);
    toolbox.castShadow = castShadows;

    group.add(drum1, drum2, spareTire1, spareTire2, toolbox);
  }

  // 6. Unique Non-Repeating Shop Signboard + Plastered Street Posters + Varied Awnings + Ground Props
  const shopBoardTex = getIndianShopBoardTexture(variant.shop);
  if (shopBoardTex) {
    const boardW = Math.min(spec.w * 0.68, 5.3);
    const boardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(boardW + 0.24, 1.02, 0.14),
      variant.shop.style === 'white_black' ? sandstoneTrimMat : frameMat,
    );
    const boardY = spec.kind === 'garage' ? 3.92 : 3.98;
    const boardZ = spec.d * 0.5 + 0.2;
    boardFrame.position.set(0, boardY, boardZ);
    const boardFace = new THREE.Mesh(
      new THREE.PlaneGeometry(boardW, 0.84),
      new THREE.MeshStandardMaterial({
        map: shopBoardTex,
        roughness: 0.42,
      }),
    );
    boardFace.position.set(0, boardY, boardZ + 0.08);
    group.add(boardFrame, boardFace);
  }

  // Varied Indian local street posters along front corners & side walls (count & positions vary per building)
  for (let p = 0; p < variant.posterCount; p++) {
    const pTex = getIndianLocalPosterTexture(variant.posterOffset + p * 5);
    if (!pTex) continue;
    const posterMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.62 });
    const frontX = (p % 2 === 0 ? -1 : 1) * (spec.w * 0.37);
    if (Math.abs(frontX) > 1.45 && p < 2) {
      const fPoster = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.1), posterMat);
      fPoster.position.set(frontX, 1.48 + (p % 2) * 0.16, spec.d * 0.5 + 0.07);
      group.add(fPoster);
    }
    const sideSide = p % 2 === 0 ? -1 : 1;
    const sPoster = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 1.38), posterMat);
    sPoster.rotation.y = sideSide * (Math.PI / 2);
    sPoster.position.set(
      sideSide * (spec.w * 0.5 + 0.07),
      2.1 + (p === 2 ? 0.3 : 0),
      (p - 1) * Math.min(1.5, spec.d * 0.22),
    );
    group.add(sPoster);
  }

  // Varied Storefront Fascia / Canopy + Street-Front Props (gaddi cushions, tapri bench, spice sacks, matkas)
  if (spec.kind !== 'garage') {
    const awningW = Math.min(spec.w * 0.66, 4.9);
    if (variant.awningStyle === 'rounded_fascia') {
      const archFascia = new THREE.Mesh(new THREE.BoxGeometry(awningW, 0.72, 0.28), marigoldMat);
      archFascia.position.set(0, 3.28, spec.d * 0.5 + 0.22);
      const trimArch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 0.95, 0.32, 12, 1, false, 0, Math.PI),
        crimsonTrimMat,
      );
      trimArch.rotation.z = Math.PI / 2;
      trimArch.rotation.y = Math.PI / 2;
      trimArch.position.set(0, 2.94, spec.d * 0.5 + 0.24);
      group.add(archFascia, trimArch);
    } else if (variant.awningStyle === 'crimson_gold_fascia') {
      const mainBand = new THREE.Mesh(new THREE.BoxGeometry(awningW, 0.78, 0.28), crimsonTrimMat);
      mainBand.position.set(0, 3.26, spec.d * 0.5 + 0.22);
      const goldBorder = new THREE.Mesh(new THREE.BoxGeometry(awningW + 0.14, 0.12, 0.32), goldTrimMat);
      goldBorder.position.set(0, 3.64, spec.d * 0.5 + 0.22);
      group.add(mainBand, goldBorder);
    } else if (variant.awningStyle === 'corrugated_tapri') {
      const shedMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55, metalness: 0.38 });
      const shed = new THREE.Mesh(new THREE.BoxGeometry(awningW, 0.08, 1.32), shedMat);
      shed.position.set(0, 3.18, spec.d * 0.5 + 0.68);
      shed.rotation.x = 0.24;
      group.add(shed);
    } else {
      const numStrips = 5;
      const stripW = awningW / numStrips;
      for (let s = 0; s < numStrips; s++) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(stripW, 0.1, 1.18),
          s % 2 === 0 ? marigoldMat : crimsonTrimMat,
        );
        strip.position.set(
          -awningW * 0.5 + stripW * (s + 0.5),
          3.22,
          spec.d * 0.5 + 0.64,
        );
        strip.rotation.x = 0.24;
        group.add(strip);
      }
    }

    // Distinct Sidewalk Props (no repeating across adjacent buildings)
    if (variant.frontPropStyle === 'gaddi_cushions') {
      // Blue stepped seating & colorful bolster cushions from image_57ff007b.png
      const gaddiBase = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.36, 0.68), skyDoorMat);
      gaddiBase.position.set(spec.w * 0.26, 0.52, spec.d * 0.5 + 0.55);
      group.add(gaddiBase);
      const cushionPalette = [0xe11d48, 0xf59e0b, 0x16a34a];
      for (let c = 0; c < 3; c++) {
        const cushion = new THREE.Mesh(
          new THREE.BoxGeometry(0.4, 0.28, 0.22),
          new THREE.MeshStandardMaterial({ color: cushionPalette[c], roughness: 0.72 }),
        );
        cushion.position.set(spec.w * 0.26 - 0.45 + c * 0.45, 0.82, spec.d * 0.5 + 0.38);
        cushion.rotation.x = -0.22;
        group.add(cushion);
      }
    } else if (variant.frontPropStyle === 'tapri_bench') {
      // Brick-pier wooden tapri bench + stack of terracotta kulhads from image_be7c1ce2.png
      const bx = -spec.w * 0.25;
      const bz = spec.d * 0.5 + 0.82;
      for (const px of [-0.68, 0.68]) {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.36), brickMat);
        pier.position.set(bx + px, 0.18, bz);
        group.add(pier);
      }
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.08, 0.44), frameMat);
      plank.position.set(bx, 0.39, bz);
      group.add(plank);
      for (let k = 0; k < 4; k++) {
        const kulhad = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.045, 0.12, 7),
          new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.88 }),
        );
        kulhad.position.set(bx - 0.25 + k * 0.14, 0.49, bz);
        group.add(kulhad);
      }
    } else if (variant.frontPropStyle === 'spice_sacks') {
      // Open burlap sacks overflowing with turmeric yellow & chili red spices (image_aafdda44.png)
      const sackMat = new THREE.MeshStandardMaterial({ color: 0xb58d63, roughness: 0.92 });
      for (const [ox, spColor] of [
        [-1.45, 0xeab308],
        [-0.98, 0xdc2626],
      ] as Array<[number, number]>) {
        const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.46, 9), sackMat);
        sack.position.set(ox, 0.23, spec.d * 0.5 + 0.62);
        const mound = new THREE.Mesh(
          new THREE.SphereGeometry(0.21, 8, 6),
          new THREE.MeshStandardMaterial({ color: spColor, roughness: 0.88 }),
        );
        mound.position.set(ox, 0.46, spec.d * 0.5 + 0.62);
        group.add(sack, mound);
      }
    } else {
      // Terracotta Matka drinking-water clay pot + brass stand
      const matkaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
      const matkaPot = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), matkaMat);
      matkaPot.position.set(-1.55, 0.86, spec.d * 0.5 + 0.48);
      const matkaLid = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.08, 8), crimsonTrimMat);
      matkaLid.position.set(-1.55, 1.1, spec.d * 0.5 + 0.48);
      group.add(matkaPot, matkaLid);
    }
  }

  // Dedicated golden porch sign & warm lantern for player's own home in Town 1
  if (spec.id === 'shuu-home') {
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sCtx = signCanvas.getContext('2d')!;
    sCtx.fillStyle = '#0f3f3a';
    sCtx.fillRect(0, 0, 512, 128);
    sCtx.strokeStyle = '#fbbf24';
    sCtx.lineWidth = 10;
    sCtx.strokeRect(8, 8, 496, 112);
    sCtx.fillStyle = '#fef3c7';
    sCtx.font = 'bold 54px sans-serif';
    sCtx.textAlign = 'center';
    sCtx.textBaseline = 'middle';
    sCtx.fillText('MY HOME · मेरा घर', 256, 66);
    const signTex = new THREE.CanvasTexture(signCanvas);
    signTex.colorSpace = THREE.SRGBColorSpace;
    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 0.85),
      new THREE.MeshBasicMaterial({ map: signTex }),
    );
    signBoard.position.set(0, spec.h - 0.15, spec.d * 0.5 + 0.42);
    const signBack = new THREE.Mesh(
      new THREE.BoxGeometry(3.55, 0.98, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x0f3f3a, roughness: 0.6 }),
    );
    signBack.position.set(0, spec.h - 0.15, spec.d * 0.5 + 0.35);
    const porchBulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 10, 10),
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfbbf24,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      }),
    );
    porchBulb.position.set(0, 3.25, spec.d * 0.5 + 0.52);
    const homeDoorRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.48, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      }),
    );
    homeDoorRing.rotation.x = -Math.PI / 2;
    homeDoorRing.position.set(0, 0.05, spec.d * 0.5 + 1.15);
    group.add(signBack, signBoard, porchBulb, homeDoorRing);
  }

  return group;
}

export function createPalmTreeMesh(scale: number, castShadows: boolean): THREE.Group {
  const group = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.86 });
  const frondMat = new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.72 });

  for (let i = 0; i < 6; i++) {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.22 - i * 0.015, 0.27 - i * 0.015, 0.9, 8), trunkMat);
    seg.position.set(i * 0.08, 0.45 + i * 0.82, 0);
    seg.rotation.z = -0.06;
    seg.castShadow = castShadows;
    group.add(seg);
  }
  const crown = new THREE.Group();
  crown.position.set(0.45, 5.1, 0);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const frond = new THREE.Mesh(new THREE.ConeGeometry(0.42, 2.3, 5), frondMat);
    frond.rotation.z = -Math.PI * 0.36;
    frond.position.set(Math.cos(ang) * 0.95, 0.1, Math.sin(ang) * 0.95);
    frond.rotation.y = -ang;
    frond.castShadow = castShadows;
    crown.add(frond);
  }
  group.add(crown);
  group.scale.setScalar(scale);
  return group;
}

export function createCactusMesh(scale: number, castShadows: boolean): THREE.Group {
  const group = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0x3b7d48, roughness: 0.78 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 2.8, 10), mat);
  body.position.y = 1.4;
  body.castShadow = castShadows;
  const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mat);
  topCap.position.y = 2.8;
  const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.1, 8), mat);
  armL.position.set(0.46, 1.7, 0);
  const armLBase = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.32), mat);
  armLBase.position.set(0.25, 1.25, 0);
  const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.95, 8), mat);
  armR.position.set(-0.44, 2.0, 0);
  const armRBase = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.3, 0.3), mat);
  armRBase.position.set(-0.24, 1.62, 0);
  group.add(body, topCap, armL, armLBase, armR, armRBase);
  group.scale.setScalar(scale);
  return group;
}

export function createHayBaleMesh(scale: number, castShadows: boolean): THREE.Group {
  const group = new THREE.Group();
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.9 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.8 });
  const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 1.1, 14), hayMat);
  bale.rotation.z = Math.PI / 2;
  bale.position.y = 0.68;
  bale.castShadow = castShadows;
  const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.12, 14), tieMat);
  tie.rotation.z = Math.PI / 2;
  tie.position.y = 0.68;
  group.add(bale, tie);
  group.scale.setScalar(scale);
  return group;
}

export function createCargoCrateMesh(scale: number, castShadows: boolean): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5b3c, roughness: 0.8 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.5 });
  const crate = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.05, 1.15), woodMat);
  crate.position.y = 0.525;
  crate.castShadow = castShadows;
  const band = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.18, 1.2), ironMat);
  band.position.y = 0.525;
  group.add(crate, band);
  group.scale.setScalar(scale);
  return group;
}

export interface TownLandmarkRig {
  kind: LandmarkKind;
  group: THREE.Group;
  fountain?: FountainRig;
  spinTarget?: THREE.Object3D;
  secondarySpin?: THREE.Object3D;
  steamOrbs?: THREE.Mesh[];
}

export function createTownLandmarkMesh(
  kind: LandmarkKind,
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
): TownLandmarkRig {
  if (kind === 'fountain') {
    const fountain = createFountainMesh(contactShadowTex, castShadows);
    return { kind, group: fountain.group, fountain };
  }

  const group = new THREE.Group();

  if (kind === 'lighthouse') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x5f6d7e, roughness: 0.9 });
    const trimStoneMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf6f8fb, roughness: 0.62 });
    const redMat = new THREE.MeshStandardMaterial({ color: 0xc83a2e, roughness: 0.52 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.42, metalness: 0.72 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.78 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.24, metalness: 0.85 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0xfef08a,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.18,
      transparent: true,
      opacity: 0.36,
    });
    const fresnelMat = new THREE.MeshStandardMaterial({
      color: 0xfffbe0,
      emissive: 0xffe066,
      emissiveIntensity: 3.0,
      roughness: 0.12,
    });
    const warmWindowMat = new THREE.MeshStandardMaterial({
      color: 0xffd578,
      emissive: 0xffb347,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    });

    // 1. Stepped rocky seawall & octagonal masonry foundation plinth
    const baseRock = new THREE.Mesh(new THREE.CylinderGeometry(2.85, 3.4, 1.15, 10), rockMat);
    baseRock.position.y = 0.575;
    baseRock.castShadow = castShadows;
    baseRock.receiveShadow = true;
    group.add(baseRock);

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.25, 0.7, 12), trimStoneMat);
    plinth.position.y = 1.45;
    plinth.castShadow = castShadows;
    group.add(plinth);

    // Timber entry doorway + warm porch sconce
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.45, 0.35), ironMat);
    doorFrame.position.set(0, 1.9, 1.88);
    const doorRecess = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.25, 0.38), copperMat);
    doorRecess.position.set(0, 1.85, 1.9);
    const sconce = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), warmWindowMat);
    sconce.position.set(0, 2.75, 2.08);
    group.add(doorFrame, doorRecess, sconce);

    // 2. Tapered masonry tower tiers + stone collar moldings + spiral staircase portholes
    const tier1 = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.95, 2.5, 16), whiteMat);
    tier1.position.y = 2.85;
    tier1.castShadow = castShadows;
    const band1 = new THREE.Mesh(new THREE.TorusGeometry(1.64, 0.08, 8, 18), trimStoneMat);
    band1.rotation.x = Math.PI / 2;
    band1.position.y = 4.1;

    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.62, 2.35, 16), redMat);
    tier2.position.y = 5.25;
    tier2.castShadow = castShadows;
    const band2 = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.08, 8, 18), trimStoneMat);
    band2.rotation.x = Math.PI / 2;
    band2.position.y = 6.42;

    const tier3 = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.36, 2.2, 16), whiteMat);
    tier3.position.y = 7.5;
    tier3.castShadow = castShadows;
    group.add(tier1, band1, tier2, band2, tier3);

    // Ascending porthole windows spiralling up the lighthouse wall
    for (let w = 0; w < 3; w++) {
      const ang = w * 1.1 - 0.55;
      const wy = 3.2 + w * 2.05;
      const wr = 1.72 - w * 0.24;
      const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 12), ironMat);
      frame.rotation.x = Math.PI / 2;
      frame.rotation.z = -ang;
      frame.position.set(Math.sin(ang) * wr, wy, Math.cos(ang) * wr);
      const pane = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.17, 10), warmWindowMat);
      pane.rotation.x = Math.PI / 2;
      pane.rotation.z = -ang;
      pane.position.set(Math.sin(ang) * wr, wy, Math.cos(ang) * wr);
      group.add(frame, pane);
    }

    // 3. Corbelled observation gallery deck & wrought-iron guardrail
    const corbel = new THREE.Mesh(new THREE.CylinderGeometry(1.62, 1.15, 0.45, 16), trimStoneMat);
    corbel.position.y = 8.75;
    const galleryFloor = new THREE.Mesh(new THREE.CylinderGeometry(1.68, 1.68, 0.22, 16), ironMat);
    galleryFloor.position.y = 9.05;
    group.add(corbel, galleryFloor);

    const railRing = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.045, 6, 20), ironMat);
    railRing.rotation.x = Math.PI / 2;
    railRing.position.y = 9.58;
    const midRail = new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.03, 6, 20), ironMat);
    midRail.rotation.x = Math.PI / 2;
    midRail.position.y = 9.34;
    group.add(railRing, midRail);
    for (let p = 0; p < 10; p++) {
      const ang = (p / 10) * Math.PI * 2;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.48, 6), ironMat);
      post.position.set(Math.cos(ang) * 1.58, 9.36, Math.sin(ang) * 1.58);
      group.add(post);
    }

    // 4. Glass Lantern Room with 8 cast-iron mullions, base collar & cupola dome
    const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.12, 0.34, 14), ironMat);
    lanternBase.position.y = 9.32;
    const glassCylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.98, 0.98, 1.32, 16, 1, true), glassMat);
    glassCylinder.position.y = 10.12;
    const lanternCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.04, 0.2, 14), ironMat);
    lanternCollar.position.y = 10.82;
    group.add(lanternBase, glassCylinder, lanternCollar);

    for (let m = 0; m < 8; m++) {
      const ang = (m / 8) * Math.PI * 2;
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.34, 0.08), ironMat);
      mullion.position.set(Math.cos(ang) * 1.0, 10.12, Math.sin(ang) * 1.0);
      mullion.rotation.y = -ang;
      group.add(mullion);
    }

    const roofDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.08, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      redMat,
    );
    roofDome.position.y = 10.86;
    const cupolaVent = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.38, 10), copperMat);
    cupolaVent.position.y = 11.98;
    const finialBall = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), brassMat);
    finialBall.position.y = 12.28;
    const spireRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 0.72, 6), ironMat);
    spireRod.position.y = 12.66;
    group.add(roofDome, cupolaVent, finialBall, spireRod);

    // Warm interior lantern room glow
    const lanternPointLight = new THREE.PointLight(0xffe184, 9.5, 16, 1.6);
    lanternPointLight.position.set(0, 10.12, 0);
    group.add(lanternPointLight);

    // 5. Rotating Brass Fresnel Optics + Feathered Volumetric Sweeping Light Beams + Real SpotLight
    const spinTarget = new THREE.Group();
    spinTarget.position.y = 10.12;

    const beaconLamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), fresnelMat);
    const lensDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.52, 0.74, 14), brassMat);
    lensDrum.scale.set(0.75, 1, 0.85);
    spinTarget.add(lensDrum, beaconLamp);

    // Dual opposing Fresnel bullseye lenses & soft glowing aperture halos
    for (const dirSign of [1, -1]) {
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.065, 8, 16), brassMat);
      bezel.position.set(0, 0, dirSign * 0.44);
      const lensCore = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), fresnelMat);
      lensCore.position.set(0, 0, dirSign * 0.46);
      if (dirSign < 0) lensCore.rotation.y = Math.PI;
      spinTarget.add(bezel, lensCore);
    }

    const beamTex = getVolumetricBeamTexture();

    // Inner intense beam + outer soft atmospheric haze cone tilted 5 deg downward over harbor
    const innerBeamGeo = new THREE.CylinderGeometry(0.3, 3.4, 24, 24, 1, true);
    innerBeamGeo.rotateX(-Math.PI / 2);
    innerBeamGeo.translate(0, 0, 12.4);

    const outerBeamGeo = new THREE.CylinderGeometry(0.42, 5.4, 29, 24, 1, true);
    outerBeamGeo.rotateX(-Math.PI / 2);
    outerBeamGeo.translate(0, 0, 14.8);

    const innerBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfff2a8,
      map: beamTex,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const outerBeamMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      map: beamTex,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });

    const addBeaconWing = (yaw: number) => {
      const wing = new THREE.Group();
      wing.rotation.y = yaw;
      wing.rotation.x = 0.11; // slight downward sweep onto harbor roads & ocean
      wing.add(new THREE.Mesh(innerBeamGeo, innerBeamMat));
      wing.add(new THREE.Mesh(outerBeamGeo, outerBeamMat));
      spinTarget.add(wing);
    };
    addBeaconWing(0);
    addBeaconWing(Math.PI);

    // Real dynamic sweeping SpotLights projecting warm golden light onto snow & pier water
    const makeSweepSpot = (zDir: number) => {
      const spot = new THREE.SpotLight(0xffe694, 48, 52, 0.42, 0.85, 1.3);
      spot.castShadow = false;
      spot.position.set(0, 0, zDir * 0.6);
      const target = new THREE.Object3D();
      target.position.set(0, -4.4, zDir * 24);
      spinTarget.add(spot, target);
      spot.target = target;
    };
    makeSweepSpot(1);
    makeSweepSpot(-1);

    group.add(spinTarget);
    return { kind, group, spinTarget };
  }

  if (kind === 'windmill') {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xd6c7b2, roughness: 0.84 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 });
    const sailMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 });

    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.5, 6.2, 12), stoneMat);
    base.position.y = 3.1;
    base.castShadow = castShadows;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(2.25, 2.2, 12), roofMat);
    cap.position.y = 7.3;
    cap.castShadow = castShadows;
    group.add(base, cap);

    const spinTarget = new THREE.Group();
    spinTarget.position.set(0, 5.6, 2.05);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.6, 10), woodMat);
    hub.rotation.x = Math.PI / 2;
    spinTarget.add(hub);
    for (let i = 0; i < 4; i++) {
      const bladeArm = new THREE.Group();
      bladeArm.rotation.z = (i * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.2, 0.14), woodMat);
      spar.position.y = 2.1;
      const cloth = new THREE.Mesh(new THREE.BoxGeometry(0.88, 3.2, 0.06), sailMat);
      cloth.position.set(0.38, 2.3, 0.05);
      bladeArm.add(spar, cloth);
      spinTarget.add(bladeArm);
    }
    group.add(spinTarget);
    return { kind, group, spinTarget };
  }

  if (kind === 'canal') {
    // Three charming arched canal bridges across the central waterway + floating flower barge
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5b3c, roughness: 0.78 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xbe185d, roughness: 0.6 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xf1ebe4, roughness: 0.8 });

    for (const bz of [-23.5, 0, 33]) {
      const deck = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.36, 6.2), deckMat);
      deck.position.set(0, 0.32, bz);
      deck.receiveShadow = true;
      group.add(deck);
      for (const rz of [-2.85, 2.85]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.72, 0.24), railMat);
        rail.position.set(0, 0.72, bz + rz);
        rail.castShadow = castShadows;
        group.add(rail);
      }
    }

    const boat = new THREE.Group();
    boat.position.set(0, 0.18, 15);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.45, 3.8), woodMat);
    const blossomPile = new THREE.Mesh(
      new THREE.SphereGeometry(0.8, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.75 }),
    );
    blossomPile.scale.set(1, 0.55, 1.4);
    blossomPile.position.y = 0.25;
    boat.add(hull, blossomPile);
    group.add(boat);
    return { kind, group, spinTarget: boat };
  }

  if (kind === 'oasis') {
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xe6c88a, roughness: 0.9 });
    const poolMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0284c7,
      emissiveIntensity: 0.35,
      roughness: 0.08,
      metalness: 0.28,
    });
    const rockMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.88 });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.58, 8, 20), sandMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.14;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.35, 0.16, 24), poolMat);
    pool.position.y = 0.12;
    group.add(rim, pool);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), rockMat);
      stone.position.set(Math.cos(a) * 3.55, 0.26, Math.sin(a) * 3.55);
      group.add(stone);
    }
    return { kind, group };
  }

  if (kind === 'hotsprings') {
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
    const glowPoolMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.95,
      roughness: 0.1,
    });
    const steamMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });

    const pool = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.4, 0.25, 20), glowPoolMat);
    pool.position.y = 0.14;
    group.add(pool);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), rockMat);
      b.position.set(Math.cos(a) * 3.35, 0.36, Math.sin(a) * 3.35);
      b.castShadow = castShadows;
      group.add(b);
    }
    const steamOrbs: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 8), steamMat);
      orb.position.set(Math.cos(i) * 1.4, 0.8 + i * 0.4, Math.sin(i) * 1.4);
      steamOrbs.push(orb);
      group.add(orb);
    }
    return { kind, group, steamOrbs };
  }

  if (kind === 'sawmill') {
    const timberMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.84 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
    const sawMat = new THREE.MeshStandardMaterial({ color: 0xdce4ec, roughness: 0.2, metalness: 0.9 });
    const shed = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.4, 4.2), timberMat);
    shed.position.y = 1.7;
    shed.castShadow = castShadows;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.4, 2.0, 4), ironMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.4;
    group.add(shed, roof);

    const spinTarget = new THREE.Group();
    spinTarget.position.set(2.45, 1.85, 0);
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.42, 12), timberMat);
    wheel.rotation.z = Math.PI / 2;
    const sawBlade = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 0.12, 16), sawMat);
    sawBlade.rotation.z = Math.PI / 2;
    sawBlade.position.x = 0.25;
    spinTarget.add(wheel, sawBlade);
    group.add(spinTarget);
    return { kind, group, spinTarget };
  }

  // 'observatory' (Town 8 Starlight Citadel)
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.82,
  });
  const domeMat = new THREE.MeshStandardMaterial({
    color: 0x4c1d95,
    emissive: 0x6d28d9,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.55,
  });

  const podium = new THREE.Mesh(new THREE.CylinderGeometry(3.6, 4.0, 1.4, 16), marbleMat);
  podium.position.y = 0.7;
  podium.castShadow = castShadows;
  const rotunda = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.9, 3.4, 16), marbleMat);
  rotunda.position.y = 3.1;
  rotunda.castShadow = castShadows;
  group.add(podium, rotunda);

  const spinTarget = new THREE.Group();
  spinTarget.position.y = 4.8;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2.75, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
    domeMat,
  );
  const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.45, 3.4, 12), brassMat);
  scope.rotation.x = Math.PI / 3;
  scope.position.set(0, 1.45, 1.75);
  spinTarget.add(dome, scope);
  group.add(spinTarget);
  return { kind, group, spinTarget };
}

export interface DestructibleRig {
  root: THREE.Group;
  pivot: THREE.Group;
  hpBarGroup: THREE.Group;
  hpFillMesh: THREE.Mesh;
  hpFillMat: THREE.MeshBasicMaterial;
}

function createPropHpBar(yOffset: number): {
  hpBarGroup: THREE.Group;
  hpFillMesh: THREE.Mesh;
  hpFillMat: THREE.MeshBasicMaterial;
} {
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, yOffset, 0);
  hpBarGroup.visible = false;

  const barW = 1.65;
  const barH = 0.22;
  const bgMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(barW + 0.14, barH + 0.12),
    new THREE.MeshBasicMaterial({
      color: 0x0f172a,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthTest: false,
    }),
  );
  bgMesh.renderOrder = 20;

  const fillGeo = new THREE.PlaneGeometry(barW, barH);
  fillGeo.translate(barW * 0.5, 0, 0);
  const hpFillMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    side: THREE.DoubleSide,
    depthTest: false,
  });
  const hpFillMesh = new THREE.Mesh(fillGeo, hpFillMat);
  hpFillMesh.position.set(-barW * 0.5, 0, 0.01);
  hpFillMesh.renderOrder = 21;

  hpBarGroup.add(bgMesh, hpFillMesh);
  return { hpBarGroup, hpFillMesh, hpFillMat };
}

export function createPineTreeMesh(scale: number, castShadows: boolean): DestructibleRig {
  const root = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.9 });
  const pineMat = new THREE.MeshStandardMaterial({ color: 0x2b5842, roughness: 0.82 });
  pineMat.userData.isTreeFoliage = true;
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf1f7fc, roughness: 0.85 });

  // Ground stump stays planted when upper tree snaps & falls
  const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.36, 0.58, 7), trunkMat);
  stump.position.y = 0.29;
  stump.castShadow = castShadows;
  stump.receiveShadow = true;
  root.add(stump);

  // Upper trunk & canopy pivot at break height (y = 0.54)
  const pivot = new THREE.Group();
  pivot.position.y = 0.54;
  root.add(pivot);

  const upperTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.29, 0.92, 7), trunkMat);
  upperTrunk.position.y = 0.44;
  upperTrunk.castShadow = castShadows;
  pivot.add(upperTrunk);

  const tiers = [
    { r: 1.55, h: 2.1, y: 1.56 },
    { r: 1.25, h: 1.85, y: 2.81 },
    { r: 0.88, h: 1.6, y: 3.91 },
  ];
  tiers.forEach((t) => {
    const foliage = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 8), pineMat);
    foliage.position.y = t.y;
    foliage.castShadow = castShadows;
    foliage.receiveShadow = true;
    pivot.add(foliage);

    const snowTip = new THREE.Mesh(
      new THREE.ConeGeometry(t.r * 0.68, t.h * 0.45, 8),
      snowMat,
    );
    snowTip.position.y = t.y + t.h * 0.3;
    snowTip.userData.winterOnly = true;
    pivot.add(snowTip);
  });

  const { hpBarGroup, hpFillMesh, hpFillMat } = createPropHpBar(5.85);
  root.add(hpBarGroup);
  root.scale.setScalar(scale);

  return { root, pivot, hpBarGroup, hpFillMesh, hpFillMat };
}

export function createStreetLampMesh(castShadows: boolean): THREE.Group {
  const group = new THREE.Group();
  const lampIdx = streetLampCounter++;
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x262f3a,
    roughness: 0.45,
    metalness: 0.75,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.65,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: 0xffb84d,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 0.5, 8), ironMat);
  base.position.y = 0.25;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 8), ironMat);
  pole.position.y = 2.05;
  pole.castShadow = castShadows;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 12), goldAccentMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 3.55;
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 10), glowMat);
  lantern.position.y = 3.95;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.28, 8), ironMat);
  cap.position.y = 4.26;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), goldAccentMat);
  finial.position.y = 4.44;

  // Classic Indian local poster wrapped/mounted on street lamp pole (Chai / Dhaba / Kirana / Mela)
  const posterTex = getIndianLocalPosterTexture(lampIdx);
  if (posterTex) {
    const polePoster = new THREE.Mesh(
      new THREE.CylinderGeometry(0.132, 0.132, 0.72, 10),
      new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.6 }),
    );
    polePoster.position.y = 1.88;
    group.add(polePoster);
  }

  group.add(base, pole, collar, lantern, cap, finial);
  return group;
}

export type IndianBazaarStallVariant = 'dhaba' | 'tapri' | 'thela' | 'textile';

export function createIndianDhabaStallMesh(
  variant: IndianBazaarStallVariant,
  castShadows: boolean,
  stallIdx = 0,
): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.82 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.86 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.5 });
  const saffronMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.62 });
  const crimsonMat = new THREE.MeshStandardMaterial({ color: 0xbe123c, roughness: 0.6 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.68 });
  const tealShutterMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.68 });
  const ochreWallMat = new THREE.MeshStandardMaterial({ color: 0xe2a829, roughness: 0.86 });
  const brickMat = new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.92 });
  const tinRoofMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.5, metalness: 0.48 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.28, metalness: 0.78 });
  const clayMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.86 });
  const magentaMat = new THREE.MeshStandardMaterial({ color: 0xdb2777, roughness: 0.68 });
  const navyMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.72 });
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 });

  // Choose a unique signboard & poster per stallIdx so stalls never look repetitive
  const presetOffset = variant === 'tapri' ? 2 : variant === 'textile' ? 4 : variant === 'thela' ? 9 : 5;
  const shopPreset = INDIAN_SHOP_PRESETS[(presetOffset + stallIdx * 3) % INDIAN_SHOP_PRESETS.length];
  const bannerTex = getIndianShopBoardTexture(shopPreset);
  const sidePosterTex = getIndianLocalPosterTexture(stallIdx * 5 + presetOffset);

  if (variant === 'tapri') {
    // Tea Tapri inspired by image_be7c1ce2.png: mustard wall, turquoise louvered shutter, brick-pier bench & Kulhad pyramid
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.95, 0.22), ochreWallMat);
    backWall.position.set(0, 1.32, -0.52);
    backWall.castShadow = castShadows;
    group.add(backWall);

    const lowerPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.82, 1.1), ochreWallMat);
    lowerPlinth.position.set(0, 0.41, 0);
    lowerPlinth.castShadow = castShadows;
    lowerPlinth.receiveShadow = true;
    const counterSlab = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.1, 1.18), tealShutterMat);
    counterSlab.position.set(0, 0.86, 0.02);
    group.add(lowerPlinth, counterSlab);

    // Swung-open turquoise louvered shutter wing on left flank
    const shutterWing = new THREE.Group();
    shutterWing.position.set(-1.14, 1.35, 0.18);
    shutterWing.rotation.y = 0.42;
    const shutterFrame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.55, 0.78), tealShutterMat);
    shutterWing.add(shutterFrame);
    for (let lv = -4; lv <= 4; lv++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.66), darkWoodMat);
      slat.position.set(0.01, lv * 0.14, 0);
      shutterWing.add(slat);
    }
    group.add(shutterWing);

    // Corrugated tin roof canopy with steel brackets
    for (let r = -5; r <= 5; r++) {
      const ridge = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, r % 2 === 0 ? 0.08 : 0.05, 1.68),
        tinRoofMat,
      );
      ridge.position.set(r * 0.23, 2.38, 0.08);
      ridge.rotation.x = 0.1;
      group.add(ridge);
    }
    for (const px of [-1.05, 1.05]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.48, 6), darkWoodMat);
      post.position.set(px, 1.62, 0.52);
      group.add(post);
    }

    // Pyramid of terracotta Kulhad cups on front counter
    for (let row = 0; row < 3; row++) {
      const count = 4 - row;
      for (let k = 0; k < count; k++) {
        const kulhad = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.05, 0.14, 8), clayMat);
        kulhad.position.set(-0.62 + (k + row * 0.5) * 0.18, 0.98 + row * 0.13, 0.34);
        group.add(kulhad);
      }
    }

    // Glowing coal chulha stove + kettle
    const stove = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.22, 10), ironMat);
    stove.position.set(0.45, 1.02, 0.12);
    const ember = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 8, 6),
      new THREE.MeshStandardMaterial({
        color: 0xf97316,
        emissive: 0xea580c,
        emissiveIntensity: 1.5,
        roughness: 0.3,
      }),
    );
    ember.position.set(0.45, 1.12, 0.12);
    const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.19, 0.26, 10), brassMat);
    kettle.position.set(0.45, 1.28, 0.12);
    group.add(stove, ember, kettle);

    // Sidewalk red-brick pier bench directly in front of tapri
    for (const bx of [-0.72, 0.72]) {
      const brickPier = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.34), brickMat);
      brickPier.position.set(bx, 0.17, 0.92);
      brickPier.castShadow = castShadows;
      group.add(brickPier);
    }
    const benchPlank = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.08, 0.42), woodMat);
    benchPlank.position.set(0, 0.38, 0.92);
    benchPlank.castShadow = castShadows;
    group.add(benchPlank);

    if (bannerTex) {
      const banner = new THREE.Mesh(
        new THREE.PlaneGeometry(2.15, 0.5),
        new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.45 }),
      );
      banner.position.set(0, 2.02, -0.39);
      group.add(banner);
    }
    if (sidePosterTex) {
      const pMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.56, 0.68),
        new THREE.MeshStandardMaterial({ map: sidePosterTex, roughness: 0.55 }),
      );
      pMesh.position.set(0.75, 0.44, 0.57);
      group.add(pMesh);
    }
    return group;
  }

  if (variant === 'thela') {
    // Festive Flower & Vegetable Pushcart inspired by image_57ff007b.png: big 8-spoke wooden wheels + floral skirt + woven heaped baskets
    for (const wx of [-0.78, 0.78]) {
      const wheelGrp = new THREE.Group();
      wheelGrp.position.set(wx, 0.44, 0);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 8, 18), woodMat);
      const accentRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 6, 16), tealShutterMat);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 8), crimsonMat);
      hub.rotation.x = Math.PI / 2;
      wheelGrp.add(rim, accentRing, hub);
      for (let sp = 0; sp < 4; sp++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.76, 6), woodMat);
        spoke.rotation.z = (sp * Math.PI) / 4;
        wheelGrp.add(spoke);
      }
      wheelGrp.castShadow = castShadows;
      group.add(wheelGrp);
    }

    // Cart platform deck + scalloped crimson/magenta apron skirt
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.22, 1.28), woodMat);
    deck.position.set(0, 0.88, 0);
    deck.castShadow = castShadows;
    deck.receiveShadow = true;
    const crimsonFascia = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.18, 1.34), crimsonMat);
    crimsonFascia.position.set(0, 0.88, 0);
    group.add(deck, crimsonFascia);

    // Scalloped colorful skirt along front & back edges
    for (let s = -4; s <= 4; s++) {
      const scallop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 0.08, 8),
        s % 2 === 0 ? saffronMat : magentaMat,
      );
      scallop.rotation.x = Math.PI / 2;
      scallop.position.set(s * 0.26, 0.74, 0.65);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 6, 6), creamMat);
      dot.position.set(s * 0.26, 0.74, 0.69);
      group.add(scallop, dot);
    }

    // 6 woven bamboo produce/marigold baskets heaped with colorful mounds
    const moundColors = [0xf97316, 0xd946ef, 0x22c55e, 0xfacc15, 0xef4444, 0x16a34a];
    for (let b = 0; b < 6; b++) {
      const bx = -0.82 + (b % 3) * 0.82;
      const bz = b < 3 ? 0.3 : -0.28;
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.22, 10), clayMat);
      basket.position.set(bx, 1.09, bz);
      const heap = new THREE.Mesh(
        new THREE.SphereGeometry(0.3, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: moundColors[(b + stallIdx) % moundColors.length], roughness: 0.72 }),
      );
      heap.position.set(bx, 1.15, bz);
      group.add(basket, heap);
    }

    // Bamboo canopy frame + marigold toran + side poster
    for (const px of [-1.06, 1.06]) {
      for (const pz of [-0.54, 0.54]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 1.48, 6), woodMat);
        post.position.set(px, 1.72, pz);
        group.add(post);
      }
    }
    for (let s = -2; s <= 2; s++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.5, 0.09, 1.56),
        s % 2 === 0 ? saffronMat : magentaMat,
      );
      strip.position.set(s * 0.48, 2.46, 0);
      group.add(strip);
    }
    if (sidePosterTex) {
      const sPoster = new THREE.Mesh(
        new THREE.PlaneGeometry(0.64, 0.76),
        new THREE.MeshStandardMaterial({ map: sidePosterTex, roughness: 0.5 }),
      );
      sPoster.position.set(1.06, 1.7, 0);
      sPoster.rotation.y = Math.PI / 2;
      group.add(sPoster);
    }
    return group;
  }

  if (variant === 'textile') {
    // Heritage Cloth & Carpet Bazaar inspired by image_aafdda44.png: crimson/gold fascia + hanging geometric carpet + cloth bolts
    const counter = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.78, 1.2), darkWoodMat);
    counter.position.set(0, 0.39, 0);
    counter.castShadow = castShadows;
    counter.receiveShadow = true;
    const coverCloth = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.1, 1.26), crimsonMat);
    coverCloth.position.set(0, 0.8, 0);
    group.add(counter, coverCloth);

    for (const px of [-1.06, 1.06]) {
      for (const pz of [-0.52, 0.52]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1.78, 0.11), darkWoodMat);
        pillar.position.set(px, 1.66, pz);
        group.add(pillar);
      }
    }

    // Crimson & gold fascia header
    const fascia = new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.52, 1.28), crimsonMat);
    fascia.position.set(0, 2.48, 0);
    const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.08, 1.32), brassMat);
    goldTrim.position.set(0, 2.24, 0);
    group.add(fascia, goldTrim);

    if (bannerTex) {
      const board = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 0.44),
        new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.42 }),
      );
      board.position.set(0, 2.48, 0.65);
      group.add(board);
    }

    // Vertical Hanging Geometric Diamond Tapestry Carpet on right bay
    const carpet = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.22, 0.06), crimsonMat);
    carpet.position.set(0.68, 1.56, -0.32);
    const diamondInner = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.075), brassMat);
    diamondInner.rotation.z = Math.PI / 4;
    diamondInner.position.set(0.68, 1.56, -0.31);
    const diamondCenter = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.085), navyMat);
    diamondCenter.rotation.z = Math.PI / 4;
    diamondCenter.position.set(0.68, 1.56, -0.305);
    group.add(carpet, diamondInner, diamondCenter);

    // Stacked colorful rolled cloth / saree bolts on left counter
    const boltMats = [crimsonMat, saffronMat, emeraldMat, blueMat, magentaMat];
    for (let i = 0; i < 5; i++) {
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.62, 10),
        boltMats[(i + stallIdx) % boltMats.length],
      );
      bolt.rotation.z = Math.PI / 2;
      const row = Math.floor(i / 2);
      const col = i % 2;
      bolt.position.set(-0.56 + col * 0.24 - row * 0.06, 0.94 + row * 0.18, 0.1);
      group.add(bolt);
    }

    // Front folded tapestry mats & poster
    if (sidePosterTex) {
      const pMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.66, 0.78),
        new THREE.MeshStandardMaterial({ map: sidePosterTex, roughness: 0.52 }),
      );
      pMesh.position.set(-0.65, 0.42, 0.61);
      group.add(pMesh);
    }
    return group;
  }

  // Default / 'dhaba': Roadside Eatery & Tandoor Counter inspired by image_57ff007b.png
  for (const wx of [-0.92, 0.92]) {
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.06, 8, 14), ironMat);
    wheel.rotation.y = Math.PI / 2;
    wheel.position.set(wx, 0.36, 0);
    wheel.castShadow = castShadows;
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.14, 8), woodMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.36, 0);
    group.add(wheel, hub);
  }

  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.56, 1.25), woodMat);
  counter.position.set(0, 0.84, 0);
  counter.castShadow = castShadows;
  counter.receiveShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 1.32), saffronMat);
  trim.position.set(0, 1.1, 0);
  group.add(counter, trim);

  if (bannerTex) {
    const banner = new THREE.Mesh(
      new THREE.PlaneGeometry(2.08, 0.52),
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.45 }),
    );
    banner.position.set(0, 0.84, 0.64);
    group.add(banner);
  }

  if (sidePosterTex) {
    const sPoster = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.82),
      new THREE.MeshStandardMaterial({ map: sidePosterTex, roughness: 0.55 }),
    );
    sPoster.position.set(0.64, 1.72, 0.52);
    group.add(sPoster);
  }

  for (const px of [-0.98, 0.98]) {
    for (const pz of [-0.54, 0.54]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 1.55, 6), woodMat);
      post.position.set(px, 1.84, pz);
      group.add(post);
    }
  }
  for (let s = -2; s <= 2; s++) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.1, 1.68),
      s % 2 === 0 ? saffronMat : s % 3 === 0 ? emeraldMat : crimsonMat,
    );
    strip.position.set(s * 0.5, 2.6, 0);
    group.add(strip);
  }
  for (let g = -4; g <= 4; g++) {
    const bead = new THREE.Mesh(
      new THREE.SphereGeometry(0.065, 6, 6),
      g % 2 === 0 ? saffronMat : emeraldMat,
    );
    bead.position.set(g * 0.25, 2.47 - Math.cos(g * 0.35) * 0.08, 0.8);
    group.add(bead);
  }

  // Brass Samovar + Clay Matka + Thali Tray + Glowing Warm Lantern
  const samovar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.44, 10), brassMat);
  samovar.position.set(-0.52, 1.36, 0.1);
  const matka = new THREE.Mesh(new THREE.SphereGeometry(0.2, 9, 8), clayMat);
  matka.position.set(0.12, 1.32, -0.1);
  const tray = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.42), brassMat);
  tray.position.set(-0.05, 1.18, 0.3);
  const lampGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 8, 8),
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.5,
      roughness: 0.2,
    }),
  );
  lampGlow.position.set(0, 2.4, 0);
  group.add(samovar, matka, tray, lampGlow);

  return group;
}

export type ParkedIndianVehicleKind = 'auto' | 'cycle' | 'scooter';

/**
 * Builds parked Indian street vehicles inspired by the reference artwork:
 * - 'auto': pink/marigold/teal decorated 3-wheeled auto-rickshaw with blue rims (image_57ff007b.png)
 * - 'cycle': classic Indian steel diamond-frame bicycle with woven carrier basket (image_aafdda44.png)
 * - 'scooter': retro Indian two-wheeler scooter with legshield apron & spare wheel (image_aafdda44.png)
 */
export function createParkedIndianVehicleMesh(
  kind: ParkedIndianVehicleKind,
  castShadows: boolean,
  variantSeed = 0,
): THREE.Group {
  const group = new THREE.Group();
  const seed = Math.abs(Math.floor(variantSeed));

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.24, metalness: 0.78 });
  const seatLeatherMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.78 });
  const headlampMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });

  if (kind === 'auto') {
    const autoPalettes = [
      { body: 0xec4899, trim: 0xfacc15, rim: 0x2563eb, hood: 0xfef3c7 }, // Vibrant Pink + Marigold (image_57ff007b.png)
      { body: 0x15803d, trim: 0xfacc15, rim: 0xf97316, hood: 0xfacc15 }, // Classic Green & Yellow Auto
      { body: 0x0d9488, trim: 0xf97316, rim: 0xe11d48, hood: 0xfffbeb }, // Coastal Teal & Saffron Auto
    ];
    const pal = autoPalettes[seed % autoPalettes.length];
    const bodyMat = new THREE.MeshStandardMaterial({ color: pal.body, roughness: 0.55 });
    const trimMat = new THREE.MeshStandardMaterial({ color: pal.trim, roughness: 0.5 });
    const rimMat = new THREE.MeshStandardMaterial({ color: pal.rim, roughness: 0.42 });
    const hoodMat = new THREE.MeshStandardMaterial({ color: pal.hood, roughness: 0.75 });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.14,
      metalness: 0.18,
      transparent: true,
      opacity: 0.72,
    });

    // 3 Wheels: 1 front fork wheel + 2 rear axle wheels with colorful painted hubs & spoke rings
    const wheelPositions: Array<[number, number]> = [
      [0, 0.95],
      [-0.64, -0.72],
      [0.64, -0.72],
    ];
    for (const [wx, wz] of wheelPositions) {
      const wGrp = new THREE.Group();
      wGrp.position.set(wx, 0.28, wz);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.075, 8, 14), tireMat);
      tire.rotation.y = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.14, 10), rimMat);
      rim.rotation.z = Math.PI / 2;
      const hubStar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 0.04), chromeMat);
      wGrp.add(tire, rim, hubStar);
      wGrp.castShadow = castShadows;
      group.add(wGrp);
    }

    // Sloped front nose + floor pan + decorative painted skirt
    const floorPan = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 1.98), bodyMat);
    floorPan.position.set(0, 0.34, 0.02);
    floorPan.castShadow = castShadows;
    const noseApron = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.86, 0.62), bodyMat);
    noseApron.position.set(0, 0.78, 0.82);
    noseApron.rotation.x = -0.14;
    noseApron.castShadow = castShadows;
    const mudguard = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.56), trimMat);
    mudguard.position.set(0, 0.54, 1.02);
    const headlamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 12), headlampMat);
    headlamp.rotation.x = Math.PI / 2;
    headlamp.position.set(0, 0.78, 1.15);
    group.add(floorPan, noseApron, mudguard, headlamp);

    // Side painted body shells & festive marigold floral strip (image_57ff007b.png)
    const rearShell = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.78, 0.98), bodyMat);
    rearShell.position.set(0, 0.78, -0.58);
    rearShell.castShadow = castShadows;
    for (const sx of [-0.63, 0.63]) {
      const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.96), trimMat);
      sideStripe.position.set(sx, 0.82, -0.58);
      group.add(sideStripe);
    }
    const frontStripe = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.1, 0.05), trimMat);
    frontStripe.position.set(0, 1.04, 1.11);
    const seatBench = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.18, 0.52), seatLeatherMat);
    seatBench.position.set(0, 0.64, -0.45);
    group.add(rearShell, frontStripe, seatBench);

    // Windshield frame + tubular supports + arched canopy roof
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.54, 0.06), glassMat);
    windshield.position.set(0, 1.38, 0.62);
    windshield.rotation.x = -0.18;
    for (const px of [-0.54, 0.54]) {
      const frontPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.88, 6), chromeMat);
      frontPost.position.set(px * 0.86, 1.45, 0.58);
      const rearPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.84, 6), chromeMat);
      rearPost.position.set(px, 1.42, -0.92);
      group.add(frontPost, rearPost);
    }
    const roofCanopy = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 1.68), hoodMat);
    roofCanopy.position.set(0, 1.82, -0.15);
    roofCanopy.castShadow = castShadows;
    const roofCrest = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.1, 1.42), trimMat);
    roofCrest.position.set(0, 1.9, -0.16);
    group.add(windshield, roofCanopy, roofCrest);

    return group;
  }

  if (kind === 'cycle') {
    const cycleColors = [0xdc2626, 0x15803d, 0x1d4ed8];
    const frameColor = cycleColors[seed % cycleColors.length];
    const frameMat = new THREE.MeshStandardMaterial({ color: frameColor, roughness: 0.42, metalness: 0.35 });
    const basketMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });

    // 2 Thin multi-spoke bicycle wheels
    for (const wz of [-0.56, 0.56]) {
      const wGrp = new THREE.Group();
      wGrp.position.set(0, 0.36, wz);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.035, 8, 20), tireMat);
      tire.rotation.y = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.015, 6, 18), chromeMat);
      rim.rotation.y = Math.PI / 2;
      for (let s = 0; s < 4; s++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.58, 4), chromeMat);
        spoke.rotation.x = (s * Math.PI) / 4;
        wGrp.add(spoke);
      }
      wGrp.add(tire, rim);
      wGrp.castShadow = castShadows;
      group.add(wGrp);
    }

    // Diamond Steel Bicycle Frame
    const topTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.68, 6), frameMat);
    topTube.rotation.x = Math.PI / 2;
    topTube.position.set(0, 0.82, 0.04);
    const downTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 6), frameMat);
    downTube.rotation.x = 0.82;
    downTube.position.set(0, 0.58, 0.14);
    const seatPost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.58, 6), frameMat);
    seatPost.rotation.x = -0.22;
    seatPost.position.set(0, 0.66, -0.18);
    const forkPost = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.66, 6), frameMat);
    forkPost.rotation.x = -0.25;
    forkPost.position.set(0, 0.68, 0.44);
    const rearStay = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.54, 6), frameMat);
    rearStay.rotation.x = 0.72;
    rearStay.position.set(0, 0.58, -0.38);

    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.24), seatLeatherMat);
    saddle.position.set(0, 0.96, -0.24);
    const handleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 6), chromeMat);
    handleStem.position.set(0, 1.02, 0.36);
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 6), chromeMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 1.08, 0.36);

    // Classic Indian rear cargo rack + woven delivery basket (image_aafdda44.png)
    const carrierRack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 0.46), chromeMat);
    carrierRack.position.set(0, 0.74, -0.52);
    const rearBasket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.34), basketMat);
    rearBasket.position.set(0, 0.85, -0.54);
    group.add(
      topTube,
      downTube,
      seatPost,
      forkPost,
      rearStay,
      saddle,
      handleStem,
      handleBar,
      carrierRack,
      rearBasket,
    );
    return group;
  }

  // 'scooter': Classic Retro Indian Two-Wheeler Scooter (image_aafdda44.png)
  const scooterColors = [0x0d9488, 0xfef3c7, 0xea580c];
  const scooterMat = new THREE.MeshStandardMaterial({
    color: scooterColors[seed % scooterColors.length],
    roughness: 0.42,
    metalness: 0.2,
  });

  for (const wz of [-0.52, 0.56]) {
    const wGrp = new THREE.Group();
    wGrp.position.set(0, 0.23, wz);
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.065, 8, 14), tireMat);
    tire.rotation.y = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.1, 10), chromeMat);
    rim.rotation.z = Math.PI / 2;
    wGrp.add(tire, rim);
    wGrp.castShadow = castShadows;
    group.add(wGrp);
  }

  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.78), scooterMat);
  floorDeck.position.set(0, 0.26, 0.02);
  const legShield = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.68, 0.2), scooterMat);
  legShield.position.set(0, 0.62, 0.42);
  legShield.rotation.x = -0.18;
  legShield.castShadow = castShadows;
  const fender = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.34), scooterMat);
  fender.position.set(0, 0.36, 0.58);
  const rearBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.42, 0.66), scooterMat);
  rearBody.position.set(0, 0.48, -0.44);
  rearBody.castShadow = castShadows;
  const pillionSeat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.58), seatLeatherMat);
  pillionSeat.position.set(0, 0.74, -0.36);

  const steerNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.34, 8), scooterMat);
  steerNeck.position.set(0, 1.02, 0.36);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.12), scooterMat);
  handle.position.set(0, 1.15, 0.36);
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.06, 10), headlampMat);
  lamp.rotation.x = Math.PI / 2;
  lamp.position.set(0, 1.15, 0.44);
  const spareWheel = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.05, 8, 12), tireMat);
  spareWheel.rotation.y = Math.PI / 2;
  spareWheel.position.set(0.24, 0.48, -0.48);

  group.add(floorDeck, legShield, fender, rearBody, pillionSeat, steerNeck, handle, lamp, spareWheel);
  return group;
}

export function createStreetBuntingSpanMesh(
  ax: number,
  az: number,
  bx: number,
  bz: number,
): THREE.Group {
  const group = new THREE.Group();
  const dx = bx - ax;
  const dz = bz - az;
  const dist = Math.hypot(dx, dz);
  if (dist < 2) return group;

  const angle = Math.atan2(dx, dz);
  group.position.set((ax + bx) * 0.5, 4.35, (az + bz) * 0.5);
  group.rotation.y = angle;

  const colors = [0xf97316, 0xe11d48, 0xfacc15, 0x16a34a, 0x0284c7];
  const mats = colors.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55 }));
  const ropeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });

  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, dist, 5), ropeMat);
  rope.rotation.x = Math.PI / 2;
  group.add(rope);

  const count = Math.max(7, Math.floor(dist / 1.1));
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) / count - 0.5;
    const z = t * (dist * 0.9);
    const sag = Math.cos(t * Math.PI) * 0.34;
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 4), mats[i % mats.length]);
    flag.rotation.x = Math.PI;
    flag.position.set(0, -0.18 - sag, z);
    group.add(flag);
  }

  return group;
}

export function createSnowmanMesh(scale: number, castShadows: boolean): DestructibleRig {
  const root = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xf4f8fc, roughness: 0.82 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xd94338, roughness: 0.65 });
  const hatMat = new THREE.MeshStandardMaterial({ color: 0x232933, roughness: 0.5 });
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf58220, roughness: 0.6 });

  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), snowMat);
  b1.position.y = 0.48;
  b1.castShadow = castShadows;
  root.add(b1);

  const pivot = new THREE.Group();
  pivot.position.y = 0.82;
  root.add(pivot);

  const b2 = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), snowMat);
  b2.position.y = 0.4;
  b2.castShadow = castShadows;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), snowMat);
  head.position.y = 0.94;
  head.castShadow = castShadows;

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 8, 14), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.7;

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 7), carrotMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.94, 0.32);

  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12), hatMat);
  brim.position.y = 1.2;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.34, 12), hatMat);
  crown.position.y = 1.38;

  pivot.add(b2, head, scarf, nose, brim, crown);

  const { hpBarGroup, hpFillMesh, hpFillMat } = createPropHpBar(2.95);
  root.add(hpBarGroup);
  root.scale.setScalar(scale);

  return { root, pivot, hpBarGroup, hpFillMesh, hpFillMat };
}

export function createRampMesh(spec: RampSpec, castShadows: boolean): THREE.Group {
  const group = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.8 });
  const plankMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.1 });
  const darkTrimMat = new THREE.MeshStandardMaterial({ color: 0x2a313b, roughness: 0.6 });
  const snowBermMat = new THREE.MeshStandardMaterial({ color: 0xeef6fc, roughness: 0.85 });

  // Double-sided timber crest wedge so player can launch cleanly along either direction
  const halfLen = spec.length * 0.5;
  const shape = new THREE.Shape();
  shape.moveTo(-halfLen, 0);
  shape.lineTo(0, 0.78);
  shape.lineTo(halfLen, 0);
  shape.closePath();

  const wedgeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: spec.width,
    bevelEnabled: false,
  });
  wedgeGeo.translate(0, 0.03, -spec.width * 0.5);
  // Extrude is along Z with slope along X; rotate Y so slope aligns with local Z
  wedgeGeo.rotateY(-Math.PI / 2);

  const wedge = new THREE.Mesh(wedgeGeo, woodMat);
  wedge.castShadow = castShadows;
  wedge.receiveShadow = true;
  group.add(wedge);

  // High-contrast amber hazard chevrons across crest
  for (const offset of [-0.75, 0, 0.75]) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width * 0.82, 0.06, 0.34),
      offset === 0 ? plankMat : darkTrimMat,
    );
    const yH = offset === 0 ? 0.8 : 0.48;
    stripe.position.set(0, yH, offset);
    stripe.rotation.x = offset === 0 ? 0 : offset > 0 ? 0.38 : -0.38;
    group.add(stripe);
  }

  // Side snow berms flanking the ramp deck
  for (const sx of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, spec.length * 0.92), snowBermMat);
    rail.position.set(sx * (spec.width * 0.5 + 0.16), 0.18, 0);
    rail.receiveShadow = true;
    group.add(rail);
  }

  group.position.set(spec.x, 0, spec.z);
  group.rotation.y = Math.atan2(spec.dirX, spec.dirZ);
  return group;
}

export interface ShortcutPadRig {
  group: THREE.Group;
  ring: THREE.Group;
  glowMats: THREE.MeshStandardMaterial[];
}

export function getShortcutPondSpec(zone: ShortcutZone): WaterPondSpec {
  const dockCx = zone.x - (zone.radius - 0.35);
  return {
    x: zone.x,
    z: zone.z,
    radius: zone.radius,
    dock: {
      minX: dockCx - 0.96,
      maxX: dockCx + 0.96,
      minZ: zone.z - 0.62,
      maxZ: zone.z + 0.62,
      deckY: 0.16,
    },
  };
}

export function createShortcutPadMesh(
  zone: ShortcutZone,
  waterTex?: THREE.Texture,
): ShortcutPadRig {
  const group = new THREE.Group();

  // Earthy gravel & stone-lined pond embankment
  const bankMat = new THREE.MeshStandardMaterial({ color: 0x6f675d, roughness: 0.92 });
  const bankBase = new THREE.Mesh(
    new THREE.CylinderGeometry(zone.radius + 0.42, zone.radius + 0.72, 0.09, 28),
    bankMat,
  );
  bankBase.position.y = 0.014;
  bankBase.receiveShadow = true;
  group.add(bankBase);

  // Dark deep pond floor underneath water for true underwater depth
  const bedMat = new THREE.MeshStandardMaterial({ color: 0x0b2c44, roughness: 0.96 });
  const pondBed = new THREE.Mesh(
    new THREE.CylinderGeometry(zone.radius - 0.14, zone.radius - 0.25, 0.03, 28),
    bedMat,
  );
  pondBed.position.y = 0.048;
  group.add(pondBed);

  // Deep shimmering rippling pond water surface
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x1b6d9e,
    map: waterTex ?? null,
    emissive: 0x0c3f61,
    emissiveIntensity: 0.22,
    roughness: 0.08,
    metalness: 0.38,
    transparent: true,
    opacity: 0.88,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const pondWater = new THREE.Mesh(
    new THREE.CylinderGeometry(zone.radius - 0.12, zone.radius - 0.08, 0.055, 28),
    waterMat,
  );
  pondWater.position.y = 0.055;
  pondWater.receiveShadow = true;
  group.add(pondWater);

  // Delicate shoreline water-foam / thin frost rim hugging the stone edge only
  const shoreFoamMat = new THREE.MeshStandardMaterial({
    color: 0xdff2fe,
    roughness: 0.42,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const shoreFoamGeo = new THREE.RingGeometry(zone.radius - 0.44, zone.radius - 0.11, 32);
  shoreFoamGeo.rotateX(-Math.PI / 2);
  const shoreFoam = new THREE.Mesh(shoreFoamGeo, shoreFoamMat);
  shoreFoam.position.y = 0.086;
  group.add(shoreFoam);

  // Gentle natural surface ripple ring (subtle water pulse — never opaque or spinning)
  const ring = new THREE.Group();
  ring.position.y = 0.088;
  const rippleMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rippleGeo = new THREE.RingGeometry(zone.radius * 0.46, zone.radius * 0.5, 32);
  rippleGeo.rotateX(-Math.PI / 2);
  ring.add(new THREE.Mesh(rippleGeo, rippleMat));
  group.add(ring);

  // Irregular natural boulders & pebbles clustered around the pond shore
  const stoneMatA = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
  const stoneMatB = new THREE.MeshStandardMaterial({ color: 0x7a8594, roughness: 0.86 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2 + (i % 2) * 0.09;
    const radScale = 0.72 + ((i * 37) % 10) * 0.06;
    const stone = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.34 * radScale, 0),
      i % 2 === 0 ? stoneMatA : stoneMatB,
    );
    stone.position.set(
      Math.cos(ang) * (zone.radius + 0.14 + (i % 3) * 0.12),
      0.13,
      Math.sin(ang) * (zone.radius + 0.14 + (i % 3) * 0.12),
    );
    stone.scale.set(1.35, 0.58, 1.05);
    stone.rotation.set((i % 3) * 0.18, ang * 1.4, (i % 2) * 0.15);
    group.add(stone);
  }

  // Cattail reed clumps along shoreline
  const reedMat = new THREE.MeshStandardMaterial({ color: 0x4b6e42, roughness: 0.85 });
  const cattailTopMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.8 });
  for (const ang of [0.55, 1.9, 3.65, 5.15]) {
    const clumpX = Math.cos(ang) * (zone.radius - 0.12);
    const clumpZ = Math.sin(ang) * (zone.radius - 0.12);
    for (let s = 0; s < 3; s++) {
      const ox = (s - 1) * 0.18;
      const oz = (s % 2 === 0 ? 1 : -1) * 0.14;
      const h = 0.65 + s * 0.12;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, h, 5), reedMat);
      stalk.position.set(clumpX + ox, h * 0.5, clumpZ + oz);
      stalk.rotation.z = (s - 1) * 0.12;
      group.add(stalk);
      if (s !== 1) {
        const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 6), cattailTopMat);
        tip.position.set(clumpX + ox - (s - 1) * 0.06, h - 0.08, clumpZ + oz);
        tip.rotation.z = (s - 1) * 0.12;
        group.add(tip);
      }
    }
  }

  // Small weathered timber pond boardwalk / fishing pier anchored with 4 water pilings
  const plankWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.88 });
  const dockGroup = new THREE.Group();
  dockGroup.position.set(-(zone.radius - 0.35), 0.115, 0);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.09, 1.15), plankWoodMat);
  deck.receiveShadow = true;
  dockGroup.add(deck);
  for (const px of [-0.75, 0.72]) {
    for (const pz of [-0.45, 0.45]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.44, 6), plankWoodMat);
      post.position.set(px, 0.02, pz);
      dockGroup.add(post);
    }
  }
  group.add(dockGroup);

  // Warm rustic timber lantern bollards outside the pond stones
  const glowMats: THREE.MeshStandardMaterial[] = [];
  const stakeMat = new THREE.MeshStandardMaterial({ color: 0x5c4330, roughness: 0.78 });
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2 + Math.PI / 6;
    const sx = Math.cos(ang) * (zone.radius + 0.64);
    const sz = Math.sin(ang) * (zone.radius + 0.64);
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.095, 0.92, 8), stakeMat);
    stake.position.set(sx, 0.46, sz);
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.25,
    });
    glowMats.push(bulbMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), bulbMat);
    bulb.position.set(sx, 0.98, sz);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.12, 6), stakeMat);
    cap.position.set(sx, 1.12, sz);
    group.add(stake, bulb, cap);
  }

  group.position.set(zone.x, 0, zone.z);
  return { group, ring, glowMats };
}

export interface RescueVehicleRig {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  hazardMat: THREE.MeshStandardMaterial;
  beamMat: THREE.MeshBasicMaterial;
  beamMesh: THREE.Mesh;
}

export function createRescueVehicleMesh(
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
): RescueVehicleRig {
  const group = new THREE.Group();

  const shadowGeo = new THREE.CircleGeometry(2.1, 20);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.035;
  shadow.scale.set(0.95, 1, 1.35);
  group.add(shadow);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xe67e22,
    roughness: 0.42,
    metalness: 0.18,
  });
  const cabinMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.55,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.2,
    metalness: 0.35,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.85 });

  // Lower van chassis
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.86, 3.15), bodyMat);
  hull.position.set(0, 0.72, 0);
  hull.castShadow = castShadows;
  hull.receiveShadow = true;
  group.add(hull);

  // Upper roof cabin
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.62, 2.35), cabinMat);
  top.position.set(0, 1.42, -0.18);
  top.castShadow = castShadows;
  group.add(top);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.45, 0.14), glassMat);
  windshield.position.set(0, 1.38, 1.0);
  group.add(windshield);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.84, 0.96],
    [0.84, 0.96],
    [-0.84, -0.96],
    [0.84, -0.96],
  ]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.36, wz);
    w.castShadow = castShadows;
    group.add(w);
  }

  // Blinking hazard beacon & vertical rescue sky-beam
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.2,
    roughness: 0.2,
  });
  const hazardBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.24, 10), hazardMat);
  hazardBulb.position.set(0, 1.84, 0.15);
  group.add(hazardBulb);

  const beamTex = getVolumetricBeamTexture();
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    map: beamTex,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beamGeo = new THREE.CylinderGeometry(1.4, 0.72, 11, 16, 1, true);
  // Flip vertically so bright texture neck (v=1) sits at bottom ground beacon and fades smoothly skyward
  beamGeo.rotateZ(Math.PI);
  const beamMesh = new THREE.Mesh(beamGeo, beamMat);
  beamMesh.position.set(0, 6.2, 0);
  group.add(beamMesh);

  return { group, bodyMat, hazardMat, beamMat, beamMesh };
}

export interface RivalPlowRig {
  root: THREE.Group;
  beaconGroup: THREE.Group;
  wheelMeshes: THREE.Mesh[];
  wheelGroups: THREE.Group[];
}

export function createRivalPlowMesh(
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
): RivalPlowRig {
  const rig = createSnowplowTruck(contactShadowTex, castShadows);
  //Distinctive icy teal rival livery + electric blue plow blade & siren
  rig.cabMat.color.setHex(0x0d9488);
  rig.hopperMat.color.setHex(0x1e293b);
  rig.bladeMat.color.setHex(0x38bdf8);
  rig.wingTrimMat.color.setHex(0x0284c7);
  rig.beaconMat.color.setHex(0x7dd3fc);
  rig.beaconMat.emissive.setHex(0x0ea5e9);
  rig.beamGroup.visible = false;
  return {
    root: rig.root,
    beaconGroup: rig.beaconGroup,
    wheelMeshes: rig.wheelMeshes,
    wheelGroups: rig.wheelGroups,
  };
}

export interface FountainRig {
  group: THREE.Group;
  waterColumn: THREE.Mesh;
  rippleRing: THREE.Mesh;
  droplets: THREE.Mesh[];
}

export function createFountainMesh(
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
): FountainRig {
  const group = new THREE.Group();

  const shadowGeo = new THREE.CircleGeometry(2.9, 24);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.032;
  group.add(shadow);

  const graniteMat = new THREE.MeshStandardMaterial({
    color: 0x8a95a3,
    roughness: 0.82,
    metalness: 0.08,
  });
  const trimStoneMat = new THREE.MeshStandardMaterial({
    color: 0xb7c0cc,
    roughness: 0.72,
    metalness: 0.1,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0369a1,
    emissiveIntensity: 0.32,
    roughness: 0.08,
    metalness: 0.25,
    transparent: true,
    opacity: 0.86,
  });
  const sprayMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x7dd3fc,
    emissiveIntensity: 0.45,
    roughness: 0.12,
    transparent: true,
    opacity: 0.84,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xe2a840,
    roughness: 0.26,
    metalness: 0.84,
  });

  // 1. Stepped octagonal/circular plaza apron
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.58, 0.16, 12), graniteMat);
  apron.position.y = 0.08;
  apron.receiveShadow = true;
  group.add(apron);

  // 2. Lathe-carved outer basin wall with overhanging lip & inner pool cavity
  const basinProfile = [
    new THREE.Vector2(0.0, 0.16),
    new THREE.Vector2(2.15, 0.16),
    new THREE.Vector2(2.18, 0.56),
    new THREE.Vector2(2.26, 0.64),
    new THREE.Vector2(2.26, 0.76),
    new THREE.Vector2(1.86, 0.76),
    new THREE.Vector2(1.86, 0.28),
    new THREE.Vector2(0.0, 0.28),
  ];
  const basinGeo = new THREE.LatheGeometry(basinProfile, 16);
  const basin = new THREE.Mesh(basinGeo, trimStoneMat);
  basin.castShadow = castShadows;
  basin.receiveShadow = true;
  group.add(basin);

  // 3. Lower basin shimmering water surface + animated ripple ring
  const waterPool = new THREE.Mesh(new THREE.CylinderGeometry(1.84, 1.84, 0.08, 24), waterMat);
  waterPool.position.y = 0.58;
  group.add(waterPool);

  const rippleGeo = new THREE.RingGeometry(0.6, 0.82, 24);
  rippleGeo.rotateX(-Math.PI / 2);
  const rippleRing = new THREE.Mesh(
    rippleGeo,
    new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  rippleRing.position.y = 0.635;
  group.add(rippleRing);

  // 4. Sculpted central column & mid spillover bowl (LatheGeometry)
  const pedestalProfile = [
    new THREE.Vector2(0.0, 0.28),
    new THREE.Vector2(0.56, 0.28),
    new THREE.Vector2(0.46, 0.72),
    new THREE.Vector2(0.32, 1.15),
    new THREE.Vector2(0.36, 1.55),
    new THREE.Vector2(1.06, 1.78),
    new THREE.Vector2(1.12, 1.94),
    new THREE.Vector2(0.92, 1.94),
    new THREE.Vector2(0.82, 1.78),
    new THREE.Vector2(0.28, 1.72),
    new THREE.Vector2(0.26, 2.28),
    new THREE.Vector2(0.44, 2.42),
    new THREE.Vector2(0.0, 2.5),
  ];
  const pedestal = new THREE.Mesh(new THREE.LatheGeometry(pedestalProfile, 16), graniteMat);
  pedestal.castShadow = castShadows;
  pedestal.receiveShadow = true;
  group.add(pedestal);

  // Mid-bowl shallow water disc
  const upperPool = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.06, 18), waterMat);
  upperPool.position.y = 1.82;
  group.add(upperPool);

  // Brass top nozzle finial
  const nozzleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.34, 12), brassMat);
  nozzleBase.position.y = 2.62;
  const nozzleTip = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 10), brassMat);
  nozzleTip.position.y = 2.82;
  group.add(nozzleBase, nozzleTip);

  // Seasonal decorative icicles beneath middle bowl rim
  const icicleMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.85,
  });
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const icicle = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.32, 5), icicleMat);
    icicle.rotation.x = Math.PI;
    icicle.position.set(Math.cos(ang) * 0.98, 1.62, Math.sin(ang) * 0.98);
    icicle.userData.winterOnly = true;
    group.add(icicle);
  }

  // 5. Animated vertical central plume & cascading droplet beads
  const waterColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 1.15, 10), sprayMat);
  waterColumn.position.y = 3.35;
  group.add(waterColumn);

  const droplets: THREE.Mesh[] = [];
  const dropGeo = new THREE.SphereGeometry(0.085, 6, 6);
  for (let i = 0; i < 16; i++) {
    const d = new THREE.Mesh(dropGeo, sprayMat);
    d.position.y = 2.6;
    droplets.push(d);
    group.add(d);
  }

  return { group, waterColumn, rippleRing, droplets };
}

export interface SeasonalOutfitParts {
  isCook?: boolean;
  baseCoatColor: number;
  baseHatColor: number;
  coatMat: THREE.MeshStandardMaterial;
  forearmMat: THREE.MeshStandardMaterial;
  handMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  shinMat: THREE.MeshStandardMaterial;
  bootMat: THREE.MeshStandardMaterial;
  skinColor: number;
  scarfColor: number;
  scarfGroup: THREE.Group;
  furCollar: THREE.Mesh;
  beanieGroup: THREE.Group | null;
  beretGroup: THREE.Group | null;
  springCapGroup: THREE.Group | null;
  sunHatGroup: THREE.Group;
  glassesGroup: THREE.Group;
}

export interface VillagerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  headGroup: THREE.Group;
  stationGroup: THREE.Group | null;
  stationAnimTarget: THREE.Object3D | null;
  outfit: SeasonalOutfitParts;
}

export function createVillagerMesh(
  spec: VillagerSpec,
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
): VillagerRig {
  const root = new THREE.Group();
  root.position.set(spec.x, 0, spec.z);
  root.rotation.y = spec.facing;

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.56, 12),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const idHash = Math.abs(
    spec.id.split('').reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7),
  );
  const indianSkinPalette = [0xdeaa84, 0xca8b61, 0xb5744a, 0xe8b893, 0xa2603d];
  const skinColor = indianSkinPalette[idHash % indianSkinPalette.length];
  const usesPagdi = idHash % 2 === 1;
  const archetype = spec.activity === 'cook' ? 99 : idHash % 4; // 0: Saree, 1: Bandi Vest Kurta, 2: Vibrant Solid Kurta, 3: Elder w/ Cane or Newspaper
  const zariColor = 0xfbbf24;
  const bindiVermilion = 0xdc2626;

  const coatMat = new THREE.MeshStandardMaterial({ color: spec.coatColor, roughness: 0.72 });
  const forearmMat = new THREE.MeshStandardMaterial({ color: spec.coatColor, roughness: 0.7 });
  const handMat = new THREE.MeshStandardMaterial({ color: spec.scarfColor, roughness: 0.72 });
  const hatMat = new THREE.MeshStandardMaterial({ color: spec.hatColor, roughness: 0.76 });
  const scarfMat = new THREE.MeshStandardMaterial({ color: spec.scarfColor, roughness: 0.78 });
  const zariMat = new THREE.MeshStandardMaterial({
    color: zariColor,
    roughness: 0.32,
    metalness: 0.65,
  });
  const tilakMat = new THREE.MeshStandardMaterial({ color: bindiVermilion, roughness: 0.45 });
  const hairMat = new THREE.MeshStandardMaterial({
    color: archetype === 3 ? 0x9ca3af : 0x1b1412,
    roughness: 0.88,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.82 }); // Crisp churidar/dhoti trouser
  const shinMat = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.8 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x4a2511, roughness: 0.72 }); // Leather mojari / jutti
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.4 });
  const furCollarMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.92 });
  const strawHatMat = new THREE.MeshStandardMaterial({ color: 0xd9a74a, roughness: 0.84 });
  const hatRibbonMat = new THREE.MeshStandardMaterial({ color: spec.coatColor, roughness: 0.65 });

  // Articulated two-segment legs (upper churidar/dhoti + lower shin + leather jutti/mojari)
  const makeLeg = (lx: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, 0.52, 0);
    const upperPant = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.105, 0.22, 8), pantsMat);
    upperPant.position.y = -0.11;
    const lowerShin = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.088, 0.21, 8), shinMat);
    lowerShin.position.y = -0.32;
    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.28), bootMat);
    boot.position.set(0, -0.44, 0.04);
    const mojariTip = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 6), zariMat);
    mojariTip.rotation.x = Math.PI * 0.35;
    mojariTip.position.set(0, -0.43, 0.2);
    pivot.add(upperPant, lowerShin, boot, mojariTip);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftLegPivot = makeLeg(0.14);
  const rightLegPivot = makeLeg(-0.14);

  if (archetype === 0) {
    // Draped Silk Saree + Pallu + Zari Ankle Skirt (inspired by image_aafdda44.png & image_57ff007b.png)
    const sareeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.58, 12), scarfMat);
    sareeSkirt.position.y = 0.44;
    sareeSkirt.castShadow = castShadows;
    const sareeBorder = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.368, 0.075, 12), zariMat);
    sareeBorder.position.y = 0.18;
    const blouse = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.48, 10), coatMat);
    blouse.position.y = 0.94;
    blouse.castShadow = castShadows;
    const palluDrape = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.64, 0.08), scarfMat);
    palluDrape.position.set(-0.08, 0.9, 0.245);
    palluDrape.rotation.z = 0.32;
    const palluZari = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.06, 0.085), zariMat);
    palluZari.position.set(-0.14, 0.62, 0.25);
    palluZari.rotation.z = 0.32;
    bodyGroup.add(sareeSkirt, sareeBorder, blouse, palluDrape, palluZari);
  } else {
    // Indian Kurta / Bandi Nehru Vest torso + Zari border & Mandarin collar placket
    const kurtaHeight = archetype === 2 ? 0.78 : 0.72;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.245, 0.315, kurtaHeight, 10), coatMat);
    torso.position.y = archetype === 2 ? 0.79 : 0.82;
    torso.castShadow = castShadows;
    bodyGroup.add(torso);

    const zariHem = new THREE.Mesh(new THREE.CylinderGeometry(0.312, 0.32, 0.065, 10), zariMat);
    zariHem.position.y = archetype === 2 ? 0.44 : 0.51;
    bodyGroup.add(zariHem);

    const bandhgalaCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.09, 10), zariMat);
    bandhgalaCollar.position.y = 1.18;
    bodyGroup.add(bandhgalaCollar);

    if (archetype === 1) {
      // Contrasting Nehru Bandi Sleeveless Waistcoat + pocket square (image_57ff007b.png)
      const bandiColors = [0x1e293b, 0x7c2d12, 0x1e3a8a, 0x065f46];
      const bandiMat = new THREE.MeshStandardMaterial({
        color: bandiColors[(idHash >> 2) % bandiColors.length],
        roughness: 0.74,
      });
      const vestShell = new THREE.Mesh(new THREE.CylinderGeometry(0.256, 0.295, 0.52, 10), bandiMat);
      vestShell.position.y = 0.91;
      vestShell.castShadow = castShadows;
      const pocketSquare = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.05, 0.03),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.65 }),
      );
      pocketSquare.position.set(0.12, 1.02, 0.255);
      bodyGroup.add(vestShell, pocketSquare);
    } else if (archetype === 2) {
      // Crossbody Handloom Cloth Jhola Bag on vibrant solid kurta
      const jholaMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.86 });
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.64, 0.54), jholaMat);
      strap.position.set(0.14, 0.92, 0);
      strap.rotation.z = -0.36;
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.26, 0.24), scarfMat);
      pouch.position.set(-0.33, 0.62, 0.04);
      bodyGroup.add(strap, pouch);
    }

    for (let b = 0; b < 3; b++) {
      const button = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), zariMat);
      button.position.set(0, 1.07 - b * 0.12, 0.27 + b * 0.015);
      bodyGroup.add(button);
    }
  }

  if (spec.activity === 'cook') {
    // Halwai / Chai-wallah crisp apron + saffron kamarbandh sash
    const apronMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82 });
    const apron = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.08), apronMat);
    apron.position.set(0, 0.74, 0.27);
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.315, 0.08, 10), scarfMat);
    sash.position.y = 0.64;
    bodyGroup.add(apron, sash);
  } else if (spec.activity === 'build') {
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.305, 0.315, 0.1, 10), beltMat);
    belt.position.y = 0.61;
    bodyGroup.add(belt);
  }

  // Draped Indian Angavastram / Dupatta shoulder shawl + gold border
  const scarfGroup = new THREE.Group();
  const collarWrap = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.055, 6, 12), scarfMat);
  collarWrap.rotation.x = Math.PI / 2;
  collarWrap.position.y = 1.16;
  const dupattaSash = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.07), scarfMat);
  dupattaSash.position.set(0.11, 0.88, 0.255);
  dupattaSash.rotation.z = -0.24;
  const dupattaZari = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.08), zariMat);
  dupattaZari.position.set(0.18, 0.6, 0.26);
  dupattaZari.rotation.z = -0.24;
  scarfGroup.add(collarWrap, dupattaSash, dupattaZari);
  bodyGroup.add(scarfGroup);

  const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.066, 6, 14), furCollarMat);
  furCollar.rotation.x = Math.PI / 2;
  furCollar.position.y = 1.21;
  furCollar.visible = false;
  bodyGroup.add(furCollar);

  // Head + Hair + Tilak/Bindi + Gold Hoop Jhumkas / Elder Mustache + Indian Seasonal Headwear
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.38, 0);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), skinMat);
  head.castShadow = castShadows;
  const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.224, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
  backHair.rotation.x = -0.45;
  backHair.position.set(0, 0.02, -0.04);
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.03, 6, 6), eyeMat);
  eyeL.position.set(0.08, 0.02, 0.2);
  const eyeR = eyeL.clone();
  eyeR.position.x = -0.08;
  const tilak = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.055, 0.02), tilakMat);
  tilak.position.set(0, 0.08, 0.212);
  headGroup.add(head, backHair, eyeL, eyeR, tilak);

  if (archetype === 0) {
    // Traditional Gold Hoop Jhumka Earrings + Back Braided Hair Bun (image_aafdda44.png)
    for (const ex of [-0.22, 0.22]) {
      const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 6, 12), zariMat);
      hoop.rotation.y = Math.PI / 2;
      hoop.position.set(ex, -0.04, 0.02);
      headGroup.add(hoop);
    }
    const hairBun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), hairMat);
    hairBun.position.set(0, -0.04, -0.22);
    headGroup.add(hairBun);
  } else if (archetype === 3) {
    // Classic Mustache on Village Elder (image_be7c1ce2.png)
    for (const mx of [-0.048, 0.048]) {
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.028, 0.04), hairMat);
      stache.position.set(mx, -0.048, 0.21);
      stache.rotation.z = mx < 0 ? 0.22 : -0.22;
      headGroup.add(stache);
    }
  }

  // Dark Sunglasses / Snow Goggles
  const glassesGroup = new THREE.Group();
  const shadeMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.15,
    metalness: 0.6,
  });
  const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.04), shadeMat);
  lensL.position.set(0.085, 0.03, 0.215);
  const lensR = lensL.clone();
  lensR.position.x = -0.085;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.03), shadeMat);
  bridge.position.set(0, 0.04, 0.215);
  glassesGroup.add(lensL, lensR, bridge);
  glassesGroup.visible = false;
  headGroup.add(glassesGroup);

  let beanieGroup: THREE.Group | null = null;
  let beretGroup: THREE.Group | null = null;
  let springCapGroup: THREE.Group | null = null;

  if (spec.activity === 'cook') {
    // Crisp Halwai / Mithai-maker white & saffron pagdi turban
    const halwaiWhiteMat = new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.72 });
    const turbanWrapA = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.075, 8, 14), halwaiWhiteMat);
    turbanWrapA.rotation.x = Math.PI / 2 - 0.14;
    turbanWrapA.position.set(0, 0.17, 0);
    const turbanWrapB = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.072, 8, 14), scarfMat);
    turbanWrapB.rotation.x = Math.PI / 2 + 0.14;
    turbanWrapB.position.set(0, 0.23, 0);
    const turbanCrest = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), halwaiWhiteMat);
    turbanCrest.position.y = 0.26;
    const kalgi = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 6), zariMat);
    kalgi.position.set(0, 0.34, 0.12);
    headGroup.add(turbanWrapA, turbanWrapB, turbanCrest, kalgi);
  } else {
    beanieGroup = new THREE.Group();
    if (usesPagdi) {
      // Folded Rajasthani/Punjabi Pagdi Turban + gold kalgi brooch
      const pagWrap1 = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.072, 8, 14), hatMat);
      pagWrap1.rotation.x = Math.PI / 2 - 0.16;
      pagWrap1.rotation.z = 0.14;
      pagWrap1.position.y = 0.15;
      const pagWrap2 = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.07, 8, 14), scarfMat);
      pagWrap2.rotation.x = Math.PI / 2 + 0.15;
      pagWrap2.rotation.z = -0.14;
      pagWrap2.position.y = 0.21;
      const pagCrown = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), hatMat);
      pagCrown.position.y = 0.23;
      const kalgi = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 6), zariMat);
      kalgi.position.set(0, 0.3, 0.14);
      beanieGroup.add(pagWrap1, pagWrap2, pagCrown, kalgi);
    } else {
      // Traditional Himachali / Kinnauri Topi (pillbox velvet cap + colorful patterned front band)
      const topiBody = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.225, 0.16, 14), hatMat);
      topiBody.position.y = 0.16;
      const topiBand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.229, 0.229, 0.065, 14, 1, false, -0.9, 1.8),
        zariMat,
      );
      topiBand.position.y = 0.13;
      const topiTrim = new THREE.Mesh(
        new THREE.CylinderGeometry(0.232, 0.232, 0.025, 14, 1, false, -0.85, 1.7),
        scarfMat,
      );
      topiTrim.position.y = 0.13;
      beanieGroup.add(topiBody, topiBand, topiTrim);
    }
    headGroup.add(beanieGroup);

    // Autumn: Classic Indian Nehru / Pahadi Boat Topi
    beretGroup = new THREE.Group();
    const nehruBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.42), hatMat);
    nehruBody.position.set(0, 0.18, 0);
    const nehruStripe = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.035, 0.43), zariMat);
    nehruStripe.position.set(0, 0.13, 0);
    beretGroup.add(nehruBody, nehruStripe);
    beretGroup.visible = false;
    headGroup.add(beretGroup);

    // Spring: Festive Bandhani Safa Turban
    springCapGroup = new THREE.Group();
    const safaWrap = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.075, 8, 14), hatRibbonMat);
    safaWrap.rotation.x = Math.PI / 2 - 0.12;
    safaWrap.position.y = 0.16;
    const safaCrest = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), scarfMat);
    safaCrest.position.y = 0.22;
    const safaBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), zariMat);
    safaBadge.position.set(0, 0.22, 0.21);
    springCapGroup.add(safaWrap, safaCrest, safaBadge);
    springCapGroup.visible = false;
    headGroup.add(springCapGroup);
  }

  // Summer Wide-Brim Woven Bamboo / Kisan Sun Hat
  const sunHatGroup = new THREE.Group();
  const sunBrim = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.14, 16), strawHatMat);
  sunBrim.position.y = 0.2;
  const sunBand = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.25, 0.05, 14), hatRibbonMat);
  sunBand.position.y = 0.15;
  sunHatGroup.add(sunBrim, sunBand);
  sunHatGroup.visible = false;
  if (spec.activity !== 'cook') {
    headGroup.add(sunHatGroup);
  }
  bodyGroup.add(headGroup);

  // Articulated two-segment arms (upper sleeve + forearm/bare arm + mitten/bare hand)
  const makeArm = (ax: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(ax, 1.1, 0);
    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.082, 0.2, 8), coatMat);
    upperSleeve.position.y = -0.09;
    const lowerForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.22, 8), forearmMat);
    lowerForearm.position.y = -0.27;
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), handMat);
    hand.position.y = -0.4;
    pivot.add(upperSleeve, lowerForearm, hand);
    bodyGroup.add(pivot);
    return pivot;
  };
  const leftArmPivot = makeArm(0.32);
  const rightArmPivot = makeArm(-0.32);

  let stationGroup: THREE.Group | null = null;
  let stationAnimTarget: THREE.Object3D | null = null;

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x8d5b3c, roughness: 0.78 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.78 });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.6 });

  if (spec.activity === 'shovel') {
    const scoopMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.35, metalness: 0.5 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.95, 6), woodMat);
    shaft.rotation.x = Math.PI / 2 - 0.35;
    shaft.position.set(0, -0.42, 0.32);
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.3), scoopMat);
    scoop.rotation.x = -0.35;
    scoop.position.set(0, -0.56, 0.72);
    rightArmPivot.add(shaft, scoop);
  } else if (spec.activity === 'cocoa') {
    const clayMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.84 });
    const foamMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
    const kulhad = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.058, 0.16, 10), clayMat);
    kulhad.position.set(0, -0.4, 0.14);
    const foam = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), foamMat);
    foam.position.set(0, -0.31, 0.14);
    rightArmPivot.add(kulhad, foam);
  } else if (archetype === 3) {
    // Village Elder holds either a carved wooden walking cane (image_aafdda44.png) or folded Samachar newspaper (image_be7c1ce2.png)
    if ((idHash >> 2) % 2 === 0) {
      const caneShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.018, 0.88, 6), woodMat);
      caneShaft.position.set(0, -0.62, 0.14);
      const caneHook = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.14), zariMat);
      caneHook.position.set(0, -0.2, 0.14);
      rightArmPivot.add(caneShaft, caneHook);
    } else {
      const paperMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.88 });
      const inkMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9 });
      const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.02), paperMat);
      pageL.position.set(0.11, -0.34, 0.22);
      pageL.rotation.set(-0.35, 0.24, 0);
      const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.02), paperMat);
      pageR.position.set(-0.11, -0.34, 0.22);
      pageR.rotation.set(-0.35, -0.24, 0);
      const headline = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.025), inkMat);
      headline.position.set(0.11, -0.25, 0.25);
      headline.rotation.set(-0.35, 0.24, 0);
      rightArmPivot.add(pageL, pageR, headline);
    }
  } else if (spec.activity === 'cook') {
    // Wooden stirring ladle in hand
    const ladle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 6), woodMat);
    ladle.rotation.x = Math.PI / 2 - 0.28;
    ladle.position.set(0, -0.44, 0.28);
    rightArmPivot.add(ladle);

    // Outdoor Campfire Hearth + Steaming Cast-Iron Pot placed cleanly ahead of the cook
    stationGroup = new THREE.Group();
    stationGroup.position.set(spec.x, 0, spec.z);
    stationGroup.rotation.y = spec.facing;

    const hearthOffsetZ = 1.05;
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 });
    for (let s = 0; s < 8; s++) {
      const ang = (s / 8) * Math.PI * 2;
      const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), stoneMat);
      stone.position.set(Math.cos(ang) * 0.42, 0.09, hearthOffsetZ + Math.sin(ang) * 0.42);
      stationGroup.add(stone);
    }
    const emberMat = new THREE.MeshStandardMaterial({
      color: 0xff6b2b,
      emissive: 0xea580c,
      emissiveIntensity: 1.6,
      roughness: 0.4,
    });
    const embers = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.22, 8), emberMat);
    embers.position.set(0, 0.14, hearthOffsetZ);
    stationGroup.add(embers);

    // Tripod legs + Hanging Iron Cauldron
    for (let t = 0; t < 3; t++) {
      const ang = (t / 3) * Math.PI * 2 + 0.3;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.15, 6), darkIronMat);
      pole.position.set(Math.cos(ang) * 0.26, 0.52, hearthOffsetZ + Math.sin(ang) * 0.26);
      pole.rotation.z = Math.cos(ang) * 0.28;
      pole.rotation.x = -Math.sin(ang) * 0.28;
      stationGroup.add(pole);
    }
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.32, 12), darkIronMat);
    pot.position.set(0, 0.56, hearthOffsetZ);
    const soup = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.04, 12),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.35 }),
    );
    soup.position.set(0, 0.72, hearthOffsetZ);
    stationGroup.add(pot, soup);

    // Rising animated steam puffs
    const steamGroup = new THREE.Group();
    steamGroup.position.set(0, 0.88, hearthOffsetZ);
    const steamMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.65, roughness: 1 });
    for (let p = 0; p < 3; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11 - p * 0.02, 7, 7), steamMat);
      puff.position.set((p - 1) * 0.08, p * 0.22, (p % 2 === 0 ? 1 : -1) * 0.05);
      steamGroup.add(puff);
    }
    stationGroup.add(steamGroup);
    stationAnimTarget = steamGroup;
  } else if (spec.activity === 'fish') {
    // Flexing bamboo fishing pole + line + red/white bobber
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.028, 1.65, 6), woodMat);
    rod.rotation.x = Math.PI / 2 - 0.52;
    rod.position.set(0, -0.18, 0.65);
    const lineMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.95, 4), lineMat);
    line.position.set(0, -0.38, 1.38);
    const bobber = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 8, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.35 }),
    );
    bobber.position.set(0, -0.84, 1.38);
    rightArmPivot.add(rod, line, bobber);

    // Fishing ice-hole / water ripple ring + wooden fish bucket beside fisher
    stationGroup = new THREE.Group();
    stationGroup.position.set(spec.x, 0, spec.z);
    stationGroup.rotation.y = spec.facing;

    const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.34, 10), woodMat);
    bucket.position.set(0.55, 0.17, 0.25);
    const fishTail = new THREE.Mesh(
      new THREE.ConeGeometry(0.09, 0.22, 6),
      new THREE.MeshStandardMaterial({ color: 0x60a5fa, roughness: 0.4 }),
    );
    fishTail.position.set(0.55, 0.36, 0.25);
    fishTail.rotation.z = 0.4;
    const ripplePool = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.48, 18),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55, side: THREE.DoubleSide }),
    );
    ripplePool.rotation.x = -Math.PI / 2;
    ripplePool.position.set(-0.22, 0.04, 1.52);
    stationGroup.add(bucket, fishTail, ripplePool);
    stationAnimTarget = ripplePool;
  } else if (spec.activity === 'build') {
    // Claw Hammer in right hand
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.44, 6), woodMat);
    handle.rotation.x = Math.PI / 2 - 0.1;
    handle.position.set(0, -0.4, 0.18);
    const hammerHead = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.22), steelMat);
    hammerHead.position.set(0, -0.38, 0.38);
    rightArmPivot.add(handle, hammerHead);

    // Carpenter's Timber Workbench + Sawhorse + Lumber Stack
    stationGroup = new THREE.Group();
    stationGroup.position.set(spec.x, 0, spec.z);
    stationGroup.rotation.y = spec.facing;

    const benchZ = 0.92;
    const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.58), woodMat);
    tableTop.position.set(0, 0.66, benchZ);
    tableTop.castShadow = castShadows;
    stationGroup.add(tableTop);
    for (const lx of [-0.48, 0.48]) {
      for (const lz of [-0.22, 0.22]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.66, 0.08), woodMat);
        leg.position.set(lx, 0.33, benchZ + lz);
        stationGroup.add(leg);
      }
    }
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.86, 0.07, 0.24),
      new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.8 }),
    );
    plank.position.set(0, 0.74, benchZ);
    plank.rotation.y = 0.08;
    const toolbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.18, 0.22),
      new THREE.MeshStandardMaterial({ color: 0xd94436, roughness: 0.45 }),
    );
    toolbox.position.set(-0.68, 0.1, benchZ - 0.1);
    stationGroup.add(plank, toolbox);
    stationAnimTarget = plank;
  }

  return {
    root,
    bodyGroup,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    headGroup,
    stationGroup,
    stationAnimTarget,
    outfit: {
      isCook: spec.activity === 'cook',
      baseCoatColor: spec.coatColor,
      baseHatColor: spec.hatColor,
      coatMat,
      forearmMat,
      handMat,
      pantsMat,
      shinMat,
      bootMat,
      skinColor,
      scarfColor: spec.scarfColor,
      scarfGroup,
      furCollar,
      beanieGroup,
      beretGroup,
      springCapGroup,
      sunHatGroup,
      glassesGroup,
    },
  };
}

export function createTrafficConeMesh(castShadows: boolean): THREE.Group {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const orangeMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.18,
    roughness: 0.42,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0xe2e8f0,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.68), baseMat);
  base.position.y = 0.05;
  base.castShadow = castShadows;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.86, 12), orangeMat);
  cone.position.y = 0.48;
  cone.castShadow = castShadows;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.185, 0.22, 12), stripeMat);
  stripe.position.y = 0.46;

  group.add(base, cone, stripe);
  return group;
}

export interface BellPostRig {
  group: THREE.Group;
  bellPivot: THREE.Group;
}

export function createTownBellMesh(
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
): BellPostRig {
  const group = new THREE.Group();

  const padRingGeo = new THREE.RingGeometry(1.15, 1.4, 24);
  padRingGeo.rotateX(-Math.PI / 2);
  const padRing = new THREE.Mesh(
    padRingGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.68,
      depthWrite: false,
    }),
  );
  padRing.position.y = 0.05;
  group.add(padRing);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.95, 14),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.035;
  group.add(shadow);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b442a, roughness: 0.82 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.85,
  });

  const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.35, 0.24), woodMat);
  post.position.y = 1.175;
  post.castShadow = castShadows;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.18, 0.22), woodMat);
  beam.position.set(0.28, 2.24, 0);
  beam.castShadow = castShadows;

  const bellPivot = new THREE.Group();
  bellPivot.position.set(0.55, 2.15, 0);
  const bellBody = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.42, 12), brassMat);
  bellBody.position.y = -0.24;
  bellBody.castShadow = castShadows;
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), woodMat);
  clapper.position.y = -0.46;
  bellPivot.add(bellBody, clapper);

  group.add(post, beam, bellPivot);
  return { group, bellPivot };
}

export interface DriverRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  upperTorsoGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftElbowPivot: THREE.Group;
  rightElbowPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftKneePivot: THREE.Group;
  rightKneePivot: THREE.Group;
  headGroup: THREE.Group;
  outfit: SeasonalOutfitParts;
  cargoGroceries: THREE.Group;
  cargoFirewood: THREE.Group;
  cargoParcel: THREE.Group;
  fuelCanGroup: THREE.Group;
}

export function createDriverMesh(
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
): DriverRig {
  const root = new THREE.Group();

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.58, 16),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const skinColor = 0xcf8c60;
  const baseCoatColor = 0xe37618; // Rich saffron-marigold kurta coat
  const baseHatColor = 0x134e4a; // Peacock-teal Himachali topi crown
  const jacketMat = new THREE.MeshStandardMaterial({ color: baseCoatColor, roughness: 0.64 });
  const jacketDarkMat = new THREE.MeshStandardMaterial({ color: 0x0f5c54, roughness: 0.68 }); // Peacock-teal bandi yoke
  const shirtUnderMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.78 }); // Warm cream kurta under-collar
  const forearmMat = new THREE.MeshStandardMaterial({ color: baseCoatColor, roughness: 0.64 });
  const handMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.72 });
  const vestMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.2,
    roughness: 0.34,
    metalness: 0.52,
  });
  const capMat = new THREE.MeshStandardMaterial({ color: baseHatColor, roughness: 0.68 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48 }); // Crimson-vermilion band/shawl
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0xf3eadc, roughness: 0.84 }); // Cream churidar/trek pants
  const shinMat = new THREE.MeshStandardMaterial({ color: 0xebe0cf, roughness: 0.84 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x4a2511, roughness: 0.74 }); // Brown leather jutti/trek boots
  const bootSoleMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x5c2b14, roughness: 0.74 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.26, metalness: 0.82 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.26, metalness: 0.85 });
  const packMat = new THREE.MeshStandardMaterial({ color: 0x1e4d3e, roughness: 0.82 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.62 });
  const hairMat = new THREE.MeshStandardMaterial({ color: 0x1a1311, roughness: 0.88 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3 });
  const furCollarMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.92 });
  const strawHatMat = new THREE.MeshStandardMaterial({ color: 0xd9a74a, roughness: 0.82 });
  const tilakMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });

  // Articulated Hip + Knee + Ankle/Boot Legs (churidar trek silhouette + leather boots)
  const makeLeg = (lx: number) => {
    const hipPivot = new THREE.Group();
    hipPivot.position.set(lx, 0.74, 0);

    const upperThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.104, 0.34, 10), pantsMat);
    upperThigh.position.y = -0.17;
    upperThigh.castShadow = castShadows;
    hipPivot.add(upperThigh);

    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.35, 0);
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.098, 8, 8), pantsMat);
    const lowerShin = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.084, 0.28, 10), shinMat);
    lowerShin.position.y = -0.14;
    lowerShin.castShadow = castShadows;

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.098, 0.06, 10), pantsMat);
    cuff.position.y = -0.28;

    const bootUpper = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.12, 0.28), bootMat);
    bootUpper.position.set(0, -0.33, 0.045);
    bootUpper.castShadow = castShadows;
    const bootToe = new THREE.Mesh(new THREE.SphereGeometry(0.082, 8, 8), bootMat);
    bootToe.scale.set(1.0, 0.72, 1.1);
    bootToe.position.set(0, -0.34, 0.15);
    const bootSole = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.045, 0.31), bootSoleMat);
    bootSole.position.set(0, -0.385, 0.05);

    kneePivot.add(kneeCap, lowerShin, cuff, bootUpper, bootToe, bootSole);
    hipPivot.add(kneePivot);
    bodyGroup.add(hipPivot);
    return { hipPivot, kneePivot };
  };
  const leftLeg = makeLeg(0.13);
  const rightLeg = makeLeg(-0.13);

  // Pelvis + Waist Belt with Brass Buckle
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.18, 12), pantsMat);
  pelvis.position.y = 0.76;
  pelvis.castShadow = castShadows;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.256, 0.262, 0.075, 12), beltMat);
  belt.position.y = 0.83;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.085, 0.04), brassMat);
  buckle.position.set(0, 0.83, 0.255);
  bodyGroup.add(pelvis, belt, buckle);

  // Upper Torso Group
  const upperTorsoGroup = new THREE.Group();
  upperTorsoGroup.position.set(0, 0.86, 0);
  bodyGroup.add(upperTorsoGroup);

  // Saffron-Marigold Kurta Coat + Peacock-Teal Bandhgala Shoulder Yoke & Mandarin Collar
  const torsoMain = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.265, 0.58, 12), jacketMat);
  torsoMain.position.y = 0.27;
  torsoMain.scale.set(1.12, 1, 0.78);
  torsoMain.castShadow = castShadows;
  upperTorsoGroup.add(torsoMain);

  const shoulderYoke = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.15, 0.34), jacketDarkMat);
  shoulderYoke.position.set(0, 0.5, -0.01);
  shoulderYoke.castShadow = castShadows;
  upperTorsoGroup.add(shoulderYoke);

  const innerShirt = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.08), shirtUnderMat);
  innerShirt.position.set(0, 0.48, 0.18);
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.5, 0.03), jacketDarkMat);
  placket.position.set(0, 0.24, 0.205);
  upperTorsoGroup.add(innerShirt, placket);

  // Brass Bandhgala buttons down kurta placket
  for (let b = 0; b < 4; b++) {
    const brassBtn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), brassMat);
    brassBtn.position.set(0, 0.42 - b * 0.11, 0.22);
    upperTorsoGroup.add(brassBtn);
  }

  const chestBadge = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), vestMat);
  chestBadge.position.set(-0.14, 0.37, 0.205);
  upperTorsoGroup.add(chestBadge);

  // Golden Zari Kurta Waistband + Woven Border
  const vestBand = new THREE.Mesh(new THREE.CylinderGeometry(0.268, 0.264, 0.075, 12), vestMat);
  vestBand.position.y = 0.08;
  vestBand.scale.set(1.13, 1, 0.8);
  upperTorsoGroup.add(vestBand);

  // Compact mountain field backpack + brass chai flask
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.17), packMat);
  backpack.position.set(0, 0.3, -0.25);
  backpack.castShadow = castShadows;
  const packFlap = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.13, 0.185), beltMat);
  packFlap.position.set(0, 0.44, -0.25);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.38, 10), visorMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.54, -0.24);
  const thermos = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.2, 8), brassMat);
  thermos.position.set(0.2, 0.3, -0.25);
  upperTorsoGroup.add(backpack, packFlap, bedroll, thermos);

  // Woven Kinnauri Crimson-Gold Shawl Scarf attached to upperTorsoGroup
  const scarfGroup = new THREE.Group();
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.062, 6, 14), visorMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.58;
  const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.28, 0.05), visorMat);
  scarfTail.position.set(0.11, 0.43, 0.2);
  scarfTail.rotation.z = -0.16;
  const scarfZariEnd = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.05, 0.055), brassMat);
  scarfZariEnd.position.set(0.13, 0.3, 0.205);
  scarfZariEnd.rotation.z = -0.16;
  scarfGroup.add(scarf, scarfTail, scarfZariEnd);
  upperTorsoGroup.add(scarfGroup);

  const furCollar = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.068, 6, 14), furCollarMat);
  furCollar.rotation.x = Math.PI / 2;
  furCollar.position.y = 0.6;
  furCollar.visible = false;
  upperTorsoGroup.add(furCollar);

  // Neck Column
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.1, 0.14, 10), skinMat);
  neck.position.set(0, 0.62, 0.01);
  upperTorsoGroup.add(neck);

  // Sculpted Indian Male Head (jaw, nose, ears, thick dark hair, mustache, neat beard, subtle tilak)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.8, 0.01);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), skinMat);
  cranium.scale.set(0.95, 1.06, 1.0);
  cranium.castShadow = castShadows;

  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.22), skinMat);
  jaw.position.set(0, -0.09, 0.03);
  const chinBeard = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.095, 0.17), hairMat);
  chinBeard.position.set(0, -0.125, 0.06);
  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.042), hairMat);
  mustache.position.set(0, -0.064, 0.178);
  const tilak = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.048, 0.02), tilakMat);
  tilak.position.set(0, 0.072, 0.184);

  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.072, 0.075), skinMat);
  nose.position.set(0, -0.01, 0.195);

  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), skinMat);
  earL.scale.set(0.55, 1.1, 0.75);
  earL.position.set(0.185, -0.01, 0);
  const earR = earL.clone();
  earR.position.x = -0.185;

  const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.19, 0.21), hairMat);
  backHair.position.set(0, 0.02, -0.09);
  const sideburnL = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.12, 0.07), hairMat);
  sideburnL.position.set(0.165, -0.04, 0.06);
  const sideburnR = sideburnL.clone();
  sideburnR.position.x = -0.165;

  headGroup.add(cranium, jaw, chinBeard, mustache, tilak, nose, earL, earR, backHair, sideburnL, sideburnR);

  for (const side of [-1, 1]) {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 6), eyeWhiteMat);
    sclera.scale.set(1.15, 0.85, 0.6);
    sclera.position.set(side * 0.07, 0.028, 0.168);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
    pupil.position.set(side * 0.07, 0.028, 0.184);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.022, 0.03), hairMat);
    brow.position.set(side * 0.07, 0.068, 0.175);
    brow.rotation.z = side * -0.08;
    headGroup.add(sclera, pupil, brow);
  }

  // Sunglasses / Snow Goggles
  const glassesGroup = new THREE.Group();
  const shadeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.65 });
  const lensL = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.06, 0.04), shadeMat);
  lensL.position.set(0.075, 0.032, 0.198);
  const lensR = lensL.clone();
  lensR.position.x = -0.075;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.022, 0.03), shadeMat);
  bridge.position.set(0, 0.038, 0.198);
  glassesGroup.add(lensL, lensR, bridge);
  glassesGroup.visible = false;
  headGroup.add(glassesGroup);

  // Winter: Traditional Himachali / Kinnauri Topi with bright geometric embroidered band
  const beanieGroup = new THREE.Group();
  const topiCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.15, 16), capMat);
  topiCrown.position.y = 0.145;
  const topiBandGold = new THREE.Mesh(
    new THREE.CylinderGeometry(0.209, 0.209, 0.062, 16, 1, false, -0.95, 1.9),
    vestMat,
  );
  topiBandGold.position.y = 0.12;
  const topiBandCrimson = new THREE.Mesh(
    new THREE.CylinderGeometry(0.212, 0.212, 0.026, 16, 1, false, -0.9, 1.8),
    visorMat,
  );
  topiBandCrimson.position.y = 0.12;
  beanieGroup.add(topiCrown, topiBandGold, topiBandCrimson);
  headGroup.add(beanieGroup);

  // Autumn: Classic Maroon & Gold Nehru Topi
  const beretGroup = new THREE.Group();
  const nehruCap = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.13, 0.37), visorMat);
  nehruCap.position.set(0, 0.16, 0);
  const nehruTrim = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.38), brassMat);
  nehruTrim.position.set(0, 0.11, 0);
  beretGroup.add(nehruCap, nehruTrim);
  beretGroup.visible = false;
  headGroup.add(beretGroup);

  // Spring: Festive Jaipur Bandhani Pagri Turban
  const springCapGroup = new THREE.Group();
  const spWrapA = new THREE.Mesh(new THREE.TorusGeometry(0.192, 0.065, 8, 16), vestMat);
  spWrapA.rotation.x = Math.PI / 2 - 0.16;
  spWrapA.position.y = 0.14;
  const spWrapB = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.062, 8, 16), visorMat);
  spWrapB.rotation.x = Math.PI / 2 + 0.15;
  spWrapB.position.y = 0.19;
  const spCrest = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), jacketMat);
  spCrest.position.y = 0.21;
  springCapGroup.add(spWrapA, spWrapB, spCrest);
  springCapGroup.visible = false;
  headGroup.add(springCapGroup);

  // Summer: Woven Bamboo / Kisan Sun Hat with Peacock-Teal Band
  const sunHatGroup = new THREE.Group();
  const dSunBrim = new THREE.Mesh(new THREE.ConeGeometry(0.39, 0.13, 16), strawHatMat);
  dSunBrim.position.y = 0.19;
  const dSunBand = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.22, 0.045, 12), capMat);
  dSunBand.position.y = 0.145;
  sunHatGroup.add(dSunBrim, dSunBand);
  sunHatGroup.visible = false;
  headGroup.add(sunHatGroup);

  upperTorsoGroup.add(headGroup);

  // Articulated Shoulder + Elbow + Hand Arms attached to upperTorsoGroup
  const makeArm = (ax: number) => {
    const shoulderPivot = new THREE.Group();
    shoulderPivot.position.set(ax, 0.49, 0);

    const shoulderPad = new THREE.Mesh(new THREE.SphereGeometry(0.095, 8, 8), jacketMat);
    const upperSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.078, 0.24, 10), jacketMat);
    upperSleeve.position.y = -0.12;
    upperSleeve.castShadow = castShadows;
    shoulderPivot.add(shoulderPad, upperSleeve);

    const elbowPivot = new THREE.Group();
    elbowPivot.position.set(0, -0.24, 0);
    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.076, 8, 8), forearmMat);
    const lowerForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.064, 0.22, 10), forearmMat);
    lowerForearm.position.y = -0.11;
    lowerForearm.castShadow = castShadows;
    const wristCuff = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.05, 8), capMat);
    wristCuff.position.y = -0.22;

    const handPalm = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.1, 0.095), handMat);
    handPalm.position.set(0, -0.28, 0.01);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.06, 0.048), handMat);
    thumb.position.set(ax > 0 ? -0.048 : 0.048, -0.27, 0.045);

    elbowPivot.add(elbowJoint, lowerForearm, wristCuff, handPalm, thumb);
    shoulderPivot.add(elbowPivot);
    upperTorsoGroup.add(shoulderPivot);
    return { shoulderPivot, elbowPivot };
  };
  const leftArm = makeArm(0.35);
  const rightArm = makeArm(-0.35);

  // Shuu carried chore cargo held naturally in front of torso
  const carryAnchor = new THREE.Group();
  carryAnchor.position.set(0, 0.18, 0.38);
  upperTorsoGroup.add(carryAnchor);

  const cargoGroceries = new THREE.Group();
  const cBag = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.38, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 }),
  );
  const cLeaf = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.22, 6),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 }),
  );
  cLeaf.position.set(0.06, 0.24, 0);
  cargoGroceries.add(cBag, cLeaf);
  cargoGroceries.visible = false;
  carryAnchor.add(cargoGroceries);

  const cargoFirewood = new THREE.Group();
  const fWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  for (let i = -1; i <= 1; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.56, 7), fWoodMat);
    log.rotation.z = Math.PI / 2;
    log.position.set(0, i === 0 ? 0.09 : 0, i * 0.11);
    cargoFirewood.add(log);
  }
  cargoFirewood.visible = false;
  carryAnchor.add(cargoFirewood);

  const cargoParcel = new THREE.Group();
  const pBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.34, 0.36),
    new THREE.MeshStandardMaterial({ color: 0xc2955e, roughness: 0.82 }),
  );
  const pTape = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.35, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
  );
  cargoParcel.add(pBox, pTape);
  cargoParcel.visible = false;
  carryAnchor.add(cargoParcel);

  // Portable red metal Jerrycan held in Shuu's right hand when refueling on foot
  const fuelCanGroup = new THREE.Group();
  const canBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.34, 0.15),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38, metalness: 0.28 }),
  );
  const canHandle = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.06, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45, metalness: 0.4 }),
  );
  canHandle.position.set(0, 0.2, 0);
  const canSpout = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.045, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }),
  );
  canSpout.position.set(0.08, 0.2, 0.04);
  canSpout.rotation.z = -0.35;
  fuelCanGroup.add(canBody, canHandle, canSpout);
  fuelCanGroup.position.set(0, -0.38, 0.08);
  fuelCanGroup.visible = false;
  rightArm.elbowPivot.add(fuelCanGroup);

  return {
    root,
    bodyGroup,
    upperTorsoGroup,
    leftArmPivot: leftArm.shoulderPivot,
    rightArmPivot: rightArm.shoulderPivot,
    leftElbowPivot: leftArm.elbowPivot,
    rightElbowPivot: rightArm.elbowPivot,
    leftLegPivot: leftLeg.hipPivot,
    rightLegPivot: rightLeg.hipPivot,
    leftKneePivot: leftLeg.kneePivot,
    rightKneePivot: rightLeg.kneePivot,
    headGroup,
    outfit: {
      baseCoatColor,
      baseHatColor,
      coatMat: jacketMat,
      forearmMat,
      handMat,
      pantsMat,
      shinMat,
      bootMat,
      skinColor,
      scarfColor: 0xd94436,
      scarfGroup,
      furCollar,
      beanieGroup,
      beretGroup,
      springCapGroup,
      sunHatGroup,
      glassesGroup,
    },
    cargoGroceries,
    cargoFirewood,
    cargoParcel,
    fuelCanGroup,
  };
}

export function applyShuuCargoVisuals(rig: DriverRig, cargo: CargoKind | null): void {
  rig.cargoGroceries.visible = cargo === 'groceries';
  rig.cargoFirewood.visible = cargo === 'firewood';
  rig.cargoParcel.visible = cargo === 'parcel';
}

export interface FppHandsRig {
  root: THREE.Group;
  armsGroup: THREE.Group;
  cargoGroceries: THREE.Group;
  cargoFirewood: THREE.Group;
  cargoParcel: THREE.Group;
}

export function createFppHandsRig(): FppHandsRig {
  const root = new THREE.Group();
  const armsGroup = new THREE.Group();
  root.add(armsGroup);

  const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xe37618, roughness: 0.64 });
  const cuffMat = new THREE.MeshStandardMaterial({ color: 0x0f5c54, roughness: 0.66 });
  const gloveMat = new THREE.MeshStandardMaterial({ color: 0xcf8c60, roughness: 0.68 });

  for (const side of [-1, 1]) {
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.056, 0.42, 8), sleeveMat);
    sleeve.rotation.x = Math.PI * 0.44;
    sleeve.rotation.z = side * 0.24;
    sleeve.position.set(side * 0.34, -0.34, -0.5);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.05, 8), cuffMat);
    cuff.rotation.x = Math.PI * 0.44;
    cuff.rotation.z = side * 0.24;
    cuff.position.set(side * 0.28, -0.3, -0.62);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), gloveMat);
    hand.position.set(side * 0.26, -0.28, -0.68);
    armsGroup.add(sleeve, cuff, hand);
  }

  const carryGroup = new THREE.Group();
  carryGroup.position.set(0, -0.28, -0.64);
  armsGroup.add(carryGroup);

  const cargoGroceries = new THREE.Group();
  const bag = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.28, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 }),
  );
  const greens = new THREE.Mesh(
    new THREE.ConeGeometry(0.08, 0.16, 6),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 }),
  );
  greens.position.set(0.05, 0.18, 0);
  cargoGroceries.add(bag, greens);
  cargoGroceries.visible = false;
  carryGroup.add(cargoGroceries);

  const cargoFirewood = new THREE.Group();
  const logMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  for (let i = -1; i <= 1; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 7), logMat);
    log.rotation.z = Math.PI / 2;
    log.position.set(0, i === 0 ? 0.06 : 0, i * 0.08);
    cargoFirewood.add(log);
  }
  cargoFirewood.visible = false;
  carryGroup.add(cargoFirewood);

  const cargoParcel = new THREE.Group();
  const pBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.3, 0.24, 0.26),
    new THREE.MeshStandardMaterial({ color: 0xc2955e, roughness: 0.82 }),
  );
  cargoParcel.add(pBox);
  cargoParcel.visible = false;
  carryGroup.add(cargoParcel);

  return {
    root,
    armsGroup,
    cargoGroceries,
    cargoFirewood,
    cargoParcel,
  };
}

export function createJunctionSignpostMesh(
  spec: WorldSignpostSpec,
  castShadows: boolean,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(spec.x, 0, spec.z);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x5b3c24, roughness: 0.88 });
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 3.3, 8), postMat);
  post.position.y = 1.65;
  post.castShadow = castShadows;
  group.add(post);

  const cap = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 0.22, 8),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 }),
  );
  cap.position.y = 3.38;
  group.add(cap);

  spec.arms.forEach((arm, idx) => {
    const boardGroup = new THREE.Group();
    boardGroup.position.y = 2.95 - idx * 0.44;
    boardGroup.rotation.y = Math.atan2(arm.dirX, arm.dirZ);

    let boardTex: THREE.CanvasTexture | null = null;
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 64;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(0, 0, 256, 64);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.strokeRect(4, 4, 248, 56);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 21px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const shortName = arm.toTownName.split(' ')[0];
        ctx.fillText(`→ ${shortName} ${arm.distanceM}m`, 128, 33);
      }
      boardTex = new THREE.CanvasTexture(c);
      boardTex.colorSpace = THREE.SRGBColorSpace;
    }

    const boardMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: boardTex,
      roughness: 0.55,
    });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.34, 1.85), boardMat);
    board.position.z = 0.88;
    board.castShadow = castShadows;
    boardGroup.add(board);
    group.add(boardGroup);
  });

  return group;
}

const _wardrobeMixA = new THREE.Color();
const _wardrobeMixB = new THREE.Color();

export function applySeasonalOutfitToParts(
  outfit: SeasonalOutfitParts,
  weather: WeatherId,
): void {
  const wSpec = getSeasonalWardrobeSpec(weather);

  // Coat / Shirt color adapts cleanly to season while keeping individual identity
  _wardrobeMixA.setHex(outfit.baseCoatColor);
  if (wSpec.coatMixTarget !== null && wSpec.coatMixWeight > 0) {
    _wardrobeMixB.setHex(wSpec.coatMixTarget);
    _wardrobeMixA.lerp(_wardrobeMixB, wSpec.coatMixWeight);
  }
  outfit.coatMat.color.copy(_wardrobeMixA);

  // Forearms & hands switch between sleeves/mittens and bare summer/spring arms
  if (wSpec.shortSleeves) {
    outfit.forearmMat.color.setHex(outfit.skinColor);
    outfit.handMat.color.setHex(outfit.skinColor);
  } else {
    outfit.forearmMat.color.copy(_wardrobeMixA);
    outfit.handMat.color.setHex(wSpec.hasMittens ? outfit.scarfColor : outfit.skinColor);
  }

  // Pants & lower shins switch between full winter/autumn trousers and summer shorts
  outfit.pantsMat.color.setHex(wSpec.pantsColor);
  outfit.shinMat.color.setHex(wSpec.shorts ? outfit.skinColor : wSpec.pantsColor);
  outfit.bootMat.color.setHex(wSpec.footwearColor);

  // Winter scarf & storm fur collar
  outfit.scarfGroup.visible = wSpec.hasScarf;
  outfit.furCollar.visible = wSpec.hasFurTrim;
  outfit.glassesGroup.visible = wSpec.hasSunglasses;

  // Seasonal headwear (cooks keep their chef toque across seasons)
  if (!outfit.isCook) {
    if (outfit.beanieGroup) outfit.beanieGroup.visible = wSpec.hatKind === 'beanie';
    if (outfit.beretGroup) outfit.beretGroup.visible = wSpec.hatKind === 'beret';
    if (outfit.springCapGroup) outfit.springCapGroup.visible = wSpec.hatKind === 'cap';
    outfit.sunHatGroup.visible = wSpec.hatKind === 'sunhat';
  } else {
    outfit.sunHatGroup.visible = false;
  }
}

export interface UtilityTrailerCargoSlot {
  groceries: THREE.Group;
  firewood: THREE.Group;
  parcel: THREE.Group;
}

export interface UtilityTrailerRig {
  root: THREE.Group;
  wheelGroups: THREE.Group[];
  cargoSlots: UtilityTrailerCargoSlot[];
}

function createTrailerCargoSlotGroup(): UtilityTrailerCargoSlot & { group: THREE.Group } {
  const group = new THREE.Group();

  const groceries = new THREE.Group();
  const bagMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 });
  const bagA = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.36), bagMat);
  bagA.position.set(-0.22, 0.24, 0);
  const bagB = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.34), bagMat);
  bagB.position.set(0.24, 0.21, 0.05);
  const tops = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.24, 6), leafMat);
  tops.position.set(-0.2, 0.54, 0);
  groceries.add(bagA, bagB, tops);
  groceries.visible = false;

  const firewood = new THREE.Group();
  const logMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
  const strapMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
  for (let row = 0; row < 2; row++) {
    for (let c = -1; c <= 1; c++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.85, 8), logMat);
      log.rotation.z = Math.PI / 2;
      log.position.set(0, 0.12 + row * 0.18, c * 0.22);
      firewood.add(log);
    }
  }
  const strap = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.68), strapMat);
  strap.position.set(0, 0.2, 0);
  firewood.add(strap);
  firewood.visible = false;

  const parcel = new THREE.Group();
  const boxMat = new THREE.MeshStandardMaterial({ color: 0xc2955e, roughness: 0.82 });
  const tapeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38 });
  const pBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.48, 0.54), boxMat);
  pBox.position.y = 0.24;
  const pTape = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.5, 0.12), tapeMat);
  pTape.position.y = 0.24;
  parcel.add(pBox, pTape);
  parcel.visible = false;

  group.add(groceries, firewood, parcel);
  return { group, groceries, firewood, parcel };
}

export function createUtilityTrailerMesh(
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
): UtilityTrailerRig {
  const root = new THREE.Group();

  const shadowGeo = new THREE.CircleGeometry(1.75, 18);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  shadow.position.set(0, 0.03, 0.15);
  shadow.scale.set(0.85, 1, 1.45);
  root.add(shadow);

  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.45 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0xd94436, roughness: 0.48, metalness: 0.2 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x8b5a34, roughness: 0.85 });
  const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.88 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdce4ee, roughness: 0.22, metalness: 0.85 });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.9,
  });

  // Main chassis deck (centered at z = 0, hitch tongue stretches +Z toward truck rear)
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.14, 2.55), frameMat);
  chassis.position.set(0, 0.48, 0);
  chassis.castShadow = castShadows;
  chassis.receiveShadow = true;
  root.add(chassis);

  const timberBed = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.06, 2.4), deckMat);
  timberBed.position.set(0, 0.58, 0);
  timberBed.receiveShadow = true;
  root.add(timberBed);

  // Side & rear cargo rails
  for (const sx of [-0.76, 0.76]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 2.5), railMat);
    rail.position.set(sx, 0.74, 0);
    rail.castShadow = castShadows;
    root.add(rail);
  }
  for (const sz of [-1.24, 1.24]) {
    const endRail = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.3, 0.08), railMat);
    endRail.position.set(0, 0.72, sz);
    endRail.castShadow = castShadows;
    root.add(endRail);
  }

  // Steel A-frame drawbar tongue reaching forward (+Z) to truck hitch ball (at +2.45)
  for (const sx of [-0.36, 0.36]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.32), frameMat);
    bar.position.set(sx * 0.5, 0.46, 1.85);
    bar.rotation.y = sx > 0 ? -0.26 : 0.26;
    root.add(bar);
  }
  const coupler = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 10), railMat);
  coupler.position.set(0, 0.46, 2.45);
  root.add(coupler);

  // Rear tail light bar
  for (const sx of [-0.58, 0.58]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.06), tailMat);
    lamp.position.set(sx, 0.46, -1.29);
    root.add(lamp);
  }

  // Twin-axle rotating wheel assemblies
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.28, 0.04, 0.18);
  const wheelGroups: THREE.Group[] = [];

  for (const wz of [0.36, -0.44]) {
    for (const wx of [-0.84, 0.84]) {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.32, wz);
      const tire = new THREE.Mesh(wheelGeo, rubberMat);
      tire.castShadow = castShadows;
      const rim = new THREE.Mesh(rimGeo, chromeMat);
      const spoke = new THREE.Mesh(spokeGeo, frameMat);
      wg.add(tire, rim, spoke);
      wheelGroups.push(wg);
      root.add(wg);
    }
  }

  // Two flatbed cargo slots
  const slot1 = createTrailerCargoSlotGroup();
  slot1.group.position.set(0, 0.61, 0.52);
  const slot2 = createTrailerCargoSlotGroup();
  slot2.group.position.set(0, 0.61, -0.52);
  root.add(slot1.group, slot2.group);

  root.visible = false;
  return {
    root,
    wheelGroups,
    cargoSlots: [
      { groceries: slot1.groceries, firewood: slot1.firewood, parcel: slot1.parcel },
      { groceries: slot2.groceries, firewood: slot2.firewood, parcel: slot2.parcel },
    ],
  };
}

export function applyTrailerCargoVisuals(
  rig: UtilityTrailerRig,
  trailerCargo: CargoKind[],
): void {
  for (let i = 0; i < rig.cargoSlots.length; i++) {
    const slot = rig.cargoSlots[i];
    const kind = trailerCargo[i] ?? null;
    slot.groceries.visible = kind === 'groceries';
    slot.firewood.visible = kind === 'firewood';
    slot.parcel.visible = kind === 'parcel' || kind === 'passenger';
  }
}

export interface NoticeBoardRig {
  group: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
}

export function createNoticeBoardMesh(castShadows: boolean): NoticeBoardRig {
  const group = new THREE.Group();

  const postMat = new THREE.MeshStandardMaterial({ color: 0x5c3d24, roughness: 0.85 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x7c4f2b, roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.68 });
  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.25,
  });

  // Subtle amber ring pad on sidewalk
  const ringGeo = new THREE.RingGeometry(1.15, 1.38, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }),
  );
  ring.position.y = 0.04;
  group.add(ring);

  for (const px of [-0.9, 0.9]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.35, 0.16), postMat);
    post.position.set(px, 1.18, 0);
    post.castShadow = castShadows;
    group.add(post);
  }

  let boardTex: THREE.CanvasTexture | null = null;
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 160;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#c49059';
      ctx.fillRect(0, 0, 256, 160);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 256, 30);
      ctx.fillStyle = '#fbbf24';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('TOWN NOTICE BOARD', 128, 21);

      const notes = [
        { x: 16, y: 42, w: 66, h: 92, bg: '#fffbeb', pin: '#dc2626' },
        { x: 95, y: 44, w: 66, h: 86, bg: '#ecfeff', pin: '#2563eb' },
        { x: 174, y: 40, w: 66, h: 94, bg: '#fef3c7', pin: '#16a34a' },
      ];
      for (const n of notes) {
        ctx.fillStyle = n.bg;
        ctx.fillRect(n.x, n.y, n.w, n.h);
        ctx.fillStyle = n.pin;
        ctx.beginPath();
        ctx.arc(n.x + n.w * 0.5, n.y + 8, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#475569';
        for (let row = 0; row < 4; row++) {
          ctx.fillRect(n.x + 8, n.y + 22 + row * 14, n.w - 16, 4);
        }
      }
    }
    boardTex = new THREE.CanvasTexture(c);
    boardTex.colorSpace = THREE.SRGBColorSpace;
  }

  const backboard = new THREE.Mesh(new THREE.BoxGeometry(1.88, 1.24, 0.14), frameMat);
  backboard.position.set(0, 1.48, 0);
  backboard.castShadow = castShadows;
  group.add(backboard);

  const corkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: boardTex,
    roughness: 0.72,
  });
  for (const side of [-1, 1]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.08), corkMat);
    face.position.set(0, 1.48, side * 0.075);
    if (side < 0) face.rotation.y = Math.PI;
    group.add(face);
  }

  // Slanted shingled gable roof + lantern
  const roofL = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.08, 0.44), roofMat);
  roofL.position.set(0, 2.26, 0.16);
  roofL.rotation.x = 0.42;
  const roofR = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.08, 0.44), roofMat);
  roofR.position.set(0, 2.26, -0.16);
  roofR.rotation.x = -0.42;
  const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), lanternMat);
  lantern.position.set(0, 2.1, 0.24);
  group.add(roofL, roofR, lantern);

  return { group, lanternMat };
}

export interface DitchRescueRig {
  group: THREE.Group;
  carGroup: THREE.Group;
  hazardMat: THREE.MeshStandardMaterial;
  beaconGroup: THREE.Group;
  towRingWorldOffset: THREE.Vector3;
}

export function createDitchRescueCarMesh(
  site: DitchRescueSite,
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
): DitchRescueRig {
  const group = new THREE.Group();
  group.position.set(site.x, 0, site.z);
  group.rotation.y = site.facing;

  const shadowGeo = new THREE.CircleGeometry(1.9, 16);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadow = new THREE.Mesh(
    shadowGeo,
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  shadow.position.y = 0.03;
  shadow.scale.set(0.9, 1, 1.3);
  group.add(shadow);

  const carGroup = new THREE.Group();
  // Tilted slightly sideways as if slid into the snowy roadside ditch
  carGroup.rotation.z = 0.16;
  carGroup.rotation.x = -0.07;
  group.add(carGroup);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: site.vehicleColor,
    roughness: 0.42,
    metalness: 0.2,
  });
  const cabinMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.2, metalness: 0.4 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181c24, roughness: 0.88 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.8 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.72, 2.95), bodyMat);
  hull.position.set(0, 0.58, 0);
  hull.castShadow = castShadows;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.52, 1.75), cabinMat);
  roof.position.set(0, 1.16, -0.15);
  roof.castShadow = castShadows;
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.38, 0.12), glassMat);
  windshield.position.set(0, 1.12, 0.74);
  carGroup.add(hull, roof, windshield);

  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.78, 0.9],
    [0.78, 0.9],
    [-0.78, -0.9],
    [0.78, -0.9],
  ]) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.32, wz);
    carGroup.add(w);
  }

  // Front steel tow hook loop
  const towHook = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 6, 12), steelMat);
  towHook.position.set(0, 0.36, 1.54);
  carGroup.add(towHook);

  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });
  for (const sx of [-0.56, 0.56]) {
    const blink = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), hazardMat);
    blink.position.set(sx, 0.72, 1.48);
    carGroup.add(blink);
  }

  // Roadside distress ring & beacon marker (hidden once pulled onto road)
  const beaconGroup = new THREE.Group();
  const ringGeo = new THREE.RingGeometry(1.9, 2.25, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const beaconRing = new THREE.Mesh(
    ringGeo,
    new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beaconRing.position.y = 0.06;
  const mast = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.28, 4.6, 10, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  mast.position.y = 2.3;
  beaconGroup.add(beaconRing, mast);
  group.add(beaconGroup);

  return {
    group,
    carGroup,
    hazardMat,
    beaconGroup,
    towRingWorldOffset: new THREE.Vector3(0, 0.36, 1.54),
  };
}

export function createWinchCableMesh(): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(0.036, 0.036, 1, 8);
  geo.rotateX(Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.65,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  return mesh;
}

export {
  INTERIOR_ORIGIN,
  createBuildingInteriorRoom,
  disposeBuildingInteriorRig,
  animateBuildingInteriorRig,
  resolveInteriorObstacles,
  type BuildingInteriorRig,
  type InteriorObstacleBox,
  type InteriorZoneRect,
} from './interiorBuilder';
