import * as THREE from 'three';
import { RealmId } from '../types';
import { AssetVault } from '../core/AssetVault';
import {
  createSculptedKunpengBodyGeometry,
  createSculptedPhoenixBodyGeometry,
  HorizonWorldRibbon,
} from './HorizonMythicSpectacleSystem';

export type HorizonFocusKey = 'titan' | 'east' | 'nw' | 'ne' | 'sw' | 'se';

interface SecondaryTitanRig {
  focusKey: 'sw' | 'se';
  root: THREE.Group;
  wingL: THREE.Group;
  wingR: THREE.Group;
  wingMat: THREE.ShaderMaterial;
  curve: THREE.CatmullRomCurve3;
  ribbonL: HorizonWorldRibbon;
  ribbonR: HorizonWorldRibbon;
  ribbonTail: HorizonWorldRibbon;
  wingTipL: THREE.Vector3;
  wingTipR: THREE.Vector3;
  tailTip: THREE.Vector3;
  flapHz: number;
  lapRate: number;
  smoothBank: number;
}

/**
 * 16 Living 3D Quadrant Outer-Horizon Spectacles (`NW`, `NE`, `SW`, `SE` × 4 Realms!)
 * Ensures ALL 6 outer-horizon stories in EVERY realm have a breathtaking, living, animated 3D centerpiece
 * (Full Moon + Moon-Cranes, Suzhou Astrolabe + Comets, Penglai Palace Fleet, Song Waterfalls, Golden Sunrise + Geese,
 * Song Sky-Phoenix, Dunhuang Helical Apsara Ribbons, Floating Mirage Citadel, Sculpted Crystal Star-Whale,
 * 76m Rotating Blooming Seven-Jewel Sky-Lotus, 110m Congenital Bagua Sky-Wheel, 115m Spinning Cosmic Galaxy Vortex,
 * 16-Sword Celestial Blade Array, and an 82m Yang-Gold / Yin-Sapphire Primordial Cosmic Phantom Butterfly!).
 */
export class HorizonExtraSpectacles {
  public readonly group = new THREE.Group();
  private readonly realm: RealmId;
  private readonly mats: THREE.ShaderMaterial[] = [];
  private readonly geos: THREE.BufferGeometry[] = [];
  private readonly ribbons: HorizonWorldRibbon[] = [];
  private readonly updaters: Array<(dt: number, time: number) => void> = [];
  private secondaryTitan: SecondaryTitanRig | null = null;

  public readonly focusPoints: Record<'nw' | 'ne' | 'sw' | 'se', THREE.Vector3> = {
    nw: new THREE.Vector3(-126, 40, -198),
    ne: new THREE.Vector3(142, 48, -194),
    sw: new THREE.Vector3(-152, 34, 66),
    se: new THREE.Vector3(154, 40, 64),
  };

  private readonly tmpP0 = new THREE.Vector3();
  private readonly tmpP1 = new THREE.Vector3();
  private readonly tmpP2 = new THREE.Vector3();
  private readonly tmpT0 = new THREE.Vector3();
  private readonly tmpT1 = new THREE.Vector3();
  private readonly tmpCross = new THREE.Vector3();
  private readonly tmpW = new THREE.Vector3();

  constructor(realm: RealmId) {
    this.realm = realm;
    this.group.name = `HorizonExtraSpectacles_${realm}`;
  }

  public async build(vault: AssetVault): Promise<void> {
    if (this.realm === 'starsea') {
      await Promise.all([
        this.buildStarSeaNW(vault),
        this.buildStarSeaNE(),
        this.buildStarSeaSW(vault),
        this.buildStarSeaSE(),
      ]);
    } else if (this.realm === 'inkcloud') {
      await Promise.all([
        this.buildInkCloudNW(vault),
        this.buildInkCloudNE(),
        this.buildInkCloudSW(vault),
        this.buildInkCloudSE(vault),
      ]);
    } else if (this.realm === 'crystal') {
      await Promise.all([
        this.buildCrystalNW(),
        this.buildCrystalNE(vault),
        this.buildCrystalSW(vault),
        this.buildCrystalSE(vault),
      ]);
    } else {
      await Promise.all([
        this.buildTaijiNW(),
        this.buildTaijiNE(),
        this.buildTaijiSW(vault),
        this.buildTaijiSE(vault),
      ]);
    }
  }

  public getFocusWorldPos(key: 'nw' | 'ne' | 'sw' | 'se', out: THREE.Vector3): THREE.Vector3 {
    return out.copy(this.focusPoints[key]);
  }

  // ==================== SHARED HELPERS ====================

  private createWaterfallMesh(width: number, height: number, colA: string, colB: string): THREE.Mesh {
    const geo = new THREE.PlaneGeometry(width, height, 6, 16);
    this.geos.push(geo);
    const mat = new THREE.ShaderMaterial({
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
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        uniform vec3 uColA;
        uniform vec3 uColB;
        varying vec2 vUv;
        void main() {
          float edge = smoothstep(0.0, 0.24, vUv.x) * smoothstep(1.0, 0.76, vUv.x);
          float vert = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
          float s1 = 0.5 + 0.5 * sin(vUv.y * 28.0 + uTime * 5.2 + sin(vUv.x * 12.0) * 1.6);
          float s2 = 0.5 + 0.5 * sin(vUv.y * 16.0 + uTime * 3.4 - vUv.x * 18.0);
          float foam = exp(-pow(vUv.y * 5.0, 2.0)) * 0.85;
          vec3 col = mix(uColA, uColB, vUv.y * 0.45 + s2 * 0.35);
          gl_FragColor = vec4(col * 1.32, edge * vert * (0.28 + 0.55 * s1 * s2 + foam) * 0.76);
        }
      `,
    });
    this.mats.push(mat);
    return new THREE.Mesh(geo, mat);
  }

  private createFlappingBirdFlock(
    count: number,
    center: THREE.Vector3,
    radiusX: number,
    radiusZ: number,
    colBody: string,
    colTip: string,
    speed: number
  ): void {
    const birdGeo = new THREE.BufferGeometry();
    const verts = new Float32Array([
      0, 0, -1.6,  -1.8, 0.1, 0.2,   0, 0, 1.4,
      -1.8, 0.1, 0.2,  -4.2, 0.0, 0.9,  -1.1, 0, 1.2,
      0, 0, -1.6,   0, 0, 1.4,   1.8, 0.1, 0.2,
      1.8, 0.1, 0.2,   1.1, 0, 1.2,   4.2, 0.0, 0.9,
      -0.25, 0, -1.5,   0.25, 0, -1.5,   0, 0.1, -3.3,
      -0.35, 0, 1.3,   0, 0.05, 2.8,   0.35, 0, 1.3,
    ]);
    birdGeo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    birdGeo.computeVertexNormals();
    this.geos.push(birdGeo);

    const mat = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uBody: { value: new THREE.Color(colBody) },
        uTip: { value: new THREE.Color(colTip) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying float vWing;
        void main() {
          vec3 p = position;
          float span = abs(p.x) / 4.2;
          float ph = instanceMatrix[3][0] * 0.19 + instanceMatrix[3][2] * 0.15;
          p.y += sin(uTime * 5.0 + ph) * span * span * 2.0;
          vWing = span;
          gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uBody;
        uniform vec3 uTip;
        varying float vWing;
        void main() {
          vec3 col = mix(uBody, uTip, smoothstep(0.62, 0.98, vWing));
          gl_FragColor = vec4(col * 1.28, 0.94);
        }
      `,
    });
    this.mats.push(mat);

    const mesh = new THREE.InstancedMesh(birdGeo, mat, count);
    mesh.frustumCulled = false;
    this.group.add(mesh);

    const dummy = new THREE.Object3D();
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    this.updaters.push((_dt, time) => {
      for (let i = 0; i < count; i++) {
        const ang = time * speed + (i / count) * Math.PI * 2.0;
        const rScale = 0.72 + (i % 4) * 0.15;
        const hOff = Math.sin(time * 0.8 + i * 1.1) * 4.5 + ((i % 3) - 1) * 5.2;
        pA.set(center.x + Math.cos(ang) * radiusX * rScale, center.y + hOff, center.z + Math.sin(ang) * radiusZ * rScale);
        const angN = ang + 0.06;
        pB.set(center.x + Math.cos(angN) * radiusX * rScale, center.y + hOff, center.z + Math.sin(angN) * radiusZ * rScale);
        dummy.position.copy(pA);
        dummy.lookAt(pB);
        dummy.scale.setScalar(0.95 + (i % 3) * 0.22);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    });
  }

  private async createSpiralingKoiSwarm(
    vault: AssetVault,
    center: THREE.Vector3,
    count: number,
    radius: number,
    heightSpan: number,
    emissiveHex: number
  ): Promise<void> {
    const koiSrc = await vault.extractInstancedSource('spirit_koi', 5.2, {
      emissiveHex,
      emissiveIntensity: 1.05,
      metalnessAdd: 0.3,
    });
    const inst = new THREE.InstancedMesh(koiSrc.geometry, koiSrc.material, count);
    inst.frustumCulled = false;
    this.group.add(inst);

    const dummy = new THREE.Object3D();
    const pA = new THREE.Vector3();
    const pB = new THREE.Vector3();
    this.updaters.push((_dt, time) => {
      for (let i = 0; i < count; i++) {
        const u = (time * 0.14 + i / count) % 1.0;
        const ang = u * Math.PI * 4.0 + i * 0.6;
        const r = radius * (0.75 + 0.35 * Math.sin(u * Math.PI));
        const y = 3.0 + Math.sin(u * Math.PI) * heightSpan;
        pA.set(center.x + Math.cos(ang) * r, y, center.z + Math.sin(ang) * r);
        const uN = (u + 0.015) % 1.0;
        const angN = uN * Math.PI * 4.0 + i * 0.6;
        const rN = radius * (0.75 + 0.35 * Math.sin(uN * Math.PI));
        const yN = 3.0 + Math.sin(uN * Math.PI) * heightSpan;
        pB.set(center.x + Math.cos(angN) * rN, yN, center.z + Math.sin(angN) * rN);
        dummy.position.copy(pA);
        dummy.lookAt(pB);
        dummy.scale.setScalar(0.85 + (i % 3) * 0.22);
        dummy.updateMatrix();
        inst.setMatrixAt(i, dummy.matrix);
      }
      inst.instanceMatrix.needsUpdate = true;
    });
  }

  private createOrbitingSparkField(
    center: THREE.Vector3,
    count: number,
    radius: number,
    heightSpread: number,
    colA: string,
    colB: string,
    speed: number
  ): void {
    const pos = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2.0 + Math.random() * 0.4;
      const r = radius * (0.35 + Math.random() * 0.75);
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = (Math.random() - 0.5) * heightSpread;
      pos[i * 3 + 2] = Math.sin(a) * r;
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
        uSpeed: { value: speed },
        uColA: { value: new THREE.Color(colA) },
        uColB: { value: new THREE.Color(colB) },
      },
      vertexShader: /* glsl */ `
        attribute float aPhase;
        uniform float uTime;
        uniform float uSpeed;
        varying float vMix;
        void main() {
          float ang = uTime * uSpeed + aPhase * 0.4;
          float c = cos(ang), s = sin(ang);
          vec3 p = position;
          p.xz = mat2(c, -s, s, c) * p.xz;
          p.y += sin(uTime * 1.4 + aPhase) * 3.5;
          vMix = fract(aPhase * 0.63);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp(2000.0 / max(12.0, -mv.z), 4.0, 26.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColA;
        uniform vec3 uColB;
        varying float vMix;
        void main() {
          vec2 uv = gl_PointCoord - 0.5;
          float r = length(uv);
          if (r > 0.5) discard;
          float core = exp(-r * r * 26.0);
          float halo = exp(-r * r * 5.2) * 0.6;
          vec3 col = mix(uColA, uColB, vMix);
          col = mix(col, vec3(1.0, 0.98, 0.92), core);
          gl_FragColor = vec4(col * 1.45, clamp(core + halo, 0.0, 1.0));
        }
      `,
    });
    this.mats.push(mat);
    const pts = new THREE.Points(geo, mat);
    pts.position.copy(center);
    pts.frustumCulled = false;
    this.group.add(pts);
  }

  private async buildSecondaryWingedTitan(
    vault: AssetVault,
    cfg: {
      focusKey: 'sw' | 'se';
      length: number;
      isPhoenix: boolean;
      wingLModel: string;
      wingRModel: string;
      wingScale: number;
      colCore: string;
      colGlow: string;
      colGold: string;
      ribbonA: string;
      ribbonB: string;
      curvePts: THREE.Vector3[];
      flapHz: number;
      lapRate: number;
    }
  ): Promise<void> {
    const [wingLSrc, wingRSrc] = await Promise.all([
      vault.loadRaw(cfg.wingLModel),
      vault.loadRaw(cfg.wingRModel),
    ]);
    const bodyGeo = cfg.isPhoenix
      ? createSculptedPhoenixBodyGeometry(cfg.length)
      : createSculptedKunpengBodyGeometry(cfg.length);
    this.geos.push(bodyGeo);

    const makeMat = (isWing: boolean) => {
      const m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: !isWing,
        side: THREE.DoubleSide,
        blending: isWing ? THREE.AdditiveBlending : THREE.NormalBlending,
        uniforms: {
          uTime: { value: 0 },
          uWingFlex: { value: 0 },
          uColCore: { value: new THREE.Color(cfg.colCore) },
          uColGlow: { value: new THREE.Color(cfg.colGlow) },
          uColGold: { value: new THREE.Color(cfg.colGold) },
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
            float span = clamp(abs(p.x) / 0.175, 0.0, 1.0);
            p.y += span * span * uWingFlex * 0.075;
            `
                : `
            float tailT = clamp(uv.y, 0.0, 1.0);
            p.y += sin(uTime * 2.1 - tailT * 4.0) * tailT * tailT * 2.6;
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
          void main() {
            float fres = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewP))), 1.75);
            float vein = pow(0.5 + 0.5 * sin(vUv.y * 28.0 + vUv.x * 16.0 - uTime * 2.4), 3.0);
            vec3 col = mix(uColCore, uColGlow, fres * 0.85 + vein * 0.35);
            col += uColGold * (pow(fres, 2.2) * 0.9 + vein * 0.45);
            gl_FragColor = vec4(col * 1.32, ${isWing ? 'clamp(0.42 + fres * 0.55, 0.0, 0.92)' : '0.94'});
          }
        `,
      });
      this.mats.push(m);
      return m;
    };

    const bodyMat = makeMat(false);
    const wingMat = makeMat(true);
    const root = new THREE.Group();
    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.frustumCulled = false;
    root.add(bodyMesh);

    const wingLClone = wingLSrc.scene.clone(true);
    const wingRClone = wingRSrc.scene.clone(true);
    [wingLClone, wingRClone].forEach((w) => {
      w.traverse((c) => {
        const m = c as THREE.Mesh;
        if (m.isMesh) {
          m.material = wingMat;
          m.frustumCulled = false;
        }
      });
      w.rotation.y = Math.PI;
    });
    const wingL = new THREE.Group();
    const wingR = new THREE.Group();
    wingL.scale.setScalar(cfg.wingScale);
    wingR.scale.setScalar(cfg.wingScale);
    wingL.position.set(-2.2, 1.0, cfg.length * 0.12);
    wingR.position.set(2.2, 1.0, cfg.length * 0.12);
    // Outward-sweeping wings after Y=PI rotation!
    wingL.add(wingRClone);
    wingR.add(wingLClone);
    root.add(wingL, wingR);

    const ribbonL = new HorizonWorldRibbon(cfg.ribbonA, cfg.ribbonB, 1.8, 56);
    const ribbonR = new HorizonWorldRibbon(cfg.ribbonB, cfg.ribbonA, 1.8, 56);
    const ribbonTail = new HorizonWorldRibbon(cfg.colGold, cfg.ribbonA, 2.4, 62);
    this.ribbons.push(ribbonL, ribbonR, ribbonTail);
    this.group.add(root, ribbonL.mesh, ribbonR.mesh, ribbonTail.mesh);

    this.secondaryTitan = {
      focusKey: cfg.focusKey,
      root,
      wingL,
      wingR,
      wingMat,
      curve: new THREE.CatmullRomCurve3(cfg.curvePts, true, 'centripetal'),
      ribbonL,
      ribbonR,
      ribbonTail,
      wingTipL: new THREE.Vector3(-0.165, 0.005, 0.085),
      wingTipR: new THREE.Vector3(0.165, 0.005, 0.085),
      tailTip: new THREE.Vector3(0, 0, -cfg.length * 0.48),
      flapHz: cfg.flapHz,
      lapRate: cfg.lapRate,
      smoothBank: 0,
    };
  }

  // ==================== REALM 1: STARSEA QUADRANT SPECTACLES ====================

  /** NW: 银河天瀑 · 灵鲤跃星崖 */
  private async buildStarSeaNW(vault: AssetVault): Promise<void> {
    const c = new THREE.Vector3(-124, 34, -200);
    this.focusPoints.nw.copy(c);
    const [cliff, pav] = await Promise.all([
      vault.instantiate('ink_mountain_complex', 86, {
        colorTintHex: 0x35537c,
        emissiveHex: 0x163058,
        emissiveIntensity: 0.55,
        realmTintMode: 'starsea',
      }),
      vault.instantiate('floating_pavilion_v1', 34, {
        emissiveHex: 0xb08030,
        emissiveIntensity: 0.8,
        realmTintMode: 'starsea',
      }),
    ]);
    cliff.position.set(c.x, -8, c.z - 18);
    pav.position.set(c.x + 8, 52, c.z - 12);
    this.group.add(cliff, pav);

    [-18, 0, 18].forEach((dx, i) => {
      const wf = this.createWaterfallMesh(14 - i * 1.5, 62 + (i === 1 ? 10 : 0), '#8cf4f2', '#ffe08e');
      wf.position.set(c.x + dx, 30, c.z + 6);
      wf.rotation.y = 0.42;
      this.group.add(wf);
    });
    await this.createSpiralingKoiSwarm(vault, new THREE.Vector3(c.x, 2, c.z + 16), 12, 22, 42, 0xffc862);
    this.createOrbitingSparkField(new THREE.Vector3(c.x, 26, c.z + 10), 48, 34, 36, '#76f2ec', '#ffdb82', 0.45);
  }

  /** NE: 二十八宿 · 浑天流星雨 */
  private buildStarSeaNE(): void {
    const c = new THREE.Vector3(140, 48, -192);
    this.focusPoints.ne.copy(c);
    const geo = new THREE.PlaneGeometry(98, 98);
    this.geos.push(geo);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float a = atan(p.y, p.x);
          float r1 = exp(-pow((r - 0.90) * 24.0, 2.0));
          float r2 = exp(-pow((r - 0.68) * 26.0, 2.0));
          float r3 = exp(-pow((r - 0.42) * 26.0, 2.0));
          float ticks28 = smoothstep(0.65, 0.96, cos((a + uTime * 0.22) * 28.0)) * smoothstep(0.68, 0.72, r) * smoothstep(0.90, 0.86, r);
          float spokes = smoothstep(0.92, 0.99, abs(cos((a - uTime * 0.14) * 6.0))) * smoothstep(0.42, 0.46, r) * smoothstep(0.68, 0.64, r);
          float core = exp(-r * r * 14.0) * 0.85;
          vec3 col = mix(vec3(0.45, 0.92, 0.92), vec3(1.0, 0.85, 0.46), r1 + ticks28 + core);
          float alpha = clamp((r1 * 0.9 + r2 * 0.72 + r3 * 0.65 + ticks28 * 0.85 + spokes * 0.65 + core) * 0.74, 0.0, 0.92);
          gl_FragColor = vec4(col * 1.4, alpha);
        }
      `,
    });
    this.mats.push(mat);
    const wheel = new THREE.Mesh(geo, mat);
    wheel.position.copy(c);
    wheel.rotation.y = -0.58;
    this.group.add(wheel);

    // 12 Shooting-Star Comet Trails arcing smoothly across the Astrolabe!
    const cometGeo = new THREE.PlaneGeometry(24, 1.8);
    this.geos.push(cometGeo);
    const cometMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision mediump float;
        varying vec2 vUv;
        void main() {
          float head = smoothstep(0.0, 0.95, vUv.x);
          float across = exp(-pow((vUv.y - 0.5) * 4.5, 2.0));
          vec3 col = mix(vec3(0.45, 0.94, 0.96), vec3(1.0, 0.92, 0.66), head);
          gl_FragColor = vec4(col * 1.6, head * head * across * 0.92);
        }
      `,
    });
    this.mats.push(cometMat);
    const comets: Array<{ m: THREE.Mesh; phase: number; speed: number; yOff: number; zOff: number }> = [];
    for (let i = 0; i < 12; i++) {
      const m = new THREE.Mesh(cometGeo, cometMat);
      m.rotation.set(0, -0.58, -0.34);
      this.group.add(m);
      comets.push({ m, phase: i * 0.83, speed: 0.24 + (i % 4) * 0.06, yOff: ((i % 5) - 2) * 14, zOff: ((i % 3) - 1) * 18 });
    }
    this.updaters.push((_dt, time) => {
      for (const cm of comets) {
        const u = (time * cm.speed + cm.phase) % 1.0;
        const s = (u - 0.5) * 135;
        cm.m.position.set(c.x + s * 0.8, c.y + cm.yOff - s * 0.32, c.z + cm.zOff + s * 0.45);
      }
    });
    this.createOrbitingSparkField(c, 56, 52, 42, '#ffdb7e', '#68f2ee', 0.35);
  }

  /** SW: 蓬莱仙舟 · 浮宫渡星云 */
  private async buildStarSeaSW(vault: AssetVault): Promise<void> {
    const c = new THREE.Vector3(-152, 30, 66);
    this.focusPoints.sw.copy(c);
    const fleet = new THREE.Group();
    fleet.position.copy(c);
    const [p1, p2, p3] = await Promise.all([
      vault.instantiate('floating_pavilion_v1', 38, { emissiveHex: 0xb88430, emissiveIntensity: 0.85, realmTintMode: 'starsea' }),
      vault.instantiate('floating_pavilion', 28, { emissiveHex: 0x4ca8aa, emissiveIntensity: 0.72, realmTintMode: 'starsea' }),
      vault.instantiate('floating_pavilion', 26, { emissiveHex: 0xb88430, emissiveIntensity: 0.72, realmTintMode: 'starsea' }),
    ]);
    p1.position.set(0, 0, 0);
    p2.position.set(-28, 8, -18);
    p3.position.set(26, -4, 18);
    fleet.add(p1, p2, p3);
    this.group.add(fleet);

    // Golden cloud-sea halo under Penglai Fleet
    const haloGeo = new THREE.PlaneGeometry(88, 88);
    this.geos.push(haloGeo);
    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float a = atan(p.y, p.x);
          float ring = exp(-pow((r - 0.78) * 14.0, 2.0));
          float cloud = 0.55 + 0.45 * sin(a * 8.0 - uTime * 0.9 + r * 6.0);
          vec3 col = mix(vec3(0.42, 0.90, 0.92), vec3(1.0, 0.84, 0.46), ring);
          gl_FragColor = vec4(col * 1.3, (ring * 0.8 + exp(-r * r * 3.0) * 0.35) * cloud * 0.58);
        }
      `,
    });
    this.mats.push(haloMat);
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = -Math.PI * 0.5;
    halo.position.set(0, -10, 0);
    fleet.add(halo);

    this.createFlappingBirdFlock(16, new THREE.Vector3(c.x, c.y + 16, c.z), 42, 34, '#fff2cf', '#ffd26b', 0.24);
    this.updaters.push((_dt, time) => {
      fleet.position.y = c.y + Math.sin(time * 0.55) * 3.8;
      fleet.position.z = c.z + Math.cos(time * 0.25) * 12.0;
      this.focusPoints.sw.copy(fleet.position).add(new THREE.Vector3(0, 6, 0));
    });
  }

  /** SE: 沧海明月 · 玉轮生金潮 */
  private buildStarSeaSE(): void {
    const c = new THREE.Vector3(158, 42, 64);
    this.focusPoints.se.copy(c);
    const moonGeo = new THREE.PlaneGeometry(88, 88);
    this.geos.push(moonGeo);
    const moonMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float disk = smoothstep(0.56, 0.50, r);
          float maria = 0.86 + 0.14 * sin(p.x * 9.0 + sin(p.y * 7.0)) * cos(p.y * 8.0);
          float corona = exp(-pow(max(0.0, r - 0.48) * 3.6, 2.0)) * (0.62 + 0.12 * sin(uTime * 1.4));
          float ring = exp(-pow((r - 0.78) * 20.0, 2.0)) * 0.45;
          vec3 col = mix(vec3(1.0, 0.80, 0.42), vec3(1.0, 0.96, 0.84), disk * maria);
          gl_FragColor = vec4(col * 1.35, clamp(disk * 0.95 + corona * 0.65 + ring, 0.0, 1.0));
        }
      `,
    });
    this.mats.push(moonMat);
    const moon = new THREE.Mesh(moonGeo, moonMat);
    moon.position.copy(c);
    moon.rotation.y = -2.28;
    this.group.add(moon);

    // Shimmering Moon-Path reflection over the SE ocean
    const pathGeo = new THREE.PlaneGeometry(36, 128);
    this.geos.push(pathGeo);
    const pathMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float x = abs(vUv.x - 0.5) * 2.0;
          float wave = 0.55 + 0.45 * sin(vUv.y * 42.0 - uTime * 3.2 + sin(vUv.x * 10.0) * 2.0);
          float core = exp(-x * x * 5.5) * smoothstep(0.0, 0.16, vUv.y) * smoothstep(1.0, 0.15, vUv.y);
          gl_FragColor = vec4(vec3(1.0, 0.88, 0.54) * 1.3, core * wave * 0.52);
        }
      `,
    });
    this.mats.push(pathMat);
    const mPath = new THREE.Mesh(pathGeo, pathMat);
    mPath.rotation.set(-Math.PI * 0.5, 0, -0.95);
    mPath.position.set(112, 0.36, 48);
    this.group.add(mPath);

    this.createFlappingBirdFlock(18, new THREE.Vector3(c.x - 16, c.y - 2, c.z - 8), 32, 26, '#f6fbff', '#ffe294', 0.28);
  }

  // ==================== REALM 2: INKCLOUD QUADRANT SPECTACLES ====================

  /** NW: 庐山三叠 · 飞瀑落云崖 */
  private async buildInkCloudNW(vault: AssetVault): Promise<void> {
    const c = new THREE.Vector3(-118, 40, -204);
    this.focusPoints.nw.copy(c);
    const [pk, pav] = await Promise.all([
      vault.instantiate('ink_mountain_complex', 96, {
        colorTintHex: 0x7ea898,
        emissiveHex: 0x24463e,
        emissiveIntensity: 0.42,
        realmTintMode: 'inkcloud_qinglv',
      }),
      vault.instantiate('floating_pavilion', 28, {
        emissiveHex: 0x3b6e5e,
        emissiveIntensity: 0.5,
        realmTintMode: 'inkcloud_qinglv',
      }),
    ]);
    pk.position.set(c.x, -8, c.z - 16);
    pav.position.set(c.x + 14, 48, c.z - 6);
    this.group.add(pk, pav);

    [-18, 0, 16].forEach((dx, i) => {
      const wf = this.createWaterfallMesh(15, 72 - i * 6, '#f2fff8', '#8ce8d2');
      wf.position.set(c.x + dx, 34, c.z + 8);
      wf.rotation.y = 0.42;
      this.group.add(wf);
    });
    await this.createSpiralingKoiSwarm(vault, new THREE.Vector3(c.x, 3, c.z + 18), 10, 20, 38, 0x62e6c0);
  }

  /** NE: 沧江旭日 · 晨霞雁阵图 */
  private buildInkCloudNE(): void {
    const c = new THREE.Vector3(146, 50, -194);
    this.focusPoints.ne.copy(c);
    const sunGeo = new THREE.PlaneGeometry(92, 92);
    this.geos.push(sunGeo);
    const sunMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float disk = smoothstep(0.46, 0.40, r);
          float rays = 0.78 + 0.22 * sin(atan(p.y, p.x) * 16.0 + uTime * 0.5);
          float corona = exp(-pow(max(0.0, r - 0.38) * 3.0, 2.0)) * rays;
          vec3 col = mix(vec3(0.98, 0.62, 0.30), vec3(1.0, 0.94, 0.72), disk + corona * 0.4);
          gl_FragColor = vec4(col * 1.32, clamp(disk * 0.95 + corona * 0.72, 0.0, 0.96));
        }
      `,
    });
    this.mats.push(sunMat);
    const sun = new THREE.Mesh(sunGeo, sunMat);
    sun.position.copy(c);
    sun.rotation.y = -0.6;
    this.group.add(sun);

    this.createFlappingBirdFlock(18, new THREE.Vector3(c.x - 10, c.y - 4, c.z + 16), 44, 30, '#fff4da', '#d48638', 0.26);
  }

  /** SW: 烟雨浮塔 · 墨鲤戏金竹 */
  private async buildInkCloudSW(vault: AssetVault): Promise<void> {
    const c = new THREE.Vector3(-152, 32, 66);
    this.focusPoints.sw.copy(c);
    const [pav, lotus] = await Promise.all([
      vault.instantiate('floating_pavilion_v1', 34, { emissiveHex: 0x386a5a, emissiveIntensity: 0.55, realmTintMode: 'inkcloud_qinglv' }),
      vault.instantiate('crystal_lotus', 12, { emissiveHex: 0x56b89a, emissiveIntensity: 0.62, realmTintMode: 'inkcloud_qinglv' }),
    ]);
    pav.position.set(c.x, 4, c.z);
    lotus.position.set(c.x, -0.4, c.z);
    lotus.scale.set(2.4, 0.6, 2.4);
    this.group.add(pav, lotus);
    await this.createSpiralingKoiSwarm(vault, new THREE.Vector3(c.x, 2, c.z), 10, 24, 32, 0xffcc6e);
    this.createOrbitingSparkField(new THREE.Vector3(c.x, 22, c.z), 64, 36, 36, '#6ae6be', '#f7d87c', 0.52);
  }

  /** SE: 青绿双鹏 · 巡山听松涛 (Sculpted Song Jade-Gold Sky-Phoenix circling cliff pavilion!) */
  private async buildInkCloudSE(vault: AssetVault): Promise<void> {
    const c = new THREE.Vector3(152, 38, 64);
    this.focusPoints.se.copy(c);
    const pav = await vault.instantiate('floating_pavilion', 30, {
      emissiveHex: 0x457c68,
      emissiveIntensity: 0.55,
      realmTintMode: 'inkcloud_qinglv',
    });
    pav.position.set(c.x + 14, 18, c.z + 10);
    this.group.add(pav);

    await this.buildSecondaryWingedTitan(vault, {
      focusKey: 'se',
      length: 36,
      isPhoenix: true,
      wingLModel: 'butterfly_celadon_wing_l',
      wingRModel: 'butterfly_celadon_wing_r',
      wingScale: 135,
      colCore: '#1e5c4e',
      colGlow: '#82f2d2',
      colGold: '#ffe284',
      ribbonA: '#ffe284',
      ribbonB: '#58d4b4',
      curvePts: [
        new THREE.Vector3(122, 26, 42),
        new THREE.Vector3(164, 38, 34),
        new THREE.Vector3(182, 48, 72),
        new THREE.Vector3(156, 44, 102),
        new THREE.Vector3(118, 34, 82),
      ],
      flapHz: 0.34,
      lapRate: 0.032,
    });
  }

  // ==================== REALM 3: CRYSTAL QUADRANT SPECTACLES ====================

  /** NW: 飞天彩练 · 霓裳舞大荒 */
  private buildCrystalNW(): void {
    const c = new THREE.Vector3(-125, 44, -196);
    this.focusPoints.nw.copy(c);
    const ribbonsGroup = new THREE.Group();
    ribbonsGroup.position.copy(c);
    const cols: Array<[string, string]> = [
      ['#ffcb6e', '#df94ff'],
      ['#72f6ee', '#ff96d2'],
      ['#a488ff', '#ffe28a'],
    ];
    cols.forEach(([ca, cb], idx) => {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 48; i++) {
        const u = (i / 48) * Math.PI * 2;
        const r = 34 + idx * 8 + Math.sin(u * 3.0 + idx) * 9;
        pts.push(new THREE.Vector3(Math.cos(u + idx * 2.1) * r, Math.sin(u * 2.0 + idx) * 22, Math.sin(u + idx * 2.1) * r));
      }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 120, 1.35, 8, true);
      this.geos.push(geo);
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: { uTime: { value: 0 }, uA: { value: new THREE.Color(ca) }, uB: { value: new THREE.Color(cb) } },
        vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          precision mediump float;
          uniform float uTime;
          uniform vec3 uA;
          uniform vec3 uB;
          varying vec2 vUv;
          void main() {
            float flow = 0.5 + 0.5 * sin(vUv.x * 26.0 - uTime * 3.2);
            vec3 col = mix(uA, uB, flow);
            gl_FragColor = vec4(col * 1.45, 0.52 + flow * 0.36);
          }
        `,
      });
      this.mats.push(mat);
      ribbonsGroup.add(new THREE.Mesh(geo, mat));
    });
    this.group.add(ribbonsGroup);
    this.createOrbitingSparkField(c, 64, 48, 42, '#ffce7a', '#d896ff', 0.48);
    this.updaters.push((dt) => {
      ribbonsGroup.rotation.y += dt * 0.28;
      ribbonsGroup.rotation.z = Math.sin(ribbonsGroup.rotation.y * 0.7) * 0.16;
    });
  }

  /** NE: 紫晶蜃楼 · 海市浮云城 */
  private async buildCrystalNE(vault: AssetVault): Promise<void> {
    const c = new THREE.Vector3(142, 44, -194);
    this.focusPoints.ne.copy(c);
    const mirage = new THREE.Group();
    mirage.position.copy(c);
    const [pagoda, g1, g2] = await Promise.all([
      vault.instantiate('crystal_pagoda', 58, { emissiveHex: 0x7446b8, emissiveIntensity: 0.75, realmTintMode: 'crystal_liuli' }),
      vault.instantiate('crystal_garden', 28, { emissiveHex: 0x4ca8b8, emissiveIntensity: 0.7, realmTintMode: 'crystal_liuli' }),
      vault.instantiate('crystal_garden', 28, { emissiveHex: 0x8650c4, emissiveIntensity: 0.7, realmTintMode: 'crystal_liuli' }),
    ]);
    pagoda.position.set(0, -18, 0);
    g1.position.set(-28, -4, 14);
    g2.position.set(28, 2, -12);
    mirage.add(pagoda, g1, g2);

    const haloGeo = new THREE.PlaneGeometry(86, 86);
    this.geos.push(haloGeo);
    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float a = atan(p.y, p.x);
          float r1 = exp(-pow((r - 0.84) * 16.0, 2.0));
          float r2 = exp(-pow((r - 0.58) * 18.0, 2.0));
          float petals = smoothstep(0.45, 0.96, cos((a + uTime * 0.35) * 16.0)) * exp(-pow((r - 0.71) * 14.0, 2.0));
          vec3 col = 0.58 + 0.42 * cos(vec3(0.0, 2.09, 4.18) + r * 12.0 - uTime * 0.65);
          gl_FragColor = vec4(col * 1.4, clamp((r1 * 0.85 + r2 * 0.65 + petals * 0.7) * 0.65, 0.0, 0.85));
        }
      `,
    });
    this.mats.push(haloMat);
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.position.set(0, 10, -14);
    halo.rotation.y = -0.62;
    mirage.add(halo);

    this.group.add(mirage);
    this.createOrbitingSparkField(c, 56, 48, 46, '#e6a6ff', '#74f6f0', 0.4);
    this.updaters.push((_dt, time) => {
      mirage.position.y = c.y + Math.sin(time * 0.65) * 3.5;
    });
  }

  /** SW: 琉璃星鲸 · 紫海逐虹游 (Real sculpted 44m Amethyst-Turquoise Crystal Star-Whale!) */
  private async buildCrystalSW(vault: AssetVault): Promise<void> {
    await this.buildSecondaryWingedTitan(vault, {
      focusKey: 'sw',
      length: 44,
      isPhoenix: false,
      wingLModel: 'butterfly_celadon_wing_l',
      wingRModel: 'butterfly_celadon_wing_r',
      wingScale: 132,
      colCore: '#46227a',
      colGlow: '#7ef6ee',
      colGold: '#f2b0ff',
      ribbonA: '#7ef6ee',
      ribbonB: '#e49cff',
      curvePts: [
        new THREE.Vector3(-124, 14, 42),
        new THREE.Vector3(-168, 30, 48),
        new THREE.Vector3(-178, 44, 86),
        new THREE.Vector3(-142, 40, 104),
        new THREE.Vector3(-114, 24, 76),
      ],
      flapHz: 0.27,
      lapRate: 0.028,
    });
  }

  /** SE: 七宝天莲 · 东南净土花 (76m Rotating 3D Layered Blooming Seven-Jewel Sky-Lotus!) */
  private async buildCrystalSE(vault: AssetVault): Promise<void> {
    const c = new THREE.Vector3(156, 30, 64);
    this.focusPoints.se.copy(c);
    const lotusGroup = new THREE.Group();
    lotusGroup.position.copy(c);

    const core = await vault.instantiate('crystal_lotus', 24, {
      emissiveHex: 0xa66eff,
      emissiveIntensity: 0.85,
      realmTintMode: 'crystal_liuli',
    });
    core.position.y = -8;
    lotusGroup.add(core);

    const petalGeo = new THREE.PlaneGeometry(15, 36, 6, 12);
    petalGeo.translate(0, 18, 0);
    this.geos.push(petalGeo);
    const petalMat = new THREE.ShaderMaterial({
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
          vec3 p = position;
          p.z += sin(uv.y * 3.14159) * 5.2 + sin(uTime * 1.4) * uv.y * 2.2;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          float w = abs(vUv.x - 0.5) * 2.0;
          float arch = sin(vUv.y * 3.14159);
          float shape = smoothstep(arch * 0.96, arch * 0.55, w);
          float edgeGlow = smoothstep(0.55, 0.96, w / max(0.05, arch));
          vec3 col = 0.56 + 0.44 * cos(vec3(0.0, 2.09, 4.18) + vUv.y * 4.5 - uTime * 0.5);
          col = mix(col, vec3(1.0, 0.92, 0.68), edgeGlow * 0.72);
          gl_FragColor = vec4(col * 1.38, shape * (0.42 + edgeGlow * 0.48) * smoothstep(0.0, 0.14, vUv.y));
        }
      `,
    });
    this.mats.push(petalMat);

    // 2 concentric tiers of 12 sculpted holographic lotus petals!
    [
      { count: 12, tilt: 0.78, scale: 1.0, y: -4 },
      { count: 12, tilt: 1.15, scale: 1.18, y: -6 },
    ].forEach((tier, tIdx) => {
      for (let i = 0; i < tier.count; i++) {
        const pivot = new THREE.Group();
        pivot.rotation.y = (i / tier.count) * Math.PI * 2 + tIdx * 0.26;
        pivot.position.y = tier.y;
        const m = new THREE.Mesh(petalGeo, petalMat);
        m.rotation.x = tier.tilt;
        m.scale.setScalar(tier.scale);
        pivot.add(m);
        lotusGroup.add(pivot);
      }
    });

    this.group.add(lotusGroup);
    this.createOrbitingSparkField(new THREE.Vector3(c.x, c.y + 12, c.z), 64, 42, 44, '#ffda82', '#e29eff', 0.38);
    this.updaters.push((dt, time) => {
      lotusGroup.rotation.y += dt * 0.16;
      lotusGroup.position.y = c.y + Math.sin(time * 0.6) * 2.5;
    });
  }

  // ==================== REALM 4: TAIJI QUADRANT SPECTACLES ====================

  /** NW: 先天八卦 · 伏羲天盘转 (110m Tilted Rotating Congenital Bagua Sky-Wheel!) */
  private buildTaijiNW(): void {
    const c = new THREE.Vector3(-130, 50, -200);
    this.focusPoints.nw.copy(c);
    const baguaGeo = new THREE.PlaneGeometry(112, 112);
    this.geos.push(baguaGeo);
    const baguaMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x) + uTime * 0.18;
          float oct = cos(ang * 8.0);
          float rOuter = exp(-pow((r - 0.92) * 24.0, 2.0));
          float rMid = exp(-pow((r - 0.62) * 26.0, 2.0));
          float rCore = exp(-pow((r - 0.34) * 24.0, 2.0));
          // Three concentric Bagua trigram bar rings between r=0.66 and r=0.88!
          float b1 = exp(-pow((r - 0.70) * 34.0, 2.0));
          float b2 = exp(-pow((r - 0.78) * 34.0, 2.0));
          float b3 = exp(-pow((r - 0.86) * 34.0, 2.0));
          float segMask = smoothstep(-0.2, 0.35, oct);
          float trigrams = (b1 + b2 + b3) * segMask;
          // Taiji swirl inside r < 0.34
          float taiji = smoothstep(0.34, 0.30, r) * (0.5 + 0.5 * sin(ang * 2.0 + r * 6.0));
          vec3 col = mix(vec3(0.45, 0.76, 1.0), vec3(1.0, 0.84, 0.44), taiji + rOuter + trigrams * 0.65);
          float a = clamp((rOuter * 0.92 + rMid * 0.75 + rCore * 0.85 + trigrams * 0.85 + taiji * 0.45) * 0.78, 0.0, 0.94);
          gl_FragColor = vec4(col * 1.4, a);
        }
      `,
    });
    this.mats.push(baguaMat);
    const wheel = new THREE.Mesh(baguaGeo, baguaMat);
    wheel.position.copy(c);
    wheel.rotation.set(0.24, 0.56, 0);
    this.group.add(wheel);

    const wf = this.createWaterfallMesh(16, 54, '#ffe28e', '#76b4ff');
    wf.position.set(c.x, 24, c.z + 6);
    wf.rotation.y = 0.56;
    this.group.add(wf);
    this.createOrbitingSparkField(c, 58, 56, 44, '#ffe082', '#74b4ff', 0.38);
  }

  /** NE: 混沌星漩 · 创世双星河 (115m Spinning Dual-Arm Cosmic Galaxy Vortex!) */
  private buildTaijiNE(): void {
    const c = new THREE.Vector3(144, 52, -200);
    this.focusPoints.ne.copy(c);
    const galGeo = new THREE.PlaneGeometry(118, 118);
    this.geos.push(galGeo);
    const galMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 } },
      vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);
          float twist = ang * 2.0 + 5.8 * log(r + 0.08) - uTime * 0.65;
          float armYang = pow(max(0.0, 0.5 + 0.5 * cos(twist)), 2.4);
          float armYin = pow(max(0.0, 0.5 + 0.5 * cos(twist + 3.14159)), 2.4);
          float core = exp(-r * 6.0);
          float fade = smoothstep(1.0, 0.12, r);
          vec3 col = vec3(1.0, 0.82, 0.42) * armYang + vec3(0.42, 0.72, 1.0) * armYin + vec3(1.0, 0.96, 0.88) * core * 1.4;
          gl_FragColor = vec4(col * 1.35, clamp((armYang + armYin) * 0.65 * fade + core, 0.0, 0.96));
        }
      `,
    });
    this.mats.push(galMat);
    const galaxy = new THREE.Mesh(galGeo, galMat);
    galaxy.position.copy(c);
    galaxy.rotation.set(0.22, -0.58, 0);
    this.group.add(galaxy);
    this.createOrbitingSparkField(c, 72, 54, 42, '#ffe084', '#6eaaff', 0.68);
  }

  /** SW: 周天星剑 · 玄金护道阵 (16 Monumental Real 2K Celestial Swords orbiting an Obsidian Dragon Pillar!) */
  private async buildTaijiSW(vault: AssetVault): Promise<void> {
    const c = new THREE.Vector3(-154, 34, 66);
    this.focusPoints.sw.copy(c);
    const [pillar, bladeSrc] = await Promise.all([
      vault.instantiate('dragon_pillar', 52, {
        colorTintHex: 0x322e36,
        emissiveHex: 0xa47824,
        emissiveIntensity: 0.68,
        realmTintMode: 'taiji_cosmos',
      }),
      vault.extractInstancedSource('dream_scale_blade', 18, {
        emissiveHex: 0xffc858,
        emissiveIntensity: 1.05,
        metalnessAdd: 0.55,
        realmTintMode: 'taiji_cosmos',
      }),
    ]);
    pillar.position.set(c.x, -2, c.z);
    this.group.add(pillar);

    const swordCount = 16;
    const swords = new THREE.InstancedMesh(bladeSrc.geometry, bladeSrc.material, swordCount);
    swords.frustumCulled = false;
    this.group.add(swords);

    const dummy = new THREE.Object3D();
    this.updaters.push((_dt, time) => {
      for (let i = 0; i < swordCount; i++) {
        const tier = i < 8 ? 0 : 1;
        const idx = i % 8;
        const ang = time * (tier === 0 ? 0.34 : -0.26) + (idx / 8) * Math.PI * 2;
        const r = tier === 0 ? 28 : 42;
        const y = (tier === 0 ? 32 : 44) + Math.sin(time * 1.4 + i) * 4.5;
        dummy.position.set(c.x + Math.cos(ang) * r, y, c.z + Math.sin(ang) * r);
        dummy.rotation.set(0.28, -ang + Math.PI * 0.5, Math.sin(time + i) * 0.15);
        dummy.scale.setScalar(tier === 0 ? 1.15 : 0.92);
        dummy.updateMatrix();
        swords.setMatrixAt(i, dummy.matrix);
      }
      swords.instanceMatrix.needsUpdate = true;
    });
    this.createOrbitingSparkField(new THREE.Vector3(c.x, 36, c.z), 56, 44, 38, '#ffe082', '#7ab8ff', 0.45);
  }

  /** SE: 大梦化蝶 · 穹顶太古蝶 (COLOSSAL 82m Yang-Gold & Yin-Sapphire Primordial Cosmic Phantom Butterfly!) */
  private async buildTaijiSE(vault: AssetVault): Promise<void> {
    const c = new THREE.Vector3(152, 44, 66);
    this.focusPoints.se.copy(c);

    const [bodySrc, wingLSrc, wingRSrc] = await Promise.all([
      vault.loadRaw('butterfly_celadon_body'),
      vault.loadRaw('butterfly_celadon_wing_l'),
      vault.loadRaw('butterfly_indigo_wing_r'),
    ]);

    const makeWingShader = (colCore: string, colGlow: string, colEdge: string) => {
      const m = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uColCore: { value: new THREE.Color(colCore) },
          uColGlow: { value: new THREE.Color(colGlow) },
          uColEdge: { value: new THREE.Color(colEdge) },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          varying vec3 vNormalV;
          varying vec3 vViewP;
          varying vec3 vLocalP;
          void main() {
            vec3 p = position;
            vLocalP = p;
            float span = clamp(abs(p.x) / 0.175, 0.0, 1.0);
            p.y += sin(uTime * 1.9 - span * 2.8) * span * span * 0.025;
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
          uniform vec3 uColEdge;
          varying vec3 vNormalV;
          varying vec3 vViewP;
          varying vec3 vLocalP;
          void main() {
            float fres = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewP))), 1.5);
            float vein = pow(0.5 + 0.5 * sin(vLocalP.x * 64.0 + vLocalP.z * 52.0 - uTime * 2.2), 3.5);
            vec3 col = mix(uColCore, uColGlow, fres * 0.8 + vein * 0.45);
            col += uColEdge * (pow(fres, 2.0) * 0.95 + vein * 0.55);
            gl_FragColor = vec4(col * 1.4, clamp(0.48 + fres * 0.52 + vein * 0.25, 0.0, 0.95));
          }
        `,
      });
      this.mats.push(m);
      return m;
    };

    const yangMat = makeWingShader('#885c14', '#ffe48c', '#fff9de');
    const yinMat = makeWingShader('#142f74', '#72b6ff', '#e4f2ff');

    const bRoot = new THREE.Group();
    bRoot.position.copy(c);
    // Face grandly toward the central Taiji sanctuary with an aristocratic 24 deg upward poise!
    bRoot.rotation.set(0.42, -2.35, 0);

    const bodyClone = bodySrc.scene.clone(true);
    bodyClone.scale.setScalar(220);
    bodyClone.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.material = yangMat;
        m.frustumCulled = false;
      }
    });

    const wLClone = wingLSrc.scene.clone(true);
    const wRClone = wingRSrc.scene.clone(true);
    wLClone.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.material = yangMat;
        m.frustumCulled = false;
      }
    });
    wRClone.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.material = yinMat;
        m.frustumCulled = false;
      }
    });

    const wingL = new THREE.Group();
    const wingR = new THREE.Group();
    wingL.scale.setScalar(240);
    wingR.scale.setScalar(240);
    wingL.add(wLClone);
    wingR.add(wRClone);
    bRoot.add(bodyClone, wingL, wingR);
    this.group.add(bRoot);

    this.createOrbitingSparkField(c, 78, 52, 46, '#ffe288', '#78baff', 0.36);
    this.updaters.push((_dt, time) => {
      const flap = Math.sin(time * 1.45) * 0.54 + 0.16;
      wingL.rotation.z = -flap;
      wingR.rotation.z = flap;
      bRoot.position.y = c.y + Math.sin(time * 1.45 - 0.8) * 3.8;
      this.focusPoints.se.copy(bRoot.position);
    });
  }

  public update(dt: number, time: number): void {
    for (const m of this.mats) {
      if (m.uniforms.uTime) m.uniforms.uTime.value = time;
    }
    for (const fn of this.updaters) {
      fn(dt, time);
    }

    if (this.secondaryTitan) {
      const rig = this.secondaryTitan;
      const u0 = (time * rig.lapRate) % 1.0;
      const u1 = (u0 + 0.015) % 1.0;
      const u2 = (u0 + 0.032) % 1.0;
      rig.curve.getPointAt(u0, this.tmpP0);
      rig.curve.getPointAt(u1, this.tmpP1);
      rig.curve.getPointAt(u2, this.tmpP2);

      const beat = time * rig.flapHz * Math.PI * 2.0;
      const flapAngle = Math.sin(beat) * 0.38 + 0.08;
      const flex = -Math.cos(beat) * 0.9;
      this.tmpP0.y += Math.max(0, -Math.cos(beat)) * 0.9;

      this.tmpT0.subVectors(this.tmpP1, this.tmpP0).setY(0).normalize();
      this.tmpT1.subVectors(this.tmpP2, this.tmpP1).setY(0).normalize();
      this.tmpCross.crossVectors(this.tmpT0, this.tmpT1);
      const targetBank = THREE.MathUtils.clamp(this.tmpCross.y * 3.6, -0.26, 0.26);
      rig.smoothBank = THREE.MathUtils.lerp(rig.smoothBank, targetBank, 0.08);

      rig.root.position.copy(this.tmpP0);
      rig.root.lookAt(this.tmpP1);
      rig.root.rotateZ(rig.smoothBank);
      rig.wingL.rotation.z = -flapAngle;
      rig.wingR.rotation.z = flapAngle;
      rig.wingMat.uniforms.uWingFlex.value = flex;
      rig.root.updateWorldMatrix(true, true);

      const tL = this.tmpW.copy(rig.wingTipL).applyMatrix4(rig.wingL.matrixWorld).clone();
      const tR = this.tmpW.copy(rig.wingTipR).applyMatrix4(rig.wingR.matrixWorld).clone();
      const tail = this.tmpW.copy(rig.tailTip).applyMatrix4(rig.root.matrixWorld).clone();
      rig.ribbonL.push(tL, time);
      rig.ribbonR.push(tR, time);
      rig.ribbonTail.push(tail, time);

      this.focusPoints[rig.focusKey].copy(this.tmpP0);
    }
  }

  public dispose(): void {
    this.ribbons.forEach((r) => r.dispose());
    this.geos.forEach((g) => g.dispose());
    this.mats.forEach((m) => m.dispose());
    AssetVault.disposeSubtree(this.group);
  }
}
