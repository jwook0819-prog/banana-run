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
  const chapterArt = (i, diff) => { const c = BR.CHAPTERS[i % 5]; return ['bg_road_' + c.bg, ...Object.values(BR.MOB_ART[c.id]), BR.TREE_ART[c.id], BR.BOSSES[BR.bossOf(i, diff || 'easy')].art]; };
  const charArt = i => { const a = BR.CHARS[i].art; return ['', '_f2', '_left', '_left_f2', '_right', '_right_f2'].map(s => a + s); };
  const COMMON = ['item_coin', 'item_gold', 'item_star', 'item_candy', 'item_heart', 'item_gift', 'item_ornament', 'item_clock', 'item_cocoa', 'hazard_snowball', 'buddy_snowman', 'event_sleigh'];

  /* ---------- 무한 모드: 바퀴마다 보스 색을 바꾼 그림을 만들어 둔다(맹독 초록, 용암 주황, 심연 검붉은색) ---------- */
  function tinted(n, lap) {
    const l = BR.lapOf(lap); if (!img[n] || !l.col) return n; const key = n + '~' + Math.min(lap, BR.LAPS.length - 1); if (img[key]) return key;
    try {
      const im = img[n], c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0); const D = x.getImageData(0, 0, c.width, c.height), d = D.data;
      const [lo, mid, hi] = l.ramp, K = l.keep;
      for (let i = 0; i < d.length; i += 4) {   // 밝기에 따라 세 색을 잇고 원래 색을 조금 섞는다
        if (!d[i + 3]) continue; const v = (d[i] * .3 + d[i + 1] * .5 + d[i + 2] * .2) / 255, up = v > .5, u = up ? (v - .5) * 2 : v * 2, A = up ? mid : lo, B = up ? hi : mid;
        for (let c = 0; c < 3; c++) d[i + c] = (A[c] + (B[c] - A[c]) * u) * (1 - K) + d[i + c] * K;
      }
      x.putImageData(D, 0, 0); img[key] = c; return key;
    } catch (e) { return n; }   // 파일로 바로 열었을 때는 원래 색 그대로
  }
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
  /* 최종보스: 다리 쪽을 흐려 총알과 플레이어가 보이게 하고, 얼굴은 체력바 아래에 둔다 */
  function titan(e, time, sx, sy) {
    const y = e.y + BR.BOSSES[e.id].oy + Math.sin(time * 2.2) * 8, z = e.size; if (!img[e.art]) return put(e.art, e.x, y, z);
    const c = made('fade|' + e.art, z, z, x => { x.imageSmoothingQuality = 'high'; x.drawImage(img[e.art], 0, 0, z, z); const g = x.createLinearGradient(0, z * .56, 0, z * .84); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,1)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = g; x.fillRect(0, z * .56, z, z * .44); });
    ctx.save(); ctx.translate(e.x, y); ctx.scale(sx, sy); ctx.drawImage(c, -z / 2, -z / 2, z, z); ctx.restore();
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
  const parts = [], rings = [], texts = [], prints = [], pops = [], flies = []; let flash = 0, flashCol = '#fff', edge = 0, bannerFx = 0;
  function burst(x, y, n, cols, sp, o) {
    o = o || {}; n = Math.round(n * quality * (reduced ? .5 : 1)); const room = 320 - parts.length; if (n > room) n = room;
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = sp * (.35 + Math.random() * .85); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (o.up || 0), g: o.g == null ? 420 : o.g, r: (o.r || 7) * (.5 + Math.random() * .8), c: cols[i % cols.length], t: 0, life: (o.life || .6) * (.6 + Math.random() * .7), k: o.k || 'dot', rot: Math.random() * 6, vr: (Math.random() - .5) * 12 }); }
  }
  const ring = (x, y, r0, r1, col, t, w) => { if (rings.length < 30) rings.push({ x, y, r0, r1, col, t: 0, life: t || .45, w: w || 9 }); };
  function text(x, y, s, col, size) { if (texts.length > 14) texts.shift(); texts.push({ x: clamp(x, 80, W - 80), y, s, col, size: size || 30, t: 0 }); }

  /* 아이템·강화를 쓴 순간: 머리 위에 그림과 이름이 크게 뜬다. 새것이 오면 앞의 것은 바로 물러난다 */
  const upImg = k => { const n = 'up_' + k; if (!img[n] && !waiting[n]) { waiting[n] = true; const im = new Image(); im.onload = () => { img[n] = im; }; im.src = BR.ui.upSrc(k); } return n; };
  function pop(n, label, sub, col, o) { o = o || {}; if (o.quiet && pops.length) return; pops.length = 0; pops.push(Object.assign({ n, label, sub, col, t: 0, life: label ? 1.35 : .7, size: label ? 112 : 92 }, o)); }
  /* 그림이 목적지(HUD 칸 등)로 날아간다 */
  function fly(n, x, y, tx, ty, size, o) { if (flies.length < 24) flies.push(Object.assign({ n, x, y, tx, ty, size, t: 0, life: .6, wait: 0, col: '#fff' }, o)); }
  function drawPops(R, dt) {
    for (let i = flies.length - 1; i >= 0; i--) {
      const q = flies[i]; if (q.wait > 0) { q.wait -= dt; continue; } q.t += dt; const u = Math.min(1, q.t / q.life), e = u * u * (3 - 2 * u);
      put(q.n, lerp(q.x, q.tx, e), lerp(q.y, q.ty, e) - Math.sin(u * Math.PI) * (q.arc || 0), Math.round(q.size), { rot: q.spin ? u * q.spin : 0, sx: lerp(1, q.end || .5, e), sy: lerp(1, q.end || .5, e) });
      if (u >= 1) { flies.splice(i, 1); ring(q.tx, q.ty, 8, 54, q.col, .3, 8); burst(q.tx, q.ty, 8, [q.col, '#fff'], 190, { r: 6, k: 'star', g: 0, life: .35 }); }
    }
    for (let i = pops.length - 1; i >= 0; i--) {
      const q = pops[i]; q.t += dt; const u = q.t / q.life; if (u >= 1) { pops.splice(i, 1); continue; }
      const s = u < .16 ? .3 + u / .16 * .95 : 1.25 - Math.min(.25, (u - .16) * 2), a = u > .8 ? (1 - u) / .2 : 1, x = clamp(R.p.x, 200, W - 200), y = Math.max(330, R.p.y - 205 - u * 26), z = q.size;
      ctx.globalAlpha = a * .85; const gl = glow(q.col, 110); ctx.drawImage(gl, x - z * 1.25 * s, y - z * 1.25 * s, z * 2.5 * s, z * 2.5 * s);
      put(q.n, x, y, z, { sx: s, sy: s, rot: q.swing ? Math.sin(q.t * 26) * .35 * (1 - u) : Math.sin(q.t * 9) * .07, a });
      if (q.label) { ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(54,14,50,.95)'; ctx.font = '27px Jua,sans-serif'; const tw = q.sub ? ctx.measureText(q.sub).width : 0; ctx.font = '46px Jua,sans-serif'; const hw = Math.max(tw, ctx.measureText(q.label).width) / 2 + 14, x0 = x; { const x = clamp(x0, Math.min(hw, W / 2), Math.max(W - hw, W / 2)); ctx.lineWidth = 11; ctx.strokeText(q.label, x, y + z * .5 + 22); ctx.fillStyle = q.col; ctx.fillText(q.label, x, y + z * .5 + 22); if (q.sub) { ctx.font = '27px Jua,sans-serif'; ctx.lineWidth = 8; ctx.strokeText(q.sub, x, y + z * .5 + 58); ctx.fillStyle = '#fff'; ctx.fillText(q.sub, x, y + z * .5 + 58); } } }
      ctx.globalAlpha = 1;
    }
  }
  /* 캐릭터의 말풍선 */
  let speech = null; const say = s => { speech = { s, t: 0 }; };
  function drawSay(R, dt) {
    if (!speech) return; speech.t += dt; const u = speech.t / 2.1; if (u >= 1) { speech = null; return; } if (pops.length) return;
    ctx.font = '28px Jua,sans-serif'; const w = ctx.measureText(speech.s).width + 40, x = clamp(R.p.x, w / 2 + 14, W - w / 2 - 14), y = R.p.y - 150 - 95 * megaK, k = u < .08 ? u / .08 : 1; ctx.save(); ctx.globalAlpha = u > .85 ? (1 - u) / .15 : .95; ctx.translate(x, y); ctx.scale(k, k);
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#4a1a2e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-w / 2, -26, w, 52, 24) : ctx.rect(-w / 2, -26, w, 52); ctx.stroke(); ctx.fill(); const tx = clamp(R.p.x - x, -w / 2 + 26, w / 2 - 26); ctx.beginPath(); ctx.moveTo(tx - 11, 24); ctx.lineTo(tx, 42); ctx.lineTo(tx + 11, 24); ctx.fill();
    ctx.fillStyle = '#4a1a2e'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(speech.s, 0, 2); ctx.restore(); ctx.globalAlpha = 1;
  }
  /* 정으로 얻은 꾸미기: 발자취와 꼬마 친구 */
  const pet = { x: 0, y: 0, on: false }, TR = { star: ['star', ['#ffe26b', '#fff']], heart: ['heart', ['#ff6b8a', '#ffb3c6']], candy: ['candy', ['#fff']], rainbow: ['dot', ['#ff4d5e', '#ff9a3d', '#ffd23d', '#38d978', '#4aa8ff', '#b07aff']] };
  function dress(R, time, dt, still) {
    const w = BR.save.d.bond[R.charI].wear, p = R.p; if (R.dead) return;
    if (w.trail && !still) { const [k, col] = TR[w.trail], n = k === 'dot' ? 3 : Math.random() < .3 ? 1 : 0; for (let i = 0; i < n; i++) burst(p.x + (Math.random() - .5) * (k === 'dot' ? 46 : 60), p.y + 78, 1, [col[Math.floor(Math.random() * col.length)]], 26, { r: k === 'dot' ? 9 : 11, k, g: 0, up: -BR.RUN * .8, life: .75 }); }
    if (!w.pet) return; const tx = clamp(p.x + 54, 40, W - 40), ty = Math.min(p.y + 118, H - 36); if (!pet.on) { pet.x = tx; pet.y = ty; pet.on = true; } const q = Math.min(1, dt * 5); pet.x = lerp(pet.x, tx, q); pet.y = lerp(pet.y, ty, q);
    const hop = Math.abs(Math.sin(time * 9)) * 12, y = pet.y - hop; shadow(pet.x, pet.y + 28, 18, .22); put({ orn: 'item_ornament', star: 'item_star', gift: 'item_gift' }[w.pet], pet.x, y, 62, { rot: Math.sin(time * 9) * .1 });
    for (const s of [-1, 1]) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(pet.x + s * 9, y + 4, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#2a1020'; ctx.beginPath(); ctx.arc(pet.x + s * 9, y + 3, 4, 0, TAU); ctx.fill(); }
  }
  /* 지속 효과: 왼쪽 아래에 그림, 이름, 남은 시간을 보여 준다 */
  function buffs(R, time) {
    const a = []; if (R.candyT > 0) a.push(['item_candy', 'bf_candy', R.candyT, 7, '#ff5cc0']); if (R.slowT > 0) a.push(['item_clock', 'bf_clock', R.slowT, 4, '#9a6bff']);
    a.forEach(([n, k, t, max, col], i) => {
      const x = 38 + i * 222, y = H - 162, w = 208, h = 60, blink = t < 1.5 && Math.floor(time * 8) % 2 === 0; ctx.globalAlpha = blink ? .5 : 1;
      ctx.fillStyle = 'rgba(24,10,60,.8)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, 30) : ctx.rect(x, y, w, h); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x + 64, y + 40, 124, 9); ctx.fillStyle = col; ctx.fillRect(x + 64, y + 40, 124 * Math.min(1, t / max), 9);
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.font = '25px Jua,sans-serif'; ctx.fillStyle = '#fff'; ctx.fillText(BR.t(k), x + 64, y + 23); ctx.textAlign = 'right'; ctx.fillText(Math.ceil(t), x + 188, y + 23); put(n, x + 30, y + 30, 66); ctx.globalAlpha = 1;
    });
  }
  /* 시계를 먹은 동안 길 위에 커다란 시계가 돈다 */
  function bigClock(R, time) {
    const x = W / 2, y = H * .42, r = 250, a = Math.min(1, R.slowT, (4 - R.slowT) * 4 + .2); ctx.globalAlpha = .3 * a; ctx.fillStyle = '#5a35c8'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = .5 * a;
    ctx.strokeStyle = '#efe4ff'; ctx.fillStyle = 'rgba(120,80,230,.35)'; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const q = i / 12 * TAU, l = i % 3 ? 22 : 42; ctx.lineWidth = i % 3 ? 7 : 12; ctx.beginPath(); ctx.moveTo(x + Math.cos(q) * (r - 24), y + Math.sin(q) * (r - 24)); ctx.lineTo(x + Math.cos(q) * (r - 24 - l), y + Math.sin(q) * (r - 24 - l)); ctx.stroke(); }
    const hand = (q, l, w) => { ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.sin(q) * l, y - Math.cos(q) * l); ctx.stroke(); }; hand(-R.slowT * 1.6, 180, 13); hand(-R.slowT * .3, 115, 18); ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
  }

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
  function bubble(two) { return made('bub' + two, 220, 220, x => { const c = two ? '255,214,90' : '110,205,255', q = x.createRadialGradient(110, 110, 50, 110, 110, 106); q.addColorStop(0, 'rgba(' + c + ',0)'); q.addColorStop(.72, 'rgba(' + c + ',.16)'); q.addColorStop(1, 'rgba(' + c + ',.6)'); x.fillStyle = q; x.beginPath(); x.arc(110, 110, 104, 0, TAU); x.fill(); x.strokeStyle = 'rgba(255,255,255,.95)'; x.lineWidth = 4; x.stroke(); x.lineWidth = 9; x.lineCap = 'round'; x.strokeStyle = 'rgba(255,255,255,.8)'; x.beginPath(); x.arc(110, 110, 86, 3.5, 4.3); x.stroke(); }); }
  let megaK = 0;   // 거대 변신 정도(0~1), 커지고 작아지는 것을 부드럽게
  function player(R, time, dt, still) {
    const p = R.p, art = R.c.art; if (!still) stride += dt * (6.6 + (R.feverT > 0 ? 4 : 0));
    const f = Math.floor(stride) % 2; if (f !== foot) { foot = f; if (!R.dead) { BR.onStep && BR.onStep(); prints.push({ x: p.x + (f ? 14 : -14), y: p.y + 74, t: 0 }); if (R.chap.fall === 'snow') burst(p.x + (f ? 16 : -16), p.y + 74, 3, ['#ffffff', '#dfeaff'], 80, { r: 5, up: 50, life: .35 }); } }
    const want = p.vx < -120 ? -1 : p.vx > 120 ? 1 : 0; dir = want; const suf = (dir < 0 ? '_left' : dir > 0 ? '_right' : '') + (f ? '_f2' : ''), n = img[art + suf] ? art + suf : img[art] ? art : art + '_front';
    const u = stride % 1, bob = Math.sin(u * Math.PI) * 11, sq = 1 + Math.sin(u * TAU) * .025; megaK += ((R.megaT > 0 ? 1 : 0) - megaK) * Math.min(1, dt * (R.megaT > 0 ? 9 : 6)); if (megaK < .01) megaK = 0;
    const end = R.megaT > 0 && R.megaT < 1.5, size = 176 * (1 + (BR.MEGA.size - 1) * megaK * (end ? .92 + .08 * Math.sin(time * 26) : 1));
    if (megaK > .1 && !R.dead) { const z = size * .85; ctx.drawImage(glow(end ? '#ff5a4d' : '#ffd23d', 130), p.x - z, p.y - z, z * 2, z * 2); }
    dress(R, time, dt, still); shadow(p.x, p.y + 78, 44 - bob * .8, .28);
    if (R.feverT > 0) { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(time * 1.4); ctx.globalAlpha = .5 + .15 * Math.sin(time * 9); for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); ctx.fillStyle = i % 2 ? '#ffe26b' : '#ff9f43'; ctx.beginPath(); ctx.moveTo(0, -56); ctx.lineTo(13, -128); ctx.lineTo(-13, -128); ctx.fill(); } ctx.restore(); }
    if (R.candyT > 0 && !R.dead) { const z = 128 + Math.sin(time * 10) * 12; ctx.drawImage(glow('#ff5cc0', 130), p.x - z, p.y - z, z * 2, z * 2); }
    if (R.feverT > 0 && !still) { ghosts.push({ x: p.x, y: p.y, n, t: 0 }); if (ghosts.length > 7) ghosts.shift(); }
    ghosts = ghosts.filter(q => (q.t += dt) < .22); ghosts.forEach(q => put(q.n, q.x, q.y, size, { a: .4 * (1 - q.t / .22) }));
    const blink = p.inv > 0 && !(R.feverT > 0) && !(R.megaT > 0) && Math.floor(time * 14) % 2 === 0;
    if (!R.dead) put(n, p.x, p.y - bob, size, { a: blink ? .45 : 1, sx: sq, sy: 2 - sq, rot: clamp(p.vx / 5200, -.12, .12), white: p.hurtT > .45 });
    else put(art + '_front', p.x, p.y + 30, size, { rot: 1.45 });
    /* 보호막: 비눗방울 + 남은 횟수만큼 도는 별 */
    if (R.shield > 0 && !R.dead) { const z = (218 + Math.sin(time * 4) * 6) * (size / 176), o = 104 * size / 176; ctx.drawImage(bubble(R.shield > 1), p.x - z / 2, p.y - z / 2, z, z); for (let i = 0; i < R.shield; i++) { const q = time * 2.4 + i * Math.PI; put('item_star', p.x + Math.cos(q) * o, p.y + Math.sin(q) * o, 46); } }
    /* 파워 사탕: 사탕 세 개가 돈다 */
    if (R.candyT > 0 && !R.dead && (R.candyT > 1.5 || Math.floor(time * 8) % 2)) for (let i = 0; i < 3; i++) { const q = -time * 4 + i * TAU / 3; put('item_candy', p.x + Math.cos(q) * 88, p.y + 18 + Math.sin(q) * 40, 48, { rot: time * 5 }); }
  }
  /* ---------- 필살기 ---------- */
  function ultBack(R, time, still) {
    const p = R.p, k = R.c.fever, u = 1 - R.feverT / R.feverMax, a = Math.min(1, R.feverT * 2.5);
    if (k === 'rush') {   // 붉은 코 광선: 캐릭터 앞 전체를 덮는 빛기둥
      const w = (210 + Math.sin(time * 26) * 22) * Math.min(1, u * 14 + .15) * a, y = p.y - 40; ctx.globalAlpha = .28; ctx.fillStyle = '#5a0018'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
      [[1.7, 'rgba(255,30,60,.30)'], [1, 'rgba(255,60,70,.65)'], [.55, 'rgba(255,170,120,.8)'], [.24, 'rgba(255,255,255,1)']].forEach(([m, c]) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(p.x - w * .12 * m, y); ctx.lineTo(p.x - w * .5 * m, y - 150); ctx.lineTo(p.x - w * .5 * m, -20); ctx.lineTo(p.x + w * .5 * m, -20); ctx.lineTo(p.x + w * .5 * m, y - 150); ctx.lineTo(p.x + w * .12 * m, y); ctx.fill(); });
      ctx.lineWidth = 9; for (const s of [0, Math.PI]) { ctx.strokeStyle = s ? '#ffe26b' : '#ff9ab0'; ctx.beginPath(); for (let q = 0; q <= 40; q++) { const yy = y - 90 - q / 40 * (y - 60), x = p.x + Math.sin(q * .55 + time * 20 + s) * w * .62; q ? ctx.lineTo(x, yy) : ctx.moveTo(x, yy); } ctx.stroke(); }
      ctx.globalCompositeOperation = 'source-over'; const z = 210 + Math.sin(time * 30) * 30; ctx.drawImage(glow('#ff3344', 130), p.x - z, y - z, z * 2, z * 2); if (!still) burst(p.x + (Math.random() - .5) * w, Math.random() * y, 2, ['#ff5a6e', '#ffe26b', '#fff'], 260, { r: 11, k: 'star', g: -300, life: .5 });
    }
    if (k === 'freeze') {   // 절대영도: 화면 전체가 얼고 거대한 눈꽃이 돈다
      ctx.globalAlpha = .5 * a; ctx.fillStyle = '#0b4f8f'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = .75 * a; ctx.save(); ctx.translate(W / 2, H * .42); ctx.rotate(time * .5); const r = 330 * Math.min(1, u * 9); ctx.strokeStyle = '#c9fbff'; ctx.lineCap = 'round';
      for (let i = 0; i < 6; i++) { ctx.rotate(TAU / 6); ctx.lineWidth = 15; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -r); for (const q of [.42, .66, .86]) { ctx.moveTo(0, -r * q); ctx.lineTo(r * .19, -r * (q + .13)); ctx.moveTo(0, -r * q); ctx.lineTo(-r * .19, -r * (q + .13)); } ctx.stroke(); } ctx.restore(); ctx.lineCap = 'butt'; ctx.globalAlpha = 1;
    }
    if (k === 'gift') {   // 선물 대폭격: 썰매가 오가며 하늘에서 선물이 쏟아진다
      ctx.globalAlpha = .3 * a; ctx.fillStyle = '#7a0f2a'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; const t = (time * .75) % 2, dir = t < 1 ? 1 : -1, x = lerp(-240, W + 240, t < 1 ? t : 2 - t), y = H * .2 + Math.sin(time * 6) * 14;
      ctx.drawImage(glow('#ffd23d', 150), x - 300, y - 300, 600, 600); put('event_sleigh', x, y, 380, { flip: dir < 0 }); if (!still) { burst(x - dir * 150, y + 20, 4, ['#ffe26b', '#fff', '#ff8ae0'], 140, { r: 9, k: 'star', g: 120, life: 1 }); if (Math.random() < .5) { const q = 40 + Math.random() * (W - 80); fly('item_gift', x, y + 40, q, H * (.35 + Math.random() * .5), 84 + Math.random() * 50, { life: .5, end: 1, spin: 5, col: CONF[Math.floor(Math.random() * 5)] }); } }
    }
    if (k === 'midas') {   // 황금 바나나 비
      ctx.globalAlpha = .34 * a; ctx.fillStyle = '#7a4a00'; ctx.fillRect(0, 0, W, H); ctx.save(); ctx.translate(W / 2, -60); ctx.globalAlpha = .3 * a; for (let i = 0; i < 9; i++) { const q = .5 + i * .27 + Math.sin(time * .8) * .12; ctx.fillStyle = i % 2 ? '#ffd23d' : '#fff3a0'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(q) * 1900, Math.sin(q) * 1900); ctx.lineTo(Math.cos(q + .12) * 1900, Math.sin(q + .12) * 1900); ctx.fill(); } ctx.restore(); ctx.globalAlpha = 1;
      if (!still && quality > .4 && Math.random() < .75) { const x = Math.random() * W; fly('item_gold', x + 180, -80, x, H * (.3 + Math.random() * .7), 60 + Math.random() * 50, { life: .42, end: 1, spin: 7, col: '#ffd23d' }); }
    }
  }
  function ultFront(R, time) {
    if (R.c.fever !== 'freeze') return; const a = Math.min(1, R.feverT * 2.5);
    for (const e of R.mobs) { if (e.gone) continue; const z = e.size * (e === R.boss ? .5 : .62); ctx.globalAlpha = .55 * a; ctx.fillStyle = '#9feaff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.beginPath(); for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + e.size, l = z * (i % 2 ? .82 : 1.05); ctx.lineTo(e.x + Math.cos(q) * l, e.y + Math.sin(q) * l); } ctx.closePath(); ctx.fill(); ctx.globalAlpha = a; ctx.stroke(); ctx.beginPath(); ctx.moveTo(e.x - z * .5, e.y - z * .35); ctx.lineTo(e.x - z * .15, e.y - z * .65); ctx.moveTo(e.x - z * .5, e.y - z * .05); ctx.lineTo(e.x + z * .05, e.y - z * .5); ctx.stroke(); } ctx.globalAlpha = 1;
  }
  /* 최종보스의 빛기둥 */
  function drawBeams(R, time) {
    const c = R.boss ? R.boss.col : '#8fd4ff';
    for (const b of R.beams) { if (b.warn > 0) continue; const k = Math.min(1, b.t * 5), w = b.w * k * (1 + Math.sin(time * 40) * .06); ctx.globalAlpha = .45; ctx.fillStyle = c; ctx.fillRect(b.x - w * .75, 0, w * 1.5, H); ctx.globalAlpha = .9; ctx.fillRect(b.x - w * .5, 0, w, H); ctx.globalAlpha = 1; ctx.fillStyle = '#fff'; ctx.fillRect(b.x - w * .24, 0, w * .48, H); }
  }
  /* 필살기 컷인: 캐릭터가 화면을 가로지르고 기술 이름이 뜬다 */
  let cut = null;
  function drawCut(dt) {
    if (!cut) return; cut.t += dt; const u = cut.t / .95; if (u >= 1) { cut = null; return; } const inn = Math.min(1, u / .16), out = u > .8 ? (u - .8) / .2 : 0, e = 1 - Math.pow(1 - inn, 3), y = H * .4, h = 300 * (1 - out) * inn;
    ctx.globalAlpha = .55 * (1 - out); ctx.fillStyle = '#0c0628'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; ctx.save(); ctx.translate(W / 2, y); ctx.rotate(-.13); ctx.fillStyle = '#fff'; ctx.fillRect(-W, -h / 2 - 12, W * 2, h + 24); ctx.fillStyle = cut.col; ctx.fillRect(-W, -h / 2, W * 2, h); ctx.beginPath(); ctx.rect(-W, -h / 2, W * 2, h); ctx.clip();
    ctx.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 14; i++) { const x = ((i * 137 + cut.t * 2600) % (W * 2)) - W; ctx.fillRect(x, -140 + (i * 53) % 280, 220, 6); } ctx.restore();
    if (h > 40) { put(cut.art + '_front', lerp(-240, W * .27, e) + u * 40 - out * 500, y - 10, 430); ctx.save(); ctx.translate(lerp(W + 300, W * .69, e) - u * 30 + out * 500, y - 24); ctx.rotate(-.13); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; let z = 74; ctx.font = z + 'px Jua,sans-serif'; const m = ctx.measureText(cut.name).width; if (m > 370) { z = z * 370 / m; ctx.font = z + 'px Jua,sans-serif'; } ctx.strokeStyle = '#3a0a2e'; ctx.lineWidth = 16; ctx.strokeText(cut.name, 0, 0); ctx.fillStyle = '#ffe26b'; ctx.fillText(cut.name, 0, 0); ctx.font = '32px Jua,sans-serif'; ctx.lineWidth = 9; ctx.strokeText(cut.line, 0, 62); ctx.fillStyle = '#fff'; ctx.fillText(cut.line, 0, 62); ctx.restore(); }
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
    if (R.slowT > 0) bigClock(R, time);
    sides(R.scroll, chap, time);
    for (const b of R.beams) if (b.warn > 0) { const k = 1 - b.warn / b.max; ctx.fillStyle = 'rgba(255,40,80,' + (.14 + .16 * Math.abs(Math.sin(time * 14))) + ')'; ctx.fillRect(b.x - b.w / 2, 0, b.w, H); ctx.fillStyle = 'rgba(255,40,80,.35)'; ctx.fillRect(b.x - b.w / 2 * k, 0, b.w * k, H); }
    /* 나무 장애물: 빨간 고리로 장식과 구분 */
    for (const o of R.obs) { ctx.strokeStyle = 'rgba(255,40,70,.85)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(o.x, o.y + 6, 52, 21, 0, 0, TAU); ctx.stroke(); ctx.fillStyle = 'rgba(255,40,70,.2)'; ctx.fill(); put(o.art, o.x, o.y - 48, 150); }
    if (R.ups.magnet && !R.dead) for (const it of R.items) if (it.fly) { ctx.strokeStyle = 'rgba(255,70,90,.55)'; ctx.lineWidth = 5; ctx.setLineDash([12, 10]); ctx.lineDashOffset = time * 90; ctx.beginPath(); ctx.moveTo(it.x, it.y); ctx.lineTo(R.p.x, R.p.y); ctx.stroke(); ctx.setLineDash([]); }
    for (const it of R.items) {
      const bob = Math.sin(it.t * 4) * 5, k = it.kind;
      if (k === 'coin') { shadow(it.x, it.y + 30, 17, .16); put('item_coin', it.x, it.y, 54, { sx: Math.abs(Math.cos(it.t * 3.2)) * .75 + .25 }); continue; }
      const col = { heart: '#ff5a7a', star: '#5ad1ff', candy: '#ff8ad8', clock: '#c79bff', cocoa: '#ffb36b', ornament: '#ff6b6b', gift: '#ffe26b', gold: '#ffe26b', lucky: '#ffb300' }[k], sz = k === 'gift' ? 122 : k === 'lucky' ? 150 : 78; if (k === 'lucky') ctx.drawImage(glow('#ffd23d', 120), it.x - 190, it.y - 190, 380, 380); ctx.drawImage(glow(col, 70), it.x - sz, it.y - sz, sz * 2, sz * 2); shadow(it.x, it.y + sz * .5, sz * .3, .2); put('item_' + (k === 'lucky' ? 'gift' : k), it.x, it.y + bob, sz, k === 'gift' || k === 'lucky' ? { rot: Math.sin(it.t * 7) * .09 } : null);
    }
    for (const b of R.balls) if (b.warn <= 0) { shadow(b.x, b.y + 58, 56, .3); put('hazard_snowball', b.x, b.y, 160, { rot: b.rot }); }
    if (R.sleigh) { const s = R.sleigh; shadow(s.x, s.y + 150, 90, .12); put('event_sleigh', s.x, s.y + Math.sin(time * 5) * 8, 230, { flip: s.vx < 0 }); burst(s.x - Math.sign(s.vx) * 90, s.y + 20, 1, ['#ffe26b', '#fff'], 60, { r: 5, k: 'star', g: 60, life: .8 }); }
    for (const e of R.mobs) {
      const boss = e === R.boss, w = e.flash > 0, air = e.type !== 'turret' && e.type !== 'slide'; if (e.gone) continue;
      if (!e.final) shadow(e.x, e.y + e.size * (air ? .62 : .44), e.size * .26, .2); const kick = e.kick > 0 ? 1.1 : 1, br = 1 + Math.sin(time * (boss ? 3 : 6) + (e.ph || 0)) * .03;
      if (boss) { const a = e.atk && e.atk.t < 0 ? 1 + e.atk.t * -.24 : 1; if (R.rule.col) { e.art = tinted(BR.BOSSES[e.id].art, R.lap); if (!e.raged) ctx.drawImage(glow(e.col, 120), e.x - e.size * .7, e.y - e.size * .7, e.size * 1.4, e.size * 1.4); } if (e.raged) ctx.drawImage(glow('#ff3355', 120), e.x - e.size * .75, e.y - e.size * .75, e.size * 1.5, e.size * 1.5); if (e.final) titan(e, time, br * a, (2 - br) * a); else put(e.art, e.x, e.y + Math.sin(time * 2.2) * 8, e.size, { white: (w || (e.atk && e.atk.t < 0 && Math.floor(time * 16) % 2 === 0)), sx: br * a, sy: (2 - br) * a }); }
      else {
        if (e.gold) { const q = 150 + Math.sin(time * 6) * 14; ctx.drawImage(glow('#ffc400', 120), e.x - q, e.y - q, q * 2, q * 2); if (!w) burst(e.x + (Math.random() - .5) * 110, e.y + (Math.random() - .5) * 90, Math.random() < .3 ? 2 : 0, ['#ffe26b', '#fff'], 50, { r: 6, k: 'star', g: 40, life: .7 }); }
        const flip = (e.type === 'cross' || e.type === 'slide') && e.vx < 0; put(e.art, e.x, e.y + (air ? Math.sin(time * 7 + e.ph) * 6 : 0), e.size, { white: w, sx: br * kick, sy: (2 - br) * kick, flip, rot: e.type === 'dive' && e.st === 2 ? .25 * Math.sign(e.vx) : 0 });
        if (e.hp < e.max) { const bw = 62; ctx.fillStyle = 'rgba(40,10,40,.75)'; ctx.fillRect(e.x - bw / 2 - 2, e.y - e.size * .56 - 2, bw + 4, 10); ctx.fillStyle = '#ff5a7a'; ctx.fillRect(e.x - bw / 2, e.y - e.size * .56, bw * Math.max(0, e.hp / e.max), 6); }
      }
    }
    const sc = shotSprite(R.ups.pierce ? '#6fdcff' : R.c.shot, false), sb = shotSprite('#ff8ad8', true), big = 1 + R.ups.dmg * .09;   // 강화가 탄 모양에 보인다: 공격력=크기, 관통=얼음색, 유도=별 꼬리
    for (const s of R.shots) { if (s.comet) { ctx.drawImage(glow('#8fdcff', 90), s.x - 90, s.y - 60, 180, 220); put('hazard_snowball', s.x, s.y, 120, { rot: time * 9 }); } else if (s.snow) { ctx.fillStyle = '#4f7fc4'; ctx.beginPath(); ctx.arc(s.x, s.y, 13, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(s.x, s.y, 10, 0, TAU); ctx.fill(); } else { if (s.big) put('item_candy', s.x, s.y, 58, { rot: time * 14 }); else { ctx.save(); ctx.translate(s.x, s.y); if (Math.abs(s.vx) > 90) ctx.rotate(Math.atan2(s.vx, -s.vy)); ctx.scale(big, big); ctx.drawImage(sc, -20, -30, 40, 76); ctx.restore(); } if (R.ups.homing && quality > .5 && Math.random() < .3) burst(s.x, s.y + 34, 2, ['#ffe26b', '#fff'], 30, { r: 6, k: 'star', g: 0, life: .3 }); } }
    for (const b of R.buddies) { if (R.evo.choir) ctx.drawImage(glow('#ffd23d', 60), b.x - 74, b.y - 74, 148, 148); shadow(b.x, b.y + 40, 26, .22); put('buddy_snowman', b.x, b.y - Math.abs(Math.sin(time * 8 + b.x * .01)) * 6, 92, { sy: b.kick > 0 ? .88 : 1, sx: b.kick > 0 ? 1.1 : 1 }); }
    if (R.feverT > 0) ultBack(R, time, still);
    player(R, time, dt, still);
    if (R.feverT > 0) ultFront(R, time, still);
    drawBeams(R, time);
    /* 이펙트 */
    for (let i = rings.length - 1; i >= 0; i--) { const q = rings[i]; q.t += dt; const u = q.t / q.life; if (u >= 1) { rings.splice(i, 1); continue; } ctx.globalAlpha = 1 - u; ctx.strokeStyle = q.col; ctx.lineWidth = q.w * (1 - u) + 1; ctx.beginPath(); ctx.arc(q.x, q.y, lerp(q.r0, q.r1, 1 - (1 - u) * (1 - u)), 0, TAU); ctx.stroke(); } ctx.globalAlpha = 1;
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i]; q.t += dt; const u = q.t / q.life; if (u >= 1) { parts[i] = parts[parts.length - 1]; parts.pop(); continue; } q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; ctx.globalAlpha = 1 - u * u; ctx.fillStyle = q.c; const r = q.r * (1 - u * .5);
      if (q.k === 'star') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.beginPath(); for (let j = 0; j < 8; j++) { const a = j / 8 * TAU, l = j % 2 ? r * .42 : r * 1.5; ctx.lineTo(Math.cos(a) * l, Math.sin(a) * l); } ctx.fill(); ctx.restore(); } else if (q.k === 'heart') { ctx.save(); ctx.translate(q.x, q.y); ctx.scale(r / 10, r / 10); ctx.beginPath(); ctx.moveTo(0, 10); ctx.bezierCurveTo(-18, -4, -9, -16, 0, -6); ctx.bezierCurveTo(9, -16, 18, -4, 0, 10); ctx.fill(); ctx.restore(); } else if (q.k === 'candy') put('item_candy', q.x, q.y, 34, { rot: q.rot, a: 1 - u * u }); else if (q.k === 'paper') { ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(q.rot); ctx.fillRect(-r, -r * .5, r * 2, r); ctx.restore(); } else { ctx.beginPath(); ctx.arc(q.x, q.y, r, 0, TAU); ctx.fill(); }
    } ctx.globalAlpha = 1;
    weather(chap.fall, time, dt, still ? 0 : BR.RUN);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (let i = texts.length - 1; i >= 0; i--) { const q = texts[i]; q.t += dt; if (q.t > .85) { texts.splice(i, 1); continue; } const u = q.t / .85, s = u < .14 ? .6 + u / .14 * .55 : 1.15 - Math.min(.15, (u - .14)); ctx.globalAlpha = u > .65 ? (1 - u) / .35 : 1; ctx.font = Math.round(q.size * s) + 'px Jua,sans-serif'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(54,14,50,.92)'; ctx.strokeText(q.s, q.x, q.y - u * 46); ctx.fillStyle = q.col; ctx.fillText(q.s, q.x, q.y - u * 46); } ctx.globalAlpha = 1;
    if (!R.dead) { drawPops(R, dt); drawSay(R, dt); }
    /* 적 총알은 어떤 효과에도 가리지 않게 맨 위에 그린다 */
    const bs = bulletSprite(pal, set.clear), bz = set.clear ? 66 : 60; for (const b of R.bul) { const z = b.t < .12 ? bz * (.4 + b.t * 5) : bz; ctx.drawImage(bs, b.x - z / 2, b.y - z / 2, z, z); }
    ctx.setTransform(S, 0, 0, S, 0, 0); buffs(R, time);
    if (R.feverT > 0) frameGlow({ freeze: '70,230,210', rush: '255,110,40' }[R.c.fever] || '255,190,40', .34 + .1 * Math.sin(time * 8)); else if (R.slowT > 0) frameGlow('150,110,255', .5); else if (R.candyT > 0) frameGlow('255,92,192', .3);
    drawCut(dt);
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
      case 'near': if (!pops.length) text(R.p.x, R.p.y - 96, BR.t('near'), '#8ff0ff', 28); ring(R.p.x, R.p.y, 20, 58, '#8ff0ff', .25, 5); break;
      case 'item': {
        const k = e.kind, p = R.p, col = { heart: '#ff6b8a', star: '#7ad8ff', candy: '#ff8ad8', clock: '#c9a8ff', cocoa: '#ffb36b', ornament: '#ffe26b' }[k] || '#ffe26b';
        burst(e.x, e.y, 14, [col, '#fff', col], 320, { r: 9, k: 'star', g: 80 }); ring(p.x, p.y, 30, 150, col, .4, 12); if (!BR.STR['it_' + k]) break;
        pop('item_' + k, BR.t('it_' + k, { n: e.n }), BR.t('is_' + k + (e.full ? 'full' : '')), col, k === 'ornament' ? { life: .95, size: 84 } : null);
        if (k === 'heart') { flash = .22; flashCol = '#ff9ab0'; for (let i = 0; i < 5; i++) fly('item_heart', p.x + (i - 2) * 44, p.y + 40, p.x + (i - 2) * 58, p.y - 150 - (i % 2) * 40, 46, { life: .5 + i * .05, end: .7, col }); if (!e.full) fly('item_heart', p.x, p.y - 200, 40 + (R.lives - 1) * 47, 40, 92, { wait: .45, col }); }
        if (k === 'star') { flash = .22; flashCol = '#bdefff'; ring(p.x, p.y, 260, 100, '#7ad8ff', .4, 18); }
        if (k === 'candy') { flash = .22; flashCol = '#ffb0e4'; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; fly('item_candy', p.x + Math.cos(a) * 230, p.y + Math.sin(a) * 230, p.x, p.y, 58, { life: .35, spin: 6, end: .8, col }); } }
        if (k === 'clock') { flash = .35; flashCol = '#b99cff'; for (let i = 0; i < 3; i++) ring(p.x, p.y, 40, 500 + i * 260, ['#c9a8ff', '#fff', '#8a5cff'][i], .6 + i * .15, 18); }
        if (k === 'cocoa') { burst(p.x, p.y - 30, 20, ['#fff', '#ffe2c4'], 130, { r: 17, g: -170, life: 1 }); fly('item_cocoa', p.x, p.y - 200, 52, H - 54, 92, { wait: .4, col }); }
        if (k === 'ornament') fly('item_ornament', p.x, p.y - 180, 30 + (e.n - 1) * 27, 82, 70, { wait: .2, end: .35, col });
        break;
      }
      case 'fizz': burst(e.x, e.y, 3, ['#fff', PAL[R.chap.id].b], 120, { r: 5, g: 0, life: .3 }); break;
      case 'shield': ring(R.p.x, R.p.y, 200, 100, '#7ad8ff', .4, 14); if (e.by) pop(upImg(e.by), BR.t('u_' + e.by), BR.t('it_star'), '#7ad8ff', { life: 1 }); break;
      case 'block': flash = .25; flashCol = '#8fdcff'; ring(e.x, e.y, 50, 190, '#8fdcff', .4, 14); burst(e.x, e.y, 18, ['#bdefff', '#fff', '#5ab8ff'], 380, { r: 9, k: 'paper' }); burst(e.x, e.y, 14, ['#fff', '#bdefff'], 520, { r: 12, k: 'star', g: 200 }); pop('item_star', BR.t('blocked'), '', '#bdefff', { life: .9, size: 100 }); break;
      case 'hurt': flash = .4; flashCol = '#ff3355'; ring(e.x, e.y, 40, 300, '#ff5a7a', .45, 16); burst(e.x, e.y, 20, ['#ffe26b', '#fff', '#ff5a7a'], 400, { r: 9 }); break;
      case 'bell': pop(upImg('bell'), '', '', '#ffd23d', { swing: 1, quiet: 1, size: R.evo.cathedral ? 140 : 100 }); ring(e.x, e.y, 30, e.rad, '#ffd23d', .5, 14); ring(e.x, e.y, 10, e.rad * .75, '#fff', .45, 6); break;
      case 'levelup': ring(R.p.x, R.p.y, 30, 200, '#8fff9d', .45, 12); burst(R.p.x, R.p.y, 14, ['#8fff9d', '#fff', '#ffe26b'], 300, { r: 8, k: 'star' }); text(R.p.x, R.p.y - 120, BR.t('levelup'), '#b8ffbf', 40); break;
      case 'evolve': flash = .5; flashCol = '#ffe26b'; for (let i = 0; i < 3; i++) ring(R.p.x, R.p.y, 30, 300 + i * 220, ['#ffd23d', '#fff', '#ff4d5e'][i], .6 + i * .15, 22); burst(R.p.x, R.p.y, 60, CONF, 680, { r: 10, k: 'star', life: 1.1 }); break;
      case 'streak': text(W / 2, H * .36, e.n + '  ' + BR.t('streak' + e.lv), ['#fff', '#ffe26b', '#ff9a3d', '#ff5a7a'][e.lv], 50 + e.lv * 8); break;
      case 'goldkill': flash = .25; flashCol = '#ffe26b'; ring(e.x, e.y, 30, 260, '#ffd23d', .5, 18); burst(e.x, e.y, 36, ['#ffe26b', '#ffb300', '#fff'], 520, { r: 10, k: 'star', life: .9 }); break;
      case 'meteor': ring(e.x, e.y, 30, e.rad, '#ff9a3d', .35, 18); burst(e.x, e.y, 16, ['#ff9a3d', '#ffe26b', '#fff'], 380, { r: 10 }); break;
      case 'ultready': ring(R.p.x, R.p.y, 230, 90, '#ffd23d', .5, 16); burst(R.p.x, R.p.y, 24, ['#ffd23d', '#fff', '#ff9a3d'], 360, { r: 9, k: 'star' }); if (!pops.length) text(R.p.x, R.p.y - 130, BR.t('ultReady'), '#ffe26b', 44); break;
      case 'pop': ring(e.x, e.y, 16, e.rad, '#ff9a3d', .3, 12); burst(e.x, e.y, 10, CONF, 420, { r: 8, k: R.evo.meteor ? 'star' : 'dot', life: .5 }); break;
      case 'meteorfall': fly('item_gold', e.x + 210, e.y - 520, e.x, e.y, 170, { life: .15, end: 1, spin: 4, col: '#ffd23d' }); ring(e.x, e.y, 30, 190, '#ffd23d', .4, 20); burst(e.x, e.y, 16, ['#ffe26b', '#ffb300', '#fff'], 520, { r: 11, k: 'star' }); break;
      case 'shatter': flash = .55; flashCol = '#d8fbff'; for (const [x, y] of e.list) { burst(x, y, 24, ['#dffcff', '#8fe9ff', '#fff'], 620, { r: 15, k: 'paper', life: .9 }); ring(x, y, 30, 230, '#bff6ff', .45, 16); } ring(W / 2, H * .42, 60, 900, '#fff', .7, 26); break;
      case 'beamfire': burst(e.x, H - 60, 12, ['#fff', '#8fd4ff'], 420, { r: 10, up: 200 }); break;
      case 'bosswarn': if (R.rule.col) tinted(BR.BOSSES[e.id].art, R.lap); break;
      case 'boss': if (R.boss && R.boss.final) { flash = .5; flashCol = '#fff'; for (let i = 0; i < 3; i++) ring(W / 2, 200, 40, 500 + i * 300, R.boss.col, .8 + i * .2, 24); R.shake = 30; } break;
      case 'giftbomb': fly('item_gift', e.x + (Math.random() - .5) * (e.big ? 300 : 40), e.y - 260, e.x + (Math.random() - .5) * (e.big ? 300 : 20), e.y, e.big ? 170 : 96, { life: .16, end: 1, col: '#ffe26b' }); burst(e.x, e.y, 9, CONF, 270, { r: 8, k: 'paper' }); ring(e.x, e.y, 10, 74, '#ffe26b', .28, 9); break;
      case 'fever': cut = { t: 0, art: R.c.art, name: BR.t('fv_' + e.skill), line: BR.line(R.charI, 'ult'), col: { gift: '#e8304a', rush: '#ff7a2d', freeze: '#18b8b0', midas: '#e0a010' }[e.skill] }; flash = .5; flashCol = '#ffe26b'; ring(R.p.x, R.p.y, 40, 520, '#ffd23d', .6, 20); burst(R.p.x, R.p.y, 30, CONF, 520, { r: 9, k: 'star' }); break;
      case 'smash': { const c = e.kind === 'tree' ? ['#38d978', '#fff', '#8a5a34'] : e.kind === 'ball' ? ['#fff', '#cfeaff', '#8fd4ff'] : ['#ffe26b', '#fff', '#ff9a3d']; burst(e.x, e.y, 16, c, 620, { r: 13, k: 'paper', life: .7 }); ring(e.x, e.y, 24, 150, c[0], .3, 14); for (let i = texts.length - 1; i >= 0; i--) if (texts[i].smash) texts.splice(i, 1); text(R.p.x, R.p.y - 250, 'x' + e.n, '#ffe26b', 52 + Math.min(e.n, 14) * 3); texts[texts.length - 1].smash = 1; break; }
      case 'megaend': ring(R.p.x, R.p.y, 200, 60, '#ffd23d', .4, 18); burst(R.p.x, R.p.y, 26, CONF, 480, { r: 9, k: 'star' }); break;
      case 'tree': flash = .5; flashCol = '#fff6c9'; ring(R.p.x, R.p.y, 40, 900, '#38d978', .8, 26); ring(R.p.x, R.p.y, 20, 700, '#ff4d5e', .8, 18); burst(W / 2, H * .4, 70, CONF, 720, { r: 10, k: 'star', life: 1.2 }); break;
      case 'slam': ring(e.x, e.y, 60, 320, '#fff', .4, 18); burst(e.x, e.y + 60, 20, ['#fff', '#ffe9c9'], 380, { r: 12 }); break;
      case 'rage': flash = .3; flashCol = '#ff3355'; ring(e.x, e.y, 60, 600, '#ff3355', .6, 22); break;
      case 'bossdown': flash = .6; flashCol = '#fff'; for (let i = 0; i < 3; i++) ring(e.x, e.y, 30, 360 + i * 200, ['#fff', '#ffd23d', '#ff4d5e'][i], .6 + i * .15, 22); burst(e.x, e.y, 80, CONF, 760, { r: 11, k: 'paper', life: 1.3 }); break;
      case 'revive': flash = .5; flashCol = '#fff'; ring(R.p.x, R.p.y, 30, 500, '#38d978', .6, 20); break;
      case 'picked': { ring(R.p.x, R.p.y, 30, 260, '#ffd23d', .45, 14); burst(R.p.x, R.p.y, 18, CONF, 340, { r: 8, k: 'star' }); if (e.up.startsWith('evo_')) break;
        pop(upImg(e.up), BR.t('u_' + e.up), BR.t('d_' + e.up), '#ffe26b', { life: 1.6 }); if (e.up === 'heart') fly('item_heart', R.p.x, R.p.y - 200, 40 + (R.lives - 1) * 47, 40, 92, { wait: .5, col: '#ff6b8a' }); if (e.up === 'purse') burst(R.p.x, R.p.y - 60, 26, ['#ffe26b', '#ffb300'], 460, { r: 11, k: 'star' }); break; }
    }
  }
  const party = () => { for (let i = 0; i < 2; i++) burst(80 + Math.random() * (W - 160), H * (.1 + Math.random() * .35), 26, CONF, 420, { r: 10, k: i ? 'paper' : 'star', life: 1.4, g: 260 }); };
  let slowN = 0, fastT = 0, dprCap = 2;
  const Rd = BR.render = {
    img, load, party, chapterArt, charArt, COMMON, frame, onEvent,
    fit(w, h, stageH) { H = stageH; const dpr = Math.min(g.devicePixelRatio || 1, dprCap); cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); S = cv.width / W; cache = new Map(); this.size = [w, h, stageH]; },
    /* 느린 기기: 먼저 이펙트를 줄이고, 그래도 느리면 해상도를 낮춘다 */
    perf(ms) { if (ms > 250) return; if (ms > 37) { slowN++;   /* 절전 모드의 30장은 느린 것으로 보지 않는다 */ fastT = 0; } else { slowN = Math.max(0, slowN - .5); fastT += ms; } if (slowN > 50) { slowN = 0; if (quality > .5) quality = .5; else if (dprCap > 1) { dprCap = Math.max(1, dprCap - .5); this.fit(...this.size); } } if (fastT > 20000 && quality < 1) { quality = 1; fastT = 0; } },
    say, clear() { cut = null; speech = null; pet.on = false;  pops.length = flies.length = parts.length = rings.length = texts.length = prints.length = 0; ghosts = []; flash = 0; edge = 0; }, info: () => ({ quality, dprCap, S, parts: parts.length })
  };
})(window);
