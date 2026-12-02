import * as THREE from 'three';
import { QualityTier, RealmId } from '../types';
import { AssetVault } from '../core/AssetVault';
import { OrientalSkyDome } from '../shaders/ChineseSkyShader';
import { JadeMirrorWater } from '../shaders/JadeWaterShader';
import { OrientalLandscapeSystem } from '../shaders/OrientalLandscapeSystem';
import { GPUParticleSwarmSystem } from '../shaders/GPUParticleSwarmSystem';
import { DreamGateAndTunnel } from '../gameplay/DreamGateAndTunnel';
import { CulturalNodeBeacon } from './CulturalNodeBeacon';
import { InteractiveGuqinStrings } from './InteractiveGuqinStrings';
import { SpiritPulseAndDewSystem } from '../gameplay/SpiritPulseAndDewSystem';
import { CollisionWorld } from '../gameplay/CollisionWorld';
import { MythicalSkyLeviathanSystem } from '../gameplay/MythicalSkyLeviathanSystem';
import { MeditationVistaShrine } from '../gameplay/MeditationVistaShrine';
import { ReactiveRouteAndExplorationSystem } from '../gameplay/ReactiveRouteAndExplorationSystem';
import { SceneCutsceneDirector } from '../gameplay/SceneCutsceneDirector';
import { LivingSpiritsAndLanternFishSystem } from '../gameplay/LivingSpiritsAndLanternFishSystem';
import { HorizonMythicSpectacleSystem } from '../gameplay/HorizonMythicSpectacleSystem';
import { CULTURAL_NODES, REALMS_META } from '../story/storyData';
import { CHAPTER_QUESTS } from '../story/MainQuestData';

export interface BuiltRealm {
  id: RealmId;
  root: THREE.Group;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  sky: OrientalSkyDome;
  water: JadeMirrorWater;
  landscape: OrientalLandscapeSystem;
  swarms: GPUParticleSwarmSystem;
  gate: DreamGateAndTunnel;
  beacons: CulturalNodeBeacon[];
  spiritLoop: SpiritPulseAndDewSystem;
  leviathans: MythicalSkyLeviathanSystem;
  meditationShrine: MeditationVistaShrine;
  routeSystem: ReactiveRouteAndExplorationSystem;
  cutsceneDirector: SceneCutsceneDirector;
  livingSpirits: LivingSpiritsAndLanternFishSystem;
  horizonSpectacle: HorizonMythicSpectacleSystem;
  colliders: CollisionWorld;
  guqinStrings?: InteractiveGuqinStrings;
  update: (
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    cameraPos: THREE.Vector3,
    onLeviathanFlyby?: () => void
  ) => void;
  setWorldAwakening: (stage01: number) => void;
  setQuestGuideTarget: (targetPos: THREE.Vector3 | null) => void;
  onBeaconLit: (beaconIndex: number, litCount: number) => void;
  onGuqinHarmony?: () => void;
  dispose: () => void;
}

function getBudgets(quality: QualityTier) {
  if (quality === 'ultra') {
    return { particles: 28000, clouds: 145, koi: 56, gateParticles: 11000 };
  }
  if (quality === 'balanced') {
    return { particles: 17000, clouds: 100, koi: 42, gateParticles: 8000 };
  }
  return { particles: 8000, clouds: 58, koi: 24, gateParticles: 4500 };
}

/** Place many copies of a full-detail Lux3D asset in ONE single DrawCall */
async function createInstancedProp(
  vault: AssetVault,
  modelName: string,
  targetHeight: number,
  transforms: Array<{ pos: THREE.Vector3; rotY?: number; rotX?: number; rotZ?: number; scale?: number }>,
  opts: Parameters<AssetVault['extractInstancedSource']>[2] = {}
): Promise<THREE.InstancedMesh> {
  const { geometry, material } = await vault.extractInstancedSource(modelName, targetHeight, opts);
  const mesh = new THREE.InstancedMesh(geometry, material, transforms.length);
  mesh.name = `Instanced_${modelName}`;
  const dummy = new THREE.Object3D();
  transforms.forEach((tr, i) => {
    dummy.position.copy(tr.pos);
    dummy.rotation.set(tr.rotX ?? 0, tr.rotY ?? 0, tr.rotZ ?? 0);
    dummy.scale.setScalar(tr.scale ?? 1.0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
  });
  mesh.instanceMatrix.needsUpdate = true;
  return mesh;
}

/** Warm amber palace lantern flame sprites */
function createLanternFlamePoints(positions: THREE.Vector3[], tintHex = '#ffba5a'): THREE.Points {
  const arr = new Float32Array(positions.length * 3);
  positions.forEach((p, i) => {
    arr[i * 3] = p.x;
    arr[i * 3 + 1] = p.y + 1.15;
    arr[i * 3 + 2] = p.z;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(tintHex) },
      uTime: { value: 0 },
      uBoost: { value: 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uBoost;
      varying float vFlicker;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        float dist = max(1.0, -mv.z);
        vFlicker = 0.85 + 0.15 * sin(uTime * 4.2 + position.x * 0.7 + position.z * 0.5);
        gl_PointSize = clamp((240.0 * uBoost) / dist, 4.0, 56.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      precision mediump float;
      uniform vec3 uColor;
      varying float vFlicker;
      void main() {
        float r = length(gl_PointCoord - 0.5);
        if (r > 0.5) discard;
        float core = exp(-r * r * 24.0);
        float halo = exp(-r * r * 6.0) * 0.55;
        vec3 col = mix(uColor, vec3(1.0, 0.96, 0.82), core);
        gl_FragColor = vec4(col * 1.35 * vFlicker, clamp(core + halo, 0.0, 1.0));
      }
    `,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  return pts;
}

/** Soft Fresnel-faded prismatic spectral silk veils radiating from Realm 3 Triangular Prism Portal (ZERO hard cone edges!) */
function createPrismBeams(origin: THREE.Vector3): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(origin);
  const colors = ['#78e6e0', '#b88cff', '#ffd27a', '#ff90c4', '#7ca8ff'];
  colors.forEach((hex, idx) => {
    const geo = new THREE.PlaneGeometry(5.6, 44, 1, 1);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uColor: { value: new THREE.Color(hex) },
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
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float dx = abs(vUv.x - 0.5) * 2.0;
          float across = exp(-dx * dx * 5.2);
          float along = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
          gl_FragColor = vec4(uColor * 1.25, across * along * 0.14);
        }
      `,
    });
    const veil = new THREE.Mesh(geo, mat);
    veil.position.y = 14;
    veil.rotation.z = -0.82 + idx * 0.41;
    veil.rotation.y = (idx - 2) * 0.35;
    g.add(veil);
  });
  return g;
}

/** Subtle ethereal ink-gold silhouette of Zhuangzi awakening behind Realm 4 Celestial Scroll Gate */
function createZhuangziSpiritSilhouette(origin: THREE.Vector3): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 512);

  const grad = ctx.createRadialGradient(128, 220, 18, 128, 240, 210);
  grad.addColorStop(0, 'rgba(255, 244, 210, 0.82)');
  grad.addColorStop(0.45, 'rgba(217, 164, 65, 0.36)');
  grad.addColorStop(1, 'rgba(90, 140, 210, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  ctx.fillStyle = 'rgba(246, 236, 212, 0.78)';
  ctx.beginPath();
  ctx.arc(128, 118, 18, 0, Math.PI * 2);
  ctx.arc(128, 94, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(112, 140);
  ctx.quadraticCurveTo(58, 180, 42, 248);
  ctx.quadraticCurveTo(78, 260, 102, 236);
  ctx.lineTo(86, 430);
  ctx.quadraticCurveTo(128, 456, 172, 430);
  ctx.lineTo(154, 234);
  ctx.quadraticCurveTo(188, 252, 218, 212);
  ctx.quadraticCurveTo(192, 168, 144, 140);
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  const geo = new THREE.PlaneGeometry(18, 36);
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(origin);
  return mesh;
}

/**
 * Pure Poetic AAA Realm Builder (v4.1):
 * Combines v3.1's acclaimed serene negative-space (留白) & moody chiaroscuro lighting
 * with ALL 29 FULL-2K SCULPTED LUX3D MODELS — strictly ZERO ugly geometric boxes/cones/crude low-poly clutter!
 */
export async function buildRealm(
  realm: RealmId,
  vault: AssetVault,
  quality: QualityTier,
  solvedQuizIds: Set<string> = new Set(),
  watchedCinemaIds: ReadonlySet<string> = new Set(),
  conversedCharacterIds: ReadonlySet<string> = new Set()
): Promise<BuiltRealm> {
  const budgets = getBudgets(quality);
  const root = new THREE.Group();
  root.name = `Realm_${realm}`;

  const sky = new OrientalSkyDome(realm);
  const water = new JadeMirrorWater(realm, 0);
  const landscape = new OrientalLandscapeSystem(realm, budgets.clouds);
  const swarms = new GPUParticleSwarmSystem(realm, budgets.particles);
  const spiritLoop = new SpiritPulseAndDewSystem(realm);
  const leviathans = new MythicalSkyLeviathanSystem(realm);
  const meditationShrine = new MeditationVistaShrine(CHAPTER_QUESTS[realm].meditation);
  const routeSystem = new ReactiveRouteAndExplorationSystem(realm);
  const cutsceneDirector = new SceneCutsceneDirector(realm);
  const livingSpirits = new LivingSpiritsAndLanternFishSystem(realm);
  const horizonSpectacle = new HorizonMythicSpectacleSystem(realm);
  const colliders = new CollisionWorld();

  root.add(
    sky.mesh,
    water.mesh,
    landscape.group,
    swarms.group,
    spiritLoop.group,
    leviathans.group,
    meditationShrine.group,
    routeSystem.group,
    cutsceneDirector.group,
    livingSpirits.group,
    horizonSpectacle.group
  );

  // Build real 3D distant skyline, flying Kunpeng/Peng-Phoenix, Meditation Shrine, Reactive Route, Cutscene Director, Lantern-Fish & Outer-Horizon Spectacles in parallel!
  await Promise.all([
    landscape.attachSculptedDistantSkyline(vault),
    leviathans.build(vault),
    meditationShrine.build(vault),
    routeSystem.build(vault, solvedQuizIds),
    cutsceneDirector.build(vault, watchedCinemaIds),
    livingSpirits.build(vault, conversedCharacterIds.has(livingSpirits.characterSpec.id)),
    horizonSpectacle.build(vault),
  ]);

  const meta = REALMS_META[realm];
  const beacons = CULTURAL_NODES[realm].map((spec) => new CulturalNodeBeacon(spec, meta.accentColorHex));
  beacons.forEach((b) => root.add(b.group));

  // ONE Unmistakable Soft Volumetric Golden Sky-Beam (`主线引路金柱`) marking ONLY the current active main story step!
  const guideGroup = new THREE.Group();
  const guideBeamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 } },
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
      varying vec2 vUv;
      varying vec3 vNormV;
      varying vec3 vViewP;
      void main() {
        float fres = pow(abs(dot(normalize(vNormV), normalize(vViewP))), 2.2);
        float verticalFade = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
        float riseWave = 0.62 + 0.38 * sin(vUv.y * 16.0 - uTime * 3.6);
        vec3 col = mix(vec3(0.45, 0.94, 0.88), vec3(1.0, 0.84, 0.42), 0.72 + 0.28 * riseWave);
        gl_FragColor = vec4(col * 1.4, fres * verticalFade * riseWave * 0.42);
      }
    `,
  });
  const guideBeamMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 2.2, 54, 24, 1, true), guideBeamMat);
  guideBeamMesh.position.y = 27.0;
  const guideRingMat = new THREE.ShaderMaterial({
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
        float ring = exp(-pow((r - 0.82) * 18.0, 2.0));
        float pulse = exp(-pow((fract(r * 1.8 - uTime * 0.5) - 0.5) * 8.0, 2.0)) * smoothstep(1.0, 0.15, r);
        float petals = smoothstep(0.45, 0.96, cos((ang + uTime * 0.8) * 8.0)) * exp(-pow((r - 0.55) * 10.0, 2.0));
        vec3 col = mix(vec3(0.55, 0.96, 0.90), vec3(1.0, 0.86, 0.46), 0.75);
        gl_FragColor = vec4(col * 1.5, clamp(ring * 0.95 + pulse * 0.55 + petals * 0.85, 0.0, 1.0));
      }
    `,
  });
  const guideRingMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 11.0), guideRingMat);
  guideRingMesh.rotation.x = -Math.PI * 0.5;
  guideRingMesh.position.y = 0.42;
  guideGroup.add(guideBeamMesh, guideRingMesh);
  root.add(guideGroup);

  const extraUpdaters: Array<(dt: number, time: number, playerPos: THREE.Vector3) => void> = [];
  const beaconHandlers: Array<(idx: number, litCount: number) => void> = [];
  const awakeningHandlers: Array<(stage01: number) => void> = [];
  let onGuqinHarmony: (() => void) | undefined;
  let spawnPos = new THREE.Vector3(0, 8, 22);
  let spawnYaw = 0;
  let gate!: DreamGateAndTunnel;
  let guqinStrings: InteractiveGuqinStrings | undefined;

  // =========================================================================
  // REALM 1: 《梦之境 · 太虚瑶池星海》 (Restored iconic pure vista + Full 2K Dual Tang Palaces!)
  // =========================================================================
  if (realm === 'starsea') {
    spawnPos = new THREE.Vector3(0, 10.5, 34);
    spawnYaw = 0;

    // Rich moody indigo-gold chiaroscuro lighting (exact v3.1 magic!)
    const hemi = new THREE.HemisphereLight('#7db0e8', '#152b44', 1.45);
    const keyLight = new THREE.DirectionalLight('#ffdf9e', 2.4);
    keyLight.position.set(35, 65, 40);
    const rimLight = new THREE.DirectionalLight('#5fd2cc', 1.3);
    rimLight.position.set(-45, 35, -60);
    const palaceLight = new THREE.PointLight('#ffbb62', 110, 145, 1.4);
    palaceLight.position.set(16, 34, -66);
    const gateLight = new THREE.PointLight('#f5cb70', 70, 90, 1.5);
    gateLight.position.set(-24, 15, -30);
    root.add(hemi, keyLight, rimLight, palaceLight, gateLight);

    // Full-2K Monumental Tang/Song Celestial Palace firmly grounded atop a sculpted Jade Sea-Cliff Foundation (ZERO floating!)
    const palaceBaseCliff = await vault.instantiate('ink_mountain_complex', 24, {
      colorTintHex: 0x3b5876,
      emissiveHex: 0x18304a,
      emissiveIntensity: 0.32,
      realmTintMode: 'starsea',
    });
    palaceBaseCliff.position.set(16, -2.5, -78);
    palaceBaseCliff.scale.set(1.85, 0.72, 1.65);

    const palace = await vault.instantiate('floating_pavilion', 54, {
      emissiveHex: 0x3b2a14,
      emissiveIntensity: 0.42,
      roughnessScale: 0.76,
      metalnessAdd: 0.14,
      realmTintMode: 'starsea',
    });
    palace.position.set(16, 8.2, -78);
    palace.rotation.y = -0.22;

    // Second Distinct Full-2K Pavilion firmly seated on a sculpted sea-cliff peak (clear of StarGate tunnel!)
    const secondaryCliff = await vault.instantiate('ink_mountain_complex', 22, {
      colorTintHex: 0x365070,
      emissiveHex: 0x162b44,
      emissiveIntensity: 0.3,
      realmTintMode: 'starsea',
    });
    secondaryCliff.position.set(-78, -2.0, -74);
    secondaryCliff.scale.set(1.4, 0.85, 1.4);

    const palaceSecondary = await vault.instantiate('floating_pavilion_v1', 36, {
      emissiveHex: 0x263848,
      emissiveIntensity: 0.35,
      realmTintMode: 'starsea',
    });
    palaceSecondary.position.set(-78, 12.2, -74);
    palaceSecondary.rotation.y = 0.55;

    // Additional Grounded Flanking Sanctuary Side-Pavilion enriching Realm 1 courtyard depth!
    const eastPavilion = await vault.instantiate('floating_pavilion_v1', 26, {
      emissiveHex: 0x3c2c16,
      emissiveIntensity: 0.36,
      realmTintMode: 'starsea',
    });
    eastPavilion.position.set(46, -0.4, -24);
    eastPavilion.rotation.y = -0.82;
    root.add(palaceBaseCliff, palace, secondaryCliff, palaceSecondary, eastPavilion);

    // 3 Luminous Celestial Waterfalls plunging from the Main Palace into the Jade Pool
    landscape.addWaterfall(new THREE.Vector3(16, 27, -62), 6.5, 26, '#9ce8e4');
    landscape.addWaterfall(new THREE.Vector3(28, 22, -68), 4.2, 21, '#9ce8e4');
    landscape.addWaterfall(new THREE.Vector3(4, 21, -67), 4.2, 20, '#9ce8e4');

    // Open unobstructed view straight across the Full-2K Arched White-Jade Celestial Bridge!
    const bridge = await vault.instantiate('celestial_bridge', 11.8, {
      emissiveHex: 0x2a4552,
      emissiveIntensity: 0.25,
      roughnessScale: 0.72,
      realmTintMode: 'starsea',
    });
    bridge.position.set(2, -0.4, -14);
    bridge.rotation.y = 0.14;
    root.add(bridge);

    // Twin Full-2K Golden Phoenix Guardians firmly seated in the jade mirror pool (ZERO floating!)
    const phoenixL = await vault.instantiate('celestial_guardian', 13.8, {
      emissiveHex: 0x5c4014,
      emissiveIntensity: 0.36,
      metalnessAdd: 0.36,
      roughnessScale: 0.54,
    });
    phoenixL.position.set(-16, -0.25, -22);
    phoenixL.rotation.y = 0.55;
    const phoenixR = await vault.instantiate('celestial_guardian', 13.8, {
      emissiveHex: 0x5c4014,
      emissiveIntensity: 0.36,
      metalnessAdd: 0.36,
      roughnessScale: 0.54,
    });
    phoenixR.position.set(17, -0.25, -20);
    phoenixR.rotation.y = -0.58;
    root.add(phoenixL, phoenixR);

    // 16 High-Detail Coiled-Gold Dragon Marble Pillars
    const pillarTransforms: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
    for (let i = 0; i < 8; i++) {
      const z = 8 - i * 10.5;
      const spread = 14 + i * 2.1;
      pillarTransforms.push({ pos: new THREE.Vector3(-spread, -0.2, z), rotY: 0.35, scale: 1.0 });
      pillarTransforms.push({ pos: new THREE.Vector3(spread, -0.2, z), rotY: -0.35, scale: 1.0 });
    }
    root.add(
      await createInstancedProp(vault, 'dragon_pillar', 15.5, pillarTransforms, {
        emissiveHex: 0x2b2416,
        emissiveIntensity: 0.22,
        realmTintMode: 'starsea',
      })
    );

    // 52 Celadon Jade Lotuses + Giant Throne Lotus under the Palace (strictly keeping spawn corridor open!)
    const lotusTransforms: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
    for (let i = 0; i < 52; i++) {
      const ang = i * 2.39996;
      const r = 9 + Math.sqrt(i) * 8.5;
      const x = Math.cos(ang) * r;
      const z = Math.sin(ang) * r - 22;
      if (Math.abs(x) < 12 && z > -24 && z < 46) continue;
      lotusTransforms.push({ pos: new THREE.Vector3(x, -0.15, z), rotY: ang, scale: 0.75 + (i % 4) * 0.28 });
    }
    lotusTransforms.push({ pos: new THREE.Vector3(16, -0.4, -76), rotY: 0, scale: 7.5 });
    root.add(
      await createInstancedProp(vault, 'crystal_lotus', 3.2, lotusTransforms, {
        emissiveHex: 0x2a6666,
        emissiveIntensity: 0.35,
        realmTintMode: 'starsea',
      })
    );

    // 16 Lanterns crowning the 16 Grounded Dragon Pillars + 44 Rising Kongming Sky-Lanterns ascending to the Celestial Palace
    const lanternTransforms: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
    const flamePositions: THREE.Vector3[] = [];
    pillarTransforms.forEach((p, idx) => {
      const topPos = new THREE.Vector3(p.pos.x, 14.9, p.pos.z);
      lanternTransforms.push({ pos: topPos, rotY: idx * 0.5, scale: 0.96 });
      flamePositions.push(topPos);
    });
    for (let i = 0; i < 44; i++) {
      const u = i / 43;
      const pos = new THREE.Vector3(
        Math.sin(u * Math.PI * 2.2) * 28 + u * 16,
        14.5 + u * 28 + Math.sin(i * 1.9) * 2.6,
        -12 - u * 70
      );
      lanternTransforms.push({ pos, rotY: i * 0.5, scale: 0.85 + (i % 3) * 0.22 });
      flamePositions.push(pos);
    }
    const lanterns = await createInstancedProp(vault, 'floating_lantern', 2.8, lanternTransforms, {
      emissiveHex: 0xff9b38,
      emissiveIntensity: 0.65,
    });
    const lanternFlames = createLanternFlamePoints(flamePositions, '#ffbe5c');
    root.add(lanterns, lanternFlames);

    await swarms.attachLuminousKoiSchool(vault, 'starsea', budgets.koi, new THREE.Vector3(0, 0, -24));

    // Grounded StarGate firmly seated on a giant carved jade lotus water-altar (ZERO floating!)
    const gateAltar = await vault.instantiate('crystal_lotus', 6.5, {
      emissiveHex: 0x3a5d66,
      emissiveIntensity: 0.38,
      realmTintMode: 'starsea',
    });
    gateAltar.position.set(-24, -0.45, -36);
    gateAltar.scale.set(2.4, 0.42, 2.4);
    root.add(gateAltar);

    gate = new DreamGateAndTunnel({
      realm: 'starsea',
      targetRealm: 'inkcloud',
      position: new THREE.Vector3(-24, -0.25, -36),
      yaw: 0.48,
      gateModelName: 'stargate_outer',
      innerRingModelName: 'stargate_inner',
      gateHeight: 26,
      primaryColorHex: '#f5cb70',
      secondaryColorHex: '#6bd8d2',
    });
    await gate.build(vault, budgets.gateParticles);
    root.add(gate.group);

    // Exact Box3-fitted solid 3D colliders for Realm 1 (Palaces, Side Pavilion, Bridge Deck, Phoenixes, 16 Pillars, Hollow StarGate)
    colliders.addCylinderFromObject(palace, 0.42, 0.92);
    colliders.addCylinderFromObject(palaceSecondary, 0.42, 0.92);
    colliders.addCylinderFromObject(eastPavilion, 0.42, 0.9);
    colliders.addBoxFromObject(bridge, 0.84, 0.9, 4.8);
    colliders.addCylinderFromObject(phoenixL, 0.34, 0.92);
    colliders.addCylinderFromObject(phoenixR, 0.34, 0.92);
    pillarTransforms.forEach((p) => colliders.addCylinder(p.pos.x, p.pos.z, 0, 15.8, 2.3));
    colliders.addGateFrame(new THREE.Vector3(-24, 12.75, -36), 0.48, 12.2, 2.4);

    extraUpdaters.push((_dt, time) => {
      (lanternFlames.material as THREE.ShaderMaterial).uniforms.uTime.value = time;
    });
    beaconHandlers.push((idx, litCount) => {
      sky.setAwakening(0.25 + litCount * 0.25);
      if (idx === 0) {
        (lanternFlames.material as THREE.ShaderMaterial).uniforms.uBoost.value = 1.48;
      }
    });
    awakeningHandlers.push((s01) => {
      sky.setAwakening(0.18 + s01 * 0.82);
      (lanternFlames.material as THREE.ShaderMaterial).uniforms.uBoost.value = 0.82 + s01 * 0.88;
      palaceLight.intensity = 82 + s01 * 76;
    });
  }

  // =========================================================================
  // REALM 2: 《梦之悟 · 墨染青绿云海》 (5 Harmonious Full-2K Qinglv Peaks + Live 7-String Guqin + Misty Space!)
  // =========================================================================
  else if (realm === 'inkcloud') {
    spawnPos = new THREE.Vector3(0, 12.2, 34);
    spawnYaw = 0;

    const hemi = new THREE.HemisphereLight('#fff4dc', '#264442', 1.85);
    const sun = new THREE.DirectionalLight('#ffe4b0', 2.85);
    sun.position.set(-40, 72, -30);
    const fill = new THREE.DirectionalLight('#7cc9bd', 1.1);
    fill.position.set(45, 25, 45);
    const bridgeGlow = new THREE.PointLight('#88e6be', 65, 75, 1.5);
    bridgeGlow.position.set(0, 10, -16);
    root.add(hemi, sun, fill, bridgeGlow);

    // Full-2K Hero Luminous Seven-String Guqin Bridge
    const guqinBridge = await vault.instantiate('guqin_bridge', 11.2, {
      emissiveHex: 0x264d42,
      emissiveIntensity: 0.35,
      roughnessScale: 0.68,
      metalnessAdd: 0.15,
      realmTintMode: 'inkcloud_qinglv',
    });
    guqinBridge.position.set(0, -0.3, -16);
    root.add(guqinBridge);

    // 7 REAL INTERACTIVE GLSL GLOWING STRINGS + rising 3D musical calligraphy notes (徵 羽 宫 商 角)!
    guqinStrings = new InteractiveGuqinStrings(new THREE.Vector3(0, 0.85, -16), 32, 6.2, 8.4);
    root.add(guqinStrings.group);

    // 5 Harmoniously Spaced Full-2K Song Qinglv Ink Peaks ALL firmly rooted into the mirror sea (ZERO floating mountains!)
    const peakPlacements = [
      { pos: new THREE.Vector3(-4, -2.6, -80), h: 64, rot: 0.08 },
      { pos: new THREE.Vector3(-54, -2.2, -56), h: 52, rot: 0.72 },
      { pos: new THREE.Vector3(68, -2.2, -52), h: 54, rot: -0.68 },
      { pos: new THREE.Vector3(-58, -2.8, -112), h: 74, rot: 0.32 },
      { pos: new THREE.Vector3(88, -2.8, -118), h: 72, rot: -0.35 },
    ];
    for (const pp of peakPlacements) {
      const pk = await vault.instantiate('ink_mountain_complex', pp.h, {
        emissiveHex: 0x1c2c2a,
        emissiveIntensity: 0.26,
        roughnessScale: 0.82,
        realmTintMode: 'inkcloud_qinglv',
      });
      pk.position.copy(pp.pos);
      pk.rotation.y = pp.rot;
      root.add(pk);
    }

    // 4 Flowing Song Landscape Waterfalls plunging into the cloud sea
    landscape.addWaterfall(new THREE.Vector3(-4, 36, -56), 5.6, 34, '#e4f0e8');
    landscape.addWaterfall(new THREE.Vector3(-42, 27, -40), 4.0, 26, '#e4f0e8');
    landscape.addWaterfall(new THREE.Vector3(56, 29, -40), 4.5, 28, '#e4f0e8');
    landscape.addWaterfall(new THREE.Vector3(14, 24, -64), 3.6, 23, '#e4f0e8');

    // All 6 Dragon Pillars firmly grounded into the mirror cloud-sea (ZERO floating pillars!) + 2 Grounded Riverside Song Pavilions!
    const pillarTransforms = [
      { pos: new THREE.Vector3(-12, -0.35, 2), rotY: 0.3 },
      { pos: new THREE.Vector3(12, -0.35, 2), rotY: -0.3 },
      { pos: new THREE.Vector3(-14, -0.35, -32), rotY: 0.4 },
      { pos: new THREE.Vector3(14, -0.35, -32), rotY: -0.4 },
      { pos: new THREE.Vector3(-28, -0.35, -48), rotY: 0.6 },
      { pos: new THREE.Vector3(28, -0.35, -48), rotY: -0.6 },
    ];
    const [inkPavL, inkPavR] = await Promise.all([
      vault.instantiate('floating_pavilion_v1', 24, {
        emissiveHex: 0x263b34,
        emissiveIntensity: 0.3,
        realmTintMode: 'inkcloud_qinglv',
      }),
      vault.instantiate('floating_pavilion_v1', 24, {
        emissiveHex: 0x263b34,
        emissiveIntensity: 0.3,
        realmTintMode: 'inkcloud_qinglv',
      }),
    ]);
    inkPavL.position.set(-34, -0.4, -14);
    inkPavL.rotation.y = 0.65;
    inkPavR.position.set(34, -0.4, -12);
    inkPavR.rotation.y = -0.65;
    root.add(inkPavL, inkPavR);
    root.add(
      await createInstancedProp(vault, 'dragon_pillar', 14.5, pillarTransforms, {
        emissiveHex: 0x2b2416,
        emissiveIntensity: 0.18,
        realmTintMode: 'inkcloud_qinglv',
      })
    );

    const lanternPos: THREE.Vector3[] = [];
    // Crown each grounded Dragon Pillar directly with a warm lantern (zero floating beside pillars!)
    const lanternTr = pillarTransforms.map((p, i) => {
      const lp = new THREE.Vector3(p.pos.x, 13.7, p.pos.z);
      lanternPos.push(lp);
      return { pos: lp, rotY: i, scale: 0.95 };
    });
    // Rising Kongming sky-lantern halo high above the Song Ink Peaks
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      const lp = new THREE.Vector3(Math.cos(a) * 38, 15 + (i % 4) * 4.5, Math.sin(a) * 36 - 40);
      lanternPos.push(lp);
      lanternTr.push({ pos: lp, rotY: a, scale: 0.85 });
    }
    root.add(
      await createInstancedProp(vault, 'floating_lantern', 2.6, lanternTr, {
        emissiveHex: 0xffa63d,
        emissiveIntensity: 0.6,
      })
    );
    const flames = createLanternFlamePoints(lanternPos, '#ffc266');
    root.add(flames);

    root.add(
      await createInstancedProp(
        vault,
        'crystal_lotus',
        3.4,
        [
          { pos: new THREE.Vector3(0, -0.1, -38), scale: 2.2 },
          { pos: new THREE.Vector3(-16, -0.1, -8), scale: 1.1 },
          { pos: new THREE.Vector3(16, -0.1, -8), scale: 1.1 },
          { pos: new THREE.Vector3(-22, -0.1, -24), scale: 1.3 },
          { pos: new THREE.Vector3(22, -0.1, -24), scale: 1.3 },
        ],
        { emissiveHex: 0x2f6b5a, emissiveIntensity: 0.3 }
      )
    );
    await swarms.attachLuminousKoiSchool(vault, 'inkcloud', budgets.koi, new THREE.Vector3(0, 0, -24));

    const inkGateAltar = await vault.instantiate('crystal_lotus', 6.0, {
      emissiveHex: 0x2f6b5a,
      emissiveIntensity: 0.34,
      realmTintMode: 'inkcloud_qinglv',
    });
    inkGateAltar.position.set(24, -0.45, -34);
    inkGateAltar.scale.set(2.2, 0.4, 2.2);
    root.add(inkGateAltar);

    gate = new DreamGateAndTunnel({
      realm: 'inkcloud',
      targetRealm: 'crystal',
      position: new THREE.Vector3(24, -0.25, -34),
      yaw: -0.45,
      gateModelName: 'ink_ripple_portal',
      gateHeight: 24,
      primaryColorHex: '#e6c26e',
      secondaryColorHex: '#46a899',
    });
    await gate.build(vault, budgets.gateParticles);
    root.add(gate.group);

    // Exact Box3-fitted solid 3D colliders for Realm 2 (Guqin Bridge base deck, 5 Peaks, 2 Pavilions, 6 Pillars, Hollow Ink Portal)
    colliders.addBoxFromObject(guqinBridge, 0.78, 0.9, 5.4);
    colliders.addCylinderFromObject(inkPavL, 0.42, 0.9);
    colliders.addCylinderFromObject(inkPavR, 0.42, 0.9);
    peakPlacements.forEach((pp) => colliders.addCylinder(pp.pos.x, pp.pos.z, -2, pp.h * 0.88, pp.h * 0.36));
    pillarTransforms.forEach((p) => colliders.addCylinder(p.pos.x, p.pos.z, p.pos.y, p.pos.y + 14.5, 2.2));
    colliders.addGateFrame(new THREE.Vector3(24, 11.75, -34), -0.45, 11.2, 2.2);

    extraUpdaters.push((_dt, time) => {
      (flames.material as THREE.ShaderMaterial).uniforms.uTime.value = time;
    });
    onGuqinHarmony = () => {
      (flames.material as THREE.ShaderMaterial).uniforms.uBoost.value = 1.5;
    };
    awakeningHandlers.push((s01) => {
      sky.setAwakening(0.2 + s01 * 0.8);
      (flames.material as THREE.ShaderMaterial).uniforms.uBoost.value = 0.85 + s01 * 0.85;
      sun.intensity = 2.35 + s01 * 0.9;
    });
  }

  // =========================================================================
  // REALM 3: 《梦之幻 · 七宝琉璃幻境》 (Pure Dunhuang Glazed Pure Land — Full 2K Pagoda + 5 Sky Gardens + Real Shards!)
  // =========================================================================
  else if (realm === 'crystal') {
    spawnPos = new THREE.Vector3(0, 11.8, 34);
    spawnYaw = 0;

    const hemi = new THREE.HemisphereLight('#c4b2ff', '#213a4d', 1.6);
    const keyLight = new THREE.DirectionalLight('#ffe4c4', 2.4);
    keyLight.position.set(30, 68, 36);
    const jadeFill = new THREE.DirectionalLight('#6ee4dc', 1.45);
    jadeFill.position.set(-45, 32, -45);
    const pagodaCoreLight = new THREE.PointLight('#ffcf78', 120, 135, 1.4);
    pagodaCoreLight.position.set(0, 28, -52);
    const prismLight = new THREE.PointLight('#8de8e4', 75, 85, 1.5);
    prismLight.position.set(28, 14, -24);
    root.add(hemi, keyLight, jadeFill, pagodaCoreLight, prismLight);

    // Full-2K 62m Seven-Tier Octagonal Glazed Crystal Pagoda
    const pagoda = await vault.instantiate('crystal_pagoda', 62, {
      emissiveHex: 0x4b3868,
      emissiveIntensity: 0.42,
      roughnessScale: 0.5,
      metalnessAdd: 0.24,
      realmTintMode: 'crystal_liuli',
    });
    pagoda.position.set(0, -0.5, -58);
    root.add(pagoda);

    // Seven refined shimmering Fresnel-silk gemstone aura halos around the Pagoda tiers (ZERO flat MeshBasicMaterial!)
    const tierColors = ['#d95248', '#f2aa4c', '#45b88a', '#5ac8e6', '#5c78e6', '#a86ee8', '#f6f0ff'];
    const tierHalos: THREE.Mesh[] = [];
    tierColors.forEach((hex, idx) => {
      const r = 14.0 - idx * 1.2;
      const geo = new THREE.TorusGeometry(r, 0.14, 12, 64);
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uColor: { value: new THREE.Color(hex) },
          uOpacity: { value: 0.38 },
          uTime: { value: 0 },
          uIdx: { value: idx },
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
          uniform vec3 uColor;
          uniform float uOpacity;
          uniform float uTime;
          uniform float uIdx;
          varying vec2 vUv;
          void main() {
            float shimmer = 0.65 + 0.35 * sin(vUv.x * 25.13 - uTime * (1.8 + uIdx * 0.2));
            gl_FragColor = vec4(uColor * (1.15 + shimmer * 0.35), uOpacity * shimmer);
          }
        `,
      });
      const ring = new THREE.Mesh(geo, mat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.set(0, 6.8 + idx * 7.6, -58);
      tierHalos.push(ring);
      root.add(ring);
    });

    // 5 Harmoniously Staggered Full-2K Floating Crystal Sky-Gardens (keeping Prism Portal tunnel completely unobstructed!)
    const gardenSpecs = [
      { pos: new THREE.Vector3(-28, 6.5, -24), h: 23, rot: 0.4 },
      { pos: new THREE.Vector3(-18, 16.5, -48), h: 20, rot: -0.45 },
      { pos: new THREE.Vector3(-48, 14.0, -64), h: 25, rot: 0.9 },
      { pos: new THREE.Vector3(68, 15.5, -46), h: 23, rot: -1.1 },
      { pos: new THREE.Vector3(-24, 20.0, -90), h: 22, rot: 0.25 },
    ];
    const gardens: THREE.Group[] = [];
    for (const gs of gardenSpecs) {
      const g = await vault.instantiate('crystal_garden', gs.h, {
        emissiveHex: 0x382854,
        emissiveIntensity: 0.36,
        roughnessScale: 0.52,
        realmTintMode: 'crystal_liuli',
      });
      g.position.copy(gs.pos);
      g.rotation.y = gs.rot;
      gardens.push(g);
      root.add(g);
    }

    // Arched Jade Bridges firmly seated in the mirror pool (y = -0.3) & Grounded Twin Golden Phoenixes on Carved Altars!
    const bridgeL = await vault.instantiate('celestial_bridge', 9.8, {
      emissiveHex: 0x2b6e66,
      emissiveIntensity: 0.35,
      realmTintMode: 'crystal_liuli',
    });
    bridgeL.position.set(-14, -0.3, -36);
    bridgeL.rotation.y = 0.65;
    const bridgeR = await vault.instantiate('celestial_bridge', 9.8, {
      emissiveHex: 0x2b6e66,
      emissiveIntensity: 0.35,
      realmTintMode: 'crystal_liuli',
    });
    bridgeR.position.set(14, -0.3, -36);
    bridgeR.rotation.y = -0.65;

    // Tether each floating Crystal Sky-Garden to the lotus mirror sea below with luminous waterfalls + lotus splash basins!
    const gardenBasinTr: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
    gardenSpecs.forEach((gs, idx) => {
      landscape.addWaterfall(new THREE.Vector3(gs.pos.x, gs.pos.y + 2.5, gs.pos.z), 3.4, gs.pos.y + 3.0, '#9ef2ee');
      gardenBasinTr.push({ pos: new THREE.Vector3(gs.pos.x, -0.35, gs.pos.z), rotY: idx * 0.8, scale: 2.8 });
    });
    root.add(
      await createInstancedProp(vault, 'crystal_lotus', 3.4, gardenBasinTr, {
        emissiveHex: 0x529c9e,
        emissiveIntensity: 0.45,
        realmTintMode: 'crystal_liuli',
      })
    );

    const phxL = await vault.instantiate('celestial_guardian', 12.4, {
      emissiveHex: 0x6b4d18,
      emissiveIntensity: 0.42,
      metalnessAdd: 0.4,
    });
    phxL.position.set(-14, -0.25, -18);
    phxL.rotation.y = 0.42;
    const phxR = await vault.instantiate('celestial_guardian', 12.4, {
      emissiveHex: 0x6b4d18,
      emissiveIntensity: 0.42,
      metalnessAdd: 0.4,
    });
    phxR.position.set(14, -0.25, -18);
    phxR.rotation.y = -0.42;
    root.add(bridgeL, bridgeR, phxL, phxR);

    // Real Lux3D Faceted Crystal Scale Shards (`dream_scale_blade.glb`) orbiting gracefully
    const shardTransforms: Array<{ pos: THREE.Vector3; rotY: number; rotX: number; scale: number }> = [];
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      const r = 19 + (i % 5) * 6.5;
      shardTransforms.push({
        pos: new THREE.Vector3(Math.cos(a) * r, 9 + (i % 7) * 5.0, -54 + Math.sin(a) * r),
        rotY: a,
        rotX: 0.4 + (i % 3) * 0.3,
        scale: 0.65 + (i % 4) * 0.18,
      });
    }
    const shardsMesh = await createInstancedProp(vault, 'dream_scale_blade', 2.2, shardTransforms, {
      emissiveHex: 0x6c8ef2,
      emissiveIntensity: 0.5,
      realmTintMode: 'crystal_liuli',
    });
    root.add(shardsMesh);

    const lotusTr: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [
      { pos: new THREE.Vector3(0, -0.2, -58), rotY: 0, scale: 7.4 },
      { pos: new THREE.Vector3(0, -0.1, -18), rotY: 0.5, scale: 2.6 },
    ];
    for (let i = 0; i < 36; i++) {
      const a = i * 2.39996;
      const r = 10.5 + Math.sqrt(i) * 7.8;
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r - 30;
      if (Math.abs(lx) < 12 && lz > 12) continue;
      lotusTr.push({
        pos: new THREE.Vector3(lx, -0.15, lz),
        rotY: a,
        scale: 0.8 + (i % 4) * 0.3,
      });
    }
    root.add(
      await createInstancedProp(vault, 'crystal_lotus', 3.4, lotusTr, {
        emissiveHex: 0x465c8c,
        emissiveIntensity: 0.42,
        realmTintMode: 'crystal_liuli',
      })
    );

    await swarms.attachLuminousKoiSchool(vault, 'crystal', budgets.koi, new THREE.Vector3(0, 0, -34));

    const prismPos = new THREE.Vector3(28, -0.25, -24);
    const prismAltar = await vault.instantiate('crystal_lotus', 6.2, {
      emissiveHex: 0x4b5c8e,
      emissiveIntensity: 0.4,
      realmTintMode: 'crystal_liuli',
    });
    prismAltar.position.set(28, -0.45, -24);
    prismAltar.scale.set(2.3, 0.42, 2.3);
    root.add(prismAltar);

    gate = new DreamGateAndTunnel({
      realm: 'crystal',
      targetRealm: 'taiji',
      position: prismPos,
      yaw: -0.52,
      gateModelName: 'crystal_prism_portal',
      gateHeight: 25,
      primaryColorHex: '#84ebe6',
      secondaryColorHex: '#d49cff',
    });
    await gate.build(vault, budgets.gateParticles);
    root.add(gate.group);
    root.add(createPrismBeams(prismPos));

    // Exact Box3-fitted solid 3D colliders for Realm 3 (Seven-Tier Pagoda, 5 Floating Gardens, Bridges, Phoenixes, Hollow Prism Frame)
    colliders.addCylinderFromObject(pagoda, 0.42, 0.96);
    gardens.forEach((g) => colliders.addCylinderFromObject(g, 0.42, 0.9));
    colliders.addBoxFromObject(bridgeL, 0.8, 0.9, 4.4);
    colliders.addBoxFromObject(bridgeR, 0.8, 0.9, 4.4);
    colliders.addCylinderFromObject(phxL, 0.34, 0.92);
    colliders.addCylinderFromObject(phxR, 0.34, 0.92);
    colliders.addGateFrame(new THREE.Vector3(28, 12.25, -24), -0.52, 11.8, 2.3);

    extraUpdaters.push((dt, time) => {
      gardens.forEach((g, idx) => {
        g.position.y = gardenSpecs[idx].pos.y + Math.sin(time * 0.55 + idx * 1.4) * 0.85;
      });
      tierHalos.forEach((h, idx) => {
        h.rotation.z = time * (0.26 + idx * 0.06) * (idx % 2 === 0 ? 1 : -1);
        (h.material as THREE.ShaderMaterial).uniforms.uTime.value = time;
      });
      shardsMesh.rotation.y += dt * 0.07;
    });
    beaconHandlers.push((_idx, litCount) => {
      water.setBaguaGlow(0.36 + litCount * 0.3);
      tierHalos.forEach((h, i) => {
        (h.material as THREE.ShaderMaterial).uniforms.uOpacity.value = i < litCount * 2 + 2 ? 0.78 : 0.36;
      });
    });
    awakeningHandlers.push((s01) => {
      sky.setAwakening(0.2 + s01 * 0.8);
      water.setBaguaGlow(0.25 + s01 * 0.95);
      pagodaCoreLight.intensity = 86 + s01 * 74;
      tierHalos.forEach((h, i) => {
        const threshold = i / tierHalos.length;
        (h.material as THREE.ShaderMaterial).uniforms.uOpacity.value = s01 >= threshold ? 0.82 : 0.28;
      });
    });
  }

  // =========================================================================
  // REALM 4: 《梦之醒 · 混沌太极归一》 (AAA Monumental Finale matching Realm 2 InkCloud Depth & Craft!)
  // =========================================================================
  else {
    spawnPos = new THREE.Vector3(0, 12.5, 36);
    spawnYaw = 0;

    // Rich Imperial Yang-Gold vs Cosmic Yin-Sapphire Dual-Rim Chiaroscuro Lighting
    const hemi = new THREE.HemisphereLight('#dce2f6', '#1c1814', 1.62);
    const yangSun = new THREE.DirectionalLight('#ffe2a0', 3.15);
    yangSun.position.set(-54, 62, -16);
    const yinMoon = new THREE.DirectionalLight('#78b4ff', 2.25);
    yinMoon.position.set(54, 58, -16);
    const sphereCoreLight = new THREE.PointLight('#ffd882', 155, 160, 1.35);
    sphereCoreLight.position.set(0, 27, -46);
    const yangPavLight = new THREE.PointLight('#ffca6e', 88, 95, 1.45);
    yangPavLight.position.set(-38, 16, -14);
    const yinPavLight = new THREE.PointLight('#74b6ff', 88, 95, 1.45);
    yinPavLight.position.set(38, 16, -14);
    const gateHaloLight = new THREE.PointLight('#ffe4a0', 110, 115, 1.4);
    gateHaloLight.position.set(0, 22, -84);
    root.add(hemi, yangSun, yinMoon, sphereCoreLight, yangPavLight, yinPavLight, gateHaloLight);

    // 1. 6 Monumental Grounded Primordial Obsidian-Gold & Cosmic-Sapphire Peaks (`太古阴阳六神峰`, 54m–74m!)
    const taijiPeakSpecs = [
      { pos: new THREE.Vector3(-54, -4.0, -36), h: 54, rot: 0.45, isYang: true },
      { pos: new THREE.Vector3(54, -4.0, -34), h: 54, rot: -0.52, isYang: false },
      { pos: new THREE.Vector3(-66, -5.0, -74), h: 68, rot: 1.05, isYang: true },
      { pos: new THREE.Vector3(66, -5.0, -72), h: 68, rot: -1.12, isYang: false },
      { pos: new THREE.Vector3(-42, -5.0, -112), h: 74, rot: 0.28, isYang: true },
      { pos: new THREE.Vector3(42, -5.0, -110), h: 74, rot: -0.34, isYang: false },
    ];
    for (const pp of taijiPeakSpecs) {
      const pk = await vault.instantiate('ink_mountain_complex', pp.h, {
        colorTintHex: pp.isYang ? 0x3b3328 : 0x222c44,
        emissiveHex: pp.isYang ? 0x6e4e18 : 0x1d4278,
        emissiveIntensity: 0.48,
        roughnessScale: 0.72,
        metalnessAdd: 0.24,
        realmTintMode: 'taiji_cosmos',
      });
      pk.position.copy(pp.pos);
      pk.rotation.y = pp.rot;
      root.add(pk);
    }

    // 6 Towering Luminous Yin-Yang Celestial Sky-Waterfalls (`太极阴阳星瀑`) cascading off all 6 peaks into the mirror sea!
    landscape.addWaterfall(new THREE.Vector3(-49, 34, -34), 4.8, 34, '#ffe29a');
    landscape.addWaterfall(new THREE.Vector3(49, 34, -32), 4.8, 34, '#88c4ff');
    landscape.addWaterfall(new THREE.Vector3(-60, 44, -70), 5.6, 44, '#ffda82');
    landscape.addWaterfall(new THREE.Vector3(60, 44, -68), 5.6, 44, '#7cb8ff');
    landscape.addWaterfall(new THREE.Vector3(-36, 48, -104), 5.2, 48, '#ffe6a6');
    landscape.addWaterfall(new THREE.Vector3(36, 48, -102), 5.2, 48, '#96ceff');

    // 2. Grounded Imperial Yang-Gold & Yin-Sapphire Flanking Palaces + Twin 48m Cosmic Star-Pagodas (`两仪四象圣阁`)
    const [yangPav, yinPav, yangPagoda, yinPagoda] = await Promise.all([
      vault.instantiate('floating_pavilion_v1', 26, {
        colorTintHex: 0xffe0aa,
        emissiveHex: 0x8f6218,
        emissiveIntensity: 0.56,
        metalnessAdd: 0.28,
        realmTintMode: 'taiji_cosmos',
      }),
      vault.instantiate('floating_pavilion_v1', 26, {
        colorTintHex: 0xaad0ff,
        emissiveHex: 0x1f4b8c,
        emissiveIntensity: 0.56,
        metalnessAdd: 0.28,
        realmTintMode: 'taiji_cosmos',
      }),
      vault.instantiate('crystal_pagoda', 48, {
        colorTintHex: 0xffe2a2,
        emissiveHex: 0x7a5418,
        emissiveIntensity: 0.52,
        metalnessAdd: 0.34,
        realmTintMode: 'taiji_cosmos',
      }),
      vault.instantiate('crystal_pagoda', 48, {
        colorTintHex: 0x9ec8ff,
        emissiveHex: 0x1e4484,
        emissiveIntensity: 0.52,
        metalnessAdd: 0.34,
        realmTintMode: 'taiji_cosmos',
      }),
    ]);
    yangPav.position.set(-38, -0.45, -14);
    yangPav.rotation.y = 0.72;
    yinPav.position.set(38, -0.45, -14);
    yinPav.rotation.y = -0.72;
    yangPagoda.position.set(-46, -0.5, -70);
    yinPagoda.position.set(46, -0.5, -70);
    root.add(yangPav, yinPav, yangPagoda, yinPagoda);

    // 3. Central Causeway Bridge + Twin Curved Arched Celestial Side-Bridges (`阴阳双虹桥`)
    const [pathBridge, sideBridgeL, sideBridgeR] = await Promise.all([
      vault.instantiate('guqin_bridge', 9.4, {
        emissiveHex: 0x4a381e,
        emissiveIntensity: 0.36,
        realmTintMode: 'taiji_cosmos',
      }),
      vault.instantiate('celestial_bridge', 10.5, {
        emissiveHex: 0x7a581c,
        emissiveIntensity: 0.44,
        realmTintMode: 'taiji_cosmos',
      }),
      vault.instantiate('celestial_bridge', 10.5, {
        emissiveHex: 0x244e8a,
        emissiveIntensity: 0.44,
        realmTintMode: 'taiji_cosmos',
      }),
    ]);
    pathBridge.position.set(0, -0.3, -2);
    sideBridgeL.position.set(-19, -0.3, -14);
    sideBridgeL.rotation.y = 1.28;
    sideBridgeR.position.set(19, -0.3, -14);
    sideBridgeR.rotation.y = -1.28;
    root.add(pathBridge, sideBridgeL, sideBridgeR);

    // 4. Four Grounded Celestial Guardian Statues (`四象镇海神兽`) + Twin Sculpted Stargate Outer Arcs flanking the Scroll Gate!
    const guardianTransforms = [
      { pos: new THREE.Vector3(-15, -0.25, 6), rotY: 0.48, scale: 1.0 },
      { pos: new THREE.Vector3(15, -0.25, 6), rotY: -0.48, scale: 1.0 },
      { pos: new THREE.Vector3(-24, -0.25, -72), rotY: 0.56, scale: 1.12 },
      { pos: new THREE.Vector3(24, -0.25, -72), rotY: -0.56, scale: 1.12 },
    ];
    root.add(
      await createInstancedProp(vault, 'celestial_guardian', 13.5, guardianTransforms, {
        emissiveHex: 0x74541a,
        emissiveIntensity: 0.48,
        metalnessAdd: 0.42,
        realmTintMode: 'taiji_cosmos',
      })
    );
    const [arcL, arcR] = await Promise.all([
      vault.instantiate('stargate_outer', 26, {
        colorTintHex: 0xffe2a2,
        emissiveHex: 0x8f661c,
        emissiveIntensity: 0.52,
        metalnessAdd: 0.4,
        realmTintMode: 'taiji_cosmos',
      }),
      vault.instantiate('stargate_outer', 26, {
        colorTintHex: 0xa2ccff,
        emissiveHex: 0x265294,
        emissiveIntensity: 0.52,
        metalnessAdd: 0.4,
        realmTintMode: 'taiji_cosmos',
      }),
    ]);
    arcL.position.set(-28, -0.3, -84);
    arcL.rotation.y = 0.42;
    arcR.position.set(28, -0.3, -84);
    arcR.rotation.y = -0.42;
    root.add(arcL, arcR);

    // 5. Giant Glowing 60m Water-Surface Congenital Bagua & Taiji Constellation Altar (`先天太极星图水阵`)
    const baguaAltarGeo = new THREE.PlaneGeometry(60, 60);
    const baguaAltarMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uGlow: { value: 0.72 } },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        uniform float uGlow;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);
          float rOut = exp(-pow((r - 0.94) * 26.0, 2.0));
          float rMid = exp(-pow((r - 0.68) * 26.0, 2.0));
          float rIn = exp(-pow((r - 0.38) * 22.0, 2.0));
          float trigrams = smoothstep(-0.15, 0.38, cos((ang + uTime * 0.14) * 8.0))
                         * (exp(-pow((r - 0.76) * 34.0, 2.0)) + exp(-pow((r - 0.84) * 34.0, 2.0)));
          float petals = smoothstep(0.45, 0.95, cos((ang - uTime * 0.22) * 16.0)) * exp(-pow((r - 0.52) * 16.0, 2.0));
          float yinYang = 0.5 + 0.5 * sin(ang * 2.0 + r * 4.5 - uTime * 0.4);
          vec3 col = mix(vec3(0.45, 0.76, 1.0), vec3(1.0, 0.84, 0.44), yinYang * 0.65 + rOut * 0.35);
          float a = clamp((rOut * 0.85 + rMid * 0.65 + rIn * 0.72 + trigrams * 0.78 + petals * 0.58) * uGlow, 0.0, 0.88);
          gl_FragColor = vec4(col * 1.32, a);
        }
      `,
    });
    const baguaAltarMesh = new THREE.Mesh(baguaAltarGeo, baguaAltarMat);
    baguaAltarMesh.rotation.x = -Math.PI * 0.5;
    baguaAltarMesh.position.set(0, 0.28, -46);
    root.add(baguaAltarMesh);

    const throneLotus = await vault.instantiate('crystal_lotus', 17.0, {
      emissiveHex: 0x5c4a26,
      emissiveIntensity: 0.44,
      roughnessScale: 0.58,
      metalnessAdd: 0.3,
      realmTintMode: 'taiji_cosmos',
    });
    throneLotus.position.set(0, -0.6, -46);
    root.add(throneLotus);

    // Full-2K 36m Rotating Bronze & White-Jade Taiji Armillary Star Sphere
    const taijiSphere = await vault.instantiate('taiji_star_sphere', 36, {
      centerOrigin: true,
      emissiveHex: 0x5c4418,
      emissiveIntensity: 0.46,
      roughnessScale: 0.44,
      metalnessAdd: 0.42,
      realmTintMode: 'taiji_cosmos',
    });
    taijiSphere.position.set(0, 27.0, -46);
    root.add(taijiSphere);

    // 3 Refined Antique-Gold Bagua Gyroscopic Armillary Rings
    const orbitRings: THREE.Mesh[] = [];
    [21.5, 25.0, 28.5].forEach((rad, i) => {
      const geo = new THREE.TorusGeometry(rad, 0.28, 12, 80);
      const mat = new THREE.MeshStandardMaterial({
        color: i === 1 ? '#ffe094' : i === 2 ? '#8ac0ff' : '#d8a64c',
        emissive: i === 2 ? '#2c5da8' : '#a8741e',
        emissiveIntensity: 0.68,
        metalness: 0.86,
        roughness: 0.2,
      });
      const ring = new THREE.Mesh(geo, mat);
      ring.position.set(0, 27.0, -46);
      ring.rotation.set(0.45 * i, 0.6 * i, 0.3 * i);
      orbitRings.push(ring);
      root.add(ring);
    });

    // 6. Sacred 36-Blade Floating Celestial Sword-Halo (`周天星剑玄阵`, real 2K `dream_scale_blade` InstancedMesh!)
    const swordHaloTr: Array<{ pos: THREE.Vector3; rotY: number; rotX: number; scale: number }> = [];
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = 24 + (i % 3) * 4.5;
      swordHaloTr.push({
        pos: new THREE.Vector3(Math.cos(a) * r, 22 + (i % 5) * 4.2, Math.sin(a) * r),
        rotY: -a + Math.PI * 0.5,
        rotX: 0.35 + (i % 3) * 0.25,
        scale: 0.82 + (i % 3) * 0.2,
      });
    }
    const swordHaloMesh = await createInstancedProp(vault, 'dream_scale_blade', 3.4, swordHaloTr, {
      emissiveHex: 0xffc65a,
      emissiveIntensity: 0.68,
      metalnessAdd: 0.52,
      realmTintMode: 'taiji_cosmos',
    });
    swordHaloMesh.position.set(0, 0, -46);
    root.add(swordHaloMesh);

    // Exact Octagonal Ring of 8 Carved Dragon-Jade Bagua Pillars + 28 Rising Cosmic Sky-Lanterns!
    const baguaPillars: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
    const lanternPos: THREE.Vector3[] = [];
    const lanternTr: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
      const x = Math.cos(a) * 32.5;
      const z = Math.sin(a) * 32.5 - 46;
      baguaPillars.push({ pos: new THREE.Vector3(x, -0.35, z), rotY: -a + Math.PI * 0.5, scale: 1.18 });
      const lp = new THREE.Vector3(x, 17.6, z);
      lanternPos.push(lp);
      lanternTr.push({ pos: lp, rotY: a, scale: 1.05 });
    }
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r = 46 + (i % 3) * 8;
      const lp = new THREE.Vector3(Math.cos(a) * r, 18 + (i % 5) * 5.2, Math.sin(a) * r - 48);
      lanternPos.push(lp);
      lanternTr.push({ pos: lp, rotY: a, scale: 0.92 });
    }
    root.add(
      await createInstancedProp(vault, 'dragon_pillar', 18.4, baguaPillars, {
        emissiveHex: 0x483618,
        emissiveIntensity: 0.34,
        realmTintMode: 'taiji_cosmos',
      })
    );
    root.add(
      await createInstancedProp(vault, 'floating_lantern', 2.8, lanternTr, {
        emissiveHex: 0xffba4d,
        emissiveIntensity: 0.78,
      })
    );
    const flames = createLanternFlamePoints(lanternPos, '#ffd47e');
    root.add(flames);

    // 34 Luminous Cosmic Water-Lotuses ringing the obsidian-gold mirror sea!
    const taijiLotusTr: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [
      { pos: new THREE.Vector3(-38, -0.25, -14), rotY: 0, scale: 3.4 },
      { pos: new THREE.Vector3(38, -0.25, -14), rotY: 0, scale: 3.4 },
      { pos: new THREE.Vector3(-46, -0.25, -70), rotY: 0.4, scale: 4.0 },
      { pos: new THREE.Vector3(46, -0.25, -70), rotY: -0.4, scale: 4.0 },
    ];
    for (let i = 0; i < 30; i++) {
      const a = i * 2.39996;
      const r = 13 + Math.sqrt(i) * 8.2;
      const lx = Math.cos(a) * r;
      const lz = Math.sin(a) * r - 34;
      if (Math.abs(lx) < 11 && lz > 12) continue;
      taijiLotusTr.push({ pos: new THREE.Vector3(lx, -0.14, lz), rotY: a, scale: 0.85 + (i % 4) * 0.28 });
    }
    root.add(
      await createInstancedProp(vault, 'crystal_lotus', 3.0, taijiLotusTr, {
        emissiveHex: 0x5c4d2c,
        emissiveIntensity: 0.44,
        realmTintMode: 'taiji_cosmos',
      })
    );

    await swarms.attachLuminousKoiSchool(vault, 'taiji', budgets.koi, new THREE.Vector3(0, 0, -46));

    // Shimmering Vertical Yin-Yang Axis Beam uniting grounded Throne Lotus cleanly to the rotating Taiji Core!
    const axisGeo = new THREE.CylinderGeometry(1.6, 4.4, 27, 24, 1, true);
    const axisMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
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
        varying vec2 vUv;
        varying vec3 vNormV;
        varying vec3 vViewP;
        void main() {
          float edge = pow(abs(dot(normalize(vNormV), normalize(vViewP))), 1.7);
          float vert = sin(vUv.y * 3.14159);
          float swirl = 0.55 + 0.45 * sin(vUv.y * 18.0 - uTime * 3.2 + vUv.x * 12.56);
          vec3 col = mix(vec3(0.45, 0.74, 1.0), vec3(1.0, 0.84, 0.44), swirl);
          gl_FragColor = vec4(col * 1.28, edge * vert * swirl * 0.44);
        }
      `,
    });
    const axisColumn = new THREE.Mesh(axisGeo, axisMat);
    axisColumn.position.set(0, 14, -46);
    root.add(axisColumn);

    const scrollGateAltar = await vault.instantiate('crystal_lotus', 7.4, {
      emissiveHex: 0x624e24,
      emissiveIntensity: 0.42,
      realmTintMode: 'taiji_cosmos',
    });
    scrollGateAltar.position.set(0, -0.5, -86);
    scrollGateAltar.scale.set(3.2, 0.42, 2.4);
    root.add(scrollGateAltar);

    gate = new DreamGateAndTunnel({
      realm: 'taiji',
      targetRealm: 'starsea',
      position: new THREE.Vector3(0, -0.25, -86),
      yaw: 0,
      gateModelName: 'celestial_scroll_gate',
      gateHeight: 40,
      primaryColorHex: '#f5d388',
      secondaryColorHex: '#7cb2ff',
    });
    await gate.build(vault, budgets.gateParticles);
    root.add(gate.group);

    const zhuangziSpirit = createZhuangziSpiritSilhouette(new THREE.Vector3(0, 20, -93));
    root.add(zhuangziSpirit);

    // Exact Box3-fitted solid 3D colliders for Realm 4 (Bridges, 6 Peaks, 2 Pavilions, 2 Pagodas, 4 Guardians, Throne, Taiji Core, 8 Pillars, Hollow Scroll Gate)
    colliders.addBoxFromObject(pathBridge, 0.78, 0.9, 4.8);
    colliders.addBoxFromObject(sideBridgeL, 0.78, 0.9, 4.4);
    colliders.addBoxFromObject(sideBridgeR, 0.78, 0.9, 4.4);
    colliders.addCylinderFromObject(yangPav, 0.42, 0.9);
    colliders.addCylinderFromObject(yinPav, 0.42, 0.9);
    colliders.addCylinderFromObject(yangPagoda, 0.42, 0.94);
    colliders.addCylinderFromObject(yinPagoda, 0.42, 0.94);
    taijiPeakSpecs.forEach((pp) => colliders.addCylinder(pp.pos.x, pp.pos.z, -2, pp.h * 0.86, pp.h * 0.34));
    guardianTransforms.forEach((gt) => colliders.addCylinder(gt.pos.x, gt.pos.z, 0, 13.5, 2.6));
    colliders.addCylinderFromObject(throneLotus, 0.42, 0.85);
    colliders.addSphere(new THREE.Vector3(0, 27.0, -46), 16.5);
    baguaPillars.forEach((p) => colliders.addCylinder(p.pos.x, p.pos.z, 0, 18.8, 2.5));
    colliders.addGateFrame(new THREE.Vector3(0, 19.75, -86), 0, 16.8, 2.8);

    extraUpdaters.push((dt, time) => {
      axisMat.uniforms.uTime.value = time;
      baguaAltarMat.uniforms.uTime.value = time;
      taijiSphere.rotation.y += dt * 0.24;
      taijiSphere.position.y = 27.0 + Math.sin(time * 0.6) * 0.75;
      swordHaloMesh.rotation.y -= dt * 0.11;
      orbitRings[0].rotation.x += dt * 0.28;
      orbitRings[0].rotation.y += dt * 0.16;
      orbitRings[1].rotation.y -= dt * 0.22;
      orbitRings[1].rotation.z += dt * 0.18;
      orbitRings[2].rotation.x -= dt * 0.14;
      orbitRings[2].rotation.z -= dt * 0.26;
      (flames.material as THREE.ShaderMaterial).uniforms.uTime.value = time;
      zhuangziSpirit.position.y = 20 + Math.sin(time * 0.7) * 0.8;
    });

    beaconHandlers.push((_idx, litCount) => {
      water.setBaguaGlow(0.45 + litCount * 0.36);
      baguaAltarMat.uniforms.uGlow.value = 0.62 + litCount * 0.18;
      (zhuangziSpirit.material as THREE.MeshBasicMaterial).opacity = 0.24 + litCount * 0.22;
    });
    awakeningHandlers.push((s01) => {
      sky.setAwakening(0.2 + s01 * 0.8);
      water.setBaguaGlow(0.32 + s01 * 1.05);
      baguaAltarMat.uniforms.uGlow.value = 0.56 + s01 * 0.42;
      sphereCoreLight.intensity = 105 + s01 * 92;
      (zhuangziSpirit.material as THREE.MeshBasicMaterial).opacity = 0.18 + s01 * 0.68;
    });
  }

  // Guarantee spawn point has >= 4.5m open air clearance from every collider (zero teleport clipping!)
  colliders.ensureSafeSpawn(spawnPos, 4.5);

  return {
    id: realm,
    root,
    spawnPos,
    spawnYaw,
    sky,
    water,
    landscape,
    swarms,
    gate,
    beacons,
    spiritLoop,
    leviathans,
    meditationShrine,
    routeSystem,
    cutsceneDirector,
    livingSpirits,
    horizonSpectacle,
    colliders,
    guqinStrings,
    update: (dt, time, playerPos, cameraPos, onLeviathanFlyby) => {
      sky.update(time, cameraPos);
      water.update(time, playerPos);
      landscape.update(time, cameraPos);
      swarms.update(time);
      leviathans.update(dt, time, onLeviathanFlyby);
      meditationShrine.update(time);
      beacons.forEach((b) => b.update(dt, time));
      guideBeamMat.uniforms.uTime.value = time;
      guideRingMat.uniforms.uTime.value = time;
      extraUpdaters.forEach((fn) => fn(dt, time, playerPos));
    },
    setWorldAwakening: (stage01) => {
      const clamped = THREE.MathUtils.clamp(stage01, 0, 1);
      awakeningHandlers.forEach((fn) => fn(clamped));
    },
    setQuestGuideTarget: (targetPos) => {
      if (!targetPos) {
        guideGroup.visible = false;
      } else {
        guideGroup.visible = true;
        guideGroup.position.set(targetPos.x, 0, targetPos.z);
      }
    },
    onBeaconLit: (idx, litCount) => {
      beaconHandlers.forEach((fn) => fn(idx, litCount));
    },
    onGuqinHarmony,
    dispose: () => {
      sky.dispose();
      water.dispose();
      landscape.dispose();
      swarms.dispose();
      leviathans.dispose();
      meditationShrine.dispose();
      routeSystem.dispose();
      cutsceneDirector.dispose();
      livingSpirits.dispose();
      horizonSpectacle.dispose();
      gate.dispose();
      beacons.forEach((b) => b.dispose());
      spiritLoop.dispose();
      guqinStrings?.dispose();
      guideBeamMesh.geometry.dispose();
      guideBeamMat.dispose();
      guideRingMesh.geometry.dispose();
      guideRingMat.dispose();
      AssetVault.disposeSubtree(root);
    },
  };
}
