import * as THREE from 'three';
import type { ActId, EnemyArchetype } from '../game/campaign';
import { SHIP_CREST_SPECS, type ShipCrestId } from '../game/contracts';
import type { ShipClassId } from '../game/shipClasses';

import {
  blendCharacterPoseInPlace,
  createPoseScratch,
  solveCharacterPoseInto,
  type CharacterKinematicsInput,
  type CharacterMotionMode,
  type CharacterPoseSolution,
} from './characterKinematics';
import { getCharacterPbrTextures } from './assetLoader';
import { createClothDetailMaps, createEngravedOakTexture, createOakNormalMap } from './engravingTextures';
import {
  createCapeClothSimFromPositions,
  stepCapeClothSim,
  syncCapeBufferGeometry,
  type CapeClothSim,
} from './clothVerlet';
import { markSharedAsset, markSharedAssets } from './threeDispose';

export type CharacterRole =
  | 'heroCaptain'
  | 'heroCrew'
  | 'enemyCaptain'
  | 'enemyCrew'
  | 'fireshipCaptain'
  | 'mortarCaptain'
  | 'healerCaptain'
  | 'wraithCaptain'
  | 'bossAdmiral1'
  | 'bossAdmiral2'
  | 'bossAdmiral3'
  | 'merchantCaptain'
  | 'merchantCrew'
  | 'castawaySwimmer';

export interface ShipCrewUpdateExtra {
  surgeY?: number;
  roll?: number;
  turnInput?: number;
  moraleRatio?: number;
  windAngleRelative?: number;
}

export interface BuiltShipCrew {
  deckCharactersGroup: THREE.Group;
  rigLookoutGroup: THREE.Group;
  setCrestStyle: (crestId: ShipCrestId) => void;
  setShipClass: (shipClass: ShipClassId) => void;
  setBossEnraged: (enraged: boolean) => void;
  setDamageState: (damageRatio: number) => void;
  triggerBroadsideOrder: (side: 'port' | 'starboard' | 'both') => void;
  triggerBoardingDuel?: () => void;
  triggerPistolSalvo?: (side: 'port' | 'starboard' | 'both') => void;
  update: (
    time: number,
    dt: number,
    wheelAngle: number,
    speed: number,
    combatIntensity: number,
    camDist: number,
    extra?: ShipCrewUpdateExtra,
  ) => void;
}

// Character procedural PBR textures (`skinAlbedo`, `eyeIris`, `clothBump`, `leatherBump`, `metalBump`)
// are cached once via OffscreenCanvas / ImageBitmap inside `assetLoader.ts`.

interface SharedCrewGeos {
  bootFoot: THREE.BufferGeometry;
  bootHeel: THREE.BoxGeometry;
  bootShaft: THREE.BufferGeometry;
  bootCuff: THREE.BufferGeometry;
  bootBuckle: THREE.BoxGeometry;
  thigh: THREE.CylinderGeometry;
  knee: THREE.SphereGeometry;
  shin: THREE.CylinderGeometry;
  ankle: THREE.SphereGeometry;
  pelvis: THREE.CylinderGeometry;
  sash: THREE.CylinderGeometry;
  sashTail: THREE.ConeGeometry;
  beltBuckle: THREE.BoxGeometry;
  torso: THREE.CylinderGeometry;
  waistcoat: THREE.CylinderGeometry;
  coatSkirtBack: THREE.CylinderGeometry;
  coatLapel: THREE.BoxGeometry;
  cravat: THREE.ConeGeometry;
  ruffle: THREE.TorusGeometry;
  baldric: THREE.CylinderGeometry;
  pistolGrip: THREE.BufferGeometry;
  pistolBarrel: THREE.CylinderGeometry;
  muzzleFlash: THREE.ConeGeometry;
  scabbard: THREE.CylinderGeometry;
  button: THREE.SphereGeometry;
  cape: THREE.PlaneGeometry;
  capeCollar: THREE.TorusGeometry;
  pauldron: THREE.SphereGeometry;
  epauletteFringe: THREE.CylinderGeometry;
  pauldronSpike: THREE.ConeGeometry;
  upperArm: THREE.CylinderGeometry;
  forearm: THREE.CylinderGeometry;
  cuff: THREE.CylinderGeometry;
  wrist: THREE.SphereGeometry;
  palm: THREE.BoxGeometry;
  hand: THREE.SphereGeometry;
  thumb: THREE.CapsuleGeometry;
  indexFinger: THREE.CapsuleGeometry;
  fingersBlock: THREE.BoxGeometry;
  neck: THREE.CylinderGeometry;
  head: THREE.SphereGeometry;
  jaw: THREE.BoxGeometry;
  lip: THREE.BoxGeometry;
  cheek: THREE.SphereGeometry;
  ear: THREE.SphereGeometry;
  nose: THREE.ConeGeometry;
  brow: THREE.BoxGeometry;
  browHalf: THREE.BoxGeometry;
  eyeSclera: THREE.SphereGeometry;
  eyeIris: THREE.SphereGeometry;
  eyePupil: THREE.SphereGeometry;
  eyelid: THREE.SphereGeometry;
  beard: THREE.ConeGeometry;
  beardBraid: THREE.CylinderGeometry;
  mustache: THREE.BoxGeometry;
  hairLock: THREE.CylinderGeometry;
  hatCrown: THREE.CylinderGeometry;
  hatBand: THREE.CylinderGeometry;
  hatBrim: THREE.CylinderGeometry;
  hatWing: THREE.BoxGeometry;
  hatTrimPiping: THREE.BoxGeometry;
  hatCockade: THREE.OctahedronGeometry;
  plumeBase: THREE.ConeGeometry;
  plumeTip: THREE.ConeGeometry;
  crownSpike: THREE.ConeGeometry;
  bandanaTail: THREE.ConeGeometry;
  curvedBlade: THREE.ExtrudeGeometry;
  hilt: THREE.CylinderGeometry;
  knuckleBow: THREE.TorusGeometry;
  pommel: THREE.SphereGeometry;
  spyglassOuter: THREE.CylinderGeometry;
  spyglassMid: THREE.CylinderGeometry;
  spyglassTip: THREE.CylinderGeometry;
  rammerStaff: THREE.CylinderGeometry;
  rammerHead: THREE.CylinderGeometry;
  lanternCage: THREE.CylinderGeometry;
  lanternOrb: THREE.OctahedronGeometry;
  swimRipple: THREE.RingGeometry;
  swimPlank: THREE.BufferGeometry;
  swimLifeRing: THREE.TorusGeometry;
  swimLifeRope: THREE.TorusGeometry;
}

let cachedGeos: SharedCrewGeos | null = null;
let sharedMuzzleFlashMat: THREE.MeshBasicMaterial | null = null;
let sharedSwimPropMats: {
  plankMat: THREE.MeshStandardMaterial;
  lifeRingMat: THREE.MeshStandardMaterial;
  lifeRopeMat: THREE.MeshStandardMaterial;
} | null = null;

function getSharedMuzzleFlashMat(): THREE.MeshBasicMaterial {
  if (!sharedMuzzleFlashMat) {
    sharedMuzzleFlashMat = markSharedAsset(
      new THREE.MeshBasicMaterial({
        color: 0xffd27a,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    );
  }
  return sharedMuzzleFlashMat;
}

function getSharedSwimPropMats() {
  if (!sharedSwimPropMats) {
    sharedSwimPropMats = markSharedAssets({
      plankMat: new THREE.MeshStandardMaterial({
        map: createEngravedOakTexture('#6b462b'),
        normalMap: createOakNormalMap(),
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughness: 0.78,
        metalness: 0.06,
      }),
      lifeRingMat: new THREE.MeshStandardMaterial({ color: 0xb84634, roughness: 0.72, metalness: 0.06 }),
      lifeRopeMat: new THREE.MeshStandardMaterial({ color: 0xe6d6b8, roughness: 0.9, metalness: 0.02 }),
    });
  }
  return sharedSwimPropMats;
}

function createCurvedCutlassBladeGeo(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.018, 0.28, -0.025, 0.56);
  shape.lineTo(-0.068, 0.62);
  shape.quadraticCurveTo(-0.015, 0.28, -0.022, 0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0.01, 0, -0.006);
  // Orient blade flat edge vertical (Y-Z plane) with curve sweeping forward (-Z)
  geo.rotateY(Math.PI * 0.5);
  return geo;
}

function createBillowingCapeGeo(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(0.58, 0.88, 6, 8);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i += 1) {
    const x = pos.getX(i);
    const y = pos.getY(i); // +0.44 top to -0.44 bottom
    const tDown = (0.44 - y) / 0.88; // 0 at shoulders, 1 at hem
    // Taper narrow at shoulders, flare gracefully at hem + add vertical folds
    const widthScale = 0.58 + tDown * 0.62;
    const pleat = Math.cos(x * 16) * 0.032 * tDown;
    const sweepBack = Math.pow(tDown, 1.45) * 0.14;
    pos.setX(i, x * widthScale);
    pos.setZ(i, pleat + sweepBack);
  }
  geo.computeVertexNormals();
  return geo;
}

function createSculptedBootFootGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.042, 0.095);
  s.lineTo(0.042, 0.095);
  s.quadraticCurveTo(0.052, 0.0, 0.044, -0.075);
  s.quadraticCurveTo(0.022, -0.105, 0.0, -0.105);
  s.quadraticCurveTo(-0.022, -0.105, -0.044, -0.075);
  s.quadraticCurveTo(-0.052, 0.0, -0.042, 0.095);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.046,
    bevelEnabled: true,
    bevelThickness: 0.011,
    bevelSize: 0.009,
    bevelSegments: 2,
    curveSegments: 6,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  return geo;
}

function createSculptedBootShaftGeo(): THREE.BufferGeometry {
  return new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.046, -0.17),
      new THREE.Vector2(0.044, -0.1),
      new THREE.Vector2(0.058, 0.0),
      new THREE.Vector2(0.065, 0.095),
      new THREE.Vector2(0.06, 0.17),
    ],
    10,
  );
}

function createSculptedBootCuffGeo(): THREE.BufferGeometry {
  return new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.056, -0.042),
      new THREE.Vector2(0.074, -0.032),
      new THREE.Vector2(0.082, 0.015),
      new THREE.Vector2(0.078, 0.04),
      new THREE.Vector2(0.064, 0.042),
    ],
    10,
  );
}

function createSculptedPistolGripGeo(): THREE.BufferGeometry {
  return new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.008, -0.038),
      new THREE.Vector2(0.02, -0.03),
      new THREE.Vector2(0.015, -0.005),
      new THREE.Vector2(0.013, 0.02),
      new THREE.Vector2(0.017, 0.038),
      new THREE.Vector2(0.008, 0.038),
    ],
    8,
  );
}

function createSculptedSwimPlankGeo(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.46, -0.13);
  s.lineTo(-0.18, -0.142);
  s.lineTo(0.16, -0.136);
  s.lineTo(0.45, -0.125);
  s.lineTo(0.49, -0.04);
  s.lineTo(0.42, 0.02);
  s.lineTo(0.47, 0.11);
  s.lineTo(0.14, 0.142);
  s.lineTo(-0.22, 0.136);
  s.lineTo(-0.47, 0.118);
  s.lineTo(-0.41, 0.03);
  s.lineTo(-0.48, -0.05);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.062,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.014,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.center();
  return geo;
}

function getCrewGeos(): SharedCrewGeos {
  if (cachedGeos) return cachedGeos;
  cachedGeos = {
    bootFoot: createSculptedBootFootGeo(),
    bootHeel: new THREE.BoxGeometry(0.088, 0.045, 0.075),
    bootShaft: createSculptedBootShaftGeo(),
    bootCuff: createSculptedBootCuffGeo(),
    bootBuckle: new THREE.BoxGeometry(0.055, 0.038, 0.025),
    thigh: new THREE.CylinderGeometry(0.072, 0.058, 0.34, 10),
    knee: new THREE.SphereGeometry(0.056, 8, 7),
    shin: new THREE.CylinderGeometry(0.054, 0.044, 0.24, 9),
    ankle: new THREE.SphereGeometry(0.042, 7, 6),
    pelvis: new THREE.CylinderGeometry(0.132, 0.142, 0.15, 10),
    sash: new THREE.CylinderGeometry(0.148, 0.138, 0.115, 12),
    sashTail: new THREE.ConeGeometry(0.042, 0.34, 7),
    beltBuckle: new THREE.BoxGeometry(0.078, 0.065, 0.032),
    torso: new THREE.CylinderGeometry(0.188, 0.134, 0.44, 12),
    waistcoat: new THREE.CylinderGeometry(0.175, 0.132, 0.38, 11),
    coatSkirtBack: new THREE.CylinderGeometry(0.152, 0.265, 0.48, 12, 1, false, Math.PI * 0.22, Math.PI * 1.56),
    coatLapel: new THREE.BoxGeometry(0.068, 0.31, 0.032),
    cravat: new THREE.ConeGeometry(0.072, 0.16, 7),
    ruffle: new THREE.TorusGeometry(0.062, 0.018, 6, 10),
    baldric: new THREE.CylinderGeometry(0.162, 0.162, 0.058, 12, 1, true),
    pistolGrip: createSculptedPistolGripGeo(),
    pistolBarrel: new THREE.CylinderGeometry(0.014, 0.017, 0.19, 7),
    muzzleFlash: new THREE.ConeGeometry(0.048, 0.18, 6),
    scabbard: new THREE.CylinderGeometry(0.022, 0.014, 0.62, 7),
    button: new THREE.SphereGeometry(0.016, 7, 5),
    cape: createBillowingCapeGeo(),
    capeCollar: new THREE.TorusGeometry(0.148, 0.034, 7, 14, Math.PI * 1.28),
    pauldron: new THREE.SphereGeometry(0.095, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62),
    epauletteFringe: new THREE.CylinderGeometry(0.088, 0.098, 0.065, 10, 1, true, 0, Math.PI * 1.3),
    pauldronSpike: new THREE.ConeGeometry(0.028, 0.13, 6),
    upperArm: new THREE.CylinderGeometry(0.056, 0.048, 0.27, 9),
    forearm: new THREE.CylinderGeometry(0.052, 0.042, 0.24, 9),
    cuff: new THREE.CylinderGeometry(0.066, 0.054, 0.085, 10),
    wrist: new THREE.SphereGeometry(0.034, 7, 6),
    palm: new THREE.BoxGeometry(0.062, 0.064, 0.034),
    hand: new THREE.SphereGeometry(0.044, 9, 8),
    thumb: new THREE.CapsuleGeometry(0.012, 0.024, 4, 6),
    indexFinger: new THREE.CapsuleGeometry(0.01, 0.028, 3, 5),
    fingersBlock: new THREE.BoxGeometry(0.044, 0.04, 0.022),
    neck: new THREE.CylinderGeometry(0.052, 0.064, 0.095, 9),
    head: new THREE.SphereGeometry(0.105, 14, 12),
    jaw: new THREE.BoxGeometry(0.122, 0.072, 0.12),
    lip: new THREE.BoxGeometry(0.054, 0.014, 0.024),
    cheek: new THREE.SphereGeometry(0.034, 8, 6),
    ear: new THREE.SphereGeometry(0.024, 7, 6),
    nose: new THREE.ConeGeometry(0.022, 0.056, 6),
    brow: new THREE.BoxGeometry(0.142, 0.026, 0.048),
    browHalf: new THREE.BoxGeometry(0.062, 0.022, 0.042),
    eyeSclera: new THREE.SphereGeometry(0.019, 8, 6),
    eyeIris: new THREE.SphereGeometry(0.012, 7, 6),
    eyePupil: new THREE.SphereGeometry(0.0065, 6, 5),
    eyelid: new THREE.SphereGeometry(0.021, 8, 5, 0, Math.PI * 2, 0, Math.PI * 0.56),
    beard: new THREE.ConeGeometry(0.078, 0.185, 8),
    beardBraid: new THREE.CylinderGeometry(0.022, 0.014, 0.16, 6),
    mustache: new THREE.BoxGeometry(0.118, 0.02, 0.028),
    hairLock: new THREE.CylinderGeometry(0.026, 0.014, 0.22, 6),
    hatCrown: new THREE.CylinderGeometry(0.108, 0.118, 0.128, 12),
    hatBand: new THREE.CylinderGeometry(0.121, 0.122, 0.032, 12),
    hatBrim: new THREE.CylinderGeometry(0.248, 0.262, 0.028, 14),
    hatWing: new THREE.BoxGeometry(0.24, 0.095, 0.028),
    hatTrimPiping: new THREE.BoxGeometry(0.252, 0.022, 0.034),
    hatCockade: new THREE.OctahedronGeometry(0.038, 0),
    plumeBase: new THREE.ConeGeometry(0.038, 0.24, 7),
    plumeTip: new THREE.ConeGeometry(0.026, 0.19, 6),
    crownSpike: new THREE.ConeGeometry(0.028, 0.16, 6),
    bandanaTail: new THREE.ConeGeometry(0.038, 0.18, 6),
    curvedBlade: createCurvedCutlassBladeGeo(),
    hilt: new THREE.CylinderGeometry(0.018, 0.02, 0.145, 8),
    knuckleBow: new THREE.TorusGeometry(0.068, 0.011, 6, 12, Math.PI * 1.1),
    pommel: new THREE.SphereGeometry(0.026, 8, 6),
    spyglassOuter: new THREE.CylinderGeometry(0.028, 0.034, 0.21, 9),
    spyglassMid: new THREE.CylinderGeometry(0.022, 0.026, 0.16, 9),
    spyglassTip: new THREE.CylinderGeometry(0.017, 0.02, 0.13, 9),
    rammerStaff: new THREE.CylinderGeometry(0.02, 0.02, 1.32, 7),
    rammerHead: new THREE.CylinderGeometry(0.055, 0.052, 0.16, 9),
    lanternCage: new THREE.CylinderGeometry(0.075, 0.062, 0.16, 6, 1, true),
    lanternOrb: new THREE.OctahedronGeometry(0.064, 0),
    swimRipple: new THREE.RingGeometry(0.28, 0.44, 18),
    swimPlank: createSculptedSwimPlankGeo(),
    swimLifeRing: new THREE.TorusGeometry(0.24, 0.068, 7, 16),
    swimLifeRope: new THREE.TorusGeometry(0.28, 0.018, 5, 16),
  };
  return markSharedAssets(cachedGeos);
}

interface CharacterPalette {
  skin: number;
  coat: number;
  coatSheen: number;
  shirt: number;
  sash: number;
  trousers: number;
  leather: number;
  metal: number;
  hair: number;
  hat: number;
  plume: number;
  eyeGlow: number;
  eyeEmissive: number;
  sclera: number;
  transparent?: boolean;
  opacity?: number;
  coatEmissive?: number;
  coatEmissiveIntensity?: number;
}

function getRolePalette(role: CharacterRole): CharacterPalette {
  switch (role) {
    case 'heroCaptain':
      return {
        skin: 0xd99f7a,
        coat: 0x1a263b,
        coatSheen: 0x8fb2eb,
        shirt: 0xf4ead5,
        sash: 0xa6262a,
        trousers: 0x262530,
        leather: 0x2b1810,
        metal: 0xf2c35e,
        hair: 0x241712,
        hat: 0x141824,
        plume: 0xf7d288,
        eyeGlow: 0x2a4f6e,
        eyeEmissive: 0.15,
        sclera: 0xf5eee4,
      };
    case 'bossAdmiral1':
      return {
        skin: 0xc28a6c,
        coat: 0x6f1419,
        coatSheen: 0xff5a4a,
        shirt: 0x2c1b1b,
        sash: 0xd49b38,
        trousers: 0x1b1419,
        leather: 0x1e110d,
        metal: 0xf2ba52,
        hair: 0x161112,
        hat: 0x26090b,
        plume: 0xff3b2e,
        eyeGlow: 0xff5838,
        eyeEmissive: 1.5,
        sclera: 0x3b1210,
      };
    case 'bossAdmiral2':
      return {
        skin: 0x8f6b5a,
        coat: 0x291a19,
        coatSheen: 0xff7b2e,
        shirt: 0x3b2217,
        sash: 0xff6e28,
        trousers: 0x181316,
        leather: 0x191210,
        metal: 0xc47b3b,
        hair: 0x241714,
        hat: 0x191112,
        plume: 0xff8c2b,
        eyeGlow: 0xff8a24,
        eyeEmissive: 1.7,
        sclera: 0x3a1808,
        coatEmissive: 0x331006,
        coatEmissiveIntensity: 0.45,
      };
    case 'bossAdmiral3':
      return {
        skin: 0xaab4c8,
        coat: 0x0f162b,
        coatSheen: 0x6ce8ff,
        shirt: 0xd0dce8,
        sash: 0x3aa6ff,
        trousers: 0x101424,
        leather: 0x10131e,
        metal: 0xf4cc6e,
        hair: 0x141824,
        hat: 0x090d1a,
        plume: 0x7be0ff,
        eyeGlow: 0x62f2ff,
        eyeEmissive: 1.85,
        sclera: 0x0e2a42,
        coatEmissive: 0x0d2b4f,
        coatEmissiveIntensity: 0.35,
      };
    case 'wraithCaptain':
      return {
        skin: 0x62d9f2,
        coat: 0x174864,
        coatSheen: 0x88f4ff,
        shirt: 0x4ccce6,
        sash: 0x8ef7ff,
        trousers: 0x12344a,
        leather: 0x132b3d,
        metal: 0x74d8e8,
        hair: 0x80ecff,
        hat: 0x11364c,
        plume: 0x9cf7ff,
        eyeGlow: 0xaffcff,
        eyeEmissive: 2.1,
        sclera: 0x38d8ff,
        transparent: true,
        opacity: 0.84,
        coatEmissive: 0x186b86,
        coatEmissiveIntensity: 0.65,
      };
    case 'fireshipCaptain':
      return {
        skin: 0x9e6f56,
        coat: 0x4a2116,
        coatSheen: 0xff8c42,
        shirt: 0x663626,
        sash: 0xff6228,
        trousers: 0x261a18,
        leather: 0x1e1310,
        metal: 0x8a5434,
        hair: 0x1c1412,
        hat: 0x2e1712,
        plume: 0xff7b2e,
        eyeGlow: 0xff9b38,
        eyeEmissive: 1.15,
        sclera: 0x421c10,
      };
    case 'mortarCaptain':
      return {
        skin: 0xb5866d,
        coat: 0x2f214a,
        coatSheen: 0xb77dff,
        shirt: 0xd4c6e6,
        sash: 0x9f54ff,
        trousers: 0x1b1728,
        leather: 0x1e1824,
        metal: 0xd9a84e,
        hair: 0x241d29,
        hat: 0x1d1630,
        plume: 0xc77dff,
        eyeGlow: 0xd8a6ff,
        eyeEmissive: 1.0,
        sclera: 0x2e1e48,
      };
    case 'healerCaptain':
      return {
        skin: 0xc49574,
        coat: 0x19473a,
        coatSheen: 0x54f2a8,
        shirt: 0xe6efe8,
        sash: 0x3ed894,
        trousers: 0x1c2c28,
        leather: 0x2a2018,
        metal: 0xe0b55a,
        hair: 0x2c221b,
        hat: 0x14332a,
        plume: 0x62f2b6,
        eyeGlow: 0x78ffd0,
        eyeEmissive: 0.75,
        sclera: 0xebf6ef,
      };
    case 'merchantCaptain':
      return {
        skin: 0xcf9b78,
        coat: 0x5c3c22,
        coatSheen: 0xe6be7e,
        shirt: 0xf4e8d2,
        sash: 0x2c8a66,
        trousers: 0x342821,
        leather: 0x3a2417,
        metal: 0xe8bc5c,
        hair: 0x45352b,
        hat: 0x2a1c14,
        plume: 0x54f2a8,
        eyeGlow: 0x385240,
        eyeEmissive: 0.1,
        sclera: 0xf5efe6,
      };
    case 'enemyCaptain':
      return {
        skin: 0xbe8769,
        coat: 0x4f1e1b,
        coatSheen: 0xb85242,
        shirt: 0xcdbba6,
        sash: 0xb5342b,
        trousers: 0x221b1e,
        leather: 0x241612,
        metal: 0xc79b4a,
        hair: 0x1d1412,
        hat: 0x1d1314,
        plume: 0xd93a2f,
        eyeGlow: 0xff6e4a,
        eyeEmissive: 0.75,
        sclera: 0x3f1b18,
      };
    case 'merchantCrew':
      return {
        skin: 0xc89270,
        coat: 0x6a5138,
        coatSheen: 0x997c5e,
        shirt: 0xe8dcc4,
        sash: 0x2d7d62,
        trousers: 0x38322c,
        leather: 0x332216,
        metal: 0xc99c4a,
        hair: 0x2b1e16,
        hat: 0x3a6452,
        plume: 0x54f2a8,
        eyeGlow: 0x3c2e22,
        eyeEmissive: 0.05,
        sclera: 0xf5eee2,
      };
    case 'enemyCrew':
      return {
        skin: 0xb98264,
        coat: 0x3b2624,
        coatSheen: 0x733e38,
        shirt: 0x9b8c7d,
        sash: 0x8f2924,
        trousers: 0x221d20,
        leather: 0x201512,
        metal: 0x9c7b42,
        hair: 0x1a1312,
        hat: 0x6b201c,
        plume: 0xd93a2f,
        eyeGlow: 0xff9b78,
        eyeEmissive: 0.3,
        sclera: 0x361e1a,
      };
    case 'heroCrew':
      return {
        skin: 0xcc9370,
        coat: 0x293b54,
        coatSheen: 0x6988b5,
        shirt: 0xeadcc6,
        sash: 0xa6322d,
        trousers: 0x2b3040,
        leather: 0x2c1b12,
        metal: 0xd9aa50,
        hair: 0x2c1c14,
        hat: 0x8c2420,
        plume: 0xf4c97a,
        eyeGlow: 0x284359,
        eyeEmissive: 0.1,
        sclera: 0xf4ede2,
      };
    case 'castawaySwimmer':
    default:
      return {
        skin: 0xcf9772,
        coat: 0x35586c,
        coatSheen: 0x76b4cc,
        shirt: 0xefe3ce,
        sash: 0xc24938,
        trousers: 0x263544,
        leather: 0x2b1d14,
        metal: 0xd9aa50,
        hair: 0x2b1a12,
        hat: 0xb84634,
        plume: 0xf4c97a,
        eyeGlow: 0x284359,
        eyeEmissive: 0.08,
        sclera: 0xf4ede2,
      };
  }
}

interface CharacterMaterials {
  skin: THREE.MeshPhysicalMaterial;
  coat: THREE.MeshPhysicalMaterial;
  shirt: THREE.MeshStandardMaterial;
  sash: THREE.MeshPhysicalMaterial;
  trousers: THREE.MeshStandardMaterial;
  leather: THREE.MeshPhysicalMaterial;
  metal: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  hat: THREE.MeshPhysicalMaterial;
  plume: THREE.MeshPhysicalMaterial;
  sclera: THREE.MeshStandardMaterial;
  eye: THREE.MeshPhysicalMaterial;
}

function createCharacterMaterials(pal: CharacterPalette): CharacterMaterials {
  const tex = getCharacterPbrTextures();
  const clothMaps = createClothDetailMaps();
  const transparent = Boolean(pal.transparent);
  const opacity = pal.opacity ?? 1;
  return {
    skin: new THREE.MeshPhysicalMaterial({
      color: pal.skin,
      map: tex.skinAlbedo,
      roughness: 0.56,
      metalness: 0.02,
      sheen: 0.32,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color(0xff8060),
      transparent,
      opacity,
    }),
    coat: new THREE.MeshPhysicalMaterial({
      color: pal.coat,
      roughness: 0.62,
      metalness: 0.08,
      normalMap: clothMaps.normalMap,
      normalScale: new THREE.Vector2(0.58, 0.58),
      roughnessMap: clothMaps.roughnessMap,
      bumpMap: tex.clothBump,
      bumpScale: 0.012,
      sheen: 0.92,
      sheenRoughness: 0.38,
      sheenColor: new THREE.Color(pal.coatSheen),
      clearcoat: 0.1,
      side: THREE.DoubleSide,
      transparent,
      opacity,
      emissive: new THREE.Color(pal.coatEmissive ?? 0x000000),
      emissiveIntensity: pal.coatEmissiveIntensity ?? 0,
    }),
    shirt: new THREE.MeshStandardMaterial({
      color: pal.shirt,
      roughness: 0.8,
      metalness: 0.02,
      bumpMap: tex.clothBump,
      bumpScale: 0.008,
      transparent,
      opacity,
    }),
    sash: new THREE.MeshPhysicalMaterial({
      color: pal.sash,
      roughness: 0.44,
      metalness: 0.06,
      normalMap: clothMaps.normalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: clothMaps.roughnessMap,
      bumpMap: tex.clothBump,
      bumpScale: 0.009,
      sheen: 0.94,
      sheenColor: new THREE.Color(pal.sash),
      side: THREE.DoubleSide,
      transparent,
      opacity,
    }),
    trousers: new THREE.MeshStandardMaterial({
      color: pal.trousers,
      roughness: 0.78,
      metalness: 0.04,
      bumpMap: tex.clothBump,
      bumpScale: 0.008,
      transparent,
      opacity,
    }),
    leather: new THREE.MeshPhysicalMaterial({
      color: pal.leather,
      roughness: 0.4,
      metalness: 0.14,
      bumpMap: tex.leatherBump,
      bumpScale: 0.014,
      clearcoat: 0.24,
      clearcoatRoughness: 0.45,
      transparent,
      opacity,
    }),
    metal: new THREE.MeshStandardMaterial({
      color: pal.metal,
      roughness: 0.25,
      metalness: 0.88,
      bumpMap: tex.metalBump,
      bumpScale: 0.008,
      emissive: new THREE.Color(pal.metal),
      emissiveIntensity: 0.16,
      transparent,
      opacity,
    }),
    steel: new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      roughness: 0.18,
      metalness: 0.94,
      emissive: new THREE.Color(0x9ab8d8),
      emissiveIntensity: 0.12,
      transparent,
      opacity,
    }),
    hair: new THREE.MeshStandardMaterial({
      color: pal.hair,
      roughness: 0.86,
      metalness: 0.04,
      bumpMap: tex.leatherBump,
      bumpScale: 0.01,
      transparent,
      opacity,
    }),
    hat: new THREE.MeshPhysicalMaterial({
      color: pal.hat,
      roughness: 0.62,
      metalness: 0.06,
      normalMap: clothMaps.normalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      bumpMap: tex.clothBump,
      bumpScale: 0.011,
      sheen: 0.68,
      sheenColor: new THREE.Color(pal.coatSheen),
      transparent,
      opacity,
    }),
    plume: new THREE.MeshPhysicalMaterial({
      color: pal.plume,
      roughness: 0.44,
      sheen: 0.94,
      sheenColor: new THREE.Color(pal.plume),
      emissive: new THREE.Color(pal.plume),
      emissiveIntensity: pal.eyeEmissive > 1 ? 0.52 : 0.18,
      transparent,
      opacity,
    }),
    sclera: new THREE.MeshStandardMaterial({
      color: pal.sclera,
      roughness: 0.35,
      emissive: new THREE.Color(pal.eyeEmissive > 1 ? pal.eyeGlow : 0x000000),
      emissiveIntensity: pal.eyeEmissive > 1 ? 0.35 : 0,
    }),
    eye: new THREE.MeshPhysicalMaterial({
      color: pal.eyeGlow,
      map: tex.eyeIris,
      emissive: new THREE.Color(pal.eyeGlow),
      emissiveIntensity: pal.eyeEmissive,
      roughness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    }),
  };
}

const sharedRoleMaterialsCache = new Map<CharacterRole, CharacterMaterials>();

function getOrCreateCharacterMaterials(role: CharacterRole, pal: CharacterPalette): CharacterMaterials {
  const hasMutableMaterials =
    role === 'heroCaptain' ||
    role === 'bossAdmiral1' ||
    role === 'bossAdmiral2' ||
    role === 'bossAdmiral3';
  if (!hasMutableMaterials) {
    const existing = sharedRoleMaterialsCache.get(role);
    if (existing) return existing;
    const created = markSharedAssets(createCharacterMaterials(pal));
    sharedRoleMaterialsCache.set(role, created);
    return created;
  }
  return createCharacterMaterials(pal);
}

interface ArticulatedHandRig {
  wristPivot: THREE.Group;
  thumbPivot: THREE.Group;
  indexPivot: THREE.Group;
  fingersPivot: THREE.Group;
  drawnPistol?: THREE.Group;
  muzzleFlash?: THREE.Mesh;
}

interface ArticulatedHumanoid {
  root: THREE.Group;
  hipsPivot: THREE.Group;
  lowerSpinePivot: THREE.Group;
  torsoPivot: THREE.Group;
  neckPivot: THREE.Group;
  headPivot: THREE.Group;
  jawPivot: THREE.Group;
  upperLip: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  leftEyePivot: THREE.Group;
  rightEyePivot: THREE.Group;
  leftEyelid: THREE.Mesh;
  rightEyelid: THREE.Mesh;
  plumePivot: THREE.Group;
  capeMesh?: THREE.Mesh;
  capeSim?: CapeClothSim;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftHand: ArticulatedHandRig;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightHand: ArticulatedHandRig;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
  mats: CharacterMaterials;
  smoothedPose?: CharacterPoseSolution;
}

type PropHoldMode = 'helm' | 'cutlass' | 'spyglass' | 'rammer' | 'lantern' | 'pistol' | 'none';

function buildHumanoidRig(
  role: CharacterRole,
  options: {
    scale?: number;
    leftProp?: PropHoldMode;
    rightProp?: PropHoldMode;
    crewHatStyle?: 'tricorn' | 'bandana' | 'crown';
    withBeard?: boolean;
    withCape?: boolean;
    withPauldrons?: boolean;
    withSpikes?: boolean;
    allowDrawnPistol?: boolean;
  } = {},
): ArticulatedHumanoid {
  const g = getCrewGeos();
  const pal = getRolePalette(role);
  const mats = getOrCreateCharacterMaterials(role, pal);
  const isOfficer =
    role === 'heroCaptain' ||
    role === 'enemyCaptain' ||
    role === 'bossAdmiral1' ||
    role === 'bossAdmiral2' ||
    role === 'bossAdmiral3' ||
    role === 'wraithCaptain' ||
    role === 'fireshipCaptain' ||
    role === 'mortarCaptain' ||
    role === 'healerCaptain' ||
    role === 'merchantCaptain';

  const root = new THREE.Group();
  root.scale.setScalar(options.scale ?? 1.0);

  // Heroic anatomical base (~1.54m at scale=1.0 -> 1.72m hero captain at scale=1.12):
  // Hips sit at y = 0.68 so boots rest flush on deck y = 0
  const hipsPivot = new THREE.Group();
  hipsPivot.position.set(0, 0.68, 0);
  root.add(hipsPivot);

  const pelvis = new THREE.Mesh(g.pelvis, mats.trousers);
  pelvis.castShadow = true;
  hipsPivot.add(pelvis);

  const sash = new THREE.Mesh(g.sash, mats.sash);
  sash.position.set(0, 0.072, 0);
  hipsPivot.add(sash);

  const buckle = new THREE.Mesh(g.beltBuckle, mats.metal);
  buckle.position.set(0, 0.072, -0.145);
  hipsPivot.add(buckle);

  // Draped sash tails + officer hip scabbard hanging cleanly along left hip (-X)
  if (isOfficer) {
    const tail1 = new THREE.Mesh(g.sashTail, mats.sash);
    tail1.rotation.x = Math.PI + 0.08;
    tail1.rotation.z = 0.22;
    tail1.position.set(-0.14, -0.09, -0.04);
    const tail2 = new THREE.Mesh(g.sashTail, mats.sash);
    tail2.scale.set(0.82, 0.78, 0.82);
    tail2.rotation.x = Math.PI + 0.14;
    tail2.rotation.z = 0.34;
    tail2.position.set(-0.16, -0.07, 0.02);
    const scabbard = new THREE.Mesh(g.scabbard, mats.leather);
    scabbard.rotation.x = -0.58;
    scabbard.rotation.z = 0.24;
    scabbard.position.set(-0.165, -0.16, 0.08);
    hipsPivot.add(tail1, tail2, scabbard);
  }

  // 3-joint Articulated Legs: hip -> knee -> ankle (boots anchored cleanly at y = 0 in root space)
  const buildLeg = (side: -1 | 1): { hip: THREE.Group; knee: THREE.Group; ankle: THREE.Group } => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.092, -0.03, 0);

    const thigh = new THREE.Mesh(g.thigh, mats.trousers);
    thigh.position.set(0, -0.165, 0);
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.33, 0);
    hip.add(knee);

    const kneeCap = new THREE.Mesh(g.knee, mats.trousers);
    kneeCap.position.set(0, 0, -0.008);
    knee.add(kneeCap);

    const shin = new THREE.Mesh(g.shin, mats.trousers);
    shin.position.set(0, -0.11, 0);
    knee.add(shin);

    const bootShaft = new THREE.Mesh(g.bootShaft, mats.leather);
    bootShaft.position.set(0, -0.13, 0);
    bootShaft.castShadow = true;
    knee.add(bootShaft);

    if (isOfficer) {
      const cuff = new THREE.Mesh(g.bootCuff, mats.leather);
      cuff.position.set(0, 0.015, 0);
      knee.add(cuff);
    }

    const ankle = new THREE.Group();
    ankle.position.set(0, -0.265, 0);
    knee.add(ankle);

    const ankleJoint = new THREE.Mesh(g.ankle, mats.leather);
    ankle.add(ankleJoint);

    if (isOfficer) {
      const bootBuckle = new THREE.Mesh(g.bootBuckle, mats.metal);
      bootBuckle.position.set(0, 0.01, -0.06);
      ankle.add(bootBuckle);
    }

    const bootHeel = new THREE.Mesh(g.bootHeel, mats.leather);
    bootHeel.position.set(0, -0.03, 0.025);
    const bootFoot = new THREE.Mesh(g.bootFoot, mats.leather);
    bootFoot.position.set(0, -0.021, -0.048);
    bootFoot.castShadow = true;
    ankle.add(bootHeel, bootFoot);

    hipsPivot.add(hip);
    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Lower spine + upper torso & tailored double-breasted naval frock coat
  const lowerSpinePivot = new THREE.Group();
  lowerSpinePivot.position.set(0, 0.06, 0);
  hipsPivot.add(lowerSpinePivot);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.025, 0);
  lowerSpinePivot.add(torsoPivot);

  const chestMesh = new THREE.Mesh(g.torso, isOfficer ? mats.coat : mats.shirt);
  chestMesh.position.set(0, 0.22, 0);
  chestMesh.scale.set(1.08, 1.0, 0.78);
  chestMesh.castShadow = true;
  chestMesh.receiveShadow = true;
  torsoPivot.add(chestMesh);

  if (isOfficer) {
    // Layered waistcoat, ruffled linen shirt neckcloth, gold lapels & buttons, baldric + flintlock
    const waistcoat = new THREE.Mesh(g.waistcoat, mats.shirt);
    waistcoat.position.set(0, 0.19, -0.015);
    waistcoat.scale.set(0.84, 0.96, 0.76);
    torsoPivot.add(waistcoat);

    const cravat = new THREE.Mesh(g.cravat, mats.shirt);
    cravat.rotation.x = Math.PI;
    cravat.position.set(0, 0.36, -0.118);
    const ruffle = new THREE.Mesh(g.ruffle, mats.shirt);
    ruffle.position.set(0, 0.405, -0.08);
    ruffle.rotation.x = Math.PI * 0.42;
    torsoPivot.add(cravat, ruffle);

    for (const s of [-1, 1]) {
      const lapel = new THREE.Mesh(g.coatLapel, mats.metal);
      lapel.position.set(s * 0.082, 0.25, -0.132);
      lapel.rotation.z = s * -0.17;
      lapel.rotation.y = s * 0.22;
      torsoPivot.add(lapel);
    }
    for (let b = 0; b < 4; b += 1) {
      for (const s of [-1, 1]) {
        const btn = new THREE.Mesh(g.button, mats.metal);
        btn.position.set(s * 0.056, 0.09 + b * 0.072, -0.142);
        torsoPivot.add(btn);
      }
    }

    // Diagonal leather chest baldric + tucked flintlock pistol
    const baldric = new THREE.Mesh(g.baldric, mats.leather);
    baldric.position.set(0, 0.23, 0);
    baldric.rotation.z = 0.62;
    baldric.scale.set(1.12, 1.0, 0.84);
    torsoPivot.add(baldric);

    const pistolGroup = new THREE.Group();
    pistolGroup.position.set(0.068, 0.16, -0.148);
    pistolGroup.rotation.z = 0.62;
    const pGrip = new THREE.Mesh(g.pistolGrip, mats.leather);
    pGrip.position.set(0, 0.045, 0);
    pGrip.rotation.z = -0.35;
    const pBarrel = new THREE.Mesh(g.pistolBarrel, mats.metal);
    pBarrel.position.set(0, -0.045, -0.008);
    pistolGroup.add(pGrip, pBarrel);
    torsoPivot.add(pistolGroup);

    // Sweeping flared coattails (opening centered forward -Z around legs)
    const coatSkirt = new THREE.Mesh(g.coatSkirtBack, mats.coat);
    coatSkirt.position.set(0, -0.16, 0.025);
    coatSkirt.rotation.y = Math.PI;
    coatSkirt.castShadow = true;
    torsoPivot.add(coatSkirt);
  } else {
    // Sailor waistcoat vest over linen shirt
    const vest = new THREE.Mesh(g.torso, mats.coat);
    vest.position.set(0, 0.21, 0.006);
    vest.scale.set(1.1, 0.86, 0.81);
    torsoPivot.add(vest);
  }

  let capeMesh: THREE.Mesh | undefined;
  let capeSim: CapeClothSim | undefined;
  if (options.withCape) {
    const collar = new THREE.Mesh(g.capeCollar, mats.sash);
    collar.rotation.x = Math.PI * 0.45;
    collar.rotation.z = -Math.PI * 0.14;
    collar.position.set(0, 0.415, 0.01);
    torsoPivot.add(collar);

    const capeGeo = g.cape.clone();
    const posAttr = capeGeo.attributes.position as THREE.BufferAttribute;
    posAttr.setUsage(THREE.DynamicDrawUsage);
    capeSim = createCapeClothSimFromPositions(posAttr.array, 7, 9);
    capeMesh = new THREE.Mesh(capeGeo, mats.sash);
    capeMesh.position.set(0, 0.04, 0.165);
    capeMesh.rotation.x = 0.08;
    capeMesh.castShadow = true;
    torsoPivot.add(capeMesh);
  }

  // Arms with shoulder -> elbow -> wrist -> palm + articulated thumb, index trigger finger & curled fingers
  const buildArm = (
    side: -1 | 1,
    prop: PropHoldMode,
  ): { shoulder: THREE.Group; elbow: THREE.Group; handRig: ArticulatedHandRig } => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.218, 0.395, 0);

    if (options.withPauldrons) {
      const pauldron = new THREE.Mesh(g.pauldron, mats.metal);
      pauldron.position.set(side * 0.014, 0.025, 0);
      pauldron.scale.set(1.1, 0.72, 1.15);
      pauldron.castShadow = true;
      shoulder.add(pauldron);

      const fringe = new THREE.Mesh(g.epauletteFringe, mats.metal);
      fringe.position.set(side * 0.022, -0.028, 0);
      fringe.rotation.y = side > 0 ? -Math.PI * 0.15 : Math.PI * 0.85;
      shoulder.add(fringe);

      if (options.withSpikes) {
        const spike = new THREE.Mesh(g.pauldronSpike, mats.metal);
        spike.position.set(side * 0.042, 0.115, 0);
        spike.rotation.z = side * -0.45;
        shoulder.add(spike);
      }
    }

    const upper = new THREE.Mesh(g.upperArm, isOfficer ? mats.coat : mats.shirt);
    upper.position.set(0, -0.125, 0);
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.25, 0);
    shoulder.add(elbow);

    const lower = new THREE.Mesh(g.forearm, isOfficer ? mats.coat : mats.shirt);
    lower.position.set(0, -0.11, 0);
    lower.castShadow = true;
    elbow.add(lower);

    if (isOfficer) {
      const cuff = new THREE.Mesh(g.cuff, mats.metal);
      cuff.position.set(0, -0.195, 0);
      elbow.add(cuff);
    }

    const wristPivot = new THREE.Group();
    wristPivot.position.set(0, -0.225, 0);
    elbow.add(wristPivot);

    const wristMesh = new THREE.Mesh(g.wrist, mats.skin);
    const palm = new THREE.Mesh(g.palm, mats.skin);
    palm.position.set(0, -0.028, 0);
    wristPivot.add(wristMesh, palm);

    const thumbPivot = new THREE.Group();
    thumbPivot.position.set(-side * 0.026, -0.018, -0.014);
    const thumb = new THREE.Mesh(g.thumb, mats.skin);
    thumb.position.set(0, -0.018, -0.008);
    thumb.rotation.z = side * 0.42;
    thumbPivot.add(thumb);
    wristPivot.add(thumbPivot);

    const indexPivot = new THREE.Group();
    indexPivot.position.set(-side * 0.014, -0.056, -0.012);
    const indexMesh = new THREE.Mesh(g.indexFinger, mats.skin);
    indexMesh.position.set(0, -0.016, 0);
    indexPivot.add(indexMesh);
    wristPivot.add(indexPivot);

    const fingersPivot = new THREE.Group();
    fingersPivot.position.set(side * 0.01, -0.056, -0.004);
    const fingersMesh = new THREE.Mesh(g.fingersBlock, mats.skin);
    fingersMesh.position.set(0, -0.018, 0);
    fingersPivot.add(fingersMesh);
    wristPivot.add(fingersPivot);

    let drawnPistol: THREE.Group | undefined;
    let muzzleFlash: THREE.Mesh | undefined;
    if (prop === 'pistol' || (side === -1 && options.allowDrawnPistol)) {
      drawnPistol = new THREE.Group();
      drawnPistol.position.set(0, -0.048, -0.022);
      const dGrip = new THREE.Mesh(g.pistolGrip, mats.leather);
      dGrip.position.set(0, 0.008, 0.018);
      dGrip.rotation.x = 1.25;
      const dBarrel = new THREE.Mesh(g.pistolBarrel, mats.metal);
      dBarrel.position.set(0, -0.085, -0.022);
      muzzleFlash = new THREE.Mesh(g.muzzleFlash, getSharedMuzzleFlashMat());
      muzzleFlash.rotation.x = Math.PI;
      muzzleFlash.position.set(0, -0.22, -0.022);
      muzzleFlash.visible = false;
      drawnPistol.add(dGrip, dBarrel, muzzleFlash);
      drawnPistol.visible = prop === 'pistol';
      wristPivot.add(drawnPistol);
    }

    if (prop === 'cutlass') {
      const cutlassGroup = new THREE.Group();
      cutlassGroup.position.set(0, -0.042, -0.022);
      // Point sabre along -Z forward out of the gripped hand
      cutlassGroup.rotation.x = -Math.PI * 0.48;

      const hilt = new THREE.Mesh(g.hilt, mats.leather);
      const pommel = new THREE.Mesh(g.pommel, mats.metal);
      pommel.position.set(0, -0.082, 0);
      const bow = new THREE.Mesh(g.knuckleBow, mats.metal);
      bow.rotation.y = Math.PI * 0.5;
      bow.position.set(0, 0.01, -0.02);
      const blade = new THREE.Mesh(g.curvedBlade, mats.steel);
      blade.position.set(0, 0.07, 0);
      blade.castShadow = true;
      cutlassGroup.add(hilt, pommel, bow, blade);
      wristPivot.add(cutlassGroup);
    } else if (prop === 'spyglass') {
      const scopeGroup = new THREE.Group();
      scopeGroup.position.set(0, -0.032, -0.05);
      scopeGroup.rotation.x = -Math.PI * 0.46;
      const sOuter = new THREE.Mesh(g.spyglassOuter, mats.leather);
      sOuter.position.set(0, 0.06, 0);
      const sMid = new THREE.Mesh(g.spyglassMid, mats.metal);
      sMid.position.set(0, 0.21, 0);
      const sTip = new THREE.Mesh(g.spyglassTip, mats.metal);
      sTip.position.set(0, 0.34, 0);
      scopeGroup.add(sOuter, sMid, sTip);
      wristPivot.add(scopeGroup);
    } else if (prop === 'rammer') {
      const staff = new THREE.Mesh(g.rammerStaff, mats.leather);
      staff.rotation.x = Math.PI * 0.42;
      staff.position.set(0, -0.02, -0.28);
      const head = new THREE.Mesh(g.rammerHead, mats.shirt);
      head.rotation.x = Math.PI * 0.42;
      head.position.set(0, 0.16, -0.84);
      wristPivot.add(staff, head);
    } else if (prop === 'lantern') {
      const staff = new THREE.Mesh(g.rammerStaff, mats.metal);
      staff.position.set(0, 0.18, -0.045);
      const cage = new THREE.Mesh(g.lanternCage, mats.metal);
      cage.position.set(0, 0.85, -0.045);
      const orb = new THREE.Mesh(g.lanternOrb, mats.eye);
      orb.position.set(0, 0.85, -0.045);
      wristPivot.add(staff, cage, orb);
    }

    torsoPivot.add(shoulder);
    return {
      shoulder,
      elbow,
      handRig: {
        wristPivot,
        thumbPivot,
        indexPivot,
        fingersPivot,
        drawnPistol,
        muzzleFlash,
      },
    };
  };

  const leftArm = buildArm(-1, options.leftProp ?? 'none');
  const rightArm = buildArm(1, options.rightProp ?? 'none');

  // Sculpted Realistic Head with Neck Pivot, Eye Tracking, Blinking Eyelids, Furrowing Brows & Jaw/Lip Mimics
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.45, 0);
  torsoPivot.add(neckPivot);

  const neck = new THREE.Mesh(g.neck, mats.skin);
  neck.position.set(0, 0.038, 0);
  neckPivot.add(neck);

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.075, 0);
  neckPivot.add(headPivot);

  const cranium = new THREE.Mesh(g.head, mats.skin);
  cranium.position.set(0, 0.07, 0);
  cranium.scale.set(0.92, 1.08, 0.96);
  cranium.castShadow = true;
  headPivot.add(cranium);

  for (const s of [-1, 1]) {
    const cheek = new THREE.Mesh(g.cheek, mats.skin);
    cheek.position.set(s * 0.056, 0.053, -0.068);
    const ear = new THREE.Mesh(g.ear, mats.skin);
    ear.scale.set(0.5, 1.2, 0.85);
    ear.position.set(s * 0.098, 0.063, 0.008);
    const hairLock = new THREE.Mesh(g.hairLock, mats.hair);
    hairLock.position.set(s * 0.086, 0.005, 0.042);
    hairLock.rotation.z = s * 0.14;
    headPivot.add(cheek, ear, hairLock);
  }

  const nose = new THREE.Mesh(g.nose, mats.skin);
  nose.rotation.x = -Math.PI * 0.42;
  nose.position.set(0, 0.063, -0.105);
  headPivot.add(nose);

  const upperLip = new THREE.Mesh(g.lip, mats.skin);
  upperLip.position.set(0, 0.032, -0.092);
  headPivot.add(upperLip);

  // Articulated Brows (independent height & inward anger furrow)
  const leftBrow = new THREE.Mesh(g.browHalf, mats.hair);
  leftBrow.position.set(-0.036, 0.098, -0.088);
  const rightBrow = new THREE.Mesh(g.browHalf, mats.hair);
  rightBrow.position.set(0.036, 0.098, -0.088);
  headPivot.add(leftBrow, rightBrow);

  // Articulated Eyes (saccadic iris+pupil pivots + upper blinking eyelids)
  const makeEye = (side: -1 | 1): { eyePivot: THREE.Group; eyelid: THREE.Mesh } => {
    const sclera = new THREE.Mesh(g.eyeSclera, mats.sclera);
    sclera.scale.set(1.08, 0.84, 0.72);
    sclera.position.set(side * 0.038, 0.078, -0.088);
    headPivot.add(sclera);

    const eyePivot = new THREE.Group();
    eyePivot.position.set(side * 0.038, 0.078, -0.09);
    const iris = new THREE.Mesh(g.eyeIris, mats.eye);
    iris.position.set(0, 0, -0.009);
    // SphereGeometry places UV u=0.5 along +X; rotate +90deg around Y so radial iris faces straight ahead (-Z)
    iris.rotation.y = Math.PI * 0.5;
    const pupil = new THREE.Mesh(g.eyePupil, mats.hair);
    pupil.position.set(0, 0, -0.014);
    eyePivot.add(iris, pupil);
    headPivot.add(eyePivot);

    const eyelid = new THREE.Mesh(g.eyelid, mats.skin);
    eyelid.position.set(side * 0.038, 0.081, -0.088);
    eyelid.scale.set(1.12, 0.92, 0.86);
    headPivot.add(eyelid);
    return { eyePivot, eyelid };
  };

  const leftEye = makeEye(-1);
  const rightEye = makeEye(1);

  // Articulated Jaw Pivot (jaw, lower lip & beard swing during shouts/dialogue)
  const jawPivot = new THREE.Group();
  jawPivot.position.set(0, 0.025, -0.02);
  headPivot.add(jawPivot);

  const jaw = new THREE.Mesh(g.jaw, mats.skin);
  jaw.position.set(0, -0.01, -0.01);
  jawPivot.add(jaw);

  const lowerLip = new THREE.Mesh(g.lip, mats.skin);
  lowerLip.position.set(0, -0.004, -0.07);
  jawPivot.add(lowerLip);

  if (options.withBeard) {
    const mustache = new THREE.Mesh(g.mustache, mats.hair);
    mustache.position.set(0, 0.036, -0.098);
    headPivot.add(mustache);

    const beard = new THREE.Mesh(g.beard, mats.hair);
    beard.rotation.x = Math.PI + 0.12;
    beard.position.set(0, -0.068, -0.048);
    jawPivot.add(beard);

    if (isOfficer) {
      for (const s of [-1, 1]) {
        const braid = new THREE.Mesh(g.beardBraid, mats.hair);
        braid.position.set(s * 0.034, -0.085, -0.062);
        braid.rotation.z = s * -0.12;
        const ring = new THREE.Mesh(g.button, mats.metal);
        ring.scale.set(1.4, 0.8, 1.4);
        ring.position.set(s * 0.036, -0.125, -0.062);
        jawPivot.add(braid, ring);
      }
    }
  }

  const plumePivot = new THREE.Group();
  plumePivot.position.set(-0.082, 0.21, 0.035);
  headPivot.add(plumePivot);

  const hatStyle = options.crewHatStyle ?? (isOfficer ? 'tricorn' : 'bandana');
  if (hatStyle === 'tricorn' || hatStyle === 'crown') {
    const crown = new THREE.Mesh(g.hatCrown, mats.hat);
    crown.position.set(0, 0.167, 0);
    crown.castShadow = true;
    headPivot.add(crown);

    const band = new THREE.Mesh(g.hatBand, mats.sash);
    band.position.set(0, 0.13, 0);
    headPivot.add(band);

    const brim = new THREE.Mesh(g.hatBrim, mats.hat);
    brim.position.set(0, 0.12, 0);
    brim.castShadow = true;
    headPivot.add(brim);

    for (let f = 0; f < 3; f += 1) {
      const a = (f / 3) * Math.PI * 2 + Math.PI;
      const wing = new THREE.Mesh(g.hatWing, mats.hat);
      wing.position.set(Math.sin(a) * 0.158, 0.157, Math.cos(a) * 0.158);
      wing.rotation.y = a;
      wing.rotation.x = 0.44;
      wing.castShadow = true;

      const piping = new THREE.Mesh(g.hatTrimPiping, mats.metal);
      piping.position.set(Math.sin(a) * 0.165, 0.2, Math.cos(a) * 0.165);
      piping.rotation.y = a;
      piping.rotation.x = 0.44;
      headPivot.add(wing, piping);
    }

    const cockade = new THREE.Mesh(g.hatCockade, mats.metal);
    cockade.position.set(-0.098, 0.17, -0.088);
    headPivot.add(cockade);

    if (hatStyle === 'crown') {
      for (let sp = 0; sp < 5; sp += 1) {
        const a = (sp / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(g.crownSpike, mats.metal);
        spike.position.set(Math.sin(a) * 0.105, 0.27, Math.cos(a) * 0.105);
        spike.rotation.z = -Math.sin(a) * 0.18;
        spike.rotation.x = Math.cos(a) * 0.18;
        headPivot.add(spike);
      }
    }

    const plume1 = new THREE.Mesh(g.plumeBase, mats.plume);
    plume1.rotation.z = 0.48;
    plume1.rotation.x = -0.38;
    plume1.position.set(-0.036, 0.072, 0.058);
    const plume2 = new THREE.Mesh(g.plumeTip, mats.plume);
    plume2.rotation.z = 0.72;
    plume2.rotation.x = -0.58;
    plume2.position.set(-0.108, 0.145, 0.155);
    const plume3 = new THREE.Mesh(g.plumeTip, mats.plume);
    plume3.scale.setScalar(0.76);
    plume3.rotation.z = 0.96;
    plume3.rotation.x = -0.82;
    plume3.position.set(-0.168, 0.168, 0.242);
    plumePivot.add(plume1, plume2, plume3);
  } else {
    const wrap = new THREE.Mesh(g.hatCrown, mats.hat);
    wrap.scale.set(1.02, 0.72, 1.02);
    wrap.position.set(0, 0.13, 0);
    const tail = new THREE.Mesh(g.bandanaTail, mats.hat);
    tail.rotation.x = 1.15;
    tail.position.set(0.035, 0.085, 0.145);
    headPivot.add(wrap, tail);
  }

  return {
    root,
    hipsPivot,
    lowerSpinePivot,
    torsoPivot,
    neckPivot,
    headPivot,
    jawPivot,
    upperLip,
    leftBrow,
    rightBrow,
    leftEyePivot: leftEye.eyePivot,
    rightEyePivot: rightEye.eyePivot,
    leftEyelid: leftEye.eyelid,
    rightEyelid: rightEye.eyelid,
    plumePivot,
    capeMesh,
    capeSim,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftHand: leftArm.handRig,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightHand: rightArm.handRig,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
    mats,
  };
}

interface CapeClothUpdateContext {
  dt: number;
  time: number;
  speed: number;
  turnInput: number;
  shipRoll: number;
  surgeY: number;
  combatIntensity: number;
  camDist: number;
  windAngleRelative?: number;
}

const SCRATCH_KIN_INPUT: CharacterKinematicsInput = {
  time: 0,
  mode: 'idleBrace',
  speed: 0,
  wheelAngle: 0,
  turnInput: 0,
  shipRoll: 0,
  surgeY: 0,
  combatIntensity: 0,
  moraleRatio: 0.78,
  broadsideOrderProgress: 0,
  broadsideSide: 'both',
  fencingProgress: 0,
  shootProgress: 0,
  seedOffset: 0,
  rescueHail: false,
};
const SCRATCH_POSE = createPoseScratch();
const SCRATCH_CLOTH_CONTEXT: CapeClothUpdateContext = {
  dt: 0,
  time: 0,
  speed: 0,
  turnInput: 0,
  shipRoll: 0,
  surgeY: 0,
  combatIntensity: 0,
  camDist: 0,
  windAngleRelative: undefined,
};
const SCRATCH_CLOTH_STEP = {
  dt: 0,
  time: 0,
  shipSpeed: 0,
  turnInput: 0,
  shipRoll: 0,
  surgeY: 0,
  windAngleRelative: undefined as number | undefined,
  combatIntensity: 0,
};

function applyPoseToHumanoid(
  rig: ArticulatedHumanoid,
  pose: CharacterPoseSolution,
  pistolDrawn = false,
  clothContext?: CapeClothUpdateContext,
  smoothDt?: number,
  shootProgress = 0,
  camDist = 0,
): void {
  let activePose = pose;
  if (smoothDt !== undefined) {
    if (!rig.smoothedPose) {
      rig.smoothedPose = createPoseScratch();
      blendCharacterPoseInPlace(rig.smoothedPose, pose, 1);
    } else {
      const alpha = 1 - Math.exp(-15 * Math.min(0.05, Math.max(0.002, smoothDt)));
      blendCharacterPoseInPlace(rig.smoothedPose, pose, alpha);
    }
    activePose = rig.smoothedPose;
  }

  rig.hipsPivot.position.y = activePose.hipsPosY;
  rig.hipsPivot.position.z = activePose.hipsPosZ;
  rig.hipsPivot.rotation.set(activePose.hipsRot.x, activePose.hipsRot.y, activePose.hipsRot.z);

  rig.lowerSpinePivot.rotation.set(
    activePose.lowerSpineRot.x,
    activePose.lowerSpineRot.y,
    activePose.lowerSpineRot.z,
  );
  rig.torsoPivot.rotation.set(
    activePose.upperTorsoRot.x,
    activePose.upperTorsoRot.y,
    activePose.upperTorsoRot.z,
  );
  rig.neckPivot.rotation.set(activePose.neckRot.x, activePose.neckRot.y, activePose.neckRot.z);
  rig.headPivot.rotation.set(activePose.headRot.x, activePose.headRot.y, activePose.headRot.z);

  // Legs (hip -> knee -> ankle)
  rig.leftHip.rotation.set(activePose.leftHipRot.x, activePose.leftHipRot.y, activePose.leftHipRot.z);
  rig.leftKnee.rotation.x = activePose.leftKneeRotX;
  rig.leftAnkle.rotation.x = activePose.leftAnkleRotX;

  rig.rightHip.rotation.set(activePose.rightHipRot.x, activePose.rightHipRot.y, activePose.rightHipRot.z);
  rig.rightKnee.rotation.x = activePose.rightKneeRotX;
  rig.rightAnkle.rotation.x = activePose.rightAnkleRotX;

  // Arms & Articulated Hands / Fingers / Drawn Pistol
  rig.leftShoulder.rotation.set(
    activePose.leftShoulderRot.x,
    activePose.leftShoulderRot.y,
    activePose.leftShoulderRot.z,
  );
  rig.leftElbow.rotation.x = activePose.leftElbowRotX;
  rig.leftHand.wristPivot.rotation.set(
    activePose.leftHand.wrist.x,
    activePose.leftHand.wrist.y,
    activePose.leftHand.wrist.z,
  );
  const showMicroDetails = camDist <= 30;
  if (showMicroDetails) {
    rig.leftHand.thumbPivot.rotation.x = activePose.leftHand.thumbCurl * 0.72;
    rig.leftHand.indexPivot.rotation.x = activePose.leftHand.indexCurl * 1.1;
    rig.leftHand.fingersPivot.rotation.x = activePose.leftHand.fingersCurl * 1.05;
  }
  if (rig.leftHand.drawnPistol) {
    rig.leftHand.drawnPistol.visible = pistolDrawn;
    if (rig.leftHand.muzzleFlash) {
      const flashActive = pistolDrawn && shootProgress > 0.04 && shootProgress < 0.24;
      rig.leftHand.muzzleFlash.visible = flashActive;
      if (flashActive) {
        const pulse = 1 - (shootProgress - 0.04) / 0.2;
        rig.leftHand.muzzleFlash.scale.set(0.8 + pulse * 0.6, 0.9 + pulse * 0.7, 0.8 + pulse * 0.6);
      }
    }
  }

  rig.rightShoulder.rotation.set(
    activePose.rightShoulderRot.x,
    activePose.rightShoulderRot.y,
    activePose.rightShoulderRot.z,
  );
  rig.rightElbow.rotation.x = activePose.rightElbowRotX;
  rig.rightHand.wristPivot.rotation.set(
    activePose.rightHand.wrist.x,
    activePose.rightHand.wrist.y,
    activePose.rightHand.wrist.z,
  );
  if (showMicroDetails) {
    rig.rightHand.thumbPivot.rotation.x = activePose.rightHand.thumbCurl * 0.72;
    rig.rightHand.indexPivot.rotation.x = activePose.rightHand.indexCurl * 1.1;
    rig.rightHand.fingersPivot.rotation.x = activePose.rightHand.fingersCurl * 1.05;
  }

  // Secondary Wind & Verlet Cloth Physics (LOD-gated when visible within 105m)
  rig.plumePivot.rotation.set(activePose.plumeRot.x, activePose.plumeRot.y, activePose.plumeRot.z);
  if (rig.capeMesh) {
    if (rig.capeSim && clothContext && clothContext.camDist < 105) {
      rig.capeMesh.rotation.set(0.08, 0, activePose.capeRotZ * 0.25);
      SCRATCH_CLOTH_STEP.dt = clothContext.dt;
      SCRATCH_CLOTH_STEP.time = clothContext.time;
      SCRATCH_CLOTH_STEP.shipSpeed = clothContext.speed;
      SCRATCH_CLOTH_STEP.turnInput = clothContext.turnInput;
      SCRATCH_CLOTH_STEP.shipRoll = clothContext.shipRoll;
      SCRATCH_CLOTH_STEP.surgeY = clothContext.surgeY;
      SCRATCH_CLOTH_STEP.windAngleRelative = clothContext.windAngleRelative;
      SCRATCH_CLOTH_STEP.combatIntensity = clothContext.combatIntensity;
      stepCapeClothSim(rig.capeSim, SCRATCH_CLOTH_STEP);
      syncCapeBufferGeometry(
        rig.capeSim,
        rig.capeMesh.geometry,
        clothContext.camDist < 65,
      );
    } else {
      rig.capeMesh.rotation.x = activePose.capeRotX;
      rig.capeMesh.rotation.z = activePose.capeRotZ;
    }
  }

  // Facial Mimics: Brows, Eyelid Blinking, Saccadic Eye Tracking, Jaw & Lip Articulation (skip sub-pixel >30m)
  if (showMicroDetails) {
    const browY = 0.098 + activePose.face.browHeight * 0.02;
    rig.leftBrow.position.y = browY;
    rig.rightBrow.position.y = browY;
    rig.leftBrow.rotation.z = -activePose.face.browAnger * 0.24;
    rig.rightBrow.rotation.z = activePose.face.browAnger * 0.24;

    rig.leftEyePivot.rotation.set(activePose.face.eyePitch, activePose.face.eyeYaw, 0);
    rig.rightEyePivot.rotation.set(activePose.face.eyePitch, activePose.face.eyeYaw, 0);

    const lidClosure = (1 - activePose.face.eyelidOpen) * 1.15;
    rig.leftEyelid.rotation.x = -0.75 + lidClosure;
    rig.rightEyelid.rotation.x = -0.75 + lidClosure;

    rig.jawPivot.rotation.x = activePose.face.jawOpen * 0.42;
    rig.upperLip.position.y = 0.032 + activePose.face.lipSmile * 0.005;
    rig.upperLip.scale.x = 1 + activePose.face.lipStretch;
  }
}

export function resolveAdmiralRole(isBoss: boolean, archetype: EnemyArchetype, actId?: ActId): CharacterRole {
  if (isBoss) {
    if (actId === 3) return 'bossAdmiral3';
    if (actId === 2) return 'bossAdmiral2';
    return 'bossAdmiral1';
  }
  switch (archetype) {
    case 'fireship':
      return 'fireshipCaptain';
    case 'mortar':
      return 'mortarCaptain';
    case 'healer':
      return 'healerCaptain';
    case 'wraith':
      return 'wraithCaptain';
    default:
      return 'enemyCaptain';
  }
}

export function buildShipCrew(options: {
  isEnemy: boolean;
  isBoss: boolean;
  archetype: EnemyArchetype;
  shipClass?: ShipClassId;
  actId?: ActId;
  isConvoyEscort?: boolean;
}): BuiltShipCrew {
  const deckCharactersGroup = new THREE.Group();
  const rigLookoutGroup = new THREE.Group();
  const fineCrewGroup = new THREE.Group();
  const midCrewGroup = new THREE.Group();
  deckCharactersGroup.add(midCrewGroup);
  deckCharactersGroup.add(fineCrewGroup);

  const captainRole: CharacterRole = !options.isEnemy
    ? options.isConvoyEscort
      ? 'healerCaptain'
      : 'heroCaptain'
    : resolveAdmiralRole(options.isBoss, options.archetype, options.actId);

  const isCrownAdmiral = captainRole === 'bossAdmiral2' || captainRole === 'bossAdmiral3';
  const captain = buildHumanoidRig(captainRole, {
    scale: options.isBoss ? 1.24 : 1.12,
    leftProp: 'none',
    rightProp: !options.isEnemy && !options.isConvoyEscort ? 'cutlass' : options.isBoss ? 'cutlass' : 'spyglass',
    crewHatStyle: isCrownAdmiral ? 'crown' : 'tricorn',
    withBeard: true,
    withCape: !options.isEnemy && !options.isConvoyEscort ? true : options.isBoss,
    withPauldrons: true,
    withSpikes: options.isBoss,
    allowDrawnPistol: !options.isConvoyEscort,
  });
  // Quarterdeck planks sit cleanly at y = 1.855, behind helmStand (z=1.68) & clear of skylight (z=2.19)
  captain.root.position.set(0, 1.855, 1.98);
  midCrewGroup.add(captain.root);

  // Quartermaster / Bosun standing watch & patrolling Forecastle deck (y = 1.62)
  const crewRole: CharacterRole = options.isEnemy ? 'enemyCrew' : 'heroCrew';
  const bosun = buildHumanoidRig(crewRole, {
    scale: 1.0,
    leftProp: 'none',
    rightProp: !options.isEnemy ? 'spyglass' : 'lantern',
    crewHatStyle: 'bandana',
    withBeard: false,
  });
  bosun.root.position.set(-0.36, 1.62, -3.18);
  bosun.root.rotation.y = 0.24;
  fineCrewGroup.add(bosun.root);

  // Port & Starboard Broadside Gunners bracing & working rammers along main deck gangways (y = 1.24)
  const portGunner = buildHumanoidRig(crewRole, {
    scale: 0.98,
    leftProp: 'none',
    rightProp: 'rammer',
    crewHatStyle: 'bandana',
  });
  portGunner.root.position.set(-0.88, 1.24, 0.25);
  portGunner.root.rotation.y = Math.PI * 0.42;
  fineCrewGroup.add(portGunner.root);

  const stbdGunner = buildHumanoidRig(crewRole, {
    scale: 0.98,
    leftProp: 'none',
    rightProp: 'rammer',
    crewHatStyle: 'bandana',
  });
  stbdGunner.root.position.set(0.88, 1.24, -1.05);
  stbdGunner.root.rotation.y = -Math.PI * 0.42;
  fineCrewGroup.add(stbdGunner.root);

  // Extra fore-deck mate visible on larger hulls (Frigate / Man-o'-War / Act Boss)
  const extraDeckMate = buildHumanoidRig(crewRole, {
    scale: 1.0,
    leftProp: 'none',
    rightProp: 'cutlass',
    crewHatStyle: 'bandana',
  });
  extraDeckMate.root.position.set(0.68, 1.62, -3.22);
  extraDeckMate.root.rotation.y = -0.32;
  extraDeckMate.root.visible =
    options.isBoss ||
    options.shipClass === 'brigantine' ||
    options.shipClass === 'frigate' ||
    options.shipClass === 'manowar';
  fineCrewGroup.add(extraDeckMate.root);

  // Crow's Nest Lookout standing inside rigPivot at y = 5.76
  const lookout = buildHumanoidRig(crewRole, {
    scale: 0.92,
    leftProp: 'none',
    rightProp: 'spyglass',
    crewHatStyle: 'bandana',
  });
  lookout.root.position.set(0, 5.76, -0.35);
  rigLookoutGroup.add(lookout.root);

  let broadsideOrderTimer = 0;
  let fencingTimer = 0;
  let shootTimer = 0;
  let broadsideSide: 'port' | 'starboard' | 'both' = 'both';
  let shipDamageRatio = 1;

  return {
    deckCharactersGroup,
    rigLookoutGroup,
    setCrestStyle(crestId: ShipCrestId) {
      if (options.isEnemy || options.isConvoyEscort) return;
      const spec = SHIP_CREST_SPECS[crestId] ?? SHIP_CREST_SPECS.corsair;
      captain.mats.sash.color.setHex(spec.pennantHex);
      captain.mats.sash.sheenColor.setHex(spec.pennantHex);
      captain.mats.plume.color.setHex(spec.trimHex);
      captain.mats.plume.emissive.setHex(spec.trimHex);
      captain.mats.metal.color.setHex(spec.trimHex);
      if (crestId === 'crimson') {
        captain.mats.coat.color.setHex(0x561418);
        captain.mats.coat.sheenColor.setHex(0xd94848);
      } else if (crestId === 'ashen') {
        captain.mats.coat.color.setHex(0x282c38);
        captain.mats.coat.sheenColor.setHex(0xffb44c);
      } else if (crestId === 'abyssal') {
        captain.mats.coat.color.setHex(0x132844);
        captain.mats.coat.sheenColor.setHex(0x5ce8d8);
      } else {
        captain.mats.coat.color.setHex(0x1a263b);
        captain.mats.coat.sheenColor.setHex(0x8fb2eb);
      }
    },
    setShipClass(shipClass: ShipClassId) {
      extraDeckMate.root.visible =
        options.isBoss ||
        shipClass === 'brigantine' ||
        shipClass === 'frigate' ||
        shipClass === 'manowar';
    },
    setBossEnraged(enraged: boolean) {
      if (!options.isBoss) return;
      if (enraged) {
        captain.mats.eye.emissiveIntensity = 2.6;
        captain.mats.plume.emissiveIntensity = 0.85;
      }
    },
    setDamageState(damageRatio: number) {
      shipDamageRatio = Math.max(0, Math.min(1, damageRatio));
    },
    triggerBroadsideOrder(side: 'port' | 'starboard' | 'both') {
      broadsideOrderTimer = 1.15;
      broadsideSide = side;
      if (!options.isConvoyEscort) {
        shootTimer = Math.max(shootTimer, 0.95);
      }
    },
    triggerBoardingDuel() {
      fencingTimer = 1.55;
      broadsideOrderTimer = Math.max(broadsideOrderTimer, 1.15);
    },
    triggerPistolSalvo(side: 'port' | 'starboard' | 'both') {
      shootTimer = 0.95;
      broadsideSide = side;
    },
    update(time, dt, wheelAngle, speed, combatIntensity, camDist, extra) {
      const showMid = camDist < 105;
      const showFine = camDist < 54;
      deckCharactersGroup.visible = showMid;
      rigLookoutGroup.visible = showFine;
      fineCrewGroup.visible = showFine;
      if (!showMid) return;

      broadsideOrderTimer = Math.max(0, broadsideOrderTimer - dt);
      fencingTimer = Math.max(0, fencingTimer - dt);
      shootTimer = Math.max(0, shootTimer - dt);

      const orderProgress = broadsideOrderTimer > 0 ? 1 - broadsideOrderTimer / 1.15 : 0;
      const fenceProgress = fencingTimer > 0 ? 1 - fencingTimer / 1.55 : 0;
      const shootProgress = shootTimer > 0 ? 1 - shootTimer / 0.95 : 0;

      const surgeY = extra?.surgeY ?? 0;
      const shipRoll = extra?.roll ?? 0;
      const turnInput = extra?.turnInput ?? 0;
      const moraleRatio = extra?.moraleRatio ?? 0.78;
      const windAngleRelative = extra?.windAngleRelative;

      const captainMode: CharacterMotionMode =
        surgeY > 0.18
          ? 'jumpFlight'
          : fenceProgress > 0.01
            ? 'fencing'
            : shootProgress > 0.01
              ? 'shooting'
              : 'idleBrace';

      SCRATCH_KIN_INPUT.time = time;
      SCRATCH_KIN_INPUT.mode = captainMode;
      SCRATCH_KIN_INPUT.speed = speed;
      SCRATCH_KIN_INPUT.wheelAngle = wheelAngle;
      SCRATCH_KIN_INPUT.turnInput = turnInput;
      SCRATCH_KIN_INPUT.shipRoll = shipRoll;
      SCRATCH_KIN_INPUT.surgeY = surgeY;
      SCRATCH_KIN_INPUT.combatIntensity = combatIntensity;
      SCRATCH_KIN_INPUT.moraleRatio = moraleRatio;
      SCRATCH_KIN_INPUT.broadsideOrderProgress = orderProgress;
      SCRATCH_KIN_INPUT.broadsideSide = broadsideSide;
      SCRATCH_KIN_INPUT.fencingProgress = fenceProgress;
      SCRATCH_KIN_INPUT.shootProgress = shootProgress;
      SCRATCH_KIN_INPUT.seedOffset = options.isEnemy ? 2.1 : 0;
      SCRATCH_KIN_INPUT.rescueHail = false;

      const captainPose = solveCharacterPoseInto(SCRATCH_KIN_INPUT, SCRATCH_POSE);
      if (shipDamageRatio < 0.4) {
        captainPose.lowerSpineRot.x += (0.4 - shipDamageRatio) * 0.28;
      }
      if (broadsideOrderTimer > 0 && broadsideSide !== 'both') {
        const gazeSign = broadsideSide === 'port' ? 0.32 : -0.32;
        captainPose.neckRot.y += gazeSign * 0.55;
        captainPose.headRot.y += gazeSign * 0.45;
        captainPose.face.eyeYaw += gazeSign * 0.4;
      }
      SCRATCH_CLOTH_CONTEXT.dt = dt;
      SCRATCH_CLOTH_CONTEXT.time = time;
      SCRATCH_CLOTH_CONTEXT.speed = speed;
      SCRATCH_CLOTH_CONTEXT.turnInput = turnInput;
      SCRATCH_CLOTH_CONTEXT.shipRoll = shipRoll;
      SCRATCH_CLOTH_CONTEXT.surgeY = surgeY;
      SCRATCH_CLOTH_CONTEXT.combatIntensity = combatIntensity;
      SCRATCH_CLOTH_CONTEXT.camDist = camDist;
      SCRATCH_CLOTH_CONTEXT.windAngleRelative = windAngleRelative;
      applyPoseToHumanoid(captain, captainPose, shootTimer > 0.02, SCRATCH_CLOTH_CONTEXT, dt, shootProgress, camDist);

      if (!showFine) return;

      // Forecastle Bosun patrols foredeck dynamically: walks on calm voyage, runs when engaged
      const patrolPace = Math.sin(time * 0.72);
      const bosunMode: CharacterMotionMode =
        surgeY > 0.25 ? 'jumpFlight' : combatIntensity > 0.5 ? 'run' : 'walk';
      bosun.root.position.x = -0.36 + patrolPace * 0.28;
      bosun.root.rotation.y = 0.24 + (Math.cos(time * 0.72) >= 0 ? -0.38 : 0.38);
      SCRATCH_KIN_INPUT.mode = bosunMode;
      SCRATCH_KIN_INPUT.wheelAngle = 0;
      SCRATCH_KIN_INPUT.turnInput = turnInput * 0.5;
      SCRATCH_KIN_INPUT.broadsideOrderProgress = 0;
      SCRATCH_KIN_INPUT.fencingProgress = 0;
      SCRATCH_KIN_INPUT.shootProgress = 0;
      SCRATCH_KIN_INPUT.seedOffset = 1.4;
      const bosunPose = solveCharacterPoseInto(SCRATCH_KIN_INPUT, SCRATCH_POSE);
      if (!options.isEnemy) {
        bosunPose.rightShoulderRot.x = 1.12;
        bosunPose.rightElbowRotX = 0.45;
      }
      applyPoseToHumanoid(bosun, bosunPose, false, undefined, undefined, 0, camDist);

      // Broadside Gunners swab & recoil when their side fires (accelerated when morale high)
      const cadenceMult = moraleRatio >= 0.8 ? 1.35 : 1.0;
      const portKick =
        orderProgress > 0 && (broadsideSide === 'port' || broadsideSide === 'both')
          ? Math.sin(orderProgress * Math.PI)
          : 0;
      const stbdKick =
        orderProgress > 0 && (broadsideSide === 'starboard' || broadsideSide === 'both')
          ? Math.sin(orderProgress * Math.PI)
          : 0;
      const swabWave = Math.sin(time * 3.4 * cadenceMult);

      SCRATCH_KIN_INPUT.mode = surgeY > 0.25 ? 'jumpFlight' : 'idleBrace';
      SCRATCH_KIN_INPUT.turnInput = 0;
      SCRATCH_KIN_INPUT.broadsideOrderProgress = portKick;
      SCRATCH_KIN_INPUT.broadsideSide = 'port';
      SCRATCH_KIN_INPUT.seedOffset = 3.1;
      const portPose = solveCharacterPoseInto(SCRATCH_KIN_INPUT, SCRATCH_POSE);
      portPose.upperTorsoRot.x = 0.18 + swabWave * 0.12 - portKick * 0.28;
      portPose.rightShoulderRot.x = 0.95 + swabWave * 0.25 + portKick * 0.45;
      portPose.rightShoulderRot.y = -0.15;
      portPose.rightShoulderRot.z = 0.12;
      portPose.rightElbowRotX = 0.48;
      portPose.leftShoulderRot.x = 0.75 - swabWave * 0.18;
      portPose.leftShoulderRot.y = 0.22;
      portPose.leftShoulderRot.z = -0.1;
      applyPoseToHumanoid(portGunner, portPose, false, undefined, undefined, 0, camDist);

      SCRATCH_KIN_INPUT.broadsideOrderProgress = stbdKick;
      SCRATCH_KIN_INPUT.broadsideSide = 'starboard';
      SCRATCH_KIN_INPUT.seedOffset = 4.7;
      const stbdPose = solveCharacterPoseInto(SCRATCH_KIN_INPUT, SCRATCH_POSE);
      stbdPose.upperTorsoRot.x = 0.18 - swabWave * 0.12 - stbdKick * 0.28;
      stbdPose.rightShoulderRot.x = 0.95 - swabWave * 0.25 + stbdKick * 0.45;
      stbdPose.rightShoulderRot.y = -0.15;
      stbdPose.rightShoulderRot.z = 0.12;
      stbdPose.rightElbowRotX = 0.48;
      stbdPose.leftShoulderRot.x = 0.75 + swabWave * 0.18;
      stbdPose.leftShoulderRot.y = 0.22;
      stbdPose.leftShoulderRot.z = -0.1;
      applyPoseToHumanoid(stbdGunner, stbdPose, false, undefined, undefined, 0, camDist);

      // Extra Fore-Deck Mate fences in boarding/combat or runs along bowsprit watch
      if (extraDeckMate.root.visible) {
        const mateMode: CharacterMotionMode =
          fenceProgress > 0.01
            ? 'fencing'
            : combatIntensity > 0.45
              ? 'fencing'
              : 'walk';
        SCRATCH_KIN_INPUT.mode = mateMode;
        SCRATCH_KIN_INPUT.turnInput = turnInput;
        SCRATCH_KIN_INPUT.broadsideOrderProgress = orderProgress;
        SCRATCH_KIN_INPUT.broadsideSide = broadsideSide;
        SCRATCH_KIN_INPUT.fencingProgress = fenceProgress;
        SCRATCH_KIN_INPUT.seedOffset = 5.9;
        const matePose = solveCharacterPoseInto(SCRATCH_KIN_INPUT, SCRATCH_POSE);
        applyPoseToHumanoid(extraDeckMate, matePose, false, undefined, undefined, 0, camDist);
      }

      // Crow's Nest Lookout sweeps horizon continuously with brass telescope aimed forward
      SCRATCH_KIN_INPUT.mode = 'idleBrace';
      SCRATCH_KIN_INPUT.turnInput = turnInput;
      SCRATCH_KIN_INPUT.shipRoll = shipRoll * 0.6;
      SCRATCH_KIN_INPUT.surgeY = 0;
      SCRATCH_KIN_INPUT.broadsideOrderProgress = 0;
      SCRATCH_KIN_INPUT.broadsideSide = 'both';
      SCRATCH_KIN_INPUT.fencingProgress = 0;
      SCRATCH_KIN_INPUT.seedOffset = 7.3;
      const lookoutPose = solveCharacterPoseInto(SCRATCH_KIN_INPUT, SCRATCH_POSE);
      lookoutPose.upperTorsoRot.y = Math.sin(time * 0.65) * 0.72;
      lookoutPose.headRot.x = 0.08 + Math.sin(time * 1.3) * 0.06;
      lookoutPose.rightShoulderRot.x = 1.15;
      lookoutPose.rightShoulderRot.y = -0.2;
      lookoutPose.rightShoulderRot.z = 0.12;
      lookoutPose.rightElbowRotX = 0.44;
      lookoutPose.leftShoulderRot.x = 0.62;
      lookoutPose.leftShoulderRot.y = 0.2;
      lookoutPose.leftShoulderRot.z = -0.18;
      applyPoseToHumanoid(lookout, lookoutPose, false, undefined, undefined, 0, camDist);
    },
  };
}

export interface BuiltMerchantCrew {
  group: THREE.Group;
  update: (time: number, inRange: boolean, camDist: number) => void;
}

export function buildMerchantCrew(): BuiltMerchantCrew {
  const group = new THREE.Group();

  const skipper = buildHumanoidRig('merchantCaptain', {
    scale: 1.08,
    leftProp: 'none',
    rightProp: 'lantern',
    crewHatStyle: 'tricorn',
    withBeard: true,
    withPauldrons: true,
  });
  skipper.root.position.set(0, 1.14, 1.98);
  group.add(skipper.root);

  const deckhand = buildHumanoidRig('merchantCrew', {
    scale: 0.98,
    leftProp: 'none',
    rightProp: 'spyglass',
    crewHatStyle: 'bandana',
  });
  deckhand.root.position.set(-0.42, 1.14, -1.62);
  deckhand.root.rotation.y = 0.25;
  group.add(deckhand.root);

  return {
    group,
    update(time: number, inRange: boolean, camDist: number) {
      group.visible = camDist < 96;
      if (!group.visible) return;
      const hailWave = inRange ? Math.sin(time * 5.2) * 0.34 : Math.sin(time * 1.8) * 0.08;
      const hailLift = inRange ? 0.62 : 0.12;
      SCRATCH_KIN_INPUT.time = time;
      SCRATCH_KIN_INPUT.mode = 'idleBrace';
      SCRATCH_KIN_INPUT.speed = 1.8;
      SCRATCH_KIN_INPUT.wheelAngle = 0;
      SCRATCH_KIN_INPUT.turnInput = 0;
      SCRATCH_KIN_INPUT.shipRoll = 0.04;
      SCRATCH_KIN_INPUT.surgeY = 0;
      SCRATCH_KIN_INPUT.combatIntensity = 0.08;
      SCRATCH_KIN_INPUT.moraleRatio = 0.85;
      SCRATCH_KIN_INPUT.broadsideOrderProgress = inRange ? 0.55 : 0;
      SCRATCH_KIN_INPUT.broadsideSide = 'both';
      SCRATCH_KIN_INPUT.fencingProgress = 0;
      SCRATCH_KIN_INPUT.shootProgress = 0;
      SCRATCH_KIN_INPUT.seedOffset = 8.2;
      const skipperPose = solveCharacterPoseInto(SCRATCH_KIN_INPUT, SCRATCH_POSE);
      skipperPose.upperTorsoRot.y = Math.sin(time * 0.95) * (inRange ? 0.32 : 0.16);
      skipperPose.headRot.y = Math.sin(time * 1.45) * (inRange ? 0.28 : 0.14);
      skipperPose.headRot.x = inRange ? -0.1 : 0.04;
      skipperPose.rightShoulderRot.x = 0.96 + hailLift + hailWave * 0.6;
      skipperPose.rightShoulderRot.y = -0.15;
      skipperPose.rightShoulderRot.z = 0.22 + hailWave * 0.45;
      skipperPose.rightElbowRotX = inRange ? 0.65 + hailWave * 0.25 : 0.45;
      skipperPose.leftShoulderRot.x = 0.42 + Math.sin(time * 1.6) * 0.1;
      skipperPose.leftShoulderRot.y = 0.12;
      skipperPose.leftShoulderRot.z = -0.18;
      applyPoseToHumanoid(skipper, skipperPose, false, undefined, undefined, 0, camDist);

      // Deckhand alternates forward rail cargo check & horizon spyglass watch
      const patrolStep = Math.sin(time * 0.65);
      deckhand.root.position.x = -0.42 + patrolStep * 0.24;
      deckhand.root.rotation.y = 0.25 + (Math.cos(time * 0.65) >= 0 ? -0.22 : 0.22);
      SCRATCH_KIN_INPUT.mode = Math.abs(Math.cos(time * 0.65)) > 0.35 ? 'walk' : 'idleBrace';
      SCRATCH_KIN_INPUT.speed = 1.5;
      SCRATCH_KIN_INPUT.combatIntensity = 0.05;
      SCRATCH_KIN_INPUT.moraleRatio = 0.82;
      SCRATCH_KIN_INPUT.broadsideOrderProgress = 0;
      SCRATCH_KIN_INPUT.seedOffset = 9.6;
      const deckhandPose = solveCharacterPoseInto(SCRATCH_KIN_INPUT, SCRATCH_POSE);
      deckhandPose.upperTorsoRot.y = Math.sin(time * 1.15 + 1.4) * 0.42;
      deckhandPose.headRot.y = Math.sin(time * 0.85) * 0.24;
      deckhandPose.rightShoulderRot.x = 1.12;
      deckhandPose.rightShoulderRot.y = -0.2;
      deckhandPose.rightShoulderRot.z = 0.12;
      deckhandPose.rightElbowRotX = 0.45;
      applyPoseToHumanoid(deckhand, deckhandPose, false, undefined, undefined, 0, camDist);
    },
  };
}

export interface BuiltSwimmerCharacter {
  group: THREE.Group;
  update: (time: number, camDist: number, rescueHail?: boolean, dt?: number) => void;
}

export function buildSwimmerCharacter(): BuiltSwimmerCharacter {
  const g = getCrewGeos();
  const propMats = getSharedSwimPropMats();
  const group = new THREE.Group();
  const swimmer = buildHumanoidRig('castawaySwimmer', {
    scale: 1.15,
    leftProp: 'none',
    rightProp: 'none',
    crewHatStyle: 'bandana',
    withBeard: false,
  });
  group.add(swimmer.root);

  // Floating weathered oak wreckage plank & cork-and-rope life ring bobbing beside castaway
  const flotsamPlank = new THREE.Mesh(g.swimPlank, propMats.plankMat);
  flotsamPlank.position.set(0.58, 0.03, 0.14);
  flotsamPlank.rotation.set(0.06, 0.42, -0.05);
  group.add(flotsamPlank);

  const lifeRingGroup = new THREE.Group();
  lifeRingGroup.position.set(-0.46, 0.05, -0.18);
  const lifeRing = new THREE.Mesh(g.swimLifeRing, propMats.lifeRingMat);
  lifeRing.rotation.x = Math.PI / 2;
  const lifeRope = new THREE.Mesh(g.swimLifeRope, propMats.lifeRopeMat);
  lifeRope.rotation.x = Math.PI / 2;
  lifeRingGroup.add(lifeRing, lifeRope);
  group.add(lifeRingGroup);

  const rippleMatA = new THREE.MeshBasicMaterial({
    color: 0xaaf2ff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rippleMeshA = new THREE.Mesh(g.swimRipple, rippleMatA);
  rippleMeshA.rotation.x = -Math.PI / 2;
  rippleMeshA.position.y = 0.06;
  group.add(rippleMeshA);

  const rippleMatB = new THREE.MeshBasicMaterial({
    color: 0xdff8ff,
    transparent: true,
    opacity: 0.5,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const rippleMeshB = new THREE.Mesh(g.swimRipple, rippleMatB);
  rippleMeshB.rotation.x = -Math.PI / 2;
  rippleMeshB.position.y = 0.05;
  group.add(rippleMeshB);

  return {
    group,
    update(time: number, camDist: number, rescueHail = false, dt = 0.016) {
      group.visible = camDist < 85;
      if (!group.visible) return;
      SCRATCH_KIN_INPUT.time = time;
      SCRATCH_KIN_INPUT.mode = 'swim';
      SCRATCH_KIN_INPUT.speed = rescueHail ? 1.2 : 4.5;
      SCRATCH_KIN_INPUT.wheelAngle = 0;
      SCRATCH_KIN_INPUT.turnInput = 0;
      SCRATCH_KIN_INPUT.shipRoll = 0;
      SCRATCH_KIN_INPUT.surgeY = 0;
      SCRATCH_KIN_INPUT.combatIntensity = 0.15;
      SCRATCH_KIN_INPUT.moraleRatio = rescueHail ? 0.92 : 0.72;
      SCRATCH_KIN_INPUT.broadsideOrderProgress = 0;
      SCRATCH_KIN_INPUT.broadsideSide = 'both';
      SCRATCH_KIN_INPUT.fencingProgress = 0;
      SCRATCH_KIN_INPUT.shootProgress = 0;
      SCRATCH_KIN_INPUT.seedOffset = 2.8;
      SCRATCH_KIN_INPUT.rescueHail = rescueHail;
      const pose = solveCharacterPoseInto(SCRATCH_KIN_INPUT, SCRATCH_POSE);
      SCRATCH_KIN_INPUT.rescueHail = false;
      if (rescueHail) {
        pose.headRot.x -= 0.18;
        pose.rightShoulderRot.x += Math.sin(time * 9.5) * 0.28;
      }
      applyPoseToHumanoid(swimmer, pose, false, undefined, dt, 0, camDist);

      flotsamPlank.position.y = 0.03 + Math.sin(time * 2.6 + 0.8) * 0.06;
      flotsamPlank.rotation.z = -0.05 + Math.sin(time * 2.1) * 0.11;
      lifeRingGroup.position.y = 0.05 + Math.cos(time * 2.9) * 0.055;
      lifeRingGroup.rotation.z = Math.cos(time * 2.4) * 0.12;
      lifeRingGroup.rotation.y = time * 0.35;

      const rate = rescueHail ? 2.1 : 1.4;
      const pulseA = (time * rate) % 1;
      rippleMeshA.scale.setScalar(0.85 + pulseA * (rescueHail ? 1.85 : 1.5));
      rippleMatA.opacity = (1 - pulseA) * (rescueHail ? 0.72 : 0.58);

      const pulseB = (time * rate + 0.5) % 1;
      rippleMeshB.scale.setScalar(0.75 + pulseB * (rescueHail ? 1.75 : 1.4));
      rippleMatB.opacity = (1 - pulseB) * (rescueHail ? 0.54 : 0.42);
    },
  };
}
