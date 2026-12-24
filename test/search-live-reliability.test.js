const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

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

test("검색 API는 제한 병렬 조회, 요청 합치기, 캐시 대체 응답을 사용한다", () => {
  const source = read("server.js");

  assert.match(source, /dataPromises\.has\(promiseKey\)/);
  assert.match(source, /mapConcurrent\(remainingPages, 6, fetchBoardPage\)/);
  assert.match(source, /mapConcurrent\(remainingPages, 6, fetchBjListPage\)/);
  assert.match(source, /return \{ \.\.\.cached\.data, stale: true \}/);
  assert.match(source, /searchAllPlayerCandidates\(query, force\)/);
  assert.match(source, /searchAllPlayerCandidates\(query, true\)/);
  assert.match(source, /resultState: query \? \(profile \? "found" : "empty"\)/);
});

test("LIVE 상태는 서버 캐시와 15초 폴링을 사용하고 변경 때만 다시 그린다", () => {
  const client = read(path.join("public", "tiers.js"));
  const server = read("server.js");

  assert.match(client, /LIVE_POLL_MS = 15000/);
  assert.match(client, /scheduleLivePoll\(\)/);
  assert.match(client, /if \(changed\) render\(\)/);
  assert.match(client, /if \(force\) \{\s*await loadLive\(true\)/);
  assert.match(server, /body\.refresh === true/);
  assert.match(client, /safeExternalUrl\(live\?\.broadcastUrl \|\| player\.profileUrl\)/);
  assert.doesNotMatch(client, /live-status\?refresh=1&names=/);
  assert.match(server, /LIVE_CACHE_MS = 1000 \* 15/);
  assert.match(server, /liveStatusPromises\.has\(key\)/);
  assert.match(server, /mapConcurrent\(prioritizedNames, 10,/);
});

function implementation(source, name) {
  const fn = source.match(new RegExp("^(?:async )?function " + name + "[(][\\s\\S]*?^}", "m"));
  assert.ok(fn, name);
  return fn[0];
}

test("남녀 검색: 동시 요청 합치기, 캐시, 강제 재조회와 남성 검색 대체", async () => {
  const server = read("server.js");
  const functions = ["normalizeName","reuseShortResult","searchAllPlayerCandidates","searchAllPlayerCandidatesUncached"];
  let calls=0;
  const search = new Function("searchPlayerCandidates","searchMenPlayerDirect","searchMenPlayerCandidates",
    "const playerCandidateResults=new Map(), playerCandidateRequests=new Map();\n"+
    functions.map(n=>implementation(server,n)).join("\n")+"\nreturn searchAllPlayerCandidates;")(
      async name=>{calls++;return name==="이아깽"?[{name}]:[];},
      async name=>name==="조기석"?[{name}]:[],
      async name=>name==="유영진"?[{name}]:[]);
  await Promise.all([search("이아깽"),search("이아깽")]);
  assert.equal((await search("이아깽"))[0].name,"이아깽");
  assert.equal(calls,1);
  await search("이아깽",true);
  assert.equal(calls,2);
  for(const name of ["조기석","유영진"])assert.equal((await search(name))[0].name,name);
  assert.deepEqual(await search("없는선수"),[]);
});

test("LIVE 자동·수동 조회는 350명 상한을 지키고 마지막 선수까지 합친다",async()=>{
  const source=read("public/tiers.js");
  const calls=[];
  const lookup=new Function("fetch",["keyOf","fetchLiveBatch","fetchLiveStatuses"]
    .map(n=>implementation(source,n)).join("\n")+"\nreturn fetchLiveStatuses;")(async (url,options)=>{
      assert.equal(url,"/api/live-status");
      assert.equal(options.method,"POST");
      const {names,refresh}=JSON.parse(options.body);
      calls.push([names.length,refresh]);
      return {ok:true,json:async()=>({statuses:names.map(name=>({name,isLive:true}))})};
    });
  const names=Array.from({length:351},(_,i)=>"선수"+i);
  assert.equal((await lookup(names.slice(0,346))).size,346);
  const result=await lookup([...names,names[0]],true);
  assert.equal(result.size,351);
  assert.equal(result.get("선수350").isLive,true);
  assert.deepEqual(calls,[[346,false],[350,true],[1,true]]);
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
  };

  for (const [name, broadcastId] of Object.entries(verified)) {
    assert.equal(channels[name], broadcastId, `${name} 채널 캐시`);
    assert.equal(aliases[name]?.broadcastId, broadcastId, `${name} 고정 별칭`);
  }
  assert.equal(new Set(Object.values(verified)).size, Object.keys(verified).length);
});
