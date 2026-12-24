import fs from 'node:fs';
import path from 'node:path';
import {createHash,randomBytes} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import {SpawnDiaryAdmin} from '../spawn-diary-admin.js';
import {publicState} from './public-view.mjs';
import * as collector from './collector.mjs';
import {openStore} from './store.mjs';
import {diff} from './delta.mjs';
const root=import.meta.dirname;
const bootDigest='5d00482764a493e90fb02aa0dd50613e9096ac8050603d75157c03b9ba1b3bd5';
const digest=buf=>createHash('sha256').update(buf).digest('hex');
const key=()=>randomBytes(32).toString('hex');
async function read(req){
  let size=0;const chunks=[];
  for await(const chunk of req){size+=chunk.length;if(size>32768)throw Error('요청이 너무 큽니다.');chunks.push(chunk)}
  return Buffer.concat(chunks).toString('utf8');
}
const jsonBody=async req=>JSON.parse(await read(req)||'{}');
const ranks=Object.fromEntries(['회장','부회장','사장','부사장','전무','상무','이사','부장','차장','과장','대리','주임','사원','계약직','인턴','석사과정','대학생','4학년 휴학생','4학년 재학생'].map((title,i)=>[i+1,title]));
function displayTitles(s){
  if(s.rankTitlesEdited)return s.titles;
  const titles={...ranks,...s.titles};
  if(titles[2]==='대표이사')titles[2]='부회장';
  return titles;
}
function cleanView(s){
  const {shareToken,giftDiagnostics,...view}=s;
  return {...view,titles:displayTitles(s)};
}
export async function createApp(pool){
  const admin=new SpawnDiaryAdmin();
  if(!admin.configured)throw Error('Login required');
  const store=await openStore(pool);
  const data=store.data;
  const sessions=new Map();
  const assets=new Set(fs.readdirSync(path.join(root,'dist/assets')));
  const cache=new Map();
  function encode(kind,build){
    const version=collector.revision();
    const prior=cache.get(kind);
    if(prior?.version!==version){
      const body=Buffer.from(JSON.stringify(build()));
      const etag='"'+digest(body)+'"';
      if(prior?.etag===etag){prior.version=version;return prior;}
      const value=JSON.parse(body);
      const patch=prior&&diff(prior.value,value);
      const history=patch?[...prior.history,{from:prior.etag,patch}].slice(-12):[];
      let bytes=0;
      for(let i=history.length-1;i>=0;i--){
        history[i].size??=Buffer.byteLength(JSON.stringify(history[i].patch));
        bytes+=history[i].size;
        if(bytes>Math.min(1024*1024,body.length)){history.splice(0,i+1);break;}
      }
      cache.set(kind,{version,body,value,history,etag,gzip:gzipSync(body,{level:3})});
    }
    return cache.get(kind);
  }
  async function handle(req,res){
    res.setHeader('Cache-Control','no-store');
    res.setHeader('X-Robots-Tag','noindex, nofollow');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://profile.img.sooplive.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    const url=new URL(req.url,'http://localhost');
    const p=url.pathname.slice('/starwave'.length);
    url.pathname=p;
    const get=req.method==='GET'||req.method==='HEAD';
    const reply=(code,value,type='application/json; charset=utf-8')=>{
      if(type.startsWith('application/json')&&value?.broadcasts&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){
        res.writeHead(code,{'Content-Type':type,'Content-Encoding':'gzip','Vary':'Accept-Encoding'});
        return res.end(gzipSync(JSON.stringify(value),{level:3}));
      }
      res.writeHead(code,{'Content-Type':type});
      res.end(type.startsWith('application/json')?JSON.stringify(value):value);
    };
    const asset=file=>{
      const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css','.gif':'image/gif','.png':'image/png'}[path.extname(file)];
      if(file.startsWith('dist/assets/')||type?.startsWith('image/'))res.setHeader('Cache-Control','private, max-age=86400');
      const stream=fs.createReadStream(path.join(root,file));
      res.setHeader('Content-Type',type);
      stream.on('error',()=>{if(!res.headersSent)res.writeHead(404);res.end()}).pipe(res);
    };
    const stateReply=(kind,fn)=>{
      const item=encode(kind,fn);
      res.setHeader('ETag',item.etag);
      res.setHeader('Cache-Control','private, no-cache');
      const base=req.headers['x-starwave-base']?.replace(/^W\//,'');
      res.setHeader('X-Starwave-Version',item.etag);
      res.setHeader('Vary','Cookie, Accept-Encoding, X-Starwave-Base');
      if(base){
        res.setHeader('Cache-Control','private, no-store');
        if(base===item.etag){res.writeHead(204);return res.end();}
        const idx=item.history.findIndex(x=>x.from===base);
        if(idx>=0){
          const changes=Buffer.from(JSON.stringify(item.history.slice(idx).map(x=>x.patch)));
          if(changes.length<item.body.length){
            res.setHeader('X-Starwave-Delta','1');
            if(changes.length>900&&/\bgzip\b/.test(req.headers['accept-encoding']||'')){
              res.setHeader('Content-Encoding','gzip');
              res.writeHead(200,{'Content-Type':'application/json'});
              return res.end(gzipSync(changes));
            }
            res.writeHead(200,{'Content-Type':'application/json'});
            return res.end(changes);
          }
        }
      }
      if(req.headers['if-none-match']===item.etag){res.writeHead(304);return res.end()}
      const compressed=/\bgzip\b/.test(req.headers['accept-encoding']||'');
      if(compressed)res.setHeader('Content-Encoding','gzip');
      res.writeHead(200,{'Content-Type':'application/json; charset=utf-8'});
      res.end(compressed?item.gzip:item.body);
    };
    const deny=()=>reply(403,{error:'권한이 없습니다.'});
    if(!p){res.writeHead(302,{Location:'/starwave/'});return res.end()}
    if(p==='/healthz'&&get)return reply(store.failed()?503:200,{ok:!store.failed()});
    // The first deployment accepts only one exact, pre-approved roster. Never replaces an existing row.
    if(p==='/initial-roster'&&req.method==='POST'&&store.empty()){
      const raw=await read(req);
      if(digest(raw)!==bootDigest)return deny();
      const {list}=JSON.parse(raw);
      if(!store.empty()||!list.length||list.length>50)return deny();
      data.broadcasts=list.map(({bjId,name})=>({bjId,name,status:'stopped',total:0,events:0,broadNo:0}));
      data.startedAt=new Date().toISOString();
      await collector.handle(req,res,new URL('http://localhost/api/start'),()=>{},jsonBody);
      await store.flush();
      await new Promise(resolve=>setTimeout(resolve,10000));
      const count=status=>data.broadcasts.filter(b=>b.status===status).length;
      return reply(201,{start:data.startedAt,total:data.broadcasts.length,connected:count('connected'),waiting:count('waiting'),errors:count('error'),pending:count('connecting')+count('reconnecting'),sample:data.broadcasts.find(b=>b.error)?.error?.slice(0,100)});
    }
    if(!get && req.headers.origin!==((req.headers['x-forwarded-proto']||'http').split(',')[0].trim()+'://'+req.headers.host))return deny();
    if(get&&['/balloon-cluster.png','/balloon-burst-user.gif'].includes(p))return asset('share'+p);
    if(p.startsWith('/view/')){
      if(!get||!data.shareToken||!p.startsWith('/view/'+data.shareToken+'/'))return deny();
      const leaf=p.slice(('/view/'+data.shareToken+'/').length);
      if(leaf==='rank.css')return asset('share/rank.css');
      if(leaf==='sync.js')return asset('share/sync.js');
      if(leaf==='api/view')return stateReply('share',()=>({...publicState(collector.snapshot()),rankTitles:displayTitles(data),battleEffects:data.effects}));
      const file=new Map([['','viewer.html'],['dusan','dusan.html'],['viewer.js','viewer.js'],['dusan.js','dusan.js']]).get(leaf);
      return file?asset('share/'+file):deny();
    }
    const session=req.headers.cookie?.match(/(?:^|;\s*)starwave=([a-f0-9]{64})(?:;|$)/)?.[1];
    const cookie=(value,ttl)=>res.setHeader('Set-Cookie','starwave='+value+'; Path=/starwave; HttpOnly; SameSite=Strict; Max-Age='+ttl+(process.env.NODE_ENV==='production'?'; Secure':''));
    if(p==='/login'&&req.method==='POST'){
      const result=admin.login(req,(await jsonBody(req)).password);
      if(result.error)return reply(result.status,{error:'비밀번호 또는 로그인 시도 횟수를 확인하세요.'});
      for(const [k,v] of sessions)if(v<=Date.now())sessions.delete(k);
      const sid=key();sessions.set(sid,Date.now()+43200000);cookie(sid,43200);
      return reply(200,{ok:true});
    }
    if(get&&p==='/login.js')return asset('login.js');
    if(!(sessions.get(session)>Date.now())){
      if(get&&['/','/dusan','/manage'].includes(p))return asset('login.html');
      return reply(401,{error:'로그인이 필요합니다.'});
    }
    if(p==='/logout'&&req.method==='POST'){sessions.delete(session);cookie('',0);return reply(200,{ok:true})}
    if(get&&['/','/dusan'].includes(p))return asset('dist/index.html');
    if(get&&p.startsWith('/assets/')&&assets.has(p.slice(8)))return asset('dist'+p);
    if(get&&p==='/manage')return asset('share/admin.html');
    if(get&&p==='/manage/admin.js')return asset('share/admin.js');
    if(get&&p==='/manage/status')return reply(200,{running:!!data.shareToken,online:!store.failed(),url:data.shareToken?'/starwave/view/'+data.shareToken+'/':''});
    if(p.startsWith('/manage/')&&req.method==='POST'){
      if(p==='/manage/start')data.shareToken ||= key();
      else if(p==='/manage/stop')data.shareToken='';
      else if(p==='/manage/effects')data.effects=!!(await jsonBody(req)).battleEffects;
      else if(p==='/manage/titles-v2'){
        const obj=await jsonBody(req);
        data.rankTitlesEdited=true;
        data.titles=Object.fromEntries(Object.entries(obj).filter(([k,v])=>/^\d{1,3}$/.test(k)&&typeof v==='string').map(([k,v])=>[k,v.slice(0,40)]));
      }else return deny();
      collector.publish();await store.flush();return reply(200,{ok:true});
    }
    if(get&&p==='/api/state'){
      if(store.failed())return reply(503,{error:'집계 저장 재시도 중'});
      return stateReply('admin',()=>cleanView(collector.snapshot()));
    }
    if(p.startsWith('/api/')){
      let result;
      await collector.handle(req,res,url,(code,value)=>{result={code,value}},jsonBody);
      if(!get)await store.flush();
      return reply(result.code,result.value?.broadcasts?cleanView(result.value):result.value);
    }
    return deny();
  }
  return {handle,close:store.close};
}
