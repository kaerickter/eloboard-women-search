import {createHash} from 'node:crypto';
export function publicState(state) {
  const dusan = state.dusan || {};
  return {
    online: true, collecting: Boolean(state.collecting),
    broadcasts: (state.broadcasts || []).map(b => ({ bjId: b.bjId, name: b.name, profile: /^https:\/\/profile\.img\.sooplive\.com\//.test(b.profile || '') ? b.profile : '', total: b.total, battleTotal: b.battleTotal || 0, events: b.events, status: b.status })),
    donors: Object.fromEntries((state.broadcasts || []).map(b => [b.bjId, Object.values(state.donors?.[b.bjId] || {}).map(d => ({ donor: d.donor, total: d.total, battleTotal: d.battleTotal || 0, events: d.events, manual: Boolean(d.manual) }))])),
    gifts: (state.gifts || []).slice(0, 1000).map(g => ({ key: createHash('sha256').update(String(g.key)).digest('hex'), bjId: g.bjId, broadcastName: g.broadcastName, donor: g.donor, count: g.count, at: g.at, manual: Boolean(g.manual) })),
    battleGifts: Object.values(state.battleGifts || {}).slice(-1000).map(g => ({ key: createHash('sha256').update(String(g.key)).digest('hex'), bjId: g.bjId, donor: g.donor, count: g.count, at: g.at, manual: Boolean(g.manual) })),
    dusan: { id: dusan.id || '', active: Boolean(dusan.active), startedAt: dusan.startedAt || '', endsAt: dusan.endsAt || '', total: Number(dusan.total) || 0, levels: Object.fromEntries(Object.entries(dusan.levels || {}).map(([bjId, entry]) => [bjId, { level: Number(entry.level) || 0, name: String(entry.name || bjId), manual: Boolean(entry.manual) }])) },
  };
}
