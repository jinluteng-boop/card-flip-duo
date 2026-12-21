(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.CardFlipAudio = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function create(options) {
    options = options || {};
    const music = document.createElement('audio');
    music.id = 'game-music';
    music.hidden = true;
    music.loop = true;
    music.preload = 'auto';
    music.setAttribute('playsinline', '');
    music.setAttribute('aria-label', '游戏背景音乐');
    music.volume = typeof options.volume === 'number' ? Math.max(0, Math.min(1, options.volume)) : .21;
    if (options.musicSrc) music.src = options.musicSrc;
    (document.body || document.documentElement).appendChild(music);

    const effects = (options.effectSrcs || []).map(function (src) {
      const el = document.createElement('audio');
      el.preload = 'auto';
      el.src = src;
      el.volume = .42;
      el.setAttribute('playsinline', '');
      return el;
    });
    const effectTokens = effects.map(function () { return 0; });
    const primed = effects.map(function () { return false; });
    let wanted = false, muted = false, unlocked = false, destroyed = false;
    let suspendedUntilGesture = false, blocked = false, lastError = null;
    let serial = 0, pending = false;

    function eligible() {
      return !destroyed && wanted && unlocked && !muted && !document.hidden && !suspendedUntilGesture;
    }

    function updateState() {
      const state = destroyed ? 'destroyed' : muted ? 'muted' : !unlocked ? 'idle' :
        !wanted || document.hidden || suspendedUntilGesture ? 'paused' :
        blocked ? 'blocked' : pending ? 'starting' : music.paused ? 'paused' : 'playing';
      if (music.dataset.state !== state) music.dataset.state = state;
      if (music.dataset.requestedPlaying !== String(wanted)) music.dataset.requestedPlaying = String(wanted);
      if (music.dataset.muted !== String(muted)) music.dataset.muted = String(muted);
      return state;
    }

    function stopMusic() {
      serial += 1;
      pending = false;
      try { music.pause(); } catch (_) {}
      updateState();
    }

    function requestMusic() {
      if (!eligible()) { stopMusic(); return; }
      if (blocked) { updateState(); return; }
      if (pending || !music.paused) { updateState(); return; }
      const token = ++serial;
      pending = true;
      let promise;
      try {
        // This call stays synchronous when reached from unlock/setPlaying in a click.
        promise = music.play();
      } catch (error) {
        pending = false; blocked = true; lastError = error && error.name || 'PlaybackError';
        updateState(); return;
      }
      updateState();
      if (!promise || typeof promise.then !== 'function') {
        pending = false; blocked = false; updateState(); return;
      }
      promise.then(function () {
        if (token !== serial || !eligible()) {
          if (!eligible()) { try { music.pause(); } catch (_) {} }
          return;
        }
        pending = false; blocked = false; lastError = null; updateState();
      }, function (error) {
        if (token !== serial) return;
        pending = false;
        blocked = eligible() && (!error || error.name !== 'AbortError');
        lastError = blocked ? error && error.name || 'PlaybackError' : null;
        updateState();
      });
    }

    function primeEffects() {
      if (muted || destroyed || document.hidden || suspendedUntilGesture) return;
      effects.forEach(function (el, index) {
        if (primed[index]) return;
        primed[index] = true;
        const token = ++effectTokens[index];
        el.muted = true;
        let promise;
        try { promise = el.play(); } catch (_) { primed[index] = false; el.muted = muted; return; }
        function finish() {
          if (token !== effectTokens[index]) {
            if (!eligible()) { try { el.pause(); } catch (_) {} }
            return;
          }
          try { el.pause(); el.currentTime = 0; } catch (_) {}
          el.muted = muted;
        }
        if (promise && typeof promise.then === 'function') {
          promise.then(finish, function () { if (token === effectTokens[index]) { primed[index] = false; finish(); } });
        } else finish();
      });
    }

    function unlock() {
      if (destroyed || document.hidden) return;
      unlocked = true;
      suspendedUntilGesture = false;
      blocked = false;
      lastError = null;
      primeEffects();
      requestMusic();
    }

    function setPlaying(value) {
      if (destroyed) return;
      const next = Boolean(value);
      if (wanted === next) { updateState(); return; }
      wanted = next;
      if (wanted) requestMusic();
      else { stopMusic(); stopEffects(); }
    }

    function setMuted(value) {
      if (destroyed) return;
      const next = Boolean(value);
      if (muted === next) { updateState(); return; }
      muted = next;
      music.muted = muted;
      if (muted) { stopMusic(); stopEffects(); }
      else requestMusic();
      updateState();
    }

    function playEffect(index) {
      const el = effects[index];
      if (!el || !eligible()) return;
      const token = ++effectTokens[index];
      el.muted = false;
      el.volume = .42;
      try {
        el.currentTime = 0;
        const promise = el.play();
        if (promise && typeof promise.then === 'function') promise.then(function () {
          if (token !== effectTokens[index] && !eligible()) { try { el.pause(); } catch (_) {} }
        }, function () {});
      } catch (_) {}
    }

    function stopEffects() {
      effects.forEach(function (el, index) {
        effectTokens[index] += 1;
        try { el.pause(); el.currentTime = 0; } catch (_) {}
        el.muted = muted;
      });
    }

    function suspend() {
      suspendedUntilGesture = true;
      stopMusic(); stopEffects();
    }
    function visibilityChanged() { if (document.hidden) suspend(); }
    document.addEventListener('visibilitychange', visibilityChanged);
    window.addEventListener('blur', suspend);
    window.addEventListener('pagehide', suspend);

    function getState() {
      return {
        state: updateState(), playing: eligible() && !music.paused && !pending,
        paused: music.paused, blocked: blocked, muted: muted, unlocked: unlocked,
        requestedPlaying: wanted, suspendedUntilGesture: suspendedUntilGesture,
        currentTime: Number.isFinite(music.currentTime) ? music.currentTime : 0,
        volume: music.volume, error: lastError
      };
    }

    function destroy() {
      if (destroyed) return;
      destroyed = true; wanted = false;
      stopMusic(); stopEffects();
      document.removeEventListener('visibilitychange', visibilityChanged);
      window.removeEventListener('blur', suspend);
      window.removeEventListener('pagehide', suspend);
      music.removeAttribute('src');
      try { music.load(); } catch (_) {}
      if (music.parentNode) music.parentNode.removeChild(music);
    }

    updateState();
    return { unlock, setPlaying, setMuted, playEffect, stopEffects, destroy, getState };
  }

  return { create };
});
