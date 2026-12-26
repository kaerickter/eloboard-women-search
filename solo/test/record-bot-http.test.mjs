import test from 'node:test';
import assert from 'node:assert/strict';
import {Readable} from 'node:stream';
import {createApp} from '../web.mjs';

test('방송기록 로그인 후 전적 화면·저장·기존 답변 가져오기 요청을 처리한다',async()=>{
  const database={revision:1,data:{version:1,channelId:'2ahgo1203',enabled:false,
    matchRows:[],opponentRows:[],manualSaved:[],manualOverride:null,manualSuffix:'',
    showOpponents:true,showPrevious:true,fetchedAt:null}};
  let reads=0;
  const pool={async query(sql,params=[]){
    if(sql.startsWith('SELECT'))reads++;
    if(sql.startsWith('SELECT'))return{rows:[{revision:database.revision,data:database.data,updated_at:new Date()}]};
    if(sql.startsWith('UPDATE')&&sql.includes('data=data ||')){
      if(database.revision!==params[2])return{rowCount:0};
      database.data={...database.data,...JSON.parse(params[0])};database.revision++;return{rowCount:1};
    }
    if(sql.startsWith('UPDATE')){database.data=JSON.parse(params[0]);database.revision++;return{rowCount:1};}
    return{rowCount:0};
  },async connect(){return{query:this.query.bind(this),release(){}};}};
  const store={pool,revision:1,async init(){return false;},async manualTargets(){return[];}};
  const collector={runtime:{status:'paused'},status(){},async close(){}};
  const app=await createApp({password:'test-password',store,collector,usage:false,
    refreshRecordBot:async()=>({state:{...database.data},matches:5,changed:1})});
  async function request(method,url,payload,cookie=''){
    const req=Readable.from(payload===undefined?[]:[Buffer.from(JSON.stringify(payload))]);
    req.method=method;req.url=url;req.headers={host:'elo-kitten.onrender.com',cookie,
      origin:'https://elo-kitten.onrender.com'};req.socket={remoteAddress:'127.0.0.1'};
    const response={headers:{},setHeader(name,value){this.headers[name]=value;},
      writeHead(status,headers){this.status=status;Object.assign(this.headers,headers);},
      end(value){this.body=String(value||'');}};
    await app.handle(req,response);
    return response;
  }
  try{
    let response=await request('GET','/solo/api/record-bot');
    assert.equal(response.status,401);
    response=await request('POST','/solo/login',{password:'test-password'});
    assert.equal(response.status,200);
    const cookie=response.headers['set-cookie'].split(';')[0];
    let reports=0,hints=0;
    collector.bjId='main';
    collector.suspectMissingEnd=()=>hints++;
    store.report=async()=>{
      reports++;
      await new Promise(resolve=>setImmediate(resolve));
      return {total:reports,sessions:[{bjId:'main',endedAt:reports===1?null:'closed'},{bjId:'guest',endedAt:null}]};
    };
    const report=()=>request('GET','/solo/api/report',undefined,cookie);
    const batch=await Promise.all(Array.from({length:20},report));
    assert.ok(batch.every(r=>r.status===200&&JSON.parse(r.body).total===1));
    assert.equal(reports,1);
    store.revision++;
    assert.equal(JSON.parse((await report()).body).total,2);
    assert.equal(hints,1);
    response=await request('GET','/solo/record-bot',undefined,cookie);
    assert.equal(response.status,200);
    assert.match(response.body,/기존 답변 가져오기/);
    response=await request('GET','/solo/api/record-bot',undefined,cookie);
    assert.equal(JSON.parse(response.body).data.enabled,false);
    const before=reads;
    for(let i=0;i<10;i++)await request('GET','/solo/api/record-bot',undefined,cookie);
    assert.equal(reads,before);
    response=await request('POST','/solo/api/record-bot/import',{revision:1,data:{channelId:'2ahgo1203',matchRows:[],
        opponentRows:[{name:'주서리',recent:'최근',total:'전체'}],manualSaved:[]}},cookie);
    assert.equal(response.status,200);
    assert.equal(JSON.parse(response.body).data.opponentRows.length,1);
    response=await request('GET','/solo/api/record-bot',undefined,cookie);
    assert.equal(JSON.parse(response.body).data.opponentRows[0].name,'주서리');
    response=await request('POST','/solo/api/record-bot',{revision:2,patch:{enabled:true}},cookie);
    assert.equal(response.status,200);
    assert.equal(JSON.parse(response.body).data.enabled,true);
    response=await request('GET','/solo/api/record-bot',undefined,cookie);
    assert.equal(JSON.parse(response.body).data.enabled,true);
    response=await request('POST','/solo/api/record-bot/refresh',{},cookie);
    assert.equal(response.status,202);
    await new Promise(resolve=>setImmediate(resolve));
    response=await request('GET','/solo/api/record-bot/refresh',undefined,cookie);
    assert.equal(JSON.parse(response.body).status,'done');
    assert.equal(JSON.parse(response.body).matches,5);
    response=await request('POST','/solo/api/record-bot/token',{},cookie);
    assert.equal(response.status,404);
  }finally{await app.close();}
});

test('전적 저장소 오류가 나도 기존 방송기록 화면과 상태 조회는 열린다',async()=>{
  const store={revision:1,pool:{async query(){throw Error('record bot unavailable');}},
    async init(){return false;},async manualTargets(){return[];}};
  const collector={runtime:{status:'paused'},status(){},async close(){}};
  const app=await createApp({password:'test-password',store,collector,usage:false});
  async function request(url,cookie=''){
    const req=Readable.from([]);req.method='GET';req.url=url;
    req.headers={host:'elo-kitten.onrender.com',cookie};
    const res={headers:{},setHeader(name,value){this.headers[name]=value;},
      writeHead(status,headers){this.status=status;Object.assign(this.headers,headers);},
      end(value){this.body=String(value||'');}};
    await app.handle(req,res);return res;
  }
  try{
    const login=Readable.from([Buffer.from(JSON.stringify({password:'test-password'}))]);
    login.method='POST';login.url='/solo/login';login.headers={host:'elo-kitten.onrender.com'};
    login.socket={remoteAddress:'127.0.0.1'};
    const response={headers:{},setHeader(name,value){this.headers[name]=value;},
      writeHead(status,headers){this.status=status;Object.assign(this.headers,headers);},end(){}};
    await app.handle(login,response);
    const cookie=response.headers['set-cookie'].split(';')[0];
    assert.equal((await request('/solo/record-bot',cookie)).status,200);
    assert.equal((await request('/solo/api/record-bot',cookie)).status,503);
    assert.equal((await request('/solo/',cookie)).status,200);
    assert.equal((await request('/solo/api/status',cookie)).status,200);
  }finally{await app.close();}
});

test('SOOP 서버 계정이 설정되면 방송기록 로그인으로 자동답변을 켠다',async()=>{
  const database={revision:1,data:{channelId:'2ahgo1203',enabled:false,
    matchRows:[],opponentRows:[],manualSaved:[],manualOverride:null,manualSuffix:'',
    showOpponents:true,showPrevious:true}};
  const pool={async query(sql,params=[]){
    if(sql.startsWith('SELECT'))return {rows:[{revision:database.revision,data:database.data}]};
    if(sql.startsWith('UPDATE')){
      assert.equal(params[2],database.revision);
      database.data={...database.data,...JSON.parse(params[0])};database.revision++;
      return {rowCount:1};
    }
    throw Error('unexpected query');
  }};
  let checks=0,closed=0;
  const recordWorker={status:{configured:true,state:'paused'},start(){},
    check(){checks++;},async close(){closed++;}};
  const store={pool,revision:1,async init(){return false;},async manualTargets(){return[];}};
  const collector={runtime:{status:'paused'},status(){},async close(){}};
  const app=await createApp({password:'test-password',store,collector,usage:false,recordWorker});
  const req=Readable.from([Buffer.from(JSON.stringify({password:'test-password'}))]);
  req.method='POST';req.url='/solo/login';req.headers={host:'elo-kitten.onrender.com'};
  req.socket={remoteAddress:'127.0.0.1'};
  const res={headers:{},setHeader(name,value){this.headers[name]=value;},
    writeHead(status,headers){this.status=status;Object.assign(this.headers,headers);},end(){}};
  try {
    await app.handle(req,res);
    assert.equal(res.status,200);
    assert.equal(database.data.enabled,true);
    assert.equal(checks,1);
  } finally {await app.close();}
  assert.equal(closed,1);
});
