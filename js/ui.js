/* 메뉴와 HUD(DOM). 게임 진행은 main.js가 맡고 여기서는 보여 주기와 버튼만 다룬다. */
'use strict';
(function (g) {
  const BR = g.BR, t = BR.t, $ = s => document.querySelector(s), scr = $('#screen'), I = n => 'assets/img/' + n + '.webp';
  const fmt = n => Math.floor(n).toLocaleString('en-US');
  /* 직접 그린 아이콘 */
  const O = 'stroke="#4a1a2e" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"', svg = b => '<svg viewBox="0 0 48 48" aria-hidden="true">' + b + '</svg>';
  const ICON = {
    rate: svg(`<path d="M27 4 11 27h11l-3 17 18-25H26z" fill="#ffd23d" ${O}/>`),
    pierce: svg(`<path d="M24 3 33 20 24 45 15 20z" fill="#9fe6ff" ${O}/><path d="M24 3v42M15 20h18" fill="none" stroke="#fff" stroke-width="2"/>`),
    homing: svg(`<path d="M24 3l5 14 15 1-12 9 4 15-12-9-12 9 4-15L4 18l15-1z" fill="#ffd23d" ${O}/><circle cx="24" cy="24" r="4.500" fill="#fff"/>`),
    bell: svg(`<path d="M24 5c-9 0-12 7-12 15 0 9-5 11-5 15h34c0-4-5-6-5-15 0-8-3-15-12-15z" fill="#ffd23d" ${O}/><circle cx="24" cy="39" r="5" fill="#e8304a" ${O}/><path d="M17 12c-2 3-2 7-2 10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`),
    dash: svg(`<path d="M12 6h13v17c0 4 13 3 16 9v5H12z" fill="#e8304a" ${O}/><path d="M12 6h13v6H12z" fill="#fff" ${O}/><path d="M7 43h32c3 0 4-2 4-4M15 37v6M34 37v6" fill="none" ${O}/>`),
    magnet: svg(`<path d="M8 6h10v18a6 6 0 0 0 12 0V6h10v18a16 16 0 0 1-32 0z" fill="#e8304a" ${O}/><path d="M8 6h10v8H8zM30 6h10v8H30z" fill="#fff" ${O}/>`),
    mission: svg(`<path d="M9 6h30v37H9z" fill="#fff" ${O}/><path d="M17 3h14v7H17z" fill="#ffd23d" ${O}/><path d="M14 20l3 3 5-6M14 33l3 3 5-6" stroke="#1f9d57" stroke-width="3.400" fill="none" stroke-linecap="round"/><path d="M27 21h8M27 34h8" stroke="#4a1a2e" stroke-width="3" stroke-linecap="round"/>`),
    shop: svg(`<path d="M7 20h34v23H7z" fill="#c98a4a" ${O}/><path d="M4 20 11 6h26l7 14z" fill="#e8304a" ${O}/><path d="M18 6l-3 14M30 6l3 14" stroke="#fff" stroke-width="4"/><path d="M19 29h10v14H19z" fill="#ffd23d" ${O}/>`)
  };
  const X = '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>', GEAR = '<svg viewBox="0 0 24 24"><path d="M10 2h4l.6 2.700 1.900.8 2.300-1.500 2.800 2.800L20.100 9l.8 1.900 2.700.6v3l-2.700.6-.8 1.900 1.500 2.300-2.800 2.800-2.300-1.500-1.900.8L14 24h-4l-.6-2.600-1.900-.8-2.300 1.500-2.800-2.800L3.900 17l-.8-1.900L.4 14.500v-3l2.700-.6L3.900 9 2.400 6.800l2.800-2.800 2.300 1.500 1.900-.8zM12 9a4 4 0 100 8 4 4 0 000-8z" fill-rule="evenodd"/></svg>';
  const SPK = m => '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z"/>' + (m ? '<path d="M16 9l6 6M22 9l-6 6" stroke="#e8304a" stroke-width="2.500" stroke-linecap="round"/>' : '<path d="M16 8c2 2 2 6 0 8M18.500 5.500c4 4 4 9 0 13" fill="none" stroke="#e8304a" stroke-width="2.200" stroke-linecap="round"/>') + '</svg>';
  const UP_ART = { multi: 'item_candy', dmg: 'hazard_snowball', buddy: 'buddy_snowman', guard: 'item_star', fever: 'item_cocoa', heart: 'item_heart', purse: 'item_gold' };
  const UP_COL = { multi: '#ff8ad8', rate: '#ff9a3d', dmg: '#5aa9ff', pierce: '#2fb6d9', homing: '#7a5cff', buddy: '#38a4e8', bell: '#e0a010', dash: '#1f9d57', magnet: '#8a5a44', guard: '#3a7bff', fever: '#d9642b', heart: '#ff5a7a', purse: '#c98a10' };
  const upIcon = k => ICON[k] || '<img src="' + I(UP_ART[k]) + '" alt="">';
  const coin = '<img src="' + I('item_coin') + '" alt="">';
  const D = () => BR.save.d;
  let act = {}, back = null, cur = '';

  /* 버튼은 data-a="이름:값" 으로 연결한다 */
  scr.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [k, v] = b.dataset.a.split(':'); BR.snd.unlock(); if (act[k]) act[k](v, b); });
  function show(name, html, a, onBack) { cur = name; act = a || {}; back = onBack || null; scr.innerHTML = html; const f = scr.querySelector('[autofocus],.main,.card'); if (f && UI.keys) f.focus(); }
  const hide = () => { cur = ''; act = {}; back = null; scr.innerHTML = ''; };
  const sheet = (title, body, right) => '<div class="dim' + (BR.main && BR.main.R ? '' : ' menu') + '"><section class="sheet" role="dialog" aria-label="' + title + '"><header><h2>' + title + '</h2>' + (right || '') + '<button class="x" data-a="close" aria-label="' + t('close') + '">' + X + '</button></header><div class="body">' + body + '</div></section></div>';
  const purse = () => '<div class="purse">' + coin + '<span>' + fmt(D().coins) + '</span></div>';
  const click = k => BR.snd.play(k || 'ui');

  /* ---------- 타이틀 ---------- */
  function title() {
    const d = D(), c = BR.CHARS[d.char];
    show('title', '<div id="title"><div class="t-top">' + purse() + '<nav><button class="round" data-a="mute" aria-label="' + t('mute') + '">' + SPK(d.set.mute) + '</button><button class="round" data-a="settings" aria-label="' + t('settings') + '">' + GEAR + '</button></nav></div>' +
      '<h1 class="logo"><span>' + t('logo1') + '</span><em>' + t('logo2') + '</em></h1><div class="t-bot"><p>' + (d.best ? t('best') + ' ' + fmt(d.best) : t('story')) + '</p>' +
      '<div class="t-diff"><div class="seg">' + ['easy', 'normal', 'hard'].map(k => '<button data-a="diff:' + k + '" aria-pressed="' + (d.set.diff === k) + '">' + t(k) + '</button>').join('') + '</div></div>' +
      '<button class="btn main" data-a="play">' + t('play') + '</button><div class="t-menu">' +
      '<button data-a="chars"><img src="' + I(c.art + '_front') + '" alt="">' + t('chars') + '</button><button data-a="shop" class="' + (canShop() ? 'dot' : '') + '">' + ICON.shop + t('shop') + '</button>' +
      '<button data-a="missions">' + ICON.mission + t('missions') + '</button><button data-a="calendar" class="' + (BR.save.canClaim() ? 'dot' : '') + '"><img src="' + I('item_gift') + '" alt="">' + t('calendar') + '</button></div></div></div>', {
      play: () => { click(); BR.main.play(); }, mute: () => { d.set.mute = !d.set.mute; BR.save.write(); BR.snd.apply(); title(); click(); }, settings: () => { click(); settings(title); },
      diff: v => { d.set.diff = v; BR.save.write(); click(); title(); }, chars: () => { click(); chars(); }, shop: () => { click(); shop(); }, missions: () => { click(); missions(); }, calendar: () => { click('door'); calendar(); }
    });
  }
  const canShop = () => Object.keys(BR.SHOP).some(k => { const s = BR.SHOP[k], l = D().shop[k]; return l < s.max && D().coins >= s.cost[l]; });
  const closeTo = fn => ({ close: () => { click('uiback'); fn(); } });

  function chars() {
    const d = D();
    show('chars', sheet(t('chars'), '<div class="heroes">' + BR.CHARS.map((c, i) => '<div class="' + (d.char === i ? 'on' : '') + (d.own[i] ? '' : ' lock') + '"><img class="p" src="' + I(c.art + '_front') + '" alt=""><b>' + t('c_' + c.id) + '</b><small>' + t('cd_' + c.id) + '<br>' + t('feverSkill', { n: t('fv_' + c.fever) }) + '</small>' +
      (d.own[i] ? '<button class="btn ' + (d.char === i ? 'green' : '') + '" data-a="sel:' + i + '">' + t(d.char === i ? 'selected' : 'select') + '</button>' : '<button class="btn gold" data-a="buy:' + i + '">' + coin + fmt(c.cost) + '</button>') + '</div>').join('') + '</div>', purse()), Object.assign(closeTo(title), {
      sel: i => { d.char = +i; BR.save.write(); click(); chars(); },
      buy: i => { const c = BR.CHARS[i]; if (!BR.save.spend(c.cost)) { click('deny'); return toast(t('needCoins', { n: fmt(c.cost - d.coins) })); } d.own[i] = true; d.char = +i; BR.save.write(); click('buy'); chars(); }
    }), title);
  }
  function shop() {
    const d = D(), IC = { power: UP_ART.dmg, life: 'item_heart', luck: 'item_gold' };
    show('shop', sheet(t('shop'), Object.keys(BR.SHOP).map(k => { const s = BR.SHOP[k], l = d.shop[k]; return '<div class="row"><div style="width:calc(var(--u)*84);height:calc(var(--u)*84)">' + (IC[k] ? '<img style="width:100%" src="' + I(IC[k]) + '" alt="">' : ICON.magnet) + '</div><div class="g"><b>' + t('s_' + k) + '</b><small>' + t('sd_' + k) + '</small><div class="pips">' + '<i class="on"></i>'.repeat(l) + '<i></i>'.repeat(s.max - l) + '</div></div>' + (l >= s.max ? '<button class="btn" disabled>' + t('maxed') + '</button>' : '<button class="btn gold" data-a="buy:' + k + '">' + coin + fmt(s.cost[l]) + '</button>') + '</div>'; }).join(''), purse()), Object.assign(closeTo(title), {
      buy: k => { const c = BR.SHOP[k].cost[d.shop[k]]; if (!BR.save.spend(c)) { click('deny'); return toast(t('needCoins', { n: fmt(c - d.coins) })); } d.shop[k]++; BR.save.write(); click('buy'); shop(); }
    }), title);
  }
  const mTxt = m => t('m_' + m.k, { n: fmt(m.n) });
  function missions() {
    const d = D(), s = d.stats, prog = (v, n) => '<div class="bar"><i style="width:' + Math.min(100, v / n * 100) + '%"></i></div>';
    show('missions', sheet(t('missions'), d.mis.map(m => '<div class="row"><div class="g"><b>' + mTxt(m) + '</b>' + prog(m.done, m.n) + '<small>' + fmt(m.done) + ' / ' + fmt(m.n) + '</small></div><div class="purse">' + coin + m.pay + '</div></div>').join('') +
      '<h2 style="margin-top:calc(var(--u)*24)">' + t('ach') + ' ' + d.ach.length + '/' + BR.ACH.length + '</h2>' + BR.ACH.map(a => '<div class="row"><div class="g"><b>' + t('a_' + a.id) + '</b>' + prog(s[a.k], a.n) + '</div>' + (d.ach.includes(a.id) ? '<span class="tag">' + t('maxed') + '</span>' : '<div class="purse">' + coin + a.pay + '</div>') + '</div>').join('') +
      '<h2 style="margin:calc(var(--u)*24) 0 0">' + t('records') + '</h2><div class="grid">' + [['r_runs', fmt(s.runs)], ['r_time', BR.fmtTime(s.time)], ['r_kills', fmt(s.kills)], ['r_bosses', fmt(s.bosses)], ['r_trees', fmt(s.trees)], ['r_clears', fmt(s.clears)]].map(x => '<div><small>' + t(x[0]) + '</small>' + x[1] + '</div>').join('') + '</div>'), closeTo(title), title);
  }
  function calendar() {
    const d = D(), can = BR.save.canClaim(), n = d.cal.n % 7, got = can ? n : (n === 0 && d.cal.n > 0 ? 7 : n);
    show('calendar', sheet(t('calendar'), '<p class="muted center">' + t('calSub') + '</p><div class="cal">' + BR.CALENDAR.map((c, i) => '<div class="' + (i < got ? 'got' : can && i === n ? 'now' : '') + '">' + t('day', { n: i + 1 }) + '<img src="' + I(i === 6 ? 'item_gift' : 'item_coin') + '" alt="">' + c + '</div>').join('') + '</div><button class="btn ' + (can ? 'main' : '') + ' wide" data-a="claim" ' + (can ? '' : 'disabled') + '>' + t(can ? 'claim' : 'claimed') + '</button>', purse()), Object.assign(closeTo(title), {
      claim: () => { const v = BR.save.claim(); if (v) { click('gift'); toast(t('coins') + ' +' + v); } calendar(); }
    }), title);
  }
  function settings(from) {
    const s = D().set, seg = (k, opts) => '<div class="seg">' + opts.map(o => '<button data-a="set:' + k + '=' + o[0] + '" aria-pressed="' + (String(s[k]) === String(o[0])) + '">' + o[1] + '</button>').join('') + '</div>', row = (l, c, n) => '<div class="row"><div class="g"><b>' + t(l) + '</b>' + (n ? '<small>' + t(n) + '</small>' : '') + '</div>' + c + '</div>';
    const rng = k => '<input type="range" min="0" max="1" step="0.05" value="' + s[k] + '" data-r="' + k + '" aria-label="' + t('set_' + k) + '">', onoff = k => seg(k, [['true', t('on')], ['false', t('off')]]);
    show('settings', sheet(t('settings'), row('set_music', rng('music')) + row('set_sfx', rng('sfx')) + row('set_amb', rng('amb')) + row('set_diff', seg('diff', ['easy', 'normal', 'hard'].map(k => [k, t(k)])), 'diffNote') + row('set_sens', seg('sens', [[1, 'x1'], [1.3, 'x1.3'], [1.7, 'x1.7']])) + row('set_clear', onoff('clear')) + row('set_shake', onoff('shake')) + row('set_haptic', onoff('haptic')) + row('set_lang', seg('lang', [['ko', '한국어'], ['en', 'English']])) + '<p class="muted center" style="margin-top:calc(var(--u)*16)">' + t('credits') + '<br>v' + BR.VERSION + ' · NJ Studio</p>'), Object.assign(closeTo(from), {
      set: v => { const [k, x] = v.split('='); s[k] = x === 'true' ? true : x === 'false' ? false : k === 'sens' ? +x : x; if (k === 'lang') setLang(x); BR.save.write(); const y = scr.querySelector('.body').scrollTop; click(); settings(from); scr.querySelector('.body').scrollTop = y; }
    }), from);
    scr.querySelectorAll('[data-r]').forEach(r => { r.oninput = () => { s[r.dataset.r] = +r.value; BR.snd.unlock(); BR.snd.apply(); }; r.onchange = () => { BR.save.write(); click('coin'); }; });
  }
  function setLang(l) { BR.lang = l; document.documentElement.lang = l; document.title = t('title'); $('#btnDash span').textContent = t('dash'); $('#btnDash').setAttribute('aria-label', t('dash')); $('#btnPause').setAttribute('aria-label', t('pause')); }

  /* ---------- 판 안의 화면 ---------- */
  function pick(R, onPick, onReroll) {
    const at = performance.now(), ok = () => performance.now() - at > 350;   // 드래그하던 손가락이 바로 카드를 누르지 않게
    show('pick', '<div class="dim pick"><h2>' + t('pick') + '</h2><p>' + t('pickSub') + '</p><div class="cards">' + R.choosing.map((k, i) => '<button class="card" style="--cc:' + UP_COL[k] + '" data-a="pick:' + i + '"><span class="ico">' + upIcon(k) + '</span><span><b>' + t('u_' + k) + (k === 'heart' || k === 'purse' ? '' : '<span class="lv">' + (R.ups[k] ? t('lv', { n: R.ups[k] + 1 }) : t('isNew')) + '</span>') + '</b><small>' + t('d_' + k) + '</small></span></button>').join('') + '</div>' + (R.rerolls > 0 ? '<button class="btn" data-a="re">' + t('reroll') + '</button>' : '') + '</div>', { pick: i => { if (ok()) onPick(+i); }, re: () => { if (ok()) { click(); onReroll(); } } });
  }
  const upsList = R => { const a = Object.keys(R.ups).filter(k => R.ups[k] && k !== 'heart' && k !== 'purse'); return a.length ? '<div class="ups">' + a.map(k => '<span>' + upIcon(k) + t('u_' + k) + ' ' + R.ups[k] + '</span>').join('') + '</div>' : ''; };
  function pause(R, a) {
    show('pause', '<div class="dim"><section class="sheet" role="dialog" aria-label="' + t('pause') + '"><div class="body center" style="padding-top:calc(var(--u)*30)"><h2>' + t('pause') + '</h2><p class="muted">' + t('score') + ' ' + fmt(R.score) + '</p>' + upsList(R) + '<div class="acts"><button class="btn main w" data-a="resume">' + t('resume') + '</button><button class="btn" data-a="settings">' + t('settings') + '</button><button class="btn" data-a="mute">' + t(D().set.mute ? 'unmute' : 'mute') + '</button><button class="btn" data-a="restart">' + t('restart') + '</button><button class="btn" data-a="quit">' + t('quit') + '</button></div></div></section></div>', Object.assign({
      settings: () => { click(); settings(() => pause(R, a)); }, mute: () => { D().set.mute = !D().set.mute; BR.save.write(); BR.snd.apply(); pause(R, a); }
    }, a), a.resume);
  }
  function over(R, o, a) {
    const g0 = BR.gradeOf(R.score), next = BR.GRADES.slice().reverse().find(x => x[0] > R.score), lap = R.lap ? ' +' + R.lap : '';
    show('over', '<div class="dim over"><h2 class="' + (o.win ? 'win' : '') + '">' + t(o.win ? 'clear' : 'over') + '</h2>' + (o.win ? '<p style="color:#fff">' + t('clearSub') + '</p><div class="haul">' + ['item_ornament', 'item_gift', 'tree_danger', 'item_gift', 'item_candy'].map(n => '<img src="' + I(n) + '" alt="">').join('') + '</div>' : '') + '<section class="sheet"><div class="res"><div class="hero ' + (o.win ? '' : 'sad') + '"><img src="' + I(R.c.art + '_front') + '" alt=""><span class="grade">' + g0 + '</span></div><div>' + (o.newBest ? '<span class="tag">' + t('newBest') + '</span>' : '<small class="muted">' + t('best') + ' ' + fmt(D().best) + '</small>') + '<div class="big">' + fmt(R.score) + '</div><small class="muted">' + (next ? t('nextUp', { n: fmt(next[0] - R.score) }) : t('topRank')) + '</small></div></div><div class="grid">' +
      [['reach', t('ch_' + R.chap.id) + lap], ['time', BR.fmtTime(R.t)], ['coins', '+' + fmt(R.coins)], ['kills', fmt(R.kills)], ['combo', fmt(R.maxCombo)], ['grazes', fmt(R.grazes)]].map(x => '<div' + (String(x[1]).length > 7 ? ' class="long"' : '') + '><small>' + t(x[0]) + '</small>' + x[1] + '</div>').join('') + '</div></section><div class="acts">' +
      (o.win ? '<button class="btn main w" data-a="endless">' + t('endless') + '</button>' : '') + (o.revive ? '<button class="btn gold w" data-a="revive">' + coin + t('revive', { n: BR.REVIVE_COST }) + '</button>' : '') +
      '<button class="btn ' + (o.win ? 'green' : 'main') + ' w" data-a="again">' + t('again') + '</button><button class="btn" data-a="home">' + t('home') + '</button><button class="btn" data-a="share">' + t('share') + '</button></div></div>', a, a.home);
  }

  /* ---------- HUD ---------- */
  const el = { hud: $('#hud'), hearts: $('#hearts'), orns: $('#orns'), score: $('#score'), combo: $('#combo'), coins: $('#coins span'), road: $('#road'), roadI: $('#road i'), roadB: $('#road b'), bb: $('#bossbar'), bbN: $('#bossbar span'), bbI: $('#bossbar i'), fever: $('#fever'), feverI: $('#fever i'), dash: $('#btnDash'), cd: $('#btnDash circle'), hint: $('#hint'), banner: $('#banner'), toast: $('#toast') };
  const seen = {}, put = (k, v, fn) => { if (seen[k] !== v) { seen[k] = v; fn(v); } };
  const OC = ['#ff4d5e', '#ffd23d', '#38d978', '#4aa8ff', '#ff8ae0'];
  function hud(R) {
    put('score', Math.floor(R.score / 5) * 5, v => el.score.textContent = fmt(v)); put('coins', R.coins, v => el.coins.textContent = fmt(v));
    put('lives', R.lives + '/' + Math.max(R.mode.lives + (R.shop.life || 0), R.lives), v => { const [a, b] = v.split('/').map(Number); el.hearts.innerHTML = ''; for (let i = 0; i < b; i++) { const m = new Image(); m.src = I('item_heart'); m.alt = ''; if (i >= a) m.className = 'off'; el.hearts.append(m); } });
    put('orn', R.ornaments, v => el.orns.innerHTML = OC.map((c, i) => '<i class="' + (i < v ? 'on' : '') + '" style="--c:' + c + '"></i>').join(''));
    put('combo', R.combo > 2 ? R.combo + '|' + R.mult.toFixed(1) : '', v => { const [c, m] = v.split('|'); el.combo.textContent = v ? c + ' COMBO  x' + m : ''; });
    const boss = R.boss && !R.boss.flee; put('boss', boss ? R.boss.id : '', v => { el.bb.hidden = !v; el.road.hidden = !!v; if (v) el.bbN.textContent = t('boss_' + v); });
    if (boss) put('bhp', Math.round(R.boss.hp / R.boss.max * 200), v => el.bbI.style.transform = 'scaleX(' + Math.max(0, v / 200) + ')');
    else { put('road', Math.round(Math.min(1, R.phase === 'wave' ? R.chT / R.chap.len : 1) * 100), v => el.roadI.style.width = v + '%'); put('roadb', R.chap.boss, v => el.roadB.style.backgroundImage = 'url(' + I(BR.BOSSES[v].art) + ')'); }
    put('fv', Math.round((R.feverT > 0 ? R.feverT / R.feverMax : R.fever / 100) * 100), v => el.feverI.style.transform = 'scaleX(' + v / 100 + ')'); put('fvon', R.feverT > 0, v => el.fever.classList.toggle('on', v));
    const cd = R.p.dashCd > 0 ? R.p.dashCd / R.p.dashMax : 0; put('cd', Math.round(cd * 60), v => { el.cd.style.strokeDashoffset = 283 * (v / 60); el.dash.classList.toggle('wait', v > 0); });
  }
  let toastT = 0, toasts = [];
  function toast(s) { toasts.push(s); if (toasts.length > 4) toasts.shift(); if (!toastT) nextToast(); }
  function nextToast() { const s = toasts.shift(); if (s == null) { toastT = 0; return; } el.toast.textContent = s; el.toast.classList.add('on'); toastT = setTimeout(() => { el.toast.classList.remove('on'); toastT = setTimeout(nextToast, 220); }, 1500); }
  function banner(big, small, cls) { el.banner.innerHTML = '<div class="' + (cls || '') + (big.length > 9 ? ' long' : '') + '">' + (small ? '<small>' + small + '</small>' : '') + '<strong>' + big + '</strong></div>'; }
  function hint(s) { el.hint.textContent = s || el.hint.textContent; el.hint.classList.toggle('on', !!s); }

  const UI = BR.ui = {
    keys: false, title, pick, pause, over, hide, hud, toast, banner, hint, setLang, missionText: mTxt, get cur() { return cur; },
    showHud(v) { el.hud.hidden = !v; for (const k in seen) delete seen[k]; if (!v) { el.banner.innerHTML = ''; hint(''); } },
    loading(p) { let l = scr.querySelector('.load'); if (p == null) { l && l.remove(); return; } if (!l) { l = document.createElement('div'); l.className = 'load'; scr.append(l); } l.textContent = t('loading') + ' ' + Math.round(p * 100) + '%'; },
    back() { if (back) { back(); return true; } return false; },
    /* 방향키·패드로 버튼 옮기기 */
    nav(dx, dy) {
      UI.keys = true; const all = [...scr.querySelectorAll('button:not([disabled]),input')].filter(b => b.offsetParent), a = document.activeElement; if (!all.length) return; if (!all.includes(a)) { (scr.querySelector('.main,.card') || all[0]).focus(); return; }
      if (a.type === 'range' && dx) { a.value = +a.value + dx * .05; a.oninput(); a.onchange(); return; }
      const r = a.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2; let best = null, bd = 1e9;
      for (const b of all) { if (b === a) continue; const q = b.getBoundingClientRect(), x = q.x + q.width / 2 - cx, y = q.y + q.height / 2 - cy, f = x * dx + y * dy, s = Math.abs(dx ? y : x); if (f < 6) continue; const v = f + s * 2.2; if (v < bd) { bd = v; best = b; } }
      if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
    }
  };
})(window);
