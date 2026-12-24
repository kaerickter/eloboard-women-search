import {test} from 'node:test';
import assert from 'node:assert/strict';
import {diff} from './delta.mjs';
import {applyDelta} from './share/sync.js';

test('ordinary and battle feed rollover, manual edits and removals preserve exact totals',()=>{
  const rows=Array.from({length:1000},(_,i)=>({key:String(i),count:i+1}));
  const first={gifts:rows,battleGifts:rows,donors:{a:{total:10},b:{total:9}},total:19};
  const gift={key:'next',count:17};
  const next={gifts:[gift,...rows.slice(0,-1)],battleGifts:[...rows.slice(1),gift],
    donors:{...first.donors,b:{total:26}},total:36};
  const changed=diff(first,next);
  assert.ok(JSON.stringify(changed).length<500);
  assert.deepEqual(applyDelta(first,changed),next);
  const edited={...next,gifts:[{...gift,message:'new'},...rows.slice(1,-1)],donors:{b:{total:26}},total:26};
  assert.deepEqual(applyDelta(next,diff(next,edited)),edited);
  assert.equal(diff(edited,{total:26}),null);
  assert.equal(first.gifts[0].count,1);
});
