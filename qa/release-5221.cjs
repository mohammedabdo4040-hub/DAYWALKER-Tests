'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),vm=require('vm');
const root=path.resolve('node_modules/electron/dist/resources/app'),hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const expected={'main.cjs':'988479a1eee6ae37bc9ffcb4cc652c1a0dcb74795f3cc07d27f892754313396d','index.html':'3c879d26bd31560bc97d7268d316c7a98e5446942dd61dc082f00fe72ba2f74b','print-service.cjs':'4b8efc51238a693b44d6cedfe6bf6882fc657a4ad0db590b0c7e7ddbe3d65754','print-dialog-service.cjs':'71bf49021a35987fed536dc778c60dfcfc256b03b297bfcf06eb3eb5d24b691d','print-dialog.js':'9f5222138fc81a0e20ec58d9f0d0843ee9312bc739945bd914163b623aced940','print-dialog.html':'86eb368c36a47e3b91633d734d89e88d4e96d3d5828c310cc47a543a9aa35e7f','package.json':'5dbda04233ebbeb4c51f29f47d5bc5e2dc5125c42085ced756759cfd8e8bdd70'};
const old={},changed={};for(const [n,h]of Object.entries(expected)){const b=fs.readFileSync(path.join(root,n));if(hash(b)!==h)throw Error('Unverified 5.22.0 baseline: '+n);old[n]=b.toString();changed[n]=old[n];}
function replace(n,a,b){if(!changed[n].includes(a))throw Error('Missing anchor '+n+': '+a.slice(0,70));changed[n]=changed[n].replace(a,b);}
replace('main.cjs',"let win,storage,helpWindow,portable,setupError;","const {CustomerFolders}=require('./print-archive.cjs');\nconst customerFolders=new CustomerFolders(path.dirname(app.getPath('exe')));\nlet win,storage,helpWindow,portable,setupError;");
replace('main.cjs',"bind('upgrade',(...a)=>storage.upgrade(...a));bind('request',(...a)=>storage.request(...a));bind('finish',(...a)=>storage.finish(...a));","const request=(...a)=>{const result=storage.request(...a);customerFolders.observe(...a);return result;};\n bind('upgrade',(...a)=>storage.upgrade(...a));bind('request',request);bind('finish',(token,abort=false)=>{try{const result=storage.finish(token,abort);customerFolders.finish(token,abort).catch(e=>console.warn('[Prints customer folder]',e.message));return result;}catch(e){customerFolders.finish(token,true);throw e;}});");
replace('main.cjs','result:storage.request(token,x.store,x.op,x.args,x.index)','result:request(token,x.store,x.op,x.args,x.index)');
replace('main.cjs',"if(details.isMainFrame&&!details.isSameDocument)storage.reset()","if(details.isMainFrame&&!details.isSameDocument){storage.reset();customerFolders.reset()}");
replace('print-service.cjs',"const {printDirectory,safeName,uniquePath,quarter}=require('./file-paths.cjs');","const {quarter}=require('./file-paths.cjs');\nconst {writePDF,customerName}=require('./print-archive.cjs');");
replace('print-service.cjs',"quarter(x.date)!==quarter(r.date)","quarter(x.date)!==quarter(r.date)||customerName(x.customer)!==customerName(r.customer)");
const a=changed['print-service.cjs'].indexOf('const dir=printDirectory(program,r.kind,r.company,r.date);'),b=changed['print-service.cjs'].indexOf('files.push(target)',a);
if(a<0||b<a)throw Error('QA archive anchor');changed['print-service.cjs']=changed['print-service.cjs'].slice(0,a)+"const target=writePDF(program,job.records,pdf,printedAt);"+changed['print-service.cjs'].slice(b);
replace('print-service.cjs',"const temporary=path.join(dataDir,'PrintJobs'","const printedAt=new Date();\n  const temporary=path.join(dataDir,'PrintJobs'");
const html='index.html';
replace(html,"customer:clean(x.customerName||x.custName||x.receivedFrom||x.customer||x.clientName)||'بدون عميل'","customer:String(x.customerName||x.custName||x.receivedFrom||x.customer||x.clientName||'بدون عميل').trim()");
replace(html,"printDocument({jobs,records:printedRecords,title:","printDocument({jobs,pages:pageRecords(d),records:printedRecords,title:");
replace(html,"const key=record.company+'|'+record.kind+'|'+date.slice(0,4)","const key=JSON.stringify([record.customer,record.company,record.kind])+'|'+date.slice(0,4)");
replace(html,'  function partition(d){',`  function pageRecords(d){
    const sections=Array.from(d.body.children).filter(e=>e.matches('section')&&e.querySelector('iframe'));
    const roots=sections.length?sections.map(s=>s.querySelector('iframe').contentDocument?.querySelector('[data-dw-print-record]')):Array.from(d.querySelectorAll('[data-dw-print-record]')).filter(e=>!e.parentElement?.closest('[data-dw-print-record]'));
    return roots.map(el=>{if(!el)throw Error('بيانات عميل الصفحة غير مكتملة');return JSON.parse(decodeURIComponent(el.dataset.dwPrintRecord));});
  }
  function partition(d){`);
replace('print-dialog.js',"'حفظ PDF…'","'حفظ في مجلد العميل'");
replace('print-dialog.js',"s.count+' مستند • ملف واحد بنفس ترتيب المجموعات'","s.count+' مستند • حفظ حسب العميل ويوم الطباعة'");
replace('print-dialog.html','حفظ PDF واحد','حفظ PDF تلقائي حسب العميل');
replace('print-dialog.html','حفظ PDF…','حفظ في مجلد العميل');
replace('print-dialog.html','ترتيب مجموعات التوليد محفوظ','الحفظ التلقائي: Prints ← اسم العميل ← تاريخ الطباعة بتوقيت السعودية. الفواتير والسندات في مجلد اليوم نفسه. عند تعدد العملاء يُحفظ ملف مستقل لكل عميل. ترتيب مجموعات التوليد محفوظ');
changed['print-dialog-service.cjs']=fs.readFileSync('qa/print-folders/print-dialog-service.cjs','utf8');
changed['print-archive.cjs']=fs.readFileSync('qa/print-folders/print-archive.cjs','utf8');
const unchanged={};for(const id of ['daywalker-pro','dw-smart-worker-source','dw-smart-worker-client-r1','dw-smart-range-popup-r51-js']){const re=new RegExp('<script[^>]*id="'+id+'"[^>]*>([\\s\\S]*?)</script>');const before=old[html].match(re)[1],after=changed[html].match(re)[1];if(before!==after)throw Error('Protected generator/quarter changed: '+id);unchanged[id]=hash(before);}
// Change package/display release metadata only, without touching protected scripts.
changed['package.json']=changed['package.json'].replace('5.22.0','5.22.1');
changed[html]=changed[html].replace("DAYWALKER_PRINT_RUNTIME = {version:'5.22.0'","DAYWALKER_PRINT_RUNTIME = {version:'5.22.1'").replace(/DAYWALKER 5\.22\.0/g,'DAYWALKER 5.22.1');
for(const [n,s]of Object.entries(changed)){if(/\.(?:cjs|js)$/.test(n))new vm.Script(s,{filename:n});fs.writeFileSync(path.join(root,n),s);}
const files={};for(const n of fs.readdirSync(root))if(fs.statSync(path.join(root,n)).isFile())files[n]=hash(fs.readFileSync(path.join(root,n)));
fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/release-identity.json',JSON.stringify({version:'5.22.1',files,unchanged},null,2));
console.log('5.22.1: customer / Riyadh print-day folders; no overwrite; generator and quarter rules preserved.');
