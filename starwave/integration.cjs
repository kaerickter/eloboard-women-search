let app, getPool, retry, retryMs=30000;
function load(){
  return app ||= import('./web.mjs').then(m=>m.createApp(getPool())).then(value=>{retryMs=30000;clearTimeout(retry);return value;}).catch(err=>{
    app=null;
    console.warn('STARWAVE connection pending',err.code||err.name);
    clearTimeout(retry);
    retry=setTimeout(()=>load().catch(()=>{}),retryMs);
    retryMs=Math.min(600000,retryMs*2);
    retry.unref();
    throw err;
  });
}
exports.boot=readPool=>{
  getPool=readPool;
  if(process.env.DATABASE_URL && process.env.SPAWN_DIARY_ADMIN_PASSWORD)load().catch(()=>{});
};
exports.handle=async(req,res)=>{
  try{await (await load()).handle(req,res);}
  catch(err){
    if(!res.headersSent)res.writeHead(503,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});
    if(!res.writableEnded)res.end(JSON.stringify({error:'별풍선 집계 저장소 연결을 확인 중입니다.'}));
  }
};
exports.close=async()=>{clearTimeout(retry);if(app)await (await app).close()};
