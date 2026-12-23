export type ExportComment = { text: string; at: string; count: number; giftKey: string; source: string };
export type ExportDonor = { donorId?: string; donor: string; total: number; regularTotal?: number; missionTotal?: number; battleTotal?: number; manualBattle?: boolean; events: number; manual?: boolean; lastMessage?: string; comments?: ExportComment[] };
export type ExportBroadcast = { bjId: string; name: string; total: number; battleTotal?: number; unassignedMissionTotal?: number };
export type ExportRow = (string | number)[];
export function koreanTime(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(date);
}
export function exportTables(broadcasts: ExportBroadcast[], donors: Record<string, Record<string, ExportDonor>>, at: string) {
  const rankings: ExportRow[] = [['내보낸 시각(KST)','방송인','방송 아이디','순위','후원자','후원자 아이디','일반 별풍선','미션 정산','일반·도전 합계','후원 횟수','직접 입력','보관 코멘트 수','대결미션 선물','전체 합계(대결 포함)']];
  const comments: ExportRow[] = [['내보낸 시각(KST)','방송인','방송 아이디','후원자','후원자 아이디','코멘트 시각(KST)','관련 후원 개수(중복 합산 금지)','코멘트 종류','코멘트','후원 식별값']];
  const exportedAt = koreanTime(at);
  for (const b of broadcasts) {
    const ranked = Object.entries(donors[b.bjId] || {}).sort(([ak,a],[bk,c]) => (c.total+(c.battleTotal || 0))-(a.total+(a.battleTotal || 0)) || c.events-a.events || ak.localeCompare(bk));
    for (const [index,[,d]] of ranked.entries()) {
      const history = d.comments?.length ? d.comments : d.lastMessage ? [{ text:d.lastMessage, at:'', count:0, giftKey:'', source:'legacy' }] : [];
      rankings.push([exportedAt,b.name,b.bjId,index+1,d.donor,d.donorId || '',d.regularTotal ?? d.total-(d.missionTotal || 0),d.missionTotal || 0,d.total,d.events,(d.manual || d.manualBattle) ? '직접 입력' : '',history.length,d.battleTotal || 0,d.total+(d.battleTotal || 0)]);
      for (const c of history) comments.push([exportedAt,b.name,b.bjId,d.donor,d.donorId || '',c.at ? koreanTime(c.at) : '',c.source === 'legacy' ? '' : c.count,c.source === 'nearby-chat' ? '후원 전후 채팅 · 참고' : c.source === 'legacy' ? '기존 후원 문구 후보 · 시각/개수 미확인' : '후원 문구 후보 · 확인 필요',c.text,c.giftKey]);
    }
  }
  return { rankings, comments, exportedAt };
}
function safeCell(value: string | number) {
  if (typeof value === 'number') return String(value);
  const text = String(value).replace(/\u0000/g, '');
  return /^[\s\uFEFF]*[=+@-]/u.test(text) ? "'" + text : text;
}
export function toCsv(rows: ExportRow[]) {
  return '\uFEFF' + rows.map(row => row.map(value => '"' + safeCell(value).replace(/"/g, '""') + '"').join(',')).join('\r\n') + '\r\n';
}
export function toTsv(rows: ExportRow[]) {
  // Keep one physical line per row so clipboard paste preserves table columns.
  return rows.map(row => row.map(value => safeCell(value).replace(/\t/g, ' ⇥ ').replace(/\r\n|\r|\n/g, ' ↵ ')).join('\t')).join('\r\n');
}
export function toText(tables: ReturnType<typeof exportTables>, broadcasts: ExportBroadcast[]) {
  const lines = ['STARWAVE 후원순위 및 코멘트', `내보낸 시각: ${tables.exportedAt} (한국 시간)`, '코멘트는 현재 보관된 최근 내역(후원자별 최대 50개)입니다.', '전후 채팅은 실제 선물 코멘트와 다를 수 있으며, 코멘트의 관련 후원 개수를 다시 합산하지 마세요.', ''];
  for (const b of broadcasts) {
    lines.push(`[${b.name} / ${b.bjId}]`, `일반·도전 정산 합계: ${b.total.toLocaleString('ko-KR')}개`, `대결미션 선물: ${(b.battleTotal || 0).toLocaleString('ko-KR')}개 (최종 정산액 아님)`, `후원자 배분 미확인 미션: ${b.unassignedMissionTotal || 0}개`, '');
    const rankings = tables.rankings.slice(1).filter(r => r[2] === b.bjId);
    if (!rankings.length) lines.push('후원순위 없음');
    for (const r of rankings) {
      lines.push(`${r[3]}위 ${r[4]}${r[5] ? ` (@${r[5]})` : ''}${r[10] ? ' [직접 입력]' : ''}`, `일반 ${r[6]}개 / 도전미션 정산 ${r[7]}개 / 대결미션 ${r[12]}개 / 전체 합계 ${r[13]}개 / 일반·도전 ${r[9]}회`);
      const entries = tables.comments.slice(1).filter(c => c[2] === b.bjId && c[3] === r[4] && c[4] === r[5]);
      for (const c of entries) lines.push(`  [${c[5] || '시각 미확인'}] ${c[7]}${c[6] !== '' ? ` · 관련 후원 ${c[6]}개` : ''}`, ...String(c[8]).split(/\r\n|\r|\n/).map(line=>'    '+line));
      if (!entries.length) lines.push('  보관된 코멘트 없음');
      lines.push('');
    }
  }
  return '\uFEFF' + lines.join('\r\n');
}
