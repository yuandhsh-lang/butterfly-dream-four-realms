import * as THREE from 'three';
import { RealmId } from '../types';
import { REALM_SKY_CONFIGS } from './ChineseSkyShader';

/**
 * High-Craft 1024px Realm-Specific Engraved Sanctuary Ground Mandala & Ceremonial Causeway Texture:
 * - StarSea: 二十八宿星盘金纹 + 汉白玉莲瓣御道纹
 * - InkCloud: 宋画水墨涟漪 + 青绿云水池底金丝纹
 * - Crystal: 敦煌七宝八角宝相花鎏金莲池地纹
 * - Taiji: 完整先天八卦（乾坤震巽坎离艮兑）+ 河图星阵玉坛
 */
function createEngravedSanctuaryTexture(realm: RealmId): THREE.CanvasTexture {
  const size = 1024;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  if (realm === 'starsea') {
    // Twenty-Eight Mansions Astronomical Jade Disc + Radial Golden Starlight Lines + Lotus Petals
    ctx.strokeStyle = 'rgba(245, 211, 136, 0.85)';
    ctx.lineWidth = 3.5;
    [465, 420, 345, 250, 145].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    // 28 radial star-mansion divisions
    ctx.lineWidth = 2;
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      ctx.strokeStyle = i % 7 === 0 ? 'rgba(255, 224, 150, 0.9)' : 'rgba(110, 216, 212, 0.52)';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 145, cy + Math.sin(a) * 145);
      ctx.lineTo(cx + Math.cos(a) * 465, cy + Math.sin(a) * 465);
      ctx.stroke();
      // Star nodes along outer mansion ring
      ctx.fillStyle = 'rgba(255, 240, 196, 0.88)';
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 382, cy + Math.sin(a) * 382, i % 7 === 0 ? 5.5 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    // 12-petal carved jade lotus medallion in the center
    ctx.strokeStyle = 'rgba(245, 211, 136, 0.78)';
    ctx.lineWidth = 3;
    for (let p = 0; p < 12; p++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((p / 12) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(0, -52);
      ctx.quadraticCurveTo(38, -120, 0, -238);
      ctx.quadraticCurveTo(-38, -120, 0, -52);
      ctx.stroke();
      ctx.restore();
    }
    // Central ceremonial jade walkway leading from south (+Z) to north (-Z)
    ctx.strokeStyle = 'rgba(245, 211, 136, 0.55)';
    ctx.lineWidth = 4;
    ctx.strokeRect(cx - 56, 40, 112, size - 80);
  } else if (realm === 'inkcloud') {
    // Painterly Song Dynasty Ink-Ripple & Golden-Cloud Courtyard Medallion
    [460, 390, 310, 225, 140].forEach((r, idx) => {
      ctx.strokeStyle = idx % 2 === 0 ? 'rgba(232, 198, 120, 0.72)' : 'rgba(92, 186, 166, 0.62)';
      ctx.lineWidth = idx === 0 ? 5 : 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    // 7 Flowing Guqin soundwave chords cutting longitudinally across the sanctuary floor
    for (let s = -3; s <= 3; s++) {
      ctx.strokeStyle = 'rgba(240, 212, 140, 0.55)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + s * 18, 60);
      ctx.lineTo(cx + s * 18, size - 60);
      ctx.stroke();
    }
    // Auspicious cloud-scroll motifs around perimeter
    ctx.strokeStyle = 'rgba(116, 214, 192, 0.65)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 16; i++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((i / 16) * Math.PI * 2);
      ctx.beginPath();
      ctx.arc(0, -350, 26, Math.PI * 0.2, Math.PI * 1.45);
      ctx.stroke();
      ctx.restore();
    }
  } else if (realm === 'crystal') {
    // Dunhuang Eight-Sided Golden Baoxianghua Lotus Sanctuary Pool Floor!
    ctx.strokeStyle = 'rgba(245, 211, 136, 0.92)';
    ctx.lineWidth = 5;
    [460, 412, 318, 200].forEach((r) => {
      ctx.beginPath();
      for (let i = 0; i <= 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    });
    // 16 Ornate Dunhuang Lotus Petals + Jewel Dots
    for (let p = 0; p < 16; p++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((p / 16) * Math.PI * 2);
      ctx.strokeStyle = p % 2 === 0 ? 'rgba(255, 224, 146, 0.85)' : 'rgba(128, 240, 232, 0.72)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, -76);
      ctx.quadraticCurveTo(46, -180, 0, -305);
      ctx.quadraticCurveTo(-46, -180, 0, -76);
      ctx.stroke();
      ctx.fillStyle = 'rgba(218, 166, 255, 0.82)';
      ctx.beginPath();
      ctx.arc(0, -365, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Full Classic Engraved Primordial Bagua (先天八卦: 乾坤震巽坎离艮兑) + Hetu Star Dots
    ctx.strokeStyle = 'rgba(245, 211, 136, 0.94)';
    ctx.lineWidth = 5;
    [470, 442, 336, 286, 178].forEach((r) => {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    const trigrams = [
      [1, 1, 1], // 乾
      [0, 1, 1], // 兑
      [1, 0, 1], // 离
      [0, 0, 1], // 震
      [0, 0, 0], // 坤
      [1, 0, 0], // 艮
      [0, 1, 0], // 坎
      [1, 1, 0], // 巽
    ];
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle);
      const bars = trigrams[i];
      bars.forEach((solid, bIdx) => {
        const y = -356 - bIdx * 24;
        ctx.fillStyle = 'rgba(250, 224, 152, 0.92)';
        if (solid) {
          ctx.fillRect(-54, y, 108, 12);
        } else {
          ctx.fillRect(-54, y, 45, 12);
          ctx.fillRect(9, y, 45, 12);
        }
      });
      ctx.strokeStyle = 'rgba(245, 211, 136, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -178);
      ctx.lineTo(0, -336);
      ctx.stroke();
      ctx.restore();
    }

    // Center Taiji Yin-Yang swirl
    ctx.beginPath();
    ctx.arc(cx, cy, 172, -Math.PI / 2, Math.PI / 2);
    ctx.arc(cx, cy + 86, 86, Math.PI / 2, -Math.PI / 2, true);
    ctx.arc(cx, cy - 86, 86, Math.PI / 2, -Math.PI / 2, false);
    ctx.fillStyle = 'rgba(248, 232, 194, 0.62)';
    ctx.fill();

    ctx.fillStyle = 'rgba(18, 22, 34, 0.92)';
    ctx.beginPath();
    ctx.arc(cx, cy - 86, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(252, 238, 200, 0.92)';
    ctx.beginPath();
    ctx.arc(cx, cy + 86, 26, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/**
 * World-Class AAA Celestial Mirror Ground-Sea Shader (v6.0):
 * - Jewel-deep Fresnel mirror water with realm-specific sky/landmark shimmer reflections
 * - Dancing Voronoi underwater golden-jade caustics (水底流光焦散)
 * - 1024px Engraved Realm Sanctuary Mandalas & Ceremonial Causeway Medallions in ALL 4 realms!
 * - Motion-Reactive Golden-Jade Lotus Ground Halo that dynamically blooms & glides directly
 *   underneath the butterfly wherever you fly ("随运动而动的地面光阵"!)
 * - Live concentric butterfly wake ripples + Wingbeat Spirit Pulse shockwave ring!
 */
export class JadeMirrorWater {
  public readonly mesh: THREE.Mesh;
  public readonly material: THREE.ShaderMaterial;
  private readonly sanctuaryTex: THREE.CanvasTexture;
  private readonly ripples: THREE.Vector4[] = [];
  private rippleCursor = 0;
  private lastRipplePos = new THREE.Vector3(999, 999, 999);

  constructor(realm: RealmId, yLevel = 0) {
    const sky = REALM_SKY_CONFIGS[realm];
    for (let i = 0; i < 6; i++) {
      this.ripples.push(new THREE.Vector4(0, 0, -999, 0));
    }
    this.sanctuaryTex = createEngravedSanctuaryTexture(realm);

    const palettes: Record<RealmId, { deep: string; shallow: string; spec: string; halo: string; centerZ: number; scale: number }> = {
      starsea: { deep: '#061124', shallow: '#143852', spec: '#f6d586', halo: '#6ce8e0', centerZ: -26, scale: 68 },
      inkcloud: { deep: '#172c2e', shallow: '#2f6b64', spec: '#f5dec0', halo: '#92f0d4', centerZ: -22, scale: 64 },
      crystal: { deep: '#160d2d', shallow: '#302358', spec: '#a6ecec', halo: '#d8a6ff', centerZ: -34, scale: 68 },
      taiji: { deep: '#05070e', shallow: '#181c2c', spec: '#f7d688', halo: '#ffde8a', centerZ: -46, scale: 76 },
    };
    const pal = palettes[realm];
    const modeIdx = realm === 'starsea' ? 0 : realm === 'inkcloud' ? 1 : realm === 'crystal' ? 2 : 3;

    const geo = new THREE.PlaneGeometry(1700, 1700, 1, 1);
    geo.rotateX(-Math.PI / 2);

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: {
        uTime: { value: 0 },
        uMode: { value: modeIdx },
        uDeepColor: { value: new THREE.Color(pal.deep) },
        uShallowColor: { value: new THREE.Color(pal.shallow) },
        uHorizonColor: { value: sky.horizonColor.clone() },
        uZenithColor: { value: sky.zenithColor.clone() },
        uSpecColor: { value: new THREE.Color(pal.spec) },
        uHaloColor: { value: new THREE.Color(pal.halo) },
        uRipples: { value: this.ripples },
        uPlayerPos: { value: new THREE.Vector3(0, 10, 34) },
        uBaguaGlow: { value: 0.42 },
        uSanctuaryTex: { value: this.sanctuaryTex },
        uSanctuaryCenterZ: { value: pal.centerZ },
        uSanctuaryScale: { value: pal.scale },
        uPulseOrigin: { value: new THREE.Vector3(0, 0, 0) },
        uPulseRadius: { value: 0 },
        uPulseAlpha: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;

        varying vec3 vWorldPos;
        uniform float uTime;
        uniform float uMode;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uZenithColor;
        uniform vec3 uSpecColor;
        uniform vec3 uHaloColor;
        uniform vec4 uRipples[6];
        uniform vec3 uPlayerPos;
        uniform float uBaguaGlow;
        uniform sampler2D uSanctuaryTex;
        uniform float uSanctuaryCenterZ;
        uniform float uSanctuaryScale;
        uniform vec3 uPulseOrigin;
        uniform float uPulseRadius;
        uniform float uPulseAlpha;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
          return fract(p.x * p.y);
        }

        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
            f.y
          );
        }

        // Dancing translucent jade-gold underwater caustics!
        float caustics(vec2 p, float t) {
          float w1 = sin(p.x * 0.24 + t * 0.9 + sin(p.y * 0.19 - t * 0.6) * 1.4);
          float w2 = sin(p.y * 0.27 - t * 0.8 + cos(p.x * 0.21 + t * 0.5) * 1.4);
          float w3 = sin((p.x + p.y) * 0.16 + t * 0.7);
          float ridge = 1.0 - abs(w1 * 0.45 + w2 * 0.4 + w3 * 0.25);
          return pow(clamp(ridge, 0.0, 1.0), 4.5);
        }

        vec3 computeWaveNormal(vec2 p, float t) {
          float s1 = sin(p.x * 0.14 + t * 0.72) * cos(p.y * 0.11 - t * 0.58);
          float s2 = sin((p.x * 0.26 - p.y * 0.21) + t * 1.05);
          float s3 = (vnoise(p * 0.18 + vec2(t * 0.24, -t * 0.18)) - 0.5) * 1.4;
          float dx = cos(p.x * 0.14 + t * 0.72) * 0.042 + cos((p.x * 0.26 - p.y * 0.21) + t * 1.05) * 0.025 + s3 * 0.022;
          float dz = -sin(p.y * 0.11 - t * 0.58) * 0.036 - cos((p.x * 0.26 - p.y * 0.21) + t * 1.05) * 0.02 + s1 * 0.015;
          return normalize(vec3(dx, 1.0, dz));
        }

        void main() {
          vec2 p = vWorldPos.xz;
          vec3 V = normalize(cameraPosition - vWorldPos);
          float distCam = length(cameraPosition - vWorldPos);

          // Fine silk ripple normal + dynamic butterfly wake rings
          vec3 N = computeWaveNormal(p, uTime);
          float wakeGlow = 0.0;
          for (int i = 0; i < 6; i++) {
            vec4 rp = uRipples[i];
            float age = uTime - rp.z;
            if (age > 0.0 && age < 4.5) {
              float d = length(p - rp.xy);
              float radius = age * 9.5;
              float ring = exp(-pow((d - radius) * 0.78, 2.0)) * (1.0 - age / 4.5) * rp.w;
              float ringWave = sin((d - radius) * 4.2) * ring;
              vec2 dir2 = (p - rp.xy) / max(0.05, d);
              N.xz += dir2 * ringWave * 0.26;
              wakeGlow += ring * 0.58;
            }
          }
          N = normalize(N);

          float NdotV = max(dot(N, V), 0.001);
          float fresnel = clamp(0.06 + 0.94 * pow(1.0 - NdotV, 3.4), 0.0, 1.0);

          // Rich jewel mirror reflection of sky gradient & iconic realm landmarks
          vec3 R = reflect(-V, N);
          float reflH = clamp(R.y, 0.0, 1.0);
          vec3 skyRefl = mix(uHorizonColor, uZenithColor, smoothstep(0.0, 0.58, reflH));

          // Analytic palace / pagoda / twin-galaxy mirror shimmer reflections
          if (uMode < 0.5) {
            float palaceRefl = exp(-pow((p.x - 16.0) * 0.028, 2.0)) * smoothstep(25.0, -75.0, p.y);
            float starGlint = smoothstep(0.76, 0.98, vnoise(p * 0.45 + N.xz * 8.0 + uTime * 0.14));
            skyRefl += vec3(0.95, 0.72, 0.34) * (palaceRefl * 0.48 + starGlint * 0.42);
          } else if (uMode < 1.5) {
            float sunGlint = exp(-pow((p.x + 18.0) * 0.022, 2.0)) * smoothstep(40.0, -90.0, p.y);
            skyRefl += vec3(0.98, 0.88, 0.68) * sunGlint * 0.42;
          } else if (uMode < 2.5) {
            float pagodaRefl = exp(-pow(p.x * 0.036, 2.0)) * smoothstep(30.0, -70.0, p.y);
            vec3 prism = 0.5 + 0.5 * cos(vec3(0.0, 2.1, 4.2) + p.y * 0.05 + uTime * 0.45 + N.x * 6.0);
            skyRefl += mix(vec3(0.58, 0.92, 0.88), prism, 0.5) * pagodaRefl * 0.48;
          } else {
            float twinGlint = exp(-pow((abs(p.x) - 24.0) * 0.032, 2.0)) * smoothstep(20.0, -80.0, p.y);
            vec3 sideCol = p.x < 0.0 ? vec3(0.98, 0.78, 0.38) : vec3(0.42, 0.68, 1.0);
            skyRefl += sideCol * twinGlint * 0.52;
          }

          // Shimmering translucent underwater golden-jade caustics!
          float nearMask = smoothstep(280.0, 22.0, distCam);
          float caust = caustics(p + N.xz * 6.0, uTime) * nearMask;
          vec3 waterBase = mix(uDeepColor, uShallowColor, 0.38 + 0.32 * vnoise(p * 0.05 + uTime * 0.07));
          waterBase += mix(uHaloColor, uSpecColor, 0.45) * caust * (uMode < 1.5 && uMode > 0.5 ? 0.16 : 0.24);

          vec3 col = mix(waterBase, skyRefl, fresnel * 0.84);

          // Engraved 1024px Realm Sanctuary Mandala & Ceremonial Causeway Medallion!
          vec2 sRel = (p - vec2(0.0, uSanctuaryCenterZ)) / uSanctuaryScale;
          if (abs(sRel.x) < 1.0 && abs(sRel.y) < 1.0) {
            vec2 sUv = sRel * 0.5 + 0.5;
            float ang = uMode > 2.5 ? uTime * 0.045 : uTime * 0.014;
            float cs = cos(ang);
            float sn = sin(ang);
            vec2 rotUv = vec2(
              (sUv.x - 0.5) * cs - (sUv.y - 0.5) * sn + 0.5,
              (sUv.x - 0.5) * sn + (sUv.y - 0.5) * cs + 0.5
            );
            vec4 sanc = texture2D(uSanctuaryTex, rotUv);
            float rFade = smoothstep(1.0, 0.72, length(sRel));
            float breathe = 0.78 + 0.22 * sin(uTime * 1.7 + length(sRel) * 5.0);
            col += sanc.rgb * sanc.a * rFade * breathe * (0.34 + 0.58 * uBaguaGlow);
          }

          // MOTION-REACTIVE GOLDEN-JADE LOTUS GROUND HALO FOLLOWING THE BUTTERFLY EVERYWHERE!
          vec2 pRel = p - uPlayerPos.xz;
          float pDist = length(pRel);
          float altFactor = smoothstep(42.0, 3.0, uPlayerPos.y);
          if (pDist < 24.0 && altFactor > 0.01) {
            float pAng = atan(pRel.y, pRel.x);
            float lotusPetals = 0.65 + 0.35 * cos(pAng * 8.0 + uTime * 1.4);
            float innerRing = exp(-pow((pDist - 4.8 * lotusPetals) * 0.75, 2.0));
            float outerRing = exp(-pow((pDist - (9.5 + sin(uTime * 2.2) * 1.1)) * 0.48, 2.0));
            float coreGlow = exp(-pDist * pDist * 0.025) * 0.45;
            vec3 reactiveCol = mix(uHaloColor, uSpecColor, 0.52 + 0.48 * sin(uTime * 1.8));
            col += reactiveCol * (innerRing * 0.45 + outerRing * 0.26 + coreGlow) * altFactor * 0.82;
          }

          // Subtle celestial sun/moon specular shimmer
          vec3 L = normalize(vec3(-0.35, 0.42, -0.84));
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N, H), 0.0), 110.0) * 1.15;
          col += uSpecColor * (spec + wakeGlow * 0.75);

          // E / Right-Click Wingbeat Spirit Pulse expanding golden ring across water!
          if (uPulseAlpha > 0.005) {
            float pd = length(p - uPulseOrigin.xz);
            float wave = exp(-pow((pd - uPulseRadius) * 0.24, 2.0));
            col += uSpecColor * wave * uPulseAlpha * 1.1;
          }

          // Seamless distant atmospheric horizon dissolve (matches matte panorama cloud-sea!)
          float horizonFade = smoothstep(130.0, 620.0, distCam);
          col = mix(col, uHorizonColor * 0.94, horizonFade * 0.92);

          gl_FragColor = vec4(col, 0.96);
        }
      `,
    });

    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.position.y = yLevel;
    this.mesh.name = `JadeMirrorWater_${realm}`;
    this.mesh.renderOrder = 1;
  }

  public addRipple(x: number, z: number, time: number, strength = 1.0): void {
    this.ripples[this.rippleCursor].set(x, z, time, strength);
    this.rippleCursor = (this.rippleCursor + 1) % this.ripples.length;
  }

  public setBaguaGlow(v: number): void {
    this.material.uniforms.uBaguaGlow.value = v;
  }

  public setPulseWave(origin: THREE.Vector3, radius: number, alpha: number): void {
    this.material.uniforms.uPulseOrigin.value.copy(origin);
    this.material.uniforms.uPulseRadius.value = radius;
    this.material.uniforms.uPulseAlpha.value = alpha;
  }

  public update(time: number, playerPos: THREE.Vector3): void {
    this.material.uniforms.uTime.value = time;
    this.material.uniforms.uPlayerPos.value.copy(playerPos);

    if (playerPos.y < 14.0) {
      const moved = Math.hypot(playerPos.x - this.lastRipplePos.x, playerPos.z - this.lastRipplePos.z);
      if (moved > 2.4) {
        const strength = THREE.MathUtils.clamp(1.0 - playerPos.y / 14.0, 0.22, 1.0);
        this.addRipple(playerPos.x, playerPos.z, time, strength);
        this.lastRipplePos.copy(playerPos);
      }
    }
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
    this.sanctuaryTex.dispose();
  }
}
