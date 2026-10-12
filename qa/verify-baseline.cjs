const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict'),expected=require('./baseline-files.json'),root='node_modules/electron/dist/resources/app';
for(const [f,h]of Object.entries(expected)){assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(root,f))).digest('hex'),h,'Original release identity: '+f)}
console.log('Verified reconstructed baseline against exact original 5.22.4 release files');
