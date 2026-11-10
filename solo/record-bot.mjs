import EloRecord from './record-eloboard.cjs';

export const RECORD_CHANNEL = '2ahgo1203';
const KEY = '2ahgo1203';
const defaults = () => ({version: 1, channelId: KEY, enabled: false, matchRows: [], opponentRows: [],
  manualOverride: null, manualSuffix: '', manualSaved: [], showOpponents: true,
  showPrevious: true, fetchedAt: null});

export async function initRecordBot(pool) {
  await pool.query(`CREATE TABLE IF NOT EXISTS solo_archive.record_bot (
    channel_id text PRIMARY KEY, revision bigint NOT NULL DEFAULT 1,
    data jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now()
  )`);
  await pool.query('INSERT INTO solo_archive.record_bot(channel_id,data) VALUES($1,$2) ON CONFLICT DO NOTHING',
    [KEY, JSON.stringify(defaults())]);
}

export async function getRecordBot(pool) {
  const row = (await pool.query('SELECT revision,data,updated_at FROM solo_archive.record_bot WHERE channel_id=$1', [KEY])).rows[0];
  if (!row) throw Error('전적 자동답변 저장소가 준비되지 않았습니다.');
  return {revision: Number(row.revision), updatedAt: row.updated_at, ...row.data};
}

export function recordPreview(data, today = EloRecord.seoulDate()) {
  const summary = EloRecord.summarize(data.matchRows || [], today, {
    showOpponents: data.showOpponents !== false, showPrevious: data.showPrevious !== false
  });
  const base = typeof data.manualOverride === 'string' ? data.manualOverride : summary.answer;
  const suffix = String(data.manualSuffix || '').trim();
  return {answer: [String(base || '').trimEnd(), suffix].filter(Boolean).join('\n'),
    counts: {current: summary.current, today: summary.today, previous: summary.previous},
    manual: typeof data.manualOverride === 'string'};
}

export function recordAnswer(commandText, data, today = EloRecord.seoulDate()) {
  const command = String(commandText || '').trim().replace(/^!\s+/, '!');
  if (!/^![^\s!]{1,40}$/u.test(command) || data?.channelId !== KEY || data.enabled !== true) return '';
  if (command === '!전적') return recordPreview(data, today).answer;
  for (const rule of data.manualSaved || []) {
    if (rule.enabled !== true) continue;
    const trigger = String(rule.word || '').startsWith('!') ? rule.word : `!${rule.word}`;
    if ((rule.where === 'or' ? command.includes(trigger) : command === trigger) && String(rule.answer || '').trim())
      return rule.answer.trim();
  }
  const row = (data.opponentRows || []).find(item => item?.name === command.slice(1));
  return row ? `${row.recent}\n${row.total}` : '';
}

export function validateRecordPatch(patch) {
  if (!patch || typeof patch !== 'object' || Array.isArray(patch)) throw Error('저장할 설정이 없습니다.');
  const allowed = ['enabled','manualOverride','manualSuffix','manualSaved','showOpponents','showPrevious'];
  if (!Object.keys(patch).length || Object.keys(patch).some(key => !allowed.includes(key))) throw Error('변경할 수 없는 설정입니다.');
  if (patch.enabled !== undefined && typeof patch.enabled !== 'boolean') throw Error('자동답변 켜기 값을 확인해 주세요.');
  if (patch.manualOverride !== undefined && patch.manualOverride !== null &&
    (typeof patch.manualOverride !== 'string' || patch.manualOverride.length > 5000)) throw Error('직접 수정 답변을 확인해 주세요.');
  if (patch.manualSuffix !== undefined && (typeof patch.manualSuffix !== 'string' || patch.manualSuffix.length > 1000))
    throw Error('추가 문구를 확인해 주세요.');
  for (const key of ['showOpponents','showPrevious'])
    if (patch[key] !== undefined && typeof patch[key] !== 'boolean') throw Error('표시 설정을 확인해 주세요.');
  if (patch.manualSaved !== undefined) {
    if (!Array.isArray(patch.manualSaved) || patch.manualSaved.length > 200) throw Error('수동 답변 목록을 확인해 주세요.');
    const seen = new Set();
    for (const rule of patch.manualSaved) {
      const word = String(rule?.word || '').trim().replace(/^!/, '');
      if (!/^[^\s!]{1,40}$/u.test(word) || word === '전적' || seen.has(word) ||
        typeof rule.answer !== 'string' || !rule.answer.trim() || rule.answer.length > 2000 ||
        !['equal','or'].includes(rule.where) || typeof rule.enabled !== 'boolean') throw Error('수동 답변을 확인해 주세요.');
      seen.add(word);
    }
  }
}

export async function saveRecordBot(pool, patch, revision) {
  validateRecordPatch(patch);
  if (!Number.isSafeInteger(revision) || revision < 1) throw Error('전적 설정 버전을 확인해 주세요.');
  const result = await pool.query(`UPDATE solo_archive.record_bot SET data=data || $1::jsonb,
    revision=revision+1,updated_at=now() WHERE channel_id=$2 AND revision=$3 RETURNING revision`,
    [JSON.stringify(patch), KEY, revision]);
  if (!result.rowCount) throw Error('다른 화면에서 전적 설정이 바뀌었습니다. 새로고침한 뒤 다시 저장해 주세요.');
  return getRecordBot(pool);
}

export async function importRecordBot(pool, incoming, revision) {
  if (!incoming || incoming.channelId !== KEY || !Array.isArray(incoming.matchRows) ||
      !Array.isArray(incoming.opponentRows) || !Array.isArray(incoming.manualSaved) ||
      incoming.matchRows.length > 20000 || incoming.opponentRows.length > 2000 ||
      incoming.manualSaved.length > 200 ||
      (incoming.manualOverride !== null && incoming.manualOverride !== undefined &&
        (typeof incoming.manualOverride !== 'string' || incoming.manualOverride.length > 5000)) ||
      typeof incoming.manualSuffix !== 'undefined' &&
        (typeof incoming.manualSuffix !== 'string' || incoming.manualSuffix.length > 1000) ||
      incoming.matchRows.some(row => !row || typeof row !== 'object' || typeof row.date !== 'string') ||
      incoming.opponentRows.some(row => !row || typeof row.name !== 'string' ||
        typeof row.recent !== 'string' || typeof row.total !== 'string'))
    throw Error('기존 전적 파일 형식을 확인해 주세요.');
  validateRecordPatch({manualSaved: incoming.manualSaved});
  if (!Number.isSafeInteger(revision) || revision < 1) throw Error('전적 설정 버전을 확인해 주세요.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const row = (await client.query('SELECT revision,data FROM solo_archive.record_bot WHERE channel_id=$1 FOR UPDATE', [KEY])).rows[0];
    if (!row || Number(row.revision) !== revision) throw Error('다른 화면에서 전적 설정이 바뀌었습니다. 새로고침한 뒤 다시 가져와 주세요.');
    const current = row.data;
    const empty = !current.matchRows?.length && !current.opponentRows?.length &&
      !current.manualSaved?.length && current.manualOverride === null;
    const names = new Set((current.opponentRows || []).map(item => item.name));
    const words = new Set((current.manualSaved || []).map(item => item.word));
    const next = {...current,
      matchRows: current.matchRows?.length ? current.matchRows : incoming.matchRows,
      opponentRows: [...(current.opponentRows || []), ...incoming.opponentRows.filter(item => !names.has(item.name))],
      manualSaved: [...(current.manualSaved || []), ...incoming.manualSaved.filter(item => !words.has(item.word))],
      manualOverride: current.manualOverride === null && typeof incoming.manualOverride === 'string'
        ? incoming.manualOverride : current.manualOverride,
      manualSuffix: current.manualSuffix || String(incoming.manualSuffix || ''),
      fetchedAt: current.fetchedAt || incoming.fetchedAt || null,
      showOpponents: empty ? incoming.showOpponents !== false : current.showOpponents,
      showPrevious: empty ? incoming.showPrevious !== false : current.showPrevious};
    await client.query(`UPDATE solo_archive.record_bot SET data=$1,revision=revision+1,updated_at=now()
      WHERE channel_id=$2`, [JSON.stringify(next), KEY]);
    await client.query('COMMIT');
    return getRecordBot(pool);
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}

export function parseEloPage(html) {
  const chunks = [...String(html).matchAll(/self\.__next_f\.push\(\[1,("(?:\\.|[^"\\])*")\]\)/gs)]
    .map(match => JSON.parse(match[1]));
  for (const chunk of chunks) {
    const marker = '"initial":[';
    const start = chunk.indexOf(marker);
    if (start < 0) continue;
    const offset = start + '"initial":'.length;
    let depth = 0, quoted = false, escaped = false;
    for (let i = offset; i < chunk.length; i++) {
      const char = chunk[i];
      if (escaped) { escaped = false; continue; }
      if (char === '\\' && quoted) { escaped = true; continue; }
      if (char === '"') { quoted = !quoted; continue; }
      if (!quoted) {
        if (char === '[') depth++;
        if (char === ']' && --depth === 0) return JSON.parse(chunk.slice(offset, i + 1));
      }
    }
  }
  throw Error('EloBoard 페이지에서 경기 목록을 찾지 못했습니다.');
}

export async function fetchEloPageMatches(fetcher = fetch) {
  const day = value => new Date(value).toISOString().slice(0, 10);
  const start = Date.parse('2000-01-01T00:00:00Z');
  const end = Date.parse(`${EloRecord.seoulDate()}T00:00:00Z`);
  const oneDay = 86400000;
  let active = 0, requests = 0;
  const pending = [];
  async function request(from, to) {
    if (active >= 4) await new Promise(resolve => pending.push(resolve));
    active++;
    try {
      if (++requests > 1000) throw Error('EloBoard 조회량이 많아 전체 전적 확인을 중단했습니다.');
      const url = `https://eloboard.com/players/627?tab=matches&from=${day(from)}&to=${day(to)}`;
      const response = await fetcher(url,{headers:{'user-agent':'Mozilla/5.0',accept:'text/html'}});
      if (!response.ok) throw Error(`EloBoard 페이지 조회 실패 (${response.status})`);
      return parseEloPage(await response.text());
    } finally { active--; pending.shift()?.(); }
  }
  async function visit(from, to) {
    const rows = await request(from, to);
    if (rows.length < 15) return rows;
    if (from === to) throw Error(`${day(from)} 경기가 한 페이지를 채워 전체 기록을 확인할 수 없습니다.`);
    const middle = from + Math.floor((to - from) / oneDay / 2) * oneDay;
    const [left, right] = await Promise.all([visit(from, middle), visit(middle + oneDay, to)]);
    return [...left, ...right];
  }
  const rows = await visit(start, end), ids = new Set();
  for (const row of rows) {
    const id = Number(row?.id);
    if (!Number.isSafeInteger(id) || id < 1 || ids.has(id))
      throw Error('EloBoard 경기 페이지가 중복되거나 형식이 바뀌었습니다.');
    ids.add(id);
  }
  return rows;
}

export async function fetchEloMatches(fetcher = fetch) {
  const matches = [], ids = new Set();
  for (let offset = 0; offset < 10000; offset += 100) {
    let response;
    try { response = await fetcher(`https://eloboard.com/api/matches?player_id=627&limit=100&offset=${offset}`); }
    catch { return fetchEloPageMatches(fetcher); }
    if (!response.ok) {
      if ([403, 404, 429].includes(response.status)) return fetchEloPageMatches(fetcher);
      throw Error(`EloBoard 조회 실패 (${response.status})`);
    }
    const chunk = await response.json();
    if (!Array.isArray(chunk)) throw Error('EloBoard 경기 목록 형식이 바뀌었습니다.');
    for (const match of chunk) {
      const id = Number(match?.id);
      if (!Number.isSafeInteger(id) || id < 1) throw Error('EloBoard 경기 번호를 확인할 수 없습니다.');
      if (!ids.has(id)) { ids.add(id); matches.push(match); }
    }
    if (chunk.length < 100) return matches;
    if (matches.length <= offset) throw Error('EloBoard 경기 목록이 반복됩니다.');
  }
  throw Error('EloBoard 전체 경기를 확인하지 못했습니다.');
}

export async function refreshRecordBot(pool, fetcher = fetch, today = EloRecord.seoulDate()) {
  const matches = await fetchEloMatches(fetcher);
  const latest = EloRecord.fromApiMatches(matches, today);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const row = (await client.query('SELECT data FROM solo_archive.record_bot WHERE channel_id=$1 FOR UPDATE', [KEY])).rows[0];
    if (!row) throw Error('전적 자동답변 저장소가 준비되지 않았습니다.');
    const current = row.data;
    const merged = EloRecord.mergeOpponentRows(current.opponentRows, latest.opponentRows);
    const next = {...current, matchRows: latest.sponsorRows, opponentRows: merged.rows,
      fetchedAt: new Date().toISOString()};
    await client.query(`UPDATE solo_archive.record_bot SET data=$1,revision=revision+1,updated_at=now()
      WHERE channel_id=$2`, [JSON.stringify(next), KEY]);
    await client.query('COMMIT');
    return {state: await getRecordBot(pool), matches: latest.matchesCount, changed: merged.changed};
  } catch (error) { await client.query('ROLLBACK'); throw error; }
  finally { client.release(); }
}
