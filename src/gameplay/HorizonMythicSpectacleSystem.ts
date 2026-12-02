import * as THREE from 'three';
import { RealmId } from '../types';
import { AssetVault } from '../core/AssetVault';
import { HORIZON_MYTH_STORIES, HorizonMythStorySpec } from '../story/HorizonLoreData';
import { HorizonExtraSpectacles, HorizonFocusKey } from './HorizonExtraSpectacles';

export interface HorizonSpectacleUpdateResult {
  /** Non-null when the player flies directly into an unwatched glowing 3D Vista Ring -> ZERO-KEYPRESS AUTO-TRIGGER! */
  autoTriggerStory: HorizonMythStorySpec | null;
  /** Non-null when hovering near an already-watched Vista Ring -> polite optional F-key replay prompt */
  nearReplayStory: HorizonMythStorySpec | null;
}

/**
 * True World-Space 3D Dynamic Silk / Aurora Trail Ribbon
 * Physically records past world positions of wingtips & tails so trails ALWAYS flow smoothly
 * behind every banked turn & climb (mathematically impossible to stick forward in front of the head!).
 */
export class HorizonWorldRibbon {
  public readonly mesh: THREE.Mesh;
  private readonly maxPoints: number;
  private readonly points: THREE.Vector3[] = [];
  private readonly positions: Float32Array;
  private readonly mat: THREE.ShaderMaterial;
  private readonly halfWidth: number;
  private initialized = false;

  constructor(colorAHex: string, colorBHex: string, halfWidth = 2.6, maxPoints = 68) {
    this.halfWidth = halfWidth;
    this.maxPoints = maxPoints;
    for (let i = 0; i < maxPoints; i++) this.points.push(new THREE.Vector3(0, -500, 0));

    const vCount = maxPoints * 2;
    this.positions = new Float32Array(vCount * 3);
    const uvs = new Float32Array(vCount * 2);
    const indices: number[] = [];

    for (let i = 0; i < maxPoints; i++) {
      const t = i / (maxPoints - 1);
      uvs[i * 4] = t;
      uvs[i * 4 + 1] = 0;
      uvs[i * 4 + 2] = t;
      uvs[i * 4 + 3] = 1;
      if (i < maxPoints - 1) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    this.mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color(colorAHex) },
        uColorB: { value: new THREE.Color(colorBHex) },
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
        precision mediump float;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float lenFade = pow(1.0 - vUv.x, 1.6) * smoothstep(0.0, 0.05, vUv.x);
          float across = abs(vUv.y - 0.5) * 2.0;
          float core = exp(-across * across * 6.0);
          float veil = exp(-across * across * 1.8) * 0.52;
          float ripple = 0.65 + 0.35 * sin(vUv.x * 24.0 - uTime * 3.5 + vUv.y * 5.0);
          vec3 col = mix(uColorA, uColorB, clamp(vUv.x * 0.85 + 0.15 * sin(vUv.x * 10.0 - uTime * 1.8), 0.0, 1.0));
          gl_FragColor = vec4(col * 1.32, lenFade * (core + veil) * ripple * 0.68);
        }
      `,
    });

    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
  }

  public reset(origin: THREE.Vector3): void {
    for (const p of this.points) p.copy(origin);
    this.initialized = true;
    this.rebuild();
  }

  public push(worldPos: THREE.Vector3, time: number): void {
    if (!this.initialized || this.points[0].distanceToSquared(worldPos) > 900) {
      this.reset(worldPos);
    } else {
      for (let i = this.maxPoints - 1; i > 0; i--) {
        this.points[i].copy(this.points[i - 1]);
      }
      this.points[0].copy(worldPos);
    }
    this.mat.uniforms.uTime.value = time;
    this.rebuild();
  }

  private rebuild(): void {
    const up = new THREE.Vector3(0, 1, 0);
    const tan = new THREE.Vector3();
    const side = new THREE.Vector3();
    for (let i = 0; i < this.maxPoints; i++) {
      const curr = this.points[i];
      const next = this.points[Math.min(i + 1, this.maxPoints - 1)];
      tan.subVectors(curr, next);
      if (tan.lengthSq() < 1e-6) tan.set(0, 0, -1);
      tan.normalize();
      side.crossVectors(tan, up);
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
      side.normalize();
      const t = i / (this.maxPoints - 1);
      const taper = (1.0 - t * 0.72) * (0.4 + 0.6 * Math.sin(t * Math.PI));
      const w = this.halfWidth * Math.max(0.16, taper);
      const idx = i * 6;
      this.positions[idx] = curr.x - side.x * w;
      this.positions[idx + 1] = curr.y - side.y * w;
      this.positions[idx + 2] = curr.z - side.z * w;
      this.positions[idx + 3] = curr.x + side.x * w;
      this.positions[idx + 4] = curr.y + side.y * w;
      this.positions[idx + 5] = curr.z + side.z * w;
    }
    (this.mesh.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    this.mat.dispose();
  }
}

interface BuiltVistaRing {
  spec: HorizonMythStorySpec;
  group: THREE.Group;
  ringMat: THREE.ShaderMaterial;
  waterMat: THREE.ShaderMaterial;
  bannerMesh: THREE.Mesh;
  bannerTex: THREE.CanvasTexture;
}

interface SculptedKunpengRig {
  root: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  bodyMat: THREE.ShaderMaterial;
  wingMat: THREE.ShaderMaterial;
  ribbonL: HorizonWorldRibbon;
  ribbonR: HorizonWorldRibbon;
  ribbonTail: HorizonWorldRibbon;
  wingTipL: THREE.Vector3;
  wingTipR: THREE.Vector3;
  tailTip: THREE.Vector3;
  smoothBank: number;
}

/**
 * Build a sleek, organic, museum-grade 3D Cetacean-Kunpeng fuselage + crescent horizontal fluke tail
 * Head faces +Z (matching THREE.Object3D.lookAt!), crescent whale tail extends to -Z.
 */
export function createSculptedKunpengBodyGeometry(length = 52): THREE.BufferGeometry {
  const segZ = 44;
  const segR = 24;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const halfLen = length * 0.5;

  for (let iz = 0; iz <= segZ; iz++) {
    const t = iz / segZ; // 0 = snout (+Z), 1 = fluke tip (-Z)
    const z = halfLen - t * length;

    // Sleek celestial whale silhouette: proud rounded brow -> broad shoulders -> tapered peduncle -> wide crescent fluke!
    let rx: number;
    let ry: number;
    let yOff = 0;
    if (t < 0.16) {
      // Rounded whale forehead & jaw
      const k = t / 0.16;
      const dome = Math.sin(k * Math.PI * 0.5);
      rx = 0.25 + dome * 4.4;
      ry = 0.25 + Math.pow(dome, 0.82) * 4.1;
      yOff = (1.0 - k) * 0.5;
    } else if (t < 0.74) {
      // Aerodynamic tapering whale torso & peduncle
      const k = (t - 0.16) / 0.58;
      rx = THREE.MathUtils.lerp(4.65, 1.15, Math.pow(k, 0.92));
      ry = THREE.MathUtils.lerp(4.35, 1.35, Math.pow(k, 0.85));
      yOff = Math.sin(k * Math.PI) * 0.55;
    } else {
      // Sweeping wide horizontal crescent whale fluke tail!
      const k = (t - 0.74) / 0.26;
      const spread = Math.sin(k * Math.PI);
      rx = 1.15 + spread * 9.8;
      ry = THREE.MathUtils.lerp(1.3, 0.28, k);
      yOff = -k * 0.35;
    }

    for (let ir = 0; ir <= segR; ir++) {
      const a = (ir / segR) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      // Add graceful dorsal crest ridge along top spine (sa > 0.75)
      const dorsalCrest =
        t > 0.14 && t < 0.78 && sa > 0.72
          ? Math.pow((sa - 0.72) / 0.28, 2.0) * Math.sin(((t - 0.14) / 0.64) * Math.PI) * 2.1
          : 0;
      // Subtle crescent notch backward at outer fluke tips
      const flukeSweepZ = t > 0.74 ? -Math.abs(ca) * ((t - 0.74) / 0.26) * 5.2 : 0;

      const x = ca * rx;
      const y = sa * ry + yOff + dorsalCrest;
      positions.push(x, y, z + flukeSweepZ);
      uvs.push(ir / segR, t);
    }
  }

  const stride = segR + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ir = 0; ir < segR; ir++) {
      const a = iz * stride + ir;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a sleek sculpted Dunhuang Phoenix avian body (+Z beak/crest -> -Z flowing tail base)
 */
export function createSculptedPhoenixBodyGeometry(length = 34): THREE.BufferGeometry {
  const segZ = 32;
  const segR = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const halfLen = length * 0.5;

  for (let iz = 0; iz <= segZ; iz++) {
    const t = iz / segZ; // 0 = beak (+Z), 1 = tail fan (-Z)
    const z = halfLen - t * length;
    let rx: number;
    let ry: number;
    let yOff = 0;
    if (t < 0.14) {
      // Crowned phoenix head & graceful curved neck
      const k = t / 0.14;
      rx = 0.2 + Math.sin(k * Math.PI) * 1.45;
      ry = 0.2 + Math.sin(k * Math.PI) * 1.55;
      yOff = 2.6 - k * 1.1;
    } else if (t < 0.34) {
      const k = (t - 0.14) / 0.2;
      rx = THREE.MathUtils.lerp(1.15, 3.1, k);
      ry = THREE.MathUtils.lerp(1.2, 2.75, k);
      yOff = THREE.MathUtils.lerp(1.5, 0.0, k);
    } else if (t < 0.78) {
      const k = (t - 0.34) / 0.44;
      rx = THREE.MathUtils.lerp(3.1, 0.85, k);
      ry = THREE.MathUtils.lerp(2.75, 0.75, k);
      yOff = -Math.sin(k * Math.PI) * 0.4;
    } else {
      // Flared feathered tail fan
      const k = (t - 0.78) / 0.22;
      rx = 0.85 + Math.sin(k * Math.PI) * 5.8;
      ry = THREE.MathUtils.lerp(0.75, 0.22, k);
      yOff = k * 0.4;
    }

    for (let ir = 0; ir <= segR; ir++) {
      const a = (ir / segR) * Math.PI * 2;
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const crown = t > 0.04 && t < 0.14 && sa > 0.7 ? 1.8 * Math.sin(((t - 0.04) / 0.1) * Math.PI) : 0;
      positions.push(ca * rx, sa * ry + yOff + crown, z);
      uvs.push(ir / segR, t);
    }
  }

  const stride = segR + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ir = 0; ir < segR; ir++) {
      const a = iz * stride + ir;
      const b = a + 1;
      const c = a + stride;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Paint a clean museum-grade Xuan-paper Calligraphy Floating Signboard for each 3D Horizon Vista Ring
 */
function createVistaRingBannerTexture(
  title: string,
  subtitle: string,
  accentHex: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 176;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Soft translucent ink-wash calligraphy plaque with delicate gilded horizontal rules
  const grad = ctx.createLinearGradient(0, 0, canvas.width, 0);
  grad.addColorStop(0, 'rgba(10, 16, 28, 0.0)');
  grad.addColorStop(0.14, 'rgba(10, 16, 28, 0.68)');
  grad.addColorStop(0.86, 'rgba(10, 16, 28, 0.68)');
  grad.addColorStop(1, 'rgba(10, 16, 28, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 18, canvas.width, 140);

  // Top & bottom thin gilded silk rules
  const ruleGrad = ctx.createLinearGradient(60, 0, 580, 0);
  ruleGrad.addColorStop(0, 'rgba(240, 206, 130, 0.0)');
  ruleGrad.addColorStop(0.25, accentHex);
  ruleGrad.addColorStop(0.75, accentHex);
  ruleGrad.addColorStop(1, 'rgba(240, 206, 130, 0.0)');
  ctx.strokeStyle = ruleGrad;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(64, 24);
  ctx.lineTo(576, 24);
  ctx.moveTo(64, 152);
  ctx.lineTo(576, 152);
  ctx.stroke();

  // Main calligraphic title
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff5dc';
  ctx.shadowColor = accentHex;
  ctx.shadowBlur = 14;
  ctx.font = '600 44px "Noto Serif SC", "STKaiti", "KaiTi", serif';
  ctx.fillText(title, 320, 74);

  // Subtle subtitle telling user: fly straight through to auto-trigger!
  ctx.shadowBlur = 6;
  ctx.fillStyle = accentHex;
  ctx.font = '500 24px "Noto Serif SC", "PingFang SC", sans-serif';
  ctx.fillText(subtitle, 320, 124);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * AAA Outer-Horizon Mythic Spectacle & 360° Distant Vista Engine (v9.1)
 * - Fixes ALL Kunpeng/Phoenix/Whale motion: sleek sculpted cetacean/avian bodies + real 2K wings +
 *   TRUE world-space trailing aurora ribbons + smooth continuous closed 3D splines (ZERO teleport, ZERO backwards tail!)
 * - Realm 2 Song Ink-Gold Cloud Dragon genuinely swims head-to-tail along a real 3D spline through mist peaks!
 * - ALL 4 REALMS gain rich 360° distant sculpted 3D vistas (mountain cliffs, floating palaces, crystal pagodas,
 *   obsidian monoliths, animated cascading sky-waterfalls & volumetric diagonal God-Rays)
 * - ALL 4 REALMS mount TWO visible glowing 3D Horizon Vista Rings (`天际观景光环`) right along the scenic corridor edges
 *   so players trigger outer-horizon mythic stories simply by FLYING THROUGH THEM (ZERO keypress required!).
 */
export class HorizonMythicSpectacleSystem {
  public readonly group = new THREE.Group();
  private readonly realm: RealmId;
  private readonly mats: THREE.ShaderMaterial[] = [];
  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly ribbons: HorizonWorldRibbon[] = [];
  private readonly vistaRings: BuiltVistaRing[] = [];
  private readonly extraSpectacles: HorizonExtraSpectacles;

  private orbitPhaseOffset = 0;
  private liveTitanFocusPos = new THREE.Vector3(-135, 34, -95);

  // Realm 1: Sculpted North-Sea Kunpeng on closed 3D sea-to-sky oval + Ocean-Skim Wake Ring
  private kunRig: SculptedKunpengRig | null = null;
  private kunCurve: THREE.CatmullRomCurve3 | null = null;
  private breachRingMesh: THREE.Mesh | null = null;
  private breachRingMat: THREE.ShaderMaterial | null = null;
  private breachWaveT = 1.0;

  // Realm 2: True 3D Spline-Swimming Song Ink-Gold Cloud Dragon + 48 GPU Flapping White Cranes
  private dragonCurve: THREE.CatmullRomCurve3 | null = null;
  private dragonGeo: THREE.BufferGeometry | null = null;
  private dragonHeadGroup: THREE.Group | null = null;
  private dragonRibbonL: HorizonWorldRibbon | null = null;
  private dragonRibbonR: HorizonWorldRibbon | null = null;
  private readonly dragonSegLen = 44;
  private readonly dragonSegRad = 12;
  private cranesMesh: THREE.InstancedMesh | null = null;
  private readonly craneCount = 48;
  private readonly craneDummy = new THREE.Object3D();

  // Realm 3: Sculpted Dunhuang Nine-Color Phoenix + Twin 88m Seven-Jewel Rainbow Halos
  private phoenixRig: SculptedKunpengRig | null = null;
  private phoenixCurve: THREE.CatmullRomCurve3 | null = null;

  // Realm 4: Twin Sculpted Counter-Weaving Yin-Yang Cosmic Kunpeng Whales + Polar Auroras + Astrolabe Rings
  private yangRig: SculptedKunpengRig | null = null;
  private yinRig: SculptedKunpengRig | null = null;
  private yangCurve: THREE.CatmullRomCurve3 | null = null;
  private yinCurve: THREE.CatmullRomCurve3 | null = null;
  private taijiBreachMesh: THREE.Mesh | null = null;
  private taijiBreachMat: THREE.ShaderMaterial | null = null;
  private taijiBreachWaveT = 1.0;

  // Distant floating lantern/spark field
  private farParticles: THREE.Points | null = null;

  // Scratch vectors (zero per-frame GC churn)
  private readonly tmpP0 = new THREE.Vector3();
  private readonly tmpP1 = new THREE.Vector3();
  private readonly tmpP2 = new THREE.Vector3();
  private readonly tmpT0 = new THREE.Vector3();
  private readonly tmpT1 = new THREE.Vector3();
  private readonly tmpCross = new THREE.Vector3();
  private readonly tmpW = new THREE.Vector3();

  constructor(realm: RealmId) {
    this.realm = realm;
    this.group.name = `HorizonMythicSpectacle_${realm}`;
    this.extraSpectacles = new HorizonExtraSpectacles(realm);
    this.group.add(this.extraSpectacles.group);
  }

  public async build(vault: AssetVault): Promise<void> {
    // 1. 360° Volumetric Diagonal Horizon God-Rays across ALL 4 realms
    this.buildHorizonGodRays();

    // 2. Rich 360° Distant Sculpted Landmarks & Cascading Celestial Sky-Waterfalls in ALL 4 realms!
    await this.buildDistantVistasAndWaterfalls(vault);

    // 3. Six Visible Glowing 3D Horizon Vista Rings (`天际观景光环`) per realm (ZERO-KEYPRESS auto-trigger!)
    this.buildHorizonVistaRings();

    // 4. Realm-Specific Living Mythic Titans & Phenomena (100% continuous closed 3D flight paths!)
    if (this.realm === 'starsea') {
      await this.buildStarSeaOuterSpectacle(vault);
    } else if (this.realm === 'inkcloud') {
      this.buildInkCloudOuterSpectacle();
    } else if (this.realm === 'crystal') {
      await this.buildCrystalOuterSpectacle(vault);
    } else {
      await this.buildTaijiOuterSpectacle(vault);
    }

    // 5. Four Additional Living 3D Quadrant Spectacles (NW, NE, SW, SE) per realm (= 16 new living vistas!)
    await this.extraSpectacles.build(vault);
  }

  /**
   * Smoothly align the realm's hero titan right onto the cinematic sweeping entry of its closed 3D orbit
   * and cleanly reset its world-space ribbon trails so there is ZERO streak glitch!
   */
  public triggerImmediateShowcase(currentTime: number): void {
    const lapRate = this.realm === 'inkcloud' ? 0.024 : this.realm === 'crystal' ? 0.026 : 0.022;
    const targetPhase = 0.06; // Heroic sea-skim -> gentle rising sweep right in front of the West panorama!
    const curPhase = (currentTime * lapRate) % 1.0;
    this.orbitPhaseOffset = (targetPhase - curPhase + 1.0) % 1.0;

    // Immediately step once to position & cleanly reset trails without any jump line
    this.updateTitans(0.016, currentTime, true);
  }

  /** Expose the live 3D world position of ANY of the 6 realm spectacles so cinema cameras track them smoothly! */
  public getLiveTitanWorldPos(out: THREE.Vector3, focusKey: HorizonFocusKey = 'titan'): THREE.Vector3 {
    if (focusKey === 'nw' || focusKey === 'ne' || focusKey === 'sw' || focusKey === 'se') {
      return this.extraSpectacles.getFocusWorldPos(focusKey, out);
    }
    return out.copy(this.liveTitanFocusPos);
  }

  // ==================== 1. 360° VOLUMETRIC DIAGONAL GOD-RAYS ====================
  private buildHorizonGodRays(): void {
    const palette: Record<RealmId, [string, string]> = {
      starsea: ['#ffd98c', '#68d8e8'],
      inkcloud: ['#fff2cc', '#7ce2ca'],
      crystal: ['#d4b4ff', '#74f0e8'],
      taiji: ['#f8dc96', '#7cb2ff'],
    };
    const [rayHex, rayHexB] = palette[this.realm];

    const rayGeo = new THREE.CylinderGeometry(4.2, 19.5, 175, 18, 1, true);
    this.geos.push(rayGeo);

    const rayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(rayHex) },
        uColorB: { value: new THREE.Color(rayHexB) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormV;
        varying vec3 vViewP;
        void main() {
          vUv = uv;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewP = -mv.xyz;
          vNormV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        varying vec3 vNormV;
        varying vec3 vViewP;
        void main() {
          float fres = pow(abs(dot(normalize(vNormV), normalize(vViewP))), 2.0);
          float vert = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.16, vUv.y);
          float shimmer = 0.72 + 0.28 * sin(vUv.x * 12.56 + uTime * 0.45 + vUv.y * 4.0);
          vec3 col = mix(uColorB, uColorA, 0.60 + 0.40 * vUv.y);
          gl_FragColor = vec4(col, fres * vert * shimmer * 0.125);
        }
      `,
    });
    this.mats.push(rayMat);

    const placements = [
      { pos: new THREE.Vector3(-175, 64, -95), rotZ: -0.28 },
      { pos: new THREE.Vector3(-130, 68, -170), rotZ: -0.22 },
      { pos: new THREE.Vector3(-188, 58, -10), rotZ: -0.32 },
      { pos: new THREE.Vector3(175, 64, -85), rotZ: 0.26 },
      { pos: new THREE.Vector3(132, 68, -168), rotZ: 0.21 },
      { pos: new THREE.Vector3(188, 56, -8), rotZ: 0.30 },
      { pos: new THREE.Vector3(-55, 72, -210), rotZ: -0.14 },
      { pos: new THREE.Vector3(58, 72, -210), rotZ: 0.14 },
    ];
    for (const p of placements) {
      const m = new THREE.Mesh(rayGeo, rayMat);
      m.position.copy(p.pos);
      m.rotation.z = p.rotZ;
      this.group.add(m);
    }
  }

  // ==================== 2. 360° SCULPTED DISTANT VISTAS + CASCADING CELESTIAL WATERFALLS ====================
  private async buildDistantVistasAndWaterfalls(vault: AssetVault): Promise<void> {
    const placeInstanced = async (
      modelName: string,
      targetHeight: number,
      transforms: Array<{ pos: THREE.Vector3; rotY: number; scale: number }>,
      opts: Parameters<AssetVault['extractInstancedSource']>[2]
    ) => {
      const { geometry, material } = await vault.extractInstancedSource(modelName, targetHeight, opts);
      const inst = new THREE.InstancedMesh(geometry, material, transforms.length);
      inst.name = `HorizonVista_${modelName}`;
      inst.frustumCulled = false;
      const d = new THREE.Object3D();
      transforms.forEach((tr, i) => {
        d.position.copy(tr.pos);
        d.rotation.set(0, tr.rotY, 0);
        d.scale.setScalar(tr.scale);
        d.updateMatrix();
        inst.setMatrixAt(i, d.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      this.group.add(inst);
    };

    // Shared animated GLSL Distant Celestial Sky-Waterfall shader (`远山天瀑`)
    const wfHex: Record<RealmId, [string, string]> = {
      starsea: ['#9cf4f2', '#ffe098'],
      inkcloud: ['#f4fff8', '#98e6d6'],
      crystal: ['#e4b8ff', '#82f6f0'],
      taiji: ['#ffe29a', '#86c0ff'],
    };
    const [wfA, wfB] = wfHex[this.realm];
    const wfMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColA: { value: new THREE.Color(wfA) },
        uColB: { value: new THREE.Color(wfB) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        uniform vec3 uColA;
        uniform vec3 uColB;
        varying vec2 vUv;
        void main() {
          float xEdge = smoothstep(0.0, 0.28, vUv.x) * smoothstep(1.0, 0.72, vUv.x);
          float yFade = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.86, vUv.y);
          float flow1 = 0.5 + 0.5 * sin(vUv.y * 26.0 + uTime * 4.8 + sin(vUv.x * 10.0) * 1.6);
          float flow2 = 0.5 + 0.5 * sin(vUv.y * 14.0 + uTime * 3.1 - vUv.x * 16.0);
          float foam = exp(-pow(vUv.y * 5.2, 2.0)) * 0.75;
          vec3 col = mix(uColA, uColB, vUv.y * 0.45 + flow2 * 0.35);
          float alpha = xEdge * yFade * (0.22 + 0.52 * flow1 * flow2 + foam) * 0.65;
          gl_FragColor = vec4(col * 1.25, alpha);
        }
      `,
    });
    this.mats.push(wfMat);

    const addDistantWaterfall = (pos: THREE.Vector3, width: number, height: number, faceY: number) => {
      const geo = new THREE.PlaneGeometry(width, height, 4, 12);
      this.geos.push(geo);
      const m = new THREE.Mesh(geo, wfMat);
      m.position.set(pos.x, height * 0.5 - 1.5, pos.z);
      m.rotation.y = faceY;
      this.group.add(m);
    };

    // Place rich layered 3D distant cliff-sanctuaries & cascading waterfalls around ALL 4 quadrants of EVERY realm!
    // Carefully kept outside r >= 158m so the moving titans (r ~ 110..175m) glide majestically IN FRONT of them!
    if (this.realm === 'starsea') {
      await placeInstanced(
        'floating_pavilion_v1',
        38,
        [
          { pos: new THREE.Vector3(-218, 22, -148), rotY: 0.9, scale: 1.35 },
          { pos: new THREE.Vector3(215, 18, -142), rotY: -0.9, scale: 1.3 },
          { pos: new THREE.Vector3(-198, 26, 48), rotY: 1.9, scale: 1.2 },
          { pos: new THREE.Vector3(198, 24, 52), rotY: -1.9, scale: 1.2 },
        ],
        { emissiveHex: 0x996d28, emissiveIntensity: 0.72, realmTintMode: 'starsea' }
      );
      addDistantWaterfall(new THREE.Vector3(-206, 0, -142), 14, 48, 0.85);
      addDistantWaterfall(new THREE.Vector3(204, 0, -135), 14, 46, -0.85);
      addDistantWaterfall(new THREE.Vector3(-120, 0, -218), 18, 56, 0.35);
      addDistantWaterfall(new THREE.Vector3(122, 0, -214), 16, 54, -0.35);
    } else if (this.realm === 'inkcloud') {
      await placeInstanced(
        'floating_pavilion',
        34,
        [
          { pos: new THREE.Vector3(-212, 24, -145), rotY: 0.85, scale: 1.28 },
          { pos: new THREE.Vector3(212, 22, -138), rotY: -0.85, scale: 1.28 },
          { pos: new THREE.Vector3(-105, 32, -225), rotY: 0.35, scale: 1.35 },
          { pos: new THREE.Vector3(110, 30, -222), rotY: -0.35, scale: 1.32 },
        ],
        { emissiveHex: 0x3b6e5e, emissiveIntensity: 0.48, realmTintMode: 'inkcloud_qinglv' }
      );
      addDistantWaterfall(new THREE.Vector3(-205, 0, -136), 15, 58, 0.85);
      addDistantWaterfall(new THREE.Vector3(205, 0, -130), 15, 56, -0.85);
      addDistantWaterfall(new THREE.Vector3(-100, 0, -212), 18, 66, 0.35);
      addDistantWaterfall(new THREE.Vector3(106, 0, -210), 16, 62, -0.35);
    } else if (this.realm === 'crystal') {
      // Dramatically enrich Realm 3 Crystal's 360° horizon with glowing amethyst-emerald mountain cliffs + crystal pagodas + prism waterfalls!
      const crystalPeaks: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.14;
        const r = 212 + (i % 3) * 26;
        crystalPeaks.push({
          pos: new THREE.Vector3(Math.cos(a) * r, -10 + (i % 3) * 5, Math.sin(a) * r - 36),
          rotY: a * 1.4,
          scale: 0.92 + (i % 3) * 0.24,
        });
      }
      await placeInstanced('ink_mountain_complex', 84, crystalPeaks, {
        colorTintHex: 0x6246a8,
        emissiveHex: 0x2c1b5c,
        emissiveIntensity: 0.52,
        roughnessScale: 0.62,
        metalnessAdd: 0.25,
        realmTintMode: 'crystal_liuli',
      });
      addDistantWaterfall(new THREE.Vector3(-206, 0, -132), 16, 54, 0.85);
      addDistantWaterfall(new THREE.Vector3(206, 0, -128), 16, 54, -0.85);
      addDistantWaterfall(new THREE.Vector3(-115, 0, -216), 18, 60, 0.35);
      addDistantWaterfall(new THREE.Vector3(118, 0, -212), 18, 58, -0.35);
    } else {
      // Realm 4 Taiji: add distant glowing obsidian star-gates & molten-gold monolith clusters + starlight waterfalls!
      await placeInstanced(
        'stargate_outer',
        44,
        [
          { pos: new THREE.Vector3(-218, 28, -145), rotY: 0.92, scale: 1.15 },
          { pos: new THREE.Vector3(218, 28, -140), rotY: -0.92, scale: 1.15 },
          { pos: new THREE.Vector3(-135, 34, -225), rotY: 0.45, scale: 1.2 },
          { pos: new THREE.Vector3(135, 34, -225), rotY: -0.45, scale: 1.2 },
        ],
        { colorTintHex: 0x3a322c, emissiveHex: 0xb8862e, emissiveIntensity: 0.62, realmTintMode: 'taiji_cosmos' }
      );
      addDistantWaterfall(new THREE.Vector3(-204, 0, -135), 14, 52, 0.85);
      addDistantWaterfall(new THREE.Vector3(204, 0, -130), 14, 52, -0.85);
    }
  }

  // ==================== 3. VISIBLE GLOWING 3D HORIZON VISTA RINGS (ZERO-KEYPRESS AUTO-TRIGGER!) ====================
  private buildHorizonVistaRings(): void {
    const specs = HORIZON_MYTH_STORIES[this.realm];
    const accentByRealm: Record<RealmId, [string, string]> = {
      starsea: ['#ffd87a', '#64ece6'],
      inkcloud: ['#f4d57c', '#6ad6b8'],
      crystal: ['#e4a6ff', '#72f4ec'],
      taiji: ['#ffe28a', '#7ab8ff'],
    };
    const [colA, colB] = accentByRealm[this.realm];

    const ringGeo = new THREE.PlaneGeometry(12.2, 12.2);
    const waterGeo = new THREE.PlaneGeometry(14.5, 14.5);
    const tetherGeo = new THREE.CylinderGeometry(0.18, 0.95, 10.5, 12, 1, true);
    const bannerGeo = new THREE.PlaneGeometry(10.8, 3.0);
    this.geos.push(ringGeo, waterGeo, tetherGeo, bannerGeo);

    for (const spec of specs) {
      const g = new THREE.Group();
      g.position.copy(spec.vistaRingPos);
      // Face each of the 6 glowing Vista Rings cleanly toward the sanctuary corridor center (-0, -24)
      g.rotation.y = Math.atan2(-spec.vistaRingPos.x, -24 - spec.vistaRingPos.z);

      const ringMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uWatched: { value: 0 },
          uColA: { value: new THREE.Color(colA) },
          uColB: { value: new THREE.Color(colB) },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          precision mediump float;
          uniform float uTime;
          uniform float uWatched;
          uniform vec3 uColA;
          uniform vec3 uColB;
          varying vec2 vUv;
          void main() {
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            if (r > 1.0) discard;
            float ang = atan(p.y, p.x);
            float outer = exp(-pow((r - 0.88) * 24.0, 2.0));
            float inner = exp(-pow((r - 0.72) * 28.0, 2.0)) * 0.72;
            float petals = smoothstep(0.45, 0.96, cos((ang - uTime * 0.65) * 12.0))
                         * exp(-pow((r - 0.80) * 16.0, 2.0));
            float portalMist = exp(-pow((r - 0.52) * 3.8, 2.0)) * (0.14 + 0.08 * sin(uTime * 2.4 + ang * 4.0));
            float vis = mix(0.95, 0.42, uWatched);
            vec3 col = mix(uColB, uColA, 0.5 + 0.5 * (outer + petals * 0.5));
            float alpha = clamp((outer * 0.95 + inner * 0.65 + petals * 0.85 + portalMist) * vis, 0.0, 1.0);
            gl_FragColor = vec4(col * 1.4, alpha);
          }
        `,
      });
      this.mats.push(ringMat);
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      g.add(ringMesh);

      // Soft vertical light column anchoring the Vista Ring gracefully to the water mirror below
      const tetherMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColA: { value: new THREE.Color(colA) },
          uColB: { value: new THREE.Color(colB) },
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          precision mediump float;
          uniform float uTime;
          uniform vec3 uColA;
          uniform vec3 uColB;
          varying vec2 vUv;
          void main() {
            float v = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.65, vUv.y);
            float pulse = 0.65 + 0.35 * sin(vUv.y * 12.0 - uTime * 2.8);
            vec3 col = mix(uColB, uColA, vUv.y);
            gl_FragColor = vec4(col * 1.2, v * pulse * 0.22);
          }
        `,
      });
      this.mats.push(tetherMat);
      const tetherMesh = new THREE.Mesh(tetherGeo, tetherMat);
      tetherMesh.position.y = -spec.vistaRingPos.y * 0.5;
      g.add(tetherMesh);

      // Grounded water-surface glowing lotus mandala directly below the ring
      const waterMat = ringMat.clone();
      this.mats.push(waterMat);
      const waterMesh = new THREE.Mesh(waterGeo, waterMat);
      waterMesh.rotation.x = -Math.PI * 0.5;
      waterMesh.position.set(spec.vistaRingPos.x, 0.30, spec.vistaRingPos.z);
      this.group.add(waterMesh);

      // Floating Xuan-paper Calligraphy Signboard right above the ring (always faces camera horizontally!)
      const bannerTex = createVistaRingBannerTexture(
        spec.vistaRingTag,
        '飞入光环 · 自动观远方奇观故事',
        colA
      );
      const bannerMat = new THREE.MeshBasicMaterial({
        map: bannerTex,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const bannerMesh = new THREE.Mesh(bannerGeo, bannerMat);
      bannerMesh.position.set(spec.vistaRingPos.x, spec.vistaRingPos.y + 7.6, spec.vistaRingPos.z);
      this.group.add(bannerMesh);

      this.group.add(g);
      this.vistaRings.push({ spec, group: g, ringMat, waterMat, bannerMesh, bannerTex });
    }
  }

  // ==================== SHARED HELPER: SCULPTED CETACEAN-KUNPENG / PHOENIX SHADER ====================
  private createMythicBodyMat(
    colCore: string,
    colGlow: string,
    colGold: string,
    isWing: boolean,
    isPhoenix = false
  ): THREE.ShaderMaterial {
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: !isWing,
      side: THREE.DoubleSide,
      blending: isWing ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uWingFlex: { value: 0 },
        uColCore: { value: new THREE.Color(colCore) },
        uColGlow: { value: new THREE.Color(colGlow) },
        uColGold: { value: new THREE.Color(colGold) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWingFlex;
        varying vec3 vNormalV;
        varying vec3 vViewP;
        varying vec2 vUv;
        varying vec3 vLocalP;
        void main() {
          vUv = uv;
          vec3 p = position;
          vLocalP = p;
          ${
            isWing
              ? `
          // Majestic slow aeroelastic wing-feather wave ("翼若垂天之云")
          float span = clamp(abs(p.x) / 0.175, 0.0, 1.0);
          float chord = clamp((p.z + 0.18) / 0.37, 0.0, 1.0);
          p.y += span * span * uWingFlex * 0.078 + span * chord * sin(uTime * 3.0 - span * 4.5) * 0.015;
          `
              : isPhoenix
                ? `
          // Subtle graceful avian breathing & tail-plume wave
          float tailT = clamp(uv.y, 0.0, 1.0);
          p.y += sin(uTime * 2.4 - tailT * 4.0) * tailT * tailT * 1.4;
          `
                : `
          // Natural graceful cetacean whale fluke undulation traveling smoothly from head (uv.y=0) -> fluke (uv.y=1)!
          float tailT = clamp(uv.y, 0.0, 1.0);
          float whaleWave = sin(uTime * 2.05 - tailT * 4.2);
          p.y += whaleWave * tailT * tailT * 3.6;
          p.x += cos(uTime * 1.35 - tailT * 3.2) * tailT * tailT * 1.05;
          `
          }
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vViewP = -mv.xyz;
          vNormalV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        uniform vec3 uColCore;
        uniform vec3 uColGlow;
        uniform vec3 uColGold;
        varying vec3 vNormalV;
        varying vec3 vViewP;
        varying vec2 vUv;
        varying vec3 vLocalP;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
          return fract(p.x * p.y);
        }

        void main() {
          vec3 N = normalize(vNormalV);
          vec3 V = normalize(vViewP);
          float fres = pow(1.0 - abs(dot(N, V)), ${isWing ? '1.55' : '2.05'});
          ${
            isPhoenix
              ? `
          // Dunhuang nine-color mineral iridescence across phoenix body & wings!
          vec3 rainbow = 0.56 + 0.44 * cos(vec3(0.0, 2.09, 4.18) + vUv.y * 5.2 + vUv.x * 3.4 - uTime * 0.55);
          float plume = 0.5 + 0.5 * sin(vUv.y * 28.0 + vUv.x * 18.0 - uTime * 2.8);
          vec3 col = mix(uColCore, rainbow, 0.58 + fres * 0.35);
          col = mix(col, uColGold, pow(fres, 2.2) * 0.78 + pow(plume, 4.0) * 0.42);
          `
              : `
          // Flowing bioluminescent starlight veins + gilded dorsal constellation ridge!
          float veins = 0.5 + 0.5 * sin(vLocalP.z * ${isWing ? '46.0' : '0.45'} + vLocalP.x * ${isWing ? '52.0' : '0.65'} - uTime * 2.1);
          float veinSharp = pow(veins, 4.2);
          float star = smoothstep(0.93, 1.0, hash21(floor(vUv * vec2(32.0, 64.0))));
          float twinkle = 0.65 + 0.35 * sin(uTime * 5.2 + vUv.y * 30.0);
          float flukeGlow = smoothstep(0.68, 0.96, vUv.y);
          vec3 col = mix(uColCore, uColGlow, fres * 0.85 + veinSharp * 0.38 + flukeGlow * 0.35);
          col += uColGold * (pow(fres, 2.3) * 0.92 + veinSharp * 0.48 + star * twinkle * 1.15);
          `
          }
          ${
            isWing
              ? `
          float spanFade = clamp(abs(vLocalP.x) / 0.175, 0.0, 1.0);
          float alpha = clamp((0.38 + fres * 0.62) * (0.62 + 0.38 * spanFade), 0.0, 0.92);
          gl_FragColor = vec4(col * 1.38, alpha);
          `
              : `
          gl_FragColor = vec4(col * 1.22, clamp(0.90 + fres * 0.10, 0.0, 1.0));
          `
          }
        }
      `,
    });
    this.mats.push(mat);
    return mat;
  }

  /** Build a complete Sculpted Winged Kunpeng / Phoenix Rig with REAL 2K sculpted wings & 3 world-space trailing ribbons */
  private async createWingedTitanRig(
    vault: AssetVault,
    cfg: {
      length: number;
      wingLModel: string;
      wingRModel: string;
      wingScale: number;
      colCore: string;
      colGlow: string;
      colGold: string;
      ribbonA: string;
      ribbonB: string;
      isPhoenix?: boolean;
    }
  ): Promise<SculptedKunpengRig> {
    const [wingLSrc, wingRSrc] = await Promise.all([
      vault.loadRaw(cfg.wingLModel),
      vault.loadRaw(cfg.wingRModel),
    ]);

    const bodyGeo = cfg.isPhoenix
      ? createSculptedPhoenixBodyGeometry(cfg.length)
      : createSculptedKunpengBodyGeometry(cfg.length);
    this.geos.push(bodyGeo);

    const bodyMat = this.createMythicBodyMat(cfg.colCore, cfg.colGlow, cfg.colGold, false, !!cfg.isPhoenix);
    const wingMat = this.createMythicBodyMat(cfg.colCore, cfg.colGlow, cfg.colGold, true, !!cfg.isPhoenix);

    const root = new THREE.Group();
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.frustumCulled = false;
    root.add(bodyMesh);

    const applyWingMat = (obj: THREE.Object3D) => {
      obj.traverse((ch) => {
        const m = ch as THREE.Mesh;
        if (m.isMesh) {
          m.material = wingMat;
          m.frustumCulled = false;
        }
      });
    };

    const wingLClone = wingLSrc.scene.clone(true);
    const wingRClone = wingRSrc.scene.clone(true);
    applyWingMat(wingLClone);
    applyWingMat(wingRClone);

    // Rotate wings by Math.PI so forewing leading edge aligns with +Z (forward!).
    // Rotating Y by PI flips X -> -X, so mount wingRClone (now x in [-0.175, 0]) on Left (-X)
    // and wingLClone (now x in [0, +0.175]) on Right (+X) so wings sweep WIDE OUTWARD ("翼若垂天之云")!
    wingLClone.rotation.y = Math.PI;
    wingRClone.rotation.y = Math.PI;

    const wingL = new THREE.Group();
    const wingR = new THREE.Group();
    wingL.scale.setScalar(cfg.wingScale);
    wingR.scale.setScalar(cfg.wingScale);
    wingL.position.set(-2.6, 1.2, cfg.length * 0.14);
    wingR.position.set(2.6, 1.2, cfg.length * 0.14);
    wingL.add(wingRClone);
    wingR.add(wingLClone);
    root.add(wingL, wingR);

    const ribbonL = new HorizonWorldRibbon(cfg.ribbonA, cfg.ribbonB, 2.2, 68);
    const ribbonR = new HorizonWorldRibbon(cfg.ribbonB, cfg.ribbonA, 2.2, 68);
    const ribbonTail = new HorizonWorldRibbon(cfg.colGold, cfg.ribbonA, 3.0, 74);
    this.ribbons.push(ribbonL, ribbonR, ribbonTail);

    this.group.add(root, ribbonL.mesh, ribbonR.mesh, ribbonTail.mesh);

    return {
      root,
      wingL,
      wingR,
      bodyMat,
      wingMat,
      ribbonL,
      ribbonR,
      ribbonTail,
      wingTipL: new THREE.Vector3(-0.165, 0.005, 0.085),
      wingTipR: new THREE.Vector3(0.165, 0.005, 0.085),
      tailTip: new THREE.Vector3(0, 0, -cfg.length * 0.48),
      smoothBank: 0,
    };
  }

  /** Step a Winged Titan smoothly along a closed 3D spline with realistic gentle banking & world-space trail wakes! */
  private stepWingedRigAlongCurve(
    rig: SculptedKunpengRig,
    curve: THREE.CatmullRomCurve3,
    u: number,
    time: number,
    flapHz: number,
    resetTrails: boolean
  ): THREE.Vector3 {
    const u0 = ((u % 1.0) + 1.0) % 1.0;
    const u1 = (u0 + 0.012) % 1.0;
    const u2 = (u0 + 0.028) % 1.0;

    curve.getPointAt(u0, this.tmpP0);
    curve.getPointAt(u1, this.tmpP1);
    curve.getPointAt(u2, this.tmpP2);

    // Subtle majestic aerodynamic lift on each slow wing downstroke
    const beatPhase = time * flapHz * Math.PI * 2.0;
    const flapAngle = Math.sin(beatPhase) * 0.38 + 0.08;
    const flex = -Math.cos(beatPhase) * 0.92;
    this.tmpP0.y += Math.max(0, -Math.cos(beatPhase)) * 1.1;

    // Smooth analytic banking from horizontal turn curvature (NEVER jarring snaps!)
    this.tmpT0.subVectors(this.tmpP1, this.tmpP0).setY(0).normalize();
    this.tmpT1.subVectors(this.tmpP2, this.tmpP1).setY(0).normalize();
    this.tmpCross.crossVectors(this.tmpT0, this.tmpT1);
    const targetBank = THREE.MathUtils.clamp(this.tmpCross.y * 3.8, -0.28, 0.28);
    rig.smoothBank = resetTrails ? targetBank : THREE.MathUtils.lerp(rig.smoothBank, targetBank, 0.08);

    rig.root.position.copy(this.tmpP0);
    rig.root.lookAt(this.tmpP1);
    rig.root.rotateZ(rig.smoothBank);

    rig.wingL.rotation.z = -flapAngle;
    rig.wingR.rotation.z = flapAngle;
    rig.wingMat.uniforms.uWingFlex.value = flex;

    rig.root.updateWorldMatrix(true, true);

    const tipL = this.tmpW.copy(rig.wingTipL).applyMatrix4(rig.wingL.matrixWorld).clone();
    const tipR = this.tmpW.copy(rig.wingTipR).applyMatrix4(rig.wingR.matrixWorld).clone();
    const tailW = this.tmpW.copy(rig.tailTip).applyMatrix4(rig.root.matrixWorld).clone();

    if (resetTrails) {
      rig.ribbonL.reset(tipL);
      rig.ribbonR.reset(tipR);
      rig.ribbonTail.reset(tailW);
    } else {
      rig.ribbonL.push(tipL, time);
      rig.ribbonR.push(tipR, time);
      rig.ribbonTail.push(tailW, time);
    }

    return this.tmpP0;
  }

  /** Helper: build a giant 76m ocean-skim glowing ripple shockwave ring on the far outer sea */
  private createSeaBreachRing(colA: string, colB: string): { mesh: THREE.Mesh; mat: THREE.ShaderMaterial } {
    const geo = new THREE.PlaneGeometry(82, 82);
    this.geos.push(geo);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uWave: { value: 0 },
        uColorA: { value: new THREE.Color(colA) },
        uColorB: { value: new THREE.Color(colB) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uWave;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          if (uWave <= 0.01 || uWave >= 0.99) discard;
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ring1 = exp(-pow((r - uWave) * 14.0, 2.0));
          float ring2 = exp(-pow((r - uWave * 0.68) * 16.0, 2.0)) * 0.65;
          float fade = (1.0 - uWave) * smoothstep(0.0, 0.14, uWave);
          vec3 col = mix(uColorB, uColorA, ring1);
          gl_FragColor = vec4(col * 1.5, clamp(ring1 + ring2, 0.0, 1.0) * fade * 0.85);
        }
      `,
    });
    this.mats.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.rotation.x = -Math.PI * 0.5;
    mesh.position.y = 0.35;
    return { mesh, mat };
  }

  // ==================== REALM 1: SCULPTED NORTH-SEA KUNPENG + FAR EAST STAR-SKIFF LANTERNS ====================
  private async buildStarSeaOuterSpectacle(vault: AssetVault): Promise<void> {
    this.kunRig = await this.createWingedTitanRig(vault, {
      length: 54,
      wingLModel: 'butterfly_indigo_wing_l',
      wingRModel: 'butterfly_indigo_wing_r',
      wingScale: 148,
      colCore: '#143c6e',
      colGlow: '#66f2ea',
      colGold: '#ffd978',
      ribbonA: '#68ece6',
      ribbonB: '#ffd87a',
    });

    // Smooth continuous closed convex 3D ocean-to-sky grand oval (ZERO teleporting, max pitch ~14 deg!)
    this.kunCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-112, 12, -22),  // Gentle luminous sea-skim over West mirror sea
        new THREE.Vector3(-156, 26, -62),  // Smooth heroic climbing sweep across West vista
        new THREE.Vector3(-168, 44, -120), // Gliding broadside through West diagonal God-Rays
        new THREE.Vector3(-126, 52, -168), // High crest over distant NW cliffs & waterfalls
        new THREE.Vector3(-72, 40, -142),  // Sweeping majestically across North-West sky (clearly visible from spawn!)
        new THREE.Vector3(-76, 22, -72),   // Calm shallow glide back toward the mirror sea
      ],
      true,
      'centripetal'
    );

    const ring = this.createSeaBreachRing('#ffd87a', '#5ae8e4');
    this.breachRingMesh = ring.mesh;
    this.breachRingMat = ring.mat;
    this.breachRingMesh.position.set(-112, 0.35, -22);
    this.group.add(this.breachRingMesh);

    // 72 Distant Floating Star-Skiff Lanterns drifting serenely across the empty East Star-Sea
    this.buildFarLanternField('#ffd67a', '#70e8e4', 155, -72, false);
  }

  // ==================== REALM 2: TRUE 3D SPLINE-SWIMMING SONG INK-GOLD CLOUD DRAGON + 48 WHITE CRANES ====================
  private buildInkCloudOuterSpectacle(): void {
    // Closed 3D undulating cloud-sea spline winding majestically across West & North-West peaks!
    this.dragonCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-118, 28, -28),
        new THREE.Vector3(-158, 42, -74),
        new THREE.Vector3(-168, 54, -132),
        new THREE.Vector3(-120, 48, -172),
        new THREE.Vector3(-76, 36, -138),
        new THREE.Vector3(-82, 26, -74),
      ],
      true,
      'centripetal'
    );

    // Real 3D tapered dynamic tubular mesh rebuilt smoothly along the spline every frame!
    const vCount = (this.dragonSegLen + 1) * (this.dragonSegRad + 1);
    const positions = new Float32Array(vCount * 3);
    const uvs = new Float32Array(vCount * 2);
    const indices: number[] = [];
    const stride = this.dragonSegRad + 1;
    for (let i = 0; i <= this.dragonSegLen; i++) {
      const s = i / this.dragonSegLen;
      for (let j = 0; j <= this.dragonSegRad; j++) {
        const idx = i * stride + j;
        uvs[idx * 2] = j / this.dragonSegRad;
        uvs[idx * 2 + 1] = s;
        if (i < this.dragonSegLen && j < this.dragonSegRad) {
          const a = idx;
          const b = a + 1;
          const c = a + stride;
          const d = c + 1;
          indices.push(a, c, b, b, c, d);
        }
      }
    }

    this.dragonGeo = new THREE.BufferGeometry();
    this.dragonGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.dragonGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    this.dragonGeo.setIndex(indices);
    this.geos.push(this.dragonGeo);

    const dragonMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float s = vUv.y; // 0 = head, 1 = tail
          float ang = vUv.x * 6.28318;
          // Song Dynasty Chen Rong Ink-Jade Dragon Scales + Liquid Gold Dorsal Spine Ridge!
          float scales = 0.5 + 0.5 * sin(s * 145.0 + sin(ang * 4.0) * 1.4) * cos(ang * 6.0);
          float dorsal = smoothstep(0.55, 0.96, sin(ang));
          float goldRidge = pow(dorsal, 2.4) * (0.7 + 0.3 * sin(s * 38.0 - uTime * 3.0));
          float mistFade = smoothstep(1.0, 0.78, s) * (0.65 + 0.35 * sin(s * 9.0 - uTime * 1.2));

          vec3 inkJade = mix(vec3(0.08, 0.24, 0.25), vec3(0.22, 0.62, 0.52), scales * 0.68 + 0.32);
          vec3 col = mix(inkJade, vec3(0.98, 0.84, 0.44), goldRidge * 0.92);
          gl_FragColor = vec4(col * 1.2, clamp(mistFade * (0.74 + goldRidge * 0.26), 0.0, 0.96));
        }
      `,
    });
    this.mats.push(dragonMat);

    const dragonMesh = new THREE.Mesh(this.dragonGeo, dragonMat);
    dragonMesh.frustumCulled = false;
    this.group.add(dragonMesh);

    // Sculpted Gilded Dragon Head + Glowing Amber Eyes + Antler Horns riding cleanly at spine segment 0!
    this.dragonHeadGroup = new THREE.Group();
    const headGeo = new THREE.ConeGeometry(4.6, 13.5, 10);
    headGeo.rotateX(Math.PI * 0.5);
    const hornGeo = new THREE.ConeGeometry(0.65, 8.5, 6);
    const eyeGeo = new THREE.SphereGeometry(0.85, 10, 8);
    this.geos.push(headGeo, hornGeo, eyeGeo);

    const headMat = new THREE.MeshBasicMaterial({ color: '#266656' });
    const goldMat = new THREE.MeshBasicMaterial({ color: '#ffe48e' });

    const snout = new THREE.Mesh(headGeo, headMat);
    const hornL = new THREE.Mesh(hornGeo, goldMat);
    hornL.position.set(-2.4, 3.6, -2.5);
    hornL.rotation.set(-0.65, 0, 0.42);
    const hornR = new THREE.Mesh(hornGeo, goldMat);
    hornR.position.set(2.4, 3.6, -2.5);
    hornR.rotation.set(-0.65, 0, -0.42);
    const eyeL = new THREE.Mesh(eyeGeo, goldMat);
    eyeL.position.set(-2.3, 1.4, 2.2);
    const eyeR = new THREE.Mesh(eyeGeo, goldMat);
    eyeR.position.set(2.3, 1.4, 2.2);
    this.dragonHeadGroup.add(snout, hornL, hornR, eyeL, eyeR);
    this.group.add(this.dragonHeadGroup);

    // Twin Flowing Ink-Gold Dragon Whisker / Cloud-Wake Ribbons trailing behind the dragon's head!
    this.dragonRibbonL = new HorizonWorldRibbon('#ffe084', '#56d6b4', 1.6, 56);
    this.dragonRibbonR = new HorizonWorldRibbon('#56d6b4', '#ffe084', 1.6, 56);
    this.ribbons.push(this.dragonRibbonL, this.dragonRibbonR);
    this.group.add(this.dragonRibbonL.mesh, this.dragonRibbonR.mesh);

    // 48 GPU Vertex-Shader Flapping White Immortal Cranes (`远山千鹤阵`) circling BOTH empty West & East horizons!
    const craneGeo = new THREE.BufferGeometry();
    const verts = new Float32Array([
      0, 0, -1.6,  -1.8, 0.1, 0.2,   0, 0, 1.4,
      -1.8, 0.1, 0.2,  -4.2, 0.0, 0.9,  -1.1, 0, 1.2,
      0, 0, -1.6,   0, 0, 1.4,   1.8, 0.1, 0.2,
      1.8, 0.1, 0.2,   1.1, 0, 1.2,   4.2, 0.0, 0.9,
      -0.25, 0, -1.5,   0.25, 0, -1.5,   0, 0.1, -3.4,
      -0.35, 0, 1.3,   0, 0.05, 2.9,   0.35, 0, 1.3,
    ]);
    craneGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    craneGeo.computeVertexNormals();
    this.geos.push(craneGeo);

    const craneMat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying float vWing;
        void main() {
          vec3 pos = position;
          float span = abs(pos.x) / 4.2;
          float phase = instanceMatrix[3][0] * 0.17 + instanceMatrix[3][2] * 0.13;
          pos.y += sin(uTime * 4.6 + phase) * span * span * 2.1;
          vWing = span;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        varying float vWing;
        void main() {
          vec3 col = mix(vec3(0.98, 0.96, 0.90), vec3(0.16, 0.22, 0.24), smoothstep(0.68, 0.98, vWing));
          gl_FragColor = vec4(col * 1.15, 0.94);
        }
      `,
    });
    this.mats.push(craneMat);
    this.cranesMesh = new THREE.InstancedMesh(craneGeo, craneMat, this.craneCount);
    this.cranesMesh.frustumCulled = false;
    this.group.add(this.cranesMesh);
  }

  private updateSplineDragon(uHead: number, time: number, resetTrails: boolean): THREE.Vector3 {
    if (!this.dragonCurve || !this.dragonGeo || !this.dragonHeadGroup) return this.liveTitanFocusPos;
    const posAttr = this.dragonGeo.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const stride = this.dragonSegRad + 1;
    const bodySpanU = 0.24; // ~105 meters sleek dragon body curving gracefully along the 3D sky spline!
    const up = new THREE.Vector3(0, 1, 0);
    const pCurr = new THREE.Vector3();
    const pNext = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const right = new THREE.Vector3();
    const binorm = new THREE.Vector3();
    const headWorld = new THREE.Vector3();
    const headLook = new THREE.Vector3();

    for (let i = 0; i <= this.dragonSegLen; i++) {
      const s = i / this.dragonSegLen;
      const u = ((uHead - s * bodySpanU) % 1.0 + 1.0) % 1.0;
      const uAhead = (u + 0.008) % 1.0;
      this.dragonCurve.getPointAt(u, pCurr);
      this.dragonCurve.getPointAt(uAhead, pNext);

      // Natural serpentine sky-swimming undulation perpendicular to spline!
      tan.subVectors(pNext, pCurr).normalize();
      right.crossVectors(tan, up);
      if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
      right.normalize();
      binorm.crossVectors(right, tan).normalize();

      const waveAmp = 1.6 + s * 4.2;
      pCurr.addScaledVector(right, Math.sin(time * 2.5 - s * 11.5) * waveAmp);
      pCurr.addScaledVector(binorm, Math.cos(time * 2.0 - s * 9.5) * (waveAmp * 0.55));

      if (i === 0) {
        headWorld.copy(pCurr);
        headLook.copy(pCurr).addScaledVector(tan, 8.0);
      }

      const girth = 3.8 * smoothstepJS(0.0, 0.08, s) * (1.0 - s * 0.84) + 0.55;
      for (let j = 0; j <= this.dragonSegRad; j++) {
        const ang = (j / this.dragonSegRad) * Math.PI * 2.0;
        const ca = Math.cos(ang);
        const sa = Math.sin(ang);
        const dorsalCrest = sa > 0.65 ? Math.pow((sa - 0.65) / 0.35, 2.0) * 2.6 * (1.0 - s * 0.6) : 0;
        const idx = (i * stride + j) * 3;
        arr[idx] = pCurr.x + right.x * (ca * girth) + binorm.x * (sa * girth + dorsalCrest);
        arr[idx + 1] = pCurr.y + right.y * (ca * girth) + binorm.y * (sa * girth + dorsalCrest);
        arr[idx + 2] = pCurr.z + right.z * (ca * girth) + binorm.z * (sa * girth + dorsalCrest);
      }
    }
    posAttr.needsUpdate = true;

    this.dragonHeadGroup.position.copy(headWorld);
    this.dragonHeadGroup.lookAt(headLook);
    this.dragonHeadGroup.updateWorldMatrix(true, true);

    const wL = new THREE.Vector3(-3.2, 0.5, 1.5).applyMatrix4(this.dragonHeadGroup.matrixWorld);
    const wR = new THREE.Vector3(3.2, 0.5, 1.5).applyMatrix4(this.dragonHeadGroup.matrixWorld);
    if (resetTrails) {
      this.dragonRibbonL?.reset(wL);
      this.dragonRibbonR?.reset(wR);
    } else {
      this.dragonRibbonL?.push(wL, time);
      this.dragonRibbonR?.push(wR, time);
    }

    return headWorld;
  }

  // ==================== REALM 3: SCULPTED DUNHUANG NINE-COLOR PHOENIX + TWIN 88m RAINBOW HALOS ====================
  private async buildCrystalOuterSpectacle(vault: AssetVault): Promise<void> {
    this.phoenixRig = await this.createWingedTitanRig(vault, {
      length: 38,
      wingLModel: 'butterfly_celadon_wing_l',
      wingRModel: 'butterfly_celadon_wing_r',
      wingScale: 152,
      colCore: '#5c2c96',
      colGlow: '#78f6ee',
      colGold: '#ffe082',
      ribbonA: '#ffcb6e',
      ribbonB: '#d892ff',
      isPhoenix: true,
    });

    this.phoenixCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-116, 26, -24),
        new THREE.Vector3(-162, 38, -76),
        new THREE.Vector3(-156, 52, -138),
        new THREE.Vector3(-106, 48, -168),
        new THREE.Vector3(-72, 36, -124),
        new THREE.Vector3(-84, 24, -62),
      ],
      true,
      'centripetal'
    );

    // Twin Colossal 92m Dunhuang Seven-Jewel Rainbow Halos glowing over West & East crystal horizons!
    const haloGeo = new THREE.PlaneGeometry(92, 92);
    this.geos.push(haloGeo);
    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);
          float band = exp(-pow((r - 0.78) * 10.0, 2.0));
          float inner = exp(-pow((r - 0.52) * 14.0, 2.0)) * 0.65;
          float lotus = smoothstep(0.45, 0.96, cos((ang + uTime * 0.22) * 12.0)) * exp(-pow((r - 0.64) * 12.0, 2.0));
          vec3 rainbow = 0.58 + 0.42 * cos(vec3(0.0, 2.09, 4.18) + r * 14.0 - uTime * 0.5);
          float a = clamp((band * 0.72 + inner * 0.45 + lotus * 0.55) * 0.52, 0.0, 0.68);
          gl_FragColor = vec4(rainbow * 1.35, a);
        }
      `,
    });
    this.mats.push(haloMat);

    const haloW = new THREE.Mesh(haloGeo, haloMat);
    haloW.position.set(-188, 38, -90);
    haloW.rotation.y = Math.PI * 0.36;
    const haloE = new THREE.Mesh(haloGeo, haloMat);
    haloE.position.set(188, 36, -82);
    haloE.rotation.y = -Math.PI * 0.36;
    this.group.add(haloW, haloE);

    // 72 Ascending Distant Crystal Heart-Lanterns
    this.buildFarLanternField('#e8a4ff', '#72f2ec', 158, -75, true);
  }

  // ==================== REALM 4: TWIN SCULPTED YIN-YANG KUNPENG WHALES + POLAR AURORAS + ASTROLABE ====================
  private async buildTaijiOuterSpectacle(vault: AssetVault): Promise<void> {
    const [yang, yin] = await Promise.all([
      this.createWingedTitanRig(vault, {
        length: 48,
        wingLModel: 'butterfly_celadon_wing_l',
        wingRModel: 'butterfly_celadon_wing_r',
        wingScale: 132,
        colCore: '#6b4714',
        colGlow: '#ffe594',
        colGold: '#fff8dc',
        ribbonA: '#ffe082',
        ribbonB: '#ffaa44',
      }),
      this.createWingedTitanRig(vault, {
        length: 48,
        wingLModel: 'butterfly_indigo_wing_l',
        wingRModel: 'butterfly_indigo_wing_r',
        wingScale: 132,
        colCore: '#142a64',
        colGlow: '#7ec2ff',
        colGold: '#e4f2ff',
        ribbonA: '#78b8ff',
        ribbonB: '#b894ff',
      }),
    ]);
    this.yangRig = yang;
    this.yinRig = yin;

    // Twin gracefully braided continuous closed 3D sea-to-sky cosmic ovals (ZERO teleporting!)
    this.yangCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-118, 13, -24),
        new THREE.Vector3(-164, 30, -68),
        new THREE.Vector3(-174, 48, -128),
        new THREE.Vector3(-126, 54, -172),
        new THREE.Vector3(-76, 40, -142),
        new THREE.Vector3(-82, 22, -74),
      ],
      true,
      'centripetal'
    );
    this.yinCurve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(-102, 24, -30),
        new THREE.Vector3(-148, 14, -74),
        new THREE.Vector3(-162, 34, -134),
        new THREE.Vector3(-118, 44, -176),
        new THREE.Vector3(-68, 52, -136),
        new THREE.Vector3(-74, 34, -66),
      ],
      true,
      'centripetal'
    );

    const breach = this.createSeaBreachRing('#ffe08c', '#7ab8ff');
    this.taijiBreachMesh = breach.mesh;
    this.taijiBreachMat = breach.mat;
    this.taijiBreachMesh.position.set(-118, 0.35, -24);
    this.group.add(this.taijiBreachMesh);

    // 3 Sweeping 240m Nine-Heaven Polar Aurora Curtains spanning West, North, and East cosmic skies!
    const auroraGeo = new THREE.PlaneGeometry(240, 76, 64, 16);
    this.geos.push(auroraGeo);
    const auroraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          pos.z += sin(uv.x * 9.0 + uTime * 0.45) * 18.0 + cos(uv.x * 16.0 - uTime * 0.32) * 8.0;
          pos.y += sin(uv.x * 6.0 - uTime * 0.35) * 6.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float endFade = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);
          float vertFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          float curtains = 0.5 + 0.5 * sin(vUv.x * 38.0 + sin(vUv.y * 6.0 - uTime * 0.8) * 2.2 - uTime * 0.9);
          float shimmer = pow(curtains, 2.2);
          vec3 col = mix(vec3(0.42, 0.72, 1.0), vec3(1.0, 0.84, 0.48), vUv.y * 0.65 + shimmer * 0.35);
          gl_FragColor = vec4(col * 1.28, endFade * vertFade * (0.15 + shimmer * 0.35));
        }
      `,
    });
    this.mats.push(auroraMat);

    const auroraW = new THREE.Mesh(auroraGeo, auroraMat);
    auroraW.position.set(-198, 60, -95);
    auroraW.rotation.y = Math.PI * 0.38;
    const auroraE = new THREE.Mesh(auroraGeo, auroraMat);
    auroraE.position.set(198, 60, -85);
    auroraE.rotation.y = -Math.PI * 0.38;
    const auroraN = new THREE.Mesh(auroraGeo, auroraMat);
    auroraN.position.set(0, 74, -238);
    this.group.add(auroraW, auroraE, auroraN);

    // Twin 106m Rotating 28-Mansion Cosmic Astrolabe Rings
    const astroGeo = new THREE.PlaneGeometry(106, 106);
    this.geos.push(astroGeo);
    const astroMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);
          float r1 = exp(-pow((r - 0.90) * 26.0, 2.0));
          float r2 = exp(-pow((r - 0.68) * 26.0, 2.0));
          float ticks = smoothstep(0.68, 0.96, cos((ang + uTime * 0.14) * 28.0))
                      * smoothstep(0.68, 0.72, r) * smoothstep(0.90, 0.86, r);
          vec3 col = mix(vec3(0.55, 0.80, 1.0), vec3(1.0, 0.85, 0.48), r1 + ticks);
          gl_FragColor = vec4(col * 1.28, clamp((r1 * 0.8 + r2 * 0.6 + ticks * 0.75) * 0.48, 0.0, 0.64));
        }
      `,
    });
    this.mats.push(astroMat);
    const astroW = new THREE.Mesh(astroGeo, astroMat);
    astroW.position.set(-204, 50, -112);
    astroW.rotation.y = Math.PI * 0.35;
    const astroE = new THREE.Mesh(astroGeo, astroMat);
    astroE.position.set(204, 50, -102);
    astroE.rotation.y = -Math.PI * 0.35;
    this.group.add(astroW, astroE);
  }

  /** Circular glowing far-horizon lantern / skiff motes (ZERO square PointsMaterial!) */
  private buildFarLanternField(
    colA: string,
    colB: string,
    centerX: number,
    centerZ: number,
    ascending: boolean
  ): void {
    const count = 72;
    const pos = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const side = i < 48 ? 1 : -1;
      pos[i * 3] = side * centerX + (Math.random() - 0.5) * 68;
      pos[i * 3 + 1] = 2.5 + Math.random() * (ascending ? 54 : 24);
      pos[i * 3 + 2] = centerZ + (Math.random() - 0.5) * 140;
      phase[i] = Math.random() * 6.283;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
    this.geos.push(geo);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAscend: { value: ascending ? 1.0 : 0.0 },
        uColorA: { value: new THREE.Color(colA) },
        uColorB: { value: new THREE.Color(colB) },
      },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        uniform float uAscend;
        varying float vHue;
        void main() {
          vec3 p = position;
          p.y = uAscend > 0.5
            ? mod(p.y + uTime * 1.45, 58.0) + 1.5
            : p.y + sin(uTime * 0.9 + aPhase) * 2.2;
          p.z += sin(uTime * 0.35 + aPhase) * 6.5;
          vHue = fract(aPhase * 0.77);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = max(10.0, -mv.z);
          gl_PointSize = clamp(1850.0 / dist, 4.5, 22.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying float vHue;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float core = exp(-r * r * 28.0);
          float halo = exp(-r * r * 5.5) * 0.58;
          vec3 col = mix(uColorA, uColorB, vHue * 0.5);
          col = mix(col, vec3(1.0, 0.98, 0.90), core);
          gl_FragColor = vec4(col * 1.4, clamp(core + halo, 0.0, 1.0));
        }
      `,
    });
    this.mats.push(mat);
    this.farParticles = new THREE.Points(geo, mat);
    this.farParticles.frustumCulled = false;
    this.group.add(this.farParticles);
  }

  private updateTitans(dt: number, time: number, resetTrails: boolean): void {
    const cDt = Math.min(dt, 0.05);

    // Realm 1: Sculpted North-Sea Kunpeng gliding gracefully on closed 3D ocean-to-sky oval!
    if (this.kunRig && this.kunCurve) {
      const u = (time * 0.022 + this.orbitPhaseOffset) % 1.0;
      const p = this.stepWingedRigAlongCurve(this.kunRig, this.kunCurve, u, time, 0.25, resetTrails);
      this.liveTitanFocusPos.copy(p);

      // Trigger expanding glowing ocean-skim ripple ring smoothly whenever Kunpeng skims low over the mirror sea!
      if (this.breachRingMesh && this.breachRingMat) {
        if (p.y < 16.5 && this.breachWaveT >= 0.96) {
          this.breachWaveT = 0.02;
          this.breachRingMesh.position.set(p.x, 0.35, p.z);
        }
        if (this.breachWaveT < 1.0) {
          this.breachWaveT = Math.min(1.0, this.breachWaveT + cDt * 0.28);
          this.breachRingMat.uniforms.uWave.value = this.breachWaveT < 0.99 ? this.breachWaveT : 0;
        }
      }
    }

    // Realm 2: True 3D Spline-Swimming Song Ink-Gold Cloud Dragon + 48 GPU Flapping Cranes!
    if (this.dragonCurve && this.dragonGeo) {
      const u = (time * 0.024 + this.orbitPhaseOffset) % 1.0;
      const headP = this.updateSplineDragon(u, time, resetTrails);
      this.liveTitanFocusPos.copy(headP);
    }
    if (this.cranesMesh) {
      const pA = new THREE.Vector3();
      const pB = new THREE.Vector3();
      for (let i = 0; i < this.craneCount; i++) {
        const isEast = i >= 24;
        const idx = i % 24;
        const cx = isEast ? 148 : -148;
        const cz = -82;
        const ang = time * 0.17 + (idx / 24) * Math.PI * 2.0 + (isEast ? 1.2 : 0);
        const rad = 34 + (idx % 5) * 9.5;
        const h = 34 + (idx % 4) * 7.0 + Math.sin(time * 0.7 + idx) * 2.5;
        pA.set(cx + Math.cos(ang) * rad, h, cz + Math.sin(ang) * rad);
        const angN = ang + 0.06;
        pB.set(cx + Math.cos(angN) * rad, h + Math.cos(time * 0.7 + idx) * 0.2, cz + Math.sin(angN) * rad);
        this.craneDummy.position.copy(pA);
        this.craneDummy.lookAt(pB);
        this.craneDummy.scale.setScalar(0.88 + (idx % 3) * 0.24);
        this.craneDummy.updateMatrix();
        this.cranesMesh.setMatrixAt(i, this.craneDummy.matrix);
      }
      this.cranesMesh.instanceMatrix.needsUpdate = true;
    }

    // Realm 3: Sculpted Dunhuang Nine-Color Phoenix gliding smoothly with 3 trailing silk ribbons!
    if (this.phoenixRig && this.phoenixCurve) {
      const u = (time * 0.026 + this.orbitPhaseOffset) % 1.0;
      const p = this.stepWingedRigAlongCurve(this.phoenixRig, this.phoenixCurve, u, time, 0.34, resetTrails);
      this.liveTitanFocusPos.copy(p);
    }

    // Realm 4: Twin Counter-Weaving Sculpted Gold-Yang & Sapphire-Yin Cosmic Kunpeng Whales!
    if (this.yangRig && this.yinRig && this.yangCurve && this.yinCurve) {
      const u1 = (time * 0.022 + this.orbitPhaseOffset) % 1.0;
      const u2 = (u1 + 0.14) % 1.0;
      const pYang = this.stepWingedRigAlongCurve(this.yangRig, this.yangCurve, u1, time, 0.24, resetTrails).clone();
      const pYin = this.stepWingedRigAlongCurve(this.yinRig, this.yinCurve, u2, time + 1.4, 0.24, resetTrails).clone();
      this.liveTitanFocusPos.copy(pYang).lerp(pYin, 0.45);

      if (this.taijiBreachMesh && this.taijiBreachMat) {
        if (pYang.y < 16.5 && this.taijiBreachWaveT >= 0.96) {
          this.taijiBreachWaveT = 0.02;
          this.taijiBreachMesh.position.set(pYang.x, 0.35, pYang.z);
        }
        if (this.taijiBreachWaveT < 1.0) {
          this.taijiBreachWaveT = Math.min(1.0, this.taijiBreachWaveT + cDt * 0.28);
          this.taijiBreachMat.uniforms.uWave.value = this.taijiBreachWaveT < 0.99 ? this.taijiBreachWaveT : 0;
        }
      }
    }
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    cameraPos: THREE.Vector3,
    watchedIds: Set<string>,
    paused: boolean
  ): HorizonSpectacleUpdateResult {
    for (const m of this.mats) {
      if (m.uniforms.uTime) m.uniforms.uTime.value = time;
    }

    this.updateTitans(dt, time, false);
    this.extraSpectacles.update(dt, time);

    // Update visible 3D Horizon Vista Rings & check ZERO-KEYPRESS fly-through auto-triggers!
    let autoTriggerStory: HorizonMythStorySpec | null = null;
    let nearReplayStory: HorizonMythStorySpec | null = null;

    for (const vr of this.vistaRings) {
      const watched = watchedIds.has(vr.spec.id);
      vr.ringMat.uniforms.uWatched.value = watched ? 1.0 : 0.0;
      vr.waterMat.uniforms.uWatched.value = watched ? 1.0 : 0.0;

      // Gentle vertical breathing float & camera-facing calligraphy banner
      vr.group.position.y = vr.spec.vistaRingPos.y + Math.sin(time * 1.4 + vr.spec.vistaRingPos.x) * 0.45;
      vr.bannerMesh.position.y = vr.group.position.y + 7.4;
      const dx = cameraPos.x - vr.bannerMesh.position.x;
      const dz = cameraPos.z - vr.bannerMesh.position.z;
      vr.bannerMesh.rotation.y = Math.atan2(dx, dz);

      if (!paused) {
        const distSq = playerPos.distanceToSquared(vr.group.position);
        if (!watched && distSq < 11.8 * 11.8 && !autoTriggerStory) {
          autoTriggerStory = vr.spec;
        } else if (watched && distSq < 13.5 * 13.5 && !nearReplayStory) {
          nearReplayStory = vr.spec;
        }
      }
    }

    return { autoTriggerStory, nearReplayStory };
  }

  public dispose(): void {
    this.extraSpectacles.dispose();
    this.ribbons.forEach((r) => r.dispose());
    this.vistaRings.forEach((vr) => {
      vr.bannerTex.dispose();
      (vr.bannerMesh.material as THREE.Material).dispose();
    });
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    AssetVault.disposeSubtree(this.group);
  }
}

function smoothstepJS(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}
