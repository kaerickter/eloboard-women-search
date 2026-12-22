const test = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const fs = require("node:fs");
const path = require("node:path");
const { Server } = require("socket.io");
const { io } = require("socket.io-client");
const { once } = require("node:events");
const { setTimeout: wait } = require("node:timers/promises");

delete process.env.DATABASE_URL;
process.env.ROOM_DATA_FILE = path.join(fs.mkdtempSync(path.join(require("node:os").tmpdir(), "room-check-")), "rooms.json");
const { setupCollaboration } = require("../collaboration-server");
const source = fs.readFileSync(path.join(__dirname, "../public/collaboration.js"), "utf8");
const server = new Server();
let base;
test.before(async () => {
  await setupCollaboration(server);
  server.listen(0);
  base = "http://127.0.0.1:" + server.httpServer.address().port;
});
test.after(async () => { await wait(200); await server.close(); });

for (const [feature, field, initial] of [
  ["bingo", "title", {title:"A",cells:["14","21"]}],
  ["kill-bet","chickenKillValue",{chickenKillValue:1}],
  ["scoreboard","title",{title:"A",names:["선수"]}],
  ["pubg-intense","title",{title:"A",teamNames:["팀명"]}]
]) test(feature + ": 방 전환 직전 입력은 이전 방에만 저장", {timeout:5000}, async t => {
  const socket = io(base,{transports:["websocket"]});
  const peer = io(base,{transports:["websocket"]});
  t.after(()=>{socket.close();peer.close()});
  const storage = {getItem(){return null},setItem(){},removeItem(){}};
  const window = {io:()=>socket};
  vm.runInNewContext(source,{window,sessionStorage:storage,localStorage:storage,crypto,URL,
    history:{replaceState(){}},location:{href:base},setTimeout,clearTimeout});
  window.RealtimeRoom.prototype.mount = function(){
    this.root = {querySelector:()=>({})};
    for(const name of ["createButton","joinButton","roomPanel","input","statusNode","presenceNode"]) this[name]={};
  };
  let resolveJoin;
  const room = new window.RealtimeRoom({feature,getState:()=>initial,
    applyState:(state,meta)=>{if(meta.joined) resolveJoin(state)}});
  const activate=fn=>new Promise(resolve=>{resolveJoin=resolve;fn()});
  await Promise.all([once(socket,"connect"),once(peer,"connect")]);
  const oldState=await activate(()=>room.create());
  const old=room.code;
  const other=await peer.emitWithAck("room:create",{feature,state:initial});
  const value=field==="title"?"edited":7;
  room.sendSet(field,value,300);
  await activate(()=>room.join(other.code));
  await wait(410);
  const read=async code=>(await peer.emitWithAck("room:join",{feature,code})).state;
  const stable=state=>JSON.parse(JSON.stringify(state,(key,v)=>key==="serverNow"?undefined:v));
  assert.deepEqual(stable(await read(other.code)),stable(other.state));
  assert.deepEqual(stable(await read(old)),stable({...oldState,[field]:value}));
  assert.equal((await peer.emitWithAck("room:patch",{feature,code:other.code,path:field,value})).ok,false);
  room.sendSet(field,value,300);
  const fresh=await activate(()=>room.create());
  const freshCode=room.code;
  assert.deepEqual(stable(await read(other.code)),stable({...other.state,[field]:value}));
  assert.deepEqual(stable(await read(freshCode)),stable(fresh));
  const restored=await activate(()=>room.join(old));
  assert.deepEqual(stable(restored),stable({...oldState,[field]:value}));
});
