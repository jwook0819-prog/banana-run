/* 한국어·영어 문구 */
'use strict';
(function (g) {
  const BR = g.BR;
  const S = {
    title: ['한 판 더! 바나나런', 'One More Run! Banana Run'],
    logo1: ['한 판 더!', 'ONE MORE RUN!'], logo2: ['바나나런', 'BANANA RUN'],
    story: ['눈사람 왕이 훔쳐 간 크리스마스 선물을 되찾아라!', 'The Snowman King stole Christmas. Run and win it back!'],
    play: ['달리기 시작', 'START RUN'], chars: ['캐릭터', 'Heroes'], shop: ['산타 공방', 'Workshop'], missions: ['미션', 'Missions'],
    calendar: ['출석 달력', 'Calendar'], settings: ['설정', 'Settings'], records: ['기록', 'Records'], close: ['닫기', 'Close'],
    best: ['최고 점수', 'Best'], coins: ['코인', 'Coins'],
    ch_winter: ['눈꽃 마을', 'Snowflake Village'], ch_spring: ['벚꽃 길', 'Blossom Road'], ch_summer: ['산타의 해변', "Santa's Beach"],
    ch_autumn: ['단풍 숲', 'Maple Forest'], ch_night: ['눈사람 왕의 밤', "The King's Night"],
    chapter: ['챕터 {n}', 'CHAPTER {n}'], loop: ['무한 모드 {n}바퀴', 'ENDLESS LAP {n}'],
    boss_king: ['눈사람 왕', 'Snowman King'], boss_spring: ['벚꽃 정령왕', 'Blossom Queen'], boss_summer: ['크랩 대왕', 'Crab Emperor'],
    boss_autumn: ['호박 마왕', 'Pumpkin Lord'], boss_kingrage: ['분노한 눈사람 왕', 'Raging Snowman King'],
    bossWarn: ['보스 등장!', 'BOSS INCOMING!'], bossDown: ['선물을 되찾았다!', 'GIFTS RECOVERED!'], bossFlee: ['보스가 도망쳤다', 'The boss fled'],
    kingFlee: ['눈사람 왕이 계절 문으로 도망쳤다! 쫓아가자', 'The King fled through the season gate. After him!'],
    treeLit: ['트리 점등!', 'TREE LIT!'], sleigh: ['산타 썰매가 지나가요!', 'Santa is flying by!'], fever: ['피버!', 'FEVER!'],
    fv_gift: ['선물 폭격', 'Gift Barrage'], fv_rush: ['루돌프 질주', 'Rudolph Rush'], fv_freeze: ['민트 냉기', 'Mint Freeze'], fv_midas: ['황금 손길', 'Golden Touch'],
    near: ['아슬!', 'Close!'], blocked: ['막았다!', 'Blocked!'], snowroll: ['눈덩이 조심!', 'Snowballs!'],
    hintMove: ['화면을 드래그해서 움직여요', 'Drag anywhere to move'], hintMoveKey: ['방향키나 WASD로 움직여요', 'Move with arrows or WASD'],
    hintDash: ['대시 버튼이나 두 번 탭으로 총알을 뚫어요', 'Dash button or double-tap: burst through bullets'], hintDashKey: ['스페이스로 대시! 총알을 뚫어요', 'SPACE to dash through bullets'],
    hintFire: ['공격은 자동이에요. 피하는 데 집중!', 'Shooting is automatic. Focus on dodging!'],
    pick: ['강화 고르기', 'CHOOSE A GIFT'], pickSub: ['선물 상자 하나를 고르세요', 'Pick one present'], lv: ['{n}단계', 'Lv {n}'], isNew: ['새로!', 'NEW!'],
    reroll: ['다시 뽑기 (1회)', 'Reroll (once)'],
    u_multi: ['쌍둥이 탄', 'Twin Shot'], d_multi: ['한 번에 쏘는 탄 +1', '+1 projectile'],
    u_rate: ['빠른 손', 'Quick Hands'], d_rate: ['연사 속도 +18%', '+18% fire rate'],
    u_dmg: ['묵직한 눈덩이', 'Heavy Snow'], d_dmg: ['공격력 +25%', '+25% damage'],
    u_pierce: ['고드름 촉', 'Icicle Tip'], d_pierce: ['탄이 적 하나를 더 뚫어요', 'Shots pierce +1 enemy'],
    u_homing: ['북극성', 'North Star'], d_homing: ['탄이 적을 따라가요', 'Shots seek enemies'],
    u_buddy: ['눈친구', 'Snow Buddy'], d_buddy: ['옆에서 함께 쏘는 눈사람 +1', '+1 snowman that shoots with you'],
    u_bell: ['징글벨', 'Jingle Bell'], d_bell: ['주기적으로 가까운 총알을 지우고 공격해요', 'Rings to clear bullets and hit nearby'],
    u_dash: ['미끄럼 신발', 'Slick Shoes'], d_dash: ['대시 대기 -25%, 스친 적에게 피해', '-25% dash cooldown, dash hurts enemies'],
    u_magnet: ['자석 장갑', 'Magnet Mitts'], d_magnet: ['코인을 당기는 범위 +60%', '+60% pickup range'],
    u_guard: ['수호 별', 'Guardian Star'], d_guard: ['시간이 지나면 실드가 저절로 생겨요', 'Regrows a shield over time'],
    u_fever: ['핫초코', 'Hot Cocoa'], d_fever: ['피버가 30% 빨리 차고 1초 길어져요', 'Fever fills 30% faster, lasts +1s'],
    u_heart: ['따뜻한 하트', 'Warm Heart'], d_heart: ['하트 +1 회복', 'Restore 1 heart'],
    u_purse: ['코인 자루', 'Coin Sack'], d_purse: ['코인 +40', '+40 coins'],
    c_santa: ['산타 바나나', 'Santa Banana'], cd_santa: ['실드 1개를 갖고 출발', 'Starts with a shield'],
    c_rudolph: ['루돌프 바나나', 'Rudolph Banana'], cd_rudolph: ['약한 유도탄, 대시가 빨라요', 'Seeking shots, faster dash'],
    c_mint: ['민트 바나나', 'Mint Banana'], cd_mint: ['처음부터 두 발씩 쏴요', 'Fires two shots from the start'],
    c_gold: ['황금 바나나', 'Golden Banana'], cd_gold: ['관통탄, 코인 1.5배', 'Piercing shots, 1.5x coins'],
    feverSkill: ['피버: {n}', 'Fever: {n}'], select: ['선택', 'Select'], selected: ['선택됨', 'Selected'], unlock: ['{n}코인으로 해금', 'Unlock: {n}'],
    s_power: ['공격력', 'Power'], sd_power: ['공격력 +6%', '+6% damage'], s_life: ['최대 하트', 'Max Hearts'], sd_life: ['시작 하트 +1', '+1 starting heart'],
    s_magnet: ['자석', 'Magnet'], sd_magnet: ['당기는 범위 +20%', '+20% pickup range'], s_luck: ['코인 주머니', 'Coin Pouch'], sd_luck: ['얻는 코인 +10%', '+10% coins'],
    buy: ['구매', 'Buy'], maxed: ['완료', 'MAX'], needCoins: ['코인이 {n}개 부족해요', '{n} more coins needed'],
    calSub: ['하루 한 칸, 7일째에 큰 선물!', 'One door a day. Big gift on day 7!'], claim: ['오늘 선물 받기', "Open today's gift"], claimed: ['내일 또 만나요', 'See you tomorrow'], day: ['{n}일', 'Day {n}'],
    m_kill: ['적 {n}마리 처치', 'Defeat {n} enemies'], m_near: ['총알 {n}번 아슬하게 피하기', 'Graze {n} bullets'], m_coin: ['코인 {n}개 줍기', 'Collect {n} coins'],
    m_tree: ['트리 {n}번 점등', 'Light {n} tree(s)'], m_boss: ['보스 {n}번 처치', 'Defeat {n} boss(es)'], m_dash: ['대시 {n}번 쓰기', 'Dash {n} times'], m_combo: ['콤보 {n} 달성', 'Reach a {n} combo'],
    missionDone: ['미션 완료! 코인 +{n}', 'Mission done! +{n} coins'], achDone: ['업적: {t}  코인 +{n}', 'Achievement: {t}  +{n} coins'],
    ach: ['업적', 'Achievements'],
    a_first: ['첫 달리기', 'First run'], a_run10: ['10판 달리기', '10 runs'], a_run50: ['50판 달리기', '50 runs'], a_boss1: ['첫 보스 처치', 'First boss'], a_boss20: ['보스 20번 처치', '20 bosses'],
    a_kill100: ['적 100마리', '100 enemies'], a_kill1000: ['적 1,000마리', '1,000 enemies'], a_coin1000: ['누적 코인 1,000', '1,000 coins earned'], a_coin5000: ['누적 코인 5,000', '5,000 coins earned'],
    a_tree5: ['트리 5번 점등', '5 trees lit'], a_clear: ['크리스마스를 되찾다', 'Christmas saved'], a_hard: ['어려움 클리어', 'Hard cleared'],
    over: ['아이쿠!', 'OUCH!'], clear: ['크리스마스를 되찾았다!', 'CHRISTMAS IS SAVED!'], clearSub: ['모두의 선물이 제자리로 돌아왔어요', 'Every present is back where it belongs'],
    score: ['점수', 'Score'], time: ['시간', 'Time'], reach: ['도착', 'Reached'], kills: ['처치', 'Defeated'], combo: ['최고 콤보', 'Best combo'], grazes: ['아슬', 'Grazes'], newBest: ['신기록!', 'NEW BEST!'],
    again: ['한 판 더!', 'ONE MORE RUN!'], home: ['처음으로', 'Home'], share: ['자랑하기', 'Share'], revive: ['{n}코인으로 이어 달리기', 'Continue: {n} coins'], endless: ['무한 모드로 계속', 'Keep going: Endless'],
    shareText: ['바나나런에서 {n}점! 너도 한 판 더?', 'I scored {n} in Banana Run! One more run?'], copied: ['주소를 복사했어요', 'Link copied'],
    nextUp: ['다음 등급까지 {n}점', '{n} pts to next rank'], topRank: ['최고 등급이에요!', 'Top rank!'],
    pause: ['잠깐 쉬는 중', 'PAUSED'], resume: ['계속 달리기', 'Resume'], restart: ['처음부터', 'Restart'], quit: ['그만하기', 'Quit run'], yourUps: ['이번 판 강화', 'Upgrades'],
    set_diff: ['난이도', 'Difficulty'], easy: ['쉬움', 'Easy'], normal: ['보통', 'Normal'], hard: ['어려움', 'Hard'], set_music: ['음악', 'Music'], set_sfx: ['효과음', 'Sound FX'], set_amb: ['환경음', 'Ambience'],
    set_sens: ['이동 감도', 'Move speed'], set_haptic: ['진동', 'Vibration'], set_shake: ['화면 흔들림', 'Screen shake'], set_clear: ['총알 또렷하게', 'High-contrast bullets'], set_lang: ['언어', 'Language'],
    diffNote: ['다음 판부터 적용', 'Applies next run'], on: ['켬', 'On'], off: ['끔', 'Off'], credits: ['음악: 저작권이 끝난 캐럴을 직접 편곡 · 글꼴: Jua (OFL)', 'Music: own arrangements of public-domain carols · Font: Jua (OFL)'],
    dash: ['대시', 'DASH'], loading: ['선물 싣는 중', 'Loading presents'], mute: ['소리 끄기', 'Sound off'], unmute: ['소리 켜기', 'Sound on'],
    r_runs: ['달린 판', 'Runs'], r_time: ['총 시간', 'Total time'], r_kills: ['처치', 'Defeated'], r_bosses: ['보스', 'Bosses'], r_clears: ['클리어', 'Clears'], r_trees: ['트리 점등', 'Trees lit']
  };
  BR.STR = S;
  BR.lang = 'ko';
  BR.t = (k, v) => {
    const e = S[k]; if (!e) return k;
    let s = e[BR.lang === 'en' ? 1 : 0];
    if (v) for (const n in v) s = s.replace('{' + n + '}', v[n]);
    return s;
  };
})(typeof window !== 'undefined' ? window : globalThis);
