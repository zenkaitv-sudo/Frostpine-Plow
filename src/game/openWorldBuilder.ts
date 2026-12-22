import * as THREE from 'three';
import {
  createDestructibleProps,
  createInteractiveProps,
  createVillagerStates,
  DestructiblePropState,
  InteractivePropState,
  VillagerRuntimeState,
} from './interactions';
import { WEATHERS } from './levels';
import { getRoadTextureForSurface, ProceduralTextures } from './materials';
import {
  BellPostRig,
  createBuildingMesh,
  createCactusMesh,
  createCargoCrateMesh,
  createHayBaleMesh,
  createIndianDhabaStallMesh,
  createJunctionSignpostMesh,
  createNoticeBoardMesh,
  createPalmTreeMesh,
  createParkedIndianVehicleMesh,
  createPineTreeMesh,
  createRampMesh,
  createShortcutPadMesh,
  createSnowmanMesh,
  createStreetBuntingSpanMesh,
  createStreetLampMesh,
  createTownBellMesh,
  createTownLandmarkMesh,
  createTrafficConeMesh,
  createVillagerMesh,
  DestructibleRig,
  getShortcutPondSpec,
  NoticeBoardRig,
  ShortcutPadRig,
  TownLandmarkRig,
  VillagerRig,
} from './models';
import {
  findClearBazaarSpots,
  findClearNoticeBoardSpot,
  findClearStreetVehicleSpots,
  findLampBuntingPairs,
} from './worldSystems';
import type { VillagerSpec } from './interactions';
import {
  computeBridgeColliderCircles,
  findNearestTown,
  getOpenWorldTerrainY,
  getOpenWorldTown,
  OPEN_WORLD_TOWNS,
  OpenWorldTownSpec,
  sampleOpenWorldSurface,
  WORLD_ROAD_LINKS,
  WORLD_SIGNPOSTS,
} from './openWorld';
import {
  buildWaterObstacleBoxesForLayout,
  generateShiftSnowCells,
  TownLayoutConfig,
} from './townLayout';
import { CircleCollider, InteriorKind, ObstacleBox, SnowCell, WaterPondSpec } from './types';

export interface BuildingDoorAnchor {
  buildingId: string;
  buildingName: string;
  kind: InteriorKind;
  worldX: number;
  worldZ: number;
  facing: number;
  doorPivot: THREE.Group | null;
  openAmount: number;
}

export interface OpenWorldBaseScene {
  group: THREE.Group;
  terrainMat: THREE.MeshStandardMaterial;
  countryTrees: THREE.InstancedMesh;
  waterObstacles: ObstacleBox[];
  waterPonds: WaterPondSpec[];
  worldCircles: CircleCollider[];
}

export interface StreamedTownInstance {
  townId: number;
  spec: OpenWorldTownSpec;
  layout: TownLayoutConfig;
  group: THREE.Group;
  obstacles: ObstacleBox[];
  pondSpec: WaterPondSpec;
  landmarkRig: TownLandmarkRig | null;
  shortcutRig: ShortcutPadRig;
  villagerRigs: VillagerRig[];
  villagerStates: VillagerRuntimeState[];
  interactiveProps: InteractivePropState[];
  coneMeshes: Map<string, THREE.Group>;
  bellRigs: Map<string, BellPostRig>;
  destructibleProps: DestructiblePropState[];
  destructibleRigs: Map<string, DestructibleRig>;
  glowMaterials: THREE.MeshStandardMaterial[];
  winterOnlyObjs: THREE.Object3D[];
  treeFoliageMats: THREE.MeshStandardMaterial[];
  noticeBoardPos: { x: number; z: number; facing: number };
  noticeBoardRig: NoticeBoardRig;
  buildingDoors: BuildingDoorAnchor[];
}

export interface ChoreBeaconRig {
  group: THREE.Group;
  ring: THREE.Mesh;
  pillar: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  pillarMat: THREE.MeshBasicMaterial;
}

export function buildObstacleBoxesForLayout(layout: TownLayoutConfig): ObstacleBox[] {
  const boxes: ObstacleBox[] = [];
  for (const b of layout.buildings) {
    boxes.push({
      x: b.x,
      z: b.z,
      halfW: b.w * 0.5 + 0.35,
      halfD: b.d * 0.5 + 0.35,
      kind: 'building',
    });
  }
  for (const p of layout.props) {
    if (p.kind === 'rock') {
      boxes.push({
        x: p.x,
        z: p.z,
        halfW: 1.1 * p.scale,
        halfD: 1.1 * p.scale,
        kind: 'prop',
      });
    } else if (p.kind === 'lamp') {
      boxes.push({
        x: p.x,
        z: p.z,
        halfW: 0.45,
        halfD: 0.45,
        kind: 'prop',
      });
    } else if (p.kind === 'hay' || p.kind === 'crate') {
      boxes.push({
        x: p.x,
        z: p.z,
        halfW: 0.72 * p.scale,
        halfD: 0.72 * p.scale,
        kind: 'prop',
      });
    } else if (p.kind === 'palm') {
      boxes.push({
        x: p.x,
        z: p.z,
        halfW: 0.55 * p.scale,
        halfD: 0.55 * p.scale,
        kind: 'tree',
      });
    } else if (p.kind === 'cactus') {
      boxes.push({
        x: p.x,
        z: p.z,
        halfW: 0.48 * p.scale,
        halfD: 0.48 * p.scale,
        kind: 'tree',
      });
    }
  }
  for (const [bx, bz] of layout.bellSpots) {
    boxes.push({
      x: bx,
      z: bz,
      halfW: 0.44,
      halfD: 0.44,
      kind: 'prop',
    });
  }
  if (layout.landmark.kind !== 'canal') {
    boxes.push({
      x: layout.landmark.x,
      z: layout.landmark.z,
      halfW: Math.max(1.9, layout.landmark.radius + 0.15),
      halfD: Math.max(1.9, layout.landmark.radius + 0.15),
      kind: 'prop',
    });
  }
  boxes.push(...buildWaterObstacleBoxesForLayout(layout));
  return boxes;
}

export function generateTownSnowCellsWorld(townId: number, maxCells = 48): SnowCell[] {
  const spec = getOpenWorldTown(townId);
  const raw = generateShiftSnowCells(((townId - 1) % 8) + 1);
  const step = Math.max(1, Math.floor(raw.length / maxCells));
  const out: SnowCell[] = [];
  for (let i = 0; i < raw.length && out.length < maxCells; i += step) {
    const c = raw[i];
    out.push({
      ...c,
      id: townId * 1000 + out.length,
      x: c.x + spec.worldX,
      z: c.z + spec.worldZ,
    });
  }
  return out;
}

export function buildOpenWorldBase(
  textures: ProceduralTextures,
  castShadows: boolean,
): OpenWorldBaseScene {
  const group = new THREE.Group();
  const waterObstacles: ObstacleBox[] = [];
  const waterPonds: WaterPondSpec[] = [];
  const worldCircles: CircleCollider[] = [];

  // 1. Continuous 1680x1680 high-resolution terrain (~7.6m cells) so flat highway valleys never clip
  const terrainGeo = new THREE.PlaneGeometry(1680, 1680, 220, 220);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);
  const tmpColor = new THREE.Color();
  const ridgeTint = new THREE.Color(0xdbe8f4);

  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    const vy = getOpenWorldTerrainY(vx, vz);
    posAttr.setY(i, vy);

    const nearest = findNearestTown(vx, vz).town;
    tmpColor.setHex(nearest.groundTint);
    if (vy > 0.45) {
      tmpColor.lerp(ridgeTint, Math.min(0.48, vy * 0.085));
    }
    colors[i * 3] = tmpColor.r;
    colors[i * 3 + 1] = tmpColor.g;
    colors[i * 3 + 2] = tmpColor.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.9,
    metalness: 0.02,
    bumpMap: textures.snowBump,
    bumpScale: 0.05,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 2. Engineered Road Architecture across all 37 inter-town links
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const edgeStripeMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
  const subBaseMat = new THREE.MeshStandardMaterial({ color: 0x646e78, roughness: 0.95 });
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.85 });
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const bollardReflectMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    map: textures.waterSurfaceTex,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.28,
    roughness: 0.12,
    metalness: 0.34,
  });
  const foamMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    roughness: 0.6,
    transparent: true,
    opacity: 0.72,
  });
  const stakeMat = new THREE.MeshStandardMaterial({ color: 0x92623a, roughness: 0.85 });
  const snowBermMat = new THREE.MeshStandardMaterial({
    color: 0xf1f6fb,
    roughness: 0.9,
    bumpMap: textures.snowBump,
    bumpScale: 0.04,
  });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x68737f, roughness: 0.92 });

  const roadSurfaceMats = {
    asphalt: new THREE.MeshStandardMaterial({
      color: 0x515d6b,
      map: getRoadTextureForSurface(textures, 'asphalt'),
      roughness: 0.82,
      metalness: 0.08,
    }),
    gravel: new THREE.MeshStandardMaterial({
      color: 0xc8b9a3,
      map: getRoadTextureForSurface(textures, 'gravel'),
      roughness: 0.92,
      metalness: 0.02,
    }),
    timber: new THREE.MeshStandardMaterial({
      color: 0xc5a27d,
      map: getRoadTextureForSurface(textures, 'timber'),
      roughness: 0.86,
      metalness: 0.04,
    }),
    footpath: new THREE.MeshStandardMaterial({
      color: 0xbfa17e,
      map: getRoadTextureForSurface(textures, 'footpath'),
      roughness: 0.9,
      metalness: 0.02,
    }),
  };

  for (const link of WORLD_ROAD_LINKS) {
    const surfaceMat =
      link.kind === 'footpath'
        ? roadSurfaceMats.footpath
        : link.kind === 'bridge'
          ? roadSurfaceMats.timber
          : link.kind === 'gravel'
            ? roadSurfaceMats.gravel
            : roadSurfaceMats.asphalt;

    const fromTown = getOpenWorldTown(link.fromTownId);
    const toTown = getOpenWorldTown(link.toTownId);
    const winterRoad =
      WEATHERS[fromTown.weather].isWinterScene || WEATHERS[toTown.weather].isWinterScene;

    // Circular vertex junction caps so curved polyline corners fuse smoothly with zero open gaps
    for (let v = 1; v < link.points.length - 1; v++) {
      const pt = link.points[v];
      const padBase = new THREE.Mesh(
        new THREE.CylinderGeometry(link.width * 0.5 + 1.0, link.width * 0.5 + 1.15, 0.06, 12),
        subBaseMat,
      );
      padBase.position.set(pt.x, 0.015, pt.z);
      const padTop = new THREE.Mesh(
        new THREE.CylinderGeometry(link.width * 0.5, link.width * 0.5, 0.08, 12),
        surfaceMat,
      );
      padTop.position.set(pt.x, 0.036, pt.z);
      padTop.receiveShadow = true;
      group.add(padBase, padTop);
    }

    for (let s = 0; s < link.points.length - 1; s++) {
      const pA = link.points[s];
      const pB = link.points[s + 1];
      const dx = pB.x - pA.x;
      const dz = pB.z - pA.z;
      const segLen = Math.max(1, Math.hypot(dx, dz));
      const cx = (pA.x + pB.x) * 0.5;
      const cz = (pA.z + pB.z) * 0.5;
      const angle = Math.atan2(dx, dz);

      const segGroup = new THREE.Group();
      segGroup.position.set(cx, 0, cz);
      segGroup.rotation.y = angle;

      // Crushed stone/gravel shoulder sub-base beneath highway & gravel routes
      if (link.kind !== 'footpath') {
        const subBase = new THREE.Mesh(
          new THREE.BoxGeometry(link.width + 2.2, 0.05, segLen + 1.6),
          subBaseMat,
        );
        subBase.position.y = 0.012;
        subBase.receiveShadow = true;
        segGroup.add(subBase);
      }

      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(link.width, 0.08, segLen + 1.4),
        surfaceMat,
      );
      ribbon.position.y = link.kind === 'bridge' ? 0.085 : 0.036;
      ribbon.receiveShadow = true;
      segGroup.add(ribbon);

      if (link.kind === 'highway') {
        // Raised concrete curbs + white edge lines + dashed yellow centerline + reflective guide bollards
        for (const side of [-1, 1]) {
          const curb = new THREE.Mesh(
            new THREE.BoxGeometry(0.36, 0.14, segLen + 0.6),
            curbMat,
          );
          curb.position.set(side * (link.width * 0.5 + 0.18), 0.066, 0);
          curb.receiveShadow = true;
          segGroup.add(curb);

          const stripe = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.02, segLen + 0.2),
            edgeStripeMat,
          );
          stripe.position.set(side * (link.width * 0.5 - 0.34), 0.082, 0);
          segGroup.add(stripe);

          if (winterRoad && segLen > 24) {
            const berm = new THREE.Mesh(
              new THREE.CylinderGeometry(0.42, 0.68, segLen * 0.72, 6),
              snowBermMat,
            );
            berm.rotation.x = Math.PI / 2;
            berm.scale.set(1.05, 1, 0.5);
            berm.position.set(side * (link.width * 0.5 + 1.55), 0.18, 0);
            segGroup.add(berm);
          }
        }

        const dashCount = Math.max(2, Math.floor(segLen / 10));
        for (let d = 0; d < dashCount; d++) {
          const zOff = -segLen * 0.45 + (d / Math.max(1, dashCount - 1)) * (segLen * 0.9);
          const dash = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.025, 3.2), dashMat);
          dash.position.set(0, 0.084, zOff);
          segGroup.add(dash);
        }

        const bollardPairs = Math.max(1, Math.floor(segLen / 34));
        for (let b = 0; b < bollardPairs; b++) {
          const zOff = -segLen * 0.38 + (b / Math.max(1, bollardPairs)) * (segLen * 0.76);
          for (const side of [-1, 1]) {
            const bx = side * (link.width * 0.5 + 0.62);
            const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.76, 7), bollardMat);
            post.position.set(bx, 0.38, zOff);
            const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 7), bollardReflectMat);
            cap.position.set(bx, 0.66, zOff);
            segGroup.add(post, cap);
          }
        }
      } else if (link.kind === 'gravel') {
        for (const side of [-1, 1]) {
          const edgeStone = new THREE.Mesh(
            new THREE.BoxGeometry(0.28, 0.11, segLen + 0.4),
            stoneMat,
          );
          edgeStone.position.set(side * (link.width * 0.5 + 0.16), 0.04, 0);
          segGroup.add(edgeStone);
        }
      } else if (link.kind === 'bridge') {
        // Shimmering river below + stone abutments + post-and-rail bridge guardrails + riverbank circle barriers
        const riverSpanHalf = 34;
        if (s === 0) {
          const river = new THREE.Mesh(
            new THREE.BoxGeometry(riverSpanHalf * 2, 0.08, 18),
            waterMat,
          );
          river.position.y = -0.025;
          river.receiveShadow = true;
          segGroup.add(river);

          for (const bankZ of [-9.1, 9.1]) {
            const foam = new THREE.Mesh(new THREE.BoxGeometry(riverSpanHalf * 2, 0.03, 0.65), foamMat);
            foam.position.set(0, 0.02, bankZ);
            segGroup.add(foam);
          }

          worldCircles.push(...computeBridgeColliderCircles(link));
        }
        const railLen = Math.min(segLen * 0.82, 42);
        for (const side of [-1, 1]) {
          const rx = side * (link.width * 0.5 + 0.16);
          const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, railLen), railMat);
          topRail.position.set(rx, 0.72, 0);
          topRail.castShadow = castShadows;
          const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, railLen), railMat);
          midRail.position.set(rx, 0.42, 0);
          segGroup.add(topRail, midRail);

          const postCount = 7;
          for (let p = 0; p < postCount; p++) {
            const pz = -railLen * 0.48 + (p / (postCount - 1)) * (railLen * 0.96);
            const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.88, 0.26), stoneMat);
            post.position.set(rx, 0.42, pz);
            post.castShadow = castShadows;
            segGroup.add(post);
          }
        }
      } else if (link.kind === 'footpath') {
        const postCount = Math.max(3, Math.floor(segLen / 18));
        for (let p = 0; p < postCount; p++) {
          const zOff = -segLen * 0.44 + (p / Math.max(1, postCount - 1)) * (segLen * 0.88);
          const side = p % 2 === 0 ? -1 : 1;
          const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.72, 6), stakeMat);
          stake.position.set(side * (link.width * 0.5 + 0.25), 0.36, zOff);
          segGroup.add(stake);
        }
      }

      group.add(segGroup);
    }
  }

  // 3. 20 Junction Signposts with clear directional boards & distances
  for (const post of WORLD_SIGNPOSTS) {
    group.add(createJunctionSignpostMesh(post, castShadows));
    worldCircles.push({
      x: post.x,
      z: post.z,
      radius: 0.48,
      kind: 'post',
    });
  }

  // 4. Scenic Countryside Ponds / Mountain Lakes (realistic shimmering water + stone banks + shoreline blockers)
  const pondCandidates: Array<{ x: number; z: number; r: number }> = [
    { x: -330, z: -310, r: 16 },
    { x: 160, z: -360, r: 18 },
    { x: -90, z: 240, r: 15 },
    { x: 350, z: -120, r: 17 },
    { x: 250, z: 330, r: 16 },
  ];
  const dockWoodMat = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.84 });
  for (const pond of pondCandidates) {
    const sample = sampleOpenWorldSurface(pond.x, pond.z);
    if (sample.distToTownCenter < 68 || sample.onRoad || sample.onFootpath) continue;
    const py = getOpenWorldTerrainY(pond.x, pond.z);
    const pondGroup = new THREE.Group();
    pondGroup.position.set(pond.x, py, pond.z);

    const waterDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(pond.r, pond.r * 1.04, 0.12, 24),
      waterMat,
    );
    waterDisc.position.y = 0.05;
    waterDisc.receiveShadow = true;
    const shoreFoam = new THREE.Mesh(
      new THREE.RingGeometry(pond.r - 0.55, pond.r + 0.25, 28),
      foamMat,
    );
    shoreFoam.rotation.x = -Math.PI / 2;
    shoreFoam.position.y = 0.12;
    pondGroup.add(waterDisc, shoreFoam);

    // Stone shoreline ring & wooden fishing pier
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1 + (i % 3) * 0.35, 0), stoneMat);
      b.position.set(Math.cos(a) * (pond.r + 0.6), 0.35, Math.sin(a) * (pond.r + 0.6));
      b.scale.set(1.3, 0.65, 1.1);
      pondGroup.add(b);
    }
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.22, 6.5), dockWoodMat);
    pier.position.set(0, 0.28, pond.r - 1.5);
    pondGroup.add(pier);
    group.add(pondGroup);

    // Circular shoreline hazard & walkable wooden pier deck
    waterPonds.push({
      x: pond.x,
      z: pond.z,
      radius: pond.r,
      dock: {
        minX: pond.x - 1.3,
        maxX: pond.x + 1.3,
        minZ: pond.z + pond.r - 4.75,
        maxZ: pond.z + pond.r + 1.75,
        deckY: py + 0.39,
      },
    });
  }

  // 5. Lush Multi-Tier Countryside Forests, Boulders, Fences & Horizon Peaks
  const treeCount = 380;
  const coneGeo = new THREE.ConeGeometry(1.85, 4.4, 7);
  coneGeo.translate(0, 3.2, 0);
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 });
  const countryTrees = new THREE.InstancedMesh(coneGeo, coneMat, treeCount);

  const upperConeGeo = new THREE.ConeGeometry(1.35, 3.4, 7);
  upperConeGeo.translate(0, 5.2, 0);
  const countryTreesTop = new THREE.InstancedMesh(upperConeGeo, coneMat, treeCount);

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6);
  trunkGeo.translate(0, 1.1, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3d28, roughness: 0.92 });
  const countryTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);

  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  let placed = 0;
  let attempts = 0;
  while (placed < treeCount && attempts < 2200) {
    attempts++;
    const h1 = Math.sin(attempts * 12.9898) * 43758.5453;
    const h2 = Math.sin(attempts * 78.233) * 24634.6345;
    const rx = ((h1 - Math.floor(h1)) - 0.5) * 1440;
    const rz = ((h2 - Math.floor(h2)) - 0.5) * 1440;

    const sample = sampleOpenWorldSurface(rx, rz);
    if (sample.distToTownCenter < 60 || sample.onRoad || sample.onFootpath) continue;
    if (waterObstacles.some((wo) => Math.abs(rx - wo.x) < wo.halfW + 3 && Math.abs(rz - wo.z) < wo.halfD + 3)) {
      continue;
    }
    const ty = getOpenWorldTerrainY(rx, rz);
    const scale = 0.85 + ((placed * 17) % 50) / 100;
    dummy.position.set(rx, ty, rz);
    dummy.rotation.set(0, placed * 0.9, 0);
    dummy.scale.set(scale, scale * (0.9 + (placed % 3) * 0.14), scale);
    dummy.updateMatrix();
    countryTrees.setMatrixAt(placed, dummy.matrix);
    countryTreesTop.setMatrixAt(placed, dummy.matrix);
    countryTrunks.setMatrixAt(placed, dummy.matrix);

    const isCanyon = sample.nearestTown.region === 'Sunstone Canyon';
    const isAutumn = sample.nearestTown.weather === 'autumn';
    const isWinter = WEATHERS[sample.nearestTown.weather]?.isWinterScene;
    cColor.setHex(
      isCanyon
        ? 0x738c4e
        : isAutumn
          ? placed % 2 === 0
            ? 0xb45309
            : 0xd97706
          : placed % 2 === 0
            ? 0x265c3f
            : 0x33704f,
    );
    countryTrees.setColorAt(placed, cColor);
    if (isWinter && placed % 3 === 0) {
      cColor.setHex(0xe5f0f9);
    }
    countryTreesTop.setColorAt(placed, cColor);
    worldCircles.push({
      x: rx,
      z: rz,
      radius: 0.62 * scale,
      kind: 'tree',
    });
    placed++;
  }
  countryTrees.count = placed;
  countryTreesTop.count = placed;
  countryTrunks.count = placed;
  countryTrees.instanceMatrix.needsUpdate = true;
  countryTreesTop.instanceMatrix.needsUpdate = true;
  countryTrunks.instanceMatrix.needsUpdate = true;
  if (countryTrees.instanceColor) countryTrees.instanceColor.needsUpdate = true;
  if (countryTreesTop.instanceColor) countryTreesTop.instanceColor.needsUpdate = true;
  countryTrees.computeBoundingSphere();
  countryTreesTop.computeBoundingSphere();
  countryTrunks.computeBoundingSphere();
  group.add(countryTrunks, countryTrees, countryTreesTop);

  // 6. Instanced Scenic Granite Boulders / Red Canyon Mesas & Perimeter Vista Peaks
  const rockCount = 160;
  const rockGeo = new THREE.DodecahedronGeometry(1.5, 0);
  const rockInstMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 });
  const countryRocks = new THREE.InstancedMesh(rockGeo, rockInstMat, rockCount);
  let rPlaced = 0;
  let rAttempts = 0;
  while (rPlaced < rockCount && rAttempts < 900) {
    rAttempts++;
    const h1 = Math.sin(rAttempts * 39.17) * 29873.13;
    const h2 = Math.sin(rAttempts * 91.53) * 19457.71;
    const rx = ((h1 - Math.floor(h1)) - 0.5) * 1420;
    const rz = ((h2 - Math.floor(h2)) - 0.5) * 1420;
    const sample = sampleOpenWorldSurface(rx, rz);
    if (sample.distToTownCenter < 58 || sample.onRoad || sample.onFootpath) continue;
    const ty = getOpenWorldTerrainY(rx, rz);
    const rs = 0.75 + ((rPlaced * 23) % 75) / 100;
    dummy.position.set(rx, ty + rs * 0.45, rz);
    dummy.rotation.set(rPlaced * 0.3, rPlaced * 1.1, rPlaced * 0.2);
    dummy.scale.set(rs * 1.35, rs * 0.85, rs);
    dummy.updateMatrix();
    countryRocks.setMatrixAt(rPlaced, dummy.matrix);
    const isCanyon = sample.nearestTown.region === 'Sunstone Canyon';
    cColor.setHex(isCanyon ? 0xb45309 : rPlaced % 2 === 0 ? 0x64748b : 0x788492);
    countryRocks.setColorAt(rPlaced, cColor);
    worldCircles.push({
      x: rx,
      z: rz,
      radius: 1.05 * rs,
      kind: 'rock',
    });
    rPlaced++;
  }
  countryRocks.count = rPlaced;
  countryRocks.instanceMatrix.needsUpdate = true;
  if (countryRocks.instanceColor) countryRocks.instanceColor.needsUpdate = true;
  group.add(countryRocks);

  // Horizon Mountain Ridge Peaks along outer rim
  const peakBaseGeo = new THREE.ConeGeometry(42, 68, 6);
  const peakCapGeo = new THREE.ConeGeometry(24, 34, 6);
  const peakBaseMat = new THREE.MeshStandardMaterial({ color: 0x7389a0, roughness: 0.88 });
  const peakCapMat = new THREE.MeshStandardMaterial({ color: 0xeef5fc, roughness: 0.82 });
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const r = 795 + (i % 3) * 32;
    const pGroup = new THREE.Group();
    const base = new THREE.Mesh(peakBaseGeo, peakBaseMat);
    base.position.y = 32;
    const cap = new THREE.Mesh(peakCapGeo, peakCapMat);
    cap.position.y = 50;
    pGroup.add(base, cap);
    pGroup.position.set(Math.cos(a) * r, -2, Math.sin(a) * r);
    pGroup.rotation.y = i * 0.8;
    pGroup.scale.setScalar(1.0 + (i % 4) * 0.22);
    group.add(pGroup);
  }

  return { group, terrainMat, countryTrees, waterObstacles, waterPonds, worldCircles };
}

function subtractRoadSpans(
  start: number,
  end: number,
  blockers: Array<[number, number]>,
  minSpan = 0.85,
): Array<[number, number]> {
  let spans: Array<[number, number]> = [[start, end]];
  for (const [b0, b1] of blockers) {
    const next: Array<[number, number]> = [];
    for (const [s0, s1] of spans) {
      if (b1 <= s0 || b0 >= s1) {
        next.push([s0, s1]);
      } else {
        if (b0 - s0 >= minSpan) next.push([s0, b0]);
        if (s1 - b1 >= minSpan) next.push([b1, s1]);
      }
    }
    spans = next;
  }
  return spans;
}

export function emitEngineeredTownRoads(
  roadSegments: Array<[number, number, number, number]>,
  roadMat: THREE.Material,
  curbMat: THREE.Material,
  dashMat: THREE.Material,
  bermMat: THREE.Material,
  targetGroup: THREE.Group,
  winterOnlyObjs: THREE.Object3D[],
): void {
  for (let i = 0; i < roadSegments.length; i++) {
    const [minX, maxX, minZ, maxZ] = roadSegments[i];
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    // Road deck sits cleanly at y = 0.013, h = 0.07 (top surface = 0.048)
    const road = new THREE.Mesh(new THREE.BoxGeometry(w, 0.07, d), roadMat);
    road.position.set(cx, 0.013, cz);
    road.receiveShadow = true;
    targetGroup.add(road);

    const isHoriz = w >= d;
    if (isHoriz && w >= 12) {
      for (const side of [-1, 1]) {
        const edgeZ = side < 0 ? minZ - 0.16 : maxZ + 0.16;
        const blockers: Array<[number, number]> = [];
        for (let j = 0; j < roadSegments.length; j++) {
          if (i === j) continue;
          const [ox0, ox1, oz0, oz1] = roadSegments[j];
          if (oz0 - 0.25 <= edgeZ && edgeZ <= oz1 + 0.25) {
            blockers.push([ox0 - 0.15, ox1 + 0.15]);
          }
        }
        for (const [sx0, sx1] of subtractRoadSpans(minX, maxX, blockers)) {
          const sw = sx1 - sx0;
          const scx = (sx0 + sx1) * 0.5;
          const curb = new THREE.Mesh(new THREE.BoxGeometry(sw, 0.09, 0.28), curbMat);
          curb.position.set(scx, 0.042, edgeZ);
          targetGroup.add(curb);

          if (sw >= 5.5 && side < 0) {
            const berm = new THREE.Mesh(new THREE.BoxGeometry(sw * 0.88, 0.26, 0.72), bermMat);
            berm.position.set(scx, 0.12, edgeZ - 0.52);
            winterOnlyObjs.push(berm);
            targetGroup.add(berm);
          }
        }
      }
      const nDash = Math.max(2, Math.floor(w / 7));
      for (let k = 0; k < nDash; k++) {
        const dx = minX + 3 + (k / Math.max(1, nDash - 1)) * Math.max(1, w - 6);
        const inCross = roadSegments.some(
          ([ox0, ox1, oz0, oz1], j) =>
            j !== i && ox1 - ox0 < oz1 - oz0 && dx >= ox0 && dx <= ox1 && cz >= oz0 && cz <= oz1,
        );
        if (inCross) continue;
        const dash = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.012, 0.18), dashMat);
        dash.position.set(dx, 0.052, cz);
        targetGroup.add(dash);
      }
    } else if (!isHoriz && d >= 12) {
      for (const side of [-1, 1]) {
        const edgeX = side < 0 ? minX - 0.16 : maxX + 0.16;
        const blockers: Array<[number, number]> = [];
        for (let j = 0; j < roadSegments.length; j++) {
          if (i === j) continue;
          const [ox0, ox1, oz0, oz1] = roadSegments[j];
          if (ox0 - 0.25 <= edgeX && edgeX <= ox1 + 0.25) {
            blockers.push([oz0 - 0.15, oz1 + 0.15]);
          }
        }
        for (const [sz0, sz1] of subtractRoadSpans(minZ, maxZ, blockers)) {
          const sd = sz1 - sz0;
          const scz = (sz0 + sz1) * 0.5;
          const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, sd), curbMat);
          curb.position.set(edgeX, 0.042, scz);
          targetGroup.add(curb);
        }
      }
      const nDash = Math.max(2, Math.floor(d / 7));
      for (let k = 0; k < nDash; k++) {
        const dz = minZ + 3 + (k / Math.max(1, nDash - 1)) * Math.max(1, d - 6);
        const inCross = roadSegments.some(
          ([ox0, ox1, oz0, oz1], j) =>
            j !== i && ox1 - ox0 >= oz1 - oz0 && cx >= ox0 && cx <= ox1 && dz >= oz0 && dz <= oz1,
        );
        if (inCross) continue;
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.012, 2.1), dashMat);
        dash.position.set(cx, 0.052, dz);
        targetGroup.add(dash);
      }
    }
  }
}

export function buildStreamedTownInstance(
  spec: OpenWorldTownSpec,
  layout: TownLayoutConfig,
  textures: ProceduralTextures,
  hazardMat: THREE.MeshStandardMaterial,
  castShadows: boolean,
): StreamedTownInstance {
  const group = new THREE.Group();
  const glowMaterials: THREE.MeshStandardMaterial[] = [];
  const winterOnlyObjs: THREE.Object3D[] = [];
  const treeFoliageMats: THREE.MeshStandardMaterial[] = [];
  const villagerRigs: VillagerRig[] = [];
  const coneMeshes = new Map<string, THREE.Group>();
  const bellRigs = new Map<string, BellPostRig>();
  const destructibleRigs = new Map<string, DestructibleRig>();
  const buildingDoors: BuildingDoorAnchor[] = [];

  // 1. Optional Shimmering Waterway + Seawall Curb & Shoreline Foam
  if (layout.waterStrip) {
    const waterMat = new THREE.MeshStandardMaterial({
      color: layout.waterStrip.color,
      map: textures.waterSurfaceTex,
      emissive: 0x0c4a6e,
      emissiveIntensity: 0.28,
      roughness: 0.1,
      metalness: 0.36,
    });
    const waterMesh = new THREE.Mesh(
      new THREE.BoxGeometry(layout.waterStrip.w, 0.1, layout.waterStrip.d),
      waterMat,
    );
    waterMesh.position.set(layout.waterStrip.x, -0.02, layout.waterStrip.z);
    waterMesh.receiveShadow = true;
    group.add(waterMesh);

    const seaWallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.86 });
    const foamEdgeMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
      roughness: 0.45,
    });
    if (layout.landmark.kind === 'canal') {
      for (const bankX of [-layout.waterStrip.w * 0.5, layout.waterStrip.w * 0.5]) {
        const wall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, layout.waterStrip.d), seaWallMat);
        wall.position.set(layout.waterStrip.x + bankX, 0.08, layout.waterStrip.z);
        const foam = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.03, layout.waterStrip.d), foamEdgeMat);
        foam.position.set(layout.waterStrip.x + bankX * 0.86, 0.035, layout.waterStrip.z);
        group.add(wall, foam);
      }
    } else {
      const bankX = layout.waterStrip.x - layout.waterStrip.w * 0.5;
      const seawall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.28, layout.waterStrip.d), seaWallMat);
      seawall.position.set(bankX, 0.09, layout.waterStrip.z);
      const foam = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.03, layout.waterStrip.d), foamEdgeMat);
      foam.position.set(bankX + 0.65, 0.035, layout.waterStrip.z);
      group.add(seawall, foam);
    }
  }

  // 2. Engineered Town Street Network (Surface + Raised Curbs + Center Markings + Winter Snowbanks)
  const roadTex = getRoadTextureForSurface(textures, spec.roadSurface);
  const roadMat = new THREE.MeshStandardMaterial({
    color: layout.roadColor,
    map: roadTex,
    roughnessMap: textures.roadRoughness,
    roughness: 0.8,
    metalness: 0.06,
  });
  const townCurbMat = new THREE.MeshStandardMaterial({ color: 0x8f9aa6, roughness: 0.86 });
  const centerDashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const snowBermMat = new THREE.MeshStandardMaterial({
    color: 0xf4f8fc,
    roughness: 0.9,
    bumpMap: textures.snowBump,
    bumpScale: 0.04,
  });
  emitEngineeredTownRoads(
    layout.roadSegments,
    roadMat,
    townCurbMat,
    centerDashMat,
    snowBermMat,
    group,
    winterOnlyObjs,
  );

  // 3. Seasonal drift hazard patches (cleanly layered above road deck with slush edge)
  const frostRimMat = new THREE.MeshStandardMaterial({
    color: 0xe2eef8,
    roughness: 0.85,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  for (const patch of layout.icePatches) {
    const rimMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(patch.radius * 1.04, patch.radius * 1.09, 0.016, 22),
      frostRimMat,
    );
    rimMesh.position.set(patch.x, 0.052, patch.z);
    rimMesh.receiveShadow = true;
    const iceMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(patch.radius * 0.94, patch.radius * 0.98, 0.018, 22),
      hazardMat,
    );
    iceMesh.position.set(patch.x, 0.058, patch.z);
    iceMesh.receiveShadow = true;
    group.add(rimMesh, iceMesh);
  }

  // 4. Garage service pad & bollards
  const padMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 6.8),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.garagePad,
      roughness: 0.65,
    }),
  );
  padMesh.rotation.x = -Math.PI / 2;
  padMesh.position.set(layout.garageZone.x, 0.052, layout.garageZone.z);
  padMesh.receiveShadow = true;
  group.add(padMesh);

  const bollardPostMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 });
  const bollardCapMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.3,
    roughness: 0.25,
  });
  glowMaterials.push(bollardCapMat);
  for (const [bx, bz] of [
    [layout.garageZone.x - 3.3, layout.garageZone.z - 3.3],
    [layout.garageZone.x - 3.3, layout.garageZone.z + 3.3],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.85, 8), bollardPostMat);
    post.position.set(bx, 0.425, bz);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), bollardCapMat);
    cap.position.set(bx, 0.9, bz);
    group.add(post, cap);
  }

  // 5. Ramps & Detailed Natural Pond Shortcut
  for (const ramp of layout.ramps) {
    group.add(createRampMesh(ramp, castShadows));
  }
  const shortcutRig = createShortcutPadMesh(layout.shortcutZone, textures.waterSurfaceTex);
  glowMaterials.push(...shortcutRig.glowMats);
  group.add(shortcutRig.group);

  // 6. Signature Landmark
  const landmarkRig = createTownLandmarkMesh(
    layout.landmark.kind,
    textures.contactShadow,
    castShadows,
  );
  landmarkRig.group.position.set(layout.landmark.x, 0, layout.landmark.z);
  landmarkRig.group.traverse((child) => {
    if (child.userData.winterOnly) winterOnlyObjs.push(child);
    const mat = (child as THREE.Mesh).material;
    if (mat instanceof THREE.MeshStandardMaterial && mat.emissiveIntensity > 0.5 && !glowMaterials.includes(mat)) {
      glowMaterials.push(mat);
    }
  });
  group.add(landmarkRig.group);

  // 7. Animated Town Residents & Stations
  const villagerStates = createVillagerStates(layout.villagers);
  for (const v of layout.villagers) {
    const rig = createVillagerMeshCompat(v, textures.contactShadow, castShadows);
    villagerRigs.push(rig);
    group.add(rig.root);
    if (rig.stationGroup) group.add(rig.stationGroup);
  }

  // 8. Interactive Bell Posts
  const interactiveProps = createInteractiveProps(
    layout.landmark.x,
    layout.landmark.z,
    layout.bellSpots,
    [],
  );
  for (const prop of interactiveProps) {
    if (prop.kind === 'cone') {
      const cone = createTrafficConeMesh(castShadows);
      cone.position.set(prop.x, 0, prop.z);
      coneMeshes.set(prop.id, cone);
      group.add(cone);
    } else if (prop.kind === 'bell') {
      const bellRig = createTownBellMesh(textures.contactShadow, castShadows);
      bellRig.group.position.set(prop.x, 0, prop.z);
      bellRigs.set(prop.id, bellRig);
      group.add(bellRig.group);
    }
  }

  // 9. Buildings with per-town architectural micro-relief wall bump & non-repeating facades
  const wallBump =
    spec.visualStyle === 'blossom_brick' || spec.visualStyle === 'canyon_sandstone'
      ? textures.wallBrickBump
      : textures.wallTimberBump;
  layout.buildings.forEach((b, bIdx) => {
    const mesh = createBuildingMesh(
      b,
      textures.contactShadow,
      castShadows,
      spec.visualStyle,
      wallBump,
      bIdx,
      spec.id,
    );
    mesh.traverse((child) => {
      if (child.userData.winterOnly) winterOnlyObjs.push(child);
      const mat = (child as THREE.Mesh).material;
      if (mat instanceof THREE.MeshStandardMaterial && mat.emissiveIntensity > 0.5 && !glowMaterials.includes(mat)) {
        glowMaterials.push(mat);
      }
    });
    const lx = Number(mesh.userData.doorLocalX ?? 0);
    const lz = Number(mesh.userData.doorLocalZ ?? b.d * 0.5 + 1.05);
    const cosF = Math.cos(b.facing);
    const sinF = Math.sin(b.facing);
    const doorWorldX = b.x + lx * cosF + lz * sinF;
    const doorWorldZ = b.z - lx * sinF + lz * cosF;
    const doorKind: InteriorKind =
      b.kind === 'garage'
        ? 'garage'
        : b.id === 'shuu-home'
          ? 'home'
          : (mesh.userData.doorKind as InteriorKind | undefined) ?? 'shop';
    buildingDoors.push({
      buildingId: b.id,
      buildingName: b.name,
      kind: doorKind,
      worldX: doorWorldX,
      worldZ: doorWorldZ,
      facing: b.facing,
      doorPivot: (mesh.userData.doorPivot as THREE.Group | undefined) ?? null,
      openAmount: 0,
    });
    group.add(mesh);
  });

  // 10. Distinct Town Props
  const destructibleProps = createDestructibleProps(layout.props);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x6f7b87, roughness: 0.9 });
  let pineIdx = 0;
  let snowmanIdx = 0;
  for (const p of layout.props) {
    if (p.kind === 'pine') {
      const treeRig = createPineTreeMesh(p.scale, castShadows);
      treeRig.root.traverse((child) => {
        if (child.userData.winterOnly) winterOnlyObjs.push(child);
        const mat = (child as THREE.Mesh).material;
        if (mat instanceof THREE.MeshStandardMaterial && mat.userData.isTreeFoliage && !treeFoliageMats.includes(mat)) {
          treeFoliageMats.push(mat);
        }
      });
      treeRig.root.position.set(p.x, 0, p.z);
      destructibleRigs.set(`pine-${pineIdx++}`, treeRig);
      group.add(treeRig.root);
    } else if (p.kind === 'palm') {
      const palm = createPalmTreeMesh(p.scale, castShadows);
      palm.position.set(p.x, 0, p.z);
      palm.rotation.y = p.x * 0.4;
      group.add(palm);
    } else if (p.kind === 'cactus') {
      const cactus = createCactusMesh(p.scale, castShadows);
      cactus.position.set(p.x, 0, p.z);
      cactus.rotation.y = p.z * 0.5;
      group.add(cactus);
    } else if (p.kind === 'hay') {
      const hay = createHayBaleMesh(p.scale, castShadows);
      hay.position.set(p.x, 0, p.z);
      hay.rotation.y = (p.x + p.z) * 0.25;
      group.add(hay);
    } else if (p.kind === 'crate') {
      const crate = createCargoCrateMesh(p.scale, castShadows);
      crate.position.set(p.x, 0, p.z);
      crate.rotation.y = p.x * 0.2;
      group.add(crate);
    } else if (p.kind === 'lamp') {
      const lamp = createStreetLampMesh(castShadows);
      lamp.traverse((child) => {
        const mat = (child as THREE.Mesh).material;
        if (mat instanceof THREE.MeshStandardMaterial && mat.emissiveIntensity > 0.5 && !glowMaterials.includes(mat)) {
          glowMaterials.push(mat);
        }
      });
      lamp.position.set(p.x, 0, p.z);
      group.add(lamp);
    } else if (p.kind === 'snowman') {
      const smRig = createSnowmanMesh(p.scale, castShadows);
      smRig.root.position.set(p.x, 0, p.z);
      smRig.root.rotation.y = Math.atan2(-(p.x - spec.worldX), -(p.z - spec.worldZ));
      winterOnlyObjs.push(smRig.root);
      destructibleRigs.set(`snowman-${snowmanIdx++}`, smRig);
      group.add(smRig.root);
    } else if (p.kind === 'rock') {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, 0), rockMat);
      rock.position.set(p.x, 0.65 * p.scale, p.z);
      rock.scale.set(p.scale * 1.2, p.scale * 0.85, p.scale);
      rock.rotation.set(0.3, p.x, 0.2);
      rock.castShadow = castShadows;
      rock.receiveShadow = true;
      group.add(rock);
    }
  }

  // 11. Town Notice Board placed on a clear sidewalk spot
  const noticeBoardPos = findClearNoticeBoardSpot(layout);
  const noticeBoardRig = createNoticeBoardMesh(castShadows);
  noticeBoardRig.group.position.set(noticeBoardPos.x, 0, noticeBoardPos.z);
  noticeBoardRig.group.rotation.y = noticeBoardPos.facing;
  glowMaterials.push(noticeBoardRig.lanternMat);
  group.add(noticeBoardRig.group);

  const obstacles = buildObstacleBoxesForLayout(layout);
  obstacles.push({
    x: noticeBoardPos.x,
    z: noticeBoardPos.z,
    halfW: 0.95,
    halfD: 0.45,
    kind: 'prop',
  });

  // 12. Indian Bazaar Street Atmosphere: Varied Stalls, Parked Auto/Cycle/Scooter & Festive Jhalar Bunting
  const bazaarStalls = findClearBazaarSpots(layout, noticeBoardPos, 3);
  bazaarStalls.forEach((stall, stallIdx) => {
    const stallMesh = createIndianDhabaStallMesh(stall.variant, castShadows, stallIdx);
    stallMesh.position.set(stall.x, 0, stall.z);
    stallMesh.rotation.y = stall.facing;
    group.add(stallMesh);
    obstacles.push({
      x: stall.x,
      z: stall.z,
      halfW: 1.2,
      halfD: 0.9,
      kind: 'prop',
    });
  });

  const parkedVehicles = findClearStreetVehicleSpots(layout, noticeBoardPos, bazaarStalls, 3);
  parkedVehicles.forEach((veh, vehIdx) => {
    const vehMesh = createParkedIndianVehicleMesh(veh.kind, castShadows, spec.id + vehIdx);
    vehMesh.position.set(veh.x, 0, veh.z);
    vehMesh.rotation.y = veh.facing;
    group.add(vehMesh);
    obstacles.push({
      x: veh.x,
      z: veh.z,
      halfW: veh.kind === 'auto' ? 1.05 : 0.72,
      halfD: veh.kind === 'auto' ? 0.95 : 0.58,
      kind: 'prop',
    });
  });

  for (const span of findLampBuntingPairs(layout.props)) {
    group.add(createStreetBuntingSpanMesh(span.ax, span.az, span.bx, span.bz));
  }

  const pondSpec = getShortcutPondSpec(layout.shortcutZone);

  return {
    townId: spec.id,
    spec,
    layout,
    group,
    obstacles,
    pondSpec,
    landmarkRig,
    shortcutRig,
    villagerRigs,
    villagerStates,
    interactiveProps,
    coneMeshes,
    bellRigs,
    destructibleProps,
    destructibleRigs,
    glowMaterials,
    winterOnlyObjs,
    treeFoliageMats,
    noticeBoardPos,
    noticeBoardRig,
    buildingDoors,
  };
}

function createVillagerMeshCompat(
  spec: VillagerSpec,
  contactShadowTex: THREE.Texture,
  castShadows: boolean,
): VillagerRig {
  return createVillagerMesh(spec, contactShadowTex, castShadows);
}

export function createChoreBeaconRig(): ChoreBeaconRig {
  const group = new THREE.Group();
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.35, 32), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;

  const pillarMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.85, 8.5, 20, 1, true), pillarMat);
  pillar.position.y = 4.25;

  group.add(ring, pillar);
  group.visible = false;
  return { group, ring, pillar, ringMat, pillarMat };
}
