/* 게임 규칙(화면·소리와 분리). Run.step(dt)로만 진행하고, 일어난 일은 ev 배열로 알린다.
   그래서 브라우저 없이 node에서도 봇 시험(tools/bot.js)을 돌릴 수 있다. */
'use strict';
(function (g) {
  const BR = g.BR, { clamp, lerp, W } = BR, TAU = Math.PI * 2;
  const hyp = Math.hypot;

  class Run {
    constructor(o) {
      this.rand = o.rand || Math.random;
      this.H = o.H || 1280;
      this.diff = o.diff || 'normal'; this.mode = Object.assign({}, BR.MODES[this.diff]); const mod = this.mod = o.mod || null;
      if (mod) for (const k of ['hp', 'bullet', 'rate', 'score']) this.mode[k] *= mod[k] || 1;
      this.endless = !!o.endless; this.board = this.endless ? 'endless' : this.diff; this.charI = o.char || 0; this.c = BR.CHARS[this.charI];
      const shop = o.shop || {}; this.shop = shop;
      this.power = 1 + (shop.power || 0) * BR.SHOP.power.step;
      this.coinMul = this.c.coin * (1 + (shop.luck || 0) * BR.SHOP.luck.step);
      this.maxLives = 6; this.lives = this.mode.lives + (shop.life || 0);
      this.shield = this.c.shield; if (mod && mod.lives) this.lives = mod.lives; if (mod && mod.dmg) this.power *= mod.dmg;
      this.evo = {}; this.xp = 0; this.level = 0; this.lucky = null; this.dud = o.dud || 0; this.luckies = 0; this.streak = 0; this.streakT = 0; this.volley = 0; this.cometT = 1.5;
      this.ups = {}; for (const k in BR.UPS) this.ups[k] = 0;
      this.t = 0; this.score = 0; this.coins = 0; this.coinFrac = 0; this.kills = 0; this.grazes = 0; this.bosses = 0; this.trees = 0; this.ults = 0;
      this.combo = 0; this.comboT = 0; this.maxCombo = 0; this.fever = 0; this.feverT = 0; this.feverMax = 6; this.fevers = 0;
      this.scroll = 0; this.ornaments = 0; this.candyT = 0; this.slowT = 0; this.megaT = 0; this.megaN = 0; this.megas = 0; this.rainT = 0; this.rushT = 0;
      this.p = { x: W / 2, y: this.H - 330, tx: W / 2, ty: this.H - 330, vx: 0, vy: 0, r: 15, inv: 2, hurtT: 0 };
      this.mobs = []; this.shots = []; this.bul = []; this.items = []; this.obs = []; this.balls = []; this.beams = []; this.buddies = []; this.sleigh = null; this.boss = null;
      this.fireT = .4; this.buddyT = .5; this.bellT = 5; this.guardT = 15; this.giftT = 0;
      this.ev = []; this.choosing = null; this.rerolls = 1; this.dead = false; this.won = false; this.revived = false; this.shake = 0;
      this.baseMode = Object.assign({}, this.mode); this.startChapter(o.chapter || 0);
    }
    r(a, b) { return a + this.rand() * (b - a); }
    pickOne(a) { return a[Math.floor(this.rand() * a.length)]; }
    emit(k, d) { this.ev.push(Object.assign({ k }, d)); }
    get chap() { return BR.CHAPTERS[this.ch % 5]; }
    get lap() { return Math.floor(this.ch / 5); }
    get bossId() { return BR.bossOf(this.ch, this.board); }
    get tier() { return this.ch % 5 + this.lap * 3; }
    get hpMul() { return BR.TUNE.hp[this.ch % 5] * Math.pow(2.4, this.lap) * this.mode.hp; }
    get bulSpd() { return (BR.TUNE.spd + Math.min(this.tier, 12) * BR.TUNE.spdUp) * this.mode.bullet; }
    get mult() { return (1 + Math.min(this.combo, 50) * .04) * (this.feverT > 0 ? 2 : 1); }

    startChapter(n) {
      this.ch = n; this.phase = 'wave'; this.rule = BR.lapOf(this.endless ? this.lap : 0); if (this.endless) { const m = this.baseMode, l = this.rule; Object.assign(this.mode, { hp: m.hp * l.hp, bullet: m.bullet * l.bullet, rate: m.rate * l.rate, extra: (m.extra || 0) + l.extra }); }
      this.chT = 0; this.boss = null;
      this.waveT = n === 0 ? 3.2 : 2; this.treeT = n === 0 ? 11 : 6; this.ballT = 13; this.coinT = 1.6; this.ornT = 6; this.sleighAt = this.chap.len * .62;
      this.giftAt = this.chap.len * .42; this.goldAt = n === 0 ? [this.chap.len * .3] : [this.chap.len * .25]; if (n % 5 === 2 || n % 5 === 4) this.goldAt.push(this.chap.len * .7); if (this.mod && this.mod.gold) this.goldAt = [.12, .32, .52, .72, .86].map(x => x * this.chap.len); this.giftDone = false; this.lastForm = ''; this.partyAt = this.chap.len * this.r(.46, .56);
      this.emit('chapter', { n, id: this.chap.id, lap: this.lap });
    }
    addScore(n, x, y, label) { const v = Math.round(n * this.mult * this.mode.score); this.score += v; if (x != null) this.emit('score', { x, y, v, label }); return v; }
    addCombo() { this.combo++; this.comboT = 3.6; if (this.combo > this.maxCombo) this.maxCombo = this.combo; if (this.combo % 10 === 0) this.emit('combo', { n: this.combo }); }
    addCoins(n) { this.coinFrac += n * this.coinMul; const v = Math.floor(this.coinFrac); this.coinFrac -= v; this.coins += v; return v; }
    /* 필살기: 게이지가 다 차면 기다렸다가 버튼으로 쓴다 */
    addFever(n) {
      if (this.feverT > 0 || this.fever >= 100) return;
      this.fever = Math.min(100, this.fever + n * .8 * this.c.ult * (1 + this.ups.fever * .3 + (this.shop.fever || 0) * BR.SHOP.fever.step) * (this.mod && this.mod.fever || 1));
      if (this.fever >= 100) this.emit('ultready', {});
    }
    dps() { return this.dmgNow() * (this.c.shots + this.ups.multi) / (this.c.gap * Math.pow(.82, this.ups.rate)); }
    useUlt() {
      if (this.fever < 100 || this.feverT > 0 || this.dead || this.choosing || this.lucky) return false;
      const p = this.p; this.fever = 0; this.feverMax = this.feverT = 5 + this.ups.fever * .7; this.fevers++; this.ults++; this.ultT = .55; this.shake = Math.max(this.shake, 14);
      p.inv = Math.max(p.inv, this.feverMax + .4); this.clearBullets(p.x, p.y, 9999); this.beams.length = 0; this.emit('fever', { skill: this.c.fever }); return true;
    }
    ultStep(dt) {
      const k = this.c.fever, p = this.p, d = this.dps(), all = () => this.mobs.filter(e => !e.gone && e.y > -20); this.ultT -= dt;
      if (this.ultT <= 0) {
        if (k === 'gift') { this.ultT = .4; this.shake = Math.max(this.shake, 6); all().forEach(e => { this.emit('giftbomb', { x: e.x, y: e.y, big: e === this.boss }); this.hit(e, d * .6, e.x, e.y); }); this.clearBullets(p.x, p.y, 9999); }
        if (k === 'rush') { this.ultT = .1; all().forEach(e => { if (e.y < p.y && Math.abs(e.x - p.x) < e.r + 95) this.hit(e, d * .17, p.x, e.y); }); this.bul = this.bul.filter(b => Math.abs(b.x - p.x) > 120); }
        if (k === 'midas') { this.ultT = .26; const a = all(), e = a.length ? this.pickOne(a) : null, x = e ? e.x + this.r(-50, 50) : this.r(80, W - 80), y = e ? e.y : this.r(200, this.H * .6); this.shake = Math.max(this.shake, 7); this.emit('meteorfall', { x, y }); this.areaHit(x, y, 150, d * .42); this.clearBullets(x, y, 220); if (this.rand() < .5) this.items.push(this.mkItem('coin', x, y)); }
      }
      this.feverT -= dt; if (this.feverT > 0) return;
      this.feverT = 0; if (k === 'freeze') { this.shake = 20; this.emit('shatter', { list: all().map(e => [e.x, e.y]) }); all().forEach(e => this.hit(e, d * 7, e.x, e.y)); } this.emit('feverend', {});
    }
    gainShield(by) { if (this.shield < 2) { this.shield++; this.emit('shield', { by }); } else this.addScore(150, this.p.x, this.p.y - 90); }

    /* ---------- 조작 ---------- */
    moveTo(x, y) { const p = this.p; p.tx = clamp(x, 42, W - 42); p.ty = clamp(y, this.H * .28, this.H - 105); }
    /* ---------- 강화 ---------- */
    rollCards(avoid) {
      const pool = Object.keys(BR.UPS).filter(k => k !== 'purse' && this.ups[k] < BR.UPS[k].max && !(k === 'heart' && (this.lives >= this.maxLives || this.rule.wall)) && !(avoid && avoid.includes(k)));
      const out = Object.keys(BR.EVOS).filter(k => this.evoReady(k)).slice(0, 2).map(k => 'evo_' + k);
      while (out.length < 3 && pool.length) {
        const near = k => Object.keys(BR.EVOS).some(v => this.evoPart(v, k));
        const wt = k => BR.UPS[k].w * (k === 'heart' && this.lives <= 1 ? 5 : 1) * (near(k) ? 2 : 1);
        let s = 0; pool.forEach(k => s += wt(k)); let r = this.rand() * s, i = 0;
        while (i < pool.length - 1 && (r -= wt(pool[i])) > 0) i++;
        out.push(pool.splice(i, 1)[0]);
      }
      if (out.length < 3) out.push('purse');   // 강화를 다 채워도 항상 고를 것이 있다
      return out;
    }
    evoReady(k) { const e = BR.EVOS[k]; return !this.evo[k] && this.ups[e.a] >= BR.EVO_NEED.a && this.ups[e.b] >= BR.EVO_NEED.b; }
    /* 강화 k가 이미 모으기 시작한 합체 v의 남은 재료인가 */
    evoPart(v, k) { const e = BR.EVOS[v]; return !this.evo[v] && this.ups[e.a] + this.ups[e.b] > 0 && ((k === e.a && this.ups[k] < BR.EVO_NEED.a) || (k === e.b && this.ups[k] < BR.EVO_NEED.b)); }
    get xpNeed() { return BR.XP.base + BR.XP.add * this.level; }
    addXp(n) {
      this.xp += n * (this.mod && this.mod.xp || 1); if (this.xp < this.xpNeed) return;
      this.xp -= this.xpNeed; this.level++; this.items.push(this.mkItem('gift', this.p.x, this.p.y - 330, { fly: true })); this.emit('levelup', { n: this.level });
    }
    /* 행운 상자: 결과를 먼저 정해 바로 적용하고, 화면은 연출만 한다 */
    openLucky() {
      const r = this.rand(); let n = BR.LUCKY.odds.find(o => r < o[1])[0]; if (n === 1 && this.dud >= BR.LUCKY.pity) n = 3;
      this.dud = n === 1 ? this.dud + 1 : 0; this.luckies++; const got = [];
      for (let i = 0; i < n; i++) { const k = this.rollCards().find(x => !x.startsWith('evo_')) || 'purse'; this.grant(k); got.push(k); }
      const coins = this.addCoins(BR.LUCKY.coin * n); this.lucky = { n, got, coins }; this.emit('lucky', { n, got, coins });
    }
    closeLucky() { if (!this.lucky) return false; this.lucky = null; this.p.inv = Math.max(this.p.inv, .9); this.clearBullets(this.p.x, this.p.y, 170); return true; }
    openGift() { this.choosing = this.rollCards(); this.emit('choose', { cards: this.choosing }); }
    reroll() { if (this.rerolls < 1 || !this.choosing) return false; this.rerolls--; const c = this.rollCards(this.choosing); if (c.length) this.choosing = c; return true; }
    grant(k) {
      this.ups[k]++;
      if (k === 'heart') this.lives = Math.min(this.maxLives, this.lives + 1);
      if (k === 'purse') this.coins += 40;
      if (k === 'buddy') this.buddies.push({ x: this.p.x, y: this.p.y + 40, kick: 0 });
      if (k === 'guard') { this.gainShield(); this.guardT = this.guardGap(); }
      if (k === 'bell') this.bellT = .6;
    }
    choose(i) {
      const k = this.choosing && this.choosing[i]; if (!k) return false;
      this.choosing = null;
      if (k.startsWith('evo_')) { this.evo[k.slice(4)] = true; this.shake = 14; this.emit('evolve', { id: k.slice(4) }); } else this.grant(k);
      this.p.inv = Math.max(this.p.inv, .9); this.clearBullets(this.p.x, this.p.y, 170);
      this.emit('picked', { up: k, lv: this.ups[k] }); return true;
    }
    guardGap() { return (30 - this.ups.guard * 7) * (1 - (this.shop.guard || 0) * BR.SHOP.guard.step); }

    /* ---------- 만들기 ---------- */
    mkItem(kind, x, y, o) { return Object.assign({ kind, x: clamp(x, 40, W - 40), y, r: kind === 'gift' ? 48 : kind === 'coin' ? 26 : 34, t: this.rand() * 6, vx: 0, vy: 0, pull: 0 }, o); }
    shoot(x, y, a, v, r) { if (this.bul.length < 90) this.bul.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: r || 12, t: 0, near: 0 }); }
    fan(x, y, n, spread, v, aim) { const a0 = aim == null ? Math.PI / 2 : aim; for (let i = 0; i < n; i++) this.shoot(x, y, a0 + (n === 1 ? 0 : (i / (n - 1) - .5) * spread), v); }
    aimAt(x, y) { return Math.atan2(this.p.y - y, this.p.x - x); }
    spawn(type, o) {
      const m = BR.MOBS[type], left = this.rand() < .5;
      const e = Object.assign({ type, art: BR.MOB_ART[this.chap.id][type], hp: m.hp * this.hpMul, r: m.r, size: m.size, x: this.r(90, W - 90), y: -80, t: 0, fire: this.r(1, 1.8), flash: 0, vx: 0, vy: 0, ph: this.rand() * 6, st: 0 }, o);
      e.max = e.hp; e.bx = e.x;
      if (type === 'cross' && !(o && o.x != null)) { e.x = left ? -80 : W + 80; e.y = this.r(150, this.H * .34); e.vx = left ? 185 : -185; }
      if (type === 'slide') { e.vx = left ? 250 : -250; e.vy = 205; }
      if (type === 'dive') e.hy = this.r(190, 330);
      if (type === 'turret') e.hy = this.r(170, 340);
      this.mobs.push(e); return e;
    }
    wave() {
      const n = this.tier, prog = this.chT / this.chap.len;
      const forms = [['sweep1', 0], ['sweepV', 0], ['dive1', 0], ['slide1', 1], ['cross1', 1], ['turret1', 0], ['dive3', 1], ['cross2', 2], ['turret2', 2], ['slide2', 2], ['mix', 2], ['storm', 3]]
        .filter(f => f[1] <= n + (prog > .5 ? 1 : 0) && f[0] !== this.lastForm && !(this.ch === 0 && this.t < 14 && f[0] !== 'sweep1' && f[0] !== 'sweepV'));
      const f = this.lastForm = this.pickOne(forms)[0], x = this.r(150, W - 150);
      if (f === 'sweep1') { this.spawn('sweep'); if (n > 0) this.spawn('sweep', { y: -190 }); }
      if (f === 'sweepV') { const k = n > 1 ? 2 : 1; for (let i = -k; i <= k; i++) this.spawn('sweep', { x: clamp(x + i * 105, 70, W - 70), y: -80 - Math.abs(i) * 70, ph: 0 }); }
      if (f === 'dive1') { this.spawn('dive'); if (n > 1) this.spawn('dive', { y: -260 }); }
      if (f === 'dive3') for (let i = 0; i < 3; i++) this.spawn('dive', { x: 150 + i * 210, y: -80 - i * 130 });
      if (f === 'slide1') this.spawn('slide');
      if (f === 'slide2') { this.spawn('slide'); this.spawn('slide', { y: -260 }); }
      if (f === 'cross1') this.spawn('cross');
      if (f === 'cross2') { this.spawn('cross'); this.spawn('cross'); }
      if (f === 'turret1') this.spawn('turret');
      if (f === 'turret2') { this.spawn('turret', { x: 170 }); this.spawn('turret', { x: W - 170 }); }
      if (f === 'mix') { this.spawn('turret'); this.spawn('slide'); }
      if (f === 'storm') { this.spawn('cross'); this.spawn('dive'); this.spawn('sweep'); }
    }
    treeRow() {
      const kind = this.pickOne(this.ch === 0 ? ['side', 'pair'] : ['side', 'pair', 'gap', 'zig']), art = BR.TREE_ART[this.chap.id], add = (x, y) => this.obs.push({ x, y: y || -130, r: 36, art, hit: false });
      if (kind === 'side') { const l = this.rand() < .5; for (let i = 0; i < 3; i++) add(l ? 70 + i * 105 : W - 70 - i * 105); }
      if (kind === 'pair') { const x = this.r(150, W - 260); add(x); add(x + 110); }
      if (kind === 'gap') { const gx = this.r(190, W - 190); for (let x = 60; x < W; x += 105) if (Math.abs(x - gx) > 150) add(x); }
      if (kind === 'zig') { const l = this.rand() < .5; for (let i = 0; i < 4; i++) add(l ? 80 + i * 95 : W - 80 - i * 95, -130 - i * 95); }
    }
    rollBalls(n) {
      const lanes = [90, 225, 360, 495, 630], hot = lanes.reduce((a, x) => Math.abs(x - this.p.x) < Math.abs(a - this.p.x) ? x : a, 360);
      n = Math.min(n, lanes.length - 1);   // 레인을 전부 채우면 피할 곳이 없어지니 최소 한 줄은 항상 비워 둔다
      const pool = lanes.filter(x => x !== hot), xs = [hot];
      while (xs.length < n) xs.push(pool.splice(Math.floor(this.rand() * pool.length), 1)[0]);
      xs.forEach(x => this.balls.push({ x, y: -90, r: 56, warn: 1.05, rot: 0 })); this.emit('ballwarn', {});
    }
    /* 위에서 아래로 떨어지는 큰 공격: 예고 뒤에 한 줄을 덮는다 */
    beam(x, w, warn) { this.beams.push({ x: clamp(x, 40, W - 40), w, warn, max: warn, t: .55 }); this.emit('beamwarn', {}); }
    coinLine() {
      const x = this.r(120, W - 120), k = this.pickOne(['line', 'wave', 'arc', 'ring']), s = (cx, cy) => this.items.push(this.mkItem('coin', cx, cy));
      if (k === 'line') for (let i = 0; i < 7; i++) s(x, -60 - i * 62);
      if (k === 'wave') for (let i = 0; i < 9; i++) s(clamp(x, 200, W - 200) + Math.sin(i * .8) * 110, -60 - i * 56);
      if (k === 'arc') for (let i = 0; i < 7; i++) s(W / 2 + (i - 3) * 84, -60 - Math.abs(i - 3) * 46);
      if (k === 'ring') for (let i = 0; i < 8; i++) s(clamp(x, 170, W - 170) + Math.cos(i / 8 * TAU) * 80, -140 + Math.sin(i / 8 * TAU) * 80);
    }
    helpItem() {
      const w = [['star', this.shield < 1 ? 5 : 2], ['heart', this.rule.wall ? 0 : this.lives <= 1 ? 7 : this.lives < 3 ? 3 : 1], ['candy', 4], ['clock', 2], ['cocoa', this.feverT > 0 ? 0 : 3]];
      let s = 0; w.forEach(x => s += x[1]); let r = this.rand() * s; for (const x of w) if ((r -= x[1]) <= 0) return x[0]; return 'candy';
    }

    /* ---------- 피해 ---------- */
    clearBullets(x, y, rad) { const n = this.bul.length; this.bul = this.bul.filter(b => { if (hyp(b.x - x, b.y - y) > rad) return true; this.emit('fizz', { x: b.x, y: b.y }); return false; }); return n - this.bul.length; }
    hurt(cause) {
      const p = this.p; if (p.inv > 0 || this.dead || this.won) return;   // 이긴 판은 더 다치지 않는다
      if (this.shield > 0) { this.shield--; p.inv = 1.2; this.clearBullets(p.x, p.y, 170); this.shake = 8; this.emit('block', { x: p.x, y: p.y }); return; }
      this.lives--; p.inv = 2; p.hurtT = .6; this.shake = 16; this.combo = Math.floor(this.combo / 2); this.cause = cause; this.clearBullets(p.x, p.y, 280);
      this.emit('hurt', { x: p.x, y: p.y, left: this.lives });
      if (this.lives <= 0) { this.lives = 0; this.dead = true; this.emit('dead', {}); }
    }
    revive() { this.dead = false; this.choosing = this.lucky = null; this.revived = true; this.lives = 2; this.p.inv = 3; this.p.hurtT = 0; this.bul.length = 0; this.beams.length = 0; this.balls.length = 0; this.mobs = this.mobs.filter(m => m === this.boss); this.p.x = this.p.tx = W / 2; this.p.y = this.p.ty = this.H - 330; this.obs = this.obs.filter(o => o.y < this.H * .4); this.emit('revive', {}); }
    hit(e, d, x, y) {
      if (this.dead || e.gone || e.y < -30 && e !== this.boss) return;
      if (e === this.boss && e.final && e.t > 40 && !this.rule.wall) d *= 1 + (e.t - 40) * .06;   // 마지막 보스전이 늘어지지 않게
      e.hp -= d; e.flash = .09; this.emit('hit', { x, y, boss: e === this.boss });
      if (e === this.boss) { this.addFever(.35); this.score += Math.round(d * .4 * this.mode.score); }
      if (e.hp <= 0) this.kill(e);
    }
    kill(e) {
      if (e.gone) return; e.gone = true;
      if (e === this.boss) return this.bossDown(e);
      this.kills++; this.addCombo(); this.streak = this.streakT > 0 ? this.streak + 1 : 1; this.streakT = 1.3;
      const sk = BR.STREAKS.findIndex(x => x[0] === this.streak); if (sk >= 0) { this.addScore(BR.STREAKS[sk][1]); this.addFever(6 + sk * 4); this.emit('streak', { n: this.streak, lv: sk, x: e.x, y: e.y }); }
      this.addXp(e.type === 'turret' ? 2 : 1);
      if (e.gold) { this.items.push(this.mkItem('lucky', e.x, e.y, { r: 48, pull: .4 })); for (let i = 0; i < 6; i++) this.items.push(this.mkItem('coin', e.x + this.r(-80, 80), e.y + this.r(-60, 60))); this.emit('goldkill', { x: e.x, y: e.y }); } this.addScore(BR.MOBS[e.type].score * (1 + this.tier * .15), e.x, e.y); this.addFever(5);
      this.emit('kill', { x: e.x, y: e.y, type: e.type });
      if (this.ups.pop) { const big = this.evo.meteor ? 2 : 1, rad = (110 + this.ups.pop * 20) * big; this.emit('pop', { x: e.x, y: e.y, rad }); if (big > 1) this.clearBullets(e.x, e.y, rad); this.areaHit(e.x, e.y, rad, this.dmgNow() * (.6 + this.ups.pop * .5) * big); }
      if (this.rand() < .6) this.items.push(this.mkItem('coin', e.x, e.y));
      if (this.rand() < .055 || (this.dry > 22 && this.phase !== 'clear')) { this.items.push(this.mkItem(this.helpItem(), e.x, e.y)); this.dry = 0; }
    }
    areaHit(x, y, rad, d) { for (const e of this.mobs.slice()) if (!e.gone && hyp(e.x - x, e.y - y) < rad + e.r) this.hit(e, d, e.x, e.y); }

    /* ---------- 보스 ---------- */
    bossIn() {
      const id = this.bossId, b = BR.BOSSES[id];
      this.phase = 'boss'; const hp = this.chap.bossHp * BR.TUNE.boss[this.ch % 5] * Math.pow(2.6, this.lap) * this.mode.hp;
      this.boss = { type: 'boss', id, art: b.art, hp, max: hp, r: b.r, size: b.size, col: this.rule.col || b.col, x: W / 2, y: -b.size * .7, bx: W / 2, t: 0, flash: 0, mv: 0, atk: null, wait: 1.6, vx: 0, vy: 0, final: this.ch % 5 === 4, fire: 0 };
      this.mobs.push(this.boss); this.emit('boss', { id });
    }
    bossDown(b) {
      this.bosses++; this.beams.length = 0; this.phase = 'clear'; this.clearT = 3.4; this.boss = null; this.shake = 24; this.addCombo();
      this.addScore(2500 * (1 + this.tier * .5), b.x, b.y); this.bul.forEach(q => this.items.push(this.mkItem('coin', q.x, q.y))); this.bul.length = 0;
      this.mobs.forEach(m => { if (!m.gone) { m.gone = true; this.emit('kill', { x: m.x, y: m.y, type: m.type }); } });
      for (let i = 0; i < 14; i++) this.items.push(this.mkItem('coin', b.x + this.r(-130, 130), b.y + this.r(-90, 90), { pull: 1 }));
      const win = b.final && !this.won && !this.endless;
      if (win) this.won = true; else { this.rushT = 4.2; this.clearT = 6; this.rushGift = [b.x, b.y]; this.emit('rush', {}); }   // 선물은 코인 러시가 끝난 뒤에 준다
      this.emit('bossdown', { x: b.x, y: b.y, id: b.id, win });
      if (win) this.emit('win', {});
    }
    bossStep(b, dt) {
      b.t += dt; const homeY = b.final ? Math.min(b.size * .43, this.H * .27) : Math.min(300, this.H * .235), ex = this.mode.extra || 0, rage = b.hp < b.max * (ex ? .7 : .5), v = this.bulSpd, lvl = this.tier;
      if (b.flee) { b.y -= 420 * dt; if (b.y < -300) { b.gone = true; this.boss = null; this.phase = 'clear'; this.clearT = 1.6; } return; }
      if (b.y < homeY && !b.charge) { b.y += (homeY - b.y) * Math.min(1, dt * 2.2) + 14 * dt; if (b.t < 1.6) return; }
      if (!b.final && b.t > 48 && !this.rule.wall) { b.flee = true; this.emit('bossflee', { id: b.id }); return; }
      if (!b.charge) b.x = lerp(b.x, W / 2 + Math.sin(b.t * .7) * (b.final ? 70 : 175), Math.min(1, dt * 1.6));
      if (rage && !b.raged) { b.raged = true; this.clearBullets(b.x, b.y, 9999); b.wait = 1.2; b.atk = null; this.shake = 12; this.emit('rage', { x: b.x, y: b.y }); }
      if (b.final && !b.mad && b.hp < b.max * .25) { b.mad = true; this.clearBullets(b.x, b.y, 9999); this.beams.length = 0; b.wait = 1; b.atk = null; this.shake = 22; this.emit('rage', { x: b.x, y: b.y, mad: true }); }
      if (!b.atk) {
        b.wait -= dt; if (b.wait > 0) return;
        const mv = BR.BOSSES[b.id].moves; b.atk = { k: mv[b.mv++ % mv.length], t: -.5, n: 0 }; this.emit('telegraph', { x: b.x, y: b.y });
      }
      const a = b.atk; a.t += dt; if (a.t < 0) return;
      const every = (gap, times, fn) => { while (a.n < times && a.t >= a.n * gap) { fn(a.n); a.n++; } return a.n >= times; };
      let end = false; const bx = b.x, by = b.y + b.r * .35, more = (rage ? 1 : 0) + ex + (b.mad ? 1 : 0);
      if (a.k === 'fan') end = every(.62, 3 + more, i => { this.fan(bx, by, 5 + Math.min(4, lvl) + (i % 2), 1.75, v); this.emit('bshot', {}); });
      if (a.k === 'ring') end = every(.85, 2 + more, i => { const n = 13 + Math.min(6, lvl) + more * 2, gapA = this.aimAt(bx, by), gw = Math.max(TAU / n * .9, .32); for (let j = 0; j < n; j++) { const ang = j / n * TAU + i * .17, d = Math.abs(((ang - gapA + Math.PI) % TAU + TAU) % TAU - Math.PI); if (d < gw) continue; this.shoot(bx, by, ang, v * .82); } this.emit('bshot', {}); });
      if (a.k === 'spiral') end = every(.11, 26 + more * 10, i => { this.shoot(bx, by, i * .43, v * .84); if (rage || lvl > 2) this.shoot(bx, by, i * .43 + Math.PI, v * .84); if (i % 4 === 0) this.emit('bshot', {}); });
      if (a.k === 'aimed') end = every(.5, 4 + more * 2, () => { this.fan(bx, by, lvl > 2 ? 3 : 2, .3, v * 1.28, this.aimAt(bx, by)); this.emit('bshot', {}); });
      if (a.k === 'wall') end = every(1.15, 2 + more, () => { const gx = clamp(this.p.x + this.r(-190, 190), 130, W - 130); for (let x = 34; x < W; x += 58) if (Math.abs(x - gx) > 98) this.shoot(x, by - 40, Math.PI / 2, v * .92); this.emit('bshot', {}); });
      if (a.k === 'roll') end = every(1.3, 2 + more, () => this.rollBalls(2 + (lvl > 3 ? 1 : 0) + ex));
      if (a.k === 'summon') end = every(.5, 2 + more, i => this.spawn(i % 2 ? 'sweep' : 'dive', { x: i % 2 ? 150 : W - 150 }));
      if (a.k === 'rain') end = every(.15, 15 + more * 5, i => { this.shoot(this.r(30, W - 30), -30, Math.PI / 2 + this.r(-.12, .12), v * this.r(.85, 1.15)); if (i % 4 === 0) this.emit('bshot', {}); });
      if (a.k === 'beam') end = every(1.25, 2 + more, () => { const n = 2 + (lvl > 3 ? 1 : 0), xs = [this.p.x]; while (xs.length < n) xs.push(this.r(60, W - 60)); xs.forEach(x => this.beam(x, 104, 1.05)); });
      if (a.k === 'claw') end = every(2, 1 + Math.min(2, more), i => { const l = i % 2 === 0, gap = Math.floor(this.r(1, 5)); for (let j = 0; j < 6; j++) if (j !== gap) this.beam(60 + (l ? j : 5 - j) * 120, 100, 1 + j * .12); });
      if (a.k === 'charge') {
        if (!b.charge) { b.charge = { x: this.p.x, y: Math.min(this.p.y, this.H - 260), back: false }; }
        const c = b.charge;
        if (a.t > .55) {
          const tx = c.back ? W / 2 : c.x, ty = c.back ? homeY : c.y, d = hyp(tx - b.x, ty - b.y), s = (c.back ? 420 : 860) * dt;
          if (d <= s) { b.x = tx; b.y = ty; if (c.back) { b.charge = null; end = true; } else { c.back = true; this.shake = 14; this.emit('slam', { x: b.x, y: b.y }); for (let j = 0; j < 10; j++) this.shoot(b.x, b.y, j / 10 * TAU, v * .7); } }
          else { b.x += (tx - b.x) / d * s; b.y += (ty - b.y) / d * s; }
        }
      }
      if (end) { b.atk = null; b.wait = (rage ? .8 : 1.25) / Math.sqrt(this.mode.rate); }
    }

    /* ---------- 적 ---------- */
    mobStep(e, dt) {
      const H = this.H, v = this.bulSpd; e.t += dt; e.flash = Math.max(0, e.flash - dt);
      if (e === this.boss || e.type === 'boss') return this.bossStep(e, dt);
      if (e.gold) { e.y += e.t > 13 ? -300 * dt : Math.min(150, (this.H * .27 - e.y) * 2) * dt; e.x = W / 2 + Math.sin(e.t * 1.25 + e.ph) * 235; if (e.t > 13 && e.y < -110) { e.gone = true; this.emit('goldflee', {}); } return; }
      if (e.type === 'sweep') { e.y += (e.y > H * .5 ? 240 : 105) * dt; e.x = clamp(e.bx + Math.sin(e.t * 1.7 + e.ph) * 75, 50, W - 50); }
      if (e.type === 'dive') {
        if (e.st === 0) { e.y += Math.min(320, (e.hy - e.y) * 4 + 60) * dt; if (e.y >= e.hy - 4) { e.st = 1; e.aim = .8; e.ang = this.aimAt(e.x, e.y); this.emit('aim', {}); } }
        else if (e.st === 1) { e.aim -= dt; if (e.aim <= 0) { e.st = 2; e.vx = Math.cos(e.ang) * 830; e.vy = Math.max(420, Math.sin(e.ang) * 830); this.emit('swoop', {}); } }
        else { e.x += e.vx * dt; e.y += e.vy * dt; }
      }
      if (e.type === 'cross') { e.x += e.vx * dt; e.y += Math.sin(e.t * 3) * 20 * dt; if (e.t > 1 && (e.x < -110 || e.x > W + 110)) e.gone = true; }
      if (e.type === 'slide') { e.x += e.vx * dt; e.y += e.vy * dt; if (e.x < 55 && e.vx < 0 || e.x > W - 55 && e.vx > 0) e.vx *= -1; }
      if (e.type === 'turret') { if (e.t > 9) { e.y -= 230 * dt; if (e.y < -120) e.gone = true; } else if (e.y < e.hy) e.y += 170 * dt; }
      if (e.y > H + 110) e.gone = true;
      /* 공격: 화면 위쪽에서만, 너무 가까우면 쏘지 않는다 */
      if (e.type !== 'dive' && e.type !== 'slide' && e.y > 40 && e.y < H * .5) {
        e.fire -= dt * this.mode.rate * (1 + this.tier * BR.TUNE.fire);
        if (e.fire <= 0) {
          const far = hyp(e.x - this.p.x, e.y - this.p.y) > 210, room = this.bul.length < (22 + this.tier * BR.TUNE.cap) * (this.mode.extra ? 1.25 : 1);
          e.fire = e.type === 'turret' ? 2.3 : e.type === 'cross' ? 1.05 : this.r(2.3, 3.1);
          if (far && room && e.x > 20 && e.x < W - 20) {
            if (e.type === 'sweep') this.shoot(e.x, e.y + 20, this.aimAt(e.x, e.y), v);
            if (e.type === 'cross') this.shoot(e.x, e.y + 20, Math.PI / 2, v * .95);
            if (e.type === 'turret') this.fan(e.x, e.y + 20, this.tier > 2 ? 5 : 3, this.tier > 2 ? .95 : .55, v, this.aimAt(e.x, e.y));
            this.emit('eshot', { x: e.x, y: e.y }); e.kick = .15;
          }
        }
      }
      e.kick = Math.max(0, (e.kick || 0) - dt);
    }
    fireGun(dt) {
      if (this.evo.comet) { this.cometT -= dt; if (this.cometT <= 0) { this.cometT = 1.5; this.shots.push({ x: this.p.x, y: this.p.y - 70, vx: 0, vy: -760, d: this.dmgNow() * 5, pierce: 99, home: 0, r: 46, hits: null, comet: true }); this.emit('comet', {}); } }
      this.fireT -= dt; if (this.fireT > 0) return;
      const c = this.c, u = this.ups, p = this.p, boost = this.candyT > 0;
      this.fireT = c.gap * Math.pow(.82, u.rate) / (this.feverT > 0 ? 1.6 : 1);
      const n = c.shots + u.multi + (boost ? 1 : 0), dmg = this.dmgNow();
      for (let i = 0; i < n; i++) {
        const o = i - (n - 1) / 2;
        this.shots.push({ x: p.x + o * 24, y: p.y - 66, vx: o * 48, vy: -980, d: dmg * (n > 2 ? .86 : 1), pierce: c.pierce + u.pierce, home: c.homing + u.homing, r: 11, hits: null, big: boost });
      }
      if (this.evo.blizzard && ++this.volley % 3 === 0) for (let i = -3; i <= 3; i++) if (i) this.shots.push({ x: p.x, y: p.y - 56, vx: i * 150, vy: -880, d: dmg * .6, pierce: 1, home: 0, r: 12, hits: null, snow: true });
      this.emit('shoot', {});
    }
    dmgNow() { return this.c.dmg * this.power * (1 + this.ups.dmg * .25) * (this.candyT > 0 ? 1.35 : 1); }

    /* ---------- 한 걸음 ---------- */
    step(dt) {
      if (this.dead || this.choosing || this.lucky) return;
      const p = this.p, H = this.H, u = this.ups;
      this.t += dt; this.scroll += BR.RUN * dt; this.dry = (this.dry || 0) + dt; this.shake = Math.max(0, this.shake - 40 * dt);
      this.score += 14 * dt * this.mode.score * (1 + this.tier * .2);
      this.streakT -= dt; this.comboT -= dt; if (this.comboT <= 0) this.combo = 0;
      for (const k of ['candyT', 'slowT']) if (this[k] > 0 && (this[k] -= dt) <= 0) { this[k] = 0; this.emit('buffend', { kind: k }); }
      if (this.feverT > 0) this.ultStep(dt); if (this.megaT > 0) this.megaStep(dt);
      /* 플레이어 */
      p.inv = Math.max(0, p.inv - dt); p.hurtT = Math.max(0, p.hurtT - dt);
      const ox = p.x, oy = p.y;
      { const k = 1 - Math.exp(-20 * dt), mx = 1500 * dt, dx = (p.tx - p.x) * k, dy = (p.ty - p.y) * k, l = hyp(dx, dy), s = l > mx ? mx / l : 1; p.x += dx * s; p.y += dy * s; }
      p.vx = lerp(p.vx, (p.x - ox) / dt, .3); p.vy = lerp(p.vy, (p.y - oy) / dt, .3);
      this.fireGun(dt);
      /* 동료·벨·수호 별 */
      this.buddyT -= dt; const bShoot = this.buddies.length && this.buddyT <= 0; if (bShoot) this.buddyT = this.evo.choir ? .3 : .62;
      this.buddies.forEach((b, i) => {
        const side = i % 2 ? 1 : -1, tx = clamp(p.x + side * (i > 1 ? 0 : 96), 40, W - 40), ty = p.y + (i > 1 ? 118 : 52); b.x = lerp(b.x, tx, Math.min(1, dt * 7)); b.y = lerp(b.y, ty, Math.min(1, dt * 7)); b.kick = Math.max(0, b.kick - dt);
        if (bShoot) { b.kick = .16; this.shots.push({ x: b.x, y: b.y - 34, vx: 0, vy: -820, d: this.dmgNow() * .75, pierce: 0, home: this.evo.choir ? 3 : 1, r: 12, snow: true }); }
      });
      if (u.bell) { this.bellT -= dt; if (this.bellT <= 0) { this.bellT = 7.6 - u.bell * 1.2; const rad = (165 + u.bell * 35) * (this.evo.cathedral ? 2 : 1); if (this.evo.cathedral) this.addFever(6); this.clearBullets(p.x, p.y, rad); this.areaHit(p.x, p.y, rad, 24 * u.bell * this.power); this.emit('bell', { x: p.x, y: p.y, rad }); } }
      if (u.guard && this.shield < 1) { this.guardT -= dt; if (this.guardT <= 0) { this.guardT = this.guardGap(); this.gainShield('guard'); } }

      this.director(dt);
      const slow = this.feverT > 0 && this.c.fever === 'freeze' ? 0 : this.slowT > 0 ? .45 : 1, ed = dt * slow;

      /* 적 */
      for (const e of this.mobs.slice()) {
        this.mobStep(e, ed); if (!ed) e.flash = Math.max(0, e.flash - dt); if (e.gone || this.dead) continue;
        const d = hyp(e.x - p.x, e.y - p.y), touch = e.r * .7 + p.r;
        if (!e.gone && d < touch) this.hurt('mob');
      }
      this.mobs = this.mobs.filter(e => !e.gone);
      /* 내 탄 */
      for (const s of this.shots) {
        if (s.home) {
          let best = null, bd = 520; for (const e of this.mobs) { if (e.y < 0 || e.y > s.y + 40) continue; const d = hyp((e.x - s.x) * 1.3, e.y - s.y); if (d < bd && !(s.hits && s.hits.includes(e))) { bd = d; best = e; } }
          if (best) s.vx = lerp(s.vx, clamp((best.x - s.x) * 5, -620, 620), Math.min(1, dt * (2.5 + s.home * 2.5)));
        }
        s.x += s.vx * dt; s.y += s.vy * dt;
        for (const e of this.mobs) {
          if (e.gone || s.gone || Math.abs(e.y - s.y) > e.r + 20 || hyp(e.x - s.x, e.y - s.y) > e.r + s.r || (s.hits && s.hits.includes(e))) continue;
          this.hit(e, s.d, s.x, s.y); if (s.pierce > 0) { s.pierce--; (s.hits = s.hits || []).push(e); } else s.gone = true;
        }
        if (s.y < -40 || s.x < -40 || s.x > W + 40) s.gone = true;
      }
      this.shots = this.shots.filter(s => !s.gone); this.mobs = this.mobs.filter(e => !e.gone);
      /* 적 탄 */
      for (const b of this.bul.slice()) {
        b.t += ed; b.x += b.vx * ed; b.y += b.vy * ed;
        if (b.x < -30 || b.x > W + 30 || b.y > H + 30 || b.y < -60) { b.gone = true; continue; }
        const d = hyp(b.x - p.x, b.y - p.y), hitR = b.r * .8 + p.r;
        if (d < hitR) { if (p.inv <= 0) { b.gone = true; this.hurt('bullet'); if (this.dead) break; } }
        else if (d < hitR + 30) b.near = b.near || 1;
        else if (b.near === 1) { b.near = 2; if (p.inv <= 0) { this.grazes++; this.addCombo(); this.addFever(3.5); this.addScore(25, p.x, p.y - 70, 'near'); this.emit('near', { x: b.x, y: b.y }); } }
      }
      this.bul = this.bul.filter(b => !b.gone);
      /* 나무·눈덩이 */
      for (const o of this.obs) { o.y += BR.RUN * dt; if (!this.dead && hyp(o.x - p.x, o.y - p.y - 24) < o.r + p.r) this.hurt('tree'); }
      this.obs = this.obs.filter(o => o.y < H + 160);
      for (const b of this.balls) { if (b.warn > 0) { b.warn -= dt; continue; } if (!b.sent) { b.sent = true; this.emit('roll', { x: b.x }); } b.y += 640 * dt; b.rot += 5 * dt; if (!this.dead && hyp(b.x - p.x, b.y - p.y) < b.r * .86 + p.r) this.hurt('ball'); }
      this.balls = this.balls.filter(b => b.y < H + 120);
      for (const b of this.beams) { if (b.warn > 0) { if ((b.warn -= ed) <= 0) this.emit('beamfire', { x: b.x }); continue; } b.t -= ed; if (!this.dead && Math.abs(b.x - p.x) < b.w * .5 + p.r * .6) this.hurt('beam'); }
      this.beams = this.beams.filter(b => b.warn > 0 || b.t > 0);
      if (!this.dead) this.itemStep(dt);
    }
    itemStep(dt) {
      const p = this.p, H = this.H, range = 125 * (1 + this.ups.magnet * .6) * (1 + (this.shop.magnet || 0) * BR.SHOP.magnet.step) * (this.megaT > 0 ? 2 : 1);
      for (const it of this.items) {
        it.t += dt; const d = hyp(it.x - p.x, it.y - p.y), big = it.kind !== 'coin' && it.kind !== 'gold';
        if (it.pull > 0 && it.pull < 1 && it.t > .8) it.pull = 1;
        if (d < range * (big ? 1.15 : 1) || it.pull >= 1 && this.phase === 'clear') it.fly = true;
        if (it.fly) { it.sp = Math.min(1500, (it.sp || 260) + 1900 * dt); it.x += (p.x - it.x) / (d || 1) * Math.min(d, it.sp * dt); it.y += (p.y - it.y) / (d || 1) * Math.min(d, it.sp * dt); }
        else it.y += BR.RUN * (it.fall ? 1.7 : it.kind === 'gift' || it.kind === 'lucky' ? .5 : .66) * dt;
        if (d < it.r + 30 && !(this.won && (it.kind === 'gift' || it.kind === 'lucky'))) { it.gone = true; this.take(it); if (this.choosing || this.lucky) break; }
        if (it.y > H + 60) { it.gone = true; if (it.kind === 'gift' || it.kind === 'lucky') this.items.push(this.mkItem(it.kind, this.r(160, W - 160), -80, { r: 48 })); }
      }
      this.items = this.items.filter(i => !i.gone);
    }
    take(it) {
      const k = it.kind, p = this.p;
      if (k === 'coin' || k === 'gold') { const v = this.addCoins(k === 'gold' ? 8 : 1); this.addScore(k === 'gold' ? 60 : 8); this.addFever(k === 'gold' ? 4 : .8); this.emit('coin', { x: it.x, y: it.y, gold: k === 'gold', v }); return; }
      this.emit('item', { kind: k, x: it.x, y: it.y, n: this.ornaments + 1, full: k === 'heart' && this.lives >= this.maxLives });
      if (k === 'gift') return this.openGift();
      if (k === 'lucky') return this.openLucky();
      this.addScore(80);
      if (k === 'heart') { if (this.lives < this.maxLives) this.lives++; else this.addScore(300, p.x, p.y - 90); }
      if (k === 'star') this.gainShield();
      if (k === 'candy') this.candyT = 7;
      if (k === 'clock') { this.clearBullets(p.x, p.y, 9999); this.slowT = 4; }
      if (k === 'cocoa') this.addFever(45);
      if (k === 'ornament') { this.ornaments++; this.addCombo(); if (this.ornaments >= 5) this.lightTree(); }
    }
    lightTree() {
      this.ornaments = 0; this.trees++; this.shake = 14; this.clearBullets(0, 0, 99999); this.gainShield();
      this.addScore(800, this.p.x, this.p.y - 120); this.mobs.slice().forEach(e => { if (e.y > -20) this.hit(e, 120 * this.power * Math.sqrt(this.hpMul), e.x, e.y); });
      for (let i = 0; i < 10; i++) this.items.push(this.mkItem('coin', this.p.x + Math.cos(i / 10 * TAU) * 190, this.p.y + Math.sin(i / 10 * TAU) * 190, { pull: .5 }));
      this.emit('tree', {}); this.goMega();
    }
    /* 거대 변신: 다치지 않고 나무·눈덩이·적을 몸으로 부순다. 이어서 부술수록 점수가 커진다 */
    goMega() { this.megaT = BR.MEGA.t; this.megaN = 0; this.megas++; this.megaTree = .5; this.megaHit = 0; this.p.inv = Math.max(this.p.inv, BR.MEGA.t + 1); this.emit('mega', {}); }
    smash(x, y, kind) { this.megaN++; this.addScore(40 + 10 * Math.min(this.megaN, 12)); this.addCombo(); this.shake = Math.max(this.shake, 9); if (kind !== 'mob') this.items.push(this.mkItem('coin', x, y, { fly: true })); this.emit('smash', { x, y, kind, n: this.megaN }); }
    megaStep(dt) {
      const p = this.p, r = BR.MEGA.r, near = (o, q) => hyp(o.x - p.x, o.y - p.y) < r + q; this.megaT -= dt; this.megaHit -= dt; this.megaTree -= dt;
      if (this.megaTree <= 0 && this.phase === 'wave' && this.megaT > 1.6) { this.megaTree = 1.15; this.treeRow(); }   // 부술 것이 끊기지 않게
      for (const e of this.mobs) { if (e.gone || !near(e, e.r * .7)) continue; if (e === this.boss) { if (this.megaHit <= 0) { this.megaHit = .3; this.shake = Math.max(this.shake, 10); this.hit(e, this.dps() * .5, e.x, e.y); } } else if (e.y > -20) { this.smash(e.x, e.y, 'mob'); e.hp = 0; this.kill(e); } }
      this.obs = this.obs.filter(o => { if (!near(o, o.r)) return true; this.smash(o.x, o.y, 'tree'); return false; });
      this.balls = this.balls.filter(b => { if (b.warn > 0 || !near(b, b.r)) return true; this.smash(b.x, b.y, 'ball'); return false; });
      this.clearBullets(p.x, p.y, r + 20);
      if (this.megaT <= 0) { this.megaT = 0; this.clearBullets(p.x, p.y, 420); this.p.inv = Math.max(this.p.inv, 1.2); this.emit('megaend', { n: this.megaN }); }
    }
    /* 깜짝 이벤트: 챕터마다 한 번. 코인 비 또는 꼬리잡기 행렬 */
    party() {
      const k = this.rand() < .5 ? 'rain' : 'parade'; if (k === 'rain') this.rainT = 4;
      else { const x = this.r(230, W - 230); for (let i = 0; i < 9; i++) this.spawn('sweep', { x, y: -80 - i * 78, ph: i * .45, hp: 8 * this.hpMul, size: 84, r: 34, fire: 99, parade: true }); }
      this.emit('party', { kind: k });
    }
    rainStep(dt) { this.rainN = (this.rainN || 0) - dt; if (this.rainN <= 0) { this.rainN = .13; this.items.push(this.mkItem('coin', this.r(60, W - 60), -40, { fall: 1 })); } }
    director(dt) {
      const c = this.chap, m = this.mode; this.chT += dt;
      if (this.phase === 'clear') {
        this.clearT -= dt; if (this.rushT > 0) { this.rushT -= dt; this.rainStep(dt); if (this.rushT <= 0 && this.rushGift) { this.items.push(this.mkItem('gift', ...this.rushGift, { pull: .4 })); this.rushGift = null; } }
        if (this.clearT <= 0 && !this.items.some(i => i.kind === 'gift' || i.kind === 'lucky') && !(this.won && !this.endless)) this.startChapter(this.ch + 1);
        return;
      }
      if (this.rainT > 0) { this.rainT -= dt; this.rainStep(dt); }
      this.coinT -= dt; if (this.coinT <= 0) { this.coinT = this.phase === 'boss' ? 7 : this.r(4.2, 5.6); this.coinLine(); }
      this.ornT -= dt; if (this.ornT <= 0) { this.ornT = this.r(6.5, 9); this.items.push(this.mkItem('ornament', this.r(100, W - 100), -60)); }
      if (this.sleigh) {
        const s = this.sleigh; s.x += s.vx * dt; s.drop -= dt;
        if (s.drop <= 0 && s.x > 40 && s.x < W - 40) { s.drop = .3; s.n++; this.items.push(this.mkItem(s.n === 4 ? this.helpItem() : s.n % 3 === 0 ? 'gold' : 'coin', s.x, s.y + 40)); }
        if (s.x < -200 || s.x > W + 200) this.sleigh = null;
      }
      if (this.phase === 'boss') { if (this.dry > 17) { this.dry = 0; this.items.push(this.mkItem(this.helpItem(), this.r(120, W - 120), -60)); } return; }
      if (this.chT > this.sleighAt) { this.sleighAt = 1e9; const l = this.rand() < .5; this.sleigh = { x: l ? -160 : W + 160, y: this.H * .3, vx: l ? 260 : -260, drop: .4, n: 0 }; this.emit('sleigh', {}); }
      if (this.chT > this.partyAt) { this.partyAt = 1e9; this.party(); }
      if (!this.giftDone && this.chT > this.giftAt) { this.giftDone = true; this.items.push(this.mkItem('gift', this.r(200, W - 200), -80)); }
      if (this.goldAt.length && this.chT > this.goldAt[0]) { this.goldAt.shift(); const e = this.spawn('sweep', { gold: true, x: W / 2, y: -100, hp: 26 * 4.2 * this.hpMul, size: 150, r: 54 }); e.max = e.hp; this.emit('goldin', {}); }
      const left = c.len - this.chT;
      if (left <= 0) { if (left > -5 && this.mobs.length > 0) return; this.mobs.forEach(e => e.t = 99); if (!this.warned) { this.warned = true; this.emit('bosswarn', { id: this.bossId }); this.warnT = 2; } this.warnT -= dt; if (this.warnT <= 0) { this.warned = false; this.bossIn(); } return; }
      this.waveT -= dt * m.rate;
      if ((this.waveT <= 0 || (this.mobs.length === 0 && this.t > 4 && this.waveT < 1.4)) && this.mobs.length < 6 + Math.min(4, this.tier)) { this.wave(); this.waveT = Math.max(1.3, 3.5 - this.tier * BR.TUNE.wave - this.chT / c.len * .6); }
      this.treeT -= dt; if (this.treeT <= 0 && left > 3) { this.treeT = this.r(7, 10) - Math.min(2.5, this.tier * .4); this.treeRow(); }
      if (c.fall === 'snow') { this.ballT -= dt; if (this.ballT <= 0 && left > 3) { this.ballT = this.r(9, 13); this.rollBalls((this.tier > 2 ? 2 : 1) + (this.ch > 0 && this.mode.extra || 0)); } }
    }
  }
  BR.Run = Run;
})(typeof window !== 'undefined' ? window : globalThis);
