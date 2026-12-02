import * as THREE from 'three';
import { RealmId, SealId, StoryVerse } from '../types';

export type DaoTrait = 'xiaoyao' | 'ximeng' | 'qiwu';

export interface QuestStepSpec {
  id: string;
  shortTitle: string;
  objectiveText: string;
  actionHint: string;
  targetPos: THREE.Vector3;
  kind: 'character' | 'cinema' | 'choice' | 'beacon' | 'guqin_five' | 'meditation';
  targetId?: string;
  beaconIndex?: number;
}

export interface MeditationVistaSpec {
  id: string;
  realm: RealmId;
  title: string;
  subtitle: string;
  shrinePos: THREE.Vector3;
  /** Cinematic Black-Myth-style camera crane start & end offsets framing butterfly + grand vista */
  camStartOffset: THREE.Vector3;
  camEndOffset: THREE.Vector3;
  lookTarget: THREE.Vector3;
  lines: string[];
  sourceNote: string;
}

export interface PhilosophicalChoiceOption {
  label: string;
  subtext: string;
  trait: DaoTrait;
  replyVerse: StoryVerse;
}

export interface PhilosophicalChoiceSpec {
  id: string;
  realm: RealmId;
  chapterLabel: string;
  speaker: string;
  question: string;
  options: PhilosophicalChoiceOption[];
}

export interface ChapterFinaleSpec {
  realm: RealmId;
  chapterNumber: string;
  chapterTitle: string;
  sealId: SealId;
  sealChar: string;
  artUrl: string;
  closingCouplet: [string, string];
  narrativeSummary: string;
  nextRealm: RealmId;
  nextButtonLabel: string;
}

export interface ChapterQuestSpec {
  realm: RealmId;
  chapterLabel: string;
  chapterName: string;
  openingNarration: string;
  steps: QuestStepSpec[];
  meditation: MeditationVistaSpec;
  choice: PhilosophicalChoiceSpec;
  finale: ChapterFinaleSpec;
}

/**
 * 《寻梦四章 · 庄周物化记》 — Complete Black-Myth × Journey Scenic Narrative Main Storyline
 * Every chapter has 3 cohesive scenic-ritual steps culminating in full world awakening,
 * a Black-Myth-style Meditation Vista Shrine (静思观景台), a philosophical Dao-Heart choice (心念问道),
 * and a Chapter Finale Ink-Scroll Interlude (章末水墨画卷过场)!
 */
export const CHAPTER_QUESTS: Record<RealmId, ChapterQuestSpec> = {
  starsea: {
    realm: 'starsea',
    chapterLabel: '第一回',
    chapterName: '浮生星海 · 逍遥问天',
    openingNarration: '漆园残梦沉睡千年，瑶池灯灭，星河蒙尘。唯以蝶翼逐光，重燃灯河、静思观天、问道紫微，方可破封启门。',
    steps: [
      {
        id: 'q1_npc',
        shortTitle: '第一步 · 寻访萤灯仙童',
        objectiveText: '朝金色光柱飞向玉桥左畔莲台，听萤灯仙童讲述提灯鱼群缘起',
        actionHint: '靠近仙童按 F 对话 · 按 E 唤引路流光',
        targetPos: new THREE.Vector3(-12, 5.5, -4),
        kind: 'character',
        targetId: 'npc_s1_lantern_child',
      },
      {
        id: 'q1_cinema',
        shortTitle: '第二步 · 触发鱼跃龙门电影',
        objectiveText: '飞入汉白玉桥上方发光水莲阵，触发实时 3D《提灯锦鲤化星河》电影',
        actionHint: '直接飞入桥上金色光柱处即可自动入戏',
        targetPos: new THREE.Vector3(2, 7.0, -14),
        kind: 'cinema',
        targetId: 'cinema_s1_koi',
      },
      {
        id: 'q1_choice',
        shortTitle: '第三步 · 琼楼紫微问道',
        objectiveText: '循金色光柱飞抵天宫琼楼紫微碑，作答逍遥之问以解封星环仙门',
        actionHint: '直接飞近琼楼金柱自动开启问道抉择',
        targetPos: new THREE.Vector3(12, 22, -62),
        kind: 'choice',
        beaconIndex: 2,
      },
    ],
    meditation: {
      id: 'med_starsea',
      realm: 'starsea',
      title: '瑶池星台 · 静观北冥',
      subtitle: '第一回观景静思台',
      shrinePos: new THREE.Vector3(-21, 9.5, -24),
      camStartOffset: new THREE.Vector3(-8, 3.2, 9.5),
      camEndOffset: new THREE.Vector3(-19, 10.5, 22),
      lookTarget: new THREE.Vector3(12, 24, -76),
      lines: [
        '水击三千里，抟扶摇而上者九万里。',
        '原以为一羽微躯，终老于漆园灯火之间；',
        '直到停翅回望星海琼楼，方见天高海阔，鲲鹏掠云而过。',
      ],
      sourceNote: '第一回静思录 · 《庄子·逍遥游》',
    },
    choice: {
      id: 'choice_starsea',
      realm: 'starsea',
      chapterLabel: '第一回 · 紫微问道',
      speaker: '天宫星灵',
      question: '「微羽如尘，星河无涯。汝既于梦中化蝶，愿守漆园一盏温灯，抑或乘扶摇而游无穷？」',
      options: [
        {
          label: '乘天地之正，御六气而游无穷',
          subtext: '道心偏向「逍遥」—— 志在九万里长风，无待无拘',
          trait: 'xiaoyao',
          replyVerse: {
            id: 'ch1_opt_xiaoyao',
            realm: 'starsea',
            text: '扶摇直上九万里，不系之舟游太虚。星河已开，请乘长风破境！',
            sourceNote: '心念回响 · 逍遥之道',
            sealLabel: '逍遥',
            effect: 'starlight_coalesce',
            durationSec: 7.0,
          },
        },
        {
          label: '虽游星海，仍念人间一盏残灯',
          subtext: '道心偏向「惜梦」—— 纵览仙宫胜景，不负红尘温情',
          trait: 'ximeng',
          replyVerse: {
            id: 'ch1_opt_ximeng',
            realm: 'starsea',
            text: '万斛星光映玉京，犹怜灯下故人影。带着这份温柔，飞向下一重梦吧。',
            sourceNote: '心念回响 · 惜梦之心',
            sealLabel: '惜梦',
            effect: 'golden_seal',
            durationSec: 7.0,
          },
        },
      ],
    },
    finale: {
      realm: 'starsea',
      chapterNumber: '第壹回 · 毕',
      chapterTitle: '浮生星海 · 逍遥印成',
      sealId: 'xiaoyao',
      sealChar: '逍遥',
      artUrl: '/assets/scroll-cards/starsea.jpg',
      closingCouplet: ['百灯映水连天阙，一羽扶摇破紫微', '莫道沧溟身似粟，鲲鹏亦自微风起'],
      narrativeSummary:
        '你重燃了沉寂千年的瑶池灯河，在星台静思中目送北冥星鲲掠空，并于天宫琼楼立下本心。星环仙门应声而开，门后隐约传来清越古琴与松风墨香……',
      nextRealm: 'inkcloud',
      nextButtonLabel: '展第二回 · 青绿闻琴',
    },
  },

  inkcloud: {
    realm: 'inkcloud',
    chapterLabel: '第二回',
    chapterName: '青绿闻琴 · 齐物听籁',
    openingNarration: '星海化作万里生宣，群峰泼墨而起。唯以蝶翼抚响古琴五音、于飞瀑云崖静思听籁、参悟山云齐一，方能启水墨之门。',
    steps: [
      {
        id: 'q2_npc',
        shortTitle: '第一步 · 寻访琴仙伯牙',
        objectiveText: '朝金色光柱飞向古琴桥右畔莲台，听伯牙清影讲述青绿知音故事',
        actionHint: '靠近琴仙按 F 对话 · 按 E 唤引路流光',
        targetPos: new THREE.Vector3(14, 5.5, -4),
        kind: 'character',
        targetId: 'npc_s2_guqin_immortal',
      },
      {
        id: 'q2_cinema',
        shortTitle: '第二步 · 触发高山流水电影',
        objectiveText: '飞入七弦古琴玉桥上方莲阵，触发实时 3D《墨山浮琴韵》电影',
        actionHint: '直接飞入琴桥金色光柱处即可自动入戏',
        targetPos: new THREE.Vector3(0, 8.0, -16),
        kind: 'cinema',
        targetId: 'cinema_s2_guqin',
      },
      {
        id: 'q2_choice',
        shortTitle: '第三步 · 青绿云阁问道',
        objectiveText: '循金色光柱飞抵右侧青绿云阁，应答齐物之问以解封水墨仙门',
        actionHint: '直接飞近云阁金柱自动开启问道抉择',
        targetPos: new THREE.Vector3(18, 22, -56),
        kind: 'choice',
        beaconIndex: 2,
      },
    ],
    meditation: {
      id: 'med_inkcloud',
      realm: 'inkcloud',
      title: '泼墨云崖 · 静听天籁',
      subtitle: '第二回观景静思台',
      shrinePos: new THREE.Vector3(-22, 16, -42),
      camStartOffset: new THREE.Vector3(-6, 3.0, 10),
      camEndOffset: new THREE.Vector3(-18, 12, 26),
      lookTarget: new THREE.Vector3(6, 18, -68),
      lines: [
        '大风起于青萍之末，万窍怒号，各成其声。',
        '人籁在竹，地籁在风，天籁在无心。',
        '墨浓处成千峰，墨淡处化云海，原来一切盛衰起伏，皆出同源一笔。',
      ],
      sourceNote: '第二回静思录 · 《庄子·齐物论》',
    },
    choice: {
      id: 'choice_inkcloud',
      realm: 'inkcloud',
      chapterLabel: '第二回 · 青绿问道',
      speaker: '云崖琴魂',
      question: '「琴声已歇，山色犹在。汝观此千里青绿，以为山是山、云是云，抑或万物本无定相？」',
      options: [
        {
          label: '方生方死，山云蝶我本出同源',
          subtext: '道心偏向「齐物」—— 破除彼我之别，万物齐一',
          trait: 'qiwu',
          replyVerse: {
            id: 'ch2_opt_qiwu',
            realm: 'inkcloud',
            text: '墨分五色而同归于一砚，物有万殊而同归于大道。水墨仙门已为你豁然洞开！',
            sourceNote: '心念回响 · 齐物之悟',
            sealLabel: '齐物',
            effect: 'ink_dissolve',
            durationSec: 7.0,
          },
        },
        {
          label: '正因山高云淡各有其美，方值流连',
          subtext: '道心偏向「惜梦」—— 珍重眼前一山一水、一弦一音',
          trait: 'ximeng',
          replyVerse: {
            id: 'ch2_opt_ximeng',
            realm: 'inkcloud',
            text: '一弦一柱思华年，千山万壑皆知音。水墨画卷徐徐卷起，前路已有琉璃微光。',
            sourceNote: '心念回响 · 知音惜景',
            sealLabel: '知音',
            effect: 'ink_write',
            durationSec: 7.0,
          },
        },
      ],
    },
    finale: {
      realm: 'inkcloud',
      chapterNumber: '第贰回 · 毕',
      chapterTitle: '青绿闻琴 · 齐物印成',
      sealId: 'qiwu',
      sealChar: '齐物',
      artUrl: '/assets/scroll-cards/inkcloud.jpg',
      closingCouplet: ['七弦动处松风起，千里青绿入画来', '浓淡云山同一砚，天籁何须耳畔猜'],
      narrativeSummary:
        '古琴七弦在你的蝶翼下合鸣宫商角徵羽，松风穿谷，大鹏神凤自青绿云海振翅长吟。水墨涟漪之门缓缓舒展，门后折射出斑斓如梦的七宝琉璃光华……',
      nextRealm: 'crystal',
      nextButtonLabel: '展第三回 · 琉璃破幻',
    },
  },

  crystal: {
    realm: 'crystal',
    chapterLabel: '第三回',
    chapterName: '琉璃破幻 · 明心见性',
    openingNarration: '云散镜开，堕入敦煌七宝琉璃净土。万象愈是璀璨，执念愈是深重。需过镜园、静思瞻塔、莲台破执，方见本心澄明。',
    steps: [
      {
        id: 'q3_npc',
        shortTitle: '第一步 · 寻访霓裳仙子',
        objectiveText: '朝金色光柱飞向左畔莲台，听霓裳仙子讲述敦煌七宝与灯鱼传说',
        actionHint: '靠近仙子按 F 对话 · 按 E 唤引路流光',
        targetPos: new THREE.Vector3(-13, 5.5, -6),
        kind: 'character',
        targetId: 'npc_s3_apsara',
      },
      {
        id: 'q3_cinema',
        shortTitle: '第二步 · 触发七宝莲台电影',
        objectiveText: '飞入七宝琉璃塔前发光莲阵，触发实时 3D《琉璃莲台升》电影',
        actionHint: '直接飞入塔前金色光柱处即可自动入戏',
        targetPos: new THREE.Vector3(0, 9.5, -26),
        kind: 'cinema',
        targetId: 'cinema_s3_pagoda',
      },
      {
        id: 'q3_choice',
        shortTitle: '第三步 · 莲台心镜破执',
        objectiveText: '循金色光柱飞抵右侧心镜灵枢，应答明心之问以解封棱镜仙门',
        actionHint: '直接飞近右侧金柱自动开启问道抉择',
        targetPos: new THREE.Vector3(24, 12, -26),
        kind: 'choice',
        beaconIndex: 2,
      },
    ],
    meditation: {
      id: 'med_crystal',
      realm: 'crystal',
      title: '七宝莲台 · 静照幻镜',
      subtitle: '第三回观景静思台',
      shrinePos: new THREE.Vector3(0, 17, -34),
      camStartOffset: new THREE.Vector3(7, 3.0, 11),
      camEndOffset: new THREE.Vector3(16, 11, 24),
      lookTarget: new THREE.Vector3(0, 26, -58),
      lines: [
        '花非花，雾非雾，来如春梦几多时，去似朝云无觅处。',
        '七宝浮屠层层生辉，镜中映出千万个振翅之影；',
        '若心随影转，便困于七重执念；若心如明镜，万象过而不留痕。',
      ],
      sourceNote: '第三回静思录 · 化用《庄子·应帝王》与白居易',
    },
    choice: {
      id: 'choice_crystal',
      realm: 'crystal',
      chapterLabel: '第三回 · 莲台问道',
      speaker: '琉璃心镜',
      question: '「此间七宝长明、春花不谢，胜过尘世悲欢万倍。汝欲永驻琉璃幻境，抑或破镜出离、直面太极本真？」',
      options: [
        {
          label: '至人用心若镜，放下万象以见本真',
          subtext: '道心偏向「齐物」—— 应而不藏，不恋浮华幻影',
          trait: 'qiwu',
          replyVerse: {
            id: 'ch3_opt_qiwu',
            realm: 'crystal',
            text: '一念澄明，七宝同光！琉璃棱镜折射出通往混沌太极的终章星路。',
            sourceNote: '心念回响 · 明心见性',
            sealLabel: '明心',
            effect: 'crystal_refract',
            durationSec: 7.0,
          },
        },
        {
          label: '纵知是幻，亦愿铭记刹那芳华再前行',
          subtext: '道心偏向「惜梦」—— 幻梦虽短，真情可照长夜',
          trait: 'ximeng',
          replyVerse: {
            id: 'ch3_opt_ximeng',
            realm: 'crystal',
            text: '镜花虽幻，心光却真。携一瓣琉璃清辉，飞向万物归一的混沌之海吧。',
            sourceNote: '心念回响 · 刹那芳华',
            sealLabel: '清辉',
            effect: 'petal_gather',
            durationSec: 7.0,
          },
        },
      ],
    },
    finale: {
      realm: 'crystal',
      chapterNumber: '第叁回 · 毕',
      chapterTitle: '琉璃破幻 · 明心印成',
      sealId: 'mingxin',
      sealChar: '明心',
      artUrl: '/assets/scroll-cards/crystal.jpg',
      closingCouplet: ['七重宝光映花影，万镜难留自在身', '应而不藏心似水，破开幻海见玄真'],
      narrativeSummary:
        '七宝琉璃塔七层光环依次齐明，敦煌琉璃星鲲环塔游过。你没有沉溺于镜花水月，而是带着澄明本心穿过七彩棱镜之门，踏入万物归源的混沌宇宙……',
      nextRealm: 'taiji',
      nextButtonLabel: '展终章 · 混沌归真',
    },
  },

  taiji: {
    realm: 'taiji',
    chapterLabel: '第四回 · 终章',
    chapterName: '混沌归真 · 庄周物化',
    openingNarration: '万象收束，双星河悬于玄海。启先天八卦、于浑天仪前静观阴阳双鲲、直面天书圣卷后的庄周虚影，完成物化归真。',
    steps: [
      {
        id: 'q4_npc',
        shortTitle: '第一步 · 寻访漆园梦叟',
        objectiveText: '朝金色光柱飞向御道右畔莲台，与庄周本尊对话听阴阳灯鱼真谛',
        actionHint: '靠近庄周按 F 对话 · 按 E 唤引路流光',
        targetPos: new THREE.Vector3(12, 5.5, -8),
        kind: 'character',
        targetId: 'npc_s4_zhuangzi',
      },
      {
        id: 'q4_cinema',
        shortTitle: '第二步 · 触发太极双鱼电影',
        objectiveText: '飞入太极御道中央莲阵，触发终章 3D《阴阳双鱼化天地》电影',
        actionHint: '直接飞入御道金色光柱处即可自动入戏',
        targetPos: new THREE.Vector3(0, 10.5, -16),
        kind: 'cinema',
        targetId: 'cinema_s4_taiji',
      },
      {
        id: 'q4_choice',
        shortTitle: '第三步 · 天书圣卷终问',
        objectiveText: '循金色光柱飞抵右侧天书灵枢，立下庄周物化之终极一答',
        actionHint: '直接飞近右侧金柱自动开启终极抉择',
        targetPos: new THREE.Vector3(22, 13, -24),
        kind: 'choice',
        beaconIndex: 2,
      },
    ],
    meditation: {
      id: 'med_taiji',
      realm: 'taiji',
      title: '太极玄台 · 静观物化',
      subtitle: '终章观景静思台',
      shrinePos: new THREE.Vector3(0, 14, -18),
      camStartOffset: new THREE.Vector3(0, 4.5, 13),
      camEndOffset: new THREE.Vector3(0, 14.5, 30),
      lookTarget: new THREE.Vector3(0, 27, -50),
      lines: [
        '天地与我并生，而万物与我为一。',
        '双旋星河在穹顶流转，鎏阳金鹏与玄阴星鲲交错巡天；',
        '原来星海、青绿、琉璃、太极四境，从来不在身外，全在方寸一梦之中。',
      ],
      sourceNote: '终章静思录 · 《庄子·齐物论》',
    },
    choice: {
      id: 'choice_taiji',
      realm: 'taiji',
      chapterLabel: '终章 · 漆园相望',
      speaker: '庄周虚影',
      question: '「长卷将尽，残灯欲明。不知周之梦为胡蝶与，胡蝶之梦为周与？汝今悟得何解？」',
      options: [
        {
          label: '周与胡蝶，必有分而终归一——此之谓物化',
          subtext: '证「万物齐一」终极大道',
          trait: 'qiwu',
          replyVerse: {
            id: 'ch4_opt_qiwu',
            realm: 'taiji',
            text: '大觉而后知此其大梦也！天书圣卷已开，请穿门见证物化归真。',
            sourceNote: '终章回响 · 物化归真',
            sealLabel: '物化',
            effect: 'chaos_emerge',
            durationSec: 8.0,
          },
        },
        {
          label: '吾便是振翅九万里的自在仙蝶，何必问周',
          subtext: '证「逍遥独往」自在之道',
          trait: 'xiaoyao',
          replyVerse: {
            id: 'ch4_opt_xiaoyao',
            realm: 'taiji',
            text: '栩栩然胡蝶也，自喻适志与！天书圣卷已开，纵翅飞向无穷苍穹吧。',
            sourceNote: '终章回响 · 逍遥自在',
            sealLabel: '自在',
            effect: 'golden_seal',
            durationSec: 8.0,
          },
        },
        {
          label: '愿携四境星光墨韵，醒回漆园再续灯火',
          subtext: '证「惜梦长存」人间之道',
          trait: 'ximeng',
          replyVerse: {
            id: 'ch4_opt_ximeng',
            realm: 'taiji',
            text: '一梦千年，灯火如初。天书圣卷已开，请携此间山河诗意归真。',
            sourceNote: '终章回响 · 漆园灯火',
            sealLabel: '归真',
            effect: 'golden_seal',
            durationSec: 8.0,
          },
        },
      ],
    },
    finale: {
      realm: 'taiji',
      chapterNumber: '终章 · 圆满',
      chapterTitle: '混沌归真 · 物化印成',
      sealId: 'wuhua',
      sealChar: '物化',
      artUrl: '/assets/scroll-cards/taiji.jpg',
      closingCouplet: ['天地与我并生，万物与我为一', '不知周梦蝶与，抑或蝶梦周与'],
      narrativeSummary: '四境五印圆满合一，天书圣卷豁然大开。你以一羽之微，历遍星海、青绿、琉璃、太极四重天地，终在漆园灯下照见本心。',
      nextRealm: 'starsea',
      nextButtonLabel: '见证终章判词',
    },
  },
};

export interface FinalEndingSpec {
  trait: DaoTrait;
  title: string;
  sealLabel: string;
  verses: [string, string, string, string];
  epilogueNote: string;
}

export const FINAL_ENDINGS: Record<DaoTrait, FinalEndingSpec> = {
  qiwu: {
    trait: 'qiwu',
    title: '物 化 归 真 · 万 物 齐 一',
    sealLabel: '物化',
    verses: [
      '不知周之梦为胡蝶与',
      '胡蝶之梦为周与',
      '天地与我并生 · 万物与我为一',
      '周与胡蝶则必有分矣 · 此之谓物化',
    ],
    epilogueNote: '一路行来，你未执于形相、未困于彼我。星海、青绿、琉璃、太极俱化作一泓澄明心镜，你已真正证得庄周齐物大道。',
  },
  xiaoyao: {
    trait: 'xiaoyao',
    title: '扶 摇 九 万 · 逍 遥 独 往',
    sealLabel: '逍遥',
    verses: [
      '乘天地之正 · 御六气之辩',
      '独与天地精神往来',
      '栩栩然胡蝶也 · 自喻适志与',
      '游乎四海之外 · 彼且恶乎待哉',
    ],
    epilogueNote: '你不为尘网所羁，亦不为梦境所拘。鲲鹏振翼九万里，彩蝶乘风越四境，天地苍茫皆是你自在遨游之所。',
  },
  ximeng: {
    trait: 'ximeng',
    title: '漆 园 灯 火 · 惜 梦 长 存',
    sealLabel: '惜梦',
    verses: [
      '星海百灯暖 · 古琴七弦长',
      '镜花虽易散 · 心光永未央',
      '俄然觉则蘧蘧然周也',
      '回首山河诗卷 · 满袖皆清香',
    ],
    epilogueNote: '你珍视一路每一盏灯火、每一声古琴与每一瓣琉璃芳华。纵然大梦初醒，四境山河与二十九篇诗笺已化作你心头不灭的微光。',
  },
};
