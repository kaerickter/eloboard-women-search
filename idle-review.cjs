'use strict';

// Align fallback reads on the single Render instance. Never schedule a wake-up:
// a read is still required before an expired entry is refreshed.
const windowMs = 6 * 60 * 60 * 1000;
const offset = 9 * 60 * 60 * 1000;
module.exports = function nextReview(now = Date.now(), uptime = process.uptime()) {
  const boundary = now + windowMs - ((now + offset) % windowMs);
  // Reconcile once after overlapping instances have drained on redeploy.
  return uptime < 120 ? Math.min(boundary, now + Math.ceil((120 - uptime) * 1000)) : boundary;
};
