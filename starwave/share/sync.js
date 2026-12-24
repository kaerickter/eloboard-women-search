// Each page keeps a private, immutable baseline. Never merge from UI state.
export function applyDelta(previous,{set,merge,lists}){
  const next={...previous,...set};
  for(const [key,fields] of Object.entries(merge)){
    next[key]={...previous[key],...fields};
  }
  for(const [key,{a,len,head,tail}] of Object.entries(lists)){
    const keep=previous[key].slice(a,a+len);
    if(keep.length!==len)throw Error('Invalid feed range');
    next[key]=[...head,...keep,...tail];
  }
  return next;
}

export function reader(url,timeout=8000){
  let tag='',state,pending;
  async function load(){
    const response=await fetch(url,{cache:'no-store',headers:tag?{'X-Starwave-Base':tag}:{},
      signal:AbortSignal.timeout(timeout)});
    if(response.status===401)return {login:true};
    if(!response.ok)throw Error('Starwave unavailable');
    if(response.status===204)return {changed:false};
    try{
      const data=await response.json();
      state=response.headers.get('X-Starwave-Delta')==='1'?data.reduce(applyDelta,state):data;
      tag=response.headers.get('x-starwave-version')||response.headers.get('etag')||'';
      return {changed:true,value:structuredClone(state)};
    }catch(error){tag='';throw error;}
  }
  return ()=>pending??=load().finally(()=>{pending=null;});
}
