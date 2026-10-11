'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url');
const {ipcMain,dialog}=require('electron');
const {safeName,uniquePath}=require('./file-paths.cjs');
const {validateOptions,paperLayout,pdfOptions,printerOptions}=require('./print-options.cjs');
async function runDialog({BrowserWindow,program,dataDir,parent,request,onPdf,saveDialog,secureHTML,readyCode}){
 const dir=path.join(dataDir,'PrintJobs',crypto.randomUUID());fs.mkdirSync(dir,{recursive:true});
 const html=request.html||request.jobs[0].html,title=request.title||request.jobs[0].name,source=path.join(dir,'source.html');fs.writeFileSync(source,secureHTML(html,title));
 const renderer=new BrowserWindow({show:false,width:1100,height:1400,parent:parent(),webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});
 renderer.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 const channel='dw-print-'+crypto.randomUUID(),ui=new BrowserWindow({width:1180,height:880,minWidth:900,minHeight:680,parent:parent(),modal:true,show:false,title:'DAYWALKER — الطباعة وحفظ PDF',autoHideMenuBar:true,backgroundColor:'#102732',webPreferences:{preload:path.join(__dirname,'print-dialog-preload.cjs'),additionalArguments:['--dw-print-channel='+channel],contextIsolation:true,nodeIntegration:false,sandbox:true}});
 ui.webContents.setWindowOpenHandler(()=>({action:'deny'}));ui.webContents.on('will-navigate',e=>e.preventDefault());
 let settled=false,working=false,previewVersion=0,resolveResult,rejectResult;
 const result=new Promise((yes,no)=>{resolveResult=yes;rejectResult=no;});
 const finish=value=>{if(settled)return;settled=true;resolveResult(value);if(!ui.isDestroyed())ui.close();};
 async function pdf(o){await renderer.loadFile(source);await renderer.webContents.executeJavaScript(readyCode);if(o.paper!=='auto'||o.margin||o.scale!==100||!o.color){const layout=await renderer.webContents.executeJavaScript(paperLayout(o));if(layout?.error)throw Error(layout.error);await renderer.webContents.executeJavaScript(readyCode);}const bytes=await renderer.webContents.printToPDF(pdfOptions(o));if(bytes.subarray(0,5).toString()!=='%PDF-')throw Error('تعذر إنشاء PDF');return bytes;}
 const records=request.records||request.jobs.flatMap(j=>j.records),uniqueRecords=[...new Map(records.map(r=>[r.company+'|'+r.kind+'|'+r.no,r])).values()];
 let printers=[];
 try{printers=await renderer.webContents.getPrintersAsync();}catch(_){}
 ipcMain.handle(channel,async(e,action,input)=>{
  if(e.sender!==ui.webContents||e.senderFrame!==ui.webContents.mainFrame)throw Error('Untrusted print settings request');
  if(action==='state')return {printers:printers.map(p=>({name:p.name,displayName:p.displayName,isDefault:p.isDefault})),count:uniqueRecords.length};
  if(action==='cancel'){if(!working)finish({files:[],printed:false,cancelled:true});return {cancelled:true};}
  if(!['preview','submit'].includes(action))throw Error('Unknown print operation');
  if(working)return {error:'انتظر انتهاء العملية الحالية'};working=true;
  try{
   const o=validateOptions(input);
   if(action==='submit'&&o.destination==='printer'&&!printers.some(p=>p.name===o.deviceName))throw Error('اختر طابعة مثبتة على Windows');
   const bytes=await pdf(o);
   if(action==='preview'){const file=path.join(dir,'preview-'+(++previewVersion)+'.pdf');fs.writeFileSync(file,bytes);return {url:pathToFileURL(file).href};}
   let target;
   if(o.destination==='pdf'){
    const folder=path.join(program,'Prints');fs.mkdirSync(folder,{recursive:true});
    const options={title:'حفظ PDF المجمّع',defaultPath:uniquePath(folder,safeName(title)+'.pdf'),filters:[{name:'PDF',extensions:['pdf']}],properties:['showOverwriteConfirmation']};
    const chosen=await (saveDialog?saveDialog(options):dialog.showSaveDialog(ui,options));
    if(chosen.canceled||!chosen.filePath)return {cancelled:true};target=chosen.filePath;
   }else{const folder=path.join(program,'Prints');fs.mkdirSync(folder,{recursive:true});target=uniquePath(folder,safeName(title)+'.pdf');}
   const pending=target+'.'+crypto.randomUUID()+'.tmp';try{fs.writeFileSync(pending,bytes,{flag:'wx',flush:true});fs.renameSync(pending,target);}finally{if(fs.existsSync(pending))fs.unlinkSync(pending);}
   if(onPdf)await onPdf({files:[target],jobs:[{name:title,records:uniqueRecords,html}],options:o});
   if(o.destination==='pdf'){finish({files:[target],printed:false,saved:true,options:o});return {saved:true};}
   const printed=await new Promise(yes=>renderer.webContents.print(printerOptions(o),(success,reason)=>yes({success,reason})));
   if(!printed.success)throw Error((printed.reason||'لم تكتمل الطباعة')+'\nحُفظ PDF في: '+target);
   finish({files:[target],printed:true,options:o});return {printed:true};
  }catch(error){return {error:error.message||String(error)};}finally{working=false;}
 });
 ui.on('close',e=>{if(working&&!settled){e.preventDefault();return;}if(!settled){settled=true;resolveResult({files:[],printed:false,cancelled:true});}});
 try{await ui.loadFile(path.join(__dirname,'print-dialog.html'));ui.show();return await result;}
 finally{ipcMain.removeHandler(channel);if(!ui.isDestroyed())ui.destroy();if(!renderer.isDestroyed())renderer.destroy();fs.rmSync(dir,{recursive:true,force:true});}
}
module.exports={runDialog};
