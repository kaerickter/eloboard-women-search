import test from 'node:test';
import assert from 'node:assert/strict';
import {RecordChatWorker,createSoopConnection} from '../record-chat-worker.mjs';

function fixture() {
  const data = {revision:1,channelId:'2ahgo1203',enabled:true,matchRows:[],
    opponentRows:[{name:'임조이',recent:'⚔️임조이(Z) 0승 2패 👉최근2달전적',
      total:'⚔️임조이(Z) 24승 26패 (48.0% ➤ 전체전적)'}],
    manualSaved:[{word:'!이벤트',answer:'이벤트 답변',where:'equal',enabled:true}],
    manualOverride:'전적 답변',manualSuffix:'',showOpponents:true,showPrevious:true};
  const pool = {query:async () => ({rows:[{revision:1,data}]})};
  const sockets = [];
  const connect = () => {
    const listeners = new Map();
    const chat = {ws:{readyState:1,close(){this.readyState=3;}},_connected:true,_entered:true,
      on(event,handler){listeners.set(event,handler);},
      async connect(){listeners.get('enterChatRoom')?.({});},
      async sendChat(answer){chat.sent.push(answer);return true;},
      stopPingInterval(){},sent:[],emit(event,payload){listeners.get(event)?.(payload)}};
    sockets.push(chat);return chat;
  };
  return {data,pool,sockets,connect};
}

test('idle polls reuse settings, but explicit changes and commands always use current data',async t=>{
  t.mock.method(process,'uptime',()=>200);
  const f=fixture();
  let now=10000,reads=0;
  const worker=new RecordChatWorker({query(...args){reads++;return f.pool.query(...args);}},
    {userId:'manager',password:'test',connect:f.connect,clock:()=>now});
  try{
    for(let i=0;i<120;i++){await worker.check(false);now+=30000;}
    assert.equal(reads,1);
    await worker.check(false);
    assert.equal(reads,1);
    now=3*3600000;
    await worker.check(false);
    assert.equal(reads,2);
    f.data.manualOverride='수정된 전적';
    await worker.onMessage({userId:'user',comment:'!전적'});
    assert.deepEqual(f.sockets[0].sent,['수정된 전적']);
    f.data.enabled=false;
    await worker.check();
    assert.equal(worker.chat,null);
    assert.equal(reads,4);
  }finally{await worker.close();}
});

test('SOOP adapter verifies TLS certificates', () => {
  const chat=createSoopConnection({userId:'manager',password:'test-only'});
  assert.equal(chat.createAgent().options.rejectUnauthorized,true);
});

test('server answers records and manual rules without a browser, ignores self and repeats', async () => {
  const f=fixture(), worker=new RecordChatWorker(f.pool,{userId:'manager',password:'test-only',connect:f.connect,
    clock:()=>100000});
  await worker.check();
  assert.equal(worker.status.state,'connected');
  await worker.onMessage({userId:'viewer',comment:'!전적'});
  await worker.onMessage({userId:'viewer',comment:'!전적'});
  await worker.onMessage({userId:'manager',comment:'!임조이'});
  await worker.onMessage({userId:'other',comment:'!임조이'});
  await worker.onMessage({userId:'other',comment:'!이벤트'});
  assert.deepEqual(f.sockets[0].sent,['전적 답변',
    '⚔️임조이(Z) 0승 2패 👉최근2달전적\n⚔️임조이(Z) 24승 26패 (48.0% ➤ 전체전적)',
    '이벤트 답변']);
  f.data.enabled=false;
  await worker.check();
  assert.equal(worker.status.state,'paused');
  assert.equal(f.sockets[0].ws.readyState,3);
  await worker.close();
});

test('missing credentials and SOOP failures do not change saved answers', async () => {
  const f=fixture();
  const without=new RecordChatWorker(f.pool,{userId:'',password:'',connect:f.connect});
  await without.check();
  assert.equal(without.status.state,'credentials-needed');
  assert.equal(f.sockets.length,0);
  const failure=new RecordChatWorker(f.pool,{userId:'manager',password:'test-only',
    connect:()=>({on(){},connect:async()=>{throw Error('offline');}})});
  await failure.check();
  assert.equal(failure.status.state,'retrying');
  assert.equal(f.data.enabled,true);
  assert.equal(f.data.manualOverride,'전적 답변');
  await without.close();await failure.close();
});
