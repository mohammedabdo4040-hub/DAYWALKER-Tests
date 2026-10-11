'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),c=require('./candidate.json');
const root=path.resolve('node_modules/electron/dist/resources/app');
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const original=fs.readFileSync(path.join(root,'index.html'),'utf8');
const pkg=fs.readFileSync(path.join(root,'package.json'),'utf8');
if(hash(original)!==c.originalIndexSha256||hash(pkg)!==c.originalPackageSha256)throw Error('Candidate baseline mismatch');
let patched=original;
for(const change of c.replacements||[]){if(patched.split(change.old).length!==2)throw Error('Candidate patch anchor mismatch');patched=patched.replace(change.old,change.new);}
patched=require('./patch-money-words.cjs')(patched);
patched=require('./patch-clear.cjs')(patched);
patched=require('./patch-portable.cjs')(patched);
patched=require('./patch-hail-time.cjs')(patched);
patched=require('./patch-print.cjs')(patched);
const index=patched.replaceAll('5.21.5','5.21.7').replaceAll('5.21.6','5.21.7').replace('</head>','<style id="dw-qa-layout-5216">'+c.css+'</style>\n</head>');
const nextPkg=pkg.replace('"version": "5.21.5"','"version": "5.21.7"');
if(hash(index)!==c.candidateIndexSha256||hash(nextPkg)!==c.candidatePackageSha256)throw Error('Candidate output hash mismatch');
for(const [id,expected]of Object.entries(c.generatorScriptsUnchanged)){const match=index.match(new RegExp('<script[^>]*id="'+id+'"[^>]*>([\\s\\S]*?)</script>'));if(!match||hash(match[1])!==expected)throw Error('Generator identity mismatch: '+id);}
if(hash(index.match(/<script[^>]*id="daywalker-pro"[^>]*>([\s\S]*?)<\/script>/)[1])!==c.daywalkerProChange.candidateSha256)throw Error('Unexpected application controller change');
fs.writeFileSync(path.join(root,'index.html'),index);fs.writeFileSync(path.join(root,'package.json'),nextPkg);
const identity=JSON.parse(fs.readFileSync('artifacts/identity.json','utf8').replace(/^\uFEFF/,''));identity.baselineVersion=identity.version;identity.version=c.version;identity.candidateIndexSha256=hash(index);identity.candidatePackageSha256=hash(nextPkg);identity.generatorScriptsUnchanged=c.generatorScriptsUnchanged;identity.daywalkerProChange=c.daywalkerProChange;fs.writeFileSync('artifacts/identity.json',JSON.stringify(identity,null,2));
for(const [name,expected]of Object.entries(c.extraFiles||{})){const data=fs.readFileSync(path.join(__dirname,'print-update',name),'utf8').replace(/\r\n/g,'\n');if(hash(data)!==expected)throw Error('Print module identity mismatch: '+name);fs.writeFileSync(path.join(root,name),data);}
identity.extraFiles=c.extraFiles;fs.writeFileSync('artifacts/identity.json',JSON.stringify(identity,null,2));
console.log('Candidate '+c.version+' verified; generator algorithms unchanged.');
