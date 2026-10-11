'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
module.exports=async function({page,app,test,click,fill,select,fields,waitReady,generated,checkInvoices,write,out,report}){
 // Full DOM trace snapshots distort latency for 6000 rendered rows; retain real screenshots and action logs.
 await app.context().tracing.stop({path:path.join(out,'trace-before-large-archive.zip')});
 await app.context().tracing.start({screenshots:true,snapshots:false,sources:true});
 await test('100-large-archive-fixture-6000-invoices','synthetic fixture through validated full restore; not UI coverage',async()=>{
  const t=Date.now();const result=await page.evaluate(async()=>{
   const b=await DAYWALKER_PRO.collectBackup(),counts={};
   for(const c of ['binkhamash','dorar','hail']){
    const p=await DAYWALKER_QUARTERS.plan(c,'2026-07-01'),buckets=DAYWALKER_TEMPORAL.dailyBuckets(p),dates=[];
    for(const bucket of buckets)for(let j=0;j<Math.min(26,bucket.capacity)&&dates.length<2000;j++)dates.push(bucket.date);
    if(dates.length!==2000)throw Error('Fixture calendar capacity');
    const allocation=await DAYWALKER_QUARTERS.allocate(c,dates,null,{issuedAts:dates.map(d=>d+'T08:00:00+03:00')}),customer=b.companies[c].customers[0],products=b.companies[c].products;
    const records=dates.map((date,i)=>{const no=allocation.numbers[i],at=allocation.issuedAts[i],product=products[i%products.length];return {schemaVersion:11,financialVersion:4,company:c,_dwInvoiceId:'qa-history-'+c+'-'+i,invoiceNo:no,date,issuedAt:at,numberTimeBasis:at,issueTimeKsa:at.slice(11,19),issueTimezone:'Asia/Riyadh',customerName:'LOAD ARCHIVE '+c,customerVat:customer.vat,customerAddress:'Synthetic historical fixture',address:'Synthetic historical fixture',payment:'نقداً',rows:[{productId:product.id,d:product.name,u:product.unit||'حبة',q:1,p:120}],disc:0,discount:0,subtotal:120,taxable:120,vat:18,total:138,currency:'SAR',taxRate:.15,quarterId:'2026-Q3',numberSource:'quarter-plan',origin:'manual',createdAt:at,updatedAt:at};});
    b.companies[c].invoices.push(...records);
    const receiver=b.vouchers[c][0].receiverName;
    b.vouchers[c].push(...records.map(r=>({_dwVoucherId:'qa-history-voucher-'+c+'-'+r.invoiceNo,voucherNo:r.invoiceNo,dateValue:r.date.split('-').reverse().join('/'),dateISO:r.date,amountNum:'138.00',paymentInfo:'نقداً',receivedFrom:r.customerName,bankName:'',beingText:'سداد فاتورة رقم '+r.invoiceNo,receiverName:receiver,amountWords:DAYWALKER_FORMAT.words(138),_daywalkerLink:{type:'invoice',company:c,invoiceNo:r.invoiceNo},sourceType:'invoice-auto',createdAt:r.issuedAt,updatedAt:r.issuedAt})));
    b.rawVoucherStorage[c]=JSON.stringify(b.vouchers[c]);counts[c]={invoices:b.companies[c].invoices.length,vouchers:b.vouchers[c].length};
   }
   const invalid=DAYWALKER_PRO.validateBackup(b);if(invalid)throw Error(invalid);await DAYWALKER_PRO.applyBackup(b);return counts;
  });for(const v of Object.values(result))assert.ok(v.invoices>=2000&&v.vouchers>=2000);return {inserted:6000,ms:Date.now()-t,counts:result};
 },{fatal:true});
 await test('101-large-archive-search-company-and-quarter','UI archive filtering with 6000 historical invoices',async()=>{
  let t=Date.now();await click('[data-sb="archive"]');await click('#dwpArcInvoices');await click('#dwpArcClearFilters');await select('#dwpArcQuarter','2026-Q3');await click('#dwpArcRefresh');await page.waitForFunction(()=>Number(document.getElementById('dwpArcResultCount').textContent)===6000,null,{timeout:45000});let allMs=Date.now()-t;
  t=Date.now();await select('#dwpArcCompany','hail');await page.waitForFunction(()=>Number(document.getElementById('dwpArcResultCount').textContent)===2000);let companyMs=Date.now()-t;
  const no=await page.locator('#dwpArcList input[data-arc-key]').first().getAttribute('data-arc-key');
  await page.evaluate(()=>{const input=document.getElementById('dwpArcSearch'),count=document.getElementById('dwpArcResultCount');window.__qaArchiveSearchMs=null;let start;input.addEventListener('input',()=>{start=performance.now()},{once:true,capture:true});const observer=new MutationObserver(()=>{if(count.textContent.trim()==='0'&&start!=null){observer.disconnect();requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__qaArchiveSearchMs=performance.now()-start}))}});observer.observe(count,{childList:true,characterData:true,subtree:true});});
  t=Date.now();await fill('#dwpArcSearch','NO SUCH ARCHIVE CUSTOMER');await page.waitForFunction(()=>Number(document.getElementById('dwpArcResultCount').textContent)===0);let searchMs=Date.now()-t;await page.waitForFunction(()=>Number.isFinite(window.__qaArchiveSearchMs));const appSearchMs=await page.evaluate(()=>window.__qaArchiveSearchMs);
  await fill('#dwpArcSearch','LOAD ARCHIVE hail');await page.waitForFunction(()=>Number(document.getElementById('dwpArcResultCount').textContent)===2000);await click('#dwpArcSelectAll');assert.equal(await page.locator('#dwpArcList input[data-arc-key]:checked').count(),2000);await click('#dwpArcClearSelection');assert.equal(await page.locator('#dwpArcList input[data-arc-key]:checked').count(),0);await click('#dwpArcClearFilters');
  const measured={historicalInvoices:6000,allMs,companyMs,searchMs,appSearchMs,sample:no};write('large-archive-ui-performance.json',measured);assert.ok(allMs<30000,'All-archive load: '+allMs+'ms');assert.ok(companyMs<10000,'Company filter: '+companyMs+'ms');assert.ok(appSearchMs<5000,'Input-to-render search: '+appSearchMs+'ms');return measured;
 });
 await test('102-generator-with-large-invoice-history','UI generation and customer responsiveness with 2000 historical invoices per company',async()=>{
  await click('[data-sb="batch"]');await waitReady();await fields({dwpCount:3,dwpTarget:10000,dwpStart:'2026-10-01',dwpEnd:'2026-10-10',dwpMinItems:2,dwpMaxItems:4,dwpMinLineQty:1,dwpMaxLineQty:0,dwpTargetMode:'standard',dwpBasis:'net',dwpOptimize:'standard',dwpMinInv:0,dwpMaxInv:0,dwpRepeatLimit:0,dwpSimilarityLimit:60,dwpMinGap:0});const result=[];
  for(const c of ['binkhamash','dorar','hail']){const t=Date.now();await click('#dwSmartNewGroupBtn');await click('[data-dwp-company="'+c+'"]');await waitReady();const id=await page.evaluate(()=>[...document.getElementById('dwpCustomerSelect').options].find(o=>o.textContent.includes('SESSION CUSTOMER A'))?.value);await select('#dwpCustomerSelect',id);const loadMs=Date.now()-t,g=await generated();checkInvoices(g.result,3);assert.equal(g.validation.ready,true,JSON.stringify(g.validation));const responseStart=Date.now();await page.locator('#dwpCustomerSelect').focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowUp');const responseMs=Date.now()-responseStart;result.push({company:c,loadMs,totalMs:Date.now()-t,responseMs});assert.ok(result.at(-1).totalMs<30000);assert.ok(responseMs<3000);}
  write('large-archive-generation-performance.json',result);return result;
 });
 await test('103-large-archive-integrity','production diagnostics of 6000 fixture invoices and linked receipts',async()=>{const t=Date.now(),r=await page.evaluate(()=>DAYWALKER_PRO.diagnostics());write('large-archive-diagnostics.json',r);assert.deepEqual(r.issues,[]);assert.deepEqual(report.errors,[]);return {ms:Date.now()-t,...r};});
};
