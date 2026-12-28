/* 바나나런 2.0 — 게임 내용 데이터(난이도·챕터·적·보스·강화·캐릭터). 숫자 조정은 여기서만 한다. */
'use strict';
(function (g) {
  const BR = g.BR = g.BR || {};
  BR.VERSION = '3.8.0';

  BR.W = 720;                 // 논리 화면 폭(높이는 기기 비율에 따라 1080~1640)
  BR.RUN = 330;               // 땅이 흐르는 속도(px/s)

  BR.DIFFS = ['easy', 'normal', 'hard'];   // 앞 난이도를 클리어해야 다음이 열린다(save.clearLv)
  BR.MODES = {
    easy: { hp: .62, bullet: .74, rate: .66, score: .8, lives: 3 },
    normal: { hp: 1, bullet: 1, rate: 1, score: 1, lives: 3 },
    hard: { hp: 1.38, bullet: 1.2, rate: 1.38, score: 2, lives: 3, extra: 1 }   // extra: 보스 공격 횟수·탄 수, 눈덩이, 화면의 총알 수가 늘어난다
  };   // 하트(목숨)는 난이도와 무관하게 고정, 공방 강화로만 늘어난다

  /* 배경음악 출처(CC BY 4.0: 설정 > 소리 출처에 반드시 보여야 한다) */
  BR.BGM_CREDITS = [['Jingle Bells', 'jingle', 'ch_winter'], ['Deck the Halls B', 'deck', 'ch_spring'], ['We Wish you a Merry Christmas', 'wish', 'ch_summer'], ['Up on a Housetop', 'rest', 'ch_autumn'], ['Dance of the Sugar Plum Fairies', 'carol', 'ch_night'], ['Sugar Plum Dark Mix', 'boss', 'cr_boss'], ['Silent Night', 'silent', 'cr_silent']];
  /* 챕터: 웨이브 len초 → 보스. night는 화면을 밤으로 물들인다. */
  BR.CHAPTERS = [
    { id: 'winter', bg: 'winter', len: 40, boss: 'king', bossHp: 620, music: 'jingle', amb: 'wind', step: 'snow', fall: 'snow' },
    { id: 'spring', bg: 'spring', len: 44, boss: 'spring', bossHp: 1150, music: 'deck', amb: 'birds', step: 'grass', fall: 'petal' },
    { id: 'summer', bg: 'summer', len: 44, boss: 'summer', bossHp: 1900, music: 'wish', amb: 'waves', step: 'wood', fall: 'spark' },
    { id: 'autumn', bg: 'autumn', len: 46, boss: 'autumn', bossHp: 2900, music: 'rest', amb: 'leaves', step: 'leaf', fall: 'leaf' },
    { id: 'night', bg: 'winter', len: 48, boss: 'final', bossHp: 5200, music: 'carol', amb: 'night', step: 'snow', fall: 'snow', night: true }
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
    /* 최종보스: 화면 폭을 넘는 크기. 난이도마다 다르다. oy = 얼굴이 체력바 아래로 오게 그림만 내리는 값 */
    titan: { art: 'boss_titan', size: 800, oy: 180, r: 215, col: '#8fd4ff', moves: ['fan', 'beam', 'roll', 'rain', 'ring', 'summon'] },
    dragon: { art: 'boss_dragon', size: 860, oy: 105, r: 220, col: '#6fe0ff', moves: ['rain', 'claw', 'spiral', 'aimed', 'beam', 'wall', 'summon'] },
    krampus: { art: 'boss_krampus', size: 900, oy: 165, r: 225, col: '#ff4d6a', moves: ['claw', 'spiral', 'beam', 'ring', 'rain', 'wall', 'aimed', 'roll'] }
  };

  BR.FINAL = { easy: 'titan', normal: 'dragon', hard: 'krampus' };
  /* 무한 모드의 바퀴별 규칙. 챕터가 쌓이며 저절로 오르는 몫에 곱하는 값이다
     4바퀴부터는 3바퀴 숫자에 LAP_UP을 한 바퀴마다 더한다: 갑자기 뛰는 곳 없이 오르다가 결국 깰 수 없게 된다. 마지막 줄은 그때의 빛깔이다
     hp·bullet·rate = 체력·총알 속도·발사 빈도 배수, extra = 보스 공격 추가 횟수, col = 빛깔, ramp = 보스에 입힐 어두운·중간·밝은 색, keep = 남길 원래 색 비율
     ult = 필살기 게이지가 차는 배수. 보스가 단단해질수록 맞히는 횟수가 늘어 게이지가 저절로 넘치므로, 5바퀴부터 한 바퀴마다 절반으로 줄인다. 이것이 없으면 판의 90%가 무적이라 죽지도 깨지도 못한다 */
  BR.LAPS = [
    { hp: 1, bullet: 1, rate: 1, extra: 0, ult: 1 },
    { hp: 1.3, bullet: 1.15, rate: 1.3, extra: 2, ult: 1, col: '#7dff5a', keep: .22, ramp: [[8, 26, 34], [38, 158, 52], [236, 255, 150]] },
    { hp: 1.6, bullet: 1.25, rate: 1.6, extra: 3, ult: 1, col: '#ff8a2b', keep: .2, ramp: [[44, 8, 10], [226, 84, 14], [255, 236, 130]] },
    { col: '#ff2348', keep: .06, ramp: [[8, 2, 14], [122, 8, 34], [255, 120, 96]] }
  ];
  BR.LAP_UP = { hp: .3, bullet: .1, rate: .3, extra: 1 };
  BR.lapOf = lap => {
    const top = BR.LAPS.length - 1; if (lap < top) return BR.LAPS[lap];
    const o = Object.assign({}, BR.LAPS[top]), from = BR.LAPS[top - 1]; for (const k in BR.LAP_UP) o[k] = from[k] + BR.LAP_UP[k] * (lap - top + 1); o.ult = Math.pow(.5, lap - top); return o;
  };
  BR.MEGA = { t: 7, size: 2.3, r: 120 };   // 거대 변신: 지속 시간, 그림 배율, 부수는 반경
  BR.BOARDS = BR.DIFFS.concat('endless');   // 랭킹 게시판. endless는 어려움을 깨야 열린다
  /* 무한 모드는 한 바퀴마다 최종보스가 바뀐다 */
  BR.bossOf = (ch, diff) => { if (diff === 'endless') diff = BR.DIFFS[Math.floor(ch / 5) % 3]; const b = BR.CHAPTERS[ch % 5].boss; return b === 'final' ? BR.FINAL[diff] : b; };

  /* 강화 카드: max 단계까지. w = 나올 확률 비중 */
  BR.UPS = {
    multi: { max: 4, w: 8, icon: 'multi' }, rate: { max: 6, w: 10, icon: 'rate' }, dmg: { max: 7, w: 10, icon: 'dmg' },
    pierce: { max: 3, w: 6, icon: 'pierce' }, homing: { max: 3, w: 6, icon: 'homing' }, buddy: { max: 4, w: 8, icon: 'buddy' },
    bell: { max: 4, w: 8, icon: 'bell' }, pop: { max: 4, w: 6, icon: 'pop' }, magnet: { max: 3, w: 5, icon: 'magnet' },
    guard: { max: 3, w: 6, icon: 'guard' }, fever: { max: 3, w: 5, icon: 'fever' }, heart: { max: 99, w: 5, icon: 'heart' },
    purse: { max: 999, w: 0, icon: 'purse' }   // 다른 카드가 모자랄 때만 채워 넣는다
  };

  BR.EVO_NEED = { a: 3, b: 2 };
  /* 합체 강화: a 3단계 + b 2단계면 황금 카드로 반드시 나온다 */
  BR.EVOS = {
    blizzard: { a: 'rate', b: 'multi' }, comet: { a: 'dmg', b: 'pierce' }, choir: { a: 'buddy', b: 'homing' },
    cathedral: { a: 'bell', b: 'guard' }, meteor: { a: 'pop', b: 'fever' }
  };
  BR.TUNE = { hp: [1.05, 2.5, 4.8, 8.6, 13.5], boss: [1.4, 2.5, 3.9, 5.8, 6.8], spd: 240, spdUp: 31, cap: 8, fire: .21, wave: .37 };   // 챕터별 난이도(봇으로 맞춤)
  BR.XP = { base: 20, add: 17 };                    // n번째 레벨 업에 필요한 경험치 = base + add * n (선물 상자가 너무 자주 나오지 않게 늘림)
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
    { id: 'santa', art: 'player_santa', cost: 0, legacy: 0, shots: 1, gap: .30, dmg: 10, homing: 0, pierce: 0, shield: 1, ult: 1, coin: 1, fever: 'gift', shot: '#ff6b6b' },
    { id: 'rudolph', art: 'player_rudolph', cost: 2200, legacy: 80, shots: 1, gap: .28, dmg: 11, homing: 1, pierce: 0, shield: 0, ult: 1.3, coin: 1, fever: 'rush', shot: '#ff9a3d' },
    { id: 'mint', art: 'player_mint', cost: 6500, legacy: 200, shots: 2, gap: .36, dmg: 13, homing: 0, pierce: 0, shield: 0, ult: 1, coin: 1, fever: 'freeze', shot: '#3fe0c5' },
    { id: 'gold', art: 'player_gold', cost: 16000, legacy: 400, shots: 1, gap: .245, dmg: 18, homing: 0, pierce: 1, shield: 0, ult: 1, coin: 1.5, fever: 'midas', shot: '#ffd23d' }
  ];

  /* 산타 공방: 코인으로 사는 영구 강화 */
  BR.SHOP = {   // gate: 이 단계를 사려면 클리어해야 하는 난이도 수(1 쉬움, 2 보통, 3 어려움). 뒤로 갈수록 가격이 기하급수로 뛴다
    power: { max: 10, cost: [300, 650, 1300, 2800, 5850, 12250, 25750, 54050, 113450, 238300], gate: [0, 0, 0, 1, 1, 2, 2, 3, 3, 3], step: .08 },
    life: { max: 4, cost: [2000, 6000, 18000, 55000], gate: [0, 1, 2, 3], step: 1 },
    magnet: { max: 10, cost: [200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200, 102400], gate: [0, 0, 0, 1, 1, 2, 2, 3, 3, 3], step: .2 },
    luck: { max: 10, cost: [300, 650, 1300, 2800, 5850, 12250, 25750, 54050, 113450, 238300], gate: [0, 0, 0, 1, 1, 2, 2, 3, 3, 3], step: .1 },
    guard: { max: 10, cost: [500, 1100, 2300, 4950, 10700, 22950, 49400, 106200, 228300, 490800], gate: [0, 0, 0, 1, 1, 2, 2, 3, 3, 3], step: .08 },
    fever: { max: 10, cost: [550, 1200, 2550, 5450, 11750, 25250, 54300, 116800, 251100, 539900], gate: [0, 0, 0, 1, 1, 2, 2, 3, 3, 3], step: .16 }
  };
  /* 실드가 저절로 다시 생기는 데 걸리는 초. card = 판 안의 수호 별 단계, shop = 공방 단계. 공방만 올려도 생기고 카드가 더 줄인다 */
  BR.guardSec = (card, shop) => (30 - card * 7) * Math.max(.15, 1 - shop * BR.SHOP.guard.step);
  BR.CHEST = lv => 150 + Math.min(lv, 12) * 40;   // 미션 세 개를 모두 받으면 열리는 보물 상자
  BR.REVIVE_COST = 500;

  /* 출석 달력 7칸(코인) */
  BR.CALENDAR = [30, 40, 50, 60, 80, 100, 200];

  BR.MISSIONS = [
    { k: 'kill', base: 30, add: 15 }, { k: 'near', base: 20, add: 8 }, { k: 'coin', base: 60, add: 25 },
    { k: 'tree', base: 1, add: 1 }, { k: 'boss', base: 1, add: 1 }, { k: 'ult', base: 2, add: 1 }, { k: 'combo', base: 25, add: 8, peak: true }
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
