import test from 'node:test';
import assert from 'node:assert/strict';
import {recordAnswer,recordPreview,validateRecordPatch,fetchEloMatches,parseEloPage,
  getRecordBot,saveRecordBot,refreshRecordBot,importRecordBot} from '../record-bot.mjs';

const row = (date,result,category,name,race='P') => ({date,result,category,name,race});
const saved = {version:1,channelId:'2ahgo1203',enabled:true,
  matchRows:[row('2026-10-25','승','solo_event','주서리'),
    row('2026-10-26','패','college_event','임조이','Z'),
    row('2026-11-05','승','sponsored','주서리')],
  opponentRows:[{name:'주서리',recent:'최근 두 달',total:'전체 전적'}],
  manualOverride:null,manualSuffix:'',manualSaved:[{word:'!이영호',answer:'이벤트 경기',where:'equal',enabled:true}],
  showOpponents:true,showPrevious:true};

test('10월 개인전과 대회가 전월 전적에 들어간다',()=>{
  const preview=recordPreview(saved,'2026-11-09');
  assert.equal(preview.counts.previous.games,2);
  assert.equal(preview.counts.current.games,1);
  assert.match(preview.answer,/10월▶️ 2전1승1패/);
  assert.equal(recordAnswer('!전적',saved,'2026-11-09'),preview.answer);
});
test('상대별·수동 답변과 직접 수정본을 보존한다',()=>{
  assert.equal(recordAnswer('!주서리',saved,'2026-11-09'),'최근 두 달\n전체 전적');
  assert.equal(recordAnswer('!이영호',saved,'2026-11-09'),'이벤트 경기');
  const manual={...saved,manualOverride:'직접 고친 답변'};
  assert.equal(recordAnswer('!전적',manual,'2026-11-09'),'직접 고친 답변');
  assert.equal(recordAnswer('!전적',{...manual,enabled:false},'2026-11-09'),'');
  assert.equal(recordAnswer('!전적',{...manual,channelId:'다른방'},'2026-11-09'),'');
});
test('저장 변경은 허용된 항목만 받는다',()=>{
  assert.doesNotThrow(()=>validateRecordPatch({manualOverride:null,enabled:true}));
  assert.throws(()=>validateRecordPatch({matchRows:[]}),/변경할 수 없는/);
  assert.throws(()=>validateRecordPatch({manualSaved:[{word:'!전적',answer:'덮어쓰기',where:'equal',enabled:true}]}),/수동 답변/);
});
test('EloBoard 페이지를 끝까지 읽고 중복 경기는 한 번만 센다',async()=>{
  const first=Array.from({length:100},(_,i)=>({id:i+1}));
  const fetcher=async url=>({ok:true,json:async()=>url.includes('offset=0')?first:[{id:100},{id:101}]});
  const result=await fetchEloMatches(fetcher);
  assert.equal(result.length,101);
  assert.equal(result[100].id,101);
});
test('EloBoard API가 막히면 공개 선수 페이지에서 전체 경기를 읽는다',async()=>{
  const html=rows=>`<script>self.__next_f.push([1,${JSON.stringify(`abc"initial":${JSON.stringify(rows)}xyz`)}])</script>`;
  assert.deepEqual(parseEloPage(html([{id:1,played_on:'2026-11-11'}])),
    [{id:1,played_on:'2026-11-11'}]);
  const calls=[];
  const matches=Array.from({length:16},(_,i)=>({id:i+1,played_on:i<8?'2026-11-10':'2026-11-11'}));
  const fetcher=async url=>{
    calls.push(url);
    if(url.includes('/api/'))return {ok:false,status:403};
    const query=new URL(url).searchParams;
    const rows=matches.filter(row=>row.played_on>=query.get('from')&&row.played_on<=query.get('to'));
    return {ok:true,text:async()=>html(rows.slice(0,15))};
  };
  const result=await fetchEloMatches(fetcher);
  assert.equal(result.length,16);
  assert.ok(calls.length>5);
  assert.ok(calls.some(url=>url.includes('from=')&&url.includes('to=')));
});
test('새 경기 조회 후에도 수동 답변과 직접 수정본을 지키고 다시 읽는다',async()=>{
  const database={revision:1,data:{...saved,manualOverride:'직접 고친 답변'}};
  const pool={
    async query(sql,params=[]){
      if (sql.startsWith('SELECT')) return {rows:[{revision:database.revision,data:database.data,updated_at:new Date()}]};
      if (sql.startsWith('UPDATE')&&sql.includes('data=data ||')) {
        if (database.revision!==params[2]) return {rowCount:0,rows:[]};
        database.data={...database.data,...JSON.parse(params[0])};database.revision++;
        return {rowCount:1,rows:[{revision:database.revision}]};
      }
      if (sql.startsWith('UPDATE')) {database.data=JSON.parse(params[0]);database.revision++;return {rowCount:1};}
      return {rowCount:0};
    },
    async connect(){return {query:this.query.bind(this),release(){}};}
  };
  const savedAgain=await saveRecordBot(pool,{manualSuffix:'추가 문구'},1);
  assert.equal(savedAgain.manualOverride,'직접 고친 답변');
  await assert.rejects(saveRecordBot(pool,{enabled:false},1),/다른 화면에서/);
  const match={id:9182,played_on:'2026-11-09',division:'women',category:'solo_event',
    participants:[{player_id:627,result:'win'},{player_id:812,name:'새상대',race:'Z'}]};
  const fetcher=async()=>({ok:true,json:async()=>[match]});
  const refreshed=await refreshRecordBot(pool,fetcher,'2026-11-09');
  assert.equal(refreshed.state.manualOverride,'직접 고친 답변');
  assert.equal(refreshed.state.manualSuffix,'추가 문구');
  assert.deepEqual(refreshed.state.manualSaved,saved.manualSaved);
  assert.equal(refreshed.state.matchRows[0].category,'solo_event');
  assert.equal(refreshed.state.opponentRows.some(row=>row.name==='주서리'),true);
  assert.equal(refreshed.state.opponentRows.some(row=>row.name==='새상대'),true);
  assert.equal((await getRecordBot(pool)).matchRows.length,1);
});

test('기존 확장 답변을 가져와도 사이트에 등록한 수동 답변을 보존한다',async()=>{
  const database={revision:1,data:{version:1,channelId:'2ahgo1203',enabled:false,
    matchRows:[],opponentRows:[{name:'임조이',recent:'사이트 최근',total:'사이트 전체'}],
    manualSaved:[{word:'!행사',answer:'사이트 답변',where:'equal',enabled:true}],
    manualOverride:null,manualSuffix:'',showOpponents:true,showPrevious:true}};
  const pool={async query(sql,params=[]){
    if(sql.startsWith('SELECT'))return{rows:[{revision:database.revision,data:database.data,updated_at:new Date()}]};
    if(sql.startsWith('UPDATE')){database.data=JSON.parse(params[0]);database.revision++;return{rowCount:1};}
    return{rowCount:0};
  },async connect(){return{query:this.query.bind(this),release(){}};}};
  const incoming={...saved,opponentRows:[
    {name:'임조이',recent:'이전 최근',total:'이전 전체'},
    {name:'주서리',recent:'최근 두 달',total:'전체 전적'}],
    manualSaved:[{word:'!이영호',answer:'이벤트 경기',where:'equal',enabled:true}]};
  const result=await importRecordBot(pool,incoming,1);
  assert.equal(result.enabled,false);
  assert.equal(result.opponentRows.length,2);
  assert.equal(result.opponentRows[0].recent,'사이트 최근');
  assert.equal(result.manualSaved.length,2);
  assert.equal(result.manualSaved[0].answer,'사이트 답변');
  assert.equal(result.matchRows.length,3);
  await assert.rejects(importRecordBot(pool,incoming,1),/다른 화면에서/);
});
