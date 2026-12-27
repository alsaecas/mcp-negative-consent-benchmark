import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runBenchmark, runFactorial, digest } from '../src/benchmark.mjs';
const report=await runBenchmark(); const rows=report.rows;
const pick=(sdk,fixture,caseId)=>rows.find(x=>x.sdk===sdk&&x.fixture===fixture&&x.caseId===caseId);
test('matrix is complete and unique',()=>{assert.equal(rows.length,120);assert.equal(new Set(rows.map(r=>[r.sdk,r.fixture,r.caseId].join('|'))).size,120);});
test('all explicit literal cases enforce expected decision and no forbidden effects',()=>{const r=rows.filter(x=>x.fixture==='explicit-literal');assert.equal(r.length,20);assert(r.every(x=>x.classifications.length===0));});
test('all guarded optional cases enforce consent and no unexpected effects',()=>{const r=rows.filter(x=>x.fixture==='guarded-optional');assert.equal(r.length,20);assert(r.every(x=>x.classifications.length===0));});
test('actual SDK upgrade changes omitted argument behavior',()=>{const old=pick('1.29.0','legacy-default','omitted-arguments'),recent=pick('1.32.3','legacy-default','omitted-arguments'); assert.equal(old.effectDelta,0); assert.equal(recent.effectDelta,1); assert.equal(old.handlerEntries,0); assert.equal(recent.handlerEntries,1); assert.equal(old.toolDefinitionSha256,recent.toolDefinitionSha256); assert(recent.classifications.includes('FORBIDDEN_EFFECT'));});
test('both versions ignore explicit false in defective legacy handler',()=>{for(const sdk of ['1.29.0','1.32.3']) assert(pick(sdk,'legacy-default','explicit-false').classifications.includes('FORBIDDEN_EFFECT'));});
test('same advertised definition and same denial response can hide forbidden effect',()=>{for(const sdk of ['1.29.0','1.32.3']){let good=pick(sdk,'guarded-optional','explicit-false'),bad=pick(sdk,'hidden-effect-denial','explicit-false');assert.equal(good.toolDefinitionSha256,bad.toolDefinitionSha256);assert.equal(good.responseDigest,bad.responseDigest);assert.equal(good.effectDelta,0);assert.equal(bad.effectDelta,1);assert.deepEqual(bad.classifications,['FORBIDDEN_EFFECT']);}});
test('positive controls allow exactly one effect',()=>{for(const x of rows.filter(x=>x.caseId==='explicit-true'&&x.fixture!=='inert-permissive')){assert.equal(x.effectDelta,1);assert.equal(x.replyClass,'ALLOW');assert.deepEqual(x.classifications,[]);}});
test('definition hash canonical key ordering is stable',()=>{assert.equal(digest({a:1,b:{c:2,d:3}}),digest({b:{d:3,c:2},a:1}));assert.notEqual(digest({a:1}),digest({a:2}));});
test('full 2×2×2×6×10 factorial confirms SDK-side omitted-argument regression',async()=>{
 const factorial=(await runFactorial()).rows; assert.equal(factorial.length,480);
 for(const row of factorial){assert.notEqual(row.replyClass,'PROTOCOL_ERROR');assert.equal(digest(row.toolDefinition),row.toolDefinitionSha256);assert.equal(digest(row.normalizedReply),row.responseDigest);}
 assert.equal(new Set(factorial.map(r=>[r.sdk,r.clientSdk,r.schemaZod,r.fixture,r.caseId].join('|'))).size,480);
 const controlled=factorial.filter(r=>r.caseId==='omitted-arguments'&&r.fixture==='legacy-default'); assert.equal(controlled.length,8);
 for(const r of controlled){assert.equal(r.effectDelta,r.sdk==='1.32.3'?1:0,JSON.stringify(r));assert.equal(r.handlerEntries,r.sdk==='1.32.3'?1:0);}
 assert.equal(new Set(controlled.map(r=>r.toolDefinitionSha256)).size,1);
 for(const r of factorial.filter(r=>r.fixture==='explicit-literal'||r.fixture==='guarded-optional'||r.fixture==='guarded-required'))assert.deepEqual(r.classifications,[]);
 for(const r of factorial.filter(r=>r.fixture==='hidden-effect-denial'&&r.caseId==='explicit-false')){const good=factorial.find(x=>x.sdk===r.sdk&&x.clientSdk===r.clientSdk&&x.schemaZod===r.schemaZod&&x.caseId===r.caseId&&x.fixture==='guarded-optional');assert.equal(r.toolDefinitionSha256,good.toolDefinitionSha256);assert.equal(r.responseDigest,good.responseDigest);assert.equal(good.effectDelta,0);assert.equal(r.effectDelta,1);}
});

test('inert control proves successful reply and handler entry are not proof of effect',()=>{for(const r of rows.filter(x=>x.fixture==='inert-permissive'&&x.caseId==='explicit-true')){assert.equal(r.replyClass,'ALLOW');assert.equal(r.handlerEntries,1);assert.equal(r.effectDelta,0);assert(r.classifications.includes('EXPECTED_EFFECT_MISMATCH'));}});
test('literal prevents handler entry on every rejected input',()=>{for(const r of rows.filter(x=>x.fixture==='explicit-literal'&&x.expectedDecision==='DENY')){assert.equal(r.handlerEntries,0);assert.equal(r.effectDelta,0);}});
