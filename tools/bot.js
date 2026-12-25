#!/usr/bin/env node
/* 난이도 측정 봇. 사용: node tools/bot.js [판수=40]
   사람처럼 반응이 늦고(react초) 가끔 못 보는(miss) 봇 3종으로 어디까지 가는지 잰다. */
'use strict';
require('../js/config.js');
require('../js/i18n.js');
require('../js/game.js');
const BR = globalThis.BR, W = BR.W;
const rng = BR.rng;
const SKILL = { novice: { react: .3, miss: .38, ult: .15, look: .55 }, normal: { react: .17, miss: .16, ult: .4, look: .8 }, expert: { react: .08, miss: .04, ult: .9, look: 1.05 }, god: { react: .02, miss: 0, ult: 1, look: 1.2 } };   // god = 사람보다 잘하는 봇. 4바퀴 벽을 잴 때 쓴다

function risk(R, x, y, look, seen) {
  let s = 0;
  for (const b of R.bul) { if (!seen(b)) continue; for (let t = .06; t < look; t += .1) { const d = Math.hypot(b.x + b.vx * t - x, b.y + b.vy * t - y); if (d < 117) s += (117 - d) / 117 * (1.5 - t) * 4; } }
  for (const e of R.mobs) { const d = Math.hypot(e.x - x, e.y - y), m = e.r + 130; if (d < m) s += (m - d) / 18; if (e.type === 'dive' && e.st >= 1 && e.y < y) { const a = e.ang, dx = x - e.x, dy = y - e.y, off = Math.abs(dx * Math.sin(a) - dy * Math.cos(a)); if (off < 140) s += (140 - off) / 14; } }
  for (const o of R.obs) { const t = (y - o.y) / BR.RUN; if (t > -.2 && t < 1.2 && Math.abs(o.x - x) < 140) s += (140 - Math.abs(o.x - x)) / 14 * (1.3 - t); }
  for (const b of R.balls) if (b.y < y + 60 && Math.abs(b.x - x) < 155) s += (155 - Math.abs(b.x - x)) / 12;
  for (const q of R.beams) if (Math.abs(q.x - x) < 145) s += (145 - Math.abs(q.x - x)) / 9;
  return s;
}
function play(skill, opt, maxT) {
  const S = SKILL[skill], rand = rng(opt.seed), R = new BR.Run({ rand, H: 1480, ...opt }); let think = 0, picks = []; if (opt.ups) { Object.assign(R.ups, opt.ups); for (const k of opt.evos || []) R.evo[k] = 1; }
  const blind = new WeakMap(), seen = b => { if (!blind.has(b)) blind.set(b, rand() < S.miss); return !blind.get(b) && b.t > S.react; };
  while (!R.dead && R.t < maxT) {
    if (R.lucky) { R.closeLucky(); continue; }
    if (R.choosing) { const pref = ['multi', 'dmg', 'rate', 'buddy', 'heart', 'guard', 'bell', 'pierce', 'homing', 'pop', 'fever', 'magnet', 'purse']; const i = skill === 'novice' ? Math.floor(rand() * R.choosing.length) : R.choosing.map((k, i) => [k.startsWith('evo_') ? -1 : pref.indexOf(k), i]).sort((a, b) => a[0] - b[0])[0][1]; picks.push(R.choosing[i]); R.choose(i); continue; }
    if (R.won) break;
    think -= 1 / 60;
    if (think <= 0) {
      think = S.react * .7 + .03; const p = R.p; let best = 1e9, bx = p.x, by = p.y;
      const goal = R.items.filter(i => i.y > 80 && i.y < R.H - 90).sort((a, b) => (/gift|lucky/.test(a.kind) ? -999 : 0) - (/gift|lucky/.test(b.kind) ? -999 : 0) || Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      const tgt = R.boss || R.mobs.filter(e => e.y > 0 && e.y < p.y - 120).sort((a, b) => b.y - a.y)[0];
      for (let i = 0; i < 25; i++) {
        const a = i / 8 * Math.PI * 2, rad = i === 0 ? 0 : i <= 8 ? 70 : i <= 16 ? 150 : 250, x = BR.clamp(p.x + Math.cos(a) * rad, 45, W - 45), y = BR.clamp(p.y + Math.sin(a) * rad, R.H * .35, R.H - 110);
        let s = risk(R, x, y, S.look, seen) * 10; if (goal) s += Math.hypot(goal.x - x, goal.y - y) * .008; if (tgt) s += Math.abs(tgt.x - x) * .012; s += Math.abs(y - (R.H - 330)) * .006;
        if (s < best) { best = s; bx = x; by = y; }
      }
      R.moveTo(bx, by);
      if (R.fever >= 100 && (R.boss && R.boss.y > 100 || R.mobs.length > 3 || risk(R, p.x, p.y, .3, seen) > 5) && rand() < S.ult) R.useUlt();
    }
    R.step(1 / 60); R.ev.length = 0;
  }
  return { ch: R.ch, t: R.t, score: Math.floor(R.score), coins: R.coins, kills: R.kills, won: R.won, trees: R.trees, fevers: R.fevers, combo: R.maxCombo, bosses: R.bosses, picks: picks.length, evos: Object.keys(R.evo).length, luckies: R.luckies, cause: R.dead ? R.cause : '-' };
}
module.exports = { play, rng };
if (require.main === module) {
  const N = +process.argv[2] || 40, med = a => a.slice().sort((x, y) => x - y)[a.length >> 1], avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const row = (name, rs) => { const c = {}; rs.forEach(r => c[r.cause] = (c[r.cause] || 0) + 1); console.log(name.padEnd(24), 'ch', (avg(rs.map(r => r.ch)) + 1).toFixed(1), 'time', med(rs.map(r => r.t)).toFixed(0).padStart(4), 'score', String(med(rs.map(r => r.score))).padStart(6), 'coin', med(rs.map(r => r.coins)), 'win', (avg(rs.map(r => +r.won)) * 100).toFixed(0) + '%', 'tree', avg(rs.map(r => r.trees)).toFixed(1), 'fev', avg(rs.map(r => r.fevers)).toFixed(1), 'combo', med(rs.map(r => r.combo)), 'evo', avg(rs.map(r => r.evos)).toFixed(1), 'lucky', avg(rs.map(r => r.luckies)).toFixed(1), 'pick', avg(rs.map(r => r.picks)).toFixed(1), JSON.stringify(c)); };
  for (const d of ['easy', 'normal', 'hard']) for (const k of ['novice', 'normal', 'expert']) row(d + '/' + k, Array.from({ length: N }, (_, i) => play(k, { seed: i * 97 + 5, diff: d }, 900)));
  for (let c = 0; c < 4; c++) row('normal/normal/' + BR.CHARS[c].id, Array.from({ length: N }, (_, i) => play('normal', { seed: i * 31 + 9, char: c }, 900)));
  row('maxshop/normal', Array.from({ length: N }, (_, i) => play('normal', { seed: i * 31 + 9, shop: { power: 5, life: 2, magnet: 4, luck: 5 } }, 900)));
  row('endless/expert', Array.from({ length: Math.ceil(N / 4) }, (_, i) => play('expert', { seed: i * 13 + 1, endless: true }, 1500)));
}
