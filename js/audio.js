/* 소리. 효과음·환경음은 그 자리에서 합성하고(Verse8판만 주요 25개가 VARCO Sound 파일), 배경음악은 assets/audio/bgm 의 파일을 쓴다(출처: assets/audio/CREDITS.md).
   assets/audio/manifest.json 에 파일을 적으면 같은 이름의 소리를 그 파일로 바꾼다(VARCO Sound 음원용, docs/SOUND.md). */
'use strict';
(function (g) {
  const BR = g.BR;
  let AC = null, out, sfxBus, musBus, ambBus, verb, noiseBuf, pinkBuf, brownBuf, voices = 0, silentEl = null;
  const samples = {}, last = {}; let gainNow = 1, ambNow = null, ambId = '', music = null, musicId = '', duckT = 0;
  const vol = () => BR.save.d.set;

  function noise(kind) {
    const n = AC.sampleRate * 3, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); let l = 0, b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w;
      else if (kind === 'brown') { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; }
      else { b0 = .99765 * b0 + w * .099; b1 = .963 * b1 + w * .2965; b2 = .57 * b2 + w * 1.0527; d[i] = (b0 + b1 + b2 + w * .1848) * .22; }
    }
    /* 이어 붙는 곳에서 '틱' 소리가 나지 않게 앞뒤를 섞는다 */
    const f = Math.floor(AC.sampleRate * .2); for (let i = 0; i < f; i++) d[i] = d[i] * (i / f) + d[n - f + i] * (1 - i / f);
    b.loopEnd = (n - f) / AC.sampleRate; return b;
  }
  function init() {
    if (AC) { if (AC.state !== 'running') AC.resume().catch(() => {}); return; }
    try {
      AC = new (g.AudioContext || g.webkitAudioContext)();
      const comp = AC.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18; comp.connect(AC.destination);
      out = AC.createGain(); out.connect(comp); sfxBus = AC.createGain(); musBus = AC.createGain(); ambBus = AC.createGain(); [sfxBus, musBus, ambBus].forEach(b => b.connect(out));
      noiseBuf = noise('white'); pinkBuf = noise('pink'); brownBuf = noise('brown');
      verb = AC.createConvolver(); const n = AC.sampleRate * 1.7, ir = AC.createBuffer(2, n, AC.sampleRate);
      for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
      verb.buffer = ir; const vg = AC.createGain(); vg.gain.value = .5; verb.connect(vg); vg.connect(out);
      Snd.apply(); loadSamples(); AC.resume().catch(() => {});
    } catch (e) { AC = null; }
  }
  const mani = () => maniP || (maniP = fetch('assets/audio/manifest.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));   // 파일로 직접 연 경우 등: 합성음 그대로
  async function loadSamples() {
    const m = await mani();
    for (const k in m) { if (!/^[a-z0-9_]+$/.test(k) || /^bgm_/.test(k)) continue; const v = typeof m[k] === 'string' ? { f: m[k] } : m[k]; if (!v || typeof v.f !== 'string') continue; fetch('assets/audio/' + v.f).then(x => x.ok ? x.arrayBuffer() : Promise.reject()).then(b => AC.decodeAudioData(b)).then(b => { b.loopAt = v.loop; samples[k] = b; if (k === 'amb_' + ambId) { const id = ambId; ambId = ''; Snd.amb(id); } }).catch(() => {}); }
  }

  /* ---- 배경음악 파일 ----
     받아 두기(raw)와 풀기(bufs)를 나눈다. 푼 곡은 하나에 15~40MB라 지금 곡과 직전 곡, 둘만 들고 있는다.
     manifest 의 loop [시작, 끝](초) 구간만 반복하고 그 앞은 처음 한 번만 나온다. 파일이 없거나 못 받으면 합성음(SONGS)이 나온다. */
  const raw = {}, bufs = new Map(); let maniP = null;
  const bgmInfo = id => mani().then(m => { const v = m['bgm_' + id]; return typeof v === 'string' ? { f: v } : v && typeof v.f === 'string' ? v : null; });
  const bgmRaw = id => raw[id] || (raw[id] = bgmInfo(id).then(v => v && fetch('assets/audio/' + v.f).then(r => r.ok ? r.arrayBuffer() : Promise.reject())).catch(() => { delete raw[id]; return null; }));
  function bgmBuf(id) {
    let p = bufs.get(id); if (p) bufs.delete(id);
    else p = bgmRaw(id).then(b => { delete raw[id]; return b && AC.decodeAudioData(b); }).catch(() => null).then(b => { if (!b) bufs.delete(id); return b; });
    bufs.set(id, p); if (bufs.size > 2) bufs.delete(bufs.keys().next().value); return p;
  }
  function startBgm(m, b, v) {
    const s = AC.createBufferSource(), g = AC.createGain(), t = AC.currentTime; s.buffer = b; s.loop = true;
    if (v && v.loop && v.loop[1] <= b.duration) { s.loopStart = v.loop[0]; s.loopEnd = v.loop[1]; }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .25); s.connect(g); g.connect(musBus); s.start(); m.sample = s; m.g = g; m.wait = false;
  }
  function stopBgm() {
    const m = music; music = null; if (!m || !m.sample) return; const t = AC.currentTime;
    m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, .09); try { m.sample.stop(t + .5); } catch (e) {} m.sample.onended = () => m.g.disconnect();
  }
  const on = () => AC && AC.state === 'running' && !vol().mute;

  /* ---- 부품 ---- */
  function env(node, t, a, d, peak, bus, wet) {
    const v = AC.createGain(); peak *= gainNow; v.gain.setValueAtTime(.0001, t); v.gain.linearRampToValueAtTime(peak, t + a); v.gain.exponentialRampToValueAtTime(.0001, t + a + d);
    node.connect(v); v.connect(bus || sfxBus); if (wet) { const w = AC.createGain(); w.gain.value = wet; v.connect(w); w.connect(verb); } return v;
  }
  function tone(o) {
    const t = AC.currentTime + (o.at || 0), n = AC.createOscillator(); n.type = o.type || 'sine'; n.frequency.setValueAtTime(o.f, t); if (o.to) n.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || o.d));
    if (o.detune) n.detune.setValueAtTime(o.detune, t);
    if (o.vib) { const lfo = AC.createOscillator(), lfoG = AC.createGain(); lfo.frequency.value = o.vib; lfoG.gain.value = o.f * (o.vibDepth || .01); lfo.connect(lfoG); lfoG.connect(n.frequency); lfo.start(t); lfo.stop(t + (o.a || .004) + o.d + .02); }
    let src = n; if (o.lp) { const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; n.connect(f); src = f; }
    env(src, t, o.a || .004, o.d, o.v, o.bus, o.wet); voices++; n.onended = () => voices--; n.start(t); n.stop(t + (o.a || .004) + o.d + .02);
  }
  function hiss(o) {
    const t = AC.currentTime + (o.at || 0), s = AC.createBufferSource(); s.buffer = o.buf || noiseBuf; const f = AC.createBiquadFilter(); f.type = o.ft || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.f, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.d); s.connect(f); env(f, t, o.a || .003, o.d, o.v, o.bus, o.wet);
    voices++; s.onended = () => voices--; s.start(t, Math.random() * 2); s.stop(t + (o.a || .003) + o.d + .02);
  }
  /* 종: 배음이 살짝 어긋난 사인파 묶음 */
  function bell(f, v, d, at, bus, wet) { [[1, 1], [2.01, .5], [2.98, .28], [4.2, .16], [5.43, .08]].forEach(([m, a]) => tone({ f: f * m, d: d / Math.sqrt(m), v: v * a, at, bus, wet: wet == null ? .5 : wet })); }
  const jingle = (at, v) => { for (let i = 0; i < 3; i++) { hiss({ f: 7200 + i * 900, q: 9, d: .09, v: v * .7, at: at + i * .012, ft: 'bandpass', wet: .2 }); } tone({ f: 5200, d: .1, v: v * .16, at }); tone({ f: 6700, d: .08, v: v * .12, at: at + .01 }); };
  const midi = n => 440 * Math.pow(2, (n - 69) / 12), PENTA = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];

  const FX = {
    /* 발소리: 땅마다 다르다 */
    step_snow: () => { const k = .9 + Math.random() * .3; hiss({ f: 1500 * k, to: 620, q: .9, d: .085, v: .17, buf: pinkBuf }); hiss({ f: 4200 * k, q: 2.4, d: .035, v: .06, at: .018 }); hiss({ f: 3100 * k, q: 3, d: .03, v: .045, at: .05 }); },
    step_grass: () => { hiss({ f: 2600 + Math.random() * 700, to: 1300, q: .7, d: .06, v: .08, buf: pinkBuf }); tone({ f: 130, to: 70, d: .05, v: .07 }); },
    step_wood: () => { const f = 180 + Math.random() * 50; tone({ f, to: f * .7, d: .075, v: .2, type: 'triangle' }); hiss({ f: 900, q: 3, d: .03, v: .1 }); },
    step_leaf: () => { for (let i = 0; i < 3; i++) hiss({ f: 3200 + Math.random() * 3000, q: 2, d: .03, v: .07, at: i * .022 + Math.random() * .01 }); tone({ f: 110, to: 65, d: .05, v: .06 }); },
    shoot: () => { tone({ f: 760 + Math.random() * 60, to: 330, d: .055, v: .035, type: 'triangle' }); },
    hit: () => hiss({ f: 2300 + Math.random() * 900, to: 1000, q: 1.2, d: .04, v: .07 }),
    bosshit: () => { hiss({ f: 1500, to: 600, q: 1.4, d: .06, v: .1 }); tone({ f: 240, to: 150, d: .06, v: .07, type: 'triangle' }); },
    kill: () => { hiss({ f: 1900, to: 420, q: .7, d: .17, v: .22, buf: pinkBuf }); tone({ f: 420, to: 130, d: .14, v: .15, type: 'triangle' }); tone({ f: 1250, to: 1900, d: .07, v: .045, at: .02 }); },
    coin: d => { const f = midi(83 + PENTA[Math.min(d.chain || 0, 10)]); tone({ f, d: .07, v: .075, type: 'square', lp: 5200 }); tone({ f: f * 1.335, d: .22, v: .075, at: .055, type: 'square', lp: 5200, wet: .15 }); },
    item: () => { [76, 80, 83, 88].forEach((n, i) => bell(midi(n), .085, .4, i * .055)); },
    item_heart: () => { tone({ f: 98, to: 60, d: .13, v: .34 }); tone({ f: 98, to: 60, d: .15, v: .3, at: .17 }); [72, 76, 79, 84].forEach((n, i) => bell(midi(n), .13, .9, .1 + i * .07, null, .7)); },
    item_star: () => { tone({ f: 420, to: 1500, d: .32, v: .13 }); [84, 91, 96].forEach((n, i) => bell(midi(n), .11, .9, .1 + i * .06, null, .7)); },
    item_candy: () => { [67, 71, 74, 79, 83, 86].forEach((n, i) => tone({ f: midi(n), d: .1, v: .09, at: i * .045, type: 'square', lp: 3600, wet: .2 })); hiss({ f: 1200, to: 7000, q: .8, d: .35, v: .14, a: .05 }); },
    item_clock: () => { for (let i = 0; i < 4; i++) { hiss({ f: i % 2 ? 2100 : 3000, q: 9, d: .05, v: .4, at: i * .17 }); tone({ f: i % 2 ? 900 : 1250, d: .05, v: .1, at: i * .17, type: 'triangle' }); } tone({ f: 880, to: 110, d: .9, v: .16, type: 'triangle', wet: .5 }); },
    item_cocoa: () => { for (let i = 0; i < 5; i++) tone({ f: 260 + i * 70, to: 520 + i * 90, d: .08, v: .13, at: i * .075 }); hiss({ f: 1500, to: 5200, q: .6, d: .5, v: .12, at: .2, a: .1, buf: pinkBuf }); [64, 67, 72].forEach(n => bell(midi(n), .08, .9, .38)); },
    poke: () => { tone({ f: 520, to: 880, d: .09, v: .1 }); tone({ f: 700, to: 1180, d: .1, v: .09, at: .08 }); },
    bondup: () => { [67, 71, 74, 79, 83, 86].forEach((n, i) => bell(midi(n), .12, 1.1, i * .08, null, .8)); jingle(.2, .16); },
    buffend: () => { tone({ f: 740, to: 370, d: .22, v: .09, type: 'triangle' }); tone({ f: 555, to: 277, d: .24, v: .07, at: .1, type: 'triangle' }); },
    ornament: d => { bell(midi([72, 76, 79, 83, 84][d.n || 0]), .16, 1, 0, null, .8); jingle(.04, .14); },
    gift: () => { hiss({ f: 3400, to: 900, q: .8, d: .2, v: .14, buf: pinkBuf }); hiss({ f: 5200, q: 2, d: .07, v: .1, at: .13 }); [67, 72, 76, 79, 84].forEach((n, i) => bell(midi(n), .1, .8, .18 + i * .065)); },
    pick: () => { [72, 79, 84].forEach((n, i) => bell(midi(n), .12, .8, i * .07)); jingle(.05, .16); },
    shield: () => { tone({ f: 420, to: 1250, d: .28, v: .1 }); bell(1318, .08, .7, .16); },
    block: () => { hiss({ f: 5200, to: 1500, q: 1, d: .28, v: .26, wet: .3 }); [1900, 2650, 3400].forEach((f, i) => tone({ f, d: .22, v: .07, at: i * .015 })); tone({ f: 190, to: 70, d: .22, v: .22 }); },
    hurt: () => { tone({ f: 330, to: 88, d: .36, v: .26, type: 'sawtooth', lp: 1500 }); hiss({ f: 750, to: 180, q: .6, d: .3, v: .34, buf: pinkBuf }); tone({ f: 82, to: 38, d: .38, v: .38 }); },
    near: d => { const f = midi(76 + PENTA[Math.min(d.chain || 0, 10)]); hiss({ f: 3000, to: 5600, q: 2, d: .09, v: .07 }); bell(f, .06, .28, 0); },
    fizz: () => hiss({ f: 5200, to: 2300, q: 1.6, d: .1, v: .05 }),
    aim: () => { tone({ f: 940, d: .07, v: .06, type: 'square', lp: 2600 }); tone({ f: 940, d: .07, v: .06, at: .13, type: 'square', lp: 2600 }); },
    swoop: () => { tone({ f: 1500, to: 380, d: .42, v: .075 }); hiss({ f: 2600, to: 700, q: 1.6, d: .4, v: .13, buf: pinkBuf }); },
    eshot: () => tone({ f: 520, to: 250, d: .09, v: .05, type: 'triangle' }),
    bshot: () => { tone({ f: 210, to: 85, d: .17, v: .15, type: 'triangle' }); hiss({ f: 1300, to: 500, q: 1, d: .1, v: .09 }); },
    telegraph: () => tone({ f: 170, to: 540, d: .42, v: .08, type: 'sawtooth', lp: 1000 }),
    ballwarn: () => { tone({ f: 620, d: .13, v: .08, type: 'square', lp: 1700 }); tone({ f: 465, d: .17, v: .08, at: .17, type: 'square', lp: 1700 }); },
    roll: () => { hiss({ f: 130, to: 330, q: .7, d: 1.5, v: .55, a: .18, buf: brownBuf, ft: 'lowpass' }); hiss({ f: 1400, q: .5, d: 1.3, v: .07, a: .2, buf: pinkBuf }); },
    slam: () => { tone({ f: 105, to: 32, d: .5, v: .5 }); hiss({ f: 850, to: 150, q: .5, d: .42, v: .42, buf: pinkBuf }); },
    bosswarn: () => { for (let i = 0; i < 3; i++) { tone({ f: 146, to: 138, d: .42, v: .17, at: i * .56, type: 'sawtooth', lp: 720, wet: .35 }); tone({ f: 220, to: 207, d: .42, v: .11, at: i * .56, type: 'sawtooth', lp: 820, wet: .35 }); } },
    rage: () => { tone({ f: 95, to: 245, d: .75, v: .28, type: 'sawtooth', lp: 750, wet: .3 }); hiss({ f: 280, to: 1700, q: .8, d: .8, v: .26, buf: brownBuf }); },
    bossdown: () => { for (let i = 0; i < 6; i++) { hiss({ f: 1100 - i * 130, to: 160, q: .5, d: .5, v: .28, at: i * .13, buf: pinkBuf }); tone({ f: 125 - i * 8, to: 34, d: .45, v: .27, at: i * .13 }); } [60, 64, 67, 72, 76, 79, 84].forEach((n, i) => bell(midi(n), .13, 1.3, .55 + i * .085)); },
    ultready: () => { [79, 84, 91].forEach((n, i) => bell(midi(n), .13, .8, i * .07)); hiss({ f: 1500, to: 7000, q: .8, d: .4, v: .14, a: .1 }); },
    smash: d => { hiss({ f: 1500, to: 260, q: .6, d: .2, v: .26, buf: pinkBuf }); tone({ f: 170, to: 60, d: .16, v: .24, type: 'triangle' }); bell(midi(72 + PENTA[Math.min((d.n || 1) - 1, 10)]), .1, .4, .02); },
    megaend: () => { tone({ f: 880, to: 300, d: .35, v: .1, type: 'triangle' }); },
    pop: () => { tone({ f: 300, to: 90, d: .12, v: .14, type: 'triangle' }); for (let i = 0; i < 3; i++) hiss({ f: 4200 + i * 900, q: 3, d: .04, v: .09, at: .03 + i * .03 }); },
    meteorfall: () => { tone({ f: 190, to: 48, d: .26, v: .26 }); hiss({ f: 2600, to: 350, q: .6, d: .24, v: .18, buf: pinkBuf }); bell(1568 + Math.random() * 500, .06, .5, .04); },
    shatter: () => { hiss({ f: 6500, to: 1200, q: .7, d: .6, v: .34, wet: .4 }); for (let i = 0; i < 9; i++) bell(1800 + Math.random() * 2600, .07, .5, i * .035); tone({ f: 120, to: 36, d: .5, v: .4 }); },
    beamwarn: () => { tone({ f: 700, d: .1, v: .09, type: 'square', lp: 2200 }); tone({ f: 880, d: .1, v: .09, at: .16, type: 'square', lp: 2200 }); },
    beamfire: () => { hiss({ f: 3200, to: 300, q: .6, d: .42, v: .3, buf: pinkBuf }); tone({ f: 420, to: 60, d: .4, v: .2, type: 'sawtooth', lp: 1200 }); },
    fever: () => { [67, 71, 74, 79, 83, 86, 91].forEach((n, i) => bell(midi(n), .11, .7, i * .045)); hiss({ f: 900, to: 7500, q: .7, d: .55, v: .16, a: .08 }); jingle(.1, .22); jingle(.3, .22); },
    feverend: () => tone({ f: 900, to: 380, d: .28, v: .06 }),
    giftbomb: () => { tone({ f: 640, to: 105, d: .2, v: .13, type: 'triangle' }); hiss({ f: 1700, to: 420, q: .6, d: .18, v: .13, buf: pinkBuf }); },
    bell: () => { bell(1568, .17, 1.2, 0, null, .7); jingle(0, .22); jingle(.12, .16); },
    tree: () => { [60, 64, 67, 72, 76, 79, 84, 88, 91].forEach((n, i) => bell(midi(n), .13, 1.6, i * .07, null, .9)); for (let i = 0; i < 5; i++) jingle(.1 + i * .16, .16); },
    sleigh: () => { for (let i = 0; i < 14; i++) { const e = Math.sin(i / 13 * Math.PI); jingle(i * .17, .04 + .2 * e); if (i % 2 === 0) jingle(i * .17 + .085, .1 * e); } hiss({ f: 900, to: 1700, q: .8, d: 2.2, v: .06, a: .6, buf: pinkBuf }); },
    chapter: () => { jingle(0, .18); jingle(.18, .18); [72, 76, 79].forEach((n, i) => bell(midi(n), .1, .9, .1 + i * .11)); },
    levelup: () => { [72, 76, 79, 84].forEach((n, i) => bell(midi(n), .1, .5, i * .05)); },
    evolve: () => { [55, 62, 67, 74, 79, 86, 91, 98].forEach((n, i) => bell(midi(n), .13, 1.4, i * .055, null, .8)); hiss({ f: 500, to: 8000, q: .7, d: .8, v: .2, a: .1 }); tone({ f: 70, to: 140, d: .7, v: .3 }); jingle(.3, .22); jingle(.5, .22); },
    tick: d => { tone({ f: midi(72 + PENTA[(d.chain || 0) % 11]), d: .06, v: .1, type: 'triangle' }); },
    reveal: d => { bell(midi(76 + PENTA[Math.min(d.n || 0, 10)]), .16, .8, 0); jingle(.02, .14); },
    jackpot: () => { [60, 64, 67, 72, 76, 79, 84, 88, 91, 96].forEach((n, i) => bell(midi(n), .13, 1.5, i * .06, null, .9)); for (let i = 0; i < 8; i++) jingle(i * .14, .18); },
    streak: d => { [0, 4, 7, 12].slice(0, 2 + (d.lv || 0)).forEach((n, i) => bell(midi(74 + (d.lv || 0) * 2 + n), .12, .5, i * .05)); },
    goldin: () => { [84, 88, 91, 88, 91, 96].forEach((n, i) => bell(midi(n), .08, .5, i * .08)); },
    goldkill: () => { [72, 79, 84, 91].forEach((n, i) => bell(midi(n), .14, 1, i * .05)); hiss({ f: 7000, q: 2, d: .3, v: .14 }); },
    comet: () => { hiss({ f: 1800, to: 500, q: .8, d: .4, v: .12, buf: pinkBuf }); bell(1976, .05, .5, 0); },
    meteor: () => { tone({ f: 150, to: 45, d: .3, v: .3 }); hiss({ f: 2400, to: 300, q: .6, d: .3, v: .2, buf: pinkBuf }); },
    ui: () => { tone({ f: 640, to: 870, d: .06, v: .09, type: 'triangle' }); },
    uiback: () => { tone({ f: 620, to: 410, d: .07, v: .08, type: 'triangle' }); },
    deny: () => { tone({ f: 200, d: .1, v: .1, type: 'triangle' }); tone({ f: 160, d: .14, v: .1, at: .1, type: 'triangle' }); },
    buy: () => { [84, 88, 91].forEach((n, i) => bell(midi(n), .1, .5, i * .05)); hiss({ f: 6800, q: 3, d: .13, v: .1, at: .05 }); },
    start: () => { [67, 72, 76, 79, 84].forEach((n, i) => bell(midi(n), .13, .7, i * .075)); jingle(0, .2); jingle(.2, .2); jingle(.4, .2); },
    dead: () => { [67, 64, 60, 55].forEach((n, i) => tone({ f: midi(n), d: .38, v: .14, at: i * .19, type: 'triangle', wet: .4 })); hiss({ f: 1100, to: 220, q: .5, d: .8, v: .16, at: .1, buf: pinkBuf }); },
    win: () => { [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]].forEach((c, i) => c.forEach(n => bell(midi(n), .13, i === 3 ? 2.6 : .7, i * .32, null, .8))); for (let i = 0; i < 10; i++) jingle(i * .16, .15); },
    door: () => { tone({ f: 140, to: 105, d: .16, v: .14, type: 'triangle' }); hiss({ f: 700, q: 2, d: .1, v: .1 }); [79, 83, 86, 91].forEach((n, i) => bell(midi(n), .1, .8, .14 + i * .07)); }
  };
  /* 측정한 크기를 바탕으로 맞춘 소리별 배율(자주 나는 소리는 작게, 중요한 소리는 또렷하게) */
  const BOOST = { step_snow: 2.6, step_grass: 1.8, step_leaf: 1.9, step_wood: .8, hit: 1.8, near: 1.5, coin: 1.4, aim: 1.9, ballwarn: 1.6, telegraph: 1.5, fizz: 1.6, item: 1.2, bosswarn: 1.5, hurt: .85, slam: .85, fever: .8, sleigh: .8 };
  const GAP = { smash: 45, hit: 45, pop: 70, meteorfall: 90, beamwarn: 90, beamfire: 90, fizz: 40, shoot: 55, coin: 35, kill: 40, eshot: 60, near: 50, giftbomb: 60, bosshit: 60 };

  /* ---- 환경음: 끝없이 도는 바람·파도 + 가끔 나는 소리 ---- */
  const AMB = {
    wind: { beds: [['brown', 'lowpass', 520, .5, .11, 200], ['pink', 'bandpass', 1250, .05, .17, 520]], ev: () => { if (Math.random() < .35) jingle(0, .025); }, gap: 4 },
    birds: { beds: [['pink', 'bandpass', 900, .12, .13, 260]], ev: () => { const f = 2300 + Math.random() * 1500, n = 2 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) tone({ f: f * (1 + Math.random() * .12), to: f * (1.25 + Math.random() * .2), d: .07, v: .11, at: i * .12, bus: ambBus, wet: .6 }); }, gap: 1.7 },
    waves: { beds: [['pink', 'lowpass', 950, .3, .11, 640], ['white', 'highpass', 4200, .035, .11, 900]], ev: () => { if (Math.random() < .5) for (let i = 0; i < 3; i++) tone({ f: 1250, to: 820, d: .2, v: .05, at: i * .3, bus: ambBus, wet: .7, type: 'triangle' }); }, gap: 5 },
    leaves: { beds: [['brown', 'lowpass', 420, .3, .09, 150], ['white', 'bandpass', 5200, .028, .21, 1500]], ev: () => { for (let i = 0; i < 6; i++) hiss({ f: 3800 + Math.random() * 2600, q: 2, d: .04, v: .03, at: Math.random() * .5, bus: ambBus }); }, gap: 1.6 },
    night: { beds: [['brown', 'lowpass', 300, .5, .07, 120], ['pink', 'bandpass', 620, .1, .13, 330]], ev: () => { if (Math.random() < .6) tone({ f: 520, to: 340, d: 1.6, a: .5, v: .05, bus: ambBus, wet: 1 }); else bell(2093 + Math.random() * 900, .035, 1.6, 0, ambBus, 1); }, gap: 3.4 },
    fire: { beds: [['brown', 'lowpass', 260, .55, .2, 60], ['pink', 'bandpass', 760, .022, .1, 220]], ev: () => { const n = 1 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) hiss({ f: 1700 + Math.random() * 3000, q: 3, d: .02 + Math.random() * .03, v: .1 + Math.random() * .1, at: Math.random() * .35, bus: ambBus }); }, gap: .5 }
  };
  function stopAmb() { if (!ambNow) return; const a = ambNow; ambNow = null; clearTimeout(a.timer); a.g.gain.setTargetAtTime(0, AC.currentTime, .5); setTimeout(() => { a.src.forEach(s => { try { s.stop(); } catch (e) {} }); a.g.disconnect(); }, 2600); }
  function startAmb(id) {
    const A = AMB[id]; if (!A) return; const gn = AC.createGain(); gn.gain.value = 0; gn.connect(ambBus); gn.gain.setTargetAtTime(1, AC.currentTime, .8); const a = ambNow = { g: gn, src: [], timer: 0 };
    if (samples['amb_' + id]) { const s = AC.createBufferSource(); s.buffer = samples['amb_' + id]; s.loop = true; const lp = s.buffer.loopAt; if (lp && lp[1] <= s.buffer.duration) { s.loopStart = lp[0]; s.loopEnd = lp[1]; } s.connect(gn); s.start(); a.src.push(s); return; }
    A.beds.forEach(([k, ft, f, v, lf, depth]) => {
      const s = AC.createBufferSource(); s.buffer = k === 'white' ? noiseBuf : k === 'pink' ? pinkBuf : brownBuf; s.loop = true; s.loopEnd = 2.8;
      const fl = AC.createBiquadFilter(); fl.type = ft; fl.frequency.value = f; const vg = AC.createGain(); vg.gain.value = v;
      const l = AC.createOscillator(); l.frequency.value = lf; const ld = AC.createGain(); ld.gain.value = depth; l.connect(ld); ld.connect(fl.frequency); const lv = AC.createGain(); lv.gain.value = v * .55; l.connect(lv); lv.connect(vg.gain);
      s.connect(fl); fl.connect(vg); vg.connect(gn); s.start(); l.start(); a.src.push(s, l);
    });
    const tick = () => { if (ambNow !== a) return; if (on()) A.ev(); a.timer = setTimeout(tick, A.gap * (500 + Math.random() * 1000)); }; a.timer = setTimeout(tick, 900);
  }

  /* ---- 음악(파일을 못 받았을 때만 쓰는 합성음): 저작권이 끝난 캐럴을 직접 편곡 ----
     가락 'E4:1' = 음:박. 화음은 한 마디(beats 박)에 하나. */
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const note = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return m ? 12 * (+m[3] + 1) + N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) : null; };
  const CH = { C: [48, 'M'], D: [50, 'M'], E: [52, 'M'], F: [53, 'M'], G: [43, 'M'], A: [45, 'M'], Bb: [46, 'M'], Am: [45, 'm'], Dm: [50, 'm'], Em: [52, 'm'], Gm: [43, 'm'], Cm: [48, 'm'] };
  const SONGS = {
    /* Jolly Old Saint Nicholas — 작자 미상, 1881년 (저작권 만료, 캐롤 느낌의 쉬운 동요) */
    jingle: { bpm: 80, beats: 4, style: 'march', ch: 'C C F C C C F C', mel: 'E5:.5 E5:.5 E5:.5 E5:.5 D5:.5 D5:.5 D5:1 C5:.5 C5:.5 C5:.5 C5:.5 E5:2 A4:.5 A4:.5 A4:.5 A4:.5 G4:.5 G4:.5 C5:1 B4:.5 C5:.5 D5:.5 E5:.5 D5:2 E5:.5 E5:.5 E5:.5 E5:.5 D5:.5 D5:.5 D5:1 C5:.5 C5:.5 C5:.5 C5:.5 E5:2 A4:.5 A4:.5 A4:.5 A4:.5 G4:.5 G4:.5 C5:1 D5:.5 C5:.5 D5:.5 E5:.5 C5:2' },
    /* Deck the Halls — 웨일스 민요 */
    deck: { bpm: 172, beats: 4, style: 'march', ch: 'C C G C C C G C G C Am G C C F C', mel: 'G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2 G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5 C5:1 B4:1 C5:2 D5:1.5 E5:.5 F5:1 D5:1 E5:1.5 F5:.5 G5:1 D5:1 E5:.5 F#5:.5 G5:1 A5:.5 B5:.5 C6:1 B5:1 A5:1 G5:2 G5:1.5 F5:.5 E5:1 D5:1 C5:1 D5:1 E5:1 C5:1 A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5 E5:1 D5:1 C5:2' },
    /* We Wish You a Merry Christmas — 영국 민요 */
    wish: { bpm: 168, beats: 3, style: 'waltz', pick: 1, ch: 'C F D G E Am F C C G D G C C G C', mel: 'G4:1 C5:1 C5:.5 D5:.5 C5:.5 B4:.5 A4:1 A4:1 A4:1 D5:1 D5:.5 E5:.5 D5:.5 C5:.5 B4:1 G4:1 G4:1 E5:1 E5:.5 F5:.5 E5:.5 D5:.5 C5:1 A4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2 G4:1 C5:1 C5:1 C5:1 B4:2 B4:1 C5:1 B4:1 A4:1 G4:2 D5:1 E5:1 D5:1 C5:1 G5:1 G4:1 G4:.5 G4:.5 A4:1 D5:1 B4:1 C5:2' },
    /* God Rest Ye Merry, Gentlemen — 영국 민요 */
    rest: { bpm: 150, beats: 4, style: 'folk', pick: 1, ch: 'Em Em G Em Em Em G Em Am D Em D Em D Em', mel: 'E4:1 E4:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 E4:1 F#4:1 G4:1 A4:1 B4:3 E4:1 E4:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:1 D4:1 E4:1 F#4:1 G4:1 A4:1 B4:3 B4:1 C5:1 A4:1 B4:1 C5:1 D5:1 E5:1 B4:1 A4:1 G4:1 E4:1 F#4:1 G4:1 A4:2 G4:1 A4:1 B4:2 C5:1 B4:1 B4:1 A4:1 G4:1 F#4:1 E4:3' },
    /* Carol of the Bells — M. Leontovych, 1916 */
    carol: { bpm: 190, beats: 3, style: 'dark', ch: 'Gm Gm Gm Gm Gm Gm Gm Gm Cm Cm Gm Gm Cm Cm D D', mel: 'Bb5:1 A5:.5 Bb5:.5 G5:1 Bb5:1 A5:.5 Bb5:.5 G5:1 Bb5:1 A5:.5 Bb5:.5 G5:1 Bb5:1 A5:.5 Bb5:.5 G5:1 D6:1 C6:.5 D6:.5 Bb5:1 D6:1 C6:.5 D6:.5 Bb5:1 D6:1 C6:.5 D6:.5 Bb5:1 D6:1 C6:.5 D6:.5 Bb5:1 G6:1 F6:.5 G6:.5 Eb6:1 G6:1 F6:.5 G6:.5 Eb6:1 D6:1 C6:.5 D6:.5 Bb5:1 D6:1 C6:.5 D6:.5 Bb5:1 C6:.5 C6:.5 C6:.5 Bb5:.5 A5:.5 G5:.5 C6:.5 C6:.5 C6:.5 Bb5:.5 A5:.5 G5:.5 D5:.5 E5:.5 F#5:.5 G5:.5 A5:.5 Bb5:.5 A5:1 F#5:1 D5:1' },
    /* Silent Night — F. X. Gruber, 1818 */
    silent: { bpm: 92, beats: 3, style: 'box', ch: 'C C C C G G C C F F C C F F C C G G C C C G C C', mel: 'G5:1.5 A5:.5 G5:1 E5:3 G5:1.5 A5:.5 G5:1 E5:3 D6:2 D6:1 B5:3 C6:2 C6:1 G5:3 A5:2 A5:1 C6:1.5 B5:.5 A5:1 G5:1.5 A5:.5 G5:1 E5:3 A5:2 A5:1 C6:1.5 B5:.5 A5:1 G5:1.5 A5:.5 G5:1 E5:3 D6:2 D6:1 F6:1.5 D6:.5 B5:1 C6:3 E6:3 C6:1 G5:1 E5:1 G5:1.5 F5:.5 D5:1 C5:3 C5:3' }
  };
  SONGS.boss = Object.assign({}, SONGS.carol, { bpm: 232, style: 'boss' });
  for (const k in SONGS) {
    const s = SONGS[k]; let b = 0; s.notes = s.mel.split(' ').map(x => { const [p, d] = x.split(':'), n = { b, m: note(p), d: +d }; b += +d; return n; }); s.len = b;
    s.chords = s.ch.split(' ').map((c, i) => ({ b: (s.pick || 0) + i * s.beats, c: CH[c] })).filter(c => c.b < b - .01);
  }
  BR._songs = SONGS;
  const lead = (m, t, d, st, pass2) => {
    const f = midi(m), at = Math.max(0, t - AC.currentTime), boss = st === 'boss';
    if (st === 'box') { bell(f, .085, 1.5, at, musBus, .8); return; }
    bell(f, boss ? .062 : .075, .75, at, musBus, .4);
    if (!boss) bell(f * 1.004, .026, .7, at, musBus, .3);   // 살짝 디튠한 2중창으로 코러스(합창) 느낌을 더함
    tone({ f: f / 2, d: Math.min(.5, d), v: st === 'dark' || boss ? .05 : .03, at, type: boss ? 'sawtooth' : 'triangle', lp: 1500, bus: musBus, vib: 5.5, vibDepth: .0035 });
    if (pass2 && !boss) bell(f * 2, .02, .5, at, musBus, .25);   // 두 번째 바퀴는 한 옥타브 위를 살짝 얹어 더 꽉 찬 느낌
  };
  const pluck = (m, t, v, d) => { const f = midi(m), at = Math.max(0, t - AC.currentTime); tone({ f, d: d || .22, v: v * .72, at, type: 'triangle', bus: musBus, wet: .12 }); tone({ f, d: d || .22, v: v * .36, at, type: 'triangle', detune: 9, bus: musBus, wet: .12 }); };
  const shimmer = (m, t, v) => { const f = midi(m), at = Math.max(0, t - AC.currentTime); hiss({ f: f * 2.2, q: 6, d: .11, v, at, ft: 'bandpass', wet: .25, bus: musBus }); };
  function comp(s, c, t, q, pass2) {     // 한 마디 반주
    const [r, k] = c, third = r + (k === 'm' ? 3 : 4), five = r + 7, st = s.style, at = b => t + b * q, pre = b => Math.max(0, at(b) - AC.currentTime);
    if (st === 'box') { [r + 12, five + 12, third + 24].forEach((m, i) => { const w = pre(i); tone({ f: midi(m), d: .9, v: .035, at: w, bus: musBus, wet: .5 }); }); return; }
    /* 마디 내내 비어있지 않게 박자마다 은은한 아르페지오를 깔아 더 꽉 찬 소리를 만든다 */
    const arpNotes = [r, third, five, r + 12]; for (let b = 0; b < s.beats; b++) shimmer(arpNotes[b % arpNotes.length] + (pass2 ? 12 : 0), at(b + .5), pass2 ? .03 : .018);
    if (st === 'march' || st === 'folk') {
      pluck(r - 12, at(0), .17, .3); pluck(five - 12, at(2), .14, .3); [1, 3].forEach(b => [third + 12, five + 12].forEach(m => pluck(m, at(b), .042, .13)));
      if (st === 'march') for (let i = 0; i < 4; i++) { jingleBus(pre(i), i % 2 ? .06 : .1); } else [0, 2].forEach(b => thump(pre(b), .16));
      if (st === 'march') { thump(pre(0), .2); thump(pre(2), .16); snare(pre(1), .05); snare(pre(3), .06); }
    } else if (st === 'waltz') { pluck(r - 12, at(0), .18, .32); [1, 2].forEach(b => [third + 12, five + 12].forEach(m => pluck(m, at(b), .046, .13))); thump(pre(0), .18); jingleBus(pre(1), .07); jingleBus(pre(2), .07); }
    else {
      const boss = st === 'boss'; [0, 1, 2].forEach(b => { pluck(r - 12 + (b === 1 ? 7 : 0), at(b), boss ? .15 : .11, .2); if (boss) pluck(r - 12, at(b + .5), .1, .14); });
      tone({ f: midi(r + 12), d: s.beats * q, a: .1, v: .028, at: pre(0), type: 'sawtooth', lp: 900, bus: musBus, wet: .4 }); tone({ f: midi(five + 12), d: s.beats * q, a: .1, v: .022, at: pre(0), type: 'sawtooth', lp: 900, bus: musBus, wet: .4 });
      thump(pre(0), boss ? .34 : .2); if (boss) { snare(pre(1), .07); snare(pre(2), .1); thump(pre(1.5), .2); } else jingleBus(pre(0), .06);
    }
  }
  const thump = (at, v) => tone({ f: 130, to: 45, d: .13, v, at, bus: musBus }), snare = (at, v) => hiss({ f: 2600, q: .7, d: .09, v, at, bus: musBus }), jingleBus = (at, v) => { hiss({ f: 7600, q: 8, d: .07, v, at, bus: musBus }); hiss({ f: 9300, q: 8, d: .05, v: v * .7, at: at + .012, bus: musBus }); };
  function schedule() {
    const m = music; if (!m || m.wait || m.sample || !AC || AC.state !== 'running') return; const s = m.s, q = 60 / s.bpm, end = AC.currentTime + .22;
    if (m.t0 + m.i * s.len * q < AC.currentTime - 1) { m.t0 = AC.currentTime + .1 - m.i * s.len * q; m.n = 0; m.c = 0; }   // 많이 밀리면(탭이 뒤로 가거나 타이머가 느려졌을 때) 그 자리에서 멈추지 말고 지금 마디 처음으로 다시 맞춘다
    for (let guard = 0; guard < 64; guard++) {
      const base = m.t0 + m.i * s.len * q, nn = s.notes[m.n], cc = s.chords[m.c], tn = nn ? base + nn.b * q : 1e12, tc = cc ? base + cc.b * q : 1e12;
      if (!nn && !cc) { m.i++; m.n = m.c = 0; continue; }
      if (Math.min(tn, tc) > end) break; const mute = vol().mute || vol().music <= 0;
      if (tc <= tn) { if (!mute && tc > AC.currentTime - .05) comp(s, cc.c, tc, q, cc.pass2); m.c++; } else { if (!mute && nn.m && tn > AC.currentTime - .05) lead(nn.m, tn, nn.d * q, s.style, nn.pass2); m.n++; }
    }
  }
  setInterval(() => { try { schedule(); } catch (e) {} }, 60);

  const Snd = BR.snd = {
    init, get ready() { return on(); },
    apply() { if (!AC) return; const s = vol(), t = AC.currentTime; out.gain.setTargetAtTime(s.mute ? 0 : 1, t, .03); sfxBus.gain.setTargetAtTime(s.sfx, t, .03); musBus.gain.setTargetAtTime(s.music * 1.25, t, .05); ambBus.gain.setTargetAtTime(s.amb * .5, t, .05); },
    play(k, d) {
      if (!on() || vol().sfx <= 0) return; const now = performance.now(); if (now - (last[k] || 0) < (GAP[k] || 25)) return; last[k] = now;
      if (samples[k]) { const s = AC.createBufferSource(), v = AC.createGain(); s.buffer = samples[k]; if (/^step_|^hit|^kill/.test(k)) s.playbackRate.value = .94 + Math.random() * .12; v.gain.value = 1; s.connect(v); v.connect(sfxBus); s.start(); return; }
      if (voices > 90 && GAP[k]) return; gainNow = BOOST[k] || 1; try { FX[k] && FX[k](d || {}); } catch (e) {} gainNow = 1;
    },
    amb(id) { if (id === ambId && ambNow) return; ambId = id; if (!AC) return; stopAmb(); if (id) startAmb(id); },
    music(id) {
      if (id === musicId && music) return; musicId = id; if (!AC) { if (id) bgmRaw(id); return; } stopBgm(); if (!id) return;
      const m = music = { wait: true };
      Promise.all([bgmBuf(id), bgmInfo(id)]).then(([b, v]) => { if (music !== m) return; if (b) startBgm(m, b, v); else if (SONGS[id]) music = { s: SONGS[id], t0: AC.currentTime + .15, i: 0, n: 0, c: 0 }; });
    },
    /* 곧 나올 곡을 미리 받아 둔다(풀지는 않는다) */
    preload(...ids) { ids.forEach(id => { if (id && !bufs.has(id)) bgmRaw(id); }); },
    unlock() {
      const first = !AC; init(); if (first && AC) { const a = ambId, m = musicId; ambId = musicId = ''; this.amb(a); this.music(m); }
      /* 아이폰 무음 스위치가 켜져 있어도 소리가 나오게: 진짜 재생 세션을 한 번 깨운다 */
      if (!silentEl) {
        silentEl = document.createElement('audio');
        silentEl.setAttribute('playsinline', ''); silentEl.setAttribute('webkit-playsinline', ''); silentEl.loop = true; silentEl.volume = .01;
        silentEl.src = 'data:audio/wav;base64,UklGRkQDAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YSADAAABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAAEAAQABAA==';
        document.body.appendChild(silentEl);
      }
      silentEl.play().catch(() => {});
    },
    /* 화면이 가려지면 무음 재생도 멈춘다(안 그러면 잠금 화면에 재생 중으로 남고 배터리를 쓴다) */
    pause() { if (silentEl) silentEl.pause(); if (AC && AC.state === 'running') AC.suspend().catch(() => {}); },
    resume() { if (silentEl) silentEl.play().catch(() => {}); if (AC && AC.state !== 'running') AC.resume().catch(() => {}); },
    duck() { if (!AC) return; const t = AC.currentTime; musBus.gain.setTargetAtTime(vol().music * .35, t, .05); musBus.gain.setTargetAtTime(vol().music * 1.25, t + 1.1, .4); },
    _bgm: () => ({ id: musicId, file: !!(music && music.sample), synth: !!(music && music.s), held: [...bufs.keys()], loop: music && music.sample ? [music.sample.loopStart, music.sample.loopEnd] : null }),
    names: () => Object.keys(FX), ambs: () => Object.keys(AMB), _ctx: () => AC, _tap: () => out, _voices: () => voices
  };
})(typeof window !== 'undefined' ? window : globalThis);
