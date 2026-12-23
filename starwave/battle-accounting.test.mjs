import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyBattle, manualBattle } from './battle-accounting.mjs';
import { accountingView } from './mission-accounting.mjs';
const event = { type:'GIFT', is_relay:false, bj_id:'bj', key:72985, image:'mission_gift_02', uuid:'one', user_id:'user', user_nick:'후원자', gift_count:500 };
const create = () => ({ broadcasts:[{bjId:'bj',name:'방송',total:100}], donors:{}, gifts:[] });
test('manual battle add, reload and delete leave automatic gifts and regular totals intact', () => {
  const s=create(); applyBattle(s,'bj',event);
  assert.equal(manualBattle(s,'bj','후원자',197),true);
  const loaded=JSON.parse(JSON.stringify(s));
  assert.equal(accountingView(loaded).broadcasts[0].battleTotal,697);
  assert.equal(accountingView(loaded).donors.bj['manual-battle:후원자'].manualBattle,true);
  assert.equal(manualBattle(loaded,'bj','후원자',0,true),true);
  assert.equal(accountingView(loaded).broadcasts[0].battleTotal,500);
  assert.equal(accountingView(loaded).broadcasts[0].total,100);
  assert.equal(manualBattle(loaded,'bj','후원자',0,true),false);
  for (const n of [0,-1,1.5,Infinity]) assert.equal(manualBattle(loaded,'bj','후원자',n),false);
});
test('battle separate from settled totals; donor badge data; idempotent views and duplicate events', () => {
  const s=create(); assert.equal(applyBattle(s,'bj',event),true); assert.equal(applyBattle(s,'bj',event),false);
  const view=accountingView(s); assert.equal(view.broadcasts[0].total,100); assert.equal(view.broadcasts[0].battleTotal,500);
  assert.equal(view.donors.bj.user.battleTotal,500); assert.equal(view.donors.bj.user.total,0);
  assert.deepEqual(accountingView(s),view); assert.deepEqual(accountingView(JSON.parse(JSON.stringify(s))),view);
});
test('reject challenges, relay, wrong room, invalid amount, missing identity', () => {
  for (const patch of [{type:'CHALLENGE_GIFT'},{is_relay:true},{bj_id:'other'},{gift_count:0},{gift_count:1.5},{image:'challenge_mission_gift_02'},{uuid:''},{user_id:''}]) assert.equal(applyBattle(create(),'bj',{...event,...patch}),false);
});
