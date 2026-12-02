import * as THREE from 'three';
import { CulturalNodeSpec } from '../types';

/**
 * Interactive Chinese Cultural Story Shrine (诗碑 / 灯阵 / 凤鸣 / 八卦灵枢)
 * Upgraded to pure ethereal GLSL shaders — ZERO low-poly octahedrons & ZERO flat basic rings:
 * - Soft luminous Fresnel Spirit Pearl core
 * - Concentric silk-gold flowing aura rings
 * - 32 orbiting circular starlight motes
 * - Soft radial ink-gold shockwave ripple upon discovery
 */
export class CulturalNodeBeacon {
  public readonly spec: CulturalNodeSpec;
  public readonly group = new THREE.Group();
  public triggered = false;

  private readonly outerRing: THREE.Mesh;
  private readonly outerMat: THREE.ShaderMaterial;
  private readonly innerRing: THREE.Mesh;
  private readonly innerMat: THREE.ShaderMaterial;
  private readonly spire: THREE.Mesh;
  private readonly spireMat: THREE.ShaderMaterial;
  private readonly corePearl: THREE.Mesh;
  private readonly coreMat: THREE.ShaderMaterial;
  private readonly orbitMotes: THREE.Points;
  private readonly motesMat: THREE.ShaderMaterial;
  private shockwaveProgress = 0;
  private readonly shockwaveDisc: THREE.Mesh;
  private readonly shockMat: THREE.ShaderMaterial;

  constructor(spec: CulturalNodeSpec, accentHex: string) {
    this.spec = spec;
    this.group.position.copy(spec.position);
    this.group.name = `CulturalBeacon_${spec.id}`;

    const accent = new THREE.Color(accentHex);

    const makeAuraRingMat = (col: THREE.Color, speedMul: number) =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uColor: { value: col.clone() },
          uTime: { value: 0 },
          uSpeed: { value: speedMul },
          uLit: { value: 0 },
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
          uniform vec3 uColor;
          uniform float uTime;
          uniform float uSpeed;
          uniform float uLit;
          varying vec2 vUv;
          varying vec3 vNormV;
          varying vec3 vViewP;
          void main() {
            float wave = 0.55 + 0.45 * sin(vUv.x * 18.8495 - uTime * uSpeed);
            float pulse = 0.75 + 0.25 * sin(uTime * 2.2);
            float softEdge = pow(abs(dot(normalize(vNormV), normalize(vViewP))), 0.65);
            vec3 col = mix(uColor, vec3(0.55, 0.95, 0.88), uLit * 0.65);
            gl_FragColor = vec4(col * (1.15 + wave * 0.45), softEdge * wave * pulse * 0.72);
          }
        `,
      });

    // 1. Concentric Flowing Silk-Gold Aura Rings
    this.outerMat = makeAuraRingMat(accent, 2.2);
    this.outerRing = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.085, 14, 64), this.outerMat);
    this.outerRing.rotation.x = Math.PI * 0.5;
    this.group.add(this.outerRing);

    this.innerMat = makeAuraRingMat(new THREE.Color('#fae2a4'), -3.1);
    this.innerRing = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.065, 12, 48), this.innerMat);
    this.group.add(this.innerRing);

    // 2. Luminous Fresnel Spirit Pearl Core (replaces low-poly OctahedronGeometry!)
    this.coreMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#fff1cc') },
        uRimColor: { value: accent.clone() },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormV;
        varying vec3 vViewP;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewP = -mv.xyz;
          vNormV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColor;
        uniform vec3 uRimColor;
        uniform float uTime;
        varying vec3 vNormV;
        varying vec3 vViewP;
        void main() {
          float ndv = clamp(abs(dot(normalize(vNormV), normalize(vViewP))), 0.0, 1.0);
          float core = pow(ndv, 1.8);
          float rim = pow(1.0 - ndv, 2.2);
          float breathe = 0.88 + 0.12 * sin(uTime * 3.0);
          vec3 col = mix(uRimColor * 1.4, uColor * 1.5, core);
          gl_FragColor = vec4(col * breathe, clamp(core * 0.92 + rim * 0.65, 0.0, 1.0));
        }
      `,
    });
    this.corePearl = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 18), this.coreMat);
    this.group.add(this.corePearl);

    // 3. Soft Ethereal Vertical Light Mist Spire (Fresnel silhouette-faded!)
    this.spireMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: accent.clone() },
        uActive: { value: 1.0 },
        uTime: { value: 0 },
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
        varying vec2 vUv;
        varying vec3 vNormV;
        varying vec3 vViewP;
        uniform vec3 uColor;
        uniform float uActive;
        uniform float uTime;
        void main() {
          float vertFade = sin(vUv.y * 3.14159) * (1.0 - vUv.y * 0.65);
          // Soft cylindrical silhouette fade so there are ZERO hard vertical edges!
          float edgeSoft = pow(abs(dot(normalize(vNormV), normalize(vViewP))), 1.75);
          float rise = 0.78 + 0.22 * sin(vUv.y * 14.0 - uTime * 2.4);
          gl_FragColor = vec4(uColor * 1.2 * rise, vertFade * edgeSoft * 0.28 * uActive);
        }
      `,
    });
    this.spire = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 1.85, 24, 24, 1, true), this.spireMat);
    this.spire.position.y = 8.0;
    this.group.add(this.spire);

    // 4. 32 Orbiting Circular Starlight Motes (1 DrawCall, pure circular GLSL shader!)
    const mCount = 32;
    const mPos = new Float32Array(mCount * 3);
    const mSeed = new Float32Array(mCount * 3);
    for (let i = 0; i < mCount; i++) {
      const a = (i / mCount) * Math.PI * 2;
      const r = 1.8 + (i % 5) * 0.55;
      mPos[i * 3] = Math.cos(a) * r;
      mPos[i * 3 + 1] = ((i % 7) - 3) * 0.7;
      mPos[i * 3 + 2] = Math.sin(a) * r;
      mSeed[i * 3] = a;
      mSeed[i * 3 + 1] = r;
      mSeed[i * 3 + 2] = 0.5 + (i % 4) * 0.25;
    }
    const mGeo = new THREE.BufferGeometry();
    mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
    mGeo.setAttribute('aSeed', new THREE.BufferAttribute(mSeed, 3));
    this.motesMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: accent.clone() },
      },
      vertexShader: /* glsl */ `
        attribute vec3 aSeed;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          float ang = aSeed.x + uTime * (0.45 + aSeed.z * 0.35);
          float r = aSeed.y;
          vec3 p = vec3(cos(ang) * r, position.y + sin(uTime * 1.8 + aSeed.x * 2.0) * 0.8, sin(ang) * r);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.0, -mv.z);
          gl_PointSize = clamp((135.0 * aSeed.z) / dist, 1.5, 22.0);
          vAlpha = (0.55 + 0.45 * sin(uTime * 3.8 + aSeed.x * 3.0)) * smoothstep(140.0, 14.0, dist);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float g = exp(-r * r * 26.0);
          vec3 col = mix(uColor, vec3(1.0, 0.97, 0.88), g);
          gl_FragColor = vec4(col * 1.3, g * vAlpha);
        }
      `,
    });
    this.orbitMotes = new THREE.Points(mGeo, this.motesMat);
    this.group.add(this.orbitMotes);

    // 5. Soft Radial Discovery Shockwave Shader Disc (ZERO harsh RingGeometry band!)
    this.shockMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#fae09c') },
        uProgress: { value: 0 },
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
        uniform float uProgress;
        varying vec2 vUv;
        void main() {
          if (uProgress <= 0.001 || uProgress >= 1.0) discard;
          float r = length((vUv - 0.5) * 2.0);
          if (r > 1.0) discard;
          float ring = exp(-pow((r - uProgress) * 14.0, 2.0));
          float trail = exp(-pow((r - uProgress * 0.82) * 8.0, 2.0)) * 0.4;
          float fade = (1.0 - uProgress) * smoothstep(0.0, 0.08, uProgress);
          gl_FragColor = vec4(uColor * 1.4, (ring + trail) * fade * 0.9);
        }
      `,
    });
    this.shockwaveDisc = new THREE.Mesh(new THREE.PlaneGeometry(58, 58), this.shockMat);
    this.shockwaveDisc.rotation.x = -Math.PI * 0.5;
    this.group.add(this.shockwaveDisc);
  }

  public checkTrigger(playerPos: THREE.Vector3): boolean {
    if (this.triggered) return false;
    if (playerPos.distanceTo(this.spec.position) <= this.spec.triggerRadius) {
      this.triggered = true;
      this.shockwaveProgress = 0.001;
      this.spireMat.uniforms.uActive.value = 0.16;
      this.outerMat.uniforms.uLit.value = 1.0;
      this.innerMat.uniforms.uLit.value = 1.0;
      this.coreMat.uniforms.uRimColor.value.setHex(0x6ee4d6);
      return true;
    }
    return false;
  }

  public update(dt: number, time: number): void {
    this.outerRing.rotation.z = time * 0.52;
    this.innerRing.rotation.y = time * 0.85;
    this.innerRing.rotation.x = Math.sin(time * 0.72) * 0.42;
    this.corePearl.position.y = Math.sin(time * 2.0) * 0.42;

    this.outerMat.uniforms.uTime.value = time;
    this.innerMat.uniforms.uTime.value = time;
    this.coreMat.uniforms.uTime.value = time;
    this.spireMat.uniforms.uTime.value = time;
    this.motesMat.uniforms.uTime.value = time;

    if (this.shockwaveProgress > 0 && this.shockwaveProgress < 1) {
      this.shockwaveProgress = Math.min(1, this.shockwaveProgress + dt * 0.75);
      this.shockMat.uniforms.uProgress.value = this.shockwaveProgress;
    } else if (this.shockwaveProgress >= 1) {
      this.shockMat.uniforms.uProgress.value = 0;
    }
  }

  public dispose(): void {
    this.group.traverse((obj) => {
      const m = obj as THREE.Mesh | THREE.Points;
      if (m.geometry) m.geometry.dispose();
      if (m.material) (m.material as THREE.Material).dispose();
    });
  }
}
