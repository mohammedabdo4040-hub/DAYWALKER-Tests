'use strict';
const {_electron}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('assert/strict');
const baseline=process.argv.includes('--baseline'),name=baseline?'quarter-ui-baseline':'quarter-ui',report={checks:[],errors:[],console:[]};let app,page;
const out=path.resolve('artifacts'),persist=()=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(report,null,2));
async function test(name,fn){const t=Date.now();try{const evidence=await fn();report.checks.push({name,passed:true,ms:Date.now()-t,evidence});console.log('PASS '+name)}catch(e){report.checks.push({name,passed:false,error:e.stack});throw e}finally{persist()}}
async function open(c){await page.waitForFunction(()=>window.DAYWALKER_SMART_RANGE_POPUP&&window.DAYWALKER_USERS?.active()?.role==='owner');await page.evaluate(c=>DAYWALKER.data.repository(c,{timeout:30000}).then(()=>true),c);await page.evaluate(async c=>{DAYWALKER_QUARTERS.open(c,'2026-07-01');await DAYWALKER_QUARTERS.render(true)},c);await page.waitForFunction(()=>document.getElementById('dwSmartRangeMessage').textContent.includes('مرجع الترقيم ثابت'))}
async function settle(){await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))}
async function shot(n){const png=await app.evaluate(async({BrowserWindow})=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().endsWith('index.html'));return (await w.webContents.capturePage()).toPNG().toString('base64')});fs.writeFileSync(path.join(out,n+'.png'),Buffer.from(png,'base64'))}
(async()=>{try{
 app=await _electron.launch({executablePath:path.resolve('node_modules/electron/dist/DAYWALKER.exe'),env:{...process.env,DAYWALKER_TEST_DATA:path.resolve('qa-'+name+'-data')},timeout:60000});page=await app.firstWindow();page.on('dialog',d=>d.accept());page.on('pageerror',e=>report.console.push(e.stack));
 await page.waitForFunction(()=>window.DAYWALKER_QUARTERS&&window.DAYWALKER_SMART_V279&&window.DAYWALKER_USERS?.active()?.role==='owner',null,{timeout:60000});
 if(!baseline){
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().endsWith('index.html')).setContentSize(1500,1000));
 for(const c of ['binkhamash','dorar','hail'])await test('live-preview-save-reload-'+c,async()=>{
  await page.evaluate(c=>DAYWALKER_QUARTERS.configure(c,'2026-07-01',20000,18500),c);await open(c);assert.equal(await page.locator('#dwQuarterMetrics .m0 strong').innerText(),'40,000');
  await page.locator('#dwQuarterExpected').fill('2000');assert.equal(await page.locator('#dwQuarterEnd').inputValue(),'22499');assert.equal(await page.locator('#dwQuarterMetrics .m0 strong').innerText(),'4,000');assert.equal(await page.locator('#dwQuarterMetrics').getAttribute('data-preview'),'true');
  assert.equal(await page.evaluate(async c=>(await DAYWALKER_QUARTERS.plan(c,'2026-07-01')).ranges[0].end,c),58499,'preview must not write');
  await shot('quarter-preview-'+c);await page.locator('#dwRangeSave').click();await page.waitForFunction(()=>document.getElementById('dwSmartRangeMessage').textContent.startsWith('تم حفظ أساس'));
  assert.equal(await page.locator('#dwQuarterMetrics').getAttribute('data-preview'),'false');assert.equal(await page.evaluate(async c=>(await DAYWALKER_QUARTERS.plan(c,'2026-10-01')).ranges[0].start,c),22500);
  await shot('quarter-saved-'+c);
  await page.reload();await page.waitForFunction(()=>window.DAYWALKER_QUARTERS&&window.DAYWALKER_USERS?.active()?.role==='owner');await open(c);assert.equal(await page.locator('#dwQuarterEnd').inputValue(),'22499');assert.equal(await page.locator('#dwQuarterMetrics .m0 strong').innerText(),'4,000');
  await page.locator('#dwQuarterExpected').fill('0');assert.equal(await page.locator('#dwRangeSave').isDisabled(),true);await page.locator('#dwRangeReload').click();await page.waitForFunction(()=>document.getElementById('dwSmartRangeMessage').textContent.includes('مرجع الترقيم ثابت'));assert.equal(await page.locator('#dwQuarterExpected').inputValue(),'2000');assert.equal(await page.locator('#dwRangeSave').isEnabled(),true);
  await page.locator('#dwQuarterNext').click();await page.waitForFunction(()=>document.getElementById('dwQuarterStart').value==='22500');assert.equal(await page.locator('#dwQuarterExpected').isDisabled(),true);return {capacity:4000,baseStart:18500,baseEnd:22499,nextStart:22500,persists:true};
 });
 }
 await page.locator('[data-sb="batch"]').click();await page.waitForFunction(()=>document.querySelector('.sv4-more'));
 const layouts=baseline?[[1500,900,1.25,'dark']]:[[1500,900,1,'dark'],[1500,900,1.25,'dark'],[1100,760,1,'light'],[1100,760,1.25,'dark']];
 for(const [width,height,zoom,theme]of layouts){
  await test('menu-and-expanded-settings-'+width+'-'+zoom+'-'+theme,async()=>{
   await app.evaluate(({BrowserWindow},{width,height,zoom})=>{const w=BrowserWindow.getAllWindows().find(w=>w.webContents.getURL().endsWith('index.html'));w.setContentSize(width,height);w.webContents.setZoomFactor(zoom)},{width,height,zoom});
   await page.evaluate(theme=>document.documentElement.setAttribute('data-dw-theme',theme),theme);await settle();
   const more=page.locator('.sv4-more');if(!await more.evaluate(e=>e.open))await more.locator('summary').click();
   const menu=await page.locator('.sv4-more-body button').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect(),t=document.createRange();t.selectNodeContents(e);return {id:e.id,text:e.textContent,width:r.width,parentWidth:p.width,textWidth:t.getBoundingClientRect().width,lines:t.getClientRects().length,inside:r.left>=p.left&&r.right<=p.right,centered:getComputedStyle(e).textAlign==='center'}}));
   if(!baseline)assert.ok(menu.every(x=>x.inside&&x.width>150&&x.textWidth<=x.width&&x.lines===1),JSON.stringify(menu));
   await shot(name+'-menu-'+width+'-'+zoom);await more.locator('button',{hasText:'كل الخيارات'}).click();await page.locator('.sv4-drawer-wrap.open').waitFor();
   const buttons=page.locator('.sv4-adv-group>button');
   for(let i=0;i<await buttons.count();i++){const b=buttons.nth(i),want=[0,2,4].includes(i);if(await b.evaluate(e=>e.parentElement.classList.contains('open'))!==want)await b.click();}
   await settle();const partial=await page.locator('.sv4-adv-group.open').evaluateAll(es=>es.map(e=>({title:e.querySelector('b').textContent,scroll:e.scrollHeight,client:e.clientHeight})));if(!baseline)assert.ok(partial.every(x=>x.scroll<=x.client+2),'Partial expansion clips contents '+JSON.stringify(partial));
   await page.locator('.sv4-drawer-body').evaluate(e=>e.scrollTop=0);await shot(name+'-settings-partial-'+width+'-'+zoom);
   for(let i=0;i<await buttons.count();i++){const b=buttons.nth(i);if(!await b.evaluate(e=>e.parentElement.classList.contains('open')))await b.click();}
   await settle();
   const groups=await page.locator('.sv4-adv-group').evaluateAll(es=>es.map(e=>{const r=e.getBoundingClientRect(),body=e.querySelector('.sv4-adv-body'),br=body.getBoundingClientRect();return {title:e.querySelector('b').textContent,x:r.x,y:r.y,w:r.width,h:r.height,scroll:e.scrollHeight,client:e.clientHeight,bodyBottom:br.bottom,bottom:r.bottom,controls:[...body.querySelectorAll('input:not([type=hidden]),select,textarea,button')].filter(x=>x.getBoundingClientRect().height).map(x=>{const b=x.getBoundingClientRect();return {id:x.id,inside:b.left>=r.left-1&&b.right<=r.right+1&&b.top>=r.top&&b.bottom<=r.bottom+1}})}}));
   const clipped=groups.filter(g=>g.scroll>g.client+2||g.bodyBottom>g.bottom+2||g.controls.some(c=>!c.inside));
   if(!baseline){assert.equal(clipped.length,0,JSON.stringify(clipped));for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++){const a=groups[i],b=groups[j];assert.ok(Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)<1||Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)<1,'overlapping sections')}}
   const body=page.locator('.sv4-drawer-body');await body.evaluate(e=>e.scrollTop=0);await settle();const bounds=await page.locator('.sv4-drawer').evaluate(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom,width:innerWidth,height:innerHeight}});console.log('MODAL BOUNDS '+JSON.stringify({width,zoom,...bounds}));if(!baseline)assert.ok(bounds.x>=0&&bounds.y>=0&&bounds.right<=bounds.width+1&&bounds.bottom<=bounds.height+1,'Modal outside viewport '+JSON.stringify(bounds));await shot(name+'-settings-top-'+width+'-'+zoom);await body.evaluate(e=>e.scrollTop=e.scrollHeight);await shot(name+'-settings-bottom-'+width+'-'+zoom);
   // Every section remains operable after scrolling and expansion.
   if(!baseline)for(let i=0;i<await buttons.count();i++){await buttons.nth(i).click();assert.equal(await buttons.nth(i).evaluate(e=>e.parentElement.classList.contains('open')),false)}
   await page.locator('.sv4-drawer-head .sv4-close').click();assert.equal(await page.locator('.sv4-drawer-wrap').evaluate(e=>e.classList.contains('open')),false);
   return {width,height,zoom,theme,menu,partial,clipped,groups};
  });
 }

 if(!baseline)for(const [company,frameId]of [['kh','khFrame'],['du','duFrame'],['hail','hailFrame']])await test('company-navigation-readable-and-responsive-'+company,async()=>{
  await page.locator('[data-sb="'+company+'"]').click();
  const outer=page.frameLocator('#'+frameId),frame=company==='hail'?outer.frameLocator('#inv'):outer;
  const tabs=frame.locator(company==='hail'?'.hh-parity-tabs button:visible':'.dw-tab:visible');await tabs.first().waitFor();
  const evidence=[];for(let i=0;i<await tabs.count();i++){const tab=tabs.nth(i);await tab.click();await settle();const x=await tab.evaluate(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),t=document.createRange();t.selectNodeContents(e);const text=t.getBoundingClientRect();return {label:e.textContent,font:parseFloat(s.fontSize),active:e.classList.contains('active'),fits:text.width<=r.width&&text.height<=r.height,centerOffset:Math.abs((text.left+text.right-r.left-r.right)/2)}});assert.ok(x.font>=14&&x.active&&x.fits&&x.centerOffset<4,JSON.stringify(x));evidence.push(x)}
  await tabs.first().click();await shot('company-tabs-'+company);return evidence;
 });
 assert.deepEqual(report.console,[]);
 }catch(e){report.errors.push(e.stack);console.error(e);if(page){await shot(name+'-failure').catch(()=>{});report.failureState=await page.evaluate(()=>({status:document.getElementById('dwSmartRangeMessage')?.textContent,route:DAYWALKER.router.current(),frames:[...document.querySelectorAll('iframe.appFrame')].map(f=>({id:f.id,src:f.getAttribute('src'),ready:f.contentWindow?.DAYWALKER_DB_READY,documentState:f.contentDocument?.readyState,title:f.contentDocument?.title,repo:!!f.contentWindow?.DAYWALKER_REPOSITORY,body:f.contentDocument?.body?.innerText.slice(0,500)}))})).catch(e=>String(e));console.error(JSON.stringify(report.failureState));}process.exitCode=1}finally{persist();if(app){await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows().forEach(w=>w.destroy())).catch(()=>{});await app.close().catch(()=>{})}}})();
