import * as THREE from 'three';
import { RealmId } from '../types';
import { AssetVault } from '../core/AssetVault';
import { CharacterArchetype, REALM_CHARACTERS, RealmCharacterSpec } from '../story/CharacterStoryData';

export interface LivingSpiritUpdateResult {
  nearCharacter: RealmCharacterSpec | null;
  nearLanternFishLeader: boolean;
}

/**
 * Paint a museum-grade 1024x1024 Song/Tang Ink-and-Gold Spirit Immortal Portrait (工笔水墨鎏金人物立绘)
 * Used both on the luminous 3D sanctuary spirit figure AND inside the Xuan-paper dialogue scroll!
 * Strictly zero boxy primitives — authentic flowing Hanfu robes, halo glow, handheld lantern/guqin/pipa/scroll!
 */
export function createImmortalPortraitCanvas(
  archetype: CharacterArchetype,
  accentHex: string,
  secondaryHex: string
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 768, 1024);

  // 1. Ethereal Circular Halo Aura behind head & shoulders (唐宋佛道背光)
  const haloGrad = ctx.createRadialGradient(384, 310, 20, 384, 310, 290);
  haloGrad.addColorStop(0, 'rgba(255, 248, 224, 0.72)');
  haloGrad.addColorStop(0.32, `${accentHex}55`);
  haloGrad.addColorStop(0.68, `${secondaryHex}24`);
  haloGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = haloGrad;
  ctx.beginPath();
  ctx.arc(384, 310, 290, 0, Math.PI * 2);
  ctx.fill();

  // Delicate double golden halo rings
  ctx.save();
  ctx.strokeStyle = `${accentHex}cc`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(384, 285, 162, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 246, 214, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.arc(384, 285, 184, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // 2. Flowing Celestial Silk Ribbons (飞天飘带 / 仙气云袖)
  ctx.save();
  ctx.lineCap = 'round';
  const drawRibbon = (pts: number[], color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    ctx.bezierCurveTo(pts[2], pts[3], pts[4], pts[5], pts[6], pts[7]);
    ctx.stroke();
  };
  drawRibbon([250, 420, 110, 340, 88, 560, 175, 840], `${secondaryHex}aa`, 18);
  drawRibbon([518, 420, 658, 330, 682, 560, 595, 835], `${accentHex}aa`, 18);
  drawRibbon([270, 460, 150, 220, 560, 175, 535, 455], 'rgba(255, 240, 198, 0.52)', 9);
  ctx.restore();

  // 3. Flowing Wide-Sleeve Tang/Song Hanfu Robe Silhouette (墨韵仙袍)
  const robeGrad = ctx.createLinearGradient(384, 330, 384, 960);
  if (archetype === 'lantern_child') {
    robeGrad.addColorStop(0, '#fdf6e4');
    robeGrad.addColorStop(0.45, '#59b8b0');
    robeGrad.addColorStop(0.85, '#1c4454');
    robeGrad.addColorStop(1, 'rgba(20, 44, 62, 0.05)');
  } else if (archetype === 'guqin_immortal') {
    robeGrad.addColorStop(0, '#ffffff');
    robeGrad.addColorStop(0.48, '#cce6de');
    robeGrad.addColorStop(0.86, '#28524a');
    robeGrad.addColorStop(1, 'rgba(24, 52, 48, 0.05)');
  } else if (archetype === 'apsara_dancer') {
    robeGrad.addColorStop(0, '#fff4ea');
    robeGrad.addColorStop(0.42, '#c88ef0');
    robeGrad.addColorStop(0.78, '#4686a8');
    robeGrad.addColorStop(1, 'rgba(42, 32, 76, 0.05)');
  } else {
    robeGrad.addColorStop(0, '#fbf5e4');
    robeGrad.addColorStop(0.45, '#d6b676');
    robeGrad.addColorStop(0.84, '#242b38');
    robeGrad.addColorStop(1, 'rgba(18, 22, 30, 0.05)');
  }

  ctx.save();
  ctx.fillStyle = robeGrad;
  ctx.beginPath();
  // Shoulders & wide fluttering sleeves -> sweeping skirt hem fading into mist
  ctx.moveTo(340, 345);
  ctx.quadraticCurveTo(260, 365, 198, 495);
  ctx.quadraticCurveTo(165, 595, 245, 650);
  ctx.quadraticCurveTo(232, 790, 175, 955);
  ctx.quadraticCurveTo(384, 990, 593, 955);
  ctx.quadraticCurveTo(536, 790, 523, 650);
  ctx.quadraticCurveTo(603, 595, 570, 495);
  ctx.quadraticCurveTo(508, 365, 428, 345);
  ctx.closePath();
  ctx.fill();

  // Golden collar lapel & imperial waist sash (交领右衽 + 鎏金玉带)
  ctx.strokeStyle = 'rgba(255, 232, 168, 0.88)';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(348, 348);
  ctx.lineTo(410, 468);
  ctx.moveTo(420, 348);
  ctx.lineTo(372, 438);
  ctx.stroke();

  // Waist jade pendant & silk sash
  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.roundRect(318, 515, 132, 22, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 246, 214, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(384, 537);
  ctx.quadraticCurveTo(372, 650, 396, 795);
  ctx.stroke();

  // Ink-wash robe drape folds
  ctx.strokeStyle = 'rgba(18, 26, 36, 0.34)';
  ctx.lineWidth = 2.6;
  [
    [310, 540, 270, 740, 240, 920],
    [358, 542, 344, 735, 326, 940],
    [422, 542, 436, 735, 456, 940],
    [468, 540, 504, 740, 534, 920],
  ].forEach(([x1, y1, cx, cy, x2, y2]) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(cx, cy, x2, y2);
    ctx.stroke();
  });
  ctx.restore();

  // 4. Classical Painted Head, Hair Crown & Serene Features (仕女/仙人水墨清颜)
  ctx.save();
  // Flowing dark-ink hair silhouette behind neck
  ctx.fillStyle = '#181e28';
  ctx.beginPath();
  ctx.ellipse(384, 274, 56, 68, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hairpin / topknot crown per archetype
  if (archetype === 'lantern_child') {
    // Twin playful Tang child hair buns (总角双髻) with red-gold ties
    ctx.beginPath();
    ctx.arc(334, 218, 24, 0, Math.PI * 2);
    ctx.arc(434, 218, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#e35542';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(334, 224, 18, 0.2, 2.8);
    ctx.arc(434, 224, 18, 0.2, 2.8);
    ctx.stroke();
  } else if (archetype === 'apsara_dancer') {
    // High Dunhuang flying-apsara chignon + golden phoenix diadem
    ctx.beginPath();
    ctx.ellipse(384, 198, 28, 38, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffdf86';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(384, 222, 42, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  } else {
    // Dignified Song scholar / Daoist sage jade hair crown (莲花道冠)
    ctx.beginPath();
    ctx.ellipse(384, 206, 26, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f5d27a';
    ctx.beginPath();
    ctx.roundRect(360, 194, 48, 22, 6);
    ctx.fill();
    ctx.strokeStyle = '#fff3cf';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(334, 205);
    ctx.lineTo(434, 205);
    ctx.stroke();
  }

  // Warm porcelain face
  const faceGrad = ctx.createRadialGradient(384, 282, 8, 384, 288, 52);
  faceGrad.addColorStop(0, '#fff7eb');
  faceGrad.addColorStop(1, '#ecd7bc');
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(384, 286, 44, 52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Serene curved ink eyebrows, gentle eyes & vermilion lip touch
  ctx.strokeStyle = '#252b34';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.quadraticCurveTo(366, 272, 376, 277);
  ctx.moveTo(354, 278);
  ctx.quadraticCurveTo(364, 271, 375, 277);
  ctx.moveTo(393, 277);
  ctx.quadraticCurveTo(404, 271, 414, 278);
  ctx.stroke();
  // Gentle serene eyes
  ctx.beginPath();
  ctx.arc(365, 289, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.moveTo(409, 289);
  ctx.arc(403, 289, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // Subtle cinnabar forehead huadian / lip
  ctx.fillStyle = '#c84232';
  ctx.beginPath();
  ctx.arc(384, 314, 4, 0, Math.PI * 2);
  ctx.fill();
  if (archetype === 'apsara_dancer') {
    ctx.beginPath();
    ctx.arc(384, 263, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  if (archetype === 'zhuangzi_sage') {
    // Flowing silver-ink Daoist beard
    ctx.strokeStyle = 'rgba(244, 240, 232, 0.86)';
    ctx.lineWidth = 3.2;
    for (let b = -2; b <= 2; b++) {
      ctx.beginPath();
      ctx.moveTo(384 + b * 6, 330);
      ctx.quadraticCurveTo(384 + b * 10, 395, 384 + b * 7, 442);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 5. Iconic Glowing Handheld Prop per Archetype!
  ctx.save();
  if (archetype === 'lantern_child') {
    // Bamboo pole extending right + glowing warm-amber Palace Lantern!
    ctx.strokeStyle = '#d9b46c';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(445, 520);
    ctx.lineTo(615, 345);
    ctx.stroke();
    // Hanging cord
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(615, 345);
    ctx.lineTo(615, 420);
    ctx.stroke();
    // Radiant Palace Lantern glow
    const lg = ctx.createRadialGradient(615, 470, 8, 615, 470, 120);
    lg.addColorStop(0, 'rgba(255, 250, 220, 1)');
    lg.addColorStop(0.35, 'rgba(255, 192, 82, 0.85)');
    lg.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.arc(615, 470, 120, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffbe4d';
    ctx.strokeStyle = '#6c3812';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(615, 468, 36, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (archetype === 'guqin_immortal') {
    // Luminous Seven-String Guqin held across arms
    ctx.translate(384, 535);
    ctx.rotate(-0.18);
    ctx.fillStyle = '#2d1c12';
    ctx.strokeStyle = '#f2ce78';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(-165, -24, 330, 48, 16);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = 'rgba(130, 246, 224, 0.9)';
    ctx.lineWidth = 1.6;
    for (let s = -12; s <= 12; s += 4) {
      ctx.beginPath();
      ctx.moveTo(-145, s);
      ctx.lineTo(145, s);
      ctx.stroke();
    }
  } else if (archetype === 'apsara_dancer') {
    // Golden Dunhuang Pipa lute + luminous lotus blossom
    ctx.translate(455, 495);
    ctx.rotate(0.45);
    ctx.fillStyle = '#d89c42';
    ctx.strokeStyle = '#fff0b8';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 20, 42, 68, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(-7, -92, 14, 60);
  } else {
    // Glowing golden Daoist bamboo scroll & floating celestial whisk
    const sg = ctx.createRadialGradient(540, 480, 10, 540, 480, 105);
    sg.addColorStop(0, 'rgba(255, 248, 214, 0.92)');
    sg.addColorStop(1, 'rgba(255, 210, 110, 0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(540, 480, 105, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8eed6';
    ctx.strokeStyle = '#c88c32';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(485, 435, 110, 92, 6);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();

  return canvas;
}

/**
 * Living Chinese Xianxia Spirits & Lantern-Bearing Spirit Koi Parade System (`提灯鱼群巡游 + 四境仙灵人物`)
 * - 18 real 2K `spirit_koi` GLBs EACH carrying its own real 2K swinging `floating_lantern` GLB on a glowing golden silk thread
 *   with circular warm-amber light halos (`打着灯笼的鱼群`), swimming gracefully across bridges & sanctuaries!
 * - 1 Grounded High-Art Painterly Immortal Character Spirit per realm seated atop a 2K `crystal_lotus` water terrace
 *   with interactive Story Dialogues (`按 V 与仙灵对话听故事`) that summon the lantern-fish parade around you!
 */
export class LivingSpiritsAndLanternFishSystem {
  public readonly group = new THREE.Group();
  private readonly realm: RealmId;
  public readonly characterSpec: RealmCharacterSpec;
  public characterPortraitDataUrl = '';

  // 1. 18-Fish Real 3D Lantern-Bearing Spirit Koi Parade (`打着灯笼的鱼群`)
  private readonly fishCount = 18;
  private fishMesh: THREE.InstancedMesh | null = null;
  private lanternMesh: THREE.InstancedMesh | null = null;
  private tetherGeo: THREE.BufferGeometry | null = null;
  private tetherPositions: Float32Array;
  private tetherLines: THREE.LineSegments | null = null;
  private lanternGlowGeo: THREE.BufferGeometry | null = null;
  private lanternGlowPos: Float32Array;
  private lanternGlowMat: THREE.ShaderMaterial | null = null;
  private lanternGlowPoints: THREE.Points | null = null;

  private readonly dummy = new THREE.Object3D();
  private readonly leaderPos = new THREE.Vector3();
  private swirlFocusPos: THREE.Vector3 | null = null;
  private swirlTimer = 0;

  // 2. Grounded Immortal Character Spirit Figure (`四境仙灵人物`)
  private characterSpriteMesh: THREE.Mesh | null = null;
  private characterMat: THREE.ShaderMaterial | null = null;
  private characterAuraMat: THREE.ShaderMaterial | null = null;
  private characterTexture: THREE.CanvasTexture | null = null;
  private characterConversed = false;

  constructor(realm: RealmId) {
    this.realm = realm;
    this.characterSpec = REALM_CHARACTERS[realm];
    this.group.name = `LivingSpiritsAndLanternFish_${realm}`;
    this.tetherPositions = new Float32Array(this.fishCount * 2 * 3);
    this.lanternGlowPos = new Float32Array(this.fishCount * 3);
  }

  public async build(vault: AssetVault, alreadyConversed = false): Promise<void> {
    this.characterConversed = alreadyConversed;
    const tintMode =
      this.realm === 'starsea'
        ? 'starsea'
        : this.realm === 'inkcloud'
          ? 'inkcloud_qinglv'
          : this.realm === 'crystal'
            ? 'crystal_liuli'
            : 'taiji_cosmos';

    // ==================== 1. BUILD 18-FISH LANTERN-BEARING SPIRIT KOI PARADE (`打着灯笼的鱼群`) ====================
    const [koiSrc, lanternSrc] = await Promise.all([
      vault.extractInstancedSource('spirit_koi', 2.25, {
        emissiveHex: this.realm === 'crystal' ? 0xd088ff : this.realm === 'inkcloud' ? 0x62e8c0 : 0xffba54,
        emissiveIntensity: 0.82,
        roughnessScale: 0.48,
        metalnessAdd: 0.24,
      }),
      vault.extractInstancedSource('floating_lantern', 1.45, {
        emissiveHex: 0xffb342,
        emissiveIntensity: 0.95,
      }),
    ]);

    this.fishMesh = new THREE.InstancedMesh(koiSrc.geometry, koiSrc.material, this.fishCount);
    this.lanternMesh = new THREE.InstancedMesh(lanternSrc.geometry, lanternSrc.material, this.fishCount);
    this.fishMesh.frustumCulled = false;
    this.lanternMesh.frustumCulled = false;

    const goldC = new THREE.Color('#ffda7c');
    const jadeC = new THREE.Color('#70f0e4');
    const azureC = new THREE.Color('#80baff');
    const violetC = new THREE.Color('#e4a2ff');
    for (let i = 0; i < this.fishCount; i++) {
      const c =
        this.realm === 'taiji'
          ? i % 2 === 0
            ? goldC
            : azureC
          : this.realm === 'crystal'
            ? i % 2 === 0
              ? violetC
              : jadeC
            : i % 3 === 0
              ? jadeC
              : goldC;
      this.fishMesh.setColorAt(i, c);
    }
    if (this.fishMesh.instanceColor) this.fishMesh.instanceColor.needsUpdate = true;
    this.group.add(this.fishMesh, this.lanternMesh);

    // Delicate glowing golden silk threads connecting each fish's snout cleanly to its dangling lantern!
    this.tetherGeo = new THREE.BufferGeometry();
    this.tetherGeo.setAttribute('position', new THREE.BufferAttribute(this.tetherPositions, 3));
    const tetherMat = new THREE.LineBasicMaterial({
      color: '#ffe08a',
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.tetherLines = new THREE.LineSegments(this.tetherGeo, tetherMat);
    this.tetherLines.frustumCulled = false;
    this.group.add(this.tetherLines);

    // Warm circular lantern halo glows (ZERO square PointsMaterial!)
    this.lanternGlowGeo = new THREE.BufferGeometry();
    this.lanternGlowGeo.setAttribute('position', new THREE.BufferAttribute(this.lanternGlowPos, 3));
    this.lanternGlowMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#ffca68') },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.5) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPixelRatio;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mv.z);
          float flick = 0.88 + 0.12 * sin(uTime * 5.2 + position.x * 0.7);
          gl_PointSize = clamp((310.0 * uPixelRatio * flick) / dist, 5.0, 68.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColor;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float core = exp(-r * r * 26.0);
          float halo = exp(-r * r * 5.2) * 0.62;
          vec3 col = mix(uColor, vec3(1.0, 0.98, 0.90), core);
          gl_FragColor = vec4(col * 1.35, clamp(core + halo, 0.0, 1.0));
        }
      `,
    });
    this.lanternGlowPoints = new THREE.Points(this.lanternGlowGeo, this.lanternGlowMat);
    this.lanternGlowPoints.frustumCulled = false;
    this.group.add(this.lanternGlowPoints);

    // ==================== 2. BUILD GROUNDED PAINTERLY IMMORTAL SPIRIT CHARACTER (`四境仙灵人物`) ====================
    const ch = this.characterSpec;
    const chGroup = new THREE.Group();
    chGroup.position.set(ch.position.x, 0, ch.position.z);

    // Grounded giant sculpted crystal_lotus water terrace + warm companion palace lantern seated beside character
    const [terraceLotus, sideLantern] = await Promise.all([
      vault.instantiate('crystal_lotus', 3.4, {
        emissiveHex: new THREE.Color(ch.accentHex).getHex(),
        emissiveIntensity: 0.42,
        realmTintMode: tintMode,
      }),
      vault.instantiate('floating_lantern', 2.4, {
        emissiveHex: 0xffb344,
        emissiveIntensity: 0.85,
      }),
    ]);
    terraceLotus.position.set(0, -0.32, 0);
    terraceLotus.scale.set(1.9, 0.72, 1.9);
    sideLantern.position.set(2.4, 1.35, 0.4);
    chGroup.add(terraceLotus, sideLantern);

    // High-art Song/Tang ink-and-gold painterly character texture (also exported for Dialogue Portrait!)
    const portraitCanvas = createImmortalPortraitCanvas(ch.archetype, ch.accentHex, ch.secondaryHex);
    this.characterPortraitDataUrl = portraitCanvas.toDataURL('image/png');
    this.characterTexture = new THREE.CanvasTexture(portraitCanvas);
    this.characterTexture.colorSpace = THREE.SRGBColorSpace;
    this.characterTexture.needsUpdate = true;

    this.characterMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uMap: { value: this.characterTexture },
        uTime: { value: 0 },
        uAccent: { value: new THREE.Color(ch.accentHex) },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 pos = position;
          // Gentle ethereal hanfu robe sway in the mountain/celestial breeze (anchored cleanly at base v=0)
          float sway = sin(uTime * 1.9 + uv.y * 4.0) * 0.14 * smoothstep(0.1, 0.9, uv.y);
          pos.x += sway;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform sampler2D uMap;
        uniform float uTime;
        uniform vec3 uAccent;
        varying vec2 vUv;
        void main() {
          vec4 tex = texture2D(uMap, vUv);
          if (tex.a < 0.03) discard;
          float breath = 0.92 + 0.08 * sin(uTime * 2.4);
          vec3 col = tex.rgb * (1.08 * breath) + uAccent * 0.08 * tex.a;
          gl_FragColor = vec4(col, tex.a);
        }
      `,
    });

    this.characterSpriteMesh = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 9.6, 8, 16), this.characterMat);
    this.characterSpriteMesh.position.set(0, 5.2, 0);
    chGroup.add(this.characterSpriteMesh);

    // Water-surface rotating golden lotus ring around the character terrace
    this.characterAuraMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uConversed: { value: alreadyConversed ? 1.0 : 0.0 },
        uColorA: { value: new THREE.Color(ch.accentHex) },
        uColorB: { value: new THREE.Color(ch.secondaryHex) },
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
        uniform float uConversed;
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          vec2 p = (vUv - 0.5) * 2.0;
          float r = length(p);
          if (r > 1.0) discard;
          float ang = atan(p.y, p.x);
          float ring = exp(-pow((r - 0.85) * 22.0, 2.0));
          float petals = smoothstep(0.45, 0.96, cos((ang + uTime * 0.45) * 8.0))
                       * exp(-pow((r - 0.62) * 11.0, 2.0));
          vec3 col = mix(uColorB, uColorA, 0.5 + 0.5 * (ring + uConversed * 0.35));
          float alpha = clamp((ring * 0.88 + petals * 0.75) * (0.62 - uConversed * 0.22), 0.0, 1.0);
          gl_FragColor = vec4(col * 1.3, alpha);
        }
      `,
    });
    const auraMesh = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 11.5), this.characterAuraMat);
    auraMesh.rotation.x = -Math.PI * 0.5;
    auraMesh.position.y = 0.28;
    chGroup.add(auraMesh);

    this.group.add(chGroup);
  }

  public markCharacterConversed(focusPos: THREE.Vector3): void {
    this.characterConversed = true;
    if (this.characterAuraMat) {
      this.characterAuraMat.uniforms.uConversed.value = 1.0;
    }
    this.summonSwirlAround(focusPos);
  }

  /** Summon the entire 18-fish Lantern-Bearing Koi Parade to swirl in golden celebration around `focusPos`! */
  public summonSwirlAround(focusPos: THREE.Vector3): void {
    this.swirlFocusPos = focusPos.clone();
    this.swirlTimer = 9.0;
  }

  public update(
    dt: number,
    time: number,
    playerPos: THREE.Vector3,
    cameraPos: THREE.Vector3
  ): LivingSpiritUpdateResult {
    const cDt = Math.min(dt, 0.05);
    this.swirlTimer = Math.max(0, this.swirlTimer - cDt);
    if (this.swirlTimer <= 0) this.swirlFocusPos = null;

    // 1. Update Character Immortal Billboard (Y-axis cylindrical facing so character stays gracefully upright!)
    if (this.characterMat) this.characterMat.uniforms.uTime.value = time;
    if (this.characterAuraMat) this.characterAuraMat.uniforms.uTime.value = time;
    if (this.characterSpriteMesh) {
      const dx = cameraPos.x - this.characterSpec.position.x;
      const dz = cameraPos.z - this.characterSpec.position.z;
      this.characterSpriteMesh.rotation.y = Math.atan2(dx, dz);
    }

    // 2. Animate 18 Real 3D Lantern-Bearing Spirit Koi (`打着灯笼的鱼群`)
    if (this.fishMesh && this.lanternMesh && this.tetherGeo && this.lanternGlowGeo && this.lanternGlowMat) {
      this.lanternGlowMat.uniforms.uTime.value = time;
      const centerZ = this.realm === 'taiji' ? -28 : -22;
      const pCurr = new THREE.Vector3();
      const pNext = new THREE.Vector3();
      const fwd = new THREE.Vector3();
      const lanternP = new THREE.Vector3();
      const snoutP = new THREE.Vector3();

      const evalParadePos = (i: number, tSec: number, out: THREE.Vector3) => {
        if (this.swirlFocusPos && this.swirlTimer > 0) {
          // Celebratory golden lantern-fish swirl around the player / immortal!
          const a = tSec * 0.85 - i * 0.34;
          const r = 9.5 + (i % 4) * 2.2 + Math.sin(tSec * 1.4 + i) * 1.2;
          const y = Math.max(2.2, this.swirlFocusPos.y - 1.5 + Math.sin(tSec * 1.6 + i * 0.7) * 3.8);
          out.set(this.swirlFocusPos.x + Math.cos(a) * r, y, this.swirlFocusPos.z + Math.sin(a) * r);
          return;
        }
        // Graceful luminous figure-8 / grand courtyard lantern procession weaving over the mirror sea!
        const phase = tSec * 0.28 - i * 0.24;
        const laneOffset = ((i % 3) - 1) * 3.4;
        const x = Math.sin(phase) * (24.0 + laneOffset);
        const z = centerZ + Math.sin(phase * 2.0) * 16.5 + Math.cos(phase) * 10.0;
        const y = 3.8 + Math.sin(phase * 3.0 + i * 0.5) * 2.8 + (i % 4) * 0.65;
        out.set(x, y, z);
      };

      for (let i = 0; i < this.fishCount; i++) {
        evalParadePos(i, time, pCurr);
        evalParadePos(i, time + 0.08, pNext);
        if (i === 0) this.leaderPos.copy(pCurr);

        fwd.copy(pNext).sub(pCurr).normalize();

        // Place Spirit Koi swimming along tangent with subtle natural body wag
        this.dummy.position.copy(pCurr);
        this.dummy.lookAt(pNext);
        this.dummy.rotateZ(Math.sin(time * 6.5 + i * 1.2) * 0.16);
        const scale = i === 0 ? 1.32 : 0.86 + (i % 4) * 0.12;
        this.dummy.scale.setScalar(scale);
        this.dummy.updateMatrix();
        this.fishMesh.setMatrixAt(i, this.dummy.matrix);

        // Compute snout anchor just ahead of fish head -> swinging palace lantern hanging cleanly below!
        snoutP.copy(pCurr).addScaledVector(fwd, 1.35 * scale).add(new THREE.Vector3(0, 0.25, 0));
        const swayX = Math.sin(time * 3.4 + i * 1.7) * 0.28;
        const swayZ = Math.cos(time * 3.0 + i * 1.3) * 0.28;
        lanternP.set(
          snoutP.x + fwd.x * 0.55 + swayX,
          snoutP.y - 1.42,
          snoutP.z + fwd.z * 0.55 + swayZ
        );

        this.dummy.position.copy(lanternP);
        this.dummy.rotation.set(swayZ * 0.45, time * 0.6 + i, -swayX * 0.45);
        this.dummy.scale.setScalar(i === 0 ? 1.15 : 0.78 + (i % 3) * 0.1);
        this.dummy.updateMatrix();
        this.lanternMesh.setMatrixAt(i, this.dummy.matrix);

        // Update glowing golden silk tether segment (snout -> lantern crown)
        const ti = i * 6;
        this.tetherPositions[ti] = snoutP.x;
        this.tetherPositions[ti + 1] = snoutP.y;
        this.tetherPositions[ti + 2] = snoutP.z;
        this.tetherPositions[ti + 3] = lanternP.x;
        this.tetherPositions[ti + 4] = lanternP.y + 0.72;
        this.tetherPositions[ti + 5] = lanternP.z;

        // Update circular warm-amber lantern aura center
        this.lanternGlowPos[i * 3] = lanternP.x;
        this.lanternGlowPos[i * 3 + 1] = lanternP.y + 0.5;
        this.lanternGlowPos[i * 3 + 2] = lanternP.z;
      }

      this.fishMesh.instanceMatrix.needsUpdate = true;
      this.lanternMesh.instanceMatrix.needsUpdate = true;
      (this.tetherGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
      (this.lanternGlowGeo.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    }

    const distCh = Math.hypot(
      playerPos.x - this.characterSpec.position.x,
      playerPos.z - this.characterSpec.position.z
    );
    const nearCharacter = distCh < 15.0 && playerPos.y < 19.0 ? this.characterSpec : null;
    const nearLanternFishLeader = playerPos.distanceTo(this.leaderPos) < 9.0;

    return { nearCharacter, nearLanternFishLeader };
  }

  public dispose(): void {
    this.tetherGeo?.dispose();
    if (this.tetherLines) (this.tetherLines.material as THREE.Material).dispose();
    this.lanternGlowGeo?.dispose();
    this.lanternGlowMat?.dispose();
    this.characterTexture?.dispose();
    this.characterMat?.dispose();
    this.characterAuraMat?.dispose();
    AssetVault.disposeSubtree(this.group);
  }
}
