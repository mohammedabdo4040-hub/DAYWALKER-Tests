'use strict';
const assert=require('node:assert/strict');
module.exports=async({page,test,click,exportDocument})=>{
 for(const c of ['sarh','anan']){
  await test('stamp-'+c+'-invoice-safe-variation','original stamp positioning controller with the supplied stamp image',async()=>{
   await click('[data-sb="'+c+'"]');const f=page.frames().find(x=>x.name()===c+'Frame');
   const result=await f.evaluate(async()=>{const r=document.getElementById('sheet'),im=r.querySelector('#imgStamp');await im.decode();const points=[{x:0,y:0},{x:1,y:1},{x:.5,y:.5}].map(stampPos=>positionInvoiceStamp(r,{invoiceNo:'STAMP-QA',date:'2026-10-12',stampPos}));const b=r.querySelector('#bodyBlock');return {src:im.src.slice(0,26),natural:im.naturalWidth,points,bodyBottom:b.offsetTop+b.offsetHeight,parent:im.offsetParent.id,font:getComputedStyle(r).fontFamily}});
   assert.ok(result.natural>100);assert.ok(Math.abs(result.points[0].w-191.84)<.02,'Original Khammash invoice stamp width');assert.ok(Math.abs(result.points[0].h-103.60)<.02,'Original Khammash invoice stamp height');assert.equal(result.parent,'sheet');assert.match(result.font,/Arial/);assert.notEqual(result.points[0].x,result.points[1].x);for(const p of result.points){assert.ok(p.y>=result.bodyBottom+13);assert.ok(p.y+p.h<1065);assert.ok(p.x>=0&&p.x+p.w<794);}return result;
  });
  await test('stamp-'+c+'-receipt-repeatable-position','stored voucher offsets reused in cloned print documents',async()=>{
   await click('[data-sb="vo"]');const f=page.frames().find(x=>x.name()==='voFrame');const result=await f.evaluate(c=>{const w=document.getElementById('helper-'+c).contentWindow;const data={voucherNo:'25001',dateValue:'12/10/2026',amountNum:'125.50',receivedFrom:'عميل مراجعة الطباعة',amountWords:'مائة وخمسة وعشرون ريالًا وخمسون هللة',paymentInfo:'نقدًا',beingText:'سداد الفاتورة 24001',stampOffset:{x:6,y:2,r:1.2}};const make=o=>{const html=w.createReceiptHTML({...data,stampOffset:o});const d=new DOMParser().parseFromString(html,'text/html'),im=d.querySelector('.dynamic-stamp');return {transform:im.style.transform,src:im.src.slice(0,26),html}};return {a:make(data.stampOffset),b:make(data.stampOffset),other:make({x:-6,y:0,r:-1.2})}},c);
   assert.equal(result.a.transform,result.b.transform);assert.notEqual(result.a.transform,result.other.transform);assert.ok(result.a.src.startsWith('data:image/svg+xml'));return {first:result.a.transform,repeat:result.b.transform,other:result.other.transform};
  });
 }
};
