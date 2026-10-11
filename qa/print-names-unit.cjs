'use strict';
const fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert/strict');
const a=require(path.resolve('node_modules/electron/dist/resources/app/print-archive.cjs')),report={checks:[],errors:[]},dir=fs.mkdtempSync(path.join(os.tmpdir(),'dw-names-'));
const r={customer:'شركة الاختبار',company:'binkhamash',kind:'invoice',no:'20253',date:'2026-07-07'},now=new Date('2026-10-11T20:59:59Z'),pdf=Buffer.from('%PDF-1.4\n/Type /Pages\n/Count 1\n%%EOF');
function test(name,fn){try{fn();report.checks.push({name,passed:true});console.log('PASS '+name)}catch(e){report.checks.push({name,passed:false,error:e.stack});throw e}}
try{
 test('single-invoice-customer-and-number',()=>assert.equal(a.filename([r],now),'شركة الاختبار - 20253.pdf'));
 test('single-group-customer-and-print-date',()=>assert.equal(a.filename([r,{...r,no:'20254',batch:'A'}],now),'شركة الاختبار - 2026-10-11.pdf'));
 test('multiple-groups-same-company-use-print-date',()=>assert.equal(a.filename([{...r,batch:'A'},{...r,no:'20254',batch:'B'}],now),'شركة الاختبار - 2026-10-11.pdf'));
 test('multiple-company-groups-use-print-date',()=>assert.equal(a.filename([r,{...r,company:'dorar'},{...r,company:'hail'}],now),'شركة الاختبار - 2026-10-11.pdf'));
 test('multipage-single-document-keeps-number',()=>assert.equal(a.filename([r,{...r}],now),'شركة الاختبار - 20253.pdf'));
 test('document-date-does-not-change-group-name',()=>assert.equal(a.filename([r,{...r,no:'20254',date:'2025-01-01'}],now),'شركة الاختبار - 2026-10-11.pdf'));
 test('print-day-rollover-in-riyadh',()=>assert.equal(a.filename([r,{...r,no:'20254'}],new Date('2026-10-11T21:00:00Z')),'شركة الاختبار - 2026-10-12.pdf'));
 test('single-voucher-customer-and-voucher-number',()=>assert.equal(a.filename([{...r,kind:'voucher',no:'V-33'}],now),'شركة الاختبار - V-33.pdf'));
 test('multiple-vouchers-use-print-date',()=>assert.equal(a.filename([{...r,kind:'voucher'},{...r,kind:'voucher',no:'20254'}],now),'شركة الاختبار - 2026-10-11.pdf'));
 test('same-number-across-types-remains-a-group',()=>assert.equal(a.filename([r,{...r,kind:'voucher'}],now),'شركة الاختبار - 2026-10-11.pdf'));
 test('repeat-name-increments-without-overwrite',()=>{const x=a.writePDF(dir,[r],pdf,now),y=a.writePDF(dir,[r],pdf,now);assert.equal(path.basename(x),'شركة الاختبار - 20253.pdf');assert.equal(path.basename(y),'شركة الاختبار - 20253-2.pdf');assert.deepEqual(fs.readFileSync(x),pdf);assert.equal(path.dirname(y),path.join(dir,'Prints','شركة الاختبار','2026-10-11'))});
 test('unsafe-customer-and-number-stay-in-one-file',()=>{const name=a.filename([{...r,customer:'شركة/اختبار',no:'../123'}],now);assert.ok(!/[\\/:*?"<>|]/.test(name));assert.ok(name.endsWith('.pdf'));assert.ok(name.length<150)});
}catch(e){report.errors.push(e.stack);process.exitCode=1}finally{fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/print-names-unit.json',JSON.stringify(report,null,2));fs.rmSync(dir,{recursive:true,force:true})}
