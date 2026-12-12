import * as THREE from 'three';
import type { ActId, BiomePalette } from '../game/campaign';
import type { RogueWaveState } from '../game/sailingPhysics';

export interface OceanThemeColors {
  deep: number;
  shallow: number;
  subsurface: number;
  skyReflect: number;
  sunGlint: number;
  foam: number;
}

export const ACT_OCEAN_THEMES: Record<ActId, OceanThemeColors> = {
  1: {
    deep: 0x061530,
    shallow: 0x0d3a66,
    subsurface: 0x1b738f,
    skyReflect: 0x484d7a,
    sunGlint: 0xffc078,
    foam: 0xe6f4ff,
  },
  2: {
    deep: 0x120a1c,
    shallow: 0x38192a,
    subsurface: 0x76372d,
    skyReflect: 0x8f4338,
    sunGlint: 0xff9b54,
    foam: 0xf6dfd4,
  },
  3: {
    deep: 0x051026,
    shallow: 0x0e3257,
    subsurface: 0x1e6688,
    skyReflect: 0x355982,
    sunGlint: 0xd0ecff,
    foam: 0xeaf6ff,
  },
};

export interface OceanUniforms {
  uTime: { value: number };
  uWaveHeight: { value: number };
  uWindDir: { value: THREE.Vector2 };
  uStormIntensity: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uDeepColor: { value: THREE.Color };
  uShallowColor: { value: THREE.Color };
  uSubsurfaceColor: { value: THREE.Color };
  uSkyReflectColor: { value: THREE.Color };
  uSunGlintColor: { value: THREE.Color };
  uFoamColor: { value: THREE.Color };
  uHeadlands: { value: THREE.Vector3[] };
  uWhirlpools: { value: THREE.Vector3[] };
  uRogueWave: { value: THREE.Vector4 };
  uRogueWaveDir: { value: THREE.Vector2 };
  uBiolumIntensity: { value: number };
  uLightningFlash: { value: number };
  uLowQuality: { value: number };
  uShipWakePos: { value: THREE.Vector3 };
  uShipWakeDir: { value: THREE.Vector2 };
  uSwellScale: { value: number };
}

export interface ShipWakeUniformInput {
  x: number;
  z: number;
  heading: number;
  speed: number;
}

export interface OceanSurfaceController {
  material: THREE.MeshStandardMaterial;
  uniforms: OceanUniforms;
  setLowQuality: (enabled: boolean) => void;
  setActTheme: (actId: ActId, palette: BiomePalette) => void;
  setHazards: (
    headlands: ReadonlyArray<{ x: number; z: number }>,
    whirlpools: ReadonlyArray<{ x: number; z: number }>,
  ) => void;
  update: (
    time: number,
    waveHeight: number,
    windAngle: number,
    stormIntensity: number,
    rogueWave?: RogueWaveState | null,
    biolumIntensity?: number,
    lightningFlash?: number,
    shipWake?: ShipWakeUniformInput | null,
    swellScale?: number,
  ) => void;
}

const OCEAN_VERT_PARS = /* glsl */ `
uniform float uTime;
uniform float uWaveHeight;
uniform float uSwellScale;
uniform vec4 uRogueWave;
uniform vec2 uRogueWaveDir;
varying vec3 vOceanWorldPos;
varying vec2 vOceanMacroSlope;
varying float vOceanWaveNorm;
varying float vRogueCrest;

float sampleRogueVert(vec2 xz) {
  float r = uRogueWave.z;
  float amp = uRogueWave.w;
  if (r <= 0.1 || amp <= 0.01) return 0.0;
  vec2 d = xz - uRogueWave.xy;
  float distSq = dot(d, d);
  float rSq = r * r;
  if (distSq >= rSq) return 0.0;
  float along = d.x * uRogueWaveDir.x + d.y * uRogueWaveDir.y;
  float perp = -d.x * uRogueWaveDir.y + d.y * uRogueWaveDir.x;
  float baseR = max(0.0, 1.0 - distSq / rSq);
  float radial = baseR * sqrt(baseR);
  float alongN = along / (r * 0.34);
  float perpN = perp / (r * 0.85);
  float ridge = exp(-(alongN * alongN + perpN * perpN));
  return amp * max(radial * 0.35, ridge);
}
`;

const OCEAN_VERT_NORMAL = /* glsl */ `
#include <beginnormal_vertex>
float wx_n = position.x + modelMatrix[3][0];
float wz_n = position.z + modelMatrix[3][2];
float p1_n = wx_n * 0.082 + wz_n * 0.044 + uTime * 1.38;
float p2_n = wx_n * -0.052 + wz_n * 0.095 + uTime * 1.02;
float p3_n = (wx_n + wz_n) * 0.14 - uTime * 1.85;
float sw1_n = wx_n * 0.019 + wz_n * 0.011 + uTime * 0.56;
float sw2_n = wx_n * -0.014 + wz_n * 0.021 + uTime * 0.42;
float swFactor_n = 0.34 * max(0.0, uSwellScale);
float sinP1_n = sin(p1_n);
float cosP1_n = cos(p1_n);
float sinP2_n = sin(p2_n);
float cosP2_n = cos(p2_n);
float sinP3_n = sin(p3_n);
float cosP3_n = cos(p3_n);
float sinSw1_n = sin(sw1_n);
float cosSw1_n = cos(sw1_n);
float sinSw2_n = sin(sw2_n);
float cosSw2_n = cos(sw2_n);
float rC_n = 0.0;
float dRogueX_n = 0.0;
float dRogueZ_n = 0.0;
if (uRogueWave.z > 0.1 && uRogueWave.w > 0.01) {
  rC_n = sampleRogueVert(vec2(wx_n, wz_n));
  float rX_n = sampleRogueVert(vec2(wx_n + 0.65, wz_n));
  float rZ_n = sampleRogueVert(vec2(wx_n, wz_n + 0.65));
  dRogueX_n = (rX_n - rC_n) * 1.5384615;
  dRogueZ_n = (rZ_n - rC_n) * 1.5384615;
}
float dSwellX_n = (cosSw1_n * 0.62 * 0.019 + sinSw2_n * 0.38 * 0.014) * swFactor_n;
float dSwellZ_n = (cosSw1_n * 0.62 * 0.011 - sinSw2_n * 0.38 * 0.021) * swFactor_n;
float dwdx_n = (cosP1_n * 0.56 * 0.082 + sinP2_n * 0.32 * 0.052 + cosP3_n * 0.12 * 0.14 + dSwellX_n) * uWaveHeight + dRogueX_n;
float dwdz_n = (cosP1_n * 0.56 * 0.044 - sinP2_n * 0.32 * 0.095 + cosP3_n * 0.12 * 0.14 + dSwellZ_n) * uWaveHeight + dRogueZ_n;
objectNormal = normalize(vec3(-dwdx_n, 1.0, -dwdz_n));
`;

const OCEAN_VERT_POS = /* glsl */ `
#include <begin_vertex>
float swellWave_p = (sinSw1_n * 0.62 + cosSw2_n * 0.38) * swFactor_n;
float rawWave_p = sinP1_n * 0.56 + cosP2_n * 0.32 + sinP3_n * 0.12;
transformed.y = (rawWave_p + swellWave_p) * uWaveHeight + rC_n;
vOceanWorldPos = vec3(wx_n, transformed.y, wz_n);
vRogueCrest = uRogueWave.w > 0.05 ? clamp(rC_n / max(0.5, uRogueWave.w), 0.0, 1.0) : 0.0;
float totalWaveNorm = rawWave_p + swellWave_p * 0.45;
vOceanWaveNorm = clamp((totalWaveNorm + 1.0) * 0.5 + vRogueCrest * 0.45, 0.0, 1.0);
vOceanMacroSlope = vec2(dwdx_n, dwdz_n);
`;

const OCEAN_FRAG_PARS = /* glsl */ `
uniform float uTime;
uniform float uWaveHeight;
uniform vec2 uWindDir;
uniform float uStormIntensity;
uniform vec3 uSunDir;
uniform vec3 uDeepColor;
uniform vec3 uShallowColor;
uniform vec3 uSubsurfaceColor;
uniform vec3 uSkyReflectColor;
uniform vec3 uSunGlintColor;
uniform vec3 uFoamColor;
uniform vec3 uHeadlands[4];
uniform vec3 uWhirlpools[3];
uniform float uBiolumIntensity;
uniform float uLightningFlash;
uniform float uLowQuality;
uniform vec3 uShipWakePos;
uniform vec2 uShipWakeDir;
varying vec3 vOceanWorldPos;
varying vec2 vOceanMacroSlope;
varying float vOceanWaveNorm;
varying float vRogueCrest;

float oceanHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float oceanNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = oceanHash(i);
  float b = oceanHash(i + vec2(1.0, 0.0));
  float c = oceanHash(i + vec2(0.0, 1.0));
  float d = oceanHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float oceanFbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 3; i++) {
    v += a * oceanNoise(p);
    p = rot * p * 2.04 + vec2(13.1, 7.7);
    a *= 0.5;
  }
  return v;
}

float oceanChopHeight(vec2 p, float t, vec2 wind) {
  vec2 crossWind = vec2(-wind.y, wind.x);
  float c1 = sin(dot(p, wind * 0.44 + crossWind * 0.18) - t * 2.35);
  float c2 = sin(dot(p, wind * 0.72 - crossWind * 0.48) - t * 3.15 + 1.4);
  float c3 = cos(dot(p, crossWind * 1.25 + wind * 0.28) + t * 2.75);
  float c4 = (oceanNoise(p * 0.55 - wind * (t * 0.72)) - 0.5) * 1.85;
  float c5 = (oceanNoise(p * 1.35 + crossWind * (t * 0.62) - wind * (t * 0.42)) - 0.5) * 0.95;
  return c1 * 0.28 + c2 * 0.22 + c3 * 0.16 + c4 * 0.22 + c5 * 0.16;
}
`;

const _scratchHorizonColor = new THREE.Color();

export function createOceanMaterial(): OceanSurfaceController {
  const uniforms: OceanUniforms = {
    uTime: { value: 0 },
    uWaveHeight: { value: 1.05 },
    uWindDir: { value: new THREE.Vector2(0.6, 0.8) },
    uStormIntensity: { value: 0 },
    uSunDir: { value: new THREE.Vector3(-0.52, 0.36, -0.84).normalize() },
    uDeepColor: { value: new THREE.Color(ACT_OCEAN_THEMES[1].deep) },
    uShallowColor: { value: new THREE.Color(ACT_OCEAN_THEMES[1].shallow) },
    uSubsurfaceColor: { value: new THREE.Color(ACT_OCEAN_THEMES[1].subsurface) },
    uSkyReflectColor: { value: new THREE.Color(ACT_OCEAN_THEMES[1].skyReflect) },
    uSunGlintColor: { value: new THREE.Color(ACT_OCEAN_THEMES[1].sunGlint) },
    uFoamColor: { value: new THREE.Color(ACT_OCEAN_THEMES[1].foam) },
    uHeadlands: {
      value: [
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
        new THREE.Vector3(),
      ],
    },
    uWhirlpools: {
      value: [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    },
    uRogueWave: { value: new THREE.Vector4(0, 0, 0, 0) },
    uRogueWaveDir: { value: new THREE.Vector2(1, 0) },
    uBiolumIntensity: { value: 0 },
    uLightningFlash: { value: 0 },
    uLowQuality: { value: 0 },
    uShipWakePos: { value: new THREE.Vector3(0, 0, 0) },
    uShipWakeDir: { value: new THREE.Vector2(0, -1) },
    uSwellScale: { value: 1 },
  };

  const material = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.24,
    metalness: 0.04,
    envMapIntensity: 0.04,
  });

  material.customProgramCacheKey = () => 'twilight-corsair-ocean-v16';

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${OCEAN_VERT_PARS}`)
      .replace('#include <beginnormal_vertex>', OCEAN_VERT_NORMAL)
      .replace('#include <begin_vertex>', OCEAN_VERT_POS);

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${OCEAN_FRAG_PARS}`)
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        vec2 oceanXZ = vOceanWorldPos.xz;
        float camDist = length(cameraPosition - vOceanWorldPos);
        float rippleAtten = 1.0 - smoothstep(42.0, 175.0, camDist);

        float chopC = 0.0;
        vec2 chopSlope = vec2(0.0);
        float foamNoise1 = 0.0;
        float windCapillary = 0.0;
        float foamLace = 0.0;

        if (uLowQuality > 0.5) {
          vec2 crossWind = vec2(-uWindDir.y, uWindDir.x);
          vec2 f1 = uWindDir * 0.44 + crossWind * 0.18;
          vec2 f2 = uWindDir * 0.72 - crossWind * 0.48;
          float ph1 = dot(oceanXZ, f1) - uTime * 2.35;
          float ph2 = dot(oceanXZ, f2) - uTime * 3.15 + 1.4;
          float s1 = sin(ph1);
          float s2 = sin(ph2);
          chopC = s1 * 0.28 + s2 * 0.22;
          float chopScale = (0.19 + 0.07 * uStormIntensity) * rippleAtten;
          chopSlope = (f1 * (cos(ph1) * 0.28) + f2 * (cos(ph2) * 0.22)) * chopScale;
          foamNoise1 = oceanNoise(oceanXZ * 0.52 - uWindDir * (uTime * 0.68));
          foamLace = foamNoise1 * 0.85 + 0.08;
        } else {
          chopC = oceanChopHeight(oceanXZ, uTime, uWindDir);
          if (uStormIntensity > 0.35 && camDist < 54.0) {
            vec2 rainUV = oceanXZ * 0.55;
            vec2 rainCell = floor(rainUV);
            float occupy = oceanHash(rainCell + 3.7);
            if (occupy > 0.42) {
              vec2 jitter = vec2(oceanHash(rainCell + 1.3), oceanHash(rainCell + 7.9)) - 0.5;
              vec2 rainLocal = fract(rainUV) - 0.5 - jitter * 0.62;
              float seed = oceanHash(rainCell + 5.1);
              float phase = fract(uTime * 1.35 + seed * 6.2831);
              float ringDist = length(rainLocal);
              float ring = sin((ringDist - phase * 0.42) * 32.0) * exp(-abs(ringDist - phase * 0.42) * 15.0);
              float stormWeight = smoothstep(0.35, 0.85, uStormIntensity);
              float rainFade = (1.0 - phase) * stormWeight * (1.0 - smoothstep(22.0, 54.0, camDist));
              chopC += ring * rainFade * 0.11;
            }
          }
          float eps = 0.24;
          float chopX = oceanChopHeight(oceanXZ + vec2(eps, 0.0), uTime, uWindDir);
          float chopZ = oceanChopHeight(oceanXZ + vec2(0.0, eps), uTime, uWindDir);
          float chopScale = (0.21 + 0.09 * uStormIntensity) * rippleAtten;
          chopSlope = vec2((chopX - chopC) / eps, (chopZ - chopC) / eps) * chopScale;

          // Organic frothy seafoam lace & wind-swept whitecap streaks along peak crests
          foamNoise1 = oceanFbm(oceanXZ * 0.46 - uWindDir * (uTime * 0.68));
          float foamNoise2 = oceanNoise(oceanXZ * 1.45 - uWindDir * (uTime * 0.55) + vec2(uTime * 0.22, -uTime * 0.18));
          vec2 windPerp = vec2(-uWindDir.y, uWindDir.x);
          float windStreak = oceanNoise(vec2(dot(oceanXZ, uWindDir) * 0.18 - uTime * 0.85, dot(oceanXZ, windPerp) * 0.95));
          windCapillary = smoothstep(0.56, 0.86, oceanNoise(vec2(dot(oceanXZ, uWindDir) * 0.34 - uTime * 1.25, dot(oceanXZ, windPerp) * 1.35))) * rippleAtten;
          foamLace = foamNoise1 * 0.54 + foamNoise2 * 0.30 + windStreak * 0.16;
        }

        vec3 oceanWorldN = normalize(vec3(
          -(vOceanMacroSlope.x + chopSlope.x),
          1.0,
          -(vOceanMacroSlope.y + chopSlope.y)
        ));
        vec3 oceanViewDir = normalize(cameraPosition - vOceanWorldPos);
        float fresDot = 1.0 - clamp(dot(oceanWorldN, oceanViewDir), 0.0, 1.0);
        float fres2 = fresDot * fresDot;
        float oceanFresnel = fres2 * fres2;

        float crestHeight = vOceanWaveNorm + chopC * 0.14 + uStormIntensity * 0.14;
        float fineCellFoam = mix(1.0, smoothstep(0.32, 0.78, oceanNoise(oceanXZ * 2.15 - uWindDir * (uTime * 0.92))), 1.0 - uLowQuality);
        float crestFoam = smoothstep(0.71, 0.94, crestHeight) * smoothstep(0.44, 0.74, foamLace) * (0.45 + 0.55 * fineCellFoam);

        // Breaking surf foam rings & shallow turquoise coastal shelf around rocky headlands
        float reefFoam = 0.0;
        float coastShallow = 0.0;
        for (int i = 0; i < 4; i++) {
          vec3 hd = uHeadlands[i];
          if (hd.z > 0.5) {
            vec2 hdRel = oceanXZ - hd.xy;
            float dSq = dot(hdRel, hdRel);
            if (dSq < 576.0) {
              float d = sqrt(dSq);
              coastShallow = max(coastShallow, smoothstep(24.0, 11.0, d));
              if (dSq < 263.0 && dSq > 84.0) {
                float shoreZone = smoothstep(16.2, 11.4, d) * smoothstep(9.2, 11.0, d);
                float ringWave = 0.5 + 0.5 * sin(d * 2.1 - uTime * 2.8 + foamNoise1 * 4.0);
                reefFoam = max(reefFoam, shoreZone * mix(0.35, 1.0, ringWave) * smoothstep(0.38, 0.72, foamLace));
              }
            }
          }
        }

        // Swirling foam around active whirlpools
        float vortexFoam = 0.0;
        for (int i = 0; i < 3; i++) {
          vec3 wp = uWhirlpools[i];
          if (wp.z > 0.5) {
            vec2 rel = oceanXZ - wp.xy;
            float d = length(rel);
            if (d < 17.5) {
              float ang = atan(rel.y, rel.x);
              float spiral = 0.5 + 0.5 * sin(ang * 4.0 + d * 0.9 - uTime * 4.4);
              float mask = smoothstep(17.5, 4.2, d) * smoothstep(1.4, 4.5, d);
              vortexFoam = max(vortexFoam, mask * spiral * smoothstep(0.38, 0.75, foamLace) * 0.82);
            }
          }
        }

        // Analytical player-ship Kelvin V-wake chevrons + turbulent stern wash
        float wakeFoam = 0.0;
        float wakeGlint = 0.0;
        if (uShipWakePos.z > 0.03 && camDist < 125.0) {
          vec2 relW = oceanXZ - uShipWakePos.xy;
          float aftDist = -dot(relW, uShipWakeDir);
          if (aftDist > -5.5 && aftDist < 42.0) {
            vec2 sideVec = vec2(-uShipWakeDir.y, uShipWakeDir.x);
            float lat = abs(dot(relW, sideVec));
            float bowStart = max(0.0, aftDist + 3.2);
            float cuspHalfWidth = 1.45 + bowStart * 0.36;
            float armDist = abs(lat - cuspHalfWidth);
            float armWidth = mix(0.55, 1.85, clamp(bowStart / 38.0, 0.0, 1.0));
            float cuspArm = smoothstep(armWidth, 0.0, armDist) * smoothstep(-3.0, 2.5, aftDist);
            float chevWave = 0.58 + 0.42 * sin(aftDist * 1.45 - lat * 1.15 - uTime * 3.8 + foamNoise1 * 2.8);
            float aftFade = 1.0 - smoothstep(10.0, 42.0, aftDist);
            float sternWashWidth = mix(1.05, 3.1, clamp(aftDist / 22.0, 0.0, 1.0));
            float sternMask = smoothstep(sternWashWidth, 0.0, lat) * smoothstep(-1.0, 1.2, aftDist) * (1.0 - smoothstep(6.0, 24.0, aftDist));
            float bowCollar = smoothstep(2.6, 0.0, length(relW - uShipWakeDir * 3.1)) * uShipWakePos.z;
            float wakeTexture = smoothstep(0.28, 0.72, foamLace);
            wakeFoam = clamp(
              (cuspArm * chevWave * aftFade * 0.85 + sternMask * (0.45 + 0.55 * foamNoise1) * 0.72 + bowCollar * 0.65)
                * wakeTexture
                * uShipWakePos.z,
              0.0,
              0.95
            );
            wakeGlint = smoothstep(6.2, 0.0, length(relW + uShipWakeDir * 2.8)) * clamp(uShipWakePos.z * 0.45 + 0.55, 0.0, 1.0);
          }
        }

        float totalFoam = clamp(crestFoam * 0.94 + reefFoam * 0.95 + vortexFoam + wakeFoam + vRogueCrest * smoothstep(0.32, 0.72, foamLace) * 0.78, 0.0, 1.0);

        // Rich water depth & slope shading + shallow lagoon turquoise shelf
        float depthFactor = clamp(vOceanWaveNorm + chopC * 0.12, 0.0, 1.0);
        vec3 baseWater = mix(uDeepColor, uShallowColor, smoothstep(0.16, 0.76, depthFactor));
        baseWater = mix(baseWater, uSubsurfaceColor * 0.94, coastShallow * 0.48);
        float crestHighlight = smoothstep(0.56, 0.96, depthFactor) * (0.42 + 0.58 * foamNoise1);
        baseWater = mix(baseWater, uSubsurfaceColor, clamp(crestHighlight * 0.64 + vRogueCrest * 0.44 + windCapillary * 0.18, 0.0, 0.88));

        // Subtle sky reflection at grazing angles + horizon atmospheric mist melt
        float horizonMist = smoothstep(320.0, 560.0, camDist);
        baseWater = mix(baseWater, uSkyReflectColor, clamp(oceanFresnel * 0.30 + horizonMist * 0.58, 0.0, 0.76));

        // Foam overlay
        diffuseColor.rgb = mix(baseWater, uFoamColor, totalFoam * 0.88 * (1.0 - horizonMist * 0.55));
        `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        /* glsl */ `
        #include <roughnessmap_fragment>
        float microRough = mix(0.19, 0.28, chopC * 0.5 + 0.5);
        roughnessFactor = mix(microRough, 0.88, totalFoam);
        `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        /* glsl */ `
        #include <normal_fragment_maps>
        normal = normalize((viewMatrix * vec4(oceanWorldN, 0.0)).xyz);
        `,
      )
      .replace(
        '#include <lights_fragment_end>',
        /* glsl */ `
        #include <lights_fragment_end>
        // Softly compress broad PBR specular sheets so directional lights sculpt ripples without blinding whiteout or HDR bloom
        reflectedLight.directSpecular = (reflectedLight.directSpecular / (vec3(1.0) + reflectedLight.directSpecular * 2.5)) * 0.24;
        reflectedLight.indirectSpecular *= 0.14;
        `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        /* glsl */ `
        #include <emissivemap_fragment>
        // Backlit wave-crest subsurface translucency toward sunset horizon
        float backLitDot = clamp(dot(-oceanViewDir, uSunDir), 0.0, 1.0);
        float backLit = backLitDot * backLitDot * backLitDot;
        float sssMask = smoothstep(0.52, 0.96, vOceanWaveNorm) * (0.28 + 0.72 * backLit);
        totalEmissiveRadiance += uSubsurfaceColor * (sssMask * 0.20 + vRogueCrest * 0.12);

        // Crisp jewel-like sun glitter pinpoints across animated wave facets
        vec3 sunHalf = normalize(uSunDir + oceanViewDir);
        float sunNdh = clamp(dot(oceanWorldN, sunHalf), 0.0, 1.0);
        float glint = sunNdh > 0.88 ? pow(sunNdh, 240.0) : 0.0;
        float glintCore = smoothstep(0.28, 0.84, glint) * 0.26;
        totalEmissiveRadiance += uSunGlintColor * glintCore * (1.0 - totalFoam * 0.85);

        // Subtle fresnel twilight rim
        totalEmissiveRadiance += uSkyReflectColor * oceanFresnel * (0.044 + 0.025 * windCapillary);

        // Bioluminescent plankton crests & storm lightning sheet illumination
        if (uBiolumIntensity > 0.01) {
          float bioMask = clamp(crestFoam * 1.15 + vortexFoam * 0.9 + totalFoam * 0.35, 0.0, 1.0);
          float bioPulse = 0.65 + 0.35 * sin(uTime * 3.1 + foamNoise1 * 5.0);
          totalEmissiveRadiance += vec3(0.14, 0.88, 0.84) * bioMask * bioPulse * uBiolumIntensity * 0.42;
        }
        if (uLightningFlash > 0.01) {
          float sheet = (0.35 + oceanFresnel * 0.85 + totalFoam * 0.4) * uLightningFlash;
          totalEmissiveRadiance += vec3(0.68, 0.84, 1.0) * sheet * 0.36;
        }
        if (wakeGlint > 0.01) {
          float shim = clamp(0.5 + 0.5 * sin(oceanXZ.x * 2.4 + oceanXZ.y * 2.1 + uTime * 4.5), 0.0, 1.0);
          float rippleShimmer = shim * shim * shim;
          totalEmissiveRadiance += uSunGlintColor * wakeGlint * (0.045 + 0.09 * rippleShimmer);
        }
        `,
      );
  };

  let lastWindAngle = Number.NaN;
  let lastWindSin = 0;
  let lastWindCos = 1;
  let lastShipHeading = Number.NaN;
  let lastShipSin = 0;
  let lastShipCos = 1;
  let wakeWasActive = true;
  let rogueWasActive = false;
  let lastRogueDirX = Number.NaN;
  let lastRogueDirZ = Number.NaN;
  let lastWaveHeight = Number.NaN;
  let lastSwellScale = Number.NaN;
  let lastStormIntensity = Number.NaN;
  let lastBiolumIntensity = Number.NaN;
  let lastLightningFlash = Number.NaN;

  return {
    material,
    uniforms,
    setLowQuality(enabled: boolean) {
      const next = enabled ? 1 : 0;
      if (uniforms.uLowQuality.value !== next) {
        uniforms.uLowQuality.value = next;
      }
    },
    setActTheme(actId: ActId, palette: BiomePalette) {
      const theme = ACT_OCEAN_THEMES[actId];
      uniforms.uDeepColor.value.setHex(theme.deep);
      uniforms.uShallowColor.value.setHex(theme.shallow);
      uniforms.uSubsurfaceColor.value.setHex(theme.subsurface);
      uniforms.uSkyReflectColor.value.setHex(theme.skyReflect);
      uniforms.uSunGlintColor.value.setHex(theme.sunGlint);
      uniforms.uFoamColor.value.setHex(theme.foam);
      // Harmonize distant sky reflection subtly with palette horizon
      _scratchHorizonColor.setRGB(
        palette.horizon[0],
        palette.horizon[1],
        palette.horizon[2],
      );
      uniforms.uSkyReflectColor.value.lerp(_scratchHorizonColor, 0.25);
    },
    setHazards(headlands, whirlpools) {
      for (let i = 0; i < 4; i += 1) {
        const h = headlands[i];
        if (h) {
          uniforms.uHeadlands.value[i].set(h.x, h.z, 1);
        } else {
          uniforms.uHeadlands.value[i].set(0, 0, 0);
        }
      }
      for (let i = 0; i < 3; i += 1) {
        const w = whirlpools[i];
        if (w) {
          uniforms.uWhirlpools.value[i].set(w.x, w.z, 1);
        } else {
          uniforms.uWhirlpools.value[i].set(0, 0, 0);
        }
      }
    },
    update(
      time,
      waveHeight,
      windAngle,
      stormIntensity,
      rogueWave,
      biolumIntensity = 0,
      lightningFlash = 0,
      shipWake = null,
      swellScale = 1,
    ) {
      uniforms.uTime.value = time;
      if (waveHeight !== lastWaveHeight) {
        lastWaveHeight = waveHeight;
        uniforms.uWaveHeight.value = waveHeight;
      }
      const nextSwell = Math.max(0.5, swellScale);
      if (nextSwell !== lastSwellScale) {
        lastSwellScale = nextSwell;
        uniforms.uSwellScale.value = nextSwell;
      }
      if (windAngle !== lastWindAngle) {
        lastWindAngle = windAngle;
        lastWindSin = -Math.sin(windAngle);
        lastWindCos = Math.cos(windAngle);
        uniforms.uWindDir.value.set(lastWindSin, lastWindCos);
      }
      const nextStorm = Math.max(0, Math.min(1, stormIntensity));
      if (nextStorm !== lastStormIntensity) {
        lastStormIntensity = nextStorm;
        uniforms.uStormIntensity.value = nextStorm;
      }
      const nextBiolum = Math.max(0, Math.min(1, biolumIntensity));
      if (nextBiolum !== lastBiolumIntensity) {
        lastBiolumIntensity = nextBiolum;
        uniforms.uBiolumIntensity.value = nextBiolum;
      }
      const nextFlash = Math.max(0, Math.min(1, lightningFlash));
      if (nextFlash !== lastLightningFlash) {
        lastLightningFlash = nextFlash;
        uniforms.uLightningFlash.value = nextFlash;
      }
      if (rogueWave && rogueWave.active) {
        rogueWasActive = true;
        uniforms.uRogueWave.value.set(
          rogueWave.x,
          rogueWave.z,
          rogueWave.radius,
          rogueWave.amplitude,
        );
        if (rogueWave.dirX !== lastRogueDirX || rogueWave.dirZ !== lastRogueDirZ) {
          lastRogueDirX = rogueWave.dirX;
          lastRogueDirZ = rogueWave.dirZ;
          uniforms.uRogueWaveDir.value.set(rogueWave.dirX, rogueWave.dirZ).normalize();
        }
      } else if (rogueWasActive) {
        rogueWasActive = false;
        uniforms.uRogueWave.value.set(0, 0, 0, 0);
      }
      if (shipWake) {
        wakeWasActive = true;
        const speedNorm = Math.max(0, Math.min(1.25, shipWake.speed / 12));
        uniforms.uShipWakePos.value.set(shipWake.x, shipWake.z, speedNorm);
        if (shipWake.heading !== lastShipHeading) {
          lastShipHeading = shipWake.heading;
          lastShipSin = Math.sin(shipWake.heading);
          lastShipCos = -Math.cos(shipWake.heading);
          uniforms.uShipWakeDir.value.set(lastShipSin, lastShipCos);
        }
      } else if (wakeWasActive) {
        wakeWasActive = false;
        uniforms.uShipWakePos.value.set(0, 0, 0);
      }
    },
  };
}
