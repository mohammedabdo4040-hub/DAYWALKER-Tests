'use strict';
const {waitCondition}=require('./wait-condition.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
module.exports=async function(ctx){
 const {page,app,test,click,fill,select,write,out,report}=ctx;
 const root=path.resolve('node_modules/electron/dist');
 async function route(id){await page.keyboard.press('Escape');await click('[data-sb="'+id+'"]');}
 async function backup(){return page.evaluate(()=>DAYWALKER_PRO.collectBackup());}
 function business(b){const companies=JSON.parse(JSON.stringify(b.companies)),vouchers=JSON.parse(JSON.stringify(b.vouchers));for(const c of Object.keys(companies)){for(const store of ['invoices','customers','products','settings'])companies[c][store].sort((a,b)=>String(a.invoiceNo??a.id??a.key).localeCompare(String(b.invoiceNo??b.id??b.key)));for(const setting of companies[c].settings){if(String(setting.key).startsWith('dwSmartLedger')&&setting.value){delete setting.value.revision;delete setting.value.updatedAt;}}vouchers[c].sort((a,b)=>String(a._dwVoucherId??a.voucherNo).localeCompare(String(b._dwVoucherId??b.voucherNo)));}return {companies,vouchers,profiles:b.pro.profiles,productMaster:b.pro.productMaster};}
 async function fileInput(button,input,file){const promise=page.waitForEvent('filechooser',{timeout:6000});await click(button);const chooser=await promise;await chooser.setFiles(file);report.actions.push({type:'file-input',selector:input,file:path.basename(file)});}
 async function findFiles(ext,base=root){let a=[];for(const e of fs.readdirSync(base,{withFileTypes:true})){if(['locales','resources','Profile'].includes(e.name))continue;const p=path.join(base,e.name);if(e.isDirectory())a.push(...await findFiles(ext,p));else if(p.toLowerCase().endsWith(ext))a.push(p);}return a;}
 async function exported(button,extension='.json'){
  const before=new Set(await findFiles(extension));await click(button);
  for(let i=0;i<80;i++){const now=(await findFiles(extension)).filter(p=>!before.has(p));if(now.length)return now;await page.waitForTimeout(150);}throw Error('No exported '+extension+' file for '+button);
 }
 let original,backupPath;
 await test('40-full-backup-export','UI with actual file and independent JSON validation',async()=>{
   await route('backup');original=await backup();const files=await exported('#dwpBackupAll');backupPath=files.find(f=>path.basename(f).startsWith('daywalker-pro-backup'));assert.ok(backupPath,JSON.stringify(files));
   const json=JSON.parse(fs.readFileSync(backupPath,'utf8'));assert.equal(json.schema,'DAYWALKER-FULL-BACKUP');assert.deepEqual(business(json),business(original));fs.copyFileSync(backupPath,path.join(out,'verified-full-backup.json'));return {bytes:fs.statSync(backupPath).size,invoices:Object.values(json.companies).reduce((n,c)=>n+c.invoices.length,0)};
 },{fatal:true});
 await test('41-malformed-backup-rejected-without-data-loss','UI file chooser and integrity check',async()=>{
   const before=business(await backup()),file=path.resolve('malformed-backup.json');fs.writeFileSync(file,'{"broken":');
   await fileInput('#dwpRestoreBtn','#dwpRestoreFile',file);await page.waitForTimeout(500);assert.deepEqual(business(await backup()),before);return {unchanged:true};
 });
 await test('42-missing-schema-backup-rejected','UI file chooser',async()=>{
   const before=business(await backup()),file=path.resolve('wrong-schema.json');fs.writeFileSync(file,JSON.stringify({schema:'NOT-DAYWALKER',companies:{}}));
   await fileInput('#dwpRestoreBtn','#dwpRestoreFile',file);await page.waitForTimeout(500);assert.deepEqual(business(await backup()),before);
 });
 await test('43-archive-search-select-export','UI and CSV output',async()=>{
   await route('archive');await click('#dwpArcInvoices');await click('#dwpArcClearFilters');await select('#dwpArcCompany','binkhamash');await click('#dwpArcRefresh');
   await page.waitForFunction(()=>document.querySelectorAll('#dwpArcList [data-arc-key]').length>0);
   await fill('#dwpArcSearch','SESSION CUSTOMER');await click('#dwpArcSelectAll');
   const checked=await page.locator('#dwpArcList input[data-arc-key]:checked').count();assert.ok(checked>0);
   const files=await exported('#dwpArcExport','.csv');const csv=fs.readFileSync(files[0],'utf8');assert.ok(csv.includes('SESSION CUSTOMER'));fs.copyFileSync(files[0],path.join(out,'archive-export.csv'));
   await click('#dwpArcClearSelection');assert.equal(await page.locator('#dwpArcList input[data-arc-key]:checked').count(),0);await click('#dwpArcClearFilters');return {selected:checked,csvBytes:Buffer.byteLength(csv)};
 });
 await test('44-archive-invoice-delete-and-recycle-restore','UI with invoice and linked voucher assertions',async()=>{
   await route('archive');await click('#dwpArcInvoices');await click('#dwpArcClearFilters');await select('#dwpArcCompany','binkhamash');await click('#dwpArcRefresh');
   await page.waitForFunction(()=>document.querySelectorAll('#dwpArcList [data-arc-key]').length>0);const before=await backup();
   const row=page.locator('#dwpArcList input[data-arc-key]').first();await row.check();const no=await row.getAttribute('data-arc-key');report.actions.push({type:'check',selector:'#dwpArcList input[data-arc-key]',invoice:no});
   await click('#dwpArcDelete');await waitCondition(page,async n=>(await DAYWALKER.data.invoices('binkhamash').all()).length===n-1,before.companies.binkhamash.invoices.length);
   await waitCondition(page,async n=>(await DAYWALKER_PRO.collectBackup()).vouchers.binkhamash.length===n-1,before.vouchers.binkhamash.length,{timeout:15000});
   const deleted=await backup();assert.equal(deleted.vouchers.binkhamash.length,before.vouchers.binkhamash.length-1,'Linked voucher deleted');
   await route('recycle');await click('[data-rb][data-act="restore"]');await waitCondition(page,async n=>(await DAYWALKER.data.invoices('binkhamash').all()).length===n,before.companies.binkhamash.invoices.length);
   await waitCondition(page,async n=>(await DAYWALKER_PRO.collectBackup()).vouchers.binkhamash.length===n,before.vouchers.binkhamash.length,{timeout:15000});
   const after=await backup();assert.deepEqual(after.companies.binkhamash.invoices.sort((a,b)=>String(a.invoiceNo).localeCompare(String(b.invoiceNo))),before.companies.binkhamash.invoices.sort((a,b)=>String(a.invoiceNo).localeCompare(String(b.invoiceNo))));assert.equal(after.vouchers.binkhamash.length,before.vouchers.binkhamash.length);await click('#dwRbClose');return {invoice:no,restored:true};
 });
 await test('45-full-clear-and-restore-round-trip','UI destructive operations limited to synthetic QA directory',async()=>{
   assert.ok(backupPath&&original,'Verified backup is required');await route('backup');
   const beforeWrongPhrase=business(await backup());await click('#dwpClearAll');await fill('#dwInputValue','NOT DELETE');await click('#dwInputDialog button[value="ok"]');assert.deepEqual(business(await backup()),beforeWrongPhrase,'Wrong confirmation phrase does not clear data');
   await click('#dwpClearAll');await fill('#dwInputValue','DELETE');await click('#dwInputDialog button[value="ok"]');
   await page.waitForFunction(()=>!document.getElementById('dwpClearAll').disabled,null,{timeout:30000});
   await waitCondition(page,async()=>{const b=await DAYWALKER_PRO.collectBackup();for(const c of ['binkhamash','dorar','hail'])if(b.companies[c].invoices.length||b.vouchers[c].length)return false;return true;},null,{timeout:30000});
   const cleared=await backup();for(const c of Object.keys(cleared.companies)){assert.equal(cleared.companies[c].invoices.length,0);assert.equal(cleared.vouchers[c].length,0);}
   await fileInput('#dwpRestoreBtn','#dwpRestoreFile',backupPath);
   await waitCondition(page,async counts=>{const b=await DAYWALKER_PRO.collectBackup();for(const c of Object.keys(counts))if(b.companies[c].invoices.length!==counts[c].invoices||b.vouchers[c].length!==counts[c].vouchers)return false;return true;},Object.fromEntries(Object.entries(original.companies).map(([c,v])=>[c,{invoices:v.invoices.length,vouchers:original.vouchers[c].length}])),{timeout:45000});
   const restored=await backup();assert.deepEqual(business(restored),business(original));return {roundTripIdentical:true};
 },{fatal:true});
 for(const [button,schema]of [['#dwProductsExport','DAYWALKER-PRODUCTS'],['#dwCustomersExport','DAYWALKER-CUSTOMERS'],['#dwArchiveExport','DAYWALKER-INVOICE-ARCHIVE'],['#dwSmartExport2','DAYWALKER-SMART-SETTINGS']]){
  await test('export-'+button.slice(1),'UI portable JSON export',async()=>{await route('backup');const files=await exported(button);const obj=JSON.parse(fs.readFileSync(files[0],'utf8'));assert.equal(obj.schema,schema);fs.copyFileSync(files[0],path.join(out,path.basename(files[0])));return {schema,bytes:fs.statSync(files[0]).size};});
 }
 await test('46-data-diagnostics','production independent data/link validation',async()=>{const r=await page.evaluate(()=>DAYWALKER_PRO.diagnostics());write('data-diagnostics.json',r);assert.deepEqual(r.issues,[],'No data integrity findings');return r;});
 await test('47-workspace-settings-save-and-reset','UI',async()=>{
   await route('dash');await click('#dwDesktopSettingsMenu summary');await click('#dwScSettingsBtn');await select('#dwSetDensity','compact');await select('#dwSetDefaultCompany','dorar');await click('#dwScSettingsSave');
   const prefs=await page.evaluate(()=>DAYWALKER_WORKSPACE.get());assert.equal(prefs.density,'compact');assert.equal(prefs.defaultCompany,'dorar');
   await click('#dwDesktopSettingsMenu summary');await click('#dwScSettingsBtn');await click('#dwScSettingsReset');await click('#dwScSettingsClose');assert.equal((await page.evaluate(()=>DAYWALKER_WORKSPACE.get())).density,'normal');
 });
 let readonly;
 await test('48-user-create-and-activate-readonly','UI',async()=>{
   await route('dash');await click('#dwDesktopWorkspaceUsers');await fill('#dwUserPin','8246');await fill('#dwUserPinAgain','8246');await click('#dwScProfileSave');
   await page.waitForFunction(()=>!!DAYWALKER_USERS.active().security.pinHash);
   await click('#dwScProfileNew');await fill('#dwScUserName','WINDOWS QA READ ONLY');await select('#dwScUserRole','readonly');await fill('#dwUserPin','6428');await fill('#dwUserPinAgain','6428');await click('#dwScProfileSave');
   readonly=await page.evaluate(()=>DAYWALKER_USERS.list().find(x=>x.name==='WINDOWS QA READ ONLY'));assert.ok(readonly?.id);
   await click('#dwScProfileActivate');await page.waitForFunction(()=>DAYWALKER_USERS.active().role==='readonly');return {id:readonly.id,role:readonly.role};
 });
 try{
  await test('49-readonly-mutations-denied','production authorization gates',async()=>{
   assert.equal(await page.evaluate(()=>DAYWALKER_USERS.active().role),'readonly');
   const results=await page.evaluate(async()=>{
    const jobs={productWrite:()=>DAYWALKER.data.products('binkhamash').put({id:'unauthorized',name:'Should not exist',price:1,unit:'حبة'}),quarterEdit:()=>DAYWALKER_QUARTERS.configure('binkhamash','2026-07-01',2000,20000),userEdit:()=>DAYWALKER_USERS.update('owner',{name:'Should not change'}),customerWrite:()=>DAYWALKER_SHARED_CUSTOMERS.upsert({name:'Should not exist',vat:'310000000000093',address:'Denied'},['binkhamash'])};
    let result={};for(const [name,fn]of Object.entries(jobs)){try{await fn();result[name]={denied:false};}catch(e){result[name]={denied:true,message:e.message};}}return result;
   });assert.ok(Object.values(results).every(x=>x.denied),JSON.stringify(results));return results;
  });
 }finally{
  await test('50-return-to-owner-requires-correct-pin','UI authentication',async()=>{
   if(await page.evaluate(()=>DAYWALKER_USERS.active().role)==='owner')return {alreadyOwner:true};
   await route('dash');await click('#dwDesktopWorkspaceUsers');await click('[data-profile="owner"]');await click('#dwScProfileActivate');await fill('#dwInputValue','0000');await click('#dwInputDialog button[value="ok"]');await page.waitForTimeout(300);assert.equal(await page.evaluate(()=>DAYWALKER_USERS.active().role),'readonly');
   await click('#dwScProfileActivate');await fill('#dwInputValue','8246');await click('#dwInputDialog button[value="ok"]');await page.waitForFunction(()=>DAYWALKER_USERS.active().role==='owner');return {wrongPinDenied:true,correctPinAccepted:true};
  },{fatal:true});
 }
 await test('51-delete-test-user-keeps-invoices','UI',async()=>{
   if(!readonly)throw Error('Missing readonly fixture');const before=business(await backup());await route('dash');await click('#dwDesktopWorkspaceUsers');await click('[data-profile="'+readonly.id+'"]');await click('#dwScProfileDelete');assert.equal(await page.evaluate(id=>DAYWALKER_USERS.list().some(x=>x.id===id),readonly.id),false);await click('#dwScUserClose');assert.deepEqual(business(await backup()),before);
 });
};
