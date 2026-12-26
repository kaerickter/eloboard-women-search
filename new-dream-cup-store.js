const fs=require('node:fs/promises');
const path=require('node:path');
const key='new-dream-cup-2026';
const cupReads=require('./shared-state-cache')();
const local=path.join(__dirname,'data',key+'.json');
const empty=()=>({rev:0,rows:{}});
const setKeys=['a','b','tier','map','x','y','outA','outB','mode','slot','pin','win'];
function validSet(s,nested=false){
 if(!s||typeof s!=='object'||Array.isArray(s))return false;
 return Object.entries(s).every(([k,v])=>{
   if(!setKeys.includes(k))return false;
   if(k==='pin')return !nested&&validSet(v,true);
   if(k==='mode')return ['normal','hold','cancel','pin','pending'].includes(v);
   if(k==='outA'||k==='outB')return typeof v==='boolean';
   if(k==='win')return [0,1,2].includes(v);
   if(k==='slot')return Number.isInteger(v)&&v>=0&&v<=64;
   if(['x','y'].includes(k))return v===null||Number.isInteger(v)&&v>=0&&v<=9999;
   return typeof v==='string'&&v.length<=40||k==='tier'&&Number.isInteger(v)&&v>=0&&v<=20;
 });
}
function valid({id,rev,game,image}){
 if(!Number.isInteger(id)||id<1||id>19||id===6||!Number.isSafeInteger(rev)||rev<0)return false;
 if(!game||!Array.isArray(game.sets)||!game.sets.length||game.sets.length>64||!game.sets.every(s=>validSet(s)))return false;
 if(Object.keys(game).some(k=>!['sets','teams','done'].includes(k))||![0,1,2,undefined].includes(game.done))return false;
 if(game.teams!==undefined&&(!Array.isArray(game.teams)||game.teams.length!==2||!game.teams.every(t=>typeof t==='string'&&t.trim()&&t.length<=20)))return false;
 if(image!==undefined){
   if(typeof image!=='string'||image.length>16777216||!image.startsWith('UklGR'))return false;
   const data=Buffer.from(image,'base64');
   if(data.toString('ascii',8,12)!=='WEBP'||data.readUInt32LE(4)!==data.length-8)return false;
 }
 return true;
}
async function readBody(req){
 let size=0;const chunks=[];
 for await(const chunk of req){
   size+=chunk.length;if(size>17000000)throw Error('limit');
   chunks.push(chunk);
 }
 return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
let writes=Promise.resolve();
async function localRead(){
 try{return JSON.parse(await fs.readFile(local,'utf8'))}
 catch(e){if(e.code==='ENOENT')return empty();throw e}
}
function merge(prev,b){
 if(prev.rev!==b.rev)return null;
 const saved={...b.game};
 const photo=b.image?prev.rev+1:prev.rows[b.id]?.photo;
 if(photo)saved.photo=photo;
 return {rev:prev.rev+1,rows:{...prev.rows,[b.id]:saved}};
}
async function save(pool,b){
 if(!pool){
   const op=writes.then(async()=>{
     const next=merge(await localRead(),b);if(!next)return null;
     await fs.mkdir(path.dirname(local),{recursive:true});
     if(b.image)await fs.writeFile(local+'.'+b.id+'.webp',Buffer.from(b.image,'base64'));
     await fs.writeFile(local+'.tmp',JSON.stringify(next));await fs.rename(local+'.tmp',local);
     return next;
   });
   writes=op.catch(()=>{});return op;
 }
 const db=await pool.connect();
 try{
   await db.query('BEGIN');
   await db.query('INSERT INTO scoreboard_state (id,state,version) VALUES ($1,$2::jsonb,0) ON CONFLICT (id) DO NOTHING',[key,JSON.stringify(empty())]);
   const current=await db.query('SELECT state FROM scoreboard_state WHERE id=$1 FOR UPDATE',[key]);
   const next=merge(current.rows[0].state,b);
   if(!next){await db.query('ROLLBACK');return null}
   if(b.image)await db.query(`INSERT INTO scoreboard_state (id,state,version) VALUES ($1,$2::jsonb,$3)
     ON CONFLICT(id) DO UPDATE SET state=excluded.state,version=excluded.version,updated_at=NOW()`,
     [key+'-photo-'+b.id,JSON.stringify({data:b.image}),next.rev]);
   await db.query('UPDATE scoreboard_state SET state=$2::jsonb,version=$3,updated_at=NOW() WHERE id=$1',[key,JSON.stringify(next),next.rev]);
   await db.query('COMMIT');return next;
 }catch(e){await db.query('ROLLBACK');throw e}finally{db.release()}
}
module.exports=async function cup(req,res,url,admin,origin,ensure,send){
 const json=(status,data)=>send(res,status,JSON.stringify(data),'application/json; charset=utf-8');
 try{
   const pool=admin.pool;
   if(!pool&&(process.env.RENDER||process.env.NODE_ENV==='production'))return json(503,{error:'대회 저장소 연결이 필요합니다.'});
   if(pool)await ensure();
   if(req.method==='GET'){
     if(url.searchParams.has('photo')){
       const id=Number(url.searchParams.get('photo'));
       if(!Number.isInteger(id)||id<1||id>19)return json(400,{});
       const bytes=pool?(await pool.query('SELECT state FROM scoreboard_state WHERE id=$1',[key+'-photo-'+id])).rows[0]?.state.data:await fs.readFile(local+'.'+id+'.webp');
       if(!bytes)return json(404,{});
       return send(res,200,Buffer.from(bytes,'base64'),'image/webp',{'X-Content-Type-Options':'nosniff','Cache-Control':'public,max-age=120'});
     }
     const data=await cupReads.read(pool,async()=>pool?
       (await pool.query('SELECT state FROM scoreboard_state WHERE id=$1',[key])).rows[0]?.state||empty():await localRead());
     if(url.searchParams.get('since')===String(data.rev))return send(res,204,'');
     return json(200,data);
   }
   if(req.method!=='PUT')return json(405,{});
   if(!origin(req)||!admin.authorize(req))return json(403,{error:'관리자 로그인이 필요합니다.'});
   const body=await readBody(req).catch(()=>null);
   if(!body||!valid(body))return json(400,{error:'대진 정보 또는 첨부 사진을 확인하세요.'});
   const next=await cupReads.write(()=>save(pool,body));
   return next?json(200,next):json(409,{error:'다른 관리자가 먼저 저장했습니다. 최신 결과를 확인하세요.'});
 }catch(e){return json(e.code==='ENOENT'?404:503,{error:'대회 정보를 처리하지 못했습니다.'})}
};
