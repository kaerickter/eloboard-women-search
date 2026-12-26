const test=require("node:test");
const assert=require("node:assert/strict");
const createCache=require("../shared-state-cache");

test("공유 조회 합치기, 저장 후 즉시 반영, 실패 및 만료 시 재조회",async()=>{
  let now=0,reads=0,version=0;
  const pool={},cache=createCache(()=>now,()=>200);
  const read=()=>cache.read(pool,async()=>{reads++;return version;});
  assert.deepEqual(await Promise.all([read(),read(),read()]),[0,0,0]);
  assert.equal(reads,1);
  await cache.write(async()=>++version);
  assert.equal(await read(),1);
  assert.equal(reads,2);
  await assert.rejects(cache.write(async()=>{throw Error("conflict");}),/conflict/);
  await assert.rejects(cache.read(pool,async()=>{throw Error("offline");}),/offline/);
  assert.equal(await read(),1);
  now+=900001;
  await read();
  assert.equal(reads,3);
  now=3*3600000; // 12:00 KST
  await read();
  assert.equal(reads,4);
});

test("저장 중 이전 응답이 늦게 도착해도 새 값을 덮지 않는다",async()=>{
  const pool={},cache=createCache(Date.now,()=>120);
  let release;
  const old=cache.read(pool,()=>new Promise(resolve=>{release=resolve;}));
  await cache.write(async()=>2);
  assert.equal(await cache.read(pool,async()=>2),2);
  release(1);
  await old;
  assert.equal(await cache.read(pool,async()=>3),2);
});
