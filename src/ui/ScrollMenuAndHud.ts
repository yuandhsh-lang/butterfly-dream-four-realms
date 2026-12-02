import { ButterflySkin, PerfSnapshot, QualityTier, RealmId, SealId, StoryVerse } from '../types';
import {
  ALL_ANTHOLOGY_VERSES,
  CULTURAL_CODEX,
  REALM_ENTRY_VERSES,
  REALM_ORDER,
  REALMS_META,
  SEALS_META,
} from '../story/storyData';
import {
  ChapterFinaleSpec,
  FinalEndingSpec,
  PhilosophicalChoiceOption,
  PhilosophicalChoiceSpec,
} from '../story/MainQuestData';
import { ALL_SCENIC_QUIZZES, getScholarRank, ScenicQuizQuestion } from '../story/QuizAndRouteData';
import { ALL_SCENE_CINEMAS, CinemaStoryBeat, SceneCinemaSpec } from '../story/SceneCinemaData';
import { ALL_HORIZON_STORIES, HorizonMythStorySpec } from '../story/HorizonLoreData';
import { CharacterDialogueOption, RealmCharacterSpec } from '../story/CharacterStoryData';
import { InkWashFXCanvas } from './InkWashFXCanvas';

export interface MovieOverlaySpec {
  realm: RealmId;
  actTag: string;
  title: string;
  sealChar: string;
  beats: CinemaStoryBeat[];
}

export interface UICallbacks {
  onStartFromPrologue: () => void;
  onSelectRealm: (realm: RealmId) => void;
  onToggleSkin: () => ButterflySkin;
  onTriggerSpiritPulse: () => void;
  onSelectQuality: (quality: QualityTier) => void;
  onToggleMute: () => boolean;
  onResetSafePoint: () => void;
  onRun20TransitionStressTest: () => void;
  onRestartFullJourney: () => void;
  onPlaySceneCinema: (spec: SceneCinemaSpec) => void;
  onPlayHorizonStory: (spec: HorizonMythStorySpec) => void;
  onTriggerHorizonGaze: () => void;
  onSkipSceneCinema: () => void;
  onMenuStateChange?: (open: boolean) => void;
}

const LOTUS_SVG = `<svg class="lotus-svg" viewBox="0 0 28 22"><path d="M14 2 C11 7 11 13 14 18 C17 13 17 7 14 2 Z M14 18 C9 16 6 11 7 6 C10 9 12 13 14 18 Z M14 18 C19 16 22 11 21 6 C18 9 16 13 14 18 Z M14 19 C8 19 3 16 2 11 C6 13 10 16 14 19 Z M14 19 C20 19 25 16 26 11 C22 13 18 16 14 19 Z"/></svg>`;
const BUTTERFLY_SVG = `<svg class="guqin-butterfly-ornament" viewBox="0 0 36 28"><path d="M18 15 C14 5 3 4 5 12 C6 16 12 17 17 16 C11 19 8 24 14 25 C17 25 18 20 18 18 C18 20 19 25 22 25 C28 24 25 19 19 16 C24 17 30 16 31 12 C33 4 22 5 18 15 Z"/></svg>`;

const REALM_INK_TINT: Record<RealmId, 'indigo' | 'qinglv' | 'liuli' | 'obsidian'> = {
  starsea: 'indigo',
  inkcloud: 'qinglv',
  crystal: 'liuli',
  taiji: 'obsidian',
};

const REALM_POETRY_WASH: Record<RealmId, string> = {
  starsea: 'rgba(13, 25, 48, 0.56)',
  inkcloud: 'rgba(26, 52, 48, 0.52)',
  crystal: 'rgba(34, 21, 56, 0.54)',
  taiji: 'rgba(12, 16, 22, 0.60)',
};

/**
 * Museum-Grade Chinese Ink-Wash & Xuan-Paper UI Controller — STRICTLY ZERO COMPASS!
 * Modeled on 《黑神话：悟空》影神图 × 故宫《名画记》 × 《燕云十六声》 × Awwwards Ink-Wash Web UI:
 * - Real inline SVG <feTurbulence> + <feDisplacementMap> organic ink-bleed & rice-paper filters
 * - Live Canvas2D capillary wet-ink diffusion engine (InkWashFXCanvas)
 * - Authentic Song Dynasty aged Xuan rice-paper 《蝶梦画卷》 with 3 tabs:
 *   1) 四境长卷 (Four Hanging Scrolls)
 *   2) 梦蝶诗笺 · 剧情录 (29-Verse Five-Act Story Anthology with cinnabar ○ discovery markers)
 *   3) 梦蝶志 · 文物典藏 (Cultural Heritage & Mineral Pigment Codex)
 */
export class ScrollMenuAndHud {
  private readonly root: HTMLElement;
  private readonly callbacks: UICallbacks;
  private readonly inkFX: InkWashFXCanvas;

  private loadingVeil!: HTMLElement;
  private loadingFill!: HTMLElement;
  private loadingSub!: HTMLElement;

  private prologueEl!: HTMLElement;
  private epilogueEl!: HTMLElement;
  private scrollMenuBackdrop!: HTMLElement;
  private transitionVeil!: HTMLElement;
  private transitionTitle!: HTMLElement;
  private transitionPoem!: HTMLElement;

  private chapterBannerEl!: HTMLElement;
  private chapterBannerKicker!: HTMLElement;
  private chapterBannerTitle!: HTMLElement;
  private chapterBannerPoem!: HTMLElement;
  private chapterTimer: number | null = null;

  private realmIndexEl!: HTMLElement;
  private realmTitleEl!: HTMLElement;
  private realmSubEl!: HTMLElement;

  private questChapterEl!: HTMLElement;
  private questDotsEl!: HTMLElement;
  private questDirPillEl!: HTMLElement;
  private questTitleEl!: HTMLElement;
  private questDescEl!: HTMLElement;
  private questHintEl!: HTMLElement;

  private meditationCinemaEl!: HTMLElement;
  private meditationTitleEl!: HTMLElement;
  private meditationLineEl!: HTMLElement;

  private choiceOverlayEl!: HTMLElement;
  private choiceChapterEl!: HTMLElement;
  private choiceSpeakerEl!: HTMLElement;
  private choiceQuestionEl!: HTMLElement;
  private choiceOptionsEl!: HTMLElement;

  private finaleOverlayEl!: HTMLElement;
  private finaleImgEl!: HTMLImageElement;
  private finaleKickerEl!: HTMLElement;
  private finaleSealEl!: HTMLElement;
  private finaleTitleEl!: HTMLElement;
  private finaleCoupletEl!: HTMLElement;
  private finaleSummaryEl!: HTMLElement;
  private finaleNextBtnEl!: HTMLButtonElement;
  private finaleContinueCb: (() => void) | null = null;

  private epilogueTitleEl!: HTMLElement;
  private epilogueVersesEl!: HTMLElement;
  private epilogueNoteEl!: HTMLElement;
  private epilogueStatsEl!: HTMLElement;

  private lotusPipsEl!: HTMLElement;
  private dewCounterEl!: HTMLElement;
  private sealsMiniRowEl!: HTMLElement;
  private exploreMiniStatsEl!: HTMLElement;
  private sealsGalleryEl!: HTMLElement;

  private quizOverlayEl!: HTMLElement;
  private quizKickerEl!: HTMLElement;
  private quizTitleEl!: HTMLElement;
  private quizSealEl!: HTMLElement;
  private quizContextEl!: HTMLElement;
  private quizQuestionEl!: HTMLElement;
  private quizOptionsEl!: HTMLElement;
  private quizFeedbackEl!: HTMLElement;
  private quizCloseBtnEl!: HTMLButtonElement;

  private scholarRankBadgeEl!: HTMLElement;
  private scholarRankTitleEl!: HTMLElement;
  private scholarRankProgressEl!: HTMLElement;
  private quizLogGridEl!: HTMLElement;

  private movieOverlayEl!: HTMLElement;
  private movieCutVeilEl!: HTMLElement;
  private movieChronicleStackEl!: HTMLElement;
  private movieTitleEl!: HTMLElement;
  private movieActTagEl!: HTMLElement;
  private movieSealEl!: HTMLElement;
  private movieSpeakerEl!: HTMLElement;
  private movieMainLineEl!: HTMLElement;
  private moviePoeticSubEl!: HTMLElement;
  private movieTimelineFillEl!: HTMLElement;
  private movieSkipBtnEl!: HTMLButtonElement;
  private cinemaProgressEl!: HTMLElement;
  private cinemaCardGridEl!: HTMLElement;
  private watchedCinemaIds = new Set<string>();
  private activeMovieSpec: MovieOverlaySpec | null = null;

  private npcOverlayEl!: HTMLElement;
  private npcPortraitImgEl!: HTMLImageElement;
  private npcPortraitCaptionEl!: HTMLElement;
  private npcTitleSubEl!: HTMLElement;
  private npcNameEl!: HTMLElement;
  private npcSealEl!: HTMLElement;
  private npcStoryTextEl!: HTMLElement;
  private npcFishLoreEl!: HTMLElement;
  private npcReplyBoxEl!: HTMLElement;
  private npcOptionsEl!: HTMLElement;
  private npcCloseBtnEl!: HTMLButtonElement;

  private poetryStageEl!: HTMLElement;
  private gatePromptEl!: HTMLElement;
  private flightWhisperEl!: HTMLElement;
  private guqinFills: HTMLElement[] = [];
  private skinLabelEl!: HTMLElement;
  private muteLabelEl!: HTMLElement;
  private photoBtnEl!: HTMLElement;

  private anthologyProgressEl!: HTMLElement;
  private anthologyColumnsEl!: HTMLElement;

  private perfPanelEl!: HTMLElement;
  private perfStatsEl!: HTMLElement;

  private menuOpen = false;
  private photoMode = false;
  private perfVisible = false;
  private activePoetryTimer: number | null = null;
  private currentRealm: RealmId = 'starsea';
  private unlockedSeals = new Set<SealId>(['diemeng']);
  private discoveredVerseIds = new Set<string>([REALM_ENTRY_VERSES.starsea.id]);
  private solvedQuizIds = new Set<string>();

  constructor(root: HTMLElement, callbacks: UICallbacks) {
    this.root = root;
    this.callbacks = callbacks;
    this.inkFX = new InkWashFXCanvas();
    this.root.classList.add('title-active');
    this.renderShell();
  }

  private renderShell(): void {
    this.root.innerHTML = `
      <!-- Real SVG Ink-Bleed, Stone-Seal & Xuan-Paper Fiber Filter Bank -->
      <svg class="svg-ink-filters" aria-hidden="true" focusable="false">
        <defs>
          <!-- Animated wet-ink capillary bloom displacement for Canvas2D ink diffusion -->
          <filter id="ink-transition-bloom" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="3" seed="7" result="noise" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="0" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <!-- Subtle organic brushed-ink edge feathering for HUD washes & calligraphy ribbons -->
          <filter id="ink-edge-filter" x="-20%" y="-35%" width="140%" height="170%">
            <feTurbulence type="fractalNoise" baseFrequency="0.032" numOctaves="4" seed="11" result="edgeNoise" />
            <feDisplacementMap in="SourceGraphic" in2="edgeNoise" scale="7.5" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <!-- Hand-carved cinnabar stone seal micro-roughness -->
          <filter id="seal-carve-filter" x="-8%" y="-8%" width="116%" height="116%">
            <feTurbulence type="fractalNoise" baseFrequency="0.16" numOctaves="3" seed="19" result="sealNoise" />
            <feDisplacementMap in="SourceGraphic" in2="sealNoise" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
          </filter>
          <!-- Aged Song Xuan rice-paper fiber grain -->
          <filter id="xuan-paper-grain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.68" numOctaves="3" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
        </defs>
      </svg>

      <!-- Museum Sumi-Ink Loading Veil -->
      <div class="loading-veil" id="loading-veil">
        <div class="loading-title">蝶 梦</div>
        <div class="loading-sub" id="loading-sub">研墨展卷 · 载入四境全精度东方资产</div>
        <div class="loading-brush-bar"><div class="loading-brush-fill" id="loading-fill"></div></div>
      </div>

      <!-- Live-3D Ink-Wash Title & Prologue (ZERO OPAQUE BOX!) -->
      <div class="prologue-stage" id="prologue-stage">
        <div class="title-left-column">
          <div class="title-emblem-row">
            <div class="title-grand-calligraphy">蝶梦</div>
            <div class="title-side-meta">
              <div class="carved-seal title-seal-lg">蝶梦</div>
              <div class="title-vertical-sub">四境东方水墨长卷</div>
            </div>
          </div>
          <div class="title-ink-rule"></div>
          <div class="title-desc">
            漆园残灯未灭，一枕星河已开。<br/>
            乘风历星海、青绿、琉璃、太极四境，抚古琴七弦，寻二十九篇庄周诗笺，证万物齐一。
          </div>
          <button class="ink-enter-btn" id="btn-enter-dream">启 梦 乘 风</button>
        </div>

        <div class="title-right-poem">
          <div class="title-poem-col" style="animation-delay:0.2s">昔者庄周梦为胡蝶</div>
          <div class="title-poem-col" style="animation-delay:0.65s">栩栩然胡蝶也</div>
          <div class="title-poem-col soft" style="animation-delay:1.1s">自喻适志与 · 不知周也</div>
        </div>
      </div>

      <!-- Cinematic Ink-Wash Chapter Reveal Banner -->
      <div class="chapter-banner" id="chapter-banner">
        <div class="chapter-banner-kicker" id="cb-kicker">第壹境 · 梦之境</div>
        <div class="chapter-banner-title" id="cb-title">太虚瑶池星海</div>
        <div class="chapter-banner-rule"></div>
        <div class="chapter-banner-poem" id="cb-poem">振翅越境，忽入星河</div>
      </div>

      <!-- Epilogue: Customized 3-Ending Finale -->
      <div class="epilogue-overlay" id="epilogue-overlay">
        <div class="chapter-banner-title" id="epilogue-title">物 化 归 真</div>
        <div class="epilogue-verses" id="epilogue-verses">
          <div class="title-poem-col" style="animation-delay:0.1s">不知周之梦为胡蝶与</div>
          <div class="title-poem-col" style="animation-delay:0.45s">胡蝶之梦为周与</div>
          <div class="title-poem-col soft" style="animation-delay:0.85s">天地与我并生 · 万物与我为一</div>
          <div class="title-poem-col soft" style="animation-delay:1.2s">周与胡蝶则必有分矣 · 此之谓物化</div>
        </div>
        <div class="epilogue-summary-note" id="epilogue-note"></div>
        <div class="epilogue-stats-bar" id="epilogue-stats"></div>
        <div class="epilogue-actions">
          <button class="ink-enter-btn" id="btn-continue-free" style="font-size:21px;padding:12px 36px;">自由巡游四境</button>
          <button class="scroll-option" id="btn-restart-story" style="padding:12px 24px;">重启梦境</button>
        </div>
      </div>

      <!-- Black-Myth-Style Scenic Meditation Cinema Overlay -->
      <div class="meditation-cinema" id="meditation-cinema">
        <div class="cinema-bar-top"></div>
        <div class="cinema-bar-bottom"></div>
        <div class="meditation-caption-box">
          <div class="meditation-title" id="meditation-title">瑶池星台 · 静观北冥</div>
          <div class="meditation-line" id="meditation-line"></div>
          <div class="meditation-exit-hint">静思观景中 · 按 G 或 Esc 可随时收翅起飞</div>
        </div>
      </div>

      <!-- Black-Myth-Style Real-Time 3D Scene Movie Cutscene Overlay (场景动画电影剧场) -->
      <div class="movie-cut-veil" id="movie-cut-veil"></div>
      <div class="scene-movie-overlay" id="scene-movie-overlay">
        <div class="movie-letterbox-top"></div>
        <div class="movie-letterbox-bottom"></div>
        <div class="movie-chronicle-stack" id="movie-chronicle-stack"></div>
        <div class="movie-title-card">
          <div class="movie-title-vertical" id="movie-title">鱼跃龙门 · 锦鲤化星河</div>
          <div class="movie-title-meta">
            <span id="movie-act-tag">场景剧场 · 卷壹</span>
            <div class="carved-seal poetry-seal" id="movie-seal">跃渊</div>
          </div>
        </div>
        <div class="movie-subtitle-stage">
          <div class="movie-speaker-row">
            <span class="movie-speaker-dot"></span>
            <span id="movie-speaker">瑶池纪事</span>
          </div>
          <div class="movie-main-line" id="movie-main-line"></div>
          <div class="movie-poetic-sub" id="movie-poetic-sub"></div>
          <div class="movie-timeline-row">
            <div class="movie-timeline-track"><div class="movie-timeline-fill" id="movie-timeline-fill"></div></div>
            <button class="movie-skip-btn" id="btn-skip-movie">结束观影 (Esc)</button>
          </div>
        </div>
      </div>

      <!-- Philosophical Dao-Heart Choice Overlay (水墨问道抉择) -->
      <div class="choice-overlay" id="choice-overlay">
        <div class="choice-xuan-card">
          <div class="choice-head">
            <div>
              <div class="choice-chapter" id="choice-chapter">第一回 · 紫微问道</div>
              <div class="choice-speaker" id="choice-speaker">天宫星灵</div>
            </div>
            <div class="carved-seal" style="width:32px;height:32px;font-size:13px;">问道</div>
          </div>
          <div class="choice-question" id="choice-question"></div>
          <div class="choice-options" id="choice-options"></div>
        </div>
      </div>

      <!-- Song Xuan-Paper Scenic Poetry & Culture Quiz Overlay (飞花诗碑 · 风景问答) -->
      <div class="quiz-overlay" id="quiz-overlay">
        <div class="quiz-xuan-card">
          <div class="quiz-head">
            <div>
              <div class="quiz-kicker" id="quiz-kicker">飞花诗碑 · 观景问道</div>
              <div class="quiz-shrine-title" id="quiz-title">瑶池星象诗碑</div>
            </div>
            <div class="carved-seal" id="quiz-seal" style="width:34px;height:34px;font-size:13px;">诗碑</div>
          </div>
          <div class="quiz-context" id="quiz-context"></div>
          <div class="quiz-question" id="quiz-question"></div>
          <div class="quiz-options-grid" id="quiz-options"></div>
          <div class="quiz-feedback-box" id="quiz-feedback"></div>
          <div class="quiz-actions">
            <button class="scroll-close-btn" id="btn-close-quiz">收碑续游 (Esc)</button>
          </div>
        </div>
      </div>

      <!-- Song Xuan-Paper Immortal Character Story Dialogue Overlay (人物志 · 仙灵故事与提灯鱼群传说) -->
      <div class="npc-overlay" id="npc-overlay">
        <div class="npc-xuan-card">
          <div class="npc-portrait-frame">
            <img id="npc-portrait-img" alt="仙灵立绘" />
            <div class="npc-portrait-caption" id="npc-portrait-caption">提灯摆渡人</div>
          </div>
          <div class="npc-body">
            <div class="npc-head">
              <div>
                <div class="npc-title-sub" id="npc-title-sub">瑶池提灯摆渡人</div>
                <div class="npc-name" id="npc-name">萤灯仙童</div>
              </div>
              <div class="carved-seal" id="npc-seal" style="width:34px;height:34px;font-size:13px;">灯童</div>
            </div>
            <div class="npc-story-text" id="npc-story-text"></div>
            <div class="npc-fish-lore" id="npc-fish-lore"></div>
            <div class="npc-reply-box" id="npc-reply-box"></div>
            <div class="npc-options" id="npc-options"></div>
            <div class="quiz-actions">
              <button class="scroll-close-btn" id="btn-close-npc">拱手辞别 (Esc)</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Black-Myth-Style Chapter Finale Ink-Scroll Interlude (章末水墨画卷过场) -->
      <div class="chapter-finale-overlay" id="chapter-finale-overlay">
        <div class="chapter-finale-scroll">
          <div class="scroll-roller left"></div>
          <div class="scroll-roller right"></div>
          <div class="finale-painting-frame">
            <img id="finale-img" src="/assets/scroll-cards/starsea.jpg" alt="章末画卷" />
          </div>
          <div class="finale-content">
            <div class="finale-kicker-row">
              <div class="finale-kicker" id="finale-kicker">第壹回 · 毕</div>
              <div class="carved-seal" id="finale-seal" style="width:34px;height:34px;font-size:14px;">逍遥</div>
            </div>
            <div class="finale-title" id="finale-title">浮生星海 · 逍遥印成</div>
            <div class="finale-couplet" id="finale-couplet"></div>
            <div class="finale-summary" id="finale-summary"></div>
            <button class="finale-next-btn" id="btn-finale-next">展第二回 · 青绿闻琴</button>
          </div>
        </div>
      </div>

      <!-- Top-Left Feathered Ink-Brush Realm Crest -->
      <div class="realm-crest">
        <div class="realm-crest-numeral" id="realm-index">壹</div>
        <div class="realm-crest-lines">
          <div class="realm-crest-title" id="realm-title">太虚瑶池星海</div>
          <div class="realm-crest-divider"></div>
          <div class="realm-crest-sub" id="realm-sub">梦之境 · 逍遥游心</div>
        </div>
      </div>

      <!-- Top-Left Minimalist Song-Ink Main Quest Ribbon -->
      <div class="quest-ribbon" id="quest-ribbon">
        <div class="quest-ribbon-head">
          <span class="quest-chapter-tag" id="quest-chapter">第一回 · 浮生星海</span>
          <div class="quest-dots" id="quest-dots">
            <span class="quest-dot current"></span>
            <span class="quest-dot"></span>
            <span class="quest-dot"></span>
          </div>
          <span class="quest-dir-pill" id="quest-dir-pill">正前方 38米</span>
        </div>
        <div class="quest-step-title" id="quest-title">第一步 · 寻访萤灯仙童</div>
        <div class="quest-step-desc" id="quest-desc">朝金色光柱飞向玉桥左畔莲台，听萤灯仙童讲述提灯鱼群缘起</div>
        <div class="quest-step-hint" id="quest-hint">靠近仙童按 F 对话 · 按 E 唤引路流光</div>
      </div>

      <!-- Top-Right Ink-Mist Blooming Lotus Buds & Carved Cinnabar Seals -->
      <div class="lotus-tracker">
        <div class="lotus-row">
          <span class="lotus-label">梦忆</span>
          <div class="lotus-pips" id="lotus-pips">${LOTUS_SVG}${LOTUS_SVG}${LOTUS_SVG}</div>
          <span class="dew-counter" id="dew-counter">灵露 0/20</span>
        </div>
        <div class="seals-mini-row" id="seals-mini-row"></div>
        <div class="explore-mini-stats" id="explore-mini-stats">
          <span>穿环 0/6</span>
          <span>·</span>
          <span>雅集 0/${ALL_SCENIC_QUIZZES.length}</span>
          <span class="explore-rank-chip">初入漆园</span>
        </div>
      </div>

      <!-- Organic Wet-Ink Vertical Poetry Stage -->
      <div class="poetry-stage" id="poetry-stage"></div>

      <!-- Borderless Gate Resonance Prompt -->
      <div class="gate-prompt" id="gate-prompt"></div>

      <!-- Pure Borderless Bottom Seven-String Guqin Resonance Filigree -->
      <div class="guqin-resonance-bar">
        ${BUTTERFLY_SVG}
        <div class="guqin-strings">
          ${Array.from({ length: 7 }, () => `<div class="guqin-string-track"><div class="guqin-string-fill"></div></div>`).join('')}
        </div>
        ${BUTTERFLY_SVG}
      </div>

      <!-- Bottom-Left Ultra-Quiet Flight Steering Whisper -->
      <div class="flight-whisper" id="flight-whisper">点击画面飞行 · 朝金色光柱飞去 · 靠近按 F 对话/互动 · E 唤引路流光 · Tab 展画卷</div>

      <!-- Bottom-Right Ink-Stone Micro Tokens -->
      <div class="corner-tokens">
        <button class="jade-token" id="btn-horizon-gaze" title="远眺场景外留白空间：观北冥鲲鹏/苍龙/九色神凤/阴阳双鲲与天际故事 (Z)">
          <span class="jade-token-disc"><svg viewBox="0 0 24 24"><path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="2.8"/></svg></span>
          <span class="jade-token-label">远眺 Z</span>
        </button>
        <button class="jade-token" id="btn-spirit-pulse" title="振翅灵波·引路流光 (E / 右键)">
          <span class="jade-token-disc"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7" opacity="0.7"/><circle cx="12" cy="12" r="10.5" stroke-dasharray="3 3" opacity="0.5"/></svg></span>
          <span class="jade-token-label">灵波 E</span>
        </button>
        <button class="jade-token" id="btn-open-scroll" title="展开宣纸《蝶梦画卷》选境、诗笺与典藏 (Tab / Esc)">
          <span class="jade-token-disc"><svg viewBox="0 0 24 24"><path d="M5 4h14v16H5z"/><path d="M3 4h2v16H3zM19 4h2v16h-2z"/><path d="M9 9h6M9 13h6"/></svg></span>
          <span class="jade-token-label">画卷 Tab</span>
        </button>
        <button class="jade-token" id="btn-skin-toggle" title="切换双版全精琉璃彩蝶 (B)">
          <span class="jade-token-disc"><svg viewBox="0 0 24 24"><path d="M12 13 C9 6 3 6 4 11 C5 14 9 14 11 13 C8 16 6 19 10 20 C12 20 12 16 12 15 C12 16 12 20 14 20 C18 19 16 16 13 13 C15 14 19 14 20 11 C21 6 15 6 12 13 Z"/></svg></span>
          <span class="jade-token-label" id="skin-label">粉青蝶</span>
        </button>
        <button class="jade-token" id="btn-photo-mode" title="隐藏全部界面进入净屏赏景 (H)">
          <span class="jade-token-disc"><svg viewBox="0 0 24 24"><rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="12" cy="12.5" r="3.2"/><path d="M8 6l1.5-2h5L16 6"/></svg></span>
          <span class="jade-token-label">净屏 H</span>
        </button>
        <button class="jade-token" id="btn-mute-toggle" title="开启或静音中式五声音阶雅乐 (M)">
          <span class="jade-token-disc"><svg viewBox="0 0 24 24"><path d="M5 10v4h4l5 4V6l-5 4H5z"/><path d="M17.5 8.5a5 5 0 0 1 0 7"/></svg></span>
          <span class="jade-token-label" id="mute-label">雅乐 M</span>
        </button>
      </div>

      <!-- Song Dynasty Aged Xuan-Paper Handscroll Menu (STRICTLY NO COMPASS!) -->
      <div class="scroll-menu-backdrop" id="scroll-menu-backdrop">
        <div class="xuan-scroll-frame">
          <div class="scroll-roller left"></div>
          <div class="scroll-roller right"></div>

          <div class="scroll-header">
            <div class="scroll-brand">
              <h2>蝶 梦 画 卷</h2>
              <div class="carved-seal" style="width:28px;height:28px;font-size:12px;">长卷</div>
            </div>
            <div class="scroll-tabs">
              <button class="scroll-tab-btn active" id="tab-realms">四境长卷</button>
              <button class="scroll-tab-btn" id="tab-cinemas">场景剧场 · 实时电影</button>
              <button class="scroll-tab-btn" id="tab-anthology">梦蝶诗笺</button>
              <button class="scroll-tab-btn" id="tab-quizzes">飞花雅集</button>
              <button class="scroll-tab-btn" id="tab-codex">文物典藏</button>
            </div>
            <button class="scroll-close-btn" id="btn-close-scroll">收卷续游 (Tab / Esc)</button>
          </div>

          <div class="realm-panels-grid" id="realm-panels-grid"></div>

          <div class="cinema-theater-panel" id="cinema-theater-panel">
            <div class="anthology-summary-bar">
              <div class="anthology-summary-quote">「水心浮世 · 锦鲤跃渊」—— 飞入发光水莲光阵自动触发，亦可在此点击任意剧场即刻实景放映</div>
              <div class="anthology-progress-badge" id="cinema-progress">已观剧场 0 / ${ALL_SCENE_CINEMAS.length}</div>
            </div>
            <div class="cinema-card-grid" id="cinema-card-grid"></div>
          </div>

          <div class="anthology-panel" id="anthology-panel">
            <div class="anthology-summary-bar">
              <div class="anthology-summary-quote">「大觉而后知此其大梦也」—— 点击已悟诗句可重映墨韵</div>
              <div class="anthology-progress-badge" id="anthology-progress">已悟诗句 1 / ${ALL_ANTHOLOGY_VERSES.length}</div>
            </div>
            <div class="anthology-columns" id="anthology-columns"></div>
          </div>

          <div class="quiz-log-panel" id="quiz-log-panel">
            <div class="scholar-rank-banner">
              <div class="scholar-rank-left">
                <div class="carved-seal" id="scholar-rank-badge" style="width:36px;height:36px;font-size:13px;">初梦</div>
                <div>
                  <div class="scholar-rank-title" id="scholar-rank-title">初入漆园</div>
                  <div class="scholar-rank-sub">飞抵各境发光「飞花诗碑」按 V 赏景答题，集雅集印记晋升词仙宗师</div>
                </div>
              </div>
              <div class="anthology-progress-badge" id="scholar-rank-progress">已妙对 0 / ${ALL_SCENIC_QUIZZES.length}</div>
            </div>
            <div class="quiz-log-grid" id="quiz-log-grid"></div>
          </div>

          <div class="codex-grid" id="codex-grid"></div>

          <div class="scroll-footer">
            <div class="seals-gallery" id="seals-gallery"></div>
            <div class="scroll-settings">
              <button class="scroll-option" data-quality="ultra">极致高密</button>
              <button class="scroll-option active" data-quality="balanced">均衡 60FPS</button>
              <button class="scroll-option" data-quality="smooth">轻盈省电</button>
              <button class="scroll-option" id="btn-scroll-reset">安全复位 (R)</button>
            </div>
          </div>
        </div>
      </div>

      <!-- Ink-Wash Realm Transition Veil -->
      <div class="transition-veil" id="transition-veil">
        <div class="transition-realm-name" id="transition-title"></div>
        <div class="transition-realm-poem" id="transition-poem"></div>
      </div>

      <!-- F9 Performance & 20-Transition Stress Monitor -->
      <div class="perf-panel" id="perf-panel">
        <div style="color:#fae0a0;margin-bottom:4px;font-weight:bold;">F9 实时性能与显存监控</div>
        <div id="perf-stats">waiting...</div>
        <button class="perf-panel-btn" id="btn-stress-20">运行 20 次四境连续穿越压测</button>
      </div>
    `;

    // Mount live Canvas2D water-ink capillary diffusion canvas
    this.root.appendChild(this.inkFX.canvas);

    this.loadingVeil = this.root.querySelector('#loading-veil')!;
    this.loadingFill = this.root.querySelector('#loading-fill')!;
    this.loadingSub = this.root.querySelector('#loading-sub')!;
    this.prologueEl = this.root.querySelector('#prologue-stage')!;
    this.epilogueEl = this.root.querySelector('#epilogue-overlay')!;
    this.scrollMenuBackdrop = this.root.querySelector('#scroll-menu-backdrop')!;
    this.transitionVeil = this.root.querySelector('#transition-veil')!;
    this.transitionTitle = this.root.querySelector('#transition-title')!;
    this.transitionPoem = this.root.querySelector('#transition-poem')!;

    this.chapterBannerEl = this.root.querySelector('#chapter-banner')!;
    this.chapterBannerKicker = this.root.querySelector('#cb-kicker')!;
    this.chapterBannerTitle = this.root.querySelector('#cb-title')!;
    this.chapterBannerPoem = this.root.querySelector('#cb-poem')!;

    this.realmIndexEl = this.root.querySelector('#realm-index')!;
    this.realmTitleEl = this.root.querySelector('#realm-title')!;
    this.realmSubEl = this.root.querySelector('#realm-sub')!;
    this.questChapterEl = this.root.querySelector('#quest-chapter')!;
    this.questDotsEl = this.root.querySelector('#quest-dots')!;
    this.questDirPillEl = this.root.querySelector('#quest-dir-pill')!;
    this.questTitleEl = this.root.querySelector('#quest-title')!;
    this.questDescEl = this.root.querySelector('#quest-desc')!;
    this.questHintEl = this.root.querySelector('#quest-hint')!;

    this.meditationCinemaEl = this.root.querySelector('#meditation-cinema')!;
    this.meditationTitleEl = this.root.querySelector('#meditation-title')!;
    this.meditationLineEl = this.root.querySelector('#meditation-line')!;

    this.choiceOverlayEl = this.root.querySelector('#choice-overlay')!;
    this.choiceChapterEl = this.root.querySelector('#choice-chapter')!;
    this.choiceSpeakerEl = this.root.querySelector('#choice-speaker')!;
    this.choiceQuestionEl = this.root.querySelector('#choice-question')!;
    this.choiceOptionsEl = this.root.querySelector('#choice-options')!;

    this.finaleOverlayEl = this.root.querySelector('#chapter-finale-overlay')!;
    this.finaleImgEl = this.root.querySelector('#finale-img')!;
    this.finaleKickerEl = this.root.querySelector('#finale-kicker')!;
    this.finaleSealEl = this.root.querySelector('#finale-seal')!;
    this.finaleTitleEl = this.root.querySelector('#finale-title')!;
    this.finaleCoupletEl = this.root.querySelector('#finale-couplet')!;
    this.finaleSummaryEl = this.root.querySelector('#finale-summary')!;
    this.finaleNextBtnEl = this.root.querySelector('#btn-finale-next')!;

    this.epilogueTitleEl = this.root.querySelector('#epilogue-title')!;
    this.epilogueVersesEl = this.root.querySelector('#epilogue-verses')!;
    this.epilogueNoteEl = this.root.querySelector('#epilogue-note')!;
    this.epilogueStatsEl = this.root.querySelector('#epilogue-stats')!;

    this.lotusPipsEl = this.root.querySelector('#lotus-pips')!;
    this.dewCounterEl = this.root.querySelector('#dew-counter')!;
    this.sealsMiniRowEl = this.root.querySelector('#seals-mini-row')!;
    this.exploreMiniStatsEl = this.root.querySelector('#explore-mini-stats')!;
    this.sealsGalleryEl = this.root.querySelector('#seals-gallery')!;

    this.quizOverlayEl = this.root.querySelector('#quiz-overlay')!;
    this.quizKickerEl = this.root.querySelector('#quiz-kicker')!;
    this.quizTitleEl = this.root.querySelector('#quiz-title')!;
    this.quizSealEl = this.root.querySelector('#quiz-seal')!;
    this.quizContextEl = this.root.querySelector('#quiz-context')!;
    this.quizQuestionEl = this.root.querySelector('#quiz-question')!;
    this.quizOptionsEl = this.root.querySelector('#quiz-options')!;
    this.quizFeedbackEl = this.root.querySelector('#quiz-feedback')!;
    this.quizCloseBtnEl = this.root.querySelector('#btn-close-quiz')!;

    this.scholarRankBadgeEl = this.root.querySelector('#scholar-rank-badge')!;
    this.scholarRankTitleEl = this.root.querySelector('#scholar-rank-title')!;
    this.scholarRankProgressEl = this.root.querySelector('#scholar-rank-progress')!;
    this.quizLogGridEl = this.root.querySelector('#quiz-log-grid')!;

    this.movieOverlayEl = this.root.querySelector('#scene-movie-overlay')!;
    this.movieCutVeilEl = this.root.querySelector('#movie-cut-veil')!;
    this.movieChronicleStackEl = this.root.querySelector('#movie-chronicle-stack')!;
    this.movieTitleEl = this.root.querySelector('#movie-title')!;
    this.movieActTagEl = this.root.querySelector('#movie-act-tag')!;
    this.movieSealEl = this.root.querySelector('#movie-seal')!;
    this.movieSpeakerEl = this.root.querySelector('#movie-speaker')!;
    this.movieMainLineEl = this.root.querySelector('#movie-main-line')!;
    this.moviePoeticSubEl = this.root.querySelector('#movie-poetic-sub')!;
    this.movieTimelineFillEl = this.root.querySelector('#movie-timeline-fill')!;
    this.movieSkipBtnEl = this.root.querySelector('#btn-skip-movie')!;
    this.cinemaProgressEl = this.root.querySelector('#cinema-progress')!;
    this.cinemaCardGridEl = this.root.querySelector('#cinema-card-grid')!;

    this.npcOverlayEl = this.root.querySelector('#npc-overlay')!;
    this.npcPortraitImgEl = this.root.querySelector('#npc-portrait-img')!;
    this.npcPortraitCaptionEl = this.root.querySelector('#npc-portrait-caption')!;
    this.npcTitleSubEl = this.root.querySelector('#npc-title-sub')!;
    this.npcNameEl = this.root.querySelector('#npc-name')!;
    this.npcSealEl = this.root.querySelector('#npc-seal')!;
    this.npcStoryTextEl = this.root.querySelector('#npc-story-text')!;
    this.npcFishLoreEl = this.root.querySelector('#npc-fish-lore')!;
    this.npcReplyBoxEl = this.root.querySelector('#npc-reply-box')!;
    this.npcOptionsEl = this.root.querySelector('#npc-options')!;
    this.npcCloseBtnEl = this.root.querySelector('#btn-close-npc')!;

    this.poetryStageEl = this.root.querySelector('#poetry-stage')!;
    this.gatePromptEl = this.root.querySelector('#gate-prompt')!;
    this.flightWhisperEl = this.root.querySelector('#flight-whisper')!;
    this.skinLabelEl = this.root.querySelector('#skin-label')!;
    this.muteLabelEl = this.root.querySelector('#mute-label')!;
    this.photoBtnEl = this.root.querySelector('#btn-photo-mode')!;
    this.anthologyProgressEl = this.root.querySelector('#anthology-progress')!;
    this.anthologyColumnsEl = this.root.querySelector('#anthology-columns')!;
    this.perfPanelEl = this.root.querySelector('#perf-panel')!;
    this.perfStatsEl = this.root.querySelector('#perf-stats')!;
    this.guqinFills = Array.from(this.root.querySelectorAll('.guqin-string-fill'));

    this.populateRealmCards();
    this.refreshCinemaTheaterUI();
    this.refreshAnthologyUI();
    this.refreshQuizLogUI();
    this.populateCulturalCodex();
    this.refreshSealsUI();
    this.bindEvents();
  }

  private populateRealmCards(): void {
    const grid = this.root.querySelector('#realm-panels-grid')!;
    grid.innerHTML = REALM_ORDER.map((id) => {
      const m = REALMS_META[id];
      return `
        <div class="realm-panel" data-realm="${id}">
          <div class="realm-panel-inner">
            <img src="${m.scrollCardUrl}" alt="${m.realmName}" />
            <div class="realm-panel-caption">
              <div class="realm-panel-top">
                <div class="carved-seal realm-current-badge">今在</div>
                <div class="realm-panel-tag">${m.indexLabel} · ${m.chapterTitle}</div>
              </div>
              <div>
                <div class="realm-panel-name">${m.realmName}</div>
                <div class="realm-panel-desc">${m.poeticTagline}</div>
              </div>
            </div>
          </div>
        </div>
      `;
    }).join('');

    grid.querySelectorAll<HTMLElement>('.realm-panel').forEach((card) => {
      card.addEventListener('click', () => {
        const rid = card.dataset.realm as RealmId;
        this.setMenuOpen(false);
        this.callbacks.onSelectRealm(rid);
      });
    });
  }

  private refreshAnthologyUI(): void {
    const unlockedCount = ALL_ANTHOLOGY_VERSES.filter((v) => this.discoveredVerseIds.has(v.id)).length;
    this.anthologyProgressEl.textContent = `已悟诗句 ${unlockedCount} / ${ALL_ANTHOLOGY_VERSES.length}`;

    this.anthologyColumnsEl.innerHTML = REALM_ORDER.map((rid) => {
      const meta = REALMS_META[rid];
      const verses = ALL_ANTHOLOGY_VERSES.filter((v) => v.realm === rid);
      const got = verses.filter((v) => this.discoveredVerseIds.has(v.id)).length;

      const rowsHtml = verses
        .map((v) => {
          const unlocked = this.discoveredVerseIds.has(v.id);
          return `
            <div class="anthology-verse-row ${unlocked ? 'unlocked' : 'locked'}" data-verse-id="${v.id}">
              <span class="anthology-dot"></span>
              <div class="anthology-verse-body">
                <div class="anthology-verse-text">${unlocked ? v.text : '…… 游历此境以悟其诗 ……'}</div>
                <div class="anthology-verse-source">${unlocked ? v.sourceNote : `${meta.realmName} · 未悟诗笺`}</div>
              </div>
            </div>
          `;
        })
        .join('');

      return `
        <div class="anthology-realm-group">
          <div class="anthology-realm-head">
            <div class="anthology-realm-name">${meta.indexLabel} · ${meta.realmName}</div>
            <div class="anthology-realm-count">${got}/${verses.length} 篇</div>
          </div>
          ${rowsHtml}
        </div>
      `;
    }).join('');

    this.anthologyColumnsEl.querySelectorAll<HTMLElement>('.anthology-verse-row.unlocked').forEach((row) => {
      row.addEventListener('click', () => {
        const vid = row.dataset.verseId;
        const found = ALL_ANTHOLOGY_VERSES.find((v) => v.id === vid);
        if (found) {
          this.setMenuOpen(false);
          this.showVerse(found);
        }
      });
    });
  }

  private refreshCinemaTheaterUI(): void {
    const totalMovies = ALL_SCENE_CINEMAS.length + ALL_HORIZON_STORIES.length;
    const watchedCount = this.watchedCinemaIds.size;
    this.cinemaProgressEl.textContent = `已观剧场与天际异闻 ${watchedCount} / ${totalMovies}`;

    const sceneCards = ALL_SCENE_CINEMAS.map((c) => {
      const watched = this.watchedCinemaIds.has(c.id);
      const rm = REALMS_META[c.realm];
      return `
        <div class="cinema-card ${watched ? 'watched' : ''}" data-movie-kind="scene" data-cinema-id="${c.id}">
          <div class="cinema-card-head">
            <div class="cinema-card-title">${c.title}</div>
            <span class="cinema-play-pill">${rm.indexLabel}境 · 实景电影</span>
          </div>
          <div class="cinema-card-summary">${c.archiveSummary}</div>
        </div>
      `;
    }).join('');

    const horizonCards = ALL_HORIZON_STORIES.map((h) => {
      const watched = this.watchedCinemaIds.has(h.id);
      const rm = REALMS_META[h.realm];
      return `
        <div class="cinema-card ${watched ? 'watched' : ''}" data-movie-kind="horizon" data-cinema-id="${h.id}">
          <div class="cinema-card-head">
            <div class="cinema-card-title">${h.title}</div>
            <span class="cinema-play-pill">${rm.indexLabel}境 · ${h.vistaRingTag}</span>
          </div>
          <div class="cinema-card-summary">${h.archiveSummary}</div>
        </div>
      `;
    }).join('');

    this.cinemaCardGridEl.innerHTML = sceneCards + horizonCards;

    this.cinemaCardGridEl.querySelectorAll<HTMLElement>('.cinema-card').forEach((card) => {
      card.addEventListener('click', () => {
        const cid = card.dataset.cinemaId;
        const kind = card.dataset.movieKind;
        if (kind === 'horizon') {
          const foundH = ALL_HORIZON_STORIES.find((h) => h.id === cid);
          if (foundH) {
            this.setMenuOpen(false);
            this.callbacks.onPlayHorizonStory(foundH);
          }
          return;
        }
        const found = ALL_SCENE_CINEMAS.find((c) => c.id === cid);
        if (found) {
          this.setMenuOpen(false);
          this.callbacks.onPlaySceneCinema(found);
        }
      });
    });
  }

  private refreshQuizLogUI(): void {
    const solvedCount = this.solvedQuizIds.size;
    const rank = getScholarRank(solvedCount);
    this.scholarRankBadgeEl.textContent = rank.badge;
    this.scholarRankTitleEl.textContent = `${rank.title}`;
    this.scholarRankProgressEl.textContent = `已妙对 ${solvedCount} / ${ALL_SCENIC_QUIZZES.length}`;

    this.quizLogGridEl.innerHTML = ALL_SCENIC_QUIZZES.map((q) => {
      const solved = this.solvedQuizIds.has(q.id);
      const realmMeta = REALMS_META[q.realm];
      return `
        <div class="quiz-log-card ${solved ? 'solved' : ''}" data-quiz-id="${q.id}">
          <div class="quiz-log-head">
            <div class="quiz-log-title">${q.shrineTitle}</div>
            <span class="quiz-log-tag">${realmMeta.indexLabel}境 · ${solved ? '已妙对' : '待寻访'}</span>
          </div>
          <div class="quiz-log-poem">${solved ? q.rewardPoem : '…… 飞抵此境发光诗碑按 V 观景作答 ……'}</div>
        </div>
      `;
    }).join('');

    this.quizLogGridEl.querySelectorAll<HTMLElement>('.quiz-log-card.solved').forEach((card) => {
      card.addEventListener('click', () => {
        const qid = card.dataset.quizId;
        const found = ALL_SCENIC_QUIZZES.find((q) => q.id === qid);
        if (found) {
          this.setMenuOpen(false);
          this.showScenicQuiz(found, true, () => {});
        }
      });
    });
  }

  private populateCulturalCodex(): void {
    const codexEl = this.root.querySelector('#codex-grid')!;
    codexEl.innerHTML = CULTURAL_CODEX.map(
      (entry) => `
      <div class="codex-card">
        <div class="codex-era">${entry.eraTag}</div>
        <div class="codex-title">${entry.title}</div>
        <div class="codex-quote">${entry.classicQuote}</div>
        <div class="codex-note">${entry.heritageNote}</div>
        <div class="codex-pigments">
          ${entry.pigments
            .map((p) => {
              const [label, hex] = p.split(' ');
              return `<span class="pigment-chip"><span class="pigment-swatch" style="background:${hex}"></span>${label}</span>`;
            })
            .join('')}
        </div>
      </div>
    `
    ).join('');
  }

  private bindEvents(): void {
    this.root.querySelector('#btn-enter-dream')!.addEventListener('click', () => {
      this.playInkTransition(this.currentRealm);
      this.hidePrologue();
      this.callbacks.onStartFromPrologue();
    });
    this.root.querySelector('#btn-continue-free')!.addEventListener('click', () => {
      this.epilogueEl.classList.remove('visible');
      this.inkFX.spawnBloom(0.5, 0.5, 360, 'rgba(14, 20, 28, 0.45)', 1.5, true);
    });
    this.root.querySelector('#btn-restart-story')!.addEventListener('click', () => {
      this.epilogueEl.classList.remove('visible');
      this.callbacks.onRestartFullJourney();
    });
    this.finaleNextBtnEl.addEventListener('click', () => {
      this.finaleOverlayEl.classList.remove('visible');
      const cb = this.finaleContinueCb;
      this.finaleContinueCb = null;
      cb?.();
    });
    this.root.querySelector('#btn-horizon-gaze')!.addEventListener('click', () => {
      this.callbacks.onTriggerHorizonGaze();
    });
    this.root.querySelector('#btn-spirit-pulse')!.addEventListener('click', () => {
      this.inkFX.spawnBloom(0.5, 0.55, 220, 'rgba(72, 168, 156, 0.22)', 1.35, true);
      this.callbacks.onTriggerSpiritPulse();
    });
    this.root.querySelector('#btn-open-scroll')!.addEventListener('click', () => this.toggleMenu());
    this.root.querySelector('#btn-close-scroll')!.addEventListener('click', () => this.setMenuOpen(false));
    this.scrollMenuBackdrop.addEventListener('click', (e) => {
      if (e.target === this.scrollMenuBackdrop) this.setMenuOpen(false);
    });
    this.root.querySelector('#btn-skin-toggle')!.addEventListener('click', () => {
      const skin = this.callbacks.onToggleSkin();
      this.updateSkinLabel(skin);
      this.inkFX.spawnBloom(0.5, 0.5, 190, 'rgba(100, 196, 182, 0.22)', 1.2, true);
    });
    this.photoBtnEl.addEventListener('click', () => this.togglePhotoMode());
    this.root.querySelector('#btn-mute-toggle')!.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.muteLabelEl.textContent = muted ? '静音 M' : '雅乐 M';
    });
    this.root.querySelector('#btn-scroll-reset')!.addEventListener('click', () => {
      this.setMenuOpen(false);
      this.callbacks.onResetSafePoint();
    });
    this.root.querySelector('#btn-stress-20')!.addEventListener('click', () => {
      this.callbacks.onRun20TransitionStressTest();
    });

    this.quizCloseBtnEl.addEventListener('click', () => this.closeScenicQuiz());
    this.quizOverlayEl.addEventListener('click', (e) => {
      if (e.target === this.quizOverlayEl) this.closeScenicQuiz();
    });
    this.npcCloseBtnEl.addEventListener('click', () => this.closeCharacterDialogue());
    this.npcOverlayEl.addEventListener('click', (e) => {
      if (e.target === this.npcOverlayEl) this.closeCharacterDialogue();
    });
    this.movieSkipBtnEl.addEventListener('click', () => this.callbacks.onSkipSceneCinema());

    // 5 Tabs inside Song Xuan-Paper Handscroll: 四境长卷 / 场景剧场 / 梦蝶诗笺 / 飞花雅集 / 文物典藏
    const tabRealms = this.root.querySelector('#tab-realms')!;
    const tabCinemas = this.root.querySelector('#tab-cinemas')!;
    const tabAnthology = this.root.querySelector('#tab-anthology')!;
    const tabQuizzes = this.root.querySelector('#tab-quizzes')!;
    const tabCodex = this.root.querySelector('#tab-codex')!;
    const panelsGrid = this.root.querySelector<HTMLElement>('#realm-panels-grid')!;
    const cinemaPanel = this.root.querySelector<HTMLElement>('#cinema-theater-panel')!;
    const anthologyPanel = this.root.querySelector<HTMLElement>('#anthology-panel')!;
    const quizLogPanel = this.root.querySelector<HTMLElement>('#quiz-log-panel')!;
    const codexGrid = this.root.querySelector<HTMLElement>('#codex-grid')!;

    const switchTab = (tab: 'realms' | 'cinemas' | 'anthology' | 'quizzes' | 'codex') => {
      tabRealms.classList.toggle('active', tab === 'realms');
      tabCinemas.classList.toggle('active', tab === 'cinemas');
      tabAnthology.classList.toggle('active', tab === 'anthology');
      tabQuizzes.classList.toggle('active', tab === 'quizzes');
      tabCodex.classList.toggle('active', tab === 'codex');
      panelsGrid.style.display = tab === 'realms' ? 'grid' : 'none';
      cinemaPanel.classList.toggle('visible', tab === 'cinemas');
      anthologyPanel.classList.toggle('visible', tab === 'anthology');
      quizLogPanel.classList.toggle('visible', tab === 'quizzes');
      codexGrid.classList.toggle('visible', tab === 'codex');
      if (tab === 'cinemas') {
        this.refreshCinemaTheaterUI();
      } else if (tab === 'anthology') {
        this.refreshAnthologyUI();
      } else if (tab === 'quizzes') {
        this.refreshQuizLogUI();
      }
      this.inkFX.spawnBloom(0.5, 0.22, 160, 'rgba(181, 52, 37, 0.14)', 1.1, false);
    };

    tabRealms.addEventListener('click', () => switchTab('realms'));
    tabCinemas.addEventListener('click', () => switchTab('cinemas'));
    tabAnthology.addEventListener('click', () => switchTab('anthology'));
    tabQuizzes.addEventListener('click', () => switchTab('quizzes'));
    tabCodex.addEventListener('click', () => switchTab('codex'));

    this.root.querySelectorAll<HTMLElement>('[data-quality]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.quality as QualityTier;
        this.root.querySelectorAll('[data-quality]').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.callbacks.onSelectQuality(q);
      });
    });
  }

  public setLoadingProgress(pct: number, label: string): void {
    this.loadingFill.style.width = `${Math.round(pct * 100)}%`;
    this.loadingSub.textContent = label;
  }

  public hideLoading(): void {
    this.loadingVeil.classList.add('hidden');
  }

  public hidePrologue(): void {
    this.prologueEl.classList.add('hidden');
    this.root.classList.remove('title-active');
  }

  public isPrologueVisible(): boolean {
    return !this.prologueEl.classList.contains('hidden');
  }

  public showEpilogue(): void {
    this.playInkTransition('taiji');
    this.epilogueEl.classList.add('visible');
    this.callbacks.onMenuStateChange?.(true);
  }

  public toggleMenu(): void {
    this.setMenuOpen(!this.menuOpen);
  }

  public setMenuOpen(open: boolean): void {
    this.menuOpen = open;
    this.scrollMenuBackdrop.classList.toggle('open', open);
    this.highlightActiveRealmCard();
    if (open) {
      this.refreshCinemaTheaterUI();
      this.refreshAnthologyUI();
      this.refreshQuizLogUI();
      this.inkFX.spawnBloom(0.5, 0.5, 340, 'rgba(18, 24, 32, 0.34)', 1.25, true);
    }
    this.callbacks.onMenuStateChange?.(open);
  }

  public isModalBlockingFlight(): boolean {
    return (
      this.menuOpen ||
      this.isPrologueVisible() ||
      this.choiceOverlayEl.classList.contains('visible') ||
      this.quizOverlayEl.classList.contains('visible') ||
      this.npcOverlayEl.classList.contains('visible') ||
      this.finaleOverlayEl.classList.contains('visible') ||
      this.epilogueEl.classList.contains('visible')
    );
  }

  public isQuizOpen(): boolean {
    return this.quizOverlayEl.classList.contains('visible');
  }

  public closeScenicQuiz(): void {
    this.quizOverlayEl.classList.remove('visible');
  }

  public isCharacterDialogueOpen(): boolean {
    return this.npcOverlayEl.classList.contains('visible');
  }

  public closeCharacterDialogue(): void {
    this.npcOverlayEl.classList.remove('visible');
  }

  public showCharacterDialogue(
    spec: RealmCharacterSpec,
    portraitUrl: string,
    onSelectOption: (opt: CharacterDialogueOption) => void
  ): void {
    const rm = REALMS_META[spec.realm];
    this.npcPortraitImgEl.src = portraitUrl;
    this.npcPortraitCaptionEl.textContent = `${rm.indexLabel}境 · ${spec.title}`;
    this.npcTitleSubEl.textContent = `${rm.realmName} · ${spec.title}`;
    this.npcNameEl.textContent = spec.name;
    this.npcSealEl.textContent = spec.sealChar;
    this.npcStoryTextEl.innerHTML = spec.storyParagraphs.map((p) => `<p>${p}</p>`).join('');
    this.npcFishLoreEl.textContent = spec.lanternFishLore;
    this.npcReplyBoxEl.className = 'npc-reply-box';
    this.npcReplyBoxEl.textContent = '';

    this.npcOptionsEl.innerHTML = spec.options
      .map(
        (opt, idx) =>
          `<button class="npc-option-btn" data-nopt="${idx}">${opt.label}</button>`
      )
      .join('');

    this.npcOptionsEl.querySelectorAll<HTMLButtonElement>('.npc-option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.nopt);
        const chosen = spec.options[idx];
        this.npcReplyBoxEl.textContent = chosen.reply;
        this.npcReplyBoxEl.classList.add('visible');
        this.npcOptionsEl.querySelectorAll<HTMLButtonElement>('.npc-option-btn').forEach((b) => {
          b.disabled = true;
          b.style.opacity = '0.55';
        });
        this.inkFX.playSealStampSplash(0.72, 0.25);
        onSelectOption(chosen);
      });
    });

    this.inkFX.spawnBloom(0.5, 0.5, 340, 'rgba(14, 22, 30, 0.42)', 1.4, true);
    this.npcOverlayEl.classList.add('visible');
    this.callbacks.onMenuStateChange?.(true);
  }

  public setSceneMovieActive(spec: MovieOverlaySpec | null): void {
    const active = spec !== null;
    this.activeMovieSpec = spec;
    this.root.classList.toggle('cinema-mode', active);
    this.movieOverlayEl.classList.toggle('visible', active);
    if (spec) {
      this.movieTitleEl.textContent = spec.title;
      this.movieActTagEl.textContent = spec.actTag;
      this.movieSealEl.textContent = spec.sealChar;
      this.movieTimelineFillEl.style.width = '0%';
      this.movieChronicleStackEl.innerHTML = '';
      const firstBeat = spec.beats[0];
      if (firstBeat) {
        this.movieSpeakerEl.textContent = firstBeat.speaker;
        this.movieMainLineEl.textContent = firstBeat.line;
        this.moviePoeticSubEl.textContent = firstBeat.poeticSub;
        this.renderMovieChronicleUpTo(spec, 0);
      }
      this.inkFX.spawnBloom(0.84, 0.25, 290, REALM_POETRY_WASH[spec.realm], 1.7, true);
      window.setTimeout(() => this.inkFX.playSealStampSplash(0.86, 0.28), 260);
    } else {
      this.movieChronicleStackEl.innerHTML = '';
    }
  }

  private renderMovieChronicleUpTo(spec: MovieOverlaySpec, currentBeatIdx: number): void {
    const startIdx = Math.max(0, currentBeatIdx - 2);
    const visible = spec.beats.slice(startIdx, currentBeatIdx + 1);
    this.movieChronicleStackEl.innerHTML = visible
      .map((b, i) => {
        const isCurrent = startIdx + i === currentBeatIdx;
        return `
          <div class="movie-chronicle-item ${isCurrent ? 'current' : 'past'}">
            <div class="movie-chronicle-stamp">${b.chapterStamp}</div>
            <div class="movie-chronicle-note">${b.chronicleNote}</div>
          </div>
        `;
      })
      .join('');
  }

  public flashMovieCutDissolve(): void {
    this.movieCutVeilEl.classList.add('flash');
    window.setTimeout(() => {
      this.movieCutVeilEl.classList.remove('flash');
    }, 230);
  }

  public updateSceneMovieBeat(beat: CinemaStoryBeat, progress01: number, beatChanged: boolean): void {
    this.movieTimelineFillEl.style.width = `${Math.round(progress01 * 100)}%`;
    if (beatChanged) {
      this.movieSpeakerEl.textContent = beat.speaker;
      this.movieMainLineEl.textContent = beat.line;
      this.moviePoeticSubEl.textContent = beat.poeticSub;
      if (this.activeMovieSpec) {
        const idx = this.activeMovieSpec.beats.indexOf(beat);
        if (idx >= 0) this.renderMovieChronicleUpTo(this.activeMovieSpec, idx);
      }
      this.inkFX.spawnBloom(0.5, 0.86, 220, 'rgba(12, 18, 26, 0.36)', 1.4, false);
    }
  }

  public updateQuestDirectionText(label: string): void {
    this.questDirPillEl.textContent = label;
  }

  public updateExplorationStatus(
    ringsPassed: number,
    totalRings: number,
    solvedIds: ReadonlySet<string>,
    watchedCinemaIds?: ReadonlySet<string>
  ): void {
    this.solvedQuizIds = new Set(solvedIds);
    if (watchedCinemaIds) {
      this.watchedCinemaIds = new Set(watchedCinemaIds);
    }
    const rank = getScholarRank(this.solvedQuizIds.size);
    const totalFilms = ALL_SCENE_CINEMAS.length + ALL_HORIZON_STORIES.length;
    this.exploreMiniStatsEl.innerHTML = `
      <span>剧场 ${this.watchedCinemaIds.size}/${totalFilms}</span>
      <span>·</span>
      <span>穿环 ${ringsPassed}/${totalRings}</span>
      <span>·</span>
      <span>雅集 ${this.solvedQuizIds.size}/${ALL_SCENIC_QUIZZES.length}</span>
      <span class="explore-rank-chip">${rank.title}</span>
    `;
    if (this.menuOpen) {
      this.refreshQuizLogUI();
      this.refreshCinemaTheaterUI();
    }
  }

  public showScenicQuiz(
    quiz: ScenicQuizQuestion,
    alreadySolved: boolean,
    onSolved: (quiz: ScenicQuizQuestion) => void
  ): void {
    const realmMeta = REALMS_META[quiz.realm];
    const labels = ['甲', '乙', '丙', '丁'];
    let solvedNow = alreadySolved;

    this.quizKickerEl.textContent = `${realmMeta.indexLabel}境 · ${realmMeta.realmName} · 飞花诗碑`;
    this.quizTitleEl.textContent = quiz.shrineTitle;
    this.quizSealEl.textContent = alreadySolved ? '妙对' : '诗碑';
    this.quizContextEl.textContent = quiz.scenicContext;
    this.quizQuestionEl.textContent = quiz.question;

    this.quizOptionsEl.innerHTML = quiz.options
      .map(
        (opt, idx) => `
      <button class="quiz-option-btn ${alreadySolved && idx === quiz.correctIndex ? 'correct' : ''}" data-qopt="${idx}" ${alreadySolved ? 'disabled' : ''}>
        <span class="quiz-option-idx">${labels[idx]}</span>
        <span>${opt}</span>
      </button>
    `
      )
      .join('');

    if (alreadySolved) {
      this.quizFeedbackEl.className = 'quiz-feedback-box visible is-solved';
      this.quizFeedbackEl.innerHTML = `
        <div class="quiz-feedback-poem">「${quiz.rewardPoem}」</div>
        <div class="quiz-feedback-note">${quiz.explanation}</div>
      `;
    } else {
      this.quizFeedbackEl.className = 'quiz-feedback-box';
      this.quizFeedbackEl.innerHTML = '';
    }

    this.quizOptionsEl.querySelectorAll<HTMLButtonElement>('.quiz-option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (solvedNow) return;
        const idx = Number(btn.dataset.qopt);
        if (idx === quiz.correctIndex) {
          solvedNow = true;
          btn.classList.add('correct');
          this.quizSealEl.textContent = '妙对';
          this.quizOptionsEl.querySelectorAll<HTMLButtonElement>('.quiz-option-btn').forEach((b) => {
            b.disabled = true;
          });
          this.quizFeedbackEl.className = 'quiz-feedback-box visible is-solved';
          this.quizFeedbackEl.innerHTML = `
            <div class="quiz-feedback-poem">妙对！「${quiz.rewardPoem}」</div>
            <div class="quiz-feedback-note">${quiz.explanation}</div>
          `;
          this.inkFX.playSealStampSplash(0.68, 0.28);
          onSolved(quiz);
        } else {
          btn.classList.add('wrong');
          btn.disabled = true;
          this.quizFeedbackEl.className = 'quiz-feedback-box visible is-hint';
          this.quizFeedbackEl.innerHTML = `
            <div class="quiz-feedback-note"><b>雅韵点拨：</b>${quiz.hint} 请再品景思索，重选一笺。</div>
          `;
        }
      });
    });

    this.inkFX.spawnBloom(0.5, 0.5, 340, 'rgba(14, 22, 30, 0.42)', 1.4, true);
    this.quizOverlayEl.classList.add('visible');
    this.callbacks.onMenuStateChange?.(true);
  }

  public updateQuestTracker(
    chapterLabel: string,
    stepIndex: number,
    totalSteps: number,
    title: string,
    desc: string,
    hint = '按 E 唤引路灵光指引当前主线 · 灵莲台按 G 静思观景'
  ): void {
    this.questChapterEl.textContent = chapterLabel;
    this.questTitleEl.textContent = title;
    this.questDescEl.textContent = desc;
    this.questHintEl.textContent = hint;
    this.questDotsEl.innerHTML = Array.from({ length: totalSteps }, (_, idx) => {
      const cls = idx < stepIndex ? 'done' : idx === stepIndex ? 'current' : '';
      return `<span class="quest-dot ${cls}"></span>`;
    }).join('');
  }

  public setMeditationCinema(active: boolean, title?: string, line?: string): void {
    this.root.classList.toggle('cinema-mode', active);
    this.meditationCinemaEl.classList.toggle('visible', active);
    if (title !== undefined) this.meditationTitleEl.textContent = title;
    if (line !== undefined) this.meditationLineEl.textContent = line;
    if (active) {
      this.inkFX.spawnBloom(0.5, 0.85, 260, 'rgba(12, 18, 26, 0.45)', 1.8, true);
    }
  }

  public showPhilosophicalChoice(
    spec: PhilosophicalChoiceSpec,
    onSelect: (option: PhilosophicalChoiceOption) => void
  ): void {
    this.choiceChapterEl.textContent = spec.chapterLabel;
    this.choiceSpeakerEl.textContent = spec.speaker;
    this.choiceQuestionEl.textContent = spec.question;
    this.choiceOptionsEl.innerHTML = spec.options
      .map(
        (opt, i) => `
      <button class="choice-option-btn" data-opt="${i}">
        <span class="choice-option-label">${opt.label}</span>
        <span class="choice-option-sub">${opt.subtext}</span>
      </button>
    `
      )
      .join('');

    this.choiceOptionsEl.querySelectorAll<HTMLButtonElement>('.choice-option-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.opt);
        const chosen = spec.options[idx];
        this.choiceOverlayEl.classList.remove('visible');
        this.inkFX.playSealStampSplash(0.5, 0.5);
        onSelect(chosen);
      });
    });

    this.inkFX.spawnBloom(0.5, 0.5, 380, 'rgba(14, 20, 28, 0.45)', 1.5, true);
    this.choiceOverlayEl.classList.add('visible');
    this.callbacks.onMenuStateChange?.(true);
  }

  public showChapterFinale(spec: ChapterFinaleSpec, onContinue: () => void): void {
    this.finaleImgEl.src = spec.artUrl;
    this.finaleKickerEl.textContent = spec.chapterNumber;
    this.finaleSealEl.textContent = spec.sealChar;
    this.finaleTitleEl.textContent = spec.chapterTitle;
    this.finaleCoupletEl.innerHTML = `${spec.closingCouplet[0]}<br/>${spec.closingCouplet[1]}`;
    this.finaleSummaryEl.textContent = spec.narrativeSummary;
    this.finaleNextBtnEl.textContent = spec.nextButtonLabel;
    this.finaleContinueCb = onContinue;

    this.playInkTransition(spec.realm);
    window.setTimeout(() => this.inkFX.playSealStampSplash(0.62, 0.34), 320);
    this.finaleOverlayEl.classList.add('visible');
    this.callbacks.onMenuStateChange?.(true);
  }

  public showCustomEpilogue(ending: FinalEndingSpec, statsLine: string): void {
    this.epilogueTitleEl.textContent = ending.title;
    this.epilogueVersesEl.innerHTML = ending.verses
      .map(
        (line, idx) =>
          `<div class="title-poem-col ${idx >= 2 ? 'soft' : ''}" style="animation-delay:${(0.1 + idx * 0.35).toFixed(2)}s">${line}</div>`
      )
      .join('');
    this.epilogueNoteEl.textContent = ending.epilogueNote;
    this.epilogueStatsEl.textContent = statsLine;
    this.showEpilogue();
  }

  public getDiscoveredVerseCount(): number {
    return this.discoveredVerseIds.size;
  }

  public getUnlockedSealCount(): number {
    return this.unlockedSeals.size;
  }

  public isMenuOpen(): boolean {
    return this.menuOpen;
  }

  public togglePhotoMode(): void {
    this.photoMode = !this.photoMode;
    this.root.classList.toggle('photo-mode', this.photoMode);
    this.photoBtnEl.classList.toggle('active', this.photoMode);
  }

  public togglePerfPanel(): void {
    this.perfVisible = !this.perfVisible;
    this.perfPanelEl.classList.toggle('visible', this.perfVisible);
  }

  public updateSkinLabel(skin: ButterflySkin): void {
    this.skinLabelEl.textContent = skin === 'celadon' ? '粉青蝶' : '星河蝶';
  }

  public updateMuteLabel(muted: boolean): void {
    this.muteLabelEl.textContent = muted ? '静音 M' : '雅乐 M';
  }

  public setPointerLocked(locked: boolean): void {
    this.flightWhisperEl.classList.toggle('locked', locked);
    this.flightWhisperEl.textContent = locked
      ? '视角已锁定 · 朝金色光柱飞去 · 靠近按 F 对话/互动 · E 引路流光 · Shift 加速 · Esc 释放鼠标'
      : '点击画面飞行 · 朝金色光柱飞去 · 靠近按 F 对话/互动 · E 唤引路流光 · Tab 展画卷';
  }

  public playInkTransition(realm: RealmId): void {
    this.inkFX.playRealmTransitionWash(REALM_INK_TINT[realm] ?? 'obsidian');
  }

  public recordDiscoveredVerse(verse: StoryVerse): void {
    if (this.discoveredVerseIds.has(verse.id)) return;
    this.discoveredVerseIds.add(verse.id);
    if (this.menuOpen) {
      this.refreshAnthologyUI();
    }
  }

  public setRealm(realm: RealmId, litCount = 0, showBanner = false): void {
    this.currentRealm = realm;
    const m = REALMS_META[realm];
    this.realmIndexEl.textContent = m.indexLabel;
    this.realmTitleEl.textContent = m.realmName;
    this.realmSubEl.textContent = `${m.chapterTitle} · ${m.poeticTagline.slice(0, 10)}`;
    this.updateDiscoveryCount(litCount);
    this.updateDewCount(0, 20);
    this.highlightActiveRealmCard();
    this.recordDiscoveredVerse(REALM_ENTRY_VERSES[realm]);

    if (showBanner) {
      this.showChapterBanner(realm);
    }
  }

  public showChapterBanner(realm: RealmId): void {
    const m = REALMS_META[realm];
    this.chapterBannerKicker.textContent = `第${m.indexLabel}境 · ${m.chapterTitle}`;
    this.chapterBannerTitle.textContent = m.realmName;
    this.chapterBannerPoem.textContent = m.poeticTagline;
    if (this.chapterTimer !== null) window.clearTimeout(this.chapterTimer);
    this.chapterBannerEl.classList.add('visible');
    this.inkFX.spawnBloom(0.5, 0.27, 290, REALM_POETRY_WASH[realm], 2.0, true);
    this.chapterTimer = window.setTimeout(() => {
      this.chapterBannerEl.classList.remove('visible');
    }, 3300);
  }

  private highlightActiveRealmCard(): void {
    this.root.querySelectorAll<HTMLElement>('.realm-panel').forEach((el) => {
      el.classList.toggle('active', el.dataset.realm === this.currentRealm);
    });
  }

  public updateDiscoveryCount(lit: number): void {
    const lotuses = this.lotusPipsEl.querySelectorAll('.lotus-svg');
    lotuses.forEach((svg, idx) => svg.classList.toggle('lit', idx < lit));
  }

  public updateDewCount(collected: number, total: number): void {
    this.dewCounterEl.textContent = `灵露 ${collected}/${total}`;
  }

  public unlockSeal(seal: SealId): void {
    if (this.unlockedSeals.has(seal)) return;
    this.unlockedSeals.add(seal);
    this.refreshSealsUI();
    this.inkFX.playSealStampSplash(0.88, 0.14);
  }

  private refreshSealsUI(): void {
    const order: SealId[] = ['diemeng', 'xiaoyao', 'qiwu', 'mingxin', 'wuhua'];
    this.sealsMiniRowEl.innerHTML = order
      .map((id) => {
        const meta = SEALS_META[id];
        const on = this.unlockedSeals.has(id);
        return `<div class="carved-seal seal-mini ${on ? '' : 'ghost-seal'}" title="${meta.title}：${meta.meaning}">${meta.label[0]}</div>`;
      })
      .join('');

    this.sealsGalleryEl.innerHTML =
      `<span class="seals-gallery-label">朱砂五印</span>` +
      order
        .map((id) => {
          const meta = SEALS_META[id];
          const on = this.unlockedSeals.has(id);
          return `<div class="carved-seal seal-slot ${on ? '' : 'ghost-seal'}" title="${meta.title}：${meta.meaning}">${meta.label}</div>`;
        })
        .join('');
  }

  public showVerse(verse: StoryVerse): void {
    this.recordDiscoveredVerse(verse);

    if (this.activePoetryTimer !== null) {
      window.clearTimeout(this.activePoetryTimer);
      this.activePoetryTimer = null;
    }

    const sealHtml = verse.sealLabel
      ? `<div class="carved-seal poetry-seal">${verse.sealLabel}</div>`
      : '';

    this.poetryStageEl.innerHTML = `
      <div class="poetry-ink-ribbon fx-${verse.effect}">
        <div class="poetry-main">${verse.text}</div>
        <div class="poetry-meta">
          <span>${verse.sourceNote}</span>
          ${sealHtml}
        </div>
      </div>
    `;

    // Real wet-ink capillary bloom right behind the newly manifested verse!
    this.inkFX.playPoetryInkWash(REALM_POETRY_WASH[verse.realm] ?? 'rgba(15, 22, 28, 0.52)');
    if (verse.sealLabel) {
      window.setTimeout(() => this.inkFX.playSealStampSplash(0.88, 0.32), 240);
    }

    const card = this.poetryStageEl.querySelector('.poetry-ink-ribbon')!;
    requestAnimationFrame(() => card.classList.add('visible'));

    this.activePoetryTimer = window.setTimeout(() => {
      card.classList.remove('visible');
    }, verse.durationSec * 1000);
  }

  public setGatePrompt(text: string | null): void {
    if (text) {
      this.gatePromptEl.textContent = text;
      this.gatePromptEl.classList.add('visible');
    } else {
      this.gatePromptEl.classList.remove('visible');
    }
  }

  public updateGuqinHud(resonance01: number, boost01: number, stringEnergies?: number[]): void {
    for (let i = 0; i < 7; i++) {
      const liveString = stringEnergies ? stringEnergies[i] : 0;
      const base = Math.max(resonance01, boost01 * 0.45, liveString);
      const wave = 0.85 + 0.15 * Math.sin(performance.now() * 0.008 + i * 0.9);
      const pct = Math.min(100, Math.round(base * wave * 100));
      this.guqinFills[i].style.width = `${pct}%`;
    }
  }

  public showTransition(targetRealm: RealmId): void {
    const m = REALMS_META[targetRealm];
    this.transitionTitle.textContent = `${m.indexLabel} · ${m.realmName}`;
    this.transitionPoem.textContent = m.poeticTagline;
    this.transitionVeil.classList.add('active');
    this.playInkTransition(targetRealm);
  }

  public hideTransition(): void {
    this.transitionVeil.classList.remove('active');
  }

  public updatePerfPanel(snap: PerfSnapshot): void {
    if (!this.perfVisible) return;
    this.perfStatsEl.innerHTML = `
      Realm: <b>${snap.realmId}</b> (${snap.quality})<br/>
      FPS: <b style="color:${snap.fps >= 55 ? '#6ee2a8' : '#fae0a0'}">${snap.fps.toFixed(1)}</b> | Med: ${snap.frameMsMedian.toFixed(1)}ms | P95: ${snap.frameMsP95.toFixed(1)}ms<br/>
      DrawCalls: <b>${snap.drawCalls}</b> | Tris: <b>${snap.triangles.toLocaleString()}</b><br/>
      GPU Mem Objects: Geo=${snap.geometries}, Tex=${snap.textures}<br/>
      Stress Test: ${snap.stressRunning ? `Running (${snap.stressCyclesDone}/20)` : snap.stressCyclesDone >= 20 ? 'VERIFIED 20/20 PASS' : 'Idle'}
    `;
  }
}
