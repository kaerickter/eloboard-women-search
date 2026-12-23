import { randomUUID } from 'node:crypto';

export function dusanView(dusan = {}) {
  const levels = dusan.levels || {};
  const total = Object.values(levels).reduce((sum, entry) => {
    const level = Number(entry.level) || 0;
    return sum + level * (level + 1) / 2;
  }, 0);
  return { ...dusan, levels, total };
}

export function startDusan(state, durationMinutes, at = new Date().toISOString()) {
  if (!Number.isSafeInteger(durationMinutes) || durationMinutes < 1 || durationMinutes > 10080) throw new Error('두산 진행 시간은 1~10080분으로 입력해 주세요.');
  const current = state.dusan || {};
  if (current.active && Date.parse(at) < Date.parse(current.endsAt)) throw new Error('진행 중인 두산을 먼저 마감해 주세요.');
  const history = [...(current.history || [])];
  if (current.startedAt) history.push({ ...current, history: undefined });
  state.dusan = { id: randomUUID(), active: true, startedAt: at, endsAt: new Date(Date.parse(at) + durationMinutes * 60000).toISOString(), durationMinutes, levels: {}, events: [], adjustments: [], history };
  return state.dusan;
}

export function finishDusan(state, at = new Date().toISOString()) {
  if (!state.dusan?.startedAt || !state.dusan.active) return false;
  state.dusan.active = false;
  state.dusan.finishedAt = at;
  return true;
}

export function setDusanLevel(state, bjId, level, at = new Date().toISOString()) {
  if (!state.dusan?.startedAt) throw new Error('두산을 먼저 시작해 주세요.');
  if (!state.broadcasts.some(b => b.bjId === bjId) && !state.dusan.levels[bjId]) throw new Error('등록된 방송인을 선택해 주세요.');
  if (!Number.isSafeInteger(level) || level < 0 || level > 100000) throw new Error('단계는 0~100000 사이로 입력해 주세요.');
  const previous = state.dusan.levels[bjId]?.level || 0;
  const name = state.broadcasts.find(b => b.bjId === bjId)?.name || state.dusan.levels[bjId]?.name || bjId;
  state.dusan.adjustments.push({ bjId, before: previous, after: level, at });
  state.dusan.levels[bjId] = { level, name, at, manual: true };
  return true;
}

export function applyDusanGift(state, { bjId, count, key, donor, at }) {
  const dusan = state.dusan;
  if (!dusan?.active || !Number.isFinite(Date.parse(at)) || Date.parse(at) >= Date.parse(dusan.endsAt) || !state.broadcasts.some(b => b.bjId === bjId)) return false;
  const previous = dusan.levels[bjId]?.level || 0;
  if (!Number.isSafeInteger(count) || count !== previous + 1) return false;
  const name = state.broadcasts.find(b => b.bjId === bjId)?.name || bjId;
  dusan.levels[bjId] = { level: count, name, at, manual: false };
  dusan.events.push({ key, bjId, level: count, donor, at });
  return true;
}
