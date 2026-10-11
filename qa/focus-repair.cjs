'use strict';
// Applies the focused compatibility repair to verified 5.21.7 for diagnosis.
// No generator, accounting, customer data or numbering code is changed.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve('node_modules/electron/dist/resources/app');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
function replaceOnce(s,a,b){if(s.split(a).length!==2)throw Error('Focus repair anchor mismatch');return s.replace(a,b);}
const names=['main.cjs','preload.cjs','index.html'];
const before=Object.fromEntries(names.map(n=>[n,fs.readFileSync(path.join(root,n),'utf8')]));
const next={...before};
next['main.cjs']=replaceOnce(next['main.cjs']," ipcMain.on('dw:localSnapshot'",` // Native JavaScript dialogs on Windows can leave Chromium's view unfocused
 // while the BrowserWindow remains the foreground window. Restore that view
 // only on dialog completion; never periodically or during generation.
 ipcMain.on('dw:restoreDialogFocus',e=>{
   try {
     trusted(e);
     if(process.platform!=='win32'||win.isDestroyed()||!win.isVisible()||win.isMinimized()||!win.isFocused()){e.returnValue=false;return;}
     win.blur();win.focus();win.webContents.focus();e.returnValue=true;
   } catch(err){e.returnValue={error:err.message};}
 });
 ipcMain.on('dw:localSnapshot'`);
next['preload.cjs']=replaceOnce(next['preload.cjs'],"{local,...Object.fromEntries",`{local,restoreDialogFocus(){const r=ipcRenderer.sendSync('dw:restoreDialogFocus');if(r?.error)throw Error(r.error);return r},...Object.fromEntries`);
const anchor="(function(){'use strict';let pending=null;";
const replacement=anchor+`
// Keep native dialog return values and existing confirmation logic intact.
// The Desktop bridge owns the Windows focus transition after either button.
if(typeof window.DAYWALKER_DESKTOP?.restoreDialogFocus==='function'){
  const installed=new WeakMap();
  function installNativeDialogFocus(target){
    try {
      if(installed.get(target)===target.document)return;
      const doc=target.document;
      ['alert','confirm'].forEach(function(name){
        const native=target[name];
        target[name]=function(){
          try{return Reflect.apply(native,target,arguments);}
          finally{try{window.DAYWALKER_DESKTOP.restoreDialogFocus();}catch(error){console.error('[DAYWALKER dialog focus]',error);}}
        };
      });
      installed.set(target,doc);
    }catch(_){/* Cross-origin documents retain their own dialog handling. */}
  }
  installNativeDialogFocus(window);
  document.addEventListener('load',function(event){if(event.target?.tagName==='IFRAME')installNativeDialogFocus(event.target.contentWindow);},true);
  document.querySelectorAll('iframe').forEach(frame=>installNativeDialogFocus(frame.contentWindow));
}
`;
next['index.html']=replaceOnce(next['index.html'],anchor,replacement);
const scripts=['daywalker-pro','dw-smart-worker-source','dw-smart-worker-client-r1'];
const unchanged={};
for(const id of scripts){const re=new RegExp('<script[^>]*id="'+id+'"[^>]*>([\\s\\S]*?)</script>');const a=before['index.html'].match(re)[1],b=next['index.html'].match(re)[1];if(a!==b)throw Error('Unexpected algorithm/controller change '+id);unchanged[id]=hash(a);}
for(const n of names)fs.writeFileSync(path.join(root,n),next[n]);
fs.writeFileSync('artifacts/focus-repair-identity.json',JSON.stringify({baselineVersion:'5.21.7',release:false,files:Object.fromEntries(names.map(n=>[n,{before:hash(before[n]),after:hash(next[n])}])),unchanged},null,2));
console.log('Focus repair applied only to Desktop dialog lifecycle; complete generator controller and worker bytes unchanged.');
