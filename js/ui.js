/* 메뉴와 HUD(DOM). 게임 진행은 main.js가 맡고 여기서는 보여 주기와 버튼만 다룬다. */
'use strict';
(function (g) {
  const BR = g.BR, t = BR.t, $ = s => document.querySelector(s), scr = $('#screen'), I = n => 'assets/img/' + n + '.webp';
  const fmt = n => Math.floor(n).toLocaleString('en-US');
  /* iOS 사파리 버그 대응: 글자 입력칸에 포커스가 가면 키보드가 올라오며 고정(position:fixed) 레이아웃 전체가
     문서 스크롤을 따라 위로 밀려 올라가는 경우가 있다. 포커스/뷰포트 변화 때마다 스크롤을 0으로 되돌린다. */
  const snap = () => { if (scrollX || scrollY) scrollTo(0, 0); };
  addEventListener('focusin', () => { snap(); setTimeout(snap, 50); setTimeout(snap, 300); });
  addEventListener('focusout', snap);
  if (g.visualViewport) g.visualViewport.addEventListener('resize', snap);
  /* 직접 그린 아이콘 */
  const O = 'stroke="#4a1a2e" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"', svg = b => '<svg viewBox="0 0 48 48" aria-hidden="true">' + b + '</svg>';
  const ICON = {
    rate: svg(`<path d="M27 4 11 27h11l-3 17 18-25H26z" fill="#ffd23d" ${O}/>`),
    pierce: svg(`<path d="M24 3 33 20 24 45 15 20z" fill="#9fe6ff" ${O}/><path d="M24 3v42M15 20h18" fill="none" stroke="#fff" stroke-width="2"/>`),
    homing: svg(`<path d="M24 3l5 14 15 1-12 9 4 15-12-9-12 9 4-15L4 18l15-1z" fill="#ffd23d" ${O}/><circle cx="24" cy="24" r="4.500" fill="#fff"/>`),
    bell: svg(`<path d="M24 5c-9 0-12 7-12 15 0 9-5 11-5 15h34c0-4-5-6-5-15 0-8-3-15-12-15z" fill="#ffd23d" ${O}/><circle cx="24" cy="39" r="5" fill="#e8304a" ${O}/><path d="M17 12c-2 3-2 7-2 10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/>`),
    pop: svg(`<path d="M17 19h14v24H17z" fill="#e8304a" ${O}/><path d="M17 27h14M17 35h14" stroke="#ffd23d" stroke-width="4"/><path d="M24 19c0-6 5-4 5-9" fill="none" ${O}/><path d="M30 2l2 5 5-1-3 4 3 4-5-1-2 5-2-5-5 1 3-4-3-4 5 1z" fill="#ffd23d" ${O}/>`),
    lock: svg(`<path d="M15 21v-6a9 9 0 0 1 18 0v6" fill="none" stroke="#4a1a2e" stroke-width="5"/><rect x="10" y="21" width="28" height="22" rx="5" fill="#ffd23d" ${O}/><circle cx="24" cy="31" r="3.500" fill="#4a1a2e"/>`),
    book: svg(`<path d="M24 12c-5-5-12-5-18-3v30c6-2 13-2 18 3 5-5 12-5 18-3V9c-6-2-13-2-18 3z" fill="#fff" ${O}/><path d="M24 12v30" ${O}/>`),
    magnet: svg(`<path d="M8 6h10v18a6 6 0 0 0 12 0V6h10v18a16 16 0 0 1-32 0z" fill="#e8304a" ${O}/><path d="M8 6h10v8H8zM30 6h10v8H30z" fill="#fff" ${O}/>`),
    mission: svg(`<path d="M9 6h30v37H9z" fill="#fff" ${O}/><path d="M17 3h14v7H17z" fill="#ffd23d" ${O}/><path d="M14 20l3 3 5-6M14 33l3 3 5-6" stroke="#1f9d57" stroke-width="3.400" fill="none" stroke-linecap="round"/><path d="M27 21h8M27 34h8" stroke="#4a1a2e" stroke-width="3" stroke-linecap="round"/>`),
    shop: svg(`<path d="M7 20h34v23H7z" fill="#c98a4a" ${O}/><path d="M4 20 11 6h26l7 14z" fill="#e8304a" ${O}/><path d="M18 6l-3 14M30 6l3 14" stroke="#fff" stroke-width="4"/><path d="M19 29h10v14H19z" fill="#ffd23d" ${O}/>`)
  };
  const X = '<svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg>', GEAR = '<svg viewBox="0 0 24 24"><path d="M10 2h4l.6 2.700 1.900.8 2.300-1.500 2.800 2.800L20.100 9l.8 1.900 2.700.6v3l-2.700.6-.8 1.900 1.500 2.300-2.800 2.800-2.300-1.500-1.900.8L14 24h-4l-.6-2.600-1.900-.8-2.300 1.500-2.800-2.800L3.900 17l-.8-1.900L.4 14.500v-3l2.700-.6L3.900 9 2.400 6.800l2.800-2.800 2.300 1.500 1.900-.8zM12 9a4 4 0 100 8 4 4 0 000-8z" fill-rule="evenodd"/></svg>';
  const SPK = m => '<svg viewBox="0 0 24 24"><path d="M3 9v6h4l6 5V4L7 9z"/>' + (m ? '<path d="M16 9l6 6M22 9l-6 6" stroke="#e8304a" stroke-width="2.500" stroke-linecap="round"/>' : '<path d="M16 8c2 2 2 6 0 8M18.500 5.500c4 4 4 9 0 13" fill="none" stroke="#e8304a" stroke-width="2.200" stroke-linecap="round"/>') + '</svg>';
  const UP_ART = { multi: 'item_candy', dmg: 'hazard_snowball', buddy: 'buddy_snowman', guard: 'item_star', fever: 'item_cocoa', heart: 'item_heart', purse: 'item_gold' };
  const UP_COL = { multi: '#ff8ad8', rate: '#ff9a3d', dmg: '#5aa9ff', pierce: '#2fb6d9', homing: '#7a5cff', buddy: '#38a4e8', bell: '#e0a010', pop: '#1f9d57', magnet: '#8a5a44', guard: '#3a7bff', fever: '#d9642b', heart: '#ff5a7a', purse: '#c98a10' };
  ICON.trophy = svg(`<path d="M14 5h20v13c0 7-4 11-10 11s-10-4-10-11z" fill="#ffd23d" ${O}/><path d="M14 9H6c0 8 3 12 9 12M34 9h8c0 8-3 12-9 12" fill="none" ${O}/><path d="M21 29h6v7h-6z" fill="#e0a010" ${O}/><path d="M13 36h22v7H13z" fill="#e8304a" ${O}/>`);
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const evoIcon = k => '<span class="fuse">' + upIcon(BR.EVOS[k].a) + upIcon(BR.EVOS[k].b) + '</span>';
  const evoNeed = k => t('evoNeed', { a: t('u_' + BR.EVOS[k].a), b: t('u_' + BR.EVOS[k].b) });
  const upIcon = k => ICON[k] || '<img src="' + I(UP_ART[k]) + '" alt="">';
  const coin = '<img src="' + I('item_coin') + '" alt="">';
  const D = () => BR.save.d;
  let act = {}, back = null, cur = '';

  /* 버튼은 data-a="이름:값" 으로 연결한다 */
  scr.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const [k, v] = b.dataset.a.split(':'); BR.snd.unlock(); if (act[k]) act[k](v, b); });
  function show(name, html, a, onBack) { cur = scr.dataset.s = name; act = a || {}; back = onBack || null; scr.innerHTML = html; const f = scr.querySelector('[autofocus],.main,.card'); if (f && UI.keys) f.focus(); }
  const rows = s => esc(s).split('|').map(x => '<span class="ln">' + x + '</span>').join('');
  /* 모든 글자는 한 줄. 상자보다 길면 들어갈 때까지 글자 크기를 줄인다 */
  function fitText(root) {
    root.querySelectorAll('[data-fit]').forEach(e => { e.style.fontSize = ''; delete e.dataset.fit; });
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), list = []; while (w.nextNode()) if (w.currentNode.data.trim() && !w.currentNode.parentElement.closest('.logo,input,details:not([open]) .ups')) list.push(w.currentNode);
    const r = document.createRange();
    for (const n of list) for (let pass = 0; pass < 3; pass++) {
      r.selectNodeContents(n); const q = r.getBoundingClientRect(); if (!q.width) break; let L = -1e9, R = 1e9;
      for (let e = n.parentElement; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display !== 'inline' && cs.display !== 'contents') { const b = e.getBoundingClientRect(), k = e.offsetWidth ? b.width / e.offsetWidth : 1; L = Math.max(L, b.left + (parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth)) * k); R = Math.min(R, b.right - (parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth)) * k); } if (e === root) break; }
      const over = Math.max(0, L - q.left) + Math.max(0, q.right - R); if (over < 1) break; const p = n.parentElement; p.style.fontSize = parseFloat(getComputedStyle(p).fontSize) * Math.max(.45, (q.width - over) / q.width * .985) + 'px'; p.dataset.fit = 1;
    }
  }
  const FIT = ['#screen', '#toast', '#banner', '#hint'].map($), refit = () => FIT.forEach(fitText);
  FIT.forEach(e => new MutationObserver(() => fitText(e)).observe(e, { childList: true, subtree: true, characterData: true })); addEventListener('resize', () => setTimeout(refit, 0)); if (document.fonts) document.fonts.ready.then(refit);
  const hide = () => { cur = ''; act = {}; back = null; scr.innerHTML = ''; };
  const sheet = (title, body, right) => '<div class="dim' + (BR.main && BR.main.R ? '' : ' menu') + '"><section class="sheet" role="dialog" aria-label="' + title + '"><header><h2>' + title + '</h2>' + (right || '') + '<button class="x" data-a="close" aria-label="' + t('close') + '">' + X + '</button></header><div class="body">' + body + '</div></section></div>';
  const purse = () => '<div class="purse">' + coin + '<span>' + fmt(D().coins) + '</span></div>';
  const click = k => BR.snd.play(k || 'ui');

  /* ---------- 타이틀 ---------- */
  /* 가운데는 "내 캐릭터 무대": 고른 캐릭터, 능력치 막대, 전체 캐릭터 줄. look = 구경 중인 잠긴 캐릭터 */
  let look = null, bars = {}, greet = 'load', pokeN = 0;
  const TRI = { star: 'item_star', heart: 'item_heart', candy: 'item_candy' }, PTI = { orn: 'item_ornament', star: 'item_star', gift: 'item_gift' };
  ICON.hand = svg(`<path d="M17 45c-1-6-8-12-10-17-1-4 4-6 6-3l5 6V8c0-5 7-5 7 0v13c1-3 6-3 6 1 1-3 6-2 6 2 1-2 5-1 5 2v9c0 5-3 7-4 10z" fill="#fff" ${O}/>`);
  ICON.check = svg('<path d="M10 25l10 10 19-22" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>');
  ICON.rainbow = svg('<path d="M6 38a18 18 0 0 1 36 0" fill="none" stroke="#ff4d5e" stroke-width="5"/><path d="M11 38a13 13 0 0 1 26 0" fill="none" stroke="#ffd23d" stroke-width="5"/><path d="M16 38a8 8 0 0 1 16 0" fill="none" stroke="#4aa8ff" stroke-width="5"/>');
  ICON.pen = svg(`<path d="M9 39l3-11L31 9l8 8-19 19z" fill="#ffd23d" ${O}/><path d="M27 13l8 8" ${O}/>`);
  const giftIcon = (kind, id) => kind === 'trail' ? (TRI[id] ? '<img src="' + I(TRI[id]) + '" alt="">' : ICON.rainbow) : '<span class="petic"><img src="' + I(PTI[id]) + '" alt=""><i></i><i></i></span>';
  const bondBar = xp => { const l = BR.bondLv(xp), N = BR.BOND.need; return l >= 10 ? 100 : (xp - N[l - 1]) / (N[l] - N[l - 1]) * 100; };
  /* ---------- 만남: 캐릭터가 먼저 인사하고 이름을 받는다 ---------- */
  function meet(i, rename, then) {   // then: 이름을 지은 뒤 이어서 할 일(게임 시작을 누른 경우 난이도 선택)
    const d = D(), b = d.bond[i], nm = BR.names(i);
    show('meet', '<div class="dim menu meet"><div class="bubble">' + (rename ? t('nameIt') : b.runs > 0 ? rows(t('meetOld', { n: fmt(b.runs) })) : rows(BR.line(i, 'meet'))) + '</div><img class="big-c" src="' + I(BR.CHARS[i].art + '_front') + '" alt=""><section class="sheet"><div class="body"><div class="nick"><label for="cname">' + t('nick0') + '</label><input id="cname" type="text" maxlength="8" autocomplete="off" value="' + esc(b.name) + '" placeholder="' + nm[0] + '"></div><div class="chips">' + nm.map((n, k) => '<button data-a="chip:' + k + '">' + n + '</button>').join('') + '</div><button class="btn main wide" data-a="named">' + t('nameOk') + '</button><p class="muted center">' + t('nameHint') + '</p></div></section></div>', {
      chip: k => { scr.querySelector('#cname').value = nm[k]; click(); },
      named: () => { const v = scr.querySelector('#cname').value.replace(/\s+/g, ' ').trim().slice(0, 8) || nm[0]; BR.save.meet(i, v); click('bondup'); toast(BR.line(i, 'named')); greet = ''; if (rename) return together(); title(); if (then) then(); }
    }, rename ? () => together() : title);
  }
  const tabBar = (l, on) => '<div class="seg tabs">' + l.map(x => '<button data-a="tab:' + x[0] + '" aria-pressed="' + (x[0] === on) + '">' + t(x[1]) + '</button>').join('') + '</div>';
  /* ---------- 함께한 기록: 정, 꾸미기, 속마음, 추억 ---------- */
  function together(tab) {
    tab = tab || 'wear';
    const d = D(), i = d.char, b = d.bond[i], lv = BR.bondLv(b.xp), G = BR.BOND.gifts, N = BR.BOND.need;
    const rack = (kind, pre) => '<h3>' + t(kind) + '</h3><div class="rack"><button data-a="wear:' + kind + '=" aria-pressed="' + !b.wear[kind] + '"><em>' + t('none') + '</em></button>' + Object.keys(G).filter(l => G[l][kind]).map(l => { const id = G[l][kind], ok = lv >= l; return '<button data-a="wear:' + kind + '=' + id + '" aria-pressed="' + (b.wear[kind] === id) + '"' + (ok ? '' : ' class="lock" disabled') + '>' + giftIcon(kind, id) + '<em>' + (ok ? t(pre + id) : t('bondLv', { n: l })) + '</em></button>'; }).join('') + '</div>';
    show('together', sheet(t('together'), '<div class="tg"><img src="' + I(BR.CHARS[i].art + '_front') + '" alt=""><div><h2>' + esc(BR.nameOf(i)) + '<button class="pen" data-a="rename" aria-label="' + t('rename') + '">' + ICON.pen + '</button></h2><small>' + t('c_' + BR.CHARS[i].id) + '</small><div class="heartbar"><img src="' + I('item_heart') + '" alt=""><b>' + lv + '</b><span><i style="width:' + bondBar(b.xp) + '%"></i></span></div><small>' + (lv >= 10 ? t('bondMax') : t('bondNext', { n: N[lv] - b.xp })) + '</small></div></div><p class="muted center">' + t('bondSub') + '</p>' +
      '<div class="grid">' + [['tg_days', fmt(b.days)], ['tg_runs', fmt(b.runs)], ['tg_best', fmt(b.best)]].map(x => '<div' + (x[1].length > 7 ? ' class="long"' : '') + '><small>' + t(x[0]) + '</small>' + x[1] + '</div>').join('') + '</div>' + tabBar([['wear', 'tabWear'], ['story', 'story'], ['memo', 'tabMemo']], tab) + (tab === 'wear' ? rack('trail', 'tr_') + rack('pet', 'pt_') : tab === 'story' ? [1, 2, 3].map(s => { const l = BR.bondAt('story', s); return '<div class="secret' + (lv >= l ? '' : ' lock') + '">' + (lv >= l ? rows(BR.line(i, 's' + s)) : t('storyLock', { n: l })) + '</div>'; }).join('') : b.log.map(x => '<div class="memo"><small>' + x[1].split('-').join('.') + '</small>' + t('lg_' + x[0]) + '</div>').join(''))), Object.assign(closeTo(title), {
      tab: k => { click(); together(k); }, rename: () => { click(); meet(i, true); }, wear: v => { const [k, id] = v.split('='); b.wear[k] = id; BR.save.write(); click('poke'); const y = scr.querySelector('.body').scrollTop; together('wear'); scr.querySelector('.body').scrollTop = y; }
    }), title);
  }
  /* 능력치: b 캐릭터 기본, s 공방 강화가 더한 몫, max 막대 끝(가장 센 캐릭터 + 공방 최대) */
  function statsOf(i) {
    const c = BR.CHARS[i], d = D(), sh = d.shop, S = BR.SHOP, dps = x => x.shots * x.dmg / x.gap, top = f => Math.max(...BR.CHARS.map(f)), n1 = v => String(Math.round(v * 100) / 100);
    const atk = dps(c), lives = BR.MODES[d.set.diff].lives, coinMul = 1 + sh.luck * S.luck.step;
    return [
      { k: 'atk', col: '#ff5a6e', b: atk, s: atk * sh.power * S.power.step, max: top(dps) * (1 + S.power.max * S.power.step), v: Math.round(atk * (1 + sh.power * S.power.step)) },
      { k: 'life', col: '#ff8ab0', b: lives, s: sh.life, x: c.shield, max: 4 + S.life.max + 1, v: lives + sh.life, cmp: lives + sh.life + c.shield, tail: c.shield ? '+<img src="' + I('item_star') + '" alt="' + t('it_star') + '">' : '' },
      { k: 'ult', col: '#4ac8ff', b: c.ult, s: 0, max: top(x => x.ult), v: 'x' + c.ult, cmp: c.ult },
      { k: 'coin', col: '#ffc62e', b: c.coin, s: c.coin * (coinMul - 1), max: top(x => x.coin) * (1 + S.luck.max * S.luck.step), v: 'x' + n1(c.coin * coinMul), cmp: c.coin * coinMul }
    ];
  }
  /* ---------- 이야기 ---------- */
  function tale(pages, done, onBack) {
    let n = 0; const draw = () => { const p = pages[n], last = n === pages.length - 1; show('tale', '<div class="dim menu tale"><div class="scene s' + p.art.length + '">' + p.art.map(a => '<img src="' + I(a) + '" alt="">').join('') + '</div><div class="talk"><p>' + rows(t(p.k)) + '</p><div class="dots">' + pages.map((_, i) => '<i class="' + (i === n ? 'on' : '') + '"></i>').join('') + '</div></div><button class="btn main wide" data-a="next">' + t('next') + '</button>' + (last ? '' : '<button class="btn ghost" data-a="skip">' + t('skip') + '</button>') + '</div>', { next: () => { click(); if (last) done(); else { n++; draw(); } }, skip: () => { click('uiback'); done(); } }, onBack); }; draw();
  }
  const heroes = () => BR.CHARS.map(c => c.art + '_front');
  const intro = done => tale([{ k: 'st_1', art: [heroes()[1], 'tree_danger', heroes()[2]] }, { k: 'st_2', art: ['item_gift', 'boss_snowman_king', 'item_star'] }, { k: 'st_3', art: [BR.CHARS[D().char].art + '_front'] }], () => { D().story = 1; BR.save.write(); done(); }, title);
  const ending = (diff, done) => { const h = BR.CHARS[D().char].art + '_front', x = { easy: [['boss_snowman_king'], ['boss_dragon']], normal: [['boss_dragon'], ['boss_krampus']], hard: [['boss_snowman_king', 'tree_danger', 'boss_dragon'], ['item_gift', h, 'item_star']] }[diff]; tale(x.map((art, i) => ({ k: 'en_' + diff + (i + 1), art })), done); };
  /* ---------- 캐릭터를 톡 누르면 반응한다 ---------- */
  function bindWho(i, own, swipe) {
    const w = scr.querySelector('.who'); let x0 = null;
    const say = s => { const o = w.querySelector('.bubble'); o && o.remove(); const q = document.createElement('div'); q.className = 'bubble pop'; q.textContent = s; w.append(q); };
    const poke = () => { if (!own) return; BR.snd.unlock(); BR.snd.play('poke'); say(BR.line(i, 'poke' + (pokeN++ % 3 + 1))); const m = w.querySelector('.dc'); m.classList.remove('boing'); void m.offsetWidth; m.classList.add('boing'); for (let k = 0; k < 4; k++) { const h = new Image(); h.src = I('item_heart'); h.className = 'fl'; h.style.left = 25 + k * 15 + '%'; h.style.animationDelay = k * .08 + 's'; w.append(h); setTimeout(() => h.remove(), 1300); } };
    w.onpointerdown = e => { if (e.target.closest('button')) return; x0 = e.clientX; try { w.setPointerCapture(e.pointerId); } catch (err) {} }; w.onpointerup = e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (swipe && Math.abs(dx) >= 24) return swipe(dx > 0 ? -1 : 1); poke(); }; return say;
  }
  /* ---------- 춤: 그림은 절대 휘거나 늘이지 않는다. 뛰는 순간(박자의 한가운데)에 좌우·옆·뒤 그림으로 바꿔 스텝을 밟는다 ---------- */
  const hopOf = b => Math.abs(Math.sin(b * Math.PI)), sideOf = b => Math.floor(b + .5) % 2 ? 1 : -1, SPIN = ['_front', '_right', '', '_left', '_front'];
  const glide = b => { const n = Math.floor(b), f = b - n, k = f * f * (3 - 2 * f); return (n % 2 ? 1 - k : k) * 2 - 1; };   // -1 ↔ 1, 한 박자에 한 번 옮겨 간다
  const spinAt = u => SPIN[Math.min(4, Math.floor(u * 5))];
  const DANCE = {   // b = 박자. x 좌우, hop 높이, rot 기울기, flip 좌우 뒤집기, pose 그림
    santa: b => ({ x: glide(b) * 46, hop: hopOf(b) * 34, rot: glide(b) * .09, flip: sideOf(b) > 0, pose: '_front' }),   // 묵직한 좌우 스텝
    rudolph: b => { const p = b % 4, big = p > 3; return { x: big ? 0 : glide(b * 2) * 24, hop: big ? hopOf(b) * 92 : hopOf(b * 2) * 24, rot: big ? 0 : glide(b * 2) * .07, flip: !big && sideOf(b * 2) > 0, pose: '_front' }; },   // 잰걸음 뒤 높이 점프
    mint: b => { const p = b % 8, sp = p >= 6; return { x: sp ? 0 : glide(b / 2) * 70, hop: sp ? hopOf(b / 2) * 40 : hopOf(b) * 14, rot: sp ? 0 : glide(b / 2) * .11, flip: !sp && sideOf(b / 2) > 0, pose: sp ? spinAt((p - 6) / 2) : '_front' }; },   // 미끄러지다 우아한 회전
    gold: b => { const p = b % 8, sp = p >= 5 && p < 6, bow = p >= 7; return { x: sp || bow ? 0 : glide(b) * 34, hop: sp ? hopOf(b) * 100 : bow ? 0 : hopOf(b) * 26, rot: bow ? Math.sin((p - 7) * Math.PI) * .22 : sp ? 0 : -glide(b) * .1, flip: !sp && !bow && sideOf(b) > 0, pose: sp ? spinAt(p - 5) : '_front' }; }   // 뽐내기, 점프 회전, 인사
  };
  const danceHtml = i => '<canvas class="dc" width="640" height="640" role="img" aria-label="' + t('c_' + BR.CHARS[i].id) + '" data-c="' + i + '"></canvas>';
  let slowDance = false; try { slowDance = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  function dance() {
    const cv = scr.querySelector('.dc'); if (!cv) return; const c = BR.CHARS[+cv.dataset.c], x = cv.getContext('2d'), ims = {}, S = 480, foot = 585, NC = ['#ff5a7a', '#ffd23d', '#38d978', '#4aa8ff']; ['_front', '_right', '', '_left'].forEach(s => { (ims[s] = new Image()).src = I(c.art + s); }); const ok = q => q.complete && q.naturalWidth, t0 = performance.now();
    const draw = ms => {
      if (!cv.isConnected) return; requestAnimationFrame(draw); if (!ok(ims._front)) return; const b = Math.max(0, ms - t0) / 1000 * (slowDance ? .5 : 1.6), d = DANCE[c.id](b), im = ok(ims[d.pose]) ? ims[d.pose] : ims._front;
      x.clearRect(0, 0, 640, 640); x.fillStyle = 'rgba(30,40,110,.32)'; x.beginPath(); x.ellipse(320 + d.x * .8, foot + 8, 120 - d.hop * .7, 19 - d.hop * .1, 0, 0, 7); x.fill();
      for (let q = 0; q < 4; q++) { const u = (b * .28 + q * .25) % 1, nx = q % 2 ? 560 : 80, ny = 470 - u * 360; x.save(); x.translate(nx + Math.sin(u * 9 + q) * 24, ny); x.rotate(Math.sin(u * 7) * .3); x.globalAlpha = Math.sin(u * Math.PI); x.fillStyle = x.strokeStyle = NC[q]; x.lineWidth = 7; x.beginPath(); x.ellipse(-8, 18, 13, 10, -.4, 0, 7); x.fill(); x.beginPath(); x.moveTo(3, 16); x.lineTo(3, -24); x.quadraticCurveTo(22, -18, 20, -2); x.stroke(); x.restore(); }
      x.save(); x.translate(320 + d.x, foot - d.hop); x.rotate(d.rot); if (d.flip) x.scale(-1, 1); x.drawImage(im, -S / 2, -S * .973, S, S); x.restore();
    }; requestAnimationFrame(draw);
  }
  const heartBar = b => '<button class="heartbar" data-a="together" aria-label="' + t('together') + '"><img src="' + I('item_heart') + '" alt=""><b>' + BR.bondLv(b.xp) + '</b><span><i style="width:' + bondBar(b.xp) + '%"></i></span></button>';
  /* 게임 시작: 처음이면 이야기와 이름 짓기를 거쳐 난이도 선택으로 이어진다 */
  function start() { const d = D(); if (!d.story) return intro(start); if (!d.bond[d.char].met) return meet(d.char, false, difficulty); difficulty(); }
  /* ---------- 홈: 지금 고른 캐릭터 하나가 주인공 ---------- */
  function title() {
    const d = D(), i = d.char, b = d.bond[i], runs = d.stats.runs, away = BR.save.away(i); look = null;
    show('title', '<div id="title" class="home"><i class="hill"></i><div class="t-top"><div class="t-l">' + purse() + (BR.rank.on && d.clearLv > 2 ? '<div class="purse">' + ICON.trophy + '<span id="endRank">' + endRank() + '</span></div>' : '') + '</div><nav><button class="round" data-a="mute" aria-label="' + t('mute') + '">' + SPK(d.set.mute) + '</button><button class="round" data-a="settings" aria-label="' + t('settings') + '">' + GEAR + '</button></nav></div>' +
      '<div class="t-main"><div class="who hop">' + danceHtml(i) + '</div><div class="plate"><b>' + esc(BR.nameOf(i)) + '</b>' + heartBar(b) + '</div>' +
      '<div class="t-bot"><button class="btn main" data-a="play"><svg viewBox="0 0 24 24" class="tri"><path d="M7 4l13 8-13 8z"/></svg>' + t('play') + '</button>' + (runs < 3 ? '<span class="hand">' + ICON.hand + '</span>' : '') + '<div class="t-menu">' +
      '<button data-a="chars" class="' + (BR.CHARS.some((c, n) => !d.own[n] && d.coins >= c.cost) ? 'dot' : '') + '"><img src="' + I(BR.CHARS[i].art + '_front') + '" alt="">' + t('chars') + '</button><button data-a="shop" class="' + (canShop() ? 'dot' : '') + '">' + ICON.shop + t('shop') + '</button><button data-a="missions" class="' + (BR.save.misReady() ? 'dot' : '') + '">' + ICON.mission + t('missions') + '</button>' +
      '<button data-a="calendar" class="' + (BR.save.canClaim() ? 'dot' : '') + '"><img src="' + I('item_gift') + '" alt="">' + t('calendar') + '</button><button data-a="rank">' + ICON.trophy + t('rankS') + '</button></div></div></div></div>', {
      play: () => { click(); start(); }, rank: () => { click(); ranking(); }, mute: () => { d.set.mute = !d.set.mute; BR.save.write(); BR.snd.apply(); title(); click(); }, settings: () => { click(); settings(title); },
      chars: () => { click(); chars(); }, shop: () => { click(); shop(title); }, missions: () => { click(); missions(); }, calendar: () => { click('door'); calendar(); }, together: () => { click(); b.met ? together() : meet(i); }
    });
    syncRank(); dance(); const say = bindWho(i, true); if (runs < 1) { say(t('tapStart')); scr.querySelector('.who .bubble').classList.add('stay'); greet = ''; } if (greet) { say(BR.line(i, greet === 'after' ? 'after' : away >= 3 ? 'miss' : away >= 1 ? 'day' : 'hi')); greet = ''; }
  }
  /* ---------- 난이도 선택: 앞 난이도를 깨야 다음이 열린다 ---------- */
  function difficulty() {
    const d = D(), lv = d.clearLv;
    show('diff', sheet(t('pickDiff'), '<div class="diffs">' + BR.DIFFS.map((k, n) => { const lock = n > lv, m = BR.MODES[k], f = BR.FINAL[k]; return '<button class="df ' + k + (lock ? ' lock' : '') + (n === Math.min(2, lv) ? ' card on' : '') + '" data-a="go:' + n + '"><span class="pic"><img src="' + I(BR.BOSSES[f].art) + '" alt="">' + (lock ? ICON.lock : '') + '</span><span class="g"><b>' + t(k) + (n < lv ? '<u>' + t('cleared') + '</u>' : '') + '</b><small>' + (lock ? t('lockBy', { n: t(BR.DIFFS[n - 1]) }) : t('df_' + k)) + '</small><small class="fb">' + (lock ? '' : t('finalIs', { n: t('boss_' + f) }) + ' · ' + t('scoreX', { n: m.score })) + '</small></span></button>'; }).join('') + '<button class="df endless' + (lv > 2 ? ' card on' : ' lock') + '" data-a="endless"><span class="pic">' + ICON.trophy + (lv > 2 ? '' : ICON.lock) + '</span><span class="g"><b>' + t('endless') + '</b><small>' + (lv > 2 ? t('df_endless') : t('lockBy', { n: t('hard') })) + '</small></span></button></div>'), Object.assign(closeTo(title), {
      endless: () => { if (lv < 3) { click('deny'); return toast(t('lockBy', { n: t('hard') })); } click(); BR.main.play(0, 'endless'); }, go: n => { if (n > lv) { click('deny'); return toast(t('lockBy', { n: t(BR.DIFFS[n - 1]) })); } d.set.diff = BR.DIFFS[n]; BR.save.write(); click(); BR.main.play(); }
    }), title);
  }
  /* ---------- 캐릭터 선택: 능력치를 비교하고 고르거나 해금한다 ---------- */
  function chars() {
    const d = D(), i = look == null ? d.char : look, c = BR.CHARS[i], own = d.own[i], st = statsOf(i), mine = statsOf(d.char), hop = bars.i !== i, me = i === d.char, N = BR.CHARS.length;
    const cmp = (a, b) => me ? '' : (x => x > .001 ? '<u class="up">▲</u>' : x < -.001 ? '<u class="dn">▼</u>' : '')((a.cmp == null ? a.v : a.cmp) - (b.cmp == null ? b.v : b.cmp));
    show('chars', '<div id="title" class="sel"><i class="hill"></i><div class="t-top"><button class="round back" data-a="close" aria-label="' + t('home2') + '"><svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8" fill="none" stroke="#e8304a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></button><h2>' + t('pickHero') + '</h2>' + purse() + '</div><div class="t-main"><div class="stagebox"><div class="who' + (own ? '' : ' lock') + (hop ? ' hop' : '') + '">' + danceHtml(i) + (own ? heartBar(d.bond[i]) : '') + '</div>' +
      '<div class="stat"><h2>' + (own ? esc(BR.nameOf(i)) : t('c_' + c.id)) + '</h2><p>' + t('cd_' + c.id) + '</p>' + st.map((x, n) => '<div class="sb"><b>' + t('st_' + x.k) + '</b><span><i style="background:' + x.col + '"></i><i class="plus"></i>' + (x.x ? '<i class="shd"></i>' : '') + '</span><em>' + cmp(x, mine[n]) + x.v + (x.tail || '') + '</em></div>').join('') + '<div class="fv">' + ICON.rate + t('feverSkill', { n: '' }) + '<b>' + t('fv_' + c.fever) + '</b></div>' + (own ? '<button class="btn gold up' + (canShop() ? ' dot' : '') + '" data-a="shop">' + ICON.shop + t('boost') + '</button>' : '') + '</div></div>' +
      '<div class="cast">' + BR.CHARS.map((q, n) => '<button data-a="look:' + n + '" class="' + (d.own[n] ? '' : 'lock') + (n === d.char ? ' mine' : '') + (!d.own[n] && d.coins >= q.cost ? ' dot' : '') + '" aria-pressed="' + (n === i) + '" aria-label="' + t('c_' + q.id) + '"><img src="' + I(q.art + '_front') + '" alt="">' + (d.own[n] ? '' : '<small>' + coin + fmt(q.cost) + '</small>') + '</button>').join('') + '</div>' +
      (own ? '<button class="btn wide ' + (me ? 'sel-on' : 'main') + '" data-a="choose">' + (me ? ICON.check : '') + t(me ? 'chosen' : 'choose') + '</button>' : '<button class="btn gold wide buy" data-a="buy"><s style="width:' + Math.min(100, d.coins / c.cost * 100) + '%"></s>' + coin + '<span>' + (d.coins >= c.cost ? t('unlock', { n: fmt(c.cost) }) : fmt(d.coins) + ' / ' + fmt(c.cost)) + '</span></button>') + '</div></div>', Object.assign(closeTo(title), {
      look: n => { look = +n; click(); chars(); }, shop: () => { click(); shop(chars); }, together: () => { d.char = i; BR.save.write(); click(); d.bond[i].met ? together() : meet(i); }, choose: () => { d.char = i; BR.save.write(); greet = 'hi'; click('pick'); title(); },
      buy: () => { if (!BR.save.spend(c.cost)) { click('deny'); return toast(t('needCoins', { n: fmt(c.cost - d.coins) })); } d.own[i] = true; d.char = i; BR.save.write(); click('evolve'); greet = 'hi'; d.bond[i].met ? title() : meet(i); }
    }), title);
    /* 막대는 직전 값에서 새 값으로 움직인다 */
    const el = [...scr.querySelectorAll('.sb span')], set = w => el.forEach((e, n) => [...e.children].forEach((q, m) => { q.style.width = ((w[n] || [])[m] || 0) + '%'; })), to = st.map(x => [x.b, x.s, x.x || 0].map(v => v / x.max * 100));
    set(bars.w || []); bars = { i, w: to }; requestAnimationFrame(() => requestAnimationFrame(() => set(to))); setTimeout(() => { if (cur === 'chars' && el[0] && el[0].isConnected) set(to); }, 120);
    dance(); bindWho(i, own && !!d.bond[i].met, dir => { look = (i + dir + N) % N; click(); chars(); });
  }
  const day = () => BR.rank.utcDay();
  /* ---------- 세계 랭킹 ---------- */
  let rkReq = 0;
  function ranking(kind) {
    kind = kind || BR.BOARDS[D().clearLv]; const tabs = BR.BOARDS.slice(0, D().clearLv > 2 ? 4 : 3), n = ++rkReq, d = D(), body = h => { const b = scr.querySelector('#rkBody'); if (b && n === rkReq) b.innerHTML = h; };
    show('rank', sheet(t('rank'), '<div class="nick"><label for="nick">' + t('nick') + '</label><input id="nick" type="text" maxlength="12" autocomplete="off" value="' + esc(d.nick) + '"><button class="btn sky" data-a="nick">' + t('save') + '</button></div><div class="seg tabs">' + tabs.map(k => '<button data-a="tab:' + k + '" aria-pressed="' + (k === kind) + '">' + t(k) + '</button>').join('') + '</div><div id="rkBody" aria-live="polite"><p class="muted center pad">' + t('rankWait') + '</p></div>'), Object.assign(closeTo(title), {
      tab: k => { click(); ranking(k); }, retry: () => { click(); ranking(kind); },
      nick: () => { const v = scr.querySelector('#nick').value.trim().slice(0, 12); if (!v) return click('deny'); d.nick = v; BR.save.write(); click('buy'); toast(t('saved')); if (BR.rank.on) BR.rank.rename(v).then(x => { d.nick = x; BR.save.write(); if (cur === 'rank') ranking(kind); }).catch(() => {}); }
    }), title);
    const row = (e, r) => '<div class="rk' + (e.me ? ' me' : '') + (r < 4 ? ' m' + r : '') + '"><i>' + r + '</i><img src="' + I((BR.CHARS[e.char] || BR.CHARS[0]).art + '_front') + '" alt=""><b>' + esc(e.nickname) + '</b><span>' + fmt(e.score) + '</span></div>';
    if (!BR.rank.on) return body('<p class="muted center pad">' + t('rankOff') + '</p>');
    /* 맨 위에 내 순위(스크롤해도 붙어 있다), 그 아래 50위까지, 순위표 밖이면 내 앞뒤 사람까지 */
    const draw = b => {
      let r = 0, last = null; const m = b.mine, all = Math.max(b.total, b.top.length, m ? m.rank : 0), rows = b.top.map((e, i) => { if (e.score !== last) { r = i + 1; last = e.score; } return row(e, r); }).join('');
      const next = m && (m.above ? (m.above.me ? '' : t('rankUp', { who: '\u2068' + esc(m.above.nickname) + '\u2069', n: fmt(m.above.score - m.score + 1) })) : t('rankTop'));
      const card = '<div class="rkmine">' + ICON.trophy + (m ? '<span><b>' + t('rkMine', { n: fmt(m.rank) }) + '</b>' + (next ? '<small>' + next + '</small>' : '') + '</span><em>' + (all >= 10 ? '<b>' + t('rkPct', { n: Math.max(1, Math.ceil(m.rank / all * 100)) }) + '</b>' : '') + '<small>' + t('players', { n: fmt(all) }) + '</small></em>' : '<span><b>' + t('rkNone') + '</b><small>' + t('players', { n: fmt(all) }) + '</small></span>') + '</div>';
      body(b.top.length ? card + rows + (b.near && b.near.length ? '<div class="gap"></div>' + b.near.map(e => row(e, e.rank)).join('') : '') : '<p class="muted center pad">' + t('rankEmpty') + '</p>');
    };
    if (seenBoard[kind]) draw(seenBoard[kind]);   // 지난번에 본 표를 먼저 보여 주고 새로 받는다
    const ask = left => BR.rank.board(kind).catch(e => left && n === rkReq && cur === 'rank' ? new Promise(ok => setTimeout(ok, 1800)).then(() => ask(left - 1)) : Promise.reject(e));   // 서버가 깨어나는 중이면 두 번 더
    ask(2).then(b => { keepBoard(kind, b); draw(b); }).catch(() => body('<p class="muted center pad">' + t('rankOff') + '</p><button class="btn sky wide" data-a="retry">' + t('retry') + '</button>'));
  }
  const seenBoard = {};
  /* 홈 위쪽의 무한 모드 내 순위(숫자만). 받아 둔 값을 먼저 보여 주고 새로 받는다. 무한 모드를 열기 전에는 보이지 않는다 */
  let rankAt = -1e9, endNo = 0;   // endNo 0 = 아직 기록이 없거나 받기 전
  const endRank = () => endNo ? fmt(endNo) : '-';
  function keepBoard(kind, b) { seenBoard[kind] = b; if (kind !== 'endless') return; endNo = b.mine ? b.mine.rank : 0; rankAt = performance.now(); const e = scr.querySelector('#endRank'); if (e) e.textContent = endRank(); }
  function syncRank(left = 2) {
    if (!BR.rank.on || D().clearLv < 3 || performance.now() - rankAt < 20000) return; const at = rankAt = performance.now();
    BR.rank.board('endless').then(b => keepBoard('endless', b)).catch(() => { if (rankAt === at) rankAt = -1e9; if (left) setTimeout(() => { if (cur === 'title') syncRank(left - 1); }, 2500); });   // 서버가 깨어나는 중이면 두 번 더
  }
  /* 무한 모드 기록을 올렸으면 받아 둔 순위는 옛것이다. 이번 점수의 자리가 더 높으면 바로 바꾸고, 홈에서 다시 받는다 */
  function ranked(o) { if (!o || o.kind !== 'endless') return; if (!endNo || o.rank < endNo) endNo = o.rank; rankAt = -1e9; if (cur === 'title') syncRank(); }
  /* 결과 화면의 순위 줄 */
  function rankLine(o) {
    const b = scr.querySelector('#rkLine'); if (!b) return; if (!o) { b.textContent = t('rankWait'); return; } if (o === 'off') { b.remove(); return; }
    const x = o; b.className = 'rkline hot'; b.innerHTML = ICON.trophy + '<span><b>' + (o.kind === 'endless' ? t('rankIs', { n: fmt(x.rank) }) : t('rankIn', { m: t(o.kind), n: fmt(x.rank) })) + '</b><small>' + (x.above ? (x.above.me ? t('nBest', { n: fmt(x.above.score - o.score) }) : t('rankUp', { who: '\u2068' + esc(x.above.nickname) + '\u2069', n: fmt(x.above.score - o.score + 1) })) : t('rankTop')) + '</small></span>';
  }
  /* ---------- 행운 상자: 멈춘 결과를 하나씩 보여 준다 ---------- */
  function lucky(L, done) {
    let i = 0, over = false; const timers = [], wait = (f, ms) => timers.push(setTimeout(f, ms));
    show('lucky', '<div class="dim lucky n' + L.n + '" data-a="skip"><h2>' + t('lucky') + '</h2><div class="box"><img src="' + I('item_gift') + '" alt=""></div><div class="slots">' + L.got.map(() => '<div class="slot"><span></span><b>&nbsp;</b></div>').join('') + '</div><p class="purse" style="visibility:hidden">' + coin + '<span>+' + L.coins + '</span></p><button class="btn main" data-a="go" hidden>' + t('tapOn') + '</button></div>', { skip: () => { if (!over && i > 0) while (i < L.n) open(true); }, go: () => { if (!over) return; timers.forEach(clearTimeout); done(); } });
    const slots = [...scr.querySelectorAll('.slot')], pool = Object.keys(BR.UPS).filter(k => k !== 'purse');
    slots.forEach((s, j) => { s.hidden = j > 0; });
    let spin = 0; const roll = setInterval(() => { if (cur !== 'lucky' || over) return clearInterval(roll); const s = slots[i]; if (s && !s.classList.contains('hit')) { s.firstChild.innerHTML = upIcon(pool[spin % pool.length]); BR.snd.play('tick', { chain: spin++ }); } }, 75);
    function open(fast) {
      const s = slots[i], k = L.got[i]; if (!s) return; s.hidden = false; s.classList.add('hit'); s.style.setProperty('--cc', UP_COL[k]); s.firstChild.innerHTML = upIcon(k); s.lastChild.textContent = t('u_' + k); BR.snd.play('reveal', { n: i * 2 }); i++;
      if (i < L.n) { slots[i].hidden = false; if (!fast) wait(() => open(), 520); return; }
      over = true; scr.querySelector('.lucky .purse').style.visibility = 'visible'; if (L.n > 1) { scr.querySelector('.lucky h2').textContent = t('lucky' + L.n); scr.querySelector('.lucky').classList.add('jack'); BR.snd.play('jackpot'); BR.render.party(); BR.render.party(); }
      wait(() => { const b = scr.querySelector('[data-a=go]'); if (b && cur === 'lucky') { b.hidden = false; if (UI.keys) b.focus(); } }, fast ? 150 : 350);
    }
    wait(() => open(), 900);
  }
  const canShop = () => Object.keys(BR.SHOP).some(k => { const s = BR.SHOP[k], l = D().shop[k]; return l < s.max && s.gate[l] <= D().clearLv && D().coins >= s.cost[l]; });
  const closeTo = fn => ({ close: () => { click('uiback'); fn(); } });

  const gain = (k, l) => k === 'guard' ? (l ? t('secs', { n: Math.round(BR.guardSec(0, l) * 10) / 10 }) : t('none')) : k === 'life' ? '+' + l : '+' + Math.round(l * BR.SHOP[k].step * 100) + '%';
  function shop(from) {
    const d = D(), IC = { power: UP_ART.dmg, life: 'item_heart', luck: 'item_gold', guard: UP_ART.guard, fever: UP_ART.fever }; from = from || title;
    show('shop', sheet(t('shop'), Object.keys(BR.SHOP).map(k => { const s = BR.SHOP[k], l = d.shop[k], shut = l < s.max && s.gate[l] > d.clearLv; return '<div class="row"><div class="tile">' + (IC[k] ? '<img src="' + I(IC[k]) + '" alt="">' : ICON.magnet) + '</div><div class="g"><b>' + t('s_' + k) + '</b><small>' + t('sd_' + k) + '</small><small class="now">' + gain(k, l) + (l < s.max ? ' → <b>' + gain(k, l + 1) + '</b>' : '') + '</small><div class="pips">' + '<i class="on"></i>'.repeat(l) + '<i></i>'.repeat(s.max - l) + '</div></div>' + (l >= s.max ? '<button class="btn" disabled>' + t('maxed') + '</button>' : shut ? '<button class="btn shut" data-a="shut:' + s.gate[l] + '">' + ICON.lock + t('gate', { n: t(BR.DIFFS[s.gate[l] - 1]) }) + '</button>' : '<button class="btn gold" data-a="buy:' + k + '">' + coin + fmt(s.cost[l]) + '</button>') + '</div>'; }).join(''), purse()), Object.assign(closeTo(from), {
      shut: n => { click('deny'); toast(t('lockBy', { n: t(BR.DIFFS[n - 1]) })); }, buy: k => { const c = BR.SHOP[k].cost[d.shop[k]]; if (!BR.save.spend(c)) { click('deny'); return toast(t('needCoins', { n: fmt(c - d.coins) })); } d.shop[k]++; BR.save.write(); click('buy'); shop(from); }
    }), from);
  }
  const mTxt = m => t('m_' + m.k, { n: fmt(m.n) });
  /* 보상 받는 순간: 코인이 튀어 올라 흩어지고 소리가 이어진다 */
  function shower(el, n) {
    const s = $('#stage').getBoundingClientRect(), r = el.getBoundingClientRect(); for (let k = 0; k < n; k++) { const m = new Image(); m.src = I(k % 5 === 4 ? 'item_gold' : 'item_coin'); m.className = 'cn'; m.style.left = r.left - s.left + r.width / 2 + 'px'; m.style.top = r.top - s.top + r.height / 2 + 'px'; const a = Math.random() * 6.28, q = 90 + Math.random() * 230; m.style.setProperty('--x', 'calc(var(--u)*' + Math.cos(a) * q + ')'); m.style.setProperty('--y', 'calc(var(--u)*' + (Math.sin(a) * q - 120) + ')'); m.style.animationDelay = k * .018 + 's'; $('#stage').append(m); setTimeout(() => m.remove(), 1500); }
    for (let k = 0; k < 7; k++) setTimeout(() => BR.snd.play('coin', { chain: k }), k * 75);
  }
  const misHtml = (m, k) => { const ok = m.done >= m.n; return '<div class="mis' + (m.got ? ' got' : ok ? ' ready' : '') + '"><div class="g"><b>' + mTxt(m) + '</b><div class="bar"><i style="width:' + m.done / m.n * 100 + '%"></i></div><small>' + fmt(m.done) + ' / ' + fmt(m.n) + '</small></div>' + (m.got ? '<span class="stamp">' + t('got') + '</span>' : ok ? '<button class="btn gold" data-a="claim:' + k + '">' + coin + m.pay + ' ' + t('get') + '</button>' : '<div class="purse">' + coin + m.pay + '</div>') + '</div>'; };
  const claim = (k, b, again) => { const v = BR.save.claimMission(+k); if (!v) return; shower(b, 14); BR.snd.play('bondup'); toast(t('coins') + ' +' + v); again(); };
  function missions(tab) {
    tab = tab || 'mis'; const d = D(), s = d.stats, chest = BR.save.canChest();
    const body = {
      mis: () => d.mis.map(misHtml).join('') + '<div class="chest' + (chest ? ' ready' : '') + '"><img src="' + I('item_gift') + '" alt=""><div class="g"><b>' + t('chest') + '</b><small>' + t('chestSub') + '</small><div class="pips">' + d.mis.map(m => '<i class="' + (m.got ? 'on' : '') + '"></i>').join('') + '</div></div>' + (chest ? '<button class="btn main" data-a="chest">' + t('openChest') + '</button>' : '<div class="purse">' + coin + BR.CHEST(d.misLv) + '</div>') + '</div>',
      ach: () => '<div class="achs">' + BR.ACH.map(a => { const ok = d.ach.includes(a.id); return '<div class="' + (ok ? 'ok' : '') + '"><b>' + t('a_' + a.id) + '</b><div class="bar"><i style="width:' + (ok ? 100 : Math.min(100, s[a.k] / a.n * 100)) + '%"></i></div><small>' + (ok ? t('got') : coin + a.pay) + '</small></div>'; }).join('') + '</div>',
      evo: () => Object.keys(BR.EVOS).map(k => '<div class="row dex' + (d.evos.includes(k) ? '' : ' no') + '">' + evoIcon(k) + '<div class="g"><b>' + (d.evos.includes(k) ? t('e_' + k) : '? ? ?') + '</b><small>' + (d.evos.includes(k) ? t('ed_' + k) : evoNeed(k)) + '</small></div></div>').join(''),
      rec: () => '<div class="grid">' + [['r_runs', fmt(s.runs)], ['r_time', BR.fmtTime(s.time)], ['r_kills', fmt(s.kills)], ['r_bosses', fmt(s.bosses)], ['r_trees', fmt(s.trees)], ['r_clears', fmt(s.clears)]].concat(BR.BOARDS.map(k => [k, fmt(d.bests[k])])).map(x => '<div><small>' + t(x[0]) + '</small>' + x[1] + '</div>').join('') + '</div>'
    }[tab]();
    show('missions', sheet(tab === 'mis' ? t('misLv', { n: d.misLv + 1 }) : t('missions'), tabBar([['mis', 'missions'], ['ach', 'ach'], ['evo', 'tabEvo'], ['rec', 'records']], tab) + body, purse()), Object.assign(closeTo(title), {
      tab: k => { click(); missions(k); }, claim: (k, b) => claim(k, b, missions), chest: (_, b) => { const v = BR.save.claimChest(); if (!v) return; shower(b, 34); BR.snd.play('jackpot'); toast(t('chest') + ' +' + v); missions(); }
    }), title);
  }
  function calendar() {
    const d = D(), can = BR.save.canClaim(), n = d.cal.n % 7, got = can ? n : (n === 0 && d.cal.n > 0 ? 7 : n);
    show('calendar', sheet(t('calendar'), '<p class="muted center">' + t('calSub') + '</p><div class="cal">' + BR.CALENDAR.map((c, i) => '<div class="' + (i < got ? 'done' : can && i === n ? 'now' : '') + '">' + t('day', { n: i + 1 }) + '<img src="' + I(i === 6 ? 'item_gift' : 'item_coin') + '" alt="">' + c + (i < got ? '<span class="ck">' + ICON.check + '</span>' : '') + '</div>').join('') + '</div><button class="btn ' + (can ? 'main' : '') + ' wide" data-a="claim" ' + (can ? '' : 'disabled') + '>' + t(can ? 'claim' : 'claimed') + '</button>', purse()), Object.assign(closeTo(title), {
      claim: () => { const v = BR.save.claim(); if (v) { click('gift'); toast(t('coins') + ' +' + v); } calendar(); }
    }), title);
  }
  function credits(back) {
    show('credits', sheet(t('set_credit'), '<p class="center">Kevin MacLeod (incompetech.com)</p><p class="muted center">Creative Commons: By Attribution 4.0<br><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">creativecommons.org/licenses/by/4.0</a><br>' + t('cr_edit') + '</p>' + BR.BGM_CREDITS.map(c => '<div class="row"><div class="g"><b>' + c[0] + '</b><small>' + t(c[2]) + '</small></div></div>').join('') + (BR.VERSE ? '<div class="row"><div class="g"><b>VARCO Sound</b><small>' + t('cr_varco') + '</small></div></div>' : '')), closeTo(back), back);
  }
  function settings(from) {
    const s = D().set, seg = (k, opts) => '<div class="seg">' + opts.map(o => '<button data-a="set:' + k + '=' + o[0] + '" aria-pressed="' + (String(s[k]) === String(o[0])) + '">' + o[1] + '</button>').join('') + '</div>', row = (l, c, n) => '<div class="row"><div class="g"><b>' + t(l) + '</b>' + (n ? '<small>' + t(n) + '</small>' : '') + '</div>' + c + '</div>';
    const rng = k => '<input type="range" min="0" max="1" step="0.05" value="' + s[k] + '" style="--v:' + s[k] * 100 + '%" data-r="' + k + '" aria-label="' + t('set_' + k) + '">', onoff = k => seg(k, [['true', t('on')], ['false', t('off')]]);
    show('settings', sheet(t('settings'), row('set_music', rng('music')) + row('set_sfx', rng('sfx')) + row('set_amb', rng('amb')) + row('set_sens', seg('sens', [[1, 'x1'], [1.3, 'x1.3'], [1.7, 'x1.7']])) + row('set_clear', onoff('clear')) + row('set_shake', onoff('shake')) + row('set_haptic', onoff('haptic')) + row('set_lang', seg('lang', [['ko', '한국어'], ['en', 'English']])) + (BR.main && BR.main.R ? '' : row('replay', '<button class="btn sky" data-a="replay">' + ICON.book + t('see') + '</button>')) + (BR.cloud.on ? row('set_cloud', '<b class="cloudst">' + t(BR.cloud.state()) + '</b>', BR.cloud.guest ? 'cl_guest' : '') : '') + row('set_credit', '<button class="btn sky" data-a="credit">' + ICON.book + t('see') + '</button>') + '<p class="muted center" style="margin-top:calc(var(--u)*16)">' + t('credits') + '<br>v' + BR.VERSION + ' · NJ Studio</p>'), Object.assign(closeTo(from), {
      replay: () => { click(); intro(title); }, credit: () => { click(); credits(() => settings(from)); }, set: v => { const [k, x] = v.split('='); s[k] = x === 'true' ? true : x === 'false' ? false : k === 'sens' ? +x : x; if (k === 'lang') setLang(x); BR.save.write(); const y = scr.querySelector('.body').scrollTop; click(); settings(from); scr.querySelector('.body').scrollTop = y; }
    }), from);
    scr.querySelectorAll('[data-r]').forEach(r => { r.oninput = () => { s[r.dataset.r] = +r.value; r.style.setProperty('--v', r.value * 100 + '%'); BR.snd.unlock(); BR.snd.apply(); }; r.onchange = () => { BR.save.write(); click('coin'); }; });
  }
  function setLang(l) { BR.lang = l; document.documentElement.lang = l; document.title = t('title'); $('#btnUlt span').textContent = t('ult'); $('#btnUlt').setAttribute('aria-label', t('ult')); $('#btnPause').setAttribute('aria-label', t('pause')); }

  /* ---------- 판 안의 화면 ---------- */
  const evoOf = (R, k) => Object.keys(BR.EVOS).find(v => R.evoPart(v, k));
  function pick(R, onPick, onReroll) {
    const at = performance.now(), ok = () => performance.now() - at > 350;   // 드래그하던 손가락이 바로 카드를 누르지 않게
    show('pick', '<div class="dim pick"><h2>' + t('pick') + '</h2><p>' + t('pickSub') + '</p><div class="cards">' + R.choosing.map((k, i) => k.startsWith('evo_') ? '<button class="card evo" style="--cc:#e0a010" data-a="pick:' + i + '"><span class="ico">' + evoIcon(k.slice(4)) + '</span><span><b>' + t('e_' + k.slice(4)) + '<span class="lv">' + t('evoTag') + '</span></b><small>' + t('ed_' + k.slice(4)) + '</small></span></button>' : '<button class="card" style="--cc:' + UP_COL[k] + '" data-a="pick:' + i + '"><span class="ico">' + upIcon(k) + '</span><span><b>' + t('u_' + k) + (k === 'heart' || k === 'purse' ? '' : '<span class="lv">' + (R.ups[k] ? t('lv', { n: R.ups[k] + 1 }) : t('isNew')) + '</span>') + '</b><small>' + t('d_' + k) + '</small>' + (evoOf(R, k) ? '<small class="part">' + t('evoHint') + ': ' + t('e_' + evoOf(R, k)) + '</small>' : '') + '</span></button>').join('') + '</div>' + (R.rerolls > 0 ? '<button class="btn sky" data-a="re">' + t('reroll') + '</button>' : '') + '</div>', { pick: i => { if (ok()) onPick(+i); }, re: () => { if (ok()) { click(); onReroll(); } } });
  }
  const upsList = R => { const a = Object.keys(R.ups).filter(k => R.ups[k] && k !== 'heart' && k !== 'purse'); return a.length ? '<div class="ups">' + Object.keys(R.evo).map(k => '<span class="ev">' + evoIcon(k) + t('e_' + k) + '</span>').join('') + a.map(k => '<span>' + upIcon(k) + t('u_' + k) + ' ' + R.ups[k] + '</span>').join('') + '</div>' : ''; };
  /* 정지: 계속하기가 가장 크고, 판을 끝내는 버튼은 작게 + 한 번 더 묻는다 */
  function pause(R, a, ask) {
    const wrap = (ti, h) => '<div class="dim pz"><section class="sheet" role="dialog" aria-label="' + ti + '"><header><h2>' + ti + '</h2></header><div class="body center">' + h + '</div></section></div>', back = () => { click('uiback'); pause(R, a); };
    if (ask) return show('pause', wrap(t(ask === 'quit' ? 'sureQuit' : 'sureRe'), '<p class="muted">' + t('sureSub') + '</p><button class="btn main wide" data-a="resume">' + t('resume') + '</button><button class="btn wide warn" data-a="yes">' + t(ask === 'quit' ? 'yesQuit' : 'yesRe') + '</button>'), { resume: a.resume, yes: a[ask] }, back);
    const ups = upsList(R), mute = D().set.mute;
    show('pause', wrap(t('pause'), '<p class="muted">' + t('ch_' + R.chap.id) + ' · ' + t('score') + ' ' + fmt(R.score) + '</p><button class="btn main wide" data-a="resume"><svg viewBox="0 0 24 24" class="tri"><path d="M7 4l13 8-13 8z"/></svg>' + t('resume') + '</button>' + (ups ? '<details><summary>' + t('myUps') + '</summary>' + ups + '</details>' : '') + '<div class="two"><button class="btn" data-a="mute">' + SPK(mute) + t(mute ? 'soundOff' : 'soundOn') + '</button><button class="btn" data-a="settings">' + GEAR + t('settings') + '</button><button class="btn" data-a="ask:restart">' + t('restart') + '</button><button class="btn out" data-a="ask:quit">' + t('quit') + '</button></div>'), {
      resume: a.resume, ask: k => { click(); pause(R, a, k); }, settings: () => { click(); settings(() => pause(R, a)); }, mute: () => { D().set.mute = !D().set.mute; BR.save.write(); BR.snd.apply(); pause(R, a); }
    }, a.resume);
  }
  function bondRow(i, b) {
    if (!b || !b.add) return ''; const up = b.lv > b.lv0;
    return '<div class="bondrow' + (up ? ' up' : '') + '"><div class="heartbar"><img src="' + I('item_heart') + '" alt=""><b>' + b.lv + '</b><span><i style="width:' + bondBar(b.to) + '%;--from:' + (up ? 0 : bondBar(b.from)) + '%"></i></span><em>+' + b.add + '</em></div>' + (up ? '<p>' + t('bondUp') + '</p>' : '') + '<div class="got">' + b.gifts.slice(-3).map(q => (q.trail ? '<span>' + giftIcon('trail', q.trail) + t('tr_' + q.trail) + '</span>' : '') + (q.pet ? '<span>' + giftIcon('pet', q.pet) + t('pt_' + q.pet) + '</span>' : '') + (q.story ? '<span>' + ICON.mission + t('newStory') + '</span>' : '')).join('') + '</div></div>';
  }
  function over(R, o, a) {
    const g0 = BR.gradeOf(R.score), next = BR.GRADES.slice().reverse().find(x => x[0] > R.score), lap = R.lap ? ' +' + R.lap : '';
    show('over', '<div class="dim over"><h2 class="' + (o.win ? 'win' : '') + '">' + t(o.win ? 'clear' : 'over') + '</h2>' + '' + '<section class="sheet"><div class="bubble">' + esc(o.line) + '</div><div class="res"><div class="hero"><img src="' + I(R.c.art + '_front') + '" alt="">' + (g0 === 'D' ? '' : '<span class="grade">' + g0 + '</span>') + '</div><div>' + (o.newBest ? '<span class="tag">' + t('newBest') + '</span>' : '<small class="muted">' + t('best') + ' ' + fmt(o.best) + '</small>') + '<div class="big">' + fmt(R.score) + '</div><small class="muted">' + (next ? t('nextUp', { n: fmt(next[0] - R.score) }) : t('topRank')) + '</small></div></div><div class="grid">' +
      [['reach', t('ch_' + R.chap.id) + lap], ['time', BR.fmtTime(R.t)], ['coins', '+' + fmt(R.coins)]].map(x => '<div' + (String(x[1]).length > 7 ? ' class="long"' : '') + '><small>' + t(x[0]) + '</small>' + x[1] + '</div>').join('') + '</div>' + bondRow(R.charI, o.bond) + (o.nudge.length ? '<div class="nudge">' + o.nudge.map(x => '<p>' + x + '</p>').join('') + '</div>' : '') + '</section><div id="rkLine" class="rkline">' + t('rankWait') + '</div><div class="acts">' +
      (o.revive ? '<button class="btn gold w" data-a="revive">' + coin + t('revive', { n: BR.REVIVE_COST }) + '</button>' : '') +
      '<button class="btn main" data-a="home">' + t('home') + '</button><button class="btn sky" data-a="share">' + t('share') + '</button></div></div>', a, a.home);
  }

  /* ---------- HUD ---------- */
  const el = { hud: $('#hud'), xp: $('#xp i'), hearts: $('#hearts'), orns: $('#orns'), score: $('#score'), combo: $('#combo'), coins: $('#coins span'), road: $('#road'), roadI: $('#road i'), roadB: $('#road b'), bb: $('#bossbar'), lap: $('#lap'), bbN: $('#bossbar span'), bbI: $('#bossbar i'), fever: $('#fever'), feverI: $('#fever i'), dash: $('#btnUlt'), cd: $('#btnUlt circle'), hint: $('#hint'), banner: $('#banner'), toast: $('#toast') };
  const seen = {}, put = (k, v, fn) => { if (seen[k] !== v) { seen[k] = v; fn(v); } };
  const OC = ['#ff4d5e', '#ffd23d', '#38d978', '#4aa8ff', '#ff8ae0'];
  function hud(R) {
    put('score', Math.floor(R.score / 5) * 5, v => el.score.textContent = fmt(v)); put('coins', R.coins, v => el.coins.textContent = fmt(v));
    put('lives', R.lives + '/' + Math.max(R.mode.lives + (R.shop.life || 0), R.lives), v => { const [a, b] = v.split('/').map(Number); el.hearts.innerHTML = ''; el.hearts.className = b > 4 ? 'rows2' : ''; for (let i = 0; i < b; i++) { const m = new Image(); m.src = I('item_heart'); m.alt = ''; if (i >= a) m.className = 'off'; el.hearts.append(m); } });
    put('orn', R.ornaments, v => el.orns.innerHTML = OC.map((c, i) => '<i class="' + (i < v ? 'on' : '') + '" style="--c:' + c + '"></i>').join(''));
    put('combo', R.combo > 2 ? R.combo + '|' + R.mult.toFixed(1) : '', v => { const [c, m] = v.split('|'); el.combo.textContent = v ? c + ' COMBO  x' + m : ''; });
    const boss = R.boss && !R.boss.flee; put('lapline', R.endless ? t('lapLine', { n: R.lap + 1, b: R.bosses }) : '', v => { el.lap.hidden = !v; el.lap.textContent = v; });
    put('boss', boss ? R.boss.id + '|' + (R.endless ? Math.min(R.lap, 3) : 0) : '', v => { el.bb.hidden = !v; el.road.hidden = !!v; if (v) { const [id, l] = v.split('|'); el.bbN.textContent = (l > 0 ? t('lap_' + l) + ' ' : '') + t('boss_' + id); } });
    if (boss) put('bhp', Math.round(R.boss.hp / R.boss.max * 200), v => el.bbI.style.transform = 'scaleX(' + Math.max(0, v / 200) + ')');
    else { put('road', Math.round(Math.min(1, R.phase === 'wave' ? R.chT / R.chap.len : 1) * 100), v => el.roadI.style.width = v + '%'); put('roadb', R.bossId + '|' + (R.endless ? Math.min(R.lap, 3) : 0), v => { const [id, l] = v.split('|'); el.roadB.style.backgroundImage = 'url(' + I(BR.BOSSES[id].art) + ')'; el.roadB.style.filter = ['', 'sepia(1) hue-rotate(60deg) saturate(3)', 'sepia(1) hue-rotate(-18deg) saturate(4)', 'brightness(.5) sepia(1) hue-rotate(-50deg) saturate(6)'][l]; }); }
    const ult = R.feverT > 0 ? R.feverT / R.feverMax : R.fever / 100, full = R.feverT <= 0 && R.fever >= 100; put('fv', Math.round(ult * 100), v => { el.feverI.style.transform = 'scaleX(' + v / 100 + ')'; el.cd.style.strokeDashoffset = 283 * (1 - v / 100); }); put('fvon', full, v => { el.fever.classList.toggle('on', v); el.dash.classList.toggle('ready', v); el.dash.classList.toggle('wait', !v); });
    put('xp', Math.round(Math.min(1, R.xp / R.xpNeed) * 50), v => el.xp.style.transform = 'scaleX(' + v / 50 + ')');
  }
  let toastT = 0, toasts = [];
  function toast(s) { toasts.push(s); if (toasts.length > 4) toasts.shift(); if (!toastT) nextToast(); }
  function nextToast() { const s = toasts.shift(); if (s == null) { toastT = 0; return; } el.toast.textContent = s; el.toast.classList.add('on'); toastT = setTimeout(() => { el.toast.classList.remove('on'); toastT = setTimeout(nextToast, 220); }, 1500); }
  function banner(big, small, cls) { el.banner.innerHTML = '<div class="' + (cls || '') + (big.length > 9 ? ' long' : '') + '">' + (small ? '<small>' + small + '</small>' : '') + '<strong>' + big + '</strong></div>'; }
  function hint(s) { el.hint.textContent = s || el.hint.textContent; el.hint.classList.toggle('on', !!s); }

  const UI = BR.ui = {
    /* 강화 아이콘을 게임 화면(캔버스)에서도 쓴다 */
    upSrc: k => UP_ART[k] ? I(UP_ART[k]) : 'data:image/svg+xml,' + encodeURIComponent(ICON[k].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="192" height="192" ')), upCol: k => UP_COL[k],
    set greet(v) { greet = v; }, ending, difficulty, keys: false, title, pick, lucky, ranking, rankLine, ranked, syncRank, pause, over, hide, hud, toast, banner, hint, setLang, missionText: mTxt, get cur() { return cur; },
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
