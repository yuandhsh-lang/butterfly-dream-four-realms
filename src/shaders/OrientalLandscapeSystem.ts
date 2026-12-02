import * as THREE from 'three';
import { RealmId } from '../types';
import { REALM_SKY_CONFIGS } from './ChineseSkyShader';
import { AssetVault } from '../core/AssetVault';

/**
 * World-Class AAA Chinese Distant Vista System (v4.4 — ZERO flat low-poly triangle cutouts!)
 * Inspired by 《黑神话：悟空》 × 《逆水寒》 × 《原神》沉玉谷 × 《千里江山图》 × 敦煌壁画:
 * 1. Seamless 360° AAA Matte-Painted Panoramic Horizon Backdrop (640m cylinder with custom GLSL
 *    atmospheric mist, twinkling cliffside temple lights, seamless sky-dome dissolve & bespoke
 *    Dunhuang Liuli crystal mineral re-grading for Realm 3)
 * 2. Real 3D Sculpted Distant Skyline Ring (165m–255m InstancedMesh of actual 2K Lux3D peaks,
 *    floating palaces, crystal pagodas & primordial monoliths for genuine 3D parallax!)
 * 3. Billowing Multi-Layer Sea of Clouds (云海) curling between the 3D skyline and far ridges
 * 4. Dunhuang Apsara Flowing Silk Light Ribbons & Cascading Celestial Waterfalls
 */
export class OrientalLandscapeSystem {
  public readonly group = new THREE.Group();
  private readonly realm: RealmId;
  private readonly animatedShaders: THREE.ShaderMaterial[] = [];
  private panoramaMesh: THREE.Mesh | null = null;
  private panoramaTex: THREE.Texture | null = null;
  private cloudMesh: THREE.InstancedMesh | null = null;
  private readonly cloudSeeds: Array<{ basePos: THREE.Vector3; scale: THREE.Vector3; speed: number; phase: number }> = [];
  private readonly dummy = new THREE.Object3D();

  constructor(realm: RealmId, cloudCount = 120) {
    this.realm = realm;
    this.group.name = `OrientalLandscape_${realm}`;
    this.buildPanoramicMatteVista(realm);
    this.buildCloudSea(realm, cloudCount);
    if (realm === 'starsea' || realm === 'crystal' || realm === 'taiji') {
      this.buildDunhuangSilkRibbons(realm);
    }
  }

  /**
   * Layer 1: Seamless 360° AAA Matte-Painted Distant Horizon Cylinder
   * Completely replaces primitive low-poly mountain triangles with museum-grade painted cliffs,
   * glowing cliffside palaces, Song 斧劈皴 rock strata, waterfalls & rolling sea of clouds!
   */
  private buildPanoramicMatteVista(realm: RealmId): void {
    const sky = REALM_SKY_CONFIGS[realm];
    const texFile: Record<RealmId, string> = {
      starsea: '/assets/panoramas/starsea_horizon.jpg',
      inkcloud: '/assets/panoramas/inkcloud_horizon.jpg',
      // Realm 3 uses the crisp sculpted karst/temple/waterfall panorama transformed in real-time GLSL
      // into a bespoke Dunhuang amethyst-emerald-gold crystal sanctuary (horizontally mirrored + phase-shifted!)
      crystal: '/assets/panoramas/starsea_horizon.jpg',
      taiji: '/assets/panoramas/taiji_horizon.jpg',
    };

    const loader = new THREE.TextureLoader();
    const tex = loader.load(texFile[realm]);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.MirroredRepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    this.panoramaTex = tex;

    // Tall 360° panoramic band preserving natural 16:9 aspect ratio across 3 mirrored 120° spans
    const radius = 640;
    const height = realm === 'taiji' ? 320 : 350;
    const geo = new THREE.CylinderGeometry(radius, radius, height, 96, 1, true);

    const modeIdx = realm === 'starsea' ? 0 : realm === 'inkcloud' ? 1 : realm === 'crystal' ? 2 : 3;
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      uniforms: {
        uMap: { value: tex },
        uTime: { value: 0 },
        uMode: { value: modeIdx },
        uHorizonColor: { value: sky.horizonColor.clone() },
        uZenithColor: { value: sky.zenithColor.clone() },
        uUvRepeatX: { value: realm === 'taiji' ? 2.0 : 3.0 },
        uUvOffsetX: { value: realm === 'crystal' ? 0.58 : 0.12 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform sampler2D uMap;
        uniform float uTime;
        uniform float uMode;
        uniform vec3 uHorizonColor;
        uniform vec3 uZenithColor;
        uniform float uUvRepeatX;
        uniform float uUvOffsetX;
        varying vec2 vUv;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
          return fract(p.x * p.y);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        float fbm(vec2 p) {
          float v = 0.0;
          float a = 0.5;
          for (int i = 0; i < 3; i++) {
            v += a * noise2(p);
            p = p * 2.05 + vec2(7.3, 13.1);
            a *= 0.5;
          }
          return v;
        }

        void main() {
          // Mathematically seamless horizontal mirrored panoramic UV (ZERO seam!)
          float rawU = vUv.x * uUvRepeatX + uUvOffsetX;
          float mirrorU = abs(fract(rawU * 0.5) * 2.0 - 1.0);
          if (uMode > 1.5 && uMode < 2.5) {
            mirrorU = 1.0 - mirrorU; // Reverse silhouette rhythm for Realm 3 Crystal!
          }
          float sampleV = clamp(vUv.y, 0.01, 0.99);
          vec3 col = texture2D(uMap, vec2(mirrorU, sampleV)).rgb;

          // Dynamic drifting atmospheric mist & soft mountain-foot haze
          float mistNoise = fbm(vec2(vUv.x * 16.0 - uTime * 0.025, vUv.y * 7.5));
          float footMist = smoothstep(0.32, 0.06, vUv.y);

          if (uMode < 0.5) {
            // Realm 1 StarSea: deepen indigo chiaroscuro + softly twinkle distant Tang pavilion candlelight!
            float warmLantern = smoothstep(0.55, 0.92, col.r - col.b * 0.65);
            float twinkle = 0.85 + 0.35 * sin(uTime * 3.4 + mirrorU * 48.0);
            col += vec3(0.98, 0.72, 0.30) * warmLantern * twinkle * 0.32;
            col = mix(col, uHorizonColor * 0.92, footMist * 0.52 + mistNoise * footMist * 0.25);
          } else if (uMode < 1.5) {
            // Realm 2 InkCloud: preserve authentic 《千里江山图》 malachite/azurite clarity + warm sunlit drifting cloud sea
            col = mix(col, uHorizonColor * 1.02, footMist * 0.42 + mistNoise * 0.14 * footMist);
          } else if (uMode < 2.5) {
            // Realm 3 Crystal Mirage: transform into Dunhuang amethyst-emerald-gold crystalline mountain sanctuary!
            float luma = dot(col, vec3(0.299, 0.587, 0.114));
            float warmGold = smoothstep(0.45, 0.88, col.r - col.b * 0.55);
            float cyanGlow = smoothstep(0.32, 0.75, col.g - col.r * 0.5);
            vec3 amethystDark = vec3(0.11, 0.07, 0.24);
            vec3 violetMid = vec3(0.30, 0.20, 0.54);
            vec3 emeraldJade = vec3(0.36, 0.84, 0.82);
            vec3 crystalCol = mix(amethystDark, violetMid, smoothstep(0.06, 0.48, luma));
            crystalCol = mix(crystalCol, emeraldJade, clamp(cyanGlow * 0.65 + smoothstep(0.48, 0.85, luma) * 0.45, 0.0, 0.85));
            // Subtle shimmering crystalline vein iridescence across cliffs & waterfalls
            float prismShimmer = 0.5 + 0.5 * sin(mirrorU * 36.0 + vUv.y * 24.0 - uTime * 1.6);
            crystalCol += vec3(0.72, 0.48, 0.95) * prismShimmer * smoothstep(0.2, 0.65, luma) * 0.16;
            // Warm Dunhuang golden cliff-pagoda candlelight
            float twinkle = 0.85 + 0.35 * sin(uTime * 3.1 + mirrorU * 42.0);
            crystalCol += vec3(1.0, 0.80, 0.44) * warmGold * twinkle * 0.85;
            col = mix(crystalCol, uHorizonColor * 0.95, footMist * 0.55 + mistNoise * footMist * 0.22);
          } else {
            // Realm 4 Taiji: pulse the molten-gold Daoist energy veins on the distant obsidian monoliths!
            float goldVein = smoothstep(0.38, 0.82, col.r - col.b * 0.6);
            float pulse = 0.75 + 0.38 * sin(uTime * 2.2 + mirrorU * 22.0);
            col += vec3(1.0, 0.76, 0.34) * goldVein * pulse * 0.38;
            col = mix(col, uHorizonColor * 0.88, footMist * 0.55);
          }

          // Smooth top fade ABOVE the mountain peaks (0.74..0.96) so peaks stay 100% crisp while sky blends seamlessly into 3D SkyDome!
          float topFade = smoothstep(0.96, 0.74, vUv.y);
          // Smooth bottom fade into mirror water horizon (calibrated per-realm to match matte horizon line)
          float botFade = uMode > 2.5 ? smoothstep(0.24, 0.38, vUv.y) : smoothstep(0.02, 0.16, vUv.y);
          float alpha = topFade * botFade;

          gl_FragColor = vec4(col, alpha);
        }
      `,
    });

    this.animatedShaders.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.name = `PanoramicMatteVista_${realm}`;
    // Calibrated so each realm's painted horizon sits seamlessly right at y = 0 mirror water level!
    mesh.position.y = realm === 'taiji' ? 46 : 102;
    mesh.renderOrder = -4;
    mesh.frustumCulled = false;
    this.panoramaMesh = mesh;
    this.group.add(mesh);
  }

  /**
   * Layer 2: Real 3D Sculpted Distant Skyline Landmarks Ring (165m–260m)
   * Uses InstancedMesh of our REAL 2K sculpted Lux3D models so players experience genuine 3D parallax
   * of towering peaks, floating palaces, crystal pagodas & monoliths bridging mid-ground to horizon!
   */
  public async attachSculptedDistantSkyline(vault: AssetVault): Promise<void> {
    const placeRing = async (
      modelName: string,
      targetHeight: number,
      specs: Array<{ pos: THREE.Vector3; rotY: number; rotZ?: number; scale: number }>,
      opts: Parameters<AssetVault['extractInstancedSource']>[2]
    ) => {
      const { geometry, material } = await vault.extractInstancedSource(modelName, targetHeight, opts);
      const inst = new THREE.InstancedMesh(geometry, material, specs.length);
      inst.name = `DistantSkyline_${modelName}`;
      inst.frustumCulled = false;
      specs.forEach((s, i) => {
        this.dummy.position.copy(s.pos);
        this.dummy.rotation.set(0, s.rotY, s.rotZ ?? 0);
        this.dummy.scale.setScalar(s.scale);
        this.dummy.updateMatrix();
        inst.setMatrixAt(i, this.dummy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      this.group.add(inst);
    };

    if (this.realm === 'starsea') {
      // 10 monumental distant lapis-jade karst mountain cliffs + 6 distant misty floating Tang palaces!
      const peaks: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.25;
        // Leave central front vista (-Z) gracefully framed by flanking peaks
        const r = 195 + (i % 3) * 28;
        peaks.push({
          pos: new THREE.Vector3(Math.cos(a) * r, -10 + (i % 2) * 6, Math.sin(a) * r - 30),
          rotY: a * 1.3,
          scale: 0.9 + (i % 3) * 0.22,
        });
      }
      await placeRing('ink_mountain_complex', 78, peaks, {
        colorTintHex: 0x3b5878,
        emissiveHex: 0x10243d,
        emissiveIntensity: 0.42,
        roughnessScale: 0.9,
        realmTintMode: 'starsea',
      });

      const palaces: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.52;
        const r = 175 + (i % 2) * 38;
        // Grounded cleanly at water/cliff horizon (y = -1.5) instead of floating mid-air!
        palaces.push({
          pos: new THREE.Vector3(Math.cos(a) * r, -1.5, Math.sin(a) * r - 34),
          rotY: -a,
          scale: 1.05 + (i % 2) * 0.25,
        });
      }
      await placeRing('floating_pavilion_v1', 34, palaces, {
        emissiveHex: 0x6b4a1e,
        emissiveIntensity: 0.55,
        realmTintMode: 'starsea',
      });
    } else if (this.realm === 'inkcloud') {
      // 12 towering Song Dynasty 《千里江山图》 Qinglv peaks ringing the distant sea of clouds!
      const peaks: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.18;
        const r = 185 + (i % 3) * 32;
        peaks.push({
          pos: new THREE.Vector3(Math.cos(a) * r, -8 + (i % 3) * 5, Math.sin(a) * r - 34),
          rotY: a * 1.7,
          scale: 0.88 + (i % 4) * 0.2,
        });
      }
      await placeRing('ink_mountain_complex', 86, peaks, {
        colorTintHex: 0x89aba0,
        emissiveHex: 0x264440,
        emissiveIntensity: 0.32,
        roughnessScale: 0.88,
        realmTintMode: 'inkcloud_qinglv',
      });
    } else if (this.realm === 'crystal') {
      // 8 distant amethyst-emerald crystal pagodas + 8 floating crystal sky-gardens ringing the Dunhuang Pure Land!
      const pagodas: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
      const gardens: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + 0.36;
        const rP = 205 + (i % 2) * 32;
        pagodas.push({
          pos: new THREE.Vector3(Math.cos(a) * rP, -4 + (i % 3) * 8, Math.sin(a) * rP - 38),
          rotY: a,
          scale: 0.82 + (i % 3) * 0.18,
        });
        const aG = a + Math.PI / 8;
        const rG = 168 + (i % 3) * 24;
        gardens.push({
          pos: new THREE.Vector3(Math.cos(aG) * rG, 18 + (i % 3) * 12, Math.sin(aG) * rG - 36),
          rotY: -aG,
          scale: 0.9 + (i % 2) * 0.25,
        });
      }
      await placeRing('crystal_pagoda', 58, pagodas, {
        colorTintHex: 0x9b86d6,
        emissiveHex: 0x4b2f7a,
        emissiveIntensity: 0.5,
        realmTintMode: 'crystal_liuli',
      });
      await placeRing('crystal_garden', 28, gardens, {
        colorTintHex: 0x88c8d8,
        emissiveHex: 0x3b2860,
        emissiveIntensity: 0.44,
        realmTintMode: 'crystal_liuli',
      });
    } else {
      // Realm 4 Taiji: 10 distant obsidian primordial spires + 6 floating celestial monolith pillars!
      const spires: Array<{ pos: THREE.Vector3; rotY: number; scale: number }> = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 + 0.3;
        const r = 215 + (i % 2) * 35;
        spires.push({
          pos: new THREE.Vector3(Math.cos(a) * r, -12 + (i % 3) * 6, Math.sin(a) * r - 46),
          rotY: a * 1.4,
          scale: 0.78 + (i % 3) * 0.22,
        });
      }
      await placeRing('ink_mountain_complex', 68, spires, {
        colorTintHex: 0x262630,
        emissiveHex: 0x453114,
        emissiveIntensity: 0.45,
        roughnessScale: 0.72,
        metalnessAdd: 0.22,
        realmTintMode: 'taiji_cosmos',
      });

      const monoliths: Array<{ pos: THREE.Vector3; rotY: number; rotZ: number; scale: number }> = [];
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.12;
        const r = 165 + (i % 2) * 28;
        // Grounded monumental primordial obelisk pillars rising solidly out of the obsidian sea!
        monoliths.push({
          pos: new THREE.Vector3(Math.cos(a) * r, -2.0, Math.sin(a) * r - 46),
          rotY: a,
          rotZ: (i % 2 === 0 ? 1 : -1) * 0.06,
          scale: 1.55,
        });
      }
      await placeRing('dragon_pillar', 28, monoliths, {
        colorTintHex: 0x36323a,
        emissiveHex: 0x6b4e1e,
        emissiveIntensity: 0.48,
        realmTintMode: 'taiji_cosmos',
      });
    }
  }

  private createSoftCloudTexture(): THREE.CanvasTexture {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, size, size);

    // Multi-lobe painterly Chinese auspicious cloud puff (祥云团)
    const puffs = [
      { x: 128, y: 136, r: 90, a: 0.55 },
      { x: 86, y: 142, r: 68, a: 0.45 },
      { x: 172, y: 142, r: 66, a: 0.45 },
      { x: 118, y: 108, r: 62, a: 0.48 },
      { x: 152, y: 114, r: 54, a: 0.42 },
    ];
    for (const p of puffs) {
      const grad = ctx.createRadialGradient(p.x, p.y, 4, p.x, p.y, p.r);
      grad.addColorStop(0, `rgba(255, 250, 240, ${p.a})`);
      grad.addColorStop(0.55, `rgba(240, 232, 218, ${p.a * 0.45})`);
      grad.addColorStop(1, 'rgba(240, 232, 218, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  private buildCloudSea(realm: RealmId, count: number): void {
    const tex = this.createSoftCloudTexture();
    const tintMap: Record<RealmId, { color: string; opacity: number; yBase: number }> = {
      starsea: { color: '#6b94bd', opacity: 0.34, yBase: 6.0 },
      inkcloud: { color: '#f3ead6', opacity: 0.64, yBase: 5.0 },
      crystal: { color: '#9c86d4', opacity: 0.36, yBase: 5.5 },
      taiji: { color: '#786c66', opacity: 0.24, yBase: 4.0 },
    };
    const cfg = tintMap[realm];

    const geo = new THREE.PlaneGeometry(1, 1);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: new THREE.Color(cfg.color),
      transparent: true,
      opacity: cfg.opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.name = 'CloudSeaInstanced';
    mesh.frustumCulled = false;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (i % 7) * 0.31;
      const band = i % 3;
      const dist = band === 0 ? 64 + (i % 19) * 3.4 : band === 1 ? 132 + (i % 23) * 4.8 : 225 + (i % 17) * 7.2;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist - 30;
      const y = cfg.yBase + band * 6.5 + Math.sin(i * 1.7) * 4.5;
      const sx = 42 + (i % 11) * 7.5 + band * 24;
      const sy = sx * (0.4 + (i % 5) * 0.05);

      const basePos = new THREE.Vector3(x, y, z);
      const scale = new THREE.Vector3(sx, sy, 1);
      this.cloudSeeds.push({
        basePos,
        scale,
        speed: 0.14 + (i % 7) * 0.04,
        phase: i * 0.83,
      });

      this.dummy.position.copy(basePos);
      this.dummy.scale.copy(scale);
      this.dummy.lookAt(0, y + 6, 30);
      this.dummy.updateMatrix();
      mesh.setMatrixAt(i, this.dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    this.cloudMesh = mesh;
    this.group.add(mesh);
  }

  /** Dunhuang Apsara celestial flowing silk light ribbons */
  private buildDunhuangSilkRibbons(realm: RealmId): void {
    const ribbonConfigs =
      realm === 'crystal'
        ? [
            { center: new THREE.Vector3(0, 26, -54), radius: 28, heightAmp: 12, colorA: '#6ee2dc', colorB: '#e8b66c' },
            { center: new THREE.Vector3(0, 34, -54), radius: 36, heightAmp: 16, colorA: '#c699ff', colorB: '#f5d996' },
          ]
        : realm === 'taiji'
          ? [
              { center: new THREE.Vector3(0, 24, -46), radius: 34, heightAmp: 10, colorA: '#f5d388', colorB: '#fff8e8' },
              { center: new THREE.Vector3(0, 24, -46), radius: 34, heightAmp: -10, colorA: '#6699ff', colorB: '#dceaff' },
            ]
          : [
              { center: new THREE.Vector3(10, 32, -72), radius: 42, heightAmp: 14, colorA: '#d9a441', colorB: '#6bc4be' },
            ];

    ribbonConfigs.forEach((rc, idx) => {
      const pts: THREE.Vector3[] = [];
      const steps = 64;
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * Math.PI * 2;
        const r = rc.radius + Math.sin(t * 2.0 + idx) * 7.5;
        pts.push(
          new THREE.Vector3(
            rc.center.x + Math.cos(t + idx * Math.PI) * r,
            rc.center.y + Math.sin(t * 2.0) * rc.heightAmp,
            rc.center.z + Math.sin(t + idx * Math.PI) * r
          )
        );
      }
      const curve = new THREE.CatmullRomCurve3(pts, true);
      const geo = new THREE.TubeGeometry(curve, 128, 0.55, 6, true);
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color(rc.colorA) },
          uColorB: { value: new THREE.Color(rc.colorB) },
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
            float flow = 0.5 + 0.5 * sin(vUv.x * 24.0 - uTime * 2.2);
            float pulse = smoothstep(0.1, 0.9, sin(vUv.x * 6.28318 - uTime * 0.55) * 0.5 + 0.5);
            vec3 col = mix(uColorA, uColorB, flow);
            float alpha = (0.14 + 0.36 * pulse) * (0.4 + 0.6 * flow);
            gl_FragColor = vec4(col * 1.15, alpha);
          }
        `,
      });
      this.animatedShaders.push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      this.group.add(mesh);
    });
  }

  /** Add a glowing cascading waterfall ribbon (for Floating Palace & Ink Mountain cliffs) */
  public addWaterfall(topPos: THREE.Vector3, width: number, height: number, tintHex = '#b8e8ea'): void {
    const geo = new THREE.PlaneGeometry(width, height, 6, 20);
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uTint: { value: new THREE.Color(tintHex) },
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
        uniform vec3 uTint;
        void main() {
          float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
          float vert = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.85, vUv.y);
          float streak1 = 0.5 + 0.5 * sin(vUv.x * 22.0 + sin(vUv.y * 10.0 + uTime * 4.5));
          float streak2 = 0.5 + 0.5 * sin(vUv.y * 18.0 + uTime * 6.2 + vUv.x * 9.0);
          float alpha = edge * vert * (0.28 + 0.55 * streak1 * streak2);
          gl_FragColor = vec4(uTint * (0.95 + 0.45 * streak2), alpha);
        }
      `,
    });
    this.animatedShaders.push(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(topPos.x, topPos.y - height * 0.5, topPos.z);
    this.group.add(mesh);
  }

  public update(time: number, cameraPos: THREE.Vector3): void {
    for (const s of this.animatedShaders) {
      s.uniforms.uTime.value = time;
    }
    if (this.panoramaMesh) {
      // Subtle horizon parallax following player XZ so the mountain vista feels miles distant forever!
      this.panoramaMesh.position.x = cameraPos.x * 0.86;
      this.panoramaMesh.position.z = cameraPos.z * 0.86;
    }
    if (this.cloudMesh) {
      for (let i = 0; i < this.cloudSeeds.length; i++) {
        const c = this.cloudSeeds[i];
        const driftX = Math.sin(time * c.speed * 0.35 + c.phase) * 6.0;
        const driftY = Math.cos(time * c.speed * 0.25 + c.phase) * 1.4;
        this.dummy.position.set(c.basePos.x + driftX, c.basePos.y + driftY, c.basePos.z);
        this.dummy.scale.copy(c.scale);
        this.dummy.lookAt(cameraPos.x, this.dummy.position.y + 3, cameraPos.z);
        this.dummy.updateMatrix();
        this.cloudMesh.setMatrixAt(i, this.dummy.matrix);
      }
      this.cloudMesh.instanceMatrix.needsUpdate = true;
    }
  }

  public dispose(): void {
    this.panoramaTex?.dispose();
    this.group.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        const mat = m.material as THREE.MeshBasicMaterial;
        if (mat.map && mat.map !== this.panoramaTex) mat.map.dispose();
        mat.dispose();
      }
    });
  }
}
