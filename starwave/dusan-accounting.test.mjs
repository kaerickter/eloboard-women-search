import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyDusanGift, dusanView, finishDusan, setDusanLevel, startDusan } from './dusan-accounting.mjs';

test('두산은 방송인별 1, 2, 3 순서만 단계로 인정하고 총합은 등차 합계다', () => {
  const state = { broadcasts: [{ bjId: 'a', name: '가' }, { bjId: 'b', name: '나' }] };
  startDusan(state, 60, '2026-11-07T10:00:00.000Z');
  const gift = (bjId, count, minute) => applyDusanGift(state, { bjId, count, key: `${bjId}:${count}:${minute}`, donor: '후원자', at: `2026-11-07T10:${String(minute).padStart(2, '0')}:00.000Z` });
  assert.equal(gift('a', 2, 1), false);
  assert.equal(gift('a', 1, 2), true);
  assert.equal(gift('a', 1, 3), false);
  assert.equal(gift('b', 1, 4), true);
  assert.equal(gift('a', 2, 5), true);
  assert.equal(gift('a', 3, 6), true);
  assert.equal(dusanView(state.dusan).total, 7);
  assert.equal(state.dusan.levels.a.level, 3);
  assert.equal(state.dusan.levels.b.level, 1);
  assert.equal(state.dusan.events.length, 4);
  assert.equal(applyDusanGift(state, { bjId: 'a', count: 4, key: 'late', donor: '후원자', at: '2026-11-07T11:00:00.000Z' }), false);
  assert.equal(finishDusan(state), true);
  assert.equal(gift('a', 4, 7), false);
  startDusan(state, 30, '2026-11-07T12:00:00.000Z');
  assert.equal(state.dusan.history[0].levels.a.level, 3);
  assert.equal(dusanView(state.dusan).total, 0);
  setDusanLevel(state, 'a', 416, '2026-11-07T12:01:00.000Z');
  assert.equal(dusanView(state.dusan).total, 416 * 417 / 2);
  assert.equal(applyDusanGift(state, { bjId: 'a', count: 417, key: 'next', donor: '후원자', at: '2026-11-07T12:02:00.000Z' }), true);
});
