/* 세계 랭킹과 진행 저장 서버(Verse8 Agent8 GameServer 2.x). 한 사람이 게시판마다 한 줄, 저장은 하나만 갖는다.
   게시판: easy, normal, hard, endless(무한 모드 = 전 세계 대결)
   점수는 기기에서 계산하므로, 서버는 출발 기록과 시간으로 불가능한 점수만 거른다.
   perSec: 공방을 끝까지 올린 봇이 무한 모드에서 낸 초당 점수(약 5,800)보다 넉넉하게 잡은 값. tools/test.js가 잰다 */
const BOARDS = ['easy', 'normal', 'hard', 'endless'];
const RULE = { minTime: 5, base: 30000, perSec: 8000, maxTime: 7200, slack: 5, top: 50 };
const SAVE_MAX = 24000;   // 저장 한 벌의 글자 수 상한(보통 3천 안팎)
const BAD = ['fuck', 'shit', 'nigg', 'cunt', 'bitch', '씨발', '시발', '병신', '개새', '지랄', '좆'];

class Server {
  _board(kind) { if (!BOARDS.includes(kind)) throw new Error('bad board'); return 'rank_' + kind; }
  _name(v) {
    const s = String(v == null ? '' : v).replace(/[^\p{L}\p{N} _.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim();
    const low = s.toLowerCase().replace(/[ _.\-]/g, '');
    return s && !BAD.some(b => low.includes(b)) ? s : 'Banana';
  }
  _pub(e) { return { nickname: e.nickname, score: e.score, char: e.char, ch: e.ch, me: e.account === $sender.account }; }
  async _mine(board) { const [e] = await $global.getCollectionItems(board, { filters: [{ field: 'account', operator: '==', value: $sender.account }], limit: 1 }); return e || null; }

  /* 진행 저장. rev(저장 번호)가 맞을 때만 덮어써서, 다른 기기의 기록을 모르고 지우는 일이 없다 */
  async loadSave() {
    const s = await $global.getMyState(['save', 'saveRev', 'saveBy']);
    return { id: $sender.account, guest: $sender.isGuest === true, rev: s.saveRev || 0, by: s.saveBy || '', save: s.save || null };
  }
  async putSave(save, rev, by) {
    let o = null; if (typeof save === 'string' && save.length <= SAVE_MAX) try { o = JSON.parse(save); } catch (e) { /* 아래에서 거절 */ }
    if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('bad save');
    return $lock('save:' + $sender.account, async () => {
      const now = await this.loadSave(); if (now.rev !== rev) return Object.assign(now, { conflict: true });
      await $global.updateMyState({ save, saveRev: rev + 1, saveBy: String(by || '').slice(0, 24) }); return { rev: rev + 1 };
    });
  }

  /* 출발 신고 */
  async startRun(kind) {
    this._board(kind); const now = Date.now(), run = { id: now.toString(36) + Math.random().toString(36).slice(2, 8), at: now, kind };
    await $global.updateMyState({ run }); return { id: run.id };
  }

  async submitScore(r) {
    r = r && typeof r === 'object' ? r : {};
    const score = Math.floor(r.score), t = Number(r.t), now = Date.now();
    const { run } = await $global.getMyState(['run']);
    if (!run || run.id !== r.id) throw new Error('no run');
    if (!Number.isFinite(score) || !Number.isFinite(t) || score < 0 || t < RULE.minTime || t > RULE.maxTime) throw new Error('bad score');
    if (t > (now - run.at) / 1000 + RULE.slack || score > RULE.base + RULE.perSec * t) throw new Error('rejected');
    const item = { account: $sender.account, nickname: this._name(r.nickname), score, char: Math.min(3, Math.max(0, Math.floor(r.char) || 0)), ch: Math.min(999, Math.max(0, Math.floor(r.ch) || 0)), updatedAt: now };
    const board = this._board(run.kind);
    await $lock('score:' + $sender.account, async () => { const best = await this._mine(board); if (!best || best.score < score) await $global.addCollectionItem(board, item, { id: $sender.account }); });
    return Object.assign({ kind: run.kind }, await this._standing(board, score));
  }
  /* 이번 점수의 자리와 바로 앞 사람 */
  async _standing(board, score) {
    const f = [{ field: 'score', operator: '>', value: score }];
    const higher = await $global.countCollectionItems(board, { filters: f }), [up] = higher ? await $global.getCollectionItems(board, { filters: f, orderBy: [{ field: 'score', direction: 'asc' }], limit: 1 }) : [];
    return { rank: higher + 1, above: up ? { nickname: up.nickname, score: up.score, me: up.account === $sender.account } : null };
  }
  async getBoard(kind) {
    const board = this._board(kind), [top, total, mine] = await Promise.all([$global.getCollectionItems(board, { orderBy: [{ field: 'score', direction: 'desc' }], limit: RULE.top }), $global.countCollectionItems(board), this._mine(board)]);
    const out = { top: top.map(e => this._pub(e)), total, mine: null, near: [] }; if (!mine) return out;
    out.mine = Object.assign(this._pub(mine), await this._standing(board, mine.score)); if (!top.some(e => e.account === mine.account)) out.near = await this._near(board, mine, out.mine.rank); return out;
  }
  /* 순위표 밖에 있는 사람에게 보여 줄 내 앞뒤 두 명씩 */
  async _near(board, me, rank) {
    const get = (operator, direction) => $global.getCollectionItems(board, { filters: [{ field: 'score', operator, value: me.score }], orderBy: [{ field: 'score', direction }], limit: 2 });
    const [up, down, upTo] = await Promise.all([get('>', 'asc'), get('<', 'desc'), $global.countCollectionItems(board, { filters: [{ field: 'score', operator: '>=', value: me.score }] })]);
    return [...up.reverse().map((e, i) => Object.assign(this._pub(e), { rank: rank - up.length + i })), Object.assign(this._pub(me), { rank }), ...down.map((e, i) => Object.assign(this._pub(e), { rank: upTo + 1 + i }))];
  }
  async rename(name) {
    const nickname = this._name(name);
    await $lock('score:' + $sender.account, async () => { for (const b of BOARDS.map(k => this._board(k))) { const e = await this._mine(b); if (e) await $global.addCollectionItem(b, { account: e.account, nickname, score: e.score, char: e.char, ch: e.ch, updatedAt: e.updatedAt }, { id: $sender.account }); } });
    return nickname;
  }
}
