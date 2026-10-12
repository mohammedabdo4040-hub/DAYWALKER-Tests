'use strict';
const fs=require('node:fs'),path=require('node:path');
const dir=process.argv[2]||path.resolve('node_modules/electron/dist/resources/app');
const f=path.join(dir,'index.html');let s=fs.readFileSync(f,'utf8');
function replace(a,b){if(!s.includes(a))throw Error('Designer anchor missing: '+a.slice(0,70));s=s.replace(a,b)}
replace('x.company = c;\n      x.isDefault = true;', 'x.company = c;\n      if (isVoucher(c)) x.documentLayout = "receipt-approved-20260924";\n      x.isDefault = true;');
replace('  function syncCustomOnSheet(doc, sh, design) {\n    var keep = {};',`  function syncCustomOnSheet(doc, sh, design) {
    if (isVoucher(design.company)) {
      const key=voucherKey(design.company),fallback=window.DAYWALKER_DOCUMENT_TEMPLATES.stampSource(key);
      const src=design.stampImage?.src || fallback;
      sh.querySelectorAll('img.dynamic-stamp,img[data-stamp="1"]').forEach(im=>{if(im.getAttribute('src')!==src)im.setAttribute('src',src)});
    }
    var keep = {};`);
replace('  function addImage(file) {',`  async function replaceVoucherStamp(file) {
    if (!file || !isVoucher(company)) return;
    const target=company,current=draft;
    if (!/^image\\/(png|jpeg|webp)$/.test(file.type) || file.size>6000000) {alert('اختر صورة PNG أو JPG أو WebP بحجم أقل من 6 MB.');return;}
    try {
      const src=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('تعذرت قراءة الصورة'));r.readAsDataURL(file)});
      const image=new Image();image.src=src;await image.decode();
      if(!image.naturalWidth || !image.naturalHeight || image.naturalWidth>12000 || image.naturalHeight>12000)throw Error('أبعاد الصورة غير مناسبة');
      if(company!==target || draft!==current)return;
      pushUndo();draft.stampImage={src,name:file.name};
      applyTo(frame,draft,true);setDirty(true);refreshLayers();
      status('تغيّرت صورة الختم — اضغط حفظ وتطبيق لاعتمادها على جميع سندات الشركة.');
    } catch(e){alert('تعذر تغيير الختم: '+e.message)}
  }
  function resetVoucherStamp(){
    if(!isVoucher(company))return;
    pushUndo();delete draft.stampImage;applyTo(frame,draft,true);setDirty(true);refreshLayers();
    status('تمت استعادة صورة الختم الافتراضية — اضغط حفظ وتطبيق.');
  }
  function addImage(file) {`);
replace('  function updateTemplateBadge() {',`  function updateTemplateBadge() {
    ['dwdChangeStamp','dwdResetStamp'].forEach(id=>{const e=$(id);if(e)e.disabled=!isVoucher(company)});`);
replace('    frame = $("dwDesignerFrame");',`    frame = $("dwDesignerFrame");
    const stampTools=document.createElement('div');stampTools.className='dwd-toolbar-group';
    stampTools.innerHTML='<button type="button" class="dwd-btn" id="dwdChangeStamp">تغيير صورة الختم</button><button type="button" class="dwd-btn" id="dwdResetStamp">الختم الافتراضي</button><input class="dwd-file" type="file" id="dwdStampFile" accept="image/png,image/jpeg,image/webp">';
    stampTools.title='اختر سند الشركة؛ بعد حفظ وتطبيق تتغير صورة الختم في جميع سنداتها، مع بقاء مكانه ومقاسه.';
    $('dwdAddImage').insertAdjacentElement('afterend',stampTools);
    $('dwdChangeStamp').onclick=()=>{$('dwdStampFile').click()};
    $('dwdResetStamp').onclick=resetVoucherStamp;
    $('dwdStampFile').onchange=function(){replaceVoucherStamp(this.files[0]);this.value=''};`);
fs.writeFileSync(f,s);
const df=path.join(dir,'company-documents.js');let d=fs.readFileSync(df,'utf8');
d=d.replace('={header,css,art,value,box,px,assets,esc,invoice,receipt,statementStamp}',"={header,css,art,value,box,px,assets,esc,invoice,receipt,statementStamp,stampSource:key=>stamps[key]}");
fs.writeFileSync(df,d);
