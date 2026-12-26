"use strict";

// One entry per shared board, never per viewer. No caching before DB startup,
// during a rolling deploy, or across pool changes. Writes still go to the DB.
// All four boards are written through write() in one serving process.
// Keep the last successful read until a write, pool change or restart.
function sharedStateCache(uptime = process.uptime) {
  let entry;
  return {
    read(pool, load) {
      if (!pool || uptime() < 120) return load();
      if (entry && entry.pool === pool) return entry.promise;
      const pending = { pool };
      pending.promise = Promise.resolve().then(load).catch(error => {
        if (entry === pending) entry = null;
        throw error;
      });
      entry = pending;
      return pending.promise;
    },
    async write(save) {
      // Discard even on conflict/ambiguous commit; an old read must not repopulate the cache.
      try { return await save(); }
      finally { entry = null; }
    }
  };
}
module.exports = sharedStateCache;
