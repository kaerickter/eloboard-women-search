'use client';
import { useState } from 'react';
import { Button } from '@/components/ui/button';

export type Mission = { key: string; bjId: string; title: string; status: string; settled: number; settledAt?: string; updatedAt?: string; contributions: { donor: string; donorId: string; count: number }[] };
const fmt = (n: number) => n.toLocaleString('ko-KR');
const labels: Record<string, string> = { pending: '진행 중', success: '성공 · 정산 대기', settled: '정산 완료', failed: '실패', cancelled: '취소', unknown: '상태 확인 필요' };
export function MissionSummary({ broadcast, missions }: { broadcast: { bjId: string; total: number; regularTotal?: number; missionTotal?: number; unassignedMissionTotal?: number }; missions: Record<string, Mission> }) {
  const [tab, setTab] = useState('all');
  const mine = Object.values(missions).filter(m => m.bjId === broadcast.bjId).sort((a,b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  const list = mine.filter(m => tab === 'all' || (tab === 'settled' ? m.status === 'settled' : tab === 'closed' ? ['failed','cancelled'].includes(m.status) : !['settled','failed','cancelled'].includes(m.status)));
  return <section className="mt-4 space-y-3 rounded-[22px] border bg-card p-4">
    <div className="grid grid-cols-3 gap-2">{[['일반 별풍선', broadcast.regularTotal ?? broadcast.total], ['미션 정산', broadcast.missionTotal || 0], ['총합', broadcast.total]].map(([label,value]) => <div key={label} className="min-w-0 rounded-xl bg-muted/60 p-3"><p className="text-xs text-muted-foreground">{label}</p><strong className="mt-1 block break-all text-lg">{fmt(Number(value))}</strong></div>)}</div>
    <h3 className="font-extrabold">도전미션</h3><p className="text-xs leading-5 text-muted-foreground">정산된 금액만 TOTAL STAR에 포함됩니다. 등록 신호를 받지 못한 진행 중 미션은 표시되지 않을 수 있습니다.</p>
    <div className="flex flex-wrap gap-1">{[['all','전체'],['pending','진행·정산 대기'],['settled','정산 완료'],['closed','실패·취소']].map(([value,label]) => <Button key={value} size="sm" variant={tab === value ? 'default' : 'outline'} onClick={() => setTab(value)}>{label}</Button>)}</div>
    <div className="max-h-96 space-y-2 overflow-y-auto">{list.length ? list.map(m => <article key={m.key} className="rounded-xl border p-3"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="break-words">{m.title || '제목 미수신'}</strong><span className="rounded-full bg-muted px-2 py-1 text-xs">{labels[m.status] || '상태 확인 필요'}</span></div><p className="mt-2 font-bold text-primary">{fmt(m.settledAt ? m.settled : m.contributions.reduce((sum,c)=>sum+c.count,0))}개 <span className="text-xs font-normal text-muted-foreground">{m.settledAt ? '정산' : '수신한 등록 금액'}</span></p><p className="mt-1 break-words text-sm text-muted-foreground">{m.contributions.length ? [...new Set(m.contributions.map(c=>c.donor))].join(', ') : '후원자 정보 미수신'}</p>{m.settledAt && <p className="mt-1 text-xs text-muted-foreground">{new Date(m.settledAt).toLocaleString('ko-KR')} · 총합에 반영됨</p>}</article>) : <p className="py-5 text-center text-sm text-muted-foreground">해당 미션 기록이 없습니다.</p>}</div>
    {!!broadcast.unassignedMissionTotal && <p className="text-sm text-amber-700">후원자 배분 확인 필요: {fmt(broadcast.unassignedMissionTotal)}개. 방송 총합에는 포함되며 개인 후원순위에는 아직 배분하지 않았습니다.</p>}
  </section>;
}

export type DonationComment = { text: string; at: string; count: number; giftKey: string; source: string };
export function DonorComments({ comments = [], lastMessage, regularTotal, missionTotal }: { comments?: DonationComment[]; lastMessage?: string; regularTotal?: number; missionTotal?: number }) {
  return <div className="col-span-full min-w-0 border-t pt-2">
    {typeof regularTotal === 'number' && <p className="mb-2 text-xs text-muted-foreground">일반 {fmt(regularTotal)}개 · 미션 {fmt(missionTotal || 0)}개</p>}
    <details><summary className="cursor-pointer text-sm font-semibold text-primary">후원 코멘트 보기 {comments.length ? `(${comments.length})` : ''}</summary>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">후원 문구 후보와 후원 후 30초 안에 같은 후원자가 쓴 채팅을 구분합니다. 전후 채팅은 실제 선물 코멘트와 다를 수 있습니다. 최근 50개까지 보관합니다.</p>
      <div className="mt-2 max-h-64 space-y-2 overflow-y-auto">{comments.length ? comments.map((c,i)=><div key={`${c.giftKey}:${c.at}:${i}`} className="rounded-lg bg-background p-3"><div className="flex flex-wrap justify-between gap-1 text-xs text-muted-foreground"><span>{c.source === 'nearby-chat' ? '후원 전후 채팅 · 참고' : '후원 문구 후보 · 확인 필요'}</span><span>{fmt(c.count)}개 · {new Date(c.at).toLocaleTimeString('ko-KR')}</span></div><p className="mt-1 whitespace-pre-wrap break-words text-sm">{c.text}</p></div>) : <p className="py-3 text-sm text-muted-foreground">{lastMessage ? `기존 문구 후보: ${lastMessage}` : '수신한 코멘트가 없습니다. 과거에 받지 못한 코멘트는 복원되지 않습니다.'}</p>}</div>
    </details>
  </div>;
}
