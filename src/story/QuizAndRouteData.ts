import * as THREE from 'three';
import { RealmId } from '../types';

export interface ScenicQuizQuestion {
  id: string;
  realm: RealmId;
  shrineTitle: string;
  scenicContext: string;
  position: THREE.Vector3;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  hint: string;
  rewardPoem: string;
  explanation: string;
}

export interface RealmRouteSpec {
  /** Smooth 3D scenic spline connecting spawn -> landmarks -> ceremonial gate -> portal */
  windStreamPoints: THREE.Vector3[];
  /** Grounded ceremonial double palace gate that physically swings open as the butterfly approaches! */
  ceremonialGatePos: THREE.Vector3;
  ceremonialGateYaw: number;
  /** 6 musical pentatonic wind-chime rings suspended gracefully along scenic curves */
  windRingPositions: Array<{ pos: THREE.Vector3; yaw: number }>;
  /** Grounded lotus lantern piers along the scenic route that ignite in a domino wave as you fly past! */
  dominoLanterns: THREE.Vector3[];
}

export const SCHOLAR_RANKS = [
  { minScore: 0, title: '初入漆园', badge: '初梦' },
  { minScore: 2, title: '寻幽蝶客', badge: '寻幽' },
  { minScore: 4, title: '青绿画师', badge: '画师' },
  { minScore: 7, title: '瑶池词仙', badge: '词仙' },
  { minScore: 10, title: '逍遥宗师', badge: '宗师' },
];

export function getScholarRank(solvedCount: number) {
  let rank = SCHOLAR_RANKS[0];
  for (const r of SCHOLAR_RANKS) {
    if (solvedCount >= r.minScore) rank = r;
  }
  return rank;
}

/**
 * 10 Curated Scenic Poetry, Art & Classical Chinese Culture Quizzes (《飞花雅集 · 风景诗画问答》)
 * Each quiz shrine is grounded firmly along a scenic overlook in its realm and asks directly about
 * the living cultural heritage you see around you!
 */
export const SCENIC_QUIZZES: Record<RealmId, ScenicQuizQuestion[]> = {
  starsea: [
    {
      id: 'quiz_s1_1',
      realm: 'starsea',
      shrineTitle: '瑶池星象诗碑',
      scenicContext: '仰望头顶金色星轨，此境取材自南宋《苏州石刻天文图》与盛唐天宫意象。',
      position: new THREE.Vector3(-15, 0, 8),
      question: '中国古代天文学将黄道赤道附近星空划分为多少星宿，如眼前天穹流转的金色经纬？',
      options: ['十二星宿', '二十四星宿', '二十八宿', '三十六天罡'],
      correctIndex: 2,
      hint: '东青龙、西白虎、南朱雀、北玄武，每象各统七宿。',
      rewardPoem: '星垂平野阔，月涌大江流；二十八宿映瑶池，万古星河入梦来。',
      explanation: '「二十八宿」分为东方青龙、西方白虎、南方朱雀、北方玄武四象，每象七宿，共二十八宿，是中华天文星图的核心体系。',
    },
    {
      id: 'quiz_s1_2',
      realm: 'starsea',
      shrineTitle: '北冥鲲鹏诗碑',
      scenicContext: '远空不时有巨型北冥星鲲振翅掠过，化鹏直上九天。',
      position: new THREE.Vector3(16, 0, -4),
      question: '《庄子·逍遥游》中「水击三千里，抟扶摇而上者」紧接的下一句是？',
      options: ['九万里', '三千界', '千万里', '八千里'],
      correctIndex: 0,
      hint: '「九」在中华文化中代表至高之数，大鹏借旋风直冲极高苍穹。',
      rewardPoem: '大鹏一日同风起，扶摇直上九万里！',
      explanation: '出自《庄子·逍遥游》：“鹏之徙于南冥也，水击三千里，抟扶摇而上者九万里”，象征冲破局促、游于无穷的精神境界。',
    },
    {
      id: 'quiz_s1_3',
      realm: 'starsea',
      shrineTitle: '琼楼玉桥诗碑',
      scenicContext: '前方汉白玉桥连向重檐天宫琼楼，灯火映照在青金镜水之上。',
      position: new THREE.Vector3(24, 0, -44),
      question: '李白《将进酒》中「君不见黄河之水天上来」之后的经典名句，常被用来形容眼前天宫悬瀑奔流的是？',
      options: ['奔流到海不复回', '飞流直下三千尺', '疑是银河落九天', '天门中断楚江开'],
      correctIndex: 0,
      hint: '注意题干问的是《将进酒》「黄河之水天上来」紧接的下一句！',
      rewardPoem: '黄河之水天上来，奔流到海不复回；琼楼银瀑泻瑶池，一羽轻风自在飞。',
      explanation: '《将进酒》开篇“君不见黄河之水天上来，奔流到海不复回”，气势恢宏，正合天宫瑶池星瀑倾泻之境。',
    },
  ],
  inkcloud: [
    {
      id: 'quiz_s2_1',
      realm: 'inkcloud',
      shrineTitle: '千里江山画碑',
      scenicContext: '环顾四周层峦叠嶂的青绿墨峰，取材自北宋十八岁天才画家王希孟的传世长卷。',
      position: new THREE.Vector3(-16, 0, 10),
      question: '《千里江山图》之所以千年不褪色、呈现眼前这般瑰丽「青绿山水」，核心使用了哪两种天然矿物颜料？',
      options: ['朱砂与雄黄', '石青与石绿', '藤黄与胭脂', '胡粉与花青'],
      correctIndex: 1,
      hint: '分别取自蓝铜矿与孔雀石，合称“青绿”。',
      rewardPoem: '只此青绿绘江山，石青石绿千年色；一卷生宣万里峰，云烟起处蝶衣轻。',
      explanation: '王希孟《千里江山图》以蓝铜矿研制的「石青」与孔雀石研制的「石绿」层层罩染，辅以赭石与松烟墨勾皴，历经九百年依旧明艳。',
    },
    {
      id: 'quiz_s2_2',
      realm: 'inkcloud',
      shrineTitle: '伯牙古琴乐碑',
      scenicContext: '脚下古琴桥悬有七根流光琴弦，蝶翼拂过即生清越五声泛音。',
      position: new THREE.Vector3(16, 0, 8),
      question: '中国传统五声音阶除「宫、商、角、徵」之外，第五音名为？',
      options: ['变宫', '清角', '羽', '闰'],
      correctIndex: 2,
      hint: '与鸟翼蝶羽同字，音色清越空灵。',
      rewardPoem: '宫商角徵羽，五音合天籁；高山流水遇知音，一曲松风万里云。',
      explanation: '中国传统五声音阶为「宫、商、角、徵（zhǐ）、羽」，对应简谱 1、2、3、5、6，构成古琴与编钟独有的东方雅正韵律。',
    },
    {
      id: 'quiz_s2_3',
      realm: 'inkcloud',
      shrineTitle: '三远山水诗碑',
      scenicContext: '北宋山水画讲究「高远、深远、平远」三远法，营造步移景异的万里纵深。',
      position: new THREE.Vector3(-26, 0, -24),
      question: '北宋画家郭熙在《林泉高致》中提出「三远法」：自山下而仰山巅，谓之？',
      options: ['高远', '深远', '平远', '幽远'],
      correctIndex: 0,
      hint: '由低处仰望万仞绝壁，其势突兀崇高。',
      rewardPoem: '自山下而仰山巅，谓之高远；云脚留白千山阔，独与天地精神往来。',
      explanation: '郭熙《林泉高致》云：“山有三远：自山下而仰山巅，谓之高远；自山前而窥山后，谓之深远；自近山而望远山，谓之平远。”',
    },
  ],
  crystal: [
    {
      id: 'quiz_s3_1',
      realm: 'crystal',
      shrineTitle: '敦煌琉璃净土碑',
      scenicContext: '眼前七宝琉璃浮屠、八角莲池与飞天流光丝帛，灵感源于敦煌莫高窟盛唐壁画。',
      position: new THREE.Vector3(-18, 0, 10),
      question: '白居易名篇《花非花》：「花非花，雾非雾，夜半来，天明去。」紧接的千古绝唱是？',
      options: [
        '来如春梦几多时，去似朝云无觅处',
        '人生若只如初见，何事秋风悲画扇',
        '庄生晓梦迷蝴蝶，望帝春心托杜鹃',
        '此情可待成追忆，只是当时已惘然',
      ],
      correctIndex: 0,
      hint: '以“春梦”与“朝云”比喻幻境刹那芳华、无迹可寻。',
      rewardPoem: '来如春梦几多时，去似朝云无觅处；七宝琉璃照本心，万镜之中见自在。',
      explanation: '白居易《花非花》以朦胧如梦的意象道尽美之倏忽，恰如第三境“执于形者困于幻，放下万象见本心”的哲思。',
    },
    {
      id: 'quiz_s3_2',
      realm: 'crystal',
      shrineTitle: '心镜应物诗碑',
      scenicContext: '八角莲池如明镜倒映七彩浮屠，风过水动而镜心不乱。',
      position: new THREE.Vector3(18, 0, 8),
      question: '《庄子·应帝王》中形容最高境界的澄明心境：「至人之用心若镜，不将不迎」，下一句是？',
      options: ['应而不藏', '大音希声', '和光同尘', '上善若水'],
      correctIndex: 0,
      hint: '镜子如实映照万物，物去之后不留丝毫执念。',
      rewardPoem: '至人之用心若镜，不将不迎，应而不藏，故能胜物而不伤。',
      explanation: '「应而不藏」意为顺应外物显现却不执着私藏，犹如明镜照花，花来即现，花去无痕。',
    },
  ],
  taiji: [
    {
      id: 'quiz_s4_1',
      realm: 'taiji',
      shrineTitle: '先天八卦石碑',
      scenicContext: '脚下玄黑镜海镌刻着完整的先天八卦金纹，八根盘龙柱镇守八方。',
      position: new THREE.Vector3(-17, 0, 12),
      question: '《周易·系辞》云：「易有太极，是生两仪」，接下来宇宙生化的顺序是？',
      options: [
        '两仪生四象，四象生八卦',
        '两仪生五行，五行生万物',
        '两仪生三才，三才生九州',
        '两仪生六合，六合生八卦',
      ],
      correctIndex: 0,
      hint: '由二生四，由四生八（乾坤震巽坎离艮兑）。',
      rewardPoem: '易有太极，是生两仪，两仪生四象，四象生八卦；周行不殆，万物归源。',
      explanation: '《周易·系辞上》以此十六字概括宇宙由混沌太极分化阴阳、四象、八卦的生成法则，是中华传统宇宙观的基石。',
    },
    {
      id: 'quiz_s4_2',
      realm: 'taiji',
      shrineTitle: '庄周物化圣碑',
      scenicContext: '天书圣卷大开，庄周虚影隔梦相望，阴阳双鲲在双星河穹顶盘旋。',
      position: new THREE.Vector3(17, 0, 12),
      question: '《庄子·齐物论》终极寓言结尾：「周与胡蝶，则必有分矣。」紧接点明全篇哲思的最后四字是？',
      options: ['此之谓物化', '此之谓逍遥', '此之谓天籁', '此之谓坐忘'],
      correctIndex: 0,
      hint: '意为外在形体虽有庄周与蝴蝶之别，内在道体却相互化通为一。',
      rewardPoem: '不知周之梦为胡蝶与，胡蝶之梦为周与？周与胡蝶则必有分矣，此之谓物化！',
      explanation: '「此之谓物化」是《庄子·齐物论》画龙点睛之笔，象征超越主客、物我、梦醒界限的终极自由。',
    },
  ],
};

export const ALL_SCENIC_QUIZZES: ScenicQuizQuestion[] = [
  ...SCENIC_QUIZZES.starsea,
  ...SCENIC_QUIZZES.inkcloud,
  ...SCENIC_QUIZZES.crystal,
  ...SCENIC_QUIZZES.taiji,
];

/**
 * Curated Scenic Flight Routes, Motion-Reactive Opening Ceremonial Palace Gates,
 * 6 Musical Wind-Chime Rings & Grounded Domino-Igniting Lantern Piers per Realm!
 */
export const REALM_ROUTES: Record<RealmId, RealmRouteSpec> = {
  starsea: {
    windStreamPoints: [
      new THREE.Vector3(0, 9.5, 24),
      new THREE.Vector3(0, 8.2, 4),
      new THREE.Vector3(2, 9.2, -16),
      new THREE.Vector3(-16, 11.5, -24),
      new THREE.Vector3(4, 18.0, -44),
      new THREE.Vector3(12, 23.0, -60),
      new THREE.Vector3(-18, 15.0, -38),
    ],
    // Grounded double palace gate along the ceremonial entrance walkway (opens as you fly close!)
    ceremonialGatePos: new THREE.Vector3(0, -0.25, 13),
    ceremonialGateYaw: 0,
    windRingPositions: [
      { pos: new THREE.Vector3(0, 9.5, 18), yaw: 0 },
      { pos: new THREE.Vector3(1.5, 9.2, -6), yaw: 0.1 },
      { pos: new THREE.Vector3(-12, 11.0, -20), yaw: 0.7 },
      { pos: new THREE.Vector3(-12, 14.5, -36), yaw: -0.5 },
      { pos: new THREE.Vector3(6, 19.5, -48), yaw: -0.35 },
      { pos: new THREE.Vector3(-14, 15.0, -34), yaw: 0.48 },
    ],
    dominoLanterns: [
      new THREE.Vector3(-8, 0, 26),
      new THREE.Vector3(8, 0, 26),
      new THREE.Vector3(-8, 0, 18),
      new THREE.Vector3(8, 0, 18),
      new THREE.Vector3(-9, 0, 6),
      new THREE.Vector3(9, 0, 6),
      new THREE.Vector3(-11, 0, -6),
      new THREE.Vector3(11, 0, -6),
      new THREE.Vector3(-14, 0, -18),
      new THREE.Vector3(14, 0, -18),
      new THREE.Vector3(-18, 0, -28),
      new THREE.Vector3(12, 0, -38),
    ],
  },
  inkcloud: {
    windStreamPoints: [
      new THREE.Vector3(0, 11.5, 24),
      new THREE.Vector3(0, 9.8, 4),
      new THREE.Vector3(0, 10.2, -16),
      new THREE.Vector3(-18, 16.5, -36),
      new THREE.Vector3(0, 20.0, -50),
      new THREE.Vector3(18, 22.0, -54),
      new THREE.Vector3(22, 14.0, -34),
    ],
    ceremonialGatePos: new THREE.Vector3(0, -0.25, 16),
    ceremonialGateYaw: 0,
    windRingPositions: [
      { pos: new THREE.Vector3(0, 11.2, 20), yaw: 0 },
      { pos: new THREE.Vector3(0, 9.8, -6), yaw: 0 },
      { pos: new THREE.Vector3(-10, 12.5, -28), yaw: 0.55 },
      { pos: new THREE.Vector3(-18, 17.5, -44), yaw: -0.6 },
      { pos: new THREE.Vector3(4, 21.0, -52), yaw: -1.1 },
      { pos: new THREE.Vector3(20, 15.0, -38), yaw: -0.45 },
    ],
    dominoLanterns: [
      new THREE.Vector3(-9, 0, 26),
      new THREE.Vector3(9, 0, 26),
      new THREE.Vector3(-9, 0, 16),
      new THREE.Vector3(9, 0, 16),
      new THREE.Vector3(-11, 0, 4),
      new THREE.Vector3(11, 0, 4),
      new THREE.Vector3(-13, 0, -24),
      new THREE.Vector3(13, 0, -24),
      new THREE.Vector3(-18, 0, -34),
      new THREE.Vector3(18, 0, -34),
    ],
  },
  crystal: {
    windStreamPoints: [
      new THREE.Vector3(0, 11.0, 24),
      new THREE.Vector3(0, 10.5, 4),
      new THREE.Vector3(-18, 13.5, -20),
      new THREE.Vector3(0, 18.0, -34),
      new THREE.Vector3(0, 28.0, -44),
      new THREE.Vector3(20, 14.5, -26),
      new THREE.Vector3(26, 13.5, -24),
    ],
    ceremonialGatePos: new THREE.Vector3(0, -0.25, 15),
    ceremonialGateYaw: 0,
    windRingPositions: [
      { pos: new THREE.Vector3(0, 11.0, 20), yaw: 0 },
      { pos: new THREE.Vector3(-10, 12.0, -8), yaw: 0.45 },
      { pos: new THREE.Vector3(-20, 14.5, -26), yaw: -0.4 },
      { pos: new THREE.Vector3(0, 19.0, -36), yaw: 0 },
      { pos: new THREE.Vector3(12, 16.5, -36), yaw: -0.65 },
      { pos: new THREE.Vector3(22, 14.0, -26), yaw: -0.52 },
    ],
    dominoLanterns: [
      new THREE.Vector3(-9, 0, 26),
      new THREE.Vector3(9, 0, 26),
      new THREE.Vector3(-10, 0, 14),
      new THREE.Vector3(10, 0, 14),
      new THREE.Vector3(-12, 0, 0),
      new THREE.Vector3(12, 0, 0),
      new THREE.Vector3(-16, 0, -14),
      new THREE.Vector3(16, 0, -14),
      new THREE.Vector3(-18, 0, -30),
      new THREE.Vector3(18, 0, -30),
    ],
  },
  taiji: {
    windStreamPoints: [
      new THREE.Vector3(0, 12.0, 26),
      new THREE.Vector3(0, 11.2, 8),
      new THREE.Vector3(-20, 12.0, -22),
      new THREE.Vector3(0, 15.5, -20),
      new THREE.Vector3(20, 13.5, -22),
      new THREE.Vector3(0, 20.0, -68),
      new THREE.Vector3(0, 20.5, -82),
    ],
    ceremonialGatePos: new THREE.Vector3(0, -0.25, 22),
    ceremonialGateYaw: 0,
    windRingPositions: [
      { pos: new THREE.Vector3(0, 12.0, 26), yaw: 0 },
      { pos: new THREE.Vector3(0, 11.5, 10), yaw: 0 },
      { pos: new THREE.Vector3(-16, 12.0, -14), yaw: 0.6 },
      { pos: new THREE.Vector3(-22, 13.5, -34), yaw: 0.2 },
      { pos: new THREE.Vector3(22, 13.5, -34), yaw: -0.2 },
      { pos: new THREE.Vector3(0, 20.5, -72), yaw: 0 },
    ],
    dominoLanterns: [
      new THREE.Vector3(-10, 0, 30),
      new THREE.Vector3(10, 0, 30),
      new THREE.Vector3(-10, 0, 18),
      new THREE.Vector3(10, 0, 18),
      new THREE.Vector3(-12, 0, 6),
      new THREE.Vector3(12, 0, 6),
      new THREE.Vector3(-16, 0, -8),
      new THREE.Vector3(16, 0, -8),
      new THREE.Vector3(-16, 0, -64),
      new THREE.Vector3(16, 0, -64),
    ],
  },
};
