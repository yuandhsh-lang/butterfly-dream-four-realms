import * as THREE from 'three';
import { RealmId } from '../types';
import { AssetVault } from '../core/AssetVault';
import {
  createSculptedKunpengBodyGeometry,
  createSculptedPhoenixBodyGeometry,
} from './HorizonMythicSpectacleSystem';

/**
 * Colossal Sweeping Aurora / Ink-Gold / Prismatic Sky-Wake Ribbon Trail
 * Tears through the clouds behind each wingtip of a soaring Kunpeng or Peng-Phoenix!
 */
class SkyLeviathanRibbon {
  public readonly mesh: THREE.Mesh;
  private readonly maxPoints = 88;
  private readonly points: THREE.Vector3[] = [];
  private readonly positions: Float32Array;
  private readonly mat: THREE.ShaderMaterial;
  private readonly halfWidth: number;

  constructor(colorAHex: string, colorBHex: string, halfWidth = 1.65) {
    this.halfWidth = halfWidth;
    for (let i = 0; i < this.maxPoints; i++) this.points.push(new THREE.Vector3(0, -500, 0));

    const vCount = this.maxPoints * 2;
    this.positions = new Float32Array(vCount * 3);
    const uvs = new Float32Array(vCount * 2);
    const indices: number[] = [];

    for (let i = 0; i < this.maxPoints; i++) {
      const t = i / (this.maxPoints - 1);
      uvs[i * 4] = t;
      uvs[i * 4 + 1] = 0;
      uvs[i * 4 + 2] = t;
      uvs[i * 4 + 3] = 1;
      if (i < this.maxPoints - 1) {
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
        uVisibility: { value: 0 },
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
        varying vec2 vUv;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        uniform float uTime;
        uniform float uVisibility;
        void main() {
          if (uVisibility <= 0.005) discard;
          float lenFade = pow(1.0 - vUv.x, 1.75) * smoothstep(0.0, 0.06, vUv.x);
          float across = abs(vUv.y - 0.5) * 2.0;
          float core = exp(-across * across * 6.5);
          float auroraSilk = exp(-across * across * 1.8) * 0.48;
          float flow = 0.65 + 0.35 * sin(vUv.x * 22.0 - uTime * 3.8 + vUv.y * 4.0);
          vec3 col = mix(uColorA, uColorB, clamp(vUv.x * 0.85 + 0.15 * sin(vUv.x * 12.0 - uTime * 2.0), 0.0, 1.0));
          float alpha = lenFade * (core + auroraSilk) * flow * uVisibility * 0.72;
          gl_FragColor = vec4(col * (1.28 * flow), alpha);
        }
      `,
    });

    this.mesh = new THREE.Mesh(geo, this.mat);
    this.mesh.frustumCulled = false;
  }

  public reset(origin: THREE.Vector3): void {
    for (const p of this.points) p.copy(origin);
    this.mat.uniforms.uVisibility.value = 0;
    this.rebuild();
  }

  public push(worldPos: THREE.Vector3, time: number, visibility: number): void {
    for (let i = this.maxPoints - 1; i > 0; i--) {
      this.points[i].copy(this.points[i - 1]);
    }
    this.points[0].copy(worldPos);
    this.mat.uniforms.uTime.value = time;
    this.mat.uniforms.uVisibility.value = visibility;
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
      const taper = (1.0 - (i / (this.maxPoints - 1)) * 0.72) * (0.45 + 0.55 * Math.sin((i / this.maxPoints) * Math.PI));
      const w = this.halfWidth * Math.max(0.18, taper);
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

interface LeviathanInstance {
  root: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  bodyMat: THREE.ShaderMaterial;
  wingMat: THREE.ShaderMaterial;
  ribbonL: SkyLeviathanRibbon;
  ribbonR: SkyLeviathanRibbon;
  wingTipL: THREE.Vector3;
  wingTipR: THREE.Vector3;
  tailTip: THREE.Vector3;
  auraLight: THREE.PointLight;
  // Periodic majestic flyby state
  phase: 'resting' | 'soaring';
  timer: number;
  restDuration: number;
  flightDuration: number;
  curve: THREE.CatmullRomCurve3;
  flightIndex: number;
  isYangTwin?: boolean;
  flapRateHz: number;
}

/**
 * AAA Mythical Sky Leviathan System (《庄子·逍遥游》北冥鲲鹏 / 青绿墨鹏 / 七宝琉璃鲲 / 阴阳双鲲鹏)
 * Inspired by 《逆水寒》鲲鹏祥瑞 × 《黑神话：悟空》远景神兽 × 《大鱼海棠》:
 * - Built 100% from REAL 2K sculpted Lux3D meshes (`spirit_koi`, `celestial_guardian`, `butterfly_wing_l/r`)
 *   with ZERO crude low-poly primitive geometry!
 * - Periodic awe-inspiring high-altitude flybys across each realm with full AAA VFX:
 *   1. Custom Celestial Nebula / Qinglv Ink-Gold / Prismatic Liuli / Yin-Yang Cosmic Fresnel + Star-Vein Shaders
 *   2. Real GPU vertex S-curve body undulation + majestic slow aeroelastic wing-cloud billowing ("翼若垂天之云")
 *   3. Twin colossal 130m glowing aurora sky-wake ribbons + 380 circular starlight & cloud-vortex wake particles
 */
export class MythicalSkyLeviathanSystem {
  public readonly group = new THREE.Group();
  private readonly realm: RealmId;
  private readonly leviathans: LeviathanInstance[] = [];

  // Shared 380-particle Circular Starlight & Cloud-Vortex Wake Pool (ZERO squares!)
  private readonly wakeCount = 380;
  private readonly wakePoints: THREE.Points;
  private readonly wakeMat: THREE.ShaderMaterial;
  private readonly wakePos: Float32Array;
  private readonly wakeVel: Float32Array;
  private readonly wakeLife: Float32Array;
  private readonly wakeMaxLife: Float32Array;
  private readonly wakeSize: Float32Array;
  private readonly wakeMix: Float32Array;
  private wakeCursor = 0;

  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpNext = new THREE.Vector3();
  private readonly tmpTipL = new THREE.Vector3();
  private readonly tmpTipR = new THREE.Vector3();
  private readonly tmpTail = new THREE.Vector3();

  constructor(realm: RealmId) {
    this.realm = realm;
    this.group.name = `MythicalSkyLeviathans_${realm}`;

    const wakeColors: Record<RealmId, [string, string]> = {
      starsea: ['#74e8e4', '#ffd878'],
      inkcloud: ['#f5d888', '#5ec4aa'],
      crystal: ['#d49cff', '#7af0ea'],
      taiji: ['#ffe084', '#6aa4ff'],
    };
    const [wColA, wColB] = wakeColors[realm];

    this.wakePos = new Float32Array(this.wakeCount * 3);
    this.wakeVel = new Float32Array(this.wakeCount * 3);
    this.wakeLife = new Float32Array(this.wakeCount);
    this.wakeMaxLife = new Float32Array(this.wakeCount);
    this.wakeSize = new Float32Array(this.wakeCount);
    this.wakeMix = new Float32Array(this.wakeCount);
    this.wakePos.fill(-999);
    this.wakeMaxLife.fill(1.0);
    this.wakeSize.fill(1.0);

    const wGeo = new THREE.BufferGeometry();
    wGeo.setAttribute('position', new THREE.BufferAttribute(this.wakePos, 3));
    wGeo.setAttribute('aLife', new THREE.BufferAttribute(this.wakeLife, 1));
    wGeo.setAttribute('aMaxLife', new THREE.BufferAttribute(this.wakeMaxLife, 1));
    wGeo.setAttribute('aSize', new THREE.BufferAttribute(this.wakeSize, 1));
    wGeo.setAttribute('aMix', new THREE.BufferAttribute(this.wakeMix, 1));

    this.wakeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color(wColA) },
        uColorB: { value: new THREE.Color(wColB) },
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      },
      vertexShader: /* glsl */ `
        attribute float aLife;
        attribute float aMaxLife;
        attribute float aSize;
        attribute float aMix;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        varying float vMix;
        varying float vTwinkle;
        void main() {
          float life01 = clamp(aLife / max(0.01, aMaxLife), 0.0, 1.0);
          vAlpha = smoothstep(0.0, 0.22, life01) * smoothstep(1.0, 0.82, life01);
          vMix = aMix;
          vTwinkle = 0.72 + 0.28 * sin(uTime * 7.5 + aMix * 42.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(2.0, -mv.z);
          float expand = 0.65 + (1.0 - life01) * 0.75;
          gl_PointSize = aLife > 0.01 ? clamp((aSize * 460.0 * expand * uPixelRatio) / dist, 1.5, 44.0) : 0.0;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying float vAlpha;
        varying float vMix;
        varying float vTwinkle;
        void main() {
          if (vAlpha <= 0.005) discard;
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float core = exp(-r * r * 28.0);
          float halo = exp(-r * r * 5.8) * 0.48;
          float glint = (exp(-abs(c.x) * 28.0) * exp(-abs(c.y) * 5.5) + exp(-abs(c.y) * 28.0) * exp(-abs(c.x) * 5.5)) * 0.35;
          vec3 col = mix(uColorA, uColorB, vMix);
          col = mix(col, vec3(1.0, 0.98, 0.92), clamp(core + glint, 0.0, 1.0));
          gl_FragColor = vec4(col * 1.32, clamp(core + halo + glint, 0.0, 1.0) * vAlpha * vTwinkle);
        }
      `,
    });

    this.wakePoints = new THREE.Points(wGeo, this.wakeMat);
    this.wakePoints.frustumCulled = false;
    this.group.add(this.wakePoints);
  }

  public async build(vault: AssetVault): Promise<void> {
    if (this.realm === 'starsea') {
      // Realm 1: 北冥星鲲化鹏 (Colossal Sapphire-Gold Starlit Celestial Kunpeng)
      await this.spawnMythicBeast(vault, {
        bodyModel: 'spirit_koi',
        wingLModel: 'butterfly_indigo_wing_l',
        wingRModel: 'butterfly_indigo_wing_r',
        bodyHeight: 24,
        wingScale: 138,
        colorCore: '#143b6b',
        colorGlow: '#66f0ec',
        colorGold: '#ffd876',
        ribbonA: '#68ece6',
        ribbonB: '#ffd470',
        initialDelaySec: 3.5,
        restDuration: 15.0,
        flightDuration: 26.0,
        flapRateHz: 0.32,
      });
    } else if (this.realm === 'inkcloud') {
      // Realm 2: 千里青绿大鹏神凤 (Colossal Song-Painting Malachite & Gold Peng-Phoenix)
      await this.spawnMythicBeast(vault, {
        bodyModel: 'celestial_guardian',
        wingLModel: 'butterfly_celadon_wing_l',
        wingRModel: 'butterfly_celadon_wing_r',
        bodyHeight: 22,
        wingScale: 126,
        colorCore: '#1f5a52',
        colorGlow: '#82ebd0',
        colorGold: '#f7d47c',
        ribbonA: '#f5d47e',
        ribbonB: '#52b8a4',
        initialDelaySec: 3.2,
        restDuration: 14.0,
        flightDuration: 24.0,
        flapRateHz: 0.36,
      });
    } else if (this.realm === 'crystal') {
      // Realm 3: 敦煌七宝琉璃星鲲 (Colossal Prismatic Amethyst-Emerald Crystal Kunpeng)
      await this.spawnMythicBeast(vault, {
        bodyModel: 'spirit_koi',
        wingLModel: 'butterfly_celadon_wing_l',
        wingRModel: 'butterfly_celadon_wing_r',
        bodyHeight: 24,
        wingScale: 142,
        colorCore: '#42226e',
        colorGlow: '#84f6ee',
        colorGold: '#e2a6ff',
        ribbonA: '#82f2ec',
        ribbonB: '#d69cff',
        initialDelaySec: 3.5,
        restDuration: 15.0,
        flightDuration: 25.0,
        flapRateHz: 0.34,
      });
    } else {
      // Realm 4: 阴阳双鲲鹏合璧 (Twin Counter-Orbiting Yang Gold Peng & Yin Sapphire Kun!)
      await this.spawnMythicBeast(vault, {
        bodyModel: 'spirit_koi',
        wingLModel: 'butterfly_celadon_wing_l',
        wingRModel: 'butterfly_celadon_wing_r',
        bodyHeight: 25,
        wingScale: 146,
        colorCore: '#6b4714',
        colorGlow: '#ffe594',
        colorGold: '#fff5d4',
        ribbonA: '#ffe082',
        ribbonB: '#fff6da',
        initialDelaySec: 2.5,
        restDuration: 11.0,
        flightDuration: 28.0,
        flapRateHz: 0.3,
        isYangTwin: true,
      });
      await this.spawnMythicBeast(vault, {
        bodyModel: 'spirit_koi',
        wingLModel: 'butterfly_indigo_wing_l',
        wingRModel: 'butterfly_indigo_wing_r',
        bodyHeight: 25,
        wingScale: 146,
        colorCore: '#142a5e',
        colorGlow: '#7cb8ff',
        colorGold: '#dbeeff',
        ribbonA: '#70aeff',
        ribbonB: '#dceeff',
        initialDelaySec: 5.5,
        restDuration: 11.0,
        flightDuration: 28.0,
        flapRateHz: 0.3,
        isYangTwin: false,
      });
    }
  }

  private createMythicShader(
    colorCore: string,
    colorGlow: string,
    colorGold: string,
    isWing: boolean
  ): THREE.ShaderMaterial {
    return new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: !isWing,
      side: THREE.DoubleSide,
      blending: isWing ? THREE.AdditiveBlending : THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uVisibility: { value: 0 },
        uWingFlex: { value: 0 },
        uColorCore: { value: new THREE.Color(colorCore) },
        uColorGlow: { value: new THREE.Color(colorGlow) },
        uColorGold: { value: new THREE.Color(colorGold) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uWingFlex;
        varying vec3 vNormalV;
        varying vec3 vViewP;
        varying vec3 vLocalP;
        void main() {
          vec3 p = position;
          vLocalP = p;
          ${
            isWing
              ? `
          float span = clamp(abs(p.x) / 0.175, 0.0, 1.0);
          float chord = clamp((p.z + 0.18) / 0.37, 0.0, 1.0);
          p.y += span * span * uWingFlex * 0.072 + span * chord * sin(uTime * 3.2 - span * 4.6) * 0.014;
          `
              : `
          // True cetacean whale fluke undulation: steady proud head (uv.y=0, +Z) -> graceful sweeping tail (uv.y=1, -Z)!
          float tailT = clamp(uv.y, 0.0, 1.0);
          p.y += sin(uTime * 2.0 - tailT * 4.2) * tailT * tailT * 3.1;
          p.x += cos(uTime * 1.3 - tailT * 3.0) * tailT * tailT * 0.85;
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
        uniform float uVisibility;
        uniform vec3 uColorCore;
        uniform vec3 uColorGlow;
        uniform vec3 uColorGold;
        varying vec3 vNormalV;
        varying vec3 vViewP;
        varying vec3 vLocalP;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
          return fract(p.x * p.y);
        }

        void main() {
          if (uVisibility <= 0.005) discard;
          vec3 N = normalize(vNormalV);
          vec3 V = normalize(vViewP);
          float fres = pow(1.0 - abs(dot(N, V)), ${isWing ? '1.65' : '2.15'});

          // Flowing cosmic nebula & gilded Chinese filigree veins across the Kunpeng
          float veins = 0.5 + 0.5 * sin(vLocalP.x * ${isWing ? '52.0' : '0.85'} + vLocalP.z * ${isWing ? '42.0' : '0.65'} - uTime * 2.2);
          float veinSharp = pow(veins, 4.0);
          float starSpark = smoothstep(0.92, 1.0, hash21(floor(vLocalP.xz * ${isWing ? '90.0' : '1.6'})));
          float twinkle = 0.6 + 0.4 * sin(uTime * 5.0 + vLocalP.x * 20.0);

          vec3 col = mix(uColorCore, uColorGlow, fres * 0.85 + veinSharp * 0.35);
          col += uColorGold * (pow(fres, 2.4) * 0.95 + veinSharp * 0.45 + starSpark * twinkle * 1.1);
          ${
            isWing
              ? `
          float spanFade = clamp(abs(vLocalP.x) / 0.175, 0.0, 1.0);
          float alpha = clamp((0.36 + fres * 0.62 + veinSharp * 0.25) * (0.65 + 0.35 * spanFade), 0.0, 0.92) * uVisibility;
          gl_FragColor = vec4(col * 1.32, alpha);
          `
              : `
          float alpha = clamp(0.86 + fres * 0.14, 0.0, 1.0) * uVisibility;
          gl_FragColor = vec4(col * 1.15, alpha);
          `
          }
        }
      `,
    });
  }

  private async spawnMythicBeast(
    vault: AssetVault,
    cfg: {
      bodyModel: string;
      wingLModel: string;
      wingRModel: string;
      bodyHeight: number;
      wingScale: number;
      colorCore: string;
      colorGlow: string;
      colorGold: string;
      ribbonA: string;
      ribbonB: string;
      initialDelaySec: number;
      restDuration: number;
      flightDuration: number;
      flapRateHz: number;
      isYangTwin?: boolean;
    }
  ): Promise<void> {
    const [wingLSrc, wingRSrc] = await Promise.all([
      vault.loadRaw(cfg.wingLModel),
      vault.loadRaw(cfg.wingRModel),
    ]);

    // Use sleek sculpted 3D Cetacean-Kunpeng or Phoenix body (+Z head, -Z crescent tail fluke)
    // so the overhead soaring leviathan glides organically with ZERO stiff curled-koi head wagging!
    const isPhoenixBody = cfg.bodyModel === 'celestial_guardian';
    const bodyGeo = isPhoenixBody
      ? createSculptedPhoenixBodyGeometry(cfg.bodyHeight * 1.55)
      : createSculptedKunpengBodyGeometry(cfg.bodyHeight * 1.85);

    const bodyMat = this.createMythicShader(cfg.colorCore, cfg.colorGlow, cfg.colorGold, false);
    const wingMat = this.createMythicShader(cfg.colorCore, cfg.colorGlow, cfg.colorGold, true);

    const root = new THREE.Group();
    root.name = `MythicLeviathan_${this.realm}`;
    root.visible = false;

    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.frustumCulled = false;
    root.add(bodyMesh);

    const applyWingMat = (obj: THREE.Object3D) => {
      obj.traverse((child) => {
        const m = child as THREE.Mesh;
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

    const wingL = new THREE.Group();
    const wingR = new THREE.Group();
    wingL.scale.setScalar(cfg.wingScale);
    wingR.scale.setScalar(cfg.wingScale);
    // Rotate wings by Math.PI so leading edge faces +Z (Object3D.lookAt forward!).
    // Since rotating Y by PI flips X -> -X, mount wingRClone on Left (-X) & wingLClone on Right (+X) so wings sweep WIDE OUTWARD!
    wingLClone.rotation.y = Math.PI;
    wingRClone.rotation.y = Math.PI;
    wingL.position.set(-2.4, 1.0, 2.5);
    wingR.position.set(2.4, 1.0, 2.5);
    wingL.add(wingRClone);
    wingR.add(wingLClone);
    root.add(wingL, wingR);

    const auraLight = new THREE.PointLight(cfg.colorGlow, 140, 130, 1.5);
    auraLight.position.set(0, 4, 0);
    root.add(auraLight);

    const ribbonL = new SkyLeviathanRibbon(cfg.ribbonA, cfg.ribbonB, 1.8);
    const ribbonR = new SkyLeviathanRibbon(cfg.ribbonB, cfg.ribbonA, 1.8);

    this.group.add(root, ribbonL.mesh, ribbonR.mesh);

    const curve = this.buildSweepTrajectory(0, cfg.isYangTwin);
    this.leviathans.push({
      root,
      wingL,
      wingR,
      bodyMat,
      wingMat,
      ribbonL,
      ribbonR,
      wingTipL: new THREE.Vector3(-0.165, 0.005, 0.085),
      wingTipR: new THREE.Vector3(0.165, 0.005, 0.085),
      tailTip: new THREE.Vector3(0, 0, -cfg.bodyHeight * 0.72),
      auraLight,
      phase: 'resting',
      timer: cfg.restDuration - cfg.initialDelaySec,
      restDuration: cfg.restDuration,
      flightDuration: cfg.flightDuration,
      curve,
      flightIndex: 0,
      isYangTwin: cfg.isYangTwin,
      flapRateHz: cfg.flapRateHz,
    });
  }

  /** Sweeping epic high-altitude trajectory arching gracefully across the distant vista & overhead clouds */
  private buildSweepTrajectory(flightIndex: number, isYangTwin?: boolean): THREE.CatmullRomCurve3 {
    const dir = isYangTwin !== undefined ? (isYangTwin ? 1 : -1) : flightIndex % 2 === 0 ? 1 : -1;
    const altBase = 48 + (flightIndex % 3) * 12;
    const depthOffset = (flightIndex % 2) * -28;

    if (this.realm === 'taiji') {
      // Majestic grand celestial arc spiraling around the Taiji cosmic dome!
      const r = 135;
      const pts: THREE.Vector3[] = [];
      const startAng = dir > 0 ? -Math.PI * 0.85 : Math.PI * 0.15;
      for (let i = 0; i <= 5; i++) {
        const u = i / 5;
        const a = startAng + dir * u * Math.PI * 1.45;
        const y = 36 + Math.sin(u * Math.PI) * 44 + (isYangTwin ? 6 : -4);
        pts.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r - 56));
      }
      return new THREE.CatmullRomCurve3(pts);
    }

    return new THREE.CatmullRomCurve3([
      new THREE.Vector3(-230 * dir, altBase - 14, -75 + depthOffset),
      new THREE.Vector3(-115 * dir, altBase + 16, -112 + depthOffset),
      new THREE.Vector3(0, altBase + 26, -125 + depthOffset),
      new THREE.Vector3(115 * dir, altBase + 14, -104 + depthOffset),
      new THREE.Vector3(235 * dir, altBase - 10, -68 + depthOffset),
    ]);
  }

  private emitWakeMote(pos: THREE.Vector3, count: number): void {
    for (let i = 0; i < count; i++) {
      const idx = this.wakeCursor;
      this.wakeCursor = (this.wakeCursor + 1) % this.wakeCount;
      this.wakePos[idx * 3] = pos.x + (Math.random() - 0.5) * 4.5;
      this.wakePos[idx * 3 + 1] = pos.y + (Math.random() - 0.5) * 3.0;
      this.wakePos[idx * 3 + 2] = pos.z + (Math.random() - 0.5) * 4.5;
      this.wakeVel[idx * 3] = (Math.random() - 0.5) * 1.8;
      this.wakeVel[idx * 3 + 1] = -0.4 + Math.random() * 1.2;
      this.wakeVel[idx * 3 + 2] = (Math.random() - 0.5) * 1.8;
      const life = 2.4 + Math.random() * 2.8;
      this.wakeLife[idx] = life;
      this.wakeMaxLife[idx] = life;
      this.wakeSize[idx] = 1.1 + Math.random() * 1.9;
      this.wakeMix[idx] = Math.random();
    }
  }

  /** Immediately summon the realm's resting Kunpeng / Peng-Phoenix for cinematic meditation or awakening moments! */
  public triggerImmediateFlyby(): void {
    for (const lv of this.leviathans) {
      if (lv.phase === 'resting') {
        lv.timer = Math.max(lv.timer, lv.restDuration - 0.6);
      }
    }
  }

  public update(dt: number, time: number, onFlybyStart?: () => void): void {
    const cDt = Math.min(dt, 0.05);
    this.wakeMat.uniforms.uTime.value = time;

    for (const lv of this.leviathans) {
      lv.timer += cDt;

      if (lv.phase === 'resting') {
        if (lv.timer >= lv.restDuration) {
          lv.phase = 'soaring';
          lv.timer = 0;
          lv.flightIndex++;
          lv.curve = this.buildSweepTrajectory(lv.flightIndex, lv.isYangTwin);
          lv.curve.getPointAt(0, this.tmpPos);
          lv.root.position.copy(this.tmpPos);
          lv.root.visible = true;
          lv.ribbonL.reset(this.tmpPos);
          lv.ribbonR.reset(this.tmpPos);
          onFlybyStart?.();
        }
      } else {
        const u = lv.timer / lv.flightDuration;
        if (u >= 1.0) {
          lv.phase = 'resting';
          lv.timer = 0;
          lv.root.visible = false;
          lv.bodyMat.uniforms.uVisibility.value = 0;
          lv.wingMat.uniforms.uVisibility.value = 0;
          lv.auraLight.intensity = 0;
        } else {
          // Smooth misty cloud emergence (0..12%) & starlight cloud dissolve (86..100%)
          const vis =
            THREE.MathUtils.smoothstep(u, 0.0, 0.12) * THREE.MathUtils.smoothstep(1.0, 0.86, u);

          lv.curve.getPointAt(u, this.tmpPos);
          lv.curve.getPointAt(Math.min(1, u + 0.015), this.tmpNext);

          // Colossal slow majestic wingbeat ("翼若垂天之云")
          const beatPhase = time * lv.flapRateHz * Math.PI * 2;
          const flapAngle = Math.sin(beatPhase) * 0.44 + 0.12;
          const flex = -Math.cos(beatPhase) * 0.95;

          // Subtle aerodynamic heave on colossal downstroke
          this.tmpPos.y += Math.max(0, -Math.cos(beatPhase)) * 1.4;
          lv.root.position.copy(this.tmpPos);
          lv.root.lookAt(this.tmpNext);
          // Graceful sweeping bank into the sky arc
          lv.root.rotateZ(Math.sin(u * Math.PI) * 0.16 * (lv.isYangTwin === false ? -1 : 1));

          lv.wingL.rotation.z = -flapAngle;
          lv.wingR.rotation.z = flapAngle;
          lv.bodyMat.uniforms.uTime.value = time;
          lv.bodyMat.uniforms.uVisibility.value = vis;
          lv.wingMat.uniforms.uTime.value = time;
          lv.wingMat.uniforms.uVisibility.value = vis;
          lv.wingMat.uniforms.uWingFlex.value = flex;
          lv.auraLight.intensity = 150 * vis;

          lv.root.updateWorldMatrix(true, true);
          this.tmpTipL.copy(lv.wingTipL).applyMatrix4(lv.wingL.matrixWorld);
          this.tmpTipR.copy(lv.wingTipR).applyMatrix4(lv.wingR.matrixWorld);
          this.tmpTail.copy(lv.tailTip).applyMatrix4(lv.root.matrixWorld);

          lv.ribbonL.push(this.tmpTipL, time, vis);
          lv.ribbonR.push(this.tmpTipR, time, vis);

          if (vis > 0.15) {
            this.emitWakeMote(this.tmpTipL, 1);
            this.emitWakeMote(this.tmpTipR, 1);
            if (Math.random() < 0.65) this.emitWakeMote(this.tmpTail, 1);
          }
        }
      }
    }

    // Update 380 circular cosmic starlight wake motes
    for (let i = 0; i < this.wakeCount; i++) {
      if (this.wakeLife[i] > 0) {
        this.wakeLife[i] = Math.max(0, this.wakeLife[i] - cDt);
        this.wakePos[i * 3] += this.wakeVel[i * 3] * cDt;
        this.wakePos[i * 3 + 1] += this.wakeVel[i * 3 + 1] * cDt;
        this.wakePos[i * 3 + 2] += this.wakeVel[i * 3 + 2] * cDt;
      } else {
        this.wakePos[i * 3 + 1] = -999;
      }
    }
    (this.wakePoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.wakePoints.geometry.attributes.aLife as THREE.BufferAttribute).needsUpdate = true;
    (this.wakePoints.geometry.attributes.aMaxLife as THREE.BufferAttribute).needsUpdate = true;
    (this.wakePoints.geometry.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
    (this.wakePoints.geometry.attributes.aMix as THREE.BufferAttribute).needsUpdate = true;
  }

  public dispose(): void {
    for (const lv of this.leviathans) {
      lv.ribbonL.dispose();
      lv.ribbonR.dispose();
      lv.bodyMat.dispose();
      lv.wingMat.dispose();
      AssetVault.disposeSubtree(lv.root);
    }
    this.wakePoints.geometry.dispose();
    this.wakeMat.dispose();
  }
}
