/* 화면 그리기: 그림 불러오기, 길·장식·날씨, 캐릭터·적·탄, 이펙트. 규칙(game.js)은 읽기만 한다. */
'use strict';
(function (g) {
  const BR = g.BR, { W, clamp, lerp } = BR, TAU = Math.PI * 2, DIR = 'assets/img/';
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d', { alpha: false });
  const img = {}, waiting = {}; let S = 1, H = 1280, quality = 1, reduced = false;
  try { const mq = matchMedia('(prefers-reduced-motion: reduce)'); reduced = mq.matches; mq.addEventListener('change', e => reduced = e.matches); } catch (e) {}

  /* ---------- 그림 불러오기(실패하면 세 번까지 다시) ---------- */
  function load(n) {
    if (waiting[n]) return waiting[n];
    return waiting[n] = new Promise(res => {
      let tries = 0; const go = () => { const im = new Image(); im.onload = () => { const ok = () => { img[n] = im; res(true); }; if (!im.decode || document.hidden) ok(); else { setTimeout(ok, 1500); im.decode().then(ok, ok); }   /* 가려진 화면에서는 decode가 끝나지 않는다 */ }; im.onerror = () => { if (++tries < 3) setTimeout(go, 600 * tries); else { delete waiting[n]; res(false); } }; im.src = DIR + n + '.webp'; }; go();
    });
  }
  const chapterArt = i => { const c = BR.CHAPTERS[i % 5]; return ['bg_road_' + c.bg, ...Object.values(BR.MOB_ART[c.id]), BR.TREE_ART[c.id], BR.BOSSES[c.boss].art]; };
  const charArt = i => { const a = BR.CHARS[i].art; return ['', '_f2', '_left', '_left_f2', '_right', '_right_f2'].map(s => a + s); };
  const COMMON = ['item_coin', 'item_gold', 'item_star', 'item_candy', 'item_heart', 'item_gift', 'item_ornament', 'item_clock', 'item_cocoa', 'hazard_snowball', 'buddy_snowman', 'event_sleigh'];

  /* ---------- 크기에 맞춘 그림 캐시 ---------- */
  let cache = new Map();
  function spr(n, size, white) {
    const im = img[n]; if (!im) return null; const key = n + '|' + size + (white ? '|w' : ''); let c = cache.get(key); if (c) return c;
    const px = Math.max(2, Math.round(size * S)); c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, px, px);
    if (white) { x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(255,255,255,.75)'; x.fillRect(0, 0, px, px); }
    if (cache.size > 220) cache.clear(); cache.set(key, c); return c;
  }
  function made(key, w, h, fn) { let c = cache.get(key); if (c) return c; c = document.createElement('canvas'); c.width = Math.ceil(w * S); c.height = Math.ceil(h * S); const x = c.getContext('2d'); x.scale(S, S); fn(x); cache.set(key, c); return c; }
  function put(n, x, y, size, o) {
    o = o || {}; const c = spr(n, size, o.white); if (!c) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(x, y, size * .3, 0, TAU); ctx.fill(); return; }
    const s = size; if (!o.rot && !o.sx && !o.sy && !o.flip) { if (o.a != null) ctx.globalAlpha = o.a; ctx.drawImage(c, x - s / 2, y - s / 2, s, s); if (o.a != null) ctx.globalAlpha = 1; return; }
    ctx.save(); if (o.a != null) ctx.globalAlpha = o.a; ctx.translate(x, y); if (o.rot) ctx.rotate(o.rot); ctx.scale((o.sx || 1) * (o.flip ? -1 : 1), o.sy || 1); ctx.drawImage(c, -s / 2, -s / 2, s, s); ctx.restore();
  }
  function shadow(x, y, rx, a) { ctx.fillStyle = 'rgba(24,18,60,' + (a || .2) + ')'; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * .32, 0, 0, TAU); ctx.fill(); }

  /* ---------- 색 ---------- */
  const PAL = {
    winter: { b: '#6a3df0', c: '#efe6ff', o: '#24106b', edge: '#dcebff', fall: ['#fff', '#eaf4ff'] },
    spring: { b: '#2b55ff', c: '#e3ebff', o: '#0b1a66', edge: '#ffdcea', fall: ['#ffc1dc', '#ff9cc8', '#fff0f6'] },
    summer: { b: '#ff4b2b', c: '#fff0c9', o: '#6b1405', edge: '#fff2cf', fall: ['#fff7c9', '#ffffff'] },
    autumn: { b: '#7b2ff7', c: '#ffe9ff', o: '#2b0a63', edge: '#ffe0b0', fall: ['#ff9b3d', '#e8592b', '#ffce54'] },
    night: { b: '#ff3d81', c: '#ffe8f1', o: '#4a0522', edge: '#8fa2ff', fall: ['#fff', '#cfdcff'] }
  };
  const BULB = ['#ff4d5e', '#ffd23d', '#38d978', '#4aa8ff', '#ff8ae0'];

  /* ---------- 이펙트 ---------- */
  const parts = [], rings = [], texts = [], prints = []; let flash = 0, flashCol = '#fff', edge = 0, bannerFx = 0;
  function burst(x, y, n, cols, sp, o) {
    o = o || {}; n = Math.round(n * quality * (reduced ? .5 : 1)); const room = 320 - parts.length; if (n > room) n = room;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (.35 + Math.random() * .85); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g == null ? 420 : o.g, r: (o.r || 7) * (.5 + Math.random() * .8), c: cols[i % cols.length], t: 0, life: (o.life || .6) * (.6 + Math.random() * .7), k: o.k || 'dot', rot: Math.random() * 6, vr: (Math.random() - .5) * 12 }); }
  }
  const ring = (x, y, r0, r1, col, t, w) => { if (rings.length < 30) rings.push({ x, y, r0, r1, col, t: 0, life: t || .45, w: w || 9 }); };
  function text(x, y, s, col, size) { if (texts.length > 14) texts.shift(); texts.push({ x: clamp(x, 80, W - 80), y, s, col, size: size || 30, t: 0 }); }

  /* ---------- 길 ---------- */
  function road(scroll, chap) {
    const n = 'bg_road_' + chap.bg, im = img[n];
    if (!im) { ctx.fillStyle = { winter: '#a9c4ec', spring: '#c9a0b4', summer: '#86b7bd', autumn: '#b07f4c' }[chap.bg]; ctx.fillRect(0, 0, W, H); }
    else {
      /* 길이 화면의 넓은 부분을 쓰도록 가로를 키워 가운데만 쓴다 */
      const Z = 1.36, sw = im.width / Z, sx = (im.width - sw) / 2, dh = im.height * Z * (W / im.width); let y = (scroll % dh) - dh; ctx.imageSmoothingQuality = 'medium';
      for (; y < H; y += dh) if (y + dh > 0) ctx.drawImage(im, sx, 0, sw, im.height, 0, Math.floor(y), W, Math.ceil(dh) + 1);
    }
    if (chap.night) { ctx.fillStyle = 'rgba(28,22,104,.62)'; ctx.fillRect(0, 0, W, H); }
  }
  function cane() { return made('cane', 80, 170, x => { x.lineCap = 'round'; const p = () => { x.beginPath(); x.moveTo(26, 160); x.lineTo(26, 48); x.arc(46, 48, 20, Math.PI, TAU); x.lineTo(66, 60); }; x.lineWidth = 24; x.strokeStyle = 'rgba(60,10,40,.55)'; p(); x.stroke(); x.lineWidth = 18; x.strokeStyle = '#fff'; p(); x.stroke(); x.setLineDash([11, 13]); x.lineCap = 'butt'; x.strokeStyle = '#f0304a'; p(); x.stroke(); x.setLineDash([]); x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.65)'; x.beginPath(); x.moveTo(21, 150); x.lineTo(21, 52); x.stroke(); }); }
  function glow(col, r) { return made('glow' + col + r, r * 2, r * 2, x => { const q = x.createRadialGradient(r, r, 0, r, r, r); q.addColorStop(0, col); q.addColorStop(1, col.length === 7 ? col + '00' : 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, r * 2, r * 2); }); }
  /* 양쪽 가장자리: 지팡이 사탕 기둥 사이로 늘어진 전구 줄 + 계절 나무 */
  function sides(scroll, chap, time) {
    const GAP = 300, off = scroll % GAP, base = Math.floor(scroll / GAP), tree = BR.TREE_ART[chap.id], c = cane();
    for (let i = -1; i * GAP < H + GAP * 2; i++) {
      const y = i * GAP + off - 60, id = i - base;
      for (const s of [-1, 1]) {
        const px = s < 0 ? 16 : W - 16;
        ctx.strokeStyle = 'rgba(30,40,50,.6)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, y - 60); ctx.quadraticCurveTo(px - s * 34, y + GAP / 2 - 40, px, y + GAP - 60); ctx.stroke();
        for (let b = 1; b < 6; b++) { const t = b / 6, bx = (1 - t) * (1 - t) * px + 2 * (1 - t) * t * (px - s * 34) + t * t * px, by = y - 60 + GAP * t, lit = Math.sin(time * 3 + b * 1.7 + id) > -.35, col = BULB[(((b + id) % 5) + 5) % 5]; if (lit && quality > .5) ctx.drawImage(glow(col, 22), bx - 22, by - 18, 44, 44); ctx.fillStyle = lit ? col : '#5a4a5a'; ctx.beginPath(); ctx.ellipse(bx, by + 4, 6, 8, 0, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(bx - 2, by + 1, 2, 0, TAU); ctx.fill(); }
      }
      if (((id % 2) + 2) % 2 === 0) { put(tree, -14, y + 30, 170); put(tree, W + 14, y + 180, 170); }
      ctx.drawImage(c, -12, y - 128, 80, 170); ctx.save(); ctx.translate(W + 12, y - 128); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0, 80, 170); ctx.restore();
    }
  }
  /* ---------- 날씨 ---------- */
  const flakes = Array.from({ length: 54 }, () => ({ x: Math.random() * W, y: Math.random() * 1700, z: .4 + Math.random(), ph: Math.random() * 6, r: Math.random() * 6 }));
  function weather(kind, time, dt, run) {
    const n = Math.round(flakes.length * quality * (reduced ? .4 : 1)), cols = PAL[BR._chapId || 'winter'].fall;
    for (let i = 0; i < n; i++) {
      const f = flakes[i]; f.y += (kind === 'snow' ? 150 : 110) * f.z * dt + run * .45 * f.z * dt; f.x += Math.sin(time * 1.3 + f.ph) * 34 * f.z * dt; if (f.y > H + 20) { f.y = -20; f.x = Math.random() * W; }
      /* 계절이 달라도 크리스마스 눈이 조금 섞인다 */
      const snow = kind === 'snow' || i % 4 === 0; ctx.globalAlpha = .35 + .4 * Math.min(1, f.z * .7); ctx.fillStyle = snow ? '#fff' : cols[i % cols.length];
      if (snow || kind === 'spark') { ctx.beginPath(); ctx.arc(f.x, f.y, (snow ? 3.6 : 2.6) * f.z, 0, TAU); ctx.fill(); } else { ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.r + time * 1.6 * f.z); ctx.beginPath(); ctx.ellipse(0, 0, 9 * f.z, 5 * f.z * Math.abs(Math.cos(time * 2 + f.ph)) + 1.5, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    } ctx.globalAlpha = 1;
  }

  /* ---------- 탄 ---------- */
  function bulletSprite(pal, clear) { return made('bul' + pal.b + clear, 60, 60, x => { const r = clear ? 17 : 14; x.fillStyle = clear ? '#fff' : pal.b + '44'; x.beginPath(); x.arc(30, 30, clear ? 24 : 24, 0, TAU); x.fill(); x.fillStyle = clear ? '#111' : pal.o; x.beginPath(); x.arc(30, 30, r + 4, 0, TAU); x.fill(); const q = x.createRadialGradient(26, 25, 1, 30, 30, r); const b = clear ? '#ff0033' : pal.b; q.addColorStop(0, '#fff'); q.addColorStop(.38, clear ? '#ffb3c0' : pal.c); q.addColorStop(.62, b); q.addColorStop(1, b); x.fillStyle = q; x.beginPath(); x.arc(30, 30, r, 0, TAU); x.fill(); }); }
  function shotSprite(col, big) { return made('shot' + col + big, 40, 76, x => { const w = big ? 13 : 9; x.fillStyle = col + '55'; x.beginPath(); x.ellipse(20, 36, w + 6, 34, 0, 0, TAU); x.fill(); x.fillStyle = '#4a1530'; x.beginPath(); x.ellipse(20, 30, w + 2.5, 25, 0, 0, TAU); x.fill(); x.fillStyle = col; x.beginPath(); x.ellipse(20, 30, w, 22.5, 0, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.ellipse(18, 24, w * .45, 13, 0, 0, TAU); x.fill(); }); }

  /* ---------- 플레이어 ---------- */
  let stride = 0, foot = 0, dir = 0, ghosts = [];
  function player(R, time, dt, still) {
    const p = R.p, art = R.c.art; if (!still) stride += dt * (6.6 + (p.dashT > 0 ? 5 : 0));
    const f = Math.floor(stride) % 2; if (f !== foot) { foot = f; if (!R.dead) { BR.onStep && BR.onStep(); prints.push({ x: p.x + (f ? 14 : -14), y: p.y + 74, t: 0 }); if (R.chap.fall === 'snow') burst(p.x + (f ? 16 : -16), p.y + 74, 3, ['#ffffff', '#dfeaff'], 80, { r: 5, up: 50, life: .35 }); } }
    const want = p.vx < -120 ? -1 : p.vx > 120 ? 1 : 0; dir = want; const suf = (dir < 0 ? '_left' : dir > 0 ? '_right' : '') + (f ? '_f2' : ''), n = img[art + suf] ? art + suf : img[art] ? art : art + '_front';
    const u = stride % 1, bob = Math.sin(u * Math.PI) * 11, sq = 1 + Math.sin(u * TAU) * .025, size = 176;
    shadow(p.x, p.y + 78, 44 - bob * .8, .28);
    if (R.feverT > 0) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(time * 1.4); ctx.globalAlpha = .5 + .15 * Math.sin(time * 9); for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); ctx.fillStyle = i % 2 ? '#ffe26b' : '#ff9f43'; ctx.beginPath(); ctx.moveTo(0, -56); ctx.lineTo(13, -128); ctx.lineTo(-13, -128); ctx.fill(); } ctx.restore(); }
    if (p.dashT > 0) { ghosts.push({ x: p.x, y: p.y, n, t: 0 }); if (ghosts.length > 7) ghosts.shift(); }
    ghosts = ghosts.filter(q => (q.t += dt) < .22); ghosts.forEach(q => put(q.n, q.x, q.y, size, { a: .4 * (1 - q.t / .22) }));
    const blink = p.inv > 0 && !(p.dashT > 0) && Math.floor(time * 14) % 2 === 0;
    if (!R.dead) put(n, p.x, p.y - bob, size, { a: blink ? .45 : 1, sx: sq, sy: 2 - sq, rot: clamp(p.vx / 5200, -.12, .12), white: p.hurtT > .45 });
    else put(art + '_front', p.x, p.y + 30, size, { rot: 1.45 });
    if (R.shield > 0 && !R.dead) for (let i = 0; i < R.shield; i++) { ctx.strokeStyle = i ? 'rgba(255,220,110,.9)' : 'rgba(120,215,255,.9)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(p.x, p.y, 92 + i * 9, time * 2 * (i ? -1 : 1), time * 2 * (i ? -1 : 1) + 5); ctx.stroke(); }
    /* 맞는 곳은 이 작은 점뿐 */
    if (!R.dead) { ctx.fillStyle = '#5a1030'; ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(p.x, p.y, 6.5, 0, TAU); ctx.fill(); }
  }
  /* ---------- 한 장 ---------- */
  let shX = 0, shY = 0;
  function frame(R, dt, time, still) {
    ctx.setTransform(S, 0, 0, S, 0, 0); const chap = R.chap, pal = PAL[chap.id]; BR._chapId = chap.id; const set = BR.save.d.set, fdt = still ? 0 : dt;
    const mag = set.shake && !reduced ? R.shake : 0; shX = (Math.random() - .5) * mag * 1.5; shY = (Math.random() - .5) * mag * 1.5;
    road(R.scroll, chap); ctx.translate(shX, shY);
    for (const p of prints) { p.t += fdt; p.y += BR.RUN * fdt; } while (prints.length && (prints[0].y > H + 20 || prints.length > 40)) prints.shift(); ctx.fillStyle = chap.fall === 'snow' ? 'rgba(70,100,170,.22)' : 'rgba(50,25,20,.16)'; for (const p of prints) { ctx.beginPath(); ctx.ellipse(p.x, p.y, 8, 13, 0, 0, TAU); ctx.fill(); }
    /* 예고 표시 */
    for (const b of R.balls) if (b.warn > 0) { const a = .22 + .18 * Math.sin(time * 16); ctx.fillStyle = 'rgba(255,50,80,' + a + ')'; ctx.fillRect(b.x - 58, 0, 116, H); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#b3123a'; ctx.lineWidth = 6; for (let i = 0; i < 4; i++) { const y = 210 + i * 190 + (time * 260) % 190; ctx.beginPath(); ctx.moveTo(b.x - 24, y); ctx.lineTo(b.x, y + 22); ctx.lineTo(b.x + 24, y); ctx.stroke(); } }
    for (const e of R.mobs) if (e.type === 'dive' && e.st === 1) { ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.ang - Math.PI / 2); ctx.fillStyle = 'rgba(255,50,80,' + (.16 + .3 * (1 - e.aim / .8)) + ')'; ctx.fillRect(-26, 20, 52, H); ctx.restore(); }
    sides(R.scroll, chap, time);
    /* 나무 장애물: 빨간 고리로 장식과 구분 */
    for (const o of R.obs) { ctx.strokeStyle = 'rgba(255,40,70,.85)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(o.x, o.y + 6, 52, 21, 0, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,40,70,.2)'; ctx.fill(); put(o.art, o.x, o.y - 48, 150); }
    for (const it of R.items) {
      const bob = Math.sin(it.t * 4) * 5, k = it.kind;
      if (k === 'coin') { shadow(it.x, it.y + 30, 17, .16); put('item_coin', it.x, it.y, 54, { sx: Math.abs(Math.cos(it.t * 3.2)) * .75 + .25 }); continue; }
      const col = { heart: '#ff5a7a', star: '#5ad1ff', candy: '#ff8ad8', clock: '#c79bff', cocoa: '#ffb36b', ornament: '#ff6b6b', gift: '#ffe26b', gold: '#ffe26b', lucky: '#ffb300' }[k], sz = k === 'gift' ? 122 : k === 'lucky' ? 150 : 78; if (k === 'lucky') ctx.drawImage(glow('#ffd23d', 120), it.x - 190, it.y - 190, 380, 380); ctx.drawImage(glow(col, 70), it.x - sz, it.y - sz, sz * 2, sz * 2); shadow(it.x, it.y + sz * .5, sz * .3, .2); put('item_' + (k === 'lucky' ? 'gift' : k), it.x, it.y + bob, sz, k === 'gift' || k === 'lucky' ? { rot: Math.sin(it.t * 7) * .09 } : null);
    }
    for (const b of R.balls) if (b.warn <= 0) { shadow(b.x, b.y + 58, 56, .3); put('hazard_snowball', b.x, b.y, 160, { rot: b.rot }); }
    if (R.sleigh) { const s = R.sleigh; shadow(s.x, s.y + 150, 90, .12); put('event_sleigh', s.x, s.y + Math.sin(time * 5) * 8, 230, { flip: s.vx < 0 }); burst(s.x - Math.sign(s.vx) * 90, s.y + 20, 1, ['#ffe26b', '#fff'], 60, { r: 5, k: 'star', g: 60, life: .8 }); }
    for (const e of R.mobs) {
      const boss = e === R.boss, w = e.flash > 0, air = e.type !== 'turret' && e.type !== 'slide'; if (e.gone) continue;
      shadow(e.x, e.y + e.size * (air ? .62 : .44), e.size * .26, .2); const kick = e.kick > 0 ? 1.1 : 1, br = 1 + Math.sin(time * (boss ? 3 : 6) + (e.ph || 0)) * .03;
      if (boss) { const a = e.atk && e.atk.t < 0 ? 1 + e.atk.t * -.24 : 1; if (e.raged) ctx.drawImage(glow('#ff3355', 120), e.x - e.size * .75, e.y - e.size * .75, e.size * 1.5, e.size * 1.5); put(e.art, e.x, e.y + Math.sin(time * 2.2) * 8, e.size, { white: w || (e.atk && e.atk.t < 0 && Math.floor(time * 16) % 2 === 0), sx: br * a, sy: (2 - br) * a }); }
      else {
        if (e.gold) { const q = 150 + Math.sin(time * 6) * 14; ctx.drawImage(glow('#ffc400', 120), e.x - q, e.y - q, q * 2, q * 2); if (!w) burst(e.x + (Math.random() - .5) * 110, e.y + (Math.random() - .5) * 90, Math.random() < .3 ? 2 : 0, ['#ffe26b', '#fff'], 50, { r: 6, k: 'star', g: 40, life: .7 }); }
        const flip = (e.type === 'cross' || e.type === 'slide') && e.vx < 0; put(e.art, e.x, e.y + (air ? Math.sin(time * 7 + e.ph) * 6 : 0), e.size, { white: w, sx: br * kick, sy: (2 - br) * kick, flip, rot: e.type === 'dive' && e.st === 2 ? .25 * Math.sign(e.vx) : 0 });
        if (e.hp < e.max) { const bw = 62; ctx.fillStyle = 'rgba(40,10,40,.75)'; ctx.fillRect(e.x - bw / 2 - 2, e.y - e.size * .56 - 2, bw + 4, 10); ctx.fillStyle = '#ff5a7a'; ctx.fillRect(e.x - bw / 2, e.y - e.size * .56, bw * Math.max(0, e.hp / e.max), 6); }
      }
    }
    const sc = shotSprite(R.c.shot, false), sb = shotSprite('#ff8ad8', true);
    for (const s of R.shots) { if (s.comet) { ctx.drawImage(glow('#8fdcff', 90), s.x - 90, s.y - 60, 180, 220); put('hazard_snowball', s.x, s.y, 120, { rot: time * 9 }); } else if (s.snow) { ctx.fillStyle = '#4f7fc4'; ctx.beginPath(); ctx.arc(s.x, s.y, 13, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, 10, 0, TAU); ctx.fill(); } else if (Math.abs(s.vx) > 90) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vx, -s.vy)); ctx.drawImage(s.big ? sb : sc, -20, -30, 40, 76); ctx.restore(); } else ctx.drawImage(s.big ? sb : sc, s.x - 20, s.y - 30, 40, 76); }
    for (const b of R.buddies) { shadow(b.x, b.y + 40, 26, .22); put('buddy_snowman', b.x, b.y - Math.abs(Math.sin(time * 8 + b.x * .01)) * 6, 92, { sy: b.kick > 0 ? .88 : 1, sx: b.kick > 0 ? 1.1 : 1 }); }
    player(R, time, dt, still);
    const bs = bulletSprite(pal, set.clear), bz = set.clear ? 66 : 60; for (const b of R.bul) { const z = b.t < .12 ? bz * (.4 + b.t * 5) : bz; ctx.drawImage(bs, b.x - z / 2, b.y - z / 2, z, z); }
    /* 이펙트 */
    for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += dt; const u = q.t / q.life; if (u >= 1) { rings.splice(i, 1); continue; } ctx.globalAlpha = 1 - u; ctx.strokeStyle = q.col; ctx.lineWidth = q.w * (1 - u) + 1; ctx.beginPath(); ctx.arc(q.x, q.y, lerp(q.r0, q.r1, 1 - (1 - u) * (1 - u)), 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i]; q.t += dt; const u = q.t / q.life; if (u >= 1) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; ctx.globalAlpha = 1 - u * u; ctx.fillStyle = q.c; const r = q.r * (1 - u * .5);
      if (q.k === 'star') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.beginPath(); for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, l = j % 2 ? r * .42 : r * 1.5; ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); } ctx.fill(); ctx.restore(); } else if (q.k === 'paper') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillRect(-r, -r * .5, r * 2, r); ctx.restore(); } else { ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.fill(); }
    } ctx.globalAlpha = 1;
    weather(chap.fall, time, dt, still ? 0 : BR.RUN);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (let i = texts.length - 1; i >= 0; i--) { const q = texts[i]; q.t += dt; if (q.t > .85) { texts.splice(i, 1); continue; } const u = q.t / .85, s = u < .14 ? .6 + u / .14 * .55 : 1.15 - Math.min(.15, (u - .14)); ctx.globalAlpha = u > .65 ? (1 - u) / .35 : 1; ctx.font = Math.round(q.size * s) + 'px Jua,sans-serif'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(54,14,50,.92)'; ctx.strokeText(q.s, q.x, q.y - u * 46); ctx.fillStyle = q.col; ctx.fillText(q.s, q.x, q.y - u * 46); } ctx.globalAlpha = 1;
    ctx.setTransform(S, 0, 0, S, 0, 0);
    if (R.feverT > 0) frameGlow('255,190,40', .34 + .1 * Math.sin(time * 8)); else if (R.slowT > 0) frameGlow('150,110,255', .3);
    edge = R.lives === 1 && !R.dead ? Math.min(1, edge + dt * 3) : Math.max(0, edge - dt * 3); if (edge > 0) frameGlow('255,30,70', edge * (.26 + .14 * Math.sin(time * 5)));
    if (flash > 0) { ctx.globalAlpha = Math.min(reduced ? .15 : .55, flash); ctx.fillStyle = flashCol; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; flash = Math.max(0, flash - dt * 2.4); }
  }
  function frameGlow(rgb, a) { const c = made('fg' + rgb, 90, 8, x => { const q = x.createLinearGradient(0, 0, 90, 0); q.addColorStop(0, 'rgba(' + rgb + ',1)'); q.addColorStop(1, 'rgba(' + rgb + ',0)'); x.fillStyle = q; x.fillRect(0, 0, 90, 8); }); ctx.globalAlpha = a; ctx.drawImage(c, 0, 0, 90, H); ctx.save(); ctx.translate(W, 0); ctx.scale(-1, 1); ctx.drawImage(c, 0, 0, 90, H); ctx.restore(); ctx.save(); ctx.rotate(Math.PI / 2); ctx.drawImage(c, 0, -W, 70, W); ctx.restore(); ctx.save(); ctx.translate(0, H); ctx.rotate(-Math.PI / 2); ctx.drawImage(c, 0, 0, 70, W); ctx.restore(); ctx.globalAlpha = 1; }

  /* 규칙에서 온 일을 이펙트로 */
  const CONF = ['#ff4d5e', '#ffd23d', '#38d978', '#4aa8ff', '#ff8ae0', '#fff'];
  function onEvent(e, R) {
    switch (e.k) {
      case 'hit': if (quality > .5) burst(e.x, e.y, e.boss ? 3 : 2, ['#fff', '#ffe9a8'], 190, { r: 5, life: .25, g: 0 }); break;
      case 'kill': burst(e.x, e.y, 14, ['#fff', '#ffe26b', PAL[R.chap.id].b], 330, { r: 9, k: 'star' }); burst(e.x, e.y, 8, ['#ffffff'], 170, { r: 14, g: -40, life: .4 }); ring(e.x, e.y, 20, 92, '#fff', .3, 10); break;
      case 'coin': burst(e.x, e.y, 3, ['#ffe26b', '#fff'], 150, { r: 5, k: 'star', g: 0, life: .3 }); break;
      case 'score': if (e.label !== 'near' && e.v >= 60) text(e.x, e.y, '+' + e.v, '#fff', e.v > 1500 ? 48 : 28); break;
      case 'near': text(R.p.x, R.p.y - 96, BR.t('near'), '#8ff0ff', 28); ring(R.p.x, R.p.y, 20, 58, '#8ff0ff', .25, 5); break;
      case 'item': { burst(e.x, e.y, 12, ['#ffe26b', '#fff', '#ff8ad8'], 260, { r: 8, k: 'star', g: 80 }); ring(R.p.x, R.p.y, 30, 110, '#ffe26b', .35, 8); break; }
      case 'fizz': burst(e.x, e.y, 3, ['#fff', PAL[R.chap.id].b], 120, { r: 5, g: 0, life: .3 }); break;
      case 'shield': ring(R.p.x, R.p.y, 130, 88, '#7ad8ff', .35, 9); break;
      case 'block': flash = .25; flashCol = '#8fdcff'; ring(e.x, e.y, 50, 190, '#8fdcff', .4, 14); burst(e.x, e.y, 18, ['#bdefff', '#fff', '#5ab8ff'], 380, { r: 9, k: 'paper' }); text(e.x, e.y - 110, BR.t('blocked'), '#bdefff', 36); break;
      case 'hurt': flash = .4; flashCol = '#ff3355'; ring(e.x, e.y, 40, 300, '#ff5a7a', .45, 16); burst(e.x, e.y, 20, ['#ffe26b', '#fff', '#ff5a7a'], 400, { r: 9 }); break;
      case 'dash': ring(e.x, e.y, 20, 100, '#fff', .28, 8); burst(e.x, e.y + 50, 10, ['#fff', '#dff0ff'], 220, { r: 9, g: 0, life: .4 }); break;
      case 'bell': ring(e.x, e.y, 30, e.rad, '#ffd23d', .5, 14); ring(e.x, e.y, 10, e.rad * .75, '#fff', .45, 6); break;
      case 'levelup': ring(R.p.x, R.p.y, 30, 200, '#8fff9d', .45, 12); burst(R.p.x, R.p.y, 14, ['#8fff9d', '#fff', '#ffe26b'], 300, { r: 8, k: 'star' }); text(R.p.x, R.p.y - 120, BR.t('levelup'), '#b8ffbf', 40); break;
      case 'evolve': flash = .5; flashCol = '#ffe26b'; for (let i = 0; i < 3; i++) ring(R.p.x, R.p.y, 30, 300 + i * 220, ['#ffd23d', '#fff', '#ff4d5e'][i], .6 + i * .15, 22); burst(R.p.x, R.p.y, 60, CONF, 680, { r: 10, k: 'star', life: 1.1 }); break;
      case 'streak': text(W / 2, H * .36, e.n + '  ' + BR.t('streak' + e.lv), ['#fff', '#ffe26b', '#ff9a3d', '#ff5a7a'][e.lv], 50 + e.lv * 8); break;
      case 'goldkill': flash = .25; flashCol = '#ffe26b'; ring(e.x, e.y, 30, 260, '#ffd23d', .5, 18); burst(e.x, e.y, 36, ['#ffe26b', '#ffb300', '#fff'], 520, { r: 10, k: 'star', life: .9 }); break;
      case 'meteor': ring(e.x, e.y, 30, e.rad, '#ff9a3d', .35, 18); burst(e.x, e.y, 16, ['#ff9a3d', '#ffe26b', '#fff'], 380, { r: 10 }); break;
      case 'giftbomb': burst(e.x, e.y, 9, CONF, 270, { r: 8, k: 'paper' }); ring(e.x, e.y, 10, 74, '#ffe26b', .28, 9); break;
      case 'fever': flash = .3; flashCol = '#ffe26b'; ring(R.p.x, R.p.y, 40, 520, '#ffd23d', .6, 20); burst(R.p.x, R.p.y, 30, CONF, 520, { r: 9, k: 'star' }); break;
      case 'tree': flash = .5; flashCol = '#fff6c9'; ring(R.p.x, R.p.y, 40, 900, '#38d978', .8, 26); ring(R.p.x, R.p.y, 20, 700, '#ff4d5e', .8, 18); burst(W / 2, H * .4, 70, CONF, 720, { r: 10, k: 'star', life: 1.2 }); break;
      case 'slam': ring(e.x, e.y, 60, 320, '#fff', .4, 18); burst(e.x, e.y + 60, 20, ['#fff', '#ffe9c9'], 380, { r: 12 }); break;
      case 'rage': flash = .3; flashCol = '#ff3355'; ring(e.x, e.y, 60, 600, '#ff3355', .6, 22); break;
      case 'bossdown': flash = .6; flashCol = '#fff'; for (let i = 0; i < 3; i++) ring(e.x, e.y, 30, 360 + i * 200, ['#fff', '#ffd23d', '#ff4d5e'][i], .6 + i * .15, 22); burst(e.x, e.y, 80, CONF, 760, { r: 11, k: 'paper', life: 1.3 }); break;
      case 'revive': flash = .5; flashCol = '#fff'; ring(R.p.x, R.p.y, 30, 500, '#38d978', .6, 20); break;
      case 'picked': ring(R.p.x, R.p.y, 30, 260, '#ffd23d', .45, 14); burst(R.p.x, R.p.y, 18, CONF, 340, { r: 8, k: 'star' }); break;
    }
  }
  const party = () => { for (let i = 0; i < 2; i++) burst(80 + Math.random() * (W - 160), H * (.1 + Math.random() * .35), 26, CONF, 420, { r: 10, k: i ? 'paper' : 'star', life: 1.4, g: 260 }); };
  let slowN = 0, fastT = 0, dprCap = 2;
  const Rd = BR.render = {
    img, load, party, chapterArt, charArt, COMMON, frame, onEvent,
    fit(w, h, stageH) { H = stageH; const dpr = Math.min(g.devicePixelRatio || 1, dprCap); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); S = cv.width / W; cache = new Map(); this.size = [w, h, stageH]; },
    /* 느린 기기: 먼저 이펙트를 줄이고, 그래도 느리면 해상도를 낮춘다 */
    perf(ms) { if (ms > 250) return; if (ms > 37) { slowN++;   /* 절전 모드의 30장은 느린 것으로 보지 않는다 */ fastT = 0; } else { slowN = Math.max(0, slowN - .5); fastT += ms; } if (slowN > 50) { slowN = 0; if (quality > .5) quality = .5; else if (dprCap > 1) { dprCap = Math.max(1, dprCap - .5); this.fit(...this.size); } } if (fastT > 20000 && quality < 1) { quality = 1; fastT = 0; } },
    clear() { parts.length = rings.length = texts.length = prints.length = 0; ghosts = []; flash = 0; edge = 0; }, info: () => ({ quality, dprCap, S, parts: parts.length })
  };
})(window);
