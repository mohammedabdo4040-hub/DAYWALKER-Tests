'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const prints=JSON.parse(fs.readFileSync('artifacts/print-folder-files.json')),report={checks:[],errors:[]};
function test(name,fn){try{const evidence=fn();report.checks.push({name,passed:true,evidence});console.log('PASS '+name)}catch(e){report.checks.push({name,passed:false,error:e.stack});throw e}}
function check(i,names){const files=prints[i].files;assert.equal(files.length,names.length);files.forEach((f,j)=>{assert.equal(path.basename(f),names[j]);assert.ok(fs.readFileSync(f).subarray(0,5).toString()==='%PDF-');});return files.map(f=>f.slice(f.indexOf('Prints')))}
function day(i){return path.basename(path.dirname(prints[i].files[0]))}
try{
 assert.equal(prints.length,7);
 test('windows-multiple-company-group-name',()=>check(0,['FOCUS CUSTOMER A - '+day(0)+'.pdf']));
 test('windows-voucher-group-same-name-safe-suffix',()=>check(1,['FOCUS CUSTOMER A - '+day(1)+'-2.pdf']));
 const number=prints[2].records[0].no;
 test('windows-single-invoice-name',()=>check(2,['FOCUS CUSTOMER A - '+number+'.pdf']));
 test('windows-reprint-keeps-number-and-increments',()=>check(3,['FOCUS CUSTOMER A - '+number+'-2.pdf']));
 test('windows-mixed-clients-own-count-and-name',()=>check(4,['عميل ألف - '+day(4)+'.pdf','عميل باء - 902.pdf']));
 test('windows-selected-single-pages-use-document-number',()=>check(5,['عميل باء - 902-2.pdf','عميل ألف - 903.pdf']));
 test('windows-real-templates-customer-group-and-single',()=>{const no=prints[6].records.find(r=>r.company==='dorar').no;return check(6,['عميل ألف - '+day(6)+'-2.pdf','عميل باء - '+no+'.pdf'])});
}catch(e){report.errors.push(e.stack);process.exitCode=1}finally{fs.writeFileSync('artifacts/print-names-windows.json',JSON.stringify(report,null,2))}
