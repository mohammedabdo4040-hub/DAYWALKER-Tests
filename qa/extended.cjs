'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function({page,test,click,fill,write,out,report}){
 const companies=['binkhamash','dorar','hail'];
 const money=n=>Math.round((Number(n)+Number.EPSILON)*100)/100;
 async function input(f,s,v){await f.locator(s).fill(String(v));await f.locator(s).press('Tab');report.actions.push({type:'fill',frame:f.name(),selector:s,value:String(v)});}
 async function action(f,s){await f.locator(s).click();report.actions.push({type:'click',frame:f.name(),selector:s});}
 async function saved(c,no){return page.evaluate(async({c,no})=>(await DAYWALKER.data.invoices(c).all()).find(r=>String(r.invoiceNo)===String(no)),{c,no});}
 async function linked(c,inv){await page.waitForFunction(async({c,no,total})=>(await DAYWALKER_PRO.collectBackup()).vouchers[c].some(v=>String(v._daywalkerLink?.invoiceNo)===String(no)&&Math.abs(Number(v.amountNum)-total)<.01),{c,no:inv.invoiceNo,total:inv.total});}
 async function load(c,route,name){await click('[data-sb="'+route+'"]');const f=page.frames().find(x=>x.name()===name);const inv=await page.evaluate(async c=>(await DAYWALKER.data.invoices(c).all())[0],c);assert.ok(inv);await f.evaluate(no=>loadInvoice(String(no)),inv.invoiceNo);return {f,inv};}
 await test('90-hail-edit-issued-invoice-linked-voucher','UI quantity/save and persisted invoice/voucher',async()=>{
  const {f,inv}=await load('hail','hail','inv');const selector='[data-item-row="0"] input[aria-label="الكمية"]',old=Number(await f.locator(selector).inputValue());await input(f,selector,old+1);await action(f,'#hhV260Save');
  await page.waitForFunction(async({no,q})=>(await DAYWALKER.data.invoices('hail').all()).find(x=>String(x.invoiceNo)===String(no))?.rows[0].q===q,{no:inv.invoiceNo,q:old+1});
  const x=await saved('hail',inv.invoiceNo),net=money(x.rows.reduce((a,r)=>a+Number(r.q)*Number(r.p),0));assert.equal(x.subtotal,net);assert.equal(x.total,money(net+money(net*.15)));assert.equal(x.invoiceNo,inv.invoiceNo);assert.equal(x.date,inv.date);await linked('hail',x);return {invoiceNo:x.invoiceNo,before:inv.total,after:x.total,linked:true};
 });
 for(const [c,route,name,discount,save,unlock]of [['binkhamash','kh','khFrame','#qDiscount','#saveInvoice','#ph4Unlock'],['dorar','du','duFrame','#qDiscount','#saveInvoice','#du5Unlock'],['hail','hail','inv','#fDiscount','#hhV260Save',null]]){
  await test('91-'+c+'-fractional-discount-save','UI fractional discount and independently calculated totals',async()=>{
   const {f,inv}=await load(c,route,name);if(unlock)await action(f,unlock);await input(f,discount,'12.35');await action(f,save);
   await page.waitForFunction(async({c,no})=>{const x=(await DAYWALKER.data.invoices(c).all()).find(x=>String(x.invoiceNo)===String(no));return Number(x?.discount??x?.disc)===12.35;},{c,no:inv.invoiceNo});
   const x=await saved(c,inv.invoiceNo),subtotal=money(x.rows.reduce((a,r)=>a+Number(r.q)*Number(r.p),0)),taxable=money(subtotal-12.35),vat=money(taxable*.15);assert.equal(x.subtotal,subtotal);assert.equal(x.vat,vat);assert.equal(x.total,money(taxable+vat));await linked(c,x);return {invoiceNo:x.invoiceNo,subtotal,discount:12.35,taxable,vat,total:x.total};
  });
  await test('92-'+c+'-invalid-discounts-rejected','UI negative and excessive discounts preserve saved invoice',async()=>{
   const {f,inv}=await load(c,route,name);if(unlock)await action(f,unlock);let results=[];
   for(const value of [-1,money(inv.subtotal+1)]){const dialogs=report.dialogs.length;await input(f,discount,value);await action(f,save);await page.waitForFunction(()=>!window.__dwSavingCompanies?.size);await page.waitForTimeout(150);assert.deepEqual(await saved(c,inv.invoiceNo),inv);results.push({value,unchanged:true,messages:report.dialogs.slice(dialogs).map(x=>x.message)});}
   await f.evaluate(no=>loadInvoice(String(no)),inv.invoiceNo);return results;
  });
 }
 await test('93-hail-new-add-delete-lines','UI Hail new invoice and row commands',async()=>{
  await click('[data-sb="hail"]');const f=page.frames().find(x=>x.name()==='inv');await action(f,'#hhV260New');const n=await f.locator('[data-item-row]').count();await action(f,'#hhV260Add1');await action(f,'#hhV260Add5');assert.equal(await f.locator('[data-item-row]').count(),n+6);await action(f,'[data-item-row="0"] .ed-del');assert.equal(await f.locator('[data-item-row]').count(),n+5);await action(f,'[data-item-row="0"] .ed-add');assert.equal(await f.locator('[data-item-row]').count(),n+6);await action(f,'#hhV260New');return {initial:n,addDeleteInsert:true};
 });
 for(const [kind,collect,method,button]of [['products','collectProducts','importProducts','#dwProductsImport'],['customers','collectCustomers','importCustomers','#dwCustomersImport'],['archive','collectArchive','importArchive','#dwArchiveImport']]){
  await test('94-'+kind+'-duplicate-import','UI JSON import twice; no duplicated business identities',async()=>{
   await click('[data-sb="backup"]');const before=await page.evaluate(m=>DAYWALKER_PORTABLE_DATA[m](),collect),file=path.resolve('qa-duplicate-'+kind+'.json');fs.writeFileSync(file,JSON.stringify(before));
   for(let i=0;i<2;i++){await page.evaluate(()=>{document.getElementById('dwPortableStatus').textContent='';});const pending=page.waitForEvent('filechooser');await click(button);await(await pending).setFiles(file);report.actions.push({type:'file-input',selector:button,file:path.basename(file)});await page.waitForFunction(()=>document.getElementById('dwPortableStatus').textContent.length>0,null,{timeout:60000});assert.ok(!(await page.locator('#dwPortableStatus').getAttribute('class')).includes('bad'),await page.locator('#dwPortableStatus').innerText());}
   const after=await page.evaluate(m=>DAYWALKER_PORTABLE_DATA[m](),collect);
   if(kind==='products'){assert.equal(after.products.length,before.products.length);assert.deepEqual(after.products.map(x=>x.globalProductId).sort(),before.products.map(x=>x.globalProductId).sort());}
   else for(const c of companies){assert.equal(after.companies[c].length,before.companies[c].length);const key=kind==='archive'?'invoiceNo':'id';assert.deepEqual(after.companies[c].map(x=>String(x[key])).sort(),before.companies[c].map(x=>String(x[key])).sort());}
   if(kind==='archive'){assert.deepEqual(after.companies,before.companies);assert.deepEqual(after.linkedVouchers,before.linkedVouchers);assert.deepEqual(after.groups,before.groups);}
   return {twice:true,status:await page.locator('#dwPortableStatus').innerText(),counts:kind==='products'?after.products.length:Object.fromEntries(companies.map(c=>[c,after.companies[c].length]))};
  });
  await test('95-'+kind+'-unsafe-import-keys-rejected','production import validation and unchanged counts',async()=>{
   const r=await page.evaluate(async({collect,method})=>{const x=await DAYWALKER_PORTABLE_DATA[collect](),before=JSON.stringify(x);Object.defineProperty(x,'__proto__',{enumerable:true,value:{polluted:true}});let error;try{await DAYWALKER_PORTABLE_DATA[method](x)}catch(e){error=e.message}const after=await DAYWALKER_PORTABLE_DATA[collect]();delete after.exportedAt;const old=JSON.parse(before);delete old.exportedAt;return {error,unchanged:JSON.stringify(after)===JSON.stringify(old),polluted:({}).polluted||false};},{collect,method});assert.ok(r.error);assert.equal(r.unchanged,true);assert.equal(r.polluted,false);return r;
  });
 }
 await test('96-quarter-2027-2028-fixed-anchor','production quarter derivation and protected future configuration',async()=>{
  const rows=await page.evaluate(async()=>{const out=[];for(const c of ['binkhamash','dorar','hail']){const before=await DAYWALKER.data.settings(c).get('quarterlyNumberingV1'),base=await DAYWALKER_QUARTERS.plan(c,'2026-07-01'),plans=[];for(const date of ['2026-10-01','2027-01-01','2027-04-01','2027-10-01','2028-01-01'])plans.push(await DAYWALKER_QUARTERS.plan(c,date));let error;try{await DAYWALKER_QUARTERS.configure(c,'2027-01-01',17,900000)}catch(e){error=e.message}out.push({c,base,plans,error,storedUnchanged:JSON.stringify(before)===JSON.stringify(await DAYWALKER.data.settings(c).get('quarterlyNumberingV1'))});}return out;});
  for(const row of rows){assert.ok(row.error);assert.equal(row.storedUnchanged,true);const capacity=row.base.ranges[0].end-row.base.ranges[0].start+1;for(const p of row.plans){const [year,q]=p.id.split('-Q').map(Number),offset=(year-2026)*4+q-3;assert.equal(p.sourceQuarter,'2026-Q3');assert.equal(p.automatic,true);assert.equal(p.expected,row.base.expected);assert.equal(p.ranges[0].start,row.base.ranges[0].start+offset*capacity);assert.equal(p.ranges[0].end,p.ranges[0].start+capacity-1);}}
  write('future-quarter-derivation.json',rows);return rows.map(r=>({company:r.c,anchor:r.base.id,futurePlans:r.plans.map(p=>({id:p.id,ranges:p.ranges})),storedUnchanged:r.storedUnchanged}));
 });
 await test('97-extended-integrity-diagnostics','production diagnostics after edits and repeated imports',async()=>{const x=await page.evaluate(()=>DAYWALKER_PRO.diagnostics());write('extended-diagnostics.json',x);assert.deepEqual(x.issues,[]);assert.deepEqual(report.errors,[]);return x;});
};
