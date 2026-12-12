import * as THREE from 'three';

const SHARED_ASSETS = new WeakSet<object>();

export function markSharedAsset<T extends object>(asset: T): T {
  SHARED_ASSETS.add(asset);
  const withUserData = asset as { userData?: Record<string, unknown> };
  if (typeof withUserData.userData === 'object' && withUserData.userData !== null) {
    withUserData.userData.__sharedAsset = true;
  }
  return asset;
}

export function markSharedAssets<T extends object>(bag: T): T {
  for (const value of Object.values(bag as Record<string, unknown>)) {
    if (value && typeof value === 'object') {
      markSharedAsset(value);
    }
  }
  return bag;
}

export function isSharedAsset(asset: unknown): boolean {
  if (!asset || typeof asset !== 'object') return false;
  if (SHARED_ASSETS.has(asset)) return true;
  const withUserData = asset as { userData?: Record<string, unknown> };
  return Boolean(withUserData.userData && withUserData.userData.__sharedAsset);
}

export function forEachMaterialTexture(
  mat: THREE.Material,
  visitor: (tex: THREE.Texture) => void,
): void {
  const visitIfTexture = (value: unknown): void => {
    if (value && typeof value === 'object' && (value as THREE.Texture).isTexture === true) {
      visitor(value as THREE.Texture);
    }
  };

  const values = Object.values(mat as unknown as Record<string, unknown>);
  for (let i = 0; i < values.length; i += 1) {
    visitIfTexture(values[i]);
  }

  const shaderMat = mat as THREE.Material & {
    uniforms?: Record<string, { value: unknown } | undefined>;
  };
  if (shaderMat.uniforms && typeof shaderMat.uniforms === 'object') {
    const uniforms = Object.values(shaderMat.uniforms);
    for (let i = 0; i < uniforms.length; i += 1) {
      const uniform = uniforms[i];
      if (!uniform) continue;
      const val = uniform.value;
      if (Array.isArray(val)) {
        for (let j = 0; j < val.length; j += 1) {
          visitIfTexture(val[j]);
        }
      } else {
        visitIfTexture(val);
      }
    }
  }
}

function disposeMaterialAndTextures(mat: THREE.Material, visited: Set<object>): void {
  if (visited.has(mat) || isSharedAsset(mat)) return;
  visited.add(mat);

  forEachMaterialTexture(mat, (tex) => {
    if (!isSharedAsset(tex) && !visited.has(tex)) {
      visited.add(tex);
      tex.dispose();
    }
  });

  mat.dispose();
}

export function disposeObject3D(root: THREE.Object3D | null | undefined): void {
  if (!root) return;
  const visited = new Set<object>();

  root.traverse((obj) => {
    const meshLike = obj as THREE.Object3D & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
      isInstancedMesh?: boolean;
      dispose?: () => void;
    };

    if (
      meshLike.geometry &&
      !isSharedAsset(meshLike.geometry) &&
      !visited.has(meshLike.geometry)
    ) {
      visited.add(meshLike.geometry);
      meshLike.geometry.dispose();
    }

    if (meshLike.material) {
      if (Array.isArray(meshLike.material)) {
        for (let i = 0; i < meshLike.material.length; i += 1) {
          disposeMaterialAndTextures(meshLike.material[i], visited);
        }
      } else {
        disposeMaterialAndTextures(meshLike.material, visited);
      }
    }

    if (
      meshLike.isInstancedMesh &&
      typeof meshLike.dispose === 'function' &&
      !isSharedAsset(meshLike)
    ) {
      meshLike.dispose();
    }
  });
}
