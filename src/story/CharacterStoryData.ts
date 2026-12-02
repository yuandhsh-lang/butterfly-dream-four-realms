import * as THREE from 'three';
import { RealmId, StoryVerse } from '../types';

export type CharacterArchetype = 'lantern_child' | 'guqin_immortal' | 'apsara_dancer' | 'zhuangzi_sage';

export interface CharacterDialogueOption {
  label: string;
  reply: string;
  rewardVerse: StoryVerse;
}

export interface RealmCharacterSpec {
  id: string;
  realm: RealmId;
  archetype: CharacterArchetype;
  name: string;
  title: string;
  sealChar: string;
  /** World anchor on water surface (y = 0) — firmly grounded on sculpted lotus terrace! */
  position: THREE.Vector3;
  accentHex: string;
  secondaryHex: string;
  /** Multi-paragraph lore & lantern-fish folklore told by this character */
  storyParagraphs: string[];
  /** Folklore note specifically explaining the realm's Lantern-Bearing Koi Parade (`打着灯笼的鱼群`) */
  lanternFishLore: string;
  options: [CharacterDialogueOption, CharacterDialogueOption];
}

export const REALM_CHARACTERS: Record<RealmId, RealmCharacterSpec> = {
  starsea: {
    id: 'npc_s1_lantern_child',
    realm: 'starsea',
    archetype: 'lantern_child',
    name: '萤灯仙童',
    title: '瑶池提灯摆渡人',
    sealChar: '灯童',
    position: new THREE.Vector3(-12, 0, -4),
    accentHex: '#ffd67a',
    secondaryHex: '#63e8de',
    storyParagraphs: [
      '「咦？又有一只从漆园飞来的彩蝶！快瞧桥畔那一队打着灯笼游过的锦鲤——它们可不是凡鱼，而是三百年前庄先生案头落进水里的灯花所化。」',
      '「太虚星海夜长无尽，迷路的梦魂常在星河里找不着归途。于是我每晚站在白玉桥边摇响铜铃，唤出十八尾提灯鱼仙，嘴衔金丝宫灯替过路旅人照明水路。」',
    ],
    lanternFishLore: '【提灯鱼群传说】瑶池灯鱼每逢子夜便衔灯列队，领头金鲤所到之处，沉睡的星光便会在水下重新苏醒。',
    options: [
      {
        label: '「多谢灯童与提灯鱼群相照，愿随灯火共游星海」',
        reply: '萤灯仙童含笑高举手中竹挑宫灯，十八尾提灯锦鲤立刻应声环绕你的双翼盘旋起舞，万点暖金灯火星屑洒满桥畔！',
        rewardVerse: {
          id: 'npc_v_s1_a',
          realm: 'starsea',
          text: '鱼衔灯火照星津，一苇轻风渡梦人；莫道长河夜色深，金鳞处处是清晨。',
          sourceNote: '萤灯仙童 · 瑶池提灯录',
          sealLabel: '灯鱼',
          effect: 'starlight_coalesce',
          durationSec: 6.5,
        },
      },
      {
        label: '「请问灯童，那高空掠过的北冥鲲鹏也识得这些灯鱼吗？」',
        reply: '「岂止识得！」仙童仰望星穹笑道，「每当灯鱼绕桥聚成银河，北冥巨鲲就会借着灯火风势直上九万里呢！」',
        rewardVerse: {
          id: 'npc_v_s1_b',
          realm: 'starsea',
          text: '小鱼提灯照明月，大鲲振羽越星河；大小逍遥同一梦，何须世外问仙娥。',
          sourceNote: '萤灯仙童 · 北冥夜话',
          sealLabel: '逍遥',
          effect: 'ink_dissolve',
          durationSec: 6.5,
        },
      },
    ],
  },

  inkcloud: {
    id: 'npc_s2_guqin_immortal',
    realm: 'inkcloud',
    archetype: 'guqin_immortal',
    name: '伯牙清影',
    title: '青绿云海抚琴仙',
    sealChar: '琴仙',
    position: new THREE.Vector3(14, 0, -4),
    accentHex: '#7be8c6',
    secondaryHex: '#f5d27a',
    storyParagraphs: [
      '「莫惊莫惊，且停翅听我这一曲《流水》。昔年我在这青绿五峰间设下七弦玉桥，原以为山高云深、知音难觅，不料今日迎来一只懂五音的彩蝶。」',
      '「你瞧桥下那些打着青金灯笼的墨鲤了吗？它们日日听琴悟道，每逢琴音入画，便挑起暖灯在墨云间穿行，把山中每一缕湿墨都照成了《千里江山》的金边。」',
    ],
    lanternFishLore: '【墨池灯鱼传说】青绿云海的提灯墨鲤能辨宫商角徵羽，谁若奏响五音，鱼灯便化作游动的水墨金线环绕山谷。',
    options: [
      {
        label: '「琴声与青绿山水浑然一体，弟子愿闻《高山流水》余韵」',
        reply: '白衣琴仙广袖轻扬，拂过身前古琴，琴音化作清越涟漪荡开云海，提灯墨鲤齐声跃水相和！',
        rewardVerse: {
          id: 'npc_v_s2_a',
          realm: 'inkcloud',
          text: '山色空蒙琴韵长，提灯墨鲤戏苍茫；谁言此境无人听，一羽轻蝶即故乡。',
          sourceNote: '伯牙清影 · 听琴录',
          sealLabel: '知音',
          effect: 'ink_write',
          durationSec: 6.5,
        },
      },
      {
        label: '「这幅青绿画卷里，灯鱼游过之处为何墨色会泛金？」',
        reply: '「因为画师落笔时掺了泥金与真心呀。」琴仙微笑颔首，「灯火照见的是画，更是观画人的心境。」',
        rewardVerse: {
          id: 'npc_v_s2_b',
          realm: 'inkcloud',
          text: '石青石绿染千岩，鱼灯一点破云岚；漫道丹青皆静物，风来万象自翩跹。',
          sourceNote: '伯牙清影 · 丹青话',
          sealLabel: '青绿',
          effect: 'petal_gather',
          durationSec: 6.5,
        },
      },
    ],
  },

  crystal: {
    id: 'npc_s3_apsara',
    realm: 'crystal',
    archetype: 'apsara_dancer',
    name: '霓裳仙子',
    title: '敦煌七宝飞天乐伎',
    sealChar: '霓裳',
    position: new THREE.Vector3(-13, 0, -6),
    accentHex: '#e2a4ff',
    secondaryHex: '#6ef2ec',
    storyParagraphs: [
      '「善哉，乘风而来的彩蝶！这七宝琉璃塔每一层都藏着盛唐敦煌壁画里的一段光阴——玛瑙、珊瑚、琥珀、砗磲，皆由千年前画工的一点虔诚凝成。」',
      '「你看塔影镜池中那群提着琉璃宫灯的紫金鲤鱼，它们是壁画里飞落水中的莲灯使者，日夜巡游宝塔与浮空晶园，替每一朵将谢的花瓣留住微光。」',
    ],
    lanternFishLore: '【琉璃灯鱼传说】七宝池中的提灯鱼身披紫晶霓光，灯影照在镜面上会折射出七彩宝相花晕。',
    options: [
      {
        label: '「敢问仙子，七宝幻境如此繁华，莫非皆是梦幻泡影？」',
        reply: '霓裳仙子轻拨琵琶，飘带化作漫天星瓣：「真作假时假亦真，只要心镜澄明，幻境也能照见本心！」',
        rewardVerse: {
          id: 'npc_v_s3_a',
          realm: 'crystal',
          text: '霓裳一舞散天花，鱼提琉璃照塔纱；莫问镜中真与幻，明心处处是莲华。',
          sourceNote: '霓裳仙子 · 莫高乐章',
          sealLabel: '明心',
          effect: 'crystal_refract',
          durationSec: 6.5,
        },
      },
      {
        label: '「提灯鱼群与飞天飘带共舞，当真如梦似幻！」',
        reply: '仙子展颜一笑，挥袖召来整队提灯紫金鱼围绕你的彩翼盘旋，宝塔七层同时泛起温润虹光。',
        rewardVerse: {
          id: 'npc_v_s3_b',
          realm: 'crystal',
          text: '七宝流光映玉阶，灯鱼结队踏云来；长安旧梦千年在，一曲琵琶万象开。',
          sourceNote: '霓裳仙子 · 琉璃赋',
          sealLabel: '飞天',
          effect: 'starlight_coalesce',
          durationSec: 6.5,
        },
      },
    ],
  },

  taiji: {
    id: 'npc_s4_zhuangzi',
    realm: 'taiji',
    archetype: 'zhuangzi_sage',
    name: '漆园梦叟 · 庄周',
    title: '太极归一引梦先贤',
    sealChar: '庄周',
    position: new THREE.Vector3(12, 0, -8),
    accentHex: '#fae096',
    secondaryHex: '#7eb8ff',
    storyParagraphs: [
      '「哈哈，你终于飞到这里了！从星海桥畔的提灯鱼童，到青绿琴桥的白衣琴仙、琉璃塔下的霓裳乐伎——一路上所有打着灯笼为你引路的鱼群，其实都是你我共做的一场大梦。」',
      '「你看这太极镜海里的一金一玄双色灯鱼：阳鱼衔日灯，阴鱼提月灯，一明一暗彼此相追，恰如醒与梦、周与蝶。既有相分，又终归一。」',
    ],
    lanternFishLore: '【阴阳灯鱼传说】太极镜海中的金阳与玄阴提灯双鱼永不相离，环绕浑天仪昼夜巡游，象征万物齐一。',
    options: [
      {
        label: '「先生，若万物皆梦，那我一路所见风景与知音可曾真实？」',
        reply: '庄周大笑拂卷：「大梦之中，风声是真的，灯火是真的，你心头的欢喜更是真的——此之谓物化！」',
        rewardVerse: {
          id: 'npc_v_s4_a',
          realm: 'taiji',
          text: '一灯分作阴阳鱼，一梦化开四境居；莫问庄周还是蝶，清风明月本无拘。',
          sourceNote: '漆园梦叟 · 物化赠言',
          sealLabel: '物化',
          effect: 'chaos_emerge',
          durationSec: 7.0,
        },
      },
      {
        label: '「愿携四境灯鱼微光，乘风飞越天书仙门，以游无穷！」',
        reply: '庄周含笑拱手，身侧阴阳提灯鱼群腾空化作太极金弧：「善！去吧，天地正阔，逍遥无疆！」',
        rewardVerse: {
          id: 'npc_v_s4_b',
          realm: 'taiji',
          text: '乘天地之正气，御六气之无穷；提灯鱼伴彩蝶飞，万里山河一梦同。',
          sourceNote: '漆园梦叟 · 逍遥寄语',
          sealLabel: '归一',
          effect: 'golden_seal',
          durationSec: 7.0,
        },
      },
    ],
  },
};

export const ALL_REALM_CHARACTERS: RealmCharacterSpec[] = [
  REALM_CHARACTERS.starsea,
  REALM_CHARACTERS.inkcloud,
  REALM_CHARACTERS.crystal,
  REALM_CHARACTERS.taiji,
];
