// Restore the events shown in the user's 2026-12-10 screenshots for broadcast
// 299191415. The correction is idempotent and only applies to this SOOP user.
const regularEvents = [
  {
    at: '2026-12-10T00:21:45+09:00', donor: '물타기장인임', count: 100,
    message: '잘했다 지금 뉴다형 개빡쳐서 쩔수야 리딸할게없어', serviceCode: 18
  },
  {
    at: '2026-12-10T00:21:31+09:00', donor: 'Chelsea10', count: 100,
    message: '리딸 업으', serviceCode: 18
  },
  {
    at: '2026-12-10T00:03:41+09:00', donor: 'qO..Op', count: 30,
    message: 'ㅎㅇㅌ', serviceCode: 18
  },
  {
    at: '2026-12-09T21:40:03+09:00', donor: '고개꺾인아깽', donorId: 'esdf123',
    count: 7, serviceCode: 105, giftType: 'video'
  }
];

export async function applyDecember10ScreenshotCorrection(pool) {
  const c = await pool.connect();
  let added = 0;
  try {
    await c.query('BEGIN');
    await c.query('SELECT pg_advisory_xact_lock(20261210,299191415)');
    const session = (await c.query(
      "SELECT id FROM solo_archive.sessions WHERE bno='299191415' AND bj_id='2ahgo1203' AND deleted_at IS NULL"
    )).rows[0];
    if (!session) { await c.query('COMMIT'); return 0; }

    for (const row of regularEvents) {
      const key = `screenshot:20261210:299191415:${row.at.slice(11, 19).replaceAll(':', '')}:${row.serviceCode}`;
      const present = await c.query(
        `SELECT 1 FROM solo_archive.events WHERE event_key=$1 OR
         (session_id=$2 AND kind='regular' AND payload->>'donor'=$3
          AND payload->>'count'=$4 AND at BETWEEN $5::timestamptz-interval '3 seconds'
          AND $5::timestamptz+interval '3 seconds') LIMIT 1`,
        [key, session.id, row.donor, String(row.count), row.at]
      );
      if (present.rowCount) continue;

      let donorId = row.donorId || '';
      if (!donorId) {
        donorId = (await c.query(
          "SELECT payload->>'donorId' AS id FROM solo_archive.events WHERE payload->>'donor'=$1 AND COALESCE(payload->>'donorId','')<>'' ORDER BY id DESC LIMIT 1",
          [row.donor]
        )).rows[0]?.id || '';
      }
      const payload = {
        donor: row.donor, donorId, count: row.count, serviceCode: row.serviceCode,
        ...(row.giftType ? { giftType: row.giftType } : {}),
        ...(row.message ? { message: row.message } : {}),
        source: 'user-screenshot-20261210',
        sourceNote: '사용자 제공 방송 후원 내역 사진으로 보완',
        correctedAt: new Date().toISOString()
      };
      added += (await c.query(
        "INSERT INTO solo_archive.events(session_id,at,kind,event_key,payload) VALUES($1,$2,'regular',$3,$4) ON CONFLICT(event_key) DO NOTHING",
        [session.id, row.at, key, JSON.stringify(payload)]
      )).rowCount;
    }

    // SOOP serviceCode 121 GIFT; this stays a battle donation, not settlement.
    const battleAt = '2026-12-10T01:53:00+09:00';
    const battleKey = 'screenshot:20261210:299191415:015300:battle';
    const battlePresent = await c.query(
      `SELECT 1 FROM solo_archive.events WHERE event_key=$1 OR
       (session_id=$2 AND kind='battle' AND payload->>'user_nick'='고개꺾인아깽'
        AND COALESCE(payload->>'gift_count',payload->>'count')='1'
        AND at BETWEEN $3::timestamptz-interval '2 minutes' AND $3::timestamptz+interval '2 minutes') LIMIT 1`,
      [battleKey, session.id, battleAt]
    );
    if (!battlePresent.rowCount) {
      const battle = {
        type: 'GIFT', uuid: 'screenshot:20261210:299191415:battle:0153',
        key: '2991914150153', bj_id: '2ahgo1203', is_relay: false,
        image: 'mission_gift_1', user_id: 'esdf123', user_nick: '고개꺾인아깽',
        gift_count: 1, source: 'user-screenshot-20261210', approximateAt: true,
        sourceNote: '사용자 제공 대결미션 후원 알림 사진 보완 · 약 01:53',
        correctedAt: new Date().toISOString()
      };
      added += (await c.query(
        "INSERT INTO solo_archive.events(session_id,at,kind,event_key,payload) VALUES($1,$2,'battle',$3,$4) ON CONFLICT(event_key) DO NOTHING",
        [session.id, battleAt, battleKey, JSON.stringify(battle)]
      )).rowCount;
    }
    await c.query('COMMIT');
    return added;
  } catch (error) {
    await c.query('ROLLBACK');
    throw error;
  } finally { c.release(); }
}
