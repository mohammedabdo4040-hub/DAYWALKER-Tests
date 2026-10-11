'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve('node_modules/electron/dist/resources/app');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
let html=fs.readFileSync(path.join(root,'index.html'),'utf8');
// The two verified 5.21.8 identities differ only in the archive CSS checkout line endings.
if(!['33aca1c91a5bf35842d4880c9d01b3d559560273583fde01f718a6b8797727a1','87b216c41f4e4d59d67cdc0bbff5c54a5ce2e46e129c5bee4858519f51a2dab3'].includes(hash(html)))throw Error('Expected tested 5.21.8');
const original=html;
function once(s,a,b){if(s.split(a).length!==2)throw Error('5.21.9 anchor: '+a.slice(0,110));return s.replace(a,b)}
const re=/(<script[^>]*id="daywalker-pro"[^>]*>)([\s\S]*?)(<\/script>)/;
html=html.replace(re,(_,open,s,close)=>{
 s=once(s,'  function hashSeed(',fs.readFileSync('qa/moderate-variety.js','utf8').replace(/\r\n/g,'\n')+'\n  function hashSeed(');
 s=once(s,'seed = String($("dwpSeed").value || Date.now());','seed = dwFreshGroupSeed($("dwpSeed").value);');
 s=once(s,'        bestCandidate = null,','        crossReference = simulation ? null : await dwLoadCrossReference(SB.company, count),\n        crossFirstValidAttempt = -1,\n        crossAttemptsRun = 0,\n        bestCandidate = null,');
 s=once(s,'      var availableSlots = usablePool.reduce(function(sum, p) {',`      if (crossReference && usablePool.length === minItems) {
        var forcedComposition = dwCrossComposition(usablePool.map(function(p) { return {d:p.name,u:p.unit}; }));
        if (crossReference.compositions.every(function(key) { return key === forcedComposition; })) throw new Error(dwCrossDuplicateMessage());
      }
      var availableSlots = usablePool.reduce(function(sum, p) {`);
 s=once(s,'      for (var attempt = 0; attempt < maxAttempts; attempt++) {','      for (var attempt = 0; attempt < maxAttempts; attempt++) {\n        // At most one extra existing-budget attempt after a valid moderate candidate.\n        if (crossFirstValidAttempt >= 0 && attempt > crossFirstValidAttempt + 1) break;\n        crossAttemptsRun++;');
 s=once(s,'            cand = {\n              invoices: invoices,','            cand = {\n              crossVariety: dwCrossComparison(invoices, crossReference),\n              invoices: invoices,');
 s=once(s,'          dwRecordAttemptTotals(invoices, attemptGrossTarget);','          if (valid && crossReference && crossFirstValidAttempt < 0) crossFirstValidAttempt = attempt;\n          dwRecordAttemptTotals(invoices, attemptGrossTarget);');
 s=once(s,'          if (\n            valid &&','          if (crossReference && valid && !cand.crossVariety.identicalGroup && cand.crossVariety.unchanged === 0) break;\n          if (\n            (!crossReference || (!cand.crossVariety.identicalGroup && cand.crossVariety.unchanged === 0)) &&\n            valid &&');
 s=once(s,'    if (c.quality > b.quality + 0.01) return true;',`    if (c.valid && b.valid && c.crossVariety && b.crossVariety) {
      if (c.crossVariety.identicalGroup !== b.crossVariety.identicalGroup) return !c.crossVariety.identicalGroup;
      if (c.crossVariety.unchanged !== b.crossVariety.unchanged) return c.crossVariety.unchanged < b.crossVariety.unchanged;
    }
    if (c.quality > b.quality + 0.01) return true;`);
 // A valid non-copy outranks a full copy before the existing Standard overage tie-break.
 s=once(s,'    if (targetMode === "standard" && c.valid && b.valid) {','    if (c.valid && b.valid && c.crossVariety?.identicalGroup !== b.crossVariety?.identicalGroup) return !c.crossVariety?.identicalGroup;\n    if (targetMode === "standard" && c.valid && b.valid) {');
 s=once(s,'      var invoices = bestCandidate.invoices,','      if (bestCandidate.crossVariety.identicalGroup) throw new Error(dwCrossDuplicateMessage());\n      var invoices = bestCandidate.invoices,');
 s=once(s,'        seed: seed,\n        simulation: simulation,','        seed: seed,\n        crossReference: crossReference,\n        crossVariety: Object.assign({}, bestCandidate.crossVariety, {attempts:crossAttemptsRun, extraAttemptLimit:1}),\n        simulation: simulation,');
 s=once(s,'    if (R.simulation) issues.push("وضع Simulation غير قابل للحفظ");','    if (dwCrossComparison(R.invoices, R.crossReference).identicalGroup) issues.push(dwCrossDuplicateMessage());\n    if (R.simulation) issues.push("وضع Simulation غير قابل للحفظ");');
 s=once(s,'    SB.history=freshHistory;','    SB.history=freshHistory;\n    R.crossReference=await dwLoadCrossReference(R.company,R.invoices.length);\n    R.crossVariety=Object.assign({},R.crossVariety,dwCrossComparison(R.invoices,R.crossReference));');
 s=once(s,'          extra,\n        q.score >= 74 ? "good" : "warn",','          extra + (readyResult.crossVariety.compared ? " • اختلاف متوسط: " + readyResult.crossVariety.changed + "/" + readyResult.crossVariety.compared + " فواتير تختلف في صنف أو عدد البنود" + (readyResult.crossVariety.unchanged ? "؛ بقي تشابه جزئي للحفاظ على الشروط وسرعة التوليد" : "") : ""),\n        q.score >= 74 ? "good" : "warn",');
 return open+s+close;
});
// Preserve all money, workers, date/quarter numbering, templates, print and focus code.
const unchanged={};
for(const id of ['dw-smart-worker-source','dw-smart-worker-client-r1','dw-print-runtime-r51611','daywalker-finance-core-v4','daywalker-data-core']){
 const r=new RegExp('<script[^>]*id="'+id+'"[^>]*>([\\s\\S]*?)</script>');
 const a=original.match(r)?.[1],b=html.match(r)?.[1];if(!a||a!==b)throw Error('Protected script changed '+id);unchanged[id]=hash(a);
}
for(const [name,start,end] of [['date-and-number-planning','  function planDates(','  function shares('],['invoice-solver','  async function tryLines(','  window.DAYWALKER_SMART_V279'],['save-format','    function makeObject(','    var w = await waitWin(R.company)']]){
 const a=original.indexOf(start),b=original.indexOf(end,a);if(a<0||b<a){if(name==='save-format')continue;throw Error('Protected scope anchor '+name)}const s=original.slice(a,b);if(!html.includes(s))throw Error('Protected scope changed '+name);unchanged[name]=hash(s);
}
html=html.replaceAll('5.21.8','5.21.9');
fs.writeFileSync(path.join(root,'index.html'),html);
fs.writeFileSync(path.join(root,'package.json'),fs.readFileSync(path.join(root,'package.json'),'utf8').replace('5.21.8','5.21.9'));
const files={};for(const n of fs.readdirSync(root))if(fs.statSync(path.join(root,n)).isFile())files[n]=hash(fs.readFileSync(path.join(root,n)));
fs.writeFileSync('artifacts/release-identity.json',JSON.stringify({version:'5.21.9',files,unchanged,policy:'Moderate: fresh seed; latest comparable other-company group; one changed item/count suffices; at most one additional existing-budget attempt; no date exclusions; full-copy save guard.'},null,2));
console.log('5.21.9 moderate cross-company variety prepared; arithmetic, workers, numbering, templates and printing preserved.');
