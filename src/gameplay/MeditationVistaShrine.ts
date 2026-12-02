import * as THREE from 'three';
import { AssetVault } from '../core/AssetVault';
import { MeditationVistaSpec } from '../story/MainQuestData';

/**
 * 《黑神话：悟空》式「灵莲静思观景台」(Scenic Meditation Vista Shrine)
 * - Uses our real 2K sculpted `crystal_lotus` floating cushion + gentle rising circular sandalwood incense smoke
 *   + serene golden-jade concentric ripple aura
 * - Entering Meditation (`G` key) triggers an 8.5s hand-choreographed cinematic crane-out vista camera,
 *   summons the realm's Mythical Kunpeng / Peng-Phoenix across the background sky, and displays poetic inner reflection!
 */
export class MeditationVistaShrine {
  public readonly spec: MeditationVistaSpec;
  public readonly group = new THREE.Group();
  public completed = false;

  private readonly haloMat: THREE.ShaderMaterial;
  private readonly smokeMat: THREE.ShaderMaterial;
  private readonly smokePoints: THREE.Points;
  private readonly shrineLight: THREE.PointLight;
  private lotusMesh: THREE.Group | null = null;

  constructor(spec: MeditationVistaSpec) {
    this.spec = spec;
    this.group.name = `MeditationShrine_${spec.id}`;
    this.group.position.copy(spec.shrinePos);

    // 1. Soft Concentric Golden-Jade Meditation Aura Disc (GLSL circular fade, zero hard edges)
    this.haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uDone: { value: 0 },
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
        uniform float uDone;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ring1 = exp(-pow((r - 0.72) * 14.0, 2.0));
          float ring2 = exp(-pow((r - fract(uTime * 0.28)) * 12.0, 2.0)) * (1.0 - r);
          float core = exp(-r * r * 5.0) * 0.42;
          vec3 colGold = vec3(0.98, 0.84, 0.50);
          vec3 colJade = vec3(0.46, 0.92, 0.84);
          vec3 col = mix(colGold, colJade, uDone * 0.6 + ring2 * 0.35);
          float alpha = clamp((ring1 * 0.75 + ring2 * 0.5 + core) * smoothstep(1.0, 0.78, r), 0.0, 1.0);
          gl_FragColor = vec4(col * 1.25, alpha * 0.82);
        }
      `,
    });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), this.haloMat);
    disc.rotation.x = -Math.PI * 0.5;
    disc.position.y = -0.35;
    this.group.add(disc);

    // 2. Rising Circular Sandalwood Incense & Starlight Mist (ZERO squares!)
    const sCount = 44;
    const sPos = new Float32Array(sCount * 3);
    const sSeed = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const rad = 0.5 + Math.random() * 2.8;
      sPos[i * 3] = Math.cos(a) * rad;
      sPos[i * 3 + 1] = Math.random() * 14.0;
      sPos[i * 3 + 2] = Math.sin(a) * rad;
      sSeed[i * 3] = 0.45 + Math.random() * 0.65;
      sSeed[i * 3 + 1] = a;
      sSeed[i * 3 + 2] = 0.7 + Math.random() * 0.9;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
    sGeo.setAttribute('aSeed', new THREE.BufferAttribute(sSeed, 3));

    this.smokeMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aSeed;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vAlpha;
        void main() {
          float y = mod(position.y + uTime * aSeed.x * 1.6, 15.0);
          float y01 = y / 15.0;
          vec3 p = vec3(
            position.x * (1.0 - y01 * 0.35) + sin(uTime * 0.9 + aSeed.y + y * 0.4) * 0.55,
            y - 0.5,
            position.z * (1.0 - y01 * 0.35) + cos(uTime * 0.8 + aSeed.y + y * 0.4) * 0.55
          );
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.0, -mv.z);
          gl_PointSize = clamp((aSeed.z * 115.0 * uPixelRatio) / dist, 1.8, 28.0);
          vAlpha = smoothstep(0.0, 0.16, y01) * smoothstep(1.0, 0.42, y01) * smoothstep(160.0, 14.0, dist);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float core = exp(-r * r * 20.0);
          float halo = exp(-r * r * 5.5) * 0.45;
          vec3 col = mix(vec3(0.98, 0.84, 0.52), vec3(0.66, 0.96, 0.90), r * 1.4);
          gl_FragColor = vec4(col * 1.2, clamp(core + halo, 0.0, 1.0) * vAlpha * 0.72);
        }
      `,
    });
    this.smokePoints = new THREE.Points(sGeo, this.smokeMat);
    this.group.add(this.smokePoints);

    this.shrineLight = new THREE.PointLight('#ffdf9c', 26, 32, 1.5);
    this.shrineLight.position.set(0, 2.2, 0);
    this.group.add(this.shrineLight);
  }

  public async build(vault: AssetVault): Promise<void> {
    const columnHeight = Math.max(2.0, this.spec.shrinePos.y - 0.6);
    const [lotus, supportColumn, waterBase] = await Promise.all([
      vault.instantiate('crystal_lotus', 2.6, {
        emissiveHex: 0xd9a441,
        emissiveIntensity: 0.44,
        roughnessScale: 0.55,
        metalnessAdd: 0.2,
      }),
      // Grounded sculpted jade stone observatory column rising cleanly from y = -0.5 up to the lotus cushion (ZERO floating!)
      vault.instantiate('dragon_pillar', columnHeight, {
        emissiveHex: 0x342a18,
        emissiveIntensity: 0.26,
        roughnessScale: 0.72,
      }),
      vault.instantiate('crystal_lotus', 3.6, {
        emissiveHex: 0x2f5e5a,
        emissiveIntensity: 0.34,
      }),
    ]);
    this.lotusMesh = lotus;
    this.lotusMesh.position.y = -1.1;
    supportColumn.position.y = -this.spec.shrinePos.y - 0.45;
    waterBase.position.y = -this.spec.shrinePos.y - 0.35;
    waterBase.scale.set(1.5, 0.85, 1.5);
    this.group.add(this.lotusMesh, supportColumn, waterBase);
  }

  public isPlayerNear(playerPos: THREE.Vector3): boolean {
    return playerPos.distanceTo(this.spec.shrinePos) <= 12.5;
  }

  public markCompleted(): void {
    this.completed = true;
    this.haloMat.uniforms.uDone.value = 1.0;
  }

  public update(time: number): void {
    this.haloMat.uniforms.uTime.value = time;
    this.smokeMat.uniforms.uTime.value = time;
    if (this.lotusMesh) {
      this.lotusMesh.position.y = -1.2 + Math.sin(time * 1.6) * 0.18;
      this.lotusMesh.rotation.y = time * 0.22;
    }
  }

  public dispose(): void {
    this.haloMat.dispose();
    this.smokePoints.geometry.dispose();
    this.smokeMat.dispose();
    AssetVault.disposeSubtree(this.group);
  }
}
