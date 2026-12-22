import { sanitize } from './catalog.js';

const VERSION = 2;
const LIMIT = 18;
const WRITE_INTERVAL = 3000;
const MAX_ARCHIVE_LENGTH = 500 * 1024;
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);

function collectionOf(items) {
  if (!Array.isArray(items) || items.some(item => !isRecord(item))) {
    throw new TypeError('Archive collection must contain design objects');
  }
  const seen = new Set();
  const collection = [];
  for (const item of items) {
    const clean = sanitize(item);
    const key = clean.id ? 'id:' + clean.id : 'design:' + JSON.stringify(clean);
    if (seen.has(key)) continue;
    seen.add(key);
    collection.push(clean);
    if (collection.length === LIMIT) break;
  }
  return collection;
}

function snapshotOf(value, updatedAt) {
  if (!isRecord(value) || !isRecord(value.design)) {
    throw new TypeError('Archive snapshot must contain a design');
  }
  return {
    version: VERSION,
    design: sanitize(value.design),
    collection: collectionOf(value.collection),
    updatedAt
  };
}

function copySnapshot(snapshot) {
  return snapshotOf(snapshot, snapshot.updatedAt);
}

function readResult(result) {
  if (!isRecord(result) || result.ok !== true || typeof result.exist !== 'boolean') {
    throw new TypeError('Archive load did not return a successful structured result');
  }
  if (!result.exist) return null;
  if (typeof result.archive !== 'string' || result.archive.length > MAX_ARCHIVE_LENGTH) {
    throw new TypeError('Archive text is missing or too large');
  }
  const data = JSON.parse(result.archive);
  if (!isRecord(data) || data.version !== VERSION ||
      !Number.isFinite(data.updatedAt) || data.updatedAt < 0) {
    throw new TypeError('Archive snapshot has an unsupported or invalid envelope');
  }
  return snapshotOf(data, Math.floor(data.updatedAt));
}

function sameContent(a, b) {
  return a && JSON.stringify(a.design) === JSON.stringify(b.design) &&
    JSON.stringify(a.collection) === JSON.stringify(b.collection);
}

/**
 * A host-independent queue. load/save are supplied by the real runtime adapter.
 * update accepts { design, collection }; persisted records always use version 2.
 * start/retry resolve to whether a usable archive read has completed.
 */
export function createArchive({
  load,
  save,
  onRestore = () => {},
  onStatus = () => {},
  now = Date.now,
  setTimer = (fn, delay) => setTimeout(fn, delay),
  clearTimer = handle => clearTimeout(handle)
} = {}) {
  for (const [name, fn] of Object.entries({ load, save, onRestore, onStatus, now, setTimer, clearTimer })) {
    if (typeof fn !== 'function') throw new TypeError('Archive dependency must be a function: ' + name);
  }

  let status = 'idle';
  let started = false;
  let destroyed = false;
  let writable = false;
  let latest = null;
  let dirty = false;
  let revision = 0;
  let pendingSince = null;
  let lastWriteStarted = -Infinity;
  let timer = null;
  let reading = null;
  let writing = null;

  const timestamp = () => {
    const value = now();
    if (!Number.isFinite(value)) throw new TypeError('Archive clock must return a finite timestamp');
    return Math.max(0, Math.floor(value));
  };

  function setStatus(next) {
    if (destroyed || next === status) return;
    status = next;
    try {
      onStatus(next);
    } catch (error) {
      console.warn('[archive] onStatus callback failed', error);
    }
  }

  function cancelTimer() {
    if (timer !== null) clearTimer(timer);
    timer = null;
  }

  function logFailure(operation, result) {
    console.warn('[archive] ' + operation + ' failed', {
      code: isRecord(result) ? result.code : undefined,
      logid: isRecord(result) ? result.logid : undefined
    });
  }

  function scheduleWrite() {
    if (destroyed || !started || !writable || !dirty || writing || timer !== null) return;
    const currentTime = timestamp();
    if (pendingSince === null) pendingSince = currentTime;
    const due = Math.max(pendingSince + WRITE_INTERVAL, lastWriteStarted + WRITE_INTERVAL);
    timer = setTimer(() => {
      timer = null;
      void writeSnapshot();
    }, Math.max(0, due - currentTime));
  }

  async function writeSnapshot() {
    if (destroyed || !writable || !dirty || writing || !latest) return;
    cancelTimer();
    const operation = { revision, snapshot: copySnapshot(latest) };
    writing = operation;
    lastWriteStarted = timestamp();
    pendingSince = null;
    let result;
    try {
      result = await save(JSON.stringify(operation.snapshot));
      if (destroyed || writing !== operation) return;
      if (!isRecord(result) || result.ok !== true) {
        throw new TypeError('Archive save did not return a successful structured result');
      }
      writing = null;
      if (revision === operation.revision) {
        dirty = false;
        pendingSince = null;
        setStatus('saved');
      } else {
        setStatus('pending');
        scheduleWrite();
      }
    } catch (error) {
      if (destroyed || writing !== operation) return;
      writing = null;
      // Keep the latest complete snapshot, including edits made during this write.
      if (pendingSince === null) pendingSince = lastWriteStarted;
      logFailure('write', result);
      setStatus('write-error');
      // Retry explicitly or on the next update; never loop against a failing host.
    }
  }

  async function readArchive(operation) {
    let result;
    try {
      result = await load();
      if (destroyed || reading !== operation) return false;
      const restored = readResult(result) || {
        version: VERSION,
        design: sanitize({}),
        collection: [],
        updatedAt: timestamp()
      };
      if (dirty && latest) {
        latest = snapshotOf({
          design: latest.design,
          collection: [...latest.collection, ...restored.collection]
        }, Math.max(latest.updatedAt, restored.updatedAt));
      } else {
        latest = restored;
      }
      // The callback receives a detached copy and may synchronously call update().
      onRestore(copySnapshot(latest));
      if (destroyed || reading !== operation) return false;
      writable = true;
      reading = null;
      setStatus(dirty ? 'pending' : 'ready');
      scheduleWrite();
      return true;
    } catch (error) {
      if (destroyed || reading !== operation) return false;
      reading = null;
      writable = false;
      cancelTimer();
      logFailure('read', result);
      setStatus('read-error');
      return false;
    }
  }

  function beginRead() {
    if (destroyed) return Promise.resolve(false);
    if (reading) return reading.promise;
    const operation = { promise: null };
    reading = operation;
    writable = false;
    // Defer the call so the promise exists before a dependency can re-enter.
    operation.promise = Promise.resolve().then(() => {
      if (destroyed || reading !== operation) return false;
      return readArchive(operation);
    });
    setStatus('loading');
    return operation.promise;
  }

  function start() {
    if (destroyed) return Promise.resolve(false);
    if (started) return reading ? reading.promise : Promise.resolve(writable);
    started = true;
    return beginRead();
  }

  function update(snapshot) {
    if (destroyed) return false;
    const next = snapshotOf(snapshot, timestamp());
    if (sameContent(latest, next)) {
      if (dirty && writable) {
        setStatus('pending');
        scheduleWrite();
      }
      return false;
    }
    latest = next;
    revision += 1;
    dirty = true;
    if (pendingSince === null) pendingSince = next.updatedAt;
    if (writable || (!reading && status !== 'read-error')) setStatus('pending');
    scheduleWrite();
    return true;
  }

  function retry() {
    if (destroyed) return Promise.resolve(false);
    if (!started) return start();
    if (reading) return reading.promise;
    if (!writable) return beginRead();
    if (dirty) {
      setStatus('pending');
      scheduleWrite();
    }
    return Promise.resolve(true);
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    cancelTimer();
    reading = null;
    writing = null;
    latest = null;
    dirty = false;
    status = 'destroyed';
  }

  return { start, update, retry, getStatus: () => status, destroy };
}
