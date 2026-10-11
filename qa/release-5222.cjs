'use strict';
const fs=require('fs'),path=require('path'),crypto=require('crypto'),vm=require('vm');
const root=path.resolve('node_modules/electron/dist/resources/app'),hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const before={};for(const n of fs.readdirSync(root))if(fs.statSync(path.join(root,n)).isFile())before[n]=hash(fs.readFileSync(path.join(root,n)));
if(before['print-archive.cjs']!=='edba84928615ca99daf4120fe9893a3024a7daaf06a00f36ff8ab3668a54bb09'||before['package.json']!=='bfd11e6d866c29e3e062ae3e7becb62042616e0fe61c1ce5763c5b86cd18b77f')throw Error('Unverified 5.22.1 baseline');
let s=fs.readFileSync(path.join(root,'print-archive.cjs'),'utf8');
const a=s.indexOf('function filename('),b=s.indexOf('\nfunction writePDF(',a);if(a<0||b<a)throw Error('Filename function missing');
s=s.slice(0,a)+`function filename(records,now=new Date()){
 if(!records.length)throw Error('لا توجد مستندات لتسمية ملف الطباعة');
 const docs=[...new Map(records.map(r=>[JSON.stringify([r.company,r.kind,String(r.no)]),r])).values()];
 const customer=safeName(customerName(records[0].customer)).slice(0,90).replace(/[. ]+$/g,'');
 const suffix=docs.length===1?safeName(String(docs[0].no||'بدون رقم')).slice(0,50):printDay(now);
 return customer+' - '+suffix+'.pdf';
}`+s.slice(b);
s=s.replace(/^const companies=.*\r?\n/m,'');new vm.Script(s);fs.writeFileSync(path.join(root,'print-archive.cjs'),s);
fs.writeFileSync(path.join(root,'package.json'),fs.readFileSync(path.join(root,'package.json'),'utf8').replace('5.22.1','5.22.2'));
const files={};for(const n of fs.readdirSync(root))if(fs.statSync(path.join(root,n)).isFile()){files[n]=hash(fs.readFileSync(path.join(root,n)));if(!['print-archive.cjs','package.json'].includes(n)&&files[n]!==before[n])throw Error('Unrelated file changed: '+n);}
const previous=fs.existsSync('artifacts/release-identity.json')?JSON.parse(fs.readFileSync('artifacts/release-identity.json')):{};
fs.mkdirSync('artifacts',{recursive:true});fs.writeFileSync('artifacts/release-identity.json',JSON.stringify({version:'5.22.2',files,unchanged:previous.unchanged||{},changedFiles:['print-archive.cjs','package.json']},null,2));
console.log('5.22.2: only filename function, unused labels, and package version changed.');
