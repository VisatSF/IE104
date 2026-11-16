export function createAsyncCache({ ttl = 60000, maxEntries = 32, now = Date.now, loadTimeoutMs = 0 } = {}) {
  const entries = new Map();
  const cache = async (key, load, { refresh = false } = {}) => {
    let entry = entries.get(key);
    // A refresh must never block readers while their snapshot is still fresh.
    if (entry && !refresh && entry.expires > now()) return entry.value;
    if (entry?.pending) return entry.pending;
    if (!entry) {
      if (entries.size >= maxEntries) entries.delete(entries.keys().next().value);
      entry = { expires: 0 };
      entries.set(key, entry);
    }
    let timer;
    const loading = Promise.resolve().then(load);
    // Race before updating the snapshot: a timed-out loader must not overwrite
    // a newer successful retry when it eventually finishes.
    const bounded = loadTimeoutMs > 0 ? Promise.race([loading, new Promise((_, reject) => {
      timer = setTimeout(() => {
        const error = new Error('Cache load timed out');
        error.code = 'CACHE_LOAD_TIMEOUT';
        reject(error);
      }, loadTimeoutMs);
    })]) : loading;
    entry.pending = bounded.then(value => {
      entry.value = value;
      entry.expires = now() + ttl;
      return value;
    }).catch(error => {
      if (entry.expires <= now() && entries.get(key) === entry) entries.delete(key);
      throw error;
    }).finally(() => { clearTimeout(timer); entry.pending = null; });
    return entry.pending;
  };

  cache.get = cache;
  cache.set = (key, value, customTtl) => {
    if (!entries.has(key) && entries.size >= maxEntries) entries.delete(entries.keys().next().value);
    entries.set(key, { value, expires: now() + (customTtl ?? ttl), pending: null });
  };
  cache.delete = key => entries.delete(key);
  cache.clear = () => entries.clear();
  cache.has = key => {
    const entry = entries.get(key);
    return Boolean(entry && entry.expires > now());
  };

  return cache;
}
