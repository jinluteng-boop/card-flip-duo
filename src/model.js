(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CardFlipModel = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const PERIOD_MS = 1500;
  const STRIKE_MS = 1150;
  const GREEN_MIN = 0.47;
  const GREEN_MAX = 0.53;
  const NEAR_MIN = 0.25;
  const NEAR_MAX = 0.75;

  function cardCount(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) return 5;
    return Math.max(1, Math.min(20, Math.floor(value)));
  }

  function create(options) {
    options = options || {};
    const first = options.first === 1 ? 1 : 0;
    const supplied = Array.isArray(options.initialCards) ? options.initialCards : [];
    const initialCards = [cardCount(supplied[0]), cardCount(supplied[1])];
    return {
      phase: 'ready',
      actor: first,
      first,
      round: 1,
      turn: 1,
      practice: Boolean(options.practice),
      initialCards,
      cards: initialCards.slice(),
      totalCards: initialCards[0] + initialCards[1],
      attempts: [null, null],
      strikeAt: null,
      aimAt: null,
      lastActor: null,
      lastAttempt: null,
      lastTransfer: null,
      settledAt: null,
      winner: null,
      paused: false,
      pausedAt: null
    };
  }

  function begin(state, now) {
    if (state.phase !== 'ready' || state.paused) return false;
    state.phase = 'aiming';
    state.aimAt = now;
    return true;
  }

  function position(state, now) {
    if (state.phase !== 'aiming') {
      const attempt = state.lastAttempt;
      return attempt ? attempt.position : 0;
    }
    const clock = state.paused ? state.pausedAt : now;
    const elapsed = Math.max(0, clock - state.aimAt);
    const unit = (elapsed % PERIOD_MS) / (PERIOD_MS / 2);
    return unit <= 1 ? unit : 2 - unit;
  }

  function qualityFor(value) {
    if (value >= GREEN_MIN && value <= GREEN_MAX) return 'flip';
    if (value >= NEAR_MIN && value <= NEAR_MAX) return 'near';
    return 'miss';
  }

  function tick(state, now) {
    if (state.paused || state.phase !== 'striking' || now - state.strikeAt < STRIKE_MS) return state;
    const actor = state.actor;
    const opponent = 1 - actor;
    const attempt = state.lastAttempt;
    state.settledAt = now;
    state.aimAt = null;
    state.lastTransfer = null;
    if (state.practice) {
      state.phase = 'result';
      state.winner = attempt.success ? actor : null;
      return state;
    }
    if (attempt.success) {
      state.cards[actor] += 1;
      state.cards[opponent] -= 1;
      state.lastTransfer = { from: opponent, to: actor, amount: 1, at: now };
    }
    if (state.cards[opponent] === 0) {
      state.phase = 'result';
      state.winner = actor;
    } else {
      state.phase = 'handoff';
      state.actor = opponent;
      state.turn += 1;
      state.round = Math.ceil(state.turn / 2);
    }
    return state;
  }

  function strike(state, now) {
    tick(state, now);
    if (state.paused || state.phase !== 'aiming') return null;
    const value = position(state, now);
    const quality = qualityFor(value);
    const attempt = { position: value, success: quality === 'flip', quality, at: now };
    state.attempts[state.actor] = attempt;
    state.lastActor = state.actor;
    state.lastAttempt = attempt;
    state.lastTransfer = null;
    state.settledAt = null;
    state.strikeAt = now;
    state.phase = 'striking';
    return attempt;
  }

  function nextTurn(state, now) {
    if (state.phase !== 'handoff' || state.paused) return false;
    state.phase = 'aiming';
    state.aimAt = now;
    state.strikeAt = null;
    state.lastTransfer = null;
    state.settledAt = null;
    return true;
  }

  function nextRound(state, now) {
    if (state.phase !== 'result') return false;
    if (!state.practice) state.first = 1 - state.first;
    state.actor = state.first;
    state.round = 1;
    state.turn = 1;
    state.phase = 'ready';
    state.cards = state.initialCards.slice();
    state.attempts = [null, null];
    state.strikeAt = null;
    state.aimAt = null;
    state.lastActor = null;
    state.lastAttempt = null;
    state.lastTransfer = null;
    state.settledAt = null;
    state.winner = null;
    state.paused = false;
    state.pausedAt = null;
    return true;
  }

  function pause(state, now) {
    tick(state, now);
    if (state.paused || !['aiming', 'striking', 'handoff'].includes(state.phase)) return false;
    state.paused = true;
    state.pausedAt = now;
    return true;
  }

  function resume(state, now) {
    if (!state.paused) return false;
    const elapsed = Math.max(0, now - state.pausedAt);
    if (state.aimAt !== null) state.aimAt += elapsed;
    if (state.strikeAt !== null) state.strikeAt += elapsed;
    if (state.settledAt !== null) state.settledAt += elapsed;
    if (state.lastTransfer !== null) state.lastTransfer.at += elapsed;
    state.paused = false;
    state.pausedAt = null;
    return true;
  }

  return { create, begin, position, qualityFor, strike, tick, nextTurn, nextRound, pause, resume,
    PERIOD_MS, STRIKE_MS, GREEN_MIN, GREEN_MAX, NEAR_MIN, NEAR_MAX };
});
