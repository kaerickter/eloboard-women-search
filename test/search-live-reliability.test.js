const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

test("전적검색은 이전 요청을 취소하고 최신 요청만 렌더링한다", () => {
  const source = read(path.join("public", "app.js"));

  assert.match(source, /state\.activeController\.abort\(\)/);
  assert.match(source, /requestId !== state\.requestId/);
  assert.match(source, /expectedRequestId !== state\.requestId/);
  assert.match(source, /fetchSearchJson/);
  assert.match(source, /validateSearchResponse/);
  assert.match(source, /setSearchState\("empty"/);
  assert.match(source, /setSearchState\("error"/);
  assert.match(source, /url\.protocol === "http:" \|\| url\.protocol === "https:"/);
  assert.match(source, /resetResultPanels\(errorMessage\)/);
  assert.match(source, /검색 서버에 연결할 수 없습니다/);
});

test("첫 화면은 브라우저의 옛 사본 대신 이아깽 서버 저장본을 한 번 요청한다", () => {
  const app = read("public/app.js");
  const input = {}, calls = [];
  const boot = app.slice(app.lastIndexOf('$("nameInput").value = DEFAULT_NAME;'));
  vm.runInNewContext(boot,{DEFAULT_NAME:"이아깽",$:()=>input,search:force=>calls.push([input.value,force])});
  assert.deepEqual(calls,[["이아깽",false]]);
});

test("이아깽 API는 저장된 프로필만 반환하고 기록이 없으면 503을 알린다", async () => {
  const s = read("server.js");
  const start = s.indexOf("if (isIakkangLocalRecordRequest(query, requestedWrId))");
  const route = s.slice(start,s.indexOf('if (url.searchParams.get("profileOnly")', start));
  const run = profile => vm.runInNewContext("(async()=>{"+route+"})()",{
    query:"이아깽",requestedWrId:"627",isIakkangLocalRecordRequest:()=>true,res:{},
    loadStoredIakkangProfile:async()=>profile,summarize:()=>({}),sendRecordJson:(_,body)=>JSON.parse(body),send:(_,code)=>code
  });
  const data=await run({wrId:"627",name:"이아깽",matches:[{result:"승"}]});
  assert.equal(data.localOnly,true);
  assert.equal(data.profile.matches.length,1);
  assert.equal(data.autoDiarySync,null);
  assert.equal(await run(null),503);
});

test("저장본 반복 조회는 계산을 재사용하고 새 저장본은 즉시 반영한다",async()=>{
  const s=read("server.js");
  let current={games:10}, calls=0;
  const ctx=vm.createContext({loadIakkangRecordState:async()=>current,
    iakkangProfileFromState:x=>{calls++;return {games:x.games}},profileCache:new Map(),IAKKANG_API_ID:"627"});
  vm.runInContext(s.slice(s.indexOf("let calculatedIakkangState"),s.indexOf("function isIakkangLocalRecordRequest")),ctx);
  current.matches=[{}];
  await ctx.loadStoredIakkangProfile();
  assert.equal((await ctx.loadStoredIakkangProfile()).games,10);
  assert.equal(calls,1);
  current={games:11,matches:[{},{}]};
  assert.equal((await ctx.loadStoredIakkangProfile()).games,11);
  current=null;
  assert.equal(await ctx.loadStoredIakkangProfile(),null);
});

test("검색 API는 제한 병렬 조회, 요청 합치기, 캐시 대체 응답을 사용한다", () => {
  const source = read("server.js");

  assert.match(source, /dataPromises\.has\(promiseKey\)/);
  assert.match(source, /mapConcurrent\(remainingPages, 6, fetchBoardPage\)/);
  assert.match(source, /mapConcurrent\(remainingPages, 6, fetchBjListPage\)/);
  assert.match(source, /return \{ \.\.\.cached\.data, stale: true \}/);
  assert.match(source, /searchPlayerCandidates\(name\)/);
  assert.match(source, /resultState: query \? \(profile \? "found" : "empty"\)/);
});

test("LIVE 상태는 서버 캐시와 15초 폴링을 사용하고 변경 때만 다시 그린다", () => {
  const client = read(path.join("public", "tiers.js"));
  const server = read("server.js");

  assert.match(client, /LIVE_POLL_MS = 15000/);
  assert.match(client, /scheduleLivePoll\(\)/);
  assert.match(client, /if \(changed\) render\(\)/);
  assert.match(client, /body: JSON\.stringify\(\{ names, refresh: force \}\)/);
  assert.match(client, /\.filter\(\(player\) => matchesDivision\(player\) && matchesUniversity\(player\)\)/);
  assert.match(client, /pendingLiveReload = true/);
  assert.match(client, /safeExternalUrl\(live\?\.broadcastUrl \|\| player\.profileUrl\)/);
  assert.doesNotMatch(client, /live-status\?refresh=1&names=/);
  assert.match(server, /LIVE_CACHE_MS = 1000 \* 15/);
  assert.match(server, /liveStatusPromises\.has\(key\)/);
  assert.match(server, /req\.method === "GET" \|\| req\.method === "POST"/);
  assert.match(server, /mapConcurrent\(prioritizedNames, 10/);
});

test("한 사용자가 확인한 LIVE 상태를 다른 티어표 사용자에게 즉시 공유한다", () => {
  const client = read(path.join("public", "tiers.js"));
  const html = read(path.join("public", "tiers.html"));
  const server = read("server.js");

  assert.match(html, /\/socket\.io\/socket\.io\.js/);
  assert.match(client, /liveSocket\.emit\("live:subscribe"/);
  assert.match(client, /liveSocket\.on\("live:statuses"/);
  assert.match(client, /connectLiveStatusSharing\(\)/);
  assert.match(client, /LIVE_SHARED_SYNC_MS = 1000/);
  assert.match(client, /scheduleSharedLiveSync\(\)/);
  assert.match(server, /socket\.on\("live:subscribe"/);
  assert.match(server, /socket\.emit\("live:statuses"/);
  assert.match(server, /io\.emit\("live:statuses"/);
  assert.match(server, /liveStatuses: sharedLiveStatuses/);
  assert.match(server, /sharedAt: new Date\(cached\.cacheTime\)\.toISOString\(\)/);
});

test("사용자가 검증한 LIVE 방송 ID를 고정 별칭과 채널 캐시에 동일하게 유지한다", () => {
  const aliases = JSON.parse(read(path.join("data", "soop-aliases.json")));
  const channels = JSON.parse(read(path.join("data", "soop-channels.json")));
  const verified = {
    "나무늘봉순": "yjk011599",
    "기나": "rlsk0705",
    "뚜미": "eeceec",
    "꼬니부깅": "kitty1029",
    "몽순": "totlllsz",
    "조은": "zalalz",
    "김설": "rnfma14",
    "밍가": "tato1104",
    "경콩": "rudzhd123",
    "단비송": "thdeksql",
    "김바다": "littlekim12",
    "온도이": "ode0411",
    "묘묘묫": "miiing0620",
    "사사삼": "bangsong12",
    "아라미": "aram1213",
    "우리밍": "kmj05317",
    "유녜": "ktulsun00",
    "으냉이": "rhakdncjs90",
    "핑핑♥": "nreupne",
    "슈슈": "ldk8481",
  };

  for (const [name, broadcastId] of Object.entries(verified)) {
    assert.equal(channels[name], broadcastId, `${name} 채널 캐시`);
    assert.equal(aliases[name]?.broadcastId, broadcastId, `${name} 고정 별칭`);
  }
  assert.equal(channels["핑핑"], "nreupne", "기존 핑핑 이름 채널 캐시");
  assert.equal(aliases["핑핑"]?.broadcastId, "nreupne", "기존 핑핑 이름 고정 별칭");
  assert.equal(new Set(Object.values(verified)).size, Object.keys(verified).length);
});

test("슈슈는 5티어 표시명을 유지하면서 슈슈♥의 ldk8481 방송에 연결한다", () => {
  const server = read("server.js");
  const aliases = JSON.parse(read(path.join("data", "soop-aliases.json")));
  const channels = JSON.parse(read(path.join("data", "soop-channels.json")));
  const roster = JSON.parse(read(path.join("data", "tier-roster.json"))).players;
  const player = roster.find((item) => item.name === "슈슈");

  assert.ok(player);
  assert.equal(String(player.tier).replace("티어",""), "5");
  assert.equal(player.name, "슈슈");
  assert.equal(channels["슈슈"], "ldk8481");
  assert.equal(aliases["슈슈"]?.broadcastId, "ldk8481");
  assert.equal(aliases["슈슈"]?.searchName, "슈슈♥");
  assert.deepEqual(aliases["슈슈"]?.stationNames, ["슈슈♥"]);
  assert.match(server, /"슈슈": \{\s*broadcastId: "ldk8481",\s*searchName: "슈슈♥"/);
});

test("핑핑은 nreupne 채널과 닉네임으로 고정되어 다른 동명이인을 선택하지 않는다", () => {
  const server = read("server.js");
  const roster = JSON.parse(read(path.join("data", "tier-roster.json"))).players;
  const player = roster.find((item) => item.name === "핑핑");

  assert.ok(player);
  assert.equal(String(player.tier).replace("티어",""), "6");
  assert.doesNotMatch(JSON.stringify(roster), /"name":"핑핑♥"/);
  assert.match(server, /"핑핑": \{\s*broadcastId: "nreupne"/);
  assert.match(server, /if \(pinnedBroadcastId\) return candidateId === pinnedBroadcastId;/);
});
