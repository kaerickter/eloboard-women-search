'use client';
import {reader} from '../../../share/sync.js';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { DusanCrown, DusanProfile } from '@/components/dusan-crown';

const API = '/starwave';
const fmt = new Intl.NumberFormat('ko-KR');
type Broadcast = { bjId: string; name: string; profile?: string; status: string };
type Level = { level: number; name: string; at: string; manual?: boolean };
type DusanEvent = { key: string; bjId: string; level: number };
type Dusan = { id?: string; active?: boolean; startedAt?: string; endsAt?: string; finishedAt?: string; total?: number; levels?: Record<string, Level>; events?: DusanEvent[]; history?: unknown[] };
type State = { collecting: boolean; broadcasts: Broadcast[]; dusan?: Dusan };

function clock(milliseconds: number) {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}

export default function DusanPage() {
  const [state, setState] = useState<State>({ collecting: false, broadcasts: [] });
  const [online, setOnline] = useState(false);
  const [displayOnly, setDisplayOnly] = useState(false);
  const [duration, setDuration] = useState('300');
  const [selected, setSelected] = useState('');
  const [correctedLevel, setCorrectedLevel] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [effects, setEffects] = useState<Record<string, { level: number; sequence: number }>>({});
  const lastRound = useRef<string | null>(null);
  const seenEvents = useRef(new Set<string>());
  const pendingEffects = useRef(new Map<string, DusanEvent[]>());
  const effectSequence = useRef(0);

  useEffect(() => { setDisplayOnly(new URLSearchParams(window.location.search).has('display')); }, []);
  useEffect(() => {
    let cancelled = false;
    const read=reader(`${API}/api/state`,5000);
    async function refresh() {
      try {
        const result=await read();
        if(result.login)return location.reload();
        if (!cancelled) { if(result.changed)setState(result.value as State); setOnline(true); }
      } catch { if (!cancelled) setOnline(false); }
    }
    void refresh();
    const poll = window.setInterval(refresh, 1000);
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => { cancelled = true; window.clearInterval(poll); window.clearInterval(timer); };
  }, []);

  const dusan = state.dusan || {};
  const levels = dusan.levels || {};
  useEffect(() => {
    const events = dusan.events || [];
    if ((dusan.id || '') !== lastRound.current) {
      lastRound.current = dusan.id || '';
      seenEvents.current = new Set(events.map(event => event.key));
      pendingEffects.current.clear();
      setEffects({});
      return;
    }
    for (const event of events) {
      if (!event.key || seenEvents.current.has(event.key)) continue;
      seenEvents.current.add(event.key);
      const queue = pendingEffects.current.get(event.bjId) || [];
      queue.push(event);
      if (queue.length > 24) queue.splice(0, queue.length - 24);
      pendingEffects.current.set(event.bjId, queue);
    }
  }, [dusan.id, dusan.events]);
  useEffect(() => {
    const timer = window.setInterval(() => {
      const next: Record<string, { level: number; sequence: number }> = {};
      for (const [bjId, queue] of pendingEffects.current) {
        const event = queue.shift();
        if (event) next[bjId] = { level: event.level, sequence: ++effectSequence.current };
        if (!queue.length) pendingEffects.current.delete(bjId);
      }
      if (Object.keys(next).length) setEffects(previous => ({ ...previous, ...next }));
    }, 600);
    return () => window.clearInterval(timer);
  }, []);
  const rows = useMemo(() => {
    const ids = [...new Set([...state.broadcasts.map(b => b.bjId), ...Object.keys(levels)])];
    return ids.map((bjId, order) => ({ bjId, order, name: state.broadcasts.find(b => b.bjId === bjId)?.name || levels[bjId]?.name || bjId, profile: state.broadcasts.find(b => b.bjId === bjId)?.profile, level: levels[bjId]?.level || 0, manual: levels[bjId]?.manual })).sort((a,b) => b.level - a.level || a.order - b.order);
  }, [state.broadcasts, levels]);
  const remaining = dusan.endsAt ? Date.parse(dusan.endsAt) - now : 0;
  const running = Boolean(dusan.active && remaining > 0);

  async function action(path: string, payload?: object) {
    setBusy(true); setNotice('');
    try {
      const response = await fetch(`${API}${path}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(payload || {}) });
      const result = await response.json() as State & { error?: string };
      if (!response.ok) throw new Error(result.error || '요청에 실패했습니다.');
      setState(result);
    } catch (error) { setNotice(error instanceof Error ? error.message : '집계 프로그램에 연결하지 못했습니다.'); }
    finally { setBusy(false); }
  }
  function start(event: FormEvent) {
    event.preventDefault();
    if (dusan.startedAt && !window.confirm('새 두산을 시작할까요? 이전 순위는 기록으로 보관됩니다.')) return;
    void action('/api/dusan/start', { durationMinutes: Number(duration) });
  }
  function correct(event: FormEvent) {
    event.preventDefault();
    if (!selected || correctedLevel === '') return;
    void action('/api/dusan/level', { bjId: selected, level: Number(correctedLevel) });
    setCorrectedLevel('');
  }

  return <main className={`min-h-screen bg-slate-100 text-slate-950 ${displayOnly ? 'p-0' : 'p-4 sm:p-6'}`}>
    <style>{`@keyframes dusanRise{0%{opacity:0;transform:translate(-50%,10%) scale(.55)}20%{opacity:1;transform:translate(-50%,-50%) scale(1.1)}70%{opacity:1;transform:translate(-50%,-65%) scale(1)}100%{opacity:0;transform:translate(-50%,-125%) scale(1.15)}}.dusan-step{position:absolute;left:55%;top:50%;z-index:3;pointer-events:none;white-space:nowrap;border:2px solid #fff1a8;border-radius:999px;padding:2px 12px;background:linear-gradient(100deg,#ffe27a,#fff9d7);box-shadow:0 3px 14px #30266f99;color:#30266f;font-size:19px;font-weight:950;animation:dusanRise .9s ease-out both}`}</style>
    {!displayOnly && <div className="mx-auto mb-4 max-w-6xl"><a href="/starwave/" className="text-sm font-bold text-indigo-700">← 메인 집계로 돌아가기</a><h1 className="mt-2 text-2xl font-black">두산CK · 별도 이벤트 순위</h1><p className="mt-1 text-sm text-slate-600">1개, 2개, 3개… 순서대로 받은 단계만 올라갑니다. 이 선물은 기존 일반 별풍선 합계에도 포함됩니다.</p></div>}
    <div className={`mx-auto flex max-w-6xl flex-wrap items-start gap-5 ${displayOnly ? 'justify-start' : ''}`}>
      <section className={`w-full max-w-[430px] overflow-hidden border border-slate-300 bg-white shadow-xl ${displayOnly ? 'h-dvh rounded-none' : 'h-[min(1056px,85dvh)] min-h-[500px] rounded-xl'}`} aria-label="두산 순위">
        <header className="flex h-14 items-center gap-2 bg-[linear-gradient(100deg,#17134f,#3d2c83,#6e57b3)] px-3 text-[#fff3c4]"><strong className="shrink-0 text-lg">두산CK</strong><strong className="min-w-0 flex-1 truncate text-center text-xl font-black">총 {fmt.format(dusan.total || 0)}개</strong><time className="shrink-0 font-mono text-lg font-black">{dusan.startedAt ? clock(remaining) : clock(Number(duration) * 60000)}</time></header>
        <div className="h-[calc(100%-3.5rem)] overflow-y-auto">
          {rows.length ? rows.map((row, index) => <div key={row.bjId} className={`relative isolate grid min-h-12 grid-cols-[36px_36px_minmax(0,1fr)_auto] items-center gap-2 overflow-hidden border-b border-[#d7d0ee] px-2 ${index === 0 ? 'bg-[#30266f] text-white' : index === 1 ? 'bg-[#c9c5eb]' : index === 2 ? 'bg-[#e3d8f2]' : index % 2 ? 'bg-white' : 'bg-[#f4f1ff]'}`}><span className="grid place-items-center font-bold"><DusanCrown place={index + 1} /></span><DusanProfile name={row.name} profile={row.profile} /><strong className="truncate text-lg">{row.name}</strong><span className="whitespace-nowrap text-xl font-black">{fmt.format(row.level)}<small className="ml-1 text-xs font-semibold">두산</small>{row.manual && <span className="ml-1 align-middle text-[10px]">보정</span>}</span>{effects[row.bjId] && <span key={effects[row.bjId].sequence} className="dusan-step" role="status">+{fmt.format(effects[row.bjId].level)} 두산</span>}</div>) : <p className="p-6 text-center text-sm text-slate-500">메인 화면에서 방송인을 등록하면 순위가 나타납니다.</p>}
        </div>
      </section>
      {!displayOnly && <aside className="w-full max-w-md space-y-4 rounded-2xl border bg-white p-5 shadow-sm"><div><p className="font-extrabold">진행 상태</p><p className={`mt-1 text-sm font-bold ${online && state.collecting ? 'text-emerald-700' : 'text-amber-700'}`}>{!online ? '집계 프로그램 연결 안 됨' : !state.collecting ? '메인 집계 대기 중' : running ? '두산 진행 중' : dusan.startedAt ? '두산 마감' : '두산 시작 전'}</p><p className="mt-1 text-xs text-slate-500">방송별 SOOP 선물 수신을 사용합니다. 놓친 단계는 아래에서 보정할 수 있습니다.</p></div><form onSubmit={start} className="space-y-2"><label className="block text-sm font-semibold" htmlFor="dusan-duration">진행 시간 (분)</label><input id="dusan-duration" className="w-full rounded-lg border p-2" type="number" min="1" max="10080" step="1" value={duration} onChange={event => setDuration(event.target.value)} /><button className="w-full rounded-lg bg-[#46359c] px-4 py-2 font-bold text-white disabled:opacity-40" type="submit" disabled={busy || running || !state.collecting || !rows.length}>새 두산 시작</button></form>{running && <button className="w-full rounded-lg border border-[#8b78c9] px-4 py-2 font-bold text-[#46359c]" type="button" disabled={busy} onClick={() => { if (window.confirm('두산을 지금 마감할까요?')) void action('/api/dusan/finish'); }}>두산 마감</button>}<form onSubmit={correct} className="space-y-2 border-t pt-4"><p className="font-bold">빠진 단계 보정</p><select className="w-full rounded-lg border p-2" aria-label="방송인 선택" value={selected} onChange={event => setSelected(event.target.value)}><option value="">방송인 선택</option>{rows.map(row => <option key={row.bjId} value={row.bjId}>{row.name} · 현재 {row.level}단계</option>)}</select><input className="w-full rounded-lg border p-2" type="number" min="0" max="100000" step="1" placeholder="맞는 단계 입력" aria-label="맞는 두산 단계" value={correctedLevel} onChange={event => setCorrectedLevel(event.target.value)} /><button className="w-full rounded-lg border px-4 py-2 font-bold" type="submit" disabled={busy || !dusan.startedAt || !selected || correctedLevel === ''}>단계 적용</button><p className="text-xs text-slate-500">일반 별풍선 합계는 바꾸지 않습니다. 보정 내역과 이전 두산 기록은 저장됩니다.</p></form><a className="block rounded-lg bg-slate-900 px-4 py-2 text-center font-bold text-white" href="/starwave/dusan?display=1" target="_blank" rel="noreferrer">방송용 순위 화면 열기</a>{notice && <p role="alert" className="text-sm font-semibold text-red-600">{notice}</p>}</aside>}
    </div>
  </main>;
}
