'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {safeName,uniquePath}=require('./file-paths.cjs');
const companies={binkhamash:'بن خماش',dorar:'درر مساغ',hail:'بيت هايل'},kinds={invoice:'فواتير',voucher:'سندات',statement:'كشف حساب',other:'مستندات'};
function customerName(value){return String(value||'').normalize('NFC').replace(/\s+/g,' ').trim()||'بدون عميل';}
function customerFolder(program,value){const name=customerName(value),safe=safeName(name).slice(0,90).replace(/[. ]+$/g,'');const suffix=safe!==name?'-'+crypto.createHash('sha256').update(name).digest('hex').slice(0,10):'';return path.join(program,'Prints',safe+suffix);}
function printDay(now=new Date()){const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Riyadh',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now);const p=Object.fromEntries(parts.map(x=>[x.type,x.value]));return p.year+'-'+p.month+'-'+p.day;}
function directory(program,customer,now){return path.join(customerFolder(program,customer),printDay(now));}
function filename(records,now){const company=[...new Set(records.map(r=>companies[r.company]||r.company))].join(' + '),kind=[...new Set(records.map(r=>kinds[r.kind]||kinds.other))].join(' + ');const nos=records.length===1?String(records[0].no):String(records[0].no)+' إلى '+String(records.at(-1).no);return safeName(company+' - '+kind+' - '+nos).slice(0,110)+' - '+now.toISOString().slice(11,23).replace(/[:.]/g,'-')+'.pdf';}
function writePDF(program,records,bytes,now=new Date()){
 if(!records.length||new Set(records.map(r=>customerName(r.customer))).size!==1)throw Error('لا يمكن حفظ مستندات عملاء مختلفين في مجلد عميل واحد');
 if(!Buffer.isBuffer(bytes)||bytes.subarray(0,5).toString()!=='%PDF-')throw Error('تعذر إنشاء PDF صحيح');
 const dir=directory(program,records[0].customer,now);fs.mkdirSync(dir,{recursive:true});const name=filename(records,now);
 for(;;){const target=uniquePath(dir,name);let fd;try{fd=fs.openSync(target,'wx');fs.writeFileSync(fd,bytes);fs.fsyncSync(fd);fs.closeSync(fd);return target;}catch(e){if(fd!==undefined){try{fs.closeSync(fd)}catch(_){}try{fs.unlinkSync(target)}catch(_){}}if(e.code!=='EEXIST')throw e;}}
}
function selectedPages(count,ranges=[]){const out=[];for(let i=0;i<count;i++)if(!ranges.length||ranges.some(r=>i>=r.from&&i<=r.to))out.push(i);if(!out.length)throw Error('نطاق الصفحات لا يحتوي صفحة قابلة للطباعة');return out;}
// Chromium's own unencrypted PDF output uses /Pages dictionaries. This is a
// fail-closed pagination check, not a parser for imported PDF documents.
function chromiumPageCount(bytes){const counts=[...bytes.toString('latin1').matchAll(/\/Type\s*\/Pages\b[\s\S]{0,160}?\/Count\s+(\d+)/g)].map(x=>Number(x[1]));if(!counts.length)throw Error('تعذر التحقق من عدد صفحات ملف الطباعة');return Math.max(...counts);}
async function archivePDF({program,records,pages,bytes,options,renderPages,now=new Date()}){
 const groups=new Map();for(const r of records){const key=customerName(r.customer);if(!groups.has(key))groups.set(key,[]);groups.get(key).push(r);}
 if(groups.size===1)return [writePDF(program,records,bytes,now)];
 const full=options.range?await renderPages(''):bytes;if(chromiumPageCount(full)!==pages?.length)throw Error('تعذر مطابقة جميع صفحات العملاء؛ لم يُحفظ أي ملف');
 const count=chromiumPageCount(bytes),all=selectedPages(pages?.length||0,options.ranges);
 if(!pages?.length||all.length!==count)throw Error('تعذر مطابقة صفحات العملاء؛ لم تُحفظ ملفات في مجلدات العملاء');
 const byCustomer=new Map();for(const i of all){const r=pages[i],key=customerName(r.customer);if(!groups.has(key))throw Error('بيانات عميل الصفحة غير مكتملة');if(!byCustomer.has(key))byCustomer.set(key,{indices:[],records:[]});const g=byCustomer.get(key);g.indices.push(i);if(!g.records.some(x=>x.company===r.company&&x.kind===r.kind&&x.no===r.no))g.records.push(r);}
 const files=[];try{for(const g of byCustomer.values()){const pdf=await renderPages(g.indices.map(i=>i+1).join(','));if(chromiumPageCount(pdf)!==g.indices.length)throw Error('عدد صفحات العميل لا يطابق الملف الناتج');files.push(writePDF(program,g.records,pdf,now));}return files;}catch(e){if(files.length)e.message+='\nحُفظت ملفات قبل توقف العملية:\n'+files.join('\n');throw e;}
}
class CustomerFolders {
 constructor(program){this.program=program;this.pending=new Map();}
 observe(token,store,op,args){if(store!=='customers'||!['add','put'].includes(op))return;const r=args?.[0],name=r?.name||r?.customerName||r?.custName;if(!name)return;if(!this.pending.has(token))this.pending.set(token,new Set());this.pending.get(token).add(name);}
 async finish(token,abort=false){const names=this.pending.get(token);this.pending.delete(token);if(abort||!names)return;await Promise.all([...names].map(n=>fs.promises.mkdir(customerFolder(this.program,n),{recursive:true})));}
 reset(){this.pending.clear();}
}
module.exports={customerName,customerFolder,printDay,directory,filename,writePDF,selectedPages,chromiumPageCount,archivePDF,CustomerFolders};
