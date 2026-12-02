import * as THREE from 'three';
import { RealmId } from '../types';
import { AssetVault } from '../core/AssetVault';
import { CinemaStoryBeat, SCENE_CINEMAS, SceneCinemaSpec } from '../story/SceneCinemaData';

export interface ActiveCinemaFrame {
  spec: SceneCinemaSpec;
  progress01: number;
  shotIndex: number;
  shotJustChanged: boolean;
  camPos: THREE.Vector3;
  camLook: THREE.Vector3;
  fov: number;
  butterflyPos: THREE.Vector3;
  bloomBoost: number;
  currentBeat: CinemaStoryBeat;
  beatJustChanged: boolean;
  triggerKunpengNow: boolean;
  ripplePos: THREE.Vector3 | null;
  justFinished: boolean;
}

export interface CinemaDirectorIdleResult {
  autoTriggerSpec: SceneCinemaSpec | null;
  nearReplaySpec: SceneCinemaSpec | null;
}

interface BuiltTriggerStage {
  spec: SceneCinemaSpec;
  beaconMesh: THREE.Mesh;
  beaconMat: THREE.ShaderMaterial;
  risingGroup: THREE.Group;
  monumentPivot: THREE.Group;
  mandalaMat: THREE.ShaderMaterial;
  mandalaMesh: THREE.Mesh;
  ribbonGroup: THREE.Group;
  ribbonMat: THREE.ShaderMaterial;
  watched: boolean;
  settledAfterWatch: boolean;
}

/**
 * AAA Black-Myth-Style Real-Time 3D In-Engine Cutscene Director (`场景动画电影导演系统`)
 * - Spatial glowing water lotus trigger zones: fly into any iconic spot to trigger a real-time 3D movie!
 * - Physically rising sculpted 2K Lux3D water-centerpieces (`水心浮起奇观`) + concentric golden mandala rings + dual ascending helix silk ribbons
 * - 32 real 2K sculpted glowing 3D Koi fish (`luminous_koi`) executing 4 distinct sky-leaping cinema choreographies
 * - 280 circular starlight & water-splash geyser particles (ZERO square PointsMaterial!)
 * - Multi-angle fixed cinema camera cuts, dramatic bloom swells, synchronized butterfly framing & Kunpeng sky cameos
 */
export class SceneCutsceneDirector {
  public readonly group = new THREE.Group();
  private readonly realm: RealmId;
  private readonly stages: BuiltTriggerStage[] = [];

  // Shared 32-fish Choreographed Lantern-Bearing Cinema Koi Flock (real 2K spirit_koi + floating_lantern in 2 DrawCalls!)
  private cinemaKoiMesh: THREE.InstancedMesh | null = null;
  private cinemaKoiLanternMesh: THREE.InstancedMesh | null = null;
  private readonly koiCount = 32;
  private readonly koiDummy = new THREE.Object3D();
  private readonly koiPrevY = new Float32Array(32);

  // Shared 280 Circular Starlight / Petal / Splash Geyser Particles (ZERO squares!)
  private readonly fxCount = 280;
  private readonly fxPoints: THREE.Points;
  private readonly fxMat: THREE.ShaderMaterial;
  private readonly fxPos: Float32Array;
  private readonly fxVel: Float32Array;
  private readonly fxLife: Float32Array;
  private readonly fxSize: Float32Array;
  private readonly fxHue: Float32Array;
  private fxCursor = 0;

  // Active playback timeline state
  private activeStage: BuiltTriggerStage | null = null;
  private activeElapsed = 0;
  private activeShotIdx = -1;
  private activeBeatIdx = -1;
  private kunpengFired = false;
  private lastRippleTime = -10;
  private autoTriggerCooldown = 2.5;

  constructor(realm: RealmId) {
    this.realm = realm;
    this.group.name = `SceneCutsceneDirector_${realm}`;

    this.fxPos = new Float32Array(this.fxCount * 3);
    this.fxVel = new Float32Array(this.fxCount * 3);
    this.fxLife = new Float32Array(this.fxCount);
    this.fxSize = new Float32Array(this.fxCount);
    this.fxHue = new Float32Array(this.fxCount);
    this.fxPos.fill(-999);
    this.fxSize.fill(1.0);

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(this.fxPos, 3));
    fGeo.setAttribute('aLife', new THREE.BufferAttribute(this.fxLife, 1));
    fGeo.setAttribute('aSize', new THREE.BufferAttribute(this.fxSize, 1));
    fGeo.setAttribute('aHue', new THREE.BufferAttribute(this.fxHue, 1));

    this.fxMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColorA: { value: new THREE.Color('#ffd87a') },
        uColorB: { value: new THREE.Color('#68f0e6') },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      },
      vertexShader: /* glsl */ `
        attribute float aLife;
        attribute float aSize;
        attribute float aHue;
        uniform float uPixelRatio;
        varying float vLife;
        varying float vHue;
        void main() {
          vLife = aLife;
          vHue = aHue;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mv.z);
          gl_PointSize = aLife > 0.01 ? clamp((aSize * 155.0 * uPixelRatio) / dist, 1.8, 44.0) : 0.0;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying float vLife;
        varying float vHue;
        void main() {
          if (vLife <= 0.01) discard;
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float core = exp(-r * r * 30.0);
          float halo = exp(-r * r * 6.5) * 0.52;
          float glint = (exp(-abs(c.x) * 28.0) * exp(-abs(c.y) * 5.0) + exp(-abs(c.y) * 28.0) * exp(-abs(c.x) * 5.0)) * 0.35;
          vec3 col = mix(uColorA, uColorB, vHue);
          col = mix(col, vec3(1.0, 0.98, 0.92), clamp(core + glint, 0.0, 1.0));
          float alpha = clamp(core + halo + glint, 0.0, 1.0) * smoothstep(0.0, 0.25, vLife);
          gl_FragColor = vec4(col * 1.45, alpha);
        }
      `,
    });
    this.fxPoints = new THREE.Points(fGeo, this.fxMat);
    this.fxPoints.frustumCulled = false;
    this.group.add(this.fxPoints);
  }

  public async build(vault: AssetVault, watchedIds: ReadonlySet<string>): Promise<void> {
    const tintMode =
      this.realm === 'starsea'
        ? 'starsea'
        : this.realm === 'inkcloud'
          ? 'inkcloud_qinglv'
          : this.realm === 'crystal'
            ? 'crystal_liuli'
            : 'taiji_cosmos';

    // 1. Build 32-fish Choreographed Lantern-Bearing Cinema Koi InstancedMeshes (real 2K spirit_koi + floating_lantern!)
    const [koiSrc, koiLanternSrc] = await Promise.all([
      vault.extractInstancedSource('spirit_koi', 2.6, {
        emissiveHex: this.realm === 'crystal' ? 0xc07cff : this.realm === 'inkcloud' ? 0x5be8be : 0xffb84d,
        emissiveIntensity: 0.95,
        roughnessScale: 0.45,
        metalnessAdd: 0.25,
      }),
      vault.extractInstancedSource('floating_lantern', 1.35, {
        emissiveHex: 0xffb547,
        emissiveIntensity: 0.98,
      }),
    ]);
    this.cinemaKoiMesh = new THREE.InstancedMesh(koiSrc.geometry, koiSrc.material, this.koiCount);
    this.cinemaKoiMesh.frustumCulled = false;
    this.cinemaKoiMesh.visible = false;
    this.cinemaKoiLanternMesh = new THREE.InstancedMesh(
      koiLanternSrc.geometry,
      koiLanternSrc.material,
      this.koiCount
    );
    this.cinemaKoiLanternMesh.frustumCulled = false;
    this.cinemaKoiLanternMesh.visible = false;
    const goldC = new THREE.Color('#ffda7a');
    const jadeC = new THREE.Color('#74f0e8');
    const azureC = new THREE.Color('#7eb8ff');
    const violetC = new THREE.Color('#e09cff');
    for (let i = 0; i < this.koiCount; i++) {
      const c =
        this.realm === 'taiji'
          ? i % 2 === 0
            ? goldC
            : azureC
          : this.realm === 'crystal'
            ? i % 2 === 0
              ? violetC
              : jadeC
            : i % 3 === 0
              ? jadeC
              : goldC;
      this.cinemaKoiMesh.setColorAt(i, c);
      this.koiPrevY[i] = -5;
    }
    if (this.cinemaKoiMesh.instanceColor) this.cinemaKoiMesh.instanceColor.needsUpdate = true;
    this.group.add(this.cinemaKoiMesh, this.cinemaKoiLanternMesh);

    // 2. Build all spatial Cutscene Trigger Beacons & Rising 3D Water-Centerpiece Monuments for this realm
    const specs = SCENE_CINEMAS[this.realm];
    for (const spec of specs) {
      const watched = watchedIds.has(spec.id);
      const colA = new THREE.Color(spec.primaryHex);
      const colB = new THREE.Color(spec.secondaryHex);

      // A. Water-Surface Luminous Lotus Cutscene Trigger Ring (`剧场奇观光阵`)
      const beaconMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uWatched: { value: watched ? 1.0 : 0.0 },
          uColorA: { value: colA },
          uColorB: { value: colB },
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
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          varying vec2 vUv;
          void main() {
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            if (r > 1.0) discard;
            float ang = atan(p.y, p.x);

            float outerRing = exp(-pow((r - 0.88) * 24.0, 2.0));
            float pulseRing = exp(-pow((fract(r * 1.6 - uTime * 0.34) - 0.5) * 10.0, 2.0)) * smoothstep(1.0, 0.2, r);
            float petals = smoothstep(0.42, 0.96, cos((ang - uTime * 0.55) * 12.0))
                         * exp(-pow((r - 0.58) * 11.0, 2.0));
            float centerStar = exp(-r * r * 14.0) * 0.65;

            vec3 col = mix(uColorB, uColorA, 0.45 + 0.55 * (outerRing + uWatched * 0.4));
            col = mix(col, vec3(1.0, 0.97, 0.86), centerStar * 0.6);
            float vis = mix(0.88, 0.36, uWatched);
            float alpha = clamp((outerRing * 0.92 + pulseRing * 0.5 + petals * 0.85 + centerStar) * vis, 0.0, 1.0);
            gl_FragColor = vec4(col * 1.35, alpha);
          }
        `,
      });
      const beaconMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), beaconMat);
      beaconMesh.rotation.x = -Math.PI * 0.5;
      beaconMesh.position.set(spec.triggerPos.x, 0.26, spec.triggerPos.z);
      this.group.add(beaconMesh);

      // B. Physically Rising 3D Water-Centerpiece Set-Piece (`水心浮起奇观`)
      const risingGroup = new THREE.Group();
      risingGroup.position.set(spec.setPiecePos.x, 0, spec.setPiecePos.z);
      this.group.add(risingGroup);

      const monumentPivot = new THREE.Group();
      // Start hidden beneath the mirror sea (-24m) unless already awakened earlier
      const restY = spec.id === 'cinema_s4_wuhua' ? -0.45 : spec.risingTargetY;
      monumentPivot.position.y = watched ? restY : -24;
      monumentPivot.visible = watched;

      const [baseLotus, heroModel] = await Promise.all([
        vault.instantiate('crystal_lotus', 6.8, {
          emissiveHex: colA.getHex(),
          emissiveIntensity: 0.48,
          roughnessScale: 0.55,
          metalnessAdd: 0.25,
          realmTintMode: tintMode,
        }),
        spec.risingModelName === 'crystal_lotus'
          ? vault.instantiate('crystal_lotus', spec.risingModelHeight, {
              emissiveHex: colA.getHex(),
              emissiveIntensity: 0.55,
              roughnessScale: 0.46,
              metalnessAdd: 0.32,
              realmTintMode: tintMode,
            })
          : vault.instantiate(spec.risingModelName, spec.risingModelHeight, {
              centerOrigin: spec.risingModelName === 'taiji_star_sphere',
              emissiveHex: colA.getHex(),
              emissiveIntensity: 0.46,
              roughnessScale: 0.56,
              metalnessAdd: 0.26,
              realmTintMode: tintMode,
            }),
      ]);

      baseLotus.scale.set(2.3, 0.72, 2.3);
      baseLotus.position.y = -2.2;
      if (spec.risingModelName === 'taiji_star_sphere') {
        heroModel.position.y = 6.2;
      } else if (spec.risingModelName === 'crystal_lotus') {
        heroModel.position.y = -0.8;
      } else {
        heroModel.position.y = -0.6;
      }
      monumentPivot.add(baseLotus, heroModel);
      risingGroup.add(monumentPivot);

      // C. Expanding Concentric Water-Surface Mandala & Astronomical Ring around the rising set-piece!
      const mandalaMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uEnergy: { value: watched ? 0.32 : 0.0 },
          uColorA: { value: colA },
          uColorB: { value: colB },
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
          uniform float uEnergy;
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          varying vec2 vUv;
          void main() {
            if (uEnergy <= 0.01) discard;
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            if (r > 1.0) discard;
            float ang = atan(p.y, p.x);

            float ring1 = exp(-pow((r - 0.90) * 26.0, 2.0));
            float ring2 = exp(-pow((r - 0.64) * 22.0, 2.0));
            float wave = exp(-pow((fract(r * 3.0 - uTime * 0.55) - 0.5) * 10.0, 2.0)) * smoothstep(1.0, 0.15, r);
            float ticks = smoothstep(0.62, 0.96, cos((ang + uTime * 0.45) * 24.0))
                        * smoothstep(0.64, 0.69, r) * smoothstep(0.90, 0.84, r);
            float lotus = smoothstep(0.45, 0.96, cos((ang - uTime * 0.6) * 8.0))
                        * exp(-pow((r - 0.44) * 12.0, 2.0));

            vec3 col = mix(uColorB, uColorA, 0.5 + 0.5 * (ring1 + ticks + lotus));
            col = mix(col, vec3(1.0, 0.97, 0.85), (ring1 + lotus) * 0.45);
            float alpha = clamp((ring1 * 0.92 + ring2 * 0.72 + wave * 0.55 + ticks * 0.85 + lotus * 0.85) * uEnergy, 0.0, 1.0);
            gl_FragColor = vec4(col * (1.25 + uEnergy * 0.5), alpha);
          }
        `,
      });
      const mandalaMesh = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), mandalaMat);
      mandalaMesh.rotation.x = -Math.PI * 0.5;
      mandalaMesh.position.y = 0.34;
      mandalaMesh.visible = watched;
      risingGroup.add(mandalaMesh);

      // D. Dual Ascending Helix Golden Silk Aurora Ribbons (`飞天流光彩带`) spiraling skyward around the rising set-piece!
      const ribbonGroup = new THREE.Group();
      ribbonGroup.visible = false;
      const ribbonMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uEnergy: { value: 0 },
          uColorA: { value: colA },
          uColorB: { value: colB },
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
          uniform float uEnergy;
          uniform vec3 uColorA;
          uniform vec3 uColorB;
          varying vec2 vUv;
          void main() {
            if (uEnergy <= 0.01) discard;
            float flow = 0.5 + 0.5 * sin(vUv.x * 28.0 - uTime * 5.2);
            float silk = smoothstep(0.15, 0.92, sin(vUv.x * 12.0 - uTime * 2.8) * 0.5 + 0.5);
            float ends = smoothstep(0.0, 0.10, vUv.x) * smoothstep(1.0, 0.84, vUv.x);
            vec3 col = mix(uColorB, uColorA, flow);
            col = mix(col, vec3(1.0, 0.96, 0.85), silk * 0.45);
            gl_FragColor = vec4(col * 1.4, (0.22 + 0.58 * silk * flow) * ends * uEnergy);
          }
        `,
      });

      for (let h = 0; h < 2; h++) {
        const pts: THREE.Vector3[] = [];
        const phase = h * Math.PI;
        for (let k = 0; k <= 36; k++) {
          const u = k / 36;
          const a = phase + u * Math.PI * 4.5;
          const rad = 11.5 - u * 4.8 + Math.sin(u * Math.PI * 2.0) * 1.8;
          pts.push(new THREE.Vector3(Math.cos(a) * rad, u * 27.0, Math.sin(a) * rad));
        }
        const curve = new THREE.CatmullRomCurve3(pts);
        const geo = new THREE.TubeGeometry(curve, 84, 0.34, 8, false);
        ribbonGroup.add(new THREE.Mesh(geo, ribbonMat));
      }
      risingGroup.add(ribbonGroup);

      this.stages.push({
        spec,
        beaconMesh,
        beaconMat,
        risingGroup,
        monumentPivot,
        mandalaMat,
        mandalaMesh,
        ribbonGroup,
        ribbonMat,
        watched,
        settledAfterWatch: watched,
      });
    }
  }

  public isPlaying(): boolean {
    return this.activeStage !== null;
  }

  public getActiveSpec(): SceneCinemaSpec | null {
    return this.activeStage?.spec ?? null;
  }

  public startCutsceneById(cinemaId: string): SceneCinemaSpec | null {
    const found = this.stages.find((s) => s.spec.id === cinemaId);
    if (!found) return null;
    this.startStage(found);
    return found.spec;
  }

  private startStage(stage: BuiltTriggerStage): void {
    this.activeStage = stage;
    this.activeElapsed = 0;
    this.activeShotIdx = -1;
    this.activeBeatIdx = -1;
    this.kunpengFired = false;
    this.lastRippleTime = -10;

    // Reset rising centerpiece under water for dramatic rising animation!
    stage.monumentPivot.visible = true;
    stage.monumentPivot.position.y = -20;
    stage.mandalaMesh.visible = true;
    stage.ribbonGroup.visible = true;

    // Match particle VFX palette to this scene movie
    this.fxMat.uniforms.uColorA.value.set(stage.spec.primaryHex);
    this.fxMat.uniforms.uColorB.value.set(stage.spec.secondaryHex);

    if (this.cinemaKoiMesh) {
      this.cinemaKoiMesh.visible = true;
      this.koiPrevY.fill(-5);
    }
    if (this.cinemaKoiLanternMesh) {
      this.cinemaKoiLanternMesh.visible = true;
    }

    // Immediate opening starlight fountain burst at the water centerpiece!
    this.emitGeyser(stage.spec.setPiecePos.clone().add(new THREE.Vector3(0, 1.5, 0)), 42, 7.5);
  }

  public stopCutscene(markWatched = true): SceneCinemaSpec | null {
    if (!this.activeStage) return null;
    const stage = this.activeStage;
    this.activeStage = null;
    this.autoTriggerCooldown = 4.0;

    if (markWatched) {
      stage.watched = true;
      stage.settledAfterWatch = true;
      stage.beaconMat.uniforms.uWatched.value = 1.0;
    }

    // Leave the raised sculpted centerpiece awakened as a scenic wonder (or gently seated at water level for Scroll Gate clear path)
    const finalY = stage.spec.id === 'cinema_s4_wuhua' ? -0.45 : stage.spec.risingTargetY;
    stage.monumentPivot.visible = true;
    stage.monumentPivot.position.y = finalY;
    stage.mandalaMat.uniforms.uEnergy.value = 0.28;
    stage.ribbonMat.uniforms.uEnergy.value = 0.0;
    stage.ribbonGroup.visible = false;

    if (this.cinemaKoiMesh) {
      this.cinemaKoiMesh.visible = false;
    }
    if (this.cinemaKoiLanternMesh) {
      this.cinemaKoiLanternMesh.visible = false;
    }
    return stage.spec;
  }

  private emitGeyser(origin: THREE.Vector3, count: number, spread = 4.5, upBoost = 1.0): void {
    for (let i = 0; i < count; i++) {
      const idx = this.fxCursor;
      this.fxCursor = (this.fxCursor + 1) % this.fxCount;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * spread;
      this.fxPos[idx * 3] = origin.x + Math.cos(a) * r;
      this.fxPos[idx * 3 + 1] = origin.y + Math.random() * 1.4;
      this.fxPos[idx * 3 + 2] = origin.z + Math.sin(a) * r;

      const outSpd = 1.2 + Math.random() * 3.8;
      this.fxVel[idx * 3] = Math.cos(a) * outSpd;
      this.fxVel[idx * 3 + 1] = (4.2 + Math.random() * 8.5) * upBoost;
      this.fxVel[idx * 3 + 2] = Math.sin(a) * outSpd;

      this.fxLife[idx] = 0.9 + Math.random() * 0.45;
      this.fxSize[idx] = 0.75 + Math.random() * 1.35;
      this.fxHue[idx] = Math.random();
    }
  }

  /** Update idle glowing trigger zones, settled monuments, and check spatial auto-trigger / replay proximity */
  public updateIdle(dt: number, time: number, playerPos: THREE.Vector3, paused: boolean): CinemaDirectorIdleResult {
    const cDt = Math.min(dt, 0.05);
    this.autoTriggerCooldown = Math.max(0, this.autoTriggerCooldown - cDt);
    this.updateFxParticles(cDt);

    let autoTriggerSpec: SceneCinemaSpec | null = null;
    let nearReplaySpec: SceneCinemaSpec | null = null;
    let bestReplayDist = 18.0;

    for (const s of this.stages) {
      s.beaconMat.uniforms.uTime.value = time;
      s.mandalaMat.uniforms.uTime.value = time;
      if (s.settledAfterWatch) {
        s.monumentPivot.rotation.y += cDt * 0.14;
        const baseY = s.spec.id === 'cinema_s4_wuhua' ? -0.45 : s.spec.risingTargetY;
        s.monumentPivot.position.y = baseY + Math.sin(time * 0.9 + s.spec.setPiecePos.x) * 0.25;
      }

      if (!paused) {
        const dXZ = Math.hypot(playerPos.x - s.spec.triggerPos.x, playerPos.z - s.spec.triggerPos.z);
        if (!s.watched && this.autoTriggerCooldown <= 0 && dXZ <= s.spec.triggerRadius && playerPos.y < 24.0) {
          autoTriggerSpec = s.spec;
        } else if (s.watched && dXZ <= bestReplayDist && playerPos.y < 26.0) {
          bestReplayDist = dXZ;
          nearReplaySpec = s.spec;
        }
      }
    }

    return { autoTriggerSpec, nearReplaySpec };
  }

  /** Advance active real-time 3D movie: rising monument, 32 leaping Koi fish, ribbons, fixed camera shots & story beats! */
  public updateActiveCutscene(dt: number, time: number): ActiveCinemaFrame | null {
    if (!this.activeStage) return null;
    const cDt = Math.min(dt, 0.05);
    const stage = this.activeStage;
    const spec = stage.spec;

    this.activeElapsed += cDt;
    const t = THREE.MathUtils.clamp(this.activeElapsed / spec.durationSec, 0, 1);

    // 1. Evaluate active Fixed Multi-Angle Cinema Camera Shot
    let shotIdx = spec.shots.length - 1;
    for (let i = 0; i < spec.shots.length; i++) {
      if (t >= spec.shots[i].startT && t <= spec.shots[i].endT) {
        shotIdx = i;
        break;
      }
    }
    const shotJustChanged = shotIdx !== this.activeShotIdx;
    this.activeShotIdx = shotIdx;
    const shot = spec.shots[shotIdx];
    const shotLocalT = THREE.MathUtils.clamp((t - shot.startT) / Math.max(0.01, shot.endT - shot.startT), 0, 1);
    const smoothShotT = shotLocalT * shotLocalT * (3 - 2 * shotLocalT);

    const camPos = shot.camFrom.clone().lerp(shot.camTo, smoothShotT);
    const camLook = shot.lookFrom.clone().lerp(shot.lookTo, smoothShotT);

    // 2. Evaluate active Multi-Beat Story Narration Subtitle
    let beatIdx = 0;
    for (let i = 0; i < spec.beats.length; i++) {
      if (t >= spec.beats[i].startT) beatIdx = i;
    }
    const beatJustChanged = beatIdx !== this.activeBeatIdx;
    this.activeBeatIdx = beatIdx;
    const currentBeat = spec.beats[beatIdx];

    // 3. Kunpeng / Phoenix Aerial Cameo Trigger
    let triggerKunpengNow = false;
    if (!this.kunpengFired && t >= spec.kunpengCameoT) {
      this.kunpengFired = true;
      triggerKunpengNow = true;
    }

    // 4. Physically Animate the Rising 3D Water-Centerpiece Set-Piece (`水心浮起奇观`)
    const riseProgress = THREE.MathUtils.clamp((t - 0.16) / 0.44, 0, 1);
    // Smooth dramatic ease-out cubic emergence from beneath the jade mirror sea!
    const riseEase = 1 - Math.pow(1 - riseProgress, 3);
    stage.monumentPivot.position.y = THREE.MathUtils.lerp(-20.0, spec.risingTargetY, riseEase);
    stage.monumentPivot.rotation.y = time * 0.34 + riseEase * Math.PI * 0.75;

    // Mandala rings & dual helix silk aurora ribbons surge into radiant brilliance!
    const climaxEnv = Math.sin(Math.min(1, t * 1.08) * Math.PI);
    const mandalaEnergy = THREE.MathUtils.clamp(0.28 + riseEase * 0.95, 0, 1.25);
    stage.mandalaMat.uniforms.uTime.value = time;
    stage.mandalaMat.uniforms.uEnergy.value = mandalaEnergy;
    stage.mandalaMesh.scale.setScalar(0.55 + riseEase * 0.65);

    stage.ribbonMat.uniforms.uTime.value = time;
    stage.ribbonMat.uniforms.uEnergy.value = climaxEnv * 0.95;
    stage.ribbonGroup.rotation.y = time * 0.55;
    stage.ribbonGroup.position.y = -3.0 + riseEase * 3.5;

    // Continuous fountain bursts while monument rises through the water surface!
    let ripplePos: THREE.Vector3 | null = null;
    if (riseProgress > 0.05 && riseProgress < 0.95) {
      if (Math.random() < 0.75) {
        this.emitGeyser(spec.setPiecePos.clone().add(new THREE.Vector3(0, 0.8, 0)), 7, 8.5, 1.15);
      }
      if (time - this.lastRippleTime > 0.75) {
        this.lastRippleTime = time;
        ripplePos = spec.setPiecePos.clone();
      }
    } else if (Math.random() < 0.32) {
      this.emitGeyser(spec.setPiecePos.clone().add(new THREE.Vector3(0, spec.risingTargetY + 3.0, 0)), 4, 6.5, 0.75);
    }

    // 5. Choreograph 32 Real 2K Sculpted Luminous Koi Fish (`电影级跃水锦鲤群`)!
    const koiSplashPos = this.animateCinemaKoi(spec, t, time);
    if (!ripplePos && koiSplashPos && time - this.lastRippleTime > 0.42) {
      this.lastRippleTime = time;
      ripplePos = koiSplashPos;
    }

    // 6. Graceful Butterfly Hero Staging inside the Cinema Frame
    const bOrbitAng = t * Math.PI * 1.4;
    const butterflyPos = new THREE.Vector3(
      spec.butterflyStagePos.x + Math.sin(bOrbitAng) * 3.2,
      spec.butterflyStagePos.y + Math.sin(t * Math.PI * 2.5) * 1.1,
      spec.butterflyStagePos.z + Math.cos(bOrbitAng) * 2.0
    );

    this.updateFxParticles(cDt);

    // Subtle bloom swell at cinematic climax (`0.58 -> 0.92`)
    const bloomBoost = climaxEnv * 0.34;
    const justFinished = this.activeElapsed >= spec.durationSec;

    return {
      spec,
      progress01: t,
      shotIndex: shotIdx,
      shotJustChanged,
      camPos,
      camLook,
      fov: shot.fov,
      butterflyPos,
      bloomBoost,
      currentBeat,
      beatJustChanged,
      triggerKunpengNow,
      ripplePos,
      justFinished,
    };
  }

  private animateCinemaKoi(spec: SceneCinemaSpec, t: number, time: number): THREE.Vector3 | null {
    if (!this.cinemaKoiMesh) return null;
    const center = spec.setPiecePos;
    const dummy = this.koiDummy;
    const pCurr = new THREE.Vector3();
    const pNext = new THREE.Vector3();
    let splashPos: THREE.Vector3 | null = null;

    const evalKoiPos = (i: number, uTime: number, out: THREE.Vector3) => {
      const fi = i / this.koiCount;

      if (spec.koiStyle === 'bridge_leap') {
        // Sweeping overlapping waves of 32 Koi leaping HIGH out of the water in arched golden spirals over the bridge/setpiece!
        const waveCycle = (uTime * 0.58 + fi * 2.2) % 1.0;
        const arcAngle = fi * Math.PI * 2.0 + uTime * 0.35;
        const span = 12.0 + (i % 4) * 3.2;
        const xLocal = (waveCycle - 0.5) * span * 2.0;
        const yLocal = -3.2 + Math.sin(waveCycle * Math.PI) * (13.5 + (i % 5) * 2.1);
        const zOff = (fi - 0.5) * 14.0;
        const cs = Math.cos(arcAngle * 0.35);
        const sn = Math.sin(arcAngle * 0.35);
        out.set(center.x + xLocal * cs - zOff * sn, yLocal, center.z + xLocal * sn + zOff * cs + 6.0);
      } else if (spec.koiStyle === 'taiji_yinyang') {
        // Two colossal intertwined Yin-Yang Koi streams spiraling skyward head-to-tail!
        const isYang = i % 2 === 0;
        const streamU = ((uTime * 0.42 + (i / this.koiCount) * 1.4) % 1.0);
        const a = (isYang ? 0 : Math.PI) + streamU * Math.PI * 4.2 + uTime * 0.65;
        const r = 16.5 - streamU * 7.2 + Math.sin(streamU * Math.PI * 3.0) * 2.0;
        const y = -2.2 + Math.sin(streamU * Math.PI) * 22.0;
        out.set(center.x + Math.cos(a) * r, y, center.z + Math.sin(a) * r);
      } else if (spec.koiStyle === 'lotus_bloom') {
        // 8-petal floral fountain of 32 Koi leaping radially up and arching gracefully outward around the rising Crystal Lotus!
        const petalIdx = i % 8;
        const lane = Math.floor(i / 8);
        const phase = (uTime * 0.55 + lane * 0.25 + petalIdx * 0.08) % 1.0;
        const a = (petalIdx / 8) * Math.PI * 2.0 + uTime * 0.28;
        const r = 4.5 + phase * 18.5;
        const y = -2.6 + Math.sin(phase * Math.PI) * (16.5 + lane * 1.8);
        out.set(center.x + Math.cos(a) * r, y, center.z + Math.sin(a) * r);
      } else {
        // 'helix_ascend': Twin spiral dragon-helix climbing smoothly 24m skyward around the rising centerpiece!
        const strand = i % 2;
        const streamU = (uTime * 0.46 + fi * 1.6) % 1.0;
        const a = strand * Math.PI + streamU * Math.PI * 5.0 + uTime * 0.7;
        const r = 13.5 - streamU * 5.5 + (i % 3) * 1.4;
        const y = -2.0 + Math.sin(streamU * Math.PI) * 23.5;
        out.set(center.x + Math.cos(a) * r, y, center.z + Math.sin(a) * r);
      }
    };

    const fadeScale = Math.sin(Math.min(1, t * 1.05) * Math.PI);
    const scaleBase = 0.55 + fadeScale * 0.85;

    for (let i = 0; i < this.koiCount; i++) {
      evalKoiPos(i, time, pCurr);
      evalKoiPos(i, time + 0.05, pNext);

      // Detect water-surface breach (entering or exiting y = 0) to spawn real circular water splash pearls!
      const prevY = this.koiPrevY[i];
      if ((prevY < 0.2 && pCurr.y >= 0.2) || (prevY > 0.2 && pCurr.y <= 0.2)) {
        this.emitGeyser(new THREE.Vector3(pCurr.x, 0.35, pCurr.z), 4, 1.2, 0.65);
        if (!splashPos) splashPos = new THREE.Vector3(pCurr.x, 0, pCurr.z);
      }
      this.koiPrevY[i] = pCurr.y;

      dummy.position.copy(pCurr);
      dummy.lookAt(pNext);
      // Graceful swimming body undulation along leap trajectory
      dummy.rotateZ(Math.sin(time * 9.0 + i * 1.3) * 0.22);
      const sz = scaleBase * (0.85 + (i % 4) * 0.16);
      dummy.scale.setScalar(sz);
      dummy.updateMatrix();
      this.cinemaKoiMesh.setMatrixAt(i, dummy.matrix);

      // Hang a glowing swinging palace lantern right ahead of each leaping Koi's snout!
      if (this.cinemaKoiLanternMesh) {
        const fwd = pNext.clone().sub(pCurr).normalize();
        const lx = pCurr.x + fwd.x * 1.75 * sz + Math.sin(time * 4.0 + i) * 0.22;
        const ly = pCurr.y + fwd.y * 1.35 * sz - 1.05 * sz;
        const lz = pCurr.z + fwd.z * 1.75 * sz + Math.cos(time * 3.8 + i) * 0.22;
        dummy.position.set(lx, ly, lz);
        dummy.rotation.set(Math.sin(time * 3.2 + i) * 0.24, time * 0.8 + i, Math.cos(time * 3.2 + i) * 0.24);
        dummy.scale.setScalar(sz * 0.78);
        dummy.updateMatrix();
        this.cinemaKoiLanternMesh.setMatrixAt(i, dummy.matrix);
      }
    }
    this.cinemaKoiMesh.instanceMatrix.needsUpdate = true;
    if (this.cinemaKoiLanternMesh) this.cinemaKoiLanternMesh.instanceMatrix.needsUpdate = true;
    return splashPos;
  }

  private updateFxParticles(cDt: number): void {
    for (let i = 0; i < this.fxCount; i++) {
      if (this.fxLife[i] > 0) {
        this.fxLife[i] = Math.max(0, this.fxLife[i] - cDt * 0.62);
        this.fxPos[i * 3] += this.fxVel[i * 3] * cDt;
        this.fxPos[i * 3 + 1] += this.fxVel[i * 3 + 1] * cDt;
        this.fxPos[i * 3 + 2] += this.fxVel[i * 3 + 2] * cDt;
        this.fxVel[i * 3 + 1] -= 3.8 * cDt;
      } else {
        this.fxPos[i * 3 + 1] = -999;
      }
    }
    (this.fxPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.fxPoints.geometry.attributes.aLife as THREE.BufferAttribute).needsUpdate = true;
    (this.fxPoints.geometry.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
    (this.fxPoints.geometry.attributes.aHue as THREE.BufferAttribute).needsUpdate = true;
  }

  public dispose(): void {
    this.stages.forEach((s) => {
      s.beaconMesh.geometry.dispose();
      s.beaconMat.dispose();
      s.mandalaMesh.geometry.dispose();
      s.mandalaMat.dispose();
      s.ribbonMat.dispose();
      s.ribbonGroup.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).geometry.dispose();
      });
    });
    this.fxPoints.geometry.dispose();
    this.fxMat.dispose();
    AssetVault.disposeSubtree(this.group);
  }
}
