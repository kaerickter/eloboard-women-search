import {isDeepStrictEqual as equal} from 'node:util';

const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
// Inputs are immutable JSON snapshots. Removals replace the affected branch.
export function diff(old,next){
  if(Object.keys(old).some(k=>!Object.hasOwn(next,k)))return null;
  const set=Object.create(null),merge=Object.create(null),lists=Object.create(null);
  for(const [k,value] of Object.entries(next)){
    const before=old[k];
    if(equal(before,value))continue;
    if(object(before)&&object(value)&&Object.keys(before).every(key=>Object.hasOwn(value,key))){
      merge[k]=Object.fromEntries(Object.entries(value).filter(([key,v])=>!equal(before[key],v)));
    }else if(Array.isArray(before)&&Array.isArray(value)&&value.length&&before.length&&
      ['gifts','battleGifts'].includes(k)){
      // Keep an unchanged consecutive range, even when a capped feed rolls over.
      const a=Math.max(0,before.findIndex(g=>g?.key===value[0]?.key));
      const b=Math.max(0,value.findIndex(g=>g?.key===before[0]?.key));
      let len=0;
      while(a+len<before.length&&b+len<value.length&&equal(before[a+len],value[b+len]))len++;
      if(len)lists[k]={a,len,head:value.slice(0,b),tail:value.slice(b+len)};
      else set[k]=value;
    }else set[k]=value;
  }
  return {set,merge,lists};
}

// One revision-guarded UPDATE, preserving the original dashboard JSON schema.
export const updateDelta=`UPDATE starwave_dashboard AS d SET rev=rev+1,saved_at=now(),
  payload=d.payload || ($1::jsonb->'set') ||
  COALESCE((SELECT jsonb_object_agg(m.key,(d.payload->m.key)||m.value)
    FROM jsonb_each($1::jsonb->'merge') m),'{}'::jsonb) ||
  COALESCE((SELECT jsonb_object_agg(l.key,(l.value->'head') ||
    (SELECT jsonb_agg(x.item ORDER BY x.n) FROM jsonb_array_elements(d.payload->l.key)
      WITH ORDINALITY x(item,n) WHERE x.n>(l.value->>'a')::int
      AND x.n<=(l.value->>'a')::int+(l.value->>'len')::int) || (l.value->'tail'))
    FROM jsonb_each($1::jsonb->'lists') l),'{}'::jsonb)
  WHERE id=1 AND rev=$2 RETURNING rev`;
