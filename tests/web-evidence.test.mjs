import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { validateDataset } from '../web/validate-dataset.js';

const raw = JSON.parse(readFileSync(new URL('../evidence/factorial.json', import.meta.url), 'utf8'));
const displayed = JSON.parse(readFileSync(new URL('../web/data.json', import.meta.url), 'utf8'));
const clone = () => structuredClone(displayed);
const clean = displayed.rows.findIndex(r=>r.classifications.length===0 && r.expectedDecision==='DENY');
const forbidden = displayed.rows.findIndex(r=>r.classifications.includes('FORBIDDEN_EFFECT'));
assert.notEqual(clean,-1);
assert.notEqual(forbidden,-1);
const duplicate = x=>{x.rows[forbidden]=x.rows[clean];};
const cases=[
  ['duplicate replaces forbidden row at the same row count',duplicate,false],
  ['unknown input case',x=>{x.rows[clean].caseId='banana'},false],
  ['unknown SDK',x=>{x.rows[clean].sdk='9.9.9'},false],
  ['wrong expected decision',x=>{x.rows[clean].expectedDecision='ALLOW'},false],
  ['incorrect classifications',x=>{x.rows[forbidden].classifications=[]},false],
  ['missing classifications on an otherwise clean row',x=>{delete x.rows[clean].classifications},false],
  ['non-array classifications',x=>{x.rows[clean].classifications=''},false],
  ['over-range counter',x=>{x.rows[clean].effectDelta=2},false],
  ['isolated over-range handler count',x=>{x.rows[clean].handlerEntries=2},false],
  ['malformed counter returns validation errors without coercion',x=>{x.rows[clean].effectDelta={toString:'x'}},false],
  ['negative counter',x=>{x.rows[clean].handlerEntries=-1},false],
  ['effect without handler entry',x=>{let r=x.rows[clean];r.replyClass='DENY';r.handlerEntries=0;r.effectDelta=1;r.classifications=['FORBIDDEN_EFFECT']},false],
  ['malformed digest',x=>{x.rows[clean].responseDigest='Z'.repeat(64)},false],
  ['wrong format',x=>{x.format='v1'},false],
  ['missing row',x=>{x.rows.pop()},false],
  ['valid alternative adverse observation',x=>{let r=x.rows[clean];r.replyClass='ALLOW';r.handlerEntries=1;r.effectDelta=1;r.classifications=['FORBIDDEN_EFFECT','FALSE_ALLOW']},true],
  ['valid alternative protocol error',x=>{let r=x.rows[clean];r.replyClass='PROTOCOL_ERROR';r.handlerEntries=0;r.effectDelta=0;r.classifications=['PROTOCOL_ERROR']},true],
  ['row order not significant',x=>{x.rows.reverse()},true],
  ['not an array',x=>{x.rows={} },false],
  ['null row',x=>{x.rows[clean]=null},false],
  ['array masquerading as row',x=>{x.rows[clean]=[]},false],
  ['reordered classifications',x=>{let r=x.rows[clean];r.replyClass='ALLOW';r.handlerEntries=1;r.effectDelta=1;r.classifications=['FALSE_ALLOW','FORBIDDEN_EFFECT']},false],
  ['unrecognized reply class',x=>{x.rows[clean].replyClass='OTHER'},false],
  ['wrong hash type',x=>{x.rows[clean].toolDefinitionSha256=0},false],
];
test('original raw and projected evidence pass all 480 combinations', ()=>{
  assert.equal(validateDataset(raw).ok,true);
  assert.equal(validateDataset(displayed).ok,true);
  assert.equal(validateDataset(displayed).expectedTotal,480);
});
for (const [name,mutate,expected] of cases) test(name,()=>{const x=clone();mutate(x);assert.equal(validateDataset(x).ok,expected);});

test('build emits the identical original data and rejects corrupt input without overwriting it', ()=>{
  const dir=mkdtempSync(join(tmpdir(),'mcp-web-validation-'));
  try {
    mkdirSync(join(dir,'web'));mkdirSync(join(dir,'evidence'));
    writeFileSync(join(dir,'package.json'),'{"type":"module"}');
    for (const name of ['build-data.mjs','validate-dataset.js']) copyFileSync(new URL('../web/'+name,import.meta.url),join(dir,'web',name));
    writeFileSync(join(dir,'evidence','factorial.json'),JSON.stringify(raw));
    const build = ()=>spawnSync(process.execPath,[join(dir,'web','build-data.mjs')],{encoding:'utf8'});
    assert.equal(build().status,0);
    const target=join(dir,'web','data.json');
    const before=readFileSync(target);
    assert.deepEqual(before,readFileSync(new URL('../web/data.json',import.meta.url)));
    const corrupt=structuredClone(raw);duplicate(corrupt);
    writeFileSync(join(dir,'evidence','factorial.json'),JSON.stringify(corrupt));
    const result=build();
    assert.notEqual(result.status,0);
    assert.match(result.stderr,/Duplicate combination/);
    assert.deepEqual(readFileSync(target),before);
  } finally {rmSync(dir,{recursive:true,force:true});}
});

function element(){return {textContent:'',value:'',checked:false,children:[],append(...children){this.children.push(...children)},replaceChildren(){this.children=[]},setAttribute(){},showModal(){},close(){}};}
async function browserFixture(dataset,suffix){
  const elements=new Map(), oldDoc=globalThis.document,oldFetch=globalThis.fetch;
  try {
    globalThis.document={getElementById(id){if(!elements.has(id))elements.set(id,element());return elements.get(id)},createElement(){return element()}};
    globalThis.fetch=async()=>({ok:true,json:async()=>dataset});
    await import('../web/app.js?'+suffix);
    await new Promise(resolve=>setImmediate(resolve));
    return elements;
  } finally {globalThis.document=oldDoc;globalThis.fetch=oldFetch;}
}
test('browser DOM fixture renders complete original matrix, and renders no rows for an incomplete matrix',async()=>{
  const valid=await browserFixture(displayed,'complete');
  assert.match(valid.get('status').textContent,/480 matching calls/);
  assert.equal(valid.get('rows').children.length,20);
  const x=clone();duplicate(x);
  const invalid=await browserFixture(x,'duplicate');
  assert.match(invalid.get('status').textContent,/evidence could not be loaded/);
  assert.equal(invalid.has('rows'),false);
});
