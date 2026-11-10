const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const script=fs.readFileSync(path.join(__dirname,'../public/record-bot.js'),'utf8');

test('관리 화면에서 저장·전적 갱신·기존 답변 파일 가져오기를 처리한다',async()=>{
  const nodes=new Map();
  function element(id){if(!nodes.has(id))nodes.set(id,{id,textContent:'',value:'',checked:false,disabled:false,
    children:[],files:[],replaceChildren(){this.children=[];},append(...items){this.children.push(...items);},
    focus(){},reset(){},setAttribute(){}});return nodes.get(id);}
  const data={version:1,revision:1,channelId:'2ahgo1203',enabled:true,matchRows:[],
    opponentRows:[{name:'주서리',recent:'최근 2달',total:'전체 전적'}],manualSaved:[],
    manualOverride:null,manualSuffix:'',fetchedAt:null};
  let state={...data};
  const context=vm.createContext({
    document:{getElementById:element,createElement:()=>({className:'',textContent:'',children:[],append(...items){this.children.push(...items);}}),hidden:false},
    window:{},
    location:{origin:'https://elo-kitten.onrender.com',href:'https://elo-kitten.onrender.com/solo/record-bot'},
    fetch:async(url,options={})=>{
      if(url.endsWith('/api/record-bot/import')){const input=JSON.parse(options.body);
        state={...state,manualSaved:input.data.manualSaved,revision:state.revision+1};}
      if(url.endsWith('/api/record-bot/refresh'))return{ok:true,status:200,json:async()=>({state,preview:{answer:'!전적 답변',counts:{current:{games:1},today:{games:1},previous:{games:0}},manual:false},matches:1,changed:1})};
      if(options.method==='POST'){const input=JSON.parse(options.body);state={...state,...input.patch,revision:state.revision+1};}
      return{ok:true,status:200,json:async()=>({data:state,
        preview:{answer:state.manualOverride||'!전적 답변',counts:{current:{games:1},today:{games:1},previous:{games:0}},manual:state.manualOverride!==null},
        })};
    },
    setInterval:()=>0,Date,Promise,console
  });
  vm.runInContext(script,context);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(element('current').textContent,'1');
  assert.equal(element('opponents').children.length,1);
  element('answer').value='직접 고친 답변';
  await element('save-answer').onclick();
  assert.equal(state.manualOverride,'직접 고친 답변');
  await element('refresh').onclick();
  assert.equal(state.manualOverride,'직접 고친 답변');
  element('import-file').files=[{size:100,text:async()=>JSON.stringify({...data,
    manualSaved:[{word:'!이영호',answer:'이벤트 경기',where:'equal',enabled:true}]})}];
  await element('import').onclick();
  assert.equal(element('manual-list').children.length,1);
  assert.equal(element('enabled').disabled,false);
});
