// Match display names locally without publishing the screenshot's donor list.
const regular=[
  ['bcefb774834fb7d997f67e7b20dc6f2d3760cab6486365c26395e2dd9d21e23f',1000,'스타…균'],
  ['f3d8ad650b243d723401b28a0243315e11b1937aeb57d547722c43c8648f873e',100,'No…;'],
  ['61c15207b7cf29764f434feac26e58be04c188d10f9899a24f6a7cc3caf3bda4',33,'거북…이']
];

export async function restoreDecember24(pool){
  const c=await pool.connect();
  try{
    await c.query('BEGIN');
    const session=(await c.query(`SELECT id FROM solo_archive.sessions
      WHERE bj_id='2ahgo1203' AND bno='299530239' AND deleted_at IS NULL FOR UPDATE`)).rows[0];
    if(!session){await c.query('COMMIT');return;}
    const id=session.id;
    const check=(await c.query(`SELECT
      count(*) FILTER(WHERE kind IN ('regular','battle-settle','challenge','adballoon')) AS recorded,
      sum((payload->>'gift_count')::bigint) FILTER(WHERE kind='battle' AND payload->>'key'='87113') AS pledged
      FROM solo_archive.events WHERE session_id=$1`,[id])).rows[0];
    if(Number(check.recorded)===0&&Number(check.pledged)===54842){
      const names=(await c.query(`SELECT nick, encode(sha256(convert_to(nick,'UTF8')),'hex') AS digest FROM (
        SELECT DISTINCT nick FROM solo_archive.chat WHERE session_id=$1
        UNION SELECT COALESCE(payload->>'donor',payload->>'user_nick') FROM solo_archive.events
      ) candidates WHERE nick IS NOT NULL`,[id])).rows;
      const rows=regular.map(([digest,count,mask])=>['regular',{
        donor:names.find(n=>n.digest===digest)?.nick||mask,donorId:'',count
      }]);
      rows.push(['battle-settle',{type:'SETTLE',key:'87113',bj_id:'2ahgo1203',
        settle_count:43815,title:'대결미션 획득 · 사진 보정'}]);
      for(const [i,[kind,payload]] of rows.entries()){
        await c.query(`INSERT INTO solo_archive.events(session_id,at,kind,event_key,payload)
          VALUES($1,now(),$2,$3,$4)`,[id,kind,'photo:299530239:'+i,{...payload,source:'photo-total'}]);
      }
      await c.query('UPDATE solo_archive.sessions SET ended_at=COALESCE(ended_at,now()) WHERE id=$1',[id]);
    }
    // Only the first rollout may resume a previously paused monitor.
    await c.query(`ALTER TABLE solo_archive.settings ADD COLUMN IF NOT EXISTS resumed_dec24 boolean DEFAULT false`);
    await c.query(`UPDATE solo_archive.settings SET enabled=true,resumed_dec24=true WHERE id=1 AND NOT resumed_dec24`);
    await c.query('COMMIT');
  }catch(e){await c.query('ROLLBACK');throw e;}
  finally{c.release();}
}
