/* 세계 랭킹 서버(Verse8 Agent8 GameServer 2.x). 한 사람이 게시판마다 한 줄만 갖는다.
   게시판: all(전체), week_YYYY-MM-DD(그 주 월요일, UTC), day_YYYY-MM-DD(오늘의 도전, UTC)
   점수는 기기에서 계산하므로, 서버는 출발 기록과 시간으로 불가능한 점수만 거른다. */
const RULE = { minTime: 5, base: 30000, perSec: 4500, maxTime: 7200, slack: 5, top: 50 };
const BAD = ['fuck', 'shit', 'nigg', 'cunt', 'bitch', '씨발', '시발', '병신', '개새', '지랄', '좆'];

class Server {
  _day(ms) { return new Date(ms).toISOString().slice(0, 10); }
  _week(ms) { const d = new Date(ms), back = (d.getUTCDay() + 6) % 7; return this._day(ms - back * 86400000); }
  _board(kind, ms) { if (kind === 'day') return 'day_' + this._day(ms); if (kind === 'week') return 'week_' + this._week(ms); return 'all'; }
  _name(v) {
    const s = String(v == null ? '' : v).replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim();
    const low = s.toLowerCase().replace(/[ _.\-]/g, '');
    return s && !BAD.some(b => low.includes(b)) ? s : 'Banana';
  }
  _pub(e) { return { nickname: e.nickname, score: e.score, char: e.char, ch: e.ch, me: e.account === $sender.account }; }
  async _mine(board) { const [e] = await $global.getCollectionItems(board, { filters: [{ field: 'account', operator: '==', value: $sender.account }], limit: 1 }); return e || null; }

  /* 출발 신고. 오늘의 도전 날짜는 서버 시계로 정한다 */
  async startRun(daily) {
    const now = Date.now(), run = { id: now.toString(36) + Math.random().toString(36).slice(2, 8), at: now, day: daily === true ? this._day(now) : '' };
    await $global.updateMyState({ run });
    return { id: run.id, day: this._day(now) };
  }

  async submitScore(r) {
    r = r && typeof r === 'object' ? r : {};
    const score = Math.floor(r.score), t = Number(r.t), now = Date.now();
    const { run } = await $global.getMyState(['run']);
    if (!run || run.id !== r.id) throw new Error('no run');
    if (!Number.isFinite(score) || !Number.isFinite(t) || score < 0 || t < RULE.minTime || t > RULE.maxTime) throw new Error('bad score');
    if (t > (now - run.at) / 1000 + RULE.slack || score > RULE.base + RULE.perSec * t) throw new Error('rejected');
    const item = { account: $sender.account, nickname: this._name(r.nickname), score, char: Math.min(3, Math.max(0, Math.floor(r.char) || 0)), ch: Math.min(999, Math.max(0, Math.floor(r.ch) || 0)), updatedAt: now };
    const boards = run.day ? { day: 'day_' + run.day } : { all: 'all', week: this._board('week', run.at) }, out = {};
    await $lock('score:' + $sender.account, async () => {
      for (const k in boards) { const best = await this._mine(boards[k]); if (!best || best.score < score) await $global.addCollectionItem(boards[k], item, { id: $sender.account }); }
    });
    for (const k in boards) out[k] = await this._standing(boards[k], score);
    return out;
  }
  /* 이번 점수의 자리와 바로 앞 사람 */
  async _standing(board, score) {
    const f = [{ field: 'score', operator: '>', value: score }];
    const higher = await $global.countCollectionItems(board, { filters: f }), [up] = higher ? await $global.getCollectionItems(board, { filters: f, orderBy: [{ field: 'score', direction: 'asc' }], limit: 1 }) : [];
    return { rank: higher + 1, above: up ? { nickname: up.nickname, score: up.score, me: up.account === $sender.account } : null };
  }
  async getBoard(kind) {
    const board = this._board(kind, Date.now()), top = await $global.getCollectionItems(board, { orderBy: [{ field: 'score', direction: 'desc' }], limit: RULE.top }), mine = await this._mine(board);
    return { top: top.map(e => this._pub(e)), total: await $global.countCollectionItems(board), mine: mine && Object.assign(this._pub(mine), { rank: (await this._standing(board, mine.score)).rank }) };
  }
  async rename(name) {
    const nickname = this._name(name), now = Date.now();
    await $lock('score:' + $sender.account, async () => { for (const b of ['all', this._board('week', now), this._board('day', now)]) { const e = await this._mine(b); if (e) await $global.addCollectionItem(b, { account: e.account, nickname, score: e.score, char: e.char, ch: e.ch, updatedAt: e.updatedAt }, { id: $sender.account }); } });
    return nickname;
  }
}
