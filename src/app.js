(function () {
  'use strict';
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const stage = document.getElementById('stage'), actions = document.getElementById('actions');
  const status = document.getElementById('status'), meter = document.getElementById('timing');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const audio = CardFlipAudio.create({
    musicSrc: 'assets/bgm.mp3',
    effectSrcs: ['assets/slap.mp3', 'assets/land.mp3', 'assets/success.mp3'],
    volume: 0.19
  });
  let setupCounts = [5, 5], screen = 'setup';
  let game = CardFlipModel.create({ initialCards: setupCounts });
  let fun = CardFlipFun.create();
  let height = 1280, hits = [], muted = false, pageFocused = document.hasFocus();
  let reducedMotion = motion.matches;
  let actionKey = '', statusKey = '', lastMeter = '', impactPlayed = false;
  const names = ['蓝方', '橙方'];

  function syncAudio() {
    audio.setPlaying(screen === 'play' && !game.paused && !document.hidden && pageFocused);
  }
  function settleFeedback() {
    const feedback = CardFlipFun.settle(fun, game);
    if (feedback && screen === 'play' && !game.paused && !document.hidden && pageFocused) {
      audio.playEffect(feedback.quality === 'flip' ? 2 : 1);
    }
  }
  function resize() {
    const viewport = window.visualViewport;
    const availableHeight = viewport ? viewport.height : innerHeight;
    const availableWidth = viewport ? viewport.width : innerWidth;
    const inset = availableWidth >= 900 ? 36 : 0;
    const padding = getComputedStyle(document.body);
    const safeY = (parseFloat(padding.paddingTop) || 0) + (parseFloat(padding.paddingBottom) || 0);
    const safeX = (parseFloat(padding.paddingLeft) || 0) + (parseFloat(padding.paddingRight) || 0);
    const h = Math.max(320, availableHeight - inset - safeY);
    const w = Math.min(availableWidth - safeX, h * 720 / 1160, 820);
    const dpr = Math.min(devicePixelRatio || 1, 2), scale = w / 720;
    stage.style.width = w + 'px'; stage.style.height = h + 'px'; height = h / scale;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0); actionKey = '';
  }
  function canReturn() { return !game.practice && ['aiming', 'striking', 'handoff'].includes(game.phase); }
  function resetView() { actionKey = ''; statusKey = ''; lastMeter = ''; }
  function resumeGame(now) {
    const duration = game.paused ? now - game.pausedAt : 0;
    if (CardFlipModel.resume(game, now)) CardFlipFun.shiftPause(fun, duration);
  }
  function newGame(practice) {
    settleFeedback(); audio.stopEffects();
    game = CardFlipModel.create({ practice, initialCards: setupCounts }); fun = CardFlipFun.create();
    screen = 'play'; CardFlipModel.begin(game, performance.now()); impactPlayed = false; resetView();
  }
  function enterSetup(now) {
    CardFlipModel.pause(game, now); settleFeedback(); audio.stopEffects(); screen = 'setup'; resetView();
  }
  function strike(now) {
    if (screen !== 'play') return;
    if (CardFlipModel.strike(game, now)) { impactPlayed = false; actionKey = ''; }
    settleFeedback();
  }
  function act(id) {
    const now = performance.now();
    pageFocused = document.hasFocus();
    settleFeedback();
    const count = /^count-([01])-(minus|plus)$/.exec(id);
    const preset = /^preset-(3|5|10)$/.exec(id);
    if (count && screen === 'setup') {
      const side = Number(count[1]);
      setupCounts[side] = Math.max(1, Math.min(20, setupCounts[side] + (count[2] === 'plus' ? 1 : -1)));
      resetView(); return;
    }
    if (preset && screen === 'setup') { setupCounts = [Number(preset[1]), Number(preset[1])]; resetView(); return; }
    if (id === 'sound') {
      muted = !muted; audio.setMuted(muted);
      if (!muted) audio.unlock();
      resetView(); syncAudio(); return;
    }
    if (id === 'strike') strike(now);
    else if (id === 'start') newGame(false);
    else if (id === 'practice') newGame(true);
    else if (id === 'home' || id === 'duel') enterSetup(now);
    else if (id === 'return') { screen = 'play'; resumeGame(now); resetView(); }
    else if (id === 'next') { CardFlipModel.nextTurn(game, now); resetView(); }
    else if (id === 'begin') { CardFlipModel.begin(game, now); resetView(); }
    else if (id === 'again') {
      if (CardFlipModel.nextRound(game, now)) {
        fun = CardFlipFun.create(); CardFlipModel.begin(game, now); impactPlayed = false; audio.stopEffects(); resetView();
      }
    }
    else if (id === 'pause') { CardFlipModel.pause(game, now); settleFeedback(); audio.stopEffects(); resetView(); }
    else if (id === 'resume') { resumeGame(now); resetView(); }
    if (['start', 'practice', 'return', 'next', 'begin', 'again', 'resume', 'strike'].includes(id)) audio.unlock();
    settleFeedback(); syncAudio();
  }
  function syncButtons(list) {
    const key = list.map(b => [b.id, b.label, b.x, b.y, b.w, b.h].join(':')).join('|');
    if (key === actionKey) return;
    actionKey = key;
    const activeAction = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.action;
    actions.replaceChildren();
    for (const b of list) {
      const el = document.createElement('button'); el.type = 'button'; el.className = 'action';
      el.setAttribute('aria-label', b.id === 'strike' ? '拍卡' : b.id === 'sound' ? (muted ? '打开音乐和音效' : '关闭音乐和音效') : b.label);
      el.dataset.action = b.id;
      if (b.id === 'sound') el.setAttribute('aria-pressed', String(!muted));
      el.style.left = b.x / 720 * 100 + '%'; el.style.top = b.y / height * 100 + '%';
      el.style.width = b.w / 720 * 100 + '%'; el.style.height = b.h / height * 100 + '%';
      el.addEventListener('pointerdown', e => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault(); e.stopPropagation(); act(b.id);
      });
      el.addEventListener('click', e => { if (e.detail === 0) act(b.id); });
      actions.append(el);
      if (activeAction === b.id) el.focus({ preventScroll: true });
    }
  }
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault(); const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width * 720, y = (e.clientY - r.top) / r.height * height;
    for (let i = hits.length - 1; i >= 0; i--) {
      const b = hits[i];
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) { act(b.id); break; }
    }
  });
  document.addEventListener('keydown', e => {
    if (e.repeat || screen !== 'play') return;
    if (e.code === 'Space' && game.phase === 'aiming' && !game.paused && document.activeElement.tagName !== 'BUTTON') {
      e.preventDefault(); act('strike');
    } else if (e.key === 'Escape') { e.preventDefault(); act(game.paused ? 'resume' : 'pause'); }
  });
  function suspend() {
    if (screen === 'play') {
      CardFlipModel.pause(game, performance.now()); settleFeedback(); audio.stopEffects(); resetView();
    }
    syncAudio();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pageFocused = false; suspend(); }
    else { pageFocused = document.hasFocus(); syncAudio(); }
  });
  window.addEventListener('blur', () => { pageFocused = false; suspend(); });
  window.addEventListener('focus', () => { pageFocused = true; syncAudio(); });
  if (motion.addEventListener) motion.addEventListener('change', e => { reducedMotion = e.matches; });
  function announce() {
    const key = [screen, setupCounts.join(','), game.practice, game.phase, game.actor, game.turn,
      game.cards.join(','), game.paused, game.winner, game.lastAttempt && game.lastAttempt.quality, fun.last && fun.last.at].join('|');
    if (key === statusKey) return; statusKey = key;
    let s = '双人拍圆卡。';
    if (screen === 'setup') {
      status.textContent = s + '开局卡数：蓝方' + setupCounts[0] + '张，橙方' + setupCounts[1] + '张。每人可选1至20张，赢来的卡可以超过20张。翻面赢对方1张，没翻也换人。谁先没卡谁输。'; return;
    }
    if (game.practice) s += '练习一拍。';
    else {
      s += '蓝方' + game.cards[0] + '张，橙方' + game.cards[1] + '张。第' + game.turn + '拍。';
      if (game.phase !== 'result') s += '轮到' + names[game.actor] + '。';
    }
    if (game.phase === 'aiming' && !game.paused) s += '指针进入绿色区域时，轻点拍卡。';
    if (game.phase === 'striking') s += '卡片正在翻动。';
    if (game.phase === 'handoff') {
      s += game.lastAttempt.success ? names[game.lastActor] + '翻面成功，赢得1张。' : '这次没翻，卡数不变。';
      if (fun.last) s += fun.last.title + '。';
      s += '请下一位准备好再开始。';
    }
    if (game.phase === 'result') s += game.practice ? (game.winner !== null ? '翻面成功！' : '这次没翻，再试一下。') : names[game.winner] + '获胜，拿到全部' + game.totalCards + '张卡。';
    if (game.paused) s += '已暂停。'; status.textContent = s;
  }
  function frame(now) {
    if (screen === 'play') {
      if (game.phase === 'striking' && !game.paused && !impactPlayed && now - game.strikeAt >= 155) {
        if (!document.hidden && pageFocused) audio.playEffect(0);
        impactPlayed = true;
      }
      CardFlipModel.tick(game, now); settleFeedback();
    }
    syncAudio();
    const view = { game, fun, now, muted, setupCounts, canReturn: canReturn(), reducedMotion };
    const result = screen === 'setup' ? CardFlipUI.renderSetup(ctx, view, height) : (game.practice ? CardFeedScene : CardDetailScene).render(ctx, view, height);
    hits = result.hits; syncButtons(hits);
    const value = String(Math.round(result.position * 100)), zone = screen === 'setup' ? 'inactive' : result.quality;
    if (value + zone !== lastMeter) {
      meter.setAttribute('aria-valuenow', value); meter.setAttribute('aria-hidden', screen === 'setup' ? 'true' : 'false');
      meter.setAttribute('aria-valuetext', zone === 'flip' ? '绿色区域，可以拍翻' : zone === 'near' ? '接近绿色区域' : '还没到绿色区域');
      meter.dataset.zone = zone; lastMeter = value + zone;
    }
    announce(); requestAnimationFrame(frame);
  }
  window.addEventListener('resize', resize);
  if (window.visualViewport) visualViewport.addEventListener('resize', resize);
  resize(); document.fonts.ready.then(() => { actionKey = ''; }); requestAnimationFrame(frame);
})();
