'use strict';
const {waitCondition}=require('./wait-condition.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function(ctx){
 const {page,app,test,click,fill,select,fields,waitReady,generated,snapshot,inventory,shot,write,out,report}=ctx;
 async function route(id){await page.keyboard.press('Escape');await click('[data-sb="'+id+'"]');}
 async function frameClick(frame,selector){await frame.locator(selector).click({timeout:6000});report.actions.push({type:'click',frame:frame.name(),selector});}
 async function closeVisible(){
  for(const id of ['dwciClose','dwdClose','dwAboutClose','dwFlagsClose','dwRbClose','dwPcClose','dwScUserClose']){const el=page.locator('#'+id);if(await el.count()&&await el.isVisible())await click('#'+id);}
  await page.keyboard.press('Escape');
 }
 await test('20-generator-amounts-fit-their-cards','layout geometry at native viewport',async()=>{
   await route('batch');await waitReady();await generated();
   const bounds=await page.evaluate(()=>['dwSmartTotalBefore','dwSmartTotalAfter'].map(id=>{const e=document.getElementById(id),p=e.closest('.dw-smart-total'),a=e.getBoundingClientRect(),b=p.getBoundingClientRect();return {id,text:e.textContent,element:{left:a.left,right:a.right,width:a.width},card:{left:b.left,right:b.right,width:b.width},fits:a.left>=b.left-1&&a.right<=b.right+1};}));
   assert.ok(bounds.every(x=>x.fits),JSON.stringify(bounds));return bounds;
 });
 await test('21-generation-input-rejection-and-recovery','UI',async()=>{
   await click('#dwSmartNewGroupBtn');await page.waitForFunction(()=>!DAYWALKER_SMART_V279.getResult());
   for(const n of ['0','61','3.5','-1']){await fill('#dwpCount',n);assert.equal(await page.locator('#dwpCount').evaluate(e=>e.checkValidity()),false,'Invalid count '+n);}
   await fill('#dwpCount',3);assert.equal(await page.locator('#dwpCount').evaluate(e=>e.checkValidity()),true);
   await generated();await waitReady();
 });
 await test('22-generator-lock-and-regenerate','UI result mutation',async()=>{
   const before=await page.evaluate(()=>DAYWALKER_SMART_V279.getResult().invoices[0]);
   await click('[data-bi-lock="0"]');assert.equal(await page.evaluate(()=>DAYWALKER_SMART_V279.getResult().invoices[0].locked),true);
   await click('#dwpRebalance');await page.waitForFunction(()=>!DAYWALKER_SMART_V279.getProgress().busy);
   const after=await page.evaluate(()=>DAYWALKER_SMART_V279.getResult().invoices[0]);assert.deepEqual(after.rows,before.rows,'Locked rows survive rebalance');
   await click('[data-bi-lock="0"]');assert.equal(await page.evaluate(()=>DAYWALKER_SMART_V279.getResult().invoices[0].locked),false);
   await click('[data-bi-regen="0"]');await page.waitForFunction(()=>!DAYWALKER_SMART_V279.getProgress().busy);await waitReady();
 });
 await test('23-configure-pdf-only-output','test harness setup; native physical printer explicitly excluded',async()=>{
  return app.evaluate(({app,BrowserWindow,ipcMain})=>{
   const path=process.getBuiltinModule('node:path'),require=process.getBuiltinModule('node:module').createRequire(path.join(app.getAppPath(),'main.cjs'));
   const fs=process.getBuiltinModule('node:fs'),main=BrowserWindow.getAllWindows().find(w=>w.isVisible());
   globalThis.__qaPrints=[];
   const service=require(path.join(app.getAppPath(),'print-service.cjs')).createPrintService({BrowserWindow,program:path.dirname(app.getPath('exe')),dataDir:process.env.DAYWALKER_TEST_DATA,parent:()=>main,physicalPrint:false,onPdf:({files,jobs})=>{for(let i=0;i<files.length;i++){const htmlPath=files[i]+'.source.html';fs.writeFileSync(htmlPath,jobs[i].html);globalThis.__qaPrints.push({path:files[i],htmlPath,records:jobs[i].records});}}});
   ipcMain.removeHandler('dw:printDocument');ipcMain.handle('dw:printDocument',(e,request)=>{if(e.sender!==main.webContents||!e.senderFrame?.url?.startsWith('file:'))throw Error('Untrusted request');return service(request);});
   return {physicalPrint:false,productionPdfService:true,productionDocumentPreparation:true,trustedSenderValidation:true};
  });
 },{fatal:true});
 async function printedSince(n){await page.waitForTimeout(100);for(let i=0;i<60;i++){const a=await app.evaluate(()=>globalThis.__qaPrints);if(a.length>n)return a.slice(n);await page.waitForTimeout(250);}throw Error('No PDF generated within 15 seconds');}
 await test('24-print-saved-khammash-invoice','UI, actual company template and production PDF service',async()=>{
   await route('kh');const fr=page.frame({name:'khFrame'});assert.ok(fr);
   await fr.evaluate(async()=>{const rows=await DAYWALKER_REPOSITORY.all('invoices');await loadInvoice(rows[0].invoiceNo);});
   const n=await app.evaluate(()=>globalThis.__qaPrints.length);await frameClick(fr,'#pvPrint');return await printedSince(n);
 });
 await test('25-durar-many-lines-generation-save','UI generator, 30-35 line constraint',async()=>{
   await route('batch');await waitReady();await click('[data-dwp-company="dorar"]');await waitReady();
   await fill('#dwpCount',1);await fill('#dwpTarget',100000);await fields({dwpStart:'2026-10-01',dwpEnd:'2026-10-10',dwpMinItems:30,dwpMaxItems:35,dwpSeed:'windows-durar-many-lines'});
   const data=await generated(1);write('durar-many-lines.json',data);assert.ok(data.result.invoices[0].rows.length>=30);assert.equal(data.validation.ready,true,JSON.stringify(data.validation));
   await click('#dwpSaveBatch');await waitCondition(page,async()=>(await DAYWALKER.data.invoices('dorar').all()).length===1,null,{timeout:30000});return {rows:data.result.invoices[0].rows.length,invoiceNo:data.result.invoices[0].invoiceNo};
 });
 await test('26-durar-many-lines-stamp-and-pdf','real template geometry and UI PDF output',async()=>{
   await route('du');const fr=page.frame({name:'duFrame'});
   await fr.evaluate(async()=>{const rows=await DAYWALKER_REPOSITORY.all('invoices');if(!rows.length)throw Error('No saved long invoice');await loadInvoice(rows[0].invoiceNo);await document.fonts.ready;});
   await page.waitForTimeout(300);
   const geometry=await fr.evaluate(()=>{const selectors=['#sheet','#dPhase5Body','#dStamp','.d-footer','#rows'];return selectors.map(selector=>{const e=document.querySelector(selector);if(!e)return {selector,missing:true};const r=e.getBoundingClientRect();return {selector,text:e.textContent?.slice(0,100),x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom};});});write('durar-many-lines-geometry.json',geometry);
   const stamp=geometry.find(x=>x.selector==='#dStamp'),body=geometry.find(x=>x.selector==='#dPhase5Body');assert.ok(stamp&&!stamp.missing&&stamp.height>0,'Stamp rendered');if(body&&!body.missing)assert.ok(stamp.y>=body.bottom-1,'Stamp must not overlap the invoice body: '+JSON.stringify({stamp,body}));
   const n=await app.evaluate(()=>globalThis.__qaPrints.length);await frameClick(fr,'#pvPrint');return {geometry,pdfs:await printedSince(n)};
 });
 await test('27-hail-generation-save','UI',async()=>{
   await route('batch');await waitReady();await click('[data-dwp-company="hail"]');await waitReady();await fill('#dwpCount',3);await fill('#dwpTarget',10000);await fields({dwpMinItems:2,dwpMaxItems:4,dwpSeed:'windows-hail-save'});
   const data=await generated(3);assert.equal(data.validation.ready,true,JSON.stringify(data.validation));await click('#dwpSaveBatch');await waitCondition(page,async()=>(await DAYWALKER.data.invoices('hail').all()).length===3,null,{timeout:30000});return {saved:3};
 });
 await test('28-print-archive-all-companies','UI command with real company templates and PDF partitioning',async()=>{
   await route('print-center');await page.locator('#dwPrintCenter.open').waitFor({state:'visible'});await click('#dwPcSelect');
   const n=await app.evaluate(()=>globalThis.__qaPrints.length);await click('#dwPcPrint');const pdfs=await printedSince(n);
   await page.waitForFunction(()=>!document.getElementById('dwPcPrint').disabled,null,{timeout:45000});
   const all=await app.evaluate(()=>globalThis.__qaPrints);await click('#dwPcClose');return all.slice(n);
 });
 const routes=[['dash',null],['kh','#khFrame'],['du','#duFrame'],['hail','#hailFrame'],['vo','#voFrame'],['products','#dwProductMasterWorkspace'],['customers','#dwDataWorkspace'],['quarters',null],['archive',null],['statements','#dwStPreviewArea'],['integrity',null],['backup',null],['recycle','#dwRecycleOverlay'],['designer','#dwDesignerShell'],['about','#dwAboutOverlay'],['flags','#dwFlagsOverlay'],['companies','#dwciModal'],['print-center','#dwPrintCenter']];
 for(const [id,selector]of routes){await test('route-'+id,'UI navigation and command inventory; not all child commands',async()=>{
    await closeVisible();await route(id);if(selector)await page.locator(selector).waitFor({state:'visible',timeout:10000});
    const state=await page.evaluate(()=>({module:DAYWALKER.router.current(),surface:DAYWALKER.ui?.current?.(),title:document.title}));
    await page.waitForTimeout(150);const controls=await inventory(id);
    const visible=await page.evaluate(()=>[...document.querySelectorAll('button,input,select,textarea,summary')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>({id:e.id,tag:e.tagName,text:e.textContent?.trim().slice(0,120),dataset:{...e.dataset},disabled:!!e.disabled,value:e.value})));
    write('visible-'+id+'.json',visible);await shot('route-'+id);return {state,observedControls:controls};
 });}
 await closeVisible();
 await test('29-customer-create-edit-search','UI with real multi-company persistence',async()=>{
   await route('customers');await click('#dwdbAddCustomer');await fill('#dwceName','WINDOWS UI CUSTOMER');await fill('#dwceVat','310000000000023');await fill('#dwceAddress','عنوان اختبار آلي');await click('#dwceSave');
   await waitCondition(page,async()=>(await DAYWALKER.data.customers('binkhamash').all()).some(x=>x.name==='WINDOWS UI CUSTOMER'));
   await fill('#dwdbSearch','WINDOWS UI CUSTOMER');await page.waitForTimeout(250);assert.ok((await page.locator('#dwdbBody').innerText()).includes('WINDOWS UI CUSTOMER'));
   await click('#dwdbBody .dwdb-edit');await fill('#dwceName','WINDOWS UI CUSTOMER EDITED');await click('#dwceSave');
   await waitCondition(page,async()=>{for(const c of ['binkhamash','dorar','hail']){const a=(await DAYWALKER.data.customers(c).all()).filter(x=>x.vat==='310000000000023');if(a.length!==1||a[0].name!=='WINDOWS UI CUSTOMER EDITED')return false;}return true;});
   const rows=await page.evaluate(async()=>{let r={};for(const c of ['binkhamash','dorar','hail'])r[c]=(await DAYWALKER.data.customers(c).all()).filter(x=>x.vat==='310000000000023').map(x=>x.name);return r;});
   for(const a of Object.values(rows))assert.deepEqual(a,['WINDOWS UI CUSTOMER EDITED']);return rows;
 });
 await test('30-statements-preview-and-pdf','UI with saved invoice totals',async()=>{
   await route('statements');await click('#dwStRefresh');await select('#dwStCompany','binkhamash');
   await page.waitForFunction(()=>!document.getElementById('dwStCustomer').disabled);
   const options=await page.locator('#dwStCustomer option').evaluateAll(es=>es.map(e=>({value:e.value,text:e.textContent})));write('statement-customer-options.json',options);
   const option=options.find(o=>o.text.includes('SESSION CUSTOMER'));assert.ok(option);await select('#dwStCustomer',option.value);await click('#dwStAllDates');await click('#dwStPreview');
   await page.waitForFunction(()=>Number(document.getElementById('dwStCount').textContent.replace(/[^0-9]/g,''))>0,null,{timeout:15000});
   const n=await app.evaluate(()=>globalThis.__qaPrints.length);await click('#dwStPrint');return await printedSince(n);
 });
 await test('31-collect-pdf-evidence','evidence collection',async()=>{
   const files=await app.evaluate(()=>globalThis.__qaPrints||[]);write('printed-documents.json',files);
   let i=0;for(const x of files){const prefix=String(++i).padStart(2,'0')+'-';fs.copyFileSync(x.path,path.join(out,prefix+path.basename(x.path)));fs.copyFileSync(x.htmlPath,path.join(out,prefix+path.basename(x.htmlPath)));}return {pdfCount:files.length};
 });
 await test('32-voucher-words-match-saved-fractions','independent persisted voucher comparison',async()=>{
   const result=await page.evaluate(async()=>{const b=await DAYWALKER_PRO.collectBackup(),rows=[];for(const c of ['binkhamash','dorar','hail'])for(const v of b.vouchers[c]){const amount=Number(v.amountNum),fraction=Math.round(amount*100)%100;rows.push({company:c,no:v.voucherNo,amount,fraction,words:v.amountWords});}return rows;});
   const fractional=result.filter(x=>x.fraction);assert.ok(fractional.length>0,'Fractional vouchers in fixture');for(const row of fractional)assert.ok(row.words.includes('هللة'),JSON.stringify(row));write('voucher-words-evidence.json',result);return {vouchers:result.length,fractional:fractional.length};
 });
};
