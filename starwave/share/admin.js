const el = id => document.getElementById(id);
let busy = false;
async function action(path) {
  if (busy) return;
  busy = true;
  try {
    const response = await fetch('/starwave/manage'+path,{method:'POST'});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    el('error').textContent = ''; await status();
  } catch (e) { el('error').textContent = e.message; }
  finally { busy = false; }
}
async function status() {
  try {
    const data = await (await fetch('/starwave/manage/status')).json();
    el('url').value = data.url?location.origin+data.url:'';el('view').href=el('url').value;el('view').hidden=!data.url;
    el('status').textContent = (data.url ? '보기 전용 공유 주소입니다.' : data.running ? `새 임시 공유 주소를 확인 중…${data.attempt > 1 ? ` (${data.attempt}번째 자동 재시도)` : ''}` : '공유가 꺼져 있습니다.') + (data.online ? '' : ' 집계 프로그램 연결을 확인해 주세요.');
    el('start').disabled = data.running; el('stop').disabled = !data.running;
    if (data.error) el('error').textContent = data.error;
  } catch { el('status').textContent = '공유 프로그램이 종료되었습니다. 다시 실행해 주세요.'; }
}
el('start').onclick = () => action('/start');
el('stop').onclick = () => action('/stop');
el('copy').onclick = async () => { if (!el('url').value) return; try { await navigator.clipboard.writeText(el('url').value); el('status').textContent = '주소를 복사했습니다. 다른 사람에게 보내 주세요.'; } catch { el('url').select(); el('error').textContent = '주소를 선택했습니다. Ctrl+C로 복사해 주세요.'; } };
void status(); setInterval(status, 2000);
