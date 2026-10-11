'use strict';
const assert=require('assert/strict'),fs=require('fs'),path=require('path'),os=require('os');
const a=require(path.resolve('node_modules/electron/dist/resources/app/print-archive.cjs'));
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dw-print-')),report={checks:[],errors:[]};
async function test(name,fn){try{await fn();report.checks.push({name,passed:true});console.log('PASS '+name)}catch(e){report.checks.push({name,passed:false,error:e.stack});throw e}}
const pdf=Buffer.from('%PDF-1.4\n/Type /Pages\n/Count 1\n%%EOF'),r={customer:'عميل تجريبي',kind:'invoice',company:'binkhamash',no:'100',date:'2026-01-01'},now=new Date('2026-10-11T20:59:59Z');
(async()=>{try{
await test('riyadh-date-midnight-year-month',()=>{assert.equal(a.printDay(now),'2026-10-11');assert.equal(a.printDay(new Date('2026-10-11T21:00:00Z')),'2026-10-12');assert.equal(a.printDay(new Date('2026-12-31T21:00:00Z')),'2027-01-01')});
await test('customer-print-day-not-invoice-date',()=>{const p=a.writePDF(dir,[r],pdf,now);assert.equal(path.dirname(p),path.join(dir,'Prints','عميل تجريبي','2026-10-11'))});
await test('invoice-voucher-companies-share-day-folder',()=>{const p=a.writePDF(dir,[{...r,kind:'voucher',company:'hail'}],pdf,now);assert.equal(path.dirname(p),a.directory(dir,r.customer,now));assert.ok(path.basename(p).includes('بيت هايل'));assert.ok(path.basename(p).includes('سندات'))});
await test('reprint-preserves-existing-bytes',()=>{const x=a.writePDF(dir,[r],pdf,now),y=a.writePDF(dir,[r],pdf,now);assert.notEqual(x,y);assert.deepEqual(fs.readFileSync(x),pdf);assert.deepEqual(fs.readFileSync(y),pdf)});
await test('next-day-same-customer-new-folder',()=>{const p=a.writePDF(dir,[r],pdf,new Date('2026-10-12T05:00:00Z'));assert.equal(path.dirname(p),path.join(dir,'Prints',r.customer,'2026-10-12'))});
await test('windows-paths-arabic-reserved-collisions',()=>{for(const name of ['../bad','A/B','A:B','CON','_CON','...', 'a'.repeat(400)]){const p=a.customerFolder(dir,name);assert.equal(path.dirname(p),path.join(dir,'Prints'));assert.ok(path.basename(p).length<=101);}assert.notEqual(a.customerFolder(dir,'A/B'),a.customerFolder(dir,'A:B'));assert.notEqual(a.customerFolder(dir,'CON'),a.customerFolder(dir,'_CON'))});
await test('never-write-mixed-clients-in-one-client-folder',()=>assert.throws(()=>a.writePDF(dir,[r,{...r,customer:'آخر'}],pdf,now)));
await test('customer-created-only-after-commit',async()=>{const c=new a.CustomerFolders(dir);c.observe('a','customers','put',[{name:'محفوظ'}]);assert.ok(!fs.existsSync(a.customerFolder(dir,'محفوظ')));await c.finish('a');assert.ok(fs.existsSync(a.customerFolder(dir,'محفوظ')));c.observe('b','customers','add',[{name:'ملغي'}]);await c.finish('b',true);assert.ok(!fs.existsSync(a.customerFolder(dir,'ملغي')))});
await test('selected-pages-deduplicated-and-empty-rejected',()=>{assert.deepEqual(a.selectedPages(5,[{from:1,to:2},{from:2,to:4}]),[1,2,3,4]);assert.throws(()=>a.selectedPages(2,[{from:3,to:4}]))});
await test('mixed-pagination-mismatch-blocks-all-writes',async()=>{await assert.rejects(a.archivePDF({program:dir,records:[r,{...r,customer:'آخر'}],pages:[r,r],bytes:pdf,options:{ranges:[]},now}),/مطابقة/)});
}catch(e){report.errors.push(e.stack);process.exitCode=1}finally{fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/print-folders-unit.json',JSON.stringify(report,null,2));fs.rmSync(dir,{recursive:true,force:true})}})();
