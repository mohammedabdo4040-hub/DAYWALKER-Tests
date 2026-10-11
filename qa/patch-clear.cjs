'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
module.exports=function(source){
 const start='    $("dwpClearAll").onclick = async function () {',end='    installBridgeUpgrades();';
 const a=source.indexOf(start),b=source.indexOf(end,a);if(a<0||b<0||source.indexOf(start,a+1)>=0)throw Error('Clear handler anchor mismatch');
 const old=source.slice(a,b),expected='884194ebb205ed0c79abf4d566dd014f2a4190804a061b767bdc933a10b1f442';
 if(crypto.createHash('sha256').update(old).digest('hex')!==expected)throw Error('Clear handler baseline mismatch');
 return source.slice(0,a)+fs.readFileSync(path.join(__dirname,'clear-handler.txt'),'utf8').replace(/\r\n/g,'\n')+'\n'+source.slice(b);
};
