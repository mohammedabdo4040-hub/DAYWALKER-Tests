'use strict';
const {_electron}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const out=path.resolve('artifacts'),report={version:'5.22.4',checks:[],errors:[],screenshots:[]};let app,page;
const persist=()=>fs.writeFileSync(path.join(out,'unified-editor-windows.json'),JSON.stringify(report,null,2));
async function test(name,fn){try{const evidence=await fn();report.checks.push({name,passed:true,evidence});console.log('PASS '+name)}catch(e){report.checks.push({name,passed:false,error:e.stack});throw e}finally{persist()}}
async function route(key){await page.locator('[data-sb="'+key+'"]').click();await page.waitForFunction(k=>DAYWALKER.router.current()===k,key);}
async function frame(key){let f=await(await page.locator('#'+({kh:'khFrame',du:'duFrame',hail:'hailFrame'}[key])).elementHandle()).contentFrame();if(key==='hail'){await f.locator('#inv').waitFor();f=await(await f.locator('#inv').elementHandle()).contentFrame()}await f.waitForFunction(()=>!!document.documentElement.dataset.dwUnified,null,{timeout:30000});return f;}
async function shot(name){const file='unified-'+name+'.png';await page.screenshot({path:path.join(out,file)});report.screenshots.push(file);}
(async()=>{try{
fs.cpSync('qa-release-data','qa-unified-data',{recursive:true});
app=await _electron.launch({executablePath:path.resolve('node_modules/electron/dist/DAYWALKER.exe'),env:{...process.env,DAYWALKER_TEST_DATA:path.resolve('qa-unified-data')},timeout:60000});page=await app.firstWindow();page.on('dialog',d=>d.accept().catch(()=>{}));page.on('pageerror',e=>{report.errors.push(e.stack);persist()});
await page.waitForFunction(()=>window.DAYWALKER_USERS?.active()?.role==='owner'&&window.DAYWALKER_SMART_V279,null,{timeout:60000});
for(const key of ['kh','du','hail'])await test('editor-input-save-reload-'+key,async()=>{
 await route(key);const f=await frame(key),company={kh:'binkhamash',du:'dorar',hail:'hail'}[key];
 const inv=await page.evaluate(async c=>(await DAYWALKER.data.invoices(c).all())[0],company);assert.ok(inv);
 await f.evaluate(async inv=>{if(window.DAYWALKER_HAIL_INVOICE_API)await DAYWALKER_HAIL_INVOICE_API.loadInvoice(String(inv.invoiceNo));else await loadInvoice(String(inv.invoiceNo));},inv);
 const unlock=f.locator(key==='kh'?'#ph4Unlock':'#du5Unlock');if(key!=='hail'&&await unlock.isVisible()&&await unlock.isEnabled())await unlock.click();
 const discount=f.locator(key==='hail'?'#fDiscount':'#qDiscount');await discount.fill('10');await discount.press('Tab');
 const customerDetails=f.locator('.ue-details').first();await customerDetails.locator(':scope>summary').click();
 assert.ok(await f.locator(key==='hail'?'#fVat':key==='kh'?'#ph4CustomerVat':'#qCustomerVat').isVisible());
 await customerDetails.locator(':scope>summary').click();
 const savedName=await f.locator(key==='hail'?'#fCust':'#qCustomer').inputValue();assert.ok(savedName);
 await f.locator(key==='hail'?'#hhV260Save':'#saveInvoice').click();
 let committed=false;for(let attempt=0;attempt<200;attempt++){const value=await page.evaluate(async({c,no})=>Number((await DAYWALKER.data.invoices(c).all()).find(x=>String(x.invoiceNo)===no)?.discount??-1),{c:company,no:String(inv.invoiceNo)});if(value===10){committed=true;break}await page.waitForTimeout(100)}assert.ok(committed,'Edited discount reached durable invoice storage');
 const saved=await page.evaluate(async({c,no})=>(await DAYWALKER.data.invoices(c).all()).find(x=>String(x.invoiceNo)===no),{c:company,no:String(inv.invoiceNo)});
 fs.writeFileSync(path.join(out,'unified-saved-'+key+'.json'),JSON.stringify({saved,diagnostic:await f.evaluate(async no=>({local:typeof idbGet==='function'?await idbGet('invoices',no):null,ui:typeof calcTotals==='function'?calcTotals():null,state:typeof state!=='undefined'?state:null} ),String(inv.invoiceNo))},null,2));
 const totalText=await f.locator(key==='hail'?'#ueNet':'#uiNet').innerText();assert.ok(Math.abs(Number(totalText.replace(/,/g,''))-Number(saved.total))<.02,totalText+' / '+saved.total);
 await shot(key+'-edited');
 await f.locator(key==='hail'?'#hhV260New':'#newInvoice').click();if(key==='hail'){await f.locator('#fDate').fill(inv.date);await f.locator('#fDate').press('Tab');}await f.waitForFunction(()=>!window.__dwQuarterAllocating&&(document.getElementById('qInvNo')?.value||document.getElementById('fNo')?.value)&&!(typeof currentInvoiceLoaded!=='undefined'?currentInvoiceLoaded:document.getElementById('fNo')?.dataset.dwId));assert.ok(await f.locator(key==='hail'?'#fCust':'#qCustomer').isEnabled());
 const chosen=await page.evaluate(async c=>(await DAYWALKER.data.customers(c).all()).find(x=>x.name==='FOCUS CUSTOMER B'),company);assert.ok(chosen);
 const client=f.locator(key==='hail'?'#fCust':'#qCustomer');await client.fill(chosen.name);await client.press('Tab');await f.waitForFunction(({id,vat})=>document.getElementById(id).value===vat,{id:key==='hail'?'fVat':key==='kh'?'ph4CustomerVat':'qCustomerVat',vat:chosen.vat});
 const rowSelector=key==='hail'?'.hh-v260-line':'.invoice-line',beforeRows=await f.locator(rowSelector).count();await f.locator(key==='hail'?'#hhV260Add1':'#addInvoiceLine').click();await f.waitForFunction(({selector,count})=>document.querySelectorAll(selector).length===count,{selector:rowSelector,count:beforeRows+1});
 await f.locator(rowSelector).last().locator(key==='hail'?'.hh-v260-actions .del':'[data-del-line]').click();await f.waitForFunction(({selector,count})=>document.querySelectorAll(selector).length===count,{selector:rowSelector,count:beforeRows});
 await f.evaluate(async inv=>{if(window.DAYWALKER_HAIL_INVOICE_API)await DAYWALKER_HAIL_INVOICE_API.loadInvoice(String(inv.invoiceNo));else await loadInvoice(String(inv.invoiceNo));},saved);
 assert.equal(await discount.inputValue(),'10');assert.equal(await f.locator(key==='hail'?'#fCust':'#qCustomer').inputValue(),savedName);
 return {company,invoiceNo:inv.invoiceNo,total:saved.total,discount:10,reloaded:true};
});
for(const theme of ['dark','light']){
 if(await page.evaluate(()=>document.documentElement.dataset.dwTheme)!==theme)await page.locator('#dwDesktopThemeHeader').click();
 for(const width of [1500,1100]){
  await app.evaluate(({BrowserWindow},w)=>BrowserWindow.getAllWindows().find(x=>x.webContents.getURL().endsWith('index.html')).setSize(w,900),width);
  for(const key of ['kh','du','hail'])await test('unified-layout-'+key+'-'+theme+'-'+width,async()=>{
   await route(key);const f=await frame(key);await f.locator('.ue-tabs>button').filter({hasText:'الفاتورة'}).first().click();
   await f.locator('.ue-scroll').evaluate(e=>e.scrollTop=0);
   const layout=await f.evaluate(()=>{const pane=document.querySelector('.dw-unified-invoice'),host=document.querySelector('.dw-unified-host');return {sections:[...pane.querySelectorAll('.ue-card>.ue-title')].map(e=>e.textContent),tabs:[...document.querySelectorAll('.ue-tabs>button')].filter(e=>e.getClientRects().length).map(e=>e.textContent.trim()),fields:[...document.querySelector('.ue-grid').children].map(e=>e.querySelector('label')?.textContent),scrollFits:pane.scrollWidth<=pane.clientWidth+1,hostFits:host.scrollWidth<=host.clientWidth+1,primaryColor:getComputedStyle(pane.querySelector('.ue-primary')).backgroundColor,tabColor:getComputedStyle(document.querySelector('.ue-tabs>button.active')).backgroundColor,dock:[...pane.querySelectorAll('.ue-dock>button')].map(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return {text:e.textContent,inside:r.left>=p.left-1&&r.right<=p.right+1,height:r.height,fits:e.scrollWidth<=e.clientWidth+1}})}});
   assert.deepEqual(layout.sections,['بيانات الفاتورة','أصناف الفاتورة']);assert.deepEqual(layout.fields,['تاريخ الإصدار','رقم الفاتورة','العميل']);assert.equal(layout.tabs.length,3);assert.ok(layout.hostFits&&layout.scrollFits,JSON.stringify(layout));assert.equal(layout.primaryColor,'rgb(22, 135, 129)');assert.equal(layout.tabColor,'rgb(22, 135, 129)');assert.equal(layout.dock.length,4);assert.ok(layout.dock.every(x=>x.inside&&x.fits&&x.height>=38),JSON.stringify(layout));
   await shot(key+'-'+theme+'-'+width);if(width===1500){await f.locator('.ue-scroll').evaluate(e=>e.scrollTop=e.scrollHeight);await shot(key+'-totals-'+theme);await f.locator('.ue-scroll').evaluate(e=>e.scrollTop=0);}return layout;
  });
 }
}
await test('hail-voucher-access-and-return',async()=>{await route('hail');const f=await frame('hail');await f.locator('.ue-details').nth(1).locator(':scope>summary').click();await f.getByRole('button',{name:'سند بيت هايل',exact:true}).click();const outer=f.parentFrame();await outer.locator('#bInv').waitFor();assert.ok(await outer.locator('#rec').isVisible());await outer.locator('#bInv').click();await f.locator('.ue-data').waitFor();assert.ok(await outer.locator('.bar').isHidden());return {voucher:true,returned:true};});
await test('inputs-responsive-after-repeat-navigation',async()=>{for(let i=0;i<3;i++)for(const key of ['kh','du','hail']){await route(key);const f=await frame(key);await f.locator('.ue-tabs>button').filter({hasText:'العملاء'}).first().click();await f.locator('.ue-tabs>button').filter({hasText:'الفاتورة'}).first().click();assert.ok(await f.locator(key==='hail'?'#fCust':'#qCustomer').isVisible())}return {switches:9};});
}catch(e){report.errors.push(e.stack);console.error(e);if(page){await page.screenshot({path:path.join(out,'unified-failure.png')}).catch(()=>{});for(const f of page.frames()){if(await f.locator('.dw-unified-host').count())fs.writeFileSync(path.join(out,'unified-dom-'+(await f.evaluate(()=>document.documentElement.dataset.dwUnified))+'.html'),await f.locator('.dw-unified-host').evaluate(e=>e.outerHTML));}}process.exitCode=1}finally{persist();if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close().catch(()=>{})}}})();
