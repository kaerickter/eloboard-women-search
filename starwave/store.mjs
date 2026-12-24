import * as collector from './collector.mjs';
import {diff,updateDelta} from './delta.mjs';
export async function openStore(pool){
  if(!pool)throw Error('Missing storage');
  await pool.query('CREATE TABLE IF NOT EXISTS starwave_dashboard(id int primary key, rev bigint not null, payload jsonb not null, saved_at timestamptz default now())');
  const {rows}=await pool.query('SELECT payload,rev FROM starwave_dashboard WHERE id=1');
  const data=rows[0]?.payload??{collecting:false,broadcasts:[],donors:{},participants:{},missions:{},battleGifts:{},gifts:[],dusan:{},titles:{1:'회장',2:'대표이사'}};
  if(!Array.isArray(data.broadcasts)||!Array.isArray(data.gifts)||!data.donors)throw Error('Invalid Starwave state');
  let persisted=rows[0]?structuredClone(data):null;
  let rev=Number(rows[0]?.rev||0),dirty=false,writing,timer,failed=false,conflict=false;
  function schedule(){
    dirty=true;
    if(!timer&&!writing&&!conflict)timer=setTimeout(()=>flush().catch(()=>{}),400);
  }
  async function flush(){
    clearTimeout(timer);timer=null;
    if(conflict)throw Error('Version conflict');
    if(writing){await writing;return flush()}
    if(!dirty)return;
    const body=JSON.stringify(data);
    const next=JSON.parse(body);
    const patch=persisted&&body.length>4096?diff(persisted,next):null;
    const delta=patch&&JSON.stringify(patch);
    dirty=false;
    writing=(async()=>{
      const r=rev===0?
        await pool.query('INSERT INTO starwave_dashboard(id,rev,payload) VALUES(1,1,$1::jsonb) ON CONFLICT DO NOTHING RETURNING rev',[body]):
        delta&&delta.length<body.length?
        await pool.query(updateDelta,[delta,rev]):
        await pool.query('UPDATE starwave_dashboard SET rev=rev+1,payload=$1::jsonb,saved_at=now() WHERE id=1 AND rev=$2 RETURNING rev',[body,rev]);
      if(!r.rows.length){conflict=true;collector.shutdown();throw Error('Version conflict')}
      persisted=next;
      rev=Number(r.rows[0].rev);failed=false;
    })();
    try{await writing}
    catch(e){dirty=true;failed=true;throw e}
    finally{
      writing=null;
      if(dirty&&!conflict)timer=setTimeout(()=>flush().catch(()=>{}),failed?5000:400);
    }
  }
  collector.init(data,schedule);
  return {data,flush,schedule,empty:()=>!rev&&!writing&&!dirty&&!data.broadcasts.length,
    failed:()=>failed||conflict,
    async close(){await flush();collector.shutdown()}};
}
