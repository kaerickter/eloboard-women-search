"use strict";
const nextReview = require("./idle-review.cjs");

// One entry per shared board, never per viewer. No caching before DB startup,
// during a rolling deploy, or across pool changes. Writes still go to the DB.
function sharedStateCache(now = Date.now, uptime = process.uptime) {
  let entry;
  return {
    read(pool, load) {
      if (!pool || uptime() < 90) return load();
      if (entry && entry.pool === pool && now() < entry.expires) return entry.promise;
      const pending = { pool, expires: nextReview(now(), uptime()) };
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
