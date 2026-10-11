'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {printDirectory,safeName,uniquePath,quarter}=require('./file-paths.cjs');
const readyCode=`(async()=>{async function ready(d){await d.fonts.ready;await Promise.all([...d.images].map(i=>i.decode().catch(()=>{if(i.getAttribute('src')&&!i.naturalWidth)throw Error('صورة الطباعة غير جاهزة')})));for(const f of d.querySelectorAll('iframe')){if(f.contentDocument?.readyState!=='complete')await new Promise((yes,no)=>{f.addEventListener('load',yes,{once:true});setTimeout(()=>no(Error('مهلة تحميل صفحة الطباعة')),15000)});await ready(f.contentDocument)}}await ready(document);return true})()`;
function secureHTML(html,title){if(typeof html!=='string'||html.length>80000000||!/<html/i.test(html))throw Error('مستند الطباعة غير صالح');const policy='<meta http-equiv="Content-Security-Policy" content="default-src data: blob: file:; script-src \'none\'; style-src \'unsafe-inline\' data: file:; object-src \'none\'; connect-src \'none\'">';return html.replace(/<head[^>]*>/i,m=>m+policy).replace(/<title[^>]*>[\s\S]*?<\/title>/i,'<title>'+String(title).replace(/[<&>]/g,'')+'</title>')}
function createPrintService({BrowserWindow,program,dataDir,parent,physicalPrint=true,onPdf,saveDialog}){
 let queue=Promise.resolve();
 async function run(request){
  if(!request||!Array.isArray(request.jobs)||!request.jobs.length||request.jobs.length>1000)throw Error('لا توجد مستندات صالحة للطباعة');
  for(const job of request.jobs){if(!Array.isArray(job.records)||!job.records.length||typeof job.name!=='string')throw Error('بيانات الطباعة ناقصة');const r=job.records[0];quarter(r.date);if(!r.company||!['invoice','voucher','statement','other'].includes(r.kind)||job.records.some(x=>x.company!==r.company||x.kind!==r.kind||quarter(x.date)!==quarter(r.date)))throw Error('مجموعة الطباعة يجب أن تخص شركة وربعًا ونوعًا واحدًا');secureHTML(job.html,job.name)}
  if(physicalPrint!==false)return require('./print-dialog-service.cjs').runDialog({BrowserWindow,program,dataDir,parent,request,onPdf,saveDialog,secureHTML,readyCode});
  const temporary=path.join(dataDir,'PrintJobs',crypto.randomUUID());fs.mkdirSync(temporary,{recursive:true});
  const w=new BrowserWindow({show:false,width:1000,height:1400,parent:parent(),title:request.title||'DAYWALKER',webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});w.webContents.setWindowOpenHandler(()=>({action:'deny'}));const files=[];
  async function load(html,title,index){const f=path.join(temporary,String(index)+'.html');fs.writeFileSync(f,secureHTML(html,title));await w.loadFile(f);await w.webContents.executeJavaScript(readyCode)}
  try{
   for(let i=0;i<request.jobs.length;i++){const job=request.jobs[i],r=job.records[0];await load(job.html,job.name,i);const pdf=await w.webContents.printToPDF({printBackground:true,preferCSSPageSize:true,margins:{top:0,bottom:0,left:0,right:0}});if(!Buffer.isBuffer(pdf)||pdf.length<100||pdf.subarray(0,5).toString()!=='%PDF-')throw Error('تعذر إنشاء PDF صحيح');const dir=printDirectory(program,r.kind,r.company,r.date);fs.mkdirSync(dir,{recursive:true});let target=uniquePath(dir,safeName(job.name)+'.pdf');fs.writeFileSync(target,pdf,{flag:'wx',flush:true});files.push(target)}
   if(onPdf)await onPdf({files,jobs:request.jobs});
   // The isolated QA runner disables only the physical printer dialog. HTML,
   // asset loading, pagination, PDF generation and file writes remain real.
   if(physicalPrint===false)return {files,printed:false,reason:'QA_PDF_ONLY'};

  }catch(e){e.message+=(files.length?'\nحُفظت الملفات التالية قبل توقف العملية:\n'+files.join('\n'):'');throw e}
  finally{if(!w.isDestroyed())w.destroy();fs.rmSync(temporary,{recursive:true,force:true})}
 }
 return request=>{const p=queue.then(()=>run(request));queue=p.catch(()=>{});return p};
}
module.exports={createPrintService,secureHTML};
