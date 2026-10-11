'use strict';
const {waitCondition}=require('./wait-condition.cjs');
const { _electron } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const out = path.resolve('artifacts');
const dist = path.resolve('node_modules/electron/dist');
const testData = path.resolve('qa-data');
fs.mkdirSync(out, {recursive:true});
const report = {started:new Date().toISOString(),platform:process.platform,version:require('./candidate.json').version,
  method:'Real Windows Electron, production preload/IPC/SQLite. Synthetic fixture setup through app APIs.',
  comprehensive:false,tests:[],errors:[],console:[],dialogs:[],actions:[],uncovered:[
    'Every editor/archive/customer/product command is not yet covered.',
    'Physical printers and native OS file dialogs are not tested.',
    'The PDF service test uses physicalPrint:false and a synthetic document.',
    'Diversity checks are basic invariants, not a statistical before/after comparison.',
    'Synthetic fixtures do not represent all real customer databases.'
  ]};
let app, page, number=0, savedCounts={}, savedSnapshot;
const write = (name,data) => fs.writeFileSync(path.join(out,name), typeof data==='string'?data:JSON.stringify(data,null,2));
const slug = s=>s.replace(/[^a-z0-9_-]+/gi,'-').slice(0,90);
const timeout = (p,ms,label) => {let t;return Promise.race([p,new Promise((_,rej)=>{t=setTimeout(()=>rej(Error(label+' timed out after '+ms+'ms')),ms)})]).finally(()=>clearTimeout(t));};
function persist(){report.updated=new Date().toISOString();write('results.json',report);}
async function shot(name){if(page&&!page.isClosed())await page.screenshot({path:path.join(out,slug(name)+'.png'),timeout:10000}).catch(()=>{});}
async function test(name,scope,fn,{fatal=false}={}){
  const start=Date.now(), item={name,scope,actionStart:report.actions.length};report.tests.push(item);console.log('START '+name);
  try{item.evidence=await timeout(Promise.resolve().then(fn),120000,name);item.status='passed';}
  catch(e){item.status='failed';item.error=e.stack||String(e);console.error('FAIL '+name+'\n'+item.error);}
  item.actionEnd=report.actions.length;item.durationMs=Date.now()-start;await shot(String(++number).padStart(2,'0')+'-'+name);persist();
  console.log(item.status.toUpperCase()+' '+name+' '+item.durationMs+'ms');
  if(fatal&&item.status==='failed')throw Error('Prerequisite failed: '+name);
  return item.status==='passed';
}
async function click(selector){await page.locator(selector).click({timeout:6000});report.actions.push({type:'click',selector,at:new Date().toISOString()});}
async function fill(selector,value){await page.locator(selector).fill(String(value),{timeout:6000});await page.locator(selector).press('Tab');report.actions.push({type:'fill',selector,value:String(value)});}
async function select(selector,value){await page.locator(selector).selectOption(String(value),{timeout:6000});report.actions.push({type:'select',selector,value:String(value)});}
async function waitReady(){await page.waitForFunction(()=>window.DAYWALKER_SMART_V279&&!DAYWALKER_SMART_V279.getProgress().busy&&!document.getElementById('dwpCustomerSelect').disabled&&!document.getElementById('dwpGenerate').disabled,null,{timeout:25000});}
async function snapshot(){return page.evaluate(()=>DAYWALKER_SMART_PROFILES.snapshot());}
async function customer(name){const id=await page.evaluate(name=>[...document.getElementById('dwpCustomerSelect').options].find(o=>o.textContent.includes(name))?.value,name);assert.ok(id,'Customer option '+name+' must exist');await select('#dwpCustomerSelect',id);return id;}
async function fields(values){await page.evaluate(values=>{for(const [id,value] of Object.entries(values)){const e=document.getElementById(id);if(!e)throw Error('Missing '+id);if(e.type==='checkbox')e.checked=!!value;else e.value=String(value);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}},values);}
async function generated(count=3){
  await click('#dwpGenerate');
  await page.waitForFunction(n=>{let a=window.DAYWALKER_SMART_V279;return !a.getProgress().busy&&a.getResult()?.invoices?.length===n;},count,{timeout:90000});
  return page.evaluate(()=>({result:DAYWALKER_SMART_V279.getResult(),validation:DAYWALKER_SMART_V279.validate(),progress:DAYWALKER_SMART_V279.getProgress()}));
}
function checkInvoices(result,count){
  assert.equal(result.invoices.length,count);
  const nos=new Set(),compositions=new Set();
  for(const inv of result.invoices){
    assert.ok(inv.rows.length>=2&&inv.rows.length<=4,'Item count limits');
    assert.ok(inv.date>='2026-10-01'&&inv.date<='2026-10-10','Date limits');
    assert.ok(!nos.has(String(inv.invoiceNo)),'Unique invoice number');nos.add(String(inv.invoiceNo));
    let net=0;for(const r of inv.rows){assert.ok(Number(r.q)>0&&Number(r.p)>0,'Positive price and quantity');net+=Number(r.q)*Number(r.p);}
    assert.ok(Math.abs(net-Number(inv.subtotal))<=0.051,'Independent row sum');
    assert.ok(Math.abs(Number(inv.subtotal)*0.15-Number(inv.vat))<=0.051,'VAT arithmetic');
    assert.ok(Math.abs(Number(inv.subtotal)+Number(inv.vat)-Number(inv.total))<=0.051,'Gross arithmetic');
    compositions.add(inv.rows.map(r=>r.d||r.name).sort().join('|'));
  }
  assert.ok(compositions.size>1,'Basic product-composition diversity');
  return {count,uniqueNumbers:nos.size,uniqueCompositions:compositions.size,customer:result.customerName};
}
function retained(before,after){
  assert.equal(after.customer?.name,before.customer?.name,'Customer retained');
  assert.equal(after.customer?.vat,before.customer?.vat,'VAT retained');
  for(const id of ['dwpTarget','dwpCount','dwpStart','dwpEnd','dwpMinItems','dwpMaxItems'])assert.equal(after.fields[id],before.fields[id],id+' retained');
  assert.deepEqual(after.products.map(p=>p.globalProductId).sort(),before.products.map(p=>p.globalProductId).sort(),'Global product identities retained');
  assert.deepEqual(after.selected.map(x=>x[1].maxQty).sort(),before.selected.map(x=>x[1].maxQty).sort(),'Available quantities retained');
}
async function inventory(label){
  const frames=[];for(const f of page.frames()){
    try{frames.push({name:f.name(),url:f.url(),controls:await f.evaluate(()=>[...document.querySelectorAll('button,input,select,textarea,summary,[role="button"]')].map((e,i)=>({index:i,id:e.id,tag:e.tagName,type:e.type,text:(e.textContent||e.getAttribute('aria-label')||e.title||'').trim().slice(0,160),visible:!!(e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'),disabled:!!e.disabled,dataset:{...e.dataset}})))});}catch(e){frames.push({error:String(e)});}
  }write('inventory-'+label+'.json',frames);return frames.reduce((s,f)=>s+(f.controls?.length||0),0);
}
function attach(p){p.on('pageerror',e=>{report.errors.push({message:e.message,stack:e.stack});persist();});p.on('console',m=>{if(['error','warning'].includes(m.type()))report.console.push({type:m.type(),text:m.text()});});p.on('dialog',async d=>{report.dialogs.push({type:d.type(),message:d.message(),action:'accept'});await d.accept().catch(()=>{});});}
async function launch(){
  app=await _electron.launch({executablePath:path.join(dist,'DAYWALKER.exe'),cwd:dist,env:{...process.env,DAYWALKER_TEST_DATA:testData},timeout:60000});
  app.on('window',attach);app.process().stderr.on('data',d=>fs.appendFileSync(path.join(out,'electron-stderr.log'),d));
  page=await app.firstWindow();attach(page);page.setDefaultTimeout(6000);
  await page.waitForFunction(()=>window.DAYWALKER_USERS&&window.DAYWALKER_QUARTERS&&window.DAYWALKER_SMART_V279,null,{timeout:45000});
}
async function run(){
  assert.equal(process.platform,'win32','This suite requires real Windows');
  await test('01-real-desktop-startup','native launch',async()=>{
    await launch();await app.context().tracing.start({screenshots:true,snapshots:true,sources:true});
    const info=await app.evaluate(({app,BrowserWindow})=>({electron:process.versions.electron,node:process.versions.node,exe:app.getPath('exe'),appPath:app.getAppPath(),windows:BrowserWindow.getAllWindows().map(w=>({title:w.getTitle(),visible:w.isVisible(),webPreferences:w.webContents.getLastWebPreferences()}))}));
    assert.ok(info.windows.some(w=>w.visible&&w.webPreferences.sandbox&&w.webPreferences.contextIsolation&&!w.webPreferences.nodeIntegration));
    write('native-runtime.json',info);return info;
  },{fatal:true});
  await test('02-clean-first-use','real SQLite and preferences',async()=>{
    assert.equal(await page.evaluate(()=>DAYWALKER_USERS.active().role),'owner');
    const rows=await page.evaluate(async()=>{let r={};for(const c of ['binkhamash','dorar','hail'])r[c]={invoices:(await DAYWALKER.data.invoices(c).all()).length,plans:(await DAYWALKER_QUARTERS.read(c)).plans.length};return r;});
    for(const value of Object.values(rows)){assert.equal(value.invoices,0);assert.equal(value.plans,0);}return rows;
  },{fatal:true});
  await test('03-settings-menu-layout','UI',async()=>{
    assert.equal(await page.locator('#dwDesktopSettingsMenu').evaluate(e=>e.open),false);
    assert.equal(await page.locator('#dwSidebar #dwSbFooter').count(),0);
    await click('#dwDesktopSettingsMenu summary');await click('#dwScSettingsBtn');
    await page.locator('#dwScSettingsModal.open').waitFor({state:'visible'});await click('#dwScSettingsClose');
  });
  await test('04-quarter-plan-initial-setup','UI with stored-plan assertions',async()=>{
    await click('[data-sb="quarters"]');
    for(const [c,start] of [['binkhamash',20000],['dorar',40000],['hail',120000]]){
      await click('[data-range-company="'+c+'"]');
      await page.waitForFunction(c=>document.querySelector('[data-range-company="'+c+'"]').classList.contains('active')&&!document.getElementById('dwQuarterExpected').disabled,c);
      await fill('#dwQuarterExpected',2000);await fill('#dwQuarterStart',start);await click('#dwRangeSave');
      await waitCondition(page,async c=>(await DAYWALKER_QUARTERS.read(c)).plans.some(p=>p.id==='2026-Q3'),c,{timeout:20000});
      const plans=await page.evaluate(c=>DAYWALKER_QUARTERS.read(c,'2026-10-01'),c);
      const base=plans.plans.find(p=>p.id==='2026-Q3'),next=plans.plans.find(p=>p.id==='2026-Q4');
      assert.equal(base.ranges[0].start,start);assert.equal(base.ranges[0].end,start+3999);assert.equal(next.ranges[0].start,start+4000);assert.equal(next.sourceQuarter,'2026-Q3');assert.equal(next.automatic,true);
    }
  },{fatal:true});
  await test('05-current-quarter-edit-rejected','production API',async()=>{
    const evidence=await page.evaluate(async()=>{try{await DAYWALKER_QUARTERS.configure('binkhamash','2026-10-01',10,90000);return {rejected:false};}catch(e){return {rejected:true,error:e.message};}});assert.equal(evidence.rejected,true);return evidence;
  });
  await test('06-install-synthetic-fixture','fixture setup, not UI coverage',async()=>{
    return page.evaluate(async()=>{
      await DAYWALKER_SHARED_PRODUCTS.bootstrap();
      const cs=['binkhamash','dorar','hail'];
      for(const row of [{name:'SESSION CUSTOMER A',vat:'310000000000003',address:'Synthetic test address A'},{name:'SESSION CUSTOMER B',vat:'310000000000013',address:'Synthetic test address B'}])await DAYWALKER_SHARED_CUSTOMERS.upsert(row,cs);
      for(const c of cs){const repo=await DAYWALKER.data.repository(c);await repo.putManyAtomic('products',Array.from({length:40},(_,i)=>({id:c+'-'+i,globalProductId:'session-product-'+i,code:'TEST-'+i,name:['تيوب حديد','صاج حديد','خشب','مسامير','دهان'][i%5]+' '+i,category:['حديد','صاج','أخشاب','تثبيت','دهانات'][i%5],unit:'حبة',price:50+i*10,active:true})));}
      return {companies:cs,syntheticCustomers:2,syntheticProductsPerCompany:40};
    });
  },{fatal:true});
  await test('06b-money-words-preserve-halalas','production formatters in all loaded template frames',async()=>{
    const values=[0,1,100,3392.5,0.01,0.99,1.005,1.999,-12.5,'٣٬٣٩٢٫٥٠'];
    const expected=['فقط صفر ريال سعودي لا غير','فقط واحد ريال سعودي لا غير','فقط مائة ريال سعودي لا غير','فقط ثلاثة آلاف وثلاثمائة واثنان وتسعون ريال سعودي وخمسون هللة لا غير','فقط صفر ريال سعودي وواحد هللة لا غير','فقط صفر ريال سعودي وتسعة وتسعون هللة لا غير','فقط واحد ريال سعودي وواحد هللة لا غير','فقط اثنان ريال سعودي لا غير','فقط سالب اثنا عشر ريال سعودي وخمسون هللة لا غير','فقط ثلاثة آلاف وثلاثمائة واثنان وتسعون ريال سعودي وخمسون هللة لا غير'];
    const checked=[];for(const frame of page.frames()){const result=await frame.evaluate(values=>window.DAYWALKER_FORMAT?values.map(v=>DAYWALKER_FORMAT.words(v)):null,values);if(result){assert.deepEqual(result,expected,frame.name()||'main');checked.push(frame.name()||'main');}}
    assert.ok(checked.length>=6);return {frames:checked,cases:values.length};
  },{fatal:true});
  await test('07-open-generator-and-enter-count','UI',async()=>{
    await click('[data-sb="batch"]');await waitReady();
    if(await page.evaluate(()=>DAYWALKER_SMART_PROFILES.snapshot().company)!=='binkhamash'){await click('[data-dwp-company="binkhamash"]');await waitReady();}
    for(const n of ['12','60','3']){await fill('#dwpCount',n);assert.equal(await page.locator('#dwpCount').inputValue(),n);}
    await customer('SESSION CUSTOMER A');await fill('#dwpTarget',10000);await fill('#dwpStart','2026-10-01');await fill('#dwpEnd','2026-10-10');
    await fields({dwpPurpose:'actual',dwpTargetMode:'standard',dwpBasis:'net',dwpMinItems:2,dwpMaxItems:4,dwpMinLineQty:1,dwpMaxLineQty:0,dwpDefaultQty:'',dwpOptimize:'standard',dwpDateGap:1,dwpMinInv:0,dwpMaxInv:0,dwpVariance:25,dwpRepeatLimit:0,dwpSimilarityLimit:60,dwpMinGap:0,dwpSeed:'windows-three-invoices'});
    const selected=await page.evaluate(()=>DAYWALKER_SMART_V279.selectProducts(DAYWALKER_SMART_V279.getProducts().filter(x=>String(x.globalProductId).startsWith('session-product-')).map(x=>String(x.id))));assert.equal(selected,40);
    return {countEntry:['12','60','3'],advancedValues:'API fixture setup'};
  },{fatal:true});
  await test('08-products-dialog-search-and-close','UI',async()=>{
    await click('.sv4-products-row button');await page.locator('.sv4-products-modal.open').waitFor({state:'visible'});
    await fill('#dwpProdSearch','تيوب');await fill('#dwpProdSearch','');
    await click('.sv4-products-modal .sv4-close');assert.equal(await page.locator('.sv4-products-modal.open').count(),0);
  });
  await test('09-generate-first-khammash-group','UI generation and independent arithmetic',async()=>{
    const data=await generated();write('first-generation.json',data);return checkInvoices(data.result,3);
  },{fatal:true});
  await test('10-controls-unlocked-after-three-invoices','UI',async()=>{
    for(const id of ['dwpCustomerSelect','dwpCount','dwpGenerate','dwSmartNewGroupBtn'])assert.equal(await page.locator('#'+id).isEnabled(),true,id);
    const t=Date.now();await customer('SESSION CUSTOMER B');assert.ok(Date.now()-t<5000,'Customer selection responds within 5s');
    assert.equal((await snapshot()).customer.name,'SESSION CUSTOMER B');assert.equal(await page.locator('#dwpSaveBatch').isDisabled(),true);
    const data=await generated();assert.equal(data.result.customerName,'SESSION CUSTOMER B');return {responseMs:Date.now()-t,arithmetic:checkInvoices(data.result,3)};
  },{fatal:true});
  for(const c of ['dorar','hail','binkhamash']){
    await test('11-switch-to-'+c+'-preserves-inputs','UI',async()=>{
      const before=await snapshot(),t=Date.now();await click('[data-dwp-company="'+c+'"]');await waitReady();
      await page.waitForFunction(c=>DAYWALKER_SMART_PROFILES.snapshot().company===c,c);
      const after=await snapshot();retained(before,after);assert.ok(Date.now()-t<10000,'Company switch under 10s');
      await customer('SESSION CUSTOMER A');await customer('SESSION CUSTOMER B');
      const data=await generated();write(c+'-generation.json',data);return {switchAndGenerationMs:Date.now()-t,arithmetic:checkInvoices(data.result,3)};
    },{fatal:true});
  }
  await test('12-preview-grid-and-list','UI',async()=>{
    await click('[data-view="grid"]');assert.equal(await page.locator('#dwpInvoices').evaluate(e=>e.classList.contains('dw-view-grid')),true);
    await click('[data-view="list"]');assert.equal(await page.locator('#dwpInvoices').evaluate(e=>e.classList.contains('dw-view-list')),true);
  });
  await test('13-new-group-keeps-settings','UI',async()=>{
    const before=await snapshot();await click('#dwSmartNewGroupBtn');
    await page.waitForFunction(()=>DAYWALKER_SMART_V279.getResult()===null);const after=await snapshot();retained(before,after);assert.notEqual(after.fields.dwpSeed,before.fields.dwpSeed);await waitReady();
  },{fatal:true});
  await test('14-profile-save-load-update-delete','UI',async()=>{
    await click('#dwSmartProfilesMainBtn');await click('#dwpProfileSave');await fill('#dwInputValue','WINDOWS QA PROFILE');await click('#dwInputDialog button[value="ok"]');
    await page.waitForFunction(()=>DAYWALKER_SMART_PROFILES.list().includes('WINDOWS QA PROFILE'));
    await click('#dwpProfileUpdate');await click('.sv4-profiles-modal .sv4-close');await fill('#dwpTarget',11000);
    await click('#dwSmartProfilesMainBtn');await select('#dwpProfile','WINDOWS QA PROFILE');
    await page.waitForFunction(()=>document.getElementById('dwpTarget').value==='10000');
    await click('#dwpProfileDelete');await page.waitForFunction(()=>!DAYWALKER_SMART_PROFILES.list().includes('WINDOWS QA PROFILE'));
    await click('.sv4-profiles-modal .sv4-close');
  });
  await test('15-save-group-and-reuse-generator','UI with SQLite assertions',async()=>{
    const data=await generated();write('before-save.json',data);assert.equal(data.validation.ready,true,JSON.stringify(data.validation));
    await click('#dwpSaveBatch');await waitCondition(page,async()=>(await DAYWALKER.data.invoices('binkhamash').all()).length===3,null,{timeout:30000});
    await click('#dwSmartNewGroupBtn');await page.waitForFunction(()=>!DAYWALKER_SMART_V279.getResult());await waitReady();
    await customer('SESSION CUSTOMER A');const next=await generated();checkInvoices(next.result,3);
    const existing=await page.evaluate(()=>DAYWALKER.data.invoices('binkhamash').all());
    assert.ok(next.result.invoices.every(i=>!existing.some(e=>String(e.invoiceNo)===String(i.invoiceNo))),'New group avoids saved invoice numbers');
    savedCounts={binkhamash:existing.length};savedSnapshot=await snapshot();return {saved:existing.length,newPreview:next.result.invoices.length};
  },{fatal:true});
  await test('16-quarter-anchor-change-protects-issued-invoices','production API',async()=>{
    const result=await page.evaluate(async()=>{const before=await DAYWALKER.data.invoices('binkhamash').all();let error;try{await DAYWALKER_QUARTERS.configure('binkhamash','2026-07-01',3000,20000);}catch(e){error=e.message;}return {error,unchanged:JSON.stringify(before)===JSON.stringify(await DAYWALKER.data.invoices('binkhamash').all())};});assert.ok(result.error);assert.equal(result.unchanged,true);return result;
  });
  await test('17-native-pdf-service','real PDF service, synthetic document, no physical printer',async()=>{
    const result=await app.evaluate(async({app,BrowserWindow})=>{
      const path=process.getBuiltinModule('node:path');
      const require=process.getBuiltinModule('node:module').createRequire(path.join(app.getAppPath(),'main.cjs'));
      const {createPrintService}=require(path.join(app.getAppPath(),'print-service.cjs'));
      const service=createPrintService({BrowserWindow,program:path.dirname(app.getPath('exe')),dataDir:process.env.DAYWALKER_TEST_DATA,parent:()=>BrowserWindow.getAllWindows().find(w=>w.isVisible()),physicalPrint:false});
      return service({jobs:[{name:'DAYWALKER-QA-Arabic-PDF',records:[{date:'2026-10-01',company:'dorar',kind:'invoice'}],html:'<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><title>QA</title><style>@page{size:A4}body{font:16px Arial}table{width:100%;border-collapse:collapse}td,th{border:1px solid #444;padding:8px}</style></head><body><h1>اختبار الطباعة — درر</h1><p>مستند اصطناعي لفحص محرك PDF</p><table><tr><th>الصنف</th><th>المبلغ</th></tr>'+Array.from({length:45},(_,i)=>'<tr><td>صنف اختبار '+(i+1)+'</td><td>115.00</td></tr>').join('')+'</table></body></html>'}]});
    });assert.equal(result.reason,'QA_PDF_ONLY');for(const f of result.files){const b=fs.readFileSync(f);assert.equal(b.subarray(0,5).toString(),'%PDF-');fs.copyFileSync(f,path.join(out,path.basename(f)));}return result;
  });
  await test('18-inventory-and-renderer-errors','coverage inventory, not button-pass claims',async()=>{
    const count=await inventory('before-restart');assert.deepEqual(report.errors,[],'No unhandled renderer errors');return {observedControls:count,uniqueActionSelectors:new Set(report.actions.map(a=>a.selector)).size};
  });
  await test('19-restart-persists-saved-work','real process restart',async()=>{
    await app.context().tracing.stop({path:path.join(out,'trace-before-restart.zip')});await app.close();app=null;await launch();
    await click('[data-sb="batch"]');await waitReady();
    const counts=await page.evaluate(async()=>({binkhamash:(await DAYWALKER.data.invoices('binkhamash').all()).length}));assert.deepEqual(counts,savedCounts);
    retained(savedSnapshot,await snapshot());return counts;
  });
  await app.context().tracing.start({screenshots:true,snapshots:true,sources:true});
  await require('./modules.cjs')({page,app,test,click,fill,select,fields,waitReady,generated,snapshot,retained,checkInvoices,inventory,shot,write,out,report});
  await require('./storage.cjs')({page,app,test,click,fill,select,fields,waitReady,generated,snapshot,retained,checkInvoices,inventory,shot,write,out,report});
  await require('./deep.cjs')({page,app,test,click,fill,select,fields,waitReady,generated,snapshot,retained,checkInvoices,inventory,shot,write,out,report});
  await require('./editors.cjs')({page,app,test,click,fill,select,fields,waitReady,generated,snapshot,retained,checkInvoices,inventory,shot,write,out,report});
  await require('./extended.cjs')({page,app,test,click,fill,select,fields,waitReady,generated,snapshot,retained,checkInvoices,inventory,shot,write,out,report});
  await require('./print-update-tests.cjs')({page,app,test,click,fill,select,fields,waitReady,generated,write,out,report});
  await require('./archive-load.cjs')({page,app,test,click,fill,select,fields,waitReady,generated,snapshot,retained,checkInvoices,inventory,shot,write,out,report});
}
run().catch(e=>{report.fatal=e.stack||String(e);console.error(report.fatal);}).finally(async()=>{
  await shot('final');if(page&&!page.isClosed()){await inventory('final').catch(e=>{report.inventoryError=String(e)});await page.evaluate(()=>({status:document.getElementById('dwpBatchStatus')?.textContent,progress:window.DAYWALKER_SMART_V279?.getProgress(),validation:window.DAYWALKER_SMART_V279?.validate()})).then(d=>write('last-app-state.json',d)).catch(()=>{});}
  if(app){await app.context().tracing.stop({path:path.join(out,'trace.zip')}).catch(()=>{});await timeout(app.close(),15000,'close app').catch(()=>{try{app.process().kill()}catch(_){}});}
  report.finished=new Date().toISOString();report.passed=report.tests.filter(t=>t.status==='passed').length;report.failed=report.tests.filter(t=>t.status==='failed').length;report.status=report.fatal||report.failed?'failed':'passed-in-scope';persist();
  const lines=['# DAYWALKER Windows QA', '', 'Status: **'+report.status+'**', '', 'Passed: '+report.passed+'; failed: '+report.failed+'. This is not an all-buttons certification.', '', ...report.tests.map(t=>'- '+t.status.toUpperCase()+' — '+t.name+' ('+t.durationMs+' ms)'), '', '## Remaining coverage', ...report.uncovered.map(s=>'- '+s)];write('REPORT.md',lines.join('\n'));if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join('\n'));
  process.exitCode=report.status==='failed'?1:0;
});
