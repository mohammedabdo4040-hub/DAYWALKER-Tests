'use strict';
const {waitCondition}=require('./wait-condition.cjs');
const assert=require('node:assert/strict');
module.exports=async function(ctx){
 const {page,test,click,write,report,exportDocument}=ctx;
 async function action(f,s){const target=f.locator(s);if(!await target.isVisible()){const details=target.locator('xpath=ancestor::details[1]');if(await details.count()&&!await details.evaluate(e=>e.open)){await details.locator('summary').click();report.actions.push({type:'click',frame:f.name(),selector:'.ui161-tools-menu > summary'});}}await target.click();await f.waitForFunction(s=>{const d=document.querySelector(s)?.closest('details.ui161-tools-menu');return !d||!d.open;},s,{timeout:3000});report.actions.push({type:'click',frame:f.name(),selector:s});}
 async function input(f,s,v){await f.locator(s).fill(String(v));await f.locator(s).press('Tab');report.actions.push({type:'fill',frame:f.name(),selector:s,value:String(v)});}
 for(const [route,name]of [['sarh','sarhFrame'],['anan','ananFrame']]){
  await test('80-'+route+'-preview-controls','UI zoom and fit assertions',async()=>{
   await click('[data-sb="'+route+'"]');const f=page.frames().find(x=>x.name()===name);assert.ok(f);await action(f,'#pvZoom100');assert.equal(await f.locator('#pvZoomLabel').innerText(),'100%');await action(f,'#pvZoomIn');assert.equal(await f.locator('#pvZoomLabel').innerText(),'110%');await action(f,'#pvZoomOut');assert.equal(await f.locator('#pvZoomLabel').innerText(),'100%');await action(f,'#pvFit');assert.equal(await f.locator('#pvFit').getAttribute('aria-pressed'),'true');await action(f,'#pvFitWidth');assert.equal(await f.locator('#pvFitWidth').getAttribute('aria-pressed'),'true');await action(f,'#dwInvoiceFocus');await action(f,'#dwInvoiceFocus');await action(f,'#pvFit');
  });
 }
 for(const [route,c,name,unlock]of [['sarh','sarh','sarhFrame','ph4Unlock'],['anan','anan','ananFrame','ph4Unlock']]){
  await test('81-'+route+'-edit-issued-invoice-and-linked-voucher','UI edit/save; invoice loaded via production API',async()=>{
   const before=await page.evaluate(async c=>(await DAYWALKER.data.invoices(c).all())[0],c);assert.ok(before);await click('[data-sb="'+route+'"]');const f=page.frames().find(x=>x.name()===name);await f.evaluate(no=>loadInvoice(no),String(before.invoiceNo));await action(f,'#'+unlock);
   const q=f.locator('input[data-prop="q"]:visible').first(),old=Number(await q.inputValue());await q.fill(String(old+1));await q.press('Tab');report.actions.push({type:'fill',frame:name,selector:'input[data-prop="q"]:visible:first',value:String(old+1)});await action(f,'#saveInvoice');
   await waitCondition(page,async({c,no,q})=>(await DAYWALKER.data.invoices(c).all()).find(x=>String(x.invoiceNo)===no)?.rows[0].q===q,{c,no:String(before.invoiceNo),q:old+1},{timeout:15000});
   const after=await page.evaluate(async({c,no})=>(await DAYWALKER.data.invoices(c).all()).find(x=>String(x.invoiceNo)===no),{c,no:String(before.invoiceNo)});assert.equal(after.invoiceNo,before.invoiceNo);assert.equal(after.date,before.date);const net=after.rows.reduce((s,r)=>s+Number(r.q)*Number(r.p),0);assert.ok(Math.abs(net-after.subtotal)<.051);assert.ok(Math.abs(after.total-(net*1.15))<.051);
   await waitCondition(page,async({c,no,total})=>{const b=await DAYWALKER_PRO.collectBackup();return b.vouchers[c].some(v=>String(v._daywalkerLink?.invoiceNo)===no&&Math.abs(Number(v.amountNum)-total)<.01);},{c,no:String(before.invoiceNo),total:after.total});return {invoiceNo:after.invoiceNo,beforeTotal:before.total,afterTotal:after.total,linkedVoucherUpdated:true};
  });
  await test('82-'+route+'-new-invoice-add-lines','UI new invoice and editor controls',async()=>{
   await click('[data-sb="'+route+'"]');const f=page.frames().find(x=>x.name()===name);await action(f,'#newInvoice');await f.waitForFunction(()=>document.querySelectorAll('input[data-prop="d"]').length===1);const n=await f.locator('input[data-prop="d"]:visible').count();await action(f,'#addInvoiceLine');assert.equal(await f.locator('input[data-prop="d"]:visible').count(),n+1);await action(f,'#addFiveLines');assert.equal(await f.locator('input[data-prop="d"]:visible').count(),n+6);await action(f,'#compactRowsToggle');await action(f,'#compactRowsToggle');await action(f,'#itemsFocusToggle');await action(f,'#itemsFocusToggle');await action(f,'#newInvoice');return {initialRows:n,addedRows:6};
  });
 }
 for(const [c,i]of [['sarh',1],['anan',2]]){
  await test('83-'+c+'-manual-voucher-create','UI and real saved voucher',async()=>{
   await click('[data-sb="vo"]');const f=page.frames().find(x=>x.name()==='voFrame');await action(f,'#btn-'+c);await f.getByRole('button',{name:'سند جديد',exact:true}).click();report.actions.push({type:'click',frame:'voFrame',selector:'button:has-text("سند جديد")'});
   const no=String(900000+i);await input(f,'#masterVoucherNo',no);await input(f,'#masterDate','11/10/2026');await input(f,'#masterAmount','125.50');await input(f,'#masterReceivedFrom','QA MANUAL RECEIPT');await input(f,'#masterBeing','اختبار سند مستقل');await action(f,'#saveVoucherBtn');
   await waitCondition(page,async({c,no})=>(await DAYWALKER_PRO.collectBackup()).vouchers[c].some(v=>String(v.voucherNo)===no),{c,no},{timeout:15000});const v=await page.evaluate(async({c,no})=>(await DAYWALKER_PRO.collectBackup()).vouchers[c].find(v=>String(v.voucherNo)===no),{c,no});assert.equal(Number(v.amountNum),125.5);assert.equal(v.receivedFrom,'QA MANUAL RECEIPT');assert.ok(v.amountWords.includes('خمسون هللة'));return {company:c,no,amount:v.amountNum,words:v.amountWords};
  });
 }
 for(const c of ['sarh','anan'])await test('83b-'+c+'-receipt-payment-and-print','production receipt cloning and actual print document',async()=>{
  await click('[data-sb="vo"]');const f=page.frames().find(x=>x.name()==='voFrame');
  await f.waitForFunction(c=>typeof document.getElementById('helper-'+c)?.contentWindow?.createReceiptHTML==='function',c);
  for(const [kind,payment,x]of [['cash','نقدًا',c==='sarh'?339.27:342.27],['cheque','شيك رقم 12345',c==='sarh'?290.52:294.27],['transfer','تحويل بنكي',c==='sarh'?236.52:240.27]]){
   const result=await f.evaluate(({c,payment})=>{const w=document.getElementById('helper-'+c).contentWindow,data={voucherNo:'25001',dateValue:'12/10/2026',amountNum:'125.50',receivedFrom:'عميل مراجعة الطباعة',paymentInfo:payment,bankName:'بنك الاختبار',beingText:'سداد الفاتورة 24001',amountWords:window.top.DAYWALKER_FORMAT.words(125.5)};const receipt=w.createReceiptHTML(data),doc=new DOMParser().parseFromString(receipt,'text/html');return {mark:doc.querySelector('#paymentMark').textContent,x:parseFloat(doc.querySelector('#paymentMark').style.left),cheque:doc.querySelector('#chequeNo')?.textContent,bank:doc.querySelector('#bankName').textContent,html:buildSingleReceiptDoc(c,receipt)}},{c,payment});
   assert.equal(result.mark,'✓');assert.ok(Math.abs(result.x-x*4/3)<.01);assert.equal(result.bank,'بنك الاختبار');if(c==='anan')assert.equal(result.cheque,kind==='cheque'?'12345':'');
   const layout=await exportDocument(c+'-live-receipt-'+kind,result.html);assert.equal(layout.fields.filter(x=>x.overflow).length,0);
  }
 });
 for(const c of ['sarh','anan'])await test('83c-'+c+'-batch-print','production batch print HTML and saved invoice',async()=>{
  const no=await page.evaluate(async c=>(await DAYWALKER.data.invoices(c).all())[0].invoiceNo,c),f=page.frames().find(x=>x.name()===c+'Frame');
  const pack=await f.evaluate(no=>DAYWALKER_KH_PRINT.buildBatchHTML([String(no)]),no);assert.ok(pack.html);return exportDocument(c+'-batch-invoice',pack.html);
 });
 await test('84-designer-add-undo-redo-delete','UI with real preview DOM assertions',async()=>{
  await click('[data-sb="designer"]');await page.waitForFunction(()=>document.getElementById('dwDesignerFrame')?.contentDocument?.querySelector('#sheet,.sheet,.page,.receipt'));
  const count=()=>page.evaluate(()=>document.getElementById('dwDesignerFrame').contentDocument.querySelectorAll('[data-dw-custom-text]').length);const before=await count();await click('#dwdAddText');await page.waitForFunction(n=>document.getElementById('dwDesignerFrame').contentDocument.querySelectorAll('[data-dw-custom-text]').length===n,before+1);await click('#dwdUndo');assert.equal(await count(),before);await click('#dwdRedo');assert.equal(await count(),before+1);await click('#dwdUndo');assert.equal(await count(),before);await click('#dwdClose');
 });
 await test('85-no-unhandled-editor-errors','renderer assertions',async()=>{assert.deepEqual(report.errors,[]);write('editor-errors.json',report.errors);});
};

