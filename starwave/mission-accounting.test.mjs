import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyMission, accountingView, nearbyChat } from './mission-accounting.mjs';
const fresh = () => ({ broadcasts:[{bjId:'test',name:'방송',total:500,events:2}],gifts:[],donors:{test:{user:{donorId:'user',donor:'후원자',total:500,events:2}}},missions:{} });
const gift = {type:'CHALLENGE_GIFT',key:1,uuid:'gift-1',user_id:'user',user_nick:'후원자',gift_count:100,title:'미션'};
const settle = {type:'CHALLENGE_SETTLE',key:'1',uuid:'settle-1',settle_count:100};
test('only settlement adds money; replay/restart/changed settlement UUID never adds twice',()=>{
 const s=fresh(); applyMission(s,'test',gift); assert.equal(accountingView(s).broadcasts[0].total,500);
 applyMission(s,'test',{type:'CHALLENGE_NOTICE',key:1,uuid:'notice',mission_status:'SUCCESS'}); assert.equal(accountingView(s).broadcasts[0].total,500);
 applyMission(s,'test',settle); applyMission(s,'test',settle); applyMission(s,'test',{...settle,uuid:'other'});
 const view=accountingView(JSON.parse(JSON.stringify(s))); assert.equal(view.broadcasts[0].total,600); assert.equal(view.donors.test.user.total,600); assert.equal(view.donors.test.user.missionTotal,100); assert.equal(view.gifts.length,1); assert.equal(s.broadcasts[0].total,500);
});
test('failure, relay and wrong broadcaster do not credit; unknown donors never guessed',()=>{
 const s=fresh(); applyMission(s,'test',{...gift,is_relay:true}); applyMission(s,'test',{...gift,bj_id:'other'}); assert.equal(Object.keys(s.missions).length,0);
 applyMission(s,'test',gift); applyMission(s,'test',{type:'CHALLENGE_NOTICE',key:1,uuid:'fail',mission_status:'FAIL'}); assert.equal(accountingView(s).broadcasts[0].total,500);
 const unknown=fresh(); applyMission(unknown,'test',settle); const v=accountingView(unknown); assert.equal(v.broadcasts[0].unassignedMissionTotal,100); assert.equal(v.donors.test.user.total,500);
});
test('out-of-order contributions resolve exact allocation without double total',()=>{
 const s=fresh(); applyMission(s,'test',settle); applyMission(s,'test',gift); const v=accountingView(s); assert.equal(v.broadcasts[0].total,600); assert.equal(v.donors.test.user.total,600);
});
test('nearby comments link only unambiguous same broadcaster/donor within 30 seconds',()=>{
 const s=fresh(); s.gifts=[{key:'g',bjId:'test',donorId:'user',count:500,at:'2026-09-08T10:00:00.000Z'}];
 assert.equal(nearbyChat(s,'test',['<b>응원</b>','user(2)'],'2026-09-08T10:00:10.000Z'),true);
 assert.equal(s.donors.test.user.comments[0].source,'nearby-chat'); assert.equal(s.broadcasts[0].total,500);
 assert.equal(nearbyChat(s,'test',['다른 말','other'],'2026-09-08T10:00:11.000Z'),false);
 assert.equal(nearbyChat(s,'test',['늦은 말','user'],'2026-09-08T10:01:00.000Z'),false);
 s.gifts.push({...s.gifts[0],key:'g2'}); assert.equal(nearbyChat(s,'test',['모호함','user'],'2026-09-08T10:00:20.000Z'),false);
});
