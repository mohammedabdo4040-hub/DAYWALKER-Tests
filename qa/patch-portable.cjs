'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
module.exports=function(source){
 const start='async function importCustomersObject(x)',end='\nwindow.DAYWALKER_PORTABLE_DATA';
 const a=source.indexOf(start),b=source.indexOf(end,a);
 if(a<0||b<0||source.indexOf(start,a+1)>=0)throw Error('Customer import patch anchor mismatch');
 const old=source.slice(a,b);
 if(crypto.createHash('sha256').update(old).digest('hex')!=='b1a8fc713330f9a834e2331067ec544aea43dc0929a85fc03b7a8f4ad79725be')throw Error('Customer import baseline mismatch');
 const next=fs.readFileSync(path.join(__dirname,'customer-import-handler.txt'),'utf8').replace(/\r\n/g,'\n').trimEnd();
 return source.slice(0,a)+next+source.slice(b);
};
