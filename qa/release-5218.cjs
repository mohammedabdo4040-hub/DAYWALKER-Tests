'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve('node_modules/electron/dist/resources/app');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
let html=fs.readFileSync(path.join(root,'index.html'),'utf8'),main=fs.readFileSync(path.join(root,'main.cjs'),'utf8');
const original=html;
if(hash(html)!=='08e844546bfbd6f16f9ae4370466f144c91da22d9d82769510bd2e549bb258bd')throw Error('Expected verified focus repair');
function once(s,a,b){if(s.split(a).length!==2)throw Error('Release anchor: '+a.slice(0,100));return s.replace(a,b)}
function script(id,fn){const re=new RegExp('(<script[^>]*id="'+id+'"[^>]*>)([\\s\\S]*?)(</script>)');if(!re.test(html))throw Error(id);html=html.replace(re,(_,a,b,c)=>a+fn(b)+c)}
main=once(main," win.webContents.setWindowOpenHandler",` let closeApproved=false,closePending=false;
 win.on('close',event=>{
   if(closeApproved)return;
   event.preventDefault();
   if(closePending)return;
   closePending=true;
   dialog.showMessageBox(win,{type:'question',title:'DAYWALKER',message:'هل تريد إغلاق البرنامج؟',buttons:['موافق','لا'],defaultId:1,cancelId:1,noLink:true}).then(result=>{
     closePending=false;
     if(win.isDestroyed())return;
     if(result.response===0){closeApproved=true;app.quit();return;}
     if(win.isVisible()&&!win.isMinimized()&&win.isFocused()){win.blur();win.focus();win.webContents.focus();}
   }).catch(error=>{closePending=false;console.error('[DAYWALKER close confirmation]',error);if(!win.isDestroyed()&&win.isFocused()){win.blur();win.focus();win.webContents.focus();}});
 });
 win.webContents.setWindowOpenHandler`);
main=once(main,"app.on('before-quit',()=>{try{storage?.close()}","app.on('will-quit',()=>{try{storage?.close()}");
script('dw-databrowser-v1-js',s=>once(s,"   snapshot:function(){return current()},views:","   countCustomers:async function(){var d=await collect('customers');if(d.missing.length)throw Error('Customer repositories are not ready');return d.uniqueCustomers},\n   snapshot:function(){return current()},views:"));
script('dw-sidebar-v1-js',s=>{
 s=once(s,"if(window.DAYWALKER)DAYWALKER.events.on('repository:ready',scheduleCounts);","if(window.DAYWALKER)['repository:ready','data:ready','products:master','products:shared','data:changed'].forEach(function(name){DAYWALKER.events.on(name,scheduleCounts)});");
 const a=s.indexOf(' function refreshMeta(){'),b=s.indexOf('\n\n',a);
 return s.slice(0,a)+` var countRevision=0;
 async function refreshMeta(){
   var revision=++countRevision,companies={kh:'binkhamash',du:'dorar',hail:'hail'};
   function show(key,value){if(revision!==countRevision)return;var badge=document.querySelector('.dw-sb-badge[data-badge="'+key+'"]');if(badge){badge.textContent=value==null?'…':String(value);badge.title=value==null?'بانتظار البيانات':String(value);}}
   var jobs=Object.keys(companies).map(async function(k){try{var x=await DAYWALKER_LIGHT_STATS.company(companies[k],false);show(k,x.invoices);return x.invoices}catch(e){show(k,null);return null}});
   jobs.push((async function(){try{show('prod',DAYWALKER_SHARED_PRODUCTS.all().length)}catch(e){show('prod',null)}try{show('cust',await DAYWALKER_DATA_BROWSER.countCustomers())}catch(e){show('cust',null)}})());
   var counts=await Promise.all(jobs),a=counts.slice(0,3),total=a.some(function(x){return x==null})?null:a.reduce(function(sum,n){return sum+n},0);show('all',total);return total;
 }
`+s.slice(b);
});
// Archive presentation only. Generator and print functions are preserved byte for byte.
script('daywalker-pro',s=>{
 const a=s.indexOf('  async function renderGroups() {'),b=s.indexOf('  async function resetSmartWorkspace()',a);
 const newGroups=`  var groupRenderRevision=0;
  async function renderGroups() {
    var revision=++groupRenderRevision,q=$("dwpArcQuarter")?.value||'',g=await DAYWALKER.data.groups.list(q||undefined);
    if(revision!==groupRenderRevision)return;
    g=g.slice().sort(function(a,b){return (Date.parse(b.createdAt||'')||0)-(Date.parse(a.createdAt||'')||0)||String(b.id).localeCompare(String(a.id),'ar',{numeric:true})});
    function card(x){return '<div class="dwp-group'+($('dwpArcGroup')?.value===String(x.id)?' is-current':'')+'" data-group-card="'+esc(x.id)+'"><div class="arc-group-company">'+esc(C[x.company]?.label||x.company)+'</div><b class="arc-group-customer">'+esc(x.customerName||'بدون اسم عميل')+'</b><small class="arc-group-code"><bdi>'+esc(x.id)+'</bdi></small><div class="arc-group-meta"><span>'+esc(x.count)+' فاتورة</span><strong>'+money(x.total)+' ر.س</strong></div><div class="dwp-toolbar"><button class="dwp-btn" data-g-view="'+esc(x.id)+'">الفواتير</button><button class="dwp-btn" data-g-vouchers="'+esc(x.id)+'">السندات</button><button class="dwp-btn" data-g-print="'+esc(x.id)+'">طباعة المجموعة</button><button class="dwp-btn danger" data-g-delete="'+esc(x.id)+'">حذف المجموعة</button></div></div>'}
    $('dwpGroups').innerHTML=g.length?g.map(card).join(''):'<div class="dwp-empty">لا توجد مجموعات محفوظة.</div>';
    var company=$('dwpArcCompany')?.value||'all',term=normSearch($('dwpArcGroupSearch')?.value||''),visible=g.filter(function(x){return(company==='all'||x.company===company)&&(!term||normSearch([x.id,x.customerName,C[x.company]?.label].join(' ')).includes(term))});
    $('dwpArchiveGroups').innerHTML=visible.length?visible.map(card).join(''):'<div class="dwp-empty">لا توجد مجموعات تطابق الشركة والربع والبحث.</div>';
    if($('dwpArcGroupCount'))$('dwpArcGroupCount').textContent=String(visible.length);
  }
`;
 s=s.slice(0,a)+newGroups+s.slice(b);
 s=once(s,'        $("dwpArcQuarter").value = "";$("dwpArcGroup").value = "";','        $("dwpArcQuarter").value = "";$("dwpArcGroup").value = "";$("dwpArcGroupSearch").value = "";');
 s=once(s,'    $("dwpRefreshGroups").onclick = renderGroups;',`    $("dwpRefreshGroups").onclick = renderGroups;
    var groupSearchTimer;$("dwpArcGroupSearch").addEventListener('input',function(){clearTimeout(groupSearchTimer);groupSearchTimer=setTimeout(renderGroups,180)});`);
 // Keep group keys intact while making the dropdown meaningful.
 s=once(s,"(await DAYWALKER.data.groups.list(qv||undefined)).forEach(x=>gs.add(String(x.id)));","var groupMetadata=new Map();(await DAYWALKER.data.groups.list(qv||undefined)).forEach(x=>{gs.add(String(x.id));groupMetadata.set(String(x.id),x)});");
 s=once(s,"[...gs].sort().forEach(x=>g.add(new Option(x,x)));","[...gs].sort().forEach(x=>{var m=groupMetadata.get(x),label=m?[(C[m.company]?.label||m.company),m.customerName||'بدون اسم',m.count+' فاتورة',x].join(' — '):x;g.add(new Option(label,x))});");
 return s;
});
const oldPanel='<details class="arc-groups-panel"><summary>مجموعات المولّد المحفوظة</summary><div class="dwp-groups" id="dwpArchiveGroups"></div></details>';
html=once(html,oldPanel,'');
html=once(html,'<aside class="arc-inspector" aria-label="التصفية والملخص">',`<aside class="arc-inspector" aria-label="المجموعات والتصفية">
      <details class="arc-groups-panel" open><summary>المجموعات المحفوظة <span id="dwpArcGroupCount">0</span></summary><label class="arc-group-search" for="dwpArcGroupSearch">بحث المجموعات<input class="dwp-inp" id="dwpArcGroupSearch" type="search" placeholder="العميل أو الشركة أو كود المجموعة"/></label><div class="dwp-groups" id="dwpArchiveGroups"></div></details>`);
html=once(html,'<label for="dwpArcGroup">كود المجموعة</label>','<label for="dwpArcGroup">المجموعة</label>');
// Scope styles to archive screen; no print/template selectors are changed.
const css=fs.readFileSync('qa/archive-5218.css','utf8');
html=once(html,'/* Customer invoice statements: scoped screen presentation. */',css+'\n/* Customer invoice statements: scoped screen presentation. */');
// Prove all generator code, workers, and archive printing remain unchanged.
const unchanged={};
for(const [name,start,end] of [
 ['generator','  function hashSeed(','  async function groups()'],
 ['generation-and-save','  async function resetSmartWorkspace()','  /* ---------- Unified Archive ---------- */'],
 ['archive-printing','  var archivePrinting = false;','  function ']]){
 let a=original.indexOf(start),b=name==='archive-printing'?original.indexOf('  async function ',a+start.length):original.indexOf(end,a);
 // Archive print verified separately below; generator section includes only generator functions.
 if(name==='archive-printing')continue;
 if(a<0||b<a)throw Error('Protected scope anchor '+name);
 const chunk=original.slice(a,b);if(!html.includes(chunk))throw Error('Unexpected generator change '+name);unchanged[name]=hash(chunk);
}
for(const id of ['dw-smart-worker-source','dw-smart-worker-client-r1','dw-print-runtime-r51611']){const re=new RegExp('<script[^>]*id="'+id+'"[^>]*>([\\s\\S]*?)</script>');const a=original.match(re)[1],b=html.match(re)[1];if(a!==b)throw Error('Protected script changed '+id);unchanged[id]=hash(a)}
const pstart=original.indexOf('  async function printArchiveSelected('),pend=original.indexOf('  async function ',pstart+10);if(!html.includes(original.slice(pstart,pend)))throw Error('Archive print change');
html=html.replaceAll('5.21.7','5.21.8');
fs.writeFileSync(path.join(root,'index.html'),html);fs.writeFileSync(path.join(root,'main.cjs'),main);
fs.writeFileSync(path.join(root,'package.json'),fs.readFileSync(path.join(root,'package.json'),'utf8').replace('5.21.7','5.21.8'));
const files={};for(const n of fs.readdirSync(root))if(fs.statSync(path.join(root,n)).isFile())files[n]=hash(fs.readFileSync(path.join(root,n)));
fs.writeFileSync('artifacts/release-identity.json',JSON.stringify({version:'5.21.8',files,unchanged},null,2));
console.log('5.21.8 prepared: focus lifecycle, exit confirmation, counts, archive presentation. Generator and printing code protected.');
