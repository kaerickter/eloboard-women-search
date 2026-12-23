const el = id => document.getElementById(id);
const format = value => Number(value || 0).toLocaleString('ko-KR');
let state, selected = '', etag = '', all = false, battleRankBaseline = null, battleMovementEnabled = false;
function node(tag, text, cls) { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; }
function count(value) { const e = node('span', undefined, 'count'); const img = node('img'); img.src='/starwave/balloon-cluster.png'; img.alt=''; e.append(img,document.createTextNode(format(value))); return e; }
function empty(target, text) { target.replaceChildren(node('p', text, 'empty')); }
function setText(target, value) { value = String(value); if (target.textContent !== value) target.textContent = value; }
function updateTotal(id, value) {
  const target = el(id);
  if (target.dataset.value === String(value)) return;
  target.dataset.value = String(value);
  if (!target.firstElementChild) target.replaceChildren(count(value));
  else target.firstElementChild.lastChild.textContent = format(value);
}
function renderRanking(id, rows, field, movementBaseline = null) {
  const target=el(id);
  if (!rows.length) { if (!target.querySelector('.empty')) empty(target,'등록된 방송이 없습니다.'); return; }
  target.querySelector('.empty')?.remove();
  const existing=new Map([...target.children].map(row=>[row.dataset.bjId,row]));
  rows.forEach((b,i)=>{
    let row=existing.get(b.bjId);
    if (!row) {
      row=node('button',undefined,'rank-row'); row.type='button'; row.dataset.bjId=b.bjId;
      row.append(node('strong',''),node('span','','name'),node('span','','rank-title-badge'),count(0));
      row.onclick=()=>{ selected=b.bjId; el('details').classList.add('visible'); render(); };
    }
    existing.delete(b.bjId);
    row.classList.toggle('active',selected===b.bjId);
    const rankCell=row.children[0];
    const movement=movementBaseline?.[b.bjId] ? movementBaseline[b.bjId] - (i+1) : 0;
    const rankSignature=`${i+1}:${movement}`;
    if(rankCell.dataset.value!==rankSignature) {
      rankCell.dataset.value=rankSignature;
      rankCell.replaceChildren(node('span',String(i+1),'rank-number'));
      if(movement!==0) rankCell.append(node('span',movement>0 ? `▲${movement}` : `▼${Math.abs(movement)}`,movement>0 ? 'rank-move-up' : 'rank-move-down'));
    }
    setText(row.children[1],b.name);
    const title=state.rankTitles?.[String(i+1)] || '';
    row.children[2].className=`rank-title-badge rank-title-${i+1}`;
    setText(row.children[2],title);
    if(row.children[2].title!==title) row.children[2].title=title;
    const amount=format(b[field]);
    if(row.children[3].lastChild.textContent!==amount) row.children[3].lastChild.textContent=amount;
    if(target.children[i]!==row) target.insertBefore(row,target.children[i] || null);
  });
  for(const row of existing.values()) row.remove();
}
const modes=document.querySelectorAll('[data-mode]');
function remember(name,value){
  try{localStorage.setItem('starwave.viewer.'+name,value)}catch{}
}
function readSetting(name){
  try{return localStorage.getItem('starwave.viewer.'+name)}catch{return null}
}
function displayMode(mode){
  el('starPanel').hidden=mode==='battle';
  el('battlePanel').hidden=mode==='star';
  for(const group of el('sizes').children)group.hidden=el(group.dataset.panel).hidden;
  for(const b of modes)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
  clearPendingEffects();
}
for(const b of modes)b.onclick=()=>{displayMode(b.dataset.mode);remember('mode',b.dataset.mode)};
el('sizeToggle').onclick=()=>{
  const open=el('sizes').hidden;
  el('sizes').hidden=!open;
  el('sizeToggle').setAttribute('aria-expanded',String(open));
  el('sizeToggle').textContent=open?'크기 조절 닫기':'↔ 크기 조절';
};
for(const panel of [el('starPanel'),el('battlePanel')]){
  const group=node('fieldset');
  group.dataset.panel=panel.id;
  const reset=node('button','기본 크기');
  group.append(node('legend',panel.querySelector('h1').textContent),reset);
  el('sizes').append(group);
  const expand=el(panel.id==='starPanel'?'all':'battleAll');
  const sliders=[];
  function sync(){
    if(panel.hidden)return;
    for(const {axis,input,out} of sliders){
      const px=axis==='width'?panel.offsetWidth:panel.offsetHeight;
      input.value=px;
      out.textContent=axis==='height'&&panel.classList.contains('expanded')?'전체':px+'px';
      remember(panel.id+axis,panel.style[axis]);
    }
  }
  for(const [axis,name,min,max] of [['width','가로',330,1350],['height','세로',420,1800]]){
    const label=node('label',name),input=node('input'),out=node('output');
    Object.assign(input,{type:'range',min,max,step:10});
    label.append(input,out);group.append(label);
    sliders.push({axis,input,out});
    const saved=readSetting(panel.id+axis);
    if(/^\d+(\.\d+)?px$/.test(saved)&&parseFloat(saved)<=max)panel.style[axis]=saved;
    input.oninput=()=>{
      if(axis==='height'&&panel.classList.contains('expanded'))expand.click();
      panel.style[axis]=input.value+'px';
      sync();
    };
  }
  new ResizeObserver(sync).observe(panel);
  reset.onclick=()=>panel.querySelector('[data-step="0"]').click();
  let size=Number(readSetting(panel.id))||100;
  function scale(value){
    size=Math.max(60,Math.min(180,value));
    panel.style.zoom=size+'%';
    panel.querySelector('[data-step="0"]').textContent=size+'%';
  }
  scale(size);
  for(const button of panel.querySelectorAll('[data-step]'))button.onclick=()=>{
    const step=Number(button.dataset.step);
    if(!step){
      if(panel.classList.contains('expanded'))expand.click();
      panel.style.removeProperty('width');panel.style.removeProperty('height');sync();
    }
    scale(step?size+step:100);
    remember(panel.id,size);
  };
}
function render() {
  el('status').textContent = !state.online ? '집계 서버 연결 끊김 · 마지막 수신 결과입니다' : state.collecting ? '실시간 집계 중 · 보기 전용' : '집계 대기 중 · 보기 전용';
  const broadcasts = [...state.broadcasts].sort((a,b) => b.total - a.total || a.name.localeCompare(b.name));
  updateTotal('total', broadcasts.reduce((sum,b) => sum + b.total,0));
  if (!broadcasts.some(b => b.bjId === selected)) selected = '';
  renderRanking('ranking', broadcasts, 'total');
  const battleRows = [...broadcasts].sort((a,b) => (b.battleTotal || 0) - (a.battleTotal || 0) || a.name.localeCompare(b.name));
  updateTotal('battleTotal', battleRows.reduce((sum,b) => sum + (b.battleTotal || 0),0));
  renderRanking('battleRanking', battleRows, 'battleTotal', state.battleEffects ? battleRankBaseline : null);
  const broadcast = broadcasts.find(b => b.bjId === selected);
  el('donorTitle').textContent = broadcast ? broadcast.name + ' · 후원자 순위' : '후원자 순위';
  const donors = [...(state.donors[selected] || [])].sort((a,b) => (b.total + (b.battleTotal || 0)) - (a.total + (a.battleTotal || 0)));
  el('donors').replaceChildren(...donors.map((d,i) => {
    const row = node('div', undefined, 'row'); const label = node('div', d.donor, 'name');
    if (d.battleTotal > 0) { label.append(node('span','대결미션','battle-badge'),node('div','대결 선물 '+format(d.battleTotal)+'개','sub')); }
    label.append(node('div', `${format(d.events)}회${d.manual ? ' · 직접 입력' : ''}`, 'sub'));
    row.append(node('strong', i+1),label,count(d.total)); return row;
  }));
  if (!donors.length) empty(el('donors'), selected ? '아직 후원이 없습니다.' : '왼쪽에서 방송인을 선택해 주세요.');
  el('feed').replaceChildren(...state.gifts.filter(g => !selected || g.bjId === selected).map(g => {
    const row = node('div', undefined, 'row'); const label = node('div');
    label.append(node('p', `${g.donor} → ${g.broadcastName}`),node('p', new Date(g.at).toLocaleTimeString('ko-KR') + (g.manual ? ' · 직접 입력' : ''), 'sub'));
    row.append(label,count(g.count)); return row;
  }));
  if (!el('feed').children.length) empty(el('feed'), '아직 후원이 없습니다.');
}
el('all').onclick = () => { all = !all; el('starPanel').classList.toggle('expanded',all); el('all').textContent = all ? '스크롤 보기' : '전체 보기'; };
el('battleAll').onclick=()=>{const expanded=el('battlePanel').classList.toggle('expanded');el('battleAll').textContent=expanded?'스크롤 보기':'전체 보기';};
el('showDetails').onclick = () => el('details').classList.toggle('visible');
let seen = null, effectTimer, battleSeen = null, battleEffectTimer, battleWasOnline = false, needsEffectBaseline = false;
const giftEffectQueue=[], battleEffectQueue=[];
function clearPendingEffects() {
  giftEffectQueue.length=0;
  battleEffectQueue.length=0;
  clearTimeout(effectTimer);
  clearTimeout(battleEffectTimer);
  el('giftEffect')?.remove();
  el('battleGiftEffect')?.remove();
}
function baselineEffects() {
  seen=new Set((state.gifts || []).map(g=>g.key));
  battleSeen=new Set((state.battleGifts || []).map(g=>g.key));
  battleWasOnline=Boolean(state.online);
  needsEffectBaseline=false;
}
function addEffectImage(overlay) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const img=node('img'); img.src='/starwave/balloon-burst-user.gif'; img.alt=''; img.onerror=()=>img.remove(); overlay.append(img);
}
function showGiftEffect(gift) {
  if (!gift || document.hidden || el('giftEffect')) return;
  const overlay=node('div',undefined,'effect'); overlay.id='giftEffect'; addEffectImage(overlay);
  const copy=node('div',undefined,'effect-copy'); copy.append(node('h2',gift.broadcastName),node('strong','+'+format(gift.count)),node('p',gift.donor+'님의 후원')); overlay.append(copy); el('starPanel').append(overlay);
  clearTimeout(effectTimer); effectTimer=setTimeout(() => { overlay.remove(); showGiftEffect(giftEffectQueue.shift()); },gift.count>=1000?5000:2400);
}
function showBattleEffect(gift) {
  if (!gift || document.hidden || el('battlePanel').hidden || el('battleGiftEffect')) return;
  const panel=el('battlePanel'), list=el('battleRanking');
  const rows=[...list.children].filter(row => row.classList.contains('rank-row')).slice(0,3);
  const height=Math.min(panel.clientHeight,list.offsetTop + rows.reduce((sum,row) => sum + row.getBoundingClientRect().height,0));
  const overlay=node('div',undefined,'effect battle-finale'); overlay.id='battleGiftEffect'; overlay.style.height=`${Math.max(260,height)}px`;
  addEffectImage(overlay);
  const broadcast=state.broadcasts.find(b=>b.bjId===gift.bjId);
  const copy=node('div',undefined,'effect-copy'); copy.append(node('p','대결미션 마감 응원','effect-label'),node('h2',broadcast?.name || '방송인'),node('strong','+'+format(gift.count)),node('p',gift.donor+'님의 선물')); overlay.append(copy); panel.append(overlay);
  clearTimeout(battleEffectTimer); battleEffectTimer=setTimeout(() => { overlay.remove(); playNextBattleEffect(); },gift.count >=1000 ? 5000 : 2400);
}
function playNextBattleEffect() {
  if (!document.hidden && !el('battlePanel').hidden && !el('battleGiftEffect')) showBattleEffect(battleEffectQueue.shift());
}
function effects() {
  if (needsEffectBaseline || document.hidden || !state.online || !battleWasOnline) {
    clearPendingEffects();
    baselineEffects();
    return;
  }
  const gifts=state.gifts || [];
  if (seen === null) seen=new Set(gifts.map(g=>g.key));
  else {
    const incoming=gifts.filter(g=>!seen.has(g.key));
    seen=new Set(gifts.map(g=>g.key));
    if (incoming.length && state.online && !document.hidden && !el('starPanel').hidden) giftEffectQueue.push(...incoming.sort((a,b)=>a.at.localeCompare(b.at)));
    if (!el('giftEffect')) showGiftEffect(giftEffectQueue.shift());
  }

  const battleGifts=state.battleGifts || [];
  const nextBattleSeen=new Set(battleGifts.map(g=>g.key));
  const battleIncoming=battleGifts.filter(g=>!battleSeen?.has(g.key) && !g.manual).sort((a,b)=>a.at.localeCompare(b.at));
  const battleReady=battleSeen !== null && battleWasOnline;
  battleSeen=nextBattleSeen;
  battleWasOnline=Boolean(state.online);
  if (!state.battleEffects || !state.online) { battleEffectQueue.length=0; el('battleGiftEffect')?.remove(); return; }
  if (!el('battlePanel').hidden && battleReady && battleIncoming.length) battleEffectQueue.push(...battleIncoming);
  playNextBattleEffect();
}
document.addEventListener('visibilitychange',()=>{
  if (document.hidden) { clearPendingEffects(); needsEffectBaseline=true; }
});
async function refresh() {
  try {
    const response = await fetch('./api/view', { headers: etag ? { 'If-None-Match': etag } : {}, cache: 'no-store', signal: AbortSignal.timeout(8000) });
    if (response.status !== 304) { if (!response.ok) throw new Error(); state = await response.json(); etag = response.headers.get('etag') || '';
      const battleRows=[...state.broadcasts].sort((a,b)=>(b.battleTotal||0)-(a.battleTotal||0)||a.name.localeCompare(b.name));
      if(state.battleEffects && !battleMovementEnabled) battleRankBaseline=Object.fromEntries(battleRows.map((broadcast,index)=>[broadcast.bjId,index+1]));
      else if(!state.battleEffects) battleRankBaseline=null;
      battleMovementEnabled=Boolean(state.battleEffects);
      render(); effects(); }
    else if (state) { if (needsEffectBaseline) baselineEffects(); el('status').textContent = !state.online ? '집계 서버 연결 끊김 · 마지막 수신 결과입니다' : state.collecting ? '실시간 집계 중 · 보기 전용' : '집계 대기 중 · 보기 전용'; }
    el('notice').textContent = '';
  } catch { clearPendingEffects(); needsEffectBaseline=true; el('status').textContent = '공유 연결 끊김 · 마지막 수신 결과입니다'; el('notice').textContent = '공유 주소 연결을 확인해 주세요. 연결이 복구되면 최신 집계를 표시합니다.'; }
  setTimeout(refresh, document.hidden ? 2000 : 500);
}
const savedMode=readSetting('mode');
displayMode(['both','battle'].includes(savedMode)?savedMode:'star');
void refresh();
