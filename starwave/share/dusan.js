const el = id => document.getElementById(id);
const fmt = value => Number(value || 0).toLocaleString('ko-KR');
let snapshot = null, etag = '', previous = null, previousRound = '';
const pendingEffects = new Map();
function clock(end) {
  const seconds = Math.max(0, Math.floor((Date.parse(end) - Date.now()) / 1000));
  return `${String(Math.floor(seconds / 3600)).padStart(2, '0')}:${String(Math.floor(seconds % 3600 / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
}
function crown(place) {
  if (place > 3) return String(place);
  const [top, main, shade, jewel] = [
    ['#fff6a1','#f6b900','#b97800','#fff3b8'],
    ['#ffffff','#c7d1e4','#8491ac','#f8fcff'],
    ['#ffd8a4','#cd824b','#8a4b2f','#ffe6c7'],
  ][place - 1];
  return `<svg class="crown" viewBox="0 0 44 44" role="img" aria-label="${place}위 왕관"><path d="M4 13 12 19 22 6 32 19 40 13 36 32 8 32Z" fill="${main}" stroke="${shade}" stroke-width="2" stroke-linejoin="round"/><path d="M4 13 12 19 22 6 22 29 8 29Z" fill="${top}" opacity=".65"/><path d="M22 6 32 19 40 13 36 29 22 29Z" fill="${shade}" opacity=".35"/><path d="M8 30h28v7H8z" fill="${main}" stroke="${shade}" stroke-width="2"/><circle cx="4" cy="12" r="2.5" fill="${jewel}"/><circle cx="22" cy="6" r="3" fill="${jewel}"/><circle cx="40" cy="12" r="2.5" fill="${jewel}"/><path d="m22 17 4 5-4 5-4-5z" fill="${jewel}" stroke="${shade}"/><text x="22" y="36" text-anchor="middle" fill="#292040" font-size="8" font-weight="900">${place}</text></svg>`;
}
function render() {
  if (!snapshot) return;
  const dusan = snapshot.dusan || {};
  if (dusan.id !== previousRound) { previous = null; previousRound = dusan.id || ''; pendingEffects.clear(); }
  const levels = dusan.levels || {};
  el('total').textContent = `총 ${fmt(dusan.total)}개`;
  el('timer').textContent = dusan.endsAt ? clock(dusan.endsAt) : '05:00:00';
  el('status').textContent = !snapshot.online ? '집계 서버 연결 끊김 · 마지막 결과' : !dusan.startedAt ? '두산 시작 대기' : dusan.active && Date.now() < Date.parse(dusan.endsAt) ? '실시간 두산 진행 중 · 보기 전용' : '두산 마감 · 보기 전용';
  const broadcasts = snapshot.broadcasts || [];
  const ids = [...new Set([...broadcasts.map(b => b.bjId), ...Object.keys(levels)])];
  const rows = ids.map((bjId, order) => ({ bjId, order, name: broadcasts.find(b => b.bjId === bjId)?.name || levels[bjId]?.name || bjId, profile: broadcasts.find(b => b.bjId === bjId)?.profile || '', level: levels[bjId]?.level || 0, manual: levels[bjId]?.manual })).sort((a,b) => b.level - a.level || a.order - b.order);
  if (previous) for (const item of rows) {
    const from = previous[item.bjId] || 0;
    if (item.manual || item.level <= from) continue;
    const queue = pendingEffects.get(item.bjId) || [];
    for (let level = Math.max(from + 1, item.level - 23); level <= item.level; level++) queue.push({ level });
    if (queue.length > 24) queue.splice(0, queue.length - 24);
    pendingEffects.set(item.bjId, queue);
  }
  const list = el('ranking');
  const existing = new Map([...list.children].filter(row => row.dataset.bjId).map(row => [row.dataset.bjId,row]));
  rows.forEach((item,index) => {
    let row = existing.get(item.bjId);
    if (!row) {
      row = document.createElement('div'); row.className = 'row'; row.dataset.bjId = item.bjId;
      for (const cls of ['rank','avatar','person','level']) { const part=document.createElement('span'); part.className=cls; row.append(part); }
    }
    existing.delete(item.bjId);
    const rank = row.children[0], avatar = row.children[1];
    if (rank.dataset.place !== String(index + 1)) { rank.innerHTML = crown(index + 1); rank.dataset.place = String(index + 1); }
    if (avatar.dataset.profile !== item.profile) {
      avatar.dataset.profile = item.profile;
      avatar.replaceChildren();
      if (item.profile) {
        const image = document.createElement('img'); image.alt = '';
        image.onerror = () => { avatar.textContent = item.name.slice(0,1); };
        image.src = item.profile; avatar.append(image);
      } else avatar.textContent = item.name.slice(0,1);
    } else if (!item.profile && avatar.textContent !== item.name.slice(0,1)) avatar.textContent = item.name.slice(0,1);
    const values = [item.name, `${fmt(item.level)} 두산${item.manual ? ' · 보정' : ''}`];
    values.forEach((value,i) => { if (row.children[i+2].textContent !== value) row.children[i+2].textContent = value; });
    if (previous && item.level > (previous[item.bjId] || 0)) { row.classList.remove('flash'); void row.offsetWidth; row.classList.add('flash'); }
    if (list.children[index] !== row) list.insertBefore(row,list.children[index] || null);
  });
  for (const row of existing.values()) row.remove();
  previous = Object.fromEntries(rows.map(row => [row.bjId,row.level]));
  if (!rows.length && !list.querySelector('.empty')) { const empty=document.createElement('p'); empty.className='empty'; empty.textContent='등록된 방송인이 없습니다.'; list.append(empty); }
  else if (rows.length) list.querySelector('.empty')?.remove();
}
async function refresh() {
  try {
    const response = await fetch('./api/view', { headers: etag ? { 'If-None-Match': etag } : {}, cache: 'no-store', signal: AbortSignal.timeout(7000) });
    if (response.status !== 304) { if (!response.ok) throw new Error(); snapshot = await response.json(); etag = response.headers.get('etag') || ''; }
    render();
  } catch { el('status').textContent = '공유 연결 끊김 · 마지막 결과'; }
  setTimeout(refresh, document.hidden ? 2000 : 1000);
}
void refresh();
setInterval(() => { if (snapshot) el('timer').textContent = snapshot.dusan?.endsAt ? clock(snapshot.dusan.endsAt) : '05:00:00'; }, 1000);
setInterval(() => {
  const rows = [...el('ranking').children];
  for (const [bjId, queue] of pendingEffects) {
    const event = queue.shift();
    if (!queue.length) pendingEffects.delete(bjId);
    const row = rows.find(item => item.dataset.bjId === bjId);
    if (!event || !row) continue;
    row.querySelector('.dusan-step')?.remove();
    const badge = document.createElement('span');
    badge.className = 'dusan-step'; badge.setAttribute('role', 'status');
    badge.textContent = `+${fmt(event.level)} 두산`;
    row.append(badge);
    setTimeout(() => badge.remove(), 900);
  }
}, 600);
