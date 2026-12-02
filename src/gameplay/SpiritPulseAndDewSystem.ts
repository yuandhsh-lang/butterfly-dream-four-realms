import * as THREE from 'three';
import { RealmId } from '../types';

export interface DewCollectionResult {
  collectedNow: number;
  totalCollected: number;
  totalDevs: number;
  pulseOrigin: THREE.Vector3;
  pulseRadius: number;
  pulseAlpha: number;
}

/**
 * Pure Poetic AAA Exploration VFX Loop — STRICTLY ZERO SQUARE PARTICLES & ZERO CRUDE PRIMITIVES!
 * 1. Wingbeat Echo Pulse (E / F / Right-Click): silky Fresnel golden aura dome + tapered GLSL starlight Spirit Comet
 * 2. Organic Firefly Spirit Dew (流光灵露): 20 soft radial starlight fireflies with 4-point glints (1 DrawCall)
 * 3. Water-Skimming Luminous Mist Pearls: custom GLSL circular water-mist bokeh shader (zero squares!)
 */
export class SpiritPulseAndDewSystem {
  public readonly group = new THREE.Group();

  private readonly pulseSphere: THREE.Mesh;
  private readonly pulseMat: THREE.ShaderMaterial;
  private pulseActive = false;
  private pulseTime = 0;
  private readonly pulseDuration = 2.4;
  private readonly pulseOrigin = new THREE.Vector3();

  // Guiding Spirit Comet (custom GLSL circular pearl + tapered tail, ZERO square PointsMaterial!)
  private readonly guideParticles: THREE.Points;
  private readonly guideMat: THREE.ShaderMaterial;
  private readonly guidePositions: Float32Array;
  private guideCurve: THREE.CatmullRomCurve3 | null = null;
  private guideProgress = 1.0;

  // Pure glowing starlight firefly motes (20 soft luminous motes, 1 DrawCall)
  private readonly dewPoints: THREE.Points;
  private readonly dewMat: THREE.ShaderMaterial;
  private readonly dewBasePos: THREE.Vector3[] = [];
  private readonly dewPosAttr: Float32Array;
  private readonly dewStateAttr: Float32Array;
  private readonly dewCollected: boolean[] = [];
  private collectedCount = 0;

  // Water-Skimming Circular Luminous Mist Droplets (custom GLSL circular mist shader, ZERO squares!)
  private readonly sprayCount = 140;
  private readonly sprayPoints: THREE.Points;
  private readonly sprayMat: THREE.ShaderMaterial;
  private readonly sprayPos: Float32Array;
  private readonly sprayVel: Float32Array;
  private readonly sprayLife: Float32Array;
  private readonly spraySize: Float32Array;
  private sprayCursor = 0;

  constructor(realm: RealmId) {
    this.group.name = `SpiritPulseAndDew_${realm}`;

    const accentHex =
      realm === 'starsea'
        ? '#f5d388'
        : realm === 'inkcloud'
          ? '#7ae4c6'
          : realm === 'crystal'
            ? '#c4a4ff'
            : '#f8dc8c';
    const accent = new THREE.Color(accentHex);

    // 1. Subtle Silk Pulse Dome
    const pGeo = new THREE.SphereGeometry(1, 36, 24);
    this.pulseMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: accent },
        uAlpha: { value: 0 },
        uTime: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormalV;
        varying vec3 vViewP;
        varying vec3 vLocalP;
        void main() {
          vLocalP = normalize(position);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewP = -mv.xyz;
          vNormalV = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColor;
        uniform float uAlpha;
        uniform float uTime;
        varying vec3 vNormalV;
        varying vec3 vViewP;
        varying vec3 vLocalP;
        void main() {
          float rim = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewP))), 3.0);
          float silkWave = 0.78 + 0.22 * sin(vLocalP.y * 16.0 - uTime * 4.0);
          gl_FragColor = vec4(uColor * 1.28 * silkWave, rim * uAlpha * 0.56);
        }
      `,
    });
    this.pulseSphere = new THREE.Mesh(pGeo, this.pulseMat);
    this.pulseSphere.visible = false;
    this.group.add(this.pulseSphere);

    // 2. Guiding Spirit Comet — Tapered GLSL Circular Starlight Pearls (ZERO squares!)
    const gCount = 64;
    this.guidePositions = new Float32Array(gCount * 3);
    const guideTrailT = new Float32Array(gCount);
    for (let i = 0; i < gCount; i++) {
      guideTrailT[i] = i / (gCount - 1); // 0 = bright comet head, 1 = wispy tail
    }
    const gGeo = new THREE.BufferGeometry();
    gGeo.setAttribute('position', new THREE.BufferAttribute(this.guidePositions, 3));
    gGeo.setAttribute('aTrailT', new THREE.BufferAttribute(guideTrailT, 1));

    this.guideMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: accent },
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      },
      vertexShader: /* glsl */ `
        attribute float aTrailT;
        uniform float uTime;
        uniform float uPixelRatio;
        varying float vTrailT;
        varying float vTwinkle;
        void main() {
          vTrailT = aTrailT;
          vTwinkle = 0.8 + 0.2 * sin(uTime * 10.0 - aTrailT * 18.0);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mv.z);
          float headScale = mix(2.5, 0.45, pow(aTrailT, 0.7));
          gl_PointSize = clamp((headScale * 170.0 * uPixelRatio) / dist, 2.0, 52.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColor;
        varying float vTrailT;
        varying float vTwinkle;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float core = exp(-r * r * 30.0);
          float halo = exp(-r * r * 7.0) * 0.52;
          float star = (exp(-abs(c.x) * 28.0) * exp(-abs(c.y) * 5.0) + exp(-abs(c.y) * 28.0) * exp(-abs(c.x) * 5.0)) * (1.0 - vTrailT) * 0.45;
          float tailFade = pow(1.0 - vTrailT, 1.55);
          vec3 col = mix(uColor, vec3(1.0, 0.98, 0.90), clamp(core + star, 0.0, 1.0));
          gl_FragColor = vec4(col * 1.38, clamp(core + halo + star, 0.0, 1.0) * tailFade * vTwinkle);
        }
      `,
    });
    this.guideParticles = new THREE.Points(gGeo, this.guideMat);
    this.guideParticles.visible = false;
    this.guideParticles.frustumCulled = false;
    this.group.add(this.guideParticles);

    // 3. Organic Firefly Spirit Dew Wisps (20 soft luminous motes, 1 DrawCall)
    this.populateDewPoints(realm);
    const n = this.dewBasePos.length;
    this.dewPosAttr = new Float32Array(n * 3);
    this.dewStateAttr = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      this.dewPosAttr[i * 3] = this.dewBasePos[i].x;
      this.dewPosAttr[i * 3 + 1] = this.dewBasePos[i].y;
      this.dewPosAttr[i * 3 + 2] = this.dewBasePos[i].z;
      this.dewStateAttr[i] = 1.0;
      this.dewCollected.push(false);
    }
    const dGeo = new THREE.BufferGeometry();
    dGeo.setAttribute('position', new THREE.BufferAttribute(this.dewPosAttr, 3));
    dGeo.setAttribute('aState', new THREE.BufferAttribute(this.dewStateAttr, 1));
    this.dewMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: accent },
      },
      vertexShader: /* glsl */ `
        attribute float aState;
        uniform float uTime;
        varying float vAlpha;
        void main() {
          vec3 p = position;
          p.y += sin(uTime * 2.0 + position.x * 0.4 + position.z * 0.3) * 0.45;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float dist = max(1.0, -mv.z);
          float pulse = 0.84 + 0.16 * sin(uTime * 3.4 + position.z);
          gl_PointSize = clamp((300.0 * pulse * aState) / dist, 0.0, 48.0);
          vAlpha = aState * smoothstep(220.0, 20.0, dist);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColor;
        varying float vAlpha;
        void main() {
          if (vAlpha < 0.01) discard;
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float core = exp(-r * r * 32.0);
          float halo = exp(-r * r * 7.0) * 0.52;
          float crossStar = exp(-abs(c.x) * 26.0) * exp(-abs(c.y) * 5.0) + exp(-abs(c.y) * 26.0) * exp(-abs(c.x) * 5.0);
          vec3 col = mix(uColor, vec3(1.0, 0.98, 0.90), clamp(core + crossStar * 0.35, 0.0, 1.0));
          gl_FragColor = vec4(col * 1.25, clamp(core + halo + crossStar * 0.22, 0.0, 1.0) * vAlpha);
        }
      `,
    });
    this.dewPoints = new THREE.Points(dGeo, this.dewMat);
    this.dewPoints.frustumCulled = false;
    this.group.add(this.dewPoints);

    // 4. Water-Skimming Luminous Circular Mist Pearl Spray (ZERO square PointsMaterial!)
    this.sprayPos = new Float32Array(this.sprayCount * 3);
    this.sprayVel = new Float32Array(this.sprayCount * 3);
    this.sprayLife = new Float32Array(this.sprayCount);
    this.spraySize = new Float32Array(this.sprayCount);
    this.sprayPos.fill(-999);
    this.spraySize.fill(1.0);

    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(this.sprayPos, 3));
    sGeo.setAttribute('aLife', new THREE.BufferAttribute(this.sprayLife, 1));
    sGeo.setAttribute('aSize', new THREE.BufferAttribute(this.spraySize, 1));

    const sprayTint = new THREE.Color(
      realm === 'inkcloud' ? '#a6f0dc' : realm === 'crystal' ? '#d4c0ff' : '#ffe8b4'
    );
    this.sprayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: sprayTint },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      },
      vertexShader: /* glsl */ `
        attribute float aLife;
        attribute float aSize;
        uniform float uPixelRatio;
        varying float vLife;
        void main() {
          vLife = aLife;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mv.z);
          float grow = 0.65 + (1.0 - aLife) * 0.9;
          gl_PointSize = aLife > 0.01 ? clamp((aSize * 85.0 * grow * uPixelRatio) / dist, 1.5, 32.0) : 0.0;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColor;
        varying float vLife;
        void main() {
          if (vLife <= 0.01) discard;
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          // Soft translucent pearl mist droplet with bright moonlit rim-core
          float pearl = exp(-r * r * 14.0);
          float mist = smoothstep(0.5, 0.08, r) * 0.42;
          float fade = smoothstep(0.0, 0.25, vLife) * smoothstep(1.0, 0.8, vLife);
          vec3 col = mix(uColor, vec3(1.0, 0.99, 0.94), pearl * 0.65);
          gl_FragColor = vec4(col * 1.15, (pearl * 0.65 + mist) * fade * 0.72);
        }
      `,
    });
    this.sprayPoints = new THREE.Points(sGeo, this.sprayMat);
    this.sprayPoints.frustumCulled = false;
    this.group.add(this.sprayPoints);
  }

  private populateDewPoints(realm: RealmId): void {
    if (realm === 'starsea') {
      for (let i = 0; i < 8; i++) {
        const u = i / 7;
        this.dewBasePos.push(new THREE.Vector3(Math.sin(u * Math.PI) * 5, 8.5 + Math.sin(u * Math.PI) * 3.2, 16 - u * 44));
      }
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        this.dewBasePos.push(new THREE.Vector3(-6 - u * 18, 9 + u * 5, -24 - u * 12));
      }
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        this.dewBasePos.push(new THREE.Vector3(6 + u * 10, 12 + u * 14, -34 - u * 28));
      }
    } else if (realm === 'inkcloud') {
      for (let i = 0; i < 7; i++) {
        this.dewBasePos.push(new THREE.Vector3((i - 3) * 1.4, 10.6 + Math.sin((i / 6) * Math.PI) * 1.6, -16));
      }
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * Math.PI * 0.9;
        this.dewBasePos.push(new THREE.Vector3(-Math.sin(a) * 24, 12 + i * 1.8, -24 - i * 4.5));
      }
      for (let i = 0; i < 6; i++) {
        const u = i / 5;
        this.dewBasePos.push(new THREE.Vector3(4 + u * 20, 11 + Math.sin(u * Math.PI) * 6, -24 - u * 10));
      }
    } else if (realm === 'crystal') {
      for (let i = 0; i < 12; i++) {
        const a = (i / 11) * Math.PI * 2.2;
        const r = 19 - i * 0.45;
        this.dewBasePos.push(new THREE.Vector3(Math.cos(a) * r, 9 + i * 3.4, -58 + Math.sin(a) * r));
      }
      for (let i = 0; i < 8; i++) {
        const u = i / 7;
        this.dewBasePos.push(new THREE.Vector3(-22 + u * 48, 11 + Math.sin(u * Math.PI) * 5, -24));
      }
    } else {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        this.dewBasePos.push(new THREE.Vector3(Math.cos(a) * 26, 12.0, Math.sin(a) * 26 - 46));
      }
      for (let i = 0; i < 12; i++) {
        const a = (i / 11) * Math.PI * 2;
        this.dewBasePos.push(new THREE.Vector3(Math.cos(a) * 17, 17 + i * 1.6, -46 + Math.sin(a) * 17));
      }
    }
  }

  public triggerPulse(origin: THREE.Vector3, guideTarget: THREE.Vector3): void {
    this.pulseActive = true;
    this.pulseTime = 0;
    this.pulseOrigin.copy(origin);
    this.pulseSphere.position.copy(origin);
    this.pulseSphere.visible = true;

    const mid = origin.clone().lerp(guideTarget, 0.5);
    mid.y += Math.max(8, origin.distanceTo(guideTarget) * 0.18);
    this.guideCurve = new THREE.CatmullRomCurve3([origin.clone(), mid, guideTarget.clone()]);
    this.guideProgress = 0;
    this.guideParticles.visible = true;
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    playerSpeed: number,
    onCollectDew: (totalCollected: number) => void
  ): DewCollectionResult {
    const cDt = Math.min(dt, 0.05);
    this.dewMat.uniforms.uTime.value = time;
    this.pulseMat.uniforms.uTime.value = time;
    this.guideMat.uniforms.uTime.value = time;

    let pulseRadius = 0;
    let pulseAlpha = 0;
    if (this.pulseActive) {
      this.pulseTime += cDt;
      const p01 = this.pulseTime / this.pulseDuration;
      if (p01 >= 1) {
        this.pulseActive = false;
        this.pulseSphere.visible = false;
      } else {
        pulseRadius = 1.5 + Math.pow(p01, 0.72) * 135;
        pulseAlpha = Math.sin(p01 * Math.PI) * (1.0 - p01 * 0.35);
        this.pulseSphere.scale.setScalar(pulseRadius);
        this.pulseMat.uniforms.uAlpha.value = pulseAlpha;
      }
    }

    if (this.guideCurve && this.guideProgress < 1.35) {
      this.guideProgress += cDt * 0.42;
      const count = this.guidePositions.length / 3;
      const pt = new THREE.Vector3();
      for (let i = 0; i < count; i++) {
        const u = THREE.MathUtils.clamp(this.guideProgress - i * 0.0068, 0, 1);
        this.guideCurve.getPointAt(u, pt);
        const swirl = i * 0.024;
        this.guidePositions[i * 3] = pt.x + Math.sin(time * 6.5 + i * 0.42) * swirl;
        this.guidePositions[i * 3 + 1] = pt.y + Math.cos(time * 5.2 + i * 0.38) * swirl;
        this.guidePositions[i * 3 + 2] = pt.z;
      }
      (this.guideParticles.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      if (this.guideProgress >= 1.35) {
        this.guideParticles.visible = false;
      }
    }

    let collectedNow = 0;
    let stateChanged = false;
    for (let i = 0; i < this.dewBasePos.length; i++) {
      if (!this.dewCollected[i] && playerPos.distanceTo(this.dewBasePos[i]) < 4.8) {
        this.dewCollected[i] = true;
        this.dewStateAttr[i] = 0.0;
        stateChanged = true;
        collectedNow++;
        this.collectedCount++;
        onCollectDew(this.collectedCount);
      }
    }
    if (stateChanged) {
      (this.dewPoints.geometry.attributes.aState as THREE.BufferAttribute).needsUpdate = true;
    }

    if (playerPos.y < 5.4 && playerSpeed > 3.2) {
      const spawns = Math.min(4, Math.ceil(playerSpeed * 0.14));
      for (let s = 0; s < spawns; s++) {
        const idx = this.sprayCursor;
        this.sprayCursor = (this.sprayCursor + 1) % this.sprayCount;
        this.sprayPos[idx * 3] = playerPos.x + (Math.random() - 0.5) * 2.2;
        this.sprayPos[idx * 3 + 1] = 0.25 + Math.random() * 0.6;
        this.sprayPos[idx * 3 + 2] = playerPos.z + (Math.random() - 0.5) * 2.2;
        this.sprayVel[idx * 3] = (Math.random() - 0.5) * 3.4;
        this.sprayVel[idx * 3 + 1] = 2.4 + Math.random() * 3.1;
        this.sprayVel[idx * 3 + 2] = (Math.random() - 0.5) * 3.4;
        this.sprayLife[idx] = 1.0;
        this.spraySize[idx] = 0.7 + Math.random() * 1.1;
      }
    }

    for (let i = 0; i < this.sprayCount; i++) {
      if (this.sprayLife[i] > 0) {
        this.sprayLife[i] = Math.max(0, this.sprayLife[i] - cDt * 1.1);
        this.sprayVel[i * 3 + 1] -= 5.2 * cDt;
        this.sprayPos[i * 3] += this.sprayVel[i * 3] * cDt;
        this.sprayPos[i * 3 + 1] = Math.max(-5, this.sprayPos[i * 3 + 1] + this.sprayVel[i * 3 + 1] * cDt);
        this.sprayPos[i * 3 + 2] += this.sprayVel[i * 3 + 2] * cDt;
      } else {
        this.sprayPos[i * 3 + 1] = -999;
      }
    }
    (this.sprayPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.sprayPoints.geometry.attributes.aLife as THREE.BufferAttribute).needsUpdate = true;
    (this.sprayPoints.geometry.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;

    return {
      collectedNow,
      totalCollected: this.collectedCount,
      totalDevs: this.dewBasePos.length,
      pulseOrigin: this.pulseOrigin,
      pulseRadius,
      pulseAlpha,
    };
  }

  public dispose(): void {
    this.pulseSphere.geometry.dispose();
    this.pulseMat.dispose();
    this.guideParticles.geometry.dispose();
    this.guideMat.dispose();
    this.dewPoints.geometry.dispose();
    this.dewMat.dispose();
    this.sprayPoints.geometry.dispose();
    this.sprayMat.dispose();
  }
}
