const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.resolve(__dirname, "..");
const src = fs.readFileSync(path.join(root, "server.js"), "utf8");

test("투표: 중복 조회 합치기, 515 대기, 이전 순위 유지, 자동 복구", async () => {
  let now = 100000, requests = 0, broken = true;
  const ctx = vm.createContext({
    SOOP_VOTE_API:"https://example.invalid", AbortSignal, decodeEntities:x=>x,
    Date:class extends Date { static now(){return now} },
    console:{warn(){}},
    fetch:async()=>{
      requests++;
      return broken ? {ok:false,status:515} : {ok:true,json:async()=>({data:[{p_comment_no:1,like_cnt:requests}]})};
    }
  });
  vm.runInContext(src.slice(src.indexOf("let soopVoteCache"),src.indexOf("function requestIsSameOrigin")),ctx);
  const load=ctx.loadSoopVoteRankings;
  const [a,b]=await Promise.all([load(),load()]);
  assert.equal(a.stale,true);
  assert.equal(b.rankings,null);
  await load(true);
  assert.equal(requests,1);
  broken=false;
  now+=61000;
  assert.equal((await load()).rankings[0].likes,2);
  broken=true;
  const saved=await load(true);
  assert.equal(saved.stale,true);
  assert.equal(saved.rankings[0].likes,2);
  now+=61000;
  broken=false;
  assert.equal((await load()).rankings[0].likes,4);
});

test("메뉴에 연결된 로컬 스크립트와 스타일 누락 검사",()=>{
  const dir=path.join(root,"public");
  for(const name of [...fs.readdirSync(dir).filter(f=>f.endsWith(".html")),"scoreboard-app/index.html"]){
    const html=fs.readFileSync(path.join(dir,name),"utf8");
    for(const [,url] of html.matchAll(/(?:src|href)="([^"]+\.(?:js|css)(?:\?[^"]*)?)"/g)){
      const u=new URL(url,"http://localhost/"+name);
      if(u.hostname!=="localhost"||u.pathname==="/socket.io/socket.io.js")continue;
      assert.ok(fs.existsSync(path.join(dir,u.pathname)),name+" → "+url);
    }
  }
});
