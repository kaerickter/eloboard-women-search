import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {EventEmitter} from 'node:events';
import {setImmediate as settle} from 'node:timers/promises';

test('replace only stale rooms, preserve accounting, ignore late callbacks and retry offline',async t=>{
  t.mock.timers.enable({apis:['setTimeout']});
  const rooms=[];
  class Socket extends EventEmitter {
    static OPEN=1;
    readyState=1;
    constructor(url){super();this.id=url.split('/').at(-1);rooms.push(this)}
    terminate(){this.readyState=3;this.emit('close')}
    close(){this.terminate()}
    packet(code,fields=[]){
      const body='\f'+fields.join('\f')+'\f';
      this.emit('message',Buffer.from('xx'+String(code).padStart(4,'0')+String(body.length).padStart(6,'0')+'00'+'0'.repeat(36)+body));
    }
  }
  globalThis.testRoomSocket=Socket;
  const hooks=registerHooks({resolve(name,ctx,next){
    return name==='ws'?{url:'data:text/javascript,export default globalThis.testRoomSocket',shortCircuit:true}:next(name,ctx);
  }});
  const c=await import('./collector.mjs');
  hooks.deregister();
  delete globalThis.testRoomSocket;
  let number=10;
  t.mock.method(globalThis,'fetch',async(_,init)=>{
    const id=init.body.get('bid');
    const bno=id==='a'?number:100;
    if(bno===-1)throw Error('network');
    return {ok:true,json:async()=>({CHANNEL:{RESULT:bno?1:0,BNO:bno,BJID:id,CHATNO:bno,FTK:'test',CHDOMAIN:'test'}})};
  });
  const data={collecting:true,broadcasts:['a','b'].map(bjId=>({bjId,total:1113,events:1})),donors:{},gifts:[],missions:{},battleGifts:{old:{count:11710}},dusan:{},participants:{a:['guest']}};
  let writes=0;
  c.init(data,()=>writes++);
  t.after(()=>c.shutdown());
  const tick=async ms=>{t.mock.timers.tick(ms);await settle()};
  await settle();
  const [old,other]=rooms;
  old.packet(2);other.packet(2);
  number=-1;await tick(30000);
  assert.equal(old.readyState,1);
  number=11;await tick(30000);
  assert.equal(rooms.length,3);
  assert.equal(other.readyState,1);
  assert.equal(old.readyState,3);
  rooms[2].packet(2);
  assert.equal(data.broadcasts[0].broadNo,11);
  assert.equal(writes,0);
  old.packet(18,['','id','nick','50']);
  rooms[2].packet(18,['','id','nick','50']);
  assert.equal(data.broadcasts[0].total,1163);
  assert.equal(data.broadcasts[0].events,2);
  assert.equal(data.battleGifts.old.count,11710);
  assert.equal(data.gifts.length,1);
  assert.deepEqual(data.participants.a,['guest']);
  number=0;await tick(30000);
  assert.equal(rooms[2].readyState,1);
  await tick(5000);
  assert.equal(data.broadcasts[0].status,'waiting');
  number=12;await tick(30000);
  rooms[3].packet(2);
  assert.equal(data.broadcasts[0].broadNo,12);
  assert.equal(data.broadcasts[0].total,1163);
  c.shutdown();await tick(60000);
  assert.equal(rooms.length,4);
});
