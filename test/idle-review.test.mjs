import test from 'node:test';
import assert from 'node:assert/strict';
import nextReview from '../idle-review.cjs';
import {Collector} from '../solo/collector.mjs';

test('idle recovery windows align without delaying a known broadcast end',async t=>{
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
  assert.equal(reads,4);
  c.runtime.sessionId='live';
  await c.offline(c.generation);
  assert.deepEqual(ended,[]);
  now+=5000;
  await c.offline(c.generation);
  assert.deepEqual(ended,['live']);
});
