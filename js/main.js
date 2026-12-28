/* 전체 연결: 화면 크기, 입력, 게임 순환, 판 시작·끝, 소리 연결 */
'use strict';
(function (g) {
  const BR = g.BR, { W, clamp } = BR, Rd = BR.render, Snd = BR.snd, UI = BR.ui, stage = document.getElementById('stage'), cv = document.getElementById('cv');
  const save = BR.save.load(), set = save.set;
  const qs = new URLSearchParams(location.search), DEV = /^(localhost|127\.)/.test(location.hostname) || location.protocol === 'file:';
  if (!set.lang) { const q = qs.get('lang'); set.lang = q === 'en' || q === 'ko' ? q : /^ko/i.test(navigator.language || '') ? 'ko' : 'en'; }
  UI.setLang(set.lang); BR.cloud.start();

  let R = null, state = 'title', paused = false, H = 1280, unit = 1, acc = 0, last = 0, time = 0, freeze = 0, settled = false, banked = null;
  /* ---------- 크기 ---------- */
  function fit() {
    const vv = g.visualViewport, vw = Math.max(1, vv ? vv.width : innerWidth), vhRaw = Math.max(1, vv ? vv.height : innerHeight), vh = Math.max(vhRaw, innerHeight * .75);   // 키보드가 올라와 visualViewport가 줄어도 화면 전체 크기는 그대로 유지(안 그러면 게임판이 작은 상자로 쪼그라듦)
    const ratio = clamp(vh / vw, 1.5, 2.3); let w = vw, h = vw * ratio;
    if (h > vh) { h = vh; w = h / ratio; } if (vh / vw < 1.5) { h = vh; w = h / (16 / 9); }
    H = Math.round(W * h / w); unit = w / W; stage.style.cssText = 'left:' + (vw - w) / 2 + 'px;top:' + (vh - h) / 2 + 'px;width:' + w + 'px;height:' + h + 'px;--u:' + unit + 'px';
    stage.className = H < 1220 ? 'mid tiny' : H < 1430 ? 'mid' : '';   // 짧은 화면은 메인 메뉴를 촘촘하게
    Rd.fit(w, h, H); if (R) { R.H = H; R.moveTo(R.p.tx, R.p.ty); R.p.y = Math.min(R.p.y, H - 105); }
  }
  addEventListener('resize', fit); if (g.visualViewport) g.visualViewport.addEventListener('resize', fit); fit();

  /* ---------- 그림 준비 ---------- */
  async function need(list, bar) { let n = 0; if (bar) UI.loading(0); await Promise.race([new Promise(r => setTimeout(r, 15000)), Promise.all(list.map(k => Rd.load(k).then(() => { n++; if (bar) UI.loading(n / list.length); })))]); if (bar) UI.loading(null); }
  const core = () => [...Rd.COMMON, ...Rd.charArt(save.char), BR.CHARS[save.char].art + '_front', ...Rd.chapterArt(0)];

  /* ---------- 판 ---------- */
  async function play(chapter, kind) {   // kind: '' 고른 난이도, 'daily' 오늘의 도전, 'endless' 무한 모드
    if (state === 'loading') return; Snd.unlock(); state = 'loading'; await need(core(), true);
    const daily = kind === 'daily', day = BR.rank.utcDay(); today = daily ? day : '';
    R = new BR.Run(daily ? { char: save.char, diff: 'normal', shop: {}, H: 1480, rand: BR.rng(BR.dailySeed(day)), mod: BR.dailyMod(day) } : { char: save.char, diff: kind === 'endless' ? 'normal' : set.diff, endless: kind === 'endless', shop: Object.assign({}, save.shop), H, chapter: chapter || 0, dud: save.dud });
    R.H = H; R.p.y = R.p.ty = H - 330; BR.rank.start(daily ? 'daily' : R.board); settled = false; banked = null; best0 = today ? (save.daily.day === today ? save.daily.best : 0) : save.bests[R.board]; Rd.clear(); keys.clear(); drag = null; paused = false; acc = 0; freeze = 0;
    state = 'play'; UI.hide(); UI.showHud(true); cv.focus && cv.blur(); Snd.play('start'); BR.main.R = R; bondRun = null; sayAt = -99; speak('start', true); tips = save.learned ? [] : [[.6, 4.6, touch ? 'hintMove' : 'hintMoveKey'], [5.4, 8.6, 'hintFire']]; UI.hint('');
    [0, 1].forEach(n => need(Rd.chapterArt((chapter || 0) + n, R.board)));
  }
  let bondRun = null, sayAt = -99, best0 = 0;   // best0 = 출발할 때의 최고 기록
  /* 캐릭터가 달리면서 하는 말(너무 자주 하지 않게) */
  const speak = (k, force) => { if (!R || (!force && time - sayAt < 7)) return; sayAt = time; Rd.say(BR.line(R.charI, k)); };
  let today = '', slowmo = 0, tips = [], touch = matchMedia('(pointer:coarse)').matches;
  /* 이번 판 기록을 저장에 더한다. 이어 달리면 늘어난 만큼만 더한다 */
  function settle() {
    if (!R) return false; const b = banked || { t: 0, kills: 0, bosses: 0, trees: 0, coins: 0 }, s = save.stats, dl = { t: Math.floor(R.t) - Math.floor(b.t), bosses: R.bosses - b.bosses, win: R.won && !b.won, run: !b.counted && R.t > 5, hard: R.diff === 'hard' }; if (!b.counted && R.t > 5) s.runs++;
    s.time += Math.floor(R.t) - Math.floor(b.t); s.kills += R.kills - b.kills; s.bosses += R.bosses - b.bosses; s.trees += R.trees - b.trees; if (R.coins > b.coins) BR.save.earn(R.coins - b.coins);
    if (R.won && !b.won) { s.clears++; if (!today) save.clearLv = Math.max(save.clearLv, BR.DIFFS.indexOf(R.diff) + 1); if (R.diff === 'hard') s.hardClears++; } banked = { t: R.t, kills: R.kills, bosses: R.bosses, trees: R.trees, coins: R.coins, won: R.won, counted: b.counted || R.t > 5 };
    const sc = Math.floor(R.score); let nb; if (today) { if (save.daily.day !== today) save.daily = { day: today, best: 0 }; nb = sc > save.daily.best; if (nb) save.daily.best = sc; } else { nb = sc > save.bests[R.board]; if (nb) save.bests[R.board] = sc; save.best = Math.max(save.best, sc); save.dud = R.dud; } if (R.t > 5) { dl.score = today ? 0 : sc; const q = BR.save.bondAdd(R.charI, dl); if (bondRun) { q.add += bondRun.add; q.from = bondRun.from; q.lv0 = bondRun.lv0; q.gifts = bondRun.gifts.concat(q.gifts); } bondRun = q; } save.bestTime = Math.max(save.bestTime, Math.floor(R.t)); save.bestCh = Math.max(save.bestCh, R.ch); if (R.t > 14) save.learned = 1;
    BR.save.checkAch().forEach(a => UI.toast(BR.t('achDone', { t: BR.t('a_' + a.id), n: a.pay }))); BR.save.write(); return nb;
  }
  function finish(win) {
    state = 'over'; const lv0 = save.clearLv, old = best0, nb = Math.floor(R.score) > old, nudge = [], T = BR.t, F = n => Math.floor(n).toLocaleString('en-US');
    settle();
    if (!win && R.boss && R.boss.hp > 0) nudge.push(T('nBoss', { b: T('boss_' + R.boss.id), n: Math.max(1, Math.ceil(R.boss.hp / R.boss.max * 100)) }));
    const open = win && !today && save.clearLv > lv0 ? BR.BOARDS[save.clearLv] : ''; if (open) nudge.push(T('opened', { n: T(open) }));
    const line = BR.line(R.charI, win ? 'win' : nb && old > 0 ? 'best' : !win && R.boss && R.boss.hp < R.boss.max * .35 ? 'close' : 'lose'), bond = bondRun;
    if (!nb && old > R.score) nudge.push(T('nBest', { n: F(old - R.score + 1) }));
    const hi = BR.CHARS.findIndex((c, i) => !save.own[i]); if (hi > 0 && nudge.length < 2 && BR.CHARS[hi].cost > save.coins) nudge.push(T('nHero', { b: T('c_' + BR.CHARS[hi].id), n: F(BR.CHARS[hi].cost - save.coins) }));
    const RR = R, kind = today ? 'daily' : R.endless ? 'endless' : '', score = Math.floor(R.score); let rk = null; BR.rank.submit(R, save.nick).then(x => Object.assign(x, { score }), () => 'off').then(x => { rk = x; UI.ranked(x); if (R === RR && state === 'over' && UI.cur === 'over') UI.rankLine(rk); }); settled = true; if (win) Snd.music('silent'); UI.hint('');
    const go = () => { if (state !== 'over') return; if (win && !today && !go.told) { go.told = true; UI.showHud(false); return UI.ending(R.diff, go); } UI.showHud(false); Snd.music('silent'); if (bond && bond.lv > bond.lv0) Snd.play('bondup'); UI.over(R, { win, newBest: nb, nudge, line, bond, open, best: today ? save.daily.best : save.bests[R.board], revive: !win && !today && !R.endless && !R.revived && save.coins >= BR.REVIVE_COST }, {
      next: () => { if (open === 'endless') return play(0, open); set.diff = open; BR.save.write(); play(); }, again: () => play(0, kind), home, share,
      revive: () => { if (!BR.save.spend(BR.REVIVE_COST)) return; UI.hide(); UI.showHud(true); R.revive(); drain(); state = 'play'; settled = false; chapterSound(); }
    }); if (rk) UI.rankLine(rk); if (win) { let n = 0; const id = setInterval(() => { if (state !== 'over' || ++n > 14) return clearInterval(id); Rd.party(); }, 550); } }; setTimeout(go, win ? 2600 : 1150);
  }
  function home() { if (R && !settled) settle(); Snd.play('uiback'); R = null; BR.main.R = null; state = 'title'; paused = false; UI.showHud(false); UI.greet = 'after'; UI.title(); Snd.music('jingle'); Snd.amb(''); }
  function chapterSound() { Snd.amb(R.chap.amb); Snd.music(R.phase === 'boss' ? 'boss' : R.chap.music); Snd.preload('boss', 'silent'); }
  function setPause(v) {
    if (state !== 'play' || R.choosing || R.lucky || v === paused) return; paused = v; keys.clear(); drag = null; acc = 0;
    if (v) { Snd.play('uiback'); UI.pause(R, { resume: () => setPause(false), restart: () => { settle(); settled = true; play(0, today ? 'daily' : R.endless ? 'endless' : ''); }, quit: home }); } else { UI.hide(); Snd.play('ui'); R.p.inv = Math.max(R.p.inv, .8); }
  }
  async function share() {
    const text = BR.t('shareText', { n: Math.floor(R ? R.score : save.best).toLocaleString('en-US') }), url = location.origin + location.pathname;
    try { if (navigator.share) { await navigator.share({ title: BR.t('title'), text, url }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text + ' ' + url); UI.toast(BR.t('copied')); } catch (e) { UI.toast(url); }
  }
  function vibe(ms) { if (set.haptic) try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} }

  /* ---------- 규칙에서 온 일 ---------- */
  const track = (k, v, peak) => BR.save.mission(k, v, peak).forEach(m => { UI.toast(BR.t('missionDone', { n: UI.missionText(m) })); Snd.play('bondup'); vibe([20, 30, 20]); });
  BR.onStep = () => { if (state === 'play' && !paused) Snd.play('step_' + R.chap.step); };
  let coinChain = 0, coinAt = 0;
  function onEvent(e) {
    Rd.onEvent(e, R); const t = BR.t;
    switch (e.k) {
      case 'chapter': UI.banner(t('ch_' + e.id), e.lap ? t('loop', { n: e.lap + 1 }) : t('chapter', { n: e.n % 5 + 1 })); Snd.play('chapter'); chapterSound(); [0, 1].forEach(n => need(Rd.chapterArt(e.n + n, R.board))); if (!e.lap) UI.toast(t('sc_' + e.id)); else if (e.n % 5 === 0) UI.toast(t('lapIn_' + Math.min(e.lap, 3))); break;
      case 'shoot': Snd.play('shoot'); break; case 'hit': Snd.play(e.boss ? 'bosshit' : 'hit'); break;
      case 'kill': Snd.play('kill'); track('kill', 1); track('combo', R.combo, true); break;
      case 'coin': coinChain = time - coinAt < 1.1 ? coinChain + 1 : 0; coinAt = time; Snd.play('coin', { chain: coinChain }); track('coin', e.v); break;
      case 'near': Snd.play('near', { chain: Math.min(10, R.combo) }); track('near', 1); track('combo', R.combo, true); break;
      case 'item': if (e.kind === 'ornament') Snd.play('ornament', { n: (R.ornaments + 4) % 5 }); else if (e.kind === 'gift') Snd.play('gift'); else if (e.kind !== 'lucky') Snd.play('item_' + e.kind); vibe(e.kind === 'ornament' ? 12 : [18, 30, 28]); break;
      case 'hurt': Snd.play('hurt'); if (e.left === 1) speak('last'); vibe([60, 40, 60]); freeze = .09; break; case 'block': Snd.play('block'); vibe(35); freeze = .05; break;
      case 'ultready': Snd.play('ultready'); vibe([20, 30, 40]); if (save.stats.runs < 3) UI.hint(t(touch ? 'hintUlt' : 'hintUltKey')); break;
      case 'fever': UI.hint(''); Snd.play('fever'); Snd.duck(); vibe([40, 30, 90]); track('ult', 1); freeze = .5; slowmo = .4; break;
      case 'mega': break; case 'smash': Snd.play('smash', { n: e.n }); vibe(18); if (e.n % 6 === 0) freeze = .05; break; case 'megaend': Snd.play('megaend'); break;
      case 'party': UI.toast(t('party_' + e.kind)); Snd.play('goldin'); break; case 'rush': UI.toast(t('rush')); break;
      case 'tree': UI.banner(t('mega'), t('megaSub'), 'gold'); Snd.play('tree'); track('tree', 1); vibe([30, 30, 30]); freeze = .08; break;
      case 'sleigh': UI.toast(t('sleigh')); Snd.play('sleigh'); break; case 'ballwarn': Snd.play('ballwarn'); break;
      case 'levelup': Snd.play('levelup'); vibe(15); break; case 'goldin': speak('gold'); UI.toast(t('goldin')); Snd.play('goldin'); break; case 'goldflee': UI.toast(t('goldflee')); break;
      case 'goldkill': Snd.play('goldkill'); vibe([30, 20, 50]); freeze = .1; break; case 'streak': Snd.play('streak', { lv: e.lv }); break;
      case 'evolve': UI.banner(t('e_' + e.id), t('evoTag'), 'gold'); Snd.play('evolve'); Snd.duck(); vibe([40, 30, 80]); slowmo = .7; if (!save.evos.includes(e.id)) { save.evos.push(e.id); BR.save.write(); } break;
      case 'lucky': drag = null; keys.clear(); Snd.duck(); vibe(30); UI.lucky(R.lucky, () => { if (!R) return; R.closeLucky(); UI.hide(); Snd.play('pick'); acc = 0; }); break;
      case 'shield': if (e.by) Snd.play('shield'); break;
      case 'bosswarn': UI.banner((R.rule.col ? t('lap_' + Math.min(R.lap, 3)) + ' ' : '') + t('boss_' + e.id), t('bossWarn'), 'warn'); Snd.play('bosswarn'); Snd.duck(); vibe([80, 60, 80]); break; case 'boss': Snd.music('boss'); Snd.preload(BR.CHAPTERS[(R.ch + 1) % 5].music); speak('boss', true); break;
      case 'bossdown': speak('down', true); UI.banner(e.win ? t('clear') : t('bossDown'), e.win ? '' : t('boss_' + e.id), 'gold'); Snd.play(e.win ? 'win' : 'bossdown'); Snd.music(e.win ? 'silent' : R.chap.music); track('boss', 1); vibe([60, 40, 120]); freeze = .16; slowmo = 1; if (!e.win && e.id === 'king' && R.ch === 0) setTimeout(() => UI.toast(t('kingFlee')), 900); break;
      case 'choose': askPick(); break; case 'dead': Snd.play('dead'); Snd.music(''); finish(false); break; case 'win': finish(true); break;
      default: Snd.play(e.k);
    }
  }
  function askPick() { drag = null; keys.clear(); const open = () => UI.pick(R, i => { R.choose(i); UI.hide(); Snd.play('pick'); acc = 0; }, () => { R.reroll(); open(); }); open(); }
  function drain() { while (R && R.ev.length) { const a = R.ev; R.ev = []; for (const e of a) onEvent(e); } }

  /* ---------- 입력 ---------- */
  const keys = new Set(); let drag = null, tapAt = 0, tapX = 0, tapY = 0, padPrev = 0, padNav = 0;
  const dirKeys = () => { const k = c => keys.has(c); return [(k('ArrowRight') || k('KeyD')) - (k('ArrowLeft') || k('KeyA')), (k('ArrowDown') || k('KeyS')) - (k('ArrowUp') || k('KeyW'))]; };
  const live = () => state === 'play' && !paused && !R.choosing && !R.lucky;
  const ult = () => live() && R.useUlt();   // 게이지가 다 찼을 때만 나간다
  addEventListener('pointerdown', e => {
    Snd.unlock(); if (e.pointerType === 'touch') touch = true; UI.keys = false; if (!live() || e.target.closest('button')) return; e.preventDefault();
    if (drag) { ult(); return; }     // 두 번째 손가락 = 필살기
    const n = performance.now(); if (e.pointerType === 'touch' && n - tapAt < 280 && Math.hypot(e.clientX - tapX, e.clientY - tapY) < 60) { ult(); tapAt = 0; } else { tapAt = n; tapX = e.clientX; tapY = e.clientY; }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, px: R.p.tx, py: R.p.ty };
  }, { passive: false });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id || !live()) return; if (drag.px == null) { drag.x = e.clientX; drag.y = e.clientY; drag.px = R.p.x; drag.py = R.p.y; return; }
    const x = drag.px + (e.clientX - drag.x) / unit * set.sens, y = drag.py + (e.clientY - drag.y) / unit * set.sens; R.moveTo(x, y);
    /* 벽에 닿은 뒤 되돌아올 때 헛도는 구간이 없게 기준을 다시 잡는다 */
    if (Math.abs(R.p.tx - x) > 1) { drag.px = R.p.tx; drag.x = e.clientX; } if (Math.abs(R.p.ty - y) > 1) { drag.py = R.p.ty; drag.y = e.clientY; }
  });
  const up = e => { if (drag && e.pointerId === drag.id) drag = null; }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
  document.getElementById('btnUlt').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); Snd.unlock(); if (!ult()) Snd.play('deny'); }); document.getElementById('btnPause').addEventListener('click', () => setPause(true));
  addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('gesturestart', e => e.preventDefault());
  const NAV = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1] };
  addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.target && e.target.type === 'text') { if (e.code === 'Enter' && !e.isComposing) { e.preventDefault(); e.target.blur(); const b = document.querySelector('[data-a=nick],[data-a=named]'); b && b.click(); } return; } Snd.unlock(); const c = e.code;
    if (c === 'KeyM' && !e.repeat) { set.mute = !set.mute; BR.save.write(); Snd.apply(); if (UI.cur === 'title') UI.title(); return; }
    if (live()) { if (NAV[c]) { keys.add(c); touch = false; e.preventDefault(); } if ((c === 'Space' || c.startsWith('Shift')) && !e.repeat) { e.preventDefault(); ult(); } if ((c === 'KeyP' || c === 'Escape') && !e.repeat) setPause(true); return; }
    if (UI.cur === 'pick' && /^Digit[1-3]$/.test(c)) { const b = document.querySelectorAll('.card')[+c[5] - 1]; b && b.click(); return; }
    if (NAV[c]) { e.preventDefault(); UI.nav(...NAV[c]); } if ((c === 'Enter' || c === 'Space') && !e.repeat && !document.activeElement.closest('#screen button')) { const b = document.querySelector('#screen .main,#screen .card'); if (b) { e.preventDefault(); b.click(); } }
    if (c === 'Escape' || (c === 'KeyP' && paused)) UI.back();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  function pad(dt) {
    let p = null; try { p = [...navigator.getGamepads()].find(Boolean); } catch (e) {} if (!p) return null; const b = i => p.buttons[i] && p.buttons[i].pressed, bits = (b(0) || b(1) || b(5) || b(7) ? 1 : 0) | (b(9) ? 2 : 0) | (b(1) ? 4 : 0), hit = bits & ~padPrev; padPrev = bits;
    let x = p.axes[0] || 0, y = p.axes[1] || 0; if (Math.hypot(x, y) < .22) x = y = 0; if (b(14)) x = -1; if (b(15)) x = 1; if (b(12)) y = -1; if (b(13)) y = 1;
    if (live()) { if (hit & 2) setPause(true); else if (hit & 1) ult(); return [x, y]; }
    padNav -= dt; if ((Math.abs(x) > .5 || Math.abs(y) > .5) && padNav <= 0) { padNav = .22; Math.abs(x) > Math.abs(y) ? UI.nav(Math.sign(x), 0) : UI.nav(0, Math.sign(y)); } if (hit & 4) UI.back(); else if (hit & 1) { const a = document.activeElement; (a && a.closest('#screen') ? a : document.querySelector('#screen .main,#screen .card') || cv).click(); } else if (hit & 2) UI.back(); return null;
  }

  /* ---------- 순환 ---------- */
  function loop(now) {
    requestAnimationFrame(loop); const ms = now - last; last = now; const dt = Math.min(.1, Math.max(0, ms / 1000)); time += dt; const pd = pad(dt);
    if (!R) return;
    if (live()) {
      Rd.perf(ms); if (freeze > 0) freeze -= dt; else {
        let [x, y] = dirKeys(); if (pd && (pd[0] || pd[1])) [x, y] = pd; if (x || y) { const l = Math.max(1, Math.hypot(x, y)), v = 690 * dt; R.moveTo(R.p.x + x / l * 40 + x / l * v, R.p.y + y / l * 40 + y / l * v); wasKey = true; } else if (wasKey) { R.moveTo(R.p.x, R.p.y); wasKey = false; }
        slowmo = Math.max(0, slowmo - dt); acc += dt * (slowmo > 0 ? .38 : 1); let n = 0; while (acc >= 1 / 60 && n++ < 7 && live()) { R.step(1 / 60); acc -= 1 / 60; drain(); } if (acc > .1) acc = 0;
      }
      if (tips.length) { const q = tips[0]; if (R.t > q[1]) { tips.shift(); UI.hint(''); } else if (R.t > q[0] && !q.on) { q.on = true; UI.hint(BR.t(q[2])); } }
    }
    if (R) { Rd.frame(R, dt, time, paused || !!R.choosing || !!R.lucky || state !== 'play'); if (state === 'play') UI.hud(R); }
  }
  let wasKey = false;
  const away = () => { if (state === 'play' && !paused && R && !R.choosing && !R.lucky) setPause(true); if (state === 'play' && R && !settled && document.hidden) settle(); };   // 가려진 채 앱이 꺼져도 여기까지의 코인과 기록은 남는다
  document.addEventListener('visibilitychange', () => { if (document.hidden) { away(); Snd.pause(); } else { Snd.resume(); last = performance.now(); } }); addEventListener('blur', () => { keys.clear(); if (!document.hidden && state === 'play' && R.t > 1) away(); }); addEventListener('pagehide', () => { if (state === 'play' && R && !settled) { settle(); } });
  /* 좌우 회전 막기: 되는 곳은 API로 잠그고, 안 되는 곳(iOS 사파리 등)은 가로일 때 화면을 덮어 막는다 */
  (function lockPortrait() {
    const ori = screen.orientation; if (ori && ori.lock) ori.lock('portrait').catch(() => { });
    document.addEventListener('fullscreenchange', () => { if (document.fullscreenElement && ori && ori.lock) ori.lock('portrait').catch(() => { }); });
    const rotEl = document.getElementById('rotate'); if (rotEl) rotEl.querySelector('p').textContent = BR.t('rotateMsg');
    const mq = matchMedia('(min-aspect-ratio:5/4)'); mq.addEventListener('change', e => { if (e.matches) away(); });
  })();
  /* 판 도중 화면이 꺼지지 않게 */
  let lock = null; setInterval(async () => { const want = live() && !document.hidden; try { if (want && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } else if (!want && lock) { lock.release(); lock = null; } } catch (e) {} }, 1500);

  /* 서버 기록을 받아 저장이 바뀐 뒤. 첫 화면, 이야기, 첫 만남에 있을 때만 다시 그린다 */
  function synced(old) {
    if (set.lang !== old.set.lang) UI.setLang(set.lang); Snd.apply(); if (state !== 'title' || document.querySelector('#boot:not(.out)')) return;
    if (UI.cur === 'title' || (UI.cur === 'tale' && !old.story && save.story) || (UI.cur === 'meet' && !old.bond[old.char].met && save.bond[save.char].met)) UI.title();
  }
  BR.main = { play, home, synced, R: null, state: () => state, paused: () => paused, setPause };
  if (DEV) { BR.dev = { step(n) { for (let i = 0; i < n && R && !R.dead && !R.choosing && !R.lucky; i++) R.step(1 / 60); drain(); }, run: () => R, play }; }
  (function boot() {
    const el = document.getElementById('boot'); if (!el) { UI.title(); return; }
    if (BR.lang === 'en') { el.querySelector('.logo span').innerHTML = BR.t('logo1').split(' ').map(w => '<i>' + w + '</i>').join(' '); el.querySelector('.logo em').textContent = BR.t('logo2'); }
    const bar = el.querySelector('.bar i'), list = Rd.charArt(save.char), wait = ms => new Promise(r => setTimeout(r, ms)), SHOW = 5000;   // 글자가 나오기 시작한 때부터 이만큼 보여 준다
    /* 영상은 첫 장면이 같은 그림 위에 겹쳐 튼다. 못 트는 곳(저전력 모드, 데이터 절약, 움직임 줄이기)에서는 그림이 그대로 남는다 */
    const vid = document.getElementById('bootVid'), still = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
    const rolling = new Promise(ok => { if (!vid || still) { vid && vid.remove(); return ok(); } vid.muted = true; vid.addEventListener('playing', () => { vid.classList.add('on'); ok(); }, { once: true }); vid.addEventListener('error', ok, { once: true }); const p = vid.play(); if (p) p.catch(ok); });
    /* 글자(한 → 판 → 더! → 바나나런)는 화면이 실제로 보일 때 시작한다. Verse8은 게임을 다 읽을 때까지 표지로 덮어 두고 1초쯤 뒤에 걷으므로 그때까지 기다린다 */
    const loaded = new Promise(r => document.readyState === 'complete' ? r() : addEventListener('load', r, { once: true })), seen = self !== top ? Promise.race([loaded.then(() => wait(1000)), wait(4500)]) : Promise.race([rolling, wait(1200)]);
    let n = 0, goAt = 0; seen.then(() => { goAt = performance.now(); el.classList.add('go'); });
    const all = list.length + (BR.cloud.on ? 1 : 0), step = () => { n++; }, left = () => Math.max(0, goAt + SHOW - performance.now());
    const tick = setInterval(() => { bar.style.width = Math.round(Math.min(n / all, goAt ? 1 - left() / SHOW : 0) * 100) + '%'; }, 80);
    Promise.all([seen, BR.cloud.ready().then(() => { if (BR.cloud.on) step(); UI.syncRank(); }), Promise.race([wait(6000), Promise.all(list.map(k => Rd.load(k).then(step)))])]).then(() => wait(left())).then(() => {
      clearInterval(tick); bar.style.width = '100%'; el.classList.add('out'); setTimeout(() => { if (vid) { vid.pause(); vid.removeAttribute('src'); vid.load(); } el.remove(); }, 550); UI.title();
    });
  })();
  Snd.music('jingle'); requestAnimationFrame(n => { last = n; loop(n); }); (g.requestIdleCallback || setTimeout)(() => need(core()));
})(window);
