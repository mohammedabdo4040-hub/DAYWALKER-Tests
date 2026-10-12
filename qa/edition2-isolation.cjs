'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const app=path.resolve(process.argv[2]||'node_modules/electron/dist/resources/app');
const spec=JSON.parse(fs.readFileSync(path.join(__dirname,'edition2-isolation.json'),'utf8'));
const sha=s=>crypto.createHash('sha256').update(s).digest('hex');
for(const item of spec.targets){
 const file=path.join(app,item.path),whole=fs.readFileSync(file,'utf8');
 const pattern=item.scriptId?new RegExp('(<script\\b[^>]*id="'+item.scriptId+'"[^>]*>)([\\s\\S]*?)(</script>)'):null;
 const match=pattern?whole.match(pattern):null;if(pattern&&!match)throw Error('Missing source '+item.scriptId);
 const original=match?match[2]:whole,before=item.encoding==='base64'?Buffer.from(original.trim(),'base64').toString('utf8'):original;
 if(sha(before)!==item.beforeSha256)throw Error('Unexpected source before cleanup: '+(item.scriptId||item.path));
 let chars=Array.from(before);
 for(const e of [...item.edits].sort((a,b)=>b.start-a.start))chars=chars.slice(0,e.start).concat(Array.from(e.text),chars.slice(e.end));
 const after=chars.join('');if(sha(after)!==item.afterSha256)throw Error('Cleanup mismatch: '+(item.scriptId||item.path));
 const content=item.encoding==='base64'?Buffer.from(after).toString('base64'):after;
 fs.writeFileSync(file,pattern?whole.replace(pattern,(_,a,_b,c)=>a+content+c):content);
}
console.log('Removed old-company interface and inactive branches:',spec.targets.length,'verified source sections');
