import * as THREE from 'three';
import { RealmId } from '../types';
import { AssetVault } from '../core/AssetVault';
import { REALM_ROUTES, SCENIC_QUIZZES, ScenicQuizQuestion } from '../story/QuizAndRouteData';

export interface RouteUpdateResult {
  nearQuiz: ScenicQuizQuestion | null;
  inWindStream: boolean;
  doorJustOpened: boolean;
  dominoLitPos: THREE.Vector3 | null;
  passedRingIndex: number; // -1 if none this frame
  passedRingsCount: number;
  allRingsJustCompleted: boolean;
}

/**
 * AAA Motion-Reactive Scenic Route & Exploration Gameplay System ("随运动而动的路线场景 + 风景问答 + 灵风穿环")
 * Zero floating parts — every monument & pier is firmly anchored into the mirror sea:
 * 1. Translucent Flowing Silk Wind-Stream Ribbon (`灵风御道`) + 6 Musical Pentatonic Wind-Rings (`灵风穿环`)
 * 2. Grounded Domino-Awakening Lantern Piers along the scenic route that physically bloom & ignite as you sweep past!
 * 3. 2–3 Grounded Scenic Poetry & Culture Quiz Shrines (`飞花诗碑`) with glowing circular spark auras!
 */
export class ReactiveRouteAndExplorationSystem {
  public readonly group = new THREE.Group();
  private readonly realm: RealmId;

  // 1. Flowing Scenic Wind-Stream Ribbon + 6 Musical Wind-Chime Rings
  private windCurve: THREE.CatmullRomCurve3 | null = null;
  private windStreamMat: THREE.ShaderMaterial | null = null;
  private readonly windRings: Array<{
    mesh: THREE.Mesh;
    mat: THREE.ShaderMaterial;
    pos: THREE.Vector3;
    passed: boolean;
  }> = [];
  private passedRingsCount = 0;

  // 3. Domino-Awakening Grounded Route Lantern Piers
  private readonly dominoPositions: THREE.Vector3[] = [];
  private readonly dominoLit: boolean[] = [];
  private dominoFlamePoints: THREE.Points | null = null;
  private dominoFlameMat: THREE.ShaderMaterial | null = null;
  private dominoEnergyAttr: Float32Array | null = null;

  // 4. Grounded Scenic Poetry Quiz Shrines (`飞花诗碑`)
  private readonly quizShrines: Array<{
    quiz: ScenicQuizQuestion;
    group: THREE.Group;
    haloMat: THREE.ShaderMaterial;
    orb: THREE.Mesh;
    solved: boolean;
  }> = [];

  // Shared Circular Burst Sparks (120 circular starlight motes fired on wind-ring pass / gate open / quiz solve — ZERO squares!)
  private readonly burstCount = 120;
  private readonly burstPoints: THREE.Points;
  private readonly burstMat: THREE.ShaderMaterial;
  private readonly burstPos: Float32Array;
  private readonly burstVel: Float32Array;
  private readonly burstLife: Float32Array;
  private readonly burstSize: Float32Array;
  private burstCursor = 0;

  constructor(realm: RealmId) {
    this.realm = realm;
    this.group.name = `ReactiveRouteSystem_${realm}`;

    this.burstPos = new Float32Array(this.burstCount * 3);
    this.burstVel = new Float32Array(this.burstCount * 3);
    this.burstLife = new Float32Array(this.burstCount);
    this.burstSize = new Float32Array(this.burstCount);
    this.burstPos.fill(-999);
    this.burstSize.fill(1.0);

    const bGeo = new THREE.BufferGeometry();
    bGeo.setAttribute('position', new THREE.BufferAttribute(this.burstPos, 3));
    bGeo.setAttribute('aLife', new THREE.BufferAttribute(this.burstLife, 1));
    bGeo.setAttribute('aSize', new THREE.BufferAttribute(this.burstSize, 1));

    this.burstMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color('#ffe08c') },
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
          gl_PointSize = aLife > 0.01 ? clamp((aSize * 120.0 * uPixelRatio) / dist, 1.5, 34.0) : 0.0;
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
          float core = exp(-r * r * 30.0);
          float halo = exp(-r * r * 7.0) * 0.45;
          vec3 col = mix(uColor, vec3(1.0, 0.98, 0.90), core);
          gl_FragColor = vec4(col * 1.35, clamp(core + halo, 0.0, 1.0) * smoothstep(0.0, 0.25, vLife));
        }
      `,
    });
    this.burstPoints = new THREE.Points(bGeo, this.burstMat);
    this.burstPoints.frustumCulled = false;
    this.group.add(this.burstPoints);
  }

  public async build(vault: AssetVault, solvedQuizIds: Set<string>): Promise<void> {
    const route = REALM_ROUTES[this.realm];
    const tintMode =
      this.realm === 'starsea'
        ? 'starsea'
        : this.realm === 'inkcloud'
          ? 'inkcloud_qinglv'
          : this.realm === 'crystal'
            ? 'crystal_liuli'
            : 'taiji_cosmos';
    const accentHex =
      this.realm === 'starsea'
        ? '#f5cb70'
        : this.realm === 'inkcloud'
          ? '#7ae4c6'
          : this.realm === 'crystal'
            ? '#d49cff'
            : '#f8dc8c';
    const accent = new THREE.Color(accentHex);

    // 1. FLOWING SCENIC WIND-STREAM RIBBON (`灵风御道`) + 6 MUSICAL WIND-CHIME RINGS (`灵风穿环`)
    this.windCurve = new THREE.CatmullRomCurve3(route.windStreamPoints);
    const streamGeo = new THREE.TubeGeometry(this.windCurve, 96, 0.26, 8, false);
    this.windStreamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: accent },
        uColorB: { value: new THREE.Color('#74ede4') },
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
        uniform vec3 uColorA;
        uniform vec3 uColorB;
        varying vec2 vUv;
        void main() {
          float flow = 0.5 + 0.5 * sin(vUv.x * 36.0 - uTime * 4.5);
          float pulse = smoothstep(0.15, 0.92, sin(vUv.x * 14.0 - uTime * 2.2) * 0.5 + 0.5);
          float endFade = smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x);
          vec3 col = mix(uColorA, uColorB, flow);
          gl_FragColor = vec4(col * 1.15, (0.08 + 0.22 * pulse * flow) * endFade);
        }
      `,
    });
    const streamMesh = new THREE.Mesh(streamGeo, this.windStreamMat);
    this.group.add(streamMesh);

    const ringGeo = new THREE.TorusGeometry(3.8, 0.13, 14, 56);
    for (const rSpec of route.windRingPositions) {
      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: accent.clone() },
          uPassed: { value: 0 },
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
          uniform vec3 uColor;
          uniform float uPassed;
          varying vec2 vUv;
          void main() {
            float wave = 0.55 + 0.45 * sin(vUv.x * 18.84 - uTime * (2.6 + uPassed * 2.4));
            vec3 col = mix(uColor, vec3(0.55, 0.98, 0.90), uPassed * 0.7);
            gl_FragColor = vec4(col * (1.2 + uPassed * 0.6) * wave, 0.65 * wave + 0.18);
          }
        `,
      });
      const ring = new THREE.Mesh(ringGeo, mat);
      ring.position.copy(rSpec.pos);
      ring.rotation.y = rSpec.yaw;
      this.group.add(ring);
      this.windRings.push({ mesh: ring, mat, pos: rSpec.pos.clone(), passed: false });
    }

    // 3. GROUNDED DOMINO-AWAKENING LANTERN PIERS ALONG THE SCENIC ROUTE (ZERO FLOATING PARTS!)
    const [pierSrc, lanternSrc] = await Promise.all([
      vault.extractInstancedSource('dragon_pillar', 5.4, {
        emissiveHex: 0x261e12,
        emissiveIntensity: 0.2,
        realmTintMode: tintMode,
      }),
      vault.extractInstancedSource('floating_lantern', 2.4, {
        emissiveHex: 0xffa642,
        emissiveIntensity: 0.65,
      }),
    ]);

    const dCount = route.dominoLanterns.length;
    const dummy = new THREE.Object3D();
    const pierMesh = new THREE.InstancedMesh(pierSrc.geometry, pierSrc.material, dCount);
    const lanternMesh = new THREE.InstancedMesh(lanternSrc.geometry, lanternSrc.material, dCount);
    const flamePos = new Float32Array(dCount * 3);
    this.dominoEnergyAttr = new Float32Array(dCount);

    route.dominoLanterns.forEach((pt, i) => {
      this.dominoPositions.push(pt.clone());
      this.dominoLit.push(false);
      this.dominoEnergyAttr![i] = 0.18; // Dim dormant glow until butterfly flies past!

      dummy.position.set(pt.x, -0.35, pt.z);
      dummy.rotation.set(0, i * 0.7, 0);
      dummy.scale.setScalar(1.0);
      dummy.updateMatrix();
      pierMesh.setMatrixAt(i, dummy.matrix);

      // Seated directly on top of the 5.4m pier (y = 5.05 — zero gap!)
      dummy.position.set(pt.x, 5.0, pt.z);
      dummy.scale.setScalar(0.95);
      dummy.updateMatrix();
      lanternMesh.setMatrixAt(i, dummy.matrix);

      flamePos[i * 3] = pt.x;
      flamePos[i * 3 + 1] = 6.2;
      flamePos[i * 3 + 2] = pt.z;
    });
    pierMesh.instanceMatrix.needsUpdate = true;
    lanternMesh.instanceMatrix.needsUpdate = true;
    this.group.add(pierMesh, lanternMesh);

    const fGeo = new THREE.BufferGeometry();
    fGeo.setAttribute('position', new THREE.BufferAttribute(flamePos, 3));
    fGeo.setAttribute('aEnergy', new THREE.BufferAttribute(this.dominoEnergyAttr, 1));
    this.dominoFlameMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#ffc462') },
      },
      vertexShader: /* glsl */ `
        attribute float aEnergy;
        uniform float uTime;
        varying float vEnergy;
        void main() {
          vEnergy = aEnergy;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float dist = max(1.0, -mv.z);
          float flick = 0.88 + 0.12 * sin(uTime * 5.0 + position.x);
          gl_PointSize = clamp(((160.0 + aEnergy * 280.0) * flick) / dist, 3.0, 62.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        uniform vec3 uColor;
        varying float vEnergy;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float r = length(c);
          if (r > 0.5) discard;
          float core = exp(-r * r * 26.0);
          float halo = exp(-r * r * 6.0) * 0.55;
          vec3 col = mix(uColor, vec3(1.0, 0.97, 0.86), core);
          gl_FragColor = vec4(col * (0.65 + vEnergy * 1.15), clamp(core + halo, 0.0, 1.0) * (0.35 + vEnergy * 0.65));
        }
      `,
    });
    this.dominoFlamePoints = new THREE.Points(fGeo, this.dominoFlameMat);
    this.dominoFlamePoints.frustumCulled = false;
    this.group.add(this.dominoFlamePoints);

    // 4. GROUNDED SCENIC POETRY QUIZ SHRINES (`飞花诗碑`)
    const quizzes = SCENIC_QUIZZES[this.realm];
    for (const q of quizzes) {
      const solved = solvedQuizIds.has(q.id);
      const sg = new THREE.Group();
      sg.position.set(q.position.x, -0.3, q.position.z);

      // Grounded stone pillar + carved lotus altar seated firmly in the water!
      const [pillarBase, lotusCollar] = await Promise.all([
        vault.instantiate('dragon_pillar', 6.8, {
          emissiveHex: 0x2e2414,
          emissiveIntensity: 0.25,
          realmTintMode: tintMode,
        }),
        vault.instantiate('crystal_lotus', 2.4, {
          emissiveHex: 0x3f6e66,
          emissiveIntensity: 0.35,
          realmTintMode: tintMode,
        }),
      ]);
      lotusCollar.position.y = 0.05;
      lotusCollar.scale.set(1.4, 0.9, 1.4);
      sg.add(pillarBase, lotusCollar);

      // Shimmering Jade-Gold Poetry Seal Orb hovering directly atop the grounded stone column (y = 8.4)
      const haloMat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uSolved: { value: solved ? 1.0 : 0.0 },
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
          uniform float uSolved;
          varying vec2 vUv;
          void main() {
            vec2 p = (vUv - 0.5) * 2.0;
            float r = length(p);
            if (r > 1.0) discard;
            float ring = exp(-pow((r - 0.72) * 12.0, 2.0));
            float core = exp(-r * r * 10.0) * 0.85;
            float glint = (exp(-abs(p.x) * 16.0) * exp(-abs(p.y) * 3.5) + exp(-abs(p.y) * 16.0) * exp(-abs(p.x) * 3.5)) * 0.45;
            vec3 cPending = vec3(0.46, 0.94, 0.86);
            vec3 cSolved = vec3(1.0, 0.82, 0.42);
            vec3 col = mix(cPending, cSolved, uSolved);
            float pulse = 0.8 + 0.2 * sin(uTime * 3.2);
            gl_FragColor = vec4(col * 1.35 * pulse, clamp(ring * 0.85 + core + glint, 0.0, 1.0));
          }
        `,
      });
      const orb = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), haloMat);
      orb.position.y = 8.5;
      sg.add(orb);

      this.group.add(sg);
      this.quizShrines.push({ quiz: q, group: sg, haloMat, orb, solved });
    }
  }

  public markQuizSolved(quizId: string): void {
    const found = this.quizShrines.find((s) => s.quiz.id === quizId);
    if (found) {
      found.solved = true;
      found.haloMat.uniforms.uSolved.value = 1.0;
      this.emitBurst(found.quiz.position.clone().add(new THREE.Vector3(0, 8.2, 0)), 26);
    }
  }

  public emitBurst(origin: THREE.Vector3, count = 22): void {
    for (let i = 0; i < count; i++) {
      const idx = this.burstCursor;
      this.burstCursor = (this.burstCursor + 1) % this.burstCount;
      this.burstPos[idx * 3] = origin.x + (Math.random() - 0.5) * 2.0;
      this.burstPos[idx * 3 + 1] = origin.y + (Math.random() - 0.5) * 2.0;
      this.burstPos[idx * 3 + 2] = origin.z + (Math.random() - 0.5) * 2.0;
      const a = Math.random() * Math.PI * 2;
      const spd = 2.5 + Math.random() * 5.2;
      this.burstVel[idx * 3] = Math.cos(a) * spd;
      this.burstVel[idx * 3 + 1] = 1.2 + Math.random() * 4.5;
      this.burstVel[idx * 3 + 2] = Math.sin(a) * spd;
      this.burstLife[idx] = 1.0;
      this.burstSize[idx] = 0.8 + Math.random() * 1.2;
    }
  }

  public update(dt: number, time: number, playerPos: THREE.Vector3, cameraPos: THREE.Vector3): RouteUpdateResult {
    const cDt = Math.min(dt, 0.05);
    const doorJustOpened = false;
    let dominoLitPos: THREE.Vector3 | null = null;
    let passedRingIndex = -1;
    let allRingsJustCompleted = false;
    let nearQuiz: ScenicQuizQuestion | null = null;

    // 1. Wind-Stream & 6 Musical Pentatonic Wind-Chime Rings
    if (this.windStreamMat) this.windStreamMat.uniforms.uTime.value = time;
    let inWindStream = false;
    if (this.windCurve) {
      const sample = new THREE.Vector3();
      for (let s = 0; s <= 12; s++) {
        this.windCurve.getPointAt(s / 12, sample);
        if (playerPos.distanceTo(sample) < 6.5) {
          inWindStream = true;
          break;
        }
      }
    }

    for (let i = 0; i < this.windRings.length; i++) {
      const r = this.windRings[i];
      r.mat.uniforms.uTime.value = time;
      r.mesh.rotation.z = time * (r.passed ? 1.2 : 0.45) * (i % 2 === 0 ? 1 : -1);
      if (!r.passed && playerPos.distanceTo(r.pos) < 4.5) {
        r.passed = true;
        r.mat.uniforms.uPassed.value = 1.0;
        this.passedRingsCount++;
        passedRingIndex = i;
        this.emitBurst(r.pos, 26);
        if (this.passedRingsCount >= this.windRings.length) {
          allRingsJustCompleted = true;
        }
      }
    }

    // 3. Domino-Awakening Grounded Route Lanterns (ignite as butterfly glides past!)
    if (this.dominoFlameMat && this.dominoEnergyAttr && this.dominoFlamePoints) {
      this.dominoFlameMat.uniforms.uTime.value = time;
      let dirty = false;
      for (let i = 0; i < this.dominoPositions.length; i++) {
        const dp = this.dominoPositions[i];
        const d = Math.hypot(playerPos.x - dp.x, playerPos.z - dp.z);
        if (!this.dominoLit[i] && d < 17.5) {
          this.dominoLit[i] = true;
          dominoLitPos = dp;
          this.emitBurst(new THREE.Vector3(dp.x, 6.2, dp.z), 12);
        }
        const targetE = this.dominoLit[i] ? 1.0 : 0.16;
        if (Math.abs(this.dominoEnergyAttr[i] - targetE) > 0.01) {
          this.dominoEnergyAttr[i] = THREE.MathUtils.lerp(this.dominoEnergyAttr[i], targetE, Math.min(1, cDt * 3.8));
          dirty = true;
        }
      }
      if (dirty) {
        (this.dominoFlamePoints.geometry.attributes.aEnergy as THREE.BufferAttribute).needsUpdate = true;
      }
    }

    // 4. Grounded Scenic Poetry Quiz Shrines (billboard shimmering seal orbs toward camera)
    let bestQuizDist = 13.5;
    for (const s of this.quizShrines) {
      s.haloMat.uniforms.uTime.value = time;
      s.orb.position.y = 8.5 + Math.sin(time * 2.2 + s.quiz.position.x) * 0.35;
      s.orb.lookAt(cameraPos);
      const d = Math.hypot(playerPos.x - s.quiz.position.x, playerPos.z - s.quiz.position.z);
      if (d < bestQuizDist && playerPos.y < 19.0) {
        bestQuizDist = d;
        nearQuiz = s.quiz;
      }
    }

    // 5. Update Circular Burst Sparks
    for (let i = 0; i < this.burstCount; i++) {
      if (this.burstLife[i] > 0) {
        this.burstLife[i] = Math.max(0, this.burstLife[i] - cDt * 0.85);
        this.burstPos[i * 3] += this.burstVel[i * 3] * cDt;
        this.burstPos[i * 3 + 1] += this.burstVel[i * 3 + 1] * cDt;
        this.burstPos[i * 3 + 2] += this.burstVel[i * 3 + 2] * cDt;
        this.burstVel[i * 3 + 1] -= 2.4 * cDt;
      } else {
        this.burstPos[i * 3 + 1] = -999;
      }
    }
    (this.burstPoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.burstPoints.geometry.attributes.aLife as THREE.BufferAttribute).needsUpdate = true;
    (this.burstPoints.geometry.attributes.aSize as THREE.BufferAttribute).needsUpdate = true;

    return {
      nearQuiz,
      inWindStream,
      doorJustOpened,
      dominoLitPos,
      passedRingIndex,
      passedRingsCount: this.passedRingsCount,
      allRingsJustCompleted,
    };
  }

  public dispose(): void {
    this.windStreamMat?.dispose();
    this.windRings.forEach((r) => {
      r.mesh.geometry.dispose();
      r.mat.dispose();
    });
    this.dominoFlamePoints?.geometry.dispose();
    this.dominoFlameMat?.dispose();
    this.quizShrines.forEach((s) => {
      s.orb.geometry.dispose();
      s.haloMat.dispose();
    });
    this.burstPoints.geometry.dispose();
    this.burstMat.dispose();
    AssetVault.disposeSubtree(this.group);
  }
}
