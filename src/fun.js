(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CardFlipFun = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const names = ['蓝方', '橙方'];
  function create() {
    return { attempts: [0, 0], flips: [0, 0], streaks: [0, 0], bestStreaks: [0, 0], history: [], last: null, settledAttempt: null };
  }
  function settle(fun, game) {
    const attempt = game.lastAttempt;
    if (!attempt || game.settledAt === null || game.phase === 'striking' || fun.settledAttempt === attempt) return null;
    const actor = game.lastActor;
    if (actor !== 0 && actor !== 1) return null;
    fun.settledAttempt = attempt;
    if (!game.practice) {
      fun.attempts[actor] += 1;
      fun.streaks[actor] = attempt.success ? fun.streaks[actor] + 1 : 0;
      if (attempt.success) fun.flips[actor] += 1;
      fun.bestStreaks[actor] = Math.max(fun.bestStreaks[actor], fun.streaks[actor]);
      fun.history.push({ actor, quality: attempt.quality });
      if (fun.history.length > 6) fun.history.shift();
    }
    let title, subtitle, tag;
    if (attempt.success) {
      const streak = fun.streaks[actor];
      title = !game.practice && streak > 1 ? '连翻 ' + streak + ' 次！' : '漂亮一拍！';
      subtitle = game.practice ? '找到感觉啦，准备一起玩' : names[actor] + '收下一张圆卡';
      tag = '翻面成功';
      if (!game.practice && game.cards[actor] - 1 < game.cards[1 - actor] + 1 && game.cards[actor] >= game.cards[1 - actor]) {
        tag = game.cards[actor] === game.cards[1 - actor] ? '追平啦' : '漂亮反超';
      }
      if (!game.practice && game.phase === 'result') {
        title = '本场拍卡王！'; subtitle = '把掌声送给两位小玩家'; tag = '击个掌吧';
      }
    } else if (attempt.quality === 'near') {
      title = ['就差一点点！', '圆卡晃了一下！', '差一丢丢就翻啦！'][game.turn % 3];
      subtitle = '再靠近绿色小窗口一点'; tag = '差点成功';
    } else {
      title = ['圆卡站得稳稳的', '再瞄准一点点！', '这一拍，蓄势待发'][game.turn % 3];
      subtitle = '盯住绿区，下一拍再来'; tag = '再试一拍';
    }
    fun.last = { at: game.settledAt, actor, quality: attempt.quality, title, subtitle, tag };
    return fun.last;
  }
  function shiftPause(fun, duration) {
    if (fun.last) fun.last.at += Math.max(0, duration);
  }
  return { create, settle, shiftPause };
});
