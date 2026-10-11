
/* R5.16.11: owns readiness and lifecycle of isolated print documents. */
(function () {
  'use strict';

  async function orderRows(rows,mode) {
    const snapshots=new Map(), groupMeta=new Map();
    for(const c of new Set(rows.map(r=>r.company))){
      const invoices=await DAYWALKER.data.invoices(c).all();
      snapshots.set(c,new Map(invoices.map(x=>[String(x.invoiceNo),x])));
    }
    if(DAYWALKER.data.groups?.list)for(const g of await DAYWALKER.data.groups.list())groupMeta.set(g.company+'|'+g.id,g);
    const buckets=new Map();
    rows.forEach((row,index)=>{
      const kind=row.type||(mode==='vouchers'?'voucher':'invoice'),raw=row.raw||{},link=raw._daywalkerLink;
      const inv=kind==='invoice'?(snapshots.get(row.company).get(String(row.no))||raw):link&&link.company===row.company?snapshots.get(row.company).get(String(link.invoiceNo)):null;
      const batch=String(inv?.generatedBatchId||row.batch||raw.generatedBatchId||link?.generatedBatchId||'');
      const key=row.company+'|'+(batch||'manual'),meta=groupMeta.get(row.company+'|'+batch);
      const stamp=meta?.createdAt||inv?.generatedAt||(/BATCH-(\d+)/.test(batch)?Number(batch.match(/BATCH-(\d+)/)[1]):null);
      const time=typeof stamp==='number'?stamp:Date.parse(stamp||'');
      if(!buckets.has(key))buckets.set(key,{key,company:row.company,batch,time:Number.isFinite(time)?time:Infinity,index,rows:[]});
      const bucket=buckets.get(key);if(Number.isFinite(time))bucket.time=Math.min(bucket.time,time);
      bucket.rows.push({row,kind,no:kind==='voucher'&&inv?String(inv.invoiceNo):String(row.no||''),index});
    });
    const companyRank={binkhamash:0,dorar:1,hail:2};
    return [...buckets.values()].sort((a,b)=>a.time-b.time||(companyRank[a.company]??99)-(companyRank[b.company]??99)||a.batch.localeCompare(b.batch,undefined,{numeric:true})||a.index-b.index).flatMap(g=>g.rows.sort((a,b)=>(a.kind===b.kind?0:a.kind==='invoice'?-1:1)||a.no.localeCompare(b.no,'en',{numeric:true})||a.index-b.index).map(x=>x.row));
  }

  function clean(v) { return String(v == null ? '' : v).replace(/[\\/:*?"<>|\u0000-\u001f]+/g,'-').replace(/\s+/g,' ').trim(); }
  function dateName(now) {
    var parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Riyadh',day:'2-digit',month:'2-digit',year:'numeric'}).formatToParts(now||new Date()),out={};
    parts.forEach(function(p){out[p.type]=p.value;});return out.day+'-'+out.month+'-'+out.year;
  }
  function records(kind, items, company) {return items.map(function(x){return {kind:kind,company:clean(typeof company==='object'?company.name:company||x.company||x.companyId||'other'),date:DAYWALKER_FORMAT.iso(x.dateISO||x.dateValue||x.date||x.invDate||x.issueDate||x.invoiceDate||''),no:clean(kind==='voucher'?(x.voucherNo||x.receiptNo||x.no):(x.invoiceNo||x.invNo||x.no))||'بدون رقم',customer:clean(x.customerName||x.custName||x.receivedFrom||x.customer||x.clientName)||'بدون عميل'};});}
  function filename(items, now) {
    if(!items.length)return '';
    if(items.length===1)return items[0].customer+' - '+items[0].no;
    var names=Array.from(new Set(items.map(function(x){return x.customer;})));
    return (names.length===1?names[0]:'عدة عملاء')+' - '+dateName(now);
  }
  function metadata(kind, items, company) {return '<meta name="dw-print-records" content="'+encodeURIComponent(JSON.stringify(records(kind,items,company)))+'">';}
  function readRecords(d) {
    var meta=d.head.querySelector('meta[name="dw-print-records"]');
    if(meta)return JSON.parse(decodeURIComponent(meta.content));
    return Array.from(d.querySelectorAll('iframe')).flatMap(function(f){return readRecords(f.contentDocument);});
  }
  function frame(doc, id, html) {
    doc = window.document;
    if (!doc || !html) return Promise.reject(Error('مستند الطباعة غير جاهز'));
    var old = doc.getElementById(id);
    if (old) return Promise.reject(Error('نافذة الطباعة السابقة ما زالت مفتوحة'));
    return new Promise(function (resolve, reject) {
      var fr = doc.createElement('iframe'), finished = false, cleaned = false, timeout, disposal, baseTitle, printTitle;
      fr.id = id;
      fr.name = id;
      fr.setAttribute('aria-hidden', 'true');
      fr.style.cssText = 'position:fixed;left:-10000px;top:0;width:840px;height:1200px;border:0;opacity:0;pointer-events:none';
      function cleanup() { if (cleaned) return; cleaned = true; clearTimeout(timeout); clearTimeout(disposal); fr.remove(); if(printTitle && doc.title===printTitle)doc.title=baseTitle; }
      function fail(e) { if (finished) return; finished = true; cleanup(); reject(e); }
      fr.addEventListener('load', async function () {
        try {
          var w = fr.contentWindow, d = fr.contentDocument;
          if (!d || !d.body) throw Error('تعذر تحميل مستند الطباعة');
          await assetsReady(d);
          var printedRecords=readRecords(d),name=filename(printedRecords);
          if(name)d.title=name;
          annotate(d);
          await prepareInvoicePages(d);
          if (finished || cleaned) return;
          clearTimeout(timeout);
          if(window.DAYWALKER_DESKTOP?.printDocument){
            const jobs=partition(d);const result=await window.DAYWALKER_DESKTOP.printDocument({jobs,records:printedRecords,title:name||d.title||'DAYWALKER',html:serialize(d)});
            finished=true;cleanup();resolve(result);return;
          }
          w.addEventListener('afterprint', cleanup, {once:true});
          await new Promise(function (r) { setTimeout(r, 80); });
          if(name){baseTitle=doc.title;printTitle=name;doc.title=name;}
          w.focus();
          w.print();
          finished = true;
          if (!cleaned) disposal = setTimeout(cleanup, 120000);
          resolve(true);
        } catch (e) { fail(e); }
      }, {once:true});
      timeout = setTimeout(function () { fail(Error('انتهت مهلة تجهيز الخطوط والصور للطباعة')); }, 20000);
      fr.srcdoc = html;
      doc.body.appendChild(fr);
    });
  }
  function annotate(d){
    for(const f of d.querySelectorAll('iframe'))if(f.contentDocument)annotate(f.contentDocument);
    const m=d.head.querySelector('meta[name="dw-print-records"]');if(!m)return;
    const records=JSON.parse(decodeURIComponent(m.content));
    let roots=Array.from(d.body.children).filter(e=>e.matches('.sheet,.dwprint-sheet,.ph4-isolated-sheet,.paper,.page,.receipt,.preview-wrap'));
    if(!roots.length&&records.length>1)roots=Array.from(d.querySelectorAll('#bulkPrintArea > .receipt,.bulk-print-area > .receipt'));if(!roots.length&&records.length===1)roots=[d.body];
    if(records.length===1&&roots.length>1){roots.forEach(e=>e.dataset.dwPrintRecord=encodeURIComponent(JSON.stringify(records[0])));return}if(roots.length!==records.length)throw Error('عدد صفحات المستندات لا يطابق بيانات الطباعة');
    roots.forEach((e,i)=>e.dataset.dwPrintRecord=encodeURIComponent(JSON.stringify(records[i])));
  }
  function serialize(d){const root=d.documentElement.cloneNode(true),frames=root.querySelectorAll('iframe');Array.from(d.querySelectorAll('iframe')).forEach((f,i)=>{if(f.contentDocument)frames[i].setAttribute('srcdoc',serialize(f.contentDocument));});return '<!doctype html>'+root.outerHTML;}
  function partition(d){
    const buckets=new Map();
    function add(record,html,head){if(['invoice','voucher'].includes(record.kind)&&!record.date)throw Error('تاريخ الفاتورة أو السند غير صالح للطباعة');const date=record.date&&/^\d{4}-\d{2}-\d{2}$/.test(record.date)?record.date:new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Riyadh'}).format(new Date());
      record={...record,date};const key=record.company+'|'+record.kind+'|'+date.slice(0,4)+'-Q'+Math.ceil(+date.slice(5,7)/3);
      if(!buckets.has(key))buckets.set(key,{records:[],bodies:[],head});const g=buckets.get(key);if(!g.records.some(r=>r.no===record.no&&r.customer===record.customer))g.records.push(record);g.bodies.push(html);
    }
    const sections=Array.from(d.body.children).filter(e=>e.matches('section')&&e.querySelector('iframe'));
    if(sections.length){for(const section of sections){const f=section.querySelector('iframe'),child=f.contentDocument,el=child?.querySelector('[data-dw-print-record]');if(!el)throw Error('بيانات إحدى صفحات الطباعة غير مكتملة');const copy=section.cloneNode(true);copy.querySelector('iframe').setAttribute('srcdoc','<!doctype html>'+child.documentElement.outerHTML);add(JSON.parse(decodeURIComponent(el.dataset.dwPrintRecord)),copy.outerHTML,d.head.outerHTML)}}
    else{let roots=Array.from(d.querySelectorAll('[data-dw-print-record]')).filter(e=>!e.parentElement?.closest('[data-dw-print-record]'));for(const el of roots)add(JSON.parse(decodeURIComponent(el.dataset.dwPrintRecord)),el===d.body?el.innerHTML:el.outerHTML,d.head.outerHTML)}
    if(!buckets.size)throw Error('هذا المستند لا يحتوي بيانات الشركة والتاريخ للطباعة');
    return Array.from(buckets.values()).map(g=>{const body=d.body.cloneNode(false);body.removeAttribute('data-dw-print-record');body.innerHTML=g.bodies.join('');return {records:g.records,name:filename(g.records),html:'<!doctype html><html dir="'+(d.documentElement.dir||'rtl')+'">'+g.head+body.outerHTML+'</html>'}});
  }
  async function assetsReady(d) {
    await Promise.all([d.fonts ? d.fonts.ready : Promise.resolve()].concat(Array.from(d.images).map(function (img) {
      if (!img.getAttribute('src')) return Promise.resolve();
      if (img.decode) return img.decode().catch(function () { if (!img.naturalWidth) throw Error('تعذر تحميل صورة في مستند الطباعة'); });
      if (img.complete) return img.naturalWidth ? Promise.resolve() : Promise.reject(Error('تعذر تحميل صورة الطباعة'));
      return new Promise(function (ok, no) { img.addEventListener('load', ok, {once:true}); img.addEventListener('error', function(){no(Error('تعذر تحميل صورة الطباعة'))}, {once:true}); });
    })));
    await Promise.all(Array.from(d.querySelectorAll('iframe')).map(async function (f) {
      if (!f.contentDocument || f.contentDocument.readyState !== 'complete') await new Promise(function (ok) { f.addEventListener('load', ok, {once:true}); });
      if (!f.contentDocument || !f.contentDocument.body) throw Error('تعذر تحميل إحدى صفحات الطباعة');
      await assetsReady(f.contentDocument);
    }));
  }
  function paginateInvoiceSheets(d) {
    var roots=Array.from(d.body.children).filter(function(e){return e.matches('.sheet,.dwprint-sheet,.ph4-isolated-sheet,.paper')&&!e.dataset.dwPaginated;});
    var selector='#rows,.dwprint-rows,.du-approved-items > tbody,#itemRows';
    if(!roots.length)return;
    var style=d.createElement('style');style.textContent='html,body{overflow:visible!important}.dw-invoice-paged{break-after:page!important;page-break-after:always!important}.dw-invoice-paged:last-child{break-after:auto!important;page-break-after:auto!important}.dw-invoice-paged [data-dw-item-body],.dw-invoice-paged [data-dw-item-body] tr{height:auto!important;max-height:none!important}.dw-invoice-paged [data-dw-item-body] td,.dw-invoice-paged [data-dw-item-body] td *{height:auto!important;min-height:0!important;max-height:none!important;font-size:12px!important;line-height:16px!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;word-break:normal!important;overflow-wrap:anywhere!important}.dw-invoice-paged [data-dw-item-body] td{padding:3px 2px!important}.dw-invoice-paged #dStamp,.dw-invoice-paged .dwprint-dStamp{top:auto!important;bottom:110px!important;left:35%!important;right:auto!important;transform:none!important}.dw-invoice-page-label{position:absolute!important;top:6px!important;left:24px!important;right:24px!important;height:16px!important;text-align:center!important;font:11px Arial!important;color:#111!important;direction:rtl!important;background:white!important;z-index:20!important}';
    d.head.appendChild(style);
    roots.forEach(function(root){
      var body=root.querySelector(selector);if(!body)return;var rows=Array.from(body.children).filter(function(r){return r.textContent.trim();});
      if(rows.length<=8&&!rows.some(function(r){return r.textContent.length>160;}))return;
      var probe=root.cloneNode(true);probe.classList.add('dw-invoice-paged');probe.style.setProperty('visibility','hidden','important');probe.style.setProperty('position','absolute','important');probe.style.setProperty('left','-20000px','important');probe.querySelector(selector).setAttribute('data-dw-item-body','');root.before(probe);
      var heights=Array.from(probe.querySelector(selector).children).filter(function(r){return r.textContent.trim();}).map(function(r){return r.getBoundingClientRect().height;});probe.remove();
      var groups=[],group=[],height=0;rows.forEach(function(row,i){var h=heights[i]||24;if(h>240)throw Error('وصف أحد البنود أطول من المساحة الآمنة للطباعة. اختصر وصف البند '+(i+1)+' ثم أعد الطباعة.');if(group.length&&(group.length>=8||height+h>240)){groups.push(group);group=[];height=0;}group.push(row);height+=h;});if(group.length)groups.push(group);
      groups.forEach(function(group,index){var page=root.cloneNode(true),target=page.querySelector(selector);page.classList.add('dw-invoice-paged');page.dataset.dwPaginated='1';page.querySelectorAll('#dStamp,.dwprint-dStamp').forEach(function(stamp){stamp.style.setProperty('top','auto','important');stamp.style.setProperty('bottom','110px','important');stamp.style.setProperty('left','35%','important');stamp.style.setProperty('right','auto','important');stamp.style.setProperty('transform','none','important');});target.setAttribute('data-dw-item-body','');target.replaceChildren.apply(target,group.map(function(r){return r.cloneNode(true);}));
        if(index<groups.length-1)page.querySelectorAll('.totwrap,#amountInWords,.dwprint-amountInWords,#qrBox,.dwprint-qrBox,.du-summary,#dQrBox,.dwprint-dQrBox,#totalsRows,.du-approved-items tfoot,.notes').forEach(function(e){e.style.setProperty('display','none','important');});
        var label=d.createElement('div');label.className='dw-invoice-page-label';label.textContent='صفحة '+(index+1)+' من '+groups.length+(index===groups.length-1?' — إجمالي الفاتورة كاملًا':' — تابع الفاتورة، الإجمالي في الصفحة الأخيرة');page.appendChild(label);root.before(page);
      });root.remove();
    });
  }
  function protectDorarStamp(d) {
    for(const root of d.querySelectorAll('.sheet,.dwprint-sheet,.ph4-isolated-sheet')){
      const stamp=root.querySelector('#dStamp,.dwprint-dStamp'),body=root.querySelector('#dPhase5Body,.dwprint-dPhase5Body');
      if(!stamp||!body)continue;
      const rr=root.getBoundingClientRect(),br=body.getBoundingClientRect(),sr=stamp.getBoundingClientRect();
      if(!rr.height||!br.height||!sr.height)continue;
      const footer=root.querySelector('.d-footer'),fr=footer?.getBoundingClientRect();
      const scale=rr.height/(root.offsetHeight||rr.height),minY=(br.bottom-rr.top)/scale+12,limit=fr&&fr.top>br.bottom?(fr.top-rr.top)/scale-18:(root.offsetHeight||rr.height)-68;
      let height=sr.height/scale,width=sr.width/scale,available=limit-minY;
      if(available<28)throw Error('لا توجد مساحة كافية للختم أسفل جدول درر؛ راجع تصميم الفاتورة قبل الطباعة');
      if(height>available){width*=available/height;height=available;stamp.style.setProperty('width',width+'px','important');stamp.style.setProperty('height',height+'px','important');}
      const y=Math.max(minY,Math.min((sr.top-rr.top)/scale,limit-height));
      stamp.style.setProperty('top',y+'px','important');stamp.style.setProperty('bottom','auto','important');
      stamp.style.setProperty('left',Math.max(24,Math.min((sr.left-rr.left)/scale,(root.offsetWidth||rr.width)-width-24))+'px','important');
    }
  }
  async function prepareInvoicePages(d) {
    for(var fr of Array.from(d.querySelectorAll('section > iframe'))){
      var child=fr.contentDocument;if(!child)continue;paginateInvoiceSheets(child);protectDorarStamp(child);
      var sheets=Array.from(child.body.children).filter(function(e){return e.matches('.sheet,.dwprint-sheet,.ph4-isolated-sheet,.paper');});
      if(sheets.length<=1)continue;
      var section=fr.parentElement;
      for(var sheet of sheets){var next=section.cloneNode(false),iframe=d.createElement('iframe');iframe.setAttribute('scrolling','no');iframe.title=fr.title;var ready=new Promise(function(resolve,reject){iframe.onload=resolve;iframe.onerror=function(){reject(Error('تعذر تجهيز إحدى صفحات الفاتورة'));};});iframe.srcdoc='<!doctype html><html dir="'+(child.documentElement.dir||'rtl')+'">'+child.head.outerHTML+'<body>'+sheet.outerHTML+'</body></html>';next.appendChild(iframe);section.before(next);await ready;await assetsReady(iframe.contentDocument);protectDorarStamp(iframe.contentDocument);}
      section.remove();
    }
    paginateInvoiceSheets(d);protectDorarStamp(d);
  }
  function documents(doc, id, pages, title) {
    if (!Array.isArray(pages) || !pages.length) return Promise.reject(Error('لا توجد مستندات للطباعة'));
    var escape = function (s) { return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]}); };
    var sizes = {a4:['210mm','296.6mm','A4'],letter:['8.5in','10.99in','Letter'],square:['6.8in','6.795in','6.8in 6.8in'],hail:['397.512pt','343pt','397.512pt 343.008pt']};
    var css = 'html,body{margin:0;padding:0;background:#fff}section{display:block;margin:0;padding:0;border:0;overflow:hidden;break-after:page;page-break-after:always;break-inside:avoid}section:last-child{break-after:auto;page-break-after:auto}iframe{display:block;width:100%;height:100%;border:0;margin:0;padding:0;background:#fff}';
    Object.keys(sizes).forEach(function (k) { var s=sizes[k]; css+='@page dw'+k+'{size:'+s[2]+';margin:0}.dw-page-'+k+'{page:dw'+k+';width:'+s[0]+';height:'+s[1]+'}'; });
    var body=pages.map(function (p) { if (!p.html || !sizes[p.size]) throw Error('إحدى صفحات الطباعة غير صالحة'); return '<section class="dw-page-'+p.size+'"><iframe scrolling="no" title="'+escape(p.title||'مستند للطباعة')+'" srcdoc="'+escape(p.html)+'"></iframe></section>'; }).join('');
    return frame(doc,id,'<!doctype html><html><head><meta charset="utf-8"><title>'+escape(title||'DAYWALKER')+'</title><style>'+css+'</style></head><body>'+body+'</body></html>');
  }
  window.DAYWALKER_PRINT_RUNTIME = {version:'5.21.7', orderRows:orderRows, frame:frame, documents:documents, metadata:metadata, records:records, filename:filename, date:dateName};
})();

