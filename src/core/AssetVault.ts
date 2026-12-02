import * as THREE from 'three';
import { GLTFLoader, GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';

export interface MaterialPolishOptions {
  emissiveHex?: number;
  emissiveIntensity?: number;
  /** Preserve the GLB's own embedded emissiveMap in true full color (essential for Butterfly filigree!) */
  preserveEmbeddedEmissive?: boolean;
  /** Upgrade material to MeshPhysicalMaterial with thin-film iridescence, clearcoat & silk sheen */
  butterflyPhysicalPreset?: 'celadon' | 'indigo';
  /** Optional shared uniforms driving real-time GPU aeroelastic gossamer wing flexion */
  wingFlexUniforms?: {
    uWingFlex: { value: number };
    uWingTime: { value: number };
  };
  roughnessScale?: number;
  metalnessAdd?: number;
  envMapIntensity?: number;
  colorTintHex?: number;
  doubleSided?: boolean;
  realmTintMode?: 'starsea' | 'inkcloud_qinglv' | 'crystal_liuli' | 'taiji_cosmos';
}

export class AssetVault {
  private readonly loader: GLTFLoader;
  private readonly draco: DRACOLoader;
  private readonly rawCache = new Map<string, Promise<GLTF>>();
  private readonly persistentNames = new Set<string>([
    'butterfly_celadon_body',
    'butterfly_celadon_wing_l',
    'butterfly_celadon_wing_r',
    'butterfly_indigo_body',
    'butterfly_indigo_wing_l',
    'butterfly_indigo_wing_r',
    'tunnel_ring',
    'spirit_koi',
    'floating_lantern',
    'crystal_lotus',
    'dragon_pillar',
  ]);

  constructor() {
    this.draco = new DRACOLoader();
    this.draco.setDecoderPath('/draco/');
    this.draco.setDecoderConfig({ type: 'js' });
    this.loader = new GLTFLoader();
    this.loader.setDRACOLoader(this.draco);
  }

  public loadRaw(name: string): Promise<GLTF> {
    let p = this.rawCache.get(name);
    if (!p) {
      const url = `/assets/models/${name}.glb`;
      p = new Promise<GLTF>((resolve, reject) => {
        this.loader.load(
          url,
          (gltf) => resolve(gltf),
          undefined,
          (err) => reject(new Error(`Failed to load GLB ${url}: ${String(err)}`))
        );
      });
      this.rawCache.set(name, p);
    }
    return p;
  }

  /**
   * Clone an optimized Lux3D GLB, normalize its uniform scale so its height equals `targetHeight`,
   * shift it so its base sits cleanly at local y = 0 (unless `centerOrigin` is true),
   * and enhance its PBR materials for world-class Chinese mineral lighting.
   */
  public async instantiate(
    name: string,
    targetHeight: number,
    opts: MaterialPolishOptions & { centerOrigin?: boolean } = {}
  ): Promise<THREE.Group> {
    const gltf = await this.loadRaw(name);
    const root = new THREE.Group();
    root.name = `Asset_${name}`;

    const clone = gltf.scene.clone(true);
    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const h = Math.max(0.0001, size.y);
    const s = targetHeight / h;

    clone.scale.setScalar(s);
    if (opts.centerOrigin) {
      clone.position.set(-center.x * s, -center.y * s, -center.z * s);
    } else {
      clone.position.set(-center.x * s, -box.min.y * s, -center.z * s);
    }

    this.polishMaterials(clone, opts);
    root.add(clone);
    return root;
  }

  /**
   * Clone a GLB preserving its exact shared coordinate space (essential for articulated
   * butterfly body + wing hinges & gate outer/inner rings).
   */
  public async instantiateRawSpace(
    name: string,
    uniformScale = 1.0,
    opts: MaterialPolishOptions = {}
  ): Promise<THREE.Group> {
    const gltf = await this.loadRaw(name);
    const clone = gltf.scene.clone(true);
    clone.scale.setScalar(uniformScale);
    this.polishMaterials(clone, opts);
    return clone;
  }

  /** Extract first merged BufferGeometry + Material for high-performance InstancedMesh */
  public async extractInstancedSource(
    name: string,
    targetHeight: number,
    opts: MaterialPolishOptions = {}
  ): Promise<{ geometry: THREE.BufferGeometry; material: THREE.Material }> {
    const gltf = await this.loadRaw(name);
    let sourceMesh: THREE.Mesh | null = null;
    gltf.scene.traverse((obj) => {
      if (!sourceMesh && (obj as THREE.Mesh).isMesh) {
        sourceMesh = obj as THREE.Mesh;
      }
    });
    if (!sourceMesh) {
      throw new Error(`No mesh found in ${name}`);
    }
    const mesh = sourceMesh as THREE.Mesh;
    mesh.updateWorldMatrix(true, false);

    const geo = mesh.geometry.clone();
    geo.applyMatrix4(mesh.matrixWorld);
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    bb.getSize(size);
    bb.getCenter(center);
    const s = targetHeight / Math.max(0.0001, size.y);
    geo.translate(-center.x, -bb.min.y, -center.z);
    geo.scale(s, s, s);
    geo.computeBoundingBox();
    geo.computeBoundingSphere();

    const rawMat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
    const mat = rawMat.clone();
    this.applyMaterialOptions(mat, opts);
    return { geometry: geo, material: mat };
  }

  private polishMaterials(root: THREE.Object3D, opts: MaterialPolishOptions): void {
    root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.frustumCulled = true;
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => this.upgradeOrPolishMaterial(m, opts));
      } else if (mesh.material) {
        mesh.material = this.upgradeOrPolishMaterial(mesh.material, opts);
      }
    });
  }

  private upgradeOrPolishMaterial(srcMat: THREE.Material, opts: MaterialPolishOptions): THREE.Material {
    if (opts.butterflyPhysicalPreset && (srcMat as THREE.MeshStandardMaterial).isMeshStandardMaterial) {
      const src = srcMat as THREE.MeshStandardMaterial;
      const isCeladon = opts.butterflyPhysicalPreset === 'celadon';
      // True physical glazed-crystal + thin-film iridescent + golden-filigree butterfly shader!
      const phys = new THREE.MeshPhysicalMaterial({
        map: src.map,
        normalMap: src.normalMap,
        roughnessMap: src.roughnessMap,
        metalnessMap: src.metalnessMap,
        emissiveMap: src.emissiveMap ?? src.map,
        // Pure warm-white emissive tint preserves the GLB's genuine golden EmissiveGlass / EmissiveFiligree map!
        emissive: new THREE.Color(src.emissiveMap ? '#fff5df' : isCeladon ? '#d8ecee' : '#b4c0ff'),
        emissiveIntensity: src.emissiveMap ? 1.85 : 0.45,
        color: new THREE.Color('#ffffff'),
        metalness: Math.min(0.88, Math.max(0.34, src.metalness + 0.25)),
        roughness: Math.max(0.12, src.roughness * 0.54),
        iridescence: 1.0,
        iridescenceIOR: isCeladon ? 1.38 : 1.48,
        iridescenceThicknessRange: isCeladon ? [180, 480] : [220, 620],
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        sheen: 0.72,
        sheenRoughness: 0.34,
        sheenColor: new THREE.Color(isCeladon ? '#8ef0e8' : '#96a8ff'),
        envMapIntensity: 2.4,
        side: opts.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
      });

      phys.onBeforeCompile = (shader) => {
        if (opts.wingFlexUniforms) {
          shader.uniforms.uWingFlex = opts.wingFlexUniforms.uWingFlex;
          shader.uniforms.uWingTime = opts.wingFlexUniforms.uWingTime;
          shader.vertexShader = shader.vertexShader
            .replace(
              '#include <common>',
              `#include <common>
              uniform float uWingFlex;
              uniform float uWingTime;`
            )
            .replace(
              '#include <begin_vertex>',
              `#include <begin_vertex>
              float wingSpan = clamp(abs(transformed.x) / 0.175, 0.0, 1.0);
              float wingChord = clamp((transformed.z + 0.18) / 0.37, 0.0, 1.0);
              float aeroBend = wingSpan * wingSpan * uWingFlex * (0.65 + 0.55 * wingChord);
              float silkRipple = wingSpan * wingChord * sin(uWingTime * 11.0 - wingSpan * 4.5) * 0.0065;
              transformed.y += aeroBend * 0.056 + silkRipple;`
            );
        }
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <dithering_fragment>',
          `
          vec3 vDirB = normalize(vViewPosition);
          vec3 nB = normalize(normal);
          float fresB = pow(1.0 - abs(dot(nB, vDirB)), 2.35);
          vec3 iridShift = mix(vec3(0.45, 0.92, 0.92), vec3(0.98, 0.80, 0.40), fresB);
          float backLit = pow(max(0.0, dot(-vDirB, normalize(vec3(0.2, 0.4, -0.9)))), 2.0);
          gl_FragColor.rgb += iridShift * fresB * 0.65;
          gl_FragColor.rgb += vec3(0.98, 0.86, 0.56) * backLit * 0.24;
          #include <dithering_fragment>
          `
        );
      };
      phys.customProgramCacheKey = () =>
        `butterfly_physical_${opts.butterflyPhysicalPreset}_${opts.wingFlexUniforms ? 'flex' : 'body'}`;
      return phys;
    }

    const c = srcMat.clone();
    this.applyMaterialOptions(c, opts);
    return c;
  }

  private applyMaterialOptions(mat: THREE.Material, opts: MaterialPolishOptions): void {
    const std = mat as THREE.MeshStandardMaterial;
    if (!std.isMeshStandardMaterial) return;

    if (opts.doubleSided) {
      std.side = THREE.DoubleSide;
    }
    if (opts.colorTintHex !== undefined) {
      std.color.multiply(new THREE.Color(opts.colorTintHex));
    }
    if (opts.roughnessScale !== undefined) {
      std.roughness = THREE.MathUtils.clamp(std.roughness * opts.roughnessScale, 0.12, 0.96);
    }
    if (opts.metalnessAdd !== undefined) {
      std.metalness = THREE.MathUtils.clamp(std.metalness + opts.metalnessAdd, 0.0, 0.92);
    }
    if (opts.envMapIntensity !== undefined) {
      std.envMapIntensity = opts.envMapIntensity;
    } else {
      std.envMapIntensity = 1.25;
    }
    if (opts.emissiveHex !== undefined) {
      std.emissive = new THREE.Color(opts.emissiveHex);
      std.emissiveIntensity = opts.emissiveIntensity ?? 0.22;
    }

    // Custom Chinese mineral / rim aesthetic shader injection without losing PBR baseColor maps!
    if (opts.realmTintMode) {
      const mode = opts.realmTintMode;
      std.onBeforeCompile = (shader) => {
        if (mode === 'inkcloud_qinglv') {
          // Song Dynasty 《千里江山图》 azurite/malachite mineral ridge + golden rim mist
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <dithering_fragment>',
            `
            vec3 viewDirW = normalize(vViewPosition);
            float rimQ = pow(1.0 - max(dot(normalize(normal), viewDirW), 0.0), 2.4);
            float upMask = smoothstep(0.15, 0.85, normalize(normal).y);
            vec3 qinglv = mix(vec3(0.10, 0.34, 0.38), vec3(0.24, 0.56, 0.48), upMask);
            vec3 goldEdge = vec3(0.86, 0.68, 0.32);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.72 + qinglv * 0.42, 0.36 * upMask);
            gl_FragColor.rgb += goldEdge * rimQ * 0.24;
            #include <dithering_fragment>
            `
          );
        } else if (mode === 'crystal_liuli') {
          // Restrained Dunhuang Liuli jade/amethyst/amber prismatic Fresnel rim
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <dithering_fragment>',
            `
            vec3 viewDirL = normalize(vViewPosition);
            float fresL = pow(1.0 - max(dot(normalize(normal), viewDirL), 0.0), 2.8);
            vec3 prismCol = 0.55 + 0.45 * cos(vec3(0.0, 2.09, 4.18) + fresL * 5.2 + normal.y * 3.1);
            gl_FragColor.rgb += prismCol * fresL * 0.48;
            #include <dithering_fragment>
            `
          );
        } else if (mode === 'starsea') {
          // Tang celestial gold-and-jade moonlight rim
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <dithering_fragment>',
            `
            vec3 viewDirS = normalize(vViewPosition);
            float rimS = pow(1.0 - max(dot(normalize(normal), viewDirS), 0.0), 3.0);
            gl_FragColor.rgb += mix(vec3(0.32, 0.68, 0.72), vec3(0.95, 0.76, 0.36), rimS) * rimS * 0.32;
            #include <dithering_fragment>
            `
          );
        } else if (mode === 'taiji_cosmos') {
          // Imperial bronze-gold and pearlescent jade chiaroscuro rim
          shader.fragmentShader = shader.fragmentShader.replace(
            '#include <dithering_fragment>',
            `
            vec3 viewDirT = normalize(vViewPosition);
            float rimT = pow(1.0 - max(dot(normalize(normal), viewDirT), 0.0), 2.6);
            gl_FragColor.rgb += vec3(0.96, 0.80, 0.44) * rimT * 0.36;
            #include <dithering_fragment>
            `
          );
        }
      };
      std.customProgramCacheKey = () => `oriental_${mode}`;
    }
    std.needsUpdate = true;
  }

  /** Deeply dispose a scene subtree's cloned geometries, materials, and textures */
  public static disposeSubtree(root: THREE.Object3D): void {
    root.traverse((obj) => {
      const anyObj = obj as THREE.Mesh;
      if (anyObj.geometry) {
        anyObj.geometry.dispose();
      }
      const mat = anyObj.material;
      if (Array.isArray(mat)) {
        mat.forEach((m) => AssetVault.disposeMaterial(m));
      } else if (mat) {
        AssetVault.disposeMaterial(mat);
      }
    });
  }

  private static disposeMaterial(mat: THREE.Material): void {
    // Only dispose procedural/non-cached materials safely; shared GLTF textures stay managed cleanly
    mat.dispose();
  }

  /** Optional cleanup of non-persistent raw GLTF cache between realms if memory tight */
  public pruneNonPersistentCache(): void {
    for (const [key] of this.rawCache) {
      if (!this.persistentNames.has(key)) {
        this.rawCache.delete(key);
      }
    }
  }
}
