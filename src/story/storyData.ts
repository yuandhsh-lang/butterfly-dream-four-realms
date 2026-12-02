import * as THREE from 'three';
import { CulturalNodeSpec, RealmId, RealmMetadata, SealId, StoryVerse } from '../types';

export const REALM_ORDER: RealmId[] = ['starsea', 'inkcloud', 'crystal', 'taiji'];

export const SEALS_META: Record<SealId, { label: string; title: string; meaning: string }> = {
  diemeng: { label: '蝶梦', title: '序章 · 漆园入梦', meaning: '昔者庄周梦为胡蝶，栩栩然胡蝶也' },
  xiaoyao: { label: '逍遥', title: '第一境 · 太虚瑶池', meaning: '乘天地之正，而御六气之辩' },
  qiwu: { label: '齐物', title: '第二境 · 墨染青绿', meaning: '方生方死，万物齐一，听乎天籁' },
  mingxin: { label: '明心', title: '第三境 · 七宝琉璃', meaning: '破除形相，放下万象，照见本心' },
  wuhua: { label: '物化', title: '第四境 · 混沌太极', meaning: '天地与我并生，而万物与我为一' },
};

export const REALMS_META: Record<RealmId, RealmMetadata> = {
  starsea: {
    id: 'starsea',
    indexLabel: '壹',
    chapterTitle: '梦之境',
    realmName: '太虚瑶池星海',
    poeticTagline: '振翅越境，忽入星河；万斛星辰坠如雨',
    nextRealm: 'inkcloud',
    prevRealm: 'taiji',
    sealId: 'xiaoyao',
    sealChar: '逍遥',
    scrollCardUrl: '/assets/scroll-cards/starsea.jpg',
    horizonColorHex: '#182b4d',
    accentColorHex: '#d9a441',
  },
  inkcloud: {
    id: 'inkcloud',
    indexLabel: '贰',
    chapterTitle: '梦之悟',
    realmName: '墨染青绿云海',
    poeticTagline: '墨分五色，千山入画；古琴七弦动天籁',
    nextRealm: 'crystal',
    prevRealm: 'starsea',
    sealId: 'qiwu',
    sealChar: '齐物',
    scrollCardUrl: '/assets/scroll-cards/inkcloud.jpg',
    horizonColorHex: '#dfd3bc',
    accentColorHex: '#3f8a7d',
  },
  crystal: {
    id: 'crystal',
    indexLabel: '叁',
    chapterTitle: '梦之幻',
    realmName: '七宝琉璃幻境',
    poeticTagline: '琉璃七重，光华万道；花非花兮雾非雾',
    nextRealm: 'taiji',
    prevRealm: 'inkcloud',
    sealId: 'mingxin',
    sealChar: '明心',
    scrollCardUrl: '/assets/scroll-cards/crystal.jpg',
    horizonColorHex: '#322552',
    accentColorHex: '#a97ee8',
  },
  taiji: {
    id: 'taiji',
    indexLabel: '肆',
    chapterTitle: '梦之醒',
    realmName: '混沌太极归一',
    poeticTagline: '天地与我并生，万物与我为一；此之谓物化',
    nextRealm: 'starsea',
    prevRealm: 'crystal',
    sealId: 'wuhua',
    sealChar: '物化',
    scrollCardUrl: '/assets/scroll-cards/taiji.jpg',
    horizonColorHex: '#252126',
    accentColorHex: '#e5b95c',
  },
};

export const REALM_ENTRY_VERSES: Record<RealmId, StoryVerse> = {
  starsea: {
    id: 'starsea_entry',
    realm: 'starsea',
    text: '昔者庄周梦为胡蝶，振翅越境，忽入星河。万斛星辰坠如雨，银河倒悬映蝶衣。',
    sourceNote: '第一境 · 梦之境开篇',
    sealLabel: '入梦',
    effect: 'starlight_coalesce',
    durationSec: 8.0,
  },
  inkcloud: {
    id: 'inkcloud_entry',
    realm: 'inkcloud',
    text: '星河渐隐，生宣初展。墨分五色，云开万象；峰如泼墨，青绿千重入画来。',
    sourceNote: '第二境 · 梦之悟开篇',
    sealLabel: '入画',
    effect: 'ink_dissolve',
    durationSec: 8.0,
  },
  crystal: {
    id: 'crystal_entry',
    realm: 'crystal',
    text: '云散镜开，琉璃七重。花非花，雾非雾，飞天宝光映玉台，不知身在何重梦。',
    sourceNote: '第三境 · 梦之幻开篇（化用白居易）',
    sealLabel: '入幻',
    effect: 'crystal_refract',
    durationSec: 8.0,
  },
  taiji: {
    id: 'taiji_entry',
    realm: 'taiji',
    text: '万幻皆空，混沌初开。太极运转，阴阳流转，周而复始，终临归真之境。',
    sourceNote: '第四境 · 梦之醒开篇',
    sealLabel: '归真',
    effect: 'chaos_emerge',
    durationSec: 8.0,
  },
};

export const CULTURAL_NODES: Record<RealmId, CulturalNodeSpec[]> = {
  starsea: [
    {
      id: 'starsea_lantern_river',
      realm: 'starsea',
      title: '玉桥灯河 · 庄周初醒',
      position: new THREE.Vector3(0, 7.5, -18),
      triggerRadius: 14,
      toneDegree: 0,
      verse: {
        id: 's1_n1',
        realm: 'starsea',
        text: '灯河十里连天阙，一羽轻风醒玉京。俄然觉，则蘧蘧然周也？抑或蝶也？',
        sourceNote: '星海 · 汉白玉桥灯阵（引《庄子·齐物论》）',
        sealLabel: '灯河',
        effect: 'starlight_coalesce',
        durationSec: 7.5,
      },
    },
    {
      id: 'starsea_phoenix_resonance',
      realm: 'starsea',
      title: '瑶池凤鸣 · 逍遥游心',
      position: new THREE.Vector3(-22, 12, -32),
      triggerRadius: 16,
      toneDegree: 2,
      verse: {
        id: 's1_n2',
        realm: 'starsea',
        text: '北冥有鱼，化而为鹏；抟扶摇而上者九万里。蝶虽微羽，亦敢凌星河而逍遥。',
        sourceNote: '星海 · 化用《庄子·逍遥游》',
        sealLabel: '逍遥',
        effect: 'starlight_coalesce',
        durationSec: 8.0,
      },
    },
    {
      id: 'starsea_palace_stele',
      realm: 'starsea',
      title: '天宫琼楼 · 紫微问心',
      position: new THREE.Vector3(12, 22, -62),
      triggerRadius: 22,
      toneDegree: 4,
      verse: {
        id: 's1_n3',
        realm: 'starsea',
        text: '天地为炉兮，造化为工；阴阳为炭兮，万物为铜。此梦无涯，吾身何寄？',
        sourceNote: '星海 · 琼楼紫微垣（化用庄子与贾谊）',
        sealLabel: '星图',
        effect: 'golden_seal',
        durationSec: 8.0,
      },
    },
  ],
  inkcloud: [
    {
      id: 'inkcloud_guqin_bridge',
      realm: 'inkcloud',
      title: '古琴七弦 · 听乎天籁',
      position: new THREE.Vector3(0, 8.5, -16),
      triggerRadius: 15,
      toneDegree: 1,
      verse: {
        id: 's2_n1',
        realm: 'inkcloud',
        text: '女闻人籁而未闻地籁，女闻地籁而未闻天籁夫！古琴一曲，松风入耳，万壑同鸣。',
        sourceNote: '水墨 · 《庄子·齐物论》天籁之喻',
        sealLabel: '天籁',
        effect: 'ink_write',
        durationSec: 8.0,
      },
    },
    {
      id: 'inkcloud_cliff_stele',
      realm: 'inkcloud',
      title: '泼墨云崖 · 方生方死',
      position: new THREE.Vector3(-18, 17, -46),
      triggerRadius: 18,
      toneDegree: 3,
      verse: {
        id: 's2_n2',
        realm: 'inkcloud',
        text: '方生方死，方死方生；方可方不可，方不可方可。墨淡处是云，浓处是山，本无定相。',
        sourceNote: '水墨 · 《庄子·齐物论》原典',
        sealLabel: '齐物',
        effect: 'ink_dissolve',
        durationSec: 8.0,
      },
    },
    {
      id: 'inkcloud_summit_pavilion',
      realm: 'inkcloud',
      title: '青绿云海 · 蝶我相忘',
      position: new THREE.Vector3(18, 22, -56),
      triggerRadius: 20,
      toneDegree: 4,
      verse: {
        id: 's2_n3',
        realm: 'inkcloud',
        text: '相忘于江湖，不如相忘于道术。蝶即是我，我即是蝶，青绿千里尽在一念间。',
        sourceNote: '水墨 · 化用《庄子·大宗师》',
        sealLabel: '见性',
        effect: 'golden_seal',
        durationSec: 7.5,
      },
    },
  ],
  crystal: [
    {
      id: 'crystal_garden_mirror',
      realm: 'crystal',
      title: '晶园镜花 · 万我迷踪',
      position: new THREE.Vector3(-24, 13, -24),
      triggerRadius: 17,
      toneDegree: 2,
      verse: {
        id: 's3_n1',
        realm: 'crystal',
        text: '万花镜中映万我，哪一个是真吾？来如春梦几多时，去似朝云无觅处。',
        sourceNote: '琉璃 · 浮空晶园（引白居易《花非花》）',
        sealLabel: '幻镜',
        effect: 'petal_gather',
        durationSec: 8.0,
      },
    },
    {
      id: 'crystal_pagoda_ascent',
      realm: 'crystal',
      title: '七宝浮屠 · 破七重执',
      position: new THREE.Vector3(0, 24, -52),
      triggerRadius: 22,
      toneDegree: 4,
      verse: {
        id: 's3_n2',
        realm: 'crystal',
        text: '琉璃七重光万道，梦中之梦幻中幻。执于形者困于幻，逐于影者失其真。',
        sourceNote: '琉璃 · 敦煌东方净土七宝塔',
        sealLabel: '七宝',
        effect: 'crystal_refract',
        durationSec: 8.0,
      },
    },
    {
      id: 'crystal_lotus_pool',
      realm: 'crystal',
      title: '莲台心镜 · 放下万象',
      position: new THREE.Vector3(24, 12, -26),
      triggerRadius: 17,
      toneDegree: 0,
      verse: {
        id: 's3_n3',
        realm: 'crystal',
        text: '至人之用心若镜，不将不迎，应而不藏。放下万象，方见本心澄明。',
        sourceNote: '琉璃 · 《庄子·应帝王》原典',
        sealLabel: '明心',
        effect: 'golden_seal',
        durationSec: 8.0,
      },
    },
  ],
  taiji: [
    {
      id: 'taiji_bagua_pillars',
      realm: 'taiji',
      title: '先天八卦 · 周天星转',
      position: new THREE.Vector3(-22, 11, -24),
      triggerRadius: 18,
      toneDegree: 0,
      verse: {
        id: 's4_n1',
        realm: 'taiji',
        text: '乾坤震巽，坎离艮兑。易有太极，是生两仪；阴阳相抱，周行而不殆。',
        sourceNote: '太极 · 《周易·系辞》与道家宇宙观',
        sealLabel: '八卦',
        effect: 'chaos_emerge',
        durationSec: 8.0,
      },
    },
    {
      id: 'taiji_armillary_core',
      realm: 'taiji',
      title: '浑天仪心 · 万物为一',
      position: new THREE.Vector3(0, 22, -46),
      triggerRadius: 22,
      toneDegree: 3,
      verse: {
        id: 's4_n2',
        realm: 'taiji',
        text: '天地与我并生，而万物与我为一。大觉而后知此其大梦也！',
        sourceNote: '太极 · 《庄子·齐物论》最高命题',
        sealLabel: '合一',
        effect: 'golden_seal',
        durationSec: 8.5,
      },
    },
    {
      id: 'taiji_scroll_enlightenment',
      realm: 'taiji',
      title: '天书圣卷 · 庄周物化',
      position: new THREE.Vector3(22, 13, -24),
      triggerRadius: 18,
      toneDegree: 4,
      verse: {
        id: 's4_n3',
        realm: 'taiji',
        text: '不知周之梦为胡蝶与，胡蝶之梦为周与？周与胡蝶，则必有分矣。此之谓物化。',
        sourceNote: '太极 · 《庄子·齐物论》终极原典',
        sealLabel: '物化',
        effect: 'golden_seal',
        durationSec: 9.0,
      },
    },
  ],
};

/** Scenic Spatial Story Waypoints woven along each realm's exploration routes (deepening the literary arc!) */
export interface SpatialStoryWhisper {
  id: string;
  realm: RealmId;
  position: THREE.Vector3;
  radius: number;
  verse: StoryVerse;
}

export const STORY_WAYPOINTS: Record<RealmId, SpatialStoryWhisper[]> = {
  starsea: [
    {
      id: 'wp_s1_bridge_mid',
      realm: 'starsea',
      position: new THREE.Vector3(2, 6, -4),
      radius: 11,
      verse: {
        id: 'wp_s1_v1',
        realm: 'starsea',
        text: '玉桥凌碧水，莲动星辰摇。振翅一拂，星尘如雪纷扬。',
        sourceNote: '星海游记 · 玉桥',
        effect: 'starlight_coalesce',
        durationSec: 6.0,
      },
    },
    {
      id: 'wp_s1_palace_foot',
      realm: 'starsea',
      position: new THREE.Vector3(14, 14, -44),
      radius: 16,
      verse: {
        id: 'wp_s1_v2',
        realm: 'starsea',
        text: '悬瀑泻银汉，琼楼隐紫微。梦越深处，越觉万物同源。',
        sourceNote: '星海游记 · 瑶池悬瀑',
        effect: 'fade_shimmer',
        durationSec: 6.0,
      },
    },
    {
      id: 'wp_s1_high_sky',
      realm: 'starsea',
      position: new THREE.Vector3(0, 32, -32),
      radius: 18,
      verse: {
        id: 'wp_s1_v3',
        realm: 'starsea',
        text: '天之苍苍，其正色邪？其远而无所至极邪？',
        sourceNote: '《庄子·逍遥游》原典',
        sealLabel: '苍穹',
        effect: 'starlight_coalesce',
        durationSec: 6.5,
      },
    },
  ],
  inkcloud: [
    {
      id: 'wp_s2_canyon_left',
      realm: 'inkcloud',
      position: new THREE.Vector3(-28, 12, -32),
      radius: 16,
      verse: {
        id: 'wp_s2_v1',
        realm: 'inkcloud',
        text: '远山如黛近如墨，云脚生白松风寒。一笔皴擦出千嶂，半卷留白藏乾坤。',
        sourceNote: '水墨游记 · 千里江山',
        effect: 'ink_write',
        durationSec: 6.5,
      },
    },
    {
      id: 'wp_s2_waterfall',
      realm: 'inkcloud',
      position: new THREE.Vector3(0, 18, -50),
      radius: 18,
      verse: {
        id: 'wp_s2_v2',
        realm: 'inkcloud',
        text: '大音希声，大象无形。飞瀑落云海，不辨水声抑琴声。',
        sourceNote: '水墨游记 · 化用《道德经》',
        sealLabel: '希声',
        effect: 'ink_dissolve',
        durationSec: 6.5,
      },
    },
    {
      id: 'wp_s2_right_cliff',
      realm: 'inkcloud',
      position: new THREE.Vector3(28, 14, -18),
      radius: 16,
      verse: {
        id: 'wp_s2_v3',
        realm: 'inkcloud',
        text: '独与天地精神往来，而不敖倪于万物。',
        sourceNote: '《庄子·天下》原典',
        sealLabel: '独往',
        effect: 'ink_write',
        durationSec: 6.5,
      },
    },
  ],
  crystal: [
    {
      id: 'wp_s3_pool_center',
      realm: 'crystal',
      position: new THREE.Vector3(0, 7, -14),
      radius: 12,
      verse: {
        id: 'wp_s3_v1',
        realm: 'crystal',
        text: '八角莲池映七彩，微风吹皱一池琉璃梦。',
        sourceNote: '琉璃游记 · 莲池镜面',
        effect: 'crystal_refract',
        durationSec: 6.0,
      },
    },
    {
      id: 'wp_s3_pagoda_mid',
      realm: 'crystal',
      position: new THREE.Vector3(0, 38, -56),
      radius: 20,
      verse: {
        id: 'wp_s3_v2',
        realm: 'crystal',
        text: '飞天丝帛绕宝塔，七色琉璃照大千。色即是空，幻亦是真。',
        sourceNote: '琉璃游记 · 敦煌净土',
        sealLabel: '飞天',
        effect: 'crystal_refract',
        durationSec: 6.5,
      },
    },
    {
      id: 'wp_s3_garden_high',
      realm: 'crystal',
      position: new THREE.Vector3(-34, 18, -46),
      radius: 18,
      verse: {
        id: 'wp_s3_v3',
        realm: 'crystal',
        text: '人生天地之间，若白驹之过隙，忽然而已。',
        sourceNote: '《庄子·知北游》原典',
        sealLabel: '过隙',
        effect: 'petal_gather',
        durationSec: 6.5,
      },
    },
  ],
  taiji: [
    {
      id: 'wp_s4_causeway',
      realm: 'taiji',
      position: new THREE.Vector3(0, 7, 2),
      radius: 12,
      verse: {
        id: 'wp_s4_v1',
        realm: 'taiji',
        text: '双星河悬于玄海，黑白鲤游于太极。一念起，万象生。',
        sourceNote: '太极游记 · 镜海长道',
        effect: 'chaos_emerge',
        durationSec: 6.0,
      },
    },
    {
      id: 'wp_s4_orbit_high',
      realm: 'taiji',
      position: new THREE.Vector3(0, 42, -46),
      radius: 20,
      verse: {
        id: 'wp_s4_v2',
        realm: 'taiji',
        text: '万物一府，死生同状。乘云气，御飞龙，而游乎四海之外。',
        sourceNote: '《庄子·天地 / 逍遥游》原典',
        sealLabel: '御风',
        effect: 'chaos_emerge',
        durationSec: 7.0,
      },
    },
    {
      id: 'wp_s4_scroll_front',
      realm: 'taiji',
      position: new THREE.Vector3(0, 16, -70),
      radius: 18,
      verse: {
        id: 'wp_s4_v3',
        realm: 'taiji',
        text: '天书长卷徐徐展，漆园故人正相望。梦耶？醒耶？一笑皆成逍遥。',
        sourceNote: '太极游记 · 终章前奏',
        sealLabel: '相望',
        effect: 'golden_seal',
        durationSec: 7.0,
      },
    },
  ],
};

export const GATE_APPROACH_VERSES: Record<RealmId, StoryVerse> = {
  starsea: {
    id: 'gate_starsea',
    realm: 'starsea',
    text: '墨色云海之中，似有古琴钟磬之声……长按 Shift 振翅共鸣，启星环仙门。',
    sourceNote: '仙门指引',
    effect: 'fade_shimmer',
    durationSec: 5.5,
  },
  inkcloud: {
    id: 'gate_inkcloud',
    realm: 'inkcloud',
    text: '琉璃光中，幻影如花。长按 Shift 振翅共鸣，开水墨涟漪之门。',
    sourceNote: '仙门指引',
    effect: 'fade_shimmer',
    durationSec: 5.5,
  },
  crystal: {
    id: 'gate_crystal',
    realm: 'crystal',
    text: '混沌初开，太极在望。长按 Shift 振翅共鸣，折七彩棱镜之门。',
    sourceNote: '仙门指引',
    effect: 'fade_shimmer',
    durationSec: 5.5,
  },
  taiji: {
    id: 'gate_taiji',
    realm: 'taiji',
    text: '天书圣卷已开，庄周与蝶合一。长按 Shift 振翅共鸣，见证物化归真。',
    sourceNote: '终章仙门',
    effect: 'golden_seal',
    durationSec: 6.0,
  },
};

export const GUQIN_HARMONY_VERSE: StoryVerse = {
  id: 'inkcloud_guqin_harmony',
  realm: 'inkcloud',
  text: '宫商角徵羽，五音合天籁。千峰应松风，高山流水遇知音。',
  sourceNote: '隐藏奇遇 · 伯牙七弦清响',
  sealLabel: '知音',
  effect: 'golden_seal',
  durationSec: 8.0,
};

/** Master ordered anthology for the 《梦蝶诗笺》 Story Codex */
export const ALL_ANTHOLOGY_VERSES: StoryVerse[] = [
  REALM_ENTRY_VERSES.starsea,
  ...STORY_WAYPOINTS.starsea.map((w) => w.verse),
  ...CULTURAL_NODES.starsea.map((n) => n.verse),
  REALM_ENTRY_VERSES.inkcloud,
  ...STORY_WAYPOINTS.inkcloud.map((w) => w.verse),
  ...CULTURAL_NODES.inkcloud.map((n) => n.verse),
  GUQIN_HARMONY_VERSE,
  REALM_ENTRY_VERSES.crystal,
  ...STORY_WAYPOINTS.crystal.map((w) => w.verse),
  ...CULTURAL_NODES.crystal.map((n) => n.verse),
  REALM_ENTRY_VERSES.taiji,
  ...STORY_WAYPOINTS.taiji.map((w) => w.verse),
  ...CULTURAL_NODES.taiji.map((n) => n.verse),
];

export interface CulturalCodexEntry {
  realm: RealmId;
  eraTag: string;
  title: string;
  classicQuote: string;
  heritageNote: string;
  pigments: string[];
}

export const CULTURAL_CODEX: CulturalCodexEntry[] = [
  {
    realm: 'starsea',
    eraTag: '唐宋天宫 · 天文星象',
    title: '太虚瑶池与苏州石刻天文图',
    classicQuote: '「乘天地之正，而御六气之辩，以游无穷者，彼且恶乎待哉？」——《庄子·逍遥游》',
    heritageNote:
      '第一境融汇盛唐飞檐琼楼建筑规制与南宋《苏州石刻天文图》二十八宿星轨体系，以石青、霁蓝、鎏金与暖琥珀宫灯勾勒“天宫夜宴、星河倒悬”的东方宇宙空间。',
    pigments: ['石青 #0B1630', '古铜鎏金 #D9A441', '天青玉 #4CA69E', '琥珀灯火 #FFAE52'],
  },
  {
    realm: 'inkcloud',
    eraTag: '北宋院画 · 琴道天籁',
    title: '千里江山青绿山水与古琴五声',
    classicQuote: '「女闻人籁而未闻地籁，女闻地籁而未闻天籁夫！」——《庄子·齐物论》',
    heritageNote:
      '取法北宋王希孟《千里江山图》石青石绿重彩设色与范宽、郭熙“三远法”构图。中景七弦古琴桥严格依中国传统五声音阶（宫商角徵羽）定弦，飞掠桥面即可实时奏响清越泛音并升起书法音符。',
    pigments: ['生宣月白 #EAE3D2', '松烟墨 #181E22', '孔雀石绿 #2A6F68', '描金 #E6C57A'],
  },
  {
    realm: 'crystal',
    eraTag: '敦煌壁画 · 景泰蓝鎏金',
    title: '敦煌药师经变与东方琉璃净土',
    classicQuote: '「花非花，雾非雾，夜半来，天明去。」——白居易（化用）',
    heritageNote:
      '化用敦煌莫高窟药师经变画中七宝池、琉璃浮屠与飞天飘带意象，结合掐丝珐琅鎏金边饰与克制色散，呈现“执于形者困于幻，放下万象见本心”的镜花水月之境。',
    pigments: ['暮紫玄青 #1B1230', '琉璃翡翠 #45B88A', '绛紫 #A86EE8', '香槟鎏金 #E5B95C'],
  },
  {
    realm: 'taiji',
    eraTag: '周易宇宙 · 齐物物化',
    title: '先天八卦浑天仪与庄周梦蝶终章',
    classicQuote: '「天地与我并生，而万物与我为一……此之谓物化。」——《庄子·齐物论》',
    heritageNote:
      '以汉宋浑天仪与《周易》先天八卦方位构建径向礼制圣坛，八根盘龙玉柱对应乾坤震巽坎离艮兑，天穹双旋星河与玄黑八卦镜海合璧，终在天书圣卷前迎来庄周与蝶合一之境。',
    pigments: ['玄黑宇宙 #060812', '羊脂白玉 #F4EFE6', '古铜鎏金 #E5B95C', '朱砂印泥 #B83B2A'],
  },
];
