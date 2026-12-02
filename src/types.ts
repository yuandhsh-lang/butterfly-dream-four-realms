import * as THREE from 'three';

export type RealmId = 'starsea' | 'inkcloud' | 'crystal' | 'taiji';

export type QualityTier = 'ultra' | 'balanced' | 'smooth';

export type ButterflySkin = 'celadon' | 'indigo';

export type SealId = 'diemeng' | 'xiaoyao' | 'qiwu' | 'mingxin' | 'wuhua';

export type GateState =
  | 'idle'
  | 'resonating'
  | 'opening'
  | 'ready'
  | 'traversing'
  | 'closing';

export type CalligraphyEffectType =
  | 'ink_write'
  | 'ink_dissolve'
  | 'starlight_coalesce'
  | 'crystal_refract'
  | 'golden_seal'
  | 'chaos_emerge'
  | 'petal_gather'
  | 'fade_shimmer';

export interface StoryVerse {
  id: string;
  realm: RealmId;
  text: string;
  sourceNote: string;
  sealLabel?: string;
  effect: CalligraphyEffectType;
  durationSec: number;
}

export interface CulturalNodeSpec {
  id: string;
  realm: RealmId;
  title: string;
  position: THREE.Vector3;
  triggerRadius: number;
  verse: StoryVerse;
  toneDegree: number;
}

export interface RealmMetadata {
  id: RealmId;
  indexLabel: string;
  chapterTitle: string;
  realmName: string;
  poeticTagline: string;
  nextRealm: RealmId;
  prevRealm: RealmId;
  sealId: SealId;
  sealChar: string;
  scrollCardUrl: string;
  horizonColorHex: string;
  accentColorHex: string;
}

export interface PerfSnapshot {
  fps: number;
  frameMsMedian: number;
  frameMsP95: number;
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  realmId: RealmId;
  quality: QualityTier;
  stressCyclesDone: number;
  stressRunning: boolean;
}
