'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const ctx={crypto:require('crypto').webcrypto,Uint32Array,window:{},C:{binkhamash:{},dorar:{},hail:{}}};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('qa/moderate-variety.js','utf8'),ctx);
const report={checks:[],errors:[]},row=(d,u='حبة',productId='local')=>({d,u,productId,q:1,p:20}),inv=names=>({rows:names.map(x=>row(x))});
function test(name,fn){fn();report.checks.push({name,passed:true});console.log('PASS '+name)}
const ref=xs=>({id:'G1',company:'binkhamash',compositions:xs.map(x=>ctx.dwCrossComposition(x.rows))});
test('one-item-replacement-is-sufficient',()=>{const x=ctx.dwCrossComparison([inv(['A','B','C','E'])],ref([inv(['A','B','C','D'])]));assert.equal(x.changed,1);assert.equal(x.identicalGroup,false)});
test('one-item-count-change-is-sufficient',()=>{assert.equal(ctx.dwCrossComparison([inv(['A','B','C'])],ref([inv(['A','B'])])).changed,1)});
test('shared-products-remain-allowed',()=>{const x=ctx.dwCrossComparison([inv(['A','B']),inv(['A','D'])],ref([inv(['A','C']),inv(['A','E'])]));assert.equal(x.changed,2)});
test('reordering-invoices-is-not-new-variety',()=>{assert.equal(ctx.dwCrossComparison([inv(['B']),inv(['A'])],ref([inv(['A']),inv(['B'])])).identicalGroup,true)});
test('row-order-local-IDs-and-quantities-do-not-hide-copy',()=>{const a=inv(['A','B']),b={rows:[row('B','حبة','dorar-1'),row('A','حبة','dorar-2')]};b.rows[0].q=10;assert.equal(ctx.dwCrossComparison([b],ref([a])).identicalGroup,true)});
test('normalization-and-units',()=>{assert.equal(ctx.dwCrossComposition([row(' A  B ')]),ctx.dwCrossComposition([row('A B')]));assert.notEqual(ctx.dwCrossComposition([row('A','متر')]),ctx.dwCrossComposition([row('A','حبة')]))});
test('partial-similarity-does-not-block-a-group',()=>{const x=ctx.dwCrossComparison([inv(['A']),inv(['C'])],ref([inv(['A']),inv(['B'])]));assert.equal(x.unchanged,1);assert.equal(x.identicalGroup,false)});
test('fresh-seeds-under-identical-input',()=>{assert.equal(new Set(Array.from({length:1000},()=>ctx.dwFreshGroupSeed('same'))).size,1000)});
(async()=>{try{
 let reads=0;const referenceInvoice={invoiceNo:'1',generatedBatchId:'G1',rows:[row('A')]};
 let list=[{id:'G0',company:'dorar',count:1,invoiceNos:['2']},{id:'G1',company:'binkhamash',count:1,invoiceNos:['1']},{id:'OLD',company:'hail',count:1,invoiceNos:['3']}];
 ctx.DAYWALKER={data:{groups:{list:async()=>list},invoices:()=>({get:async()=>{reads++;return referenceInvoice}})}};
 let x=await ctx.dwLoadCrossReference('dorar',1);assert.equal(x.id,'G1');assert.equal(reads,1);report.checks.push({name:'only-latest-other-company-group-read',passed:true});
 referenceInvoice.generatedBatchId='changed';assert.equal(await ctx.dwLoadCrossReference('dorar',1),null);report.checks.push({name:'removed-or-regrouped-reference-is-not-stale',passed:true});
 ctx.window.DAYWALKER_USERS=ctx.DAYWALKER_USERS={can:()=>false};reads=0;assert.equal(await ctx.dwLoadCrossReference('dorar',1),null);assert.equal(reads,0);report.checks.push({name:'unreadable-company-not-accessed',passed:true});
 const html=fs.readFileSync('node_modules/electron/dist/resources/app/index.html','utf8');let scripts=0;
 for(const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)){const type=m[1].match(/type=["']([^"']+)["']/)?.[1];if(/src=/.test(m[1])||(type&&!/javascript|ecmascript/.test(type))||!m[2].trim())continue;new vm.Script(m[2],{filename:m[1].match(/id=["']([^"']+)/)?.[1]||'inline'});scripts++}report.checks.push({name:'production-inline-javascript-parses',passed:true,evidence:{scripts}});
 }catch(e){report.errors.push(e.stack);process.exitCode=1}finally{fs.writeFileSync('artifacts/variety-unit.json',JSON.stringify(report,null,2));console.log(report.checks.length+' checks',report.errors)}})();
