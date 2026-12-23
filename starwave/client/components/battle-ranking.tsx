'use client';
import { useEffect, useRef, useState } from 'react';

type Broadcast = { bjId: string; name: string; battleTotal?: number };
export type BattleGift = { key: string; bjId: string; donor: string; count: number; at: string; manual?: boolean };
export function BattleRanking({ broadcasts, rankTitles, selected, onSelect, gifts, effectsEnabled, online }: { broadcasts: Broadcast[]; rankTitles: Record<string,string>; selected: string | null; onSelect: (id: string) => void; gifts: Record<string, BattleGift>; effectsEnabled: boolean; online: boolean }) {
  const [all, setAll] = useState(false);
  const [effect, setEffect] = useState<BattleGift | null>(null);
  const [baselineRanks, setBaselineRanks] = useState<Record<string, number>>({});
  const seen = useRef<Set<string> | null>(null);
  const effectQueue = useRef<BattleGift[]>([]);
  const wasEnabled = useRef(false);
  const wasOnline = useRef(false);
  const wasMovementEnabled = useRef(false);
  const panel = useRef<HTMLElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [effectHeight, setEffectHeight] = useState(340);
  useEffect(() => {
    if (effectsEnabled && !wasMovementEnabled.current) {
      const startingRows = [...broadcasts].sort((a,b) => (b.battleTotal || 0) - (a.battleTotal || 0) || a.name.localeCompare(b.name));
      setBaselineRanks(Object.fromEntries(startingRows.map((broadcast, index) => [broadcast.bjId, index + 1])));
    } else if (!effectsEnabled && wasMovementEnabled.current) setBaselineRanks({});
    wasMovementEnabled.current = effectsEnabled;
  }, [effectsEnabled, broadcasts]);
  useEffect(() => {
    const entries = Object.values(gifts);
    const nextSeen = new Set(entries.map(g => g.key));
    const incoming = entries.filter(g => !seen.current?.has(g.key) && !g.manual && Date.now() - Date.parse(g.at) < 10000).sort((a,b) => a.at.localeCompare(b.at));
    const ready = seen.current !== null && wasEnabled.current && wasOnline.current;
    seen.current = nextSeen;
    wasEnabled.current = effectsEnabled;
    wasOnline.current = online;
    if (!effectsEnabled || !online) { effectQueue.current = []; setEffect(null); return; }
    // Enabling or reconnecting never replays old gifts or manual corrections.
    if (ready && incoming.length) effectQueue.current.push(...incoming);
    if (!effect && effectQueue.current.length) setEffect(effectQueue.current.shift() || null);
  }, [gifts, effectsEnabled, online, effect]);
  useEffect(() => {
    if (!effect) return;
    const timer = setTimeout(() => setEffect(null), effect.count >= 1000 ? 5000 : 2400);
    return () => clearTimeout(timer);
  }, [effect]);
  useEffect(() => {
    if (!panel.current || !list.current) return;
    const measure = () => {
      const p = panel.current!, l = list.current!;
      const firstThree = Array.from(l.children).slice(0,3);
      setEffectHeight(Math.min(p.clientHeight, l.offsetTop + firstThree.reduce((sum,row) => sum + row.getBoundingClientRect().height,0)));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(panel.current); observer.observe(list.current);
    measure();
    return () => observer.disconnect();
  }, [broadcasts, all]);
  const rows = [...broadcasts].sort((a,b) => (b.battleTotal || 0) - (a.battleTotal || 0) || a.name.localeCompare(b.name));
  const format = (n: number) => n.toLocaleString('ko-KR');
  return <aside ref={panel} className={`rank-panel relative min-w-0 rounded-[24px] border bg-card shadow-lg ${all ? 'rank-panel-all' : 'rank-panel-scroll'}`}>
    <div className="rank-header px-4 py-5 text-center text-white">
      <h2 className="text-sm font-black tracking-widest text-cyan-200">대결미션</h2>
      <div className="my-1 flex items-center justify-center gap-2"><img src="/balloon-cluster.png" alt="" className="size-10 rounded-full bg-white"/><strong className="text-4xl font-black text-cyan-200">{format(rows.reduce((s,b) => s + (b.battleTotal || 0),0))}</strong><span>개</span></div>
      <p className="text-xs text-cyan-100">수신된 선물 기준 · 최종 정산액 아님</p>
    </div>
    <div className="rank-view-controls"><span>크기 조절 · 별도 집계</span><button onClick={() => setAll(!all)} className={all ? 'active' : ''}>{all ? '스크롤 보기' : '전체 보기'}</button></div>
    <p className="border-b px-3 py-2 text-[11px] text-muted-foreground">도전미션과 별개입니다. 이전 수신 기록은 일부만 복원될 수 있습니다.</p>
    <div ref={list} className={`rank-list ${all ? 'rank-list-all' : 'rank-list-scroll'}`}>
      {rows.map((b,i) => {
        const movement = effectsEnabled && baselineRanks[b.bjId] ? baselineRanks[b.bjId] - (i + 1) : 0;
        return <button key={b.bjId} onClick={() => onSelect(b.bjId)} className={`rank-row grid w-full grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-2 border-b px-3 py-3 text-left ${i === 0 ? 'rank-first' : i === 1 ? 'rank-second' : i === 2 ? 'rank-third' : ''} ${selected === b.bjId ? 'ring-2 ring-inset ring-primary' : ''}`}>
          <strong className="grid grid-cols-[28px_32px] items-center whitespace-nowrap text-xl"><span className="text-center">{i+1}</span>{movement !== 0 && <span className={`text-left text-xs font-black ${movement > 0 ? 'text-red-600' : 'text-blue-600'}`}>{movement > 0 ? `▲${movement}` : `▼${Math.abs(movement)}`}</span>}</strong><span className="min-w-0"><span className="block truncate text-base font-extrabold">{b.name}</span>{rankTitles[String(i+1)] && <span className={`rank-title-badge rank-title-${i+1}`} title={rankTitles[String(i+1)]}>{rankTitles[String(i+1)]}</span>}</span><strong className="whitespace-nowrap text-base text-cyan-700">{format(b.battleTotal || 0)}</strong>
        </button>;
      })}
      {!rows.length && <p className="p-6 text-center text-sm text-muted-foreground">방송을 등록하면 순위가 표시됩니다.</p>}
    </div>
    {effectsEnabled && online && effect && <div className="battle-finale-effect" style={{ height: effectHeight }} role="status" aria-live="polite">
      <img src="/balloon-burst-user.gif" alt="" className="battle-finale-art" />
      <div className="battle-finale-copy"><span className="text-sm font-bold text-cyan-200">대결미션 마감 응원</span><strong className="block truncate text-2xl font-black">{broadcasts.find(b => b.bjId === effect.bjId)?.name || '방송인'}</strong><strong className="my-2 block text-4xl font-black text-yellow-200">+{format(effect.count)}</strong><span className="block truncate text-sm">{effect.donor}님의 선물</span></div>
    </div>}
  </aside>;
}
