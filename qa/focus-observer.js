(async function () {
  'use strict';
  // TEST ONLY: fixture setup and passive observation. No focus recovery, no
  // event cancellation, no alert/confirm interception, no production patches.
  const emit = (type, data) => console.log('DWDIAG:' + JSON.stringify({type, at:Date.now(), ...data}));
  const sleep = ms => new Promise(r=>setTimeout(r,ms));
  const ids = ['dwpCustomerSelect','dwpCount','dwpTarget','dwpStart','dwpEnd','dwpTargetMode','dwpGenerate','dwpSaveBatch','dwSmartNewGroupBtn','dwpBatchReload','dwpProdSearch','dwSmartProfilesMainBtn','dwInputValue'];
  const selectors = ids.map(id=>'#'+id).concat(['[data-sb="batch"]','[data-dwp-company="binkhamash"]','[data-dwp-company="dorar"]','[data-dwp-company="hail"]','.sv4-products-row button','.sv4-products-modal .sv4-close','.sv4-profiles-modal .sv4-close','#dwpProfileSave','#dwInputDialog button[value="cancel"]']);
  function describe(el) {
    if(!el)return null;
    const r=el.getBoundingClientRect(),style=getComputedStyle(el),x=r.x+r.width/2,y=r.y+r.height/2,hit=document.elementFromPoint(x,y);
    return {id:el.id,tag:el.tagName,value:el.value,disabled:!!el.disabled,readOnly:!!el.readOnly,inert:!!el.closest('[inert]'),visible:!!(r.width&&r.height&&style.visibility!=='hidden'&&style.display!=='none'),rect:{x,y,width:r.width,height:r.height},hit:hit?.id||hit?.className||hit?.tagName,hitSelf:!!(hit&&(hit===el||el.contains(hit))),pointerEvents:style.pointerEvents,options:el.options?[...el.options].map(o=>({text:o.textContent,value:o.value})):undefined};
  }
  for(const type of ['pointerdown','mousedown','click','focusin','focusout','keydown','input','change'])document.addEventListener(type,e=>{
    if(e.target?.closest?.('#dwInputDialog')||ids.includes(e.target?.id)||e.target?.closest?.('[data-dwp-company]')||e.type==='click')emit('event',{event:type,target:e.target?.id||e.target?.className||e.target?.tagName,key:e.key,value:e.target?.value,hasFocus:document.hasFocus(),active:document.activeElement?.id,defaultPrevented:e.defaultPrevented});
  },true);
  window.addEventListener('focus',()=>emit('window-focus',{}));
  window.addEventListener('blur',()=>emit('window-blur',{}));
  window.addEventListener('error',e=>emit('error',{message:e.message}));
  window.addEventListener('unhandledrejection',e=>emit('error',{message:String(e.reason)}));
  let tick=performance.now(),maxDelay=0;
  setInterval(()=>{let n=performance.now();maxDelay=Math.max(maxDelay,n-tick-250);tick=n;},250);
  setInterval(()=>{
    try{emit('state',{hasFocus:document.hasFocus(),active:document.activeElement?.id,visibility:document.visibilityState,maxDelay,screen:{x:window.screenX,y:window.screenY,outerWidth,outerHeight,innerWidth,innerHeight,dpr:devicePixelRatio},controls:Object.fromEntries(selectors.map(s=>[s,describe(document.querySelector(s))])),company:window.DAYWALKER_SMART_PROFILES?.snapshot()?.company,progress:window.DAYWALKER_SMART_V279?.getProgress(),resultCount:window.DAYWALKER_SMART_V279?.getResult()?.invoices?.length||0,status:document.getElementById('dwpBatchStatus')?.textContent,modals:[...document.querySelectorAll('dialog[open],.sv4-overlay.open,.sv4-drawer-wrap.open,.sv4-products-modal.open,.sv4-profiles-modal.open')].map(e=>({id:e.id,class:e.className})),ready:!!window.__dwFocusFixtureReady});}catch(e){emit('observer-error',{message:e.message});}
  },1000);
  try {
    for(let n=0;!window.DAYWALKER_QUARTERS||!window.DAYWALKER_SHARED_CUSTOMERS||!window.DAYWALKER_SMART_V279||!window.DAYWALKER_USERS?.active()?.role;n++){if(n>60)throw Error('Fixture API startup timeout');await sleep(500);}
    if(DAYWALKER_USERS.active().role!=='owner')throw Error('Isolated first-use fixture must start as owner');
    const cs=['binkhamash','dorar','hail'];
    if(!localStorage.getItem('qa-focus-fixture')){
      for(const [i,c] of cs.entries())await DAYWALKER_QUARTERS.configure(c,'2026-07-01',2000,20000+i*30000);
      await DAYWALKER_SHARED_PRODUCTS.bootstrap();
      for(const row of [{name:'FOCUS CUSTOMER A',vat:'310000000000003',address:'Synthetic address A'},{name:'FOCUS CUSTOMER B',vat:'310000000000013',address:'Synthetic address B'}])await DAYWALKER_SHARED_CUSTOMERS.upsert(row,cs);
      for(const c of cs){const repo=await DAYWALKER.data.repository(c);await repo.putManyAtomic('products',Array.from({length:40},(_,i)=>({id:c+'-focus-'+i,globalProductId:'focus-product-'+i,code:'FOCUS-'+i,name:['تيوب حديد','صاج حديد','خشب','مسامير','دهان'][i%5]+' '+i,category:['حديد','صاج','أخشاب','تثبيت','دهانات'][i%5],unit:'حبة',price:50+i*10,active:true})));}
      localStorage.setItem('qa-focus-fixture','1');
    }
    document.querySelector('[data-sb="batch"]').click();
    for(let n=0;document.getElementById('dwpCustomerSelect').disabled||document.getElementById('dwpGenerate').disabled;n++){if(n>60)throw Error('Fixture generator timeout');await sleep(500);}
    const values={dwpTarget:100000,dwpCount:8,dwpStart:'2026-07-01',dwpEnd:'2026-09-30',dwpPurpose:'actual',dwpTargetMode:'standard',dwpBasis:'net',dwpMinItems:2,dwpMaxItems:4,dwpMinLineQty:1,dwpMaxLineQty:0,dwpDefaultQty:'',dwpOptimize:'standard',dwpDateGap:1,dwpMinInv:0,dwpMaxInv:0,dwpVariance:25,dwpRepeatLimit:0,dwpSimilarityLimit:60,dwpMinGap:0,dwpSeed:'native-focus-diagnosis'};
    for(const [id,value] of Object.entries(values)){let e=document.getElementById(id);e.value=String(value);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}
    let sel=document.getElementById('dwpCustomerSelect');sel.value=[...sel.options].find(o=>o.textContent.includes('FOCUS CUSTOMER A')).value;sel.dispatchEvent(new Event('change',{bubbles:true}));
    DAYWALKER_SMART_V279.selectProducts(DAYWALKER_SMART_V279.getProducts().filter(x=>String(x.globalProductId).startsWith('focus-product-')).map(x=>String(x.id)));
    window.__dwFocusFixtureReady=true;emit('fixture-ready',{note:'All further interaction uses native Windows mouse and keyboard.'});
  }catch(e){emit('fixture-error',{message:e.stack||String(e)});}
})();
