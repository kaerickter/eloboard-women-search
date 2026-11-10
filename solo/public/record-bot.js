'use strict';
const $ = id => document.getElementById(id);
let state = null, preview = null;
let editing = -1;
function connection(runtime) {
  const labels = {connected:'방송 채팅 연결됨',connecting:'방송 채팅 연결 중',
    retrying:'연결 재시도 중',paused:'자동답변 꺼짐',
    'credentials-needed':'서버에 SOOP 계정 설정이 필요합니다',
    'connection-error':'연결 오류 · 다시 시도 중',disconnected:'연결 끊김 · 다시 시도 중'};
  $('connection').textContent = runtime ? (labels[runtime.state] || runtime.state) : '서버 상태를 확인할 수 없습니다.';
}
function notice(message) { $('state').textContent = message; }
async function api(path, options = {}) {
  const response = await fetch('/solo' + path, {...options,
    headers: {'content-type': 'application/json', ...(options.headers || {})}});
  if (response.status === 401) { location.href = '/solo/'; throw Error('방송기록에 다시 로그인해 주세요.'); }
  const result = await response.json();
  if (!response.ok) throw Error(result.error || '요청을 완료하지 못했습니다.');
  return result;
}
function render(preserveEditor = false) {
  $('current').textContent = String(preview.counts.current.games);
  $('today').textContent = String(preview.counts.today.games);
  $('previous').textContent = String(preview.counts.previous.games);
  $('preview').textContent = preview.answer || '최신 전적을 가져오거나 답변을 직접 입력해 주세요.';
  if (!preserveEditor) $('answer').value = state.manualOverride === null ? preview.answer : state.manualOverride;
  $('answer-mode').textContent = preview.manual ? '직접 수정한 답변을 사용 중입니다. 최신 전적을 가져와도 유지됩니다.' : '자동 생성한 답변을 사용 중입니다.';
  $('automatic').disabled = !preview.manual;
  $('fetched').textContent = state.fetchedAt ? `마지막 가져오기: ${new Date(state.fetchedAt).toLocaleString('ko-KR')}` : '아직 가져오지 않았습니다.';
  $('opponent-count').textContent = `상대 ${state.opponentRows.length}명 · 수동 ${state.manualSaved.length}개`;
  const list = $('opponents'); list.replaceChildren();
  for (const row of state.opponentRows) {
    const item = document.createElement('div'); item.className = 'record';
    const word = document.createElement('strong'); word.textContent = '!' + row.name;
    const text = document.createElement('span'); text.textContent = `${row.recent}\n${row.total}`;
    item.append(word, text); list.append(item);
  }
  for (const rule of state.manualSaved) {
    const item = document.createElement('div'); item.className = 'record';
    const word = document.createElement('strong'); word.textContent = `${rule.word} · 수동 등록 · ${rule.enabled ? '켜짐' : '꺼짐'}`;
    const text = document.createElement('span'); text.textContent = rule.answer;
    item.append(word, text); list.append(item);
  }
  const manual = $('manual-list'); manual.replaceChildren();
  state.manualSaved.forEach((rule, index) => {
    const item = document.createElement('div'); item.className = 'manual-row';
    const title = document.createElement('strong'); title.textContent = `${rule.word} · ${rule.enabled ? '켜짐' : '꺼짐'}`;
    const body = document.createElement('pre'); body.textContent = rule.answer;
    const edit = document.createElement('button'); edit.type = 'button'; edit.textContent = '수정';
    edit.onclick = () => {editing = index; $('word').value = rule.word; $('manual-answer').value = rule.answer;
      $('where').value = rule.where; $('manual-enabled').checked = rule.enabled; $('word').focus();};
    const toggle = document.createElement('button'); toggle.type = 'button';
    toggle.textContent = rule.enabled ? '끄기' : '켜기';
    toggle.onclick = () => save({manualSaved: state.manualSaved.map((entry, i) => i === index ? {...entry, enabled: !entry.enabled} : entry)});
    item.append(title, body, edit, toggle); manual.append(item);
  });
  $('enabled').checked = state.enabled;
}
async function load(preserveEditor = false) {
  const result = await api('/api/record-bot');
  state = result.data; preview = result.preview;
  connection(result.runtime);
  render(preserveEditor);
}
async function save(patch) {
  try {
    const result = await api('/api/record-bot', {method: 'POST', body: JSON.stringify({revision: state.revision, patch})});
    state = result.data; preview = result.preview; render(); connection(result.runtime); notice('답변을 저장했습니다. 다음 명령부터 적용됩니다.');
    return true;
  } catch (error) { notice(error.message); return false; }
}
$('refresh').onclick = async () => {
  $('refresh').disabled = true; notice('EloBoard 전체 전적을 조회하는 중…');
  try {let result = await api('/api/record-bot/refresh', {method: 'POST'});
    for (let attempts = 0; result.status === 'running' && attempts < 240; attempts++) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      result = await api('/api/record-bot/refresh');
    }
    if (result.status === 'running') throw Error('조회가 오래 걸립니다. 잠시 뒤 다시 확인해 주세요.');
    if (result.status === 'failed') throw Error(result.error);
    state = result.state; preview = result.preview; render();
    notice(`전체 ${result.matches}경기 확인 · 상대 ${result.changed}명 변경 · 수동 답변 유지`);
  } catch (error) { notice(error.message); }
  finally {$('refresh').disabled = false;}
};
$('import').onclick = async () => {
  const file = $('import-file').files?.[0];
  if (!file) return notice('기존 답변 파일을 선택해 주세요.');
  if (file.size > 1500000) return notice('파일이 너무 큽니다.');
  $('import').disabled = true;
  try {
    const data = JSON.parse(await file.text());
    const result = await api('/api/record-bot/import', {method: 'POST',
      body: JSON.stringify({revision: state.revision, data})});
    state = result.data; preview = result.preview; render();
    notice(`기존 답변을 가져왔습니다. 상대 ${state.opponentRows.length}명 · 수동 ${state.manualSaved.length}개`);
  } catch (error) { notice(error.message); }
  finally { $('import').disabled = false; }
};
$('save-answer').onclick = () => {
  if (!$('answer').value.trim()) return notice('답변을 입력해 주세요.');
  save({manualOverride: $('answer').value});
};
$('automatic').onclick = () => save({manualOverride: null});
$('manual-form').onsubmit = event => {
  event.preventDefault();
  const word = $('word').value.trim().startsWith('!') ? $('word').value.trim() : '!' + $('word').value.trim();
  if (word === '!전적' || state.opponentRows.some(row => '!' + row.name === word))
    return notice('기존 전적 명령과 겹칩니다. 수동 등록할 다른 명령어를 입력해 주세요.');
  const row = {word, answer: $('manual-answer').value.trim(), where: $('where').value,
    enabled: $('manual-enabled').checked};
  const list = state.manualSaved.slice();
  if (editing < 0 && list.some(entry => entry.word === word)) return notice('이미 등록한 명령어입니다. 목록에서 수정해 주세요.');
  if (editing >= 0) list[editing] = row; else list.push(row);
  save({manualSaved: list}).then(saved => {if (saved) {editing = -1; $('manual-form').reset();}});
};
$('enabled').onchange = () => save({enabled: $('enabled').checked});
load().catch(error => notice(error.message));
setInterval(() => {if (state && !document.hidden) load(true).catch(error => notice(error.message));}, 10000);
