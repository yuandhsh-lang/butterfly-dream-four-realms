import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { GateState, RealmId } from '../types';
import { AssetVault } from '../core/AssetVault';

export interface GateVisualSpec {
  realm: RealmId;
  targetRealm: RealmId;
  position: THREE.Vector3;
  yaw: number;
  gateModelName: string;
  innerRingModelName?: string;
  gateHeight: number;
  primaryColorHex: string;
  secondaryColorHex: string;
}

/**
 * Authentic Lux3D Dream Gate + Real Surface-Sampled Particle Reformation (NS_LuxReform)
 * + 24-Ring InstancedMesh CatmullRom Spline Space-Time Tunnel (using real optimized Tunnel_Ring GLB)
 *
 * State Machine: idle -> resonating (hold Shift) -> opening -> ready -> traversing -> exit callback
 */
export class DreamGateAndTunnel {
  public readonly group = new THREE.Group();
  public readonly spec: GateVisualSpec;
  public state: GateState = 'idle';
  public resonance = 0; // 0..1
  public openProgress = 0; // 0..1
  public tunnelProgress = 0; // 0..1

  private gateRoot: THREE.Group | null = null;
  private innerRing: THREE.Group | null = null;
  private portalVortexMesh: THREE.Mesh | null = null;
  private portalVortexMat: THREE.ShaderMaterial | null = null;
  private outerHaloMesh: THREE.Mesh | null = null;
  private outerHaloMat: THREE.ShaderMaterial | null = null;
  private groundAuraMesh: THREE.Mesh | null = null;
  private groundAuraMat: THREE.ShaderMaterial | null = null;

  // NS_LuxReform: 10,000+ GPU particles sampled directly from the real Lux3D gate mesh surface
  private reformPoints: THREE.Points | null = null;
  private reformMat: THREE.ShaderMaterial | null = null;

  // 24-Ring Flyable Spline Space-Time Tunnel (real optimized tunnel_ring.glb)
  private readonly tunnelGroup = new THREE.Group();
  private tunnelRingsMesh: THREE.InstancedMesh | null = null;
  private tunnelLinerMat: THREE.ShaderMaterial | null = null;
  private tunnelCurve: THREE.CatmullRomCurve3 | null = null;
  private readonly tunnelRingBaseMatrices: THREE.Matrix4[] = [];
  private readonly tunnelLength = 76;

  private readonly gateWorldForward = new THREE.Vector3();
  private readonly gateCenterWorld = new THREE.Vector3();
  private transitionFired = false;
  private storyUnlocked = false;

  public setStoryUnlocked(unlocked: boolean): void {
    this.storyUnlocked = unlocked;
    // Automatically unlock, reform particles, and open the 24-ring Space-Time Tunnel the moment the chapter story finishes!
    if (unlocked && (this.state === 'idle' || this.state === 'resonating')) {
      this.resonance = 1.0;
      this.state = 'opening';
      this.tunnelGroup.visible = true;
    }
  }

  public isStoryUnlocked(): boolean {
    return this.storyUnlocked;
  }

  constructor(spec: GateVisualSpec) {
    this.spec = spec;
    this.group.name = `DreamGate_${spec.realm}_to_${spec.targetRealm}`;
    this.group.position.copy(spec.position);
    this.group.rotation.y = spec.yaw;

    this.tunnelGroup.visible = false;
    this.group.add(this.tunnelGroup);
  }

  public async build(vault: AssetVault, particleBudget = 10000): Promise<void> {
    const colA = new THREE.Color(this.spec.primaryColorHex);
    const colB = new THREE.Color(this.spec.secondaryColorHex);

    // 1. Load authentic Lux3D portal geometry
    const modeTint =
      this.spec.realm === 'starsea'
        ? 'starsea'
        : this.spec.realm === 'inkcloud'
          ? 'inkcloud_qinglv'
          : this.spec.realm === 'crystal'
            ? 'crystal_liuli'
            : 'taiji_cosmos';

    this.gateRoot = await vault.instantiate(this.spec.gateModelName, this.spec.gateHeight, {
      emissiveHex: colA.getHex(),
      emissiveIntensity: 0.24,
      roughnessScale: 0.72,
      metalnessAdd: 0.18,
      realmTintMode: modeTint,
    });
    this.group.add(this.gateRoot);

    if (this.spec.innerRingModelName) {
      this.innerRing = await vault.instantiate(this.spec.innerRingModelName, this.spec.gateHeight * 0.58, {
        centerOrigin: true,
        emissiveHex: colA.getHex(),
        emissiveIntensity: 0.35,
        roughnessScale: 0.65,
        metalnessAdd: 0.3,
      });
      this.innerRing.position.set(0, this.spec.gateHeight * 0.5, 0);
      this.group.add(this.innerRing);
    }

    // 2. Sample real surface vertices from this Lux3D gate for NS_LuxReform particle reformation!
    this.buildSurfaceReformFX(this.gateRoot, particleBudget, colA, colB);

    // 3. Multi-Layered Volumetric Celestial Mirror & 12-Petal Lotus-Rune Vortex Shader
    const vortexRadius = this.spec.gateHeight * 0.35;
    const vortexGeo = new THREE.CircleGeometry(vortexRadius, 64);
    this.portalVortexMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpen: { value: 0 },
        uUnlocked: { value: 0 },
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
        varying vec2 vUv;
        uniform float uTime;
        uniform float uOpen;
        uniform float uUnlocked;
        uniform vec3 uColorA;
        uniform vec3 uColorB;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);

          // Layered cosmic spiral nebula + liquid-gold 12-petal celestial lotus filigree
          float spiral1 = 0.5 + 0.5 * sin(ang * 5.0 + r * 11.0 - uTime * (2.4 + uOpen * 3.0));
          float spiral2 = 0.5 + 0.5 * cos(ang * 8.0 - r * 14.0 + uTime * (1.8 + uOpen * 2.2));
          float nebula = spiral1 * 0.6 + spiral2 * 0.4;

          float rimFire = exp(-pow((r - 0.87) * 14.0, 2.0));
          float innerFiligree = exp(-pow((r - 0.60) * 18.0, 2.0)) * (0.45 + 0.55 * cos((ang + uTime * 0.5) * 12.0));
          float lotusPetals = smoothstep(0.35, 0.96, cos((ang - uTime * 0.65) * 12.0))
                            * exp(-pow((r - 0.44) * 11.0, 2.0));
          float starCore = exp(-r * r * 6.5) * (0.35 + 0.65 * nebula);

          vec3 col = mix(uColorB, uColorA, nebula * 0.62 + rimFire * 0.55 + uUnlocked * 0.25);
          col = mix(col, vec3(1.0, 0.96, 0.85), (rimFire * 0.45 + innerFiligree * 0.55 + lotusPetals * 0.5 + starCore * 0.7) * (0.35 + 0.65 * max(uUnlocked, uOpen)));

          float baseVis = 0.24 + uUnlocked * 0.34 + uOpen * 0.42;
          float alpha = clamp(rimFire * 0.92 + innerFiligree * 0.72 + lotusPetals * 0.68 + starCore * 0.78, 0.0, 1.0) * baseVis;
          gl_FragColor = vec4(col * (1.15 + uUnlocked * 0.3 + uOpen * 0.7), alpha);
        }
      `,
    });
    this.portalVortexMesh = new THREE.Mesh(vortexGeo, this.portalVortexMat);
    this.portalVortexMesh.position.set(0, this.spec.gateHeight * 0.5, 0);
    this.group.add(this.portalVortexMesh);

    // 3b. Outer Concentric Carved Golden Astronomical Halo Ring (`星辰法轮`) framing the Lux3D gate!
    const haloSize = this.spec.gateHeight * 1.46;
    this.outerHaloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpen: { value: 0 },
        uUnlocked: { value: 0 },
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
        varying vec2 vUv;
        uniform float uTime;
        uniform float uOpen;
        uniform float uUnlocked;
        uniform vec3 uColorA;
        uniform vec3 uColorB;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0 || r < 0.46) discard;
          float ang = atan(p.y, p.x);

          float ring1 = exp(-pow((r - 0.88) * 28.0, 2.0));
          float ring2 = exp(-pow((r - 0.72) * 26.0, 2.0));
          float ticks24 = smoothstep(0.66, 0.96, cos((ang + uTime * 0.22) * 24.0))
                        * smoothstep(0.71, 0.75, r) * smoothstep(0.89, 0.85, r);
          float rays = pow(max(0.0, cos((ang - uTime * 0.16) * 16.0)), 7.0)
                     * smoothstep(1.0, 0.54, r) * smoothstep(0.46, 0.62, r) * 0.42;
          float petals8 = smoothstep(0.5, 0.96, cos((ang - uTime * 0.34) * 8.0))
                        * exp(-pow((r - 0.64) * 16.0, 2.0)) * 0.72;

          float glow = ring1 * 0.88 + ring2 * 0.68 + ticks24 * 0.82 + rays + petals8;
          vec3 col = mix(uColorB, uColorA, 0.55 + 0.45 * (ring1 + ticks24));
          col = mix(col, vec3(1.0, 0.95, 0.82), (ring1 + petals8) * 0.4);
          float vis = 0.28 + uUnlocked * 0.44 + uOpen * 0.38;
          gl_FragColor = vec4(col * (1.2 + uOpen * 0.5), clamp(glow * vis, 0.0, 1.0));
        }
      `,
    });
    this.outerHaloMesh = new THREE.Mesh(new THREE.PlaneGeometry(haloSize, haloSize), this.outerHaloMat);
    this.outerHaloMesh.position.set(0, this.spec.gateHeight * 0.5, -0.35);
    this.group.add(this.outerHaloMesh);

    // 3c. Radiant Water-Surface Lotus Reflection Aura (`仙门水镜光阵`) beneath the gate altar!
    const auraSize = this.spec.gateHeight * 1.55;
    this.groundAuraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uOpen: { value: 0 },
        uUnlocked: { value: 0 },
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
        varying vec2 vUv;
        uniform float uTime;
        uniform float uOpen;
        uniform float uUnlocked;
        uniform vec3 uColorA;
        uniform vec3 uColorB;

        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);

          float ripple = exp(-pow((fract(r * 2.4 - uTime * 0.28) - 0.5) * 9.0, 2.0)) * smoothstep(1.0, 0.18, r) * 0.55;
          float ring = exp(-pow((r - 0.78) * 22.0, 2.0)) * 0.75;
          float lotus = smoothstep(0.45, 0.96, cos((ang + uTime * 0.32) * 8.0)) * exp(-pow((r - 0.56) * 10.0, 2.0)) * 0.7;
          float core = exp(-r * r * 5.0) * 0.45;

          vec3 col = mix(uColorB, uColorA, 0.5 + 0.5 * (ring + lotus));
          float vis = 0.26 + uUnlocked * 0.38 + uOpen * 0.36;
          gl_FragColor = vec4(col * 1.25, clamp((ripple + ring + lotus + core) * vis, 0.0, 1.0));
        }
      `,
    });
    this.groundAuraMesh = new THREE.Mesh(new THREE.PlaneGeometry(auraSize, auraSize), this.groundAuraMat);
    this.groundAuraMesh.rotation.x = -Math.PI * 0.5;
    this.groundAuraMesh.position.set(0, 0.36, 0);
    this.group.add(this.groundAuraMesh);

    // 4. Build 24-Ring Flyable Spline Space-Time Tunnel extending behind gate along local -Z
    await this.buildSplineTunnel(vault, colA, colB);

    // Precompute world vectors
    this.group.updateWorldMatrix(true, false);
    this.gateCenterWorld.set(0, this.spec.gateHeight * 0.5, 0).applyMatrix4(this.group.matrixWorld);
    this.gateWorldForward.set(0, 0, -1).applyQuaternion(this.group.quaternion).normalize();
  }

  private buildSurfaceReformFX(
    gateRoot: THREE.Group,
    count: number,
    colA: THREE.Color,
    colB: THREE.Color
  ): void {
    let targetMesh: THREE.Mesh | null = null;
    gateRoot.traverse((obj) => {
      if (!targetMesh && (obj as THREE.Mesh).isMesh) {
        targetMesh = obj as THREE.Mesh;
      }
    });
    if (!targetMesh) return;

    const mesh = targetMesh as THREE.Mesh;
    gateRoot.updateWorldMatrix(true, true);
    const localToGate = new THREE.Matrix4().copy(this.group.matrixWorld).invert().multiply(mesh.matrixWorld);

    const sampler = new MeshSurfaceSampler(mesh).build();
    const targetPositions = new Float32Array(count * 3);
    const dispersedPositions = new Float32Array(count * 3);
    const phases = new Float32Array(count);

    const pTmp = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      sampler.sample(pTmp);
      pTmp.applyMatrix4(localToGate);
      const i3 = i * 3;
      targetPositions[i3] = pTmp.x;
      targetPositions[i3 + 1] = pTmp.y;
      targetPositions[i3 + 2] = pTmp.z;

      // Dispersed swirling cloud around the gate silhouette
      const ang = Math.random() * Math.PI * 2;
      const spreadR = 4.5 + Math.random() * 14.0;
      dispersedPositions[i3] = pTmp.x + Math.cos(ang) * spreadR;
      dispersedPositions[i3 + 1] = pTmp.y + (Math.random() - 0.35) * 12.0;
      dispersedPositions[i3 + 2] = pTmp.z + Math.sin(ang) * spreadR;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(targetPositions, 3));
    geo.setAttribute('aDispersed', new THREE.BufferAttribute(dispersedPositions, 3));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.reformMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uReform: { value: 0 },
        uColorA: { value: colA },
        uColorB: { value: colB },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.5) },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aDispersed;
        attribute float aPhase;
        uniform float uTime;
        uniform float uReform;
        uniform float uPixelRatio;
        varying float vMix;
        varying float vAlpha;

        void main() {
          // Smooth golden spiral convergence from dispersed cloud right onto the Lux3D gate surface!
          float t = smoothstep(0.0, 1.0, uReform);
          vec3 drift = vec3(
            sin(uTime * 0.8 + aPhase * 3.0) * 1.4,
            cos(uTime * 0.65 + aPhase * 2.0) * 1.1,
            sin(uTime * 0.72 + aPhase * 4.0) * 1.4
          ) * (1.0 - t * 0.88);

          vec3 pos = mix(aDispersed, position, pow(t, 0.78)) + drift;
          // Orbital swirl while converging
          float swirlAng = (1.0 - t) * t * 3.8 + aPhase * 0.15;
          float cs = cos(swirlAng);
          float sn = sin(swirlAng);
          vec2 rel = pos.xz;
          pos.xz = vec2(rel.x * cs - rel.y * sn, rel.x * sn + rel.y * cs);

          vMix = fract(aPhase * 1.7 + t * 0.5);
          vec4 mv = modelViewMatrix * vec4(pos, 1.0);
          float dist = max(1.0, -mv.z);
          gl_PointSize = clamp(((2.4 + t * 2.6) * 44.0 * uPixelRatio) / dist, 1.4, 14.0);
          vAlpha = (0.36 + t * 0.64) * smoothstep(220.0, 18.0, dist);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying float vMix;
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float glow = exp(-r * r * 20.0);
          vec3 col = mix(uColorA, uColorB, vMix);
          gl_FragColor = vec4(col * 1.35, glow * vAlpha);
        }
      `,
    });

    this.reformPoints = new THREE.Points(geo, this.reformMat);
    this.reformPoints.name = 'NS_LuxReform_SurfaceParticles';
    this.reformPoints.frustumCulled = false;
    this.group.add(this.reformPoints);
  }

  private async buildSplineTunnel(
    vault: AssetVault,
    colA: THREE.Color,
    colB: THREE.Color
  ): Promise<void> {
    const yMid = this.spec.gateHeight * 0.5;
    const pts = [
      new THREE.Vector3(0, yMid, -2),
      new THREE.Vector3(3.5, yMid + 1.8, -this.tunnelLength * 0.28),
      new THREE.Vector3(-4.2, yMid + 3.2, -this.tunnelLength * 0.62),
      new THREE.Vector3(0, yMid + 2.0, -this.tunnelLength),
    ];
    this.tunnelCurve = new THREE.CatmullRomCurve3(pts);

    // 24 Instanced Lux3D Tunnel Rings in 1 DrawCall!
    const ringCount = 24;
    const { geometry, material } = await vault.extractInstancedSource('tunnel_ring', this.spec.gateHeight * 0.72, {
      emissiveHex: colA.getHex(),
      emissiveIntensity: 0.55,
      roughnessScale: 0.6,
      metalnessAdd: 0.3,
    });
    // Center geometry around origin for symmetric spin
    geometry.computeBoundingBox();
    const c = new THREE.Vector3();
    geometry.boundingBox!.getCenter(c);
    geometry.translate(-c.x, -c.y, -c.z);

    this.tunnelRingsMesh = new THREE.InstancedMesh(geometry, material, ringCount);
    this.tunnelRingsMesh.name = 'LuxSplineTunnelRings';
    this.tunnelRingsMesh.frustumCulled = false;

    const dummy = new THREE.Object3D();
    for (let i = 0; i < ringCount; i++) {
      const t = i / (ringCount - 1);
      const pos = this.tunnelCurve.getPointAt(t);
      const tangent = this.tunnelCurve.getTangentAt(t);
      dummy.position.copy(pos);
      dummy.lookAt(pos.clone().add(tangent));
      const scaleGrad = 1.0 + Math.sin(t * Math.PI) * 0.16;
      dummy.scale.setScalar(scaleGrad);
      dummy.updateMatrix();
      this.tunnelRingBaseMatrices.push(dummy.matrix.clone());
      this.tunnelRingsMesh.setMatrixAt(i, dummy.matrix);
    }
    this.tunnelRingsMesh.instanceMatrix.needsUpdate = true;
    this.tunnelGroup.add(this.tunnelRingsMesh);

    // Luminous silk energy sleeve lining the inside of the spline tunnel
    const tubeGeo = new THREE.TubeGeometry(this.tunnelCurve, 72, this.spec.gateHeight * 0.34, 24, false);
    this.tunnelLinerMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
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
        varying vec2 vUv;
        uniform float uTime;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        void main() {
          float stream = 0.5 + 0.5 * sin(vUv.y * 42.0 + vUv.x * 16.0 - uTime * 6.5);
          float bands = smoothstep(0.35, 0.92, sin(vUv.x * 50.0 - uTime * 8.0) * 0.5 + 0.5);
          vec3 col = mix(uColorB, uColorA, stream);
          float ends = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.88, vUv.x);
          gl_FragColor = vec4(col * 1.1, (0.14 + bands * 0.32) * ends);
        }
      `,
    });
    const linerMesh = new THREE.Mesh(tubeGeo, this.tunnelLinerMat);
    this.tunnelGroup.add(linerMesh);
  }

  public getGateCenterWorld(): THREE.Vector3 {
    return this.gateCenterWorld;
  }

  /**
   * Update state machine, NS_LuxReform particle convergence, spinning rings, and tunnel traversal.
   * Returns prompt text (or null) and fires `onExitTunnel` once the player truly flies through!
   */
  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    isShiftHeld: boolean,
    onGateJustOpened: () => void,
    onExitTunnel: (targetRealm: RealmId) => void
  ): { prompt: string | null; nearGate: boolean; resonance01: number } {
    const clampedDt = Math.min(dt, 0.05);
    const localPlayer = this.group.worldToLocal(playerPos.clone());
    const distToGate = Math.hypot(localPlayer.x, localPlayer.y - this.spec.gateHeight * 0.5, localPlayer.z);
    const nearGate = distToGate < 34;

    let prompt: string | null = null;

    if (this.state === 'idle' || this.state === 'resonating') {
      if (nearGate) {
        if (!this.storyUnlocked) {
          this.state = 'idle';
          this.resonance = Math.max(0, this.resonance - clampedDt * 0.35);
          prompt = '仙门封印犹存 · 请先完成本回主线仪轨（按 E 唤引路灵光）';
        } else if (isShiftHeld) {
          this.state = 'resonating';
          this.resonance = Math.min(1, this.resonance + clampedDt * 0.62);
          prompt = `振翅共鸣中 · ${Math.round(this.resonance * 100)}%（仙门粒子聚形）`;
          if (this.resonance >= 1) {
            this.state = 'opening';
            this.tunnelGroup.visible = true;
            onGateJustOpened();
          }
        } else {
          this.state = 'idle';
          this.resonance = Math.max(0, this.resonance - clampedDt * 0.25);
          prompt = '本回封印已解 · 长按 Shift 振翅共鸣以开启时空隧道';
        }
      } else {
        this.state = 'idle';
        this.resonance = Math.max(0, this.resonance - clampedDt * 0.35);
      }
    } else if (this.state === 'opening') {
      this.openProgress = Math.min(1, this.openProgress + clampedDt * 0.72);
      if (nearGate) {
        prompt = '仙门正自动破封大开 · 向前直接飞入时空隧道';
      }
      if (this.openProgress >= 1) {
        this.state = 'ready';
      }
    } else if (this.state === 'ready') {
      if (nearGate) {
        prompt = '仙门已自动大开 · 直接飞入光芒门心前往下一境';
      }
      // Enter tunnel automatically once player flies straight through the wide-open gate plane!
      const radialPlane = Math.hypot(localPlayer.x, localPlayer.y - this.spec.gateHeight * 0.5);
      if (localPlayer.z < -1.0 && localPlayer.z > -this.tunnelLength && radialPlane < this.spec.gateHeight * 0.58) {
        this.state = 'traversing';
      }
    } else if (this.state === 'traversing') {
      this.tunnelProgress = THREE.MathUtils.clamp(-localPlayer.z / (this.tunnelLength * 0.78), 0, 1);
      prompt = `穿越时空隧道 · ${Math.round(this.tunnelProgress * 100)}%`;
      // Allow backing out safely
      if (localPlayer.z > 4.0) {
        this.state = 'ready';
        this.tunnelProgress = 0;
      } else if (this.tunnelProgress >= 0.98 && !this.transitionFired) {
        this.transitionFired = true;
        onExitTunnel(this.spec.targetRealm);
      }
    }

    // Visual animations
    const activeFactor = Math.max(this.resonance, this.openProgress);
    const unlockedF = this.storyUnlocked ? 1.0 : 0.0;
    if (this.innerRing) {
      this.innerRing.rotation.z += clampedDt * (0.45 + unlockedF * 0.4 + activeFactor * 3.6);
    }
    if (this.portalVortexMat) {
      this.portalVortexMat.uniforms.uTime.value = time;
      this.portalVortexMat.uniforms.uOpen.value = activeFactor;
      this.portalVortexMat.uniforms.uUnlocked.value = unlockedF;
    }
    if (this.outerHaloMat) {
      this.outerHaloMat.uniforms.uTime.value = time;
      this.outerHaloMat.uniforms.uOpen.value = activeFactor;
      this.outerHaloMat.uniforms.uUnlocked.value = unlockedF;
    }
    if (this.groundAuraMat) {
      this.groundAuraMat.uniforms.uTime.value = time;
      this.groundAuraMat.uniforms.uOpen.value = activeFactor;
      this.groundAuraMat.uniforms.uUnlocked.value = unlockedF;
    }
    if (this.reformMat) {
      this.reformMat.uniforms.uTime.value = time;
      this.reformMat.uniforms.uReform.value = activeFactor;
    }
    if (this.tunnelGroup.visible && this.tunnelRingsMesh && this.tunnelLinerMat) {
      this.tunnelLinerMat.uniforms.uTime.value = time;
      const rotMat = new THREE.Matrix4();
      const tmp = new THREE.Matrix4();
      for (let i = 0; i < this.tunnelRingBaseMatrices.length; i++) {
        const spin = time * (0.6 + (i % 2 === 0 ? 0.5 : -0.5)) + i * 0.25;
        rotMat.makeRotationZ(spin);
        tmp.copy(this.tunnelRingBaseMatrices[i]).multiply(rotMat);
        this.tunnelRingsMesh.setMatrixAt(i, tmp);
      }
      this.tunnelRingsMesh.instanceMatrix.needsUpdate = true;
    }

    return { prompt, nearGate, resonance01: this.resonance };
  }

  public dispose(): void {
    this.reformPoints?.geometry.dispose();
    this.reformMat?.dispose();
    this.portalVortexMesh?.geometry.dispose();
    this.portalVortexMat?.dispose();
    this.outerHaloMesh?.geometry.dispose();
    this.outerHaloMat?.dispose();
    this.groundAuraMesh?.geometry.dispose();
    this.groundAuraMat?.dispose();
    this.tunnelLinerMat?.dispose();
    AssetVault.disposeSubtree(this.group);
  }
}
