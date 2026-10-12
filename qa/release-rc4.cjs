'use strict';
const fs=require('node:fs'),path=require('node:path');
const app=path.resolve('node_modules/electron/dist/resources/app');
for(const [name,before,after]of [['index.html','2.0.0-rc3','2.0.0-rc4'],['package.json','2.0.0-rc.3','2.0.0-rc.4'],['docs/DAYWALKER_User_Guide_AR.html','2.0.0-rc3','2.0.0-rc4']]){
 const f=path.join(app,name),s=fs.readFileSync(f,'utf8');if(!s.includes(before))throw Error('Unexpected release version: '+name);fs.writeFileSync(f,s.replaceAll(before,after));
}

const documentPath=path.join(app,'company-documents.js');fs.writeFileSync(documentPath,fs.readFileSync(documentPath,'utf8').replace(/\r\n/g,'\n'));

const indexPath=path.join(app,'index.html'),index=fs.readFileSync(indexPath,'utf8');
if(index.split('counts.slice(0,3)').length!==2)throw Error('Unexpected sidebar counter source');
fs.writeFileSync(indexPath,index.replace('counts.slice(0,3)','counts.slice(0,Object.keys(companies).length)'));
