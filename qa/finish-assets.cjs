'use strict';
const fs=require('node:fs'),path=require('node:path');
const dir=process.argv[2]||path.resolve('node_modules/electron/dist/resources/app');
let file=path.join(dir,'company-documents.js'),s=fs.readFileSync(file,'utf8');
const needle='window.DAYWALKER_DOCUMENT_TEMPLATES={header,css,art,value,box,px,assets,esc,invoice,receipt};';
const replacement=`function statementStamp(c,key){
 let h=2166136261;for(const char of String(c.key+'|'+key)){h=Math.imul(h^char.charCodeAt(0),16777619)>>>0}
 const x=34+(h%18),y=466+((h>>>8)%10),r=((h>>>16)%5)-2;
 return '<img class="statement-stamp" alt="ختم '+esc(c.label)+'" src="'+stamps[c.key]+'" style="position:absolute;'+box(x,y,125,77)+';object-fit:contain;transform:rotate('+r+'deg)">';
}
window.DAYWALKER_DOCUMENT_TEMPLATES={header,css,art,value,box,px,assets,esc,invoice,receipt,statementStamp};`;
if(!s.includes(needle))throw Error('Unexpected document factory');s=s.replace(needle,replacement).replace("art(c,'invoice','tableHead','itemsHeader',top)","art(c,'invoice','tableHead','itemsHeader',parts.tableHead.y)");fs.writeFileSync(file,s);
file=path.join(dir,'index.html');s=fs.readFileSync(file,'utf8');const mark="+fields+(pages>1?v('pageNumber'";
if(!s.includes(mark))throw Error('Unexpected statement builder');s=s.replace(mark,"+fields+(last?tpl.statementStamp(co,[data.name,data.from,data.to].join('|')):'')+(pages>1?v('pageNumber'");fs.writeFileSync(file,s);
