/* 세계 랭킹 연결. BR.VERSE(js/verse.js)가 있을 때만 서버에 붙는다. 실패해도 게임은 그대로 돌아간다. */
'use strict';
(function (g) {
  const BR = g.BR; let conn = null, run = null, seq = 0;
  const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
  const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load')); }; document.head.append(s); });
  async function connect() {
    if (!BR.VERSE) throw new Error('off');
    if (conn) return conn;
    const drop = () => { conn = null; };
    conn = (async () => {
      if (!g.Agent8) await script('js/vendor/gameserver.js');
      const s = new g.Agent8.GameServer({ verse: BR.VERSE });
      if (await limit(s.connect({ onDisconnect: drop, onError: drop }), 12000) === false) throw new Error('connect');
      return s;
    })();
    try { return await conn; } catch (e) { conn = null; throw e; }
  }
  const call = async (fn, args) => limit((await connect()).remoteFunction(fn, args || []), 12000);
  BR.rank = {
    get on() { return !!BR.VERSE; },
    utcDay: () => new Date().toISOString().slice(0, 10),
    start(daily) { const n = ++seq; run = null; if (!BR.VERSE) return; const p = call('startRun', [!!daily]).catch(() => null); run = { n, p }; },
    async submit(R, nickname) { const r = run, id = r && await r.p; if (!id) throw new Error('off'); return call('submitScore', [{ id: id.id, score: Math.floor(R.score), t: R.t, char: R.charI, ch: R.ch, nickname }]); },
    board: kind => call('getBoard', [kind]), rename: n => call('rename', [n])
  };
})(typeof window !== 'undefined' ? window : globalThis);
