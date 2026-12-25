/* 진행을 Verse8 서버에도 저장한다. 아이폰은 Verse8 안에서 기기 저장이 지워지므로 서버 것이 진짜 기록이다.
   BR.VERSE가 비어 있으면 아무 일도 하지 않는다. 서버에 못 붙어도 게임은 기기 저장으로 그대로 돌아가고, 붙는 대로 합친다.
   base = 서버와 마지막으로 같았던 저장. 양쪽이 다르면 base에서 달라진 만큼만 서버 기록에 더한다. */
'use strict';
(function (g) {
  const BR = g.BR, S = BR.save, KEY = 'bananaRun2Cloud', WAIT = 1200, SOON = 120, BACK = [3, 8, 20, 45, 90];
  const copy = v => JSON.parse(JSON.stringify(v)), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), plain = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const parse = s => { try { return JSON.parse(s); } catch (e) { return null; } };
  let m = null, on = false, busy = false, pulled = false, fails = 0, timer = 0, hidAt = 0, sentAt = 0, leaving = false, opened = null;

  /* ---------- 합치기 ---------- */
  const later = (a, b) => a > b ? a : b, first = (a, b) => !a ? b : !b ? a : a < b ? a : b;
  function merge(b, x, s) {   // b 마지막으로 같았던 것, x 이 기기, s 서버
    const o = copy(s), add = (p, q, r) => Math.max(0, r + q - p), pick = (p, q, r) => same(p, q) ? r : q, name = (p, q, r) => !p && r ? r : pick(p, q, r);
    let coins = s.coins + x.coins - b.coins;
    for (const k in o.stats) o.stats[k] = add(b.stats[k], x.stats[k], s.stats[k]);
    for (const k of ['best', 'bestTime', 'bestCh', 'clearLv', 'story', 'learned']) o[k] = Math.max(x[k], s[k]);
    for (const k in o.bests) o.bests[k] = Math.max(x.bests[k], s.bests[k]);
    /* 강화와 캐릭터는 높은 쪽. 양쪽에서 똑같은 것을 샀으면 한 번 값은 돌려준다 */
    for (const k in o.shop) { o.shop[k] = Math.max(x.shop[k], s.shop[k]); for (let l = b.shop[k]; l < Math.min(x.shop[k], s.shop[k]); l++) coins += BR.SHOP[k].cost[l]; }
    o.own = s.own.map((v, i) => { if (v && x.own[i] && !b.own[i]) coins += BR.CHARS[i].cost; return v || x.own[i]; });
    o.coins = Math.max(0, coins); o.char = pick(b.char, x.char, s.char); o.nick = name(b.nick, x.nick, s.nick); o.dud = pick(b.dud, x.dud, s.dud);
    for (const k of ['evos', 'ach']) o[k] = s[k].concat(x[k].filter(v => !s[k].includes(v)));
    if (x.daily.day === s.daily.day) o.daily.best = Math.max(x.daily.best, s.daily.best); else if (x.daily.day > s.daily.day) o.daily = copy(x.daily);
    o.cal = { n: x.cal.day === s.cal.day ? Math.max(x.cal.n, s.cal.n) : add(b.cal.n, x.cal.n, s.cal.n), day: later(x.cal.day, s.cal.day) };
    const mine = !same([x.mis, x.misLv], [b.mis, b.misLv]), theirs = !s.mis || !same([s.mis, s.misLv], [b.mis, b.misLv]);
    if (!s.mis || (mine && (!theirs || x.misLv > s.misLv))) { o.mis = copy(x.mis); o.misLv = x.misLv; }
    for (const k in o.set) o.set[k] = pick(b.set[k], x.set[k], s.set[k]);
    o.bond = s.bond.map((r, i) => {
      const p = b.bond[i], q = x.bond[i], log = {}; for (const [k, d] of r.log.concat(q.log)) log[k] = first(log[k], d);
      return { name: name(p.name, q.name, r.name), met: first(q.met, r.met), last: later(q.last, r.last), xp: add(p.xp, q.xp, r.xp), runs: add(p.runs, q.runs, r.runs), days: add(p.days, q.days, r.days), bosses: add(p.bosses, q.bosses, r.bosses), best: Math.max(q.best, r.best), wear: { trail: pick(p.wear.trail, q.wear.trail, r.wear.trail), pet: pick(p.wear.pet, q.wear.pet, r.wear.pet) }, log: Object.entries(log) };
    });
    return S._normalize(o);
  }
  /* 화면들이 저장을 붙들고 있으므로 통째로 바꾸지 않고 안의 값만 갈아 끼운다 */
  function put(t, s) { for (const k in s) if (plain(t[k]) && plain(s[k])) put(t[k], s[k]); else if (k === 'bond') s.bond.forEach((b, i) => put(t.bond[i], b)); else t[k] = s[k]; }
  function adopt(s) { const old = copy(S.d); put(S.d, s); if (!S.d.mis) S.d.mis = old.mis; S.write(); if (BR.main && BR.main.synced) BR.main.synced(old); }

  /* ---------- 서버와 맞추기 ---------- */
  const keep = () => { try { g.localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { /* 이번 접속 동안만 기억 */ } };
  const blank = () => Object.assign(S._normalize({}), { nick: S.d.nick, mis: copy(S.d.mis), misLv: S.d.misLv });
  const dirty = () => !same(S.d, m.base);
  function take(r) {
    const s = r.save ? S._normalize(parse(r.save)) : null, moved = m.id !== null && m.id !== r.id;
    if (moved && !m.guest && !s) adopt(S.blank());   // 다른 사람이 로그인했던 기록은 넘겨주지 않는다
    if (moved && s) { adopt(s); m.base = copy(S.d); }
    else if (moved || !s) m.base = blank();          // 처음 온 계정: 이 기기의 기록(손님으로 하던 것 포함)을 올린다
    else if (r.rev !== m.rev) {
      const mineWas = m.pend.find(p => p.by === r.by);   // 저장은 됐는데 답만 못 받은 경우
      if (mineWas) m.base = parse(mineWas.save); else { adopt(merge(m.base, S.d, s)); m.base = s; if (!s.mis) s.mis = copy(S.d.mis); }
    }
    if (moved || r.rev !== m.rev) m.pend = []; m.id = r.id; m.guest = r.guest; m.rev = r.rev; keep();
  }
  async function push() {
    const save = JSON.stringify(S.d), by = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    m.pend = m.pend.slice(-3).concat({ by, save }); keep(); sentAt = Date.now();
    const r = await BR.rank.call('putSave', [save, m.rev, by]);
    if (r.conflict) take(r); else { m.base = parse(save); m.rev = r.rev; m.pend = []; keep(); }
  }
  async function run() {
    if (!on || busy) return; busy = true; clearTimeout(timer); timer = 0;
    try {
      if (!pulled) { take(await BR.rank.call('loadSave')); pulled = true; }
      for (let i = 0; i < 4 && dirty(); i++) await push();
      fails = 0;
    } catch (e) { timer = setTimeout(run, BACK[Math.min(fails++, BACK.length - 1)] * 1000); }
    busy = false; if (pulled && opened) opened(); if (!timer && dirty()) timer = setTimeout(run, gap()); show();
  }
  const gap = () => Math.max(SOON, sentAt + WAIT - Date.now());   // 구매 직후 닫아도 남도록 거의 바로 보내되, 잇달아 바뀌면 모아서
  const show = () => { const e = g.document && document.querySelector('.cloudst'); if (e) e.textContent = BR.t(C.state()); };
  const C = BR.cloud = {
    get on() { return on; }, get guest() { return !!m && m.guest; }, state: () => pulled && !dirty() ? 'cl_ok' : 'cl_wait',
    /* 저장을 읽은 바로 뒤에 한 번 부른다 */
    start() {
      on = !!BR.VERSE; if (!on) return; const o = S.fresh ? null : parse((() => { try { return g.localStorage.getItem(KEY); } catch (e) { return null; } })());
      m = plain(o) && plain(o.base) && Array.isArray(o.pend) ? Object.assign(o, { base: Object.assign(S._normalize(o.base), o.base.mis ? {} : { mis: copy(S.d.mis) }) }) : { id: null, guest: false, rev: 0, base: S.fresh ? copy(S.d) : blank(), pend: [] };
      if (g.document) {
        const back = () => { if (hidAt && Date.now() - hidAt > 30000) pulled = false; hidAt = 0; if (!pulled || dirty()) { fails = 0; run(); } };
        document.addEventListener('visibilitychange', () => { if (document.hidden) { hidAt = Date.now(); if (dirty()) run(); } else back(); }); g.addEventListener('online', back);
        g.addEventListener('pagehide', () => { leaving = true; if (dirty()) run(); }); g.addEventListener('pageshow', () => { leaving = false; });
      }
      run();
    },
    /* 첫 화면 전에 서버 기록을 기다린다. 이 기기에 기록이 없으면 조금 더 오래 */
    ready: () => !on || pulled ? Promise.resolve() : new Promise(ok => { opened = ok; setTimeout(ok, S.fresh ? 9000 : 2500); }),
    /* 저장할 때마다 불린다. 화면이 가려지는 중이면 바로 보낸다 */
    touch() { if (!on || !m || busy || !dirty()) return; if (leaving || (g.document && document.hidden)) run(); else if (!timer) timer = setTimeout(run, gap()); },
    _merge: merge, _run: run
  };
})(typeof window !== 'undefined' ? window : globalThis);
