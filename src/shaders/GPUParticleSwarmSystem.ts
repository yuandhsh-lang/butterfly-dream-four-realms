import * as THREE from 'three';
import { RealmId } from '../types';
import { AssetVault } from '../core/AssetVault';

/**
 * High-Performance GPU Atmospheric Particle Field (15k-36k points in 1 DrawCall)
 * + Real Optimized Lux3D Spirit Koi InstancedMesh with Vertex-Shader S-Curve Tail Swimming
 *   and Luminous Translucent Chinese Mineral Fresnel Shading (NO white plaster clumps!)
 */
export class GPUParticleSwarmSystem {
  public readonly group = new THREE.Group();
  private readonly particleMat: THREE.ShaderMaterial;
  private readonly particlePoints: THREE.Points;
  private koiMesh: THREE.InstancedMesh | null = null;
  private koiMat: THREE.ShaderMaterial | null = null;
  private readonly koiSeeds: Array<{
    radius: number;
    yBase: number;
    speed: number;
    phase: number;
    scale: number;
    dir: number;
    center: THREE.Vector3;
    isYang: boolean;
  }> = [];
  private readonly dummy = new THREE.Object3D();

  constructor(realm: RealmId, particleCount: number) {
    this.group.name = `GPUParticleSwarm_${realm}`;

    const palettes: Record<RealmId, [string, string, string]> = {
      starsea: ['#f5d388', '#78d8d6', '#b8c4ff'],
      inkcloud: ['#e8c678', '#4fa394', '#2c363a'],
      crystal: ['#8de6e0', '#d8a6ff', '#f7d594'],
      taiji: ['#f8e0a0', '#6da2ff', '#ffffff'],
    };
    const pal = palettes[realm];
    const modeIdx = realm === 'starsea' ? 0 : realm === 'inkcloud' ? 1 : realm === 'crystal' ? 2 : 3;

    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const seeds = new Float32Array(particleCount * 4); // speed, size, phase, orbitRadius

    const cA = new THREE.Color(pal[0]);
    const cB = new THREE.Color(pal[1]);
    const cC = new THREE.Color(pal[2]);
    const tmpC = new THREE.Color();

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      const i4 = i * 4;
      const angle = Math.random() * Math.PI * 2;
      const rad = 6 + Math.pow(Math.random(), 0.72) * 140;
      const y = 1.5 + Math.random() * 78;

      positions[i3] = Math.cos(angle) * rad;
      positions[i3 + 1] = y;
      positions[i3 + 2] = Math.sin(angle) * rad - 36;

      const pick = Math.random();
      if (pick < 0.45) tmpC.copy(cA);
      else if (pick < 0.8) tmpC.copy(cB);
      else tmpC.copy(cC);

      colors[i3] = tmpC.r;
      colors[i3 + 1] = tmpC.g;
      colors[i3 + 2] = tmpC.b;

      seeds[i4] = 0.25 + Math.random() * 0.85;
      seeds[i4 + 1] = 1.6 + Math.pow(Math.random(), 2.0) * 6.5;
      seeds[i4 + 2] = Math.random() * Math.PI * 2;
      seeds[i4 + 3] = rad;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));

    this.particleMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: {
        uTime: { value: 0 },
        uMode: { value: modeIdx },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 1.5) },
      },
      vertexShader: /* glsl */ `
        attribute vec4 aSeed;
        varying vec3 vColor;
        varying float vAlpha;
        uniform float uTime;
        uniform float uMode;
        uniform float uPixelRatio;

        void main() {
          vColor = color;
          vec3 p = position;
          float speed = aSeed.x;
          float sz = aSeed.y;
          float ph = aSeed.z;

          if (uMode < 0.5) {
            // StarSea: graceful rising & gently swirling golden stardust
            p.y = mod(p.y + uTime * speed * 1.4, 82.0) + 1.0;
            p.x += sin(uTime * 0.35 * speed + ph) * 3.5;
            p.z += cos(uTime * 0.28 * speed + ph) * 3.5;
          } else if (uMode < 1.5) {
            // InkCloud: sweeping calligraphic wind wisps drifting across valley
            p.x += sin(uTime * 0.24 * speed + ph) * 9.0;
            p.y += sin(uTime * 0.5 * speed + ph * 1.7) * 2.8;
            p.z += cos(uTime * 0.2 * speed + ph) * 5.0;
          } else if (uMode < 2.5) {
            // CrystalMirage: gentle upward spiral of prism blossom motes
            float ang = uTime * 0.14 * speed + ph;
            p.x += cos(ang) * 4.2;
            p.z += sin(ang) * 4.2;
            p.y = mod(p.y + uTime * speed * 0.9, 76.0) + 1.5;
          } else {
            // Taiji: dual counter-rotating cosmic Yin-Yang vortex around (0, y, -46)
            vec2 rel = p.xz - vec2(0.0, -46.0);
            float dirSign = mod(floor(ph * 10.0), 2.0) > 0.5 ? 1.0 : -1.0;
            float a = uTime * 0.16 * speed * dirSign;
            float ca = cos(a);
            float sa = sin(a);
            p.xz = vec2(0.0, -46.0) + vec2(rel.x * ca - rel.y * sa, rel.x * sa + rel.y * ca);
            p.y += sin(uTime * 0.65 * speed + ph) * 2.2;
          }

          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.0, -mv.z);
          gl_PointSize = clamp((sz * 58.0 * uPixelRatio) / dist, 1.2, 22.0);
          float twinkle = 0.55 + 0.45 * sin(uTime * (2.0 + speed * 2.5) + ph * 5.0);
          vAlpha = twinkle * smoothstep(260.0, 28.0, dist) * smoothstep(1.5, 6.0, dist);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        varying vec3 vColor;
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          // Crisp starlight core + silk-soft halo
          float core = exp(-r * r * 26.0);
          float halo = smoothstep(0.5, 0.05, r) * 0.42;
          gl_FragColor = vec4(vColor * (0.85 + core * 0.8), (core + halo) * vAlpha * 0.85);
        }
      `,
    });

    this.particlePoints = new THREE.Points(geo, this.particleMat);
    this.particlePoints.frustumCulled = false;
    this.group.add(this.particlePoints);
  }

  /**
   * Load the real optimized Lux3D `spirit_koi.glb` and spawn a school of graceful,
   * translucent luminous koi with vertex-shader S-curve swimming motion.
   */
  public async attachLuminousKoiSchool(
    vault: AssetVault,
    realm: RealmId,
    count: number,
    center: THREE.Vector3
  ): Promise<void> {
    const { geometry } = await vault.extractInstancedSource('spirit_koi', 1.85);

    const colorPairs: Record<RealmId, [string, string]> = {
      starsea: ['#f2b84b', '#56d1cb'],
      inkcloud: ['#e6b85c', '#3d8f82'],
      crystal: ['#f2a7d8', '#6fe0dc'],
      taiji: ['#f7e3a6', '#5c93f5'],
    };
    const [colA, colB] = colorPairs[realm];

    this.koiMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(colA) },
        uColorB: { value: new THREE.Color(colB) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        varying float vBodyT;
        varying float vInstanceHash;

        void main() {
          vec3 p = position;
          // Instance hash derived from translation column of instanceMatrix
          float h = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
          vInstanceHash = h;
          // Graceful S-curve body & tail undulation in local space
          float sway = sin(uTime * 4.8 + h * 18.0 + p.z * 3.6) * 0.22 * smoothstep(-0.3, 0.9, p.z + 0.3);
          p.x += sway;
          vBodyT = clamp(p.y * 0.55, 0.0, 1.0);

          vec4 worldPos = modelMatrix * instanceMatrix * vec4(p, 1.0);
          vec4 mv = viewMatrix * worldPos;
          vViewPos = -mv.xyz;
          vNormalV = normalize(normalMatrix * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec3 vNormalV;
        varying vec3 vViewPos;
        varying float vBodyT;
        varying float vInstanceHash;

        void main() {
          vec3 N = normalize(vNormalV);
          vec3 V = normalize(vViewPos);
          float fres = pow(1.0 - abs(dot(N, V)), 1.9);
          vec3 baseCol = mix(uColorA, uColorB, step(0.5, vInstanceHash));
          vec3 col = mix(baseCol * 0.45, baseCol * 1.45, fres) + vec3(0.98, 0.92, 0.78) * pow(fres, 3.0) * 0.55;
          float alpha = clamp(0.24 + fres * 0.62, 0.0, 0.85);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    const mesh = new THREE.InstancedMesh(geometry, this.koiMat, count);
    mesh.name = 'LuminousSpiritKoiSchool';
    mesh.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      const isYang = i % 2 === 0;
      const radius = 14 + (i % 9) * 4.2 + Math.random() * 4.0;
      this.koiSeeds.push({
        radius,
        yBase: 2.2 + (i % 7) * 2.8 + Math.random() * 2.5,
        speed: 0.24 + (i % 5) * 0.06,
        phase: (i / count) * Math.PI * 2,
        scale: 0.85 + (i % 5) * 0.16,
        dir: realm === 'taiji' ? (isYang ? 1 : -1) : i % 3 === 0 ? -1 : 1,
        center: center.clone(),
        isYang,
      });
    }

    this.koiMesh = mesh;
    this.group.add(mesh);
    this.updateKoi(0);
  }

  private updateKoi(time: number): void {
    if (!this.koiMesh || !this.koiMat) return;
    this.koiMat.uniforms.uTime.value = time;

    for (let i = 0; i < this.koiSeeds.length; i++) {
      const k = this.koiSeeds[i];
      const ang = k.phase + time * k.speed * k.dir;
      const rWave = k.radius + Math.sin(ang * 2.0 + k.phase) * 3.5;
      const x = k.center.x + Math.cos(ang) * rWave;
      const z = k.center.z + Math.sin(ang) * rWave;
      const y = k.yBase + Math.sin(ang * 3.0 + k.phase) * 2.2;

      const nextAng = ang + 0.05 * k.dir;
      const nx = k.center.x + Math.cos(nextAng) * (k.radius + Math.sin(nextAng * 2.0 + k.phase) * 3.5);
      const nz = k.center.z + Math.sin(nextAng) * (k.radius + Math.sin(nextAng * 2.0 + k.phase) * 3.5);
      const ny = k.yBase + Math.sin(nextAng * 3.0 + k.phase) * 2.2;

      this.dummy.position.set(x, y, z);
      this.dummy.scale.setScalar(k.scale);
      this.dummy.lookAt(nx, ny, nz);
      this.dummy.updateMatrix();
      this.koiMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.koiMesh.instanceMatrix.needsUpdate = true;
  }

  public update(time: number): void {
    this.particleMat.uniforms.uTime.value = time;
    this.updateKoi(time);
  }

  public dispose(): void {
    this.particlePoints.geometry.dispose();
    this.particleMat.dispose();
    if (this.koiMesh) {
      this.koiMesh.geometry.dispose();
      this.koiMat?.dispose();
    }
  }
}
