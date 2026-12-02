import * as THREE from 'three';
import { RealmId } from '../types';

export interface OrientalSkyConfig {
  modeIndex: number; // 0=starsea, 1=inkcloud, 2=crystal, 3=taiji
  zenithColor: THREE.Color;
  midColor: THREE.Color;
  horizonColor: THREE.Color;
  accentColor: THREE.Color;
}

export const REALM_SKY_CONFIGS: Record<RealmId, OrientalSkyConfig> = {
  starsea: {
    modeIndex: 0,
    zenithColor: new THREE.Color('#060c1f'),
    midColor: new THREE.Color('#102348'),
    horizonColor: new THREE.Color('#1d395c'),
    accentColor: new THREE.Color('#e5b95c'),
  },
  inkcloud: {
    modeIndex: 1,
    zenithColor: new THREE.Color('#efe4cd'),
    midColor: new THREE.Color('#e8d9bc'),
    horizonColor: new THREE.Color('#d8cab0'),
    accentColor: new THREE.Color('#f6d796'),
  },
  crystal: {
    modeIndex: 2,
    zenithColor: new THREE.Color('#140d29'),
    midColor: new THREE.Color('#281b4a'),
    horizonColor: new THREE.Color('#47356e'),
    accentColor: new THREE.Color('#7cd8d0'),
  },
  taiji: {
    modeIndex: 3,
    zenithColor: new THREE.Color('#04060e'),
    midColor: new THREE.Color('#0c1224'),
    horizonColor: new THREE.Color('#2d2522'),
    accentColor: new THREE.Color('#f0c66e'),
  },
};

const VERTEX_SHADER = /* glsl */ `
varying vec3 vWorldDir;
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWorldDir = normalize(position);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
precision highp float;

varying vec3 vWorldDir;

uniform float uTime;
uniform float uMode;
uniform vec3 uZenith;
uniform vec3 uMid;
uniform vec3 uHorizon;
uniform vec3 uAccent;
uniform float uAwakening;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = rot * p * 2.04 + vec2(11.3, 7.1);
    a *= 0.5;
  }
  return v;
}

float starField(vec3 dir, float density, float time) {
  vec2 uv = vec2(atan(dir.x, dir.z) * 3.183, asin(clamp(dir.y, -1.0, 1.0)) * 6.366) * density;
  vec2 gv = fract(uv) - 0.5;
  vec2 id = floor(uv);
  float n = hash21(id);
  float star = 0.0;
  if (n > 0.86) {
    vec2 offs = vec2(hash21(id + 13.7), hash21(id + 47.2)) - 0.5;
    float d = length(gv - offs * 0.65);
    float twinkle = 0.65 + 0.35 * sin(time * (1.5 + n * 4.0) + n * 40.0);
    star = smoothstep(0.11, 0.008, d) * twinkle * smoothstep(0.86, 1.0, n);
  }
  return star;
}

// Spiral galaxy helper for Realm 4 Taiji twin Yin-Yang cosmos
float spiralGalaxy(vec2 uv, vec2 center, float rotSpeed, float spinDir) {
  vec2 p = uv - center;
  p.x *= 1.15;
  float r = length(p);
  float ang = atan(p.y, p.x);
  float twist = ang * 2.0 + spinDir * (5.2 * log(r + 0.08) - uTime * rotSpeed);
  float arms = pow(max(0.0, 0.5 + 0.5 * cos(twist)), 2.6);
  float core = exp(-r * 6.5);
  float disk = exp(-r * 2.4) * (0.38 + 0.95 * arms);
  float dust = fbm(p * 6.0 + vec2(cos(twist), sin(twist)) * 0.35);
  return (core * 1.45 + disk * (0.55 + 0.8 * dust)) * smoothstep(0.68, 0.05, r);
}

void main() {
  vec3 dir = normalize(vWorldDir);
  float h = clamp(dir.y, 0.0, 1.0);
  float absH = abs(dir.y);

  // Base vertical gradient seamless across horizon
  vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.28, absH));
  col = mix(col, uZenith, smoothstep(0.22, 0.82, absH));

  float az = atan(dir.x, -dir.z); // 0 directly ahead (-Z)

  // ===================== MODE 0: STARSEA (盛唐天宫 + 二十八宿金线星图 + 敦煌流金丝云) =====================
  if (uMode < 0.5) {
    float n1 = fbm(vec2(az * 2.2 + uTime * 0.012, dir.y * 4.5));
    float n2 = fbm(vec2(az * 4.4 - uTime * 0.009, dir.y * 7.0 + n1));
    // Deep indigo Milky Way river curving diagonally
    float riverMask = exp(-pow((dir.y - 0.34 - 0.14 * sin(az * 1.3 + 0.6)) * 3.8, 2.0));
    col += mix(vec3(0.11, 0.26, 0.48), vec3(0.26, 0.44, 0.56), n2) * riverMask * 0.65;

    // Suzhou Stone Astronomical Star Chart (二十八宿金线星轨 + 经纬天圈)
    float skyMask = smoothstep(0.06, 0.26, h);
    float latLine = smoothstep(0.992, 0.9985, abs(sin(h * 18.8495)));
    float lonLine = smoothstep(0.995, 0.9992, abs(sin(az * 14.0))); // 28 radial mansions!
    // Subtle constellation connecting arcs
    float arc1 = exp(-pow((h - 0.44 - 0.16 * sin(az * 1.8 - 0.3)) * 55.0, 2.0));
    float arc2 = exp(-pow((h - 0.58 + 0.12 * cos(az * 2.4 + 0.7)) * 62.0, 2.0));
    float chartGold = (latLine * 0.22 + lonLine * 0.18 + (arc1 + arc2) * 0.65) * skyMask;
    col += uAccent * chartGold * (0.52 + 0.48 * uAwakening);

    // Dunhuang flowing golden-silk cloud bands
    float silkBand = exp(-pow((h - 0.22 - 0.08 * sin(az * 2.6 + uTime * 0.07) - 0.06 * n1) * 14.0, 2.0));
    float silkEdge = smoothstep(0.35, 0.75, fbm(vec2(az * 6.0 - uTime * 0.04, h * 16.0)));
    col += mix(vec3(0.55, 0.68, 0.76), uAccent, 0.62) * silkBand * silkEdge * 0.42 * skyMask;

    // Multi-layered stars
    float sFine = starField(dir, 14.0, uTime);
    float sBright = starField(dir + vec3(0.37, 0.11, -0.23), 6.5, uTime * 0.8);
    col += mix(vec3(0.82, 0.92, 1.0), vec3(1.0, 0.86, 0.56), sBright) * (sFine * 0.85 + sBright * 1.45) * skyMask;

    // Warm jade horizon glow behind the celestial palace (-Z)
    float palaceGlow = exp(-pow(az * 1.4, 2.0)) * exp(-absH * 5.2);
    col += vec3(0.28, 0.46, 0.52) * palaceGlow * 0.55;
  }

  // ===================== MODE 1: INKCLOUD (北宋生宣晨曦 + 暖金云霞 + 宣纸肌理) =====================
  else if (uMode < 1.5) {
    // Warm sunlit golden morning sun tucked slightly left-center ahead
    vec3 sunDir = normalize(vec3(-0.22, 0.24, -0.94));
    float sunDot = max(dot(dir, sunDir), 0.0);
    float sunHalo = pow(sunDot, 12.0) * 0.42 + pow(sunDot, 140.0) * 0.85;
    col += vec3(1.0, 0.91, 0.70) * sunHalo;

    // Soft Song silk-cloud washes across Xuan paper sky
    float cn = fbm(vec2(az * 2.8 + uTime * 0.015, h * 5.5));
    float cn2 = fbm(vec2(az * 5.2 - uTime * 0.01, h * 8.0 + cn));
    vec3 cloudWarm = mix(vec3(0.95, 0.90, 0.80), vec3(0.84, 0.78, 0.66), cn2);
    col = mix(col, cloudWarm, smoothstep(0.32, 0.78, cn) * 0.48 * smoothstep(0.0, 0.35, h));

    // Subtle Xuan rice-paper fiber grain
    float paperGrain = (noise2(vec2(az * 90.0, dir.y * 140.0)) - 0.5) * 0.028;
    col += paperGrain;

    // Gentle distant turquoise-gold haze right at horizon
    float horizGlow = exp(-absH * 6.5);
    col = mix(col, vec3(0.92, 0.86, 0.73), horizGlow * 0.55);
  }

  // ===================== MODE 2: CRYSTAL MIRAGE (敦煌暮紫玄青净土 + 柔雅宝光晕轮) =====================
  else if (uMode < 2.5) {
    float n1 = fbm(vec2(az * 2.4 + uTime * 0.016, h * 4.0));
    float skyMask = smoothstep(0.02, 0.25, h);

    // Subtle sacred halo behind the Seven-Tier Pagoda (-Z)
    vec3 pagodaDir = normalize(vec3(0.0, 0.26, -0.96));
    float pDot = max(dot(dir, pagodaDir), 0.0);
    float haloRing = exp(-pow((acos(clamp(pDot, -1.0, 1.0)) - 0.28) * 14.0, 2.0));
    vec3 liuliTint = mix(vec3(0.45, 0.82, 0.78), vec3(0.86, 0.68, 0.95), 0.5 + 0.5 * sin(az * 3.0 + h * 5.0));
    col += liuliTint * haloRing * 0.22 * skyMask;
    col += vec3(0.72, 0.58, 0.86) * pow(pDot, 8.0) * 0.32;

    // Ethereal violet-jade cloud wisps
    float mist = smoothstep(0.38, 0.82, n1);
    col += mix(vec3(0.24, 0.18, 0.42), vec3(0.32, 0.52, 0.58), mist) * mist * 0.28 * skyMask;

    // Delicate jewel starlight
    float s = starField(dir, 11.0, uTime * 0.9);
    col += mix(vec3(0.86, 0.94, 1.0), vec3(1.0, 0.84, 0.96), s) * s * 0.9 * skyMask;

    // Smooth twilight lilac horizon veil
    float hVeil = exp(-absH * 6.0);
    col = mix(col, vec3(0.42, 0.34, 0.58), hVeil * 0.62);
  }

  // ===================== MODE 3: TAIJI AWAKENING (混沌阴阳双旋星河 + 黄金破晓地平线) =====================
  else {
    float skyMask = smoothstep(0.02, 0.18, h);
    vec2 frontUv = vec2(az / 1.85, h * 1.45);

    // Left-upper Imperial Gold Yang Spiral Galaxy
    float yangG = spiralGalaxy(frontUv, vec2(-0.56, 0.54), 0.14, 1.0);
    // Right-upper Cosmic Sapphire Yin Spiral Galaxy
    float yinG = spiralGalaxy(frontUv, vec2(0.56, 0.54), 0.14, -1.0);

    // Connecting celestial Taiji S-bridge arch between the two galaxies
    float bridgeY = 0.64 + 0.14 * sin(frontUv.x * 2.6 + uTime * 0.15);
    float bridge = exp(-pow((frontUv.y - bridgeY) * 8.5, 2.0)) * smoothstep(0.92, 0.25, abs(frontUv.x));
    float bridgeN = fbm(frontUv * 7.0 - vec2(uTime * 0.08, 0.0));

    vec3 yangColor = mix(vec3(0.95, 0.72, 0.32), vec3(1.0, 0.95, 0.82), clamp(yangG, 0.0, 1.0));
    vec3 yinColor = mix(vec3(0.18, 0.34, 0.76), vec3(0.76, 0.88, 1.0), clamp(yinG, 0.0, 1.0));

    col += yangColor * yangG * 1.15 * skyMask;
    col += yinColor * yinG * 1.15 * skyMask;
    col += mix(yangColor, yinColor, smoothstep(-0.35, 0.35, frontUv.x)) * bridge * bridgeN * 0.55 * skyMask;

    // Deep cosmos starfield
    float s1 = starField(dir, 15.0, uTime);
    float s2 = starField(dir + vec3(0.21, -0.31, 0.19), 7.5, uTime * 0.7);
    col += vec3(0.94, 0.92, 0.88) * (s1 * 0.8 + s2 * 1.35) * skyMask;

    // Warm golden cosmic dawn right along the horizon (mirrors Ref_TaijiSky_8291467!)
    float dawn = exp(-absH * 7.5);
    float centerDawn = 0.55 + 0.45 * exp(-pow(az * 0.9, 2.0));
    col += vec3(0.82, 0.66, 0.42) * dawn * centerDawn * 0.58;
  }

  // Final seamless horizon blend so below-horizon mirror matches water cleanly
  float belowH = smoothstep(0.02, -0.18, dir.y);
  col = mix(col, uHorizon * 0.85, belowH * 0.75);

  gl_FragColor = vec4(col, 1.0);
}
`;

export class OrientalSkyDome {
  public readonly mesh: THREE.Mesh;
  public readonly material: THREE.ShaderMaterial;

  constructor(realm: RealmId) {
    const cfg = REALM_SKY_CONFIGS[realm];
    const geo = new THREE.SphereGeometry(920, 48, 32);
    this.material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uMode: { value: cfg.modeIndex },
        uZenith: { value: cfg.zenithColor.clone() },
        uMid: { value: cfg.midColor.clone() },
        uHorizon: { value: cfg.horizonColor.clone() },
        uAccent: { value: cfg.accentColor.clone() },
        uAwakening: { value: 0.25 },
      },
    });
    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.name = 'OrientalSkyDome';
    this.mesh.frustumCulled = false;
  }

  public setAwakening(v: number): void {
    this.material.uniforms.uAwakening.value = THREE.MathUtils.clamp(v, 0, 1);
  }

  public update(time: number, cameraPos: THREE.Vector3): void {
    this.material.uniforms.uTime.value = time;
    this.mesh.position.copy(cameraPos);
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
