import WebSocket from 'ws';
import { applyMission, accountingView, nearbyChat } from './mission-accounting.mjs';
import { applyBattle, manualBattle } from './battle-accounting.mjs';
import { applyDusanGift, dusanView, finishDusan, setDusanLevel, startDusan } from './dusan-accounting.mjs';

const liveApiUrl = process.env.STARWAVE_LIVE_API_URL || 'https://live.sooplive.co.kr/afreeca/player_live_api.php';
const searchApiUrl = process.env.STARWAVE_SEARCH_API_URL || 'https://sch.sooplive.co.kr/api.php';
const HEADER_START = String.fromCharCode(29);
const HEADER_DIVIDER = String.fromCharCode(9);
const BODY_DIVIDER = String.fromCharCode(12);
const ZERO_UUID = '00000000-0000-0000-0000-000000000000';
const sockets = new Map();
const reconnectTimers = new Map();
const connecting = new Map();

const OFFLINE_RETRY_MS = Number(process.env.STARWAVE_OFFLINE_RETRY_MS || 30000);
const ERROR_RETRY_MS = 15000;


let state, changed, version=0;
export function init(saved,notify) {
  state=saved;
  changed=notify;
  for (const b of state.broadcasts) b.status='stopped';
  if(state.collecting) startCollecting(false);
}
export function snapshot(){return {...accountingView(state),dusan:dusanView(state.dusan)}}
export function revision(){return version}
export function publish(save=true){version++;if(save)changed()}
export function shutdown(){
  state.collecting=false;
  connecting.clear();
  for(const id of reconnectTimers.values()) clearTimeout(id);
  reconnectTimers.clear();
  for(const socket of sockets.values())socket.terminate();
  sockets.clear();
}
function updateBroadcast(bjId, patch) {
  state.broadcasts = state.broadcasts.map((item) => item.bjId === bjId ? { ...item, ...patch } : item);
  publish(false);
}

function manualDonorKey(donor) {
  return `manual:${String(donor).trim().toLocaleLowerCase('ko')}`;
}

function extractGiftMessage(fields, ignoredValues) {
  const ignored = new Set(ignoredValues.map((value) => String(value || '').trim().toLocaleLowerCase('ko')).filter(Boolean));
  const noise = /^(?:0|1|-1|true|false|null|undefined|별풍선|선물|balloon|gift|anonymous|guest)$/i;
  const candidates = fields.map((value, index) => ({ value: String(value || '').trim(), index })).filter(({ value }) => value && value.length <= 200 && !ignored.has(value.toLocaleLowerCase('ko')) && !noise.test(value) && !/^\d+$/.test(value) && !/^[0-9a-f-]{32,}$/i.test(value) && !/^https?:\/\//i.test(value) && !/[={}[\]<>]/.test(value));
  const scored = candidates.map((candidate) => {
    let score = 0;
    if (/[가-힣]/.test(candidate.value)) score += 6;
    if (/\s/.test(candidate.value)) score += 2;
    if (/[!?,.~♡♥]/.test(candidate.value)) score += 1;
    if (/^[a-z0-9_]+$/i.test(candidate.value)) score -= 4;
    if (candidate.value.length >= 2 && candidate.value.length <= 80) score += 1;
    return { ...candidate, score };
  }).sort((a, b) => b.score - a.score || b.index - a.index);
  return scored[0]?.score >= 5 ? scored[0].value : '';
}

function recordGift({ bjId, donorId = '', donor, count, manual = false, message = '' }) {
  const now = new Date().toISOString();
  const safeDonor = String(donor || donorId || '익명').trim() || '익명';
  const key = `${bjId}:${now}:${manual ? 'manual' : donorId}:${count}:${Math.random().toString(36).slice(2, 8)}`;
  state.broadcasts = state.broadcasts.map((item) => item.bjId === bjId ? { ...item, total: item.total + count, events: item.events + 1, lastGiftAt: now } : item);
  const broadcast = state.broadcasts.find((item) => item.bjId === bjId);
  state.gifts = [{ key, bjId, broadcastName: broadcast?.name || bjId, donor: safeDonor, donorId, count, at: now, manual, message }, ...state.gifts].slice(0, 1000);
  const donorKey = manual ? manualDonorKey(safeDonor) : donorId || safeDonor || 'anonymous';
  state.donors[bjId] ||= {};
  const previousDonor = state.donors[bjId][donorKey] || { donorId, donor: safeDonor, total: 0, events: 0, manual };
  state.donors[bjId][donorKey] = { ...previousDonor, donor: safeDonor, total: previousDonor.total + count, events: previousDonor.events + 1, lastGiftAt: now, lastMessage: message || previousDonor.lastMessage || '', manual: Boolean(previousDonor.manual || manual) };
  if (message) state.donors[bjId][donorKey].comments = [{ text: message, at: now, count, giftKey: key, source: 'gift-candidate' }, ...(previousDonor.comments || [])].slice(0, 50);
  if (!manual) applyDusanGift(state, { bjId, count, key, donor: safeDonor, at: now });
  publish();
}

function makePacket(serviceCode, fields = []) {
  const body = Buffer.from(BODY_DIVIDER + fields.map(String).join(BODY_DIVIDER) + BODY_DIVIDER, 'utf8');
  const header = Buffer.from(HEADER_START + HEADER_DIVIDER + String(serviceCode).padStart(4, '0') + String(body.length).padStart(6, '0') + '00' + ZERO_UUID, 'utf8');
  return Buffer.concat([header, body]);
}

function parsePacket(data) {
  const buffer = Buffer.from(data);
  const header = buffer.subarray(0, 50).toString('utf8');
  const serviceCode = Number(header.slice(2, 6));
  const bodyLength = Number(header.slice(6, 12));
  const retCode = Number(header.slice(12, 14));
  const fields = buffer.subarray(50, 50 + bodyLength).toString('utf8').split(BODY_DIVIDER).slice(1, -1);
  return { serviceCode, retCode, fields };
}

async function getLiveInfo(bjId) {
  const body = new URLSearchParams({ bid: bjId, bno: '0', type: 'live', player_type: 'html5', stream_type: 'common', quality: 'HD', mode: 'landing', from_api: '0' });
  const response = await fetch(liveApiUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded; charset=UTF-8', origin: 'https://play.sooplive.co.kr', referer: `https://play.sooplive.co.kr/${bjId}` },
    body,
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('SOOP 방송 상태 확인에 연결하지 못했습니다.');
  const payload = await response.json();
  const info = payload.CHANNEL || payload.channel || payload;
  if (String(info.RESULT) === '0') throw new BroadcastOfflineError();
  if (Number(info.RESULT) !== 1 || !(Number(info.BNO)>0)) throw Error('방송 번호 확인 실패');
  if (!info.CHATNO || !info.FTK) throw new Error('생방송 채팅 연결 정보가 아직 준비되지 않았습니다.');
  return info;
}

class BroadcastOfflineError extends Error {}

function safeProfile(value) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' && url.hostname === 'profile.img.sooplive.com' ? url.href : '';
  } catch { return ''; }
}

async function searchStreamers(keyword) {
  const query = new URLSearchParams({ l: 'DF', m: 'bjSearch', v: '3.0', w: 'webk', szKeyword: keyword, nPageNo: '1', nListCnt: '10', tab: 'bj', szOrder: 'score' });
  const response = await fetch(`${searchApiUrl}?${query}`, {
    headers: { accept: 'application/json, text/plain, */*', origin: 'https://www.sooplive.com', referer: 'https://www.sooplive.com/' },
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error('SOOP 검색에 연결하지 못했습니다.');
  const payload = JSON.parse(await response.text());
  const results = Array.isArray(payload.DATA) ? payload.DATA : [];
  return results.map((item) => ({
    bjId: String(item.user_id || ''),
    name: String(item.user_nick || item.station_name || item.user_id || ''),
    stationName: String(item.station_name || ''),
    profile: safeProfile(item.station_logo),
    isLive: Number(item.broad_no || 0) > 0,
    broadNo: Number(item.broad_no || 0),
    title: String(item.station_title || ''),
  })).filter((item) => item.bjId);
}

function scheduleReconnect(bjId, delay) {
  if (!state.collecting || !state.broadcasts.some((item) => item.bjId === bjId)) return;
  if (reconnectTimers.has(bjId)) clearTimeout(reconnectTimers.get(bjId));
  reconnectTimers.set(bjId, setTimeout(() => {
    reconnectTimers.delete(bjId);
    void connectBroadcast(bjId);
  }, delay));
}

// A chat socket can remain open after a broadcaster switches to a new room.
function watchRoom(bjId, socket, info) {
  let timer, offline=false;
  const current=()=>state.collecting && sockets.get(bjId)===socket && socket.readyState===WebSocket.OPEN;
  function schedule(ms){
    timer=setTimeout(check,ms);
  }
  async function check(){
    if(!current())return;
    let next;
    try {
      next=await getLiveInfo(bjId);
    } catch(error) {
      if(!current())return;
      // Never disconnect a healthy room on a transient lookup failure.
      if(!(error instanceof BroadcastOfflineError)){offline=false;return schedule(30000)}
      if(!offline){offline=true;return schedule(5000)}
      sockets.delete(bjId);
      socket.terminate();
      updateBroadcast(bjId,{status:'waiting',broadNo:0,error:undefined});
      scheduleReconnect(bjId,OFFLINE_RETRY_MS);
      return;
    }
    if(!current())return;
    offline=false;
    if(String(next.BNO)===String(info.BNO) && String(next.CHATNO)===String(info.CHATNO))return schedule(30000);
    // Invalidate callbacks from the old room before accepting the new one.
    sockets.delete(bjId);
    socket.terminate();
    void connectBroadcast(bjId,next);
  }
  socket.once('close',()=>clearTimeout(timer));
  schedule(5000+Math.floor(Math.random()*25000));
}

async function connectBroadcast(bjId, freshInfo) {
  if (!state.collecting || sockets.has(bjId) || connecting.has(bjId)) return;
  const attempt=Symbol();
  connecting.set(bjId,attempt);
  updateBroadcast(bjId, { status: 'connecting', broadNo:0, error: undefined });
  try {
    const info = freshInfo ?? await getLiveInfo(bjId);
    if (connecting.get(bjId)!==attempt || !state.collecting || !state.broadcasts.some((item) => item.bjId === bjId)) return;
    const domain = info.CHDOMAIN || info.CHIP;
    const port = info.CHPT ? `:${Number(info.CHPT) + 1}` : '';
    const url = `wss://${domain}${port}/Websocket/${info.BJID || bjId}`;
    const socket = new WebSocket(url, 'chat', { origin: 'https://play.sooplive.co.kr', handshakeTimeout: 12000, headers: { referer: `https://play.sooplive.co.kr/${bjId}/${info.BNO}` } });
    sockets.set(bjId, socket);
    let keepalive;
    let joined=false;
    const joinDeadline=setTimeout(()=>socket.terminate(),20000);

    socket.on('open', () => {
      setTimeout(() => socket.readyState === WebSocket.OPEN && socket.send(makePacket(1, [info.FTK, '', 16])), 1000);
      keepalive = setInterval(() => socket.readyState === WebSocket.OPEN && socket.send(makePacket(0)), 60000);
    });
    socket.on('message', (data) => {
      if(sockets.get(bjId)!==socket||!state.collecting)return;
      const packet = parsePacket(data);
      if (packet.serviceCode === 121) {
        try { const event = JSON.parse(packet.fields[0]); if (applyMission(state, bjId, event) || applyBattle(state, bjId, event)) publish(); } catch {}
        return;
      }
      if (packet.serviceCode === 5) { if (nearbyChat(state, bjId, packet.fields)) publish(); return; }
      if (packet.serviceCode === 1) {
        socket.send(makePacket(2, [info.CHATNO, info.FTK, 0, '', 'pver=2&access_system=html5&mode=landing']));
        return;
      }
      if (packet.serviceCode === 2 && packet.retCode === 0) {
        if(joined)return;
        joined=true;
        clearTimeout(joinDeadline);
        watchRoom(bjId,socket,info);
        updateBroadcast(bjId, { status: 'connected', broadNo: Number(info.BNO), name: info.BJNICK || info.BJID || bjId, title: info.TITLE || 'SOOP LIVE', error: undefined });
        return;
      }
      let donorId, donor, count;
      if (packet.serviceCode === 18 || packet.serviceCode === 33) {
        donorId = packet.fields[1]; donor = packet.fields[2]; count = Number(packet.fields[3]);
      } else if (packet.serviceCode === 105) {
        donorId = packet.fields[2]; donor = packet.fields[3]; count = Number(packet.fields[4]);
      } else return;
      if (!Number.isFinite(count) || count <= 0) return;
      const message = extractGiftMessage(packet.fields, [donorId, donor, count, bjId, info.BJNICK, info.BJID]);
      recordGift({ bjId, donorId: donorId || '', donor: donor || donorId || '익명', count, message });
    });
    socket.on('error', (error) => sockets.get(bjId)===socket && updateBroadcast(bjId, { status: 'error', error: error.message }));
    socket.on('close', () => {
      clearTimeout(joinDeadline);
      clearInterval(keepalive);
      if(sockets.get(bjId)!==socket)return;
      sockets.delete(bjId);
      if (!state.collecting || !state.broadcasts.some((item) => item.bjId === bjId)) return;
      updateBroadcast(bjId, { status: 'reconnecting' });
      scheduleReconnect(bjId, 4000);
    });
  } catch (error) {
    if(connecting.get(bjId)!==attempt)return;
    if (!state.collecting || !state.broadcasts.some((item) => item.bjId === bjId)) return;
    const offline = error instanceof BroadcastOfflineError;
    updateBroadcast(bjId, offline ? { status: 'waiting', broadNo: 0, error: undefined } : { status: 'error', error: error instanceof Error ? error.message : '연결 오류' });
    scheduleReconnect(bjId, offline ? OFFLINE_RETRY_MS : ERROR_RETRY_MS);
  } finally {
    if(connecting.get(bjId)===attempt)connecting.delete(bjId);
  }
}

function startCollecting(save=true) {
  state.collecting = true;
  publish(save);
  for (const broadcast of state.broadcasts) connectBroadcast(broadcast.bjId);
}

function stopCollecting() {
  state.collecting = false;
  connecting.clear();
  for (const timer of reconnectTimers.values()) clearTimeout(timer);
  reconnectTimers.clear();
  for (const socket of sockets.values()) socket.close(1000, 'collection stopped');
  sockets.clear();
  state.broadcasts = state.broadcasts.map((item) => ({ ...item, status: 'stopped' }));
  publish();
}


export async function handle(req,res,url,reply,readJson) {
  const json=(_,status,value)=>reply(status,value===state?snapshot():value);
  try{
    if (req.method === 'GET' && url.pathname === '/api/search') {
      const keyword = String(url.searchParams.get('q') || '').trim();
      if (keyword.length < 2) return json(res, 400, { error: '닉네임을 두 글자 이상 입력해 주세요.' });
      return json(res, 200, { results: await searchStreamers(keyword) });
    }
    if (req.method === 'POST' && url.pathname === '/api/broadcasts') {
      const { bjId: raw, name: rawName, lookup: rawLookup, isLive, profile: rawProfile } = await readJson(req);
      const bjId = String(raw || '').trim().toLowerCase();
      if (!/^[a-z0-9_]{2,30}$/i.test(bjId)) return json(res, 400, { error: 'SOOP BJ 아이디를 정확히 입력해 주세요.' });
      if (state.broadcasts.some((item) => item.bjId === bjId)) {
        if (safeProfile(rawProfile) && !state.broadcasts.find((item) => item.bjId === bjId)?.profile) updateBroadcast(bjId, { profile: safeProfile(rawProfile) });
        return json(res, 200, state);
      }
      let info;
      let profile = safeProfile(rawProfile);
      if (isLive !== false) {
        try { info = await getLiveInfo(bjId); }
        catch (error) { if (!(error instanceof BroadcastOfflineError)) throw error; }
      }
      let name = info?.BJNICK || info?.BJID || bjId;
      if (!info) {
        const keyword = String(rawLookup || rawName || bjId).trim().slice(0, 100);
        const matches = await searchStreamers(keyword);
        let match = matches.find((item) => item.bjId.toLowerCase() === bjId);
        if (!match && keyword !== bjId) match = (await searchStreamers(bjId)).find((item) => item.bjId.toLowerCase() === bjId);
        if (!match) return json(res, 404, { error: 'SOOP 검색에서 해당 방송인을 확인하지 못했습니다. 다시 검색해 주세요.' });
        name = match.name;
        profile ||= match.profile;
      }
      if(state.broadcasts.length>=50||state.broadcasts.some(b=>b.bjId===bjId))return json(res,409,{error:'방송 목록을 확인해 주세요.'});
      state.broadcasts.push({ bjId, name, profile, broadNo: Number(info?.BNO || 0), title: info?.TITLE || '', status: state.collecting ? 'connecting' : 'stopped', total: 0, events: 0 });
      publish();
      if (state.collecting) void connectBroadcast(bjId);
      return json(res, 201, state);
    }
    if (req.method === 'DELETE' && url.pathname.startsWith('/api/broadcasts/')) {
      const bjId = decodeURIComponent(url.pathname.split('/').pop());
      connecting.delete(bjId);
      reconnectTimers.has(bjId) && clearTimeout(reconnectTimers.get(bjId));
      reconnectTimers.delete(bjId);
      sockets.get(bjId)?.close(1000, 'removed');
      sockets.delete(bjId);
      state.broadcasts = state.broadcasts.filter((item) => item.bjId !== bjId);
      state.gifts = state.gifts.filter((item) => item.bjId !== bjId);
      delete state.donors[bjId];
      delete state.participants[bjId];
      for (const [key, gift] of Object.entries(state.battleGifts || {})) if (gift.bjId === bjId) delete state.battleGifts[key];
      for (const [key, mission] of Object.entries(state.missions)) if (mission.bjId === bjId) delete state.missions[key];
      publish();
      return json(res, 200, state);
    }
    if (req.method === 'POST' && url.pathname === '/api/dusan/start') {
      if (!state.broadcasts.length) return json(res, 400, { error: '두산에 참여할 방송인을 먼저 등록해 주세요.' });
      if (!state.collecting) return json(res, 400, { error: '메인 화면에서 집계를 먼저 시작해 주세요.' });
      const body = await readJson(req);
      try { startDusan(state, Number(body.durationMinutes)); }
      catch (error) { return json(res, 400, { error: error.message }); }
      publish();
      return json(res, 200, state);
    }
    if (req.method === 'POST' && url.pathname === '/api/dusan/finish') {
      if (!finishDusan(state)) return json(res, 400, { error: '진행 중인 두산이 없습니다.' });
      publish();
      return json(res, 200, state);
    }
    if (req.method === 'POST' && url.pathname === '/api/dusan/level') {
      const body = await readJson(req);
      try { setDusanLevel(state, String(body.bjId || '').trim().toLowerCase(), Number(body.level)); }
      catch (error) { return json(res, 400, { error: error.message }); }
      publish();
      return json(res, 200, state);
    }
    if (req.method === 'POST' && url.pathname === '/api/manual-gifts') {
      const body = await readJson(req);
      const bjId = String(body.bjId || '').trim().toLowerCase();
      const donor = String(body.donor || '').trim();
      const count = Number(body.count);
      if (!state.broadcasts.some((item) => item.bjId === bjId)) return json(res, 404, { error: '선택한 방송을 찾지 못했습니다.' });
      if (!donor || donor.length > 50) return json(res, 400, { error: '후원자 이름을 1~50자로 입력해 주세요.' });
      if (!Number.isSafeInteger(count) || count < 1 || count > 1000000000) return json(res, 400, { error: '별풍선 개수를 1개 이상 정확히 입력해 주세요.' });
      if (body.kind && !['regular', 'battle'].includes(body.kind)) return json(res, 400, { error: '후원 종류를 확인해 주세요.' });
      if (body.kind === 'battle') { manualBattle(state, bjId, donor, count); publish(); }
      else recordGift({ bjId, donor, count, manual: true });
      return json(res, 201, state);
    }
    if (req.method === 'POST' && url.pathname === '/api/participants') {
      const body = await readJson(req);
      const bjId = String(body.bjId || '').trim().toLowerCase();
      if (!state.broadcasts.some((item) => item.bjId === bjId)) return json(res, 404, { error: '선택한 방송을 찾지 못했습니다.' });
      const entries = Array.isArray(body.entries) ? body.entries.map((item) => String(item || '').trim()).filter(Boolean) : [];
      if (entries.length > 50 || entries.some((entry) => entry.length > 100)) return json(res, 400, { error: '출연자 이름은 최대 50명까지 등록할 수 있습니다.' });
      state.participants[bjId] = [...new Set(entries)];
      publish();
      return json(res, 200, state);
    }
    if (req.method === 'DELETE' && url.pathname === '/api/manual-gifts') {
      const body = await readJson(req);
      const bjId = String(body.bjId || '').trim().toLowerCase();
      const donor = String(body.donor || '').trim();
      if (body.kind && !['regular', 'battle'].includes(body.kind)) return json(res, 400, { error: '후원 종류를 확인해 주세요.' });
      if (body.kind === 'battle') {
        if (!manualBattle(state, bjId, donor, 0, true)) return json(res, 404, { error: '삭제할 대결미션 직접 입력 내역이 없습니다.' });
        publish(); return json(res, 200, state);
      }
      const removed = state.gifts.filter((item) => item.bjId === bjId && item.manual && item.donor === donor);
      if (!removed.length) return json(res, 404, { error: '삭제할 직접 입력 내역을 찾지 못했습니다.' });
      const removedTotal = removed.reduce((sum, item) => sum + item.count, 0);
      state.gifts = state.gifts.filter((item) => !(item.bjId === bjId && item.manual && item.donor === donor));
      const latestRemaining = state.gifts.find((item) => item.bjId === bjId);
      state.broadcasts = state.broadcasts.map((item) => item.bjId === bjId ? { ...item, total: Math.max(0, item.total - removedTotal), events: Math.max(0, item.events - removed.length), lastGiftAt: latestRemaining?.at } : item);
      if (state.donors[bjId]) delete state.donors[bjId][manualDonorKey(donor)];
      publish();
      return json(res, 200, state);
    }
    if (req.method === 'POST' && url.pathname === '/api/start') { startCollecting(); return json(res, 200, state); }
    if (req.method === 'POST' && url.pathname === '/api/stop') { stopCollecting(); return json(res, 200, state); }
    if (req.method === 'POST' && url.pathname === '/api/reset') {
      state.broadcasts = state.broadcasts.map((item) => ({ ...item, total: 0, events: 0, lastGiftAt: undefined }));
      state.gifts = [];
      state.donors = {};
      state.missions = {};
      state.battleGifts = {};
      publish();
      return json(res, 200, state);
    }
    return json(res, 404, { error: 'Not found' });
  } catch (error) {
    return json(res, 500, { error: error instanceof Error ? error.message : '요청 처리 오류' });
  }
}
