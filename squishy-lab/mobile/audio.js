/** Host-independent audio. All sources are packaged MP3 files. */
export function createAudio({ makeAudio, base = '', enabled = true } = {}) {
  if (typeof makeAudio !== 'function') throw new Error('createAudio requires makeAudio(src)');
  const prefix = base && !base.endsWith('/') ? base + '/' : base;
  function make(source, volume, loop) {
    const audio = makeAudio(prefix + 'assets/' + source);
    if (!audio || typeof audio.play !== 'function' || typeof audio.pause !== 'function') {
      throw new Error('makeAudio must return an audio object with play() and pause()');
    }
    audio.loop = loop;
    audio.volume = volume;
    return audio;
  }
  const music = make('bgm.mp3', .10, true);
  const makePool = (source, volume) => Array.from({ length: 3 }, () => ({
    audio: make(source, volume, false), volume, serial: 0, primed: false
  }));
  const voices = makePool('plop.mp3', .25);
  const crackVoices = makePool('crack.mp3', .28);
  const allVoices = [...voices, ...crackVoices];
  let isEnabled = !!enabled, unlocked = false, suspended = false, destroyed = false;
  let musicSerial = 0, musicPending = false, musicPlaying = false, nextVoice = 0, nextCrackVoice = 0;
  let lastPlaybackError = null;

  function eligible() { return !destroyed && isEnabled && unlocked && !suspended; }
  function record(error) { lastPlaybackError = error && (error.name || error.message) || 'PlaybackError'; }
  function pauseAudio(audio) { try { audio.pause(); } catch (error) { record(error); } }
  function rewind(audio) {
    try {
      if (typeof audio.seek === 'function') audio.seek(0);
      else audio.currentTime = 0;
    } catch (error) { record(error); }
  }
  function stopMusic() {
    musicSerial++; musicPending = false; musicPlaying = false;
    pauseAudio(music);
  }
  function stopVoices() {
    for (const voice of allVoices) {
      voice.serial++; pauseAudio(voice.audio); rewind(voice.audio); voice.audio.volume = voice.volume;
    }
  }
  function requestMusic() {
    if (!eligible() || musicPending || musicPlaying) return;
    const token = ++musicSerial;
    musicPending = true;
    let result;
    try { result = music.play(); }
    catch (error) { musicPending = false; record(error); return; }
    if (!result || typeof result.then !== 'function') {
      musicPending = false; musicPlaying = eligible();
      if (!eligible()) pauseAudio(music);
      return;
    }
    result.then(() => {
      if (token !== musicSerial) { if (!eligible()) pauseAudio(music); return; }
      musicPending = false;
      if (!eligible()) { musicPlaying = false; pauseAudio(music); return; }
      musicPlaying = true; lastPlaybackError = null;
    }, error => {
      if (token !== musicSerial) return;
      musicPending = false; musicPlaying = false; record(error);
    });
  }
  function primeVoices() {
    if (!eligible()) return;
    for (const voice of allVoices) {
      if (voice.primed) continue;
      voice.primed = true;
      const token = ++voice.serial;
      voice.audio.volume = 0;
      let result;
      try { result = voice.audio.play(); }
      catch (error) { voice.primed = false; voice.audio.volume = voice.volume; record(error); continue; }
      const finish = () => {
        if (token !== voice.serial) { if (!eligible()) pauseAudio(voice.audio); return; }
        pauseAudio(voice.audio); rewind(voice.audio); voice.audio.volume = voice.volume;
      };
      if (result && typeof result.then === 'function') {
        result.then(finish, error => {
          if (token !== voice.serial) return;
          voice.primed = false; record(error); finish();
        });
      } else finish();
    }
  }
  function unlock() {
    if (destroyed) return;
    unlocked = true;
    // Prime both fixed SFX pools inside the host's original user gesture.
    primeVoices(); requestMusic();
  }
  function playVoice(voice, volume) {
    const token = ++voice.serial;
    pauseAudio(voice.audio); rewind(voice.audio); voice.audio.volume = volume;
    let result;
    try { result = voice.audio.play(); }
    catch (error) { record(error); return; }
    if (result && typeof result.then === 'function') {
      result.then(() => {
        if (!eligible()) pauseAudio(voice.audio);
      }, error => { if (token === voice.serial) record(error); });
    }
  }
  function squeeze(_strength) {
    if (!eligible()) return;
    const voice = voices[nextVoice]; nextVoice = (nextVoice + 1) % voices.length;
    playVoice(voice, voice.volume);
  }
  function crack(strength = 1) {
    if (!eligible()) return;
    const amount = Number.isFinite(strength) ? Math.max(0, Math.min(1, strength)) : 1;
    if (amount === 0) return;
    const voice = crackVoices[nextCrackVoice];
    nextCrackVoice = (nextCrackVoice + 1) % crackVoices.length;
    playVoice(voice, voice.volume * amount);
  }
  function pause() {
    if (destroyed) return;
    suspended = true; stopMusic(); stopVoices();
  }
  function resume() {
    if (destroyed) return;
    suspended = false; requestMusic();
  }
  function setEnabled(value) {
    if (destroyed) return;
    const next = !!value;
    if (next === isEnabled) return;
    isEnabled = next;
    if (isEnabled) requestMusic();
    else { stopMusic(); stopVoices(); }
  }
  function destroy() {
    if (destroyed) return;
    destroyed = true; stopMusic(); stopVoices();
    for (const audio of [music, ...allVoices.map(voice => voice.audio)]) {
      if (typeof audio.destroy === 'function') {
        try { audio.destroy(); } catch (error) { record(error); }
      }
    }
  }
  return { unlock, squeeze, crack, pause, resume, setEnabled, destroy };
}
