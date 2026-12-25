/* 저장: 한 키(bananaRun2)에 모두 담는다. 깨진 값은 기본값으로 고치고, 1.x 기록은 한 번만 이어받는다. */
'use strict';
(function (g) {
  const BR = g.BR, KEY = 'bananaRun2';
  let mem = null;
  const raw = k => { try { return g.localStorage.getItem(k); } catch (e) { return null; } };
  const parse = s => { try { return JSON.parse(s); } catch (e) { return null; } };
  const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {};
  const int = (v, d, a, b) => typeof v === 'number' && isFinite(v) ? BR.clamp(Math.floor(v), a, b) : d;
  const BIG = 999999999;
  const dayKey = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

  function normalize(o) {
    o = obj(o);
    const st = obj(o.stats), se = obj(o.set), sh = obj(o.shop), cal = obj(o.cal), stats = {}, shop = {};
    for (const k of ['runs', 'time', 'kills', 'bosses', 'trees', 'clears', 'hardClears', 'coinTotal']) stats[k] = int(st[k], 0, 0, BIG);
    for (const k in BR.SHOP) shop[k] = int(sh[k], 0, 0, BR.SHOP[k].max);
    const own = BR.CHARS.map((c, i) => i === 0 || !!(Array.isArray(o.own) && o.own[i]));
    let ch = int(o.char, 0, 0, BR.CHARS.length - 1); if (!own[ch]) ch = 0;
    const clearLv = int(o.clearLv, stats.hardClears ? 3 : stats.clears ? 2 : 0, 0, 3), want = BR.DIFFS.indexOf(se.diff);
    const vol = (v, d) => typeof v === 'number' && isFinite(v) ? BR.clamp(v, 0, 1) : d;
    return {
      v: 2, coins: int(o.coins, 0, 0, BIG), best: int(o.best, 0, 0, BIG), bestTime: int(o.bestTime, 0, 0, 86400), bestCh: int(o.bestCh, 0, 0, 9999),
      own, char: ch, clearLv, bests: BR.BOARDS.reduce((m, k) => (m[k] = int(obj(o.bests)[k], 0, 0, BIG), m), {}), story: int(o.story, 0, 0, 1), bond: bonds(o, own, ch), shop, stats, nick: typeof o.nick === 'string' ? o.nick.slice(0, 12) : '', dud: int(o.dud, 0, 0, 99), evos: Array.isArray(o.evos) ? Object.keys(BR.EVOS).filter(k => o.evos.includes(k)) : [],
      daily: { day: typeof obj(o.daily).day === 'string' ? o.daily.day : '', best: int(obj(o.daily).best, 0, 0, BIG) }, ach: Array.isArray(o.ach) ? o.ach.filter(id => BR.ACH.some(a => a.id === id)) : [],
      cal: { n: int(cal.n, 0, 0, BIG), day: typeof cal.day === 'string' ? cal.day : '' },
      mis: validMissions(o.mis), misLv: int(o.misLv, 0, 0, 999), learned: int(o.learned, 0, 0, 1),
      set: {
        diff: want >= 0 && want <= clearLv ? se.diff : BR.DIFFS[Math.min(2, clearLv)], music: vol(se.music, .7), sfx: vol(se.sfx, .9), amb: vol(se.amb, .7), mute: se.mute === true,
        sens: [1, 1.3, 1.7].includes(se.sens) ? se.sens : 1.3, haptic: se.haptic !== false, shake: se.shake !== false, clear: se.clear === true,
        lang: se.lang === 'en' || se.lang === 'ko' ? se.lang : null
      }
    };
  }
  /* 정: 캐릭터마다 이름, 만난 날, 함께한 기록 */
  function bonds(o, own, ch) {
    const old = !Array.isArray(o.bond), st = obj(o.stats), G = BR.BOND.gifts;
    return BR.CHARS.map((c, i) => {
      const b = old ? (i === ch ? { xp: Math.min(200, int(st.time, 0, 0, BIG) / 10), runs: st.runs, best: o.best } : {}) : obj(o.bond[i]), xp = int(b.xp, 0, 0, BIG), lv = BR.bondLv(xp), w = obj(b.wear), str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
      const wear = k => Object.keys(G).some(l => +l <= lv && G[l][k] === w[k]) ? w[k] : '';
      return { name: str(b.name, 8), met: str(b.met, 10), last: str(b.last, 10), xp, runs: int(b.runs, 0, 0, BIG), days: int(b.days, 0, 0, BIG), best: int(b.best, 0, 0, BIG), bosses: int(b.bosses, 0, 0, BIG), wear: { trail: wear('trail'), pet: wear('pet') }, log: Array.isArray(b.log) ? b.log.filter(x => Array.isArray(x) && BR.STR['lg_' + x[0]] && typeof x[1] === 'string').slice(0, 12).map(x => [x[0], x[1].slice(0, 10)]) : [] };
    });
  }
  function validMissions(a) {
    if (!Array.isArray(a) || a.length !== 3) return null;
    return a.every(m => m && BR.MISSIONS.some(x => x.k === m.k) && m.n > 0 && m.done >= 0) ? a.map(m => ({ k: m.k, n: int(m.n, 1, 1, 99999), done: int(m.done, 0, 0, m.n), pay: int(m.pay, 20, 0, 9999), got: m.got == null ? m.done >= m.n : m.got === true })) : null;
  }
  function migrate() {
    const p = obj(parse(raw('bananaProfile')));
    if (!Object.keys(p).length) return {};
    const total = Math.max(int(p.coinTotal, 0, 0, BIG), int(p.coins, 0, 0, BIG)), old = obj(parse(raw('bananaSettings')));
    return {
      coins: p.coins, own: BR.CHARS.map(c => total >= c.legacy), char: p.skin, learned: 0,
      stats: { runs: p.runs, time: p.time, kills: p.kills, coinTotal: total },
      set: { diff: ['easy', 'normal', 'hard'][old.mode] || 'normal', haptic: old.haptics !== false, shake: old.shake !== false, mute: parse(raw('bananaMuted')) === true }
    };
  }
  function makeMissions(lv, rand) {
    const pool = BR.MISSIONS.slice(), out = [];
    while (out.length < 3) {
      const m = pool.splice(Math.floor(rand() * pool.length), 1)[0], step = Math.min(lv, 12);
      out.push({ k: m.k, n: m.base + m.add * step, done: 0, pay: 60 + step * 15, got: false });
    }
    return out;
  }
  const Save = BR.save = {
    d: null, fresh: false,   // fresh = 이 기기에 저장이 없었다
    load() {
      const s = parse(raw(KEY)) || mem;
      const from = s || migrate(); this.fresh = !Object.keys(from).length; this.d = this.fill(normalize(from)); if (this.fresh) this.d.set.diff = 'easy';   // 처음 온 사람은 쉬움부터
      this.write(); return this.d;
    },
    fill(d) { if (!d.mis) d.mis = makeMissions(d.misLv, Math.random); if (!d.nick) d.nick = 'Banana' + (100 + Math.floor(Math.random() * 900)); return d; },
    blank() { const d = this.fill(normalize({})); d.set = Object.assign({}, this.d.set, { diff: 'easy' }); return d; },
    write() { mem = this.d; try { g.localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* 저장이 막힌 iframe: 이번 접속 동안은 메모리로 유지 */ } if (BR.cloud) BR.cloud.touch(); },
    earn(n) { this.d.coins += n; this.d.stats.coinTotal += n; },
    spend(n) { if (this.d.coins < n) return false; this.d.coins -= n; this.write(); return true; },
    /* 출석: 연속이 끊겨도 진행은 유지(하루 한 칸) */
    today: () => dayKey(new Date()),
    canClaim() { return this.d.cal.day !== this.today(); },
    claim() {
      if (!this.canClaim()) return 0;
      const pay = BR.CALENDAR[this.d.cal.n % 7]; this.d.cal.n++; this.d.cal.day = this.today(); this.earn(pay); this.write(); return pay;
    },
    /* 며칠 만에 왔나(처음이면 0) */
    away(i) { const l = this.d.bond[i].last; return l ? Math.max(0, Math.round((Date.parse(this.today()) - Date.parse(l)) / 864e5)) || 0 : 0; },
    meet(i, name) { const b = this.d.bond[i]; b.name = name.slice(0, 8); if (!b.met) { b.met = this.today(); b.log.push(['met', b.met]); } this.write(); },
    /* 한 판(또는 이어 달린 만큼)의 정을 더한다. 줄어드는 일은 없다 */
    bondAdd(i, x) {
      const b = this.d.bond[i], K = BR.BOND, day = this.today(), from = b.xp, lv0 = BR.bondLv(from), gifts = []; let add = Math.floor(x.t * K.perSec) + x.bosses * K.boss + (x.win ? K.win : 0);
      if (x.run) { b.runs++; if (b.last !== day) { b.days++; add += K.day; } b.last = day; }
      b.xp += add; b.bosses += x.bosses; if (x.score > b.best) b.best = x.score; const lv = BR.bondLv(b.xp), note = k => { if (!b.log.some(l => l[0] === k)) b.log.push([k, day]); };
      if (x.bosses) note('boss'); if (x.win) note('clear'); if (x.win && x.hard) note('hard'); if (b.runs >= 10) note('run10'); if (lv >= 5) note('lv5'); if (lv >= 10) note('lv10');
      for (let l = lv0 + 1; l <= lv; l++) { const q = K.gifts[l]; gifts.push(Object.assign({ lv: l }, q)); if (q.trail) b.wear.trail = q.trail; if (q.pet) b.wear.pet = q.pet; }
      return { add, from, to: b.xp, lv0, lv, gifts };
    },
    /* 미션 진행. 완료한 미션 목록을 돌려준다 */
    mission(k, v, peak) {
      const done = [];
      for (const m of this.d.mis) if (m.k === k && m.done < m.n) {
        m.done = Math.min(m.n, peak ? Math.max(m.done, v) : m.done + v);
        if (m.done >= m.n) done.push(m);   // 보상은 미션 화면에서 직접 받는다
      }
      return done;
    },
    claimMission(i) { const m = this.d.mis[i]; if (!m || m.got || m.done < m.n) return 0; m.got = true; this.earn(m.pay); this.write(); return m.pay; },
    canChest() { return this.d.mis.every(m => m.got); },
    /* 셋을 다 받으면 보물 상자를 열고 다음 단계 미션으로 */
    claimChest() { if (!this.canChest()) return 0; const v = BR.CHEST(this.d.misLv); this.earn(v); this.d.misLv++; this.d.mis = makeMissions(this.d.misLv, Math.random); this.write(); return v; },
    misReady() { return this.canChest() || this.d.mis.some(m => !m.got && m.done >= m.n); },
    checkAch() {
      const got = [];
      for (const a of BR.ACH) if (!this.d.ach.includes(a.id) && this.d.stats[a.k] >= a.n) { this.d.ach.push(a.id); this.earn(a.pay); got.push(a); }
      return got;
    },
    _normalize: normalize, _missions: makeMissions
  };
})(typeof window !== 'undefined' ? window : globalThis);
