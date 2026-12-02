import * as THREE from 'three';
import { ButterflySkin } from '../types';
import { AssetVault } from '../core/AssetVault';
import { CollisionWorld } from './CollisionWorld';

/** Silky calligraphic golden-jade ribbon light trail emitted from each butterfly forewing tip */
class WingtipRibbonTrail {
  public readonly mesh: THREE.Mesh;
  private readonly maxPoints = 72;
  private readonly points: THREE.Vector3[] = [];
  private readonly positions: Float32Array;
  private readonly material: THREE.ShaderMaterial;
  private readonly halfWidth = 0.095;

  constructor(colorHex: string) {
    for (let i = 0; i < this.maxPoints; i++) {
      this.points.push(new THREE.Vector3());
    }
    const vertCount = this.maxPoints * 2;
    this.positions = new Float32Array(vertCount * 3);
    const uvs = new Float32Array(vertCount * 2);
    const indices: number[] = [];

    for (let i = 0; i < this.maxPoints; i++) {
      const t = i / (this.maxPoints - 1);
      uvs[i * 4] = t;
      uvs[i * 4 + 1] = 0;
      uvs[i * 4 + 2] = t;
      uvs[i * 4 + 3] = 1;
      if (i < this.maxPoints - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(colorHex) },
        uIntensity: { value: 0.72 },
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
        varying vec2 vUv;
        uniform vec3 uColor;
        uniform float uIntensity;
        uniform float uTime;
        void main() {
          float fadeLen = pow(1.0 - vUv.x, 2.2) * smoothstep(0.0, 0.08, vUv.x);
          float centerDist = abs(vUv.y - 0.5) * 2.0;
          // Silky Gaussian cross-section (zero hard ribbon edges!)
          float core = exp(-centerDist * centerDist * 7.5);
          float halo = exp(-centerDist * centerDist * 2.2) * 0.42;
          float shimmer = 0.8 + 0.2 * sin(vUv.x * 26.0 - uTime * 7.2);
          vec3 irid = mix(uColor, vec3(0.66, 0.96, 0.94), vUv.x * 0.52);
          gl_FragColor = vec4(irid * (1.22 * uIntensity * shimmer), fadeLen * (core + halo) * 0.62 * uIntensity);
        }
      `,
    });

    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.name = 'ButterflyWingtipRibbon';
  }

  public reset(origin: THREE.Vector3): void {
    for (const p of this.points) p.copy(origin);
    this.rebuildGeometry(0.08);
  }

  public push(worldPos: THREE.Vector3, time: number, intensity: number): void {
    for (let i = this.maxPoints - 1; i > 0; i--) {
      this.points[i].copy(this.points[i - 1]);
    }
    this.points[0].copy(worldPos);
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uIntensity.value = intensity;
    this.rebuildGeometry(this.halfWidth * (0.68 + intensity * 0.48));
  }

  private rebuildGeometry(hw: number): void {
    const up = new THREE.Vector3(0, 1, 0);
    const tangent = new THREE.Vector3();
    const side = new THREE.Vector3();

    for (let i = 0; i < this.maxPoints; i++) {
      const curr = this.points[i];
      const next = this.points[Math.min(i + 1, this.maxPoints - 1)];
      tangent.subVectors(curr, next);
      if (tangent.lengthSq() < 1e-6) tangent.set(0, 0, -1);
      tangent.normalize();
      side.crossVectors(tangent, up);
      if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
      side.normalize();

      const taper = 1.0 - (i / (this.maxPoints - 1)) * 0.9;
      const w = hw * taper;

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
    this.material.dispose();
  }
}

export interface FlightInputState {
  forward: boolean;
  backward: boolean;
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  boost: boolean;
}

/**
 * Museum-Grade Iridescent Crystal Butterfly Hero + Authentic Lepidoptera Flight Kinematics
 * - Asymmetric biological wingbeat curve (fast power downstroke -> lingering floating upstroke -> apex poise)
 *   + natural flap-then-soar V-dihedral gliding cycles + counter-phase thorax aerodynamic heave!
 * - Real-time GPU aeroelastic silk wingtip flexion (`uWingFlex` vertex shader in AssetVault) + 3D wing pronation!
 * - ZERO square particles: 180 custom GLSL circular starlight & iridescent scale-dust motes!
 * - True 3D Solid World Collision sliding + silky Pointer-Lock / drag steering!
 */
export class ButterflyHero {
  public readonly root = new THREE.Group();
  public readonly visualPivot = new THREE.Group();
  public readonly trailsGroup = new THREE.Group();

  private readonly skinGroups: Record<ButterflySkin, { group: THREE.Group; wingL: THREE.Group; wingR: THREE.Group } | null> = {
    celadon: null,
    indigo: null,
  };
  private activeSkin: ButterflySkin = 'celadon';

  // Shared GPU aeroelastic wing flexion uniforms updated every frame from wing angular velocity
  private readonly wingFlexUniforms = {
    uWingFlex: { value: 0 },
    uWingTime: { value: 0 },
  };

  // Exact Blender-verified outer forewing tip coordinates (minX = -0.175, maxX = +0.175, forewing at -Z)
  private readonly wingTipLocalL = new THREE.Vector3(-0.165, 0.004, -0.090);
  private readonly wingTipLocalR = new THREE.Vector3(0.165, 0.004, -0.090);
  private readonly ribbonL: WingtipRibbonTrail;
  private readonly ribbonR: WingtipRibbonTrail;

  // Dedicated 2-light jewel micro-rig following butterfly so crystal wings ALWAYS gleam!
  private readonly heroWarmLight: THREE.PointLight;
  private readonly heroRimLight: THREE.PointLight;

  // 180 Sparkling Circular GLSL Starlight & Gossamer Wing-Dust Motes (ZERO SQUARES!)
  private readonly dustCount = 180;
  private readonly dustPoints: THREE.Points;
  private readonly dustMat: THREE.ShaderMaterial;
  private readonly dustPos: Float32Array;
  private readonly dustVel: Float32Array;
  private readonly dustLife: Float32Array;
  private readonly dustMaxLife: Float32Array;
  private readonly dustSize: Float32Array;
  private readonly dustHue: Float32Array;
  private dustCursor = 0;

  // Kinematics
  public readonly position = new THREE.Vector3(0, 10.5, 34);
  public readonly velocity = new THREE.Vector3();
  public yaw = 0;
  public pitch = -0.04;
  private visualYaw = 0;
  private visualPitch = 0;
  private bankRoll = 0;

  // Biological Lepidoptera wingbeat state
  private flapCycle = 0; // 0..1 continuous cycle
  private prevFlapAngle = 0.25;
  private smoothedWingFlex = 0;
  private glideCycleTimer = 0;
  private glideBlend = 0; // 0 = active wingbeat, 1 = soaring V-dihedral glide
  private strokeLiftY = 0;

  private dewSurgeTimer = 0;
  private spawnPos = new THREE.Vector3(0, 10.5, 34);
  private spawnYaw = 0;

  // Camera
  public cinematicTitleOrbit = true;
  public scenicOrbitMode = false;
  private titleAngle = 0;
  private orbitAngle = 0;
  private currentFov = 54;
  private readonly camPos = new THREE.Vector3(0, 13.0, 43);
  private readonly camLook = new THREE.Vector3(0, 10.5, 10);

  private readonly tmpTipL = new THREE.Vector3();
  private readonly tmpTipR = new THREE.Vector3();

  constructor() {
    this.root.name = 'ButterflyHeroRoot';
    this.root.add(this.visualPivot);
    this.visualPivot.scale.setScalar(6.4);

    this.ribbonL = new WingtipRibbonTrail('#f5cc6c');
    this.ribbonR = new WingtipRibbonTrail('#72e2d8');
    this.trailsGroup.add(this.ribbonL.mesh, this.ribbonR.mesh);

    // Jewel lighting on butterfly so golden filigree & crystal facets sparkle in every realm!
    this.heroWarmLight = new THREE.PointLight('#ffe8b4', 10.5, 18, 1.4);
    this.heroWarmLight.position.set(0, 1.8, 1.4);
    this.heroRimLight = new THREE.PointLight('#86f2ea', 7.5, 14, 1.5);
    this.heroRimLight.position.set(0, 1.4, -1.6);
    this.root.add(this.heroWarmLight, this.heroRimLight);

    // Custom GLSL Circular Starlight Wing-Dust Pool (ZERO hard GL_POINTS squares!)
    this.dustPos = new Float32Array(this.dustCount * 3);
    this.dustVel = new Float32Array(this.dustCount * 3);
    this.dustLife = new Float32Array(this.dustCount);
    this.dustMaxLife = new Float32Array(this.dustCount);
    this.dustSize = new Float32Array(this.dustCount);
    this.dustHue = new Float32Array(this.dustCount);
    this.dustPos.fill(-999);
    this.dustMaxLife.fill(1.0);
    this.dustSize.fill(1.0);

    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(this.dustPos, 3));
    dGeo.setAttribute('aLife', new THREE.BufferAttribute(this.dustLife, 1));
    dGeo.setAttribute('aMaxLife', new THREE.BufferAttribute(this.dustMaxLife, 1));
    dGeo.setAttribute('aSize', new THREE.BufferAttribute(this.dustSize, 1));
    dGeo.setAttribute('aHue', new THREE.BufferAttribute(this.dustHue, 1));

    this.dustMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      },
      vertexShader: /* glsl */ `
        attribute float aLife;
        attribute float aMaxLife;
        attribute float aSize;
        attribute float aHue;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        varying float vHue;
        varying float vTwinkle;

        void main() {
          float life01 = clamp(aLife / max(0.01, aMaxLife), 0.0, 1.0);
          vAlpha = smoothstep(0.0, 0.25, life01) * smoothstep(1.0, 0.85, life01);
          vHue = aHue;
          vTwinkle = 0.7 + 0.3 * sin(uTime * 11.0 + aHue * 37.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(0.8, -mv.z);
          gl_PointSize = clamp((aSize * 68.0 * uPixelRatio * (0.45 + 0.55 * life01)) / dist, 0.0, 26.0);
          if (aLife <= 0.0) gl_PointSize = 0.0;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        varying float vAlpha;
        varying float vHue;
        varying float vTwinkle;

        void main() {
          if (vAlpha <= 0.005) discard;
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float core = exp(-r * r * 36.0);
          float halo = exp(-r * r * 8.5) * 0.45;
          float glint = (exp(-abs(c.x) * 32.0) * exp(-abs(c.y) * 6.5) + exp(-abs(c.y) * 32.0) * exp(-abs(c.x) * 6.5)) * 0.32;
          vec3 gold = vec3(1.0, 0.87, 0.54);
          vec3 jade = vec3(0.48, 0.96, 0.90);
          vec3 pearl = vec3(1.0, 0.98, 0.92);
          vec3 col = mix(gold, jade, smoothstep(0.35, 0.85, vHue));
          col = mix(col, pearl, clamp(core + glint, 0.0, 1.0));
          float a = clamp(core + halo + glint, 0.0, 1.0) * vAlpha * vTwinkle;
          gl_FragColor = vec4(col * 1.25, a);
        }
      `,
    });

    this.dustPoints = new THREE.Points(dGeo, this.dustMat);
    this.dustPoints.frustumCulled = false;
    this.trailsGroup.add(this.dustPoints);
  }

  public async loadModels(vault: AssetVault): Promise<void> {
    await Promise.all([
      this.buildSkin(vault, 'celadon', 'butterfly_celadon_body', 'butterfly_celadon_wing_l', 'butterfly_celadon_wing_r'),
      this.buildSkin(vault, 'indigo', 'butterfly_indigo_body', 'butterfly_indigo_wing_l', 'butterfly_indigo_wing_r'),
    ]);
    this.setSkin(this.activeSkin);
  }

  private async buildSkin(
    vault: AssetVault,
    skin: ButterflySkin,
    bodyName: string,
    wingLName: string,
    wingRName: string
  ): Promise<void> {
    const [body, wL, wR] = await Promise.all([
      vault.instantiateRawSpace(bodyName, 1.0, {
        butterflyPhysicalPreset: skin,
        doubleSided: false,
      }),
      vault.instantiateRawSpace(wingLName, 1.0, {
        butterflyPhysicalPreset: skin,
        wingFlexUniforms: this.wingFlexUniforms,
        doubleSided: true,
      }),
      vault.instantiateRawSpace(wingRName, 1.0, {
        butterflyPhysicalPreset: skin,
        wingFlexUniforms: this.wingFlexUniforms,
        doubleSided: true,
      }),
    ]);

    const group = new THREE.Group();
    group.name = `ButterflySkin_${skin}`;

    const wingLPivot = new THREE.Group();
    const wingRPivot = new THREE.Group();
    wingLPivot.rotation.order = 'ZYX';
    wingRPivot.rotation.order = 'ZYX';
    wingLPivot.add(wL);
    wingRPivot.add(wR);

    group.add(body, wingLPivot, wingRPivot);
    // Verified via Blender & GLB vertex audit: BOTH butterflies face strictly along -Z (forward)!
    group.rotation.y = 0;
    group.visible = false;

    this.visualPivot.add(group);
    this.skinGroups[skin] = { group, wingL: wingLPivot, wingR: wingRPivot };
  }

  public setSkin(skin: ButterflySkin): void {
    this.activeSkin = skin;
    (['celadon', 'indigo'] as ButterflySkin[]).forEach((k) => {
      const entry = this.skinGroups[k];
      if (entry) entry.group.visible = k === skin;
    });
  }

  public getSkin(): ButterflySkin {
    return this.activeSkin;
  }

  public toggleSkin(): ButterflySkin {
    const next: ButterflySkin = this.activeSkin === 'celadon' ? 'indigo' : 'celadon';
    this.setSkin(next);
    return next;
  }

  public triggerDewSurge(): void {
    this.dewSurgeTimer = 1.65;
  }

  public setSpawn(pos: THREE.Vector3, yawRad = 0): void {
    this.spawnPos.copy(pos);
    this.spawnYaw = yawRad;
    this.resetToSafePoint();
  }

  public resetToSafePoint(): void {
    this.position.copy(this.spawnPos);
    this.velocity.set(0, 0, 0);
    this.yaw = this.spawnYaw;
    this.visualYaw = this.spawnYaw;
    this.pitch = -0.04;
    this.visualPitch = -0.04;
    this.bankRoll = 0;
    this.scenicOrbitMode = false;
    this.strokeLiftY = 0;
    this.glideBlend = 0;
    this.root.position.copy(this.position);
    this.root.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    const back = new THREE.Vector3(Math.sin(this.yaw), 0, Math.cos(this.yaw));
    this.camPos.copy(this.position).addScaledVector(back, 9.2).add(new THREE.Vector3(0, 2.7, 0));
    this.camLook.copy(this.position).addScaledVector(back, -14).add(new THREE.Vector3(0, 0.8, 0));
    this.ribbonL.reset(this.position);
    this.ribbonR.reset(this.position);
    this.dustLife.fill(0);
  }

  public addLookDelta(dx: number, dy: number): void {
    this.yaw -= dx * 0.0024;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * 0.0020, -0.68, 0.64);
  }

  public getForwardVector(out = new THREE.Vector3()): THREE.Vector3 {
    out.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
    return out.normalize();
  }

  private emitWingDust(pos: THREE.Vector3, count: number): void {
    for (let i = 0; i < count; i++) {
      const idx = this.dustCursor;
      this.dustCursor = (this.dustCursor + 1) % this.dustCount;
      this.dustPos[idx * 3] = pos.x + (Math.random() - 0.5) * 0.36;
      this.dustPos[idx * 3 + 1] = pos.y + (Math.random() - 0.5) * 0.22;
      this.dustPos[idx * 3 + 2] = pos.z + (Math.random() - 0.5) * 0.36;
      this.dustVel[idx * 3] = (Math.random() - 0.5) * 0.95;
      this.dustVel[idx * 3 + 1] = -0.25 + Math.random() * 0.72;
      this.dustVel[idx * 3 + 2] = (Math.random() - 0.5) * 0.95;
      const life = 0.85 + Math.random() * 0.85;
      this.dustLife[idx] = life;
      this.dustMaxLife[idx] = life;
      this.dustSize[idx] = 0.65 + Math.random() * 0.95;
      this.dustHue[idx] = Math.random();
    }
  }

  /**
   * Evaluate authentic asymmetric Lepidoptera wingstroke curve for phase u in [0, 1):
   * - [0.00 .. 0.34]: Crisp elastic power downstroke (+1.0 -> -1.0) generating lift
   * - [0.34 .. 0.84]: Silky buoyant upstroke (-1.0 -> +1.0) with slow organic feathering
   * - [0.84 .. 1.00]: Weightless apex dihedral poise (+1.0)
   */
  private evaluateBiologicalStroke(u: number): { normalizedAngle: number; pronation: number; liftPulse: number } {
    if (u < 0.34) {
      const s = u / 0.34;
      // Snappy elastic ease-in-out cubic downstroke
      const e = s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2;
      return {
        normalizedAngle: 1.0 - 2.0 * e,
        pronation: -Math.sin(s * Math.PI) * 0.16,
        liftPulse: Math.sin(s * Math.PI),
      };
    }
    if (u < 0.84) {
      const s = (u - 0.34) / 0.5;
      // Gentle unhurried sine-eased upstroke
      const e = 0.5 - 0.5 * Math.cos(s * Math.PI);
      return {
        normalizedAngle: -1.0 + 2.0 * e,
        pronation: Math.sin(s * Math.PI) * 0.19,
        liftPulse: -Math.sin(s * Math.PI) * 0.35,
      };
    }
    // Brief weightless apex suspension before next wingbeat
    const s = (u - 0.84) / 0.16;
    return {
      normalizedAngle: 1.0 - Math.sin(s * Math.PI) * 0.04,
      pronation: 0.04 * (1 - s),
      liftPulse: -0.15 * (1 - s),
    };
  }

  public update(
    dt: number,
    time: number,
    input: FlightInputState,
    camera: THREE.PerspectiveCamera,
    resonance01: number,
    collisionWorld?: CollisionWorld,
    meditationCam?: {
      perchPos: THREE.Vector3;
      camTargetPos: THREE.Vector3;
      camLookAt: THREE.Vector3;
      snapCamera?: boolean;
      fov?: number;
    }
  ): { bumpedSolid: boolean } {
    const clampedDt = Math.min(dt, 0.05);
    this.dewSurgeTimer = Math.max(0, this.dewSurgeTimer - clampedDt);
    const surgeFactor = this.dewSurgeTimer > 0 ? 1.36 : 1.0;

    // Silky AAA third-person steering:
    const isMovingFwd = input.forward;
    if (input.left) this.yaw += (isMovingFwd ? 1.45 : 1.15) * clampedDt;
    if (input.right) this.yaw -= (isMovingFwd ? 1.45 : 1.15) * clampedDt;

    const fwd = this.getForwardVector(new THREE.Vector3());
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));

    // Diving builds silky momentum; leveling gently glides
    const diveBoost = input.forward && this.pitch < -0.1 ? 1.0 + Math.abs(this.pitch) * 0.52 : 1.0;
    const maxSpeed = (input.boost ? 28.5 : 16.0) * surgeFactor * diveBoost;
    const wish = new THREE.Vector3();

    if (input.forward) wish.add(fwd);
    if (input.backward) wish.addScaledVector(fwd, -0.58);
    if (input.left && !isMovingFwd) wish.addScaledVector(right, -0.75);
    if (input.right && !isMovingFwd) wish.addScaledVector(right, 0.75);
    if (input.up) wish.y += 0.92;
    if (input.down) wish.y -= 0.84;

    if (wish.lengthSq() > 0.001) {
      wish.normalize().multiplyScalar(maxSpeed);
      const response = input.boost ? 6.4 : 4.8;
      this.velocity.lerp(wish, Math.min(1, response * clampedDt));
    } else {
      this.velocity.multiplyScalar(Math.exp(-3.4 * clampedDt));
    }

    this.position.addScaledVector(this.velocity, clampedDt);

    // Soft world boundaries + buoyant mirror water floor
    this.position.y = THREE.MathUtils.clamp(this.position.y, 2.2, 92.0);
    const radialDist = Math.hypot(this.position.x, this.position.z + 30);
    if (radialDist > 185) {
      const pull = 185 / radialDist;
      this.position.x *= pull;
      this.position.z = -30 + (this.position.z + 30) * pull;
    }

    // REAL 3D SOLID WORLD COLLISION RESOLUTION
    let bumpedSolid = false;
    if (collisionWorld) {
      const hitRes = collisionWorld.resolve(this.position, this.velocity, 1.45);
      if (hitRes.hit && hitRes.impactSpeed > 2.2) {
        bumpedSolid = true;
        this.emitWingDust(this.position, 8);
      }
    }

    // Smooth visual body alignment
    const speed = this.velocity.length();
    const speedNorm = THREE.MathUtils.clamp(speed / 24.0, 0, 1);

    let dyaw = this.yaw - this.visualYaw;
    while (dyaw > Math.PI) dyaw -= Math.PI * 2;
    while (dyaw < -Math.PI) dyaw += Math.PI * 2;
    this.visualYaw += dyaw * Math.min(1, clampedDt * 9.5);

    // Natural flap-then-soar gliding cadence when cruising calmly!
    const canGlide =
      speed > 6.5 &&
      !input.up &&
      !input.boost &&
      resonance01 < 0.05 &&
      this.pitch <= 0.08 &&
      Math.abs(dyaw) < 0.22;
    this.glideCycleTimer = (this.glideCycleTimer + clampedDt) % 4.4;
    const wantsGlide = canGlide && (this.pitch < -0.14 || this.glideCycleTimer > 2.65);
    this.glideBlend = THREE.MathUtils.lerp(this.glideBlend, wantsGlide ? 1.0 : 0.0, Math.min(1, clampedDt * 4.2));

    // Biological wingbeat frequency (Hz — calm poetic 1.85 Hz hover up to vigorous 4.1 Hz boost/climb!)
    const climbingBonus = input.up || this.pitch > 0.12 ? 0.72 : 0;
    const flapHz = 1.85 + speedNorm * 0.95 + climbingBonus + (input.boost ? 1.05 : 0) + resonance01 * 1.15;
    this.flapCycle = (this.flapCycle + clampedDt * flapHz * (1.0 - this.glideBlend * 0.72)) % 1.0;

    const stroke = this.evaluateBiologicalStroke(this.flapCycle);
    // Asymmetric real dihedral range: wings rise high (+58 deg) and press cleanly down (-33 deg)
    const activeFlapAngle = THREE.MathUtils.lerp(-0.56, 0.98, (stroke.normalizedAngle + 1.0) * 0.5);
    // Serene V-dihedral soar angle with delicate high-altitude air current sway
    const glideAngle = 0.28 + Math.sin(time * 2.8) * 0.055;
    const flapAngle = THREE.MathUtils.lerp(activeFlapAngle, glideAngle, this.glideBlend);

    // Compute real wing angular velocity to drive GPU aeroelastic silk wingtip flexion!
    const wingVel = (flapAngle - this.prevFlapAngle) / Math.max(0.008, clampedDt);
    this.prevFlapAngle = flapAngle;
    // Downstroke (wingVel < 0) pushes air downward -> outer wingtip bends smoothly UP (+flex)!
    const targetFlex = THREE.MathUtils.clamp(-wingVel * 0.14, -1.0, 1.15);
    this.smoothedWingFlex = THREE.MathUtils.lerp(this.smoothedWingFlex, targetFlex, Math.min(1, clampedDt * 14.0));
    this.wingFlexUniforms.uWingFlex.value = this.smoothedWingFlex;
    this.wingFlexUniforms.uWingTime.value = time;

    // Counter-phase thorax lift impulse & subtle pitch bob from real wingbeat aerodynamics!
    const targetLift = stroke.liftPulse * (0.14 + speedNorm * 0.05) * (1.0 - this.glideBlend * 0.8);
    this.strokeLiftY = THREE.MathUtils.lerp(this.strokeLiftY, targetLift, Math.min(1, clampedDt * 9.0));
    const strokePitchBob = stroke.liftPulse * 0.062 * (1.0 - this.glideBlend * 0.85);

    const targetVisualPitch =
      this.pitch * 0.62 + (input.up ? 0.16 : 0) - (input.down ? 0.16 : 0) + strokePitchBob;
    this.visualPitch = THREE.MathUtils.lerp(this.visualPitch, targetVisualPitch, Math.min(1, clampedDt * 7.5));

    const targetBank = THREE.MathUtils.clamp(
      dyaw * 1.45 + (input.left ? 0.28 : 0) + (input.right ? -0.28 : 0),
      -0.54,
      0.54
    );
    this.bankRoll = THREE.MathUtils.lerp(this.bankRoll, targetBank, Math.min(1, clampedDt * 7.5));

    const hoverFloat = Math.sin(time * 1.9) * 0.10 * (1 - speedNorm * 0.6);
    this.root.position.set(this.position.x, this.position.y + hoverFloat + this.strokeLiftY, this.position.z);
    this.root.rotation.order = 'YXZ';
    this.root.rotation.y = this.visualYaw;
    this.root.rotation.x = this.visualPitch;
    this.root.rotation.z = this.bankRoll;

    // Apply 3D biological wing rotation: Z = dihedral flap, X = pronation feathering, Y = delicate sweep!
    const wingPronation = stroke.pronation * (1.0 - this.glideBlend * 0.85);
    const wingSweep = (0.06 - flapAngle * 0.07) * (1.0 - this.glideBlend * 0.5);

    const active = this.skinGroups[this.activeSkin];
    if (active) {
      active.wingL.rotation.set(wingPronation, wingSweep, -flapAngle);
      active.wingR.rotation.set(wingPronation, -wingSweep, flapAngle);
      active.wingL.updateWorldMatrix(true, false);
      active.wingR.updateWorldMatrix(true, false);
      this.tmpTipL.copy(this.wingTipLocalL).applyMatrix4(active.wingL.matrixWorld);
      this.tmpTipR.copy(this.wingTipLocalR).applyMatrix4(active.wingR.matrixWorld);

      const trailPower = 0.52 + speedNorm * 0.55 + resonance01 * 0.78;
      this.ribbonL.push(this.tmpTipL, time, trailPower);
      this.ribbonR.push(this.tmpTipR, time, trailPower);

      // Shed silky circular starlight motes during wingbeats, flight & resonance
      if ((speed > 2.2 || input.boost || resonance01 > 0.05 || stroke.liftPulse > 0.65) && Math.random() < 0.72) {
        this.emitWingDust(Math.random() < 0.5 ? this.tmpTipL : this.tmpTipR, input.boost ? 2 : 1);
      }
    }

    // Update silky circular GLSL starlight wing-dust motes
    this.dustMat.uniforms.uTime.value = time;
    for (let i = 0; i < this.dustCount; i++) {
      if (this.dustLife[i] > 0) {
        this.dustLife[i] = Math.max(0, this.dustLife[i] - clampedDt);
        this.dustPos[i * 3] += this.dustVel[i * 3] * clampedDt;
        this.dustPos[i * 3 + 1] += this.dustVel[i * 3 + 1] * clampedDt;
        this.dustPos[i * 3 + 2] += this.dustVel[i * 3 + 2] * clampedDt;
      } else {
        this.dustPos[i * 3 + 1] = -999;
      }
    }
    (this.dustPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.dustPoints.geometry.attributes.aLife as THREE.BufferAttribute).needsUpdate = true;
    (this.dustPoints.geometry.attributes.aMaxLife as THREE.BufferAttribute).needsUpdate = true;
    (this.dustPoints.geometry.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;
    (this.dustPoints.geometry.attributes.aHue as THREE.BufferAttribute).needsUpdate = true;

    this.heroWarmLight.intensity = 10.0 + resonance01 * 12.0 + (input.boost ? 4.5 : 0);

    // Dynamic sprint FOV swell
    const targetFov = meditationCam?.fov ?? (input.boost && speed > 8 ? 62 : 54 + speedNorm * 3.0);
    this.currentFov = meditationCam?.snapCamera
      ? targetFov
      : THREE.MathUtils.lerp(this.currentFov, targetFov, Math.min(1, clampedDt * 4.5));
    if (Math.abs(camera.fov - this.currentFov) > 0.05) {
      camera.fov = this.currentFov;
      camera.updateProjectionMatrix();
    }

    // Smooth camera chase, Black-Myth Meditation Vista / Cutscene Fixed-Camera Movie Rig, serene title framing, or P scenic orbit
    if (meditationCam) {
      // Gently glide butterfly to hover/dance gracefully inside the framed cinema shot
      this.position.lerp(meditationCam.perchPos, Math.min(1, clampedDt * 3.2));
      this.velocity.multiplyScalar(0.8);
      const lookDir = meditationCam.camLookAt.clone().sub(this.position);
      const targetMedYaw = Math.atan2(-lookDir.x, -lookDir.z);
      let dMedYaw = targetMedYaw - this.yaw;
      while (dMedYaw > Math.PI) dMedYaw -= Math.PI * 2;
      while (dMedYaw < -Math.PI) dMedYaw += Math.PI * 2;
      this.yaw += dMedYaw * Math.min(1, clampedDt * 3.5);
      if (meditationCam.snapCamera) {
        this.camPos.copy(meditationCam.camTargetPos);
        this.camLook.copy(meditationCam.camLookAt);
      } else {
        this.camPos.lerp(meditationCam.camTargetPos, Math.min(1, clampedDt * 2.8));
        this.camLook.lerp(meditationCam.camLookAt, Math.min(1, clampedDt * 3.4));
      }
    } else if (this.cinematicTitleOrbit) {
      this.titleAngle += clampedDt * 0.2;
      const desiredCam = new THREE.Vector3(
        this.position.x + Math.sin(this.titleAngle) * 3.4,
        this.position.y + 2.7 + Math.sin(this.titleAngle * 0.7) * 0.55,
        this.position.z + 9.2
      );
      const desiredLook = new THREE.Vector3(
        this.position.x + 2.0,
        this.position.y + 1.6,
        this.position.z - 42
      );
      this.camPos.lerp(desiredCam, Math.min(1, clampedDt * 2.5));
      this.camLook.lerp(desiredLook, Math.min(1, clampedDt * 2.8));
    } else if (this.scenicOrbitMode) {
      this.orbitAngle += clampedDt * 0.34;
      const dist = 10.5;
      const desiredCam = new THREE.Vector3(
        this.position.x + Math.sin(this.orbitAngle) * dist,
        this.position.y + 3.2 + Math.sin(this.orbitAngle * 0.5) * 1.1,
        this.position.z + Math.cos(this.orbitAngle) * dist
      );
      this.camPos.lerp(desiredCam, Math.min(1, clampedDt * 3.8));
      this.camLook.lerp(this.position, Math.min(1, clampedDt * 4.8));
    } else {
      const camDist = 8.4 + speedNorm * 2.2;
      const backX = Math.sin(this.yaw);
      const backZ = Math.cos(this.yaw);
      const desiredCam = new THREE.Vector3(
        this.position.x + backX * camDist,
        Math.max(2.6, this.position.y + 2.4 - this.pitch * 3.2),
        this.position.z + backZ * camDist
      );
      const desiredLook = new THREE.Vector3(
        this.position.x - backX * 20.0,
        this.position.y + 1.1 + this.pitch * 13.0,
        this.position.z - backZ * 20.0
      );
      this.camPos.lerp(desiredCam, Math.min(1, clampedDt * 6.5));
      this.camLook.lerp(desiredLook, Math.min(1, clampedDt * 8.2));
    }

    camera.position.copy(this.camPos);
    camera.lookAt(this.camLook);
    return { bumpedSolid };
  }

  public dispose(): void {
    this.ribbonL.dispose();
    this.ribbonR.dispose();
    this.dustPoints.geometry.dispose();
    this.dustMat.dispose();
    AssetVault.disposeSubtree(this.root);
  }
}
