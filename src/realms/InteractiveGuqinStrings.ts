import * as THREE from 'three';

const NOTE_GLYPHS = ['徵', '羽', '宫', '商', '角', '徵', '羽'];

function createGlyphTexture(char: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  grad.addColorStop(0, 'rgba(248, 224, 152, 0.45)');
  grad.addColorStop(0.6, 'rgba(92, 212, 186, 0.22)');
  grad.addColorStop(1, 'rgba(92, 212, 186, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(245, 211, 136, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(64, 64, 42, 0, Math.PI * 2);
  ctx.stroke();

  ctx.font = 'bold 54px "MaShanZheng", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff5d8';
  ctx.shadowColor = 'rgba(245, 211, 136, 0.9)';
  ctx.shadowBlur = 12;
  ctx.fillText(char, 64, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Realm 2 Signature Centerpiece: 7 REAL INTERACTIVE GLSL GLOWING GUQIN STRINGS
 * draped gracefully over the arch of Luminous_Guqin_Bridge!
 * - Flying across each string triggers physical standing-wave vibration + golden-jade glow surge
 *   + rising 3D Chinese musical glyph (徵 羽 宫 商 角) + live pentatonic Guqin harmonic synthesis!
 */
export class InteractiveGuqinStrings {
  public readonly group = new THREE.Group();
  private readonly strings: Array<{
    mesh: THREE.Mesh;
    mat: THREE.ShaderMaterial;
    glyphSprite: THREE.Sprite;
    midWorld: THREE.Vector3;
    energy: number;
    cooldown: number;
    glyphAge: number;
    pluckedOnce: boolean;
  }> = [];
  private harmonyFired = false;

  constructor(bridgeOrigin: THREE.Vector3, spanLength = 34, archHeight = 6.2, width = 8.4) {
    this.group.name = 'InteractiveGuqinSevenStrings';
    this.group.position.copy(bridgeOrigin);

    for (let i = 0; i < 7; i++) {
      const lateral = ((i - 3) / 3) * (width * 0.5);
      const pts: THREE.Vector3[] = [];
      const steps = 28;
      for (let s = 0; s <= steps; s++) {
        const u = s / steps;
        const z = (u - 0.5) * spanLength;
        const y = Math.sin(u * Math.PI) * archHeight + 3.2;
        pts.push(new THREE.Vector3(lateral, y, z));
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const geo = new THREE.TubeGeometry(curve, 48, 0.105, 6, false);

      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 },
          uEnergy: { value: 0 },
          uStringIdx: { value: i },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uEnergy;
          uniform float uStringIdx;
          varying vec2 vUv;
          void main() {
            vUv = uv;
            vec3 p = position;
            float env = sin(uv.x * 3.14159);
            float vib = sin(uTime * (28.0 + uStringIdx * 4.5)) * env * uEnergy * 0.45;
            p.y += vib;
            p.x += vib * 0.35;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          precision mediump float;
          varying vec2 vUv;
          uniform float uTime;
          uniform float uEnergy;
          void main() {
            float shimmer = 0.72 + 0.28 * sin(vUv.x * 18.0 - uTime * 3.5);
            vec3 jadeGold = mix(vec3(0.45, 0.94, 0.78), vec3(0.99, 0.84, 0.44), 0.42 + 0.58 * uEnergy);
            float boost = 0.7 + uEnergy * 1.9;
            gl_FragColor = vec4(jadeGold * boost * shimmer, clamp(0.58 + uEnergy * 0.42, 0.0, 1.0));
          }
        `,
      });

      const mesh = new THREE.Mesh(geo, mat);
      this.group.add(mesh);

      const gTex = createGlyphTexture(NOTE_GLYPHS[i]);
      const gMat = new THREE.SpriteMaterial({
        map: gTex,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const glyphSprite = new THREE.Sprite(gMat);
      glyphSprite.scale.set(3.2, 3.2, 1);
      glyphSprite.position.set(lateral, archHeight + 5.2, 0);
      this.group.add(glyphSprite);

      this.strings.push({
        mesh,
        mat,
        glyphSprite,
        midWorld: new THREE.Vector3(bridgeOrigin.x + lateral, bridgeOrigin.y + archHeight + 3.2, bridgeOrigin.z),
        energy: 0,
        cooldown: 0,
        glyphAge: 99,
        pluckedOnce: false,
      });
    }
  }

  public update(
    dt: number,
    time: number,
    butterflyPos: THREE.Vector3,
    onPluckString: (stringIdx: number, uniquePluckedCount: number, harmonyJustCompleted: boolean) => void
  ): number[] {
    const energies: number[] = [];
    for (let i = 0; i < this.strings.length; i++) {
      const s = this.strings[i];
      s.cooldown = Math.max(0, s.cooldown - dt);
      s.energy = Math.max(0, s.energy - dt * 0.75);

      const dx = Math.abs(butterflyPos.x - s.midWorld.x);
      const dy = Math.abs(butterflyPos.y - s.midWorld.y);
      const dz = Math.abs(butterflyPos.z - s.midWorld.z);

      if (dx < 1.5 && dy < 6.0 && dz < 17.5 && s.cooldown <= 0) {
        s.energy = 1.0;
        s.cooldown = 0.62;
        s.glyphAge = 0;
        s.pluckedOnce = true;

        const uniqueCount = this.strings.filter((x) => x.pluckedOnce).length;
        const harmonyJustDone = !this.harmonyFired && uniqueCount >= 5;
        if (harmonyJustDone) this.harmonyFired = true;
        onPluckString(i, uniqueCount, harmonyJustDone);
      }

      // Animate rising 3D musical calligraphy glyph above plucked string
      if (s.glyphAge < 2.2) {
        s.glyphAge += dt;
        const t = s.glyphAge / 2.2;
        const lateral = ((i - 3) / 3) * 4.2;
        s.glyphSprite.position.set(lateral, 9.5 + t * 6.5, 0);
        const scale = 2.6 + Math.sin(t * Math.PI) * 1.8;
        s.glyphSprite.scale.set(scale, scale, 1);
        (s.glyphSprite.material as THREE.SpriteMaterial).opacity = Math.sin(t * Math.PI) * 0.95;
      } else {
        (s.glyphSprite.material as THREE.SpriteMaterial).opacity = 0;
      }

      s.mat.uniforms.uTime.value = time;
      s.mat.uniforms.uEnergy.value = s.energy;
      energies.push(s.energy);
    }
    return energies;
  }

  public dispose(): void {
    for (const s of this.strings) {
      s.mesh.geometry.dispose();
      s.mat.dispose();
      const sm = s.glyphSprite.material as THREE.SpriteMaterial;
      sm.map?.dispose();
      sm.dispose();
    }
  }
}
