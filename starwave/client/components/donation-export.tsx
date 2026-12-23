'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { exportTables, toCsv, toTsv, toText, type ExportBroadcast, type ExportDonor } from '@/lib/donation-export';

export function DonationExport({ broadcasts, donors, selectedBjId }: { broadcasts: ExportBroadcast[]; donors: Record<string,Record<string,ExportDonor>>; selectedBjId: string | null }) {
  const [scope,setScope] = useState('selected');
  const [table,setTable] = useState<'rankings'|'comments'>('rankings');
  const [notice,setNotice] = useState('');
  const [fallback,setFallback] = useState('');
  const chosen = selectedBjId && scope === 'selected' ? broadcasts.filter(b=>b.bjId === selectedBjId) : broadcasts;
  const records = chosen.reduce((n,b)=>n+Object.keys(donors[b.bjId] || {}).length,0);
  function download(content: string, filename: string, type: string) {
    const url=URL.createObjectURL(new Blob([content],{type}));
    const a=document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  async function run(format: 'copy'|'csv'|'txt') {
    setFallback('');
    // Capture a single click-time snapshot before any asynchronous clipboard work.
    const captured=structuredClone({broadcasts:chosen,donors});
    const at=new Date().toISOString();
    const tables=exportTables(captured.broadcasts,captured.donors,at);
    const rows=tables[table];
    const target=captured.broadcasts.length === 1 ? captured.broadcasts[0].name : '전체방송';
    const name=`STARWAVE_${target}_${tables.exportedAt.replace(/[: ]/g,'-')}`.replace(/[<>:"/\\|?*\x00-\x1F]/g,'_');
    try {
      if(format === 'copy') {
        const text=toTsv(rows);
        try { await navigator.clipboard.writeText(text); setNotice(`${rows.length-1}행 복사 완료. 구글시트의 A1 셀을 선택하고 Ctrl+V를 누르세요.`); }
        catch { setFallback(text); setNotice('자동 복사가 차단되었습니다. 아래 표를 선택해 Ctrl+C로 복사하세요.'); }
      } else if(format === 'csv') { download(toCsv(rows),`${name}_${table==='rankings'?'후원순위':'코멘트'}.csv`,'text/csv;charset=utf-8'); setNotice('CSV 다운로드를 요청했습니다. 구글시트에서 파일 → 가져오기로 열 수 있습니다.'); }
      else { download(toText(tables,captured.broadcasts),`${name}_후원순위와코멘트.txt`,'text/plain;charset=utf-8'); setNotice('후원순위와 코멘트를 함께 담은 메모장용 파일 다운로드를 요청했습니다.'); }
    } catch { setNotice('내보내기에 실패했습니다. 다시 시도해 주세요.'); }
  }
  return <section className="mb-5 rounded-2xl border bg-card p-4">
    <h3 className="font-extrabold">후원순위·코멘트 내보내기</h3>
    <div className="mt-3 flex flex-wrap items-end gap-3">
      <label className="grid gap-1 text-sm">대상 방송<select value={selectedBjId ? scope : 'all'} onChange={e=>{setScope(e.target.value);setFallback('');setNotice('');}} className="rounded-lg border bg-background px-3 py-2">{selectedBjId && <option value="selected">선택한 방송</option>}<option value="all">전체 방송</option></select></label>
      <label className="grid gap-1 text-sm">표 내용<select value={table} onChange={e=>{setTable(e.target.value as 'rankings'|'comments');setFallback('');setNotice('');}} className="rounded-lg border bg-background px-3 py-2"><option value="rankings">개인 후원순위</option><option value="comments">코멘트 내역</option></select></label>
      <Button disabled={!records} onClick={()=>void run('copy')}>구글시트용 표 복사</Button><Button variant="outline" disabled={!records} onClick={()=>void run('csv')}>CSV 저장</Button><Button variant="outline" disabled={!chosen.length} onClick={()=>void run('txt')}>메모장 저장 · 모두</Button>
    </div>
    <p className="mt-3 text-xs leading-5 text-muted-foreground">버튼을 누른 시점의 집계로 저장됩니다. 순위와 코멘트는 별도 표이며, 코멘트는 후원자별 최근 50개까지 포함됩니다. 코멘트에 표시된 후원 개수는 다시 합산하지 마세요. 구글 계정에 자동 업로드하지 않습니다.</p>
    {chosen.some(b=>b.unassignedMissionTotal) && <p className="mt-2 text-sm text-amber-700">후원자 배분이 확인되지 않은 미션 금액은 개인 순위에서 제외됩니다. 방송 총합과 차이가 날 수 있습니다.</p>}
    {notice && <p role="status" className="mt-2 text-sm text-primary">{notice}</p>}
    {fallback && <label className="mt-3 block text-sm">복사할 표<textarea aria-label="구글시트에 붙여넣을 표" readOnly value={fallback} onFocus={e=>e.target.select()} className="mt-1 h-40 w-full rounded-lg border bg-background p-3 font-mono text-xs" /></label>}
  </section>;
}
