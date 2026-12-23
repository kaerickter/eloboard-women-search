import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exportTables, toCsv, toTsv, toText } from './donation-export.ts';
test('ranks restart per broadcast and comments stay separate from totals',()=>{
 const broadcasts=[{bjId:'a',name:'방송 A',total:300},{bjId:'b',name:'방송 B',total:50}];
 const comments=[{text:'응원, "해요"\n두 번째 줄\t끝',at:'2026-09-08T10:00:00Z',count:100,giftKey:'g',source:'nearby-chat'},{text:'추가 코멘트',at:'2026-09-08T10:00:01Z',count:100,giftKey:'g',source:'nearby-chat'}];
 const donors={a:{one:{donor:'한글♥',donorId:'one',total:100,regularTotal:80,missionTotal:20,events:1,comments},two:{donor:'둘',total:200,events:2}},b:{three:{donor:'셋',total:50,events:1}}};
 const original=JSON.stringify(donors), tables=exportTables(broadcasts,donors,'2026-09-08T10:00:00Z');
 assert.equal(tables.exportedAt,'2026-09-08 19:00:00');
 assert.deepEqual(tables.rankings.slice(1).map(r=>r[3]),[1,2,1]);
 assert.equal(tables.rankings.length,4); assert.equal(tables.comments.length,3);
 assert.equal(JSON.stringify(donors),original);
 assert.ok(toCsv(tables.comments).includes('"응원, ""해요""\n두 번째 줄\t끝"'));
 const tsv=toTsv(tables.comments); assert.equal(tsv.split('\r\n').length,3); assert.equal(tsv.split('\r\n')[1].split('\t').length,10);
 const text=toText(tables,broadcasts); assert.ok(text.includes('일반 80개 / 도전미션 정산 20개 / 대결미션 0개 / 전체 합계 100개')); assert.ok(text.includes('    두 번째 줄\t끝'));
});
test('battle amounts and manual corrections export separately with combined ranking',()=>{
 const broadcasts=[{bjId:'a',name:'방송',total:100,battleTotal:197}];
 const donors={a:{a:{donor:'일반',total:100,events:1},b:{donor:'보정',total:0,battleTotal:197,manualBattle:true,events:1}}};
 const original=JSON.stringify(donors);
 const tables=exportTables(broadcasts,donors,'2026-09-10T00:00:00Z');
 assert.equal(tables.rankings[1][4],'보정');
 assert.equal(tables.rankings[1][8],0);
 assert.equal(tables.rankings[1][12],197);
 assert.equal(tables.rankings[1][13],197);
 assert.equal(tables.rankings[1][10],'직접 입력');
 assert.ok(toText(tables,broadcasts).includes('대결미션 197개'));
 assert.ok(toTsv(tables.rankings).includes('대결미션 선물'));
 assert.ok(toCsv(tables.rankings).includes('197'));
 assert.equal(tables.comments.length,1);
 assert.equal(JSON.stringify(donors),original);
});
test('spreadsheet formulas are escaped but numeric amounts remain numbers',()=>{
 const rows=[['=HYPERLINK("x")','  +1','@SUM(A1)','-text',123,'일반']];
 const tsv=toTsv(rows); assert.equal(tsv.split('\t')[0],"'=HYPERLINK(\"x\")"); assert.equal(tsv.split('\t')[4],'123'); assert.ok(toCsv(rows).startsWith('\uFEFF'));
});
test('legacy messages have unknown time/count; empty scopes export headers',()=>{
 const tables=exportTables([{bjId:'a',name:'A',total:1}],{a:{d:{donor:'D',total:1,events:1,lastMessage:'기존 문구'}}},'2026-09-08T10:00:00Z');
 assert.equal(tables.comments[1][5],''); assert.equal(tables.comments[1][6],''); assert.equal(exportTables([],{},'2026-09-08T10:00:00Z').rankings.length,1);
});
