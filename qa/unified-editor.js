/* Shared screen layout. Moves the original controls; invoice engines and paper templates remain owned by each company. */
(function(){
'use strict';
const pending=new WeakSet();
function install(frame){
 const w=frame?.contentWindow,d=frame?.contentDocument;
 if(!d?.body||d.documentElement.dataset.dwUnified||pending.has(d)||(!d.getElementById('qDate')&&!d.getElementById('fDate')))return;
 pending.add(d);let attempts=0;
 function mount(){
  const hail=!!d.getElementById('fDate');
  if(hail&&(!d.getElementById('hhV262SearchWrap')||!w.DAYWALKER_HAIL_INVOICE_API?.collect||!d.getElementById('hhV260Add1')||!d.getElementById('hhPane_backup')||!d.getElementById('hhV261NumInfo'))){if(++attempts<120)w.setTimeout(mount,100);else console.error('Unified invoice editor readiness timed out');return;}
  const E=id=>d.getElementById(id),Q=s=>d.querySelector(s),make=(tag,cls,text)=>{const e=d.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const pane=Q(hail?'.hh-parity-pane[data-hh-pane="invoice"]':'.dw-panel[data-panel="invoice"]');if(!pane)return;
  const host=hail?Q('.app>.panel'):E('controlPanel');host.classList.add('dw-unified-host');pane.classList.add('dw-unified-invoice');
  function section(name,cls){const s=make('section','ue-card '+(cls||''));if(name)s.append(make('h3','ue-title',name));return s;}
  function details(title){const s=make('details','ue-details');s.append(make('summary','',title));const b=make('div','ue-details-body');s.append(b);return [s,b];}
  function move(node,to){if(node)to.append(node);return node;}
  function field(id,label){const el=E(id);if(!el)return null;const f=el.closest('.field-ui')||el.closest('.grid2>div')||el.parentElement;f.classList.add('ue-field');const l=f.querySelector('label');if(l)l.textContent=label;return f;}
  const scroll=make('div','ue-scroll');const data=section('بيانات الفاتورة','ue-data'),grid=make('div','ue-grid');data.append(grid);
  const state=make('div','ue-state');const docbar=E(hail?'hhV260Docbar':E('ph4Docbar')?'ph4Docbar':'du5Docbar');move(docbar,state);scroll.append(state,data);
  const date=field(hail?'fDate':'qDate','تاريخ الإصدار'),number=field(hail?'fNo':'qInvNo','رقم الفاتورة');move(date,grid);move(number,grid);
  const [customerExtra,customerBody]=details('بيانات العميل الإضافية');
  const [more,moreBody]=details('خيارات الفاتورة وفحص البيانات');
  if(hail){
   const chooser=E('hhCustomerChooser'),customer=E('fCust'),row=make('div','ue-field ue-wide'),label=make('label','','العميل'),wrap=make('div','ue-customer-row');label.htmlFor=customer.id;row.append(label,wrap);move(customer,wrap);grid.append(row);
   const list=make('datalist');list.id='ueCustomerList';row.append(list);customer.setAttribute('list',list.id);customer.placeholder='ابحث باسم العميل أو الرقم الضريبي';customer.autocomplete='off';
   const refreshCustomers=()=>{list.replaceChildren();for(const option of chooser.options){if(!option.value)continue;const name=option.textContent.split(' — ')[0].trim(),o=make('option');o.value=name;o.label=option.textContent;o.dataset.customerId=option.value;list.append(o);}};
   customer.addEventListener('focus',refreshCustomers);refreshCustomers();
   customer.addEventListener('change',()=>{const match=[...list.options].find(o=>o.value===customer.value.trim());if(match){chooser.value=match.dataset.customerId;chooser.dispatchEvent(new w.Event('change',{bubbles:true}));}});
   const addCustomer=make('button','','+ عميل');addCustomer.type='button';addCustomer.id='ueNewCustomer';addCustomer.onclick=()=>Q('#hhParityTabs [data-hh-pane="customers"]').click();wrap.append(addCustomer);
   move(E('hhSaveCurrentCustomer'),customerBody);
   for(const [id,label] of [['fVat','الرقم الضريبي'],['fAddr','عنوان العميل']])move(field(id,label),customerBody);
   for(const [id,label] of [['fPay','طريقة الدفع'],['fStatement','البيان'],['fSales','المندوب']])move(field(id,label),moreBody);
   move(E('hhV260SavedBanner'),state);move(E('hhV260Check'),moreBody);
   move(E('hhV261Quick'),moreBody);move(number.querySelector('#hhV261NumInfo'),moreBody);move(docbar.querySelector('#hhV260N4'),moreBody);
   const voucher=make('button','','سند بيت هايل');voucher.type='button';voucher.onclick=()=>w.parent.document.getElementById('bRec').click();moreBody.append(voucher);
   // Hide the redundant type bar only while the invoice is active. It remains available to return from vouchers.
   const od=w.parent.document;if(!od.getElementById('ue-nested')){const st=od.createElement('style');st.id='ue-nested';st.textContent='@media screen{html.dw-desktop-nested .shell:has(#inv.active){grid-template-rows:minmax(0,1fr)!important}html.dw-desktop-nested .shell:has(#inv.active)>.bar{display:none!important}}';od.head.append(st);}
  }else{
   const customer=field('qCustomer','العميل');customer.classList.add('ue-wide');move(customer,grid);
   const entry=Q('.invoice-entry-top');
   if(E('ph4CustomerDrawer')){move(E('ph4CustomerToggle'),customerBody);move(E('ph4CustomerDrawer'),customerBody);}else move(Q('.du5-customer-legal'),customerBody);
   for(const child of [...entry.children]){if(child.matches('.entry-title-row,.entry-grid'))continue;move(child,moreBody);}
   move(E('openNumberingSettings'),moreBody);
   // The Khammash VAT mirror remains available to the engine outside the visible summary.
   if(E('qCustomerVat')?.readOnly)move(field('qCustomerVat','الرقم الضريبي'),customerBody);
   const check=Q('#khZatcaPanel summary span,#du5Check summary span');if(check)check.textContent='فحص بيانات الفاتورة';
  }
  data.append(customerExtra,more);
  const items=section('أصناف الفاتورة','ue-items');scroll.append(items);
  const tools=make('div','ue-items-tools');items.append(tools);
  if(hail){
   move(E('hhV260ItemCount'),tools);move(E('hhV260Add1'),tools);move(E('hhV260Add5'),tools);
   move(E('hhV262SearchWrap'),items);move(E('itemsEditor'),items);
   const summary=make('div','ue-summary'),discount=field('fDiscount','الخصم');summary.append(discount);
   for(const [id,title] of [['ueSubtotal','قبل الضريبة'],['ueVat','الضريبة'],['ueNet','الصافي']]){const box=make('div','ue-total');box.append(make('span','',title));const b=make('b','','0.00');b.id=id;box.append(b);summary.append(box);}items.append(summary);
   let scheduled=false;const sync=()=>{scheduled=false;const x=w.DAYWALKER_HAIL_INVOICE_API.collect();for(const [id,k] of [['ueSubtotal','subtotal'],['ueVat','vat'],['ueNet','total']]){const value=Number(x[k]||0).toFixed(2);if(E(id).textContent!==value)E(id).textContent=value;}};
   w.DAYWALKER_UNIFIED_SUMMARY=()=>{if(!scheduled){scheduled=true;w.queueMicrotask(sync);}};w.queueMicrotask(sync);
   pane.addEventListener('input',w.DAYWALKER_UNIFIED_SUMMARY);pane.addEventListener('change',w.DAYWALKER_UNIFIED_SUMMARY);pane.addEventListener('click',w.DAYWALKER_UNIFIED_SUMMARY);
  }else{
   move(E('invoiceLineCount'),tools);move(Q('.items-actions-pro'),tools);move(Q('.items-grid-head'),items);move(E('invoiceItemsEditor'),items);
   const summary=Q('.invoice-summary-strip');summary.classList.add('ue-summary');if(E('du5UiTaxable'))move(E('du5UiTaxable').parentElement,moreBody);move(summary,items);
  }
  const dock=Q(hail?'.hh-v260-actiondock':'.invoice-action-dock');dock.classList.add('ue-dock');E(hail?'hhV260Save':'saveInvoice').textContent='حفظ الفاتورة';
  const save=E(hail?'hhV260Save':'saveInvoice'),saveNew=E(hail?'hhV260SaveNew':'saveAndNew');save.classList.add('ue-primary');saveNew.classList.add('ue-primary');
  // Keep company archive/backup reachable without adding extra primary tabs to one company.
  const nav=Q(hail?'#hhParityTabs':'.dw-tabs');nav.classList.add('ue-tabs');
  for(const [name,label] of [['archive','أرشيف الشركة'],['backup','النسخ الاحتياطي']]){const b=nav.querySelector(hail?'[data-hh-pane="'+name+'"]':'[data-tab="'+name+'"]');if(b){b.classList.add('ue-secondary-tab');const link=make('button','',label);link.type='button';link.onclick=()=>b.click();moreBody.append(link);}}
  const leftovers=make('div','ue-legacy');for(const child of [...pane.children]){if(child===scroll||child===dock)continue;leftovers.append(child);}pane.append(scroll,dock,leftovers);
  d.documentElement.dataset.dwUnified=hail?'hail':E('ph4Docbar')?'kh':'du';
 }
 mount();
}
window.DAYWALKER_UNIFIED_EDITOR={install};
})();
