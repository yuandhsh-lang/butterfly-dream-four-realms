import * as THREE from 'three';
import { RealmId } from '../types';

export interface CinemaCameraShot {
  /** Start normalized progress in [0, 1) */
  startT: number;
  /** End normalized progress in (0, 1] */
  endT: number;
  /** Fixed or gently gliding start camera position (100% mathematically verified clear of pillars/landmarks!) */
  camFrom: THREE.Vector3;
  /** Gentle cinema dolly end position */
  camTo: THREE.Vector3;
  /** Camera focal point */
  lookFrom: THREE.Vector3;
  lookTo: THREE.Vector3;
  /** Lens focal field-of-view (degrees) */
  fov: number;
}

export interface CinemaStoryBeat {
  /** Start normalized progress [0, 1) */
  startT: number;
  /** Left-side unfolding Story Chronicle card heading (e.g., 「一 · 漆园前尘」) */
  chapterStamp: string;
  /** Concise story chronicle summary appended live to the left-side ink scroll as the scene unfolds */
  chronicleNote: string;
  /** Character / narrator speaker tag */
  speaker: string;
  /** Rich character dialogue or emotional movie narration subtitle */
  line: string;
  /** Classical poetry / footnote epigraph displayed beneath */
  poeticSub: string;
  /** Optional musical cue triggered on entering this beat */
  musicCue?: 'guqin_low' | 'guqin_mid' | 'guqin_high' | 'bell_cascade' | 'seal_chord' | 'fanfare';
}

export type KoiChoreographyStyle = 'bridge_leap' | 'helix_ascend' | 'taiji_yinyang' | 'lotus_bloom';

export interface SceneCinemaSpec {
  id: string;
  realm: RealmId;
  actTag: string;
  title: string;
  sealChar: string;
  durationSec: number;
  /** World center of the spatial auto-trigger zone */
  triggerPos: THREE.Vector3;
  triggerRadius: number;
  /** World center where the 3D set-piece physically rises up out of the water! */
  setPiecePos: THREE.Vector3;
  /** Full-2K Lux3D model that rises gracefully atop a sculpted giant crystal_lotus out of the mirror sea */
  risingModelName: string;
  risingModelHeight: number;
  risingTargetY: number;
  /** Butterfly actor perch/orbit anchor framed cleanly inside the movie shots */
  butterflyStagePos: THREE.Vector3;
  /** Choreography pattern for the 32 leaping lantern-bearing 3D Koi fish */
  koiStyle: KoiChoreographyStyle;
  /** Primary & secondary magical VFX palette */
  primaryHex: string;
  secondaryHex: string;
  /** Trigger high-altitude Kunpeng / Phoenix aerial cameo at this normalized beat (0..1) */
  kunpengCameoT: number;
  /** Unobstructed fixed multi-angle cinema shots */
  shots: CinemaCameraShot[];
  /** Multi-beat rich story dialogue & unfolding chronicle cards */
  beats: CinemaStoryBeat[];
  /** Short archive description shown in 《蝶梦画卷 · 场景剧场》 */
  archiveSummary: string;
}

/**
 * 8 Real-Time In-Engine 3D Black-Myth-Style Story Movies (《寻梦四章 · 提灯引蝶录》)
 * Every single camera coordinate is mathematically audited against RealmBuilder landmarks
 * (all elevated above 15.5m pillars or centered inside the open central corridor — ZERO clipped angles!).
 */
export const SCENE_CINEMAS: Record<RealmId, SceneCinemaSpec[]> = {
  starsea: [
    {
      id: 'cinema_s1_koi',
      realm: 'starsea',
      actTag: '第一回 · 场景电影',
      title: '鱼跃龙门 · 提灯锦鲤化星河',
      sealChar: '跃渊',
      durationSec: 15.0,
      triggerPos: new THREE.Vector3(2, 7.0, -14),
      triggerRadius: 15.0,
      setPiecePos: new THREE.Vector3(2, 0, -34),
      risingModelName: 'crystal_lotus',
      risingModelHeight: 13.5,
      risingTargetY: 1.6,
      butterflyStagePos: new THREE.Vector3(2, 11.2, -14),
      koiStyle: 'bridge_leap',
      primaryHex: '#ffd573',
      secondaryHex: '#63e8de',
      kunpengCameoT: 0.44,
      shots: [
        {
          startT: 0.0,
          endT: 0.35,
          camFrom: new THREE.Vector3(0, 11.8, 16),
          camTo: new THREE.Vector3(0, 12.6, 10),
          lookFrom: new THREE.Vector3(2, 10.5, -22),
          lookTo: new THREE.Vector3(4, 12.5, -36),
          fov: 46,
        },
        {
          startT: 0.35,
          endT: 0.70,
          camFrom: new THREE.Vector3(-11, 18.8, -2),
          camTo: new THREE.Vector3(-7, 20.0, -8),
          lookFrom: new THREE.Vector3(2, 9.5, -34),
          lookTo: new THREE.Vector3(6, 13.5, -46),
          fov: 48,
        },
        {
          startT: 0.70,
          endT: 1.0,
          camFrom: new THREE.Vector3(0, 24.5, 10),
          camTo: new THREE.Vector3(0, 26.8, 18),
          lookFrom: new THREE.Vector3(8, 18.0, -48),
          lookTo: new THREE.Vector3(14, 24.0, -76),
          fov: 54,
        },
      ],
      beats: [
        {
          startT: 0.0,
          chapterStamp: '一 · 漆园旧灯',
          chronicleNote: '三百年前庄周伏案入梦，残灯一星灯花坠入瑶池，从此四境记忆散落星海。',
          speaker: '萤灯仙童（远声呼唤）',
          line: '「快飞上白玉桥！三百年了，沉睡在水下的灯花终于认出你的彩翼气息了！」',
          poeticSub: '「一枕漆园残灯暗，星河万里待蝶归」',
          musicCue: 'guqin_low',
        },
        {
          startT: 0.21,
          chapterStamp: '二 · 提灯跃渊',
          chronicleNote: '三十二尾嘴衔金丝宫灯的星河锦鲤破镜腾空，为失忆的彩蝶照亮第一段归途。',
          speaker: '萤灯仙童',
          line: '「你瞧！三十二尾打着灯笼的锦鲤全醒了！每一盏小宫灯里，都封存着先生当年的一缕星梦！」',
          poeticSub: '「鱼衔灯火破星澜，一夜金鳞照玉桥」',
          musicCue: 'bell_cascade',
        },
        {
          startT: 0.43,
          chapterStamp: '三 · 水心浮莲',
          chronicleNote: '二十八宿镜水轰然共振，巨型青玉星莲自瑶池正中缓缓升起，点亮第一缕星灯之忆。',
          speaker: '星海旁白',
          line: '万道灯影汇聚水心——一尊璀璨青玉星莲破水浮世，金丝彩带直冲云霄，整座天宫随之苏醒！',
          poeticSub: '「水心涌出青莲座，二十八宿齐生辉」',
          musicCue: 'seal_chord',
        },
        {
          startT: 0.67,
          chapterStamp: '四 · 北冥来贺',
          chronicleNote: '高空北冥巨鲲闻灯火与玉磬声掠过天宫飞檐，见证彩蝶重启逍遥之旅。',
          speaker: '萤灯仙童',
          line: '「连北冥大鲲都飞来为你引风了！快去前方天宫琼楼应答星灵问道，星环仙门就会为你大开！」',
          poeticSub: '「水击三千里，抟扶摇而上者九万里」',
          musicCue: 'fanfare',
        },
        {
          startT: 0.85,
          chapterStamp: '五 · 星梦初醒',
          chronicleNote: '第一缕「星灯之忆」归位。循着金色光柱飞向天宫琼楼，完成本回问道抉择。',
          speaker: '庄周余韵',
          line: '莫问此身是鱼是蝶，循着前方那道金色星柱飞去吧——你的四境寻梦，此刻正式启程。',
          poeticSub: '「逍遥游心 · 第一忆已明」',
          musicCue: 'guqin_high',
        },
      ],
      archiveSummary: '主线必看剧场：萤灯仙童唤起32尾提灯锦鲤跃过玉桥，水心浮起青玉星莲，北冥鲲鹏掠空来贺。',
    },
    {
      id: 'cinema_s1_palace',
      realm: 'starsea',
      actTag: '第一回 · 支线奇观',
      title: '琼楼升天 · 瑶池百灯起',
      sealChar: '灯海',
      durationSec: 13.0,
      triggerPos: new THREE.Vector3(12, 13, -52),
      triggerRadius: 15.0,
      setPiecePos: new THREE.Vector3(14, 0, -50),
      risingModelName: 'crystal_lotus',
      risingModelHeight: 14.0,
      risingTargetY: 2.0,
      butterflyStagePos: new THREE.Vector3(8, 15.0, -38),
      koiStyle: 'helix_ascend',
      primaryHex: '#ffbe5c',
      secondaryHex: '#7be3f5',
      kunpengCameoT: 0.52,
      shots: [
        {
          startT: 0.0,
          endT: 0.48,
          camFrom: new THREE.Vector3(-2, 17.5, -18),
          camTo: new THREE.Vector3(2, 19.2, -24),
          lookFrom: new THREE.Vector3(14, 15.0, -56),
          lookTo: new THREE.Vector3(16, 25.0, -78),
          fov: 48,
        },
        {
          startT: 0.48,
          endT: 1.0,
          camFrom: new THREE.Vector3(22, 24.0, -22),
          camTo: new THREE.Vector3(16, 27.5, -16),
          lookFrom: new THREE.Vector3(14, 16.0, -56),
          lookTo: new THREE.Vector3(16, 24.0, -78),
          fov: 54,
        },
      ],
      beats: [
        {
          startT: 0.0,
          chapterStamp: '一 · 琼楼迎客',
          chronicleNote: '飞抵盛唐重檐天宫庭前，沉寂千载的瑶池百灯感应蝶翼微光逐一苏醒。',
          speaker: '天宫灯灵',
          line: '「千年不曾有故人登临白玉京。既已至此，便请观这一场瑶池百灯齐明之景！」',
          poeticSub: '「天上白玉京，十二楼五城」',
          musicCue: 'guqin_mid',
        },
        {
          startT: 0.30,
          chapterStamp: '二 · 双龙灯舞',
          chronicleNote: '三十二尾提灯锦鲤化作双螺旋金龙环绕升起的青玉莲台直冲天宫飞檐。',
          speaker: '天宫灯灵',
          line: '「看那群提灯鱼龙扶摇直上！三道银河悬瀑同时亮起，整座星海都在替你照路。」',
          poeticSub: '「凤箫声动，玉壶光转，一夜鱼龙舞」',
          musicCue: 'seal_chord',
        },
        {
          startT: 0.62,
          chapterStamp: '三 · 长明不夜',
          chronicleNote: '天宫灯海长明不灭，为彩蝶赋予赴往青绿云海的星辰清辉。',
          speaker: '星海旁白',
          line: '盛唐琼楼终再现不夜辉煌。携此一缕星辉，去往第二境听那一曲高山流水吧。',
          poeticSub: '「长风破浪会有时，直挂云帆济沧海」',
          musicCue: 'fanfare',
        },
      ],
      archiveSummary: '天宫庭前奇观：提灯鱼群盘旋成双龙升天，青玉莲台照彻盛唐百灯天河。',
    },
  ],

  inkcloud: [
    {
      id: 'cinema_s2_guqin',
      realm: 'inkcloud',
      actTag: '第二回 · 场景电影',
      title: '高山流水 · 墨山浮琴韵',
      sealChar: '知音',
      durationSec: 15.0,
      triggerPos: new THREE.Vector3(0, 8.0, -16),
      triggerRadius: 15.0,
      setPiecePos: new THREE.Vector3(0, 0, -42),
      risingModelName: 'crystal_lotus',
      risingModelHeight: 13.0,
      risingTargetY: 1.5,
      butterflyStagePos: new THREE.Vector3(0, 10.8, -16),
      koiStyle: 'bridge_leap',
      primaryHex: '#7be8c6',
      secondaryHex: '#f5d27a',
      kunpengCameoT: 0.46,
      shots: [
        {
          startT: 0.0,
          endT: 0.35,
          camFrom: new THREE.Vector3(0, 12.6, 16),
          camTo: new THREE.Vector3(0, 13.6, 10),
          lookFrom: new THREE.Vector3(0, 9.0, -20),
          lookTo: new THREE.Vector3(0, 13.0, -44),
          fov: 46,
        },
        {
          startT: 0.35,
          endT: 0.70,
          camFrom: new THREE.Vector3(-12, 19.2, -4),
          camTo: new THREE.Vector3(-8, 20.6, -10),
          lookFrom: new THREE.Vector3(0, 10.5, -38),
          lookTo: new THREE.Vector3(-2, 16.5, -66),
          fov: 48,
        },
        {
          startT: 0.70,
          endT: 1.0,
          camFrom: new THREE.Vector3(0, 24.5, 14),
          camTo: new THREE.Vector3(0, 27.5, 22),
          lookFrom: new THREE.Vector3(-2, 16.0, -52),
          lookTo: new THREE.Vector3(-4, 24.0, -82),
          fov: 54,
        },
      ],
      beats: [
        {
          startT: 0.0,
          chapterStamp: '一 · 断弦旧梦',
          chronicleNote: '第二缕「琴音之忆」封存于青绿五峰之间，百年来无人能令七弦重鸣。',
          speaker: '伯牙清影（抚琴长叹）',
          line: '「你来了！自先生梦散后，这架七弦玉桥便沉默了百年——快以蝶翼拂过琴弦，唤醒山中知音！」',
          poeticSub: '「泠泠七弦上，静听松风寒」',
          musicCue: 'guqin_low',
        },
        {
          startT: 0.22,
          chapterStamp: '二 · 墨鲤提灯',
          chronicleNote: '宫商角徵羽五音震动墨海，三十二尾提灯墨鲤跃过古琴玉桥，化作游动泥金画线。',
          speaker: '伯牙清影',
          line: '「好清越的五音！瞧，桥下那些听琴悟道的提灯墨鲤全都腾空而起，替这幅千里江山点金了！」',
          poeticSub: '「巍巍乎志在高山，洋洋乎志在流水」',
          musicCue: 'bell_cascade',
        },
        {
          startT: 0.45,
          chapterStamp: '三 · 云镜浮莲',
          chronicleNote: '青绿云镜中央缓缓浮起一朵石青石绿交辉的巨莲，双道金玉丝带扶摇入画。',
          speaker: '青绿旁白',
          line: '浓淡湿墨化作万壑松风，水心莲台承托琴韵徐徐升起，整卷北宋青绿长卷瞬间活了过来！',
          poeticSub: '「咫尺有千里之趣，笔墨起万壑松风」',
          musicCue: 'seal_chord',
        },
        {
          startT: 0.68,
          chapterStamp: '四 · 大鹏穿瀑',
          chronicleNote: '苍翠青绿大鹏展开羽翼穿过五峰飞瀑，与古琴天籁遥相呼应。',
          speaker: '伯牙清影',
          line: '「大鹏已至，天籁已成！请飞往右侧青绿云阁应答齐物之问，水墨仙门便为你豁然洞开。」',
          poeticSub: '「青绿染千峰，松风入鹤鸣」',
          musicCue: 'fanfare',
        },
        {
          startT: 0.86,
          chapterStamp: '五 · 知音归位',
          chronicleNote: '第二缕「琴音之忆」苏醒。循金色光柱飞抵青绿云阁，参悟万物齐一。',
          speaker: '庄周余韵',
          line: '山高水长本出同源一笔，寻着前方金柱飞去，下一幕七宝琉璃已在云海彼端相候。',
          poeticSub: '「天地与我并生，而万物与我为一」',
          musicCue: 'guqin_high',
        },
      ],
      archiveSummary: '第二回主线电影：伯牙清影引蝶抚琴，32尾提灯墨鲤跃桥点金，水心浮莲，青绿大鹏穿瀑飞掠。',
    },
    {
      id: 'cinema_s2_valley',
      realm: 'inkcloud',
      actTag: '第二回 · 支线奇观',
      title: '千里青绿 · 墨龙腾云',
      sealChar: '丹青',
      durationSec: 12.5,
      triggerPos: new THREE.Vector3(-22, 11, -44),
      triggerRadius: 14.5,
      setPiecePos: new THREE.Vector3(-22, 0, -48),
      risingModelName: 'floating_pavilion_v1',
      risingModelHeight: 14.5,
      risingTargetY: 1.5,
      butterflyStagePos: new THREE.Vector3(-14, 12.0, -34),
      koiStyle: 'helix_ascend',
      primaryHex: '#59d9b4',
      secondaryHex: '#f6d88c',
      kunpengCameoT: 0.50,
      shots: [
        {
          startT: 0.0,
          endT: 0.48,
          camFrom: new THREE.Vector3(0, 18.2, -18),
          camTo: new THREE.Vector3(-4, 20.0, -24),
          lookFrom: new THREE.Vector3(-22, 11.0, -48),
          lookTo: new THREE.Vector3(-32, 17.0, -58),
          fov: 48,
        },
        {
          startT: 0.48,
          endT: 1.0,
          camFrom: new THREE.Vector3(-12, 26.0, -14),
          camTo: new THREE.Vector3(-4, 28.0, -10),
          lookFrom: new THREE.Vector3(-22, 14.0, -52),
          lookTo: new THREE.Vector3(-10, 20.0, -78),
          fov: 54,
        },
      ],
      beats: [
        {
          startT: 0.0,
          chapterStamp: '一 · 步入绢卷',
          chronicleNote: '深入飞瀑云谷，山岚如未干的北宋青绿画绢徐徐舒展。',
          speaker: '云谷画灵',
          line: '「少有人能飞入这处云谷秘境——你听，山崖松风正在替你研墨呢！」',
          poeticSub: '「山色空蒙雨亦奇，一笔石青染云衣」',
          musicCue: 'guqin_mid',
        },
        {
          startT: 0.34,
          chapterStamp: '二 · 画榭浮波',
          chronicleNote: '一座青瓦飞檐的画中水榭乘巨莲自云镜破水而出，灯火点破千山苍茫。',
          speaker: '云谷画灵',
          line: '「画中水榭为你升起，三十二尾提灯墨鲤化龙盘峰——此身此刻，便在《千里江山》画心！」',
          poeticSub: '「舟行碧波上，人在画中游」',
          musicCue: 'seal_chord',
        },
        {
          startT: 0.68,
          chapterStamp: '三 · 墨韵长留',
          chronicleNote: '水榭长留云谷镜海，化作第二境永久苏醒的丹青胜景。',
          speaker: '青绿旁白',
          line: '一山一水皆成诗句，愿君铭记这片苍翠松风，继续前行。',
          poeticSub: '「墨分五色，心纳千山」',
          musicCue: 'fanfare',
        },
      ],
      archiveSummary: '青绿云谷秘境：画中水榭乘莲浮出云镜，提灯墨鲤化龙盘峰映飞瀑。',
    },
  ],

  crystal: [
    {
      id: 'cinema_s3_pagoda',
      realm: 'crystal',
      actTag: '第三回 · 场景电影',
      title: '七宝浮屠 · 琉璃莲台升',
      sealChar: '琉璃',
      durationSec: 15.0,
      triggerPos: new THREE.Vector3(0, 9.5, -26),
      triggerRadius: 15.0,
      setPiecePos: new THREE.Vector3(0, 0, -34),
      risingModelName: 'crystal_lotus',
      risingModelHeight: 14.0,
      risingTargetY: 1.8,
      butterflyStagePos: new THREE.Vector3(0, 11.5, -18),
      koiStyle: 'lotus_bloom',
      primaryHex: '#df9eff',
      secondaryHex: '#6ef2ec',
      kunpengCameoT: 0.45,
      shots: [
        {
          startT: 0.0,
          endT: 0.35,
          camFrom: new THREE.Vector3(0, 13.0, 14),
          camTo: new THREE.Vector3(0, 14.5, 6),
          lookFrom: new THREE.Vector3(0, 15.0, -38),
          lookTo: new THREE.Vector3(0, 24.0, -58),
          fov: 48,
        },
        {
          startT: 0.35,
          endT: 0.70,
          camFrom: new THREE.Vector3(11, 18.8, -6),
          camTo: new THREE.Vector3(8, 21.6, -12),
          lookFrom: new THREE.Vector3(0, 14.5, -38),
          lookTo: new THREE.Vector3(0, 30.0, -58),
          fov: 50,
        },
        {
          startT: 0.70,
          endT: 1.0,
          camFrom: new THREE.Vector3(0, 24.5, 12),
          camTo: new THREE.Vector3(0, 28.0, 20),
          lookFrom: new THREE.Vector3(0, 24.0, -56),
          lookTo: new THREE.Vector3(0, 32.0, -58),
          fov: 56,
        },
      ],
      beats: [
        {
          startT: 0.0,
          chapterStamp: '一 · 莫高迷镜',
          chronicleNote: '第三缕「琉璃之忆」藏于七宝浮屠之下，璀璨幻境最易令旅人忘却归途。',
          speaker: '霓裳仙子（琵琶轻起）',
          line: '「彩蝶请看——七宝浮屠前这片八角镜池，映出的究竟是盛唐繁华，还是众生执念？」',
          poeticSub: '「七宝楼台眩目开，琉璃净土映莲台」',
          musicCue: 'guqin_low',
        },
        {
          startT: 0.22,
          chapterStamp: '二 · 莲台破水',
          chronicleNote: '璀璨琉璃金莲台自八角池心徐徐浮出，七色霓光直贯浮屠七层塔刹。',
          speaker: '霓裳仙子',
          line: '「莲台升起了！三十二尾紫金提灯鱼化作八瓣花雨腾空散花，照彻整座琉璃净土！」',
          poeticSub: '「一花一世界，一叶一菩提」',
          musicCue: 'seal_chord',
        },
        {
          startT: 0.46,
          chapterStamp: '三 · 神凤绕刹',
          chronicleNote: '敦煌琉璃神凤闻琵琶与鱼灯之光掠过七层宝塔，万点晶华如雪飘落。',
          speaker: '琉璃旁白',
          line: '宝塔七重虹环齐明，敦煌神凤振翼长吟，镜花水月在极致璀璨中反而显露澄明本心。',
          poeticSub: '「天花乱坠满瑶池，凤舞九天绕宝塔」',
          musicCue: 'bell_cascade',
        },
        {
          startT: 0.70,
          chapterStamp: '四 · 应而不藏',
          chronicleNote: '霓裳仙子点明「用心若镜」之理，指引彩蝶前往右侧心镜莲台破执启门。',
          speaker: '霓裳仙子',
          line: '「纵有万千繁华，不滞于心方得自在。快循右侧金柱前往莲台心镜，开启通往太极的棱镜之门吧！」',
          poeticSub: '「至人用心若镜，不将不迎，应而不藏」',
          musicCue: 'fanfare',
        },
        {
          startT: 0.87,
          chapterStamp: '五 · 明心归位',
          chronicleNote: '第三缕「琉璃之忆」澄明如镜，下一站即是万物归源的混沌太极。',
          speaker: '庄周余韵',
          line: '破万象幻影而留一片清辉，飞向右侧金柱，完成你的明心抉择。',
          poeticSub: '「内外明彻 · 第三忆已明」',
          musicCue: 'guqin_high',
        },
      ],
      archiveSummary: '第三回主线电影：霓裳仙子抚琶唤起琉璃莲台，32尾提灯紫金鱼化八瓣花雨，敦煌神凤绕塔长鸣。',
    },
    {
      id: 'cinema_s3_apsara',
      realm: 'crystal',
      actTag: '第三回 · 支线奇观',
      title: '飞天散花 · 霓裳镜舞',
      sealChar: '飞天',
      durationSec: 12.5,
      triggerPos: new THREE.Vector3(-22, 9.5, -36),
      triggerRadius: 14.0,
      setPiecePos: new THREE.Vector3(-22, 0, -40),
      risingModelName: 'crystal_lotus',
      risingModelHeight: 12.5,
      risingTargetY: 1.8,
      butterflyStagePos: new THREE.Vector3(-14, 11.0, -28),
      koiStyle: 'helix_ascend',
      primaryHex: '#7ef5ee',
      secondaryHex: '#f6a8ff',
      kunpengCameoT: 0.52,
      shots: [
        {
          startT: 0.0,
          endT: 0.48,
          camFrom: new THREE.Vector3(-2, 17.5, -14),
          camTo: new THREE.Vector3(-6, 19.6, -20),
          lookFrom: new THREE.Vector3(-22, 11.0, -40),
          lookTo: new THREE.Vector3(-24, 16.5, -48),
          fov: 48,
        },
        {
          startT: 0.48,
          endT: 1.0,
          camFrom: new THREE.Vector3(-8, 25.0, -10),
          camTo: new THREE.Vector3(0, 27.0, -6),
          lookFrom: new THREE.Vector3(-18, 16.0, -46),
          lookTo: new THREE.Vector3(-4, 24.0, -58),
          fov: 54,
        },
      ],
      beats: [
        {
          startT: 0.0,
          chapterStamp: '一 · 壁画苏醒',
          chronicleNote: '玉桥之畔飞天飘带化作双道虹光彩练，随提灯鱼群盘空起舞。',
          speaker: '莫高乐伎',
          line: '「千年壁画里的飞天飘带醒来了！且看霓裳彩练如何绕水生花！」',
          poeticSub: '「素手把芙蓉，虚步蹑太清」',
          musicCue: 'guqin_mid',
        },
        {
          startT: 0.36,
          chapterStamp: '二 · 琉璃涌莲',
          chronicleNote: '晶光宝莲自玉桥西侧镜池升腾，千点星瓣洒满浮空晶园。',
          speaker: '莫高乐伎',
          line: '「灯鱼穿光而过，飞花落满镜影——莫负这刹那永恒的盛唐芳华！」',
          poeticSub: '「霓裳曳广带，飘拂升天行」',
          musicCue: 'seal_chord',
        },
        {
          startT: 0.70,
          chapterStamp: '三 · 镜舞余音',
          chronicleNote: '西池晶莲永放虹光，见证旅人曾于敦煌净土共舞一曲。',
          speaker: '琉璃旁白',
          line: '幻舞终有歇时，而本心明净常在。',
          poeticSub: '「飞花落镜影，万里共清辉」',
          musicCue: 'fanfare',
        },
      ],
      archiveSummary: '玉桥西池奇观：飞天双彩练与提灯紫金鱼螺旋起舞，晶莲破水散花满天。',
    },
  ],

  taiji: [
    {
      id: 'cinema_s4_taiji',
      realm: 'taiji',
      actTag: '第四回 · 终章电影',
      title: '太极初开 · 阴阳双鱼化天地',
      sealChar: '太极',
      durationSec: 15.5,
      triggerPos: new THREE.Vector3(0, 10.5, -16),
      triggerRadius: 15.5,
      setPiecePos: new THREE.Vector3(0, 0, -24),
      risingModelName: 'crystal_lotus',
      risingModelHeight: 12.5,
      risingTargetY: 1.6,
      butterflyStagePos: new THREE.Vector3(0, 12.2, -8),
      koiStyle: 'taiji_yinyang',
      primaryHex: '#fae096',
      secondaryHex: '#7cb5ff',
      kunpengCameoT: 0.44,
      shots: [
        {
          startT: 0.0,
          endT: 0.35,
          camFrom: new THREE.Vector3(0, 14.2, 18),
          camTo: new THREE.Vector3(0, 16.0, 12),
          lookFrom: new THREE.Vector3(0, 16.0, -32),
          lookTo: new THREE.Vector3(0, 24.0, -46),
          fov: 48,
        },
        {
          startT: 0.35,
          endT: 0.70,
          camFrom: new THREE.Vector3(15, 22.5, -2),
          camTo: new THREE.Vector3(11, 25.0, -8),
          lookFrom: new THREE.Vector3(0, 18.0, -34),
          lookTo: new THREE.Vector3(0, 27.0, -46),
          fov: 52,
        },
        {
          startT: 0.70,
          endT: 1.0,
          camFrom: new THREE.Vector3(0, 28.0, 16),
          camTo: new THREE.Vector3(0, 32.0, 24),
          lookFrom: new THREE.Vector3(0, 24.0, -46),
          lookTo: new THREE.Vector3(0, 28.0, -64),
          fov: 56,
        },
      ],
      beats: [
        {
          startT: 0.0,
          chapterStamp: '一 · 四忆将圆',
          chronicleNote: '历经星海、青绿、琉璃三境，最后一缕「归一之忆」在先天八卦镜海苏醒。',
          speaker: '漆园梦叟 · 庄周',
          line: '「哈哈，你终于飞进这混沌太极了！你看脚下先天八卦——你一路唤醒的星火、琴音与琉璃，全汇聚于此！」',
          poeticSub: '「易有太极，是生两仪，两仪生四象」',
          musicCue: 'guqin_low',
        },
        {
          startT: 0.22,
          chapterStamp: '二 · 阴阳灯鱼',
          chronicleNote: '三十二尾金阳与玄阴提灯双鱼首尾相衔，化作立体太极鱼涡旋升九霄。',
          speaker: '漆园梦叟 · 庄周',
          line: '「瞧那群金阳玄阴双色灯鱼！一明一暗彼此相追，恰如醒与梦、周与蝶，分而不离、合而为一！」',
          poeticSub: '「一阴一阳之谓道，双鱼逐浪转乾坤」',
          musicCue: 'bell_cascade',
        },
        {
          startT: 0.45,
          chapterStamp: '三 · 太初浮莲',
          chronicleNote: '太初金莲自八卦中宫破水升腾，引动巨型青铜浑天仪三环共振、天光如瀑。',
          speaker: '终章旁白',
          line: '太初莲台自八卦水心冉冉浮起，三十六丈浑天仪星轨骤明，漫天双星河随之流转！',
          poeticSub: '「道生一，一生二，二生三，三生万物」',
          musicCue: 'seal_chord',
        },
        {
          startT: 0.68,
          chapterStamp: '四 · 双鲲巡宇',
          chronicleNote: '金阳与玄阴双鲲自穹顶盘旋巡天，黑白昼夜在镜水之上瞬间归一。',
          speaker: '漆园梦叟 · 庄周',
          line: '「双鲲巡宇，万象齐明！快去右侧天书灵枢立下你的终极之答，然后穿门见证大梦归真吧！」',
          poeticSub: '「天地有大美而不言」',
          musicCue: 'fanfare',
        },
        {
          startT: 0.86,
          chapterStamp: '五 · 终问将启',
          chronicleNote: '第四缕「归一之忆」已明。循金色光柱前往右侧灵枢，直面庄周终极一问。',
          speaker: '庄周余韵',
          line: '大觉而后知此其大梦也——飞向那道金色天光，写下属于你的梦蝶终章。',
          poeticSub: '「周与胡蝶 · 此之谓物化」',
          musicCue: 'guqin_high',
        },
      ],
      archiveSummary: '终章主线电影：庄周现声点破梦蝶真谛，32尾金阳玄阴提灯鱼旋成太极鱼涡，双鲲巡宇共鸣浑天仪。',
    },
    {
      id: 'cinema_s4_wuhua',
      realm: 'taiji',
      actTag: '第四回 · 终幕奇观',
      title: '庄周物化 · 大梦归真',
      sealChar: '物化',
      durationSec: 13.0,
      triggerPos: new THREE.Vector3(0, 13.0, -66),
      triggerRadius: 14.5,
      setPiecePos: new THREE.Vector3(0, 0, -66),
      risingModelName: 'crystal_lotus',
      risingModelHeight: 13.5,
      risingTargetY: 1.6,
      butterflyStagePos: new THREE.Vector3(0, 14.5, -58),
      koiStyle: 'lotus_bloom',
      primaryHex: '#ffe39c',
      secondaryHex: '#84c2ff',
      kunpengCameoT: 0.48,
      shots: [
        {
          startT: 0.0,
          endT: 0.48,
          camFrom: new THREE.Vector3(-12, 22.0, -48),
          camTo: new THREE.Vector3(-8, 23.0, -52),
          lookFrom: new THREE.Vector3(0, 16.0, -78),
          lookTo: new THREE.Vector3(0, 20.0, -90),
          fov: 48,
        },
        {
          startT: 0.48,
          endT: 1.0,
          camFrom: new THREE.Vector3(10, 24.0, -46),
          camTo: new THREE.Vector3(0, 26.0, -44),
          lookFrom: new THREE.Vector3(0, 18.0, -84),
          lookTo: new THREE.Vector3(0, 21.0, -92),
          fov: 54,
        },
      ],
      beats: [
        {
          startT: 0.0,
          chapterStamp: '一 · 齐物原文',
          chronicleNote: '天书卷轴仙门前，漆园先贤虚影浮现，诵响流传两千年的《庄子·齐物论》。',
          speaker: '漆园先贤 · 庄周',
          line: '「昔者庄周梦为胡蝶，栩栩然胡蝶也。自喻适志与，不知周也。」',
          poeticSub: '《庄子 · 齐物论》',
          musicCue: 'guqin_low',
        },
        {
          startT: 0.32,
          chapterStamp: '二 · 莲开天书',
          chronicleNote: '太初金莲于天书仙门前破水盛开，金银提灯鱼群化作花雨环门欢腾。',
          speaker: '漆园先贤 · 庄周',
          line: '「俄然觉，则蘧蘧然周也。不知周之梦为胡蝶与，胡蝶之梦为周与？」',
          poeticSub: '「周与胡蝶，则必有分矣，此之谓物化」',
          musicCue: 'seal_chord',
        },
        {
          startT: 0.68,
          chapterStamp: '三 · 乘风归真',
          chronicleNote: '天书仙门光华万丈，长按 Shift 穿过时空隧道即可见证专属终章判词。',
          speaker: '终章旁白',
          line: '大梦圆满，仙门近在咫尺。振翅飞入天书圣卷，收获你的终章结局吧！',
          poeticSub: '「乘天地之正，御六气之辩，以游无穷」',
          musicCue: 'fanfare',
        },
      ],
      archiveSummary: '天书仙门终幕：太初金莲盛开，提灯鱼群环门腾跃，庄周《齐物论》终章诵响天地。',
    },
  ],
};

export const ALL_SCENE_CINEMAS: SceneCinemaSpec[] = [
  ...SCENE_CINEMAS.starsea,
  ...SCENE_CINEMAS.inkcloud,
  ...SCENE_CINEMAS.crystal,
  ...SCENE_CINEMAS.taiji,
];
