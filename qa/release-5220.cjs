'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve('node_modules/electron/dist/resources/app'),hash=s=>crypto.createHash('sha256').update(s).digest('hex');
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');const original=html;
if(!['e234a01abcdb96c93525108701c833f625d65874273c2953c7d43d8046eb9656','4eaf862466c6ebbce3092f2810bd6a16620cd7c48f04976c11ba7da4f87e5f8e'].includes(hash(html)))throw Error('Expected tested 5.21.9');
function once(a,b){if(html.split(a).length!==2)throw Error('5.22.0 anchor '+a.slice(0,130));html=html.replace(a,b)}
// Original conflict checks and issuedReservations protect existing documents.
once('previewCapacity=0,editing=false','previewState=null,editing=false');
once('Math.max(original?capacityOf(original):0,n*2,initialEnd?integer(initialEnd)-begin+1:0)','Math.max(n*2,initialEnd?integer(initialEnd)-begin+1:0)');
once('previewCapacity=p&&!p.projected?capacityOf(p):0;','previewState=null;');
once("if(force){editing=false;refreshPending=false}","if(force){editing=false;refreshPending=false;for(const id of ['dwQuarterStart','dwQuarterExpected'])$(id).removeAttribute('aria-invalid')}");
once('renderAnnual(d,date,rows,manual);renderMetrics(p,existingQuarter.length,rows,manual);','previewState={p,invoices:existingQuarter.length,rows,manual};renderAnnual(d,date,rows,manual);renderMetrics(p,existingQuarter.length,rows,manual);');
const a=html.indexOf('function previewRange(){'),b=html.indexOf('\nfunction moveQuarter(',a);
if(a<0||b<a)throw Error('Preview boundaries');
html=html.slice(0,a)+`function previewRange(){
 let begin=Number(norm($('dwQuarterStart').value)),n=Number(norm($('dwQuarterExpected').value)),capacity=n*2,end=begin+capacity-1;
 const valid=Number.isSafeInteger(begin)&&begin>0&&Number.isSafeInteger(n)&&n>0&&n<=500000&&Number.isSafeInteger(end);
 $('dwQuarterEnd').value=valid?String(end):'';
 for(const [id,ok] of [['dwQuarterStart',Number.isSafeInteger(begin)&&begin>0],['dwQuarterExpected',Number.isSafeInteger(n)&&n>0&&n<=500000]])$(id).setAttribute('aria-invalid',String(!ok));
 $('dwRangeSave').disabled=!valid||DAYWALKER_USERS.active()?.role!=='owner';
 if(!valid){$('dwQuarterMetrics').dataset.preview='invalid';document.querySelectorAll('#dwQuarterMetrics .m0 strong,#dwQuarterMetrics .m2 strong').forEach(e=>e.textContent='—');status('أدخل بداية موجبة وعددًا متوقعًا صحيحًا من 1 إلى 500000. لم تُحفظ أي تغييرات.',true);return;}
 const state=previewState||{invoices:0,rows:[],manual:[]};
 const proposed={...(state.p||quarter(ANCHOR_DATE)),expected:n,ranges:[{start:begin,end}]};
 renderMetrics(proposed,state.invoices,state.rows,state.manual,true);
 status('معاينة غير محفوظة: السعة '+fmt(capacity)+' رقم = المتوقع × 2. عند الحفظ تُحسب الأرباع التالية، ويُرفض أي تعارض مع مستند محفوظ.');
}
`+html.slice(b);
once('function renderMetrics(p,invoices,rows,manual){',"function renderMetrics(p,invoices,rows,manual,preview=false){$('dwQuarterMetrics').dataset.preview=preview?'true':'false';");
once("p?.automatic?'مشتقة من أساس 2026 Q3':'سعة ربع الأساس'","preview?'معاينة غير محفوظة — المتوقع × 2':p?.automatic?'مشتقة من أساس 2026 Q3':'سعة ربع الأساس'");
once('سعة الأساس لا تقل عن المتوقع × 2، ولا تسحب الأرقام المحجوزة عند خفض التوقع.','سعة الأساس = العدد المتوقع × 2. يمكن زيادتها أو خفضها؛ يُرفض الحفظ إذا استبعد التعديل رقم فاتورة أو سند محفوظ، أو حرّك ربعًا لاحقًا مستخدمًا.');
once("reload.className='sv4-btn icon';reload.textContent='↻';","reload.className='sv4-btn';reload.textContent='تحديث البيانات';");
once('.sv4-more-body button{width:100%;text-align:start}', '.sv4-more-body button{width:100%;min-height:34px;padding:7px 12px;white-space:nowrap;overflow-wrap:normal;text-align:center;justify-content:center}');
// Edit existing rules rather than layering an additional override stylesheet.
once('/* UI-only override: Advanced Settings opens as a centered modal instead of a side drawer. */','/* Advanced settings: centered scrollable modal; rows retain full content height. */');
once('    grid-template-columns:repeat(2,minmax(0,1fr))!important;\n    gap:9px!important;\n    align-content:start!important;','    grid-template-columns:repeat(2,minmax(0,1fr))!important;\n    grid-auto-rows:max-content;\n    gap:9px!important;\n    align-content:start!important;');
once('    min-width:0!important;\n    align-self:start!important;','    min-width:0!important;\n    min-height:max-content;\n    align-self:start!important;');
// Keep the advanced modal inside the visible workspace even when the batch
// panel becomes taller than the viewport at narrow widths / increased zoom.
once('  .dwp-panel[data-dwp-panel="batch"].smart-v4 .sv4-drawer-wrap{\n    position:absolute!important;\n    inset:0!important;', '  .dwp-panel[data-dwp-panel="batch"].smart-v4 .sv4-drawer-wrap{\n    position:fixed!important;\n    inset:var(--sv4-modal-top,0px) var(--sv4-modal-right,0px) var(--sv4-modal-bottom,0px) var(--sv4-modal-left,0px)!important;');
once("function openEl(el){if(el)el.classList.add('open')}",`function fitAdvancedOverlay(){
 var overlay=document.querySelector('.sv4-drawer-wrap.open'),workspace=$('dwWorkspace');if(!overlay||!workspace)return;
 var r=workspace.getBoundingClientRect(),bounds={top:Math.max(0,r.top),right:Math.max(0,innerWidth-r.right),bottom:Math.max(0,innerHeight-r.bottom),left:Math.max(0,r.left)};
 Object.keys(bounds).forEach(function(side){overlay.style.setProperty('--sv4-modal-'+side,bounds[side]+'px')});
}
function openEl(el){if(el){el.classList.add('open');fitAdvancedOverlay()}}`);
once('drawerWrap.appendChild(drawer);panel.appendChild(drawerWrap);','drawerWrap.appendChild(drawer);panel.appendChild(drawerWrap);\n  new ResizeObserver(fitAdvancedOverlay).observe($(\'dwWorkspace\'));\n  new MutationObserver(fitAdvancedOverlay).observe(drawerWrap,{attributes:true,attributeFilter:[\'class\']});\n  window.addEventListener(\'resize\',fitAdvancedOverlay);');
// Shared screen typography for company navigation, including nested Hail.
// Keep invoice/template bytes untouched and retain hidden-tab visibility rules.
let palettes=0;
html=html.replace(/const paletteCSS=("(?:[^"\\]|\\.)*")/,(_,literal)=>{
 let css=JSON.parse(literal);
 const anchor='@media screen {';
 css=css.replace(anchor,anchor+'\n  html[data-dw-theme] #controlPanel .dw-tab, html[data-dw-theme] #hhParityTabs > button {font:600 14px/1.4 "Segoe UI",Tahoma,Arial!important;text-align:center!important;white-space:nowrap;overflow-wrap:normal;display:inline-flex;align-items:center;justify-content:center;min-width:0}\n');
 css=css.replace("border-radius:6px!important;font:600 12px 'Segoe UI',Tahoma,Arial!important}","border-radius:6px!important}");
 palettes++;return 'const paletteCSS='+JSON.stringify(css);
});
if(palettes!==1)throw Error('Frame palette not found');
const unchanged={};
for(const id of ['daywalker-pro','dw-smart-worker-source','dw-smart-worker-client-r1','dw-print-runtime-r51611']){
 const re=new RegExp('<script[^>]*id="'+id+'"[^>]*>([\\s\\S]*?)</script>');const x=original.match(re)[1],y=html.match(re)[1];if(x!==y)throw Error('Protected script changed '+id);unchanged[id]=hash(x);
}
const oldQ=original.match(/<script id="dw-smart-range-popup-r51-js">([\s\S]*?)<\/script>/)[1],newQ=html.match(/<script id="dw-smart-range-popup-r51-js">([\s\S]*?)<\/script>/)[1];
for(const [start,end]of [['async function allocate(','\nfunction authorize('],['async function validate(','\nfunction release(']]){const x=oldQ.slice(oldQ.indexOf(start),oldQ.indexOf(end));if(!newQ.includes(x))throw Error('Protected numbering changed');unchanged[start]=hash(x)}
html=html.replaceAll('5.21.9','5.22.0');fs.writeFileSync(path.join(root,'index.html'),html);
fs.writeFileSync(path.join(root,'package.json'),fs.readFileSync(path.join(root,'package.json'),'utf8').replace('5.21.9','5.22.0'));
const files={};for(const n of fs.readdirSync(root))if(fs.statSync(path.join(root,n)).isFile())files[n]=hash(fs.readFileSync(path.join(root,n)));
fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/release-identity.json',JSON.stringify({version:'5.22.0',files,unchanged},null,2));
console.log('5.22.0: quarter capacity updates, live preview, menu action width and advanced settings row sizing.');
