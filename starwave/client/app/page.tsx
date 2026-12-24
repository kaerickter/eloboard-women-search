'use client';
import {reader} from '../../share/sync.js';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, Antenna, CircleAlert, Gift, Play, Radio, RotateCcw, Search, Sparkles, Square, Trash2, Trophy, Users, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select.tsx';
import { Input } from '@/components/ui/input';
import { MissionSummary, DonorComments, type Mission, type DonationComment } from '@/components/mission-summary';
import { BattleRanking, type BattleGift } from '@/components/battle-ranking.tsx';
import { DonationExport } from '@/components/donation-export';

const API = '/starwave';
const number = new Intl.NumberFormat('ko-KR');

type BroadcastStatus = 'stopped' | 'waiting' | 'connecting' | 'connected' | 'reconnecting' | 'error';
type Broadcast = { bjId: string; name: string; broadNo: number; title: string; status: BroadcastStatus; total: number; regularTotal?: number; missionTotal?: number; battleTotal?: number; unassignedMissionTotal?: number; events: number; lastGiftAt?: string; error?: string };
type GiftEvent = { kind?: string; key: string; bjId: string; broadcastName: string; donor: string; donorId?: string; count: number; at: string; manual?: boolean; message?: string };
type DonorStat = { donorId: string; donor: string; total: number; regularTotal?: number; missionTotal?: number; battleTotal?: number; manualBattle?: boolean; comments?: DonationComment[]; events: number; lastGiftAt?: string; lastMessage?: string; manual?: boolean };
type CollectorState = { collecting: boolean; broadcasts: Broadcast[]; gifts: GiftEvent[]; donors: Record<string, Record<string, DonorStat>>; participants: Record<string, string[]>; battleGifts?: Record<string, BattleGift>; missions?: Record<string, Mission> };
type SearchResult = { bjId: string; name: string; stationName: string; profile?: string; isLive: boolean; broadNo: number; title: string };
type RankView = 'scroll' | 'all';

const emptyState: CollectorState = { collecting: false, broadcasts: [], gifts: [], donors: {}, participants: {} };
const defaultRankTitles: Record<string, string> = {};

function formatTime(value?: string) {
  if (!value) return '아직 없음';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
}

function statusLabel(status: BroadcastStatus) {
  if (status === 'connected') return '수신 중';
  if (status === 'waiting') return '방송 시작 대기 중';
  if (status === 'error') return '연결 오류';
  if (status === 'reconnecting') return '재연결 중';
  if (status === 'stopped') return '대기 중';
  return '연결 중';
}

function BalloonIcon({ className = '' }: { className?: string }) {
  return <img src="/starwave/balloon-cluster.png" alt="" aria-hidden="true" className={`object-contain ${className}`} />;
}

export default function Home() {
  const [state, setState] = useState<CollectorState>(emptyState);
  const [showBattle, setShowBattle] = useState(true);
  const [showBroadcasts, setShowBroadcasts] = useState(true);
  const [battleEffects, setBattleEffects] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [busy, setBusy] = useState(false);
  const [manualDonor, setManualDonor] = useState('');
  const [manualKind, setManualKind] = useState('regular');
  const [manualCount, setManualCount] = useState('');
  const [rankTitles, setRankTitles] = useState<Record<string, string>>(defaultRankTitles);
  const [rankNumber, setRankNumber] = useState('');
  const [rankTitle, setRankTitle] = useState('');
  const [participantDraft, setParticipantDraft] = useState('');
  const [message, setMessage] = useState('');
  const [serverOnline, setServerOnline] = useState(false);
  const [selectedBjId, setSelectedBjId] = useState<string | null>(null);
  const [giftEffect, setGiftEffect] = useState<GiftEvent | null>(null);
  const [rankView, setRankView] = useState<RankView>('scroll');
  const seenGiftKeys = useRef(new Set<string>());
  const giftTrackingReady = useRef(false);

  useEffect(() => {
    let cancelled = false;
    const read=reader(`${API}/api/state`);
    async function refresh() {
      try {
        const result=await read();
        if(result.login)return location.reload();
        if (cancelled) return;
        if(!result.changed){setServerOnline(true);return;}
        const next=result.value as CollectorState;
        if((next as any).titles)setRankTitles((next as any).titles);
        setBattleEffects(!!(next as any).effects);
        setState({ ...next, donors: next.donors || {}, participants: next.participants || {} });
        setServerOnline(true);
      } catch { setServerOnline(false); }
    }
    void refresh();
    const interval = setInterval(refresh, 1000);
    return () => { cancelled = true; clearInterval(interval); };
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem('starwave-rank-view');
    if (saved === 'all') setRankView('all');
    else setRankView('scroll');
  }, []);

  useEffect(() => {
    if (!selectedBjId) { setParticipantDraft(''); return; }
    setParticipantDraft((state.participants[selectedBjId] || []).join(', '));
  }, [selectedBjId]);

  useEffect(() => {
    const saved = window.localStorage.getItem('starwave-rank-titles');
    if (!saved) return;
    try {
      const parsed = JSON.parse(saved);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) setRankTitles(parsed);
    } catch { /* 손상된 설정은 기본값을 사용합니다. */ }
  }, []);

  useEffect(() => {
    const updateFromAnotherTab = (event: StorageEvent) => {
      if (event.key !== 'starwave-rank-titles' || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) { setRankTitles(parsed); syncRankTitles(parsed); }
      } catch { /* 다른 탭의 손상된 설정은 무시합니다. */ }
    };
    window.addEventListener('storage', updateFromAnotherTab);
    return () => window.removeEventListener('storage', updateFromAnotherTab);
  }, []);

  function changeRankView(next: RankView) {
    setRankView(next);
    window.localStorage.setItem('starwave-rank-view', next);
  }

  async function request(path: string, init?: RequestInit) {
    setBusy(true); setMessage('');
    try {
      const response = await fetch(`${API}${path}`, init);
      const payload = await response.json() as CollectorState & { error?: string };
      if (!response.ok) throw new Error(payload.error || '요청을 처리하지 못했습니다.');
      setState(payload);
      setServerOnline(true);
      return payload;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '서버 수집기에 연결하지 못했습니다.');
      return null;
    } finally { setBusy(false); }
  }

  function syncRankTitles(next: Record<string, string>) {
    void fetch('/starwave/manage/titles-v2', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(next) }).catch(() => {});
  }

  async function searchBroadcasts(event: FormEvent) {
    event.preventDefault();
    const keyword = query.trim();
    if (keyword.length < 2) { setMessage('닉네임을 두 글자 이상 입력해 주세요.'); return; }
    setSearching(true); setMessage(''); setResults([]);
    try {
      const response = await fetch(`${API}/api/search?q=${encodeURIComponent(keyword)}`);
      const payload = await response.json() as { results?: SearchResult[]; error?: string };
      if (!response.ok) throw new Error(payload.error || '검색하지 못했습니다.');
      const next = Array.isArray(payload.results) ? payload.results : [];
      setResults(next);
      if (!next.length) setMessage('검색 결과가 없습니다.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'SOOP 검색에 연결하지 못했습니다.'); }
    finally { setSearching(false); }
  }

  async function chooseBroadcast(result: SearchResult) {
    const added = await request('/api/broadcasts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ bjId: result.bjId, name: result.name, profile: result.profile, lookup: query.trim(), isLive: result.isLive }) });
    if (added) { setQuery(''); setResults([]); setSelectedBjId(result.bjId); }
  }

  async function removeBroadcast(bjId: string) {
    if(!confirm('방송을 목록에서 삭제할까요?'))return;
    const removed = await request(`/api/broadcasts/${encodeURIComponent(bjId)}`, { method: 'DELETE' });
    if (removed && selectedBjId === bjId) setSelectedBjId(null);
    if (removed && giftEffect?.bjId === bjId) setGiftEffect(null);
  }

  async function addManualGift(event: FormEvent) {
    event.preventDefault();
    if (!selectedBjId) return;
    const donor = manualDonor.trim();
    const count = Number(manualCount);
    if (!donor) { setMessage('직접 입력할 후원자 이름을 적어 주세요.'); return; }
    if (!Number.isSafeInteger(count) || count < 1) { setMessage('별풍선 개수를 1개 이상 입력해 주세요.'); return; }
    const added = await request('/api/manual-gifts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ bjId: selectedBjId, donor, count, kind: manualKind }) });
    if (added) { setManualDonor(''); setManualCount(''); }
  }

  async function deleteManualGift(donor: string, kind = 'regular') {
    if (!selectedBjId || !window.confirm(`${donor}님의 ${kind === 'battle' ? '대결미션' : '일반 별풍선'} 직접 입력 내역을 모두 삭제할까요?`)) return;
    await request('/api/manual-gifts', { method: 'DELETE', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ bjId: selectedBjId, donor, kind }) });
  }

  function saveRankTitle(event: FormEvent) {
    event.preventDefault();
    const position = Number(rankNumber);
    const title = rankTitle.trim();
    if (!Number.isSafeInteger(position) || position < 1 || position > 100) { setMessage('직급을 적용할 순위를 1~100 사이로 입력해 주세요.'); return; }
    if (!title || title.length > 20) { setMessage('직급 이름을 1~20자로 입력해 주세요.'); return; }
    const next = { ...rankTitles, [String(position)]: title };
    setRankTitles(next);
    window.localStorage.setItem('starwave-rank-titles', JSON.stringify(next));
    syncRankTitles(next);
    setRankNumber('');
    setRankTitle('');
  }

  function deleteRankTitle(position: string) {
    const next = { ...rankTitles };
    delete next[position];
    setRankTitles(next);
    window.localStorage.setItem('starwave-rank-titles', JSON.stringify(next));
    syncRankTitles(next);
  }

  async function saveParticipants(event: FormEvent) {
    event.preventDefault();
    if (!selectedBjId) return;
    const entries = participantDraft.split(/[,\n]+/).map((item) => item.trim()).filter(Boolean);
    await request('/api/participants', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ bjId: selectedBjId, entries }) });
  }

  const broadcasts = state.broadcasts;
  const gifts = state.gifts;
  const filteredBroadcasts = useMemo(() => broadcasts.filter((item) => selectedBjId === null || item.bjId === selectedBjId), [broadcasts, selectedBjId]);
  const filteredGifts = useMemo(() => {
    const battle: GiftEvent[] = Object.values(state.battleGifts || {}).map(g => ({ ...g, key: 'battle-feed:' + g.key, kind: 'battle', broadcastName: broadcasts.find(b => b.bjId === g.bjId)?.name || g.bjId }));
    return [...gifts, ...battle].filter(g => !showBroadcasts || selectedBjId === null || g.bjId === selectedBjId).sort((a,b) => b.at.localeCompare(a.at)).slice(0, 1000);
  }, [gifts, state.battleGifts, broadcasts, selectedBjId, showBroadcasts]);
  const selectedBroadcast = broadcasts.find((item) => item.bjId === selectedBjId);
  const donorRanking = useMemo(() => selectedBjId ? Object.values(state.donors[selectedBjId] || {}).sort((a, b) => (b.total + (b.battleTotal || 0)) - (a.total + (a.battleTotal || 0)) || b.events - a.events) : [], [state.donors, selectedBjId]);
  const recipientRanking = useMemo(() => {
    if (!selectedBjId) return [];
    const groups = (state.participants[selectedBjId] || []).map((entry) => ({ entry, name: entry.split('/')[0].trim(), aliases: entry.split('/').map((alias) => alias.trim().toLocaleLowerCase('ko')).filter(Boolean), total: 0, events: 0 }));
    let unclassifiedTotal = 0;
    let unclassifiedEvents = 0;
    for (const gift of gifts.filter((item) => item.bjId === selectedBjId)) {
      const message = String(gift.message || '').toLocaleLowerCase('ko');
      const matches = groups.filter((group) => group.aliases.some((alias) => message.includes(alias)));
      if (matches.length === 1) { matches[0].total += gift.count; matches[0].events += 1; }
      else { unclassifiedTotal += gift.count; unclassifiedEvents += 1; }
    }
    const ranked = groups.sort((a, b) => b.total - a.total || b.events - a.events || a.name.localeCompare(b.name, 'ko'));
    if (unclassifiedEvents) ranked.push({ entry: '미분류', name: '미분류', aliases: [], total: unclassifiedTotal, events: unclassifiedEvents });
    return ranked;
  }, [gifts, selectedBjId, state.participants]);
  const broadcastRanking = useMemo(() => [...broadcasts].sort((a, b) => b.total - a.total || b.events - a.events || a.name.localeCompare(b.name, 'ko')), [broadcasts]);
  const visibleRanking = broadcastRanking;

  useEffect(() => {
    if (!serverOnline) return;
    if (!giftTrackingReady.current) {
      gifts.forEach((gift) => seenGiftKeys.current.add(gift.key));
      giftTrackingReady.current = true;
      return;
    }
    const incoming = gifts.filter((gift) => !seenGiftKeys.current.has(gift.key));
    if (!incoming.length) return;
    incoming.forEach((gift) => seenGiftKeys.current.add(gift.key));
    if (!giftEffect) setGiftEffect(incoming[0]);
  }, [gifts, giftEffect, serverOnline]);

  useEffect(() => {
    if (!giftEffect) return;
    const duration = giftEffect.count >= 1000 ? 5000 : 2400;
    const timer = window.setTimeout(() => setGiftEffect(null), duration);
    return () => window.clearTimeout(timer);
  }, [giftEffect]);
  const total = broadcasts.reduce((sum, item) => sum + item.total, 0);
  const connected = broadcasts.filter((item) => item.status === 'connected').length;
  const giftEvents = broadcasts.reduce((sum, item) => sum + item.events, 0);

  return (
    <main className={`compact-dashboard ${showBroadcasts ? '' : 'broadcasts-hidden'} min-h-screen bg-background text-foreground ${showBattle ? 'battle-visible' : ''} ${rankView === 'all' ? 'ranking-expanded' : ''}`}>
      <div className="dashboard-shell mx-auto w-full max-w-[1920px] px-4 py-3 sm:px-5">
        <header className="mb-7 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div><div className="mb-3 flex items-center gap-2 text-sm font-semibold text-primary"><span className="flex size-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[0_8px_24px_-8px_var(--primary)]"><Sparkles className="size-4" /></span> STARWAVE LIVE</div><h1 className="text-3xl font-black tracking-[-0.04em] sm:text-4xl">SOOP 다중 방송 별풍선 집계</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">사이트에서 독립적으로 집계합니다. 집계를 마치면 종료 버튼을 눌러 주세요.</p></div>
          <div className="flex flex-wrap items-center gap-3"><div className="flex items-center gap-3 rounded-2xl border bg-card px-4 py-3 shadow-sm"><span className={`size-2.5 rounded-full ${serverOnline ? 'bg-emerald-500 shadow-[0_0_14px_#10b981]' : 'bg-rose-500'}`} /><div><p className="text-xs text-muted-foreground">서버 수집기 · 1초 갱신</p><p className="text-sm font-bold">{serverOnline ? (state.collecting ? `${connected} / ${broadcasts.length}개 연결${connected === 0 && broadcasts.some((item) => item.status === 'waiting') ? ' · 방송 시작 대기' : ''}` : '준비 완료') : '연결 안 됨'}</p></div></div>{state.collecting ? <Button size="lg" variant="destructive" className="h-12 rounded-xl font-bold" disabled={busy} onClick={() => request('/api/stop', { method: 'POST' })}><Square className="fill-current" /> 집계 종료</Button> : <Button size="lg" className="h-12 rounded-xl font-bold" disabled={busy || !broadcasts.length || !serverOnline} onClick={() => request('/api/start', { method: 'POST' })}><Play className="fill-current" /> 집계 시작</Button>}</div>
        </header>
        <div className="mb-5 flex flex-wrap gap-2"><a href="/starwave/manage" target="_blank" rel="noreferrer" className="inline-flex rounded-xl border bg-card px-4 py-2 text-sm font-semibold text-primary">외부 공유 · 보기 전용 주소 만들기</a><a href="/starwave/dusan" target="_blank" rel="noreferrer" className="inline-flex rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-900">두산CK 순위 · 별도 이벤트</a></div>

        <section className="relative z-20 mb-6 rounded-[24px] border bg-card p-4 shadow-[0_18px_60px_-36px_rgba(15,23,42,.45)] sm:p-5">
          <form onSubmit={searchBroadcasts} className="flex flex-col gap-3 md:flex-row"><div className="relative flex-1"><Search className="absolute left-4 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="방송 닉네임 검색" aria-label="방송 닉네임 검색" className="h-12 rounded-xl border-transparent bg-muted/65 pl-12 pr-11 text-base focus-visible:bg-background" />{query && <button type="button" onClick={() => { setQuery(''); setResults([]); setMessage(''); }} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground" aria-label="입력 지우기"><X className="size-4" /></button>}</div><Button type="submit" size="lg" variant="outline" className="h-12 rounded-xl px-7 text-base font-bold" disabled={searching}>{searching ? <Activity className="animate-spin" /> : <Search />} 방송 찾기</Button></form>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>닉네임으로 검색해 미리 등록하세요. 오프라인 방송인은 방송이 켜지면 자동으로 연결됩니다.</span><span>{broadcasts.length}개 등록</span></div>
          {results.length > 0 && <div className="mt-4 max-h-96 overflow-y-auto rounded-2xl border bg-background">{results.map((result) => <button type="button" key={result.bjId} onClick={() => void chooseBroadcast(result)} className="flex w-full items-center gap-3 border-b p-3 text-left transition-colors last:border-b-0 hover:bg-muted/60">{result.profile ? <img src={result.profile} alt="" className="size-12 rounded-xl object-cover" /> : <span className="flex size-12 items-center justify-center rounded-xl bg-muted"><Radio /></span>}<span className="min-w-0 flex-1"><span className="flex items-center gap-2"><strong className="truncate">{result.name}</strong><Badge variant={result.isLive ? 'default' : 'secondary'} className={result.isLive ? 'bg-rose-500' : ''}>{result.isLive ? 'LIVE' : '오프라인'}</Badge></span><span className="mt-1 block truncate text-xs text-muted-foreground">{result.stationName || `@${result.bjId}`} · {result.title || '방송국'}</span></span><span className="hidden text-sm font-semibold text-primary sm:block">{result.isLive ? '추가하기' : '미리 등록'}</span></button>)}</div>}
          {message && <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-500/10 p-3 text-sm text-rose-600"><CircleAlert className="size-4" /> {message}</div>}
        </section>

        <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{[
          { label: '전체 별풍선', value: number.format(total), icon: Gift, tone: 'text-rose-500 bg-rose-500/10' },
          { label: '등록 방송', value: `${broadcasts.length}개`, icon: Antenna, tone: 'text-violet-500 bg-violet-500/10' },
          { label: '수신 이벤트', value: `${number.format(giftEvents)}건`, icon: Activity, tone: 'text-cyan-500 bg-cyan-500/10' },
          { label: '현재 연결', value: `${connected}개`, icon: Users, tone: 'text-emerald-500 bg-emerald-500/10' },
        ].map((stat) => <Card key={stat.label} className="gap-3 rounded-2xl py-4 shadow-sm"><CardContent className="flex items-center justify-between px-4 sm:px-5"><div><p className="text-xs font-medium text-muted-foreground sm:text-sm">{stat.label}</p><p className="mt-1 text-xl font-black tracking-tight sm:text-2xl">{stat.value}</p></div><span className={`hidden size-11 items-center justify-center rounded-2xl sm:flex ${stat.tone}`}><stat.icon className="size-5" /></span></CardContent></Card>)}</section>

        <label className="mb-3 flex cursor-pointer items-center gap-2 text-sm font-bold"><input type="checkbox" checked={showBroadcasts} onChange={event => setShowBroadcasts(event.target.checked)} className="size-5 accent-violet-600" />방송별 현황 보기</label>
        <div className="dashboard-workspace grid items-start gap-4">
          <div className="min-w-0"><label className={`mb-4 flex min-h-14 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-3 shadow-sm transition-colors focus-within:ring-4 focus-within:ring-cyan-200 ${showBattle ? 'border-cyan-600 bg-cyan-700 text-white' : 'border-cyan-400 bg-cyan-50 text-cyan-950 hover:bg-cyan-100'}`}><input type="checkbox" checked={showBattle} onChange={event => setShowBattle(event.target.checked)} className="size-6 shrink-0 accent-cyan-700" /><span className="flex-1 text-lg font-extrabold">대결미션 보기</span><span className={`rounded-full px-3 py-1 text-sm font-bold ${showBattle ? 'bg-white text-cyan-800' : 'bg-cyan-200 text-cyan-900'}`}>{showBattle ? '켜짐' : '꺼짐'}</span></label><div className={`grid min-w-0 items-start gap-3 ${showBattle ? 'sm:grid-cols-2' : 'max-w-[520px]'}`}>
          <aside className={`rank-panel relative rounded-[24px] border bg-card shadow-[0_18px_60px_-36px_rgba(15,23,42,.55)] xl:sticky xl:top-5 ${rankView === 'all' ? 'rank-panel-all' : 'rank-panel-scroll'}`}>
            <div className="rank-header px-5 py-5 text-center text-white">
              <div className="mb-1 flex items-center justify-center gap-2 text-xs font-black tracking-[.18em] text-amber-200/80"><Sparkles className="size-3.5" /> TOTAL STAR <Sparkles className="size-3.5" /></div>
              <div className="flex items-center justify-center gap-2"><span className="grid size-11 place-items-center overflow-hidden rounded-full bg-white shadow-lg"><BalloonIcon className="size-12 scale-125" /></span><strong className="text-4xl font-black tracking-[-.05em] text-amber-200 drop-shadow-[0_3px_8px_rgba(251,191,36,.35)]">{number.format(total)}</strong><span className="mt-2 text-sm font-bold text-amber-100/80">개</span></div>
            </div>
            <div className="rank-view-controls"><span>{rankView === 'all' ? '모든 순위 펼침' : '10명 높이 · 아래쪽을 끌어 크기 조절'}</span>{([['scroll', '스크롤 보기'], ['all', '전체 보기']] as const).map(([value, label]) => <button key={value} type="button" onClick={() => changeRankView(value)} className={rankView === value ? 'active' : ''}>{label}</button>)}</div>
            <div className="rank-table-header grid grid-cols-[42px_minmax(0,1fr)_64px_auto] items-center border-b bg-slate-100 px-3 py-2 text-xs font-extrabold text-slate-600"><span>순위</span><span>방송인</span><span className="rank-title-column">직급</span><span className="col-start-4">별풍선</span></div>
            {broadcastRanking.length === 0 ? <div className="px-5 py-12 text-center text-sm text-muted-foreground">방송을 등록하면 순위가 표시됩니다.</div> : <div className={`rank-list ${rankView === 'all' ? 'rank-list-all' : 'rank-list-scroll'}`}>{visibleRanking.map((broadcast, index) => <button type="button" key={broadcast.bjId} onClick={() => setSelectedBjId(broadcast.bjId)} className={`rank-row grid w-full grid-cols-[42px_minmax(0,1fr)_64px_auto] items-center border-b px-3 py-3 text-left last:border-b-0 ${index === 0 ? 'rank-first' : index === 1 ? 'rank-second' : index === 2 ? 'rank-third' : ''} ${selectedBjId === broadcast.bjId ? 'ring-2 ring-inset ring-primary' : ''}`}><strong className={`text-center text-xl font-black ${index === 0 ? 'text-amber-700' : index === 1 ? 'text-slate-500' : index === 2 ? 'text-orange-700' : 'text-muted-foreground'}`}>{index + 1}</strong><span className="min-w-0 pr-1"><span className="block truncate text-base font-extrabold">{broadcast.name}</span></span><span className="rank-title-cell">{rankTitles[String(index + 1)] && <span title={rankTitles[String(index + 1)]} className={`rank-title-badge rank-title-${index + 1} shrink-0`}>{rankTitles[String(index + 1)]}</span>}</span><strong className="col-start-4 flex items-center gap-1 whitespace-nowrap text-base font-black text-amber-600"><span className="grid size-7 place-items-center overflow-hidden rounded-full bg-white"><BalloonIcon className="size-8 scale-125" /></span>{number.format(broadcast.total)}</strong></button>)}</div>}

            {giftEffect && <div key={giftEffect.key} className="rank-gift-effect rank-gift-effect-full" role="status" aria-live="assertive" aria-label={`${giftEffect.broadcastName}님 별풍선 ${number.format(giftEffect.count)}개`}><img src="/starwave/balloon-burst-user.gif" alt="풍선들이 팡팡 터지는 축하 효과" className="gift-celebration-art" /><div className="gift-effect-confetti" aria-hidden="true">{Array.from({ length: 30 }, (_, index) => <span key={index} style={{ left: `${(index * 37) % 100}%`, backgroundColor: ['#22d3ee', '#facc15', '#f472b6', '#4ade80', '#fb923c', '#e2e8f0'][index % 6], animationDelay: `${(index % 9) * 0.05}s`, animationDuration: `${1.3 + (index % 5) * 0.15}s` }} />)}</div><div className="gift-effect-copy gift-effect-copy-full"><p className="gift-effect-name">{giftEffect.broadcastName}</p><div className="gift-effect-count"><BalloonIcon className="size-10 rounded-full bg-white" /><strong>+{number.format(giftEffect.count)}</strong></div><p className="gift-effect-donor"><Trophy className="size-4" /> {giftEffect.donor}님의 후원</p></div></div>}

          </aside>
          {showBattle && <div className="min-w-0"><label className={`mb-2 flex cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-2 text-sm font-bold ${battleEffects ? 'border-orange-500 bg-orange-100 text-orange-900' : 'border-slate-300 bg-slate-50 text-slate-700'}`}><input type="checkbox" className="size-5 accent-orange-600" checked={battleEffects} onChange={event => {const battleEffects=event.target.checked;setBattleEffects(battleEffects);void fetch('/starwave/manage/effects',{method:'POST',body:JSON.stringify({battleEffects})})}} />마감 효과 켜기<span className="ml-auto">{battleEffects ? 'ON' : 'OFF'}</span></label><BattleRanking broadcasts={broadcasts} rankTitles={rankTitles} selected={selectedBjId} onSelect={setSelectedBjId} gifts={state.battleGifts || {}} effectsEnabled={battleEffects} online={serverOnline && state.collecting} /></div>}
          </div>
          </div>

          <div className="dashboard-details grid min-w-0 gap-4">
          <section hidden={!showBroadcasts}><div className="mb-3 flex items-center justify-between"><div className="flex items-center gap-2"><h2 className="text-lg font-extrabold">방송별 현황</h2><Badge variant="secondary">{broadcasts.length}</Badge></div><div className="flex gap-2">{selectedBjId !== null && <Button variant="ghost" size="sm" onClick={() => setSelectedBjId(null)}>전체 보기</Button>}{broadcasts.length > 0 && <Button variant="outline" size="sm" disabled={busy} onClick={() => confirm('사이트 집계 내역을 초기화할까요?') && request('/api/reset', { method: 'POST' })}><RotateCcw /> 집계 초기화</Button>}</div></div>
            {broadcasts.length === 0 ? <div className="flex min-h-72 flex-col items-center justify-center rounded-[24px] border border-dashed bg-card p-8 text-center"><span className="mb-4 flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Antenna /></span><h3 className="text-lg font-bold">집계할 방송을 등록해 주세요</h3><p className="mt-2 max-w-sm text-sm leading-6 text-muted-foreground">위 입력창에서 닉네임으로 검색해 생방송 전에도 미리 등록할 수 있습니다.</p></div> : <div className={`grid gap-3 ${selectedBjId ? '' : 'md:grid-cols-2'}`}>{filteredBroadcasts.map((broadcast) => <Card key={broadcast.bjId} onClick={() => setSelectedBjId(broadcast.bjId)} className={`broadcast-card cursor-pointer gap-4 rounded-[22px] py-4 transition-all hover:-translate-y-0.5 hover:shadow-lg ${selectedBjId === broadcast.bjId ? 'ring-2 ring-primary' : ''}`}><CardHeader className="grid-cols-[1fr_auto] px-4 sm:px-5"><div className="flex min-w-0 gap-3"><span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-muted"><Radio /></span><div className="min-w-0"><CardTitle className="truncate text-base font-extrabold">{broadcast.name}</CardTitle><p className="mt-1 truncate text-xs text-muted-foreground">@{broadcast.bjId} · {broadcast.broadNo ? `방송 ${broadcast.broadNo}` : '방송 시작 대기'}</p></div></div><button type="button" onClick={(event) => { event.stopPropagation(); void removeBroadcast(broadcast.bjId); }} className="rounded-lg p-2 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive" aria-label={`${broadcast.name} 삭제`}><Trash2 className="size-4" /></button></CardHeader><CardContent className="px-4 sm:px-5"><div className="mb-4 flex items-center justify-between rounded-xl bg-muted/60 px-3 py-2.5"><span className="flex items-center gap-2 text-xs font-semibold"><span className={`size-2 rounded-full ${broadcast.status === 'connected' ? 'bg-emerald-500' : broadcast.status === 'error' ? 'bg-rose-500' : broadcast.status === 'stopped' ? 'bg-zinc-400' : 'bg-amber-500 animate-pulse'}`} />{statusLabel(broadcast.status)}</span>{broadcast.error && <span className="max-w-40 truncate text-xs text-rose-500" title={broadcast.error}>{broadcast.error}</span>}</div><div className="grid grid-cols-3 gap-4"><div><p className="whitespace-nowrap text-[11px] text-muted-foreground">별풍선</p><p className="mt-1 whitespace-nowrap text-xl font-black text-rose-500">{number.format(broadcast.total)}</p></div><div><p className="whitespace-nowrap text-[11px] text-muted-foreground">후원 횟수</p><p className="mt-1 whitespace-nowrap text-lg font-bold">{number.format(broadcast.events)}</p></div><div><p className="whitespace-nowrap text-[11px] text-muted-foreground">최근 후원</p><p className="mt-1 whitespace-nowrap text-sm font-bold">{formatTime(broadcast.lastGiftAt)}</p></div></div></CardContent></Card>)}</div>}
            {selectedBroadcast && <MissionSummary broadcast={selectedBroadcast} missions={state.missions || {}} />}
            {selectedBjId && <form onSubmit={addManualGift} className="mt-4 rounded-[22px] border bg-card p-4 shadow-sm"><div className="mb-3"><h3 className="text-sm font-extrabold">후원 직접 입력</h3><p className="mt-1 text-xs text-muted-foreground">{selectedBroadcast?.name} 방송에 빠진 후원을 추가합니다.</p></div><div className="space-y-2"><Select value={manualKind} onValueChange={value => setManualKind(value || 'regular')}><SelectTrigger className="w-full" aria-label="후원 종류"><SelectValue>{manualKind === 'battle' ? '대결미션' : '일반 별풍선'}</SelectValue></SelectTrigger><SelectContent><SelectItem value="regular">일반 별풍선</SelectItem><SelectItem value="battle">대결미션</SelectItem></SelectContent></Select><p className="text-xs text-muted-foreground">빠진 개수만 추가하세요. 늦게 자동 수신되어 중복되면 직접 입력 내역을 삭제하세요.</p><Input value={manualDonor} onChange={(event) => setManualDonor(event.target.value)} placeholder="후원자 닉네임" aria-label="후원자 닉네임" maxLength={50} /><div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2"><Input value={manualCount} onChange={(event) => setManualCount(event.target.value)} type="number" inputMode="numeric" min="1" step="1" placeholder="별풍선 개수" aria-label="별풍선 개수" /><Button type="submit" disabled={busy}>직접 추가</Button></div></div></form>}
          </section>

          <div className="space-y-6">
          {selectedBjId && showBroadcasts ? <section>
            <div className="mb-3 flex items-center justify-between"><div><h2 className="text-lg font-extrabold">{selectedBroadcast?.name || selectedBjId} 후원순위</h2><p className="mt-1 text-xs text-muted-foreground">일반·도전 정산과 대결 선물은 별도 표시 · 순위는 두 금액 합산 기준</p></div><Badge variant="secondary">{donorRanking.length}명</Badge></div>
            <div className="min-h-72 overflow-hidden rounded-[24px] border bg-card p-3 shadow-sm xl:min-h-[520px]">
              {donorRanking.length === 0 ? <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center xl:min-h-[500px]"><span className="mb-4 flex size-14 items-center justify-center rounded-full bg-amber-500/10 text-amber-500"><Users /></span><p className="font-bold">아직 집계된 후원자가 없습니다</p><p className="mt-2 text-sm leading-6 text-muted-foreground">선택한 방송에서 별풍선이 들어오면 후원순위가 자동으로 표시됩니다.</p></div> : <div className="space-y-2">{donorRanking.map((donor, index) => <div key={donor.donorId || donor.donor} className="grid grid-cols-[34px_44px_minmax(0,1fr)_auto_auto] items-center gap-3 rounded-2xl bg-muted/70 px-3 py-3 sm:px-4"><strong className={`text-center text-xl font-black ${index === 0 ? 'text-amber-400' : index === 1 ? 'text-slate-400' : index === 2 ? 'text-orange-500' : 'text-muted-foreground'}`}>{index + 1}</strong><span className="flex size-10 items-center justify-center rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 text-sm font-black text-white">{donor.donor.slice(0, 1)}</span><div className="min-w-0"><div className="flex min-w-0 items-center gap-2"><p className="truncate text-sm font-extrabold sm:text-base">{donor.donor}</p>{(donor.battleTotal || 0) > 0 && <Badge className="shrink-0 bg-cyan-100 text-cyan-800">대결미션</Badge>}{donor.manualBattle && <><Badge variant="outline">직접 입력</Badge><button type="button" disabled={busy} onClick={() => void deleteManualGift(donor.donor, 'battle')} aria-label={`${donor.donor} 대결미션 직접 입력 삭제`}><Trash2 className="size-3.5" /></button></>}{donor.manual && <><Badge variant="outline" className="shrink-0 border-violet-300 bg-violet-50 text-[10px] text-violet-700">직접 입력</Badge><button type="button" onClick={() => void deleteManualGift(donor.donor)} disabled={busy} className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={`${donor.donor} 직접 입력 삭제`} title="직접 입력 삭제"><Trash2 className="size-3.5" /></button></>}</div>{donor.donorId && <p className="truncate text-xs text-muted-foreground">@{donor.donorId}</p>}</div><strong className="whitespace-nowrap text-sm font-black text-amber-500 sm:text-base">{number.format(donor.total)}개{(donor.battleTotal || 0) > 0 && <small className="block text-right text-cyan-700">대결 {number.format(donor.battleTotal || 0)}개</small>}</strong><span className="w-12 text-right text-sm font-semibold text-muted-foreground">{number.format(donor.events)}회</span><DonorComments comments={donor.comments} lastMessage={donor.lastMessage} regularTotal={donor.regularTotal} missionTotal={donor.missionTotal} /></div>)}</div>}
            </div>
          </section> : <section><div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold">실시간 후원 피드</h2><span className={`flex items-center gap-1.5 text-xs font-semibold ${state.collecting ? 'text-emerald-600' : 'text-muted-foreground'}`}><span className={`size-2 rounded-full ${state.collecting ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-400'}`} /> {state.collecting ? 'LIVE' : '대기'}</span></div><div className="gift-feed-panel min-h-72 overflow-hidden rounded-[24px] border bg-card shadow-sm">{filteredGifts.length === 0 ? <div className="flex min-h-72 flex-col items-center justify-center px-6 text-center xl:min-h-[520px]"><span className="mb-4 flex size-14 items-center justify-center rounded-full bg-rose-500/10 text-rose-500"><Gift /></span><p className="font-bold">후원을 기다리고 있습니다</p><p className="mt-2 text-sm leading-6 text-muted-foreground">집계를 시작하면 SOOP에서 받은 별풍선이 들어오면 여기에 즉시 표시됩니다.</p></div> : <div className="gift-feed-scroll divide-y">{filteredGifts.map((gift) => <div key={gift.key} className="flex items-center gap-3 p-4"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-rose-500 to-orange-400 text-white"><Gift className="size-4" /></span><div className="min-w-0 flex-1"><div className="flex items-center gap-2"><p className="truncate text-sm font-bold">{gift.donor}</p>{gift.kind === 'battle' && <Badge className="shrink-0 bg-cyan-100 text-cyan-800">대결미션</Badge>}{gift.manual && <Badge variant="outline" className="border-violet-300 bg-violet-50 text-[10px] text-violet-700">직접 입력</Badge>}</div><p className="mt-0.5 truncate text-xs text-muted-foreground">{gift.broadcastName} · {formatTime(gift.at)}</p>{gift.message && <p className="mt-1 truncate text-xs font-semibold text-cyan-700">메시지: {gift.message}</p>}</div><strong className="text-base text-rose-500">+{number.format(gift.count)}</strong></div>)}</div>}</div></section>}
          <DonationExport broadcasts={broadcasts} donors={state.donors} selectedBjId={showBroadcasts ? selectedBjId : null} />
          <section><div className="mb-3"><h2 className="text-lg font-extrabold">순위별 직급 설정</h2><p className="mt-1 text-xs text-muted-foreground">TOTAL STAR와 대결미션, 외부공유 화면에 함께 표시됩니다.</p></div><div className="rounded-[24px] border bg-card p-4 shadow-sm"><form onSubmit={saveRankTitle} className="grid gap-2 sm:grid-cols-[100px_minmax(0,1fr)_auto]"><Input value={rankNumber} onChange={(event) => setRankNumber(event.target.value)} type="number" min="1" max="100" step="1" placeholder="순위" aria-label="적용할 순위" /><Input value={rankTitle} onChange={(event) => setRankTitle(event.target.value)} lang="ko" inputMode="text" autoCapitalize="off" autoCorrect="off" spellCheck={false} maxLength={20} placeholder="직급 이름 (예: 회장)" aria-label="직급 이름" /><Button type="submit">적용</Button></form><div className="mt-4 flex flex-wrap gap-2">{Object.entries(rankTitles).sort(([a], [b]) => Number(a) - Number(b)).map(([position, title]) => <span key={position} className="flex items-center gap-1.5 rounded-full border bg-muted/60 py-1 pl-3 pr-1.5 text-sm"><strong>{position}위</strong><span className={`rank-title-badge rank-title-${position}`} title={title}>{title}</span><button type="button" onClick={() => deleteRankTitle(position)} className="rounded-full p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive" aria-label={`${position}위 ${title} 삭제`}><X className="size-3.5" /></button></span>)}</div></div></section>
          </div>
          </div>
        </div>

      </div>
    </main>
  );
}
