import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createBrushedMetalRoughnessMap,
  createCliffDetailMaps,
  createCrateDetailTexture,
  createDeckPlankTexture,
  createEngravedCliffTexture,
  createEngravedOakTexture,
  createEngravedSailTexture,
  createKrakenBioMaps,
  createMasonryDetailMaps,
  createMasonryTexture,
  createOakDetailMaps,
  createOakNormalMap,
  createPennantPatternTexture,
  createSailDetailMaps,
  createSailNormalMap,
  createSoftShadowTexture,
} from './engravingTextures';
import { createLighthouseBeamMaterial } from './horizonWorldVfx';

import { SHIP_CREST_SPECS, type ShipCrestId } from '../game/contracts';
import type { ActId, EnemyArchetype } from '../game/campaign';
import { NG_PLUS_AFFIX_SPECS, type NgPlusAffixId } from '../game/dlcSeas';
import {
  BANNER_SPECS,
  LANTERN_COLOR_SPECS,
  SAIL_DYE_SPECS,
  type BannerId,
  type LanternColorId,
  type SailDyeId,
} from '../game/retentionSystems';
import {
  SHIP_CLASS_SPECS,
  type FigureheadId,
  type HullModuleId,
  type ShipClassId,
} from '../game/shipClasses';
import {
  FAR_RIDGE_RADIUS,
  MIST_RING_RADIUS,
  NEAR_RIDGE_RADIUS,
  PERIMETER_STACK_MIN_RADIUS,
  SKY_DOME_RADIUS,
} from '../game/worldBounds';
import {
  buildMerchantCrew,
  buildShipCrew,
  type BuiltShipCrew,
  type ShipCrewUpdateExtra,
} from './crewCharacterBuilder';
import {
  createPennantClothGeoAndSim,
  stepPennantClothSim,
  syncCapeBufferGeometry,
  type CapeClothSim,
  type CapeForceParams,
} from './clothVerlet';
import { isSharedAsset, markSharedAsset, markSharedAssets } from './threeDispose';

const SCRATCH_PENNANT_FORCE: CapeForceParams = {
  dt: 0.016,
  time: 0,
  shipSpeed: 0,
  turnInput: 0,
  shipRoll: 0,
  surgeY: 0,
  windAngleRelative: 0.35,
  combatIntensity: 0.2,
};

export interface BuiltShip {
  root: THREE.Group;
  visualBody: THREE.Group;
  shadowDisc: THREE.Mesh;
  sailMesh: THREE.Mesh;
  extraSailMeshes: THREE.Mesh[];
  pennantMesh: THREE.Mesh;
  lanternGlowMesh: THREE.Mesh;
  lanternWorldTarget: THREE.Object3D;
  mastTopTarget: THREE.Object3D;
  mastTopLocalY: number;
  crestAuraMesh: THREE.Mesh;
  cannonMuzzlesPort: THREE.Vector3[];
  cannonMuzzlesStbd: THREE.Vector3[];
  setSailAmount: (level: number) => void;
  setCrestGlow: (active: boolean) => void;
  setSailDamaged: (damaged: boolean) => void;
  setLightningSailState?: (state: 'none' | 'warning' | 'burning' | 'charred') => void;
  setUpgradeTier: (totalLevel: number) => void;
  setCrestStyle?: (crestId: ShipCrestId) => void;
  setShipLoadoutStyle?: (
    shipClass: ShipClassId,
    figurehead: FigureheadId,
    hullModule?: HullModuleId,
  ) => void;
  setCosmeticStyle?: (opts: {
    bannerId: BannerId;
    sailDye: SailDyeId;
    lanternColor: LanternColorId;
    hasPersonalFlag: boolean;
  }) => void;
  setNgPlusAffix?: (affix: NgPlusAffixId | null) => void;
  setTranslucentSpirit?: (enabled: boolean) => void;
  setSpecialShieldBroken?: (broken: boolean) => void;
  setBossEnraged?: (enraged: boolean) => void;
  setHitFlash?: (amount: number) => void;
  setTelegraphFlash?: (amount: number) => void;
  setHullDamageRatio?: (ratio: number) => void;
  triggerBroadsideRecoil?: (side: 'port' | 'starboard' | 'both') => void;
  triggerBoardingDuel?: () => void;
  triggerPistolSalvo?: (side: 'port' | 'starboard' | 'both') => void;
  setAbilityVfx: (opts: { smokeActive: boolean; stormWakeActive: boolean }) => void;
  updateAnimation: (
    time: number,
    squashY: number,
    speed: number,
    camDist?: number,
    dt?: number,
    crewExtra?: ShipCrewUpdateExtra,
  ) => void;
}

const sharedInkEdgeGeos = new Map<string, THREE.EdgesGeometry>();
const sharedInkEdgeMats = new Map<string, THREE.LineBasicMaterial>();
const sharedShipGeos = new Map<string, THREE.BufferGeometry>();
const sharedShipBasicMats = new Map<number, THREE.MeshBasicMaterial>();

function getSharedGeo<T extends THREE.BufferGeometry>(key: string, create: () => T): T {
  let geo = sharedShipGeos.get(key) as T | undefined;
  if (!geo) {
    geo = markSharedAsset(create());
    sharedShipGeos.set(key, geo);
  }
  return geo;
}

function getSharedBasicMat(hex: number): THREE.MeshBasicMaterial {
  let mat = sharedShipBasicMats.get(hex);
  if (!mat) {
    mat = markSharedAsset(new THREE.MeshBasicMaterial({ color: hex }));
    sharedShipBasicMats.set(hex, mat);
  }
  return mat;
}

interface MergePartSpec {
  geo: THREE.BufferGeometry;
  px?: number;
  py?: number;
  pz?: number;
  rx?: number;
  ry?: number;
  rz?: number;
  sx?: number;
  sy?: number;
  sz?: number;
}

const _mergePos = new THREE.Vector3();
const _mergeEuler = new THREE.Euler();
const _mergeQuat = new THREE.Quaternion();
const _mergeScale = new THREE.Vector3();
const _mergeMatrix = new THREE.Matrix4();

function mergeSharedPartGeometries(key: string, parts: MergePartSpec[]): THREE.BufferGeometry {
  return getSharedGeo(key, () => {
    const prepared: THREE.BufferGeometry[] = [];
    for (let i = 0; i < parts.length; i += 1) {
      const p = parts[i];
      const base = p.geo.index ? p.geo.toNonIndexed() : p.geo.clone();
      if (!base.getAttribute('normal')) {
        base.computeVertexNormals();
      }
      if (!base.getAttribute('uv')) {
        const count = base.getAttribute('position').count;
        base.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(count * 2), 2));
      }
      // Keep uniform attribute layout across all merged parts
      const attrNames = Object.keys(base.attributes);
      for (let a = 0; a < attrNames.length; a += 1) {
        const name = attrNames[a];
        if (name !== 'position' && name !== 'normal' && name !== 'uv') {
          base.deleteAttribute(name);
        }
      }
      _mergePos.set(p.px ?? 0, p.py ?? 0, p.pz ?? 0);
      _mergeEuler.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0, 'XYZ');
      _mergeQuat.setFromEuler(_mergeEuler);
      _mergeScale.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
      _mergeMatrix.compose(_mergePos, _mergeQuat, _mergeScale);
      base.applyMatrix4(_mergeMatrix);
      prepared.push(base);
    }
    const merged = mergeGeometries(prepared, false);
    for (let i = 0; i < prepared.length; i += 1) {
      prepared[i].dispose();
    }
    if (!merged) {
      return parts[0].geo.clone();
    }
    merged.computeBoundingSphere();
    return merged;
  });
}

function freezeStaticObject(obj: THREE.Object3D): void {
  obj.updateMatrix();
  obj.matrixAutoUpdate = false;
}

function freezeStaticHierarchy(root: THREE.Object3D, dynamicSet?: Set<THREE.Object3D>): void {
  root.traverse((child) => {
    if (dynamicSet && dynamicSet.has(child)) return;
    child.updateMatrix();
    child.matrixAutoUpdate = false;
  });
}

function addInkEdges(mesh: THREE.Mesh, thresholdAngle = 28, color = 0x0b0f1d, opacity = 0.42): void {
  let edges: THREE.EdgesGeometry;
  if (isSharedAsset(mesh.geometry)) {
    const edgeKey = `${mesh.geometry.uuid}_${thresholdAngle}`;
    let cached = sharedInkEdgeGeos.get(edgeKey);
    if (!cached) {
      cached = markSharedAsset(new THREE.EdgesGeometry(mesh.geometry, thresholdAngle));
      sharedInkEdgeGeos.set(edgeKey, cached);
    }
    edges = cached;
  } else {
    edges = new THREE.EdgesGeometry(mesh.geometry, thresholdAngle);
  }
  const matKey = `${color}_${opacity}`;
  let mat = sharedInkEdgeMats.get(matKey);
  if (!mat) {
    mat = markSharedAsset(new THREE.LineBasicMaterial({ color, transparent: true, opacity }));
    sharedInkEdgeMats.set(matKey, mat);
  }
  const line = new THREE.LineSegments(edges, mat);
  line.matrixAutoUpdate = false;
  mesh.add(line);
}

function createBillowingSailGeometry(width: number, height: number): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, height, 10, 8);
  const pos = geo.attributes.position;
  const halfW = Math.max(0.5, width * 0.52);
  const halfH = Math.max(0.5, height * 0.52);
  for (let i = 0; i < pos.count; i += 1) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const belly =
      Math.cos((px / halfW) * (Math.PI / 2)) *
      Math.cos((py / halfH) * (Math.PI / 2)) *
      0.62;
    pos.setZ(i, -belly);
  }
  geo.computeVertexNormals();
  return geo;
}

function hullHalfBeam(t: number): number {
  if (t <= 0.44) {
    const u = t / 0.44;
    return 0.04 + Math.pow(Math.sin(u * Math.PI * 0.5), 0.72) * 1.44;
  }
  if (t <= 0.74) {
    const u = (t - 0.44) / 0.3;
    return 1.48 - Math.sin(u * Math.PI * 0.5) * 0.08;
  }
  const u = (t - 0.74) / 0.26;
  return 1.4 - u * 0.26;
}

function hullSheerTop(t: number): number {
  const bowRise = Math.pow(Math.max(0, 1 - t / 0.38), 1.6) * 0.42;
  const sternRise = Math.pow(Math.max(0, (t - 0.65) / 0.35), 1.4) * 0.44;
  return 1.28 + bowRise + sternRise;
}

function createSculptedHullGeometry(): THREE.BufferGeometry {
  const stations = 18;
  const zBow = -5.85;
  const zStern = 3.85;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // 7 profile points per station around cross-section (port top -> chine -> keel -> stbd chine -> stbd top)
  const ringPts = 7;
  for (let i = 0; i <= stations; i += 1) {
    const t = i / stations;
    const z = zBow + (zStern - zBow) * t;
    const w = hullHalfBeam(t);
    const yTop = hullSheerTop(t);
    const yChine = 0.34 + (t < 0.2 ? (0.2 - t) * 0.85 : 0);
    const yKeel = -0.46 + (t < 0.14 ? (0.14 - t) * 1.15 : 0);
    const wChine = w * 0.78;

    const ring: Array<[number, number]> = [
      [-w, yTop],
      [-wChine, yChine],
      [-w * 0.24, yKeel],
      [0, yKeel - 0.08],
      [w * 0.24, yKeel],
      [wChine, yChine],
      [w, yTop],
    ];

    for (let j = 0; j < ringPts; j += 1) {
      const [rx, ry] = ring[j];
      positions.push(rx, ry, z);
      const u = (z - zBow) * 0.24;
      const v = 1 - THREE.MathUtils.clamp((ry + 0.54) / 2.25, 0, 1);
      uvs.push(u, v);
    }
  }

  for (let i = 0; i < stations; i += 1) {
    for (let j = 0; j < ringPts - 1; j += 1) {
      const a = i * ringPts + j;
      const b = (i + 1) * ringPts + j;
      const c = (i + 1) * ringPts + (j + 1);
      const d = i * ringPts + (j + 1);
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  // Stern transom closure
  const sternBase = stations * ringPts;
  const sternCenterIdx = positions.length / 3;
  positions.push(0, 0.72, zStern);
  uvs.push((zStern - zBow) * 0.24, 0.45);
  for (let j = 0; j < ringPts - 1; j += 1) {
    indices.push(sternBase + j, sternCenterIdx, sternBase + j + 1);
  }

  // Top deck hull closure (subtle deck camber inside bulwarks)
  for (let i = 0; i < stations; i += 1) {
    const a = i * ringPts;
    const b = i * ringPts + (ringPts - 1);
    const c = (i + 1) * ringPts + (ringPts - 1);
    const d = (i + 1) * ringPts;
    indices.push(a, b, d);
    indices.push(b, c, d);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createHullDeckPlateGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  const steps = 16;
  const zBow = -5.45;
  const zStern = 3.72;
  shape.moveTo(0, zBow);
  for (let i = 1; i <= steps; i += 1) {
    const t = i / steps;
    const z = zBow + (zStern - zBow) * t;
    const w = hullHalfBeam(t) * 0.89;
    shape.lineTo(w, z);
  }
  for (let i = steps; i >= 1; i -= 1) {
    const t = i / steps;
    const z = zBow + (zStern - zBow) * t;
    const w = hullHalfBeam(t) * 0.89;
    shape.lineTo(-w, z);
  }
  shape.closePath();

  const geo = new THREE.ShapeGeometry(shape, 12);
  geo.rotateX(Math.PI / 2);
  const uv = geo.attributes.uv;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i += 1) {
    uv.setXY(i, pos.getX(i) * 0.45 + 0.5, pos.getZ(i) * 0.24);
  }
  geo.computeVertexNormals();
  return geo;
}

function createCooperedBarrelGeometry(radius = 0.88, height = 1.95): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [];
  const halfH = height * 0.5;
  pts.push(new THREE.Vector2(0.01, -halfH));
  pts.push(new THREE.Vector2(radius * 0.76, -halfH));
  pts.push(new THREE.Vector2(radius * 0.92, -halfH * 0.55));
  pts.push(new THREE.Vector2(radius, 0));
  pts.push(new THREE.Vector2(radius * 0.92, halfH * 0.55));
  pts.push(new THREE.Vector2(radius * 0.76, halfH));
  pts.push(new THREE.Vector2(0.01, halfH));
  return new THREE.LatheGeometry(pts, 14);
}

let cachedSculptedHullGeo: THREE.BufferGeometry | null = null;
function getSharedSculptedHullGeometry(): THREE.BufferGeometry {
  if (!cachedSculptedHullGeo) cachedSculptedHullGeo = markSharedAsset(createSculptedHullGeometry());
  return cachedSculptedHullGeo;
}

let cachedDeckPlateGeo: THREE.BufferGeometry | null = null;
function getSharedDeckPlateGeometry(): THREE.BufferGeometry {
  if (!cachedDeckPlateGeo) cachedDeckPlateGeo = markSharedAsset(createHullDeckPlateGeometry());
  return cachedDeckPlateGeo;
}

interface SharedShipFittingGeos {
  stanchion: THREE.BoxGeometry;
  baluster: THREE.CylinderGeometry;
  carriage: THREE.BufferGeometry;
  lid: THREE.BoxGeometry;
  cascabel: THREE.SphereGeometry;
  breechBand: THREE.TorusGeometry;
  trunnion: THREE.CylinderGeometry;
  breechingLoop: THREE.TorusGeometry;
  truck: THREE.CylinderGeometry;
  barrel: THREE.BufferGeometry;
  muzzleRing: THREE.TorusGeometry;
  shotBall: THREE.SphereGeometry;
  grateSlat: THREE.BoxGeometry;
  qStep: THREE.BoxGeometry;
  fStep: THREE.BoxGeometry;
  ropeCoil: THREE.TorusGeometry;
  helmStand: THREE.BoxGeometry;
  wheelRim: THREE.TorusGeometry;
  wheelSpoke: THREE.CylinderGeometry;
  binnacleBody: THREE.CylinderGeometry;
  binnacleGlass: THREE.SphereGeometry;
  mastBand: THREE.CylinderGeometry;
  crowsNest: THREE.CylinderGeometry;
  nestRail: THREE.TorusGeometry;
  yard: THREE.CylinderGeometry;
  yardCap: THREE.SphereGeometry;
  bowSpray: THREE.ConeGeometry;
}

function createNavalCannonBarrelGeometry(): THREE.BufferGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.005, -0.51),
    new THREE.Vector2(0.068, -0.49),
    new THREE.Vector2(0.122, -0.44),
    new THREE.Vector2(0.132, -0.41),
    new THREE.Vector2(0.118, -0.37),
    new THREE.Vector2(0.112, -0.14),
    new THREE.Vector2(0.124, -0.12),
    new THREE.Vector2(0.102, -0.09),
    new THREE.Vector2(0.088, 0.18),
    new THREE.Vector2(0.098, 0.21),
    new THREE.Vector2(0.078, 0.24),
    new THREE.Vector2(0.074, 0.42),
    new THREE.Vector2(0.098, 0.47),
    new THREE.Vector2(0.088, 0.495),
    new THREE.Vector2(0.052, 0.495),
    new THREE.Vector2(0.048, 0.36),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

function createSteppedCarriageGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.27, -0.1);
  shape.lineTo(0.27, -0.1);
  shape.lineTo(0.27, 0.01);
  shape.lineTo(0.11, 0.01);
  shape.lineTo(0.11, 0.065);
  shape.lineTo(-0.06, 0.065);
  shape.lineTo(-0.06, 0.115);
  shape.lineTo(-0.27, 0.115);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.17);
  return geo;
}

let cachedShipFittingGeos: SharedShipFittingGeos | null = null;
function getSharedShipFittingGeos(): SharedShipFittingGeos {
  if (cachedShipFittingGeos) return cachedShipFittingGeos;
  cachedShipFittingGeos = {
    stanchion: new THREE.BoxGeometry(0.1, 0.3, 0.14),
    baluster: new THREE.CylinderGeometry(0.032, 0.04, 0.28, 6),
    carriage: createSteppedCarriageGeometry(),
    lid: new THREE.BoxGeometry(0.26, 0.04, 0.36),
    cascabel: new THREE.SphereGeometry(0.068, 6, 6),
    breechBand: new THREE.TorusGeometry(0.112, 0.022, 6, 10),
    trunnion: new THREE.CylinderGeometry(0.028, 0.028, 0.38, 6),
    breechingLoop: new THREE.TorusGeometry(0.11, 0.016, 5, 8, Math.PI),
    truck: new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8),
    barrel: createNavalCannonBarrelGeometry(),
    muzzleRing: new THREE.TorusGeometry(0.088, 0.02, 6, 10),
    shotBall: new THREE.SphereGeometry(0.06, 6, 6),
    grateSlat: new THREE.BoxGeometry(0.82, 0.03, 0.05),
    qStep: new THREE.BoxGeometry(0.28, 0.05, 0.14),
    fStep: new THREE.BoxGeometry(0.24, 0.045, 0.12),
    ropeCoil: new THREE.TorusGeometry(0.24, 0.06, 6, 14),
    helmStand: new THREE.BoxGeometry(0.24, 0.55, 0.24),
    wheelRim: new THREE.TorusGeometry(0.36, 0.045, 8, 18),
    wheelSpoke: new THREE.CylinderGeometry(0.02, 0.02, 0.86, 6),
    binnacleBody: new THREE.CylinderGeometry(0.11, 0.13, 0.34, 8),
    binnacleGlass: new THREE.SphereGeometry(0.085, 8, 6),
    mastBand: new THREE.CylinderGeometry(0.145, 0.145, 0.14, 10),
    crowsNest: new THREE.CylinderGeometry(0.48, 0.34, 0.36, 10),
    nestRail: new THREE.TorusGeometry(0.46, 0.035, 6, 12),
    yard: new THREE.CylinderGeometry(0.065, 0.085, 4.85, 8),
    yardCap: new THREE.SphereGeometry(0.085, 8, 6),
    bowSpray: new THREE.ConeGeometry(0.22, 1.35, 7),
  };
  return markSharedAssets(cachedShipFittingGeos);
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true): void {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function buildLanternCage(brassMat: THREE.Material, radius = 0.28, height = 0.54): THREE.Mesh {
  const key = `lantern_cage_${radius.toFixed(3)}_${height.toFixed(3)}`;
  const mergedGeo = getSharedGeo(key, () => {
    const topCap = new THREE.ConeGeometry(radius * 1.15, height * 0.42, 6);
    const botCap = new THREE.CylinderGeometry(radius * 0.82, radius * 0.52, height * 0.2, 6);
    const bar = new THREE.CylinderGeometry(0.02, 0.02, height * 0.88, 5);
    const parts: MergePartSpec[] = [
      { geo: topCap, py: height * 0.58 },
      { geo: botCap, py: -height * 0.46 },
    ];
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      parts.push({
        geo: bar,
        px: Math.cos(a) * radius * 0.9,
        py: 0.05,
        pz: Math.sin(a) * radius * 0.9,
      });
    }
    const merged = mergeSharedPartGeometries(`${key}_parts`, parts);
    topCap.dispose();
    botCap.dispose();
    bar.dispose();
    return merged;
  });
  const mesh = new THREE.Mesh(mergedGeo, brassMat);
  freezeStaticObject(mesh);
  return mesh;
}

interface SharedShipStaticMats {
  deckMat: THREE.MeshStandardMaterial;
  copperMat: THREE.MeshStandardMaterial;
  ironMat: THREE.MeshStandardMaterial;
  ropeMat: THREE.MeshStandardMaterial;
  riggingMat: THREE.LineBasicMaterial;
  crimsonPlayer: THREE.MeshStandardMaterial;
  crimsonEnemy: THREE.MeshStandardMaterial;
  cabinPlayer: THREE.MeshStandardMaterial;
  cabinEnemy: THREE.MeshStandardMaterial;
  enemyBrassMat: THREE.MeshStandardMaterial;
  shadowMat: THREE.MeshBasicMaterial;
}

let cachedShipStaticMats: SharedShipStaticMats | null = null;
function getSharedShipStaticMats(): SharedShipStaticMats {
  if (cachedShipStaticMats) return cachedShipStaticMats;
  const oakDetail = createOakDetailMaps();
  const oakNormal = createOakNormalMap();
  const metalRoughness = createBrushedMetalRoughnessMap();
  const deckTex = createDeckPlankTexture();
  cachedShipStaticMats = markSharedAssets({
    deckMat: new THREE.MeshStandardMaterial({
      map: deckTex,
      normalMap: oakNormal,
      normalScale: new THREE.Vector2(0.72, 0.72),
      bumpMap: oakDetail.bumpMap,
      bumpScale: 0.028,
      roughness: 0.76,
      metalness: 0.04,
    }),
    copperMat: new THREE.MeshStandardMaterial({
      color: 0x9b5a3c,
      roughnessMap: metalRoughness,
      roughness: 0.38,
      metalness: 0.74,
    }),
    ironMat: new THREE.MeshStandardMaterial({
      color: 0x262c38,
      roughnessMap: metalRoughness,
      roughness: 0.46,
      metalness: 0.82,
    }),
    ropeMat: new THREE.MeshStandardMaterial({ color: 0xb79765, roughness: 0.92 }),
    riggingMat: new THREE.LineBasicMaterial({
      color: 0x201814,
      transparent: true,
      opacity: 0.78,
    }),
    crimsonPlayer: new THREE.MeshStandardMaterial({
      color: 0x7c1f1a,
      bumpMap: oakDetail.bumpMap,
      bumpScale: 0.02,
      roughness: 0.62,
      metalness: 0.08,
    }),
    crimsonEnemy: new THREE.MeshStandardMaterial({
      color: 0x521d1a,
      bumpMap: oakDetail.bumpMap,
      bumpScale: 0.02,
      roughness: 0.62,
      metalness: 0.08,
    }),
    cabinPlayer: new THREE.MeshStandardMaterial({
      color: 0xffd27a,
      emissive: new THREE.Color(0xffa63f),
      emissiveIntensity: 0.72,
      roughness: 0.24,
    }),
    cabinEnemy: new THREE.MeshStandardMaterial({
      color: 0xffd27a,
      emissive: new THREE.Color(0xff7b36),
      emissiveIntensity: 0.92,
      roughness: 0.24,
    }),
    enemyBrassMat: new THREE.MeshStandardMaterial({
      color: 0xd9aa50,
      roughnessMap: metalRoughness,
      roughness: 0.3,
      metalness: 0.84,
      emissive: 0x3d2204,
      emissiveIntensity: 0.18,
    }),
    shadowMat: new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  });
  return cachedShipStaticMats;
}

export function buildCorsairShip(
  options: {
    isEnemy?: boolean;
    isBoss?: boolean;
    scale?: number;
    archetype?: EnemyArchetype;
    actId?: ActId;
    crestId?: ShipCrestId;
    isConvoyEscort?: boolean;
    isVexmoreAlly?: boolean;
    shipClass?: ShipClassId;
    figurehead?: FigureheadId;
    hullModule?: HullModuleId;
  } = {},
): BuiltShip {
  const isBoss = options.isBoss ?? options.archetype === 'boss';
  const archetype: EnemyArchetype = options.archetype ?? (isBoss ? 'boss' : 'brig');
  const isEnemy = options.isEnemy ?? isBoss;
  const isWraith = archetype === 'wraith';
  const actId: ActId = options.actId ?? 1;
  const isConvoyEscort = Boolean(options.isConvoyEscort);
  const isVexmoreAlly = Boolean(options.isVexmoreAlly);
  let activeShipClass: ShipClassId = options.shipClass ?? 'sloop';
  let activeHullModule: HullModuleId = options.hullModule ?? 'standard';
  let scale =
    options.scale ??
    (isBoss ? 1.48 : !isEnemy ? (SHIP_CLASS_SPECS[activeShipClass]?.hullScale ?? 1) : 1);

  const root = new THREE.Group();
  const visualBody = new THREE.Group();
  visualBody.scale.setScalar(scale);
  visualBody.position.y = 0.28 * scale;
  root.add(visualBody);

  // Soft elliptical contact shadow anchored on waterline
  const staticMats = getSharedShipStaticMats();
  const shadowMat = staticMats.shadowMat;
  const shadowDisc = new THREE.Mesh(
    getSharedGeo('ship_shadow_disc', () => new THREE.PlaneGeometry(6.2, 12.2)),
    shadowMat,
  );
  shadowDisc.scale.setScalar(scale);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.08;
  root.add(shadowDisc);

  const hullColor = isWraith
    ? '#2e4e6e'
    : isVexmoreAlly
      ? '#2d5c6e'
      : isConvoyEscort
        ? '#8f6b46'
        : isBoss
          ? actId === 3
            ? '#1c243a'
            : actId === 2
              ? '#3b2421'
              : '#5c2020'
          : isEnemy
            ? '#734232'
            : '#94523A';
  const oakTex = createEngravedOakTexture(hullColor);
  const oakDetail = createOakDetailMaps();
  const oakNormal = createOakNormalMap();
  const metalRoughness = createBrushedMetalRoughnessMap();
  const fittingGeos = getSharedShipFittingGeos();

  const hullMat = new THREE.MeshPhysicalMaterial({
    map: oakTex,
    normalMap: oakNormal,
    normalScale: new THREE.Vector2(0.88, 0.88),
    bumpMap: oakDetail.bumpMap,
    bumpScale: 0.04,
    roughnessMap: oakDetail.roughnessMap,
    roughness: isWraith || isVexmoreAlly ? 0.42 : 0.72,
    metalness: isWraith || isVexmoreAlly ? 0.18 : 0.08,
    clearcoat: isWraith || isVexmoreAlly ? 0.25 : 0.16,
    clearcoatRoughness: 0.56,
    transparent: isWraith || isVexmoreAlly,
    opacity: isWraith ? 0.74 : isVexmoreAlly ? 0.68 : 1.0,
    emissive: new THREE.Color(isWraith ? 0x1e6f8c : isVexmoreAlly ? 0x26857b : 0x000000),
    emissiveIntensity: isWraith ? 0.55 : isVexmoreAlly ? 0.42 : 0,
  });

  const deckMat = staticMats.deckMat;

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: isEnemy ? 0x3b2a24 : 0x3f271b,
    normalMap: oakNormal,
    normalScale: new THREE.Vector2(0.55, 0.55),
    bumpMap: oakDetail.bumpMap,
    bumpScale: 0.025,
    roughness: 0.74,
    metalness: 0.08,
  });

  const crimsonPaintMat = isEnemy ? staticMats.crimsonEnemy : staticMats.crimsonPlayer;
  const copperMat = staticMats.copperMat;
  const ironMat = staticMats.ironMat;

  const brassMat = isEnemy
    ? staticMats.enemyBrassMat
    : new THREE.MeshStandardMaterial({
        color: 0xd9aa50,
        roughnessMap: metalRoughness,
        roughness: 0.30,
        metalness: 0.84,
        emissive: 0x3d2204,
        emissiveIntensity: 0.18,
      });

  const cabinGlowMat = isEnemy ? staticMats.cabinEnemy : staticMats.cabinPlayer;

  // Camera-distance 3-tier LOD groups: mid (<96m) & fine (<46m)
  const midDetailGroup = new THREE.Group();
  visualBody.add(midDetailGroup);
  const fineDetailGroup = new THREE.Group();
  visualBody.add(fineDetailGroup);

  // Named AnimationMixer pivot hierarchy for hero flagship (engine-owned in NavalGymScene)
  const rigPivot = new THREE.Group();
  rigPivot.name = 'rigPivot';
  visualBody.add(rigPivot);

  const sailPivot = new THREE.Group();
  sailPivot.name = 'sailPivot';
  sailPivot.position.set(0, 0, -0.35);
  rigPivot.add(sailPivot);

  const helmPivot = new THREE.Group();
  helmPivot.name = 'helmPivot';
  helmPivot.position.set(0, 2.38, 1.58);
  visualBody.add(helmPivot);

  const pennantPivot = new THREE.Group();
  pennantPivot.name = 'pennantPivot';
  pennantPivot.position.set(0, !isEnemy ? 9.02 : 7.62, !isEnemy ? -0.35 : 0.35);
  rigPivot.add(pennantPivot);

  // Articulated 3D Hero Captain & Crew / Enemy Admiral & Crew
  const shipCrew: BuiltShipCrew = buildShipCrew({
    isEnemy,
    isBoss,
    archetype,
    shipClass: activeShipClass,
    actId,
    isConvoyEscort,
  });
  if (options.crestId && !isEnemy && !isConvoyEscort) {
    shipCrew.setCrestStyle(options.crestId);
  }
  visualBody.add(shipCrew.deckCharactersGroup);
  rigPivot.add(shipCrew.rigLookoutGroup);

  // 1. Sculpted Tapered Hull + Planked Main Deck + Keel + Rudder (cached shared geometries)
  const hull = new THREE.Mesh(getSharedSculptedHullGeometry(), hullMat);
  hull.castShadow = true;
  hull.receiveShadow = true;
  addInkEdges(hull, 38, 0x0b0f1d, 0.34);
  freezeStaticObject(hull);
  visualBody.add(hull);

  const mainDeck = new THREE.Mesh(getSharedDeckPlateGeometry(), deckMat);
  mainDeck.position.y = 1.24;
  mainDeck.receiveShadow = true;
  freezeStaticObject(mainDeck);
  visualBody.add(mainDeck);

  const keel = new THREE.Mesh(
    getSharedGeo('ship_keel_deep', () => new THREE.BoxGeometry(0.24, 0.58, 8.95)),
    darkTrimMat,
  );
  keel.position.set(0, -0.18, -0.82);
  freezeStaticObject(keel);
  visualBody.add(keel);

  const rudder = new THREE.Mesh(
    getSharedGeo('ship_rudder', () => new THREE.BoxGeometry(0.16, 1.15, 0.92)),
    crimsonPaintMat,
  );
  rudder.position.set(0, 0.28, 4.22);
  freezeStaticObject(rudder);
  visualBody.add(rudder);

  // Copper waterline sheathing & oak rubbing wales across all combat hulls (batched 36 -> 3 draw calls)
  const buildShipBandGeo = (kind: 'copper' | 'lwale' | 'uwale'): THREE.BufferGeometry =>
    getSharedGeo(`ship_merged_${kind}`, () => {
      const parts: MergePartSpec[] = [];
      for (let seg = 0; seg < 6; seg += 1) {
        const t0 = 0.18 + (seg / 6) * 0.76;
        const t1 = 0.18 + ((seg + 1) / 6) * 0.76;
        const tm = (t0 + t1) * 0.5;
        const zm = -5.85 + tm * 9.7;
        const segLen = (t1 - t0) * 9.75;
        const wHalf = hullHalfBeam(tm);
        const sheerY = hullSheerTop(tm);
        const geo =
          kind === 'copper'
            ? getSharedGeo(`ship_copper_${seg}`, () => new THREE.BoxGeometry(0.08, 0.46, segLen))
            : kind === 'lwale'
              ? getSharedGeo(`ship_lwale_${seg}`, () => new THREE.BoxGeometry(0.11, 0.12, segLen * 1.03))
              : getSharedGeo(`ship_uwale_${seg}`, () => new THREE.BoxGeometry(0.11, 0.11, segLen * 1.03));
        const pxMult = kind === 'copper' ? wHalf * 0.84 : kind === 'lwale' ? wHalf * 0.97 : wHalf * 1.0;
        const py = kind === 'copper' ? 0.32 : kind === 'lwale' ? sheerY - 0.38 : sheerY - 0.14;
        const rotYBase = tm < 0.44 ? -0.18 : tm > 0.74 ? 0.08 : 0;
        for (const side of [-1, 1]) {
          parts.push({ geo, px: side * pxMult, py, pz: zm, ry: side * rotYBase });
        }
      }
      return mergeSharedPartGeometries(`ship_merged_${kind}_raw`, parts);
    });

  midDetailGroup.add(new THREE.Mesh(buildShipBandGeo('copper'), isWraith ? ironMat : copperMat));
  midDetailGroup.add(new THREE.Mesh(buildShipBandGeo('lwale'), darkTrimMat));
  midDetailGroup.add(
    new THREE.Mesh(buildShipBandGeo('uwale'), isBoss && actId === 3 ? ironMat : crimsonPaintMat),
  );

  // Hero Flagship Hull Craftsmanship: bow trailboards, chainwales & sheer balusters (batched by material)
  if (!isEnemy) {
    const bowDarkTrimGeo = mergeSharedPartGeometries('ship_p_bow_dark', [
      {
        geo: getSharedGeo('ship_cutwater', () => new THREE.BoxGeometry(0.22, 1.12, 1.24)),
        py: 0.88,
        pz: -5.56,
        rx: 0.44,
      },
      {
        geo: getSharedGeo('ship_channel', () => new THREE.BoxGeometry(0.26, 0.09, 2.25)),
        px: -1.48,
        py: 1.12,
        pz: -0.35,
      },
      {
        geo: getSharedGeo('ship_channel', () => new THREE.BoxGeometry(0.26, 0.09, 2.25)),
        px: 1.48,
        py: 1.12,
        pz: -0.35,
      },
    ]);
    const bowDarkMesh = new THREE.Mesh(bowDarkTrimGeo, darkTrimMat);
    freezeStaticObject(bowDarkMesh);
    visualBody.add(bowDarkMesh);

    const bowBrassGeo = mergeSharedPartGeometries('ship_p_bow_brass', [
      {
        geo: getSharedGeo('ship_headrail', () => new THREE.BoxGeometry(0.06, 0.1, 1.62)),
        px: -0.32,
        py: 1.48,
        pz: -5.25,
        rx: -0.2,
        ry: 0.22,
      },
      {
        geo: getSharedGeo('ship_headrail', () => new THREE.BoxGeometry(0.06, 0.1, 1.62)),
        px: 0.32,
        py: 1.48,
        pz: -5.25,
        rx: -0.2,
        ry: -0.22,
      },
    ]);
    const bowBrassMesh = new THREE.Mesh(bowBrassGeo, brassMat);
    freezeStaticObject(bowBrassMesh);
    visualBody.add(bowBrassMesh);

    const fineBowIronParts: MergePartSpec[] = [
      {
        geo: getSharedGeo('ship_gammon', () => new THREE.TorusGeometry(0.19, 0.036, 6, 12)),
        py: 1.48,
        pz: -5.52,
        rx: 0.45,
      },
    ];
    const fineBowDarkParts: MergePartSpec[] = [];
    const fineBowBrassParts: MergePartSpec[] = [];
    const catheadGeo = getSharedGeo('ship_cathead', () => new THREE.BoxGeometry(0.46, 0.1, 0.12));
    const sheaveGeo = getSharedGeo('ship_sheave', () => new THREE.CylinderGeometry(0.055, 0.055, 0.11, 8));
    const lowerCheekGeo = getSharedGeo('ship_lcheek', () => new THREE.BoxGeometry(0.055, 0.085, 1.28));
    const hawseGeo = getSharedGeo('ship_hawse', () => new THREE.TorusGeometry(0.085, 0.024, 6, 10));
    const deadeyeGeo = getSharedGeo('ship_deadeye', () => new THREE.CylinderGeometry(0.085, 0.085, 0.055, 8));
    const stropGeo = getSharedGeo('ship_strop', () => new THREE.BoxGeometry(0.04, 0.24, 0.045));
    const pintleGeo = getSharedGeo('ship_pintle', () => new THREE.BoxGeometry(0.22, 0.06, 0.44));

    for (const side of [-1, 1]) {
      fineBowBrassParts.push(
        { geo: lowerCheekGeo, px: side * 0.28, py: 1.18, pz: -5.18, rx: -0.1, ry: side * -0.26 },
        { geo: hawseGeo, px: side * 0.56, py: 1.18, pz: -4.78, ry: side * -0.68 },
        { geo: sheaveGeo, px: side * 1.05, py: 1.64, pz: -4.52 },
      );
      fineBowDarkParts.push({ geo: catheadGeo, px: side * 0.88, py: 1.66, pz: -4.45, ry: side * -0.35 });
      for (const dz of [-1.25, -0.35, 0.55]) {
        fineBowIronParts.push(
          { geo: deadeyeGeo, px: side * 1.56, py: 1.21, pz: dz, rz: Math.PI / 2 },
          { geo: stropGeo, px: side * 1.54, py: 1.03, pz: dz },
        );
      }
      for (const py of [0.08, 0.54]) {
        fineBowBrassParts.push({ geo: pintleGeo, py, pz: 4.08 });
      }
    }
    fineDetailGroup.add(
      new THREE.Mesh(mergeSharedPartGeometries('ship_p_fine_bow_iron', fineBowIronParts), ironMat),
      new THREE.Mesh(mergeSharedPartGeometries('ship_p_fine_bow_dark', fineBowDarkParts), darkTrimMat),
      new THREE.Mesh(mergeSharedPartGeometries('ship_p_fine_bow_brass', fineBowBrassParts), brassMat),
    );
  }

  // Port & Starboard curved gunwale brass rails + InstancedMesh oak bulwark stanchions & turned balusters
  const postCount = !isEnemy ? 10 : 7;
  const instDummy = new THREE.Object3D();
  const postInst = new THREE.InstancedMesh(fittingGeos.stanchion, darkTrimMat, postCount * 2);
  postInst.castShadow = true;
  let postIdx = 0;
  let balusterInst: THREE.InstancedMesh | null = null;
  let balusterIdx = 0;
  if (!isEnemy) {
    balusterInst = new THREE.InstancedMesh(fittingGeos.baluster, brassMat, (postCount - 1) * 2);
  }
  for (const side of [-1, 1]) {
    for (let s = 0; s < postCount; s += 1) {
      const t = 0.2 + (s / (postCount - 1)) * 0.72;
      const z = -5.85 + t * 9.7;
      const x = side * hullHalfBeam(t) * 0.94;
      const y = hullSheerTop(t);
      instDummy.position.set(x, y + 0.08, z);
      instDummy.rotation.set(0, 0, 0);
      instDummy.scale.setScalar(1);
      instDummy.updateMatrix();
      postInst.setMatrixAt(postIdx++, instDummy.matrix);

      if (balusterInst && s < postCount - 1) {
        instDummy.position.set(x * 0.98, y + 0.16, z + 0.38);
        instDummy.updateMatrix();
        balusterInst.setMatrixAt(balusterIdx++, instDummy.matrix);
      }
    }
    const rail = new THREE.Mesh(
      getSharedGeo('ship_rail', () => new THREE.BoxGeometry(0.11, 0.11, 7.15)),
      brassMat,
    );
    rail.position.set(side * 1.38, 1.4, -0.05);
    rail.castShadow = true;
    visualBody.add(rail);
  }
  postInst.instanceMatrix.needsUpdate = true;
  midDetailGroup.add(postInst);
  if (balusterInst) {
    balusterInst.instanceMatrix.needsUpdate = true;
    fineDetailGroup.add(balusterInst);
  }

  // Bowsprit + Jibboom + Spritsail Yard + Martingale + carved figurehead prow
  const bowsprit = new THREE.Mesh(
    getSharedGeo(isEnemy ? 'ship_bowsprit_e' : 'ship_bowsprit_p', () =>
      new THREE.CylinderGeometry(0.07, 0.15, !isEnemy ? 4.35 : 3.6, 8),
    ),
    darkTrimMat,
  );
  bowsprit.rotation.x = -Math.PI * 0.38;
  bowsprit.position.set(0, 1.78, !isEnemy ? -6.1 : -5.85);
  bowsprit.castShadow = true;
  freezeStaticObject(bowsprit);
  visualBody.add(bowsprit);

  if (!isEnemy) {
    const jibboom = new THREE.Mesh(
      getSharedGeo('ship_jibboom', () => new THREE.CylinderGeometry(0.04, 0.068, 2.2, 7)),
      darkTrimMat,
    );
    jibboom.rotation.x = -Math.PI * 0.37;
    jibboom.position.set(0, 2.52, -7.52);
    jibboom.castShadow = true;
    freezeStaticObject(jibboom);
    visualBody.add(jibboom);

    const spritsailYard = new THREE.Mesh(
      getSharedGeo('ship_spritsail_yard', () => new THREE.CylinderGeometry(0.038, 0.048, 2.05, 7)),
      darkTrimMat,
    );
    spritsailYard.rotation.z = Math.PI / 2;
    spritsailYard.position.set(0, 1.62, -6.35);
    freezeStaticObject(spritsailYard);
    visualBody.add(spritsailYard);

    const striker = new THREE.Mesh(
      getSharedGeo('ship_striker', () => new THREE.CylinderGeometry(0.03, 0.045, 0.72, 6)),
      ironMat,
    );
    striker.position.set(0, 1.56, -6.55);
    fineDetailGroup.add(striker);
  }

  const jibRing = new THREE.Mesh(
    getSharedGeo('ship_jib_ring', () => new THREE.TorusGeometry(0.14, 0.03, 6, 12)),
    brassMat,
  );
  jibRing.position.set(0, 2.2, -6.55);
  freezeStaticObject(jibRing);
  visualBody.add(jibRing);

  const figurehead = new THREE.Mesh(
    getSharedGeo('ship_fig_none', () => new THREE.ConeGeometry(0.24, 0.95, 6)),
    brassMat,
  );
  figurehead.rotation.x = -Math.PI * 0.42;
  figurehead.position.set(0, 1.15, -5.95);
  figurehead.castShadow = true;
  freezeStaticObject(figurehead);
  visualBody.add(figurehead);

  // Player Custom Bow Figurehead Variants ('ram' | 'serpent' | 'phoenix') using sculpted shared geometries
  let figRamGroup: THREE.Group | null = null;
  let figSerpentGroup: THREE.Group | null = null;
  let figPhoenixGroup: THREE.Group | null = null;
  let figSerpentGem: THREE.Mesh | null = null;
  let figPhoenixCore: THREE.Mesh | null = null;
  if (!isEnemy && !isConvoyEscort) {
    figRamGroup = new THREE.Group();
    const ramTipGeo = getSharedGeo('ship_fig_ram_lathe', () => {
      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.01, -1.2),
        new THREE.Vector2(0.46, -0.92),
        new THREE.Vector2(0.38, -0.25),
        new THREE.Vector2(0.28, 0.45),
        new THREE.Vector2(0.11, 0.95),
        new THREE.Vector2(0.005, 1.28),
      ];
      return new THREE.LatheGeometry(pts, 12);
    });
    const ironRamCone = new THREE.Mesh(ramTipGeo, ironMat);
    ironRamCone.rotation.x = -Math.PI / 2;
    ironRamCone.position.set(0, 0.62, -6.72);
    const ramFin = new THREE.Mesh(
      getSharedGeo('ship_fig_ram_fin', () => new THREE.BoxGeometry(0.12, 0.68, 1.35)),
      brassMat,
    );
    ramFin.position.set(0, 0.92, -6.32);
    ramFin.rotation.x = 0.28;
    const ramCollar = new THREE.Mesh(
      getSharedGeo('ship_fig_ram_collar', () => new THREE.TorusGeometry(0.43, 0.09, 6, 14)),
      brassMat,
    );
    ramCollar.position.set(0, 0.62, -5.72);
    const ramForeRib = new THREE.Mesh(
      getSharedGeo('ship_fig_ram_rib', () => new THREE.TorusGeometry(0.32, 0.065, 6, 12)),
      brassMat,
    );
    ramForeRib.position.set(0, 0.62, -6.45);
    figRamGroup.add(ironRamCone, ramFin, ramCollar, ramForeRib);
    figRamGroup.visible = options.figurehead === 'ram';
    freezeStaticHierarchy(figRamGroup);
    visualBody.add(figRamGroup);

    figSerpentGroup = new THREE.Group();
    const serpentCoilGeo = getSharedGeo('ship_fig_serp_coil', () => {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.95, -5.45),
        new THREE.Vector3(0, 1.38, -5.85),
        new THREE.Vector3(0, 1.92, -5.92),
        new THREE.Vector3(0, 2.02, -6.42),
        new THREE.Vector3(0, 1.88, -6.72),
      ]);
      return new THREE.TubeGeometry(curve, 16, 0.14, 8, false);
    });
    const serpentNeck = new THREE.Mesh(serpentCoilGeo, brassMat);
    const serpentHead = new THREE.Mesh(
      getSharedGeo('ship_fig_serp_head', () => new THREE.ConeGeometry(0.24, 0.72, 7)),
      brassMat,
    );
    serpentHead.rotation.x = -Math.PI * 0.45;
    serpentHead.position.set(0, 1.88, -6.74);
    const serpentJaw = new THREE.Mesh(
      getSharedGeo('ship_fig_serp_jaw', () => new THREE.BoxGeometry(0.2, 0.1, 0.48)),
      brassMat,
    );
    serpentJaw.position.set(0, 1.72, -6.74);
    serpentJaw.rotation.x = 0.24;
    const serpentCrest = new THREE.Mesh(
      getSharedGeo('ship_fig_serp_crest', () => new THREE.OctahedronGeometry(0.24, 0)),
      getSharedBasicMat(0x54f2a8),
    );
    serpentCrest.position.set(0, 2.08, -6.46);
    figSerpentGem = serpentCrest;
    const dorsalFinGeo = getSharedGeo('ship_fig_serp_fin', () => new THREE.ConeGeometry(0.08, 0.34, 4));
    for (let f = 0; f < 3; f += 1) {
      const df = new THREE.Mesh(dorsalFinGeo, brassMat);
      df.position.set(0, 1.56 + f * 0.22, -5.82 - f * 0.2);
      df.rotation.x = 0.48;
      figSerpentGroup.add(df);
    }
    figSerpentGroup.add(serpentNeck, serpentHead, serpentJaw, serpentCrest);
    figSerpentGroup.visible = options.figurehead === 'serpent';
    freezeStaticHierarchy(figSerpentGroup, new Set([serpentCrest]));
    visualBody.add(figSerpentGroup);

    figPhoenixGroup = new THREE.Group();
    const emberMat = getSharedBasicMat(0xff8c38);
    const phxBreast = new THREE.Mesh(
      getSharedGeo('ship_fig_phx_breast', () => new THREE.ConeGeometry(0.28, 0.92, 8)),
      brassMat,
    );
    phxBreast.rotation.x = -Math.PI * 0.35;
    phxBreast.position.set(0, 1.38, -6.18);
    const phxBeak = new THREE.Mesh(
      getSharedGeo('ship_fig_phx_beak', () => new THREE.ConeGeometry(0.11, 0.38, 6)),
      brassMat,
    );
    phxBeak.rotation.x = -Math.PI * 0.56;
    phxBeak.position.set(0, 1.92, -6.58);
    const phxCore = new THREE.Mesh(
      getSharedGeo('ship_fig_phx_core', () => new THREE.OctahedronGeometry(0.26, 0)),
      emberMat,
    );
    phxCore.position.set(0, 1.68, -6.44);
    figPhoenixCore = phxCore;
    figPhoenixGroup.add(phxBreast, phxBeak, phxCore);
    const wingGeo = getSharedGeo('ship_fig_phx_wing', () => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.lineTo(0.82, 0.22);
      s.lineTo(1.06, 0.04);
      s.lineTo(0.76, -0.28);
      s.lineTo(0, -0.2);
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.015, bevelSegments: 1 });
      g.rotateX(Math.PI * 0.45);
      return g;
    });
    const featherGeo = getSharedGeo('ship_fig_phx_feather', () => new THREE.ConeGeometry(0.1, 0.62, 5));
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(wingGeo, brassMat);
      wing.position.set(s * 0.16, 1.56, -6.12);
      if (s < 0) wing.scale.x = -1;
      wing.rotation.z = s * 0.42;
      wing.rotation.y = s * -0.28;
      const feather = new THREE.Mesh(featherGeo, emberMat);
      feather.position.set(s * 0.72, 1.78, -5.94);
      feather.rotation.z = s * 0.96;
      feather.rotation.x = 0.24;
      figPhoenixGroup.add(wing, feather);
    }
    figPhoenixGroup.visible = options.figurehead === 'phoenix';
    freezeStaticHierarchy(figPhoenixGroup, new Set([phxCore]));
    visualBody.add(figPhoenixGroup);
  }

  // Player Custom Hull Module 3D Attachments ('standard' | 'ironRam' | 'icebreaker' | 'auxSails')
  const modIronRamGroup = new THREE.Group();
  if (!isEnemy) {
    const prowSpear = new THREE.Mesh(
      getSharedGeo('ship_mod_ram_spear_lathe', () => {
        const pts: THREE.Vector2[] = [
          new THREE.Vector2(0.01, -1.05),
          new THREE.Vector2(0.48, -0.78),
          new THREE.Vector2(0.36, 0.1),
          new THREE.Vector2(0.16, 0.75),
          new THREE.Vector2(0.005, 1.12),
        ];
        return new THREE.LatheGeometry(pts, 10);
      }),
      ironMat,
    );
    prowSpear.rotation.x = -Math.PI / 2;
    prowSpear.position.set(0, 0.48, -6.58);
    const prowBand = new THREE.Mesh(
      getSharedGeo('ship_mod_ram_band', () => new THREE.TorusGeometry(0.44, 0.06, 6, 12)),
      brassMat,
    );
    prowBand.position.set(0, 0.48, -5.82);
    modIronRamGroup.add(prowSpear, prowBand);
    const cheekGeo = getSharedGeo('ship_mod_ram_cheek', () => new THREE.BoxGeometry(0.14, 0.54, 1.85));
    for (const side of [-1, 1]) {
      const cheekPlate = new THREE.Mesh(cheekGeo, ironMat);
      cheekPlate.position.set(side * 0.52, 0.55, -5.1);
      cheekPlate.rotation.y = side * -0.28;
      modIronRamGroup.add(cheekPlate);
    }
  }
  modIronRamGroup.visible = !isEnemy && activeHullModule === 'ironRam';
  freezeStaticHierarchy(modIronRamGroup);
  visualBody.add(modIronRamGroup);

  const modIcebreakerGroup = new THREE.Group();
  if (!isEnemy) {
    const iceWedge = new THREE.Mesh(
      getSharedGeo('ship_mod_ice_wedge_bevel', () => {
        const s = new THREE.Shape();
        s.moveTo(-0.34, 0);
        s.lineTo(0, -1.35);
        s.lineTo(0.34, 0);
        s.lineTo(0.24, 1.05);
        s.lineTo(-0.24, 1.05);
        s.closePath();
        const g = new THREE.ExtrudeGeometry(s, { depth: 1.08, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
        g.rotateX(Math.PI / 2);
        return g;
      }),
      ironMat,
    );
    iceWedge.position.set(0, 1.1, -5.95);
    iceWedge.rotation.x = 0.24;
    modIcebreakerGroup.add(iceWedge);
    const toothGeo = getSharedGeo('ship_mod_ice_tooth', () => new THREE.ConeGeometry(0.14, 0.42, 4));
    for (let t = 0; t < 4; t += 1) {
      const tooth = new THREE.Mesh(toothGeo, brassMat);
      tooth.rotation.x = -Math.PI * 0.36;
      tooth.position.set(0, 0.32 + t * 0.24, -6.92 + t * 0.26);
      modIcebreakerGroup.add(tooth);
    }
  }
  modIcebreakerGroup.visible = !isEnemy && activeHullModule === 'icebreaker';
  freezeStaticHierarchy(modIcebreakerGroup);
  visualBody.add(modIcebreakerGroup);

  const anchorRingGeo = getSharedGeo('ship_anchor_ring', () => new THREE.TorusGeometry(0.16, 0.04, 6, 10));
  for (const side of [-1, 1]) {
    const anchorRing = new THREE.Mesh(anchorRingGeo, ironMat);
    anchorRing.position.set(side * 0.72, 1.18, -4.45);
    anchorRing.rotation.y = Math.PI / 2;
    freezeStaticObject(anchorRing);
    visualBody.add(anchorRing);
  }
  if (!isEnemy) {
    const shankGeo = getSharedGeo('ship_anchor_shank', () => new THREE.CylinderGeometry(0.035, 0.04, 0.62, 6));
    const flukeGeo = getSharedGeo('ship_anchor_fluke', () => new THREE.BoxGeometry(0.08, 0.1, 0.38));
    fineDetailGroup.add(
      new THREE.Mesh(
        mergeSharedPartGeometries('ship_p_anchor_iron', [
          { geo: shankGeo, px: -0.78, py: 0.88, pz: -4.45 },
          { geo: flukeGeo, px: -0.78, py: 0.62, pz: -4.45 },
          { geo: shankGeo, px: 0.78, py: 0.88, pz: -4.45 },
          { geo: flukeGeo, px: 0.78, py: 0.62, pz: -4.45 },
        ]),
        ironMat,
      ),
    );
  }

  // 2. Tapered Quarterdeck Castle (flush inside stern hull taper), Ornate Stern Gallery & Helm
  const qGeo = getSharedGeo('ship_quarter_deck', () => {
    const qShape = new THREE.Shape();
    qShape.moveTo(-1.24, 1.38);
    qShape.lineTo(1.24, 1.38);
    qShape.lineTo(1.04, 3.72);
    qShape.lineTo(-1.04, 3.72);
    qShape.closePath();
    const geo = new THREE.ExtrudeGeometry(qShape, { depth: 0.56, bevelEnabled: false });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 1.84, 0);
    return geo;
  });
  const quarterDeck = new THREE.Mesh(qGeo, hullMat);
  quarterDeck.castShadow = true;
  quarterDeck.receiveShadow = true;
  addInkEdges(quarterDeck, 32, 0x0b0f1d, 0.3);
  freezeStaticObject(quarterDeck);
  visualBody.add(quarterDeck);

  const qpGeo = getSharedGeo('ship_quarter_planks', () => {
    const qShape = new THREE.Shape();
    qShape.moveTo(-1.24, 1.38);
    qShape.lineTo(1.24, 1.38);
    qShape.lineTo(1.04, 3.72);
    qShape.lineTo(-1.04, 3.72);
    qShape.closePath();
    const geo = new THREE.ShapeGeometry(qShape);
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 1.855, 0);
    const qpPos = geo.attributes.position;
    const qpUv = geo.attributes.uv;
    for (let i = 0; i < qpPos.count; i += 1) {
      qpUv.setXY(i, qpPos.getX(i) * 0.45 + 0.5, qpPos.getZ(i) * 0.24);
    }
    return geo;
  });
  const quarterPlanks = new THREE.Mesh(qpGeo, deckMat);
  quarterPlanks.receiveShadow = true;
  freezeStaticObject(quarterPlanks);
  visualBody.add(quarterPlanks);

  // Carved stern cabin windows batched per material (5-bay player -> 3 draw calls; 3-bay enemy -> 2 draw calls)
  const windowOffsets = !isEnemy ? [-0.78, -0.39, 0, 0.39, 0.78] : [-0.54, 0, 0.54];
  const windowW = !isEnemy ? 0.3 : 0.38;
  const winFrameGeo = getSharedGeo(isEnemy ? 'ship_win_frame_e' : 'ship_win_frame_p', () =>
    new THREE.BoxGeometry(windowW, 0.38, 0.1),
  );
  const winGlassGeo = getSharedGeo(isEnemy ? 'ship_win_glass_e' : 'ship_win_glass_p', () =>
    new THREE.PlaneGeometry(windowW - 0.08, 0.28),
  );
  const winSuffix = isEnemy ? 'e' : 'p';
  const mergedWinFrames = getSharedGeo(`ship_win_frames_${winSuffix}`, () =>
    mergeSharedPartGeometries(
      `ship_win_frames_${winSuffix}_raw`,
      windowOffsets.map((wx) => ({ geo: winFrameGeo, px: wx, py: 1.56, pz: 3.74 })),
    ),
  );
  const mergedWinGlass = getSharedGeo(`ship_win_glass_all_${winSuffix}`, () =>
    mergeSharedPartGeometries(
      `ship_win_glass_all_${winSuffix}_raw`,
      windowOffsets.map((wx) => ({ geo: winGlassGeo, px: wx, py: 1.56, pz: 3.8 })),
    ),
  );
  const winFramesMesh = new THREE.Mesh(mergedWinFrames, brassMat);
  const winGlassMesh = new THREE.Mesh(mergedWinGlass, cabinGlowMat);
  freezeStaticObject(winFramesMesh);
  freezeStaticObject(winGlassMesh);
  visualBody.add(winFramesMesh, winGlassMesh);

  if (!isEnemy) {
    const muntinGeo = getSharedGeo('ship_win_muntin', () => new THREE.BoxGeometry(0.028, 0.28, 0.04));
    const winMuntinsMesh = new THREE.Mesh(
      mergeSharedPartGeometries(
        'ship_win_muntins_p',
        windowOffsets.map((wx) => ({ geo: muntinGeo, px: wx, py: 1.56, pz: 3.805 })),
      ),
      darkTrimMat,
    );
    freezeStaticObject(winMuntinsMesh);
    fineDetailGroup.add(winMuntinsMesh);

    // Ornate curved taffrail pediment, carved pilasters, quarter-galleries & stern lanterns
    const visualCrimsonMesh = new THREE.Mesh(
      mergeSharedPartGeometries('ship_p_stern_crimson', [
        {
          geo: getSharedGeo('ship_taffrail', () => new THREE.BoxGeometry(2.22, 0.22, 0.16)),
          py: 1.94,
          pz: 3.74,
        },
        {
          geo: getSharedGeo('ship_qbadge', () => new THREE.BoxGeometry(0.14, 0.34, 0.56)),
          px: -1.12,
          py: 1.56,
          pz: 3.35,
        },
        {
          geo: getSharedGeo('ship_qbadge', () => new THREE.BoxGeometry(0.14, 0.34, 0.56)),
          px: 1.12,
          py: 1.56,
          pz: 3.35,
        },
      ]),
      crimsonPaintMat,
    );
    freezeStaticObject(visualCrimsonMesh);
    visualBody.add(visualCrimsonMesh);

    const pilasterGeo = getSharedGeo('ship_pilaster', () => new THREE.BoxGeometry(0.1, 0.55, 0.16));
    const qCorniceGeo = getSharedGeo('ship_qcornice', () => new THREE.BoxGeometry(0.18, 0.08, 0.64));
    const taffArchGeo = getSharedGeo('ship_taff_arch', () =>
      new THREE.CylinderGeometry(0.55, 0.55, 0.16, 12, 1, false, 0, Math.PI),
    );
    const visualBrassMesh = new THREE.Mesh(
      mergeSharedPartGeometries('ship_p_stern_brass_v2', [
        { geo: taffArchGeo, py: 2.02, pz: 3.76, rx: Math.PI / 2, rz: Math.PI, sx: 1.6, sy: 1, sz: 0.55 },
        { geo: pilasterGeo, px: -1.0, py: 1.62, pz: 3.72 },
        { geo: pilasterGeo, px: 1.0, py: 1.62, pz: 3.72 },
        { geo: qCorniceGeo, px: -1.14, py: 1.76, pz: 3.35 },
        { geo: qCorniceGeo, px: 1.14, py: 1.76, pz: 3.35 },
        { geo: qCorniceGeo, px: -1.12, py: 1.35, pz: 3.35 },
        { geo: qCorniceGeo, px: 1.12, py: 1.35, pz: 3.35 },
      ]),
      brassMat,
    );
    freezeStaticObject(visualBrassMesh);
    visualBody.add(visualBrassMesh);

    const skylight = new THREE.Mesh(
      getSharedGeo('ship_skylight', () => new THREE.BoxGeometry(0.76, 0.18, 0.92)),
      darkTrimMat,
    );
    skylight.position.set(0, 1.94, 2.65);
    freezeStaticObject(skylight);
    visualBody.add(skylight);

    const sideLanternOrbGeo = getSharedGeo('ship_side_lantern_orb', () => new THREE.OctahedronGeometry(0.13, 0));
    const sideLanternOrbsMesh = new THREE.Mesh(
      mergeSharedPartGeometries('ship_p_side_lantern_orbs', [
        { geo: sideLanternOrbGeo, px: -1.04, py: 2.12, pz: 3.66 },
        { geo: sideLanternOrbGeo, px: 1.04, py: 2.12, pz: 3.66 },
      ]),
      getSharedBasicMat(0xffd27a),
    );
    freezeStaticObject(sideLanternOrbsMesh);
    visualBody.add(sideLanternOrbsMesh);

    for (const side of [-1, 1]) {
      const sideLanternCage = buildLanternCage(brassMat, 0.16, 0.32);
      sideLanternCage.position.set(side * 1.04, 2.12, 3.66);
      freezeStaticObject(sideLanternCage);
      visualBody.add(sideLanternCage);
    }

    // Batched fineDetailGroup fittings (brass, darkTrim, iron, deck, glass) -> 5 draw calls instead of 55!
    const fineBrassParts: MergePartSpec[] = [
      {
        geo: getSharedGeo('ship_name_trim', () => new THREE.BoxGeometry(1.26, 0.04, 0.09)),
        py: 2.06,
        pz: 3.83,
      },
      {
        geo: getSharedGeo('ship_stern_medallion', () => new THREE.OctahedronGeometry(0.14, 0)),
        py: 2.18,
        pz: 3.86,
        sx: 1.1,
        sy: 1.1,
        sz: 0.45,
      },
      {
        geo: getSharedGeo('ship_bell', () => new THREE.ConeGeometry(0.11, 0.18, 8)),
        py: 1.86,
        pz: -2.74,
      },
      {
        geo: getSharedGeo('ship_binnacle', () => new THREE.CylinderGeometry(0.11, 0.13, 0.46, 8)),
        py: 2.08,
        pz: 1.28,
      },
    ];
    const fineDarkParts: MergePartSpec[] = [
      {
        geo: getSharedGeo('ship_nameboard', () => new THREE.BoxGeometry(1.18, 0.22, 0.08)),
        py: 1.94,
        pz: 3.82,
      },
      {
        geo: getSharedGeo('ship_boat_hull', () => new THREE.CylinderGeometry(0.28, 0.14, 1.65, 8, 1, false, 0, Math.PI)),
        py: 1.52,
        pz: 0.45,
        ry: Math.PI / 2,
        rz: Math.PI / 2,
        sx: 1.3,
      },
      {
        geo: getSharedGeo('ship_belfry', () => new THREE.BoxGeometry(0.44, 0.42, 0.1)),
        py: 1.84,
        pz: -2.74,
      },
    ];
    const fineIronParts: MergePartSpec[] = [];
    const fineDeckParts: MergePartSpec[] = [
      {
        geo: getSharedGeo('ship_boat_thwart', () => new THREE.BoxGeometry(0.56, 0.05, 0.16)),
        py: 1.56,
        pz: 0.45,
      },
    ];
    const fineGlassParts: MergePartSpec[] = [
      {
        geo: getSharedGeo('ship_skylight_glass', () => new THREE.PlaneGeometry(0.62, 0.78)),
        py: 2.04,
        pz: 2.65,
        rx: -Math.PI / 2,
      },
      {
        geo: getSharedGeo('ship_compass_dome', () => new THREE.SphereGeometry(0.085, 8, 6)),
        py: 2.31,
        pz: 1.28,
      },
    ];

    const sternBalGeo = getSharedGeo('ship_taff_stanchion', () => new THREE.CylinderGeometry(0.026, 0.032, 0.22, 6));
    for (let ts = -3; ts <= 3; ts += 1) {
      fineBrassParts.push({ geo: sternBalGeo, px: ts * 0.3, py: 2.04, pz: 3.68 });
    }
    const swivelPostGeo = getSharedGeo('ship_swivel_post', () => new THREE.CylinderGeometry(0.038, 0.046, 0.34, 6));
    const swivelBarrelGeo = getSharedGeo('ship_swivel_barrel', () => new THREE.CylinderGeometry(0.032, 0.052, 0.56, 8));
    const swivelTillerGeo = getSharedGeo('ship_swivel_tiller', () => new THREE.CylinderGeometry(0.015, 0.018, 0.22, 6));
    const qBadgeGlassGeo = getSharedGeo('ship_qbadge_glass', () => new THREE.PlaneGeometry(0.32, 0.2));
    const lanternBracketGeo = getSharedGeo('ship_lantern_bracket', () => new THREE.BoxGeometry(0.24, 0.05, 0.06));
    const pinRailGeo = getSharedGeo('ship_pin_rail', () => new THREE.BoxGeometry(0.08, 0.06, 2.65));
    const shotFrameGeo = getSharedGeo('ship_shot_frame', () => new THREE.BoxGeometry(0.22, 0.05, 0.44));

    for (const side of [-1, 1]) {
      fineIronParts.push({ geo: swivelPostGeo, px: side * 1.14, py: 1.98, pz: 2.15 });
      fineBrassParts.push(
        { geo: swivelBarrelGeo, px: side * 1.28, py: 2.14, pz: 2.15, rz: side * -Math.PI * 0.46 },
        { geo: lanternBracketGeo, px: side * 0.94, py: 1.98, pz: 3.66 },
      );
      fineDarkParts.push(
        { geo: swivelTillerGeo, px: side * 0.98, py: 2.14, pz: 2.15, rz: Math.PI / 2 },
        { geo: pinRailGeo, px: side * 1.24, py: 1.48, pz: -0.3 },
        { geo: shotFrameGeo, px: side * 0.62, py: 1.28, pz: -0.95 },
      );
      fineGlassParts.push({
        geo: qBadgeGlassGeo,
        px: side * 1.2,
        py: 1.56,
        pz: 3.35,
        ry: side * (Math.PI / 2),
      });
      for (let step = 0; step < 4; step += 1) {
        fineDeckParts.push(
          { geo: fittingGeos.qStep, px: side * 0.66, py: 1.32 + step * 0.13, pz: 1.05 + step * 0.11 },
          { geo: fittingGeos.fStep, px: side * 0.6, py: 1.3 + step * 0.09, pz: -2.42 - step * 0.09 },
        );
      }
    }

    const capstanGeo = getSharedGeo('ship_capstan', () => new THREE.CylinderGeometry(0.18, 0.24, 0.34, 8));
    const capRingGeo = getSharedGeo('ship_cap_ring', () => new THREE.CylinderGeometry(0.22, 0.22, 0.07, 8));
    const capBarGeo = getSharedGeo('ship_cap_bar', () => new THREE.BoxGeometry(0.58, 0.03, 0.03));
    for (const cz of [-3.35, 1.05]) {
      const cx = cz < 0 ? 0 : 0.56;
      const cy = cz < 0 ? 1.78 : 1.4;
      fineDarkParts.push({ geo: capstanGeo, px: cx, py: cy, pz: cz });
      fineBrassParts.push({ geo: capRingGeo, px: cx, py: cy + 0.14, pz: cz });
      for (let b = 0; b < 2; b += 1) {
        fineDarkParts.push({ geo: capBarGeo, px: cx, py: cy + 0.14, pz: cz, ry: (b * Math.PI) / 2 });
      }
    }

    fineDetailGroup.add(
      new THREE.Mesh(mergeSharedPartGeometries('ship_p_fine_stern_brass', fineBrassParts), brassMat),
      new THREE.Mesh(mergeSharedPartGeometries('ship_p_fine_stern_dark', fineDarkParts), darkTrimMat),
      new THREE.Mesh(mergeSharedPartGeometries('ship_p_fine_stern_iron', fineIronParts), ironMat),
      new THREE.Mesh(mergeSharedPartGeometries('ship_p_fine_stern_deck', fineDeckParts), deckMat),
      new THREE.Mesh(mergeSharedPartGeometries('ship_p_fine_stern_glass', fineGlassParts), cabinGlowMat),
    );

    // Stacked iron shot garlands beside main hatch (InstancedMesh batched)
    const shotInst = new THREE.InstancedMesh(fittingGeos.shotBall, ironMat, 6);
    let shotIdx = 0;
    for (const side of [-1, 1]) {
      for (const sz of [-1.08, -0.95, -0.82]) {
        instDummy.position.set(side * 0.62, 1.33, sz);
        instDummy.rotation.set(0, 0, 0);
        instDummy.scale.setScalar(1);
        instDummy.updateMatrix();
        shotInst.setMatrixAt(shotIdx++, instDummy.matrix);
      }
    }
    shotInst.instanceMatrix.needsUpdate = true;
    fineDetailGroup.add(shotInst);
  }

  // Tapered Forecastle raised deck + deck cargo grate + coiled rope
  const fGeo = getSharedGeo('ship_fore_deck', () => {
    const fShape = new THREE.Shape();
    fShape.moveTo(-0.56, -4.45);
    fShape.lineTo(0.56, -4.45);
    fShape.lineTo(1.16, -2.72);
    fShape.lineTo(-1.16, -2.72);
    fShape.closePath();
    const geo = new THREE.ExtrudeGeometry(fShape, { depth: 0.3, bevelEnabled: false });
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 1.62, 0);
    return geo;
  });
  const foreDeck = new THREE.Mesh(fGeo, hullMat);
  foreDeck.castShadow = true;
  foreDeck.receiveShadow = true;
  visualBody.add(foreDeck);

  const hatch = new THREE.Mesh(
    getSharedGeo('ship_hatch', () => new THREE.BoxGeometry(0.95, 0.14, 1.15)),
    darkTrimMat,
  );
  hatch.position.set(0, 1.31, -0.95);
  hatch.receiveShadow = true;
  visualBody.add(hatch);

  if (!isEnemy) {
    // Slatted main cargo grating bars (InstancedMesh) + batched oak rum casks + bow hawser coil
    const grateInst = new THREE.InstancedMesh(fittingGeos.grateSlat, deckMat, 5);
    for (let g = -2; g <= 2; g += 1) {
      instDummy.position.set(0, 1.39, -0.95 + g * 0.19);
      instDummy.rotation.set(0, 0, 0);
      instDummy.scale.setScalar(1);
      instDummy.updateMatrix();
      grateInst.setMatrixAt(g + 2, instDummy.matrix);
    }
    grateInst.instanceMatrix.needsUpdate = true;
    fineDetailGroup.add(grateInst);

    const caskGeo = getSharedGeo('ship_deck_cask', () => new THREE.CylinderGeometry(0.14, 0.14, 0.34, 8));
    const hoopGeo = getSharedGeo('ship_deck_cask_hoop', () => new THREE.CylinderGeometry(0.148, 0.148, 0.04, 8));
    fineDetailGroup.add(
      new THREE.Mesh(
        mergeSharedPartGeometries('ship_p_deck_casks', [
          { geo: caskGeo, px: 0.68, py: 1.41, pz: -1.42 },
          { geo: caskGeo, px: 0.68, py: 1.41, pz: -1.68 },
        ]),
        deckMat,
      ),
      new THREE.Mesh(
        mergeSharedPartGeometries('ship_p_deck_cask_hoops', [
          { geo: hoopGeo, px: 0.68, py: 1.46, pz: -1.42 },
          { geo: hoopGeo, px: 0.68, py: 1.46, pz: -1.68 },
        ]),
        ironMat,
      ),
    );
    const bowHawser = new THREE.Mesh(
      getSharedGeo('ship_bow_hawser', () => new THREE.TorusGeometry(0.22, 0.052, 6, 12)),
      staticMats.ropeMat,
    );
    bowHawser.rotation.x = Math.PI / 2;
    bowHawser.position.set(0.56, 1.66, -3.55);
    fineDetailGroup.add(bowHawser);
  }

  const ropeCoil = new THREE.Mesh(fittingGeos.ropeCoil, staticMats.ropeMat);
  ropeCoil.rotation.x = Math.PI / 2;
  ropeCoil.position.set(-0.62, 1.3, -1.7);
  freezeStaticObject(ropeCoil);
  visualBody.add(ropeCoil);

  // Helm pedestal + Quarterdeck Binnacle Compass Lantern + 8-spoke captain's wheel
  const helmStand = new THREE.Mesh(fittingGeos.helmStand, darkTrimMat);
  helmStand.position.set(0, 2.1, 1.68);
  freezeStaticObject(helmStand);
  visualBody.add(helmStand);

  const binnacleStand = new THREE.Mesh(fittingGeos.binnacleBody, brassMat);
  binnacleStand.position.set(0, 2.02, 1.41);
  const binnacleOrb = new THREE.Mesh(
    fittingGeos.binnacleGlass,
    getSharedBasicMat(!isEnemy ? 0xffd27a : 0xff6b45),
  );
  binnacleOrb.position.set(0, 2.21, 1.41);
  midDetailGroup.add(binnacleStand, binnacleOrb);

  // Speed-reactive bow cutwater foam plumes
  const bowSprayMat = new THREE.MeshBasicMaterial({
    color: 0xdff4ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const bowSprayPort = new THREE.Mesh(fittingGeos.bowSpray, bowSprayMat);
  bowSprayPort.position.set(-0.52, 0.04, -4.95);
  bowSprayPort.rotation.set(Math.PI * 0.42, 0, 0.56);
  const bowSprayStbd = new THREE.Mesh(fittingGeos.bowSpray, bowSprayMat);
  bowSprayStbd.position.set(0.52, 0.04, -4.95);
  bowSprayStbd.rotation.set(Math.PI * 0.42, 0, -0.56);
  visualBody.add(bowSprayPort, bowSprayStbd);

  const wheelGroup = new THREE.Group();
  const wheelRim = new THREE.Mesh(fittingGeos.wheelRim, !isEnemy ? darkTrimMat : brassMat);
  wheelGroup.add(wheelRim);
  for (let s = 0; s < 4; s += 1) {
    const spoke = new THREE.Mesh(fittingGeos.wheelSpoke, brassMat);
    spoke.rotation.z = (s / 4) * Math.PI;
    wheelGroup.add(spoke);
  }
  helmPivot.add(wheelGroup);

  // 3. Glowing Brass-Caged Stern Lantern (Act-distinct flagship hues on bosses)
  const lanternHex = !isEnemy
    ? isVexmoreAlly
      ? 0x6efce0
      : isConvoyEscort
        ? 0x54f2a8
        : 0xffcc66
    : isBoss
      ? actId === 3
        ? 0x62f2ff
        : actId === 2
          ? 0xff7b28
          : 0xff3b2a
      : isWraith
        ? 0x62f2ff
        : archetype === 'fireship'
          ? 0xff8b2e
          : archetype === 'mortar'
            ? 0xc76bff
            : archetype === 'healer'
              ? 0x3ef09c
              : 0xff5a36;

  const lanternMat = new THREE.MeshBasicMaterial({ color: lanternHex });
  const lanternGlowMesh = new THREE.Mesh(
    getSharedGeo(isBoss ? 'ship_lantern_boss' : 'ship_lantern_std', () =>
      new THREE.OctahedronGeometry(isBoss ? 0.3 : 0.22, 0),
    ),
    lanternMat,
  );
  lanternGlowMesh.position.set(0, 2.26, 3.82);
  visualBody.add(lanternGlowMesh);

  const sternCage = buildLanternCage(brassMat, isBoss ? 0.34 : 0.26, isBoss ? 0.62 : 0.48);
  sternCage.position.copy(lanternGlowMesh.position);
  visualBody.add(sternCage);

  let fireshipFlameMesh: THREE.Mesh | null = null;
  let fireshipCoalCore: THREE.Mesh | null = null;
  let mortarBarrelPivot: THREE.Group | null = null;
  let healerOuterRing: THREE.Mesh | null = null;
  let healerInnerRing: THREE.Mesh | null = null;
  let healerSoulCrystal: THREE.Mesh | null = null;
  const wraithWisps: THREE.Mesh[] = [];
  let vexmoreOuterCrest: THREE.Mesh | null = null;
  let vexmoreInnerCrest: THREE.Mesh | null = null;
  let vexmoreCoreGem: THREE.Mesh | null = null;

  if (isVexmoreAlly) {
    // Vexmore Ghost Admiral: spectral twin-ring astrolabe crest & twin stern spirit lanterns
    const vexOuterGeo = getSharedGeo('ship_vex_ring_outer', () => new THREE.TorusGeometry(0.62, 0.045, 7, 20));
    const vexInnerGeo = getSharedGeo('ship_vex_ring_inner', () => new THREE.TorusGeometry(0.42, 0.036, 7, 16));
    const vexGemGeo = getSharedGeo('ship_vex_gem', () => new THREE.OctahedronGeometry(0.22, 0));
    vexmoreOuterCrest = new THREE.Mesh(vexOuterGeo, brassMat);
    vexmoreOuterCrest.position.set(0, 2.86, 3.65);
    vexmoreInnerCrest = new THREE.Mesh(vexInnerGeo, brassMat);
    vexmoreInnerCrest.position.set(0, 2.86, 3.65);
    vexmoreCoreGem = new THREE.Mesh(vexGemGeo, getSharedBasicMat(0x6efce0));
    vexmoreCoreGem.position.set(0, 2.86, 3.65);
    visualBody.add(vexmoreOuterCrest, vexmoreInnerCrest, vexmoreCoreGem);

    const bowSpiritRing = new THREE.Mesh(
      getSharedGeo('ship_vex_bow_ring', () => new THREE.TorusGeometry(0.42, 0.04, 6, 16)),
      brassMat,
    );
    bowSpiritRing.position.set(0, 1.56, -5.68);
    bowSpiritRing.rotation.x = Math.PI * 0.16;
    const bowSpiritOrb = new THREE.Mesh(
      getSharedGeo('ship_vex_bow_orb', () => new THREE.OctahedronGeometry(0.18, 0)),
      getSharedBasicMat(0x88f5e6),
    );
    bowSpiritOrb.position.set(0, 1.56, -5.68);
    midDetailGroup.add(bowSpiritRing, bowSpiritOrb);
  } else if (isConvoyEscort) {
    // Merchant Guild Convoy Vessel: armored supply crates, lashed casks & emerald guild escort beacon
    const convoyCrateGeo = getSharedGeo('ship_convoy_crate', () => new THREE.BoxGeometry(0.76, 0.56, 0.84));
    const convoyBaleGeo = getSharedGeo('ship_convoy_bale', () => new THREE.CylinderGeometry(0.24, 0.24, 0.62, 10));
    const convoyCrateMat = getSharedGeo('ship_convoy_crate_box', () => new THREE.BoxGeometry(0.64, 0.44, 0.68));
    const crateA = new THREE.Mesh(convoyCrateGeo, darkTrimMat);
    crateA.position.set(-0.34, 1.52, -0.45);
    crateA.rotation.y = 0.14;
    const crateB = new THREE.Mesh(convoyCrateMat, crimsonPaintMat);
    crateB.position.set(0.36, 1.46, 0.15);
    crateB.rotation.y = -0.18;
    const bale = new THREE.Mesh(convoyBaleGeo, brassMat);
    bale.rotation.z = Math.PI / 2;
    bale.position.set(-0.22, 1.46, 0.42);
    const guildPole = new THREE.Mesh(
      getSharedGeo('ship_convoy_pole', () => new THREE.CylinderGeometry(0.04, 0.055, 1.35, 7)),
      brassMat,
    );
    guildPole.position.set(0.78, 2.38, 2.75);
    const guildOrb = new THREE.Mesh(
      getSharedGeo('ship_convoy_orb', () => new THREE.OctahedronGeometry(0.18, 0)),
      getSharedBasicMat(0x54f2a8),
    );
    guildOrb.position.set(0.78, 3.08, 2.75);
    const guildCage = buildLanternCage(brassMat, 0.22, 0.4);
    guildCage.position.copy(guildOrb.position);
    midDetailGroup.add(crateA, crateB, bale, guildPole, guildOrb, guildCage);
  }

  if (archetype === 'brig' && isEnemy && !isBoss) {
    // Corsair Raider Brig: iron prow-ram spur & side crimson/iron raider shields along bulwarks
    const brigRamGeo = getSharedGeo('ship_brig_ram', () => {
      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.01, -0.62),
        new THREE.Vector2(0.26, -0.44),
        new THREE.Vector2(0.22, 0.05),
        new THREE.Vector2(0.01, 0.72),
      ];
      const geo = new THREE.LatheGeometry(pts, 10);
      geo.rotateX(-Math.PI / 2);
      return geo;
    });
    const brigRam = new THREE.Mesh(brigRamGeo, ironMat);
    brigRam.position.set(0, 0.62, -6.12);
    brigRam.castShadow = true;
    freezeStaticObject(brigRam);
    visualBody.add(brigRam);

    const shieldGeo = getSharedGeo('ship_brig_shield', () => new THREE.CylinderGeometry(0.26, 0.26, 0.07, 10));
    const bossGeo = getSharedGeo('ship_brig_shield_boss', () => new THREE.SphereGeometry(0.08, 8, 6));
    const shieldRimParts: MergePartSpec[] = [];
    const shieldBossParts: MergePartSpec[] = [];
    for (const sz of [-1.4, -0.35, 0.7]) {
      for (const side of [-1, 1]) {
        shieldRimParts.push({
          geo: shieldGeo,
          px: side * 1.45,
          py: 1.45,
          pz: sz,
          rz: Math.PI / 2,
        });
        shieldBossParts.push({
          geo: bossGeo,
          px: side * 1.49,
          py: 1.45,
          pz: sz,
        });
      }
    }
    midDetailGroup.add(
      new THREE.Mesh(mergeSharedPartGeometries('ship_brig_shields', shieldRimParts), crimsonPaintMat),
      new THREE.Mesh(mergeSharedPartGeometries('ship_brig_shield_bosses', shieldBossParts), ironMat),
    );
  } else if (archetype === 'fireship') {
    // Sculpted tripod iron fire-bowl brazier, glowing ember coal core, pulsing flame cone & riveted powder barrels
    const brazierBowlGeo = getSharedGeo('ship_fire_brazier_bowl', () => {
      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.05, -0.26),
        new THREE.Vector2(0.28, -0.2),
        new THREE.Vector2(0.54, 0.04),
        new THREE.Vector2(0.58, 0.16),
        new THREE.Vector2(0.46, 0.18),
        new THREE.Vector2(0.22, -0.04),
      ];
      return new THREE.LatheGeometry(pts, 12);
    });
    const brazierBowl = new THREE.Mesh(brazierBowlGeo, ironMat);
    brazierBowl.position.set(0, 1.38, -5.2);
    visualBody.add(brazierBowl);

    const tripodStrutGeo = getSharedGeo('ship_fire_tripod', () => new THREE.CylinderGeometry(0.04, 0.05, 0.56, 6));
    const tripodParts: MergePartSpec[] = [];
    for (let t = 0; t < 3; t += 1) {
      const ang = (t / 3) * Math.PI * 2;
      tripodParts.push({
        geo: tripodStrutGeo,
        px: Math.cos(ang) * 0.24,
        py: 1.15,
        pz: -5.2 + Math.sin(ang) * 0.24,
        rx: Math.sin(ang) * 0.35,
        rz: -Math.cos(ang) * 0.35,
      });
    }
    midDetailGroup.add(new THREE.Mesh(mergeSharedPartGeometries('ship_fire_tripods', tripodParts), ironMat));

    fireshipCoalCore = new THREE.Mesh(
      getSharedGeo('ship_fire_orb', () => new THREE.DodecahedronGeometry(0.36, 0)),
      getSharedBasicMat(0xff6b22),
    );
    fireshipCoalCore.position.set(0, 1.54, -5.2);
    visualBody.add(fireshipCoalCore);

    fireshipFlameMesh = new THREE.Mesh(
      getSharedGeo('ship_fire_flame_cone', () => new THREE.ConeGeometry(0.34, 0.92, 7)),
      getSharedBasicMat(0xffae3d),
    );
    fireshipFlameMesh.position.set(0, 1.92, -5.2);
    visualBody.add(fireshipFlameMesh);

    const brazierCage = buildLanternCage(ironMat, 0.52, 0.78);
    brazierCage.position.set(0, 1.62, -5.2);
    visualBody.add(brazierCage);

    // Mid-deck & fore-deck riveted powder kegs ready to detonate
    const kegGeo = getSharedGeo('ship_fire_keg', () => new THREE.CylinderGeometry(0.19, 0.19, 0.46, 10));
    const kegHoopGeo = getSharedGeo('ship_fire_keg_hoop', () => new THREE.TorusGeometry(0.198, 0.024, 5, 12));
    const kegSpecs = [
      { px: -0.56, py: 1.48, pz: -1.95 },
      { px: -0.56, py: 1.48, pz: -1.48 },
      { px: 0.54, py: 1.48, pz: -1.72 },
      { px: -0.28, py: 1.85, pz: -3.22 },
    ];
    const kegParts: MergePartSpec[] = [];
    const hoopParts: MergePartSpec[] = [];
    for (const ks of kegSpecs) {
      kegParts.push({ geo: kegGeo, px: ks.px, py: ks.py, pz: ks.pz });
      hoopParts.push(
        { geo: kegHoopGeo, px: ks.px, py: ks.py - 0.13, pz: ks.pz, rx: Math.PI / 2 },
        { geo: kegHoopGeo, px: ks.px, py: ks.py + 0.13, pz: ks.pz, rx: Math.PI / 2 },
      );
    }
    midDetailGroup.add(
      new THREE.Mesh(mergeSharedPartGeometries('ship_fire_kegs_merged', kegParts), crimsonPaintMat),
      new THREE.Mesh(mergeSharedPartGeometries('ship_fire_keg_hoops_merged', hoopParts), ironMat),
    );
  } else if (archetype === 'mortar') {
    // Heavy Siege Mortar: stepped timber bed, iron trunnion yoke, Lathe bronze barrel & stacked shell pyramid
    const mortarBase = new THREE.Mesh(
      getSharedGeo('ship_mortar_base_step', () => new THREE.CylinderGeometry(0.68, 0.88, 0.34, 12)),
      darkTrimMat,
    );
    mortarBase.position.set(0, 1.42, -0.9);
    mortarBase.castShadow = true;
    visualBody.add(mortarBase);

    const yokeSideGeo = getSharedGeo('ship_mortar_yoke', () => new THREE.BoxGeometry(0.18, 0.62, 0.92));
    const elevArcGeo = getSharedGeo('ship_mortar_arc', () => new THREE.TorusGeometry(0.55, 0.04, 6, 12, Math.PI * 0.65));
    midDetailGroup.add(
      new THREE.Mesh(
        mergeSharedPartGeometries('ship_mortar_yokes', [
          { geo: yokeSideGeo, px: -0.44, py: 1.78, pz: -0.92 },
          { geo: yokeSideGeo, px: 0.44, py: 1.78, pz: -0.92 },
        ]),
        ironMat,
      ),
      new THREE.Mesh(
        mergeSharedPartGeometries('ship_mortar_arcs', [
          { geo: elevArcGeo, px: 0.46, py: 1.72, pz: -0.92, ry: Math.PI / 2 },
        ]),
        brassMat,
      ),
    );

    mortarBarrelPivot = new THREE.Group();
    mortarBarrelPivot.position.set(0, 1.86, -0.92);
    mortarBarrelPivot.rotation.x = Math.PI * 0.28;
    const mortarLatheGeo = getSharedGeo('ship_mortar_barrel_lathe', () => {
      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.01, -0.78),
        new THREE.Vector2(0.28, -0.76),
        new THREE.Vector2(0.46, -0.62),
        new THREE.Vector2(0.48, -0.44),
        new THREE.Vector2(0.42, -0.18),
        new THREE.Vector2(0.39, 0.36),
        new THREE.Vector2(0.47, 0.68),
        new THREE.Vector2(0.45, 0.78),
        new THREE.Vector2(0.29, 0.78),
      ];
      return new THREE.LatheGeometry(pts, 14);
    });
    const mortarTube = new THREE.Mesh(mortarLatheGeo, brassMat);
    mortarTube.castShadow = true;
    mortarBarrelPivot.add(mortarTube);
    visualBody.add(mortarBarrelPivot);

    // Stacked iron siege mortar shells on deck
    const shellGeo = getSharedGeo('ship_mortar_shell', () => new THREE.SphereGeometry(0.17, 9, 8));
    const shellParts: MergePartSpec[] = [
      { geo: shellGeo, px: 0.68, py: 1.4, pz: -1.65 },
      { geo: shellGeo, px: 0.96, py: 1.4, pz: -1.65 },
      { geo: shellGeo, px: 0.82, py: 1.4, pz: -1.92 },
      { geo: shellGeo, px: 0.82, py: 1.66, pz: -1.75 },
    ];
    midDetailGroup.add(new THREE.Mesh(mergeSharedPartGeometries('ship_mortar_shells', shellParts), ironMat));
  } else if (archetype === 'healer') {
    // Ornate brass astrolabe-crown quarterdeck shrine with counter-rotating gimbal rings & soul crystal
    const shrinePedestal = new THREE.Mesh(
      getSharedGeo('ship_heal_pedestal', () => new THREE.CylinderGeometry(0.22, 0.36, 0.72, 10)),
      brassMat,
    );
    shrinePedestal.position.set(0, 2.08, 2.55);
    visualBody.add(shrinePedestal);

    healerSoulCrystal = new THREE.Mesh(
      getSharedGeo('ship_heal_orb', () => new THREE.OctahedronGeometry(0.32, 0)),
      getSharedBasicMat(0x54f2a8),
    );
    healerSoulCrystal.position.set(0, 2.74, 2.55);
    visualBody.add(healerSoulCrystal);

    healerOuterRing = new THREE.Mesh(
      getSharedGeo('ship_heal_ring_outer', () => new THREE.TorusGeometry(0.56, 0.042, 7, 18)),
      brassMat,
    );
    healerOuterRing.position.copy(healerSoulCrystal.position);
    healerInnerRing = new THREE.Mesh(
      getSharedGeo('ship_heal_ring_inner', () => new THREE.TorusGeometry(0.41, 0.032, 6, 16)),
      brassMat,
    );
    healerInnerRing.position.copy(healerSoulCrystal.position);
    visualBody.add(healerOuterRing, healerInnerRing);

    const healCage = buildLanternCage(brassMat, 0.38, 0.64);
    healCage.position.copy(healerSoulCrystal.position);
    visualBody.add(healCage);
  } else if (isWraith) {
    // Sculpted arched spectral rib struts + hanging ghost lantern wisps along gunwales
    const ribTubeGeo = getSharedGeo('ship_wraith_rib_curved', () => {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.08, 0.56, 0),
        new THREE.Vector3(-0.34, 1.08, 0),
      ]);
      return new THREE.TubeGeometry(c, 8, 0.068, 6, false);
    });
    const ribParts: MergePartSpec[] = [];
    const wispGeo = getSharedGeo('ship_wraith_wisp', () => new THREE.OctahedronGeometry(0.14, 0));
    const wispMat = getSharedBasicMat(0x7be0ff);
    for (const rz of [-1.85, -0.45, 0.95]) {
      for (const side of [-1, 1]) {
        ribParts.push({
          geo: ribTubeGeo,
          px: side * 1.42,
          py: 1.18,
          pz: rz,
          ry: side === 1 ? Math.PI : 0,
        });
        const wisp = new THREE.Mesh(wispGeo, wispMat);
        wisp.position.set(side * 1.08, 2.02, rz);
        midDetailGroup.add(wisp);
        wraithWisps.push(wisp);
      }
    }
    midDetailGroup.add(new THREE.Mesh(mergeSharedPartGeometries('ship_wraith_ribs_merged', ribParts), ironMat));
  }

  const bossPyreFlames: THREE.Mesh[] = [];
  let bossSovGem: THREE.Mesh | null = null;
  if (isBoss) {
    const twinLanternGeo = getSharedGeo('ship_lantern_std', () => new THREE.OctahedronGeometry(0.22, 0));
    for (const sx of [-0.92, 0.92]) {
      const twin = new THREE.Mesh(twinLanternGeo, lanternMat);
      twin.position.set(sx, 2.28, 3.68);
      freezeStaticObject(twin);
      visualBody.add(twin);
      const twinCage = buildLanternCage(brassMat, 0.26, 0.5);
      twinCage.position.copy(twin.position);
      freezeStaticObject(twinCage);
      visualBody.add(twinCage);
    }
    const ramGeo = getSharedGeo('ship_boss_ram_lathe', () => {
      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.01, -1.15),
        new THREE.Vector2(0.48, -0.88),
        new THREE.Vector2(0.54, -0.78),
        new THREE.Vector2(0.38, -0.25),
        new THREE.Vector2(0.24, 0.42),
        new THREE.Vector2(0.005, 1.2),
      ];
      const geo = new THREE.LatheGeometry(pts, 12);
      geo.rotateX(-Math.PI / 2);
      return geo;
    });
    const ram = new THREE.Mesh(ramGeo, actId === 2 ? ironMat : brassMat);
    ram.position.set(0, 0.56, -6.75);
    ram.castShadow = true;
    freezeStaticObject(ram);
    visualBody.add(ram);

    // Act-specific Admiral superstructure ornament
    if (actId === 2) {
      const brazierBowlGeo = getSharedGeo('ship_boss_brazier', () => new THREE.CylinderGeometry(0.26, 0.14, 0.22, 8));
      const pyreOrbGeo = getSharedGeo('ship_boss_pyre', () => new THREE.OctahedronGeometry(0.22, 0));
      const pyreFlameGeo = getSharedGeo('ship_boss_pyre_flame', () => new THREE.ConeGeometry(0.16, 0.54, 6));
      const pyreOrbMat = getSharedBasicMat(0xff7b28);
      for (const sx of [-0.62, 0.62]) {
        const bowl = new THREE.Mesh(brazierBowlGeo, ironMat);
        bowl.position.set(sx, 1.84, -3.55);
        const pyreOrb = new THREE.Mesh(pyreOrbGeo, pyreOrbMat);
        pyreOrb.position.set(sx, 2.02, -3.55);
        const flame = new THREE.Mesh(pyreFlameGeo, pyreOrbMat);
        flame.position.set(sx, 2.26, -3.55);
        midDetailGroup.add(bowl, pyreOrb, flame);
        bossPyreFlames.push(flame);
      }
    } else if (actId === 3) {
      const sovArch = new THREE.Mesh(
        getSharedGeo('ship_boss_arch', () => new THREE.TorusGeometry(0.75, 0.08, 6, 14, Math.PI)),
        brassMat,
      );
      sovArch.position.set(0, 2.05, 3.74);
      const sovInnerArch = new THREE.Mesh(
        getSharedGeo('ship_boss_arch_inner', () => new THREE.TorusGeometry(0.56, 0.055, 6, 12, Math.PI)),
        brassMat,
      );
      sovInnerArch.position.set(0, 2.05, 3.74);
      bossSovGem = new THREE.Mesh(
        getSharedGeo('ship_boss_sov_gem', () => new THREE.OctahedronGeometry(0.24, 0)),
        getSharedBasicMat(0x62f2ff),
      );
      bossSovGem.position.set(0, 2.98, 3.74);
      midDetailGroup.add(sovArch, sovInnerArch, bossSovGem);
    } else {
      const fangGeo = getSharedGeo('ship_boss_fang_curved', () => {
        const c = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(0, 0.14, -0.45),
          new THREE.Vector3(0, 0.42, -0.92),
        ]);
        return new THREE.TubeGeometry(c, 10, 0.11, 7, false);
      });
      const fangTipGeo = getSharedGeo('ship_boss_fang_tip', () => new THREE.ConeGeometry(0.11, 0.42, 6));
      for (const sx of [-0.36, 0.36]) {
        const fang = new THREE.Mesh(fangGeo, crimsonPaintMat);
        fang.position.set(sx, 0.68, -5.65);
        const fangTip = new THREE.Mesh(fangTipGeo, brassMat);
        fangTip.rotation.x = -Math.PI * 0.36;
        fangTip.position.set(sx, 1.18, -6.72);
        midDetailGroup.add(fang, fangTip);
      }
    }
  }

  const lanternWorldTarget = new THREE.Object3D();
  lanternWorldTarget.position.copy(lanternGlowMesh.position);
  freezeStaticObject(lanternWorldTarget);
  visualBody.add(lanternWorldTarget);

  // Crest ready halo ring at waterline
  const crestAuraMat = new THREE.MeshBasicMaterial({
    color: 0xffb84d,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const crestAuraMesh = new THREE.Mesh(
    getSharedGeo('ship_crest_aura', () => new THREE.RingGeometry(2.85, 3.45, 32)),
    crestAuraMat,
  );
  crestAuraMesh.rotation.x = -Math.PI / 2;
  crestAuraMesh.position.y = -0.1;
  visualBody.add(crestAuraMesh);

  // Storm Wake Overdrive 3D Bow Surge Crest & Rigging Lightning Arcs (player flagship only)
  let stormBowGroup: THREE.Group | null = null;
  let stormBowMat: THREE.MeshBasicMaterial | null = null;
  let stormBowGoldMat: THREE.MeshBasicMaterial | null = null;
  let stormArcGeo: THREE.BufferGeometry | null = null;
  let stormArcMat: THREE.LineBasicMaterial | null = null;
  if (!isEnemy) {
    stormBowGroup = new THREE.Group();
    stormBowMat = new THREE.MeshBasicMaterial({
      color: 0x7be0ff,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    stormBowGoldMat = new THREE.MeshBasicMaterial({
      color: 0xffd27d,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const finGeo = getSharedGeo('ship_storm_fin', () => {
      const g = new THREE.PlaneGeometry(1.15, 4.4, 2, 4);
      g.rotateX(-Math.PI / 2);
      return g;
    });
    const trimFinGeo = getSharedGeo('ship_storm_trim', () => new THREE.PlaneGeometry(0.45, 3.8));
    for (const side of [-1, 1]) {
      const fin = new THREE.Mesh(finGeo, stormBowMat);
      fin.position.set(side * 1.45, 0.36, -4.35);
      fin.rotation.y = side * 0.48;
      fin.rotation.z = side * -0.22;
      stormBowGroup.add(fin);

      const trimFin = new THREE.Mesh(trimFinGeo, stormBowGoldMat);
      trimFin.rotation.x = -Math.PI / 2;
      trimFin.position.set(side * 1.25, 0.44, -4.55);
      trimFin.rotation.y = side * 0.46;
      stormBowGroup.add(trimFin);
    }
    visualBody.add(stormBowGroup);

    const stormArcPts = [
      new THREE.Vector3(0, 6.8, -0.35),
      new THREE.Vector3(0.45, 4.9, -1.7),
      new THREE.Vector3(-0.35, 3.2, -3.4),
      new THREE.Vector3(0, 1.5, -5.8),
    ];
    stormArcGeo = new THREE.BufferGeometry().setFromPoints(stormArcPts);
    stormArcMat = new THREE.LineBasicMaterial({
      color: 0xffe082,
      transparent: true,
      opacity: 0,
    });
    const stormArcLine = new THREE.Line(stormArcGeo, stormArcMat);
    visualBody.add(stormArcLine);
  }

  // 4. Main Mast, Topgallant Spire, Crosstrees, Iron Mast Bands, Crow's Nest Railing, Yardarms & Rigging
  const mast = new THREE.Mesh(
    getSharedGeo(isEnemy ? 'ship_mast_e' : 'ship_mast_p', () =>
      new THREE.CylinderGeometry(!isEnemy ? 0.08 : 0.1, 0.18, !isEnemy ? 8.55 : 7.25, 10),
    ),
    darkTrimMat,
  );
  mast.position.set(0, !isEnemy ? 4.8 : 4.18, -0.35);
  mast.castShadow = true;
  freezeStaticObject(mast);
  rigPivot.add(mast);

  const mastBandParts: MergePartSpec[] = [];
  for (const bandY of !isEnemy ? [2.2, 3.9, 6.6, 7.85] : [2.2, 3.9, 6.6]) {
    mastBandParts.push({ geo: fittingGeos.mastBand, py: bandY, pz: -0.35 });
  }
  const mastBandsMesh = new THREE.Mesh(
    mergeSharedPartGeometries(isEnemy ? 'ship_mast_bands_e' : 'ship_mast_bands_p', mastBandParts),
    ironMat,
  );
  freezeStaticObject(mastBandsMesh);
  rigPivot.add(mastBandsMesh);

  const crowsNest = new THREE.Mesh(fittingGeos.crowsNest, darkTrimMat);
  crowsNest.position.set(0, 5.75, -0.35);
  crowsNest.castShadow = true;
  freezeStaticObject(crowsNest);
  rigPivot.add(crowsNest);

  if (!isEnemy) {
    const kneeGeo = getSharedGeo('ship_nest_knee', () => new THREE.BoxGeometry(0.36, 0.08, 0.1));
    fineDetailGroup.add(
      new THREE.Mesh(
        mergeSharedPartGeometries('ship_p_nest_knees', [
          { geo: kneeGeo, px: -0.24, py: 5.54, pz: -0.35, rz: -0.42 },
          { geo: kneeGeo, px: 0.24, py: 5.54, pz: -0.35, rz: 0.42 },
        ]),
        darkTrimMat,
      ),
    );
  }

  const nestRail = new THREE.Mesh(fittingGeos.nestRail, brassMat);
  nestRail.rotation.x = Math.PI / 2;
  nestRail.position.set(0, 6.02, -0.35);
  freezeStaticObject(nestRail);
  rigPivot.add(nestRail);

  const yard = new THREE.Mesh(fittingGeos.yard, darkTrimMat);
  yard.rotation.z = Math.PI / 2;
  yard.position.set(0, 5.25, -0.35);
  yard.castShadow = true;
  freezeStaticObject(yard);
  rigPivot.add(yard);

  const yardCapsMesh = new THREE.Mesh(
    mergeSharedPartGeometries('ship_yard_caps', [
      { geo: fittingGeos.yardCap, px: -2.42, py: 5.25, pz: -0.35 },
      { geo: fittingGeos.yardCap, px: 2.42, py: 5.25, pz: -0.35 },
    ]),
    brassMat,
  );
  freezeStaticObject(yardCapsMesh);
  rigPivot.add(yardCapsMesh);

  // Standing rigging shrouds, ratline ladders, forestay & backstay
  const riggingGeo = getSharedGeo(isEnemy ? 'ship_rigging_e' : 'ship_rigging_p', () => {
    const riggingPts: number[] = [];
    for (const side of [-1, 1]) {
      for (const rz of [-1.25, -0.35, 0.55]) {
        riggingPts.push(side * (!isEnemy ? 1.54 : 1.32), !isEnemy ? 1.22 : 1.38, rz, side * 0.25, 5.65, -0.35);
      }
      if (!isEnemy) {
        for (let r = 1; r <= 7; r += 1) {
          const ry = 1.24 + (r / 8) * 4.3;
          const rx = side * (1.54 - (r / 8) * 1.29);
          riggingPts.push(rx, ry, -1.25 + (r / 8) * 0.9, rx, ry, 0.55 - (r / 8) * 0.9);
        }
        riggingPts.push(side * 0.42, 5.95, -0.35, side * 0.14, 8.75, -0.35);
        riggingPts.push(side * 2.38, 5.25, -0.35, side * 1.18, 1.98, 2.65);
        riggingPts.push(side * 1.48, 7.18, -0.35, side * 1.05, 1.95, 3.25);
        riggingPts.push(0, 2.52, -7.85, 0, 1.22, -6.55);
        riggingPts.push(0, 1.22, -6.55, side * 0.46, 1.22, -4.95);
      }
      riggingPts.push(0, 7.1, -0.35, side * 2.15, 5.25, -0.35);
    }
    riggingPts.push(0, !isEnemy ? 8.6 : 7.2, -0.35, 0, 2.45, -6.75);
    riggingPts.push(0, !isEnemy ? 8.6 : 7.2, -0.35, 0, 1.9, 3.65);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(riggingPts, 3));
    return geo;
  });
  const riggingLines = new THREE.LineSegments(riggingGeo, staticMats.riggingMat);
  freezeStaticObject(riggingLines);
  rigPivot.add(riggingLines);

  // 5. Physical Woven Linen Sails (inside sailPivot)
  const sailGeo = getSharedGeo('ship_sail_main', () => {
    const geo = new THREE.PlaneGeometry(4.35, 3.2, 10, 8);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const px = pos.getX(i);
      const py = pos.getY(i);
      const belly = Math.cos((px / 2.25) * (Math.PI / 2)) * Math.cos((py / 1.65) * (Math.PI / 2)) * 0.68;
      pos.setZ(i, -belly);
    }
    geo.computeVertexNormals();
    return geo;
  });
  const sailTex = createEngravedSailTexture(isEnemy);
  const sailDetail = createSailDetailMaps();
  const sailNormal = createSailNormalMap();
  const baseSailColor = isBoss
    ? actId === 3
      ? 0x1e2c54
      : actId === 2
        ? 0x451f18
        : 0x6e1919
    : isWraith
      ? 0x72f0ff
      : isVexmoreAlly
        ? 0x88f5e6
        : isConvoyEscort
          ? 0xf4ebd2
          : archetype === 'fireship'
            ? 0x3b1e16
            : archetype === 'mortar'
              ? 0x3f2c5c
              : archetype === 'healer'
                ? 0x295948
                : 0xffffff;
  const baseSailEmissive = isBoss
    ? actId === 3
      ? 0x164a78
      : actId === 2
        ? 0x6e2b12
        : 0x5c1814
    : isWraith
      ? 0x2ca9c9
      : isVexmoreAlly
        ? 0x28b8a8
        : isConvoyEscort
          ? 0x1e5c44
          : archetype === 'fireship'
            ? 0x54220f
            : archetype === 'mortar'
              ? 0x362052
              : archetype === 'healer'
                ? 0x164a37
                : isEnemy
                  ? 0x3b261b
                  : 0x362816;
  const sailMat = new THREE.MeshPhysicalMaterial({
    map: sailTex,
    normalMap: sailNormal,
    normalScale: new THREE.Vector2(0.72, 0.72),
    bumpMap: sailDetail.bumpMap,
    bumpScale: 0.03,
    roughnessMap: sailDetail.roughnessMap,
    color: baseSailColor,
    emissive: new THREE.Color(baseSailEmissive),
    emissiveMap: sailTex,
    emissiveIntensity: isBoss ? 0.42 : isWraith ? 0.65 : isVexmoreAlly ? 0.48 : 0.24,
    transparent: isWraith || isVexmoreAlly,
    opacity: isWraith ? 0.8 : isVexmoreAlly ? 0.7 : 1.0,
    side: THREE.DoubleSide,
    roughness: 0.8,
    metalness: 0.02,
    sheen: 0.36,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(0xffe6ba),
  });
  const sailMesh = new THREE.Mesh(sailGeo, sailMat);
  sailMesh.position.set(0, 3.65, -0.05);
  sailMesh.castShadow = true;
  sailMesh.receiveShadow = true;
  sailPivot.add(sailMesh);

  const extraSailMeshes: THREE.Mesh[] = [];
  let foreRigGroup: THREE.Group | null = null;
  let mizzenRigGroup: THREE.Group | null = null;
  const modAuxSailsGroup = new THREE.Group();

  // Main topsail, topgallant sail & yard + triangular Flying Jib & Fore-Staysail for heroic flagship silhouette
  if (!isEnemy) {
    const topYard = new THREE.Mesh(
      getSharedGeo('ship_top_yard', () => new THREE.CylinderGeometry(0.045, 0.055, 3.1, 8)),
      darkTrimMat,
    );
    topYard.rotation.z = Math.PI / 2;
    topYard.position.set(0, 7.18, -0.35);
    freezeStaticObject(topYard);
    rigPivot.add(topYard);

    const topGallantYard = new THREE.Mesh(
      getSharedGeo('ship_topgallant_yard', () => new THREE.CylinderGeometry(0.032, 0.04, 2.05, 8)),
      darkTrimMat,
    );
    topGallantYard.rotation.z = Math.PI / 2;
    topGallantYard.position.set(0, 8.65, -0.35);
    freezeStaticObject(topGallantYard);
    rigPivot.add(topGallantYard);

    const mastCrownOrb = new THREE.Mesh(
      getSharedGeo('ship_mast_crown_orb', () => new THREE.SphereGeometry(0.09, 8, 8)),
      brassMat,
    );
    mastCrownOrb.position.set(0, 9.08, -0.35);
    freezeStaticObject(mastCrownOrb);
    rigPivot.add(mastCrownOrb);

    const topSail = new THREE.Mesh(
      getSharedGeo('ship_sail_top', () => createBillowingSailGeometry(2.85, 1.55)),
      sailMat,
    );
    topSail.position.set(0, 6.32, -0.05);
    topSail.castShadow = true;
    sailPivot.add(topSail);
    extraSailMeshes.push(topSail);

    const topGallantSail = new THREE.Mesh(
      getSharedGeo('ship_sail_topgallant', () => createBillowingSailGeometry(1.88, 1.15)),
      sailMat,
    );
    topGallantSail.position.set(0, 7.92, -0.05);
    topGallantSail.castShadow = true;
    sailPivot.add(topGallantSail);
    extraSailMeshes.push(topGallantSail);

    // Triangular bowsprit jibs (Flying Jib & Fore-Staysail)
    const jibConfigs = [
      { key: 'flying', zTop: -0.45, yTop: 6.45, zBot: -7.5, yBot: 2.35, zTack: -5.2, yTack: 1.95 },
      { key: 'forestay', zTop: -0.45, yTop: 5.55, zBot: -6.1, yBot: 2.0, zTack: -3.9, yTack: 1.75 },
    ];
    for (const jc of jibConfigs) {
      const jGeo = getSharedGeo(`ship_jib_${jc.key}`, () => {
        const jShape = new THREE.Shape();
        jShape.moveTo(0, 0);
        jShape.lineTo(jc.zBot - jc.zTack, jc.yBot - jc.yTack);
        jShape.lineTo(jc.zTop - jc.zTack, jc.yTop - jc.yTack);
        jShape.closePath();
        const geo = new THREE.ShapeGeometry(jShape, 4);
        geo.rotateY(Math.PI / 2);
        return geo;
      });
      const jibMesh = new THREE.Mesh(jGeo, sailMat);
      jibMesh.position.set(0.04, jc.yTack, jc.zTack + 0.35);
      jibMesh.rotation.y = 0.14;
      jibMesh.castShadow = true;
      sailPivot.add(jibMesh);
      extraSailMeshes.push(jibMesh);
    }

    // Auxiliary Studding Sails module ('auxSails') extending from main yardarms
    const auxBoomGeo = getSharedGeo('ship_aux_boom', () => new THREE.CylinderGeometry(0.035, 0.045, 1.75, 6));
    const auxSailGeo = getSharedGeo('ship_aux_sail', () => createBillowingSailGeometry(1.42, 2.35));
    for (const side of [-1, 1]) {
      const boom = new THREE.Mesh(auxBoomGeo, darkTrimMat);
      boom.rotation.z = Math.PI / 2;
      boom.position.set(side * 2.95, 5.25, -0.35);
      freezeStaticObject(boom);
      const studSail = new THREE.Mesh(auxSailGeo, sailMat);
      studSail.position.set(side * 3.05, 4.05, -0.4);
      studSail.castShadow = true;
      modAuxSailsGroup.add(boom, studSail);
      extraSailMeshes.push(studSail);
    }
    modAuxSailsGroup.visible = activeHullModule === 'auxSails';
    rigPivot.add(modAuxSailsGroup);
  }

  if (isBoss || !isEnemy) {
    const classMastDefs: Array<{ z: number; h: number; yW: number; sW: number; sH: number; key: 'fore' | 'mizzen' }> = [
      { z: -2.7, h: 5.8, yW: 3.6, sW: 3.3, sH: 2.5, key: 'fore' },
      { z: 2.1, h: 5.5, yW: 3.3, sW: 3.0, sH: 2.3, key: 'mizzen' },
    ];
    for (const bm of classMastDefs) {
      const rigGrp = new THREE.Group();
      const mMesh = new THREE.Mesh(
        getSharedGeo(`ship_mast_${bm.key}`, () => new THREE.CylinderGeometry(0.08, 0.14, bm.h, 8)),
        darkTrimMat,
      );
      mMesh.position.set(0, bm.h * 0.5 + 0.6, bm.z);
      mMesh.castShadow = true;
      rigGrp.add(mMesh);

      const yMesh = new THREE.Mesh(
        getSharedGeo(`ship_yard_${bm.key}`, () => new THREE.CylinderGeometry(0.06, 0.07, bm.yW, 8)),
        darkTrimMat,
      );
      yMesh.rotation.z = Math.PI / 2;
      yMesh.position.set(0, bm.h * 0.78, bm.z);
      yMesh.castShadow = true;
      rigGrp.add(yMesh);

      const sGeo = getSharedGeo(`ship_sail_${bm.key}`, () => {
        const g = new THREE.PlaneGeometry(bm.sW, bm.sH, 8, 6);
        const sPos = g.attributes.position;
        for (let i = 0; i < sPos.count; i += 1) {
          const px = sPos.getX(i);
          const py = sPos.getY(i);
          const belly =
            Math.cos((px / (bm.sW * 0.52)) * (Math.PI / 2)) *
            Math.cos((py / (bm.sH * 0.52)) * (Math.PI / 2)) *
            0.48;
          sPos.setZ(i, -belly);
        }
        g.computeVertexNormals();
        return g;
      });
      const extraSail = new THREE.Mesh(sGeo, sailMat);
      extraSail.position.set(0, bm.h * 0.55, bm.z - 0.05);
      extraSail.castShadow = true;
      extraSail.receiveShadow = true;
      rigGrp.add(extraSail);
      extraSailMeshes.push(extraSail);

      if (!isBoss) {
        rigGrp.visible =
          bm.key === 'fore'
            ? activeShipClass === 'brigantine' || activeShipClass === 'frigate' || activeShipClass === 'manowar'
            : activeShipClass === 'manowar';
      }
      if (bm.key === 'fore') foreRigGroup = rigGrp;
      else mizzenRigGroup = rigGrp;
      rigPivot.add(rigGrp);
    }

    if (isBoss) {
      const bossCrown = new THREE.Mesh(
        getSharedGeo('ship_boss_crown', () => new THREE.OctahedronGeometry(0.36, 0)),
        brassMat,
      );
      bossCrown.position.set(0, 6.95, -0.35);
      rigPivot.add(bossCrown);
    }
  }

  const mastTopLocalY = !isEnemy ? 9.08 : isBoss ? 6.95 : 5.45;
  const mastTopTarget = new THREE.Object3D();
  mastTopTarget.position.set(0, mastTopLocalY, -0.35);
  rigPivot.add(mastTopTarget);

  const lightningWarningMat = new THREE.MeshBasicMaterial({
    color: 0x9ce8ff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lightningWarningOrb = new THREE.Mesh(
    getSharedGeo('ship_lightning_orb', () => new THREE.SphereGeometry(0.55, 8, 8)),
    lightningWarningMat,
  );
  lightningWarningOrb.position.set(0, mastTopLocalY + 0.15, -0.35);
  lightningWarningOrb.visible = false;
  rigPivot.add(lightningWarningOrb);

  const sailFlameGroup = new THREE.Group();
  sailFlameGroup.position.set(0, 4.15, -0.2);
  sailFlameGroup.visible = false;
  const sailFlameMat = new THREE.MeshBasicMaterial({
    color: 0xff7b28,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sailFlameCones: THREE.Mesh[] = [];
  const flameGeo = getSharedGeo('ship_sail_flame', () => new THREE.ConeGeometry(0.55, 2.25, 6));
  for (let fi = 0; fi < 3; fi += 1) {
    const fc = new THREE.Mesh(flameGeo, sailFlameMat);
    fc.position.set((fi - 1) * 0.72, (fi % 2) * 0.65, (fi === 1 ? -0.22 : 0.12));
    sailFlameGroup.add(fc);
    sailFlameCones.push(fc);
  }
  rigPivot.add(sailFlameGroup);

  // Sculpted silk swallowtail pennant at hero masthead with Verlet cloth physics
  let pennantGeo: THREE.BufferGeometry;
  let pennantClothSim: CapeClothSim | null = null;
  if (!isEnemy) {
    const builtPennant = createPennantClothGeoAndSim(7, 3);
    pennantGeo = builtPennant.geometry;
    pennantClothSim = builtPennant.sim;
  } else {
    pennantGeo = getSharedGeo(isBoss ? 'ship_pennant_boss' : 'ship_pennant_std', () => {
      const geo = new THREE.ConeGeometry(isBoss ? 0.42 : 0.28, isBoss ? 2.1 : 1.5, 4);
      geo.rotateX(Math.PI / 2);
      return geo;
    });
  }
  const pennantHex = !isEnemy
    ? isVexmoreAlly
      ? 0x6efce0
      : isConvoyEscort
        ? 0x54f2a8
        : 0xf4c97a
    : isBoss
      ? 0xffb84d
      : isWraith
        ? 0x7be0ff
        : archetype === 'fireship'
          ? 0xff7b29
          : archetype === 'mortar'
            ? 0xb469ff
            : archetype === 'healer'
              ? 0x54f2a8
              : 0xd93a2f;
  const pennantMat = new THREE.MeshBasicMaterial(
    !isEnemy
      ? {
          color: 0xffffff,
          map: createPennantPatternTexture('corsair', pennantHex),
          side: THREE.DoubleSide,
        }
      : { color: pennantHex },
  );
  const pennantMesh = new THREE.Mesh(pennantGeo, pennantMat);
  pennantMesh.position.set(0, 0, !isEnemy ? 0.02 : 0);
  pennantPivot.add(pennantMesh);

  let personalFlagMesh: THREE.Mesh | null = null;
  if (!isEnemy && !isConvoyEscort) {
    const pfGeo = getSharedGeo('ship_personal_flag', () => {
      const g = new THREE.PlaneGeometry(0.95, 0.42, 4, 2);
      g.rotateY(Math.PI / 2);
      return g;
    });
    const pfMat = new THREE.MeshBasicMaterial({
      color: 0xf4c97a,
      side: THREE.DoubleSide,
    });
    personalFlagMesh = new THREE.Mesh(pfGeo, pfMat);
    personalFlagMesh.position.set(0.1, 3.65, 2.38);
    personalFlagMesh.visible = false;
    rigPivot.add(personalFlagMesh);
  }

  // 6. Broadside Brass Cannons Mounted on Wheeled Timber Gun Carriages (Batched Static Fittings + Physical Recoil)
  const cannonMuzzlesPort: THREE.Vector3[] = [];
  const cannonMuzzlesStbd: THREE.Vector3[] = [];
  const cannonZOffsets = isBoss ? [-2.0, -1.0, 0, 1.0, 2.0] : [-1.4, -0.1, 1.2];
  const cannonUnits: Array<{
    side: -1 | 1;
    barrel: THREE.Mesh;
    muzzleRing: THREE.Mesh;
    carriage: THREE.Mesh;
    restBarrelX: number;
    restMuzzleX: number;
    restCarriageX: number;
  }> = [];
  const truckInst = new THREE.InstancedMesh(fittingGeos.truck, ironMat, cannonZOffsets.length * 4);
  let truckIdx = 0;
  const lidParts: MergePartSpec[] = [];
  const staticBrassCannonParts: MergePartSpec[] = [];
  const staticIronCannonParts: MergePartSpec[] = [];

  for (const cz of cannonZOffsets) {
    for (const side of [-1, 1] as const) {
      const restCarriageX = side * 1.12;
      const carriage = new THREE.Mesh(fittingGeos.carriage, darkTrimMat);
      carriage.position.set(restCarriageX, 1.32, cz);
      carriage.rotation.y = side === -1 ? 0 : Math.PI;
      carriage.castShadow = true;
      visualBody.add(carriage);

      lidParts.push({ geo: fittingGeos.lid, px: side * 1.44, py: 1.56, pz: cz, rz: side * -0.22 });
      staticBrassCannonParts.push(
        { geo: fittingGeos.cascabel, px: side * 0.84, py: 1.42, pz: cz },
        { geo: fittingGeos.trunnion, px: side * 1.24, py: 1.41, pz: cz, rx: Math.PI / 2 },
      );

      if (!isEnemy) {
        staticBrassCannonParts.push({
          geo: fittingGeos.breechBand,
          px: side * 1.06,
          py: 1.42,
          pz: cz,
          ry: Math.PI / 2,
        });
        staticIronCannonParts.push({
          geo: fittingGeos.breechingLoop,
          px: side * 0.9,
          py: 1.38,
          pz: cz,
          ry: Math.PI / 2,
        });
      }

      for (const wz of [-0.14, 0.14]) {
        instDummy.position.set(side * 1.16, 1.24, cz + wz);
        instDummy.rotation.set(Math.PI / 2, 0, 0);
        instDummy.scale.setScalar(1);
        instDummy.updateMatrix();
        truckInst.setMatrixAt(truckIdx++, instDummy.matrix);
      }

      const restBarrelX = side * 1.36;
      const barrel = new THREE.Mesh(fittingGeos.barrel, brassMat);
      barrel.rotation.z = side === -1 ? Math.PI / 2 : -Math.PI / 2;
      barrel.position.set(restBarrelX, 1.42, cz);
      barrel.castShadow = true;
      visualBody.add(barrel);

      const restMuzzleX = side * 1.82;
      const muzzleRing = new THREE.Mesh(fittingGeos.muzzleRing, brassMat);
      muzzleRing.rotation.y = Math.PI / 2;
      muzzleRing.position.set(restMuzzleX, 1.42, cz);
      visualBody.add(muzzleRing);

      cannonUnits.push({
        side,
        barrel,
        muzzleRing,
        carriage,
        restBarrelX,
        restMuzzleX,
        restCarriageX,
      });

      if (side === -1) {
        cannonMuzzlesPort.push(new THREE.Vector3(-1.85 * scale, 1.42 * scale, cz * scale));
      } else {
        cannonMuzzlesStbd.push(new THREE.Vector3(1.85 * scale, 1.42 * scale, cz * scale));
      }
    }
  }
  const cKey = `${isBoss ? 'b' : 's'}_${isEnemy ? 'e' : 'p'}`;
  midDetailGroup.add(
    new THREE.Mesh(mergeSharedPartGeometries(`ship_cannon_lids_${cKey}`, lidParts), crimsonPaintMat),
  );
  fineDetailGroup.add(
    new THREE.Mesh(mergeSharedPartGeometries(`ship_cannon_brass_${cKey}`, staticBrassCannonParts), brassMat),
  );
  if (staticIronCannonParts.length > 0) {
    fineDetailGroup.add(
      new THREE.Mesh(mergeSharedPartGeometries(`ship_cannon_iron_${cKey}`, staticIronCannonParts), ironMat),
    );
  }
  truckInst.instanceMatrix.needsUpdate = true;
  fineDetailGroup.add(truckInst);

  // Freeze static LOD sub-trees (only the top midDetailGroup/fineDetailGroup visibility changes per frame)
  freezeStaticHierarchy(midDetailGroup, new Set([midDetailGroup]));
  freezeStaticHierarchy(fineDetailGroup, new Set([fineDetailGroup]));
  freezeStaticObject(shadowDisc);
  freezeStaticObject(mastTopTarget);

  let currentSail = 0.5;
  let crestActive = false;
  let sailDamaged = false;
  let lightningSailState: 'none' | 'warning' | 'burning' | 'charred' = 'none';
  let smokeActive = false;
  let stormWakeActive = false;
  let bossEnraged = false;
  let hitFlashAmt = 0;
  let telegraphAmt = 0;
  let activeSailColor = baseSailColor;
  let activeSailEmissive = baseSailEmissive;
  let currentLanternHex = lanternHex;
  let hullDamageRatio = 1;
  let portRecoil = 0;
  let stbdRecoil = 0;
  let prevAnimTime = -1;
  const baseHullTint = new THREE.Color(0xffffff);
  const scorchedHullTint = new THREE.Color(0x5d453b);
  const sailColorScratch = new THREE.Color();

  return {
    root,
    visualBody,
    shadowDisc,
    sailMesh,
    extraSailMeshes,
    pennantMesh,
    lanternGlowMesh,
    lanternWorldTarget,
    mastTopTarget,
    mastTopLocalY: mastTopLocalY * scale,
    crestAuraMesh,
    cannonMuzzlesPort,
    cannonMuzzlesStbd,
    setSailAmount(level: number) {
      currentSail = level;
    },
    setCrestGlow(active: boolean) {
      crestActive = active;
    },
    setHullDamageRatio(ratio: number) {
      hullDamageRatio = Math.max(0, Math.min(1, ratio));
      shipCrew.setDamageState(hullDamageRatio);
      const wear = Math.max(0, Math.min(1, (0.78 - hullDamageRatio) / 0.78));
      hullMat.color.copy(baseHullTint).lerp(scorchedHullTint, wear * 0.65);
      if (!sailDamaged && lightningSailState !== 'burning' && lightningSailState !== 'charred') {
        sailColorScratch.setHex(activeSailColor).lerp(scorchedHullTint, wear * 0.42);
        sailMat.color.copy(sailColorScratch);
      }
    },
    setBossEnraged(enraged: boolean) {
      bossEnraged = enraged;
      shipCrew.setBossEnraged(enraged);
      if (enraged && isBoss) {
        activeSailColor = 0x9b1b1b;
        activeSailEmissive = 0xa82a1a;
        currentLanternHex = 0xff2a1e;
        if (!sailDamaged && lightningSailState !== 'burning' && lightningSailState !== 'charred') {
          sailMat.color.setHex(activeSailColor);
          sailMat.emissive.setHex(activeSailEmissive);
          sailMat.emissiveIntensity = 0.62;
        }
        (lanternGlowMesh.material as THREE.MeshBasicMaterial).color.setHex(currentLanternHex);
      }
    },
    setCrestStyle(crestId: ShipCrestId) {
      if (isEnemy || isConvoyEscort) return;
      shipCrew.setCrestStyle(crestId);
      const spec = SHIP_CREST_SPECS[crestId] ?? SHIP_CREST_SPECS.corsair;
      activeSailColor = spec.sailHex;
      activeSailEmissive = spec.sailEmissiveHex;
      currentLanternHex = spec.lanternHex;
      if (!sailDamaged && lightningSailState !== 'burning' && lightningSailState !== 'charred') {
        const wear = Math.max(0, Math.min(1, (0.78 - hullDamageRatio) / 0.78));
        sailColorScratch.setHex(activeSailColor).lerp(scorchedHullTint, wear * 0.42);
        sailMat.color.copy(sailColorScratch);
        sailMat.emissive.setHex(activeSailEmissive);
      }
      brassMat.color.setHex(spec.trimHex);
      const pMat = pennantMesh.material as THREE.MeshBasicMaterial;
      pMat.color.setHex(0xffffff);
      pMat.map = createPennantPatternTexture(crestId, spec.pennantHex);
      pMat.needsUpdate = true;
      if (!smokeActive && !stormWakeActive) {
        (lanternGlowMesh.material as THREE.MeshBasicMaterial).color.setHex(currentLanternHex);
      }
    },
    setShipLoadoutStyle(shipClass: ShipClassId, figId: FigureheadId, hullModule?: HullModuleId) {
      if (isEnemy || isConvoyEscort) return;
      activeShipClass = shipClass;
      shipCrew.setShipClass(shipClass);
      if (hullModule) activeHullModule = hullModule;
      scale = SHIP_CLASS_SPECS[shipClass]?.hullScale ?? 1.0;
      visualBody.position.y = 0.28 * scale;
      shadowDisc.scale.setScalar(scale);
      if (foreRigGroup) {
        foreRigGroup.visible =
          shipClass === 'brigantine' || shipClass === 'frigate' || shipClass === 'manowar';
      }
      if (mizzenRigGroup) {
        mizzenRigGroup.visible = shipClass === 'manowar';
      }
      figurehead.visible = figId === 'none';
      if (figRamGroup) figRamGroup.visible = figId === 'ram';
      if (figSerpentGroup) figSerpentGroup.visible = figId === 'serpent';
      if (figPhoenixGroup) figPhoenixGroup.visible = figId === 'phoenix';
      modIronRamGroup.visible = activeHullModule === 'ironRam';
      modIcebreakerGroup.visible = activeHullModule === 'icebreaker';
      modAuxSailsGroup.visible = activeHullModule === 'auxSails';
    },
    setCosmeticStyle(opts: {
      bannerId: BannerId;
      sailDye: SailDyeId;
      lanternColor: LanternColorId;
      hasPersonalFlag: boolean;
    }) {
      if (isEnemy || isConvoyEscort) return;
      const bannerSpec = BANNER_SPECS[opts.bannerId] ?? BANNER_SPECS.blackPennant;
      const dyeSpec = SAIL_DYE_SPECS[opts.sailDye] ?? SAIL_DYE_SPECS.canvas;
      const lanternSpec = LANTERN_COLOR_SPECS[opts.lanternColor] ?? LANTERN_COLOR_SPECS.amber;

      activeSailColor = opts.sailDye !== 'canvas' ? dyeSpec.hex : bannerSpec.sailHex;
      activeSailEmissive = opts.sailDye !== 'canvas' ? dyeSpec.emissiveHex : 0x261e16;
      currentLanternHex = lanternSpec.hex;
      if (!sailDamaged) {
        const wear = Math.max(0, Math.min(1, (0.78 - hullDamageRatio) / 0.78));
        sailColorScratch.setHex(activeSailColor).lerp(scorchedHullTint, wear * 0.42);
        sailMat.color.copy(sailColorScratch);
        sailMat.emissive.setHex(activeSailEmissive);
      }
      brassMat.color.setHex(bannerSpec.trimHex);
      const pMat = pennantMesh.material as THREE.MeshBasicMaterial;
      pMat.color.setHex(0xffffff);
      const crestKey: ShipCrestId =
        opts.bannerId === 'twiceSworn'
          ? 'crimson'
          : opts.bannerId === 'sovereignShadow' || opts.bannerId === 'auroraThrone'
            ? 'abyssal'
            : opts.bannerId === 'emeraldCrown'
              ? 'ashen'
              : 'corsair';
      pMat.map = createPennantPatternTexture(crestKey, bannerSpec.pennantHex);
      pMat.needsUpdate = true;
      if (!smokeActive && !stormWakeActive) {
        (lanternGlowMesh.material as THREE.MeshBasicMaterial).color.setHex(currentLanternHex);
      }
      if (personalFlagMesh) {
        personalFlagMesh.visible = opts.hasPersonalFlag;
        (personalFlagMesh.material as THREE.MeshBasicMaterial).color.setHex(bannerSpec.pennantHex);
      }
    },
    setNgPlusAffix(affix: NgPlusAffixId | null) {
      if (!affix) {
        crestActive = false;
        activeSailColor = baseSailColor;
        activeSailEmissive = baseSailEmissive;
        if (!sailDamaged) {
          sailMat.color.setHex(activeSailColor);
          sailMat.emissive.setHex(activeSailEmissive);
        }
        return;
      }
      const spec = NG_PLUS_AFFIX_SPECS[affix];
      crestActive = true;
      activeSailColor = spec.visualTintHex;
      activeSailEmissive = spec.visualTintHex;
      if (!sailDamaged) {
        sailMat.color.setHex(activeSailColor);
        sailMat.emissive.setHex(activeSailEmissive);
        sailMat.emissiveIntensity = 0.36;
      }
      (lanternGlowMesh.material as THREE.MeshBasicMaterial).color.setHex(spec.visualTintHex);
      currentLanternHex = spec.visualTintHex;
    },
    setTranslucentSpirit(enabled: boolean) {
      hullMat.transparent = enabled;
      hullMat.opacity = enabled ? 0.64 : 1.0;
      hullMat.emissive.setHex(enabled ? 0x4de8d4 : 0x000000);
      hullMat.emissiveIntensity = enabled ? 0.42 : 0;
      sailMat.transparent = enabled || isWraith;
      sailMat.opacity = enabled ? 0.68 : isWraith ? 0.8 : 1.0;
      if (enabled) {
        sailMat.color.setHex(0x88f5e6);
        sailMat.emissive.setHex(0x28b8a8);
        sailMat.emissiveIntensity = 0.5;
        currentLanternHex = 0x6efce0;
        (lanternGlowMesh.material as THREE.MeshBasicMaterial).color.setHex(currentLanternHex);
      }
    },
    setSpecialShieldBroken(broken: boolean) {
      if (!isWraith) return;
      hullMat.opacity = broken ? 0.96 : 0.74;
      hullMat.emissive.setHex(broken ? 0x6b2820 : 0x1e6f8c);
      hullMat.emissiveIntensity = broken ? 0.45 : 0.55;
      sailMat.opacity = broken ? 0.95 : 0.8;
      sailMat.emissive.setHex(broken ? 0xff9456 : 0x2ca9c9);
    },
    setHitFlash(amount: number) {
      hitFlashAmt = Math.max(0, Math.min(1, amount));
      if (hitFlashAmt > 0.02) {
        hullMat.emissive.setHex(0xffb470);
        hullMat.emissiveIntensity = hitFlashAmt * 1.15;
        darkTrimMat.emissive.setHex(0xff8f44);
        darkTrimMat.emissiveIntensity = hitFlashAmt * 0.75;
      } else {
        hullMat.emissiveIntensity = 0;
        darkTrimMat.emissiveIntensity = 0;
      }
    },
    setTelegraphFlash(amount: number) {
      telegraphAmt = Math.max(0, Math.min(1, amount));
    },
    triggerBroadsideRecoil(side: 'port' | 'starboard' | 'both') {
      if (side === 'port' || side === 'both') portRecoil = 1;
      if (side === 'starboard' || side === 'both') stbdRecoil = 1;
      shipCrew.triggerBroadsideOrder(side);
    },
    triggerBoardingDuel() {
      shipCrew.triggerBoardingDuel?.();
    },
    triggerPistolSalvo(side: 'port' | 'starboard' | 'both') {
      shipCrew.triggerPistolSalvo?.(side);
    },
    setAbilityVfx(opts: { smokeActive: boolean; stormWakeActive: boolean }) {
      smokeActive = opts.smokeActive;
      stormWakeActive = opts.stormWakeActive;
      const lMat = lanternGlowMesh.material as THREE.MeshBasicMaterial;
      if (stormWakeActive) {
        lMat.color.setHex(0x8beeff);
      } else if (smokeActive) {
        lMat.color.setHex(0x5ce8d8);
      } else {
        lMat.color.setHex(currentLanternHex);
      }
    },
    setUpgradeTier(totalLevel: number) {
      const ratio = Math.min(1, Math.max(0, totalLevel / 12));
      brassMat.emissiveIntensity = 0.16 + ratio * 0.2;
    },
    setSailDamaged(damaged: boolean) {
      if (sailDamaged === damaged) return;
      sailDamaged = damaged;
      if (lightningSailState === 'burning' || lightningSailState === 'charred') return;
      if (damaged) {
        sailMat.color.setHex(0x6a6e7a);
        sailMat.emissive.setHex(0x1f222d);
        sailMat.emissiveIntensity = 0.16;
      } else {
        const wear = Math.max(0, Math.min(1, (0.78 - hullDamageRatio) / 0.78));
        sailColorScratch.setHex(activeSailColor).lerp(scorchedHullTint, wear * 0.42);
        sailMat.color.copy(sailColorScratch);
        sailMat.emissive.setHex(activeSailEmissive);
        sailMat.emissiveIntensity = isBoss ? (bossEnraged ? 0.62 : 0.42) : isEnemy ? 0.24 : 0.16;
      }
    },
    setLightningSailState(state: 'none' | 'warning' | 'burning' | 'charred') {
      if (lightningSailState === state) return;
      lightningSailState = state;
      lightningWarningOrb.visible = state === 'warning';
      sailFlameGroup.visible = state === 'burning';
      if (state === 'burning') {
        sailMat.color.setHex(0x3a1c14);
        sailMat.emissive.setHex(0xff5a18);
        sailMat.emissiveIntensity = 1.15;
      } else if (state === 'charred') {
        sailMat.color.setHex(0x15161b);
        sailMat.emissive.setHex(0x120604);
        sailMat.emissiveIntensity = 0.08;
      } else if (state === 'none') {
        const wear = Math.max(0, Math.min(1, (0.78 - hullDamageRatio) / 0.78));
        sailColorScratch.setHex(activeSailColor).lerp(scorchedHullTint, wear * 0.42);
        sailMat.color.copy(sailColorScratch);
        sailMat.emissive.setHex(activeSailEmissive);
        sailMat.emissiveIntensity = isBoss ? (bossEnraged ? 0.62 : 0.42) : isEnemy ? 0.24 : 0.16;
      }
    },
    updateAnimation(
      time: number,
      squashY: number,
      speed: number,
      camDist = 28,
      dtArg?: number,
      crewExtra?: ShipCrewUpdateExtra,
    ) {
      const dt = dtArg ?? (prevAnimTime >= 0 ? Math.min(0.05, Math.max(0.001, time - prevAnimTime)) : 0.016);
      prevAnimTime = time;

      const xz = 1 / Math.sqrt(Math.max(0.65, squashY));
      visualBody.scale.set(scale * xz, scale * squashY, scale * xz);

      // 3-Tier camera-distance LOD culling for mid superstructure & fine fittings/crew
      midDetailGroup.visible = camDist < 96;
      fineDetailGroup.visible = camDist < 46;

      // Subtle permanent list when hull heavily damaged
      const damageList = hullDamageRatio < 0.45 ? (0.45 - hullDamageRatio) * 0.28 : 0;
      visualBody.rotation.z = damageList;
      if (isEnemy) {
        wheelGroup.rotation.z = Math.sin(time * 0.9) * 0.25;
      }

      // Update Hero & NPC 3D crew animations + broadside orders + kinematics
      const combatIntensity = bossEnraged ? 1 : crestActive || stormWakeActive || telegraphAmt > 0.1 ? 0.85 : 0.2;
      shipCrew.update(time, dt, wheelGroup.rotation.z, speed, combatIntensity, camDist, crewExtra);

      // Spring-decay physical cannon recoil kick & barrel elevation jump on fired broadside
      if (portRecoil > 0.001 || stbdRecoil > 0.001) {
        portRecoil = Math.max(0, portRecoil - dt * 2.4);
        stbdRecoil = Math.max(0, stbdRecoil - dt * 2.4);
        for (const cu of cannonUnits) {
          const rAmt = cu.side === -1 ? portRecoil : stbdRecoil;
          const kickInward = -cu.side * rAmt * 0.26;
          cu.barrel.position.x = cu.restBarrelX + kickInward;
          cu.barrel.rotation.z = (cu.side === -1 ? Math.PI / 2 : -Math.PI / 2) + cu.side * rAmt * 0.14;
          cu.muzzleRing.position.x = cu.restMuzzleX + kickInward;
          cu.carriage.position.x = cu.restCarriageX + kickInward * 0.72;
        }
      }

      if (figSerpentGem && figSerpentGroup?.visible) {
        const p = 0.9 + Math.sin(time * 3.8) * 0.16;
        figSerpentGem.scale.setScalar(p);
      }
      if (figPhoenixCore && figPhoenixGroup?.visible) {
        const p = 0.92 + Math.sin(time * 5.2) * 0.18;
        figPhoenixCore.scale.setScalar(p);
      }
      if (bossPyreFlames.length > 0) {
        const amp = 0.9 + Math.sin(time * 11.5) * 0.18 + telegraphAmt * 0.45 + (bossEnraged ? 0.3 : 0);
        for (let fi = 0; fi < bossPyreFlames.length; fi += 1) {
          bossPyreFlames[fi].scale.set(1, amp + (fi % 2) * 0.12, 1);
        }
      }
      if (bossSovGem) {
        bossSovGem.rotation.y = time * (1.8 + telegraphAmt * 3.2);
        bossSovGem.scale.setScalar(0.95 + Math.sin(time * 4.5) * 0.12 + telegraphAmt * 0.32);
      }
      if (fireshipFlameMesh && fireshipCoalCore) {
        const flicker = 1 + Math.sin(time * 14.5) * 0.22 + telegraphAmt * 0.52;
        fireshipFlameMesh.scale.set(0.9 + Math.cos(time * 11) * 0.14, flicker, 0.9 + Math.sin(time * 13) * 0.14);
        fireshipFlameMesh.rotation.z = Math.sin(time * 10.5) * 0.18;
        fireshipCoalCore.scale.setScalar(0.95 + Math.sin(time * 8.2) * 0.12 + telegraphAmt * 0.28);
      }
      if (mortarBarrelPivot) {
        // Elevation shifts forward under firing telegraph and bounces back subtly after blast
        mortarBarrelPivot.rotation.x = Math.PI * 0.28 - telegraphAmt * 0.14 + Math.sin(time * 2.2) * 0.02;
        mortarBarrelPivot.position.y = 1.86 - telegraphAmt * 0.06;
      }
      if (healerOuterRing && healerInnerRing && healerSoulCrystal) {
        healerOuterRing.rotation.y = time * 1.4;
        healerOuterRing.rotation.x = Math.sin(time * 1.1) * 0.35;
        healerInnerRing.rotation.y = -time * 2.1;
        healerInnerRing.rotation.z = Math.cos(time * 1.3) * 0.45;
        healerSoulCrystal.rotation.y = time * 2.4;
        healerSoulCrystal.scale.setScalar(0.96 + Math.sin(time * 5.0) * 0.14 + telegraphAmt * 0.28);
      }
      if (wraithWisps.length > 0) {
        for (let wi = 0; wi < wraithWisps.length; wi += 1) {
          const wisp = wraithWisps[wi];
          wisp.position.y = 2.02 + Math.sin(time * 3.2 + wi * 1.15) * 0.16;
          wisp.rotation.y = time * 2.2 + wi;
          wisp.scale.setScalar(0.88 + Math.sin(time * 4.4 + wi) * 0.2);
        }
      }
      if (vexmoreOuterCrest && vexmoreInnerCrest && vexmoreCoreGem) {
        vexmoreOuterCrest.rotation.y = time * 1.2;
        vexmoreInnerCrest.rotation.x = time * 1.7;
        vexmoreCoreGem.rotation.y = -time * 2.1;
        vexmoreCoreGem.scale.setScalar(0.95 + Math.sin(time * 4.2) * 0.14);
      }

      const sailScaleY = 0.22 + currentSail * 0.82;
      const flutter = Math.sin(time * (4.4 + speed * 0.12) + (isEnemy ? 2.1 : 0)) * (0.018 + currentSail * 0.025);
      const sailBreathe = 1 + Math.sin(time * 2.6 + (isEnemy ? 1.3 : 0)) * (0.028 + speed * 0.0024);
      const tearSkew = sailDamaged ? 0.74 + Math.sin(time * 13) * 0.09 : 1;
      sailMesh.scale.set(sailDamaged ? 0.88 : 1 + flutter * 0.35, sailScaleY * tearSkew, sailBreathe);
      sailMesh.position.y = 5.25 - 1.55 * sailScaleY;
      sailMesh.rotation.z = sailDamaged ? Math.sin(time * 9.5) * 0.14 : flutter * 0.45;
      sailMesh.rotation.y = Math.sin(time * 3.1 + (isEnemy ? 1.1 : 0)) * (0.022 + currentSail * 0.024);

      for (const es of extraSailMeshes) {
        es.scale.set(sailDamaged ? 0.88 : 1 - flutter * 0.3, sailScaleY * tearSkew, sailBreathe);
        es.rotation.z = sailDamaged ? -Math.sin(time * 9.5) * 0.12 : -flutter * 0.35;
        es.rotation.y = -sailMesh.rotation.y * 0.8;
      }

      if (!isEnemy && pennantClothSim) {
        if (camDist < 95) {
          SCRATCH_PENNANT_FORCE.dt = dt;
          SCRATCH_PENNANT_FORCE.time = time;
          SCRATCH_PENNANT_FORCE.shipSpeed = speed;
          SCRATCH_PENNANT_FORCE.turnInput = crewExtra?.turnInput ?? 0;
          SCRATCH_PENNANT_FORCE.shipRoll = crewExtra?.roll ?? 0;
          SCRATCH_PENNANT_FORCE.surgeY = crewExtra?.surgeY ?? 0;
          SCRATCH_PENNANT_FORCE.windAngleRelative = crewExtra?.windAngleRelative;
          SCRATCH_PENNANT_FORCE.combatIntensity = combatIntensity;
          stepPennantClothSim(pennantClothSim, SCRATCH_PENNANT_FORCE);
          syncCapeBufferGeometry(pennantClothSim, pennantMesh.geometry, camDist < 52);
          pennantMesh.rotation.y = 0;
        } else {
          pennantMesh.rotation.y = Math.sin(time * 7.2) * 0.14;
        }
      } else {
        pennantMesh.rotation.y = Math.sin(time * 5.2) * 0.22;
      }
      if (personalFlagMesh && personalFlagMesh.visible) {
        personalFlagMesh.rotation.y = Math.sin(time * 6.4 + 0.7) * 0.19;
        personalFlagMesh.rotation.z = Math.cos(time * 4.8) * 0.06;
      }
      const lanternPulse = (1 + Math.sin(time * 6.4) * 0.14) * (1 + telegraphAmt * 0.58);
      lanternGlowMesh.scale.setScalar(lanternPulse);

      const speedRatio = Math.max(0, Math.min(1.2, (speed - 2.2) / 11.5));
      bowSprayMat.opacity = speedRatio * (0.28 + Math.sin(time * 11.5) * 0.08);
      const sprayScale = 0.55 + speedRatio * 0.85;
      bowSprayPort.scale.set(sprayScale * 0.85, sprayScale, sprayScale);
      bowSprayStbd.scale.set(sprayScale * 0.85, sprayScale, sprayScale);

      if (isEnemy) {
        const lMat = lanternGlowMesh.material as THREE.MeshBasicMaterial;
        lMat.color.setHex(telegraphAmt > 0.05 ? 0xff2b1f : currentLanternHex);
      }

      const mat = crestAuraMesh.material as THREE.MeshBasicMaterial;
      mat.color.setHex(
        telegraphAmt > 0.12
          ? 0xff3b2e
          : bossEnraged
            ? 0xff4936
            : stormWakeActive
              ? 0x7be0ff
              : smokeActive
                ? 0x54e8d2
                : 0xffb84d,
      );
      const targetOpacity =
        telegraphAmt > 0.12
          ? 0.35 + telegraphAmt * 0.45
          : bossEnraged
            ? 0.52 + Math.sin(time * 10) * 0.16
            : stormWakeActive
              ? 0.65 + Math.sin(time * 12) * 0.15
              : crestActive
                ? 0.42 + Math.sin(time * 7) * 0.14
                : smokeActive
                  ? 0.26 + Math.sin(time * 4) * 0.08
                  : 0;
      mat.opacity += (targetOpacity - mat.opacity) * 0.18;
      crestAuraMesh.rotation.z = time * (bossEnraged ? 1.9 : stormWakeActive ? 2.4 : 0.9);

      if (stormBowGroup && stormBowMat && stormBowGoldMat && stormArcMat) {
        const targetBowOp = stormWakeActive ? 0.56 + Math.sin(time * 16) * 0.14 : 0;
        stormBowMat.opacity += (targetBowOp - stormBowMat.opacity) * 0.22;
        stormBowGoldMat.opacity = stormBowMat.opacity * 0.85;
        stormBowGroup.scale.setScalar(stormWakeActive ? 1 + Math.sin(time * 14) * 0.06 : 0.85);
        stormArcMat.opacity = stormWakeActive ? (Math.sin(time * 32) > -0.2 ? 0.88 : 0.25) : 0;
      }
      if (lightningSailState === 'warning') {
        const coronaPulse = 0.78 + 0.55 * Math.sin(time * 24);
        lightningWarningMat.opacity = 0.55 + 0.35 * Math.sin(time * 32);
        lightningWarningOrb.scale.setScalar(coronaPulse);
      }
      if (lightningSailState === 'burning') {
        sailMat.emissiveIntensity = 0.95 + 0.48 * Math.sin(time * 18);
        sailFlameMat.opacity = 0.72 + 0.24 * Math.sin(time * 22);
        for (let fi = 0; fi < sailFlameCones.length; fi += 1) {
          const fc = sailFlameCones[fi];
          fc.scale.set(
            0.85 + Math.sin(time * 17 + fi) * 0.22,
            0.85 + Math.cos(time * 19 + fi * 1.7) * 0.35,
            0.85 + Math.sin(time * 15 - fi) * 0.2,
          );
          fc.rotation.z = Math.sin(time * 13 + fi * 2.1) * 0.22;
        }
      }

      if (stormWakeActive && stormArcGeo) {
        const attr = stormArcGeo.attributes.position as THREE.BufferAttribute;
        attr.setXYZ(1, Math.sin(time * 28) * 0.65, 4.9 + Math.cos(time * 22) * 0.25, -1.7);
        attr.setXYZ(2, -Math.cos(time * 26) * 0.55, 3.2 + Math.sin(time * 19) * 0.25, -3.5);
        attr.needsUpdate = true;
      }
    },
  };
}

export interface HeadlandBeacon {
  group: THREE.Group;
  beaconGroup: THREE.Group;
  beaconWorldTarget: THREE.Object3D;
  brazierWorldTarget: THREE.Object3D | null;
  setBeamVisible?: (visible: boolean) => void;
  setBrazierLit: (lit: boolean) => void;
  update: (time: number) => void;
}

interface SharedHeadlandAssets {
  shadowGeo: THREE.PlaneGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  ironMat: THREE.MeshStandardMaterial;
  masonryMat: THREE.MeshStandardMaterial;
  doorMat: THREE.MeshStandardMaterial;
  lanternGlassMat: THREE.MeshPhysicalMaterial;
  capMat: THREE.MeshStandardMaterial;
  finialMat: THREE.MeshStandardMaterial;
  brazierBowlMat: THREE.MeshStandardMaterial;
  plateauGeo: THREE.CylinderGeometry;
  plinthGeo: THREE.CylinderGeometry;
  towerGeo: THREE.CylinderGeometry;
  doorGeo: THREE.BoxGeometry;
  galleryGeo: THREE.CylinderGeometry;
  railRingGeo: THREE.TorusGeometry;
  postGeo: THREE.CylinderGeometry;
  lanternGlassGeo: THREE.CylinderGeometry;
  mullionGeo: THREE.CylinderGeometry;
  lanternGeo: THREE.OctahedronGeometry;
  capGeo: THREE.ConeGeometry;
  finialGeo: THREE.CylinderGeometry;
  beamGeo: THREE.ConeGeometry;
  tripodRingGeo: THREE.TorusGeometry;
  strutGeo: THREE.CylinderGeometry;
  brazierBowlGeo: THREE.CylinderGeometry;
  brazierEmbersGeo: THREE.CylinderGeometry;
  brazierOrbGeo: THREE.OctahedronGeometry;
}

let cachedHeadlandAssets: SharedHeadlandAssets | null = null;
const cachedHeadlandBiomeMats = new Map<
  boolean,
  { cliffMat: THREE.MeshStandardMaterial; wetBasaltMat: THREE.MeshStandardMaterial; surfCollarMat: THREE.MeshBasicMaterial }
>();

function getSharedHeadlandAssets(): SharedHeadlandAssets {
  if (cachedHeadlandAssets) return cachedHeadlandAssets;
  const masonryDetail = createMasonryDetailMaps();
  const beamGeo = new THREE.ConeGeometry(7.2, 58, 24, 1, true);
  beamGeo.translate(0, -29, 0);
  beamGeo.rotateX(Math.PI / 2);
  cachedHeadlandAssets = markSharedAssets({
    shadowGeo: new THREE.PlaneGeometry(36, 36),
    shadowMat: new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
    ironMat: new THREE.MeshStandardMaterial({
      color: 0x202634,
      roughnessMap: createBrushedMetalRoughnessMap(),
      roughness: 0.45,
      metalness: 0.85,
    }),
    masonryMat: new THREE.MeshStandardMaterial({
      map: createMasonryTexture(),
      bumpMap: masonryDetail.bumpMap,
      bumpScale: 0.18,
      roughnessMap: masonryDetail.roughnessMap,
      roughness: 0.82,
      metalness: 0.06,
    }),
    doorMat: new THREE.MeshStandardMaterial({ color: 0x452b1c, roughness: 0.8 }),
    lanternGlassMat: new THREE.MeshPhysicalMaterial({
      color: 0xffefc0,
      emissive: 0xffb84d,
      emissiveIntensity: 0.72,
      transparent: true,
      opacity: 0.52,
      roughness: 0.15,
    }),
    capMat: new THREE.MeshStandardMaterial({ color: 0xb84636, roughness: 0.44, metalness: 0.35 }),
    finialMat: new THREE.MeshStandardMaterial({ color: 0xe6b85c, roughness: 0.26, metalness: 0.85 }),
    brazierBowlMat: new THREE.MeshStandardMaterial({
      color: 0x4c4236,
      roughnessMap: createBrushedMetalRoughnessMap(),
      roughness: 0.44,
      metalness: 0.72,
    }),
    plateauGeo: new THREE.CylinderGeometry(4.6, 5.5, 1.1, 10),
    plinthGeo: new THREE.CylinderGeometry(2.65, 3.15, 1.4, 12),
    towerGeo: new THREE.CylinderGeometry(1.42, 2.35, 9.4, 14),
    doorGeo: new THREE.BoxGeometry(0.95, 1.55, 0.55),
    galleryGeo: new THREE.CylinderGeometry(2.05, 1.55, 0.65, 14),
    railRingGeo: new THREE.TorusGeometry(1.96, 0.06, 6, 18),
    postGeo: new THREE.CylinderGeometry(0.04, 0.04, 0.52, 5),
    lanternGlassGeo: new THREE.CylinderGeometry(1.18, 1.18, 1.45, 10),
    mullionGeo: new THREE.CylinderGeometry(0.045, 0.045, 1.55, 5),
    lanternGeo: new THREE.OctahedronGeometry(0.76, 1),
    capGeo: new THREE.ConeGeometry(1.72, 1.95, 12),
    finialGeo: new THREE.CylinderGeometry(0.03, 0.07, 1.1, 6),
    beamGeo,
    tripodRingGeo: new THREE.TorusGeometry(1.45, 0.14, 6, 12),
    strutGeo: new THREE.CylinderGeometry(0.11, 0.15, 1.55, 6),
    brazierBowlGeo: new THREE.CylinderGeometry(1.45, 0.72, 1.05, 10),
    brazierEmbersGeo: new THREE.CylinderGeometry(1.18, 0.9, 0.3, 10),
    brazierOrbGeo: new THREE.OctahedronGeometry(0.68, 0),
  });
  return cachedHeadlandAssets;
}

function getSharedHeadlandBiomeMats(isGlacial: boolean) {
  let pair = cachedHeadlandBiomeMats.get(isGlacial);
  if (!pair) {
    const cliffDetail = createCliffDetailMaps();
    pair = markSharedAssets({
      cliffMat: new THREE.MeshStandardMaterial({
        map: createEngravedCliffTexture(),
        color: isGlacial ? 0xaad6f5 : 0xffffff,
        bumpMap: cliffDetail.bumpMap,
        bumpScale: 0.28,
        roughnessMap: cliffDetail.roughnessMap,
        roughness: isGlacial ? 0.34 : 0.84,
        metalness: isGlacial ? 0.14 : 0.08,
        emissive: new THREE.Color(isGlacial ? 0x163858 : 0x000000),
        emissiveIntensity: isGlacial ? 0.26 : 0,
      }),
      wetBasaltMat: new THREE.MeshStandardMaterial({
        color: isGlacial ? 0x5c96c2 : 0x1c2538,
        bumpMap: cliffDetail.bumpMap,
        bumpScale: 0.2,
        roughness: isGlacial ? 0.24 : 0.32,
        metalness: 0.12,
      }),
      surfCollarMat: new THREE.MeshBasicMaterial({
        color: isGlacial ? 0xbce8ff : 0xdff6ff,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    });
    cachedHeadlandBiomeMats.set(isGlacial, pair);
  }
  return pair;
}

function buildCragMesh(
  radius: number,
  height: number,
  detail: number,
  seed: number,
  mat: THREE.Material,
): THREE.Mesh {
  const geo = getSharedGeo(`crag_${radius}_${height}_${detail}_${seed}`, () => {
    const g = new THREE.DodecahedronGeometry(radius, detail);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const n = 0.82 + 0.26 * Math.sin(vx * 0.7 + seed) * Math.cos(vz * 0.7 - seed);
      const flatTop = vy > radius * 0.45 ? radius * 0.45 + (vy - radius * 0.45) * 0.35 : vy;
      pos.setXYZ(i, vx * n, (flatTop + radius * 0.35) * (height / (radius * 1.4)), vz * n);
    }
    g.computeVertexNormals();
    return g;
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function buildEngravedHeadland(
  x: number,
  z: number,
  withLighthouse: boolean,
  isGlacial = false,
): HeadlandBeacon {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const hlAssets = getSharedHeadlandAssets();
  const { cliffMat, wetBasaltMat, surfCollarMat } = getSharedHeadlandBiomeMats(isGlacial);

  // Soft waterline shadow
  const shadow = new THREE.Mesh(hlAssets.shadowGeo, hlAssets.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  group.add(shadow);

  // Multi-tiered sculpted volcanic basalt / glacial headland + surrounding coastal sea stacks
  const mainCrag = buildCragMesh(11.4, isGlacial ? 9.6 : 8.2, 1, 1.3, cliffMat);
  mainCrag.position.set(0, 0.2, 0);
  group.add(mainCrag);

  const wetShelf = buildCragMesh(12.6, 2.2, 1, 3.7, wetBasaltMat);
  wetShelf.position.set(0.4, -0.35, -0.4);
  group.add(wetShelf);

  const spurs: Array<[number, number, number, number, number, number]> = [
    [-7.8, 0.1, 4.4, 5.2, isGlacial ? 5.6 : 4.4, 2.1],
    [6.6, -0.1, -5.2, 4.8, isGlacial ? 5.0 : 3.9, 4.4],
    [4.9, 0.1, 6.2, 3.9, isGlacial ? 4.2 : 3.1, 6.2],
  ];
  for (const [sx, sy, sz, sr, sh, sseed] of spurs) {
    const spur = buildCragMesh(sr, sh, 1, sseed, cliffMat);
    spur.position.set(sx, sy, sz);
    group.add(spur);
  }

  // Soft tidal surf foam collar around headland waterline (dedicated cached material, zero shared-mat mutation)
  const surfCollar = new THREE.Mesh(
    getSharedGeo('hl_surf_collar', () => new THREE.RingGeometry(11.4, 13.6, 28)),
    surfCollarMat,
  );
  surfCollar.rotation.x = -Math.PI / 2;
  surfCollar.position.y = 0.08;
  group.add(surfCollar);

  // Flat carved stone plateau crown & stepped stone retaining buttresses
  const plateau = new THREE.Mesh(hlAssets.plateauGeo, wetBasaltMat);
  plateau.position.y = 6.9;
  plateau.castShadow = true;
  plateau.receiveShadow = true;
  group.add(plateau);

  const buttressGeo = getSharedGeo('hl_buttress_merged', () => {
    const finGeo = new THREE.BoxGeometry(0.95, 2.2, 1.45);
    const parts: MergePartSpec[] = [];
    for (let bi = 0; bi < 6; bi += 1) {
      const a = (bi / 6) * Math.PI * 2;
      parts.push({
        geo: finGeo,
        px: Math.cos(a) * 4.55,
        py: 6.1,
        pz: Math.sin(a) * 4.55,
        ry: -a + Math.PI / 2,
        rx: -0.22,
      });
    }
    const merged = mergeSharedPartGeometries('hl_buttress_raw', parts);
    finGeo.dispose();
    return merged;
  });
  const buttresses = new THREE.Mesh(buttressGeo, wetBasaltMat);
  buttresses.castShadow = true;
  group.add(buttresses);

  const beaconGroup = new THREE.Group();
  const beaconWorldTarget = new THREE.Object3D();
  beaconWorldTarget.position.set(0, 17.9, 0);
  group.add(beaconWorldTarget);

  let brazierWorldTarget: THREE.Object3D | null = null;
  let brazierOrb: THREE.Mesh | null = null;
  let brazierEmbers: THREE.Mesh | null = null;
  let brazierLit = false;
  let lighthouseBeamMesh: THREE.Mesh | null = null;

  const ironMat = hlAssets.ironMat;

  if (withLighthouse) {
    // Stepped stone foundation plinth
    const plinth = new THREE.Mesh(hlAssets.plinthGeo, wetBasaltMat);
    plinth.position.y = 7.9;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // Dressed stone masonry tower
    const tower = new THREE.Mesh(hlAssets.towerGeo, hlAssets.masonryMat);
    tower.position.y = 12.6;
    tower.castShadow = true;
    tower.receiveShadow = true;
    group.add(tower);

    // Arched timber doorway at lighthouse base
    const door = new THREE.Mesh(hlAssets.doorGeo, hlAssets.doorMat);
    door.position.set(0, 8.75, 2.35);
    group.add(door);

    const gallery = new THREE.Mesh(hlAssets.galleryGeo, wetBasaltMat);
    gallery.position.y = 17.35;
    gallery.castShadow = true;
    group.add(gallery);

    const ironCageParts: MergePartSpec[] = [
      { geo: hlAssets.railRingGeo, py: 18.08, rx: Math.PI / 2 },
    ];
    for (let p = 0; p < 8; p += 1) {
      const a = (p / 8) * Math.PI * 2;
      ironCageParts.push({
        geo: hlAssets.postGeo,
        px: Math.cos(a) * 1.96,
        py: 17.85,
        pz: Math.sin(a) * 1.96,
      });
    }
    for (let m = 0; m < 6; m += 1) {
      const a = (m / 6) * Math.PI * 2;
      ironCageParts.push({
        geo: hlAssets.mullionGeo,
        px: Math.cos(a) * 1.22,
        py: 18.35,
        pz: Math.sin(a) * 1.22,
      });
    }
    group.add(new THREE.Mesh(mergeSharedPartGeometries('hl_lighthouse_iron_cage', ironCageParts), ironMat));

    // Glazed lantern room + glowing Fresnel lens
    const lanternGlass = new THREE.Mesh(hlAssets.lanternGlassGeo, hlAssets.lanternGlassMat);
    lanternGlass.position.y = 18.35;
    group.add(lanternGlass);

    const lantern = new THREE.Mesh(hlAssets.lanternGeo, getSharedBasicMat(0xffe08a));
    lantern.position.y = 18.35;
    group.add(lantern);

    // Copper cupola dome + brass spire finial
    const cap = new THREE.Mesh(hlAssets.capGeo, hlAssets.capMat);
    cap.position.y = 19.95;
    cap.castShadow = true;
    group.add(cap);

    const finial = new THREE.Mesh(hlAssets.finialGeo, hlAssets.finialMat);
    finial.position.y = 21.25;
    group.add(finial);

    beaconGroup.position.set(0, 18.35, 0);
    const beamMat = createLighthouseBeamMaterial(0xffd27d, 0.54);
    const beam = new THREE.Mesh(hlAssets.beamGeo, beamMat);
    lighthouseBeamMesh = beam;
    beaconGroup.add(beam);
    group.add(beaconGroup);
  } else {
    // Ancient Carved Bronze & Iron Signal Brazier on Tripod Pedestal (batched 4 -> 1 draw call)
    const tripodParts: MergePartSpec[] = [
      { geo: hlAssets.tripodRingGeo, py: 7.75, rx: Math.PI / 2 },
    ];
    for (let leg = 0; leg < 3; leg += 1) {
      const a = (leg / 3) * Math.PI * 2;
      tripodParts.push({
        geo: hlAssets.strutGeo,
        px: Math.cos(a) * 1.15,
        py: 7.95,
        pz: Math.sin(a) * 1.15,
        rx: -Math.sin(a) * 0.25,
        rz: Math.cos(a) * 0.25,
      });
    }
    const tripodMesh = new THREE.Mesh(mergeSharedPartGeometries('hl_brazier_tripod', tripodParts), ironMat);
    tripodMesh.castShadow = true;
    group.add(tripodMesh);

    const brazierBowl = new THREE.Mesh(hlAssets.brazierBowlGeo, hlAssets.brazierBowlMat);
    brazierBowl.position.set(0, 8.35, 0);
    brazierBowl.castShadow = true;
    group.add(brazierBowl);

    brazierEmbers = new THREE.Mesh(
      hlAssets.brazierEmbersGeo,
      new THREE.MeshStandardMaterial({
        color: 0x261d24,
        emissive: 0x3b2452,
        emissiveIntensity: 0.7,
        roughness: 0.85,
      }),
    );
    brazierEmbers.position.set(0, 8.85, 0);
    group.add(brazierEmbers);

    brazierOrb = new THREE.Mesh(
      hlAssets.brazierOrbGeo,
      new THREE.MeshBasicMaterial({ color: 0x5c4f82 }),
    );
    brazierOrb.position.set(0, 9.45, 0);
    group.add(brazierOrb);

    brazierWorldTarget = new THREE.Object3D();
    brazierWorldTarget.position.set(0, 9.45, 0);
    group.add(brazierWorldTarget);
  }

  let brazierFlame: THREE.Mesh | null = null;
  if (!withLighthouse) {
    // Living flame spire above signal brazier
    brazierFlame = new THREE.Mesh(
      getSharedGeo('hl_brazier_flame', () => new THREE.ConeGeometry(0.62, 1.55, 8)),
      new THREE.MeshBasicMaterial({
        color: 0x6f60a0,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    brazierFlame.position.set(0, 9.85, 0);
    group.add(brazierFlame);
  }

  const dynamicHlSet = new Set<THREE.Object3D>();
  dynamicHlSet.add(beaconGroup);
  if (lighthouseBeamMesh) dynamicHlSet.add(lighthouseBeamMesh);
  if (brazierOrb) dynamicHlSet.add(brazierOrb);
  if (brazierFlame) dynamicHlSet.add(brazierFlame);
  freezeStaticHierarchy(group, dynamicHlSet);

  return {
    group,
    beaconGroup,
    beaconWorldTarget,
    brazierWorldTarget,
    setBeamVisible(visible: boolean) {
      if (lighthouseBeamMesh) {
        lighthouseBeamMesh.visible = visible;
      }
    },
    setBrazierLit(lit: boolean) {
      brazierLit = lit;
      if (brazierOrb) {
        const mat = brazierOrb.material as THREE.MeshBasicMaterial;
        mat.color.setHex(lit ? 0xffcb68 : 0x5c4f82);
      }
      if (brazierFlame) {
        const fmat = brazierFlame.material as THREE.MeshBasicMaterial;
        fmat.color.setHex(lit ? 0xffae44 : 0x6f60a0);
        fmat.opacity = lit ? 0.88 : 0.32;
      }
      if (brazierEmbers) {
        const em = brazierEmbers.material as THREE.MeshStandardMaterial;
        em.emissive.setHex(lit ? 0xff6a24 : 0x3b2452);
        em.emissiveIntensity = lit ? 1.85 : 0.7;
      }
    },
    update(time: number) {
      if (withLighthouse) {
        beaconGroup.rotation.y = time * 0.42;
      } else if (brazierOrb) {
        brazierOrb.rotation.y = time * (brazierLit ? 2.1 : 0.45);
        const pulse = brazierLit ? 1.25 + Math.sin(time * 7.2) * 0.22 : 0.72 + Math.sin(time * 2.1) * 0.08;
        brazierOrb.scale.setScalar(pulse);
        if (brazierFlame) {
          const sy = brazierLit ? 1.35 + Math.sin(time * 9.5) * 0.28 : 0.45 + Math.sin(time * 3.1) * 0.08;
          brazierFlame.scale.set(brazierLit ? 1.15 : 0.65, sy, brazierLit ? 1.15 : 0.65);
          brazierFlame.rotation.z = Math.sin(time * 6.4) * (brazierLit ? 0.14 : 0.04);
        }
      }
    },
  };
}

export interface BiomeThemeSpec {
  zenith: [number, number, number];
  midSky: [number, number, number];
  horizon: [number, number, number];
  sunColor: [number, number, number];
  mistColor: [number, number, number];
  farRidgeColor: number;
  nearRidgeColor: number;
  cloudColor: number;
  mistRingColor: number;
}

export interface ParallaxEnvironment {
  group: THREE.Group;
  setBiomeTheme: (theme: BiomeThemeSpec) => void;
  update: (time: number, camX: number, camZ: number) => void;
}

function buildSerratedRidgeGeometry(
  radius: number,
  segments: number,
  baseY: number,
  amp1: number,
  amp2: number,
  seed: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  for (let i = 0; i < segments; i += 1) {
    const a0 = (i / segments) * Math.PI * 2;
    const a1 = ((i + 1) / segments) * Math.PI * 2;

    const h0 =
      baseY +
      Math.max(
        1.2,
        Math.sin(a0 * 5 + seed) * amp1 +
          Math.cos(a0 * 11 - seed * 1.4) * amp2 +
          Math.sin(a0 * 19 + seed * 0.5) * (amp2 * 0.45) +
          amp1,
      );
    const h1 =
      baseY +
      Math.max(
        1.2,
        Math.sin(a1 * 5 + seed) * amp1 +
          Math.cos(a1 * 11 - seed * 1.4) * amp2 +
          Math.sin(a1 * 19 + seed * 0.5) * (amp2 * 0.45) +
          amp1,
      );

    const x0 = Math.sin(a0) * radius;
    const z0 = Math.cos(a0) * radius;
    const x1 = Math.sin(a1) * radius;
    const z1 = Math.cos(a1) * radius;

    positions.push(x0, -4, z0, x1, -4, z1, x0, h0, z0);
    uvs.push(i / segments, 0, (i + 1) / segments, 0, i / segments, 1);
    positions.push(x1, -4, z1, x1, h1, z1, x0, h0, z0);
    uvs.push((i + 1) / segments, 0, (i + 1) / segments, 1, i / segments, 1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  return geo;
}

function createRidgeMaterial(baseHex: number, mistHex: number, opacity: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: true,
    side: THREE.DoubleSide,
    uniforms: {
      uBaseColor: { value: new THREE.Color(baseHex) },
      uMistColor: { value: new THREE.Color(mistHex) },
      uOpacity: { value: opacity },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uBaseColor;
      uniform vec3 uMistColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float baseHaze = 1.0 - smoothstep(0.05, 0.68, vUv.y);
        float crestRim = smoothstep(0.84, 1.0, vUv.y) * 0.16;
        vec3 col = mix(uBaseColor, uMistColor, baseHaze * 0.72) + uMistColor * crestRim;
        gl_FragColor = vec4(col, uOpacity);
      }
    `,
  });
}

export function buildTwilightParallaxEnvironment(): ParallaxEnvironment {
  const group = new THREE.Group();

  // Tier 1: Volumetric FBM Cloud + Sunset Scattering GLSL Sky Dome (zero rectangular cloud cards)
  const skyGeo = new THREE.SphereGeometry(SKY_DOME_RADIUS, 40, 24);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: { value: 0 },
      uSunDir: { value: new THREE.Vector3(-0.52, 0.13, -0.84).normalize() },
      uZenith: { value: new THREE.Vector3(0.02, 0.03, 0.088) },
      uMidSky: { value: new THREE.Vector3(0.082, 0.092, 0.245) },
      uHorizon: { value: new THREE.Vector3(0.32, 0.165, 0.255) },
      uSunColor: { value: new THREE.Vector3(0.96, 0.44, 0.17) },
      uMistColor: { value: new THREE.Vector3(0.12, 0.15, 0.29) },
      uCloudColor: { value: new THREE.Color(0x26294f) },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uZenith;
      uniform vec3 uMidSky;
      uniform vec3 uHorizon;
      uniform vec3 uSunColor;
      uniform vec3 uMistColor;
      uniform vec3 uCloudColor;
      varying vec3 vWorldDir;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
        for (int i = 0; i < 4; i++) {
          v += a * noise2D(p);
          p = rot * p * 2.05;
          a *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 dir = normalize(vWorldDir);
        float h = clamp(dir.y, -0.15, 1.0);

        vec3 col = mix(uHorizon, uMidSky, smoothstep(-0.04, 0.27, h));
        col = mix(col, uZenith, smoothstep(0.22, 0.80, h));

        float sunAmt = max(dot(dir, uSunDir), 0.0);
        if (sunAmt > 0.05) {
          col += uSunColor * pow(sunAmt, 5.5) * 0.62;
          if (sunAmt > 0.5) {
            col += mix(uSunColor, vec3(1.0, 0.88, 0.56), 0.65) * pow(sunAmt, 42.0) * 0.88;
            col += vec3(1.0, 0.94, 0.78) * smoothstep(0.9962, 0.9991, sunAmt);
          }
        }

        // Twinkling stars high in zenith dome
        if (h > 0.18) {
          float starCell = fract(sin(dot(floor(dir * 190.0), vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          if (starCell > 0.9945) {
            float starMask = smoothstep(0.9945, 0.9998, starCell) * smoothstep(0.18, 0.58, h);
            float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + starCell * 90.0);
            col += vec3(0.95, 0.91, 0.78) * starMask * twinkle * 0.85;
          }
        }

        // Volumetric drifting FBM twilight clouds projected on upper sky plane
        if (h > 0.015 && h < 0.74) {
          vec2 cloudUv = dir.xz / (h + 0.18) * 1.15 + vec2(uTime * 0.0085, uTime * 0.003);
          float c1 = fbm(cloudUv);
          float c2 = fbm(cloudUv * 2.1 - vec2(uTime * 0.006, 0.0));
          float density = smoothstep(0.46, 0.82, c1 * 0.72 + c2 * 0.28);
          float cloudBand = smoothstep(0.02, 0.14, h) * (1.0 - smoothstep(0.32, 0.74, h));
          density *= cloudBand;

          float sunRim = sunAmt * sunAmt * sunAmt;
          vec3 cloudShadow = mix(uCloudColor, uZenith, 0.35);
          vec3 cloudLit = mix(uHorizon, uSunColor, 0.65) * (0.65 + 0.85 * sunRim);
          float edgeLight = smoothstep(0.25, 0.78, 1.0 - c2) * (0.4 + 0.6 * sunRim);
          vec3 cloudCol = mix(cloudShadow, cloudLit, edgeLight);
          col = mix(col, cloudCol, density * 0.68);
        }

        // Subtle moonrise halo opposite the sunset sun
        vec3 moonDir = normalize(vec3(0.48, 0.34, 0.81));
        float moonAmt = max(dot(dir, moonDir), 0.0);
        if (moonAmt > 0.72) {
          float moonGlow = pow(moonAmt, 14.0) * 0.24;
          float moonDisc = smoothstep(0.9986, 0.9993, moonAmt);
          col += vec3(0.66, 0.80, 1.0) * (moonGlow + moonDisc * 0.65);
        }

        // Soft horizon atmospheric mist ribbon
        float mist = exp(-abs(h - 0.01) * 17.0);
        col = mix(col, uMistColor, mist * 0.46);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyDome);

  // Tier 2: Far atmospheric ridge silhouette with base-mist vertical gradient
  const farRidgeMat = createRidgeMaterial(0x161936, 0x1c2444, 0.84);
  const farRidge = new THREE.Mesh(
    buildSerratedRidgeGeometry(FAR_RIDGE_RADIUS, 128, 7.5, 14, 7.2, 1.1),
    farRidgeMat,
  );
  group.add(farRidge);

  // Tier 3: Closer dark obsidian coastal archipelago silhouette
  const nearRidgeMat = createRidgeMaterial(0x0b1024, 0x161d38, 0.94);
  const nearRidge = new THREE.Mesh(
    buildSerratedRidgeGeometry(NEAR_RIDGE_RADIUS, 144, 2.8, 9.2, 5.2, 3.7),
    nearRidgeMat,
  );
  group.add(nearRidge);

  // Vertically feathered atmospheric mist belt along horizon waterline (no hard cylinder rim)
  const mistRingMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: false,
    side: THREE.BackSide,
    uniforms: {
      uColor: { value: new THREE.Color(0x182040) },
      uOpacity: { value: 0.34 },
    },
    vertexShader: `
      varying float vUvY;
      void main() {
        vUvY = uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vUvY;
      void main() {
        float fade = smoothstep(0.0, 0.25, vUvY) * (1.0 - smoothstep(0.45, 1.0, vUvY));
        gl_FragColor = vec4(uColor, uOpacity * fade);
      }
    `,
  });
  const mistRing = new THREE.Mesh(
    new THREE.CylinderGeometry(MIST_RING_RADIUS, MIST_RING_RADIUS, 26, 56, 1, true),
    mistRingMat,
  );
  mistRing.position.y = 5;
  group.add(mistRing);

  let lastThemeRef: BiomeThemeSpec | null = null;
  let lastCamX = Number.NaN;
  let lastCamZ = Number.NaN;

  return {
    group,
    setBiomeTheme(theme: BiomeThemeSpec) {
      if (theme === lastThemeRef) return;
      lastThemeRef = theme;
      skyMat.uniforms.uZenith.value.set(...theme.zenith);
      skyMat.uniforms.uMidSky.value.set(...theme.midSky);
      skyMat.uniforms.uHorizon.value.set(...theme.horizon);
      skyMat.uniforms.uSunColor.value.set(...theme.sunColor);
      skyMat.uniforms.uMistColor.value.set(...theme.mistColor);
      skyMat.uniforms.uCloudColor.value.setHex(theme.cloudColor);
      farRidgeMat.uniforms.uBaseColor.value.setHex(theme.farRidgeColor);
      farRidgeMat.uniforms.uMistColor.value.setRGB(...theme.mistColor);
      nearRidgeMat.uniforms.uBaseColor.value.setHex(theme.nearRidgeColor);
      nearRidgeMat.uniforms.uMistColor.value.setRGB(...theme.mistColor);
      mistRingMat.uniforms.uColor.value.setHex(theme.mistRingColor);
    },
    update(time: number, camX: number, camZ: number) {
      skyMat.uniforms.uTime.value = time;
      if (camX !== lastCamX || camZ !== lastCamZ) {
        lastCamX = camX;
        lastCamZ = camZ;
        skyDome.position.set(camX, 0, camZ);
        farRidge.position.set(camX * 0.85, 0, camZ * 0.85);
        nearRidge.position.set(camX * 0.68, 0, camZ * 0.68);
        mistRing.position.set(camX * 0.72, 4, camZ * 0.72);
      }
    },
  };
}

export type FloatingPropKind = 'repair' | 'powder' | 'gold' | 'barrel' | 'bottle';

export interface BuiltFloatingProp {
  group: THREE.Group;
  beaconWorldTarget: THREE.Object3D;
  glowInner: string;
  glowOuter: string;
  update: (time: number) => void;
}

interface SharedFloatingPropAssets {
  shadowGeo: THREE.PlaneGeometry;
  shadowMat: THREE.MeshBasicMaterial;
  ironMat: THREE.MeshStandardMaterial;
  brassMat: THREE.MeshStandardMaterial;
  bottleGlassMat: THREE.MeshPhysicalMaterial;
  bottleScrollMat: THREE.MeshBasicMaterial;
  bottleCorkMat: THREE.MeshStandardMaterial;
  bottleBodyGeo: THREE.LatheGeometry;
  bottleNeckGeo: THREE.CylinderGeometry;
  bottleScrollGeo: THREE.CylinderGeometry;
  bottleCorkGeo: THREE.CylinderGeometry;
  barrelGeo: THREE.BufferGeometry;
  barrelMat: THREE.MeshStandardMaterial;
  barrelHoopGeos: THREE.TorusGeometry[];
  barrelHazardMat: THREE.MeshBasicMaterial;
  barrelFuseGeo: THREE.OctahedronGeometry;
  barrelFuseMat: THREE.MeshBasicMaterial;
  crateGeo: THREE.BoxGeometry;
  crateCapGeo: THREE.BoxGeometry;
  crateGemGeo: THREE.OctahedronGeometry;
  crateMats: Record<'repair' | 'powder' | 'gold', THREE.MeshStandardMaterial>;
  crateGemMats: Record<'repair' | 'powder' | 'gold', THREE.MeshBasicMaterial>;
}

let cachedFloatingPropAssets: SharedFloatingPropAssets | null = null;
function getSharedFloatingPropAssets(): SharedFloatingPropAssets {
  if (cachedFloatingPropAssets) return cachedFloatingPropAssets;
  const oakDetail = createOakDetailMaps();
  const metalRough = createBrushedMetalRoughnessMap();
  cachedFloatingPropAssets = markSharedAssets({
    shadowGeo: new THREE.PlaneGeometry(3.4, 3.4),
    shadowMat: new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
    ironMat: new THREE.MeshStandardMaterial({
      color: 0x262c38,
      roughnessMap: metalRough,
      roughness: 0.44,
      metalness: 0.82,
    }),
    brassMat: new THREE.MeshStandardMaterial({
      color: 0xe6b85c,
      roughnessMap: metalRough,
      roughness: 0.28,
      metalness: 0.84,
    }),
    bottleGlassMat: new THREE.MeshPhysicalMaterial({
      color: 0x3ad4b4,
      emissive: 0x16806e,
      emissiveIntensity: 0.65,
      roughness: 0.14,
      metalness: 0.08,
      transparent: true,
      opacity: 0.82,
    }),
    bottleScrollMat: new THREE.MeshBasicMaterial({ color: 0xffe4a0 }),
    bottleCorkMat: new THREE.MeshStandardMaterial({ color: 0xa4713e, roughness: 0.85 }),
    bottleBodyGeo: (() => {
      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.45, 0.04),
        new THREE.Vector2(0.46, 0.92),
        new THREE.Vector2(0.32, 1.24),
        new THREE.Vector2(0.16, 1.48),
        new THREE.Vector2(0.16, 1.84),
        new THREE.Vector2(0.21, 1.89),
        new THREE.Vector2(0.15, 1.94),
      ];
      return new THREE.LatheGeometry(pts, 12);
    })(),
    bottleNeckGeo: new THREE.CylinderGeometry(0.19, 0.19, 0.14, 10),
    bottleScrollGeo: new THREE.CylinderGeometry(0.16, 0.16, 0.85, 8),
    bottleCorkGeo: new THREE.CylinderGeometry(0.14, 0.12, 0.24, 8),
    barrelGeo: createCooperedBarrelGeometry(0.95, 2.05),
    barrelMat: new THREE.MeshStandardMaterial({
      map: createCrateDetailTexture('#6c271d', '#2b1815'),
      bumpMap: oakDetail.bumpMap,
      bumpScale: 0.04,
      roughness: 0.66,
      emissive: 0x260805,
      emissiveIntensity: 0.25,
    }),
    barrelHoopGeos: [
      markSharedAsset(new THREE.TorusGeometry(0.87, 0.055, 6, 16)),
      markSharedAsset(new THREE.TorusGeometry(0.99, 0.055, 6, 16)),
      markSharedAsset(new THREE.TorusGeometry(0.87, 0.055, 6, 16)),
    ],
    barrelHazardMat: new THREE.MeshBasicMaterial({ color: 0xff4936 }),
    barrelFuseGeo: new THREE.OctahedronGeometry(0.3, 0),
    barrelFuseMat: new THREE.MeshBasicMaterial({ color: 0xffb84d }),
    crateGeo: new THREE.BoxGeometry(1.52, 1.16, 1.52),
    crateCapGeo: new THREE.BoxGeometry(1.62, 0.14, 1.62),
    crateGemGeo: new THREE.OctahedronGeometry(0.38, 0),
    crateMats: {
      repair: markSharedAsset(
        new THREE.MeshStandardMaterial({
          map: createCrateDetailTexture('#3c5c43', '#243428'),
          bumpMap: oakDetail.bumpMap,
          bumpScale: 0.04,
          roughness: 0.68,
        }),
      ),
      powder: markSharedAsset(
        new THREE.MeshStandardMaterial({
          map: createCrateDetailTexture('#344664', '#1d2738'),
          bumpMap: oakDetail.bumpMap,
          bumpScale: 0.04,
          roughness: 0.68,
        }),
      ),
      gold: markSharedAsset(
        new THREE.MeshStandardMaterial({
          map: createCrateDetailTexture('#6d4722', '#9a712c'),
          bumpMap: oakDetail.bumpMap,
          bumpScale: 0.04,
          roughness: 0.68,
        }),
      ),
    },
    crateGemMats: {
      repair: markSharedAsset(new THREE.MeshBasicMaterial({ color: 0x45e8a4 })),
      powder: markSharedAsset(new THREE.MeshBasicMaterial({ color: 0x7be0ff })),
      gold: markSharedAsset(new THREE.MeshBasicMaterial({ color: 0xffd257 })),
    },
  });
  return cachedFloatingPropAssets;
}

export function buildFloatingProp(kind: FloatingPropKind): BuiltFloatingProp {
  const assets = getSharedFloatingPropAssets();
  const group = new THREE.Group();
  const bodyGroup = new THREE.Group();
  group.add(bodyGroup);

  const shadow = new THREE.Mesh(assets.shadowGeo, assets.shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;
  group.add(shadow);

  let glowInner = 'rgba(255, 224, 130, 0.72)';
  let glowOuter = 'rgba(255, 165, 50, 0.22)';

  if (kind === 'bottle') {
    glowInner = 'rgba(92, 232, 216, 0.88)';
    glowOuter = 'rgba(255, 210, 125, 0.34)';

    const body = new THREE.Mesh(assets.bottleBodyGeo, assets.bottleGlassMat);
    body.position.y = 0.22;
    body.rotation.z = 0.34;
    bodyGroup.add(body);

    const waxCollar = new THREE.Mesh(assets.bottleNeckGeo, assets.barrelHazardMat);
    waxCollar.position.set(-0.62, 1.84, 0);
    waxCollar.rotation.z = 0.34;
    bodyGroup.add(waxCollar);

    const scroll = new THREE.Mesh(assets.bottleScrollGeo, assets.bottleScrollMat);
    scroll.position.set(-0.26, 0.88, 0);
    scroll.rotation.z = 0.34;
    bodyGroup.add(scroll);

    const cork = new THREE.Mesh(assets.bottleCorkGeo, assets.bottleCorkMat);
    cork.position.set(-0.66, 1.98, 0);
    cork.rotation.z = 0.34;
    bodyGroup.add(cork);
  } else if (kind === 'barrel') {
    glowInner = 'rgba(255, 118, 86, 0.78)';
    glowOuter = 'rgba(220, 44, 30, 0.24)';

    const barrel = new THREE.Mesh(assets.barrelGeo, assets.barrelMat);
    barrel.position.y = 0.72;
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    bodyGroup.add(barrel);

    // Three strapped iron & crimson hazard bands
    const hoopSpecs: Array<[number, boolean]> = [
      [0.24, false],
      [0.72, true],
      [1.22, false],
    ];
    for (let hi = 0; hi < hoopSpecs.length; hi += 1) {
      const [by, isHazard] = hoopSpecs[hi];
      const hoop = new THREE.Mesh(
        assets.barrelHoopGeos[hi],
        isHazard ? assets.barrelHazardMat : assets.ironMat,
      );
      hoop.rotation.x = Math.PI / 2;
      hoop.position.y = by;
      bodyGroup.add(hoop);
    }

    const fuseOrb = new THREE.Mesh(assets.barrelFuseGeo, assets.barrelFuseMat);
    fuseOrb.position.y = 1.92;
    bodyGroup.add(fuseOrb);
  } else {
    const colorMap: Record<'repair' | 'powder' | 'gold', { brass: boolean; inner: string; outer: string }> = {
      repair: {
        brass: false,
        inner: 'rgba(105, 255, 185, 0.78)',
        outer: 'rgba(42, 200, 132, 0.24)',
      },
      powder: {
        brass: false,
        inner: 'rgba(130, 232, 255, 0.82)',
        outer: 'rgba(65, 168, 255, 0.24)',
      },
      gold: {
        brass: true,
        inner: 'rgba(255, 224, 120, 0.85)',
        outer: 'rgba(255, 168, 46, 0.26)',
      },
    };
    const pal = colorMap[kind];
    glowInner = pal.inner;
    glowOuter = pal.outer;

    const crate = new THREE.Mesh(assets.crateGeo, assets.crateMats[kind]);
    crate.position.y = 0.65;
    crate.castShadow = true;
    crate.receiveShadow = true;
    bodyGroup.add(crate);

    const trimMat = pal.brass ? assets.brassMat : assets.ironMat;

    // Cross battens & corner brackets
    const cap = new THREE.Mesh(assets.crateCapGeo, trimMat);
    cap.position.y = 1.24;
    bodyGroup.add(cap);

    const cornerPosts = new THREE.Mesh(
      getSharedGeo('fp_crate_corners_merged', () => {
        const postGeo = new THREE.BoxGeometry(0.16, 1.18, 0.16);
        const parts: MergePartSpec[] = [];
        for (const sx of [-0.72, 0.72]) {
          for (const sz of [-0.72, 0.72]) {
            parts.push({ geo: postGeo, px: sx, py: 0.65, pz: sz });
          }
        }
        return mergeSharedPartGeometries('fp_crate_corners_raw', parts);
      }),
      trimMat,
    );
    bodyGroup.add(cornerPosts);

    const gem = new THREE.Mesh(assets.crateGemGeo, assets.crateGemMats[kind]);
    gem.position.y = 1.78;
    bodyGroup.add(gem);

    const cage = buildLanternCage(trimMat, 0.42, 0.68);
    cage.position.copy(gem.position);
    bodyGroup.add(cage);
  }

  const beaconWorldTarget = new THREE.Object3D();
  beaconWorldTarget.position.set(0, 1.8, 0);
  bodyGroup.add(beaconWorldTarget);

  freezeStaticObject(shadow);
  for (let ci = 0; ci < bodyGroup.children.length; ci += 1) {
    freezeStaticObject(bodyGroup.children[ci]);
  }

  return {
    group,
    beaconWorldTarget,
    glowInner,
    glowOuter,
    update(time: number) {
      bodyGroup.position.y = Math.sin(time * 2.8) * 0.24;
      bodyGroup.rotation.y = time * (kind === 'barrel' ? 0.55 : 0.95);
      bodyGroup.rotation.z = Math.sin(time * 2.2) * 0.1;
    },
  };
}

export interface BuiltWhirlpool {
  group: THREE.Group;
  update: (time: number) => void;
}

let sharedWhirlpoolMat: THREE.ShaderMaterial | null = null;
let sharedWhirlpoolMistMat: THREE.MeshBasicMaterial | null = null;
let sharedWhirlpoolFoamMat: THREE.MeshBasicMaterial | null = null;

function getSharedWhirlpoolMaterial(): THREE.ShaderMaterial {
  if (sharedWhirlpoolMat) return sharedWhirlpoolMat;
  sharedWhirlpoolMat = markSharedAsset(new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
    },
    vertexShader: `
      uniform float uTime;
      varying vec2 vLocalPos;
      varying float vRadial;
      void main() {
        vec3 pos = position;
        float r = clamp(length(pos.xy) * 0.0625, 0.0, 1.0);
        // Gentle funnel depression + rotating spiral surface ripple
        float ang = atan(pos.y, pos.x);
        float invR = 1.0 - r;
        float funnelDip = -1.95 * invR * invR;
        float ripple = sin(ang * 5.0 - uTime * 3.2 + invR * 9.0) * 0.14 * invR;
        pos.z += funnelDip + ripple;
        vLocalPos = pos.xy;
        vRadial = r;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vLocalPos;
      varying float vRadial;
      void main() {
        float r = clamp(vRadial, 0.0, 1.0);
        float ang = atan(vLocalPos.y, vLocalPos.x);
        // Spiral arms twisting toward the abyssal eye
        float twist = ang + 7.2 * pow(1.0 - r, 1.15) - uTime * 2.55;
        float spiralA = 0.5 + 0.5 * sin(twist * 4.0);
        float spiralB = 0.5 + 0.5 * sin(twist * 7.0 - uTime * 1.4);
        float foamArms = smoothstep(0.56, 0.96, spiralA * 0.65 + spiralB * 0.35);

        vec3 abyssCore = vec3(0.01, 0.03, 0.09);
        vec3 deepWater = vec3(0.06, 0.24, 0.50);
        vec3 glowCyan = vec3(0.48, 0.90, 1.0);
        vec3 foamWhite = vec3(0.94, 0.99, 1.0);

        vec3 col = mix(abyssCore, deepWater, smoothstep(0.05, 0.52, r));
        col = mix(col, glowCyan, foamArms * (0.55 + 0.42 * (1.0 - r)));
        float outerFoam = smoothstep(0.74, 0.91, r) * (1.0 - smoothstep(0.91, 1.0, r));
        float innerLip = smoothstep(0.08, 0.22, r) * (1.0 - smoothstep(0.22, 0.36, r));
        col = mix(col, foamWhite, clamp(outerFoam * 0.92 + innerLip * 0.78 * foamArms, 0.0, 1.0));

        float rimFade = 1.0 - smoothstep(0.86, 1.0, r);
        float coreDepth = smoothstep(0.015, 0.10, r);
        float alpha = clamp((0.52 + foamArms * 0.38 + outerFoam * 0.45) * rimFade * (0.65 + 0.35 * coreDepth), 0.0, 0.96);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  }));
  return sharedWhirlpoolMat;
}

export function buildWhirlpoolVortex(radius = 16): BuiltWhirlpool {
  const group = new THREE.Group();
  const funnelMat = getSharedWhirlpoolMaterial();

  const funnelGeo = getSharedGeo(`wp_funnel_${radius}`, () => new THREE.RingGeometry(0.45, radius, 44, 8));
  const funnelMesh = new THREE.Mesh(funnelGeo, funnelMat);
  funnelMesh.rotation.x = -Math.PI / 2;
  funnelMesh.position.y = 0.26;
  group.add(funnelMesh);

  if (!sharedWhirlpoolFoamMat) {
    sharedWhirlpoolFoamMat = markSharedAsset(new THREE.MeshBasicMaterial({
      color: 0xc8f4ff,
      transparent: true,
      opacity: 0.52,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
  }
  const outerFoamGeo = getSharedGeo(
    `wp_outer_foam_${radius}`,
    () => new THREE.RingGeometry(radius * 0.87, radius * 1.03, 44, 1, 0, Math.PI * 1.72),
  );
  const outerFoam = new THREE.Mesh(outerFoamGeo, sharedWhirlpoolFoamMat);
  outerFoam.rotation.x = -Math.PI / 2;
  outerFoam.position.y = 0.28;
  group.add(outerFoam);

  const innerEyeRing = new THREE.Mesh(
    getSharedGeo(`wp_eye_ring_${radius}`, () => new THREE.RingGeometry(radius * 0.16, radius * 0.24, 32, 1, 0, Math.PI * 1.5)),
    sharedWhirlpoolFoamMat,
  );
  innerEyeRing.rotation.x = -Math.PI / 2;
  innerEyeRing.position.y = 0.32;
  group.add(innerEyeRing);

  if (!sharedWhirlpoolMistMat) {
    sharedWhirlpoolMistMat = markSharedAsset(new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      color: 0x9adfff,
      transparent: true,
      opacity: 0.3,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }));
  }
  const mistDisc = new THREE.Mesh(
    getSharedGeo(`wp_mist_${radius}`, () => new THREE.PlaneGeometry(radius * 0.95, radius * 0.95)),
    sharedWhirlpoolMistMat,
  );
  mistDisc.rotation.x = -Math.PI / 2;
  mistDisc.position.y = 0.72;
  group.add(mistDisc);

  return {
    group,
    update(time: number) {
      funnelMat.uniforms.uTime.value = time;
      outerFoam.rotation.z = time * 1.15;
      innerEyeRing.rotation.z = time * 2.6;
      mistDisc.rotation.z = -time * 0.72;
      mistDisc.position.y = 0.72 + Math.sin(time * 2.1) * 0.12;
    },
  };
}

export interface BuiltRelicBuoy {
  group: THREE.Group;
  beaconWorldTarget: THREE.Object3D;
  update: (time: number) => void;
}

let cachedRelicBaseRingMat: THREE.MeshStandardMaterial | null = null;

export function buildRelicBuoy(): BuiltRelicBuoy {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const shadow = new THREE.Mesh(
    getSharedGeo('relic_shadow', () => new THREE.PlaneGeometry(4.4, 4.4)),
    getSharedFloatingPropAssets().shadowMat,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.07;
  freezeStaticObject(shadow);
  group.add(shadow);

  const brassMat = getSharedShipStaticMats().enemyBrassMat;
  if (!cachedRelicBaseRingMat) {
    const oakDetail = createOakDetailMaps();
    cachedRelicBaseRingMat = markSharedAsset(new THREE.MeshStandardMaterial({
      map: createCrateDetailTexture('#4a3424', '#1d1612'),
      bumpMap: oakDetail.bumpMap,
      bumpScale: 0.04,
      roughness: 0.65,
      metalness: 0.22,
    }));
  }

  const baseRing = new THREE.Mesh(
    getSharedGeo('relic_base_ring', () => new THREE.TorusGeometry(1.25, 0.24, 8, 18)),
    cachedRelicBaseRingMat,
  );
  baseRing.rotation.x = Math.PI / 2;
  baseRing.position.y = 0.35;
  baseRing.castShadow = true;
  freezeStaticObject(baseRing);
  body.add(baseRing);

  const pedestal = new THREE.Mesh(
    getSharedGeo('relic_pedestal_lathe', () => {
      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.76, 0),
        new THREE.Vector2(0.68, 0.32),
        new THREE.Vector2(0.46, 0.76),
        new THREE.Vector2(0.36, 1.55),
        new THREE.Vector2(0.56, 1.85),
        new THREE.Vector2(0.01, 1.9),
      ];
      return new THREE.LatheGeometry(pts, 10);
    }),
    brassMat,
  );
  pedestal.position.y = 0.22;
  pedestal.castShadow = true;
  freezeStaticObject(pedestal);
  body.add(pedestal);

  const orb = new THREE.Mesh(
    getSharedGeo('relic_orb', () => new THREE.OctahedronGeometry(0.54, 0)),
    getSharedBasicMat(0xffe082),
  );
  orb.position.y = 2.65;
  body.add(orb);

  const gimbalRing = new THREE.Mesh(
    getSharedGeo('relic_gimbal', () => new THREE.TorusGeometry(0.86, 0.048, 6, 20)),
    brassMat,
  );
  gimbalRing.position.copy(orb.position);
  body.add(gimbalRing);

  const cage = buildLanternCage(brassMat, 0.62, 0.96);
  cage.position.copy(orb.position);
  freezeStaticObject(cage);
  body.add(cage);

  const halo = new THREE.Mesh(
    getSharedGeo('relic_halo', () => new THREE.RingGeometry(1.75, 2.08, 28)),
    new THREE.MeshBasicMaterial({
      color: 0xffd27d,
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.14;
  group.add(halo);

  const beaconWorldTarget = new THREE.Object3D();
  beaconWorldTarget.position.set(0, 2.65, 0);
  freezeStaticObject(beaconWorldTarget);
  body.add(beaconWorldTarget);

  return {
    group,
    beaconWorldTarget,
    update(time: number) {
      body.position.y = Math.sin(time * 2.4) * 0.24;
      orb.rotation.y = time * 1.9;
      orb.scale.setScalar(1 + Math.sin(time * 5.2) * 0.14);
      gimbalRing.rotation.x = time * 1.1;
      gimbalRing.rotation.y = -time * 1.45;
      halo.rotation.z = time * 0.7;
    },
  };
}

export interface BuiltSecretProp {
  group: THREE.Group;
  beaconWorldTarget: THREE.Object3D;
  setHighlight?: (lit: boolean) => void;
  update: (time: number) => void;
}

export function buildSunkenBellBuoy(): BuiltSecretProp {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const shadow = new THREE.Mesh(
    getSharedGeo('bell_shadow', () => new THREE.PlaneGeometry(4.8, 4.8)),
    new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;
  group.add(shadow);

  const ring = new THREE.Mesh(
    getSharedGeo('bell_base_ring', () => new THREE.TorusGeometry(1.45, 0.22, 8, 18)),
    new THREE.MeshStandardMaterial({
      color: 0x2f5f64,
      roughnessMap: createBrushedMetalRoughnessMap(),
      roughness: 0.48,
      metalness: 0.55,
    }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.35;
  ring.castShadow = true;
  body.add(ring);

  // Bell-frame struts & crossbar yoke supporting the Lathe ship's bell
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x242a38, roughness: 0.45, metalness: 0.8 });
  const frameYoke = new THREE.Mesh(
    getSharedGeo('bell_frame_merged', () => {
      const legGeo = new THREE.CylinderGeometry(0.06, 0.09, 2.25, 6);
      const beamGeo = new THREE.BoxGeometry(1.78, 0.14, 0.18);
      return mergeSharedPartGeometries('bell_frame_raw', [
        { geo: legGeo, px: -0.78, py: 1.32, rz: -0.22 },
        { geo: legGeo, px: 0.78, py: 1.32, rz: 0.22 },
        { geo: beamGeo, py: 2.28 },
      ]);
    }),
    ironMat,
  );
  body.add(frameYoke);

  const bell = new THREE.Mesh(
    getSharedGeo('sunken_bell_lathe', () => {
      const pts: THREE.Vector2[] = [
        new THREE.Vector2(0.01, 0.72),
        new THREE.Vector2(0.32, 0.66),
        new THREE.Vector2(0.46, 0.32),
        new THREE.Vector2(0.62, -0.24),
        new THREE.Vector2(0.96, -0.68),
        new THREE.Vector2(0.84, -0.72),
        new THREE.Vector2(0.5, -0.28),
      ];
      return new THREE.LatheGeometry(pts, 14);
    }),
    new THREE.MeshStandardMaterial({
      color: 0xc29040,
      roughnessMap: createBrushedMetalRoughnessMap(),
      roughness: 0.32,
      metalness: 0.82,
      emissive: 0x1a1405,
      emissiveIntensity: 0.35,
    }),
  );
  bell.position.y = 1.46;
  bell.castShadow = true;
  body.add(bell);

  const clapper = new THREE.Mesh(
    getSharedGeo('sunken_bell_clapper', () => new THREE.SphereGeometry(0.16, 8, 6)),
    ironMat,
  );
  clapper.position.y = -0.64;
  bell.add(clapper);

  const crystalMat = new THREE.MeshBasicMaterial({ color: 0x6ce8d6 });
  const crystal = new THREE.Mesh(getSharedGeo('bell_crystal', () => new THREE.OctahedronGeometry(0.48, 0)), crystalMat);
  crystal.position.y = 2.65;
  body.add(crystal);

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x6ce8d6,
    transparent: true,
    opacity: 0.38,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(getSharedGeo('bell_halo', () => new THREE.RingGeometry(1.9, 2.25, 28)), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.14;
  group.add(halo);

  const beaconWorldTarget = new THREE.Object3D();
  beaconWorldTarget.position.set(0, 2.65, 0);
  body.add(beaconWorldTarget);

  let highlighted = false;
  return {
    group,
    beaconWorldTarget,
    setHighlight(lit: boolean) {
      highlighted = lit;
      crystalMat.color.setHex(lit ? 0xffe082 : 0x6ce8d6);
      haloMat.color.setHex(lit ? 0xffd27d : 0x6ce8d6);
      haloMat.opacity = lit ? 0.78 : 0.38;
    },
    update(time: number) {
      body.position.y = Math.sin(time * 2.3 + 0.8) * 0.22;
      bell.rotation.z = Math.sin(time * (highlighted ? 4.2 : 1.9)) * (highlighted ? 0.22 : 0.08);
      crystal.rotation.y = time * (highlighted ? 3.2 : 1.3);
      crystal.scale.setScalar((highlighted ? 1.32 : 1.0) + Math.sin(time * 5.0) * 0.1);
      halo.rotation.z = -time * 0.6;
    },
  };
}

export function buildSunkenHulk(): BuiltSecretProp {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const shadow = new THREE.Mesh(
    getSharedGeo('hulk_shadow', () => new THREE.PlaneGeometry(11.5, 11.5)),
    new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  group.add(shadow);

  const oakDetail = createOakDetailMaps();
  const woodMat = new THREE.MeshStandardMaterial({
    map: createEngravedOakTexture('#343c44'),
    bumpMap: oakDetail.bumpMap,
    bumpScale: 0.05,
    roughnessMap: oakDetail.roughnessMap,
    roughness: 0.78,
    metalness: 0.06,
  });

  // Sculpted listing wreck hull + merged timber ribs + crow's nest + snapped yardarm + tattered sail
  const wreckGroup = new THREE.Group();
  wreckGroup.rotation.set(-0.34, 0.22, 0.32);
  wreckGroup.position.set(0, 0.35, 0);
  body.add(wreckGroup);

  const hull = new THREE.Mesh(createSculptedHullGeometry(), woodMat);
  hull.scale.set(1.08, 1.05, 0.85);
  wreckGroup.add(hull);

  const hullRibs = new THREE.Mesh(
    getSharedGeo('hulk_ribs_merged', () => {
      const ribGeo = new THREE.TorusGeometry(1.38, 0.11, 6, 12, Math.PI);
      const parts: MergePartSpec[] = [];
      for (let r = -2; r <= 2; r += 1) {
        parts.push({ geo: ribGeo, py: 1.15, pz: r * 0.95, rz: Math.PI });
      }
      return mergeSharedPartGeometries('hulk_ribs_raw', parts);
    }),
    woodMat,
  );
  wreckGroup.add(hullRibs);

  const brokenMast = new THREE.Mesh(
    getSharedGeo('hulk_mast', () => new THREE.CylinderGeometry(0.2, 0.32, 6.4, 8)),
    woodMat,
  );
  brokenMast.position.set(0.2, 3.0, -0.4);
  brokenMast.rotation.set(0.18, 0, -0.25);
  wreckGroup.add(brokenMast);

  const crowsNest = new THREE.Mesh(
    getSharedGeo('hulk_crows_nest', () => new THREE.CylinderGeometry(0.66, 0.52, 0.56, 9)),
    woodMat,
  );
  crowsNest.position.set(0.88, 5.2, -0.92);
  crowsNest.rotation.set(0.18, 0, -0.25);
  wreckGroup.add(crowsNest);

  const brokenYard = new THREE.Mesh(
    getSharedGeo('hulk_yard', () => new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6)),
    woodMat,
  );
  brokenYard.position.set(0.8, 4.4, -0.6);
  brokenYard.rotation.set(0.2, 0.3, 1.15);
  wreckGroup.add(brokenYard);

  const tatteredSail = new THREE.Mesh(
    getSharedGeo('hulk_sail', () => new THREE.PlaneGeometry(2.6, 1.9, 4, 3)),
    new THREE.MeshStandardMaterial({
      map: createEngravedSailTexture(true),
      color: 0x526466,
      roughness: 0.9,
      side: THREE.DoubleSide,
    }),
  );
  tatteredSail.position.set(1.1, 3.5, -0.6);
  tatteredSail.rotation.set(0.2, 0.3, -0.35);
  wreckGroup.add(tatteredSail);

  enableShadows(wreckGroup, true, true);

  const lantern = new THREE.Mesh(
    getSharedGeo('hulk_lantern', () => new THREE.OctahedronGeometry(0.56, 0)),
    getSharedBasicMat(0x54f2a8),
  );
  lantern.position.set(1.35, 5.0, -1.1);
  body.add(lantern);

  const cage = buildLanternCage(
    new THREE.MeshStandardMaterial({ color: 0x2a3642, roughness: 0.45, metalness: 0.8 }),
    0.64,
    0.96,
  );
  cage.position.copy(lantern.position);
  body.add(cage);

  const beaconWorldTarget = new THREE.Object3D();
  beaconWorldTarget.position.copy(lantern.position);
  body.add(beaconWorldTarget);

  return {
    group,
    beaconWorldTarget,
    update(time: number) {
      body.position.y = Math.sin(time * 1.45) * 0.16;
      body.rotation.z = Math.sin(time * 1.1) * 0.04;
      lantern.rotation.y = time * 1.5;
      lantern.scale.setScalar(1 + Math.sin(time * 3.8) * 0.15);
    },
  };
}

export function buildStormConductorBuoy(): BuiltSecretProp {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const shadow = new THREE.Mesh(
    getSharedGeo('cond_shadow', () => new THREE.PlaneGeometry(4.6, 4.6)),
    new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;
  group.add(shadow);

  const metalRough = createBrushedMetalRoughnessMap();
  const base = new THREE.Mesh(
    getSharedGeo('cond_base', () => new THREE.CylinderGeometry(1.1, 1.45, 0.9, 10)),
    new THREE.MeshStandardMaterial({
      color: 0x25304a,
      roughnessMap: metalRough,
      roughness: 0.48,
      metalness: 0.52,
    }),
  );
  base.position.y = 0.45;
  base.castShadow = true;
  body.add(base);

  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xd98648,
    roughnessMap: metalRough,
    roughness: 0.28,
    metalness: 0.84,
    emissive: 0x241205,
    emissiveIntensity: 0.35,
  });
  const spire = new THREE.Mesh(
    getSharedGeo('cond_spire', () => new THREE.ConeGeometry(0.32, 3.3, 10)),
    copperMat,
  );
  spire.position.y = 2.25;
  spire.castShadow = true;
  body.add(spire);

  // Triple lightning-collector prongs around upper spire
  const prongs = new THREE.Mesh(
    getSharedGeo('cond_prongs_merged', () => {
      const prongGeo = new THREE.CylinderGeometry(0.035, 0.055, 1.1, 5);
      const parts: MergePartSpec[] = [];
      for (let p = 0; p < 3; p += 1) {
        const a = (p / 3) * Math.PI * 2;
        parts.push({
          geo: prongGeo,
          px: Math.cos(a) * 0.42,
          py: 3.15,
          pz: Math.sin(a) * 0.42,
          rx: Math.sin(a) * 0.36,
          rz: -Math.cos(a) * 0.36,
        });
      }
      return mergeSharedPartGeometries('cond_prongs_raw', parts);
    }),
    copperMat,
  );
  body.add(prongs);

  const coilMat = new THREE.MeshBasicMaterial({ color: 0x7be0ff });
  const coil = new THREE.Mesh(getSharedGeo('cond_coil', () => new THREE.TorusGeometry(0.85, 0.12, 8, 18)), coilMat);
  coil.rotation.x = Math.PI / 2;
  coil.position.y = 2.1;
  body.add(coil);

  const upperCoil = new THREE.Mesh(
    getSharedGeo('cond_coil_upper', () => new THREE.TorusGeometry(0.56, 0.075, 6, 16)),
    coilMat,
  );
  upperCoil.rotation.x = Math.PI / 2;
  upperCoil.position.y = 2.95;
  body.add(upperCoil);

  const tip = new THREE.Mesh(getSharedGeo('cond_tip', () => new THREE.OctahedronGeometry(0.46, 0)), coilMat);
  tip.position.y = 4.05;
  body.add(tip);

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x7be0ff,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(getSharedGeo('cond_halo', () => new THREE.RingGeometry(1.7, 2.05, 28)), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.14;
  group.add(halo);

  const beaconWorldTarget = new THREE.Object3D();
  beaconWorldTarget.position.set(0, 4.05, 0);
  body.add(beaconWorldTarget);

  let energized = false;
  return {
    group,
    beaconWorldTarget,
    setHighlight(active: boolean) {
      energized = active;
      haloMat.opacity = active ? 0.78 : 0.4;
      coilMat.color.setHex(active ? 0xc2f2ff : 0x7be0ff);
    },
    update(time: number) {
      body.position.y = Math.sin(time * 2.6 + 1.4) * 0.24;
      tip.rotation.y = time * (energized ? 3.8 : 1.7);
      coil.position.y = 2.05 + Math.sin(time * 4.5) * 0.22;
      upperCoil.position.y = 2.95 - Math.sin(time * 4.5) * 0.16;
      halo.rotation.z = time * (energized ? 1.6 : 0.65);
    },
  };
}

export function buildSunkenReefChest(): BuiltSecretProp {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const shadow = new THREE.Mesh(
    getSharedGeo('reef_chest_shadow', () => new THREE.PlaneGeometry(5.0, 5.0)),
    new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  group.add(shadow);

  const chestGroup = new THREE.Group();
  chestGroup.position.y = 0.65;
  chestGroup.rotation.set(0.12, 0.35, -0.14);
  body.add(chestGroup);

  const woodMat = new THREE.MeshStandardMaterial({
    map: createCrateDetailTexture('#663c1e', '#322014'),
    bumpMap: createOakDetailMaps().bumpMap,
    bumpScale: 0.04,
    roughness: 0.55,
    metalness: 0.25,
    emissive: 0x0b2c1d,
    emissiveIntensity: 0.4,
  });
  const chestBox = new THREE.Mesh(
    getSharedGeo('reef_chest_box', () => new THREE.BoxGeometry(2.1, 0.95, 1.45)),
    woodMat,
  );
  chestGroup.add(chestBox);

  // Sculpted arched barrel-vault chest lid
  const lid = new THREE.Mesh(
    getSharedGeo('reef_chest_lid', () => new THREE.CylinderGeometry(0.72, 0.72, 2.1, 12, 1, false, 0, Math.PI)),
    woodMat,
  );
  lid.rotation.z = Math.PI / 2;
  lid.position.y = 0.48;
  chestGroup.add(lid);

  const bandMat = new THREE.MeshStandardMaterial({
    color: 0xe2a84c,
    roughnessMap: createBrushedMetalRoughnessMap(),
    roughness: 0.26,
    metalness: 0.84,
  });
  const chestBands = new THREE.Mesh(
    getSharedGeo('reef_chest_bands_merged', () => {
      const strapGeo = new THREE.BoxGeometry(0.16, 1.05, 1.52);
      const archGeo = new THREE.TorusGeometry(0.74, 0.055, 5, 12, Math.PI);
      const lockGeo = new THREE.BoxGeometry(0.32, 0.38, 0.1);
      return mergeSharedPartGeometries('reef_chest_bands_raw', [
        { geo: strapGeo, px: -0.72 },
        { geo: strapGeo, px: 0.72 },
        { geo: archGeo, px: -0.72, py: 0.48, ry: Math.PI / 2 },
        { geo: archGeo, px: 0.72, py: 0.48, ry: Math.PI / 2 },
        { geo: lockGeo, py: 0.35, pz: 0.74 },
      ]);
    }),
    bandMat,
  );
  chestGroup.add(chestBands);
  enableShadows(chestGroup, true, true);

  const gemMat = new THREE.MeshBasicMaterial({ color: 0x3ef09c });
  const gem = new THREE.Mesh(getSharedGeo('reef_chest_gem', () => new THREE.OctahedronGeometry(0.54, 0)), gemMat);
  gem.position.y = 2.45;
  body.add(gem);

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0x3ef09c,
    transparent: true,
    opacity: 0.46,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(getSharedGeo('reef_chest_halo', () => new THREE.RingGeometry(1.9, 2.35, 28)), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.14;
  group.add(halo);

  const beaconWorldTarget = new THREE.Object3D();
  beaconWorldTarget.position.set(0, 2.45, 0);
  body.add(beaconWorldTarget);

  let latched = false;
  return {
    group,
    beaconWorldTarget,
    setHighlight(active: boolean) {
      latched = active;
      gemMat.color.setHex(active ? 0xffe082 : 0x3ef09c);
      haloMat.color.setHex(active ? 0xffd27d : 0x3ef09c);
      haloMat.opacity = active ? 0.85 : 0.46;
    },
    update(time: number) {
      body.position.y = Math.sin(time * 2.2) * 0.26 + (latched ? 0.45 : 0);
      gem.rotation.y = time * (latched ? 4.2 : 1.7);
      gem.scale.setScalar((latched ? 1.35 : 1.0) + Math.sin(time * 4.8) * 0.12);
      halo.rotation.z = time * (latched ? 1.8 : 0.65);
    },
  };
}

export function buildShadowStraitBuoy(): BuiltSecretProp {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const shadow = new THREE.Mesh(
    getSharedGeo('shadow_buoy_shadow', () => new THREE.PlaneGeometry(4.2, 4.2)),
    new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.6,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.05;
  group.add(shadow);

  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1d2336,
    roughnessMap: createBrushedMetalRoughnessMap(),
    roughness: 0.55,
    metalness: 0.55,
  });

  const floatBase = new THREE.Mesh(
    getSharedGeo('shadow_buoy_base', () => new THREE.CylinderGeometry(0.9, 1.15, 0.75, 10)),
    ironMat,
  );
  floatBase.position.y = 0.38;
  floatBase.castShadow = true;
  body.add(floatBase);

  const fenders = new THREE.Mesh(
    getSharedGeo('shadow_buoy_fenders_merged', () => {
      const finGeo = new THREE.BoxGeometry(0.14, 0.72, 0.42);
      const parts: MergePartSpec[] = [];
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2;
        parts.push({ geo: finGeo, px: Math.cos(a) * 1.14, py: 0.44, pz: Math.sin(a) * 1.14, ry: -a });
      }
      return mergeSharedPartGeometries('shadow_buoy_fenders_raw', parts);
    }),
    ironMat,
  );
  body.add(fenders);

  const mast = new THREE.Mesh(
    getSharedGeo('shadow_buoy_mast', () => new THREE.CylinderGeometry(0.14, 0.22, 2.75, 8)),
    new THREE.MeshStandardMaterial({ color: 0x2f384e, roughness: 0.6, metalness: 0.45 }),
  );
  mast.position.y = 1.75;
  mast.castShadow = true;
  body.add(mast);

  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xff684c });
  const lantern = new THREE.Mesh(getSharedGeo('shadow_buoy_lantern', () => new THREE.OctahedronGeometry(0.52, 0)), lanternMat);
  lantern.position.y = 3.45;
  body.add(lantern);

  const cage = buildLanternCage(ironMat, 0.58, 0.88);
  cage.position.copy(lantern.position);
  body.add(cage);

  const haloMat = new THREE.MeshBasicMaterial({
    color: 0xff684c,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(getSharedGeo('shadow_buoy_halo', () => new THREE.RingGeometry(1.55, 1.9, 26)), haloMat);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = 0.14;
  group.add(halo);

  const beaconWorldTarget = new THREE.Object3D();
  beaconWorldTarget.position.set(0, 3.45, 0);
  body.add(beaconWorldTarget);

  let veiled = false;
  return {
    group,
    beaconWorldTarget,
    setHighlight(active: boolean) {
      veiled = active;
      lanternMat.color.setHex(active ? 0x5ce8d8 : 0xff684c);
      haloMat.color.setHex(active ? 0x5ce8d8 : 0xff684c);
      haloMat.opacity = active ? 0.8 : 0.42;
    },
    update(time: number) {
      body.position.y = Math.sin(time * 2.5 + 0.5) * 0.2;
      body.rotation.z = Math.sin(time * 1.8) * 0.06;
      lantern.rotation.y = time * (veiled ? 3.0 : 1.2);
      halo.rotation.z = -time * (veiled ? 1.4 : 0.55);
    },
  };
}

export function buildStormRiftPillar(): BuiltSecretProp {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const vortexMat = new THREE.MeshBasicMaterial({
    color: 0x7be0ff,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const vortexCone = new THREE.Mesh(
    getSharedGeo('storm_rift_cone', () => new THREE.CylinderGeometry(2.6, 0.85, 8.5, 14, 1, true)),
    vortexMat,
  );
  vortexCone.position.y = 4.3;
  body.add(vortexCone);

  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffe082 });
  const core = new THREE.Mesh(getSharedGeo('storm_rift_core', () => new THREE.OctahedronGeometry(0.95, 0)), coreMat);
  core.position.y = 3.2;
  body.add(core);

  // Orbiting basalt obelisk shards + spiraling runic rings
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0x1d2842,
    roughness: 0.72,
    metalness: 0.24,
    emissive: 0x164268,
    emissiveIntensity: 0.45,
  });
  const shardOrbit = new THREE.Mesh(
    getSharedGeo('storm_rift_shards_merged', () => {
      const shardGeo = new THREE.OctahedronGeometry(0.45, 0);
      const parts: MergePartSpec[] = [];
      for (let i = 0; i < 4; i += 1) {
        const a = (i / 4) * Math.PI * 2;
        parts.push({
          geo: shardGeo,
          px: Math.cos(a) * 1.95,
          py: 2.3 + (i % 2) * 1.4,
          pz: Math.sin(a) * 1.95,
          sy: 2.1,
          rz: 0.18,
        });
      }
      return mergeSharedPartGeometries('storm_rift_shards_raw', parts);
    }),
    shardMat,
  );
  body.add(shardOrbit);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffe082,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const outerRing = new THREE.Mesh(getSharedGeo('storm_rift_ring', () => new THREE.RingGeometry(2.6, 3.1, 32)), ringMat);
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.2;
  group.add(outerRing);

  const beaconWorldTarget = new THREE.Object3D();
  beaconWorldTarget.position.set(0, 3.6, 0);
  body.add(beaconWorldTarget);

  let overdriveLit = false;
  return {
    group,
    beaconWorldTarget,
    setHighlight(active: boolean) {
      overdriveLit = active;
      vortexMat.opacity = active ? 0.62 : 0.34;
      vortexMat.color.setHex(active ? 0xffe082 : 0x7be0ff);
      ringMat.opacity = active ? 0.92 : 0.62;
    },
    update(time: number) {
      vortexCone.rotation.y = time * (overdriveLit ? 4.4 : 2.1);
      shardOrbit.rotation.y = -time * (overdriveLit ? 2.4 : 1.05);
      core.rotation.y = -time * 3.2;
      core.rotation.x = Math.sin(time * 2.5) * 0.4;
      core.position.y = 3.2 + Math.sin(time * 4.2) * 0.45;
      core.scale.setScalar((overdriveLit ? 1.38 : 1.0) + Math.sin(time * 7) * 0.14);
      outerRing.rotation.z = time * (overdriveLit ? 2.4 : 0.9);
    },
  };
}

export interface SeagullFlock {
  group: THREE.Group;
  update: (time: number, centerX: number, centerZ: number) => void;
  dispose: () => void;
}

export function buildSeagullFlock(count = 8): SeagullFlock {
  const group = new THREE.Group();

  const bodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, -0.44),
      new THREE.Vector2(0.075, -0.22),
      new THREE.Vector2(0.115, -0.02),
      new THREE.Vector2(0.095, 0.22),
      new THREE.Vector2(0.065, 0.36),
      new THREE.Vector2(0.01, 0.44),
    ],
    8,
  );
  bodyGeo.rotateX(Math.PI / 2);

  const beakGeo = new THREE.ConeGeometry(0.028, 0.16, 5);
  beakGeo.rotateX(-Math.PI / 2);
  beakGeo.translate(0, 0.01, -0.48);

  const tailGeo = new THREE.BoxGeometry(0.24, 0.025, 0.22);
  tailGeo.translate(0, 0.01, 0.44);

  // 2-joint articulated gull wing: inner wing [0..0.72] -> outer wing [0..0.68] for S-curve wingbeats
  const innerWingGeo = new THREE.BufferGeometry();
  const innerVerts = new Float32Array([
    0, 0.02, -0.14,
    0.72, 0.04, -0.06,
    0.72, 0.02, 0.15,
    0, 0.02, -0.14,
    0.72, 0.02, 0.15,
    0, 0, 0.18,
  ]);
  innerWingGeo.setAttribute('position', new THREE.BufferAttribute(innerVerts, 3));
  innerWingGeo.computeVertexNormals();

  const outerWingGeo = new THREE.BufferGeometry();
  const outerVerts = new Float32Array([
    0, 0.04, -0.06,
    0.42, 0.01, 0.06,
    0.38, 0.0, 0.18,
    0, 0.04, -0.06,
    0.38, 0.0, 0.18,
    0, 0.02, 0.15,
  ]);
  outerWingGeo.setAttribute('position', new THREE.BufferAttribute(outerVerts, 3));
  outerWingGeo.computeVertexNormals();

  const tipGeo = new THREE.BufferGeometry();
  const tipVerts = new Float32Array([
    0.36, 0.01, 0.05,
    0.7, -0.03, 0.19,
    0.62, -0.04, 0.28,
    0.36, 0.01, 0.05,
    0.62, -0.04, 0.28,
    0.34, 0.0, 0.18,
  ]);
  tipGeo.setAttribute('position', new THREE.BufferAttribute(tipVerts, 3));
  tipGeo.computeVertexNormals();

  const featherMat = new THREE.MeshBasicMaterial({
    color: 0xf4eadc,
    side: THREE.DoubleSide,
  });
  const tipMat = new THREE.MeshBasicMaterial({
    color: 0x2c3852,
    side: THREE.DoubleSide,
  });
  const beakMat = new THREE.MeshBasicMaterial({
    color: 0xf0ad42,
  });

  interface GullActor {
    root: THREE.Group;
    leftInner: THREE.Group;
    leftOuter: THREE.Group;
    rightInner: THREE.Group;
    rightOuter: THREE.Group;
    orbitRadius: number;
    orbitSpeed: number;
    baseAngle: number;
    altitude: number;
    flapSpeed: number;
    flapPhase: number;
    offsetX: number;
    offsetZ: number;
  }

  const gulls: GullActor[] = [];
  for (let i = 0; i < count; i += 1) {
    const root = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, featherMat);
    const beak = new THREE.Mesh(beakGeo, beakMat);
    const tail = new THREE.Mesh(tailGeo, featherMat);
    root.add(body, beak, tail);

    const rightInner = new THREE.Group();
    rightInner.add(new THREE.Mesh(innerWingGeo, featherMat));
    const rightOuter = new THREE.Group();
    rightOuter.position.set(0.72, 0.02, 0);
    rightOuter.add(new THREE.Mesh(outerWingGeo, featherMat));
    rightOuter.add(new THREE.Mesh(tipGeo, tipMat));
    rightInner.add(rightOuter);
    root.add(rightInner);

    const leftInner = new THREE.Group();
    const lInMesh = new THREE.Mesh(innerWingGeo, featherMat);
    lInMesh.scale.x = -1;
    leftInner.add(lInMesh);
    const leftOuter = new THREE.Group();
    leftOuter.position.set(-0.72, 0.02, 0);
    const lOutMesh = new THREE.Mesh(outerWingGeo, featherMat);
    lOutMesh.scale.x = -1;
    const lTipMesh = new THREE.Mesh(tipGeo, tipMat);
    lTipMesh.scale.x = -1;
    leftOuter.add(lOutMesh, lTipMesh);
    leftInner.add(leftOuter);
    root.add(leftInner);

    const scale = 0.85 + (i % 3) * 0.2;
    root.scale.setScalar(scale);
    group.add(root);

    gulls.push({
      root,
      leftInner,
      leftOuter,
      rightInner,
      rightOuter,
      orbitRadius: 24 + (i % 4) * 12,
      orbitSpeed: (i % 2 === 0 ? 1 : -1) * (0.14 + (i % 3) * 0.045),
      baseAngle: (i / count) * Math.PI * 2,
      altitude: 14.5 + (i % 4) * 3.1,
      flapSpeed: 5.4 + (i % 3) * 0.9,
      flapPhase: i * 1.37,
      offsetX: ((i % 3) - 1) * 16,
      offsetZ: (Math.floor(i / 3) - 1) * 18,
    });
  }

  return {
    group,
    update(time: number, centerX: number, centerZ: number) {
      for (const g of gulls) {
        const theta = g.baseAngle + time * g.orbitSpeed;
        const r = g.orbitRadius + Math.sin(time * 0.4 + g.flapPhase) * 4.5;
        const gx = centerX + g.offsetX + Math.cos(theta) * r;
        const gz = centerZ + g.offsetZ + Math.sin(theta) * r;
        const gy = g.altitude + Math.sin(time * 0.85 + g.flapPhase) * 1.4;

        g.root.position.set(gx, gy, gz);
        // Face tangent of circular orbit
        const tangentYaw = Math.atan2(
          -Math.sin(theta) * g.orbitSpeed,
          Math.cos(theta) * g.orbitSpeed,
        );
        g.root.rotation.set(0, -tangentYaw, g.orbitSpeed > 0 ? -0.22 : 0.22);

        // Alternate 2-joint S-curve wingbeats with thermal glides
        const glideCycle = 0.5 + 0.5 * Math.sin(time * 0.9 + g.flapPhase);
        const flapAmp = 0.14 + glideCycle * 0.42;
        const innerFlap = Math.sin(time * g.flapSpeed + g.flapPhase) * flapAmp + 0.08;
        const outerFlap = Math.sin(time * g.flapSpeed + g.flapPhase - 0.72) * (flapAmp * 1.15) - 0.06;
        g.rightInner.rotation.z = innerFlap;
        g.rightOuter.rotation.z = outerFlap;
        g.leftInner.rotation.z = -innerFlap;
        g.leftOuter.rotation.z = -outerFlap;
      }
    },
    dispose() {
      bodyGeo.dispose();
      beakGeo.dispose();
      tailGeo.dispose();
      innerWingGeo.dispose();
      outerWingGeo.dispose();
      tipGeo.dispose();
      featherMat.dispose();
      tipMat.dispose();
      beakMat.dispose();
    },
  };
}

export interface DolphinPodGeometries {
  bodyGeo: THREE.BufferGeometry;
  bellyGeo: THREE.BufferGeometry;
  dorsalGeo: THREE.BufferGeometry;
  pectoralGeo: THREE.BufferGeometry;
  flukeGeo: THREE.BufferGeometry;
  eyeGeo: THREE.BufferGeometry;
  splashGeo: THREE.BufferGeometry;
}

export interface DolphinPod {
  group: THREE.Group;
  update: (
    time: number,
    shipX: number,
    shipZ: number,
    shipHeading: number,
    shipSpeed: number,
    sampleWaveY: (x: number, z: number) => number,
    visible: boolean,
  ) => void;
  dispose: () => void;
}

export function createDolphinGeometries(): DolphinPodGeometries {
  // Lathe along +Y then rotateX(-PI/2) so tapered rostrum (+Y) points along -Z (ship forward)
  const bodyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.015, -0.92),
      new THREE.Vector2(0.055, -0.78),
      new THREE.Vector2(0.115, -0.52),
      new THREE.Vector2(0.195, -0.22),
      new THREE.Vector2(0.245, 0.08),
      new THREE.Vector2(0.252, 0.34),
      new THREE.Vector2(0.215, 0.56),
      new THREE.Vector2(0.145, 0.72),
      new THREE.Vector2(0.068, 0.88),
      new THREE.Vector2(0.025, 1.04),
      new THREE.Vector2(0.008, 1.12),
    ],
    14,
  );
  bodyGeo.rotateX(-Math.PI / 2);
  bodyGeo.computeVertexNormals();

  const bellyGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.02, -0.55),
      new THREE.Vector2(0.15, -0.24),
      new THREE.Vector2(0.21, 0.14),
      new THREE.Vector2(0.19, 0.44),
      new THREE.Vector2(0.11, 0.66),
      new THREE.Vector2(0.02, 0.76),
    ],
    12,
  );
  bellyGeo.rotateX(-Math.PI / 2);
  bellyGeo.scale(0.84, 0.74, 0.96);
  bellyGeo.translate(0, -0.055, -0.04);
  bellyGeo.computeVertexNormals();

  // Falcate dorsal fin extruded with smooth bevels
  const dorsalShape = new THREE.Shape();
  dorsalShape.moveTo(0, 0);
  dorsalShape.quadraticCurveTo(0.12, 0.24, 0.28, 0.35);
  dorsalShape.quadraticCurveTo(0.22, 0.16, 0.32, 0);
  dorsalShape.closePath();
  const dorsalGeo = new THREE.ExtrudeGeometry(dorsalShape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.014,
    bevelSegments: 2,
    curveSegments: 8,
  });
  dorsalGeo.center();
  dorsalGeo.rotateY(Math.PI / 2);
  dorsalGeo.computeVertexNormals();

  // Hydrodynamic pectoral flipper
  const pecShape = new THREE.Shape();
  pecShape.moveTo(0, 0);
  pecShape.quadraticCurveTo(0.14, 0.04, 0.36, -0.14);
  pecShape.quadraticCurveTo(0.2, -0.18, 0.05, -0.11);
  pecShape.closePath();
  const pectoralGeo = new THREE.ExtrudeGeometry(pecShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 6,
  });
  pectoralGeo.rotateX(Math.PI / 2);
  pectoralGeo.computeVertexNormals();

  // Notched crescent tail fluke lying horizontally in XZ plane
  const flukeShape = new THREE.Shape();
  flukeShape.moveTo(0, 0);
  flukeShape.quadraticCurveTo(0.18, 0.05, 0.36, 0.22);
  flukeShape.quadraticCurveTo(0.17, 0.17, 0.04, 0.09);
  flukeShape.lineTo(0, 0.05);
  flukeShape.lineTo(-0.04, 0.09);
  flukeShape.quadraticCurveTo(-0.17, 0.17, -0.36, 0.22);
  flukeShape.quadraticCurveTo(-0.18, 0.05, 0, 0);
  flukeShape.closePath();
  const flukeGeo = new THREE.ExtrudeGeometry(flukeShape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
    curveSegments: 6,
  });
  flukeGeo.rotateX(Math.PI / 2);
  flukeGeo.computeVertexNormals();

  const eyeGeo = new THREE.SphereGeometry(0.026, 6, 6);
  const splashGeo = new THREE.RingGeometry(0.42, 0.88, 18);
  splashGeo.rotateX(-Math.PI / 2);

  return {
    bodyGeo,
    bellyGeo,
    dorsalGeo,
    pectoralGeo,
    flukeGeo,
    eyeGeo,
    splashGeo,
  };
}

export function buildDolphinPod(count = 4): DolphinPod {
  const group = new THREE.Group();
  const geos = createDolphinGeometries();

  const dorsalMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b5b7e,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 0.94,
    clearcoatRoughness: 0.07,
    emissive: 0x102540,
    emissiveIntensity: 0.24,
  });
  const bellyMat = new THREE.MeshPhysicalMaterial({
    color: 0xdcebf8,
    roughness: 0.16,
    metalness: 0.04,
    clearcoat: 0.86,
    clearcoatRoughness: 0.09,
    emissive: 0x1e2c3e,
    emissiveIntensity: 0.14,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x0b1018,
    roughness: 0.08,
    metalness: 0.25,
  });
  const splashMat = new THREE.MeshBasicMaterial({
    color: 0xd8f1ff,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });

  interface DolphinActor {
    root: THREE.Group;
    tailPivot: THREE.Group;
    splashMesh: THREE.Mesh;
    splashMatLocal: THREE.MeshBasicMaterial;
    latOffset: number;
    fwdOffset: number;
    cycleSpeed: number;
    phase: number;
    peakHeight: number;
    scale: number;
    bankSign: number;
  }

  const splashMats: THREE.MeshBasicMaterial[] = [];
  const actors: DolphinActor[] = [];
  const podPresets = [
    { lat: -7.2, fwd: 9.8, speed: 0.27, phase: 0.06, peak: 2.35, scale: 1.05, bank: 1 },
    { lat: 7.8, fwd: 8.6, speed: 0.25, phase: 0.31, peak: 2.15, scale: 0.96, bank: -1 },
    { lat: -9.6, fwd: 4.5, speed: 0.23, phase: 0.58, peak: 1.95, scale: 0.9, bank: 1 },
    { lat: 10.2, fwd: 12.2, speed: 0.29, phase: 0.81, peak: 2.45, scale: 1.1, bank: -1 },
  ];

  for (let i = 0; i < count; i += 1) {
    const preset = podPresets[i % podPresets.length];
    const root = new THREE.Group();

    const body = new THREE.Mesh(geos.bodyGeo, dorsalMat);
    const belly = new THREE.Mesh(geos.bellyGeo, bellyMat);
    const dorsal = new THREE.Mesh(geos.dorsalGeo, dorsalMat);
    dorsal.position.set(0, 0.24, 0.08);

    const pecR = new THREE.Mesh(geos.pectoralGeo, dorsalMat);
    pecR.position.set(0.17, -0.06, -0.22);
    pecR.rotation.set(0.18, -0.24, -0.38);

    const pecL = new THREE.Mesh(geos.pectoralGeo, dorsalMat);
    pecL.scale.x = -1;
    pecL.position.set(-0.17, -0.06, -0.22);
    pecL.rotation.set(0.18, 0.24, 0.38);

    const eyeR = new THREE.Mesh(geos.eyeGeo, eyeMat);
    eyeR.position.set(0.11, 0.03, -0.68);
    const eyeL = new THREE.Mesh(geos.eyeGeo, eyeMat);
    eyeL.position.set(-0.11, 0.03, -0.68);

    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.01, 0.86);
    const fluke = new THREE.Mesh(geos.flukeGeo, dorsalMat);
    tailPivot.add(fluke);

    root.add(body, belly, dorsal, pecR, pecL, eyeR, eyeL, tailPivot);
    root.scale.setScalar(preset.scale);
    group.add(root);

    const splashMatLocal = splashMat.clone();
    splashMats.push(splashMatLocal);
    const splashMesh = new THREE.Mesh(geos.splashGeo, splashMatLocal);
    splashMesh.visible = false;
    group.add(splashMesh);

    actors.push({
      root,
      tailPivot,
      splashMesh,
      splashMatLocal,
      latOffset: preset.lat,
      fwdOffset: preset.fwd,
      cycleSpeed: preset.speed,
      phase: preset.phase,
      peakHeight: preset.peak,
      scale: preset.scale,
      bankSign: preset.bank,
    });
  }

  return {
    group,
    update(time, shipX, shipZ, shipHeading, shipSpeed, sampleWaveY, visible) {
      group.visible = visible;
      if (!visible) return;

      const sinH = Math.sin(shipHeading);
      const cosH = Math.cos(shipHeading);
      // Forward vector of ship is (sinH, -cosH); Starboard right is (cosH, sinH)
      const speedNorm = Math.max(0.25, Math.min(1.25, shipSpeed / 10));

      for (let i = 0; i < actors.length; i += 1) {
        const a = actors[i];
        const cycle = (time * a.cycleSpeed * (0.75 + speedNorm * 0.45) + a.phase) % 1;
        const swayLat = Math.sin(time * 0.9 + a.phase * 6.283) * 1.15;
        const lat = a.latOffset + swayLat;
        const fwd = a.fwdOffset + Math.cos(cycle * Math.PI * 2) * 1.8;

        const wx = shipX + sinH * fwd + cosH * lat;
        const wz = shipZ - cosH * fwd + sinH * lat;
        const wy = sampleWaveY(wx, wz);

        let arcY = -0.65;
        let pitch = 0;
        let splashAlpha = 0;
        let splashScale = 1;

        if (cycle < 0.56) {
          // Above-water parabolic breach arc [0 .. 0.56]
          const u = cycle / 0.56;
          const leap = Math.sin(u * Math.PI);
          arcY = -0.25 + leap * (a.peakHeight * (0.68 + 0.32 * speedNorm));
          // Derivative of sin(u * PI) gives smooth nose-up launch -> crest level -> nose-down dive
          const dLeap = Math.cos(u * Math.PI);
          pitch = dLeap * 0.58;

          if (u < 0.24) {
            const su = u / 0.24;
            splashAlpha = (1 - su) * 0.72;
            splashScale = 0.7 + su * 1.65;
          } else if (u > 0.76) {
            const su = (u - 0.76) / 0.24;
            splashAlpha = (1 - su) * 0.76;
            splashScale = 0.8 + su * 1.75;
          }
        } else {
          // Subsurface glide [0.56 .. 1.0]
          const u = (cycle - 0.56) / 0.44;
          arcY = -0.25 - Math.sin(u * Math.PI) * 0.58;
          pitch = Math.cos(u * Math.PI) * -0.18;
        }

        const dolphinY = wy + arcY;
        const bank = Math.sin(time * 1.7 + a.phase * 8) * 0.24 * a.bankSign;
        const yawWiggle = Math.cos(time * 1.1 + a.phase * 5) * 0.09;

        a.root.position.set(wx, dolphinY, wz);
        a.root.rotation.order = 'YXZ';
        a.root.rotation.set(pitch, -shipHeading + yawWiggle, bank);
        a.tailPivot.rotation.x = Math.sin(time * 10.5 + a.phase * 12) * 0.34;

        if (splashAlpha > 0.02) {
          a.splashMesh.visible = true;
          a.splashMesh.position.set(wx, wy + 0.07, wz);
          a.splashMesh.scale.setScalar(splashScale * a.scale);
          a.splashMatLocal.opacity = splashAlpha;
        } else {
          a.splashMesh.visible = false;
        }
      }
    },
    dispose() {
      geos.bodyGeo.dispose();
      geos.bellyGeo.dispose();
      geos.dorsalGeo.dispose();
      geos.pectoralGeo.dispose();
      geos.flukeGeo.dispose();
      geos.eyeGeo.dispose();
      geos.splashGeo.dispose();
      dorsalMat.dispose();
      bellyMat.dispose();
      eyeMat.dispose();
      splashMat.dispose();
      for (const sm of splashMats) sm.dispose();
    },
  };
}

export interface BuiltSeaFortress {
  root: THREE.Group;
  visualBody: THREE.Group;
  turretGroup: THREE.Group;
  lanternWorldTarget: THREE.Object3D;
  setHitFlash: (amount: number) => void;
  setTelegraphFlash: (amount: number) => void;
  update: (time: number, targetX: number, targetZ: number) => void;
}

export function buildSeaFortress(): BuiltSeaFortress {
  const root = new THREE.Group();
  const visualBody = new THREE.Group();
  root.add(visualBody);

  const shadowDisc = new THREE.Mesh(
    getSharedGeo('fortress_shadow', () => new THREE.PlaneGeometry(18, 18)),
    getSharedFloatingPropAssets().shadowMat,
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.06;
  freezeStaticObject(shadowDisc);
  root.add(shadowDisc);

  const stoneDetails = createMasonryDetailMaps();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: createMasonryTexture(),
    color: 0xb88e96,
    bumpMap: stoneDetails.bumpMap,
    bumpScale: 0.06,
    roughness: 0.84,
    metalness: 0.14,
  });

  const cliffMat = getSharedHeadlandBiomeMats(false).cliffMat;
  const brassMat = getSharedShipStaticMats().enemyBrassMat;

  const shoal = new THREE.Mesh(
    getSharedGeo('fortress_shoal', () => new THREE.CylinderGeometry(6.8, 8.2, 1.35, 8)),
    cliffMat,
  );
  shoal.position.y = 0.4;
  shoal.castShadow = true;
  shoal.receiveShadow = true;
  freezeStaticObject(shoal);
  visualBody.add(shoal);

  // Wave-breaker stone piers jutting out from the shoal foundation
  const pierPart = getSharedGeo('fortress_pier_part', () => new THREE.BoxGeometry(1.9, 1.15, 2.8));
  const piersGeo = getSharedGeo('fortress_piers_merged', () => {
    const parts: MergePartSpec[] = [];
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      parts.push({
        geo: pierPart,
        px: Math.cos(a) * 7.6,
        py: 0.3,
        pz: Math.sin(a) * 7.6,
        ry: -a + Math.PI / 2,
      });
    }
    return mergeSharedPartGeometries('fortress_piers_raw', parts);
  });
  const piersMesh = new THREE.Mesh(piersGeo, cliffMat);
  piersMesh.castShadow = true;
  piersMesh.receiveShadow = true;
  freezeStaticObject(piersMesh);
  visualBody.add(piersMesh);

  const bastion = new THREE.Mesh(
    getSharedGeo('fortress_bastion', () => new THREE.CylinderGeometry(4.8, 5.8, 3.8, 8)),
    stoneMat,
  );
  bastion.position.y = 2.6;
  bastion.castShadow = true;
  bastion.receiveShadow = true;
  addInkEdges(bastion, 28, 0x0b0f1d, 0.45);
  freezeStaticObject(bastion);
  visualBody.add(bastion);

  // Octagonal stone cornice collar & 8 dark recessed casemate embrasures
  const cornice = new THREE.Mesh(
    getSharedGeo('fortress_cornice', () => new THREE.CylinderGeometry(5.15, 4.82, 0.42, 8)),
    stoneMat,
  );
  cornice.position.y = 4.38;
  cornice.castShadow = true;
  freezeStaticObject(cornice);
  visualBody.add(cornice);

  const darkIronMat = getSharedShipStaticMats().ironMat;
  const embrasurePart = getSharedGeo('fortress_embrasure_part', () => new THREE.BoxGeometry(0.92, 0.78, 0.38));
  const embrasuresGeo = getSharedGeo('fortress_embrasures_merged', () => {
    const parts: MergePartSpec[] = [];
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      parts.push({
        geo: embrasurePart,
        px: Math.cos(a) * 5.02,
        py: 2.75,
        pz: Math.sin(a) * 5.02,
        ry: -a + Math.PI / 2,
      });
    }
    return mergeSharedPartGeometries('fortress_embrasures_raw', parts);
  });
  const embrasuresMesh = new THREE.Mesh(embrasuresGeo, darkIronMat);
  freezeStaticObject(embrasuresMesh);
  visualBody.add(embrasuresMesh);

  const merlonGeo = getSharedGeo('fortress_merlon', () => new THREE.BoxGeometry(1.4, 0.72, 0.7));
  const merlonsGeo = getSharedGeo('fortress_merlons_merged', () => {
    const parts: MergePartSpec[] = [];
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      parts.push({
        geo: merlonGeo,
        px: Math.cos(a) * 4.65,
        py: 4.85,
        pz: Math.sin(a) * 4.65,
        ry: -a + Math.PI / 2,
      });
    }
    return mergeSharedPartGeometries('fortress_merlons_raw', parts);
  });
  const merlonsMesh = new THREE.Mesh(merlonsGeo, stoneMat);
  merlonsMesh.castShadow = true;
  freezeStaticObject(merlonsMesh);
  visualBody.add(merlonsMesh);

  const turretGroup = new THREE.Group();
  turretGroup.position.y = 4.65;
  visualBody.add(turretGroup);

  const turretRing = new THREE.Mesh(
    getSharedGeo('fortress_turret_ring', () => new THREE.CylinderGeometry(2.55, 2.85, 0.92, 12)),
    brassMat,
  );
  turretRing.castShadow = true;
  freezeStaticObject(turretRing);
  turretGroup.add(turretRing);

  const mantlet = new THREE.Mesh(
    getSharedGeo('fortress_mantlet', () => new THREE.BoxGeometry(2.65, 0.95, 0.55)),
    darkIronMat,
  );
  mantlet.position.set(0, 0.35, -1.55);
  mantlet.rotation.x = -0.22;
  mantlet.castShadow = true;
  freezeStaticObject(mantlet);
  turretGroup.add(mantlet);

  // Sculpted Lathe siege cannon barrels with cascabel & flared muzzle crown
  const barrelGeo = getSharedGeo('fortress_barrel_lathe', () => {
    const pts = [
      new THREE.Vector2(0.01, -1.95),
      new THREE.Vector2(0.24, -1.85),
      new THREE.Vector2(0.39, -1.45),
      new THREE.Vector2(0.34, -0.35),
      new THREE.Vector2(0.28, 1.45),
      new THREE.Vector2(0.34, 1.8),
      new THREE.Vector2(0.24, 1.92),
      new THREE.Vector2(0.01, 1.92),
    ];
    const g = new THREE.LatheGeometry(pts, 12);
    g.rotateX(-Math.PI / 2);
    return g;
  });
  for (const offset of [-0.78, 0.78]) {
    const barrel = new THREE.Mesh(barrelGeo, brassMat);
    barrel.position.set(offset, 0.32, -2.15);
    barrel.castShadow = true;
    freezeStaticObject(barrel);
    turretGroup.add(barrel);
  }

  const furnaceMat = new THREE.MeshBasicMaterial({ color: 0xff6232 });
  const furnaceOrb = new THREE.Mesh(
    getSharedGeo('fortress_furnace_orb', () => new THREE.OctahedronGeometry(0.72, 0)),
    furnaceMat,
  );
  furnaceOrb.position.set(0, 6.25, 0);
  visualBody.add(furnaceOrb);

  const furnaceCage = buildLanternCage(brassMat, 0.88, 1.42);
  furnaceCage.position.copy(furnaceOrb.position);
  freezeStaticObject(furnaceCage);
  visualBody.add(furnaceCage);

  const lanternWorldTarget = new THREE.Object3D();
  lanternWorldTarget.position.copy(furnaceOrb.position);
  freezeStaticObject(lanternWorldTarget);
  visualBody.add(lanternWorldTarget);

  let telegraphAmt = 0;
  return {
    root,
    visualBody,
    turretGroup,
    lanternWorldTarget,
    setHitFlash(amount: number) {
      stoneMat.emissive.setHex(amount > 0.02 ? 0xff9a52 : 0x000000);
      stoneMat.emissiveIntensity = amount > 0.02 ? amount * 0.95 : 0;
    },
    setTelegraphFlash(amount: number) {
      telegraphAmt = Math.max(0, Math.min(1, amount));
      furnaceMat.color.setHex(telegraphAmt > 0.15 ? 0xffd27d : 0xff6232);
    },
    update(time: number, targetX: number, targetZ: number) {
      const dx = targetX - root.position.x;
      const dz = targetZ - root.position.z;
      const desiredYaw = Math.atan2(dx, -dz);
      turretGroup.rotation.y += (desiredYaw - turretGroup.rotation.y) * 0.08;
      furnaceOrb.rotation.y = time * 1.4;
      furnaceOrb.scale.setScalar(1 + Math.sin(time * 5.2) * 0.14 + telegraphAmt * 0.38);
    },
  };
}

export interface BuiltKrakenBoss {
  root: THREE.Group;
  visualBody: THREE.Group;
  lanternWorldTarget: THREE.Object3D;
  setArmorBroken: (broken: boolean) => void;
  setHitFlash: (amount: number) => void;
  setTelegraphFlash: (amount: number) => void;
  update: (time: number) => void;
}

export function buildKrakenBoss(): BuiltKrakenBoss {
  const root = new THREE.Group();
  const visualBody = new THREE.Group();
  root.add(visualBody);

  const shadowDisc = new THREE.Mesh(
    getSharedGeo('kraken_boss_shadow', () => new THREE.PlaneGeometry(20, 20)),
    new THREE.MeshBasicMaterial({
      map: createSoftShadowTexture(),
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.08;
  root.add(shadowDisc);

  const bioMaps = createKrakenBioMaps();
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0x241938,
    normalMap: bioMaps.normalMap,
    normalScale: new THREE.Vector2(1.05, 1.05),
    roughnessMap: bioMaps.roughnessMap,
    roughness: 0.34,
    metalness: 0.18,
    clearcoat: 0.68,
    clearcoatRoughness: 0.24,
    sheen: 0.35,
    sheenColor: new THREE.Color(0x52c8e8),
    emissive: new THREE.Color(0x14082b),
    emissiveIntensity: 0.52,
  });

  const chitinMat = new THREE.MeshPhysicalMaterial({
    color: 0x453564,
    normalMap: bioMaps.normalMap,
    normalScale: new THREE.Vector2(0.8, 0.8),
    roughness: 0.28,
    metalness: 0.62,
    clearcoat: 0.5,
    emissive: new THREE.Color(0x284e78),
    emissiveIntensity: 0.45,
  });

  const suckerMat = new THREE.MeshStandardMaterial({
    color: 0x62f2ff,
    roughness: 0.24,
    emissive: new THREE.Color(0x1a9cb8),
    emissiveIntensity: 0.68,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffb84d });
  const pupilMat = getSharedBasicMat(0x090412);

  // Sculpted organic bulbous cephalopod mantle (LatheGeometry) + armored chitin crest ridge
  const mantleGeo = getSharedGeo('kraken_boss_mantle_lathe', () => {
    const pts: THREE.Vector2[] = [
      new THREE.Vector2(1.95, -0.4),
      new THREE.Vector2(2.38, 0.65),
      new THREE.Vector2(2.58, 2.05),
      new THREE.Vector2(2.18, 3.65),
      new THREE.Vector2(1.42, 5.15),
      new THREE.Vector2(0.62, 6.25),
      new THREE.Vector2(0.02, 6.85),
    ];
    return new THREE.LatheGeometry(pts, 16);
  });
  const mantle = new THREE.Mesh(mantleGeo, skinMat);
  mantle.position.y = 0.25;
  mantle.rotation.x = -0.18;
  mantle.castShadow = true;
  visualBody.add(mantle);

  const crestPlateGeo = getSharedGeo('kraken_boss_dorsal_crest', () => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(1.55, 1.35);
    s.lineTo(0.85, 3.45);
    s.lineTo(0, 4.4);
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    g.translate(0, 0, -0.12);
    g.rotateY(Math.PI / 2);
    return g;
  });
  const dorsalCrest = new THREE.Mesh(crestPlateGeo, chitinMat);
  dorsalCrest.position.set(0, 1.85, 0.9);
  dorsalCrest.castShadow = true;
  mantle.add(dorsalCrest);

  // Armored brow ridges + glowing iris & vertical slit pupils
  const browGeo = getSharedGeo('kraken_eye_brow', () => new THREE.BoxGeometry(0.92, 0.22, 0.56));
  const eyeGeo = getSharedGeo('kraken_eye_sphere', () => new THREE.SphereGeometry(0.36, 12, 10));
  const pupilGeo = getSharedGeo('kraken_eye_pupil', () => new THREE.BoxGeometry(0.11, 0.54, 0.14));
  for (const sx of [-0.94, 0.94]) {
    const brow = new THREE.Mesh(browGeo, chitinMat);
    brow.position.set(sx, 2.26, -1.78);
    brow.rotation.z = sx < 0 ? 0.28 : -0.28;
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(sx, 1.88, -1.78);
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(sx, 1.88, -2.1);
    visualBody.add(brow, eye, pupil);
  }

  // Custom GLSL Abyssal Runic Shield Ring ShaderMaterial
  const shieldUniforms = {
    uTime: { value: 0 },
    uBroken: { value: 0 },
    uTelegraph: { value: 0 },
  };
  const shieldRingMat = new THREE.ShaderMaterial({
    uniforms: shieldUniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uBroken;
      uniform float uTelegraph;
      varying vec2 vUv;
      void main() {
        vec2 c = vUv - 0.5;
        float r = length(c) * 2.0;
        float ang = atan(c.y, c.x);
        float band = smoothstep(0.06, 0.22, abs(sin(ang * 6.0 - uTime * (1.8 + uBroken * 2.4))));
        float ringRim = smoothstep(0.76, 0.88, r) * (1.0 - smoothstep(0.92, 1.0, r));
        float pulse = 0.68 + 0.32 * sin(uTime * (4.0 + uTelegraph * 6.0) + ang * 3.0);
        vec3 intactCol = mix(vec3(0.35, 0.92, 1.0), vec3(1.0, 0.32, 0.25), uTelegraph);
        vec3 col = mix(intactCol, vec3(1.0, 0.45, 0.28), uBroken);
        float alpha = ringRim * mix(0.45, 0.95, band) * pulse * mix(0.75, 0.36, uBroken);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const shieldRing = new THREE.Mesh(
    getSharedGeo('kraken_boss_shield', () => new THREE.RingGeometry(4.35, 5.25, 48)),
    shieldRingMat,
  );
  shieldRing.rotation.x = -Math.PI / 2;
  shieldRing.position.y = 0.25;
  visualBody.add(shieldRing);

  // 8 Three-Joint Articulated Tentacles (base -> mid -> tip with follow-through phase lag)
  const lowerGeo = getSharedGeo('kraken_tent_lower', () => new THREE.CylinderGeometry(0.48, 0.72, 3.1, 10));
  const midGeo = getSharedGeo('kraken_tent_mid', () => new THREE.CylinderGeometry(0.32, 0.48, 2.8, 9));
  const tipGeo = getSharedGeo('kraken_tent_tip', () => new THREE.ConeGeometry(0.32, 2.9, 8));
  const bossSuckerGeo = getSharedGeo('kraken_boss_sucker', () => new THREE.CylinderGeometry(0.16, 0.18, 0.08, 7));

  const tentacles: Array<{ base: THREE.Group; mid: THREE.Group; tip: THREE.Group }> = [];
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + 0.22;
    const base = new THREE.Group();
    base.position.set(Math.cos(a) * 3.25, 0.3, Math.sin(a) * 3.25);
    base.rotation.y = -a;

    const lower = new THREE.Mesh(lowerGeo, skinMat);
    lower.position.y = 1.45;
    lower.rotation.z = -0.22;
    lower.castShadow = true;
    base.add(lower);

    const mid = new THREE.Group();
    mid.position.set(0.32, 2.9, 0);
    const midMesh = new THREE.Mesh(midGeo, skinMat);
    midMesh.position.y = 1.3;
    midMesh.castShadow = true;
    mid.add(midMesh);

    for (let s = 0; s < 3; s += 1) {
      const sk = new THREE.Mesh(bossSuckerGeo, suckerMat);
      sk.position.set(-0.36 + s * 0.03, 0.45 + s * 0.78, (s % 2 === 0 ? 1 : -1) * 0.14);
      sk.rotation.z = Math.PI / 2;
      mid.add(sk);
    }

    const tip = new THREE.Group();
    tip.position.set(0, 2.65, 0);
    const tipMesh = new THREE.Mesh(tipGeo, chitinMat);
    tipMesh.position.y = 1.35;
    tipMesh.castShadow = true;
    tip.add(tipMesh);

    mid.add(tip);
    base.add(mid);
    visualBody.add(base);
    tentacles.push({ base, mid, tip });
  }

  const lanternWorldTarget = new THREE.Object3D();
  lanternWorldTarget.position.set(0, 3.8, 0);
  visualBody.add(lanternWorldTarget);

  let armorBroken = false;
  let telegraphAmt = 0;

  return {
    root,
    visualBody,
    lanternWorldTarget,
    setArmorBroken(broken: boolean) {
      armorBroken = broken;
      chitinMat.emissive.setHex(broken ? 0x8a2c1e : 0x284e78);
      shieldUniforms.uBroken.value = broken ? 1 : 0;
    },
    setHitFlash(amount: number) {
      skinMat.emissive.setHex(amount > 0.02 ? 0xff8a4c : 0x14082b);
      skinMat.emissiveIntensity = amount > 0.02 ? amount * 1.15 : 0.52;
    },
    setTelegraphFlash(amount: number) {
      telegraphAmt = Math.max(0, Math.min(1, amount));
      shieldUniforms.uTelegraph.value = telegraphAmt;
      eyeMat.color.setHex(telegraphAmt > 0.15 ? 0xff3b2e : 0xffb84d);
    },
    update(time: number) {
      shieldUniforms.uTime.value = time;
      mantle.position.y = 0.25 + Math.sin(time * 2.1) * 0.34;
      mantle.rotation.z = Math.sin(time * 1.4) * 0.06;
      shieldRing.rotation.z = time * (armorBroken ? 1.8 : 0.7);
      const speedMul = 2.5 + telegraphAmt * 2.4;
      const amp = 0.24 + telegraphAmt * 0.22;
      for (let i = 0; i < tentacles.length; i += 1) {
        const tg = tentacles[i];
        const phase = time * speedMul + i * 0.85;
        tg.base.rotation.z = Math.sin(phase) * amp;
        tg.base.rotation.x = Math.cos(phase * 0.78) * 0.16;
        tg.mid.rotation.z = 0.24 + Math.sin(phase - 0.85) * (amp * 1.25);
        tg.tip.rotation.z = 0.35 + Math.sin(phase - 1.7) * (amp * 1.5);
      }
    },
  };
}

export interface AtmosphericVfxSystem {
  group: THREE.Group;
  update: (
    time: number,
    playerX: number,
    playerZ: number,
    godRaysEnabled: boolean,
    motesCount: number,
    debrisVisible: boolean,
    windAngle?: number,
    windSpeed?: number,
  ) => void;
  dispose: () => void;
}

export function buildAtmosphericVfx(): AtmosphericVfxSystem {
  const group = new THREE.Group();

  // 1. Volumetric Golden-Twilight God Rays (feathered GLSL beam shader, zero hard edges)
  const rayGroup = new THREE.Group();
  const rayGeo = new THREE.PlaneGeometry(18, 88, 1, 1);
  const rayMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(0xffd288) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float xFade = pow(max(0.0, sin(vUv.x * 3.14159265)), 2.5);
        float yFade = smoothstep(0.0, 0.28, vUv.y) * smoothstep(1.0, 0.28, vUv.y);
        float shimmer = 0.85 + 0.15 * sin(uTime * 0.7 + vUv.x * 5.0);
        float alpha = 0.055 * xFade * yFade * shimmer;
        if (alpha <= 0.002) discard;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const rayConfigs = [
    { x: -38, y: 26, z: -72, rz: 0.34, ry: 0.22 },
    { x: 6, y: 30, z: -84, rz: 0.28, ry: -0.14 },
    { x: 46, y: 27, z: -68, rz: 0.38, ry: -0.28 },
  ];
  const rayMeshes: THREE.Mesh[] = [];
  for (const rc of rayConfigs) {
    const m = new THREE.Mesh(rayGeo, rayMat);
    m.position.set(rc.x, rc.y, rc.z);
    m.rotation.set(0.18, rc.ry, rc.rz);
    rayGroup.add(m);
    rayMeshes.push(m);
  }
  group.add(rayGroup);

  // 2. Instanced Drifting Twilight Dust Motes (240 cap, scaled dynamically by preset)
  const MAX_MOTES = 240;
  const moteGeo = new THREE.OctahedronGeometry(0.16, 0);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xffe4a8,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motesMesh = new THREE.InstancedMesh(moteGeo, moteMat, MAX_MOTES);
  motesMesh.frustumCulled = false;
  motesMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const moteSeeds = new Float32Array(MAX_MOTES * 4);
  for (let i = 0; i < MAX_MOTES; i += 1) {
    moteSeeds[i * 4 + 0] = (Math.random() - 0.5) * 200;
    moteSeeds[i * 4 + 1] = 2.2 + Math.random() * 21;
    moteSeeds[i * 4 + 2] = (Math.random() - 0.5) * 200;
    moteSeeds[i * 4 + 3] = Math.random() * Math.PI * 2;
  }
  group.add(motesMesh);

  // 3. Instanced Distant Perimeter Sea Stacks / Basalt Crags (single draw call, PBR cliff detail)
  const STACK_COUNT = 36;
  const stackGeo = new THREE.DodecahedronGeometry(4.2, 1);
  const sPos = stackGeo.attributes.position;
  for (let vi = 0; vi < sPos.count; vi += 1) {
    const vx = sPos.getX(vi);
    const vy = sPos.getY(vi);
    const vz = sPos.getZ(vi);
    const crag = 0.86 + 0.24 * Math.sin(vx * 0.9 + vz * 1.1) * Math.cos(vy * 0.7);
    const taper = vy > 0 ? Math.max(0.45, 1.0 - vy * 0.08) : 1.08;
    sPos.setXYZ(vi, vx * crag * taper, vy * (vy > 0 ? 1.24 : 0.85), vz * crag * taper);
  }
  stackGeo.computeVertexNormals();
  const cliffMaps = createCliffDetailMaps();
  const stackMat = new THREE.MeshStandardMaterial({
    map: createEngravedCliffTexture(),
    color: 0x3b486b,
    bumpMap: cliffMaps.bumpMap,
    bumpScale: 0.14,
    roughness: 0.9,
    metalness: 0.08,
  });
  const stacksMesh = new THREE.InstancedMesh(stackGeo, stackMat, STACK_COUNT);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < STACK_COUNT; i += 1) {
    const angle = (i / STACK_COUNT) * Math.PI * 2 + (i % 3) * 0.07;
    const dist = PERIMETER_STACK_MIN_RADIUS + (i % 5) * 18;
    const sx = Math.cos(angle) * dist;
    const sz = Math.sin(angle) * dist;
    const syScale = 1.25 + (i % 5) * 0.72;
    const sxScale = 0.92 + (i % 3) * 0.45;
    dummy.position.set(sx, syScale * 1.4, sz);
    dummy.rotation.set(0.08 * (i % 2), angle, 0.05 * ((i + 1) % 2));
    dummy.scale.set(sxScale, syScale, sxScale);
    dummy.updateMatrix();
    stacksMesh.setMatrixAt(i, dummy.matrix);
  }
  stacksMesh.instanceMatrix.needsUpdate = true;
  freezeStaticObject(stacksMesh);
  group.add(stacksMesh);

  // 4. Instanced 3D Wind-Streak Water Ribbons (64 cap) synced with global windAngle & windSpeed
  const MAX_WIND_RIBBONS = 64;
  const ribbonGeo = new THREE.PlaneGeometry(0.18, 5.2, 1, 1);
  ribbonGeo.rotateX(-Math.PI / 2);
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0x9ce2ff,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const ribbonsMesh = new THREE.InstancedMesh(ribbonGeo, ribbonMat, MAX_WIND_RIBBONS);
  ribbonsMesh.frustumCulled = false;
  ribbonsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const ribbonSeeds = new Float32Array(MAX_WIND_RIBBONS * 3);
  for (let i = 0; i < MAX_WIND_RIBBONS; i += 1) {
    ribbonSeeds[i * 3 + 0] = (Math.random() - 0.5) * 165;
    ribbonSeeds[i * 3 + 1] = (Math.random() - 0.5) * 165;
    ribbonSeeds[i * 3 + 2] = Math.random();
  }
  group.add(ribbonsMesh);

  return {
    group,
    update(
      time: number,
      playerX: number,
      playerZ: number,
      godRaysEnabled: boolean,
      motesCount: number,
      debrisVisible: boolean,
      windAngle = 0.65,
      windSpeed = 13.5,
    ) {
      rayGroup.visible = godRaysEnabled;
      if (godRaysEnabled) {
        rayMat.uniforms.uTime.value = time;
        rayGroup.position.set(playerX * 0.5, 0, playerZ * 0.5);
        for (let i = 0; i < rayMeshes.length; i += 1) {
          rayMeshes[i].rotation.z = rayConfigs[i].rz + Math.sin(time * 0.25 + i) * 0.04;
        }
      }

      const activeMotes = Math.max(0, Math.min(MAX_MOTES, motesCount));
      motesMesh.visible = activeMotes > 0;
      motesMesh.count = activeMotes;
      if (activeMotes > 0) {
        for (let i = 0; i < activeMotes; i += 1) {
          const sx = moteSeeds[i * 4 + 0];
          const sy = moteSeeds[i * 4 + 1];
          const sz = moteSeeds[i * 4 + 2];
          const phase = moteSeeds[i * 4 + 3];
          dummy.position.set(
            playerX + sx + Math.sin(time * 0.35 + phase) * 3.2,
            sy + Math.cos(time * 0.5 + phase) * 1.4,
            playerZ + sz + Math.cos(time * 0.32 + phase) * 3.2,
          );
          const sc = 0.55 + Math.sin(time * 1.6 + phase) * 0.3;
          dummy.scale.setScalar(sc);
          dummy.rotation.set(time * 0.4 + phase, time * 0.6, 0);
          dummy.updateMatrix();
          motesMesh.setMatrixAt(i, dummy.matrix);
        }
        motesMesh.instanceMatrix.clearUpdateRanges();
        if (activeMotes < MAX_MOTES) {
          motesMesh.instanceMatrix.addUpdateRange(0, activeMotes * 16);
        }
        motesMesh.instanceMatrix.needsUpdate = true;
      }

      stacksMesh.visible = debrisVisible;

      const wDirX = -Math.sin(windAngle);
      const wDirZ = Math.cos(windAngle);
      const speedNorm = Math.max(0.5, windSpeed / 12);
      const activeRibbons = debrisVisible ? MAX_WIND_RIBBONS : 24;
      ribbonsMesh.count = activeRibbons;
      for (let i = 0; i < activeRibbons; i += 1) {
        const bx = ribbonSeeds[i * 3 + 0];
        const bz = ribbonSeeds[i * 3 + 1];
        const phase = ribbonSeeds[i * 3 + 2];
        const cycle = (time * 0.28 * speedNorm + phase) % 1;
        const travel = (cycle - 0.5) * 44;
        dummy.position.set(playerX + bx + wDirX * travel, 1.35 + (i % 5) * 0.22, playerZ + bz + wDirZ * travel);
        dummy.rotation.set(0, -windAngle, 0);
        const fadeScale = Math.sin(cycle * Math.PI);
        dummy.scale.set(1, 1, (0.55 + speedNorm * 0.45) * Math.max(0.15, fadeScale));
        dummy.updateMatrix();
        ribbonsMesh.setMatrixAt(i, dummy.matrix);
      }
      ribbonsMesh.instanceMatrix.clearUpdateRanges();
      if (activeRibbons < MAX_WIND_RIBBONS) {
        ribbonsMesh.instanceMatrix.addUpdateRange(0, activeRibbons * 16);
      }
      ribbonsMesh.instanceMatrix.needsUpdate = true;
    },
    dispose() {
      rayGeo.dispose();
      rayMat.dispose();
      motesMesh.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      stacksMesh.dispose();
      stackGeo.dispose();
      stackMat.dispose();
      ribbonsMesh.dispose();
      ribbonGeo.dispose();
      ribbonMat.dispose();
    },
  };
}

export interface BuiltWreckageCluster {
  group: THREE.Group;
  beaconWorldTarget: THREE.Object3D;
  update: (time: number, inRange: boolean) => void;
}

export function buildWreckageCluster(): BuiltWreckageCluster {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);

  const shadow = new THREE.Mesh(
    getSharedGeo('wreck_shadow', () => new THREE.PlaneGeometry(11.5, 11.5)),
    getSharedFloatingPropAssets().shadowMat,
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.06;
  freezeStaticObject(shadow);
  group.add(shadow);

  const oakDetail = createOakDetailMaps();
  const woodMat = new THREE.MeshStandardMaterial({
    map: createEngravedOakTexture('#463225'),
    bumpMap: oakDetail.bumpMap,
    bumpScale: 0.05,
    roughnessMap: oakDetail.roughnessMap,
    roughness: 0.76,
    metalness: 0.08,
  });

  // Shattered hull ribs & snapped spar tilted in the swell
  const plankRaft = new THREE.Mesh(
    getSharedGeo('wreck_raft', () => new THREE.BoxGeometry(5.6, 0.42, 3.2)),
    woodMat,
  );
  plankRaft.position.set(-0.3, 0.25, 0.2);
  plankRaft.rotation.set(0.08, 0.42, -0.11);
  plankRaft.castShadow = true;
  freezeStaticObject(plankRaft);
  body.add(plankRaft);

  const ribGeo = getSharedGeo('wreck_rib', () => new THREE.TorusGeometry(1.45, 0.12, 6, 10, Math.PI * 0.85));
  for (let r = -1; r <= 1; r += 1) {
    const rib = new THREE.Mesh(ribGeo, woodMat);
    rib.position.set(-0.5, 0.45, r * 1.15);
    rib.rotation.set(0, 0.35, Math.PI * 0.92);
    freezeStaticObject(rib);
    body.add(rib);
  }

  const snappedMast = new THREE.Mesh(
    getSharedGeo('wreck_mast', () => new THREE.CylinderGeometry(0.16, 0.24, 5.4, 7)),
    woodMat,
  );
  snappedMast.position.set(0.8, 1.9, -0.4);
  snappedMast.rotation.set(0.28, 0.1, -0.44);
  snappedMast.castShadow = true;
  freezeStaticObject(snappedMast);
  body.add(snappedMast);

  // Brass-strapped salvage treasure chest perched on wreckage
  const chestWoodMat = new THREE.MeshStandardMaterial({
    map: createCrateDetailTexture('#6c3e1d', '#2e1a10'),
    bumpMap: oakDetail.bumpMap,
    bumpScale: 0.04,
    roughness: 0.56,
    metalness: 0.24,
  });
  const chestBox = new THREE.Mesh(
    getSharedGeo('wreck_chest', () => new THREE.BoxGeometry(1.75, 0.9, 1.2)),
    chestWoodMat,
  );
  chestBox.position.set(-0.2, 0.85, 0.35);
  chestBox.rotation.y = 0.32;
  chestBox.castShadow = true;
  freezeStaticObject(chestBox);
  body.add(chestBox);

  const brassMat = getSharedShipStaticMats().enemyBrassMat;

  // Brass chest straps & lock hasp + lashed coopered barrel beside raft
  const strapPart = getSharedGeo('wreck_chest_strap_part', () => new THREE.BoxGeometry(0.14, 0.94, 1.26));
  const chestStrapsGeo = getSharedGeo('wreck_chest_straps_merged', () =>
    mergeSharedPartGeometries('wreck_chest_straps_raw', [
      { geo: strapPart, px: -0.58 },
      { geo: strapPart, px: 0.58 },
    ]),
  );
  const chestStraps = new THREE.Mesh(chestStrapsGeo, brassMat);
  chestStraps.position.copy(chestBox.position);
  chestStraps.rotation.y = chestBox.rotation.y;
  freezeStaticObject(chestStraps);
  body.add(chestStraps);

  const rumKeg = new THREE.Mesh(
    getSharedGeo('wreck_rum_keg', () => createCooperedBarrelGeometry(0.46, 1.05)),
    chestWoodMat,
  );
  rumKeg.position.set(-1.95, 0.42, -0.78);
  rumKeg.rotation.set(0.32, 0.5, Math.PI * 0.38);
  rumKeg.castShadow = true;
  freezeStaticObject(rumKeg);
  body.add(rumKeg);

  const gemMat = getSharedBasicMat(0xffe082);
  const beaconGem = new THREE.Mesh(
    getSharedGeo('wreck_gem', () => new THREE.OctahedronGeometry(0.5, 0)),
    gemMat,
  );
  beaconGem.position.set(0.95, 3.8, -0.5);
  body.add(beaconGem);

  const cage = buildLanternCage(brassMat, 0.58, 0.92);
  cage.position.copy(beaconGem.position);
  freezeStaticObject(cage);
  body.add(cage);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf4c97a,
    transparent: true,
    opacity: 0.44,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const ring = new THREE.Mesh(
    getSharedGeo('wreck_ring', () => new THREE.RingGeometry(8.6, 9.2, 42)),
    ringMat,
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.16;
  group.add(ring);

  const beaconWorldTarget = new THREE.Object3D();
  beaconWorldTarget.position.copy(beaconGem.position);
  freezeStaticObject(beaconWorldTarget);
  body.add(beaconWorldTarget);

  return {
    group,
    beaconWorldTarget,
    update(time: number, inRange: boolean) {
      body.position.y = Math.sin(time * 2.1) * 0.2;
      body.rotation.z = Math.sin(time * 1.4) * 0.06;
      beaconGem.rotation.y = time * (inRange ? 3.8 : 1.7);
      beaconGem.scale.setScalar((inRange ? 1.32 : 1.0) + Math.sin(time * 5.2) * 0.12);
      ringMat.color.setHex(inRange ? 0x54f2a8 : 0xf4c97a);
      ringMat.opacity = inRange ? 0.78 : 0.36 + Math.sin(time * 3.1) * 0.08;
      ring.rotation.z = time * 0.45;
    },
  };
}

export interface BuiltMerchantSkiff {
  root: THREE.Group;
  visualBody: THREE.Group;
  beaconWorldTarget: THREE.Object3D;
  update: (time: number, inRange: boolean, camDist?: number) => void;
}

export function buildMerchantSkiff(): BuiltMerchantSkiff {
  const root = new THREE.Group();
  const visualBody = new THREE.Group();
  root.add(visualBody);

  const shadowDisc = new THREE.Mesh(
    getSharedGeo('merchant_shadow', () => new THREE.PlaneGeometry(11, 11)),
    getSharedFloatingPropAssets().shadowMat,
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.07;
  freezeStaticObject(shadowDisc);
  root.add(shadowDisc);

  const oakDetail = createOakDetailMaps();
  const oakNormal = createOakNormalMap();
  const metalRoughness = createBrushedMetalRoughnessMap();
  const hullMat = new THREE.MeshStandardMaterial({
    map: createEngravedOakTexture('#7a5337'),
    normalMap: oakNormal,
    normalScale: new THREE.Vector2(0.75, 0.75),
    bumpMap: oakDetail.bumpMap,
    bumpScale: 0.04,
    roughnessMap: oakDetail.roughnessMap,
    roughness: 0.68,
    metalness: 0.08,
  });
  const hull = new THREE.Mesh(getSharedSculptedHullGeometry(), hullMat);
  hull.scale.set(0.95, 0.95, 0.92);
  hull.castShadow = true;
  hull.receiveShadow = true;
  visualBody.add(hull);

  const deckMat = new THREE.MeshStandardMaterial({
    map: createDeckPlankTexture(),
    normalMap: oakNormal,
    normalScale: new THREE.Vector2(0.5, 0.5),
    roughness: 0.78,
  });
  const deck = new THREE.Mesh(
    getSharedGeo('merchant_deck', () => new THREE.BoxGeometry(2.15, 0.18, 5.2)),
    deckMat,
  );
  deck.position.y = 1.05;
  deck.receiveShadow = true;
  visualBody.add(deck);

  const brassTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd9aa50,
    roughnessMap: metalRoughness,
    roughness: 0.3,
    metalness: 0.84,
    emissive: 0x3b2204,
    emissiveIntensity: 0.18,
  });
  const darkWoodMat = new THREE.MeshStandardMaterial({
    color: 0x422a19,
    roughness: 0.76,
    metalness: 0.06,
  });

  // Gunwale brass rails, bowsprit & steering rudder tiller
  const railGeo = getSharedGeo('merchant_rail', () => new THREE.BoxGeometry(0.1, 0.1, 5.8));
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(railGeo, brassTrimMat);
    rail.position.set(side * 1.28, 1.32, 0);
    visualBody.add(rail);
  }
  const bowsprit = new THREE.Mesh(
    getSharedGeo('merchant_bowsprit', () => new THREE.CylinderGeometry(0.055, 0.12, 3.1, 8)),
    darkWoodMat,
  );
  bowsprit.rotation.x = -Math.PI * 0.38;
  bowsprit.position.set(0, 1.56, -5.2);
  bowsprit.castShadow = true;
  visualBody.add(bowsprit);

  const rudder = new THREE.Mesh(
    getSharedGeo('merchant_rudder', () => new THREE.BoxGeometry(0.14, 0.96, 0.78)),
    darkWoodMat,
  );
  rudder.position.set(0, 0.25, 3.85);
  visualBody.add(rudder);

  // Stacked trade cargo crates, lashed oak rum casks & stern awning canopy
  const cargoMat = new THREE.MeshStandardMaterial({
    map: createCrateDetailTexture('#8e6438', '#3c2916'),
    roughness: 0.7,
  });
  const cargo1 = new THREE.Mesh(
    getSharedGeo('merchant_cargo1', () => new THREE.BoxGeometry(1.05, 0.74, 1.05)),
    cargoMat,
  );
  cargo1.position.set(-0.24, 1.5, 0.85);
  cargo1.castShadow = true;
  visualBody.add(cargo1);
  const cargo2 = new THREE.Mesh(
    getSharedGeo('merchant_cargo2', () => new THREE.BoxGeometry(0.82, 0.6, 0.9)),
    cargoMat,
  );
  cargo2.position.set(0.32, 1.44, -0.82);
  cargo2.castShadow = true;
  visualBody.add(cargo2);

  const caskGeo = getSharedGeo('merchant_cask', () => new THREE.CylinderGeometry(0.18, 0.18, 0.44, 10));
  for (const cz of [-1.25, -0.78]) {
    const cask = new THREE.Mesh(caskGeo, cargoMat);
    cask.position.set(-0.62, 1.36, cz);
    visualBody.add(cask);
  }

  // Stern awning tarp supported by brass poles
  const awningPoleGeo = getSharedGeo('merchant_awning_pole', () => new THREE.CylinderGeometry(0.032, 0.038, 1.55, 6));
  for (const px of [-0.72, 0.72]) {
    for (const pz of [0.35, 1.65]) {
      const pole = new THREE.Mesh(awningPoleGeo, brassTrimMat);
      pole.position.set(px, 1.88, pz);
      visualBody.add(pole);
    }
  }
  const awningMat = new THREE.MeshStandardMaterial({
    color: 0xe8d0a2,
    roughness: 0.86,
    side: THREE.DoubleSide,
  });
  const awningTarp = new THREE.Mesh(
    getSharedGeo('merchant_awning_tarp', () => {
      const g = new THREE.PlaneGeometry(1.65, 1.55, 4, 2);
      g.rotateX(-Math.PI / 2);
      return g;
    }),
    awningMat,
  );
  awningTarp.position.set(0, 2.66, 1.0);
  visualBody.add(awningTarp);

  // Portside cargo loading davit boom + suspended gilded trade bale
  const davitMast = new THREE.Mesh(
    getSharedGeo('merchant_davit_mast', () => new THREE.CylinderGeometry(0.05, 0.07, 2.15, 7)),
    darkWoodMat,
  );
  davitMast.position.set(-1.05, 2.02, -0.35);
  visualBody.add(davitMast);
  const davitBoom = new THREE.Mesh(
    getSharedGeo('merchant_davit_boom', () => new THREE.CylinderGeometry(0.04, 0.05, 1.35, 7)),
    darkWoodMat,
  );
  davitBoom.rotation.z = Math.PI * 0.34;
  davitBoom.position.set(-1.46, 2.95, -0.35);
  visualBody.add(davitBoom);
  const suspendedBaleGroup = new THREE.Group();
  suspendedBaleGroup.position.set(-1.92, 3.16, -0.35);
  const ropeLine = new THREE.Mesh(
    getSharedGeo('merchant_davit_rope', () => new THREE.CylinderGeometry(0.018, 0.018, 0.92, 5)),
    brassTrimMat,
  );
  ropeLine.position.y = -0.46;
  const suspendedCrate = new THREE.Mesh(
    getSharedGeo('merchant_davit_crate', () => new THREE.BoxGeometry(0.42, 0.38, 0.42)),
    cargoMat,
  );
  suspendedCrate.position.y = -1.04;
  suspendedBaleGroup.add(ropeLine, suspendedCrate);
  visualBody.add(suspendedBaleGroup);

  // Mast & warm ivory-gold merchant sail
  const mast = new THREE.Mesh(
    getSharedGeo('merchant_mast', () => new THREE.CylinderGeometry(0.14, 0.2, 6.2, 8)),
    hullMat,
  );
  mast.position.set(0, 3.7, 0);
  mast.castShadow = true;
  visualBody.add(mast);

  const yard = new THREE.Mesh(
    getSharedGeo('merchant_yard', () => new THREE.CylinderGeometry(0.06, 0.08, 4.45, 8)),
    darkWoodMat,
  );
  yard.rotation.z = Math.PI / 2;
  yard.position.set(0, 5.2, 0.06);
  visualBody.add(yard);

  const sailDetail = createSailDetailMaps();
  const sailNormal = createSailNormalMap();
  const sailMat = new THREE.MeshPhysicalMaterial({
    map: createEngravedSailTexture(false),
    normalMap: sailNormal,
    normalScale: new THREE.Vector2(0.65, 0.65),
    bumpMap: sailDetail.bumpMap,
    bumpScale: 0.025,
    color: 0xfff0d4,
    emissive: 0x523914,
    emissiveIntensity: 0.28,
    roughness: 0.84,
    sheen: 0.34,
    sheenColor: new THREE.Color(0xffe6ba),
    side: THREE.DoubleSide,
  });
  const sail = new THREE.Mesh(
    getSharedGeo('merchant_sail', () => createBillowingSailGeometry(4.2, 2.75)),
    sailMat,
  );
  sail.position.set(0, 3.8, 0.08);
  sail.castShadow = true;
  visualBody.add(sail);

  // Merchant Skipper & Deckhand NPC crew
  const merchantCrew = buildMerchantCrew();
  visualBody.add(merchantCrew.group);

  // Friendly emerald-gold trade lantern inside sculpted brass cage & twin concentric bazaar hail rings
  const lanternMat = getSharedBasicMat(0xffe488);
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(0, 6.85, 0);
  const lantern = new THREE.Mesh(
    getSharedGeo('merchant_lantern', () => new THREE.OctahedronGeometry(0.38, 0)),
    lanternMat,
  );
  const lanternCage = buildLanternCage(brassTrimMat, 0.44, 0.72);
  lanternGroup.add(lantern, lanternCage);
  visualBody.add(lanternGroup);

  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x54f2a8,
    transparent: true,
    opacity: 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const ring = new THREE.Mesh(
    getSharedGeo('merchant_ring', () => new THREE.RingGeometry(10.8, 11.4, 48)),
    ringMat,
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.16;
  root.add(ring);

  const outerRingMat = new THREE.MeshBasicMaterial({
    color: 0xffe082,
    transparent: true,
    opacity: 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const outerRing = new THREE.Mesh(
    getSharedGeo('merchant_ring_outer', () => new THREE.RingGeometry(12.2, 12.55, 48)),
    outerRingMat,
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.14;
  root.add(outerRing);

  const beaconWorldTarget = new THREE.Object3D();
  beaconWorldTarget.position.set(0, 6.85, 0);
  visualBody.add(beaconWorldTarget);

  freezeStaticHierarchy(
    visualBody,
    new Set<THREE.Object3D>([
      visualBody,
      sail,
      suspendedBaleGroup,
      lanternGroup,
      lantern,
      merchantCrew.group,
    ]),
  );

  return {
    root,
    visualBody,
    beaconWorldTarget,
    update(time: number, inRange: boolean, camDist = 28) {
      visualBody.position.y = Math.sin(time * 1.9) * 0.18;
      visualBody.rotation.z = Math.sin(time * 1.3) * 0.045;
      sail.scale.set(1, 1, 1 + Math.sin(time * 2.4) * 0.04);
      suspendedBaleGroup.rotation.z = Math.sin(time * 2.2) * 0.09;
      suspendedBaleGroup.rotation.x = Math.cos(time * 1.7) * 0.06;
      lanternGroup.rotation.z = Math.sin(time * 2.3) * 0.07;
      lantern.rotation.y = time * 2.1;
      lantern.scale.setScalar((inRange ? 1.32 : 1.0) + Math.sin(time * 5.0) * 0.12);
      ringMat.color.setHex(inRange ? 0xffe082 : 0x54f2a8);
      ringMat.opacity = inRange ? 0.78 : 0.34 + Math.sin(time * 2.8) * 0.07;
      ring.rotation.z = -time * 0.35;
      outerRingMat.opacity = inRange ? 0.45 + Math.sin(time * 4.2) * 0.12 : 0.16;
      outerRing.scale.setScalar(1 + Math.sin(time * 1.8) * 0.03);
      merchantCrew.update(time, inRange, camDist);
    },
  };
}

export interface BuiltFloatingMineBuoy {
  group: THREE.Group;
  emberMat: THREE.MeshBasicMaterial;
  update: (time: number) => void;
}

interface SharedFloatingMineAssets {
  ironMat: THREE.MeshStandardMaterial;
  crimsonMat: THREE.MeshStandardMaterial;
  ringMat: THREE.MeshBasicMaterial;
  sphereGeo: THREE.DodecahedronGeometry;
  beltGeo: THREE.TorusGeometry;
  spikeGeo: THREE.ConeGeometry;
  emberGeo: THREE.OctahedronGeometry;
  ringGeo: THREE.RingGeometry;
}

let cachedFloatingMineAssets: SharedFloatingMineAssets | null = null;
function getSharedFloatingMineAssets(): SharedFloatingMineAssets {
  if (cachedFloatingMineAssets) return cachedFloatingMineAssets;
  cachedFloatingMineAssets = markSharedAssets({
    ironMat: new THREE.MeshStandardMaterial({
      color: 0x262a36,
      roughnessMap: createBrushedMetalRoughnessMap(),
      roughness: 0.45,
      metalness: 0.82,
    }),
    crimsonMat: new THREE.MeshStandardMaterial({
      color: 0xb92d26,
      roughness: 0.48,
      metalness: 0.25,
      emissive: 0x380805,
      emissiveIntensity: 0.35,
    }),
    ringMat: new THREE.MeshBasicMaterial({
      color: 0xff5a42,
      transparent: true,
      opacity: 0.34,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
    sphereGeo: new THREE.DodecahedronGeometry(0.92, 1),
    beltGeo: new THREE.TorusGeometry(0.95, 0.1, 6, 16),
    spikeGeo: new THREE.ConeGeometry(0.14, 0.56, 6),
    emberGeo: new THREE.OctahedronGeometry(0.32, 0),
    ringGeo: new THREE.RingGeometry(1.45, 1.72, 24),
  });
  return cachedFloatingMineAssets;
}

export function buildFloatingMineBuoy(): BuiltFloatingMineBuoy {
  const assets = getSharedFloatingMineAssets();
  const group = new THREE.Group();

  const sphere = new THREE.Mesh(assets.sphereGeo, assets.crimsonMat);
  sphere.position.y = 0.48;
  sphere.castShadow = true;
  freezeStaticObject(sphere);
  group.add(sphere);

  // Merge belt torus + 6 iron horn spikes + lower ballast counterweight into 1 draw call
  const ballastPart = getSharedGeo('mine_ballast_part', () => new THREE.CylinderGeometry(0.28, 0.38, 0.48, 8));
  const harnessGeo = getSharedGeo('mine_iron_harness_v2', () => {
    const parts: MergePartSpec[] = [
      { geo: assets.beltGeo, py: 0.48, rx: Math.PI / 2 },
      { geo: ballastPart, py: -0.45 },
    ];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      parts.push({
        geo: assets.spikeGeo,
        px: Math.cos(a) * 1.02,
        py: 0.55,
        pz: Math.sin(a) * 1.02,
        rx: Math.sin(a) * (Math.PI / 2),
        rz: -Math.cos(a) * (Math.PI / 2),
      });
    }
    return mergeSharedPartGeometries('mine_iron_harness_v2_raw', parts);
  });
  const harness = new THREE.Mesh(harnessGeo, assets.ironMat);
  freezeStaticObject(harness);
  group.add(harness);

  const emberMat = new THREE.MeshBasicMaterial({ color: 0xff4928 });
  const ember = new THREE.Mesh(assets.emberGeo, emberMat);
  ember.position.y = 1.48;
  group.add(ember);

  const ring = new THREE.Mesh(assets.ringGeo, assets.ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.12;
  freezeStaticObject(ring);
  group.add(ring);

  return {
    group,
    emberMat,
    update(time: number) {
      group.rotation.y = time * 0.65;
      group.rotation.z = Math.sin(time * 2.6) * 0.12;
      const pulse = Math.sin(time * 8.5);
      emberMat.color.setHex(pulse > 0 ? 0xff4928 : 0xffaa44);
      ember.scale.setScalar(1 + pulse * 0.16);
    },
  };
}

let sharedBoulderGeo: THREE.BufferGeometry | null = null;
let sharedBoulderStoneMat: THREE.MeshStandardMaterial | null = null;
let sharedBoulderIcyMat: THREE.MeshStandardMaterial | null = null;

export function buildFallingBoulderMesh(icy = false): THREE.Mesh {
  if (!sharedBoulderGeo) {
    const geo = new THREE.DodecahedronGeometry(1.15, 1);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const jitter = 0.84 + 0.28 * Math.sin(x * 2.3 + y * 1.9 - z * 2.1);
      pos.setXYZ(i, x * jitter, y * (0.9 + 0.16 * Math.cos(x + z)), z * jitter);
    }
    geo.computeVertexNormals();
    sharedBoulderGeo = markSharedAsset(geo);
  }
  let mat = icy ? sharedBoulderIcyMat : sharedBoulderStoneMat;
  if (!mat) {
    mat = markSharedAsset(
      new THREE.MeshStandardMaterial({
        map: createEngravedCliffTexture(),
        color: icy ? 0xb8e2ff : 0xffffff,
        bumpMap: createCliffDetailMaps().bumpMap,
        bumpScale: 0.15,
        roughness: icy ? 0.32 : 0.88,
        metalness: icy ? 0.14 : 0.08,
      }),
    );
    if (icy) sharedBoulderIcyMat = mat;
    else sharedBoulderStoneMat = mat;
  }
  const mesh = new THREE.Mesh(sharedBoulderGeo, mat);
  mesh.castShadow = true;
  return mesh;
}

export interface BuiltStormEyeZone {
  group: THREE.Group;
  update: (time: number, inside: boolean) => void;
}

export function buildStormEyeZone(radius = 22): BuiltStormEyeZone {
  const group = new THREE.Group();
  const outerMat = new THREE.MeshBasicMaterial({
    color: 0x7be0ff,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const outerRing = new THREE.Mesh(
    getSharedGeo(`storm_outer_${radius}`, () => new THREE.RingGeometry(radius - 0.85, radius, 48)),
    outerMat,
  );
  outerRing.rotation.x = -Math.PI / 2;
  outerRing.position.y = 0.25;
  group.add(outerRing);

  const innerMat = new THREE.MeshBasicMaterial({
    color: 0xffd27d,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const innerRing = new THREE.Mesh(
    getSharedGeo(`storm_inner_${radius}`, () => new THREE.RingGeometry(radius * 0.45, radius * 0.49, 36)),
    innerMat,
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.22;
  group.add(innerRing);

  // Orbiting astrolabe compass studs around the inner calm eye perimeter
  const studPart = getSharedGeo('storm_stud_part', () => new THREE.OctahedronGeometry(0.42, 0));
  const studsGeo = getSharedGeo(`storm_studs_${radius}`, () => {
    const parts: MergePartSpec[] = [];
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      parts.push({
        geo: studPart,
        px: Math.cos(a) * radius * 0.47,
        py: 0.38,
        pz: Math.sin(a) * radius * 0.47,
      });
    }
    return mergeSharedPartGeometries(`storm_studs_raw_${radius}`, parts);
  });
  const studsMesh = new THREE.Mesh(studsGeo, innerMat);
  group.add(studsMesh);

  // Feathered swirling vortex funnel curtain shader
  const pillarMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uInside: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uInside;
      varying vec2 vUv;
      void main() {
        float yFade = smoothstep(0.0, 0.24, vUv.y) * smoothstep(1.0, 0.25, vUv.y);
        float spiral = 0.65 + 0.35 * sin(vUv.x * 25.1327 + vUv.y * 8.0 - uTime * 3.4);
        vec3 col = mix(vec3(0.42, 0.86, 1.0), vec3(0.35, 0.96, 0.66), uInside);
        float alpha = mix(0.22, 0.38, uInside) * yFade * spiral;
        if (alpha <= 0.004) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const pillar = new THREE.Mesh(
    getSharedGeo('storm_pillar', () => new THREE.CylinderGeometry(1.4, 3.1, 16, 20, 1, true)),
    pillarMat,
  );
  pillar.position.y = 8;
  group.add(pillar);

  let lastInside: boolean | null = null;

  return {
    group,
    update(time: number, inside: boolean) {
      outerRing.rotation.z = time * 0.55;
      innerRing.rotation.z = -time * 0.9;
      studsMesh.rotation.y = time * 0.9;
      if (inside !== lastInside) {
        lastInside = inside;
        outerMat.color.setHex(inside ? 0x54f2a8 : 0x7be0ff);
        innerMat.opacity = inside ? 0.65 : 0.28;
        pillarMat.uniforms.uInside.value = inside ? 1 : 0;
      }
      outerMat.opacity = inside ? 0.82 : 0.42 + Math.sin(time * 3.2) * 0.1;
      pillarMat.uniforms.uTime.value = time;
    },
  };
}

export interface BuiltWaypointBeacon {
  group: THREE.Group;
  update: (time: number) => void;
}

export function buildWaypointBeacon(): BuiltWaypointBeacon {
  const group = new THREE.Group();
  const ringMat = markSharedAsset(
    new THREE.MeshBasicMaterial({
      color: 0xf4c97a,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const ring = new THREE.Mesh(
    getSharedGeo('wp_ring', () => new THREE.RingGeometry(2.4, 3.05, 32)),
    ringMat,
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.25;
  group.add(ring);

  const brassMat = getSharedFloatingPropAssets().brassMat;
  const compassCollar = new THREE.Mesh(
    getSharedGeo('wp_compass_collar', () => new THREE.TorusGeometry(1.15, 0.09, 6, 20)),
    brassMat,
  );
  compassCollar.rotation.x = Math.PI / 2;
  compassCollar.position.y = 0.65;
  group.add(compassCollar);

  const pillarMat = markSharedAsset(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float yFade = smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
          float shimmer = 0.78 + 0.22 * sin(vUv.y * 12.0 - uTime * 3.0);
          float alpha = 0.34 * yFade * shimmer;
          if (alpha <= 0.004) discard;
          gl_FragColor = vec4(1.0, 0.87, 0.52, alpha);
        }
      `,
    }),
  );
  const pillar = new THREE.Mesh(
    getSharedGeo('wp_pillar', () => new THREE.CylinderGeometry(0.28, 0.95, 11, 14, 1, true)),
    pillarMat,
  );
  pillar.position.y = 5.6;
  group.add(pillar);

  const diamondGroup = new THREE.Group();
  diamondGroup.position.y = 3.6;
  const diamond = new THREE.Mesh(
    getSharedGeo('wp_diamond', () => new THREE.OctahedronGeometry(0.62, 0)),
    getSharedBasicMat(0xffd27d),
  );
  const cage = buildLanternCage(brassMat, 0.72, 1.18);
  diamondGroup.add(diamond, cage);
  group.add(diamondGroup);

  return {
    group,
    update(time: number) {
      ring.rotation.z = time * 1.1;
      const pulse = 1 + Math.sin(time * 4.2) * 0.12;
      ring.scale.setScalar(pulse);
      compassCollar.rotation.z = -time * 0.75;
      pillarMat.uniforms.uTime.value = time;
      diamondGroup.rotation.y = time * 2.4;
      diamondGroup.position.y = 3.6 + Math.sin(time * 3.1) * 0.45;
    },
  };
}

export interface BuiltKrakenTeaserTentacle {
  group: THREE.Group;
  updatePose: (
    phase: 'idle' | 'telegraph' | 'emerge' | 'overhang' | 'slam' | 'retreat',
    phaseProgress: number,
    targetDx: number,
    targetDz: number,
    time: number,
  ) => void;
}

const _ktCp0 = new THREE.Vector3();
const _ktCp1 = new THREE.Vector3();
const _ktCp2 = new THREE.Vector3();
const _ktCp3 = new THREE.Vector3();
const _ktCp4 = new THREE.Vector3();
const _ktCurve = new THREE.CatmullRomCurve3([_ktCp0, _ktCp1, _ktCp2, _ktCp3, _ktCp4]);
const _ktPt = new THREE.Vector3();
const _ktTan = new THREE.Vector3();
const _ktUp = new THREE.Vector3(0, 1, 0);
const _ktQuat = new THREE.Quaternion();

const _ktSide = new THREE.Vector3();
const _ktBinormal = new THREE.Vector3();
const _ktNormal = new THREE.Vector3();

export function buildKrakenTeaserTentacle(): BuiltKrakenTeaserTentacle {
  const group = new THREE.Group();
  group.visible = false;

  const bioMaps = createKrakenBioMaps();
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: 0x132737,
    normalMap: bioMaps.normalMap,
    normalScale: new THREE.Vector2(1.0, 1.0),
    roughnessMap: bioMaps.roughnessMap,
    roughness: 0.26,
    metalness: 0.14,
    clearcoat: 0.72,
    clearcoatRoughness: 0.2,
    emissive: new THREE.Color(0x0a2f44),
    emissiveIntensity: 0.45,
  });
  const chitinBarbMat = new THREE.MeshStandardMaterial({
    color: 0x3b2c5c,
    roughness: 0.28,
    metalness: 0.55,
    emissive: new THREE.Color(0x1f4f72),
    emissiveIntensity: 0.5,
  });
  const suckerMat = new THREE.MeshStandardMaterial({
    color: 0x6ef4ff,
    roughness: 0.2,
    metalness: 0.08,
    emissive: new THREE.Color(0x1da2be),
    emissiveIntensity: 0.72,
  });

  const RING_COUNT = 26;
  const RADIAL_SEGMENTS = 12;
  const VERT_COUNT = RING_COUNT * RADIAL_SEGMENTS;
  const positions = new Float32Array(VERT_COUNT * 3);
  const normals = new Float32Array(VERT_COUNT * 3);
  const uvs = new Float32Array(VERT_COUNT * 2);
  for (let i = 0; i < RING_COUNT; i += 1) {
    const v = (i / (RING_COUNT - 1)) * 3.5;
    for (let j = 0; j < RADIAL_SEGMENTS; j += 1) {
      const idxUv = (i * RADIAL_SEGMENTS + j) * 2;
      uvs[idxUv] = j / RADIAL_SEGMENTS;
      uvs[idxUv + 1] = v;
    }
  }
  const indices: number[] = [];

  for (let i = 0; i < RING_COUNT - 1; i += 1) {
    for (let j = 0; j < RADIAL_SEGMENTS; j += 1) {
      const nextJ = (j + 1) % RADIAL_SEGMENTS;
      const a = i * RADIAL_SEGMENTS + j;
      const b = i * RADIAL_SEGMENTS + nextJ;
      const c = (i + 1) * RADIAL_SEGMENTS + j;
      const d = (i + 1) * RADIAL_SEGMENTS + nextJ;
      indices.push(a, b, c, b, d, c);
    }
  }

  const tubeGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  const normAttr = new THREE.BufferAttribute(normals, 3);
  normAttr.setUsage(THREE.DynamicDrawUsage);
  tubeGeo.setAttribute('position', posAttr);
  tubeGeo.setAttribute('normal', normAttr);
  tubeGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  tubeGeo.setIndex(indices);

  const tentacleMesh = new THREE.Mesh(tubeGeo, skinMat);
  tentacleMesh.castShadow = true;
  tentacleMesh.receiveShadow = true;
  tentacleMesh.frustumCulled = false;
  group.add(tentacleMesh);

  // Sculpted chitin spear-tip stinger anchored at u = 1.0
  const tipBarb = new THREE.Mesh(
    getSharedGeo('kt_tip_barb', () => {
      const g = new THREE.ConeGeometry(0.42, 2.35, 6);
      g.translate(0, 0.95, 0);
      return g;
    }),
    chitinBarbMat,
  );
  tipBarb.castShadow = true;
  group.add(tipBarb);

  const cosTable = new Float32Array(RADIAL_SEGMENTS);
  const sinTable = new Float32Array(RADIAL_SEGMENTS);
  for (let j = 0; j < RADIAL_SEGMENTS; j += 1) {
    const theta = (j / RADIAL_SEGMENTS) * Math.PI * 2;
    cosTable[j] = Math.cos(theta);
    sinTable[j] = Math.sin(theta);
  }

  const SUCKER_COUNT = 16;
  const suckerGeo = getSharedGeo('kt_sucker_disc', () => new THREE.CylinderGeometry(0.32, 0.36, 0.14, 8));
  const suckers: Array<{ mesh: THREE.Mesh; u: number; sideSign: number; baseScale: number }> = [];
  for (let s = 0; s < SUCKER_COUNT; s += 1) {
    const t = s / (SUCKER_COUNT - 1);
    const u = 0.14 + t * 0.74;
    const baseScale = 1.15 * (1 - t * 0.68);
    const sucker = new THREE.Mesh(suckerGeo, suckerMat);
    group.add(sucker);
    suckers.push({ mesh: sucker, u, sideSign: s % 2 === 0 ? 1 : -1, baseScale });
  }

  const telegraphGroup = new THREE.Group();
  const ringMats: THREE.MeshBasicMaterial[] = [];
  const ringMeshes: THREE.Mesh[] = [];
  const ringGeo = getSharedGeo('kt_telegraph_ring', () => new THREE.RingGeometry(2.6, 3.25, 36));
  for (let r = 0; r < 3; r += 1) {
    const mat = new THREE.MeshBasicMaterial({
      color: r === 0 ? 0x62f2ff : 0x3ba8e6,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const ring = new THREE.Mesh(ringGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.22 + r * 0.03;
    telegraphGroup.add(ring);
    ringMats.push(mat);
    ringMeshes.push(ring);
  }
  group.add(telegraphGroup);

  const sampleRadius = (u: number): number => {
    if (u >= 0.995) return 0.14;
    const taper = 2.35 * Math.pow(Math.max(0.02, 1 - u * 0.87), 0.88);
    const muscle = 1 + 0.045 * Math.sin(u * 26);
    return taper * muscle;
  };

  return {
    group,
    updatePose(phase, phaseProgress, targetDx, targetDz, time) {
      if (phase === 'idle') {
        group.visible = false;
        return;
      }
      group.visible = true;

      const dist = Math.max(4, Math.hypot(targetDx, targetDz));
      const nx = dist > 0.01 ? targetDx / dist : 0;
      const nz = dist > 0.01 ? targetDz / dist : 1;
      const reach = Math.min(24, Math.max(11, dist));
      const sway = Math.sin(time * 3.8) * 1.1;
      const sideX = -nz;
      const sideZ = nx;

      // Concentric water telegraph rings expand cleanly during telegraph + emerge
      const showRings = phase === 'telegraph' || phase === 'emerge';
      telegraphGroup.visible = showRings;
      if (showRings) {
        const ringOriginX = targetDx * 0.7;
        const ringOriginZ = targetDz * 0.7;
        telegraphGroup.position.set(ringOriginX, 0, ringOriginZ);
        for (let r = 0; r < ringMeshes.length; r += 1) {
          const cycle = (phaseProgress * 1.6 + r * 0.33) % 1;
          const sc = 0.65 + cycle * 4.2;
          ringMeshes[r].scale.setScalar(sc);
          ringMats[r].opacity = (1 - cycle) * (phase === 'telegraph' ? 0.85 : 0.45);
        }
      }

      if (phase === 'telegraph') {
        // Hidden just beneath the bubbling abyssal surface
        tentacleMesh.visible = false;
        tipBarb.visible = false;
        for (const s of suckers) s.mesh.visible = false;
        return;
      }
      tentacleMesh.visible = true;
      tipBarb.visible = true;
      for (const s of suckers) s.mesh.visible = true;
      suckerMat.emissiveIntensity =
        phase === 'slam' ? 1.55 : phase === 'overhang' ? 0.95 + Math.sin(time * 8) * 0.25 : 0.72;

      // Compute 5 CatmullRom spline control points without any heap allocations
      if (phase === 'emerge') {
        const lift = 1 - Math.pow(1 - phaseProgress, 2.2);
        const h = 19.5 * lift;
        _ktCp0.set(0, -10 + lift * 6, 0);
        _ktCp1.set(sideX * sway * 0.4, h * 0.28 - 2, sideZ * sway * 0.4);
        _ktCp2.set(nx * 2.0 * lift + sideX * sway * 0.8, h * 0.62, nz * 2.0 * lift + sideZ * sway * 0.8);
        _ktCp3.set(nx * 4.8 * lift, h * 0.9, nz * 4.8 * lift);
        _ktCp4.set(nx * 6.5 * lift, h * 1.02, nz * 6.5 * lift);
      } else if (phase === 'overhang') {
        const curl = Math.sin(phaseProgress * Math.PI * 0.5);
        _ktCp0.set(0, -3.5, 0);
        _ktCp1.set(-nx * 1.4, 5.2, -nz * 1.4);
        _ktCp2.set(nx * 2.8 + sideX * sway, 13.8, nz * 2.8 + sideZ * sway);
        _ktCp3.set(nx * (6.2 + curl * 4.5), 16.8 + curl * 1.5, nz * (6.2 + curl * 4.5));
        _ktCp4.set(nx * (8.8 + curl * 5.8), 14.5 - curl * 2.2, nz * (8.8 + curl * 5.8));
      } else if (phase === 'slam') {
        const whip = Math.pow(phaseProgress, 0.68);
        _ktCp0.set(0, -3.5, 0);
        _ktCp1.set(nx * 1.8 * whip, 4.8 - whip * 1.5, nz * 1.8 * whip);
        _ktCp2.set(nx * (reach * 0.38), 11.2 - whip * 6.8, nz * (reach * 0.38));
        _ktCp3.set(nx * (reach * 0.74), 8.5 - whip * 7.6, nz * (reach * 0.74));
        _ktCp4.set(nx * reach, 6.2 - whip * 6.4, nz * reach);
      } else {
        // retreat: pulls smoothly back down into the deep
        const sink = phaseProgress * phaseProgress;
        const dropY = -sink * 22;
        _ktCp0.set(0, -4 + dropY, 0);
        _ktCp1.set(nx * reach * 0.15, 2.5 + dropY, nz * reach * 0.15);
        _ktCp2.set(nx * reach * 0.42, 3.2 + dropY * 0.95, nz * reach * 0.42);
        _ktCp3.set(nx * reach * 0.7, 1.4 + dropY * 0.9, nz * reach * 0.7);
        _ktCp4.set(nx * reach * 0.9, -0.4 + dropY * 0.85, nz * reach * 0.9);
      }

      _ktSide.set(sideX, 0, sideZ).normalize();

      // Sweep continuous, gap-free tapered tubular mesh along the spline
      for (let i = 0; i < RING_COUNT; i += 1) {
        const u = i / (RING_COUNT - 1);
        _ktCurve.getPointAt(u, _ktPt);
        _ktCurve.getTangentAt(u, _ktTan).normalize();
        _ktBinormal.crossVectors(_ktTan, _ktSide);
        if (_ktBinormal.lengthSq() < 1e-4) {
          _ktBinormal.set(nx, 0, nz);
        } else {
          _ktBinormal.normalize();
        }
        _ktNormal.crossVectors(_ktBinormal, _ktTan).normalize();

        const radius = sampleRadius(u);
        const ringOffset = i * RADIAL_SEGMENTS;
        for (let j = 0; j < RADIAL_SEGMENTS; j += 1) {
          const c = cosTable[j];
          const s = sinTable[j];
          const nxV = _ktNormal.x * c + _ktBinormal.x * s;
          const nyV = _ktNormal.y * c + _ktBinormal.y * s;
          const nzV = _ktNormal.z * c + _ktBinormal.z * s;
          const idx = (ringOffset + j) * 3;
          positions[idx] = _ktPt.x + nxV * radius;
          positions[idx + 1] = _ktPt.y + nyV * radius;
          positions[idx + 2] = _ktPt.z + nzV * radius;
          normals[idx] = nxV;
          normals[idx + 1] = nyV;
          normals[idx + 2] = nzV;
        }
      }
      posAttr.needsUpdate = true;
      normAttr.needsUpdate = true;
      tubeGeo.computeBoundingSphere();

      // Anchor chitin spear-tip barb to spline tip
      _ktCurve.getPointAt(1, _ktPt);
      _ktCurve.getTangentAt(1, _ktTan).normalize();
      tipBarb.position.copy(_ktPt);
      _ktQuat.setFromUnitVectors(_ktUp, _ktTan);
      tipBarb.quaternion.copy(_ktQuat);

      // Place double-row bioluminescent suckers along the ventral face (+_ktBinormal)
      for (const s of suckers) {
        _ktCurve.getPointAt(s.u, _ktPt);
        _ktCurve.getTangentAt(s.u, _ktTan).normalize();
        _ktBinormal.crossVectors(_ktTan, _ktSide);
        if (_ktBinormal.lengthSq() < 1e-4) {
          _ktBinormal.set(nx, 0, nz);
        } else {
          _ktBinormal.normalize();
        }
        _ktNormal.crossVectors(_ktBinormal, _ktTan).normalize();
        const r = sampleRadius(s.u);
        s.mesh.position.set(
          _ktPt.x + _ktBinormal.x * (r * 0.92) + _ktNormal.x * (r * 0.28 * s.sideSign),
          _ktPt.y + _ktBinormal.y * (r * 0.92) + _ktNormal.y * (r * 0.28 * s.sideSign),
          _ktPt.z + _ktBinormal.z * (r * 0.92) + _ktNormal.z * (r * 0.28 * s.sideSign),
        );
        _ktQuat.setFromUnitVectors(_ktUp, _ktBinormal);
        s.mesh.quaternion.copy(_ktQuat);
        const suckPulse = 1 + Math.sin(time * 5.2 + s.u * 12) * 0.12;
        s.mesh.scale.set(s.baseScale * suckPulse, s.baseScale, s.baseScale * suckPulse);
      }
    },
  };
}



