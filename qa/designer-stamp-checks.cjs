'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async({page,test,click,exportDocument})=>{
 const fixture=path.resolve('node_modules/electron/dist/resources/app/daywalker.png');
 const expected='data:image/png;base64,'+fs.readFileSync(fixture).toString('base64');
 for(const c of ['sarh','anan'])await test('designer-'+c+'-replace-voucher-stamp','real file picker, saved designer template and all payment variants',async()=>{
  await page.evaluate(c=>DAYWALKER_INVOICE_DESIGNER.open('vo_'+c),c);
  await page.waitForFunction(()=>document.getElementById('dwDesignerFrame')?.contentDocument?.querySelector('.dynamic-stamp'));
  await page.locator('#dwdStampFile').setInputFiles(fixture);
  await page.waitForFunction(src=>document.getElementById('dwDesignerFrame').contentDocument.querySelector('.dynamic-stamp')?.src===src,expected);
  await click('#dwdSave');
  await page.waitForFunction(({c,src})=>DAYWALKER_INVOICE_DESIGNER.getDefault('vo_'+c).stampImage?.src===src,{c,src:expected});
  await page.evaluate(()=>DAYWALKER_INVOICE_DESIGNER.flush());
  await click('#dwdClose');await click('[data-sb="vo"]');
  const result=await page.evaluate(({c,src})=>{
   DAYWALKER_INVOICE_DESIGNER.apply('vo_'+c);
   const w=document.getElementById('voFrame').contentDocument.getElementById('helper-'+c).contentWindow;
   return ['نقدًا','شيك 12345','تحويل بنكي'].map(paymentInfo=>{
    const html=w.createReceiptHTML({voucherNo:'STAMP-CHANGE-QA',dateValue:'12/10/2026',amountNum:'115',receivedFrom:'عميل اختبار',paymentInfo,stampOffset:{x:6,y:2,r:1.2}}),d=new DOMParser().parseFromString(html,'text/html'),im=d.querySelector('.dynamic-stamp');
    const native=w.__dwDesignerBaseCreateReceiptHTML;const direct=native?new DOMParser().parseFromString(native.call(w,{voucherNo:'DIRECT-QA',paymentInfo,stampOffset:{x:6,y:2,r:1.2}}),'text/html').querySelector('.dynamic-stamp').src===src:true;return {paymentInfo,direct,correct:im.src===src,count:d.querySelectorAll('.dynamic-stamp').length,width:im.style.width,transform:im.style.transform};
   });
  },{c,src:expected});
  for(const x of result){assert.equal(x.correct,true);assert.equal(x.direct,true);assert.equal(x.count,1);assert.equal(x.width,'162px');assert.match(x.transform,/1\.2deg/)}
  if(c==='sarh')assert.equal(await page.evaluate(()=>!!DAYWALKER_INVOICE_DESIGNER.getDefault('vo_anan').stampImage),false,'Other company is unchanged');
  return result;
 });
 await test('designer-stamp-persistence-and-default','reload renderer, recover saved stamps and restore defaults through designer UI',async()=>{
  await page.reload();await page.waitForFunction(()=>window.DAYWALKER_INVOICE_DESIGNER&&window.DAYWALKER_DOCUMENT_TEMPLATES);
  await page.evaluate(()=>DAYWALKER_INVOICE_DESIGNER.storeReady);
  for(const c of ['sarh','anan']){
   assert.equal(await page.evaluate(c=>DAYWALKER_INVOICE_DESIGNER.getDefault('vo_'+c).stampImage?.src,c),expected);
   await page.evaluate(c=>DAYWALKER_INVOICE_DESIGNER.open('vo_'+c),c);
   await page.waitForFunction(()=>document.getElementById('dwDesignerFrame')?.contentDocument?.querySelector('.dynamic-stamp'));
   await click('#dwdResetStamp');await click('#dwdSave');
   await page.waitForFunction(c=>!DAYWALKER_INVOICE_DESIGNER.getDefault('vo_'+c).stampImage,c);
   const same=await page.evaluate(c=>document.getElementById('dwDesignerFrame').contentDocument.querySelector('.dynamic-stamp').src===DAYWALKER_DOCUMENT_TEMPLATES.stampSource(c),c);assert.equal(same,true);
   await click('#dwdClose');
  }
  return {persistedCompanies:2,defaultsRestored:2};
 });
};
