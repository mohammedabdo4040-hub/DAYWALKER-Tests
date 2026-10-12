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
const report = {started:new Date().toISOString(),platform:process.platform,version:'DAYWALKER2 templates review',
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
async function test(name,scope,fn,{fatal=false,limit=120000}={}){
  const start=Date.now(), item={name,scope,actionStart:report.actions.length};report.tests.push(item);console.log('START '+name);
  try{item.evidence=await timeout(Promise.resolve().then(fn),limit,name);item.status='passed';}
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
  app=await _electron.launch({executablePath:path.join(dist,'DAYWALKER2.exe'),cwd:dist,env:{...process.env,DAYWALKER_TEST_DATA:testData},timeout:60000});
  app.on('window',attach);app.process().stderr.on('data',d=>fs.appendFileSync(path.join(out,'electron-stderr.log'),d));
  page=await app.firstWindow();attach(page);page.setDefaultTimeout(6000);
  await page.waitForFunction(()=>window.DAYWALKER_USERS&&window.DAYWALKER_QUARTERS&&window.DAYWALKER_SMART_V279,null,{timeout:45000});
}
async function exportDocument(name,html){
 write(name+'.html',html);
 const result=await app.evaluate(async({BrowserWindow},{html,name,out})=>{
  const fs=process.getBuiltinModule('node:fs'),path=process.getBuiltinModule('node:path');
  const win=new BrowserWindow({show:false,width:1200,height:1250,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false,backgroundThrottling:false}});
  try{const file=path.join(out,name+'.html');fs.writeFileSync(file,html);await win.loadFile(file);await win.webContents.executeJavaScript(`Promise.all([document.fonts.ready,...Array.from(document.images).filter(i=>i.getAttribute('src')).map(i=>i.decode())]).then(()=>true)`);
   const layout=await win.webContents.executeJavaScript(`(()=>{const r=document.querySelector('.sheet,.receipt');return {width:r.offsetWidth,height:r.offsetHeight,table:(()=>{const t=r.querySelector('table.items');if(!t)return null;const b=t.getBoundingClientRect(),a=r.getBoundingClientRect();return {left:b.left-a.left,right:b.right-a.left,width:b.width,headerTop:r.querySelector('#itemsHeader')?.getBoundingClientRect().top-a.top,top:b.top-a.top}})(),images:[...document.images].filter(i=>i.getAttribute('src')).map(i=>({ok:i.complete&&i.naturalWidth>0,width:i.naturalWidth})),fields:[...document.querySelectorAll('.template-value')].filter(e=>e.textContent.trim()).map(e=>({id:e.id,text:e.textContent,overflow:e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2}))}})()`);
   win.setContentSize(Math.ceil(layout.width),Math.ceil(layout.height));
   await win.webContents.executeJavaScript("new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))");
   fs.writeFileSync(path.join(out,name+'.png'),(await win.webContents.capturePage()).toPNG());
   fs.writeFileSync(path.join(out,name+'.pdf'),await win.webContents.printToPDF({printBackground:true,preferCSSPageSize:true,margins:{top:0,bottom:0,left:0,right:0}}));
   return layout;
  }finally{win.destroy()}
 },{html,name,out});
 if(result.table){assert.ok(Math.abs(result.table.headerTop-result.table.top)<1,'Table heading aligns with row grid');assert.ok(Math.abs(result.table.left-36.53*4/3)<1,'Rows aligned with template table left edge: '+JSON.stringify(result.table));assert.ok(Math.abs(result.table.width-522*4/3)<1,'Template table width: '+JSON.stringify(result.table));}
 return result;
}
async function templateEvidence(){
 for(const c of ['sarh','anan'])for(const kind of ['invoice','receipt','statement'])await test('template-'+c+'-'+kind,'actual app template rendered by Windows Electron',async()=>{
  const html=await page.evaluate(({c,kind})=>{
   const tpl=DAYWALKER_DOCUMENT_TEMPLATES,co=DAYWALKER_COMPANIES[c];
   if(kind==='statement')return DAYWALKER_STATEMENTS.buildHTML({company:c,name:'عميل اختبار القالب',vat:'310000000000003',from:'2026-10-01',to:'2026-10-12',items:Array.from({length:12},(_,i)=>({no:24001+i,date:'2026-10-01',net:10000,vat:1500,total:11500})),totals:{net:120000,vat:18000,total:138000}},12).html;
   const root=new DOMParser().parseFromString(tpl[kind](co),'text/html');
   const sample=kind==='invoice'?{fInvNo:'24001',fIssueDate:'12/10/2026',fSupplyDate:'12/10/2026',fPayValue:'نقدًا',fCustName:'عميل اختبار القالب',fCustVat:'310000000000003',fCustAdditionalId:'1010123456',fAddress:'الرياض - حي العليا',fSellerName:co.sellerName,fSellerVat:co.sellerVat,fSellerAddress:co.sellerAddress,tTotal:'300.00',tDisc:'0.00',tVat:'45.00',tNet:'345.00'}:{voucherNo:'24001',dateValue:'12/10/2026',amountNum:'115.00',receivedFrom:'عميل اختبار القالب',amountWords:'فقط مائة وخمسة عشر ريالًا سعوديًا لا غير',paymentInfo:'نقدًا',bankName:'',beingText:'سداد الفاتورة رقم 24001'};
   for(const[id,value]of Object.entries(sample)){const e=root.getElementById(id);if(e)e.textContent=value}
   if(kind==='invoice'){const vals=c==='sarh'?['115.00','15.00','100.00','50.00','2','صنف اختبار']:['115.00','15.00','15%','100.00','50.00','2','حبة','صنف اختبار'];root.getElementById('rows').innerHTML=Array.from({length:3},(_,i)=>'<tr class="body">'+[...vals,i+1].map(v=>'<td style="height:'+(c==='sarh'?34:27.333)+'px">'+v+'</td>').join('')+'</tr>').join('')}
   return '<!doctype html><html dir="rtl"><head><meta charset="utf-8"><style>'+tpl.css+'html,body{margin:0;padding:0}@page{size:'+(kind==='invoice'?'A4':'490.08pt 490.08pt')+';margin:0}</style></head><body>'+root.body.innerHTML+'</body></html>';
  },{c,kind});
  const result=await exportDocument(c+'-'+kind,html);assert.ok(result.images.every(i=>i.ok));write(c+'-'+kind+'-layout.json',result);return result;
 },{limit:45000});
 for(const c of ['sarh','anan'])await test('template-'+c+'-statement-multipage','production statement pagination for 25 invoices',async()=>{
  const pack=await page.evaluate(c=>DAYWALKER_STATEMENTS.buildHTML({company:c,name:'عميل اختبار تعدد الصفحات',vat:'310000000000003',from:'2026-10-01',to:'2026-10-12',items:Array.from({length:25},(_,i)=>({no:24001+i,date:'2026-10-01',net:10000,vat:1500,total:11500})),totals:{net:250000,vat:37500,total:287500}},12),c);assert.equal(pack.pages,3);return exportDocument(c+'-statement-multipage',pack.html);
 },{limit:45000});
}
async function run(){
  assert.equal(process.platform,'win32','This suite requires real Windows');
  await test('01-real-desktop-startup','native launch',async()=>{
    await launch();
    const info=await app.evaluate(({app,BrowserWindow})=>({electron:process.versions.electron,node:process.versions.node,exe:app.getPath('exe'),appPath:app.getAppPath(),windows:BrowserWindow.getAllWindows().map(w=>({title:w.getTitle(),visible:w.isVisible(),webPreferences:w.webContents.getLastWebPreferences()}))}));
    assert.ok(info.windows.some(w=>w.visible&&w.webPreferences.sandbox&&w.webPreferences.contextIsolation&&!w.webPreferences.nodeIntegration));
    write('native-runtime.json',info);return info;
  },{fatal:true});
  await test('baseline-feature-parity','same original generator modes and editor controls on Windows',async()=>{
   const baseline=JSON.parse(fs.readFileSync('artifacts/baseline-interface.json','utf8'));
   const modes=await page.evaluate(()=>Object.fromEntries(['dwpTargetMode','dwpBasis','dwpOptimize','dwpPurpose'].map(id=>[id,[...document.getElementById(id).options].map(o=>o.value)])));
   assert.deepEqual(modes,baseline.generator);
   for(const c of ['sarh','anan']){const f=page.frames().find(x=>x.name()===c+'Frame');assert.ok(f);await f.waitForFunction(()=>!!window.DAYWALKER_KH_PRINT);const ids=await f.evaluate(()=>[...document.querySelectorAll('button[id],input[id],select[id],textarea[id]')].map(e=>e.id));const missing=baseline.editorControls.filter(x=>!ids.includes(x.id));assert.deepEqual(missing,[],'Original editor controls missing for '+c)}
   const old=fs.readFileSync('baseline-app/index.html','utf8'),current=fs.readFileSync(path.join(dist,'resources/app/index.html'),'utf8');
   const scripts=s=>Object.fromEntries([...s.matchAll(/<script[^>]*id="([^"]+)"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>[m[1],m[2]]));const x=scripts(old),y=scripts(current);
   for(const id of ['dw-smart-worker-source','daywalker-finance-core-v4'])assert.equal(y[id],x[id],id+' must be byte identical');
   return {baselineVersion:baseline.version,modes,controlsPerEditor:baseline.editorControls.length,unchangedCore:['generator worker','financial calculations']};
  });
  await templateEvidence();
  await test('02-clean-first-use','real SQLite and preferences',async()=>{
    assert.equal(await page.evaluate(()=>DAYWALKER_USERS.active().role),'owner');
    const rows=await page.evaluate(async()=>{let r={};for(const c of ['sarh','anan'])r[c]={invoices:(await DAYWALKER.data.invoices(c).all()).length,plans:(await DAYWALKER_QUARTERS.read(c)).plans.length};return r;});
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
    for(const [c,start] of [['sarh',20000],['anan',40000]]){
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
    const evidence=await page.evaluate(async()=>{try{await DAYWALKER_QUARTERS.configure('sarh','2026-10-01',10,90000);return {rejected:false};}catch(e){return {rejected:true,error:e.message};}});assert.equal(evidence.rejected,true);return evidence;
  });
  await test('06-install-synthetic-fixture','fixture setup, not UI coverage',async()=>{
    return page.evaluate(async()=>{
      await DAYWALKER_SHARED_PRODUCTS.bootstrap();
      const cs=['sarh','anan'];
      for(const row of [{name:'SESSION CUSTOMER A',vat:'310000000000003',address:'Synthetic test address A'},{name:'SESSION CUSTOMER B',vat:'310000000000013',address:'Synthetic test address B'}])await DAYWALKER_SHARED_CUSTOMERS.upsert(row,cs);
      for(const c of cs){const repo=await DAYWALKER.data.repository(c);await repo.putManyAtomic('products',Array.from({length:40},(_,i)=>({id:c+'-'+i,globalProductId:'session-product-'+i,code:'TEST-'+i,name:['تيوب حديد','صاج حديد','خشب','مسامير','دهان'][i%5]+' '+i,category:['حديد','صاج','أخشاب','تثبيت','دهانات'][i%5],unit:'حبة',price:50+i*10,active:true})));}
      return {companies:cs,syntheticCustomers:2,syntheticProductsPerCompany:40};
    });
  },{fatal:true});
  await test('06b-money-words-preserve-halalas','production formatters in all loaded template frames',async()=>{
    const values=[0,1,100,3392.5,0.01,0.99,1.005,1.999,-12.5,'٣٬٣٩٢٫٥٠'];
    const expected=['فقط صفر ريال سعودي لا غير','فقط واحد ريال سعودي لا غير','فقط مائة ريال سعودي لا غير','فقط ثلاثة آلاف وثلاثمائة واثنان وتسعون ريال سعودي وخمسون هللة لا غير','فقط صفر ريال سعودي وواحد هللة لا غير','فقط صفر ريال سعودي وتسعة وتسعون هللة لا غير','فقط واحد ريال سعودي وواحد هللة لا غير','فقط اثنان ريال سعودي لا غير','فقط سالب اثنا عشر ريال سعودي وخمسون هللة لا غير','فقط ثلاثة آلاف وثلاثمائة واثنان وتسعون ريال سعودي وخمسون هللة لا غير'];
    const checked=[];for(const frame of page.frames()){const result=await frame.evaluate(values=>window.DAYWALKER_FORMAT?values.map(v=>DAYWALKER_FORMAT.words(v)):null,values);if(result){assert.deepEqual(result,expected,frame.name()||'main');checked.push(frame.name()||'main');}}
    for(const name of ['main','sarhFrame','ananFrame'])assert.ok(checked.includes(name),'Formatter checked in '+name);return {frames:checked,cases:values.length};
  },{fatal:true});
  await test('07-open-generator-and-enter-count','UI',async()=>{
    await click('[data-sb="batch"]');await waitReady();
    if(await page.evaluate(()=>DAYWALKER_SMART_PROFILES.snapshot().company)!=='sarh'){await click('[data-dwp-company="sarh"]');await waitReady();}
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
  await test('09-generate-first-sarh-group','UI generation and independent arithmetic',async()=>{
    const data=await generated();write('first-generation.json',data);return checkInvoices(data.result,3);
  },{fatal:true});
  await test('10-controls-unlocked-after-three-invoices','UI',async()=>{
    for(const id of ['dwpCustomerSelect','dwpCount','dwpGenerate','dwSmartNewGroupBtn'])assert.equal(await page.locator('#'+id).isEnabled(),true,id);
    const t=Date.now();await customer('SESSION CUSTOMER B');assert.ok(Date.now()-t<5000,'Customer selection responds within 5s');
    assert.equal((await snapshot()).customer.name,'SESSION CUSTOMER B');assert.equal(await page.locator('#dwpSaveBatch').isDisabled(),true);
    const data=await generated();assert.equal(data.result.customerName,'SESSION CUSTOMER B');return {responseMs:Date.now()-t,arithmetic:checkInvoices(data.result,3)};
  },{fatal:true});
  for(const c of ['anan','sarh']){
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
    await click('#dwpSaveBatch');await waitCondition(page,async()=>(await DAYWALKER.data.invoices('sarh').all()).length===3,null,{timeout:30000});
    await click('#dwSmartNewGroupBtn');await page.waitForFunction(()=>!DAYWALKER_SMART_V279.getResult());await waitReady();
    await customer('SESSION CUSTOMER A');const next=await generated();checkInvoices(next.result,3);
    const existing=await page.evaluate(()=>DAYWALKER.data.invoices('sarh').all());
    assert.ok(next.result.invoices.every(i=>!existing.some(e=>String(e.invoiceNo)===String(i.invoiceNo))),'New group avoids saved invoice numbers');
    savedCounts={sarh:existing.length};savedSnapshot=await snapshot();return {saved:existing.length,newPreview:next.result.invoices.length};
  },{fatal:true});
  await test('save-anan-and-check-linked-vouchers','actual UI save and native SQLite',async()=>{
    await click('[data-sb="batch"]');await click('[data-dwp-company="anan"]');await waitReady();await customer('SESSION CUSTOMER A');const d=await generated();assert.equal(d.validation.ready,true,JSON.stringify(d.validation));await click('#dwpSaveBatch');await waitCondition(page,async()=>(await DAYWALKER.data.invoices('anan').all()).length===3,null,{timeout:30000});
    const counts=await page.evaluate(async()=>{const out={};for(const c of ['sarh','anan']){const invoices=await DAYWALKER.data.invoices(c).all();const vs=DAYWALKER.data.vouchers.read(c);if(!vs.ok)throw Error(vs.message);out[c]={invoices:invoices.length,linked:vs.list.filter(v=>v._daywalkerLink?.company===c).length};if(invoices.some(i=>!vs.list.some(v=>String(v._daywalkerLink?.invoiceNo)===String(i.invoiceNo)&&v._daywalkerLink?.company===c&&Math.abs(Number(v.amountNum)-Number(i.total))<.01)))throw Error('Invoice/voucher mismatch: '+c)}return out});return counts;
  });
  for(const c of ['sarh','anan'])await test('live-invoice-'+c,'actual frame controller and populated print output',async()=>{
    await click('[data-sb="'+c+'"]');const f=page.frames().find(x=>x.name()===c+'Frame');assert.ok(f);
    await f.waitForFunction(()=>!!window.DAYWALKER_KH_PRINT);
    const html=await f.evaluate(async()=>{await DAYWALKER_DB_READY;state.fields.custName='عميل مراجعة الطباعة';state.fields.custVat='310000000000003';state.fields.invNo='24001';state.fields.issueDate='2026-10-12';state.rows=[{d:'حديد تسليح',q:2,p:50,unit:'حبة'},{d:'صاج مجلفن',q:1,p:100,unit:'حبة'},{d:'مسامير تثبيت',q:3,p:10,unit:'علبة'}];renderInvoice();return '<!doctype html><html><head><meta charset="utf-8"><style>'+[...document.querySelectorAll('style')].map(s=>s.textContent).join('\n')+'html,body{margin:0;padding:0;background:white}@page{size:A4;margin:0}</style></head><body>'+document.getElementById('sheet').outerHTML+'</body></html>'});
    return exportDocument(c+'-live-invoice',html);
  });
  await require('./edition2-editors.cjs')({page,app,test,click,fill,select,fields,waitReady,generated,snapshot,retained,checkInvoices,inventory,shot,write,out,report,exportDocument});
  await test('edition2-company-isolation','actual menus, controls and template frames contain only the new companies',async()=>{
    assert.deepEqual(await page.evaluate(()=>Object.keys(DAYWALKER_COMPANIES).sort()),['anan','sarh']);
    const inspected=[];
    for(const route of ['products','customers','quarters','archive','statements','backup','sarh','anan','vo','batch']){
      await click('[data-sb="'+route+'"]');await page.waitForTimeout(200);
      for(const frame of page.frames()){
        const bad=await frame.evaluate(()=>{const re=/خماش|درر|هايل|هائل|الشركات (?:الأساسية )?الثلاث|الفواتير الثلاث|\b(?:khammash|binkhamash|dorar|durar|hail)\b/i;return [...document.querySelectorAll('button,a,option,label,span,p,small,h1,h2,h3,h4,summary,legend,img,[title],[aria-label]')].filter(e=>e.getClientRects().length||e.tagName==='OPTION').map(e=>({tag:e.tagName,id:e.id,text:[e.textContent,e.getAttribute('title'),e.getAttribute('aria-label'),e.getAttribute('alt')].filter(Boolean).join(' ')})).filter(x=>re.test(x.text)).map(x=>({...x,text:x.text.slice(0,300)}));});
        assert.deepEqual(bad,[],route+' / '+frame.name());
      }
      assert.equal(await page.locator('[data-sb="kh"],[data-sb="du"],[data-sb="hail"],[data-dwp-company="binkhamash"],[data-dwp-company="dorar"],[data-dwp-company="hail"]').count(),0);inspected.push(route);
    }return {companies:['sarh','anan'],screens:inspected};
  });
  await require('./stamp-checks.cjs')({page,test,click,exportDocument});
  await require('./designer-stamp-checks.cjs')({page,test,click,exportDocument});
  await test('no-unhandled-renderer-errors','actual renderer errors',async()=>{assert.deepEqual(report.errors,[])});
}
run().catch(e=>{report.fatal=e.stack||String(e);console.error(report.fatal);}).finally(async()=>{
  await shot('final');if(page&&!page.isClosed()){await inventory('final').catch(e=>{report.inventoryError=String(e)});await page.evaluate(()=>({status:document.getElementById('dwpBatchStatus')?.textContent,progress:window.DAYWALKER_SMART_V279?.getProgress(),validation:window.DAYWALKER_SMART_V279?.validate()})).then(d=>write('last-app-state.json',d)).catch(()=>{});}
  if(app){await timeout(app.close(),15000,'close app').catch(()=>{try{app.process().kill()}catch(_){}});}
  report.finished=new Date().toISOString();report.passed=report.tests.filter(t=>t.status==='passed').length;report.failed=report.tests.filter(t=>t.status==='failed').length;report.status=report.fatal||report.failed?'failed':'passed-in-scope';persist();
  const lines=['# DAYWALKER Windows QA', '', 'Status: **'+report.status+'**', '', 'Passed: '+report.passed+'; failed: '+report.failed+'. This is not an all-buttons certification.', '', ...report.tests.map(t=>'- '+t.status.toUpperCase()+' — '+t.name+' ('+t.durationMs+' ms)'), '', '## Remaining coverage', ...report.uncovered.map(s=>'- '+s)];write('REPORT.md',lines.join('\n'));if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,lines.join('\n'));
  process.exit(report.status==='failed'?1:0);
});


