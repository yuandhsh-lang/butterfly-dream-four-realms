import * as THREE from 'three';
import {
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from 'postprocessing';
import { ButterflySkin, PerfSnapshot, QualityTier, RealmId } from '../types';
import { AssetVault } from './AssetVault';
import { ChineseSoundscapeEngine } from '../audio/ChineseSoundscapeEngine';
import { ButterflyHero, FlightInputState } from '../gameplay/ButterflyHero';
import { buildRealm, BuiltRealm } from '../realms/RealmBuilder';
import { ScrollMenuAndHud } from '../ui/ScrollMenuAndHud';
import {
  ALL_ANTHOLOGY_VERSES,
  GATE_APPROACH_VERSES,
  GUQIN_HARMONY_VERSE,
  REALM_ENTRY_VERSES,
  REALM_ORDER,
  REALMS_META,
  STORY_WAYPOINTS,
} from '../story/storyData';
import { CHAPTER_QUESTS, DaoTrait, FINAL_ENDINGS } from '../story/MainQuestData';
import { ALL_SCENIC_QUIZZES, getScholarRank, ScenicQuizQuestion } from '../story/QuizAndRouteData';
import { ALL_SCENE_CINEMAS, CinemaStoryBeat, SceneCinemaSpec } from '../story/SceneCinemaData';
import { HORIZON_MYTH_STORIES, HorizonMythStorySpec } from '../story/HorizonLoreData';
import { RealmCharacterSpec } from '../story/CharacterStoryData';
import { REALM_SKY_CONFIGS } from '../shaders/ChineseSkyShader';

export class DreamApp {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly composer: EffectComposer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly pmrem: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;

  private readonly vault = new AssetVault();
  private readonly audio = new ChineseSoundscapeEngine();
  private readonly butterfly = new ButterflyHero();
  private readonly ui: ScrollMenuAndHud;

  private currentRealm: BuiltRealm | null = null;
  private currentRealmId: RealmId = 'starsea';
  private quality: QualityTier = 'balanced';
  private isSwitching = false;
  private gateApproachShownForRealm = false;
  private epilogueTriggered = false;

  // ==================== 4-CHAPTER MAIN STORYLINE STATE (《寻梦四章 · 庄周物化记》) ====================
  private readonly completedStepIds = new Set<string>();
  private readonly completedMeditations = new Set<RealmId>();
  private readonly solvedQuizIds = new Set<string>();
  private readonly watchedCinemaIds = new Set<string>();
  private readonly conversedCharacterIds = new Set<string>();
  private readonly daoTraits: Record<DaoTrait, number> = { xiaoyao: 0, ximeng: 0, qiwu: 0 };
  private guqinUniqueStrings = 0;
  private activeNearQuiz: ScenicQuizQuestion | null = null;
  private activeNearCharacter: RealmCharacterSpec | null = null;
  private activeNearReplayCinema: SceneCinemaSpec | null = null;
  private activeNearReplayHorizon: HorizonMythStorySpec | null = null;
  private lastLanternFishGreetSec = -20;
  private isSceneMoviePlaying = false;
  private activeHorizonStory: HorizonMythStorySpec | null = null;
  private horizonStoryElapsed = 0;
  private horizonStoryLastBeatIdx = -1;
  private horizonGazeIndex = 0;
  private horizonAutoCooldown = 3.5;
  private readonly liveHorizonLookSmooth = new THREE.Vector3();
  private baseBloomIntensity = 0.58;
  private currentRealmRingsPassed = 0;
  private lastWindBoostSec = -10;

  // Black-Myth-Style Meditation Vista Cinema state
  private meditating = false;
  private meditationElapsed = 0;
  private readonly meditationDuration = 9.0;
  private meditationLastLineIdx = -1;

  // Story & physical feedback trackers
  private readonly triggeredWaypoints = new Set<string>();
  private waypointCooldown = 3.5;
  private lastCollisionSoundSec = -10;

  // Input & Pointer-Lock steering state
  private readonly input: FlightInputState = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    up: false,
    down: false,
    boost: false,
  };
  private isPointerLocked = false;
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // Performance & 20-cycle stress metrics
  private readonly frameTimesMs: number[] = [];
  private lastNow = performance.now();
  private elapsedSec = 0;
  private perfReportTimer = 0;
  private stressRunning = false;
  private stressCyclesDone = 0;
  private stressLog: Array<{ cycle: number; realm: RealmId; geometries: number; textures: number; ms: number }> = [];

  private bloomEffect!: BloomEffect;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.applyQualityPixelRatio();

    this.camera = new THREE.PerspectiveCamera(54, window.innerWidth / window.innerHeight, 0.25, 1350);
    this.pmrem = new THREE.PMREMGenerator(this.renderer);

    // High-performance pmndrs merged postprocessing pipeline
    this.composer = new EffectComposer(this.renderer, {
      frameBufferType: THREE.HalfFloatType,
    });
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomEffect = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: 0.80,
      luminanceSmoothing: 0.28,
      intensity: 0.58,
      radius: 0.7,
    });
    const toneMapping = new ToneMappingEffect({
      mode: ToneMappingMode.ACES_FILMIC,
    });
    const vignette = new VignetteEffect({
      eskil: false,
      offset: 0.26,
      darkness: 0.4,
    });
    this.composer.addPass(new EffectPass(this.camera, this.bloomEffect, toneMapping, vignette));

    this.scene.add(this.butterfly.root, this.butterfly.trailsGroup);

    this.ui = new ScrollMenuAndHud(uiRoot, {
      onStartFromPrologue: () => {
        this.audio.unlock();
        this.audio.playSealChord();
        this.butterfly.cinematicTitleOrbit = false;
        this.ui.showChapterBanner(this.currentRealmId);
        this.syncChapterQuestUI();
        this.waypointCooldown = 5.5;
        setTimeout(() => {
          this.ui.showVerse(REALM_ENTRY_VERSES[this.currentRealmId]);
        }, 1250);
      },
      onSelectRealm: (realm) => {
        this.audio.unlock();
        this.butterfly.cinematicTitleOrbit = false;
        void this.switchRealm(realm, false);
      },
      onToggleSkin: (): ButterflySkin => {
        this.audio.unlock();
        const skin = this.butterfly.toggleSkin();
        this.audio.playBianzhongBell(3, true);
        return skin;
      },
      onTriggerSpiritPulse: () => {
        this.triggerSpiritPulse();
      },
      onSelectQuality: (q) => {
        this.quality = q;
        this.applyQualityPixelRatio();
        void this.switchRealm(this.currentRealmId, false);
      },
      onToggleMute: () => {
        this.audio.unlock();
        const next = !this.audio.isMuted();
        this.audio.setMuted(next);
        return next;
      },
      onResetSafePoint: () => {
        this.endMeditation(false);
        this.finishActiveSceneCinema(false);
        this.butterfly.resetToSafePoint();
      },
      onRun20TransitionStressTest: () => {
        void this.run20CycleStressTest();
      },
      onRestartFullJourney: () => {
        this.epilogueTriggered = false;
        this.triggeredWaypoints.clear();
        this.completedStepIds.clear();
        this.completedMeditations.clear();
        this.solvedQuizIds.clear();
        this.watchedCinemaIds.clear();
        this.conversedCharacterIds.clear();
        this.currentRealmRingsPassed = 0;
        this.activeNearQuiz = null;
        this.activeNearCharacter = null;
        this.activeNearReplayCinema = null;
        this.finishActiveSceneCinema(false);
        this.daoTraits.xiaoyao = 0;
        this.daoTraits.ximeng = 0;
        this.daoTraits.qiwu = 0;
        this.guqinUniqueStrings = 0;
        void this.switchRealm('starsea', false);
      },
      onPlaySceneCinema: (spec) => {
        void this.playSceneCinemaFromAnyRealm(spec);
      },
      onPlayHorizonStory: (spec) => {
        void this.playHorizonStoryFromAnyRealm(spec);
      },
      onTriggerHorizonGaze: () => {
        this.triggerCurrentRealmHorizonGaze();
      },
      onSkipSceneCinema: () => {
        this.finishActiveSceneCinema(true);
      },
      onMenuStateChange: (open) => {
        if (open) {
          this.exitPointerLock();
          this.clearFlightInputs();
        }
      },
    });

    this.bindInputListeners();
    this.exposeInspectionApi();
  }

  private clearFlightInputs(): void {
    this.input.forward = false;
    this.input.backward = false;
    this.input.left = false;
    this.input.right = false;
    this.input.up = false;
    this.input.down = false;
    this.input.boost = false;
    this.isDragging = false;
  }

  private exitPointerLock(): void {
    if (document.pointerLockElement === this.canvas && document.exitPointerLock) {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore browser exitPointerLock restrictions
      }
    }
  }

  private applyQualityPixelRatio(): void {
    const cap = this.quality === 'ultra' ? 1.5 : this.quality === 'balanced' ? 1.15 : 0.85;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, cap));
    this.baseBloomIntensity = this.quality === 'smooth' ? 0.34 : 0.58;
    if (this.bloomEffect) {
      this.bloomEffect.intensity = this.baseBloomIntensity;
    }
  }

  private updateRealmEnvironment(realm: RealmId): void {
    if (this.envRenderTarget) {
      this.envRenderTarget.dispose();
      this.envRenderTarget = null;
    }
    const cfg = REALM_SKY_CONFIGS[realm];
    const envScene = new THREE.Scene();
    const domeGeo = new THREE.SphereGeometry(20, 16, 12);
    const domeMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: {
        uTop: { value: cfg.zenithColor.clone().lerp(new THREE.Color('#ffffff'), 0.28) },
        uMid: { value: cfg.horizonColor.clone().lerp(cfg.accentColor, 0.38) },
        uBot: { value: cfg.zenithColor.clone().multiplyScalar(0.6) },
      },
      vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
      fragmentShader: `
        varying vec3 vP; uniform vec3 uTop; uniform vec3 uMid; uniform vec3 uBot;
        void main(){
          float y = vP.y;
          vec3 c = y >= 0.0 ? mix(uMid, uTop, smoothstep(0.0, 0.8, y)) : mix(uMid, uBot, smoothstep(0.0, 0.8, -y));
          gl_FragColor = vec4(c * 1.5, 1.0);
        }
      `,
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    envScene.add(dome);
    this.envRenderTarget = this.pmrem.fromScene(envScene, 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    domeGeo.dispose();
    domeMat.dispose();
  }

  public async boot(): Promise<void> {
    this.ui.setLoadingProgress(0.24, '正在唤醒全精度双版琉璃彩蝶与五声雅乐…');
    await this.butterfly.loadModels(this.vault);

    this.ui.setLoadingProgress(0.66, '正在构筑第一回 · 浮生星海全景远山、北冥鲲鹏与主线仪轨…');
    await this.loadRealmInternal('starsea', false);

    this.ui.setLoadingProgress(1.0, '长卷初展 · 蝶梦启程');
    setTimeout(() => this.ui.hideLoading(), 320);

    this.lastNow = performance.now();
    this.tick();
  }

  /** Synchronize Song-Ink Main Quest Ribbon, 3D Golden Sky-Beam Guide, World Awakening & Immortal Gate seal state */
  private syncChapterQuestUI(): void {
    const ch = CHAPTER_QUESTS[this.currentRealmId];
    const doneCount = ch.steps.filter((s) => this.completedStepIds.has(s.id)).length;
    const nextStep = ch.steps.find((s) => !this.completedStepIds.has(s.id));

    if (this.currentRealm) {
      this.currentRealm.setWorldAwakening(doneCount / ch.steps.length);
      this.currentRealm.gate.setStoryUnlocked(doneCount >= ch.steps.length);
      // Position the ONE unmistakable 3D Golden Story Guide Sky-Beam on the active next objective!
      const guideTarget = nextStep ? nextStep.targetPos : this.currentRealm.gate.getGateCenterWorld();
      this.currentRealm.setQuestGuideTarget(guideTarget);
      if (this.completedMeditations.has(this.currentRealmId)) {
        this.currentRealm.meditationShrine.markCompleted();
      }
    }
    this.ui.updateDiscoveryCount(doneCount);

    if (nextStep) {
      let desc = nextStep.objectiveText;
      if (nextStep.kind === 'guqin_five') {
        desc = `${nextStep.objectiveText}（当前已鸣五音：${Math.min(5, this.guqinUniqueStrings)}/5）`;
      }
      this.ui.updateQuestTracker(
        `${ch.chapterLabel} · ${ch.chapterName}`,
        doneCount,
        ch.steps.length,
        nextStep.shortTitle,
        desc,
        nextStep.actionHint
      );
    } else {
      this.ui.updateQuestTracker(
        `${ch.chapterLabel} · 仙门已自动开启`,
        ch.steps.length,
        ch.steps.length,
        '终步 · 直接飞入已开启的仙门',
        '本回剧情已圆满，仙门与时空隧道已自动大开！朝金色天柱直接飞入光门前往下一回。',
        '直接飞入仙门光芒即可穿越 · 按 E 唤引路流光'
      );
    }
  }

  private updateLiveQuestDirection(): void {
    if (!this.currentRealm) return;
    const ch = CHAPTER_QUESTS[this.currentRealmId];
    const nextStep = ch.steps.find((s) => !this.completedStepIds.has(s.id));
    const target = nextStep ? nextStep.targetPos : this.currentRealm.gate.getGateCenterWorld();

    const toTarget = new THREE.Vector3(
      target.x - this.butterfly.position.x,
      0,
      target.z - this.butterfly.position.z
    );
    const dist = Math.round(toTarget.length());
    if (dist <= 13) {
      this.ui.updateQuestDirectionText('就在眼前');
      return;
    }
    toTarget.normalize();
    const fwd = this.butterfly.getForwardVector(new THREE.Vector3());
    fwd.y = 0;
    if (fwd.lengthSq() < 0.001) fwd.set(0, 0, -1);
    fwd.normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const dotF = fwd.dot(toTarget);
    const dotR = right.dot(toTarget);

    let dirLabel = '正前方';
    if (dotF > 0.62) dirLabel = '正前方';
    else if (dotF > 0.15) dirLabel = dotR >= 0 ? '右前方' : '左前方';
    else if (dotF > -0.45) dirLabel = dotR >= 0 ? '正右侧' : '正左侧';
    else dirLabel = '身后';

    this.ui.updateQuestDirectionText(`${dirLabel} ${dist}米`);
  }

  private completeQuestStep(stepId: string, triggerAwakeningBurst = true): void {
    if (this.completedStepIds.has(stepId)) return;
    this.completedStepIds.add(stepId);
    const ch = CHAPTER_QUESTS[this.currentRealmId];
    const doneCount = ch.steps.filter((s) => this.completedStepIds.has(s.id)).length;
    this.syncChapterQuestUI();

    if (triggerAwakeningBurst) {
      this.butterfly.triggerDewSurge();
      if (doneCount >= ch.steps.length) {
        // FULL CHAPTER STORY COMPLETE -> AUTOMATICALLY UNLOCK & OPEN THE IMMORTAL GATE & TUNNEL!
        this.ui.unlockSeal(REALMS_META[this.currentRealmId].sealId);
        this.audio.playGateOpenFanfare();
        this.currentRealm?.leviathans.triggerImmediateFlyby();
        window.setTimeout(() => {
          this.ui.showVerse({
            id: `gate_auto_open_${this.currentRealmId}`,
            realm: this.currentRealmId,
            text: '本回剧情圆满，仙门已自动破封大开！请随金色天柱直接飞入时空隧道，前往下一重梦境。',
            sourceNote: `${ch.chapterLabel} · 仙门自启`,
            sealLabel: '启门',
            effect: 'golden_seal',
            durationSec: 7.0,
          });
        }, 1600);
      }
    }
  }

  /** Begin Black-Myth-style 9s Cinematic Scenic Meditation Vista */
  private startMeditation(): void {
    if (!this.currentRealm || this.meditating || this.ui.isModalBlockingFlight()) return;
    this.meditating = true;
    this.meditationElapsed = 0;
    this.meditationLastLineIdx = -1;
    this.clearFlightInputs();
    this.exitPointerLock();

    const spec = this.currentRealm.meditationShrine.spec;
    this.ui.setMeditationCinema(true, spec.title, spec.lines[0]);
    this.audio.playSealChord();
    // Guarantee an awe-inspiring Kunpeng / Peng-Phoenix flyby across the vista during meditation!
    this.currentRealm.leviathans.triggerImmediateFlyby();
  }

  private endMeditation(completedNaturally: boolean): void {
    if (!this.meditating) return;
    this.meditating = false;
    this.ui.setMeditationCinema(false);

    if (completedNaturally || this.meditationElapsed >= 2.8) {
      const ch = CHAPTER_QUESTS[this.currentRealmId];
      const medStep = ch.steps.find((s) => s.kind === 'meditation');
      const alreadyDone = this.completedMeditations.has(this.currentRealmId);
      this.completedMeditations.add(this.currentRealmId);
      this.currentRealm?.meditationShrine.markCompleted();
      if (medStep && !this.completedStepIds.has(medStep.id)) {
        this.completeQuestStep(medStep.id, true);
      }
      if (!alreadyDone) {
        this.audio.playBianzhongBell(4, true);
        this.ui.showVerse({
          id: `med_done_${this.currentRealmId}`,
          realm: this.currentRealmId,
          text: ch.meditation.lines[ch.meditation.lines.length - 1],
          sourceNote: ch.meditation.sourceNote,
          sealLabel: '静思',
          effect: 'ink_dissolve',
          durationSec: 6.5,
        });
      }
    }
  }

  private triggerChapterChoice(): void {
    const ch = CHAPTER_QUESTS[this.currentRealmId];
    const choiceStep = ch.steps.find((s) => s.kind === 'choice');
    if (!choiceStep || this.completedStepIds.has(choiceStep.id)) return;

    this.endMeditation(false);
    this.audio.playBianzhongBell(0, false);
    this.ui.showPhilosophicalChoice(ch.choice, (chosen) => {
      this.daoTraits[chosen.trait]++;
      this.audio.playSealChord();
      this.ui.showVerse(chosen.replyVerse);
      this.completeQuestStep(choiceStep.id, true);
    });
  }

  private getDominantDaoTrait(): DaoTrait {
    if (this.daoTraits.qiwu >= this.daoTraits.xiaoyao && this.daoTraits.qiwu >= this.daoTraits.ximeng) return 'qiwu';
    if (this.daoTraits.xiaoyao >= this.daoTraits.ximeng) return 'xiaoyao';
    return 'ximeng';
  }

  private openNearScenicQuiz(): void {
    const quiz = this.activeNearQuiz;
    if (!quiz || this.ui.isModalBlockingFlight() || this.meditating) return;

    this.audio.unlock();
    this.audio.synthesizeGuqin(329.63, 0.22, 2.8);
    this.ui.showScenicQuiz(quiz, this.solvedQuizIds.has(quiz.id), (solved) => {
      this.solvedQuizIds.add(solved.id);
      this.currentRealm?.routeSystem.markQuizSolved(solved.id);
      this.audio.playSealChord();
      this.butterfly.triggerDewSurge();
      this.ui.updateExplorationStatus(this.currentRealmRingsPassed, 6, this.solvedQuizIds, this.watchedCinemaIds);

      const rank = getScholarRank(this.solvedQuizIds.size);
      this.ui.showVerse({
        id: `quiz_reward_${solved.id}`,
        realm: solved.realm,
        text: solved.rewardPoem,
        sourceNote: `${solved.shrineTitle} · ${rank.title}`,
        sealLabel: '妙对',
        effect: 'golden_seal',
        durationSec: 6.5,
      });
    });
  }

  private playCinemaMusicCue(cue?: CinemaStoryBeat['musicCue']): void {
    if (!cue) return;
    if (cue === 'guqin_low') {
      this.audio.synthesizeGuqin(196.0, 0.28, 4.4);
    } else if (cue === 'guqin_mid') {
      this.audio.synthesizeGuqin(293.66, 0.26, 3.8);
    } else if (cue === 'guqin_high') {
      this.audio.synthesizeGuqin(440.0, 0.24, 3.6);
    } else if (cue === 'bell_cascade') {
      [0, 2, 4, 5].forEach((deg, idx) => {
        window.setTimeout(() => this.audio.playBianzhongBell(deg, true), idx * 170);
      });
    } else if (cue === 'seal_chord') {
      this.audio.playSealChord();
    } else if (cue === 'fanfare') {
      this.audio.playGateOpenFanfare();
    }
  }

  private startSceneCinema(spec: SceneCinemaSpec): void {
    if (!this.currentRealm || this.isSceneMoviePlaying) return;
    this.endMeditation(false);
    this.ui.closeScenicQuiz();
    this.clearFlightInputs();
    this.exitPointerLock();
    this.audio.unlock();

    const started = this.currentRealm.cutsceneDirector.startCutsceneById(spec.id);
    if (!started) return;

    this.isSceneMoviePlaying = true;
    this.ui.setGatePrompt(null);
    this.ui.setSceneMovieActive(started);
    this.audio.playSealChord();
  }

  private finishActiveSceneCinema(markWatched = true): void {
    if (!this.isSceneMoviePlaying) return;
    if (this.activeHorizonStory) {
      const finishedH = this.activeHorizonStory;
      this.activeHorizonStory = null;
      this.horizonStoryElapsed = 0;
      this.horizonStoryLastBeatIdx = -1;
      this.horizonAutoCooldown = 8.0;
      this.isSceneMoviePlaying = false;
      this.ui.setSceneMovieActive(null);
      if (this.bloomEffect) this.bloomEffect.intensity = this.baseBloomIntensity;
      if (markWatched) {
        this.watchedCinemaIds.add(finishedH.id);
        this.ui.updateExplorationStatus(this.currentRealmRingsPassed, 6, this.solvedQuizIds, this.watchedCinemaIds);
        this.butterfly.triggerDewSurge();
      }
      return;
    }
    const finished = this.currentRealm?.cutsceneDirector.stopCutscene(markWatched) ?? null;
    this.isSceneMoviePlaying = false;
    this.ui.setSceneMovieActive(null);
    if (this.bloomEffect) {
      this.bloomEffect.intensity = this.baseBloomIntensity;
    }
    if (markWatched && finished) {
      this.watchedCinemaIds.add(finished.id);
      this.ui.updateExplorationStatus(this.currentRealmRingsPassed, 6, this.solvedQuizIds, this.watchedCinemaIds);
      this.butterfly.triggerDewSurge();
      // Advance main storyline automatically if this movie is the realm's centerpiece cinema step!
      const ch = CHAPTER_QUESTS[this.currentRealmId];
      const cinemaStep = ch.steps.find((s) => s.kind === 'cinema' && s.targetId === finished.id);
      if (cinemaStep && !this.completedStepIds.has(cinemaStep.id)) {
        this.completeQuestStep(cinemaStep.id, true);
      }
    }
  }

  private startHorizonStory(spec: HorizonMythStorySpec): void {
    if (!this.currentRealm || this.isSceneMoviePlaying) return;
    this.endMeditation(false);
    this.ui.closeScenicQuiz();
    this.ui.closeCharacterDialogue();
    this.clearFlightInputs();
    this.exitPointerLock();
    this.audio.unlock();

    this.activeHorizonStory = spec;
    this.horizonStoryElapsed = 0;
    this.horizonStoryLastBeatIdx = -1;
    this.isSceneMoviePlaying = true;
    this.ui.setGatePrompt(null);
    this.ui.setSceneMovieActive(spec);
    this.audio.playSealChord();

    // Align hero titan cleanly when viewing the main West titan story; otherwise lock onto the live quadrant spectacle!
    if (spec.focusKey === 'titan') {
      this.currentRealm.horizonSpectacle.triggerImmediateShowcase(this.elapsedSec);
    }
    if (spec.tracksLiveTitan) {
      this.currentRealm.horizonSpectacle.getLiveTitanWorldPos(this.liveHorizonLookSmooth, spec.focusKey);
    } else {
      this.liveHorizonLookSmooth.copy(spec.lookFrom);
    }
    this.currentRealm.leviathans.triggerImmediateFlyby();
  }

  private triggerCurrentRealmHorizonGaze(): void {
    if (this.ui.isModalBlockingFlight() || this.meditating || this.isSceneMoviePlaying) return;
    const list = HORIZON_MYTH_STORIES[this.currentRealmId];
    if (!list.length) return;
    const pick = list[this.horizonGazeIndex % list.length];
    this.horizonGazeIndex++;
    this.startHorizonStory(pick);
  }

  private async playHorizonStoryFromAnyRealm(spec: HorizonMythStorySpec): Promise<void> {
    this.audio.unlock();
    this.ui.hidePrologue();
    this.butterfly.cinematicTitleOrbit = false;
    this.finishActiveSceneCinema(false);
    if (this.currentRealmId !== spec.realm) {
      await this.switchRealm(spec.realm, false);
    }
    this.startHorizonStory(spec);
  }

  private async playSceneCinemaFromAnyRealm(spec: SceneCinemaSpec): Promise<void> {
    this.audio.unlock();
    this.ui.hidePrologue();
    this.butterfly.cinematicTitleOrbit = false;
    this.finishActiveSceneCinema(false);
    if (this.currentRealmId !== spec.realm) {
      await this.switchRealm(spec.realm, false);
    }
    this.startSceneCinema(spec);
  }

  private openNearCharacterDialogue(): void {
    const ch = this.activeNearCharacter;
    if (!ch || !this.currentRealm || this.ui.isModalBlockingFlight() || this.meditating || this.isSceneMoviePlaying) {
      return;
    }
    this.audio.unlock();
    this.audio.synthesizeGuqin(293.66, 0.22, 3.2);
    this.ui.showCharacterDialogue(ch, this.currentRealm.livingSpirits.characterPortraitDataUrl, (chosen) => {
      this.conversedCharacterIds.add(ch.id);
      this.audio.playSealChord();
      this.butterfly.triggerDewSurge();
      this.currentRealm?.livingSpirits.markCharacterConversed(this.butterfly.position);
      this.ui.showVerse(chosen.rewardVerse);
      // Advance Step 1 of the realm's main storyline cleanly once you've heard the Immortal's story!
      const chapter = CHAPTER_QUESTS[this.currentRealmId];
      const charStep = chapter.steps.find((s) => s.kind === 'character' && s.targetId === ch.id);
      if (charStep && !this.completedStepIds.has(charStep.id)) {
        this.completeQuestStep(charStep.id, true);
      }
    });
  }

  private async loadRealmInternal(realm: RealmId, showChapterBanner: boolean): Promise<void> {
    this.endMeditation(false);
    this.finishActiveSceneCinema(false);
    this.ui.closeScenicQuiz();
    this.ui.closeCharacterDialogue();
    if (this.currentRealm) {
      this.scene.remove(this.currentRealm.root);
      this.currentRealm.dispose();
      this.currentRealm = null;
    }

    this.currentRealmId = realm;
    this.gateApproachShownForRealm = false;
    this.waypointCooldown = 5.0;
    this.activeNearQuiz = null;
    this.activeNearCharacter = null;
    this.activeNearReplayCinema = null;
    this.activeNearReplayHorizon = null;
    this.horizonAutoCooldown = 3.5;
    this.currentRealmRingsPassed = 0;
    this.updateRealmEnvironment(realm);

    // Subtle per-realm atmospheric perspective depth fog (melts distant 3D skyline gracefully into mist while sky/water shaders remain crisp)
    const fogDensity = realm === 'inkcloud' ? 0.0017 : realm === 'taiji' ? 0.0011 : 0.00145;
    this.scene.fog = new THREE.FogExp2(REALM_SKY_CONFIGS[realm].horizonColor.getHex(), fogDensity);

    const built = await buildRealm(
      realm,
      this.vault,
      this.quality,
      this.solvedQuizIds,
      this.watchedCinemaIds,
      this.conversedCharacterIds
    );
    this.currentRealm = built;
    this.scene.add(built.root);
    this.butterfly.setSpawn(built.spawnPos, built.spawnYaw);
    this.audio.setRealm(realm);
    this.ui.setRealm(realm, 0, showChapterBanner);
    this.ui.updateExplorationStatus(0, 6, this.solvedQuizIds, this.watchedCinemaIds);
    this.ui.setGatePrompt(null);
    this.syncChapterQuestUI();
  }

  public async switchRealm(targetRealm: RealmId, viaTunnel: boolean): Promise<void> {
    if (this.isSwitching) return;
    this.isSwitching = true;
    this.endMeditation(false);
    this.finishActiveSceneCinema(false);
    this.clearFlightInputs();

    try {
      if (viaTunnel && !this.stressRunning) {
        const finishedRealm = this.currentRealmId;
        const ch = CHAPTER_QUESTS[finishedRealm];
        this.ui.unlockSeal(ch.finale.sealId);
        this.audio.playSealChord();

        // Present Black-Myth-Style Chapter Finale Ink-Scroll Interlude before entering next chapter!
        this.ui.showChapterFinale(ch.finale, () => {
          if (finishedRealm === 'taiji' && !this.epilogueTriggered) {
            this.epilogueTriggered = true;
            const trait = this.getDominantDaoTrait();
            const ending = FINAL_ENDINGS[trait];
            const rank = getScholarRank(this.solvedQuizIds.size);
            const statsLine = `朱砂五印 ${this.ui.getUnlockedSealCount()}/5 · 场景剧场 ${this.watchedCinemaIds.size}/${ALL_SCENE_CINEMAS.length} · 静思 ${this.completedMeditations.size}/4 · 飞花雅集 ${this.solvedQuizIds.size}/${ALL_SCENIC_QUIZZES.length}（${rank.title}）`;
            this.ui.showCustomEpilogue(ending, statsLine);
            this.isSwitching = false;
          } else {
            this.isSwitching = false;
            void this.switchRealm(targetRealm, false);
          }
        });
        return;
      }

      if (!this.stressRunning) {
        this.ui.showTransition(targetRealm);
        await new Promise((r) => setTimeout(r, 460));
      }

      await this.loadRealmInternal(targetRealm, !this.stressRunning && !this.ui.isPrologueVisible());

      if (!this.stressRunning) {
        await new Promise((r) => setTimeout(r, 260));
        this.ui.hideTransition();
        if (!this.ui.isPrologueVisible()) {
          setTimeout(() => this.ui.showVerse(REALM_ENTRY_VERSES[targetRealm]), 950);
        }
      }
    } finally {
      if (!viaTunnel || this.stressRunning) {
        this.isSwitching = false;
      }
    }
  }

  /** E / F / Right-Click: Wingbeat Spirit Echo Pulse + Guiding Spirit Comet straight to CURRENT MAIN QUEST OBJECTIVE! */
  public triggerSpiritPulse(): void {
    if (!this.currentRealm || this.meditating) return;
    this.audio.unlock();
    this.audio.playBianzhongBell(2, true);
    this.butterfly.triggerDewSurge();

    const ch = CHAPTER_QUESTS[this.currentRealmId];
    const nextStep = ch.steps.find((s) => !this.completedStepIds.has(s.id));
    const target = nextStep ? nextStep.targetPos : this.currentRealm.gate.getGateCenterWorld();

    this.currentRealm.spiritLoop.triggerPulse(this.butterfly.position, target);
    this.currentRealm.water.addRipple(this.butterfly.position.x, this.butterfly.position.z, this.elapsedSec, 1.4);
  }

  public async run20CycleStressTest(): Promise<typeof this.stressLog> {
    if (this.stressRunning) return this.stressLog;
    this.stressRunning = true;
    this.stressCyclesDone = 0;
    this.stressLog = [];
    this.ui.hidePrologue();
    this.butterfly.cinematicTitleOrbit = false;
    this.ui.setMenuOpen(false);

    for (let i = 0; i < 20; i++) {
      const nextRealm = REALM_ORDER[(i + 1) % REALM_ORDER.length];
      const t0 = performance.now();
      await this.loadRealmInternal(nextRealm, false);
      for (let f = 0; f < 3; f++) {
        this.composer.render();
      }
      const elapsed = Math.round(performance.now() - t0);
      this.stressCyclesDone = i + 1;
      this.stressLog.push({
        cycle: i + 1,
        realm: nextRealm,
        geometries: this.renderer.info.memory.geometries,
        textures: this.renderer.info.memory.textures,
        ms: elapsed,
      });
      await new Promise((r) => setTimeout(r, 40));
    }

    this.stressRunning = false;
    return this.stressLog;
  }

  private bindInputListeners(): void {
    window.addEventListener('resize', () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
      this.composer.setSize(w, h);
    });

    window.addEventListener('blur', () => {
      this.clearFlightInputs();
    });

    document.addEventListener('pointerlockchange', () => {
      const locked = document.pointerLockElement === this.canvas;
      this.isPointerLocked = locked;
      if (!locked) {
        this.isDragging = false;
      }
      this.ui.setPointerLocked(locked);
    });

    const onKey = (e: KeyboardEvent, down: boolean) => {
      const code = e.code;

      // Exit active real-time Scene Movie gracefully on Esc
      if (down && this.isSceneMoviePlaying && code === 'Escape') {
        e.preventDefault();
        this.finishActiveSceneCinema(true);
        return;
      }

      // Exit Meditation Vista gracefully on G or Esc
      if (down && this.meditating && (code === 'KeyG' || code === 'Escape')) {
        e.preventDefault();
        this.endMeditation(false);
        return;
      }

      if (down && code === 'Tab') {
        e.preventDefault();
        if (!this.ui.isPrologueVisible() && !this.meditating && !this.isSceneMoviePlaying) {
          this.ui.toggleMenu();
        }
        return;
      }
      if (down && code === 'Escape') {
        if (this.ui.isCharacterDialogueOpen()) {
          e.preventDefault();
          this.ui.closeCharacterDialogue();
          return;
        }
        if (this.ui.isQuizOpen()) {
          e.preventDefault();
          this.ui.closeScenicQuiz();
          return;
        }
        if (this.isPointerLocked) {
          this.exitPointerLock();
          return;
        }
        e.preventDefault();
        if (!this.ui.isPrologueVisible()) {
          this.ui.toggleMenu();
        }
        return;
      }
      if (down && code === 'F9') {
        e.preventDefault();
        this.ui.togglePerfPanel();
        return;
      }
      if (down && this.ui.isPrologueVisible() && (code === 'Space' || code === 'Enter')) {
        this.ui.playInkTransition(this.currentRealmId);
        this.ui.hidePrologue();
        this.butterfly.cinematicTitleOrbit = false;
        this.audio.unlock();
        this.audio.playSealChord();
        this.ui.showChapterBanner(this.currentRealmId);
        this.syncChapterQuestUI();
        this.waypointCooldown = 5.5;
        setTimeout(() => this.ui.showVerse(REALM_ENTRY_VERSES[this.currentRealmId]), 1250);
        return;
      }
      if (this.ui.isModalBlockingFlight() || this.meditating || this.isSceneMoviePlaying) return;

      if (down) {
        this.audio.unlock();
        // Unified easy interaction key `F` (works for Immortal Characters, Meditation, Scenic Quizzes & Movie Replay!)
        if (code === 'KeyF') {
          if (this.activeNearCharacter) {
            this.openNearCharacterDialogue();
            return;
          }
          if (this.currentRealm?.meditationShrine.isPlayerNear(this.butterfly.position)) {
            this.startMeditation();
            return;
          }
          if (this.activeNearQuiz) {
            this.openNearScenicQuiz();
            return;
          }
          if (this.activeNearReplayCinema) {
            this.startSceneCinema(this.activeNearReplayCinema);
            return;
          }
          if (this.activeNearReplayHorizon) {
            this.startHorizonStory(this.activeNearReplayHorizon);
            return;
          }
          this.triggerSpiritPulse();
          return;
        }
        if (code === 'KeyT' && this.activeNearReplayCinema) {
          this.startSceneCinema(this.activeNearReplayCinema);
          return;
        }
        if (code === 'KeyG' && this.currentRealm?.meditationShrine.isPlayerNear(this.butterfly.position)) {
          this.startMeditation();
          return;
        }
        if (code === 'KeyV') {
          if (this.activeNearCharacter) {
            this.openNearCharacterDialogue();
            return;
          }
          if (this.activeNearQuiz) {
            this.openNearScenicQuiz();
            return;
          }
        }
        if (code === 'KeyZ') {
          this.triggerCurrentRealmHorizonGaze();
          return;
        }
        if (code === 'KeyE') {
          this.triggerSpiritPulse();
          return;
        }
        if (code === 'KeyP') {
          this.butterfly.scenicOrbitMode = !this.butterfly.scenicOrbitMode;
          return;
        }
        if (code === 'KeyR') {
          this.butterfly.resetToSafePoint();
          return;
        }
        if (code === 'KeyB') {
          const skin = this.butterfly.toggleSkin();
          this.ui.updateSkinLabel(skin);
          this.audio.playBianzhongBell(3, true);
          return;
        }
        if (code === 'KeyH') {
          this.ui.togglePhotoMode();
          return;
        }
        if (code === 'KeyM') {
          const muted = !this.audio.isMuted();
          this.audio.setMuted(muted);
          this.ui.updateMuteLabel(muted);
          return;
        }
        if (code === 'Digit1') void this.switchRealm('starsea', false);
        if (code === 'Digit2') void this.switchRealm('inkcloud', false);
        if (code === 'Digit3') void this.switchRealm('crystal', false);
        if (code === 'Digit4') void this.switchRealm('taiji', false);
      }

      if (code === 'KeyW' || code === 'ArrowUp') this.input.forward = down;
      if (code === 'KeyS' || code === 'ArrowDown') this.input.backward = down;
      if (code === 'KeyA' || code === 'ArrowLeft') this.input.left = down;
      if (code === 'KeyD' || code === 'ArrowRight') this.input.right = down;
      if (code === 'Space') this.input.up = down;
      if (code === 'KeyC' || code === 'ControlLeft') this.input.down = down;
      if (code === 'ShiftLeft' || code === 'ShiftRight') this.input.boost = down;
    };

    window.addEventListener('keydown', (e) => onKey(e, true));
    window.addEventListener('keyup', (e) => onKey(e, false));

    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      if (!this.ui.isModalBlockingFlight() && !this.meditating && !this.isSceneMoviePlaying) {
        this.triggerSpiritPulse();
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.audio.unlock();
      if (this.ui.isModalBlockingFlight() || this.meditating || this.isSceneMoviePlaying) return;

      if (!this.isPointerLocked && typeof this.canvas.requestPointerLock === 'function') {
        try {
          const req = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
          if (req && typeof req.catch === 'function') {
            req.catch(() => {});
          }
        } catch {
          // Fallback to drag look seamlessly
        }
      }

      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointerup', () => {
      this.isDragging = false;
    });

    document.addEventListener('mousemove', (e) => {
      if (!this.isPointerLocked || this.ui.isModalBlockingFlight() || this.meditating || this.isSceneMoviePlaying)
        return;
      const dx = THREE.MathUtils.clamp(e.movementX, -85, 85);
      const dy = THREE.MathUtils.clamp(e.movementY, -85, 85);
      this.butterfly.addLookDelta(dx, dy);
    });

    window.addEventListener('pointermove', (e) => {
      if (
        !this.isDragging ||
        this.isPointerLocked ||
        this.ui.isModalBlockingFlight() ||
        this.meditating ||
        this.isSceneMoviePlaying
      )
        return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.butterfly.addLookDelta(dx, dy);
    });
  }

  private getPerfSnapshot(): PerfSnapshot {
    const sorted = [...this.frameTimesMs].sort((a, b) => a - b);
    const med = sorted.length ? sorted[Math.floor(sorted.length * 0.5)] : 16.6;
    const p95 = sorted.length ? sorted[Math.floor(sorted.length * 0.95)] : 16.6;
    return {
      fps: med > 0 ? 1000 / med : 60,
      frameMsMedian: med,
      frameMsP95: p95,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      realmId: this.currentRealmId,
      quality: this.quality,
      stressCyclesDone: this.stressCyclesDone,
      stressRunning: this.stressRunning,
    };
  }

  private exposeInspectionApi(): void {
    (window as unknown as Record<string, unknown>).__butterflyDream = {
      enterDream: () => {
        this.ui.hidePrologue();
        this.butterfly.cinematicTitleOrbit = false;
        this.audio.unlock();
        this.syncChapterQuestUI();
        this.ui.showVerse(REALM_ENTRY_VERSES[this.currentRealmId]);
      },
      switchRealm: (r: RealmId) => {
        this.butterfly.cinematicTitleOrbit = false;
        return this.switchRealm(r, false);
      },
      triggerPulse: () => this.triggerSpiritPulse(),
      startMeditation: () => this.startMeditation(),
      playCinema: (cinemaId: string) => {
        const found = ALL_SCENE_CINEMAS.find((c) => c.id === cinemaId);
        if (found) void this.playSceneCinemaFromAnyRealm(found);
      },
      summonKunpeng: () => this.currentRealm?.leviathans.triggerImmediateFlyby(),
      setSkin: (s: ButterflySkin) => {
        this.butterfly.setSkin(s);
        this.ui.updateSkinLabel(s);
      },
      toggleScrollMenu: (open: boolean) => this.ui.setMenuOpen(open),
      togglePerf: () => this.ui.togglePerfPanel(),
      togglePhotoMode: () => this.ui.togglePhotoMode(),
      triggerEpilogue: () => this.ui.showEpilogue(),
      getPerf: () => this.getPerfSnapshot(),
      run20StressTest: () => this.run20CycleStressTest(),
    };
  }

  private tick = (): void => {
    requestAnimationFrame(this.tick);

    const now = performance.now();
    const dtMs = Math.min(100, Math.max(0.5, now - this.lastNow));
    const dt = dtMs * 0.001;
    this.lastNow = now;
    this.elapsedSec += dt;

    this.frameTimesMs.push(dtMs);
    if (this.frameTimesMs.length > 120) this.frameTimesMs.shift();

    const modalBlocked = this.ui.isModalBlockingFlight() || this.isSwitching;
    const paused = modalBlocked || this.meditating || this.isSceneMoviePlaying;
    let resonance01 = 0;
    let guqinEnergies: number[] | undefined;

    if (this.currentRealm) {
      const activeInput = paused
        ? { forward: false, backward: false, left: false, right: false, up: false, down: false, boost: false }
        : this.input;

      // Unified 3A Cinema Rig: either Black-Myth Real-Time Scene Movie OR Scenic Meditation Vista Crane
      let meditationCam:
        | {
            perchPos: THREE.Vector3;
            camTargetPos: THREE.Vector3;
            camLookAt: THREE.Vector3;
            snapCamera?: boolean;
            fov?: number;
          }
        | undefined;

      // Always update Outer-Horizon Mythic Titans, Distant Waterfalls & Glowing 3D Vista Rings every frame!
      const horizonRes = this.currentRealm.horizonSpectacle.update(
        dt,
        this.elapsedSec,
        this.butterfly.position,
        this.camera.position,
        this.watchedCinemaIds,
        paused || this.ui.isPrologueVisible()
      );
      this.activeNearReplayHorizon = paused ? null : horizonRes.nearReplayStory;

      if (this.isSceneMoviePlaying) {
        if (this.activeHorizonStory) {
          const hs = this.activeHorizonStory;
          this.horizonStoryElapsed += dt;
          const t = THREE.MathUtils.clamp(this.horizonStoryElapsed / hs.durationSec, 0, 1);
          const smoothT = t * t * (3 - 2 * t);
          const camPos = hs.camFrom.clone().lerp(hs.camTo, smoothT);
          const baseLook = hs.lookFrom.clone().lerp(hs.lookTo, smoothT);
          let camLook: THREE.Vector3;
          if (hs.tracksLiveTitan) {
            // Live-track ANY of the 6 moving 3D outer-horizon spectacles seamlessly!
            const liveTitan = this.currentRealm.horizonSpectacle.getLiveTitanWorldPos(
              new THREE.Vector3(),
              hs.focusKey
            );
            const desiredLook = liveTitan.lerp(baseLook, 0.20);
            if (this.horizonStoryElapsed <= dt * 1.5) {
              this.liveHorizonLookSmooth.copy(desiredLook);
            } else {
              this.liveHorizonLookSmooth.lerp(desiredLook, Math.min(1, dt * 3.8));
            }
            camLook = this.liveHorizonLookSmooth.clone();
          } else {
            camLook = baseLook;
          }
          const bPos = new THREE.Vector3(
            hs.butterflyStagePos.x + Math.sin(t * Math.PI * 1.6) * 2.2,
            hs.butterflyStagePos.y + Math.sin(t * Math.PI * 2.2) * 0.9,
            hs.butterflyStagePos.z + Math.cos(t * Math.PI * 1.4) * 1.6
          );
          meditationCam = {
            perchPos: bPos,
            camTargetPos: camPos,
            camLookAt: camLook,
            snapCamera: this.horizonStoryElapsed <= dt * 1.5,
            fov: hs.fov,
          };

          let beatIdx = 0;
          for (let i = 0; i < hs.beats.length; i++) {
            if (t >= hs.beats[i].startT) beatIdx = i;
          }
          const beatChanged = beatIdx !== this.horizonStoryLastBeatIdx;
          this.horizonStoryLastBeatIdx = beatIdx;
          this.ui.updateSceneMovieBeat(hs.beats[beatIdx], t, beatChanged);
          if (beatChanged) {
            this.playCinemaMusicCue(hs.beats[beatIdx].musicCue);
          }
          if (this.bloomEffect) {
            this.bloomEffect.intensity = this.baseBloomIntensity + Math.sin(t * Math.PI) * 0.24;
          }
          if (this.horizonStoryElapsed >= hs.durationSec) {
            this.finishActiveSceneCinema(true);
          }
        } else {
          const movieFrame = this.currentRealm.cutsceneDirector.updateActiveCutscene(dt, this.elapsedSec);
          if (movieFrame) {
            meditationCam = {
              perchPos: movieFrame.butterflyPos,
              camTargetPos: movieFrame.camPos,
              camLookAt: movieFrame.camLook,
              snapCamera: movieFrame.shotJustChanged,
              fov: movieFrame.fov,
            };
            if (movieFrame.shotJustChanged && movieFrame.shotIndex > 0) {
              this.ui.flashMovieCutDissolve();
            }
            this.ui.updateSceneMovieBeat(movieFrame.currentBeat, movieFrame.progress01, movieFrame.beatJustChanged);
            if (movieFrame.beatJustChanged) {
              this.playCinemaMusicCue(movieFrame.currentBeat.musicCue);
            }
            if (movieFrame.triggerKunpengNow) {
              this.currentRealm.leviathans.triggerImmediateFlyby();
            }
            if (movieFrame.ripplePos) {
              this.currentRealm.water.addRipple(
                movieFrame.ripplePos.x,
                movieFrame.ripplePos.z,
                this.elapsedSec,
                1.8
              );
            }
            if (this.bloomEffect) {
              this.bloomEffect.intensity = this.baseBloomIntensity + movieFrame.bloomBoost;
            }
            if (movieFrame.justFinished) {
              this.finishActiveSceneCinema(true);
            }
          }
        }
      } else {
        const idleCinema = this.currentRealm.cutsceneDirector.updateIdle(
          dt,
          this.elapsedSec,
          this.butterfly.position,
          paused
        );
        this.activeNearReplayCinema = paused ? null : idleCinema.nearReplaySpec;
        if (idleCinema.autoTriggerSpec && !paused && !this.ui.isPrologueVisible()) {
          this.startSceneCinema(idleCinema.autoTriggerSpec);
        } else if (!paused && !this.ui.isPrologueVisible()) {
          // ZERO-KEYPRESS NATURAL AUTO-TRIGGER #1: Fly directly into any visible glowing 3D Horizon Vista Ring!
          this.horizonAutoCooldown = Math.max(0, this.horizonAutoCooldown - dt);
          if (horizonRes.autoTriggerStory && this.horizonAutoCooldown <= 0) {
            this.audio.playBianzhongBell(2, true);
            this.currentRealm.water.addRipple(this.butterfly.position.x, this.butterfly.position.z, this.elapsedSec, 1.8);
            this.startHorizonStory(horizonRes.autoTriggerStory);
          } else if (this.horizonAutoCooldown <= 0 && Math.abs(this.butterfly.position.x) > 40) {
            // ZERO-KEYPRESS NATURAL AUTO-TRIGGER #2: Fly freely out toward the open West or East outer sea -> pick nearest unwatched vista on that side!
            const list = HORIZON_MYTH_STORIES[this.currentRealmId];
            const isWest = this.butterfly.position.x < 0;
            const candidates = list.filter(
              (h) => !this.watchedCinemaIds.has(h.id) && (isWest ? h.vistaRingPos.x < 0 : h.vistaRingPos.x > 0)
            );
            if (candidates.length > 0) {
              candidates.sort(
                (a, b) =>
                  a.vistaRingPos.distanceToSquared(this.butterfly.position) -
                  b.vistaRingPos.distanceToSquared(this.butterfly.position)
              );
              this.audio.playBianzhongBell(3, true);
              this.startHorizonStory(candidates[0]);
            }
          }
        }
      }

      if (!this.isSceneMoviePlaying && this.meditating) {
        this.meditationElapsed += dt;
        const t = THREE.MathUtils.clamp(this.meditationElapsed / this.meditationDuration, 0, 1);
        const smoothT = t * t * (3 - 2 * t);
        const spec = this.currentRealm.meditationShrine.spec;
        const perchPos = spec.shrinePos.clone().add(new THREE.Vector3(0, 1.8, 0));
        const camStart = spec.shrinePos.clone().add(spec.camStartOffset);
        const camEnd = spec.shrinePos.clone().add(spec.camEndOffset);
        const camTargetPos = camStart.lerp(camEnd, smoothT);
        meditationCam = { perchPos, camTargetPos, camLookAt: spec.lookTarget };

        const lineIdx = Math.min(spec.lines.length - 1, Math.floor(t * spec.lines.length));
        if (lineIdx !== this.meditationLastLineIdx) {
          this.meditationLastLineIdx = lineIdx;
          this.ui.setMeditationCinema(true, spec.title, spec.lines[lineIdx]);
          this.audio.synthesizeGuqin(lineIdx === 0 ? 261.63 : lineIdx === 1 ? 329.63 : 392.0, 0.2, 3.6);
        }
        if (this.meditationElapsed >= this.meditationDuration) {
          this.endMeditation(true);
        }
      }

      const gateRes = this.currentRealm.gate.update(
        dt,
        this.elapsedSec,
        this.butterfly.position,
        activeInput.boost,
        () => this.audio.playGateOpenFanfare(),
        (targetRealm) => void this.switchRealm(targetRealm, true)
      );
      resonance01 = gateRes.resonance01;

      // Motion-Reactive Scenic Route System: Flowing Wind-Stream, 6 Musical Rings, Domino Lanterns & Scenic Quiz Shrines
      const routeRes = this.currentRealm.routeSystem.update(
        dt,
        this.elapsedSec,
        this.butterfly.position,
        this.camera.position
      );
      this.activeNearQuiz = paused ? null : routeRes.nearQuiz;

      // Living Lantern-Bearing Spirit Koi Parade (`打着灯笼的鱼群`) + Grounded Realm Immortal Character (`四境仙灵人物`)
      const spiritCharsRes = this.currentRealm.livingSpirits.update(
        dt,
        this.elapsedSec,
        this.butterfly.position,
        this.camera.position
      );
      this.activeNearCharacter = paused ? null : spiritCharsRes.nearCharacter;
      if (
        !paused &&
        spiritCharsRes.nearLanternFishLeader &&
        this.elapsedSec - this.lastLanternFishGreetSec > 14.0
      ) {
        this.lastLanternFishGreetSec = this.elapsedSec;
        this.audio.playBianzhongBell(4, true);
        this.butterfly.triggerDewSurge();
        this.currentRealm.livingSpirits.summonSwirlAround(this.butterfly.position);
        const ch = this.currentRealm.livingSpirits.characterSpec;
        this.ui.showVerse({
          id: `lantern_fish_meet_${this.currentRealmId}`,
          realm: this.currentRealmId,
          text: ch.lanternFishLore,
          sourceNote: `${ch.name} · 提灯鱼群奇遇`,
          sealLabel: '灯鱼',
          effect: 'starlight_coalesce',
          durationSec: 6.0,
        });
      }

      if (!paused) {
        if (routeRes.doorJustOpened) {
          this.audio.playSealChord();
          this.currentRealm.water.addRipple(this.butterfly.position.x, this.butterfly.position.z, this.elapsedSec, 1.5);
        }
        if (routeRes.dominoLitPos) {
          this.audio.synthesizeGuqin(392.0, 0.14, 1.4);
          this.currentRealm.water.addRipple(
            routeRes.dominoLitPos.x,
            routeRes.dominoLitPos.z,
            this.elapsedSec,
            1.15
          );
        }
        if (routeRes.inWindStream && this.elapsedSec - this.lastWindBoostSec > 1.8) {
          this.lastWindBoostSec = this.elapsedSec;
          this.butterfly.triggerDewSurge();
        }
        if (routeRes.passedRingIndex >= 0) {
          this.currentRealmRingsPassed = routeRes.passedRingsCount;
          this.audio.playBianzhongBell(routeRes.passedRingIndex % 7, true);
          this.butterfly.triggerDewSurge();
          this.ui.updateExplorationStatus(
            routeRes.passedRingsCount,
            6,
            this.solvedQuizIds,
            this.watchedCinemaIds
          );
        }
        if (routeRes.allRingsJustCompleted) {
          this.audio.playGateOpenFanfare();
          this.currentRealm.leviathans.triggerImmediateFlyby();
          this.ui.showVerse({
            id: `wind_rings_${this.currentRealmId}`,
            realm: this.currentRealmId,
            text: '御风穿六环，长空听玉磬！鲲鹏闻声而至，四境流光同贺。',
            sourceNote: '御风奇遇 · 六环全通',
            sealLabel: '御风',
            effect: 'starlight_coalesce',
            durationSec: 6.5,
          });
        }
      }

      // Contextual bottom prompt priority (ALL unified to easy `F` key!): Immortal Character -> Meditation Shrine -> Scenic Poetry Quiz -> Replay Scene Movie -> Immortal Gate
      const charPrompt = this.activeNearCharacter
        ? `靠近【${this.activeNearCharacter.name} · ${this.activeNearCharacter.title}】 · 按 F 对话听故事`
        : null;
      const nearShrine = !paused && this.currentRealm.meditationShrine.isPlayerNear(this.butterfly.position);
      const shrinePrompt = nearShrine
        ? `靠近【${this.currentRealm.meditationShrine.spec.title}】 · 按 F / G 停翅静思观景`
        : null;
      const quizPrompt = this.activeNearQuiz
        ? `靠近【${this.activeNearQuiz.shrineTitle}】 · 按 F / V 开启风景诗画问答${this.solvedQuizIds.has(this.activeNearQuiz.id) ? '（已妙对 · 可重温）' : ''}`
        : null;
      const replayCinemaPrompt = this.activeNearReplayCinema
        ? `重访【${this.activeNearReplayCinema.title}】 · 按 F / T 重温场景动画电影`
        : null;
      const replayHorizonPrompt = this.activeNearReplayHorizon
        ? `重游【${this.activeNearReplayHorizon.vistaRingTag} · ${this.activeNearReplayHorizon.title}】 · 按 F 重温远方天际故事`
        : null;
      this.ui.setGatePrompt(
        paused
          ? null
          : charPrompt ?? shrinePrompt ?? quizPrompt ?? replayCinemaPrompt ?? replayHorizonPrompt ?? gateRes.prompt
      );

      if (!paused) {
        this.updateLiveQuestDirection();
      }

      if (gateRes.nearGate && !this.gateApproachShownForRealm && !paused && this.currentRealm.gate.isStoryUnlocked()) {
        this.gateApproachShownForRealm = true;
        this.waypointCooldown = 5.5;
        this.ui.showVerse(GATE_APPROACH_VERSES[this.currentRealmId]);
      }

      // Real 3D solid collision resolution (bypassed while flying inside an open Space-Time Tunnel, meditating, or during a 3D movie!)
      const activeColliders =
        this.currentRealm.gate.state === 'traversing' || this.meditating || this.isSceneMoviePlaying
          ? undefined
          : this.currentRealm.colliders;
      const flightRes = this.butterfly.update(
        dt,
        this.elapsedSec,
        activeInput,
        this.camera,
        resonance01,
        activeColliders,
        meditationCam
      );
      if (flightRes.bumpedSolid && !paused && this.elapsedSec - this.lastCollisionSoundSec > 0.55) {
        this.lastCollisionSoundSec = this.elapsedSec;
        this.audio.synthesizeGuqin(220.0, 0.13, 0.55);
      }

      this.currentRealm.update(dt, this.elapsedSec, this.butterfly.position, this.camera.position, () => {
        if (!modalBlocked) this.audio.playKunpengCall(this.currentRealmId);
      });

      // Update Spirit Pulse Dome, Guiding Comet, Starlight Wisps & Water Spray
      const spiritRes = this.currentRealm.spiritLoop.update(
        dt,
        this.elapsedSec,
        this.butterfly.position,
        this.butterfly.velocity.length(),
        (totalCollected) => {
          this.audio.playBianzhongBell(totalCollected % 7, true);
          this.butterfly.triggerDewSurge();
          this.ui.updateDewCount(totalCollected, 20);
        }
      );
      this.currentRealm.water.setPulseWave(spiritRes.pulseOrigin, spiritRes.pulseRadius, spiritRes.pulseAlpha);

      // Live Interactive 7-String Guqin Bridge in Realm 2 (Main Quest Step 1!)
      if (this.currentRealm.guqinStrings && !paused) {
        guqinEnergies = this.currentRealm.guqinStrings.update(
          dt,
          this.elapsedSec,
          this.butterfly.position,
          (strIdx, uniqueCount, harmonyJustDone) => {
            this.audio.pluckGuqinString(strIdx, 0.94);
            this.guqinUniqueStrings = Math.max(this.guqinUniqueStrings, uniqueCount);
            this.currentRealm?.water.addRipple(
              this.butterfly.position.x,
              this.butterfly.position.z,
              this.elapsedSec,
              1.25
            );
            this.syncChapterQuestUI();
            if (harmonyJustDone) {
              this.audio.playSealChord();
              this.waypointCooldown = 7.5;
              this.ui.showVerse(GUQIN_HARMONY_VERSE);
              this.currentRealm?.onGuqinHarmony?.();
              this.completeQuestStep('q2_guqin', true);
            }
          }
        );
      }

      // Check 3 Cultural Story Beacons (wired directly to Main Quest steps & Philosophical Choice!)
      if (!paused) {
        const ch = CHAPTER_QUESTS[this.currentRealmId];
        this.currentRealm.beacons.forEach((b, idx) => {
          if (b.checkTrigger(this.butterfly.position)) {
            this.audio.playBianzhongBell(b.spec.toneDegree, false);
            this.waypointCooldown = 7.0;
            this.ui.showVerse(b.spec.verse);
            const litNow = this.currentRealm!.beacons.filter((x) => x.triggered).length;
            this.currentRealm!.onBeaconLit(idx, litNow);

            const matchingStep = ch.steps.find((s) => s.beaconIndex === idx);
            if (matchingStep?.kind === 'beacon') {
              this.completeQuestStep(matchingStep.id, true);
            } else if (matchingStep?.kind === 'choice') {
              // Brief poetic breath before opening the Dao-Heart Philosophical Choice!
              window.setTimeout(() => {
                if (this.currentRealmId === ch.realm) {
                  this.triggerChapterChoice();
                }
              }, 1100);
            }
          }
        });

        // Also allow re-triggering the Chapter Choice beacon if player already touched it earlier without finishing
        const choiceStep = ch.steps.find((s) => s.kind === 'choice');
        if (
          choiceStep &&
          !this.completedStepIds.has(choiceStep.id) &&
          this.butterfly.position.distanceTo(choiceStep.targetPos) <= 13.5 &&
          this.currentRealm.beacons[choiceStep.beaconIndex ?? 2]?.triggered
        ) {
          this.triggerChapterChoice();
        }

        // Check Scenic Spatial Story Waypoints along flight routes
        this.waypointCooldown = Math.max(0, this.waypointCooldown - dt);
        if (this.waypointCooldown <= 0) {
          const waypoints = STORY_WAYPOINTS[this.currentRealmId];
          for (const wp of waypoints) {
            if (this.triggeredWaypoints.has(wp.id)) continue;
            if (this.butterfly.position.distanceTo(wp.position) <= wp.radius) {
              this.triggeredWaypoints.add(wp.id);
              this.waypointCooldown = 6.0;
              this.ui.showVerse(wp.verse);
              this.audio.synthesizeGuqin(329.63, 0.18, 3.0);
              break;
            }
          }
        }
      }

      this.ui.updateGuqinHud(resonance01, activeInput.boost ? 1 : 0, guqinEnergies);
      this.audio.update(dt, resonance01);
    }

    this.composer.render();

    this.perfReportTimer += dt;
    if (this.perfReportTimer >= 0.35) {
      this.perfReportTimer = 0;
      this.ui.updatePerfPanel(this.getPerfSnapshot());
    }
  };
}
