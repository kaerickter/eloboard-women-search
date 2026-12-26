import test from 'node:test';
import assert from 'node:assert/strict';
import nextReview from '../idle-review.cjs';
import {Collector} from '../solo/collector.mjs';

test('one initial lookup, no periodic idle reads and prompt known broadcast end',async t=>{
  const hour=3600000;
  assert.equal(nextReview(0,20),100000);
  let now=3*hour,reads=0,ended=[];
  t.mock.method(Date,'now',()=>now);
  t.mock.method(process,'uptime',()=>300);
  const c=new Collector({
    openSession:async()=>{reads++;return null;},
    lease:async()=>true,end:async id=>ended.push(id),release:async()=>{}
  });
  for(let i=0;i<2880;i++){
    await c.offline(c.generation);
    now+=30000;
  }
  assert.equal(reads,1);
  c.runtime.sessionId='live';
  await c.offline(c.generation);
  assert.deepEqual(ended,[]);
  now+=5000;
  await c.offline(c.generation);
  assert.deepEqual(ended,['live']);
});

test('missing end hint: recheck twice, wait for ownership and close only the open session',async t=>{
  t.mock.method(process,'uptime',()=>300);
  let open=null,owner=false,reads=0;
  const ended=[],timers=[];
  const c=new Collector({
    openSession:async()=>{reads++;return open;},
    lease:async()=>owner,end:async id=>{ended.push(id);open=null;},release:async()=>{}
  });
  c.enabled=true;
  c.schedule=ms=>timers.push(ms);
  const offline=()=>c.offline(c.generation);
  await offline();
  open='missed';
  c.suspectMissingEnd();
  c.suspectMissingEnd();
  assert.equal(timers.filter(ms=>ms===100).length,1);
  await offline();
  assert.equal(timers.at(-1),5000);
  assert.deepEqual(ended,[]);
  await offline();
  assert.equal(timers.at(-1),15000);
  assert.deepEqual(ended,[]);
  owner=true;
  await offline();
  assert.deepEqual(ended,['missed']);
  await offline();
  const baseline=reads;
  await offline();
  assert.equal(reads,baseline);
  c.runtime.sessionId='still-live';
  c.suspectMissingEnd();
  assert.equal(timers.filter(ms=>ms===100).length,1);
});
