'use strict';
const {waitCondition}=require('./wait-condition.cjs');
const assert=require('node:assert/strict');
module.exports=async function(ctx){
 const {page,test,click,fill,select,fields,waitReady,generated,snapshot,retained,checkInvoices,write,report}=ctx;
 async function route(id){await page.keyboard.press('Escape');await click('[data-sb="'+id+'"]');}
 let gid;
 await test('60-product-required-name','UI validation',async()=>{
  await route('products');await click('#dwpmAdd');await fill('#dwpmName','');await click('#dwpmSave');assert.ok((await page.locator('#dwpmStatus').innerText()).includes('مطلوب'));await click('#dwpmClose');
 });
 await test('61-product-create-shared-three-companies','UI with persisted identities',async()=>{
  await click('#dwpmAdd');await fill('#dwpmName','QA COPPER CONNECTOR');await fill('#dwpmUnitInput','حبة');await fill('#dwpmCategoryInput','QA CATEGORY');await fill('#dwpmPrice',91.9);await fill('#dwpmStock',200);await fill('#dwpmNotes','Synthetic UI product');await click('#dwpmSave');
  await page.waitForFunction(()=>!document.getElementById('dwpmOverlay').classList.contains('open'));
  const rows=await page.evaluate(async()=>{const a=[];for(const c of ['binkhamash','dorar','hail'])a.push((await DAYWALKER.data.products(c).all()).find(x=>x.name==='QA COPPER CONNECTOR'));return a;});
  assert.ok(rows.every(x=>x&&x.price===91.9&&x.stockQty===200));assert.equal(new Set(rows.map(x=>x.globalProductId)).size,1);gid=rows[0].globalProductId;return rows;
 });
 await test('62-product-search-filter-edit-sort','UI and shared update',async()=>{
  assert.ok(gid);await fill('#dwpmSearch','QA COPPER');await select('#dwpmCategory','QA CATEGORY');await select('#dwpmUnit','حبة');assert.equal(await page.locator('#dwpmBody button[data-act="edit"]').count(),1);
  await click('#dwpmBody button[data-act="edit"]');await fill('#dwpmPrice',120);await fill('#dwpmStock',300);await click('#dwpmSave');await page.waitForFunction(()=>!document.getElementById('dwpmOverlay').classList.contains('open'));
  const prices=await page.evaluate(async gid=>{const a=[];for(const c of ['binkhamash','dorar','hail'])a.push((await DAYWALKER.data.products(c).all()).find(x=>x.globalProductId===gid)?.price);return a;},gid);assert.deepEqual(prices,[120,120,120]);
  for(const v of ['name','code','category','price'])await select('#dwpmSort',v);await select('#dwpmPageSize','100');await select('#dwpmPageSize','50');await select('#dwpmCategory','');await select('#dwpmUnit','');await fill('#dwpmSearch','');await click('#dwpmSync');await page.waitForFunction(()=>!document.getElementById('dwpmSync').disabled);return {prices};
 });
 await test('63-product-delete-keeps-invoice-history','UI and immutable issued invoices',async()=>{
  assert.ok(gid);const before=await page.evaluate(async()=>{const a={};for(const c of ['binkhamash','dorar','hail'])a[c]=await DAYWALKER.data.invoices(c).all();return a;});await fill('#dwpmSearch','QA COPPER');await click('#dwpmBody button[data-act="del"]');
  await waitCondition(page,async gid=>{if(DAYWALKER_SHARED_PRODUCTS.all().some(x=>x.globalProductId===gid))return false;for(const c of ['binkhamash','dorar','hail'])if((await DAYWALKER.data.products(c).all()).some(x=>x.globalProductId===gid))return false;return true;},gid);
  const after=await page.evaluate(async gid=>{const a={};for(const c of ['binkhamash','dorar','hail']){if((await DAYWALKER.data.products(c).all()).some(x=>x.globalProductId===gid))throw Error('Product remains in '+c);a[c]=await DAYWALKER.data.invoices(c).all();}return a;},gid);assert.deepEqual(after,before);
 });
 await test('64-generator-repeat-switch-15-cycles','UI stress and independent arithmetic',async()=>{
  await route('batch');await waitReady();await fields({dwpCount:3,dwpTarget:10000,dwpStart:'2026-10-01',dwpEnd:'2026-10-10',dwpMinItems:2,dwpMaxItems:4,dwpMinLineQty:1,dwpMaxLineQty:0,dwpTargetMode:'standard',dwpBasis:'net',dwpOptimize:'standard',dwpMinInv:0,dwpMaxInv:0,dwpRepeatLimit:0,dwpSimilarityLimit:60,dwpMinGap:0});
  const measurements=[],shapes=new Set();
  for(let i=0;i<15;i++){
   await click('#dwSmartNewGroupBtn');const before=await snapshot(),c=['binkhamash','dorar','hail'][i%3],t=Date.now();await click('[data-dwp-company="'+c+'"]');await waitReady();retained(before,await snapshot());
   const id=await page.evaluate(()=>[...document.getElementById('dwpCustomerSelect').options].find(o=>o.textContent.includes('SESSION CUSTOMER A'))?.value);assert.ok(id);await select('#dwpCustomerSelect',id);
   const d=await generated();checkInvoices(d.result,3);shapes.add(JSON.stringify(d.result.invoices.map(x=>x.rows.map(r=>[r.d,r.q,r.p]))));
   const responsive=Date.now();await page.locator('#dwpCustomerSelect').focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowUp');await page.locator('#dwpTarget').focus();
   measurements.push({cycle:i+1,company:c,totalMs:Date.now()-t,postGenerationResponseMs:Date.now()-responsive});assert.ok(measurements.at(-1).totalMs<20000);assert.ok(measurements.at(-1).postGenerationResponseMs<3000);
  }
  assert.ok(shapes.size>=10,'Varied seeded outputs');write('repeated-generation-performance.json',measurements);return {cycles:15,generatedInvoices:45,distinctGroupCompositions:shapes.size,maxCycleMs:Math.max(...measurements.map(x=>x.totalMs)),maxPostGenerationResponseMs:Math.max(...measurements.map(x=>x.postGenerationResponseMs))};
 });
 await test('65-generator-maximum-sixty-invoices','UI maximum count, totals and unique numbers',async()=>{
  await click('#dwSmartNewGroupBtn');await fill('#dwpCount',60);await fill('#dwpTarget',600000);const start=Date.now();const d=await generated(60);checkInvoices(d.result,60);assert.equal(d.validation.ready,true,JSON.stringify(d.validation));await waitReady();write('sixty-invoices.json',d);return {count:60,ms:Date.now()-start,validation:d.validation};
 });
 await test('66-new-group-after-maximum-generation','UI recovery',async()=>{
  await click('#dwSmartNewGroupBtn');await waitReady();await fill('#dwpCount',3);await fill('#dwpTarget',10000);const d=await generated();checkInvoices(d.result,3);assert.deepEqual(report.errors,[]);return {recovered:true};
 });
 await test('67-install-large-synthetic-catalogue','fixture setup, not UI coverage',async()=>{
  const start=Date.now();const result=await page.evaluate(async()=>{
   await DAYWALKER_SHARED_PRODUCTS.importCatalog(Array.from({length:600},(_,i)=>({globalProductId:'load-product-'+i,name:'LOAD PRODUCT '+String(i).padStart(4,'0'),unit:'حبة',category:'LOAD CATEGORY '+(i%10),price:50+i,active:true})));
   const counts={};for(const c of ['binkhamash','dorar','hail']){const repo=await DAYWALKER.data.repository(c);await repo.putManyAtomic('customers',Array.from({length:2000},(_,i)=>({id:'load-customer-'+i,globalCustomerId:'load-customer-'+i,name:'LOAD CUSTOMER '+String(i).padStart(4,'0'),vat:'3'+String(7000000000000+i).padStart(13,'0')+'3',address:'Synthetic load test',active:true})));const allCustomers=await repo.all('customers'),vats=allCustomers.map(x=>x.vat).filter(Boolean);if(new Set(vats).size!==vats.length)throw Error('QA fixture VAT identities collide');counts[c]={customers:allCustomers.length,products:(await repo.all('products')).length};}return counts;
  });for(const v of Object.values(result)){assert.ok(v.customers>=2000);assert.ok(v.products>=600);}return {ms:Date.now()-start,counts:result};
 },{fatal:true});
 await test('68-large-catalogue-load-generate-and-switch','UI performance with 2000 customers and 600 products per company',async()=>{
  await route('batch');await page.evaluate(()=>DAYWALKER_SMART_V279.loadData());await waitReady();const measurements=[];
  for(const c of ['binkhamash','dorar','hail']){const start=Date.now();await click('#dwSmartNewGroupBtn');await click('[data-dwp-company="'+c+'"]');await waitReady();const loadedMs=Date.now()-start;const id=await page.evaluate(()=>[...document.getElementById('dwpCustomerSelect').options].find(o=>o.textContent.includes('SESSION CUSTOMER A'))?.value);assert.ok(id);await select('#dwpCustomerSelect',id);const d=await generated();checkInvoices(d.result,3);measurements.push({company:c,loadMs:loadedMs,totalMs:Date.now()-start});assert.ok(loadedMs<15000,'Company load under 15 seconds');assert.ok(measurements.at(-1).totalMs<30000);}
  write('large-catalogue-performance.json',measurements);return measurements;
 });
 await test('69-large-product-catalogue-pagination-search','UI',async()=>{
  await route('products');await fill('#dwpmSearch','');await select('#dwpmPageSize','50');const before=await page.locator('#dwpmPageInfo').innerText();await click('#dwpmNext');assert.notEqual(await page.locator('#dwpmPageInfo').innerText(),before);await click('#dwpmPrev');assert.equal(await page.locator('#dwpmPageInfo').innerText(),before);await fill('#dwpmSearch','LOAD PRODUCT 0599');assert.equal(await page.locator('#dwpmBody button[data-act="edit"]').count(),1);await fill('#dwpmSearch','NO SUCH PRODUCT');assert.equal(await page.locator('#dwpmBody button[data-act="edit"]').count(),0);await fill('#dwpmSearch','');assert.deepEqual(report.errors,[]);
 });
 for(const mode of ['maximum','balanced','quantity'])await test('70-mode-'+mode,'UI generator strategy selection and independent arithmetic',async()=>{
  await route('batch');await waitReady();await click('#dwSmartNewGroupBtn');await click('[data-mode="'+mode+'"]');await fill('#dwpCount',3);await fill('#dwpTarget',10000);const d=await generated();checkInvoices(d.result,3);return {mode,ready:d.validation.ready};
 });
 await test('71-preview-edit-quantity-delete-and-renumber','UI result controls',async()=>{
  await click('[data-bi-edit="0"]');const q=page.locator('[data-bi-qty="0"][data-ri="0"]'),n=Number(await q.inputValue());await q.fill(String(n+1));await q.press('Tab');report.actions.push({type:'fill',selector:'[data-bi-qty="0"][data-ri="0"]',value:String(n+1)});assert.equal(await page.evaluate(()=>DAYWALKER_SMART_V279.getResult().invoices[0].rows[0].q),n+1);await click('[data-bi-edit="0"]');await click('#dwpRenumber');await waitReady();await click('[data-bi-delete="2"]');await page.waitForFunction(()=>!DAYWALKER_SMART_V279.getProgress().busy&&DAYWALKER_SMART_V279.getResult().invoices.length===2);assert.equal(await page.evaluate(()=>DAYWALKER_SMART_V279.getResult().invoices.length),2);await click('#dwSmartNewGroupBtn');await fill('#dwpCount',3);await generated();
 });
 await test('72-cancel-generation-and-recover','UI cancellation under load',async()=>{
  await click('#dwSmartNewGroupBtn');await fill('#dwpCount',60);await fill('#dwpTarget',600000);await click('#dwpGenerate');await click('#dwSmartCancel');await waitReady();const p=await page.evaluate(()=>DAYWALKER_SMART_V279.getProgress());assert.equal(p.busy,false);await fill('#dwpCount',3);await fill('#dwpTarget',10000);const d=await generated();checkInvoices(d.result,3);return {afterCancel:p,recovered:true};
 });
};
