/* 바나나런 2.0 — 게임 내용 데이터(난이도·챕터·적·보스·강화·캐릭터). 숫자 조정은 여기서만 한다. */
'use strict';
(function (g) {
  const BR = g.BR = g.BR || {};
  BR.VERSION = '3.0.0';

  BR.W = 720;                 // 논리 화면 폭(높이는 기기 비율에 따라 1080~1640)
  BR.RUN = 330;               // 땅이 흐르는 속도(px/s)

  BR.MODES = {
    easy: { hp: .8, bullet: .82, rate: .78, score: .8, lives: 4 },
    normal: { hp: 1, bullet: 1, rate: 1, score: 1, lives: 3 },
    hard: { hp: 1.38, bullet: 1.2, rate: 1.38, score: 2, lives: 3, extra: 1 }   // extra: 보스 공격 횟수·탄 수, 눈덩이, 화면의 총알 수가 늘어난다
  };

  /* 챕터: 웨이브 len초 → 보스. night는 화면을 밤으로 물들인다. */
  BR.CHAPTERS = [
    { id: 'winter', bg: 'winter', len: 40, boss: 'king', bossHp: 620, music: 'jingle', amb: 'wind', step: 'snow', fall: 'snow' },
    { id: 'spring', bg: 'spring', len: 44, boss: 'spring', bossHp: 1150, music: 'deck', amb: 'birds', step: 'grass', fall: 'petal' },
    { id: 'summer', bg: 'summer', len: 44, boss: 'summer', bossHp: 1900, music: 'wish', amb: 'waves', step: 'wood', fall: 'spark' },
    { id: 'autumn', bg: 'autumn', len: 46, boss: 'autumn', bossHp: 2900, music: 'rest', amb: 'leaves', step: 'leaf', fall: 'leaf' },
    { id: 'night', bg: 'winter', len: 48, boss: 'kingrage', bossHp: 5200, music: 'carol', amb: 'night', step: 'snow', fall: 'snow', night: true }
  ];

  /* 적 행동 5종 × 계절 그림 */
  BR.MOB_ART = {
    winter: { sweep: 'enemy_crow', dive: 'enemy_bat', cross: 'enemy_owl', slide: 'enemy_penguin', turret: 'enemy_snowman' },
    spring: { sweep: 'enemy_spring_sweep', dive: 'enemy_spring_dive', cross: 'enemy_spring_cross', slide: 'enemy_spring_slide', turret: 'enemy_spring_turret' },
    summer: { sweep: 'enemy_summer_sweep', dive: 'enemy_summer_dive', cross: 'enemy_summer_cross', slide: 'enemy_summer_slide', turret: 'enemy_summer_turret' },
    autumn: { sweep: 'enemy_autumn_sweep', dive: 'enemy_autumn_dive', cross: 'enemy_autumn_cross', slide: 'enemy_autumn_slide', turret: 'enemy_autumn_turret' }
  };
  BR.MOB_ART.night = BR.MOB_ART.winter;
  BR.MOBS = {
    sweep: { hp: 26, r: 40, size: 118, score: 60 },
    dive: { hp: 22, r: 38, size: 112, score: 80 },
    cross: { hp: 34, r: 42, size: 122, score: 90 },
    slide: { hp: 40, r: 42, size: 122, score: 90 },
    turret: { hp: 72, r: 48, size: 138, score: 150 }
  };
  BR.TREE_ART = { winter: 'tree_danger', spring: 'obs_tree_spring', summer: 'obs_tree_summer', autumn: 'obs_tree_autumn', night: 'tree_danger' };

  BR.BOSSES = {
    king: { art: 'boss_snowman_king', size: 330, r: 118, col: '#8fd4ff', moves: ['fan', 'roll', 'aimed'] },
    spring: { art: 'boss_spring', size: 340, r: 108, col: '#ff8fc8', moves: ['spiral', 'fan', 'ring', 'summon'] },
    summer: { art: 'boss_summer', size: 350, r: 118, col: '#ff7a5c', moves: ['wall', 'aimed', 'fan', 'charge'] },
    autumn: { art: 'boss_autumn', size: 340, r: 114, col: '#ffa53d', moves: ['ring', 'aimed', 'summon', 'spiral'] },
    kingrage: { art: 'boss_snowman_king', size: 390, r: 138, col: '#b9a2ff', moves: ['fan', 'roll', 'spiral', 'wall', 'ring', 'summon'] }
  };

  /* 강화 카드: max 단계까지. w = 나올 확률 비중 */
  BR.UPS = {
    multi: { max: 3, w: 8, icon: 'multi' }, rate: { max: 5, w: 10, icon: 'rate' }, dmg: { max: 5, w: 10, icon: 'dmg' },
    pierce: { max: 2, w: 6, icon: 'pierce' }, homing: { max: 2, w: 6, icon: 'homing' }, buddy: { max: 3, w: 8, icon: 'buddy' },
    bell: { max: 3, w: 8, icon: 'bell' }, dash: { max: 3, w: 6, icon: 'dash' }, magnet: { max: 2, w: 5, icon: 'magnet' },
    guard: { max: 2, w: 6, icon: 'guard' }, fever: { max: 2, w: 5, icon: 'fever' }, heart: { max: 99, w: 5, icon: 'heart' },
    purse: { max: 999, w: 0, icon: 'purse' }   // 다른 카드가 모자랄 때만 채워 넣는다
  };

  BR.EVO_NEED = { a: 3, b: 2 };
  /* 합체 강화: a 3단계 + b 2단계면 황금 카드로 반드시 나온다 */
  BR.EVOS = {
    blizzard: { a: 'rate', b: 'multi' }, comet: { a: 'dmg', b: 'pierce' }, choir: { a: 'buddy', b: 'homing' },
    cathedral: { a: 'bell', b: 'guard' }, meteor: { a: 'dash', b: 'fever' }
  };
  BR.TUNE = { hp: [1.05, 2.5, 4.8, 8.6, 13.5], boss: [1.4, 2.5, 3.9, 5.8, 6.8], spd: 240, spdUp: 31, cap: 8, fire: .21, wave: .37 };   // 챕터별 난이도(봇으로 맞춤)
  BR.XP = { base: 14, add: 11 };                    // n번째 레벨 업에 필요한 경험치 = base + add * n
  BR.LUCKY = { odds: [[5, .04], [3, .18], [1, 1]], pity: 5, coin: 5 };   // 결과 수, 누적 확률 / 1개가 pity번 이어지면 3개 이상
  BR.STREAKS = [[4, 120], [7, 300], [11, 700], [16, 1500]];               // 연속 처치 수, 보너스 점수

  /* 오늘의 도전 규칙: 날짜로 하나가 정해진다 */
  BR.DAILY = [
    { id: 'gold', gold: 3 }, { id: 'swarm', rate: 1.45, hp: .7 }, { id: 'glass', lives: 1, dmg: 1.8 },
    { id: 'evolve', xp: 1.7 }, { id: 'fever', fever: 1.9 }, { id: 'giant', hp: 1.5, score: 1.5 }, { id: 'fast', bullet: 1.2, score: 1.6 }
  ];
  BR.dailySeed = day => { let h = 2166136261; for (const c of 'banana' + day) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
  BR.dailyMod = day => BR.DAILY[BR.dailySeed(day) % BR.DAILY.length];
  BR.rng = seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  /* 캐릭터: cost 코인으로 해금. legacy = 1.x에서 해금되던 누적 코인 */
  BR.CHARS = [
    { id: 'santa', art: 'player_santa', cost: 0, legacy: 0, shots: 1, gap: .30, dmg: 10, homing: 0, pierce: 0, shield: 1, dash: 2.4, coin: 1, fever: 'gift', shot: '#ff6b6b' },
    { id: 'rudolph', art: 'player_rudolph', cost: 500, legacy: 80, shots: 1, gap: .28, dmg: 8, homing: 1, pierce: 0, shield: 0, dash: 1.7, coin: 1, fever: 'rush', shot: '#ff9a3d' },
    { id: 'mint', art: 'player_mint', cost: 1500, legacy: 200, shots: 2, gap: .36, dmg: 9, homing: 0, pierce: 0, shield: 0, dash: 2.4, coin: 1, fever: 'freeze', shot: '#3fe0c5' },
    { id: 'gold', art: 'player_gold', cost: 3500, legacy: 400, shots: 1, gap: .30, dmg: 12, homing: 0, pierce: 1, shield: 0, dash: 2.4, coin: 1.5, fever: 'midas', shot: '#ffd23d' }
  ];

  /* 산타 공방: 코인으로 사는 영구 강화 */
  BR.SHOP = {
    power: { max: 5, cost: [150, 350, 700, 1200, 2000], step: .06 },
    life: { max: 2, cost: [800, 2500], step: 1 },
    magnet: { max: 4, cost: [120, 300, 600, 1000], step: .2 },
    luck: { max: 5, cost: [150, 350, 700, 1200, 2000], step: .1 }
  };
  BR.REVIVE_COST = 60;

  /* 출석 달력 7칸(코인) */
  BR.CALENDAR = [30, 40, 50, 60, 80, 100, 200];

  BR.MISSIONS = [
    { k: 'kill', base: 30, add: 15 }, { k: 'near', base: 20, add: 8 }, { k: 'coin', base: 60, add: 25 },
    { k: 'tree', base: 1, add: 1 }, { k: 'boss', base: 1, add: 1 }, { k: 'dash', base: 15, add: 6 }, { k: 'combo', base: 25, add: 8, peak: true }
  ];

  BR.ACH = [
    { id: 'first', k: 'runs', n: 1, pay: 20 }, { id: 'run10', k: 'runs', n: 10, pay: 40 }, { id: 'run50', k: 'runs', n: 50, pay: 120 },
    { id: 'boss1', k: 'bosses', n: 1, pay: 30 }, { id: 'boss20', k: 'bosses', n: 20, pay: 150 },
    { id: 'kill100', k: 'kills', n: 100, pay: 30 }, { id: 'kill1000', k: 'kills', n: 1000, pay: 150 },
    { id: 'coin1000', k: 'coinTotal', n: 1000, pay: 60 }, { id: 'coin5000', k: 'coinTotal', n: 5000, pay: 200 },
    { id: 'tree5', k: 'trees', n: 5, pay: 50 }, { id: 'clear', k: 'clears', n: 1, pay: 200 }, { id: 'hard', k: 'hardClears', n: 1, pay: 400 }
  ];

  /* 정(情): 캐릭터마다 따로 쌓이고 줄지 않는다. need[n] = n+1단계에 필요한 누적 값 */
  BR.BOND = {
    need: [0, 20, 60, 120, 200, 310, 450, 630, 850, 1120], perSec: .1, boss: 5, win: 20, day: 10,
    gifts: { 2: { trail: 'star' }, 3: { pet: 'orn' }, 4: { trail: 'heart' }, 5: { story: 1 }, 6: { pet: 'star' }, 7: { trail: 'candy' }, 8: { story: 2 }, 9: { pet: 'gift' }, 10: { trail: 'rainbow', story: 3 } }
  };
  BR.bondLv = xp => { let l = 1; while (l < 10 && xp >= BR.BOND.need[l]) l++; return l; };
  BR.bondAt = (kind, id) => +Object.keys(BR.BOND.gifts).find(l => BR.BOND.gifts[l][kind] === id);

  BR.GRADES = [[120000, 'S'], [70000, 'A'], [30000, 'B'], [10000, 'C'], [0, 'D']];
  BR.gradeOf = s => BR.GRADES.find(x => s >= x[0])[1];
  BR.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  BR.lerp = (a, b, t) => a + (b - a) * t;
  BR.fmtTime = s => { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
})(typeof window !== 'undefined' ? window : globalThis);
